// Judge0 Real Execution Engine
// Sends code to a locally hosted Judge0 instance via the wrapper API

const JUDGE0_API = '/api/judge'; // Wrapper endpoint on our server

const Judge0Executor = {
  // Whether Judge0 is available (checked on startup)
  _available: null,

  async checkAvailability() {
    try {
      const resp = await fetch('/api/judge/health', { signal: AbortSignal.timeout(3000) });
      const data = await resp.json();
      this._available = data.available === true;
    } catch {
      this._available = false;
    }
    return this._available;
  },

  isAvailable() {
    return this._available === true;
  },

  // Execute code against Judge0 via wrapper API
  async execute(userCode, bugData, language) {
    const langConfig = LANGUAGES[language];
    if (!langConfig || !langConfig.judge0Id) {
      throw new Error(`No Judge0 language ID configured for: ${language}`);
    }

    // Build the full program with test case embedded
    const fullCode = this._buildProgram(userCode, bugData, language);

    // ---- Test visible case ----
    const visibleResult = await this._submit(fullCode, langConfig.judge0Id, '', bugData.expected_output);
    
    if (visibleResult.status === 'compilation_error') {
      return {
        status: 'compilation_error',
        output: visibleResult.stderr || visibleResult.compile_output || '',
        message: visibleResult.stderr || visibleResult.compile_output || 'Compilation failed',
        time: visibleResult.time || '0.00s'
      };
    }

    if (visibleResult.status === 'runtime_error') {
      return {
        status: 'wrong_answer',
        output: visibleResult.stderr || '',
        message: `Runtime Error:\n${visibleResult.stderr || 'Unknown error'}`,
        time: visibleResult.time || '0.00s'
      };
    }

    if (!visibleResult.passed) {
      return {
        status: 'wrong_answer',
        output: visibleResult.stdout || '',
        message: `Wrong Answer\nExpected: ${bugData.expected_output}\nGot: ${(visibleResult.stdout || '').trim()}`,
        time: visibleResult.time || '0.00s'
      };
    }

    // ---- Test hidden cases ----
    for (let i = 0; i < bugData.hidden_cases.length; i++) {
      const hc = bugData.hidden_cases[i];
      const hcCode = this._buildProgram(userCode, { ...bugData, test_case: hc.test_case, expected_output: hc.expected_output }, language);
      const hcResult = await this._submit(hcCode, langConfig.judge0Id, '', hc.expected_output);

      if (!hcResult.passed) {
        return {
          status: 'wrong_answer',
          output: hcResult.stdout || '',
          message: `Hidden test case ${i + 1} failed.\nExpected: ${hc.expected_output}\nGot: ${(hcResult.stdout || '').trim()}`,
          time: hcResult.time || '0.00s'
        };
      }
    }

    // All passed!
    return {
      status: 'success',
      output: bugData.expected_output,
      message: `✅ All test cases passed!\n\nVisible: ${bugData.test_case} → ${bugData.expected_output}\nHidden: ${bugData.hidden_cases.length} test case(s) passed`,
      time: visibleResult.time || '0.00s'
    };
  },

  // Submit to wrapper API
  async _submit(code, languageId, stdin, expectedOutput) {
    const resp = await fetch(`${JUDGE0_API}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code,
        language_id: languageId,
        stdin: stdin || '',
        expected_output: expectedOutput
      })
    });

    if (!resp.ok) {
      throw new Error(`Judge0 API error: ${resp.status}`);
    }

    return resp.json();
  },

  // Build a complete runnable program from user code + test case
  _buildProgram(userCode, bugData, language) {
    if (language === 'python') {
      // Python: append the test call as print()
      const testExpr = bugData.test_case;
      return `${userCode}\n\nprint(${testExpr})`;
    }

    if (language === 'c') {
      // C: wrap in main() with the test case
      return `#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n#include <limits.h>\n\n${userCode}\n\nint main() {\n    ${bugData.test_case};\n    return 0;\n}`;
    }

    if (language === 'cpp') {
      // C++: wrap in main()
      return `#include <iostream>\n#include <vector>\n#include <string>\n#include <algorithm>\n#include <map>\n#include <unordered_map>\n#include <set>\n#include <stack>\n#include <climits>\nusing namespace std;\n\n${userCode}\n\nint main() {\n    ${bugData.test_case};\n    return 0;\n}`;
    }

    if (language === 'java') {
      // Java: wrap in Main class
      // Strip any class declaration from user code and re-wrap
      let methodCode = userCode;
      // Remove outer class wrapper if present
      const classMatch = methodCode.match(/public\s+class\s+Solution\s*\{([\s\S]*)\}/);
      if (classMatch) {
        methodCode = classMatch[1].trim();
      }
      return `import java.util.*;\n\npublic class Main {\n    ${methodCode}\n\n    public static void main(String[] args) {\n        ${bugData.test_case};\n    }\n}`;
    }

    // Fallback: just return the code as-is
    return userCode;
  }
};
