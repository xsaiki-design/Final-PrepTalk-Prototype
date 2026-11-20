// Test sessions are kept on this device only (localStorage), so a session survives
// a refresh and its PDF report can be downloaded again. Nothing is uploaded.
export const LOCAL_KEY = 'preptalk_test_local_sessions';

export function createStorage({ store = safeStore() } = {}) {
  const read = () => { try { return JSON.parse(store.getItem(LOCAL_KEY)) || {}; } catch { return {}; } };
  const write = (all) => { try { store.setItem(LOCAL_KEY, JSON.stringify(all)); } catch (e) { console.warn('[testing] could not save locally', e); } };

  return {
    createSession(row) { const all = read(); all[row.id] ||= { session: row, events: [] }; write(all); },
    appendEvents(rows) {
      if (!rows.length) return;
      const all = read();
      for (const r of rows) (all[r.session_id] ||= { session: null, events: [] }).events.push(r);
      write(all);
    },
    updateLocalNotes(id, notes) { const all = read(); if (all[id]?.session) { all[id].session.facilitator_notes = notes; write(all); } },
    getSession: (id) => read()[id] || null,
    // Newest first.
    listSessions: () => Object.values(read()).filter((x) => x.session).sort((a, b) => (a.session.started_at < b.session.started_at ? 1 : -1)),
    clear() { try { store.removeItem(LOCAL_KEY); } catch {} },
  };
}

function safeStore() {
  try { return window.localStorage; } catch { return { getItem: () => null, setItem() {}, removeItem() {} }; }
}

let shared = null;
export const storage = () => (shared ||= createStorage());
