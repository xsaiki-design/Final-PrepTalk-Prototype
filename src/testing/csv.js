// CSV exports. Every field is quoted and internal quotes doubled, so files open
// cleanly in Google Sheets and Excel. Numbers come from metrics.js.
const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

export function toCSV(rows, columns) {
  const head = columns.map((c) => cell(c.label || c.key)).join(',');
  const body = rows.map((r) => columns.map((c) => cell(c.get ? c.get(r) : r[c.key])).join(','));
  // A byte-order mark makes Excel read the file as UTF-8.
  return '﻿' + [head, ...body].join('\r\n') + '\r\n';
}

const EVENT_COLS = ['id', 'session_id', 'ts', 'ms_since_task_start', 'participant_id', 'task_id', 'screen', 'event_type', 'element_id', 'element_label', 'detail'];

export function eventsCSV(sessions, events) {
  const names = new Map(sessions.map((s) => [s.id, s.session_name]));
  const rows = [...events].sort((a, b) => (a.ts < b.ts ? -1 : 1));
  return toCSV(rows, [{ key: 'sessionName', get: (e) => names.get(e.session_id) || '' }, ...EVENT_COLS.map((key) => ({ key }))]);
}

export function taskSummaryCSV(metricsList) {
  const rows = metricsList.flatMap((s) => s.tasks.map((t) => ({ ...t, sessionName: s.sessionName, participantId: s.participantId })));
  return toCSV(rows, [
    { key: 'sessionName' }, { key: 'participantId' }, { key: 'taskId' }, { key: 'status' }, { key: 'durationMs' },
    { key: 'tapCount' }, { key: 'misclickCount' }, { key: 'backCount' }, { key: 'navCount' }, { key: 'offPathNavCount' },
    { key: 'screensVisited', get: (t) => t.screensVisited.join('|') },
    { key: 'autoSuccess', get: (t) => (t.autoSuccess == null ? '' : String(t.autoSuccess)) },
  ]);
}

const round = (v, d = 2) => (v == null ? '' : Number(v.toFixed(d)));
export function aggregateCSV(agg) {
  return toCSV(agg, [
    { key: 'taskId' }, { key: 'instruction' }, { key: 'n' }, { key: 'completed' }, { key: 'abandoned' },
    { key: 'completionRate', get: (r) => round(r.completionRate, 3) },
    { key: 'timeMeanMs', get: (r) => round(r.timeMeanMs, 0) }, { key: 'timeMedianMs', get: (r) => round(r.timeMedianMs, 0) },
    { key: 'timeMinMs' }, { key: 'timeMaxMs' },
    { key: 'misclicksMean', get: (r) => round(r.misclicksMean) }, { key: 'backMean', get: (r) => round(r.backMean) },
    { key: 'offPathMean', get: (r) => round(r.offPathMean) },
    { key: 'questionnaireItems', get: (r) => r.questionnaire.join('|') },
  ]);
}

export const dated = (prefix, ext) => `${prefix}_${new Date().toISOString().slice(0, 10)}.${ext}`;
