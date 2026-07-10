const path = require("path");
const crypto = require("crypto");
const { pool } = require("./db");
const { getTeamState, calculateBingoStats } = require("./game");
const { runTestCase, buildProgram, JUDGE0_HOST } = require("./judge");
const { getTestCase } = require("./testCache");

// Timezone for contest start time. Defaults to IST (+05:30).
const CONTEST_TIMEZONE = process.env.CONTEST_TIMEZONE || "+05:30";

const parseStartTime = (timeStr) => {
  if (!timeStr) return Date.now() + 5 * 1000;
  const match = timeStr.match(/^(\d{2})-(\d{2})-(\d{4})T(\d{2}:\d{2}:\d{2})$/);
  if (match) {
    const [, dd, mm, yyyy, time] = match;
    return new Date(`${yyyy}-${mm}-${dd}T${time}${CONTEST_TIMEZONE}`).getTime();
  }
  return new Date(timeStr).getTime();
};

const CONTEST_START_TIME = parseStartTime(process.env.CONTEST_START_TIME);
const CONTEST_DURATION = process.env.CONTEST_DURATION
  ? parseFloat(process.env.CONTEST_DURATION) * 60 * 1000
  : 60 * 60 * 1000; // default 1 hour
const SUBMISSION_RATE_LIMIT = process.env.SUBMISSION_RATE_LIMIT
  ? parseInt(process.env.SUBMISSION_RATE_LIMIT, 10) * 1000
  : 30000; // default 30s

const teamRateLimits = new Map();
const activeSubmissions = new Set();
let leaderboardCache = null;
let leaderboardCacheTime = 0;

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
      startTime: CONTEST_START_TIME,
      duration: CONTEST_DURATION,
      rateLimit: SUBMISSION_RATE_LIMIT,
      timezone: CONTEST_TIMEZONE,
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

  // ── Leaderboard ───────────────────────────────────────────────────────────
  if (url.pathname === "/api/leaderboard" && req.method === "GET") {
    try {
      if (leaderboardCache && Date.now() - leaderboardCacheTime < 300000)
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

  // ── Submit ────────────────────────────────────────────────────────────────
  if (url.pathname === "/api/judge/submit" && req.method === "POST") {
    const now = Date.now();
    const contestEnd = CONTEST_START_TIME + CONTEST_DURATION;
    if (now < CONTEST_START_TIME || now >= contestEnd) {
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
    if (now - lastSubmitTime < SUBMISSION_RATE_LIMIT) {
      const waitTime = Math.ceil((SUBMISSION_RATE_LIMIT - (now - lastSubmitTime)) / 1000);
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
      const testData = getTestCase(pid);
      if (!testData) {
        return Response.json(
          { status: "error", stderr: "Test cases not found on server for this problem." },
          { status: 404 }
        );
      }

      const serverInput = testData.input;
      const serverExpectedOutput = testData.expectedOutput;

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
        const currentSolved = parseSolvedIds(lockRes.rows[0].solved_ids);

        if (currentSolved.includes(pid)) {
          await dbClient.query("ROLLBACK");
          return Response.json(
            { passed: false, status: "error", stderr: "Cell already solved." },
            { status: 400 }
          );
        }

        const authoritative = new Set(currentSolved.map(Number));
        authoritative.add(pid);

        // Bingo bonus
        const prevTotal = calculateBingoStats(state.grid, new Set(currentSolved.map(Number))).total;
        const newStats = calculateBingoStats(state.grid, authoritative);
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

        // Sync in-memory state after successful commit
        state.solvedSet = authoritative;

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

module.exports = { handleApiRequest, CONTEST_START_TIME, CONTEST_DURATION };
