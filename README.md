# 🩺 MediCare AI Lab — Full-Stack Telemedicine Assistant

MediCare AI Lab is a comprehensive, clinical-grade healthcare platform designed to bridge the gap between complex medical data and patient understanding. By leveraging **Cloud AI (Groq/Llama 3.1)** and **Deep Learning (LSTM)**, it transforms raw vitals and lab reports into actionable, personalized health insights.

---

## 🌟 Why MediCare AI Lab?

Traditional healthcare often leaves patients with complex reports they can't interpret and vitals they can't track over time. **MediCare AI** is built to solve this:
- **Immediate Clarity**: No more waiting days for a doctor to explain a blood test.
- **Predictive Warning**: Identify health deterioration *before* they become emergencies.
- **Gamified Recovery**: A 30-day "Health Roadmap" turns lifestyle changes into an interactive journey.

---

## 🛠️ Main Technology Stack

| Technology | Why we use it? |
| :--- | :--- |
| **React 18 (Vite)** | Ensures a lightning-fast, highly interactive UI for complex charts and real-time AI chat. |
| **Flask (Python)** | The gold standard for AI/ML integration, enabling seamless connection with OCR and Neural Networks. |
| **PostgreSQL** | Provides robust relational data integrity for sensitive clinical records across 10+ tables. |
| **Groq (Llama 3.1 70B)** | We use Groq Cloud for **sub-second response times** and superior multilingual reasoning (Hindi, Marathi, etc.) compared to local models. |
| **LSTM (Long Short-Term Memory)** | A custom NumPy-based neural network that identifies patterns in vital signs to forecast future health risks. |
| **Tesseract OCR** | Digitizes physical lab reports, allowing patients to simply "Snap and Analyze". |

---

## 📁 Logic-to-File Mapping (Where things live)

### 🏥 Backend Core Logic
| Component | File Path | Responsibility |
| :--- | :--- | :--- |
| **Entry Point** | `backend/app.py` | Flask initialization, blueprint registration, and global DB setup hooks. |
| **AI Brain** | `backend/routes/chat_routes.py` | AI consultation logic, Clinical-structured prompting (Summary/Symptoms/Remedies), and PDF report generation. |
| **Lab Analysis** | `backend/lab/analyzer.py` | The "Clinical Pathologist": Logic to compare values with **Normal Ranges** and generate simplified explanations. |
| **OCR Engine** | `backend/lab/extractor.py` | Regex and text-processing logic to extract structured clinical data from raw Tesseract OCR output. |
| **Health Forecasting** | `backend/ml/predictor.py` | **LSTM prediction logic** and rule-based clinical risk scoring (0-100). |
| **Database Ops** | `backend/database.py` | PostgreSQL connection pooling and centralized query execution. |
| **Roadmap Logic** | `backend/routes/roadmap_routes.py` | AI-driven 30-day personalized health plan generation and task tracking. |

### 💻 Frontend (Patient Interface)
| View / Page | File Path | Logic Present |
| :--- | :--- | :--- |
| **Main Dashboard** | `src/pages/Dashboard.jsx` | Integration hub: Aggregates current risk level, recent vitals, and health alerts. |
| **Health Monitoring** | `src/pages/Monitoring.jsx` | Real-time vitals logging, **Trend Charting** (using Recharts), and LSTM forecast visualization. |
| **Lab Analyzer** | `src/pages/LabAnalyzer.jsx` | File upload interface, OCR result rendering, and clinical gauge visualizations. |
| **Health Roadmap** | `src/pages/Roadmap.jsx` | Interactive 30-day timeline with task completion logic and health points system. |
| **API Service** | `src/services/api.js` | Centralized Fetch interceptors handled with JWT for secure backend communication. |

---

## 🗄️ Database Architecture (PostgreSQL)

MediCare AI Lab uses a relational PostgreSQL database with 12 core tables to manage user data, health metrics, and AI history.

| Table Name | Description | Key Attributes |
| :--- | :--- | :--- |
| **users** | Core accounts | `id`, `name`, `email`, `password_hash`, `health_points`, `preferred_lang` |
| **patient_profiles** | Medical info | `user_id`, `dob`, `gender`, `blood_group`, `allergies`, `chronic_conditions` |
| **chat_sessions** | Conversations | `id`, `user_id`, `title`, `created_at`, `updated_at` |
| **chat_messages** | Messages | `session_id`, `role`, `content`, `emergency_level`, `symptom_summary` |
| **vital_readings** | Health logs | `user_id`, `temperature_c`, `bp_systolic`, `blood_sugar`, `risk_score` |
| **lstm_predictions** | Vital forecasts | `user_id`, `predicted_for_date`, `pred_temperature`, `confidence` |
| **risk_alerts** | Notifications | `user_id`, `alert_type`, `severity`, `message`, `is_read` |
| **medications** | Med tracker | `user_id`, `name`, `dosage`, `frequency`, `safety_tips` |
| **lab_reports** | Lab analyzer | `user_id`, `filename`, `report_type`, `analysis` (JSONB), `ai_summary` |
| **roadmaps** | Health plans | `user_id`, `lab_report_id`, `title`, `status`, `total_points` |
| **roadmap_tasks** | Roadmap details | `roadmap_id`, `day_number`, `title`, `description`, `is_completed` |
| **password_tokens** | Security | `user_id`, `token_hash`, `expires_at`, `used` |

---

## 🔬 Core Features in Detail

### 1. AI Health Consultations (Multilingual)
- **Clinical Structure**: Responses are not generic chat; they follow a strict structure: *Summary*, *Symptoms*, *Remedies*, and *Precautions*.
- **Emergency Detector**: Built-in regex and AI logic detect red flags (e.g., chest pain) and set `[RISK: HIGH]` triage levels instantly.

### 2. Lab Report Analyzer (OCR-Powered)
- **Intelligent Extraction**: Uses Tesseract to read data from PDFs/Images.
- **Smart Ranges**: Values are compared against clinical standards (taking gender and age into account).
- **Simplified Language**: Translates medical jargon (e.g., "Hypoglycemia") into plain English/Hindi (e.g., "Low blood sugar").

### 3. Clinical Patient Monitoring
- **LSTM Forecasting**: Predicts your vitals for the *next 7 days* based on historical trends.
- **Dynamic Risk Score**: A composite score (0-100) based on all vitals, updated live with every log.

### 4. 30-Day Health Roadmap
- Generates a personalized plan based on specific lab abnormalities (e.g., if iron is low, specific "Iron-rich Diet" tasks appear).
- **High points** for completing critical tasks like "10k steps" or "Reduce sugar".

---

## 🚀 Installation & Setup

### 1. Database Setup
1. Create a database named `medicare_ai` in PostgreSQL.
2. Run the schema:
   ```bash
   psql -U postgres -d medicare_ai -f backend/schema.sql
   ```

### 2. Backend Setup
```bash
cd backend
pip install -r requirements.txt
cp .env.example .env      # Configure your DB_URL and GROQ_API_KEY
python app.py
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

---

## 🧪 Quality Assurance & Test Cases

The MediCare AI Lab codebase includes a suite of functional and unit tests to ensure clinical data integrity and AI reliability. A total of **18 automated test cases** are currently implemented:

| Category | Count | Description |
| :--- | :--- | :--- |
| **Authentication & Profile** | 7 | Tests for multi-user registration, JWT-based login, profile language switching, and medication tracking relationships. |
| **Lab Report Extraction** | 9 | Regex-based validation for 9+ different variations of lab report lines (T3, TSH, Hemoglobin, etc.) with various units. |
| **Clinical Analysis Logic** | 1 | End-to-end verification of the "Universal Analyzer" logic for complex reports with non-standard findings. |
| **Safety Prompting** | 1 | Validation of AI system prompts for medication safety and multilingual diet recommendations. |

#### Running Backend Tests:
To run the primary functional verification suite:
```bash
python backend/verify_fix.py
```

---

## 🛠️ Troubleshooting

### 1. `ERROR: character with byte sequence... in encoding "UTF8" has no equivalent in encoding "WIN1252"`
This is a common issue when using `psql` in a Windows terminal (CMD/PowerShell). The terminal defaults to `WIN1252`, while our database uses `UTF8` for multilingual support.
**Fix**: Run this command inside your `psql` session before querying:
```sql
SET client_encoding TO 'UTF8';
```

### 2. LSTM Predictions Not Appearing
Ensure you have at least **3 historical vital readings** logged. The AI requires a minimum baseline to identify trends and generate accurate forecasts.

---

## ⚠️ Project Limitations

While MediCare AI Lab leverages state-of-the-art AI, it is important to understand its current clinical and technical boundaries:

1. **AI "Hallucinations"**: As a Cloud AI (Llama 3.1) based system, the model may occasionally generate incorrect medical interpretations or symptoms. **Always verify findings with a human doctor.**
2. **OCR Image Quality**: The accuracy of lab report extraction depends entirely on the clarity of your uploaded image/PDF. Blurry or non-standard reports may result in incorrect data extraction.
3. **Data Baseline for Forecasting**: The **LSTM Forecasting** requires a minimum of **3 historical readings** of any vital sign before it can identify a trend and generate a 7-day prediction.
4. **Internet Dependency**: The AI Reasoning and Roadmaps require a stable connection to the **Groq Cloud API**. Offline functionality is limited to basic data viewing.
5. **Language Nuances**: While multilingual support is robust for English and Hindi, more complex medical terminology in Marathi or other regional languages may be simplified by the AI.
6. **Rare Medical Conditions**: The "Normal Range" logic is based on standard clinical benchmarks. It may not account for extremely rare chronic conditions or specialized pediatric/geriatric deviations.

---

## 🏥 Medical Safety & Disclaimer
MediCare AI Lab is an educational/companion tool and **NOT** a substitute for professional medical advice. 
- **Emergencies**: Call 112/911 immediately for life-threatening symptoms.
- **Data Privacy**: Your records are stored locally in your clinical database.

---

## 📝 License
MIT License.
