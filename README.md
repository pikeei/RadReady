# RadReady

Free practice for the ARRT radiography board exam. 400 original multiple-choice questions,
practice by area and topic, and timed mock exams in the real exam's proportions. Runs in any
modern browser, phones included, with nothing to install and no account.

**Open it: https://pikeei.github.io/RadReady/**

RadReady is an independent study aid. It is not affiliated with or endorsed by ARRT, and it does
not guarantee a passing score.

## What it does

- **Readiness.** Your score in each of the four content areas (Patient Care, Safety, Image
  Production, Procedures) over all your attempts, shown as a step wedge, next to how many scored
  questions each area has on the real exam. The weakest area is marked *Practise next*.
- **Practice.** 20 questions from one area, one topic within it, or everything, with an
  explanation after each answer. Keys: A–D or 1–4 to choose, Enter to check.
- **Mock exam.** 50, 100 or 200 questions in the board's proportions, timed at its pace (230
  questions in 3 hours 30 minutes). Answers can be changed and questions flagged; nothing is
  marked until the end.
- **Results.** Your score overall and by area, and every question with its answer and explanation.
  *Retake these questions* replays the same exam.
- **Report a problem.** Every question has a link that opens an email to the maintainer with the
  question's id and text filled in.

The area question counts follow ARRT's Radiography Examination Content Specifications: 33 / 50 /
51 / 66 for exams through February 28, 2027, and 31 / 46 / 51 / 72 from March 1, 2027. The app
picks the outline in force on today's date.

## Your progress

Scores and attempts are saved in your browser's private storage for the site, on that browser and
device only. Nothing is sent anywhere.

- Clearing the browser's **cache** keeps them; clearing **cookies and site data** erases them.
- Another browser or device starts fresh.
- In some private windows the browser won't allow storage; RadReady says so and still works until
  the tab is closed.
- Works in current Chrome, Edge, Firefox and Safari, including iPhone, iPad (iOS 16.4 or later)
  and Android.

## The question bank

The 400 questions are in `src/content/bank/*.json`, one JSON entry per question:

```json
{
  "id": "safety-018",
  "area": "safety",
  "topic": "Dose limits and pregnancy",
  "stem": "Under NCRP recommendations, the annual effective dose limit for an occupationally exposed radiographer is",
  "options": ["1 mSv", "5 mSv", "50 mSv", "500 mSv"],
  "answer": 2,
  "explanation": "The annual occupational effective dose limit is 50 mSv (5 rem)..."
}
```

| Area | Questions | Topics |
|---|---|---|
| Patient Care | 70 | 6 |
| Safety | 95 | 9 |
| Image Production | 100 | 7 |
| Procedures | 135 | 10 |

**How they were made.** Every question, choice and explanation is written from scratch; none is
copied or reworded from a book. The facts they test come from a private set of six radiography
review texts, which are never published or committed. Each question is checked against those
texts with `npm run check-bank`: the script looks for a passage containing the correct answer and
the question's key words, and writes a review file with the closest passage to `samples/bank-review/`
(git-ignored, since it quotes the texts). Questions the texts don't support are replaced. About 70%
match automatically; the rest were checked by hand.

**Not yet reviewed by a credentialed radiographer.** Reports through the in-app link are the way
to flag errors.

**Editing.** Change or add entries, then run `npm run check-bank` (needs the reference PDFs in
`samples/`) and `npm test`. The bank test checks every entry has a unique id, a known area, a
topic, four distinct options and a valid answer. Options that form a number scale ("1 mSv, 5 mSv,
50 mSv") keep their written order; all others are shuffled on every attempt.

## How it works

There is no server. The site is static files on GitHub Pages:

- **Screens:** React, TypeScript and Tailwind CSS, with IBM Plex and Newsreader fonts bundled in.
- **Logic:** choosing questions, assembling mock exams, grading and readiness run in a Web Worker
  in the browser.
- **Questions:** the JSON bank, bundled into the site's JavaScript when it is built.
- **Progress:** SQLite compiled to WebAssembly, saved in the browser's Origin Private File System.
  It stores the exams taken and each answer given, never the questions themselves.

The same screens and logic also build into a Windows desktop app with Electron, kept for
development and testing; there the backend runs in Electron's main process and the database is
`%APPDATA%\Ahral\ahral.db`.

Stack: React · TypeScript · Tailwind CSS · SQLite (WebAssembly) · Vite · Electron · Vitest ·
Playwright · Biome. Everything is free; there are no paid services and no AI at run time.

## Project layout

```
src/
  content/bank/  The question bank (JSON)
  app/           The backend: exam service (assembly, grading, readiness), database, bank loader
  web/           The website: browser worker (SQLite WebAssembly) and window.api for the page
  renderer/      React screens: Study, practice, mock exam, results
  shared/        Types shared by backend and screens (the API contract)
  core/          Pure TypeScript: exam assembly, grading, scoring, content areas;
                 plus the PDF reader used by check-bank and the older PDF-to-exam pipeline
  main/, preload/  The Electron desktop app
tests/
  web/           Playwright tests of the website in a real browser, desktop and phone size
  e2e/           Playwright tests that launch the real desktop app
  integration/   Golden-file test of the PDF pipeline
scripts/         check-bank and other maintainer tools
```

## Scripts

| Command | What it does |
|---|---|
| `npm run web:dev` | Run the website locally with hot reload (http://localhost:5173) |
| `npm run web:build` | Build the website into `dist-web/` |
| `npm run web:preview` | Serve the built website locally (http://localhost:4173) |
| `npm run check-bank [-- file.json]` | Fact-check the bank against the PDFs in `samples/`; writes `samples/bank-review/*.md` |
| `npm test` | Unit and integration tests (Vitest) |
| `npm run test:web` | Build the website and test it in a browser, desktop and phone size |
| `npm run test:e2e` | Build and test the desktop app |
| `npm run lint` / `npm run lint:fix` | Lint and format check (Biome) / apply fixes |
| `npm run typecheck` | Type-check the Node and browser code |
| `npm run dev` | Run the desktop app with hot reload |
| `npm run dist` | Build the Windows installer |

`samples/` and `data/` are git-ignored: the reference PDFs and review files stay on your machine.

**After adding or updating a dependency, run `npm run lockfile`.** CI installs with npm 12, which
rejects a lockfile written by npm 11.

## Publishing

Every push to `main` runs CI (lint, type check, unit tests with coverage, Playwright tests). The
Website workflow (`.github/workflows/website.yml`) builds the site, tests it in a browser, and
publishes it to GitHub Pages only if everything passes. The site uses relative paths, so it works
at whatever address the repository is published under.

## Requirements

Node.js 24+. Development is on Windows; the website runs anywhere.
