/**
 * Task Routes (Person 3 - Phase 5)
 */

const express = require('express');
const router = express.Router();
const taskController = require('../controllers/task.controller');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

router.use(auth);

// All authenticated faculty & HOD can view tasks
router.get('/', roleCheck(['faculty', 'hod', 'admin']), taskController.getTasks);
router.get('/:id', roleCheck(['faculty', 'hod', 'admin']), taskController.getTaskById);
router.get('/:id/download', roleCheck(['faculty', 'hod', 'admin']), taskController.downloadSubmissionFile);

// Faculty updates (start work, submit work)
router.patch('/:id/status', roleCheck(['faculty', 'hod', 'admin']), taskController.transitionState);
router.post('/:id/submit', roleCheck(['faculty', 'hod', 'admin']), taskController.uploadSubmissionMiddleware, taskController.submitTask);

// HOD only operations
router.post('/', roleCheck(['hod', 'admin']), taskController.createTask);
router.post('/:id/review', roleCheck(['hod', 'admin']), taskController.reviewTask);
router.post('/:id/complete', roleCheck(['hod', 'admin']), taskController.completeTask);

module.exports = router;

