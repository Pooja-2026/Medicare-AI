import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from database import fetchall

def list_users():
    users = fetchall("SELECT id, name, email FROM users")
    print("Users:")
    for user in users:
        print(f"ID: {user['id']}, Name: {user['name']}, Email: {user['email']}")

if __name__ == "__main__":
    list_users()
