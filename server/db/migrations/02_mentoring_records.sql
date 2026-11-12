-- ==============================================================================
-- WorkSphere: Database Migration - Member 2 (Faculty Module - Phase 2)
-- Mentoring Records Table and Indices
-- ==============================================================================

CREATE TABLE IF NOT EXISTS mentoring_records (
    id SERIAL PRIMARY KEY,
    mentor_faculty_id VARCHAR(50) NOT NULL REFERENCES faculty(faculty_id) ON DELETE CASCADE,
    student_usn VARCHAR(50) NOT NULL REFERENCES students(usn) ON DELETE CASCADE,
    remarks TEXT NOT NULL,
    action_points TEXT,
    meeting_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_mentoring_faculty ON mentoring_records(mentor_faculty_id);
CREATE INDEX IF NOT EXISTS idx_mentoring_student ON mentoring_records(student_usn);
CREATE INDEX IF NOT EXISTS idx_mentoring_meeting_date ON mentoring_records(meeting_date);

