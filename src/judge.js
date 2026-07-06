const JUDGE0_HOST = process.env.JUDGE0_HOST || "http://localhost:2358";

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
    }
  );
  if (!createResp.ok) throw new Error(`Judge0 API error: ${createResp.status}`);
  const { token } = await createResp.json();

  let result;
  while (true) {
    const getResp = await fetch(
      `${JUDGE0_HOST}/submissions/${token}?base64_encoded=false`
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
  // Return the code as-is since the new format uses standard input for testing
  return userCode;
}

module.exports = { runTestCase, buildProgram, JUDGE0_HOST };
