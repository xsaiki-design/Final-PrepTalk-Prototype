# PrepTalk

A click-through prototype of PrepTalk, a presentation practice app for beginners: choose the kind of talk, rehearse it out loud, read timestamped feedback, and track progress with XP, levels and badges. Everything in the app is sample data. Nothing is recorded or analysed.

It also includes a hidden **usability testing mode** and an **admin dashboard** for the team's study. See [src/testing/README.md](src/testing/README.md).

## Run it locally

You need Node.js 20 or newer.

```bash
npm install
```

```bash
npm run dev
```

- App: http://localhost:5173/
- Testing mode: http://localhost:5173/?test=1
- Admin dashboard: http://localhost:5173/admin/tests/ (add `?demo` to see it with made-up sessions, no database needed)

Other commands:

```bash
npm test
```

```bash
npm run build
```

`npm test` runs the unit tests for the metrics, CSV export, logger and offline outbox. `npm run build` writes the production site to `dist/`.

## Deploy on Vercel

1. In Vercel, choose **Add New → Project** and import `xsaiki-design/PrepTalk`. It detects Vite; the settings in `vercel.json` cover the rest.
2. Under **Settings → Environment Variables**, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (see [src/testing/README.md](src/testing/README.md#1-set-up-supabase-once-by-one-teammate)), then redeploy.
3. Share `https://<your-app>/admin/tests/` with the team. The dashboard isn't linked from the app, and only allowlisted accounts can see data.

Never add the Supabase `service_role` key anywhere in this project.

## Project layout

| Path | What it is |
|---|---|
| `index.html`, `src/app/` | The PrepTalk app |
| `src/testing/` | Testing mode, storage, metrics and CSV export, with its own README |
| `admin/tests/index.html`, `src/admin/` | The admin dashboard |
| `supabase/migrations/` | Database tables and security rules |
| `scripts/verify-rls.mjs` | Checks the security rules against a real project |
| `tests/` | Unit tests |
