/**
 * WorkSphere Mobile — Student Role Screens
 */
(function () {
  const { state, el, api, esc, formatDate, getGreeting, firstName, showToast, openSheet, closeSheet, registerView, openView, switchTab, renderCurrentView } = window.WSApp;

  async function getStudentOverview(force = false) {
    if (!force && state.cache.studentOverview) return state.cache.studentOverview;
    const [res, elRes] = await Promise.all([
      api('/student/me/overview'),
      api('/student/electives').catch(() => null)
    ]);
    const ov = (res && res.data) ? res.data : (res || {});
    const elData = elRes ? (elRes.data || elRes) : null;
    if (elData) state.cache.studentElectives = elData;

    // Client-side safeguard: hide unchosen electives (e.g., hide HCI when ADS is chosen) & ensure chosen elective is shown
    if (elData && Array.isArray(elData.selected_electives) && elData.selected_electives.length > 0) {
      const selectedIds = new Set(elData.selected_electives.map(s => Number(s.subject_id)));
      const selectedCodes = new Set(elData.selected_electives.map(s => String(s.subject_code || s.code || '').toUpperCase()));
      const selectedTypes = new Set(elData.selected_electives.map(s => s.elective_type));
      const unchosenCodes = new Set(
        [...(elData.program_electives || []), ...(elData.open_electives || [])]
          .filter(s => selectedTypes.has(s.course_type) && !selectedIds.has(Number(s.subject_id)) && !selectedCodes.has(String(s.code || '').toUpperCase()))
          .map(s => String(s.code || '').toUpperCase())
      );

      const keepRow = (row) => {
        const c = String(row.course_code || row.subject_code || '').toUpperCase();
        return !unchosenCodes.has(c);
      };

      if (Array.isArray(ov.subject_table)) {
        ov.subject_table = ov.subject_table.filter(keepRow);
        // Ensure chosen electives appear in subject_table even if not yet seeded in attendance
        for (const sel of elData.selected_electives) {
          const sc = String(sel.subject_code || '').toUpperCase();
          const exists = ov.subject_table.some(r => String(r.course_code || '').toUpperCase() === sc);
          if (!exists) {
            ov.subject_table.push({
              course_id: sel.subject_id,
              course_code: sel.subject_code,
              course_name: sel.subject_name,
              held: 0,
              attended: 0,
              attendance_pct: 0,
              status: 'Pending'
            });
          }
        }
      }
      if (Array.isArray(ov.marks_by_course)) {
        ov.marks_by_course = ov.marks_by_course.filter(keepRow);
      }
    }

    state.cache.studentOverview = ov;
    return ov;
  }

  function avgAtt(subjects) {
    if (!subjects || !subjects.length) return null;
    const vals = subjects.map(s => Number(s.attendance_pct ?? s.attendance_percentage ?? s.percentage)).filter(v => !isNaN(v));
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
  }

  // 1. Student Home
  registerView('student:home', async ({ force }) => {
    const data = await getStudentOverview(force);
    const p = data.profile || data.student || state.user || {};
    const subjects = data.subject_table || data.subjects || data.attendance_summary || data.courses || [];
    const overall = data.kpis?.overall_attendance_pct ?? data.overall_attendance ?? data.kpis?.overall_attendance ?? avgAtt(subjects);
    const eligible = subjects.filter(s => Number(s.attendance_pct ?? s.attendance_percentage ?? s.percentage ?? 0) >= 85).length;

    el.main.innerHTML = `
      <div class="m-hero">
        <div class="m-hero-eyebrow">${esc(p.roll_number || p.usn || 'Student Portal')}</div>
        <h2>${getGreeting()}, ${esc(firstName(p.name || state.user?.name || 'Student'))}</h2>
        <p>Sem ${esc(p.semester || '—')} &middot; Sec ${esc(p.section || 'A')} &middot; CGPA ${esc(p.cgpa || data.kpis?.cgpa || '—')}</p>
      </div>

      <div class="quick-chips">
        <button class="q-chip" data-go="student:concessions" data-t="Concessions"><i class="bi bi-file-earmark-check-fill"></i> Concessions</button>
        <button class="q-chip" data-go="student:mentor" data-t="My Mentor"><i class="bi bi-person-badge-fill"></i> My Mentor</button>
        <button class="q-chip" data-go="student:electives" data-t="Electives"><i class="bi bi-ui-checks"></i> Electives</button>
        <button class="q-chip" data-go="shared:announcements" data-t="Announcements"><i class="bi bi-megaphone-fill"></i> Circulars</button>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Attendance</span><span class="pill ${Number(overall) >= 85 ? 'pill-safe' : 'pill-warn'}">${Number(overall) >= 85 ? 'Safe' : 'Alert'}</span></div>
          <div class="kpi-val">${overall !== null && overall !== undefined ? `${Number(overall).toFixed(1)}%` : '—'}</div>
          <div class="kpi-sub">VTU 85% requirement</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Subjects</span><i class="bi bi-book" style="color:var(--accent)"></i></div>
          <div class="kpi-val">${subjects.length}</div>
          <div class="kpi-sub">${eligible} eligible (&ge;85%)</div>
        </div>
      </div>

      <div>
        <div class="section-head">
          <h3 class="section-title">Attendance Overview</h3>
          <button class="section-link" id="goAcadBtn">CIE &amp; Details &rarr;</button>
        </div>
        <div class="card-list">
          ${subjects.length === 0
            ? `<div class="empty-state"><i class="bi bi-journal-text"></i><p>No subject records yet.</p></div>`
            : subjects.map(s => {
                const pct = Number(s.attendance_pct ?? s.attendance_percentage ?? s.percentage ?? 0);
                const att = s.attended ?? s.classes_attended;
                const held = s.held ?? s.total_classes;
                const cls = pct >= 85 ? 'safe' : pct >= 75 ? 'warn' : 'danger';
                const pCls = pct >= 85 ? 'pill-safe' : pct >= 75 ? 'pill-warn' : 'pill-danger';
                return `
                  <div class="m-card">
                    <div class="row-between">
                      <div>
                        <h4 class="card-title">${esc(s.course_name || s.subject_name || s.name || s.course_code || s.subject_code)}</h4>
                        <p class="card-meta">${esc(s.course_code || s.subject_code || '')} ${att != null ? `&middot; ${att}/${held} classes` : ''}</p>
                      </div>
                      <span class="pill ${pCls}">${pct.toFixed(0)}%</span>
                    </div>
                    <div class="progress-track"><div class="progress-fill ${cls}" style="width:${Math.min(100, pct)}%"></div></div>
                  </div>
                `;
              }).join('')}
        </div>
      </div>
    `;

    const acadBtn = document.getElementById('goAcadBtn');
    if (acadBtn) acadBtn.onclick = () => switchTab('student:academics');
    el.main.querySelectorAll('[data-go]').forEach(b => {
      b.onclick = () => openView(b.getAttribute('data-go'), b.getAttribute('data-t'));
    });
  });

  // 2. Student Academics (Attendance + CIE Marks)
  registerView('student:academics', async ({ force }) => {
    const data = await getStudentOverview(force);
    const subjects = data.subject_table || data.subjects || data.attendance_summary || data.courses || [];
    const cieList = data.marks_by_course || data.cie_marks || data.marks || [];
    let sub = 'attendance';

    const getScore = (m, typeName, fallbackKey) => {
      if (Array.isArray(m.assessments)) {
        const found = m.assessments.find(a => String(a.type || '').toLowerCase() === typeName.toLowerCase());
        if (found && found.score !== undefined && found.score !== null) return found.score;
      }
      return m[fallbackKey] ?? '—';
    };

    const draw = () => {
      let body = '';
      if (sub === 'attendance') {
        body = subjects.length === 0
          ? `<div class="empty-state"><i class="bi bi-calendar-check"></i><p>No attendance records available.</p></div>`
          : subjects.map(s => {
              const pct = Number(s.attendance_pct ?? s.attendance_percentage ?? s.percentage ?? 0);
              const att = s.attended ?? s.classes_attended ?? 0;
              const held = s.held ?? s.total_classes ?? 0;
              const sName = String(s.course_name || s.subject_name || '');
              const sCode = String(s.course_code || s.subject_code || '').toUpperCase();
              const isProj = s.is_project_exempt || /minor\s*project|major\s*project/i.test(sName) || /22UISL505|22UISL702|22UISL801/.test(sCode);
              const cls = isProj || pct >= 85 ? 'safe' : pct >= 65 ? 'warn' : 'danger';
              const pCls = isProj || pct >= 85 ? 'pill-safe' : pct >= 65 ? 'pill-warn' : 'pill-danger';
              const iaStrip = isProj
                ? `<div style="margin-top:8px;"><span class="pill pill-accent">Project &middot; Attendance Exempt</span></div>`
                : `<div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:8px;">
                     <span class="pill ${pct >= 65 ? 'pill-safe' : 'pill-danger'}">IA1 (65%) ${pct >= 65 ? '✓' : '✗'}</span>
                     <span class="pill ${pct >= 75 ? 'pill-safe' : 'pill-danger'}">IA2 (75%) ${pct >= 75 ? '✓' : '✗'}</span>
                     <span class="pill ${pct >= 85 ? 'pill-safe' : 'pill-danger'}">IA3 (85%) ${pct >= 85 ? '✓' : '✗'}</span>
                   </div>`;
              return `
                <div class="m-card">
                  <div class="row-between">
                    <div>
                      <h4 class="card-title">${esc(sName || sCode)}</h4>
                      <p class="card-meta">${esc(sCode)} &middot; Attended: ${att} / ${held}</p>
                    </div>
                    <span class="pill ${pCls}">${isProj ? 'Exempt' : pct.toFixed(1) + '%'}</span>
                  </div>
                  ${isProj ? '' : `<div class="progress-track"><div class="progress-fill ${cls}" style="width:${Math.min(100, pct)}%"></div></div>`}
                  ${iaStrip}
                </div>
              `;
            }).join('');
      } else {
        body = cieList.length === 0
          ? `<div class="empty-state"><i class="bi bi-bar-chart"></i><p>No CIE marks published yet.</p></div>`
          : cieList.map(m => {
              const ia1 = getScore(m, 'IA-1', 'ia1_marks');
              const ia2 = getScore(m, 'IA-2', 'ia2_marks');
              const ia3 = getScore(m, 'IA-3', 'ia3_marks');
              const cta = getScore(m, 'CTA', 'cta_marks');
              const total = getScore(m, 'Total CIE', 'total_cie');
              const pass = typeof total === 'number' ? total >= 20 : true;
              return `
                <div class="m-card">
                  <div class="row-between">
                    <div>
                      <h4 class="card-title">${esc(m.course_name || m.subject_name || m.course_code || m.subject_code)}</h4>
                      <p class="card-meta">${esc(m.course_code || m.subject_code || '')}</p>
                    </div>
                    <span class="pill ${pass ? 'pill-safe' : 'pill-danger'}">CIE: ${esc(total)}/50</span>
                  </div>
                  <div class="wl-metrics">
                    <div class="wl-cell"><span>IA-1 (20)</span><strong>${esc(ia1)}</strong></div>
                    <div class="wl-cell"><span>IA-2 (20)</span><strong>${esc(ia2)}</strong></div>
                    <div class="wl-cell"><span>IA-3 (20)</span><strong>${esc(ia3)}</strong></div>
                    <div class="wl-cell"><span>CTA (10)</span><strong>${esc(cta)}</strong></div>
                  </div>
                </div>
              `;
            }).join('');
      }

      el.main.innerHTML = `
        <div class="seg-bar">
          <button class="seg-btn ${sub === 'attendance' ? 'active' : ''}" data-s="attendance">Attendance</button>
          <button class="seg-btn ${sub === 'cie' ? 'active' : ''}" data-s="cie">CIE Marks</button>
        </div>
        <div class="card-list">${body}</div>
      `;
      el.main.querySelectorAll('.seg-btn').forEach(b => { b.onclick = () => { sub = b.getAttribute('data-s'); draw(); }; });
    };
    draw();
  });

  // 3. Student More Hub
  registerView('student:more', async () => {
    const items = [
      { id: 'student:concessions', title: 'Concessions', sub: 'Apply & track attendance concessions', icon: 'bi-file-earmark-check-fill' },
      { id: 'student:mentor', title: 'My Mentor', sub: 'Mentor details & meetings', icon: 'bi-person-badge-fill' },
      { id: 'student:electives', title: 'Electives', sub: 'Semester elective choices', icon: 'bi-ui-checks' },
      { id: 'shared:announcements', title: 'Circulars', sub: 'Official HOD notices', icon: 'bi-megaphone-fill' },
      { id: 'shared:notifications', title: 'Notifications', sub: 'Personal alerts', icon: 'bi-bell-fill' },
      { id: 'shared:mous', title: 'Dept. MoUs', sub: 'Industry collaborations', icon: 'bi-building-check' },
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

  // 4. Student Attendance Concessions (Direct to Faculty + PDF Attachment)
  registerView('student:concessions', async () => {
    const [res, ovRes] = await Promise.all([
      api('/concessions/my-requests').catch(() => ({ data: [] })),
      api('/student/me/overview').catch(() => ({ data: {} }))
    ]);
    const list = Array.isArray(res?.data) ? res.data : [];
    const subjects = (ovRes?.data && Array.isArray(ovRes.data.subjects)) ? ovRes.data.subjects : [];

    el.main.innerHTML = `
      <button id="applyConcBtn" class="btn-primary-full"><i class="bi bi-plus-circle-fill"></i> Apply for Concession</button>
      <div class="card-list">
        ${list.length === 0
          ? `<div class="empty-state"><i class="bi bi-file-earmark-check"></i><p>No concession requests submitted yet.</p></div>`
          : list.map(c => {
              const st = c.status || 'Pending';
              const low = st.toLowerCase();
              const pCls = (low.includes('approv') || low.includes('updated')) ? 'pill-safe' : low.includes('reject') ? 'pill-danger' : 'pill-warn';
              const label = low === 'pending' ? 'Pending Faculty' : st;
              return `
                <div class="m-card">
                  <div class="row-between">
                    <div>
                      <h4 class="card-title">${esc(c.subject_code ? c.subject_code + ' · ' : '')}${esc(c.reason || 'Concession')}</h4>
                      <p class="card-meta">${formatDate(c.from_date || c.start_date)} &rarr; ${formatDate(c.to_date || c.end_date)} &middot; +${c.classes_to_add || 1} class(es)</p>
                    </div>
                    <span class="pill ${pCls}">${esc(label)}</span>
                  </div>
                  ${c.decision_reason ? `<p class="card-meta" style="margin-top:6px;">Remarks: ${esc(c.decision_reason)}</p>` : ''}
                </div>
              `;
            }).join('')}
      </div>
    `;

    document.getElementById('applyConcBtn').onclick = () => {
      openSheet('Apply for Concession', `
        <form id="concForm" class="m-form">
          <div>
            <label class="m-label">Subject *</label>
            <select class="m-select" id="cSubject" required>
              <option value="">-- Select Subject --</option>
              ${subjects.map(s => `<option value="${s.subject_id}">${esc(s.code)} - ${esc(s.name)}</option>`).join('')}
            </select>
          </div>
          <div><label class="m-label">From Date *</label><input class="m-input" id="cFrom" type="date" required /></div>
          <div><label class="m-label">To Date *</label><input class="m-input" id="cTo" type="date" required /></div>
          <div><label class="m-label">Classes Missed *</label><input class="m-input" id="cClasses" type="number" min="1" max="30" value="1" required /></div>
          <div><label class="m-label">Reason *</label><textarea class="m-textarea" id="cReason" rows="2" required placeholder="Medical, sports, event, official duty..."></textarea></div>
          <div><label class="m-label">Attach PDF / Proof (Optional)</label><input class="m-input" id="cFile" type="file" accept=".pdf,.jpg,.jpeg,.png" /></div>
          <button type="submit" class="btn-primary-full" id="concSubBtn">Send to Subject Faculty</button>
        </form>
      `);
      document.getElementById('concForm').onsubmit = async (ev) => {
        ev.preventDefault();
        const btn = document.getElementById('concSubBtn');
        btn.disabled = true;
        try {
          const fd = new FormData();
          fd.append('subject_id', document.getElementById('cSubject').value);
          fd.append('from_date', document.getElementById('cFrom').value);
          fd.append('to_date', document.getElementById('cTo').value);
          fd.append('classes_to_add', document.getElementById('cClasses').value || '1');
          fd.append('reason', document.getElementById('cReason').value.trim());
          const fileEl = document.getElementById('cFile');
          if (fileEl && fileEl.files && fileEl.files[0]) fd.append('certificate', fileEl.files[0]);
          await api('/concessions/apply', { method: 'POST', body: fd });
          closeSheet();
          showToast('Concession sent to respective faculty!');
          renderCurrentView(true);
        } catch (err) {
          showToast(err.message);
          btn.disabled = false;
        }
      };
    };
  });

  // 5. Student Mentor, Meetings & Full Mentorship Dossier Form
  registerView('student:mentor', async () => {
    const [detRes, recRes] = await Promise.all([
      api('/student/mentorship-details').catch(() => ({ data: {} })),
      api('/student/mentorship-records').catch(() => ({ data: [] }))
    ]);
    const d = detRes?.data || {};
    const recs = Array.isArray(recRes?.data) ? recRes.data : [];
    let sub = 'meetings';

    const draw = () => {
      let body = '';
      if (sub === 'meetings') {
        body = `
          <div class="m-card">
            <h4 class="card-title" style="margin-bottom:8px;">Assigned Faculty Mentor</h4>
            <div class="info-row"><span>Mentor</span><strong>${esc(d.mentor_name || d.faculty_name || 'Assigned by Dept.')}</strong></div>
            <div class="info-row"><span>Email</span><strong>${esc(d.mentor_email || '—')}</strong></div>
            <div class="info-row"><span>Phone</span><strong>${esc(d.mentor_phone || '—')}</strong></div>
          </div>

          <div>
            <div class="section-head"><h3 class="section-title">Mentoring Meetings (${recs.length})</h3></div>
            <div class="card-list">
              ${recs.length === 0
                ? `<div class="empty-state"><i class="bi bi-chat-dots"></i><p>No mentoring records logged yet.</p></div>`
                : recs.map(r => `
                    <div class="m-card">
                      <div class="row-between">
                        <div>
                          <h4 class="card-title">${formatDate(r.meeting_date || r.created_at)}</h4>
                          <p class="card-meta">${esc(r.issues_discussed || r.remarks || r.details || r.notes || 'Mentoring check-in')}</p>
                        </div>
                        ${r.student_signed
                          ? `<span class="pill pill-safe">Signed</span>`
                          : `<button class="btn-sm primary sign-rec-btn" data-id="${r.record_id || r.id}" style="flex:0 0 auto; padding:0 12px;">Sign</button>`}
                      </div>
                    </div>
                  `).join('')}
            </div>
          </div>
        `;
      } else {
        body = `
          <form id="mentorshipDossierForm" class="m-card m-form">
            <h4 class="card-title">Student Mentorship Dossier Form</h4>
            <p class="card-meta" style="margin-top:-6px;">Synced live to your assigned faculty mentor.</p>
            <div><label class="m-label">Full Name</label><input class="m-input" id="mfName" value="${esc(d.full_name || state.user?.name || '')}" required /></div>
            <div><label class="m-label">USN</label><input class="m-input" id="mfUsn" value="${esc(d.usn || state.user?.identifier || '')}" required /></div>
            <div><label class="m-label">Contact Number(s)</label><input class="m-input" id="mfPhone" value="${esc(d.contact_numbers || '')}" placeholder="10-digit mobile number" /></div>
            <div><label class="m-label">Email ID(s)</label><input class="m-input" id="mfEmail" value="${esc(d.email_ids || state.user?.email || '')}" placeholder="email@sdmcet.ac.in" /></div>
            <div><label class="m-label">Emergency Contact</label><input class="m-input" id="mfEmerg" value="${esc(d.emergency_contacts || '')}" placeholder="Emergency phone number" /></div>
            <div><label class="m-label">Date of Birth</label><input class="m-input" id="mfDob" value="${esc(d.dob || '')}" placeholder="DD-MM-YYYY" /></div>
            <div><label class="m-label">Blood Group</label><input class="m-input" id="mfBlood" value="${esc(d.blood_group || '')}" placeholder="e.g. O+, A+" /></div>
            <div><label class="m-label">Permanent Address</label><textarea class="m-textarea" id="mfAddr" rows="2">${esc(d.permanent_address || '')}</textarea></div>
            <div><label class="m-label">Father's Name</label><input class="m-input" id="mfFName" value="${esc(d.father_name || '')}" /></div>
            <div><label class="m-label">Father's Contact</label><input class="m-input" id="mfFPhone" value="${esc(d.father_contact || '')}" /></div>
            <div><label class="m-label">Mother's Name</label><input class="m-input" id="mfMName" value="${esc(d.mother_name || '')}" /></div>
            <div><label class="m-label">Mother's Contact</label><input class="m-input" id="mfMPhone" value="${esc(d.mother_contact || '')}" /></div>
            <div><label class="m-label">Strengths</label><input class="m-input" id="mfStr" value="${esc(d.my_strengths || '')}" /></div>
            <div><label class="m-label">Weaknesses / Areas to Improve</label><input class="m-input" id="mfWeak" value="${esc(d.my_weaknesses || '')}" /></div>
            <div><label class="m-label">Future Plans / Career Goals</label><input class="m-input" id="mfPlans" value="${esc(d.future_plans || '')}" /></div>
            <div><label class="m-label">Interests &amp; Hobbies</label><input class="m-input" id="mfHob" value="${esc(d.interests_hobbies || '')}" /></div>
            <button type="submit" class="btn-primary-full" id="mfSaveBtn"><i class="bi bi-check2-circle"></i> Submit Mentorship Form</button>
          </form>
        `;
      }

      el.main.innerHTML = `
        <div class="seg-bar">
          <button class="seg-btn ${sub === 'meetings' ? 'active' : ''}" data-s="meetings">Mentor &amp; Meetings</button>
          <button class="seg-btn ${sub === 'form' ? 'active' : ''}" data-s="form">Mentorship Form</button>
        </div>
        ${body}
      `;

      el.main.querySelectorAll('.seg-btn').forEach(b => { b.onclick = () => { sub = b.getAttribute('data-s'); draw(); }; });

      el.main.querySelectorAll('.sign-rec-btn').forEach(btn => {
        btn.onclick = async () => {
          btn.disabled = true;
          try {
            await api(`/student/mentorship-records/${btn.getAttribute('data-id')}/sign`, { method: 'POST' });
            showToast('Meeting record signed!');
            renderCurrentView(true);
          } catch (err) {
            showToast(err.message);
            btn.disabled = false;
          }
        };
      });

      const form = document.getElementById('mentorshipDossierForm');
      if (form) {
        form.onsubmit = async (ev) => {
          ev.preventDefault();
          const b = document.getElementById('mfSaveBtn');
          b.disabled = true;
          try {
            const fullName = document.getElementById('mfName').value.trim();
            await api('/student/mentorship-details', {
              method: 'POST',
              body: {
                full_name: fullName,
                usn: document.getElementById('mfUsn').value.trim(),
                contact_numbers: document.getElementById('mfPhone').value.trim(),
                email_ids: document.getElementById('mfEmail').value.trim(),
                emergency_contacts: document.getElementById('mfEmerg').value.trim(),
                dob: document.getElementById('mfDob').value.trim(),
                blood_group: document.getElementById('mfBlood').value.trim(),
                permanent_address: document.getElementById('mfAddr').value.trim(),
                father_name: document.getElementById('mfFName').value.trim(),
                father_contact: document.getElementById('mfFPhone').value.trim(),
                mother_name: document.getElementById('mfMName').value.trim(),
                mother_contact: document.getElementById('mfMPhone').value.trim(),
                my_strengths: document.getElementById('mfStr').value.trim(),
                my_weaknesses: document.getElementById('mfWeak').value.trim(),
                future_plans: document.getElementById('mfPlans').value.trim(),
                interests_hobbies: document.getElementById('mfHob').value.trim(),
                student_signature: fullName
              }
            });
            showToast('Mentorship form submitted & synced!');
            renderCurrentView(true);
          } catch (err) {
            showToast(err.message);
            b.disabled = false;
          }
        };
      }
    };
    draw();
  });

  // 6. Student Electives (5th–8th Semester Selection & Locked View)
  registerView('student:electives', async ({ force }) => {
    const res = await api('/student/electives');
    const data = res?.data || res || {};
    state.cache.studentElectives = data;

    if (data.eligible_for_electives === false) {
      el.main.innerHTML = `<div class="empty-state"><i class="bi bi-ui-checks"></i><p>${esc(data.message || 'Elective selection is open for 5th–8th semester students.')}</p></div>`;
      return;
    }

    const prog = Array.isArray(data.program_electives) ? data.program_electives : [];
    const open = Array.isArray(data.open_electives) ? data.open_electives : [];
    const selected = Array.isArray(data.selected_electives) ? data.selected_electives : [];
    const isLocked = !!data.is_locked || selected.length > 0;

    if (isLocked) {
      el.main.innerHTML = `
        <div class="m-card" style="background:var(--safe-bg); border-color:var(--safe-border);">
          <div class="row-between">
            <div>
              <h4 class="card-title" style="color:var(--safe-ink);"><i class="bi bi-lock-fill"></i> Electives Confirmed &amp; Locked</h4>
              <p class="card-meta" style="color:var(--safe-ink);">Semester ${esc(data.semester || 5)} &middot; Changes are locked per department rules.</p>
            </div>
          </div>
        </div>
        <div class="card-list">
          ${selected.map(s => `
            <div class="m-card">
              <div class="row-between">
                <div>
                  <h4 class="card-title">${esc(s.subject_name || s.name)}</h4>
                  <p class="card-meta">${esc(s.subject_code || s.code || '')} &middot; ${esc(s.credits || 3)} Credits</p>
                </div>
                <span class="pill pill-safe">${esc(s.elective_type || 'Selected')}</span>
              </div>
            </div>
          `).join('')}
        </div>
      `;
      return;
    }

    let pickedProg = prog.length ? prog[0].subject_id : null;
    let pickedOpen = open.length ? open[0].subject_id : null;

    const draw = () => {
      el.main.innerHTML = `
        <div class="m-card" style="background:var(--warn-bg); border-color:var(--warn-border);">
          <h4 class="card-title" style="color:var(--warn-ink);">Choose Your Semester ${esc(data.semester || 5)} Electives</h4>
          <p class="card-meta" style="color:var(--warn-ink);">Once confirmed, your elective choice is permanently locked.</p>
        </div>

        ${prog.length > 0 ? `
          <div>
            <div class="section-head"><h3 class="section-title">Program Elective (Choose 1)</h3></div>
            <div class="card-list">
              ${prog.map(e => {
                const active = Number(pickedProg) === Number(e.subject_id);
                return `
                  <div class="m-card clickable prog-opt" data-id="${e.subject_id}" style="${active ? 'border-color:var(--accent); background:var(--accent-soft);' : ''}">
                    <div class="row-between">
                      <div>
                        <h4 class="card-title">${esc(e.name)}</h4>
                        <p class="card-meta">${esc(e.code)} &middot; ${esc(e.credits || 3)} Credits</p>
                      </div>
                      <i class="bi ${active ? 'bi-check-circle-fill' : 'bi-circle'}" style="font-size:18px; color:var(--accent);"></i>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        ` : ''}

        ${open.length > 0 ? `
          <div>
            <div class="section-head"><h3 class="section-title">Open Elective (Choose 1)</h3></div>
            <div class="card-list">
              ${open.map(e => {
                const active = Number(pickedOpen) === Number(e.subject_id);
                return `
                  <div class="m-card clickable open-opt" data-id="${e.subject_id}" style="${active ? 'border-color:var(--accent); background:var(--accent-soft);' : ''}">
                    <div class="row-between">
                      <div>
                        <h4 class="card-title">${esc(e.name)}</h4>
                        <p class="card-meta">${esc(e.code)} &middot; ${esc(e.credits || 3)} Credits</p>
                      </div>
                      <i class="bi ${active ? 'bi-check-circle-fill' : 'bi-circle'}" style="font-size:18px; color:var(--accent);"></i>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        ` : ''}

        ${(prog.length === 0 && open.length === 0)
          ? `<div class="empty-state"><i class="bi bi-ui-checks"></i><p>No elective courses configured for Semester ${esc(data.semester || '')} yet.</p></div>`
          : `<button id="submitElectivesBtn" class="btn-primary-full"><i class="bi bi-lock-fill"></i> Confirm &amp; Lock Electives</button>`}
      `;

      el.main.querySelectorAll('.prog-opt').forEach(c => {
        c.onclick = () => { pickedProg = Number(c.getAttribute('data-id')); draw(); };
      });
      el.main.querySelectorAll('.open-opt').forEach(c => {
        c.onclick = () => { pickedOpen = Number(c.getAttribute('data-id')); draw(); };
      });

      const subBtn = document.getElementById('submitElectivesBtn');
      if (subBtn) {
        subBtn.onclick = async () => {
          const ids = [pickedProg, pickedOpen].filter(Boolean);
          if (!ids.length) return showToast('Please select an elective.');
          subBtn.disabled = true;
          try {
            await api('/student/electives', { method: 'POST', body: { subject_ids: ids } });
            state.cache.studentOverview = null;
            state.cache.studentElectives = null;
            state.cache.timetable = null;
            showToast('Electives locked successfully!');
            renderCurrentView(true);
          } catch (err) {
            showToast(err.message);
            subBtn.disabled = false;
          }
        };
      }
    };
    draw();
  });
})();
