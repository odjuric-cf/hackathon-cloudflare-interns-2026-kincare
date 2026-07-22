import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { Bindings } from '../db';
import { requireActor, requirePatientAccess } from '../auth';
import { chatWithAssistant } from '../ai';

const chat = new Hono<{ Bindings: Bindings }>();

interface ChatBody {
  messages?: { role: 'user' | 'assistant' | 'system'; content: string }[];
  patient_id?: number;
}

chat.post('/', async (c) => {
  const actor = await requireActor(c);
  const body = await c.req.json<ChatBody>().catch(() => ({} as ChatBody));
  const messages = Array.isArray(body.messages) ? body.messages : [];

  if (messages.length === 0) {
    throw new HTTPException(400, { message: 'messages array is required' });
  }

  const cleaned = messages
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content.trim() }))
    .filter((m) => m.content.length > 0)
    .slice(-20);

  if (cleaned.length === 0) {
    throw new HTTPException(400, { message: 'At least one non-empty user/assistant message is required' });
  }

  let contextBits: string[] = [`You are speaking with ${actor.name} (${actor.role}).`];

  if (typeof body.patient_id === 'number' && !Number.isNaN(body.patient_id)) {
    await requirePatientAccess(c, body.patient_id);
    const profile = await c.env.DB
      .prepare(
        `SELECT a.name, p.fingerprint_summary, p.preferences
         FROM actors a
         JOIN patient_profiles p ON a.id = p.actor_id
         WHERE a.id = ?`
      )
      .bind(body.patient_id)
      .first<{ name: string; fingerprint_summary: string; preferences: string }>();

    const facts = await c.env.DB
      .prepare('SELECT fact_value FROM supermemory_facts WHERE patient_id = ? LIMIT 10')
      .bind(body.patient_id)
      .all<{ fact_value: string }>();

    const reminders = await c.env.DB
      .prepare(
        `SELECT title, type, due_at, completed FROM reminders
         WHERE patient_id = ? AND completed = FALSE
         ORDER BY due_at ASC LIMIT 8`
      )
      .bind(body.patient_id)
      .all<{ title: string; type: string; due_at: string; completed: number }>();

    if (profile) {
      contextBits.push(`Patient context for ${profile.name}: ${profile.fingerprint_summary}`);
      contextBits.push(`Preferences: ${profile.preferences}`);
    }
    const factList = (facts.results ?? []).map((f) => f.fact_value);
    if (factList.length) contextBits.push(`Known facts:\n- ${factList.join('\n- ')}`);
    const reminderList = (reminders.results ?? []).map(
      (r) => `${r.title} (${r.type}) due ${r.due_at}`
    );
    if (reminderList.length) contextBits.push(`Open reminders:\n- ${reminderList.join('\n- ')}`);
  }

  const reply = await chatWithAssistant(c.env, cleaned, contextBits.join('\n\n'));
  return c.json({ reply });
});

export default chat;
