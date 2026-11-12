/**
 * Mentoring & Academic Scheduling Controller (Member 2 - Phase 2)
 * Handles:
 * - GET /api/faculty/me/mentees
 * - GET /api/faculty/me/mentees/:usn
 * - POST /api/faculty/me/mentees/:usn/remarks
 * - GET /api/faculty/me/mentees/:usn/history
 * - GET /api/faculty/me/timetable
 */

const mentoringService = require('../services/mentoring.service');

exports.getFacultyMentees = async (req, res, next) => {
  try {
    const facultyId = await mentoringService.resolveFacultyId(req.user);
    const role = req.user ? req.user.role : 'faculty';
    const mentees = await mentoringService.getFacultyMentees(facultyId, role);

    res.status(200).json({
      success: true,
      faculty_id: facultyId,
      count: mentees.length,
      data: mentees
    });
  } catch (err) {
    next(err);
  }
};

exports.getMenteeProfile = async (req, res, next) => {
  try {
    const facultyId = await mentoringService.resolveFacultyId(req.user);
    const role = req.user ? req.user.role : 'faculty';
    const { usn } = req.params;

    const profile = await mentoringService.getMenteeProfile(facultyId, usn, role);
    res.status(200).json({
      success: true,
      data: profile
    });
  } catch (err) {
    next(err);
  }
};

exports.addMentoringRemark = async (req, res, next) => {
  try {
    const facultyId = await mentoringService.resolveFacultyId(req.user);
    const role = req.user ? req.user.role : 'faculty';
    const { usn } = req.params;
    const userIdentifier = req.user ? req.user.identifier : facultyId;

    const result = await mentoringService.addMentoringRemark(
      facultyId,
      usn,
      req.body || {},
      userIdentifier,
      role
    );

    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
};

exports.getMenteeHistory = async (req, res, next) => {
  try {
    const facultyId = await mentoringService.resolveFacultyId(req.user);
    const role = req.user ? req.user.role : 'faculty';
    const { usn } = req.params;

    const history = await mentoringService.getMenteeHistory(facultyId, usn, role);
    res.status(200).json({
      success: true,
      count: history.length,
      data: history
    });
  } catch (err) {
    next(err);
  }
};

exports.getFacultyTimetable = async (req, res, next) => {
  try {
    const facultyId = await mentoringService.resolveFacultyId(req.user);
    const timetable = await mentoringService.getFacultyTimetable(facultyId);

    res.status(200).json({
      success: true,
      faculty_id: facultyId,
      count: timetable.length,
      data: timetable
    });
  } catch (err) {
    next(err);
  }
};

