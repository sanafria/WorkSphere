/**
 * Faculty Tasks Routes (Member 2 - Phase 3)
 * Mount point: /api/faculty
 */

const express = require('express');
const router = express.Router();
const facultyTaskController = require('../controllers/facultyTask.controller');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

router.use(auth);
router.use(roleCheck('faculty', 'hod', 'admin'));

router.get('/me/tasks', facultyTaskController.getFacultyTasks);
router.get('/me/tasks/:taskId', facultyTaskController.getTaskById);
router.patch('/me/tasks/:taskId/status', facultyTaskController.updateTaskStatus);
router.post('/me/tasks/:taskId/submissions', facultyTaskController.uploadSubmissionMiddleware, facultyTaskController.submitTaskDeliverable);
router.get('/me/tasks/:taskId/submissions', facultyTaskController.getTaskSubmissions);

module.exports = router;

