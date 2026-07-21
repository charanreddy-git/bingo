const crypto = require("crypto");
const { pool } = require("./db");
const { calculateBingoStats } = require("./game");
const { JUDGE0_HOST } = require("./judge");
const { SubmissionPipeline, parseSolvedIds } = require("./submission");
const { ContestSettings } = require("./settings");
const { handleAdmin } = require("./admin");

// ── Contest Settings (live-reloadable from DB) ────────────────────────────────
const settings = new ContestSettings({ db: pool });
settings.load();
// Non-blocking — falls back to defaults if DB isn't up yet

const pipeline = new SubmissionPipeline({
  db: pool,
  judge: require("./judge"),
  settings,
  bingoGrid: () => settings.getBingoGrid(),
  onAccepted: invalidateLeaderboard,
});

// ── Leaderboard: 5s TTL cache, invalidated on every accepted submission ───────
let leaderboardCache    = null;
let leaderboardCacheTime = 0;
function invalidateLeaderboard() { leaderboardCache = null; }


// ── Question manifest: warm once at startup, never hits DB again ─────────────
let manifestCache = null;
async function warmManifestCache() {
  try {
    const res = await pool.query(
      "SELECT id, title, difficulty FROM questions WHERE is_active = TRUE ORDER BY id ASC"
    );
    manifestCache = res.rows;
    console.log(`[Cache] Question manifest warmed (${manifestCache.length} problems)`);
  } catch (err) {
    console.error("[Cache] Failed to warm manifest:", err.message);
  }
}
// Warm immediately on module load (server already has a DB pool by this point)
warmManifestCache();

async function handleApiRequest(req, server) {
  const url = new URL(req.url);

  // ── Admin routes (delegated) ──────────────────────────────────────────────
  if (url.pathname.startsWith("/api/admin/")) {
    return await handleAdmin(req, {
      pool, settings,
      invalidateLeaderboard, warmManifestCache,
    }) || new Response("Not found", { status: 404 });
  }

  // ── Health check ──────────────────────────────────────────────────────────
  if (url.pathname === "/api/judge/health") {
    try {
      await pool.query("SELECT 1");
      const resp = await fetch(`${JUDGE0_HOST}/about`, {
        signal: AbortSignal.timeout(3000),
      });
      return Response.json({ available: resp.ok, host: JUDGE0_HOST });
    } catch (err) {
      return Response.json({ available: false, error: err.message });
    }
  }

  // ── Contest metadata ──────────────────────────────────────────────────────
  if (url.pathname === "/api/contest_status") {
    return Response.json(settings.getAll());
  }

  // ── Register / login ──────────────────────────────────────────────────────
  if (url.pathname === "/api/register" && req.method === "POST") {
    const { team_name, language } = await req.json();
    if (!team_name || !language)
      return Response.json({ error: "Missing fields" }, { status: 400 });
    if (team_name.length > 50)
      return Response.json({ error: "Team name must be 50 characters or less" }, { status: 400 });

    const team_id = crypto.randomUUID();

    try {
      const existing = await pool.query(
        "SELECT team_id, solved_ids FROM teams WHERE LOWER(team_name) = LOWER($1)",
        [team_name]
      );
      if (existing.rows.length > 0) {
        const { team_id: existingId, solved_ids } = existing.rows[0];
        const solvedArr = parseSolvedIds(solved_ids);
        return Response.json({ status: "success", team_id: existingId, grid: settings.getBingoGrid() });
      }

      await pool.query(
        "INSERT INTO teams (team_id, team_name, language) VALUES ($1, $2, $3)",
        [team_id, team_name, language]
      );
      return Response.json({ status: "success", team_id, grid: settings.getBingoGrid() });
    } catch (err) {
      return Response.json({ status: "error", error: err.message }, { status: 500 });
    }
  }

  // ── Team status ───────────────────────────────────────────────────────────
  if (url.pathname === "/api/team_status" && req.method === "GET") {
    const team_id = url.searchParams.get("team_id");
    if (!team_id)
      return Response.json({ error: "Missing team_id" }, { status: 400 });

    try {
      const result = await pool.query(
        "SELECT score, solved, solved_ids, language, team_name FROM teams WHERE team_id = $1",
        [team_id]
      );
      if (result.rows.length === 0)
        return Response.json({ error: "Team not found" }, { status: 404 });

      const row = result.rows[0];
      const solvedArr = parseSolvedIds(row.solved_ids);

      return Response.json({
        score: row.score,
        solved: row.solved,
        language: row.language,
        team_name: row.team_name,
        solved_bugs: solvedArr,
        grid: settings.getBingoGrid(),
      });
    } catch (err) {
      return Response.json({ error: err.message }, { status: 500 });
    }
  }

  // ── Leaderboard (5s TTL, invalidated on each Accepted submission) ───────────
  if (url.pathname === "/api/leaderboard" && req.method === "GET") {
    try {
      if (leaderboardCache && Date.now() - leaderboardCacheTime < 5000)
        return Response.json(leaderboardCache);

      const result = await pool.query(`
        SELECT team_name, language, score, solved, solved_ids
        FROM teams
        ORDER BY score DESC, solved DESC, last_submission ASC
      `);
      const grid = settings.getBingoGrid();
      const formatted = result.rows.map((row, idx) => {
        const solvedIds = row.solved_ids ? row.solved_ids.split(",").map(Number).filter(n => !isNaN(n)) : [];
        const bingos = calculateBingoStats(grid, new Set(solvedIds));
        return { rank: idx + 1, team_name: row.team_name, language: row.language, score: row.score, solved: row.solved, bingos: bingos.lines + bingos.diagonals };
      });
      leaderboardCache = formatted;
      leaderboardCacheTime = Date.now();
      return Response.json(formatted);
    } catch (err) {
      return Response.json({ error: err.message }, { status: 500 });
    }
  }

  // ── Questions manifest — served from in-memory cache warmed at startup ──────
  if (url.pathname === "/api/questions/manifest" && req.method === "GET") {
    const isAdmin = process.env.ADMIN_SECRET_KEY && req.headers.get("x-admin-key") === process.env.ADMIN_SECRET_KEY;
    if (!isAdmin && settings.startTime > 0 && Date.now() < settings.startTime) {
      return new Response("Contest has not started yet.", { status: 403 });
    }
    if (manifestCache) return Response.json(manifestCache);
    // Fallback: cache not ready yet (rare race at startup)
    try {
      await warmManifestCache();
      return Response.json(manifestCache || []);
    } catch (err) {
      return Response.json({ error: err.message }, { status: 500 });
    }
  }

  if (url.pathname.startsWith("/api/questions/") && req.method === "GET") {
    const isAdmin = process.env.ADMIN_SECRET_KEY && req.headers.get("x-admin-key") === process.env.ADMIN_SECRET_KEY;
    if (!isAdmin && settings.startTime > 0 && Date.now() < settings.startTime) {
      return new Response("Contest has not started yet.", { status: 403 });
    }
    const parts = url.pathname.split("/");
    const idStr = parts[parts.length - 1];
    const id = parseInt(idStr, 10);
    const language = url.searchParams.get("language") || "python";

    if (!isNaN(id)) {
      try {
        const result = await pool.query(
          `SELECT
              q.id,
              q.title,
              q.difficulty,
              q.problem_statement,
              q.input_format,
              q.output_format,
              q.constraints,
              q.sample_input,
              q.sample_output,
              q.explanation,
              q.note,
              COALESCE(t.buggy_code, '// No template available') AS code
           FROM questions q
           LEFT JOIN question_templates t
             ON q.id = t.question_id AND t.language = $2
           WHERE q.id = $1 AND q.is_active = TRUE`,
          [id, language]
        );
        if (result.rows.length === 0) {
          return Response.json({ error: "Question not found" }, { status: 404 });
        }
        return Response.json(result.rows[0]);
      } catch (err) {
        return Response.json({ error: err.message }, { status: 500 });
      }
    }
  }

  // ── Submit ────────────────────────────────────────────────────────────────
  if (url.pathname === "/api/judge/submit" && req.method === "POST") {
    const body = await req.json();
    const { code, language_id, team_id } = body;
    const pid = parseInt(body.pid, 10);
    if (!code || !language_id || isNaN(pid) || !team_id) {
      return Response.json(
        { status: "error", stderr: "Missing required fields" },
        { status: 400 }
      );
    }

    const result = await pipeline.submit({ teamId: team_id, pid, code, languageId: language_id });

    const statusMap = {
      error: 400,
      compilation_error: 400,
      wrong_answer: 400,
      success: 200,
    };
    const httpStatus = statusMap[result.status] || 502;

    return Response.json(result, { status: httpStatus });
  }

  return null; // Not handled by API
}

module.exports = { handleApiRequest, settings, reloadSettings: () => settings.reload() };
