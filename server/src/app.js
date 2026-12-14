/**
 * Express Application Setup
 * Configures middleware, security, route mount points, and global error handling.
 */

const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();

// ==========================================
// Core Middleware
// ==========================================

// Enable Cross-Origin Resource Sharing (Supports Web, Capacitor Android https://localhost, and iOS capacitor://localhost)
const allowedOrigins = process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',').map(s => s.trim()) : true;
app.use(cors({
  origin: allowedOrigins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'Origin']
}));

// Parse JSON request bodies (increased limit to allow profile photo uploads)
app.use(express.json({ limit: '10mb' }));

// Parse URL-encoded request bodies
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Parse cookies from Cookie header (JWT in httpOnly cookie support)
app.use((req, res, next) => {
  req.cookies = req.cookies || {};
  const cookieHeader = req.headers.cookie;
  if (cookieHeader) {
    cookieHeader.split(';').forEach(c => {
      const parts = c.split('=');
      if (parts.length >= 2) {
        req.cookies[parts[0].trim()] = decodeURIComponent(parts.slice(1).join('=').trim());
      }
    });
  }
  next();
});

// Serve static frontend files from client/
// Prevent browser bfcache from caching HTML documents so browser back arrow cannot restore stale authenticated dashboards after logout
app.use(express.static(path.join(__dirname, '../../client'), {
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.html')) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    }
  }
}));

// Serve installable iOS/Android mobile web app (PWA) at /app
app.use('/app', express.static(path.join(__dirname, '../../mobile-app'), {
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.html')) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    }
  }
}));

// Serve uploaded attachments & documents
const fs = require('fs');
const uploadsPath = path.join(__dirname, '../uploads');
const annUploadsDir = path.join(uploadsPath, 'announcements');
if (!fs.existsSync(annUploadsDir)) {
  fs.mkdirSync(annUploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsPath));

// Serve landing page at root URL
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../../client/index.html'));
});

// Favicon handler
app.get('/favicon.ico', (req, res) => res.status(204).end());

// ==========================================
// Health Check Route
// ==========================================
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    message: 'University Academic Automation API is running smoothly.',
    timestamp: new Date().toISOString()
  });
});

// ==========================================
// Route Mount Points
// ==========================================

// 1. Authentication & User Management Routes (Person 1)
app.use('/api/auth', require('./routes/auth.routes'));

// 2. Admin System-Level Management Routes
app.use('/api/admin', require('./routes/admin.routes'));

// 3. HOD Department-Level Academic & Workflow Routes
app.use('/api/hod', require('./routes/hod.routes'));

// 4. Student & Profile Management Routes (including bulk CSV/Excel onboarding)
app.use('/api/students', require('./routes/student.routes'));

// 5. Faculty Routes (Member 2 - Phase 1, 2 & 3: Attendance, CIE, Eligibility, Concessions, Mentoring, Timetable, Tasks, Meetings, Documents, Announcements)
app.use('/api/faculty', require('./routes/attendance.routes'));
app.use('/api/faculty', require('./routes/cie.routes'));
app.use('/api/faculty', require('./routes/facultyAcademic.routes'));
app.use('/api/faculty', require('./routes/mentoring.routes'));
app.use('/api/faculty', require('./routes/facultyTask.routes'));
app.use('/api/faculty', require('./routes/facultyMeeting.routes'));
app.use('/api/faculty', require('./routes/facultyDocument.routes'));
app.use('/api/faculty', require('./routes/facultyAnnouncement.routes'));
app.use('/api/faculty', require('./routes/faculty.routes'));

// 6. Student Self-Service Overview Routes (Person 3 - Phase 2, SEC-05)
app.use('/api/student', require('./routes/studentOverview.routes'));

// 6. Subject & Configuration Management Routes (Person 2 - Phase 2)
app.use('/api/subjects', require('./routes/subject.routes'));

// 7. Marks & Attendance Eligibility Routes (Person 1 & 2 - Phase 3)
app.use('/api/marks', require('./routes/marks.routes'));

// 8. Medical Concession Pipeline Routes (Person 2 - Phase 4)
app.use('/api/concessions', require('./routes/concession.routes'));

// 9. Mentor Allocation Routes (Person 1 - Phase 4)
app.use('/api/mentors', require('./routes/mentor.routes'));

// 10. Departmental Tasks State Machine Routes (Person 3 - Phase 5)
app.use('/api/tasks', require('./routes/task.routes'));

// 11. Minutes of Meeting (MoM) & Conversion Routes (Person 1 - Phase 5)
app.use('/api/meetings', require('./routes/meeting.routes'));

// 12. Faculty Private Document Vault Routes (Person 2 - Phase 5)
app.use('/api/documents', require('./routes/document.routes'));

// 13. Timetable & Clash Matrix Routes (Person 1 - Phase 6)
app.use('/api/timetable', require('./routes/timetable.routes'));

// 14. System Notifications & Announcements Routes (Person 1 & 3 - Phase 6)
app.use('/api/notifications', require('./routes/notification.routes'));

// 15. Consolidated Reports Generator Routes (Person 2 - Phase 6)
app.use('/api/reports', require('./routes/report.routes'));

// 16. Immutable Audit Trail Routes (Person 3 - Phase 6)
app.use('/api/audit', require('./routes/audit.routes'));

// 17. Training and Placements Routes (Prof. Tanweer Ahmed & HOD Dashboard)
app.use('/api/placements', require('./routes/placement.routes'));

// 18. Academic Governance Routes (BoS, BoE, PBSA Appraisals)
app.use('/api/governance', require('./routes/academicGovernance.routes'));

// 19. Department MoUs & Industry Collaborations Routes
app.use('/api/mous', require('./routes/mou.routes'));
app.use('/api/hod/mous', require('./routes/mou.routes'));

// 20. Parent Portal & Mentor-Parent Messaging Routes
app.use('/api/parent', require('./routes/parent.routes'));

// 21. Department Reports - Faculty Incharge Subfolders & Files
app.use('/api/incharge-reports', require('./routes/inchargeReport.routes'));

// 22. Departmental Responsibilities Documents & Notifications
app.use('/api/responsibilities', require('./routes/responsibility.routes'));

// ==========================================
// 404 Not Found Handler
// ==========================================
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Resource not found: [${req.method}] ${req.originalUrl}`
  });
});

// ==========================================
// Global Error Handler
// ==========================================
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err.stack || err);

  const statusCode = err.status || err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

module.exports = app;
