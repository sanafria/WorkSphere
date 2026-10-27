# WorkSphere: Comprehensive Master Implementation Plan
**A Digital Platform for Departmental Workflow Management**  
*Department of Information Science and Engineering*  
*SDM College of Engineering and Technology, Dharwad 580002*  
*Project Category: Minor Project I (5th Semester B.E., Academic Year 2026–27)*  
*Compliance: IEEE Std 830-1993 SRS & Software Architecture/Design Specification (Version 1.0)*

---

## 1. System Scope & Complete Module Inventory

According to the approved SRS (Section 3.2) and Design Document (Sections 3, 5, 6, and 7), WorkSphere consists of **12 functional modules**, **18 dedicated UI screens**, **18 relational database entities**, and **4 core state engines**.

### Complete Requirement Mapping (FR Traceability)

| Module | SRS Requirement Range | Priority | Description & Core Logic |
| :--- | :--- | :--- | :--- |
| **1. Authentication & RBAC** | `FR-AUTH-01` to `FR-AUTH-09` | High / Med | User ID/password authentication; 3 distinct personas (`hod`, `faculty`, `student`); session timeout after 30 mins; 15-min account lockout after 5 consecutive failed attempts; self password change. |
| **2. Student & Faculty Data** | `FR-DATA-01` to `FR-DATA-10` | High / Med | Individual CRUD; batch bulk onboarding (`.xlsx`, `.xls`, `.csv`); validation engine (duplicate USN, mandatory fields); preview table with validation badges before all-or-nothing transactional commit. |
| **3. Academic Management** | `FR-ACAD-01` to `FR-ACAD-12` | High / Med | Semester/section subject assignment; attendance entry (classes held & attended); marks entry ($IA_1, IA_2, IA_3, CTA$); automatic CIE & attendance % computation; 4-state eligibility classification; detention register. |
| **4. Medical Concession** | `FR-MED-01` to `FR-MED-11` | High / Med | Student leave application with PDF medical certificate ($\le$ 10 MB); overlap prevention; HOD approve/reject with mandatory reason; faculty attendance incrementation; instant eligibility re-evaluation. |
| **5. Mentor Allocation** | `FR-MEN-01` to `FR-MEN-06` | High | Capacity-constrained auto-allocation algorithm; manual drag-and-drop / reassignment with overflow warnings; faculty mentee progress tracker; student assigned mentor card. |
| **6. Timetable Management** | `FR-TTB-01` to `FR-TTB-08` | Med / Low | Timetable grid builder; automated conflict/clash detection (same faculty in two rooms, same section in two classes); cross-branch elective support; student/faculty view & export. |
| **7. Departmental Tasks** | `FR-TSK-01` to `FR-TSK-11` | High / Med | Strict 6-state task machine; progress updates; submission with remarks & attachments ($\le$ 10 MB); HOD review & approval; mandatory correction comments; overdue deadline flags. |
| **8. MoM & Action Items** | `FR-MOM-01` to `FR-MOM-08` | High / Med | Department meeting recorder (attendees, agenda, minutes, decisions); action items table; one-click action-item-to-task conversion with link preservation. |
| **9. Faculty My Documents** | `FR-DOC-01` to `FR-DOC-07` | High / Med | Private, encrypted PDF vault for each faculty member; category tagging (Academic, Research, Administrative, Certificates); strict privacy guard (no cross-faculty access). |
| **10. Announcements & Alerts** | `FR-NOT-01` to `FR-NOT-06` | High / Med | Broadcast announcements with audience scoping (`All`, `Faculty`, `Sem 5`, `Section A`); automated event notifications for 7 trigger events; unread badges & mark-as-read. |
| **11. Role Dashboards** | `FR-DSH-01` to `FR-DSH-03` | Medium | HOD Overview (Fig 8.2), Faculty Portal (Fig 8.3), and Student Portal (Fig 8.4) with role-restricted navigation sidebars. |
| **12. Reports & Audit Trail** | `FR-REP-01`..`05`, `FR-AUD-01`..`04` | High / Med | Filterable report generator (Excel/CSV and PDF formats); append-only immutable audit trail capturing actor, action, previous value, new value, and timestamp. |

---

## 2. 3-Person Team Work Allocation Matrix

This distribution divides the 12 modules into three independent vertical slices:

```
┌───────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                   WORK ALLOCATION ARCHITECTURE                                    │
├───────────────────────────────┬───────────────────────────────────┬───────────────────────────────┤
│ PERSON 1: Sana Mulla          │ PERSON 2: Shriya S Daddikar       │ PERSON 3: Shrushti Ilkal      │
│ (USN: 2SD24IS041)             │ (USN: 2SD24IS046)                 │ (USN: 2SD24IS047)             │
│ ROLE: Core Architect & Auth   │ ROLE: Academics & Concessions     │ ROLE: Workflows & Governance  │
├───────────────────────────────┼───────────────────────────────────┼───────────────────────────────┤
│ • Auth & RBAC Engine (JWT)    │ • Academic Data & Subject Mapping │ • Task Lifecycle State Machine│
│ • Bulk CSV/XLSX Engine        │ • CIE & Eligibility Engine        │ • MoM & Action Item Converter │
│ • User & Profile Management   │ • Medical Concession Pipeline     │ • Faculty Private Document Hub│
│ • Timetable Clash Checker     │ • Mentor Allocation Engine        │ • PDF & Excel Report Engine   │
│ • Login & HOD Dashboard       │ • Student Dashboard & Forms       │ • Immutable Audit Trail System│
└───────────────────────────────┴───────────────────────────────────┴───────────────────────────────┘
```

### Line-by-Line Task Breakdown for Each Member

```
┌────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ PERSON 1: Sana Mulla (2SD24IS041)                                                                  │
├──────────────────────┬─────────────────────────────────────────────────────────────────────────────┤
│ Frontend Screens     │ 1. Fig 8.1: Login Page (client/login.html)                                  │
│                      │ 2. Fig 8.2: HOD / Admin Dashboard (client/admin/dashboard.html)             │
│                      │ 3. Fig 8.5: Student & Faculty Management / Bulk Import (students.html)     │
│                      │ 4. Fig 8.12: Timetable Management & Clash Detection Grid (timetable.html)   │
├──────────────────────┼─────────────────────────────────────────────────────────────────────────────┤
│ Backend Services     │ • auth.controller.js / auth.service.js (Login, Lockout, Token, RBAC)       │
│                      │ • student.service.js (CSV/Excel parsing, validation, batch preview/commit)  │
│                      │ • timetable.service.js (Slot matrix & clash validation logic)               │
│                      │ • announcement.service.js (Targeted broadcasting)                           │
├──────────────────────┼─────────────────────────────────────────────────────────────────────────────┤
│ Database Tables      │ users, faculty, students, config_parameters, timetable_entries, announcements│
└──────────────────────┴─────────────────────────────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ PERSON 2: Shriya S Daddikar (2SD24IS046)                                                           │
├──────────────────────┬─────────────────────────────────────────────────────────────────────────────┤
│ Frontend Screens     │ 1. Fig 8.4: Student Dashboard (client/student/dashboard.html)               │
│                      │ 2. Fig 8.6: Subject Assignment & Configuration (subject-config.html)        │
│                      │ 3. Fig 8.7: Attendance & CIE Entry Screen (marks-entry.html)                │
│                      │ 4. Fig 8.8: Eligibility & Detention List Screen (eligibility.html)          │
│                      │ 5. Fig 8.9: Student Medical Concession Submission (concession-apply.html)   │
│                      │ 6. Fig 8.10: Medical Concession Review Screen (concession-review.html)      │
│                      │ 7. Fig 8.11: Mentor Allocation Screen (mentor-allocation.html)              │
├──────────────────────┼─────────────────────────────────────────────────────────────────────────────┤
│ Backend Services     │ • cieEngine.js (Mathematical evaluation of IA-1/2/3, CTA, and final CIE)   │
│                      │ • attendance.service.js (Held/Attended calculations & percentage formulas)  │
│                      │ • concession.service.js (Multer PDF upload, HOD review, attendance update)  │
│                      │ • mentor.service.js (Capacity check & automated distribution)               │
├──────────────────────┼─────────────────────────────────────────────────────────────────────────────┤
│ Database Tables      │ subjects, attendance, cie_marks, eligibility, concession_requests           │
└──────────────────────┴─────────────────────────────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ PERSON 3: Shrushti Ilkal (2SD24IS047)                                                              │
├──────────────────────┬─────────────────────────────────────────────────────────────────────────────┤
│ Frontend Screens     │ 1. Fig 8.3: Faculty Dashboard (client/faculty/dashboard.html)              │
│                      │ 2. Fig 8.13: Task List, Task Detail & Review (tasks.html)                   │
│                      │ 3. Fig 8.14: Minutes of Meeting (MoM) & Conversion (mom.html)               │
│                      │ 4. Fig 8.15: Faculty My Documents (documents.html)                          │
│                      │ 5. Fig 8.16: Announcements & Notifications Center (notifications.html)      │
│                      │ 6. Fig 8.17: Reports Generation & Export Center (reports.html)              │
│                      │ 7. Fig 8.18: Audit Trail Log Viewer (audit-trail.html)                      │
├──────────────────────┼─────────────────────────────────────────────────────────────────────────────┤
│ Backend Services     │ • task.service.js (6-state task workflow, submissions, reviewer comments)   │
│                      │ • meeting.service.js (MoM creation, action-item-to-task conversion)         │
│                      │ • document.service.js (Faculty private PDF storage, categorizing, deletion) │
│                      │ • report.service.js (ExcelJS & PDFKit report generator)                     │
│                      │ • auditLogger.js (Middleware for immutable transaction auditing)            │
│                      │ • notification.service.js (Real-time trigger generation for the 7 events)   │
├──────────────────────┼─────────────────────────────────────────────────────────────────────────────┤
│ Database Tables      │ tasks, task_submissions, meetings, action_items, documents, audit_log, notifs│
└──────────────────────┴─────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. The 18 UI Screens Inventory (Section 7 Design Alignment)

| Screen # | Screen Name | Intended User Class | Primary Functional Deliverables |
| :---: | :--- | :--- | :--- |
| **01** | `Login` (Fig 8.1) | All Personas | User ID / Password authentication, failed attempt lockout, role-based redirection. |
| **02** | `HOD / Admin Dashboard` (Fig 8.2) | HOD | 4 KPI cards (Pending Concessions, Active Tasks, Overdue, Detained), progress bars, pending concession quick review. |
| **03** | `Faculty Dashboard` (Fig 8.3) | Faculty | Assigned tasks, mentees count, approved concessions awaiting attendance update, document vault list. |
| **04** | `Student Dashboard` (Fig 8.4) | Student | Attendance %, CIE average (e.g. 38/50), eligibility badge, assigned mentor card, subject breakdown. |
| **05** | `Student & Faculty Management` (Fig 8.5) | HOD | Bulk onboarding (.xlsx/.csv), valid/invalid row preview, single record manual entry modal. |
| **06** | `Subject Assignment & Config` (Fig 8.6) | HOD | Assign subject to faculty; configure minimum attendance threshold (75%), minimum CIE (20), mentee capacity. |
| **07** | `Attendance & CIE Entry` (Fig 8.7) | Faculty | Select semester/section/subject; bulk grid entry of classes held/attended and IA1, IA2, IA3, CTA marks. |
| **08** | `Eligibility & Detention List` (Fig 8.8) | HOD, Faculty, Student (own) | Filterable status table: `Eligible`, `Detained (CIE)`, `Detained (Attendance)`, `Detained (Both)`. |
| **09** | `Medical Concession Request` (Fig 8.9) | Student | Select subject, dates of absence, reason, upload medical certificate PDF ($\le$ 10 MB); view tracking status. |
| **10** | `Medical Concession Review` (Fig 8.10) | HOD, Faculty | HOD approves/rejects with mandatory reason; Faculty sees approved requests to click "Update Attendance". |
| **11** | `Mentor Allocation` (Fig 8.11) | HOD | Auto-allocate students to faculty respecting capacity; manual reassign with capacity warning. |
| **12** | `Timetable Management & View` (Fig 8.12)| HOD, Faculty, Student | Slot grid, clash validation on submission, cross-branch elective support, student schedule view. |
| **13** | `Task List, Detail & Review` (Fig 8.13) | HOD, Faculty | Kanban / status list, submission drawer with file download, reviewer remarks, "Approve" or "Request Correction". |
| **14** | `Minutes of Meeting (MoM)` (Fig 8.14) | HOD, Authorized Users | Meeting details recorder with inline action items and one-click "Convert to Task" buttons. |
| **15** | `My Documents` (Fig 8.15) | Faculty | Private PDF vault: upload PDF ($\le$ 10 MB), categorize (Academic, Research, Admin), search, download, delete. |
| **16** | `Announcements & Notifications` (Fig 8.16)| All Personas | HOD publish center; user notification dropdown with unread badge and timestamp. |
| **17** | `Reports Generator` (Fig 8.17) | HOD, Faculty | Filter by semester, section, subject, faculty; download consolidated Excel or official PDF. |
| **18** | `Audit Trail View` (Fig 8.18) | HOD | Immutable audit log table with filter by actor, action type, date range, and record ID. |

---

## 4. State Machines & Workflow Logic Models

### 4.1 Departmental Task State Progression (Design Section 5.2.1)
Tasks must follow this strict transition sequence; invalid transitions are rejected by the API:

```mermaid
stateDiagram-v2
    [*] --> Assigned : HOD creates task
    Assigned --> In_Progress : Faculty starts work
    In_Progress --> Submitted : Faculty submits work & PDF
    Submitted --> Under_Review : HOD opens submission
    Under_Review --> Correction_Required : HOD requests rework (Comment Mandatory)
    Correction_Required --> Submitted : Faculty resubmits updated work
    Under_Review --> Approved : HOD approves submission
    Approved --> Completed : HOD marks completed
    Completed --> [*]
```

### 4.2 Closed-Loop Medical Concession Lifecycle (Design Section 6.1)
```mermaid
sequenceDiagram
    autonumber
    actor Student
    actor HOD
    actor Faculty
    participant System as WorkSphere Server & DB

    Student->>System: Submit Concession Request (Dates, Reason, PDF <= 10MB)
    System->>System: Validate PDF format & no overlapping active requests
    System-->>Student: Status = "Pending"
    System-->>HOD: Notification: New Concession Awaiting Action

    HOD->>System: Review Request & Medical Certificate
    alt HOD Rejects
        HOD->>System: Reject (Mandatory Reason Provided)
        System-->>Student: Status = "Rejected" (Shows Reason)
    else HOD Approves
        HOD->>System: Approve Concession
        System-->>Student: Status = "Approved"
        System-->>Faculty: Notification: Update Attendance for Concession
        Faculty->>System: Click "Update Attendance" (Increments concession_added)
        System->>System: Trigger CIE & Attendance Recalculation Engine
        System->>System: Update Eligibility Record
        System-->>Student: Status = "Attendance Updated" (New Attendance % Visible)
    end
```

### 4.3 Academic Aggregation & Eligibility Matrix (Design Section 5.2.3 & 5.2.4)
The academic status of each student is determined by an `AND` conjunction of Attendance and CIE:

$$\text{Effective Attendance \%} = \frac{\text{Attended Classes} + \text{Concession Added}}{\text{Total Classes Held}} \times 100$$

$$\text{CIE Formula} = \frac{IA_{\text{best1}} + IA_{\text{best2}}}{2} \times \frac{30}{50} + CTA_{\text{marks}} \quad (\text{Scale: 0 to 50})$$

| Attendance Criteria | CIE Criteria | Resulting Academic Status |
| :---: | :---: | :--- |
| $\ge 75\%$ | $\ge 20 / 50$ | `Eligible` |
| $\ge 75\%$ | $< 20 / 50$ | `Detained (CIE)` |
| $< 75\%$ | $\ge 20 / 50$ | `Detained (Attendance)` |
| $< 75\%$ | $< 20 / 50$ | `Detained (Both)` |

---

## 5. Complete 18-Table PostgreSQL Schema DDL

```sql
-- Drop existing tables to ensure clean initialization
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

-- 1. Authentication & System Users
CREATE TABLE users (
    user_id SERIAL PRIMARY KEY,
    identifier VARCHAR(50) UNIQUE NOT NULL, -- USN, Faculty ID, or 'HOD-ISE'
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('hod', 'faculty', 'student')),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Faculty Profiles
CREATE TABLE faculty (
    faculty_id VARCHAR(50) PRIMARY KEY,
    user_id INT UNIQUE NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    mentee_capacity INT DEFAULT 15 CHECK (mentee_capacity > 0),
    status VARCHAR(20) DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive'))
);

-- 3. Student Profiles
CREATE TABLE students (
    usn VARCHAR(50) PRIMARY KEY,
    user_id INT UNIQUE NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    semester INT NOT NULL CHECK (semester BETWEEN 1 AND 8),
    section CHAR(1) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    mentor_id VARCHAR(50) REFERENCES faculty(faculty_id) ON DELETE SET NULL,
    status VARCHAR(20) DEFAULT 'Active' CHECK (status IN ('Active', 'Detained', 'Inactive'))
);

-- 4. Subjects
CREATE TABLE subjects (
    subject_id SERIAL PRIMARY KEY,
    code VARCHAR(20) NOT NULL,
    name VARCHAR(150) NOT NULL,
    semester INT NOT NULL CHECK (semester BETWEEN 1 AND 8),
    section CHAR(1) NOT NULL,
    assigned_faculty_id VARCHAR(50) REFERENCES faculty(faculty_id) ON DELETE SET NULL,
    UNIQUE(code, semester, section)
);

-- 5. System Configuration
CREATE TABLE config_parameters (
    config_key VARCHAR(50) PRIMARY KEY,
    config_value NUMERIC(6, 2) NOT NULL,
    description TEXT
);

-- 6. Attendance Records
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

-- 7. Internal CIE Marks
CREATE TABLE cie_marks (
    mark_id SERIAL PRIMARY KEY,
    usn VARCHAR(50) NOT NULL REFERENCES students(usn) ON DELETE CASCADE,
    subject_id INT NOT NULL REFERENCES subjects(subject_id) ON DELETE CASCADE,
    ia1 NUMERIC(5, 2) DEFAULT 0 CHECK (ia1 BETWEEN 0 AND 50),
    ia2 NUMERIC(5, 2) DEFAULT 0 CHECK (ia2 BETWEEN 0 AND 50),
    ia3 NUMERIC(5, 2) DEFAULT 0 CHECK (ia3 BETWEEN 0 AND 50),
    cta NUMERIC(5, 2) DEFAULT 0 CHECK (cta BETWEEN 0 AND 20),
    calculated_cie NUMERIC(5, 2) DEFAULT 0 CHECK (calculated_cie BETWEEN 0 AND 50),
    UNIQUE(usn, subject_id)
);

-- 8. Eligibility Register
CREATE TABLE eligibility (
    eligibility_id SERIAL PRIMARY KEY,
    usn VARCHAR(50) NOT NULL REFERENCES students(usn) ON DELETE CASCADE,
    subject_id INT NOT NULL REFERENCES subjects(subject_id) ON DELETE CASCADE,
    attendance_percentage NUMERIC(5, 2) NOT NULL DEFAULT 0,
    cie_marks NUMERIC(5, 2) NOT NULL DEFAULT 0,
    status VARCHAR(30) NOT NULL CHECK (
        status IN ('Eligible', 'Detained (CIE)', 'Detained (Attendance)', 'Detained (Both)')
    ),
    last_evaluated TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(usn, subject_id)
);

-- 9. Medical Concessions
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
    reviewed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_concession_dates CHECK (to_date >= from_date)
);

-- 10. Meetings
CREATE TABLE meetings (
    meeting_id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    meeting_date DATE NOT NULL,
    venue VARCHAR(100) NOT NULL,
    attendees TEXT NOT NULL,
    agenda TEXT NOT NULL,
    minutes TEXT NOT NULL,
    decisions TEXT,
    created_by INT REFERENCES users(user_id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 11. Department Tasks
CREATE TABLE tasks (
    task_id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    assigned_faculty_id VARCHAR(50) NOT NULL REFERENCES faculty(faculty_id),
    priority VARCHAR(10) NOT NULL CHECK (priority IN ('High', 'Medium', 'Low')),
    deadline DATE NOT NULL,
    status VARCHAR(25) DEFAULT 'Assigned' CHECK (
        status IN ('Assigned', 'In Progress', 'Submitted', 'Under Review', 'Correction Required', 'Approved', 'Completed')
    ),
    action_item_id INT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 12. MoM Action Items
CREATE TABLE action_items (
    action_item_id SERIAL PRIMARY KEY,
    meeting_id INT NOT NULL REFERENCES meetings(meeting_id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    responsible_faculty_id VARCHAR(50) NOT NULL REFERENCES faculty(faculty_id),
    deadline DATE NOT NULL,
    converted_to_task BOOLEAN DEFAULT FALSE,
    linked_task_id INT REFERENCES tasks(task_id)
);

-- 13. Task Submissions
CREATE TABLE task_submissions (
    submission_id SERIAL PRIMARY KEY,
    task_id INT NOT NULL REFERENCES tasks(task_id) ON DELETE CASCADE,
    remarks TEXT,
    attachment_path VARCHAR(255),
    reviewer_comment TEXT,
    decision VARCHAR(25) CHECK (decision IN ('Approved', 'Correction Required')),
    submitted_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 14. Faculty Private Documents
CREATE TABLE documents (
    document_id SERIAL PRIMARY KEY,
    faculty_id VARCHAR(50) NOT NULL REFERENCES faculty(faculty_id) ON DELETE CASCADE,
    title VARCHAR(150) NOT NULL,
    category VARCHAR(50) NOT NULL,
    file_path VARCHAR(255) NOT NULL,
    file_size_bytes INT NOT NULL CHECK (file_size_bytes <= 10485760),
    upload_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 15. Timetable Entries
CREATE TABLE timetable_entries (
    entry_id SERIAL PRIMARY KEY,
    semester INT NOT NULL,
    section CHAR(1) NOT NULL,
    day_of_week VARCHAR(15) NOT NULL CHECK (day_of_week IN ('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday')),
    time_slot VARCHAR(30) NOT NULL,
    subject_id INT NOT NULL REFERENCES subjects(subject_id),
    faculty_id VARCHAR(50) NOT NULL REFERENCES faculty(faculty_id),
    room_number VARCHAR(20),
    UNIQUE(day_of_week, time_slot, faculty_id), -- Clash prevention rule
    UNIQUE(day_of_week, time_slot, semester, section)
);

-- 16. Announcements
CREATE TABLE announcements (
    announcement_id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    target_audience VARCHAR(50) NOT NULL,
    published_by INT REFERENCES users(user_id),
    published_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 17. System Notifications
CREATE TABLE notifications (
    notification_id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    event VARCHAR(50) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 18. Immutable Audit Trail
CREATE TABLE audit_log (
    audit_id SERIAL PRIMARY KEY,
    user_identifier VARCHAR(50) NOT NULL,
    action VARCHAR(50) NOT NULL,
    affected_record VARCHAR(100) NOT NULL,
    previous_value JSONB,
    new_value JSONB,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

---

## 6. Detailed Phased Implementation Roadmap (Starting from Login & Dashboards)

This execution plan starts from the **core entry points (Login and the 3 Persona Dashboards)** and systematically builds up to the complete system across **7 structured phases**, with explicit task distributions for all 3 team members.

```
┌───────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                   PHASED IMPLEMENTATION OVERVIEW                                  │
├─────────┬──────────────────────────────────────────┬──────────────────────────────────────────────┤
│ Phase 1 │ Foundation, Auth & Role Dashboards       │ Login Screen + HOD, Student & Faculty Portals│
│ Phase 2 │ Data Ingestion & Course Configuration    │ Bulk Excel/CSV Engine, Subjects & Sections   │
│ Phase 3 │ Attendance, CIE & Eligibility Engine     │ Formula Engines, Marks Grids, Detention Lists│
│ Phase 4 │ Medical Concessions & Mentor Allocation  │ Closed-Loop Concession & Capacity Balancing  │
│ Phase 5 │ Task State Machine, MoM & Document Vault │ 6-State Workflow, MoM Converter, PDF Vault   │
│ Phase 6 │ Timetables, Reports, Audit & Alerts      │ Conflict Matrix, Excel/PDF Reports, Audit Log│
│ Phase 7 │ System Integration, Hardening & Testing  │ End-to-End Stress Testing, IEEE Verification │
└─────────┴──────────────────────────────────────────┴──────────────────────────────────────────────┘
```

---

### Phase 1: Foundation, Authentication & Role Dashboards
*The essential starting phase: establishing database tables, secure authentication, session management, and delivering the 4 core navigation portals.*

#### Phase Deliverables & Scope
- Initialize the 18 PostgreSQL tables and foreign key relationships.
- Complete authentication pipeline (`/api/auth/login`, JWT cookie/header, role verification, 15-min lockout after 5 consecutive failed attempts).
- Screen 01: Universal Login Screen (`login.html`, Fig 8.1).
- Screen 02: HOD / Admin Dashboard (`admin/dashboard.html`, Fig 8.2).
- Screen 03: Faculty Dashboard (`faculty/dashboard.html`, Fig 8.3).
- Screen 04: Student Dashboard (`student/dashboard.html`, Fig 8.4).

#### Task Assignments for 3 Team Members

| Member | Assigned Component / Screen | Core Responsibilities & Deliverables |
| :--- | :--- | :--- |
| **Person 1**<br>*(Sana Mulla)* | **Database Setup, Auth Engine & Login + HOD Dashboard**<br>• `client/login.html` (Fig 8.1)<br>• `client/admin/dashboard.html` (Fig 8.2)<br>• `server/src/controllers/auth.controller.js`<br>• `server/src/middleware/auth.js` | 1. Execute DB migration DDL (`users`, `faculty`, `students`, `config_parameters`).<br>2. Build JWT authentication service with bcrypt password comparison.<br>3. Implement brute-force guard: 5 failed attempts = 15-minute lock (`FR-AUTH-03`).<br>4. Build responsive Login Screen with form validation and role-based redirect.<br>5. Build HOD Dashboard with 4 top KPI cards (Pending Concessions, Active Tasks, Overdue, Detained Count), summary charts, and Quick Concession Approval widget. |
| **Person 2**<br>*(Shriya S Daddikar)* | **Student Dashboard & Academic Summaries**<br>• `client/student/dashboard.html` (Fig 8.4)<br>• `server/src/controllers/student.controller.js`<br>• `server/src/routes/student.routes.js` | 1. Implement `/api/student/me/overview` endpoint fetching student profile, enrolled subjects, attendance %, and CIE marks.<br>2. Build Student Dashboard UI matching Fig 8.4: Overall Attendance progress ring (75% threshold marker), Average CIE score pill, and Academic Eligibility status badge (`Eligible`, `Detained`).<br>3. Render Assigned Mentor Card showing Mentor Name, Cabin/Room, and contact email.<br>4. Render Current Semester Subject Breakdown table (Subject Code, Name, Attended / Held, IA average). |
| **Person 3**<br>*(Shrushti Ilkal)* | **Faculty Dashboard & Universal Shell System**<br>• `client/faculty/dashboard.html` (Fig 8.3)<br>• `client/css/layout.css` (Shared design system)<br>• `server/src/controllers/faculty.controller.js` | 1. Create universal UI design tokens, navigation sidebar, and header (dark/light theme, user profile avatar, logout handler).<br>2. Implement `/api/faculty/me/overview` endpoint aggregating task stats, mentee count, pending concession actions, and uploaded docs count.<br>3. Build Faculty Dashboard UI matching Fig 8.3: KPI metrics ribbon (Active Tasks, Total Mentees, Approved Concessions requiring attendance increment, Documents Stored).<br>4. Render "Tasks Requiring Attention" card with direct links to review and submission drawers. |

**Phase 1 Integration Milestone:** All 3 personas can log in with distinct credentials (`hod@sdmcet.ac.in`, `faculty@sdmcet.ac.in`, `student@sdmcet.ac.in`), get routed to their role dashboard, inspect real database-backed metrics, and log out securely.

---

### Phase 2: Data Ingestion & Academic Course Configuration
*Enabling bulk onboarding of department records and mapping faculty to academic subjects.*

#### Phase Deliverables & Scope
- Screen 05: Student & Faculty Management with Bulk Onboarding (`students.html`, Fig 8.5).
- Screen 06: Subject Assignment & Configuration Screen (`subject-config.html`, Fig 8.6).
- Transactional CSV/XLSX validation and ingestion pipeline.

#### Task Assignments for 3 Team Members

| Member | Assigned Component / Screen | Core Responsibilities & Deliverables |
| :--- | :--- | :--- |
| **Person 1**<br>*(Sana Mulla)* | **Bulk Ingestion Engine & Student/Faculty Onboarding**<br>• `client/admin/students.html` (Fig 8.5)<br>• `server/src/services/student.service.js`<br>• `server/src/utils/csvParser.js` | 1. Build multipart file upload handling (.csv, .xlsx, .xls) using Multer and ExcelJS.<br>2. Implement validation engine: detect duplicate USN in DB or file, missing required fields, invalid semester ranges (1-8).<br>3. Render interactive client preview table showing valid records (green check) and invalid rows with error badges (red cross).<br>4. Implement all-or-nothing transactional database commit (`BEGIN ... COMMIT / ROLLBACK`). |
| **Person 2**<br>*(Shriya S Daddikar)* | **Subject Configuration & Faculty Allocation**<br>• `client/admin/subject-config.html` (Fig 8.6)<br>• `server/src/routes/subject.routes.js`<br>• `server/src/services/subject.service.js` | 1. Implement subject CRUD API with semester and section attributes (`UNIQUE(code, semester, section)`).<br>2. Build Faculty Subject Assignment modal: dropdown linking active faculty to course code/sections.<br>3. Implement System Config Editor for global thresholds: Minimum Attendance % (default 75.0), Minimum CIE marks (default 20.0/50.0). |
| **Person 3**<br>*(Shrushti Ilkal)* | **Audit Logger Middleware & User Activity Tracker**<br>• `server/src/middleware/auditLogger.js`<br>• `server/src/services/audit.service.js` | 1. Build universal Express middleware capturing actor ID, action name, target entity, old state, and new state.<br>2. Connect bulk upload actions and subject mappings to the append-only `audit_log` table.<br>3. Implement automated JSON sanitization to prevent sensitive credential leaks in audit trails. |

**Phase 2 Integration Milestone:** HOD can upload a 100-student batch via CSV/XLSX, preview validation errors, commit records to DB, and assign faculty members to specific semester subjects.

---

### Phase 3: Attendance, CIE & Academic Eligibility Engine
*Implementing the core academic formulas and high-speed marks entry grids.*

#### Phase Deliverables & Scope
- Screen 07: Attendance & CIE Entry Grid (`marks-entry.html`, Fig 8.7).
- Screen 08: Eligibility & Detention List Screen (`eligibility.html`, Fig 8.8).
- Mathematical CIE and Attendance aggregation engine.

#### Task Assignments for 3 Team Members

| Member | Assigned Component / Screen | Core Responsibilities & Deliverables |
| :--- | :--- | :--- |
| **Person 1**<br>*(Sana Mulla)* | **Batch Marks Ingestion & API Performance**<br>• `server/src/routes/marks.routes.js`<br>• `server/src/controllers/marks.controller.js` | 1. Build bulk save endpoint accepting array of student marks for an entire section.<br>2. Enforce constraint checks: $IA \in [0, 50]$, $CTA \in [0, 20]$, $\text{Classes Attended} \le \text{Classes Held}$.<br>3. Optimize database query execution to ensure section calculation ($\le 100$ students) completes within $< 5$ seconds (`PR-06`). |
| **Person 2**<br>*(Shriya S Daddikar)* | **Attendance & CIE Mathematical Engine & UI Grids**<br>• `client/faculty/marks-entry.html` (Fig 8.7)<br>• `client/admin/eligibility.html` (Fig 8.8)<br>• `server/src/services/cieEngine.js` | 1. Implement CIE calculation algorithm: Best 2 of 3 IA tests scaled to 30 + CTA marks (0-20) $\rightarrow$ final CIE (0-50).<br>2. Implement Attendance % formula with concession offsets.<br>3. Build 4-state eligibility classifier (`Eligible`, `Detained (CIE)`, `Detained (Attendance)`, `Detained (Both)`).<br>4. Build interactive spreadsheet-like marks entry grid with instant live row recalculation and color-coded status badges. |
| **Person 3**<br>*(Shrushti Ilkal)* | **Eligibility Notification Engine & Detention Register**<br>• `client/faculty/eligibility.html`<br>• `server/src/services/notification.service.js` | 1. Build filterable Detention Register table (filter by Semester, Section, Subject, Detention Cause).<br>2. Trigger automated notification event whenever a student transitions to `Detained` status.<br>3. Provide quick CSV/Print export of final detained students list for official department noticeboards. |

**Phase 3 Integration Milestone:** Faculty can input test marks and classes held/attended; the system instantly calculates CIE scores, attendance percentages, and updates eligibility states in real-time.

---

### Phase 4: Closed-Loop Medical Concession & Mentor Auto-Allocation
*Delivering the complete medical leave concession workflow and capacity-balanced mentor distribution.*

#### Phase Deliverables & Scope
- Screen 09: Medical Concession Request Form (`concession-apply.html`, Fig 8.9).
- Screen 10: Medical Concession Review Screen (`concession-review.html`, Fig 8.10).
- Screen 11: Mentor Allocation Screen (`mentor-allocation.html`, Fig 8.11).

#### Task Assignments for 3 Team Members

| Member | Assigned Component / Screen | Core Responsibilities & Deliverables |
| :--- | :--- | :--- |
| **Person 1**<br>*(Sana Mulla)* | **Mentor Allocation Balancing Algorithm**<br>• `client/admin/mentor-allocation.html` (Fig 8.11)<br>• `server/src/services/mentor.service.js` | 1. Implement capacity-constrained round-robin distribution algorithm: assign unallocated students to faculty where $\text{current mentees} < \text{capacity}$.<br>2. Build drag-and-drop manual re-assignment UI with live capacity overflow warnings (turns red when limit exceeded).<br>3. Implement unallocated student count badge and faculty workload progress meters. |
| **Person 2**<br>*(Shriya S Daddikar)* | **Medical Concession Request Pipeline & Recalculation**<br>• `client/student/concession-apply.html` (Fig 8.9)<br>• `client/admin/concession-review.html` (Fig 8.10)<br>• `server/src/services/concession.service.js` | 1. Build student concession submission form: subject picker, date range picker, reason text, and medical certificate PDF upload ($\le 10$ MB).<br>2. Enforce validation: date overlap prevention against active/approved requests.<br>3. Build HOD review screen with in-browser PDF preview, Approve button, and Reject modal (mandatory remarks required).<br>4. Build Faculty "Update Attendance" action: increments `concession_added` and triggers automatic re-evaluation of eligibility. |
| **Person 3**<br>*(Shrushti Ilkal)* | **Concession Notification Hooks & Progress Tracker**<br>• `server/src/routes/concession.routes.js`<br>• Real-time notification dispatchers | 1. Dispatch notification to HOD on submission (`FR-NOT-02`).<br>2. Dispatch notification to student and course faculty upon HOD approval.<br>3. Provide student-side timeline progress tracker: `Submitted` $\rightarrow$ `Under Review` $\rightarrow$ `Approved` $\rightarrow$ `Attendance Updated`. |

**Phase 4 Integration Milestone:** A student applies for medical leave with a PDF; HOD reviews and approves it; the assigned faculty clicks "Update Attendance", and the student's attendance and eligibility recalculate automatically.

---

### Phase 5: Departmental Workflow, 6-State Task Machine & Document Vault
*Digitizing official departmental meetings, faculty task delegation, and confidential file storage.*

#### Phase Deliverables & Scope
- Screen 13: Task Management Kanban & Review Drawer (`tasks.html`, Fig 8.13).
- Screen 14: Minutes of Meeting (MoM) & Conversion Screen (`mom.html`, Fig 8.14).
- Screen 15: Faculty Private Document Vault (`documents.html`, Fig 8.15).

#### Task Assignments for 3 Team Members

| Member | Assigned Component / Screen | Core Responsibilities & Deliverables |
| :--- | :--- | :--- |
| **Person 1**<br>*(Sana Mulla)* | **Minutes of Meeting (MoM) & One-Click Task Converter**<br>• `client/admin/mom.html` (Fig 8.14)<br>• `server/src/services/meeting.service.js` | 1. Build MoM creation form: Meeting Title, Date, Venue, Attendees list, Agenda items, and Minutes body.<br>2. Build dynamic Action Items sub-table (Description, Assigned Faculty, Deadline).<br>3. Implement "Convert to Task" one-click action: converts MoM action item into a formal Departmental Task while preserving foreign key traceability (`action_item_id`). |
| **Person 2**<br>*(Shriya S Daddikar)* | **Faculty Private Document Vault**<br>• `client/faculty/documents.html` (Fig 8.15)<br>• `server/src/services/document.service.js` | 1. Build private document upload endpoint strictly restricted to PDF format $\le 10$ MB.<br>2. Implement categorical tagging: `Academic`, `Research`, `Administrative`, `Certificates`.<br>3. Enforce strict privacy guard: prevent any faculty member or student from viewing/downloading other faculty documents.<br>4. Implement document search, category filtering, download counter, and secure deletion. |
| **Person 3**<br>*(Shrushti Ilkal)* | **6-State Departmental Task Lifecycle Machine**<br>• `client/faculty/tasks.html`<br>• `client/admin/tasks.html` (Fig 8.13)<br>• `server/src/services/task.service.js` | 1. Implement strict state progression engine: `Assigned` $\rightarrow$ `In Progress` $\rightarrow$ `Submitted` $\rightarrow$ `Under Review` $\rightarrow$ (`Correction Required` $\rightarrow$ `Submitted`) $\rightarrow$ `Approved` $\rightarrow$ `Completed`.<br>2. Reject invalid state transitions with descriptive error codes.<br>3. Build Submission Drawer: faculty file upload + remarks, HOD review comments, and mandatory correction feedback.<br>4. Highlight overdue tasks with red countdown badges. |

**Phase 5 Integration Milestone:** HOD conducts a meeting, logs MoM, converts an action item into a task; faculty works on it, submits proof; HOD requests corrections, faculty resubmits, and HOD approves.

---

### Phase 6: Timetable Conflict Matrix, Reports, Audit Trail & Alerts
*Delivering timetable scheduling, compliance auditing, official reporting, and department announcements.*

#### Phase Deliverables & Scope
- Screen 12: Timetable Management & Clash Detection Grid (`timetable.html`, Fig 8.12).
- Screen 16: Announcements & Notifications Center (`notifications.html`, Fig 8.16).
- Screen 17: Reports Generation & Export Center (`reports.html`, Fig 8.17).
- Screen 18: Immutable Audit Trail Viewer (`audit-trail.html`, Fig 8.18).

#### Task Assignments for 3 Team Members

| Member | Assigned Component / Screen | Core Responsibilities & Deliverables |
| :--- | :--- | :--- |
| **Person 1**<br>*(Sana Mulla)* | **Timetable Clash Detection Matrix & Announcements**<br>• `client/admin/timetable.html` (Fig 8.12)<br>• `client/notifications.html` (Fig 8.16)<br>• `server/src/services/timetable.service.js`<br>• `server/src/services/announcement.service.js` | 1. Build weekly schedule grid (Monday–Saturday, 8:00 AM – 5:00 PM).<br>2. Implement real-time clash validation engine: reject entry if faculty is booked in another classroom at the same slot, or if the same section has overlapping slots.<br>3. Build Announcements publisher with audience targeting: `All`, `Faculty`, `Sem 5`, `Section A`. |
| **Person 2**<br>*(Shriya S Daddikar)* | **Consolidated Report Generator (Excel & PDF)**<br>• `client/admin/reports.html` (Fig 8.17)<br>• `server/src/services/report.service.js` | 1. Build multi-criteria filter form: Semester, Section, Subject, Faculty, Report Type (`CIE Summary`, `Attendance Shortage`, `Detention Register`, `Mentor-Mentee Directory`).<br>2. Generate formatted multi-sheet Excel workbooks using `exceljs`.<br>3. Generate branded, printable departmental PDF reports with header logos, institutional metadata, and signature lines using `pdfkit`. |
| **Person 3**<br>*(Shrushti Ilkal)* | **Immutable Audit Trail Viewer & Notification Bell Center**<br>• `client/admin/audit-trail.html` (Fig 8.18)<br>• `client/js/notifications.js`<br>• Notification dropdown in universal shell | 1. Build immutable audit trail browser with search by Actor USN/ID, Action Type, Date Range, and Record ID.<br>2. Implement modal showing JSON diff of `previous_value` vs `new_value`.<br>3. Build header notification bell widget with unread count badge, instant dropdown, mark-as-read, and direct navigation links to relevant screens. |

**Phase 6 Integration Milestone:** Timetable entries prevent faculty double-booking; HOD exports official PDF reports for academic audits; all actions appear in the immutable audit log.

---

### Phase 7: System Integration, Security Hardening & Acceptance Verification
*Finalizing the complete ecosystem, verifying IEEE SRS compliance, and executing load tests.*

#### Phase Deliverables & Scope
- Cross-module integration tests and role security penetration audits.
- Full compliance verification against SRS Sections 3.3, 3.4, and 3.6 (`REL-01`, `PR-04`, `PR-06`, `SEC-01` to `SEC-09`).
- Final demo seed dataset and defense rehearsal.

#### Task Assignments for 3 Team Members

| Member | Focus Area | Verification Objectives |
| :--- | :--- | :--- |
| **Person 1**<br>*(Sana Mulla)* | **Security Auditing & Session Hardening** | 1. Verify brute force lockout (15-min lock after 5 failed attempts).<br>2. Test session expiry after 30 minutes of inactivity.<br>3. Verify all routes reject unauthenticated or role-mismatched requests with 401/403 status codes.<br>4. Benchmark login response time ($< 2$ seconds for 95% of requests, `PR-04`). |
| **Person 2**<br>*(Shriya S Daddikar)* | **Mathematical Precision & Performance Benchmarking** | 1. Execute automated tests for 100% mathematical accuracy on CIE, Attendance, and Detention states (`REL-01`).<br>2. Benchmark Section Recalculation engine under full 100-student load ($< 5$ seconds, `PR-06`).<br>3. Validate Multer 10 MB file upload limit and mime-type filters for medical certificates and documents. |
| **Person 3**<br>*(Shrushti Ilkal)* | **Workflow Continuity & State Integrity Audits** | 1. Execute end-to-end task lifecycle tests (verify rejection of unauthorized state jumps).<br>2. Verify DB foreign key cascading rules and audit trail immutability (assert no SQL `UPDATE` or `DELETE` executes on `audit_log`).<br>3. Prepare comprehensive demonstration dataset covering all edge cases (detained students, pending concessions, active tasks). |

---

---

## 7. Verification & Non-Functional Acceptance Criteria

According to Section 3.3 and 3.6 of the SRS:
1. **Reliability (`REL-01`):** CIE, attendance percentage, and eligibility results must match manual calculations for **100% of cases**.
2. **Performance (`PR-04`, `PR-06`):**
   - 95% of login requests complete in $< 2$ seconds.
   - CIE and eligibility calculation for an entire section of 100 students must complete in $< 5$ seconds of saving.
   - Bulk preview of 500 records must complete in $< 30$ seconds.
3. **Security (`SEC-01` to `SEC-09`):**
   - Passwords stored exclusively as bcrypt salted hashes.
   - Role permission validated server-side on **every** API endpoint.
   - Faculty documents accessible strictly by their owner.
   - Audit trail is strictly append-only (no SQL `UPDATE` or `DELETE` grants).
