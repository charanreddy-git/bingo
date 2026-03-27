// Core Game Logic
const Game = {
  // State
  currentLanguage: null,
  languageConfig: null,
  bugDataArray: [],
  completedCells: [],
  correctAnswers: new Set(),
  score: 0,
  streak: 0,
  bestStreak: 0,
  startTime: 0,
  timerInterval: null,
  activeCellIndex: -1,
  completedPatterns: [],

  // Initialize game with selected language
  async start(langId) {
    this.currentLanguage = langId;
    this.languageConfig = LANGUAGES[langId];

    // Load bug data
    try {
      const resp = await fetch(this.languageConfig.dataFile);
      const data = await resp.json();
      this.bugDataArray = this._shuffle([...data]).slice(0, 25);
    } catch (e) {
      Toast.error('Failed to load problem data');
      return false;
    }

    // Reset state
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.activeCellIndex = -1;
    this.correctAnswers = new Set();
    this.completedCells = Array.from({ length: 5 }, () => Array(5).fill(false));
    this.completedPatterns = [];

    // Build grid
    this._buildGrid();
    this._updateScore(0);
    this._updateStreak(0);
    this._updateMissionProgress();
    this._startTimer();

    // Set editor language
    EditorManager.setLanguage(this.languageConfig.monacoId);
    EditorManager.setValue(`// Select a bug from the grid to start debugging...\n// Language: ${this.languageConfig.name}`);

    // Check Judge0 availability
    this._useJudge0 = false;
    try {
      const j0Available = await Judge0Executor.checkAvailability();
      this._useJudge0 = j0Available;
    } catch { /* ignore */ }

    // Reset UI
    document.getElementById('problem-title').textContent = 'Select a Bug';
    document.getElementById('problem-snippet').querySelector('code').textContent = '// Click a bug cell from the grid to see the buggy code here.\n// Your job: find and fix the bug in the editor \u2192';
    document.getElementById('problem-test').innerHTML = '';
    document.getElementById('problem-expected').innerHTML = '';
    document.getElementById('active-bug').textContent = 'Pick any bug to start';
    document.getElementById('console-output').textContent = `Ready. ${this._useJudge0 ? '🟢 Judge0 connected' : '🟡 Mock mode (Judge0 not available)'}\nPick a bug, fix it, and hit Run (Ctrl+Enter).\n`;
    document.querySelectorAll('.bingo-letter').forEach(l => l.classList.remove('completed'));

    return true;
  },

  _buildGrid() {
    const grid = document.getElementById('bingo-grid');
    grid.innerHTML = '';

    for (let i = 0; i < 25; i++) {
      const row = Math.floor(i / 5);
      const col = i % 5;
      const difficulty = this.bugDataArray[i]?.difficulty?.toLowerCase() || 'medium';
      const cell = document.createElement('div');
      cell.className = 'grid-cell';
      cell.dataset.index = i;
      cell.dataset.row = row;
      cell.dataset.col = col;
      cell.innerHTML = `
        <span class="cell-icon">🐞</span>
        <span class="cell-label">${i + 1}</span>
        <span class="cell-diff cell-diff-${difficulty}">${difficulty[0].toUpperCase()}</span>
      `;
      cell.addEventListener('click', () => this.selectCell(i));
      grid.appendChild(cell);
    }
  },

  selectCell(index) {
    if (this.correctAnswers.has(index)) return;

    this.activeCellIndex = index;
    const bug = this.bugDataArray[index];

    // Update problem panel — show code snippet
    document.getElementById('problem-title').textContent = bug.title;
    document.getElementById('problem-difficulty').textContent = bug.difficulty;
    document.getElementById('problem-difficulty').className = 'difficulty-badge diff-' + bug.difficulty.toLowerCase();
    document.getElementById('problem-snippet').querySelector('code').textContent = bug.code;
    document.getElementById('problem-test').innerHTML = `<strong>Test:</strong> <code>${this._escapeHtml(bug.test_case)}</code>`;
    document.getElementById('problem-expected').innerHTML = `<strong>Expected:</strong> <code>${this._escapeHtml(bug.expected_output)}</code>`;
    document.getElementById('active-bug').textContent = `Active: #${index + 1} ${bug.title}`;

    // Load code in editor
    EditorManager.setValue(bug.code);
    EditorManager.focus();

    // Highlight active cell
    document.querySelectorAll('.grid-cell').forEach(c => c.classList.remove('active'));
    document.querySelector(`[data-index="${index}"]`)?.classList.add('active');

    // Clear console
    document.getElementById('console-output').textContent = `Loaded: ${bug.title}\nFix the bug and press Run (Ctrl+Enter)\n`;

    Toast.info(`Bug #${index + 1}: ${bug.title}`);
  },

  async runCode() {
    if (this.activeCellIndex === -1) {
      Toast.warning('Select a bug cell first!');
      return;
    }
    if (this.correctAnswers.has(this.activeCellIndex)) {
      Toast.info('That bug is already solved. Pick a new one!');
      return;
    }

    const bug = this.bugDataArray[this.activeCellIndex];
    const userCode = EditorManager.getValue();
    const consoleEl = document.getElementById('console-output');
    const runBtn = document.getElementById('run-btn');

    // Disable button and show loading
    runBtn.disabled = true;
    runBtn.innerHTML = '<span class="spinner"></span> Running...';
    consoleEl.textContent = '⟳ Compiling...\n';

    try {
      let result;
      // Use Judge0 if available, otherwise use mock executor
      if (this._useJudge0) {
        consoleEl.textContent = '⟳ Sending to Judge0...\n';
        result = await Judge0Executor.execute(userCode, bug, this.currentLanguage);
      } else {
        consoleEl.textContent = '⟳ Compiling (mock)...\n';
        result = await MockExecutor.execute(userCode, bug, this.currentLanguage);
      }

      // Build console output
      let output = '';
      const timestamp = new Date().toLocaleTimeString();

      if (result.status === 'compilation_error') {
        output = `[${timestamp}] ✕ Compilation Error\n─────────────────────────────\n${result.message}\n`;
        this._updateStreak(0);
        Toast.error('Compilation Error');
      } else if (result.status === 'wrong_answer') {
        output = `[${timestamp}] ✕ Wrong Answer\n─────────────────────────────\n${result.message}\n\nExecution time: ${result.time}\n`;
        this._updateStreak(0);
        Toast.error('Wrong Answer — try again!');
      } else if (result.status === 'success') {
        output = `[${timestamp}] ✓ Accepted\n─────────────────────────────\n${result.message}\n\nExecution time: ${result.time}\n`;
        Toast.success('All test cases passed! 🎉');

        // Mark cell as correct
        const idx = this.activeCellIndex;
        const row = Math.floor(idx / 5);
        const col = idx % 5;
        this._markCorrect(row, col, idx);
        this._checkBingo();
      }

      consoleEl.textContent = output;
      consoleEl.scrollTop = consoleEl.scrollHeight;
    } catch (err) {
      consoleEl.textContent = `[Error] ${err.message}\n`;
      Toast.error('Execution failed');
    } finally {
      runBtn.disabled = false;
      runBtn.innerHTML = '▶ Run';
    }
  },

  _markCorrect(row, col, index) {
    this.correctAnswers.add(index);
    this.completedCells[row][col] = true;
    this._updateScore(100);
    this._updateStreak(this.streak + 1);
    this._updateMissionProgress();

    const cell = document.querySelector(`[data-index="${index}"]`);
    if (cell) {
      cell.classList.add('correct');
      cell.classList.remove('active');
      cell.innerHTML = `<span class="cell-icon">✓</span><span class="cell-label">${index + 1}</span>`;
    }
    this.activeCellIndex = -1;
    document.getElementById('active-bug').textContent = `Solved bug #${index + 1}. Pick the next challenge.`;

    // Confetti burst
    if (typeof confetti === 'function') {
      confetti({ particleCount: 80, spread: 60, origin: { y: 0.7 } });
    }
  },

  _checkBingo() {
    const patterns = [
      // Rows
      ...Array.from({ length: 5 }, (_, r) => Array.from({ length: 5 }, (_, c) => [r, c])),
      // Columns
      ...Array.from({ length: 5 }, (_, c) => Array.from({ length: 5 }, (_, r) => [r, c])),
      // Diagonals
      [0,1,2,3,4].map(i => [i, i]),
      [0,1,2,3,4].map(i => [i, 4 - i])
    ];

    const completedCount = patterns.filter(p =>
      p.every(([r, c]) => this.completedCells[r][c])
    ).length;

    const letters = document.querySelectorAll('.bingo-letter');
    const currentLetters = Array.from(letters).filter(l => l.classList.contains('completed')).length;

    if (completedCount > currentLetters) {
      for (let i = currentLetters; i < Math.min(completedCount, 5); i++) {
        letters[i].classList.add('completed');
        this._updateScore(200);
        if (typeof confetti === 'function') {
          confetti({ particleCount: 50, spread: 70, origin: { y: 0.5 } });
        }
      }
    }

    // Check for BINGO (all 5)
    if (Array.from(letters).every(l => l.classList.contains('completed'))) {
      setTimeout(() => this._showWin(), 500);
    }
  },

  _showWin() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }

    this._updateScore(1000);

    const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
    const mins = Math.floor(elapsed / 60).toString().padStart(2, '0');
    const secs = (elapsed % 60).toString().padStart(2, '0');

    document.getElementById('final-time').textContent = `${mins}:${secs}`;
    document.getElementById('final-score').textContent = this.score;
    document.getElementById('final-streak').textContent = `${this.bestStreak}x`;
    document.getElementById('win-celebration').classList.add('active');

    if (typeof confetti === 'function') {
      const end = Date.now() + 3000;
      const interval = setInterval(() => {
        if (Date.now() > end) return clearInterval(interval);
        confetti({ particleCount: 30, spread: 100, startVelocity: 30, origin: { x: Math.random(), y: Math.random() * 0.6 } });
      }, 200);
    }
  },

  _updateMissionProgress() {
    const solved = this.correctAnswers.size;
    const total = 25;
    const percent = Math.round((solved / total) * 100);

    const missionProgress = document.getElementById('mission-progress');
    if (missionProgress) missionProgress.textContent = `${solved}/${total}`;

    const solvedCount = document.getElementById('solved-count');
    if (solvedCount) solvedCount.textContent = `${solved} / ${total}`;

    const missionFill = document.getElementById('mission-fill');
    if (missionFill) missionFill.style.width = `${percent}%`;
  },

  _updateScore(points) {
    this.score += points;
    const el = document.getElementById('score-value');
    if (el) {
      el.textContent = this.score;
      el.classList.add('score-pop');
      setTimeout(() => el.classList.remove('score-pop'), 400);
    }
  },

  _updateStreak(nextStreak) {
    this.streak = nextStreak;
    this.bestStreak = Math.max(this.bestStreak, nextStreak);
    const el = document.getElementById('streak-value');
    if (el) {
      el.textContent = `${this.streak}x`;
      el.classList.add('score-pop');
      setTimeout(() => el.classList.remove('score-pop'), 300);
    }
  },

  _startTimer() {
    if (this.timerInterval) clearInterval(this.timerInterval);
    this.startTime = Date.now();
    const el = document.getElementById('timer-value');
    if (el) el.textContent = '00:00';
    this.timerInterval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
      const mins = Math.floor(elapsed / 60).toString().padStart(2, '0');
      const secs = (elapsed % 60).toString().padStart(2, '0');
      if (el) el.textContent = `${mins}:${secs}`;
    }, 1000);
  },

  reset() {
    if (this.timerInterval) clearInterval(this.timerInterval);
    document.getElementById('win-celebration').classList.remove('active');
    if (this.currentLanguage) this.start(this.currentLanguage);
  },

  exit() {
    if (this.timerInterval) clearInterval(this.timerInterval);
    document.getElementById('win-celebration').classList.remove('active');
    document.getElementById('language-select-screen').style.display = 'flex';
    document.getElementById('game-screen').style.display = 'none';
  },

  _shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  },

  _escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }
};
