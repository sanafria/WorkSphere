/**
 * Student Academic Controller
 * HTTP handlers for Attendance and CIE marks endpoints.
 * Enforces authentication and student identity from JWT.
 */

const studentAcademicService = require('../services/studentAcademic.service');

/**
 * GET /api/student/me/attendance
 * Return subject-wise and overall attendance for the logged-in student.
 */
const getMyAttendance = async (req, res, next) => {
  try {
    const data = await studentAcademicService.getMyAttendance(req.user.user_id);
    return res.status(200).json({
      success: true,
      message: 'Attendance data retrieved successfully.',
      data
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/student/me/cie
 * Return subject-wise IA1, IA2, IA3, CTA, calculated CIE, and overall academic performance.
 */
const getMyCIE = async (req, res, next) => {
  try {
    const data = await studentAcademicService.getMyCIE(req.user.user_id);
    return res.status(200).json({
      success: true,
      message: 'CIE marks retrieved successfully.',
      data
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/student/me/cie/:subjectId
 * Return detailed marks for a specific subject.
 */
const getMyCIEBySubject = async (req, res, next) => {
  try {
    const data = await studentAcademicService.getMyCIEBySubject(req.user.user_id, req.params.subjectId);
    return res.status(200).json({
      success: true,
      message: 'Subject CIE marks retrieved successfully.',
      data
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMyAttendance,
  getMyCIE,
  getMyCIEBySubject
};

