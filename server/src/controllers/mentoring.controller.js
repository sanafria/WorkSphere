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
    const { semester, academic_year, section, day_of_week } = req.query || {};
    const timetable = await mentoringService.getFacultyTimetable(facultyId, {
      semester,
      academic_year,
      section,
      day_of_week
    });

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

const mentorAllocationService = require('../services/mentorAllocation.service');
const db = require('../config/db');

exports.getMentorAllocations = async (req, res, next) => {
  try {
    const { semester, section, faculty_id } = req.query;
    const data = await mentorAllocationService.getAllMentorAllocations({ semester, section, faculty_id });
    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    next(error);
  }
};

exports.createMentorAllocation = async (req, res, next) => {
  try {
    const result = await mentorAllocationService.assignMentor(req.body);
    return res.status(200).json(result);
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

exports.autoAllocateYearWise = async (req, res, next) => {
  try {
    const coordinator = (req.user && (req.user.name || req.user.identifier)) || 'Tanweer Ahmed';
    const result = await mentorAllocationService.autoAllocateYearWise(req.body || {}, coordinator);
    return res.status(200).json(result);
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

exports.deleteMentorAllocation = async (req, res, next) => {
  try {
    const { allocationId } = req.params;
    const result = await mentorAllocationService.removeMentorAssignment(allocationId);
    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

exports.getMentorFacultyList = async (req, res, next) => {
  try {
    const query = `
      SELECT 
        f.faculty_id,
        f.name,
        f.email,
        f.designation,
        COALESCE(f.mentee_capacity, 15) AS mentee_capacity,
        COUNT(s.usn)::INTEGER AS current_mentees
      FROM faculty f
      LEFT JOIN students s ON f.faculty_id = s.mentor_id AND s.status != 'Inactive'
      WHERE (f.status = 'Active' OR f.status IS NULL)
        AND f.faculty_id != 'ISDT16'
        AND LOWER(f.name) NOT LIKE '%tanweer%'
        AND LOWER(f.name) NOT LIKE '%tanveer%'
      GROUP BY f.faculty_id, f.name, f.email, f.designation, f.mentee_capacity
      ORDER BY f.name ASC
    `;
    const result = await db.query(query);
    return res.status(200).json({ success: true, count: result.rows.length, data: result.rows });
  } catch (error) {
    next(error);
  }
};

exports.getMentorAllocationStats = async (req, res, next) => {
  try {
    const statsQuery = `
      SELECT 
        COUNT(*)::INTEGER AS total_students,
        COUNT(mentor_id)::INTEGER AS assigned_students,
        (COUNT(*) - COUNT(mentor_id))::INTEGER AS unassigned_students
      FROM students
      WHERE status != 'Inactive'
    `;
    const statsRes = await db.query(statsQuery);

    const facultyQuery = `
      SELECT COUNT(DISTINCT faculty_id)::INTEGER AS total_mentors
      FROM faculty
      WHERE (status = 'Active' OR status IS NULL)
        AND faculty_id != 'ISDT16'
        AND LOWER(name) NOT LIKE '%tanweer%'
        AND LOWER(name) NOT LIKE '%tanveer%'
    `;
    const facRes = await db.query(facultyQuery);

    const semQuery = `
      SELECT 
        semester,
        COUNT(*)::INTEGER AS total,
        COUNT(mentor_id)::INTEGER AS assigned,
        (COUNT(*) - COUNT(mentor_id))::INTEGER AS unassigned
      FROM students
      GROUP BY semester
      ORDER BY semester ASC
    `;
    const semRes = await db.query(semQuery);

    return res.status(200).json({
      success: true,
      data: {
        total_students: statsRes.rows[0]?.total_students || 0,
        assigned_students: statsRes.rows[0]?.assigned_students || 0,
        unassigned_students: statsRes.rows[0]?.unassigned_students || 0,
        total_mentors: facRes.rows[0]?.total_mentors || 0,
        semester_breakdown: semRes.rows || []
      }
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================================
// STUDENT MENTORSHIP DOSSIER & MEETING RECORDS (Physical Form Images 1 & 2)
// ============================================================================

/**
 * GET /api/faculty/me/mentees/:usn/mentorship-details
 * Mentor retrieves mentee's complete filled application dossier
 */
exports.getMenteeMentorshipDetails = async (req, res, next) => {
  try {
    const { usn } = req.params;
    const data = await mentoringService.getStudentMentorshipDetails(usn);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/faculty/me/mentees/:usn/mentorship-records
 * Mentor retrieves mentee's meeting records
 */
exports.getMenteeRecords = async (req, res, next) => {
  try {
    const { usn } = req.params;
    const records = await mentoringService.getMentoringRecords(usn);
    res.status(200).json({ success: true, count: records.length, data: records });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/faculty/me/mentees/:usn/mentorship-records
 * Mentor adds a new meeting record to the Mentorship Record sheet (Image 2)
 */
exports.addMenteeRecord = async (req, res, next) => {
  try {
    const facultyId = await mentoringService.resolveFacultyId(req.user);
    const role = req.user ? req.user.role : 'faculty';
    const { usn } = req.params;

    const record = await mentoringService.addMeetingRecord(facultyId, usn, req.body || {}, role);
    res.status(201).json({
      success: true,
      message: 'Mentoring meeting record saved successfully',
      data: record
    });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/faculty/me/mentees/:usn/mentorship-records/:recordId
 * Mentor / Admin deletes a meeting record
 */
exports.deleteMenteeRecord = async (req, res, next) => {
  try {
    const facultyId = await mentoringService.resolveFacultyId(req.user);
    const role = req.user ? req.user.role : 'faculty';
    const { recordId } = req.params;

    await mentoringService.deleteMeetingRecord(recordId, facultyId, role);
    res.status(200).json({ success: true, message: 'Record deleted successfully' });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/student/mentorship-details
 * Student retrieves their own application dossier
 */
exports.getStudentOwnMentorshipDetails = async (req, res, next) => {
  try {
    const usn = await mentoringService.resolveStudentUsn(req.user);
    const data = await mentoringService.getStudentMentorshipDetails(usn);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/student/mentorship-details
 * Student saves / updates their own application dossier (Image 1)
 */
exports.saveStudentOwnMentorshipDetails = async (req, res, next) => {
  try {
    const usn = await mentoringService.resolveStudentUsn(req.user);
    const updated = await mentoringService.saveStudentMentorshipDetails(usn, req.body || {});
    res.status(200).json({
      success: true,
      message: 'Mentorship details saved successfully and reflected to your mentor!',
      data: updated
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/student/mentorship-records
 * Student views all meetings recorded by their mentor
 */
exports.getStudentOwnMentoringRecords = async (req, res, next) => {
  try {
    const usn = await mentoringService.resolveStudentUsn(req.user);
    const records = await mentoringService.getMentoringRecords(usn);
    res.status(200).json({ success: true, count: records.length, data: records });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/student/mentorship-records/:recordId/sign
 * Student signs and acknowledges a meeting record (Image 2 Student Sign column)
 */
exports.signStudentMentoringRecord = async (req, res, next) => {
  try {
    const usn = await mentoringService.resolveStudentUsn(req.user);
    const studentName = (req.user && req.user.name) || '';
    const { recordId } = req.params;

    const updated = await mentoringService.signMeetingRecord(recordId, usn, studentName);
    res.status(200).json({
      success: true,
      message: 'Meeting record acknowledged and signed successfully!',
      data: updated
    });
  } catch (err) {
    next(err);
  }
};


