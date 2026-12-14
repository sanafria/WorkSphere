/**
 * Faculty Workload Service (HOD Module)
 * Computes teaching workloads, contact hours, and compliance against official institutional norms.
 * Strictly read-only on subject_allocations and timetable_entries.
 */

const db = require('../config/db');
const adminConfigService = require('./adminConfig.service');
const { normalizeAcademicYear } = require('../utils/academicYear');

const DESIGNATION_NORMS = [
  { key: 'Principal', label: 'Principal', norm_hours: 6, relaxation_hours: 0, min_hours: 6 },
  { key: 'Deans and COE', label: 'Deans and COE', norm_hours: 14, relaxation_hours: 2, min_hours: 12 },
  { key: 'Professor/ Associate Professor & HoD', label: 'Professor/ Associate Professor & HoD', norm_hours: 14, relaxation_hours: 2, min_hours: 12 },
  { key: 'Asst. Professor & HoD or Director', label: 'Asst. Professor & HoD or Director', norm_hours: 16, relaxation_hours: 2, min_hours: 14 },
  { key: 'Professor', label: 'Professor', norm_hours: 14, relaxation_hours: 0, min_hours: 14 },
  { key: 'Associate Professor', label: 'Associate Professor', norm_hours: 14, relaxation_hours: 0, min_hours: 14 },
  { key: 'Assistant Professor', label: 'Assistant Professor (any other equivalent)', norm_hours: 16, relaxation_hours: 0, min_hours: 16 }
];

const ADDITIONAL_ROLE_RELAXATIONS = [
  { id: 'chairman_uga_fap', label: 'Chairman UGA & FAP', relaxation: 3 },
  { id: 'nba_naac_coord', label: 'NBA & NAAC coordinator / Deputy coordinator (college level)', relaxation: 1 },
  { id: 'iqac_coord', label: 'Coordinator IQAC (College level)', relaxation: 1 },
  { id: 'mis_officer', label: 'MIS officer', relaxation: 2 },
  { id: 'chief_warden', label: 'Chief Warden', relaxation: 2 },
  { id: 'deputy_deans', label: 'Deputy Deans', relaxation: 1 },
  { id: 'deputy_coe_mis', label: 'Deputy CoE and Deputy MIS officer', relaxation: 2 },
  { id: 'training_placement', label: 'Training and Placement', relaxation: 3 },
  { id: 'chief_coord_ccf', label: 'Chief Coordinator CCF', relaxation: 2 },
  { id: 'alumni_block_incharge', label: 'In charge Alumni Block', relaxation: 2 },
  { id: 'incubation_itbt', label: 'Coordinator Incubation centre (ITBT)', relaxation: 1 },
  { id: 'pg_coord_college', label: 'PG Coordinator College level', relaxation: 1 },
  { id: 'research_pi_copi', label: 'Principal Investigator / Co PI of Research project with grant = or > 5 lakhs', relaxation: 2 },
  { id: 'community_service', label: 'Community service incharge', relaxation: 1 },
  { id: 'nss_incharge', label: 'Incharge NSS activities', relaxation: 1 },
  { id: 'iic_coord', label: 'Coordinator Institute Innovation Council', relaxation: 1 },
  { id: 'website_management', label: 'Coordinator, College Website Management', relaxation: 2 },
  { id: 'pro', label: 'Public Relation Officer', relaxation: 2 },
  { id: 'transport_incharge', label: 'Transport Incharge', relaxation: 2 }
];

function resolveDesignationNorm(rawDesignation) {
  const d = (rawDesignation || '').trim().toLowerCase();
  if (d === 'principal') return DESIGNATION_NORMS[0];
  if ((d.includes('dean') && !d.includes('deputy')) || d === 'coe' || d.includes('deans and coe')) return DESIGNATION_NORMS[1];
  if (d.includes('asst') && (d.includes('hod') || d.includes('director'))) return DESIGNATION_NORMS[3];
  if (d.includes('hod') || d.includes('head of department')) return DESIGNATION_NORMS[2];
  if (d === 'professor') return DESIGNATION_NORMS[4];
  if (d.includes('associate professor')) return DESIGNATION_NORMS[5];
  return DESIGNATION_NORMS[6];
}

function isLabCourse(courseType, subjectName) {
  if (courseType === 'Laboratory') return true;
  const n = (subjectName || '').toLowerCase();
  return n.includes('lab') || n.includes('minor project') || n.includes('major project');
}

function isProjectCourse(subjectName, subjectCode) {
  const n = (subjectName || '').toLowerCase();
  const c = (subjectCode || '').toUpperCase();
  return n.includes('minor project') || n.includes('major project') || c.includes('UISL505') || c.includes('UISL702');
}

function parseHoursFromSlot(startTime, endTime) {
  if (!startTime || !endTime) return 1;
  const [sh, sm] = String(startTime).split(':').map(Number);
  const [eh, em] = String(endTime).split(':').map(Number);
  if (Number.isNaN(sh) || Number.isNaN(sm) || Number.isNaN(eh) || Number.isNaN(em)) return 1;
  const diff = ((eh * 60 + em) - (sh * 60 + sm)) / 60;
  return diff > 0 ? Math.round(diff * 10) / 10 : 1;
}

function getNormsConfig() {
  return {
    designations: DESIGNATION_NORMS,
    additional_roles: ADDITIONAL_ROLE_RELAXATIONS
  };
}

async function getDepartmentWorkload(options = {}) {
  try {
    const termInfo = await adminConfigService.getActiveSemesterTermInfo();
    // Strictly respect active term: Odd = [1, 3, 5, 7], Even = [2, 4, 6, 8]
    const activeSemesters = termInfo.semesters || [1, 3, 5, 7];
    const activeAcademicYear = normalizeAcademicYear(options.academic_year) ||
      normalizeAcademicYear(adminConfigService.getActiveConfigSync().academic_year) ||
      '2026-2027';

    // 1. Fetch faculty base details + subject_allocations (filtered to active term & academic year) + mentee counts
    const facQuery = `
      SELECT 
        f.faculty_id,
        f.name,
        COALESCE(f.designation, 'Assistant Professor') AS designation,
        COALESCE(f.additional_roles, '[]'::jsonb) AS additional_roles,
        COALESCE(COUNT(DISTINCT st.usn), 0)::int AS mentees_count,
        json_agg(
          DISTINCT jsonb_build_object(
            'allocation_id', sa.allocation_id,
            'code', s.code,
            'name', s.name,
            'semester', sa.semester,
            'section', sa.section,
            'academic_year', COALESCE(sa.academic_year, '2026-2027'),
            'credits', COALESCE(s.credits, 4),
            'weekly_hours', COALESCE(s.hours_per_week, s.credits, 4),
            'course_type', COALESCE(s.course_type, 'Core'),
            'sa_role', CASE WHEN sa.faculty_id = f.faculty_id THEN 'Primary' ELSE 'Assistant' END
          )
        ) FILTER (WHERE sa.allocation_id IS NOT NULL) AS subjects
      FROM faculty f
      LEFT JOIN subject_allocations sa ON (f.faculty_id = sa.faculty_id OR f.faculty_id = sa.assistant_faculty_id)
        AND sa.semester = ANY($1::int[])
        AND COALESCE(sa.academic_year, $2) = $2
      LEFT JOIN subjects s ON sa.subject_id = s.subject_id
      LEFT JOIN students st ON f.faculty_id = st.mentor_id
      GROUP BY f.faculty_id, f.name, f.designation, f.additional_roles
      ORDER BY f.name ASC
    `;
    const facRes = await db.query(facQuery, [activeSemesters, activeAcademicYear]);

    // 2. Fetch actual scheduled timetable hours & courses per faculty for active term & academic year (read-only)
    const ttQuery = `
      SELECT 
        te.faculty_id,
        te.assistant_faculty_id,
        te.semester,
        COALESCE(te.section, 'A') AS section,
        te.start_time,
        te.end_time,
        s.code AS subject_code,
        s.name AS subject_name,
        COALESCE(s.course_type, 'Core') AS course_type
      FROM timetable_entries te
      JOIN subjects s ON te.subject_id = s.subject_id
      WHERE te.semester = ANY($1::int[])
        AND COALESCE(te.academic_year, $2) = $2
    `;
    const ttRes = await db.query(ttQuery, [activeSemesters, activeAcademicYear]);

    const ttFacultyMap = {};
    // Track total weekly scheduled hours per lab course across all batches (e.g. 3 days x 2 hrs = 6 hrs)
    const labCourseTotalHours = {};
    for (const row of (ttRes.rows || [])) {
      const hrs = parseHoursFromSlot(row.start_time, row.end_time);
      const labFlag = isLabCourse(row.course_type, row.subject_name);
      const isProject = isProjectCourse(row.subject_name, row.subject_code);
      const courseKey = `${row.subject_code}-${row.semester}-${row.section}`;

      if (labFlag && !isProject) {
        labCourseTotalHours[courseKey] = (labCourseTotalHours[courseKey] || 0) + hrs;
      }

      const assignments = [];
      if (row.faculty_id) assignments.push({ fid: row.faculty_id, role: 'Primary' });
      // Only count assistant_faculty_id from timetable for Laboratory sessions (excluding Minor & Major Projects)
      if (row.assistant_faculty_id && row.assistant_faculty_id !== row.faculty_id && labFlag && !isProject) {
        assignments.push({ fid: row.assistant_faculty_id, role: 'Assistant' });
      }

      for (const { fid, role } of assignments) {
        if (!ttFacultyMap[fid]) {
          ttFacultyMap[fid] = { theory: 0, lab: 0, slots: 0, courses: {} };
        }
        if (labFlag) {
          ttFacultyMap[fid].lab += hrs;
        } else {
          ttFacultyMap[fid].theory += hrs;
        }
        ttFacultyMap[fid].slots += 1;

        if (!ttFacultyMap[fid].courses[courseKey]) {
          ttFacultyMap[fid].courses[courseKey] = {
            code: row.subject_code,
            name: row.subject_name,
            semester: row.semester,
            section: row.section,
            course_type: row.course_type,
            is_lab: labFlag,
            role,
            scheduled_hours: 0
          };
        }
        ttFacultyMap[fid].courses[courseKey].scheduled_hours += hrs;
        if (role === 'Primary') ttFacultyMap[fid].courses[courseKey].role = 'Primary';
      }
    }

    if (facRes && facRes.rows) {
      return facRes.rows.map(row => {
        const normInfo = resolveDesignationNorm(row.designation);
        const roleIds = Array.isArray(row.additional_roles) ? row.additional_roles : [];
        const assignedRoles = ADDITIONAL_ROLE_RELAXATIONS.filter(r => roleIds.includes(r.id));
        const roleRelaxation = assignedRoles.reduce((sum, r) => sum + r.relaxation, 0);

        const totalRelaxation = normInfo.relaxation_hours + roleRelaxation;
        const minRequiredHours = Math.max(0, normInfo.norm_hours - totalRelaxation);

        // Merge subjects from timetable_entries and subject_allocations accurately
        const ttEntry = ttFacultyMap[row.faculty_id];
        const mergedCourseMap = {};

        // First add timetable courses (exact scheduled hours + primary/assistant role)
        if (ttEntry && ttEntry.courses) {
          for (const [k, c] of Object.entries(ttEntry.courses)) {
            mergedCourseMap[k] = { ...c, scheduled_hours: Math.round(c.scheduled_hours * 10) / 10 };
          }
        }

        // Also include any subject_allocations not already in timetable (so new allocations update workload immediately)
        if (Array.isArray(row.subjects)) {
          for (const sub of row.subjects) {
            const isProj = isProjectCourse(sub.name, sub.code);
            // Do not consider Minor/Major Project workload for assistants
            if (sub.sa_role === 'Assistant' && isProj) continue;
            const k = `${sub.code}-${sub.semester}-${sub.section || 'A'}`;
            const labFlag = isLabCourse(sub.course_type, sub.name);
            let hrs = Number(sub.weekly_hours) || 4;
            if (labFlag && !isProj) {
              // Standard lab = 3 batches x 2 hrs/week = 6 contact hours (or exact scheduled timetable hours if > 0)
              const ttLabHrs = labCourseTotalHours[k] || 0;
              hrs = ttLabHrs > 0 ? ttLabHrs : (hrs <= 2 ? 6 : hrs);
            }
            if (!mergedCourseMap[k]) {
              mergedCourseMap[k] = {
                code: sub.code,
                name: sub.name,
                semester: sub.semester,
                section: sub.section || 'A',
                course_type: sub.course_type || 'Core',
                is_lab: labFlag,
                role: sub.sa_role === 'Assistant' ? 'Assistant' : 'Allocated',
                scheduled_hours: hrs
              };
            } else if (labFlag && !isProj && mergedCourseMap[k].scheduled_hours < hrs) {
              mergedCourseMap[k].scheduled_hours = hrs;
            }
          }
        }

        const mergedSubjects = Object.values(mergedCourseMap).sort((a, b) =>
          (Number(a.semester) - Number(b.semester)) || String(a.code).localeCompare(String(b.code))
        );

        let theoryHours = 0;
        let labHours = 0;

        for (const c of mergedSubjects) {
          const hrs = Number(c.scheduled_hours) || 0;
          if (c.is_lab) labHours += hrs;
          else theoryHours += hrs;
        }
        theoryHours = Math.round(theoryHours * 10) / 10;
        labHours = Math.round(labHours * 10) / 10;

        const totalContactHours = Math.round((theoryHours + labHours) * 10) / 10;
        const variance = Math.round((totalContactHours - minRequiredHours) * 10) / 10;

        let status = 'Optimal';
        if (totalContactHours < minRequiredHours) {
          status = 'Below Norm';
        } else if (totalContactHours > normInfo.norm_hours + 2) {
          status = 'Overloaded';
        }

        return {
          faculty_id: row.faculty_id,
          name: row.name,
          designation: row.designation,
          norm_cadre: normInfo.label,
          norm_hours: normInfo.norm_hours,
          designation_relaxation: normInfo.relaxation_hours,
          additional_roles: assignedRoles,
          additional_role_ids: assignedRoles.map(r => r.id),
          role_relaxation: roleRelaxation,
          total_relaxation: totalRelaxation,
          min_required_hours: minRequiredHours,
          total_subjects: mergedSubjects.length,
          weekly_hours: theoryHours,
          lab_hours: labHours,
          total_contact_hours: totalContactHours,
          variance,
          mentees_count: row.mentees_count,
          subjects: mergedSubjects,
          status
        };
      });
    }
  } catch (err) {
    console.warn('[Faculty Workload Service] DB query failed:', err.message);
  }

  return [];
}

async function updateFacultyWorkloadProfile(facultyId, { designation, additional_roles }) {
  const validRoleIds = new Set(ADDITIONAL_ROLE_RELAXATIONS.map(r => r.id));
  const cleanRoles = Array.isArray(additional_roles)
    ? additional_roles.filter(id => validRoleIds.has(id))
    : [];

  const updates = [];
  const params = [];

  if (designation !== undefined && String(designation).trim() !== '') {
    params.push(String(designation).trim());
    updates.push(`designation = $${params.length}`);
  }

  params.push(JSON.stringify(cleanRoles));
  updates.push(`additional_roles = $${params.length}::jsonb`);

  params.push(facultyId);
  const query = `
    UPDATE faculty
    SET ${updates.join(', ')}
    WHERE faculty_id = $${params.length}
    RETURNING faculty_id, name, designation, additional_roles
  `;

  const res = await db.query(query, params);
  if (!res.rows || res.rows.length === 0) {
    throw new Error('Faculty member not found');
  }
  return res.rows[0];
}

module.exports = {
  getDepartmentWorkload,
  updateFacultyWorkloadProfile,
  getNormsConfig
};
