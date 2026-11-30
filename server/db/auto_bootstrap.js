/**
 * WorkSphere Automatic Database Bootstrapper
 * Idempotently checks if the connected PostgreSQL database has required tables and seed records.
 * If empty, automatically executes schema.sql and actual_production_dump.sql.
 */

const fs = require('fs');
const path = require('path');

async function autoBootstrapDatabase(pool) {
  if (!pool) return;

  try {
    // 1. Check if users table exists
    const checkTable = await pool.query(`
      SELECT to_regclass('public.users') AS exists;
    `);

    const tableExists = checkTable.rows[0] && checkTable.rows[0].exists !== null;

    if (!tableExists) {
      console.log('[AutoBootstrap] Tables not found. Initializing PostgreSQL schema from schema.sql...');
      const schemaPath = path.join(__dirname, 'schema.sql');
      if (fs.existsSync(schemaPath)) {
        const schemaSql = fs.readFileSync(schemaPath, 'utf8');
        await pool.query(schemaSql);
        console.log('[AutoBootstrap] Schema successfully created.');
      }
    }

    // 2. Check if faculty or students data exists
    const checkFaculty = await pool.query(`SELECT COUNT(*)::int AS count FROM faculty;`).catch(() => ({ rows: [{ count: 0 }] }));
    const facultyCount = checkFaculty.rows[0] ? checkFaculty.rows[0].count : 0;

    if (facultyCount === 0) {
      console.log('[AutoBootstrap] Faculty table is empty. Populating full institutional dataset from actual_production_dump.sql...');
      const dumpPath = path.join(__dirname, 'actual_production_dump.sql');
      if (fs.existsSync(dumpPath)) {
        const dumpSql = fs.readFileSync(dumpPath, 'utf8');
        await pool.query(dumpSql);
        console.log('[AutoBootstrap] Full production dataset (faculty, students, subjects, users) loaded successfully!');
      }
    } else {
      console.log(`[AutoBootstrap] Database verified (${facultyCount} faculty records present).`);
    }
  } catch (err) {
    console.warn('[AutoBootstrap] Database auto-bootstrap notice:', err.message);
  }
}

module.exports = { autoBootstrapDatabase };
