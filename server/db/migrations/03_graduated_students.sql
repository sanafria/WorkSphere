-- Migration 03: Graduated Students Archive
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

