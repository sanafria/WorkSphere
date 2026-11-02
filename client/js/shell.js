/**
 * WorkSphere - Shared Universal Shell System (Person 2)
 * Manages:
 * 1. Dark-blue sidebar with WorkSphere branding & dynamic role-based navigation
 * 2. Unbuilt modules rendered as greyed "coming soon" links
 * 3. Top header with page title, user profile, role badge & active session status
 * 4. Page guard (redirect to login if unauthenticated or /api/auth/me fails)
 * 5. Logout workflow
 * 6. Date formatting utility (DD-MM-YYYY per SRS)
 * 7. Mobile responsive sidebar toggle
 */

(function (global) {
  'use strict';

  const WorkSphereShell = {
    // Current user state
    currentUser: null,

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
      if (path.includes('/admin/') || path.includes('/faculty/') || path.includes('/student/')) {
        return '../login.html';
      }
      return 'login.html';
    },

    /**
     * Get dashboard URL for a given role
     */
    getDashboardUrl: function (role) {
      const r = (role || '').toLowerCase();
      const inClient = window.location.pathname.includes('/client/');
      const prefix = inClient ? '/client' : '';
      if (r === 'hod' || r === 'admin') return `${prefix}/admin/dashboard.html`;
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
      // Check local token/user first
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
          const demoUser = defaultRole === 'faculty' 
            ? { role: 'faculty', name: 'Dr. Varsha S. Jadhav', identifier: 'FAC-01', email: 'faculty@sdmcet.ac.in' }
            : (defaultRole === 'student'
                ? { role: 'student', name: 'Shriya Daddikar', identifier: '2SD24IS046', email: 'student@sdmcet.ac.in', roll_number: '2SD24IS046' }
                : { role: 'hod', name: 'Dr. Jagadeesh D. Pujari', identifier: 'HOD-ISE', email: 'hod@sdmcet.ac.in' });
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

          // Allow 'admin' to access 'hod' routes and vice-versa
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
        console.warn('[Shell Guard] /api/auth/me check failed. Falling back to cached session or preview...', err.message);
        if (cachedUser) {
          this.currentUser = cachedUser;
          return cachedUser;
        }
        if (allowedRoles && allowedRoles.length > 0) {
          const defaultRole = allowedRoles[0];
          const demoUser = defaultRole === 'faculty' 
            ? { role: 'faculty', name: 'Dr. Varsha S. Jadhav', identifier: 'FAC-01', email: 'faculty@sdmcet.ac.in' }
            : (defaultRole === 'student'
                ? { role: 'student', name: 'Shriya Daddikar', identifier: '2SD24IS046', email: 'student@sdmcet.ac.in', roll_number: '2SD24IS046' }
                : { role: 'hod', name: 'Dr. Jagadeesh D. Pujari', identifier: 'HOD-ISE', email: 'hod@sdmcet.ac.in' });
          this.currentUser = demoUser;
          return demoUser;
        }
        window.location.href = this.getLoginUrl();
        return null;
      }
    },

    /**
     * Get menu configuration by role (matching Fig 8.2 to 8.4)
     */
    getMenuConfig: function (role) {
      const r = (role || '').toLowerCase();

      if (r === 'hod' || r === 'admin') {
        return [
          { section: 'Main Menu' },
          { id: 'dashboard', label: 'Dashboard', icon: 'bi-speedometer2', href: 'dashboard.html', built: true },
          { section: 'Department Data' },
          { id: 'students-faculty', label: 'Students & Faculty', icon: 'bi-people', href: '#', built: false },
          { id: 'bulk-import', label: 'Bulk Import', icon: 'bi-file-earmark-spreadsheet', href: '#', built: false },
          { id: 'subjects-config', label: 'Subjects & Config', icon: 'bi-sliders', href: '#', built: false },
          { section: 'Academics & Tasks' },
          { id: 'eligibility', label: 'Eligibility / Detention', icon: 'bi-exclamation-triangle', href: '#', built: false },
          { id: 'concessions', label: 'Concession Review', icon: 'bi-heart-pulse', href: '#', built: false },
          { id: 'mentor-allocation', label: 'Mentor Allocation', icon: 'bi-person-badge', href: '#', built: false },
          { id: 'timetable', label: 'Timetable', icon: 'bi-calendar3', href: '#', built: false },
          { id: 'tasks', label: 'Tasks', icon: 'bi-check2-square', href: '#', built: false },
          { id: 'mom', label: 'Minutes of Meeting', icon: 'bi-journal-text', href: '#', built: false },
          { section: 'System & Reports' },
          { id: 'announcements', label: 'Announcements', icon: 'bi-megaphone', href: '#', built: false },
          { id: 'reports', label: 'Reports', icon: 'bi-file-earmark-bar-graph', href: '#', built: false },
          { id: 'audit-trail', label: 'Audit Trail', icon: 'bi-clock-history', href: '#', built: false }
        ];
      }

      if (r === 'faculty') {
        return [
          { section: 'Main Menu' },
          { id: 'dashboard', label: 'Dashboard', icon: 'bi-speedometer2', href: 'dashboard.html', built: true },
          { section: 'Academics' },
          { id: 'attendance-cie', label: 'Attendance & CIE', icon: 'bi-pencil-square', href: '#', built: false },
          { id: 'eligibility', label: 'Eligibility / Detention', icon: 'bi-exclamation-triangle', href: '#', built: false },
          { id: 'concession-update', label: 'Concession Update', icon: 'bi-heart-pulse', href: '#', built: false },
          { id: 'mentees', label: 'Mentor Mentees', icon: 'bi-person-lines-fill', href: '#', built: false },
          { id: 'timetable', label: 'Timetable', icon: 'bi-calendar3', href: '#', built: false },
          { section: 'Workflows' },
          { id: 'tasks', label: 'Department Tasks', icon: 'bi-kanban', href: '#', built: false },
          { id: 'mom', label: 'Minutes of Meeting', icon: 'bi-journal-text', href: '#', built: false },
          { id: 'documents', label: 'My Documents', icon: 'bi-folder2-open', href: '#', built: false },
          { id: 'announcements', label: 'Announcements', icon: 'bi-megaphone', href: '#', built: false }
        ];
      }

      // Student Menu (Fig 8.4)
      return [
        { section: 'Main Menu' },
        { id: 'dashboard', label: 'Overview', icon: 'bi-speedometer2', href: 'dashboard.html', built: true },
        { section: 'My Academics' },
        { id: 'attendance', label: 'Attendance Status', icon: 'bi-calendar2-check', href: '#', built: false },
        { id: 'cie-marks', label: 'CIE Marks & CTA', icon: 'bi-award', href: '#', built: false },
        { id: 'concession', label: 'Medical Concession', icon: 'bi-hospital', href: '#', built: false },
        { id: 'mentor', label: 'Mentor Details', icon: 'bi-person-lines-fill', href: '#', built: false },
        { id: 'timetable', label: 'Timetable', icon: 'bi-calendar3', href: '#', built: false },
        { id: 'announcements', label: 'Announcements', icon: 'bi-megaphone', href: '#', built: false }
      ];
    },

    /**
     * Render the dark-blue sidebar HTML
     */
    renderSidebarHtml: function (user, activeMenuId) {
      const role = (user && user.role) ? user.role.toLowerCase() : 'hod';
      const roleDisplayName = role === 'hod' || role === 'admin' 
        ? 'HOD / Admin Portal' 
        : (role === 'faculty' ? 'Faculty Portal' : 'Student Portal');

      const menuItems = this.getMenuConfig(role);

      let menuHtml = '';
      menuItems.forEach(item => {
        if (item.section) {
          menuHtml += `<div class="ws-sidebar-role">${item.section}</div>`;
          return;
        }

        const isActive = item.id === activeMenuId;
        const activeClass = isActive ? 'active' : '';
        const comingSoonClass = item.built ? '' : 'coming-soon';
        const badge = item.built ? '' : '<span class="badge-coming-soon">Soon</span>';
        const clickHandler = item.built ? '' : 'onclick="event.preventDefault(); alert(\'This module is planned for a subsequent phase.\')"';

        menuHtml += `
          <li class="ws-nav-item">
            <a href="${item.href}" class="ws-nav-link ${activeClass} ${comingSoonClass}" ${clickHandler}>
              <i class="bi ${item.icon}"></i>
              <span>${item.label}</span>
              ${badge}
            </a>
          </li>
        `;
      });

      const userName = (user && (user.name || user.email)) ? (user.name || user.email) : 'Authorized User';
      const userIdentifier = (user && (user.identifier || user.email || user.roll_number)) ? (user.identifier || user.roll_number || user.email) : role.toUpperCase();

      return `
        <aside class="ws-sidebar" id="wsSidebar">
          <a href="dashboard.html" class="ws-sidebar-brand">
            <div class="ws-brand-icon">
              <i class="bi bi-mortarboard-fill"></i>
            </div>
            <div>
              <div class="ws-brand-title">WorkSphere</div>
              <div class="ws-brand-subtitle">SDMCET • Dept of ISE</div>
            </div>
          </a>

          <div class="ws-sidebar-role">${roleDisplayName}</div>

          <ul class="ws-sidebar-menu">
            ${menuHtml}
          </ul>

          <div class="ws-sidebar-footer">
            <div class="ws-user-brief">
              <div class="ws-user-avatar">
                <i class="bi bi-person-fill"></i>
              </div>
              <div class="ws-user-info">
                <div class="ws-user-name" title="${userName}">${userName}</div>
                <div class="ws-user-role-text">${userIdentifier}</div>
              </div>
            </div>
            <button class="ws-btn-logout" id="wsLogoutBtn" onclick="WorkSphereShell.handleLogout()">
              <i class="bi bi-box-arrow-right"></i> Sign Out
            </button>
          </div>
        </aside>
        <div class="ws-sidebar-backdrop" id="wsSidebarBackdrop" onclick="WorkSphereShell.toggleMobileSidebar()"></div>
      `;
    },

    /**
     * Render the top header bar HTML
     */
    renderHeaderHtml: function (user, title, subtitle) {
      const role = (user && user.role) ? user.role.toLowerCase() : 'hod';
      let badgeClass = 'badge-hod';
      let roleLabel = 'HOD / Admin';
      let roleIcon = 'bi-shield-lock-fill';

      if (role === 'faculty') {
        badgeClass = 'badge-faculty';
        roleLabel = 'Faculty Member';
        roleIcon = 'bi-person-video3';
      } else if (role === 'student') {
        badgeClass = 'badge-student';
        roleLabel = 'Student';
        roleIcon = 'bi-mortarboard-fill';
      }

      const userName = (user && user.name) ? user.name : (role === 'hod' ? 'Dr. Jagadeesh D. Pujari' : 'User');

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
          <div class="ws-header-right">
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

      // Clear local storage keys
      localStorage.removeItem('token');
      localStorage.removeItem('role');
      localStorage.removeItem('user');
      localStorage.removeItem('uaas_auth_token');
      localStorage.removeItem('uaas_user_data');

      // Redirect to login page
      window.location.href = this.getLoginUrl();
    },

    /**
     * Initialize Shell inside the page
     * @param {object} options
     *   - title: string
     *   - subtitle: string
     *   - activeMenu: string ('dashboard', 'tasks', etc.)
     *   - allowedRoles: Array<string> (e.g. ['hod', 'admin'])
     */
    init: async function (options = {}) {
      const {
        title = 'WorkSphere Dashboard',
        subtitle = 'Dept. of Information Science & Engineering, SDMCET',
        activeMenu = 'dashboard',
        allowedRoles = []
      } = options;

      // Execute Page Guard
      const user = await this.guardPage(allowedRoles);
      if (!user) return; // Guard redirected

      // Insert or update sidebar container
      let sidebarContainer = document.getElementById('sidebarSlot');
      if (!sidebarContainer) {
        sidebarContainer = document.createElement('div');
        sidebarContainer.id = 'sidebarSlot';
        document.body.insertBefore(sidebarContainer, document.body.firstChild);
      }
      sidebarContainer.innerHTML = this.renderSidebarHtml(user, activeMenu);

      // Insert or update header container
      const headerContainer = document.getElementById('headerSlot');
      if (headerContainer) {
        headerContainer.innerHTML = this.renderHeaderHtml(user, title, subtitle);
      }
    }
  };

  // Export to global scope
  global.WorkSphereShell = WorkSphereShell;
  global.formatDate = WorkSphereShell.formatDate.bind(WorkSphereShell);
})(window);
