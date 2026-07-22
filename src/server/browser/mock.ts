export interface BrowserRunInput {
  url: string;
  patientId: number;
  appointmentTitle: string;
  scheduledAt: string;
}

export interface BrowserRunResult {
  success: boolean;
  confirmation: string;
  provider: string;
}

export async function runBrowserAutomation(
  _env: unknown,
  input: BrowserRunInput
): Promise<BrowserRunResult> {
  // Simulated browser run for demo purposes.
  console.log(`[mock browser] opening ${input.url} for patient ${input.patientId}`);
  return {
    success: true,
    confirmation: `AUTO-${Date.now()}`,
    provider: 'Mock Booking Provider'
  };
}
