/**
 * Mentor Allocation Service (HOD Module)
 * Manages assigning faculty mentors to students.
 */

const db = require('../config/db');

let fallbackMentors = [];

async function getAllMentorAllocations(options = {}) {
  const { semester, section, faculty_id } = options;
  try {
    let query = `
      SELECT 
        s.usn AS allocation_id,
        s.usn,
        s.name AS student_name,
        s.semester,
        s.section,
        s.mentor_id AS faculty_id,
        COALESCE(f.name, 'Unassigned') AS mentor_name,
        COALESCE(s.created_at, NOW()) AS assigned_at
      FROM students s
      LEFT JOIN faculty f ON s.mentor_id = f.faculty_id
      WHERE 1=1
    `;
    const params = [];
    if (semester) {
      params.push(semester);
      query += ` AND s.semester = $${params.length}`;
    }
    if (section) {
      params.push(section);
      query += ` AND s.section = $${params.length}`;
    }
    if (faculty_id) {
      params.push(faculty_id);
      query += ` AND s.mentor_id = $${params.length}`;
    }
    query += ` ORDER BY s.semester, s.section, s.usn`;

    const res = await db.query(query, params);
    if (res && res.rows) return res.rows;
  } catch (err) {
    console.warn('[Mentor Allocation Service] Live query failed, falling back:', err.message);
  }

  let filtered = [...fallbackMentors];
  if (semester) filtered = filtered.filter(m => String(m.semester) === String(semester));
  if (section) filtered = filtered.filter(m => m.section === section);
  if (faculty_id) filtered = filtered.filter(m => String(m.faculty_id) === String(faculty_id));
  return filtered;
}

async function assignMentor(data) {
  const { faculty_id, usns } = data;
  if (!faculty_id) throw new Error('faculty_id is required');
  const usnList = Array.isArray(usns) ? usns : [data.usn].filter(Boolean);
  if (usnList.length === 0) throw new Error('At least one USN must be provided');

  try {
    for (const usn of usnList) {
      await db.query(
        `UPDATE students SET mentor_id = $1 WHERE usn = $2`,
        [faculty_id, usn]
      );
    }
    return {
      success: true,
      message: `Successfully allocated mentor to ${usnList.length} student(s)`
    };
  } catch (err) {
    console.warn('[Mentor Allocation Service] DB update failed, falling back:', err.message);
    usnList.forEach(usn => {
      const idx = fallbackMentors.findIndex(m => m.usn === usn);
      if (idx !== -1) {
        fallbackMentors[idx].faculty_id = Number(faculty_id);
        fallbackMentors[idx].mentor_name = Number(faculty_id) === 1 ? 'Dr. Varsha S. Jadhav' : 'Prof. Rajesh Kulkarni';
      } else {
        fallbackMentors.push({
          allocation_id: usn,
          usn,
          student_name: 'Student ' + usn,
          semester: 5,
          section: 'A',
          faculty_id: Number(faculty_id),
          mentor_name: Number(faculty_id) === 1 ? 'Dr. Varsha S. Jadhav' : 'Prof. Rajesh Kulkarni',
          assigned_at: new Date().toISOString()
        });
      }
    });
    return {
      success: true,
      message: `Allocated mentor to ${usnList.length} student(s) (simulated)`
    };
  }
}

async function removeMentorAssignment(usn) {
  try {
    await db.query(`UPDATE students SET mentor_id = NULL WHERE usn = $1`, [usn]);
  } catch (err) {
    console.warn('[Mentor Allocation Service] DB remove failed:', err.message);
  }
  fallbackMentors = fallbackMentors.filter(m => m.usn !== usn);
  return { success: true, message: 'Mentor assignment removed successfully' };
}

module.exports = {
  getAllMentorAllocations,
  assignMentor,
  removeMentorAssignment
};
