/**
 * Faculty Meetings & Action Items Controller (Member 2 - Phase 3)
 * Handles:
 * - GET /api/faculty/me/meetings
 * - GET /api/faculty/me/meetings/:meetingId
 * - GET /api/faculty/me/action-items
 * - PATCH /api/faculty/me/action-items/:actionItemId/status
 */

const facultyMeetingService = require('../services/facultyMeeting.service');

exports.getFacultyMeetings = async (req, res, next) => {
  try {
    const facultyId = await facultyMeetingService.resolveFacultyId(req.user);
    const role = req.user ? req.user.role : 'faculty';

    const meetings = await facultyMeetingService.getFacultyMeetings(facultyId, role);

    res.status(200).json({
      success: true,
      faculty_id: facultyId,
      count: meetings.length,
      data: meetings
    });
  } catch (err) {
    next(err);
  }
};

exports.getMeetingById = async (req, res, next) => {
  try {
    const facultyId = await facultyMeetingService.resolveFacultyId(req.user);
    const role = req.user ? req.user.role : 'faculty';
    const { meetingId } = req.params;

    const meeting = await facultyMeetingService.getMeetingById(facultyId, meetingId, role);
    if (!meeting) {
      return res.status(404).json({ success: false, message: 'Meeting not found' });
    }

    res.status(200).json({
      success: true,
      data: meeting
    });
  } catch (err) {
    next(err);
  }
};

exports.getFacultyActionItems = async (req, res, next) => {
  try {
    const facultyId = await facultyMeetingService.resolveFacultyId(req.user);
    const role = req.user ? req.user.role : 'faculty';

    const items = await facultyMeetingService.getFacultyActionItems(facultyId, role);

    res.status(200).json({
      success: true,
      faculty_id: facultyId,
      count: items.length,
      data: items
    });
  } catch (err) {
    next(err);
  }
};

exports.updateActionItemStatus = async (req, res, next) => {
  try {
    const facultyId = await facultyMeetingService.resolveFacultyId(req.user);
    const role = req.user ? req.user.role : 'faculty';
    const userIdentifier = req.user ? req.user.identifier : facultyId;
    const { actionItemId } = req.params;
    let status = req.body && req.body.status;
    if (!status && typeof req.body === 'string') {
      try {
        const parsed = JSON.parse(req.body);
        status = parsed.status;
      } catch (_) {}
    }

    if (!status) {
      return res.status(400).json({ success: false, message: 'Status is required' });
    }

    const updated = await facultyMeetingService.updateActionItemStatus(
      facultyId,
      actionItemId,
      status,
      role,
      userIdentifier
    );

    res.status(200).json({
      success: true,
      message: 'Action item status updated successfully',
      data: updated
    });
  } catch (err) {
    next(err);
  }
};

