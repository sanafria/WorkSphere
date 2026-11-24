const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME
});

async function seedData() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    console.log('[SEED] Starting relational demonstration data insertion...');

    // 1. SUBJECTS (5 subjects for Semester 5, Section A)
    const subjects = [
      { id: 1, code: '21IS51', name: 'Computer Networks & Security', sem: 5, sec: 'A', fac: 'FAC-01', cred: 4, hrs: 4 },
      { id: 2, code: '21IS52', name: 'Database Management Systems', sem: 5, sec: 'A', fac: 'FAC-01', cred: 4, hrs: 4 },
      { id: 3, code: '21IS53', name: 'Automata Theory & Computability', sem: 5, sec: 'A', fac: 'HOD-ISE', cred: 4, hrs: 4 },
      { id: 4, code: '21IS54', name: 'Software Engineering & Architecture', sem: 5, sec: 'A', fac: 'FAC-01', cred: 3, hrs: 3 },
      { id: 5, code: '21IS55', name: 'Python & Web Development Lab', sem: 5, sec: 'A', fac: 'FAC-01', cred: 2, hrs: 3 }
    ];

    for (const s of subjects) {
      await client.query(`
        INSERT INTO subjects (subject_id, code, name, semester, section, assigned_faculty_id, credits, hours_per_week, academic_year)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, '2026-2027')
        ON CONFLICT (code, semester, section) DO UPDATE
        SET name = EXCLUDED.name, assigned_faculty_id = EXCLUDED.assigned_faculty_id, credits = EXCLUDED.credits, hours_per_week = EXCLUDED.hours_per_week;
      `, [s.id, s.code, s.name, s.sem, s.sec, s.fac, s.cred, s.hrs]);
    }
    await client.query("SELECT setval('subjects_subject_id_seq', (SELECT COALESCE(MAX(subject_id), 1) FROM subjects))");
    console.log('[SEED] Subjects inserted/updated.');

    // 2. SUBJECT ALLOCATIONS
    for (const s of subjects) {
      await client.query(`
        INSERT INTO subject_allocations (subject_id, faculty_id, semester, section, academic_year)
        SELECT $1::int, $2::varchar, $3::int, $4::varchar, '2026-2027'
        WHERE NOT EXISTS (
          SELECT 1 FROM subject_allocations WHERE subject_id = $1::int AND faculty_id = $2::varchar AND semester = $3::int AND section = $4::varchar
        );
      `, [s.id, s.fac, s.sem, s.sec]);
    }
    console.log('[SEED] Subject allocations inserted.');

    // 3. ATTENDANCE RECORDS (2 students x 5 subjects)
    const attendanceRecords = [
      // Shriya Daddikar (2SD24IS046) - Overall ~91.7%
      { usn: '2SD24IS046', subId: 1, held: 45, attended: 42, con: 0 },
      { usn: '2SD24IS046', subId: 2, held: 40, attended: 36, con: 0 },
      { usn: '2SD24IS046', subId: 3, held: 42, attended: 38, con: 0 },
      { usn: '2SD24IS046', subId: 4, held: 35, attended: 32, con: 0 },
      { usn: '2SD24IS046', subId: 5, held: 30, attended: 28, con: 0 },

      // Student Representative (2SD24IS001) - Overall ~87.0%
      { usn: '2SD24IS001', subId: 1, held: 45, attended: 38, con: 2 },
      { usn: '2SD24IS001', subId: 2, held: 40, attended: 35, con: 0 },
      { usn: '2SD24IS001', subId: 3, held: 42, attended: 36, con: 0 },
      { usn: '2SD24IS001', subId: 4, held: 35, attended: 30, con: 0 },
      { usn: '2SD24IS001', subId: 5, held: 30, attended: 26, con: 0 }
    ];

    for (const a of attendanceRecords) {
      await client.query(`
        INSERT INTO attendance (usn, subject_id, classes_held, classes_attended, concession_added)
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT (usn, subject_id) DO UPDATE
        SET classes_held = EXCLUDED.classes_held, classes_attended = EXCLUDED.classes_attended, concession_added = EXCLUDED.concession_added;
      `, [a.usn, a.subId, a.held, a.attended, a.con]);
    }
    console.log('[SEED] Attendance records inserted/updated.');

    // 4. CIE MARKS (2 students x 5 subjects)
    const cieRecords = [
      // Shriya Daddikar (2SD24IS046) - Avg CIE ~45.5 / 50
      { usn: '2SD24IS046', subId: 1, ia1: 44.00, ia2: 46.00, ia3: 45.00, cta: 18.00, total: 45.50 },
      { usn: '2SD24IS046', subId: 2, ia1: 42.00, ia2: 45.00, ia3: 44.00, cta: 19.00, total: 44.50 },
      { usn: '2SD24IS046', subId: 3, ia1: 40.00, ia2: 42.00, ia3: 43.00, cta: 17.00, total: 42.50 },
      { usn: '2SD24IS046', subId: 4, ia1: 45.00, ia2: 47.00, ia3: 46.00, cta: 18.00, total: 46.50 },
      { usn: '2SD24IS046', subId: 5, ia1: 48.00, ia2: 49.00, ia3: 48.00, cta: 19.00, total: 48.50 },

      // Student Representative (2SD24IS001) - Avg CIE ~38.2 / 50
      { usn: '2SD24IS001', subId: 1, ia1: 36.00, ia2: 38.00, ia3: 37.00, cta: 15.00, total: 37.50 },
      { usn: '2SD24IS001', subId: 2, ia1: 35.00, ia2: 37.00, ia3: 36.00, cta: 16.00, total: 36.50 },
      { usn: '2SD24IS001', subId: 3, ia1: 34.00, ia2: 36.00, ia3: 35.00, cta: 14.00, total: 35.00 },
      { usn: '2SD24IS001', subId: 4, ia1: 38.00, ia2: 40.00, ia3: 39.00, cta: 16.00, total: 39.00 },
      { usn: '2SD24IS001', subId: 5, ia1: 42.00, ia2: 44.00, ia3: 43.00, cta: 17.00, total: 43.00 }
    ];

    for (const c of cieRecords) {
      await client.query(`
        INSERT INTO cie_marks (usn, subject_id, ia1, ia2, ia3, cta, calculated_cie)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT (usn, subject_id) DO UPDATE
        SET ia1 = EXCLUDED.ia1, ia2 = EXCLUDED.ia2, ia3 = EXCLUDED.ia3, cta = EXCLUDED.cta, calculated_cie = EXCLUDED.calculated_cie;
      `, [c.usn, c.subId, c.ia1, c.ia2, c.ia3, c.cta, c.total]);
    }
    console.log('[SEED] CIE marks inserted/updated.');

    // 5. ELIGIBILITY REGISTER
    for (const a of attendanceRecords) {
      const cie = cieRecords.find(c => c.usn === a.usn && c.subId === a.subId);
      const attPct = parseFloat((((a.attended + a.con) / a.held) * 100).toFixed(2));
      const cieScore = cie ? cie.total : 0;
      const status = (attPct >= 75 && cieScore >= 20) ? 'Eligible' : 'Detained';

      await client.query(`
        INSERT INTO eligibility (usn, subject_id, attendance_percentage, cie_marks, status, last_evaluated)
        VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)
        ON CONFLICT (usn, subject_id) DO UPDATE
        SET attendance_percentage = EXCLUDED.attendance_percentage, cie_marks = EXCLUDED.cie_marks, status = EXCLUDED.status, last_evaluated = CURRENT_TIMESTAMP;
      `, [a.usn, a.subId, attPct, cieScore, status]);
    }
    console.log('[SEED] Eligibility records inserted/updated.');

    // 6. ANNOUNCEMENTS (4 announcements published by HOD)
    const announcements = [
      {
        id: 1,
        title: 'Odd Semester 2026 CIE-1 Assessment Schedule',
        message: 'The CIE-1 examinations for 5th Semester ISE commence from Monday, 24th November 2026. Hall tickets and seating layout have been posted on the department notice board.',
        target: 'Students',
        published_by: 2,
        status: 'Active'
      },
      {
        id: 2,
        title: 'Monthly Department Review & NAAC Accreditation Meeting',
        message: 'All faculty members are requested to attend the monthly academic performance and NAAC documentation review meeting on Friday at 3:30 PM in the ISE Conference Hall.',
        target: 'Faculty',
        published_by: 2,
        status: 'Active'
      },
      {
        id: 3,
        title: 'Submission of Course Files and Continuous Assessment Registers',
        message: 'Course instructors are reminded to complete syllabus coverage entry and internal assessment mark registers for the mid-term academic audit.',
        target: 'Faculty',
        published_by: 2,
        status: 'Active'
      },
      {
        id: 4,
        title: 'Technical Symposium & Project Exhibition 2026 Call for Abstracts',
        message: 'Submissions are invited for the annual inter-collegiate technical symposium. Interested pre-final year student teams must submit project abstracts before Nov 30.',
        target: 'All',
        published_by: 2,
        status: 'Active'
      }
    ];

    for (const a of announcements) {
      await client.query(`
        INSERT INTO announcements (announcement_id, title, message, target_audience, published_by, published_at, status, attachments)
        VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP, $6, '[]'::jsonb)
        ON CONFLICT (announcement_id) DO UPDATE
        SET title = EXCLUDED.title, message = EXCLUDED.message, target_audience = EXCLUDED.target_audience, status = EXCLUDED.status;
      `, [a.id, a.title, a.message, a.target, a.published_by, a.status]);
    }
    await client.query("SELECT setval('announcements_announcement_id_seq', (SELECT COALESCE(MAX(announcement_id), 1) FROM announcements))");
    console.log('[SEED] Announcements inserted/updated.');

    // 7. TASKS (4 tasks created by HOD for FAC-01)
    const tasks = [
      {
        id: 1,
        title: 'Prepare Question Papers and Rubrics for CIE-1',
        desc: 'Draft Scheme of Evaluation and question paper for Computer Networks & Security (21IS51) adhering to Bloom taxonomy.',
        fac: 'FAC-01',
        user: 3,
        priority: 'High',
        deadline: '2026-11-28',
        status: 'In Progress',
        created_by: 2
      },
      {
        id: 2,
        title: 'Update Course File and Continuous Assessment Record',
        desc: 'Ensure attendance registers and assignment grades are uploaded for DBMS (21IS52).',
        fac: 'FAC-01',
        user: 3,
        priority: 'Medium',
        deadline: '2026-12-05',
        status: 'In Progress',
        created_by: 2
      },
      {
        id: 3,
        title: 'Mentoring Progress Reports Submission',
        desc: 'Compile first round counselling notes and academic progress reviews for assigned mentees.',
        fac: 'FAC-01',
        user: 3,
        priority: 'High',
        deadline: '2026-11-30',
        status: 'Assigned',
        created_by: 2
      },
      {
        id: 4,
        title: 'Lab Inventory & Software Licensing Verification',
        desc: 'Inspect Systems Lab hardware and update software licensing audit report.',
        fac: 'FAC-01',
        user: 3,
        priority: 'Low',
        deadline: '2026-12-10',
        status: 'In Progress',
        created_by: 2
      }
    ];

    for (const t of tasks) {
      await client.query(`
        INSERT INTO tasks (task_id, title, description, assigned_faculty_id, assigned_to, priority, deadline, status, created_by, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, CURRENT_TIMESTAMP)
        ON CONFLICT (task_id) DO UPDATE
        SET title = EXCLUDED.title, description = EXCLUDED.description, priority = EXCLUDED.priority, deadline = EXCLUDED.deadline, status = EXCLUDED.status;
      `, [t.id, t.title, t.desc, t.fac, t.user, t.priority, t.deadline, t.status, t.created_by]);
    }
    await client.query("SELECT setval('tasks_task_id_seq', (SELECT COALESCE(MAX(task_id), 1) FROM tasks))");
    console.log('[SEED] Tasks inserted/updated.');

    // 8. CONCESSION REQUESTS (1 pending for HOD approval, 1 approved)
    const concessions = [
      {
        id: 1,
        usn: '2SD24IS046',
        subId: 1,
        from_date: '2026-11-05',
        to_date: '2026-11-07',
        reason: 'Medical absence due to viral infection; medical certificate submitted.',
        cert: '/uploads/concessions/cert_2SD24IS046.pdf',
        status: 'Pending',
        classes: 0
      },
      {
        id: 2,
        usn: '2SD24IS001',
        subId: 1,
        from_date: '2026-10-18',
        to_date: '2026-10-20',
        reason: 'Inter-collegiate technical hackathon participation representation.',
        cert: '/uploads/concessions/cert_2SD24IS001.pdf',
        status: 'Approved',
        classes: 2
      }
    ];

    for (const c of concessions) {
      await client.query(`
        INSERT INTO concession_requests (request_id, usn, subject_id, from_date, to_date, reason, certificate_path, status, classes_to_add, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, CURRENT_TIMESTAMP)
        ON CONFLICT (request_id) DO UPDATE
        SET status = EXCLUDED.status, classes_to_add = EXCLUDED.classes_to_add, reason = EXCLUDED.reason;
      `, [c.id, c.usn, c.subId, c.from_date, c.to_date, c.reason, c.cert, c.status, c.classes]);
    }
    await client.query("SELECT setval('concession_requests_request_id_seq', (SELECT COALESCE(MAX(request_id), 1) FROM concession_requests))");
    console.log('[SEED] Concession requests inserted/updated.');

    // 9. MENTORING RECORDS
    const mentoring = [
      {
        mentor: 'FAC-01',
        usn: '2SD24IS046',
        remarks: 'Exceptional academic consistency and active participation in technical workshops.',
        action: 'Prepare for campus hackathon and explore distributed systems project.',
        date: '2026-11-10'
      },
      {
        mentor: 'FAC-01',
        usn: '2SD24IS001',
        remarks: 'Good leadership as student representative. Consistent attendance across all courses.',
        action: 'Strengthen database performance tuning and prepare for upcoming CIE tests.',
        date: '2026-11-12'
      }
    ];

    for (const m of mentoring) {
      await client.query(`
        INSERT INTO mentoring_records (mentor_faculty_id, student_usn, remarks, action_points, meeting_date, created_at)
        SELECT $1::varchar, $2::varchar, $3::text, $4::text, $5::date, CURRENT_TIMESTAMP
        WHERE NOT EXISTS (
          SELECT 1 FROM mentoring_records WHERE mentor_faculty_id = $1::varchar AND student_usn = $2::varchar AND meeting_date = $5::date
        );
      `, [m.mentor, m.usn, m.remarks, m.action, m.date]);
    }
    console.log('[SEED] Mentoring records inserted.');

    // 10. TIMETABLE ENTRIES
    const timetable = [
      { sem: 5, sec: 'A', day: 'Monday', slot: '09:00 - 10:00', sub: 1, fac: 'FAC-01', room: 'Room 204' },
      { sem: 5, sec: 'A', day: 'Monday', slot: '10:00 - 11:00', sub: 2, fac: 'FAC-01', room: 'Room 204' },
      { sem: 5, sec: 'A', day: 'Tuesday', slot: '09:00 - 10:00', sub: 3, fac: 'HOD-ISE', room: 'Room 204' },
      { sem: 5, sec: 'A', day: 'Tuesday', slot: '10:00 - 11:00', sub: 4, fac: 'FAC-01', room: 'Room 204' },
      { sem: 5, sec: 'A', day: 'Wednesday', slot: '11:15 - 01:15', sub: 5, fac: 'FAC-01', room: 'Systems Lab 1' },
      { sem: 5, sec: 'A', day: 'Thursday', slot: '09:00 - 10:00', sub: 1, fac: 'FAC-01', room: 'Room 204' },
      { sem: 5, sec: 'A', day: 'Friday', slot: '10:00 - 11:00', sub: 2, fac: 'FAC-01', room: 'Room 204' }
    ];

    for (const tt of timetable) {
      await client.query(`
        INSERT INTO timetable_entries (semester, section, day_of_week, time_slot, subject_id, faculty_id, room_number, is_published, academic_year)
        SELECT $1::int, $2::varchar, $3::varchar, $4::varchar, $5::int, $6::varchar, $7::varchar, TRUE, '2026-2027'
        WHERE NOT EXISTS (
          SELECT 1 FROM timetable_entries WHERE semester = $1::int AND section = $2::varchar AND day_of_week = $3::varchar AND time_slot = $4::varchar
        );
      `, [tt.sem, tt.sec, tt.day, tt.slot, tt.sub, tt.fac, tt.room]);
    }
    console.log('[SEED] Timetable entries inserted.');

    // 11. NOTIFICATIONS
    const notifs = [
      { user: 2, event: 'CONCESSION_REQUEST', msg: 'New medical concession request submitted by Shriya Daddikar (2SD24IS046)' },
      { user: 3, event: 'TASK_ASSIGNED', msg: 'New task assigned: Prepare Question Papers and Rubrics for CIE-1' },
      { user: 4, event: 'ANNOUNCEMENT', msg: 'Odd Semester 2026 CIE-1 Assessment Schedule published by HOD' },
      { user: 5, event: 'CONCESSION_APPROVED', msg: 'Concession request for Computer Networks approved (2 classes added)' }
    ];

    for (const n of notifs) {
      await client.query(`
        INSERT INTO notifications (user_id, event, message, is_read, created_at)
        SELECT $1::int, $2::varchar, $3::text, FALSE, CURRENT_TIMESTAMP
        WHERE NOT EXISTS (
          SELECT 1 FROM notifications WHERE user_id = $1::int AND message = $3::text
        );
      `, [n.user, n.event, n.msg]);
    }
    console.log('[SEED] Notifications inserted.');

    await client.query('COMMIT');
    console.log('[SEED] All demonstration data successfully committed to PostgreSQL database academic_automation_db!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[SEED ERROR]', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seedData().catch(e => { console.error(e); process.exit(1); });
