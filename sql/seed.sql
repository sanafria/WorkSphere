-- ==============================================================================
-- WorkSphere: University Academic Automation System - Clean Database Seed
-- Provides 1 starter account per role so you can log in as each role
-- and populate actual institutional data via the UI or bulk import.
--
-- Passwords:
--   Admin:   User ID: 'admin'     | Password: 'admin123'
--   HOD:     User ID: 'HOD-ISE'   | Password: 'dev123'
--   Faculty: User ID: 'FAC-01'    | Password: 'dev123'
--   Student: User ID: '2SD24IS001' | Password: 'dev123'
-- ==============================================================================

-- 1. USERS (Starter Accounts Per Role)
INSERT INTO users (user_id, identifier, name, email, password_hash, role, is_active, failed_attempts, locked_until)
VALUES
    (1, 'admin', 'System Administrator', 'admin@uni.com', '$2b$10$D1rsXO24lf3n6t1StvvlU.oyrriuz0rUNYaWIcb2sgVTmvwaXkE/i', 'admin', TRUE, 0, NULL),
    (2, 'HOD-ISE', 'Head of Department', 'hod@sdmcet.ac.in', '$2b$10$P.5qLKIny1smpRXdowlcjO0dJjQsWQ3I9r55GXUO8Q7YoX6nFna5G', 'hod', TRUE, 0, NULL),
    (3, 'FAC-01', 'Faculty Instructor', 'faculty@sdmcet.ac.in', '$2b$10$P.5qLKIny1smpRXdowlcjO0dJjQsWQ3I9r55GXUO8Q7YoX6nFna5G', 'faculty', TRUE, 0, NULL),
    (4, '2SD24IS046', 'Shriya Daddikar', 'student@sdmcet.ac.in', '$2b$10$P.5qLKIny1smpRXdowlcjO0dJjQsWQ3I9r55GXUO8Q7YoX6nFna5G', 'student', TRUE, 0, NULL),
    (5, '2SD24IS001', 'Student Representative', 'student.rep@sdmcet.ac.in', '$2b$10$P.5qLKIny1smpRXdowlcjO0dJjQsWQ3I9r55GXUO8Q7YoX6nFna5G', 'student', TRUE, 0, NULL)
ON CONFLICT (identifier) DO UPDATE
SET password_hash = EXCLUDED.password_hash,
    name = EXCLUDED.name,
    email = EXCLUDED.email,
    role = EXCLUDED.role,
    is_active = EXCLUDED.is_active;

SELECT setval('users_user_id_seq', (SELECT COALESCE(MAX(user_id), 1) FROM users));

-- 2. FACULTY PROFILES
INSERT INTO faculty (faculty_id, user_id, name, email, department, mentee_capacity, status)
VALUES
    ('HOD-ISE', 2, 'Head of Department', 'hod@sdmcet.ac.in', 'Information Science and Engineering', 20, 'Active'),
    ('FAC-01', 3, 'Faculty Instructor', 'faculty@sdmcet.ac.in', 'Information Science and Engineering', 20, 'Active')
ON CONFLICT (faculty_id) DO UPDATE
SET mentee_capacity = EXCLUDED.mentee_capacity, status = EXCLUDED.status;

-- 3. STUDENT PROFILES
INSERT INTO students (usn, student_id, roll_number, user_id, name, department, semester, section, email, mentor_id, status)
VALUES
    ('2SD24IS046', 1, '2SD24IS046', 4, 'Shriya Daddikar', 'Information Science and Engineering', 5, 'A', 'student@sdmcet.ac.in', 'FAC-01', 'Active'),
    ('2SD24IS001', 2, '2SD24IS001', 5, 'Student Representative', 'Information Science and Engineering', 5, 'A', 'student.rep@sdmcet.ac.in', 'FAC-01', 'Active')
ON CONFLICT (usn) DO UPDATE
SET mentor_id = EXCLUDED.mentor_id, status = EXCLUDED.status;

SELECT setval('students_student_id_seq', (SELECT COALESCE(MAX(student_id), 1) FROM students));

-- 4. SYSTEM CONFIGURATION PARAMETERS (Academic thresholds)
INSERT INTO config_parameters (config_key, config_value, description)
VALUES
    ('min_attendance_percentage', 75.00, 'Minimum mandatory attendance threshold per SRS'),
    ('min_cie_marks', 20.00, 'Minimum CIE score out of 50 for exam eligibility'),
    ('max_ia_score', 50.00, 'Maximum score scale for Internal Assessment tests'),
    ('max_cta_score', 20.00, 'Maximum score scale for Continuous Topic Assessment')
ON CONFLICT (config_key) DO UPDATE
SET config_value = EXCLUDED.config_value;

-- All mock attendance, CIE marks, eligibility, tasks, meetings, announcements,
-- concessions, and documents have been intentionally removed so you can add real data.
