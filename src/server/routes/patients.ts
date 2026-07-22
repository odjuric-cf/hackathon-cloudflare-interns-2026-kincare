import { Hono } from 'hono';
import type { Bindings } from '../db';
import { requirePatientAccess } from '../auth';

const patients = new Hono<{ Bindings: Bindings }>();

patients.get('/:id/profile', async (c) => {
  const id = Number(c.req.param('id'));
  await requirePatientAccess(c, id);
  const row = await c.env.DB
    .prepare(
      `SELECT p.*, a.name, a.email
       FROM patient_profiles p
       JOIN actors a ON p.actor_id = a.id
       WHERE a.id = ?`
    )
    .bind(id)
    .first();
  if (!row) return c.notFound();
  return c.json(row);
});

patients.get('/:id/fingerprint', async (c) => {
  const id = Number(c.req.param('id'));
  await requirePatientAccess(c, id);
  const reminders = await c.env.DB
    .prepare('SELECT COUNT(*) as count FROM reminders WHERE patient_id = ?')
    .bind(id)
    .first();
  const logs = await c.env.DB
    .prepare('SELECT COUNT(*) as count FROM health_logs WHERE patient_id = ?')
    .bind(id)
    .first();
  const facts = await c.env.DB
    .prepare('SELECT COUNT(*) as count FROM supermemory_facts WHERE patient_id = ?')
    .bind(id)
    .first();
  const upcoming = await c.env.DB
    .prepare(
      `SELECT COUNT(*) as count FROM reminders
       WHERE patient_id = ? AND completed = FALSE AND due_at >= datetime('now')`
    )
    .bind(id)
    .first();
  return c.json({
    patient_id: id,
    reminders_total: reminders?.count ?? 0,
    health_logs_total: logs?.count ?? 0,
    facts_total: facts?.count ?? 0,
    upcoming_reminders: upcoming?.count ?? 0
  });
});

export default patients;
