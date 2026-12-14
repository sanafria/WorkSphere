/**
 * Database Seeder for All Uploaded Spreadsheets:
 * 1. Faculty ISDT17 (Prof. Vasudev K Parvati) + external service-dept instructors
 * 2. All 2025-26 Odd/Even & 2026-27 Odd subjects + subject_allocations
 * 3. AY 2025-26 BE / M.Tech / MBA Graduation List (771 students across branches)
 * 4. Historical 2025-26 Timetable Slots
 * 5. LinkedIn Career Timelines across all faculty
 *
 * Run when PostgreSQL is live: `node db/seed_from_spreadsheets.js`
 */

const bcrypt = require('bcrypt');
const db = require('../src/config/db');
const {
  GRADUATED_2025_26,
  SUBJECT_ALLOTMENTS_SEED,
  TIMETABLE_2025_26_SEED
} = require('../src/data/spreadsheetSeeds');
const facultyTimelineService = require('../src/services/facultyTimeline.service');

async function seedAllFromSpreadsheets() {
  const ensureSchema = require('../src/config/db');
  if (typeof ensureSchema === 'object' && ensureSchema.pool) {
    // ensure schema columns ready
  }

  const client = await db.pool.connect();
  const defaultHash = await bcrypt.hash('dev123', 10);

  try {
    await client.query('BEGIN');

    // 1. Ensure ISDT17 (Prof. Vasudev K Parvati) exists
    const isdt17Email = 'vkparvati@sdmcet.ac.in';
    let uid17;
    const u17 = await client.query(`SELECT user_id FROM users WHERE identifier = 'ISDT17' OR email = $1 LIMIT 1`, [isdt17Email]);
    if (u17.rows.length > 0) {
      uid17 = u17.rows[0].user_id;
    } else {
      const ins = await client.query(
        `INSERT INTO users (identifier, name, email, password_hash, role, is_active)
         VALUES ('ISDT17', 'Prof. Vasudev K Parvati', $1, $2, 'faculty', TRUE)
         RETURNING user_id`,
        [isdt17Email, defaultHash]
      );
      uid17 = ins.rows[0].user_id;
    }
    await client.query(
      `INSERT INTO faculty (faculty_id, user_id, name, email, department, designation, qualification, experience_years, joining_date, status)
       VALUES ('ISDT17', $1, 'Prof. Vasudev K Parvati', $2, 'Information Science & Engineering', 'Assistant Professor', 'B.E., M.Tech', 20, 'Aug 2006', 'Active')
       ON CONFLICT (faculty_id) DO NOTHING`,
      [uid17, isdt17Email]
    );

    // 2. Seed all subjects & subject_allocations (2025-2026 & 2026-2027)
    let subjectsUpserted = 0;
    for (const s of SUBJECT_ALLOTMENTS_SEED) {
      for (let i = 0; i < (s.faculty_ids || []).length; i++) {
        const fid = s.faculty_ids[i];
        const fname = (s.faculty_names && s.faculty_names[i]) || s.primary_faculty_name || fid;
        const fc = await client.query(`SELECT faculty_id FROM faculty WHERE faculty_id = $1 LIMIT 1`, [fid]);
        if (fc.rows.length === 0) {
          const mail = `${fid.toLowerCase().replace(/[^a-z0-9]/g, '')}@sdmcet.ac.in`;
          let eUid;
          const uCheck = await client.query(`SELECT user_id FROM users WHERE identifier = $1 OR email = $2 LIMIT 1`, [fid, mail]);
          if (uCheck.rows.length > 0) eUid = uCheck.rows[0].user_id;
          else {
            const uIns = await client.query(
              `INSERT INTO users (identifier, name, email, password_hash, role, is_active)
               VALUES ($1, $2, $3, $4, 'faculty', TRUE) RETURNING user_id`,
              [fid, fname, mail, defaultHash]
            );
            eUid = uIns.rows[0].user_id;
          }
          await client.query(
            `INSERT INTO faculty (faculty_id, user_id, name, email, department, designation, status)
             VALUES ($1, $2, $3, $4, $5, 'External / Service Dept Faculty', 'Active')
             ON CONFLICT (faculty_id) DO NOTHING`,
            [fid, eUid, fname, mail, s.faculty_dept || 'Other Department']
          );
        }
      }

      const subRes = await client.query(
        `INSERT INTO subjects (
          code, name, semester, section, credits, credits_display, is_audit, hours_per_week,
          academic_year, course_type, program_level, see_duration_hrs, see_max_marks,
          faculty_dept, registered_students_count, assigned_faculty_id
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
        ON CONFLICT (code, semester, section, course_type, academic_year)
        DO UPDATE SET
          name = EXCLUDED.name,
          credits = EXCLUDED.credits,
          credits_display = EXCLUDED.credits_display,
          is_audit = EXCLUDED.is_audit,
          hours_per_week = EXCLUDED.hours_per_week,
          see_duration_hrs = COALESCE(EXCLUDED.see_duration_hrs, subjects.see_duration_hrs),
          see_max_marks = COALESCE(EXCLUDED.see_max_marks, subjects.see_max_marks),
          faculty_dept = COALESCE(EXCLUDED.faculty_dept, subjects.faculty_dept),
          registered_students_count = COALESCE(EXCLUDED.registered_students_count, subjects.registered_students_count),
          assigned_faculty_id = COALESCE(EXCLUDED.assigned_faculty_id, subjects.assigned_faculty_id)
        RETURNING subject_id`,
        [
          s.code, s.name, s.semester, s.section, s.credits, s.credits_display,
          Boolean(s.is_audit), s.hours_per_week, s.academic_year, s.course_type,
          s.program_level || 'UG', s.see_duration_hrs, s.see_max_marks,
          s.faculty_dept, s.registered_students_count, s.assigned_faculty_id
        ]
      );
      const subId = subRes.rows[0].subject_id;
      subjectsUpserted++;

      if (s.assigned_faculty_id) {
        const asstId = (s.faculty_ids && s.faculty_ids[1]) ? s.faculty_ids[1] : null;
        const existAlloc = await client.query(
          `SELECT allocation_id FROM subject_allocations WHERE subject_id = $1 AND academic_year = $2 AND section = $3 LIMIT 1`,
          [subId, s.academic_year, s.section]
        );
        if (existAlloc.rows.length === 0) {
          await client.query(
            `INSERT INTO subject_allocations (subject_id, faculty_id, assistant_faculty_id, semester, section, academic_year, role, faculty_name, faculty_dept)
             VALUES ($1,$2,$3,$4,$5,$6,'Course Incharge',$7,$8)`,
            [subId, s.assigned_faculty_id, asstId, s.semester, s.section, s.academic_year, s.primary_faculty_name, s.faculty_dept]
          );
        }
      }
    }

    // 3. Seed AY 2025-26 Graduation List (771 students)
    let gradUpserted = 0;
    for (const g of GRADUATED_2025_26) {
      await client.query(
        `INSERT INTO graduated_students (sl_no, usn, name, email, department, branch, program_level, graduation_year, academic_year, section, final_cgpa)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
         ON CONFLICT (usn) DO UPDATE SET
           sl_no = COALESCE(EXCLUDED.sl_no, graduated_students.sl_no),
           branch = EXCLUDED.branch,
           program_level = EXCLUDED.program_level,
           final_cgpa = EXCLUDED.final_cgpa`,
        [g.sl_no, g.usn, g.name, g.email, g.department, g.branch, g.program_level, g.graduation_year, g.academic_year, g.section, g.final_cgpa]
      );
      gradUpserted++;
    }

    // 4. Seed 2025-26 Historical Timetable Slots (only if none exist for 2025-2026)
    const ttExist = await client.query(`SELECT COUNT(*)::int AS cnt FROM timetable_entries WHERE academic_year = '2025-2026'`);
    let ttInserted = 0;
    if ((ttExist.rows[0]?.cnt || 0) === 0) {
      for (const slot of TIMETABLE_2025_26_SEED) {
        const subRow = await client.query(
          `SELECT subject_id FROM subjects WHERE code = $1 AND academic_year = '2025-2026' LIMIT 1`,
          [slot.subject_code]
        );
        if (subRow.rows.length > 0) {
          await client.query(
            `INSERT INTO timetable_entries
              (semester, section, subject_id, faculty_id, assistant_faculty_id, batch, day_of_week, start_time, end_time, time_slot, room_number, academic_year, is_published, faculty_name, assistant_name)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'2025-2026',TRUE,$12,$13)`,
            [
              slot.semester, slot.section, subRow.rows[0].subject_id,
              slot.faculty_id, slot.assistant_faculty_id, slot.batch,
              slot.day_of_week, slot.start_time, slot.end_time, slot.time_slot,
              slot.room_number, slot.faculty_name, slot.assistant_name
            ]
          );
          ttInserted++;
        }
      }
    }

    await client.query('COMMIT');

    // 5. Seed LinkedIn career timelines for all faculty rows
    const facRows = await db.query(`SELECT * FROM faculty`);
    for (const f of (facRows.rows || [])) {
      await facultyTimelineService.getFacultyTimeline(f.faculty_id, f);
    }

    console.log(`[Spreadsheet Seed Complete] Subjects: ${subjectsUpserted}, Graduated: ${gradUpserted}, 2025-26 Timetable Slots: ${ttInserted}`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

if (require.main === module) {
  seedAllFromSpreadsheets()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}

module.exports = { seedAllFromSpreadsheets };
