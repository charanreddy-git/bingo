const path = require("path");
const crypto = require("crypto");
const { pool } = require("./db");
const { getTeamState, calculateBingoStats } = require("./game");
const { runTestCase, buildProgram, JUDGE0_HOST } = require("./judge");
const { getTestCase } = require("./testCache");

// Timezone for contest start time. Defaults to IST (+05:30).
// Set CONTEST_TIMEZONE in .env if your admin times are in a different zone.
const CONTEST_TIMEZONE = process.env.CONTEST_TIMEZONE || "+05:30";

const parseStartTime = (timeStr) => {
  if (!timeStr) return Date.now() + 5 * 1000;
  // Convert DD-MM-YYYYTHH:MM:SS to a timezone-aware ISO string.
  // Without explicit timezone, Node.js on a UTC cloud server treats the time
  // as UTC — causing start times entered in IST to be off by 5h30m.
  const match = timeStr.match(/^(\d{2})-(\d{2})-(\d{4})T(\d{2}:\d{2}:\d{2})$/);
  if (match) {
    const [, dd, mm, yyyy, time] = match;
    // Always append the configured timezone so the time is correctly interpreted
    return new Date(`${yyyy}-${mm}-${dd}T${time}${CONTEST_TIMEZONE}`).getTime();
  }
  // If caller already included a timezone offset, parse as-is
  return new Date(timeStr).getTime();
};

const CONTEST_START_TIME = parseStartTime(process.env.CONTEST_START_TIME);
const CONTEST_DURATION = process.env.CONTEST_DURATION 
  ? parseFloat(process.env.CONTEST_DURATION) * 60 * 1000 
  : 60 * 60 * 1000; // Fallback: 1 hour (60 mins)
const SUBMISSION_RATE_LIMIT = process.env.SUBMISSION_RATE_LIMIT
  ? parseInt(process.env.SUBMISSION_RATE_LIMIT, 10) * 1000
  : 30000; // Fallback: 30s
const teamRateLimits = new Map();
const activeSubmissions = new Set();
let leaderboardCache = null;
let leaderboardCacheTime = 0;

async function handleApiRequest(req, server) {
  const url = new URL(req.url);

  if (url.pathname === "/api/judge/health") {
    try {
      await pool.query('SELECT 1');
      const resp = await fetch(`${JUDGE0_HOST}/about`, {
        signal: AbortSignal.timeout(3000),
      });
      return Response.json({ available: resp.ok, host: JUDGE0_HOST });
    } catch (err) {
      return Response.json({ available: false, error: err.message });
    }
  }

  if (url.pathname === "/api/contest_status") {
    return Response.json({
      startTime: CONTEST_START_TIME,
      duration: CONTEST_DURATION,
      rateLimit: SUBMISSION_RATE_LIMIT,
      timezone: CONTEST_TIMEZONE
    });
  }

  if (url.pathname === "/api/register" && req.method === "POST") {
    const { team_name, language } = await req.json();
    if (!team_name || !language)
      return Response.json({ error: "Missing fields" }, { status: 400 });
    if (team_name.length > 50)
      return Response.json({ error: "Team name must be 50 characters or less" }, { status: 400 });

    const team_id = crypto.randomUUID();

    try {
      const existing = await pool.query("SELECT team_id FROM teams WHERE LOWER(team_name) = LOWER($1)", [team_name]);
      if (existing.rows.length > 0) {
        const existingTeamId = existing.rows[0].team_id;
        const state = getTeamState(existingTeamId);
        return Response.json({ status: "success", team_id: existingTeamId, grid: state.grid });
      }

      await pool.query(
        "INSERT INTO teams (team_id, team_name, language) VALUES ($1, $2, $3)",
        [team_id, team_name, language]
      );
      const state = getTeamState(team_id);
      return Response.json({ status: "success", team_id, grid: state.grid });
    } catch (err) {
      return Response.json(
        { status: "error", error: err.message },
        { status: 500 }
      );
    }
  }

  if (url.pathname === "/api/team_status" && req.method === "GET") {
    const team_id = url.searchParams.get("team_id");
    if (!team_id)
      return Response.json({ error: "Missing team_id" }, { status: 400 });

    try {
      const result = await pool.query(
        "SELECT score, bingo_lines, diagonals, language, team_name, solved_bugs FROM teams WHERE team_id = $1",
        [team_id]
      );
      if (result.rows.length === 0)
        return Response.json({ error: "Team not found" }, { status: 404 });

      const state = getTeamState(team_id);
      const dbSolvedBugs = result.rows[0].solved_bugs || [];
      dbSolvedBugs.forEach(bug => state.solvedSet.add(bug));

      return Response.json({
        ...result.rows[0],
        grid: state.grid,
        solved_bugs: Array.from(state.solvedSet),
      });
    } catch (err) {
      return Response.json({ error: err.message }, { status: 500 });
    }
  }

  if (url.pathname === "/api/leaderboard" && req.method === "GET") {
    try {
      if (leaderboardCache && (Date.now() - leaderboardCacheTime < 5000)) return Response.json(leaderboardCache);
      const result = await pool.query(`
        SELECT team_name, language, score, solved, bingo_lines, diagonals
        FROM teams
        ORDER BY score DESC, solved DESC, last_submission ASC
      `);
      const formatted = result.rows.map((row, idx) => ({
        rank: idx + 1,
        ...row,
      }));
      leaderboardCacheTime = Date.now();
      leaderboardCache = formatted;
      return Response.json(formatted);
    } catch (err) {
      return Response.json({ error: err.message }, { status: 500 });
    }
  }

  if (url.pathname === "/api/judge/submit" && req.method === "POST") {
    const now = Date.now();
    if (now < CONTEST_START_TIME || now > CONTEST_START_TIME + CONTEST_DURATION) {
      return Response.json({ passed: false, status: "error", stderr: "Contest is not active." }, { status: 403 });
    }

    const body = await req.json();
    const { code, language, language_id, team_id } = body;
    const pid = parseInt(body.pid, 10);
    if (!code || !language || !language_id || isNaN(pid) || !team_id) {
      return Response.json({ passed: false, status: "error", stderr: "Missing required fields" }, { status: 400 });
    }

    const lastSubmitTime = teamRateLimits.get(team_id) || 0;
    if (now - lastSubmitTime < SUBMISSION_RATE_LIMIT) {
      const waitTime = Math.ceil((SUBMISSION_RATE_LIMIT - (now - lastSubmitTime)) / 1000);
      return Response.json(
        { passed: false, status: "error", stderr: `Rate limit exceeded. Please wait ${waitTime}s before submitting again.` },
        { status: 429 }
      );
    }
    teamRateLimits.set(team_id, now);

    const idempotencyKey = crypto.createHash("sha256").update(`${team_id}_${pid}`).digest("hex");
    if (activeSubmissions.has(idempotencyKey)) {
      return Response.json({ passed: false, status: "error", stderr: "Submission already in progress for this cell." }, { status: 429 });
    }
    activeSubmissions.add(idempotencyKey);

    try {
      const testData = getTestCase(pid);
      if (!testData) {
        return Response.json({ status: "error", stderr: "Test cases not found on server for this problem." }, { status: 404 });
      }
      
      const serverInput = testData.input;
      const serverExpectedOutput = testData.expectedOutput;

      const teamResult = await pool.query("SELECT score, bingo_lines, diagonals FROM teams WHERE team_id = $1", [team_id]);
      if (teamResult.rows.length === 0) return Response.json({ status: "error", stderr: "Team not found" }, { status: 404 });
      
      const team = teamResult.rows[0];
      const state = getTeamState(team_id);
      
      if (state.solvedSet.has(pid)) {
        return Response.json({ passed: false, status: "error", stderr: "Bug already solved." }, { status: 400 });
      }

      // Execute code
      const fullCode = buildProgram(code, null, language);
      const result = await runTestCase(fullCode, language_id, serverInput, serverExpectedOutput);

      const statusId = result.status?.id || 0;
      const stdout = result.stdout || "";
      const stderr = result.stderr || "";
      const compileOutput = result.compile_output || "";
      const time = result.time ? `${result.time}s` : "0.00s";

      if (statusId === 6) {
        return Response.json({
          status: "compilation_error",
          output: stderr || compileOutput,
          message: "Wrong Answer",
          time,
        });
      }
      if (statusId >= 7 && statusId <= 12) {
        return Response.json({
          status: "wrong_answer",
          output: stderr,
          message: "Wrong Answer",
          time,
        });
      }
      if (statusId === 5) {
        return Response.json({
          status: "wrong_answer",
          output: "",
          message: "Wrong Answer",
          time,
        });
      }

      const passed = statusId === 3;
      if (!passed) {
        return Response.json({
          status: "wrong_answer",
          output: stdout.length > 200 ? stdout.slice(0, 200) + '...' : stdout,
          message: "Wrong Answer",
          time,
        });
      }

      // Transaction for atomic update
      const dbClient = await pool.connect();
      let scoreIncrease = 50;
      let newStats = { lines: team.bingo_lines || 0, diagonals: team.diagonals || 0, total: (team.bingo_lines || 0) + (team.diagonals || 0) };

      try {
        await dbClient.query('BEGIN');
        const lockRes = await dbClient.query('SELECT solved_bugs FROM teams WHERE team_id = $1 FOR UPDATE', [team_id]);
        const dbSolved = lockRes.rows[0].solved_bugs || [];
        
        if (dbSolved.includes(pid)) {
          await dbClient.query('ROLLBACK');
          return Response.json({ passed: false, status: "error", stderr: "Cell already solved." }, { status: 400 });
        }
        
        state.solvedSet.add(pid);
        newStats = calculateBingoStats(state.grid, state.solvedSet);
        const addedLines = newStats.total - ((team.bingo_lines || 0) + (team.diagonals || 0));
        if (addedLines > 0) {
          scoreIncrease += addedLines * 100; // Bonus 100 points per line completed
        }
        if (newStats.total >= 5 && ((team.bingo_lines || 0) + (team.diagonals || 0)) < 5) {
          scoreIncrease += 1000; // Bonus 1000 points for completing 5 BINGO lines
        }

        await dbClient.query(
          `INSERT INTO team_solved_problems (team_id, problem_id) VALUES ($1, $2)`,
          [team_id, pid]
        );

        await dbClient.query(
          `UPDATE teams
           SET score = score + $1,
               solved = solved + 1,
               bingo_lines = $2,
               diagonals = $3,
               solved_bugs = $4,
               last_submission = NOW()
           WHERE team_id = $5`,
          [scoreIncrease, newStats.lines, newStats.diagonals, JSON.stringify(Array.from(state.solvedSet)), team_id]
        );
        await dbClient.query('COMMIT');
        
        // Cache is updated naturally every 5 seconds now, no need to force clear
        // leaderboardCache = null; 
        
      } catch (txnErr) {
        await dbClient.query('ROLLBACK');
        if (txnErr.code === '23505') { // Unique violation
           return Response.json({ passed: false, status: "error", stderr: "Cell already solved (duplicate constraint)." }, { status: 400 });
        }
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
        new_bingo_lines: newStats.total,
      });

    } catch (err) {
      if (err.message === "judge unavailable") {
         await pool.query(
           "INSERT INTO submission_queue (team_id, problem_id, language_id, source_code) VALUES ($1, $2, $3, $4)",
           [team_id, pid, language_id, code]
         );
         return Response.json({
           status: "queued",
           message: "Judge unavailable. Your submission has been queued and will be judged shortly."
         });
      }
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
