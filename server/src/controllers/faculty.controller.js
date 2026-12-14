/**
 * Faculty Controller
 * HTTP handlers for faculty-specific endpoints.
 */

const facultyOverviewService = require('../services/facultyOverview.service');

/**
 * GET /api/faculty/me/overview
 * Returns KPIs, tasks, mentees, concessions, documents, and notifications
 * for the currently authenticated faculty/HOD member.
 * @access Private (faculty, hod)
 */
const getMyOverview = async (req, res, next) => {
  try {
    const { faculty_id } = req.query;
    const overview = await facultyOverviewService.getFacultyOverview(req.user.user_id, faculty_id);
    return res.status(200).json({
      success: true,
      data: overview
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/faculty/me/allocations
 * Returns curriculum course allocations grouped by semester for the faculty member
 */
const getMyAllocations = async (req, res, next) => {
  try {
    const { semester, faculty_id } = req.query;
    const overview = await facultyOverviewService.getFacultyOverview(req.user.user_id, faculty_id);
    let list = overview.allocated_subjects || [];
    if (semester) {
      list = list.filter(s => String(s.semester) === String(semester));
    }
    return res.status(200).json({
      success: true,
      count: list.length,
      data: list,
      by_semester: overview.allocated_by_semester,
      active_semesters: overview.active_semesters,
      stats: {
        total_subjects: overview.allocated_subjects.length,
        total_credits: overview.total_teaching_credits,
        total_weekly_hours: overview.total_weekly_hours
      }
    });
  } catch (error) {
    next(error);
  }
};

const db = require('../config/db');
const timetableService = require('../services/timetable.service');
const facultyTimelineService = require('../services/facultyTimeline.service');
const scholarSyncService = require('../services/scholarSync.service');

const getMyTimetable = async (req, res, next) => {
  try {
    const rawId = req.user ? (req.user.faculty_id || req.user.identifier || req.user.email || req.user.user_id) : 'ISDT24';
    const facultyId = await timetableService.resolveFacultyId(rawId);
    const { semester, academic_year, section, day_of_week } = req.query;
    const schedule = await timetableService.getFacultySchedule(facultyId, { semester, academic_year, section, day_of_week });
    return res.status(200).json({
      success: true,
      faculty_id: facultyId,
      count: schedule.length,
      data: schedule
    });
  } catch (error) {
    next(error);
  }
};

const getFacultyList = async (req, res, next) => {
  try {
    const adminConfigService = require('../services/adminConfig.service');
    const termInfo = await adminConfigService.getActiveSemesterTermInfo();
    const result = await db.query(
      `SELECT f.faculty_id, f.name, f.email, f.department, f.designation, f.qualification, f.experience_years, f.phone, COALESCE(f.status, 'Active') AS status,
              COALESCE(COUNT(DISTINCT sa.subject_id), 0)::int AS allocated_subjects_count,
              COALESCE(COUNT(DISTINCT s.usn), 0)::int AS mentees_count
       FROM faculty f
       LEFT JOIN subject_allocations sa ON (f.faculty_id = sa.faculty_id OR f.faculty_id = sa.assistant_faculty_id)
         AND sa.semester = ANY($1::int[])
       LEFT JOIN students s ON f.faculty_id = s.mentor_id
       GROUP BY f.faculty_id, f.name, f.email, f.department, f.designation, f.qualification, f.experience_years, f.phone, f.status
       ORDER BY f.name ASC`,
      [termInfo.semesters]
    );
    return res.status(200).json({
      success: true,
      active_term: termInfo.term,
      count: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/faculty/profile/:facultyId (or /api/faculty/:facultyId)
 * Returns accurate real faculty profile, allocated subjects, and mentees directly from PostgreSQL.
 */
const getFacultyProfileById = async (req, res, next) => {
  try {
    let { facultyId } = req.params;
    if (!facultyId || facultyId === 'undefined') {
      return res.status(400).json({ success: false, message: 'Faculty ID is required' });
    }

    const trimmed = String(facultyId).trim();

    // Query real faculty record from PostgreSQL by ID, or match by name / email
    const facRes = await db.query(
      `SELECT f.faculty_id, f.user_id, f.name, f.email, f.phone, f.dob, f.joining_date,
              f.department, f.designation, f.qualification, f.experience_years, f.status, f.mentee_capacity
       FROM faculty f
       WHERE f.faculty_id ILIKE $1 OR f.name ILIKE $2 OR f.email ILIKE $1
       LIMIT 1`,
      [trimmed, `%${trimmed}%`]
    );

    if (facRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: `Faculty member '${facultyId}' not found in database.` });
    }

    const faculty = facRes.rows[0];

    // Query real allocated subjects from PostgreSQL (filtered by active Odd/Even semester term)
    const { normalizeAcademicYear } = require('../utils/academicYear');
    const adminConfigService = require('../services/adminConfig.service');
    const termInfo = await adminConfigService.getActiveSemesterTermInfo();
    const filterAY = normalizeAcademicYear(req.query.academic_year);
    const subRes = await db.query(
      `SELECT sa.allocation_id, s.subject_id, s.code, s.name, sa.semester, sa.section,
              COALESCE(s.credits, 4) AS credits, s.credits_display, COALESCE(s.is_audit, FALSE) AS is_audit,
              COALESCE(s.hours_per_week, s.credits, 4) AS weekly_hours,
              COALESCE(s.course_type, 'Core') AS course_type,
              CASE WHEN sa.faculty_id = $1 THEN COALESCE(sa.role, 'Course Incharge') ELSE 'Co-Instructor' END AS role,
              sa.academic_year
       FROM subject_allocations sa
       JOIN subjects s ON sa.subject_id = s.subject_id
       WHERE (sa.faculty_id = $1 OR sa.assistant_faculty_id = $1)
         AND ($2::varchar IS NULL OR sa.academic_year = $2)
         AND sa.semester = ANY($3::int[])
       ORDER BY sa.academic_year DESC, sa.semester ASC, sa.section ASC, s.code ASC`,
      [faculty.faculty_id, filterAY || null, termInfo.semesters]
    );

    // Query real mentees count and list from PostgreSQL
    const menteeRes = await db.query(
      `SELECT s.usn, s.name, s.semester, s.section, s.email, s.phone
       FROM students s
       WHERE s.mentor_id = $1
       ORDER BY s.name ASC`,
      [faculty.faculty_id]
    );

    // Query coordinated Department MoUs from PostgreSQL
    let mouRows = [];
    try {
      const mouRes = await db.query(
        `SELECT mou_id, mou_number, title, partner_organization, 
                TO_CHAR(effective_date, 'YYYY-MM-DD') AS effective_date,
                TO_CHAR(expiry_date, 'YYYY-MM-DD') AS expiry_date,
                status, document_url, document_file_name
         FROM department_mous
         WHERE coordinator_id = $1 OR coordinator_name ILIKE $2
         ORDER BY effective_date DESC`,
        [faculty.faculty_id, `%${faculty.name}%`]
      );
      mouRows = mouRes.rows || [];
    } catch (_) {}

    const totalWeeklyHours = subRes.rows.reduce((sum, s) => sum + (Number(s.weekly_hours) || 0), 0);
    const totalCredits = subRes.rows.reduce((sum, s) => sum + (Number(s.credits) || 0), 0);
    const viewer = req.user?.identifier || req.user?.user_id || req.user?.email;
    const [timeline, pubPayload] = await Promise.all([
      facultyTimelineService.getFacultyTimeline(faculty.faculty_id, faculty, viewer),
      scholarSyncService.getFacultyPublications(faculty.faculty_id, faculty)
    ]);

    return res.status(200).json({
      success: true,
      data: {
        ...faculty,
        headline: timeline.headline,
        about: timeline.about,
        location: timeline.location,
        cover_theme: timeline.cover_theme,
        total_experience_label: timeline.total_experience_label,
        scholar_url: pubPayload.scholar_url,
        ad_scientific_url: pubPayload.ad_scientific_url,
        citations_all: pubPayload.citations_all,
        h_index: pubPayload.h_index,
        i10_index: pubPayload.i10_index,
        publications_count: (pubPayload.publications || []).length,
        publications: pubPayload.publications || [],
        timeline,
        allocated_subjects: subRes.rows,
        mentees: menteeRes.rows,
        mentees_count: menteeRes.rows.length,
        coordinated_mous: mouRows,
        workload: {
          faculty_id: faculty.faculty_id,
          name: faculty.name,
          designation: faculty.designation,
          total_subjects: subRes.rows.length,
          weekly_teaching_hours: totalWeeklyHours,
          total_credits: totalCredits,
          mentees_count: menteeRes.rows.length,
          mous_count: mouRows.length
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getMyOverview, getMyAllocations, getFacultyList, getMyTimetable, getFacultyProfileById };
