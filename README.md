# ExamPilot — Standalone

A self-contained React + Express revision planner for UK GCSE/A-Level students.  
All student data lives in **localStorage** — no database required.

## Quick Start

```bash
npm install
npm run dev
```

The app opens at **http://localhost:5173**. The Vite dev server is fixed to port 5173 to match the Auth0 callback, logout, and web-origin URLs. The API server runs on **http://localhost:3001** (proxied via Vite — no CORS setup needed).

## Auth0 React SDK

The official `@auth0/auth0-react` SDK is installed and `Auth0Provider` wraps the React app in `src/main.tsx`. It is configured for the Auth0 tenant and SPA client. The callback URL is set from the browser's current origin, so use the configured `http://localhost:5173/` origin.

Run `npm install` after pulling these changes, then start with `npm run dev`. The Vite command uses `--port 5173 --strictPort`; it will fail rather than silently switching to a port that is not allowlisted in Auth0.

To use Auth0 in a component, import `useAuth0` from `@auth0/auth0-react` and call its `loginWithRedirect`, `logout`, `isAuthenticated`, `isLoading`, `error`, and `user` values. Signup can start with `loginWithRedirect({ authorizationParams: { screen_hint: 'signup' } })`; logout should use `logout({ logoutParams: { returnTo: window.location.origin } })`.

**Current app note:** ExamPilot's existing sign-in, signup, and profile state still use Supabase. Adding the Auth0 provider makes the SDK available but does not replace those flows or link Auth0 identities to existing Supabase profiles. Decide whether to migrate authentication before changing that behavior.

## Email Verification (optional)

The registration and password-reset flows send a 6-digit OTP. Without SMTP config the server returns the code in the JSON response so you can still test locally.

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
