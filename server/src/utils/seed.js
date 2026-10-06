/**
 * Database Seed Utility
 * Seeds default administrator user into the PostgreSQL database.
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const db = require('../config/db');

async function runSeed() {
  console.log('--- Starting Database Seeding ---');
  try {
    const seedSqlPath = path.resolve(__dirname, '../../../sql/seed.sql');
    if (!fs.existsSync(seedSqlPath)) {
      throw new Error(`Seed file not found at: ${seedSqlPath}`);
    }

    const sql = fs.readFileSync(seedSqlPath, 'utf8');
    console.log(`Executing SQL seed from: ${seedSqlPath}`);

    const result = await db.query(sql);
    console.log('Default admin seeded successfully!');
    console.log('Credentials:');
    console.log('  Email:    admin@uni.com');
    console.log('  Password: admin123');
    console.log('  Role:     admin');
    console.log('---------------------------------');
  } catch (error) {
    console.error('Seeding error:', error.message);
  } finally {
    await db.pool.end();
  }
}

if (require.main === module) {
  runSeed();
}

module.exports = runSeed;
