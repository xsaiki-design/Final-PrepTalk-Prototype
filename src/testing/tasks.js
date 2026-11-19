// Usability test tasks. Edit the wording here; the logic lives elsewhere.
//
// expectedScreens: screens on the normal path. A nav to any other screen during
//   the task counts as off-path. Screen ids are the app's own:
//   home, history, session (one past session's score and feedback), choose (Choose a talk),
//   practice (the recorder, with planned length), results, progress, achievements,
//   profile, avatar, reminders.
// autoSuccess(events, state): best guess at success, logged next to the participant's
//   own "I'm done" (which is the source of truth). events are this task's events so far.
// questionnaire: related Google Forms items, shown in the dashboard.

const tapped = (events, prefix) => events.some((e) => e.event_type === 'tap' && (e.element_id || '').startsWith(prefix));
const navTo = (events, screen) => events.some((e) => e.event_type === 'nav' && e.screen === screen);

export const TASKS = [
  {
    id: 'T1',
    instruction: 'Start a new practice session for a 3-minute research presentation.',
    expectedScreens: ['home', 'choose', 'practice'],
    autoSuccess: (_events, s) => s.screen === 'practice' && s.type === 'research' && s.length === 3,
    questionnaire: ['B1', 'B2'],
  },
  {
    id: 'T2',
    instruction: 'Record a short practice (about 20 seconds), pause it once, then finish it.',
    expectedScreens: ['practice', 'results'],
    autoSuccess: (events) => {
      const pause = events.findIndex((e) => e.event_type === 'record_pause');
      return pause >= 0 && events.slice(pause).some((e) => e.event_type === 'record_finish');
    },
    questionnaire: ['B5', 'B6', 'B7'],
  },
  {
    id: 'T3',
    instruction: 'Find your score for one feedback category and open "How we score this" for it.',
    expectedScreens: ['results', 'session'],
    autoSuccess: (events) => tapped(events, 'how-we-score'),
    questionnaire: ['C2', 'C3', 'C4'],
  },
  {
    id: 'T4',
    instruction: 'Find a piece of feedback that points to a specific moment (a timestamp) in your recording, and replay it.',
    expectedScreens: ['session', 'results'],
    autoSuccess: (events) => tapped(events, 'replay-'),
    questionnaire: ['C6', 'C7'],
  },
  {
    id: 'T5',
    instruction: 'Use Progress to see how your practice has changed over time, then open one previous session.',
    expectedScreens: ['home', 'progress', 'history', 'session'],
    autoSuccess: (events) => navTo(events, 'progress') && navTo(events, 'session'),
    questionnaire: ['D1', 'D2'],
  },
  {
    id: 'T6',
    instruction: 'Find out how to earn XP and what reaching a new level unlocks.',
    expectedScreens: ['home', 'achievements', 'profile'],
    autoSuccess: (events) => navTo(events, 'achievements'),
    questionnaire: ['D5', 'B8'],
  },
  {
    id: 'T7',
    instruction: 'Change your avatar.',
    expectedScreens: ['home', 'profile', 'avatar'],
    autoSuccess: (events) => tapped(events, 'avatar-option'),
    questionnaire: ['B9'],
  },
];

export const TESTING_OPTIONS = {
  // After this long on one task, the banner says "You can move on whenever you like".
  // It never ends a task on its own.
  softTimeCapMs: 180000,
};

export const taskById = (id) => TASKS.find((t) => t.id === id);
