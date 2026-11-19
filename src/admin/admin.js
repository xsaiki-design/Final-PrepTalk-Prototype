// Admin dashboard for usability test sessions. Never linked from the app.
// Requires a Supabase sign-in from an email on the team allowlist (test_admins).
import './admin.css';
import { TASKS, taskById } from '../testing/tasks.js';
import { sessionMetrics, aggregate, taskMedians, misclickHotspots, duplicateParticipants, formatDuration, isNav } from '../testing/metrics.js';
import { eventsCSV, taskSummaryCSV, aggregateCSV, dated } from '../testing/csv.js';
import { realProvider } from './provider.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmtDate = (iso) => (iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '–');
const pct = (v) => (v == null ? '–' : `${Math.round(v * 100)}%`);
const dec = (v, d = 1) => (v == null ? '–' : v.toFixed(d));
const STATUS_CLASS = { complete: 'complete', 'in progress': 'progress', abandoned: 'abandoned', 'not started': 'notstarted' };
const EVENT_COLOURS = {
  session_start: '#1F3D33', session_end: '#1F3D33', task_start: '#1F3D33', task_complete: '#2E6B4F', task_abandon: '#A94A2E',
  tap: '#6F9184', misclick: '#C2412A', nav: '#857EA3', back: '#9C7F57',
  record_start: '#B97A6A', record_pause: '#B97A6A', record_resume: '#B97A6A', record_finish: '#B97A6A', record_cancel: '#B97A6A',
  points_notification_shown: '#5E5A8A', points_notification_dismissed: '#5E5A8A',
};

const ui = {
  data: { sessions: [], events: [] }, metrics: [], loaded: false, user: null,
  list: { q: '', from: '', to: '', status: 'all', abandoned: false, sort: 'startedAt', dir: -1, selected: new Set() },
  agg: { excludeInProgress: true, excludeAbandoned: false },
  timelineHidden: new Set(['tap']),
};
let P = null; // data provider: Supabase, or a sample data set in development

// ---------- boot ----------
async function boot() {
  const params = new URLSearchParams(location.search);
  if (import.meta.env.DEV && params.has('demo')) P = (await import('./demo.js')).demoProvider();
  else P = realProvider();
  window.addEventListener('hashchange', route);
  try {
    if (!P.configured) return renderMessage('Supabase is not configured', 'Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY for this deployment, then reload. See README.md.');
    ui.user = await P.getUser();
    P.onAuth?.((user) => { const changed = (user?.email || null) !== (ui.user?.email || null); ui.user = user; if (changed) start(); });
    await start();
  } catch (e) { renderMessage('Something went wrong', e.message || String(e)); }
}

async function start() {
  if (!ui.user) return renderSignIn();
  const ok = await P.isAdmin().catch(() => false);
  if (!ok) return renderNotAllowed();
  await refresh();
  P.watch?.(() => refresh(true));
  route();
}

async function refresh(quiet = false) {
  try {
    ui.data = await P.fetchAll();
    ui.metrics = ui.data.sessions.map((s) => sessionMetrics(s, ui.data.events));
    ui.loaded = true;
    if (quiet) route(true);
  } catch (e) { if (!quiet) toast('Could not load sessions: ' + (e.message || e)); else console.warn(e); }
}

function route(quiet = false) {
  if (!ui.loaded) return;
  // Don't re-render under someone typing in a field on a background refresh.
  if (quiet && document.activeElement?.matches('input, textarea, select')) return;
  const h = location.hash.slice(1) || '/';
  const [path, query] = h.split('?');
  const parts = path.split('/').filter(Boolean);
  if (parts[0] === 'session' && parts[1]) renderDetail(parts[1]);
  else if (parts[0] === 'aggregate') renderAggregate(new URLSearchParams(query || '').get('ids'));
  else renderList();
}

// ---------- chrome ----------
function shell(tab, body) {
  $('app').innerHTML = `<div class="shell"><header class="top"><h1>PrepTalk test sessions</h1>
    <nav class="tabs" aria-label="Views"><a href="#/" ${tab === 'list' ? 'aria-current="page"' : ''}>Sessions</a><a href="#/aggregate" ${tab === 'agg' ? 'aria-current="page"' : ''}>Aggregate</a></nav>
    <div class="who"><button class="btn" data-a="refresh">Refresh</button><label class="btn" tabindex="0">Import JSON<input type="file" accept="application/json,.json" data-a="import" hidden></label>
      <span class="muted">${esc(ui.user?.email || '')}</span><button class="link" data-a="signout">Sign out</button></div></header>${body}</div>`;
}
function renderMessage(title, text) {
  $('app').innerHTML = `<div class="center-page"><div class="auth"><h1>${esc(title)}</h1><p>${esc(text)}</p></div></div>`;
}
function renderSignIn(note = '', isErr = false) {
  $('app').innerHTML = `<div class="center-page"><form class="auth" id="signin" novalidate><h1>PrepTalk test sessions</h1>
    <p class="muted">Team members only. Sign in with the email on the team allowlist.</p>
    ${note ? `<p class="msg ${isErr ? 'err' : ''}" role="alert">${esc(note)}</p>` : ''}
    <label>Email<input type="email" name="email" autocomplete="email" required></label>
    <label>Password<input type="password" name="password" autocomplete="current-password"></label>
    <button class="btn primary" type="submit">Sign in</button>
    <button class="btn" type="button" data-a="magic">Email me a sign-in link instead</button></form></div>`;
  const form = $('signin');
  form.querySelector('input').focus();
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(form);
    if (!f.get('email') || !f.get('password')) return renderSignIn('Enter your email and password, or use the sign-in link.', true);
    try { ui.user = await P.signIn(f.get('email'), f.get('password')); start(); } catch (err) { renderSignIn(err.message || 'Sign-in failed.', true); }
  });
  form.querySelector('[data-a=magic]').addEventListener('click', async () => {
    const email = new FormData(form).get('email');
    if (!email) return renderSignIn('Enter your email first.', true);
    try { await P.sendLink(email); renderSignIn(`Check ${email} for a sign-in link. Open it in this browser.`); } catch (err) { renderSignIn(err.message || 'Could not send the link.', true); }
  });
}
function renderNotAllowed() {
  $('app').innerHTML = `<div class="center-page"><div class="auth"><h1>Not on the allowlist</h1>
    <p>Your account (${esc(ui.user?.email)}) isn't on the team allowlist, so it can't see test sessions. Ask a teammate to add your email to <code>test_admins</code>.</p>
    <button class="btn" data-a="signout">Sign out</button></div></div>`;
}

// ---------- 8a. sessions list ----------
const LIST_COLS = [
  ['sel', ''], ['sessionName', 'Session name'], ['participantId', 'Participant'], ['startedAt', 'Date / time'], ['durationMs', 'Duration', 'n'],
  ['tasksCompleted', 'Tasks done', 'n'], ['misclicks', 'Misclicks', 'n'], ['backs', 'Back presses', 'n'], ['notes', 'Notes'], ['status', 'Status'],
];
function filteredMetrics() {
  const L = ui.list, q = L.q.trim().toLowerCase();
  const notes = new Map(ui.data.sessions.map((s) => [s.id, s.facilitator_notes || '']));
  let rows = ui.metrics.filter((m) => {
    if (q && !`${m.sessionName} ${m.participantId} ${notes.get(m.sessionId)}`.toLowerCase().includes(q)) return false;
    if (L.status !== 'all' && m.status !== L.status) return false;
    if (L.abandoned && !m.tasksAbandoned) return false;
    const day = (m.startedAt || '').slice(0, 10);
    if (L.from && day < L.from) return false;
    if (L.to && day > L.to) return false;
    return true;
  });
  const key = L.sort === 'notes' ? (m) => notes.get(m.sessionId) : (m) => m[L.sort];
  rows = rows.sort((a, b) => { const x = key(a), y = key(b); return (x == null) - (y == null) || (x < y ? -1 : x > y ? 1 : 0) * L.dir; });
  return { rows, notes };
}
function renderList() {
  const L = ui.list, { rows, notes } = filteredMetrics(), dups = duplicateParticipants(ui.data.sessions);
  const sel = [...L.selected].filter((id) => ui.metrics.some((m) => m.sessionId === id));
  L.selected = new Set(sel);
  shell('list', `
    <div class="toolbar">
      <input type="search" id="q" placeholder="Search name, participant or notes" value="${esc(L.q)}" aria-label="Search sessions" style="min-width:260px">
      <label class="inline">From <input type="date" id="from" value="${esc(L.from)}"></label>
      <label class="inline">To <input type="date" id="to" value="${esc(L.to)}"></label>
      <select id="status" aria-label="Status"><option value="all">All statuses</option><option value="complete" ${L.status === 'complete' ? 'selected' : ''}>Complete</option><option value="in progress" ${L.status === 'in progress' ? 'selected' : ''}>In progress</option></select>
      <label class="inline"><input type="checkbox" id="abandoned" ${L.abandoned ? 'checked' : ''}> Has abandoned tasks</label>
      <span class="grow"></span>
      <span class="muted">${sel.length ? `${sel.length} selected` : `${rows.length} of ${ui.metrics.length} sessions`}</span>
      <button class="btn" data-a="compare" ${sel.length ? '' : 'disabled'}>Compare selected</button>
      <button class="btn" data-a="export-sel" ${sel.length ? '' : 'disabled'}>Export selected</button>
      <button class="btn danger" data-a="delete-sel" ${sel.length ? '' : 'disabled'}>Delete selected</button>
      <button class="btn" data-a="export-all">Export all</button>
    </div>
    <div class="card scroll" style="padding:0">${rows.length ? `<table><thead><tr>${LIST_COLS.map(([k, label, cls]) => k === 'sel'
      ? `<th><input type="checkbox" data-a="sel-all" aria-label="Select all shown" ${rows.length && rows.every((m) => L.selected.has(m.sessionId)) ? 'checked' : ''}></th>`
      : `<th class="${cls || ''}" aria-sort="${L.sort === k ? (L.dir > 0 ? 'ascending' : 'descending') : 'none'}"><button data-sort="${k}">${label}</button></th>`).join('')}</tr></thead>
      <tbody>${rows.map((m) => `<tr class="click" tabindex="0" data-open="${m.sessionId}">
        <td><input type="checkbox" data-sel="${m.sessionId}" aria-label="Select ${esc(m.sessionName)}" ${L.selected.has(m.sessionId) ? 'checked' : ''}></td>
        <td><b>${esc(m.sessionName)}</b></td>
        <td>${esc(m.participantId)} ${dups.has(m.participantId) ? '<span class="warn" title="This participant ID is used by more than one session">⚠</span>' : ''}</td>
        <td>${fmtDate(m.startedAt)}</td><td class="n">${formatDuration(m.durationMs)}</td>
        <td class="n">${m.tasksCompleted}/${TASKS.length}</td><td class="n">${m.misclicks}</td><td class="n">${m.backs}</td>
        <td><div class="notes-preview" title="${esc(notes.get(m.sessionId))}">${esc(notes.get(m.sessionId))}</div></td>
        <td><span class="pill ${STATUS_CLASS[m.status]}">${m.status}</span></td></tr>`).join('')}</tbody></table>`
      : `<p class="empty">${ui.metrics.length ? 'No sessions match these filters.' : 'No test sessions yet. Run one with ?test=1 on the app.'}</p>`}</div>`);
  const f = (id, k, ev = 'input') => $(id).addEventListener(ev, (e) => { L[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; renderList(); refocus(id); });
  f('q', 'q'); f('from', 'from', 'change'); f('to', 'to', 'change'); f('status', 'status', 'change'); f('abandoned', 'abandoned', 'change');
}
function refocus(id) { const e = $(id); if (e) { e.focus(); if (e.setSelectionRange && e.type === 'search') e.setSelectionRange(e.value.length, e.value.length); } }

// ---------- 8b. session detail ----------
function renderDetail(id) {
  const s = ui.data.sessions.find((x) => x.id === id);
  if (!s) { shell('list', '<p class="empty">This session no longer exists. <a href="#/">Back to sessions</a></p>'); return; }
  const m = ui.metrics.find((x) => x.sessionId === id);
  const events = ui.data.events.filter((e) => e.session_id === id).sort((a, b) => (a.ts < b.ts ? -1 : 1));
  const med = taskMedians(ui.metrics);
  const worse = (taskId, key, v) => v != null && med[taskId][key] != null && v > med[taskId][key];
  const t0 = Date.parse(events[0]?.ts || s.started_at);
  const types = [...new Set(events.map((e) => e.event_type))];
  const visible = events.filter((e) => !ui.timelineHidden.has(e.event_type));
  let lastTask;
  shell('list', `
    <p><a href="#/">← All sessions</a></p>
    <div class="card">
      <input class="title-in" id="nameIn" value="${esc(s.session_name)}" maxlength="120" aria-label="Session name"><span class="saved" id="nameSaved" hidden>Saved</span>
      <div class="meta"><span>Participant <b>${esc(s.participant_id)}</b></span><span>Started <b>${fmtDate(s.started_at)}</b></span><span>Duration <b>${formatDuration(m.durationMs)}</b></span>
        <span>Status <span class="pill ${STATUS_CLASS[m.status]}">${m.status}</span></span><span>App <b>${esc(s.app_version || '–')}</b></span><span title="${esc(s.device_info)}">Device <b>${esc(shortDevice(s.device_info))}</b></span></div>
      <label for="notesIn"><h3>Facilitator notes</h3></label>
      <textarea id="notesIn" rows="3" maxlength="5000">${esc(s.facilitator_notes || '')}</textarea><span class="saved" id="notesSaved" hidden>Saved</span>
      <div class="toolbar"><button class="btn" data-a="export-one" data-id="${id}">Export CSV</button><button class="btn" data-a="export-one-json" data-id="${id}">Export JSON</button><span class="grow"></span><button class="btn danger" data-a="delete-one" data-id="${id}">Delete session</button></div>
    </div>
    <div class="card"><h3>Tasks</h3><div class="scroll"><table><thead><tr><th>Task</th><th>Status</th><th class="n">Duration</th><th class="n">Taps</th><th class="n">Misclicks</th><th class="n">Back</th><th class="n">Off-path navs</th><th>Auto-success</th><th>Screen path</th></tr></thead>
      <tbody>${m.tasks.map((t) => { const task = taskById(t.taskId), off = new Set(t.offPathScreens);
        return `<tr><td title="${esc(task.instruction)}"><b>${t.taskId}</b></td><td><span class="pill ${STATUS_CLASS[t.status]}">${t.status}</span></td>
        <td class="n ${worse(t.taskId, 'durationMs', t.durationMs) ? 'worse' : ''}">${formatDuration(t.durationMs)}</td><td class="n">${t.tapCount}</td>
        <td class="n ${worse(t.taskId, 'misclickCount', t.misclickCount) ? 'worse' : ''}">${t.misclickCount}</td>
        <td class="n ${worse(t.taskId, 'backCount', t.backCount) ? 'worse' : ''}">${t.backCount}</td>
        <td class="n ${worse(t.taskId, 'offPathNavCount', t.offPathNavCount) ? 'worse' : ''}">${t.offPathNavCount}</td>
        <td>${t.autoSuccess == null ? '–' : t.autoSuccess ? 'yes' : 'no'}</td>
        <td><div class="path">${t.screensVisited.map((sc, i) => `${i ? '<span class="sep">→</span>' : ''}<span class="s ${off.has(sc) && i ? 'off' : ''}">${esc(sc)}</span>`).join('') || '–'}</div></td></tr>`; }).join('')}</tbody></table></div>
      <p class="muted">Shaded cells are worse than the median for that task across all sessions. Off-path screens are shaded in the path.</p></div>
    <div class="card"><div class="toolbar"><h3 class="grow">Timeline</h3><div class="chips" role="group" aria-label="Show event types">${types.map((t) => `<button class="chip" style="--c:${EVENT_COLOURS[t]}" data-chip="${t}" aria-pressed="${!ui.timelineHidden.has(t)}">${t.replace(/_/g, ' ')}</button>`).join('')}</div></div>
      <div class="tl">${visible.map((e) => { const head = e.task_id !== lastTask ? `<div class="task">${e.task_id ? `${e.task_id} · ${esc(taskById(e.task_id)?.instruction || '')}` : 'Outside tasks'}</div>` : ''; lastTask = e.task_id;
        return `${head}<div class="row"><span class="t">+${formatDuration(Date.parse(e.ts) - t0)}</span><span class="tag" style="--c:${EVENT_COLOURS[e.event_type]}">${e.event_type.replace(/_/g, ' ')}</span><span class="muted">${esc(e.screen || '')}</span><span>${esc(e.element_label || e.element_id || '')}${e.detail ? ` <span class="muted">${esc(e.detail)}</span>` : ''}</span></div>`; }).join('') || '<p class="empty">No events of the selected types.</p>'}</div></div>`);
  autosave('nameIn', 'nameSaved', (v) => { if (!v.trim()) throw new Error('A session needs a name.'); return P.updateSessionName(id, v.trim()).then(() => { s.session_name = v.trim(); m.sessionName = v.trim(); }); });
  autosave('notesIn', 'notesSaved', (v) => P.updateNotes(id, v).then(() => { s.facilitator_notes = v; }));
}
const shortDevice = (ua = '') => (/iPhone|iPad|Android|Mac OS X|Windows|Linux/.exec(ua || '')?.[0] || (ua ? 'other' : '–')) + (/Chrome\//.test(ua) ? ' · Chrome' : /Firefox\//.test(ua) ? ' · Firefox' : /Safari\//.test(ua) ? ' · Safari' : '');
function autosave(inputId, savedId, save) {
  const input = $(inputId), saved = $(savedId); let timer;
  input.addEventListener('input', () => { saved.hidden = true; clearTimeout(timer); timer = setTimeout(async () => {
    try { await save(input.value); saved.textContent = 'Saved'; saved.hidden = false; } catch (e) { saved.textContent = 'Not saved: ' + (e.message || e); saved.hidden = false; }
  }, 700); });
}

// ---------- 8c. aggregate ----------
function renderAggregate(idsParam) {
  const ids = idsParam ? new Set(idsParam.split(',')) : null;
  const A = ui.agg;
  let list = ui.metrics.filter((m) => !ids || ids.has(m.sessionId));
  if (A.excludeInProgress) list = list.filter((m) => m.status === 'complete');
  if (A.excludeAbandoned) list = list.filter((m) => !m.tasksAbandoned);
  const agg = aggregate(list);
  const evs = ui.data.events.filter((e) => list.some((m) => m.sessionId === e.session_id));
  const hot = misclickHotspots(evs);
  ui.lastAgg = agg;
  shell('agg', `
    <div class="toolbar"><h2 class="grow">${ids ? `Comparing ${list.length} selected session${list.length === 1 ? '' : 's'}` : `All sessions (${list.length} included)`}</h2>
      ${ids ? '<a class="btn" href="#/aggregate">Show all sessions</a>' : ''}
      <label class="inline"><input type="checkbox" id="exInProg" ${A.excludeInProgress ? 'checked' : ''}> Exclude in-progress sessions</label>
      <label class="inline"><input type="checkbox" id="exAband" ${A.excludeAbandoned ? 'checked' : ''}> Exclude sessions with abandoned tasks</label>
      <button class="btn" data-a="export-agg">Export aggregate table (CSV)</button></div>
    <div class="card scroll"><table><thead><tr><th>Task</th><th class="n">n</th><th class="n">Completion</th><th class="n">Mean time</th><th class="n">Median</th><th class="n">Min</th><th class="n">Max</th><th class="n">Mean misclicks</th><th class="n">Mean back</th><th class="n">Mean off-path</th><th>Questionnaire</th></tr></thead>
      <tbody>${agg.map((r) => `<tr><td title="${esc(r.instruction)}"><b>${r.taskId}</b> <span class="muted">${esc(r.instruction)}</span></td><td class="n">${r.n}</td><td class="n">${pct(r.completionRate)}</td>
        <td class="n">${formatDuration(r.timeMeanMs)}</td><td class="n">${formatDuration(r.timeMedianMs)}</td><td class="n">${formatDuration(r.timeMinMs)}</td><td class="n">${formatDuration(r.timeMaxMs)}</td>
        <td class="n">${dec(r.misclicksMean)}</td><td class="n">${dec(r.backMean)}</td><td class="n">${dec(r.offPathMean)}</td><td>${r.questionnaire.join(', ')}</td></tr>`).join('')}</tbody></table>
      <p class="muted">Times use completed tasks only. Completion is the share of participants who pressed "I'm done".</p></div>
    <div class="grid3">
      <div class="card"><h3>Median completion time</h3>${bars(agg.map((r) => [r.taskId, r.timeMedianMs]), formatDuration)}</div>
      <div class="card"><h3>Completion rate</h3>${bars(agg.map((r) => [r.taskId, r.completionRate]), pct, 1)}</div>
      <div class="card"><h3>Mean misclicks</h3>${bars(agg.map((r) => [r.taskId, r.misclicksMean]), (v) => dec(v))}</div>
    </div>
    <div class="card"><h3>Misclick hotspots</h3>${hot.length ? `<table><thead><tr><th>Screen</th><th>What was tapped</th><th class="n">Count</th></tr></thead><tbody>${hot.map((h) => `<tr><td>${esc(h.screen)}</td><td>${esc(h.target)}</td><td class="n">${h.count}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">No misclicks recorded.</p>'}</div>`);
  $('exInProg').addEventListener('change', (e) => { A.excludeInProgress = e.target.checked; route(); });
  $('exAband').addEventListener('change', (e) => { A.excludeAbandoned = e.target.checked; route(); });
}
function bars(pairs, fmt, fixedMax) {
  const max = fixedMax || Math.max(1e-9, ...pairs.map(([, v]) => v || 0));
  const W = 360, rowH = 26, left = 34, right = 60, plot = W - left - right;
  return `<svg class="bars" viewBox="0 0 ${W} ${pairs.length * rowH + 4}" role="img" aria-label="${pairs.map(([k, v]) => `${k} ${fmt(v)}`).join(', ')}">
    ${pairs.map(([k, v], i) => { const y = i * rowH + 4, w = v == null ? 0 : (v / max) * plot;
      return `<text x="0" y="${y + 15}">${k}</text><rect x="${left}" y="${y + 3}" width="${Math.max(0, w)}" height="16" fill="${i % 2 ? '#1F3D33' : '#2F5446'}"/><text class="v" x="${left + w + 6}" y="${y + 15}">${v == null ? '–' : fmt(v)}</text>`; }).join('')}</svg>`;
}

// ---------- 8d. exports and 8e. import ----------
function download(name, text, type) {
  const blob = new Blob([text], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function subset(ids) {
  const set = ids ? new Set(ids) : null;
  const sessions = ui.data.sessions.filter((s) => !set || set.has(s.id));
  const events = ui.data.events.filter((e) => !set || set.has(e.session_id));
  return { sessions, events, metrics: ui.metrics.filter((m) => !set || set.has(m.sessionId)) };
}
function backupJSON({ sessions, events }) {
  return JSON.stringify({ format: 'preptalk-test-backup', version: 1, exportedAt: new Date().toISOString(),
    sessions: sessions.map((s) => ({ session: s, events: events.filter((e) => e.session_id === s.id) })) }, null, 2);
}
function exportDialog(ids) {
  const label = ids ? `${ids.length} selected session${ids.length === 1 ? '' : 's'}` : 'all sessions';
  openDialog(`<h2>Export ${label}</h2><p class="muted">CSV files open in Google Sheets and Excel.</p>
    <button class="btn" data-x="events">Raw events (CSV)</button><button class="btn" data-x="summary">Task summary (CSV)</button><button class="btn" data-x="json">Full backup (JSON)</button>
    <button class="link" data-x="close">Close</button>`, (x) => {
    const d = subset(ids);
    if (x === 'events') download(dated('preptalk_events', 'csv'), eventsCSV(d.sessions, d.events), 'text/csv;charset=utf-8');
    if (x === 'summary') download(dated('preptalk_task_summary', 'csv'), taskSummaryCSV(d.metrics), 'text/csv;charset=utf-8');
    if (x === 'json') download(dated('preptalk_backup', 'json'), backupJSON(d), 'application/json');
    return x === 'close';
  });
}
async function importFile(file) {
  try {
    const { imported, skipped } = await P.importSessions(await file.text());
    await refresh(); route();
    toast(`Imported ${imported} session${imported === 1 ? '' : 's'}, skipped ${skipped}`);
  } catch (e) { toast('Import failed: ' + (e.message || e)); }
}
function confirmDelete(ids) {
  const names = ids.map((id) => ui.data.sessions.find((s) => s.id === id)?.session_name || id);
  openDialog(`<h2>Delete ${ids.length} session${ids.length === 1 ? '' : 's'}?</h2><p>This removes the session${ids.length === 1 ? '' : 's'} and every recorded event for everyone on the team. It can't be undone.</p>
    <ul>${names.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
    <div class="toolbar"><button class="btn danger" data-x="yes">Delete</button><button class="btn" data-x="no">Keep</button></div>`, async (x) => {
    if (x !== 'yes') return true;
    try { await P.deleteSession(ids); ids.forEach((id) => ui.list.selected.delete(id)); await refresh(); location.hash = '#/'; route(); toast(`Deleted ${ids.length} session${ids.length === 1 ? '' : 's'}`); }
    catch (e) { toast('Delete failed: ' + (e.message || e)); }
    return true;
  });
}

// ---------- dialogs and toasts ----------
function openDialog(html, onAction) {
  $('dialog').innerHTML = `<div class="scrim"><div class="dialog" role="dialog" aria-modal="true">${html}</div></div>`;
  const root = $('dialog').firstElementChild;
  const close = () => { $('dialog').innerHTML = ''; };
  root.addEventListener('click', async (e) => {
    if (e.target === root) return close();
    const x = e.target.closest('[data-x]')?.dataset.x;
    if (x && (await onAction(x))) close();
  });
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  root.querySelector('button')?.focus();
}
let toastTimer;
function toast(msg) {
  document.querySelector('.toast')?.remove();
  const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg; document.body.appendChild(t);
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.remove(), 3500);
}

// ---------- events ----------
document.addEventListener('click', async (e) => {
  const sortBtn = e.target.closest('[data-sort]');
  if (sortBtn) { const k = sortBtn.dataset.sort, L = ui.list; L.dir = L.sort === k ? -L.dir : 1; L.sort = k; return renderList(); }
  const chip = e.target.closest('[data-chip]');
  if (chip) { const t = chip.dataset.chip; ui.timelineHidden.has(t) ? ui.timelineHidden.delete(t) : ui.timelineHidden.add(t); return route(); }
  const sel = e.target.closest('[data-sel]');
  if (sel) { e.stopPropagation(); sel.checked ? ui.list.selected.add(sel.dataset.sel) : ui.list.selected.delete(sel.dataset.sel); return renderList(); }
  const a = e.target.closest('[data-a]')?.dataset.a;
  if (a === 'sel-all') { const { rows } = filteredMetrics(); const all = e.target.checked; rows.forEach((m) => all ? ui.list.selected.add(m.sessionId) : ui.list.selected.delete(m.sessionId)); return renderList(); }
  if (a === 'signout') { await P.signOut(); ui.user = null; ui.loaded = false; return renderSignIn(); }
  if (a === 'refresh') { await refresh(); route(); return toast('Up to date'); }
  if (a === 'compare') { location.hash = `#/aggregate?ids=${[...ui.list.selected].join(',')}`; return; }
  if (a === 'export-sel') return exportDialog([...ui.list.selected]);
  if (a === 'export-all') return exportDialog(null);
  if (a === 'delete-sel') return confirmDelete([...ui.list.selected]);
  if (a === 'delete-one') return confirmDelete([e.target.closest('[data-id]').dataset.id]);
  if (a === 'export-one') { const id = e.target.closest('[data-id]').dataset.id, d = subset([id]); const name = (d.sessions[0]?.session_name || 'session').replace(/[^\w-]+/g, '_');
    download(dated(`preptalk_events_${name}`, 'csv'), eventsCSV(d.sessions, d.events), 'text/csv;charset=utf-8');
    download(dated(`preptalk_task_summary_${name}`, 'csv'), taskSummaryCSV(d.metrics), 'text/csv;charset=utf-8'); return; }
  if (a === 'export-one-json') { const id = e.target.closest('[data-id]').dataset.id; return download(dated('preptalk_session', 'json'), backupJSON(subset([id])), 'application/json'); }
  if (a === 'export-agg') return download(dated('preptalk_aggregate', 'csv'), aggregateCSV(ui.lastAgg || []), 'text/csv;charset=utf-8');
  const row = e.target.closest('tr[data-open]');
  if (row && !e.target.closest('input, button, a')) location.hash = `#/session/${row.dataset.open}`;
});
document.addEventListener('keydown', (e) => {
  const row = e.target.closest?.('tr[data-open]');
  if (row && e.key === 'Enter') location.hash = `#/session/${row.dataset.open}`;
  if (e.target.matches?.('label.btn') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.target.querySelector('input')?.click(); }
});
document.addEventListener('change', (e) => { if (e.target.matches('[data-a=import]') && e.target.files[0]) { importFile(e.target.files[0]); e.target.value = ''; } });

boot();
