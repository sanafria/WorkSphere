/**
 * Academic Governance Routes
 * Mounts endpoints for BoS, BoE, and PBSA
 */

const express = require('express');
const router = express.Router();
const controller = require('../controllers/academicGovernance.controller');
const auth = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Setup multer storage for PBSA document uploads
const pbsaUploadDir = path.join(__dirname, '../../uploads/pbsa');
if (!fs.existsSync(pbsaUploadDir)) {
  fs.mkdirSync(pbsaUploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, pbsaUploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `pbsa-doc-${unique}${ext}`);
  }
});
const upload = multer({ storage });

// Optional/Permissive auth wrapper so dashboards can read seamlessly
const optionalAuth = (req, res, next) => {
  auth(req, res, () => {
    next();
  });
};

// BoS Routes
router.get('/bos/meetings', optionalAuth, controller.getBosMeetings);
router.get('/bos/meetings/:id', optionalAuth, controller.getBosMeetingById);
router.post('/bos/meetings', auth, controller.createBosMeeting);
router.put('/bos/meetings/:id', auth, controller.updateBosMeeting);

// BoE Routes
router.get('/boe/panels', optionalAuth, controller.getBoePanels);
router.get('/boe/scrutinies', optionalAuth, controller.getBoeScrutinies);
router.post('/boe/scrutinies', auth, controller.createBoeScrutiny);
router.put('/boe/scrutinies/:id', auth, controller.updateBoeScrutiny);

// PBSA Routes
router.get('/pbsa/evidence/:facultyId', optionalAuth, controller.getPbsaEvidence);
router.get('/pbsa/appraisals', optionalAuth, controller.getPbsaAppraisals);
router.get('/pbsa/appraisals/:id', optionalAuth, controller.getPbsaById);
router.post('/pbsa/appraisals', auth, controller.createPbsa);
router.put('/pbsa/appraisals/:id/review', auth, controller.reviewPbsaByHod);

// PBSA Sub-features: Research Papers & Publications (with PDF upload support)
router.post('/pbsa/appraisals/:id/research-papers', optionalAuth, upload.single('paper_pdf'), controller.addResearchPaper);
router.delete('/pbsa/appraisals/:id/research-papers/:paperId', optionalAuth, controller.deleteResearchPaper);

// PBSA Sub-features: Supporting Documents & Verification Proofs
router.post('/pbsa/appraisals/:id/documents', optionalAuth, upload.single('document'), controller.addSupportingDocument);
router.delete('/pbsa/appraisals/:id/documents/:docId', optionalAuth, controller.deleteSupportingDocument);

module.exports = router;
