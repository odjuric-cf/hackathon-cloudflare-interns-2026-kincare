import { HTTPException } from 'hono/http-exception';
import type { Context } from 'hono';
import type { Bindings } from './db';

export interface Actor {
  id: number;
  email: string;
  name: string;
  role: 'patient' | 'carer' | 'clinician';
}

export async function getActor(c: Context<{ Bindings: Bindings }>): Promise<Actor | null> {
  const header = c.req.header('X-Actor-Id');
  if (!header) return null;
  const id = Number(header);
  if (Number.isNaN(id)) return null;
  return c.env.DB.prepare('SELECT * FROM actors WHERE id = ?').bind(id).first<Actor>();
}

export async function requireActor(c: Context<{ Bindings: Bindings }>): Promise<Actor> {
  const actor = await getActor(c);
  if (!actor) {
    throw new HTTPException(401, { message: 'Missing or invalid X-Actor-Id header' });
  }
  return actor;
}

export async function requirePatientAccess(
  c: Context<{ Bindings: Bindings }>,
  patientId: number
): Promise<Actor> {
  const actor = await requireActor(c);
  if (actor.id === patientId) return actor;
  if (actor.role === 'clinician') return actor;

  if (actor.role === 'carer') {
    const access = await c.env.DB
      .prepare('SELECT 1 FROM care_circles WHERE patient_id = ? AND carer_id = ?')
      .bind(patientId, actor.id)
      .first();
    if (access) return actor;
  }

  throw new HTTPException(403, { message: 'Forbidden' });
}

export async function requireCarerAccess(
  c: Context<{ Bindings: Bindings }>,
  carerId: number
): Promise<Actor> {
  const actor = await requireActor(c);
  if (actor.role === 'clinician') return actor;
  if (actor.id === carerId && actor.role === 'carer') return actor;
  throw new HTTPException(403, { message: 'Forbidden' });
}
