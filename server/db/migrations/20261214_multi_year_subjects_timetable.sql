-- ==============================================================================
-- Migration: Multi-Year Subjects, Faculty Allocations & Multi-Year Timetables
-- Idempotently updates subjects, subject_allocations, and timetable_entries
-- so 2025-2026, 2026-2027, and future academic years coexist cleanly.
-- ==============================================================================

-- 1. Extend subjects table with allotment metadata & relax credits >= 0 for Audit
ALTER TABLE subjects ALTER COLUMN code TYPE VARCHAR(30);
ALTER TABLE subjects ADD COLUMN IF NOT EXISTS credits INT DEFAULT 4;
ALTER TABLE subjects ADD COLUMN IF NOT EXISTS hours_per_week INT DEFAULT 4;
ALTER TABLE subjects ADD COLUMN IF NOT EXISTS academic_year VARCHAR(20) DEFAULT '2026-2027';
ALTER TABLE subjects ADD COLUMN IF NOT EXISTS course_type VARCHAR(50) DEFAULT 'Core';
ALTER TABLE subjects ADD COLUMN IF NOT EXISTS program_level VARCHAR(20) DEFAULT 'UG';
ALTER TABLE subjects ADD COLUMN IF NOT EXISTS see_duration_hrs NUMERIC(4,1);
ALTER TABLE subjects ADD COLUMN IF NOT EXISTS see_max_marks INT;
ALTER TABLE subjects ADD COLUMN IF NOT EXISTS faculty_dept VARCHAR(100) DEFAULT 'Information Science & Engineering';
ALTER TABLE subjects ADD COLUMN IF NOT EXISTS registered_students_count INT;
ALTER TABLE subjects ADD COLUMN IF NOT EXISTS is_audit BOOLEAN DEFAULT FALSE;
ALTER TABLE subjects ADD COLUMN IF NOT EXISTS credits_display VARCHAR(30);

UPDATE subjects SET academic_year = '2026-2027' WHERE academic_year IS NULL OR TRIM(academic_year) = '';
UPDATE subjects SET course_type = 'Core' WHERE course_type IS NULL OR TRIM(course_type) = '';

DO $$
DECLARE
  r RECORD;
BEGIN
  -- Drop any existing credits check constraint that prevented 0 (Audit)
  FOR r IN (
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'subjects'::regclass AND contype = 'c' AND pg_get_constraintdef(oid) ILIKE '%credits%'
  ) LOOP
    EXECUTE 'ALTER TABLE subjects DROP CONSTRAINT IF EXISTS ' || quote_ident(r.conname);
  END LOOP;

  -- Drop old unique constraints on subjects that excluded academic_year
  FOR r IN (
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'subjects'::regclass AND contype = 'u' AND pg_get_constraintdef(oid) NOT ILIKE '%academic_year%'
  ) LOOP
    EXECUTE 'ALTER TABLE subjects DROP CONSTRAINT IF EXISTS ' || quote_ident(r.conname);
  END LOOP;
END $$;

ALTER TABLE subjects DROP CONSTRAINT IF EXISTS chk_subjects_credits_nonneg;
ALTER TABLE subjects ADD CONSTRAINT chk_subjects_credits_nonneg CHECK (credits >= 0);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'subjects'::regclass AND conname = 'uq_subjects_code_sem_sec_type_ay'
  ) THEN
    ALTER TABLE subjects ADD CONSTRAINT uq_subjects_code_sem_sec_type_ay UNIQUE (code, semester, section, course_type, academic_year);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_subjects_academic_year ON subjects(academic_year);

-- 2. Extend subject_allocations with co-instructor and metadata columns
ALTER TABLE subject_allocations ADD COLUMN IF NOT EXISTS assistant_faculty_id VARCHAR(50);
ALTER TABLE subject_allocations ADD COLUMN IF NOT EXISTS role VARCHAR(50) DEFAULT 'Course Incharge';
ALTER TABLE subject_allocations ADD COLUMN IF NOT EXISTS faculty_name VARCHAR(150);
ALTER TABLE subject_allocations ADD COLUMN IF NOT EXISTS faculty_dept VARCHAR(100);
CREATE INDEX IF NOT EXISTS idx_subject_allocations_ay ON subject_allocations(academic_year);

-- 3. Drop legacy single-year unique constraints on timetable_entries that block multi-year/batch/elective schedules
ALTER TABLE timetable_entries ALTER COLUMN room_number TYPE VARCHAR(50);
ALTER TABLE timetable_entries ADD COLUMN IF NOT EXISTS academic_year VARCHAR(30) DEFAULT '2026-2027';
ALTER TABLE timetable_entries ADD COLUMN IF NOT EXISTS is_published BOOLEAN DEFAULT FALSE;
ALTER TABLE timetable_entries ADD COLUMN IF NOT EXISTS batch VARCHAR(20) DEFAULT 'All';
ALTER TABLE timetable_entries ADD COLUMN IF NOT EXISTS start_time VARCHAR(20);
ALTER TABLE timetable_entries ADD COLUMN IF NOT EXISTS end_time VARCHAR(20);
ALTER TABLE timetable_entries ADD COLUMN IF NOT EXISTS assistant_faculty_id VARCHAR(50);
ALTER TABLE timetable_entries ADD COLUMN IF NOT EXISTS faculty_name VARCHAR(150);
ALTER TABLE timetable_entries ADD COLUMN IF NOT EXISTS assistant_name VARCHAR(150);

DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN (
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'timetable_entries'::regclass AND contype = 'u'
  ) LOOP
    EXECUTE 'ALTER TABLE timetable_entries DROP CONSTRAINT IF EXISTS ' || quote_ident(r.conname);
  END LOOP;
END $$;

CREATE INDEX IF NOT EXISTS idx_timetable_ay_sem_sec ON timetable_entries(academic_year, semester, section);
