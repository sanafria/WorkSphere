/**
 * Meeting (MoM) Controller (Person 1 - Phase 5)
 */

const meetingService = require('../services/meeting.service');

exports.createMeeting = async (req, res, next) => {
  try {
    const creatorUserId = req.user ? req.user.user_id : null;
    const userIdentifier = req.user ? req.user.identifier || req.user.email : 'HOD';
    const meeting = await meetingService.createMeeting(req.body, creatorUserId, userIdentifier);
    res.status(201).json({ success: true, message: 'Meeting created successfully', data: meeting });
  } catch (err) {
    next(err);
  }
};

exports.getMeetings = async (req, res, next) => {
  try {
    const meetings = await meetingService.getMeetings();
    res.status(200).json({ success: true, count: meetings.length, data: meetings });
  } catch (err) {
    next(err);
  }
};

exports.getMeetingById = async (req, res, next) => {
  try {
    const meeting = await meetingService.getMeetingById(req.params.id);
    if (!meeting) return res.status(404).json({ success: false, message: 'Meeting not found' });
    res.status(200).json({ success: true, data: meeting });
  } catch (err) {
    next(err);
  }
};

exports.convertActionItemToTask = async (req, res, next) => {
  try {
    const userIdentifier = req.user ? req.user.identifier || req.user.email : 'HOD';
    const result = await meetingService.convertActionItemToTask(req.params.actionItemId, userIdentifier);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

exports.updateMeetingExcerpts = async (req, res, next) => {
  try {
    const updated = await meetingService.updateMeetingExcerpts(req.params.id, req.body || {});
    res.status(200).json({ success: true, message: 'Meeting excerpts saved successfully', data: updated });
  } catch (err) {
    next(err);
  }
};

exports.signMeetingAttendance = async (req, res, next) => {
  try {
    const updated = await meetingService.signMeetingAttendance(req.params.id, req.user);
    res.status(200).json({ success: true, message: 'MoM Attendance signed successfully', data: updated });
  } catch (err) {
    next(err);
  }
};

exports.deleteMeeting = async (req, res, next) => {
  try {
    await meetingService.deleteMeeting(req.params.id);
    res.status(200).json({ success: true, message: 'Meeting deleted successfully' });
  } catch (err) {
    next(err);
  }
};



