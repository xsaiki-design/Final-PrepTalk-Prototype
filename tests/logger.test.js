import { describe, it, expect } from 'vitest';
import { createLogger, validateSetup } from '../src/testing/logger.js';

const memStore = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const fakeStorage = () => { const st = { sessions: [], events: [], flushes: 0 };
  return { st, createSession: (r) => st.sessions.push(r), appendEvents: (r) => st.events.push(...r), flush: async () => { st.flushes++; }, startSync() {}, updateLocalNotes() {} }; };

describe('logger', () => {
  it('validates the setup', () => {
    expect(validateSetup({ sessionName: '', participantId: 'P01' })).toMatch(/session name/);
    expect(validateSetup({ sessionName: 'Run', participantId: 'Bob' })).toMatch(/Participant ID/);
    expect(validateSetup({ sessionName: 'Run', participantId: 'p3' })).toBe(null);
  });
  it('logs a task with timing and survives a reload', () => {
    let t = 1000; const store = memStore(); const storage = fakeStorage();
    const lg = createLogger({ storage, store, getScreen: () => 'home', now: () => t });
    lg.startSession({ sessionName: 'P03 - in person', participantId: 'p3' });
    lg.startTask('T1'); t += 2500;
    lg.log('tap', { elementId: 'start-practice', elementLabel: 'x'.repeat(100) });
    const again = createLogger({ storage, store, getScreen: () => 'choose', now: () => t });
    expect(again.get()).toMatchObject({ participantId: 'P3', currentTaskId: 'T1' });
    again.completeTask(true);
    const [start, , tap, done] = storage.st.events;
    expect(start.event_type).toBe('session_start');
    expect(tap).toMatchObject({ event_type: 'tap', task_id: 'T1', ms_since_task_start: 2500, screen: 'home' });
    expect(tap.element_label).toHaveLength(60);
    expect(done).toMatchObject({ event_type: 'task_complete', detail: 'auto_success=true', screen: 'choose' });
    expect(new Set(storage.st.events.map((e) => e.id)).size).toBe(storage.st.events.length);
    expect(again.get().taskIndex).toBe(1);
  });
  it('never throws, even if storage fails', () => {
    const lg = createLogger({ storage: { appendEvents() { throw new Error('full'); }, createSession() {}, startSync() {} }, store: memStore() });
    const warn = console.warn; console.warn = () => {};
    expect(() => lg.startSession({ sessionName: 'Run', participantId: 'P1' })).not.toThrow();
    console.warn = warn;
  });
});
