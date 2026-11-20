// Pure calculations from raw events, used by the PDF report. Definitions are in testing/README.md.
import { TASKS } from './tasks.js';

const byTs = (a, b) => (a.ts < b.ts ? -1 : a.ts > b.ts ? 1 : 0);
const ms = (ts) => Date.parse(ts);

// A nav event's destination is its screen. "page reloaded" markers are not navigation.
export const isNav = (e) => e.event_type === 'nav' && (e.detail || '').includes('→');

export function taskMetrics(task, events) {
  const evs = events.filter((e) => e.task_id === task.id).sort(byTs);
  const start = evs.find((e) => e.event_type === 'task_start');
  const end = evs.find((e) => e.event_type === 'task_complete' || e.event_type === 'task_abandon');
  const status = !start ? 'not started' : !end ? 'in progress' : end.event_type === 'task_complete' ? 'complete' : 'abandoned';
  const navs = evs.filter(isNav);
  const expected = new Set(task.expectedScreens || []);
  const offPath = navs.filter((e) => !expected.has(e.screen));
  const auto = /auto_success=(true|false)/.exec(end?.detail || '');
  return {
    taskId: task.id,
    status,
    durationMs: start && end ? ms(end.ts) - ms(start.ts) : null,
    tapCount: evs.filter((e) => e.event_type === 'tap').length,
    misclickCount: evs.filter((e) => e.event_type === 'misclick').length,
    backCount: evs.filter((e) => e.event_type === 'back').length,
    navCount: navs.length,
    offPathNavCount: offPath.length,
    screensVisited: start ? [start.screen, ...navs.map((e) => e.screen)].filter(Boolean) : [],
    offPathScreens: [...new Set(offPath.map((e) => e.screen))],
    autoSuccess: auto ? auto[1] === 'true' : null,
  };
}

export function sessionMetrics(session, events, tasks = TASKS) {
  const evs = events.filter((e) => e.session_id === session.id).sort(byTs);
  const first = evs.find((e) => e.event_type === 'session_start') || evs[0];
  const end = evs.find((e) => e.event_type === 'session_end');
  const last = end || evs[evs.length - 1];
  const taskRows = tasks.map((t) => taskMetrics(t, evs));
  return {
    sessionId: session.id,
    sessionName: session.session_name,
    participantId: session.participant_id,
    startedAt: session.started_at,
    durationMs: first && last ? ms(last.ts) - ms(first.ts) : null,
    status: end ? 'complete' : 'in progress',
    tasks: taskRows,
    tasksCompleted: taskRows.filter((t) => t.status === 'complete').length,
    tasksAbandoned: taskRows.filter((t) => t.status === 'abandoned').length,
    misclicks: evs.filter((e) => e.event_type === 'misclick').length,
    backs: evs.filter((e) => e.event_type === 'back').length,
    eventCount: evs.length,
  };
}

export function formatDuration(msValue) {
  if (msValue == null) return '–';
  const s = Math.round(msValue / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
