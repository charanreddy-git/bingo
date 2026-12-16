# Bug Bingo

Self-hostable 5×5 competitive debugging contest platform built with Bun, PostgreSQL, Judge0, and vanilla HTML/JS.

## Setup

1. Install **Bun** and provision a **PostgreSQL** database and a **Judge0 CE** instance.
2. Install dependencies and configure environment variables:
   ```sh
   bun install
   cp .env.example .env
   ```
   Set `DATABASE_URL`, `ADMIN_SECRET_KEY` (use a strong random secret), `JUDGE0_HOST`, and any Judge0 provider credentials in `.env`. Never commit `.env`.
3. Start the server (database tables are created automatically on boot):
   ```sh
   bun start
   ```
4. Open `http://localhost:3001/admin` and sign in with `ADMIN_SECRET_KEY`.
5. In **Question Bank**, create or edit questions (new questions start as inactive drafts), validate reference solutions, and activate them.
6. In **Grid Layout**, assign 25 distinct active questions and save.
7. Set the contest start time, timezone, duration, and submission cooldown, then test Judge0 connectivity before the contest begins.

## Questions & Validation

- **PostgreSQL is the source of truth.** No seed file is required to start the server or author questions.
- **Required fields:** Title, problem statement, sample input/output, hidden test input/expected output, and buggy starter code for all four languages (Python, C, C++, Java).
- **Reference validation:** New questions and edits to judging data require accepted reference solutions in all four languages before activation. Validation is tied to a hash of the hidden tests and starter code; reference code is not stored. Existing active legacy questions remain usable until their judging data changes.
- **Scope of validation:** Reference validation confirms solvability against the supplied tests, not test completeness or whether the buggy starter code fails.
- **Keep test data private:** Do not commit hidden tests or reuse publicly exposed legacy question files as secret test cases. Back up the database before upgrading.

## Contest Lifecycle & Recovery

- **Team credentials & recovery:** Teams receive a `team_id` (stored in browser `localStorage` and sent as a `Bearer` token) plus a private random recovery code to restore their session on another browser or device. Duplicate team names do not return existing IDs. Existing teams can generate a replacement recovery code from the registered waiting screen.
- **Local code drafts:** Editor drafts are saved in `localStorage` per team, contest start time, language, and question; they do not sync across devices.
- **Registration controls:** Set `MAX_TEAMS` (default `1000`, enforced in PostgreSQL) and `REGISTRATION_CLOSED=true` in `.env` as needed.
- **Resetting after a contest:** Use **Teams → Archive & reset** in `/admin` to snapshot final standings and clear team scores/solved state while keeping accounts and questions. Archives and recent submission metadata can be downloaded from the **Teams** tab.

## Deployment & Security Notes

- **Single server instance:** Run one server process. Active submission locks, admin mutation locks, and settings/manifest caches are process-local. Submission cooldowns (`last_attempt_at`) persist in PostgreSQL.
- **HTTPS & rate limiting:** Use HTTPS in production and configure edge-level rate limits. Invalid `x-admin-key` attempts are throttled per observed client IP in memory (best-effort).
- **Upgrading clients:** API authentication uses `Authorization: Bearer <team_id>` headers; reload open browser tabs after deploying updates.

## Legacy Import

Existing installations can optionally import a **private** copy of legacy `questions.json` and `tests/` data:

```sh
bun run scripts/sync_db.js /absolute/path/to/private-question-bank
```

This is a one-off administrative migration (not required at startup) that upserts matching question IDs—back up the database first.

## Tests

- `bun run test` runs the Jest unit test suite (uses mocked DB and Judge0 dependencies).
- GitHub Actions runs the unit tests and a question-lifecycle smoke test (`scripts/smoke_db.js`) against an isolated PostgreSQL service.
- Verify real PostgreSQL and Judge0 connectivity end-to-end before a live contest.
