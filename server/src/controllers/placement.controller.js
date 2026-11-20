/**
 * Placement Controller
 * Handles HTTP requests for Training and Placement statistics.
 */

const placementService = require('../services/placement.service');

/**
 * Check if the user is authorized to manage placement data
 * (Prof. Tanweer Ahmed, HOD, or Admin)
 */
function isPlacementAuthorized(user) {
  if (!user) return false;
  const role = (user.role || '').toLowerCase();
  if (role === 'hod' || role === 'admin') return true;

  const name = (user.name || '').toLowerCase();
  const email = (user.email || '').toLowerCase();
  const facId = (user.faculty_id || user.identifier || '').toUpperCase();

  return (
    name.includes('tanweer') ||
    name.includes('tanveer') ||
    email.includes('tanweer') ||
    email.includes('tanveer') ||
    facId === 'ISDT16' ||
    facId === 'FAC-ISE-003' ||
    user.user_id === 448
  );
}

/**
 * GET /api/placements
 * Retrieve current placement stats and highlights
 */
async function getPlacementStats(req, res) {
  try {
    const stats = await placementService.getPlacementStatistics();
    return res.status(200).json(stats);
  } catch (err) {
    console.error('[PlacementController.getPlacementStats]', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve placement statistics',
      error: err.message
    });
  }
}

/**
 * POST/PUT /api/placements
 * Save / Update placement statistics (Tanweer sir / HOD / Admin)
 */
async function savePlacementStats(req, res) {
  try {
    const user = req.user || {};
    if (!isPlacementAuthorized(user)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Placement statistics upload is restricted to Placement Incharge (Prof. Tanweer Ahmed) and HOD.'
      });
    }

    const { overview, deptOffers, deptPlaced, inchargeNote } = req.body;
    const result = await placementService.updatePlacementStatistics({
      overview,
      deptOffers,
      deptPlaced,
      inchargeNote,
      user
    });

    return res.status(200).json({
      success: true,
      message: 'Placement statistics successfully uploaded and updated across all dashboards.',
      data: result.data
    });
  } catch (err) {
    console.error('[PlacementController.savePlacementStats]', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to save placement statistics',
      error: err.message
    });
  }
}

/**
 * POST /api/placements/reset
 * Restore default official SDMCET Placement Report
 */
async function resetPlacementStats(req, res) {
  try {
    const user = req.user || {};
    if (!isPlacementAuthorized(user)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Only Placement Incharge or HOD can reset placement statistics.'
      });
    }

    const result = await placementService.resetToDefaultReport();
    return res.status(200).json({
      success: true,
      message: 'Placement statistics reset to official SDMCET ISE Training & Placement Report.',
      data: result.data
    });
  } catch (err) {
    console.error('[PlacementController.resetPlacementStats]', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to reset placement statistics',
      error: err.message
    });
  }
}

module.exports = {
  getPlacementStats,
  savePlacementStats,
  resetPlacementStats,
  isPlacementAuthorized
};
