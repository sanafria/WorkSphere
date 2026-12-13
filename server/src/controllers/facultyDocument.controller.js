/**
 * Faculty Documents Controller (Member 2 - Phase 3)
 * Handles:
 * - GET /api/faculty/me/documents
 * - POST /api/faculty/me/documents
 * - GET /api/faculty/me/documents/:documentId/download
 * - DELETE /api/faculty/me/documents/:documentId
 */

const facultyDocumentService = require('../services/facultyDocument.service');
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
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `faculty-doc-${uniqueSuffix}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  // Accept all kinds of files (PDF, DOCX, XLSX, Images, ZIP, Video, Code, etc.)
  cb(null, true);
};

exports.uploadDocumentMiddleware = multer({
  storage,
  fileFilter
  // No limit on file size
}).single('document');

exports.getFacultyDocuments = async (req, res, next) => {
  try {
    const facultyId = await facultyDocumentService.resolveFacultyId(req.user);
    const role = req.user ? req.user.role : 'faculty';
    const filters = {
      category: req.query.category,
      search: req.query.search
    };

    const docs = await facultyDocumentService.getFacultyDocuments(facultyId, filters, role);

    res.status(200).json({
      success: true,
      faculty_id: facultyId,
      count: docs.length,
      data: docs
    });
  } catch (err) {
    next(err);
  }
};

exports.uploadDocument = async (req, res, next) => {
  try {
    const facultyId = await facultyDocumentService.resolveFacultyId(req.user);
    const role = req.user ? req.user.role : 'faculty';
    const userIdentifier = req.user ? req.user.identifier : facultyId;

    const result = await facultyDocumentService.uploadDocument(
      facultyId,
      req.body || {},
      req.file || null,
      role,
      userIdentifier
    );

    res.status(201).json(result);
  } catch (err) {
    if (req.file && fs.existsSync(req.file.path)) {
      try { fs.unlinkSync(req.file.path); } catch (_) {}
    }
    next(err);
  }
};

exports.downloadDocument = async (req, res, next) => {
  try {
    const facultyId = await facultyDocumentService.resolveFacultyId(req.user);
    const role = req.user ? req.user.role : 'faculty';
    const { documentId } = req.params;

    const doc = await facultyDocumentService.getDocumentForDownload(facultyId, documentId, role);
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Document not found' });
    }

    const fullPath = path.resolve(doc.file_path);
    if (fs.existsSync(fullPath)) {
      const ext = path.extname(fullPath) || path.extname(doc.file_path) || '';
      const downloadName = doc.title.toLowerCase().endsWith(ext.toLowerCase()) ? doc.title : `${doc.title}${ext}`;
      if (String(req.query.inline || '') === '1') {
        res.setHeader('Content-Disposition', `inline; filename="${downloadName.replace(/"/g, '')}"`);
        return res.sendFile(fullPath);
      }
      return res.download(fullPath, downloadName);
    }

    // If simulated file doesn't exist on disk, return JSON payload or buffer
    res.setHeader('Content-Type', 'application/json');
    res.status(200).json({
      success: true,
      message: 'Document metadata retrieved (physical file simulated)',
      data: doc
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteDocument = async (req, res, next) => {
  try {
    const facultyId = await facultyDocumentService.resolveFacultyId(req.user);
    const role = req.user ? req.user.role : 'faculty';
    const userIdentifier = req.user ? req.user.identifier : facultyId;
    const { documentId } = req.params;

    const result = await facultyDocumentService.deleteDocument(
      facultyId,
      documentId,
      role,
      userIdentifier
    );

    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

