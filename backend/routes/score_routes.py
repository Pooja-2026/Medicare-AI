from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from database import fetchone, fetchall
from datetime import datetime, timedelta
from routes.chat_routes import call_ollama
import json

score_bp = Blueprint('score', __name__)

@score_bp.route('/health-score', methods=['GET'])
@jwt_required()
def get_health_score():
    email = get_jwt_identity()
    user = fetchone("SELECT id, preferred_lang FROM users WHERE email = %s", (email,))
    if not user:
        return jsonify({'error': 'User not found'}), 404
    
    user_id = str(user['id'])
    
    # 1. Vital Score (Weight: 50%)
    # Look at last 5 readings
    vitals = fetchall("SELECT risk_score FROM vital_readings WHERE user_id = %s ORDER BY reading_date DESC LIMIT 5", (user_id,))
    vital_score = 100
    if vitals:
        avg_risk = sum(float(v['risk_score']) for v in vitals) / len(vitals)
        # Assuming risk_score 0 is best, 100 is worst
        vital_score = max(0, 100 - avg_risk)
    
    # 2. Lab Score (Weight: 30%)
    # This would ideally analyze specific lab results. For now, use a simplified metric.
    # In a real app, we'd look for critical values in the last processed lab report.
    lab_score = 100
    # (Placeholder logic: if there are critical alerts in latest lab, reduce score)
    
    # 3. Chat/Emergency Score (Weight: 20%)
    # Check for high emergency level chats in the last 7 days
    seven_days_ago = datetime.utcnow() - timedelta(days=7)
    emergencies = fetchone("SELECT COUNT(*) as count FROM chat_messages WHERE user_id = %s AND emergency_level = 'high' AND created_at > %s", 
                            (user_id, seven_days_ago))
    emergency_penalty = (emergencies['count'] * 20) if emergencies else 0
    
    # Calculate final score
    health_score = int((vital_score * 0.7) + (lab_score * 0.3) - emergency_penalty)
    health_score = max(0, min(100, health_score))
    status = "Excellent" if health_score > 85 else "Good" if health_score > 70 else "Fair" if health_score > 50 else "Poor"

    print(f"[Score] Calculated for {email}: {health_score} ({status})")

    # 4. Generate AI Health Insights (Proactive Advice)
    # Combine data for LLM context
    latest_vital = vitals[0] if vitals else {}
    insight_prompt = (
        f"Based on: Health Score {health_score}/100, Latest Risk {latest_vital.get('risk_score', 'N/A')}. "
        f"Generate 3 extremely short, proactive health insights (max 10 words each). "
        f"Focus on diet, lifestyle, and quick actions. Format: Just the 3 sentences."
    )
    
    # Get user language preference
    lang = user.get('preferred_lang', 'English')
    print(f"[Score] Generating insights in {lang}...")
    ai_raw = call_ollama([{"role": "user", "content": insight_prompt}], user_language=lang, 
                         system_prompt="You are a proactive health coach. Give 3 tiny, ultra-practical tips.")
    
    # Clean and split into list
    insights = []
    if ai_raw and not ai_raw.startswith('{'): # Only split if it's not an error JSON
        insights = [line.strip("- ").strip("123. ") for line in ai_raw.strip().split("\n") if line.strip()][:3]
    elif ai_raw and "Error reaching AI" in ai_raw:
        insights = ["Ollama AI is offline. Start it to see insights!"]
    
    print(f"[Score] Generated {len(insights)} insights.")

    return jsonify({
        'score': health_score,
        'status': status,
        'breakdown': {
            'vitals': int(vital_score),
            'labs': int(lab_score),
            'penalties': int(emergency_penalty)
        },
        'insights': insights
    }), 200
