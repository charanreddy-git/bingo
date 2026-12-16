# Bug Bingo

Self-hostable 5×5 competitive debugging contest platform (Bun, PostgreSQL, Judge0 CE, vanilla HTML/JS).

## Quick Start

1. Install **Bun**, **PostgreSQL**, and **Judge0 CE**.
2. Install dependencies and configure `.env`:
   ```sh
   bun install
   cp .env.example .env
   ```
3. Start the server (tables auto-create on boot):
   ```sh
   bun start
   ```
4. Open `/admin` with `ADMIN_SECRET_KEY`:
   - Add and validate 25+ active questions in **Question Bank** (requires buggy starter code + passing reference solutions in Python, C, C++, Java).
   - Assign 25 questions in **Grid Layout** and save.
   - Set start time, duration, and cooldown in **Contest Settings**, then check **Overview** readiness.

## Routes

- `/` — Contestant registration & 5×5 debugging workspace
- `/leaderboard` — Live standings
- `/admin` — Contest management dashboard

## Environment Variables

| Variable | Default | Purpose |
|---|---|---|
| `DATABASE_URL` | *required* | PostgreSQL connection string |
| `ADMIN_SECRET_KEY` | *required* | Secret key for `/admin` (`x-admin-key`) |
| `JUDGE0_HOST` | `http://localhost:2358` | Judge0 CE base URL |
| `PORT` | `3001` | HTTP server port |
| `MAX_TEAMS` | `1000` | Registration cap |
| `REGISTRATION_CLOSED` | `false` | Set `true` to close registration |
| `MAX_CONCURRENT_JUDGE` | `20` | Max concurrent Judge0 submissions |
| `TRUST_PROXY` | `false` | Set `true` behind a proxy for `X-Forwarded-For` |

Judge0 auth options: `JUDGE0_AUTH_TOKEN` or `RAPIDAPI_KEY` + `RAPIDAPI_HOST`. Never commit `.env`.

## Scoring

- **+50 pts** per solved bug
- **+100 pts** per completed row, column, or diagonal
- **+1000 pts** one-time bonus at 5+ completed lines

## Operations & Security

- **Single server process:** Active locks and caches are in-memory; run one instance behind HTTPS.
- **Sessions & drafts:** Teams authenticate via `Authorization: Bearer <team_id>` (`localStorage`) and receive a private recovery code for switching devices. Unsaved code drafts stay local to the browser.
- **Keep test data private:** Hidden tests live in PostgreSQL. Reference validation confirms solvability against your tests, not test completeness.
- **Resetting:** Use **Registered Teams → Archive & reset** after a contest ends to snapshot standings and reset scores while keeping teams and questions.

## Commands

| Command | Purpose |
|---|---|
| `bun start` | Start production server |
| `bun run dev` | Start dev server with `--watch` |
| `bun run test` | Run Jest unit tests (mocked DB/Judge0) |
| `bun run scripts/sync_db.js <dir>` | Optional legacy import from a private `questions.json` + `tests/` directory |
