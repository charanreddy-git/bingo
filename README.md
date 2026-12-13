# Bug Bingo

Self-hostable 5×5 competitive debugging contest platform. Bun, PostgreSQL, Judge0, vanilla HTML/JS.

## Setup

1. Install Bun and provision a PostgreSQL database and Judge0 CE instance.
2. Run `bun install`, then `cp .env.example .env`. Set DATABASE_URL, ADMIN_SECRET_KEY (strong random secret), JUDGE0_HOST and any provider credentials. Never commit .env.
3. Run `bun start`. Schema initializes automatically. Open http://localhost:3001/admin and sign in.
4. In Question Bank, create or edit questions. Drafts are inactive. Provide title, statement, samples, hidden input and expected output (paste or upload text), and buggy Python/C/C++/Java templates. Activate when complete.
5. Assign 25 distinct active questions in Grid Layout and save. Configure a start time and duration. Test the judge before the real contest.

Questions and hidden tests live in PostgreSQL. No seed file is required to start or author questions. Keep real contest test data private. The legacy repository question files were publicly exposed; do not reuse them as secret test cases. Back up the database before upgrading.

Team IDs are bearer credentials stored in the original browser. Duplicate team names no longer return existing IDs. Contact the organizer if browser storage is lost. Use HTTPS in production. Run one server instance: active submission locks and settings caches are process-local. Submission cooldowns persist in PostgreSQL.

## Legacy import

Optional: existing installations can import a PRIVATE copy of their legacy questions.json and tests directory via `bun run scripts/sync_db.js /absolute/path/to/private-question-bank`. This is an administrative migration, not a startup requirement. It upserts matching IDs; back up first.

## Tests

`bun run test` runs Jest unit tests. Verify real PostgreSQL and Judge0 connectivity and end-to-end contest behavior before deployment.

GitHub Actions runs the unit tests and a question-lifecycle smoke test against an isolated PostgreSQL service. The real Judge0 integration still requires a configured Judge0 instance.

### Contest reuse and recovery
New teams receive a private random recovery code. Save it outside the browser; it can restore the team on another device. Existing teams can generate a code from the registered waiting screen. API authentication now uses Bearer headers; reload old browser tabs after deploying. Set MAX_TEAMS (default 1000) and REGISTRATION_CLOSED=true to control registrations. After a contest ends, use Teams → Archive & reset to archive standings and clear scores while retaining accounts and questions. Download archives and recent submission metadata in the Teams tab. Code drafts are stored locally by team, contest start, language and question; they do not sync across devices.

New questions and changes to judging data require accepted reference solutions in all four languages. Validation is tied to a hash of hidden tests and starter code; reference code is not stored. Existing active legacy questions remain compatible until their judging data changes. Reference validation checks solvability against the supplied tests, not completeness of the tests or whether buggy starter code fails.

Invalid admin-key attempts are throttled by observed client IP (in-memory, best-effort). Configure HTTPS and edge-level rate limits for public deployment. The registration cap is serialized in PostgreSQL.
