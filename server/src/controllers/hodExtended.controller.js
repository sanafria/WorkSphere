/**
 * HOD Extended Controller
 * Handles all Department-Level Academic & Workflow APIs for HOD Module.
 */

const hodStudentService = require('../services/hodStudent.service');
const hodFacultyService = require('../services/hodFaculty.service');
const subjectAllocationService = require('../services/subjectAllocation.service');
const mentorAllocationService = require('../services/mentorAllocation.service');
const facultyWorkloadService = require('../services/facultyWorkload.service');
const academicMonitoringService = require('../services/academicMonitoring.service');
const concessionApprovalService = require('../services/concessionApproval.service');
const timetableService = require('../services/timetable.service');
const timetableImportExportService = require('../services/timetableImportExport.service');
const hodTaskService = require('../services/hodTask.service');
const meetingService = require('../services/meeting.service');
const announcementService = require('../services/announcement.service');
const reportService = require('../services/report.service');
const adminConfigService = require('../services/adminConfig.service');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const annUploadDir = path.join(__dirname, '../../uploads/announcements');
if (!fs.existsSync(annUploadDir)) {
  fs.mkdirSync(annUploadDir, { recursive: true });
}

const annStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, annUploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const base = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '_');
    const unique = Date.now() + '-' + Math.round(Math.random() * 1E6);
    cb(null, `${base}-${unique}${ext}`);
  }
});

const uploadAnnouncementMiddleware = multer({
  storage: annStorage,
  limits: { fileSize: 25 * 1024 * 1024 }
}).array('attachments', 10);

// ==================== Students ====================
const getDepartmentStudents = async (req, res, next) => {
  try {
    const { semester, section, search } = req.query;
    const department = req.user?.department || 'Information Science';
    const data = await hodStudentService.getDepartmentStudents(department, { semester, section, search });
    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    next(error);
  }
};

const getStudentDetails = async (req, res, next) => {
  try {
    const { usn } = req.params;
    const data = await hodStudentService.getStudentDetails(usn);
    if (!data) return res.status(404).json({ success: false, message: `Student ${usn} not found` });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

const getStudentAttendance = async (req, res, next) => {
  try {
    const { usn } = req.params;
    const data = await hodStudentService.getStudentAttendance(usn);
    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    next(error);
  }
};

const getStudentCie = async (req, res, next) => {
  try {
    const { usn } = req.params;
    const data = await hodStudentService.getStudentCie(usn);
    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    next(error);
  }
};

const getStudentEligibility = async (req, res, next) => {
  try {
    const { usn } = req.params;
    const data = await hodStudentService.getStudentEligibility(usn);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

const getAtRiskStudents = async (req, res, next) => {
  try {
    const { semester, section } = req.query;
    const department = req.user?.department || 'Information Science';
    const data = await hodStudentService.getAtRiskStudents(department, { semester, section });
    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    next(error);
  }
};

// ==================== Faculty ====================
const getDepartmentFaculty = async (req, res, next) => {
  try {
    const { search, department, skill } = req.query;
    const data = await hodFacultyService.getDepartmentFaculty({ search, department, skill });
    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    next(error);
  }
};

const getFacultyById = async (req, res, next) => {
  try {
    const { facultyId } = req.params;
    const data = await hodFacultyService.getFacultyById(facultyId);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

const getFacultySubjects = async (req, res, next) => {
  try {
    const { facultyId } = req.params;
    const { academic_year } = req.query;
    const data = await hodFacultyService.getFacultySubjects(facultyId, { academic_year });
    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    next(error);
  }
};

const getFacultyWorkloadById = async (req, res, next) => {
  try {
    const { facultyId } = req.params;
    const { academic_year } = req.query;
    const data = await hodFacultyService.getFacultyWorkload(facultyId, { academic_year });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

// ==================== Subjects & Allocations ====================
const getAllSubjects = async (req, res, next) => {
  try {
    const { semester, section, search, academic_year } = req.query;
    const data = await adminConfigService.getAllSubjects({ semester, section, search, academic_year });
    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    next(error);
  }
};

const getSubjectAllocations = async (req, res, next) => {
  try {
    const { academic_year, semester, section } = req.query;
    const data = await subjectAllocationService.getAllAllocations({ academic_year, semester, section });
    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    next(error);
  }
};

const createSubjectAllocation = async (req, res, next) => {
  try {
    const data = await subjectAllocationService.createAllocation(req.body);
    return res.status(201).json({ success: true, message: 'Subject allocated successfully', data });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const updateSubjectAllocation = async (req, res, next) => {
  try {
    const { allocationId } = req.params;
    const data = await subjectAllocationService.updateAllocation(allocationId, req.body);
    return res.status(200).json({ success: true, message: 'Subject allocation updated successfully', data });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const deleteSubjectAllocation = async (req, res, next) => {
  try {
    const { allocationId } = req.params;
    const result = await subjectAllocationService.deleteAllocation(allocationId);
    return res.status(200).json({ success: true, message: result.message });
  } catch (error) {
    next(error);
  }
};

// ==================== Mentor Allocation ====================
const getMentorAllocations = async (req, res, next) => {
  try {
    const { semester, section, faculty_id } = req.query;
    const data = await mentorAllocationService.getAllMentorAllocations({ semester, section, faculty_id });
    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    next(error);
  }
};

const createMentorAllocation = async (req, res, next) => {
  try {
    const result = await mentorAllocationService.assignMentor(req.body);
    return res.status(200).json(result);
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const deleteMentorAllocation = async (req, res, next) => {
  try {
    const { allocationId } = req.params;
    const result = await mentorAllocationService.removeMentorAssignment(allocationId);
    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

// ==================== Faculty Workload ====================
const getDepartmentFacultyWorkload = async (req, res, next) => {
  try {
    const adminConfigService = require('../services/adminConfig.service');
    const termInfo = await adminConfigService.getActiveSemesterTermInfo();
    const { academic_year } = req.query;
    const data = await facultyWorkloadService.getDepartmentWorkload({ academic_year });
    const norms = facultyWorkloadService.getNormsConfig();
    return res.status(200).json({
      success: true,
      count: data.length,
      active_term: termInfo.term,
      active_semesters: termInfo.semesters,
      data,
      norms
    });
  } catch (error) {
    next(error);
  }
};

const getActiveTerm = async (req, res, next) => {
  try {
    const adminConfigService = require('../services/adminConfig.service');
    const termInfo = await adminConfigService.getActiveSemesterTermInfo();
    return res.status(200).json({ success: true, data: termInfo });
  } catch (error) {
    next(error);
  }
};

const updateFacultyWorkloadProfile = async (req, res, next) => {
  try {
    const { facultyId } = req.params;
    const updated = await facultyWorkloadService.updateFacultyWorkloadProfile(facultyId, req.body);
    return res.status(200).json({ success: true, message: 'Faculty workload profile & roles updated', data: updated });
  } catch (error) {
    next(error);
  }
};

// ==================== Academic Monitoring ====================
const getAcademicAttendance = async (req, res, next) => {
  try {
    const { semester, section, subject_code } = req.query;
    const data = await academicMonitoringService.getAttendanceMonitoring({ semester, section, subject_code });
    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    next(error);
  }
};

const getAcademicCie = async (req, res, next) => {
  try {
    const { semester, section, subject_code } = req.query;
    const data = await academicMonitoringService.getCieMonitoring({ semester, section, subject_code });
    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    next(error);
  }
};

const getAcademicEligibility = async (req, res, next) => {
  try {
    const { semester, section } = req.query;
    const data = await academicMonitoringService.getEligibilityRegister({ semester, section });
    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    next(error);
  }
};

const getAcademicAtRisk = async (req, res, next) => {
  try {
    const { semester, section } = req.query;
    const data = await academicMonitoringService.getAtRiskStudents({ semester, section });
    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    next(error);
  }
};

// ==================== Concessions ====================
const getConcessions = async (req, res, next) => {
  try {
    const { status } = req.query;
    const data = await concessionApprovalService.getAllConcessions(status);
    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    next(error);
  }
};

const getConcessionById = async (req, res, next) => {
  try {
    const { requestId } = req.params;
    const data = await concessionApprovalService.getConcessionById(requestId);
    if (!data) return res.status(404).json({ success: false, message: 'Concession request not found' });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

const approveConcession = async (req, res, next) => {
  try {
    const { requestId } = req.params;
    const result = await concessionApprovalService.approveConcession(requestId, req.body);
    return res.status(200).json({ success: true, message: 'Concession request approved and faculty notified', data: result });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const rejectConcession = async (req, res, next) => {
  try {
    const { requestId } = req.params;
    const result = await concessionApprovalService.rejectConcession(requestId, req.body);
    return res.status(200).json({ success: true, message: 'Concession request rejected', data: result });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const grantConcession = async (req, res, next) => {
  try {
    const result = await concessionApprovalService.grantDirectConcession(req.body, req.user);
    return res.status(201).json({
      success: true,
      message: `Attendance concession granted for ${result.student_name} (${result.usn}). Formal notification dispatched to ${result.notification_dispatched?.faculty_name || 'concerned faculty'}.`,
      data: result
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

// ==================== Timetable ====================
const getTimetable = async (req, res, next) => {
  try {
    const { semester, section, day_of_week, faculty_id, faculty_name, academic_year } = req.query;
    const data = await timetableService.getTimetable({ semester, section, day_of_week, faculty_id, faculty_name, academic_year });
    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    next(error);
  }
};

const previewTimetableImport = async (req, res, next) => {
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
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const commitTimetableImport = async (req, res, next) => {
  try {
    const userIdentifier = req.user ? req.user.identifier || req.user.email : 'HOD';
    const { rows, entries, replaceExisting, is_published, skipConflicts, academic_year } = req.body;
    const result = await timetableImportExportService.commitImportedTimetable(
      rows || entries,
      { replaceExisting, is_published, skipConflicts, academic_year },
      userIdentifier
    );
    return res.status(200).json(result);
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const exportTimetable = async (req, res, next) => {
  try {
    const { format = 'pdf', semester, section, day_of_week, faculty_id, faculty_name, academic_year } = req.query;
    const result = await timetableImportExportService.exportTimetable(
      { semester, section, day_of_week, faculty_id, faculty_name, academic_year },
      format
    );
    res.setHeader('Content-Type', result.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
    return res.status(200).send(result.buffer);
  } catch (error) {
    next(error);
  }
};

const createTimetableEntry = async (req, res, next) => {
  try {
    const data = await timetableService.createTimetableEntry(req.body);
    return res.status(201).json({ success: true, message: 'Timetable entry added successfully', data });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const updateTimetableEntry = async (req, res, next) => {
  try {
    const { entryId } = req.params;
    const data = await timetableService.updateTimetableEntry(entryId, req.body);
    return res.status(200).json({ success: true, message: 'Timetable entry updated successfully', data });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const deleteTimetableEntry = async (req, res, next) => {
  try {
    const { entryId } = req.params;
    const result = await timetableService.deleteTimetableEntry(entryId);
    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

const publishTimetable = async (req, res, next) => {
  try {
    const { semester, section, academic_year } = req.body;
    if (!semester || !section) {
      return res.status(400).json({ success: false, message: 'Semester and section are required' });
    }
    const result = await timetableService.publishTimetable(semester, section, academic_year);
    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

const generateConflictFreeTimetable = async (req, res, next) => {
  try {
    const userIdentifier = req.user ? req.user.identifier || req.user.email : 'HOD';
    const result = await timetableService.generateConflictFreeTimetable({
      ...req.body,
      userIdentifier
    });
    return res.status(200).json(result);
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

// ==================== Tasks ====================
const getTasks = async (req, res, next) => {
  try {
    const { status, priority, search } = req.query;
    const data = await hodTaskService.getAllTasks({ status, priority, search });
    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    next(error);
  }
};

const createTask = async (req, res, next) => {
  try {
    const creatorUserId = (req.user && req.user.user_id) ? req.user.user_id : null;
    const data = await hodTaskService.createTask(req.body, creatorUserId);
    return res.status(201).json({ success: true, message: 'Task assigned successfully', data });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const updateTask = async (req, res, next) => {
  try {
    const { taskId } = req.params;
    const data = await hodTaskService.updateTask(taskId, req.body);
    return res.status(200).json({ success: true, message: 'Task updated successfully', data });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const deleteTask = async (req, res, next) => {
  try {
    const { taskId } = req.params;
    const result = await hodTaskService.deleteTask(taskId);
    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

const getTaskSubmissions = async (req, res, next) => {
  try {
    const { taskId } = req.params;
    const data = await hodTaskService.getTaskSubmissions(taskId);
    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    next(error);
  }
};

// ==================== Meetings & MoM ====================
const getMeetings = async (req, res, next) => {
  try {
    const data = await meetingService.getAllMeetings();
    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    next(error);
  }
};

const createMeeting = async (req, res, next) => {
  try {
    const creatorUserId = req.user ? (req.user.user_id || req.user.id) : null;
    const userIdentifier = req.user ? (req.user.identifier || req.user.email) : 'HOD';
    const data = await meetingService.createMeeting(req.body, creatorUserId, userIdentifier);
    return res.status(201).json({ success: true, message: 'Meeting scheduled successfully', data });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const deleteMeeting = async (req, res, next) => {
  try {
    const { meetingId } = req.params;
    await meetingService.deleteMeeting(meetingId);
    return res.status(200).json({ success: true, message: 'Meeting deleted successfully' });
  } catch (error) {
    next(error);
  }
};

const recordMinutes = async (req, res, next) => {
  try {
    const { meetingId } = req.params;
    const { minutes } = req.body;
    if (!minutes) return res.status(400).json({ success: false, message: 'Minutes text is required' });
    const data = await meetingService.recordMinutes(meetingId, minutes);
    return res.status(200).json({ success: true, message: 'Minutes of meeting recorded successfully', data });
  } catch (error) {
    next(error);
  }
};

const getActionItems = async (req, res, next) => {
  try {
    const { meetingId } = req.params;
    const data = await meetingService.getActionItems(meetingId);
    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    next(error);
  }
};

const addActionItem = async (req, res, next) => {
  try {
    const { meetingId } = req.params;
    const data = await meetingService.addActionItem(meetingId, req.body);
    return res.status(201).json({ success: true, message: 'Action item recorded', data });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const updateActionItemStatus = async (req, res, next) => {
  try {
    const { itemId } = req.params;
    let status = req.body?.status || req.query?.status || 'Completed';
    const data = await meetingService.updateActionItemStatus(itemId, status);
    return res.status(200).json({ success: true, message: 'Action item status updated', data });
  } catch (error) {
    next(error);
  }
};

const updateMeetingExcerpts = async (req, res, next) => {
  try {
    const { meetingId } = req.params;
    const data = await meetingService.updateMeetingExcerpts(meetingId, req.body || {});
    return res.status(200).json({ success: true, message: 'Meeting excerpts updated successfully', data });
  } catch (error) {
    next(error);
  }
};

const signMeetingAttendance = async (req, res, next) => {
  try {
    const { meetingId } = req.params;
    const data = await meetingService.signMeetingAttendance(meetingId, req.user);
    return res.status(200).json({ success: true, message: 'Meeting attendance signed', data });
  } catch (error) {
    next(error);
  }
};

// ==================== Announcements ====================
const getAnnouncements = async (req, res, next) => {
  try {
    const { target } = req.query;
    const data = await announcementService.getAllAnnouncements(target);
    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    next(error);
  }
};

const createAnnouncement = async (req, res, next) => {
  try {
    const publisherId = req.user ? (req.user.user_id || req.user.id) : null;
    const publisherName = req.user ? (req.user.name || req.user.email) : 'HOD';

    // Parse attachments from files or body
    let attachments = [];
    if (req.files && req.files.length > 0) {
      attachments = req.files.map(f => ({
        name: f.originalname,
        url: `/uploads/announcements/${f.filename}`,
        size: f.size,
        type: f.mimetype
      }));
    }
    if (req.body.attachments) {
      try {
        const bodyAtt = typeof req.body.attachments === 'string' ? JSON.parse(req.body.attachments) : req.body.attachments;
        if (Array.isArray(bodyAtt)) {
          attachments = attachments.concat(bodyAtt);
        }
      } catch (_) { }
    }

    const data = await announcementService.createAnnouncement({ ...req.body, attachments }, publisherId, publisherName);
    return res.status(201).json({ success: true, message: 'Announcement published successfully', data });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const updateAnnouncement = async (req, res, next) => {
  try {
    const { announcementId } = req.params;
    const data = await announcementService.updateAnnouncement(announcementId, req.body);
    return res.status(200).json({ success: true, message: 'Announcement updated successfully', data });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const toggleAnnouncementStatus = async (req, res, next) => {
  try {
    const { announcementId } = req.params;
    const { status } = req.body;
    if (!status) return res.status(400).json({ success: false, message: 'Status is required' });
    const data = await announcementService.toggleAnnouncementStatus(announcementId, status);
    return res.status(200).json({ success: true, message: `Announcement status set to ${status}`, data });
  } catch (error) {
    next(error);
  }
};

const deleteAnnouncement = async (req, res, next) => {
  try {
    const { announcementId } = req.params;
    await announcementService.deleteAnnouncement(announcementId);
    return res.status(200).json({ success: true, message: 'Announcement deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// ==================== Reports ====================
const getHodAttendanceReport = async (req, res, next) => {
  try {
    const { semester, section, subject_code } = req.query;
    const data = await reportService.getHodAttendanceReport({ semester, section, subject_code });
    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    next(error);
  }
};

const getHodCieReport = async (req, res, next) => {
  try {
    const { semester, section, subject_code } = req.query;
    const data = await reportService.getHodCieReport({ semester, section, subject_code });
    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    next(error);
  }
};

const getHodEligibilityReport = async (req, res, next) => {
  try {
    const { semester, section, subject_code } = req.query;
    const data = await reportService.getHodEligibilityReport({ semester, section, subject_code });
    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    next(error);
  }
};

const getHodWorkloadReport = async (req, res, next) => {
  try {
    const data = await reportService.getHodWorkloadReport();
    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    next(error);
  }
};

const getHodConcessionReport = async (req, res, next) => {
  try {
    const data = await reportService.getHodConcessionReport();
    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllSubjects,
  getDepartmentStudents,
  getStudentDetails,
  getStudentAttendance,
  getStudentCie,
  getStudentEligibility,
  getAtRiskStudents,
  getDepartmentFaculty,
  getFacultyById,
  getFacultySubjects,
  getFacultyWorkloadById,
  getSubjectAllocations,
  createSubjectAllocation,
  updateSubjectAllocation,
  deleteSubjectAllocation,
  getMentorAllocations,
  createMentorAllocation,
  deleteMentorAllocation,
  getDepartmentFacultyWorkload,
  updateFacultyWorkloadProfile,
  getActiveTerm,
  getAcademicAttendance,
  getAcademicCie,
  getAcademicEligibility,
  getAcademicAtRisk,
  getConcessions,
  getConcessionById,
  approveConcession,
  rejectConcession,
  grantConcession,
  getTimetable,
  previewTimetableImport,
  commitTimetableImport,
  exportTimetable,
  createTimetableEntry,
  updateTimetableEntry,
  deleteTimetableEntry,
  publishTimetable,
  generateConflictFreeTimetable,
  getTasks,
  createTask,
  updateTask,
  deleteTask,
  getTaskSubmissions,
  getMeetings,
  createMeeting,
  updateMeetingExcerpts,
  signMeetingAttendance,
  deleteMeeting,
  recordMinutes,
  getActionItems,
  addActionItem,
  updateActionItemStatus,
  uploadAnnouncementMiddleware,
  getAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  toggleAnnouncementStatus,
  deleteAnnouncement,
  getHodAttendanceReport,
  getHodCieReport,
  getHodEligibilityReport,
  getHodWorkloadReport,
  getHodConcessionReport
};

