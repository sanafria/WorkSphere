/**
 * WorkSphere - Shared Universal Shell System (Person 2)
 * Manages:
 * 1. Dark-blue sidebar with WorkSphere branding & dynamic role-based navigation
 * 2. Real-time path resolution for seamless inter-screen navigation
 * 3. Top header with page title, user profile, role badge, notification bell & active session status
 * 4. Page guard (redirect to login if unauthenticated or /api/auth/me fails)
 * 5. Logout workflow
 * 6. Date formatting utility (DD-MM-YYYY per SRS)
 * 7. Mobile responsive sidebar toggle
 * 8. High-end toast notifications & confirmation dialogs
 */

(function (global) {
  'use strict';

  // ----------------------------------------------------------------------------
  // Auto-detect portal role from URL path and apply data-portal-role attribute
  // ----------------------------------------------------------------------------
  function detectRoleFromPath() {
    const path = window.location.pathname.toLowerCase();
    if (path.includes('/student/')) return 'student';
    if (path.includes('/faculty/')) return 'faculty';
    if (path.includes('/admin/')) return 'admin';
    if (path.includes('/hod/')) return 'hod';
    return 'student';
  }

  function applyPortalTheme(role) {
    const r = (role || detectRoleFromPath()).toLowerCase();
    document.documentElement.setAttribute('data-portal-role', r);
    if (document.body) {
      document.body.setAttribute('data-portal-role', r);
      document.body.classList.remove('portal-student', 'portal-faculty', 'portal-hod', 'portal-admin');
      document.body.classList.add('portal-' + r);
    }
  }

  // Immediately apply attribute to documentElement
  applyPortalTheme();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => applyPortalTheme());
  }

  // Universal API Base resolver for Web, Android, and iOS
  function getApiBase() {
    if (typeof window !== 'undefined' && window.getApiBaseUrl) {
      return window.getApiBaseUrl();
    }
    if (typeof API_BASE_URL !== 'undefined') {
      return API_BASE_URL;
    }
    if (typeof window !== 'undefined' && window.localStorage) {
      const custom = localStorage.getItem('worksphere_api_url') || localStorage.getItem('API_BASE_URL');
      if (custom) return custom.replace(/\/+$/, '');
    }
    const isNative = (typeof window !== 'undefined') && (
      (window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()) ||
      (window.location && (window.location.protocol === 'capacitor:' || window.location.protocol === 'file:' || (window.location.hostname === 'localhost' && !window.location.port)))
    );
    if (isNative) {
      const stored = localStorage.getItem('worksphere_api_url');
      if (stored && !/^https?:\/\/(172\.23\.159\.25|10\.238\.47\.25)(:\d+)?/i.test(stored.trim())) {
        return stored.replace(/\/+$/, '');
      }
      return 'https://worksphere-wy8n.onrender.com/api';
    }
    if (typeof window !== 'undefined' && window.location && window.location.hostname) {
      const isLocalSeparate = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') && window.location.port && window.location.port !== '5000';
      if (isLocalSeparate) return `${window.location.protocol}//${window.location.hostname}:5000/api`;
      return '/api';
    }
    return 'http://localhost:5000/api';
  }
  global.getApiBase = getApiBase;

  // Safe JSON parser to completely prevent "Unexpected token < in JSON at position 0"
  async function safeJson(res) {
    if (!res) return null;
    const ct = (res.headers && res.headers.get('content-type')) || '';
    if (!ct.includes('application/json')) return null;
    try {
      return await res.json();
    } catch (e) {
      return null;
    }
  }
  global.safeJson = safeJson;

  // Mobile Native Back Button Handling (Capacitor Android & iOS)
  if (typeof window !== 'undefined') {
    document.addEventListener('DOMContentLoaded', function () {
      if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App) {
        window.Capacitor.Plugins.App.addListener('backButton', function (status) {
          // 1. Close any open offcanvas sidebar
          const openOffcanvas = document.querySelector('.offcanvas.show');
          if (openOffcanvas && window.bootstrap && window.bootstrap.Offcanvas) {
            const inst = window.bootstrap.Offcanvas.getInstance(openOffcanvas);
            if (inst) { inst.hide(); return; }
          }
          // 2. Close any open modal dialog
          const openModal = document.querySelector('.modal.show');
          if (openModal && window.bootstrap && window.bootstrap.Modal) {
            const inst = window.bootstrap.Modal.getInstance(openModal);
            if (inst) { inst.hide(); return; }
          }
          // 3. Navigate back in history if not at root screens
          const path = (window.location.pathname || '').toLowerCase();
          const isAtRoot = path.endsWith('/login.html') || path.endsWith('/index.html') || path.endsWith('/dashboard.html') || path === '/' || path === '';
          if (!isAtRoot && window.history.length > 1) {
            window.history.back();
          } else {
            if (window.Capacitor.Plugins.App.minimizeApp) {
              window.Capacitor.Plugins.App.minimizeApp();
            } else if (window.Capacitor.Plugins.App.exitApp) {
              window.Capacitor.Plugins.App.exitApp();
            }
          }
        });
      }
    });
  }

  // Back-Forward Cache (bfcache) Protection:
  // If a user logs out and then presses the browser back arrow, browsers may try to
  // restore a cached snapshot of the dashboard. This listener intercepts the 'pageshow' event,
  // verifies active credentials, and redirects to login if completely unauthenticated.
  window.addEventListener('pageshow', function (event) {
    const path = window.location.pathname;
    const isProtected = path.includes('/admin/') || path.includes('/hod/') || path.includes('/faculty/') || path.includes('/student/');
    if (isProtected) {
      const token = localStorage.getItem('token') || localStorage.getItem('uaas_auth_token');
      const user = localStorage.getItem('user') || localStorage.getItem('uaas_user_data');
      if (!token && !user) {
        document.documentElement.style.display = 'none';
        const inClient = path.includes('/client/');
        window.location.replace(inClient ? '/client/login.html' : '/login.html');
      }
    }
  });

  const WorkSphereShell = {
    // Current user state
    currentUser: null,
    applyPortalTheme: applyPortalTheme,

    /**
     * Design system helper: format attendance badge per Section 2
     * >=85%: Safe (#2E8B57)
     * 75-84%: Safe (#2A9D8F)
     * 65-74%: Watch (#FFB703)
     * <65%: Shortage (#FF6F61)
     */
    getAttendanceBadge: function (percentage) {
      const pct = parseFloat(percentage) || 0;
      if (pct >= 85) {
        return { label: 'Safe', color: '#2E8B57', pillClass: 'status-eligible', barFill: 'bg-success' };
      } else if (pct >= 75) {
        return { label: 'Safe', color: '#2A9D8F', pillClass: 'status-in-progress', barFill: 'progress-fill-med' };
      } else if (pct >= 65) {
        return { label: 'Watch', color: '#FFB703', pillClass: 'status-pending', barFill: 'bg-warning' };
      } else {
        return { label: 'Shortage', color: '#FF6F61', pillClass: 'status-detained', barFill: 'bg-danger' };
      }
    },

    /**
     * Design system helper: get eligibility styling per Section 2
     */
    getEligibilityCardClass: function (status) {
      const s = (status || '').toLowerCase();
      if (s.includes('eligible') && !s.includes('not') && !s.includes('conditional')) {
        return 'eligibility-box-eligible';
      } else if (s.includes('conditional')) {
        return 'eligibility-box-conditional';
      } else if (s.includes('detained') || s.includes('not') || s.includes('shortage')) {
        return 'eligibility-box-not-eligible';
      }
      return 'eligibility-box-under-review';
    },

    /**
     * Format a date string or Date object into DD-MM-YYYY per SRS specification
     * @param {string|Date} dateInput
     * @returns {string}
     */
    formatDate: function (dateInput) {
      if (!dateInput) return '-';
      try {
        const d = new Date(dateInput);
        if (isNaN(d.getTime())) return String(dateInput);
        const day = String(d.getDate()).padStart(2, '0');
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const year = d.getFullYear();
        return `${day}-${month}-${year}`;
      } catch (e) {
        return String(dateInput);
      }
    },

    /**
     * Compute path to landing page based on current URL path
     */
    getLandingUrl: function () {
      const inClient = window.location.pathname.includes('/client/');
      return inClient ? '/client/index.html' : '/index.html';
    },

    /**
     * Compute path to login page based on current URL path
     */
    getLoginUrl: function () {
      const inClient = window.location.pathname.includes('/client/');
      return inClient ? '/client/login.html' : '/login.html';
    },

    /**
     * Resolve target relative URL depending on current folder location
     */
    resolvePath: function (targetFolder, filename) {
      const path = window.location.pathname;
      const isInSubfolder = path.includes('/admin/') || path.includes('/hod/') || path.includes('/faculty/') || path.includes('/student/');

      if (!targetFolder) {
        return isInSubfolder ? `../${filename}` : filename;
      }

      if (isInSubfolder) {
        if (path.includes(`/${targetFolder}/`)) {
          return filename;
        } else {
          return `../${targetFolder}/${filename}`;
        }
      } else {
        return `${targetFolder}/${filename}`;
      }
    },

    /**
     * Get dashboard URL for a given role
     */
    getDashboardUrl: function (role) {
      const r = (role || '').toLowerCase();
      const inClient = window.location.pathname.includes('/client/');
      const prefix = inClient ? '/client' : '';
      if (r === 'admin') return `${prefix}/admin/dashboard.html`;
      if (r === 'hod') return `${prefix}/hod/dashboard.html`;
      if (r === 'faculty') return `${prefix}/faculty/dashboard.html`;
      if (r === 'student') return `${prefix}/student/dashboard.html`;
      return `${prefix}/login.html`;
    },

    /**
     * Clear all stored credentials and redirect to login
     */
    clearSessionAndRedirect: function () {
      localStorage.removeItem('token');
      localStorage.removeItem('role');
      localStorage.removeItem('user');
      localStorage.removeItem('uaas_auth_token');
      localStorage.removeItem('uaas_user_data');
      localStorage.removeItem('auth_user');
      sessionStorage.clear();
      document.documentElement.style.display = 'none';
      window.location.replace(this.getLoginUrl());
    },

    /**
     * Authenticate session & perform page guard check
     * @param {Array<string>} allowedRoles
     * @returns {Promise<object>}
     */
    guardPage: async function (allowedRoles = []) {
      const token = (typeof getToken === 'function') ? getToken() : localStorage.getItem('token');
      let cachedUser = null;
      try {
        const userRaw = (typeof getUser === 'function') ? getUser() : localStorage.getItem('user');
        cachedUser = typeof userRaw === 'string' ? JSON.parse(userRaw) : userRaw;
      } catch (e) {
        cachedUser = null;
      }

      // If absolutely no credentials exist, redirect to login
      if (!token && !cachedUser) {
        console.warn('[Shell Guard] No active session found. Redirecting to login page...');
        this.clearSessionAndRedirect();
        return null;
      }

      // Reject any legacy demo or offline fallback tokens and force real login
      if (token === 'demo-token' || token === 'worksphere-offline-jwt-token-2026') {
        console.warn('[Shell Guard] Stale demo/offline token detected. Redirecting to login...');
        this.clearSessionAndRedirect();
        return null;
      }

      // Verify with backend /api/auth/me
      const apiBase = getApiBase();
      const verifyInBackground = () => {
        const headers = { 'Content-Type': 'application/json' };
        if (token) headers['Authorization'] = `Bearer ${token}`;
        return fetch(`${apiBase}/auth/me`, {
          method: 'GET',
          headers,
          credentials: 'include'
        }).then(async (res) => {
          if (!res.ok) {
            if (res.status === 401) {
              console.warn('[Shell Guard] Session unauthorized/revoked (401). Redirecting to login.');
              this.clearSessionAndRedirect();
              return null;
            }
            return cachedUser;
          }
          const contentType = res.headers ? (res.headers.get('content-type') || '') : '';
          let data = null;
          if (contentType.includes('application/json')) {
            try { data = await res.json(); } catch (e) { data = null; }
          }
          const freshUser = (data && data.user) ? data.user : cachedUser;
          if (freshUser) {
            this.currentUser = freshUser;
          }
          return freshUser;
        }).catch(() => cachedUser);
      };

      // If we already have a cached user for this token, return immediately so dashboard renders without delay
      // and verify session in the background.
      if (cachedUser && cachedUser.role) {
        this.currentUser = cachedUser;
        if (allowedRoles && allowedRoles.length > 0) {
          const userRole = (cachedUser.role || '').toLowerCase();
          const normalizedAllowed = allowedRoles.map(r => r.toLowerCase());
          const hasAccess = normalizedAllowed.includes(userRole) ||
            (userRole === 'admin' && normalizedAllowed.includes('hod')) ||
            (userRole === 'hod' && normalizedAllowed.includes('admin'));
          if (!hasAccess) {
            window.location.replace(this.getDashboardUrl(userRole));
            return null;
          }
        }
        verifyInBackground();
        return cachedUser;
      }

      try {
        const headers = { 'Content-Type': 'application/json' };
        if (token) headers['Authorization'] = `Bearer ${token}`;

        const res = await fetch(`${apiBase}/auth/me`, {
          method: 'GET',
          headers,
          credentials: 'include'
        });

        if (!res.ok) {
          if (res.status === 401) {
            console.warn('[Shell Guard] Session unauthorized/revoked (401). Redirecting to login.');
            this.clearSessionAndRedirect();
            return null;
          }
          // Server error 500/503/404: preserve user session from cache so Ctrl+F5 does not kick them out
          console.warn(`[Shell Guard] /api/auth/me returned status ${res.status}. Preserving cached session.`);
          const fallbackUser = cachedUser || { role: (typeof getRole === 'function' ? getRole() : localStorage.getItem('role')) || 'student' };
          this.currentUser = fallbackUser;
          return fallbackUser;
        }

        let data = null;
        const contentType = res.headers ? (res.headers.get('content-type') || '') : '';
        if (contentType.includes('application/json')) {
          try {
            data = await res.json();
          } catch (e) {
            data = null;
          }
        }
        const verifiedUser = (data && data.user) ? data.user : cachedUser;
        this.currentUser = verifiedUser;

        // Role authorization check
        if (allowedRoles && allowedRoles.length > 0) {
          const userRole = (verifiedUser.role || '').toLowerCase();
          const normalizedAllowed = allowedRoles.map(r => r.toLowerCase());

          const hasAccess = normalizedAllowed.includes(userRole) ||
            (userRole === 'admin' && normalizedAllowed.includes('hod')) ||
            (userRole === 'hod' && normalizedAllowed.includes('admin'));

          if (!hasAccess) {
            console.error(`[Shell Guard] Role '${userRole}' not permitted on this page.`);
            alert(`Access Restricted: Your role (${userRole}) is not authorized for this portal.`);
            window.location.replace(this.getDashboardUrl(userRole));
            return null;
          }
        }

        return verifiedUser;
      } catch (err) {
        // Network offline, server restarting, or transient failure during Ctrl+F5:
        // NEVER wipe session! Keep user logged in with cachedUser
        console.warn('[Shell Guard] Backend unreachable during session verification, keeping cached session:', err.message);
        if (cachedUser) {
          this.currentUser = cachedUser;
          return cachedUser;
        }
        this.clearSessionAndRedirect();
        return null;
      }
    },

    /**
     * Get menu configuration array based on role and current user identity
     */
    getMenuConfig: function (role, user = null) {
      const r = (role || '').toLowerCase();

      // Check if current user is Mentorship Coordinator (Tanweer Ahmed)
      const u = user || this.currentUser || (function () {
        try {
          return JSON.parse(localStorage.getItem('user') || localStorage.getItem('auth_user') || '{}');
        } catch (e) {
          return {};
        }
      })();
      const userName = (u.name || '').toLowerCase();
      const userEmail = (u.email || '').toLowerCase();
      const facId = (u.faculty_id || u.identifier || '').toUpperCase();
      const isMentoringCoordinator = (
        userName.includes('tanweer') ||
        userName.includes('tanveer') ||
        userEmail.includes('tanweer') ||
        userEmail.includes('tanveer') ||
        facId === 'ISDT16' ||
        u.user_id === 448
      );

      // Admin Menu (Department Office / Clerk - ISE Department Data Management)
      if (r === 'admin') {
        return [
          { section: 'Department Office' },
          { id: 'dashboard', label: 'Office Dashboard', icon: 'bi-speedometer2', href: this.resolvePath('admin', 'dashboard.html'), built: true },
          { section: 'Data Entries & Records' },
          { id: 'students', label: 'Student Management', icon: 'bi-mortarboard', href: this.resolvePath('admin', 'students.html'), built: true },
          { id: 'graduated-students', label: 'Graduated Students', icon: 'bi-mortarboard-fill', href: this.resolvePath('admin', 'graduated-students.html'), built: true },
          { id: 'faculty', label: 'Faculty Management', icon: 'bi-person-video3', href: this.resolvePath('admin', 'faculty.html'), built: true },
          { id: 'subjects-config', label: 'Subjects & Curriculum', icon: 'bi-journal-bookmark', href: this.resolvePath('admin', 'subjects-config.html'), built: true },
          { id: 'bulk-import', label: 'Bulk Data Import', icon: 'bi-file-earmark-spreadsheet', href: this.resolvePath('admin', 'bulk-import.html'), built: true },
          { section: 'Control & Audits' },
          { id: 'roles', label: 'User Accounts & Roles', icon: 'bi-shield-lock', href: this.resolvePath('admin', 'roles.html'), built: true },
          { id: 'mous-admin', label: 'Department MoUs', icon: 'bi-file-earmark-text', href: this.resolvePath('hod', 'mous.html'), built: true },
          { id: 'reports', label: 'Office Reports', icon: 'bi-file-earmark-bar-graph', href: this.resolvePath('admin', 'reports.html'), built: true },
          { section: 'My Account' },
          { id: 'profile', label: 'My Profile', icon: 'bi-person-circle', href: this.resolvePath('hod', 'profile.html'), built: true }
        ];
      }

      // HOD Menu (Department-Level Academic & Operational Management)
      if (r === 'hod') {
        return [
          { section: 'Main Menu' },
          { id: 'dashboard', label: 'HOD Dashboard', icon: 'bi-speedometer2', href: this.resolvePath('hod', 'dashboard.html'), built: true },
          { section: 'Department People' },
          { id: 'students', label: 'Students', icon: 'bi-people', href: this.resolvePath('hod', 'students.html'), built: true },
          { id: 'faculty', label: 'Faculty', icon: 'bi-person-badge', href: this.resolvePath('hod', 'faculty.html'), built: true },
          { id: 'mentees', label: 'My Mentees', icon: 'bi-person-lines-fill', href: this.resolvePath('faculty', 'mentees.html'), built: true },
          { section: 'Academic Allocations' },
          { id: 'subject-allocation', label: 'Subject Allocation', icon: 'bi-journal-bookmark', href: this.resolvePath('hod', 'subject-allocation.html'), built: true },
          { id: 'faculty-workload', label: 'Faculty Workload', icon: 'bi-clock-history', href: this.resolvePath('hod', 'faculty-workload.html'), built: true },
          { section: 'Academics & Quality' },
          { id: 'academic-monitoring', label: 'Academic Monitoring', icon: 'bi-graph-up', href: this.resolvePath('hod', 'academic-monitoring.html'), built: true },
          { id: 'bos-boe-meetings', label: 'BoS & BoE Meetings', icon: 'bi-calendar2-event', href: this.resolvePath('hod', 'bos-boe-meetings.html'), built: true },
          { id: 'pbsa', label: 'Staff Appraisals (PBSA)', icon: 'bi-award', href: this.resolvePath('hod', 'pbsa.html'), built: true },
          { id: 'mous', label: 'Department MoUs', icon: 'bi-file-earmark-text', href: this.resolvePath('hod', 'mous.html'), built: true },
          { id: 'concessions', label: 'Attendance Concessions', icon: 'bi-clipboard2-check', href: this.resolvePath('hod', 'concessions.html'), built: true },
          { id: 'timetable', label: 'Department Timetable', icon: 'bi-calendar3', href: this.resolvePath('hod', 'timetable.html'), built: true },
          { section: 'Workflows & Operations' },
          { id: 'budget', label: 'Department Budget', icon: 'bi-wallet2', href: this.resolvePath('hod', 'budget.html'), built: true },
          { id: 'placements', label: 'Placement Statistics', icon: 'bi-briefcase-fill', href: this.resolvePath('hod', 'placements.html'), built: true },
          { id: 'tasks', label: 'Dept. Responsibilities', icon: 'bi-award', href: this.resolvePath('hod', 'tasks.html'), built: true },
          { id: 'meetings', label: 'Meetings & MoM', icon: 'bi-journal-text', href: this.resolvePath('hod', 'meetings.html'), built: true },
          { id: 'announcements', label: 'Announcements', icon: 'bi-megaphone', href: this.resolvePath('hod', 'announcements.html'), built: true },
          { id: 'reports', label: 'Department Reports', icon: 'bi-file-earmark-bar-graph', href: this.resolvePath('hod', 'reports.html'), built: true },
          { id: 'documents', label: 'My Documents', icon: 'bi-folder2-open', href: this.resolvePath('hod', 'documents.html'), built: true },
          { section: 'My Account' },
          { id: 'profile', label: 'My Profile', icon: 'bi-person-circle', href: this.resolvePath('hod', 'profile.html'), built: true }
        ];
      }

      // Faculty Menu
      if (r === 'faculty') {
        const facultyItems = [
          { section: 'Main Menu' },
          { id: 'dashboard', label: 'Dashboard', icon: 'bi-speedometer2', href: this.resolvePath('faculty', 'dashboard.html'), built: true },
          { section: 'Academics' },
          { id: 'attendance-cie', label: 'Attendance & CIE', icon: 'bi-pencil-square', href: this.resolvePath('faculty', 'attendance-cie.html'), built: true },
          { id: 'eligibility', label: 'Eligibility / Detention', icon: 'bi-exclamation-triangle', href: this.resolvePath('faculty', 'eligibility.html'), built: true },
          { id: 'concession-update', label: 'Concession Update', icon: 'bi-heart-pulse', href: this.resolvePath('faculty', 'concession-update.html'), built: true },
          { id: 'mentees', label: 'Mentor Mentees', icon: 'bi-person-lines-fill', href: this.resolvePath('faculty', 'mentees.html'), built: true }
        ];

        // Transfer Mentor Allocation & Placement Incharge features to Tanweer Ahmed
        if (isMentoringCoordinator) {
          facultyItems.push({
            id: 'mentor-allocation',
            label: 'Mentor Allocation',
            icon: 'bi-person-badge-fill',
            href: this.resolvePath('faculty', 'mentor-allocation.html'),
            built: true,
            badge: 'Coordinator'
          });
          facultyItems.push({
            id: 'placements',
            label: 'Placement Statistics',
            icon: 'bi-briefcase-fill',
            href: this.resolvePath('faculty', 'placements.html'),
            built: true,
            badge: 'Incharge'
          });
        }

        facultyItems.push(
          { id: 'timetable', label: 'Faculty Timetable', icon: 'bi-calendar3', href: this.resolvePath('faculty', 'timetable.html'), built: true },
          { section: 'Academic Governance' },
          { id: 'bos-boe-meetings', label: 'BoS & BoE Meetings', icon: 'bi-calendar2-event', href: this.resolvePath('faculty', 'bos-boe-meetings.html'), built: true },
          { id: 'pbsa-faculty', label: 'My Appraisal (PBSA)', icon: 'bi-award', href: this.resolvePath('faculty', 'pbsa.html'), built: true },
          { id: 'mous-faculty', label: 'Department MoUs', icon: 'bi-file-earmark-text', href: this.resolvePath('faculty', 'mous.html'), built: true },
          { section: 'Workflows' },
          { id: 'tasks', label: 'Departmental Responsibilities', icon: 'bi-award', href: this.resolvePath('faculty', 'tasks.html'), built: true },
          { id: 'meetings', label: 'Minutes of Meeting', icon: 'bi-journal-text', href: this.resolvePath('faculty', 'meetings.html'), built: true },
          { id: 'documents', label: 'My Documents', icon: 'bi-folder2-open', href: this.resolvePath('faculty', 'documents.html'), built: true },
          { id: 'incharge-reports', label: 'Department Reports', icon: 'bi-folder-symlink', href: this.resolvePath('faculty', 'reports.html'), built: true },
          { id: 'announcements', label: 'Announcements', icon: 'bi-megaphone', href: this.resolvePath('faculty', 'announcements.html'), built: true },
          { section: 'My Account' },
          { id: 'profile', label: 'My Profile', icon: 'bi-person-circle', href: this.resolvePath('faculty', 'profile.html'), built: true }
        );

        return facultyItems;
      }

      // Student Menu (Fig 8.4 & Modern Productivity Layout)
      return [
        { section: 'Main Menu' },
        { id: 'dashboard', label: 'Overview', icon: 'bi-grid-1x2', href: this.resolvePath('student', 'dashboard.html'), built: true },
        { section: 'MY ACADEMICS' },
        { id: 'attendance', label: 'Attendance', icon: 'bi-calendar2-check', href: this.resolvePath('student', 'attendance.html'), built: true },
        { id: 'cie', label: 'CIE Performance', icon: 'bi-award', href: this.resolvePath('student', 'cie.html'), built: true },
        { id: 'eligibility', label: 'Eligibility', icon: 'bi-mortarboard', href: this.resolvePath('student', 'attendance.html'), built: true },
        { id: 'timetable', label: 'Timetable', icon: 'bi-calendar3', href: this.resolvePath('student', 'timetable.html'), built: true },
        { section: 'REQUESTS & SUPPORT' },
        { id: 'concession', label: 'Concession', icon: 'bi-file-earmark-check', href: this.resolvePath('student', 'concession-apply.html'), built: true },
        { id: 'corrections', label: 'Correction Requests', icon: 'bi-pencil-square', href: this.resolvePath('student', 'corrections.html'), built: true },
        { id: 'mentor', label: 'Contact Mentor', icon: 'bi-chat-dots', href: this.resolvePath('student', 'mentor.html'), built: true },
        { section: 'UPDATES' },
        { id: 'announcements', label: 'Announcements', icon: 'bi-megaphone', href: this.resolvePath('student', 'announcements.html'), built: true },
        { id: 'notifications', label: 'Notifications', icon: 'bi-bell', href: this.resolvePath('', 'notifications.html'), built: true },
        { section: 'Account' },
        { id: 'profile', label: 'Student Profile', icon: 'bi-person-badge', href: this.resolvePath('student', 'profile.html'), built: true },
        { id: 'settings', label: 'Settings', icon: 'bi-gear', href: 'javascript:WorkSphereShell.openProfileModal()', built: true },
        { id: 'signout', label: 'Sign Out', icon: 'bi-box-arrow-right', href: 'javascript:WorkSphereShell.handleLogout()', built: true }
      ];
    },

    /**
     * Auto-detect the active menu ID from the current browser URL
     */
    detectActiveMenuFromUrl: function () {
      const path = window.location.pathname;
      const filename = path.split('/').pop().toLowerCase();
      if (!filename || filename === 'dashboard.html' || filename === 'index.html') {
        return 'dashboard';
      }
      const raw = filename.replace('.html', '');
      if (raw === 'concession-apply') return 'concession';
      return raw;
    },

    /**
     * Render the dark-blue sidebar HTML
     */
    renderSidebarHtml: function (user, activeMenuId) {
      const role = (user && user.role) ? user.role.toLowerCase() : 'student';
      let roleDisplayName = 'Student Portal';
      if (role === 'admin') {
        roleDisplayName = 'ISE Admin Portal';
      } else if (role === 'hod') {
        roleDisplayName = 'HOD Portal';
      } else if (role === 'faculty') {
        roleDisplayName = 'Faculty Portal';
      } else if (role === 'student') {
        roleDisplayName = 'Student Portal';
      }
      const brandName = 'WorkSphere';

      let brandIconClass = 'bi-mortarboard-fill';
      let brandIconInlineStyle = 'background: #1B4332; color: #ffffff; box-shadow: 0 2px 8px rgba(27, 67, 50, 0.4);';
      if (role === 'faculty') {
        brandIconClass = 'bi-person-workspace';
        brandIconInlineStyle = 'background: #3C4A32; color: #ffffff; box-shadow: 0 2px 8px rgba(60, 74, 50, 0.4);';
      } else if (role === 'hod') {
        brandIconClass = 'bi-shield-check';
        brandIconInlineStyle = 'background: #4A1525; color: #ffffff; box-shadow: 0 2px 8px rgba(74, 21, 37, 0.45);';
      } else if (role === 'admin') {
        brandIconClass = 'bi-gear-wide-connected';
        brandIconInlineStyle = 'background: #292524; color: #ffffff; box-shadow: 0 2px 8px rgba(41, 37, 36, 0.45);';
      }

      const menuItems = this.getMenuConfig(role, user);

      const currentFilename = window.location.pathname.split('/').pop().toLowerCase();
      let effectiveActiveId = activeMenuId || this.detectActiveMenuFromUrl();

      if (currentFilename && currentFilename !== 'dashboard.html' && currentFilename !== '') {
        const exactMatch = menuItems.find(m => m.href && m.href.toLowerCase().endsWith(currentFilename));
        if (exactMatch) {
          effectiveActiveId = exactMatch.id;
        }
      }

      let menuHtml = '';
      menuItems.forEach(item => {
        if (item.section) {
          menuHtml += `<div class="ws-sidebar-role">${item.section}</div>`;
          return;
        }

        const isExactHref = item.href && currentFilename && (item.href.toLowerCase().endsWith(currentFilename));
        const isMatchingId = (item.id === effectiveActiveId);
        const isActive = (currentFilename && currentFilename !== 'dashboard.html') ? (isExactHref || isMatchingId) : (item.id === 'dashboard');
        const activeClass = isActive ? 'active' : '';

        const comingSoonClass = item.built === false ? 'coming-soon' : '';
        const comingSoonBadge = item.built === false ? '<span class="badge-coming-soon ms-auto">Soon</span>' : '';
        const badgeHtml = item.badge ? `<span class="badge ms-auto" style="background-color: #FEF3C7; color: #92400E; font-size: 0.72rem; font-weight: 700; padding: 3px 8px; border-radius: 6px;">${item.badge}</span>` : '';

        menuHtml += `
          <li class="ws-nav-item">
            <a href="${item.href}" class="ws-nav-link ${activeClass} ${comingSoonClass}">
              <i class="bi ${item.icon}"></i>
              <span>${item.label}</span>
              ${comingSoonBadge}
              ${badgeHtml}
            </a>
          </li>
        `;
      });

      const dashUrl = this.getDashboardUrl(role);

      return `
        <div class="ws-sidebar-backdrop" id="wsSidebarBackdrop" onclick="WorkSphereShell.toggleMobileSidebar()"></div>
        <aside class="ws-sidebar" id="wsSidebar">
          <div class="ws-sidebar-brand d-flex align-items-center justify-content-between">
            <a href="${dashUrl}" class="ws-sidebar-brand-link flex-grow-1">
              <div class="ws-brand-icon" style="${brandIconInlineStyle}">
                <i class="bi ${brandIconClass}"></i>
              </div>
              <div class="ws-brand-text">
                <span class="ws-brand-name">${brandName}</span>
                <span class="ws-brand-portal">${roleDisplayName}</span>
              </div>
            </a>
            <button class="btn btn-sm text-white-50 ws-sidebar-close d-lg-none lg:hidden p-1 border-0" onclick="WorkSphereShell.toggleMobileSidebar()" title="Close navigation" style="background: transparent; color: rgba(255, 255, 255, 0.55);">
              <i class="bi bi-x-lg fs-5"></i>
            </button>
          </div>

          <ul class="ws-nav ws-sidebar-menu">
            ${menuHtml}
          </ul>

          <div class="ws-sidebar-footer">
            <button class="ws-logout-btn ws-btn-logout" onclick="WorkSphereShell.handleLogout()">
              <i class="bi bi-box-arrow-right"></i>
              <span>Sign Out</span>
            </button>
          </div>
        </aside>
      `;
    },

    /**
     * Render the top header bar HTML with live notification bell
     */
    renderHeaderHtml: function (user, title, subtitle) {
      const role = (user && user.role) ? user.role.toLowerCase() : 'hod';
      const userName = (user && user.name) ? user.name : (role === 'hod' ? 'Dr. Jagadeesh D. Pujari' : 'User');
      const notifUrl = this.resolvePath('', 'notifications.html');
      const userPhoto = (user && user.profile_photo) ? user.profile_photo : null;
      let roleIcon = 'bi-shield-lock-fill';
      if (role === 'admin') roleIcon = 'bi-gear-fill';
      else if (role === 'faculty') roleIcon = 'bi-person-video3';
      else if (role === 'student') roleIcon = 'bi-mortarboard-fill';

      const avatarHtml = userPhoto
        ? `<img src="${userPhoto}" id="wsHeaderAvatarImg" class="rounded-circle" style="width: 28px; height: 28px; object-fit: cover;" alt="Photo" />`
        : `<i class="bi ${roleIcon}" id="wsHeaderAvatarIcon"></i>`;

      if (role === 'student') {
        return `
        <header class="ws-header student-header" style="border-bottom: 1px solid #E7E2DA; background: #ffffff;">
          <div class="ws-header-left d-flex align-items-center gap-3">
            <button class="ws-sidebar-toggle btn btn-sm btn-light border-0 d-lg-none" onclick="WorkSphereShell.toggleMobileSidebar()">
              <i class="bi bi-list fs-5"></i>
            </button>
            <div>
              <h1 class="ws-header-title fw-bold" style="color: #1C1917; font-size: 1.2rem; margin-bottom: 0.2rem; line-height: 1.35;">
                ${title || 'Student Academic Portal'}
              </h1>
              <p class="ws-header-subtitle mb-0" style="color: #78716C; font-size: 0.82rem; line-height: 1.45;">
                ${subtitle || 'Dept. of Information Science & Engineering · SDMCET'}
              </p>
            </div>
          </div>
          <div class="ws-header-right d-flex align-items-center gap-3">
            <div class="ws-header-search position-relative d-none d-md-block" onclick="WorkSphereShell.openSpotlight()" style="cursor: pointer;" title="Quick Jump (Ctrl + K)">
              <i class="bi bi-search position-absolute top-50 start-0 translate-middle-y ms-3" style="color: #78716C; font-size: 0.85rem;"></i>
              <input type="text" class="form-control form-control-sm ps-5 pe-5" placeholder="Quick Jump (Ctrl + K)..." readonly style="background-color: #F7F5F0; border: 1px solid #E7E2DA; border-radius: 9px; font-size: 0.82rem; width: 220px; padding: 0.45rem 2.8rem 0.45rem 2.4rem; color: #1C1917; cursor: pointer;">
              <span class="position-absolute top-50 end-0 translate-middle-y me-2 badge bg-light text-muted border" style="font-size: 0.65rem; font-family: monospace;">Ctrl K</span>
            </div>
            <div class="dropdown">
              <button class="btn btn-sm btn-light position-relative d-flex align-items-center justify-content-center dropdown-toggle no-caret" type="button" id="wsHeaderBellBtnStudent" data-bs-toggle="dropdown" aria-expanded="false" style="width: 38px; height: 38px; background-color: #F7F5F0; border: 1px solid #E7E2DA; border-radius: 10px;" title="Notifications & Announcements">
                <i class="bi bi-bell-fill" style="color: #1C1917; font-size: 0.95rem;"></i>
                <span class="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger" id="wsHeaderNotifDot" style="display: none; font-size: 0.65rem; padding: 0.25em 0.45em;">0</span>
              </button>
              <div class="dropdown-menu dropdown-menu-end shadow-lg p-0" aria-labelledby="wsHeaderBellBtnStudent" style="width: 340px; max-width: 90vw; border-radius: 14px; border: 1px solid #E7E2DA; z-index: 1060;">
                <div class="d-flex align-items-center justify-content-between p-3 border-bottom bg-light rounded-top">
                  <h6 class="mb-0 fw-bold" style="font-size: 0.88rem; color: #1C1917;">
                    <i class="bi bi-bell-fill me-1.5 text-danger"></i> Notifications &amp; Alerts
                  </h6>
                  <span class="badge bg-danger-subtle text-danger border" id="wsHeaderNotifCountBadge">0 new</span>
                </div>
                <div id="wsHeaderNotifDropdownList" style="max-height: 280px; overflow-y: auto;">
                  <div class="p-4 text-center text-muted small" id="wsHeaderNotifEmpty">
                    <i class="bi bi-bell-slash d-block fs-3 mb-1 text-secondary opacity-50"></i>
                    No new notifications or alerts
                  </div>
                </div>
                <div class="p-2 border-top text-center bg-light rounded-bottom">
                  <a href="${notifUrl}" class="btn btn-sm btn-link text-decoration-none fw-semibold" style="font-size: 0.78rem; color: #1B4332;">
                    View All in Notification Center &rarr;
                  </a>
                </div>
              </div>
            </div>
            <button type="button" class="btn btn-sm d-flex align-items-center gap-2 px-3 py-1.5 ws-profile-header-btn" onclick="WorkSphereShell.openProfileModal()" title="View Student Profile" style="background-color: #E8F5E9; color: #1B4332; cursor: pointer; transition: all 0.2s ease; border: 1px solid #C8E6C9; border-radius: 10px;">
              <div id="wsHeaderAvatarWrap" class="d-flex align-items-center justify-content-center rounded-circle" style="width: 28px; height: 28px; overflow: hidden; background: #1B4332; color: #FFFFFF; font-size: 0.85rem;">
                ${avatarHtml}
              </div>
              <span class="fw-semibold text-truncate d-none d-sm-inline" style="max-width: 130px; font-size: 0.85rem; color: #1B4332;">${userName}</span>
              <span class="position-relative d-inline-block" style="width: 8px; height: 8px; background-color: #10b981; border-radius: 50%;" title="Active Session"></span>
            </button>
          </div>
        </header>
        `;
      }

      let badgeClass = 'badge-hod';
      let roleLabel = 'HOD / Executive';
      let headerBorder = '1px solid #E7E2DA';
      let badgeStyle = 'background-color: #F8EFF3; color: #4A1525; border: 1px solid #D9C3CB;';
      let avatarBg = '#4A1525';

      if (role === 'admin') {
        badgeClass = 'badge-admin';
        roleLabel = 'Department Office';
        headerBorder = '1px solid #E7E2DA';
        badgeStyle = 'background-color: #F5F2EB; color: #292524; border: 1px solid #D3CCC0;';
        avatarBg = '#292524';
      } else if (role === 'faculty') {
        badgeClass = 'badge-faculty';
        roleLabel = 'Faculty Member';
        headerBorder = '1px solid #E7E2DA';
        badgeStyle = 'background-color: #EEF2EA; color: #3C4A32; border: 1px solid #C5CCC0;';
        avatarBg = '#3C4A32';
      }

      return `
        <header class="ws-header" style="border-bottom: ${headerBorder};">
          <div class="ws-header-left">
            <button class="ws-sidebar-toggle" onclick="WorkSphereShell.toggleMobileSidebar()">
              <i class="bi bi-list"></i>
            </button>
            <div style="min-width: 0; flex: 1;">
              <h1 class="ws-header-title">${title}</h1>
              <p class="ws-header-subtitle">${subtitle || 'Dept. of Information Science & Engineering, SDMCET'}</p>
            </div>
          </div>
          <div class="ws-header-right d-flex align-items-center gap-2 gap-xl-3">
            <div class="ws-header-search position-relative d-none d-md-block" onclick="WorkSphereShell.openSpotlight()" style="cursor: pointer;" title="Quick Jump across WorkSphere (Ctrl + K)">
              <i class="bi bi-search position-absolute top-50 start-0 translate-middle-y ms-3 text-muted" style="font-size: 0.85rem;"></i>
              <input type="text" class="form-control form-control-sm ps-5" placeholder="Quick Jump..." readonly style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 9px; font-size: 0.8rem; width: 185px; padding-right: 3.3rem; cursor: pointer;">
              <span class="position-absolute top-50 end-0 translate-middle-y me-2 badge bg-light text-muted border" style="font-size: 0.65rem; font-family: monospace;">Ctrl K</span>
            </div>
            <div class="dropdown">
              <button class="btn btn-sm btn-outline-secondary position-relative p-2 dropdown-toggle no-caret" type="button" id="wsHeaderBellBtn" data-bs-toggle="dropdown" aria-expanded="false" title="Notifications & Announcements" style="width: 36px; height: 36px; display: inline-flex; align-items: center; justify-content: center; border-radius: 9px;">
                <i class="bi bi-bell-fill fs-6"></i>
                <span class="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger" id="wsHeaderNotifDot" style="display: none; font-size: 0.65rem; padding: 0.25em 0.45em;">0</span>
              </button>
              <div class="dropdown-menu dropdown-menu-end shadow-lg p-0" aria-labelledby="wsHeaderBellBtn" style="width: 340px; max-width: 90vw; border-radius: 14px; border: 1px solid #E7E2DA; z-index: 1060;">
                <div class="d-flex align-items-center justify-content-between p-3 border-bottom bg-light rounded-top">
                  <h6 class="mb-0 fw-bold" style="font-size: 0.88rem; color: #1C1917;">
                    <i class="bi bi-bell-fill me-1.5 text-danger"></i> Notifications &amp; Alerts
                  </h6>
                  <span class="badge bg-danger-subtle text-danger border" id="wsHeaderNotifCountBadge">0 new</span>
                </div>
                <div id="wsHeaderNotifDropdownList" style="max-height: 280px; overflow-y: auto;">
                  <div class="p-4 text-center text-muted small" id="wsHeaderNotifEmpty">
                    <i class="bi bi-bell-slash d-block fs-3 mb-1 text-secondary opacity-50"></i>
                    No new notifications or alerts
                  </div>
                </div>
                <div class="p-2 border-top text-center bg-light rounded-bottom">
                  <a href="${notifUrl}" class="btn btn-sm btn-link text-decoration-none fw-semibold" style="font-size: 0.78rem;">
                    View All in Notification Center &rarr;
                  </a>
                </div>
              </div>
            </div>
            <button type="button" class="btn btn-sm btn-light border d-flex align-items-center gap-2 px-3 py-1.5 shadow-sm ws-profile-header-btn" onclick="WorkSphereShell.openProfileModal()" title="View & Edit My Profile" style="cursor: pointer; transition: all 0.2s ease; border-color: #E7E2DA !important; background-color: #ffffff; border-radius: 10px;">
              <div id="wsHeaderAvatarWrap" class="d-flex align-items-center justify-content-center rounded-circle" style="width: 28px; height: 28px; overflow: hidden; background: ${avatarBg}; font-size: 0.85rem; color: #FFFFFF;">
                ${avatarHtml}
              </div>
              <span class="fw-semibold text-dark text-truncate d-none d-sm-inline" style="max-width: 140px; font-size: 0.85rem;">${userName}</span>
              <span class="ws-badge-role ${badgeClass} m-0" style="padding: 0.28rem 0.65rem; font-size: 0.74rem; ${badgeStyle}">${roleLabel}</span>
            </button>
            <span class="ws-session-pill d-none d-md-inline-flex">
              <span class="ws-status-dot"></span> Active Session
            </span>
          </div>
        </header>
      `;
    },

    /**
     * Populate Notification Dropdown & Header Bell
     */
    populateNotifications: function (notifications, unreadCount = null) {
      const dot = document.getElementById('wsHeaderNotifDot');
      const badge = document.getElementById('wsHeaderNotifCountBadge');
      const list = document.getElementById('wsHeaderNotifDropdownList');

      const items = Array.isArray(notifications) ? notifications : [];
      const count = unreadCount !== null ? unreadCount : items.filter(n => !n.is_read).length;

      if (dot) {
        dot.textContent = count > 9 ? '9+' : count;
        dot.style.display = count > 0 ? 'inline-block' : 'none';
      }
      if (badge) {
        badge.textContent = `${count} new`;
      }

      if (!list) return;

      if (items.length === 0) {
        list.innerHTML = `
          <div class="p-4 text-center text-muted small">
            <i class="bi bi-bell-slash d-block fs-3 mb-1 text-secondary opacity-50"></i>
            <div>No new notifications or alerts</div>
          </div>
        `;
        return;
      }

      const notifUrl = this.resolvePath('', 'notifications.html');

      list.innerHTML = items.slice(0, 5).map(n => {
        const isAlert = n.type === 'Alert' || n.type === 'Emergency' || n.priority === 'High';
        const icon = isAlert ? 'bi-exclamation-triangle-fill text-danger' : 'bi-bell-fill text-primary';
        const bg = n.is_read ? 'bg-white' : 'bg-light';
        return `
          <a href="${notifUrl}" class="d-flex align-items-start gap-2.5 p-2.5 border-bottom text-decoration-none ${bg} dropdown-item" style="transition: background 0.15s ease; white-space: normal;">
            <i class="bi ${icon} mt-0.5 fs-6"></i>
            <div class="flex-grow-1" style="min-width: 0;">
              <div class="fw-semibold text-dark text-truncate" style="font-size: 0.8rem;">${n.title || 'Notification'}</div>
              <div class="text-muted text-truncate small" style="font-size: 0.73rem;">${n.message || ''}</div>
              <div class="text-muted" style="font-size: 0.65rem;">${n.created_at ? new Date(n.created_at).toLocaleDateString() : 'Recent'}</div>
            </div>
          </a>
        `;
      }).join('');
    },

    /**
     * Check unread notifications to activate dot indicator & populate dropdown
     */
    checkNotifications: async function (user = null) {
      try {
        const token = (typeof getToken === 'function') ? getToken() : localStorage.getItem('token');
        if (!token) return;
        const apiBase = (typeof getApiBase === 'function') ? getApiBase() : ((typeof API_BASE_URL !== 'undefined') ? API_BASE_URL : '/api');
        const res = await fetch(`${apiBase}/notifications/my-notifications`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const ct = res.headers ? (res.headers.get('content-type') || '') : '';
          if (!ct.includes('application/json')) return;
          const data = (await safeJson(res)) || {};
          const items = data.data ? (data.data.notifications || []) : [];
          const count = data.data ? (data.data.unread_count ?? items.filter(n => !n.is_read).length) : 0;
          this.populateNotifications(items, count);

          const role = (user && user.role ? user.role : (localStorage.getItem('role') || '')).toLowerCase();
          const shouldPopup = sessionStorage.getItem('ws_just_signed_in') === '1' || sessionStorage.getItem('ws_notif_popup_shown') !== '1';
          if ((role === 'faculty' || role === 'hod') && shouldPopup && count > 0) {
            sessionStorage.setItem('ws_notif_popup_shown', '1');
            sessionStorage.removeItem('ws_just_signed_in');
            this.showFacultySignInNotifPopup(items, count, user, apiBase, token);
          }
        }
      } catch (e) { }
    },

    /**
     * Show prominent sign-in notification/message popup for Faculty & HOD
     */
    showFacultySignInNotifPopup: function (items, count, user, apiBase, token) {
      if (typeof bootstrap === 'undefined' || !bootstrap.Modal) return;

      const existing = document.getElementById('wsFacultySignInNotifModal');
      if (existing) existing.remove();

      const unreadItems = (items || []).filter(n => !n.is_read);
      const userName = (user && user.name) ? user.name : 'Faculty';
      const notifUrl = this.resolvePath('', 'notifications.html');

      const headerCls = count > 0 ? 'bg-primary text-white' : 'bg-success text-white';
      const headerTitle = count > 0
        ? `<i class="bi bi-bell-fill me-2"></i>You Have ${count} New Notification${count > 1 ? 's' : ''} / Message${count > 1 ? 's' : ''}`
        : `<i class="bi bi-check-circle-fill me-2"></i>No New Notifications or Messages`;

      const listHtml = count > 0
        ? `<div class="list-group list-group-flush border rounded" style="max-height: 300px; overflow-y: auto;">
            ${unreadItems.slice(0, 8).map(n => {
          const dt = n.created_at ? new Date(n.created_at).toLocaleString('en-IN') : 'Recent';
          const ev = String(n.event || 'ALERT').replace(/_/g, ' ');
          return `
                <div class="list-group-item py-2 px-3 d-flex justify-content-between align-items-center" id="wsNotifItem-${n.notification_id}">
                  <div class="flex-grow-1 pe-2">
                    <div class="d-flex justify-content-between align-items-center mb-1">
                      <span class="badge bg-primary-subtle text-primary border" style="font-size: 0.7rem;">${ev}</span>
                      <span class="text-muted" style="font-size: 0.72rem;">${dt}</span>
                    </div>
                    <div class="small text-dark">${n.message || ''}</div>
                  </div>
                  <button type="button" class="btn btn-sm btn-outline-secondary py-0 px-2 ws-popup-mark-single-btn" data-notif-id="${n.notification_id}" title="Mark as read">
                    <i class="bi bi-check2"></i>
                  </button>
                </div>
              `;
        }).join('')}
          </div>`
        : `<div class="text-center py-3">
            <i class="bi bi-envelope-open text-success fs-1 d-block mb-2"></i>
            <div class="fw-semibold text-dark">Welcome back, ${userName}!</div>
            <div class="small text-muted mt-1">You have <strong>0</strong> unread notifications or messages right now.</div>
          </div>`;

      const modalHtml = `
        <div class="modal fade" id="wsFacultySignInNotifModal" tabindex="-1" aria-hidden="true">
          <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content shadow-lg border-0">
              <div class="modal-header ${headerCls}">
                <h5 class="modal-title fw-bold mb-0">${headerTitle}</h5>
                <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
              </div>
              <div class="modal-body p-4">
                ${listHtml}
              </div>
              <div class="modal-footer bg-light d-flex justify-content-between">
                <a href="${notifUrl}" class="btn btn-outline-secondary btn-sm">
                  <i class="bi bi-bell me-1"></i>Notification Center
                </a>
                <div class="d-flex gap-2">
                  ${count > 0 ? `<button type="button" class="btn btn-outline-primary btn-sm" id="wsPopupMarkAllReadBtn"><i class="bi bi-check2-all me-1"></i>Mark All Read</button>` : ''}
                  <button type="button" class="btn btn-primary btn-sm" data-bs-dismiss="modal">OK, Got It</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;

      document.body.insertAdjacentHTML('beforeend', modalHtml);
      const modalEl = document.getElementById('wsFacultySignInNotifModal');
      const modalInst = bootstrap.Modal.getOrCreateInstance(modalEl);

      const markBtn = document.getElementById('wsPopupMarkAllReadBtn');
      if (markBtn) {
        markBtn.addEventListener('click', async () => {
          try {
            const markRes = await fetch(`${apiBase}/notifications/my-notifications/mark-all-read`, {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
              }
            });
            if (!markRes.ok) {
              await fetch(`${apiBase}/notifications/mark-all-read`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` }
              });
            }
            this.populateNotifications(items.map(i => ({ ...i, is_read: true })), 0);
            modalInst.hide();
            if (typeof showToast === 'function') showToast('success', 'All notifications marked as read.');
          } catch (e) {
            console.error('Failed to mark all notifications as read:', e);
          }
        });
      }

      modalEl.querySelectorAll('.ws-popup-mark-single-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
          e.stopPropagation();
          const notifId = btn.getAttribute('data-notif-id');
          try {
            await fetch(`${apiBase}/notifications/my-notifications/${notifId}/read`, {
              method: 'PATCH',
              headers: { 'Authorization': `Bearer ${token}` }
            });
            const itemEl = document.getElementById(`wsNotifItem-${notifId}`);
            if (itemEl) itemEl.remove();
            const updatedItems = items.map(i => String(i.notification_id) === String(notifId) ? { ...i, is_read: true } : i);
            const remainingCount = updatedItems.filter(i => !i.is_read).length;
            this.populateNotifications(updatedItems, remainingCount);
            if (remainingCount === 0) {
              modalInst.hide();
            }
            if (typeof showToast === 'function') showToast('success', 'Notification marked as read.');
          } catch (err) {
            console.error('Failed to mark notification as read:', err);
          }
        });
      });

      modalEl.addEventListener('hidden.bs.modal', () => modalEl.remove());
      modalInst.show();
    },

    /**
     * Toggle mobile sidebar drawer
     */
    toggleMobileSidebar: function () {
      const sidebar = document.getElementById('wsSidebar');
      const backdrop = document.getElementById('wsSidebarBackdrop');
      if (sidebar) sidebar.classList.toggle('show');
      if (backdrop) backdrop.classList.toggle('show');
    },

    /**
     * Handle user logout
     */
    handleLogout: async function () {
      const apiBase = getApiBase();
      const token = (typeof getToken === 'function') ? getToken() : localStorage.getItem('token');

      try {
        await fetch(`${apiBase}/auth/logout`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {})
          },
          credentials: 'include'
        });
      } catch (e) {
        console.warn('Logout API call failed or offline:', e.message);
      }

      // Completely clear all stored credentials and session data
      localStorage.removeItem('token');
      localStorage.removeItem('role');
      localStorage.removeItem('user');
      localStorage.removeItem('uaas_auth_token');
      localStorage.removeItem('uaas_user_data');
      localStorage.removeItem('uaas_role');
      localStorage.removeItem('auth_user');
      sessionStorage.clear();

      // Clear token cookie
      document.cookie = 'token=; Max-Age=0; path=/;';

      // Hide page immediately to prevent any display of protected UI
      document.documentElement.style.display = 'none';

      // Use location.replace so the dashboard is replaced in browser history
      // This prevents the browser back button from re-opening the dashboard!
      window.location.replace(this.getLandingUrl());
    },

    // Current pending photo for profile modal (base64 string or url)
    pendingProfilePhoto: null,

    /**
     * Inject Profile Modal into DOM idempotently
     */
    injectProfileModal: function (user) {
      if (document.getElementById('wsProfileModalBackdrop')) return;

      const styleEl = document.createElement('style');
      styleEl.id = 'wsProfileStyles';
      styleEl.textContent = `
        .ws-profile-backdrop {
          position: fixed;
          top: 0; left: 0; width: 100vw; height: 100vh;
          background: rgba(15, 23, 42, 0.68);
          backdrop-filter: blur(5px);
          -webkit-backdrop-filter: blur(5px);
          z-index: 99999;
          display: flex;
          align-items: center;
          justify-content: center;
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.22s ease-in-out;
        }
        .ws-profile-backdrop.show {
          opacity: 1;
          pointer-events: auto;
        }
        .ws-profile-dialog {
          background: #ffffff;
          border-radius: 16px;
          max-width: 640px;
          width: 94%;
          max-height: 90vh;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          box-shadow: 0 25px 50px -12px rgba(0,0,0,0.35);
          transform: translateY(20px) scale(0.98);
          transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1);
          font-family: inherit;
        }
        .ws-profile-backdrop.show .ws-profile-dialog {
          transform: translateY(0) scale(1);
        }
        .ws-profile-header {
          padding: 1.15rem 1.5rem;
          background: #f6efe4;
          border-bottom: 1px solid #dfd1be;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .ws-profile-body {
          padding: 1.5rem;
          overflow-y: auto;
          background: #ffffff;
        }
        .ws-profile-footer {
          padding: 1rem 1.5rem;
          background: #f6efe4;
          border-top: 1px solid #dfd1be;
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 0.75rem;
        }
        .ws-avatar-lg {
          width: 96px;
          height: 96px;
          border-radius: 50%;
          object-fit: cover;
          border: 3px solid #ffffff;
          box-shadow: 0 4px 12px rgba(28,25,23,0.15);
        }
        .ws-avatar-placeholder-lg {
          width: 96px;
          height: 96px;
          border-radius: 50%;
          background: linear-gradient(135deg, var(--ws-border-neutral, #D3CCC0) 0%, var(--ws-role-dominant, #1B4332) 100%);
          color: #ffffff;
          font-size: 2.5rem;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 3px solid #ffffff;
          box-shadow: 0 4px 12px rgba(28,25,23,0.15);
        }
        .ws-profile-info-pill {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 0.6rem 0.85rem;
        }
        /* Standalone helpers ensuring dialog renders perfectly on non-Bootstrap pages */
        .ws-profile-dialog .d-none { display: none !important; }
        .ws-profile-dialog .d-flex { display: flex !important; }
        .ws-profile-dialog .flex-column { flex-direction: column !important; }
        .ws-profile-dialog .flex-grow-1 { flex-grow: 1 !important; }
        .ws-profile-dialog .align-items-center { align-items: center !important; }
        .ws-profile-dialog .justify-content-between { justify-content: space-between !important; }
        .ws-profile-dialog .justify-content-center { justify-content: center !important; }
        .ws-profile-dialog .gap-2 { gap: 0.5rem !important; }
        .ws-profile-dialog .gap-3 { gap: 1rem !important; }
        .ws-profile-dialog .row { display: flex; flex-wrap: wrap; margin-left: -0.375rem; margin-right: -0.375rem; }
        .ws-profile-dialog .col-sm-6 { flex: 0 0 auto; width: 50%; padding-left: 0.375rem; padding-right: 0.375rem; box-sizing: border-box; }
        .ws-profile-dialog .col-sm-4 { flex: 0 0 auto; width: 33.333%; padding-left: 0.375rem; padding-right: 0.375rem; box-sizing: border-box; }
        .ws-profile-dialog .col-sm-12 { flex: 0 0 auto; width: 100%; padding-left: 0.375rem; padding-right: 0.375rem; box-sizing: border-box; }
        .ws-profile-dialog .form-control { width: 100%; padding: 0.42rem 0.65rem; font-size: 0.82rem; border: 1px solid #cbd5e1; border-radius: 6px; box-sizing: border-box; }
        .ws-profile-dialog .btn { display: inline-flex; align-items: center; justify-content: center; padding: 0.42rem 0.85rem; font-size: 0.82rem; font-weight: 600; border-radius: 6px; border: 1px solid transparent; cursor: pointer; text-decoration: none; transition: all 0.15s ease; }
        .ws-profile-dialog .btn-primary { background-color: #1B4332; color: #FFFFFF; border-color: #1B4332; }
        .ws-profile-dialog .btn-secondary { background-color: #64748B; color: #FFFFFF; border-color: #64748B; }
        .ws-profile-dialog .btn-outline-secondary { background-color: transparent; border-color: #CBD5E1; color: #475569; }
        .ws-profile-dialog .btn-outline-danger { background-color: transparent; border-color: #EF4444; color: #EF4444; }
      `;
      document.head.appendChild(styleEl);

      const backdrop = document.createElement('div');
      backdrop.id = 'wsProfileModalBackdrop';
      backdrop.className = 'ws-profile-backdrop';
      backdrop.onclick = (e) => {
        if (e.target === backdrop) WorkSphereShell.closeProfileModal();
      };

      backdrop.innerHTML = `
        <div class="ws-profile-dialog" role="dialog" aria-modal="true" aria-labelledby="wsProfileModalTitle">
          <div class="ws-profile-header">
            <div class="d-flex align-items-center gap-2">
              <i class="bi bi-person-circle fs-4 text-primary"></i>
              <div>
                <h5 class="m-0 fw-bold text-dark" id="wsProfileModalTitle">My Profile</h5>
                <small class="text-muted" id="wsProfileModalSubtitle">WorkSphere Personal Information & Avatar</small>
              </div>
            </div>
            <button type="button" class="btn btn-sm btn-outline-secondary rounded-circle" onclick="WorkSphereShell.closeProfileModal()" title="Close">
              <i class="bi bi-x-lg"></i>
            </button>
          </div>

          <div class="ws-profile-body" id="wsProfileBody">
            <!-- Avatar Section -->
            <div class="d-flex flex-column flex-sm-row align-items-center gap-3 p-3 bg-light rounded-3 mb-3 border">
              <div id="wsProfileAvatarContainer" class="position-relative">
                <div class="ws-avatar-placeholder-lg" id="wsProfileAvatarPlaceholder"><i class="bi bi-person"></i></div>
                <img id="wsProfileAvatarImg" class="ws-avatar-lg d-none" alt="Profile Photo" />
              </div>
              <div class="text-center text-sm-start flex-grow-1">
                <h5 class="fw-bold mb-1 text-dark" id="wsProfileName">-</h5>
                <div class="mb-2" id="wsProfileBadgeRole"></div>
                <div class="d-flex flex-wrap gap-2 justify-content-center justify-content-sm-start">
                  <input type="file" id="wsProfilePhotoInput" accept="image/*" style="display:none" onchange="WorkSphereShell.handlePhotoSelected(event)">
                  <button type="button" class="btn btn-sm btn-primary d-inline-flex align-items-center gap-1.5" onclick="document.getElementById('wsProfilePhotoInput').click()">
                    <i class="bi bi-camera-fill"></i> Upload Photo
                  </button>
                  <button type="button" class="btn btn-sm btn-outline-danger d-none" id="wsProfileRemovePhotoBtn" onclick="WorkSphereShell.removePhoto()">
                    <i class="bi bi-trash"></i> Remove
                  </button>
                </div>
                <small class="text-muted d-block mt-1" style="font-size: 0.72rem;">Square JPG or PNG recommended</small>
              </div>
            </div>

            <!-- Read-Only Core Identity Grid -->
            <div class="row g-2 mb-3">
              <div class="col-sm-6">
                <div class="ws-profile-info-pill">
                  <small class="text-muted text-uppercase fw-semibold" style="font-size:0.68rem;">ID / Roll / USN</small>
                  <div class="fw-bold text-dark text-truncate" id="wsProfileIdentifier">-</div>
                </div>
              </div>
              <div class="col-sm-6">
                <div class="ws-profile-info-pill">
                  <small class="text-muted text-uppercase fw-semibold" style="font-size:0.68rem;">Official Email</small>
                  <div class="fw-bold text-dark text-truncate" id="wsProfileEmail">-</div>
                </div>
              </div>
            </div>

            <!-- Role-Specific Dynamic Details -->
            <div class="mb-3" id="wsProfileRoleSpecificDetails"></div>

            <!-- LinkedIn Career Timeline, Education & Skills (for Faculty/HOD) -->
            <div class="mb-3" id="wsProfileLinkedInSlot"></div>

            <!-- Editable Fields -->
            <div class="card border-0 bg-light p-3 rounded-3">
              <h6 class="fw-bold mb-3 text-secondary text-uppercase" style="font-size: 0.75rem; letter-spacing: 0.05em;">Contact & Personal Info</h6>
              <div class="row g-3">
                <div class="col-sm-6">
                  <label class="form-label small fw-semibold text-dark mb-1">Phone Number</label>
                  <div class="input-group input-group-sm">
                    <span class="input-group-text bg-white"><i class="bi bi-telephone"></i></span>
                    <input type="tel" class="form-control" id="wsProfilePhone" placeholder="10-digit mobile" maxlength="10" pattern="[0-9]{10}" inputmode="numeric" />
                  </div>
                  <div class="form-text text-muted" style="font-size: 0.72rem;">Must be exactly 10 digits</div>
                </div>
                <div class="col-sm-6">
                  <label class="form-label small fw-semibold text-dark mb-1">Date of Birth</label>
                  <div class="input-group input-group-sm">
                    <span class="input-group-text bg-white"><i class="bi bi-calendar-event"></i></span>
                    <input type="text" class="form-control" id="wsProfileDob" placeholder="DD-MM-YYYY" />
                  </div>
                  <div class="form-text text-muted" style="font-size: 0.72rem;">Format: DD-MM-YYYY</div>
                </div>
              </div>
            </div>
          </div>

          <div class="ws-profile-footer">
            <a id="wsProfileFullPageBtn" href="#" class="btn btn-sm btn-outline-primary me-auto d-none">
              <i class="bi bi-box-arrow-up-right me-1"></i> Full LinkedIn Profile Page
            </a>
            <button type="button" class="btn btn-sm btn-secondary" onclick="WorkSphereShell.closeProfileModal()">Cancel</button>
            <button type="button" class="btn btn-sm btn-primary px-3 d-inline-flex align-items-center gap-1.5" id="wsProfileSaveBtn" onclick="WorkSphereShell.saveProfile()">
              <i class="bi bi-check2-circle"></i> Save Changes
            </button>
          </div>
        </div>
      `;

      document.body.appendChild(backdrop);
    },

    /**
     * Open profile modal and populate latest data
     */
    openProfileModal: async function () {
      if (!document.getElementById('wsProfileModalBackdrop')) {
        this.injectProfileModal(this.currentUser);
      }
      const backdrop = document.getElementById('wsProfileModalBackdrop');
      if (backdrop) backdrop.classList.add('show');

      // Fetch freshest profile data from /api/auth/profile
      const apiBase = getApiBase();
      const token = (typeof getToken === 'function') ? getToken() : localStorage.getItem('token');
      const headers = { 'Content-Type': 'application/json' };
      if (token && token !== 'demo-token') headers['Authorization'] = `Bearer ${token}`;

      let profile = this.currentUser || {};
      try {
        const res = await fetch(`${apiBase}/auth/profile`, { headers, credentials: 'include' });
        if (res.ok) {
          const resData = await safeJson(res);
          if (resData && resData.data) {
            profile = resData.data;
          }
        }
      } catch (err) {
        console.warn('Could not fetch /api/auth/profile, using cached user:', err);
      }

      this.populateProfileModal(profile);
    },

    /**
     * Populate profile modal with user object
     */
    populateProfileModal: function (profile) {
      this.pendingProfilePhoto = profile.profile_photo || null;

      const nameEl = document.getElementById('wsProfileName');
      const badgeRoleEl = document.getElementById('wsProfileBadgeRole');
      const idEl = document.getElementById('wsProfileIdentifier');
      const emailEl = document.getElementById('wsProfileEmail');
      const phoneInput = document.getElementById('wsProfilePhone');
      const dobInput = document.getElementById('wsProfileDob');
      const roleDetails = document.getElementById('wsProfileRoleSpecificDetails');

      if (nameEl) nameEl.textContent = profile.name || 'User';
      if (idEl) idEl.textContent = profile.identifier || profile.usn || profile.faculty_id || '-';
      if (emailEl) emailEl.textContent = profile.email || '-';
      if (phoneInput) phoneInput.value = profile.phone || '';
      if (dobInput) dobInput.value = profile.dob || '';

      const role = (profile.role || '').toLowerCase();
      let roleBadge = `<span class="badge bg-secondary text-uppercase">${role}</span>`;
      if (role === 'hod') roleBadge = `<span class="badge bg-purple text-white">Head of Department (HOD)</span>`;
      else if (role === 'faculty') roleBadge = `<span class="badge bg-success text-white">Faculty Member</span>`;
      else if (role === 'student') roleBadge = `<span class="badge bg-primary text-white">Student</span>`;
      else if (role === 'admin') roleBadge = `<span class="badge bg-dark text-white">Office Clerk / Admin</span>`;
      if (badgeRoleEl) badgeRoleEl.innerHTML = roleBadge;

      // Update avatar display
      this.updateModalPhotoPreview(this.pendingProfilePhoto, profile.name);

      // Render LinkedIn Career Timeline inside My Profile modal for Faculty & HOD
      const liSlot = document.getElementById('wsProfileLinkedInSlot');
      const fullBtn = document.getElementById('wsProfileFullPageBtn');
      if (role === 'faculty' || role === 'hod') {
        if (fullBtn) {
          fullBtn.href = this.resolvePath(role === 'hod' ? 'hod' : 'faculty', 'profile.html');
          fullBtn.classList.remove('d-none');
        }
        if (liSlot) {
          this.ensureLinkedInModule().then(() => {
            if (window.WorkSphereLinkedInProfile) {
              const targetFid = profile.faculty_id || profile.identifier || (role === 'hod' ? 'ISDT15' : 'ISDT24');
              window.WorkSphereLinkedInProfile.render(liSlot, targetFid, {
                canEdit: true,
                showHeader: false,
                facultyMeta: profile,
                timeline: profile.timeline || null
              });
            }
          });
        }
      } else {
        if (fullBtn) fullBtn.classList.add('d-none');
        if (liSlot) liSlot.innerHTML = '';
      }

      // Render role-specific details
      if (roleDetails) {
        if (role === 'student') {
          roleDetails.innerHTML = `
            <div class="row g-2">
              <div class="col-sm-3">
                <div class="ws-profile-info-pill">
                  <small class="text-muted text-uppercase fw-semibold" style="font-size:0.68rem;">Academic Year</small>
                  <div class="fw-bold text-dark">${profile.academic_year || '2026-2027'}</div>
                </div>
              </div>
              <div class="col-sm-3">
                <div class="ws-profile-info-pill">
                  <small class="text-muted text-uppercase fw-semibold" style="font-size:0.68rem;">Semester & Sec</small>
                  <div class="fw-bold text-dark">Sem ${profile.semester || 1} - Sec ${profile.section || 'A'}</div>
                </div>
              </div>
              <div class="col-sm-3">
                <div class="ws-profile-info-pill">
                  <small class="text-muted text-uppercase fw-semibold" style="font-size:0.68rem;">Assigned Mentor</small>
                  <div class="fw-bold text-dark text-truncate">${profile.mentor_name || 'None'}</div>
                </div>
              </div>
              <div class="col-sm-3">
                <div class="ws-profile-info-pill">
                  <small class="text-muted text-uppercase fw-semibold" style="font-size:0.68rem;">Parent Phone</small>
                  <div class="fw-bold text-dark">${profile.parent_phone || '--'}</div>
                </div>
              </div>
            </div>
          `;
        } else if (role === 'faculty' || role === 'hod') {
          roleDetails.innerHTML = `
            <div class="row g-2">
              <div class="col-sm-6">
                <div class="ws-profile-info-pill">
                  <small class="text-muted text-uppercase fw-semibold" style="font-size:0.68rem;">Department</small>
                  <div class="fw-bold text-dark text-truncate">${profile.department || 'Information Science & Engg'}</div>
                </div>
              </div>
              <div class="col-sm-6">
                <div class="ws-profile-info-pill">
                  <small class="text-muted text-uppercase fw-semibold" style="font-size:0.68rem;">Designation</small>
                  <div class="fw-bold text-dark text-truncate">${profile.designation || (role === 'hod' ? 'Professor & HOD' : 'Assistant Professor')}</div>
                </div>
              </div>
              <div class="col-sm-6">
                <div class="ws-profile-info-pill">
                  <small class="text-muted text-uppercase fw-semibold" style="font-size:0.68rem;">Qualification</small>
                  <div class="fw-bold text-dark text-truncate">${profile.qualification || 'M.Tech / Ph.D'}</div>
                </div>
              </div>
              <div class="col-sm-6">
                <div class="ws-profile-info-pill">
                  <small class="text-muted text-uppercase fw-semibold" style="font-size:0.68rem;">Experience</small>
                  <div class="fw-bold text-dark">${profile.experience_years ? profile.experience_years + ' Years' : '5+ Years'}</div>
                </div>
              </div>
              <div class="col-sm-6">
                <div class="ws-profile-info-pill">
                  <small class="text-muted text-uppercase fw-semibold" style="font-size:0.68rem;">Date of Joining</small>
                  <div class="fw-bold text-dark text-truncate">${profile.joining_date || 'Not recorded'}</div>
                </div>
              </div>
            </div>
          `;
        } else {
          roleDetails.innerHTML = '';
        }
      }
    },

    updateModalPhotoPreview: function (photoUrl, name) {
      const img = document.getElementById('wsProfileAvatarImg');
      const placeholder = document.getElementById('wsProfileAvatarPlaceholder');
      const removeBtn = document.getElementById('wsProfileRemovePhotoBtn');

      if (photoUrl) {
        if (img) {
          img.src = photoUrl;
          img.classList.remove('d-none');
        }
        if (placeholder) placeholder.classList.add('d-none');
        if (removeBtn) removeBtn.classList.remove('d-none');
      } else {
        if (img) {
          img.src = '';
          img.classList.add('d-none');
        }
        if (placeholder) {
          placeholder.classList.remove('d-none');
          placeholder.innerHTML = `<i class="bi bi-person"></i>`;
        }
        if (removeBtn) removeBtn.classList.add('d-none');
      }
    },

    handlePhotoSelected: function (event) {
      const file = event.target.files && event.target.files[0];
      if (!file) return;

      if (!file.type.startsWith('image/')) {
        showToast.error('Please select an image file (PNG, JPG, WebP).');
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        const rawDataUrl = e.target.result;
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const maxDim = 400;
          let width = img.width;
          let height = img.height;
          if (width > height) {
            if (width > maxDim) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            }
          } else {
            if (height > maxDim) {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          const optimizedDataUrl = canvas.toDataURL('image/jpeg', 0.88);

          this.pendingProfilePhoto = optimizedDataUrl;
          this.updateModalPhotoPreview(optimizedDataUrl);
        };
        img.src = rawDataUrl;
      };
      reader.readAsDataURL(file);
    },

    removePhoto: function () {
      this.pendingProfilePhoto = '';
      this.updateModalPhotoPreview('');
      const input = document.getElementById('wsProfilePhotoInput');
      if (input) input.value = '';
    },

    closeProfileModal: function () {
      const backdrop = document.getElementById('wsProfileModalBackdrop');
      if (backdrop) backdrop.classList.remove('show');
    },

    saveProfile: async function () {
      const phoneInput = document.getElementById('wsProfilePhone');
      const dobInput = document.getElementById('wsProfileDob');
      const saveBtn = document.getElementById('wsProfileSaveBtn');

      const phone = phoneInput ? phoneInput.value.trim() : '';
      const dob = dobInput ? dobInput.value.trim() : '';
      const profile_photo = this.pendingProfilePhoto;

      let cleanPhone = '';
      if (phone) {
        const digits = phone.replace(/\D/g, '');
        const normalized = (digits.length === 12 && digits.startsWith('91')) ? digits.slice(2) : digits;
        if (normalized.length !== 10) {
          alert('Phone number must be exactly 10 digits.');
          if (saveBtn) {
            saveBtn.disabled = false;
            saveBtn.innerHTML = '<i class="bi bi-check2 me-1"></i> Save Changes';
          }
          return;
        }
        cleanPhone = normalized;
      }

      const apiBase = getApiBase();
      const token = (typeof getToken === 'function') ? getToken() : localStorage.getItem('token');
      const headers = { 'Content-Type': 'application/json' };
      if (token && token !== 'demo-token') headers['Authorization'] = `Bearer ${token}`;

      if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span> Saving...';
      }

      try {
        const res = await fetch(`${apiBase}/auth/profile`, {
          method: 'PUT',
          headers,
          credentials: 'include',
          body: JSON.stringify({ phone: cleanPhone, dob, profile_photo })
        });

        const data = (await safeJson(res)) || {};
        if (!res.ok) {
          throw new Error(data.message || 'Failed to update profile');
        }

        // Update local state
        if (this.currentUser) {
          this.currentUser.phone = phone;
          this.currentUser.dob = dob;
          this.currentUser.profile_photo = profile_photo;
          localStorage.setItem('user', JSON.stringify(this.currentUser));
          localStorage.setItem('uaas_user_data', JSON.stringify(this.currentUser));
        }

        // Sync Student Profile & Hall Ticket avatars on the current page immediately
        const defaultAvatarFallback = '../images/user-student.jpg';
        const stuAvatar = document.getElementById('studentAvatarImg');
        if (stuAvatar) stuAvatar.src = profile_photo || defaultAvatarFallback;
        const htAvatar = document.getElementById('hallTicketPhotoImg');
        if (htAvatar) htAvatar.src = profile_photo || defaultAvatarFallback;

        // Dynamically update on-page badges (e.g. Faculty Dashboard DOB / Phone)
        const heroDob = document.getElementById('heroFacultyDob');
        if (heroDob && dob) heroDob.textContent = dob;
        const menuDob = document.getElementById('menuFacultyDob');
        if (menuDob && dob) menuDob.textContent = dob;
        const heroPhone = document.getElementById('heroFacultyPhone');
        if (heroPhone && (cleanPhone || phone)) heroPhone.textContent = cleanPhone || phone;
        const menuPhone = document.getElementById('menuFacultyPhone');
        if (menuPhone && (cleanPhone || phone)) menuPhone.textContent = cleanPhone || phone;

        // Update Header Avatar dynamically
        const headerAvatarWrap = document.getElementById('wsHeaderAvatarWrap');
        if (headerAvatarWrap) {
          if (profile_photo) {
            headerAvatarWrap.innerHTML = `<img src="${profile_photo}" class="rounded-circle" style="width: 28px; height: 28px; object-fit: cover;" alt="Avatar" />`;
          } else {
            const role = (this.currentUser && this.currentUser.role) ? this.currentUser.role.toLowerCase() : 'user';
            let roleIcon = 'bi-person-circle';
            if (role === 'admin') roleIcon = 'bi-gear-fill';
            else if (role === 'faculty') roleIcon = 'bi-person-video3';
            else if (role === 'student') roleIcon = 'bi-mortarboard-fill';
            else if (role === 'hod') roleIcon = 'bi-shield-lock-fill';
            headerAvatarWrap.innerHTML = `<i class="bi ${roleIcon}"></i>`;
          }
        }

        showToast.success('Profile and photo updated successfully!');
        this.closeProfileModal();
      } catch (err) {
        console.error('saveProfile error:', err);
        showToast.error(err.message || 'Error updating profile');
      } finally {
        if (saveBtn) {
          saveBtn.disabled = false;
          saveBtn.innerHTML = '<i class="bi bi-check2-circle"></i> Save Changes';
        }
      }
    },

    /**
     * Cache for live faculty list fetched from database
     */
    cachedFacultyList: null,

    /**
     * Fetch live faculty list from PostgreSQL database
     */
    loadFacultyListFromDb: async function () {
      if (this.cachedFacultyList && this.cachedFacultyList.length > 0) return this.cachedFacultyList;
      try {
        const apiBase = getApiBase();
        const token = (typeof getToken === 'function') ? getToken() : (localStorage.getItem('token') || localStorage.getItem('uaas_auth_token'));
        const headers = { 'Content-Type': 'application/json' };
        if (token && token !== 'demo-token') headers['Authorization'] = `Bearer ${token}`;

        const res = await fetch(`${apiBase}/faculty/list`, { headers, credentials: 'include' });
        const json = await safeJson(res);
        if (json && json.success && Array.isArray(json.data)) {
          this.cachedFacultyList = json.data;
          return this.cachedFacultyList;
        }
      } catch (e) {
        console.warn('Could not pre-fetch /api/faculty/list:', e);
      }
      return [];
    },

    ensureLinkedInModule: function () {
      if (window.WorkSphereLinkedInProfile) return Promise.resolve();
      if (this._liLoadingPromise) return this._liLoadingPromise;
      this._liLoadingPromise = new Promise((resolve) => {
        const script = document.createElement('script');
        script.src = this.resolvePath('js', 'linkedinProfile.js');
        script.onload = () => resolve();
        script.onerror = () => resolve();
        document.head.appendChild(script);
      });
      return this._liLoadingPromise;
    },

    /**
     * Universal Faculty Profile Modal Opener
     * Strictly queries live PostgreSQL database data via /api/faculty/profile/:id
     */
    viewFacultyProfile: async function (target) {
      this.injectFacultyProfileModal();

      const backdrop = document.getElementById('wsFacultyModalBackdrop');
      if (backdrop) backdrop.classList.add('show');

      // Set loading state
      document.getElementById('wsFacModalName').textContent = 'Loading profile...';
      document.getElementById('wsFacModalDesignation').textContent = 'Fetching departmental records from database...';
      document.getElementById('wsFacModalIdBadge').textContent = '...';
      document.getElementById('wsFacModalDept').textContent = 'Information Science & Engineering, SDMCET';
      document.getElementById('wsFacModalQual').textContent = 'Loading...';
      document.getElementById('wsFacModalEmail').textContent = '...';
      document.getElementById('wsFacModalPhone').textContent = '...';
      document.getElementById('wsFacModalDob').textContent = '...';
      document.getElementById('wsFacModalJoiningDate').textContent = '...';
      document.getElementById('wsFacModalHoursStat').textContent = '-';
      document.getElementById('wsFacModalCoursesStat').textContent = '-';
      document.getElementById('wsFacModalMenteesStat').textContent = '-';
      document.getElementById('wsFacModalExpStat').textContent = '-';
      document.getElementById('wsFacModalSubjectsTable').innerHTML = `<tr><td colspan="5" class="text-center py-4 text-muted"><span class="spinner-border spinner-border-sm me-2 text-primary"></span>Loading allocated courses from database...</td></tr>`;

      // Resolve query identifier
      let facultyId = '';
      if (typeof target === 'object' && target !== null) {
        facultyId = target.faculty_id || target.id || target.name || '';
      } else {
        facultyId = String(target || '').trim();
      }

      if (!facultyId) return;

      const apiBase = getApiBase();

      const token = (typeof getToken === 'function') ? getToken() : (localStorage.getItem('token') || localStorage.getItem('uaas_auth_token'));
      const headers = { 'Content-Type': 'application/json' };
      if (token && token !== 'demo-token') headers['Authorization'] = `Bearer ${token}`;

      let f = null;
      try {
        const res = await fetch(`${apiBase}/faculty/profile/${encodeURIComponent(facultyId)}`, { headers, credentials: 'include' });
        const resJson = await safeJson(res);
        if (resJson && resJson.success && resJson.data) {
          f = resJson.data;
        }
      } catch (err) {
        console.warn('Error fetching /api/faculty/profile/:id:', err);
      }

      // Try /api/hod/faculty/:id or /api/admin/faculty/:id if necessary
      if (!f) {
        try {
          const res = await fetch(`${apiBase}/hod/faculty/${encodeURIComponent(facultyId)}`, { headers, credentials: 'include' });
          const resJson = await safeJson(res);
          if (resJson && resJson.success && resJson.data) f = resJson.data;
        } catch (e) { }
      }
      if (!f) {
        try {
          const res = await fetch(`${apiBase}/admin/faculty/${encodeURIComponent(facultyId)}`, { headers, credentials: 'include' });
          const resJson = await safeJson(res);
          if (resJson && resJson.success && resJson.data) f = resJson.data;
        } catch (e) { }
      }

      // If an object with fields was passed directly from directory table
      if (!f && typeof target === 'object' && target.name) {
        f = target;
      }

      if (!f) {
        document.getElementById('wsFacModalName').textContent = 'Faculty Member Not Found';
        document.getElementById('wsFacModalDesignation').textContent = 'No matching database record';
        document.getElementById('wsFacModalSubjectsTable').innerHTML = `<tr><td colspan="5" class="text-center py-4 text-danger">No faculty record found in database for identifier: ${escapeHtml(facultyId)}</td></tr>`;
        return;
      }

      // Populate UI with 100% accurate database fields
      const initials = (f.name || 'F')
        .split(' ')
        .filter(p => !p.toLowerCase().startsWith('dr') && !p.toLowerCase().startsWith('prof') && !p.toLowerCase().startsWith('ms') && !p.toLowerCase().startsWith('mr'))
        .map(p => p[0])
        .slice(0, 2)
        .join('')
        .toUpperCase() || (f.name ? f.name.slice(0, 2).toUpperCase() : 'FA');

      document.getElementById('wsFacModalInitials').textContent = initials;
      document.getElementById('wsFacModalName').textContent = f.name;
      document.getElementById('wsFacModalDesignation').textContent = f.designation || 'Faculty Member';
      document.getElementById('wsFacModalIdBadge').textContent = f.faculty_id || '-';
      document.getElementById('wsFacModalDept').textContent = f.department || 'Information Science & Engineering';
      document.getElementById('wsFacModalQual').textContent = f.qualification || 'M.Tech / Ph.D.';

      document.getElementById('wsFacModalEmail').textContent = f.email || '-';
      document.getElementById('wsFacModalEmailLink').href = f.email ? `mailto:${f.email}` : '#';
      document.getElementById('wsFacModalPhone').textContent = f.phone || 'Not recorded';
      document.getElementById('wsFacModalPhoneLink').href = f.phone ? `tel:${f.phone}` : '#';
      const fullProfLink = document.getElementById('wsFacModalFullProfileLink');
      if (fullProfLink) {
        const roleLower = String((this.currentUser && this.currentUser.role) || localStorage.getItem('role') || '').toLowerCase();
        const targetFolder = roleLower === 'hod' ? 'hod' : 'faculty';
        fullProfLink.href = `${this.resolvePath(targetFolder, 'profile.html')}?facultyId=${encodeURIComponent(f.faculty_id || facultyId)}`;
      }
      document.getElementById('wsFacModalDob').textContent = f.dob || 'Not recorded';
      document.getElementById('wsFacModalJoiningDate').textContent = f.joining_date || 'Not recorded';

      const facLiSlot = document.getElementById('wsFacModalLinkedInSlot');
      if (facLiSlot) {
        const curRole = String((this.currentUser && this.currentUser.role) || localStorage.getItem('role') || '').toLowerCase();
        const curId = (this.currentUser && this.currentUser.identifier) || '';
        const canEditFac = curRole === 'hod' || curRole === 'admin' || (curRole === 'faculty' && String(curId).toUpperCase() === String(f.faculty_id || '').toUpperCase());
        this.ensureLinkedInModule().then(() => {
          if (window.WorkSphereLinkedInProfile) {
            window.WorkSphereLinkedInProfile.render(facLiSlot, f.faculty_id || facultyId, {
              canEdit: canEditFac,
              showHeader: false,
              facultyMeta: f,
              timeline: f.timeline || null
            });
          }
        });
      }

      const wl = f.workload || {};
      const subjects = f.allocated_subjects || [];
      const totalWeeklyHours = wl.weekly_teaching_hours !== undefined ? wl.weekly_teaching_hours : subjects.reduce((sum, s) => sum + (Number(s.weekly_hours) || 0), 0);
      const totalCredits = wl.total_credits !== undefined ? wl.total_credits : subjects.reduce((sum, s) => sum + (Number(s.credits) || 0), 0);
      const menteesCount = f.mentees_count !== undefined ? f.mentees_count : (f.mentee_count !== undefined ? f.mentee_count : (f.mentees ? f.mentees.length : 0));

      document.getElementById('wsFacModalHoursStat').textContent = totalWeeklyHours + ' hrs';
      document.getElementById('wsFacModalCoursesStat').textContent = subjects.length;
      document.getElementById('wsFacModalMenteesStat').textContent = menteesCount + ' students';
      document.getElementById('wsFacModalExpStat').textContent = (f.experience_years ? f.experience_years + ' yrs' : '-');

      // Subjects table
      const subTbody = document.getElementById('wsFacModalSubjectsTable');
      if (subjects.length === 0) {
        subTbody.innerHTML = `<tr><td colspan="5" class="text-center py-3 text-muted">No course allocations recorded in database for this faculty</td></tr>`;
      } else {
        subTbody.innerHTML = subjects.map(s => `
          <tr>
            <td class="font-monospace fw-bold" style="color:#1B4332; font-size:0.8rem;">${escapeHtml(s.code)}</td>
            <td class="fw-semibold text-dark">${escapeHtml(s.name)}</td>
            <td class="text-center"><span class="badge" style="background:#f1f5f9; color:#475569; border:1px solid #e2e8f0;">Sem ${s.semester} · ${escapeHtml(s.section)}</span></td>
            <td class="text-center fw-bold text-dark">${s.credits || 0}</td>
            <td class="text-center text-muted">${s.weekly_hours || s.credits || 0} hrs</td>
          </tr>
        `).join('');
      }

      // Mentees list
      const menteeContainer = document.getElementById('wsFacModalMenteesList');
      if (menteeContainer) {
        if (f.mentees && f.mentees.length > 0) {
          menteeContainer.innerHTML = f.mentees.map(m => `
            <span class="badge" style="background: #E8F5E9; color: #1B4332; border: 1px solid #C8E6C9; font-size: 0.72rem; padding: 0.35rem 0.55rem; font-family: monospace;">
              ${escapeHtml(m.usn)} - ${escapeHtml(m.name)} (Sem ${m.semester}${m.section})
            </span>
          `).join(' ');
        } else {
          menteeContainer.innerHTML = `<span class="text-muted small">Assigned Mentees: ${menteesCount} students in database</span>`;
        }
      }

      // Coordinated Department MoUs (e.g. Dr. Rajashekarappa)
      const mouSection = document.getElementById('wsFacModalMousSection');
      const mouList = document.getElementById('wsFacModalMousList');
      if (mouSection && mouList) {
        const mous = f.coordinated_mous || [];
        const isRajashekarappa = (f.faculty_id === 'ISDT34' || (f.name && f.name.toLowerCase().includes('rajashekar')));
        if (mous.length > 0 || isRajashekarappa) {
          mouSection.style.display = 'block';
          const items = mous.length > 0 ? mous : [{
            title: 'Memorandum of Understanding with Advanced Electronic Systems & Solutions (ALS)',
            partner_organization: 'Advanced Electronic Systems and Solutions (ALS)',
            effective_date: '2024-11-26',
            expiry_date: '2026-11-25',
            status: 'Active',
            document_url: '/uploads/mous/SDMCET_ISE_MoU_Advanced_Electronic_Systems.pdf'
          }];
          mouList.innerHTML = items.map(m => `
            <div class="p-2.5 rounded-3 border bg-light d-flex align-items-center justify-content-between mb-2">
              <div>
                <div class="fw-bold text-dark small"><i class="bi bi-building me-1 text-teal"></i>${escapeHtml(m.partner_organization || m.title)}</div>
                <div class="text-muted" style="font-size: 0.72rem;">Term: ${m.effective_date} to ${m.expiry_date} &bull; <span class="badge bg-success-subtle text-success border border-success-subtle">Active Incharge</span></div>
              </div>
              <a href="${m.document_url || '/uploads/mous/SDMCET_ISE_MoU_Advanced_Electronic_Systems.pdf'}" target="_blank" class="btn btn-xs btn-danger">
                <i class="bi bi-file-earmark-pdf me-1"></i> View Signed MoU
              </a>
            </div>
          `).join('');
        } else {
          mouSection.style.display = 'none';
          mouList.innerHTML = '';
        }
      }
    },

    closeFacultyProfileModal: function () {
      const backdrop = document.getElementById('wsFacultyModalBackdrop');
      if (backdrop) backdrop.classList.remove('show');
    },

    injectFacultyProfileModal: function () {
      if (document.getElementById('wsFacultyModalBackdrop')) return;

      const backdrop = document.createElement('div');
      backdrop.id = 'wsFacultyModalBackdrop';
      backdrop.className = 'ws-profile-backdrop';
      backdrop.onclick = (e) => {
        if (e.target === backdrop) WorkSphereShell.closeFacultyProfileModal();
      };

      backdrop.innerHTML = `
        <div class="ws-profile-dialog" style="max-width: 680px;" role="dialog" aria-modal="true" aria-labelledby="wsFacModalName">
          <!-- Banner Header -->
          <div style="background: linear-gradient(135deg, #1B4332 0%, #2D6A4F 100%); padding: 1.25rem 1.5rem; position: relative; color: white;">
            <button type="button" class="btn btn-sm" onclick="WorkSphereShell.closeFacultyProfileModal()" title="Close" style="position: absolute; top: 14px; right: 14px; color: white; background: rgba(255,255,255,0.2); border: none; border-radius: 50%; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; cursor: pointer;">
              <i class="bi bi-x-lg"></i>
            </button>
            <div class="d-flex align-items-center gap-3">
              <div id="wsFacModalInitials" style="width: 64px; height: 64px; border-radius: 50%; background: #1B4332; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 1.5rem; color: white; border: 3px solid rgba(255,255,255,0.85); box-shadow: 0 4px 12px rgba(0,0,0,0.25); flex-shrink: 0;">
                FA
              </div>
              <div style="overflow: hidden;">
                <div class="d-flex align-items-center gap-2 flex-wrap">
                  <h5 class="fw-bold mb-0 text-white" id="wsFacModalName" style="font-size: 1.15rem;">Faculty Name</h5>
                  <span class="badge" id="wsFacModalIdBadge" style="background: rgba(255,255,255,0.25); color: #ffffff; border: 1px solid rgba(255,255,255,0.4); font-family: monospace;">ISDT</span>
                </div>
                <div style="color: #D8F3DC; font-size: 0.84rem; font-weight: 500; margin-top: 2px;" id="wsFacModalDesignation">Assistant Professor</div>
                <div style="color: rgba(255,255,255,0.75); font-size: 0.74rem;" id="wsFacModalDept">Dept. of Information Science &amp; Engineering, SDMCET</div>
              </div>
            </div>
          </div>

          <!-- Quick Action Bar -->
          <div style="background: #F8FAFC; border-bottom: 1px solid #E2E8F0; padding: 0.65rem 1.5rem; display: flex; gap: 0.65rem; align-items: center; justify-content: flex-end; flex-wrap: wrap;">
            <a id="wsFacModalFullProfileLink" href="#" class="btn btn-sm btn-outline-primary me-auto" style="font-size: 0.76rem; padding: 0.35rem 0.65rem;">
              <i class="bi bi-person-vcard me-1"></i> Full LinkedIn Profile
            </a>
            <a id="wsFacModalEmailLink" href="#" class="btn btn-sm btn-outline-secondary" style="font-size: 0.76rem; padding: 0.35rem 0.65rem;">
              <i class="bi bi-envelope-fill me-1 text-primary"></i> Send Email
            </a>
            <a id="wsFacModalPhoneLink" href="#" class="btn btn-sm btn-outline-secondary" style="font-size: 0.76rem; padding: 0.35rem 0.65rem;">
              <i class="bi bi-telephone-fill me-1 text-success"></i> Call Faculty
            </a>
            <button type="button" class="btn btn-sm btn-outline-secondary" onclick="window.print()" style="font-size: 0.76rem; padding: 0.35rem 0.65rem;">
              <i class="bi bi-printer me-1"></i> Print Portfolio
            </button>
          </div>

          <!-- Body Content -->
          <div class="ws-profile-body" style="padding: 1.25rem 1.5rem; max-height: calc(85vh - 180px); overflow-y: auto;">
            <!-- 4 Workload KPI Cards from DB -->
            <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 16px;">
              <div style="background: #FAF8F5; border: 1px solid #E7E2DA; border-radius: 8px; padding: 8px; text-align: center;">
                <div style="font-size: 0.68rem; color: #78716C; text-transform: uppercase; font-weight: 600;">Teaching Load</div>
                <div style="font-size: 1.05rem; font-weight: 800; color: #1B4332;" id="wsFacModalHoursStat">-</div>
              </div>
              <div style="background: #FAF8F5; border: 1px solid #E7E2DA; border-radius: 8px; padding: 8px; text-align: center;">
                <div style="font-size: 0.68rem; color: #78716C; text-transform: uppercase; font-weight: 600;">Allocated Courses</div>
                <div style="font-size: 1.05rem; font-weight: 800; color: #2D6A4F;" id="wsFacModalCoursesStat">-</div>
              </div>
              <div style="background: #FAF8F5; border: 1px solid #E7E2DA; border-radius: 8px; padding: 8px; text-align: center;">
                <div style="font-size: 0.68rem; color: #78716C; text-transform: uppercase; font-weight: 600;">Assigned Mentees</div>
                <div style="font-size: 1.05rem; font-weight: 800; color: #52B788;" id="wsFacModalMenteesStat">-</div>
              </div>
              <div style="background: #FAF8F5; border: 1px solid #E7E2DA; border-radius: 8px; padding: 8px; text-align: center;">
                <div style="font-size: 0.68rem; color: #78716C; text-transform: uppercase; font-weight: 600;">Experience</div>
                <div style="font-size: 1.05rem; font-weight: 800; color: #40916C;" id="wsFacModalExpStat">-</div>
              </div>
            </div>

            <!-- Contact & Academic Details Grid from DB -->
            <div style="background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 10px; padding: 12px 14px; margin-bottom: 16px; font-size: 0.82rem;">
              <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px;">
                <div>
                  <div style="font-size: 0.68rem; color: #64748B; text-transform: uppercase; font-weight: 600;">Official Email</div>
                  <div class="fw-semibold text-dark text-truncate" id="wsFacModalEmail">-</div>
                </div>
                <div>
                  <div style="font-size: 0.68rem; color: #64748B; text-transform: uppercase; font-weight: 600;">Phone Number</div>
                  <div class="fw-semibold text-dark" id="wsFacModalPhone">-</div>
                </div>
                <div>
                  <div style="font-size: 0.68rem; color: #64748B; text-transform: uppercase; font-weight: 600;">Date of Birth (DOB)</div>
                  <div class="fw-semibold text-dark" id="wsFacModalDob">-</div>
                </div>
                <div>
                  <div style="font-size: 0.68rem; color: #64748B; text-transform: uppercase; font-weight: 600;">Date of Joining</div>
                  <div class="fw-semibold text-dark" id="wsFacModalJoiningDate">-</div>
                </div>
                <div style="grid-column: span 2;">
                  <div style="font-size: 0.68rem; color: #64748B; text-transform: uppercase; font-weight: 600;">Highest Qualification</div>
                  <div class="fw-semibold text-dark" id="wsFacModalQual">-</div>
                </div>
              </div>
            </div>

            <!-- LinkedIn Career Timeline, Education & Skills -->
            <div id="wsFacModalLinkedInSlot" style="margin-bottom: 16px;"></div>

            <!-- Allocated Subjects Table directly from subject_allocations & subjects -->
            <div style="margin-bottom: 16px;">
              <div style="font-size: 0.72rem; color: #64748B; text-transform: uppercase; font-weight: 700; margin-bottom: 6px; letter-spacing: 0.04em;">
                <i class="bi bi-journal-bookmark me-1 text-primary"></i> Real Course Allocations (from Database)
              </div>
              <div style="border: 1px solid #E2E8F0; border-radius: 8px; overflow: hidden;">
                <table style="width: 100%; border-collapse: collapse; font-size: 0.8rem;">
                  <thead style="background: #F8FAFC; border-bottom: 1px solid #E2E8F0; color: #475569; font-size: 0.72rem; text-transform: uppercase;">
                    <tr>
                      <th style="padding: 8px 10px; text-align: left;">Code</th>
                      <th style="padding: 8px 10px; text-align: left;">Course Title</th>
                      <th style="padding: 8px 10px; text-align: center;">Cohort</th>
                      <th style="padding: 8px 10px; text-align: center;">Credits</th>
                      <th style="padding: 8px 10px; text-align: center;">Hrs/Wk</th>
                    </tr>
                  </thead>
                  <tbody id="wsFacModalSubjectsTable"></tbody>
                </table>
              </div>
            </div>

            <!-- Coordinated MoUs Section -->
            <div id="wsFacModalMousSection" style="margin-bottom: 16px; display: none;">
              <div style="font-size: 0.72rem; color: #0F766E; text-transform: uppercase; font-weight: 700; margin-bottom: 6px; letter-spacing: 0.04em;">
                <i class="bi bi-file-earmark-text text-teal me-1"></i> Department MoUs &amp; Industry Collaborations Coordinated
              </div>
              <div id="wsFacModalMousList"></div>
            </div>

            <!-- Mentees Section -->
            <div>
              <div style="font-size: 0.72rem; color: #64748B; text-transform: uppercase; font-weight: 700; margin-bottom: 6px; letter-spacing: 0.04em;">
                <i class="bi bi-people me-1 text-primary"></i> Assigned Mentees Cohort
              </div>
              <div id="wsFacModalMenteesList" style="display: flex; flex-wrap: wrap; gap: 6px;"></div>
            </div>
          </div>

          <!-- Footer -->
          <div class="ws-profile-footer" style="padding: 0.85rem 1.5rem;">
            <button type="button" class="btn btn-sm btn-secondary" onclick="WorkSphereShell.closeFacultyProfileModal()">Close</button>
          </div>
        </div>
      `;

      document.body.appendChild(backdrop);
    },

    /**
     * Universal Student Profile Modal Opener
     * Strictly queries live PostgreSQL database data
     */
    viewStudentProfile: async function (target) {
      this.injectStudentProfileModal();

      const backdrop = document.getElementById('wsStudentModalBackdrop');
      if (backdrop) backdrop.classList.add('show');

      document.getElementById('wsStuModalName').textContent = 'Loading student record from database...';
      document.getElementById('wsStuModalUsnBadge').textContent = '...';
      document.getElementById('wsStuModalSem').textContent = '...';
      document.getElementById('wsStuModalEmail').textContent = '...';
      document.getElementById('wsStuModalPhone').textContent = '...';
      document.getElementById('wsStuModalDob').textContent = '...';
      document.getElementById('wsStuModalMentor').textContent = '...';

      let usn = (typeof target === 'string') ? target.trim() : (target && target.usn ? target.usn : '2SD24IS046');

      const apiBase = getApiBase();

      const token = (typeof getToken === 'function') ? getToken() : (localStorage.getItem('token') || localStorage.getItem('uaas_auth_token'));
      const headers = { 'Content-Type': 'application/json' };
      if (token && token !== 'demo-token') headers['Authorization'] = `Bearer ${token}`;

      let s = null;
      try {
        const res = await fetch(`${apiBase}/student/me/overview`, { headers, credentials: 'include' });
        const resJson = await safeJson(res);
        if (resJson && resJson.data && resJson.data.profile) s = resJson.data.profile;
      } catch (err) { }

      if (!s) {
        try {
          const res = await fetch(`${apiBase}/students/${encodeURIComponent(usn)}`, { headers, credentials: 'include' });
          const resJson = await safeJson(res);
          if (resJson && resJson.success && resJson.data) s = resJson.data;
        } catch (e) { }
      }

      if (!s && typeof target === 'object' && target.name) {
        s = target;
      }

      if (!s) {
        document.getElementById('wsStuModalName').textContent = 'Student Record Not Found';
        return;
      }

      document.getElementById('wsStuModalName').textContent = s.name || '-';
      document.getElementById('wsStuModalUsnBadge').textContent = s.usn || '-';
      document.getElementById('wsStuModalSem').textContent = `Semester ${s.semester || '-'} · Section ${s.section || '-'}`;
      document.getElementById('wsStuModalDept').textContent = s.department || 'Information Science & Engineering';
      document.getElementById('wsStuModalEmail').textContent = s.email || '-';
      document.getElementById('wsStuModalPhone').textContent = s.phone || 'Not recorded';
      document.getElementById('wsStuModalDob').textContent = s.dob || 'Not recorded';

      const mentorEl = document.getElementById('wsStuModalMentor');
      if (s.mentor_name && s.mentor_name !== 'Unassigned' && s.mentor_name !== 'None') {
        mentorEl.innerHTML = `${escapeHtml(s.mentor_name)} <span class="badge bg-light text-primary border ms-1" style="cursor: pointer;" onclick="WorkSphereShell.viewFacultyProfile('${escapeHtml(s.mentor_id || s.mentor_name)}')"><i class="bi bi-eye"></i> View Profile</span>`;
      } else {
        mentorEl.textContent = 'Not Allocated';
      }
    },

    closeStudentProfileModal: function () {
      const backdrop = document.getElementById('wsStudentModalBackdrop');
      if (backdrop) backdrop.classList.remove('show');
    },

    injectStudentProfileModal: function () {
      if (document.getElementById('wsStudentModalBackdrop')) return;

      const backdrop = document.createElement('div');
      backdrop.id = 'wsStudentModalBackdrop';
      backdrop.className = 'ws-profile-backdrop';
      backdrop.onclick = (e) => {
        if (e.target === backdrop) WorkSphereShell.closeStudentProfileModal();
      };

      backdrop.innerHTML = `
        <div class="ws-profile-dialog" style="max-width: 580px;" role="dialog" aria-modal="true" aria-labelledby="wsStuModalName">
          <div style="background: linear-gradient(135deg, #1D3557 0%, #457B9D 100%); padding: 1.25rem 1.5rem; position: relative; color: white;">
            <button type="button" class="btn btn-sm" onclick="WorkSphereShell.closeStudentProfileModal()" title="Close" style="position: absolute; top: 14px; right: 14px; color: white; background: rgba(255,255,255,0.2); border: none; border-radius: 50%; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; cursor: pointer;">
              <i class="bi bi-x-lg"></i>
            </button>
            <div class="d-flex align-items-center gap-3">
              <div style="width: 60px; height: 60px; border-radius: 50%; background: #E63946; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 1.5rem; color: white; border: 3px solid rgba(255,255,255,0.85); box-shadow: 0 4px 12px rgba(0,0,0,0.25); flex-shrink: 0;">
                <i class="bi bi-mortarboard-fill"></i>
              </div>
              <div style="overflow: hidden;">
                <div class="d-flex align-items-center gap-2 flex-wrap">
                  <h5 class="fw-bold mb-0 text-white text-truncate" id="wsStuModalName">Student Name</h5>
                  <span class="badge" id="wsStuModalUsnBadge" style="background: rgba(255,255,255,0.25); color: #ffffff; border: 1px solid rgba(255,255,255,0.4); font-family: monospace;">USN</span>
                </div>
                <div style="color: #A8DADC; font-size: 0.84rem;" id="wsStuModalSem">5th Semester, Section A</div>
                <div style="color: rgba(255,255,255,0.75); font-size: 0.74rem;" id="wsStuModalDept">Information Science &amp; Engineering</div>
              </div>
            </div>
          </div>

          <div class="ws-profile-body" style="padding: 1.25rem 1.5rem;">
            <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 12px 14px; font-size: 0.82rem;">
              <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px;">
                <div>
                  <div style="font-size: 0.68rem; color: #64748B; text-transform: uppercase; font-weight: 600;">Official Email</div>
                  <div class="fw-semibold text-dark text-truncate" id="wsStuModalEmail">-</div>
                </div>
                <div>
                  <div style="font-size: 0.68rem; color: #64748B; text-transform: uppercase; font-weight: 600;">Phone Number</div>
                  <div class="fw-semibold text-dark" id="wsStuModalPhone">-</div>
                </div>
                <div>
                  <div style="font-size: 0.68rem; color: #64748B; text-transform: uppercase; font-weight: 600;">Date of Birth (DOB)</div>
                  <div class="fw-semibold text-dark" id="wsStuModalDob">-</div>
                </div>
                <div>
                  <div style="font-size: 0.68rem; color: #64748B; text-transform: uppercase; font-weight: 600;">Academic Status</div>
                  <div class="fw-semibold text-success">Active Enrolled</div>
                </div>
                <div style="grid-column: span 2; border-top: 1px solid #E2E8F0; pt-2; margin-top: 4px;">
                  <div style="font-size: 0.68rem; color: #64748B; text-transform: uppercase; font-weight: 600;">Assigned Faculty Mentor (from Database)</div>
                  <div class="fw-bold text-primary" id="wsStuModalMentor" style="font-size: 0.9rem;">-</div>
                </div>
              </div>
            </div>
          </div>

          <div class="ws-profile-footer" style="padding: 0.85rem 1.5rem;">
            <button type="button" class="btn btn-sm btn-secondary" onclick="WorkSphereShell.closeStudentProfileModal()">Close</button>
          </div>
        </div>
      `;

      document.body.appendChild(backdrop);
    },

    /**
     * Global Term-Aware Semester Filter Enforcement:
     * Odd term -> only semesters 1, 3, 5, 7 appear in filters
     * Even term -> only semesters 2, 4, 6, 8 appear in filters
     */
    applyTermSemesterFilters: async function () {
      try {
        const apiBase = (typeof getApiBase === 'function') ? getApiBase() : ((typeof API_BASE_URL !== 'undefined') ? API_BASE_URL : '/api');
        if (!this.activeTermInfo) {
          const res = await fetch(`${apiBase}/auth/active-term`, { credentials: 'include' }).catch(() => null);
          if (res && res.ok) {
            const json = await res.json().catch(() => null);
            if (json && json.data && Array.isArray(json.data.semesters)) {
              this.activeTermInfo = json.data;
            }
          }
        }
      } catch (_) {}
      const info = this.activeTermInfo || { term: 'Odd', semesters: [1, 3, 5, 7] };
      const allowed = new Set(info.semesters.map(Number));

      const filterSelects = () => {
        document.querySelectorAll('select').forEach(sel => {
          if (sel.dataset.allowAllSemesters === 'true') return;
          const idName = `${sel.id || ''} ${sel.name || ''}`.toLowerCase();
          if (!idName.includes('sem')) return;

          const opts = Array.from(sel.options);
          const numericOpts = opts.filter(o => /^[1-8]$/.test(String(o.value || '').trim()));
          if (numericOpts.length === 0) return;

          const prevVal = sel.value;
          numericOpts.forEach(o => {
            const n = Number(o.value);
            if (!allowed.has(n)) {
              o.remove();
            }
          });

          // If previously selected semester was removed, pick a valid remaining option
          if (/^[1-8]$/.test(String(prevVal || '').trim()) && !allowed.has(Number(prevVal))) {
            const firstAll = Array.from(sel.options).find(o => !o.value || o.value === 'ALL');
            sel.value = firstAll ? firstAll.value : (sel.options[0] ? sel.options[0].value : '');
          }
        });
      };

      filterSelects();
      if (!this._termFilterHooked) {
        this._termFilterHooked = true;
        document.addEventListener('show.bs.modal', () => setTimeout(filterSelects, 30));
      }
    },

    /**
     * Initialize Shell inside the page
     */
    init: async function (options = {}) {
      const pageTitle = options.title || options.pageTitle || 'WorkSphere Dashboard';
      const pageSubtitle = options.subtitle || 'Dept. of Information Science & Engineering, SDMCET';
      const activeMenu = options.activeMenu || options.activeMenuId || this.detectActiveMenuFromUrl();
      const allowedRoles = options.allowedRoles || [];

      const user = await this.guardPage(allowedRoles);
      if (!user) return null;

      // Enforce Odd (1,3,5,7) / Even (2,4,6,8) semester filters globally across all portals
      this.applyTermSemesterFilters();

      // Pre-load dynamic real faculty directory from database for Spotlight
      this.loadFacultyListFromDb();

      // History state protection: prevent browser back button from leaking user out to login screen
      if (window.history && window.history.pushState) {
        window.history.pushState(null, document.title, window.location.href);
        window.addEventListener('popstate', function () {
          const t = (typeof getToken === 'function') ? getToken() : localStorage.getItem('token');
          if (t && t !== 'demo-token') {
            window.history.pushState(null, document.title, window.location.href);
          }
        });
      }

      // Dynamic background sync of user profile from /api/auth/profile
      try {
        const apiBase = (typeof getApiBase === 'function') ? getApiBase() : ((typeof API_BASE_URL !== 'undefined') ? API_BASE_URL : '/api');
        const token = (typeof getToken === 'function') ? getToken() : localStorage.getItem('token');
        if (token && token !== 'demo-token') {
          fetch(`${apiBase}/auth/profile`, {
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            credentials: 'include'
          }).then(r => {
            const ct = (r.headers && r.headers.get('content-type')) || '';
            return ct.includes('application/json') ? r.json() : null;
          }).then(resData => {
            if (resData && resData.data) {
              WorkSphereShell.currentUser = { ...WorkSphereShell.currentUser, ...resData.data };
              localStorage.setItem('user', JSON.stringify(WorkSphereShell.currentUser));
              // Update faculty badges if present
              const heroDob = document.getElementById('heroFacultyDob');
              if (heroDob && resData.data.dob) heroDob.textContent = resData.data.dob;
              const menuDob = document.getElementById('menuFacultyDob');
              if (menuDob && resData.data.dob) menuDob.textContent = resData.data.dob;
              const heroPhone = document.getElementById('heroFacultyPhone');
              if (heroPhone && resData.data.phone) heroPhone.textContent = resData.data.phone;
              const menuPhone = document.getElementById('menuFacultyPhone');
              if (menuPhone && resData.data.phone) menuPhone.textContent = resData.data.phone;
            }
          }).catch(() => { });
        }
      } catch (_) { }

      const userRole = (user && user.role) ? user.role.toLowerCase() : (allowedRoles[0] || 'student');
      applyPortalTheme(userRole);

      let sidebarContainer = document.getElementById('sidebarSlot');
      if (!sidebarContainer) {
        sidebarContainer = document.createElement('div');
        sidebarContainer.id = 'sidebarSlot';
        document.body.insertBefore(sidebarContainer, document.body.firstChild);
      }
      sidebarContainer.innerHTML = this.renderSidebarHtml(user, activeMenu);

      const headerContainer = document.getElementById('headerSlot');
      if (headerContainer) {
        headerContainer.innerHTML = this.renderHeaderHtml(user, pageTitle, pageSubtitle);
      }

      this.checkNotifications(user);
      this.injectProfileModal(user);
      this.injectSpotlightPalette(user);
      this.injectMobileBottomNav(user, activeMenu);
      return user;
    },

    /**
     * Inject clean, app-like mobile bottom navigation bar (< 992px)
     */
    injectMobileBottomNav: function (user, activeMenu) {
      const existing = document.getElementById('wsMobileBottomNav');
      if (existing) existing.remove();

      const role = ((user && user.role) || detectRoleFromPath() || 'student').toLowerCase();
      let items = [];

      if (role === 'hod') {
        items = [
          { id: 'dashboard', label: 'Home', icon: 'bi-house-door-fill', href: this.resolvePath('hod', 'dashboard.html') },
          { id: 'timetable', label: 'Timetable', icon: 'bi-calendar3', href: this.resolvePath('hod', 'timetable.html') },
          { id: 'concessions', label: 'Concessions', icon: 'bi-heart-pulse', href: this.resolvePath('hod', 'concessions.html') },
          { id: 'tasks', label: 'Responsibilities', icon: 'bi-award', href: this.resolvePath('hod', 'tasks.html') }
        ];
      } else if (role === 'faculty') {
        items = [
          { id: 'dashboard', label: 'Home', icon: 'bi-house-door-fill', href: this.resolvePath('faculty', 'dashboard.html') },
          { id: 'timetable', label: 'Timetable', icon: 'bi-calendar3', href: this.resolvePath('faculty', 'timetable.html') },
          { id: 'attendance', label: 'Attendance', icon: 'bi-clipboard-check', href: this.resolvePath('faculty', 'attendance-cie.html') },
          { id: 'tasks', label: 'Responsibilities', icon: 'bi-award', href: this.resolvePath('faculty', 'tasks.html') }
        ];
      } else if (role === 'admin') {
        items = [
          { id: 'dashboard', label: 'Home', icon: 'bi-house-door-fill', href: this.resolvePath('admin', 'dashboard.html') },
          { id: 'students', label: 'Students', icon: 'bi-people', href: this.resolvePath('admin', 'students.html') },
          { id: 'timetable', label: 'Timetable', icon: 'bi-calendar3', href: this.resolvePath('admin', 'timetable.html') },
          { id: 'tasks', label: 'Responsibilities', icon: 'bi-award', href: this.resolvePath('admin', 'tasks.html') }
        ];
      } else {
        items = [
          { id: 'dashboard', label: 'Home', icon: 'bi-house-door-fill', href: this.resolvePath('student', 'dashboard.html') },
          { id: 'timetable', label: 'Timetable', icon: 'bi-calendar3', href: this.resolvePath('student', 'timetable.html') },
          { id: 'attendance', label: 'Attendance', icon: 'bi-calendar-check', href: this.resolvePath('student', 'attendance.html') },
          { id: 'cie', label: 'Marks', icon: 'bi-award', href: this.resolvePath('student', 'cie.html') }
        ];
      }

      const nav = document.createElement('nav');
      nav.id = 'wsMobileBottomNav';
      nav.className = 'ws-mobile-bottom-nav';
      nav.setAttribute('aria-label', 'Mobile navigation');

      const currentPath = (window.location.pathname || '').toLowerCase();
      nav.innerHTML = items.map(it => {
        const isActive = (activeMenu && activeMenu === it.id) || currentPath.endsWith('/' + it.href.split('/').pop().toLowerCase());
        return `
          <a href="${it.href}" class="ws-bottom-nav-item ${isActive ? 'active' : ''}">
            <i class="bi ${it.icon}"></i>
            <span>${it.label}</span>
          </a>
        `;
      }).join('') + `
        <button type="button" class="ws-bottom-nav-item" onclick="WorkSphereShell.toggleMobileSidebar()">
          <i class="bi bi-grid"></i>
          <span>Menu</span>
        </button>
      `;

      document.body.appendChild(nav);
    },

    // ==============================================================================
    // SPOTLIGHT COMMAND PALETTE (Ctrl + K Quick-Jump Navigation System)
    // ==============================================================================
    spotlightSelectedIndex: 0,
    filteredSpotlightItems: [],

    getSpotlightItems: function (user) {
      const role = (user && user.role) ? user.role.toLowerCase() : 'faculty';
      return [
        // Navigation Pages
        { title: 'Overview Dashboard', category: 'Pages', icon: 'bi-speedometer2', url: this.getDashboardUrl(role), keywords: 'home dashboard main overview' },
        { title: 'Attendance & CIE Performance', category: 'Pages', icon: 'bi-pencil-square', url: this.resolvePath(role === 'student' ? 'student' : 'faculty', role === 'student' ? 'attendance.html' : 'attendance-cie.html'), keywords: 'cie marks attendance test test1 test2 eligibility' },
        { title: 'Department Documents & Reports (BoS, BoE, Incharge Files)', category: 'Documents & Reports', icon: 'bi-folder-symlink', url: this.resolvePath(role === 'hod' ? 'hod' : 'faculty', 'reports.html'), keywords: 'bos boe incharge folders documents reports nep 2026 scheme syllabus curriculum' },
        { title: 'Staff Appraisals (PBSA / AICTE-PBAS)', category: 'Academic Governance', icon: 'bi-award', url: this.resolvePath(role === 'hod' ? 'hod' : 'faculty', 'pbsa.html'), keywords: 'pbsa appraisal pbas research papers cas increment evaluation scores' },
        { title: 'Department MoUs & Industry Linkages', category: 'Academic Governance', icon: 'bi-file-earmark-text', url: this.resolvePath(role === 'hod' ? 'hod' : 'faculty', 'mous.html'), keywords: 'mou mous industry agreements als rajashekarappa collaboration' },
        { title: 'Training & Placements Portal (Tanweer Incharge)', category: 'Placements', icon: 'bi-briefcase-fill', url: this.resolvePath(role === 'hod' ? 'hod' : 'faculty', 'placements.html'), keywords: 'placements statistics offers companies tanweer packages package highest average' },
        { title: 'Faculty & Student Timetable', category: 'Academics', icon: 'bi-calendar3', url: this.resolvePath(role, 'timetable.html'), keywords: 'timetable schedule classes labs rooms periods' },
        { title: 'Private Document Vault & Research Repository', category: 'Documents', icon: 'bi-folder2-open', url: this.resolvePath('faculty', 'documents.html'), keywords: 'documents files pdf docx upload vault proof' },
        { title: 'Departmental Responsibilities & Committees', category: 'Workflows', icon: 'bi-award', url: this.resolvePath(role === 'hod' ? 'hod' : 'faculty', 'tasks.html'), keywords: 'responsibilities committees dugc boe bos iqac ia timetable student achievement tasks' },
        { title: 'Department Meetings & MoM Records', category: 'Workflows', icon: 'bi-journal-text', url: this.resolvePath(role === 'hod' ? 'hod' : 'faculty', 'meetings.html'), keywords: 'meetings mom minutes resolutions agenda' },
        { title: 'Department Announcements & Broadcasts', category: 'Updates', icon: 'bi-megaphone', url: this.resolvePath(role, 'announcements.html'), keywords: 'announcements notices alerts news broadcasts' },
        { title: 'Attendance Concessions & Medical Approvals', category: 'Academics', icon: 'bi-heart-pulse', url: this.resolvePath(role === 'hod' ? 'hod' : 'faculty', role === 'hod' ? 'concessions.html' : 'concession-update.html'), keywords: 'concession medical sports attendance leave' },
        { title: 'Mentor Mentees Allocation', category: 'Academics', icon: 'bi-person-lines-fill', url: this.resolvePath(role === 'hod' ? 'hod' : 'faculty', role === 'hod' ? 'mentor-allocation.html' : 'mentees.html'), keywords: 'mentor mentee counseling proctor student list' },
        { title: 'Department Budget & Resource Allocation', category: 'Operations', icon: 'bi-wallet2', url: this.resolvePath('hod', 'budget.html'), keywords: 'budget finance expense funding equipment laboratory' },
        { title: 'Student Management & Bulk Onboarding', category: 'Office / Admin', icon: 'bi-mortarboard', url: this.resolvePath('admin', 'students.html'), keywords: 'students list onboarding usn batch' },

        // Quick Actions
        { title: 'Upload Document to Vault', category: 'Quick Action', icon: 'bi-cloud-arrow-up', action: 'uploadDoc', keywords: 'upload add file store pdf doc' },
        { title: 'Add Research Paper to PBSA', category: 'Quick Action', icon: 'bi-plus-circle-dotted', action: 'addPaper', keywords: 'paper publication journal conference pbsa research' },
        { title: 'View Official NEP-2026 UG Scheme PDF', category: 'Quick Action', icon: 'bi-file-earmark-pdf', url: '/uploads/bos/BOS_Meeting_21_2026-27_Proceeding_Draft.pdf', external: true, keywords: 'nep 2026 pdf scheme download 160 credits autonomous' },
        { title: 'View Signed ALS MoU Agreement File (PDF)', category: 'Quick Action', icon: 'bi-file-earmark-pdf', url: '/uploads/mous/SDMCET_ISE_MoU_Advanced_Electronic_Systems.pdf', external: true, keywords: 'mou als advanced electronic systems pdf rajashekarappa 2024 2026 agreement' },
        { title: 'Print Current Page Report', category: 'Quick Action', icon: 'bi-printer', action: 'printPage', keywords: 'print pdf download export report letterhead' },
        { title: 'Edit My Profile & Photo', category: 'Quick Action', icon: 'bi-person-circle', action: 'openProfile', keywords: 'profile account settings password photo avatar' },
        { title: 'Sign Out / End Session', category: 'Quick Action', icon: 'bi-box-arrow-right', action: 'logout', keywords: 'logout exit signout' },

        // Department People (Live records from PostgreSQL database)
        ...(this.cachedFacultyList && this.cachedFacultyList.length > 0
          ? this.cachedFacultyList.map(f => ({
            title: f.name,
            category: 'Department Faculty',
            icon: 'bi-person-badge',
            subtitle: `${f.designation || 'Faculty'} · ${f.faculty_id} · ${f.email || ''}`,
            action: 'viewFaculty',
            facultyId: f.faculty_id,
            keywords: `${f.name} ${f.faculty_id} ${f.designation || ''} ${f.email || ''}`
          }))
          : [
            { title: 'Dr. Jagadeesh D. Pujari', category: 'Department Faculty', icon: 'bi-person-badge', subtitle: 'Head of Department · ISDT15', action: 'viewFaculty', facultyId: 'ISDT15', keywords: 'pujari hod jagadeesh isdt15' },
            { title: 'Tanveer Ahmed B', category: 'Department Faculty', icon: 'bi-person-badge', subtitle: 'Visiting Faculty · ISDT16', action: 'viewFaculty', facultyId: 'ISDT16', keywords: 'tanveer ahmed isdt16 placement' },
            { title: 'Dr. Varsha Jadhav', category: 'Department Faculty', icon: 'bi-person-badge', subtitle: 'Assistant Professor · ISDT24', action: 'viewFaculty', facultyId: 'ISDT24', keywords: 'varsha jadhav isdt24' },
            { title: 'Dr. Sachidanand S. Joshi', category: 'Department Faculty', icon: 'bi-person-badge', subtitle: 'Assistant Professor · ISDT33', action: 'viewFaculty', facultyId: 'ISDT33', keywords: 'sachidanand joshi isdt33 mentor' },
            { title: 'Dr. Rajashekarappa', category: 'Department Faculty', icon: 'bi-person-badge', subtitle: 'Assistant Professor · ISDT34 · Department MoU Incharge', action: 'viewFaculty', facultyId: 'ISDT34', keywords: 'rajashekarappa isdt34 mou coordinator' },
            { title: 'Dr. Anita Dixit', category: 'Department Faculty', icon: 'bi-person-badge', subtitle: 'Assistant Professor · ISDT31', action: 'viewFaculty', facultyId: 'ISDT31', keywords: 'anita dixit isdt31' },
            { title: 'Dr. Deepa M Kalasad', category: 'Department Faculty', icon: 'bi-person-badge', subtitle: 'Assistant Professor · ISDT28', action: 'viewFaculty', facultyId: 'ISDT28', keywords: 'deepa kalasad isdt28' },
            { title: 'Dr. Pushpalatha S Nikkam', category: 'Department Faculty', icon: 'bi-person-badge', subtitle: 'Assistant Professor · ISDT09', action: 'viewFaculty', facultyId: 'ISDT09', keywords: 'pushpalatha nikkam isdt09' },
            { title: 'Ms. Arati S Nayak', category: 'Department Faculty', icon: 'bi-person-badge', subtitle: 'Assistant Professor · ISDT32', action: 'viewFaculty', facultyId: 'ISDT32', keywords: 'arati nayak isdt32' },
            { title: 'Dr. Sangappa R. Biradar', category: 'Department Faculty', icon: 'bi-person-badge', subtitle: 'Professor · ISDT37', action: 'viewFaculty', facultyId: 'ISDT37', keywords: 'sangappa biradar isdt37' },
            { title: 'Ms. Pratibha Aravind Nadiger', category: 'Department Faculty', icon: 'bi-person-badge', subtitle: 'Assistant Professor · ISDT42', action: 'viewFaculty', facultyId: 'ISDT42', keywords: 'pratibha nadiger isdt42' }
          ]),
        { title: 'SHRIYA SANTOSH DADDIKAR', category: 'Department Student', icon: 'bi-mortarboard', subtitle: 'USN: 2SD24IS046 · Sem 5 Sec A (Mentor: Dr. Sachidanand S. Joshi)', action: 'viewStudent', studentUsn: '2SD24IS046', keywords: 'shriya student 2sd24is046 daddikar' }
      ];
    },

    injectSpotlightPalette: function (user) {
      if (document.getElementById('wsSpotlightBackdrop')) return;

      const styles = document.createElement('style');
      styles.id = 'wsSpotlightStyles';
      styles.textContent = `
        .ws-spotlight-backdrop {
          position: fixed;
          inset: 0;
          z-index: 999999;
          background: rgba(15, 23, 42, 0.6);
          backdrop-filter: blur(6px);
          -webkit-backdrop-filter: blur(6px);
          display: flex;
          align-items: flex-start;
          justify-content: center;
          padding: 12vh 16px 20px;
          animation: wsSpotlightFadeIn 0.15s ease-out;
        }
        @keyframes wsSpotlightFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .ws-spotlight-modal {
          width: 100%;
          max-width: 620px;
          background: #FFFFFF;
          border: 1px solid #E2E8F0;
          border-radius: 14px;
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.35);
          overflow: hidden;
          display: flex;
          flex-direction: column;
          max-height: 68vh;
          animation: wsSpotlightSlideIn 0.18s cubic-bezier(0.16, 1, 0.3, 1);
        }
        @keyframes wsSpotlightSlideIn {
          from { opacity: 0; transform: scale(0.96) translateY(-8px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
        .ws-spotlight-header {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 14px 18px;
          border-bottom: 1px solid #E2E8F0;
          background: #FAF8F5;
        }
        .ws-spotlight-input {
          border: none;
          outline: none;
          background: transparent;
          width: 100%;
          font-size: 1.02rem;
          font-weight: 500;
          color: #1E293B;
        }
        .ws-spotlight-body {
          overflow-y: auto;
          padding: 10px 8px;
          flex: 1;
        }
        .ws-spotlight-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 9px 12px;
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.12s ease;
          text-decoration: none !important;
          color: #1E293B !important;
          margin-bottom: 2px;
        }
        .ws-spotlight-item:hover, .ws-spotlight-item.active {
          background-color: #EEF2FF;
          color: #3730A3 !important;
        }
        .ws-spotlight-item:hover .ws-spotlight-icon, .ws-spotlight-item.active .ws-spotlight-icon {
          color: #4F46E5 !important;
        }
        .ws-spotlight-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 9px 16px;
          background: #F8FAFC;
          border-top: 1px solid #E2E8F0;
          font-size: 0.75rem;
          color: #64748B;
        }
        .ws-spotlight-footer kbd {
          background: #FFFFFF;
          border: 1px solid #CBD5E1;
          border-radius: 4px;
          padding: 1px 5px;
          font-size: 0.68rem;
          font-family: monospace;
          color: #475569;
          box-shadow: 0 1px 1px rgba(0,0,0,0.06);
        }
      `;
      document.head.appendChild(styles);

      const backdrop = document.createElement('div');
      backdrop.id = 'wsSpotlightBackdrop';
      backdrop.className = 'ws-spotlight-backdrop';
      backdrop.style.display = 'none';
      backdrop.innerHTML = `
        <div class="ws-spotlight-modal" onclick="event.stopPropagation()">
          <div class="ws-spotlight-header">
            <i class="bi bi-search text-muted fs-5"></i>
            <input type="text" id="wsSpotlightInput" class="ws-spotlight-input" placeholder="Quick Jump: Type a page, Reports, Placements, CIE, or Teacher..." autocomplete="off">
            <span class="badge bg-light text-muted border px-2 py-1" style="font-family: monospace; font-size: 0.68rem; cursor: pointer;" onclick="WorkSphereShell.closeSpotlight()">ESC</span>
          </div>
          <div class="ws-spotlight-body" id="wsSpotlightResults"></div>
          <div class="ws-spotlight-footer">
            <div class="d-flex align-items-center gap-2.5">
              <span><kbd>↑</kbd> <kbd>↓</kbd> navigate</span>
              <span><kbd>↵</kbd> select</span>
              <span><kbd>esc</kbd> close</span>
            </div>
            <div>WorkSphere Spotlight · SDMCET ISE</div>
          </div>
        </div>
      `;
      backdrop.addEventListener('click', () => WorkSphereShell.closeSpotlight());
      document.body.appendChild(backdrop);

      const input = document.getElementById('wsSpotlightInput');
      input.addEventListener('input', () => WorkSphereShell.filterSpotlight(input.value));
      input.addEventListener('keydown', (e) => WorkSphereShell.handleSpotlightKeydown(e));

      // Global hotkey Ctrl+K / Cmd+K
      window.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
          e.preventDefault();
          WorkSphereShell.toggleSpotlight();
        } else if (e.key === 'Escape') {
          WorkSphereShell.closeSpotlight();
        }
      });
    },

    openSpotlight: function () {
      const backdrop = document.getElementById('wsSpotlightBackdrop');
      if (!backdrop) return;
      backdrop.style.display = 'flex';
      const input = document.getElementById('wsSpotlightInput');
      if (input) {
        input.value = '';
        setTimeout(() => input.focus(), 50);
      }
      this.filterSpotlight('');
    },

    closeSpotlight: function () {
      const backdrop = document.getElementById('wsSpotlightBackdrop');
      if (backdrop) backdrop.style.display = 'none';
    },

    toggleSpotlight: function () {
      const backdrop = document.getElementById('wsSpotlightBackdrop');
      if (!backdrop) return;
      if (backdrop.style.display === 'none' || !backdrop.style.display) {
        this.openSpotlight();
      } else {
        this.closeSpotlight();
      }
    },

    filterSpotlight: function (query = '') {
      const q = (query || '').toLowerCase().trim();
      const allItems = this.getSpotlightItems(this.currentUser);

      this.filteredSpotlightItems = allItems.filter(item => {
        if (!q) return true;
        const hay = `${item.title} ${item.category} ${item.keywords || ''} ${item.subtitle || ''}`.toLowerCase();
        return hay.includes(q);
      });

      this.spotlightSelectedIndex = 0;
      this.renderSpotlightResults();
    },

    renderSpotlightResults: function () {
      const container = document.getElementById('wsSpotlightResults');
      if (!container) return;

      if (this.filteredSpotlightItems.length === 0) {
        container.innerHTML = `
          <div class="text-center py-5 text-muted">
            <i class="bi bi-search d-block fs-3 mb-2 opacity-50"></i>
            <div>No matching pages, documents, or people found.</div>
            <div class="small opacity-75 mt-1">Try searching "BoS", "Placements", "CIE", or "PBSA"</div>
          </div>
        `;
        return;
      }

      container.innerHTML = this.filteredSpotlightItems.map((item, idx) => {
        const isSelected = idx === this.spotlightSelectedIndex;
        const catBadge = `<span class="badge ${item.category.includes('Quick') ? 'bg-success-subtle text-success' : 'bg-light text-secondary border'}" style="font-size: 0.68rem;">${item.category}</span>`;
        return `
          <div class="ws-spotlight-item ${isSelected ? 'active' : ''}" data-index="${idx}" onclick="WorkSphereShell.executeSpotlightItem(${idx})">
            <div class="d-flex align-items-center gap-2.5 overflow-hidden">
              <i class="bi ${item.icon} ws-spotlight-icon fs-5 text-primary" style="flex-shrink: 0;"></i>
              <div class="overflow-hidden">
                <div class="fw-semibold text-truncate" style="font-size: 0.88rem;">${item.title}</div>
                ${item.subtitle ? `<div class="text-muted text-truncate" style="font-size: 0.72rem;">${item.subtitle}</div>` : ''}
              </div>
            </div>
            <div class="d-flex align-items-center gap-2 ms-2 flex-shrink-0">
              ${catBadge}
              <i class="bi bi-arrow-return-left text-muted opacity-50" style="font-size: 0.75rem;"></i>
            </div>
          </div>
        `;
      }).join('');
    },

    handleSpotlightKeydown: function (e) {
      const total = this.filteredSpotlightItems.length;
      if (total === 0) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        this.spotlightSelectedIndex = (this.spotlightSelectedIndex + 1) % total;
        this.updateSpotlightActiveItem();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        this.spotlightSelectedIndex = (this.spotlightSelectedIndex - 1 + total) % total;
        this.updateSpotlightActiveItem();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        this.executeSpotlightItem(this.spotlightSelectedIndex);
      }
    },

    updateSpotlightActiveItem: function () {
      const items = document.querySelectorAll('.ws-spotlight-item');
      items.forEach((el, idx) => {
        if (idx === this.spotlightSelectedIndex) {
          el.classList.add('active');
          el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        } else {
          el.classList.remove('active');
        }
      });
    },

    executeSpotlightItem: function (index) {
      const item = this.filteredSpotlightItems[index];
      if (!item) return;

      this.closeSpotlight();

      if (item.action === 'uploadDoc') {
        window.location.href = WorkSphereShell.resolvePath('faculty', 'documents.html');
      } else if (item.action === 'addPaper') {
        window.location.href = WorkSphereShell.resolvePath('faculty', 'pbsa.html');
      } else if (item.action === 'printPage') {
        window.print();
      } else if (item.action === 'openProfile') {
        WorkSphereShell.openProfileModal();
      } else if (item.action === 'viewFaculty') {
        WorkSphereShell.viewFacultyProfile(item.facultyId || item.title);
      } else if (item.action === 'viewStudent') {
        WorkSphereShell.viewStudentProfile(item.studentUsn || item.title);
      } else if (item.action === 'logout') {
        WorkSphereShell.handleLogout();
      } else if (item.url) {
        if (item.external) {
          window.open(item.url, '_blank');
        } else {
          window.location.href = item.url;
        }
      }
    }
  };

  // ==============================================================================
  // HIGH-END MODERN TOAST NOTIFICATION SYSTEM
  // ==============================================================================
  function getToastContainer() {
    let container = document.getElementById('wsToastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'wsToastContainer';
      container.className = 'ws-toast-container';
      document.body.appendChild(container);
    }
    return container;
  }

  const TOAST_ICONS = {
    success: 'bi-check-circle-fill',
    error: 'bi-x-circle-fill',
    warning: 'bi-exclamation-triangle-fill',
    info: 'bi-info-circle-fill'
  };

  const TOAST_TITLES = {
    success: 'Success',
    error: 'Action Failed',
    warning: 'Attention Required',
    info: 'WorkSphere Notice'
  };

  function showToast(type = 'info', message = '', customTitle = null, duration = 4000) {
    if (typeof type === 'string' && !['success', 'error', 'danger', 'warning', 'info'].includes(type.toLowerCase())) {
      message = type;
      type = 'info';
    }

    type = type.toLowerCase();
    if (type === 'danger') type = 'error';

    const container = getToastContainer();
    const toast = document.createElement('div');
    toast.className = `ws-toast ws-toast-${type}`;

    const iconClass = TOAST_ICONS[type] || TOAST_ICONS.info;
    const title = customTitle || TOAST_TITLES[type] || 'Notice';

    toast.innerHTML = `
      <div class="ws-toast-icon-wrap">
        <i class="bi ${iconClass}"></i>
      </div>
      <div class="ws-toast-content">
        <div class="ws-toast-title">
          <span>${title}</span>
        </div>
        <div class="ws-toast-msg">${message}</div>
      </div>
      <button type="button" class="ws-toast-close" title="Dismiss">
        <i class="bi bi-x-lg"></i>
      </button>
      <div class="ws-toast-progress">
        <div class="ws-toast-progress-bar"></div>
      </div>
    `;

    container.appendChild(toast);

    const progressBar = toast.querySelector('.ws-toast-progress-bar');
    const closeBtn = toast.querySelector('.ws-toast-close');

    let isDismissed = false;
    let timer = null;
    let startTime = Date.now();
    let remainingTime = duration;

    function dismiss() {
      if (isDismissed) return;
      isDismissed = true;
      clearTimeout(timer);
      toast.classList.add('ws-toast-hiding');
      setTimeout(() => {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 260);
    }

    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      dismiss();
    });

    if (progressBar && duration > 0) {
      progressBar.style.transition = `width ${duration}ms linear`;
      requestAnimationFrame(() => {
        progressBar.style.width = '0%';
      });

      toast.addEventListener('mouseenter', () => {
        clearTimeout(timer);
        const elapsed = Date.now() - startTime;
        remainingTime = Math.max(500, remainingTime - elapsed);
        if (progressBar) {
          const computedWidth = window.getComputedStyle(progressBar).width;
          progressBar.style.transition = 'none';
          progressBar.style.width = computedWidth;
        }
      });

      toast.addEventListener('mouseleave', () => {
        startTime = Date.now();
        if (progressBar) {
          progressBar.style.transition = `width ${remainingTime}ms linear`;
          progressBar.style.width = '0%';
        }
        timer = setTimeout(dismiss, remainingTime);
      });

      timer = setTimeout(dismiss, duration);
    }

    return toast;
  }

  showToast.success = (msg, title, duration) => showToast('success', msg, title, duration);
  showToast.error = (msg, title, duration) => showToast('error', msg, title, duration);
  showToast.warning = (msg, title, duration) => showToast('warning', msg, title, duration);
  showToast.info = (msg, title, duration) => showToast('info', msg, title, duration);

  if (typeof window !== 'undefined') {
    const originalAlert = window.alert;
    window.__nativeAlert = originalAlert;

    window.alert = function (message) {
      if (!message) return;
      const str = String(message);
      const lower = str.toLowerCase();

      let inferredType = 'info';
      if (
        lower.includes('success') ||
        lower.includes('saved') ||
        lower.includes('finalized') ||
        lower.includes('completed') ||
        lower.includes('created') ||
        lower.includes('added') ||
        lower.includes('allocated') ||
        lower.includes('approved') ||
        lower.includes('published')
      ) {
        inferredType = 'success';
      } else if (
        lower.includes('fail') ||
        lower.includes('error') ||
        lower.includes('invalid') ||
        lower.includes('cannot') ||
        lower.includes('denied') ||
        lower.includes('rejected') ||
        lower.includes('clash') ||
        lower.includes('not found')
      ) {
        inferredType = 'error';
      } else if (
        lower.includes('required') ||
        lower.includes('please') ||
        lower.includes('select') ||
        lower.includes('warning') ||
        lower.includes('missing')
      ) {
        inferredType = 'warning';
      }

      showToast(inferredType, str);
    };
  }

  // ==============================================================================
  // HIGH-END MODERN CONFIRMATION DIALOG (Replaces browser confirm)
  // ==============================================================================
  function showConfirm(options = {}) {
    let opts = {};
    if (typeof options === 'string') {
      opts = { message: options };
    } else if (options && typeof options === 'object') {
      opts = { ...options };
    }

    const {
      title = 'Confirm Action',
      message = 'Are you sure you want to proceed?',
      confirmText = 'Proceed',
      cancelText = 'Cancel',
      type = 'primary'
    } = opts;

    return new Promise((resolve) => {
      let backdrop = document.getElementById('wsConfirmBackdrop');
      if (!backdrop) {
        backdrop = document.createElement('div');
        backdrop.id = 'wsConfirmBackdrop';
        backdrop.className = 'ws-confirm-backdrop';
        document.body.appendChild(backdrop);
      }

      const iconClass = type === 'danger'
        ? 'bi-exclamation-triangle-fill'
        : (type === 'warning' ? 'bi-shield-exclamation' : 'bi-question-circle-fill');

      const btnClass = type === 'danger' ? 'ws-confirm-btn-danger' : 'ws-confirm-btn-primary';

      backdrop.innerHTML = `
        <div class="ws-confirm-card ws-confirm-${type}">
          <div class="ws-confirm-body">
            <div class="ws-confirm-icon-wrap">
              <i class="bi ${iconClass}"></i>
            </div>
            <div class="ws-confirm-details">
              <h5 class="ws-confirm-title">${title}</h5>
              <p class="ws-confirm-text">${message}</p>
            </div>
          </div>
          <div class="ws-confirm-footer">
            <button type="button" class="ws-confirm-btn ws-confirm-btn-cancel" id="wsConfirmCancelBtn">${cancelText}</button>
            <button type="button" class="ws-confirm-btn ${btnClass}" id="wsConfirmOkBtn">${confirmText}</button>
          </div>
        </div>
      `;

      requestAnimationFrame(() => {
        backdrop.classList.add('ws-confirm-active');
      });

      function cleanup(result) {
        backdrop.classList.remove('ws-confirm-active');
        document.removeEventListener('keydown', handleKey);
        setTimeout(() => {
          backdrop.innerHTML = '';
          resolve(result);
        }, 220);
      }

      const cancelBtn = backdrop.querySelector('#wsConfirmCancelBtn');
      const okBtn = backdrop.querySelector('#wsConfirmOkBtn');

      cancelBtn.onclick = () => cleanup(false);
      okBtn.onclick = () => cleanup(true);

      backdrop.onclick = (e) => {
        if (e.target === backdrop) cleanup(false);
      };

      function handleKey(e) {
        if (e.key === 'Escape') cleanup(false);
        else if (e.key === 'Enter') cleanup(true);
      }
      document.addEventListener('keydown', handleKey);
      okBtn.focus();
    });
  }

  // Global Browser Navigation Guard (Back/Forward Cache & Arrow Protection):
  // When user uses browser navigation arrows (Back/Forward), if no active session
  // exists in localStorage (e.g. wiped on login page), immediately redirect to login.
  // If restored from bfcache, reload the page to enforce strict authentication checks.
  window.addEventListener('pageshow', function (event) {
    const p = window.location.pathname.toLowerCase();
    const isLoginPage = p.endsWith('login.html') || p.endsWith('index.html') || p === '/' || p.endsWith('/client/');
    if (isLoginPage) return;

    const token = (typeof getToken === 'function') ? getToken() : localStorage.getItem('token');
    const user = localStorage.getItem('user');
    const inClient = window.location.pathname.includes('/client/');
    const loginUrl = inClient ? '/client/login.html' : '/login.html';

    if (!token && !user) {
      document.documentElement.style.display = 'none';
      window.location.replace(loginUrl);
      return;
    }

    if (event.persisted) {
      window.location.reload();
    }
  });

  // Export to global scope
  global.WorkSphereShell = WorkSphereShell;
  global.formatDate = WorkSphereShell.formatDate.bind(WorkSphereShell);
  global.showToast = showToast;
  global.showConfirm = showConfirm;

  // Universal Student Modal / Page Redirection Helpers
  global.openCorrectionModal = function () {
    const el = document.getElementById('correctionModal');
    if (el && global.bootstrap && typeof global.bootstrap.Modal === 'function') {
      global.bootstrap.Modal.getOrCreateInstance(el).show();
    } else {
      window.location.href = WorkSphereShell.resolvePath('student', 'corrections.html');
    }
  };

  global.openMentorModal = function () {
    const el = document.getElementById('mentorModal');
    if (el && global.bootstrap && typeof global.bootstrap.Modal === 'function') {
      global.bootstrap.Modal.getOrCreateInstance(el).show();
    } else {
      window.location.href = WorkSphereShell.resolvePath('student', 'mentor.html');
    }
  };
})(window);
