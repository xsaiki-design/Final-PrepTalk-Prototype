import { describe, it, expect, vi } from 'vitest';
import { createStorage, OUTBOX_KEY, parseBackup } from '../src/testing/storage.js';

const memStore = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };

// A fake Supabase table API that remembers rows and can fail on demand.
function fakeClient({ upsertError = null, offline = false } = {}) {
  const tables = { test_sessions: new Map(), test_events: new Map() };
  const calls = [];
  const op = (table, kind, rows) => {
    calls.push({ table, kind, n: [].concat(rows).length });
    if (offline) return { error: { message: 'TypeError: Failed to fetch' } };
    if (kind === 'upsert' && upsertError) return { error: upsertError };
    const list = [].concat(rows);
    if (kind === 'insert' && list.some((r) => tables[table].has(r.id))) return { error: { code: '23505', message: 'duplicate key' } };
    if (table === 'test_events' && list.some((r) => !tables.test_sessions.has(r.session_id))) return { error: { code: '23503', message: 'fk' } };
    list.forEach((r) => tables[table].set(r.id, r));
    return { error: null };
  };
  return { tables, calls,
    from: (table) => ({ upsert: async (rows) => op(table, 'upsert', rows), insert: async (rows) => op(table, 'insert', rows) }) };
}
const session = (id) => ({ id, session_name: 'x', participant_id: 'P01', started_at: '2026-01-01T00:00:00Z' });
const event = (id, sid = 's1') => ({ id, session_id: sid, ts: '2026-01-01T00:00:00Z', participant_id: 'P01', event_type: 'tap' });
const make = (client, store = memStore()) => ({ store, s: createStorage({ getClient: async () => client, store, setTimer: () => 0, clearTimer: () => {} }) });

describe('storage outbox', () => {
  it('uploads the session before its events, in batches, then empties the outbox', async () => {
    const c = fakeClient(); const { s } = make(c);
    s.createSession(session('s1'));
    s.appendEvents(Array.from({ length: 450 }, (_, i) => event('e' + i)));
    await s.flush();
    expect(c.tables.test_events.size).toBe(450);
    expect(c.calls[0].table).toBe('test_sessions');
    expect(c.calls.filter((x) => x.table === 'test_events').map((x) => x.n)).toEqual([200, 200, 50]);
    expect(s.status().synced).toBe(true);
  });
  it('keeps everything when offline and backs off', async () => {
    const c = fakeClient({ offline: true }); const { s, store } = make(c);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    s.createSession(session('s1')); s.appendEvents([event('e1')]);
    await s.flush();
    const o = JSON.parse(store.getItem(OUTBOX_KEY));
    expect([o.sessions.length, o.events.length]).toEqual([1, 1]);
    expect(s.status().lastError).toMatch(/fetch/);
  });
  it('treats rows that already exist as uploaded, with no duplicates', async () => {
    const c = fakeClient({ upsertError: { code: '42501', message: 'permission denied' } }); const { s } = make(c);
    c.tables.test_sessions.set('s1', session('s1'));
    c.tables.test_events.set('e1', event('e1'));
    s.createSession(session('s1')); s.appendEvents([event('e1'), event('e2')]);
    await s.flush();
    expect(c.tables.test_events.size).toBe(2);
    expect(s.status().synced).toBe(true);
  });
  it('keeps a local copy for the backup', () => {
    const { s } = make(fakeClient());
    s.createSession(session('s1')); s.appendEvents([event('e1')]);
    const b = s.localBackup();
    expect(b.sessions[0].events).toHaveLength(1);
    expect(parseBackup(JSON.stringify(b))[0].session.id).toBe('s1');
  });
  it('does nothing over the network when Supabase is not configured', async () => {
    const { s } = make(null);
    s.createSession(session('s1'));
    await s.flush();
    expect(s.status()).toMatchObject({ configured: false, pendingSessions: 1 });
  });
});
