-- Migration: Add official MoM Meeting Excerpts columns to meetings table
ALTER TABLE meetings ADD COLUMN IF NOT EXISTS meeting_called_by VARCHAR(150) DEFAULT 'Dr. J.D. Pujari, HOD-ISE';
ALTER TABLE meetings ADD COLUMN IF NOT EXISTS invitees TEXT DEFAULT 'All Teaching Faculty Members, Dept. of Information Science & Engineering';
ALTER TABLE meetings ADD COLUMN IF NOT EXISTS deliberations JSONB DEFAULT '[]'::jsonb;
ALTER TABLE meetings ADD COLUMN IF NOT EXISTS members_present JSONB DEFAULT '[]'::jsonb;
