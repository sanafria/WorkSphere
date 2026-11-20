/**
 * Placement Statistics Service
 * Manages institutional and departmental placement data:
 * 1. Overall placement statistics (companies, offers, packages, students placed)
 * 2. Department-wise offers breakdown
 * 3. Department-wise students placed breakdown
 *
 * Incharge: Prof. Tanweer Ahmed
 * Department: Information Science and Engineering, SDM CET Dharwad
 */

const db = require('../config/db');

// Official document seed data
const DEFAULT_OVERVIEW = [
  { year: '2020-21', companies_visited: 131, offers_count: 591, avg_package: 5.06, highest_package: 40.00, students_placed: 368 },
  { year: '2021-22', companies_visited: 129, offers_count: 1120, avg_package: 5.52, highest_package: 23.40, students_placed: 558 },
  { year: '2022-23', companies_visited: 105, offers_count: 685, avg_package: 5.90, highest_package: 41.00, students_placed: 447 },
  { year: '2023-24', companies_visited: 106, offers_count: 565, avg_package: 5.29, highest_package: 43.94, students_placed: 397 },
  { year: '2024-25', companies_visited: 93, offers_count: 530, avg_package: 3.08, highest_package: 16.00, students_placed: 380 },
  { year: '2025-26*', companies_visited: 76, offers_count: 532, avg_package: 4.37, highest_package: 32.02, students_placed: 413 }
];

const DEFAULT_DEPT_OFFERS = [
  { year: '2020-2021', chemical: 4, civil: 6, me: 95, eee: 20, ise: 78, cse: 191, ece: 158, aiml: 0, mtech: 1, mba: 38, total: 591 },
  { year: '2021-2022', chemical: 30, civil: 29, me: 126, eee: 95, ise: 138, cse: 297, ece: 287, aiml: 0, mtech: 6, mba: 112, total: 1120 },
  { year: '2022-2023', chemical: 27, civil: 18, me: 93, eee: 61, ise: 91, cse: 191, ece: 141, aiml: 0, mtech: 3, mba: 61, total: 686 },
  { year: '2023-2024', chemical: 16, civil: 25, me: 73, eee: 40, ise: 79, cse: 140, ece: 94, aiml: 0, mtech: 3, mba: 95, total: 565 },
  { year: '2024-2025', chemical: 21, civil: 30, me: 80, eee: 31, ise: 53, cse: 145, ece: 80, aiml: 0, mtech: 0, mba: 90, total: 530 },
  { year: '2025-2026*', chemical: 21, civil: 22, me: 78, eee: 39, ise: 49, cse: 92, ece: 108, aiml: 41, mtech: 0, mba: 82, total: 532 }
];

const DEFAULT_DEPT_PLACED = [
  { year: '2020-2021', chem: 4, civil: 6, me: 64, eee: 20, ise: 50, cse: 107, ece: 88, aiml: 0, mtech: 1, mba: 28, total: 368 },
  { year: '2021-2022', chem: 22, civil: 27, me: 82, eee: 52, ise: 66, cse: 129, ece: 124, aiml: 0, mtech: 6, mba: 50, total: 558 },
  { year: '2022-2023', chem: 23, civil: 16, me: 76, eee: 41, ise: 56, cse: 112, ece: 96, aiml: 0, mtech: 3, mba: 24, total: 447 },
  { year: '2023-2024', chem: 14, civil: 24, me: 64, eee: 30, ise: 46, cse: 93, ece: 73, aiml: 0, mtech: 3, mba: 50, total: 397 },
  { year: '2024-2025', chem: 19, civil: 25, me: 68, eee: 29, ise: 37, cse: 92, ece: 58, aiml: 0, mtech: 0, mba: 52, total: 380 },
  { year: '2025-2026*', chem: 20, civil: 21, me: 68, eee: 30, ise: 43, cse: 77, ece: 73, aiml: 37, mtech: 0, mba: 44, total: 413 }
];

// In-memory live store for immediate reactivity
let liveStore = {
  overview: JSON.parse(JSON.stringify(DEFAULT_OVERVIEW)),
  deptOffers: JSON.parse(JSON.stringify(DEFAULT_DEPT_OFFERS)),
  deptPlaced: JSON.parse(JSON.stringify(DEFAULT_DEPT_PLACED)),
  lastUpdated: new Date().toISOString(),
  incharge: {
    name: 'Prof. Tanweer Ahmed',
    designation: 'Assistant Professor & Placement Incharge',
    email: 'tanweer_ahmed@sdmcet.ac.in',
    department: 'Information Science & Engineering'
  }
};

/**
 * Initialize DB table if PostgreSQL is available
 */
async function initTablesIfDbReady() {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS placement_overview (
        year VARCHAR(20) PRIMARY KEY,
        companies_visited INT NOT NULL,
        offers_count INT NOT NULL,
        avg_package NUMERIC(6, 2) NOT NULL,
        highest_package NUMERIC(6, 2) NOT NULL,
        students_placed INT NOT NULL,
        updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS placement_dept_offers (
        year VARCHAR(20) PRIMARY KEY,
        chemical INT DEFAULT 0,
        civil INT DEFAULT 0,
        me INT DEFAULT 0,
        eee INT DEFAULT 0,
        ise INT DEFAULT 0,
        cse INT DEFAULT 0,
        ece INT DEFAULT 0,
        aiml INT DEFAULT 0,
        mtech INT DEFAULT 0,
        mba INT DEFAULT 0,
        total INT DEFAULT 0,
        updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS placement_dept_placed (
        year VARCHAR(20) PRIMARY KEY,
        chem INT DEFAULT 0,
        civil INT DEFAULT 0,
        me INT DEFAULT 0,
        eee INT DEFAULT 0,
        ise INT DEFAULT 0,
        cse INT DEFAULT 0,
        ece INT DEFAULT 0,
        aiml INT DEFAULT 0,
        mtech INT DEFAULT 0,
        mba INT DEFAULT 0,
        total INT DEFAULT 0,
        updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
    `);
  } catch (err) {
    // DB might be offline or port restricted
  }
}

// Attempt non-blocking DB table initialization
initTablesIfDbReady().catch(() => {});

/**
 * Get full placement statistics
 */
async function getPlacementStatistics() {
  // Try querying database if populated
  try {
    const ovRes = await db.query('SELECT * FROM placement_overview ORDER BY year ASC');
    const offRes = await db.query('SELECT * FROM placement_dept_offers ORDER BY year ASC');
    const plcRes = await db.query('SELECT * FROM placement_dept_placed ORDER BY year ASC');

    if (ovRes && ovRes.rows && ovRes.rows.length > 0) {
      liveStore.overview = ovRes.rows.map(r => ({
        year: r.year,
        companies_visited: parseInt(r.companies_visited, 10),
        offers_count: parseInt(r.offers_count, 10),
        avg_package: parseFloat(r.avg_package),
        highest_package: parseFloat(r.highest_package),
        students_placed: parseInt(r.students_placed, 10)
      }));
    }
    if (offRes && offRes.rows && offRes.rows.length > 0) {
      liveStore.deptOffers = offRes.rows.map(r => ({
        year: r.year,
        chemical: parseInt(r.chemical, 10) || 0,
        civil: parseInt(r.civil, 10) || 0,
        me: parseInt(r.me, 10) || 0,
        eee: parseInt(r.eee, 10) || 0,
        ise: parseInt(r.ise, 10) || 0,
        cse: parseInt(r.cse, 10) || 0,
        ece: parseInt(r.ece, 10) || 0,
        aiml: parseInt(r.aiml, 10) || 0,
        mtech: parseInt(r.mtech, 10) || 0,
        mba: parseInt(r.mba, 10) || 0,
        total: parseInt(r.total, 10) || 0
      }));
    }
    if (plcRes && plcRes.rows && plcRes.rows.length > 0) {
      liveStore.deptPlaced = plcRes.rows.map(r => ({
        year: r.year,
        chem: parseInt(r.chem, 10) || 0,
        civil: parseInt(r.civil, 10) || 0,
        me: parseInt(r.me, 10) || 0,
        eee: parseInt(r.eee, 10) || 0,
        ise: parseInt(r.ise, 10) || 0,
        cse: parseInt(r.cse, 10) || 0,
        ece: parseInt(r.ece, 10) || 0,
        aiml: parseInt(r.aiml, 10) || 0,
        mtech: parseInt(r.mtech, 10) || 0,
        mba: parseInt(r.mba, 10) || 0,
        total: parseInt(r.total, 10) || 0
      }));
    }
  } catch (err) {
    // In-memory fallback is active
  }

  // Calculate summary highlights for HOD dashboard
  const latestOverview = liveStore.overview[liveStore.overview.length - 1] || {};
  const latestOffers = liveStore.deptOffers[liveStore.deptOffers.length - 1] || {};
  const latestPlaced = liveStore.deptPlaced[liveStore.deptPlaced.length - 1] || {};

  return {
    success: true,
    data: {
      overview: liveStore.overview,
      deptOffers: liveStore.deptOffers,
      deptPlaced: liveStore.deptPlaced,
      latestYear: latestOverview.year || '2025-26*',
      highlights: {
        totalCompanies: latestOverview.companies_visited || 0,
        totalOffers: latestOverview.offers_count || 0,
        studentsPlaced: latestOverview.students_placed || 0,
        avgPackageLpa: latestOverview.avg_package || 0,
        highestPackageLpa: latestOverview.highest_package || 0,
        iseOffers: latestOffers.ise || 0,
        isePlaced: latestPlaced.ise || 0,
        isePlacementRate: latestOffers.ise && latestPlaced.ise 
          ? Math.round((latestPlaced.ise / 55) * 100) // approx ISE batch size 55-60
          : 85
      },
      lastUpdated: liveStore.lastUpdated,
      incharge: liveStore.incharge
    }
  };
}

/**
 * Save / Update placement statistics uploaded by Tanweer sir
 */
async function updatePlacementStatistics({ overview, deptOffers, deptPlaced, inchargeNote, user }) {
  if (Array.isArray(overview) && overview.length > 0) {
    liveStore.overview = overview.map(item => ({
      year: String(item.year || '').trim(),
      companies_visited: parseInt(item.companies_visited, 10) || 0,
      offers_count: parseInt(item.offers_count, 10) || 0,
      avg_package: parseFloat(item.avg_package) || 0,
      highest_package: parseFloat(item.highest_package) || 0,
      students_placed: parseInt(item.students_placed, 10) || 0
    }));
  }

  if (Array.isArray(deptOffers) && deptOffers.length > 0) {
    liveStore.deptOffers = deptOffers.map(item => {
      const chem = parseInt(item.chemical, 10) || 0;
      const civ = parseInt(item.civil, 10) || 0;
      const me = parseInt(item.me, 10) || 0;
      const eee = parseInt(item.eee, 10) || 0;
      const ise = parseInt(item.ise, 10) || 0;
      const cse = parseInt(item.cse, 10) || 0;
      const ece = parseInt(item.ece, 10) || 0;
      const aiml = parseInt(item.aiml, 10) || 0;
      const mtech = parseInt(item.mtech, 10) || 0;
      const mba = parseInt(item.mba, 10) || 0;
      const calcTotal = chem + civ + me + eee + ise + cse + ece + aiml + mtech + mba;
      return {
        year: String(item.year || '').trim(),
        chemical: chem,
        civil: civ,
        me: me,
        eee: eee,
        ise: ise,
        cse: cse,
        ece: ece,
        aiml: aiml,
        mtech: mtech,
        mba: mba,
        total: item.total ? parseInt(item.total, 10) : calcTotal
      };
    });
  }

  if (Array.isArray(deptPlaced) && deptPlaced.length > 0) {
    liveStore.deptPlaced = deptPlaced.map(item => {
      const chem = parseInt(item.chem, 10) || 0;
      const civ = parseInt(item.civil, 10) || 0;
      const me = parseInt(item.me, 10) || 0;
      const eee = parseInt(item.eee, 10) || 0;
      const ise = parseInt(item.ise, 10) || 0;
      const cse = parseInt(item.cse, 10) || 0;
      const ece = parseInt(item.ece, 10) || 0;
      const aiml = parseInt(item.aiml, 10) || 0;
      const mtech = parseInt(item.mtech, 10) || 0;
      const mba = parseInt(item.mba, 10) || 0;
      const calcTotal = chem + civ + me + eee + ise + cse + ece + aiml + mtech + mba;
      return {
        year: String(item.year || '').trim(),
        chem: chem,
        civil: civ,
        me: me,
        eee: eee,
        ise: ise,
        cse: cse,
        ece: ece,
        aiml: aiml,
        mtech: mtech,
        mba: mba,
        total: item.total ? parseInt(item.total, 10) : calcTotal
      };
    });
  }

  liveStore.lastUpdated = new Date().toISOString();
  if (inchargeNote) {
    liveStore.inchargeNote = inchargeNote;
  }
  if (user && user.name) {
    liveStore.lastUpdatedBy = user.name;
  }

  // Attempt database upsert
  try {
    for (const ov of liveStore.overview) {
      await db.query(`
        INSERT INTO placement_overview (year, companies_visited, offers_count, avg_package, highest_package, students_placed, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, NOW())
        ON CONFLICT (year) DO UPDATE SET
          companies_visited = EXCLUDED.companies_visited,
          offers_count = EXCLUDED.offers_count,
          avg_package = EXCLUDED.avg_package,
          highest_package = EXCLUDED.highest_package,
          students_placed = EXCLUDED.students_placed,
          updated_at = NOW();
      `, [ov.year, ov.companies_visited, ov.offers_count, ov.avg_package, ov.highest_package, ov.students_placed]);
    }
  } catch (err) {
    // In-memory update succeeded
  }

  return getPlacementStatistics();
}

/**
 * Reset to the official SDM CET Training and Placement Report
 */
async function resetToDefaultReport() {
  liveStore.overview = JSON.parse(JSON.stringify(DEFAULT_OVERVIEW));
  liveStore.deptOffers = JSON.parse(JSON.stringify(DEFAULT_DEPT_OFFERS));
  liveStore.deptPlaced = JSON.parse(JSON.stringify(DEFAULT_DEPT_PLACED));
  liveStore.lastUpdated = new Date().toISOString();
  return getPlacementStatistics();
}

module.exports = {
  getPlacementStatistics,
  updatePlacementStatistics,
  resetToDefaultReport
};
