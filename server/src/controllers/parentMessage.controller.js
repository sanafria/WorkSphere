const parentMessageService = require('../services/parentMessage.service');

exports.getMenteeParentMessages = async (req, res, next) => {
  try {
    const facultyIdentifier = req.user.faculty_id || req.user.user_id || req.user.email || req.user.identifier;
    const data = await parentMessageService.getMenteeParentMessages(facultyIdentifier, req.params.usn);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

exports.sendParentMessage = async (req, res, next) => {
  try {
    const facultyIdentifier = req.user.faculty_id || req.user.user_id || req.user.email || req.user.identifier;
    const created = await parentMessageService.sendParentMessage(facultyIdentifier, req.params.usn, req.body);
    res.status(201).json({
      success: true,
      message: 'Message sent and delivered to parent successfully',
      data: created
    });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

exports.verifyParentAndGetMessages = async (req, res, next) => {
  try {
    const data = await parentMessageService.verifyParentAndGetMessages(req.body);
    res.status(200).json({ success: true, data });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

exports.markMessageAsRead = async (req, res, next) => {
  try {
    const updated = await parentMessageService.markMessageAsRead(req.params.messageId, req.body.usn);
    res.status(200).json({ success: true, data: updated });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

exports.replyToMentorMessage = async (req, res, next) => {
  try {
    const updated = await parentMessageService.replyToMentorMessage(req.params.messageId, req.body.usn, req.body.reply);
    res.status(200).json({
      success: true,
      message: 'Reply sent to mentor successfully',
      data: updated
    });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};
