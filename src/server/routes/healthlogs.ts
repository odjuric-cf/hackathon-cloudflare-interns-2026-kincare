import { Hono } from 'hono';
import type { Bindings } from '../db';
import { requireActor, requirePatientAccess } from '../auth';

const healthlogs = new Hono<{ Bindings: Bindings }>();

healthlogs.get('/patient/:patientId', async (c) => {
  const patientId = Number(c.req.param('patientId'));
  await requirePatientAccess(c, patientId);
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
  await requirePatientAccess(c, body.patient_id);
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

healthlogs.post('/recording', async (c) => {
  const patientIdParam = c.req.query('patientId');
  if (!patientIdParam) {
    return c.json({ error: 'patientId query parameter is required' }, 400);
  }
  const patientId = Number(patientIdParam);
  if (Number.isNaN(patientId)) {
    return c.json({ error: 'patientId must be a number' }, 400);
  }
  await requirePatientAccess(c, patientId);

  const blob = await c.req.blob();
  if (blob.size === 0) {
    return c.json({ error: 'empty recording' }, 400);
  }

  const contentType = blob.type || 'audio/webm';
  const baseType = contentType.split(';')[0].trim();
  const extMap: Record<string, string> = {
    'audio/webm': '.webm',
    'audio/mp4': '.m4a',
    'audio/wav': '.wav',
    'audio/mpeg': '.mp3',
    'audio/ogg': '.ogg'
  };
  const ext = extMap[baseType] ?? '.webm';
  const key = `recordings/${patientId}/${crypto.randomUUID()}${ext}`;

  await c.env.RECORDINGS.put(key, blob, { httpMetadata: { contentType } });

  return c.json({ key });
});

healthlogs.get('/recording', async (c) => {
  await requireActor(c);
  const key = c.req.query('key');
  if (!key) {
    return c.json({ error: 'key query parameter is required' }, 400);
  }

  const object = await c.env.RECORDINGS.get(key);
  if (!object) {
    return c.notFound();
  }

  const contentType = object.httpMetadata?.contentType ?? 'audio/webm';
  return c.body(object.body as ReadableStream<Uint8Array>, 200, {
    'Content-Type': contentType,
    'Content-Length': String(object.size)
  });
});

export default healthlogs;
