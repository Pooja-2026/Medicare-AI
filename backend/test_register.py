import requests

url = "http://localhost:5000/api/register"
data = {
    "name": "Test User",
    "email": "newtest@example.com",
    "password": "password123",
    "lang": "English"
}

try:
    response = requests.post(url, json=data)
    print(f"Status: {response.status_code}")
    print(f"Response: {response.text}")
except Exception as e:
    print(f"Error: {e}")
