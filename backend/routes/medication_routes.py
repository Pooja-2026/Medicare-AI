from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
import uuid
from database import fetchone, fetchall, execute, execute_returning
from routes.chat_routes import call_ollama
import json

medication_bp = Blueprint('medications', __name__)

@medication_bp.route('/medications', methods=['GET'])
@jwt_required()
def get_medications():
    email = get_jwt_identity()
    user = fetchone("SELECT id FROM users WHERE email = %s", (email,))
    if not user:
        return jsonify({'error': 'User not found'}), 404
    
    meds = fetchall("SELECT * FROM medications WHERE user_id = %s ORDER BY created_at DESC", (user['id'],))
    return jsonify({'medications': meds}), 200

@medication_bp.route('/medications', methods=['POST'])
@jwt_required()
def add_medication():
    email = get_jwt_identity()
    user = fetchone("SELECT id, preferred_lang FROM users WHERE email = %s", (email,))
    if not user:
        return jsonify({'error': 'User not found'}), 404
    
    data = request.get_json()
    name = data.get('name')
    print(f"[Meds] Adding medication: {name} for {email}")
    dosage = data.get('dosage')
    frequency = data.get('frequency')
    start_date = data.get('start_date')
    end_date = data.get('end_date')

    if not name:
        return jsonify({'error': 'Medicine name is required'}), 400

    # Get user language
    lang = user.get('preferred_lang') or 'English'

    # Generate AI safety tips with a dedicated prompt
    med_prompt = (
        f"For the medication '{name}', first identify exactly which disease or condition it is commonly used to treat. "
        f"Then provide safety tips, precautions, side effects, and WHEN to take it (specifically mentioning if it's best taken only when symptoms are present). "
        f"Include the standard daily limit for this medication and clear instructions to: "
        f"1. Stop taking it once you feel better. "
        f"2. Consult a doctor if symptoms persist even after the standard duration of treatment. "
        f"\n\nDETAILED DIETARY ADVICE: "
        f"Provide a comprehensive and medically accurate guide on: "
        f"- WHAT TO EAT: Foods that help with recovery or improve the medication's absorption. "
        f"- WHAT NOT TO EAT: Specific foods, drinks, or supplements that may interact negatively with {name} or worsen the condition. "
        f"Format strictly as clean HTML. "
        f"Start with a very prominent, colored headline for the disease/condition (e.g., <h3 style='color: #4F46E5; margin-top: 0; margin-bottom: 4px;'>उपयोग: [Disease Name]</h3>). "
        f"Followed by a subsection for safety guidelines (e.g., <h4 style='color: #E11D48; margin-top: 12px; margin-bottom: 8px;'>सुरक्षा दिशानिर्देश</h4>). "
        f"Use an HTML <ul> list for all points. "
        f"CRITICAL: Keep the actual medicine name '{name}' strictly in ENGLISH, do not translate or transliterate the drug name! "
        f"The rest of the tips MUST be strictly in {lang}."
    )
    system_msg = (
        f"You are a medical assistant. Output ONLY valid HTML code. No markdown or backticks. "
        f"Use <ul> and <li> for readability. Keep medicine names purely in English. The surrounding text MUST be {lang}."
    )
    
    tips = call_ollama([{"role": "user", "content": med_prompt}], user_language=lang, system_prompt=system_msg)
    
    # Clean up any potential AI chatter
    tips_text = tips.strip()
    if tips_text.startswith('{'): # Fallback if AI still outputs JSON
        try:
            parsed = json.loads(tips_text)
            tips_text = parsed.get('symptom_summary', parsed.get('message', tips_text))
        except: pass

    med = execute_returning("""
        INSERT INTO medications (user_id, name, dosage, frequency, start_date, end_date, safety_tips)
        VALUES (%s, %s, %s, %s, %s, %s, %s)
        RETURNING *
    """, (user['id'], name, dosage, frequency, start_date, end_date, tips_text))

    return jsonify({'message': 'Medication added', 'medication': med}), 201

@medication_bp.route('/medications/<med_id>', methods=['DELETE'])
@jwt_required()
def delete_medication(med_id):
    email = get_jwt_identity()
    user = fetchone("SELECT id FROM users WHERE email = %s", (email,))
    execute("DELETE FROM medications WHERE id = %s AND user_id = %s", (med_id, user['id']))
    return jsonify({'message': 'Medication deleted'}), 200
