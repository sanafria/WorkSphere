/**
 * Database Configuration
 * Configures and initializes PostgreSQL connection pool using 'pg'.
 */

const { Pool } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });
require('dotenv').config({ path: path.join(__dirname, '..', '..', '..', '.env.local') });
require('dotenv').config({ path: path.join(__dirname, '..', '..', '..', '.env') });

const activeDatabaseUrl = process.env.DATABASE_URL || '';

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
        ALTER TABLE students ADD COLUMN IF NOT EXISTS parent_phone VARCHAR(50);
        ALTER TABLE students ADD COLUMN IF NOT EXISTS dob VARCHAR(50);
        ALTER TABLE students ADD COLUMN IF NOT EXISTS academic_year VARCHAR(20) DEFAULT '2026-2027';
        ALTER TABLE students ADD COLUMN IF NOT EXISTS cgpa NUMERIC(4,2) DEFAULT 0.00;
        ALTER TABLE students ADD COLUMN IF NOT EXISTS sgpa NUMERIC(4,2) DEFAULT 0.00;
        UPDATE students SET cgpa = 0.00 WHERE cgpa IS NULL;
        UPDATE students SET sgpa = 0.00 WHERE sgpa IS NULL;
        ALTER TABLE faculty ADD COLUMN IF NOT EXISTS phone VARCHAR(50);
        ALTER TABLE faculty ADD COLUMN IF NOT EXISTS dob VARCHAR(50);
        ALTER TABLE faculty ADD COLUMN IF NOT EXISTS joining_date VARCHAR(50);
        ALTER TABLE faculty ADD COLUMN IF NOT EXISTS designation VARCHAR(100) DEFAULT 'Assistant Professor';
        ALTER TABLE faculty ADD COLUMN IF NOT EXISTS qualification VARCHAR(100) DEFAULT 'M.Tech / Ph.D';
        ALTER TABLE faculty ADD COLUMN IF NOT EXISTS experience_years INT DEFAULT 5;
        ALTER TABLE faculty ADD COLUMN IF NOT EXISTS headline VARCHAR(255);
        ALTER TABLE faculty ADD COLUMN IF NOT EXISTS about TEXT;
        ALTER TABLE faculty ADD COLUMN IF NOT EXISTS location VARCHAR(150) DEFAULT 'Dharwad, Karnataka, India';
        ALTER TABLE faculty ADD COLUMN IF NOT EXISTS cover_theme VARCHAR(50) DEFAULT 'emerald';

        CREATE TABLE IF NOT EXISTS faculty_experiences (
          exp_id SERIAL PRIMARY KEY,
          faculty_id VARCHAR(50) NOT NULL REFERENCES faculty(faculty_id) ON DELETE CASCADE,
          title VARCHAR(150) NOT NULL,
          organization VARCHAR(200) NOT NULL,
          employment_type VARCHAR(80) DEFAULT 'Full-time',
          location VARCHAR(150),
          work_mode VARCHAR(50),
          start_month INT CHECK (start_month BETWEEN 1 AND 12),
          start_year INT NOT NULL,
          end_month INT CHECK (end_month BETWEEN 1 AND 12),
          end_year INT,
          is_current BOOLEAN DEFAULT FALSE,
          description TEXT,
          skills JSONB DEFAULT '[]'::jsonb,
          display_order INT DEFAULT 0,
          created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS faculty_education (
          edu_id SERIAL PRIMARY KEY,
          faculty_id VARCHAR(50) NOT NULL REFERENCES faculty(faculty_id) ON DELETE CASCADE,
          institution VARCHAR(200) NOT NULL,
          degree VARCHAR(180) NOT NULL,
          field_of_study VARCHAR(180),
          start_year INT,
          end_year INT,
          description TEXT,
          created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS faculty_skills (
          skill_id SERIAL PRIMARY KEY,
          faculty_id VARCHAR(50) NOT NULL REFERENCES faculty(faculty_id) ON DELETE CASCADE,
          skill_name VARCHAR(120) NOT NULL,
          endorsements INT DEFAULT 0,
          endorsed_by JSONB DEFAULT '[]'::jsonb,
          UNIQUE (faculty_id, skill_name)
        );
        CREATE INDEX IF NOT EXISTS idx_faculty_exp_fac ON faculty_experiences(faculty_id);
        CREATE INDEX IF NOT EXISTS idx_faculty_edu_fac ON faculty_education(faculty_id);
        CREATE INDEX IF NOT EXISTS idx_faculty_skills_fac ON faculty_skills(faculty_id);
        ALTER TABLE subjects ADD COLUMN IF NOT EXISTS hours_per_week INT;
        ALTER TABLE subjects ADD COLUMN IF NOT EXISTS credits INT DEFAULT 4;
        ALTER TABLE subjects ADD COLUMN IF NOT EXISTS academic_year VARCHAR(50) DEFAULT '2026-2027';
        ALTER TABLE subjects ADD COLUMN IF NOT EXISTS course_type VARCHAR(50) DEFAULT 'Core';
        ALTER TABLE subjects ADD COLUMN IF NOT EXISTS program_level VARCHAR(20) DEFAULT 'UG';
        ALTER TABLE subjects ADD COLUMN IF NOT EXISTS see_duration_hrs NUMERIC(4,1);
        ALTER TABLE subjects ADD COLUMN IF NOT EXISTS see_max_marks INT;
        ALTER TABLE subjects ADD COLUMN IF NOT EXISTS faculty_dept VARCHAR(100) DEFAULT 'Information Science & Engineering';
        ALTER TABLE subjects ADD COLUMN IF NOT EXISTS registered_students_count INT;
        ALTER TABLE subjects ADD COLUMN IF NOT EXISTS is_audit BOOLEAN DEFAULT FALSE;
        ALTER TABLE subjects ADD COLUMN IF NOT EXISTS credits_display VARCHAR(30);
        ALTER TABLE subjects ALTER COLUMN code TYPE VARCHAR(30);
        UPDATE subjects SET academic_year = '2026-2027' WHERE academic_year IS NULL OR TRIM(academic_year) = '';
        UPDATE subjects SET course_type = 'Core' WHERE course_type IS NULL OR TRIM(course_type) = '';

        DO $$
        DECLARE r RECORD;
        BEGIN
          FOR r IN (
            SELECT conname FROM pg_constraint
            WHERE conrelid = 'subjects'::regclass AND contype = 'c' AND pg_get_constraintdef(oid) ILIKE '%credits%'
          ) LOOP
            EXECUTE 'ALTER TABLE subjects DROP CONSTRAINT IF EXISTS ' || quote_ident(r.conname);
          END LOOP;
          FOR r IN (
            SELECT conname FROM pg_constraint
            WHERE conrelid = 'subjects'::regclass AND contype = 'u' AND pg_get_constraintdef(oid) NOT ILIKE '%academic_year%'
          ) LOOP
            EXECUTE 'ALTER TABLE subjects DROP CONSTRAINT IF EXISTS ' || quote_ident(r.conname);
          END LOOP;
          IF NOT EXISTS (
            SELECT 1 FROM pg_constraint WHERE conrelid = 'subjects'::regclass AND conname = 'uq_subjects_code_sem_sec_type_ay'
          ) THEN
            ALTER TABLE subjects ADD CONSTRAINT uq_subjects_code_sem_sec_type_ay UNIQUE (code, semester, section, course_type, academic_year);
          END IF;
        END $$;

        ALTER TABLE subject_allocations ADD COLUMN IF NOT EXISTS assistant_faculty_id VARCHAR(50);
        ALTER TABLE subject_allocations ADD COLUMN IF NOT EXISTS role VARCHAR(50) DEFAULT 'Course Incharge';
        ALTER TABLE subject_allocations ADD COLUMN IF NOT EXISTS faculty_name VARCHAR(150);
        ALTER TABLE subject_allocations ADD COLUMN IF NOT EXISTS faculty_dept VARCHAR(100);
        CREATE INDEX IF NOT EXISTS idx_subjects_academic_year ON subjects(academic_year);
        CREATE INDEX IF NOT EXISTS idx_subject_allocations_ay ON subject_allocations(academic_year);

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
        ALTER TABLE graduated_students ADD COLUMN IF NOT EXISTS sl_no INT;
        ALTER TABLE graduated_students ADD COLUMN IF NOT EXISTS branch VARCHAR(180);
        ALTER TABLE graduated_students ADD COLUMN IF NOT EXISTS program_level VARCHAR(20) DEFAULT 'UG';
        ALTER TABLE graduated_students ALTER COLUMN department TYPE VARCHAR(180);
        CREATE INDEX IF NOT EXISTS idx_graduated_year ON graduated_students(graduation_year);
        CREATE INDEX IF NOT EXISTS idx_graduated_usn ON graduated_students(usn);
        CREATE INDEX IF NOT EXISTS idx_graduated_prog_branch ON graduated_students(program_level, branch);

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
        ALTER TABLE timetable_entries ADD COLUMN IF NOT EXISTS academic_year VARCHAR(30) DEFAULT '2026-2027';
        ALTER TABLE timetable_entries ADD COLUMN IF NOT EXISTS is_published BOOLEAN DEFAULT FALSE;
        ALTER TABLE timetable_entries ADD COLUMN IF NOT EXISTS start_time VARCHAR(20);
        ALTER TABLE timetable_entries ADD COLUMN IF NOT EXISTS end_time VARCHAR(20);
        ALTER TABLE timetable_entries ALTER COLUMN room_number TYPE VARCHAR(50);
        DO $$
        DECLARE r RECORD;
        BEGIN
          FOR r IN (
            SELECT conname FROM pg_constraint WHERE conrelid = 'timetable_entries'::regclass AND contype = 'u'
          ) LOOP
            EXECUTE 'ALTER TABLE timetable_entries DROP CONSTRAINT IF EXISTS ' || quote_ident(r.conname);
          END LOOP;
        END $$;
        CREATE INDEX IF NOT EXISTS idx_timetable_ay_sem_sec ON timetable_entries(academic_year, semester, section);

        ALTER TABLE faculty ADD COLUMN IF NOT EXISTS scholar_user_id VARCHAR(64);
        ALTER TABLE faculty ADD COLUMN IF NOT EXISTS scholar_url TEXT;
        ALTER TABLE faculty ADD COLUMN IF NOT EXISTS orcid_id VARCHAR(64);
        ALTER TABLE faculty ADD COLUMN IF NOT EXISTS ad_scientific_url TEXT;
        ALTER TABLE faculty ADD COLUMN IF NOT EXISTS auto_sync_scholar BOOLEAN DEFAULT FALSE;
        ALTER TABLE faculty ADD COLUMN IF NOT EXISTS last_scholar_sync TIMESTAMPTZ;
        ALTER TABLE faculty ADD COLUMN IF NOT EXISTS citations_all INT DEFAULT 0;
        ALTER TABLE faculty ADD COLUMN IF NOT EXISTS h_index INT DEFAULT 0;
        ALTER TABLE faculty ADD COLUMN IF NOT EXISTS i10_index INT DEFAULT 0;

        CREATE TABLE IF NOT EXISTS faculty_publications (
          pub_id SERIAL PRIMARY KEY,
          faculty_id VARCHAR(50) NOT NULL REFERENCES faculty(faculty_id) ON DELETE CASCADE,
          title TEXT NOT NULL,
          authors TEXT,
          venue VARCHAR(350),
          pub_type VARCHAR(40) DEFAULT 'Article',
          cited_by INT DEFAULT 0,
          year INT,
          article_url TEXT,
          scholar_citation_url TEXT,
          doi VARCHAR(150),
          source VARCHAR(50) DEFAULT 'Google Scholar',
          external_id VARCHAR(200),
          display_order INT DEFAULT 0,
          created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
          UNIQUE (faculty_id, title)
        );
        CREATE INDEX IF NOT EXISTS idx_faculty_pub_fac ON faculty_publications(faculty_id);
        CREATE INDEX IF NOT EXISTS idx_faculty_pub_year ON faculty_publications(year DESC);
      `);
      schemaEnsured = true;
      try {
        const { syncParentPhonesToDb } = require('../data/parentPhoneSeeds');
        await syncParentPhonesToDb(pool);
      } catch (_) { }
      try {
        const seedCheck = await pool.query(`SELECT COUNT(*)::int AS cnt FROM subjects WHERE academic_year = '2025-2026'`);
        if ((seedCheck.rows[0]?.cnt || 0) === 0) {
          const { seedAllFromSpreadsheets } = require('../../db/seed_from_spreadsheets');
          await seedAllFromSpreadsheets();
        }
      } catch (_) { }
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
