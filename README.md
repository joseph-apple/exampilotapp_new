# ExamPilot — Standalone

A self-contained React + Express revision planner for UK GCSE/A-Level students. Student study data stays in browser localStorage; Auth0 handles account authentication.

## Quick Start

```bash
npm install
npm run dev
```

The app opens at **http://localhost:5173**. Vite is pinned to port 5173 (`--strictPort`) to match the Auth0 callback, logout, and web-origin configuration. The API server runs on **http://localhost:3001**.

## Auth0

The app uses the official `@auth0/auth0-react` SDK. `Auth0Provider` is configured in `src/main.tsx` for tenant `dev-5sj5rrxvuw0exi2u.us.auth0.com` and the SPA client. The sign-in and signup screens redirect to Auth0 Universal Login; password reset is handled there as well.

The app's profile fields (name, year group, and subjects) are stored locally in the browser, per Auth0 account. This is not a cloud profile database: settings do not sync across browsers/devices and clearing local browser storage removes this local profile. Auth0 provides identity and authentication; syncing profile/study records between devices would require a backend or database.

In Auth0, allow `http://localhost:5173/` for the callback and logout URLs and `http://localhost:5173/` as a web origin. For Codespaces or deployment, add the exact externally accessible origin to all three allowlists and configure the app's Auth0 redirect URI for that origin; a Codespaces forwarded URL differs from localhost.

## Production Build

```bash
npm run build
```

## Project Structure

```
├── server.ts          # Express API
└── src/
    ├── main.tsx       # Auth0Provider
    ├── App.tsx
    ├── hooks/          # Auth0-backed auth and browser profile
    ├── components/
    └── pages/
```
