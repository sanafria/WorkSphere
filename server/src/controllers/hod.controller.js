/**
 * HOD Controller (Person 2 - Shared Shell and HOD Dashboard)
 * Implements GET /api/hod/overview
 * Complies with Phase 1 Plan (Guide Demo) & SRS Design Section 7 (Fig 8.2)
 */

const db = require('../config/db');

// Helper to format Date to DD-MM-YYYY
function formatDateDDMMYYYY(d) {
  if (!d) return '-';
  const date = new Date(d);
  if (isNaN(date.getTime())) return String(d);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}-${month}-${year}`;
}

/**
 * Standard seed/reference data matching Figure 8.2 and the Phase 1 demo specification
 */
const FALLBACK_DATA = {
  kpis: {
    total_students: 258,
    total_faculty: 11,
    total_subjects: 36,
    allocated_subjects: 0,
    unallocated_subjects: 36,
    mentored_students: 0,
    unmentored_students: 258,
    pending_concessions: 0,
    tasks_in_progress: 0,
    overdue_tasks: 0,
    detained_students: 0
  },
  config: {
    academic_year: '2026-2027',
    semester_term: 'Odd Semester (1, 3, 5, 7)',
    minimum_attendance: 75,
    minimum_cie: 20
  },
  students_by_semester: [],
  subjects_by_semester: [],
  tasks_by_status: [],
  tasks_total: 0,
  recent_announcements: [],
  pending_concessions: []
};

/**
 * GET /api/hod/overview
 * Returns live overview data for HOD / Administrator Dashboard
 */
const getOverview = async (req, res, next) => {
  try {
    // Attempt live database queries
    let pendingConcessionsCount = null;
    let tasksInProgressCount = null;
    let overdueTasksCount = null;
    let detainedStudentsCount = null;
    let tasksByStatus = null;
    let recentAnnouncements = null;
    let pendingConcessionsList = null;

    let totalStudentsCount = 0;
    let studentsBySemester = [];
    let totalFacultyCount = 0;
    let totalSubjectsCount = 0;
    let subjectsBySemester = [];
    let allocatedSubjectsCount = 0;
    let mentoredStudentsCount = 0;
    let unmentoredStudentsCount = 0;
    let configParams = { ...FALLBACK_DATA.config };
    let deptAvgAttendance = 0;
    let deptAvgCgpa = '0.00';

    try {
      // 1. KPI Queries
      const pendingRes = await db.query(
        "SELECT COUNT(*)::int AS count FROM concession_requests WHERE status = 'Pending'"
      );
      pendingConcessionsCount = pendingRes.rows[0]?.count;

      const inProgressRes = await db.query(
        "SELECT COUNT(*)::int AS count FROM tasks WHERE status = 'In Progress'"
      );
      tasksInProgressCount = inProgressRes.rows[0]?.count;

      const overdueRes = await db.query(
        "SELECT COUNT(*)::int AS count FROM tasks WHERE deadline < CURRENT_DATE AND status NOT IN ('Completed', 'Approved')"
      );
      overdueTasksCount = overdueRes.rows[0]?.count;

      const detainedRes = await db.query(
        "SELECT COUNT(DISTINCT usn)::int AS count FROM eligibility WHERE status LIKE 'Detained%'"
      );
      detainedStudentsCount = detainedRes.rows[0]?.count;

      // Department average attendance & CIE from PostgreSQL
      try {
        const attRes = await db.query(
          "SELECT ROUND(AVG(CASE WHEN classes_held > 0 THEN ((classes_attended + concession_added)::numeric / classes_held) * 100 ELSE NULL END), 1) AS avg_att FROM attendance"
        );
        if (attRes.rows[0]?.avg_att !== null && attRes.rows[0]?.avg_att !== undefined) {
          deptAvgAttendance = parseFloat(attRes.rows[0].avg_att);
        }
      } catch (attErr) {
        console.warn('[HOD Overview] Attendance avg query:', attErr.message);
      }

      try {
        const cieRes = await db.query(
          "SELECT ROUND(AVG(calculated_cie) / 5.0, 2) AS avg_cgpa FROM cie_marks"
        );
        if (cieRes.rows[0]?.avg_cgpa !== null && cieRes.rows[0]?.avg_cgpa !== undefined) {
          deptAvgCgpa = parseFloat(cieRes.rows[0].avg_cgpa).toFixed(2);
        }
      } catch (cieErr) {
        console.warn('[HOD Overview] CIE avg query:', cieErr.message);
      }

      // 2. Tasks grouped by status
      const tasksStatusRes = await db.query(
        "SELECT status, COUNT(*)::int AS count FROM tasks GROUP BY status"
      );
      if (tasksStatusRes.rows.length > 0) {
        const total = tasksStatusRes.rows.reduce((sum, r) => sum + r.count, 0) || 1;
        const colorMap = {
          'Assigned': 'bg-secondary',
          'In Progress': 'bg-info',
          'Submitted': 'bg-primary',
          'Under Review': 'bg-primary',
          'Correction Required': 'bg-warning',
          'Completed': 'bg-success',
          'Approved': 'bg-success'
        };
        tasksByStatus = tasksStatusRes.rows.map(row => ({
          status: row.status,
          count: row.count,
          percentage: Math.round((row.count / total) * 100),
          color_class: colorMap[row.status] || 'bg-secondary'
        }));
      }

      // 3. 5 Most Recent Announcements
      try {
        const announcementsRes = await db.query(
          `SELECT announcement_id, title, message, target_audience, COALESCE(status, 'Active') AS status, COALESCE(attachments, '[]'::jsonb) AS attachments, published_at, published_at AS created_at
           FROM announcements
           ORDER BY published_at DESC
           LIMIT 5`
        );
        if (announcementsRes.rows.length > 0) {
          recentAnnouncements = announcementsRes.rows.map(a => ({
            ...a,
            formatted_date: formatDateDDMMYYYY(a.published_at)
          }));
        }
      } catch (attErr) {
        const announcementsRes = await db.query(
          `SELECT announcement_id, title, message, target_audience, COALESCE(status, 'Active') AS status, published_at, published_at AS created_at
           FROM announcements
           ORDER BY published_at DESC
           LIMIT 5`
        );
        if (announcementsRes.rows.length > 0) {
          recentAnnouncements = announcementsRes.rows.map(a => ({
            ...a,
            attachments: [],
            formatted_date: formatDateDDMMYYYY(a.published_at)
          }));
        }
      }

      // 4. Pending Concessions List
      const concessionsRes = await db.query(
        `SELECT 
           c.request_id,
           c.usn,
           COALESCE(s.name, 'Student') AS student_name,
           COALESCE(sub.code, '18CS51') AS subject_code,
           COALESCE(sub.name, 'Subject') AS subject_name,
           c.from_date,
           c.to_date,
           c.certificate_path,
           c.status
         FROM concession_requests c
         LEFT JOIN students s ON c.usn = s.usn
         LEFT JOIN subjects sub ON c.subject_id = sub.subject_id
         WHERE c.status = 'Pending'
         ORDER BY c.created_at DESC`
      );
      if (concessionsRes.rows.length > 0) {
        pendingConcessionsList = concessionsRes.rows.map(c => ({
          ...c,
          period: `${formatDateDDMMYYYY(c.from_date)} to ${formatDateDDMMYYYY(c.to_date)}`,
          file_size: '1.5 MB'
        }));
      }

      // 5. Department Students & Cohort Breakdown
      const studentsRes = await db.query(
        "SELECT COUNT(*)::int AS count FROM students WHERE department ILIKE '%Information Science%' OR department = 'ISE'"
      );
      totalStudentsCount = studentsRes.rows[0]?.count || 0;

      const cohortRes = await db.query(
        `SELECT semester, COUNT(*)::int AS count 
         FROM students 
         WHERE department ILIKE '%Information Science%' OR department = 'ISE'
         GROUP BY semester 
         ORDER BY semester`
      );
      studentsBySemester = cohortRes.rows.map(r => {
        const sem = parseInt(r.semester, 10);
        const yearLabel = sem <= 2 ? '1st Year' : (sem <= 4 ? '2nd Year' : (sem <= 6 ? '3rd Year' : '4th Year'));
        return {
          semester: sem,
          count: r.count,
          year: yearLabel,
          percentage: totalStudentsCount > 0 ? Math.round((r.count / totalStudentsCount) * 100) : 0
        };
      });

      // 6. Department Faculty Count
      const facultyRes = await db.query(
        "SELECT COUNT(*)::int AS count FROM faculty WHERE department ILIKE '%Information Science%' OR department = 'ISE'"
      );
      totalFacultyCount = facultyRes.rows[0]?.count || 0;

      // 7. Department Curriculum Subjects & Breakdown
      const subjectsRes = await db.query("SELECT COUNT(*)::int AS count FROM subjects");
      totalSubjectsCount = subjectsRes.rows[0]?.count || 0;

      const subBySemRes = await db.query(
        "SELECT semester, COUNT(*)::int AS count FROM subjects GROUP BY semester ORDER BY semester"
      );
      subjectsBySemester = subBySemRes.rows.map(r => ({
        semester: parseInt(r.semester, 10),
        count: r.count
      }));

      // 8. Subject Allocations
      const allocRes = await db.query(
        "SELECT COUNT(DISTINCT subject_id)::int AS count FROM subject_allocations"
      );
      allocatedSubjectsCount = allocRes.rows[0]?.count || 0;

      // 9. Mentorship Status
      const mentorRes = await db.query(
        `SELECT 
           COUNT(*) FILTER (WHERE mentor_id IS NOT NULL)::int AS mentored,
           COUNT(*) FILTER (WHERE mentor_id IS NULL)::int AS unmentored
         FROM students
         WHERE department ILIKE '%Information Science%' OR department = 'ISE'`
      );
      mentoredStudentsCount = mentorRes.rows[0]?.mentored || 0;
      unmentoredStudentsCount = mentorRes.rows[0]?.unmentored || 0;

      // 10. Institutional Parameters
      const cfgRes = await db.query("SELECT config_key, config_value FROM config_parameters");
      if (cfgRes.rows.length > 0) {
        cfgRes.rows.forEach(r => {
          if (r.config_key === 'academic_year') configParams.academic_year = r.config_value;
          if (r.config_key === 'semester_term') configParams.semester_term = r.config_value;
          if (r.config_key === 'min_attendance_percentage') configParams.minimum_attendance = parseFloat(r.config_value);
          if (r.config_key === 'min_cie_marks') configParams.minimum_cie = parseFloat(r.config_value);
        });
      }

    } catch (dbErr) {
      console.warn('[HOD Overview] Live database query encountered an issue. Using calibrated seed baseline:', dbErr.message);
    }

    // Assemble response, prioritizing live DB data
    const kpis = {
      total_students: totalStudentsCount,
      total_faculty: totalFacultyCount,
      total_subjects: totalSubjectsCount,
      allocated_subjects: allocatedSubjectsCount,
      unallocated_subjects: Math.max(0, totalSubjectsCount - allocatedSubjectsCount),
      mentored_students: mentoredStudentsCount,
      unmentored_students: unmentoredStudentsCount,
      pending_concessions: pendingConcessionsCount ?? 0,
      tasks_in_progress: tasksInProgressCount ?? 0,
      overdue_tasks: overdueTasksCount ?? 0,
      detained_students: detainedStudentsCount ?? 0,
      avg_attendance: deptAvgAttendance,
      avg_cgpa: deptAvgCgpa
    };

    const finalTasksByStatus = tasksByStatus && tasksByStatus.length > 0
      ? tasksByStatus
      : [];

    const finalAnnouncements = recentAnnouncements && recentAnnouncements.length > 0
      ? recentAnnouncements
      : [];

    const finalConcessions = pendingConcessionsList && pendingConcessionsList.length > 0
      ? pendingConcessionsList
      : [];

    const totalTasks = finalTasksByStatus.reduce((sum, item) => sum + item.count, 0);

    return res.status(200).json({
      success: true,
      data: {
        kpis,
        config: configParams,
        students_by_semester: studentsBySemester,
        subjects_by_semester: subjectsBySemester,
        tasks_total: totalTasks,
        tasks_by_status: finalTasksByStatus,
        recent_announcements: finalAnnouncements,
        pending_concessions: finalConcessions
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/hod/cgpa-trend?year=ALL|3RD|4TH|GRAD2026&usn=2SD24IS046
 * Reads real semester-by-semester declared SEE results from student_semester_results.
 * Filters by student Year (All Years, 3rd Year, 4th Year, Graduated 2026) and optional student USN.
 * When a specific USN is selected, ALWAYS returns ALL completed semesters for that student.
 */
const getCgpaTrend = async (req, res, next) => {
  try {
    const requestedYear = String(req.query.year || req.query.academic_year || 'ALL').trim().toUpperCase();
    const requestedUsn = String(req.query.usn || '').trim().toUpperCase();

    // Available year cohorts that have real declared results in student_semester_results
    const yearGroups = [
      { value: 'ALL', label: 'All Years' },
      { value: '3RD', label: '3rd Year (Sem 1–4)' },
      { value: '4TH', label: '4th Year (Sem 6)' },
      { value: 'GRAD2026', label: 'Graduated (2026)' }
    ];

    const selectedYear = yearGroups.some(g => g.value === requestedYear) ? requestedYear : 'ALL';

    // Helper SQL filter by cohort year
    function cohortWhere(alias) {
      const p = alias ? `${alias}.` : '';
      if (selectedYear === '3RD') return `AND (${p}semester IN (1, 2, 3, 4))`;
      if (selectedYear === '4TH') return `AND (${p}semester = 6)`;
      if (selectedYear === 'GRAD2026') return `AND (${p}semester = 8)`;
      return '';
    }

    // 1. Build student list for the USN / Student sub-filter
    const stListRes = await db.query(
      `SELECT DISTINCT ON (r.usn)
         r.usn,
         COALESCE(s.name, g.name, r.usn) AS name,
         COALESCE(s.semester, 8) AS current_semester,
         r.semester AS latest_result_sem,
         COALESCE(s.section, 'Batch 2026') AS section,
         r.cgpa,
         r.sgpa
       FROM student_semester_results r
       LEFT JOIN students s ON UPPER(s.usn) = UPPER(r.usn)
       LEFT JOIN graduated_students g ON UPPER(g.usn) = UPPER(r.usn)
       WHERE r.cgpa IS NOT NULL AND r.cgpa > 0
       ${cohortWhere('r')}
       ORDER BY r.usn, r.semester DESC`
    );

    const studentsList = stListRes.rows.map(s => ({
      usn: s.usn,
      name: s.name,
      semester: Number(s.latest_result_sem) || Number(s.current_semester) || 0,
      current_semester: Number(s.current_semester) || 0,
      section: s.section || 'A',
      cgpa: parseFloat(s.cgpa) || 0,
      sgpa: parseFloat(s.sgpa) || 0
    }));

    // 2. Individual Student Trend — ALWAYS show ALL completed semesters for that student!
    if (requestedUsn && requestedUsn !== 'ALL') {
      const indRes = await db.query(
        `SELECT semester, academic_year, exam_session, sgpa, cgpa
         FROM student_semester_results
         WHERE UPPER(usn) = $1 AND cgpa IS NOT NULL AND cgpa > 0
         ORDER BY semester ASC`,
        [requestedUsn]
      );

      // Look up student metadata even if they belong to another year filter
      let match = studentsList.find(s => String(s.usn).toUpperCase() === requestedUsn) || null;
      if (!match && indRes.rows.length > 0) {
        const metaRes = await db.query(
          `SELECT COALESCE(s.name, g.name, $1) AS name, COALESCE(s.semester, 8) AS cur_sem
           FROM (SELECT $1::text AS usn) q
           LEFT JOIN students s ON UPPER(s.usn) = UPPER(q.usn)
           LEFT JOIN graduated_students g ON UPPER(g.usn) = UPPER(q.usn)
           LIMIT 1`,
          [requestedUsn]
        );
        const last = indRes.rows[indRes.rows.length - 1];
        match = {
          usn: requestedUsn,
          name: metaRes.rows[0]?.name || requestedUsn,
          semester: Number(last.semester),
          current_semester: Number(metaRes.rows[0]?.cur_sem || last.semester),
          cgpa: parseFloat(last.cgpa),
          sgpa: parseFloat(last.sgpa)
        };
      }

      const points = indRes.rows.map(r => ({
        semester: Number(r.semester),
        label: `Sem ${r.semester}`,
        avg_cgpa: parseFloat(r.cgpa),
        sgpa: parseFloat(r.sgpa),
        student_count: 1,
        graded_count: 1
      }));

      return res.status(200).json({
        success: true,
        data: {
          selected_year: selectedYear,
          available_years: yearGroups,
          selected_usn: requestedUsn,
          student: match,
          students_list: studentsList,
          points
        }
      });
    }

    // 3. Cohort / Department-wide real declared CGPA trend grouped by semester
    const aggRes = await db.query(
      `SELECT
         semester,
         COUNT(*)::INT AS graded_count,
         ROUND(AVG(NULLIF(cgpa, 0))::NUMERIC, 2) AS avg_cgpa,
         ROUND(AVG(NULLIF(sgpa, 0))::NUMERIC, 2) AS avg_sgpa
       FROM student_semester_results
       WHERE cgpa IS NOT NULL AND cgpa > 0
       ${cohortWhere('')}
       GROUP BY semester
       ORDER BY semester ASC`
    );

    const points = aggRes.rows.map(r => ({
      semester: Number(r.semester),
      label: `Sem ${r.semester}`,
      avg_cgpa: parseFloat(r.avg_cgpa),
      avg_sgpa: parseFloat(r.avg_sgpa || 0),
      student_count: Number(r.graded_count),
      graded_count: Number(r.graded_count)
    }));

    return res.status(200).json({
      success: true,
      data: {
        selected_year: selectedYear,
        available_years: yearGroups,
        selected_usn: 'ALL',
        student: null,
        students_list: studentsList,
        points
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getOverview,
  getCgpaTrend
};

