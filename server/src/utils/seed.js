/**
 * Database Seed Utility (Clean Setup)
 * Seeds 1 starter account per role (Admin, HOD, Faculty, Student)
 * with zero mock records so you can populate real institutional data.
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const db = require('../config/db');

async function runSeed() {
  console.log('====================================================');
  console.log(' Starting WorkSphere Database Seeding (Clean Slate) ');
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

    console.log('\n[SUCCESS] Database initialized with clean starter role accounts!');
    console.log('Starter Login Credentials:');
    console.log('  1. Admin:   User ID: admin        | Password: admin123 (Role: admin)');
    console.log('  2. HOD:     User ID: HOD-ISE      | Password: dev123   (Role: hod)');
    console.log('  3. Faculty: User ID: FAC-01       | Password: dev123   (Role: faculty)');
    console.log('  4. Student: User ID: 2SD24IS001   | Password: dev123   (Role: student)');
    console.log('----------------------------------------------------');
    console.log('All mock attendance, marks, tasks, concessions, and');
    console.log('meetings have been removed. You can now log in as each');
    console.log('role and add your actual departmental data.');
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
