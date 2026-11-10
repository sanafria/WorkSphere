-- ==============================================================================
-- WorkSphere: Purge All Mock Data Script
-- Run this script in PostgreSQL to immediately erase all mock students,
-- faculty, attendance, CIE marks, eligibility, tasks, meetings, announcements,
-- concessions, and documents, keeping only the 4 essential starter accounts.
-- ==============================================================================

BEGIN;

-- 1. Remove transactional and academic activity records
DELETE FROM attendance;
DELETE FROM cie_marks;
DELETE FROM eligibility;
DELETE FROM concession_requests;
DELETE FROM task_submissions;
DELETE FROM department_tasks;
DELETE FROM action_items;
DELETE FROM meetings;
DELETE FROM announcements;
DELETE FROM notifications;
DELETE FROM documents;
DELETE FROM timetable;
DELETE FROM timetable_entries WHERE 1=1;
DELETE FROM subject_allocations WHERE 1=1;
DELETE FROM import_history WHERE 1=1;

-- 2. Clean subjects
DELETE FROM subjects;

-- 3. Delete non-starter students
DELETE FROM students WHERE usn NOT IN ('2SD24IS001');

-- 4. Delete non-starter faculty
DELETE FROM faculty WHERE faculty_id NOT IN ('HOD-ISE', 'FAC-01');

-- 5. Delete non-starter user credentials
DELETE FROM users WHERE identifier NOT IN ('admin', 'HOD-ISE', 'FAC-01', '2SD24IS001');

-- 6. Reset sequences
SELECT setval('users_user_id_seq', (SELECT COALESCE(MAX(user_id), 1) FROM users));
SELECT setval('students_student_id_seq', (SELECT COALESCE(MAX(student_id), 1) FROM students));

COMMIT;

