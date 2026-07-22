import { Hono } from 'hono';
import type { Bindings } from '../db';
import { summarizeHealth } from '../ai';
import { requirePatientAccess } from '../auth';
import { buildHealthSummaryPdf } from '../pdf';

const exportsRoute = new Hono<{ Bindings: Bindings }>();

exportsRoute.post('/:patientId', async (c) => {
  const patientId = Number(c.req.param('patientId'));
  await requirePatientAccess(c, patientId);
  const body = await c.req.json<{ format?: 'pdf' | 'json' }>().catch(() => ({} as { format?: 'pdf' | 'json' }));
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

  const reminders = await c.env.DB
    .prepare(
      `SELECT title, type, due_at, completed FROM reminders
       WHERE patient_id = ? ORDER BY due_at ASC LIMIT 20`
    )
    .bind(patientId)
    .all<{ title: string; type: string; due_at: string; completed: number | boolean }>();

  const factValues = (facts.results ?? []).map((f) => f.fact_value);
  const logRows = logs.results ?? [];
  const reminderRows = (reminders.results ?? []).map((r) => ({
    title: r.title,
    type: r.type,
    due_at: r.due_at,
    completed: Boolean(r.completed)
  }));

  const summary = await summarizeHealth(c.env, {
    name: profile.name,
    facts: factValues,
    logs: logRows
  });

  if (format === 'pdf') {
    const pdfBytes = await buildHealthSummaryPdf({
      name: profile.name,
      fingerprint: profile.fingerprint_summary,
      summary,
      facts: factValues,
      logs: logRows,
      reminders: reminderRows
    });
    const key = `exports/${patientId}-${Date.now()}.pdf`;
    await c.env.EXPORTS.put(key, pdfBytes, {
      httpMetadata: { contentType: 'application/pdf' }
    });
    await c.env.DB
      .prepare('INSERT INTO exports (patient_id, format, key) VALUES (?, ?, ?)')
      .bind(patientId, format, key)
      .run();

    return new Response(pdfBytes.buffer as ArrayBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="kincare-${patientId}-summary.pdf"`,
        'X-Export-Key': key
      }
    });
  }

  const key = `exports/${patientId}-${Date.now()}.json`;
  const payload = JSON.stringify(
    {
      patient: profile.name,
      fingerprint: profile.fingerprint_summary,
      summary,
      facts: factValues,
      logs: logRows,
      reminders: reminderRows
    },
    null,
    2
  );
  await c.env.EXPORTS.put(key, payload, {
    httpMetadata: { contentType: 'application/json' }
  });
  await c.env.DB
    .prepare('INSERT INTO exports (patient_id, format, key) VALUES (?, ?, ?)')
    .bind(patientId, format, key)
    .run();

  return c.json({ key, summary, format });
});

exportsRoute.get('/file', async (c) => {
  const key = c.req.query('key');
  if (!key || !key.startsWith('exports/')) {
    return c.json({ error: 'Invalid export key' }, 400);
  }
  const object = await c.env.EXPORTS.get(key);
  if (!object) return c.notFound();
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('etag', object.httpEtag);
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', key.endsWith('.pdf') ? 'application/pdf' : 'application/json');
  }
  return new Response(object.body, { headers });
});

export default exportsRoute;
