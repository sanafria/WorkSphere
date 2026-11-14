/**
 * Faculty Workload Service (HOD Module)
 * Computes teaching workloads, contact hours, and section distributions.
 */

const db = require('../config/db');

const FALLBACK_WORKLOAD = [];

async function getDepartmentWorkload() {
  try {
    const query = `
      SELECT 
        f.faculty_id,
        f.name,
        COALESCE(f.designation, 'Assistant Professor') AS designation,
        COALESCE(COUNT(DISTINCT sa.allocation_id), 0)::int AS total_subjects,
        COALESCE(SUM(COALESCE(s.hours_per_week, s.credits, 4)), 0)::int AS weekly_hours,
        COALESCE(COUNT(DISTINCT st.usn), 0)::int AS mentees_count,
        json_agg(
          json_build_object(
            'allocation_id', sa.allocation_id,
            'code', s.code,
            'name', s.name,
            'semester', sa.semester,
            'section', sa.section,
            'credits', COALESCE(s.credits, 4),
            'weekly_hours', COALESCE(s.hours_per_week, s.credits, 4)
          )
        ) FILTER (WHERE sa.allocation_id IS NOT NULL) AS subjects
      FROM faculty f
      LEFT JOIN subject_allocations sa ON f.faculty_id = sa.faculty_id
      LEFT JOIN subjects s ON sa.subject_id = s.subject_id
      LEFT JOIN students st ON f.faculty_id = st.mentor_id
      GROUP BY f.faculty_id, f.name, f.designation
      ORDER BY f.name ASC
    `;
    const res = await db.query(query);
    if (res && res.rows) {
      return res.rows.map(row => {
        const weekly = Number(row.weekly_hours) || 0;
        let status = 'Optimal';
        if (weekly > 16) status = 'Overloaded';
        else if (weekly < 8) status = 'Underloaded';
        return {
          faculty_id: row.faculty_id,
          name: row.name,
          designation: row.designation,
          total_subjects: row.total_subjects,
          weekly_hours: weekly,
          lab_hours: Math.floor(weekly * 0.3),
          total_contact_hours: weekly + Math.floor(weekly * 0.3),
          mentees_count: row.mentees_count,
          subjects: row.subjects || [],
          status
        };
      });
    }
  } catch (err) {
    console.warn('[Faculty Workload Service] DB query failed, falling back:', err.message);
  }

  return FALLBACK_WORKLOAD;
}

module.exports = {
  getDepartmentWorkload
};
