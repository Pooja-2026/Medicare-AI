"""
lab_routes.py
Flask routes for Lab Report Analyzer feature.
Endpoints:
  POST /api/lab/analyze        — upload PDF/image, extract + analyze
  POST /api/lab/ai-explain     — send analysis to Ollama for simple language explanation
  GET  /api/lab/history        — get past lab report analyses
  DELETE /api/lab/history/<id> — delete a past analysis
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
import json, uuid, os
from datetime import datetime
import requests as http_requests

from lab.extractor import process_lab_report
from lab.analyzer  import analyze_values, format_for_ai_prompt
from database import fetchone, fetchall, execute, execute_returning
from routes.roadmap_routes import generate_roadmap_for_user
import json

lab_bp = Blueprint('lab', __name__)

GROQ_API_KEY = os.environ.get('GROQ_API_KEY')
GROQ_MODEL   = "llama-3.3-70b-versatile"

MAX_FILE_SIZE = 10 * 1024 * 1024   # 10 MB
ALLOWED_TYPES = {'application/pdf', 'image/jpeg', 'image/png',
                 'image/bmp', 'image/tiff', 'image/webp'}
ALLOWED_EXT   = {'.pdf', '.jpg', '.jpeg', '.png', '.bmp', '.tiff', '.tif', '.webp'}


# ─── Routes ──────────────────────────────────────────────────────────────────

@lab_bp.route('/lab/analyze', methods=['POST'])
@jwt_required()
def analyze():
    email = get_jwt_identity()
    user = fetchone("SELECT id, preferred_lang FROM users WHERE email = %s", (email,))
    if not user:
        return jsonify({'error': 'User not found'}), 404

    if 'file' not in request.files:
        return jsonify({'error': 'No file uploaded. Please attach a PDF or image.'}), 400

    file = request.files['file']
    if not file.filename:
        return jsonify({'error': 'Empty filename'}), 400

    # Validate extension
    ext = os.path.splitext(file.filename.lower())[1]
    if ext not in ALLOWED_EXT:
        return jsonify({'error': f'Unsupported file type "{ext}". Upload PDF, JPG, or PNG.'}), 400

    file_bytes = file.read()
    if len(file_bytes) > MAX_FILE_SIZE:
        return jsonify({'error': 'File too large. Maximum size is 10 MB.'}), 413

    gender = request.form.get('gender', 'common').lower()
    report_type = request.form.get('report_type', 'Auto-Detect')

    # ── Run extraction pipeline ──────────────────────────────────────────────
    try:
        extraction = process_lab_report(file_bytes, file.filename)
    except Exception as e:
        return jsonify({'error': f'Could not read file: {str(e)}'}), 500

    matched = extraction.get('matched_values', {})
    extra_findings = extraction.get('extra_findings', [])
    raw_text = extraction.get('raw_text', '')

    if not matched and not extra_findings:
        # Try to give helpful feedback
        if len(raw_text.strip()) < 20:
            msg = ('Could not extract any meaningful text from this file. '
                   'Please ensure the image is clear and high-resolution.')
        else:
            msg = ('No recognizable medical findings or lab values were found in this report. '
                   'Please ensure the file contains standard lab results or a clear medical summary.')
        return jsonify({
            'error': msg,
            'raw_text_preview': raw_text[:500]
        }), 422

    # ── Analyze values ────────────────────────────────────────────────────────
    analysis = analyze_values(matched, gender, extra_findings)

    # ── Get AI explanation from Ollama ────────────────────────────────────────
    preferred_lang = user.get('preferred_lang', 'English')
    ai_summary = _get_ai_explanation(analysis, raw_text, report_type, preferred_lang)

    # ── Save to history (PostgreSQL) ───────────────────────────────────────────
    row = execute_returning("""
        INSERT INTO lab_reports (user_id, filename, report_type, gender, analysis, ai_summary, raw_text_preview)
        VALUES (%s, %s, %s, %s, %s, %s, %s)
        RETURNING id
    """, (
        user['id'], file.filename, report_type, gender,
        json.dumps(analysis), ai_summary, raw_text[:1000]
    ))
    record_id = row['id']

    # ── Trigger Roadmap Generation if Risk is High/Moderate ────────────────
    if analysis.get('overall_risk') in ('moderate', 'high', 'critical'):
        print(f"[Roadmap] Triggering generation for user {user['id']} (Risk: {analysis['overall_risk']})")
        generate_roadmap_for_user(user['id'], record_id, analysis.get('summary', {}), preferred_lang)

    return jsonify({
        'id':          record_id,
        'analysis':    analysis,
        'ai_summary':  ai_summary,
        'parameters_found': len(matched),
        'filename':    file.filename,
    }), 200


@lab_bp.route('/lab/history', methods=['GET'])
@jwt_required()
def get_history():
    email = get_jwt_identity()
    user = fetchone("SELECT id FROM users WHERE email = %s", (email,))
    
    rows = fetchall("""
        SELECT id, filename, report_type, uploaded_at, analysis
        FROM lab_reports
        WHERE user_id = %s
        ORDER BY uploaded_at DESC
        LIMIT 20
    """, (user['id'],))

    summaries = [{
        'id':           r['id'],
        'filename':     r['filename'],
        'report_type':  r.get('report_type', 'Unknown'),
        'uploaded_at':  r['uploaded_at'].isoformat() if hasattr(r['uploaded_at'], 'isoformat') else r['uploaded_at'],
        'overall_risk': r['analysis'].get('overall_risk', 'low'),
        'summary':      r['analysis'].get('summary', {}),
    } for r in rows]

    return jsonify({'history': summaries}), 200


@lab_bp.route('/lab/history/<report_id>', methods=['GET'])
@jwt_required()
def get_report(report_id):
    email = get_jwt_identity()
    user = fetchone("SELECT id FROM users WHERE email = %s", (email,))
    
    row = fetchone("SELECT * FROM lab_reports WHERE id = %s AND user_id = %s",
                   (report_id, user['id']))
                   
    if not row:
        return jsonify({'error': 'Report not found'}), 404
    
    # Format dates for JSON
    if hasattr(row['uploaded_at'], 'isoformat'):
        row['uploaded_at'] = row['uploaded_at'].isoformat()
    if 'created_at' in row and hasattr(row['created_at'], 'isoformat'):
        row['created_at'] = row['created_at'].isoformat()
        
    return jsonify(row), 200


@lab_bp.route('/lab/history/<report_id>', methods=['DELETE'])
@jwt_required()
def delete_report(report_id):
    email = get_jwt_identity()
    user = fetchone("SELECT id FROM users WHERE email = %s", (email,))
    
    execute("DELETE FROM lab_reports WHERE id = %s AND user_id = %s",
            (report_id, user['id']))
            
    return jsonify({'message': 'Deleted'}), 200


# ─── AI explanation ───────────────────────────────────────────────────────────

def _get_ai_explanation(analysis: dict, raw_text: str, report_type: str = "Auto-Detect", preferred_lang: str = "English") -> str:
    """Ask Groq to explain the lab results in simple patient-friendly language."""

    prompt_content = format_for_ai_prompt(analysis, raw_text, report_type)

    system = f"""You are a helpful medical assistant explaining lab report results to a patient in very simple, friendly language.
The patient may not have medical knowledge.
Rules:
- IMPORTANT: You MUST generate your ENTIRE explanation in {preferred_lang}.
- Use simple everyday words. Avoid medical jargon.
- Be empathetic and reassuring where possible.
- For abnormal values, clearly explain what it means and what to do next.
- For critical values, strongly urge immediate medical attention.
- Structure your response clearly with line breaks.
- Start with an overall summary sentence.
- Keep total response under 300 words.
- End with: "Please share this report with your doctor for proper diagnosis and treatment." (Translated to {preferred_lang})
- NEVER diagnose. NEVER prescribe specific medicines by name."""

    if not GROQ_API_KEY:
        print("[Lab] Warning: GROQ_API_KEY is missing, falling back to static explanation.")
        return _fallback_explanation(analysis)

    payload = {
        "model": GROQ_MODEL,
        "messages": [
            {"role": "system", "content": system},
            {"role": "user", "content": f"Please explain these medical results in {preferred_lang}:\n\n{prompt_content}\n\nFull Raw Context:\n{raw_text[:5000]}"}
        ],
        "temperature": 0.2,
        "max_tokens": 1000
    }

    headers = {
        "Authorization": f"Bearer {GROQ_API_KEY.strip('\"')}",
        "Content-Type": "application/json"
    }

    try:
        resp = http_requests.post(
            "https://api.groq.com/openai/v1/chat/completions",
            json=payload,
            headers=headers,
            timeout=180
        )
        resp.raise_for_status()
        return resp.json()["choices"][0]["message"]["content"]
    except Exception as e:
        print(f"[Lab Groq Error] {str(e)}")
        # Fallback: generate explanation from analysis data directly
        return _fallback_explanation(analysis)


def _fallback_explanation(analysis: dict) -> str:
    """Generate a plain-text explanation without Ollama."""
    lines = []
    summary = analysis.get('summary', {})
    risk = analysis.get('overall_risk', 'low')

    if risk == 'critical':
        lines.append("🚨 URGENT: Some values in your report are at critical levels. Please see a doctor immediately.")
    elif risk == 'high':
        lines.append("⚠️ Your report shows several values outside the normal range that need attention.")
    elif risk == 'moderate':
        lines.append("Your report shows some values that are slightly outside the normal range.")
    else:
        lines.append("✅ Good news! Most of your lab values appear to be within the normal range.")

    lines.append("")
    for result in analysis.get('results', []):
        if result['status'] != 'normal':
            lines.append(f"• {result['message']}")
            if result.get('advice'):
                lines.append(f"  → What to do: {result['advice']}")
            lines.append("")

    lines.append("Please share this report with your doctor for proper diagnosis and treatment.")
    return "\n".join(lines)
