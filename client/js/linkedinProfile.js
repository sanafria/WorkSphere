/**
 * WorkSphere LinkedIn-Style Faculty Career Timeline, Education & Skills Component
 * Used across:
 * - Dedicated Faculty & HOD Profile pages (faculty/profile.html, hod/profile.html)
 * - Universal Shell My Profile & Faculty Profile View modals (shell.js)
 * - HOD & Admin Faculty Management modals (hod/faculty.html, admin/faculty.html)
 */
(function (global) {
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const COVER_GRADIENTS = {
    emerald: 'linear-gradient(135deg, #1b4332 0%, #2d6a4f 45%, #40916c 100%)',
    indigo: 'linear-gradient(135deg, #1e293b 0%, #3730a3 55%, #4f46e5 100%)',
    teal: 'linear-gradient(135deg, #134e4a 0%, #0f766e 55%, #14b8a6 100%)',
    amber: 'linear-gradient(135deg, #451a03 0%, #92400e 55%, #d97706 100%)',
    violet: 'linear-gradient(135deg, #2e1065 0%, #5b21b6 55%, #7c3aed 100%)',
    rose: 'linear-gradient(135deg, #4c0519 0%, #9f1239 55%, #e11d48 100%)'
  };

  function esc(text) {
    if (text === null || text === undefined) return '';
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function injectStyles() {
    if (document.getElementById('ws-li-profile-styles')) return;
    const style = document.createElement('style');
    style.id = 'ws-li-profile-styles';
    style.textContent = `
      .li-card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 12px;
        margin-bottom: 1rem;
        box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
        overflow: hidden;
      }
      .li-card-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 1rem 1.25rem 0.5rem;
      }
      .li-card-title {
        font-size: 1.05rem;
        font-weight: 700;
        color: #1e293b;
        margin: 0;
      }
      .li-card-body {
        padding: 0.75rem 1.25rem 1.25rem;
      }
      .li-hero-cover {
        height: 140px;
        position: relative;
      }
      .li-hero-avatar-wrap {
        position: relative;
        margin-top: -54px;
        margin-bottom: 0.65rem;
        display: flex;
        justify-content: space-between;
        align-items: flex-end;
      }
      .li-hero-avatar {
        width: 108px;
        height: 108px;
        border-radius: 50%;
        border: 4px solid #ffffff;
        background: #1b4332;
        color: #ffffff;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 2rem;
        font-weight: 800;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.14);
        object-fit: cover;
      }
      .li-org-badge {
        width: 48px;
        height: 48px;
        border-radius: 6px;
        background: #f1f5f9;
        border: 1px solid #cbd5e1;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #475569;
        font-size: 1.25rem;
        flex-shrink: 0;
      }
      .li-edu-badge {
        width: 46px;
        height: 46px;
        border-radius: 6px;
        background: #fef3c7;
        border: 1px solid #fde68a;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #92400e;
        font-size: 1.2rem;
        flex-shrink: 0;
      }
      .li-exp-item {
        display: flex;
        gap: 0.9rem;
        padding: 0.85rem 0;
        border-bottom: 1px solid #f1f5f9;
      }
      .li-exp-item:last-child {
        border-bottom: none;
        padding-bottom: 0.25rem;
      }
      .li-present-pill {
        display: inline-block;
        background: #e6f7f5;
        color: #0d7a6f;
        border: 1px solid #99e2d8;
        font-size: 0.7rem;
        font-weight: 700;
        padding: 0.12rem 0.55rem;
        border-radius: 999px;
      }
      .li-group-rail {
        margin-top: 0.75rem;
        margin-left: 1.45rem;
        border-left: 2px solid #cbd5e1;
        padding-left: 1.55rem;
      }
      .li-group-node {
        position: relative;
        padding-bottom: 1rem;
      }
      .li-group-node:last-child {
        padding-bottom: 0.15rem;
      }
      .li-group-dot {
        position: absolute;
        left: -1.92rem;
        top: 0.35rem;
        width: 10px;
        height: 10px;
        border-radius: 50%;
        background: #94a3b8;
        border: 2px solid #ffffff;
        box-shadow: 0 0 0 1px #cbd5e1;
      }
      .li-group-node.is-current .li-group-dot {
        background: #0d7a6f;
        box-shadow: 0 0 0 2px #99e2d8;
      }
      .li-skill-caption {
        display: inline-flex;
        align-items: center;
        gap: 0.35rem;
        font-size: 0.78rem;
        font-weight: 600;
        color: #334155;
        margin-top: 0.4rem;
      }
      .li-skill-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 0.65rem 0;
        border-bottom: 1px solid #f1f5f9;
        gap: 0.75rem;
      }
      .li-skill-row:last-child {
        border-bottom: none;
      }
      .li-endorse-btn {
        border: 1px solid #475569;
        background: #ffffff;
        color: #334155;
        border-radius: 999px;
        padding: 0.25rem 0.9rem;
        font-size: 0.78rem;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.15s ease;
      }
      .li-endorse-btn:hover {
        background: #f1f5f9;
        border-color: #0f172a;
      }
      .li-endorse-btn.endorsed {
        background: #0a66c2;
        border-color: #0a66c2;
        color: #ffffff;
      }
      .li-icon-btn {
        border: none;
        background: transparent;
        color: #64748b;
        width: 30px;
        height: 30px;
        border-radius: 50%;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
      }
      .li-icon-btn:hover {
        background: #f1f5f9;
        color: #0f172a;
      }
      /* Google Scholar Metrics & Citations Table Styles */
      .gs-metrics-bar {
        display: grid;
        grid-template-columns: repeat(3, minmax(85px, 1fr));
        gap: 0.65rem;
        margin-bottom: 0.85rem;
      }
      .gs-metric-box {
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 10px;
        padding: 0.55rem 0.75rem;
        text-align: center;
      }
      .gs-metric-label {
        font-size: 0.72rem;
        color: #64748b;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.03em;
      }
      .gs-metric-val {
        font-size: 1.35rem;
        font-weight: 800;
        color: #0f172a;
        line-height: 1.2;
      }
      .gs-table thead th {
        font-size: 0.75rem;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: #475569;
        background: #f8fafc;
        border-bottom: 1px solid #e2e8f0;
        white-space: nowrap;
      }
      .gs-title-link {
        color: #1a0dab;
        font-weight: 600;
        text-decoration: none;
        font-size: 0.94rem;
        line-height: 1.35;
        display: inline-block;
      }
      .gs-title-link:hover {
        text-decoration: underline;
        color: #1558d6;
      }
      .gs-meta-line {
        color: #4d5156;
        font-size: 0.8rem;
        margin-top: 2px;
      }
      .gs-venue-line {
        color: #70757a;
        font-size: 0.78rem;
        font-style: italic;
      }
      .gs-cite-num {
        color: #1a0dab;
        font-weight: 600;
        font-size: 0.9rem;
      }
      .gs-bookmarklet-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 7px 14px;
        background: #1b4332;
        color: #ffffff !important;
        border-radius: 999px;
        font-weight: 700;
        font-size: 0.82rem;
        text-decoration: none !important;
        cursor: grab;
        border: 2px dashed #95d5b2;
      }
      .gs-bookmarklet-pill:hover {
        background: #2d6a4f;
      }
    `;
    document.head.appendChild(style);
  }

  function getApiBase() {
    if (typeof window.getApiBaseUrl === 'function') return window.getApiBaseUrl();
    if (typeof API_BASE_URL !== 'undefined') return API_BASE_URL;
    return '/api';
  }

  function getAuthHeaders(withJson = false) {
    const h = {};
    if (withJson) h['Content-Type'] = 'application/json';
    const token = (typeof getToken === 'function' ? getToken() : null) ||
      localStorage.getItem('token') ||
      localStorage.getItem('uaas_auth_token');
    if (token && token !== 'demo-token') h['Authorization'] = `Bearer ${token}`;
    return h;
  }

  async function apiCall(path, method = 'GET', body = null) {
    const base = getApiBase().replace(/\/+$/, '');
    const opts = { method, headers: getAuthHeaders(!!body), credentials: 'include' };
    if (body) opts.body = JSON.stringify(body);
    const res = await fetch(`${base}${path}`, opts);
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.success === false) {
      throw new Error(data.message || `Request failed (${res.status})`);
    }
    return data;
  }

  // Client-side offline mirror store so edits also persist smoothly even if backend PG is down
  function readOfflineStore(facultyId) {
    try {
      const raw = localStorage.getItem(`ws_li_tl_${String(facultyId).toUpperCase()}`);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }
  function saveOfflineStore(facultyId, tl) {
    try {
      localStorage.setItem(`ws_li_tl_${String(facultyId).toUpperCase()}`, JSON.stringify(tl));
    } catch (_) {}
  }

  function ensureEditModals() {
    if (document.getElementById('wsLiExpModal')) return;

    const monthOpts = MONTHS.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('');
    const curYear = new Date().getFullYear();
    const yearOpts = [];
    for (let y = curYear + 1; y >= 1975; y--) yearOpts.push(`<option value="${y}">${y}</option>`);
    const yearSelectHtml = yearOpts.join('');

    const html = `
      <!-- Experience Modal -->
      <div class="modal fade" id="wsLiExpModal" tabindex="-1" style="z-index: 10060;">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content">
            <form id="wsLiExpForm">
              <input type="hidden" id="wsLiExpId" value="">
              <input type="hidden" id="wsLiExpFacId" value="">
              <div class="modal-header">
                <h5 class="modal-title fw-bold" id="wsLiExpModalTitle">Add Experience</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
              </div>
              <div class="modal-body">
                <div class="mb-2">
                  <label class="form-label small fw-semibold">Title / Designation *</label>
                  <input type="text" id="wsLiExpTitle" class="form-control form-control-sm" required placeholder="e.g. Associate Professor, Professor, HOD">
                </div>
                <div class="mb-2">
                  <label class="form-label small fw-semibold">Institution / Organization *</label>
                  <input type="text" id="wsLiExpOrg" class="form-control form-control-sm" required placeholder="e.g. SDM College of Engg & Tech, Dharwad">
                </div>
                <div class="row g-2 mb-2">
                  <div class="col-4">
                    <label class="form-label small fw-semibold">Type</label>
                    <select id="wsLiExpType" class="form-select form-select-sm">
                      <option value="Full-time">Full-time</option>
                      <option value="Academic">Academic</option>
                      <option value="Part-time">Part-time</option>
                      <option value="Research">Research</option>
                    </select>
                  </div>
                  <div class="col-5">
                    <label class="form-label small fw-semibold">Location</label>
                    <input type="text" id="wsLiExpLoc" class="form-control form-control-sm" placeholder="Dharwad, Karnataka">
                  </div>
                  <div class="col-3">
                    <label class="form-label small fw-semibold">Mode</label>
                    <select id="wsLiExpMode" class="form-select form-select-sm">
                      <option value="On-site">On-site</option>
                      <option value="Hybrid">Hybrid</option>
                      <option value="Remote">Remote</option>
                    </select>
                  </div>
                </div>
                <div class="form-check mb-2">
                  <input class="form-check-input" type="checkbox" id="wsLiExpCurrent" checked onchange="WorkSphereLinkedInProfile.toggleEndDateFields()">
                  <label class="form-check-label small fw-semibold" for="wsLiExpCurrent">I am currently working in this role (Present)</label>
                </div>
                <div class="row g-2 mb-2">
                  <div class="col-3">
                    <label class="form-label small fw-semibold">Start Month</label>
                    <select id="wsLiExpStartMonth" class="form-select form-select-sm">${monthOpts}</select>
                  </div>
                  <div class="col-3">
                    <label class="form-label small fw-semibold">Start Year *</label>
                    <select id="wsLiExpStartYear" class="form-select form-select-sm" required>${yearSelectHtml}</select>
                  </div>
                  <div class="col-3 ws-li-end-wrap">
                    <label class="form-label small fw-semibold">End Month</label>
                    <select id="wsLiExpEndMonth" class="form-select form-select-sm">${monthOpts}</select>
                  </div>
                  <div class="col-3 ws-li-end-wrap">
                    <label class="form-label small fw-semibold">End Year</label>
                    <select id="wsLiExpEndYear" class="form-select form-select-sm">${yearSelectHtml}</select>
                  </div>
                </div>
                <div class="mb-2">
                  <label class="form-label small fw-semibold">Description / Academic Responsibilities</label>
                  <textarea id="wsLiExpDesc" class="form-control form-control-sm" rows="3" placeholder="Subjects taught, committee roles, reviewer responsibilities..."></textarea>
                </div>
                <div class="mb-1">
                  <label class="form-label small fw-semibold">Skills Used (comma-separated)</label>
                  <input type="text" id="wsLiExpSkills" class="form-control form-control-sm" placeholder="e.g. Research, University Teaching, Machine Learning">
                </div>
              </div>
              <div class="modal-footer justify-content-between">
                <button type="button" class="btn btn-outline-danger btn-sm d-none" id="wsLiExpDeleteBtn">Delete</button>
                <div class="ms-auto d-flex gap-2">
                  <button type="button" class="btn btn-secondary btn-sm" data-bs-dismiss="modal">Cancel</button>
                  <button type="submit" class="btn btn-primary btn-sm">Save</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>

      <!-- Education Modal -->
      <div class="modal fade" id="wsLiEduModal" tabindex="-1" style="z-index: 10060;">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content">
            <form id="wsLiEduForm">
              <input type="hidden" id="wsLiEduId" value="">
              <input type="hidden" id="wsLiEduFacId" value="">
              <div class="modal-header">
                <h5 class="modal-title fw-bold" id="wsLiEduModalTitle">Add Education</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
              </div>
              <div class="modal-body">
                <div class="mb-2">
                  <label class="form-label small fw-semibold">University / School *</label>
                  <input type="text" id="wsLiEduInst" class="form-control form-control-sm" required placeholder="e.g. Visvesvaraya Technological University">
                </div>
                <div class="mb-2">
                  <label class="form-label small fw-semibold">Degree *</label>
                  <input type="text" id="wsLiEduDeg" class="form-control form-control-sm" required placeholder="e.g. Doctor of Philosophy (Ph.D.)">
                </div>
                <div class="mb-2">
                  <label class="form-label small fw-semibold">Field of Study</label>
                  <input type="text" id="wsLiEduField" class="form-control form-control-sm" placeholder="e.g. Computer Science and Engineering">
                </div>
                <div class="row g-2 mb-2">
                  <div class="col-6">
                    <label class="form-label small fw-semibold">Start Year</label>
                    <input type="number" id="wsLiEduStartYear" class="form-control form-control-sm" min="1960" max="2035" placeholder="2005">
                  </div>
                  <div class="col-6">
                    <label class="form-label small fw-semibold">End Year</label>
                    <input type="number" id="wsLiEduEndYear" class="form-control form-control-sm" min="1960" max="2035" placeholder="2008">
                  </div>
                </div>
                <div class="mb-1">
                  <label class="form-label small fw-semibold">Description / Thesis</label>
                  <textarea id="wsLiEduDesc" class="form-control form-control-sm" rows="2"></textarea>
                </div>
              </div>
              <div class="modal-footer justify-content-between">
                <button type="button" class="btn btn-outline-danger btn-sm d-none" id="wsLiEduDeleteBtn">Delete</button>
                <div class="ms-auto d-flex gap-2">
                  <button type="button" class="btn btn-secondary btn-sm" data-bs-dismiss="modal">Cancel</button>
                  <button type="submit" class="btn btn-primary btn-sm">Save</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>

      <!-- Headline / About / Cover Modal -->
      <div class="modal fade" id="wsLiBioModal" tabindex="-1" style="z-index: 10060;">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content">
            <form id="wsLiBioForm">
              <input type="hidden" id="wsLiBioFacId" value="">
              <div class="modal-header">
                <h5 class="modal-title fw-bold">Edit Profile Intro &amp; About</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
              </div>
              <div class="modal-body">
                <div class="mb-2">
                  <label class="form-label small fw-semibold">Headline</label>
                  <input type="text" id="wsLiBioHeadline" class="form-control form-control-sm" placeholder="e.g. Professor &amp; HOD at SDMCET">
                </div>
                <div class="mb-2">
                  <label class="form-label small fw-semibold">Location</label>
                  <input type="text" id="wsLiBioLocation" class="form-control form-control-sm" placeholder="Dharwad, Karnataka, India">
                </div>
                <div class="mb-2">
                  <label class="form-label small fw-semibold">Cover Theme</label>
                  <select id="wsLiBioCover" class="form-select form-select-sm">
                    <option value="emerald">SDMCET Emerald Green</option>
                    <option value="indigo">Academic Indigo</option>
                    <option value="teal">Teal Slate</option>
                    <option value="amber">Warm Gold</option>
                    <option value="violet">Royal Violet</option>
                    <option value="rose">Crimson Rose</option>
                  </select>
                </div>
                <div class="mb-1">
                  <label class="form-label small fw-semibold">About / Summary</label>
                  <textarea id="wsLiBioAbout" class="form-control form-control-sm" rows="4" placeholder="Academic specialization, courses taught, research interests..."></textarea>
                </div>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-secondary btn-sm" data-bs-dismiss="modal">Cancel</button>
                <button type="submit" class="btn btn-primary btn-sm">Save Intro</button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <!-- Add Skill Modal -->
      <div class="modal fade" id="wsLiSkillModal" tabindex="-1" style="z-index: 10060;">
        <div class="modal-dialog modal-sm modal-dialog-centered">
          <div class="modal-content">
            <form id="wsLiSkillForm">
              <input type="hidden" id="wsLiSkillFacId" value="">
              <div class="modal-header">
                <h6 class="modal-title fw-bold">Add Skill</h6>
                <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
              </div>
              <div class="modal-body">
                <label class="form-label small fw-semibold">Skill Name *</label>
                <input type="text" id="wsLiSkillName" class="form-control form-control-sm" required placeholder="e.g. Artificial Intelligence">
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-secondary btn-sm" data-bs-dismiss="modal">Cancel</button>
                <button type="submit" class="btn btn-primary btn-sm">Add</button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <!-- Google Scholar Sync & Bookmarklet Modal -->
      <div class="modal fade" id="wsScholarSyncModal" tabindex="-1" style="z-index: 10065;">
        <div class="modal-dialog modal-lg modal-dialog-centered">
          <div class="modal-content">
            <form id="wsScholarSyncForm">
              <input type="hidden" id="wsSchFacId" value="">
              <div class="modal-header">
                <h5 class="modal-title fw-bold"><i class="bi bi-mortarboard-fill text-primary me-2"></i>Google Scholar &amp; OpenAlex Sync</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
              </div>
              <div class="modal-body">
                <div class="row g-3">
                  <div class="col-md-7">
                    <label class="form-label small fw-semibold">Google Scholar Profile URL or User ID</label>
                    <input type="text" id="wsSchUrl" class="form-control form-control-sm" placeholder="https://scholar.google.com/citations?user=...">
                  </div>
                  <div class="col-md-5">
                    <label class="form-label small fw-semibold">ORCID iD (Optional, Auto-Sync)</label>
                    <input type="text" id="wsSchOrcid" class="form-control form-control-sm" placeholder="0000-0002-XXXX-XXXX">
                  </div>
                  <div class="col-12">
                    <label class="form-label small fw-semibold">AD Scientific Index URL (Optional)</label>
                    <input type="text" id="wsSchAdUrl" class="form-control form-control-sm" placeholder="https://www.adscientificindex.com/scientist/...">
                  </div>
                  <div class="col-12">
                    <div class="form-check form-switch">
                      <input class="form-check-input" type="checkbox" id="wsSchAutoSync" checked>
                      <label class="form-check-label small fw-semibold" for="wsSchAutoSync">Enable daily background auto-sync via OpenAlex &amp; ORCID</label>
                    </div>
                  </div>
                </div>

                <hr class="my-3">
                <div class="p-3 rounded border bg-light">
                  <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                    <div class="fw-bold text-dark small"><i class="bi bi-bookmark-star-fill text-success me-1"></i>Recommended: 1-Click Logged-In Browser Bookmarklet</div>
                    <a id="wsSchBookmarkletLink" href="#" class="gs-bookmarklet-pill" title="Drag me to your Chrome bookmarks bar">
                      <i class="bi bi-cloud-upload-fill"></i> Sync Scholar &rarr; WorkSphere
                    </a>
                  </div>
                  <div class="small text-muted mb-2">
                    Google Scholar limits automated server scrapers. Drag the green button above to Chrome's Bookmarks Bar once, open your <strong>Google Scholar Profile</strong> tab, and click it whenever you publish a new paper — it captures live titles, article links, citations, h-index, and i10-index directly into WorkSphere &amp; PBSA.
                  </div>
                  <button type="button" class="btn btn-outline-secondary btn-xs py-1 px-2 small" onclick="WorkSphereLinkedInProfile.copyBookmarkletCode()">
                    <i class="bi bi-clipboard me-1"></i>Copy Bookmarklet Script
                  </button>
                </div>
                <div id="wsSchSyncStatus" class="small mt-2"></div>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-secondary btn-sm" data-bs-dismiss="modal">Close</button>
                <button type="submit" class="btn btn-primary btn-sm" id="wsSchSyncBtn">
                  <i class="bi bi-arrow-repeat me-1"></i> Save &amp; Sync Now
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <!-- Import BibTeX / CSV / DOI Modal -->
      <div class="modal fade" id="wsPubImportModal" tabindex="-1" style="z-index: 10065;">
        <div class="modal-dialog modal-lg modal-dialog-centered">
          <div class="modal-content">
            <form id="wsPubImportForm">
              <input type="hidden" id="wsImpFacId" value="">
              <div class="modal-header">
                <h5 class="modal-title fw-bold"><i class="bi bi-filetype-bib text-primary me-2"></i>Import Publications (DOI / BibTeX / CSV)</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
              </div>
              <div class="modal-body">
                <div class="mb-3">
                  <label class="form-label small fw-semibold">Quick Add via DOI (Auto-fills from Crossref)</label>
                  <div class="input-group input-group-sm">
                    <span class="input-group-text">DOI</span>
                    <input type="text" id="wsImpDoi" class="form-control" placeholder="e.g. 10.1016/j.procs.2015.02.094">
                    <button type="button" class="btn btn-outline-primary" onclick="WorkSphereLinkedInProfile._submitDoiImport()">Fetch &amp; Add DOI</button>
                  </div>
                </div>
                <div class="mb-2">
                  <div class="d-flex justify-content-between align-items-center mb-1">
                    <label class="form-label small fw-semibold mb-0">Or Paste BibTeX (<code>.bib</code>) / Google Scholar CSV Export</label>
                    <input type="file" id="wsImpFile" accept=".bib,.csv,.txt" class="form-control form-control-sm w-auto" onchange="WorkSphereLinkedInProfile._loadImportFile(this)">
                  </div>
                  <textarea id="wsImpText" class="form-control form-control-sm font-monospace" rows="7" placeholder="@article{pujari2015image,&#10;  title={Image processing based detection of fungal diseases in plants},&#10;  author={Pujari, JD and Yakkundimath, R and Byadgi, AS},&#10;  journal={Procedia Computer Science},&#10;  year={2015}&#10;}"></textarea>
                </div>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-secondary btn-sm" data-bs-dismiss="modal">Cancel</button>
                <button type="submit" class="btn btn-primary btn-sm" id="wsImpSubmitBtn">Import Records</button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <!-- Add / Edit Single Publication Modal -->
      <div class="modal fade" id="wsPubEditModal" tabindex="-1" style="z-index: 10065;">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content">
            <form id="wsPubEditForm">
              <input type="hidden" id="wsPubFacId" value="">
              <input type="hidden" id="wsPubId" value="">
              <div class="modal-header">
                <h5 class="modal-title fw-bold" id="wsPubModalTitle">Add Research Publication</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
              </div>
              <div class="modal-body">
                <div class="mb-2">
                  <label class="form-label small fw-semibold">Publication Title *</label>
                  <input type="text" id="wsPubTitle" class="form-control form-control-sm" required>
                </div>
                <div class="mb-2">
                  <label class="form-label small fw-semibold">Authors</label>
                  <input type="text" id="wsPubAuthors" class="form-control form-control-sm" placeholder="e.g. JD Pujari, R Yakkundimath">
                </div>
                <div class="row g-2 mb-2">
                  <div class="col-md-8">
                    <label class="form-label small fw-semibold">Journal / Conference Venue</label>
                    <input type="text" id="wsPubVenue" class="form-control form-control-sm" placeholder="e.g. Procedia Computer Science, 46">
                  </div>
                  <div class="col-md-4">
                    <label class="form-label small fw-semibold">Type</label>
                    <select id="wsPubType" class="form-select form-select-sm">
                      <option value="Article">Article / Journal</option>
                      <option value="Conference">Conference</option>
                      <option value="Presentation">Presentation</option>
                    </select>
                  </div>
                </div>
                <div class="row g-2 mb-2">
                  <div class="col-md-6">
                    <label class="form-label small fw-semibold">Cited By</label>
                    <input type="number" id="wsPubCited" class="form-control form-control-sm" min="0" value="0">
                  </div>
                  <div class="col-md-6">
                    <label class="form-label small fw-semibold">Year</label>
                    <input type="number" id="wsPubYear" class="form-control form-control-sm" min="1970" max="2035">
                  </div>
                </div>
                <div class="mb-2">
                  <label class="form-label small fw-semibold">Article / Scholar URL</label>
                  <input type="url" id="wsPubUrl" class="form-control form-control-sm" placeholder="https://scholar.google.com/... or https://doi.org/...">
                </div>
                <div class="mb-1">
                  <label class="form-label small fw-semibold">DOI (Optional)</label>
                  <input type="text" id="wsPubDoi" class="form-control form-control-sm" placeholder="10.xxxx/...">
                </div>
              </div>
              <div class="modal-footer justify-content-between">
                <button type="button" class="btn btn-outline-danger btn-sm d-none" id="wsPubDeleteBtn">Delete</button>
                <div class="ms-auto d-flex gap-2">
                  <button type="button" class="btn btn-secondary btn-sm" data-bs-dismiss="modal">Cancel</button>
                  <button type="submit" class="btn btn-primary btn-sm">Save Article</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>
    `;

    const wrapper = document.createElement('div');
    wrapper.innerHTML = html;
    document.body.appendChild(wrapper);

    document.getElementById('wsLiExpForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      await WorkSphereLinkedInProfile._submitExpForm();
    });
    document.getElementById('wsLiExpDeleteBtn').addEventListener('click', async () => {
      await WorkSphereLinkedInProfile._deleteCurrentExp();
    });
    document.getElementById('wsLiEduForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      await WorkSphereLinkedInProfile._submitEduForm();
    });
    document.getElementById('wsLiEduDeleteBtn').addEventListener('click', async () => {
      await WorkSphereLinkedInProfile._deleteCurrentEdu();
    });
    document.getElementById('wsLiBioForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      await WorkSphereLinkedInProfile._submitBioForm();
    });
    document.getElementById('wsLiSkillForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      await WorkSphereLinkedInProfile._submitSkillForm();
    });
    document.getElementById('wsScholarSyncForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      await WorkSphereLinkedInProfile._submitScholarSync();
    });
    document.getElementById('wsPubImportForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      await WorkSphereLinkedInProfile._submitTextImport();
    });
    document.getElementById('wsPubEditForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      await WorkSphereLinkedInProfile._submitPubForm();
    });
    document.getElementById('wsPubDeleteBtn').addEventListener('click', async () => {
      await WorkSphereLinkedInProfile._deleteCurrentPub();
    });
  }

  const state = {
    instances: {},
    pubInstances: {}
  };

  function buildExperienceSkillText(skills) {
    if (!Array.isArray(skills) || skills.length === 0) return '';
    if (skills.length <= 2) return skills.join(', ');
    return `${skills[0]}, ${skills[1]} and +${skills.length - 2} skills`;
  }

  function formatExpBlock(exp, canEdit, facultyId, grouped) {
    const descHtml = exp.description ? `<div class="text-secondary small mt-1" style="white-space: pre-line;">${esc(exp.description)}</div>` : '';
    const skillStr = buildExperienceSkillText(exp.skills);
    const skillHtml = skillStr ? `<div class="li-skill-caption"><i class="bi bi-gem text-primary"></i> ${esc(skillStr)}</div>` : '';
    const presentBadge = exp.is_current ? `<span class="li-present-pill">Present</span>` : '';
    const editBtn = canEdit
      ? `<button type="button" class="li-icon-btn" title="Edit role" onclick="WorkSphereLinkedInProfile.openExpModal('${esc(facultyId)}', ${exp.exp_id})"><i class="bi bi-pencil"></i></button>`
      : '';
    const locParts = [exp.location, exp.work_mode].filter(Boolean).join(' · ');

    if (grouped) {
      return `
        <div class="li-group-node ${exp.is_current ? 'is-current' : ''}">
          <span class="li-group-dot"></span>
          <div class="d-flex justify-content-between align-items-start gap-2">
            <div>
              <div class="fw-bold text-dark">${esc(exp.title)}</div>
              <div class="text-muted small">${esc(exp.date_range_label || '')} &middot; ${esc(exp.duration_label || '')}</div>
              ${locParts ? `<div class="text-muted small">${esc(locParts)}</div>` : ''}
            </div>
            <div class="d-flex align-items-center gap-1 flex-shrink-0">
              ${presentBadge}
              ${editBtn}
            </div>
          </div>
          ${descHtml}
          ${skillHtml}
        </div>
      `;
    }

    return `
      <div class="li-exp-item">
        <div class="li-org-badge"><i class="bi bi-building"></i></div>
        <div class="flex-grow-1 min-w-0">
          <div class="d-flex justify-content-between align-items-start gap-2">
            <div>
              <div class="fw-bold text-dark">${esc(exp.title)}</div>
              <div class="text-dark small fw-semibold">${esc(exp.organization)}${exp.employment_type ? ` &middot; ${esc(exp.employment_type)}` : ''}</div>
              <div class="text-muted small">${esc(exp.date_range_label || '')} &middot; ${esc(exp.duration_label || '')}</div>
              ${locParts ? `<div class="text-muted small">${esc(locParts)}</div>` : ''}
            </div>
            <div class="d-flex align-items-center gap-1 flex-shrink-0">
              ${presentBadge}
              ${editBtn}
            </div>
          </div>
          ${descHtml}
          ${skillHtml}
        </div>
      </div>
    `;
  }

  function renderTimelineHtml(facultyId, profileMeta, tl, options = {}) {
    const canEdit = Boolean(options.canEdit);
    const showHeader = options.showHeader !== false;
    const groupedExps = tl.grouped_experiences || [];
    const eduList = tl.education || [];
    const skillsList = tl.skills || [];

    let html = '';

    if (showHeader) {
      const name = profileMeta.name || 'Faculty Member';
      const initials = name.split(' ').filter(p => !/^(dr|prof|ms|mr)\.?$/i.test(p)).map(p => p[0]).slice(0, 2).join('').toUpperCase() || name.slice(0, 2).toUpperCase();
      const coverBg = COVER_GRADIENTS[tl.cover_theme || 'emerald'] || COVER_GRADIENTS.emerald;
      const photo = profileMeta.profile_photo;

      html += `
        <div class="li-card">
          <div class="li-hero-cover" style="background: ${coverBg};">
            ${canEdit ? `<button type="button" class="btn btn-light btn-sm position-absolute top-0 end-0 m-2 shadow-sm" onclick="WorkSphereLinkedInProfile.openBioModal('${esc(facultyId)}')"><i class="bi bi-pencil me-1"></i>Edit Intro</button>` : ''}
          </div>
          <div class="px-4 pb-3">
            <div class="li-hero-avatar-wrap">
              ${photo
                ? `<img src="${esc(photo)}" alt="${esc(name)}" class="li-hero-avatar">`
                : `<div class="li-hero-avatar">${esc(initials)}</div>`}
              <div class="d-flex flex-wrap gap-2 pb-1">
                ${profileMeta.email ? `<a href="mailto:${esc(profileMeta.email)}" class="btn btn-outline-primary btn-sm rounded-pill"><i class="bi bi-envelope me-1"></i>Contact</a>` : ''}
                ${profileMeta.faculty_id ? `<span class="badge bg-light text-dark border d-inline-flex align-items-center px-2 py-1 font-monospace">${esc(profileMeta.faculty_id)}</span>` : ''}
              </div>
            </div>
            <div class="d-flex flex-wrap justify-content-between align-items-start gap-2">
              <div>
                <h4 class="fw-bold text-dark mb-0">${esc(name)}</h4>
                <div class="text-dark fw-semibold small mt-1">${esc(tl.headline || profileMeta.designation || 'Faculty Member')}</div>
                <div class="text-muted small mt-1">
                  <i class="bi bi-geo-alt me-1"></i>${esc(tl.location || 'Dharwad, Karnataka, India')}
                  &middot; <strong class="text-dark">${esc(profileMeta.department || 'Information Science & Engineering')}</strong>
                  &middot; <span class="badge bg-success-subtle text-success border">${esc(tl.total_experience_label || `${profileMeta.experience_years || 0} yrs`)} Total Service</span>
                </div>
              </div>
              <div class="text-end small text-muted">
                <div><strong>SDM College of Engg &amp; Tech</strong></div>
                <div>${profileMeta.joining_date ? `Joined ${esc(profileMeta.joining_date)}` : ''}</div>
              </div>
            </div>
          </div>
        </div>
      `;

      if (tl.about || canEdit) {
        html += `
          <div class="li-card">
            <div class="li-card-header">
              <h6 class="li-card-title">About</h6>
              ${canEdit ? `<button type="button" class="li-icon-btn" title="Edit About" onclick="WorkSphereLinkedInProfile.openBioModal('${esc(facultyId)}')"><i class="bi bi-pencil"></i></button>` : ''}
            </div>
            <div class="li-card-body text-secondary small" style="white-space: pre-line;">
              ${tl.about ? esc(tl.about) : '<span class="fst-italic text-muted">Add a concise academic bio &amp; research overview...</span>'}
            </div>
          </div>
        `;
      }
    }

    // EXPERIENCE CARD
    const expItemsHtml = groupedExps.length === 0
      ? '<div class="text-muted small py-2">No experience entries recorded yet.</div>'
      : groupedExps.map(grp => {
          if (grp.roles.length > 1) {
            return `
              <div class="li-exp-item">
                <div class="flex-grow-1 min-w-0">
                  <div class="d-flex align-items-center gap-3">
                    <div class="li-org-badge"><i class="bi bi-buildings"></i></div>
                    <div>
                      <div class="fw-bold text-dark">${esc(grp.organization)}</div>
                      <div class="text-muted small">${esc(grp.total_duration_label || '')}</div>
                    </div>
                  </div>
                  <div class="li-group-rail">
                    ${grp.roles.map(r => formatExpBlock(r, canEdit, facultyId, true)).join('')}
                  </div>
                </div>
              </div>
            `;
          }
          return formatExpBlock(grp.roles[0], canEdit, facultyId, false);
        }).join('');

    html += `
      <div class="li-card">
        <div class="li-card-header">
          <div>
            <h6 class="li-card-title">Experience</h6>
            <div class="text-muted" style="font-size:0.74rem;">Total career timeline: <strong>${esc(tl.total_experience_label || '')}</strong></div>
          </div>
          ${canEdit ? `<button type="button" class="btn btn-outline-primary btn-sm rounded-pill px-3" onclick="WorkSphereLinkedInProfile.openExpModal('${esc(facultyId)}')"><i class="bi bi-plus-lg me-1"></i>Add Experience</button>` : ''}
        </div>
        <div class="li-card-body">
          ${expItemsHtml}
        </div>
      </div>
    `;

    // EDUCATION CARD
    const eduHtml = eduList.length === 0
      ? '<div class="text-muted small py-2">No education entries recorded yet.</div>'
      : eduList.map(ed => `
          <div class="li-exp-item">
            <div class="li-edu-badge"><i class="bi bi-mortarboard-fill"></i></div>
            <div class="flex-grow-1 min-w-0">
              <div class="d-flex justify-content-between align-items-start gap-2">
                <div>
                  <div class="fw-bold text-dark">${esc(ed.institution)}</div>
                  <div class="text-dark small">${esc(ed.degree)}${ed.field_of_study ? `, ${esc(ed.field_of_study)}` : ''}</div>
                  ${(ed.start_year || ed.end_year) ? `<div class="text-muted small">${ed.start_year || ''} ${ed.start_year && ed.end_year ? '–' : ''} ${ed.end_year || ''}</div>` : ''}
                  ${ed.description ? `<div class="text-secondary small mt-1">${esc(ed.description)}</div>` : ''}
                </div>
                ${canEdit ? `<button type="button" class="li-icon-btn" title="Edit education" onclick="WorkSphereLinkedInProfile.openEduModal('${esc(facultyId)}', ${ed.edu_id})"><i class="bi bi-pencil"></i></button>` : ''}
              </div>
            </div>
          </div>
        `).join('');

    html += `
      <div class="li-card">
        <div class="li-card-header">
          <h6 class="li-card-title">Education</h6>
          ${canEdit ? `<button type="button" class="btn btn-outline-primary btn-sm rounded-pill px-3" onclick="WorkSphereLinkedInProfile.openEduModal('${esc(facultyId)}')"><i class="bi bi-plus-lg me-1"></i>Add Education</button>` : ''}
        </div>
        <div class="li-card-body">
          ${eduHtml}
        </div>
      </div>
    `;

    // SKILLS CARD (with interactive Endorse button #5)
    const skHtml = skillsList.length === 0
      ? '<div class="text-muted small py-2">No skills listed yet.</div>'
      : skillsList.map(sk => `
          <div class="li-skill-row">
            <div>
              <div class="fw-bold text-dark small">${esc(sk.skill_name)}</div>
              <div class="text-muted" style="font-size:0.74rem;">
                <i class="bi bi-people me-1"></i>${Number(sk.endorsements || 0)} endorsement${Number(sk.endorsements || 0) === 1 ? '' : 's'}
              </div>
            </div>
            <div class="d-flex align-items-center gap-2">
              <button type="button" class="li-endorse-btn ${sk.viewer_endorsed ? 'endorsed' : ''}" onclick="WorkSphereLinkedInProfile.toggleEndorse('${esc(facultyId)}', '${esc(sk.skill_id || sk.skill_name)}')">
                ${sk.viewer_endorsed ? '<i class="bi bi-check2 me-1"></i>Endorsed' : 'Endorse'}
              </button>
              ${canEdit ? `<button type="button" class="li-icon-btn text-danger" title="Remove skill" onclick="WorkSphereLinkedInProfile.removeSkill('${esc(facultyId)}', '${esc(sk.skill_id || sk.skill_name)}')"><i class="bi bi-trash"></i></button>` : ''}
            </div>
          </div>
        `).join('');

    html += `
      <div class="li-card">
        <div class="li-card-header">
          <h6 class="li-card-title">Skills &amp; Endorsements</h6>
          ${canEdit ? `<button type="button" class="btn btn-outline-primary btn-sm rounded-pill px-3" onclick="WorkSphereLinkedInProfile.openSkillModal('${esc(facultyId)}')"><i class="bi bi-plus-lg me-1"></i>Add Skill</button>` : ''}
        </div>
        <div class="li-card-body">
          ${skHtml}
        </div>
      </div>
      <div id="wsLiPubSlot-${esc(facultyId)}"></div>
    `;

    return html;
  }

  function renderPublicationsHtml(facultyId, pubData, opts = {}) {
    const canEdit = Boolean(opts.editable);
    const filterType = opts.filterType || 'ALL';
    const searchQ = String(opts.search || '').trim().toLowerCase();
    const sortBy = opts.sortBy || 'year';

    const pubs = Array.isArray(pubData?.publications) ? [...pubData.publications] : [];
    const filtered = pubs.filter(p => {
      const matchType = filterType === 'ALL' || String(p.pub_type || 'Article').toLowerCase() === filterType.toLowerCase();
      if (!matchType) return false;
      if (!searchQ) return true;
      return `${p.title} ${p.authors} ${p.venue} ${p.year || ''}`.toLowerCase().includes(searchQ);
    });

    filtered.sort((a, b) => {
      if (sortBy === 'cited') {
        return (Number(b.cited_by || 0) - Number(a.cited_by || 0)) || (Number(b.year || 0) - Number(a.year || 0));
      }
      return (Number(b.year || 0) - Number(a.year || 0)) || (Number(b.cited_by || 0) - Number(a.cited_by || 0));
    });

    const totalCitations = Number(pubData?.citations_all || pubs.reduce((s, p) => s + Number(p.cited_by || 0), 0));
    const hIndex = Number(pubData?.h_index || 0);
    const i10Index = Number(pubData?.i10_index || 0);

    const rowsHtml = filtered.length === 0
      ? `<tr><td colspan="${canEdit ? 4 : 3}" class="text-center py-4 text-muted small">No matching articles found. Use <strong>Sync Scholar</strong>, <strong>Import BibTeX/DOI</strong>, or <strong>+ Add Article</strong>.</td></tr>`
      : filtered.map(p => {
          const href = p.article_url || p.scholar_citation_url || `https://scholar.google.com/scholar?q=${encodeURIComponent(p.title || '')}`;
          const typeBadge = p.pub_type === 'Conference'
            ? '<span class="badge bg-info-subtle text-info border ms-1" style="font-size:0.65rem;">Conference</span>'
            : (p.pub_type === 'Presentation'
              ? '<span class="badge bg-warning-subtle text-warning border ms-1" style="font-size:0.65rem;">Presentation</span>'
              : '<span class="badge bg-success-subtle text-success border ms-1" style="font-size:0.65rem;">Article</span>');
          return `
            <tr>
              <td>
                <a href="${esc(href)}" target="_blank" rel="noopener noreferrer" class="gs-title-link">
                  ${esc(p.title)} <i class="bi bi-box-arrow-up-right ms-1" style="font-size:0.7rem;"></i>
                </a>
                ${opts.showTypeBadges !== false ? typeBadge : ''}
                ${p.authors ? `<div class="gs-meta-line">${esc(p.authors)}</div>` : ''}
                ${p.venue ? `<div class="gs-venue-line">${esc(p.venue)}</div>` : ''}
              </td>
              <td class="text-end align-top">
                <span class="gs-cite-num">${Number(p.cited_by || 0) > 0 ? Number(p.cited_by) : ''}</span>
              </td>
              <td class="text-end align-top text-muted fw-semibold" style="font-size:0.86rem;">
                ${p.year || '-'}
              </td>
              ${canEdit ? `
                <td class="text-end align-top">
                  <button type="button" class="li-icon-btn" title="Edit publication" onclick="WorkSphereLinkedInProfile.openPubModal('${esc(facultyId)}', ${Number(p.pub_id)})">
                    <i class="bi bi-pencil"></i>
                  </button>
                </td>
              ` : ''}
            </tr>
          `;
        }).join('');

    const schLink = pubData?.scholar_url
      ? `<a href="${esc(pubData.scholar_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline-primary btn-xs py-1 px-2 small rounded-pill"><i class="bi bi-mortarboard me-1"></i>Google Scholar</a>`
      : '';
    const adLink = pubData?.ad_scientific_url
      ? `<a href="${esc(pubData.ad_scientific_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline-secondary btn-xs py-1 px-2 small rounded-pill"><i class="bi bi-award me-1"></i>AD Scientific Index</a>`
      : '';

    return `
      <div class="li-card gs-card">
        <div class="li-card-header flex-wrap gap-2">
          <div>
            <h6 class="li-card-title mb-0"><i class="bi bi-journal-richtext text-primary me-2"></i>Research Publications &amp; Google Scholar Citations</h6>
            <div class="text-muted" style="font-size:0.75rem;">
              ${pubs.length} indexed work${pubs.length === 1 ? '' : 's'}
              ${pubData?.auto_sync_scholar ? ' &bull; <span class="text-success fw-semibold"><i class="bi bi-check-circle-fill"></i> Auto-Sync On</span>' : ''}
            </div>
          </div>
          <div class="d-flex flex-wrap gap-1 align-items-center">
            ${schLink}
            ${adLink}
            ${canEdit ? `
              <button type="button" class="btn btn-outline-success btn-xs py-1 px-2 small rounded-pill fw-semibold" onclick="WorkSphereLinkedInProfile.openScholarSyncModal('${esc(facultyId)}')">
                <i class="bi bi-arrow-repeat me-1"></i>Sync Scholar
              </button>
              <button type="button" class="btn btn-outline-secondary btn-xs py-1 px-2 small rounded-pill" onclick="WorkSphereLinkedInProfile.openPubImportModal('${esc(facultyId)}')">
                <i class="bi bi-upload me-1"></i>BibTeX / DOI
              </button>
              <button type="button" class="btn btn-primary btn-xs py-1 px-2 small rounded-pill" onclick="WorkSphereLinkedInProfile.openPubModal('${esc(facultyId)}')">
                <i class="bi bi-plus-lg me-1"></i>Add Article
              </button>
            ` : ''}
          </div>
        </div>
        <div class="li-card-body">
          <div class="gs-metrics-bar">
            <div class="gs-metric-box">
              <div class="gs-metric-label">Citations</div>
              <div class="gs-metric-val">${totalCitations.toLocaleString()}</div>
            </div>
            <div class="gs-metric-box">
              <div class="gs-metric-label">h-index</div>
              <div class="gs-metric-val">${hIndex}</div>
            </div>
            <div class="gs-metric-box">
              <div class="gs-metric-label">i10-index</div>
              <div class="gs-metric-val">${i10Index}</div>
            </div>
          </div>

          <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
            <div class="btn-group btn-group-sm" role="group">
              ${['ALL', 'Article', 'Conference', 'Presentation'].map(t => `
                <button type="button" class="btn btn-outline-secondary ${filterType === t ? 'active' : ''}" onclick="WorkSphereLinkedInProfile.setPubFilter('${esc(facultyId)}', '${t}')">
                  ${t === 'ALL' ? `All (${pubs.length})` : t + 's'}
                </button>
              `).join('')}
            </div>
            <div class="d-flex gap-2 align-items-center">
              <select class="form-select form-select-sm" style="width:auto;" onchange="WorkSphereLinkedInProfile.setPubSort('${esc(facultyId)}', this.value)">
                <option value="year" ${sortBy === 'year' ? 'selected' : ''}>Sort: Year</option>
                <option value="cited" ${sortBy === 'cited' ? 'selected' : ''}>Sort: Cited by</option>
              </select>
              <input type="text" class="form-control form-control-sm" style="width: 190px;" placeholder="Search articles..." value="${esc(opts.search || '')}" oninput="WorkSphereLinkedInProfile.setPubSearch('${esc(facultyId)}', this.value)">
            </div>
          </div>

          <div class="table-responsive">
            <table class="table table-hover align-middle gs-table mb-0">
              <thead>
                <tr>
                  <th>Title</th>
                  <th class="text-end" style="width:90px;">Cited by</th>
                  <th class="text-end" style="width:70px;">Year</th>
                  ${canEdit ? '<th class="text-end" style="width:50px;"></th>' : ''}
                </tr>
              </thead>
              <tbody>
                ${rowsHtml}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  const WorkSphereLinkedInProfile = {
    async render(containerEl, facultyId, options = {}) {
      if (!containerEl) return;
      injectStyles();
      ensureEditModals();

      const fid = facultyId || 'me';
      let tl = options.timeline || null;
      let profileMeta = options.facultyMeta || {};

      if (!tl) {
        try {
          const endpoint = fid === 'me' ? '/faculty/me/timeline' : `/faculty/${encodeURIComponent(fid)}/timeline`;
          const res = await apiCall(endpoint);
          tl = res.data;
          if (tl && tl.faculty_id) saveOfflineStore(tl.faculty_id, tl);
        } catch (err) {
          tl = readOfflineStore(fid) || {
            faculty_id: fid,
            headline: `${profileMeta.designation || 'Assistant Professor'} at SDM College of Engg & Tech, Dharwad`,
            location: 'Dharwad, Karnataka, India',
            about: '',
            total_experience_label: `${profileMeta.experience_years || 5} yrs`,
            grouped_experiences: [],
            experiences: [],
            education: [],
            skills: []
          };
        }
      }

      const resolvedFid = (tl && tl.faculty_id) || fid;
      state.instances[resolvedFid] = {
        containerEl,
        facultyMeta: profileMeta,
        timeline: tl,
        options
      };

      containerEl.innerHTML = renderTimelineHtml(resolvedFid, profileMeta, tl, options);
      const pubSlot = document.getElementById(`wsLiPubSlot-${resolvedFid}`);
      if (pubSlot) {
        this.renderPublicationsSection(pubSlot, resolvedFid, options);
      }
    },

    rerender(facultyId, newTimeline) {
      const inst = state.instances[facultyId];
      if (!inst) return;
      inst.timeline = newTimeline;
      saveOfflineStore(facultyId, newTimeline);
      inst.containerEl.innerHTML = renderTimelineHtml(facultyId, inst.facultyMeta, newTimeline, inst.options);
      const pubSlot = document.getElementById(`wsLiPubSlot-${facultyId}`);
      if (pubSlot) {
        this.renderPublicationsSection(pubSlot, facultyId, inst.options);
      }
      if (typeof inst.options.onUpdated === 'function') {
        inst.options.onUpdated(newTimeline);
      }
    },

    async renderPublicationsSection(containerEl, facultyId, options = {}) {
      if (!containerEl) return;
      injectStyles();
      ensureEditModals();
      const fid = facultyId || 'me';
      let pubData = options.pubData || null;
      if (!pubData) {
        try {
          const ep = fid === 'me' ? '/faculty/me/publications' : `/faculty/${encodeURIComponent(fid)}/publications`;
          const res = await apiCall(ep);
          pubData = res.data;
        } catch (err) {
          pubData = { faculty_id: fid, citations_all: 0, h_index: 0, i10_index: 0, publications: [] };
        }
      }
      const resolvedFid = (pubData && pubData.faculty_id) || fid;
      const prev = state.pubInstances[resolvedFid] || {};
      state.pubInstances[resolvedFid] = {
        containerEl,
        pubData,
        options: {
          ...options,
          filterType: prev.options?.filterType || options.filterType || 'ALL',
          sortBy: prev.options?.sortBy || options.sortBy || 'year',
          search: prev.options?.search || options.search || ''
        }
      };
      containerEl.innerHTML = renderPublicationsHtml(resolvedFid, pubData, state.pubInstances[resolvedFid].options);
    },

    rerenderPublications(facultyId, newPubData) {
      const inst = state.pubInstances[facultyId];
      if (!inst) return;
      inst.pubData = newPubData;
      inst.containerEl.innerHTML = renderPublicationsHtml(facultyId, newPubData, inst.options);
    },

    setPubFilter(facultyId, filterType) {
      const inst = state.pubInstances[facultyId];
      if (!inst) return;
      inst.options.filterType = filterType;
      inst.containerEl.innerHTML = renderPublicationsHtml(facultyId, inst.pubData, inst.options);
    },

    setPubSort(facultyId, sortBy) {
      const inst = state.pubInstances[facultyId];
      if (!inst) return;
      inst.options.sortBy = sortBy;
      inst.containerEl.innerHTML = renderPublicationsHtml(facultyId, inst.pubData, inst.options);
    },

    setPubSearch(facultyId, q) {
      const inst = state.pubInstances[facultyId];
      if (!inst) return;
      inst.options.search = q;
      inst.containerEl.innerHTML = renderPublicationsHtml(facultyId, inst.pubData, inst.options);
    },

    _buildBookmarkletScript(facultyId) {
      const token = (typeof getToken === 'function' ? getToken() : localStorage.getItem('ws_token')) || '';
      const base = (typeof API_BASE_URL !== 'undefined' ? API_BASE_URL : (window.location.origin + '/api'));
      const url = `${base}/faculty/${encodeURIComponent(facultyId)}/publications/sync-payload`;
      const code = `(()=>{try{if(!location.hostname.includes('scholar.google')){alert('Open your Google Scholar Profile page first.');return;}const st=[...document.querySelectorAll('td.gsc_rsb_std')].map(e=>parseInt(e.innerText.replace(/\\D/g,''),10)||0);const pubs=[...document.querySelectorAll('tr.gsc_a_tr')].map(r=>{const a=r.querySelector('a.gsc_a_at');const g=r.querySelectorAll('.gs_gray');const c=r.querySelector('.gsc_a_ac');const y=r.querySelector('.gsc_a_h');return{title:a?a.innerText.trim():'',article_url:a?a.href:'',authors:g[0]?g[0].innerText.trim():'',venue:g[1]?g[1].innerText.trim():'',cited_by:c?(parseInt(c.innerText,10)||0):0,year:y?(parseInt(y.innerText,10)||null):null};}).filter(x=>x.title);fetch(${JSON.stringify(url)},{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+${JSON.stringify(token)}},body:JSON.stringify({scholar_url:location.href,citations_all:st[0]||0,h_index:st[2]||0,i10_index:st[4]||0,publications:pubs})}).then(r=>r.json()).then(d=>alert(d.success?'Synced '+pubs.length+' Scholar articles to WorkSphere!':(d.message||'Sync failed'))).catch(e=>alert('Sync error: '+e.message));}catch(e){alert(e.message);}})();`;
      return 'javascript:' + code;
    },

    copyBookmarkletCode() {
      const fid = document.getElementById('wsSchFacId')?.value || 'me';
      const script = this._buildBookmarkletScript(fid);
      navigator.clipboard?.writeText(script).then(() => {
        document.getElementById('wsSchSyncStatus').innerHTML = '<span class="text-success">Bookmarklet script copied to clipboard!</span>';
      }).catch(() => {});
    },

    openScholarSyncModal(facultyId) {
      ensureEditModals();
      const inst = state.pubInstances[facultyId];
      const pd = inst ? inst.pubData : {};
      document.getElementById('wsSchFacId').value = facultyId;
      document.getElementById('wsSchUrl').value = pd.scholar_url || '';
      document.getElementById('wsSchOrcid').value = pd.orcid_id || '';
      document.getElementById('wsSchAdUrl').value = pd.ad_scientific_url || '';
      document.getElementById('wsSchAutoSync').checked = pd.auto_sync_scholar !== false;
      document.getElementById('wsSchSyncStatus').innerHTML = '';
      const bmLink = document.getElementById('wsSchBookmarkletLink');
      if (bmLink) bmLink.href = this._buildBookmarkletScript(facultyId);
      bootstrap.Modal.getOrCreateInstance(document.getElementById('wsScholarSyncModal')).show();
    },

    async _submitScholarSync() {
      const fid = document.getElementById('wsSchFacId').value;
      const btn = document.getElementById('wsSchSyncBtn');
      const statusEl = document.getElementById('wsSchSyncStatus');
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span> Syncing...';
      try {
        const res = await apiCall(`/faculty/${encodeURIComponent(fid)}/publications/sync`, 'POST', {
          scholar_url: document.getElementById('wsSchUrl').value.trim(),
          orcid_id: document.getElementById('wsSchOrcid').value.trim(),
          ad_scientific_url: document.getElementById('wsSchAdUrl').value.trim(),
          auto_sync_scholar: document.getElementById('wsSchAutoSync').checked
        });
        this.rerenderPublications(fid, res.data);
        const rep = res.sync_report || {};
        statusEl.innerHTML = `<span class="${rep.blocked ? 'text-warning fw-semibold' : 'text-success fw-semibold'}">${esc(res.message || 'Synchronized.')}</span>`;
      } catch (err) {
        statusEl.innerHTML = `<span class="text-danger">${esc(err.message)}</span>`;
      } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="bi bi-arrow-repeat me-1"></i> Save &amp; Sync Now';
      }
    },

    openPubImportModal(facultyId) {
      ensureEditModals();
      document.getElementById('wsImpFacId').value = facultyId;
      document.getElementById('wsImpDoi').value = '';
      document.getElementById('wsImpText').value = '';
      bootstrap.Modal.getOrCreateInstance(document.getElementById('wsPubImportModal')).show();
    },

    _loadImportFile(input) {
      const f = input?.files?.[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        document.getElementById('wsImpText').value = reader.result || '';
      };
      reader.readAsText(f);
    },

    async _submitDoiImport() {
      const fid = document.getElementById('wsImpFacId').value;
      const doi = document.getElementById('wsImpDoi').value.trim();
      if (!doi) return alert('Enter a DOI first.');
      try {
        const res = await apiCall(`/faculty/${encodeURIComponent(fid)}/publications/doi`, 'POST', { doi });
        bootstrap.Modal.getInstance(document.getElementById('wsPubImportModal'))?.hide();
        this.rerenderPublications(fid, res.data);
      } catch (err) {
        alert(err.message);
      }
    },

    async _submitTextImport() {
      const fid = document.getElementById('wsImpFacId').value;
      const text = document.getElementById('wsImpText').value.trim();
      if (!text) return alert('Paste BibTeX or CSV text first.');
      try {
        const res = await apiCall(`/faculty/${encodeURIComponent(fid)}/publications/import`, 'POST', { text });
        bootstrap.Modal.getInstance(document.getElementById('wsPubImportModal'))?.hide();
        this.rerenderPublications(fid, res.data);
      } catch (err) {
        alert(err.message);
      }
    },

    openPubModal(facultyId, pubId = null) {
      ensureEditModals();
      const inst = state.pubInstances[facultyId];
      const pub = pubId && inst ? (inst.pubData.publications || []).find(p => Number(p.pub_id) === Number(pubId)) : null;
      document.getElementById('wsPubFacId').value = facultyId;
      document.getElementById('wsPubId').value = pub ? pub.pub_id : '';
      document.getElementById('wsPubModalTitle').textContent = pub ? 'Edit Publication' : 'Add Research Publication';
      document.getElementById('wsPubTitle').value = pub ? pub.title : '';
      document.getElementById('wsPubAuthors').value = pub ? (pub.authors || '') : '';
      document.getElementById('wsPubVenue').value = pub ? (pub.venue || '') : '';
      document.getElementById('wsPubType').value = pub ? (pub.pub_type || 'Article') : 'Article';
      document.getElementById('wsPubCited').value = pub ? (pub.cited_by || 0) : 0;
      document.getElementById('wsPubYear').value = pub && pub.year ? pub.year : new Date().getFullYear();
      document.getElementById('wsPubUrl').value = pub ? (pub.article_url || '') : '';
      document.getElementById('wsPubDoi').value = pub ? (pub.doi || '') : '';
      document.getElementById('wsPubDeleteBtn').classList.toggle('d-none', !pub);
      bootstrap.Modal.getOrCreateInstance(document.getElementById('wsPubEditModal')).show();
    },

    async _submitPubForm() {
      const fid = document.getElementById('wsPubFacId').value;
      const pubId = document.getElementById('wsPubId').value;
      const payload = {
        title: document.getElementById('wsPubTitle').value.trim(),
        authors: document.getElementById('wsPubAuthors').value.trim(),
        venue: document.getElementById('wsPubVenue').value.trim(),
        pub_type: document.getElementById('wsPubType').value,
        cited_by: parseInt(document.getElementById('wsPubCited').value, 10) || 0,
        year: parseInt(document.getElementById('wsPubYear').value, 10) || null,
        article_url: document.getElementById('wsPubUrl').value.trim(),
        doi: document.getElementById('wsPubDoi').value.trim() || null
      };
      try {
        const res = pubId
          ? await apiCall(`/faculty/${encodeURIComponent(fid)}/publications/${pubId}`, 'PUT', payload)
          : await apiCall(`/faculty/${encodeURIComponent(fid)}/publications`, 'POST', payload);
        bootstrap.Modal.getInstance(document.getElementById('wsPubEditModal'))?.hide();
        this.rerenderPublications(fid, res.data);
      } catch (err) {
        alert(err.message);
      }
    },

    async _deleteCurrentPub() {
      const fid = document.getElementById('wsPubFacId').value;
      const pubId = document.getElementById('wsPubId').value;
      if (!pubId) return;
      try {
        const res = await apiCall(`/faculty/${encodeURIComponent(fid)}/publications/${pubId}`, 'DELETE');
        bootstrap.Modal.getInstance(document.getElementById('wsPubEditModal'))?.hide();
        this.rerenderPublications(fid, res.data);
      } catch (err) {
        alert(err.message);
      }
    },

    toggleEndDateFields() {
      const isCur = document.getElementById('wsLiExpCurrent')?.checked;
      document.querySelectorAll('.ws-li-end-wrap').forEach(el => {
        el.style.opacity = isCur ? '0.4' : '1';
        el.querySelectorAll('select').forEach(s => { s.disabled = isCur; });
      });
    },

    openBioModal(facultyId) {
      ensureEditModals();
      const inst = state.instances[facultyId];
      const tl = inst ? inst.timeline : {};
      document.getElementById('wsLiBioFacId').value = facultyId;
      document.getElementById('wsLiBioHeadline').value = tl.headline || '';
      document.getElementById('wsLiBioLocation').value = tl.location || 'Dharwad, Karnataka, India';
      document.getElementById('wsLiBioCover').value = tl.cover_theme || 'emerald';
      document.getElementById('wsLiBioAbout').value = tl.about || '';
      bootstrap.Modal.getOrCreateInstance(document.getElementById('wsLiBioModal')).show();
    },

    async _submitBioForm() {
      const fid = document.getElementById('wsLiBioFacId').value;
      const payload = {
        headline: document.getElementById('wsLiBioHeadline').value.trim(),
        location: document.getElementById('wsLiBioLocation').value.trim(),
        cover_theme: document.getElementById('wsLiBioCover').value,
        about: document.getElementById('wsLiBioAbout').value.trim()
      };
      try {
        const res = await apiCall(`/faculty/${encodeURIComponent(fid)}/bio`, 'PUT', payload);
        bootstrap.Modal.getInstance(document.getElementById('wsLiBioModal'))?.hide();
        this.rerender(fid, res.data);
      } catch (err) {
        alert(err.message);
      }
    },

    openExpModal(facultyId, expId = null) {
      ensureEditModals();
      const inst = state.instances[facultyId];
      const exp = expId && inst ? (inst.timeline.experiences || []).find(e => Number(e.exp_id) === Number(expId)) : null;

      document.getElementById('wsLiExpFacId').value = facultyId;
      document.getElementById('wsLiExpId').value = exp ? exp.exp_id : '';
      document.getElementById('wsLiExpModalTitle').textContent = exp ? 'Edit Experience' : 'Add Experience';
      document.getElementById('wsLiExpTitle').value = exp ? exp.title : '';
      document.getElementById('wsLiExpOrg').value = exp ? exp.organization : 'SDM College of Engg & Tech, Dharwad';
      document.getElementById('wsLiExpType').value = exp ? (exp.employment_type || 'Full-time') : 'Full-time';
      document.getElementById('wsLiExpLoc').value = exp ? (exp.location || '') : 'Dharwad, Karnataka, India';
      document.getElementById('wsLiExpMode').value = exp ? (exp.work_mode || 'On-site') : 'On-site';
      document.getElementById('wsLiExpCurrent').checked = exp ? Boolean(exp.is_current) : true;
      document.getElementById('wsLiExpStartMonth').value = exp && exp.start_month ? exp.start_month : 8;
      document.getElementById('wsLiExpStartYear').value = exp && exp.start_year ? exp.start_year : new Date().getFullYear();
      document.getElementById('wsLiExpEndMonth').value = exp && exp.end_month ? exp.end_month : 5;
      document.getElementById('wsLiExpEndYear').value = exp && exp.end_year ? exp.end_year : new Date().getFullYear();
      document.getElementById('wsLiExpDesc').value = exp ? (exp.description || '') : '';
      document.getElementById('wsLiExpSkills').value = exp && Array.isArray(exp.skills) ? exp.skills.join(', ') : '';

      const delBtn = document.getElementById('wsLiExpDeleteBtn');
      delBtn.classList.toggle('d-none', !exp);
      this.toggleEndDateFields();
      bootstrap.Modal.getOrCreateInstance(document.getElementById('wsLiExpModal')).show();
    },

    async _submitExpForm() {
      const fid = document.getElementById('wsLiExpFacId').value;
      const expId = document.getElementById('wsLiExpId').value;
      const isCur = document.getElementById('wsLiExpCurrent').checked;
      const payload = {
        title: document.getElementById('wsLiExpTitle').value.trim(),
        organization: document.getElementById('wsLiExpOrg').value.trim(),
        employment_type: document.getElementById('wsLiExpType').value,
        location: document.getElementById('wsLiExpLoc').value.trim(),
        work_mode: document.getElementById('wsLiExpMode').value,
        is_current: isCur,
        start_month: parseInt(document.getElementById('wsLiExpStartMonth').value, 10),
        start_year: parseInt(document.getElementById('wsLiExpStartYear').value, 10),
        end_month: isCur ? null : parseInt(document.getElementById('wsLiExpEndMonth').value, 10),
        end_year: isCur ? null : parseInt(document.getElementById('wsLiExpEndYear').value, 10),
        description: document.getElementById('wsLiExpDesc').value.trim(),
        skills: document.getElementById('wsLiExpSkills').value
      };
      try {
        const res = expId
          ? await apiCall(`/faculty/${encodeURIComponent(fid)}/experiences/${expId}`, 'PUT', payload)
          : await apiCall(`/faculty/${encodeURIComponent(fid)}/experiences`, 'POST', payload);
        bootstrap.Modal.getInstance(document.getElementById('wsLiExpModal'))?.hide();
        this.rerender(fid, res.data);
      } catch (err) {
        alert(err.message);
      }
    },

    async _deleteCurrentExp() {
      const fid = document.getElementById('wsLiExpFacId').value;
      const expId = document.getElementById('wsLiExpId').value;
      if (!expId) return;
      try {
        const res = await apiCall(`/faculty/${encodeURIComponent(fid)}/experiences/${expId}`, 'DELETE');
        bootstrap.Modal.getInstance(document.getElementById('wsLiExpModal'))?.hide();
        this.rerender(fid, res.data);
      } catch (err) {
        alert(err.message);
      }
    },

    openEduModal(facultyId, eduId = null) {
      ensureEditModals();
      const inst = state.instances[facultyId];
      const ed = eduId && inst ? (inst.timeline.education || []).find(e => Number(e.edu_id) === Number(eduId)) : null;
      document.getElementById('wsLiEduFacId').value = facultyId;
      document.getElementById('wsLiEduId').value = ed ? ed.edu_id : '';
      document.getElementById('wsLiEduModalTitle').textContent = ed ? 'Edit Education' : 'Add Education';
      document.getElementById('wsLiEduInst').value = ed ? ed.institution : '';
      document.getElementById('wsLiEduDeg').value = ed ? ed.degree : '';
      document.getElementById('wsLiEduField').value = ed ? (ed.field_of_study || '') : '';
      document.getElementById('wsLiEduStartYear').value = ed && ed.start_year ? ed.start_year : '';
      document.getElementById('wsLiEduEndYear').value = ed && ed.end_year ? ed.end_year : '';
      document.getElementById('wsLiEduDesc').value = ed ? (ed.description || '') : '';
      document.getElementById('wsLiEduDeleteBtn').classList.toggle('d-none', !ed);
      bootstrap.Modal.getOrCreateInstance(document.getElementById('wsLiEduModal')).show();
    },

    async _submitEduForm() {
      const fid = document.getElementById('wsLiEduFacId').value;
      const eduId = document.getElementById('wsLiEduId').value;
      const payload = {
        institution: document.getElementById('wsLiEduInst').value.trim(),
        degree: document.getElementById('wsLiEduDeg').value.trim(),
        field_of_study: document.getElementById('wsLiEduField').value.trim(),
        start_year: document.getElementById('wsLiEduStartYear').value || null,
        end_year: document.getElementById('wsLiEduEndYear').value || null,
        description: document.getElementById('wsLiEduDesc').value.trim()
      };
      try {
        const res = eduId
          ? await apiCall(`/faculty/${encodeURIComponent(fid)}/education/${eduId}`, 'PUT', payload)
          : await apiCall(`/faculty/${encodeURIComponent(fid)}/education`, 'POST', payload);
        bootstrap.Modal.getInstance(document.getElementById('wsLiEduModal'))?.hide();
        this.rerender(fid, res.data);
      } catch (err) {
        alert(err.message);
      }
    },

    async _deleteCurrentEdu() {
      const fid = document.getElementById('wsLiEduFacId').value;
      const eduId = document.getElementById('wsLiEduId').value;
      if (!eduId) return;
      try {
        const res = await apiCall(`/faculty/${encodeURIComponent(fid)}/education/${eduId}`, 'DELETE');
        bootstrap.Modal.getInstance(document.getElementById('wsLiEduModal'))?.hide();
        this.rerender(fid, res.data);
      } catch (err) {
        alert(err.message);
      }
    },

    openSkillModal(facultyId) {
      ensureEditModals();
      document.getElementById('wsLiSkillFacId').value = facultyId;
      document.getElementById('wsLiSkillName').value = '';
      bootstrap.Modal.getOrCreateInstance(document.getElementById('wsLiSkillModal')).show();
    },

    async _submitSkillForm() {
      const fid = document.getElementById('wsLiSkillFacId').value;
      const skillName = document.getElementById('wsLiSkillName').value.trim();
      if (!skillName) return;
      try {
        const res = await apiCall(`/faculty/${encodeURIComponent(fid)}/skills`, 'POST', { skill_name: skillName });
        bootstrap.Modal.getInstance(document.getElementById('wsLiSkillModal'))?.hide();
        this.rerender(fid, res.data);
      } catch (err) {
        alert(err.message);
      }
    },

    async removeSkill(facultyId, skillIdOrName) {
      try {
        const res = await apiCall(`/faculty/${encodeURIComponent(facultyId)}/skills/${encodeURIComponent(skillIdOrName)}`, 'DELETE');
        this.rerender(facultyId, res.data);
      } catch (err) {
        alert(err.message);
      }
    },

    async toggleEndorse(facultyId, skillIdOrName) {
      try {
        const res = await apiCall(`/faculty/${encodeURIComponent(facultyId)}/skills/${encodeURIComponent(skillIdOrName)}/endorse`, 'POST', {});
        this.rerender(facultyId, res.data);
      } catch (err) {
        alert(err.message);
      }
    }
  };

  global.WorkSphereLinkedInProfile = WorkSphereLinkedInProfile;
})(window);
