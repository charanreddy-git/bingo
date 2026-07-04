// Core Game Logic
const Game = {
  // State
  currentLanguage: null,
  languageConfig: null,
  bugDataArray: [],
  shuffledIndices: [],
  completedCells: [],
  correctAnswers: new Set(),
  score: 0,
  startTime: 0,
  timerInterval: null,
  activeCellIndex: -1,
  completedPatterns: [],
  lastSubmitTime: 0,

  // Initialize game with selected language
  async start(langId) {
    this.currentLanguage = langId;
    this.languageConfig = LANGUAGES[langId];

    // Load bug data
    try {
      const resp = await fetch(this.languageConfig.dataFile);
      const data = await resp.json();
      
      // Shuffle the index list once on game start
      this.shuffledIndices = this._shuffle([...Array(data.length).keys()]).slice(0, 25);
      this.bugDataArray = this.shuffledIndices.map(idx => data[idx]);
    } catch (e) {
      Toast.error('Failed to load problem data');
      return false;
    }

    // Reset state
    this.score = 0;
    this.activeCellIndex = -1;
    this.correctAnswers = new Set();
    this.completedCells = Array.from({ length: 5 }, () => Array(5).fill(false));
    this.completedPatterns = [];

    // Build grid
    this._buildGrid();
    this._updateScore(0);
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
    document.getElementById('problem-description').textContent = 'Choose a bug card to view its details.';
    document.getElementById('problem-meta').innerHTML = `<span>Language: ${this.languageConfig.name}</span><span>Bug: —</span>`;
    document.getElementById('problem-snippet').querySelector('code').textContent = '// Click a bug cell from the grid to see the buggy code here.\n// Your job: find and fix the bug in the editor \u2192';
    document.getElementById('problem-test').innerHTML = '';
    document.getElementById('problem-expected').innerHTML = '';
    document.querySelectorAll('.bingo-letter').forEach(l => l.classList.remove('completed'));
    this.closeDetail();

    return true;
  },

  async switchLanguage(langId) {
    if (this.currentLanguage === langId) return;
    this.currentLanguage = langId;
    this.languageConfig = LANGUAGES[langId];

    // Load bug data for the new language
    try {
      const resp = await fetch(this.languageConfig.dataFile);
      const data = await resp.json();
      
      // Use the exact same shuffled indices mapping to keep cells representing the same bugs
      this.bugDataArray = this.shuffledIndices.map(idx => data[idx]);
    } catch (e) {
      Toast.error('Failed to switch language dataset');
      return;
    }

    // Update Editor language setting
    EditorManager.setLanguage(this.languageConfig.monacoId);

    // If a bug is currently active, load its new translation in details panel & editor
    if (this.activeCellIndex !== -1) {
      const bug = this.bugDataArray[this.activeCellIndex];
      document.getElementById('problem-title').textContent = bug.title;
      document.getElementById('problem-description').textContent = bug.description || 'No description provided.';
      document.getElementById('problem-meta').innerHTML = `
        <span>Language: ${this.languageConfig.name}</span>
        <span>Bug #${this.activeCellIndex + 1}</span>
      `;
      document.getElementById('problem-snippet').querySelector('code').textContent = bug.code;
      document.getElementById('problem-test').innerHTML = `<strong>Test:</strong> <code>${this._escapeHtml(bug.test_case)}</code>`;
      document.getElementById('problem-expected').innerHTML = `<strong>Expected:</strong> <code>${this._escapeHtml(bug.expected_output)}</code>`;
      
      EditorManager.setValue(bug.code);
      EditorManager.focus();
    } else {
      EditorManager.setValue(`// Select a bug from the grid to start debugging...\n// Language: ${this.languageConfig.name}`);
    }

    // Refresh language switcher dropdown choice in top bar
    document.getElementById('lang-switcher').value = langId;
    
    // Recheck Judge0 status for new language executor wrapper
    this._useJudge0 = false;
    try {
      const j0Available = await Judge0Executor.checkAvailability();
      this._useJudge0 = j0Available;
    } catch { /* ignore */ }

    Toast.success(`Language changed to ${this.languageConfig.name}`);
  },

  _buildGrid() {
    const grid = document.getElementById('bingo-grid');
    grid.innerHTML = '';

    for (let i = 0; i < 25; i++) {
      const row = Math.floor(i / 5);
      const col = i % 5;
      const cell = document.createElement('div');
      cell.className = 'grid-cell';
      cell.dataset.index = i;
      cell.dataset.row = row;
      cell.dataset.col = col;
      cell.innerHTML = `
        <span class="cell-icon">🐞</span>
        <span class="cell-label">${i + 1}</span>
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
    document.getElementById('problem-description').textContent = bug.description || 'No description provided.';
    document.getElementById('problem-meta').innerHTML = `
      <span>Language: ${this.languageConfig.name}</span>
      <span>Bug #${index + 1}</span>
    `;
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
    document.getElementById('game-screen').classList.add('detail-open');
    requestAnimationFrame(() => EditorManager.layout());

    Toast.info(`Bug #${index + 1}: ${bug.title}`);
  },

  closeDetail() {
    document.getElementById('game-screen')?.classList.remove('detail-open');
    requestAnimationFrame(() => EditorManager.layout());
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

    const now = Date.now();
    if (this.lastSubmitTime && (now - this.lastSubmitTime < 30000)) {
      const waitTime = Math.ceil((30000 - (now - this.lastSubmitTime)) / 1000);
      Toast.warning(`You can submit only once every 30 seconds. Please wait ${waitTime}s.`);
      return;
    }
    this.lastSubmitTime = now;

    const bug = this.bugDataArray[this.activeCellIndex];
    const userCode = EditorManager.getValue();
    const runBtn = document.getElementById('run-btn');

    // Disable button and show loading
    runBtn.disabled = true;
    runBtn.innerHTML = '<span class="spinner"></span> Submitting...';

    try {
      let result;
      // Use Judge0 if available, otherwise use mock executor
      if (this._useJudge0) {
        result = await Judge0Executor.execute(userCode, bug, this.currentLanguage);
      } else {
        result = await MockExecutor.execute(userCode, bug, this.currentLanguage);
      }

      if (result.status === 'compilation_error') {
        Toast.error('Compilation Error:\n' + result.message, 6000);
      } else if (result.status === 'wrong_answer') {
        Toast.error(result.message, 6000);
      } else if (result.status === 'success') {
        Toast.success(result.message || 'All test cases passed! 🎉', 4000);

        // Mark cell as correct
        const idx = this.activeCellIndex;
        const row = Math.floor(idx / 5);
        const col = idx % 5;
        this._markCorrect(row, col, idx);
        
        // Cell celebration animation
        if (typeof confetti === 'function') {
          const cell = document.querySelector(`[data-index="${idx}"]`);
          if (cell) {
             const rect = cell.getBoundingClientRect();
             const x = (rect.left + rect.width / 2) / window.innerWidth;
             const y = (rect.top + rect.height / 2) / window.innerHeight;
             confetti({ particleCount: 40, spread: 50, origin: { x, y } });
          } else {
             confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } });
          }
        }

        this._checkBingo();
      }
    } catch (err) {
      Toast.error('Execution failed: ' + err.message, 6000);
    } finally {
      runBtn.disabled = false;
      runBtn.innerHTML = 'Submit';
    }
  },

  _markCorrect(row, col, index) {
    this.correctAnswers.add(index);
    this.completedCells[row][col] = true;
    this._updateScore(100);
    this._updateMissionProgress();

    const cell = document.querySelector(`[data-index="${index}"]`);
    if (cell) {
      cell.classList.add('correct');
      cell.classList.remove('active');
      cell.innerHTML = `<span class="cell-icon">✅</span><span class="cell-label">${index + 1}</span>`;
    }
    this.activeCellIndex = -1;
    document.getElementById('active-bug').textContent = `Solved bug #${index + 1}. Pick the next challenge.`;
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
        this._updateScore(50);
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

    this._updateScore(100);

    const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
    const mins = Math.floor(elapsed / 60).toString().padStart(2, '0');
    const secs = (elapsed % 60).toString().padStart(2, '0');

    document.getElementById('final-time').textContent = `${mins}:${secs}`;
    document.getElementById('final-score').textContent = this.score;
    document.getElementById('win-celebration').classList.add('active');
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
    this.closeDetail();
    
    // Reset selection screen states
    document.getElementById('start-contest-btn').setAttribute('disabled', 'true');
    document.getElementById('selected-lang-label').textContent = '—';
    document.querySelectorAll('.lang-card').forEach(c => c.classList.remove('selected'));
    document.getElementById('language-select-screen').style.opacity = '1';
    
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
