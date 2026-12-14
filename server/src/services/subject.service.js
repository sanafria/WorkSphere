/**
 * Subject & Academic Configuration Service (Person 2 - Phase 2)
 * Handles:
 * 1. CRUD for subjects (code, name, semester, section, assigned_faculty_id)
 * 2. Faculty assignment & reassignment
 * 3. System configuration parameters (min_attendance_percentage, min_cie_marks, mentee_capacity)
 * 4. Audit logging on configuration changes
 */

const db = require('../config/db');
const { logAuditEvent } = require('../middleware/auditLogger');
const { normalizeAcademicYear } = require('../utils/academicYear');

class SubjectService {
  /**
   * Get all subjects with optional semester/section filter and assigned faculty info
   */
  async getAllSubjects(filters = {}) {
    const { semester, section, search, academic_year } = filters;
    const normAY = normalizeAcademicYear(academic_year);
    try {
      let query = `
        SELECT 
          s.subject_id,
          s.code,
          s.name,
          s.semester,
          s.section,
          COALESCE(s.credits, 4) AS credits,
          s.credits_display,
          COALESCE(s.is_audit, FALSE) AS is_audit,
          COALESCE(s.hours_per_week, s.credits, 4) AS hours_per_week,
          COALESCE(s.academic_year, '2026-2027') AS academic_year,
          COALESCE(s.course_type, 'Core') AS course_type,
          s.assigned_faculty_id,
          f.name AS faculty_name,
          f.email AS faculty_email,
          COUNT(DISTINCT a.usn) AS enrolled_students_count
        FROM subjects s
        LEFT JOIN faculty f ON s.assigned_faculty_id = f.faculty_id
        LEFT JOIN attendance a ON s.subject_id = a.subject_id
        WHERE 1=1
      `;
      const params = [];

      if (semester && String(semester).toUpperCase() !== 'ALL') {
        params.push(parseInt(semester, 10));
        query += ` AND s.semester = $${params.length}`;
      }

      if (section && String(section).toUpperCase() !== 'ALL') {
        params.push(section.toUpperCase());
        query += ` AND s.section = $${params.length}`;
      }

      if (normAY) {
        params.push(normAY);
        query += ` AND COALESCE(s.academic_year, '2026-2027') = $${params.length}`;
      }

      if (search) {
        params.push(`%${search.trim()}%`);
        query += ` AND (s.code ILIKE $${params.length} OR s.name ILIKE $${params.length})`;
      }

      query += `
        GROUP BY s.subject_id, s.code, s.name, s.semester, s.section, s.credits, s.credits_display, s.is_audit, s.hours_per_week, s.academic_year, s.course_type, s.assigned_faculty_id, f.name, f.email
        ORDER BY COALESCE(s.academic_year, '2026-2027') DESC, s.semester ASC, s.section ASC, s.code ASC
      `;

      const res = await db.query(query, params);
      return res.rows;
    } catch (err) {
      console.warn('[SubjectService] Live query failed, falling back to in-memory subjects:', err.message || err.code);
      const adminConfigService = require('./adminConfig.service');
      let subjects = adminConfigService.getInMemorySubjects();
      if (semester && String(semester).toUpperCase() !== 'ALL') subjects = subjects.filter(s => s.semester === parseInt(semester, 10));
      if (section && String(section).toUpperCase() !== 'ALL') subjects = subjects.filter(s => (s.section || '').toUpperCase() === section.toUpperCase());
      if (normAY) subjects = subjects.filter(s => (normalizeAcademicYear(s.academic_year) || '2026-2027') === normAY);
      if (search) subjects = subjects.filter(s => (s.code && s.code.toLowerCase().includes(search.toLowerCase())) || (s.name && s.name.toLowerCase().includes(search.toLowerCase())));
      return subjects;
    }
  }

  /**
   * Get subject by ID
   */
  async getSubjectById(subjectId) {
    const res = await db.query(
      `SELECT s.*, f.name AS faculty_name, f.email AS faculty_email
       FROM subjects s
       LEFT JOIN faculty f ON s.assigned_faculty_id = f.faculty_id
       WHERE s.subject_id = $1`,
      [subjectId]
    );
    return res.rows[0] || null;
  }

  /**
   * Create a new subject
   */
  async createSubject(data, userIdentifier = 'SYSTEM') {
    const { code, name, semester, section, assigned_faculty_id, course_type = 'Core' } = data;
    const academicYear = normalizeAcademicYear(data.academic_year) || '2026-2027';

    // Check unique (code, semester, section, course_type, academic_year)
    const existing = await db.query(
      `SELECT subject_id FROM subjects
       WHERE code = $1 AND semester = $2 AND section = $3 AND COALESCE(course_type, 'Core') = $4 AND COALESCE(academic_year, '2026-2027') = $5`,
      [code.trim().toUpperCase(), parseInt(semester, 10), section.trim().toUpperCase(), course_type, academicYear]
    );
    if (existing.rows.length > 0) {
      throw new Error(`Subject ${code} already exists for Semester ${semester} Section ${section} in ${academicYear}`);
    }

    const res = await db.query(
      `INSERT INTO subjects (code, name, semester, section, assigned_faculty_id, course_type, academic_year)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        code.trim().toUpperCase(),
        name.trim(),
        parseInt(semester, 10),
        section.trim().toUpperCase(),
        assigned_faculty_id || null,
        course_type,
        academicYear
      ]
    );

    const created = res.rows[0];

    // Auto-create attendance and cie records for students currently in this semester/section
    await db.query(
      `INSERT INTO attendance (usn, subject_id, classes_held, classes_attended, concession_added)
       SELECT usn, $1, 0, 0, 0
       FROM students
       WHERE semester = $2 AND section = $3
       ON CONFLICT (usn, subject_id) DO NOTHING`,
      [created.subject_id, created.semester, created.section]
    );

    await db.query(
      `INSERT INTO cie_marks (usn, subject_id, ia1, ia2, ia3, cta, calculated_cie)
       SELECT usn, $1, 0, 0, 0, 0, 0
       FROM students
       WHERE semester = $2 AND section = $3
       ON CONFLICT (usn, subject_id) DO NOTHING`,
      [created.subject_id, created.semester, created.section]
    );

    await db.query(
      `INSERT INTO eligibility (usn, subject_id, attendance_percentage, cie_marks, status)
       SELECT usn, $1, 0, 0, 'Detained (Both)'
       FROM students
       WHERE semester = $2 AND section = $3
       ON CONFLICT (usn, subject_id) DO NOTHING`,
      [created.subject_id, created.semester, created.section]
    );

    await logAuditEvent(
      userIdentifier,
      'CREATE_SUBJECT',
      `subjects:${created.subject_id}`,
      null,
      created
    );

    return created;
  }

  /**
   * Update subject details
   */
  async updateSubject(subjectId, data, userIdentifier = 'SYSTEM') {
    const oldSubject = await this.getSubjectById(subjectId);
    if (!oldSubject) {
      throw new Error('Subject not found');
    }

    const { code, name, semester, section, assigned_faculty_id, academic_year, course_type } = data;
    const normAY = academic_year ? normalizeAcademicYear(academic_year) : (oldSubject.academic_year || '2026-2027');

    // Check unique if code/sem/sec/year changed
    if (code || semester || section || academic_year || course_type) {
      const newCode = (code || oldSubject.code).trim().toUpperCase();
      const newSem = parseInt(semester || oldSubject.semester, 10);
      const newSec = (section || oldSubject.section).trim().toUpperCase();
      const newType = course_type || oldSubject.course_type || 'Core';

      const dupCheck = await db.query(
        `SELECT subject_id FROM subjects 
         WHERE code = $1 AND semester = $2 AND section = $3 AND COALESCE(course_type, 'Core') = $4 AND COALESCE(academic_year, '2026-2027') = $5 AND subject_id != $6`,
        [newCode, newSem, newSec, newType, normAY, subjectId]
      );
      if (dupCheck.rows.length > 0) {
        throw new Error(`Another subject with code ${newCode} already exists for Semester ${newSem} Section ${newSec} in ${normAY}`);
      }
    }

    const res = await db.query(
      `UPDATE subjects
       SET code = COALESCE($1, code),
           name = COALESCE($2, name),
           semester = COALESCE($3, semester),
           section = COALESCE($4, section),
           assigned_faculty_id = $5,
           academic_year = COALESCE($6, academic_year),
           course_type = COALESCE($7, course_type)
       WHERE subject_id = $8
       RETURNING *`,
      [
        code ? code.trim().toUpperCase() : null,
        name ? name.trim() : null,
        semester ? parseInt(semester, 10) : null,
        section ? section.trim().toUpperCase() : null,
        assigned_faculty_id !== undefined ? assigned_faculty_id : oldSubject.assigned_faculty_id,
        academic_year ? normAY : null,
        course_type || null,
        subjectId
      ]
    );

    const updated = res.rows[0];

    await logAuditEvent(
      userIdentifier,
      'UPDATE_SUBJECT',
      `subjects:${subjectId}`,
      oldSubject,
      updated
    );

    return updated;
  }

  /**
   * Assign or reassign faculty to a subject
   */
  async assignFaculty(subjectId, facultyId, userIdentifier = 'SYSTEM') {
    const oldSubject = await this.getSubjectById(subjectId);
    if (!oldSubject) {
      throw new Error('Subject not found');
    }

    // Verify faculty exists if facultyId provided
    if (facultyId) {
      const facultyCheck = await db.query('SELECT faculty_id, name FROM faculty WHERE faculty_id = $1', [facultyId]);
      if (facultyCheck.rows.length === 0) {
        throw new Error(`Faculty ID ${facultyId} does not exist`);
      }
    }

    const res = await db.query(
      `UPDATE subjects SET assigned_faculty_id = $1 WHERE subject_id = $2 RETURNING *`,
      [facultyId || null, subjectId]
    );

    const updated = res.rows[0];

    await logAuditEvent(
      userIdentifier,
      'ASSIGN_FACULTY_SUBJECT',
      `subjects:${subjectId}`,
      { assigned_faculty_id: oldSubject.assigned_faculty_id },
      { assigned_faculty_id: updated.assigned_faculty_id }
    );

    return updated;
  }

  /**
   * Delete subject
   */
  async deleteSubject(subjectId, userIdentifier = 'SYSTEM') {
    const oldSubject = await this.getSubjectById(subjectId);
    if (!oldSubject) {
      throw new Error('Subject not found');
    }

    await db.query('DELETE FROM subjects WHERE subject_id = $1', [subjectId]);

    await logAuditEvent(
      userIdentifier,
      'DELETE_SUBJECT',
      `subjects:${subjectId}`,
      oldSubject,
      null
    );

    return { message: `Subject ${oldSubject.code} deleted successfully` };
  }

  /**
   * Get all system configuration parameters
   */
  async getConfigParameters() {
    const res = await db.query('SELECT * FROM config_parameters ORDER BY config_key ASC');
    const configMap = {};
    res.rows.forEach(row => {
      configMap[row.config_key] = {
        value: parseFloat(row.config_value),
        description: row.description
      };
    });
    return configMap;
  }

  /**
   * Update or set a system configuration parameter
   */
  async updateConfigParameter(configKey, configValue, userIdentifier = 'SYSTEM') {
    const oldRes = await db.query('SELECT * FROM config_parameters WHERE config_key = $1', [configKey]);
    const oldValue = oldRes.rows[0] ? oldRes.rows[0].config_value : null;

    const res = await db.query(
      `INSERT INTO config_parameters (config_key, config_value)
       VALUES ($1, $2)
       ON CONFLICT (config_key) DO UPDATE
       SET config_value = EXCLUDED.config_value
       RETURNING *`,
      [configKey, parseFloat(configValue)]
    );

    await logAuditEvent(
      userIdentifier,
      'UPDATE_CONFIG',
      `config:${configKey}`,
      { config_value: oldValue },
      { config_value: res.rows[0].config_value }
    );

    return res.rows[0];
  }

  /**
   * Get all active faculty for dropdown assignments
   */
  async getFacultyList() {
    const res = await db.query(
      `SELECT f.faculty_id, f.name, f.email, f.mentee_capacity, f.status,
              COUNT(s.subject_id) AS assigned_subjects_count
       FROM faculty f
       LEFT JOIN subjects s ON f.faculty_id = s.assigned_faculty_id
       WHERE f.status = 'Active'
       GROUP BY f.faculty_id, f.name, f.email, f.mentee_capacity, f.status
       ORDER BY f.name ASC`
    );
    return res.rows;
  }
}

module.exports = new SubjectService();

