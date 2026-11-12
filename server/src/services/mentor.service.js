/**
 * Mentor Allocation Balancing Service (Person 1 - Phase 4)
 * Handles:
 * 1. Mentor-mentee distribution metrics and faculty capacities
 * 2. Capacity-constrained automated allocation algorithm
 * 3. Manual reassignment with overflow warnings
 * 4. Faculty mentee progress directory
 */

const db = require('../config/db');
const { logAuditEvent } = require('../middleware/auditLogger');

class MentorService {
  /**
   * Get overall mentor-mentee distribution overview
   */
  async getOverview() {
    // 1. Faculty with mentee counts and remaining capacities
    const facultyRes = await db.query(
      `SELECT 
         f.faculty_id,
         f.name,
         f.email,
         f.mentee_capacity,
         f.status,
         COUNT(st.usn) AS current_mentees_count,
         GREATEST(0, f.mentee_capacity - COUNT(st.usn)) AS remaining_capacity
       FROM faculty f
       LEFT JOIN students st ON f.faculty_id = st.mentor_id AND st.status != 'Inactive'
       WHERE f.status = 'Active'
       GROUP BY f.faculty_id, f.name, f.email, f.mentee_capacity, f.status
       ORDER BY f.name ASC`
    );

    // 2. Unallocated students count
    const unallocatedRes = await db.query(
      `SELECT COUNT(*) AS unallocated_count 
       FROM students 
       WHERE mentor_id IS NULL AND status != 'Inactive'`
    );

    // 3. Total active students
    const totalStudentsRes = await db.query(
      `SELECT COUNT(*) AS total_students FROM students WHERE status != 'Inactive'`
    );

    return {
      faculty: facultyRes.rows.map(f => ({
        ...f,
        current_mentees_count: parseInt(f.current_mentees_count, 10),
        remaining_capacity: parseInt(f.remaining_capacity, 10)
      })),
      unallocated_count: parseInt(unallocatedRes.rows[0].unallocated_count, 10),
      total_students: parseInt(totalStudentsRes.rows[0].total_students, 10)
    };
  }

  /**
   * Get list of students (optionally filtered by semester, section, allocation status)
   */
  async getStudents(filters = {}) {
    const { semester, section, unallocatedOnly, search } = filters;
    let query = `
      SELECT 
        st.usn,
        st.name AS student_name,
        st.semester,
        st.section,
        st.email,
        st.mentor_id,
        f.name AS mentor_name,
        st.status
      FROM students st
      LEFT JOIN faculty f ON st.mentor_id = f.faculty_id
      WHERE st.status != 'Inactive'
    `;
    const params = [];

    if (unallocatedOnly === 'true' || unallocatedOnly === true) {
      query += ` AND st.mentor_id IS NULL`;
    }

    if (semester) {
      params.push(parseInt(semester, 10));
      query += ` AND st.semester = $${params.length}`;
    }

    if (section) {
      params.push(section.toUpperCase());
      query += ` AND st.section = $${params.length}`;
    }

    if (search) {
      params.push(`%${search.trim()}%`);
      query += ` AND (st.usn ILIKE $${params.length} OR st.name ILIKE $${params.length})`;
    }

    query += ` ORDER BY st.semester ASC, st.section ASC, st.usn ASC`;

    const res = await db.query(query, params);
    return res.rows;
  }

  /**
   * Capacity-constrained automated mentor allocation algorithm (Round Robin / Greedy)
   */
  async autoAllocate(userIdentifier = 'HOD') {
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');

      // 1. Get unallocated students
      const unallocatedRes = await client.query(
        `SELECT usn FROM students WHERE mentor_id IS NULL AND status != 'Inactive' ORDER BY semester ASC, usn ASC`
      );
      const unallocatedStudents = unallocatedRes.rows;

      if (unallocatedStudents.length === 0) {
        await client.query('ROLLBACK');
        return { message: 'All students are already allocated to mentors.', allocated_count: 0 };
      }

      // 2. Get active faculty with their current load and capacity
      const facultyRes = await client.query(
        `SELECT 
           f.faculty_id,
           f.name,
           f.mentee_capacity,
           COUNT(st.usn) AS current_mentees
         FROM faculty f
         LEFT JOIN students st ON f.faculty_id = st.mentor_id AND st.status != 'Inactive'
         WHERE f.status = 'Active'
         GROUP BY f.faculty_id, f.name, f.mentee_capacity
         ORDER BY current_mentees ASC`
      );

      const facultyPool = facultyRes.rows.map(f => ({
        faculty_id: f.faculty_id,
        name: f.name,
        capacity: parseInt(f.mentee_capacity, 10),
        current: parseInt(f.current_mentees, 10)
      }));

      let allocatedCount = 0;
      const assignments = [];

      for (const st of unallocatedStudents) {
        // Find faculty with smallest current load that is below capacity
        facultyPool.sort((a, b) => a.current - b.current);
        const candidate = facultyPool.find(f => f.current < f.capacity);

        if (!candidate) {
          // All faculty capacities full!
          break;
        }

        // Assign student to this candidate
        await client.query(
          `UPDATE students SET mentor_id = $1 WHERE usn = $2`,
          [candidate.faculty_id, st.usn]
        );

        candidate.current++;
        allocatedCount++;
        assignments.push({ usn: st.usn, faculty_id: candidate.faculty_id, mentor_name: candidate.name });
      }

      await client.query('COMMIT');

      await logAuditEvent(
        userIdentifier,
        'AUTO_ALLOCATE_MENTORS',
        'students:mentors',
        null,
        { allocated_count: allocatedCount, remaining_unallocated: unallocatedStudents.length - allocatedCount }
      );

      return {
        success: true,
        allocated_count: allocatedCount,
        remaining_unallocated: unallocatedStudents.length - allocatedCount,
        assignments
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Reassign a student (or batch of students) to a faculty mentor
   */
  async reassignMentor(usns = [], facultyId = null, force = false, userIdentifier = 'HOD') {
    if (!Array.isArray(usns) || usns.length === 0) {
      throw new Error('Please select at least one student');
    }

    // If removing mentor
    if (!facultyId) {
      await db.query(
        `UPDATE students SET mentor_id = NULL WHERE usn = ANY($1::varchar[])`,
        [usns]
      );
      return { success: true, message: `Removed mentor from ${usns.length} students` };
    }

    // Verify faculty exists & capacity
    const facRes = await db.query(
      `SELECT f.*, COUNT(st.usn) AS current_count
       FROM faculty f
       LEFT JOIN students st ON f.faculty_id = st.mentor_id AND st.status != 'Inactive'
       WHERE f.faculty_id = $1
       GROUP BY f.faculty_id`,
      [facultyId]
    );

    if (facRes.rows.length === 0) {
      throw new Error('Faculty not found');
    }

    const fac = facRes.rows[0];
    const currentCount = parseInt(fac.current_count, 10);
    const capacity = parseInt(fac.mentee_capacity, 10);
    const projectedCount = currentCount + usns.length;

    if (projectedCount > capacity && !force) {
      return {
        warning: true,
        message: `Warning: Assigning ${usns.length} student(s) will exceed ${fac.name}'s capacity (${projectedCount}/${capacity}). Proceed anyway?`,
        projectedCount,
        capacity
      };
    }

    await db.query(
      `UPDATE students SET mentor_id = $1 WHERE usn = ANY($2::varchar[])`,
      [facultyId, usns]
    );

    await logAuditEvent(
      userIdentifier,
      'REASSIGN_MENTOR',
      `faculty:${facultyId}`,
      null,
      { assigned_usns: usns, faculty_id: facultyId }
    );

    return {
      success: true,
      message: `Successfully assigned ${usns.length} student(s) to ${fac.name}`
    };
  }

  /**
   * Get mentees for a specific faculty member
   */
  async getFacultyMentees(facultyId) {
    const res = await db.query(
      `SELECT 
         st.usn,
         st.name AS student_name,
         st.email,
         st.semester,
         st.section,
         st.status,
         ROUND(AVG(COALESCE(el.attendance_percentage, 0)), 1) AS overall_attendance,
         ROUND(AVG(COALESCE(el.cie_marks, 0)), 1) AS overall_cie,
         COUNT(CASE WHEN el.status LIKE 'Detained%' THEN 1 END) AS detained_subjects_count
       FROM students st
       LEFT JOIN eligibility el ON st.usn = el.usn
       WHERE st.mentor_id = $1 AND st.status != 'Inactive'
       GROUP BY st.usn, st.name, st.email, st.semester, st.section, st.status
       ORDER BY st.usn ASC`,
      [facultyId]
    );
    return res.rows;
  }
}

module.exports = new MentorService();

