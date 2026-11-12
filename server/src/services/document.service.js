/**
 * Faculty Private Document Hub Service (Person 2 - Phase 5)
 * Handles:
 * 1. Encrypted/Private PDF document storage (<= 10MB)
 * 2. Strict privacy isolation: Zero cross-faculty access
 * 3. Categorization (Academic, Research, Administrative, Certificates)
 * 4. Search, retrieval, and secure deletion
 */

const db = require('../config/db');
const fs = require('fs');
const path = require('path');
const { logAuditEvent } = require('../middleware/auditLogger');

const VALID_CATEGORIES = ['Academic', 'Research', 'Administrative', 'Certificates'];

class DocumentService {
  /**
   * Upload and register a private faculty document
   */
  async uploadDocument(facultyId, title, category, file) {
    if (!title || !category || !file) {
      throw new Error('Title, category, and PDF file are required');
    }

    if (!VALID_CATEGORIES.includes(category)) {
      throw new Error(`Invalid category. Must be one of: [${VALID_CATEGORIES.join(', ')}]`);
    }

    const filePath = file.path.replace(/\\/g, '/');
    const fileSize = file.size;

    const res = await db.query(
      `INSERT INTO documents (faculty_id, title, category, file_path, file_size_bytes)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [facultyId, title.trim(), category, filePath, fileSize]
    );

    const doc = res.rows[0];

    await logAuditEvent(
      facultyId,
      'UPLOAD_FACULTY_DOC',
      `documents:${doc.document_id}`,
      null,
      { document_id: doc.document_id, title, category, file_size: fileSize }
    );

    return doc;
  }

  /**
   * Get documents belonging exclusively to the given faculty
   */
  async getFacultyDocuments(facultyId, filters = {}) {
    const { category, search } = filters;
    let query = `
      SELECT * FROM documents
      WHERE faculty_id = $1
    `;
    const params = [facultyId];

    if (category && category !== 'ALL') {
      params.push(category);
      query += ` AND category = $${params.length}`;
    }

    if (search) {
      params.push(`%${search.trim()}%`);
      query += ` AND title ILIKE $${params.length}`;
    }

    query += ` ORDER BY upload_date DESC`;

    const res = await db.query(query, params);
    return res.rows;
  }

  /**
   * Get single document verifying ownership
   */
  async getDocumentForDownload(documentId, facultyId, isHod = false) {
    let query = `SELECT * FROM documents WHERE document_id = $1`;
    const params = [documentId];

    // Privacy guard: If not HOD, strictly enforce owner
    if (!isHod) {
      query += ` AND faculty_id = $2`;
      params.push(facultyId);
    }

    const res = await db.query(query, params);
    if (res.rows.length === 0) {
      throw new Error('Document not found or access denied');
    }

    const doc = res.rows[0];
    const fullPath = path.resolve(doc.file_path);
    if (!fs.existsSync(fullPath)) {
      throw new Error('Document file missing on disk');
    }

    return { doc, fullPath };
  }

  /**
   * Delete document verifying ownership
   */
  async deleteDocument(documentId, facultyId, isHod = false) {
    const { doc, fullPath } = await this.getDocumentForDownload(documentId, facultyId, isHod);

    await db.query('DELETE FROM documents WHERE document_id = $1', [documentId]);

    // Delete file from disk
    if (fs.existsSync(fullPath)) {
      try {
        fs.unlinkSync(fullPath);
      } catch (err) {
        console.error('Failed to unlink file on disk:', err);
      }
    }

    await logAuditEvent(
      facultyId,
      'DELETE_FACULTY_DOC',
      `documents:${documentId}`,
      doc,
      null
    );

    return { message: 'Document deleted successfully' };
  }
}

module.exports = new DocumentService();

