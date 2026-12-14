/**
 * Faculty LinkedIn-Style Timeline Controller
 * Handles Bio, Grouped Career Experience, Education, Skills, and Peer Endorsements
 */

const facultyTimelineService = require('../services/facultyTimeline.service');
const timetableService = require('../services/timetable.service');
const scholarSyncService = require('../services/scholarSync.service');

async function resolveMyFacultyId(user) {
  const role = String(user?.role || '').toLowerCase();
  const rawId = user ? (user.faculty_id || user.identifier || user.email || user.user_id) : null;
  if (!rawId) return role === 'hod' ? 'ISDT15' : null;
  const resolved = await timetableService.resolveFacultyId(rawId);
  return scholarSyncService.resolveCanonicalFacultyId(resolved || rawId);
}

async function assertCanEditFaculty(req, targetFacultyId) {
  const role = String(req.user?.role || '').toLowerCase();
  if (role === 'hod' || role === 'admin') return true;
  if (role !== 'faculty') return false;
  const myId = await resolveMyFacultyId(req.user);
  if (!myId || !targetFacultyId) return false;
  const myCan = scholarSyncService.resolveCanonicalFacultyId(myId);
  const targetCan = scholarSyncService.resolveCanonicalFacultyId(targetFacultyId);
  return myCan === targetCan;
}

const getMyTimeline = async (req, res, next) => {
  try {
    const myId = await resolveMyFacultyId(req.user);
    if (!myId) return res.status(400).json({ success: false, message: 'Unable to resolve faculty identifier' });
    const viewer = req.user?.identifier || req.user?.user_id || req.user?.email;
    const timeline = await facultyTimelineService.getFacultyTimeline(myId, {}, viewer);
    return res.status(200).json({ success: true, data: timeline });
  } catch (err) {
    next(err);
  }
};

const getTimelineById = async (req, res, next) => {
  try {
    const { facultyId } = req.params;
    const viewer = req.user?.identifier || req.user?.user_id || req.user?.email;
    const timeline = await facultyTimelineService.getFacultyTimeline(facultyId, {}, viewer);
    return res.status(200).json({ success: true, data: timeline });
  } catch (err) {
    next(err);
  }
};

const updateBio = async (req, res, next) => {
  try {
    const targetId = req.params.facultyId || (await resolveMyFacultyId(req.user));
    if (!(await assertCanEditFaculty(req, targetId))) {
      return res.status(403).json({ success: false, message: 'You can only edit your own profile.' });
    }
    const timeline = await facultyTimelineService.updateFacultyBio(targetId, req.body);
    return res.status(200).json({ success: true, message: 'Profile bio updated.', data: timeline });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
};

const addExperience = async (req, res, next) => {
  try {
    const targetId = req.params.facultyId || (await resolveMyFacultyId(req.user));
    if (!(await assertCanEditFaculty(req, targetId))) {
      return res.status(403).json({ success: false, message: 'Not authorized to edit this timeline.' });
    }
    const timeline = await facultyTimelineService.addExperience(targetId, req.body);
    return res.status(201).json({ success: true, message: 'Experience added and designation synced.', data: timeline });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
};

const updateExperience = async (req, res, next) => {
  try {
    const targetId = req.params.facultyId || (await resolveMyFacultyId(req.user));
    if (!(await assertCanEditFaculty(req, targetId))) {
      return res.status(403).json({ success: false, message: 'Not authorized to edit this timeline.' });
    }
    const timeline = await facultyTimelineService.updateExperience(targetId, req.params.expId, req.body);
    return res.status(200).json({ success: true, message: 'Experience updated and total experience synced.', data: timeline });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
};

const deleteExperience = async (req, res, next) => {
  try {
    const targetId = req.params.facultyId || (await resolveMyFacultyId(req.user));
    if (!(await assertCanEditFaculty(req, targetId))) {
      return res.status(403).json({ success: false, message: 'Not authorized to edit this timeline.' });
    }
    const timeline = await facultyTimelineService.deleteExperience(targetId, req.params.expId);
    return res.status(200).json({ success: true, message: 'Experience entry removed.', data: timeline });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
};

const addEducation = async (req, res, next) => {
  try {
    const targetId = req.params.facultyId || (await resolveMyFacultyId(req.user));
    if (!(await assertCanEditFaculty(req, targetId))) {
      return res.status(403).json({ success: false, message: 'Not authorized to edit education.' });
    }
    const timeline = await facultyTimelineService.addEducation(targetId, req.body);
    return res.status(201).json({ success: true, message: 'Education added.', data: timeline });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
};

const updateEducation = async (req, res, next) => {
  try {
    const targetId = req.params.facultyId || (await resolveMyFacultyId(req.user));
    if (!(await assertCanEditFaculty(req, targetId))) {
      return res.status(403).json({ success: false, message: 'Not authorized to edit education.' });
    }
    const timeline = await facultyTimelineService.updateEducation(targetId, req.params.eduId, req.body);
    return res.status(200).json({ success: true, message: 'Education updated.', data: timeline });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
};

const deleteEducation = async (req, res, next) => {
  try {
    const targetId = req.params.facultyId || (await resolveMyFacultyId(req.user));
    if (!(await assertCanEditFaculty(req, targetId))) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete education.' });
    }
    const timeline = await facultyTimelineService.deleteEducation(targetId, req.params.eduId);
    return res.status(200).json({ success: true, message: 'Education entry removed.', data: timeline });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
};

const addSkill = async (req, res, next) => {
  try {
    const targetId = req.params.facultyId || (await resolveMyFacultyId(req.user));
    if (!(await assertCanEditFaculty(req, targetId))) {
      return res.status(403).json({ success: false, message: 'Not authorized to edit skills.' });
    }
    const timeline = await facultyTimelineService.addSkill(targetId, req.body.skill_name || req.body.name);
    return res.status(201).json({ success: true, message: 'Skill added.', data: timeline });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
};

const deleteSkill = async (req, res, next) => {
  try {
    const targetId = req.params.facultyId || (await resolveMyFacultyId(req.user));
    if (!(await assertCanEditFaculty(req, targetId))) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete skill.' });
    }
    const timeline = await facultyTimelineService.deleteSkill(targetId, req.params.skillId);
    return res.status(200).json({ success: true, message: 'Skill removed.', data: timeline });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
};

const endorseSkill = async (req, res, next) => {
  try {
    const viewer = req.user?.identifier || req.user?.user_id || req.user?.email || 'user';
    const timeline = await facultyTimelineService.toggleSkillEndorsement(
      req.params.facultyId,
      req.params.skillId,
      viewer
    );
    return res.status(200).json({ success: true, message: 'Endorsement updated.', data: timeline });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
};

// ==============================================================================
// GOOGLE SCHOLAR METRICS, BOOKMARKLET SYNC & PUBLICATIONS CRUD
// ==============================================================================
const getMyPublications = async (req, res) => {
  try {
    const myId = await resolveMyFacultyId(req.user);
    if (!myId) return res.status(400).json({ success: false, message: 'Unable to resolve faculty identifier' });
    const data = await scholarSyncService.getFacultyPublications(myId, { name: req.user?.name });
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

const getPublicationsById = async (req, res) => {
  try {
    const data = await scholarSyncService.getFacultyPublications(req.params.facultyId);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

const syncPublications = async (req, res) => {
  try {
    const targetId = req.params.facultyId || (await resolveMyFacultyId(req.user));
    if (!(await assertCanEditFaculty(req, targetId))) {
      return res.status(403).json({ success: false, message: 'Not authorized to sync publications for this faculty.' });
    }
    const result = await scholarSyncService.syncFacultyPublications(targetId, {
      ...(req.body || {}),
      faculty_name: req.body?.faculty_name || req.user?.name
    });
    return res.status(200).json({
      success: true,
      message: result.sync_report?.message || 'Publications synchronized.',
      sync_report: result.sync_report,
      data: result.data
    });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
};

const syncBookmarkletPayload = async (req, res) => {
  try {
    const targetId = req.params.facultyId || (await resolveMyFacultyId(req.user));
    if (!(await assertCanEditFaculty(req, targetId))) {
      return res.status(403).json({ success: false, message: 'Not authorized to sync publications for this faculty.' });
    }
    const result = await scholarSyncService.syncFacultyPublications(targetId, {
      bookmarkletPayload: req.body || {}
    });
    return res.status(200).json({
      success: true,
      message: result.sync_report?.message || 'Bookmarklet sync succeeded.',
      sync_report: result.sync_report,
      data: result.data
    });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
};

const importPublications = async (req, res) => {
  try {
    const targetId = req.params.facultyId || (await resolveMyFacultyId(req.user));
    if (!(await assertCanEditFaculty(req, targetId))) {
      return res.status(403).json({ success: false, message: 'Not authorized to import publications.' });
    }
    const result = await scholarSyncService.importPublicationsFromText(targetId, req.body || {});
    return res.status(200).json({
      success: true,
      message: `Imported ${result.imported_count} publication(s).`,
      imported_count: result.imported_count,
      data: result.data
    });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
};

const addPublication = async (req, res) => {
  try {
    const targetId = req.params.facultyId || (await resolveMyFacultyId(req.user));
    if (!(await assertCanEditFaculty(req, targetId))) {
      return res.status(403).json({ success: false, message: 'Not authorized to add publication.' });
    }
    const data = await scholarSyncService.addManualPublication(targetId, req.body || {});
    return res.status(201).json({ success: true, message: 'Publication added and synced to PBSA.', data });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
};

const updatePublication = async (req, res) => {
  try {
    const targetId = req.params.facultyId || (await resolveMyFacultyId(req.user));
    if (!(await assertCanEditFaculty(req, targetId))) {
      return res.status(403).json({ success: false, message: 'Not authorized to update publication.' });
    }
    const data = await scholarSyncService.updatePublication(targetId, req.params.pubId, req.body || {});
    return res.status(200).json({ success: true, message: 'Publication updated.', data });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
};

const deletePublication = async (req, res) => {
  try {
    const targetId = req.params.facultyId || (await resolveMyFacultyId(req.user));
    if (!(await assertCanEditFaculty(req, targetId))) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete publication.' });
    }
    const data = await scholarSyncService.deletePublication(targetId, req.params.pubId);
    return res.status(200).json({ success: true, message: 'Publication removed.', data });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
};

module.exports = {
  getMyTimeline,
  getTimelineById,
  updateBio,
  addExperience,
  updateExperience,
  deleteExperience,
  addEducation,
  updateEducation,
  deleteEducation,
  addSkill,
  deleteSkill,
  endorseSkill,
  getMyPublications,
  getPublicationsById,
  syncPublications,
  syncBookmarkletPayload,
  importPublications,
  addPublication,
  updatePublication,
  deletePublication
};
