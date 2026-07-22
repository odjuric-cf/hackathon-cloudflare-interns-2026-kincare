import { Hono } from 'hono';
import type { Bindings } from '../db';
import { summarizeHealth } from '../ai';
import { requirePatientAccess } from '../auth';

const exportsRoute = new Hono<{ Bindings: Bindings }>();

exportsRoute.post('/:patientId', async (c) => {
  const patientId = Number(c.req.param('patientId'));
  await requirePatientAccess(c, patientId);
  const body = await c.req.json<{ format?: 'pdf' | 'json' }>();
  const format = body.format ?? 'json';

  const profile = await c.env.DB
    .prepare(
      `SELECT a.name, p.fingerprint_summary
       FROM actors a
       JOIN patient_profiles p ON a.id = p.actor_id
       WHERE a.id = ?`
    )
    .bind(patientId)
    .first<{ name: string; fingerprint_summary: string }>();

  if (!profile) return c.notFound();

  const facts = await c.env.DB
    .prepare('SELECT fact_value FROM supermemory_facts WHERE patient_id = ?')
    .bind(patientId)
    .all<{ fact_value: string }>();

  const logs = await c.env.DB
    .prepare('SELECT symptom, severity, notes FROM health_logs WHERE patient_id = ? ORDER BY recorded_at DESC LIMIT 20')
    .bind(patientId)
    .all<{ symptom: string; severity: number; notes: string }>();

  const summary = await summarizeHealth(c.env, {
    name: profile.name,
    facts: (facts.results ?? []).map((f) => f.fact_value),
    logs: logs.results ?? []
  });

  const key = `exports/${patientId}-${Date.now()}.${format}`;
  await c.env.EXPORTS.put(key, summary);

  await c.env.DB
    .prepare('INSERT INTO exports (patient_id, format, key) VALUES (?, ?, ?)')
    .bind(patientId, format, key)
    .run();

  return c.json({ key, summary, format });
});

export default exportsRoute;
