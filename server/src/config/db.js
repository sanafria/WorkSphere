/**
 * Database Configuration
 * Configures and initializes PostgreSQL connection pool using 'pg'.
 */

const { Pool } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });
require('dotenv').config({ path: path.join(__dirname, '..', '..', '..', '.env.local') });
require('dotenv').config({ path: path.join(__dirname, '..', '..', '..', '.env') });

const NEON_PRODUCTION_URL = "postgresql://neondb_owner:npg_wvqdKp5JB7UT@ep-delicate-base-bedrespv-pooler.c-9.us-east-2.aws.neon.tech/neondb?sslmode=require";
const activeDatabaseUrl = process.env.DATABASE_URL || NEON_PRODUCTION_URL;

// Ensure password is always a proper string (never undefined/null) if using separate DB params
const dbPassword = process.env.DB_PASSWORD;

// Create a connection pool using environment variables or cloud DATABASE_URL
const poolConfig = activeDatabaseUrl
  ? {
      connectionString: activeDatabaseUrl,
      ssl: { rejectUnauthorized: false },
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 15000
    }
  : {
      user: process.env.DB_USER || 'postgres',
      password: typeof dbPassword === 'string' ? dbPassword : String(dbPassword || 'postgres'),
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432', 10),
      database: process.env.DB_NAME || 'academic_automation_db',
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 15000
    };

const pool = new Pool(poolConfig);

// Event listener for unexpected errors on idle clients
pool.on('error', (err) => {
  console.error('Unexpected error on idle PostgreSQL client:', err);
  // Don't exit — let services fall back to in-memory data
});

let dbOfflineLogged = false;

/**
 * Helper function to run queries with error logging
 * @param {string} text - SQL query string
 * @param {Array} params - Query parameters for parameterized query
 * @returns {Promise<import('pg').QueryResult>}
 */
const query = async (text, params) => {
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    if (process.env.NODE_ENV === 'development') {
      console.log('Executed query:', { text, duration: `${duration}ms`, rows: res.rowCount });
    }
    return res;
  } catch (error) {
    const errorDetails = error.message ||
      (Array.isArray(error.errors) ? error.errors.map(e => e.message || e.code).join('; ') : '') ||
      error.code ||
      String(error);

    const isConnRefused = errorDetails.includes('ECONNREFUSED') ||
      (Array.isArray(error.errors) && error.errors.some(e => e.code === 'ECONNREFUSED' || (e.message && e.message.includes('ECONNREFUSED'))));

    if (isConnRefused) {
      if (!dbOfflineLogged) {
        console.warn(`[DB] Notice: PostgreSQL is unreachable on ${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || '5432'} (${errorDetails}). Application is operating in resilient in-memory / seed fallback mode.`);
        dbOfflineLogged = true;
      }
    } else {
      console.error('Database query error:', { text, error: errorDetails });
    }
    throw error;
  }
};


const { autoBootstrapDatabase } = require('../../db/auto_bootstrap');

// Ensure required extension columns exist idempotently on startup
let schemaEnsured = false;
let schemaPromise = null;
const ensureSchemaColumns = async () => {
  if (schemaEnsured) return;
  if (schemaPromise) return schemaPromise;

  schemaPromise = (async () => {
    try {
      await autoBootstrapDatabase(pool);
      await pool.query(`
        ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_photo TEXT;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(50);
        ALTER TABLE users ADD COLUMN IF NOT EXISTS dob VARCHAR(50);
        ALTER TABLE students ADD COLUMN IF NOT EXISTS phone VARCHAR(50);
        ALTER TABLE students ADD COLUMN IF NOT EXISTS dob VARCHAR(50);
        ALTER TABLE students ADD COLUMN IF NOT EXISTS academic_year VARCHAR(20) DEFAULT '2026-2027';
        ALTER TABLE students ADD COLUMN IF NOT EXISTS cgpa NUMERIC(4,2) DEFAULT 0.00;
        ALTER TABLE students ADD COLUMN IF NOT EXISTS sgpa NUMERIC(4,2) DEFAULT 0.00;
        UPDATE students SET cgpa = 0.00 WHERE cgpa IS NULL OR cgpa = 9.93;
        UPDATE students SET sgpa = 0.00 WHERE sgpa IS NULL OR sgpa = 9.93 OR sgpa = 10.00;
        ALTER TABLE faculty ADD COLUMN IF NOT EXISTS phone VARCHAR(50);
        ALTER TABLE faculty ADD COLUMN IF NOT EXISTS dob VARCHAR(50);
        ALTER TABLE faculty ADD COLUMN IF NOT EXISTS joining_date VARCHAR(50);
        ALTER TABLE faculty ADD COLUMN IF NOT EXISTS designation VARCHAR(100) DEFAULT 'Assistant Professor';
        ALTER TABLE faculty ADD COLUMN IF NOT EXISTS qualification VARCHAR(100) DEFAULT 'M.Tech / Ph.D';
        ALTER TABLE faculty ADD COLUMN IF NOT EXISTS experience_years INT DEFAULT 5;
        ALTER TABLE subjects ADD COLUMN IF NOT EXISTS hours_per_week INT;
        ALTER TABLE subjects ADD COLUMN IF NOT EXISTS credits INT DEFAULT 4;
        ALTER TABLE subjects ADD COLUMN IF NOT EXISTS academic_year VARCHAR(50) DEFAULT '2026-2027';

        CREATE TABLE IF NOT EXISTS graduated_students (
          id SERIAL PRIMARY KEY,
          usn VARCHAR(50) UNIQUE NOT NULL,
          name VARCHAR(150) NOT NULL,
          email VARCHAR(150),
          phone VARCHAR(50),
          dob VARCHAR(50),
          department VARCHAR(100) DEFAULT 'Information Science & Engineering',
          graduation_year INT NOT NULL,
          academic_year VARCHAR(50) DEFAULT '2026-2027',
          section VARCHAR(10) DEFAULT 'A',
          final_cgpa NUMERIC(4,2) DEFAULT 8.25,
          overall_attendance NUMERIC(5,2) DEFAULT 85.0,
          mentor_id VARCHAR(50),
          mentor_name VARCHAR(150),
          graduated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
        CREATE INDEX IF NOT EXISTS idx_graduated_year ON graduated_students(graduation_year);
        CREATE INDEX IF NOT EXISTS idx_graduated_usn ON graduated_students(usn);

        CREATE TABLE IF NOT EXISTS daily_attendance (
          session_id SERIAL PRIMARY KEY,
          subject_id INTEGER NOT NULL REFERENCES subjects(subject_id) ON DELETE CASCADE,
          usn VARCHAR(20) NOT NULL REFERENCES students(usn) ON DELETE CASCADE,
          date DATE NOT NULL,
          period_slot VARCHAR(50) DEFAULT 'Period 1 (08:00 - 09:00)',
          status VARCHAR(20) NOT NULL DEFAULT 'Present',
          remarks VARCHAR(255),
          marked_by VARCHAR(50),
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT unique_student_subject_date_period UNIQUE (subject_id, usn, date, period_slot)
        );
        CREATE INDEX IF NOT EXISTS idx_daily_att_subject_date ON daily_attendance(subject_id, date);
        CREATE INDEX IF NOT EXISTS idx_daily_att_usn ON daily_attendance(usn);

        ALTER TABLE timetable_entries ADD COLUMN IF NOT EXISTS assistant_faculty_id VARCHAR(50);
        ALTER TABLE timetable_entries ADD COLUMN IF NOT EXISTS batch VARCHAR(20);
        ALTER TABLE timetable_entries ADD COLUMN IF NOT EXISTS faculty_name VARCHAR(150);
        ALTER TABLE timetable_entries ADD COLUMN IF NOT EXISTS assistant_name VARCHAR(150);
      `);
      schemaEnsured = true;
    } catch (err) {
      // If DB is offline or restricted, proceed gracefully without crashing
    }
  })();

  return schemaPromise;
};
// Trigger non-blocking schema check
ensureSchemaColumns();

module.exports = {
  pool,
  query
};
