/**
 * Faculty Document Routes (Person 2 - Phase 5)
 */

const express = require('express');
const router = express.Router();
const documentController = require('../controllers/document.controller');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

router.use(auth);

// Private to Faculty (and Admin for download/delete oversight)
router.get('/', roleCheck(['faculty']), documentController.getMyDocuments);
router.post('/upload', roleCheck(['faculty']), documentController.uploadMiddleware, documentController.uploadDocument);
router.get('/:id/download', roleCheck(['faculty', 'hod', 'admin']), documentController.downloadDocument);
router.delete('/:id', roleCheck(['faculty', 'hod', 'admin']), documentController.deleteDocument);

module.exports = router;

