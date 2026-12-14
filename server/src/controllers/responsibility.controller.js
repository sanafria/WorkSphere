/**
 * Departmental Responsibilities Controller
 * Manages document uploads (any format) and targeted notifications for ISE departmental responsibilities.
 * - Uploading a student-facing document (e.g., IA Timetable, Student Achievement circular) notifies students.
 * - Uploading a departmental/internal document (e.g., BoE scrutiny, IQAC audit, DUGC minutes) does NOT notify students.
 * - Any faculty member or HOD can also publish direct notifications/circulars.
 */

const path = require('path');
const fs = require('fs');
const multer = require('multer');
const db = require('../config/db');
const announcementService = require('../services/announcement.service');

const respUploadDir = path.join(__dirname, '../../uploads/responsibilities');
if (!fs.existsSync(respUploadDir)) {
  fs.mkdirSync(respUploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, respUploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '');
    const base = path.basename(file.originalname || 'file', ext).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60);
    cb(null, `resp-${Date.now()}-${Math.round(Math.random() * 1e6)}-${base}${ext}`);
  }
});

// Accept ANY file format (PDF, DOCX, XLSX, PPTX, Images, ZIP, CSV, etc.)
exports.uploadMiddleware = multer({
  storage,
  fileFilter: (req, file, cb) => cb(null, true),
  limits: { fileSize: 50 * 1024 * 1024 }
}).single('document');

const RESPONSIBILITY_OWNERS = {
  'chairman-all-committees': ['jagadeesh', 'pujari', 'hod-ise', 'hod'],
  'ia-timetable-coordinator': ['deepa', 'kalasad', 'bendigeri'],
  'student-achievement-varsha': ['varsha', 'jadhav', 'isdt24'],
  'student-achievement-tanweer': ['tanweer', 'ahmed', 'isdt16'],
  'dugc-coordinator': ['pushpalata', 'pushpalatha', 'nikkam'],
  'boe-iqac-coordinator': ['anita', 'dixit']
};

function canManageResponsibility(user, responsibilityId) {
  if (!user) return false;
  const role = String(user.role || '').toLowerCase();
  // HOD (Chairman of all committees) and Admin can manage any committee
  if (role === 'hod' || role === 'admin') return true;
  const keys = RESPONSIBILITY_OWNERS[responsibilityId] || [];
  const hay = [user.name, user.identifier, user.faculty_id, user.email]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return keys.some(k => hay.includes(k));
}

let tableReady = false;
async function ensureTable() {
  if (tableReady) return;
  await db.query(`
    CREATE TABLE IF NOT EXISTS responsibility_documents (
      doc_id SERIAL PRIMARY KEY,
      responsibility_id VARCHAR(80) NOT NULL,
      title VARCHAR(255) NOT NULL,
      description TEXT,
      doc_type VARCHAR(40) DEFAULT 'departmental',
      notify_students BOOLEAN DEFAULT FALSE,
      file_name VARCHAR(255),
      file_path VARCHAR(500),
      file_size BIGINT DEFAULT 0,
      mime_type VARCHAR(150),
      uploaded_by VARCHAR(150),
      uploaded_by_user_id INT,
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    )
  `);
  tableReady = true;
}

exports.getDocuments = async (req, res, next) => {
  try {
    await ensureTable();
    const { responsibilityId } = req.params;
    const role = String(req.user?.role || '').toLowerCase();

    let query = `
      SELECT * FROM responsibility_documents
      WHERE responsibility_id = $1
    `;
    const params = [responsibilityId];

    // Students only see student-facing published documents
    if (role === 'student') {
      query += ` AND (notify_students = TRUE OR doc_type = 'student_notice')`;
    }
    query += ` ORDER BY created_at DESC`;

    const result = await db.query(query, params);
    res.status(200).json({
      success: true,
      count: result.rows.length,
      data: result.rows
    });
  } catch (err) {
    next(err);
  }
};

exports.uploadDocument = async (req, res, next) => {
  try {
    await ensureTable();
    const { responsibilityId } = req.params;
    const { title, description, doc_type, notify_students, responsibility_title } = req.body || {};

    if (!canManageResponsibility(req.user, responsibilityId)) {
      if (req.file && fs.existsSync(req.file.path)) {
        try { fs.unlinkSync(req.file.path); } catch (_) {}
      }
      return res.status(403).json({
        success: false,
        message: 'Access denied: Only the faculty member assigned to this responsibility (or HOD) can upload documents here.'
      });
    }

    if (!title || !String(title).trim()) {
      return res.status(400).json({ success: false, message: 'Document title is required.' });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please attach a file to upload.' });
    }

    const cleanTitle = String(title).trim();
    const cleanDesc = String(description || '').trim();
    const cleanType = String(doc_type || 'departmental').trim().toLowerCase();
    // Only notify students when explicitly student-facing (e.g., IA timetable, student achievement notice)
    const shouldNotifyStudents =
      notify_students === true ||
      String(notify_students).toLowerCase() === 'true' ||
      String(notify_students) === '1' ||
      cleanType === 'student_notice';

    const fileUrl = `/uploads/responsibilities/${req.file.filename}`;
    const uploaderName = req.user?.name || req.user?.identifier || 'Faculty';
    const uploaderId = req.user?.user_id || req.user?.id || null;

    const ins = await db.query(
      `INSERT INTO responsibility_documents
         (responsibility_id, title, description, doc_type, notify_students, file_name, file_path, file_size, mime_type, uploaded_by, uploaded_by_user_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [
        responsibilityId,
        cleanTitle,
        cleanDesc,
        shouldNotifyStudents ? 'student_notice' : 'departmental',
        shouldNotifyStudents,
        req.file.originalname,
        fileUrl,
        req.file.size || 0,
        req.file.mimetype || 'application/octet-stream',
        uploaderName,
        uploaderId
      ]
    );

    const savedDoc = ins.rows[0];
    let notificationSent = false;

    // Broadcast to students ONLY when this is a student-facing document (e.g., IA Timetable)
    if (shouldNotifyStudents) {
      try {
        const respLabel = responsibility_title ? `[${responsibility_title}] ` : '';
        const annMessage = cleanDesc
          ? `${cleanDesc}\n\nUploaded by ${uploaderName}. Attached file: ${req.file.originalname}`
          : `New document "${cleanTitle}" uploaded by ${uploaderName}. Please view or download the attachment.`;

        await announcementService.createAnnouncement(
          {
            title: `${respLabel}${cleanTitle}`,
            message: annMessage,
            target_audience: 'Students',
            attachments: [
              {
                name: req.file.originalname,
                url: fileUrl,
                size: req.file.size || 0,
                type: req.file.mimetype || 'application/octet-stream'
              }
            ]
          },
          uploaderId || 2,
          req.user?.identifier || uploaderName
        );
        notificationSent = true;
      } catch (notifyErr) {
        console.warn('[ResponsibilityController] Student notification warning:', notifyErr.message);
      }
    }

    res.status(201).json({
      success: true,
      message: notificationSent
        ? 'Document uploaded and students have been notified!'
        : 'Departmental document uploaded (internal only — no student notification sent).',
      notified_students: notificationSent,
      data: savedDoc
    });
  } catch (err) {
    if (req.file && fs.existsSync(req.file.path)) {
      try { fs.unlinkSync(req.file.path); } catch (_) {}
    }
    next(err);
  }
};

exports.deleteDocument = async (req, res, next) => {
  try {
    await ensureTable();
    const { responsibilityId, docId } = req.params;
    const role = String(req.user?.role || '').toLowerCase();
    const userId = req.user?.user_id || req.user?.id;

    const existing = await db.query(
      `SELECT * FROM responsibility_documents WHERE doc_id = $1 AND responsibility_id = $2`,
      [docId, responsibilityId]
    );
    if (existing.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Document not found.' });
    }

    const doc = existing.rows[0];
    if (!canManageResponsibility(req.user, responsibilityId) && doc.uploaded_by_user_id && String(doc.uploaded_by_user_id) !== String(userId)) {
      return res.status(403).json({ success: false, message: 'Access denied: Only the assigned coordinator or HOD can delete documents here.' });
    }

    await db.query(`DELETE FROM responsibility_documents WHERE doc_id = $1`, [docId]);

    if (doc.file_path && doc.file_path.startsWith('/uploads/responsibilities/')) {
      const diskPath = path.join(respUploadDir, path.basename(doc.file_path));
      if (fs.existsSync(diskPath)) {
        try { fs.unlinkSync(diskPath); } catch (_) {}
      }
    }

    res.status(200).json({ success: true, message: 'Document deleted successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.publishNotification = async (req, res, next) => {
  try {
    const { responsibilityId } = req.params;
    const { title, message, target_audience, responsibility_title } = req.body || {};

    if (!canManageResponsibility(req.user, responsibilityId)) {
      if (req.file && fs.existsSync(req.file.path)) {
        try { fs.unlinkSync(req.file.path); } catch (_) {}
      }
      return res.status(403).json({
        success: false,
        message: 'Access denied: You can only publish notifications from your own assigned responsibility.'
      });
    }

    if (!title || !String(title).trim() || !message || !String(message).trim()) {
      return res.status(400).json({ success: false, message: 'Notification title and message are required.' });
    }

    const publisherId = req.user?.user_id || req.user?.id || 2;
    const publisherName = req.user?.name || req.user?.identifier || 'Faculty';
    const audience = ['Students', 'Faculty', 'All'].includes(target_audience) ? target_audience : 'Students';

    let attachments = [];
    if (req.file) {
      attachments.push({
        name: req.file.originalname,
        url: `/uploads/responsibilities/${req.file.filename}`,
        size: req.file.size || 0,
        type: req.file.mimetype || 'application/octet-stream'
      });
    }

    const prefix = responsibility_title ? `[${responsibility_title}] ` : '';
    const ann = await announcementService.createAnnouncement(
      {
        title: `${prefix}${String(title).trim()}`,
        message: `${String(message).trim()}\n\n— Published by ${publisherName}`,
        target_audience: audience,
        attachments
      },
      publisherId,
      req.user?.identifier || publisherName
    );

    res.status(201).json({
      success: true,
      message: `Notification published to ${audience} successfully!`,
      data: ann
    });
  } catch (err) {
    next(err);
  }
};
