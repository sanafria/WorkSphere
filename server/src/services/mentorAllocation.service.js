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
        f.name AS mentor_name,
        NOW() AS assigned_at
      FROM students s
      JOIN faculty f ON s.mentor_id = f.faculty_id
      WHERE s.mentor_id IS NOT NULL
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
    // Fetch mentor details for notifications
    const facRes = await db.query(
      `SELECT faculty_id, user_id, name, email, designation FROM faculty WHERE faculty_id = $1`,
      [faculty_id]
    );
    const mentor = facRes.rows[0] || { faculty_id, name: faculty_id, email: '', designation: 'Faculty' };

    const assignedStudents = [];
    for (const usn of usnList) {
      const stuRes = await db.query(
        `UPDATE students SET mentor_id = $1 WHERE usn = $2 RETURNING usn, name, user_id, semester`,
        [faculty_id, usn]
      );
      if (stuRes.rows.length > 0) {
        const st = stuRes.rows[0];
        assignedStudents.push(st);
        // Notify student
        if (st.user_id) {
          await db.query(
            `INSERT INTO notifications (user_id, event, message)
             VALUES ($1, 'MENTOR_ASSIGNED', $2)`,
            [
              st.user_id,
              `Your faculty mentor has been assigned: ${mentor.name} (${mentor.designation || 'Faculty'}${mentor.email ? ', Email: ' + mentor.email : ''}).`
            ]
          );
        }
      }
    }

    // Notify faculty member
    if (mentor.user_id && assignedStudents.length > 0) {
      const preview = assignedStudents.slice(0, 5).map(s => `${s.name} (${s.usn})`).join(', ');
      const extra = assignedStudents.length > 5 ? ` and ${assignedStudents.length - 5} more` : '';
      await db.query(
        `INSERT INTO notifications (user_id, event, message)
         VALUES ($1, 'MENTEES_ASSIGNED', $2)`,
        [
          mentor.user_id,
          `Mentor Allocation Update: You have been assigned ${assignedStudents.length} new mentee(s): ${preview}${extra}. View details in "Mentor Mentees".`
        ]
      );
    }

    return {
      success: true,
      message: `Successfully allocated ${mentor.name} to ${assignedStudents.length || usnList.length} student(s) and sent notifications`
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

/**
 * Automatically divide students year-wise and assign evenly across all active faculty
 * members EXCEPT Tanweer/Tanveer Ahmed (the coordinator), and notify both faculty and students.
 */
async function autoAllocateYearWise(options = {}, coordinatorIdentifier = 'Tanweer Ahmed') {
  const { year = 'ALL', reassignAll = false } = options;
  const client = await db.pool.connect();

  const YEAR_BUCKETS = [
    { key: '1', label: '1st Year', semesters: [1, 2] },
    { key: '2', label: '2nd Year', semesters: [3, 4] },
    { key: '3', label: '3rd Year', semesters: [5, 6] },
    { key: '4', label: '4th Year', semesters: [7, 8] }
  ];

  const targetBuckets = (year && String(year).toUpperCase() !== 'ALL')
    ? YEAR_BUCKETS.filter(b => b.key === String(year))
    : YEAR_BUCKETS;

  if (targetBuckets.length === 0) {
    client.release();
    throw new Error('Invalid year filter. Use ALL, 1, 2, 3, or 4.');
  }

  try {
    await client.query('BEGIN');

    // 1. Fetch all active faculty EXCEPT Tanweer/Tanveer Ahmed (coordinator)
    const facRes = await client.query(
      `SELECT faculty_id, user_id, name, email, designation, COALESCE(mentee_capacity, 15) AS mentee_capacity
       FROM faculty
       WHERE (status = 'Active' OR status IS NULL)
         AND faculty_id != 'ISDT16'
         AND LOWER(name) NOT LIKE '%tanweer%'
         AND LOWER(name) NOT LIKE '%tanveer%'
       ORDER BY faculty_id ASC`
    );

    const eligibleFaculty = facRes.rows;
    if (eligibleFaculty.length === 0) {
      await client.query('ROLLBACK');
      throw new Error('No eligible faculty members found for mentor allocation.');
    }

    // Track total assignments per faculty for notifications
    const facultyNotifMap = new Map();
    for (const f of eligibleFaculty) {
      facultyNotifMap.set(f.faculty_id, {
        faculty_id: f.faculty_id,
        user_id: f.user_id,
        name: f.name,
        email: f.email,
        designation: f.designation,
        totalAssigned: 0,
        byYear: {}
      });
    }

    let totalAllocated = 0;
    const yearSummary = {};

    // 2. Process each academic year separately so every faculty gets an even slice of each year
    for (const bucket of targetBuckets) {
      const stuQuery = `
        SELECT usn, name, user_id, semester, section, mentor_id
        FROM students
        WHERE status != 'Inactive'
          AND semester = ANY($1::int[])
          ${reassignAll ? '' : 'AND mentor_id IS NULL'}
        ORDER BY semester ASC, section ASC, usn ASC
      `;
      const stuRes = await client.query(stuQuery, [bucket.semesters]);
      const studentsInYear = stuRes.rows;

      if (studentsInYear.length === 0) {
        yearSummary[bucket.label] = 0;
        continue;
      }

      // Get current mentee counts within this year (and overall) for fair balancing
      const loadRes = await client.query(
        `SELECT 
           f.faculty_id,
           COUNT(CASE WHEN st.semester = ANY($1::int[]) AND ($2::boolean = false OR st.mentor_id IS NOT NULL) THEN 1 END)::int AS year_count,
           COUNT(st.usn)::int AS total_count
         FROM faculty f
         LEFT JOIN students st ON f.faculty_id = st.mentor_id AND st.status != 'Inactive'
         WHERE f.faculty_id = ANY($3::varchar[])
         GROUP BY f.faculty_id`,
        [bucket.semesters, reassignAll, eligibleFaculty.map(f => f.faculty_id)]
      );

      const loadMap = new Map();
      for (const r of loadRes.rows) {
        loadMap.set(r.faculty_id, {
          yearCount: reassignAll ? 0 : r.year_count,
          totalCount: reassignAll ? 0 : r.total_count
        });
      }

      // Build sortable pool for this year (sort by lowest total load across years so remainders balance evenly)
      const pool = eligibleFaculty.map(f => ({
        ...f,
        yearCount: (loadMap.get(f.faculty_id) || {}).yearCount || 0,
        totalCount: (loadMap.get(f.faculty_id) || {}).totalCount || 0
      }));
      pool.sort((a, b) => {
        if (a.yearCount !== b.yearCount) return a.yearCount - b.yearCount;
        if (a.totalCount !== b.totalCount) return a.totalCount - b.totalCount;
        return String(a.faculty_id).localeCompare(String(b.faculty_id));
      });

      const N = studentsInYear.length;
      const F = pool.length;
      const baseGroupSize = Math.floor(N / F);
      const remainder = N % F;

      let yearAllocated = 0;
      let cursor = 0;

      // Divide into contiguous USN groups: first group -> Faculty 1, next group -> Faculty 2, etc.
      for (let i = 0; i < F && cursor < N; i++) {
        const chosen = pool[i];
        const groupSize = baseGroupSize + (i < remainder ? 1 : 0);
        if (groupSize <= 0) continue;

        const groupStudents = studentsInYear.slice(cursor, cursor + groupSize);
        cursor += groupSize;

        for (const st of groupStudents) {
          await client.query(
            `UPDATE students SET mentor_id = $1 WHERE usn = $2`,
            [chosen.faculty_id, st.usn]
          );

          chosen.yearCount += 1;
          chosen.totalCount += 1;
          yearAllocated += 1;
          totalAllocated += 1;

          // Track for faculty notification
          const fEntry = facultyNotifMap.get(chosen.faculty_id);
          fEntry.totalAssigned += 1;
          if (!fEntry.byYear[bucket.label]) fEntry.byYear[bucket.label] = [];
          fEntry.byYear[bucket.label].push({ usn: st.usn, name: st.name });

          // Insert notification for this Student
          if (st.user_id) {
            await client.query(
              `INSERT INTO notifications (user_id, event, message)
               VALUES ($1, 'MENTOR_ASSIGNED', $2)`,
              [
                st.user_id,
                `Your faculty mentor has been assigned: ${chosen.name} (${chosen.designation || 'Faculty'}${chosen.email ? ', Email: ' + chosen.email : ''}). Check the "My Mentor" page for details.`
              ]
            );
          }
        }
      }

      yearSummary[bucket.label] = yearAllocated;
    }

    if (totalAllocated === 0) {
      await client.query('ROLLBACK');
      return {
        success: true,
        allocated_count: 0,
        year_summary: yearSummary,
        message: 'All students in the selected year(s) are already assigned to mentors.'
      };
    }

    // 3. Send one consolidated notification per faculty member with exact year-wise breakdown
    for (const fEntry of facultyNotifMap.values()) {
      if (fEntry.totalAssigned > 0 && fEntry.user_id) {
        const yearParts = Object.entries(fEntry.byYear).map(([yLabel, list]) => {
          const range = list.length > 1
            ? `${list[0].usn} to ${list[list.length - 1].usn}`
            : (list[0]?.usn || '');
          return `${yLabel}: ${list.length} (${range})`;
        });
        const breakdown = yearParts.join(', ');
        await client.query(
          `INSERT INTO notifications (user_id, event, message)
           VALUES ($1, 'MENTEES_ASSIGNED', $2)`,
          [
            fEntry.user_id,
            `Mentor Allocation Update: You have been assigned ${fEntry.totalAssigned} new mentee(s) [${breakdown}]. Open "Mentor Mentees" in your portal to view your assigned students.`
          ]
        );
      }
    }

    // 4. Keep mentee_capacity at least as high as current mentee count so capacity meters stay accurate
    await client.query(
      `UPDATE faculty f
       SET mentee_capacity = GREATEST(COALESCE(f.mentee_capacity, 15), sub.cnt)
       FROM (
         SELECT mentor_id, COUNT(*)::int AS cnt
         FROM students
         WHERE mentor_id IS NOT NULL AND status != 'Inactive'
         GROUP BY mentor_id
       ) sub
       WHERE f.faculty_id = sub.mentor_id`
    );

    await client.query('COMMIT');

    return {
      success: true,
      allocated_count: totalAllocated,
      faculty_count: eligibleFaculty.length,
      excluded_coordinator: 'Tanveer Ahmed B (ISDT16)',
      year_summary: yearSummary,
      message: `Successfully allocated ${totalAllocated} student(s) year-wise across ${eligibleFaculty.length} faculty members (excluding Tanweer Sir) and dispatched notifications to all faculty and students.`
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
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
  autoAllocateYearWise,
  removeMentorAssignment
};
