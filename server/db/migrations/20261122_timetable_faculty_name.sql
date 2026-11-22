-- Add faculty_name and assistant_name columns to timetable_entries
ALTER TABLE timetable_entries ADD COLUMN IF NOT EXISTS faculty_name VARCHAR(150);
ALTER TABLE timetable_entries ADD COLUMN IF NOT EXISTS assistant_name VARCHAR(150);

-- Backfill names from faculty table
UPDATE timetable_entries te
SET faculty_name = f.name
FROM faculty f
WHERE te.faculty_id = f.faculty_id AND (te.faculty_name IS NULL OR te.faculty_name = '');

UPDATE timetable_entries te
SET assistant_name = af.name
FROM faculty af
WHERE te.assistant_faculty_id = af.faculty_id AND (te.assistant_name IS NULL OR te.assistant_name = '');
