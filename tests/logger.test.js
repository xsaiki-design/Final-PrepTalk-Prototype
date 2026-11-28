import { describe, it, expect } from 'vitest';
import { createLogger, validateSetup } from '../src/testing/logger.js';

const memStore = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const fakeStorage = () => { const st = { sessions: [], events: [] };
  return { st, createSession: (r) => st.sessions.push(r), appendEvents: (r) => st.events.push(...r), updateSession: (id, f) => Object.assign(st.sessions.find((s) => s.id === id), f), updateLocalNotes() {} }; };

describe('logger', () => {
  it('validates the setup', () => {
    expect(validateSetup({ sessionName: '  ', participantId: 'P01' })).toMatch(/name/);
    expect(validateSetup({ sessionName: 'Pilot 2 — library, afternoon!', participantId: '' })).toBe(null);
    expect(validateSetup({ sessionName: 'Run', participantId: 'x'.repeat(21) })).toMatch(/participant/);
  });
  it('logs a task with timing and survives a reload', () => {
    let t = 1000; const store = memStore(); const storage = fakeStorage();
    const lg = createLogger({ storage, store, getScreen: () => 'home', now: () => t });
    lg.startSession({ sessionName: 'P03 - in person', participantId: 'p3' });
    lg.startTask('T1'); t += 2500;
    lg.log('tap', { elementId: 'start-practice', elementLabel: 'x'.repeat(100) });
    const again = createLogger({ storage, store, getScreen: () => 'choose', now: () => t });
    expect(again.get()).toMatchObject({ participantId: 'p3', currentTaskId: 'T1' });
    again.completeTask(true, 'moved on automatically');
    const [start, , tap, done] = storage.st.events;
    expect(start.event_type).toBe('session_start');
    expect(tap).toMatchObject({ event_type: 'tap', task_id: 'T1', ms_since_task_start: 2500, screen: 'home' });
    expect(tap.element_label).toHaveLength(60);
    expect(done).toMatchObject({ event_type: 'task_complete', detail: 'auto_success=true; moved on automatically', screen: 'choose' });
    expect(new Set(storage.st.events.map((e) => e.id)).size).toBe(storage.st.events.length);
    expect(again.get().taskIndex).toBe(1);
    t += 1000;
    const id = again.endSession();
    expect(storage.st.sessions[0]).toMatchObject({ id, completed_at: new Date(t).toISOString() });
    expect(again.isActive()).toBe(false);
  });
  it('never throws, even if storage fails', () => {
    const lg = createLogger({ storage: { appendEvents() { throw new Error('full'); }, createSession() {}, startSync() {} }, store: memStore() });
    const warn = console.warn; console.warn = () => {};
    expect(() => lg.startSession({ sessionName: 'Run', participantId: 'P1' })).not.toThrow();
    console.warn = warn;
  });
});
