/**
 * WorkSphere — Official ISE Departmental Responsibilities & Interactive Workspace
 * Click any responsibility card to:
 *   1. View detailed committee duties & responsibilities
 *   2. View, open, download & upload related documents (ANY file format)
 *      - Student-facing documents (e.g., IA Timetable) automatically notify students
 *      - Departmental/internal documents do NOT notify students
 *   3. Publish direct notifications/circulars (available to any faculty member or HOD)
 */
(function (global) {
  'use strict';

  const DEPARTMENTAL_RESPONSIBILITIES = [
    {
      id: 'chairman-all-committees',
      roleTitle: 'Chairman — All Departmental Committees (BoE, BoS, DUGC, IQAC)',
      committee: 'BoE, BoS, DUGC & IQAC',
      facultyName: 'Dr. Jagadeesh D. Pujari',
      designation: 'Professor & Head of Department (HOD)',
      matchKeys: ['jagadeesh', 'pujari', 'hod-ise', 'hod'],
      category: 'Leadership & Governance',
      badgeColor: '#6B1D2F',
      badgeBg: '#FDECEF',
      icon: 'bi-award-fill',
      defaultNotifyStudents: false,
      scope: 'Ex-officio Chairman of Board of Examinations (BoE), Board of Studies (BoS), Department Under Graduate Committee (DUGC), IQAC, and all ISE academic & administrative committees.',
      duties: [
        'Chairs Board of Studies (BoS) meetings for curriculum design, syllabus revisions, and elective approvals.',
        'Chairs Board of Examinations (BoE) panels for question paper moderation, SEE scrutiny, and result ratification.',
        'Presides over Department Under Graduate Committee (DUGC) reviews, student academic petitions, and regulations.',
        'Oversees IQAC academic audits, NAAC/NBA accreditation compliance, MoUs, and departmental governance.'
      ]
    },
    {
      id: 'ia-timetable-coordinator',
      roleTitle: 'IA Timetable Coordinator',
      committee: 'Internal Assessment & Scheduling',
      facultyName: 'Dr. Deepa Kalasad',
      designation: 'Associate Professor',
      matchKeys: ['deepa', 'kalasad', 'bendigeri'],
      category: 'Examinations & Scheduling',
      badgeColor: '#1D4ED8',
      badgeBg: '#EFF6FF',
      icon: 'bi-calendar2-week-fill',
      defaultNotifyStudents: true,
      scope: 'Plans and publishes Internal Assessment (IA-1, IA-2, IA-3) examination timetables, room seating allotments, and faculty invigilation schedules for all ISE semesters.',
      duties: [
        'Prepares conflict-free IA-1, IA-2, and IA-3 examination timetables across all active Odd/Even semesters.',
        'Coordinates room allotment, seating plans, and faculty invigilation duty rosters for internal tests.',
        'Publishes official IA timetables and exam circulars to students (triggers instant student notification).',
        'Coordinates makeup/re-test schedules and collects question paper submission confirmations.'
      ]
    },
    {
      id: 'student-achievement-varsha',
      roleTitle: 'Student Achievement Coordinator',
      committee: 'Student Achievements & Co-Curriculars',
      facultyName: 'Dr. Varsha S. Jadhav',
      designation: 'Associate Professor',
      matchKeys: ['varsha', 'jadhav', 'isdt24'],
      category: 'Student Development',
      badgeColor: '#047857',
      badgeBg: '#ECFDF5',
      icon: 'bi-trophy-fill',
      defaultNotifyStudents: true,
      scope: 'Tracks, verifies, and compiles student achievements across hackathons, technical competitions, paper publications, certifications, and national/state-level awards.',
      duties: [
        'Maintains verified semester-wise logs of student hackathons, project expos, and technical competition awards.',
        'Tracks student research publications, NPTEL/MOOC certifications, and coding contest rankings.',
        'Publishes achievement opportunities, call-for-participation notices, and recognition circulars to students.',
        'Compiles annual Student Achievement dossiers for NBA Criteria 4, NAAC, and institutional reports.'
      ]
    },
    {
      id: 'student-achievement-tanweer',
      roleTitle: 'Student Achievement, Placement & Mentor Coordinator',
      committee: 'Student Achievements, Placements & Mentorship',
      facultyName: 'Prof. Tanweer Ahmed',
      designation: 'Assistant Professor',
      matchKeys: ['tanweer', 'ahmed', 'isdt16'],
      category: 'Student Development',
      badgeColor: '#047857',
      badgeBg: '#ECFDF5',
      icon: 'bi-trophy-fill',
      defaultNotifyStudents: true,
      scope: 'Co-coordinates Student Achievement records along with Departmental Placement statistics and Mentor–Mentee cohort allocation across all semesters.',
      duties: [
        'Co-coordinates Student Achievement tracking, technical event participation, and departmental honors.',
        'Manages ISE Placement drives, company offer tracking, internship records, and placement readiness notices.',
        'Coordinates department-wide Mentor–Mentee allocation and mentorship follow-up guidelines.',
        'Publishes placement drives, achievement notices, and career circulars to students.'
      ]
    },
    {
      id: 'dugc-coordinator',
      roleTitle: 'DUGC Coordinator',
      committee: 'Department Under Graduate Committee (DUGC)',
      facultyName: 'Dr. Pushpalata S. Nikkam',
      designation: 'Associate Professor',
      matchKeys: ['pushpalata', 'pushpalatha', 'nikkam'],
      category: 'Academic Governance',
      badgeColor: '#7C3AED',
      badgeBg: '#F5F3FF',
      icon: 'bi-mortarboard-fill',
      defaultNotifyStudents: false,
      scope: 'Coordinates DUGC meetings, undergraduate academic regulations, course registration reviews, attendance/CIE review petitions, and academic progression monitoring.',
      duties: [
        'Convenes and documents Department Under Graduate Committee (DUGC) meetings and resolutions.',
        'Reviews UG course registrations, elective distributions, and credit-transfer / backlog regulations.',
        'Evaluates attendance shortage and CIE detention review cases for recommendation to the HOD.',
        'Maintains confidential DUGC minutes, action-taken reports, and UG academic compliance files.'
      ]
    },
    {
      id: 'boe-iqac-coordinator',
      roleTitle: 'BoE & IQAC Coordinator',
      committee: 'Board of Examinations (BoE) & IQAC',
      facultyName: 'Dr. Anita Dixit',
      designation: 'Associate Professor',
      matchKeys: ['anita', 'dixit'],
      category: 'Quality Assurance & Exams',
      badgeColor: '#B45309',
      badgeBg: '#FFFBEB',
      icon: 'bi-shield-check',
      defaultNotifyStudents: false,
      scope: 'Coordinates Board of Examinations (BoE) question paper scrutiny and moderation panels, and leads Internal Quality Assurance Cell (IQAC) audits, NAAC/NBA documentation, and quality benchmarks.',
      duties: [
        'Coordinates Board of Examinations (BoE) question paper scrutiny, external examiner panels, and moderation.',
        'Leads departmental Internal Quality Assurance Cell (IQAC) academic audits and CO–PO attainment checks.',
        'Prepares and archives NAAC/NBA quality benchmark reports, course files, and audit compliance records.',
        'Maintains confidential BoE and IQAC departmental documentation (internal faculty/HOD access).'
      ]
    }
  ];

  let activeRespId = null;
  let currentUserRef = null;
  let modalInstance = null;

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatSize(bytes) {
    const b = Number(bytes || 0);
    if (!b || isNaN(b)) return '—';
    const units = ['B', 'KB', 'MB', 'GB'];
    const i = Math.min(units.length - 1, Math.floor(Math.log(b) / Math.log(1024)));
    return (b / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1) + ' ' + units[i];
  }

  function formatDate(d) {
    if (!d) return '—';
    const dt = new Date(d);
    if (isNaN(dt.getTime())) return '—';
    return `${String(dt.getDate()).padStart(2, '0')}-${String(dt.getMonth() + 1).padStart(2, '0')}-${dt.getFullYear()}`;
  }

  function canManageResponsibility(resp, user) {
    if (!resp || !user) return false;
    const role = String(user.role || '').toLowerCase();
    if (role === 'hod' || role === 'admin') return true;
    const hay = [user.name, user.identifier, user.faculty_id, user.email]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return resp.matchKeys.some(k => hay.includes(k));
  }

  function getResponsibilitiesForUser(user) {
    if (!user) return [];
    const hay = [user.name, user.identifier, user.faculty_id, user.email, user.role]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return DEPARTMENTAL_RESPONSIBILITIES.filter(r =>
      r.matchKeys.some(k => hay.includes(k))
    );
  }

  function ensureModal() {
    if (document.getElementById('wsResponsibilityModal')) return;
    const html = `
      <div class="modal fade" id="wsResponsibilityModal" tabindex="-1" aria-hidden="true">
        <div class="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
          <div class="modal-content border-0 shadow-lg">
            <div class="modal-header" id="wsRespModalHeader" style="background: #1B4332; color: #fff;">
              <div>
                <h5 class="modal-title fw-bold mb-0" id="wsRespModalTitle">Departmental Responsibility</h5>
                <div class="small opacity-75" id="wsRespModalSub">-</div>
              </div>
              <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body p-4">
              <!-- Duties Overview -->
              <div class="p-3 rounded-3 mb-4" style="background: #F8FAFC; border: 1px solid #E2E8F0;">
                <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                  <div class="fw-bold text-dark"><i class="bi bi-list-check text-primary me-2"></i>Key Responsibilities &amp; Duties</div>
                  <span class="badge bg-light text-dark border" id="wsRespFacultyBadge">-</span>
                </div>
                <ul class="mb-0 ps-3 small text-secondary" id="wsRespDutiesList" style="line-height: 1.65;"></ul>
              </div>

              <!-- Action Tabs -->
              <ul class="nav nav-tabs mb-3" id="wsRespTabs" role="tablist">
                <li class="nav-item" role="presentation">
                  <button class="nav-link active fw-semibold" id="tab-resp-docs" data-bs-toggle="tab" data-bs-target="#pane-resp-docs" type="button" role="tab">
                    <i class="bi bi-folder2-open me-1"></i> Uploaded Documents <span class="badge bg-secondary ms-1" id="wsRespDocsCount">0</span>
                  </button>
                </li>
                <li class="nav-item" role="presentation">
                  <button class="nav-link fw-semibold" id="tab-resp-upload" data-bs-toggle="tab" data-bs-target="#pane-resp-upload" type="button" role="tab">
                    <i class="bi bi-cloud-arrow-up me-1"></i> Upload Document (Any Format)
                  </button>
                </li>
                <li class="nav-item" role="presentation">
                  <button class="nav-link fw-semibold" id="tab-resp-notify" data-bs-toggle="tab" data-bs-target="#pane-resp-notify" type="button" role="tab">
                    <i class="bi bi-megaphone me-1"></i> Publish Notification
                  </button>
                </li>
              </ul>

              <div class="tab-content">
                <!-- Pane 1: Uploaded Documents -->
                <div class="tab-pane fade show active" id="pane-resp-docs" role="tabpanel">
                  <div id="wsRespDocsContainer">
                    <div class="text-center py-4 text-muted">Loading documents...</div>
                  </div>
                </div>

                <!-- Pane 2: Upload Any-Format Document -->
                <div class="tab-pane fade" id="pane-resp-upload" role="tabpanel">
                  <form id="wsRespUploadForm" class="p-3 rounded-3 border bg-white">
                    <div class="row g-3">
                      <div class="col-md-6">
                        <label class="form-label small fw-bold">Document Title *</label>
                        <input type="text" id="wsRespDocTitle" class="form-control form-control-sm" placeholder="e.g., 5th Sem IA-2 Timetable / IQAC Audit Report" required />
                      </div>
                      <div class="col-md-6">
                        <label class="form-label small fw-bold">Attach File (Any Format: PDF, DOCX, XLSX, PPTX, Image, ZIP) *</label>
                        <input type="file" id="wsRespDocFile" class="form-control form-control-sm" required />
                      </div>
                      <div class="col-12">
                        <label class="form-label small fw-bold">Details / Notes</label>
                        <textarea id="wsRespDocDesc" class="form-control form-control-sm" rows="2" placeholder="Optional details reflected along with the document..."></textarea>
                      </div>
                      <div class="col-12">
                        <label class="form-label small fw-bold d-block">Document Visibility &amp; Student Notification *</label>
                        <div class="d-flex flex-wrap gap-3">
                          <label class="d-flex align-items-start gap-2 p-2 px-3 rounded border flex-fill" style="cursor:pointer; background:#F0FDF4; border-color:#BBF7D0 !important;">
                            <input type="radio" name="wsRespNotifyMode" id="wsRespModeStudent" value="student_notice" class="mt-1" />
                            <div>
                              <div class="fw-bold small text-success"><i class="bi bi-bell-fill me-1"></i>Student-Facing — Notify Students</div>
                              <div class="text-muted" style="font-size:0.74rem;">Use for IA Timetables, Exam Schedules, or Student Achievement notices. Students will be notified automatically.</div>
                            </div>
                          </label>
                          <label class="d-flex align-items-start gap-2 p-2 px-3 rounded border flex-fill" style="cursor:pointer; background:#F8FAFC;">
                            <input type="radio" name="wsRespNotifyMode" id="wsRespModeDept" value="departmental" class="mt-1" />
                            <div>
                              <div class="fw-bold small text-dark"><i class="bi bi-lock-fill me-1"></i>Departmental Document — Do NOT Notify Students</div>
                              <div class="text-muted" style="font-size:0.74rem;">Use for internal BoE, IQAC, DUGC, or departmental files. Stored internally without notifying students.</div>
                            </div>
                          </label>
                        </div>
                      </div>
                      <div class="col-12 d-flex align-items-center justify-content-between pt-2">
                        <div id="wsRespUploadMsg" class="small"></div>
                        <button type="submit" class="btn btn-primary btn-sm fw-semibold px-4" id="wsRespUploadBtn">
                          <i class="bi bi-cloud-arrow-up-fill me-1"></i> Upload Document
                        </button>
                      </div>
                    </div>
                  </form>
                </div>

                <!-- Pane 3: Publish Notification -->
                <div class="tab-pane fade" id="pane-resp-notify" role="tabpanel">
                  <form id="wsRespNotifyForm" class="p-3 rounded-3 border bg-white">
                    <div class="row g-3">
                      <div class="col-md-8">
                        <label class="form-label small fw-bold">Notification Title *</label>
                        <input type="text" id="wsRespNotifTitle" class="form-control form-control-sm" placeholder="e.g., IA-2 Timetable Released / Hackathon Registration Open" required />
                      </div>
                      <div class="col-md-4">
                        <label class="form-label small fw-bold">Target Audience *</label>
                        <select id="wsRespNotifAudience" class="form-select form-select-sm">
                          <option value="Students">Students Only</option>
                          <option value="Faculty">Faculty Only</option>
                          <option value="All">All (Students &amp; Faculty)</option>
                        </select>
                      </div>
                      <div class="col-12">
                        <label class="form-label small fw-bold">Message *</label>
                        <textarea id="wsRespNotifMessage" class="form-control form-control-sm" rows="3" placeholder="Enter the notification message to broadcast..." required></textarea>
                      </div>
                      <div class="col-12">
                        <label class="form-label small fw-bold">Optional Attachment (Any Format)</label>
                        <input type="file" id="wsRespNotifFile" class="form-control form-control-sm" />
                      </div>
                      <div class="col-12 d-flex align-items-center justify-content-between pt-2">
                        <div id="wsRespNotifyMsg" class="small"></div>
                        <button type="submit" class="btn btn-success btn-sm fw-semibold px-4" id="wsRespNotifyBtn">
                          <i class="bi bi-send-fill me-1"></i> Publish Notification
                        </button>
                      </div>
                    </div>
                  </form>
                </div>
              </div>
            </div>
            <div class="modal-footer bg-light py-2">
              <button type="button" class="btn btn-secondary btn-sm" data-bs-dismiss="modal">Close</button>
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', html);

    document.getElementById('wsRespUploadForm').addEventListener('submit', handleUploadSubmit);
    document.getElementById('wsRespNotifyForm').addEventListener('submit', handleNotifySubmit);
  }

  async function loadResponsibilityDocs(respId) {
    const container = document.getElementById('wsRespDocsContainer');
    const countEl = document.getElementById('wsRespDocsCount');
    if (!container) return;
    container.innerHTML = '<div class="text-center py-4 text-muted"><div class="spinner-border spinner-border-sm me-2"></div>Loading uploaded documents...</div>';

    try {
      const res = await apiFetch(`/responsibilities/${encodeURIComponent(respId)}/documents`);
      const docs = Array.isArray(res?.data) ? res.data : [];
      if (countEl) countEl.textContent = docs.length;

      const resp = DEPARTMENTAL_RESPONSIBILITIES.find(r => r.id === respId);
      const user = currentUserRef || (window.WorkSphereShell && window.WorkSphereShell.currentUser) || null;
      const canEdit = canManageResponsibility(resp, user);

      if (docs.length === 0) {
        container.innerHTML = `
          <div class="text-center py-5 text-muted border rounded-3 bg-light">
            <i class="bi bi-folder2-open fs-2 d-block mb-2"></i>
            <div class="fw-semibold">No documents uploaded for this responsibility yet.</div>
            <div class="small mt-1">${canEdit ? 'Switch to the <strong>Upload Document</strong> tab to upload timetables, circulars, or committee files in any format.' : `Only ${esc(resp?.facultyName || 'the assigned coordinator')} or HOD can upload documents here.`}</div>
          </div>
        `;
        return;
      }

      container.innerHTML = `
        <div class="list-group">
          ${docs.map(d => `
            <div class="list-group-item d-flex flex-wrap align-items-center justify-content-between gap-2 py-3">
              <div style="min-width: 0; flex: 1;">
                <div class="d-flex flex-wrap align-items-center gap-2">
                  <a href="${esc(d.file_path)}" target="_blank" rel="noopener" class="fw-bold text-dark text-decoration-none">
                    <i class="bi bi-file-earmark-text-fill text-primary me-1"></i>${esc(d.title)}
                  </a>
                  ${d.notify_students
                    ? '<span class="badge bg-success-subtle text-success border border-success-subtle" style="font-size:0.68rem;"><i class="bi bi-bell-fill me-1"></i>Students Notified</span>'
                    : '<span class="badge bg-secondary-subtle text-secondary border" style="font-size:0.68rem;"><i class="bi bi-lock-fill me-1"></i>Departmental Only</span>'}
                </div>
                ${d.description ? `<div class="small text-secondary mt-1">${esc(d.description)}</div>` : ''}
                <div class="text-muted mt-1" style="font-size: 0.74rem;">
                  <i class="bi bi-paperclip me-1"></i>${esc(d.file_name || 'Attachment')} (${formatSize(d.file_size)})
                  &bull; Uploaded by <strong>${esc(d.uploaded_by || 'Faculty')}</strong>
                  &bull; ${formatDate(d.created_at)}
                </div>
              </div>
              <div class="d-flex align-items-center gap-1">
                <a href="${esc(d.file_path)}" target="_blank" rel="noopener" class="btn btn-sm btn-outline-primary" title="Open Document">
                  <i class="bi bi-eye me-1"></i>Open
                </a>
                <a href="${esc(d.file_path)}" download="${esc(d.file_name || d.title)}" class="btn btn-sm btn-outline-secondary" title="Download">
                  <i class="bi bi-download"></i>
                </a>
                ${canEdit ? `<button type="button" class="btn btn-sm btn-outline-danger" title="Delete" onclick="WorkSphereResponsibilities.deleteDoc('${esc(respId)}', ${Number(d.doc_id)})"><i class="bi bi-trash"></i></button>` : ''}
              </div>
            </div>
          `).join('')}
        </div>
      `;
    } catch (err) {
      container.innerHTML = `<div class="alert alert-danger small mb-0">${esc(err.message || 'Failed to load documents')}</div>`;
    }
  }

  async function handleUploadSubmit(e) {
    e.preventDefault();
    const resp = DEPARTMENTAL_RESPONSIBILITIES.find(r => r.id === activeRespId);
    if (!resp) return;

    const fileInput = document.getElementById('wsRespDocFile');
    const title = document.getElementById('wsRespDocTitle').value.trim();
    const description = document.getElementById('wsRespDocDesc').value.trim();
    const mode = document.querySelector('input[name="wsRespNotifyMode"]:checked')?.value || 'departmental';
    const msgEl = document.getElementById('wsRespUploadMsg');
    const btn = document.getElementById('wsRespUploadBtn');

    if (!title || !fileInput.files || !fileInput.files[0]) {
      msgEl.innerHTML = '<span class="text-danger">Please enter a title and select a file.</span>';
      return;
    }

    const fd = new FormData();
    fd.append('title', title);
    fd.append('description', description);
    fd.append('doc_type', mode);
    fd.append('notify_students', mode === 'student_notice' ? 'true' : 'false');
    fd.append('responsibility_title', resp.roleTitle);
    fd.append('document', fileInput.files[0]);

    btn.disabled = true;
    msgEl.innerHTML = '<span class="text-muted">Uploading...</span>';
    try {
      const token = typeof getToken === 'function' ? getToken() : localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/responsibilities/${encodeURIComponent(resp.id)}/documents`, {
        method: 'POST',
        headers: token ? { 'Authorization': `Bearer ${token}` } : {},
        body: fd
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Upload failed');

      msgEl.innerHTML = `<span class="text-success fw-semibold"><i class="bi bi-check-circle-fill me-1"></i>${esc(data.message)}</span>`;
      document.getElementById('wsRespUploadForm').reset();
      document.getElementById(resp.defaultNotifyStudents ? 'wsRespModeStudent' : 'wsRespModeDept').checked = true;
      await loadResponsibilityDocs(resp.id);
      const docsTab = document.getElementById('tab-resp-docs');
      if (docsTab && window.bootstrap) bootstrap.Tab.getOrCreateInstance(docsTab).show();
    } catch (err) {
      msgEl.innerHTML = `<span class="text-danger">${esc(err.message)}</span>`;
    } finally {
      btn.disabled = false;
    }
  }

  async function handleNotifySubmit(e) {
    e.preventDefault();
    const resp = DEPARTMENTAL_RESPONSIBILITIES.find(r => r.id === activeRespId);
    if (!resp) return;

    const title = document.getElementById('wsRespNotifTitle').value.trim();
    const message = document.getElementById('wsRespNotifMessage').value.trim();
    const audience = document.getElementById('wsRespNotifAudience').value;
    const fileInput = document.getElementById('wsRespNotifFile');
    const msgEl = document.getElementById('wsRespNotifyMsg');
    const btn = document.getElementById('wsRespNotifyBtn');

    if (!title || !message) {
      msgEl.innerHTML = '<span class="text-danger">Title and message are required.</span>';
      return;
    }

    const fd = new FormData();
    fd.append('title', title);
    fd.append('message', message);
    fd.append('target_audience', audience);
    fd.append('responsibility_title', resp.roleTitle);
    if (fileInput.files && fileInput.files[0]) {
      fd.append('document', fileInput.files[0]);
    }

    btn.disabled = true;
    msgEl.innerHTML = '<span class="text-muted">Publishing notification...</span>';
    try {
      const token = typeof getToken === 'function' ? getToken() : localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/responsibilities/${encodeURIComponent(resp.id)}/notify`, {
        method: 'POST',
        headers: token ? { 'Authorization': `Bearer ${token}` } : {},
        body: fd
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Failed to publish notification');

      msgEl.innerHTML = `<span class="text-success fw-semibold"><i class="bi bi-check-circle-fill me-1"></i>${esc(data.message)}</span>`;
      document.getElementById('wsRespNotifyForm').reset();
    } catch (err) {
      msgEl.innerHTML = `<span class="text-danger">${esc(err.message)}</span>`;
    } finally {
      btn.disabled = false;
    }
  }

  async function deleteDoc(respId, docId) {
    if (!confirm('Delete this uploaded document?')) return;
    try {
      await apiFetch(`/responsibilities/${encodeURIComponent(respId)}/documents/${docId}`, { method: 'DELETE' });
      await loadResponsibilityDocs(respId);
    } catch (err) {
      alert(err.message || 'Could not delete document');
    }
  }

  function openModal(respId) {
    const resp = DEPARTMENTAL_RESPONSIBILITIES.find(r => r.id === respId);
    if (!resp) return;
    ensureModal();
    activeRespId = resp.id;

    document.getElementById('wsRespModalHeader').style.background = resp.badgeColor;
    document.getElementById('wsRespModalTitle').innerHTML = `<i class="bi ${resp.icon} me-2"></i>${esc(resp.roleTitle)}`;
    document.getElementById('wsRespModalSub').textContent = `${resp.committee} • ${resp.category}`;
    document.getElementById('wsRespFacultyBadge').textContent = `${resp.facultyName} (${resp.designation})`;
    document.getElementById('wsRespDutiesList').innerHTML = resp.duties.map(d => `<li>${esc(d)}</li>`).join('');
    document.getElementById('wsRespUploadMsg').innerHTML = '';
    document.getElementById('wsRespNotifyMsg').innerHTML = '';

    // Show Upload Document and Publish Notification tabs ONLY for the faculty assigned to this responsibility (or HOD/Admin)
    const user = currentUserRef || (window.WorkSphereShell && window.WorkSphereShell.currentUser) || null;
    const canUploadHere = canManageResponsibility(resp, user);
    const uploadTabLi = document.getElementById('tab-resp-upload')?.closest('li');
    const notifyTabLi = document.getElementById('tab-resp-notify')?.closest('li');
    if (uploadTabLi) uploadTabLi.style.display = canUploadHere ? '' : 'none';
    if (notifyTabLi) notifyTabLi.style.display = canUploadHere ? '' : 'none';

    // Pre-select smart notification default for this responsibility
    const studentRadio = document.getElementById('wsRespModeStudent');
    const deptRadio = document.getElementById('wsRespModeDept');
    if (resp.defaultNotifyStudents && studentRadio) studentRadio.checked = true;
    else if (deptRadio) deptRadio.checked = true;

    const docsTab = document.getElementById('tab-resp-docs');
    if (docsTab && window.bootstrap) bootstrap.Tab.getOrCreateInstance(docsTab).show();

    modalInstance = bootstrap.Modal.getOrCreateInstance(document.getElementById('wsResponsibilityModal'));
    modalInstance.show();
    loadResponsibilityDocs(resp.id);
  }

  function renderResponsibilityCardsHtml(list, highlightUser) {
    currentUserRef = highlightUser || null;
    const mine = new Set(getResponsibilitiesForUser(highlightUser).map(r => r.id));
    return list.map(r => {
      const isMine = mine.has(r.id);
      return `
        <div class="col-md-6 col-xl-4">
          <div class="ws-card p-3 h-100 d-flex flex-column justify-content-between"
               onclick="WorkSphereResponsibilities.openModal('${r.id}')"
               style="cursor: pointer; transition: transform 0.15s ease, box-shadow 0.15s ease; border-left: 4px solid ${r.badgeColor}; ${isMine ? 'box-shadow: 0 0 0 2px ' + r.badgeColor + '33; background: #FFFCF7;' : ''}"
               onmouseover="this.style.transform='translateY(-2px)'"
               onmouseout="this.style.transform=''">
            <div>
              <div class="d-flex align-items-start justify-content-between gap-2 mb-2">
                <div class="d-flex align-items-center gap-2">
                  <div style="width: 36px; height: 36px; border-radius: 10px; background: ${r.badgeBg}; color: ${r.badgeColor}; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                    <i class="bi ${r.icon} fs-5"></i>
                  </div>
                  <div>
                    <div class="fw-bold text-dark" style="font-size: 0.92rem; line-height: 1.25;">${esc(r.roleTitle)}</div>
                    <div class="text-muted" style="font-size: 0.74rem;">${esc(r.committee)}</div>
                  </div>
                </div>
                ${isMine ? `<span class="badge rounded-pill" style="background:${r.badgeColor}; color:#fff; font-size:0.65rem;">Your Role</span>` : ''}
              </div>
              <div class="d-flex align-items-center gap-2 mb-2 py-1 px-2 rounded" style="background: #F8FAFC; border: 1px solid #E2E8F0;">
                <i class="bi bi-person-badge-fill" style="color: ${r.badgeColor};"></i>
                <div style="min-width: 0;">
                  <div class="fw-semibold text-dark" style="font-size: 0.82rem;">${esc(r.facultyName)}</div>
                  <div class="text-muted" style="font-size: 0.7rem;">${esc(r.designation)}</div>
                </div>
              </div>
              <p class="text-muted mb-2" style="font-size: 0.78rem; line-height: 1.45;">${esc(r.scope)}</p>
            </div>
            <div class="d-flex align-items-center justify-content-between pt-2 border-top" style="font-size: 0.74rem; color: ${r.badgeColor}; font-weight: 600;">
              <span><i class="bi ${canManageResponsibility(r, highlightUser) ? 'bi-cloud-arrow-up' : 'bi-eye'} me-1"></i>${canManageResponsibility(r, highlightUser) ? 'Manage, Upload & Notify' : 'View Duties & Documents'}</span>
              <i class="bi bi-arrow-right"></i>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  global.WorkSphereResponsibilities = {
    LIST: DEPARTMENTAL_RESPONSIBILITIES,
    getForUser: getResponsibilitiesForUser,
    renderCardsHtml: renderResponsibilityCardsHtml,
    openModal,
    deleteDoc
  };
})(window);
