/**
-- ==============================================================================
-- WorkSphere: One-Command Database Migration Utility (Person 1)
-- Executes 18-table schema DDL including FR-AUTH-08 lockout columns
-- ==============================================================================
*/

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const db = require('../config/db');

async function runMigration() {
  console.log('====================================================');
  console.log(' Starting WorkSphere Database Migration (18 Tables) ');
  console.log('====================================================');

  try {
    // Locate schema.sql in server/db/schema.sql or sql/schema.sql
    let schemaPath = path.resolve(__dirname, '../../db/schema.sql');
    if (!fs.existsSync(schemaPath)) {
      schemaPath = path.resolve(__dirname, '../../../sql/schema.sql');
    }

    if (!fs.existsSync(schemaPath)) {
      throw new Error(`schema.sql not found at ${schemaPath}`);
    }

    console.log(`[INFO] Reading schema definition from: ${schemaPath}`);
    const sql = fs.readFileSync(schemaPath, 'utf8');

    console.log('[INFO] Executing schema DDL against PostgreSQL...');
    await db.query(sql);

    // Apply incremental migrations from server/db/migrations
    const migrationsDir = path.resolve(__dirname, '../../db/migrations');
    if (fs.existsSync(migrationsDir)) {
      const migrationFiles = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();
      for (const mFile of migrationFiles) {
        const mPath = path.join(migrationsDir, mFile);
        console.log(`[INFO] Applying migration: ${mFile}`);
        const mSql = fs.readFileSync(mPath, 'utf8');
        await db.query(mSql);
      }
    }

    // Verify created tables
    const res = await db.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name;
    `);

    console.log('\n[SUCCESS] Migration completed successfully!');
    console.log(`[INFO] Created ${res.rows.length} relational entities:`);
    res.rows.forEach((r, idx) => {
      console.log(`  ${String(idx + 1).padStart(2, ' ')}. ${r.table_name}`);
    });
    console.log('====================================================\n');
  } catch (err) {
    console.error('\n[ERROR] Migration failed:', err.message);
    if (process.env.NODE_ENV === 'development') {
      console.error(err);
    }
  } finally {
    try {
      await db.pool.end();
    } catch (_) {}
  }
}

if (require.main === module) {
  runMigration();
}

module.exports = runMigration;

