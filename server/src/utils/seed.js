/**
 * Database Seed Utility (Person 1)
 * Seeds default HOD, faculty, student demo accounts and report target figures
 * Matching Figures 8.2, 8.3, 8.4 of the design report.
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const db = require('../config/db');

async function runSeed() {
  console.log('====================================================');
  console.log(' Starting WorkSphere Database Seeding (Phase 1 Demo)');
  console.log('====================================================');
  try {
    let seedSqlPath = path.resolve(__dirname, '../../db/seed.sql');
    if (!fs.existsSync(seedSqlPath)) {
      seedSqlPath = path.resolve(__dirname, '../../../sql/seed.sql');
    }

    if (!fs.existsSync(seedSqlPath)) {
      throw new Error(`Seed file not found at: ${seedSqlPath}`);
    }

    const sql = fs.readFileSync(seedSqlPath, 'utf8');
    console.log(`[INFO] Executing SQL seed from: ${seedSqlPath}`);

    await db.query(sql);

    console.log('\n[SUCCESS] Database seeded successfully with demo figures!');
    console.log('Demo Credentials (Shared dev password: "dev123"):');
    console.log('  1. HOD / Admin:   User ID: HOD-ISE    (Role: hod)');
    console.log('  2. Faculty:       User ID: FAC-01     (Role: faculty)');
    console.log('  3. Student:       User ID: 2SD24IS041 (Role: student)');
    console.log('Legacy Admin:       Email:   admin@uni.com / admin123');
    console.log('----------------------------------------------------');
    console.log('Report Figures Seeded:');
    console.log('  HOD (Fig 8.2):     6 pending concessions, 4 in progress, 3 overdue, 11 detained, 3 announcements');
    console.log('  Faculty (Fig 8.3): 4 assigned tasks, 12 mentees, 2 approved concessions, 2 docs, 5 unread notifs');
    console.log('  Student (Fig 8.4): ~82% attendance, CIE 38/50, 3 subjects, 1 pending concession');
    console.log('====================================================\n');
  } catch (error) {
    console.error('\n[ERROR] Seeding error:', error.message);
  } finally {
    try {
      await db.pool.end();
    } catch (_) {}
  }
}

if (require.main === module) {
  runSeed();
}

module.exports = runSeed;
