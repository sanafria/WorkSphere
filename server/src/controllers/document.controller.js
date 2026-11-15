/**
 * Document Controller with Multer PDF upload support (Person 2 - Phase 5)
 */

const documentService = require('../services/document.service');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadDir = path.join(__dirname, '../../uploads/documents');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `faculty-doc-${uniqueSuffix}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  // Accept all kinds of files (no restrictions)
  cb(null, true);
};

exports.uploadMiddleware = multer({
  storage,
  fileFilter
  // No limit on file size
}).single('document');

exports.uploadDocument = async (req, res, next) => {
  try {
    const facultyId = req.user.identifier;
    const { title, category } = req.body;
    const doc = await documentService.uploadDocument(facultyId, title, category, req.file);
    res.status(201).json({ success: true, message: 'Document uploaded successfully', data: doc });
  } catch (err) {
    if (req.file && fs.existsSync(req.file.path)) {
      try { fs.unlinkSync(req.file.path); } catch (e) {}
    }
    next(err);
  }
};

exports.getMyDocuments = async (req, res, next) => {
  try {
    const facultyId = req.user.identifier;
    const filters = {
      category: req.query.category,
      search: req.query.search
    };
    const docs = await documentService.getFacultyDocuments(facultyId, filters);
    res.status(200).json({ success: true, count: docs.length, data: docs });
  } catch (err) {
    next(err);
  }
};

exports.downloadDocument = async (req, res, next) => {
  try {
    const facultyId = req.user.identifier;
    const isHod = req.user.role === 'hod' || req.user.role === 'admin';
    const { doc, fullPath } = await documentService.getDocumentForDownload(req.params.id, facultyId, isHod);

    const ext = path.extname(fullPath) || path.extname(doc.file_path) || '';
    const downloadName = doc.title.toLowerCase().endsWith(ext.toLowerCase()) ? doc.title : `${doc.title}${ext}`;
    res.download(fullPath, downloadName);
  } catch (err) {
    next(err);
  }
};

exports.deleteDocument = async (req, res, next) => {
  try {
    const facultyId = req.user.identifier;
    const isHod = req.user.role === 'hod' || req.user.role === 'admin';
    const result = await documentService.deleteDocument(req.params.id, facultyId, isHod);
    res.status(200).json({ success: true, message: result.message });
  } catch (err) {
    next(err);
  }
};

