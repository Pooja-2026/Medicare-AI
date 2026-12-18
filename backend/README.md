# MediCare AI — Backend (Flask)

## Setup

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate (Windows)
venv\Scripts\activate
# Activate (Mac/Linux)
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Copy and fill environment variables
cp .env.example .env
# Edit .env and set your ANTHROPIC_API_KEY

# Run the server
python app.py
```

Backend runs at: http://localhost:5000

## API Endpoints

### Auth
| Method | Route | Description |
|--------|-------|-------------|
| POST | /api/register | Create account |
| POST | /api/login | Login, returns JWT token |
| GET | /api/profile | Get user profile (auth required) |
| PUT | /api/profile | Update name/language (auth required) |
| POST | /api/change-password | Change password (auth required) |
| POST | /api/forgot-password | Send reset code |
| POST | /api/reset-password | Reset password with new one |
| DELETE | /api/delete-account | Delete account (auth required) |

### Chat
| Method | Route | Description |
|--------|-------|-------------|
| POST | /api/chat | Send message to AI |
| GET | /api/history | Get all sessions (summary) |
| GET | /api/history/<id> | Get full session with messages |
| DELETE | /api/history/<id> | Delete a session |
| GET | /api/download?format=txt | Download history as .txt |
| GET | /api/download?format=json | Download history as .json |

## Data Storage
Chat history and user data are stored in `data/users.json` and `data/chats.json`.
For production, replace with a proper database (PostgreSQL, MongoDB, etc.).
