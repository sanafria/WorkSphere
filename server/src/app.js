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

// Enable Cross-Origin Resource Sharing
app.use(cors({
  origin: process.env.CLIENT_URL || '*',
  credentials: true
}));

// Parse JSON request bodies
app.use(express.json());

// Parse URL-encoded request bodies
app.use(express.urlencoded({ extended: true }));

// Serve static frontend files from client/
app.use(express.static(path.join(__dirname, '../../client')));

// Redirect root URL directly to login page
app.get('/', (req, res) => {
  res.redirect('/login.html');
});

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
// Route Placeholders (To be implemented incrementally)
// ==========================================

// 1. Authentication & User Management Routes
app.use('/api/auth', require('./routes/auth.routes'));

// 2. HOD & Administrator Routes (Person 2 - Overview & Shell)
app.use('/api/hod', require('./routes/hod.routes'));

// 3. Student & Profile Management Routes (including bulk CSV/Excel onboarding)
app.use('/api/students', require('./routes/student.routes'));

// 3. Faculty Overview Routes (Person 3 - Phase 2)
app.use('/api/faculty', require('./routes/faculty.routes'));

// 4. Student Self-Service Overview Routes (Person 3 - Phase 2, SEC-05)
app.use('/api/student', require('./routes/studentOverview.routes'));

// 3. Attendance Tracking & Concession Approval Routes
// app.use('/api/attendance', require('./routes/attendance.routes'));

// 4. CIE Marks & CTA Calculation Routes
// app.use('/api/marks', require('./routes/marks.routes'));

// 5. Course & Enrollment Routes
// app.use('/api/courses', require('./routes/course.routes'));

// 6. Report Generation Routes (PDF & Analytics)
// app.use('/api/reports', require('./routes/report.routes'));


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
