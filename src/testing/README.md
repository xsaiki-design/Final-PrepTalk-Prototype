# Usability testing mode

PrepTalk has a **testing mode** that logs what a participant does during a usability test. When the last task is done, it **downloads a PDF report** of the session on the testing device. Nothing is uploaded and there is no database or server: everything stays in the browser on that device.

- Each run gets whatever name you like, plus an optional participant code such as `P03`. Don't use participants' real names.
- Testing mode doesn't change the app, apart from a small grey task banner while a session runs.
- Typed text and practice recordings are never logged, only taps, navigation and the events listed below.

## Run a test session

**Before the participant arrives**

1. Open the app on the test device and press **Enter testing mode**. It's under the description, to the left of the phone on a laptop, or below the app on a phone.
2. Fill in the setup dialog:
   - **Run name**: anything you like, for example `Pilot 2 - library`. It appears on the PDF and in its file name, and you can rename the run later.
   - **Participant** (optional): a code such as `P03`.
   - **Facilitator notes** (optional).
3. Press **Start run**. The app returns to Home and the grey banner shows Task 1.

**During the session**

- The participant presses **Start task** for the first task. From then on, testing mode **moves to the next task by itself** as soon as the current one's goal is reached: ending the recording (Finish practice) completes task 1, opening the feedback completes task 2, and opening Progress completes task 3. The run keeps recording after that until someone presses **Finish** in the banner. The banner briefly shows "✓ Task 1 complete. Next task:".
- If the app doesn't notice, the participant can still press **I'm done**, or **I'm stuck, skip** if they give up.
- **Hide** collapses the banner if it covers something.
- After 3 minutes on one task the banner says "You can move on whenever you like". It never ends a task on its own.
- A refresh or accidental reload is fine: the session resumes on the same task with nothing lost.

**After the last task**

- The banner says "✓ All 3 tasks complete. Still recording." Taps and navigation keep being logged (outside any task) so you can see what the participant does next.
- Press **Finish** to end the run. The PDF of results downloads, and the run is saved with the date and time it was finished.
- The PDF is named after the run and its completion time, like `PrepTalk - Pilot 2 - library - 2026-11-21 1542.pdf`. Characters a browser won't allow in a file name are dropped there; the PDF itself keeps the full name.
- **Download PDF** in the banner saves another copy.
- To stop early, open **Enter testing mode** and choose **End this run now and download its PDF**.
- **Enter testing mode** also lists **Saved runs on this device**, newest first. Each shows its name and when it was completed (or "Not finished"), with **Download PDF** and **Rename** buttons. Press **Delete all saved runs from this device** twice to clear the list.

Runs are kept in that browser's storage, so use the same browser on the same device to download them again. Clearing the browser's site data removes them.

## What's in the report

1. **Session:** run name, participant, start and completion date and time, duration, status, task totals, misclicks, back presses, device, app version and notes.
2. **Tasks:** one row per task with its status, time, taps, misclicks, back presses, off-path moves and the app's auto-detected result.
3. **Screen path per task:** the screens visited during each task, with off-path screens marked `*`.
4. **How these numbers are measured:** the definitions below.
5. **Event log:** every logged event with its time since the session started.

## The tasks

Edit the wording in [`tasks.js`](tasks.js).

| ID | Instruction | Expected screens | Auto-detected success |
|---|---|---|---|
| T1 | Record a rehearsal. Use the recording feature to rehearse a project presentation. | home, choose, practice, results | A recording is finished |
| T2 | View feedback. Review the feedback generated for the rehearsal. | results, session | The feedback page (`session`) is opened |
| T3 | Check progress. Open the progress tracking to see improvement over time. | session, results, home, progress | Progress is opened |

Screen names are the app's own: `home`, `history`, `session` (one session's score and feedback), `choose` (Choose a talk), `practice` (the recorder, including planned length), `results`, `progress`, `achievements`, `profile`, `avatar`, `reminders`.

The app ships with eight clearly made-up past sessions, so Progress has a history to show in T3.

## Definitions for the report

- **Task completion time:** `task_complete.ts − task_start.ts`. Task 1 starts at "Start task"; each later task starts the moment the previous one ends, so its time includes reading the new instruction. A task ends when its goal is reached, or when the participant presses "I'm done" or "I'm stuck, skip".
- **Completion:** "complete" when the goal was reached (or the participant pressed "I'm done"); "abandoned" when they pressed "I'm stuck, skip".
- **Misclick:** a tap on something that isn't interactive: not a button, link, form control, label, element with a button-like role, or element showing a pointer cursor. A tap on an icon or text inside a button counts as a tap on that button.
- **Off-path navigation:** during a task, a move to a screen that isn't in that task's expected screens.
- **Back count:** the number of `back` events during a task: the in-app back link (‹ Home, ‹ Results…) or the browser's back button.
- **Auto-success:** whether the app detected the task's goal. Tasks that ended on their own carry the detail `auto_success=true; moved on automatically`.

Combining sessions (means, medians, completion rates across participants) is done by hand from the reports, for example in a spreadsheet.

## What is logged

| Event | When |
|---|---|
| `session_start`, `session_end` | Run started; last task finished, or ended early (the end time is saved as the run's completion time) |
| `task_start`, `task_complete`, `task_abandon` | A task starts; its goal is reached (detail ends `moved on automatically`) or I'm done; I'm stuck, skip (detail: `auto_success=true/false`) |
| `tap`, `misclick` | Any tap outside the banner and the testing button (see definitions) |
| `nav` | Every screen change (detail: `from → to`). A `page reloaded` marker is also logged; it isn't counted as navigation. |
| `back` | In-app back link or browser back |
| `record_start`, `record_pause`, `record_resume`, `record_finish`, `record_cancel` | The recorder. Cancel is "Discard session". |
| `points_notification_shown`, `points_notification_dismissed` | The "Level reached" and "Badge unlocked" banners (detail says which, and whether it timed out or the participant left the screen) |

## How it works

- **[`activation.js`](activation.js):** the only testing code that runs in normal use. It wires the **Enter testing mode** button and resumes a running session after a reload. Everything else loads on demand.
- **[`mode.js`](mode.js):** the setup dialog, the task banner, and the tap and navigation capture.
- **[`logger.js`](logger.js):** holds the active session (saved in `localStorage` as `preptalk_test_active`, so it survives a refresh) and turns moments into event rows.
- **[`storage.js`](storage.js):** keeps every session and its events on the device (`preptalk_test_local_sessions`).
- **[`metrics.js`](metrics.js):** computes the per-task numbers.
- **[`report.js`](report.js):** turns them into the PDF. It loads only when a report is made.
- **[`tasks.js`](tasks.js):** the task wording, expected screens and success checks.
- **[`../app/main.js`](../app/main.js):** the app. It reports moments through [`hooks.js`](hooks.js), which does nothing until testing mode starts.

`npm test` runs the unit tests for the metrics, logger, storage and report.
