/**
 * CIE Marks Controller (Member 2 - Phase 1)
 * HTTP Request Handlers for faculty CIE endpoints
 */

const cieService = require('../services/cie.service');

/**
 * GET /api/faculty/subjects/:subjectId/cie
 */
const getSubjectCie = async (req, res, next) => {
  try {
    const { subjectId } = req.params;
    const roster = await cieService.getSubjectCie(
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
 * POST /api/faculty/subjects/:subjectId/cie
 */
const saveBatchCie = async (req, res, next) => {
  try {
    const { subjectId } = req.params;
    const records = req.body.records || req.body.cie_marks || req.body;
    const result = await cieService.saveBatchCie(
      subjectId,
      records,
      req.user.user_id,
      req.user.identifier,
      req.user.role
    );
    return res.status(200).json({
      success: true,
      message: result.message || 'CIE marks saved successfully',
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
 * PUT /api/faculty/subjects/:subjectId/cie/:usn
 */
const updateStudentCie = async (req, res, next) => {
  try {
    const { subjectId, usn } = req.params;
    const result = await cieService.updateStudentCie(
      subjectId,
      usn,
      req.body,
      req.user.user_id,
      req.user.identifier,
      req.user.role
    );
    return res.status(200).json({
      success: true,
      message: 'Student CIE marks updated successfully',
      data: result.data
    });
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ success: false, message: err.message });
    }
    next(err);
  }
};

module.exports = {
  getSubjectCie,
  saveBatchCie,
  updateStudentCie
};

