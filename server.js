const path = require("path");
const JUDGE0_HOST = process.env.JUDGE0_HOST || 'http://localhost:2358';

async function runTestCase(fullCode, languageId, stdin, expectedOutput) {
  const createResp = await fetch(`${JUDGE0_HOST}/submissions?base64_encoded=false`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      source_code: fullCode,
      language_id: parseInt(languageId),
      stdin: stdin || '',
      expected_output: expectedOutput || null,
      cpu_time_limit: 5,
      memory_limit: 128000
    })
  });
  if (!createResp.ok) throw new Error(`Judge0 API error: ${createResp.status}`);
  const { token } = await createResp.json();

  let result;
  while (true) {
    const getResp = await fetch(`${JUDGE0_HOST}/submissions/${token}?base64_encoded=false`);
    result = await getResp.json();
    if (result.status && result.status.id > 2) {
      break;
    }
    await new Promise(r => setTimeout(r, 1000));
  }
  return result;
}

function buildProgram(userCode, bugData, language) {
  if (language === 'python') {
    return `${userCode}\n\nprint(${bugData.test_case})`;
  }
  if (language === 'c') {
    return `#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n#include <limits.h>\n\n${userCode}\n\nint main() {\n    ${bugData.test_case};\n    return 0;\n}`;
  }
  if (language === 'cpp') {
    return `#include <iostream>\n#include <vector>\n#include <string>\n#include <algorithm>\n#include <map>\n#include <unordered_map>\n#include <set>\n#include <stack>\n#include <climits>\nusing namespace std;\n\n${userCode}\n\nint main() {\n    ${bugData.test_case};\n    return 0;\n}`;
  }
  if (language === 'java') {
    let methodCode = userCode;
    const classMatch = methodCode.match(/public\\s+class\\s+Solution\\s*\\{([\\s\\S]*)\\}/);
    if (classMatch) {
      methodCode = classMatch[1].trim();
    }
    return `import java.util.*;\n\npublic class Main {\n    ${methodCode}\n\n    public static void main(String[] args) {\n        ${bugData.test_case};\n    }\n}`;
  }
  return userCode;
}

const rateLimits = new Map();

Bun.serve({
  port: process.env.PORT || 3001,
  async fetch(req, server) {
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
      const ip = server.requestIP(req)?.address || "127.0.0.1";
      const now = Date.now();
      const lastSubmitTime = rateLimits.get(ip) || 0;
      if (now - lastSubmitTime < 30000) {
        const waitTime = Math.ceil((30000 - (now - lastSubmitTime)) / 1000);
        return Response.json({ passed: false, status: 'error', stderr: `Rate limit exceeded. Please wait ${waitTime}s before submitting again.` }, { status: 429 });
      }
      rateLimits.set(ip, now);

      const { code, language, pid } = await req.json();
      if (!code || !language || !pid) {
        return Response.json({ passed: false, status: 'error', stderr: 'Missing required fields' }, { status: 400 });
      }
      
      try {
        const bugFilePath = path.join(import.meta.dir, `public/data/${language}-bugs.json`);
        const bugFile = Bun.file(bugFilePath);
        if (!(await bugFile.exists())) {
           return Response.json({ status: 'error', stderr: 'Language not supported' }, { status: 400 });
        }
        const bugs = await bugFile.json();
        const bugData = bugs.find(b => b.id === pid);
        if (!bugData) {
           return Response.json({ status: 'error', stderr: 'Bug not found' }, { status: 404 });
        }

        const langMap = {
          'python': 71,
          'c': 50,
          'cpp': 54,
          'java': 62
        };
        const languageId = langMap[language];

        // visible case
        const fullCode = buildProgram(code, bugData, language);
        const result = await runTestCase(fullCode, languageId, '', bugData.expected_output);
        
        const statusId = result.status?.id || 0;
        const stdout = result.stdout || '';
        const stderr = result.stderr || '';
        const compileOutput = result.compile_output || '';
        const time = result.time ? `${result.time}s` : '0.00s';
        
        if (statusId === 6) {
           return Response.json({ status: 'compilation_error', output: stderr || compileOutput, message: stderr || compileOutput || 'Compilation failed', time });
        }
        if (statusId >= 7 && statusId <= 12) {
           return Response.json({ status: 'wrong_answer', output: stderr, message: `Runtime Error:\n${stderr || 'Unknown error'}`, time });
        }
        if (statusId === 5) {
           return Response.json({ status: 'wrong_answer', output: '', message: 'Time Limit Exceeded', time });
        }
        
        const passed = statusId === 3 && stdout.trim() === (bugData.expected_output || '').trim();
        if (!passed) {
           return Response.json({ status: 'wrong_answer', output: stdout, message: `Wrong Answer\nExpected: ${bugData.expected_output}\nGot: ${stdout.trim()}`, time });
        }
        
        // hidden cases
        for (let i = 0; i < bugData.hidden_cases.length; i++) {
          const hc = bugData.hidden_cases[i];
          const hcCode = buildProgram(code, { ...bugData, test_case: hc.test_case }, language);
          const hcResult = await runTestCase(hcCode, languageId, '', hc.expected_output);
          
          const hcStatusId = hcResult.status?.id || 0;
          const hcStdout = hcResult.stdout || '';
          const hcPassed = hcStatusId === 3 && hcStdout.trim() === (hc.expected_output || '').trim();
          
          if (!hcPassed) {
            return Response.json({ status: 'wrong_answer', output: hcStdout, message: `Hidden test case ${i + 1} failed.\nExpected: ${hc.expected_output}\nGot: ${hcStdout.trim()}`, time: hcResult.time || '0.00s' });
          }
        }

        return Response.json({
          status: 'success',
          output: bugData.expected_output,
          message: `✅ All test cases passed!\n\nVisible: ${bugData.test_case} → ${bugData.expected_output}\nHidden: ${bugData.hidden_cases.length} test case(s) passed`,
          time
        });
      } catch (err) {
        return Response.json({ passed: false, status: 'error', stderr: `Failed to connect to Judge0: ${err.message}` }, { status: 502 });
      }
    }

    // Static files
    const filePath = path.join(import.meta.dir, "public", url.pathname === "/" ? "index.html" : url.pathname);
    const file = Bun.file(filePath);
    if (await file.exists()) return new Response(file);

    return new Response("Not found", { status: 404 });
  }
});

console.log(`🐞 Bug Bingo running at http://localhost:${process.env.PORT || 3001}`);