const crypto = require("crypto");
const { pool } = require("./db");
const { getBingoGrid, setBingoGrid, getTeamState, calculateBingoStats } = require("./game");
const { runTestCase, buildProgram, JUDGE0_HOST } = require("./judge");

// ── Contest Settings (live-reloadable from DB) ────────────────────────────────
// These start from env/defaults and are overridden by contest_settings table.
// Call reloadSettings() to pick up changes written via the admin dashboard.
const settings = {
  startTime:     0,
  duration:      90 * 60 * 1000,
  rateLimit:     30 * 1000,
  timezone:      "+05:30",
};

function parseStartTime(timeStr, tz) {
  if (!timeStr) return 0;
  const m = timeStr.match(/^(\d{2})-(\d{2})-(\d{4})T(\d{2}:\d{2}:\d{2})$/);
  if (m) {
    const [, dd, mm, yyyy, time] = m;
    return new Date(`${yyyy}-${mm}-${dd}T${time}${tz}`).getTime();
  }
  return new Date(timeStr).getTime() || 0;
}

async function reloadSettings() {
  try {
    const res = await pool.query("SELECT key, value FROM contest_settings");
    const row = Object.fromEntries(res.rows.map(r => [r.key, r.value]));
    settings.timezone  = row.contest_timezone      || process.env.CONTEST_TIMEZONE      || "+05:30";
    settings.duration  = parseFloat(row.contest_duration   || process.env.CONTEST_DURATION   || "90")  * 60 * 1000;
    settings.rateLimit = parseInt(row.submission_rate_limit || process.env.SUBMISSION_RATE_LIMIT || "30", 10) * 1000;
    settings.startTime = parseStartTime(
      row.contest_start_time || process.env.CONTEST_START_TIME || "",
      settings.timezone
    );
    // Load bingo grid from DB
    const gridStr = row.bingo_grid;
    if (gridStr) {
      const gridArr = gridStr.split(",").map(Number).filter(n => !isNaN(n));
      if (gridArr.length === 25) setBingoGrid(gridArr);
    }
  } catch (err) {
    console.error("[Settings] Failed to reload:", err.message);
  }
}
// Load on startup (non-blocking; falls back to defaults if DB isn't up yet)
reloadSettings();

// Back-compat exports referenced by server.js
const CONTEST_START_TIME = () => settings.startTime;
const CONTEST_DURATION   = () => settings.duration;

const teamRateLimits    = new Map();
const activeSubmissions = new Set();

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

// Parse comma-separated solved_ids string into a number array
function parseSolvedIds(raw) {
  if (!raw) return [];
  return raw.split(",").map(Number).filter(n => !isNaN(n));
}

// Serialize solved set to comma-separated string
function serializeSolvedIds(set) {
  return Array.from(set).join(",");
}

async function handleApiRequest(req, server) {
  const url = new URL(req.url);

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
    return Response.json({
      startTime: settings.startTime,
      duration:  settings.duration,
      rateLimit: settings.rateLimit,
      timezone:  settings.timezone,
    });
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
        const state = getTeamState(existingId, solvedArr);
        return Response.json({ status: "success", team_id: existingId, grid: state.grid });
      }

      await pool.query(
        "INSERT INTO teams (team_id, team_name, language) VALUES ($1, $2, $3)",
        [team_id, team_name, language]
      );
      const state = getTeamState(team_id);
      return Response.json({ status: "success", team_id, grid: state.grid });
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
      const state = getTeamState(team_id, solvedArr);

      return Response.json({
        score: row.score,
        solved: row.solved,
        language: row.language,
        team_name: row.team_name,
        solved_bugs: solvedArr,
        grid: state.grid,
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
        SELECT team_name, language, score, solved
        FROM teams
        ORDER BY score DESC, solved DESC, last_submission ASC
      `);
      const formatted = result.rows.map((row, idx) => ({ rank: idx + 1, ...row }));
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

  // ── Admin: update question fields live during a contest ─────────────────────
  if (url.pathname.startsWith("/api/admin/questions/") && req.method === "PATCH") {
    const adminKey = req.headers.get("x-admin-key");
    if (!process.env.ADMIN_SECRET_KEY || adminKey !== process.env.ADMIN_SECRET_KEY) {
      return new Response("Unauthorized", { status: 401 });
    }
    const id = parseInt(url.pathname.split("/").pop(), 10);
    if (isNaN(id)) return Response.json({ error: "Invalid ID" }, { status: 400 });

    try {
      const body = await req.json();
      // Only allow patching safe fields; test_input / expected_output for live fixes
      const allowed = ["title", "difficulty", "is_active", "problem_statement", "input_format",
                       "output_format", "constraints", "sample_input", "sample_output",
                       "explanation", "note", "test_input", "expected_output"];
      const sets = [];
      const vals = [];
      for (const key of allowed) {
        if (body[key] !== undefined) {
          vals.push(body[key]);
          sets.push(`${key} = $${vals.length}`);
        }
      }
      if (sets.length === 0 && !body.starter_code)
        return Response.json({ error: "No valid fields to update" }, { status: 400 });

      if (sets.length > 0) {
        vals.push(id);
        await pool.query(
          `UPDATE questions SET ${sets.join(", ")}, updated_at = NOW() WHERE id = $${vals.length}`,
          vals
        );
      }

      if (body.starter_code && typeof body.starter_code === 'object') {
        for (const [lang, buggyCode] of Object.entries(body.starter_code)) {
          await pool.query(
            `INSERT INTO question_templates (question_id, language, buggy_code)
             VALUES ($1, $2, $3)
             ON CONFLICT (question_id, language) DO UPDATE SET
               buggy_code = EXCLUDED.buggy_code`,
            [id, lang, buggyCode]
          );
        }
      }

      // Refresh manifest cache so title/difficulty changes are visible immediately
      await warmManifestCache();
      return Response.json({ success: true, updated_id: id, fields: sets.map(s => s.split(" ")[0]) });
    } catch (err) {
      return Response.json({ error: err.message }, { status: 500 });
    }
  }

  // ── Admin: get/update contest settings ───────────────────────────────────
  if (url.pathname === "/api/admin/settings") {
    const adminKey = req.headers.get("x-admin-key");
    if (!process.env.ADMIN_SECRET_KEY || adminKey !== process.env.ADMIN_SECRET_KEY)
      return new Response("Unauthorized", { status: 401 });

    if (req.method === "GET") {
      try {
        const res = await pool.query(
          "SELECT key, value, label, updated_at FROM contest_settings ORDER BY key"
        );
        return Response.json({ settings: res.rows, live: settings });
      } catch (err) {
        return Response.json({ error: err.message }, { status: 500 });
      }
    }

    if (req.method === "POST") {
      try {
        const body = await req.json();
        const allowed = ["contest_start_time", "contest_timezone", "contest_duration", "submission_rate_limit", "bingo_grid"];
        for (const key of allowed) {
          if (body[key] !== undefined) {
            await pool.query(
              `UPDATE contest_settings SET value = $1, updated_at = NOW() WHERE key = $2`,
              [String(body[key]), key]
            );
          }
        }
        await reloadSettings(); // apply immediately — no restart needed
        return Response.json({ success: true, live: settings });
      } catch (err) {
        return Response.json({ error: err.message }, { status: 500 });
      }
    }
  }

  // ── Admin: get/update bingo grid layout ──────────────────────────────────
  if (url.pathname === "/api/admin/grid" && (req.method === "GET" || req.method === "POST")) {
    const adminKey = req.headers.get("x-admin-key");
    if (!process.env.ADMIN_SECRET_KEY || adminKey !== process.env.ADMIN_SECRET_KEY)
      return new Response("Unauthorized", { status: 401 });

    if (req.method === "GET") {
      try {
        const gridRes = await pool.query(
          "SELECT value FROM contest_settings WHERE key = 'bingo_grid'"
        );
        const gridStr = gridRes.rows[0]?.value || "";
        const grid = gridStr ? gridStr.split(",").map(Number) : getBingoGrid();

        // Fetch question names for each PID in the grid
        const qRes = await pool.query(
          "SELECT id, title, difficulty, problem_statement, input_format, output_format, constraints, sample_input, sample_output FROM questions WHERE is_active = TRUE ORDER BY id"
        );
        const questionsMap = Object.fromEntries(qRes.rows.map(q => [q.id, q]));

        return Response.json({ grid, questions: questionsMap });
      } catch (err) {
        return Response.json({ error: err.message }, { status: 500 });
      }
    }

    if (req.method === "POST") {
      try {
        const { grid } = await req.json();
        if (!Array.isArray(grid) || grid.length !== 25) {
          return Response.json({ error: "Grid must be an array of exactly 25 problem IDs" }, { status: 400 });
        }
        const gridStr = grid.map(Number).join(",");
        await pool.query(
          `INSERT INTO contest_settings (key, value, label)
           VALUES ('bingo_grid', $1, 'Bingo Grid Layout (25 comma-separated problem IDs)')
           ON CONFLICT (key) DO UPDATE SET value = $1, updated_at = NOW()`,
          [gridStr]
        );
        setBingoGrid(grid.map(Number));
        return Response.json({ success: true, grid: getBingoGrid() });
      } catch (err) {
        return Response.json({ error: err.message }, { status: 500 });
      }
    }
  }

  // ── Admin: teams list ───────────────────────────────────────────────────
  if (url.pathname === "/api/admin/teams" && req.method === "GET") {
    const adminKey = req.headers.get("x-admin-key");
    if (!process.env.ADMIN_SECRET_KEY || adminKey !== process.env.ADMIN_SECRET_KEY)
      return new Response("Unauthorized", { status: 401 });
    try {
      const res = await pool.query(
        `SELECT team_name, language, score, solved, solved_ids, last_submission, created_at
         FROM teams ORDER BY score DESC, solved DESC, last_submission ASC`
      );
      return Response.json({ teams: res.rows, total: res.rowCount });
    } catch (err) {
      return Response.json({ error: err.message }, { status: 500 });
    }
  }

  // ── Admin: reset a team's score ───────────────────────────────────────────
  if (url.pathname === "/api/admin/teams/reset" && req.method === "POST") {
    const adminKey = req.headers.get("x-admin-key");
    if (!process.env.ADMIN_SECRET_KEY || adminKey !== process.env.ADMIN_SECRET_KEY)
      return new Response("Unauthorized", { status: 401 });
    try {
      const { team_name } = await req.json();
      if (!team_name) return Response.json({ error: "team_name required" }, { status: 400 });
      const res = await pool.query(
        `UPDATE teams SET score = 0, solved = 0, solved_ids = '', last_submission = NULL
         WHERE LOWER(team_name) = LOWER($1) RETURNING team_name`,
        [team_name]
      );
      if (res.rowCount === 0) return Response.json({ error: "Team not found" }, { status: 404 });
      invalidateLeaderboard();
      return Response.json({ success: true, reset: res.rows[0].team_name });
    } catch (err) {
      return Response.json({ error: err.message }, { status: 500 });
    }
  }

  // ── Submit ────────────────────────────────────────────────────────────────
  if (url.pathname === "/api/judge/submit" && req.method === "POST") {
    const now = Date.now();
    const contestEnd = settings.startTime + settings.duration;
    if (settings.startTime > 0 && (now < settings.startTime || now >= contestEnd)) {
      return Response.json(
        { passed: false, status: "error", stderr: "Contest is not active." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { code, language, language_id, team_id } = body;
    const pid = parseInt(body.pid, 10);
    if (!code || !language || !language_id || isNaN(pid) || !team_id) {
      return Response.json(
        { passed: false, status: "error", stderr: "Missing required fields" },
        { status: 400 }
      );
    }

    // Rate limiting
    const lastSubmitTime = teamRateLimits.get(team_id) || 0;
    if (now - lastSubmitTime < settings.rateLimit) {
      const waitTime = Math.ceil((settings.rateLimit - (now - lastSubmitTime)) / 1000);
      return Response.json(
        { passed: false, status: "error", stderr: `Rate limit exceeded. Please wait ${waitTime}s before submitting again.` },
        { status: 429 }
      );
    }
    teamRateLimits.set(team_id, now);

    // Idempotency guard (prevent double-submit on same cell)
    const idempotencyKey = crypto.createHash("sha256").update(`${team_id}_${pid}`).digest("hex");
    if (activeSubmissions.has(idempotencyKey)) {
      return Response.json(
        { passed: false, status: "error", stderr: "Submission already in progress for this cell." },
        { status: 429 }
      );
    }
    activeSubmissions.add(idempotencyKey);

    try {
      const qRes = await pool.query(
        "SELECT test_input, expected_output FROM questions WHERE id = $1 AND is_active = TRUE",
        [pid]
      );
      if (qRes.rows.length === 0) {
        return Response.json(
          { status: "error", stderr: "Problem test cases not found in DB." },
          { status: 404 }
        );
      }

      const serverInput = qRes.rows[0].test_input;
      const serverExpectedOutput = qRes.rows[0].expected_output;

      // Fetch current team state
      const teamResult = await pool.query(
        "SELECT score, solved, solved_ids FROM teams WHERE team_id = $1",
        [team_id]
      );
      if (teamResult.rows.length === 0)
        return Response.json({ status: "error", stderr: "Team not found" }, { status: 404 });

      const team = teamResult.rows[0];
      const solvedArr = parseSolvedIds(team.solved_ids);
      const state = getTeamState(team_id, solvedArr);

      if (state.solvedSet.has(pid)) {
        return Response.json(
          { passed: false, status: "error", stderr: "Bug already solved." },
          { status: 400 }
        );
      }

      // Judge
      const fullCode = buildProgram(code, null, language);
      const result = await runTestCase(fullCode, language_id, serverInput, serverExpectedOutput);

      const statusId = result.status?.id || 0;
      const stdout = result.stdout || "";
      const stderr = result.stderr || "";
      const compileOutput = result.compile_output || "";
      const time = result.time ? `${result.time}s` : "0.00s";

      if (statusId === 6) {
        return Response.json({ status: "compilation_error", output: stderr || compileOutput, message: "Compilation Error", time });
      }
      if (statusId >= 7 && statusId <= 12) {
        return Response.json({ status: "wrong_answer", output: stderr, message: "Wrong Answer", time });
      }
      if (statusId === 5) {
        return Response.json({ status: "wrong_answer", output: "", message: "Time Limit Exceeded", time });
      }
      if (statusId !== 3) {
        return Response.json({
          status: "wrong_answer",
          output: stdout.length > 200 ? stdout.slice(0, 200) + "..." : stdout,
          message: "Wrong Answer",
          time,
        });
      }

      // ── Accepted: atomic score update ─────────────────────────────────────
      const dbClient = await pool.connect();
      let scoreIncrease = 50;
      let newBingoTotal = 0;

      try {
        await dbClient.query("BEGIN");

        // Lock row and re-read solved_ids to prevent race conditions
        const lockRes = await dbClient.query(
          "SELECT solved_ids, score FROM teams WHERE team_id = $1 FOR UPDATE",
          [team_id]
        );
        // Use a Set for O(1) membership check instead of Array.includes (O(n))
        const currentSolvedSet = new Set(parseSolvedIds(lockRes.rows[0].solved_ids).map(Number));

        if (currentSolvedSet.has(pid)) {
          await dbClient.query("ROLLBACK");
          return Response.json(
            { passed: false, status: "error", stderr: "Cell already solved." },
            { status: 400 }
          );
        }

        const authoritative = new Set(currentSolvedSet);
        authoritative.add(pid);

        // Bingo bonus — use BINGO_GRID directly (grid is identical for all teams)
        const prevTotal = calculateBingoStats(getBingoGrid(), currentSolvedSet).total;
        const newStats  = calculateBingoStats(getBingoGrid(), authoritative);
        newBingoTotal = newStats.total;
        const addedLines = newStats.total - prevTotal;
        if (addedLines > 0) scoreIncrease += addedLines * 100;
        if (newStats.total >= 5 && prevTotal < 5) scoreIncrease += 1000;

        const newSolvedIds = serializeSolvedIds(authoritative);

        await dbClient.query(
          `UPDATE teams
           SET score = score + $1,
               solved = $2,
               solved_ids = $3,
               last_submission = NOW()
           WHERE team_id = $4`,
          [scoreIncrease, authoritative.size, newSolvedIds, team_id]
        );
        await dbClient.query("COMMIT");

        // Invalidate leaderboard cache so next poll sees the fresh score immediately
        invalidateLeaderboard();

      } catch (txnErr) {
        await dbClient.query("ROLLBACK");
        throw txnErr;
      } finally {
        dbClient.release();
      }

      return Response.json({
        status: "success",
        output: serverExpectedOutput,
        message: "Accepted",
        time,
        new_score: team.score + scoreIncrease,
        new_bingo_lines: newBingoTotal,
      });

    } catch (err) {
      return Response.json(
        { passed: false, status: "error", stderr: `Execution failed: ${err.message}` },
        { status: 502 }
      );
    } finally {
      activeSubmissions.delete(idempotencyKey);
    }
  }

  return null; // Not handled by API
}

module.exports = { handleApiRequest, settings, reloadSettings };
