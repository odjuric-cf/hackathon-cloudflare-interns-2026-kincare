import { analyzeEmail } from './ai';
import type { Bindings } from './db';

export interface InboundEmailInput {
  sender: string;
  recipient?: string;
  subject: string;
  body: string;
  patientId?: number;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function isValidEmail(email: string): boolean {
  return EMAIL_RE.test(email);
}

export class InboundEmailError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InboundEmailError';
  }
}

export async function processInboundEmail(env: Bindings, input: InboundEmailInput) {
  const sender = input.sender.trim();
  const subject = input.subject.trim();
  const body = input.body.trim();
  const recipient = input.recipient?.trim();

  if (!sender) throw new InboundEmailError('Sender is required');
  if (!isValidEmail(sender)) throw new InboundEmailError(`Invalid sender email: ${sender}`);
  if (recipient && !isValidEmail(recipient)) {
    throw new InboundEmailError(`Invalid recipient email: ${recipient}`);
  }
  if (!subject) throw new InboundEmailError('Subject is required');
  if (!body) throw new InboundEmailError('Body is required');

  let patientId = input.patientId;
  if (patientId === undefined || patientId === null) {
    if (!recipient) throw new InboundEmailError('Either patient_id or a recipient email is required');
    const row = await env.DB
      .prepare("SELECT id FROM actors WHERE email = ? AND role = 'patient'")
      .bind(recipient)
      .first<{ id: number }>();
    if (!row) throw new InboundEmailError(`No patient found for recipient ${recipient}`);
    patientId = row.id;
  } else if (!Number.isInteger(patientId) || patientId <= 0) {
    throw new InboundEmailError('patient_id must be a positive integer');
  }

  const analysis = await analyzeEmail(env, { patient_id: patientId, sender, subject, body }, patientId);

  const emailResult = await env.DB
    .prepare(
      'INSERT INTO emails (patient_id, sender, subject, body, suspicious, suspicious_reason, extracted_facts) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
    .bind(
      patientId,
      sender,
      subject,
      body,
      analysis.suspicious,
      analysis.reason,
      JSON.stringify(analysis.facts)
    )
    .run();

  const emailId = emailResult.meta.last_row_id as number;

  for (const fact of analysis.facts) {
    await env.DB
      .prepare(
        'INSERT INTO supermemory_facts (patient_id, fact_type, fact_value, source_email_id) VALUES (?, ?, ?, ?)'
      )
      .bind(patientId, fact.fact_type, fact.fact_value, emailId)
      .run();
  }

  let appointmentCreated = false;
  if (analysis.appointment) {
    await env.DB
      .prepare(
        'INSERT INTO appointments (patient_id, title, location, scheduled_at, source_email_id) VALUES (?, ?, ?, ?, ?)'
      )
      .bind(
        patientId,
        analysis.appointment.title,
        analysis.appointment.location,
        analysis.appointment.scheduledAt,
        emailId
      )
      .run();

    await env.DB
      .prepare(
        'INSERT INTO reminders (patient_id, type, title, details, due_at) VALUES (?, ?, ?, ?, ?)'
      )
      .bind(
        patientId,
        'meeting',
        analysis.appointment.title,
        `Location: ${analysis.appointment.location}`,
        analysis.appointment.scheduledAt
      )
      .run();

    const { runBrowserAutomation } = await import('./browser/mock');
    await runBrowserAutomation(env, {
      url: 'https://booking.example.com/cardiology',
      patientId,
      appointmentTitle: analysis.appointment.title,
      scheduledAt: analysis.appointment.scheduledAt
    });

    appointmentCreated = true;
  }

  return {
    email_id: emailId,
    patient_id: patientId,
    suspicious: analysis.suspicious,
    reason: analysis.reason,
    facts_extracted: analysis.facts.length,
    appointment_created: appointmentCreated
  };
}
