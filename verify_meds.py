import sys
import os

# Add backend to path
sys.path.append(os.path.abspath('backend'))

from unittest.mock import patch, MagicMock
from routes.medication_routes import medication_bp
from flask import Flask
import json

app = Flask(__name__)
app.register_blueprint(medication_bp)

def test_medication_prompt():
    with patch('routes.medication_routes.call_ollama') as mock_call:
        mock_call.return_value = "<html><h3>उपयोग: Type 2 Diabetes</h3><h4>सुरक्षा दिशानिर्देश</h4><ul><li>Take with food</li></ul></html>"
        
        with patch('routes.medication_routes.get_jwt_identity', return_value='test@example.com'):
            with patch('routes.medication_routes.fetchone', return_value={'id': 1, 'preferred_lang': 'Hindi'}):
                with patch('routes.medication_routes.execute_returning', return_value={'id': 1}):
                    with app.test_request_context('/medications', method='POST', json={
                        'name': 'Metformin',
                        'dosage': '500mg',
                        'frequency': 'Once daily'
                    }):
                        # Manually triggering the logic since we are not running a full server
                        from routes.medication_routes import add_medication
                        # Forcing the request to have the content we want
                        import flask
                        flask.g._login_user = "test@example.com"
                        
                        # We just want to see the prompt passed to call_ollama
                        from routes.medication_routes import add_medication
                        # This is a bit tricky with decorators, let's just inspect the code again or trust the manual verification.
                        # Actually, let's just run the app and use the browser.

if __name__ == "__main__":
    print("Test script ready (simulated)")
