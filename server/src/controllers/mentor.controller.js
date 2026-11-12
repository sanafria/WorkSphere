/**
 * Mentor Controller (Person 1 - Phase 4)
 */

const mentorService = require('../services/mentor.service');

exports.getOverview = async (req, res, next) => {
  try {
    const overview = await mentorService.getOverview();
    res.status(200).json({ success: true, data: overview });
  } catch (err) {
    next(err);
  }
};

exports.getStudents = async (req, res, next) => {
  try {
    const filters = {
      semester: req.query.semester,
      section: req.query.section,
      unallocatedOnly: req.query.unallocatedOnly,
      search: req.query.search
    };
    const students = await mentorService.getStudents(filters);
    res.status(200).json({ success: true, count: students.length, data: students });
  } catch (err) {
    next(err);
  }
};

exports.autoAllocate = async (req, res, next) => {
  try {
    const userIdentifier = req.user ? req.user.identifier || req.user.email : 'HOD';
    const result = await mentorService.autoAllocate(userIdentifier);
    res.status(200).json({ success: true, message: result.message || 'Auto-allocation completed', data: result });
  } catch (err) {
    next(err);
  }
};

exports.reassignMentor = async (req, res, next) => {
  try {
    const { usns, faculty_id, force } = req.body;
    const userIdentifier = req.user ? req.user.identifier || req.user.email : 'HOD';
    const result = await mentorService.reassignMentor(usns, faculty_id, force, userIdentifier);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

exports.getFacultyMentees = async (req, res, next) => {
  try {
    const facultyId = req.user.identifier;
    const mentees = await mentorService.getFacultyMentees(facultyId);
    res.status(200).json({ success: true, count: mentees.length, data: mentees });
  } catch (err) {
    next(err);
  }
};

