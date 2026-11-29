// Testing mode: the setup dialog, the task banner, the tap and navigation capture,
// and the PDF report when a session ends. Loaded only when testing mode is opened
// (or a running session is resumed after a refresh).
import './testing.css';
import { hooks } from './hooks.js';
import { storage as getStorage } from './storage.js';
import { createLogger, validateSetup } from './logger.js';
import { TASKS, TESTING_OPTIONS } from './tasks.js';

const storage = getStorage();
const logger = createLogger({ storage, getScreen: () => safeState().screen });
let installed = false, banner = null, dialog = null, capTimer = null, taskEvents = [];

function safeState() { try { return hooks.state() || {}; } catch { return {}; } }
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const fmtDate = (iso) => new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

// ---------- report ----------
async function downloadReport(sessionId) {
  try {
    const saved = storage.getSession(sessionId);
    if (!saved?.session) return false;
    const { downloadReport: save } = await import('./report.js');
    save(saved.session, saved.events);
    return true;
  } catch (e) { console.warn('[testing] could not make the PDF report', e); return false; }
}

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
  hooks.nav = (from, to) => { logger.log('nav', { detail: `${from} → ${to}`, screen: to }); renderBanner(); };
  hooks.event = (type, fields = {}) => logger.log(type, fields);
}

// Remember this task's own events so the auto-success check can read them.
const appendEvents = storage.appendEvents;
storage.appendEvents = (rows) => {
  const a = logger.get();
  if (a?.currentTaskId) taskEvents.push(...rows.filter((r) => r.task_id === a.currentTaskId));
  const out = appendEvents(rows);
  queueMicrotask(maybeAdvance); // after the event that triggered it has been logged
  return out;
};

// As soon as a task's goal is reached (tasks.js autoSuccess), complete it and start the next.
let advancing = false, flash = '', flashTimer = null;
function maybeAdvance() {
  const a = logger.get();
  if (advancing || !a?.taskStarted) return;
  let reached = false;
  try { reached = !!TASKS[a.taskIndex]?.autoSuccess(taskEvents, safeState()); } catch {}
  if (!reached) return;
  advancing = true;
  logger.completeTask(true, 'moved on automatically');
  taskEvents = [];
  const next = TASKS[a.taskIndex + 1];
  if (next) {
    logger.startTask(next.id);
    flash = `Task ${a.taskIndex + 1} complete. Next task:`;
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => { flash = ''; renderBanner(); }, 4000);
  }
  renderBanner();
  advancing = false;
}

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
  // All tasks done: keep recording until someone presses Finish.
  pulseOnChange(task ? i : 'all');
  const dots = TASKS.map((_, k) => `<span class="tm-dot ${k < i ? 'done' : k === i ? 'now' : ''}"></span>`).join('');
  if (!task) {
    banner.innerHTML = `<div class="tm-strip"><span class="tm-step">Study tasks complete</span><span class="tm-dots" aria-hidden="true">${dots}</span></div>
      <div class="tm-body"><p class="tm-title">✓ All ${TASKS.length} tasks complete</p>
      <p class="tm-text">Feel free to keep exploring. When you're ready, press <b>Finish</b> to end the study and download your results PDF.</p>
      <div class="tm-row"><button class="tm-btn tm-primary tm-big" data-t="finish">Finish</button></div></div>`;
    return;
  }
  const collapsed = banner.dataset.collapsed === '1';
  // "Record a rehearsal. Use the recording…" -> a large title and the instruction under it.
  const cut = task.instruction.indexOf('. ');
  const title = cut > 0 ? task.instruction.slice(0, cut) : task.instruction;
  const detail = cut > 0 ? task.instruction.slice(cut + 2) : '';
  banner.innerHTML = `
    <div class="tm-strip"><span class="tm-step">Task ${i + 1} of ${TASKS.length}</span><span class="tm-dots" aria-hidden="true">${dots}</span>
      <button class="tm-link" data-t="collapse" aria-expanded="${!collapsed}">${collapsed ? 'Show task' : 'Hide'}</button></div>
    ${collapsed ? '' : `<div class="tm-body">
    ${flash ? `<p class="tm-done" role="status">✓ ${esc(flash)}</p>` : ''}
    <p class="tm-title">${esc(title)}</p>${detail ? `<p class="tm-text">${esc(detail)}</p>` : ''}
    ${a.taskStarted ? `<p class="tm-hint" id="tmHint" ${capReached(a) ? '' : 'hidden'}>You can move on whenever you like.</p>
      <div class="tm-row"><button class="tm-btn" data-t="skip">I'm stuck, skip</button></div>`
      : `<div class="tm-row"><button class="tm-btn tm-primary tm-big" data-t="start">Start task</button></div>`}</div>`}`;
  scheduleCap(a);
}

// A short pulse whenever a new task appears, so the change can't be missed.
let shownStep = null;
function pulseOnChange(step) {
  if (step === shownStep) return;
  shownStep = step;
  banner.classList.remove('tm-pulse'); void banner.offsetWidth; banner.classList.add('tm-pulse');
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
    case 'skip': logger.abandonTask(auto()); taskEvents = []; break;
    case 'finish': finishAll(); return;
    case 'again': downloadReport(banner.dataset.session); return;
    case 'close': banner.remove(); banner = null; return;
  }
  renderBanner();
}

// After the last task: end the session and download its report.
async function finishAll() {
  banner.dataset.finished = '1';
  const id = logger.endSession();
  banner.dataset.session = id || '';
  banner.innerHTML = `<div class="tm-strip"><span class="tm-step">Study finished</span></div><div class="tm-body"><p class="tm-title">Thank you! You've finished the study.</p><p class="tm-sync" role="status">Making the report…</p></div>`;
  const body = banner.querySelector('.tm-body');
  const ok = id && (await downloadReport(id));
  banner.querySelector('.tm-sync').textContent = ok ? 'Your results PDF has downloaded.' : 'The PDF could not be made automatically. Use the Download PDF button below.';
  body.insertAdjacentHTML('beforeend', `<p class="tm-text"><b>Next:</b></p>
    <ol class="tm-steps"><li>Send this PDF to the facilitator or a project member.</li><li>Make sure to fill out the questionnaire.</li></ol>
    <div class="tm-row">${id ? '<button class="tm-btn" data-t="again">Download PDF</button>' : ''}<a class="tm-btn tm-primary" href="${esc(TESTING_OPTIONS.formUrl)}" target="_blank" rel="noopener">Fill out the questionnaire</a><button class="tm-btn" data-t="close">Close</button></div>
    <p class="tm-sync">You can download the PDF again any time under "Start the study".</p>`);
}

// ---------- setup dialog ----------
export function openSetup() {
  try {
    install();
    dialog?.remove();
    const a = logger.get();
    const past = storage.listSessions();
    dialog = el(`<div class="tm-scrim" data-test-ignore><form class="tm-dialog" role="dialog" aria-modal="true" aria-labelledby="tmTitle" novalidate>
      <div class="tm-head"><h2 id="tmTitle">PrepTalk study</h2><button type="button" class="tm-link" data-t="dismiss">Close</button></div>
      ${a ? `<p>Your study is in progress, on task ${Math.min(a.taskIndex + 1, TASKS.length)} of ${TASKS.length}.</p>
        <button type="button" class="tm-btn" data-t="end">End the study now and download the PDF</button>`
      : `<p>${TASKS.length} short tasks. When you finish, a PDF of your results downloads: send it to the facilitator or a project member, then fill out a short questionnaire.</p>
        <label>Enter your name<input name="sessionName" maxlength="120" required autocomplete="name"></label>
        <p class="tm-error" role="alert" hidden></p>
        <button type="submit" class="tm-btn tm-primary">Start the study</button>`}
      ${past.length ? `<div class="tm-foot"><h3>Your results on this device (${past.length})</h3>
        <ul class="tm-list">${past.map(({ session: s }) => `<li data-run="${esc(s.id)}"><span class="tm-run"><b>${esc(s.session_name)}</b>
            <span class="tm-sync">${s.completed_at ? `Completed ${esc(fmtDate(s.completed_at))}` : `Not finished · started ${esc(fmtDate(s.started_at))}`}${s.participant_id ? ` · ${esc(s.participant_id)}` : ''}</span></span>
          <span class="tm-row"><button type="button" class="tm-btn tm-primary" data-t="pdf" data-id="${esc(s.id)}">Download PDF</button><button type="button" class="tm-btn" data-t="rename" data-id="${esc(s.id)}">Change name</button></span></li>`).join('')}</ul>
        <button type="button" class="tm-link" data-t="clear">Delete all results from this device</button></div>` : ''}
      </form></div>`);
    document.body.appendChild(dialog);
    const close = () => { dialog?.remove(); dialog = null; };
    dialog.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-t]'), t = btn?.dataset.t;
      if (e.target === dialog || t === 'dismiss') close();
      else if (t === 'pdf') downloadReport(btn.dataset.id);
      else if (t === 'rename') {
        const li = btn.closest('li'), s = storage.getSession(btn.dataset.id)?.session;
        li.querySelector('.tm-run').outerHTML = `<label class="tm-run">Name<input data-rename="${esc(s.id)}" maxlength="120" value="${esc(s.session_name)}"></label>`;
        btn.dataset.t = 'save-name'; btn.textContent = 'Save name';
        li.querySelector('[data-rename]').select();
      } else if (t === 'save-name') saveName(btn.dataset.id);
      else if (t === 'end') {
        const id = logger.endSession(); close(); renderBanner();
        if (id) downloadReport(id);
      } else if (t === 'clear') {
        if (btn.dataset.sure) { storage.clear(); openSetup(); }
        else { btn.dataset.sure = '1'; btn.textContent = 'Press again to delete all results from this device'; }
      }
    });
    const saveName = (id) => {
      const v = dialog.querySelector(`[data-rename="${CSS.escape(id)}"]`)?.value.trim();
      if (v) storage.updateSession(id, { session_name: v.slice(0, 120) });
      openSetup();
    };
    dialog.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') close();
      if (e.key === 'Enter' && e.target.dataset.rename) { e.preventDefault(); saveName(e.target.dataset.rename); }
    });
    dialog.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      const input = { sessionName: f.get('sessionName') };
      const problem = validateSetup(input);
      const err = dialog.querySelector('.tm-error');
      if (problem) { err.textContent = problem; err.hidden = false; return; }
      hooks.goHome();
      logger.startSession(input);
      taskEvents = [];
      logger.startTask(TASKS[0].id); // go straight into task 1, no separate "Start task" step
      close();
      renderBanner();
    });
    (dialog.querySelector('input') || dialog.querySelector('button'))?.focus();
  } catch (e) { console.warn('[testing] could not open setup', e); }
}

export function resume() {
  try {
    if (!logger.isActive()) return;
    install();
    logger.log('nav', { detail: 'page reloaded' });
    renderBanner();
  } catch (e) { console.warn('[testing] could not resume', e); }
}
