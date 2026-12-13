/**
 * WorkSphere Pure Mobile App Core Shell & Shared Views
 * 100% live Render API (https://worksphere-wy8n.onrender.com/api) — Zero mock data
 */
(function () {
  const API_BASE = 'https://worksphere-wy8n.onrender.com/api';
  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const DAY_SHORT = { Monday: 'Mon', Tuesday: 'Tue', Wednesday: 'Wed', Thursday: 'Thu', Friday: 'Fri', Saturday: 'Sat' };

  const state = {
    token: localStorage.getItem('ws_mob_token') || null,
    user: safeParse(localStorage.getItem('ws_mob_user')),
    role: (localStorage.getItem('ws_mob_role') || '').toLowerCase(),
    tab: 'home',
    subView: null, // { id, title, params }
    selectedDay: getTodayDayName(),
    cache: {}
  };

  const viewRegistry = {};

  const el = {
    boot: document.getElementById('bootScreen'),
    login: document.getElementById('loginScreen'),
    shell: document.getElementById('appShell'),
    main: document.getElementById('appMain'),
    nav: document.getElementById('bottomNav'),
    backBtn: document.getElementById('backBtn'),
    topIcon: document.getElementById('topRoleIcon'),
    topTitle: document.getElementById('topBarTitle'),
    topSub: document.getElementById('topBarSub'),
    refreshBtn: document.getElementById('refreshBtn'),
    topSignOutBtn: document.getElementById('topSignOutBtn'),
    loginForm: document.getElementById('loginForm'),
    loginId: document.getElementById('loginId'),
    loginPwd: document.getElementById('loginPassword'),
    loginErr: document.getElementById('loginError'),
    loginBtn: document.getElementById('loginSubmitBtn'),
    loginBtnLabel: document.getElementById('loginBtnLabel'),
    togglePwdBtn: document.getElementById('togglePwdBtn'),
    sheetBackdrop: document.getElementById('sheetBackdrop'),
    sheetTitle: document.getElementById('sheetTitle'),
    sheetBody: document.getElementById('sheetBody'),
    sheetCloseBtn: document.getElementById('sheetCloseBtn'),
    toast: document.getElementById('toast')
  };

  function safeParse(str) {
    try { return str ? JSON.parse(str) : null; } catch { return null; }
  }

  function esc(val) {
    if (val === null || val === undefined) return '';
    return String(val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function getTodayDayName() {
    const idx = new Date().getDay();
    return idx >= 1 && idx <= 6 ? DAYS[idx - 1] : 'Monday';
  }

  function getGreeting() {
    const h = new Date().getHours();
    if (h < 12) return 'Good Morning';
    if (h < 17) return 'Good Afternoon';
    return 'Good Evening';
  }

  function firstName(full) {
    return String(full || '').trim().split(/\s+/).slice(0, 2).join(' ');
  }

  function formatDate(d) {
    if (!d) return '—';
    const dt = new Date(d);
    if (isNaN(dt.getTime())) return String(d);
    return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  let toastTimer = null;
  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.add('hidden'), 2800);
  }

  function openSheet(title, html) {
    el.sheetTitle.textContent = title;
    el.sheetBody.innerHTML = html;
    el.sheetBackdrop.classList.remove('hidden');
  }

  function closeSheet() {
    el.sheetBackdrop.classList.add('hidden');
  }

  async function api(path, options = {}) {
    const url = `${API_BASE}${path.startsWith('/') ? path : '/' + path}`;
    const opts = { ...options };
    const headers = { Accept: 'application/json', ...(opts.headers || {}) };
    if (state.token) headers.Authorization = `Bearer ${state.token}`;
    if (opts.body && typeof opts.body === 'object' && !(opts.body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(opts.body);
    }

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 60000);
    try {
      const res = await fetch(url, { ...opts, headers, signal: ctrl.signal });
      clearTimeout(timer);
      const ct = res.headers.get('content-type') || '';
      const data = ct.includes('application/json') ? await res.json() : null;

      if (res.status === 401 && !path.includes('/auth/login')) {
        signOut('Session expired. Please sign in again.');
        throw new Error('Unauthorized');
      }
      if (!res.ok) {
        throw new Error((data && (data.message || data.error)) || `Server error (${res.status})`);
      }
      return data;
    } catch (err) {
      clearTimeout(timer);
      if (err.name === 'AbortError') {
        throw new Error('Server took too long to respond. Tap Refresh to retry.');
      }
      throw err;
    }
  }

  function saveSession(token, user) {
    state.token = token;
    state.user = user;
    state.role = (user && user.role ? user.role : 'student').toLowerCase();
    localStorage.setItem('ws_mob_token', token);
    localStorage.setItem('ws_mob_user', JSON.stringify(user));
    localStorage.setItem('ws_mob_role', state.role);
  }

  function signOut(msg) {
    state.token = null;
    state.user = null;
    state.role = '';
    state.subView = null;
    state.cache = {};
    localStorage.removeItem('ws_mob_token');
    localStorage.removeItem('ws_mob_user');
    localStorage.removeItem('ws_mob_role');
    document.body.removeAttribute('data-role');
    showScreen('login');
    if (msg) showToast(msg);
  }

  function showScreen(name) {
    el.boot.classList.toggle('hidden', name !== 'boot');
    el.login.classList.toggle('hidden', name !== 'login');
    el.shell.classList.toggle('hidden', name !== 'app');
  }

  function getTabsForRole(role) {
    if (role === 'student') {
      return [
        { id: 'student:home', label: 'Home', icon: 'bi-house-fill' },
        { id: 'shared:schedule', label: 'Classes', icon: 'bi-calendar3' },
        { id: 'student:academics', label: 'Academics', icon: 'bi-bar-chart-fill' },
        { id: 'student:more', label: 'More', icon: 'bi-grid-fill' }
      ];
    }
    if (role === 'hod') {
      return [
        { id: 'hod:home', label: 'Home', icon: 'bi-speedometer2' },
        { id: 'hod:workload', label: 'Workload', icon: 'bi-people-fill' },
        { id: 'hod:approvals', label: 'Approvals', icon: 'bi-check2-square' },
        { id: 'hod:more', label: 'More', icon: 'bi-grid-fill' }
      ];
    }
    if (role === 'admin') {
      return [
        { id: 'admin:home', label: 'Home', icon: 'bi-shield-lock-fill' },
        { id: 'admin:users', label: 'Users', icon: 'bi-person-gear' },
        { id: 'admin:students', label: 'Students', icon: 'bi-mortarboard-fill' },
        { id: 'admin:more', label: 'More', icon: 'bi-grid-fill' }
      ];
    }
    return [
      { id: 'faculty:home', label: 'Home', icon: 'bi-house-fill' },
      { id: 'shared:schedule', label: 'Classes', icon: 'bi-calendar3' },
      { id: 'faculty:work', label: 'Work', icon: 'bi-briefcase-fill' },
      { id: 'faculty:more', label: 'More', icon: 'bi-grid-fill' }
    ];
  }

  function renderNav() {
    const tabs = getTabsForRole(state.role);
    el.nav.innerHTML = tabs.map(t => `
      <button class="nav-item ${!state.subView && state.tab === t.id ? 'active' : ''}" data-tab="${t.id}">
        <i class="bi ${t.icon}"></i>
        <span>${t.label}</span>
      </button>
    `).join('');

    el.nav.querySelectorAll('.nav-item').forEach(btn => {
      btn.onclick = () => {
        const next = btn.getAttribute('data-tab');
        state.subView = null;
        state.tab = next;
        renderNav();
        renderCurrentView(false);
      };
    });
  }

  function openView(id, title, params = {}) {
    state.subView = { id, title, params };
    renderNav();
    renderCurrentView(false);
  }

  function goBack() {
    if (state.subView) {
      state.subView = null;
      renderNav();
      renderCurrentView(false);
    }
  }

  function switchTab(tabId) {
    state.subView = null;
    state.tab = tabId;
    renderNav();
    renderCurrentView(false);
  }

  function renderSkeletons(count = 3) {
    el.main.innerHTML = Array.from({ length: count }).map(() => '<div class="skeleton"></div>').join('');
  }

  function renderError(message) {
    el.main.innerHTML = `
      <div class="empty-state">
        <i class="bi bi-wifi-off"></i>
        <p style="font-weight:700; color:var(--ink); margin-bottom:6px;">Couldn't load live data</p>
        <p style="margin-bottom:14px;">${esc(message)}</p>
        <button class="btn-outline-full" id="retryBtn"><i class="bi bi-arrow-clockwise"></i> Try Again</button>
      </div>
    `;
    const btn = document.getElementById('retryBtn');
    if (btn) btn.onclick = () => renderCurrentView(true);
  }

  async function renderCurrentView(force = false) {
    const tabs = getTabsForRole(state.role);
    const activeTabObj = tabs.find(t => t.id === state.tab) || tabs[0];
    const viewId = state.subView ? state.subView.id : activeTabObj.id;
    const title = state.subView ? state.subView.title : activeTabObj.label;

    el.backBtn.classList.toggle('hidden', !state.subView);
    el.topIcon.classList.toggle('hidden', !!state.subView);
    el.topTitle.textContent = title;
    el.topSub.textContent = `${state.role.toUpperCase()} · SDMCET ISE`;
    window.scrollTo(0, 0);

    if (force) el.refreshBtn.classList.add('spinning');
    renderSkeletons(3);

    try {
      const handler = viewRegistry[viewId];
      if (!handler) throw new Error(`Screen not found: ${viewId}`);
      await handler({ force, params: state.subView ? state.subView.params : {} });
    } catch (err) {
      if (err.message !== 'Unauthorized') renderError(err.message);
    } finally {
      el.refreshBtn.classList.remove('spinning');
    }
  }

  function registerView(id, handler) {
    viewRegistry[id] = handler;
  }

  // =========================================================
  // SHARED REUSABLE UI HELPERS & VIEWS
  // =========================================================
  function renderClassCard(c) {
    const time = c.time_slot || (c.start_time ? `${c.start_time}${c.end_time ? ' – ' + c.end_time : ''}` : 'Scheduled');
    const isLab = String(c.course_type || c.session_type || c.subject_name || c.room_number || '').toLowerCase().includes('lab');
    const batchTag = (c.batch && String(c.batch).toLowerCase() !== 'all') ? `Batch ${c.batch}` : '';
    return `
      <div class="m-card">
        <div class="row-between">
          <div>
            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:6px;">
              <span class="pill ${isLab ? 'pill-safe' : 'pill-accent'}">
                <i class="bi bi-clock"></i> ${esc(time)}
              </span>
              ${batchTag ? `<span class="pill pill-warn">${esc(batchTag)}</span>` : ''}
            </div>
            <h4 class="card-title">${esc(c.subject_name || c.subject_code || 'Class Session')}</h4>
            <p class="card-meta">
              ${c.subject_code ? esc(c.subject_code) + ' &middot; ' : ''}
              ${c.room_number ? esc(c.room_number) : ''}
              ${c.semester ? ' &middot; Sem ' + esc(c.semester) : ''}
              ${c.section ? ' (' + esc(c.section) + ')' : ''}
              ${c.faculty_name ? ' &middot; ' + esc(c.faculty_name) : ''}
            </p>
          </div>
          <span class="pill pill-neutral">${isLab ? 'Lab' : 'Theory'}</span>
        </div>
      </div>
    `;
  }

  function openAnnouncementSheet(a) {
    if (!a) return;
    openSheet(a.title || 'Announcement', `
      <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:12px;">
        <span class="pill pill-neutral">${formatDate(a.created_at)}</span>
      </div>
      <div style="white-space:pre-wrap; line-height:1.6; color:var(--ink); background:var(--bg); padding:14px; border-radius:12px; border:1px solid var(--border);">
        ${esc(a.message || a.content || 'No additional details.')}
      </div>
    `);
  }

  // Shared Schedule View (Role-aware: passes semester/section, ADS=Arati Nayak, All Lab Batches)
  registerView('shared:schedule', async ({ force, params }) => {
    const forceFacultyPersonal = !!(params && params.personal);
    let selSem = state.cache.schedSem || 5;
    let selSec = state.cache.schedSec || 'A';
    let selBatch = 'All';

    let studentElectivesData = null;
    if (state.role === 'student') {
      if (!state.cache.studentOverview) {
        const ov = await api('/student/me/overview').catch(() => null);
        if (ov) state.cache.studentOverview = ov.data || ov;
      }
      if (!state.cache.studentElectives || force) {
        const elRes = await api('/student/electives').catch(() => null);
        if (elRes) state.cache.studentElectives = elRes.data || elRes;
      }
      studentElectivesData = state.cache.studentElectives || null;
      const p = state.cache.studentOverview?.profile || state.user || {};
      selSem = p.semester || 5;
      selSec = p.section || 'A';
    }

    function applyElectiveRulesToTimetable(rows) {
      // Faculty personal view: if Prof. Arati Nayak (ISDT32) teaches ADS in the shared 22UISE522 slot, show ADS!
      if (state.role === 'faculty' || forceFacultyPersonal) {
        const uid = String(state.user?.identifier || state.user?.faculty_id || '').toUpperCase();
        const uname = String(state.user?.name || '').toLowerCase();
        const isArati = uid === 'ISDT32' || uname.includes('arati');
        if (isArati) {
          return rows.map(r => {
            if (String(r.subject_code || '').toUpperCase() === '22UISE522') {
              return {
                ...r,
                subject_code: '22UISE521',
                subject_name: 'Advanced Data Structures (ADS)',
                faculty_name: r.assistant_name || 'Prof. Arati Nayak',
                room_number: 'Hall 32 (ADS)'
              };
            }
            return r;
          });
        }
        return rows;
      }

      if (state.role !== 'student' || !studentElectivesData) return rows;
      const selected = Array.isArray(studentElectivesData.selected_electives) ? studentElectivesData.selected_electives : [];
      if (!selected.length) return rows;

      const progAll = Array.isArray(studentElectivesData.program_electives) ? studentElectivesData.program_electives : [];
      const openAll = Array.isArray(studentElectivesData.open_electives) ? studentElectivesData.open_electives : [];
      const selectedIds = new Set(selected.map(s => Number(s.subject_id)));
      const selectedCodes = new Set(selected.map(s => String(s.subject_code || s.code || '').toUpperCase()));

      const chosenProg = selected.find(s => s.elective_type === 'Program Elective') || null;
      const chosenOpen = selected.find(s => s.elective_type === 'Open Elective') || null;

      const progCodes = new Set(progAll.map(s => String(s.code || '').toUpperCase()));
      const openCodes = new Set(openAll.map(s => String(s.code || '').toUpperCase()));

      const hasExplicitChosenProg = chosenProg && rows.some(r =>
        Number(r.subject_id) === Number(chosenProg.subject_id) ||
        String(r.subject_code || '').toUpperCase() === String(chosenProg.subject_code || '').toUpperCase()
      );

      const out = [];
      for (const r of rows) {
        const code = String(r.subject_code || '').toUpperCase();
        const sid = Number(r.subject_id);
        const isUnchosenProg = chosenProg && (progCodes.has(code) || /HCI|HUMAN COMPUTER/i.test(r.subject_name || '')) && !selectedIds.has(sid) && !selectedCodes.has(code);
        const isUnchosenOpen = chosenOpen && openCodes.has(code) && !selectedIds.has(sid) && !selectedCodes.has(code);

        if (isUnchosenProg) {
          if (!hasExplicitChosenProg) {
            const isAds = String(chosenProg.subject_code || '').toUpperCase() === '22UISE521' || /ADS|ADVANCED DATA/i.test(chosenProg.subject_name || '');
            out.push({
              ...r,
              subject_id: chosenProg.subject_id,
              subject_code: chosenProg.subject_code,
              subject_name: chosenProg.subject_name,
              faculty_name: isAds ? (r.assistant_name || 'Prof. Arati Nayak') : (r.faculty_name || 'Assigned Faculty'),
              room_number: isAds ? 'Hall 32 (ADS)' : (r.room_number || 'Hall 32')
            });
          }
          continue;
        }
        if (isUnchosenOpen) continue;
        // If HCI student, clean room label
        if (chosenProg && code === '22UISE522') {
          out.push({ ...r, room_number: 'Hall 32 (HCI)' });
          continue;
        }
        out.push(r);
      }
      return out;
    }

    async function fetchEntries() {
      let res;
      if (state.role === 'faculty' || forceFacultyPersonal) {
        res = await api('/faculty/me/timetable').catch(() => ({ data: [] }));
        let rows = Array.isArray(res?.data) ? res.data : [];
        if (!rows.length) {
          const fb = await api('/timetable/faculty').catch(() => ({ data: [] }));
          rows = Array.isArray(fb?.data) ? fb.data : [];
        }
        return applyElectiveRulesToTimetable(rows);
      }
      if (state.role === 'hod') {
        res = await api(`/hod/timetable?semester=${encodeURIComponent(selSem)}&section=${encodeURIComponent(selSec)}`).catch(() => ({ data: [] }));
        return Array.isArray(res?.data) ? res.data : [];
      }
      res = await api(`/timetable?semester=${encodeURIComponent(selSem)}&section=${encodeURIComponent(selSec)}`).catch(() => ({ data: [] }));
      const raw = Array.isArray(res?.data) ? res.data : [];
      return applyElectiveRulesToTimetable(raw);
    }

    let tt = await fetchEntries();
    state.cache.timetable = tt;
    const isAdminOrHod = (state.role === 'hod' || state.role === 'admin') && !forceFacultyPersonal;

    if (!state.activeSemesters) {
      try {
        const termRes = await api('/auth/active-term').catch(() => null);
        state.activeSemesters = (termRes?.data?.semesters && termRes.data.semesters.length) ? termRes.data.semesters : [1, 3, 5, 7];
      } catch (_) {
        state.activeSemesters = [1, 3, 5, 7];
      }
    }

    const draw = () => {
      const dayKey = state.selectedDay.slice(0, 3).toLowerCase();
      let list = tt.filter(c => String(c.day_of_week || c.day || '').trim().toLowerCase().startsWith(dayKey));
      if (selBatch !== 'All') {
        list = list.filter(c => !c.batch || String(c.batch).toLowerCase() === 'all' || String(c.batch).toUpperCase() === selBatch);
      }

      const allowedSems = state.activeSemesters || [1, 3, 5, 7];
      if (!allowedSems.includes(Number(selSem))) selSem = allowedSems[0];

      el.main.innerHTML = `
        ${isAdminOrHod ? `
          <div class="m-card" style="display:grid; grid-template-columns:1fr 1fr; gap:10px; padding:12px;">
            <div>
              <label class="m-label">Semester</label>
              <select id="ttSemSel" class="m-select" style="padding:8px 10px;">
                ${allowedSems.map(s => `<option value="${s}" ${Number(selSem) === s ? 'selected' : ''}>Sem ${s}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="m-label">Section</label>
              <select id="ttSecSel" class="m-select" style="padding:8px 10px;">
                ${['A', 'B'].map(sc => `<option value="${sc}" ${String(selSec) === sc ? 'selected' : ''}>Section ${sc}</option>`).join('')}
              </select>
            </div>
          </div>
        ` : (state.role === 'student' ? `<div style="font-size:12px; font-weight:700; color:var(--ink-muted);">Semester ${esc(selSem)} &middot; Section ${esc(selSec)}</div>` : '')}
        <div class="day-strip">
          ${DAYS.map(d => `<button class="day-pill ${d === state.selectedDay ? 'active' : ''}" data-day="${d}">${DAY_SHORT[d]}</button>`).join('')}
        </div>
        <div class="seg-bar">
          ${['All', 'B1', 'B2', 'B3'].map(b => `<button class="seg-btn batch-btn ${selBatch === b ? 'active' : ''}" data-b="${b}">${b === 'All' ? 'All Batches' : 'Batch ' + b}</button>`).join('')}
        </div>
        <div class="card-list">
          ${list.length === 0
            ? `<div class="empty-state"><i class="bi bi-calendar-x"></i><p>No classes scheduled on ${state.selectedDay}.</p></div>`
            : list.map(renderClassCard).join('')}
        </div>
      `;

      el.main.querySelectorAll('.day-pill').forEach(b => {
        b.onclick = () => { state.selectedDay = b.getAttribute('data-day'); draw(); };
      });
      el.main.querySelectorAll('.batch-btn').forEach(b => {
        b.onclick = () => { selBatch = b.getAttribute('data-b'); draw(); };
      });

      const semEl = document.getElementById('ttSemSel');
      const secEl = document.getElementById('ttSecSel');
      if (semEl) {
        semEl.onchange = async (e) => {
          selSem = Number(e.target.value);
          state.cache.schedSem = selSem;
          renderSkeletons(3);
          tt = await fetchEntries();
          draw();
        };
      }
      if (secEl) {
        secEl.onchange = async (e) => {
          selSec = e.target.value;
          state.cache.schedSec = selSec;
          renderSkeletons(3);
          tt = await fetchEntries();
          draw();
        };
      }
    };
    draw();
  });

  // Shared Announcements View (with Publish button for HOD / Admin)
  registerView('shared:announcements', async () => {
    const endpoint = state.role === 'hod' ? '/hod/announcements' : '/notifications/announcements';
    const res = await api(endpoint).catch(() => ({ data: [] }));
    const anns = Array.isArray(res && res.data) ? res.data : [];
    const canPublish = state.role === 'hod' || state.role === 'admin';

    el.main.innerHTML = `
      ${canPublish ? `<button id="newAnnBtn" class="btn-primary-full"><i class="bi bi-megaphone-fill"></i> Publish Announcement</button>` : ''}
      <div class="card-list">
        ${anns.length === 0
          ? `<div class="empty-state"><i class="bi bi-megaphone"></i><p>No announcements yet.</p></div>`
          : anns.map((a, i) => `
              <div class="m-card clickable" data-ann="${i}">
                <div class="row-between">
                  <h4 class="card-title">${esc(a.title)}</h4>
                  <i class="bi bi-chevron-right" style="color:var(--ink-light)"></i>
                </div>
                <p class="card-meta">${formatDate(a.created_at)}</p>
              </div>
            `).join('')}
      </div>
    `;

    el.main.querySelectorAll('[data-ann]').forEach(c => {
      c.onclick = () => openAnnouncementSheet(anns[Number(c.getAttribute('data-ann'))]);
    });

    const pubBtn = document.getElementById('newAnnBtn');
    if (pubBtn) {
      pubBtn.onclick = () => {
        openSheet('Publish Circular', `
          <form id="pubAnnForm" class="m-form">
            <div><label class="m-label">Title</label><input class="m-input" id="annTitle" required placeholder="e.g. IA-2 Schedule Notice" /></div>
            <div>
              <label class="m-label">Target Audience</label>
              <select class="m-select" id="annAudience">
                <option value="all">All (Students &amp; Faculty)</option>
                <option value="faculty">Faculty Only</option>
                <option value="student">Students Only</option>
              </select>
            </div>
            <div><label class="m-label">Message</label><textarea class="m-textarea" id="annMsg" rows="4" required placeholder="Write the official circular..."></textarea></div>
            <button type="submit" class="btn-primary-full" id="annSubmitBtn">Publish Now</button>
          </form>
        `);
        document.getElementById('pubAnnForm').onsubmit = async (ev) => {
          ev.preventDefault();
          const btn = document.getElementById('annSubmitBtn');
          btn.disabled = true;
          try {
            await api('/hod/announcements', {
              method: 'POST',
              body: {
                title: document.getElementById('annTitle').value.trim(),
                target_audience: document.getElementById('annAudience').value,
                message: document.getElementById('annMsg').value.trim()
              }
            });
            closeSheet();
            showToast('Announcement published!');
            renderCurrentView(true);
          } catch (err) {
            showToast(err.message);
            btn.disabled = false;
          }
        };
      };
    }
  });

  // Shared Governance View (BoS / BoE / PBSA)
  registerView('shared:governance', async () => {
    const [bosRes, boeRes, pbsaRes] = await Promise.all([
      api('/governance/bos/meetings').catch(() => ({ data: [] })),
      api('/governance/boe/panels').catch(() => ({ data: [] })),
      api('/governance/pbsa/appraisals').catch(() => ({ data: [] }))
    ]);
    const bos = Array.isArray(bosRes?.data) ? bosRes.data : [];
    const boe = Array.isArray(boeRes?.data) ? boeRes.data : [];
    const pbsa = Array.isArray(pbsaRes?.data) ? pbsaRes.data : [];
    let sub = 'bos';

    const draw = () => {
      let cards = '';
      if (sub === 'bos') {
        cards = bos.length === 0
          ? `<div class="empty-state"><i class="bi bi-journal-check"></i><p>No BoS meetings recorded.</p></div>`
          : bos.map(m => `
              <div class="m-card">
                <div class="row-between">
                  <h4 class="card-title">${esc(m.title || m.meeting_title || 'BoS Meeting')}</h4>
                  <span class="pill pill-accent">${esc(m.academic_year || formatDate(m.meeting_date))}</span>
                </div>
                <p class="card-meta">${esc(m.agenda || m.summary || m.venue || 'Board of Studies proceedings')}</p>
              </div>
            `).join('');
      } else if (sub === 'boe') {
        cards = boe.length === 0
          ? `<div class="empty-state"><i class="bi bi-file-earmark-check"></i><p>No BoE panels found.</p></div>`
          : boe.map(p => `
              <div class="m-card">
                <div class="row-between">
                  <h4 class="card-title">${esc(p.panel_name || p.subject_name || p.title || 'BoE Panel')}</h4>
                  <span class="pill pill-neutral">${esc(p.academic_year || p.status || 'Active')}</span>
                </div>
                <p class="card-meta">${esc(p.chairperson || p.examiner_name || p.description || 'Autonomous Exam Body')}</p>
              </div>
            `).join('');
      } else {
        cards = pbsa.length === 0
          ? `<div class="empty-state"><i class="bi bi-award"></i><p>No PBSA appraisal records found.</p></div>`
          : pbsa.map(a => `
              <div class="m-card">
                <div class="row-between">
                  <h4 class="card-title">${esc(a.faculty_name || state.user?.name || 'PBSA Appraisal')}</h4>
                  <span class="pill pill-safe">${esc(a.status || a.grade || 'Active')}</span>
                </div>
                <p class="card-meta">AY ${esc(a.academic_year || '2025-26')} ${a.total_score != null ? `&middot; Score: ${a.total_score}` : ''}</p>
              </div>
            `).join('');
      }
      el.main.innerHTML = `
        <div class="seg-bar">
          <button class="seg-btn ${sub === 'bos' ? 'active' : ''}" data-s="bos">BoS (${bos.length})</button>
          <button class="seg-btn ${sub === 'boe' ? 'active' : ''}" data-s="boe">BoE (${boe.length})</button>
          <button class="seg-btn ${sub === 'pbsa' ? 'active' : ''}" data-s="pbsa">PBSA (${pbsa.length})</button>
        </div>
        <div class="card-list">${cards}</div>
      `;
      el.main.querySelectorAll('.seg-btn').forEach(b => { b.onclick = () => { sub = b.getAttribute('data-s'); draw(); }; });
    };
    draw();
  });

  // Shared MoUs View
  registerView('shared:mous', async () => {
    const res = await api('/mous').catch(() => ({ data: [] }));
    const list = Array.isArray(res?.data) ? res.data : [];
    el.main.innerHTML = `
      <div class="card-list">
        ${list.length === 0
          ? `<div class="empty-state"><i class="bi bi-handshake"></i><p>No department MoUs found.</p></div>`
          : list.map(m => `
              <div class="m-card">
                <div class="row-between">
                  <h4 class="card-title">${esc(m.organization_name || m.partner_name || m.title)}</h4>
                  <span class="pill ${String(m.status || 'Active').toLowerCase() === 'active' ? 'pill-safe' : 'pill-neutral'}">${esc(m.status || 'Active')}</span>
                </div>
                <p class="card-meta">${esc(m.purpose || m.scope || 'Industry Collaboration')} ${m.signed_date ? '&middot; ' + formatDate(m.signed_date) : ''}</p>
              </div>
            `).join('')}
      </div>
    `;
  });

  // Shared Incharge Department Reports Folders View (NAAC, NBA, BoS, BoE, etc. — Create Folder & Upload Files!)
  registerView('shared:reports', async () => {
    const res = await api('/incharge-reports/folders').catch(() => ({ data: [] }));
    const folders = Array.isArray(res?.data) ? res.data : [];
    const canManage = ['faculty', 'hod', 'admin'].includes(state.role);

    el.main.innerHTML = `
      ${canManage ? `<button id="newFolderBtn" class="btn-primary-full"><i class="bi bi-folder-plus"></i> Create Incharge Folder (NAAC / NBA / etc.)</button>` : ''}
      <div class="card-list">
        ${folders.length === 0
          ? `<div class="empty-state"><i class="bi bi-folder2-open"></i><p>No report folders available.</p></div>`
          : folders.map((f, i) => `
              <div class="m-card clickable" data-fidx="${i}">
                <div class="row-between">
                  <div>
                    <h4 class="card-title"><i class="bi bi-folder-fill" style="color:var(--accent); margin-right:6px;"></i>${esc(f.name)}</h4>
                    <p class="card-meta">${esc(f.incharge_role || 'Incharge')} &middot; ${f.file_count ?? 0} file(s)</p>
                  </div>
                  <i class="bi bi-chevron-right" style="color:var(--ink-light)"></i>
                </div>
              </div>
            `).join('')}
      </div>
    `;

    const nfBtn = document.getElementById('newFolderBtn');
    if (nfBtn) {
      nfBtn.onclick = () => {
        openSheet('Create Incharge Folder', `
          <form id="newFldForm" class="m-form">
            <div><label class="m-label">Folder Name</label><input class="m-input" id="fldName" required placeholder="e.g. NAAC Criterion 2 / NBA SAR" /></div>
            <div><label class="m-label">Incharge Role</label><input class="m-input" id="fldRole" required placeholder="e.g. NAAC Coordinator / NBA Incharge" /></div>
            <div><label class="m-label">Description</label><textarea class="m-textarea" id="fldDesc" rows="2" placeholder="Optional details..."></textarea></div>
            <button type="submit" class="btn-primary-full" id="fldSaveBtn">Create Folder</button>
          </form>
        `);
        document.getElementById('newFldForm').onsubmit = async (ev) => {
          ev.preventDefault();
          const b = document.getElementById('fldSaveBtn');
          b.disabled = true;
          try {
            await api('/incharge-reports/folders', {
              method: 'POST',
              body: {
                name: document.getElementById('fldName').value.trim(),
                incharge_role: document.getElementById('fldRole').value.trim(),
                description: document.getElementById('fldDesc').value.trim()
              }
            });
            closeSheet();
            showToast('Incharge folder created!');
            renderCurrentView(true);
          } catch (err) {
            showToast(err.message);
            b.disabled = false;
          }
        };
      };
    }

    el.main.querySelectorAll('[data-fidx]').forEach(c => {
      c.onclick = async () => {
        const folder = folders[Number(c.getAttribute('data-fidx'))];
        openSheet(folder.name, '<div class="spinner" style="margin:20px auto;"></div>');
        try {
          const fRes = await api(`/incharge-reports/folders/${folder.folder_id}/files`);
          const files = Array.isArray(fRes?.data) ? fRes.data : (Array.isArray(fRes?.files) ? fRes.files : []);
          el.sheetBody.innerHTML = `
            ${canManage ? `
              <form id="upFileForm" class="m-form" style="margin-bottom:14px; padding-bottom:14px; border-bottom:1px solid var(--border);">
                <div><label class="m-label">Document Title</label><input class="m-input" id="ufTitle" required placeholder="e.g. NAAC SSR Report 2026" /></div>
                <div><label class="m-label">Choose File (PDF / Doc / Excel)</label><input class="m-input" id="ufFile" type="file" required /></div>
                <button type="submit" class="btn-primary-full" id="ufBtn"><i class="bi bi-cloud-arrow-up"></i> Upload to ${esc(folder.name)}</button>
              </form>
            ` : ''}
            <div class="card-list">
              ${files.length === 0
                ? `<div class="empty-state"><i class="bi bi-file-earmark"></i><p>No files uploaded in this folder yet.</p></div>`
                : files.map(fl => `
                    <div class="m-card">
                      <h4 class="card-title">${esc(fl.title || fl.original_filename)}</h4>
                      <p class="card-meta">${esc(fl.uploaded_by_name || '')} &middot; ${formatDate(fl.uploaded_at)}</p>
                    </div>
                  `).join('')}
            </div>
          `;
          const uf = document.getElementById('upFileForm');
          if (uf) {
            uf.onsubmit = async (ev) => {
              ev.preventDefault();
              const b = document.getElementById('ufBtn');
              const fileInput = document.getElementById('ufFile');
              if (!fileInput.files || !fileInput.files[0]) return;
              b.disabled = true;
              try {
                const fd = new FormData();
                fd.append('title', document.getElementById('ufTitle').value.trim());
                fd.append('file', fileInput.files[0]);
                await api(`/incharge-reports/folders/${folder.folder_id}/files`, { method: 'POST', body: fd });
                closeSheet();
                showToast('File uploaded!');
                renderCurrentView(true);
              } catch (err) {
                showToast(err.message);
                b.disabled = false;
              }
            };
          }
        } catch (err) {
          el.sheetBody.innerHTML = `<div class="alert-box">${esc(err.message)}</div>`;
        }
      };
    });
  });

  // Shared Notifications View (All Roles)
  registerView('shared:notifications', async () => {
    const res = await api('/notifications/my-notifications').catch(() => ({ data: [] }));
    const list = Array.isArray(res?.data) ? res.data : [];
    el.main.innerHTML = `
      <div class="card-list">
        ${list.length === 0
          ? `<div class="empty-state"><i class="bi bi-bell-slash"></i><p>You're all caught up! No new notifications.</p></div>`
          : list.map(n => `
              <div class="m-card">
                <div class="row-between">
                  <h4 class="card-title">${esc(n.title || n.type || 'Notification')}</h4>
                  <span class="pill ${n.is_read ? 'pill-neutral' : 'pill-accent'}">${n.is_read ? 'Read' : 'New'}</span>
                </div>
                <p class="card-meta" style="margin-top:4px;">${esc(n.message || n.body || '')}</p>
                <p class="card-meta">${formatDate(n.created_at)}</p>
              </div>
            `).join('')}
      </div>
    `;
  });

  // Shared Audit Trail View (HOD & Admin)
  registerView('shared:audit', async () => {
    const res = await api('/audit').catch(() => ({ data: [] }));
    const logs = Array.isArray(res?.data) ? res.data : (Array.isArray(res?.logs) ? res.logs : []);
    el.main.innerHTML = `
      <div class="card-list">
        ${logs.length === 0
          ? `<div class="empty-state"><i class="bi bi-shield-check"></i><p>No audit log entries found.</p></div>`
          : logs.slice(0, 40).map(l => `
              <div class="m-card">
                <div class="row-between">
                  <h4 class="card-title">${esc(l.action || l.event_type || 'System Action')}</h4>
                  <span class="pill pill-neutral">${formatDate(l.created_at || l.timestamp)}</span>
                </div>
                <p class="card-meta">${esc(l.actor_name || l.user_id || 'System')} ${l.details ? '&middot; ' + esc(typeof l.details === 'string' ? l.details : JSON.stringify(l.details)).slice(0, 90) : ''}</p>
              </div>
            `).join('')}
      </div>
    `;
  });

  // Shared Profile & Edit View
  registerView('shared:profile', async () => {
    const res = await api('/auth/profile').catch(() => null);
    const p = (res && (res.data || res.user)) || state.user || {};
    const name = p.name || state.user?.name || 'User';

    el.main.innerHTML = `
      <div class="m-hero">
        <div class="m-hero-eyebrow">${esc(state.role.toUpperCase())} ACCOUNT</div>
        <h2>${esc(name)}</h2>
        <p>${esc(p.email || state.user?.email || 'SDMCET Dept. of ISE')}</p>
      </div>

      <div class="m-card">
        <div class="info-row"><span>ID / USN</span><strong>${esc(p.faculty_id || p.roll_number || p.usn || state.user?.identifier || '—')}</strong></div>
        ${p.designation ? `<div class="info-row"><span>Designation</span><strong>${esc(p.designation)}</strong></div>` : ''}
        ${p.semester ? `<div class="info-row"><span>Semester</span><strong>Sem ${esc(p.semester)} (${esc(p.section || 'A')})</strong></div>` : ''}
        <div class="info-row"><span>Department</span><strong>${esc(p.department || 'Information Science & Engg.')}</strong></div>
        <div class="info-row"><span>Phone</span><strong>${esc(p.phone || '—')}</strong></div>
        <div class="info-row"><span>Server</span><strong style="color:#065F46;">Live Cloud (Neon DB)</strong></div>
      </div>

      <button id="editProfileBtn" class="btn-outline-full"><i class="bi bi-pencil"></i> Edit Contact Info</button>
      <button id="signOutBtn" class="btn-danger-full"><i class="bi bi-box-arrow-right"></i> Sign Out</button>
    `;

    document.getElementById('signOutBtn').onclick = () => signOut('Signed out');
    document.getElementById('editProfileBtn').onclick = () => {
      openSheet('Update Contact Info', `
        <form id="editProfForm" class="m-form">
          <div><label class="m-label">Email</label><input class="m-input" id="profEmail" type="email" value="${esc(p.email || '')}" /></div>
          <div><label class="m-label">Phone</label><input class="m-input" id="profPhone" type="tel" value="${esc(p.phone || '')}" /></div>
          <button type="submit" class="btn-primary-full" id="saveProfBtn">Save Changes</button>
        </form>
      `);
      document.getElementById('editProfForm').onsubmit = async (ev) => {
        ev.preventDefault();
        const btn = document.getElementById('saveProfBtn');
        btn.disabled = true;
        try {
          await api('/auth/profile', {
            method: 'PUT',
            body: {
              email: document.getElementById('profEmail').value.trim(),
              phone: document.getElementById('profPhone').value.trim()
            }
          });
          closeSheet();
          showToast('Profile updated!');
          renderCurrentView(true);
        } catch (err) {
          showToast(err.message);
          btn.disabled = false;
        }
      };
    };
  });

  // =========================================================
  // LOGIN & BOOT
  // =========================================================
  el.togglePwdBtn.onclick = () => {
    const isPwd = el.loginPwd.type === 'password';
    el.loginPwd.type = isPwd ? 'text' : 'password';
    el.togglePwdBtn.innerHTML = isPwd ? '<i class="bi bi-eye-slash"></i>' : '<i class="bi bi-eye"></i>';
  };

  const mForgotBtn = document.getElementById('mobileForgotPwdBtn');
  if (mForgotBtn) {
    mForgotBtn.onclick = () => {
      const prefill = (el.loginId && el.loginId.value) ? el.loginId.value.trim() : '';
      openSheet('Reset Password via Email OTP', `
        <form id="mFpReqForm" class="m-form">
          <p class="card-meta" style="margin:0 0 8px;">Enter your User ID, USN, or Email. We will send a 6-digit OTP to your registered email.</p>
          <div><label class="m-label">User ID / USN / Email</label><input class="m-input" id="mFpId" value="${esc(prefill)}" placeholder="Enter User ID, USN, or Email" required /></div>
          <button type="submit" class="btn-primary-full" id="mFpSendBtn">Send OTP to Email</button>
        </form>
        <form id="mFpVerForm" class="m-form hidden">
          <p class="card-meta" id="mFpHint" style="margin:0 0 8px;">Enter the 6-digit OTP and set your new password.</p>
          <div><label class="m-label">6-Digit OTP</label><input class="m-input" id="mFpOtp" maxlength="6" inputmode="numeric" placeholder="Enter 6-digit OTP" required /></div>
          <div><label class="m-label">New Password</label><input class="m-input" id="mFpPwd" type="password" minlength="6" placeholder="Minimum 6 characters" required /></div>
          <div><label class="m-label">Confirm Password</label><input class="m-input" id="mFpPwd2" type="password" minlength="6" placeholder="Re-enter new password" required /></div>
          <button type="submit" class="btn-primary-full" id="mFpResetBtn">Verify OTP &amp; Reset Password</button>
        </form>
      `);
      let savedId = prefill;
      document.getElementById('mFpReqForm').onsubmit = async (ev) => {
        ev.preventDefault();
        savedId = document.getElementById('mFpId').value.trim();
        const b = document.getElementById('mFpSendBtn');
        b.disabled = true;
        b.textContent = 'Sending OTP...';
        try {
          const r = await api('/auth/forgot-password', { method: 'POST', body: { identifier: savedId } });
          document.getElementById('mFpHint').textContent = r.message || 'OTP sent to your registered email.';
          document.getElementById('mFpReqForm').classList.add('hidden');
          document.getElementById('mFpVerForm').classList.remove('hidden');
          showToast('OTP sent to your email!');
        } catch (err) {
          showToast(err.message);
          b.disabled = false;
          b.textContent = 'Send OTP to Email';
        }
      };
      document.getElementById('mFpVerForm').onsubmit = async (ev) => {
        ev.preventDefault();
        const otp = document.getElementById('mFpOtp').value.trim();
        const p1 = document.getElementById('mFpPwd').value;
        const p2 = document.getElementById('mFpPwd2').value;
        if (p1 !== p2) { showToast('Passwords do not match'); return; }
        const b = document.getElementById('mFpResetBtn');
        b.disabled = true;
        b.textContent = 'Resetting...';
        try {
          await api('/auth/reset-password', { method: 'POST', body: { identifier: savedId, otp, new_password: p1 } });
          closeSheet();
          if (el.loginId) el.loginId.value = savedId;
          if (el.loginPwd) el.loginPwd.value = '';
          showToast('Password updated! Please sign in.');
        } catch (err) {
          showToast(err.message);
          b.disabled = false;
          b.textContent = 'Verify OTP & Reset Password';
        }
      };
    };
  }

  el.loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const identifier = el.loginId.value.trim();
    const password = el.loginPwd.value;
    if (!identifier || !password) return;

    el.loginErr.classList.add('hidden');
    el.loginBtn.disabled = true;
    el.loginBtnLabel.textContent = 'Signing in...';
    const wakeTimer = setTimeout(() => { el.loginBtnLabel.textContent = 'Waking up server...'; }, 4000);

    try {
      const res = await api('/auth/login', {
        method: 'POST',
        body: { identifier, password, email: identifier }
      });
      clearTimeout(wakeTimer);
      if (!res || !res.success || !res.token) {
        throw new Error((res && res.message) || 'Invalid credentials');
      }
      saveSession(res.token, res.user || { role: res.role || 'student', name: identifier });
      el.loginPwd.value = '';
      enterApp();
    } catch (err) {
      clearTimeout(wakeTimer);
      el.loginErr.textContent = err.message || 'Sign in failed. Check your credentials.';
      el.loginErr.classList.remove('hidden');
    } finally {
      el.loginBtn.disabled = false;
      el.loginBtnLabel.textContent = 'Sign In';
    }
  });

  el.backBtn.onclick = goBack;
  el.refreshBtn.onclick = () => renderCurrentView(true);
  if (el.topSignOutBtn) {
    el.topSignOutBtn.onclick = () => {
      openSheet('Sign Out', `
        <p style="margin:0 0 16px; color:var(--ink-muted);">Are you sure you want to sign out of WorkSphere?</p>
        <div style="display:flex; flex-direction:column; gap:10px;">
          <button id="confirmTopSignOut" class="btn-danger-full"><i class="bi bi-box-arrow-right"></i> Yes, Sign Out</button>
          <button id="cancelTopSignOut" class="btn-outline-full">Cancel</button>
        </div>
      `);
      document.getElementById('confirmTopSignOut').onclick = () => { closeSheet(); signOut('Signed out'); };
      document.getElementById('cancelTopSignOut').onclick = closeSheet;
    };
  }
  el.sheetCloseBtn.onclick = closeSheet;
  el.sheetBackdrop.onclick = (e) => { if (e.target === el.sheetBackdrop) closeSheet(); };

  function enterApp() {
    document.body.setAttribute('data-role', state.role || 'faculty');
    const tabs = getTabsForRole(state.role);
    state.tab = tabs[0].id;
    state.subView = null;
    showScreen('app');
    renderNav();
    renderCurrentView(true);
  }

  function boot() {
    fetch(`${API_BASE}/health`).catch(() => {});

    // Handle Android hardware back button natively via Capacitor App plugin
    try {
      const CapApp = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
      if (CapApp && typeof CapApp.addListener === 'function') {
        CapApp.addListener('backButton', () => {
          if (!el.sheetBackdrop.classList.contains('hidden')) {
            closeSheet();
            return;
          }
          if (state.subView) {
            goBack();
            return;
          }
          const tabs = getTabsForRole(state.role);
          if (tabs.length && state.tab !== tabs[0].id) {
            switchTab(tabs[0].id);
            return;
          }
          CapApp.exitApp();
        });
      }
    } catch (_) {}

    if (state.token && state.user) enterApp();
    else showScreen('login');
  }

  window.WSApp = {
    state, el, api, esc, formatDate, getTodayDayName, getGreeting, firstName,
    showToast, openSheet, closeSheet, registerView, openView, goBack, switchTab,
    renderCurrentView, renderClassCard, openAnnouncementSheet, signOut, boot
  };
})();
