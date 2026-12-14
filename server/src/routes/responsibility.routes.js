/**
 * Departmental Responsibilities Routes
 * Mount point: /api/responsibilities
 */

const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');
const controller = require('../controllers/responsibility.controller');

router.use(auth);

// View uploaded documents for a responsibility
router.get('/:responsibilityId/documents', roleCheck('faculty', 'hod', 'admin', 'student'), controller.getDocuments);

// Upload any-format document for a responsibility (optionally notifies students)
router.post('/:responsibilityId/documents', roleCheck('faculty', 'hod', 'admin'), controller.uploadMiddleware, controller.uploadDocument);

// Delete an uploaded responsibility document
router.delete('/:responsibilityId/documents/:docId', roleCheck('faculty', 'hod', 'admin'), controller.deleteDocument);

// Publish a direct notification/circular from a responsibility (any faculty, HOD, or Admin)
router.post('/:responsibilityId/notify', roleCheck('faculty', 'hod', 'admin'), controller.uploadMiddleware, controller.publishNotification);

module.exports = router;
