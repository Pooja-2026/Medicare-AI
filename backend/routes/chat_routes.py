from flask import Blueprint, request, jsonify, send_file
from flask_jwt_extended import jwt_required, get_jwt_identity
import requests as http_requests
import json, uuid, os, io
from datetime import datetime
from database import fetchone, fetchall, execute, execute_returning

chat_bp = Blueprint('chat', __name__)

OLLAMA_BASE_URL = os.environ.get('OLLAMA_BASE_URL', 'http://127.0.0.1:11434')
OLLAMA_MODEL    = os.environ.get('OLLAMA_MODEL', 'llama3.2:1b') # Switched to 1B for speed on standard CPUs
GROQ_API_KEY    = os.environ.get('GROQ_API_KEY')
GROQ_MODEL      = "llama-3.1-8b-instant"

# ─── System prompt — supports English, Hindi, Marathi, Spanish + all others ──
SYSTEM_PROMPT = """You are MediCare AI, a professional healthcare assistant.
STRICT RULES:
1. Respond ONLY in the User's preferred language.
2. RISK ASSESSMENT: Every response MUST start with `[RISK: LOW]`, `[RISK: MODERATE]`, or `[RISK: HIGH]`.
3. EMERGENCY DETECTOR: If user mentions chest pain, severe difficulty breathing, sudden weakness, or heavy bleeding, ALWAYS set `[RISK: HIGH]` and advise calling 112/911 immediately.
4. STRUCTURE: Use the following Markdown structure for health queries:
   ### Summary
   Brief overview of the situation.
   ### Symptoms & Warning Signs
   List relevant symptoms to watch for.
   ### Remedies & Self-Care
   Actionable steps for relief.
   ### Precautions
   What to avoid.
   ### Medical Advice
   When to see a doctor.
5. DISCLAIMER: End with "This is not a medical diagnosis. Consult a doctor for emergencies."
6. Keep responses clinical, concise, and professional."""


def call_ollama(messages: list, user_language: str = "English", system_prompt: str = None) -> str:
    # --- GLOBAL SAFETY LAYER ---
    safety_guardrails = (
        "SAFETY: Strictly use Fahrenheit (°F) for body temp. Never suggest 104°C baths. "
        "Suggest water/ORS for hydration, NOT coffee/caffeine. Use clinical facts only."
    )
    
    base_system = system_prompt if system_prompt else SYSTEM_PROMPT
    if "the User's preferred language." in base_system:
        base_system = base_system.replace("the User's preferred language.", f"the User's preferred language, which is {user_language}.")
        
    effective_system = f"{safety_guardrails}\n\n{base_system}"
    
    if user_language.lower() == "english":
        lang_instruction = "Output ONLY in English. Focus on clinical accuracy and clarity."
    else:
        lang_instruction = f"Output ONLY in {user_language} script. No English (except for markdown headers if necessary). Focus on clinical accuracy and clarity."

    # --- STRICTLY GROQ ---
    if not GROQ_API_KEY:
        return "[RISK: LOW]\nGroq API key is missing. Please add GROQ_API_KEY in the .env file."

    print(f"[AI] Using Groq Cloud AI ({GROQ_MODEL})")
    groq_url = "https://api.groq.com/openai/v1/chat/completions"
    headers = {
        "Authorization": f"Bearer {GROQ_API_KEY.strip('\"')}",
        "Content-Type": "application/json"
    }
    payload = {
        "model": "llama-3.3-70b-versatile", # upgraded to 70B for flawless Hindi/Regional language generation!
        "messages": [{"role": "system", "content": effective_system + "\n" + lang_instruction}] + messages,
        "temperature": 0.2,
        "max_tokens": 1024
    }
    try:
        resp = http_requests.post(groq_url, json=payload, headers=headers, timeout=30)
        resp.raise_for_status()
        return resp.json()["choices"][0]["message"]["content"]
    except Exception as e:
        print(f"[Groq Error] {str(e)}")
        if hasattr(e, 'response') and e.response is not None:
             print(e.response.text)
        return "[RISK: LOW]\nError reaching Groq Cloud AI. Please check your API key or connection."


def translate_to_english(text: str) -> str:
    """Fast, silent translation to English for storage."""
    if not text or not GROQ_API_KEY:
        return text
    
    # Quick regex check: If no non-ASCII chars, it's likely English or simple text
    import re
    if all(ord(c) < 128 for c in text):
        return text

    print(f"[AI] Translating '{text[:20]}...' to English for storage")
    url = "https://api.groq.com/openai/v1/chat/completions"
    headers = {
        "Authorization": f"Bearer {GROQ_API_KEY.strip('\"')}",
        "Content-Type": "application/json"
    }
    payload = {
        "model": "llama-3.1-8b-instant", # smaller 8B for speed
        "messages": [
            {"role": "system", "content": "You are a professional translator. Translate the text to English ONLY. Do not add any explanation or preamble. If's it's already English, just repeat it."},
            {"role": "user", "content": text}
        ],
        "temperature": 0.1,
        "max_tokens": 512
    }
    try:
        resp = http_requests.post(url, json=payload, headers=headers, timeout=10)
        resp.raise_for_status()
        return resp.json()["choices"][0]["message"]["content"].strip()
    except Exception as e:
        print(f"[Translation Error] {e}")
        return text


@chat_bp.route('/chat', methods=['POST'])
@jwt_required()
def chat():
    email = get_jwt_identity()
    data = request.get_json()
    messages = data.get('messages', [])
    session_id = data.get('session_id')
    session_title = data.get('session_title', 'Health Consultation')

    if not messages:
        return jsonify({'error': 'No messages provided'}), 400

    user = fetchone("SELECT id, preferred_lang as lang FROM users WHERE email = %s", (email,))
    if not user:
        return jsonify({'error': 'User session invalid.'}), 401
    
    user_id = str(user['id'])
    user_lang = user.get('lang', 'English')
    
    print(f"[Chat] Request from {email} (Lang: {user_lang})")
    raw = call_ollama(messages, user_lang, SYSTEM_PROMPT)

    # Extract risk level from [RISK: XXX]
    emergency_level = "low"
    cleaned_content = raw
    
    # Check for [RISK: XXX] pattern
    import re
    risk_match = re.search(r'\[RISK:\s*(LOW|MODERATE|HIGH)\]', raw, re.IGNORECASE)
    if risk_match:
        emergency_level = risk_match.group(1).lower()
        # Remove the risk tag from the content shown to user
        cleaned_content = re.sub(r'\[RISK:\s*(LOW|MODERATE|HIGH)\]', '', raw, flags=re.IGNORECASE).strip()
    else:
        # Fallback to substrings if exact tag is missing
        if "HIGH" in raw.upper(): emergency_level = "high"
        elif "MODERATE" in raw.upper(): emergency_level = "moderate"

    if not session_id:
        en_title = translate_to_english(session_title)
        session = execute_returning("INSERT INTO chat_sessions (user_id, title) VALUES (%s, %s) RETURNING id",
                                   (user_id, en_title))
        session_id = session['id']

    # Translate user input to English for DB storage
    en_user_msg = translate_to_english(messages[-1]['content'])
    
    # Save User message (English version for DB logs)
    execute("INSERT INTO chat_messages (session_id, user_id, role, content) VALUES (%s, %s, %s, %s)",
            (session_id, user_id, 'user', en_user_msg))

    # Translate assistant response to English for DB storage
    en_assistant_msg = translate_to_english(cleaned_content)

    # Save Assistant message - English version for DB logs
    execute("""
        INSERT INTO chat_messages (session_id, user_id, role, content, emergency_level)
        VALUES (%s, %s, %s, %s, %s)
    """, (
        session_id, user_id, 'assistant', en_assistant_msg, emergency_level
    ))

    return jsonify({'session_id': session_id, 'response': cleaned_content, 'emergency_level': emergency_level}), 200


@chat_bp.route('/history', methods=['GET'])
@jwt_required()
def get_history():
    email = get_jwt_identity()
    user = fetchone("SELECT id FROM users WHERE email = %s", (email,))
    sessions = fetchall("""
        SELECT s.id, s.title, s.created_at, s.updated_at, COUNT(m.id) as message_count
        FROM chat_sessions s
        LEFT JOIN chat_messages m ON s.id = m.session_id
        WHERE s.user_id = %s
        GROUP BY s.id
        ORDER BY s.updated_at DESC
    """, (str(user['id']),))
    return jsonify({'sessions': sessions}), 200


@chat_bp.route('/history/<session_id>', methods=['GET'])
@jwt_required()
def get_session(session_id):
    email = get_jwt_identity()
    user = fetchone("SELECT id FROM users WHERE email = %s", (email,))
    session = fetchone("SELECT * FROM chat_sessions WHERE id = %s AND user_id = %s", (session_id, str(user['id'])))
    if not session:
        return jsonify({'error': 'Session not found'}), 404
    
    msgs = fetchall("SELECT role, content, language, symptom_summary, possible_causes, self_care_tips as self_care_suggestions, warning_signs, medical_advice as seek_medical_attention, emergency_level, disclaimer FROM chat_messages WHERE session_id = %s ORDER BY created_at ASC", (session_id,))
    
    # Map back to 'parsed' structure for frontend
    formatted_msgs = []
    for m in msgs:
        msg = {'role': m['role'], 'content': m['content']}
        if m['role'] == 'assistant':
            msg['parsed'] = {k: v for k, v in m.items() if k not in ['role', 'content']}
        formatted_msgs.append(msg)

    return jsonify({'id': session['id'], 'title': session['title'], 'messages': formatted_msgs}), 200


@chat_bp.route('/history/<session_id>', methods=['DELETE'])
@jwt_required()
def delete_session(session_id):
    email = get_jwt_identity()
    user = fetchone("SELECT id FROM users WHERE email = %s", (email,))
    execute("DELETE FROM chat_sessions WHERE id = %s AND user_id = %s", (session_id, str(user['id'])))
    return jsonify({'message': 'Session deleted'}), 200


# ─────────────────────────────────────────────────────────────────────────────
#  ATTRACTIVE PDF DOWNLOAD
# ─────────────────────────────────────────────────────────────────────────────
@chat_bp.route('/download', methods=['GET'])
@jwt_required()
def download_history():
    email = get_jwt_identity()
    user = fetchone("SELECT id, name FROM users WHERE email = %s", (email,))
    user_id = str(user['id'])
    username = user['name']

    # Fetch all sessions and messages from DB
    sessions_db = fetchall("SELECT id, title, created_at FROM chat_sessions WHERE user_id = %s ORDER BY created_at DESC", (user_id,))
    
    sessions_full = []
    for s in sessions_db:
        msgs = fetchall("SELECT role, content, language, symptom_summary, possible_causes, self_care_tips as self_care_suggestions, warning_signs, medical_advice as seek_medical_attention, emergency_level, disclaimer FROM chat_messages WHERE session_id = %s ORDER BY created_at ASC", (s['id'],))
        
        formatted_msgs = []
        for m in msgs:
            msg = {'role': m['role'], 'content': m['content']}
            if m['role'] == 'assistant':
                msg['parsed'] = {k: v for k, v in m.items() if k not in ['role', 'content']}
            formatted_msgs.append(msg)
            
        sessions_full.append({
            'id': s['id'],
            'title': s['title'],
            'created_at': s['created_at'].isoformat() if hasattr(s['created_at'], 'isoformat') else s['created_at'],
            'messages': formatted_msgs
        })

    buf = generate_pdf(sessions_full, username, email)
    buf.seek(0)
    filename = f"MediCare_Report_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.pdf"
    return send_file(buf, mimetype='application/pdf', as_attachment=True, download_name=filename)


def generate_pdf(sessions, username, email):
    """Generate an attractive multi-page PDF health report using reportlab."""
    from reportlab.lib.pagesizes import A4
    from reportlab.lib import colors
    from reportlab.lib.units import mm
    from reportlab.lib.styles import ParagraphStyle
    from reportlab.platypus import (SimpleDocTemplate, Paragraph, Spacer,
                                    Table, TableStyle, HRFlowable, PageBreak)
    from reportlab.lib.enums import TA_CENTER
    from reportlab.pdfbase import pdfmetrics
    from reportlab.pdfbase.ttfonts import TTFont

    # Register Unicode-compatible fonts from Windows system
    try:
        # Nirmala UI is the standard Windows font for Indic scripts (Hindi, etc.)
        pdfmetrics.registerFont(TTFont('Nirmala', 'C:/Windows/Fonts/Nirmala.ttc'))
        pdfmetrics.registerFont(TTFont('Nirmala-Bold', 'C:/Windows/Fonts/Nirmala.ttc', subfontIndex=1))
        MAIN_FONT = 'Nirmala'
        BOLD_FONT = 'Nirmala-Bold'
    except Exception as e:
        print(f"[PDF Font Warning] Could not register Nirmala.ttc: {e}. Falling back to Arial.")
        try:
            pdfmetrics.registerFont(TTFont('Arial', 'C:/Windows/Fonts/Arial.ttf'))
            MAIN_FONT = 'Arial'
            BOLD_FONT = 'Arial' # Arial.ttf is usually just regular, but we'll use it
        except:
            print("[PDF Font Error] Could not register Arial.ttf. Falling back to default.")
            MAIN_FONT = 'Helvetica'
            BOLD_FONT = 'Helvetica-Bold'

    buf = io.BytesIO()
    PAGE_W, PAGE_H = A4
    MARGIN = 18 * mm

    # Colour palette
    PURPLE       = colors.HexColor('#6B21A8')
    PURPLE_LIGHT = colors.HexColor('#9333EA')
    PINK         = colors.HexColor('#E11D48')
    PURPLE_PALE  = colors.HexColor('#F3E8FF')
    GREY_DARK    = colors.HexColor('#6B7280')
    GREY_MID     = colors.HexColor('#E5E7EB')
    GREEN        = colors.HexColor('#16A34A')
    ORANGE       = colors.HexColor('#D97706')
    WHITE        = colors.white
    DARK         = colors.HexColor('#1F2937')

    level_colors = {'low': GREEN, 'moderate': ORANGE, 'high': PINK, 'critical': PINK}
    level_bg = {
        'low':      colors.HexColor('#F0FDF4'),
        'moderate': colors.HexColor('#FFFBEB'),
        'high':     colors.HexColor('#FFF1F2'),
        'critical': colors.HexColor('#FFF1F2')
    }

    def p(text, **kw):
        # Default font to our registered Unicode font
        if 'fontName' not in kw: kw['fontName'] = MAIN_FONT
        return Paragraph(str(text), ParagraphStyle('x', **kw))

    def markdown_to_pdf_html(text):
        """Simple converter for basic Markdown to ReportLab's HTML-like tags."""
        import re
        # Headers: ### Title -> <br/><b>Title</b><br/>
        text = re.sub(r'###\s*(.*)', r'<br/><b>\1</b><br/>', text)
        # Bold: **text** -> <b>text</b>
        text = re.sub(r'\*\*(.*?)\*\*', r'<b>\1</b>', text)
        # Lists: - Item -> &bull; Item
        text = re.sub(r'^-\s*(.*)', r'&bull; \1', text, flags=re.IGNORECASE | re.MULTILINE)
        # Line breaks
        text = text.replace('\n', '<br/>')
        return text

    story = []
    total_msgs = sum(len(s.get('messages', [])) for s in sessions)
    high_count = sum(1 for s in sessions
                     for m in s.get('messages', [])
                     if m.get('parsed', {}).get('emergency_level') == 'high')

    # ── COVER PAGE ──────────────────────────────────────────────────────────────
    story.append(Spacer(1, 10*mm))
    # Title banner
    banner = Table(
        [[p('MediCare AI', fontName=BOLD_FONT, fontSize=28, textColor=WHITE, alignment=TA_CENTER)],
         [p('Health Consultation Report', fontName=MAIN_FONT, fontSize=14, textColor=colors.HexColor('#E9D5FF'), alignment=TA_CENTER)]],
        colWidths=[PAGE_W - 2*MARGIN]
    )
    banner.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), PURPLE),
        ('TOPPADDING', (0,0), (-1,-1), 24),
        ('BOTTOMPADDING', (0,0), (-1,-1), 24),
        ('ROUNDEDCORNERS', [12]),
    ]))
    story.append(banner)
    story.append(Spacer(1, 8*mm))

    # Patient info card
    info_rows = [
        ('Patient Name',  username),
        ('Email Address', email),
        ('Report Date',   datetime.utcnow().strftime('%d %B %Y, %H:%M UTC')),
        ('Total Sessions', str(len(sessions))),
        ('Total Messages', str(total_msgs)),
        ('High Risk Alerts', str(high_count)),
    ]
    info_data = [[p(k, fontName=BOLD_FONT, fontSize=9, textColor=GREY_DARK),
                  p(v, fontName=MAIN_FONT, fontSize=10, textColor=DARK)] for k, v in info_rows]
    info_table = Table(info_data, colWidths=[55*mm, PAGE_W - 2*MARGIN - 55*mm])
    info_table.setStyle(TableStyle([
        ('ROWBACKGROUNDS', (0,0), (-1,-1), [WHITE, PURPLE_PALE]),
        ('BOX', (0,0), (-1,-1), 0.5, PURPLE_LIGHT),
        ('INNERGRID', (0,0), (-1,-1), 0.3, GREY_MID),
        ('TOPPADDING', (0,0), (-1,-1), 8),
        ('BOTTOMPADDING', (0,0), (-1,-1), 8),
        ('LEFTPADDING', (0,0), (-1,-1), 12),
        ('RIGHTPADDING', (0,0), (-1,-1), 12),
        ('ROUNDEDCORNERS', [8]),
    ]))
    story.append(info_table)
    story.append(Spacer(1, 8*mm))

    # Stats row
    stats = [('Consultations', str(len(sessions)), PURPLE),
             ('Messages', str(total_msgs), PURPLE_LIGHT),
             ('High Risk', str(high_count), PINK)]
    w3 = (PAGE_W - 2*MARGIN - 4*mm) / 3
    stat_cells = []
    for label, val, col in stats:
        cell = Table([
            [p(val,   fontName=BOLD_FONT, fontSize=26, textColor=col, alignment=TA_CENTER)],
            [p(label, fontName=MAIN_FONT,      fontSize=9,  textColor=GREY_DARK, alignment=TA_CENTER)],
        ], colWidths=[w3])
        cell.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,-1), PURPLE_PALE),
            ('BOX', (0,0), (-1,-1), 0.5, PURPLE_LIGHT),
            ('TOPPADDING', (0,0), (-1,-1), 12),
            ('BOTTOMPADDING', (0,0), (-1,-1), 12),
            ('ROUNDEDCORNERS', [8]),
        ]))
        stat_cells.append(cell)
    stat_row = Table([stat_cells], colWidths=[w3, w3, w3])
    stat_row.setStyle(TableStyle([('LEFTPADDING',(0,0),(-1,-1),2),('RIGHTPADDING',(0,0),(-1,-1),2)]))
    story.append(stat_row)
    story.append(Spacer(1, 8*mm))

    # Disclaimer box
    disc = ('IMPORTANT: This report is generated by MediCare AI for informational purposes only. '
            'It does NOT provide medical diagnoses or prescriptions. Always consult a qualified '
            'healthcare professional. For emergencies call 112 or your local emergency number.')
    disc_table = Table([[p(disc, fontName=MAIN_FONT, fontSize=8, textColor=DARK, leading=13)]],
                       colWidths=[PAGE_W - 2*MARGIN])
    disc_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#FFF7ED')),
        ('BOX', (0,0), (-1,-1), 1, ORANGE),
        ('TOPPADDING', (0,0), (-1,-1), 10),
        ('BOTTOMPADDING', (0,0), (-1,-1), 10),
        ('LEFTPADDING', (0,0), (-1,-1), 12),
        ('RIGHTPADDING', (0,0), (-1,-1), 12),
        ('ROUNDEDCORNERS', [6]),
    ]))
    story.append(disc_table)
    story.append(PageBreak())

    # ── SESSION PAGES ──────────────────────────────────────────────────────────
    for si, session in enumerate(sessions, 1):
        # Session header bar
        hdr = Table(
            [[p(f'Session {si}  |  {session.get("title","Health Consultation")}',
               fontName=BOLD_FONT, fontSize=12, textColor=WHITE)]],
            colWidths=[PAGE_W - 2*MARGIN]
        )
        hdr.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,-1), PURPLE),
            ('TOPPADDING', (0,0), (-1,-1), 10),
            ('BOTTOMPADDING', (0,0), (-1,-1), 10),
            ('LEFTPADDING', (0,0), (-1,-1), 14),
            ('ROUNDEDCORNERS', [8]),
        ]))
        story.append(hdr)
        date_str = session.get('created_at', '')[:16].replace('T', '  ') if session.get('created_at') else ''
        story.append(p(f'Date: {date_str} UTC   Messages: {len(session.get("messages",[]))}',
                       fontName=MAIN_FONT, fontSize=8, textColor=GREY_DARK))
        story.append(Spacer(1, 4*mm))

        for msg in session.get('messages', []):
            role = msg.get('role', '')

            if role == 'user':
                # User bubble
                ut = Table(
                    [[p('You asked:', fontName=BOLD_FONT, fontSize=8, textColor=colors.HexColor('#E9D5FF'))],
                     [p(markdown_to_pdf_html(msg.get('content', '')), fontName=MAIN_FONT, fontSize=10, textColor=WHITE, leading=14)]],
                    colWidths=[PAGE_W - 2*MARGIN]
                )
                ut.setStyle(TableStyle([
                    ('BACKGROUND', (0,0), (-1,-1), PURPLE_LIGHT),
                    ('TOPPADDING', (0,0), (-1,-1), 8),
                    ('BOTTOMPADDING', (0,0), (-1,-1), 8),
                    ('LEFTPADDING', (0,0), (-1,-1), 14),
                    ('RIGHTPADDING', (0,0), (-1,-1), 14),
                    ('ROUNDEDCORNERS', [8]),
                ]))
                story.append(ut)
                story.append(Spacer(1, 3*mm))

            elif role == 'assistant' and msg.get('parsed'):
                parsed = msg['parsed']
                lvl = parsed.get('emergency_level', 'low')
                lc  = level_colors.get(lvl, GREEN)
                lb  = level_bg.get(lvl, colors.HexColor('#F0FDF4'))
                lvl_label = {'low': 'LOW RISK', 'moderate': 'MODERATE', 'high': 'HIGH RISK / EMERGENCY'}.get(lvl, 'LOW RISK')

                # MediCare AI header
                ai_hdr = Table(
                    [[p('MediCare AI Response', fontName=BOLD_FONT, fontSize=9, textColor=PURPLE)]],
                    colWidths=[PAGE_W - 2*MARGIN]
                )
                ai_hdr.setStyle(TableStyle([
                    ('BACKGROUND', (0,0), (-1,-1), PURPLE_PALE),
                    ('TOPPADDING', (0,0), (-1,-1), 5),
                    ('BOTTOMPADDING', (0,0), (-1,-1), 5),
                    ('LEFTPADDING', (0,0), (-1,-1), 12),
                    ('BOX', (0,0), (-1,-1), 0.5, PURPLE_LIGHT),
                ]))
                story.append(ai_hdr)

                # Risk badge
                badge = Table(
                    [[p(f'{lvl_label}', fontName=BOLD_FONT, fontSize=9, textColor=lc)]],
                    colWidths=[45*mm]
                )
                badge.setStyle(TableStyle([
                    ('BACKGROUND', (0,0), (-1,-1), lb),
                    ('BOX', (0,0), (-1,-1), 1, lc),
                    ('TOPPADDING', (0,0), (-1,-1), 5),
                    ('BOTTOMPADDING', (0,0), (-1,-1), 5),
                    ('LEFTPADDING', (0,0), (-1,-1), 10),
                    ('ROUNDEDCORNERS', [4]),
                ]))

                # Response card rows
                col1w = 38*mm
                col2w = PAGE_W - 2*MARGIN - col1w
                rows = [[badge, '']]

                # If we have historical separate fields, use them. 
                # Otherwise, use the new Markdown 'content'
                has_legacy = any(parsed.get(k) for k in ['symptom_summary', 'possible_causes', 'self_care_suggestions'])
                
                if not has_legacy and msg.get('content'):
                    rows.append([
                        p('Assessment', fontName=BOLD_FONT, fontSize=9, textColor=GREY_DARK),
                        p(markdown_to_pdf_html(msg.get('content', '')), fontName=MAIN_FONT, fontSize=10, textColor=DARK, leading=14)
                    ])
                else:
                    if parsed.get('symptom_summary'):
                        rows.append([
                            p('Summary', fontName=BOLD_FONT, fontSize=9, textColor=GREY_DARK),
                            p(parsed['symptom_summary'], fontName=MAIN_FONT, fontSize=10, textColor=DARK, leading=14)
                        ])
                    if parsed.get('possible_causes'):
                        rows.append([
                            p('Causes', fontName=BOLD_FONT, fontSize=9, textColor=GREY_DARK),
                            p('  |  '.join(parsed['possible_causes']) if isinstance(parsed['possible_causes'], list) else str(parsed['possible_causes']), fontName=MAIN_FONT, fontSize=10, textColor=DARK, leading=14)
                        ])
                    if parsed.get('self_care_suggestions'):
                        tips = parsed['self_care_suggestions']
                        tips_str = '\n'.join(f'+ {t}' for t in tips) if isinstance(tips, list) else str(tips)
                        rows.append([
                            p('Self-Care', fontName=BOLD_FONT, fontSize=9, textColor=GREY_DARK),
                            p(markdown_to_pdf_html(tips_str), fontName=MAIN_FONT, fontSize=10, textColor=GREEN, leading=15)
                        ])
                    if parsed.get('warning_signs'):
                        warns = parsed['warning_signs']
                        warns_str = '\n'.join(f'! {w}' for w in warns) if isinstance(warns, list) else str(warns)
                        rows.append([
                            p('Warnings', fontName=BOLD_FONT, fontSize=9, textColor=GREY_DARK),
                            p(markdown_to_pdf_html(warns_str), fontName=MAIN_FONT, fontSize=10, textColor=PINK, leading=15)
                        ])
                    if parsed.get('seek_medical_attention'):
                        rows.append([
                            p('Advice', fontName=BOLD_FONT, fontSize=9, textColor=GREY_DARK),
                            p(parsed['seek_medical_attention'], fontName=MAIN_FONT, fontSize=10, textColor=PURPLE, leading=14)
                        ])
                
                if parsed.get('disclaimer'):
                    rows.append([
                        '',
                        p(f'Note: {parsed["disclaimer"]}', fontName=MAIN_FONT, fontSize=8, textColor=GREY_DARK, leading=12)
                    ])

                ai_card = Table(rows, colWidths=[col1w, col2w])
                ai_card.setStyle(TableStyle([
                    ('BACKGROUND', (0,0), (-1,-1), WHITE),
                    ('BOX', (0,0), (-1,-1), 0.8, GREY_MID),
                    ('INNERGRID', (0,0), (-1,-1), 0.3, GREY_MID),
                    ('TOPPADDING', (0,0), (-1,-1), 6),
                    ('BOTTOMPADDING', (0,0), (-1,-1), 6),
                    ('LEFTPADDING', (0,0), (-1,-1), 10),
                    ('RIGHTPADDING', (0,0), (-1,-1), 10),
                    ('VALIGN', (0,0), (-1,-1), 'TOP'),
                    ('SPAN', (0,0), (-1,0)),
                ]))
                story.append(ai_card)
                story.append(Spacer(1, 5*mm))

        story.append(HRFlowable(width='100%', thickness=0.5, color=GREY_MID))
        story.append(Spacer(1, 6*mm))
        if si % 2 == 0 and si < len(sessions):
            story.append(PageBreak())

    # Footer
    story.append(Spacer(1, 8*mm))
    story.append(HRFlowable(width='100%', thickness=1, color=PURPLE_LIGHT))
    story.append(Spacer(1, 3*mm))
    story.append(p('MediCare AI  |  AI-Powered Multilingual Healthcare Assistant  |  Not a substitute for professional medical advice',
                   fontName=MAIN_FONT, fontSize=7.5, textColor=GREY_DARK, alignment=TA_CENTER))
    story.append(p(f'Report generated on {datetime.utcnow().strftime("%d %B %Y at %H:%M UTC")}',
                   fontName=MAIN_FONT, fontSize=7.5, textColor=GREY_DARK, alignment=TA_CENTER))

    # Page header/footer callback
    def on_page(canvas, doc):
        canvas.saveState()
        canvas.setFillColor(PURPLE)
        canvas.rect(0, PAGE_H - 8*mm, PAGE_W, 8*mm, fill=1, stroke=0)
        canvas.setFillColor(WHITE)
        canvas.setFont(BOLD_FONT, 8)
        canvas.drawString(MARGIN, PAGE_H - 5.5*mm, 'MediCare AI  |  Health Consultation Report')
        canvas.setFont(MAIN_FONT, 8)
        canvas.drawRightString(PAGE_W - MARGIN, PAGE_H - 5.5*mm, f'Page {doc.page}  |  {username}')
        canvas.setFillColor(PURPLE)
        canvas.rect(0, 0, PAGE_W, 7*mm, fill=1, stroke=0)
        canvas.setFillColor(WHITE)
        canvas.setFont(MAIN_FONT, 7)
        canvas.drawCentredString(PAGE_W/2, 2.5*mm, 'Confidential  |  For personal use only  |  Not a medical diagnosis')
        canvas.restoreState()

    doc = SimpleDocTemplate(
        buf, pagesize=A4,
        leftMargin=MARGIN, rightMargin=MARGIN,
        topMargin=14*mm, bottomMargin=12*mm,
        title='MediCare AI Health Report',
        author='MediCare AI',
    )
    doc.build(story, onFirstPage=on_page, onLaterPages=on_page)
    return buf
