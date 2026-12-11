/**
 * Reports Routes (Person 2 - Phase 6)
 */

const express = require('express');
const router = express.Router();
const reportController = require('../controllers/report.controller');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

router.use(auth);

// HOD, Admin & Faculty can access reports
router.get('/', roleCheck(['hod', 'admin', 'faculty']), reportController.getReportJson);
router.get('/data', roleCheck(['hod', 'admin', 'faculty']), reportController.getReportJson);
router.get('/pdf', roleCheck(['hod', 'admin', 'faculty']), reportController.exportPdfReport);

module.exports = router;

