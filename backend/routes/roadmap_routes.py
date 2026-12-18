
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
import os, json
from datetime import datetime
import requests as http_requests
from database import fetchone, fetchall, execute, execute_returning

roadmap_bp = Blueprint('roadmap', __name__)

GROQ_API_KEY = os.environ.get('GROQ_API_KEY')
GROQ_MODEL   = "llama-3.3-70b-versatile"

@roadmap_bp.route('/roadmaps/current', methods=['GET'])
@jwt_required()
def get_current_roadmap():
    email = get_jwt_identity()
    user = fetchone("SELECT id, health_points FROM users WHERE email = %s", (email,))
    
    roadmap = fetchone("""
        SELECT * FROM roadmaps 
        WHERE user_id = %s AND status = 'active' 
        ORDER BY created_at DESC LIMIT 1
    """, (user['id'],))
    
    if not roadmap:
        return jsonify({'roadmap': None, 'health_points': user['health_points']}), 200
        
    tasks = fetchall("SELECT * FROM roadmap_tasks WHERE roadmap_id = %s ORDER BY day_number ASC", (roadmap['id'],))
    
    return jsonify({
        'roadmap': roadmap,
        'tasks': tasks,
        'health_points': user['health_points']
    }), 200

@roadmap_bp.route('/roadmap-tasks/<int:task_id>/complete', methods=['PATCH'])
@jwt_required()
def complete_task(task_id):
    email = get_jwt_identity()
    user = fetchone("SELECT id FROM users WHERE email = %s", (email,))
    
    # Verify task belongs to user
    task = fetchone("""
        SELECT t.*, r.user_id 
        FROM roadmap_tasks t
        JOIN roadmaps r ON t.roadmap_id = r.id
        WHERE t.id = %s AND r.user_id = %s
    """, (task_id, user['id']))
    
    if not task:
        return jsonify({'error': 'Task not found'}), 404
    
    if task['is_completed']:
        return jsonify({'message': 'Task already completed'}), 200
        
    # Mark completed and award points
    execute("UPDATE roadmap_tasks SET is_completed = TRUE, completed_at = NOW() WHERE id = %s", (task_id,))
    execute("UPDATE users SET health_points = health_points + %s WHERE id = %s", (task['points_reward'], user['id']))
    
    # Update roadmap total points
    execute("UPDATE roadmaps SET total_points = total_points + %s WHERE id = %s", (task['points_reward'], task['roadmap_id']))
    
    return jsonify({'message': 'Task completed!', 'points_awarded': task['points_reward']}), 200

def generate_roadmap_for_user(user_id, lab_report_id, analysis_summary, preferred_lang='English'):
    """Internal function to generate a 30-day roadmap based on lab results."""
    if not GROQ_API_KEY:
        return None

    system_prompt = f"""You are an expert health coach. Based on a patient's abnormal lab results, generate a personalized 30-day "Health Roadmap".
IMPORTANT: You MUST generate your ENTIRE JSON response (title AND descriptions) in {preferred_lang}.
Output structure MUST be a JSON object:
{{
  "title": "Short descriptive title (translated to {preferred_lang})",
  "tasks": [
    {{"day": 1, "title": "...", "description": "...", "points": 10}},
    ...
  ]
}}
Rules for tasks:
1. Generate exactly 10 key tasks spread across 30 days.
2. For High Sugar: Include specific "Eat this (Complex carbs/Fiber)" and "Avoid this (Refined carbs/Sugar)" tips.
3. For High Cholesterol: Include specific "Eat this (Oats/Omega-3)" and "Avoid this (Saturated fats/Trans fats)" tips.
4. For Iron/Anemia: Include "Eat this (Spinach/Beans/Lean meat)" and "Pro-tip (Vitamin C for absorption)" tips.
5. All content MUST be in {preferred_lang}."""

    user_prompt = f"Lab Analysis Summary: {json.dumps(analysis_summary)}"
    
    payload = {
        "model": GROQ_MODEL,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt}
        ],
        "response_format": {"type": "json_object"},
        "temperature": 0.5
    }

    try:
        resp = http_requests.post(
            "https://api.groq.com/openai/v1/chat/completions",
            json=payload,
            headers={"Authorization": f"Bearer {GROQ_API_KEY.strip('\"')}", "Content-Type": "application/json"},
            timeout=60
        )
        resp.raise_for_status()
        data = resp.json()["choices"][0]["message"]["content"]
        roadmap_data = json.loads(data)
        
        # Save to DB
        # Archive old active roadmaps first
        execute("UPDATE roadmaps SET status = 'archived' WHERE user_id = %s AND status = 'active'", (user_id,))
        
        new_roadmap = execute_returning("""
            INSERT INTO roadmaps (user_id, lab_report_id, title)
            VALUES (%s, %s, %s) RETURNING id
        """, (user_id, lab_report_id, roadmap_data['title']))
        
        roadmap_tasks = []
        for t in roadmap_data['tasks']:
            roadmap_tasks.append((new_roadmap['id'], t['day'], t['title'], t['description'], t.get('points', 10)))
            
        from database import executemany
        executemany("""
            INSERT INTO roadmap_tasks (roadmap_id, day_number, title, description, points_reward)
            VALUES (%s, %s, %s, %s, %s)
        """, roadmap_tasks)
        
        return new_roadmap['id']
    except Exception as e:
        print(f"[Roadmap Gen Error] {e}")
        return None
