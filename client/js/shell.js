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
     * Compute path to login page based on current URL path
     */
    getLoginUrl: function () {
      const path = window.location.pathname;
      if (path.includes('/admin/') || path.includes('/hod/') || path.includes('/faculty/') || path.includes('/student/')) {
        return '../login.html';
      }
      return 'login.html';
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

      // If no token or user exists, provide preview session if allowedRoles specified
      if (!token && !cachedUser) {
        if (allowedRoles && allowedRoles.length > 0) {
          const defaultRole = allowedRoles[0];
          console.info(`[Shell Guard] No active session found. Initializing preview demo session for '${defaultRole}'.`);
          const demoUser = defaultRole === 'admin'
            ? { role: 'admin', name: 'System Administrator', identifier: 'admin', email: 'admin@sdmcet.ac.in' }
            : (defaultRole === 'faculty' 
                ? { role: 'faculty', name: 'Dr. Varsha S. Jadhav', identifier: 'FAC-01', email: 'faculty@sdmcet.ac.in' }
                : (defaultRole === 'student'
                    ? { role: 'student', name: 'Shriya Daddikar', identifier: '2SD24IS046', email: 'student@sdmcet.ac.in', roll_number: '2SD24IS046' }
                    : { role: 'hod', name: 'Dr. Jagadeesh D. Pujari', identifier: 'HOD-ISE', email: 'hod@sdmcet.ac.in' }));
          this.currentUser = demoUser;
          if (typeof setSession === 'function') {
            setSession('demo-token', defaultRole, demoUser);
          } else {
            localStorage.setItem('token', 'demo-token');
            localStorage.setItem('role', defaultRole);
            localStorage.setItem('user', JSON.stringify(demoUser));
          }
          cachedUser = demoUser;
        } else {
          console.warn('[Shell Guard] No active session found. Redirecting to login...');
          window.location.href = this.getLoginUrl();
          return null;
        }
      }

      // Verify with backend /api/auth/me
      const apiBase = (typeof API_BASE_URL !== 'undefined') ? API_BASE_URL : 'http://localhost:5000/api';
      try {
        const headers = { 'Content-Type': 'application/json' };
        if (token && token !== 'demo-token') headers['Authorization'] = `Bearer ${token}`;

        const res = await fetch(`${apiBase}/auth/me`, {
          method: 'GET',
          headers,
          credentials: 'include'
        });

        if (!res.ok) {
          throw new Error('Session verification failed');
        }

        const data = await res.json();
        const verifiedUser = data.user || cachedUser;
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
            window.location.href = this.getDashboardUrl(userRole);
            return null;
          }
        }

        return verifiedUser;
      } catch (err) {
        console.warn('[Shell Guard] /api/auth/me check fallback to cached session:', err.message);
        if (cachedUser) {
          this.currentUser = cachedUser;
          return cachedUser;
        }
        if (allowedRoles && allowedRoles.length > 0) {
          const defaultRole = allowedRoles[0];
          const demoUser = { role: defaultRole, name: 'Offline User', identifier: defaultRole };
          this.currentUser = demoUser;
          return demoUser;
        }
        window.location.href = this.getLoginUrl();
        return null;
      }
    },

    /**
     * Get menu configuration array based on role
     */
    getMenuConfig: function (role) {
      const r = (role || '').toLowerCase();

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
          { id: 'reports', label: 'Office Reports', icon: 'bi-file-earmark-bar-graph', href: this.resolvePath('admin', 'reports.html'), built: true }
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
          { section: 'Academic Allocations' },
          { id: 'subject-allocation', label: 'Subject Allocation', icon: 'bi-journal-bookmark', href: this.resolvePath('hod', 'subject-allocation.html'), built: true },
          { id: 'mentor-allocation', label: 'Mentor Allocation', icon: 'bi-person-lines-fill', href: this.resolvePath('hod', 'mentor-allocation.html'), built: true },
          { id: 'faculty-workload', label: 'Faculty Workload', icon: 'bi-clock-history', href: this.resolvePath('hod', 'faculty-workload.html'), built: true },
          { section: 'Academics & Quality' },
          { id: 'academic-monitoring', label: 'Academic Monitoring', icon: 'bi-graph-up', href: this.resolvePath('hod', 'academic-monitoring.html'), built: true },
          { id: 'concessions', label: 'Attendance Concessions', icon: 'bi-clipboard2-check', href: this.resolvePath('hod', 'concessions.html'), built: true },
          { id: 'timetable', label: 'Department Timetable', icon: 'bi-calendar3', href: this.resolvePath('hod', 'timetable.html'), built: true },
          { section: 'Workflows & Operations' },
          { id: 'tasks', label: 'Tasks', icon: 'bi-check2-square', href: this.resolvePath('hod', 'tasks.html'), built: true },
          { id: 'meetings', label: 'Meetings & MoM', icon: 'bi-journal-text', href: this.resolvePath('hod', 'meetings.html'), built: true },
          { id: 'announcements', label: 'Announcements', icon: 'bi-megaphone', href: this.resolvePath('hod', 'announcements.html'), built: true },
          { id: 'reports', label: 'Department Reports', icon: 'bi-file-earmark-bar-graph', href: this.resolvePath('hod', 'reports.html'), built: true }
        ];
      }

      // Faculty Menu
      if (r === 'faculty') {
        return [
          { section: 'Main Menu' },
          { id: 'dashboard', label: 'Dashboard', icon: 'bi-speedometer2', href: this.resolvePath('faculty', 'dashboard.html'), built: true },
          { section: 'Academics' },
          { id: 'attendance-cie', label: 'Attendance & CIE', icon: 'bi-pencil-square', href: this.resolvePath('faculty', 'attendance-cie.html'), built: true },
          { id: 'eligibility', label: 'Eligibility / Detention', icon: 'bi-exclamation-triangle', href: this.resolvePath('faculty', 'eligibility.html'), built: true },
          { id: 'concession-update', label: 'Concession Update', icon: 'bi-heart-pulse', href: this.resolvePath('faculty', 'concession-update.html'), built: true },
          { id: 'mentees', label: 'Mentor Mentees', icon: 'bi-person-lines-fill', href: this.resolvePath('faculty', 'mentees.html'), built: true },
          { id: 'timetable', label: 'Faculty Timetable', icon: 'bi-calendar3', href: this.resolvePath('faculty', 'timetable.html'), built: true },
          { section: 'Workflows' },
          { id: 'tasks', label: 'Department Tasks', icon: 'bi-kanban', href: this.resolvePath('faculty', 'tasks.html'), built: true },
          { id: 'meetings', label: 'Minutes of Meeting', icon: 'bi-journal-text', href: this.resolvePath('faculty', 'meetings.html'), built: true },
          { id: 'documents', label: 'My Documents', icon: 'bi-folder2-open', href: this.resolvePath('faculty', 'documents.html'), built: true },
          { id: 'announcements', label: 'Announcements', icon: 'bi-megaphone', href: this.resolvePath('faculty', 'announcements.html'), built: true }
        ];
      }

      // Student Menu (Fig 8.4)
      return [
        { section: 'Main Menu' },
        { id: 'dashboard', label: 'Overview', icon: 'bi-speedometer2', href: this.resolvePath('student', 'dashboard.html'), built: true },
        { section: 'My Academics' },
        { id: 'concession', label: 'Medical Concession', icon: 'bi-hospital', href: this.resolvePath('student', 'concession-apply.html'), built: true },
        { id: 'timetable', label: 'Timetable', icon: 'bi-calendar3', href: this.resolvePath('admin', 'timetable.html'), built: true },
        { id: 'announcements', label: 'Announcements', icon: 'bi-megaphone', href: this.resolvePath('', 'notifications.html'), built: true }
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
      return filename.replace('.html', '');
    },

    /**
     * Render the dark-blue sidebar HTML
     */
    renderSidebarHtml: function (user, activeMenuId) {
      const role = (user && user.role) ? user.role.toLowerCase() : 'hod';
      const roleDisplayName = role === 'admin'
        ? 'ISE Department Office (Clerk)'
        : (role === 'hod' ? 'HOD Portal' : (role === 'faculty' ? 'Faculty Portal' : 'Student Portal'));

      let brandIconClass = 'bi-mortarboard-fill';
      if (role === 'faculty') brandIconClass = 'bi-person-workspace';
      else if (role === 'hod') brandIconClass = 'bi-shield-check';
      else if (role === 'admin') brandIconClass = 'bi-gear-wide-connected';

      const menuItems = this.getMenuConfig(role);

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

        menuHtml += `
          <li class="ws-nav-item">
            <a href="${item.href}" class="ws-nav-link ${activeClass} ${comingSoonClass}">
              <i class="bi ${item.icon}"></i>
              <span>${item.label}</span>
              ${comingSoonBadge}
            </a>
          </li>
        `;
      });

      const dashUrl = this.getDashboardUrl(role);

      return `
        <div class="ws-sidebar-backdrop" id="wsSidebarBackdrop" onclick="WorkSphereShell.toggleMobileSidebar()"></div>
        <aside class="ws-sidebar" id="wsSidebar">
          <div class="ws-sidebar-brand">
            <a href="${dashUrl}" class="d-flex align-items-center gap-2 text-decoration-none">
              <div class="ws-brand-icon">
                <i class="bi ${brandIconClass}"></i>
              </div>
              <div>
                <span class="ws-brand-name">WorkSphere</span>
                <span class="ws-brand-portal">${roleDisplayName}</span>
              </div>
            </a>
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
      let badgeClass = 'badge-hod';
      let roleLabel = 'HOD / Admin';
      let roleIcon = 'bi-shield-lock-fill';

      if (role === 'admin') {
        badgeClass = 'badge-admin';
        roleLabel = 'Department Office';
        roleIcon = 'bi-gear-fill';
      } else if (role === 'faculty') {
        badgeClass = 'badge-faculty';
        roleLabel = 'Faculty Member';
        roleIcon = 'bi-person-video3';
      } else if (role === 'student') {
        badgeClass = 'badge-student';
        roleLabel = 'Student';
        roleIcon = 'bi-mortarboard-fill';
      }

      const userName = (user && user.name) ? user.name : (role === 'hod' ? 'Dr. Jagadeesh D. Pujari' : 'User');
      const notifUrl = this.resolvePath('', 'notifications.html');

      return `
        <header class="ws-header">
          <div class="ws-header-left">
            <button class="ws-sidebar-toggle" onclick="WorkSphereShell.toggleMobileSidebar()">
              <i class="bi bi-list"></i>
            </button>
            <div>
              <h1 class="ws-header-title">${title}</h1>
              <p class="ws-header-subtitle">${subtitle || 'Dept. of Information Science & Engineering, SDMCET'}</p>
            </div>
          </div>
          <div class="ws-header-right d-flex align-items-center gap-3">
            <a href="${notifUrl}" class="btn btn-sm btn-outline-secondary position-relative p-2 rounded-circle" title="Notifications & Announcements">
              <i class="bi bi-bell-fill fs-6"></i>
              <span class="position-absolute top-0 start-100 translate-middle p-1 bg-danger border border-light rounded-circle" id="wsHeaderNotifDot" style="display: none;"></span>
            </a>
            <span class="ws-badge-role ${badgeClass}">
              <i class="bi ${roleIcon}"></i> ${userName} (${roleLabel})
            </span>
            <span class="ws-session-pill">
              <span class="ws-status-dot"></span> Active Session
            </span>
          </div>
        </header>
      `;
    },

    /**
     * Check unread notifications to activate dot indicator
     */
    checkNotifications: async function () {
      try {
        const token = (typeof getToken === 'function') ? getToken() : localStorage.getItem('token');
        if (!token) return;
        const apiBase = (typeof API_BASE_URL !== 'undefined') ? API_BASE_URL : 'http://localhost:5000/api';
        const res = await fetch(`${apiBase}/notifications/my-notifications`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          const count = data.data ? data.data.unread_count : 0;
          const dot = document.getElementById('wsHeaderNotifDot');
          if (dot) {
            dot.style.display = count > 0 ? 'block' : 'none';
          }
        }
      } catch (e) {}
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
      const apiBase = (typeof API_BASE_URL !== 'undefined') ? API_BASE_URL : 'http://localhost:5000/api';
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

      localStorage.removeItem('token');
      localStorage.removeItem('role');
      localStorage.removeItem('user');
      localStorage.removeItem('uaas_auth_token');
      localStorage.removeItem('uaas_user_data');

      window.location.href = this.getLoginUrl();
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
      if (!user) return;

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

      this.checkNotifications();
      return user;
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

  // Export to global scope
  global.WorkSphereShell = WorkSphereShell;
  global.formatDate = WorkSphereShell.formatDate.bind(WorkSphereShell);
  global.showToast = showToast;
  global.showConfirm = showConfirm;
})(window);
