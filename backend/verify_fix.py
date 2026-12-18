import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from app import app
import json

def verify():
    from database import fetchall, _build_dsn
    print(f"Database DSN: {_build_dsn()}")
    users = fetchall("SELECT id, name, email FROM users")
    print("Existing Users at Start:")
    for user in users:
        print(f"ID: {user['id']}, Name: {user['name']}, Email: {user['email']}")

    client = app.test_client()
    
    # 1. Register User 1
    print("Registering User 1...")
    resp = client.post('/api/register', json={
        "name": "Pooja Bhujbal",
        "email": "pooja@example.com",
        "password": "password123",
        "lang": "English"
    })
    print(f"Status: {resp.status_code}, Body: {resp.get_json()}")
    user1 = resp.get_json()['user']
    assert user1['id'] == 1, f"Expected ID 1, got {user1['id']}"

    # 2. Register User 2
    print("\nRegistering User 2...")
    resp = client.post('/api/register', json={
        "name": "Test User",
        "email": "test@example.com",
        "password": "password123",
        "lang": "Hindi"
    })
    print(f"Status: {resp.status_code}, Body: {resp.get_json()}")
    user2 = resp.get_json()['user']
    assert user2['id'] == 2, f"Expected ID 2, got {user2['id']}"

    # 3. Login User 1 to get token
    print("\nLogging in User 1...")
    resp = client.post('/api/login', json={
        "email": "pooja@example.com",
        "password": "password123"
    })
    token = resp.get_json()['token']
    headers = {"Authorization": f"Bearer {token}"}

    # 4. Update Profile (Language)
    print("\nUpdating Profile Language to Marathi...")
    resp = client.put('/api/profile', headers=headers, json={
        "name": "Pooja D. Bhujbal",
        "lang": "Marathi"
    })
    print(f"Status: {resp.status_code}, Body: {resp.get_json()}")
    assert resp.get_json()['user']['lang'] == "Marathi"

    # 5. Add Medication
    print("\nAdding Medication...")
    resp = client.post('/api/medications', headers=headers, json={
        "name": "Paracetamol",
        "dosage": "500mg",
        "frequency": "Twice a day",
        "start_date": "2026-03-25"
    })
    print(f"Status: {resp.status_code}, Body: {resp.get_json()}")
    med = resp.get_json()['medication']
    assert med['user_id'] == 1, f"Expected user_id 1, got {med['user_id']}"

    # 6. Upsert Patient Profile
    print("\nUpserting Patient Profile...")
    resp = client.post('/api/patient-profile', headers=headers, json={
        "date_of_birth": "1995-01-01",
        "gender": "female",
        "blood_group": "O+",
        "height_cm": 165,
        "weight_kg": 60
    })
    print(f"Status: {resp.status_code}, Body: {resp.get_json()}")
    profile = resp.get_json()['profile']
    assert profile['user_id'] == 1, f"Expected user_id 1, got {profile['user_id']}"

    print("\nVerification successful! All data stored with integer IDs and relationships are correct.")

if __name__ == "__main__":
    try:
        verify()
    except Exception as e:
        print(f"\nVerification FAILED: {str(e)}")
        sys.exit(1)
