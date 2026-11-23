const multer = require('multer');
const path = require('path');
const fs = require('fs');
const inchargeReportService = require('../services/inchargeReport.service');

const uploadDir = path.join(__dirname, '../../uploads/incharge');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `incharge-${uniqueSuffix}${ext}`);
  }
});

exports.uploadFileMiddleware = multer({
  storage,
  fileFilter: (req, file, cb) => cb(null, true)
}).single('file');

exports.getFolders = async (req, res, next) => {
  try {
    const data = await inchargeReportService.getFolders();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

exports.createFolder = async (req, res, next) => {
  try {
    const data = await inchargeReportService.createFolder(req.body, req.user);
    res.status(201).json({ success: true, message: 'Subfolder created successfully', data });
  } catch (err) {
    next(err);
  }
};

exports.deleteFolder = async (req, res, next) => {
  try {
    const data = await inchargeReportService.deleteFolder(parseInt(req.params.folderId, 10), req.user);
    res.json({ success: true, message: 'Subfolder deleted', data });
  } catch (err) {
    next(err);
  }
};

exports.getFilesByFolder = async (req, res, next) => {
  try {
    const data = await inchargeReportService.getFilesByFolder(parseInt(req.params.folderId, 10));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

exports.uploadFile = async (req, res, next) => {
  try {
    const data = await inchargeReportService.uploadFile(
      parseInt(req.params.folderId, 10),
      req.body,
      req.file,
      req.user
    );
    res.status(201).json({ success: true, message: 'File uploaded successfully', data });
  } catch (err) {
    next(err);
  }
};

exports.downloadFile = async (req, res, next) => {
  try {
    const file = await inchargeReportService.getFileById(parseInt(req.params.fileId, 10));
    const absPath = path.join(__dirname, '../../', file.file_path.replace(/^\/+/, ''));
    if (!fs.existsSync(absPath)) {
      return res.status(404).json({ success: false, message: 'File not found on server' });
    }
    res.download(absPath, file.original_filename);
  } catch (err) {
    next(err);
  }
};

exports.deleteFile = async (req, res, next) => {
  try {
    const data = await inchargeReportService.deleteFile(parseInt(req.params.fileId, 10), req.user);
    res.json({ success: true, message: 'File deleted', data });
  } catch (err) {
    next(err);
  }
};
