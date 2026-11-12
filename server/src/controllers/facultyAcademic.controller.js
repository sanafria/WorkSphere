/**
 * Faculty Academic Controller (Member 2 - Phase 1)
 * HTTP Request Handlers for eligibility, at-risk students, and concessions
 */

const facultyAcademicService = require('../services/facultyAcademic.service');

/**
 * GET /api/faculty/subjects/:subjectId/eligibility
 */
const getSubjectEligibility = async (req, res, next) => {
  try {
    const { subjectId } = req.params;
    const roster = await facultyAcademicService.getSubjectEligibility(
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
 * GET /api/faculty/me/at-risk-students
 */
const getAtRiskStudents = async (req, res, next) => {
  try {
    const students = await facultyAcademicService.getAtRiskStudents(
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
 * GET /api/faculty/me/concessions
 */
const getFacultyConcessions = async (req, res, next) => {
  try {
    const concessions = await facultyAcademicService.getFacultyConcessions(
      req.user.user_id,
      req.user.identifier,
      req.user.role
    );
    return res.status(200).json({
      success: true,
      data: concessions
    });
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ success: false, message: err.message });
    }
    next(err);
  }
};

/**
 * GET /api/faculty/me/concessions/:requestId
 */
const getConcessionById = async (req, res, next) => {
  try {
    const { requestId } = req.params;
    const concession = await facultyAcademicService.getConcessionById(
      requestId,
      req.user.user_id,
      req.user.identifier,
      req.user.role
    );
    return res.status(200).json({
      success: true,
      data: concession
    });
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ success: false, message: err.message });
    }
    next(err);
  }
};

/**
 * POST /api/faculty/me/concessions/:requestId/apply
 */
const applyConcession = async (req, res, next) => {
  try {
    const { requestId } = req.params;
    const result = await facultyAcademicService.applyConcession(
      requestId,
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
  getSubjectEligibility,
  getAtRiskStudents,
  getFacultyConcessions,
  getConcessionById,
  applyConcession
};

