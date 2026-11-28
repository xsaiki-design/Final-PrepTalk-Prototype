// Builds the PDF report for one test session. Loaded only when a report is made.
import { jsPDF } from 'jspdf';
import { autoTable } from 'jspdf-autotable';
import { TASKS, taskById } from './tasks.js';
import { sessionMetrics, formatDuration } from './metrics.js';

const FOREST = [31, 61, 51], TERRA = [169, 74, 46], INK = [31, 42, 36], MUTE = [95, 95, 88], LINE = [214, 208, 196], SUNK = [239, 234, 224];

// The built-in PDF font covers Western European text only; swap the few symbols the app uses.
const when = (iso) => new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const pdfText = (v) => String(v ?? '').replace(/→/g, '->').replace(/✓/g, 'v').replace(/[^\x00-\xFF‘’“”–—…•€]/g, '?');

export function buildReport(session, events) {
  const m = sessionMetrics(session, events);
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  const W = doc.internal.pageSize.getWidth(), M = 48;
  let y = M;

  const heading = (text) => {
    if (y > 680) { doc.addPage(); y = M; }
    doc.setFont('helvetica', 'bold').setFontSize(9).setTextColor(...TERRA);
    doc.text(pdfText(text).toUpperCase(), M, y, { charSpace: 1 });
    y += 10;
  };
  const table = (opts) => {
    autoTable(doc, {
      startY: y, margin: { left: M, right: M }, theme: 'plain',
      styles: { font: 'helvetica', fontSize: 8.5, textColor: INK, cellPadding: { top: 4, bottom: 4, left: 5, right: 5 }, lineColor: LINE, lineWidth: { bottom: 0.5 }, overflow: 'linebreak' },
      headStyles: { fillColor: SUNK, textColor: MUTE, fontStyle: 'bold', fontSize: 7.5 },
      ...opts,
      body: opts.body.map((r) => r.map(pdfText)), head: opts.head?.map((r) => r.map(pdfText)),
    });
    y = doc.lastAutoTable.finalY + 22;
  };

  // Title
  doc.setFont('times', 'normal').setFontSize(26).setTextColor(...INK);
  doc.text('PrepTalk usability test', M, y + 8);
  y += 22;
  doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(...MUTE);
  doc.text(pdfText([session.session_name, session.participant_id && `Participant ${session.participant_id}`, session.completed_at && `Completed ${when(session.completed_at)}`].filter(Boolean).join(' · ')), M, y);
  doc.setDrawColor(...FOREST).setLineWidth(1.2).line(M, y + 10, W - M, y + 10);
  y += 30;

  heading('Session');
  table({
    body: [
      ['Run name', session.session_name], ['Participant', session.participant_id || '–'],
      ['Started', when(session.started_at)], ['Completed', session.completed_at ? when(session.completed_at) : 'Not finished'],
      ['Duration', formatDuration(m.durationMs)], ['Status', m.status],
      ['Tasks', `${m.tasksCompleted} completed, ${m.tasksAbandoned} abandoned, of ${TASKS.length}`],
      ['Misclicks (all tasks)', m.misclicks], ['Back presses (all tasks)', m.backs],
      ['Device', session.device_info || '–'], ['App version', session.app_version || '–'],
      ['Facilitator notes', session.facilitator_notes || '–'],
    ],
    columnStyles: { 0: { cellWidth: 130, textColor: MUTE } },
  });

  heading('Tasks');
  table({
    head: [['Task', 'Instruction', 'Status', 'Time', 'Taps', 'Misclicks', 'Back', 'Off-path', 'Auto']],
    body: m.tasks.map((t) => [t.taskId, taskById(t.taskId).instruction, t.status, formatDuration(t.durationMs), t.tapCount, t.misclickCount, t.backCount, t.offPathNavCount, t.autoSuccess == null ? '–' : t.autoSuccess ? 'yes' : 'no']),
    columnStyles: { 0: { cellWidth: 30, fontStyle: 'bold' }, 1: { cellWidth: 190 }, 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'right' }, 7: { halign: 'right' } },
    didParseCell: (d) => { if (d.section === 'body' && d.column.index === 2) d.cell.styles.textColor = d.cell.raw === 'complete' ? FOREST : d.cell.raw === 'abandoned' ? TERRA : MUTE; },
  });

  heading('Screen path per task');
  table({
    head: [['Task', 'Screens visited (off-path screens marked *)']],
    body: m.tasks.map((t) => { const off = new Set(t.offPathScreens);
      return [t.taskId, t.screensVisited.map((s, i) => (i && off.has(s) ? `*${s}` : s)).join(' -> ') || '–']; }),
    columnStyles: { 0: { cellWidth: 30, fontStyle: 'bold' } },
  });

  heading('How these numbers are measured');
  table({
    body: [
      ['Time', 'From the task starting to it ending. Task 1 starts at "Start task"; each later task starts when the previous one ends.'],
      ['Status', '"complete" when the task goal was reached (the run then moves on by itself) or the participant pressed I\'m done; "abandoned" when they pressed I\'m stuck, skip.'],
      ['Misclick', 'A tap on something that is not a button, link, field or other control.'],
      ['Back', 'The in-app back link or the browser back button.'],
      ['Off-path', 'Moves to a screen outside the task\'s expected screens.'],
      ['Auto', 'Whether the app detected the task goal: a finished recording (T1), the feedback opened (T2), Progress opened (T3).'],
    ],
    columnStyles: { 0: { cellWidth: 70, fontStyle: 'bold' } },
  });

  heading('Event log');
  const t0 = Date.parse(events[0]?.ts || session.started_at);
  table({
    head: [['Time', 'Task', 'Event', 'Screen', 'What', 'Detail']],
    body: [...events].sort((a, b) => (a.ts < b.ts ? -1 : 1)).map((e) => [
      `+${formatDuration(Date.parse(e.ts) - t0)}`, e.task_id || '', e.event_type.replace(/_/g, ' '), e.screen || '', e.element_label || e.element_id || '', e.detail || '']),
    styles: { fontSize: 7.5 },
    columnStyles: { 0: { cellWidth: 38 }, 1: { cellWidth: 28 }, 2: { cellWidth: 90 }, 3: { cellWidth: 62 } },
  });

  // Footer on every page
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i).setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(...MUTE);
    const h = doc.internal.pageSize.getHeight();
    doc.text(pdfText(`PrepTalk usability test · ${session.session_name}`), M, h - 24);
    doc.text(`Page ${i} of ${pages}`, W - M, h - 24, { align: 'right' });
  }
  return doc;
}

// e.g. "PrepTalk - Pilot run 2 - 2026-11-21 1542.pdf": the run name, then when it was completed.
export function reportFileName(session) {
  // Browsers refuse some characters in download names, so keep only plain ones; the PDF itself keeps the full name.
  const name = String(session.session_name || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w\s.,()'&+-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'test run';
  const d = new Date(session.completed_at || session.started_at), p = (n) => String(n).padStart(2, '0');
  return `PrepTalk - ${name} - ${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}${p(d.getMinutes())}.pdf`;
}

export function downloadReport(session, events) {
  buildReport(session, events).save(reportFileName(session));
}
