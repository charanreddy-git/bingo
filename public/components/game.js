// Core Contest Logic
const Game = {
  // State
  teamId: null,
  currentLanguage: null,
  languageConfig: null,
  bugDataArray: [],
  gridIndices: [],
  completedCells: [],
  correctAnswers: new Set(),
  score: 0,
  contestStartTime: 0,
  contestDuration: 0,
  timerInterval: null,
  activeCellIndex: -1,
  lastSubmitTime: 0,
  contestFinished: false,

  async start(teamId, startTime, duration) {
    this.teamId = teamId;
    this.contestStartTime = startTime;
    this.contestDuration = duration;

    try {
      const res = await fetch(`/api/team_status?team_id=${teamId}`);
      if (!res.ok) return false;
      const data = await res.json();
      
      this.gridIndices = data.grid || [];
      this.correctAnswers = new Set(data.solved_bugs || []);
      this.score = data.score || 0;
      
      const langId = data.language;
      this.currentLanguage = langId;
      this.languageConfig = LANGUAGES[langId];

      const bugRes = await fetch(this.languageConfig.dataFile);
      const allBugs = await bugRes.json();
      this.bugDataArray = this.gridIndices.map(idx => allBugs[idx]);
    } catch (e) {
      Toast.error('Failed to load contest data');
      return false;
    }

    this.activeCellIndex = -1;
    this.completedCells = Array.from({ length: 5 }, () => Array(5).fill(false));
    
    // rebuild completedCells based on correctAnswers
    for(let r=0; r<5; r++) {
      for(let c=0; c<5; c++) {
        const idx = r * 5 + c;
        if(this.correctAnswers.has(this.gridIndices[idx])) {
          this.completedCells[r][c] = true;
        }
      }
    }

    this._buildGrid();
    this._updateScoreUI();
    this._updateMissionProgress();
    this._checkBingoUI();
    this._startTimer();

    EditorManager.setLanguage(this.languageConfig.monacoId);
    EditorManager.setValue(`// Select a bug from the grid to start debugging...\n// Language: ${this.languageConfig.name}`);

    // Reset UI
    document.getElementById('problem-title').textContent = 'Select a Bug';
    document.getElementById('problem-description').textContent = 'Choose a bug card to view its details.';
    document.getElementById('problem-meta').innerHTML = `<span>Language: ${this.languageConfig.name}</span><span>Bug: —</span>`;
    document.getElementById('problem-snippet').querySelector('code').textContent = '// Click a bug cell from the grid to see the buggy code here.\n// Your job: find and fix the bug in the editor →';
    document.getElementById('problem-test').innerHTML = '';
    document.getElementById('problem-expected').innerHTML = '';
    this.closeDetail();

    return true;
  },

  _buildGrid() {
    const grid = document.getElementById('bingo-grid');
    grid.innerHTML = '';

    for (let i = 0; i < 25; i++) {
      const row = Math.floor(i / 5);
      const col = i % 5;
      const pid = this.gridIndices[i];
      const cell = document.createElement('div');
      cell.className = 'grid-cell';
      cell.dataset.index = i;
      cell.dataset.row = row;
      cell.dataset.col = col;
      
      if(this.correctAnswers.has(pid)) {
        cell.classList.add('correct');
        cell.innerHTML = `<span class="cell-icon">✅</span><span class="cell-label">${i + 1}</span>`;
      } else {
        cell.innerHTML = `<span class="cell-icon">🐞</span><span class="cell-label">${i + 1}</span>`;
      }
      
      cell.addEventListener('click', () => this.selectCell(i));
      grid.appendChild(cell);
    }
  },

  selectCell(index) {
    if (this.contestFinished) {
      Toast.warning('Contest is finished!');
      return;
    }
    const pid = this.gridIndices[index];
    if (this.correctAnswers.has(pid)) return;

    this.activeCellIndex = index;
    const bug = this.bugDataArray[index];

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

    EditorManager.setValue(bug.code);
    EditorManager.focus();

    document.querySelectorAll('.grid-cell').forEach(c => c.classList.remove('active'));
    document.querySelector(`[data-index="${index}"]`)?.classList.add('active');

    document.getElementById('game-screen').classList.add('detail-open');
    requestAnimationFrame(() => EditorManager.layout());

    Toast.info(`Bug #${index + 1}: ${bug.title}`);
  },

  closeDetail() {
    document.getElementById('game-screen')?.classList.remove('detail-open');
    requestAnimationFrame(() => EditorManager.layout());
  },

  async runCode() {
    if (this.contestFinished) {
      Toast.warning('Contest is finished!');
      return;
    }
    if (this.activeCellIndex === -1) {
      Toast.warning('Select a bug cell first!');
      return;
    }
    const pid = this.gridIndices[this.activeCellIndex];
    if (this.correctAnswers.has(pid)) {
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

    const userCode = EditorManager.getValue();
    const runBtn = document.getElementById('run-btn');

    runBtn.disabled = true;
    runBtn.innerHTML = '<span class="spinner"></span> Submitting...';

    try {
      const res = await fetch('/api/judge/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: userCode,
          language: this.currentLanguage,
          language_id: this.languageConfig.judge0Id,
          pid: pid,
          team_id: this.teamId
        })
      });
      const result = await res.json();

      if (res.status === 429) {
        Toast.error(result.stderr || 'Rate limit exceeded.', 4000);
      } else if (res.status === 403) {
        Toast.error(result.stderr || 'Contest is not active.', 4000);
      } else if (result.status === 'compilation_error') {
        Toast.error('Compilation Error:\n' + result.message, 6000);
      } else if (result.status === 'wrong_answer') {
        Toast.error(result.message, 6000);
      } else if (result.status === 'success') {
        Toast.success(result.message || 'All test cases passed! 🎉', 4000);

        this.score = result.new_score;
        this._markCorrect(this.activeCellIndex, pid);
      } else {
        Toast.error(result.stderr || result.message || 'Submission failed.', 6000);
      }
    } catch (err) {
      Toast.error('Execution failed: ' + err.message, 6000);
    } finally {
      runBtn.disabled = false;
      runBtn.innerHTML = 'Submit';
    }
  },

  _markCorrect(index, pid) {
    this.correctAnswers.add(pid);
    const row = Math.floor(index / 5);
    const col = index % 5;
    this.completedCells[row][col] = true;
    
    this._updateScoreUI();
    this._updateMissionProgress();

    const cell = document.querySelector(`[data-index="${index}"]`);
    if (cell) {
      cell.classList.add('correct');
      cell.classList.remove('active');
      cell.innerHTML = `<span class="cell-icon">✅</span><span class="cell-label">${index + 1}</span>`;
    }
    this.activeCellIndex = -1;
    document.getElementById('active-bug').textContent = `Solved bug #${index + 1}. Pick the next challenge.`;
    
    if (typeof confetti === 'function') {
      const rect = cell ? cell.getBoundingClientRect() : null;
      if (rect) {
         const x = (rect.left + rect.width / 2) / window.innerWidth;
         const y = (rect.top + rect.height / 2) / window.innerHeight;
         confetti({ particleCount: 40, spread: 50, origin: { x, y } });
      } else {
         confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } });
      }
    }

    this._checkBingoUI();
  },

  _checkBingoUI() {
    const patterns = [
      ...Array.from({ length: 5 }, (_, r) => Array.from({ length: 5 }, (_, c) => [r, c])),
      ...Array.from({ length: 5 }, (_, c) => Array.from({ length: 5 }, (_, r) => [r, c])),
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
        if (typeof confetti === 'function') {
          confetti({ particleCount: 50, spread: 70, origin: { y: 0.5 } });
        }
      }
    }
  },

  _finishContest() {
    this.contestFinished = true;
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    document.getElementById('timer-value').textContent = "00:00";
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

  _updateScoreUI() {
    const el = document.getElementById('score-value');
    if (el) {
      el.textContent = this.score;
    }
  },

  _startTimer() {
    if (this.timerInterval) clearInterval(this.timerInterval);
    const endTime = this.contestStartTime + this.contestDuration;
    
    this.timerInterval = setInterval(() => {
      const now = Date.now();
      const diff = endTime - now;
      if (diff <= 0) {
        this._finishContest();
        return;
      }
      const m = Math.floor(diff / (1000 * 60)).toString().padStart(2, '0');
      const s = Math.floor((diff % (1000 * 60)) / 1000).toString().padStart(2, '0');
      document.getElementById('timer-value').textContent = `${m}:${s}`;
    }, 1000);
  },

  _escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }
};
