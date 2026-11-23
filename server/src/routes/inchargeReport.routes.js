const express = require('express');
const router = express.Router();
const controller = require('../controllers/inchargeReport.controller');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

router.use(auth);
router.use(roleCheck('faculty', 'hod', 'admin'));

router.get('/folders', controller.getFolders);
router.post('/folders', controller.createFolder);
router.delete('/folders/:folderId', controller.deleteFolder);

router.get('/folders/:folderId/files', controller.getFilesByFolder);
router.post('/folders/:folderId/files', controller.uploadFileMiddleware, controller.uploadFile);

router.get('/files/:fileId/download', controller.downloadFile);
router.delete('/files/:fileId', controller.deleteFile);

module.exports = router;
