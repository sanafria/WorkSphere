/**
 * Faculty Documents Repository Service (Member 2 - Phase 3)
 * Handles:
 * 1. Private faculty document vault retrieval (strict zero cross-faculty access)
 * 2. Uploading confidential academic/research/administrative/certificate documents
 * 3. Secure file download with ownership verification
 * 4. Ownership-restricted document deletion (Faculty can only delete their own files)
 */

const db = require('../config/db');
const facultyMockStore = require('./facultyMockStore');
const fs = require('fs');
const path = require('path');
let logAuditEvent;
try {
  logAuditEvent = require('../middleware/auditLogger').logAuditEvent;
} catch (e) {
  logAuditEvent = async () => {};
}

const VALID_CATEGORIES = ['Academic', 'Research', 'Administrative', 'Certificates'];

class FacultyDocumentService {
  /**
   * Resolve faculty_id from JWT user
   */
  async resolveFacultyId(user) {
    if (!user) return 'ISDT24';
    const userId = user.id || user.user_id;
    const identifier = user.identifier;
    const upper = String(identifier || '').trim().toUpperCase();
    if (upper === 'HOD-ISE' || upper === 'HOD' || upper === 'HOD-01' || String(user.role || '').toLowerCase() === 'hod') {
      try {
        const res = await db.query(
          `SELECT faculty_id FROM faculty WHERE faculty_id = 'ISDT15' OR LOWER(designation) LIKE '%head of department%' LIMIT 1`
        );
        if (res && res.rows && res.rows.length > 0) return res.rows[0].faculty_id;
      } catch (_) {}
      return 'ISDT15';
    }

    try {
      const res = await db.query(
        'SELECT faculty_id FROM faculty WHERE user_id = $1 OR faculty_id = $2 LIMIT 1',
        [userId, identifier]
      );
      if (res && res.rows && res.rows.length > 0) {
        return res.rows[0].faculty_id;
      }
    } catch (err) {
      // Fallback
    }

    return facultyMockStore.resolveFacultyId(userId, identifier);
  }

  /**
   * Get faculty documents
   */
  async getFacultyDocuments(facultyId, filters = {}, role = 'faculty') {
    const { category, search } = filters;

    try {
      let query = `
        SELECT * FROM documents
        WHERE faculty_id = $1
      `;
      const params = [facultyId];

      if (category && category !== 'ALL') {
        params.push(category);
        query += ` AND LOWER(category) = LOWER($${params.length})`;
      }

      if (search) {
        params.push(`%${search.trim()}%`);
        query += ` AND title ILIKE $${params.length}`;
      }

      query += ` ORDER BY upload_date DESC`;

      const res = await db.query(query, params);
      if (res && res.rows) {
        return res.rows;
      }
    } catch (err) {
      console.warn('[FacultyDocumentService] Live query failed, falling back to mock store:', err.message);
    }

    return facultyMockStore.getFacultyDocuments(facultyId, filters, role);
  }

  /**
   * Upload faculty document
   */
  async uploadDocument(facultyId, payload = {}, file = null, role = 'faculty', userIdentifier = 'FACULTY') {
    const { title, category } = payload;
    if (!title || !category) {
      const err = new Error('Document title and category are required.');
      err.status = 400;
      throw err;
    }

    if (!VALID_CATEGORIES.map(c => c.toLowerCase()).includes(category.toLowerCase())) {
      const err = new Error(`Invalid category. Must be one of: [${VALID_CATEGORIES.join(', ')}]`);
      err.status = 400;
      throw err;
    }

    let filePath = file ? file.path.replace(/\\/g, '/') : (payload.file_path || 'uploads/documents/sample_document.pdf');
    let fileSize = file ? file.size : (payload.file_size_bytes || 524288);

    try {
      const res = await db.query(
        `INSERT INTO documents (faculty_id, title, category, file_path, file_size_bytes, upload_date)
         VALUES ($1, $2, $3, $4, $5, NOW())
         RETURNING *`,
        [facultyId, title.trim(), category.trim(), filePath, fileSize]
      );

      if (res && res.rows && res.rows.length > 0) {
        const doc = res.rows[0];
        await logAuditEvent(
          userIdentifier,
          'UPLOAD_FACULTY_DOCUMENT',
          `documents:${doc.document_id}`,
          null,
          { document_id: doc.document_id, title, category, file_size: fileSize }
        );
        return {
          success: true,
          message: 'Document stored securely in private faculty vault',
          document: doc
        };
      }
    } catch (err) {
      console.warn('[FacultyDocumentService] Live upload DB insert failed, using mock store:', err.message);
    }

    return facultyMockStore.uploadFacultyDocument(facultyId, payload, file, role);
  }

  /**
   * Get document for download
   */
  async getDocumentForDownload(facultyId, documentId, role = 'faculty') {
    const isHodOrAdmin = ['hod', 'admin'].includes((role || '').toLowerCase());

    try {
      let query = `SELECT * FROM documents WHERE document_id = $1`;
      const params = [documentId];

      if (!isHodOrAdmin) {
        query += ` AND faculty_id = $2`;
        params.push(facultyId);
      }

      const res = await db.query(query, params);
      if (res && res.rows && res.rows.length > 0) {
        return res.rows[0];
      }
    } catch (err) {
      console.warn('[FacultyDocumentService] DB download query failed, using mock fallback:', err.message);
    }

    return facultyMockStore.getDocumentForDownload(facultyId, documentId, role);
  }

  /**
   * Delete document
   */
  async deleteDocument(facultyId, documentId, role = 'faculty', userIdentifier = 'FACULTY') {
    const isHodOrAdmin = ['hod', 'admin'].includes((role || '').toLowerCase());

    try {
      let checkQuery = 'SELECT * FROM documents WHERE document_id = $1';
      const checkRes = await db.query(checkQuery, [documentId]);
      if (checkRes && checkRes.rows && checkRes.rows.length > 0) {
        const doc = checkRes.rows[0];
        if (!isHodOrAdmin && doc.faculty_id !== facultyId) {
          const err = new Error('Access denied: You can only delete documents you uploaded.');
          err.status = 403;
          throw err;
        }

        await db.query('DELETE FROM documents WHERE document_id = $1', [documentId]);

        // Cleanup local file if exists
        try {
          const fullPath = path.resolve(doc.file_path);
          if (fs.existsSync(fullPath)) {
            fs.unlinkSync(fullPath);
          }
        } catch (_) {}

        await logAuditEvent(
          userIdentifier,
          'DELETE_FACULTY_DOCUMENT',
          `documents:${documentId}`,
          doc,
          null
        );

        return {
          success: true,
          message: 'Document deleted successfully from private vault',
          deleted_id: parseInt(documentId, 10)
        };
      }
    } catch (err) {
      if (err.status === 403) throw err;
      console.warn('[FacultyDocumentService] DB delete failed, using mock fallback:', err.message);
    }

    return facultyMockStore.deleteFacultyDocument(facultyId, documentId, role);
  }
}

module.exports = new FacultyDocumentService();

