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

const getMyTimetable = async (req, res, next) => {
  try {
    const rawId = req.user ? (req.user.faculty_id || req.user.identifier || req.user.email || req.user.user_id) : 'ISDT24';
    const facultyId = await timetableService.resolveFacultyId(rawId);
    const schedule = await timetableService.getFacultySchedule(facultyId);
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
    const result = await db.query(
      `SELECT faculty_id, name, email, department, designation, COALESCE(status, 'Active') AS status
       FROM faculty
       ORDER BY name ASC`
    );
    return res.status(200).json({
      success: true,
      count: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getMyOverview, getMyAllocations, getFacultyList, getMyTimetable };
