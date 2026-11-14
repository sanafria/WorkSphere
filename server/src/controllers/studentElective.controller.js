/**
 * Student Elective Controller
 */

const studentElectiveService = require('../services/studentElective.service');

const getElectives = async (req, res, next) => {
  try {
    const userIdOrUsn = req.user.identifier || req.user.user_id;
    const data = await studentElectiveService.getStudentElectives(userIdOrUsn);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

const submitElectives = async (req, res, next) => {
  try {
    const userIdOrUsn = req.user.identifier || req.user.user_id;
    const result = await studentElectiveService.submitStudentElectives(userIdOrUsn, req.body);
    return res.status(201).json(result);
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

module.exports = {
  getElectives,
  submitElectives
};

