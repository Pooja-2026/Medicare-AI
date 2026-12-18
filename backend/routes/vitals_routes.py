"""
routes/vitals_routes.py  —  Patient monitoring: log vitals, get trends, LSTM predictions
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import date, datetime
import uuid

from database import fetchone, fetchall, execute, execute_returning, executemany
from ml.predictor import compute_risk_score, lstm_predict, get_health_trend_summary

vitals_bp = Blueprint("vitals", __name__)


# ─── Log a new vital reading ─────────────────────────────────────────────────
@vitals_bp.route("/vitals", methods=["POST"])
@jwt_required()
def log_vital():
    email = get_jwt_identity()
    user = fetchone("SELECT id FROM users WHERE email = %s", (email,))
    if not user:
        return jsonify({"error": "User not found"}), 404

    data = request.get_json()
    user_id = user["id"]

    # Compute risk score
    risk_info = compute_risk_score(data)

    row = execute_returning("""
        INSERT INTO vital_readings (
            user_id, recorded_at, reading_date,
            temperature_c, bp_systolic, bp_diastolic,
            blood_sugar_mgdl, sugar_reading_type,
            heart_rate_bpm, spo2_percent,
            symptoms, pain_scale, mood_scale, notes,
            risk_score, risk_level
        ) VALUES (
            %s, NOW(), %s,
            %s, %s, %s,
            %s, %s,
            %s, %s,
            %s, %s, %s, %s,
            %s, %s
        ) RETURNING *
    """, (
        user_id,
        data.get("reading_date", date.today().isoformat()),
        data.get("temperature_c"),
        data.get("bp_systolic"),
        data.get("bp_diastolic"),
        data.get("blood_sugar_mgdl"),
        data.get("sugar_reading_type", "fasting"),
        data.get("heart_rate_bpm"),
        data.get("spo2_percent"),
        data.get("symptoms", []),
        data.get("pain_scale"),
        data.get("mood_scale"),
        data.get("notes"),
        risk_info["risk_score"],
        risk_info["risk_level"]
    ))

    # Save alerts
    for alert in risk_info.get("alerts", []):
        execute("""
            INSERT INTO risk_alerts (user_id, vital_id, alert_type, severity, message)
            VALUES (%s, %s, %s, %s, %s)
        """, (
            user_id, row["id"],
            alert["type"], alert["severity"], alert["message"]
        ))

    # Automatically trigger a fresh AI forecast if user has enough readings (>=3)
    try:
        # Fetch last 30 readings to identify trend
        history_rows = fetchall("SELECT * FROM vital_readings WHERE user_id = %s ORDER BY reading_date ASC LIMIT 30", (user_id,))
        if len(history_rows) >= 3:
            history_dicts = [dict(r) for r in history_rows]
            res = lstm_predict(history_dicts, days_ahead=7)
            _save_predictions_to_db(user_id, res.get("predictions", []))
    except Exception as e:
        print(f"[AI Forecast Error] Silent failure: {e}")

    return jsonify({
        "reading": _serialize(dict(row)),
        "risk": risk_info
    }), 201


# ─── Get all readings for current user ───────────────────────────────────────
@vitals_bp.route("/vitals", methods=["GET"])
@jwt_required()
def get_vitals():
    email = get_jwt_identity()
    user = fetchone("SELECT id FROM users WHERE email = %s", (email,))
    if not user:
        return jsonify({"error": "User not found"}), 404

    limit = int(request.args.get("limit", 30))
    rows = fetchall("""
        SELECT * FROM vital_readings
        WHERE user_id = %s
        ORDER BY reading_date DESC, recorded_at DESC
        LIMIT %s
    """, (user["id"], limit))

    return jsonify({"readings": [_serialize(dict(r)) for r in rows]}), 200


# ─── Get a single reading ─────────────────────────────────────────────────────
@vitals_bp.route("/vitals/<vital_id>", methods=["GET"])
@jwt_required()
def get_vital(vital_id):
    email = get_jwt_identity()
    user = fetchone("SELECT id FROM users WHERE email = %s", (email,))
    row = fetchone("SELECT * FROM vital_readings WHERE id = %s AND user_id = %s",
                   (vital_id, user["id"]))
    if not row:
        return jsonify({"error": "Not found"}), 404
    return jsonify(_serialize(dict(row))), 200


# ─── Delete a reading ─────────────────────────────────────────────────────────
@vitals_bp.route("/vitals/<vital_id>", methods=["DELETE"])
@jwt_required()
def delete_vital(vital_id):
    email = get_jwt_identity()
    user = fetchone("SELECT id FROM users WHERE email = %s", (email,))
    execute("DELETE FROM vital_readings WHERE id = %s AND user_id = %s",
            (vital_id, user["id"]))
    return jsonify({"message": "Deleted"}), 200


# ─── LSTM predictions ─────────────────────────────────────────────────────────
@vitals_bp.route("/vitals/predict", methods=["GET"])
@jwt_required()
def predict_vitals():
    email = get_jwt_identity()
    user = fetchone("SELECT id FROM users WHERE email = %s", (email,))
    if not user:
        return jsonify({"error": "User not found"}), 404

    # Need at least 3 readings for prediction
    rows = fetchall("""
        SELECT * FROM vital_readings
        WHERE user_id = %s
        ORDER BY reading_date ASC
        LIMIT 30
    """, (user["id"],))

    if len(rows) < 3:
        return jsonify({
            "predictions": [],
            "status": "Incomplete",
            "message": "Need at least 3 readings for AI forecasting.",
            "readings_count": len(rows)
        }), 200

    try:
        history = [dict(r) for r in rows]
        res = lstm_predict(history, days_ahead=7)
        
        _save_predictions_to_db(user["id"], res.get("predictions", []))

        return jsonify(res), 200
    except Exception as e:
        import traceback
        print(f"[Prediction Error] {e}\n{traceback.format_exc()}")
        return jsonify({
            "predictions": [],
            "status": "Error",
            "error": str(e),
            "debug": "An internal error occurred during forecasting."
        }), 500


def _save_predictions_to_db(user_id, predictions):
    """Internal helper to persist forecasts to the database."""
    if not predictions:
        return

    # 1. Clear old forecasts for this user
    execute("DELETE FROM lstm_predictions WHERE user_id = %s", (user_id,))

    # 2. Insert new forecasts
    pred_data = []
    for p in predictions:
        # Pre-cast to standard Python types to avoid "np.float64" errors in the SQL driver
        pred_data.append((
            int(user_id),
            p["predicted_for_date"],
            float(p["pred_temperature"]) if p["pred_temperature"] is not None else None,
            int(p["pred_bp_systolic"]) if p["pred_bp_systolic"] is not None else None,
            int(p["pred_bp_diastolic"]) if p["pred_bp_diastolic"] is not None else None,
            float(p["pred_blood_sugar"]) if p["pred_blood_sugar"] is not None else None,
            int(p["pred_heart_rate"]) if p["pred_heart_rate"] is not None else None,
            float(p["confidence"]),
            str(p["model_version"])
        ))
    
    executemany("""
        INSERT INTO lstm_predictions (
            user_id, predicted_for_date, pred_temperature,
            pred_bp_systolic, pred_bp_diastolic, pred_blood_sugar,
            pred_heart_rate, confidence, model_version
        ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
    """, pred_data)


# ─── Trend summary ────────────────────────────────────────────────────────────
@vitals_bp.route("/vitals/trends", methods=["GET"])
@jwt_required()
def get_trends():
    email = get_jwt_identity()
    user = fetchone("SELECT id FROM users WHERE email = %s", (email,))
    if not user:
        return jsonify({"error": "User not found"}), 404

    rows = fetchall("""
        SELECT * FROM vital_readings
        WHERE user_id = %s
        ORDER BY reading_date ASC
        LIMIT 60
    """, (user["id"],))

    readings = [dict(r) for r in rows]
    summary = get_health_trend_summary(readings)

    return jsonify({"trends": summary, "total_readings": len(readings)}), 200


# ─── Unread alerts ────────────────────────────────────────────────────────────
@vitals_bp.route("/alerts", methods=["GET"])
@jwt_required()
def get_alerts():
    email = get_jwt_identity()
    user = fetchone("SELECT id FROM users WHERE email = %s", (email,))
    if not user:
        return jsonify({"error": "User not found"}), 404

    rows = fetchall("""
        SELECT * FROM risk_alerts
        WHERE user_id = %s
        ORDER BY created_at DESC
        LIMIT 20
    """, (user["id"],))

    return jsonify({"alerts": [_serialize(dict(r)) for r in rows]}), 200


@vitals_bp.route("/alerts/<alert_id>/read", methods=["PATCH"])
@jwt_required()
def mark_alert_read(alert_id):
    email = get_jwt_identity()
    user = fetchone("SELECT id FROM users WHERE email = %s", (email,))
    execute("UPDATE risk_alerts SET is_read = TRUE WHERE id = %s AND user_id = %s",
            (alert_id, user["id"]))
    return jsonify({"message": "Marked as read"}), 200


# ─── Patient profile ──────────────────────────────────────────────────────────
@vitals_bp.route("/patient-profile", methods=["GET"])
@jwt_required()
def get_patient_profile():
    email = get_jwt_identity()
    user = fetchone("SELECT id FROM users WHERE email = %s", (email,))
    if not user:
        return jsonify({"error": "User not found"}), 404
    row = fetchone("SELECT * FROM patient_profiles WHERE user_id = %s", (user["id"],))
    if not row:
        return jsonify({"profile": None}), 200
    return jsonify({"profile": _serialize(dict(row))}), 200


@vitals_bp.route("/patient-profile", methods=["POST", "PUT"])
@jwt_required()
def upsert_patient_profile():
    email = get_jwt_identity()
    user = fetchone("SELECT id FROM users WHERE email = %s", (email,))
    if not user:
        return jsonify({"error": "User not found"}), 404

    d = request.get_json()
    user_id = user["id"]
    existing = fetchone("SELECT id FROM patient_profiles WHERE user_id = %s", (user_id,))

    if existing:
        row = execute_returning("""
            UPDATE patient_profiles SET
                date_of_birth = %s, gender = %s, blood_group = %s,
                height_cm = %s, weight_kg = %s,
                allergies = %s, chronic_conditions = %s,
                emergency_contact_name = %s, emergency_contact_phone = %s,
                updated_at = NOW()
            WHERE user_id = %s RETURNING *
        """, (
            d.get("date_of_birth"), d.get("gender"), d.get("blood_group"),
            d.get("height_cm"), d.get("weight_kg"),
            d.get("allergies", []), d.get("chronic_conditions", []),
            d.get("emergency_contact_name"), d.get("emergency_contact_phone"),
            user_id
        ))
    else:
        row = execute_returning("""
            INSERT INTO patient_profiles (
                user_id, date_of_birth, gender, blood_group,
                height_cm, weight_kg, allergies, chronic_conditions,
                emergency_contact_name, emergency_contact_phone
            ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s) RETURNING *
        """, (
            user_id,
            d.get("date_of_birth"), d.get("gender"), d.get("blood_group"),
            d.get("height_cm"), d.get("weight_kg"),
            d.get("allergies", []), d.get("chronic_conditions", []),
            d.get("emergency_contact_name"), d.get("emergency_contact_phone")
        ))

    return jsonify({"profile": _serialize(dict(row))}), 200


# ─── Serialiser (handle dates, UUIDs) ────────────────────────────────────────
def _serialize(obj):
    from datetime import date as ddate, datetime as ddatetime
    if isinstance(obj, dict):
        return {k: _serialize(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [_serialize(i) for i in obj]
    if isinstance(obj, (ddate, ddatetime)):
        return obj.isoformat()
    if hasattr(obj, "__str__") and type(obj).__name__ in ("UUID", "Decimal"):
        return str(obj)
    return obj
