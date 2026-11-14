/**
 * Attendance Controller (Member 2 - Phase 1)
 * HTTP Request Handlers for faculty attendance endpoints
 */

const attendanceService = require('../services/attendance.service');

/**
 * GET /api/faculty/me/subjects
 */
const getFacultySubjects = async (req, res, next) => {
  try {
    const subjects = await attendanceService.getFacultySubjects(
      req.user.user_id,
      req.user.identifier,
      req.user.role
    );
    return res.status(200).json({
      success: true,
      data: subjects
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/faculty/subjects/:subjectId/students
 */
const getSubjectStudents = async (req, res, next) => {
  try {
    const { subjectId } = req.params;
    const students = await attendanceService.getSubjectStudents(
      subjectId,
      req.user.user_id,
      req.user.identifier,
      req.user.role
    );
    return res.status(200).json({
      success: true,
      data: students
    });
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ success: false, message: err.message });
    }
    next(err);
  }
};

/**
 * GET /api/faculty/subjects/:subjectId/attendance
 */
const getSubjectAttendance = async (req, res, next) => {
  try {
    const { subjectId } = req.params;
    const roster = await attendanceService.getSubjectAttendance(
      subjectId,
      req.user.user_id,
      req.user.identifier,
      req.user.role
    );
    if (!roster) {
      return res.status(404).json({ success: false, message: 'Subject not found' });
    }
    return res.status(200).json({
      success: true,
      data: roster
    });
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ success: false, message: err.message });
    }
    next(err);
  }
};

/**
 * POST /api/faculty/subjects/:subjectId/attendance
 */
const saveBatchAttendance = async (req, res, next) => {
  try {
    const { subjectId } = req.params;
    const records = req.body.records || req.body.attendance || req.body;
    const result = await attendanceService.saveBatchAttendance(
      subjectId,
      records,
      req.user.user_id,
      req.user.identifier,
      req.user.role
    );
    return res.status(200).json({
      success: true,
      message: result.message || 'Attendance saved successfully',
      count: result.count
    });
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ success: false, message: err.message });
    }
    next(err);
  }
};

/**
 * PUT /api/faculty/subjects/:subjectId/attendance/:usn
 */
const updateStudentAttendance = async (req, res, next) => {
  try {
    const { subjectId, usn } = req.params;
    const result = await attendanceService.updateStudentAttendance(
      subjectId,
      usn,
      req.body,
      req.user.user_id,
      req.user.identifier,
      req.user.role
    );
    return res.status(200).json({
      success: true,
      message: 'Student attendance updated successfully',
      data: result.data
    });
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ success: false, message: err.message });
    }
    next(err);
  }
};

/**
 * GET /api/faculty/subjects/:subjectId/daily-attendance
 * Query: date (YYYY-MM-DD), period_slot
 */
const getDailyAttendance = async (req, res, next) => {
  try {
    const { subjectId } = req.params;
    const { date, period_slot } = req.query;
    const data = await attendanceService.getDailyAttendance(
      subjectId,
      date,
      period_slot,
      req.user.user_id,
      req.user.identifier,
      req.user.role
    );
    return res.status(200).json({
      success: true,
      data
    });
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ success: false, message: err.message });
    }
    next(err);
  }
};

/**
 * POST /api/faculty/subjects/:subjectId/daily-attendance
 * Body: { date, period_slot, records: [ { usn, status, remarks } ] }
 */
const saveDailyAttendance = async (req, res, next) => {
  try {
    const { subjectId } = req.params;
    const result = await attendanceService.saveDailyAttendance(
      subjectId,
      req.body,
      req.user.user_id,
      req.user.identifier,
      req.user.role
    );
    return res.status(200).json(result);
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ success: false, message: err.message });
    }
    next(err);
  }
};

/**
 * GET /api/faculty/subjects/:subjectId/attendance-dates
 */
const getAttendanceDates = async (req, res, next) => {
  try {
    const { subjectId } = req.params;
    const data = await attendanceService.getAttendanceDatesList(
      subjectId,
      req.user.user_id,
      req.user.identifier,
      req.user.role
    );
    return res.status(200).json({
      success: true,
      data
    });
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ success: false, message: err.message });
    }
    next(err);
  }
};

/**
 * DELETE /api/faculty/subjects/:subjectId/daily-attendance
 * Query: date (YYYY-MM-DD), period_slot
 */
const deleteDailyAttendance = async (req, res, next) => {
  try {
    const { subjectId } = req.params;
    const { date, period_slot } = req.query;
    const result = await attendanceService.deleteDailyAttendanceSession(
      subjectId,
      date,
      period_slot,
      req.user.user_id,
      req.user.identifier,
      req.user.role
    );
    return res.status(200).json(result);
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ success: false, message: err.message });
    }
    next(err);
  }
};

module.exports = {
  getFacultySubjects,
  getSubjectStudents,
  getSubjectAttendance,
  saveBatchAttendance,
  updateStudentAttendance,
  getDailyAttendance,
  saveDailyAttendance,
  getAttendanceDates,
  deleteDailyAttendance
};

