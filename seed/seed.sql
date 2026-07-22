-- Seed data for KinCare demo. Run with `pnpm db:seed`.
-- This script deletes existing demo rows and re-inserts them, so it is safe to run repeatedly.

DELETE FROM exports;
DELETE FROM assistance_sessions;
DELETE FROM health_logs;
DELETE FROM supermemory_facts;
DELETE FROM reminders;
DELETE FROM appointments;
DELETE FROM emails;
DELETE FROM patient_profiles;
DELETE FROM care_circles;
DELETE FROM actors;

-- Carer Sarah
INSERT INTO actors (id, email, name, role) VALUES (1, 'sarah.kincare@example.com', 'Sarah', 'carer');

-- Patients: Margaret, Harold, Doris
INSERT INTO actors (id, email, name, role) VALUES (2, 'margaret.chen@example.com', 'Margaret Chen', 'patient');
INSERT INTO actors (id, email, name, role) VALUES (3, 'harold.brown@example.com', 'Harold Brown', 'patient');
INSERT INTO actors (id, email, name, role) VALUES (4, 'doris.wilson@example.com', 'Doris Wilson', 'patient');

-- Clinician
INSERT INTO actors (id, email, name, role) VALUES (5, 'dr.patel@example.com', 'Dr. Patel', 'clinician');

-- Care circles
INSERT INTO care_circles (patient_id, carer_id, permission_level) VALUES (2, 1, 'full');
INSERT INTO care_circles (patient_id, carer_id, permission_level) VALUES (3, 1, 'full');
INSERT INTO care_circles (patient_id, carer_id, permission_level) VALUES (4, 1, 'manage');

-- Patient profiles
INSERT INTO patient_profiles (actor_id, fingerprint_summary, preferences, tier) VALUES
(2, 'Margaret: heart condition, lives alone, prefers morning calls, vegetarian, uses large text.', '{"fontSize":"large","language":"en","contactPreference":"morning"}', 'premium');
INSERT INTO patient_profiles (actor_id, fingerprint_summary, preferences, tier) VALUES
(3, 'Harold: diabetes type 2, forgetful with insulin, enjoys walking, hard of hearing.', '{"fontSize":"xlarge","language":"en","contactPreference":"afternoon"}', 'standard');
INSERT INTO patient_profiles (actor_id, fingerprint_summary, preferences, tier) VALUES
(4, 'Doris: mobility limited, regular physio, needs reminders for medication.', '{"fontSize":"large","language":"en","contactPreference":"evening"}', 'basic');

-- Reminders
INSERT INTO reminders (patient_id, type, title, details, due_at, completed) VALUES
(2, 'medication', 'Take Lisinopril', '1 tablet with breakfast', datetime('now', 'start of day', '+8 hours'), FALSE),
(2, 'visit', 'Cardiology appointment', 'St Marys Hospital, Cardiology Dept', datetime('now', '+1 day', '+10 hours'), FALSE),
(3, 'medication', 'Insulin injection', 'Before lunch', datetime('now', 'start of day', '+12 hours'), FALSE),
(4, 'diet', 'Drink water', 'One glass every 2 hours', datetime('now', '+2 hours'), FALSE);
