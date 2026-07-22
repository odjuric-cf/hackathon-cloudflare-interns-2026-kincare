export type ActorRole = 'patient' | 'carer' | 'clinician';

export interface Actor {
  id: number;
  email: string;
  name: string;
  role: ActorRole;
  created_at: string;
}

export interface CareCircle {
  id: number;
  patient_id: number;
  carer_id: number;
  permission_level: 'view' | 'manage' | 'full';
  created_at: string;
}

export interface PatientProfile {
  id: number;
  actor_id: number;
  fingerprint_summary: string;
  preferences: string;
  tier: 'basic' | 'standard' | 'premium';
  created_at: string;
  updated_at: string;
}

export type ReminderType = 'medication' | 'meeting' | 'visit' | 'diet';

export interface Reminder {
  id: number;
  patient_id: number;
  type: ReminderType;
  title: string;
  details: string;
  due_at: string;
  completed: boolean;
  created_at: string;
}

export interface Appointment {
  id: number;
  patient_id: number;
  title: string;
  location: string;
  scheduled_at: string;
  source_email_id: number | null;
  status: 'pending' | 'confirmed' | 'cancelled';
  created_at: string;
}

export interface HealthLog {
  id: number;
  patient_id: number;
  symptom: string;
  severity: number;
  notes: string;
  recording_key: string | null;
  recorded_at: string;
}

export interface Email {
  id: number;
  patient_id: number | null;
  sender: string;
  subject: string;
  body: string;
  received_at: string;
  suspicious: boolean | null;
  suspicious_reason: string | null;
  extracted_facts: string | null;
}

export interface SupermemoryFact {
  id: number;
  patient_id: number;
  fact_type: string;
  fact_value: string;
  source_email_id: number | null;
  created_at: string;
}

export interface AssistanceSession {
  id: number;
  patient_id: number;
  form_name: string;
  transcript: string;
  generated_output: string;
  created_at: string;
}

export interface Export {
  id: number;
  patient_id: number;
  format: 'pdf' | 'json';
  key: string;
  created_at: string;
}
