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

-- Actors
INSERT INTO actors (id, email, name, role) VALUES (1, 'sarah.kincare@example.com', 'Sarah Mitchell', 'carer');
INSERT INTO actors (id, email, name, role) VALUES (2, 'margaret.chen@example.com', 'Margaret Chen', 'patient');
INSERT INTO actors (id, email, name, role) VALUES (3, 'harold.brown@example.com', 'Harold Brown', 'patient');
INSERT INTO actors (id, email, name, role) VALUES (4, 'doris.wilson@example.com', 'Doris Wilson', 'patient');
INSERT INTO actors (id, email, name, role) VALUES (5, 'dr.patel@example.com', 'Dr. Anika Patel', 'clinician');

-- Care circles
INSERT INTO care_circles (patient_id, carer_id, permission_level) VALUES (2, 1, 'full');
INSERT INTO care_circles (patient_id, carer_id, permission_level) VALUES (3, 1, 'full');
INSERT INTO care_circles (patient_id, carer_id, permission_level) VALUES (4, 1, 'manage');

-- Patient profiles
INSERT INTO patient_profiles (actor_id, fingerprint_summary, preferences, tier) VALUES
(2, 'Margaret Chen (82): atrial fibrillation, lives alone in a ground-floor flat, vegetarian, prefers morning phone calls, uses large text, daughter checks in weekly.', '{"fontSize":"large","language":"en","contactPreference":"morning"}', 'premium');

INSERT INTO patient_profiles (actor_id, fingerprint_summary, preferences, tier) VALUES
(3, 'Harold Brown (78): type 2 diabetes, mild cognitive impairment, lives with his dog Biscuit, hard of hearing, enjoys short walks after lunch.', '{"fontSize":"xlarge","language":"en","contactPreference":"afternoon"}', 'standard');

INSERT INTO patient_profiles (actor_id, fingerprint_summary, preferences, tier) VALUES
(4, 'Doris Wilson (85): osteoarthritis in both knees, twice-weekly physiotherapy, widow, likes puzzles and afternoon TV, needs prompting for pain medication.', '{"fontSize":"large","language":"en","contactPreference":"evening"}', 'basic');

-- Appointments
INSERT INTO appointments (id, patient_id, title, location, scheduled_at, source_email_id, status, created_at) VALUES
(1, 2, 'Cardiology check-up', 'St Mary''s Hospital, Cardiology Dept', datetime('now', '+2 days', '+10 hours'), NULL, 'confirmed', datetime('now', '-2 days')),
(2, 3, 'Diabetes clinic review', 'Riverside Health Centre', datetime('now', '+5 days', '+14 hours'), NULL, 'confirmed', datetime('now', '-3 days')),
(3, 4, 'Physiotherapy session', 'Oak Street Physio', datetime('now', '+1 day', '+16 hours'), NULL, 'confirmed', datetime('now', '-1 days'));

-- Reminders: mix of upcoming, due today, and overdue so alerts fire
INSERT INTO reminders (patient_id, type, title, details, due_at, completed) VALUES
(2, 'medication', 'Take Lisinopril', '5 mg with breakfast and a full glass of water', datetime('now', 'start of day', '+8 hours'), FALSE),
(2, 'medication', 'Take Apixaban', 'Take with evening meal', datetime('now', 'start of day', '+18 hours'), FALSE),
(2, 'visit', 'Cardiology appointment', 'St Mary''s Hospital, Cardiology Dept. Bring medication list.', datetime('now', '+2 days', '+10 hours'), FALSE),
(2, 'diet', 'Weigh yourself', 'Record weight in the log if it changes by more than 1 kg', datetime('now', '-1 day', '+9 hours'), FALSE),

(3, 'medication', 'Insulin injection (Humalog)', '12 units 15 minutes before lunch', datetime('now', 'start of day', '+12 hours'), FALSE),
(3, 'medication', 'Metformin', '500 mg with dinner', datetime('now', 'start of day', '+18 hours'), FALSE),
(3, 'meeting', 'Blood sugar check', 'Test before and 2 hours after lunch, log the result', datetime('now', '-2 hours'), FALSE),
(3, 'diet', 'Afternoon walk', '15 minute walk with Biscuit, avoid icy paths', datetime('now', '+4 hours'), FALSE),

(4, 'medication', 'Paracetamol for pain', 'Two 500 mg tablets if needed, max 4 doses per day', datetime('now', 'start of day', '+8 hours'), FALSE),
(4, 'visit', 'Physiotherapy session', 'Oak Street Physio, bring supportive shoes', datetime('now', '+1 day', '+16 hours'), FALSE),
(4, 'diet', 'Protein snack after physio', 'Yogurt or a small handful of nuts', datetime('now', '+1 day', '+18 hours'), FALSE);

-- Emails: realistic inbound messages, one suspicious phishing attempt
INSERT INTO emails (id, patient_id, sender, subject, body, received_at, suspicious, suspicious_reason, extracted_facts) VALUES
(1, 2, 'appointments@stmarys.nhs.uk', 'Your cardiology appointment is confirmed', 'Dear Margaret, your cardiology appointment is confirmed for Thursday at 10:30 in Outpatients East. Please bring a list of current medications. St Mary''s Hospital.', datetime('now', '-2 days', '+9 hours'), FALSE, NULL, 'appointment confirmed for Thursday 10:30; bring medication list'),

(2, 3, 'surgery@riversidehc.nhs.uk', 'Diabetes clinic reminder', 'Dear Mr Brown, this is a reminder that your diabetes clinic review is next Tuesday at 2pm. Please bring your blood glucose diary. Riverside Health Centre.', datetime('now', '-1 days', '+11 hours'), FALSE, NULL, 'diabetes clinic next Tuesday 2pm; bring blood glucose diary'),

(3, 4, 'reception@oakstreetphysio.co.uk', 'Physio appointment tomorrow', 'Hi Doris, just confirming your physiotherapy session tomorrow at 4pm. Please arrive 10 minutes early. Oak Street Physio.', datetime('now', '-3 hours'), FALSE, NULL, 'physiotherapy tomorrow 4pm; arrive 10 minutes early'),

(4, 2, 'nhs.refund@gov-nhs-secure.org', 'URGENT: NHS refund owed', 'Dear patient, our records show you are owed GBP 384.72 for overpaid prescriptions. Click the link below and enter your bank details to receive the refund within 24 hours.', datetime('now', '-5 hours'), TRUE, 'Unofficial sender domain and requests bank details; classic phishing pattern', 'none - suspicious message ignored'),

(5, 3, 'harold.brown@example.com', 'Re: walk this afternoon', 'Sarah, I took Biscuit out but felt a bit dizzy after 10 minutes. Sat on the bench and it passed. Will mention it at clinic.', datetime('now', '-4 hours'), FALSE, NULL, 'felt dizzy during walk; symptom resolved after rest');

-- Health logs
INSERT INTO health_logs (patient_id, symptom, severity, notes, recording_key, recorded_at) VALUES
(2, 'Dizziness', 4, 'Felt light-headed getting out of bed. Lasted a few minutes.', NULL, datetime('now', '-2 days', '+7 hours')),
(2, 'Shortness of breath', 3, 'Slightly breathless climbing stairs, better after resting.', NULL, datetime('now', '-5 hours')),
(3, 'Hypoglycemia episode', 6, 'Shaky and sweaty before lunch. Ate a biscuit and felt better.', NULL, datetime('now', '-1 days', '+11 hours')),
(3, 'Foot discomfort', 2, 'Tingling in toes, no break in skin.', NULL, datetime('now', '-6 hours')),
(4, 'Knee stiffness', 5, 'Stiff after waking, improved after warm shower.', NULL, datetime('now', '-1 days', '+8 hours'));

-- Supermemory facts extracted from emails and logs
INSERT INTO supermemory_facts (patient_id, fact_type, fact_value, source_email_id, created_at) VALUES
(2, 'appointment', 'Cardiology appointment confirmed for Thursday 10:30 at St Mary''s', 1, datetime('now', '-2 days')),
(2, 'medication', 'Current heart medications include Lisinopril and Apixaban', NULL, datetime('now', '-2 days')),
(3, 'appointment', 'Diabetes clinic review next Tuesday at 2pm, bring glucose diary', 2, datetime('now', '-1 days')),
(3, 'symptom', 'Experienced dizziness during walk; resolved after rest', 5, datetime('now', '-4 hours')),
(4, 'appointment', 'Physiotherapy tomorrow at 4pm, arrive 10 minutes early', 3, datetime('now', '-3 hours')),
(4, 'preference', 'Enjoys puzzles and afternoon TV', NULL, datetime('now', '-7 days'));

-- Assistance sessions
INSERT INTO assistance_sessions (patient_id, form_name, transcript, generated_output, created_at) VALUES
(2, 'Blue Badge renewal', 'Margaret: I need to renew my Blue Badge. I have atrial fibrillation and get dizzy. Sarah: We can say you need close access to parking.', 'Margaret Chen has atrial fibrillation and experiences dizziness, making walking distances unsafe. She requires a Blue Badge for close parking.', datetime('now', '-4 days')),
(3, 'Diabetes annual review', 'Harold: My sugars have been up and down. I had a hypo yesterday. Dr Patel: We will review medication and foot check.', 'Mr Harold Brown reports variable blood glucose with a recent hypoglycaemic episode. Recommend medication review, foot inspection, and glucose diary.', datetime('now', '-2 days'));

-- Exports
INSERT INTO exports (patient_id, format, key, created_at) VALUES
(2, 'pdf', 'exports/margaret-summary-2026-07-22.pdf', datetime('now', '-1 days')),
(3, 'json', 'exports/harold-summary-2026-07-22.json', datetime('now', '-1 days'));
