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

interface AnalyticsRow {
  patient_id: number;
  patient_name: string;
  patient_email: string;
  permission_level: string;
  fingerprint_summary: string | null;
  upcoming_reminders: number;
  overdue_reminders: number;
  recent_logs_count: number;
  suspicious_emails_count: number;
  latest_health_log_json: string | null;
}

interface CareeAnalytics extends AnalyticsRow {
  latest_health_log: { symptom: string; severity: number; recorded_at: string } | null;
}

carecircles.get('/carer/:carerId/analytics', async (c) => {
  const carerId = Number(c.req.param('carerId'));
  const actor = await requireCarerAccess(c, carerId);
  const isClinician = actor.role === 'clinician';

  const { results } = isClinician
    ? await c.env.DB
        .prepare(
          `SELECT
            a.id AS patient_id,
            a.name AS patient_name,
            a.email AS patient_email,
            'full' AS permission_level,
            pp.fingerprint_summary,
            (SELECT COUNT(*) FROM reminders r
             WHERE r.patient_id = a.id AND r.completed = FALSE AND r.due_at >= datetime('now')) AS upcoming_reminders,
            (SELECT COUNT(*) FROM reminders r
             WHERE r.patient_id = a.id AND r.completed = FALSE AND r.due_at < datetime('now') AND r.due_at IS NOT NULL) AS overdue_reminders,
            (SELECT COUNT(*) FROM health_logs h
             WHERE h.patient_id = a.id AND h.recorded_at >= datetime('now', '-7 days')) AS recent_logs_count,
            (SELECT COUNT(*) FROM emails e
             WHERE e.patient_id = a.id AND e.suspicious = TRUE) AS suspicious_emails_count,
            (SELECT json_object('symptom', symptom, 'severity', severity, 'recorded_at', recorded_at)
             FROM health_logs h2
             WHERE h2.patient_id = a.id
             ORDER BY h2.recorded_at DESC
             LIMIT 1) AS latest_health_log_json
           FROM actors a
           LEFT JOIN patient_profiles pp ON pp.actor_id = a.id
           WHERE a.role = 'patient'`
        )
        .all()
    : await c.env.DB
        .prepare(
          `SELECT
            a.id AS patient_id,
            a.name AS patient_name,
            a.email AS patient_email,
            cc.permission_level,
            pp.fingerprint_summary,
            (SELECT COUNT(*) FROM reminders r
             WHERE r.patient_id = a.id AND r.completed = FALSE AND r.due_at >= datetime('now')) AS upcoming_reminders,
            (SELECT COUNT(*) FROM reminders r
             WHERE r.patient_id = a.id AND r.completed = FALSE AND r.due_at < datetime('now') AND r.due_at IS NOT NULL) AS overdue_reminders,
            (SELECT COUNT(*) FROM health_logs h
             WHERE h.patient_id = a.id AND h.recorded_at >= datetime('now', '-7 days')) AS recent_logs_count,
            (SELECT COUNT(*) FROM emails e
             WHERE e.patient_id = a.id AND e.suspicious = TRUE) AS suspicious_emails_count,
            (SELECT json_object('symptom', symptom, 'severity', severity, 'recorded_at', recorded_at)
             FROM health_logs h2
             WHERE h2.patient_id = a.id
             ORDER BY h2.recorded_at DESC
             LIMIT 1) AS latest_health_log_json
           FROM care_circles cc
           JOIN actors a ON cc.patient_id = a.id
           LEFT JOIN patient_profiles pp ON pp.actor_id = a.id
           WHERE cc.carer_id = ?`
        )
        .bind(carerId)
        .all();

  const carees = (results as unknown as AnalyticsRow[]).map((row) => {
    const latestRaw = row.latest_health_log_json;
    let latest_health_log: { symptom: string; severity: number; recorded_at: string } | null = null;
    if (typeof latestRaw === 'string' && latestRaw) {
      try {
        latest_health_log = JSON.parse(latestRaw) as NonNullable<typeof latest_health_log>;
      } catch {
        latest_health_log = null;
      }
    }
    return { ...row, latest_health_log } as CareeAnalytics;
  });

  const aggregates = carees.reduce(
    (acc, row) => {
      acc.total_carees += 1;
      acc.total_upcoming_reminders += Number(row.upcoming_reminders ?? 0);
      acc.total_overdue_reminders += Number(row.overdue_reminders ?? 0);
      acc.total_recent_logs += Number(row.recent_logs_count ?? 0);
      acc.total_suspicious_emails += Number(row.suspicious_emails_count ?? 0);
      return acc;
    },
    {
      total_carees: 0,
      total_upcoming_reminders: 0,
      total_overdue_reminders: 0,
      total_recent_logs: 0,
      total_suspicious_emails: 0
    }
  );

  const alerts = carees.flatMap((row) => {
    const items: {
      patient_id: number;
      patient_name: string;
      type: 'overdue' | 'suspicious';
      message: string;
    }[] = [];
    const overdue = Number(row.overdue_reminders ?? 0);
    if (overdue > 0) {
      items.push({
        patient_id: row.patient_id,
        patient_name: row.patient_name,
        type: 'overdue',
        message: `${overdue} overdue reminder${overdue === 1 ? '' : 's'}`
      });
    }
    const suspicious = Number(row.suspicious_emails_count ?? 0);
    if (suspicious > 0) {
      items.push({
        patient_id: row.patient_id,
        patient_name: row.patient_name,
        type: 'suspicious',
        message: `${suspicious} suspicious email${suspicious === 1 ? '' : 's'}`
      });
    }
    return items;
  });

  return c.json({ carees, aggregates, alerts });
});

export default carecircles;
