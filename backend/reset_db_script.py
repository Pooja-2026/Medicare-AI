import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from database import reset_db

if __name__ == "__main__":
    print("Resetting database...")
    reset_db()
    print("Database reset complete.")
