/**
 * WorkSphere Mobile — Faculty Role Screens
 */
(function () {
  const { state, el, api, esc, formatDate, getTodayDayName, getGreeting, showToast, openSheet, closeSheet, registerView, openView, switchTab, renderCurrentView, renderClassCard, openAnnouncementSheet } = window.WSApp;

  async function getFacultyOverview(force = false) {
    if (!force && state.cache.facultyOverview) return state.cache.facultyOverview;
    const res = await api('/faculty/me/overview');
    state.cache.facultyOverview = (res && res.data) ? res.data : (res || {});
    return state.cache.facultyOverview;
  }

  // Strictly return ONLY subjects handled by the logged-in faculty/HOD (never all department subjects)
  async function getFacultySubjects(force = false) {
    if (!force && state.cache.facultySubjects) return state.cache.facultySubjects;
    let res = await api('/faculty/me/subjects').catch(() => ({ data: [] }));
    let list = Array.isArray(res?.data) ? res.data : [];
    if (!list.length) {
      const allocRes = await api('/faculty/me/allocations').catch(() => ({ data: [] }));
      list = Array.isArray(allocRes?.data) ? allocRes.data : [];
    }
    state.cache.facultySubjects = list;
    return list;
  }

  async function getFacultyMentees(force = false) {
    if (!force && state.cache.facultyMentees) return state.cache.facultyMentees;
    const res = await api('/faculty/me/mentees').catch(() => ({ data: [] }));
    const list = Array.isArray(res?.data) ? res.data : [];
    state.cache.facultyMentees = list;
    return list;
  }

  // 1. Faculty Home
  registerView('faculty:home', async ({ force }) => {
    const [data, ttRes, mentees] = await Promise.all([
      getFacultyOverview(force),
      api('/faculty/me/timetable').catch(() => ({ data: [] })),
      getFacultyMentees(force)
    ]);
    let tt = Array.isArray(ttRes?.data) ? ttRes.data : [];
    const uid = String(state.user?.identifier || state.user?.faculty_id || '').toUpperCase();
    const uname = String(state.user?.name || '').toLowerCase();
    if (uid === 'ISDT32' || uname.includes('arati')) {
      tt = tt.map(r => String(r.subject_code || '').toUpperCase() === '22UISE522'
        ? { ...r, subject_code: '22UISE521', subject_name: 'Advanced Data Structures (ADS)', faculty_name: r.assistant_name || 'Prof. Arati Nayak', room_number: 'Hall 32 (ADS)' }
        : r);
    }
    state.cache.timetable = tt;
    const p = data.profile || state.user || {};
    const kpis = data.kpis || {};
    const today = getTodayDayName();
    const dayKey = today.slice(0, 3).toLowerCase();
    const todayClasses = tt.filter(c => String(c.day_of_week || c.day || '').trim().toLowerCase().startsWith(dayKey));

    el.main.innerHTML = `
      <div class="m-hero">
        <div class="m-hero-eyebrow">${esc(p.faculty_id || 'Faculty Desk')} &middot; ${esc(p.designation || 'Faculty')}</div>
        <h2>${getGreeting()}, ${esc(p.name || state.user?.name || 'Faculty')}</h2>
        <p>${todayClasses.length} class${todayClasses.length === 1 ? '' : 'es'} scheduled for ${today}</p>
      </div>

      <div class="quick-chips">
        <button class="q-chip" data-go="faculty:attendance" data-t="Mark Attendance"><i class="bi bi-calendar2-check-fill"></i> Attendance</button>
        <button class="q-chip" data-go="faculty:cie" data-t="Enter CIE Marks"><i class="bi bi-pencil-square"></i> CIE Marks</button>
        <button class="q-chip" data-go="faculty:mentees" data-t="My Mentees"><i class="bi bi-people-fill"></i> Mentees (${mentees.length})</button>
        <button class="q-chip" data-go="faculty:eligibility" data-t="At-Risk Students"><i class="bi bi-exclamation-triangle-fill"></i> Eligibility</button>
        <button class="q-chip" data-go="faculty:concessions" data-t="Concessions"><i class="bi bi-heart-pulse-fill"></i> Concessions</button>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Today</span><i class="bi bi-calendar3" style="color:var(--accent)"></i></div>
          <div class="kpi-val">${todayClasses.length}</div>
          <div class="kpi-sub">Teaching slots</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Subjects</span><i class="bi bi-journal-bookmark" style="color:var(--accent)"></i></div>
          <div class="kpi-val">${kpis.allocated_subjects_count ?? (data.allocated_subjects || []).length}</div>
          <div class="kpi-sub">Active term</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Responsibilities</span><i class="bi bi-award" style="color:#92400E"></i></div>
          <div class="kpi-val">6</div>
          <div class="kpi-sub">ISE Committees</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Mentees</span><i class="bi bi-people" style="color:#065F46"></i></div>
          <div class="kpi-val">${mentees.length || kpis.mentees_count || 0}</div>
          <div class="kpi-sub">Assigned roster</div>
        </div>
      </div>

      <div>
        <div class="section-head">
          <h3 class="section-title">Today's Schedule (${today})</h3>
          <button class="section-link" id="goSchedBtn">Full Week &rarr;</button>
        </div>
        <div class="card-list">
          ${todayClasses.length === 0
            ? `<div class="empty-state"><i class="bi bi-calendar-check"></i><p>No classes scheduled for ${today}.</p></div>`
            : todayClasses.map(renderClassCard).join('')}
        </div>
      </div>
    `;

    document.getElementById('goSchedBtn').onclick = () => switchTab('shared:schedule');
    el.main.querySelectorAll('[data-go]').forEach(b => {
      b.onclick = () => openView(b.getAttribute('data-go'), b.getAttribute('data-t'));
    });
  });

  const DEPT_RESPONSIBILITIES = [
    { id: 'chairman-all-committees', role: 'Chairman — All Committees (BoE, BoS, DUGC, IQAC)', faculty: 'Dr. Jagadeesh D. Pujari', keys: ['jagadeesh', 'pujari', 'hod'], defaultNotify: false, scope: 'Ex-officio Chairman of Board of Examinations (BoE), Board of Studies (BoS), DUGC, IQAC & all departmental committees.', duties: ['Chairs BoS meetings for curriculum & syllabus updates', 'Chairs BoE panels for exam moderation & results', 'Presides over DUGC UG reviews & petitions', 'Oversees IQAC audits, NAAC/NBA & governance'] },
    { id: 'ia-timetable-coordinator', role: 'IA Timetable Coordinator', faculty: 'Dr. Deepa Kalasad', keys: ['deepa', 'kalasad', 'bendigeri'], defaultNotify: true, scope: 'Schedules IA-1, IA-2 & IA-3 timetables, seating allotments, and faculty invigilation rosters.', duties: ['Prepares IA-1, IA-2 & IA-3 timetables for all semesters', 'Coordinates seating plans & invigilation rosters', 'Publishes official IA timetables to students (notifies students)', 'Coordinates makeup test schedules'] },
    { id: 'student-achievement-varsha', role: 'Student Achievement Coordinator', faculty: 'Dr. Varsha S. Jadhav', keys: ['varsha', 'jadhav', 'isdt24'], defaultNotify: true, scope: 'Coordinates student achievements across hackathons, competitions, publications & awards.', duties: ['Tracks verified hackathon, coding & project expo awards', 'Logs student papers & NPTEL/MOOC certifications', 'Publishes achievement circulars to students', 'Compiles NBA Criteria 4 student achievement dossiers'] },
    { id: 'student-achievement-tanweer', role: 'Student Achievement, Placement & Mentor Coordinator', faculty: 'Prof. Tanweer Ahmed', keys: ['tanweer', 'ahmed', 'isdt16'], defaultNotify: true, scope: 'Co-coordinates student achievements along with departmental placements and mentor allocation.', duties: ['Co-coordinates student achievement records & honors', 'Manages placement drives, offers & internships', 'Coordinates Mentor-Mentee allocation across semesters', 'Publishes placement & achievement notices to students'] },
    { id: 'dugc-coordinator', role: 'DUGC Coordinator', faculty: 'Dr. Pushpalata S. Nikkam', keys: ['pushpalata', 'pushpalatha', 'nikkam'], defaultNotify: false, scope: 'Coordinates Department Under Graduate Committee (DUGC) meetings, curriculum & academic progression.', duties: ['Convenes & documents DUGC meetings & resolutions', 'Reviews UG course registrations & electives', 'Evaluates attendance/CIE review cases', 'Maintains internal DUGC minutes & compliance files'] },
    { id: 'boe-iqac-coordinator', role: 'BoE & IQAC Coordinator', faculty: 'Dr. Anita Dixit', keys: ['anita', 'dixit'], defaultNotify: false, scope: 'Coordinates Board of Examinations (BoE) scrutiny/moderation and IQAC academic quality audits.', duties: ['Coordinates BoE QP scrutiny & external panels', 'Leads IQAC academic audits & CO-PO checks', 'Prepares NAAC/NBA quality documentation', 'Archives confidential BoE & IQAC internal records'] }
  ];

  async function openResponsibilitySheet(resp) {
    openSheet(resp.role, '<div class="spinner" style="margin:24px auto;"></div>');
    let docs = [];
    try {
      const res = await api(`/responsibilities/${encodeURIComponent(resp.id)}/documents`);
      docs = Array.isArray(res?.data) ? res.data : [];
    } catch (_) {}

    const userHay = `${state.user?.name || ''} ${state.user?.identifier || ''} ${state.user?.email || ''}`.toLowerCase();
    const role = String(state.user?.role || '').toLowerCase();
    const canUploadHere = role === 'hod' || role === 'admin' || (resp.keys || []).some(k => userHay.includes(k));

    const renderSheet = () => {
      el.sheetBody.innerHTML = `
        <div class="m-card" style="margin-bottom:10px; background:var(--bg);">
          <div style="font-weight:800; font-size:13px; color:var(--primary);">${esc(resp.faculty)}</div>
          <p style="font-size:12px; color:var(--ink-muted); margin:4px 0 8px;">${esc(resp.scope)}</p>
          <ul style="margin:0; padding-left:18px; font-size:11.5px; color:var(--ink); line-height:1.55;">
            ${(resp.duties || []).map(d => `<li>${esc(d)}</li>`).join('')}
          </ul>
        </div>

        <div style="font-size:11px; font-weight:800; text-transform:uppercase; color:var(--ink-muted); margin:10px 0 6px;">Uploaded Documents (${docs.length})</div>
        ${docs.length === 0
          ? `<div class="m-card" style="font-size:12px; color:var(--ink-muted); margin-bottom:12px;">No documents uploaded yet.</div>`
          : `<div style="display:flex; flex-direction:column; gap:6px; margin-bottom:12px;">
              ${docs.map(d => `
                <div class="m-card" style="padding:8px 10px;">
                  <div class="row-between">
                    <div style="min-width:0; flex:1;">
                      <div style="font-weight:700; font-size:12.5px;">${esc(d.title)}</div>
                      <div style="font-size:11px; color:var(--ink-muted);">${esc(d.file_name || '')} &middot; ${d.notify_students ? 'Notified Students' : 'Dept Only'}</div>
                    </div>
                    <a href="${API_BASE.replace(/\/api$/, '')}${esc(d.file_path)}" target="_blank" class="pill pill-accent" style="text-decoration:none;">Open</a>
                  </div>
                </div>
              `).join('')}
            </div>`
        }

        ${canUploadHere ? `
          <div style="font-size:11px; font-weight:800; text-transform:uppercase; color:var(--ink-muted); margin:10px 0 6px;">Upload Document (Any Format)</div>
          <form id="mRespUpForm" class="m-form" style="margin-bottom:14px;">
            <div><input class="m-input" id="mRespTitle" type="text" required placeholder="Document Title (e.g., IA-2 Timetable)" /></div>
            <div><input class="m-input" id="mRespFile" type="file" required /></div>
            <div>
              <select class="m-select" id="mRespMode">
                <option value="student_notice" ${resp.defaultNotify ? 'selected' : ''}>Student-Facing (Notify Students)</option>
                <option value="departmental" ${!resp.defaultNotify ? 'selected' : ''}>Departmental Only (Do NOT Notify Students)</option>
              </select>
            </div>
            <button type="submit" class="btn-primary-full" id="mRespUpBtn">Upload Document</button>
          </form>

          <div style="font-size:11px; font-weight:800; text-transform:uppercase; color:var(--ink-muted); margin:10px 0 6px;">Publish Notification</div>
          <form id="mRespNotifForm" class="m-form">
            <div><input class="m-input" id="mNotifTitle" type="text" required placeholder="Notification Title" /></div>
            <div>
              <select class="m-select" id="mNotifAud">
                <option value="Students">Students Only</option>
                <option value="Faculty">Faculty Only</option>
                <option value="All">All (Students & Faculty)</option>
              </select>
            </div>
            <div><textarea class="m-textarea" id="mNotifBody" rows="3" required placeholder="Notification message..."></textarea></div>
            <button type="submit" class="btn-primary-full" id="mNotifBtn" style="background:#047857;">Publish Notification</button>
          </form>
        ` : `
          <div class="m-card" style="font-size:11.5px; color:var(--ink-muted); margin-bottom:12px; background:var(--bg);">
            <i class="bi bi-lock"></i> Uploads and committee notifications here are restricted to <strong>${esc(resp.faculty)}</strong> (and HOD).
          </div>
        `}
      `;

      const upForm = document.getElementById('mRespUpForm');
      if (upForm) upForm.onsubmit = async (ev) => {
        ev.preventDefault();
        const btn = document.getElementById('mRespUpBtn');
        const fileEl = document.getElementById('mRespFile');
        if (!fileEl.files || !fileEl.files[0]) return;
        btn.disabled = true;
        try {
          const fd = new FormData();
          const mode = document.getElementById('mRespMode').value;
          fd.append('title', document.getElementById('mRespTitle').value.trim());
          fd.append('doc_type', mode);
          fd.append('notify_students', mode === 'student_notice' ? 'true' : 'false');
          fd.append('responsibility_title', resp.role);
          fd.append('document', fileEl.files[0]);
          const res = await fetch(`${API_BASE}/responsibilities/${encodeURIComponent(resp.id)}/documents`, {
            method: 'POST',
            headers: state.token ? { 'Authorization': `Bearer ${state.token}` } : {},
            body: fd
          });
          const data = await res.json();
          if (!res.ok || !data.success) throw new Error(data.message || 'Upload failed');
          showToast(data.message || 'Uploaded!');
          const fresh = await api(`/responsibilities/${encodeURIComponent(resp.id)}/documents`).catch(() => ({ data: docs }));
          docs = Array.isArray(fresh?.data) ? fresh.data : docs;
          renderSheet();
        } catch (err) {
          showToast(err.message);
          btn.disabled = false;
        }
      };

      const notifForm = document.getElementById('mRespNotifForm');
      if (notifForm) notifForm.onsubmit = async (ev) => {
        ev.preventDefault();
        const btn = document.getElementById('mNotifBtn');
        btn.disabled = true;
        try {
          const fd = new FormData();
          fd.append('title', document.getElementById('mNotifTitle').value.trim());
          fd.append('message', document.getElementById('mNotifBody').value.trim());
          fd.append('target_audience', document.getElementById('mNotifAud').value);
          fd.append('responsibility_title', resp.role);
          const res = await fetch(`${API_BASE}/responsibilities/${encodeURIComponent(resp.id)}/notify`, {
            method: 'POST',
            headers: state.token ? { 'Authorization': `Bearer ${state.token}` } : {},
            body: fd
          });
          const data = await res.json();
          if (!res.ok || !data.success) throw new Error(data.message || 'Publish failed');
          showToast(data.message || 'Notification published!');
          document.getElementById('mRespNotifForm').reset();
          btn.disabled = false;
        } catch (err) {
          showToast(err.message);
          btn.disabled = false;
        }
      };
    };
    renderSheet();
  }

  // Shared Mentee Profile Sheet (opens when tapping any mentee's name)
  async function openMenteeProfileSheet(usn, name) {
    openSheet(`Student Profile: ${name || usn}`, '<div class="spinner" style="margin:24px auto;"></div>');
    try {
      const [profRes, detRes] = await Promise.all([
        api(`/faculty/me/mentees/${encodeURIComponent(usn)}`).catch(() => ({ data: {} })),
        api(`/faculty/me/mentees/${encodeURIComponent(usn)}/mentorship-details`).catch(() => ({ data: {} }))
      ]);
      const p = profRes?.data || {};
      const st = p.student || p || {};
      const det = detRes?.data || {};
      const courses = Array.isArray(p.academic_breakdown) ? p.academic_breakdown : [];
      el.sheetBody.innerHTML = `
        <div class="m-card" style="margin-bottom:10px; background:var(--bg);">
          <div style="font-weight:800; font-size:15px; color:var(--ink);">${esc(st.name || name || usn)}</div>
          <div style="font-size:12px; color:var(--ink-muted); margin-top:2px;">
            ${esc(st.usn || usn)} &middot; Sem ${esc(st.semester || '—')} (${esc(st.section || 'A')})
          </div>
          <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:8px; margin-top:10px; text-align:center;">
            <div style="background:#fff; padding:6px; border-radius:8px; border:1px solid var(--line);">
              <div style="font-size:10px; color:var(--ink-muted);">CGPA</div>
              <div style="font-weight:800; color:var(--primary);">${st.cgpa != null ? Number(st.cgpa).toFixed(2) : '—'}</div>
            </div>
            <div style="background:#fff; padding:6px; border-radius:8px; border:1px solid var(--line);">
              <div style="font-size:10px; color:var(--ink-muted);">Email</div>
              <div style="font-size:10px; font-weight:700; overflow:hidden; text-overflow:ellipsis;">${esc(st.email || '—')}</div>
            </div>
            <div style="background:#fff; padding:6px; border-radius:8px; border:1px solid var(--line);">
              <div style="font-size:10px; color:var(--ink-muted);">Phone</div>
              <div style="font-size:11px; font-weight:700;">${esc(st.phone || det.student_phone || '—')}</div>
            </div>
          </div>
          ${(det.father_name || det.father_contact || det.mother_contact) ? `
            <div style="font-size:11.5px; color:var(--ink-muted); margin-top:8px; padding-top:8px; border-top:1px dashed var(--line);">
              ${det.father_name ? `<strong>Father:</strong> ${esc(det.father_name)} (${esc(det.father_contact || '—')})<br/>` : ''}
              ${det.mother_name ? `<strong>Mother:</strong> ${esc(det.mother_name)} (${esc(det.mother_contact || '—')})` : ''}
            </div>
          ` : ''}
        </div>
        ${courses.length > 0 ? `
          <div style="font-size:11px; font-weight:800; text-transform:uppercase; color:var(--ink-muted); margin:10px 0 6px;">Academic Performance</div>
          <div style="display:flex; flex-direction:column; gap:6px; margin-bottom:12px;">
            ${courses.map(c => `
              <div class="m-card" style="padding:8px 10px;">
                <div class="row-between">
                  <div style="min-width:0;">
                    <div style="font-weight:700; font-size:12.5px;">${esc(c.course_name || c.subject_name || c.course_code)}</div>
                    <div style="font-size:11px; color:var(--ink-muted);">${esc(c.course_code || '')} &middot; Att: ${Number(c.attendance_percentage || 0).toFixed(1)}% &middot; CIE: ${Number(c.calculated_cie || 0).toFixed(1)}/50</div>
                  </div>
                  <span class="pill ${String(c.eligibility_status || '').toLowerCase().includes('detain') ? 'pill-danger' : 'pill-safe'}">${esc(c.eligibility_status || 'Eligible')}</span>
                </div>
              </div>
            `).join('')}
          </div>
        ` : ''}
        <div class="btn-row">
          <button class="btn-sm primary" id="mpMsgParentBtn"><i class="bi bi-chat-dots"></i> Message Parent</button>
          <button class="btn-sm" id="mpCloseBtn">Close</button>
        </div>
      `;
      const mpBtn = document.getElementById('mpMsgParentBtn');
      if (mpBtn) mpBtn.onclick = () => openParentMessageSheet(usn, st.name || name);
      const clBtn = document.getElementById('mpCloseBtn');
      if (clBtn) clBtn.onclick = () => closeSheet();
    } catch (err) {
      el.sheetBody.innerHTML = `<div class="empty-state"><p>${esc(err.message || 'Could not load student profile.')}</p></div>`;
    }
  }

  // 2. Faculty Work Tab (Responsibilities / Live Mentees / Notices)
  registerView('faculty:work', async ({ force }) => {
    const [overview, mentees, annRes] = await Promise.all([
      getFacultyOverview(force),
      getFacultyMentees(force),
      api('/faculty/me/announcements').catch(() => api('/notifications/announcements').catch(() => ({ data: [] })))
    ]);
    const tasks = overview.assigned_tasks || [];
    const anns = Array.isArray(annRes?.data) ? annRes.data : [];
    const userHay = `${state.user?.name || ''} ${state.user?.identifier || ''} ${state.user?.role || ''}`.toLowerCase();
    let sub = 'tasks';
    let q = '';

    const draw = () => {
      let body = '';
      if (sub === 'tasks') {
        const respHtml = DEPT_RESPONSIBILITIES.map((r, ridx) => {
          const isMine = r.keys.some(k => userHay.includes(k));
          return `
            <div class="m-card clickable resp-card-tap" data-ridx="${ridx}" style="${isMine ? 'border-left:4px solid var(--primary); background:#FFFCF7;' : ''}">
              <div class="row-between">
                <div>
                  <h4 class="card-title">${esc(r.role)}</h4>
                  <p class="card-meta" style="font-weight:700; color:var(--primary);">${esc(r.faculty)}</p>
                </div>
                ${isMine ? '<span class="pill pill-safe">Your Role</span>' : '<i class="bi bi-chevron-right" style="color:var(--ink-light)"></i>'}
              </div>
              <p class="card-meta" style="margin-top:4px;">${esc(r.scope)}</p>
              <div style="font-size:11px; color:var(--primary); font-weight:700; margin-top:6px;"><i class="bi ${isMine ? 'bi-cloud-arrow-up' : 'bi-eye'}"></i> ${isMine ? 'Tap to manage, upload & notify' : 'Tap to view duties & documents'}</div>
            </div>
          `;
        }).join('');
        const delivHtml = tasks.length > 0 ? `
          <div style="font-size:11px; font-weight:800; text-transform:uppercase; color:var(--ink-muted); margin:10px 0 6px;">Assigned Deliverables</div>
          ${tasks.map((t, i) => {
            const st = t.status || 'Pending';
            const cls = st === 'Completed' ? 'pill-safe' : st === 'In Progress' ? 'pill-accent' : 'pill-warn';
            return `
              <div class="m-card clickable" data-tidx="${i}">
                <div class="row-between">
                  <div>
                    <h4 class="card-title">${esc(t.title || t.description || 'Deliverable')}</h4>
                    <p class="card-meta">Due: ${formatDate(t.due_date)} ${t.priority ? '&middot; ' + esc(t.priority) : ''}</p>
                  </div>
                  <span class="pill ${cls}">${esc(st)}</span>
                </div>
              </div>
            `;
          }).join('')}
        ` : '';
        body = respHtml + delivHtml;
      } else if (sub === 'mentees') {
        const filtered = q ? mentees.filter(m => `${m.name} ${m.roll_number || m.usn}`.toLowerCase().includes(q.toLowerCase())) : mentees;
        body = `
          <div class="search-bar">
            <i class="bi bi-search"></i>
            <input id="mSearch" type="search" placeholder="Search mentee by name or USN..." value="${esc(q)}" />
          </div>
          ${filtered.length === 0
            ? `<div class="empty-state"><i class="bi bi-people"></i><p>No mentees found.</p></div>`
            : filtered.map((m, i) => `
                <div class="m-card">
                  <div class="row-between">
                    <div class="mentee-prof-tap" data-usn="${esc(m.usn || m.roll_number)}" data-name="${esc(m.name)}" style="cursor:pointer; flex:1;">
                      <h4 class="card-title" style="color:var(--primary); text-decoration:underline; text-underline-offset:2px;">${esc(m.name)} <i class="bi bi-box-arrow-up-right" style="font-size:11px;"></i></h4>
                      <p class="card-meta">${esc(m.roll_number || m.usn || '')} &middot; Sem ${esc(m.semester || '—')}</p>
                    </div>
                    ${m.phone ? `<a href="tel:${esc(m.phone)}" class="pill pill-accent" style="text-decoration:none;"><i class="bi bi-telephone"></i> Call</a>` : ''}
                  </div>
                  <div class="btn-row">
                    <button class="btn-sm primary remark-btn" data-usn="${esc(m.usn || m.roll_number)}" data-name="${esc(m.name)}"><i class="bi bi-journal-plus"></i> Log / Remark</button>
                    <button class="btn-sm work-par-btn" data-usn="${esc(m.usn || m.roll_number)}" data-name="${esc(m.name)}"><i class="bi bi-chat-dots"></i> Message Parent</button>
                  </div>
                </div>
              `).join('')}
        `;
      } else {
        body = anns.length === 0
          ? `<div class="empty-state"><i class="bi bi-megaphone"></i><p>No department circulars.</p></div>`
          : anns.map((a, i) => `
              <div class="m-card clickable" data-aidx="${i}">
                <div class="row-between">
                  <h4 class="card-title">${esc(a.title)}</h4>
                  <i class="bi bi-chevron-right" style="color:var(--ink-light)"></i>
                </div>
                <p class="card-meta">${formatDate(a.created_at)}</p>
              </div>
            `).join('');
      }

      el.main.innerHTML = `
        <div class="seg-bar">
          <button class="seg-btn ${sub === 'tasks' ? 'active' : ''}" data-s="tasks">Responsibilities (${DEPT_RESPONSIBILITIES.length})</button>
          <button class="seg-btn ${sub === 'mentees' ? 'active' : ''}" data-s="mentees">Mentees (${mentees.length})</button>
          <button class="seg-btn ${sub === 'notices' ? 'active' : ''}" data-s="notices">Notices (${anns.length})</button>
        </div>
        <div class="card-list">${body}</div>
      `;

      el.main.querySelectorAll('.seg-btn').forEach(b => { b.onclick = () => { sub = b.getAttribute('data-s'); draw(); }; });
      el.main.querySelectorAll('.resp-card-tap').forEach(c => {
        c.onclick = () => openResponsibilitySheet(DEPT_RESPONSIBILITIES[Number(c.getAttribute('data-ridx'))]);
      });
      el.main.querySelectorAll('.mentee-prof-tap').forEach(t => {
        t.onclick = () => openMenteeProfileSheet(t.getAttribute('data-usn'), t.getAttribute('data-name'));
      });
      el.main.querySelectorAll('[data-aidx]').forEach(c => { c.onclick = () => openAnnouncementSheet(anns[Number(c.getAttribute('data-aidx'))]); });
      el.main.querySelectorAll('[data-tidx]').forEach(c => {
        c.onclick = () => openTaskStatusSheet(tasks[Number(c.getAttribute('data-tidx'))]);
      });

      const ms = document.getElementById('mSearch');
      if (ms) {
        ms.oninput = (e) => {
          q = e.target.value;
          draw();
          const n = document.getElementById('mSearch');
          if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); }
        };
      }

      el.main.querySelectorAll('.remark-btn').forEach(btn => {
        btn.onclick = () => {
          const usn = btn.getAttribute('data-usn');
          const name = btn.getAttribute('data-name');
          openSheet(`Remark: ${name}`, `
            <form id="remForm" class="m-form">
              <div><label class="m-label">Mentoring Note / Remark</label><textarea class="m-textarea" id="remTxt" rows="4" required placeholder="Enter counseling notes or follow-up..."></textarea></div>
              <button type="submit" class="btn-primary-full" id="remSave">Save Remark</button>
            </form>
          `);
          document.getElementById('remForm').onsubmit = async (ev) => {
            ev.preventDefault();
            const b = document.getElementById('remSave');
            b.disabled = true;
            try {
              await api(`/faculty/me/mentees/${encodeURIComponent(usn)}/remarks`, {
                method: 'POST',
                body: { remarks: document.getElementById('remTxt').value.trim(), remark: document.getElementById('remTxt').value.trim() }
              });
              closeSheet();
              showToast('Mentoring remark saved!');
            } catch (err) {
              showToast(err.message);
              b.disabled = false;
            }
          };
        };
      });
      el.main.querySelectorAll('.work-par-btn').forEach(btn => {
        btn.onclick = () => openParentMessageSheet(btn.getAttribute('data-usn'), btn.getAttribute('data-name'));
      });
    };
    draw();
  });

  // Shared Parent Messaging Sheet (shows live message history + send new message to mentee's parent)
  async function openParentMessageSheet(usn, name) {
    openSheet(`Parent Messages: ${name}`, '<div class="spinner" style="margin:20px auto;"></div>');
    let messages = [];
    let studentInfo = {};
    try {
      const res = await api(`/faculty/me/mentees/${encodeURIComponent(usn)}/parent-messages`);
      messages = Array.isArray(res?.data?.messages) ? res.data.messages : (Array.isArray(res?.data) ? res.data : []);
      studentInfo = res?.data?.student || {};
    } catch (_) {}

    el.sheetBody.innerHTML = `
      ${(studentInfo.father_contact || studentInfo.mother_contact) ? `
        <div class="m-card" style="margin-bottom:12px; padding:10px 12px; background:var(--bg);">
          <div style="font-size:11.5px; color:var(--ink-muted);">
            ${studentInfo.father_name ? `<strong>Father:</strong> ${esc(studentInfo.father_name)} (${esc(studentInfo.father_contact || '—')})<br/>` : ''}
            ${studentInfo.mother_name ? `<strong>Mother:</strong> ${esc(studentInfo.mother_name)} (${esc(studentInfo.mother_contact || '—')})` : ''}
          </div>
        </div>
      ` : ''}
      <form id="parMsgForm" class="m-form" style="margin-bottom:14px;">
        <div>
          <label class="m-label">Recipient</label>
          <select class="m-select" id="pmRecip">
            <option value="Both">Both Parents / Guardian</option>
            <option value="Father">Father</option>
            <option value="Mother">Mother</option>
          </select>
        </div>
        <button type="button" id="pmAutoFillBtn" class="btn-outline-full" style="border-color:var(--accent); color:var(--accent); background:var(--accent-soft);">
          <i class="bi bi-file-earmark-bar-graph"></i> Auto-Fill Attendance &amp; CIE Report
        </button>
        <div><label class="m-label">Subject</label><input class="m-input" id="pmSubj" required placeholder="e.g. Attendance & IA Performance Update" /></div>
        <div><label class="m-label">Message to Parent</label><textarea class="m-textarea" id="pmBody" rows="5" required placeholder="Write message to parent/guardian or tap Auto-Fill above..."></textarea></div>
        <button type="submit" class="btn-primary-full" id="pmSendBtn"><i class="bi bi-send-fill"></i> Save to WorkSphere Portal</button>
        <div class="btn-row" style="margin-top:2px;">
          <button type="button" id="pmWaBtn" class="btn-sm safe"><i class="bi bi-whatsapp"></i> WhatsApp</button>
          <button type="button" id="pmSmsBtn" class="btn-sm"><i class="bi bi-chat-left-text"></i> SMS</button>
          <button type="button" id="pmMailBtn" class="btn-sm"><i class="bi bi-envelope"></i> Email</button>
        </div>
      </form>
      <div class="section-head"><h3 class="section-title">Sent History (${messages.length})</h3></div>
      <div class="card-list">
        ${messages.length === 0
          ? `<div class="empty-state"><i class="bi bi-chat-dots"></i><p>No messages sent to parent yet.</p></div>`
          : messages.map(m => `
              <div class="m-card" style="padding:10px 12px;">
                <div class="row-between">
                  <strong style="font-size:12.5px;">${esc(m.subject || 'Mentor Update')}</strong>
                  <span class="pill pill-neutral">${formatDate(m.created_at || m.sent_at)}</span>
                </div>
                <p class="card-meta" style="margin-top:4px; white-space:pre-wrap;">${esc(m.message_body || m.message || m.body || '')}</p>
              </div>
            `).join('')}
      </div>
    `;

    // Helper: pick selected parent's phone/email
    const getParentTarget = () => {
      const r = document.getElementById('pmRecip').value;
      const phoneRaw = r === 'Mother'
        ? (studentInfo.mother_contact || studentInfo.father_contact || '')
        : (studentInfo.father_contact || studentInfo.mother_contact || '');
      const email = r === 'Mother'
        ? (studentInfo.mother_email || studentInfo.father_email || '')
        : (studentInfo.father_email || studentInfo.mother_email || '');
      const digits = String(phoneRaw).replace(/\D/g, '');
      const waNum = digits.length === 10 ? `91${digits}` : digits;
      return { digits, waNum, email };
    };

    // Auto-Fill Student's Live Attendance & CIE Marks Report
    document.getElementById('pmAutoFillBtn').onclick = async (ev) => {
      const btn = ev.currentTarget;
      btn.disabled = true;
      btn.innerHTML = '<i class="bi bi-hourglass-split"></i> Fetching Attendance & CIE...';
      try {
        const profRes = await api(`/faculty/me/mentees/${encodeURIComponent(usn)}`);
        const breakdown = Array.isArray(profRes?.data?.academic_breakdown) ? profRes.data.academic_breakdown : [];
        const stu = profRes?.data?.student || {};
        // Extra safety: if both ADS (22UISE521) and HCI (22UISE522) appear and one has activity while the other is all-zero, drop the all-zero one
        const hasAdsActivity = breakdown.some(b => String(b.course_code || '').toUpperCase() === '22UISE521' && (Number(b.classes_held) > 0 || Number(b.calculated_cie) > 0 || Number(b.ia1) > 0 || Number(b.ia2) > 0));
        const hasHciActivity = breakdown.some(b => String(b.course_code || '').toUpperCase() === '22UISE522' && (Number(b.classes_held) > 0 || Number(b.calculated_cie) > 0 || Number(b.ia1) > 0 || Number(b.ia2) > 0));
        const cleanRows = breakdown.filter(b => {
          const code = String(b.course_code || '').toUpperCase();
          const isZero = Number(b.classes_held || 0) === 0 && Number(b.calculated_cie || 0) === 0 && Number(b.ia1 || 0) === 0 && Number(b.ia2 || 0) === 0;
          if (code === '22UISE522' && hasAdsActivity && isZero) return false;
          if (code === '22UISE521' && hasHciActivity && isZero) return false;
          return true;
        });

        let pctSum = 0, pctCnt = 0;
        const lines = cleanRows.map(b => {
          const pctNum = b.classes_held > 0
            ? ((Number(b.classes_attended || 0) + Number(b.concession_added || 0)) / Number(b.classes_held) * 100)
            : Number(b.attendance_percentage || 0);
          if (b.classes_held > 0 || pctNum > 0) { pctSum += pctNum; pctCnt++; }
          const ia3Str = Number(b.ia3 || 0) > 0 ? `, IA3:${b.ia3}` : '';
          return `• ${b.course_code} (${b.course_name}): Att ${pctNum.toFixed(1)}% (${b.classes_attended}/${b.classes_held}) | CIE: ${b.calculated_cie || 0} (IA1:${b.ia1 || 0}, IA2:${b.ia2 || 0}${ia3Str}, CTA:${b.cta || 0})`;
        });
        const avgLine = pctCnt > 0 ? `\nOverall Attendance: ${(pctSum / pctCnt).toFixed(1)}%` : '';
        const mentorName = state.user?.name || 'Faculty Mentor';
        document.getElementById('pmSubj').value = `Academic Progress Report — ${name} (${usn})`;
        document.getElementById('pmBody').value =
          `Dear Parent/Guardian,\n\nHere is the latest attendance & CIE performance update for ${name} (${usn}, Sem ${stu.semester || '—'}):\n\n` +
          (lines.length ? lines.join('\n') : 'No subject attendance/CIE records entered yet.') +
          avgLine +
          `\n\nRegards,\n${mentorName}\nDept. of ISE, SDMCET`;
        showToast('Attendance & CIE report loaded!');
      } catch (err) {
        showToast(err.message);
      } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="bi bi-file-earmark-bar-graph"></i> Auto-Fill Attendance &amp; CIE Report';
      }
    };

    // One-tap external delivery via WhatsApp / SMS / Email
    document.getElementById('pmWaBtn').onclick = () => {
      const txt = `${document.getElementById('pmSubj').value.trim()}\n\n${document.getElementById('pmBody').value.trim()}`.trim();
      if (!txt) return showToast('Write or Auto-Fill a message first.');
      const { waNum } = getParentTarget();
      const waDeepLink = waNum
        ? `whatsapp://send?phone=${waNum}&text=${encodeURIComponent(txt)}`
        : `whatsapp://send?text=${encodeURIComponent(txt)}`;
      window.location.href = waDeepLink;
    };
    document.getElementById('pmSmsBtn').onclick = () => {
      const txt = `${document.getElementById('pmSubj').value.trim()} - ${document.getElementById('pmBody').value.trim()}`.trim();
      if (!txt) return showToast('Write or Auto-Fill a message first.');
      const { digits } = getParentTarget();
      window.location.href = `sms:${digits}?body=${encodeURIComponent(txt)}`;
    };
    document.getElementById('pmMailBtn').onclick = () => {
      const subj = document.getElementById('pmSubj').value.trim();
      const body = document.getElementById('pmBody').value.trim();
      if (!body) return showToast('Write or Auto-Fill a message first.');
      const { email } = getParentTarget();
      window.location.href = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`;
    };

    document.getElementById('parMsgForm').onsubmit = async (ev) => {
      ev.preventDefault();
      const b = document.getElementById('pmSendBtn');
      b.disabled = true;
      try {
        const bodyTxt = document.getElementById('pmBody').value.trim();
        await api(`/faculty/me/mentees/${encodeURIComponent(usn)}/parent-messages`, {
          method: 'POST',
          body: {
            recipient_type: document.getElementById('pmRecip').value,
            subject: document.getElementById('pmSubj').value.trim(),
            message_body: bodyTxt,
            message: bodyTxt
          }
        });
        showToast('Saved to WorkSphere Parent Portal!');
        openParentMessageSheet(usn, name);
      } catch (err) {
        showToast(err.message);
        b.disabled = false;
      }
    };
  }

  function openTaskStatusSheet(t) {
    if (!t) return;
    const id = t.task_id || t.id;
    openSheet(t.title || 'Update Task', `
      <p style="margin:0 0 14px; color:var(--ink-muted);">${esc(t.description || 'Choose new status:')}</p>
      <div style="display:flex; flex-direction:column; gap:8px;">
        ${['Pending', 'In Progress', 'Completed'].map(s => `
          <button class="btn-outline-full st-opt" data-st="${s}" style="${t.status === s ? 'border-color:var(--accent); background:var(--accent-soft); color:var(--accent);' : ''}">${s}</button>
        `).join('')}
      </div>
    `);
    el.sheetBody.querySelectorAll('.st-opt').forEach(b => {
      b.onclick = async () => {
        const next = b.getAttribute('data-st');
        b.disabled = true;
        try {
          await api(`/tasks/${id}/status`, { method: 'PATCH', body: { status: next } });
          closeSheet();
          showToast(`Task marked ${next}`);
          state.cache.facultyOverview = null;
          renderCurrentView(true);
        } catch (err) {
          showToast(err.message);
          b.disabled = false;
        }
      };
    });
  }

  // 3. Faculty More Hub (Role-scoped: Placements & Mentor Allocation ONLY for Prof. Tanweer Ahmed!)
  registerView('faculty:more', async () => {
    const u = state.user || {};
    const uName = String(u.name || '').toLowerCase();
    const uEmail = String(u.email || '').toLowerCase();
    const uId = String(u.faculty_id || u.identifier || '').toUpperCase();
    const isTanweer = uName.includes('tanweer') || uName.includes('tanveer') || uEmail.includes('tanweer') || uEmail.includes('tanveer') || uId === 'FAC-ISE-003' || uId === 'ISDT16';

    const items = [
      { id: 'faculty:attendance', title: 'Mark Attendance', sub: 'Daily register entry', icon: 'bi-calendar2-check-fill' },
      { id: 'faculty:cie', title: 'Enter CIE Marks', sub: 'IA-1, IA-2 & CTA scores', icon: 'bi-pencil-square' },
      { id: 'faculty:mentees', title: 'My Mentees', sub: 'Meetings & parent msgs', icon: 'bi-person-heart' },
      { id: 'faculty:eligibility', title: 'Eligibility', sub: 'At-risk & shortage list', icon: 'bi-exclamation-triangle-fill' },
      { id: 'faculty:concessions', title: 'Concessions', sub: 'Apply medical credits', icon: 'bi-heart-pulse-fill' },
      { id: 'faculty:meetings', title: 'Meetings (MoM)', sub: 'Sign & view minutes', icon: 'bi-journal-text' },
      { id: 'faculty:documents', title: 'My Documents', sub: 'Course vault files', icon: 'bi-folder2-open' },
      { id: 'shared:governance', title: 'BoS / BoE / PBSA', sub: 'Governance & appraisal', icon: 'bi-award-fill' },
      { id: 'shared:mous', title: 'Dept. MoUs', sub: 'Industry collaborations', icon: 'bi-building-check' },
      { id: 'shared:reports', title: 'Incharge Reports', sub: 'NAAC, NBA, BoS & files', icon: 'bi-folder-symlink-fill' },
      ...(isTanweer ? [
        { id: 'faculty:mentor-allocation', title: 'Mentor Allocation', sub: 'Coordinator hub', icon: 'bi-diagram-3-fill' },
        { id: 'hod:placements', title: 'Placements', sub: 'T&P stats & updates', icon: 'bi-briefcase-fill' }
      ] : []),
      { id: 'shared:notifications', title: 'Notifications', sub: 'Personal alerts', icon: 'bi-bell-fill' },
      { id: 'shared:profile', title: 'My Profile', sub: 'Account & sign out', icon: 'bi-person-circle' }
    ];
    el.main.innerHTML = `
      <div class="hub-grid">
        ${items.map(it => `
          <button class="hub-tile" data-v="${it.id}" data-t="${it.title}">
            <div class="hub-icon"><i class="bi ${it.icon}"></i></div>
            <strong>${it.title}</strong>
            <span>${it.sub}</span>
          </button>
        `).join('')}
      </div>
    `;
    el.main.querySelectorAll('.hub-tile').forEach(t => {
      t.onclick = () => openView(t.getAttribute('data-v'), t.getAttribute('data-t'));
    });
  });

  // 4. Faculty Interactive Daily Attendance Marking
  registerView('faculty:attendance', async ({ force }) => {
    const subjects = await getFacultySubjects(force);
    if (!subjects.length) {
      el.main.innerHTML = `<div class="empty-state"><i class="bi bi-journal-x"></i><p>No allocated subjects found for your ID.</p></div>`;
      return;
    }

    let selectedId = subjects[0].subject_id || subjects[0].id;
    let selectedDate = new Date().toISOString().slice(0, 10);
    let selectedClassType = 'Regular Class';
    let roster = [];
    const statusMap = {};

    async function loadRoster() {
      el.main.innerHTML = `
        <div class="m-card m-form">
          <div>
            <label class="m-label">Select Subject</label>
            <select id="attSubSel" class="m-select">
              ${subjects.map(s => `<option value="${esc(s.subject_id || s.id)}" ${String(s.subject_id || s.id) === String(selectedId) ? 'selected' : ''}>${esc(s.code || s.subject_code || '')} — ${esc(s.name || s.subject_name)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="m-label">Date</label>
            <input id="attDateInp" class="m-input" type="date" value="${selectedDate}" />
          </div>
        </div>
        <div class="skeleton"></div>
        <div class="skeleton"></div>
      `;

      let res = await api(`/faculty/subjects/${selectedId}/students`).catch(() => null);
      let payload = res?.data;
      roster = Array.isArray(payload) ? payload : (Array.isArray(payload?.students) ? payload.students : []);
      if (!roster.length) {
        const fb = await api(`/marks/subject/${selectedId}`).catch(() => null);
        const fbData = fb?.data;
        roster = Array.isArray(fbData) ? fbData : (Array.isArray(fbData?.students) ? fbData.students : []);
      }
      roster.forEach(st => {
        const key = st.usn || st.roll_number || st.student_id;
        if (!(key in statusMap)) statusMap[key] = 'Present';
      });
      drawRoster();
    }

    function drawRoster() {
      const presentCount = roster.filter(st => statusMap[st.usn || st.roll_number || st.student_id] !== 'Absent').length;
      el.main.innerHTML = `
        <div class="m-card m-form">
          <div>
            <label class="m-label">Subject</label>
            <select id="attSubSel" class="m-select">
              ${subjects.map(s => `<option value="${esc(s.subject_id || s.id)}" ${String(s.subject_id || s.id) === String(selectedId) ? 'selected' : ''}>${esc(s.code || s.subject_code || '')} — ${esc(s.name || s.subject_name)}</option>`).join('')}
            </select>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
            <div>
              <label class="m-label">Class Date</label>
              <input id="attDateInp" class="m-input" type="date" value="${selectedDate}" />
            </div>
            <div>
              <label class="m-label">Class Type</label>
              <select id="attTypeSel" class="m-select">
                <option value="Regular Class" ${selectedClassType === 'Regular Class' ? 'selected' : ''}>Regular Class</option>
                <option value="Extra Class" ${selectedClassType === 'Extra Class' ? 'selected' : ''}>Extra Class</option>
              </select>
            </div>
          </div>
          <div class="row-between" style="align-items:center;">
            <span class="pill pill-safe">${presentCount} Present</span>
            <span class="pill pill-danger">${roster.length - presentCount} Absent</span>
          </div>
        </div>

        <div class="card-list">
          ${roster.length === 0
            ? `<div class="empty-state"><i class="bi bi-people"></i><p>No students enrolled in this subject.</p></div>`
            : roster.map(st => {
                const key = st.usn || st.roll_number || st.student_id;
                const isAbs = statusMap[key] === 'Absent';
                return `
                  <div class="m-card row-between" style="align-items:center;">
                    <div>
                      <h4 class="card-title">${esc(st.name)}</h4>
                      <p class="card-meta">${esc(key)}</p>
                    </div>
                    <button class="att-toggle ${isAbs ? 'absent' : ''}" data-k="${esc(key)}">${isAbs ? 'ABSENT' : 'PRESENT'}</button>
                  </div>
                `;
              }).join('')}
        </div>

        ${roster.length > 0 ? `
          <div class="sticky-save-bar">
            <button id="saveAttBtn" class="btn-primary-full"><i class="bi bi-check2-circle"></i> Save Attendance (${roster.length})</button>
          </div>
        ` : ''}
      `;

      document.getElementById('attSubSel').onchange = (e) => { selectedId = e.target.value; loadRoster(); };
      document.getElementById('attDateInp').onchange = (e) => { selectedDate = e.target.value; };
      document.getElementById('attTypeSel').onchange = (e) => { selectedClassType = e.target.value; };
      el.main.querySelectorAll('.att-toggle').forEach(btn => {
        btn.onclick = () => {
          const k = btn.getAttribute('data-k');
          statusMap[k] = statusMap[k] === 'Absent' ? 'Present' : 'Absent';
          drawRoster();
        };
      });

      const saveBtn = document.getElementById('saveAttBtn');
      if (saveBtn) {
        saveBtn.onclick = async () => {
          saveBtn.disabled = true;
          try {
            const records = roster.map(st => {
              const key = st.usn || st.roll_number || st.student_id;
              return { usn: key, roll_number: key, status: statusMap[key] || 'Present' };
            });
            await api(`/faculty/subjects/${selectedId}/daily-attendance`, {
              method: 'POST',
              body: { date: selectedDate, period_slot: selectedClassType, records, attendance: records }
            });
            showToast(`${selectedClassType} attendance saved!`);
          } catch (err) {
            showToast(err.message);
          } finally {
            saveBtn.disabled = false;
          }
        };
      }
    }

    await loadRoster();
  });

  // 5. Faculty & HOD Enter CIE Marks (Matches website /marks/subject/:id + /save 100%)
  registerView('faculty:cie', async ({ force }) => {
    const subjects = await getFacultySubjects(force);
    if (!subjects.length) {
      el.main.innerHTML = `<div class="empty-state"><i class="bi bi-journal-x"></i><p>No allocated subjects found.</p></div>`;
      return;
    }

    let selectedId = subjects[0].subject_id || subjects[0].id;

    async function loadCie() {
      const res = await api(`/marks/subject/${selectedId}`).catch(() => api(`/faculty/subjects/${selectedId}/cie`).catch(() => ({ data: [] })));
      const payload = res?.data;
      const list = Array.isArray(payload) ? payload : (Array.isArray(payload?.students) ? payload.students : []);

      el.main.innerHTML = `
        <div class="m-card">
          <label class="m-label">Subject (${subjects.length} available)</label>
          <select id="cieSubSel" class="m-select">
            ${subjects.map(s => `<option value="${esc(s.subject_id || s.id)}" ${String(s.subject_id || s.id) === String(selectedId) ? 'selected' : ''}>${esc(s.code || s.subject_code || '')} — ${esc(s.name || s.subject_name)}</option>`).join('')}
          </select>
        </div>
        <div class="card-list">
          ${list.length === 0
            ? `<div class="empty-state"><i class="bi bi-bar-chart"></i><p>No students enrolled in this subject yet.</p></div>`
            : list.map((s, i) => {
                const det = (s.ia_details && typeof s.ia_details === 'object') ? s.ia_details : {};
                const fmtIa = (k, v) => (det[k] && det[k].absent) ? '<span style="color:#dc2626;font-weight:800;">AB</span>' : esc(v);
                const ia1 = s.ia1 ?? s.ia1_marks ?? 0;
                const ia2 = s.ia2 ?? s.ia2_marks ?? 0;
                const ia3 = s.ia3 ?? s.ia3_marks ?? 0;
                const cta = s.cta ?? s.cta_marks ?? s.assignment_marks ?? 0;
                const total = s.calculated_cie ?? s.total_cie ?? s.cie_total ?? '—';
                return `
                  <div class="m-card clickable" data-cidx="${i}">
                    <div class="row-between">
                      <div>
                        <h4 class="card-title">${esc(s.name || s.student_name)}</h4>
                        <p class="card-meta">${esc(s.usn || s.roll_number)}</p>
                      </div>
                      <span class="pill pill-accent">CIE: ${esc(total)}/50</span>
                    </div>
                    <div class="wl-metrics">
                      <div class="wl-cell"><span>IA-1 (20)</span><strong>${fmtIa('ia1', ia1)}</strong></div>
                      <div class="wl-cell"><span>IA-2 (20)</span><strong>${fmtIa('ia2', ia2)}</strong></div>
                      <div class="wl-cell"><span>IA-3 (20)</span><strong>${fmtIa('ia3', ia3)}</strong></div>
                      <div class="wl-cell"><span>CTA (10)</span><strong>${esc(cta)}</strong></div>
                    </div>
                  </div>
                `;
              }).join('')}
        </div>
      `;

      document.getElementById('cieSubSel').onchange = (e) => { selectedId = e.target.value; loadCie(); };
      el.main.querySelectorAll('[data-cidx]').forEach(c => {
        c.onclick = () => {
          const st = list[Number(c.getAttribute('data-cidx'))];
          const usn = st.usn || st.roll_number;
          const existingDet = (st.ia_details && typeof st.ia_details === 'object') ? JSON.parse(JSON.stringify(st.ia_details)) : {};
          const iaState = {
            ia1: existingDet.ia1 || { absent: false, total: Number(st.ia1 ?? st.ia1_marks ?? 0) },
            ia2: existingDet.ia2 || { absent: false, total: Number(st.ia2 ?? st.ia2_marks ?? 0) },
            ia3: existingDet.ia3 || { absent: false, total: Number(st.ia3 ?? st.ia3_marks ?? 0) }
          };
          let activeTab = 'ia1';

          const renderSheetForm = () => {
            const d = iaState[activeTab] || {};
            const isAb = !!d.absent;
            const qHtml = `
              <div class="seg-bar" style="margin-bottom:10px;">
                ${['ia1', 'ia2', 'ia3'].map(k => `<button type="button" class="seg-btn m-ia-tab ${activeTab === k ? 'active' : ''}" data-tab="${k}">${k.toUpperCase()} (${iaState[k].absent ? 'AB' : (iaState[k].total ?? 0)})</button>`).join('')}
              </div>
              <div style="display:flex; justify-content:space-between; align-items:center; padding:8px 10px; background:var(--bg); border-radius:10px; border:1px solid var(--border); margin-bottom:10px;">
                <label style="display:flex; align-items:center; gap:8px; font-weight:700; color:#dc2626; font-size:13px;">
                  <input type="checkbox" id="mIaAbChk" ${isAb ? 'checked' : ''} /> Mark Absent (AB)
                </label>
                <span class="pill ${isAb ? 'pill-danger' : 'pill-accent'}" id="mIaTotalPill">${isAb ? 'AB (0/20)' : `${d.total ?? 0} / 20`}</span>
              </div>
              <div id="mIaQWrap" style="opacity:${isAb ? '0.45' : '1'};">
                <p class="card-meta" style="margin:0 0 8px;">Higher of Q1 (1a+1b) or Q2 (2a+2b) + Q3 (3a+3b) Compulsory</p>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:8px;">
                  <div><label class="m-label">1a</label><input class="m-input m-q" id="mq1a" type="number" min="0" max="10" step="0.5" value="${esc(d.q1a ?? '')}" ${isAb ? 'disabled' : ''} /></div>
                  <div><label class="m-label">1b</label><input class="m-input m-q" id="mq1b" type="number" min="0" max="10" step="0.5" value="${esc(d.q1b ?? '')}" ${isAb ? 'disabled' : ''} /></div>
                  <div><label class="m-label">2a</label><input class="m-input m-q" id="mq2a" type="number" min="0" max="10" step="0.5" value="${esc(d.q2a ?? '')}" ${isAb ? 'disabled' : ''} /></div>
                  <div><label class="m-label">2b</label><input class="m-input m-q" id="mq2b" type="number" min="0" max="10" step="0.5" value="${esc(d.q2b ?? '')}" ${isAb ? 'disabled' : ''} /></div>
                  <div><label class="m-label">3a (Compulsory)</label><input class="m-input m-q" id="mq3a" type="number" min="0" max="10" step="0.5" value="${esc(d.q3a ?? '')}" ${isAb ? 'disabled' : ''} /></div>
                  <div><label class="m-label">3b (Compulsory)</label><input class="m-input m-q" id="mq3b" type="number" min="0" max="10" step="0.5" value="${esc(d.q3b ?? '')}" ${isAb ? 'disabled' : ''} /></div>
                </div>
              </div>
            `;
            document.getElementById('mIaTabContainer').innerHTML = qHtml;

            const syncCurrentTab = () => {
              const ab = document.getElementById('mIaAbChk').checked;
              if (ab) {
                iaState[activeTab] = { absent: true, q1a: 0, q1b: 0, q2a: 0, q2b: 0, q3a: 0, q3b: 0, q1: 0, q2: 0, q3: 0, total: 0 };
              } else {
                const q1a = Math.max(0, Number(document.getElementById('mq1a').value) || 0);
                const q1b = Math.max(0, Number(document.getElementById('mq1b').value) || 0);
                const q2a = Math.max(0, Number(document.getElementById('mq2a').value) || 0);
                const q2b = Math.max(0, Number(document.getElementById('mq2b').value) || 0);
                const q3a = Math.max(0, Number(document.getElementById('mq3a').value) || 0);
                const q3b = Math.max(0, Number(document.getElementById('mq3b').value) || 0);
                const q1 = q1a + q1b;
                const q2 = q2a + q2b;
                const q3 = q3a + q3b;
                const total = Math.min(20, Math.round((Math.max(q1, q2) + q3) * 100) / 100);
                iaState[activeTab] = { absent: false, q1a, q1b, q2a, q2b, q3a, q3b, q1, q2, q3, best_1_2: Math.max(q1, q2), total };
              }
              const pill = document.getElementById('mIaTotalPill');
              if (pill) {
                pill.className = `pill ${iaState[activeTab].absent ? 'pill-danger' : 'pill-accent'}`;
                pill.textContent = iaState[activeTab].absent ? 'AB (0/20)' : `${iaState[activeTab].total} / 20`;
              }
              document.querySelectorAll('.m-ia-tab').forEach(b => {
                const k = b.getAttribute('data-tab');
                b.textContent = `${k.toUpperCase()} (${iaState[k].absent ? 'AB' : (iaState[k].total ?? 0)})`;
              });
            };

            document.getElementById('mIaAbChk').onchange = () => { syncCurrentTab(); renderSheetForm(); };
            document.querySelectorAll('.m-q').forEach(inp => inp.oninput = syncCurrentTab);
            document.querySelectorAll('.m-ia-tab').forEach(btn => {
              btn.onclick = () => { activeTab = btn.getAttribute('data-tab'); renderSheetForm(); };
            });
          };

          openSheet(`CIE: ${st.name || usn}`, `
            <form id="cieEditForm" class="m-form">
              <div id="mIaTabContainer"></div>
              <div><label class="m-label">CTA / Assignment (Max 10)</label><input class="m-input" id="fCta" type="number" min="0" max="10" step="0.5" value="${esc(st.cta ?? st.cta_marks ?? st.assignment_marks ?? 0)}" /></div>
              <button type="submit" class="btn-primary-full" id="cieSaveBtn">Save Marks</button>
            </form>
          `);
          renderSheetForm();

          document.getElementById('cieEditForm').onsubmit = async (ev) => {
            ev.preventDefault();
            const ctaVal = Number(document.getElementById('fCta').value) || 0;
            if (ctaVal < 0 || ctaVal > 10) {
              showToast('CTA mark must be between 0 and 10');
              return;
            }
            const b = document.getElementById('cieSaveBtn');
            b.disabled = true;
            try {
              const rec = {
                usn,
                classes_held: st.classes_held ?? 0,
                classes_attended: st.classes_attended ?? 0,
                ia1: iaState.ia1.absent ? 0 : (iaState.ia1.total ?? 0),
                ia2: iaState.ia2.absent ? 0 : (iaState.ia2.total ?? 0),
                ia3: iaState.ia3.absent ? 0 : (iaState.ia3.total ?? 0),
                cta: ctaVal,
                ia_details: iaState
              };
              await api(`/marks/subject/${selectedId}/save`, {
                method: 'POST',
                body: { records: [rec] }
              });
              closeSheet();
              showToast('CIE marks saved!');
              loadCie();
            } catch (err) {
              showToast(err.message);
              b.disabled = false;
            }
          };
        };
      });
    }
    await loadCie();
  });

  // 5b. Dedicated My Mentees Screen (for both Faculty & HOD!)
  registerView('faculty:mentees', async ({ force }) => {
    const mentees = await getFacultyMentees(force);
    let q = '';
    const draw = () => {
      const filtered = q ? mentees.filter(m => `${m.name} ${m.usn || m.roll_number} ${m.semester}`.toLowerCase().includes(q.toLowerCase())) : mentees;
      el.main.innerHTML = `
        <div class="search-bar">
          <i class="bi bi-search"></i>
          <input id="fmQ" type="search" placeholder="Search mentee by name or USN..." value="${esc(q)}" />
        </div>
        <div class="card-list">
          ${filtered.length === 0
            ? `<div class="empty-state"><i class="bi bi-people"></i><p>No mentees assigned to your account.</p></div>`
            : filtered.map(m => {
                const usn = m.usn || m.roll_number || '';
                return `
                  <div class="m-card">
                    <div class="row-between">
                      <div class="mentee-prof-tap" data-usn="${esc(usn)}" data-name="${esc(m.name)}" style="cursor:pointer; flex:1;">
                        <h4 class="card-title" style="color:var(--primary); text-decoration:underline; text-underline-offset:2px;">${esc(m.name)} <i class="bi bi-box-arrow-up-right" style="font-size:11px;"></i></h4>
                        <p class="card-meta">${esc(usn)} &middot; Sem ${esc(m.semester || '—')} (${esc(m.section || 'A')})</p>
                      </div>
                      ${m.phone ? `<a href="tel:${esc(m.phone)}" class="pill pill-accent" style="text-decoration:none;"><i class="bi bi-telephone"></i> Call</a>` : ''}
                    </div>
                    <div class="btn-row">
                      <button class="btn-sm primary log-meet-btn" data-usn="${esc(usn)}" data-name="${esc(m.name)}"><i class="bi bi-journal-plus"></i> Log Meeting</button>
                      <button class="btn-sm msg-par-btn" data-usn="${esc(usn)}" data-name="${esc(m.name)}"><i class="bi bi-chat-dots"></i> Parent Msg</button>
                    </div>
                  </div>
                `;
              }).join('')}
        </div>
      `;
      const inp = document.getElementById('fmQ');
      if (inp) {
        inp.oninput = (e) => {
          q = e.target.value;
          draw();
          const n = document.getElementById('fmQ');
          if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); }
        };
      }
      el.main.querySelectorAll('.mentee-prof-tap').forEach(t => {
        t.onclick = () => openMenteeProfileSheet(t.getAttribute('data-usn'), t.getAttribute('data-name'));
      });
      el.main.querySelectorAll('.log-meet-btn').forEach(btn => {
        btn.onclick = () => {
          const usn = btn.getAttribute('data-usn');
          const name = btn.getAttribute('data-name');
          openSheet(`Log Meeting: ${name}`, `
            <form id="lmForm" class="m-form">
              <div><label class="m-label">Meeting Date</label><input class="m-input" id="lmDate" type="date" value="${new Date().toISOString().slice(0, 10)}" required /></div>
              <div><label class="m-label">Issues Discussed / Remarks</label><textarea class="m-textarea" id="lmTxt" rows="4" required placeholder="Academic progress, attendance counseling..."></textarea></div>
              <button type="submit" class="btn-primary-full" id="lmSave">Save Meeting Record</button>
            </form>
          `);
          document.getElementById('lmForm').onsubmit = async (ev) => {
            ev.preventDefault();
            const b = document.getElementById('lmSave');
            b.disabled = true;
            try {
              const txt = document.getElementById('lmTxt').value.trim();
              await api(`/faculty/me/mentees/${encodeURIComponent(usn)}/mentorship-records`, {
                method: 'POST',
                body: { meeting_date: document.getElementById('lmDate').value, details: txt, issues_discussed: txt, remarks: txt }
              });
              closeSheet();
              showToast('Mentoring record logged!');
            } catch (err) {
              showToast(err.message);
              b.disabled = false;
            }
          };
        };
      });
      el.main.querySelectorAll('.msg-par-btn').forEach(btn => {
        btn.onclick = () => openParentMessageSheet(btn.getAttribute('data-usn'), btn.getAttribute('data-name'));
      });
    };
    draw();
  });

  // 5c. Mentor Allocation Coordinator Hub (For Mentor Allocation Incharge & HOD)
  registerView('faculty:mentor-allocation', async () => {
    const [statsRes, listRes] = await Promise.all([
      api('/faculty/mentor-allocations/stats').catch(() => ({ data: {} })),
      api('/faculty/mentor-allocations').catch(() => api('/hod/mentor-allocations').catch(() => ({ data: [] })))
    ]);
    const st = statsRes?.data || statsRes || {};
    const list = Array.isArray(listRes?.data) ? listRes.data : [];
    let q = '';

    const draw = () => {
      const filtered = q ? list.filter(m => `${m.student_name || m.name || ''} ${m.usn || ''} ${m.faculty_name || m.mentor_name || ''}`.toLowerCase().includes(q.toLowerCase())) : list;
      el.main.innerHTML = `
        <div class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-top"><span class="kpi-label">Assigned</span></div>
            <div class="kpi-val">${esc(st.assigned_students ?? list.length)}</div>
            <div class="kpi-sub">Mapped mentees</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-top"><span class="kpi-label">Unassigned</span></div>
            <div class="kpi-val">${esc(st.unassigned_students ?? 0)}</div>
            <div class="kpi-sub">Pending mapping</div>
          </div>
        </div>
        <button id="autoAllocBtn" class="btn-primary-full"><i class="bi bi-magic"></i> Auto-Allocate Unassigned Mentees</button>
        <div class="search-bar">
          <i class="bi bi-search"></i>
          <input id="maQ" type="search" placeholder="Search student USN or mentor name..." value="${esc(q)}" />
        </div>
        <div class="card-list">
          ${filtered.length === 0
            ? `<div class="empty-state"><i class="bi bi-diagram-3"></i><p>No mentor allocations found.</p></div>`
            : filtered.slice(0, 60).map(m => `
                <div class="m-card">
                  <div class="row-between">
                    <div>
                      <h4 class="card-title">${esc(m.student_name || m.name || m.usn)}</h4>
                      <p class="card-meta">${esc(m.usn || '')} &middot; Mentor: <strong>${esc(m.faculty_name || m.mentor_name || 'Unassigned')}</strong></p>
                    </div>
                    <span class="pill pill-accent">Sem ${esc(m.semester || '—')}</span>
                  </div>
                </div>
              `).join('')}
        </div>
      `;
      const inp = document.getElementById('maQ');
      if (inp) {
        inp.oninput = (e) => {
          q = e.target.value;
          draw();
          const n = document.getElementById('maQ');
          if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); }
        };
      }
      document.getElementById('autoAllocBtn').onclick = async (ev) => {
        const b = ev.currentTarget;
        b.disabled = true;
        try {
          await api('/faculty/mentor-allocations/auto-allocate', { method: 'POST' });
          showToast('Mentees auto-allocated!');
          renderCurrentView(true);
        } catch (err) {
          showToast(err.message);
          b.disabled = false;
        }
      };
    };
    draw();
  });

  // 6. Faculty Eligibility / At-Risk Students
  registerView('faculty:eligibility', async () => {
    const res = await api('/faculty/me/at-risk-students').catch(() => ({ data: [] }));
    const list = Array.isArray(res?.data) ? res.data : [];
    el.main.innerHTML = `
      <div class="card-list">
        ${list.length === 0
          ? `<div class="empty-state"><i class="bi bi-shield-check"></i><p>No at-risk or shortage students right now.</p></div>`
          : list.map(s => {
              const pct = Number(s.attendance_percentage ?? s.percentage ?? 0);
              return `
                <div class="m-card">
                  <div class="row-between">
                    <div>
                      <h4 class="card-title">${esc(s.name || s.student_name)}</h4>
                      <p class="card-meta">${esc(s.usn || s.roll_number)} &middot; ${esc(s.subject_code || s.subject_name || '')}</p>
                    </div>
                    <span class="pill ${pct < 75 ? 'pill-danger' : 'pill-warn'}">${pct.toFixed(1)}%</span>
                  </div>
                </div>
              `;
            }).join('')}
      </div>
    `;
  });

  // 7. Faculty Concessions (Approve -> Auto-Update Attendance + Direct In-Person Concession)
  registerView('faculty:concessions', async () => {
    const [res, subRes] = await Promise.all([
      api('/faculty/me/concessions').catch(() => api('/concessions/faculty-pending').catch(() => ({ data: [] }))),
      api('/faculty/me/subjects').catch(() => ({ data: [] }))
    ]);
    const list = Array.isArray(res?.data) ? res.data : [];
    const mySubs = Array.isArray(subRes?.data) ? subRes.data : [];

    el.main.innerHTML = `
      <button id="directConcBtn" class="btn-primary-full"><i class="bi bi-person-plus-fill"></i> Direct Concession (In-Person)</button>
      <div class="card-list">
        ${list.length === 0
          ? `<div class="empty-state"><i class="bi bi-check2-circle"></i><p>No concession requests yet.</p></div>`
          : list.map(c => {
              const st = c.status || 'Pending';
              const low = st.toLowerCase();
              const id = c.request_id || c.concession_id || c.id;
              const pCls = (low === 'attendance updated' || low === 'approved') ? 'pill-safe' : low === 'rejected' ? 'pill-danger' : 'pill-warn';
              let btns = '';
              if (low === 'pending') {
                btns = `
                  <div class="btn-row">
                    <button class="btn-sm primary approve-c-btn" data-id="${id}" data-cls="${c.classes_to_add || 1}">Approve &amp; Update Attendance</button>
                    <button class="btn-sm reject-c-btn" data-id="${id}">Reject</button>
                  </div>`;
              } else if (low === 'approved') {
                btns = `<div class="btn-row"><button class="btn-sm primary apply-c-btn" data-id="${id}">Apply Attendance Credit</button></div>`;
              }
              return `
                <div class="m-card">
                  <div class="row-between">
                    <div>
                      <h4 class="card-title">${esc(c.student_name || c.usn || 'Student')} (${esc(c.usn || '')})</h4>
                      <p class="card-meta">${esc(c.course_code || '')} &middot; ${esc(c.reason || 'Concession')} &middot; +${c.classes_to_add || 1} class(es)</p>
                    </div>
                    <span class="pill ${pCls}">${esc(st)}</span>
                  </div>
                  ${btns}
                </div>`;
            }).join('')}
      </div>
    `;

    document.getElementById('directConcBtn').onclick = () => {
      openSheet('Direct Concession (In-Person)', `
        <form id="mDirectConcForm" class="m-form">
          <div>
            <label class="m-label">Subject *</label>
            <select class="m-select" id="mdSub" required>
              <option value="">-- Select Subject --</option>
              ${mySubs.map(s => `<option value="${s.subject_id}">${esc(s.code)} - ${esc(s.name)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="m-label">Student *</label>
            <select class="m-select" id="mdStudent" required><option value="">-- Select Subject First --</option></select>
          </div>
          <div><label class="m-label">Classes to Add *</label><input class="m-input" id="mdCls" type="number" min="1" max="30" value="1" required /></div>
          <div><label class="m-label">Reason *</label><input class="m-input" id="mdReason" required placeholder="Medical / Sports / Event / In-Person" /></div>
          <button type="submit" class="btn-primary-full" id="mdSubBtn">Credit Attendance Now</button>
        </form>
      `);
      document.getElementById('mdSub').onchange = async () => {
        const sid = document.getElementById('mdSub').value;
        const stSel = document.getElementById('mdStudent');
        if (!sid) { stSel.innerHTML = '<option value="">-- Select Subject First --</option>'; return; }
        stSel.innerHTML = '<option value="">Loading...</option>';
        const r = await api(`/faculty/subjects/${sid}/attendance`).catch(() => ({ data: [] }));
        const arr = Array.isArray(r?.data?.students) ? r.data.students : (Array.isArray(r?.data) ? r.data : []);
        stSel.innerHTML = '<option value="">-- Select Student --</option>' +
          arr.map(st => `<option value="${esc(st.usn)}">${esc(st.usn)} - ${esc(st.student_name || st.name)}</option>`).join('');
      };
      document.getElementById('mDirectConcForm').onsubmit = async (ev) => {
        ev.preventDefault();
        const btn = document.getElementById('mdSubBtn');
        btn.disabled = true;
        try {
          const fd = new FormData();
          fd.append('subject_id', document.getElementById('mdSub').value);
          fd.append('usn', document.getElementById('mdStudent').value);
          fd.append('classes_to_add', document.getElementById('mdCls').value || '1');
          fd.append('reason', document.getElementById('mdReason').value.trim());
          await api('/concessions/direct', { method: 'POST', body: fd });
          closeSheet();
          showToast('Attendance updated!');
          renderCurrentView(true);
        } catch (err) {
          showToast(err.message);
          btn.disabled = false;
        }
      };
    };

    el.main.querySelectorAll('.approve-c-btn').forEach(btn => {
      btn.onclick = async () => {
        btn.disabled = true;
        try {
          await api(`/concessions/${btn.getAttribute('data-id')}/review`, {
            method: 'POST',
            body: { decision: 'Approved', classes_to_add: Number(btn.getAttribute('data-cls')) || 1, reason: 'Approved by faculty' }
          });
          showToast('Approved & attendance updated!');
          renderCurrentView(true);
        } catch (err) { showToast(err.message); btn.disabled = false; }
      };
    });
    el.main.querySelectorAll('.reject-c-btn').forEach(btn => {
      btn.onclick = async () => {
        const remark = prompt('Enter rejection reason:');
        if (!remark) return;
        btn.disabled = true;
        try {
          await api(`/concessions/${btn.getAttribute('data-id')}/review`, {
            method: 'POST',
            body: { decision: 'Rejected', reason: remark }
          });
          showToast('Concession rejected');
          renderCurrentView(true);
        } catch (err) { showToast(err.message); btn.disabled = false; }
      };
    });
    el.main.querySelectorAll('.apply-c-btn').forEach(btn => {
      btn.onclick = async () => {
        btn.disabled = true;
        try {
          await api(`/faculty/me/concessions/${btn.getAttribute('data-id')}/apply`, { method: 'POST' });
          showToast('Concession attendance applied!');
          renderCurrentView(true);
        } catch (err) { showToast(err.message); btn.disabled = false; }
      };
    });
  });

  // 8. Faculty Meetings (MoM)
  registerView('faculty:meetings', async () => {
    const res = await api('/faculty/me/meetings').catch(() => api('/meetings').catch(() => ({ data: [] })));
    const list = Array.isArray(res?.data) ? res.data : [];
    el.main.innerHTML = `
      <div class="card-list">
        ${list.length === 0
          ? `<div class="empty-state"><i class="bi bi-journal-text"></i><p>No meetings scheduled yet.</p></div>`
          : list.map(m => `
              <div class="m-card">
                <div class="row-between">
                  <div>
                    <h4 class="card-title">${esc(m.title || 'Department Meeting')}</h4>
                    <p class="card-meta">${formatDate(m.meeting_date || m.date)} ${m.venue ? '&middot; ' + esc(m.venue) : ''}</p>
                  </div>
                  <button class="btn-sm primary sign-m-btn" data-id="${m.meeting_id || m.id}" style="flex:0 0 auto; padding:0 12px;">Sign</button>
                </div>
                ${m.agenda ? `<p class="card-meta" style="margin-top:6px;">${esc(m.agenda)}</p>` : ''}
              </div>
            `).join('')}
      </div>
    `;
    el.main.querySelectorAll('.sign-m-btn').forEach(b => {
      b.onclick = async () => {
        b.disabled = true;
        try {
          await api(`/meetings/${b.getAttribute('data-id')}/sign`, { method: 'POST' });
          showToast('Meeting attendance signed!');
        } catch (err) {
          showToast(err.message);
          b.disabled = false;
        }
      };
    });
  });

  // 9. Faculty Documents Vault
  registerView('faculty:documents', async () => {
    const res = await api('/faculty/me/documents').catch(() => api('/documents').catch(() => ({ data: [] })));
    const list = Array.isArray(res?.data) ? res.data : [];
    el.main.innerHTML = `
      <div class="card-list">
        ${list.length === 0
          ? `<div class="empty-state"><i class="bi bi-folder2-open"></i><p>No documents uploaded in your vault.</p></div>`
          : list.map(d => `
              <div class="m-card">
                <div class="row-between">
                  <div>
                    <h4 class="card-title">${esc(d.title || d.original_filename || d.file_name)}</h4>
                    <p class="card-meta">${esc(d.category || 'Course File')} &middot; ${formatDate(d.uploaded_at || d.created_at)}</p>
                  </div>
                  <span class="pill pill-neutral">${esc((d.file_type || 'DOC').toUpperCase())}</span>
                </div>
              </div>
            `).join('')}
      </div>
    `;
  });
})();
