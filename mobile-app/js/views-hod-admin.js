/**
 * WorkSphere Mobile — HOD & Admin Role Screens
 */
(function () {
  const { state, el, api, esc, formatDate, getGreeting, firstName, showToast, openSheet, closeSheet, registerView, openView, switchTab, renderCurrentView, openAnnouncementSheet } = window.WSApp;

  // =========================================================
  // HOD SCREENS
  // =========================================================
  registerView('hod:home', async ({ force }) => {
    if (force || !state.cache.hodOverview) {
      const res = await api('/hod/overview');
      state.cache.hodOverview = res?.data || res || {};
    }
    const data = state.cache.hodOverview;
    const kpis = data.kpis || {};
    const anns = data.recent_announcements || [];
    const pending = data.pending_concessions || [];

    el.main.innerHTML = `
      <div class="m-hero">
        <div class="m-hero-eyebrow">HOD Executive Desk</div>
        <h2>${getGreeting()}, ${esc(firstName(state.user?.name || 'HOD'))}</h2>
        <p>Dept. of Information Science &amp; Engineering &middot; SDMCET</p>
      </div>

      <div class="quick-chips">
        <button class="q-chip" data-go="faculty:attendance" data-t="Mark Attendance"><i class="bi bi-calendar2-check-fill"></i> Attendance</button>
        <button class="q-chip" data-go="faculty:cie" data-t="Enter CIE Marks"><i class="bi bi-pencil-square"></i> CIE Marks</button>
        <button class="q-chip" data-go="faculty:mentees" data-t="My Mentees"><i class="bi bi-person-heart"></i> My Mentees</button>
        <button class="q-chip" data-go="hod:students" data-t="Students Directory"><i class="bi bi-mortarboard-fill"></i> Students</button>
        <button class="q-chip" data-go="hod:faculty" data-t="Faculty Directory"><i class="bi bi-people-fill"></i> Faculty</button>
        <button class="q-chip" data-go="hod:budget" data-t="Dept. Budget"><i class="bi bi-wallet2"></i> Budget</button>
        <button class="q-chip" data-go="shared:announcements" data-t="Announcements"><i class="bi bi-megaphone-fill"></i> Circulars</button>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Students</span><i class="bi bi-mortarboard" style="color:var(--accent)"></i></div>
          <div class="kpi-val">${kpis.total_students ?? '—'}</div>
          <div class="kpi-sub">Enrolled in ISE</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Faculty</span><i class="bi bi-people" style="color:var(--accent)"></i></div>
          <div class="kpi-val">${kpis.total_faculty ?? '—'}</div>
          <div class="kpi-sub">Active staff</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Concessions</span><i class="bi bi-heart-pulse" style="color:#92400E"></i></div>
          <div class="kpi-val">${kpis.pending_concessions ?? pending.length}</div>
          <div class="kpi-sub">Pending review</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Tasks</span><i class="bi bi-clipboard-check" style="color:#065F46"></i></div>
          <div class="kpi-val">${data.tasks_total ?? kpis.active_tasks ?? 0}</div>
          <div class="kpi-sub">Dept. workflows</div>
        </div>
      </div>

      <div>
        <div class="section-head">
          <h3 class="section-title">Recent Circulars</h3>
          <button class="section-link" id="hodAllAnn">View All &rarr;</button>
        </div>
        <div class="card-list">
          ${anns.length === 0
            ? `<div class="empty-state"><i class="bi bi-megaphone"></i><p>No recent announcements.</p></div>`
            : anns.slice(0, 4).map((a, i) => `
                <div class="m-card clickable" data-a="${i}">
                  <div class="row-between">
                    <h4 class="card-title">${esc(a.title)}</h4>
                    <i class="bi bi-chevron-right" style="color:var(--ink-light)"></i>
                  </div>
                  <p class="card-meta">${formatDate(a.created_at)} &middot; ${esc(a.target_audience || 'All')}</p>
                </div>
              `).join('')}
        </div>
      </div>
    `;

    document.getElementById('hodAllAnn').onclick = () => openView('shared:announcements', 'Announcements');
    el.main.querySelectorAll('[data-go]').forEach(b => { b.onclick = () => openView(b.getAttribute('data-go'), b.getAttribute('data-t')); });
    el.main.querySelectorAll('[data-a]').forEach(c => { c.onclick = () => openAnnouncementSheet(anns[Number(c.getAttribute('data-a'))]); });
  });

  // HOD Workload Tab (Clean Mobile Cards)
  registerView('hod:workload', async ({ force }) => {
    if (force || !state.cache.hodWorkload) {
      const res = await api('/hod/faculty-workload');
      state.cache.hodWorkload = Array.isArray(res?.data) ? res.data : [];
    }
    const list = state.cache.hodWorkload;
    let q = '';

    const draw = () => {
      const filtered = q ? list.filter(f => `${f.name} ${f.faculty_id} ${f.designation}`.toLowerCase().includes(q.toLowerCase())) : list;
      el.main.innerHTML = `
        <div class="search-bar">
          <i class="bi bi-search"></i>
          <input id="wlQ" type="search" placeholder="Search faculty by name or ID..." value="${esc(q)}" />
        </div>
        <div class="card-list">
          ${filtered.length === 0
            ? `<div class="empty-state"><i class="bi bi-people"></i><p>No faculty workload records found.</p></div>`
            : filtered.map(f => {
                const norm = f.norm_hours ?? f.cadre_norm_hours ?? 16;
                const relax = f.total_relaxation ?? f.relaxation_hours ?? 0;
                const minReq = f.min_required_hours ?? Math.max(0, norm - relax);
                const theory = f.weekly_hours ?? f.theory_hours ?? 0;
                const lab = f.lab_hours ?? 0;
                const actual = f.total_contact_hours ?? f.actual_scheduled_hours ?? (theory + lab);
                const status = f.status || 'Optimal';
                const pCls = status.toLowerCase().includes('under') || status.toLowerCase().includes('below') ? 'pill-warn' : status.toLowerCase().includes('over') ? 'pill-danger' : 'pill-safe';
                const subjList = Array.isArray(f.subjects) ? f.subjects : [];
                const roleTags = Array.isArray(f.additional_roles) ? f.additional_roles : [];
                return `
                  <div class="m-card">
                    <div class="row-between">
                      <div>
                        <h4 class="card-title">${esc(f.name)}</h4>
                        <p class="card-meta">${esc(f.designation || 'Faculty')} &middot; ${esc(f.faculty_id || '')}</p>
                      </div>
                      <span class="pill ${pCls}">${esc(status)}</span>
                    </div>
                    ${roleTags.length ? `
                      <div style="display:flex; flex-wrap:wrap; gap:4px; margin-top:6px;">
                        ${roleTags.map(r => `<span class="pill pill-accent" style="font-size:10px;">${esc(typeof r === 'string' ? r : (r.label || r.id))}</span>`).join('')}
                      </div>
                    ` : ''}
                    <div class="wl-metrics">
                      <div class="wl-cell"><span>Norm</span><strong>${norm}h${relax > 0 ? ` (-${relax})` : ''}</strong></div>
                      <div class="wl-cell"><span>Min Req</span><strong>${minReq}h</strong></div>
                      <div class="wl-cell"><span>Th / Lab</span><strong>${theory} / ${lab}</strong></div>
                      <div class="wl-cell"><span>Actual</span><strong>${actual}h</strong></div>
                    </div>
                    ${subjList.length ? `
                      <div style="margin-top:8px; padding-top:8px; border-top:1px solid #EFECE6; display:flex; flex-wrap:wrap; gap:5px;">
                        ${subjList.map(s => `<span class="pill pill-neutral" style="font-size:10.5px;">Sem ${esc(s.semester)} &middot; ${esc(s.code || s.name)} (${esc(s.scheduled_hours ?? s.weekly_hours ?? 0)}h)</span>`).join('')}
                      </div>
                    ` : ''}
                  </div>
                `;
              }).join('')}
        </div>
      `;
      const inp = document.getElementById('wlQ');
      if (inp) {
        inp.oninput = (e) => {
          q = e.target.value;
          draw();
          const n = document.getElementById('wlQ');
          if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); }
        };
      }
    };
    draw();
  });

  // HOD Approvals Tab (Concessions Approve/Reject + Assign Tasks)
  registerView('hod:approvals', async () => {
    const [concRes, taskRes, facRes] = await Promise.all([
      api('/hod/concessions').catch(() => api('/concessions/all').catch(() => ({ data: [] }))),
      api('/hod/tasks').catch(() => api('/tasks').catch(() => ({ data: [] }))),
      api('/hod/faculty').catch(() => ({ data: [] }))
    ]);
    const concessions = Array.isArray(concRes?.data) ? concRes.data : [];
    const tasks = Array.isArray(taskRes?.data) ? taskRes.data : [];
    const faculty = Array.isArray(facRes?.data) ? facRes.data : [];
    let sub = 'concessions';

    const draw = () => {
      let body = '';
      if (sub === 'concessions') {
        body = concessions.length === 0
          ? `<div class="empty-state"><i class="bi bi-check2-circle"></i><p>No concession requests found.</p></div>`
          : concessions.map(c => {
              const id = c.request_id || c.concession_id || c.id;
              const st = c.status || 'Pending';
              const isPending = st.toLowerCase() === 'pending';
              const pCls = st.toLowerCase().includes('approv') ? 'pill-safe' : st.toLowerCase().includes('reject') ? 'pill-danger' : 'pill-warn';
              return `
                <div class="m-card">
                  <div class="row-between">
                    <div>
                      <h4 class="card-title">${esc(c.student_name || c.usn || 'Student')}</h4>
                      <p class="card-meta">${esc(c.reason || 'Medical Leave')} &middot; ${formatDate(c.start_date)} – ${formatDate(c.end_date)}</p>
                    </div>
                    <span class="pill ${pCls}">${esc(st)}</span>
                  </div>
                  ${isPending ? `
                    <div class="btn-row">
                      <button class="btn-sm safe conc-act" data-act="approve" data-id="${id}"><i class="bi bi-check-lg"></i> Approve</button>
                      <button class="btn-sm danger conc-act" data-act="reject" data-id="${id}"><i class="bi bi-x-lg"></i> Reject</button>
                    </div>
                  ` : ''}
                </div>
              `;
            }).join('');
      } else {
        body = `
          <button id="newTaskBtn" class="btn-primary-full"><i class="bi bi-plus-circle-fill"></i> Assign New Task</button>
          ${tasks.length === 0
            ? `<div class="empty-state"><i class="bi bi-list-task"></i><p>No department tasks assigned yet.</p></div>`
            : tasks.map(t => {
                const st = t.status || 'Pending';
                const pCls = st === 'Completed' ? 'pill-safe' : st === 'In Progress' ? 'pill-accent' : 'pill-warn';
                return `
                  <div class="m-card">
                    <div class="row-between">
                      <div>
                        <h4 class="card-title">${esc(t.title || t.description)}</h4>
                        <p class="card-meta">${esc(t.assigned_to_name || t.faculty_name || 'Faculty')} &middot; Due ${formatDate(t.due_date)}</p>
                      </div>
                      <span class="pill ${pCls}">${esc(st)}</span>
                    </div>
                  </div>
                `;
              }).join('')}
        `;
      }

      el.main.innerHTML = `
        <div class="seg-bar">
          <button class="seg-btn ${sub === 'concessions' ? 'active' : ''}" data-s="concessions">Concessions (${concessions.length})</button>
          <button class="seg-btn ${sub === 'tasks' ? 'active' : ''}" data-s="tasks">Tasks (${tasks.length})</button>
        </div>
        <div class="card-list">${body}</div>
      `;

      el.main.querySelectorAll('.seg-btn').forEach(b => { b.onclick = () => { sub = b.getAttribute('data-s'); draw(); }; });

      el.main.querySelectorAll('.conc-act').forEach(btn => {
        btn.onclick = async () => {
          const act = btn.getAttribute('data-act');
          const id = btn.getAttribute('data-id');
          btn.disabled = true;
          try {
            await api(`/hod/concessions/${id}/${act}`, { method: 'PATCH', body: { remarks: `${act}d via mobile` } });
            showToast(`Concession ${act}d!`);
            renderCurrentView(true);
          } catch (err) {
            showToast(err.message);
            btn.disabled = false;
          }
        };
      });

      const nt = document.getElementById('newTaskBtn');
      if (nt) {
        nt.onclick = () => {
          openSheet('Assign Department Task', `
            <form id="assignTaskForm" class="m-form">
              <div><label class="m-label">Task Title</label><input class="m-input" id="tTitle" required placeholder="e.g. Submit IA-2 Question Paper" /></div>
              <div>
                <label class="m-label">Assign To Faculty</label>
                <select class="m-select" id="tFac" required>
                  ${faculty.map(f => `<option value="${esc(f.faculty_id || f.id)}">${esc(f.name)} (${esc(f.faculty_id || '')})</option>`).join('')}
                </select>
              </div>
              <div><label class="m-label">Due Date</label><input class="m-input" id="tDue" type="date" required /></div>
              <div><label class="m-label">Description</label><textarea class="m-textarea" id="tDesc" rows="3" placeholder="Optional instructions..."></textarea></div>
              <button type="submit" class="btn-primary-full" id="tSubBtn">Assign Task</button>
            </form>
          `);
          document.getElementById('assignTaskForm').onsubmit = async (ev) => {
            ev.preventDefault();
            const b = document.getElementById('tSubBtn');
            b.disabled = true;
            try {
              await api('/hod/tasks', {
                method: 'POST',
                body: {
                  title: document.getElementById('tTitle').value.trim(),
                  assigned_to: document.getElementById('tFac').value,
                  faculty_id: document.getElementById('tFac').value,
                  due_date: document.getElementById('tDue').value,
                  description: document.getElementById('tDesc').value.trim(),
                  priority: 'Medium'
                }
              });
              closeSheet();
              showToast('Task assigned!');
              renderCurrentView(true);
            } catch (err) {
              showToast(err.message);
              b.disabled = false;
            }
          };
        };
      }
    };
    draw();
  });

  // HOD More Hub (Both My Faculty Teaching Desk AND HOD Department Governance!)
  registerView('hod:more', async () => {
    const facultyItems = [
      { id: 'faculty:attendance', title: 'Mark Attendance', sub: 'Daily register entry', icon: 'bi-calendar2-check-fill' },
      { id: 'faculty:cie', title: 'Enter CIE Marks', sub: 'IA-1, IA-2, IA-3 & CTA', icon: 'bi-pencil-square' },
      { id: 'shared:schedule', title: 'My Timetable', sub: 'My teaching slots', icon: 'bi-calendar-week', params: { personal: true } },
      { id: 'faculty:mentees', title: 'My Mentees', sub: 'Mentoring & parent msg', icon: 'bi-person-heart' },
      { id: 'faculty:eligibility', title: 'Eligibility', sub: 'At-risk & shortage', icon: 'bi-exclamation-triangle-fill' },
      { id: 'faculty:documents', title: 'My Documents', sub: 'Personal course vault', icon: 'bi-folder2-open' }
    ];
    const hodItems = [
      { id: 'hod:students', title: 'Students', sub: 'Directory & at-risk list', icon: 'bi-mortarboard-fill' },
      { id: 'hod:monitoring', title: 'Monitoring', sub: 'Attendance, CIE & eligibility', icon: 'bi-graph-up-arrow' },
      { id: 'hod:faculty', title: 'Faculty', sub: 'Staff roster & contacts', icon: 'bi-people-fill' },
      { id: 'hod:allocations', title: 'Allocations', sub: 'Subjects & mentors', icon: 'bi-diagram-3-fill' },
      { id: 'shared:schedule', title: 'Dept. Timetable', sub: 'All semesters & batches', icon: 'bi-calendar3' },
      { id: 'hod:meetings', title: 'Meetings (MoM)', sub: 'Schedule & minutes', icon: 'bi-journal-text' },
      { id: 'shared:announcements', title: 'Circulars', sub: 'Publish announcements', icon: 'bi-megaphone-fill' },
      { id: 'hod:budget', title: 'Dept. Budget', sub: 'Sanction & expenses', icon: 'bi-wallet2' },
      { id: 'hod:placements', title: 'ISE Placements', sub: 'ISE offers & CTC stats', icon: 'bi-briefcase-fill' },
      { id: 'shared:governance', title: 'BoS / BoE / PBSA', sub: 'Academic governance', icon: 'bi-award-fill' },
      { id: 'shared:mous', title: 'Dept. MoUs', sub: 'Industry partnerships', icon: 'bi-building-check' },
      { id: 'shared:reports', title: 'Dept. Reports', sub: 'Incharge folders', icon: 'bi-file-earmark-bar-graph' },
      { id: 'shared:audit', title: 'Audit Trail', sub: 'Activity logs', icon: 'bi-shield-check' },
      { id: 'shared:profile', title: 'My Profile', sub: 'Account & sign out', icon: 'bi-person-circle' }
    ];
    const renderGrid = (arr, group) => arr.map((it, idx) => `
      <button class="hub-tile" data-grp="${group}" data-idx="${idx}">
        <div class="hub-icon"><i class="bi ${it.icon}"></i></div>
        <strong>${it.title}</strong>
        <span>${it.sub}</span>
      </button>
    `).join('');

    el.main.innerHTML = `
      <div>
        <div class="section-head"><h3 class="section-title">My Faculty Desk (Teaching)</h3></div>
        <div class="hub-grid">${renderGrid(facultyItems, 'fac')}</div>
      </div>
      <div>
        <div class="section-head"><h3 class="section-title">HOD Department Governance</h3></div>
        <div class="hub-grid">${renderGrid(hodItems, 'hod')}</div>
      </div>
    `;
    el.main.querySelectorAll('.hub-tile').forEach(t => {
      t.onclick = () => {
        const arr = t.getAttribute('data-grp') === 'fac' ? facultyItems : hodItems;
        const item = arr[Number(t.getAttribute('data-idx'))];
        openView(item.id, item.title, item.params || {});
      };
    });
  });

  // HOD Students Directory & At-Risk
  registerView('hod:students', async () => {
    const [allRes, riskRes] = await Promise.all([
      api('/hod/students').catch(() => ({ data: [] })),
      api('/hod/students/at-risk').catch(() => ({ data: [] }))
    ]);
    const all = Array.isArray(allRes?.data) ? allRes.data : [];
    const risk = Array.isArray(riskRes?.data) ? riskRes.data : [];
    let sub = 'all';
    let q = '';

    const draw = () => {
      const src = sub === 'risk' ? risk : all;
      const filtered = q ? src.filter(s => `${s.name} ${s.usn || s.roll_number} ${s.semester}`.toLowerCase().includes(q.toLowerCase())) : src;
      el.main.innerHTML = `
        <div class="seg-bar">
          <button class="seg-btn ${sub === 'all' ? 'active' : ''}" data-s="all">All (${all.length})</button>
          <button class="seg-btn ${sub === 'risk' ? 'active' : ''}" data-s="risk">At-Risk (${risk.length})</button>
        </div>
        <div class="search-bar">
          <i class="bi bi-search"></i>
          <input id="stQ" type="search" placeholder="Search USN or student name..." value="${esc(q)}" />
        </div>
        <div class="card-list">
          ${filtered.length === 0
            ? `<div class="empty-state"><i class="bi bi-mortarboard"></i><p>No students found.</p></div>`
            : filtered.slice(0, 60).map(s => `
                <div class="m-card">
                  <div class="row-between">
                    <div>
                      <h4 class="card-title">${esc(s.name)}</h4>
                      <p class="card-meta">${esc(s.usn || s.roll_number || '')} &middot; Sem ${esc(s.semester || '—')} (${esc(s.section || 'A')})</p>
                    </div>
                    ${s.attendance_percentage != null
                      ? `<span class="pill ${Number(s.attendance_percentage) < 75 ? 'pill-danger' : 'pill-warn'}">${Number(s.attendance_percentage).toFixed(0)}%</span>`
                      : `<span class="pill pill-neutral">${esc(s.status || 'Active')}</span>`}
                  </div>
                </div>
              `).join('')}
        </div>
      `;
      el.main.querySelectorAll('.seg-btn').forEach(b => { b.onclick = () => { sub = b.getAttribute('data-s'); draw(); }; });
      const inp = document.getElementById('stQ');
      if (inp) {
        inp.oninput = (e) => {
          q = e.target.value;
          draw();
          const n = document.getElementById('stQ');
          if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); }
        };
      }
    };
    draw();
  });

  // HOD Academic Monitoring (Attendance, CIE & Eligibility Overview)
  registerView('hod:monitoring', async () => {
    const [attRes, cieRes, elRes] = await Promise.all([
      api('/hod/academic/attendance').catch(() => ({ data: [] })),
      api('/hod/academic/cie').catch(() => ({ data: [] })),
      api('/hod/academic/eligibility').catch(() => ({ data: [] }))
    ]);
    const att = Array.isArray(attRes?.data) ? attRes.data : [];
    const cie = Array.isArray(cieRes?.data) ? cieRes.data : [];
    const elig = Array.isArray(elRes?.data) ? elRes.data : [];
    let sub = 'attendance';

    const draw = () => {
      const src = sub === 'attendance' ? att : (sub === 'cie' ? cie : elig);
      el.main.innerHTML = `
        <div class="seg-bar">
          <button class="seg-btn ${sub === 'attendance' ? 'active' : ''}" data-s="attendance">Attendance (${att.length})</button>
          <button class="seg-btn ${sub === 'cie' ? 'active' : ''}" data-s="cie">CIE (${cie.length})</button>
          <button class="seg-btn ${sub === 'elig' ? 'active' : ''}" data-s="elig">Eligibility (${elig.length})</button>
        </div>
        <div class="card-list">
          ${src.length === 0
            ? `<div class="empty-state"><i class="bi bi-graph-up"></i><p>No academic monitoring records found.</p></div>`
            : src.slice(0, 50).map(r => {
                const title = r.subject_name || r.student_name || r.name || r.course_name || 'Record';
                const code = r.subject_code || r.course_code || r.usn || r.roll_number || '';
                const metric = sub === 'attendance'
                  ? `${Number(r.avg_attendance ?? r.attendance_percentage ?? r.percentage ?? 0).toFixed(1)}%`
                  : (sub === 'cie'
                    ? `Avg ${Number(r.avg_cie ?? r.calculated_cie ?? r.total_cie ?? 0).toFixed(1)}`
                    : esc(r.eligibility_status || r.status || 'Checked'));
                return `
                  <div class="m-card">
                    <div class="row-between">
                      <div>
                        <h4 class="card-title">${esc(title)}</h4>
                        <p class="card-meta">${esc(code)} ${r.semester ? '&middot; Sem ' + esc(r.semester) : ''}</p>
                      </div>
                      <span class="pill pill-accent">${metric}</span>
                    </div>
                  </div>
                `;
              }).join('')}
        </div>
      `;
      el.main.querySelectorAll('.seg-btn').forEach(b => { b.onclick = () => { sub = b.getAttribute('data-s'); draw(); }; });
    };
    draw();
  });

  // HOD Faculty Directory
  registerView('hod:faculty', async () => {
    const res = await api('/hod/faculty').catch(() => ({ data: [] }));
    const list = Array.isArray(res?.data) ? res.data : [];
    el.main.innerHTML = `
      <div class="card-list">
        ${list.length === 0
          ? `<div class="empty-state"><i class="bi bi-people"></i><p>No faculty members found.</p></div>`
          : list.map(f => `
              <div class="m-card">
                <div class="row-between">
                  <div>
                    <h4 class="card-title">${esc(f.name)}</h4>
                    <p class="card-meta">${esc(f.designation || 'Faculty')} &middot; ${esc(f.faculty_id || '')}</p>
                  </div>
                  ${f.phone ? `<a href="tel:${esc(f.phone)}" class="pill pill-accent" style="text-decoration:none;"><i class="bi bi-telephone"></i> Call</a>` : ''}
                </div>
              </div>
            `).join('')}
      </div>
    `;
  });

  // HOD Subject & Mentor Allocations
  registerView('hod:allocations', async () => {
    const [subRes, menRes] = await Promise.all([
      api('/hod/subject-allocations').catch(() => ({ data: [] })),
      api('/hod/mentor-allocations').catch(() => ({ data: [] }))
    ]);
    const subs = Array.isArray(subRes?.data) ? subRes.data : [];
    const mens = Array.isArray(menRes?.data) ? menRes.data : [];
    let tab = 'subjects';

    const draw = () => {
      const cards = tab === 'subjects'
        ? (subs.length === 0 ? `<div class="empty-state"><i class="bi bi-book"></i><p>No subject allocations found.</p></div>`
          : subs.map(a => `
              <div class="m-card">
                <div class="row-between">
                  <div>
                    <h4 class="card-title">${esc(a.subject_name || a.subject_code)}</h4>
                    <p class="card-meta">${esc(a.faculty_name || 'Unassigned')} &middot; Sem ${esc(a.semester || '—')}</p>
                  </div>
                  <span class="pill pill-accent">${esc(a.subject_code || '')}</span>
                </div>
              </div>
            `).join(''))
        : (mens.length === 0 ? `<div class="empty-state"><i class="bi bi-people"></i><p>No mentor allocations found.</p></div>`
          : mens.slice(0, 60).map(m => `
              <div class="m-card">
                <div class="row-between">
                  <div>
                    <h4 class="card-title">${esc(m.student_name || m.usn || 'Student')}</h4>
                    <p class="card-meta">Mentor: ${esc(m.faculty_name || m.mentor_name || '—')}</p>
                  </div>
                  <span class="pill pill-neutral">Sem ${esc(m.semester || '—')}</span>
                </div>
              </div>
            `).join(''));

      el.main.innerHTML = `
        <div class="seg-bar">
          <button class="seg-btn ${tab === 'subjects' ? 'active' : ''}" data-s="subjects">Subjects (${subs.length})</button>
          <button class="seg-btn ${tab === 'mentors' ? 'active' : ''}" data-s="mentors">Mentors (${mens.length})</button>
        </div>
        <div class="card-list">${cards}</div>
      `;
      el.main.querySelectorAll('.seg-btn').forEach(b => { b.onclick = () => { tab = b.getAttribute('data-s'); draw(); }; });
    };
    draw();
  });

  // HOD Meetings & Schedule
  registerView('hod:meetings', async () => {
    const res = await api('/hod/meetings').catch(() => api('/meetings').catch(() => ({ data: [] })));
    const list = Array.isArray(res?.data) ? res.data : [];
    el.main.innerHTML = `
      <button id="newMeetBtn" class="btn-primary-full"><i class="bi bi-calendar-plus-fill"></i> Schedule Meeting</button>
      <div class="card-list">
        ${list.length === 0
          ? `<div class="empty-state"><i class="bi bi-journal-text"></i><p>No department meetings recorded.</p></div>`
          : list.map(m => `
              <div class="m-card">
                <div class="row-between">
                  <h4 class="card-title">${esc(m.title || 'Department Meeting')}</h4>
                  <span class="pill pill-accent">${formatDate(m.meeting_date || m.date)}</span>
                </div>
                <p class="card-meta">${esc(m.venue || 'ISE Seminar Hall')} ${m.agenda ? '&middot; ' + esc(m.agenda) : ''}</p>
              </div>
            `).join('')}
      </div>
    `;
    document.getElementById('newMeetBtn').onclick = () => {
      openSheet('Schedule Meeting', `
        <form id="meetForm" class="m-form">
          <div><label class="m-label">Meeting Title</label><input class="m-input" id="mTitle" required placeholder="e.g. Monthly Academic Review" /></div>
          <div><label class="m-label">Date</label><input class="m-input" id="mDate" type="date" required /></div>
          <div><label class="m-label">Venue</label><input class="m-input" id="mVenue" placeholder="e.g. ISE Board Room" /></div>
          <div><label class="m-label">Agenda</label><textarea class="m-textarea" id="mAgenda" rows="3" placeholder="Key discussion points..."></textarea></div>
          <button type="submit" class="btn-primary-full" id="mSaveBtn">Create Meeting</button>
        </form>
      `);
      document.getElementById('meetForm').onsubmit = async (ev) => {
        ev.preventDefault();
        const b = document.getElementById('mSaveBtn');
        b.disabled = true;
        try {
          await api('/hod/meetings', {
            method: 'POST',
            body: {
              title: document.getElementById('mTitle').value.trim(),
              meeting_date: document.getElementById('mDate').value,
              venue: document.getElementById('mVenue').value.trim(),
              agenda: document.getElementById('mAgenda').value.trim()
            }
          });
          closeSheet();
          showToast('Meeting scheduled!');
          renderCurrentView(true);
        } catch (err) {
          showToast(err.message);
          b.disabled = false;
        }
      };
    };
  });

  // HOD Department Budget
  registerView('hod:budget', async () => {
    const [ovRes, expRes] = await Promise.all([
      api('/hod/budget/overview').catch(() => ({ data: {} })),
      api('/hod/budget/expenses').catch(() => ({ data: [] }))
    ]);
    const ov = ovRes?.data || ovRes || {};
    const expenses = Array.isArray(expRes?.data) ? expRes.data : [];

    el.main.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Sanctioned</span></div>
          <div class="kpi-val">₹${Number(ov.sanctioned_amount || ov.total_sanctioned || 0).toLocaleString('en-IN')}</div>
          <div class="kpi-sub">Approved grant</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Utilized</span></div>
          <div class="kpi-val">₹${Number(ov.utilized_amount || ov.total_spent || 0).toLocaleString('en-IN')}</div>
          <div class="kpi-sub">Logged expenses</div>
        </div>
      </div>
      <div class="card-list">
        ${expenses.length === 0
          ? `<div class="empty-state"><i class="bi bi-wallet2"></i><p>No budget expenses logged.</p></div>`
          : expenses.map(e => `
              <div class="m-card">
                <div class="row-between">
                  <div>
                    <h4 class="card-title">${esc(e.title || e.description || e.category)}</h4>
                    <p class="card-meta">${esc(e.category || 'Department')} &middot; ${formatDate(e.expense_date || e.created_at)}</p>
                  </div>
                  <span class="pill pill-accent">₹${Number(e.amount || 0).toLocaleString('en-IN')}</span>
                </div>
              </div>
            `).join('')}
      </div>
    `;
  });

  // HOD & Placement Incharge Placements View + Update Form (ISE Focused)
  registerView('hod:placements', async () => {
    const res = await api('/placements').catch(() => ({ data: {} }));
    const d = res?.data || res || {};
    el.main.innerHTML = `
      <div class="m-hero">
        <div class="m-hero-eyebrow">Dept. of ISE &middot; Placements</div>
        <h2>ISE Placement Summary</h2>
        <p>Academic Year ${esc(d.academic_year || '2025–26')} &middot; SDMCET Dharwad</p>
      </div>
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">ISE Placed</span><span class="kpi-icon-badge"><i class="bi bi-person-check-fill"></i></span></div>
          <div class="kpi-val">${esc(d.ise_placed ?? '—')}</div>
          <div class="kpi-sub">ISE students placed</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">ISE Offers</span><span class="kpi-icon-badge"><i class="bi bi-briefcase-fill"></i></span></div>
          <div class="kpi-val">${esc(d.ise_offers ?? '—')}</div>
          <div class="kpi-sub">Total ISE offers</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Highest CTC</span><span class="kpi-icon-badge"><i class="bi bi-graph-up-arrow"></i></span></div>
          <div class="kpi-val">${esc(d.highest_ctc || '—')}</div>
          <div class="kpi-sub">LPA package</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Average CTC</span><span class="kpi-icon-badge"><i class="bi bi-award-fill"></i></span></div>
          <div class="kpi-val">${esc(d.average_ctc || d.avg_ctc || '—')}</div>
          <div class="kpi-sub">LPA package</div>
        </div>
      </div>
      <button id="editPlcBtn" class="btn-primary-full"><i class="bi bi-pencil-square"></i> Update ISE Placement Stats</button>
    `;

    document.getElementById('editPlcBtn').onclick = () => {
      openSheet('Update ISE Placement Stats', `
        <form id="plcForm" class="m-form">
          <div><label class="m-label">ISE Students Placed</label><input class="m-input" id="pIseP" type="number" value="${esc(d.ise_placed ?? 0)}" required /></div>
          <div><label class="m-label">ISE Total Offers</label><input class="m-input" id="pIseO" type="number" value="${esc(d.ise_offers ?? 0)}" required /></div>
          <div><label class="m-label">Highest CTC (LPA)</label><input class="m-input" id="pHigh" value="${esc(d.highest_ctc ?? '')}" /></div>
          <div><label class="m-label">Average CTC (LPA)</label><input class="m-input" id="pAvg" value="${esc(d.average_ctc ?? d.avg_ctc ?? '')}" /></div>
          <button type="submit" class="btn-primary-full" id="plcSaveBtn">Save &amp; Sync to HOD</button>
        </form>
      `);
      document.getElementById('plcForm').onsubmit = async (ev) => {
        ev.preventDefault();
        const b = document.getElementById('plcSaveBtn');
        b.disabled = true;
        try {
          await api('/placements', {
            method: 'POST',
            body: {
              total_offers: d.total_offers ?? Number(document.getElementById('pIseO').value),
              students_placed: d.students_placed ?? Number(document.getElementById('pIseP').value),
              ise_placed: Number(document.getElementById('pIseP').value),
              ise_offers: Number(document.getElementById('pIseO').value),
              highest_ctc: document.getElementById('pHigh').value.trim(),
              average_ctc: document.getElementById('pAvg').value.trim()
            }
          });
          closeSheet();
          showToast('ISE placement stats updated!');
          renderCurrentView(true);
        } catch (err) {
          showToast(err.message);
          b.disabled = false;
        }
      };
    };
  });

  // =========================================================
  // ADMIN SCREENS (Strictly Dept. of ISE — 100% Live Data)
  // =========================================================
  registerView('admin:home', async ({ force }) => {
    if (force || !state.cache.adminOverview) {
      const [ovRes, annRes] = await Promise.all([
        api('/admin/overview').catch(() => ({ data: {} })),
        api('/announcements').catch(() => ({ data: [] }))
      ]);
      state.cache.adminOverview = ovRes?.data || ovRes || {};
      state.cache.adminAnnouncements = Array.isArray(annRes?.data) ? annRes.data : [];
    }
    const d = state.cache.adminOverview;
    const s = d.stats || d.kpis || d || {};
    const cfg = d.academic_config || {};
    const roles = Array.isArray(d.users_by_role) ? d.users_by_role : [];
    const subjects = Array.isArray(d.subjects_summary) ? d.subjects_summary : [];
    const activities = Array.isArray(d.recent_activities) ? d.recent_activities : [];
    const anns = state.cache.adminAnnouncements || [];

    const academicYear = cfg.academic_year || '2025–26';
    const semTerm = cfg.semester_term || 'Odd Semester';
    const minAtt = cfg.minimum_attendance ?? cfg.min_attendance_percentage ?? 75;
    const minCie = cfg.minimum_cie ?? cfg.min_cie_marks ?? 20;

    el.main.innerHTML = `
      <div class="m-hero">
        <div class="m-hero-eyebrow"><i class="bi bi-shield-check"></i> ISE Department Office</div>
        <h2>${getGreeting()}, ${esc(firstName(state.user?.name || 'Admin'))}</h2>
        <p>Dept. of Information Science &amp; Engineering &middot; SDMCET</p>
      </div>

      <div class="quick-chips">
        <button class="q-chip" data-tab="admin:students"><i class="bi bi-mortarboard-fill"></i> Students</button>
        <button class="q-chip" data-go="admin:faculty" data-t="ISE Faculty"><i class="bi bi-people-fill"></i> Faculty</button>
        <button class="q-chip" data-go="admin:subjects" data-t="ISE Subjects"><i class="bi bi-book-fill"></i> Subjects</button>
        <button class="q-chip" data-tab="admin:users"><i class="bi bi-person-gear"></i> Users</button>
        <button class="q-chip" data-go="shared:audit" data-t="Audit Trail"><i class="bi bi-shield-lock"></i> Audit</button>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card clickable" data-tab="admin:students">
          <div class="kpi-top"><span class="kpi-label">ISE Students</span><span class="kpi-icon-badge"><i class="bi bi-mortarboard-fill"></i></span></div>
          <div class="kpi-val">${s.total_students ?? 0}</div>
          <div class="kpi-sub">${s.active_students ?? 0} active &middot; ${s.inactive_students ?? 0} inactive</div>
        </div>
        <div class="kpi-card clickable" data-go="admin:faculty" data-t="ISE Faculty">
          <div class="kpi-top"><span class="kpi-label">ISE Faculty</span><span class="kpi-icon-badge safe"><i class="bi bi-people-fill"></i></span></div>
          <div class="kpi-val">${s.total_faculty ?? 0}</div>
          <div class="kpi-sub">${s.active_faculty ?? 0} active staff</div>
        </div>
        <div class="kpi-card clickable" data-tab="admin:users">
          <div class="kpi-top"><span class="kpi-label">Accounts</span><span class="kpi-icon-badge"><i class="bi bi-person-badge-fill"></i></span></div>
          <div class="kpi-val">${s.total_users ?? 0}</div>
          <div class="kpi-sub">${s.active_accounts ?? 0} active accounts</div>
        </div>
        <div class="kpi-card clickable" data-go="admin:subjects" data-t="ISE Subjects">
          <div class="kpi-top"><span class="kpi-label">ISE Courses</span><span class="kpi-icon-badge warn"><i class="bi bi-journal-bookmark-fill"></i></span></div>
          <div class="kpi-val">${s.total_subjects ?? subjects.length}</div>
          <div class="kpi-sub">Configured subjects</div>
        </div>
      </div>

      <div class="m-card">
        <div class="section-head" style="margin-bottom:10px;">
          <h3 class="section-title">Active Academic Config</h3>
          <button class="section-link" id="editCfgBtn"><i class="bi bi-sliders"></i> Edit</button>
        </div>
        <div class="config-strip">
          <div class="cfg-pill"><span>Academic Year</span><strong>${esc(academicYear)}</strong></div>
          <div class="cfg-pill"><span>Term</span><strong>${esc(semTerm)}</strong></div>
          <div class="cfg-pill"><span>Min Attendance</span><strong>${esc(minAtt)}%</strong></div>
          <div class="cfg-pill"><span>Min CIE</span><strong>${esc(minCie)} / 50</strong></div>
        </div>
      </div>

      ${roles.length > 0 ? `
        <div class="m-card">
          <div class="section-head" style="margin-bottom:10px;">
            <h3 class="section-title">ISE Role Distribution</h3>
            <button class="section-link" data-tab="admin:users">Manage</button>
          </div>
          <div class="wl-metrics" style="margin-top:0; padding-top:0; border-top:none; grid-template-columns:repeat(${Math.min(roles.length, 4)}, 1fr);">
            ${roles.slice(0, 4).map(r => `
              <div class="wl-cell">
                <span>${esc(r.role)}</span>
                <strong>${esc(r.count)}</strong>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <div>
        <div class="section-head">
          <h3 class="section-title">Recent Admin Activity</h3>
          <button class="section-link" data-go="shared:audit" data-t="Audit Trail">View All</button>
        </div>
        <div class="card-list">
          ${activities.length === 0
            ? `<div class="empty-state"><i class="bi bi-clock-history"></i><p>No recent administrative activity recorded.</p></div>`
            : activities.slice(0, 5).map(a => `
                <div class="m-card activity-item">
                  <div class="row-between">
                    <div style="min-width:0;">
                      <h4 class="card-title">${esc(a.action || 'Action')}</h4>
                      <p class="card-meta">${esc(a.user_identifier || 'System')}${a.affected_record ? ' &middot; ' + esc(a.affected_record) : ''}</p>
                    </div>
                    <span class="pill pill-neutral">${formatDate(a.timestamp || a.created_at)}</span>
                  </div>
                </div>
              `).join('')}
        </div>
      </div>

      <div>
        <div class="section-head">
          <h3 class="section-title">ISE Circulars</h3>
          <button class="section-link" data-go="shared:announcements" data-t="ISE Circulars">All Circulars</button>
        </div>
        <div class="card-list">
          ${anns.length === 0
            ? `<div class="empty-state"><i class="bi bi-megaphone"></i><p>No recent ISE circulars.</p></div>`
            : anns.slice(0, 3).map(a => `
                <div class="m-card">
                  <div class="row-between">
                    <h4 class="card-title">${esc(a.title)}</h4>
                    <span class="pill pill-accent">${formatDate(a.created_at)}</span>
                  </div>
                  <p class="card-meta" style="margin-top:4px;">${esc((a.message || a.content || '').slice(0, 110))}${(a.message || a.content || '').length > 110 ? '…' : ''}</p>
                </div>
              `).join('')}
        </div>
      </div>
    `;

    el.main.querySelectorAll('[data-go]').forEach(b => {
      b.onclick = () => openView(b.getAttribute('data-go'), b.getAttribute('data-t'));
    });
    el.main.querySelectorAll('[data-tab]').forEach(b => {
      b.onclick = () => switchTab(b.getAttribute('data-tab'));
    });

    const editCfgBtn = document.getElementById('editCfgBtn');
    if (editCfgBtn) {
      editCfgBtn.onclick = () => {
        openSheet('ISE Academic Configuration', `
          <form id="cfgForm" class="m-form">
            <div><label class="m-label">Academic Year</label><input class="m-input" id="cfgYr" value="${esc(academicYear)}" required /></div>
            <div>
              <label class="m-label">Semester Term</label>
              <select class="m-select" id="cfgTerm">
                <option value="Odd Semester" ${String(semTerm).toLowerCase().includes('odd') ? 'selected' : ''}>Odd Semester</option>
                <option value="Even Semester" ${String(semTerm).toLowerCase().includes('even') ? 'selected' : ''}>Even Semester</option>
              </select>
            </div>
            <div><label class="m-label">Minimum Attendance (%)</label><input class="m-input" id="cfgAtt" type="number" min="0" max="100" value="${esc(minAtt)}" required /></div>
            <div><label class="m-label">Minimum CIE (out of 50)</label><input class="m-input" id="cfgCie" type="number" min="0" max="50" value="${esc(minCie)}" required /></div>
            <button type="submit" class="btn-primary-full" id="cfgSaveBtn">Save Configuration</button>
          </form>
        `);
        document.getElementById('cfgForm').onsubmit = async (ev) => {
          ev.preventDefault();
          const b = document.getElementById('cfgSaveBtn');
          b.disabled = true;
          try {
            await api('/admin/config', {
              method: 'PUT',
              body: {
                academic_year: document.getElementById('cfgYr').value.trim(),
                semester_term: document.getElementById('cfgTerm').value,
                minimum_attendance: Number(document.getElementById('cfgAtt').value),
                minimum_cie: Number(document.getElementById('cfgCie').value)
              }
            });
            closeSheet();
            showToast('ISE configuration updated!');
            delete state.cache.adminOverview;
            renderCurrentView(true);
          } catch (err) {
            showToast(err.message);
            b.disabled = false;
          }
        };
      };
    }
  });

  // Admin Users & Roles Tab (With Role Filter Pills)
  registerView('admin:users', async () => {
    const res = await api('/admin/users').catch(() => ({ data: [] }));
    const users = Array.isArray(res?.data) ? res.data : [];
    let q = '';
    let roleFilter = 'all';

    const draw = () => {
      const byRole = roleFilter === 'all' ? users : users.filter(u => String(u.role || '').toLowerCase() === roleFilter);
      const filtered = q ? byRole.filter(u => `${u.name} ${u.email} ${u.role} ${u.identifier || ''}`.toLowerCase().includes(q.toLowerCase())) : byRole;
      el.main.innerHTML = `
        <div class="search-bar">
          <i class="bi bi-search"></i>
          <input id="uQ" type="search" placeholder="Search ISE users by name, ID or email..." value="${esc(q)}" />
        </div>
        <div class="filter-strip">
          ${['all', 'student', 'faculty', 'hod', 'admin'].map(r => `
            <button class="f-pill ${roleFilter === r ? 'active' : ''}" data-rf="${r}">
              ${r === 'all' ? `All (${users.length})` : r.toUpperCase()}
            </button>
          `).join('')}
        </div>
        <div class="card-list">
          ${filtered.length === 0
            ? `<div class="empty-state"><i class="bi bi-person-x"></i><p>No users match this filter.</p></div>`
            : filtered.slice(0, 80).map(u => {
                const active = u.is_active !== false && String(u.status || 'Active').toLowerCase() !== 'inactive';
                const uid = u.user_id || u.id;
                return `
                  <div class="m-card">
                    <div class="row-between">
                      <div style="min-width:0;">
                        <h4 class="card-title">${esc(u.name || u.identifier || u.email)}</h4>
                        <p class="card-meta">${esc(u.role || 'user').toUpperCase()} &middot; ${esc(u.identifier || u.email || '')}</p>
                      </div>
                      <button class="pill ${active ? 'pill-safe' : 'pill-danger'} toggle-u-btn" data-id="${uid}" data-next="${active ? 'Inactive' : 'Active'}" style="cursor:pointer;">
                        ${active ? 'Active' : 'Inactive'}
                      </button>
                    </div>
                  </div>
                `;
              }).join('')}
        </div>
      `;
      const inp = document.getElementById('uQ');
      if (inp) {
        inp.oninput = (e) => {
          q = e.target.value;
          draw();
          const n = document.getElementById('uQ');
          if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); }
        };
      }
      el.main.querySelectorAll('[data-rf]').forEach(btn => {
        btn.onclick = () => { roleFilter = btn.getAttribute('data-rf'); draw(); };
      });
      el.main.querySelectorAll('.toggle-u-btn').forEach(btn => {
        btn.onclick = async () => {
          btn.disabled = true;
          const next = btn.getAttribute('data-next');
          try {
            await api(`/admin/users/${btn.getAttribute('data-id')}/status`, {
              method: 'PATCH',
              body: { status: next, is_active: next === 'Active' }
            });
            showToast(`User set to ${next}`);
            delete state.cache.adminOverview;
            renderCurrentView(true);
          } catch (err) {
            showToast(err.message);
            btn.disabled = false;
          }
        };
      });
    };
    draw();
  });

  // Admin Students Tab (Semester Filter + Search + Add ISE Student)
  registerView('admin:students', async () => {
    const res = await api('/admin/students').catch(() => ({ data: [] }));
    const list = Array.isArray(res?.data) ? res.data : [];
    const sems = [...new Set(list.map(s => Number(s.semester)).filter(Boolean))].sort((a, b) => a - b);
    let q = '';
    let semFilter = 'all';

    const draw = () => {
      const bySem = semFilter === 'all' ? list : list.filter(s => String(s.semester) === String(semFilter));
      const filtered = q ? bySem.filter(s => `${s.name} ${s.usn || s.roll_number} ${s.semester} ${s.section || ''}`.toLowerCase().includes(q.toLowerCase())) : bySem;
      el.main.innerHTML = `
        <button id="addStudBtn" class="btn-primary-full"><i class="bi bi-person-plus-fill"></i> Add ISE Student</button>
        <div class="search-bar">
          <i class="bi bi-search"></i>
          <input id="asQ" type="search" placeholder="Search ${list.length} ISE students by USN or name..." value="${esc(q)}" />
        </div>
        ${sems.length > 0 ? `
          <div class="filter-strip">
            <button class="f-pill ${semFilter === 'all' ? 'active' : ''}" data-sf="all">All (${list.length})</button>
            ${sems.map(sm => `<button class="f-pill ${String(semFilter) === String(sm) ? 'active' : ''}" data-sf="${sm}">Sem ${sm}</button>`).join('')}
          </div>
        ` : ''}
        <div class="card-list">
          ${filtered.length === 0
            ? `<div class="empty-state"><i class="bi bi-mortarboard"></i><p>No ISE students found.</p></div>`
            : filtered.slice(0, 80).map(s => `
                <div class="m-card">
                  <div class="row-between">
                    <div style="min-width:0;">
                      <h4 class="card-title">${esc(s.name)}</h4>
                      <p class="card-meta">${esc(s.usn || s.roll_number || '')} &middot; Sem ${esc(s.semester || '—')} (${esc(s.section || 'A')})</p>
                    </div>
                    <span class="pill ${String(s.status || 'Active') === 'Active' ? 'pill-safe' : 'pill-neutral'}">${esc(s.status || 'Active')}</span>
                  </div>
                </div>
              `).join('')}
        </div>
      `;
      const inp = document.getElementById('asQ');
      if (inp) {
        inp.oninput = (e) => {
          q = e.target.value;
          draw();
          const n = document.getElementById('asQ');
          if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); }
        };
      }
      el.main.querySelectorAll('[data-sf]').forEach(btn => {
        btn.onclick = () => { semFilter = btn.getAttribute('data-sf'); draw(); };
      });
      document.getElementById('addStudBtn').onclick = () => {
        openSheet('Add New ISE Student', `
          <form id="newStudForm" class="m-form">
            <div><label class="m-label">USN</label><input class="m-input" id="nsUsn" required placeholder="e.g. 2SD24IS099" /></div>
            <div><label class="m-label">Full Name</label><input class="m-input" id="nsName" required placeholder="Student full name" /></div>
            <div><label class="m-label">Email</label><input class="m-input" id="nsEmail" type="email" required placeholder="student@sdmcet.ac.in" /></div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
              <div><label class="m-label">Semester</label><input class="m-input" id="nsSem" type="number" min="1" max="8" value="5" required /></div>
              <div>
                <label class="m-label">Section</label>
                <select class="m-select" id="nsSec">
                  <option value="A">Section A</option>
                  <option value="B">Section B</option>
                </select>
              </div>
            </div>
            <button type="submit" class="btn-primary-full" id="nsSave">Create Student</button>
          </form>
        `);
        document.getElementById('newStudForm').onsubmit = async (ev) => {
          ev.preventDefault();
          const b = document.getElementById('nsSave');
          b.disabled = true;
          try {
            await api('/admin/students', {
              method: 'POST',
              body: {
                usn: document.getElementById('nsUsn').value.trim().toUpperCase(),
                roll_number: document.getElementById('nsUsn').value.trim().toUpperCase(),
                name: document.getElementById('nsName').value.trim(),
                email: document.getElementById('nsEmail').value.trim(),
                semester: Number(document.getElementById('nsSem').value),
                section: document.getElementById('nsSec').value,
                department: 'Information Science & Engineering'
              }
            });
            closeSheet();
            showToast('ISE student added!');
            delete state.cache.adminOverview;
            renderCurrentView(true);
          } catch (err) {
            showToast(err.message);
            b.disabled = false;
          }
        };
      };
    };
    draw();
  });

  // Admin More Hub (Strictly ISE Department)
  registerView('admin:more', async () => {
    const items = [
      { id: 'admin:faculty', title: 'ISE Faculty', sub: 'Manage teaching staff', icon: 'bi-people-fill' },
      { id: 'admin:subjects', title: 'ISE Subjects', sub: 'Courses & credits', icon: 'bi-book-fill' },
      { id: 'admin:graduated', title: 'ISE Alumni', sub: 'Graduated students', icon: 'bi-award-fill' },
      { id: 'hod:workload', title: 'Workload', sub: 'Faculty contact hours', icon: 'bi-clock-history' },
      { id: 'hod:approvals', title: 'Approvals', sub: 'Concessions & tasks', icon: 'bi-check2-square' },
      { id: 'shared:schedule', title: 'Timetable', sub: 'ISE master schedule', icon: 'bi-calendar3' },
      { id: 'shared:announcements', title: 'Circulars', sub: 'Publish ISE notices', icon: 'bi-megaphone-fill' },
      { id: 'shared:notifications', title: 'Notifications', sub: 'System alerts', icon: 'bi-bell-fill' },
      { id: 'shared:mous', title: 'ISE MoUs', sub: 'Industry partnerships', icon: 'bi-building-check' },
      { id: 'shared:reports', title: 'ISE Reports', sub: 'Incharge folders', icon: 'bi-file-earmark-bar-graph' },
      { id: 'shared:audit', title: 'Audit Trail', sub: 'System security logs', icon: 'bi-shield-check' },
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

  registerView('admin:faculty', async () => {
    const res = await api('/admin/faculty').catch(() => ({ data: [] }));
    const list = Array.isArray(res?.data) ? res.data : [];
    let q = '';

    const draw = () => {
      const filtered = q ? list.filter(f => `${f.name} ${f.faculty_id} ${f.designation} ${f.email || ''}`.toLowerCase().includes(q.toLowerCase())) : list;
      el.main.innerHTML = `
        <button id="addFacBtn" class="btn-primary-full"><i class="bi bi-person-plus-fill"></i> Add ISE Faculty</button>
        <div class="search-bar">
          <i class="bi bi-search"></i>
          <input id="afQ" type="search" placeholder="Search ${list.length} ISE faculty members..." value="${esc(q)}" />
        </div>
        <div class="card-list">
          ${filtered.length === 0
            ? `<div class="empty-state"><i class="bi bi-people"></i><p>No ISE faculty records found.</p></div>`
            : filtered.map(f => `
                <div class="m-card">
                  <div class="row-between">
                    <div style="min-width:0;">
                      <h4 class="card-title">${esc(f.name)}</h4>
                      <p class="card-meta">${esc(f.designation || 'Faculty')} &middot; ${esc(f.faculty_id || '')}</p>
                      ${f.email ? `<p class="card-meta" style="font-size:11px;">${esc(f.email)}</p>` : ''}
                    </div>
                    <span class="pill ${String(f.status || 'Active') === 'Active' ? 'pill-safe' : 'pill-neutral'}">${esc(f.status || 'Active')}</span>
                  </div>
                </div>
              `).join('')}
        </div>
      `;
      const inp = document.getElementById('afQ');
      if (inp) {
        inp.oninput = (e) => {
          q = e.target.value;
          draw();
          const n = document.getElementById('afQ');
          if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); }
        };
      }
      document.getElementById('addFacBtn').onclick = () => {
        openSheet('Add ISE Faculty Member', `
          <form id="newFacForm" class="m-form">
            <div><label class="m-label">Faculty ID</label><input class="m-input" id="nfId" required placeholder="e.g. ISDT45" /></div>
            <div><label class="m-label">Full Name</label><input class="m-input" id="nfName" required placeholder="Prof. Full Name" /></div>
            <div><label class="m-label">Email</label><input class="m-input" id="nfEmail" type="email" required placeholder="faculty@sdmcet.ac.in" /></div>
            <div><label class="m-label">Designation</label><input class="m-input" id="nfDesig" value="Assistant Professor" required /></div>
            <button type="submit" class="btn-primary-full" id="nfSave">Create Faculty</button>
          </form>
        `);
        document.getElementById('newFacForm').onsubmit = async (ev) => {
          ev.preventDefault();
          const b = document.getElementById('nfSave');
          b.disabled = true;
          try {
            await api('/admin/faculty', {
              method: 'POST',
              body: {
                faculty_id: document.getElementById('nfId').value.trim().toUpperCase(),
                name: document.getElementById('nfName').value.trim(),
                email: document.getElementById('nfEmail').value.trim(),
                designation: document.getElementById('nfDesig').value.trim(),
                department: 'Information Science & Engineering'
              }
            });
            closeSheet();
            showToast('ISE faculty member added!');
            delete state.cache.adminOverview;
            renderCurrentView(true);
          } catch (err) {
            showToast(err.message);
            b.disabled = false;
          }
        };
      };
    };
    draw();
  });

  registerView('admin:subjects', async () => {
    const res = await api('/admin/subjects').catch(() => ({ data: [] }));
    const list = Array.isArray(res?.data) ? res.data : [];
    const sems = [...new Set(list.map(s => Number(s.semester)).filter(Boolean))].sort((a, b) => a - b);
    let q = '';
    let semFilter = 'all';

    const draw = () => {
      const bySem = semFilter === 'all' ? list : list.filter(s => String(s.semester) === String(semFilter));
      const filtered = q ? bySem.filter(s => `${s.code || s.subject_code || ''} ${s.name || s.subject_name || ''} ${s.course_type || ''}`.toLowerCase().includes(q.toLowerCase())) : bySem;
      el.main.innerHTML = `
        <button id="addSubBtn" class="btn-primary-full"><i class="bi bi-journal-plus"></i> Add ISE Subject</button>
        <div class="search-bar">
          <i class="bi bi-search"></i>
          <input id="subQ" type="search" placeholder="Search ${list.length} ISE subjects by code or title..." value="${esc(q)}" />
        </div>
        ${sems.length > 0 ? `
          <div class="filter-strip">
            <button class="f-pill ${semFilter === 'all' ? 'active' : ''}" data-ss="all">All (${list.length})</button>
            ${sems.map(sm => `<button class="f-pill ${String(semFilter) === String(sm) ? 'active' : ''}" data-ss="${sm}">Sem ${sm}</button>`).join('')}
          </div>
        ` : ''}
        <div class="card-list">
          ${filtered.length === 0
            ? `<div class="empty-state"><i class="bi bi-book"></i><p>No ISE subjects configured.</p></div>`
            : filtered.map(s => `
                <div class="m-card">
                  <div class="row-between">
                    <div style="min-width:0;">
                      <h4 class="card-title">${esc(s.subject_name || s.name)}</h4>
                      <p class="card-meta">${esc(s.code || s.subject_code || '—')} &middot; Sem ${esc(s.semester || '—')} &middot; ${esc(s.credits || 3)} Credits</p>
                    </div>
                    <span class="pill pill-accent">${esc(s.course_type || 'Core')}</span>
                  </div>
                </div>
              `).join('')}
        </div>
      `;
      const inp = document.getElementById('subQ');
      if (inp) {
        inp.oninput = (e) => {
          q = e.target.value;
          draw();
          const n = document.getElementById('subQ');
          if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); }
        };
      }
      el.main.querySelectorAll('[data-ss]').forEach(btn => {
        btn.onclick = () => { semFilter = btn.getAttribute('data-ss'); draw(); };
      });
      document.getElementById('addSubBtn').onclick = () => {
        openSheet('Add ISE Subject', `
          <form id="newSubForm" class="m-form">
            <div><label class="m-label">Course Code</label><input class="m-input" id="nsubCode" required placeholder="e.g. 22UISC501" /></div>
            <div><label class="m-label">Course Name</label><input class="m-input" id="nsubName" required placeholder="Subject title" /></div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
              <div><label class="m-label">Semester</label><input class="m-input" id="nsubSem" type="number" min="1" max="8" value="5" required /></div>
              <div><label class="m-label">Credits</label><input class="m-input" id="nsubCred" type="number" min="1" max="6" value="4" required /></div>
            </div>
            <div>
              <label class="m-label">Course Type</label>
              <select class="m-select" id="nsubType">
                <option value="Core">Core</option>
                <option value="Laboratory">Laboratory</option>
                <option value="Program Elective">Program Elective</option>
                <option value="Open Elective">Open Elective</option>
              </select>
            </div>
            <button type="submit" class="btn-primary-full" id="nsubSave">Add Subject</button>
          </form>
        `);
        document.getElementById('newSubForm').onsubmit = async (ev) => {
          ev.preventDefault();
          const b = document.getElementById('nsubSave');
          b.disabled = true;
          try {
            await api('/admin/subjects', {
              method: 'POST',
              body: {
                code: document.getElementById('nsubCode').value.trim().toUpperCase(),
                name: document.getElementById('nsubName').value.trim(),
                semester: Number(document.getElementById('nsubSem').value),
                credits: Number(document.getElementById('nsubCred').value),
                course_type: document.getElementById('nsubType').value,
                department: 'Information Science & Engineering'
              }
            });
            closeSheet();
            showToast('ISE subject added!');
            delete state.cache.adminOverview;
            renderCurrentView(true);
          } catch (err) {
            showToast(err.message);
            b.disabled = false;
          }
        };
      };
    };
    draw();
  });

  registerView('admin:graduated', async () => {
    const res = await api('/admin/graduated-students').catch(() => ({ data: [] }));
    const list = Array.isArray(res?.data) ? res.data : [];
    el.main.innerHTML = `
      <div class="card-list">
        ${list.length === 0
          ? `<div class="empty-state"><i class="bi bi-award"></i><p>No graduated ISE student records archived yet.</p></div>`
          : list.slice(0, 60).map(s => `
              <div class="m-card">
                <div class="row-between">
                  <div>
                    <h4 class="card-title">${esc(s.name)}</h4>
                    <p class="card-meta">${esc(s.usn || s.roll_number || '')} &middot; Batch ${esc(s.graduation_year || s.batch || '—')}</p>
                  </div>
                  <span class="pill pill-safe">Graduated</span>
                </div>
              </div>
            `).join('')}
      </div>
    `;
  });
})();
