-- ==============================================================================
-- WorkSphere: University Academic Automation System - PostgreSQL Database Schema
-- 18-Table Full Relational DDL with FR-AUTH-08 Account Lockout Columns
-- ==============================================================================

-- Drop existing tables to ensure clean initialization (reverse dependency order)
DROP TABLE IF EXISTS audit_log CASCADE;
DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS announcements CASCADE;
DROP TABLE IF EXISTS timetable_entries CASCADE;
DROP TABLE IF EXISTS documents CASCADE;
DROP TABLE IF EXISTS task_submissions CASCADE;
DROP TABLE IF EXISTS action_items CASCADE;
DROP TABLE IF EXISTS tasks CASCADE;
DROP TABLE IF EXISTS meetings CASCADE;
DROP TABLE IF EXISTS concession_requests CASCADE;
DROP TABLE IF EXISTS eligibility CASCADE;
DROP TABLE IF EXISTS cie_marks CASCADE;
DROP TABLE IF EXISTS attendance CASCADE;
DROP TABLE IF EXISTS config_parameters CASCADE;
DROP TABLE IF EXISTS subjects CASCADE;
DROP TABLE IF EXISTS students CASCADE;
DROP TABLE IF EXISTS faculty CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- ==============================================================================
-- 1. USERS TABLE (FR-AUTH-01 to FR-AUTH-08)
-- Stores credentials and user profile info for all platform personas.
-- Roles: 'hod', 'faculty', 'student', 'admin'
-- Lockout tracking: failed_attempts, locked_until (FR-AUTH-08)
-- ==============================================================================
CREATE TABLE users (
    user_id SERIAL PRIMARY KEY,
    identifier VARCHAR(50) UNIQUE NOT NULL, -- User ID (e.g., 'HOD-ISE', 'FAC-01', '2SD24IS046')
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('hod', 'faculty', 'student', 'admin')),
    is_active BOOLEAN DEFAULT TRUE,
    failed_attempts INT DEFAULT 0,
    locked_until TIMESTAMPTZ,
    last_activity TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 2. FACULTY PROFILES TABLE
-- Profile metadata for departmental faculty members.
-- ==============================================================================
CREATE TABLE faculty (
    faculty_id VARCHAR(50) PRIMARY KEY,
    user_id INT UNIQUE NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    department VARCHAR(100) DEFAULT 'Information Science and Engineering',
    phone VARCHAR(50),
    dob VARCHAR(50),
    joining_date VARCHAR(50),
    designation VARCHAR(100) DEFAULT 'Assistant Professor',
    additional_roles JSONB DEFAULT '[]'::jsonb,
    qualification VARCHAR(100) DEFAULT 'M.Tech / Ph.D',
    experience_years INT DEFAULT 5,
    headline VARCHAR(255),
    about TEXT,
    location VARCHAR(150) DEFAULT 'Dharwad, Karnataka, India',
    cover_theme VARCHAR(50) DEFAULT 'emerald',
    mentee_capacity INT DEFAULT 15 CHECK (mentee_capacity > 0),
    status VARCHAR(20) DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive'))
);

-- ==============================================================================
-- 3. STUDENT PROFILES TABLE
-- Extended academic profile for enrolled students.
-- ==============================================================================
CREATE TABLE students (
    usn VARCHAR(50) PRIMARY KEY,
    student_id SERIAL UNIQUE,
    roll_number VARCHAR(50),
    user_id INT UNIQUE NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    department VARCHAR(100) DEFAULT 'Information Science and Engineering',
    semester INT NOT NULL CHECK (semester BETWEEN 1 AND 8),
    section CHAR(1) NOT NULL DEFAULT 'A',
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(50),
    parent_phone VARCHAR(50),
    dob VARCHAR(50),
    mentor_id VARCHAR(50) REFERENCES faculty(faculty_id) ON DELETE SET NULL,
    cgpa NUMERIC(4,2) DEFAULT 0.00,
    sgpa NUMERIC(4,2) DEFAULT 0.00,
    status VARCHAR(20) DEFAULT 'Active' CHECK (status IN ('Active', 'Detained', 'Inactive'))
);

-- ==============================================================================
-- 4. SUBJECTS TABLE
-- Departmental subject catalog mapped to assigned instructors.
-- ==============================================================================
CREATE TABLE subjects (
    subject_id SERIAL PRIMARY KEY,
    code VARCHAR(30) NOT NULL,
    name VARCHAR(150) NOT NULL,
    semester INT NOT NULL CHECK (semester BETWEEN 1 AND 8),
    section CHAR(1) NOT NULL DEFAULT 'A',
    assigned_faculty_id VARCHAR(50) REFERENCES faculty(faculty_id) ON DELETE SET NULL,
    course_type VARCHAR(50) DEFAULT 'Core',
    credits INT DEFAULT 4 CHECK (credits >= 0),
    hours_per_week INT DEFAULT 4,
    academic_year VARCHAR(20) DEFAULT '2026-2027',
    program_level VARCHAR(20) DEFAULT 'UG',
    see_duration_hrs NUMERIC(4,1),
    see_max_marks INT,
    faculty_dept VARCHAR(100) DEFAULT 'Information Science & Engineering',
    registered_students_count INT,
    is_audit BOOLEAN DEFAULT FALSE,
    credits_display VARCHAR(30),
    UNIQUE(code, semester, section, course_type, academic_year)
);

-- ==============================================================================
-- 5. SYSTEM CONFIGURATION TABLE
-- Global academic parameters (e.g., minimum attendance %, minimum CIE).
-- ==============================================================================
CREATE TABLE config_parameters (
    config_key VARCHAR(50) PRIMARY KEY,
    config_value VARCHAR(100) NOT NULL,
    description TEXT
);

-- ==============================================================================
-- 6. ATTENDANCE TABLE
-- Aggregate attendance counters per student per enrolled subject.
-- ==============================================================================
CREATE TABLE attendance (
    attendance_id SERIAL PRIMARY KEY,
    usn VARCHAR(50) NOT NULL REFERENCES students(usn) ON DELETE CASCADE,
    subject_id INT NOT NULL REFERENCES subjects(subject_id) ON DELETE CASCADE,
    classes_held INT DEFAULT 0 CHECK (classes_held >= 0),
    classes_attended INT DEFAULT 0 CHECK (classes_attended >= 0),
    concession_added INT DEFAULT 0 CHECK (concession_added >= 0),
    CONSTRAINT chk_attendance_count CHECK (classes_attended + concession_added <= classes_held),
    UNIQUE(usn, subject_id)
);

-- ==============================================================================
-- 7. CIE MARKS TABLE
-- Internal assessment scores (IA1, IA2, IA3, CTA) and calculated CIE (0-50).
-- ==============================================================================
CREATE TABLE cie_marks (
    mark_id SERIAL PRIMARY KEY,
    usn VARCHAR(50) NOT NULL REFERENCES students(usn) ON DELETE CASCADE,
    subject_id INT NOT NULL REFERENCES subjects(subject_id) ON DELETE CASCADE,
    ia1 NUMERIC(5, 2) DEFAULT 0 CHECK (ia1 BETWEEN 0 AND 20),
    ia2 NUMERIC(5, 2) DEFAULT 0 CHECK (ia2 BETWEEN 0 AND 20),
    ia3 NUMERIC(5, 2) DEFAULT 0 CHECK (ia3 BETWEEN 0 AND 20),
    cta NUMERIC(5, 2) DEFAULT 0 CHECK (cta BETWEEN 0 AND 10),
    calculated_cie NUMERIC(5, 2) DEFAULT 0 CHECK (calculated_cie BETWEEN 0 AND 50),
    UNIQUE(usn, subject_id)
);

-- ==============================================================================
-- 8. ELIGIBILITY REGISTER TABLE
-- Real-time semester academic standing per student per subject.
-- ==============================================================================
CREATE TABLE eligibility (
    eligibility_id SERIAL PRIMARY KEY,
    usn VARCHAR(50) NOT NULL REFERENCES students(usn) ON DELETE CASCADE,
    subject_id INT NOT NULL REFERENCES subjects(subject_id) ON DELETE CASCADE,
    attendance_percentage NUMERIC(5, 2) NOT NULL DEFAULT 0,
    cie_marks NUMERIC(5, 2) NOT NULL DEFAULT 0,
    status VARCHAR(30) NOT NULL CHECK (
        status IN ('Eligible', 'Detained (CIE)', 'Detained (Attendance)', 'Detained (Both)')
    ),
    last_evaluated TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(usn, subject_id)
);

-- ==============================================================================
-- 9. MEDICAL CONCESSIONS TABLE
-- Student medical leave requests with certificate PDF and approval state.
-- ==============================================================================
CREATE TABLE concession_requests (
    request_id SERIAL PRIMARY KEY,
    usn VARCHAR(50) NOT NULL REFERENCES students(usn) ON DELETE CASCADE,
    subject_id INT NOT NULL REFERENCES subjects(subject_id) ON DELETE CASCADE,
    from_date DATE NOT NULL,
    to_date DATE NOT NULL,
    reason TEXT NOT NULL,
    certificate_path VARCHAR(255) NOT NULL,
    status VARCHAR(25) DEFAULT 'Pending' CHECK (
        status IN ('Pending', 'Approved', 'Rejected', 'Attendance Updated')
    ),
    decision_reason TEXT,
    classes_to_add INT DEFAULT 0 CHECK (classes_to_add >= 0),
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_concession_dates CHECK (to_date >= from_date)
);

-- ==============================================================================
-- 10. MEETINGS (MoM) TABLE
-- Official departmental meeting minutes and agendas.
-- ==============================================================================
CREATE TABLE meetings (
    meeting_id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    meeting_date DATE NOT NULL,
    start_time VARCHAR(20) DEFAULT '15:00',
    end_time VARCHAR(20) DEFAULT '16:30',
    venue VARCHAR(100) NOT NULL DEFAULT 'HOD-ISE OFFICE',
    meeting_called_by VARCHAR(150) DEFAULT 'Dr. J.D. Pujari, HOD-ISE',
    invitees TEXT DEFAULT 'All Teaching Faculty Members, Dept. of Information Science & Engineering',
    attendees TEXT,
    agenda TEXT,
    deliberations JSONB DEFAULT '[]'::jsonb,
    members_present JSONB DEFAULT '[]'::jsonb,
    minutes TEXT,
    decisions TEXT,
    status VARCHAR(50) DEFAULT 'Scheduled',
    created_by INT REFERENCES users(user_id),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 11. DEPARTMENTAL TASKS TABLE
-- Tasks delegated by HOD to faculty members across 6 workflow states.
-- ==============================================================================
CREATE TABLE tasks (
    task_id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    assigned_faculty_id VARCHAR(50) REFERENCES faculty(faculty_id),
    assigned_to INT REFERENCES users(user_id),
    priority VARCHAR(10) NOT NULL CHECK (priority IN ('High', 'Medium', 'Low')),
    deadline DATE NOT NULL,
    status VARCHAR(25) DEFAULT 'Assigned' CHECK (
        status IN ('Assigned', 'In Progress', 'Submitted', 'Under Review', 'Correction Required', 'Approved', 'Completed')
    ),
    action_item_id INT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 12. MoM ACTION ITEMS TABLE
-- Granular actionable items extracted from meetings.
-- ==============================================================================
CREATE TABLE action_items (
    action_item_id SERIAL PRIMARY KEY,
    meeting_id INT NOT NULL REFERENCES meetings(meeting_id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    responsible_faculty_id VARCHAR(50) REFERENCES faculty(faculty_id),
    deadline DATE NOT NULL,
    converted_to_task BOOLEAN DEFAULT FALSE,
    linked_task_id INT REFERENCES tasks(task_id)
);

-- ==============================================================================
-- 13. TASK SUBMISSIONS TABLE
-- Submission records and reviewer remarks for assigned tasks.
-- ==============================================================================
CREATE TABLE task_submissions (
    submission_id SERIAL PRIMARY KEY,
    task_id INT NOT NULL REFERENCES tasks(task_id) ON DELETE CASCADE,
    remarks TEXT,
    attachment_path VARCHAR(255),
    reviewer_comment TEXT,
    decision VARCHAR(25) CHECK (decision IN ('Approved', 'Correction Required')),
    submitted_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 14. FACULTY PRIVATE DOCUMENTS TABLE
-- Private document vault for faculty members (supports all file types, no size limit).
-- ==============================================================================
CREATE TABLE documents (
    document_id SERIAL PRIMARY KEY,
    faculty_id VARCHAR(50) REFERENCES faculty(faculty_id) ON DELETE CASCADE,
    user_id INT REFERENCES users(user_id) ON DELETE CASCADE,
    title VARCHAR(150) NOT NULL,
    category VARCHAR(50) NOT NULL,
    file_path VARCHAR(255) NOT NULL,
    file_size_bytes BIGINT NOT NULL,
    upload_date TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 15. TIMETABLE ENTRIES TABLE
-- Weekly class schedule slots with automated conflict detection.
-- ==============================================================================
CREATE TABLE timetable_entries (
    entry_id SERIAL PRIMARY KEY,
    semester INT NOT NULL,
    section CHAR(1) NOT NULL,
    day_of_week VARCHAR(15) NOT NULL CHECK (day_of_week IN ('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday')),
    time_slot VARCHAR(30) NOT NULL,
    subject_id INT NOT NULL REFERENCES subjects(subject_id),
    faculty_id VARCHAR(50) REFERENCES faculty(faculty_id),
    faculty_name VARCHAR(150),
    assistant_faculty_id VARCHAR(50) REFERENCES faculty(faculty_id),
    assistant_name VARCHAR(150),
    batch VARCHAR(20) DEFAULT 'All',
    start_time VARCHAR(20),
    end_time VARCHAR(20),
    room_number VARCHAR(50),
    academic_year VARCHAR(30) DEFAULT '2026-2027',
    is_published BOOLEAN DEFAULT false
);

-- ==============================================================================
-- 16. ANNOUNCEMENTS TABLE
-- Departmental notices broadcast by HOD.
-- ==============================================================================
CREATE TABLE announcements (
    announcement_id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    target_audience VARCHAR(50) NOT NULL,
    status VARCHAR(50) DEFAULT 'Active',
    published_by INT REFERENCES users(user_id),
    published_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 17. NOTIFICATIONS TABLE
-- Real-time alerts for system events dispatched to target users.
-- ==============================================================================
CREATE TABLE notifications (
    notification_id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    event VARCHAR(50) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 18. IMMUTABLE AUDIT TRAIL TABLE
-- Append-only log recording critical administrative operations.
-- ==============================================================================
CREATE TABLE audit_log (
    audit_id SERIAL PRIMARY KEY,
    user_identifier VARCHAR(50) NOT NULL,
    action VARCHAR(50) NOT NULL,
    affected_record VARCHAR(100) NOT NULL,
    previous_value JSONB,
    new_value JSONB,
    timestamp TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- INDEXES FOR PERFORMANCE OPTIMIZATION
-- ==============================================================================
CREATE INDEX idx_users_identifier ON users(identifier);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_students_mentor ON students(mentor_id);
CREATE INDEX idx_attendance_usn_sub ON attendance(usn, subject_id);
CREATE INDEX idx_cie_usn_sub ON cie_marks(usn, subject_id);
CREATE INDEX idx_eligibility_usn_sub ON eligibility(usn, subject_id);
CREATE INDEX idx_eligibility_status ON eligibility(status);
CREATE INDEX idx_concessions_status ON concession_requests(status);
CREATE INDEX idx_tasks_faculty ON tasks(assigned_faculty_id);
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_notifications_user_unread ON notifications(user_id, is_read);
CREATE INDEX idx_announcements_published ON announcements(published_at DESC);



-- ==============================================================================
-- 19. DEPARTMENTS TABLE (Admin Module)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS departments (
    department_id SERIAL PRIMARY KEY,
    code VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(150) NOT NULL,
    status VARCHAR(20) DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive')),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 20. BULK IMPORT HISTORY TABLE (Admin Module)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS import_history (
    import_id SERIAL PRIMARY KEY,
    import_type VARCHAR(50) NOT NULL,
    filename VARCHAR(255) NOT NULL,
    total_rows INT DEFAULT 0,
    success_count INT DEFAULT 0,
    failure_count INT DEFAULT 0,
    status VARCHAR(30) DEFAULT 'Completed',
    errors JSONB,
    imported_by INT REFERENCES users(user_id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 21. SUBJECT ALLOCATIONS TABLE (HOD Module)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS subject_allocations (
    allocation_id SERIAL PRIMARY KEY,
    subject_id INT NOT NULL REFERENCES subjects(subject_id) ON DELETE CASCADE,
    faculty_id VARCHAR(50) NOT NULL REFERENCES faculty(faculty_id) ON DELETE CASCADE,
    assistant_faculty_id VARCHAR(50) REFERENCES faculty(faculty_id) ON DELETE SET NULL,
    role VARCHAR(50) DEFAULT 'Course Incharge',
    faculty_name VARCHAR(150),
    faculty_dept VARCHAR(100),
    academic_year VARCHAR(20) DEFAULT '2026-2027',
    semester INT NOT NULL CHECK (semester BETWEEN 1 AND 8),
    section CHAR(1) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(subject_id, faculty_id, academic_year, semester, section)
);

-- ==============================================================================
-- 22. MENTORING RECORDS TABLE (Member 2 - Phase 2)
-- Historical log of mentoring interactions, remarks, and action points.
-- ==============================================================================
CREATE TABLE IF NOT EXISTS mentoring_records (
    id SERIAL PRIMARY KEY,
    mentor_faculty_id VARCHAR(50) NOT NULL REFERENCES faculty(faculty_id) ON DELETE CASCADE,
    student_usn VARCHAR(50) NOT NULL REFERENCES students(usn) ON DELETE CASCADE,
    remarks TEXT,
    details TEXT,
    action_points TEXT,
    meeting_date DATE NOT NULL DEFAULT CURRENT_DATE,
    student_sign VARCHAR(50) DEFAULT 'Pending',
    student_sign_date DATE,
    mentor_sign VARCHAR(100) DEFAULT 'Signed',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_mentoring_faculty ON mentoring_records(mentor_faculty_id);
CREATE INDEX IF NOT EXISTS idx_mentoring_student ON mentoring_records(student_usn);
CREATE INDEX IF NOT EXISTS idx_mentoring_meeting_date ON mentoring_records(meeting_date);

-- Graduated Students Archive (Annual Progression & Alumni Management)
CREATE TABLE IF NOT EXISTS graduated_students (
    id SERIAL PRIMARY KEY,
    usn VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(150),
    phone VARCHAR(50),
    dob VARCHAR(50),
    department VARCHAR(100) DEFAULT 'Information Science & Engineering',
    graduation_year INT NOT NULL,
    academic_year VARCHAR(50) DEFAULT '2026-2027',
    section VARCHAR(10) DEFAULT 'A',
    final_cgpa NUMERIC(4,2) DEFAULT 8.25,
    overall_attendance NUMERIC(5,2) DEFAULT 85.0,
    mentor_id VARCHAR(50),
    mentor_name VARCHAR(150),
    graduated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_graduated_year ON graduated_students(graduation_year);
CREATE INDEX IF NOT EXISTS idx_graduated_usn ON graduated_students(usn);

-- ============================================================================
-- DEPARTMENT BUDGET & EXPENDITURE TABLES (HOD FINANCIAL GOVERNANCE)
-- ============================================================================
CREATE TABLE IF NOT EXISTS department_budget_heads (
    id SERIAL PRIMARY KEY,
    department VARCHAR(100) DEFAULT 'Information Science & Engineering',
    academic_year VARCHAR(20) DEFAULT '2026-2027',
    category VARCHAR(100) NOT NULL,
    allocated_amount NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_dept_year_cat UNIQUE (department, academic_year, category)
);

CREATE TABLE IF NOT EXISTS department_budget_expenses (
    id SERIAL PRIMARY KEY,
    department VARCHAR(100) DEFAULT 'Information Science & Engineering',
    academic_year VARCHAR(20) DEFAULT '2026-2027',
    expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
    category VARCHAR(100) NOT NULL,
    title VARCHAR(255) NOT NULL,
    vendor VARCHAR(255),
    invoice_no VARCHAR(100),
    requested_by VARCHAR(150),
    amount NUMERIC(12,2) NOT NULL,
    status VARCHAR(50) DEFAULT 'Approved',
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_budget_heads_dept ON department_budget_heads(department, academic_year);
CREATE INDEX IF NOT EXISTS idx_budget_exp_dept ON department_budget_expenses(department, academic_year);

-- ============================================================================
-- TRAINING AND PLACEMENT TABLES (INCHARGE: PROF. TANWEER AHMED & HOD MIRROR)
-- ============================================================================
CREATE TABLE IF NOT EXISTS placement_overview (
    year VARCHAR(20) PRIMARY KEY,
    companies_visited INT NOT NULL,
    offers_count INT NOT NULL,
    avg_package NUMERIC(6, 2) NOT NULL,
    highest_package NUMERIC(6, 2) NOT NULL,
    students_placed INT NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS placement_dept_offers (
    year VARCHAR(20) PRIMARY KEY,
    chemical INT DEFAULT 0,
    civil INT DEFAULT 0,
    me INT DEFAULT 0,
    eee INT DEFAULT 0,
    ise INT DEFAULT 0,
    cse INT DEFAULT 0,
    ece INT DEFAULT 0,
    aiml INT DEFAULT 0,
    mtech INT DEFAULT 0,
    mba INT DEFAULT 0,
    total INT DEFAULT 0,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS placement_dept_placed (
    year VARCHAR(20) PRIMARY KEY,
    chem INT DEFAULT 0,
    civil INT DEFAULT 0,
    me INT DEFAULT 0,
    eee INT DEFAULT 0,
    ise INT DEFAULT 0,
    cse INT DEFAULT 0,
    ece INT DEFAULT 0,
    aiml INT DEFAULT 0,
    mtech INT DEFAULT 0,
    mba INT DEFAULT 0,
    total INT DEFAULT 0,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 23. DEPARTMENT MEMORANDUM OF UNDERSTANDING (MoU) TABLE
-- Manages institutional industry collaborations, scopes, coordinators & agreements
-- ==============================================================================
CREATE TABLE IF NOT EXISTS department_mous (
    mou_id SERIAL PRIMARY KEY,
    mou_number VARCHAR(50) UNIQUE NOT NULL,
    title VARCHAR(200) NOT NULL,
    partner_organization VARCHAR(200) NOT NULL,
    partner_contact_person VARCHAR(100),
    partner_position VARCHAR(50),
    partner_email VARCHAR(100),
    partner_phone VARCHAR(50),
    partner_address TEXT,
    gstin VARCHAR(50),
    department VARCHAR(100) DEFAULT 'Information Science & Engineering',
    college VARCHAR(150) DEFAULT 'SDM College of Engineering & Technology, Dharwad',
    hod_name VARCHAR(100) DEFAULT 'Dr. J. D. Pujari',
    coordinator_id VARCHAR(50) REFERENCES faculty(faculty_id) ON DELETE SET NULL,
    coordinator_name VARCHAR(100) DEFAULT 'Dr. Rajashekarappa',
    coordinator_phone VARCHAR(50) DEFAULT '9008291634',
    coordinator_email VARCHAR(100) DEFAULT 'rajashekarmb@gmail.com',
    signatory_college VARCHAR(100) DEFAULT 'Dr. Ramesh L. Chakrasali',
    signatory_college_role VARCHAR(50) DEFAULT 'Principal',
    signatory_partner VARCHAR(100) DEFAULT 'Sunil T Shambhatnavar',
    signatory_partner_role VARCHAR(50) DEFAULT 'CEO',
    witness_college VARCHAR(100) DEFAULT 'Prof. V. K. Parvati',
    witness_partner VARCHAR(100) DEFAULT 'Srinath D.S.',
    effective_date DATE NOT NULL,
    validity_years INT DEFAULT 2,
    expiry_date DATE NOT NULL,
    status VARCHAR(50) DEFAULT 'Active',
    financial_terms VARCHAR(200) DEFAULT 'Non-commercial academic collaboration (No financial offerings)',
    scope_of_work TEXT[],
    document_file_name VARCHAR(150) DEFAULT 'SDMCET_ISE_MoU_Advanced_Electronic_Systems.pdf',
    document_url VARCHAR(255) DEFAULT '/uploads/mous/SDMCET_ISE_MoU_Advanced_Electronic_Systems.pdf',
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- STUDENT MENTORSHIP DOSSIER (Matches Physical Form Image 1)
-- ============================================================================
CREATE TABLE IF NOT EXISTS student_mentorship_details (
    usn VARCHAR(50) PRIMARY KEY REFERENCES students(usn) ON DELETE CASCADE,
    full_name VARCHAR(150),
    id_photo_url TEXT,
    contact_numbers VARCHAR(100),
    email_ids VARCHAR(255),
    emergency_contacts VARCHAR(255),
    aadhar_number VARCHAR(50),
    pan_number VARCHAR(50),
    permanent_address TEXT,
    father_name VARCHAR(150),
    father_occupation VARCHAR(100),
    father_contact VARCHAR(50),
    father_email VARCHAR(100),
    mother_name VARCHAR(150),
    mother_occupation VARCHAR(100),
    mother_contact VARCHAR(50),
    mother_email VARCHAR(100),
    sgpa_sem1 NUMERIC(4,2),
    sgpa_sem2 NUMERIC(4,2),
    sgpa_sem3 NUMERIC(4,2),
    sgpa_sem4 NUMERIC(4,2),
    sgpa_sem5 NUMERIC(4,2),
    sgpa_sem6 NUMERIC(4,2),
    sgpa_sem7 NUMERIC(4,2),
    sgpa_sem8 NUMERIC(4,2),
    dob VARCHAR(50),
    doctor_info VARCHAR(255),
    blood_group VARCHAR(20),
    bank_acc_no VARCHAR(50),
    ifsc_code VARCHAR(50),
    mother_tongue VARCHAR(50),
    prev_qualification_details TEXT,
    achievements TEXT,
    my_strengths TEXT,
    my_weaknesses TEXT,
    critical_health_issues TEXT,
    future_plans TEXT,
    interests_hobbies TEXT,
    student_signature VARCHAR(100),
    student_signature_date DATE,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- MENTOR-TO-PARENT MESSAGES TABLE
-- ==============================================================================
CREATE TABLE IF NOT EXISTS parent_messages (
    message_id SERIAL PRIMARY KEY,
    usn VARCHAR(20) NOT NULL REFERENCES students(usn) ON DELETE CASCADE,
    mentor_id VARCHAR(50) NOT NULL REFERENCES faculty(faculty_id) ON DELETE CASCADE,
    recipient_type VARCHAR(20) DEFAULT 'Both' CHECK (recipient_type IN ('Father', 'Mother', 'Both')),
    parent_name VARCHAR(150),
    parent_email VARCHAR(255),
    parent_phone VARCHAR(50),
    subject VARCHAR(255) NOT NULL,
    message_body TEXT NOT NULL,
    channel VARCHAR(50) DEFAULT 'Parent Portal',
    delivery_status VARCHAR(50) DEFAULT 'Delivered',
    is_read BOOLEAN DEFAULT false,
    read_at TIMESTAMPTZ,
    parent_reply TEXT,
    replied_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);-- ==============================================================================
-- FACULTY LINKEDIN-STYLE CAREER TIMELINE, EDUCATION & SKILLS
-- ==============================================================================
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

-- ==============================================================================
-- GRADUATED STUDENTS & ALUMNI ARCHIVE (UG / M.Tech / MBA)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS graduated_students (
    id SERIAL PRIMARY KEY,
    sl_no INT,
    usn VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(150),
    phone VARCHAR(50),
    dob VARCHAR(50),
    department VARCHAR(180) DEFAULT 'Information Science & Engineering',
    branch VARCHAR(180),
    program_level VARCHAR(20) DEFAULT 'UG',
    graduation_year INT NOT NULL,
    academic_year VARCHAR(50) DEFAULT '2025-2026',
    section VARCHAR(10) DEFAULT 'A',
    final_cgpa NUMERIC(4,2) DEFAULT 8.25,
    overall_attendance NUMERIC(5,2) DEFAULT 85.0,
    mentor_id VARCHAR(50),
    mentor_name VARCHAR(150),
    graduated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_graduated_year ON graduated_students(graduation_year);
CREATE INDEX IF NOT EXISTS idx_graduated_prog_branch ON graduated_students(program_level, branch);

-- ==============================================================================
-- FACULTY GOOGLE SCHOLAR PROFILE & PUBLICATIONS / CITATIONS TABLE
-- ==============================================================================
ALTER TABLE faculty ADD COLUMN IF NOT EXISTS scholar_user_id VARCHAR(64);
ALTER TABLE faculty ADD COLUMN IF NOT EXISTS scholar_url TEXT;
ALTER TABLE faculty ADD COLUMN IF NOT EXISTS orcid_id VARCHAR(64);
ALTER TABLE faculty ADD COLUMN IF NOT EXISTS ad_scientific_url TEXT;
ALTER TABLE faculty ADD COLUMN IF NOT EXISTS auto_sync_scholar BOOLEAN DEFAULT FALSE;
ALTER TABLE faculty ADD COLUMN IF NOT EXISTS last_scholar_sync TIMESTAMPTZ;
ALTER TABLE faculty ADD COLUMN IF NOT EXISTS citations_all INT DEFAULT 0;
ALTER TABLE faculty ADD COLUMN IF NOT EXISTS h_index INT DEFAULT 0;
ALTER TABLE faculty ADD COLUMN IF NOT EXISTS i10_index INT DEFAULT 0;

CREATE TABLE IF NOT EXISTS faculty_publications (
    pub_id SERIAL PRIMARY KEY,
    faculty_id VARCHAR(50) NOT NULL REFERENCES faculty(faculty_id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    authors TEXT,
    venue VARCHAR(350),
    pub_type VARCHAR(40) DEFAULT 'Article',
    cited_by INT DEFAULT 0,
    year INT,
    article_url TEXT,
    scholar_citation_url TEXT,
    doi VARCHAR(150),
    source VARCHAR(50) DEFAULT 'Google Scholar',
    external_id VARCHAR(200),
    display_order INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (faculty_id, title)
);
CREATE INDEX IF NOT EXISTS idx_faculty_pub_fac ON faculty_publications(faculty_id);
CREATE INDEX IF NOT EXISTS idx_faculty_pub_year ON faculty_publications(year DESC);


