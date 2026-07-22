import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

export interface PdfExportInput {
  name: string;
  fingerprint?: string;
  summary: string;
  facts: string[];
  logs: { symptom: string; severity: number; notes: string }[];
  reminders: { title: string; type: string; due_at: string; completed: boolean }[];
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length > maxChars && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [''];
}

export async function buildHealthSummaryPdf(input: PdfExportInput): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const margin = 50;
  const pageWidth = 595;
  const pageHeight = 842;
  const maxWidth = pageWidth - margin * 2;
  const bodySize = 11;
  const titleSize = 18;
  const headingSize = 13;
  const lineHeight = 16;

  let page = doc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;

  const ensureSpace = (needed: number) => {
    if (y - needed < margin) {
      page = doc.addPage([pageWidth, pageHeight]);
      y = pageHeight - margin;
    }
  };

  const drawLine = (text: string, size = bodySize, useBold = false) => {
    const f = useBold ? bold : font;
    const lines = wrapText(text, Math.floor(maxWidth / (size * 0.5)));
    for (const line of lines) {
      ensureSpace(lineHeight);
      page.drawText(line, {
        x: margin,
        y,
        size,
        font: f,
        color: rgb(0.1, 0.1, 0.1)
      });
      y -= lineHeight;
    }
  };

  const drawHeading = (text: string) => {
    y -= 8;
    ensureSpace(lineHeight + 4);
    page.drawText(text, {
      x: margin,
      y,
      size: headingSize,
      font: bold,
      color: rgb(0.1, 0.3, 0.55)
    });
    y -= lineHeight + 4;
  };

  drawLine('KinCare health summary', titleSize, true);
  y -= 4;
  drawLine(`Patient: ${input.name}`, bodySize + 1, true);
  drawLine(`Generated: ${new Date().toISOString()}`);
  if (input.fingerprint) {
    y -= 4;
    drawLine(input.fingerprint);
  }

  drawHeading('Clinical summary');
  for (const para of input.summary.split(/\n+/)) {
    drawLine(para);
    y -= 4;
  }

  drawHeading('Known facts');
  if (input.facts.length === 0) {
    drawLine('No stored facts.');
  } else {
    for (const fact of input.facts) {
      drawLine(`• ${fact}`);
    }
  }

  drawHeading('Recent health logs');
  if (input.logs.length === 0) {
    drawLine('No recent health logs.');
  } else {
    for (const log of input.logs) {
      drawLine(`• ${log.symptom} (severity ${log.severity}/10)`);
      if (log.notes) drawLine(`  ${log.notes}`);
    }
  }

  drawHeading('Reminders');
  if (input.reminders.length === 0) {
    drawLine('No reminders.');
  } else {
    for (const r of input.reminders) {
      const status = r.completed ? 'done' : 'open';
      drawLine(`• [${status}] ${r.title} (${r.type}) — due ${r.due_at}`);
    }
  }

  y -= 12;
  drawLine('Prepared by KinCare for clinician review.');

  return doc.save();
}
