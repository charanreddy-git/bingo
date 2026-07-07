const JUDGE0_HOST = process.env.JUDGE0_HOST || "http://localhost:2358";
const RAPIDAPI_KEY = process.env.RAPIDAPI_KEY || "";
const RAPIDAPI_HOST = process.env.RAPIDAPI_HOST || "judge0-ce.p.rapidapi.com";

async function fetchWithTimeout(url, options, timeoutMs = 8000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    return response;
  } finally {
    clearTimeout(id);
  }
}

async function runTestCase(fullCode, languageId, stdin, expectedOutput, retries = 2) {
  const headers = { "Content-Type": "application/json" };
  if (RAPIDAPI_KEY) {
    headers["x-rapidapi-key"] = RAPIDAPI_KEY;
    headers["x-rapidapi-host"] = RAPIDAPI_HOST;
  }

  const body = {
    submissions: [
      {
        source_code: fullCode,
        language_id: parseInt(languageId),
        stdin: stdin || "",
        expected_output: expectedOutput || null,
        cpu_time_limit: 5,
        memory_limit: 128000,
      }
    ]
  };

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const startTime = Date.now();
      const createResp = await fetchWithTimeout(
        `${JUDGE0_HOST}/submissions/batch?base64_encoded=false`,
        { method: "POST", headers, body: JSON.stringify(body) },
        8000
      );

      if (!createResp.ok) {
        if (createResp.status >= 500 && attempt < retries) {
          await new Promise(r => setTimeout(r, 1000 * (attempt + 1)));
          continue;
        }
        throw new Error(`Judge0 API error: ${createResp.status} ${createResp.statusText}`);
      }

      const createData = await createResp.json();
      if (!createData || createData.length === 0 || !createData[0].token) {
        throw new Error("Invalid response from Judge0 batch creation");
      }
      const token = createData[0].token;

      let result;
      let delay = 200; // Exponential backoff starting at 200ms
      let polls = 0;
      const MAX_POLLS = 20; // ~35s max wait (200+400+800+1600+2000×16)
      while (true) {
        if (polls++ >= MAX_POLLS) {
          throw new Error("Judge timeout: submission took too long");
        }
        const getResp = await fetchWithTimeout(
          `${JUDGE0_HOST}/submissions/batch?tokens=${token}&base64_encoded=false`,
          { headers },
          8000
        );
        if (!getResp.ok) {
           if (getResp.status >= 500 && attempt < retries) throw new Error("Retry GET");
           throw new Error(`Judge0 API error on GET: ${getResp.status}`);
        }
        const getRespData = await getResp.json();
        result = getRespData.submissions[0];
        
        if (result.status && result.status.id > 2) {
          const latency = Date.now() - startTime;
          console.log(`[Judge0] Token: ${token}, Status: ${result.status.id}, Latency: ${latency}ms`);
          break;
        }
        
        await new Promise((r) => setTimeout(r, delay));
        delay = Math.min(delay * 2, 2000); // Cap at 2 seconds
      }
      return result;
    } catch (err) {
      if (attempt === retries) {
        console.error(`[Judge0] Final failure after ${retries} retries:`, err.message);
        throw new Error("judge unavailable");
      }
      await new Promise(r => setTimeout(r, 1000 * (attempt + 1)));
    }
  }
}

function buildProgram(userCode, bugData, language) {
  // Return the code as-is since the new format uses standard input for testing
  return userCode;
}

module.exports = { runTestCase, buildProgram, JUDGE0_HOST };
