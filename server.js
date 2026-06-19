const path = require("path");
const JUDGE0_HOST = process.env.JUDGE0_HOST || 'http://localhost:2358';

Bun.serve({
  port: process.env.PORT || 3001,
  async fetch(req) {
    const url = new URL(req.url);

    if (url.pathname === "/health") {
      return Response.json({ status: "healthy", timestamp: new Date().toISOString() });
    }

    if (url.pathname === "/api/judge/health") {
      try {
        const resp = await fetch(`${JUDGE0_HOST}/about`, { signal: AbortSignal.timeout(3000) });
        return Response.json({ available: resp.ok, host: JUDGE0_HOST });
      } catch (err) {
        return Response.json({ available: false, error: err.message });
      }
    }

    if (url.pathname === "/api/judge/submit" && req.method === "POST") {
      const { code, language_id, stdin, expected_output } = await req.json();
      if (!code || !language_id) {
        return Response.json({ passed: false, status: 'error', stderr: 'Missing required fields' }, { status: 400 });
      }
      try {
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
          return Response.json({ passed: false, status: 'error', stderr: `Judge0 API error: ${createResp.status}` }, { status: 502 });
        }
        const result = await createResp.json();
        const statusId = result.status?.id || 0;
        const stdout = result.stdout || '';
        const stderr = result.stderr || '';
        const compileOutput = result.compile_output || '';
        const time = result.time ? `${result.time}s` : '0.00s';

        let status = 'unknown', passed = false;
        if (statusId === 6) status = 'compilation_error';
        else if (statusId >= 7 && statusId <= 12) status = 'runtime_error';
        else if (statusId === 5) status = 'time_limit';
        else if (statusId === 3) {
          passed = stdout.trim() === (expected_output || '').trim();
          status = passed ? 'accepted' : 'wrong_answer';
        } else if (statusId === 4) status = 'wrong_answer';
        else if (statusId <= 2) status = 'processing';
        else status = 'error';

        return Response.json({ passed, status, stdout, stderr, compile_output: compileOutput, time, status_id: statusId, status_description: result.status?.description || '' });
      } catch (err) {
        return Response.json({ passed: false, status: 'error', stderr: `Failed to connect to Judge0: ${err.message}` }, { status: 502 });
      }
    }

    // Static files
    const filePath = path.join(import.meta.dir, url.pathname === "/" ? "index.html" : url.pathname);
    const file = Bun.file(filePath);
    if (await file.exists()) return new Response(file);

    return new Response("Not found", { status: 404 });
  }
});

console.log(`🐞 Bug Bingo running at http://localhost:${process.env.PORT || 3001}`);