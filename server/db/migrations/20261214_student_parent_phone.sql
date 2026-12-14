-- Migration: Add parent_phone column to students table for storing parent/guardian phone numbers
ALTER TABLE students ADD COLUMN IF NOT EXISTS parent_phone VARCHAR(50);
