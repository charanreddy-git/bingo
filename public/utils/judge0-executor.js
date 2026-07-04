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

  // Execute code against Judge0 via wrapper API
  async execute(userCode, bugData, language) {
    const langConfig = LANGUAGES[language];
    const resp = await fetch(`${JUDGE0_API}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: userCode,
        language: language,
        language_id: langConfig.judge0Id,
        pid: bugData.id
      })
    });

    if (!resp.ok) {
      throw new Error(`Server error: ${resp.status}`);
    }

    return resp.json();
  }
};
