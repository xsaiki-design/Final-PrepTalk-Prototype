// Testing mode: the setup dialog, the task banner and the tap and navigation capture.
// Loaded only when a facilitator opens testing mode (or a session is being resumed).
import './testing.css';
import { hooks } from './hooks.js';
import { storage as getStorage } from './storage.js';
import { createLogger, validateSetup } from './logger.js';
import { TASKS, TESTING_OPTIONS, taskById } from './tasks.js';
import { isConfigured } from './config.js';

const storage = getStorage();
const logger = createLogger({ storage, getScreen: () => safeState().screen });
const DASHBOARD_URL = '/admin/tests/';
let installed = false, banner = null, dialog = null, capTimer = null, taskEvents = [];

function safeState() { try { return hooks.state() || {}; } catch { return {}; } }
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

// ---------- instrumentation ----------
const INTERACTIVE = 'button, a[href], input, select, textarea, label, [role=button], [role=link], [role=tab], [role=switch], [role=checkbox]';

function interactiveAncestor(node) {
  const el = node?.nodeType === 1 ? node : node?.parentElement;
  if (!el) return null;
  // A real control wins, even when the tap lands on an icon or text inside it.
  const control = el.closest(INTERACTIVE);
  if (control && control !== document.body) return control;
  // Otherwise the outermost element that shows a pointer cursor (cursor is inherited).
  let hit = null;
  for (let n = el; n && n !== document.body; n = n.parentElement) if (getComputedStyle(n).cursor === 'pointer') hit = n;
  return hit;
}

function idFor(n) {
  const d = n.dataset || {};
  if (d.testid) return d.testid;
  for (const k of ['act', 'go', 'jump', 'badge', 'set', 'rem', 'avtab', 'filter', 'd']) if (d[k]) return `${k}:${d[k]}`;
  if (n.id) return `#${n.id}`;
  return n.tagName.toLowerCase();
}

function labelFor(n) {
  // Never log what someone typed: inputs are named by their label, never by their value.
  if (n.matches('input, textarea, select')) return n.getAttribute('aria-label') || n.getAttribute('placeholder') || n.name || n.type || '';
  return (n.getAttribute('aria-label') || n.innerText || n.textContent || '').replace(/\s+/g, ' ').trim();
}

function onClick(e) {
  try {
    if (!logger.isActive() || e.target.closest?.('[data-test-ignore]')) return;
    const hit = interactiveAncestor(e.target);
    if (hit) {
      logger.log('tap', { elementId: idFor(hit), elementLabel: labelFor(hit).slice(0, 60), detail: hit.disabled ? 'disabled' : null });
    } else {
      const t = e.target.nodeType === 1 ? e.target : e.target.parentElement;
      const text = (t?.innerText || t?.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60);
      const tag = t ? t.tagName.toLowerCase() + (t.classList[0] ? '.' + t.classList[0] : '') : 'unknown';
      logger.log('misclick', { elementId: tag, elementLabel: text || '(blank space)' });
    }
  } catch (err) { console.warn('[testing] tap capture failed', err); }
}

function install() {
  if (installed) return;
  installed = true;
  document.addEventListener('click', onClick, true);
  window.addEventListener('popstate', () => logger.log('back', { detail: 'browser back' }));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') storage.flush(); });
  hooks.nav = (from, to) => { logger.log('nav', { detail: `${from} → ${to}`, screen: to }); renderBanner(); };
  hooks.event = (type, fields = {}) => logger.log(type, fields);
}

// Remember this task's own events so the auto-success check can read them.
const appendEvents = storage.appendEvents;
storage.appendEvents = (rows) => {
  const a = logger.get();
  if (a?.currentTaskId) taskEvents.push(...rows.filter((r) => r.task_id === a.currentTaskId));
  return appendEvents(rows);
};

// ---------- banner ----------
function renderBanner() {
  const a = logger.get();
  if (!a && !banner?.dataset.finished) { banner?.remove(); banner = null; return; }
  if (!banner) {
    banner = el('<div class="tm-banner" data-test-ignore role="region" aria-label="Usability test task"></div>');
    document.body.appendChild(banner);
    banner.addEventListener('click', onBannerClick);
  }
  if (banner.dataset.finished) return;
  const i = a.taskIndex, task = TASKS[i];
  if (!task) { finishAll(); return; }
  const collapsed = banner.dataset.collapsed === '1';
  banner.innerHTML = `
    <div class="tm-head"><span class="tm-step">Task ${i + 1} of ${TASKS.length}</span>
      <button class="tm-link" data-t="collapse" aria-expanded="${!collapsed}">${collapsed ? 'Show' : 'Hide'}</button></div>
    ${collapsed ? '' : `<p class="tm-text">${esc(task.instruction)}</p>
    ${a.taskStarted ? `<p class="tm-hint" id="tmHint" ${capReached(a) ? '' : 'hidden'}>You can move on whenever you like.</p>
      <div class="tm-row"><button class="tm-btn tm-primary" data-t="done">I'm done</button><button class="tm-btn" data-t="skip">I'm stuck, skip</button></div>`
      : `<div class="tm-row"><button class="tm-btn tm-primary" data-t="start">Start task</button></div>`}`}`;
  scheduleCap(a);
}

const capReached = (a) => a.taskStarted && a.currentTaskStartMs && Date.now() - a.currentTaskStartMs >= TESTING_OPTIONS.softTimeCapMs;
function scheduleCap(a) {
  clearTimeout(capTimer);
  if (!a?.taskStarted || capReached(a)) return;
  capTimer = setTimeout(() => { const h = document.getElementById('tmHint'); if (h) h.hidden = false; }, TESTING_OPTIONS.softTimeCapMs - (Date.now() - a.currentTaskStartMs));
}

function onBannerClick(e) {
  const b = e.target.closest('[data-t]');
  if (!b) return;
  const a = logger.get();
  const task = a && TASKS[a.taskIndex];
  const auto = () => { try { return task?.autoSuccess(taskEvents, safeState()); } catch { return null; } };
  switch (b.dataset.t) {
    case 'collapse': banner.dataset.collapsed = banner.dataset.collapsed === '1' ? '0' : '1'; renderBanner(); return;
    case 'start': taskEvents = []; logger.startTask(task.id); break;
    case 'done': logger.completeTask(auto()); taskEvents = []; break;
    case 'skip': logger.abandonTask(auto()); taskEvents = []; break;
    case 'close': banner.remove(); banner = null; return;
  }
  renderBanner();
}

async function finishAll() {
  banner.dataset.finished = '1';
  banner.innerHTML = `<p class="tm-text"><b>All tasks complete.</b> Please let the facilitator know.</p><p class="tm-sync" data-sync></p>`;
  const stop = watchSync(banner.querySelector('[data-sync]'), () => {
    if (!banner) return;
    if (!banner.querySelector('[data-t=close]')) banner.insertAdjacentHTML('beforeend', '<div class="tm-row"><button class="tm-btn" data-t="close">Close</button></div>');
  });
  await logger.endSession();
  storage.stopSync();
  // Keep retrying until everything is uploaded, even after testing mode ends.
  const retry = setInterval(() => { if (storage.status().synced) { clearInterval(retry); stop(); } else storage.retryNow(); }, 10000);
}

// ---------- sync status ----------
function syncText(s) {
  if (!isConfigured()) s = { ...s, configured: false };
  if (s.synced) return s.configured === false ? 'Nothing waiting. (Upload is not set up, so data stays on this device.)' : 'All data synced ✓';
  const n = s.pendingEvents + s.pendingSessions;
  if (s.configured === false) return `${n} item${n == 1 ? '' : 's'} saved on this device. Upload is not set up (missing Supabase settings).`;
  return `${n} item${n == 1 ? '' : 's'} waiting to upload${s.syncing ? '…' : s.lastError ? ' (last try failed, retrying)' : ''}`;
}
function watchSync(node, onSynced) {
  return storage.subscribe((s) => { node.textContent = syncText(s); node.dataset.ok = s.synced ? '1' : '0'; if (s.synced) onSynced?.(); });
}

// ---------- setup dialog ----------
export function openSetup() {
  try {
    install();
    dialog?.remove();
    const a = logger.get();
    dialog = el(`<div class="tm-scrim" data-test-ignore><form class="tm-dialog" role="dialog" aria-modal="true" aria-labelledby="tmTitle" novalidate>
      <div class="tm-head"><h2 id="tmTitle">Usability testing</h2><button type="button" class="tm-link" data-t="dismiss">Close</button></div>
      ${a ? `<p>Session <b>${esc(a.sessionName)}</b> (${esc(a.participantId)}) is running, on task ${Math.min(a.taskIndex + 1, TASKS.length)} of ${TASKS.length}.</p>
        <button type="button" class="tm-btn" data-t="end">End this session now</button>`
      : `<label>Session name<input name="sessionName" maxlength="120" required placeholder="e.g. P03 - in person - Nov 21" autocomplete="off"></label>
        <label>Participant ID<input name="participantId" maxlength="5" required placeholder="P03" autocomplete="off" autocapitalize="characters"></label>
        <label>Facilitator notes (optional)<textarea name="notes" rows="3" maxlength="5000"></textarea></label>
        <p class="tm-warn">Don't enter participant names. Use IDs only.</p>
        <p class="tm-error" role="alert" hidden></p>
        <button type="submit" class="tm-btn tm-primary">Start session</button>`}
      <div class="tm-foot">
        <p class="tm-sync" data-sync></p>
        <div class="tm-row"><button type="button" class="tm-btn" data-t="retry">Retry now</button><button type="button" class="tm-btn" data-t="backup">Download local backup (JSON)</button></div>
        <a class="tm-link" href="${DASHBOARD_URL}" target="_blank" rel="noopener">Open the admin dashboard</a>
        ${isConfigured() ? '' : '<p class="tm-warn">Supabase settings are missing in this build, so sessions are kept on this device only. Use the backup to move them.</p>'}
      </div></form></div>`);
    document.body.appendChild(dialog);
    const stop = watchSync(dialog.querySelector('[data-sync]'));
    const close = () => { stop(); dialog?.remove(); dialog = null; };
    dialog.addEventListener('click', (e) => {
      const t = e.target.closest('[data-t]')?.dataset.t;
      if (e.target === dialog || t === 'dismiss') close();
      else if (t === 'retry') storage.retryNow();
      else if (t === 'backup') downloadBackup();
      else if (t === 'end') { logger.endSession().then(() => { close(); renderBanner(); }); }
    });
    dialog.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    dialog.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      const input = { sessionName: f.get('sessionName'), participantId: String(f.get('participantId') || '').toUpperCase(), notes: f.get('notes') };
      const problem = validateSetup(input);
      const err = dialog.querySelector('.tm-error');
      if (problem) { err.textContent = problem; err.hidden = false; return; }
      hooks.goHome();
      logger.startSession(input);
      taskEvents = [];
      close();
      renderBanner();
    });
    (dialog.querySelector('input') || dialog.querySelector('button'))?.focus();
  } catch (e) { console.warn('[testing] could not open setup', e); }
}

export function resume() {
  try {
    if (!logger.isActive()) {
      // No session running, only leftover data: upload it quietly, then stop.
      storage.startSync();
      const stop = storage.subscribe((s) => { if (s.synced) { storage.stopSync(); setTimeout(() => stop()); } });
      return;
    }
    install();
    storage.startSync();
    logger.log('nav', { detail: 'page reloaded' });
    renderBanner();
  } catch (e) { console.warn('[testing] could not resume', e); }
}

function downloadBackup() {
  try {
    const blob = new Blob([JSON.stringify(storage.localBackup(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `preptalk_local_backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  } catch (e) { console.warn('[testing] backup failed', e); }
}
