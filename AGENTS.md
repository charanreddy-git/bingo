# Bug Bingo — Agent Guide

## Runtime

- **Bun** runtime (not Node). Uses `Bun.serve`, native `fetch`, no Express.
- `server.js` — entry point. Schema auto-initializes on boot via `initDB()`.

## Commands

| Command | What |
|---|---|
| `bun install` | Install deps |
| `bun run dev` | Dev server with `--watch` hot reload on `:3001` |
| `bun start` | Start production server |
| `bun run test` | `bun test` (no real DB/Judge needed — all mocks) |
| `bun run scripts/sync_db.js /path/to/private-question-bank` | Optional legacy import |

No linter, formatter, or typecheck configured.

## Database

- PostgreSQL (Neon). `DATABASE_URL` in `.env`.
- Schema (`src/db.js:26-156`) auto-creates tables on boot. Idempotent.
- Test dependencies: none — tests use fake DB/Judge objects injected through constructors.

## Questions

PostgreSQL is the source of truth. Create/edit questions through `/admin`; optional private import is not required at startup. Never commit hidden tests.

## Judge0 Language IDs (from `public/data/languages.js`)

- Python: 92
- C: 103
- C++: 105
- Java: 91

## Scoring

- 50 pts per solved cell
- +100 per Bingo line (row/col/diagonal) completed
- +1000 if total lines ≥ 5 (coverall bonus)

## Project Structure

- `server.js` — entrypoint, static file server, API routing
- `src/api.js` — public API routes (register, submit, leaderboard, questions…)
- `src/questions.js` — validation and transactional question writes
- `src/admin.js` — admin API routes (require `x-admin-key` header)
- `src/db.js` — PostgreSQL pool + schema
- `src/settings.js` — ContestSettings class (DB-backed key-value store)
- `src/submission.js` — SubmissionPipeline (rate-limit, judge, scoring, Bingo)
- `src/judge.js` — Judge0 batch API with polling + retry
- `src/game.js` — `calculateBingoStats(grid, solvedSet)`
- `public/` — vanilla HTML/CSS/ES modules frontend (no framework, no build)

## Auth

- Admin routes need `x-admin-key` header matching `ADMIN_SECRET_KEY` in `.env`.
- Questions are blocked before `contest_start_time` (both API and `/data/*.json`).

## Cache Patterns

- Leaderboard: 5s TTL, invalidated on every accepted submission
- Question manifest: warmed once at startup, never re-queried; `warmManifestCache()` invalidated by admin mutations
