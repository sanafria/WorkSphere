/**
 * Faculty Tasks Controller (Member 2 - Phase 3)
 * Handles:
 * - GET /api/faculty/me/tasks
 * - GET /api/faculty/me/tasks/:taskId
 * - PATCH /api/faculty/me/tasks/:taskId/status
 * - POST /api/faculty/me/tasks/:taskId/submissions
 * - GET /api/faculty/me/tasks/:taskId/submissions
 */

const facultyTaskService = require('../services/facultyTask.service');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadDir = path.join(__dirname, '../../uploads/tasks');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `task-deliverable-${uniqueSuffix}${ext}`);
  }
});

exports.uploadSubmissionMiddleware = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB
}).single('attachment');

exports.getFacultyTasks = async (req, res, next) => {
  try {
    const facultyId = await facultyTaskService.resolveFacultyId(req.user);
    const role = req.user ? req.user.role : 'faculty';
    const filters = {
      status: req.query.status,
      priority: req.query.priority,
      search: req.query.search
    };

    const tasks = await facultyTaskService.getFacultyTasks(facultyId, filters, role);

    res.status(200).json({
      success: true,
      faculty_id: facultyId,
      count: tasks.length,
      data: tasks
    });
  } catch (err) {
    next(err);
  }
};

exports.getTaskById = async (req, res, next) => {
  try {
    const facultyId = await facultyTaskService.resolveFacultyId(req.user);
    const role = req.user ? req.user.role : 'faculty';
    const { taskId } = req.params;

    const task = await facultyTaskService.getTaskById(facultyId, taskId, role);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    res.status(200).json({
      success: true,
      data: task
    });
  } catch (err) {
    next(err);
  }
};

exports.updateTaskStatus = async (req, res, next) => {
  try {
    const facultyId = await facultyTaskService.resolveFacultyId(req.user);
    const role = req.user ? req.user.role : 'faculty';
    const userIdentifier = req.user ? req.user.identifier : facultyId;
    const { taskId } = req.params;
    const { status } = req.body || {};

    if (!status) {
      return res.status(400).json({ success: false, message: 'Status is required' });
    }

    const updated = await facultyTaskService.updateTaskStatus(
      facultyId,
      taskId,
      status,
      role,
      userIdentifier
    );

    res.status(200).json({
      success: true,
      message: 'Task status updated successfully',
      data: updated
    });
  } catch (err) {
    next(err);
  }
};

exports.submitTaskDeliverable = async (req, res, next) => {
  try {
    const facultyId = await facultyTaskService.resolveFacultyId(req.user);
    const role = req.user ? req.user.role : 'faculty';
    const userIdentifier = req.user ? req.user.identifier : facultyId;
    const { taskId } = req.params;

    const result = await facultyTaskService.submitTaskDeliverable(
      facultyId,
      taskId,
      req.body || {},
      req.file || null,
      role,
      userIdentifier
    );

    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
};

exports.getTaskSubmissions = async (req, res, next) => {
  try {
    const facultyId = await facultyTaskService.resolveFacultyId(req.user);
    const role = req.user ? req.user.role : 'faculty';
    const { taskId } = req.params;

    const submissions = await facultyTaskService.getTaskSubmissions(facultyId, taskId, role);

    res.status(200).json({
      success: true,
      count: submissions.length,
      data: submissions
    });
  } catch (err) {
    next(err);
  }
};

