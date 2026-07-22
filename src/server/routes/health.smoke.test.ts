import { describe, expect, it } from 'vitest';
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';

function buildSmokeApp() {
  const app = new Hono();
  app.get('/api/health', (c) => c.json({ ok: true }));
  app.onError((err, c) => {
    if (err instanceof HTTPException) {
      return c.json({ error: err.message || 'Request failed' }, err.status);
    }
    return c.json({ error: 'Internal server error' }, 500);
  });
  app.notFound((c) => c.json({ error: 'Not found' }, 404));
  return app;
}

describe('API smoke tests', () => {
  it('GET /api/health returns ok', async () => {
    const app = buildSmokeApp();
    const res = await app.request('/api/health');
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ ok: true });
  });

  it('unknown API path returns structured 404', async () => {
    const app = buildSmokeApp();
    const res = await app.request('/api/does-not-exist');
    expect(res.status).toBe(404);
    await expect(res.json()).resolves.toEqual({ error: 'Not found' });
  });

  it('HTTPException becomes structured error JSON', async () => {
    const app = buildSmokeApp();
    app.get('/api/boom', () => {
      throw new HTTPException(403, { message: 'Forbidden actor' });
    });
    const res = await app.request('/api/boom');
    expect(res.status).toBe(403);
    await expect(res.json()).resolves.toEqual({ error: 'Forbidden actor' });
  });
});
