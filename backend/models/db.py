import json
import os

DB_PATH = os.path.join(os.path.dirname(__file__), '..', 'data')

def ensure_db():
    os.makedirs(DB_PATH, exist_ok=True)
    users_file = os.path.join(DB_PATH, 'users.json')
    chats_file = os.path.join(DB_PATH, 'chats.json')
    if not os.path.exists(users_file):
        with open(users_file, 'w') as f:
            json.dump([], f)
    if not os.path.exists(chats_file):
        with open(chats_file, 'w') as f:
            json.dump({}, f)

def load_users():
    ensure_db()
    with open(os.path.join(DB_PATH, 'users.json'), 'r') as f:
        return json.load(f)

def save_users(users):
    ensure_db()
    with open(os.path.join(DB_PATH, 'users.json'), 'w') as f:
        json.dump(users, f, indent=2)

def load_chats():
    ensure_db()
    with open(os.path.join(DB_PATH, 'chats.json'), 'r') as f:
        return json.load(f)

def save_chats(chats):
    ensure_db()
    with open(os.path.join(DB_PATH, 'chats.json'), 'w') as f:
        json.dump(chats, f, indent=2)

def get_user_by_email(email):
    users = load_users()
    return next((u for u in users if u['email'] == email), None)

def get_user_chats(email):
    chats = load_chats()
    return chats.get(email, [])

def save_user_chats(email, sessions):
    chats = load_chats()
    chats[email] = sessions
    save_chats(chats)

# ─── Generic file helpers (used by lab_routes) ────────────────────────────────

def _data_path(filename: str) -> str:
    ensure_db()
    return os.path.join(DB_PATH, filename)

def _read(path: str):
    try:
        with open(path, 'r') as f:
            return json.load(f)
    except (FileNotFoundError, json.JSONDecodeError):
        return None

def _write(path: str, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
