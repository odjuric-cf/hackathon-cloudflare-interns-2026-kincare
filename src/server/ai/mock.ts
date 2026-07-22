import type { Email, SupermemoryFact } from '../../types';

export interface ParsedEmail {
  suspicious: boolean;
  reason: string;
  facts: SupermemoryFact[];
  appointment: {
    title: string;
    location: string;
    scheduledAt: string;
  } | null;
}

export async function analyzeEmail(
  _env: unknown,
  email: Pick<Email, 'patient_id' | 'sender' | 'subject' | 'body'>,
  patientId: number
): Promise<ParsedEmail> {
  const body = `${email.subject} ${email.body}`.toLowerCase();

  const suspiciousPatterns = [
    'urgent verify',
    'click here',
    'suspended',
    'bank details',
    'password',
    'winner',
    'lottery',
    'free gift'
  ];

  const isSuspicious = suspiciousPatterns.some((p) => body.includes(p));

  const result: ParsedEmail = {
    suspicious: isSuspicious,
    reason: isSuspicious
      ? 'Email contains common phishing indicators (urgent language, suspicious links, or requests for sensitive data).'
      : 'No suspicious patterns detected; sender and content appear consistent with expected healthcare communications.',
    facts: [],
    appointment: null
  };

  if (!isSuspicious) {
    if (body.includes('cardiology')) {
      result.facts.push({
        patient_id: patientId,
        fact_type: 'specialist',
        fact_value: 'Patient sees a cardiologist regularly.',
        source_email_id: null,
        created_at: new Date().toISOString()
      } as SupermemoryFact);
      result.appointment = {
        title: 'Cardiology follow-up',
        location: 'St Marys Hospital, Cardiology Dept',
        scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
      };
    }
    if (body.includes('insulin') || body.includes('diabetes')) {
      result.facts.push({
        patient_id: patientId,
        fact_type: 'condition',
        fact_value: 'Diabetes management is part of care plan.',
        source_email_id: null,
        created_at: new Date().toISOString()
      } as SupermemoryFact);
    }
    if (body.includes('vegetarian')) {
      result.facts.push({
        patient_id: patientId,
        fact_type: 'diet',
        fact_value: 'Patient follows a vegetarian diet.',
        source_email_id: null,
        created_at: new Date().toISOString()
      } as SupermemoryFact);
    }
    if (result.facts.length === 0) {
      result.facts.push({
        patient_id: patientId,
        fact_type: 'note',
        fact_value: 'Email reviewed; no actionable facts extracted.',
        source_email_id: null,
        created_at: new Date().toISOString()
      } as SupermemoryFact);
    }
  }

  return result;
}

export async function assistForm(
  _env: unknown,
  patientFacts: string[],
  formName: string
): Promise<string> {
  const facts = patientFacts.join(' ');
  return `Completed ${formName} using known patient facts:\n${facts}\n\n[This is a mocked form output for demo purposes.]`;
}

export async function summarizeHealth(
  _env: unknown,
  profile: { name: string; facts: string[]; logs: { symptom: string; severity: number; notes: string }[] }
): Promise<string> {
  const facts = profile.facts.length ? `- ${profile.facts.join('\n- ')}` : 'No stored facts.';
  const logs = profile.logs.length ? profile.logs.map((l) => `- ${l.symptom} (severity ${l.severity}/10): ${l.notes}`).join('\n') : 'No recent health logs.';
  return `Health summary for ${profile.name}\n\nKnown facts:\n${facts}\n\nRecent logs:\n${logs}\n\nPrepared by KinCare for clinician review.`;
}
