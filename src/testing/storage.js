// Storage for usability testing. Writes go to a localStorage outbox first, then a
// sync loop uploads them to Supabase, so a flaky connection never loses data.
// Reads (the admin dashboard) go straight to Supabase and need an admin sign-in.
import { getClient as defaultGetClient } from './supabase.js';

export const OUTBOX_KEY = 'preptalk_test_outbox';
export const LOCAL_KEY = 'preptalk_test_local_sessions';
const BATCH = 200;
const BASE_DELAY = 5000;
const MAX_DELAY = 60000;

export function createStorage({ getClient = defaultGetClient, store = safeStore(), setTimer = setTimeout, clearTimer = clearTimeout } = {}) {
  const read = (key, fallback) => {
    try { return JSON.parse(store.getItem(key)) ?? fallback; } catch { return fallback; }
  };
  const write = (key, value) => {
    try { store.setItem(key, JSON.stringify(value)); } catch (e) { console.warn('[testing] could not save locally', e); }
  };

  let failures = 0, timer = null, flushing = null, running = false;
  let lastError = null, lastSyncedAt = null, configured = null;
  // Set when the database refuses "insert, ignore duplicates" under the insert-only policy.
  let plainInsertOnly = false;
  const listeners = new Set();

  const outbox = () => read(OUTBOX_KEY, { sessions: [], events: [] });
  const status = () => {
    const o = outbox();
    return { configured, pendingSessions: o.sessions.length, pendingEvents: o.events.length,
      syncing: !!flushing, lastError, lastSyncedAt, synced: o.sessions.length + o.events.length === 0 };
  };
  const emit = () => { const s = status(); listeners.forEach((fn) => { try { fn(s); } catch {} }); };

  // ---------- write side (participant devices, no sign-in) ----------
  function createSession(row) {
    const o = outbox();
    if (!o.sessions.some((s) => s.id === row.id)) o.sessions.push(row);
    write(OUTBOX_KEY, o);
    const local = read(LOCAL_KEY, {});
    local[row.id] ||= { session: row, events: [] };
    write(LOCAL_KEY, local);
    emit();
    return Promise.resolve();
  }

  function appendEvents(rows) {
    if (!rows.length) return Promise.resolve();
    const o = outbox();
    o.events.push(...rows);
    write(OUTBOX_KEY, o);
    const local = read(LOCAL_KEY, {});
    for (const r of rows) (local[r.session_id] ||= { session: null, events: [] }).events.push(r);
    write(LOCAL_KEY, local);
    emit();
    return Promise.resolve();
  }

  function updateLocalNotes(sessionId, notes) {
    const local = read(LOCAL_KEY, {});
    if (local[sessionId]?.session) { local[sessionId].session.facilitator_notes = notes; write(LOCAL_KEY, local); }
  }

  // Insert rows, treating rows that already exist as success, so retries never duplicate.
  async function insertRows(client, table, rows) {
    if (!plainInsertOnly) {
      const { error } = await client.from(table).upsert(rows, { onConflict: 'id', ignoreDuplicates: true });
      if (!error) return;
      if (isNetwork(error)) throw error;
      plainInsertOnly = true; // fall through to plain inserts
    }
    const { error } = await client.from(table).insert(rows);
    if (!error) return;
    if (isNetwork(error)) throw error;
    if (error.code !== '23505') throw error;
    // One duplicate fails the whole batch, so retry row by row.
    for (const row of rows) {
      const { error: e } = await client.from(table).insert(row);
      if (e && e.code !== '23505') throw e;
    }
  }

  async function doFlush() {
    const client = await getClient();
    configured = !!client;
    if (!client) { emit(); return false; }
    let o = outbox();
    // Sessions first: events reference them.
    if (o.sessions.length) {
      const rows = o.sessions.slice(0, BATCH);
      await insertRows(client, 'test_sessions', rows);
      const done = new Set(rows.map((r) => r.id));
      o = outbox(); o.sessions = o.sessions.filter((s) => !done.has(s.id)); write(OUTBOX_KEY, o);
    }
    while (true) {
      o = outbox();
      const waiting = new Set(o.sessions.map((s) => s.id));
      const rows = o.events.filter((e) => !waiting.has(e.session_id)).slice(0, BATCH);
      if (!rows.length) break;
      await insertRows(client, 'test_events', rows);
      const done = new Set(rows.map((r) => r.id));
      o = outbox(); o.events = o.events.filter((e) => !done.has(e.id)); write(OUTBOX_KEY, o);
    }
    return true;
  }

  function flush() {
    if (flushing) return flushing;
    flushing = (async () => {
      emit();
      try {
        const ok = await doFlush();
        if (ok) { failures = 0; lastError = null; lastSyncedAt = new Date().toISOString(); }
      } catch (e) {
        failures += 1;
        lastError = e?.message || String(e);
        console.warn('[testing] upload failed, will retry', e);
      } finally {
        flushing = null;
        emit();
        if (running) schedule();
      }
    })();
    return flushing;
  }

  const nextDelay = () => failures ? Math.min(MAX_DELAY, BASE_DELAY * 2 ** (failures - 1)) : BASE_DELAY;
  function schedule() { clearTimer(timer); timer = setTimer(() => flush(), nextDelay()); }
  function startSync() { if (running) return; running = true; schedule(); }
  function stopSync() { running = false; clearTimer(timer); }
  function retryNow() { failures = 0; return flush(); }

  function localBackup() {
    const local = read(LOCAL_KEY, {});
    return { format: 'preptalk-test-backup', version: 1, exportedAt: new Date().toISOString(),
      sessions: Object.values(local).filter((x) => x.session) };
  }

  // ---------- read side (admin dashboard, needs an allowlisted sign-in) ----------
  async function admin() {
    const client = await getClient();
    if (!client) throw new Error('Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
    return client;
  }
  async function selectAll(client, table, order) {
    const out = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await client.from(table).select('*').order(order, { ascending: true }).range(from, from + 999);
      if (error) throw error;
      out.push(...data);
      if (data.length < 1000) return out;
    }
  }
  async function fetchAll() {
    const client = await admin();
    const [sessions, events] = await Promise.all([selectAll(client, 'test_sessions', 'started_at'), selectAll(client, 'test_events', 'ts')]);
    return { sessions, events };
  }
  async function listSessions() { return (await fetchAll()).sessions; }
  async function getSession(id) {
    const client = await admin();
    const [{ data: session, error: e1 }, { data: events, error: e2 }] = await Promise.all([
      client.from('test_sessions').select('*').eq('id', id).single(),
      client.from('test_events').select('*').eq('session_id', id).order('ts', { ascending: true }).limit(10000),
    ]);
    if (e1) throw e1; if (e2) throw e2;
    return { session, events };
  }
  // .select() makes a silent RLS refusal visible: no row back means nothing changed.
  async function updateSession(id, fields) {
    const client = await admin();
    const { data, error } = await client.from('test_sessions').update(fields).eq('id', id).select('id');
    if (error) throw error;
    if (!data?.length) throw new Error('No change saved. Is your account on the team allowlist?');
  }
  const updateNotes = (id, notes) => updateSession(id, { facilitator_notes: notes });
  const updateSessionName = (id, name) => updateSession(id, { session_name: name });
  async function deleteSession(ids) {
    const client = await admin();
    const list = Array.isArray(ids) ? ids : [ids];
    const { data, error } = await client.from('test_sessions').delete().in('id', list).select('id');
    if (error) throw error;
    return data?.length || 0;
  }
  async function importSessions(json) {
    const items = parseBackup(json);
    const client = await admin();
    const ids = items.map((x) => x.session.id);
    const existing = new Set();
    for (let i = 0; i < ids.length; i += 200) {
      const { data, error } = await client.from('test_sessions').select('id').in('id', ids.slice(i, i + 200));
      if (error) throw error;
      data.forEach((r) => existing.add(r.id));
    }
    let imported = 0, skipped = 0;
    for (const { session, events } of items) {
      if (existing.has(session.id)) { skipped++; continue; }
      await insertRows(client, 'test_sessions', [session]);
      for (let i = 0; i < events.length; i += BATCH) await insertRows(client, 'test_events', events.slice(i, i + BATCH));
      imported++;
    }
    return { imported, skipped };
  }

  return { createSession, appendEvents, updateLocalNotes, flush, startSync, stopSync, retryNow, status,
    subscribe(fn) { listeners.add(fn); fn(status()); return () => listeners.delete(fn); },
    localBackup, fetchAll, listSessions, getSession, updateNotes, updateSessionName, deleteSession, importSessions };
}

const SESSION_COLS = ['id', 'session_name', 'participant_id', 'facilitator_notes', 'started_at', 'device_info', 'app_version'];
const EVENT_COLS = ['id', 'session_id', 'ts', 'ms_since_task_start', 'participant_id', 'task_id', 'screen', 'event_type', 'element_id', 'element_label', 'detail'];
const pick = (o, cols) => Object.fromEntries(cols.filter((c) => c in o).map((c) => [c, o[c]]));

// Accepts an in-app backup or a dashboard JSON export.
export function parseBackup(json) {
  const data = typeof json === 'string' ? JSON.parse(json) : json;
  const list = Array.isArray(data) ? data : data?.sessions;
  if (!Array.isArray(list)) throw new Error('This file is not a PrepTalk test backup.');
  return list.filter((x) => x && x.session && x.session.id).map((x) => ({
    session: pick(x.session, SESSION_COLS),
    events: (x.events || []).map((e) => pick(e, EVENT_COLS)),
  }));
}

function isNetwork(error) {
  // supabase-js reports a failed fetch without a Postgres error code.
  return !error.code && /fetch|network|load failed|timeout/i.test(error.message || '');
}

function safeStore() {
  try { return window.localStorage; } catch { return { getItem: () => null, setItem() {} }; }
}

let shared = null;
export const storage = () => (shared ||= createStorage());
