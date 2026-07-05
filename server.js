const path = require("path");
const crypto = require("crypto");
const { Pool } = require("pg");

const JUDGE0_HOST = process.env.JUDGE0_HOST || "http://localhost:2358";
const CONTEST_START_TIME = Date.now() + 60 * 1000; // Contest starts in 1 min
const CONTEST_DURATION = 60 * 60 * 1000; // 60 mins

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
});

pool
  .query(
    `
CREATE TABLE IF NOT EXISTS teams (
    id SERIAL PRIMARY KEY,
    team_id UUID UNIQUE NOT NULL,
    team_name VARCHAR(100) NOT NULL,
    language VARCHAR(20) NOT NULL,
    score INTEGER DEFAULT 0,
    solved INTEGER DEFAULT 0,
    bingo_lines INTEGER DEFAULT 0,
    last_submission TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
`,
  )
  .catch(console.error);

const teamsState = new Map(); // team_id -> { grid: [], solvedSet: Set() }

async function runTestCase(fullCode, languageId, stdin, expectedOutput) {
  const createResp = await fetch(
    `${JUDGE0_HOST}/submissions?base64_encoded=false`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source_code: fullCode,
        language_id: parseInt(languageId),
        stdin: stdin || "",
        expected_output: expectedOutput || null,
        cpu_time_limit: 5,
        memory_limit: 128000,
      }),
    },
  );
  if (!createResp.ok) throw new Error(`Judge0 API error: ${createResp.status}`);
  const { token } = await createResp.json();

  let result;
  while (true) {
    const getResp = await fetch(
      `${JUDGE0_HOST}/submissions/${token}?base64_encoded=false`,
    );
    result = await getResp.json();
    if (result.status && result.status.id > 2) {
      break;
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  return result;
}

function buildProgram(userCode, bugData, language) {
  if (language === "python") {
    return `${userCode}\n\nprint(${bugData.test_case})`;
  }
  if (language === "c") {
    return `#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n#include <limits.h>\n\n${userCode}\n\nint main() {\n    ${bugData.test_case};\n    return 0;\n}`;
  }
  if (language === "cpp") {
    return `#include <iostream>\n#include <vector>\n#include <string>\n#include <algorithm>\n#include <map>\n#include <unordered_map>\n#include <set>\n#include <stack>\n#include <climits>\nusing namespace std;\n\n${userCode}\n\nint main() {\n    ${bugData.test_case};\n    return 0;\n}`;
  }
  if (language === "java") {
    let methodCode = userCode;
    const classMatch = methodCode.match(
      /public\\s+class\\s+Solution\\s*\\{([\\s\\S]*)\\}/,
    );
    if (classMatch) {
      methodCode = classMatch[1].trim();
    }
    return `import java.util.*;\n\npublic class Main {\n    ${methodCode}\n\n    public static void main(String[] args) {\n        ${bugData.test_case};\n    }\n}`;
  }
  return userCode;
}

function calculateBingoLines(grid, solvedSet) {
  let lines = 0;
  // rows
  for (let r = 0; r < 5; r++) {
    let rowSolved = true;
    for (let c = 0; c < 5; c++) {
      if (!solvedSet.has(grid[r * 5 + c])) rowSolved = false;
    }
    if (rowSolved) lines++;
  }
  // cols
  for (let c = 0; c < 5; c++) {
    let colSolved = true;
    for (let r = 0; r < 5; r++) {
      if (!solvedSet.has(grid[r * 5 + c])) colSolved = false;
    }
    if (colSolved) lines++;
  }
  // diag 1
  let d1Solved = true;
  for (let i = 0; i < 5; i++) {
    if (!solvedSet.has(grid[i * 5 + i])) d1Solved = false;
  }
  if (d1Solved) lines++;

  // diag 2
  let d2Solved = true;
  for (let i = 0; i < 5; i++) {
    if (!solvedSet.has(grid[i * 5 + (4 - i)])) d2Solved = false;
  }
  if (d2Solved) lines++;

  return lines;
}

function getTeamState(team_id) {
  if (!teamsState.has(team_id)) {
    // Deterministic random using team_id string as seed
    let seed = 0;
    for (let i = 0; i < team_id.length; i++) seed += team_id.charCodeAt(i);
    const grid = [...Array(25).keys()];
    // seeded shuffle
    for (let i = grid.length - 1; i > 0; i--) {
      seed = (seed * 9301 + 49297) % 233280;
      const rnd = seed / 233280;
      const j = Math.floor(rnd * (i + 1));
      [grid[i], grid[j]] = [grid[j], grid[i]];
    }
    teamsState.set(team_id, { grid, solvedSet: new Set() });
  }
  return teamsState.get(team_id);
}

const rateLimits = new Map();

Bun.serve({
  port: process.env.PORT || 3001,
  async fetch(req, server) {
    const url = new URL(req.url);

    if (url.pathname === "/health") {
      return Response.json({
        status: "healthy",
        timestamp: new Date().toISOString(),
      });
    }

    if (url.pathname === "/api/judge/health") {
      try {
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
      });
    }

    if (url.pathname === "/api/register" && req.method === "POST") {
      const { team_name, language } = await req.json();
      if (!team_name || !language)
        return Response.json({ error: "Missing fields" }, { status: 400 });

      const team_id = crypto.randomUUID();

      try {
        await pool.query(
          "INSERT INTO teams (team_id, team_name, language) VALUES ($1, $2, $3)",
          [team_id, team_name, language],
        );
        const state = getTeamState(team_id);
        return Response.json({ status: "success", team_id, grid: state.grid });
      } catch (err) {
        return Response.json(
          { status: "error", error: err.message },
          { status: 500 },
        );
      }
    }

    if (url.pathname === "/api/team_status" && req.method === "GET") {
      const team_id = url.searchParams.get("team_id");
      if (!team_id)
        return Response.json({ error: "Missing team_id" }, { status: 400 });

      try {
        const result = await pool.query(
          "SELECT score, bingo_lines, language, team_name FROM teams WHERE team_id = $1",
          [team_id],
        );
        if (result.rows.length === 0)
          return Response.json({ error: "Team not found" }, { status: 404 });

        const state = getTeamState(team_id);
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
        const result = await pool.query(`
          SELECT team_name, language, score, solved, bingo_lines
          FROM teams
          ORDER BY score DESC, solved DESC, last_submission ASC
        `);
        const formatted = result.rows.map((row, idx) => ({
          rank: idx + 1,
          ...row,
        }));
        return Response.json(formatted);
      } catch (err) {
        return Response.json({ error: err.message }, { status: 500 });
      }
    }

    if (url.pathname === "/api/judge/submit" && req.method === "POST") {
      const now = Date.now();
      if (
        now < CONTEST_START_TIME ||
        now > CONTEST_START_TIME + CONTEST_DURATION
      ) {
        return Response.json(
          { passed: false, status: "error", stderr: "Contest is not active." },
          { status: 403 },
        );
      }

      const ip = server.requestIP(req)?.address || "127.0.0.1";
      const lastSubmitTime = rateLimits.get(ip) || 0;
      if (now - lastSubmitTime < 30000) {
        const waitTime = Math.ceil((30000 - (now - lastSubmitTime)) / 1000);
        return Response.json(
          {
            passed: false,
            status: "error",
            stderr: `Rate limit exceeded. Please wait ${waitTime}s before submitting again.`,
          },
          { status: 429 },
        );
      }
      rateLimits.set(ip, now);

      const { code, language, language_id, pid, team_id } = await req.json();
      if (!code || !language || !language_id || pid === undefined || !team_id) {
        return Response.json(
          { passed: false, status: "error", stderr: "Missing required fields" },
          { status: 400 },
        );
      }

      try {
        const teamResult = await pool.query(
          "SELECT score, bingo_lines FROM teams WHERE team_id = $1",
          [team_id],
        );
        if (teamResult.rows.length === 0)
          return Response.json(
            { status: "error", stderr: "Team not found" },
            { status: 404 },
          );

        const team = teamResult.rows[0];
        const state = getTeamState(team_id);
        const solvedSet = state.solvedSet;

        if (solvedSet.has(pid)) {
          return Response.json(
            { passed: false, status: "error", stderr: "Bug already solved." },
            { status: 400 },
          );
        }

        const bugFilePath = path.join(
          import.meta.dir,
          `public/data/${language}-bugs.json`,
        );
        const bugFile = Bun.file(bugFilePath);
        if (!(await bugFile.exists())) {
          return Response.json(
            { status: "error", stderr: "Language not supported" },
            { status: 400 },
          );
        }
        const bugs = await bugFile.json();
        const bugData = bugs.find((b) => b.id === pid);
        if (!bugData) {
          return Response.json(
            { status: "error", stderr: "Bug not found" },
            { status: 404 },
          );
        }

        // visible case
        const fullCode = buildProgram(code, bugData, language);
        const result = await runTestCase(
          fullCode,
          language_id,
          "",
          bugData.expected_output,
        );

        const statusId = result.status?.id || 0;
        const stdout = result.stdout || "";
        const stderr = result.stderr || "";
        const compileOutput = result.compile_output || "";
        const time = result.time ? `${result.time}s` : "0.00s";

        if (statusId === 6) {
          return Response.json({
            status: "compilation_error",
            output: stderr || compileOutput,
            message: stderr || compileOutput || "Compilation failed",
            time,
          });
        }
        if (statusId >= 7 && statusId <= 12) {
          return Response.json({
            status: "wrong_answer",
            output: stderr,
            message: `Runtime Error:\n${stderr || "Unknown error"}`,
            time,
          });
        }
        if (statusId === 5) {
          return Response.json({
            status: "wrong_answer",
            output: "",
            message: "Time Limit Exceeded",
            time,
          });
        }

        const passed =
          statusId === 3 &&
          stdout.trim() === (bugData.expected_output || "").trim();
        if (!passed) {
          return Response.json({
            status: "wrong_answer",
            output: stdout,
            message: `Wrong Answer\nExpected: ${bugData.expected_output}\nGot: ${stdout.trim()}`,
            time,
          });
        }

        // hidden cases
        for (let i = 0; i < bugData.hidden_cases.length; i++) {
          const hc = bugData.hidden_cases[i];
          const hcCode = buildProgram(
            code,
            { ...bugData, test_case: hc.test_case },
            language,
          );
          const hcResult = await runTestCase(
            hcCode,
            language_id,
            "",
            hc.expected_output,
          );

          const hcStatusId = hcResult.status?.id || 0;
          const hcStdout = hcResult.stdout || "";
          const hcPassed =
            hcStatusId === 3 &&
            hcStdout.trim() === (hc.expected_output || "").trim();

          if (!hcPassed) {
            return Response.json({
              status: "wrong_answer",
              output: hcStdout,
              message: `Hidden test case ${i + 1} failed.\nExpected: ${hc.expected_output}\nGot: ${hcStdout.trim()}`,
              time: hcResult.time || "0.00s",
            });
          }
        }

        // update db on accepted
        solvedSet.add(pid);
        const newBingoLines = calculateBingoLines(state.grid, solvedSet);
        const addedLines = newBingoLines - (team.bingo_lines || 0);
        const scoreIncrease = 100 + addedLines * 50;

        await pool.query(
          `UPDATE teams
           SET score = score + $1,
               solved = solved + 1,
               bingo_lines = $2,
               last_submission = NOW()
           WHERE team_id = $3`,
          [scoreIncrease, newBingoLines, team_id],
        );

        return Response.json({
          status: "success",
          output: bugData.expected_output,
          message: `✅ All test cases passed!\n\nVisible: ${bugData.test_case} → ${bugData.expected_output}\nHidden: ${bugData.hidden_cases.length} test case(s) passed`,
          time,
          new_score: team.score + scoreIncrease,
          new_bingo_lines: newBingoLines,
        });
      } catch (err) {
        return Response.json(
          {
            passed: false,
            status: "error",
            stderr: `Failed to connect to Judge0: ${err.message}`,
          },
          { status: 502 },
        );
      }
    }

    // Static files
    const filePath = path.join(
      import.meta.dir,
      "public",
      url.pathname === "/" ? "index.html" : url.pathname,
    );
    const file = Bun.file(filePath);
    if (await file.exists()) return new Response(file);

    return new Response("Not found", { status: 404 });
  },
});

console.log(
  `🐞 Bug Bingo running at http://localhost:${process.env.PORT || 3001}`,
);
