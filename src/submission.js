const { calculateBingoStats } = require("./game");

function parseSolvedIds(raw) {
  if (!raw) return [];
  return raw.split(",").map(Number).filter(n => !isNaN(n));
}

function serializeSolvedIds(set) {
  return Array.from(set).join(",");
}

class SubmissionPipeline {
  constructor({ db, judge, settings, bingoGrid, onAccepted, now, getQuestionTestData }) {
    this.db = db;
    this.judge = judge;
    this.settings = settings;
    this._bingoGrid = bingoGrid;
    this.onAccepted = onAccepted || (() => {});
    this._now = now || (() => Date.now());
    this._getQuestionTestData = getQuestionTestData || null;

    this.activeSubmissions = new Set();
  }

  async submit({ teamId, pid, code, languageId }) {
    const now = this._now();

    const contestStart=this.settings.startTime;
    const contestGuard = this._checkContestActive(now);
    if (contestGuard) return contestGuard;

    const grid=typeof this._bingoGrid==="function"?this._bingoGrid():this._bingoGrid;
    if(!Number.isSafeInteger(pid)||pid<0||!grid.includes(pid))return {status:"error",stderr:"Question is not on the contest grid."};

    const idempotencyKey = teamId;
    if (this.activeSubmissions.has(idempotencyKey)) {
      return { status: "error", stderr: "Submission already in progress for this team." };
    }
    this.activeSubmissions.add(idempotencyKey);

    let claimedAttempt = false;
    try {
      let qData = this._getQuestionTestData ? await this._getQuestionTestData(pid) : null;
      if (!qData) {
        const qRes = await this.db.query(
          "SELECT test_input, expected_output FROM questions WHERE id = $1 AND is_active = TRUE",
          [pid]
        );
        if (qRes.rows.length === 0) {
          return { status: "error", stderr: "Problem test cases not found in DB." };
        }
        qData = qRes.rows[0];
      }

      const { test_input: serverInput, expected_output: serverExpectedOutput, test_input_b64, expected_output_b64 } = qData;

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

      const claim=await this.db.query("UPDATE teams SET last_attempt_at=$2 WHERE team_id=$1 AND (last_attempt_at IS NULL OR last_attempt_at <= $3) RETURNING id",[teamId,new Date(now),new Date(now-this.settings.rateLimit)]);
      if(!claim.rows.length)return {status:"rate_limited",stderr:"Rate limit exceeded. Wait before submitting again."};
      claimedAttempt = true;
      const internalId=claim.rows[0].id;
      const judgeOpts = (test_input_b64 !== undefined && expected_output_b64 !== undefined)
        ? { stdinB64: test_input_b64, expectedB64: expected_output_b64 }
        : undefined;
      const judgeResult = await this.judge.runTestCase(code, languageId, serverInput, serverExpectedOutput, judgeOpts);
      const statusId = judgeResult.status?.id || 0;

      if (statusId !== 3) {
        const verdict=this._judgeError(statusId,judgeResult);
        if (verdict.status === "judge_error") {
          await this.db.query("UPDATE teams SET last_attempt_at = NULL WHERE team_id = $1", [teamId]).catch(() => {});
        }
        await this.db.query("INSERT INTO submission_history(contest_start_ms,team_internal_id,question_id,verdict) VALUES($1,$2,$3,$4)",[contestStart,internalId,pid,verdict.status]);
        return verdict;
      }
      if(this.settings.startTime!==contestStart)return {status:"error",stderr:"Contest changed; submission not scored."};

      const scoreResult = await this._applyAccepted(teamId,pid,internalId,contestStart,grid);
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
      if (claimedAttempt) {
        await this.db.query("UPDATE teams SET last_attempt_at = NULL WHERE team_id = $1", [teamId]).catch(() => {});
      }
      console.error("[SubmissionPipeline] Error:", err.message);
      return { status: "judge_error", stderr: "Judging service failed. Check your score and retry." };
    } finally {
      this.activeSubmissions.delete(idempotencyKey);
    }
  }

  // Internals

  _checkContestActive(now) {
    const { startTime, duration } = this.settings;
    if (!startTime || now < startTime || now >= startTime + duration) {
      return { status: "error", stderr: "Contest is not active." };
    }
    return null;
  }

  _judgeError(statusId,result){
    const time=result.time?result.time+"s":"0.00s";
    const messages={4:["wrong_answer","Wrong Answer"],5:["timeout","Time Limit Exceeded"],6:["compilation_error","Compilation Error"],7:["runtime_error","Runtime Error"],8:["runtime_error","Runtime Error"],9:["runtime_error","Runtime Error"],10:["runtime_error","Runtime Error"],11:["runtime_error","Runtime Error"],12:["runtime_error","Runtime Error"]};
    const [status,message]=messages[statusId]||["judge_error","Judging service error"];
    return {status,message,time,output:statusId===6?String(result.compile_output||"").slice(0,4000):""};
  }

  async _applyAccepted(teamId,pid,internalId,contestStart,grid) {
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
        return { newScore: lockRes.rows[0].score, bingoTotal: calculateBingoStats(grid,currentSolvedSet).total };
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
      await dbClient.query("INSERT INTO submission_history(contest_start_ms,team_internal_id,question_id,verdict) VALUES($1,$2,$3,$4)",[contestStart,internalId,pid,"success"]);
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
