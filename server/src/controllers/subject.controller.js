/**
 * Subject Controller (Person 2 - Phase 2)
 */

const subjectService = require('../services/subject.service');

exports.getAllSubjects = async (req, res, next) => {
  try {
    const filters = {
      semester: req.query.semester,
      section: req.query.section,
      search: req.query.search,
      academic_year: req.query.academic_year
    };
    const subjects = await subjectService.getAllSubjects(filters);
    res.status(200).json({ success: true, count: subjects.length, data: subjects });
  } catch (err) {
    next(err);
  }
};

exports.getSubjectById = async (req, res, next) => {
  try {
    const subject = await subjectService.getSubjectById(req.params.id);
    if (!subject) {
      return res.status(404).json({ success: false, message: 'Subject not found' });
    }
    res.status(200).json({ success: true, data: subject });
  } catch (err) {
    next(err);
  }
};

exports.createSubject = async (req, res, next) => {
  try {
    const { code, name, semester, section, assigned_faculty_id } = req.body;
    if (!code || !name || !semester || !section) {
      return res.status(400).json({ success: false, message: 'Code, name, semester, and section are required' });
    }
    const userIdentifier = req.user ? req.user.identifier || req.user.email : 'ADMIN';
    const newSubject = await subjectService.createSubject(req.body, userIdentifier);
    res.status(201).json({ success: true, message: 'Subject created successfully', data: newSubject });
  } catch (err) {
    next(err);
  }
};

exports.updateSubject = async (req, res, next) => {
  try {
    const userIdentifier = req.user ? req.user.identifier || req.user.email : 'ADMIN';
    const updated = await subjectService.updateSubject(req.params.id, req.body, userIdentifier);
    res.status(200).json({ success: true, message: 'Subject updated successfully', data: updated });
  } catch (err) {
    next(err);
  }
};

exports.assignFaculty = async (req, res, next) => {
  try {
    const { faculty_id } = req.body;
    const userIdentifier = req.user ? req.user.identifier || req.user.email : 'ADMIN';
    const updated = await subjectService.assignFaculty(req.params.id, faculty_id, userIdentifier);
    res.status(200).json({ success: true, message: 'Faculty assigned successfully', data: updated });
  } catch (err) {
    next(err);
  }
};

exports.deleteSubject = async (req, res, next) => {
  try {
    const userIdentifier = req.user ? req.user.identifier || req.user.email : 'ADMIN';
    const result = await subjectService.deleteSubject(req.params.id, userIdentifier);
    res.status(200).json({ success: true, message: result.message });
  } catch (err) {
    next(err);
  }
};

exports.getConfig = async (req, res, next) => {
  try {
    const config = await subjectService.getConfigParameters();
    res.status(200).json({ success: true, data: config });
  } catch (err) {
    next(err);
  }
};

exports.updateConfig = async (req, res, next) => {
  try {
    const { key, value } = req.body;
    if (!key || value === undefined) {
      return res.status(400).json({ success: false, message: 'Key and value are required' });
    }
    const userIdentifier = req.user ? req.user.identifier || req.user.email : 'ADMIN';
    const updated = await subjectService.updateConfigParameter(key, value, userIdentifier);
    res.status(200).json({ success: true, message: `Configuration '${key}' updated`, data: updated });
  } catch (err) {
    next(err);
  }
};

exports.getFacultyList = async (req, res, next) => {
  try {
    const faculty = await subjectService.getFacultyList();
    res.status(200).json({ success: true, data: faculty });
  } catch (err) {
    next(err);
  }
};

