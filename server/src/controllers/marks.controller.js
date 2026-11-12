/**
 * Marks & Attendance Controller (Person 1 & Person 2 - Phase 3)
 */

const marksService = require('../services/marks.service');

exports.getSubjectRoster = async (req, res, next) => {
  try {
    const subjectId = parseInt(req.params.subjectId, 10);
    const facultyId = req.user.role === 'faculty' ? req.user.identifier : null;
    const roster = await marksService.getSubjectRoster(subjectId, facultyId);
    res.status(200).json({ success: true, data: roster });
  } catch (err) {
    next(err);
  }
};

exports.saveBatchMarks = async (req, res, next) => {
  try {
    const subjectId = parseInt(req.params.subjectId, 10);
    const { records } = req.body;
    const userIdentifier = req.user ? req.user.identifier || req.user.email : 'FACULTY';
    const result = await marksService.saveBatchMarks(subjectId, records, userIdentifier);
    res.status(200).json({ success: true, message: 'Marks and attendance saved successfully', data: result });
  } catch (err) {
    next(err);
  }
};

exports.getDetentionRegister = async (req, res, next) => {
  try {
    const filters = {
      semester: req.query.semester,
      section: req.query.section,
      subjectId: req.query.subjectId,
      status: req.query.status,
      search: req.query.search
    };
    const register = await marksService.getDetentionRegister(filters);
    res.status(200).json({ success: true, count: register.length, data: register });
  } catch (err) {
    next(err);
  }
};

