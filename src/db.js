const { Pool } = require("pg");
const fs = require("fs");
const path = require("path");

// Robustly load .env if present (ensures DATABASE_URL is set even when running via node)
function loadEnvFile(filename) {
  const envPath = path.resolve(process.cwd(), filename);
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf-8").split("\n");
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx < 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = val;
  }
}
loadEnvFile(".env");

let dbUrl = process.env.DATABASE_URL;

if (!dbUrl) {
  console.warn("WARNING: DATABASE_URL is not set in environment variables!");
  dbUrl = "postgres://postgres:postgres@localhost:5432/postgres"; // fallback for dev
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
    `);

    // 3. Drop old heavy columns if they still exist (safe no-op if already gone)
    await pool.query(`
      ALTER TABLE teams DROP COLUMN IF EXISTS bingo_lines;
      ALTER TABLE teams DROP COLUMN IF EXISTS diagonals;
      ALTER TABLE teams DROP COLUMN IF EXISTS solved_bugs;
    `);

    // 4. Drop unused tables
    await pool.query(`
      DROP TABLE IF EXISTS team_solved_problems;
      DROP TABLE IF EXISTS submission_queue;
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
      -- Drop the old monolithic description column if it exists
      ALTER TABLE questions DROP COLUMN IF EXISTS description;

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
      -- These override contest.env without requiring a server restart.
      CREATE TABLE IF NOT EXISTS contest_settings (
          key        VARCHAR(60) PRIMARY KEY,
          value      TEXT        NOT NULL,
          label      TEXT,                    -- Human-readable label for the admin UI
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    // Seed default settings (only insert if not already present)
    const defaults = [
      { key: "contest_start_time",   value: process.env.CONTEST_START_TIME  || "", label: "Contest Start Time (DD-MM-YYYYTHH:MM:SS)" },
      { key: "contest_timezone",     value: process.env.CONTEST_TIMEZONE    || "+05:30", label: "Timezone offset (e.g. +05:30)" },
      { key: "contest_duration",     value: process.env.CONTEST_DURATION    || "90",     label: "Duration (minutes)" },
      { key: "submission_rate_limit",value: process.env.SUBMISSION_RATE_LIMIT|| "30",    label: "Rate limit (seconds between submissions)" },
      { key: "bingo_grid", value: "8,0,7,1,9,10,12,11,2,3,13,14,4,16,17,5,18,19,21,22,20,6,23,24,15", label: "Bingo Grid Layout (25 comma-separated problem IDs)" },
    ];
    for (const d of defaults) {
      await pool.query(
        `INSERT INTO contest_settings (key, value, label)
         VALUES ($1, $2, $3)
         ON CONFLICT (key) DO NOTHING`,
        [d.key, d.value, d.label]
      );
    }

    console.log("[DB] Schema ready.");
  } catch (err) {
    console.error("Database initialization error:", err);
  }
};

module.exports = { pool, initDB };
