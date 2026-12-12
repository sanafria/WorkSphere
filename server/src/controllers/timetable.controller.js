/**
 * Timetable Controller (Person 1 - Phase 6)
 */

const timetableService = require('../services/timetable.service');

exports.getSchedule = async (req, res, next) => {
  try {
    const { semester, section, day_of_week } = req.query;
    if (!semester) {
      return res.status(400).json({ success: false, message: 'Semester query parameter is required' });
    }
    const schedule = await timetableService.getTimetable({ semester, section, day_of_week, user: req.user });
    res.status(200).json({ success: true, count: schedule.length, data: schedule });
  } catch (err) {
    next(err);
  }
};

exports.getFacultySchedule = async (req, res, next) => {
  try {
    const rawId = req.params.facultyId || (req.user ? (req.user.identifier || req.user.faculty_id || req.user.user_id) : 'FAC-01');
    const facultyId = await timetableService.resolveFacultyId(rawId);
    const schedule = await timetableService.getFacultySchedule(facultyId);
    res.status(200).json({ success: true, count: schedule.length, data: schedule });
  } catch (err) {
    next(err);
  }
};

exports.generateTimetable = async (req, res, next) => {
  try {
    const userIdentifier = req.user ? req.user.identifier || req.user.email : 'HOD';
    const result = await timetableService.generateConflictFreeTimetable({
      ...req.body,
      userIdentifier
    });
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

exports.createEntry = async (req, res, next) => {
  try {
    const userIdentifier = req.user ? req.user.identifier || req.user.email : 'HOD';
    const entry = await timetableService.createEntry(req.body, userIdentifier);
    res.status(201).json({ success: true, message: 'Timetable entry added successfully', data: entry });
  } catch (err) {
    next(err);
  }
};

exports.updateEntry = async (req, res, next) => {
  try {
    const data = await timetableService.updateTimetableEntry(req.params.id, req.body);
    res.status(200).json({ success: true, message: 'Timetable entry updated successfully', data });
  } catch (err) {
    next(err);
  }
};

exports.publishTimetable = async (req, res, next) => {
  try {
    const { semester, section, academic_year } = req.body;
    const result = await timetableService.publishTimetable(semester || 'all', section || 'all', academic_year);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

exports.deleteEntry = async (req, res, next) => {
  try {
    const userIdentifier = req.user ? req.user.identifier || req.user.email : 'HOD';
    const result = await timetableService.deleteEntry(req.params.id, userIdentifier);
    res.status(200).json({ success: true, message: result.message });
  } catch (err) {
    next(err);
  }
};

