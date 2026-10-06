-- ==============================================================================
-- University Academic Automation System - Database Seed Script
-- Default Admin Account:
--   Email:    admin@uni.com
--   Password: admin123 (hashed with bcrypt, 10 rounds)
--   Role:     admin
-- ==============================================================================

INSERT INTO users (name, email, password_hash, role)
VALUES (
    'System Administrator',
    'admin@uni.com',
    '$2b$10$D1rsXO24lf3n6t1StvvlU.oyrriuz0rUNYaWIcb2sgVTmvwaXkE/i',
    'admin'
)
ON CONFLICT (email) DO UPDATE
SET 
    name = EXCLUDED.name,
    password_hash = EXCLUDED.password_hash,
    role = EXCLUDED.role,
    updated_at = CURRENT_TIMESTAMP;
