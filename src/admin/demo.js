// Development only (npm run dev, then /admin/tests/?demo). Never included in a build.
// Made-up sessions so the dashboard can be checked without a database.
import { TASKS } from '../testing/tasks.js';

let n = 0;
const id = () => `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`;

function run(pid, day, plan, finished = true) {
  const sid = id(), t0 = Date.UTC(2026, 10, day, 14, 0, 0);
  let t = t0, task = null, taskStart = 0, screen = 'home';
  const events = [];
  const push = (event_type, f = {}) => events.push({ id: id(), session_id: sid, ts: new Date(t).toISOString(), ms_since_task_start: task ? t - taskStart : null,
    participant_id: pid, task_id: task, screen: f.screen ?? screen, event_type, element_id: f.el ?? null, element_label: f.label ?? null, detail: f.detail ?? null });
  push('session_start');
  for (const [taskId, steps, outcome] of plan) {
    t += 4000; task = taskId; taskStart = t; push('task_start');
    for (const [dt, type, f] of steps) {
      t += dt * 1000;
      if (type === 'nav') { push('nav', { screen: f, detail: `${screen} → ${f}` }); screen = f; }
      else push(type, f || {});
    }
    t += 2000; push(outcome === 'skip' ? 'task_abandon' : 'task_complete', { detail: `auto_success=${outcome !== 'skip'}` }); task = null;
  }
  if (finished) { t += 3000; push('session_end'); }
  return { session: { id: sid, session_name: `${pid} - in person - Nov ${day}`, participant_id: pid, facilitator_notes: pid === 'P02' ? 'Hesitated on the recorder; asked what "planned length" means.' : '',
    started_at: new Date(t0).toISOString(), device_info: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1', app_version: '0.2.0', created_at: new Date(t0).toISOString() }, events };
}
const tap = (el, label) => ['tap', { el, label }];
const miss = (label, screen) => ['misclick', { el: 'p.sub', label, screen }];

const fast = [
  ['T1', [[2, ...tap('start-practice', 'Start practice')], [0, 'nav', 'choose'], [2, ...tap('talk-research', 'Research presentation')], [0, 'nav', 'practice'], [5, ...tap('planned-length', 'planned length')]], 'done'],
  ['T2', [[2, ...tap('record-button', 'Start recording')], [0, 'record_start'], [9, 'record_pause'], [3, 'record_resume'], [10, ...tap('finish-practice', 'Finish practice')], [0, 'record_finish'], [2, 'nav', 'results']], 'done'],
  ['T3', [[3, ...tap('review-feedback', 'Review feedback')], [0, 'nav', 'session'], [6, ...tap('how-we-score', 'How we score this')]], 'done'],
  ['T4', [[9, ...tap('replay-0042', 'Replay 00:42')]], 'done'],
  ['T5', [[2, 'nav', 'progress'], [8, 'nav', 'history'], [3, ...tap('history-session', 'Thesis update')], [0, 'nav', 'session']], 'done'],
  ['T6', [[3, 'nav', 'achievements'], [10, 'points_notification_shown', { detail: 'Badge unlocked: Hat trick' }]], 'done'],
  ['T7', [[2, 'nav', 'profile'], [2, 'nav', 'avatar'], [3, ...tap('avatar-option', 'Cap')]], 'done'],
];
const slow = [
  ['T1', [[4, ...miss('Ready to rehearse?', 'home')], [3, ...tap('start-practice', 'Start practice')], [0, 'nav', 'choose'], [6, 'nav', 'progress'], [3, 'back'], [0, 'nav', 'choose'], [5, 'nav', 'practice'], [9, ...tap('planned-length', 'planned length')]], 'done'],
  ['T2', [[6, ...tap('record-button', 'Start recording')], [0, 'record_start'], [14, 'record_pause'], [5, 'record_resume'], [12, 'record_finish'], [2, 'nav', 'results']], 'done'],
  ['T3', [[8, ...miss('Score by skill', 'results')], [4, ...miss('Score by skill', 'results')], [9, 'nav', 'session'], [21, ...tap('how-we-score', 'How we score this')]], 'done'],
  ['T4', [[30, ...miss('00:42', 'session')], [25, 'back']], 'skip'],
  ['T5', [[6, 'nav', 'progress'], [12, 'nav', 'history'], [6, 'nav', 'session']], 'done'],
  ['T6', [[5, 'nav', 'profile'], [6, 'nav', 'achievements']], 'done'],
  ['T7', [[3, 'nav', 'profile'], [4, 'nav', 'avatar'], [3, ...tap('avatar-option', 'Top hat')]], 'done'],
];

export function demoProvider() {
  const items = [run('P01', 20, fast), run('P02', 21, slow), run('P03', 21, fast.slice(0, 5).map(([a, b]) => [a, b, 'done'])), run('P03', 22, slow.slice(0, 3), false)];
  let sessions = items.map((x) => x.session), events = items.flatMap((x) => x.events);
  const user = { email: 'demo@example.com' };
  return {
    configured: true,
    getUser: async () => user, isAdmin: async () => true, signOut: async () => {}, signIn: async () => user, sendLink: async () => {},
    fetchAll: async () => ({ sessions: [...sessions], events: [...events] }),
    updateNotes: async (sid, v) => { sessions.find((s) => s.id === sid).facilitator_notes = v; },
    updateSessionName: async (sid, v) => { sessions.find((s) => s.id === sid).session_name = v; },
    deleteSession: async (ids) => { const set = new Set([].concat(ids)); sessions = sessions.filter((s) => !set.has(s.id)); events = events.filter((e) => !set.has(e.session_id)); },
    importSessions: async (json) => {
      const data = JSON.parse(json); let imported = 0, skipped = 0;
      for (const x of data.sessions || []) { if (sessions.some((s) => s.id === x.session.id)) { skipped++; continue; } sessions.push(x.session); events.push(...x.events); imported++; }
      return { imported, skipped };
    },
    tasks: TASKS,
  };
}
