
-- ============================================================
--  Health Roadmap & Gamification Migration
-- ============================================================

-- 1. Add health_points to users
ALTER TABLE users ADD COLUMN IF NOT EXISTS health_points INTEGER DEFAULT 0;

-- 2. Create roadmaps table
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

-- 3. Create roadmap_tasks table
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

-- Indexing
CREATE INDEX IF NOT EXISTS idx_roadmaps_user_id ON roadmaps(user_id);
CREATE INDEX IF NOT EXISTS idx_roadmap_tasks_roadmap_id ON roadmap_tasks(roadmap_id);

-- Trigger for updated_at in roadmaps
DROP TRIGGER IF EXISTS trg_roadmaps_updated_at ON roadmaps;
CREATE TRIGGER trg_roadmaps_updated_at
    BEFORE UPDATE ON roadmaps
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();
