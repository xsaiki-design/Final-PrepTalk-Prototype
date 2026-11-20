import { describe, it, expect } from 'vitest';
import { createStorage } from '../src/testing/storage.js';

const memStore = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const session = (id, started_at = '2026-01-01T00:00:00Z') => ({ id, session_name: id, participant_id: 'P01', started_at });
const event = (id, sid = 's1') => ({ id, session_id: sid, ts: '2026-01-01T00:00:00Z', participant_id: 'P01', event_type: 'tap' });

describe('device storage', () => {
  it('keeps a session and its events, and survives a new instance (a refresh)', () => {
    const store = memStore();
    const a = createStorage({ store });
    a.createSession(session('s1')); a.appendEvents([event('e1'), event('e2')]);
    const b = createStorage({ store });
    expect(b.getSession('s1').events).toHaveLength(2);
  });
  it('lists sessions newest first, updates notes and clears', () => {
    const s = createStorage({ store: memStore() });
    s.createSession(session('old', '2026-01-01T00:00:00Z')); s.createSession(session('new', '2026-02-01T00:00:00Z'));
    s.updateLocalNotes('old', 'note');
    s.updateSession('new', { session_name: 'Renamed run', completed_at: '2026-02-01T00:30:00Z' });
    expect(s.getSession('new').session).toMatchObject({ session_name: 'Renamed run', completed_at: '2026-02-01T00:30:00Z' });
    expect(s.listSessions().map((x) => x.session.id)).toEqual(['new', 'old']);
    expect(s.getSession('old').session.facilitator_notes).toBe('note');
    s.clear();
    expect(s.listSessions()).toEqual([]);
  });
  it('never throws when storage is unavailable', () => {
    const broken = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('full'); }, removeItem() {} };
    const warn = console.warn; console.warn = () => {};
    const s = createStorage({ store: broken });
    expect(() => { s.createSession(session('s1')); s.appendEvents([event('e1')]); }).not.toThrow();
    expect(s.getSession('s1')).toBe(null);
    console.warn = warn;
  });
});
