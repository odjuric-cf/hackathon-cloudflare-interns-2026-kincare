import { Hono } from 'hono';
import type { Bindings } from '../db';

const healthlogs = new Hono<{ Bindings: Bindings }>();

healthlogs.get('/patient/:patientId', async (c) => {
  const patientId = Number(c.req.param('patientId'));
  const { results } = await c.env.DB
    .prepare('SELECT * FROM health_logs WHERE patient_id = ? ORDER BY recorded_at DESC')
    .bind(patientId)
    .all();
  return c.json(results);
});

healthlogs.post('/', async (c) => {
  const body = await c.req.json<{
    patient_id: number;
    symptom: string;
    severity: number;
    notes?: string;
    recording_key?: string;
  }>();
  const { success } = await c.env.DB
    .prepare(
      'INSERT INTO health_logs (patient_id, symptom, severity, notes, recording_key) VALUES (?, ?, ?, ?, ?)'
    )
    .bind(
      body.patient_id,
      body.symptom,
      body.severity,
      body.notes ?? null,
      body.recording_key ?? null
    )
    .run();
  return c.json({ ok: success });
});

export default healthlogs;
