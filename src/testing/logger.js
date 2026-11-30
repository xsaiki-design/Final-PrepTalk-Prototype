// Holds the active test session and turns app moments into event rows.
// Every public function catches its own errors: logging must never break the app.
import { storage as defaultStorage } from './storage.js';
const APP_VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev';

export const ACTIVE_KEY = 'preptalk_test_active';

const cut = (v, n) => (v == null ? null : String(v).slice(0, n));
const uuid = () => (crypto.randomUUID ? crypto.randomUUID()
  : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16)));

// Returns a message to show in the setup dialog, or null when the setup is valid.
// The run can be named anything; the participant label is optional.
export function validateSetup({ sessionName, participantId }) {
  const name = String(sessionName || '').trim();
  if (!name) return 'Enter your name.';
  if (name.length > 120) return 'Keep your name under 120 characters.';
  if (String(participantId || '').trim().length > 20) return 'Keep the participant label under 20 characters.';
  return null;
}

export function createLogger({ storage = defaultStorage(), getScreen = () => null, store = safeStore(), now = () => Date.now() } = {}) {
  let active = load();

  function load() {
    try { return JSON.parse(store.getItem(ACTIVE_KEY)) || null; } catch { return null; }
  }
  function save() {
    try { active ? store.setItem(ACTIVE_KEY, JSON.stringify(active)) : store.removeItem(ACTIVE_KEY); } catch {}
  }
  const guard = (fn) => (...args) => { try { return fn(...args); } catch (e) { console.warn('[testing] logging failed', e); } };

  const isActive = () => !!active;
  const get = () => active && { ...active };

  // Call validateSetup first; this returns undefined if the input is invalid.
  const startSession = guard(({ sessionName, participantId, notes = '' }) => {
    const problem = validateSetup({ sessionName, participantId });
    if (problem) throw new Error(problem);
    const name = String(sessionName).trim();
    const pid = String(participantId || '').trim();
    active = {
      sessionId: uuid(), sessionName: name, participantId: pid, startedAt: new Date(now()).toISOString(),
      currentTaskId: null, currentTaskStartMs: null, taskIndex: 0, taskStarted: false, finished: false,
    };
    save();
    storage.createSession({
      id: active.sessionId, session_name: name, participant_id: pid,
      facilitator_notes: String(notes || '').slice(0, 5000), started_at: active.startedAt,
      device_info: cut(navigator.userAgent, 300), app_version: cut(APP_VERSION, 60),
    });
    log('session_start');
    return get();
  });

  const log = guard((eventType, { elementId, elementLabel, detail, screen } = {}) => {
    if (!active) return;
    const t = now();
    storage.appendEvents([{
      id: uuid(), session_id: active.sessionId, ts: new Date(t).toISOString(),
      ms_since_task_start: active.currentTaskStartMs != null ? Math.round(t - active.currentTaskStartMs) : null,
      participant_id: active.participantId, task_id: cut(active.currentTaskId, 20),
      screen: cut(screen ?? getScreen(), 80), event_type: eventType,
      element_id: cut(elementId, 80), element_label: cut(elementLabel, 60), detail: cut(detail, 300),
    }]);
  });

  const startTask = guard((taskId) => {
    if (!active) return;
    active.currentTaskId = taskId; active.currentTaskStartMs = now(); active.taskStarted = true; save();
    log('task_start');
  });

  const endTask = (type, detail) => {
    if (!active || !active.currentTaskId) return;
    log(type, { detail });
    active.currentTaskId = null; active.currentTaskStartMs = null; active.taskStarted = false; active.taskIndex += 1; save();
  };
  // note: extra detail, e.g. that the task ended itself when its goal was reached.
  const completeTask = guard((autoSuccess, note) => endTask('task_complete', [autoSuccess == null ? null : `auto_success=${!!autoSuccess}`, note].filter(Boolean).join('; ') || null));
  const abandonTask = guard((autoSuccess) => endTask('task_abandon', autoSuccess == null ? null : `auto_success=${!!autoSuccess}`));

  // Returns the ended session's id, so its report can be made.
  const endSession = guard(() => {
    if (!active) return null;
    log('session_end');
    const id = active.sessionId;
    storage.updateSession(id, { completed_at: new Date(now()).toISOString() });
    active = null; save();
    return id;
  });

  const updateNotes = guard((notes) => { if (active) storage.updateLocalNotes(active.sessionId, notes); });

  return { isActive, get, startSession, endSession, startTask, completeTask, abandonTask, log, updateNotes };
}

function safeStore() {
  try { return window.sessionStorage; } catch { return { getItem: () => null, setItem() {}, removeItem() {} }; }
}
