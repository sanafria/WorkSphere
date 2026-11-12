-- ==============================================================================
-- WorkSphere: Database Migration - Admin & HOD Module Extensions
-- Idempotent schema additions for Department Management, Bulk Import History,
-- Subject Allocations, and Extended Tracking Columns.
-- ==============================================================================

-- 1. DEPARTMENTS TABLE (Admin Module)
CREATE TABLE IF NOT EXISTS departments (
    department_id SERIAL PRIMARY KEY,
    code VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(150) NOT NULL,
    status VARCHAR(20) DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive')),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Seed initial departments if table is empty
INSERT INTO departments (code, name, status)
VALUES
    ('ISE', 'Information Science and Engineering', 'Active'),
    ('CSE', 'Computer Science and Engineering', 'Active'),
    ('ECE', 'Electronics and Communication Engineering', 'Active'),
    ('MECH', 'Mechanical Engineering', 'Active'),
    ('CIVIL', 'Civil Engineering', 'Active')
ON CONFLICT (code) DO NOTHING;

-- 2. BULK IMPORT HISTORY TABLE (Admin Module)
CREATE TABLE IF NOT EXISTS import_history (
    import_id SERIAL PRIMARY KEY,
    import_type VARCHAR(50) NOT NULL, -- 'students' or 'faculty'
    filename VARCHAR(255) NOT NULL,
    total_rows INT DEFAULT 0,
    success_count INT DEFAULT 0,
    failure_count INT DEFAULT 0,
    status VARCHAR(30) DEFAULT 'Completed', -- 'Completed', 'Partial', 'Failed'
    errors JSONB,
    imported_by INT REFERENCES users(user_id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 3. SUBJECT ALLOCATIONS TABLE (HOD Module)
CREATE TABLE IF NOT EXISTS subject_allocations (
    allocation_id SERIAL PRIMARY KEY,
    subject_id INT NOT NULL REFERENCES subjects(subject_id) ON DELETE CASCADE,
    faculty_id VARCHAR(50) NOT NULL REFERENCES faculty(faculty_id) ON DELETE CASCADE,
    academic_year VARCHAR(20) DEFAULT '2026-2027',
    semester INT NOT NULL CHECK (semester BETWEEN 1 AND 8),
    section CHAR(1) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(subject_id, faculty_id, academic_year, semester, section)
);

-- Seed existing subject allocations from subjects table
INSERT INTO subject_allocations (subject_id, faculty_id, academic_year, semester, section)
SELECT subject_id, assigned_faculty_id, '2026-2027', semester, section
FROM subjects
WHERE assigned_faculty_id IS NOT NULL
ON CONFLICT (subject_id, faculty_id, academic_year, semester, section) DO NOTHING;

-- 4. EXTEND EXISTING TABLES SAFELY WITH REQUIRED COLUMNS
-- Subjects: Add credits and academic_year
ALTER TABLE subjects ADD COLUMN IF NOT EXISTS credits INT DEFAULT 4 CHECK (credits >= 1);
ALTER TABLE subjects ADD COLUMN IF NOT EXISTS academic_year VARCHAR(20) DEFAULT '2026-2027';

-- Students: Add academic_year
ALTER TABLE students ADD COLUMN IF NOT EXISTS academic_year VARCHAR(20) DEFAULT '2026-2027';
ALTER TABLE students ADD COLUMN IF NOT EXISTS phone VARCHAR(50);
ALTER TABLE students ADD COLUMN IF NOT EXISTS dob VARCHAR(50);

-- Timetable Entries: Add is_published and academic_year
ALTER TABLE timetable_entries ADD COLUMN IF NOT EXISTS is_published BOOLEAN DEFAULT FALSE;
ALTER TABLE timetable_entries ADD COLUMN IF NOT EXISTS academic_year VARCHAR(20) DEFAULT '2026-2027';

-- Action Items: Add status
ALTER TABLE action_items ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'Pending' CHECK (status IN ('Pending', 'In Progress', 'Completed'));

-- Announcements: Add status
ALTER TABLE announcements ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive'));

-- Tasks: Add created_by if missing
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS created_by INT REFERENCES users(user_id) ON DELETE SET NULL;

-- 5. PERFORMANCE INDEXES
CREATE INDEX IF NOT EXISTS idx_departments_code ON departments(code);
CREATE INDEX IF NOT EXISTS idx_import_history_type ON import_history(import_type);
CREATE INDEX IF NOT EXISTS idx_subject_allocations_sub ON subject_allocations(subject_id);
CREATE INDEX IF NOT EXISTS idx_subject_allocations_fac ON subject_allocations(faculty_id);
CREATE INDEX IF NOT EXISTS idx_timetable_pub ON timetable_entries(is_published, semester, section);


-- Faculty Profile Extended Columns
ALTER TABLE faculty ADD COLUMN IF NOT EXISTS phone VARCHAR(50);
ALTER TABLE faculty ADD COLUMN IF NOT EXISTS dob VARCHAR(50);
ALTER TABLE faculty ADD COLUMN IF NOT EXISTS joining_date VARCHAR(50);
ALTER TABLE faculty ADD COLUMN IF NOT EXISTS designation VARCHAR(100) DEFAULT 'Assistant Professor';
ALTER TABLE faculty ADD COLUMN IF NOT EXISTS qualification VARCHAR(100) DEFAULT 'M.Tech / Ph.D';
ALTER TABLE faculty ADD COLUMN IF NOT EXISTS experience_years INT DEFAULT 5;
