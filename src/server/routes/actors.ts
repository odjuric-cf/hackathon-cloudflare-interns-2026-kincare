import { Hono } from 'hono';
import type { Bindings } from '../db';

const actors = new Hono<{ Bindings: Bindings }>();

actors.get('/', async (c) => {
  const { results } = await c.env.DB.prepare('SELECT * FROM actors').all();
  return c.json(results);
});

actors.get('/:id', async (c) => {
  const id = Number(c.req.param('id'));
  const row = await c.env.DB.prepare('SELECT * FROM actors WHERE id = ?').bind(id).first();
  if (!row) return c.notFound();
  return c.json(row);
});

export default actors;
