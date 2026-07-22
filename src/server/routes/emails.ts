import { Hono } from 'hono';
import type { Bindings } from '../db';
import { analyzeEmail } from '../ai';
import { requireActor, requirePatientAccess } from '../auth';

const emails = new Hono<{ Bindings: Bindings }>();

emails.get('/', async (c) => {
  await requireActor(c);
  const { results } = await c.env.DB.prepare('SELECT * FROM emails ORDER BY received_at DESC').all();
  return c.json(results);
});

emails.get('/patient/:patientId', async (c) => {
  const patientId = Number(c.req.param('patientId'));
  await requirePatientAccess(c, patientId);
  const { results } = await c.env.DB
    .prepare('SELECT * FROM emails WHERE patient_id = ? ORDER BY received_at DESC')
    .bind(patientId)
    .all();
  return c.json(results);
});

emails.post('/inbound', async (c) => {
  const body = await c.req.json<{
    patient_id: number;
    sender: string;
    subject: string;
    body: string;
  }>();
  await requirePatientAccess(c, body.patient_id);

  const analysis = await analyzeEmail(c.env, body, body.patient_id);

  const emailResult = await c.env.DB
    .prepare(
      'INSERT INTO emails (patient_id, sender, subject, body, suspicious, suspicious_reason, extracted_facts) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
    .bind(
      body.patient_id,
      body.sender,
      body.subject,
      body.body,
      analysis.suspicious,
      analysis.reason,
      JSON.stringify(analysis.facts)
    )
    .run();

  const emailId = emailResult.meta.last_row_id;

  for (const fact of analysis.facts) {
    await c.env.DB
      .prepare(
        'INSERT INTO supermemory_facts (patient_id, fact_type, fact_value, source_email_id) VALUES (?, ?, ?, ?)'
      )
      .bind(fact.patient_id, fact.fact_type, fact.fact_value, emailId)
      .run();
  }

  if (analysis.appointment) {
    const appointmentResult = await c.env.DB
      .prepare(
        'INSERT INTO appointments (patient_id, title, location, scheduled_at, source_email_id) VALUES (?, ?, ?, ?, ?)'
      )
      .bind(
        body.patient_id,
        analysis.appointment.title,
        analysis.appointment.location,
        analysis.appointment.scheduledAt,
        emailId
      )
      .run();

    await c.env.DB
      .prepare(
        'INSERT INTO reminders (patient_id, type, title, details, due_at) VALUES (?, ?, ?, ?, ?)'
      )
      .bind(
        body.patient_id,
        'meeting',
        analysis.appointment.title,
        `Location: ${analysis.appointment.location}`,
        analysis.appointment.scheduledAt
      )
      .run();

    // Simulated browser automation confirmation.
    const { runBrowserAutomation } = await import('../browser/mock');
    await runBrowserAutomation(c.env, {
      url: 'https://booking.example.com/cardiology',
      patientId: body.patient_id,
      appointmentTitle: analysis.appointment.title,
      scheduledAt: analysis.appointment.scheduledAt
    });

    console.log(`[email] created appointment ${appointmentResult.meta.last_row_id} for patient ${body.patient_id}`);
  }

  return c.json({
    email_id: emailId,
    suspicious: analysis.suspicious,
    reason: analysis.reason,
    facts_extracted: analysis.facts.length,
    appointment_created: !!analysis.appointment
  });
});

export default emails;
