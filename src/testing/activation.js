// The only testing code that runs in normal use: a URL check and a long-press
// listener. Everything else loads on demand, the first time it is needed.
const ACTIVE_KEY = 'preptalk_test_active';
const HOLD_MS = 3000;

let loading = null;
function loadMode() {
  loading ||= import('./mode.js');
  return loading;
}

function hasActiveSession() {
  try { return !!localStorage.getItem(ACTIVE_KEY); } catch { return false; }
}

// Test data that never reached the database (say, the tab closed while offline).
function hasUnsentData() {
  try {
    const o = JSON.parse(localStorage.getItem('preptalk_test_outbox') || 'null');
    return !!o && (o.sessions?.length || 0) + (o.events?.length || 0) > 0;
  } catch { return false; }
}

export function initTestingTriggers() {
  try {
    const params = new URLSearchParams(location.search);
    if (params.get('test') === '1') {
      // Drop the flag so a refresh mid-session resumes the task instead of reopening setup.
      params.delete('test');
      history.replaceState(history.state, '', location.pathname + (params.size ? `?${params}` : '') + location.hash);
      loadMode().then((m) => (hasActiveSession() ? m.resume() : m.openSetup())).catch(warn);
    } else if (hasActiveSession() || hasUnsentData()) loadMode().then((m) => m.resume()).catch(warn);
    watchLongPress();
  } catch (e) { warn(e); }
}

// Hold the PrepTalk title (desktop) or the Home headline (phone) for 3 seconds.
function watchLongPress() {
  let timer = null, start = null;
  const cancel = () => { clearTimeout(timer); timer = null; };
  document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('[data-test-trigger]')) return;
    start = { x: e.clientX, y: e.clientY };
    cancel();
    timer = setTimeout(() => { timer = null; loadMode().then((m) => m.openSetup()).catch(warn); }, HOLD_MS);
  });
  document.addEventListener('pointermove', (e) => {
    if (timer && start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 12) cancel();
  });
  document.addEventListener('pointerup', cancel);
  document.addEventListener('pointercancel', cancel);
  document.addEventListener('contextmenu', (e) => { if (timer && e.target.closest('[data-test-trigger]')) e.preventDefault(); });
}

function warn(e) { console.warn('[testing] could not start testing mode', e); }
