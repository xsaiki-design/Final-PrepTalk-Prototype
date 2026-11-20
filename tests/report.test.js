import { describe, it, expect } from 'vitest';
import { buildReport, reportFileName } from '../src/testing/report.js';

const session = { id: 's1', session_name: 'P03 - in person - Nov 21', participant_id: 'P03', started_at: '2026-11-21T14:00:00Z', completed_at: '2026-11-21T14:20:00Z', facilitator_notes: 'Asked about “planned length”.', device_info: 'test', app_version: '0.3.0' };
let n = 0;
const ev = (sec, event_type, extra = {}) => ({ id: `e${++n}`, session_id: 's1', ts: new Date(Date.UTC(2026, 10, 21, 14, 0, sec)).toISOString(), participant_id: 'P03', event_type, ...extra });
const events = [ev(0, 'session_start', { screen: 'home' }), ev(2, 'task_start', { task_id: 'T1', screen: 'home' }), ev(3, 'nav', { task_id: 'T1', screen: 'choose', detail: 'home → choose' }),
  ev(4, 'misclick', { task_id: 'T1', screen: 'choose', element_label: 'Feedback ✓' }), ev(9, 'task_complete', { task_id: 'T1', detail: 'auto_success=true' }), ev(10, 'session_end')];

describe('PDF report', () => {
  it('builds a valid PDF with the session details', () => {
    const doc = buildReport(session, events);
    const pdf = doc.output();
    expect(pdf.startsWith('%PDF-')).toBe(true);
    expect(pdf).toContain('P03 - in person - Nov 21');
    expect(pdf).toContain('home -> choose');
    expect(doc.getNumberOfPages()).toBeGreaterThanOrEqual(1);
  });
  it('names the file by run name and completion time, safely', () => {
    const local = new Date('2026-11-21T14:20:00Z'), p = (n) => String(n).padStart(2, '0');
    const stamp = `${local.getFullYear()}-${p(local.getMonth() + 1)}-${p(local.getDate())} ${p(local.getHours())}${p(local.getMinutes())}`;
    expect(reportFileName(session)).toBe(`PrepTalk - P03 - in person - Nov 21 - ${stamp}.pdf`);
    expect(reportFileName({ ...session, session_name: 'a/b:c*?' })).toBe(`PrepTalk - a b c - ${stamp}.pdf`);
    expect(reportFileName({ ...session, session_name: 'Pilot #2 — café, "x"' })).toBe(`PrepTalk - Pilot 2 cafe, x - ${stamp}.pdf`);
    expect(reportFileName({ ...session, session_name: '###' })).toBe(`PrepTalk - test run - ${stamp}.pdf`);
  });
  it('shows the completion time, or says the run did not finish', () => {
    expect(buildReport(session, events).output()).toContain('Completed');
    expect(buildReport({ ...session, completed_at: undefined }, events).output()).toContain('Not finished');
  });
});
