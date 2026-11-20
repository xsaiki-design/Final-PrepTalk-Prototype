# PrepTalk

A click-through prototype of PrepTalk, a presentation practice app for beginners: choose the kind of talk, rehearse it out loud, read timestamped feedback, and track progress with XP, levels and badges. Everything in the app is sample data. Nothing is recorded or analysed.

It also has a **usability testing mode**: press **Enter testing mode** on the main page to start a named test run. When the participant finishes, a PDF of the results downloads, and every run stays listed with its completion time so its PDF can be downloaded again. See [src/testing/README.md](src/testing/README.md).

## Run it locally

You need Node.js 20 or newer.

```bash
npm install
```

```bash
npm run dev
```

The app opens at http://localhost:5173/.

Other commands:

```bash
npm test
```

```bash
npm run build
```

`npm test` runs the unit tests. `npm run build` writes the production site to `dist/`.

## Deploy on Vercel

In Vercel, choose **Add New → Project** and import `xsaiki-design/PrepTalk`. It detects Vite, and `vercel.json` covers the rest. No settings or keys are needed.

## Project layout

| Path | What it is |
|---|---|
| `index.html`, `src/app/` | The PrepTalk app |
| `src/testing/` | Testing mode and the PDF report, with its own README |
| `tests/` | Unit tests |
