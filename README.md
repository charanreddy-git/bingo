# Bug Bingo

Self-hostable 5×5 competitive debugging contest platform. Bun, PostgreSQL, Judge0, vanilla HTML/JS.

## Setup

1. Install Bun and provision a PostgreSQL database and Judge0 CE instance.
2. Run `bun install`, then `cp .env.example .env`. Set DATABASE_URL, ADMIN_SECRET_KEY (strong random secret), JUDGE0_HOST and any provider credentials. Never commit .env.
3. Run `bun start`. Schema initializes automatically. Open http://localhost:3001/admin and sign in.
4. In Question Bank, create or edit questions. Drafts are inactive. Provide title, statement, samples, hidden input and expected output (paste or upload text), and buggy Python/C/C++/Java templates. Activate when complete.
5. Assign 25 distinct active questions in Grid Layout and save. Configure a start time and duration. Test the judge before the real contest.

Questions and hidden tests live in PostgreSQL. No seed file is required to start or author questions. Keep real contest test data private. The legacy repository question files were publicly exposed; do not reuse them as secret test cases. Back up the database before upgrading.

Team IDs are bearer credentials stored in the original browser. Duplicate team names no longer return existing IDs. Contact the organizer if browser storage is lost. Use HTTPS in production. One server instance is recommended; rate limiting and caches are process-local.

## Legacy import

Optional: existing installations can import a PRIVATE copy of their legacy questions.json and tests directory via `bun run scripts/sync_db.js /absolute/path/to/private-question-bank`. This is an administrative migration, not a startup requirement. It upserts matching IDs; back up first.

## Tests

`bun run test` runs Jest unit tests. Verify real PostgreSQL and Judge0 connectivity and end-to-end contest behavior before deployment.

GitHub Actions runs the unit tests and a question-lifecycle smoke test against an isolated PostgreSQL service. The real Judge0 integration still requires a configured Judge0 instance.
