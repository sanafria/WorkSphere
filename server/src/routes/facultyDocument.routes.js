/**
 * Faculty Documents Repository Routes (Member 2 - Phase 3)
 * Mount point: /api/faculty
 */

const express = require('express');
const router = express.Router();
const facultyDocumentController = require('../controllers/facultyDocument.controller');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

router.use(auth);
router.use(roleCheck('faculty', 'hod', 'admin'));

router.get('/me/documents', facultyDocumentController.getFacultyDocuments);
router.post('/me/documents', facultyDocumentController.uploadDocumentMiddleware, facultyDocumentController.uploadDocument);
router.get('/me/documents/:documentId/download', facultyDocumentController.downloadDocument);
router.delete('/me/documents/:documentId', facultyDocumentController.deleteDocument);

module.exports = router;

