# The PrepTalk study (usability testing mode)

Participants take part on their own: you send them the prototype link, they press **Start the study**, do three short tasks, and send you the PDF of results that downloads at the end. Nothing is uploaded and there is no database or server: everything stays in the browser on their device.

- Participants enter their name, which appears on the PDF and in its file name.
- The study doesn't change the app, apart from a task card while it runs. On a laptop, pressing Start the study fades out everything under the PrepTalk logo, the study button included, and the task card takes its place (never over the phone). Everything comes back after **Finish**. The card stays visible while scrolling. On a phone it's docked to the top of the screen, and the page is pushed down by its height so it never covers the prototype (whose tab bar is at the bottom).
- Typed text and practice recordings are never logged, only taps, navigation and the events listed below.

## What participants do

1. Open the prototype and press **Start the study**. It's next to the description, to the left of the phone on a laptop, or below the app on a phone.
2. Type their name in **Enter your name** and press **Start the study**. The app returns to Home and the task banner shows Task 1, already started.
3. Task 1 starts straight away. From then on the study **moves to the next task by itself** as soon as the current one's goal is reached:
   - ending the recording (Finish practice) completes task 1;
   - opening the feedback completes task 2;
   - opening Progress completes task 3.

   The card flashes briefly when a new task appears, and screen readers announce it ("Task 2 of 3: View feedback. …").
4. After task 3 the banner says "✓ All 3 tasks complete. Still recording." Taps and navigation keep being logged, outside any task, until they press **Finish**.
5. **Finish** ends the study and downloads the PDF, named after them and the finish time, like `PrepTalk - Alex Chen - 2026-11-21 1542.pdf`. The banner thanks them and lists two next steps: send the PDF to the facilitator or a project member, and fill out the questionnaire (a **Fill out the questionnaire** button opens the Google Form in a new tab; its address is `formUrl` in [`tasks.js`](tasks.js)).

Other details:

- **Giving up on a task:** there is no "I'm done" button; a task only completes when its goal is reached. If they're stuck, they press **I'm stuck, skip**.
- **The task is always shown:** progress, title and full instruction can't be hidden. A very long instruction scrolls inside the card, which is capped at 30% of a phone screen.
- **Time cap:** after 3 minutes on one task the banner says "You can move on whenever you like". It never ends a task on its own.
- **Reloads:** a refresh or accidental reload is fine; the study resumes on the same task with nothing lost. Opening the link again later (a new tab or visit) doesn't resume: the page starts fresh with **Start the study**, and the unfinished run stays under **Your results on this device** as "Not finished".
- **Stopping early:** **Start the study** is hidden while a study runs, so it can't be started twice. To stop early, press **I'm stuck, skip** on each remaining task, then **Finish**.
- **Getting the PDF again:** **Start the study** also lists **Your results on this device**, newest first. Each shows the name and when it was completed (or "Not finished"), with **Download PDF** and **Change name** buttons. **Delete all results from this device** (pressed twice) clears the list.
- **File names:** characters a browser won't allow in a file name are dropped there; the PDF itself keeps the full name.

Results are kept in that browser's storage, so participants need the same browser on the same device to download them again. Clearing the browser's site data removes them.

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

- **Task completion time:** `task_complete.ts − task_start.ts`. Task 1 starts when the participant presses "Start the study"; each later task starts the moment the previous one ends, so its time includes reading the new instruction. A task ends when its goal is reached, or when the participant presses "I'm stuck, skip".
- **Completion:** "complete" when the goal was reached; "abandoned" when the participant pressed "I'm stuck, skip".
- **Misclick:** a tap on something that isn't interactive: not a button, link, form control, label, element with a button-like role, or element showing a pointer cursor. A tap on an icon or text inside a button counts as a tap on that button.
- **Off-path navigation:** during a task, a move to a screen that isn't in that task's expected screens.
- **Back count:** the number of `back` events during a task: the in-app back link (‹ Home, ‹ Results…) or the browser's back button.
- **Auto-success:** whether the app detected the task's goal. Tasks that ended on their own carry the detail `auto_success=true; moved on automatically`.

Combining sessions (means, medians, completion rates across participants) is done by hand from the reports, for example in a spreadsheet.

## What is logged

| Event | When |
|---|---|
| `session_start`, `session_end` | Run started; last task finished, or ended early (the end time is saved as the run's completion time) |
| `task_start`, `task_complete`, `task_abandon` | A task starts; its goal is reached (detail ends `moved on automatically`); I'm stuck, skip (detail: `auto_success=true/false`) |
| `tap`, `misclick` | Any tap outside the banner and the testing button (see definitions) |
| `nav` | Every screen change (detail: `from → to`). A `page reloaded` marker is also logged; it isn't counted as navigation. |
| `back` | In-app back link or browser back |
| `record_start`, `record_pause`, `record_resume`, `record_finish`, `record_cancel` | The recorder. Cancel is "Discard session". |
| `points_notification_shown`, `points_notification_dismissed` | The "Level reached" and "Badge unlocked" banners (detail says which, and whether it timed out or the participant left the screen) |

## How it works

- **[`activation.js`](activation.js):** the only testing code that runs in normal use. It wires the **Start the study** button and resumes a running session after a reload. Everything else loads on demand.
- **[`mode.js`](mode.js):** the setup dialog, the task banner, and the tap and navigation capture.
- **[`logger.js`](logger.js):** holds the active session (saved in `sessionStorage` as `preptalk_test_active`: it survives a refresh in the same tab, but opening the link again starts fresh) and turns moments into event rows.
- **[`storage.js`](storage.js):** keeps every session and its events on the device (`preptalk_test_local_sessions`).
- **[`metrics.js`](metrics.js):** computes the per-task numbers.
- **[`report.js`](report.js):** turns them into the PDF. It loads only when a report is made.
- **[`tasks.js`](tasks.js):** the task wording, expected screens and success checks.
- **[`../app/main.js`](../app/main.js):** the app. It reports moments through [`hooks.js`](hooks.js), which does nothing until testing mode starts.

`npm test` runs the unit tests for the metrics, logger, storage and report.
