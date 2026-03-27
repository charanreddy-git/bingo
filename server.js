// Bug Bingo — Server with Judge0 Wrapper API
// Serves static files + proxies code execution to local Judge0 instance

const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3001;

// Judge0 configuration
const JUDGE0_HOST = process.env.JUDGE0_HOST || 'http://localhost:2358';

// Middleware
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname)));

// ─── Health Check ───────────────────────────
app.get("/health", (req, res) => {
  res.json({ status: "healthy", timestamp: new Date().toISOString() });
});

// ─── Judge0 Health Check ────────────────────
app.get("/api/judge/health", async (req, res) => {
  try {
    const resp = await fetch(`${JUDGE0_HOST}/about`, { signal: AbortSignal.timeout(3000) });
    if (resp.ok) {
      res.json({ available: true, host: JUDGE0_HOST });
    } else {
      res.json({ available: false, error: "Judge0 not responding correctly" });
    }
  } catch (err) {
    res.json({ available: false, error: err.message });
  }
});

// ─── Judge0 Submit Endpoint ─────────────────
// POST /api/judge/submit
// Body: { code, language_id, stdin, expected_output }
// Returns: { passed, stdout, stderr, compile_output, status, time }
app.post("/api/judge/submit", async (req, res) => {
  const { code, language_id, stdin, expected_output } = req.body;

  if (!code || !language_id) {
    return res.status(400).json({
      passed: false,
      status: 'error',
      stderr: 'Missing required fields: code, language_id'
    });
  }

  try {
    // Step 1: Create submission on Judge0 (synchronous wait mode)
    const createResp = await fetch(`${JUDGE0_HOST}/submissions?base64_encoded=false&wait=true`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        source_code: code,
        language_id: parseInt(language_id),
        stdin: stdin || '',
        expected_output: expected_output || null,
        cpu_time_limit: 5,
        memory_limit: 128000
      })
    });

    if (!createResp.ok) {
      const errText = await createResp.text();
      console.error(`Judge0 create error: ${createResp.status} - ${errText}`);
      return res.status(502).json({
        passed: false,
        status: 'error',
        stderr: `Judge0 API error: ${createResp.status}`
      });
    }

    const result = await createResp.json();

    // Judge0 status IDs:
    //  1 = In Queue, 2 = Processing, 3 = Accepted
    //  4 = Wrong Answer, 5 = Time Limit Exceeded, 6 = Compilation Error
    //  7-12 = Various runtime errors, 13 = Internal Error, 14 = Exec Format Error
    const statusId = result.status?.id || 0;
    const stdout = result.stdout || '';
    const stderr = result.stderr || '';
    const compileOutput = result.compile_output || '';
    const time = result.time ? `${result.time}s` : '0.00s';

    // Determine result status
    let status = 'unknown';
    let passed = false;

    if (statusId === 6) {
      status = 'compilation_error';
    } else if (statusId >= 7 && statusId <= 12) {
      status = 'runtime_error';
    } else if (statusId === 5) {
      status = 'time_limit';
    } else if (statusId === 3) {
      // Accepted — but we also do our own comparison
      const actualOutput = stdout.trim();
      const expectedTrimmed = (expected_output || '').trim();
      passed = actualOutput === expectedTrimmed;
      status = passed ? 'accepted' : 'wrong_answer';
    } else if (statusId === 4) {
      status = 'wrong_answer';
    } else if (statusId <= 2) {
      // Still processing — shouldn't happen with wait=true, but handle it
      status = 'processing';
    } else {
      status = 'error';
    }

    res.json({
      passed,
      status,
      stdout: stdout,
      stderr: stderr,
      compile_output: compileOutput,
      time,
      status_id: statusId,
      status_description: result.status?.description || ''
    });

  } catch (err) {
    console.error('Judge0 submission error:', err.message);
    res.status(502).json({
      passed: false,
      status: 'error',
      stderr: `Failed to connect to Judge0: ${err.message}. Is it running at ${JUDGE0_HOST}?`
    });
  }
});

// ─── Start Server ───────────────────────────
app.listen(PORT, () => {
  console.log(`\n  🐞 Bug Bingo running at http://localhost:${PORT}`);
  console.log(`  📡 Judge0 endpoint: ${JUDGE0_HOST}`);
  console.log(`  💡 Set JUDGE0_HOST env var to change Judge0 address\n`);
});
