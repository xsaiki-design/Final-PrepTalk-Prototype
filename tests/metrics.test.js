import { describe, it, expect } from 'vitest';
import { taskMetrics, sessionMetrics, formatDuration } from '../src/testing/metrics.js';

const T = [
  { id: 'T1', expectedScreens: ['home', 'choose', 'practice'], instruction: 'one', questionnaire: ['B1'] },
  { id: 'T2', expectedScreens: ['practice', 'results'], instruction: 'two', questionnaire: [] },
];
let n = 0;
const ev = (session_id, sec, event_type, extra = {}) => ({ id: `e${++n}`, session_id, ts: new Date(Date.UTC(2026, 10, 21, 10, 0, sec)).toISOString(), event_type, ...extra });

const s1 = { id: 's1', session_name: 'P01 run', participant_id: 'P01', started_at: '2026-11-21T10:00:00Z' };
const events1 = [
  ev('s1', 0, 'session_start', { screen: 'home' }),
  ev('s1', 2, 'task_start', { task_id: 'T1', screen: 'home' }),
  ev('s1', 3, 'tap', { task_id: 'T1', element_id: 'start-practice' }),
  ev('s1', 3, 'nav', { task_id: 'T1', screen: 'choose', detail: 'home → choose' }),
  ev('s1', 4, 'misclick', { task_id: 'T1', screen: 'choose', element_label: 'Feedback is tailored' }),
  ev('s1', 5, 'nav', { task_id: 'T1', screen: 'progress', detail: 'choose → progress' }),
  ev('s1', 6, 'back', { task_id: 'T1', screen: 'progress' }),
  ev('s1', 6, 'nav', { task_id: 'T1', screen: 'progress', detail: 'page reloaded' }),
  ev('s1', 7, 'nav', { task_id: 'T1', screen: 'practice', detail: 'progress → practice' }),
  ev('s1', 12, 'task_complete', { task_id: 'T1', detail: 'auto_success=true' }),
  ev('s1', 13, 'task_start', { task_id: 'T2', screen: 'practice' }),
  ev('s1', 20, 'task_abandon', { task_id: 'T2', detail: 'auto_success=false' }),
  ev('s1', 21, 'session_end'),
];

describe('taskMetrics', () => {
  const t1 = taskMetrics(T[0], events1);
  it('times a task from start to complete', () => expect(t1.durationMs).toBe(10000));
  it('counts taps, misclicks, backs and real navigation only', () => {
    expect([t1.tapCount, t1.misclickCount, t1.backCount, t1.navCount]).toEqual([1, 1, 1, 3]);
  });
  it('flags screens outside the expected path', () => {
    expect(t1.offPathNavCount).toBe(1);
    expect(t1.offPathScreens).toEqual(['progress']);
    expect(t1.screensVisited).toEqual(['home', 'choose', 'progress', 'practice']);
  });
  it('reads the auto-success flag and status', () => {
    expect(t1.autoSuccess).toBe(true);
    expect(taskMetrics(T[1], events1)).toMatchObject({ status: 'abandoned', durationMs: 7000, autoSuccess: false });
  });
  it('reports tasks that never started', () => expect(taskMetrics({ id: 'T9', expectedScreens: [] }, events1).status).toBe('not started'));
});

describe('sessionMetrics', () => {
  const m1 = sessionMetrics(s1, events1, T);
  const s2 = { id: 's2', session_name: 'P02 run', participant_id: 'P02', started_at: '2026-11-21T11:00:00Z' };
  const events2 = [ev('s2', 0, 'session_start'), ev('s2', 1, 'task_start', { task_id: 'T1', screen: 'home' }), ev('s2', 31, 'task_complete', { task_id: 'T1' })];
  const m2 = sessionMetrics(s2, events2, T);
  it('summarises a session', () => {
    expect(m1).toMatchObject({ status: 'complete', durationMs: 21000, tasksCompleted: 1, tasksAbandoned: 1, misclicks: 1, backs: 1 });
    expect(m2.status).toBe('in progress');
  });
});

describe('helpers', () => {
  it('formats durations as m:ss', () => { expect(formatDuration(61000)).toBe('1:01'); expect(formatDuration(null)).toBe('–'); });
});
