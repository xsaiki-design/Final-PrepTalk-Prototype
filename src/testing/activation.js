// The only testing code that runs in normal use: the "Start the study" button,
// and resuming a session that was running before a refresh. Everything else loads on demand.
// The running study lives in sessionStorage: a reload in the same tab resumes it, but opening
// the link again (a new tab or visit) starts fresh with the Start the study button.
const ACTIVE_KEY = 'preptalk_test_active';

let loading = null;
const loadMode = () => (loading ||= import('./mode.js'));

export function initTestingTriggers() {
  try {
    document.querySelector('[data-testing-entry]')?.addEventListener('click', () => loadMode().then((m) => m.openSetup()).catch(warn));
    localStorage.removeItem(ACTIVE_KEY); // older builds kept it here, which resumed on every visit
    if (sessionStorage.getItem(ACTIVE_KEY)) loadMode().then((m) => m.resume()).catch(warn);
  } catch (e) { warn(e); }
}

function warn(e) { console.warn('[testing] could not start testing mode', e); }
