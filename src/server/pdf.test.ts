import { describe, expect, it } from 'vitest';
import { buildHealthSummaryPdf } from './pdf';

describe('buildHealthSummaryPdf', () => {
  it('returns a PDF with the expected header bytes', async () => {
    const bytes = await buildHealthSummaryPdf({
      name: 'Margaret Chen',
      fingerprint: 'Heart condition, prefers morning calls',
      summary: 'Stable overall with regular cardiology follow-up.',
      facts: ['Vegetarian diet', 'Takes Lisinopril'],
      logs: [{ symptom: 'fatigue', severity: 3, notes: 'Mild after walk' }],
      reminders: [
        {
          title: 'Take Lisinopril',
          type: 'medication',
          due_at: '2026-07-22T08:00:00.000Z',
          completed: false
        }
      ]
    });

    expect(bytes.byteLength).toBeGreaterThan(500);
    const header = String.fromCharCode(...bytes.slice(0, 5));
    expect(header).toBe('%PDF-');
  });
});
