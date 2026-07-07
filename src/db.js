const { Pool } = require("pg");

let dbUrl = process.env.DATABASE_URL;

if (!dbUrl) {
  console.warn("WARNING: DATABASE_URL is not set in environment variables!");
  dbUrl = "postgres://postgres:postgres@localhost:5432/postgres"; // fallback to localhost for development
}

// Fix for the pg-connection-string v3.0.0 warning about sslmode=require
if (dbUrl.includes("sslmode=require")) {
  dbUrl = dbUrl.replace("sslmode=require", "sslmode=verify-full");
}

const pool = new Pool({
  connectionString: dbUrl,
  max: 5,                       // Neon free tier supports ~10 pooled connections; keep well under limit
  idleTimeoutMillis: 10000,     // Release idle connections after 10s (was 30s)
  connectionTimeoutMillis: 10000, // Increased to 10s to allow for Neon cold starts
});

const initDB = async () => {
  try {
    await pool.query(
      `
CREATE TABLE IF NOT EXISTS teams (
    id SERIAL PRIMARY KEY,
    team_id UUID UNIQUE NOT NULL,
    team_name VARCHAR(100) NOT NULL,
    language VARCHAR(20) NOT NULL,
    score INTEGER DEFAULT 0,
    solved INTEGER DEFAULT 0,
    bingo_lines INTEGER DEFAULT 0,
    diagonals INTEGER DEFAULT 0,
    solved_bugs JSONB DEFAULT '[]'::jsonb,
    last_submission TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
ALTER TABLE teams ADD COLUMN IF NOT EXISTS solved_bugs JSONB DEFAULT '[]'::jsonb;
ALTER TABLE teams ADD COLUMN IF NOT EXISTS diagonals INTEGER DEFAULT 0;

CREATE TABLE IF NOT EXISTS team_solved_problems (
    id SERIAL PRIMARY KEY,
    team_id UUID NOT NULL REFERENCES teams(team_id) ON DELETE CASCADE,
    problem_id INTEGER NOT NULL,
    solved_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(team_id, problem_id)
);

CREATE TABLE IF NOT EXISTS submission_queue (
    id SERIAL PRIMARY KEY,
    team_id UUID NOT NULL REFERENCES teams(team_id) ON DELETE CASCADE,
    problem_id INTEGER NOT NULL,
    language_id INTEGER NOT NULL,
    source_code TEXT NOT NULL,
    status VARCHAR(20) DEFAULT 'queued',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Enforce case-insensitive uniqueness on team names at the DB level.
-- This prevents race conditions where two concurrent registrations with the
-- same name both pass the application-level SELECT check before INSERT.
CREATE UNIQUE INDEX IF NOT EXISTS teams_lower_name_unique_idx
    ON teams (LOWER(team_name));

-- Index on FK column for efficient lookups in team_solved_problems
CREATE INDEX IF NOT EXISTS team_solved_problems_team_id_idx
    ON team_solved_problems (team_id);

-- Index for efficient leaderboard queries
CREATE INDEX IF NOT EXISTS teams_leaderboard_idx 
    ON teams (score DESC, solved DESC, last_submission ASC);
`
    );
  } catch (err) {
    console.error("Database initialization error:", err);
  }
};

module.exports = { pool, initDB };
