/**
 * Reusable Question-Wise IA Marks Entry Modal (1a, 1b, 2a, 2b, 3a, 3b + Absent)
 * Formula: IA Total = min(20, max(1a + 1b, 2a + 2b) + (3a + 3b))
 * Question 3 is compulsory; higher of Question 1 and Question 2 is automatically considered.
 */
(function () {
  if (window.WorkSphereIaModal) return;

  let currentCtx = null;
  let modalInstance = null;

  function ensureModalDom() {
    if (document.getElementById('wsIaQuestionModal')) return;
    const html = `
      <div class="modal fade" id="wsIaQuestionModal" tabindex="-1" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content border-0 shadow-lg">
            <div class="modal-header bg-primary text-white py-2.5 px-3">
              <div>
                <h6 class="modal-title fw-bold mb-0" id="wsIaModalTitle">Question-Wise IA Marks</h6>
                <div class="small opacity-75" id="wsIaModalSubtitle">--</div>
              </div>
              <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
            </div>
            <div class="modal-body p-3">
              <div class="d-flex justify-content-between align-items-center p-2.5 rounded border bg-light mb-3">
                <div class="form-check form-switch mb-0">
                  <input class="form-check-input" type="checkbox" id="wsIaAbsentSwitch">
                  <label class="form-check-label fw-semibold text-danger" for="wsIaAbsentSwitch">
                    Mark Student Absent (AB)
                  </label>
                </div>
                <span class="badge bg-primary fs-6 font-monospace" id="wsIaLiveTotal">0 / 20</span>
              </div>

              <div id="wsIaQuestionsWrap">
                <div class="small text-muted mb-2">
                  <i class="bi bi-info-circle me-1 text-primary"></i>
                  Higher of <strong>Q1 (1a+1b)</strong> or <strong>Q2 (2a+2b)</strong> is counted + <strong>Q3 (3a+3b) Compulsory</strong>.
                </div>

                <!-- Q1 -->
                <div class="p-2.5 rounded border mb-2" id="wsIaQ1Box">
                  <div class="d-flex justify-content-between align-items-center mb-1.5">
                    <span class="fw-bold small">Question 1 (Choice)</span>
                    <span class="badge bg-secondary-subtle text-secondary border" id="wsIaQ1Badge">Q1 = 0</span>
                  </div>
                  <div class="row g-2">
                    <div class="col-6">
                      <label class="form-label small mb-0 text-muted">1a Marks</label>
                      <input type="number" step="0.5" min="0" max="10" class="form-control form-control-sm ws-ia-q-inp" id="wsIa_q1a" placeholder="0">
                    </div>
                    <div class="col-6">
                      <label class="form-label small mb-0 text-muted">1b Marks</label>
                      <input type="number" step="0.5" min="0" max="10" class="form-control form-control-sm ws-ia-q-inp" id="wsIa_q1b" placeholder="0">
                    </div>
                  </div>
                </div>

                <!-- Q2 -->
                <div class="p-2.5 rounded border mb-2" id="wsIaQ2Box">
                  <div class="d-flex justify-content-between align-items-center mb-1.5">
                    <span class="fw-bold small">Question 2 (Choice)</span>
                    <span class="badge bg-secondary-subtle text-secondary border" id="wsIaQ2Badge">Q2 = 0</span>
                  </div>
                  <div class="row g-2">
                    <div class="col-6">
                      <label class="form-label small mb-0 text-muted">2a Marks</label>
                      <input type="number" step="0.5" min="0" max="10" class="form-control form-control-sm ws-ia-q-inp" id="wsIa_q2a" placeholder="0">
                    </div>
                    <div class="col-6">
                      <label class="form-label small mb-0 text-muted">2b Marks</label>
                      <input type="number" step="0.5" min="0" max="10" class="form-control form-control-sm ws-ia-q-inp" id="wsIa_q2b" placeholder="0">
                    </div>
                  </div>
                </div>

                <!-- Q3 Compulsory -->
                <div class="p-2.5 rounded border border-primary-subtle bg-primary-subtle bg-opacity-10 mb-2">
                  <div class="d-flex justify-content-between align-items-center mb-1.5">
                    <span class="fw-bold small text-primary">Question 3 <span class="badge bg-primary ms-1">Compulsory</span></span>
                    <span class="badge bg-primary-subtle text-primary border" id="wsIaQ3Badge">Q3 = 0</span>
                  </div>
                  <div class="row g-2">
                    <div class="col-6">
                      <label class="form-label small mb-0 text-muted">3a Marks</label>
                      <input type="number" step="0.5" min="0" max="10" class="form-control form-control-sm ws-ia-q-inp" id="wsIa_q3a" placeholder="0">
                    </div>
                    <div class="col-6">
                      <label class="form-label small mb-0 text-muted">3b Marks</label>
                      <input type="number" step="0.5" min="0" max="10" class="form-control form-control-sm ws-ia-q-inp" id="wsIa_q3b" placeholder="0">
                    </div>
                  </div>
                </div>

                <div class="small text-center text-muted font-monospace mt-2" id="wsIaFormulaText">
                  max(0, 0) + 0 = 0 / 20
                </div>
              </div>
            </div>
            <div class="modal-footer bg-light py-2">
              <button type="button" class="btn btn-sm btn-secondary" data-bs-dismiss="modal">Cancel</button>
              <button type="button" class="btn btn-sm btn-primary fw-semibold" id="wsIaBtnApply">
                <i class="bi bi-check-lg me-1"></i>Apply
              </button>
              <button type="button" class="btn btn-sm btn-success fw-semibold" id="wsIaBtnApplyNext" style="display:none;">
                Apply &amp; Next <i class="bi bi-arrow-right ms-1"></i>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', html);

    document.getElementById('wsIaAbsentSwitch').addEventListener('change', recalcLive);
    document.querySelectorAll('.ws-ia-q-inp').forEach(inp => inp.addEventListener('input', recalcLive));
    document.getElementById('wsIaBtnApply').addEventListener('click', () => commit(false));
    document.getElementById('wsIaBtnApplyNext').addEventListener('click', () => commit(true));
  }

  function numVal(id) {
    const v = parseFloat(document.getElementById(id)?.value);
    return isNaN(v) || v < 0 ? 0 : v;
  }

  function computeState() {
    const absent = document.getElementById('wsIaAbsentSwitch').checked;
    if (absent) {
      return { absent: true, q1a: 0, q1b: 0, q2a: 0, q2b: 0, q3a: 0, q3b: 0, q1: 0, q2: 0, q3: 0, best_1_2: 0, total: 0 };
    }
    const q1a = numVal('wsIa_q1a');
    const q1b = numVal('wsIa_q1b');
    const q2a = numVal('wsIa_q2a');
    const q2b = numVal('wsIa_q2b');
    const q3a = numVal('wsIa_q3a');
    const q3b = numVal('wsIa_q3b');
    const q1 = Math.round((q1a + q1b) * 100) / 100;
    const q2 = Math.round((q2a + q2b) * 100) / 100;
    const q3 = Math.round((q3a + q3b) * 100) / 100;
    const best_1_2 = Math.max(q1, q2);
    const total = Math.min(20, Math.round((best_1_2 + q3) * 100) / 100);
    return { absent: false, q1a, q1b, q2a, q2b, q3a, q3b, q1, q2, q3, best_1_2, total };
  }

  function recalcLive() {
    const st = computeState();
    const wrap = document.getElementById('wsIaQuestionsWrap');
    const totalEl = document.getElementById('wsIaLiveTotal');
    if (st.absent) {
      wrap.style.opacity = '0.45';
      document.querySelectorAll('.ws-ia-q-inp').forEach(i => { i.disabled = true; });
      totalEl.className = 'badge bg-danger fs-6 font-monospace';
      totalEl.textContent = 'AB (Absent)';
      return;
    }
    wrap.style.opacity = '1';
    document.querySelectorAll('.ws-ia-q-inp').forEach(i => { i.disabled = false; });
    totalEl.className = 'badge bg-primary fs-6 font-monospace';
    totalEl.textContent = `${st.total} / 20`;

    const q1Wins = st.q1 >= st.q2;
    const q1Badge = document.getElementById('wsIaQ1Badge');
    const q2Badge = document.getElementById('wsIaQ2Badge');
    q1Badge.textContent = q1Wins ? `Q1 = ${st.q1} (Higher ✓)` : `Q1 = ${st.q1}`;
    q1Badge.className = q1Wins ? 'badge bg-success-subtle text-success border border-success-subtle' : 'badge bg-secondary-subtle text-secondary border';
    q2Badge.textContent = !q1Wins ? `Q2 = ${st.q2} (Higher ✓)` : `Q2 = ${st.q2}`;
    q2Badge.className = !q1Wins ? 'badge bg-success-subtle text-success border border-success-subtle' : 'badge bg-secondary-subtle text-secondary border';
    document.getElementById('wsIaQ1Box').style.borderColor = q1Wins ? '#198754' : '';
    document.getElementById('wsIaQ2Box').style.borderColor = !q1Wins ? '#198754' : '';
    document.getElementById('wsIaQ3Badge').textContent = `Q3 = ${st.q3}`;
    document.getElementById('wsIaFormulaText').textContent = `max(Q1=${st.q1}, Q2=${st.q2}) + Q3(${st.q3}) = ${st.total} / 20`;
  }

  function commit(goNext) {
    if (!currentCtx) return;
    const detail = computeState();
    const { onApply, onNext } = currentCtx;
    if (typeof onApply === 'function') onApply(detail);
    if (goNext && typeof onNext === 'function') {
      onNext();
    } else if (modalInstance) {
      modalInstance.hide();
    }
  }

  function populate(ctx) {
    currentCtx = ctx;
    const { student, iaKey, onNext } = ctx;
    const label = iaKey.toUpperCase();
    document.getElementById('wsIaModalTitle').textContent = `${label} — Question-Wise Marks Entry`;
    document.getElementById('wsIaModalSubtitle').textContent = `${student.usn} · ${student.student_name || student.name || ''}`;
    document.getElementById('wsIaBtnApplyNext').style.display = typeof onNext === 'function' ? 'inline-block' : 'none';

    const existing = (student.ia_details && student.ia_details[iaKey]) || {};
    document.getElementById('wsIaAbsentSwitch').checked = !!existing.absent;
    ['q1a', 'q1b', 'q2a', 'q2b', 'q3a', 'q3b'].forEach(k => {
      document.getElementById(`wsIa_${k}`).value = existing[k] !== undefined && existing[k] !== null && existing[k] !== 0 ? existing[k] : '';
    });
    recalcLive();
  }

  window.WorkSphereIaModal = {
    open(ctx) {
      ensureModalDom();
      populate(ctx);
      const el = document.getElementById('wsIaQuestionModal');
      modalInstance = bootstrap.Modal.getOrCreateInstance(el);
      modalInstance.show();
    },
    switchStudent(ctx) {
      populate(ctx);
    }
  };
})();
