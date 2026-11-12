/**
 * Subject & Configuration Routes (Person 2 - Phase 2)
 */

const express = require('express');
const router = express.Router();
const subjectController = require('../controllers/subject.controller');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

// Public to authenticated users (faculty and HOD need subject and faculty lists)
router.use(auth);

// Subject Listing & Lookups
router.get('/', subjectController.getAllSubjects);
router.get('/faculty-list', subjectController.getFacultyList);
router.get('/config', subjectController.getConfig);
router.get('/:id', subjectController.getSubjectById);

// Admin / HOD only operations
router.post('/', roleCheck(['hod', 'admin']), subjectController.createSubject);
router.put('/:id', roleCheck(['hod', 'admin']), subjectController.updateSubject);
router.patch('/:id/assign-faculty', roleCheck(['hod', 'admin']), subjectController.assignFaculty);
router.delete('/:id', roleCheck(['hod', 'admin']), subjectController.deleteSubject);
router.post('/config/update', roleCheck(['hod', 'admin']), subjectController.updateConfig);

module.exports = router;

