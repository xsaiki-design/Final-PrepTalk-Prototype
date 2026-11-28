// Usability test tasks. Edit the wording here; the logic lives elsewhere.
//
// expectedScreens: screens on the normal path. A nav to any other screen during
//   the task counts as off-path. Screen ids are the app's own:
//   home, history, session (one past session's score and feedback), choose (Choose a talk),
//   practice (the recorder, with planned length), results, progress, achievements,
//   profile, avatar, reminders.
// autoSuccess(events, state): the task's goal. When it becomes true the task completes and
//   the next one starts. events are this task's events so far.

const navTo = (events, screen) => events.some((e) => e.event_type === 'nav' && e.screen === screen);

// The three participant tasks, worded as on the study slide.
export const TASKS = [
  {
    id: 'T1',
    instruction: 'Record a rehearsal. Use the recording feature to rehearse a project presentation.',
    expectedScreens: ['home', 'choose', 'practice', 'results'],
    autoSuccess: (events) => events.some((e) => e.event_type === 'record_finish'),
  },
  {
    id: 'T2',
    instruction: 'View feedback. Review the feedback generated for the rehearsal.',
    expectedScreens: ['results', 'session'],
    autoSuccess: (events) => navTo(events, 'session'),
  },
  {
    id: 'T3',
    instruction: 'Check progress. Open the progress tracking to see improvement over time.',
    expectedScreens: ['session', 'results', 'home', 'progress'],
    autoSuccess: (events) => navTo(events, 'progress'),
  },
];

export const TESTING_OPTIONS = {
  // The questionnaire participants fill out after the study (shown at the end).
  formUrl: 'https://docs.google.com/forms/d/e/1FAIpQLScnlhnko5vTdcx2B6f1HgWiX9CIFwj_lkBxLJ5HQPYds4ztXw/viewform?usp=header',
  // After this long on one task, the banner says "You can move on whenever you like".
  // It never ends a task on its own.
  softTimeCapMs: 180000,
};

export const taskById = (id) => TASKS.find((t) => t.id === id);
