/**
 * Audit Trail Routes (Person 3 - Phase 6)
 */

const express = require('express');
const router = express.Router();
const auditController = require('../controllers/audit.controller');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

router.use(auth);

// HOD / Admin exclusive
router.get('/', roleCheck(['hod', 'admin']), auditController.getAuditLogs);

module.exports = router;

