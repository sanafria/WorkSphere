/**
 * Student Overview Controller
 * HTTP handlers for student self-service endpoints.
 */

const studentOverviewService = require('../services/studentOverview.service');

/**
 * GET /api/student/me/overview
 * Returns KPIs, subject-wise attendance, marks, concessions, and announcements
 * for the currently authenticated student.
 * SEC-05: Only returns the authenticated student's own data (scoped by JWT user_id).
 * @access Private (student only)
 */
const getMyOverview = async (req, res, next) => {
  try {
    const overview = await studentOverviewService.getStudentOverview(req.user.user_id);
    return res.status(200).json({
      success: true,
      data: overview
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getMyOverview };
