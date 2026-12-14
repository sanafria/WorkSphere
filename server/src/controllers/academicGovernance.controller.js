/**
 * Academic Governance Controller
 * Exposes API endpoints for BoS, BoE, and PBSA
 */

const AcademicGovernanceService = require('../services/academicGovernance.service');

// ----------------------------------------------------------------------------
// BoS Handlers
// ----------------------------------------------------------------------------
exports.getBosMeetings = async (req, res) => {
  try {
    const meetings = await AcademicGovernanceService.getBosMeetings();
    res.status(200).json({ success: true, count: meetings.length, data: meetings });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to retrieve BoS meetings.', error: error.message });
  }
};

exports.getBosMeetingById = async (req, res) => {
  try {
    const meeting = await AcademicGovernanceService.getBosMeetingById(req.params.id);
    if (!meeting) return res.status(404).json({ success: false, message: 'BoS meeting not found.' });
    res.status(200).json({ success: true, data: meeting });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to retrieve BoS meeting.', error: error.message });
  }
};

exports.createBosMeeting = async (req, res) => {
  try {
    const created = await AcademicGovernanceService.createBosMeeting(req.body);
    res.status(201).json({ success: true, message: 'BoS meeting scheduled successfully.', data: created });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to create BoS meeting.', error: error.message });
  }
};

exports.updateBosMeeting = async (req, res) => {
  try {
    const updated = await AcademicGovernanceService.updateBosMeeting(req.params.id, req.body);
    if (!updated) return res.status(404).json({ success: false, message: 'BoS meeting not found.' });
    res.status(200).json({ success: true, message: 'BoS meeting updated successfully.', data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update BoS meeting.', error: error.message });
  }
};

// ----------------------------------------------------------------------------
// BoE Handlers
// ----------------------------------------------------------------------------
exports.getBoePanels = async (req, res) => {
  try {
    const panels = await AcademicGovernanceService.getBoePanels();
    res.status(200).json({ success: true, data: panels });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to retrieve BoE panels.', error: error.message });
  }
};

exports.getBoeScrutinies = async (req, res) => {
  try {
    const scrutinies = await AcademicGovernanceService.getBoeScrutinies();
    res.status(200).json({ success: true, count: scrutinies.length, data: scrutinies });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to retrieve BoE scrutinies.', error: error.message });
  }
};

exports.createBoeScrutiny = async (req, res) => {
  try {
    const created = await AcademicGovernanceService.createBoeScrutiny(req.body);
    res.status(201).json({ success: true, message: 'BoE QP Scrutiny registered.', data: created });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to create BoE scrutiny.', error: error.message });
  }
};

exports.updateBoeScrutiny = async (req, res) => {
  try {
    const updated = await AcademicGovernanceService.updateBoeScrutiny(req.params.id, req.body);
    if (!updated) return res.status(404).json({ success: false, message: 'BoE scrutiny record not found.' });
    res.status(200).json({ success: true, message: 'BoE scrutiny updated.', data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update BoE scrutiny.', error: error.message });
  }
};

// ----------------------------------------------------------------------------
// PBSA Handlers
// ----------------------------------------------------------------------------
exports.getPbsaAppraisals = async (req, res) => {
  try {
    const facultyId = req.query.faculty_id || null;
    const appraisals = await AcademicGovernanceService.getPbsaAppraisals(facultyId);
    res.status(200).json({ success: true, count: appraisals.length, data: appraisals });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to retrieve appraisals.', error: error.message });
  }
};

exports.getPbsaById = async (req, res) => {
  try {
    const appraisal = await AcademicGovernanceService.getPbsaById(req.params.id);
    if (!appraisal) return res.status(404).json({ success: false, message: 'Appraisal not found.' });
    res.status(200).json({ success: true, data: appraisal });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to retrieve appraisal.', error: error.message });
  }
};

exports.createPbsa = async (req, res) => {
  try {
    const created = await AcademicGovernanceService.createPbsa(req.body);
    res.status(201).json({ success: true, message: 'PBSA self-appraisal submitted successfully.', data: created });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to submit appraisal.', error: error.message });
  }
};

exports.reviewPbsaByHod = async (req, res) => {
  try {
    const reviewed = await AcademicGovernanceService.reviewPbsaByHod(req.params.id, req.body);
    if (!reviewed) return res.status(404).json({ success: false, message: 'Appraisal not found.' });
    res.status(200).json({ success: true, message: 'PBSA appraisal reviewed and scored.', data: reviewed });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to review appraisal.', error: error.message });
  }
};

// ----------------------------------------------------------------------------
// PBSA Research Papers & Publications Sub-feature
// ----------------------------------------------------------------------------
exports.addResearchPaper = async (req, res) => {
  try {
    const appraisalId = req.params.id;
    let docUrl = req.body.document_url || '';
    let pdfName = req.body.pdf_name || '';

    if (req.file) {
      docUrl = `/uploads/pbsa/${req.file.filename}`;
      pdfName = req.file.originalname;
    }

    const paperPayload = {
      title: req.body.title,
      authors: req.body.authors,
      journal_conference_name: req.body.journal_conference_name,
      indexing: req.body.indexing,
      year: req.body.year,
      points_claimed: req.body.points_claimed,
      issn_isbn: req.body.issn_isbn,
      doi_url: req.body.doi_url,
      document_url: docUrl,
      pdf_name: pdfName
    };

    const paper = await AcademicGovernanceService.addResearchPaper(appraisalId, paperPayload);
    if (!paper) return res.status(404).json({ success: false, message: 'Appraisal record not found.' });
    res.status(201).json({ success: true, message: 'Research paper and PDF added to PBSA profile successfully.', data: paper });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to add research paper.', error: error.message });
  }
};

exports.deleteResearchPaper = async (req, res) => {
  try {
    const { id, paperId } = req.params;
    const deleted = await AcademicGovernanceService.deleteResearchPaper(id, paperId);
    if (!deleted) return res.status(404).json({ success: false, message: 'Research paper not found.' });
    res.status(200).json({ success: true, message: 'Research paper removed from PBSA profile.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete research paper.', error: error.message });
  }
};

// ----------------------------------------------------------------------------
// PBSA Supporting Documents & Certifications Sub-feature
// ----------------------------------------------------------------------------
exports.addSupportingDocument = async (req, res) => {
  try {
    const appraisalId = req.params.id;
    let fileUrl = req.body.file_url || '';
    let fileName = req.body.file_name || 'document.pdf';
    let fileSize = null;

    if (req.file) {
      fileUrl = `/uploads/pbsa/${req.file.filename}`;
      fileName = req.file.originalname;
      fileSize = req.file.size;
    }

    const docPayload = {
      category: req.body.category || 'General Academic Proof',
      title: req.body.title || fileName,
      description: req.body.description || '',
      file_url: fileUrl,
      file_name: fileName,
      file_size: fileSize
    };

    const doc = await AcademicGovernanceService.addSupportingDocument(appraisalId, docPayload);
    if (!doc) return res.status(404).json({ success: false, message: 'Appraisal record not found.' });
    res.status(201).json({ success: true, message: 'Supporting document uploaded to PBSA profile.', data: doc });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to upload document.', error: error.message });
  }
};

exports.deleteSupportingDocument = async (req, res) => {
  try {
    const { id, docId } = req.params;
    const deleted = await AcademicGovernanceService.deleteSupportingDocument(id, docId);
    if (!deleted) return res.status(404).json({ success: false, message: 'Document not found.' });
    res.status(200).json({ success: true, message: 'Document removed from PBSA profile.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete document.', error: error.message });
  }
};

exports.getPbsaEvidence = async (req, res) => {
  try {
    const { facultyId } = req.params;
    const { academic_year } = req.query;
    const evidence = await AcademicGovernanceService.getPbsaAutoEvidence(facultyId, academic_year || 'ALL');
    res.status(200).json({ success: true, data: evidence });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to aggregate PBSA teaching & timeline evidence.', error: error.message });
  }
};
