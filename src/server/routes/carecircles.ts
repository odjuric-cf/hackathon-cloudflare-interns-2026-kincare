import { Hono } from 'hono';
import type { Bindings } from '../db';
import { requireCarerAccess } from '../auth';

const carecircles = new Hono<{ Bindings: Bindings }>();

carecircles.get('/', async (c) => {
  const { results } = await c.env.DB.prepare('SELECT * FROM care_circles').all();
  return c.json(results);
});

carecircles.get('/carer/:carerId', async (c) => {
  const carerId = Number(c.req.param('carerId'));
  await requireCarerAccess(c, carerId);
  const { results } = await c.env.DB
    .prepare(
      `SELECT cc.*, a.name as patient_name, a.email as patient_email
       FROM care_circles cc
       JOIN actors a ON cc.patient_id = a.id
       WHERE cc.carer_id = ?`
    )
    .bind(carerId)
    .all();
  return c.json(results);
});

export default carecircles;
