// Pure calculations from raw events. The dashboard and every CSV export use these,
// so the numbers always match. Definitions are in testing/README.md.
import { TASKS } from './tasks.js';

export const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
export function median(a) {
  if (!a.length) return null;
  const s = [...a].sort((x, y) => x - y), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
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

// Per-task numbers across sessions. Times use completed tasks only;
// the other means use every session that started the task.
export function aggregate(list, tasks = TASKS) {
  return tasks.map((task) => {
    const rows = list.map((s) => s.tasks.find((t) => t.taskId === task.id)).filter((t) => t && t.status !== 'not started');
    const done = rows.filter((t) => t.status === 'complete');
    const times = done.map((t) => t.durationMs).filter((x) => x != null);
    return {
      taskId: task.id,
      instruction: task.instruction,
      questionnaire: task.questionnaire || [],
      n: rows.length,
      completed: done.length,
      abandoned: rows.filter((t) => t.status === 'abandoned').length,
      completionRate: rows.length ? done.length / rows.length : null,
      timeMeanMs: mean(times), timeMedianMs: median(times),
      timeMinMs: times.length ? Math.min(...times) : null, timeMaxMs: times.length ? Math.max(...times) : null,
      misclicksMean: mean(rows.map((t) => t.misclickCount)),
      backMean: mean(rows.map((t) => t.backCount)),
      offPathMean: mean(rows.map((t) => t.offPathNavCount)),
    };
  });
}

// Medians per task across sessions, used to highlight worse-than-usual cells.
export function taskMedians(list, tasks = TASKS) {
  const out = {};
  for (const task of tasks) {
    const rows = list.map((s) => s.tasks.find((t) => t.taskId === task.id)).filter((t) => t && t.status !== 'not started');
    out[task.id] = {
      durationMs: median(rows.filter((t) => t.durationMs != null).map((t) => t.durationMs)),
      misclickCount: median(rows.map((t) => t.misclickCount)),
      backCount: median(rows.map((t) => t.backCount)),
      offPathNavCount: median(rows.map((t) => t.offPathNavCount)),
    };
  }
  return out;
}

export function misclickHotspots(events, limit = 15) {
  const counts = new Map();
  for (const e of events) {
    if (e.event_type !== 'misclick') continue;
    const key = `${e.screen || '?'}\u0000${e.element_label || e.element_id || '(blank space)'}`;
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return [...counts].map(([k, count]) => { const [screen, target] = k.split('\u0000'); return { screen, target, count }; })
    .sort((a, b) => b.count - a.count || a.screen.localeCompare(b.screen)).slice(0, limit);
}

export function duplicateParticipants(sessions) {
  const seen = new Map();
  sessions.forEach((s) => seen.set(s.participant_id, (seen.get(s.participant_id) || 0) + 1));
  return new Set([...seen].filter(([, n]) => n > 1).map(([p]) => p));
}

export function formatDuration(msValue) {
  if (msValue == null) return '–';
  const s = Math.round(msValue / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
