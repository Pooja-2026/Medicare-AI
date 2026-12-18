"""
app.py  —  MediCare AI Flask Backend (PostgreSQL + Ollama version)
"""
from flask import Flask, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from dotenv import load_dotenv
import os

load_dotenv()

app = Flask(__name__)
app.config["JWT_SECRET_KEY"] = os.environ.get("JWT_SECRET_KEY", "dev-secret-change-in-production")
app.config["JWT_ACCESS_TOKEN_EXPIRES"] = False

# Increase request timeout so Ollama has time to respond for Hindi/multilingual input
app.config["SEND_FILE_MAX_AGE_DEFAULT"] = 0

CORS(app, origins=["http://localhost:3000", "http://localhost:5173"], supports_credentials=True)
JWTManager(app)

from routes.auth_routes   import auth_bp
from routes.chat_routes   import chat_bp
from routes.vitals_routes import vitals_bp
from routes.lab_routes    import lab_bp
from routes.medication_routes import medication_bp
from routes.score_routes import score_bp
from routes.roadmap_routes import roadmap_bp

app.register_blueprint(auth_bp,   url_prefix="/api")
app.register_blueprint(chat_bp,   url_prefix="/api")
app.register_blueprint(vitals_bp, url_prefix="/api")
app.register_blueprint(lab_bp,    url_prefix="/api")
app.register_blueprint(medication_bp, url_prefix="/api")
app.register_blueprint(score_bp, url_prefix="/api")
app.register_blueprint(roadmap_bp, url_prefix="/api")

@app.route("/api/health", methods=["GET"])
def health():
    try:
        from database import ping
        db_ok = ping()
    except Exception:
        db_ok = False
    return jsonify({
        "status": "ok" if db_ok else "degraded",
        "database": "connected" if db_ok else "disconnected"
    }), 200

@app.before_request
def _once():
    if not getattr(app, "_db_initialised", False):
        try:
            from database import init_db
            init_db()
            app._db_initialised = True
        except Exception as e:
            print(f"[App] DB init warning: {e}")
            app._db_initialised = True

if __name__ == "__main__":
    # threaded=True ensures one slow Ollama request doesn't block other users
    app.run(debug=True, port=5000, threaded=True)
