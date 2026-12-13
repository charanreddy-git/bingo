const { Pool } = require("pg");
const { loadDotEnv } = require("./env");

// Load .env if present (ensures DATABASE_URL is set even when running via node)
loadDotEnv();

let dbUrl = process.env.DATABASE_URL;

if (!dbUrl) {
  console.warn("WARNING: DATABASE_URL is not set in environment variables!");
  throw new Error("Set DATABASE_URL before starting");
}

// Fix for the pg-connection-string v3.0.0 warning about sslmode=require
if (dbUrl.includes("sslmode=require")) {
  dbUrl = dbUrl.replace("sslmode=require", "sslmode=verify-full");
}

const pool = new Pool({
  connectionString: dbUrl,
  max: 5,                         // Neon free tier: stay well under connection limit
  idleTimeoutMillis: 10000,
  connectionTimeoutMillis: 10000, // Allow for Neon cold starts
});

const initDB = async () => {
  try {
    // 1. Ensure base table exists (new installs)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS teams (
          id SERIAL PRIMARY KEY,
          team_id UUID UNIQUE NOT NULL,
          team_name VARCHAR(100) NOT NULL,
          language VARCHAR(20) NOT NULL,
          score INTEGER DEFAULT 0,
          solved INTEGER DEFAULT 0,
          solved_ids TEXT DEFAULT '',
          last_submission TIMESTAMP,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 2. Migrate existing installs: add solved_ids if missing
    await pool.query(`
      ALTER TABLE teams ADD COLUMN IF NOT EXISTS solved_ids TEXT DEFAULT '';
      ALTER TABLE teams ADD COLUMN IF NOT EXISTS recovery_hash TEXT;
      ALTER TABLE teams ADD COLUMN IF NOT EXISTS last_attempt_at TIMESTAMPTZ;
      CREATE UNIQUE INDEX IF NOT EXISTS teams_recovery_hash_idx ON teams(recovery_hash) WHERE recovery_hash IS NOT NULL;
      CREATE TABLE IF NOT EXISTS submission_history (
        id BIGSERIAL PRIMARY KEY, contest_start_ms BIGINT NOT NULL,
        team_internal_id INTEGER NOT NULL REFERENCES teams(id),
        question_id INTEGER NOT NULL, verdict TEXT NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS submission_history_contest_idx ON submission_history(contest_start_ms,created_at DESC);
      CREATE TABLE IF NOT EXISTS contest_archives (
        id BIGSERIAL PRIMARY KEY, archived_at TIMESTAMPTZ DEFAULT NOW(),
        contest_start_ms BIGINT NOT NULL, settings JSONB NOT NULL, standings JSONB NOT NULL
      );
    `);

    // 5. Indexes
    await pool.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS teams_lower_name_unique_idx
          ON teams (LOWER(team_name));

      CREATE INDEX IF NOT EXISTS teams_leaderboard_idx
          ON teams (score DESC, solved DESC, last_submission ASC);

      CREATE TABLE IF NOT EXISTS questions (
          id               INTEGER PRIMARY KEY,   -- 0-based, matches Bingo grid cell
          title            VARCHAR(200) NOT NULL,
          difficulty       VARCHAR(20)  DEFAULT 'Medium',
          is_active        BOOLEAN      DEFAULT TRUE,

          -- Problem statement (competitive programming style)
          problem_statement TEXT NOT NULL,
          input_format      TEXT,
          output_format     TEXT,
          constraints       TEXT,
          sample_input      TEXT,
          sample_output     TEXT,
          explanation       TEXT,                 -- Optional explanation of sample
          note              TEXT,                 -- Optional edge-case notes

          -- Judging: full test data stored here (loaded from qns/tests/ via sync_db.js)
          test_input        TEXT NOT NULL,
          expected_output   TEXT NOT NULL,

          created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Add any new columns to existing installs (safe no-op if already present)
      ALTER TABLE questions ADD COLUMN IF NOT EXISTS problem_statement TEXT;
      ALTER TABLE questions ADD COLUMN IF NOT EXISTS input_format       TEXT;
      ALTER TABLE questions ADD COLUMN IF NOT EXISTS output_format      TEXT;
      ALTER TABLE questions ADD COLUMN IF NOT EXISTS constraints        TEXT;
      ALTER TABLE questions ADD COLUMN IF NOT EXISTS sample_input       TEXT;
      ALTER TABLE questions ADD COLUMN IF NOT EXISTS sample_output      TEXT;
      ALTER TABLE questions ADD COLUMN IF NOT EXISTS explanation        TEXT;
      ALTER TABLE questions ADD COLUMN IF NOT EXISTS note               TEXT;
      ALTER TABLE questions ADD COLUMN IF NOT EXISTS validation_hash TEXT;


      CREATE TABLE IF NOT EXISTS question_templates (
          id          SERIAL  PRIMARY KEY,
          question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
          language    VARCHAR(20) NOT NULL,       -- 'c', 'cpp', 'java', 'python'
          buggy_code  TEXT NOT NULL,              -- Starter code shown to contestants
          UNIQUE(question_id, language)
      );

      CREATE INDEX IF NOT EXISTS idx_question_templates_lookup
          ON question_templates(question_id, language);

      -- Contest settings: key-value store for live admin configuration
      -- Configured via the admin dashboard.
      CREATE TABLE IF NOT EXISTS contest_settings (
          key        VARCHAR(60) PRIMARY KEY,
          value      TEXT        NOT NULL,
          label      TEXT,                    -- Human-readable label for the admin UI
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    // Seed default settings (only insert if not already present)
    const defaults = [
      { key: "contest_start_time",   value: "",       label: "Contest Start Time (DD-MM-YYYYTHH:MM:SS)" },
      { key: "contest_timezone",     value: "+05:30", label: "Timezone offset (e.g. +05:30)" },
      { key: "contest_duration",     value: "90",     label: "Duration (minutes)" },
      { key: "submission_rate_limit",value: "30",    label: "Rate limit (seconds between submissions)" },
      { key: "bingo_grid", value: Array(25).fill(-1).join(","), label: "Bingo Grid Layout (25 comma-separated problem IDs)" },
    ];
    for (const d of defaults) {
      await pool.query(
        `INSERT INTO contest_settings (key, value, label)
         VALUES ($1, $2, $3)
         ON CONFLICT (key) DO NOTHING`,
        [d.key, d.value, d.label]
      );
    }

    // Fixup: reset any settings whose value is set to the key name itself
    // (caused by a prior SQL bug: "ON CONFLICT ... SET value = $1" instead of $2)
    for (const [key, fallback] of Object.entries({ contest_start_time: "", contest_timezone: "+05:30", contest_duration: "90", submission_rate_limit: "30" })) {
      await pool.query(
        `UPDATE contest_settings SET value = $2
         WHERE key = $1 AND (value = '' OR value = key)`,
        [key, fallback]
      );
    }

    console.log("[DB] Schema ready.");
  } catch (err) {
    console.error("Database initialization failed:",err.message); throw err;
  }
};

module.exports = { pool, initDB };
