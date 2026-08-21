# ExamPilot — Standalone

A self-contained React + Express revision planner for UK GCSE/A-Level students.  
All student data lives in **localStorage** — no database required.

## Quick Start

```bash
npm install
npm run dev
```

The app opens at **http://localhost:5173**.  
The API server runs on **http://localhost:3001** (proxied via Vite — no CORS setup needed).

## Email Verification (optional)

The registration and password-reset flows send a 6-digit OTP.  
Without SMTP config the server returns the code in the JSON response so you can still test locally.

To enable real emails, create a `.env` file:

```env
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=your@email.com
SMTP_PASS=yourpassword
SMTP_FROM=ExamPilot <no-reply@example.com>
```

## Production Build

```bash
npm run build   # builds frontend into dist/
npm start       # serves dist/ + API on PORT (default 3001)
```

## Project Structure

```
exampilot-standalone/
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
├── server.ts          # Express API (OTP email, static serving)
├── public/
│   └── assets/        # logo.png, exampilot-logo.png, favicon.png
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── index.css
    ├── lib/           # utils, constants, api hooks
    ├── hooks/         # auth, exam data, achievements, timers…
    ├── context/       # timer context
    ├── components/
    │   ├── ui/        # shadcn/ui components
    │   └── layout/    # sidebar layout
    └── pages/         # all routes
```

## Features

- **Dashboard** — study time, upcoming exams, subject progress bars
- **Calendar** — month/week/day/agenda views, recurring events, .ics export
- **Notes & Uploads** — per-subject folders, text notes, image/PDF uploads
- **Past Papers** — log papers, track scores and grades, progression chart
- **Timers** — Pomodoro (with auto-advance), countdown, stopwatch with laps
- **Achievements** — 18 achievements, unlockable dark mode, sidebar themes, badges
- **Export / PDF** — printable progress report with charts
- **Settings** — avatar, display name, password change
