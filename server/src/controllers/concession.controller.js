/**
 * Concession Controller with Multer PDF upload configuration (Person 2 - Phase 4)
 */

const concessionService = require('../services/concession.service');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure uploads/concessions directory exists
const uploadDir = path.join(__dirname, '../../uploads/concessions');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `med-cert-${uniqueSuffix}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf')) {
    cb(null, true);
  } else {
    cb(new Error('Only PDF medical certificates are allowed (max 10MB)'), false);
  }
};

exports.uploadMiddleware = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB per SRS
  fileFilter
}).single('certificate');

exports.applyConcession = async (req, res, next) => {
  try {
    const usn = req.user.identifier || req.user.roll_number;
    if (!usn) {
      return res.status(400).json({ success: false, message: 'Student USN not found in session token' });
    }
    const result = await concessionService.applyConcession(usn, req.body, req.file);
    res.status(201).json({ success: true, message: 'Medical concession submitted successfully', data: result });
  } catch (err) {
    // If multer file was created before failure, cleanup
    if (req.file && fs.existsSync(req.file.path)) {
      try { fs.unlinkSync(req.file.path); } catch (e) {}
    }
    next(err);
  }
};

exports.getAllConcessions = async (req, res, next) => {
  try {
    const filters = {
      status: req.query.status,
      semester: req.query.semester,
      search: req.query.search
    };
    const results = await concessionService.getAllConcessions(filters);
    res.status(200).json({ success: true, count: results.length, data: results });
  } catch (err) {
    next(err);
  }
};

exports.getStudentConcessions = async (req, res, next) => {
  try {
    const usn = req.user.identifier || req.user.roll_number;
    const results = await concessionService.getStudentConcessions(usn);
    res.status(200).json({ success: true, count: results.length, data: results });
  } catch (err) {
    next(err);
  }
};

exports.getFacultyPendingUpdates = async (req, res, next) => {
  try {
    const facultyId = req.user.identifier;
    const results = await concessionService.getFacultyPendingUpdates(facultyId);
    res.status(200).json({ success: true, count: results.length, data: results });
  } catch (err) {
    next(err);
  }
};

exports.reviewConcession = async (req, res, next) => {
  try {
    const { decision, reason, classes_to_add } = req.body;
    const reviewerIdentifier = req.user ? req.user.identifier || req.user.email : 'HOD';
    const result = await concessionService.reviewConcession(
      req.params.id,
      decision,
      reason,
      classes_to_add,
      reviewerIdentifier
    );
    res.status(200).json({ success: true, message: `Concession marked as ${decision}`, data: result });
  } catch (err) {
    next(err);
  }
};

exports.updateAttendance = async (req, res, next) => {
  try {
    const userIdentifier = req.user ? req.user.identifier || req.user.email : 'FACULTY';
    const result = await concessionService.updateAttendanceForConcession(req.params.id, userIdentifier);
    res.status(200).json({ success: true, message: result.message, data: result });
  } catch (err) {
    next(err);
  }
};

exports.downloadCertificate = async (req, res, next) => {
  try {
    const concession = await concessionService.getConcessionById(req.params.id);
    if (!concession || !concession.certificate_path) {
      return res.status(404).json({ success: false, message: 'Certificate not found' });
    }

    const filePath = path.resolve(concession.certificate_path);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, message: 'Certificate file missing on disk' });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="certificate_${concession.usn}_${concession.request_id}.pdf"`);
    fs.createReadStream(filePath).pipe(res);
  } catch (err) {
    next(err);
  }
};

