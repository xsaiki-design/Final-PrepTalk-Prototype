// The only testing code that runs in normal use: the "Enter testing mode" button,
// and resuming a session that was running before a refresh. Everything else loads on demand.
const ACTIVE_KEY = 'preptalk_test_active';

let loading = null;
const loadMode = () => (loading ||= import('./mode.js'));

export function initTestingTriggers() {
  try {
    document.querySelector('[data-testing-entry]')?.addEventListener('click', () => loadMode().then((m) => m.openSetup()).catch(warn));
    if (localStorage.getItem(ACTIVE_KEY)) loadMode().then((m) => m.resume()).catch(warn);
  } catch (e) { warn(e); }
}

function warn(e) { console.warn('[testing] could not start testing mode', e); }
