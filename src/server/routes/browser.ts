import { Hono } from 'hono';
import type { Bindings } from '../db';
import { runBrowserAutomation } from '../browser/mock';
import { requirePatientAccess } from '../auth';

const browser = new Hono<{ Bindings: Bindings }>();

browser.post('/run', async (c) => {
  const body = await c.req.json<{
    patient_id: number;
    url: string;
    appointment_title: string;
    scheduled_at: string;
  }>();
  await requirePatientAccess(c, body.patient_id);

  const result = await runBrowserAutomation(c.env, {
    url: body.url,
    patientId: body.patient_id,
    appointmentTitle: body.appointment_title,
    scheduledAt: body.scheduled_at
  });

  if (result.success) {
    await c.env.DB
      .prepare(
        'INSERT INTO appointments (patient_id, title, location, scheduled_at, status) VALUES (?, ?, ?, ?, ?)'
      )
      .bind(
        body.patient_id,
        body.appointment_title,
        body.url,
        body.scheduled_at,
        'confirmed'
      )
      .run();
  }

  return c.json(result);
});

export default browser;
