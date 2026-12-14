/**
 * Faculty Routes
 * Mount point: /api/faculty
 */

const express = require('express');
const facultyController = require('../controllers/faculty.controller');
const facultyTimelineController = require('../controllers/facultyTimeline.controller');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

const router = express.Router();

/**
 * @route   GET /api/faculty/me/overview
 * @desc    Get logged-in faculty member's dashboard overview
 * @access  Private (faculty, hod, admin)
 */
router.get('/me/overview', auth, roleCheck('faculty', 'hod', 'admin'), facultyController.getMyOverview);
router.get('/me/allocations', auth, roleCheck('faculty', 'hod', 'admin'), facultyController.getMyAllocations);
router.get('/me/timetable', auth, roleCheck('faculty', 'hod', 'admin'), facultyController.getMyTimetable);

// LinkedIn-style Career Timeline, Education & Skills (Self-Service for Faculty/HOD/Admin)
router.get('/me/timeline', auth, roleCheck('faculty', 'hod', 'admin'), facultyTimelineController.getMyTimeline);
router.put('/me/bio', auth, roleCheck('faculty', 'hod', 'admin'), facultyTimelineController.updateBio);
router.post('/me/experiences', auth, roleCheck('faculty', 'hod', 'admin'), facultyTimelineController.addExperience);
router.put('/me/experiences/:expId', auth, roleCheck('faculty', 'hod', 'admin'), facultyTimelineController.updateExperience);
router.delete('/me/experiences/:expId', auth, roleCheck('faculty', 'hod', 'admin'), facultyTimelineController.deleteExperience);
router.post('/me/education', auth, roleCheck('faculty', 'hod', 'admin'), facultyTimelineController.addEducation);
router.put('/me/education/:eduId', auth, roleCheck('faculty', 'hod', 'admin'), facultyTimelineController.updateEducation);
router.delete('/me/education/:eduId', auth, roleCheck('faculty', 'hod', 'admin'), facultyTimelineController.deleteEducation);
router.post('/me/skills', auth, roleCheck('faculty', 'hod', 'admin'), facultyTimelineController.addSkill);
router.delete('/me/skills/:skillId', auth, roleCheck('faculty', 'hod', 'admin'), facultyTimelineController.deleteSkill);

// Google Scholar & Publications Endpoints (Self-Service)
router.get('/me/publications', auth, roleCheck('faculty', 'hod', 'admin'), facultyTimelineController.getMyPublications);
router.post('/me/publications/sync', auth, roleCheck('faculty', 'hod', 'admin'), facultyTimelineController.syncPublications);
router.post('/me/publications/sync-payload', auth, roleCheck('faculty', 'hod', 'admin'), facultyTimelineController.syncBookmarkletPayload);
router.post('/me/publications/import', auth, roleCheck('faculty', 'hod', 'admin'), facultyTimelineController.importPublications);
router.post('/me/publications/doi', auth, roleCheck('faculty', 'hod', 'admin'), facultyTimelineController.importPublications);
router.post('/me/publications', auth, roleCheck('faculty', 'hod', 'admin'), facultyTimelineController.addPublication);
router.put('/me/publications/:pubId', auth, roleCheck('faculty', 'hod', 'admin'), facultyTimelineController.updatePublication);
router.delete('/me/publications/:pubId', auth, roleCheck('faculty', 'hod', 'admin'), facultyTimelineController.deletePublication);

/**
 * @route   GET /api/faculty/list
 * @desc    Get all faculty members for selection dropdowns
 * @access  Private
 */
router.get('/list', auth, facultyController.getFacultyList);

// Per-faculty Timeline + Peer Endorsement + HOD/Admin Management
router.get('/:facultyId/timeline', auth, facultyTimelineController.getTimelineById);
router.put('/:facultyId/bio', auth, facultyTimelineController.updateBio);
router.post('/:facultyId/experiences', auth, facultyTimelineController.addExperience);
router.put('/:facultyId/experiences/:expId', auth, facultyTimelineController.updateExperience);
router.delete('/:facultyId/experiences/:expId', auth, facultyTimelineController.deleteExperience);
router.post('/:facultyId/education', auth, facultyTimelineController.addEducation);
router.put('/:facultyId/education/:eduId', auth, facultyTimelineController.updateEducation);
router.delete('/:facultyId/education/:eduId', auth, facultyTimelineController.deleteEducation);
router.post('/:facultyId/skills', auth, facultyTimelineController.addSkill);
router.delete('/:facultyId/skills/:skillId', auth, facultyTimelineController.deleteSkill);
router.post('/:facultyId/skills/:skillId/endorse', auth, facultyTimelineController.endorseSkill);

// Per-faculty Google Scholar & Publications Endpoints
router.get('/:facultyId/publications', auth, facultyTimelineController.getPublicationsById);
router.post('/:facultyId/publications/sync', auth, facultyTimelineController.syncPublications);
router.post('/:facultyId/publications/sync-payload', auth, facultyTimelineController.syncBookmarkletPayload);
router.post('/:facultyId/publications/import', auth, facultyTimelineController.importPublications);
router.post('/:facultyId/publications/doi', auth, facultyTimelineController.importPublications);
router.post('/:facultyId/publications', auth, facultyTimelineController.addPublication);
router.put('/:facultyId/publications/:pubId', auth, facultyTimelineController.updatePublication);
router.delete('/:facultyId/publications/:pubId', auth, facultyTimelineController.deletePublication);

/**
 * @route   GET /api/faculty/profile/:facultyId or /api/faculty/:facultyId
 * @desc    Get live, accurate academic profile, allocated subjects, mentees, and LinkedIn timeline
 * @access  Private (all authenticated users: students, faculty, hod, admin)
 */
router.get('/profile/:facultyId', auth, facultyController.getFacultyProfileById);
router.get('/:facultyId', auth, facultyController.getFacultyProfileById);

module.exports = router;
