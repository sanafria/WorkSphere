/**
 * HOD Faculty Management Service
 * Provides queries and business logic for department faculty details, subjects, and workload.
 */

const db = require('../config/db');

// Fallback faculty data if DB is unavailable
const FALLBACK_FACULTY = [];

const FALLBACK_SUBJECTS = {};

async function getDepartmentFaculty(options = {}) {
  const { search = '', department = 'Information Science & Engineering' } = options;
  try {
    const query = `
      WITH all_fac_subjects AS (
        SELECT sa.faculty_id, sa.subject_id FROM subject_allocations sa WHERE sa.faculty_id IS NOT NULL
        UNION
        SELECT sa.assistant_faculty_id AS faculty_id, sa.subject_id FROM subject_allocations sa WHERE sa.assistant_faculty_id IS NOT NULL
        UNION
        SELECT sub.assigned_faculty_id AS faculty_id, sub.subject_id FROM subjects sub WHERE sub.assigned_faculty_id IS NOT NULL
        UNION
        SELECT te.faculty_id, te.subject_id FROM timetable_entries te WHERE te.faculty_id IS NOT NULL
        UNION
        SELECT te.assistant_faculty_id AS faculty_id, te.subject_id FROM timetable_entries te WHERE te.assistant_faculty_id IS NOT NULL
      )
      SELECT 
        f.faculty_id,
        f.name,
        f.email,
        f.department,
        COALESCE(f.designation, 'Assistant Professor') AS designation,
        COALESCE(f.qualification, 'M.Tech') AS qualification,
        COALESCE(f.experience_years, 5) AS experience_years,
        COALESCE(COUNT(DISTINCT afs.subject_id), 0)::int AS allocated_subjects_count,
        COALESCE(COUNT(DISTINCT s.usn), 0)::int AS mentees_count,
        COALESCE(f.status, 'Active') AS status
      FROM faculty f
      LEFT JOIN all_fac_subjects afs ON f.faculty_id = afs.faculty_id
      LEFT JOIN students s ON f.faculty_id = s.mentor_id
      WHERE (f.department ILIKE $1 OR $1 = '')
        AND (f.name ILIKE $2 OR f.email ILIKE $2)
      GROUP BY f.faculty_id, f.name, f.email, f.department, f.designation, f.qualification, f.experience_years, f.status
      ORDER BY f.name ASC
    `;
    const res = await db.query(query, [department ? `%${department}%` : '%%', `%${search}%`]);
    if (res && res.rows) return res.rows;
  } catch (err) {
    console.warn('[HOD Faculty Service] Live DB query failed, falling back:', err.message);
  }

  return FALLBACK_FACULTY.filter(f => 
    (!search || f.name.toLowerCase().includes(search.toLowerCase()) || f.email.toLowerCase().includes(search.toLowerCase()))
  );
}

async function getFacultyById(facultyId) {
  try {
    const query = `
      SELECT 
        f.faculty_id,
        f.name,
        f.email,
        f.phone,
        f.dob,
        f.joining_date,
        f.department,
        COALESCE(f.designation, 'Assistant Professor') AS designation,
        COALESCE(f.qualification, 'M.Tech / Ph.D') AS qualification,
        COALESCE(f.experience_years, 5) AS experience_years,
        COALESCE(f.status, 'Active') AS status,
        COALESCE(COUNT(DISTINCT s.usn), 0)::int AS mentees_count
      FROM faculty f
      LEFT JOIN students s ON f.faculty_id = s.mentor_id
      WHERE f.faculty_id = $1
      GROUP BY f.faculty_id, f.name, f.email, f.phone, f.dob, f.joining_date, f.department, f.designation, f.qualification, f.experience_years, f.status
    `;
    const res = await db.query(query, [facultyId]);
    if (res.rows.length > 0) {
      const fac = res.rows[0];
      const subjects = await getFacultySubjects(facultyId);
      fac.allocated_subjects = subjects;
      fac.assigned_subjects = subjects;
      fac.allocated_subjects_count = subjects.length;
      return fac;
    }
    return null;
  } catch (err) {
    console.error('[HOD Faculty Service] getFacultyById error:', err.message);
    return null;
  }
}

async function getFacultySubjects(facultyId) {
  try {
    const query = `
      WITH combined AS (
        SELECT
          sa.subject_id,
          COALESCE(sa.semester, s.semester) AS semester,
          COALESCE(sa.section, s.section, 'A') AS section,
          COALESCE(sa.academic_year, s.academic_year, '2026-2027') AS academic_year,
          CASE WHEN sa.faculty_id = $1 THEN 'Primary' ELSE 'Assistant' END AS role_type,
          1 AS priority
        FROM subject_allocations sa
        JOIN subjects s ON sa.subject_id = s.subject_id
        WHERE sa.faculty_id = $1 OR sa.assistant_faculty_id = $1

        UNION ALL

        SELECT
          s.subject_id,
          s.semester,
          COALESCE(s.section, 'A') AS section,
          COALESCE(s.academic_year, '2026-2027') AS academic_year,
          'Primary' AS role_type,
          2 AS priority
        FROM subjects s
        WHERE s.assigned_faculty_id = $1

        UNION ALL

        SELECT
          te.subject_id,
          COALESCE(te.semester, s.semester) AS semester,
          COALESCE(te.section, s.section, 'A') AS section,
          COALESCE(te.academic_year, s.academic_year, '2026-2027') AS academic_year,
          CASE WHEN te.faculty_id = $1 THEN 'Primary' ELSE 'Assistant' END AS role_type,
          3 AS priority
        FROM timetable_entries te
        JOIN subjects s ON te.subject_id = s.subject_id
        WHERE te.faculty_id = $1 OR te.assistant_faculty_id = $1
      ),
      deduped AS (
        SELECT DISTINCT ON (subject_id)
          subject_id,
          semester,
          section,
          academic_year,
          role_type
        FROM combined
        ORDER BY subject_id,
          CASE WHEN role_type = 'Primary' THEN 0 ELSE 1 END,
          priority ASC
      )
      SELECT
        d.subject_id,
        s.code,
        s.name,
        COALESCE(s.course_type, CASE WHEN LOWER(s.name) LIKE '%lab%' THEN 'Laboratory' ELSE 'Core' END) AS course_type,
        d.semester,
        d.section,
        COALESCE(s.credits, 3) AS credits,
        CASE
          WHEN (COALESCE(s.course_type, '') = 'Laboratory' OR LOWER(s.name) LIKE '%lab%')
               AND LOWER(s.name) NOT LIKE '%minor project%'
               AND LOWER(s.name) NOT LIKE '%major project%'
               AND COALESCE(s.hours_per_week, s.credits, 1) <= 2
            THEN 6
          ELSE COALESCE(s.hours_per_week, s.credits, 3)
        END AS weekly_hours,
        d.academic_year,
        d.role_type AS assigned_role
      FROM deduped d
      JOIN subjects s ON d.subject_id = s.subject_id
      ORDER BY d.semester ASC, s.code ASC
    `;
    const res = await db.query(query, [facultyId]);
    return res.rows || [];
  } catch (err) {
    console.error('[HOD Faculty Service] getFacultySubjects error:', err.message);
    return [];
  }
}

async function getFacultyWorkload(facultyId) {
  const subjects = await getFacultySubjects(facultyId);
  const faculty = await getFacultyById(facultyId);
  const totalWeeklyHours = subjects.reduce((sum, s) => sum + (Number(s.weekly_hours) || 0), 0);
  const totalCredits = subjects.reduce((sum, s) => sum + (Number(s.credits) || 0), 0);

  return {
    faculty_id: facultyId,
    name: faculty ? faculty.name : 'Faculty Member',
    designation: faculty ? faculty.designation : 'Assistant Professor',
    total_subjects: subjects.length,
    weekly_teaching_hours: totalWeeklyHours,
    total_credits: totalCredits,
    mentees_count: faculty ? faculty.mentees_count : 0,
    allocated_subjects: subjects
  };
}

module.exports = {
  getDepartmentFaculty,
  getFacultyById,
  getFacultySubjects,
  getFacultyWorkload
};
