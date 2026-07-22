import { Hono } from 'hono';
import type { Bindings } from '../db';

const supermemory = new Hono<{ Bindings: Bindings }>();

supermemory.get('/patient/:patientId', async (c) => {
  const patientId = Number(c.req.param('patientId'));
  const { results } = await c.env.DB
    .prepare('SELECT * FROM supermemory_facts WHERE patient_id = ? ORDER BY created_at DESC')
    .bind(patientId)
    .all();
  return c.json(results);
});

export default supermemory;
