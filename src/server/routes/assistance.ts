import { Hono } from 'hono';
import type { Bindings } from '../db';
import { assistForm } from '../ai';
import { requirePatientAccess } from '../auth';

const assistance = new Hono<{ Bindings: Bindings }>();

assistance.post('/', async (c) => {
  const body = await c.req.json<{ patient_id: number; form_name: string; transcript?: string }>();
  await requirePatientAccess(c, body.patient_id);

  const facts = await c.env.DB
    .prepare('SELECT fact_value FROM supermemory_facts WHERE patient_id = ?')
    .bind(body.patient_id)
    .all<{ fact_value: string }>();

  const generated = await assistForm(
    c.env,
    (facts.results ?? []).map((f) => f.fact_value),
    body.form_name,
    body.transcript
  );

  await c.env.DB
    .prepare(
      'INSERT INTO assistance_sessions (patient_id, form_name, transcript, generated_output) VALUES (?, ?, ?, ?)'
    )
    .bind(
      body.patient_id,
      body.form_name,
      body.transcript ?? '',
      generated
    )
    .run();

  return c.json({ form_name: body.form_name, output: generated });
});

export default assistance;
