from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
import bcrypt
import uuid
from datetime import datetime
from database import fetchone, execute, execute_returning

auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json()
    name = data.get('name', '').strip()
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')
    lang = data.get('lang', 'English')

    if not all([name, email, password]):
        return jsonify({'error': 'All fields are required'}), 400
    if len(password) < 6:
        return jsonify({'error': 'Password must be at least 6 characters'}), 400

    existing = fetchone("SELECT id FROM users WHERE email = %s", (email,))
    if existing:
        return jsonify({'error': 'This email is already registered. Please login instead.'}), 409

    password_hash = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    
    user = execute_returning("""
        INSERT INTO users (name, email, password_hash, preferred_lang)
        VALUES (%s, %s, %s, %s)
        RETURNING id, name, email, preferred_lang
    """, (name, email, password_hash, lang))

    return jsonify({'message': 'Account created successfully', 'user': user}), 201


@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')
    user = fetchone("SELECT * FROM users WHERE email = %s", (email,))
    if not user:
        return jsonify({'error': 'Invalid email or password'}), 401

    if not bcrypt.checkpw(password.encode('utf-8'), user['password_hash'].encode('utf-8')):
        print(f"[Login] Wrong password for '{email}'") # DEBUG
        return jsonify({'error': 'Incorrect password'}), 401

    token = create_access_token(identity=email)
    return jsonify({
        'token': token,
        'user': {
            'name': user['name'],
            'email': user['email'],
            'lang': user.get('preferred_lang', 'English')
        }
    }), 200


@auth_bp.route('/profile', methods=['GET'])
@jwt_required()
def get_profile():
    email = get_jwt_identity()
    user = fetchone("SELECT name, email, preferred_lang as lang, created_at FROM users WHERE email = %s", (email,))
    if not user:
        return jsonify({'error': 'User not found'}), 404
    return jsonify(user), 200


@auth_bp.route('/profile', methods=['PUT'])
@jwt_required()
def update_profile():
    email = get_jwt_identity()
    data = request.get_json()
    
    name = data.get('name')
    lang = data.get('lang')
    
    if not name and not lang:
        return jsonify({'error': 'Nothing to update'}), 400

    if name and lang:
        user = execute_returning("UPDATE users SET name = %s, preferred_lang = %s WHERE email = %s RETURNING name, email, preferred_lang as lang", (name, lang, email))
    elif name:
        user = execute_returning("UPDATE users SET name = %s WHERE email = %s RETURNING name, email, preferred_lang as lang", (name, email))
    else:
        user = execute_returning("UPDATE users SET preferred_lang = %s WHERE email = %s RETURNING name, email, preferred_lang as lang", (lang, email))

    if not user:
        return jsonify({'error': 'User not found'}), 404
    
    return jsonify({'message': 'Profile updated', 'user': user}), 200


@auth_bp.route('/change-password', methods=['POST'])
@jwt_required()
def change_password():
    email = get_jwt_identity()
    data = request.get_json()
    old_pass = data.get('old_password', '')
    new_pass = data.get('new_password', '')

    if len(new_pass) < 6:
        return jsonify({'error': 'New password must be at least 6 characters'}), 400

    user = fetchone("SELECT password_hash FROM users WHERE email = %s", (email,))
    if not user:
        return jsonify({'error': 'User not found'}), 404

    if not bcrypt.checkpw(old_pass.encode('utf-8'), user['password_hash'].encode('utf-8')):
        return jsonify({'error': 'Current password is incorrect'}), 401
    
    new_hash = bcrypt.hashpw(new_pass.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    execute("UPDATE users SET password_hash = %s WHERE email = %s", (new_hash, email))
    
    return jsonify({'message': 'Password changed successfully'}), 200


@auth_bp.route('/forgot-password', methods=['POST'])
def forgot_password():
    data = request.get_json()
    email = data.get('email', '').strip().lower()
    user = fetchone("SELECT id FROM users WHERE email = %s", (email,))
    if not user:
        return jsonify({'error': 'No account found with this email'}), 404

    import random
    code = str(random.randint(100000, 999999))
    # In production, send via email. For demo, return it.
    return jsonify({'message': 'Verification code sent', 'demo_code': code, 'email': email}), 200


@auth_bp.route('/reset-password', methods=['POST'])
def reset_password():
    data = request.get_json()
    email = data.get('email', '').strip().lower()
    new_pass = data.get('new_password', '')

    if len(new_pass) < 6:
        return jsonify({'error': 'Password must be at least 6 characters'}), 400

    new_hash = bcrypt.hashpw(new_pass.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    count = execute("UPDATE users SET password_hash = %s WHERE email = %s", (new_hash, email))
    
    if count == 0:
        return jsonify({'error': 'User not found'}), 404
        
    return jsonify({'message': 'Password reset successfully'}), 200


@auth_bp.route('/delete-account', methods=['DELETE'])
@jwt_required()
def delete_account():
    email = get_jwt_identity()
    execute("DELETE FROM users WHERE email = %s", (email,))
    return jsonify({'message': 'Account deleted'}), 200
