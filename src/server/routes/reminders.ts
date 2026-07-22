import { Hono } from 'hono';
import type { Bindings } from '../db';

const reminders = new Hono<{ Bindings: Bindings }>();

reminders.get('/patient/:patientId', async (c) => {
  const patientId = Number(c.req.param('patientId'));
  const { results } = await c.env.DB
    .prepare('SELECT * FROM reminders WHERE patient_id = ? ORDER BY due_at')
    .bind(patientId)
    .all();
  return c.json(results);
});

reminders.post('/', async (c) => {
  const body = await c.req.json<{ patient_id: number; type: string; title: string; details?: string; due_at?: string }>();
  const { success } = await c.env.DB
    .prepare(
      'INSERT INTO reminders (patient_id, type, title, details, due_at) VALUES (?, ?, ?, ?, ?)'
    )
    .bind(body.patient_id, body.type, body.title, body.details ?? null, body.due_at ?? null)
    .run();
  return c.json({ ok: success });
});

reminders.post('/:id/complete', async (c) => {
  const id = Number(c.req.param('id'));
  const { success } = await c.env.DB
    .prepare('UPDATE reminders SET completed = TRUE WHERE id = ?')
    .bind(id)
    .run();
  return c.json({ ok: success });
});

export default reminders;
