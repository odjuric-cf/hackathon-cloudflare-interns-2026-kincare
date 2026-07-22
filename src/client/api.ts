const API_BASE = '';

function getActorId(): number | null {
  const stored = localStorage.getItem('kincare_actor');
  if (!stored) return null;
  try {
    return (JSON.parse(stored) as { id: number }).id;
  } catch {
    return null;
  }
}

function authHeaders(): HeadersInit {
  const actorId = getActorId();
  return actorId ? { 'X-Actor-Id': String(actorId) } : {};
}

async function getErrorMessage(res: Response): Promise<string> {
  let message = `${res.status} ${res.statusText}`;
  try {
    const body = (await res.json()) as { error?: string; message?: string };
    message = body.error || body.message || message;
  } catch {
    // keep default status message
  }
  return message;
}

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { ...authHeaders(), 'Content-Type': 'application/json', ...init?.headers },
    ...init
  });
  if (!res.ok) throw new Error(await getErrorMessage(res));
  return res.json() as Promise<T>;
}

async function fetchRaw(path: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { ...authHeaders(), ...init?.headers },
    ...init
  });
  if (!res.ok) throw new Error(await getErrorMessage(res));
  return res;
}

export const api = {
  getActors: () => fetchJson<unknown[]>('/api/actors'),
  getActor: (id: number) => fetchJson<unknown>(`/api/actors/${id}`),
  getCareCircleForCarer: (carerId: number) =>
    fetchJson<unknown[]>(`/api/carecircles/carer/${carerId}`),
  getCarerAnalytics: (carerId: number) =>
    fetchJson<unknown>(`/api/carecircles/carer/${carerId}/analytics`),
  getProfile: (patientId: number) =>
    fetchJson<unknown>(`/api/patients/${patientId}/profile`),
  getFingerprint: (patientId: number) =>
    fetchJson<unknown>(`/api/patients/${patientId}/fingerprint`),
  getReminders: (patientId: number) =>
    fetchJson<unknown[]>(`/api/reminders/patient/${patientId}`),
  createReminder: (body: unknown) =>
    fetchJson('/api/reminders', { method: 'POST', body: JSON.stringify(body) }),
  completeReminder: (id: number) =>
    fetchJson(`/api/reminders/${id}/complete`, { method: 'POST' }),
  getHealthLogs: (patientId: number) =>
    fetchJson<unknown[]>(`/api/healthlogs/patient/${patientId}`),
  createHealthLog: (body: unknown) =>
    fetchJson('/api/healthlogs', { method: 'POST', body: JSON.stringify(body) }),
  uploadRecording: (patientId: number, blob: Blob) =>
    fetchJson<{ key: string }>(`/api/healthlogs/recording?patientId=${patientId}`, {
      method: 'POST',
      body: blob,
      headers: { 'Content-Type': blob.type || 'audio/webm' }
    }),
  getRecordingUrl: (key: string) => `/api/healthlogs/recording?key=${encodeURIComponent(key)}`,
  getEmails: (patientId: number) =>
    fetchJson<unknown[]>(`/api/emails/patient/${patientId}`),
  sendInboundEmail: (body: unknown) =>
    fetchJson('/api/emails/inbound', { method: 'POST', body: JSON.stringify(body) }),
  getSupermemory: (patientId: number) =>
    fetchJson<unknown[]>(`/api/supermemory/patient/${patientId}`),
  assistForm: (body: unknown) =>
    fetchJson('/api/assistance', { method: 'POST', body: JSON.stringify(body) }),
  exportSummary: (patientId: number, format: 'pdf' | 'json' = 'json') =>
    fetchJson(`/api/exports/${patientId}`, { method: 'POST', body: JSON.stringify({ format }) }),
  exportSummaryPdf: async (patientId: number) => {
    const res = await fetchRaw(`/api/exports/${patientId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ format: 'pdf' })
    });
    return res.blob();
  },
  chat: (body: {
    messages: { role: 'user' | 'assistant'; content: string }[];
    patient_id?: number;
  }) => fetchJson<{ reply: string }>('/api/chat', { method: 'POST', body: JSON.stringify(body) })
};
