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
    const overview = await facultyOverviewService.getFacultyOverview(req.user.user_id);
    return res.status(200).json({
      success: true,
      data: overview
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getMyOverview };
