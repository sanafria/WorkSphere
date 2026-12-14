-- Migration: LinkedIn-style Faculty Career Experience Timeline, Education & Skills
-- Idempotent migration for WorkSphere PostgreSQL

ALTER TABLE faculty ADD COLUMN IF NOT EXISTS headline VARCHAR(255);
ALTER TABLE faculty ADD COLUMN IF NOT EXISTS about TEXT;
ALTER TABLE faculty ADD COLUMN IF NOT EXISTS location VARCHAR(150) DEFAULT 'Dharwad, Karnataka, India';
ALTER TABLE faculty ADD COLUMN IF NOT EXISTS cover_theme VARCHAR(50) DEFAULT 'emerald';

CREATE TABLE IF NOT EXISTS faculty_experiences (
    exp_id SERIAL PRIMARY KEY,
    faculty_id VARCHAR(50) NOT NULL REFERENCES faculty(faculty_id) ON DELETE CASCADE,
    title VARCHAR(150) NOT NULL,
    organization VARCHAR(200) NOT NULL,
    employment_type VARCHAR(80) DEFAULT 'Full-time',
    location VARCHAR(150),
    work_mode VARCHAR(50),
    start_month INT CHECK (start_month BETWEEN 1 AND 12),
    start_year INT NOT NULL,
    end_month INT CHECK (end_month BETWEEN 1 AND 12),
    end_year INT,
    is_current BOOLEAN DEFAULT FALSE,
    description TEXT,
    skills JSONB DEFAULT '[]'::jsonb,
    display_order INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS faculty_education (
    edu_id SERIAL PRIMARY KEY,
    faculty_id VARCHAR(50) NOT NULL REFERENCES faculty(faculty_id) ON DELETE CASCADE,
    institution VARCHAR(200) NOT NULL,
    degree VARCHAR(180) NOT NULL,
    field_of_study VARCHAR(180),
    start_year INT,
    end_year INT,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS faculty_skills (
    skill_id SERIAL PRIMARY KEY,
    faculty_id VARCHAR(50) NOT NULL REFERENCES faculty(faculty_id) ON DELETE CASCADE,
    skill_name VARCHAR(120) NOT NULL,
    endorsements INT DEFAULT 0,
    endorsed_by JSONB DEFAULT '[]'::jsonb,
    UNIQUE (faculty_id, skill_name)
);

CREATE INDEX IF NOT EXISTS idx_faculty_exp_fac ON faculty_experiences(faculty_id);
CREATE INDEX IF NOT EXISTS idx_faculty_edu_fac ON faculty_education(faculty_id);
CREATE INDEX IF NOT EXISTS idx_faculty_skills_fac ON faculty_skills(faculty_id);
