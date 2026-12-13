const crypto = require("crypto");
const { calculateBingoStats } = require("./game");

function parseSolvedIds(raw) {
  if (!raw) return [];
  return raw.split(",").map(Number).filter(n => !isNaN(n));
}

function serializeSolvedIds(set) {
  return Array.from(set).join(",");
}

class SubmissionPipeline {
  constructor({ db, judge, settings, bingoGrid, onAccepted, now }) {
    this.db = db;
    this.judge = judge;
    this.settings = settings;
    this._bingoGrid = bingoGrid;
    this.onAccepted = onAccepted || (() => {});
    this._now = now || (() => Date.now());

    this.teamRateLimits = new Map();
    this.activeSubmissions = new Set();
  }

  async submit({ teamId, pid, code, languageId }) {
    const now = this._now();

    const contestGuard = this._checkContestActive(now);
    if (contestGuard) return contestGuard;

    const grid=typeof this._bingoGrid==="function"?this._bingoGrid():this._bingoGrid;
    if(!Number.isSafeInteger(pid)||pid<0||!grid.includes(pid))return {status:"error",stderr:"Question is not on the contest grid."};
    const rateGuard = this._checkRateLimit(teamId, now);
    if (rateGuard) return rateGuard;

    const idempotencyKey = crypto.createHash("sha256").update(`${teamId}_${pid}`).digest("hex");
    if (this.activeSubmissions.has(idempotencyKey)) {
      return { status: "error", stderr: "Submission already in progress for this cell." };
    }
    this.activeSubmissions.add(idempotencyKey);

    try {
      const qRes = await this.db.query(
        "SELECT test_input, expected_output FROM questions WHERE id = $1 AND is_active = TRUE",
        [pid]
      );
      if (qRes.rows.length === 0) {
        return { status: "error", stderr: "Problem test cases not found in DB." };
      }

      const { test_input: serverInput, expected_output: serverExpectedOutput } = qRes.rows[0];

      const teamResult = await this.db.query(
        "SELECT score, solved, solved_ids, language FROM teams WHERE team_id = $1",
        [teamId]
      );
      if (teamResult.rows.length === 0) {
        return { status: "error", stderr: "Team not found" };
      }

      const team = teamResult.rows[0];
      if(({python:92,c:103,cpp:105,java:91})[team.language]!==languageId)return {status:"error",stderr:"Language does not match team registration."};
      if(!serverExpectedOutput?.trim())return {status:"error",stderr:"Question is missing judging data."};
      const solvedArr = parseSolvedIds(team.solved_ids);
      const solvedSet = new Set(solvedArr);

      if (solvedSet.has(pid)) {
        return { status: "error", stderr: "Bug already solved." };
      }

      const judgeResult = await this.judge.runTestCase(code, languageId, serverInput, serverExpectedOutput);
      const statusId = judgeResult.status?.id || 0;

      if (statusId !== 3) {
        return this._judgeError(statusId, judgeResult);
      }

      const scoreResult = await this._applyAccepted(teamId, pid, solvedArr, team.score);
      this.onAccepted();

      return {
        status: "success",
        output: "",
        message: "Accepted",
        time: judgeResult.time ? `${judgeResult.time}s` : "0.00s",
        new_score: scoreResult.newScore,
        new_bingo_lines: scoreResult.bingoTotal,
      };
    } catch (err) {
      console.error("[SubmissionPipeline] Error:", err.message);
      return { status: "error", stderr: `Execution failed: ${err.message}` };
    } finally {
      this.activeSubmissions.delete(idempotencyKey);
    }
  }

  // Internals

  _checkContestActive(now) {
    const { startTime, duration } = this.settings;
    if (startTime > 0 && (now < startTime || now >= startTime + duration)) {
      return { status: "error", stderr: "Contest is not active." };
    }
    return null;
  }

  _checkRateLimit(teamId, now) {
    const lastSubmit = this.teamRateLimits.get(teamId) || 0;
    if (now - lastSubmit < this.settings.rateLimit) {
      const wait = Math.ceil((this.settings.rateLimit - (now - lastSubmit)) / 1000);
      return { status: "error", stderr: `Rate limit exceeded. Please wait ${wait}s before submitting again.` };
    }
    this.teamRateLimits.set(teamId, now);
    return null;
  }

  _judgeError(statusId, result) {
    const stdout = result.stdout || "";
    const stderr = result.stderr || "";
    const compileOutput = result.compile_output || "";
    const time = result.time ? `${result.time}s` : "0.00s";

    if (statusId === 6) {
      return { status: "compilation_error", output: stderr || compileOutput, message: "Compilation Error", time };
    }
    if (statusId >= 7 && statusId <= 12) {
      return { status: "wrong_answer", output: "", message: "Wrong Answer", time };
    }
    if (statusId === 5) {
      return { status: "wrong_answer", output: "", message: "Time Limit Exceeded", time };
    }
    return {
      status: "wrong_answer",
      output: "",
      message: "Wrong Answer",
      time,
    };
  }

  async _applyAccepted(teamId, pid, currentlySolvedArr, currentScore) {
    const grid = typeof this._bingoGrid === "function" ? this._bingoGrid() : this._bingoGrid;
    const dbClient = await this.db.connect();
    let scoreIncrease = 50;
    let bingoTotal = 0;

    try {
      await dbClient.query("BEGIN");

      const lockRes = await dbClient.query(
        "SELECT solved_ids, score FROM teams WHERE team_id = $1 FOR UPDATE",
        [teamId]
      );
      const currentSolvedSet = new Set(parseSolvedIds(lockRes.rows[0].solved_ids).map(Number));

      if (currentSolvedSet.has(pid)) {
        await dbClient.query("ROLLBACK");
        return { newScore: currentScore, bingoTotal: 0 };
      }

      const authoritative = new Set(currentSolvedSet);
      authoritative.add(pid);

      const prevTotal = calculateBingoStats(grid, currentSolvedSet).total;
      const newStats = calculateBingoStats(grid, authoritative);
      bingoTotal = newStats.total;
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
        [scoreIncrease, authoritative.size, newSolvedIds, teamId]
      );
      await dbClient.query("COMMIT");

      return { newScore: lockRes.rows[0].score + scoreIncrease, bingoTotal };
    } catch (txnErr) {
      await dbClient.query("ROLLBACK");
      throw txnErr;
    } finally {
      dbClient.release();
    }
  }
}

module.exports = { SubmissionPipeline, parseSolvedIds, serializeSolvedIds };
