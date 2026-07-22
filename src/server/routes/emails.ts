import { Hono } from 'hono';
import type { Bindings } from '../db';
import { requirePatientAccess } from '../auth';
import { InboundEmailError, processInboundEmail } from '../email-processor';

const emails = new Hono<{ Bindings: Bindings }>();

emails.get('/', async (c) => {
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
    patient_id?: number;
    sender?: string;
    recipient?: string;
    subject?: string;
    body?: string;
  }>();

  const patientId = body.patient_id;
  if (patientId !== undefined && patientId !== null) {
    await requirePatientAccess(c, patientId);
  }

  try {
    const result = await processInboundEmail(c.env, {
      patientId,
      sender: body.sender ?? '',
      recipient: body.recipient,
      subject: body.subject ?? '',
      body: body.body ?? ''
    });
    return c.json(result);
  } catch (err) {
    const status = err instanceof InboundEmailError ? 400 : 500;
    return c.json({ error: (err as Error).message }, status);
  }
});

// Demo endpoint that mirrors the shape of a Cloudflare Email Routing webhook payload.
// In production Cloudflare Email Routing invokes the Worker's `email` handler directly.
emails.post('/receive', async (c) => {
  const payload = await c.req.json<{
    from?: string;
    to?: string;
    subject?: string;
    text?: string;
    html?: string;
  }>();

  try {
    const result = await processInboundEmail(c.env, {
      sender: payload.from ?? '',
      recipient: payload.to ?? '',
      subject: payload.subject ?? '',
      body: payload.text ?? payload.html ?? ''
    });
    return c.json(result);
  } catch (err) {
    const status = err instanceof InboundEmailError ? 400 : 500;
    return c.json({ error: (err as Error).message }, status);
  }
});

export default emails;
