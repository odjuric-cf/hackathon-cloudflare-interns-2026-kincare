import { Hono } from 'hono';
import { cors } from 'hono/cors';
import PostalMime from 'postal-mime';
import { HTTPException } from 'hono/http-exception';
import type { Bindings } from './db';
import type { ExportedHandler, ForwardableEmailMessage } from '@cloudflare/workers-types';
import { processInboundEmail } from './email-processor';
import actors from './routes/actors';
import carecircles from './routes/carecircles';
import patients from './routes/patients';
import reminders from './routes/reminders';
import appointments from './routes/appointments';
import healthlogs from './routes/healthlogs';
import emails from './routes/emails';
import supermemory from './routes/supermemory';
import assistance from './routes/assistance';
import browser from './routes/browser';
import exportsRoute from './routes/exports';
import chat from './routes/chat';

const app = new Hono<{ Bindings: Bindings }>();

app.use('*', cors());

app.route('/api/actors', actors);
app.route('/api/carecircles', carecircles);
app.route('/api/patients', patients);
app.route('/api/reminders', reminders);
app.route('/api/appointments', appointments);
app.route('/api/healthlogs', healthlogs);
app.route('/api/emails', emails);
app.route('/api/supermemory', supermemory);
app.route('/api/assistance', assistance);
app.route('/api/browser', browser);
app.route('/api/exports', exportsRoute);
app.route('/api/chat', chat);

app.get('/api/health', (c) => c.json({ ok: true }));

app.onError((err, c) => {
  if (err instanceof HTTPException) {
    return c.json({ error: err.message || 'Request failed' }, err.status);
  }
  console.error(err);
  return c.json({ error: 'Internal server error' }, 500);
});

app.notFound((c) => c.json({ error: 'Not found' }, 404));

// In production, the worker serves the built React SPA through the ASSETS binding.
// In development, Vite handles the client; this route is a fallback.
app.get('*', async (c) => {
  const url = new URL(c.req.url);
  if (url.pathname.startsWith('/api/')) {
    return c.notFound();
  }

  if (c.env.ASSETS) {
    const asset = await c.env.ASSETS.fetch(c.req.raw);
    if (asset.status !== 404) return asset;
  }

  return c.html(`<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>KinCare</title>
    <link rel="icon" type="image/x-icon" href="/favicon.ico" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/client/main.tsx"></script>
  </body>
</html>`);
});

async function handleEmail(message: ForwardableEmailMessage, env: Bindings) {
  try {
    const parsed = await PostalMime.parse(message.raw);
    const sender = parsed.from?.address ?? message.from;
    const recipient = parsed.to?.[0]?.address ?? message.to;
    const subject = parsed.subject ?? message.headers.get('subject') ?? '';
    const body = parsed.text ?? '';

    await processInboundEmail(env, {
      sender,
      recipient,
      subject,
      body
    });
  } catch (err) {
    console.error('[email] routing handler error:', err);
    message.setReject((err as Error).message);
  }
}

const worker = {
  fetch: app.fetch,
  email: handleEmail
};

export default worker;
