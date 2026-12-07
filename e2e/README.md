# Browser checks

Scripted checks that drive the real app in headless Chromium with [Playwright](https://playwright.dev) and assert on what's on screen. They complement the unit tests in `tests/`, which cover the study code.

## Run them

One-time setup (downloads a Chromium build for Playwright):

```bash
npx playwright install chromium
```

Then:

```bash
npm run e2e
```

The runner starts a dev server on port 5199, runs every suite, and prints a line per suite plus a total. A suite counts as failed if any check fails or if it crashes. Screenshots go to `e2e/screenshots/` (ignored by git). Run some suites only with, for example, `npm run e2e -- went-well avatar-voice`.

## The suites

| Suite | What it checks |
|---|---|
| `feedback-round` | Talk types and descriptions, Quick practice, the recorder (pinned record bar on small phones), results, feedback page, History search and filters, Progress charts, the avatar editor |
| `recording-choice` | Audio only vs audio + video: the REC badge, and no video-only feedback for audio-only practices |
| `reward-cards` | Level-up and badge cards close one at a time |
| `group-and-qa` | Group practice (speaker tracking, timeline, per-presenter scores and feedback) and Q&A practice; History and Progress compare modes |
| `went-well` | "Went well" high points on results and the feedback page, with replay |
| `avatar-voice` | The avatar on History, Progress and Achievements; voice rules on every practice (at most one "!", about 12 words, no quoted metric names, no repeats within 5) |
| `daily-challenges` | Every weekday's challenge sets up its practice and pays +30 XP; XP-unlocked avatar looks and the "Try it on" card |
| `avatar-loading` | Loading circles while the 3D avatar renders, all replaced afterwards, and the flat-face fallback if the 3D code fails to load |

The 3D checks run on Chromium's software renderer (SwiftShader), so they work without a GPU but are slow: a full run takes several minutes.
