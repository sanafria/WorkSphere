/**
 * WorkSphere — Official ISE Departmental Responsibilities & Committees Registry
 * Used across Faculty, HOD, and Admin Departmental Responsibilities views.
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
      scope: 'Ex-officio Chairman of Board of Examinations (BoE), Board of Studies (BoS), Department Under Graduate Committee (DUGC), IQAC, and all ISE academic & administrative committees.'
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
      scope: 'Plans and publishes Internal Assessment (IA-1, IA-2, IA-3) examination timetables, room seating allotments, and faculty invigilation schedules for all ISE semesters.'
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
      scope: 'Tracks, verifies, and compiles student achievements across hackathons, technical competitions, paper publications, certifications, and national/state-level awards.'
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
      scope: 'Co-coordinates Student Achievement records along with Departmental Placement statistics and Mentor–Mentee cohort allocation across all semesters.'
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
      scope: 'Coordinates DUGC meetings, undergraduate academic regulations, course registration reviews, attendance/CIE review petitions, and academic progression monitoring.'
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
      scope: 'Coordinates Board of Examinations (BoE) question paper scrutiny and moderation panels, and leads Internal Quality Assurance Cell (IQAC) audits, NAAC/NBA documentation, and quality benchmarks.'
    }
  ];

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

  function renderResponsibilityCardsHtml(list, highlightUser) {
    const mine = new Set(getResponsibilitiesForUser(highlightUser).map(r => r.id));
    return list.map(r => {
      const isMine = mine.has(r.id);
      return `
        <div class="col-md-6 col-xl-4">
          <div class="ws-card p-3 h-100" style="border-left: 4px solid ${r.badgeColor}; ${isMine ? 'box-shadow: 0 0 0 2px ' + r.badgeColor + '33; background: #FFFCF7;' : ''}">
            <div class="d-flex align-items-start justify-content-between gap-2 mb-2">
              <div class="d-flex align-items-center gap-2">
                <div style="width: 36px; height: 36px; border-radius: 10px; background: ${r.badgeBg}; color: ${r.badgeColor}; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                  <i class="bi ${r.icon} fs-5"></i>
                </div>
                <div>
                  <div class="fw-bold text-dark" style="font-size: 0.92rem; line-height: 1.25;">${r.roleTitle}</div>
                  <div class="text-muted" style="font-size: 0.74rem;">${r.committee}</div>
                </div>
              </div>
              ${isMine ? `<span class="badge rounded-pill" style="background:${r.badgeColor}; color:#fff; font-size:0.65rem;">Your Role</span>` : ''}
            </div>
            <div class="d-flex align-items-center gap-2 mb-2 py-1 px-2 rounded" style="background: #F8FAFC; border: 1px solid #E2E8F0;">
              <i class="bi bi-person-badge-fill" style="color: ${r.badgeColor};"></i>
              <div style="min-width: 0;">
                <div class="fw-semibold text-dark" style="font-size: 0.82rem;">${r.facultyName}</div>
                <div class="text-muted" style="font-size: 0.7rem;">${r.designation}</div>
              </div>
            </div>
            <p class="text-muted mb-0" style="font-size: 0.78rem; line-height: 1.45;">${r.scope}</p>
          </div>
        </div>
      `;
    }).join('');
  }

  global.WorkSphereResponsibilities = {
    LIST: DEPARTMENTAL_RESPONSIBILITIES,
    getForUser: getResponsibilitiesForUser,
    renderCardsHtml: renderResponsibilityCardsHtml
  };
})(window);
