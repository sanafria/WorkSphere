const express = require('express');
const router = express.Router();
const parentMessageController = require('../controllers/parentMessage.controller');

// Public / Parent Portal endpoints (verified via Student USN + Registered Parent Phone or DOB)
router.post('/access', parentMessageController.verifyParentAndGetMessages);
router.post('/messages/:messageId/read', parentMessageController.markMessageAsRead);
router.post('/messages/:messageId/reply', parentMessageController.replyToMentorMessage);

module.exports = router;
