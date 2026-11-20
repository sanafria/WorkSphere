/**
 * Placement Statistics Routes
 * Base mount point: /api/placements
 */

const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const placementController = require('../controllers/placement.controller');

// Optional auth for reading (allows dashboards and students/faculty to view)
router.get('/', (req, res, next) => {
  // Try authenticating if token is present, else continue as guest/read-only
  auth(req, res, () => {
    next();
  });
}, placementController.getPlacementStats);

// Upload / Update statistics (Enforces auth & incharge check)
router.post('/', auth, placementController.savePlacementStats);
router.put('/', auth, placementController.savePlacementStats);

// Reset to official document data
router.post('/reset', auth, placementController.resetPlacementStats);

module.exports = router;
