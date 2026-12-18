import os
import sys

# Ensure backend directory is in the path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from flask import Flask
from flask_jwt_extended import create_access_token, JWTManager
from database import fetchone
import dotenv

dotenv.load_dotenv('.env')

app = Flask(__name__)
app.config["JWT_SECRET_KEY"] = os.environ.get("JWT_SECRET_KEY", "dev-secret")
JWTManager(app)

with app.app_context():
    email = "pooja@example.com"
    token = create_access_token(identity=email)
    print(f"Token for {email}: {token}")
    
    user = fetchone("SELECT id FROM users WHERE email = %s", (email,))
    print(f"User from DB for {email}: {user}")
    
    if not user:
        print("FAIL: User not found in DB")
    else:
        print(f"SUCCESS: User found with ID {user['id']}")
