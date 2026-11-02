-- ==============================================================================
-- WorkSphere: University Academic Automation System - PostgreSQL Database Seed
-- Matches Phase 1 Guide Demo Figures (Fig 8.2, 8.3, 8.4) & FR-AUTH-08
-- Passwords:
--   Admin account ('admin'): 'admin123'
--     bcrypt: $2b$10$D1rsXO24lf3n6t1StvvlU.oyrriuz0rUNYaWIcb2sgVTmvwaXkE/i
--   Demo accounts ('HOD-ISE', 'FAC-01', '2SD24IS046'): 'dev123'
--     bcrypt: $2b$10$P.5qLKIny1smpRXdowlcjO0dJjQsWQ3I9r55GXUO8Q7YoX6nFna5G
-- ==============================================================================

-- 1. USERS (Admin + Demo Logins by User ID)
INSERT INTO users (user_id, identifier, name, email, password_hash, role, is_active, failed_attempts, locked_until)
VALUES
    (1, 'admin', 'System Administrator', 'admin@uni.com', '$2b$10$D1rsXO24lf3n6t1StvvlU.oyrriuz0rUNYaWIcb2sgVTmvwaXkE/i', 'admin', TRUE, 0, NULL),
    (2, 'HOD-ISE', 'Dr. Jagadeesh D. Pujari', 'hod@sdmcet.ac.in', '$2b$10$P.5qLKIny1smpRXdowlcjO0dJjQsWQ3I9r55GXUO8Q7YoX6nFna5G', 'hod', TRUE, 0, NULL),
    (3, 'FAC-01', 'Dr. Varsha S. Jadhav', 'faculty@sdmcet.ac.in', '$2b$10$P.5qLKIny1smpRXdowlcjO0dJjQsWQ3I9r55GXUO8Q7YoX6nFna5G', 'faculty', TRUE, 0, NULL),
    (4, '2SD24IS046', 'Shriya Daddikar', 'student@sdmcet.ac.in', '$2b$10$P.5qLKIny1smpRXdowlcjO0dJjQsWQ3I9r55GXUO8Q7YoX6nFna5G', 'student', TRUE, 0, NULL),
    (5, 'FAC-02', 'Dr. K. Sharma', 'sharma@sdmcet.ac.in', '$2b$10$P.5qLKIny1smpRXdowlcjO0dJjQsWQ3I9r55GXUO8Q7YoX6nFna5G', 'faculty', TRUE, 0, NULL),
    (6, 'FAC-03', 'Prof. Priya Patil', 'priya@sdmcet.ac.in', '$2b$10$P.5qLKIny1smpRXdowlcjO0dJjQsWQ3I9r55GXUO8Q7YoX6nFna5G', 'faculty', TRUE, 0, NULL),
    -- Students 2SD24IS001 through 2SD24IS015
    (7, '2SD24IS001', 'Aditya Verma', 'aditya@sdmcet.ac.in', '$2b$10$P.5qLKIny1smpRXdowlcjO0dJjQsWQ3I9r55GXUO8Q7YoX6nFna5G', 'student', TRUE, 0, NULL),
    (8, '2SD24IS002', 'Bhavana Reddy', 'bhavana@sdmcet.ac.in', '$2b$10$P.5qLKIny1smpRXdowlcjO0dJjQsWQ3I9r55GXUO8Q7YoX6nFna5G', 'student', TRUE, 0, NULL),
    (9, '2SD24IS003', 'Chetan Desai', 'chetan@sdmcet.ac.in', '$2b$10$P.5qLKIny1smpRXdowlcjO0dJjQsWQ3I9r55GXUO8Q7YoX6nFna5G', 'student', TRUE, 0, NULL),
    (10, '2SD24IS004', 'Deepa Nair', 'deepa@sdmcet.ac.in', '$2b$10$P.5qLKIny1smpRXdowlcjO0dJjQsWQ3I9r55GXUO8Q7YoX6nFna5G', 'student', TRUE, 0, NULL),
    (11, '2SD24IS005', 'Eshwar Prasad', 'eshwar@sdmcet.ac.in', '$2b$10$P.5qLKIny1smpRXdowlcjO0dJjQsWQ3I9r55GXUO8Q7YoX6nFna5G', 'student', TRUE, 0, NULL),
    (12, '2SD24IS006', 'Farhan Akhtar', 'farhan@sdmcet.ac.in', '$2b$10$P.5qLKIny1smpRXdowlcjO0dJjQsWQ3I9r55GXUO8Q7YoX6nFna5G', 'student', TRUE, 0, NULL),
    (13, '2SD24IS007', 'Gautam Rao', 'gautam@sdmcet.ac.in', '$2b$10$P.5qLKIny1smpRXdowlcjO0dJjQsWQ3I9r55GXUO8Q7YoX6nFna5G', 'student', TRUE, 0, NULL),
    (14, '2SD24IS008', 'Harshitha K', 'harshitha@sdmcet.ac.in', '$2b$10$P.5qLKIny1smpRXdowlcjO0dJjQsWQ3I9r55GXUO8Q7YoX6nFna5G', 'student', TRUE, 0, NULL),
    (15, '2SD24IS009', 'Irfan Sheikh', 'irfan@sdmcet.ac.in', '$2b$10$P.5qLKIny1smpRXdowlcjO0dJjQsWQ3I9r55GXUO8Q7YoX6nFna5G', 'student', TRUE, 0, NULL),
    (16, '2SD24IS010', 'Jyothi Bhat', 'jyothi@sdmcet.ac.in', '$2b$10$P.5qLKIny1smpRXdowlcjO0dJjQsWQ3I9r55GXUO8Q7YoX6nFna5G', 'student', TRUE, 0, NULL),
    (17, '2SD24IS011', 'Kiran Kumar', 'kiran@sdmcet.ac.in', '$2b$10$P.5qLKIny1smpRXdowlcjO0dJjQsWQ3I9r55GXUO8Q7YoX6nFna5G', 'student', TRUE, 0, NULL),
    (18, '2SD24IS012', 'Manish Hegde', 'shriya@sdmcet.ac.in', '$2b$10$P.5qLKIny1smpRXdowlcjO0dJjQsWQ3I9r55GXUO8Q7YoX6nFna5G', 'student', TRUE, 0, NULL),
    (19, '2SD24IS047', 'Shrushti Ilkal', 'shrushti@sdmcet.ac.in', '$2b$10$P.5qLKIny1smpRXdowlcjO0dJjQsWQ3I9r55GXUO8Q7YoX6nFna5G', 'student', TRUE, 0, NULL)
ON CONFLICT (identifier) DO UPDATE
SET password_hash = EXCLUDED.password_hash,
    name = EXCLUDED.name,
    email = EXCLUDED.email,
    role = EXCLUDED.role,
    is_active = EXCLUDED.is_active;

SELECT setval('users_user_id_seq', (SELECT MAX(user_id) FROM users));

-- 2. FACULTY
INSERT INTO faculty (faculty_id, user_id, name, email, mentee_capacity, status)
VALUES
    ('FAC-01', 3, 'Dr. Varsha S. Jadhav', 'faculty@sdmcet.ac.in', 15, 'Active'),
    ('FAC-02', 5, 'Dr. K. Sharma', 'sharma@sdmcet.ac.in', 15, 'Active'),
    ('FAC-03', 6, 'Prof. Priya Patil', 'priya@sdmcet.ac.in', 15, 'Active')
ON CONFLICT (faculty_id) DO UPDATE
SET mentee_capacity = EXCLUDED.mentee_capacity, status = EXCLUDED.status;

-- 3. STUDENTS (Exactly 12 mentees for FAC-01 to match Fig 8.3)
INSERT INTO students (usn, student_id, roll_number, user_id, name, semester, section, email, mentor_id, status)
VALUES
    ('2SD24IS046', 1, '2SD24IS046', 4, 'Shriya Daddikar', 5, 'A', 'student@sdmcet.ac.in', 'FAC-01', 'Active'),
    ('2SD24IS001', 2, '2SD24IS001', 7, 'Aditya Verma', 5, 'A', 'aditya@sdmcet.ac.in', 'FAC-01', 'Active'),
    ('2SD24IS002', 3, '2SD24IS002', 8, 'Bhavana Reddy', 5, 'A', 'bhavana@sdmcet.ac.in', 'FAC-01', 'Active'),
    ('2SD24IS003', 4, '2SD24IS003', 9, 'Chetan Desai', 5, 'A', 'chetan@sdmcet.ac.in', 'FAC-01', 'Active'),
    ('2SD24IS004', 5, '2SD24IS004', 10, 'Deepa Nair', 5, 'A', 'deepa@sdmcet.ac.in', 'FAC-01', 'Active'),
    ('2SD24IS005', 6, '2SD24IS005', 11, 'Eshwar Prasad', 5, 'A', 'eshwar@sdmcet.ac.in', 'FAC-01', 'Active'),
    ('2SD24IS006', 7, '2SD24IS006', 12, 'Farhan Akhtar', 5, 'A', 'farhan@sdmcet.ac.in', 'FAC-01', 'Active'),
    ('2SD24IS007', 8, '2SD24IS007', 13, 'Gautam Rao', 5, 'A', 'gautam@sdmcet.ac.in', 'FAC-01', 'Active'),
    ('2SD24IS008', 9, '2SD24IS008', 14, 'Harshitha K', 5, 'A', 'harshitha@sdmcet.ac.in', 'FAC-01', 'Active'),
    ('2SD24IS009', 10, '2SD24IS009', 15, 'Irfan Sheikh', 5, 'A', 'irfan@sdmcet.ac.in', 'FAC-01', 'Active'),
    ('2SD24IS010', 11, '2SD24IS010', 16, 'Jyothi Bhat', 5, 'A', 'jyothi@sdmcet.ac.in', 'FAC-01', 'Active'),
    ('2SD24IS011', 12, '2SD24IS011', 17, 'Kiran Kumar', 5, 'A', 'kiran@sdmcet.ac.in', 'FAC-01', 'Active'),
    ('2SD24IS046', 13, '2SD24IS046', 18, 'Shriya S Daddikar', 5, 'A', 'shriya@sdmcet.ac.in', 'FAC-02', 'Active'),
    ('2SD24IS047', 14, '2SD24IS047', 19, 'Shrushti Ilkal', 5, 'A', 'shrushti@sdmcet.ac.in', 'FAC-03', 'Active')
ON CONFLICT (usn) DO UPDATE
SET mentor_id = EXCLUDED.mentor_id, status = EXCLUDED.status;

SELECT setval('students_student_id_seq', (SELECT MAX(student_id) FROM students));

-- 4. SUBJECTS
INSERT INTO subjects (subject_id, code, name, semester, section, assigned_faculty_id)
VALUES
    (1, '18CS51', 'Computer Networks & Security', 5, 'A', 'FAC-01'),
    (2, '18CS52', 'Database Management Systems', 5, 'A', 'FAC-01'),
    (3, '18CS53', 'Automata Theory & Computability', 5, 'A', 'FAC-02'),
    (4, '18CS54', 'Application Development using Python', 5, 'A', 'FAC-03')
ON CONFLICT (code, semester, section) DO UPDATE
SET assigned_faculty_id = EXCLUDED.assigned_faculty_id;

SELECT setval('subjects_subject_id_seq', (SELECT MAX(subject_id) FROM subjects));

-- 5. CONFIG PARAMETERS
INSERT INTO config_parameters (config_key, config_value, description)
VALUES
    ('min_attendance_percentage', 75.00, 'Minimum mandatory attendance threshold per SRS'),
    ('min_cie_marks', 20.00, 'Minimum CIE score out of 50 for exam eligibility'),
    ('max_ia_score', 50.00, 'Maximum score scale for Internal Assessment tests'),
    ('max_cta_score', 20.00, 'Maximum score scale for Continuous Topic Assessment')
ON CONFLICT (config_key) DO UPDATE
SET config_value = EXCLUDED.config_value;

-- 6. ATTENDANCE (Student Shriya Daddikar 2SD24IS046: 114/140 = 81.4% ~ 82%)
INSERT INTO attendance (usn, subject_id, classes_held, classes_attended, concession_added)
VALUES
    ('2SD24IS046', 1, 50, 44, 0), -- 88%
    ('2SD24IS046', 2, 40, 34, 0), -- 85%
    ('2SD24IS046', 3, 50, 36, 0), -- 72% (< 75% -> Detained for attendance)
    -- Filler attendance for other students
    ('2SD24IS001', 1, 50, 34, 0),
    ('2SD24IS002', 2, 40, 35, 0),
    ('2SD24IS003', 1, 50, 32, 0),
    ('2SD24IS004', 3, 50, 34, 0),
    ('2SD24IS005', 2, 40, 36, 0),
    ('2SD24IS006', 1, 50, 35, 0),
    ('2SD24IS007', 3, 50, 33, 0),
    ('2SD24IS008', 2, 40, 32, 0),
    ('2SD24IS009', 1, 50, 40, 0),
    ('2SD24IS010', 3, 50, 35, 0),
    ('2SD24IS011', 1, 50, 45, 0)
ON CONFLICT (usn, subject_id) DO UPDATE
SET classes_held = EXCLUDED.classes_held,
    classes_attended = EXCLUDED.classes_attended,
    concession_added = EXCLUDED.concession_added;

-- 7. CIE MARKS (Student Shriya Daddikar: average CIE = (40 + 42 + 32) / 3 = 38 / 50 per Fig 8.4)
INSERT INTO cie_marks (usn, subject_id, ia1, ia2, ia3, cta, calculated_cie)
VALUES
    ('2SD24IS046', 1, 42.00, 38.00, 40.00, 16.00, 40.00),
    ('2SD24IS046', 2, 44.00, 40.00, 42.00, 17.00, 42.00),
    ('2SD24IS046', 3, 32.00, 30.00, 34.00, 13.00, 32.00),
    -- Filler marks
    ('2SD24IS001', 1, 30.00, 28.00, 32.00, 12.00, 30.00),
    ('2SD24IS002', 2, 18.00, 16.00, 17.00, 8.00, 17.50), -- Detained CIE (< 20)
    ('2SD24IS003', 1, 15.00, 14.00, 16.00, 6.00, 15.00), -- Detained CIE & Att
    ('2SD24IS004', 3, 35.00, 36.00, 38.00, 15.00, 36.50),
    ('2SD24IS005', 2, 19.00, 17.00, 18.00, 7.00, 18.00), -- Detained CIE (< 20)
    ('2SD24IS006', 1, 32.00, 34.00, 36.00, 14.00, 34.00),
    ('2SD24IS007', 3, 28.00, 26.00, 30.00, 11.00, 28.00),
    ('2SD24IS008', 2, 14.00, 15.00, 16.00, 5.00, 15.00), -- Detained CIE (< 20)
    ('2SD24IS009', 1, 16.00, 18.00, 17.00, 6.00, 17.00), -- Detained CIE (< 20)
    ('2SD24IS010', 3, 33.00, 35.00, 36.00, 13.00, 34.50),
    ('2SD24IS011', 1, 45.00, 46.00, 48.00, 18.00, 46.00)
ON CONFLICT (usn, subject_id) DO UPDATE
SET calculated_cie = EXCLUDED.calculated_cie;

-- 8. ELIGIBILITY (Exactly 11 distinct detained students to match Fig 8.2)
INSERT INTO eligibility (usn, subject_id, attendance_percentage, cie_marks, status)
VALUES
    ('2SD24IS046', 1, 88.00, 40.00, 'Eligible'),
    ('2SD24IS046', 2, 85.00, 42.00, 'Eligible'),
    ('2SD24IS046', 3, 72.00, 32.00, 'Detained (Attendance)'), -- 1st Detained
    ('2SD24IS001', 1, 68.00, 30.00, 'Detained (Attendance)'), -- 2nd Detained
    ('2SD24IS002', 2, 87.50, 17.50, 'Detained (CIE)'),        -- 3rd Detained
    ('2SD24IS003', 1, 64.00, 15.00, 'Detained (Both)'),       -- 4th Detained
    ('2SD24IS004', 3, 68.00, 36.50, 'Detained (Attendance)'), -- 5th Detained
    ('2SD24IS005', 2, 90.00, 18.00, 'Detained (CIE)'),        -- 6th Detained
    ('2SD24IS006', 1, 70.00, 34.00, 'Detained (Attendance)'), -- 7th Detained
    ('2SD24IS007', 3, 66.00, 28.00, 'Detained (Attendance)'), -- 8th Detained
    ('2SD24IS008', 2, 60.00, 15.00, 'Detained (Both)'),       -- 9th Detained
    ('2SD24IS009', 1, 80.00, 17.00, 'Detained (CIE)'),        -- 10th Detained
    ('2SD24IS010', 3, 70.00, 34.50, 'Detained (Attendance)'), -- 11th Detained
    ('2SD24IS011', 1, 90.00, 46.00, 'Eligible')
ON CONFLICT (usn, subject_id) DO UPDATE
SET status = EXCLUDED.status,
    attendance_percentage = EXCLUDED.attendance_percentage,
    cie_marks = EXCLUDED.cie_marks;

-- 9. MEDICAL CONCESSIONS (6 Pending for HOD, 2 Approved for FAC-01, 1 Pending for Student 2SD24IS046)
INSERT INTO concession_requests (request_id, usn, subject_id, from_date, to_date, reason, certificate_path, status, classes_to_add)
VALUES
    -- 6 Pending (HOD Fig 8.2: 6 pending concessions; Student Fig 8.4: 1 pending concession)
    (1, '2SD24IS046', 1, '2026-10-12', '2026-10-15', 'Severe viral infection and fever', 'cert_shriya.pdf', 'Pending', 0),
    (2, '2SD24IS047', 2, '2026-10-14', '2026-10-16', 'Typhoid treatment and recovery', 'cert_shrushti.pdf', 'Pending', 0),
    (3, '2SD24IS046', 3, '2026-10-08', '2026-10-10', 'Inpatient hospital observation', 'hospital_slip.pdf', 'Pending', 0),
    (4, '2SD24IS001', 1, '2026-10-05', '2026-10-08', 'Orthopedic injury requiring bed rest', 'cert_aditya.pdf', 'Pending', 0),
    (5, '2SD24IS003', 1, '2026-10-11', '2026-10-13', 'Food poisoning treatment', 'cert_chetan.pdf', 'Pending', 0),
    (6, '2SD24IS004', 3, '2026-10-09', '2026-10-12', 'Ophthalmic procedure & post-op care', 'cert_deepa.pdf', 'Pending', 0),
    -- 2 Approved awaiting attendance update by Faculty FAC-01 (Fig 8.3 target: 2 approved)
    (7, '2SD24IS005', 1, '2026-10-01', '2026-10-03', 'Dengue recovery period', 'cert_eshwar.pdf', 'Approved', 3),
    (8, '2SD24IS006', 2, '2026-10-02', '2026-10-04', 'Migraine treatment', 'cert_farhan.pdf', 'Approved', 2)
ON CONFLICT (request_id) DO UPDATE
SET status = EXCLUDED.status;

SELECT setval('concession_requests_request_id_seq', (SELECT MAX(request_id) FROM concession_requests));

-- 10. MEETINGS
INSERT INTO meetings (meeting_id, title, meeting_date, venue, attendees, agenda, minutes, created_by)
VALUES
    (1, 'Departmental Academic Review', '2026-10-10', 'ISE Seminar Hall', 'All Faculty', 'CIE-1 scheduling and NBA criteria', 'Discussed timeline for IA tests and criteria allocation.', 1)
ON CONFLICT (meeting_id) DO NOTHING;

SELECT setval('meetings_meeting_id_seq', (SELECT MAX(meeting_id) FROM meetings));

-- 11. TASKS (Fig 8.2: 4 in progress, 3 overdue, total 28; Fig 8.3: 4 assigned tasks for FAC-01)
INSERT INTO tasks (task_id, title, description, assigned_faculty_id, assigned_to, priority, deadline, status)
VALUES
    -- 4 Assigned to FAC-01 (Faculty Fig 8.3)
    (1, 'Accreditation Criteria 4 Compilation', 'Compile and verify faculty research papers and course files.', 'FAC-01', 3, 'High', '2026-11-15', 'In Progress'),
    (2, 'IA-1 Question Paper Scheme & Solution', 'Set question paper and model scheme for 18CS51 CNS.', 'FAC-01', 3, 'High', '2026-10-18', 'In Progress'),
    (3, 'Laboratory Manual Revision', 'Update exercises and rubrics for CNS Laboratory 2026.', 'FAC-01', 3, 'Medium', '2026-11-20', 'Assigned'),
    (4, 'Course Exit Survey Analysis', 'Analyze survey responses from graduating 2026 batch.', 'FAC-01', 3, 'Low', '2026-11-28', 'Assigned'),
    -- Overdue tasks (3 overdue tasks for HOD Fig 8.2)
    (5, 'Department Budget Utilization Report', 'Submit Q3 procurement receipts and expenditure breakdown.', 'FAC-02', 5, 'High', '2026-10-01', 'In Progress'), -- Overdue 1
    (6, 'Guest Lecture Coordination - Cloud Sec', 'Coordinate hospitality and honorarium for guest speaker.', 'FAC-03', 6, 'Medium', '2026-09-25', 'In Progress'), -- Overdue 2
    (7, 'Parent-Teacher Meeting Attendance Log', 'Upload scanned attendance logs from Oct 5 PTM session.', 'FAC-02', 5, 'Low', '2026-10-10', 'Assigned'), -- Overdue 3
    -- Tasks across all statuses
    (8, 'IEEE Conference Paper Review Batch 1', 'Review 5 submitted papers for ICISC 2026.', 'FAC-03', 6, 'High', '2026-11-10', 'Submitted'),
    (9, 'Web Portal Faculty Profile Updates', 'Update research areas and Google Scholar links on portal.', 'FAC-02', 5, 'Low', '2026-11-12', 'Submitted'),
    (10, 'Curriculum Redesign Draft Feedback', 'Provide feedback on Scheme 2026 AICTE model curriculum.', 'FAC-01', 3, 'Medium', '2026-11-05', 'Submitted'),
    (11, 'Mini Project Phase 1 Synopsis Review', 'Review 5th sem batch synopsis submissions.', 'FAC-02', 5, 'Medium', '2026-11-18', 'Correction Required'),
    (12, 'Internship Certificate Verification', 'Verify 8-week summer internship completion letters.', 'FAC-03', 6, 'Low', '2026-11-25', 'Correction Required'),
    (13, 'Mentor Mentee Batch Allocation Final', 'Finalize mentee lists across 5th and 7th sem.', 'FAC-01', 3, 'High', '2026-09-30', 'Completed'),
    (14, 'Subject Choice Survey Consolidated', 'Consolidated elective survey results for ISE.', 'FAC-02', 5, 'Medium', '2026-09-20', 'Completed'),
    (15, 'Academic Calendar Verification Odd Sem', 'Verify dates of IA-1, IA-2, and Lab externals.', 'FAC-03', 6, 'High', '2026-09-15', 'Completed'),
    (16, 'Class Committee Meeting 1 Minutes', 'Draft minutes of 5th semester class committee meeting.', 'FAC-01', 3, 'Low', '2026-09-28', 'Completed'),
    (17, 'CIE-1 Bluebooks Distribution', 'Distribute answer scripts to course instructors.', 'FAC-02', 5, 'Medium', '2026-10-12', 'Completed'),
    (18, 'Lab Inventory Stock Audit', 'Physical count of computing systems in Systems Lab 2.', 'FAC-03', 6, 'Low', '2026-09-10', 'Completed'),
    (19, 'Department Newsletter Vol 4 Issue 1', 'Editorial review of articles, student achievements.', 'FAC-01', 3, 'Low', '2026-08-30', 'Completed'),
    (20, 'Alumni Interaction Session Planning', 'Invite alumni from batch of 2021 for career webinar.', 'FAC-02', 5, 'Medium', '2026-09-05', 'Completed'),
    (21, 'NAAC Metric 2.3 Documentation', 'Gather experiential learning proofs for Metric 2.3.', 'FAC-03', 6, 'High', '2026-08-25', 'Completed'),
    (22, 'Department Timetable Slot Locking', 'Lock faculty timetable slots in master matrix.', 'FAC-01', 3, 'High', '2026-08-15', 'Completed'),
    (23, 'Smart Board Calibration IT Lab 3', 'Calibrate interactive display and stylus hardware.', 'FAC-02', 5, 'Low', '2026-08-18', 'Completed'),
    (24, 'Anti-Ragging Committee Squad Schedule', 'Finalize hostel inspection schedules for Sept.', 'FAC-03', 6, 'Medium', '2026-09-01', 'Completed'),
    (25, 'Student Council Election Scrutiny', 'Scrutinize nomination forms for department reps.', 'FAC-01', 3, 'Low', '2026-09-08', 'Completed'),
    (26, 'Library Book Indent Semester 5', 'Submit list of required reference textbooks.', 'FAC-02', 5, 'Low', '2026-08-20', 'Completed'),
    (27, 'Faculty Leave Planner Oct 2026', 'Consolidate faculty leave schedules for festival break.', 'FAC-03', 6, 'Low', '2026-10-02', 'Assigned'),
    (28, 'Department Wall Magazine Theme Selection', 'Select theme for tech bulletin board Nov edition.', 'FAC-01', 3, 'Low', '2026-10-30', 'Assigned')
ON CONFLICT (task_id) DO UPDATE
SET status = EXCLUDED.status, deadline = EXCLUDED.deadline;

SELECT setval('tasks_task_id_seq', (SELECT MAX(task_id) FROM tasks));

-- 12. DOCUMENTS (Faculty Fig 8.3: 2 documents for FAC-01)
INSERT INTO documents (document_id, faculty_id, user_id, title, category, file_path, file_size_bytes)
VALUES
    (1, 'FAC-01', 3, 'Course_Plan_CNS_2026.pdf', 'Academic', '/vault/Course_Plan_CNS.pdf', 1048576),
    (2, 'FAC-01', 3, 'Research_Paper_Cloud_IEEE.pdf', 'Research', '/vault/Cloud_Security_IEEE.pdf', 2097152),
    (3, 'FAC-02', 5, 'DBMS_Lab_Manual_2026.pdf', 'Academic', '/vault/DBMS_Manual.pdf', 1572864)
ON CONFLICT (document_id) DO NOTHING;

SELECT setval('documents_document_id_seq', (SELECT MAX(document_id) FROM documents));

-- 13. ANNOUNCEMENTS (HOD Fig 8.2: 3 announcements)
INSERT INTO announcements (announcement_id, title, message, target_audience, published_by, published_at)
VALUES
    (1, 'IA-1 Schedule Released', 'IA-1 tests will start from 20-10-2026. Timetable attached.', 'Sem 5', 2, '2026-10-15 09:30:00+05:30'),
    (2, 'Faculty Meeting - 25 Oct', 'Monthly review meeting in Seminar Hall at 3:00 PM.', 'All Faculty', 2, '2026-10-18 14:00:00+05:30'),
    (3, 'Mentor Allocation Completed', 'Mentors assigned for 5th semester students. Check student portal.', 'Sem 5', 2, '2026-10-14 11:15:00+05:30')
ON CONFLICT (announcement_id) DO UPDATE
SET title = EXCLUDED.title, message = EXCLUDED.message;

SELECT setval('announcements_announcement_id_seq', (SELECT MAX(announcement_id) FROM announcements));

-- 14. NOTIFICATIONS (Faculty Fig 8.3: 5 unread notifications for FAC-01 / user_id 3)
INSERT INTO notifications (notification_id, user_id, event, message, is_read)
VALUES
    (1, 3, 'TASK_ASSIGNED', 'You have been assigned task: Accreditation Criteria 4 Compilation', FALSE),
    (2, 3, 'CONCESSION_REVIEW', 'Medical concession for Shriya Daddikar (CNS) approved by HOD', FALSE),
    (3, 3, 'CONCESSION_REVIEW', 'Medical concession for Rahul Patil (CNS) approved by HOD', FALSE),
    (4, 3, 'MEETING_ALERT', 'Departmental monthly review meeting scheduled for 25 Oct', FALSE),
    (5, 3, 'ANNOUNCEMENT', 'IA-1 Schedule Released by HOD', FALSE),
    (6, 4, 'ANNOUNCEMENT', 'IA-1 Schedule Released by HOD', FALSE)
ON CONFLICT (notification_id) DO NOTHING;

SELECT setval('notifications_notification_id_seq', (SELECT MAX(notification_id) FROM notifications));

-- 15. AUDIT LOG (Sample entries)
INSERT INTO audit_log (user_identifier, action, affected_record, previous_value, new_value)
VALUES
    ('HOD-ISE', 'USER_LOGIN', 'users:2', NULL, '{"status": "SUCCESS"}'),
    ('HOD-ISE', 'ANNOUNCEMENT_PUBLISH', 'announcements:1', NULL, '{"title": "IA-1 Schedule Released"}');
