-- KinCare D1 initial schema

CREATE TABLE IF NOT EXISTS actors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('patient', 'carer', 'clinician')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS care_circles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  patient_id INTEGER NOT NULL REFERENCES actors(id),
  carer_id INTEGER NOT NULL REFERENCES actors(id),
  permission_level TEXT NOT NULL CHECK(permission_level IN ('view', 'manage', 'full')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS patient_profiles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_id INTEGER UNIQUE NOT NULL REFERENCES actors(id),
  fingerprint_summary TEXT,
  preferences TEXT,
  tier TEXT DEFAULT 'basic' CHECK(tier IN ('basic', 'standard', 'premium')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS reminders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  patient_id INTEGER NOT NULL REFERENCES actors(id),
  type TEXT NOT NULL CHECK(type IN ('medication', 'meeting', 'visit', 'diet')),
  title TEXT NOT NULL,
  details TEXT,
  due_at DATETIME,
  completed BOOLEAN DEFAULT FALSE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS appointments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  patient_id INTEGER NOT NULL REFERENCES actors(id),
  title TEXT NOT NULL,
  location TEXT,
  scheduled_at DATETIME NOT NULL,
  source_email_id INTEGER REFERENCES emails(id),
  status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'confirmed', 'cancelled')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS emails (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  patient_id INTEGER REFERENCES actors(id),
  sender TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  received_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  suspicious BOOLEAN,
  suspicious_reason TEXT,
  extracted_facts TEXT
);

CREATE TABLE IF NOT EXISTS health_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  patient_id INTEGER NOT NULL REFERENCES actors(id),
  symptom TEXT NOT NULL,
  severity INTEGER CHECK(severity BETWEEN 1 AND 10),
  notes TEXT,
  recording_key TEXT,
  recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS supermemory_facts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  patient_id INTEGER NOT NULL REFERENCES actors(id),
  fact_type TEXT NOT NULL,
  fact_value TEXT NOT NULL,
  source_email_id INTEGER REFERENCES emails(id),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS assistance_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  patient_id INTEGER NOT NULL REFERENCES actors(id),
  form_name TEXT NOT NULL,
  transcript TEXT,
  generated_output TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS exports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  patient_id INTEGER NOT NULL REFERENCES actors(id),
  format TEXT NOT NULL CHECK(format IN ('pdf', 'json')),
  key TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
