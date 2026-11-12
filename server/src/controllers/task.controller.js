/**
 * Task Controller with Multer attachment support (Person 3 - Phase 5)
 */

const taskService = require('../services/task.service');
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
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `task-submission-${uniqueSuffix}${ext}`);
  }
});

exports.uploadSubmissionMiddleware = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB
}).single('attachment');

exports.createTask = async (req, res, next) => {
  try {
    const userIdentifier = req.user ? req.user.identifier || req.user.email : 'HOD';
    const creatorUserId = req.user ? req.user.user_id : null;
    const task = await taskService.createTask(req.body, creatorUserId, userIdentifier);
    res.status(201).json({ success: true, message: 'Task created successfully', data: task });
  } catch (err) {
    next(err);
  }
};

exports.getTasks = async (req, res, next) => {
  try {
    const isFaculty = req.user.role === 'faculty';
    const filters = {
      facultyId: isFaculty ? req.user.identifier : req.query.facultyId,
      status: req.query.status,
      priority: req.query.priority,
      search: req.query.search
    };
    const tasks = await taskService.getTasks(filters);
    res.status(200).json({ success: true, count: tasks.length, data: tasks });
  } catch (err) {
    next(err);
  }
};

exports.getTaskById = async (req, res, next) => {
  try {
    const task = await taskService.getTaskById(req.params.id);
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });
    res.status(200).json({ success: true, data: task });
  } catch (err) {
    next(err);
  }
};

exports.transitionState = async (req, res, next) => {
  try {
    const { status } = req.body;
    const userIdentifier = req.user ? req.user.identifier || req.user.email : 'USER';
    const task = await taskService.transitionState(req.params.id, status, userIdentifier);
    res.status(200).json({ success: true, message: `Task status updated to '${status}'`, data: task });
  } catch (err) {
    next(err);
  }
};

exports.submitTask = async (req, res, next) => {
  try {
    const { remarks } = req.body;
    const userIdentifier = req.user ? req.user.identifier || req.user.email : 'FACULTY';
    const submission = await taskService.submitTask(req.params.id, remarks, req.file, userIdentifier);
    res.status(200).json({ success: true, message: 'Task submitted for review', data: submission });
  } catch (err) {
    if (req.file && fs.existsSync(req.file.path)) {
      try { fs.unlinkSync(req.file.path); } catch (e) {}
    }
    next(err);
  }
};

exports.reviewTask = async (req, res, next) => {
  try {
    const { decision, reviewer_comment } = req.body;
    const userIdentifier = req.user ? req.user.identifier || req.user.email : 'HOD';
    const result = await taskService.reviewTaskSubmission(req.params.id, decision, reviewer_comment, userIdentifier);
    res.status(200).json({ success: true, message: `Task marked as ${decision}`, data: result });
  } catch (err) {
    next(err);
  }
};

exports.completeTask = async (req, res, next) => {
  try {
    const userIdentifier = req.user ? req.user.identifier || req.user.email : 'HOD';
    const task = await taskService.completeTask(req.params.id, userIdentifier);
    res.status(200).json({ success: true, message: 'Task marked as Completed', data: task });
  } catch (err) {
    next(err);
  }
};

exports.downloadSubmissionFile = async (req, res, next) => {
  try {
    const task = await taskService.getTaskById(req.params.id);
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });

    const submission = task.submissions && task.submissions[0];
    if (!submission || !submission.attachment_path) {
      return res.status(404).json({ success: false, message: 'No attachment for this task' });
    }

    const fullPath = path.resolve(submission.attachment_path);
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ success: false, message: 'Attachment file missing on disk' });
    }

    res.download(fullPath);
  } catch (err) {
    next(err);
  }
};

