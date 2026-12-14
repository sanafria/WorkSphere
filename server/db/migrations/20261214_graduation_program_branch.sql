-- Migration: Add Program Level (UG / M.Tech / MBA) and Branch columns to graduated_students

ALTER TABLE graduated_students ADD COLUMN IF NOT EXISTS sl_no INT;
ALTER TABLE graduated_students ADD COLUMN IF NOT EXISTS branch VARCHAR(180);
ALTER TABLE graduated_students ADD COLUMN IF NOT EXISTS program_level VARCHAR(20) DEFAULT 'UG';
ALTER TABLE graduated_students ALTER COLUMN department TYPE VARCHAR(180);
UPDATE graduated_students SET branch = department WHERE branch IS NULL;
UPDATE graduated_students SET program_level = 'UG' WHERE program_level IS NULL;
CREATE INDEX IF NOT EXISTS idx_graduated_prog_branch ON graduated_students(program_level, branch);
