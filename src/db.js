const { Pool } = require("pg");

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
    `);

    console.log("[DB] Schema ready.");
  } catch (err) {
    console.error("Database initialization error:", err);
  }
};

module.exports = { pool, initDB };
