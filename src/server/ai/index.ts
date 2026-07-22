import type { Bindings } from '../db';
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

const MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast' as const;

function isAiAvailable(env: Bindings): boolean {
  return typeof env.AI?.run === 'function';
}

function extractResponse(output: unknown): string | null {
  if (typeof output === 'string') return output.trim();
  if (output && typeof output === 'object') {
    const candidate = (output as Record<string, unknown>).response;
    if (typeof candidate === 'string') return candidate.trim();
  }
  return null;
}

function extractJsonObject(text: string): string {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start !== -1 && end > start) return text.slice(start, end + 1);
  return text;
}

function cleanAndParseJson(text: string): unknown {
  const cleaned = text
    .replace(/^\s*```(?:json)?\s*/i, '')
    .replace(/\s*```\s*$/i, '');
  try {
    return JSON.parse(extractJsonObject(cleaned));
  } catch {
    return null;
  }
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

interface AiEmailFact {
  fact_type: string;
  fact_value: string;
}

interface AiEmailAppointment {
  title: string;
  location: string;
  scheduledAt: string;
}

interface AiEmailAnalysis {
  suspicious: boolean;
  reason: string;
  facts: AiEmailFact[];
  appointment: AiEmailAppointment | null;
}

function isFacts(value: unknown): value is AiEmailFact[] {
  return Array.isArray(value) && value.every((f) => f && typeof f === 'object' && isNonEmptyString(f.fact_type) && isNonEmptyString(f.fact_value));
}

function isAppointment(value: unknown): value is AiEmailAppointment {
  return (
    !!value &&
    typeof value === 'object' &&
    isNonEmptyString((value as AiEmailAppointment).title) &&
    isNonEmptyString((value as AiEmailAppointment).location) &&
    isNonEmptyString((value as AiEmailAppointment).scheduledAt) &&
    !Number.isNaN(Date.parse((value as AiEmailAppointment).scheduledAt))
  );
}

function isAiEmailAnalysis(value: unknown): value is AiEmailAnalysis {
  return (
    !!value &&
    typeof value === 'object' &&
    typeof (value as AiEmailAnalysis).suspicious === 'boolean' &&
    isNonEmptyString((value as AiEmailAnalysis).reason) &&
    isFacts((value as AiEmailAnalysis).facts) &&
    ((value as AiEmailAnalysis).appointment === null || isAppointment((value as AiEmailAnalysis).appointment))
  );
}

async function runAiText(env: Bindings, system: string, user: string, maxTokens = 1024): Promise<string | null> {
  if (!isAiAvailable(env)) return null;

  try {
    const output: unknown = await env.AI.run(MODEL, {
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user }
      ],
      max_tokens: maxTokens,
      temperature: 0.2
    });
    return extractResponse(output);
  } catch (err) {
    console.error('[ai] text generation failed, falling back:', err);
    return null;
  }
}

async function runAiJson(env: Bindings, system: string, user: string): Promise<unknown> {
  if (!isAiAvailable(env)) return null;

  try {
    const output: unknown = await env.AI.run(MODEL, {
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user }
      ],
      response_format: { type: 'json_object' },
      max_tokens: 1024,
      temperature: 0.2
    });
    const text = extractResponse(output);
    if (!text) return null;
    return cleanAndParseJson(text);
  } catch (err) {
    console.error('[ai] json generation failed, falling back:', err);
    return null;
  }
}

async function analyzeWithAi(
  env: Bindings,
  email: Pick<Email, 'sender' | 'subject' | 'body'>,
  patientId: number
): Promise<ParsedEmail | null> {
  const system =
    'You are a medical email triage assistant. Analyze the inbound email and return a single JSON object with exactly these keys: suspicious (boolean), reason (string), facts (array of {fact_type: string, fact_value: string}), appointment ({title: string, location: string, scheduledAt: string} or null). scheduledAt must be a valid ISO 8601 timestamp. Do not wrap the JSON in markdown.';
  const user = `From: ${email.sender}\nSubject: ${email.subject}\n\n${email.body}`;

  const parsed = await runAiJson(env, system, user);
  if (!isAiEmailAnalysis(parsed)) return null;

  const facts: SupermemoryFact[] = parsed.facts.map((fact) => ({
    patient_id: patientId,
    fact_type: fact.fact_type,
    fact_value: fact.fact_value,
    source_email_id: null,
    created_at: new Date().toISOString()
  })) as SupermemoryFact[];

  if (facts.length === 0 && !parsed.suspicious) {
    facts.push({
      patient_id: patientId,
      fact_type: 'note',
      fact_value: 'Email reviewed; no actionable facts extracted.',
      source_email_id: null,
      created_at: new Date().toISOString()
    } as SupermemoryFact);
  }

  return {
    suspicious: parsed.suspicious,
    reason: parsed.reason,
    facts,
    appointment: parsed.appointment
      ? {
          title: parsed.appointment.title,
          location: parsed.appointment.location,
          scheduledAt: new Date(parsed.appointment.scheduledAt).toISOString()
        }
      : null
  };
}

async function analyzeWithMock(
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

export async function analyzeEmail(
  env: Bindings,
  email: Pick<Email, 'patient_id' | 'sender' | 'subject' | 'body'>,
  patientId: number
): Promise<ParsedEmail> {
  const ai = await analyzeWithAi(env, email, patientId);
  if (ai) return ai;
  return analyzeWithMock(email, patientId);
}

export async function assistForm(
  env: Bindings,
  patientFacts: string[],
  formName: string,
  transcript?: string
): Promise<string> {
  const system =
    'You are a healthcare form completion assistant. Use the supplied patient facts and any transcript to generate a helpful, accurate completed form. Keep the output concise and professional.';
  const user = `Form: ${formName}\n\nKnown patient facts:\n${patientFacts.join('\n') || 'None'}${
    transcript ? `\n\nTranscript:\n${transcript}` : ''
  }`;

  const generated = await runAiText(env, system, user);
  if (generated) return generated;

  const facts = patientFacts.join('\n');
  return `Completed ${formName} using known patient facts:\n${facts}\n\n[AI fallback used for demo purposes.]`;
}

export async function summarizeHealth(
  env: Bindings,
  profile: {
    name: string;
    facts: string[];
    logs: { symptom: string; severity: number; notes: string }[];
  }
): Promise<string> {
  const system =
    'You are a clinical summary assistant. Summarize the patient facts and recent health logs into a concise, professional summary suitable for clinician review.';
  const logs = profile.logs.length
    ? profile.logs.map((l) => `- ${l.symptom} (severity ${l.severity}/10): ${l.notes}`).join('\n')
    : 'No recent health logs.';
  const user = `Patient: ${profile.name}\n\nKnown facts:\n${profile.facts.join('\n') || 'No stored facts.'}\n\nRecent logs:\n${logs}`;

  const summary = await runAiText(env, system, user);
  if (summary) return summary;

  const facts = profile.facts.length ? `- ${profile.facts.join('\n- ')}` : 'No stored facts.';
  return `Health summary for ${profile.name}\n\nKnown facts:\n${facts}\n\nRecent logs:\n${logs}\n\nPrepared by KinCare for clinician review.`;
}

export async function chatWithAssistant(
  env: Bindings,
  messages: { role: 'user' | 'assistant'; content: string }[],
  context: string
): Promise<string> {
  const system = [
    'You are KinCare Assistant, a helpful care companion for older adults and their carers.',
    'Be warm, clear, and concise. Use plain language and short paragraphs.',
    'You are not a doctor. Do not diagnose. Encourage professional medical help for urgent symptoms.',
    'Use any provided patient context when answering.',
    context ? `Context:\n${context}` : ''
  ]
    .filter(Boolean)
    .join('\n\n');

  if (isAiAvailable(env)) {
    try {
      const output: unknown = await env.AI.run(MODEL, {
        messages: [{ role: 'system', content: system }, ...messages],
        max_tokens: 512,
        temperature: 0.4
      });
      const reply = extractResponse(output);
      if (reply) return reply;
    } catch (err) {
      console.error('[ai] chat failed, falling back:', err);
    }
  }

  const lastUser = [...messages].reverse().find((m) => m.role === 'user')?.content ?? '';
  const lower = lastUser.toLowerCase();
  if (lower.includes('remind')) {
    return 'I can help with reminders. Open the patient page to see today’s tasks, or ask your carer to add one from the dashboard.';
  }
  if (lower.includes('pain') || lower.includes('symptom')) {
    return 'Sorry you are not feeling well. Please log the symptom in Health Log, and contact a clinician if it is severe or sudden.';
  }
  if (lower.includes('email') || lower.includes('phish')) {
    return 'If an email looks urgent or asks for passwords or bank details, mark it as suspicious and show a carer before clicking any links.';
  }
  return `Thanks for your message. Workers AI is unavailable right now, so here is a quick tip: use the patient page for reminders and health logs, and Export if you need a summary for a clinician.\n\nYou asked: "${lastUser}"`;
}
