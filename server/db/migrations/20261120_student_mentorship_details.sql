-- Migration: Create student_mentorship_details and extend mentoring_records
-- Matching physical forms for SDMCET Mentorship System

CREATE TABLE IF NOT EXISTS student_mentorship_details (
  usn VARCHAR(50) PRIMARY KEY REFERENCES students(usn) ON DELETE CASCADE,
  full_name VARCHAR(150),
  id_photo_url TEXT,
  contact_numbers VARCHAR(100),
  email_ids VARCHAR(255),
  emergency_contacts VARCHAR(255),
  aadhar_number VARCHAR(50),
  pan_number VARCHAR(50),
  permanent_address TEXT,
  father_name VARCHAR(150),
  father_occupation VARCHAR(100),
  father_contact VARCHAR(50),
  father_email VARCHAR(100),
  mother_name VARCHAR(150),
  mother_occupation VARCHAR(100),
  mother_contact VARCHAR(50),
  mother_email VARCHAR(100),
  sgpa_sem1 NUMERIC(4,2),
  sgpa_sem2 NUMERIC(4,2),
  sgpa_sem3 NUMERIC(4,2),
  sgpa_sem4 NUMERIC(4,2),
  sgpa_sem5 NUMERIC(4,2),
  sgpa_sem6 NUMERIC(4,2),
  sgpa_sem7 NUMERIC(4,2),
  sgpa_sem8 NUMERIC(4,2),
  dob VARCHAR(50),
  doctor_info VARCHAR(255),
  blood_group VARCHAR(20),
  bank_acc_no VARCHAR(50),
  ifsc_code VARCHAR(50),
  mother_tongue VARCHAR(50),
  prev_qualification_details TEXT,
  achievements TEXT,
  my_strengths TEXT,
  my_weaknesses TEXT,
  critical_health_issues TEXT,
  future_plans TEXT,
  interests_hobbies TEXT,
  student_signature VARCHAR(100),
  student_signature_date DATE,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE mentoring_records ADD COLUMN IF NOT EXISTS details TEXT;
ALTER TABLE mentoring_records ADD COLUMN IF NOT EXISTS student_sign VARCHAR(50) DEFAULT 'Pending';
ALTER TABLE mentoring_records ADD COLUMN IF NOT EXISTS student_sign_date DATE;
ALTER TABLE mentoring_records ADD COLUMN IF NOT EXISTS mentor_sign VARCHAR(100) DEFAULT 'Signed';
