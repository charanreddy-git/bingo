const { pool } = require("./db");
const { getTeamState, calculateBingoStats } = require("./game");
const { runTestCase, buildProgram } = require("./judge");
const { getTestCase } = require("./testCache");

let isProcessing = false;

async function processSubmissionQueue() {
  if (isProcessing) return;
  isProcessing = true;

  try {
    const res = await pool.query(
      "SELECT * FROM submission_queue WHERE status = 'queued' ORDER BY created_at ASC LIMIT 1 FOR UPDATE SKIP LOCKED"
    );

    if (res.rows.length === 0) {
      isProcessing = false;
      return;
    }

    const row = res.rows[0];
    await pool.query("UPDATE submission_queue SET status = 'processing' WHERE id = $1", [row.id]);

    console.log(`[Worker] Processing queued submission ID ${row.id} for team ${row.team_id}`);

    const testData = getTestCase(row.problem_id);
    if (!testData) {
      await pool.query("UPDATE submission_queue SET status = 'error_missing_tests' WHERE id = $1", [row.id]);
      isProcessing = false;
      return;
    }

    const serverInput = testData.input;
    const serverExpectedOutput = testData.expectedOutput;

    // Check if already solved
    const teamResult = await pool.query("SELECT score, bingo_lines, diagonals FROM teams WHERE team_id = $1", [row.team_id]);
    if (teamResult.rows.length === 0) {
      await pool.query("UPDATE submission_queue SET status = 'error_team_not_found' WHERE id = $1", [row.id]);
      isProcessing = false;
      return;
    }
    
    const team = teamResult.rows[0];
    const state = getTeamState(row.team_id);
    
    // Check if the team has already solved it since queuing
    const checkSolvedRes = await pool.query("SELECT solved_bugs FROM teams WHERE team_id = $1", [row.team_id]);
    const dbSolved = checkSolvedRes.rows[0]?.solved_bugs || [];
    if (dbSolved.includes(row.problem_id)) {
       await pool.query("UPDATE submission_queue SET status = 'skipped_already_solved' WHERE id = $1", [row.id]);
       isProcessing = false;
       return;
    }

    // Execute code
    const fullCode = buildProgram(row.source_code, null, null); // language not needed currently
    const result = await runTestCase(fullCode, row.language_id, serverInput, serverExpectedOutput);

    const statusId = result.status?.id || 0;
    const passed = statusId === 3;

    if (!passed) {
      await pool.query("UPDATE submission_queue SET status = 'failed' WHERE id = $1", [row.id]);
      isProcessing = false;
      return;
    }

    // Apply score update
    const dbClient = await pool.connect();
    let scoreIncrease = 50;
    let newStats = { lines: team.bingo_lines || 0, diagonals: team.diagonals || 0, total: (team.bingo_lines || 0) + (team.diagonals || 0) };

    try {
      await dbClient.query('BEGIN');
      const lockRes = await dbClient.query('SELECT solved_bugs FROM teams WHERE team_id = $1 FOR UPDATE', [row.team_id]);
      const currentDbSolved = lockRes.rows[0].solved_bugs || [];
      
      if (currentDbSolved.includes(row.problem_id)) {
        await dbClient.query('ROLLBACK');
        await pool.query("UPDATE submission_queue SET status = 'skipped_already_solved' WHERE id = $1", [row.id]);
        dbClient.release();
        isProcessing = false;
        return;
      }
      
      state.solvedSet = new Set(currentDbSolved); // sync state
      state.solvedSet.add(row.problem_id);
      newStats = calculateBingoStats(state.grid, state.solvedSet);
      
      const addedLines = newStats.total - ((team.bingo_lines || 0) + (team.diagonals || 0));
      if (addedLines > 0) {
        scoreIncrease += addedLines * 100;
      }
      if (newStats.total >= 5 && ((team.bingo_lines || 0) + (team.diagonals || 0)) < 5) {
        scoreIncrease += 1000;
      }

      await dbClient.query(
        `INSERT INTO team_solved_problems (team_id, problem_id) VALUES ($1, $2)`,
        [row.team_id, row.problem_id]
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
        [scoreIncrease, newStats.lines, newStats.diagonals, JSON.stringify(Array.from(state.solvedSet)), row.team_id]
      );
      
      await dbClient.query("UPDATE submission_queue SET status = 'completed' WHERE id = $1", [row.id]);
      await dbClient.query('COMMIT');
      
      console.log(`[Worker] Successfully judged and scored submission ID ${row.id}`);

    } catch (txnErr) {
      await dbClient.query('ROLLBACK');
      if (txnErr.code === '23505') { // Unique violation
         await pool.query("UPDATE submission_queue SET status = 'skipped_already_solved' WHERE id = $1", [row.id]);
      } else {
         console.error("[Worker] DB Transaction Error:", txnErr);
         await pool.query("UPDATE submission_queue SET status = 'error_db' WHERE id = $1", [row.id]);
      }
    } finally {
      dbClient.release();
    }

  } catch (err) {
    if (err.message === "judge unavailable") {
      // Revert status to queued if judge is still down
      console.log("[Worker] Judge still unavailable, requeuing.");
      pool.query("UPDATE submission_queue SET status = 'queued' WHERE status = 'processing'");
    } else {
      console.error("[Worker] Error processing queue:", err);
    }
  } finally {
    isProcessing = false;
  }
}

function startWorker() {
  console.log("[Worker] Submission queue worker started");
  setInterval(processSubmissionQueue, 15000); // Check every 15 seconds
}

module.exports = { startWorker };
