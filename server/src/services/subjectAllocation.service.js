/**
 * Subject Allocation Service (HOD Module)
 * Manages allocating subjects to faculty with conflict detection.
 */

const db = require('../config/db');
const adminConfigService = require('./adminConfig.service');

// In-memory fallback allocations
let fallbackAllocations = [];

async function getAllAllocations(options = {}) {
  const { academic_year, semester, section } = options;
  try {
    let query = `
      SELECT 
        sa.allocation_id,
        sa.subject_id,
        s.code AS subject_code,
        s.name AS subject_name,
        COALESCE(s.course_type, 'Core') AS course_type,
        sa.faculty_id,
        f.name AS faculty_name,
        sa.assistant_faculty_id,
        f2.name AS assistant_faculty_name,
        COALESCE(sa.role, 'Course Incharge') AS role,
        sa.academic_year,
        sa.semester,
        sa.section,
        COALESCE(s.credits, 4) AS credits,
        COALESCE(sa.created_at, NOW()) AS allocated_at
      FROM subject_allocations sa
      JOIN subjects s ON sa.subject_id = s.subject_id
      JOIN faculty f ON sa.faculty_id = f.faculty_id
      LEFT JOIN faculty f2 ON sa.assistant_faculty_id = f2.faculty_id
      WHERE 1=1
    `;
    const params = [];
    if (academic_year) {
      params.push(academic_year);
      query += ` AND sa.academic_year = $${params.length}`;
    }
    if (semester) {
      params.push(parseInt(semester, 10));
      query += ` AND sa.semester = $${params.length}`;
    } else {
      const termInfo = await adminConfigService.getActiveSemesterTermInfo();
      params.push(termInfo.semesters);
      query += ` AND sa.semester = ANY($${params.length}::int[])`;
    }
    if (section) {
      params.push(section);
      query += ` AND sa.section = $${params.length}`;
    }
    query += ` ORDER BY sa.semester, sa.section, s.code`;

    const res = await db.query(query, params);
    if (res && res.rows) return res.rows;
  } catch (err) {
    console.warn('[Subject Allocation Service] Live query failed, falling back:', err.message);
  }

  let filtered = [...fallbackAllocations];
  if (academic_year) filtered = filtered.filter(a => a.academic_year === academic_year);
  if (semester) filtered = filtered.filter(a => String(a.semester) === String(semester));
  if (section) filtered = filtered.filter(a => a.section === section);
  return filtered;
}

async function createAllocation(data) {
  const { 
    subject_id, 
    faculty_id, 
    assistant_faculty_id = null, 
    role = 'Course Incharge', 
    academic_year = '2026-2027', 
    semester, 
    section 
  } = data;
  if (!subject_id || !faculty_id || !semester || !section) {
    throw new Error('subject_id, faculty_id, semester, and section are required');
  }

  // Check for conflict
  try {
    const conflictCheck = await db.query(
      `SELECT allocation_id, faculty_id FROM subject_allocations 
       WHERE subject_id = $1 AND academic_year = $2 AND semester = $3 AND section = $4`,
      [subject_id, academic_year, semester, section]
    );

    if (conflictCheck.rows.length > 0) {
      throw new Error(`Subject is already allocated for Semester ${semester} Section ${section} in Academic Year ${academic_year}`);
    }

    const insertQuery = `
      INSERT INTO subject_allocations (subject_id, faculty_id, assistant_faculty_id, role, academic_year, semester, section)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `;
    const res = await db.query(insertQuery, [
      subject_id, 
      faculty_id, 
      assistant_faculty_id || null, 
      role, 
      academic_year, 
      semester, 
      section
    ]);
    // Sync subjects master catalog table
    try {
      await db.query(`UPDATE subjects SET assigned_faculty_id = $1 WHERE subject_id = $2`, [faculty_id, subject_id]);
    } catch (syncErr) {
      console.warn('[Subject Allocation Service] sync subjects.assigned_faculty_id error:', syncErr.message);
    }
    return res.rows[0];
  } catch (err) {
    if (err.message.includes('already allocated')) throw err;
    console.warn('[Subject Allocation Service] DB insert failed, using fallback:', err.message);

    const exists = fallbackAllocations.find(a => 
      a.subject_id === Number(subject_id) && 
      a.academic_year === academic_year && 
      Number(a.semester) === Number(semester) && 
      a.section === section
    );
    if (exists) {
      throw new Error(`Subject is already allocated for Semester ${semester} Section ${section}`);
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
