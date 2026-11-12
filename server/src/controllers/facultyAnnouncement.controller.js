/**
 * Faculty Announcements Controller (Member 2 - Phase 3)
 * Handles:
 * - GET /api/faculty/me/announcements
 */

const facultyAnnouncementService = require('../services/facultyAnnouncement.service');

exports.getFacultyAnnouncements = async (req, res, next) => {
  try {
    const facultyId = await facultyAnnouncementService.resolveFacultyId(req.user);
    const role = req.user ? req.user.role : 'faculty';
    const filters = {
      search: req.query.search
    };

    const list = await facultyAnnouncementService.getFacultyAnnouncements(facultyId, filters, role);

    res.status(200).json({
      success: true,
      faculty_id: facultyId,
      count: list.length,
      data: list
    });
  } catch (err) {
    next(err);
  }
};

