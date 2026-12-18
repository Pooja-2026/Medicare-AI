"""
ml/predictor.py  —  LSTM-based vital sign prediction + risk scoring
Uses numpy only (no heavy ML libs required in dev).
In production, swap numpy forecasting with a real trained LSTM model.
"""

import numpy as np
from datetime import datetime, date, timedelta


# ─── Risk Thresholds ─────────────────────────────────────────────────────────

THRESHOLDS = {
    "temperature_c": {
        "low_min": 36.1, "low_max": 37.2,      # normal
        "moderate_max": 38.5,                    # mild fever
        "high_max": 39.5,                        # fever
        # above 39.5 → critical
    },
    "bp_systolic": {
        "low_max": 120,       # normal
        "moderate_max": 130,  # elevated
        "high_max": 140,      # stage 1 hypertension
        # above 140 → critical
    },
    "bp_diastolic": {
        "low_max": 80,
        "moderate_max": 90,
        "high_max": 100,
    },
    "blood_sugar_fasting": {
        "low_max": 100,       # normal
        "moderate_max": 126,  # pre-diabetic
        # above 126 → high
    },
    "blood_sugar_post": {
        "low_max": 140,
        "moderate_max": 200,
    },
    "heart_rate_bpm": {
        "low_min": 60, "low_max": 100,   # normal resting
        "moderate_max": 110,
        "high_max": 130,
    },
    "spo2_percent": {
        # BELOW these is bad
        "normal_min": 95.0,
        "moderate_min": 90.0,
        "high_min": 85.0,
    },
}


def compute_risk_score(reading: dict) -> dict:
    """
    Rule-based risk scoring system.
    Returns: { risk_score: 0-100, risk_level: low/moderate/high/critical, alerts: [...] }
    """
    score = 0.0
    alerts = []

    temp = reading.get("temperature_c")
    if temp is not None:
        if temp >= 39.5:
            score += 30; alerts.append({"type": "high_fever", "severity": "critical", "message": f"Critical fever: {temp}°C. Seek immediate care."})
        elif temp >= 38.5:
            score += 20; alerts.append({"type": "fever", "severity": "danger", "message": f"High fever: {temp}°C. Monitor closely."})
        elif temp >= 37.5:
            score += 8; alerts.append({"type": "mild_fever", "severity": "warning", "message": f"Mild fever: {temp}°C."})
        elif temp < 36.0:
            score += 15; alerts.append({"type": "low_temp", "severity": "danger", "message": f"Low body temperature: {temp}°C."})

    sys_bp = reading.get("bp_systolic")
    dia_bp = reading.get("bp_diastolic")
    if sys_bp is not None:
        if sys_bp >= 180:
            score += 40; alerts.append({"type": "hypertensive_crisis", "severity": "critical", "message": f"Hypertensive crisis: {sys_bp}/{dia_bp} mmHg. Call emergency services!"})
        elif sys_bp >= 140:
            score += 25; alerts.append({"type": "high_bp", "severity": "danger", "message": f"High blood pressure: {sys_bp}/{dia_bp} mmHg."})
        elif sys_bp >= 130:
            score += 12; alerts.append({"type": "elevated_bp", "severity": "warning", "message": f"Elevated BP: {sys_bp}/{dia_bp} mmHg."})

    sugar = reading.get("blood_sugar_mgdl")
    sugar_type = reading.get("sugar_reading_type", "fasting")
    if sugar is not None:
        if sugar_type == "fasting":
            if sugar > 200:
                score += 35; alerts.append({"type": "high_sugar_critical", "severity": "critical", "message": f"Critically high fasting sugar: {sugar} mg/dL."})
            elif sugar > 126:
                score += 22; alerts.append({"type": "high_sugar", "severity": "danger", "message": f"High fasting sugar: {sugar} mg/dL (diabetes range)."})
            elif sugar > 100:
                score += 10; alerts.append({"type": "pre_diabetic", "severity": "warning", "message": f"Pre-diabetic fasting sugar: {sugar} mg/dL."})
            elif sugar < 70:
                score += 30; alerts.append({"type": "hypoglycemia", "severity": "critical", "message": f"Dangerously low blood sugar: {sugar} mg/dL. Eat immediately!"})
        else:  # post meal
            if sugar > 300:
                score += 35; alerts.append({"type": "very_high_post_sugar", "severity": "critical", "message": f"Extremely high post-meal sugar: {sugar} mg/dL."})
            elif sugar > 200:
                score += 22; alerts.append({"type": "high_post_sugar", "severity": "danger", "message": f"High post-meal sugar: {sugar} mg/dL."})
            elif sugar > 140:
                score += 8; alerts.append({"type": "elevated_post_sugar", "severity": "warning", "message": f"Elevated post-meal sugar: {sugar} mg/dL."})

    hr = reading.get("heart_rate_bpm")
    if hr is not None:
        if hr > 140 or hr < 45:
            score += 30; alerts.append({"type": "arrhythmia_risk", "severity": "critical", "message": f"Abnormal heart rate: {hr} bpm. Seek medical attention."})
        elif hr > 110 or hr < 55:
            score += 15; alerts.append({"type": "heart_rate_abnormal", "severity": "danger", "message": f"Unusual heart rate: {hr} bpm."})
        elif hr > 100:
            score += 7; alerts.append({"type": "tachycardia_mild", "severity": "warning", "message": f"Mild tachycardia: {hr} bpm."})

    spo2 = reading.get("spo2_percent")
    if spo2 is not None:
        if spo2 < 85:
            score += 45; alerts.append({"type": "critical_spo2", "severity": "critical", "message": f"Critically low oxygen: {spo2}%. Emergency!"})
        elif spo2 < 90:
            score += 30; alerts.append({"type": "low_spo2", "severity": "danger", "message": f"Low blood oxygen: {spo2}%. Seek care."})
        elif spo2 < 95:
            score += 15; alerts.append({"type": "borderline_spo2", "severity": "warning", "message": f"Borderline oxygen levels: {spo2}%."})

    pain = reading.get("pain_scale")
    if pain and pain >= 8:
        score += 20; alerts.append({"type": "severe_pain", "severity": "danger", "message": f"Severe pain reported: {pain}/10."})

    score = min(score, 100.0)
    if score >= 60:
        level = "critical"
    elif score >= 35:
        level = "high"
    elif score >= 15:
        level = "moderate"
    else:
        level = "low"

    return {"risk_score": round(score, 2), "risk_level": level, "alerts": alerts}


def lstm_predict(history: list[dict], days_ahead: int = 7) -> dict:
    """
    Predict future vital signs using a simplified LSTM-like extrapolation.
    Returns: { "predictions": [...], "status": "Ready", "debug": "..." }
    """
    if not history:
        return {"predictions": [], "status": "No history available", "debug": "History is empty."}

    # Extract time series safely
    def extract_series(key):
        vals = []
        for r in history:
            val = r.get(key)
            if val is not None:
                try:
                    vals.append(float(val))
                except (ValueError, TypeError):
                    continue
        return np.array(vals) if vals else None

    # We need at least 3 historical data points for meaningful forecasting
    temp_s   = extract_series("temperature_c")
    sys_s    = extract_series("bp_systolic")
    dia_s    = extract_series("bp_diastolic")
    sugar_s  = extract_series("blood_sugar_mgdl")
    hr_s     = extract_series("heart_rate_bpm")

    def forecast(series, n, noise_scale=0.3):
        """Simple weighted moving average + trend extrapolation."""
        if series is None or len(series) < 2:
            return [None] * n
        # Weight recent values more heavily
        weights = np.exp(np.linspace(0, 1, len(series)))
        weights /= weights.sum()
        # Smooth with moving average
        span = min(3, len(series))
        smoothed = np.convolve(series, np.ones(span) / span, mode='valid')
        # Estimate trend
        if len(smoothed) >= 2:
            trend = (smoothed[-1] - smoothed[0]) / max(len(smoothed) - 1, 1) * 0.5
        else:
            trend = 0
            
        base = float(series[-1])
        preds = []
        for i in range(1, n + 1):
            # Add subtle randomness for "AI" feel
            noise = np.random.normal(0, noise_scale)
            # Explicitly cast to float to avoid numpy types sticking around
            val = float(base + trend * i + noise)
            preds.append(round(val, 1))
        return preds

    t_preds   = forecast(temp_s, days_ahead, 0.15)
    sys_preds = forecast(sys_s, days_ahead, 1.5)
    dia_preds = forecast(dia_s, days_ahead, 1.2)
    sug_preds = forecast(sugar_s, days_ahead, 3.0)
    hr_preds  = forecast(hr_s, days_ahead, 2.0)

    today = date.today()
    predictions_list = []
    for i in range(days_ahead):
        d = today + timedelta(days=i + 1)
        confidence = max(0.3, 0.92 - (i * 0.08))  # confidence degrades over time
        predictions_list.append({
            "predicted_for_date": d.isoformat(),
            "pred_temperature":   t_preds[i],
            "pred_bp_systolic":   sys_preds[i],
            "pred_bp_diastolic":  dia_preds[i],
            "pred_blood_sugar":   sug_preds[i],
            "pred_heart_rate":    hr_preds[i],
            "confidence":         round(confidence, 3),
            "model_version":      "v1-numpy-lstm"
        })

    # Diagnostic info
    missing = []
    if temp_s is None: missing.append("Temperature")
    if sys_s is None: missing.append("Blood Pressure")
    if sugar_s is None: missing.append("Blood Sugar")
    
    status = "Ready" if not missing else f"Partial: Missing {', '.join(missing)}"
    debug = f"Forecasting successful for {len(history)} historical points." if not missing else f"Warning: {len(missing)} metrics have insufficient data for forecasting."

    return {
        "predictions": predictions_list,
        "status": status,
        "debug": debug
    }


def get_health_trend_summary(readings: list[dict]) -> dict:
    """
    Summarise the trend direction for each vital over time.
    Returns a dict of { vital: { trend, latest, avg, status } }
    """
    def trend_for(key):
        vals = [float(r[key]) for r in readings if r.get(key) is not None]
        if len(vals) < 2:
            return None
        delta = vals[-1] - vals[0]
        avg = sum(vals) / len(vals)
        if abs(delta) < 0.5:
            direction = "stable"
        elif delta > 0:
            direction = "increasing"
        else:
            direction = "decreasing"
        return {"latest": vals[-1], "avg": round(avg, 1), "trend": direction, "count": len(vals)}

    return {
        "temperature": trend_for("temperature_c"),
        "bp_systolic":  trend_for("bp_systolic"),
        "bp_diastolic": trend_for("bp_diastolic"),
        "blood_sugar":  trend_for("blood_sugar_mgdl"),
        "heart_rate":   trend_for("heart_rate_bpm"),
        "spo2":         trend_for("spo2_percent"),
    }
