import { Hono } from 'hono';
import type { Bindings } from '../db';
import { requirePatientAccess } from '../auth';

const appointments = new Hono<{ Bindings: Bindings }>();

appointments.get('/patient/:patientId', async (c) => {
  const patientId = Number(c.req.param('patientId'));
  await requirePatientAccess(c, patientId);
  const { results } = await c.env.DB
    .prepare('SELECT * FROM appointments WHERE patient_id = ? ORDER BY scheduled_at')
    .bind(patientId)
    .all();
  return c.json(results);
});

appointments.post('/', async (c) => {
  const body = await c.req.json<{
    patient_id: number;
    title: string;
    location?: string;
    scheduled_at: string;
    source_email_id?: number;
  }>();
  await requirePatientAccess(c, body.patient_id);
  const { success } = await c.env.DB
    .prepare(
      'INSERT INTO appointments (patient_id, title, location, scheduled_at, source_email_id) VALUES (?, ?, ?, ?, ?)'
    )
    .bind(
      body.patient_id,
      body.title,
      body.location ?? null,
      body.scheduled_at,
      body.source_email_id ?? null
    )
    .run();
  return c.json({ ok: success });
});

export default appointments;
