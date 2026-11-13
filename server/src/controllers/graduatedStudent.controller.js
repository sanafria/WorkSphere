/**
 * Graduated Student & Annual Progression Controller
 * Manages graduated students dashboard and annual academic year progression.
 */

const graduatedService = require('../services/graduatedStudent.service');

const getGraduatedStudents = async (req, res, next) => {
  try {
    const { search, graduation_year, department } = req.query;
    const result = await graduatedService.getGraduatedStudents({ search, graduation_year, department });
    return res.status(200).json({
      success: true,
      count: result.count,
      data: result.data,
      availableYears: result.availableYears
    });
  } catch (error) {
    next(error);
  }
};

const getGraduationStats = async (req, res, next) => {
  try {
    const stats = await graduatedService.getGraduationStats();
    return res.status(200).json({ success: true, data: stats });
  } catch (error) {
    next(error);
  }
};

const getProgressionPreview = async (req, res, next) => {
  try {
    const { current_academic_year } = req.query;
    const preview = await graduatedService.getProgressionPreview({ current_academic_year });
    return res.status(200).json({ success: true, data: preview });
  } catch (error) {
    next(error);
  }
};

const progressAcademicYear = async (req, res, next) => {
  try {
    const actor = req.user ? req.user.email || req.user.role : 'admin';
    const result = await graduatedService.progressAcademicYear(req.body, actor);
    return res.status(200).json({ success: true, ...result });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const getGraduatedStudentByUsn = async (req, res, next) => {
  try {
    const { usn } = req.params;
    const student = await graduatedService.getGraduatedStudentByUsn(usn);
    return res.status(200).json({ success: true, data: student });
  } catch (error) {
    next(error);
  }
};

const restoreGraduatedStudent = async (req, res, next) => {
  try {
    const { usn } = req.params;
    const actor = req.user ? req.user.email || req.user.role : 'admin';
    const result = await graduatedService.restoreGraduatedStudent(usn, actor);
    return res.status(200).json({ success: true, ...result });
  } catch (error) {
    return res.status(error.status || 400).json({ success: false, message: error.message });
  }
};

const deleteGraduatedStudent = async (req, res, next) => {
  try {
    const { usn } = req.params;
    const actor = req.user ? req.user.email || req.user.role : 'admin';
    const result = await graduatedService.deleteGraduatedStudent(usn, actor);
    return res.status(200).json({ success: true, ...result });
  } catch (error) {
    return res.status(error.status || 400).json({ success: false, message: error.message });
  }
};

module.exports = {
  getGraduatedStudents,
  getGraduationStats,
  getProgressionPreview,
  progressAcademicYear,
  getGraduatedStudentByUsn,
  restoreGraduatedStudent,
  deleteGraduatedStudent
};

