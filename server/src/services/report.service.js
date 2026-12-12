/**
 * Consolidated Report Generation Service
 * Supports:
 * 1. Admin Module Reports (Users, Departments, Imports, Audit Activity)
 * 2. HOD Module Reports (Attendance, CIE, Eligibility, Workload, Concessions)
 * 3. Academic Reporting Engine (CIE Summary, Attendance Shortage, Detention Register, Mentor Directory)
 * 4. PDF Generation & Streaming (PDFKit)
 */

const db = require('../config/db');
let PDFDocument;
try {
  PDFDocument = require('pdfkit');
} catch (e) {
  PDFDocument = null;
}

// --- Admin Reports ---

async function getAdminUserReports() {
  try {
    const roleStatsRes = await db.query(`
      SELECT role, COUNT(*)::int AS count 
      FROM users 
      GROUP BY role
    `);
    const statusStatsRes = await db.query(`
      SELECT 
        SUM(CASE WHEN is_active = true THEN 1 ELSE 0 END)::int AS active_count,
        SUM(CASE WHEN is_active = false THEN 1 ELSE 0 END)::int AS inactive_count
      FROM users
    `);
    return {
      role_breakdown: roleStatsRes.rows,
      status_summary: statusStatsRes.rows[0] || { active_count: 0, inactive_count: 0 },
      generated_at: new Date().toISOString()
    };
  } catch (err) {
    console.warn('[Report Service] Admin users report failed, using fallback:', err.message);
  }

  return {
    role_breakdown: [],
    status_summary: { active_count: 0, inactive_count: 0 },
    generated_at: new Date().toISOString()
  };
}

async function getAdminDepartmentReports() {
  try {
    const res = await db.query(`
      SELECT 
        d.department_id,
        d.code,
        d.name,
        d.status,
        COALESCE(COUNT(DISTINCT s.usn), 0)::int AS total_students,
        COALESCE(COUNT(DISTINCT f.faculty_id), 0)::int AS total_faculty
      FROM departments d
      LEFT JOIN students s ON s.department ILIKE '%' || d.name || '%' OR s.department ILIKE '%' || d.code || '%'
      LEFT JOIN faculty f ON f.department ILIKE '%' || d.name || '%' OR f.department ILIKE '%' || d.code || '%'
      GROUP BY d.department_id, d.code, d.name, d.status
      ORDER BY d.code ASC
    `);
    if (res && res.rows) return res.rows;
  } catch (err) {
    console.warn('[Report Service] Admin department report failed, using fallback:', err.message);
  }

  return [];
}

async function getAdminImportReports() {
  try {
    const res = await db.query(`
      SELECT 
        import_id,
        import_type,
        filename,
        total_rows,
        success_count,
        failure_count,
        status,
        imported_at
      FROM import_history
      ORDER BY imported_at DESC
      LIMIT 20
    `);
    if (res && res.rows) return res.rows;
  } catch (err) {
    console.warn('[Report Service] Admin import report failed, using fallback:', err.message);
  }

  return [];
}

async function getAdminActivityReports() {
  try {
    const res = await db.query(`
      SELECT 
        audit_id AS log_id,
        action,
        'users' AS target_entity,
        affected_record AS target_id,
        COALESCE(new_value, action) AS details,
        user_identifier AS user_id,
        timestamp AS created_at
      FROM audit_log
      ORDER BY timestamp DESC
      LIMIT 50
    `);
    if (res && res.rows) return res.rows;
  } catch (err) {
    console.warn('[Report Service] Admin activity report failed, using fallback:', err.message);
  }

  return [];
}

// --- HOD Reports ---

async function getHodAttendanceReport(filters = {}) {
  const { getAttendanceMonitoring } = require('./academicMonitoring.service');
  const opts = typeof filters === 'object' ? filters : { semester: filters };
  return getAttendanceMonitoring(opts);
}

async function getHodCieReport(filters = {}) {
  const { getCieMonitoring } = require('./academicMonitoring.service');
  const opts = typeof filters === 'object' ? filters : { semester: filters };
  return getCieMonitoring(opts);
}

async function getHodEligibilityReport(filters = {}) {
  const { getEligibilityRegister } = require('./academicMonitoring.service');
  const opts = typeof filters === 'object' ? filters : { semester: filters };
  return getEligibilityRegister(opts);
}

async function getHodWorkloadReport() {
  const { getDepartmentWorkload } = require('./facultyWorkload.service');
  return getDepartmentWorkload();
}

async function getHodConcessionReport() {
  const { getAllConcessions } = require('./concessionApproval.service');
  return getAllConcessions();
}

// --- Academic Reports & PDF Generator ---

async function getReportData(reportType, filters = {}) {
  const { semester, section, subjectId } = filters;

  if (reportType === 'ATTENDANCE_SHORTAGE') {
    let q = `
      SELECT 
        el.usn, st.name AS student_name, st.semester, st.section,
        s.code AS subject_code, s.name AS subject_name,
        att.classes_held, att.classes_attended, att.concession_added,
        el.attendance_percentage, el.status
      FROM eligibility el
      JOIN students st ON el.usn = st.usn
      JOIN subjects s ON el.subject_id = s.subject_id
      LEFT JOIN attendance att ON el.usn = att.usn AND el.subject_id = att.subject_id
      WHERE (el.attendance_percentage < 85.0 OR el.status ILIKE '%Detained%' OR el.status ILIKE '%Shortage%')
        AND LOWER(s.name) NOT LIKE '%minor project%'
        AND LOWER(s.name) NOT LIKE '%major project%'
    `;
    const p = [];
    if (semester) { p.push(parseInt(semester, 10)); q += ` AND st.semester = $${p.length}`; }
    if (section) { p.push(section.toUpperCase()); q += ` AND st.section = $${p.length}`; }
    if (subjectId) { p.push(parseInt(subjectId, 10)); q += ` AND s.subject_id = $${p.length}`; }
    q += ` ORDER BY st.semester, st.section, el.attendance_percentage ASC`;

    const res = await db.query(q, p);
    return { title: 'Attendance Shortage Report (IA1 65% / IA2 75% / IA3 85%)', rows: res.rows };
  }

  if (reportType === 'CIE_SUMMARY') {
    let q = `
      SELECT 
        m.usn, st.name AS student_name, st.semester, st.section,
        s.code AS subject_code, s.name AS subject_name,
        m.ia1, m.ia2, m.ia3, m.cta, m.calculated_cie, el.status
      FROM cie_marks m
      JOIN students st ON m.usn = st.usn
      JOIN subjects s ON m.subject_id = s.subject_id
      LEFT JOIN eligibility el ON m.usn = el.usn AND m.subject_id = el.subject_id
      WHERE 1=1
    `;
    const p = [];
    if (semester) { p.push(parseInt(semester, 10)); q += ` AND st.semester = $${p.length}`; }
    if (section) { p.push(section.toUpperCase()); q += ` AND st.section = $${p.length}`; }
    if (subjectId) { p.push(parseInt(subjectId, 10)); q += ` AND s.subject_id = $${p.length}`; }
    q += ` ORDER BY st.semester, st.section, m.usn ASC`;

    const res = await db.query(q, p);
    return { title: 'Continuous Internal Evaluation (CIE) Summary', rows: res.rows };
  }

  if (reportType === 'MENTOR_DIRECTORY') {
    let q = `
      SELECT 
        st.usn, st.name AS student_name, st.semester, st.section, st.email AS student_email,
        COALESCE(f.name, 'Unassigned') AS mentor_name,
        COALESCE(f.faculty_id, '-') AS mentor_id,
        COALESCE(f.email, '-') AS mentor_email
      FROM students st
      LEFT JOIN faculty f ON st.mentor_id = f.faculty_id
      WHERE st.status != 'Inactive'
    `;
    const p = [];
    if (semester) { p.push(parseInt(semester, 10)); q += ` AND st.semester = $${p.length}`; }
    if (section) { p.push(section.toUpperCase()); q += ` AND st.section = $${p.length}`; }
    q += ` ORDER BY f.name ASC, st.usn ASC`;

    const res = await db.query(q, p);
    return { title: 'Mentor-Mentee Directory', rows: res.rows };
  }

  // Default: FULL_DETENTION_REGISTER
  let q = `
    SELECT 
      el.usn, st.name AS student_name, st.semester, st.section,
      s.code AS subject_code, s.name AS subject_name,
      el.attendance_percentage, el.cie_marks, el.status
    FROM eligibility el
    JOIN students st ON el.usn = st.usn
    JOIN subjects s ON el.subject_id = s.subject_id
    WHERE el.status != 'Eligible'
  `;
  const p = [];
  if (semester) { p.push(parseInt(semester, 10)); q += ` AND st.semester = $${p.length}`; }
  if (section) { p.push(section.toUpperCase()); q += ` AND st.section = $${p.length}`; }
  if (subjectId) { p.push(parseInt(subjectId, 10)); q += ` AND s.subject_id = $${p.length}`; }
  q += ` ORDER BY st.semester, st.section, el.usn ASC`;

  const res = await db.query(q, p);
  return { title: 'Official Academic Detention Register', rows: res.rows };
}

async function streamPdfReport(reportType, filters = {}, res) {
  if (!PDFDocument) {
    throw new Error('PDFKit module is not installed or available');
  }

  const { title, rows } = await getReportData(reportType, filters);

  const doc = new PDFDocument({ margin: 40, size: 'A4' });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${reportType.toLowerCase()}_report.pdf"`);
  doc.pipe(res);

  // Header Logo & Institution Branding
  doc.fontSize(16).font('Helvetica-Bold').text('SDM COLLEGE OF ENGINEERING & TECHNOLOGY', { align: 'center' });
  doc.fontSize(11).font('Helvetica').text('Department of Information Science and Engineering', { align: 'center' });
  doc.fontSize(9).fillColor('#555555').text('Dharwad - 580002, Karnataka, India • Autonomous Institute under VTU', { align: 'center' });
  doc.moveDown(0.8);

  doc.strokeColor('#003366').lineWidth(1.5).moveTo(40, doc.y).lineTo(555, doc.y).stroke();
  doc.moveDown(0.8);

  // Title & Meta
  doc.fillColor('#000000').fontSize(13).font('Helvetica-Bold').text(title, { align: 'center' });
  doc.fontSize(9).font('Helvetica').fillColor('#666666').text(`Generated on: ${new Date().toLocaleString()} | Total Records: ${rows.length}`, { align: 'center' });
  doc.moveDown(1);

  // Render Table Content
  doc.fillColor('#000000').fontSize(9).font('Helvetica');

  if (rows.length === 0) {
    doc.text('No records found for the selected criteria.', { align: 'center' });
  } else {
    let y = doc.y;

    // Table Header Row
    doc.rect(40, y, 515, 20).fill('#e9ecef');
    doc.fillColor('#000000').font('Helvetica-Bold');
    doc.text('USN', 45, y + 5);
    doc.text('Name', 140, y + 5);
    doc.text('Sem-Sec', 280, y + 5);
    doc.text('Subject', 340, y + 5);
    doc.text('Status / Score', 460, y + 5);

    y += 24;
    doc.font('Helvetica');

    for (const r of rows) {
      if (y > 750) {
        doc.addPage();
        y = 40;
      }

      const statusText = r.status || `${r.calculated_cie || ''} / 50`;
      doc.text(r.usn, 45, y);
      doc.text((r.student_name || '').substring(0, 22), 140, y);
      doc.text(`Sem ${r.semester}-${r.section}`, 280, y);
      doc.text((r.subject_code || r.mentor_name || '').substring(0, 16), 340, y);
      doc.text(statusText.substring(0, 18), 460, y);

      y += 18;
    }
  }

  // Signature Footer
  doc.moveDown(3);
  const sigY = Math.max(doc.y, 720);
  doc.fontSize(9).font('Helvetica-Bold');
  doc.text('Staff In-Charge / Coordinator', 60, sigY);
  doc.text('Head of the Department (HOD-ISE)', 370, sigY);

  doc.end();
}

const service = {
  getAdminUserReports,
  getAdminDepartmentReports,
  getAdminImportReports,
  getAdminActivityReports,
  getHodAttendanceReport,
  getHodCieReport,
  getHodEligibilityReport,
  getHodWorkloadReport,
  getHodConcessionReport,
  getReportData,
  streamPdfReport
};

module.exports = service;
