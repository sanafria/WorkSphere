/**
 * Timetable Controller (Person 1 - Phase 6)
 */

const timetableService = require('../services/timetable.service');
const timetableImportExportService = require('../services/timetableImportExport.service');

exports.getSchedule = async (req, res, next) => {
  try {
    const { semester, section, day_of_week, faculty_id, faculty_name, academic_year } = req.query;
    const schedule = await timetableService.getTimetable({
      semester: semester || 'all',
      section,
      day_of_week,
      faculty_id,
      faculty_name,
      academic_year,
      user: req.user
    });
    res.status(200).json({ success: true, count: schedule.length, data: schedule });
  } catch (err) {
    next(err);
  }
};

exports.getFacultySchedule = async (req, res, next) => {
  try {
    const rawId = req.params.facultyId || (req.user ? (req.user.identifier || req.user.faculty_id || req.user.user_id) : 'FAC-01');
    const facultyId = await timetableService.resolveFacultyId(rawId);
    const { semester, academic_year, section, day_of_week } = req.query;
    const schedule = await timetableService.getFacultySchedule(facultyId, { semester, academic_year, section, day_of_week });
    res.status(200).json({ success: true, count: schedule.length, data: schedule });
  } catch (err) {
    next(err);
  }
};

exports.previewTimetableImport = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload a PDF, Excel (.xlsx/.xls/.csv), or Word (.docx/.doc) file.' });
    }
    const defaults = {
      academic_year: req.body.academic_year || req.query.academic_year,
      semester: req.body.semester || req.query.semester,
      section: req.body.section || req.query.section
    };
    const result = await timetableImportExportService.parseTimetableFile(req.file.buffer, req.file.originalname, defaults);
    return res.status(200).json(result);
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
};

exports.commitTimetableImport = async (req, res, next) => {
  try {
    const userIdentifier = req.user ? req.user.identifier || req.user.email : 'HOD';
    const { rows, entries, replaceExisting, is_published, skipConflicts, academic_year } = req.body;
    const result = await timetableImportExportService.commitImportedTimetable(
      rows || entries,
      { replaceExisting, is_published, skipConflicts, academic_year },
      userIdentifier
    );
    return res.status(200).json(result);
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
};

exports.exportTimetable = async (req, res, next) => {
  try {
    const { format = 'pdf', semester, section, day_of_week, faculty_id, faculty_name, academic_year } = req.query;
    const result = await timetableImportExportService.exportTimetable(
      { semester: semester || 'all', section, day_of_week, faculty_id, faculty_name, academic_year, user: req.user },
      format
    );
    res.setHeader('Content-Type', result.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
    return res.status(200).send(result.buffer);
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

