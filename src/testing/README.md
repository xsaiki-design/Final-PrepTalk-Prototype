# Usability testing mode and admin dashboard

PrepTalk has a hidden **testing mode** that logs what participants do during a usability test, and an **admin dashboard** where the team reviews every session from any device. The data gives objective numbers (task time, completion rate, misclicks) to report next to the Google Forms questionnaire.

- Participants are identified only by an ID such as `P03` and a session name. No names or personal details are collected.
- Testing mode doesn't change the app, apart from a small grey task banner while a session runs.
- Practice recordings are not uploaded. Only taps, navigation and the events listed below are logged, and typed text is never logged.

## Contents

1. [Set up Supabase (once, by one teammate)](#1-set-up-supabase-once-by-one-teammate)
2. [Add a teammate to the dashboard](#2-add-a-teammate-to-the-dashboard)
3. [Environment variables](#3-environment-variables)
4. [Run a test session](#4-run-a-test-session)
5. [Use the dashboard](#5-use-the-dashboard)
6. [Definitions for the report](#6-definitions-for-the-report)
7. [What is logged](#7-what-is-logged)
8. [Verification checklist](#8-verification-checklist)
9. [How it works](#9-how-it-works)

## 1. Set up Supabase (once, by one teammate)

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor**, paste the whole of [`supabase/migrations/20261119000000_usability_testing.sql`](../../supabase/migrations/20261119000000_usability_testing.sql), and run it. If you use the Supabase CLI instead, run `supabase db push` from the repo root.
3. Under **Authentication → Sign In / Providers**, make sure **Email** is enabled.
4. Under **Authentication → URL Configuration**, set **Site URL** to the deployed app (for example `https://preptalk.vercel.app`) and add `https://preptalk.vercel.app/admin/tests/` to **Redirect URLs**, so the sign-in link returns to the dashboard. For local work, also add `http://localhost:5173/admin/tests/`.
5. Add each teammate as described in [section 2](#2-add-a-teammate-to-the-dashboard).
6. Under **Project Settings → API** (or **API Keys**), copy the **Project URL** and the **anon public** key (newer projects call it the **publishable** key; either works). Put them in the environment variables in [section 3](#3-environment-variables).
7. Deploy the app on Vercel (see the main [README](../../README.md#deploy-on-vercel)) and share the dashboard address, `https://<your-app>/admin/tests/`, with the team.
8. Run the security checks in [section 8](#8-verification-checklist) and record the results there.

**Never use the `service_role` (secret) key in this project.** The app only needs the public anon key. Row Level Security makes that key insert-only: it can add test rows but can't read, change or delete anything.

## 2. Add a teammate to the dashboard

Each teammate needs two things: a Supabase login and a place on the allowlist.

1. **Create the login.** In **Authentication → Users**, choose **Add user**. Either send an invite, or create the user with an email and password (tick **Auto Confirm User**). The dashboard's sign-in link only works for existing users, so this step is required even for link sign-in.
2. **Add the email to the allowlist.** In the SQL Editor, run:

   ```sql
   insert into public.test_admins (email) values ('teammate@mail.utoronto.ca');
   ```

To remove someone, `delete from public.test_admins where email = '…';`. They lose access to the data straight away, even if still signed in.

## 3. Environment variables

| Name | Value |
|---|---|
| `VITE_SUPABASE_URL` | The project URL, like `https://abcd1234.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | The anon public (publishable) key |

- **Locally:** copy `.env.example` to `.env.local` and fill both in. `.env.local` is in `.gitignore`, so it is never committed.
- **On Vercel:** Project → Settings → Environment Variables. Add both for Production and Preview, then redeploy.

If they are missing, the app still works and testing mode still records, but data stays on the device. The setup dialog says so and offers a backup download.

## 4. Run a test session

**Before the participant arrives**

1. Open the app on the test device. Add `?test=1` to the address (for example `https://<your-app>/?test=1`), **or** press and hold the **PrepTalk** title (desktop) or the **"Ready to rehearse?"** headline on Home (phone) for 3 seconds.
2. Fill in the setup dialog:
   - **Session name**, for example `P03 - in person - Nov 21`. This is how you will find it later.
   - **Participant ID**: `P` plus 1 to 4 digits. Don't reuse an ID; the dashboard flags duplicates.
   - **Facilitator notes**, optional. You can edit them later in the dashboard.
3. Check the sync line says data can upload (not "Upload is not set up").
4. Press **Start session**. The app returns to Home and the grey banner shows Task 1.

**During the session**

- The participant presses **Start task**, does the task, then **I'm done**, or **I'm stuck, skip** if they give up. Their button is what counts as complete or abandoned.
- **Hide** collapses the banner if it covers something.
- After 3 minutes on one task the banner says "You can move on whenever you like". It never ends a task on its own.
- A refresh or accidental reload is fine: the session resumes on the same task with nothing lost.
- If the Wi-Fi drops, keep going. Events wait on the device and upload when the connection is back.

**After the last task**

- The banner says "All tasks complete. Please let the facilitator know." and shows the upload status. Wait until it reads **All data synced ✓** before closing the tab.
- If the upload can't finish, open the setup dialog again (`?test=1` or the long-press) and choose **Download local backup (JSON)**. Import that file in the dashboard later.

**The tasks** (edit the wording in [`tasks.js`](tasks.js)):

| ID | Instruction | Expected screens | Auto-detected success | Questionnaire |
|---|---|---|---|---|
| T1 | Start a new practice session for a 3-minute research presentation. | home, choose, practice | On the recorder with Research presentation and 3 minutes set | B1, B2 |
| T2 | Record a short practice (about 20 seconds), pause it once, then finish it. | practice, results | `record_finish` after a `record_pause` | B5, B6, B7 |
| T3 | Find your score for one feedback category and open "How we score this" for it. | results, session | "How we score this" tapped | C2, C3, C4 |
| T4 | Find a piece of feedback that points to a specific moment (a timestamp) in your recording, and replay it. | session, results | A timestamped Replay button tapped | C6, C7 |
| T5 | Use Progress to see how your practice has changed over time, then open one previous session. | home, progress, history, session | Progress opened and a past session opened | D1, D2 |
| T6 | Find out how to earn XP and what reaching a new level unlocks. | home, achievements, profile | Achievements opened | D5, B8 |
| T7 | Change your avatar. | home, profile, avatar | An avatar option tapped | B9 |

Screen names are the app's own: `home`, `history`, `session` (one session's score and feedback), `choose` (Choose a talk), `practice` (the recorder, including planned length), `results`, `progress`, `achievements`, `profile`, `avatar`, `reminders`.

T4 and T5 need earlier sessions to look at. The app already ships with eight clearly made-up past sessions on every device. They are part of the prototype, not test data, and are never uploaded.

## 5. Use the dashboard

Open `https://<your-app>/admin/tests/` and sign in with your email and password, or ask for a sign-in link. It is never linked from the app. Accounts not on the allowlist see a message and no data.

- **Sessions:** one row per participant run. Search by name, participant or notes; sort by any column; filter by date, status, or "has abandoned tasks". ⚠ marks a participant ID used more than once. Tick rows to **Compare**, **Export** or **Delete** them. New sessions appear on their own within about 15 seconds.
- **Session detail:** click a row.
  - **Header:** the name and notes are editable and save as you type.
  - **Task table:** each task's status, time, taps, misclicks, back presses, off-path navigation and the auto-detected result. Shaded cells are worse than that task's median across all sessions.
  - **Screen path:** the screens visited during each task, with off-path screens shaded.
  - **Timeline:** every event under its task. The coloured chips show or hide event types (taps are hidden at first).
- **Aggregate:** per-task numbers across all sessions, or just the ones you compared, plus three charts and the most frequent misclick targets. By default it leaves out sessions still in progress.
- **Exports (CSV and JSON):**
  - **Raw events:** one row per event.
  - **Task summary:** one row per session and task.
  - **Aggregate table.**
  - **Full JSON backup.**

  CSV files open directly in Google Sheets and Excel.
- **Import JSON:** loads a backup, either the participant device's local backup or a dashboard export. Sessions already in the database are skipped, so importing twice is harmless.

All numbers come from one shared module, [`metrics.js`](metrics.js), used by both the dashboard and the CSV exports, so they always agree.

## 6. Definitions for the report

- **Task completion time:** `task_complete.ts − task_start.ts`, for tasks the participant marked done. Abandoned tasks are left out of time statistics.
- **Completion rate:** of the participants who started a task, the share who pressed "I'm done" rather than "I'm stuck, skip".
- **Misclick:** a tap on something that isn't interactive: not a button, link, form control, label, element with a button-like role, or element showing a pointer cursor. A tap on an icon or text inside a button counts as a tap on that button.
- **Off-path navigation:** during a task, a move to a screen that isn't in that task's expected screens (table above).
- **Back count:** the number of `back` events during a task: the in-app back link (‹ Home, ‹ Results…) or the browser's back button.
- **Auto-success:** the app's own guess at whether the task was achieved, recorded beside the participant's answer. The participant's "I'm done" is the source of truth for completion.

## 7. What is logged

Each event row has: a unique ID, the session, a timestamp, milliseconds since the task started, the participant ID, the task ID, the current screen, the event type, and where relevant the control's ID, its visible label (60 characters at most) and a short detail.

| Event | When |
|---|---|
| `session_start`, `session_end` | Setup confirmed; last task finished, or "End this session now" |
| `task_start`, `task_complete`, `task_abandon` | Start task; I'm done; I'm stuck, skip (detail: `auto_success=true/false`) |
| `tap`, `misclick` | Any tap outside the banner (see definitions) |
| `nav` | Every screen change (detail: `from → to`). A `page reloaded` marker is also logged; it isn't counted as navigation. |
| `back` | In-app back link or browser back |
| `record_start`, `record_pause`, `record_resume`, `record_finish`, `record_cancel` | The recorder. Cancel is "Discard session". |
| `points_notification_shown`, `points_notification_dismissed` | The "Level reached" and "Badge unlocked" banners (detail says which, and whether it timed out or the participant left the screen) |

Text typed into a field is never logged, only that the field was tapped.

## 8. Verification checklist

**Security rules (run once the project exists).** From the repo root, with the values from section 3:

```bash
VITE_SUPABASE_URL=... VITE_SUPABASE_ANON_KEY=... ADMIN_EMAIL=... ADMIN_PASSWORD=... OTHER_EMAIL=... OTHER_PASSWORD=... npm run verify:rls
```

`ADMIN_*` is an allowlisted teammate. `OTHER_*` is any signed-up account that is **not** on the allowlist. The script creates one throwaway session as an anonymous device, checks what each role can and can't do, then deletes it. It also checks whether re-sending the same event is accepted without creating a duplicate; if the database refuses that form, the app automatically falls back to plain inserts.

| Check | Expected | Result |
|---|---|---|
| anon inserts a session and an event | allowed | not run yet |
| anon selects from either table | 0 rows | not run yet |
| anon updates or deletes | refused | not run yet |
| allowlisted user selects, edits notes, deletes | allowed | not run yet |
| signed-in user not on the allowlist selects | 0 rows | not run yet |

**Checked during development** (no Supabase connection was available, so these used a local build and the dashboard's sample data):

| # | Check | Result |
|---|---|---|
| 2 | Normal use: no banner, no testing code or Supabase requests, nothing written to the device, no visual change | Pass |
| 3 | `?test=1` and a 3-second long-press open setup; a blank session name or a bad participant ID is refused | Pass |
| 4 | All 7 tasks as P00: one start and one complete or abandon per task; blank taps are misclicks; banner taps aren't logged; recording and level/badge events appear | Pass |
| 5 | Offline, then back online: everything uploads, no duplicates | Pass in unit tests with a simulated database |
| 6 | Refresh mid-task resumes the same task, already started, with no lost events | Pass |
| 7 | Two devices, both visible on a third | Needs the real project |
| 8 | Dashboard: search, sort, filters, notes autosave, delete; T1 taps and misclicks match a manual count of the raw events | Pass with sample data. The allowlist check needs the real project. |
| 9 | Aggregates match the summary CSV | Pass in unit tests (`npm test`) |
| 10 | CSVs: every field quoted, UTF-8, header row | Pass in unit tests; open one in Google Sheets to confirm |
| 11 | Re-importing a backup skips every duplicate | Pass |
| 12 | No console errors in normal mode, testing mode or the dashboard; no service-role key anywhere | Pass |

## 9. How it works

- [`activation.js`](activation.js) is the only testing code that runs in normal use. It checks for `?test=1`, listens for the long-press, and resumes a running session or uploads leftover data after a reload. Everything else loads on demand.
- [`mode.js`](mode.js) contains the setup dialog, the task banner, and the tap and navigation capture.
- [`logger.js`](logger.js) holds the active session (saved in `localStorage` as `preptalk_test_active`, so it survives a refresh) and turns moments into event rows.
- [`storage.js`](storage.js) writes every row to a local outbox (`preptalk_test_outbox`) first.
  - **Syncing:** it uploads in batches of up to 200, every 5 seconds, after each task, when the tab is hidden and at the end of the session.
  - **Failures:** it backs off 5, 10, 20… up to 60 seconds between retries.
  - **Order and duplicates:** the session row always goes before its events, and rows that already exist count as uploaded, so retries never duplicate.
  - **Local copy:** it also keeps a full copy per session (`preptalk_test_local_sessions`) for the backup download.
- [`tasks.js`](tasks.js) holds the task wording, expected screens and success checks.
- [`metrics.js`](metrics.js) and [`csv.js`](csv.js) are pure, unit-tested calculations shared by the dashboard and the exports.
- [`../app/main.js`](../app/main.js) is the app. It reports moments through [`hooks.js`](hooks.js), which does nothing until testing mode is switched on.
- [`../admin/`](../admin/) is the dashboard. `npm run dev` then `/admin/tests/?demo` shows it with made-up sessions, without a database. That sample data is never included in a build.

Known limits, acceptable for a class prototype:

- **Junk rows:** anyone with the public key could insert junk test rows. The database checks limit their size and format, and admins can delete them.
- **Session-level data only:** the app's own state (practice history, XP) isn't saved between visits, so a reload during a test returns the app to Home. The test session itself resumes.
