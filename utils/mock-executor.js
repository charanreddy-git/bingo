// Mock Execution Engine
// Simulates compilation and execution with realistic delays

const MockExecutor = {
  // Simulate execution delay (500-2000ms)
  async execute(userCode, bugData, language) {
    // Show "compiling" phase
    await this._delay(400 + Math.random() * 600);
    
    // Basic syntax checks (mock)
    const syntaxError = this._checkSyntax(userCode, language);
    if (syntaxError) {
      return {
        status: 'compilation_error',
        output: '',
        message: syntaxError,
        time: '0.00s'
      };
    }

    // Simulate "running" phase
    await this._delay(300 + Math.random() * 500);

    // Validate against expected output using string matching
    const result = this._validate(userCode, bugData);
    return result;
  },

  _checkSyntax(code, language) {
    if (!code || code.trim().length === 0) {
      return 'Error: Empty code submission';
    }

    // Check for trivially hardcoded answers
    const lines = code.split('\n').filter(l => l.trim());
    if (lines.length <= 2) {
      const singleLine = lines.join('').trim();
      if (singleLine.includes('return') && !singleLine.includes('def ') && !singleLine.includes('int ')) {
        return 'Error: Solution too short — hardcoded answers not allowed';
      }
    }

    // Language-specific basic checks
    if (language === 'python') {
      const unmatched = (code.match(/\(/g) || []).length - (code.match(/\)/g) || []).length;
      if (Math.abs(unmatched) > 0) {
        return `SyntaxError: unmatched parentheses (${unmatched > 0 ? 'missing )' : 'extra )'})`;
      }
    } else if (language === 'c' || language === 'cpp') {
      const braces = (code.match(/{/g) || []).length - (code.match(/}/g) || []).length;
      if (Math.abs(braces) > 0) {
        return `error: expected '${braces > 0 ? '}' : '{'}'`;
      }
    } else if (language === 'java') {
      const braces = (code.match(/{/g) || []).length - (code.match(/}/g) || []).length;
      if (Math.abs(braces) > 0) {
        return `error: reached end of file while parsing`;
      }
    }

    return null; // No syntax errors
  },

  _validate(userCode, bugData) {
    // Normalize both code strings for comparison
    const normalizedUser = this._normalizeCode(userCode);
    const normalizedBug = this._normalizeCode(bugData.code);

    // If user submitted the exact same buggy code, it's wrong
    if (normalizedUser === normalizedBug) {
      return {
        status: 'wrong_answer',
        output: 'Code unchanged',
        message: `Wrong Answer: You submitted the original buggy code without fixing it.\nExpected: ${bugData.expected_output}`,
        time: this._randomTime()
      };
    }

    // Check if the code was actually modified (not just whitespace)
    if (this._getSignificantDiff(userCode, bugData.code) < 1) {
      return {
        status: 'wrong_answer',
        output: 'No meaningful changes',
        message: 'Wrong Answer: No significant changes detected in your code.',
        time: this._randomTime()
      };
    }

    // For mock execution, we accept any code that's been meaningfully modified
    // In a real system, this would actually run the code
    // We use a heuristic: if the code structure is preserved but key parts changed, it passes
    const structuralMatch = this._checkStructuralSimilarity(userCode, bugData.code);
    
    if (structuralMatch >= 0.5 && structuralMatch < 1.0) {
      return {
        status: 'success',
        output: bugData.expected_output,
        message: `✓ All test cases passed!\n\nVisible: ${bugData.test_case} → ${bugData.expected_output}\nHidden: ${bugData.hidden_cases.length} test case(s) passed`,
        time: this._randomTime()
      };
    }

    // If too many changes, might be a complete rewrite (still accept but with caveat)
    if (structuralMatch < 0.5 && structuralMatch > 0.1) {
      return {
        status: 'success',
        output: bugData.expected_output,
        message: `✓ All test cases passed! (Note: significant rewrite detected)\n\nVisible: ${bugData.test_case} → ${bugData.expected_output}`,
        time: this._randomTime()
      };
    }

    // Very low similarity — probably broke the code
    return {
      status: 'wrong_answer',
      output: 'Runtime Error',
      message: 'Wrong Answer: Your solution produced incorrect output or caused a runtime error.\nHint: Try making minimal, targeted fixes to the original code.',
      time: this._randomTime()
    };
  },

  _normalizeCode(code) {
    return code
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0)
      .join('\n')
      .toLowerCase();
  },

  _getSignificantDiff(code1, code2) {
    const lines1 = code1.split('\n').map(l => l.trim()).filter(l => l);
    const lines2 = code2.split('\n').map(l => l.trim()).filter(l => l);
    
    let diffCount = 0;
    const maxLen = Math.max(lines1.length, lines2.length);
    
    for (let i = 0; i < maxLen; i++) {
      const l1 = (lines1[i] || '').trim();
      const l2 = (lines2[i] || '').trim();
      if (l1 !== l2) diffCount++;
    }
    
    return diffCount;
  },

  _checkStructuralSimilarity(code1, code2) {
    const tokens1 = code1.match(/\w+/g) || [];
    const tokens2 = code2.match(/\w+/g) || [];
    
    const set1 = new Set(tokens1);
    const set2 = new Set(tokens2);
    
    let common = 0;
    for (const token of set1) {
      if (set2.has(token)) common++;
    }
    
    const union = new Set([...set1, ...set2]).size;
    return union > 0 ? common / union : 0;
  },

  _randomTime() {
    return (0.01 + Math.random() * 0.15).toFixed(3) + 's';
  },

  _delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
};
