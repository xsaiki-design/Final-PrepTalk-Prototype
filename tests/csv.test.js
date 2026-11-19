import { describe, it, expect } from 'vitest';
import { toCSV, taskSummaryCSV, eventsCSV } from '../src/testing/csv.js';

describe('CSV', () => {
  it('quotes every field and doubles internal quotes', () => {
    const out = toCSV([{ a: 'say "hi"', b: 'x,y' }, { a: null, b: 3 }], [{ key: 'a' }, { key: 'b' }]);
    expect(out).toBe('﻿"a","b"\r\n"say ""hi""","x,y"\r\n"","3"\r\n');
  });
  it('writes one task-summary row per session and task', () => {
    const csv = taskSummaryCSV([{ sessionName: 'P01', participantId: 'P01', tasks: [
      { taskId: 'T1', status: 'complete', durationMs: 1000, tapCount: 1, misclickCount: 0, backCount: 0, navCount: 2, offPathNavCount: 0, screensVisited: ['home', 'choose'], autoSuccess: true }] }]);
    const lines = csv.trim().split('\r\n');
    expect(lines).toHaveLength(2);
    expect(lines[1]).toBe('"P01","P01","T1","complete","1000","1","0","0","2","0","home|choose","true"');
  });
  it('adds the session name to raw events', () => {
    const csv = eventsCSV([{ id: 's1', session_name: 'Run A' }], [{ id: 'e1', session_id: 's1', ts: '2026-01-01T00:00:00Z', event_type: 'tap' }]);
    expect(csv.split('\r\n')[1].startsWith('"Run A","e1","s1"')).toBe(true);
  });
});
