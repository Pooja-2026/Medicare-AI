-- ============================================================
--  MediCare AI  —  PostgreSQL Database Schema
--  All tables, attributes, constraints and relationships
-- ============================================================

-- Enable UUID extension (kept for other potential uses)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─────────────────────────────────────────────────────────────
-- TABLE 1: users
--   Core user accounts with authentication info
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
    id              SERIAL          PRIMARY KEY,
    name            VARCHAR(120)    NOT NULL,
    email           VARCHAR(255)    NOT NULL UNIQUE,
    password_hash   TEXT            NOT NULL,
    preferred_lang  VARCHAR(30)     NOT NULL DEFAULT 'English',
    role            VARCHAR(20)     NOT NULL DEFAULT 'patient'
                                    CHECK (role IN ('patient', 'admin')),
    is_active       BOOLEAN         NOT NULL DEFAULT TRUE,
    health_points   INTEGER         NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);


-- ─────────────────────────────────────────────────────────────
-- TABLE 2: patient_profiles
--   Extended medical profile linked 1-to-1 with users
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS patient_profiles (
    id              SERIAL          PRIMARY KEY,
    user_id         INT             NOT NULL UNIQUE
                                    REFERENCES users(id) ON DELETE CASCADE,
    date_of_birth   DATE,
    gender          VARCHAR(20)     CHECK (gender IN ('male','female','other','prefer_not_to_say')),
    blood_group     VARCHAR(10),    -- Increased size for safety
    height_cm       NUMERIC(5,1),
    weight_kg       NUMERIC(5,1),
    allergies       TEXT[],         -- array of allergy strings
    chronic_conditions TEXT[],      -- diabetes, hypertension, etc.
    emergency_contact_name    VARCHAR(120),
    emergency_contact_phone   VARCHAR(20),
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON patient_profiles(user_id);


-- ─────────────────────────────────────────────────────────────
-- TABLE 3: chat_sessions
--   Groups individual messages into conversations
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS chat_sessions (
    id              SERIAL          PRIMARY KEY,
    user_id         INT             NOT NULL
                                    REFERENCES users(id) ON DELETE CASCADE,
    title           VARCHAR(255)    NOT NULL DEFAULT 'Health Consultation',
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_sessions_user_id ON chat_sessions(user_id);


-- ─────────────────────────────────────────────────────────────
-- TABLE 4: chat_messages
--   Individual messages within a session
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS chat_messages (
    id              SERIAL          PRIMARY KEY,
    session_id      INT             NOT NULL
                                    REFERENCES chat_sessions(id) ON DELETE CASCADE,
    user_id         INT             NOT NULL
                                    REFERENCES users(id) ON DELETE CASCADE,
    role            VARCHAR(15)     NOT NULL CHECK (role IN ('user', 'assistant')),
    content         TEXT            NOT NULL,
    -- Parsed AI response fields (only for assistant messages)
    language        VARCHAR(30),
    symptom_summary TEXT,
    possible_causes TEXT[],
    self_care_tips  TEXT[],
    warning_signs   TEXT[],
    medical_advice  TEXT,
    emergency_level VARCHAR(10)     CHECK (emergency_level IN ('low','moderate','high')),
    disclaimer      TEXT,
    -- Voice message flag
    is_voice_input  BOOLEAN         NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_messages_session_id ON chat_messages(session_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_user_id    ON chat_messages(user_id);


-- ─────────────────────────────────────────────────────────────
-- TABLE 5: vital_readings
--   Daily symptom + vital tracking (temperature, BP, sugar)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS vital_readings (
    id                  SERIAL      PRIMARY KEY,
    user_id             INT         NOT NULL
                                    REFERENCES users(id) ON DELETE CASCADE,
    recorded_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    reading_date        DATE        NOT NULL DEFAULT CURRENT_DATE,

    -- Temperature (°C)
    temperature_c       NUMERIC(4,1),

    -- Blood Pressure (mmHg)
    bp_systolic         INTEGER,    -- upper number, e.g. 120
    bp_diastolic        INTEGER,    -- lower number, e.g. 80

    -- Blood Sugar (mg/dL)
    blood_sugar_mgdl    NUMERIC(6,1),
    sugar_reading_type  VARCHAR(20) CHECK (sugar_reading_type IN ('fasting','post_meal','random')),

    -- Heart rate (bpm)
    heart_rate_bpm      INTEGER,

    -- Oxygen saturation (SpO2 %)
    spo2_percent        NUMERIC(4,1),

    -- Symptoms (free text array)
    symptoms            TEXT[],

    -- Mood / Pain scale 1-10
    pain_scale          SMALLINT    CHECK (pain_scale BETWEEN 1 AND 10),
    mood_scale          SMALLINT    CHECK (mood_scale BETWEEN 1 AND 10),

    -- Notes
    notes               TEXT,

    -- Computed risk score (0-100) — filled by ML service
    risk_score          NUMERIC(5,2),
    risk_level          VARCHAR(10) CHECK (risk_level IN ('low','moderate','high','critical'))
);

CREATE INDEX IF NOT EXISTS idx_vital_readings_user_id      ON vital_readings(user_id);
CREATE INDEX IF NOT EXISTS idx_vital_readings_reading_date ON vital_readings(reading_date);
CREATE INDEX IF NOT EXISTS idx_vital_readings_user_date    ON vital_readings(user_id, reading_date DESC);


-- ─────────────────────────────────────────────────────────────
-- TABLE 6: lstm_predictions
--   Stores LSTM model predictions for each user
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS lstm_predictions (
    id                  SERIAL      PRIMARY KEY,
    user_id             INT         NOT NULL
                                    REFERENCES users(id) ON DELETE CASCADE,
    predicted_for_date  DATE        NOT NULL,
    -- Predicted values
    pred_temperature    NUMERIC(4,1),
    pred_bp_systolic    NUMERIC(6,1),
    pred_bp_diastolic   NUMERIC(6,1),
    pred_blood_sugar    NUMERIC(6,1),
    pred_heart_rate     NUMERIC(6,1),
    -- Confidence score 0-1
    confidence          NUMERIC(4,3),
    -- Model version used
    model_version       VARCHAR(20) DEFAULT 'v1',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_lstm_predictions_user_date ON lstm_predictions(user_id, predicted_for_date);


-- ─────────────────────────────────────────────────────────────
-- TABLE 7: risk_alerts
--   Auto-generated alerts when risk thresholds are breached
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS risk_alerts (
    id              SERIAL          PRIMARY KEY,
    user_id         INT             NOT NULL
                                    REFERENCES users(id) ON DELETE CASCADE,
    vital_id        INT             REFERENCES vital_readings(id) ON DELETE SET NULL,
    alert_type      VARCHAR(50)     NOT NULL,  -- 'high_bp', 'high_sugar', 'fever', etc.
    severity        VARCHAR(10)     NOT NULL CHECK (severity IN ('warning','danger','critical')),
    message         TEXT            NOT NULL,
    is_read         BOOLEAN         NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_risk_alerts_user_id  ON risk_alerts(user_id);
CREATE INDEX IF NOT EXISTS idx_risk_alerts_is_read  ON risk_alerts(user_id, is_read);


-- ─────────────────────────────────────────────────────────────
-- TABLE 8: password_reset_tokens
--   Temporary tokens for forgot-password flow
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id          SERIAL      PRIMARY KEY,
    user_id     INT         NOT NULL
                            REFERENCES users(id) ON DELETE CASCADE,
    token_hash  TEXT        NOT NULL,   -- bcrypt hash of the 6-digit code
    expires_at  TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '15 minutes'),
    used        BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reset_tokens_user_id ON password_reset_tokens(user_id);


-- ─────────────────────────────────────────────────────────────
-- TABLE 9: medications
--   Track prescriptions and AI-generated safety tips
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS medications (
    id              SERIAL          PRIMARY KEY,
    user_id         INT             NOT NULL
                                    REFERENCES users(id) ON DELETE CASCADE,
    name            VARCHAR(120)    NOT NULL,
    dosage          VARCHAR(50),    -- e.g. "500mg"
    frequency       VARCHAR(100),   -- e.g. "Twice a day after food"
    start_date      DATE,
    end_date        DATE,
    is_active       BOOLEAN         DEFAULT TRUE,
    safety_tips     TEXT,           -- AI generated (e.g. "Avoid milk with this")
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_medications_user_id ON medications(user_id);


-- ─────────────────────────────────────────────────────────────
-- TABLE 10: lab_reports
--   Analyzed lab reports and AI explanations
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS lab_reports (
    id              SERIAL          PRIMARY KEY,
    user_id         INT             NOT NULL
                                    REFERENCES users(id) ON DELETE CASCADE,
    filename        VARCHAR(255)    NOT NULL,
    report_type     VARCHAR(100),
    gender          VARCHAR(20),
    uploaded_at     TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    analysis        JSONB           NOT NULL, -- Full parameter analysis
    ai_summary      TEXT,           -- AI explained results
    raw_text_preview TEXT,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_lab_reports_user_id ON lab_reports(user_id);


-- ─────────────────────────────────────────────────────────────
-- TABLE 11: roadmaps
--   AI-generated 30-day health action plans
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS roadmaps (
    id              SERIAL          PRIMARY KEY,
    user_id         INT             NOT NULL
                                    REFERENCES users(id) ON DELETE CASCADE,
    lab_report_id   INT             REFERENCES lab_reports(id) ON DELETE SET NULL,
    title           VARCHAR(255)    NOT NULL,
    status          VARCHAR(20)     DEFAULT 'active' CHECK (status IN ('active', 'completed', 'archived')),
    total_points    INTEGER         DEFAULT 0,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_roadmaps_user_id ON roadmaps(user_id);


-- ─────────────────────────────────────────────────────────────
-- TABLE 12: roadmap_tasks
--   Individual daily/weekly tasks within a roadmap
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS roadmap_tasks (
    id              SERIAL          PRIMARY KEY,
    roadmap_id      INT             NOT NULL
                                    REFERENCES roadmaps(id) ON DELETE CASCADE,
    day_number      INT             NOT NULL,
    title           VARCHAR(255)    NOT NULL,
    description     TEXT            NOT NULL,
    is_completed    BOOLEAN         DEFAULT FALSE,
    points_reward   INTEGER         DEFAULT 10,
    completed_at    TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_roadmap_tasks_roadmap_id ON roadmap_tasks(roadmap_id);


-- ─────────────────────────────────────────────────────────────
-- AUTO-UPDATE updated_at trigger
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS trg_patient_profiles_updated_at ON patient_profiles;
CREATE TRIGGER trg_patient_profiles_updated_at
    BEFORE UPDATE ON patient_profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS trg_chat_sessions_updated_at ON chat_sessions;
CREATE TRIGGER trg_chat_sessions_updated_at
    BEFORE UPDATE ON chat_sessions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS trg_medications_updated_at ON medications;
CREATE TRIGGER trg_medications_updated_at
    BEFORE UPDATE ON medications
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS trg_roadmaps_updated_at ON roadmaps;
CREATE TRIGGER trg_roadmaps_updated_at
    BEFORE UPDATE ON roadmaps
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();
