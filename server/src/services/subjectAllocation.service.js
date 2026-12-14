/**
 * Subject Allocation Service (HOD Module)
 * Manages allocating subjects to faculty with conflict detection.
 */

const db = require('../config/db');
const adminConfigService = require('./adminConfig.service');
const { normalizeAcademicYear } = require('../utils/academicYear');

// In-memory fallback allocations
let fallbackAllocations = [];

async function getAllAllocations(options = {}) {
  const { academic_year, semester, section } = options;
  const normAY = normalizeAcademicYear(academic_year);
  try {
    let query = `
      SELECT 
        sa.allocation_id,
        sa.subject_id,
        s.code AS subject_code,
        s.name AS subject_name,
        COALESCE(s.course_type, 'Core') AS course_type,
        sa.faculty_id,
        COALESCE(f.name, sa.faculty_name, 'Faculty Member') AS faculty_name,
        sa.assistant_faculty_id,
        f2.name AS assistant_faculty_name,
        COALESCE(sa.role, 'Course Incharge') AS role,
        sa.academic_year,
        sa.semester,
        sa.section,
        COALESCE(s.credits, 4) AS credits,
        s.credits_display,
        COALESCE(s.is_audit, FALSE) AS is_audit,
        COALESCE(sa.created_at, NOW()) AS allocated_at
      FROM subject_allocations sa
      JOIN subjects s ON sa.subject_id = s.subject_id
      LEFT JOIN faculty f ON sa.faculty_id = f.faculty_id
      LEFT JOIN faculty f2 ON sa.assistant_faculty_id = f2.faculty_id
      WHERE 1=1
    `;
    const params = [];
    if (normAY) {
      params.push(normAY);
      query += ` AND sa.academic_year = $${params.length}`;
    }
    if (semester && String(semester).toUpperCase() !== 'ALL') {
      params.push(parseInt(semester, 10));
      query += ` AND sa.semester = $${params.length}`;
    } else if (!normAY && String(semester || '').toUpperCase() !== 'ALL') {
      const termInfo = await adminConfigService.getActiveSemesterTermInfo();
      params.push(termInfo.semesters);
      query += ` AND sa.semester = ANY($${params.length}::int[])`;
    }
    if (section && String(section).toUpperCase() !== 'ALL') {
      params.push(section);
      query += ` AND sa.section = $${params.length}`;
    }
    query += ` ORDER BY sa.academic_year DESC, sa.semester, sa.section, s.code`;

    const res = await db.query(query, params);
    if (res && res.rows) return res.rows;
  } catch (err) {
    console.warn('[Subject Allocation Service] Live query failed, falling back:', err.message);
  }

  let filtered = [...fallbackAllocations];
  if (normAY) filtered = filtered.filter(a => normalizeAcademicYear(a.academic_year) === normAY);
  if (semester && String(semester).toUpperCase() !== 'ALL') filtered = filtered.filter(a => String(a.semester) === String(semester));
  if (section && String(section).toUpperCase() !== 'ALL') filtered = filtered.filter(a => a.section === section);
  return filtered;
}

async function createAllocation(data) {
  const { 
    subject_id, 
    faculty_id, 
    assistant_faculty_id = null, 
    additional_faculty_ids = [],
    role = 'Course Incharge', 
    semester, 
    section 
  } = data;
  const academic_year = normalizeAcademicYear(data.academic_year) || '2026-2027';
  if (!subject_id || !faculty_id || !semester || !section) {
    throw new Error('subject_id, faculty_id, semester, and section are required');
  }

  // Collect all unique additional co-instructors (no cap on number of instructors for labs/courses)
  const extraIds = [];
  if (assistant_faculty_id && String(assistant_faculty_id).trim() && String(assistant_faculty_id) !== String(faculty_id)) {
    extraIds.push(String(assistant_faculty_id).trim());
  }
  if (Array.isArray(additional_faculty_ids)) {
    for (const id of additional_faculty_ids) {
      const clean = String(id || '').trim();
      if (clean && clean !== String(faculty_id) && !extraIds.includes(clean)) {
        extraIds.push(clean);
      }
    }
  }

  // Only prevent assigning the exact same faculty member twice to the same subject/sem/sec
  try {
    const conflictCheck = await db.query(
      `SELECT allocation_id, faculty_id FROM subject_allocations 
       WHERE subject_id = $1 AND faculty_id = $2 AND academic_year = $3 AND semester = $4 AND section = $5`,
      [subject_id, faculty_id, academic_year, semester, section]
    );

    if (conflictCheck.rows.length > 0) {
      throw new Error(`This faculty member is already allocated to this subject for Semester ${semester} Section ${section} in ${academic_year}`);
    }

    // Store first co-instructor in assistant_faculty_id for backward compatibility, and any 3rd/4th+ as additional Co-Instructor rows
    const primaryAssistant = extraIds.length > 0 ? extraIds[0] : null;
    const insertQuery = `
      INSERT INTO subject_allocations (subject_id, faculty_id, assistant_faculty_id, role, academic_year, semester, section)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `;
    const res = await db.query(insertQuery, [
      subject_id, 
      faculty_id, 
      primaryAssistant, 
      role, 
      academic_year, 
      semester, 
      section
    ]);

    // Insert any additional co-instructors (3rd, 4th, etc.) without restriction
    for (let i = 1; i < extraIds.length; i++) {
      const coFacId = extraIds[i];
      await db.query(
        `INSERT INTO subject_allocations (subject_id, faculty_id, assistant_faculty_id, role, academic_year, semester, section)
         VALUES ($1, $2, NULL, 'Co-Instructor', $3, $4, $5)
         ON CONFLICT (subject_id, faculty_id, academic_year, semester, section) DO NOTHING`,
        [subject_id, coFacId, academic_year, semester, section]
      );
    }

    // Sync subjects master catalog table only if not already assigned (preserve primary incharge)
    try {
      await db.query(
        `UPDATE subjects SET assigned_faculty_id = COALESCE(assigned_faculty_id, $1) WHERE subject_id = $2`,
        [faculty_id, subject_id]
      );
    } catch (syncErr) {
      console.warn('[Subject Allocation Service] sync subjects.assigned_faculty_id error:', syncErr.message);
    }
    return res.rows[0];
  } catch (err) {
    if (err.message.includes('already allocated')) throw err;
    console.warn('[Subject Allocation Service] DB insert failed, using fallback:', err.message);

    const exists = fallbackAllocations.find(a => 
      a.subject_id === Number(subject_id) && 
      String(a.faculty_id) === String(faculty_id) &&
      a.academic_year === academic_year && 
      Number(a.semester) === Number(semester) && 
      a.section === section
    );
    if (exists) {
      throw new Error(`This faculty member is already allocated to this subject for Semester ${semester} Section ${section}`);
    }

    const newAlloc = {
      allocation_id: fallbackAllocations.length + 1,
      subject_id: Number(subject_id),
      subject_code: '18CS5' + (fallbackAllocations.length + 1),
      subject_name: 'Allocated Subject',
      faculty_id: String(faculty_id),
      faculty_name: 'Faculty Member',
      assistant_faculty_id: assistant_faculty_id ? String(assistant_faculty_id) : null,
      role,
      academic_year,
      semester: Number(semester),
      section,
      credits: 4,
      allocated_at: new Date().toISOString()
    };
    fallbackAllocations.push(newAlloc);
    return newAlloc;
  }
}

async function updateAllocation(allocationId, data) {
  const { faculty_id, academic_year, semester, section } = data;
  try {
    const updateQuery = `
      UPDATE subject_allocations
      SET faculty_id = COALESCE($1, faculty_id),
          academic_year = COALESCE($2, academic_year),
          semester = COALESCE($3, semester),
          section = COALESCE($4, section)
      WHERE allocation_id = $5
      RETURNING *
    `;
    const res = await db.query(updateQuery, [faculty_id, academic_year, semester, section, allocationId]);
    if (res.rows.length > 0) return res.rows[0];
  } catch (err) {
    console.warn('[Subject Allocation Service] DB update failed, using fallback:', err.message);
  }

  const idx = fallbackAllocations.findIndex(a => String(a.allocation_id) === String(allocationId));
  if (idx !== -1) {
    if (faculty_id) fallbackAllocations[idx].faculty_id = Number(faculty_id);
    if (academic_year) fallbackAllocations[idx].academic_year = academic_year;
    if (semester) fallbackAllocations[idx].semester = Number(semester);
    if (section) fallbackAllocations[idx].section = section;
    return fallbackAllocations[idx];
  }
  return { allocation_id: allocationId, ...data };
}

async function deleteAllocation(allocationId) {
  try {
    await db.query(`DELETE FROM subject_allocations WHERE allocation_id = $1`, [allocationId]);
  } catch (err) {
    console.warn('[Subject Allocation Service] DB delete failed:', err.message);
  }
  fallbackAllocations = fallbackAllocations.filter(a => String(a.allocation_id) !== String(allocationId));
  return { success: true, message: 'Allocation deleted successfully' };
}

module.exports = {
  getAllAllocations,
  createAllocation,
  updateAllocation,
  deleteAllocation
};
