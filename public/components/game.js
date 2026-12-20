// Core Contest Logic
import { LANGUAGES } from '../data/languages.js';
import { Toast } from '../utils/toast.js';
import { Modal } from '../utils/modal.js';
import { EditorManager } from './editor.js';

const BINGO_LETTERS = 'BINGO';

function cellCoord(index) {
  return `${BINGO_LETTERS[index % 5]}${Math.floor(index / 5) + 1}`;
}

export const Game = {
  teamId: null,
  teamName: null,
  currentLanguage: null,
  languageConfig: null,
  bugManifest: [],
  questionCache: {},
  gridIndices: [],
  completedCells: [],
  correctAnswers: new Set(),
  score: 0,
  contestStartTime: 0,
  contestDuration: 0,
  clockOffset: 0,
  timerInterval: null,
  statusPollInterval: null,

  _now() {
    return Date.now() + this.clockOffset;
  },
  activeCellIndex: -1,
  lastSubmitTime: 0,
  contestFinished: false,
  isSubmitting: false,
  selectionVersion: 0,
  isLoadingQuestion: false,

  async start(teamId, startTime, duration) {
    this.teamId = teamId;
    this.contestStartTime = startTime;
    this.contestDuration = duration;
    this.clockOffset = typeof window.CONTEST_CLOCK_OFFSET === 'number' ? window.CONTEST_CLOCK_OFFSET : 0;
    this.contestFinished = false;

    try {
      const res = await fetch('/api/team_status', { headers: { Authorization: 'Bearer ' + teamId } });
      if (!res.ok) return false;
      const data = await res.json();

      this.gridIndices = data.grid || [];
      this.correctAnswers = new Set(data.solved_bugs || []);
      this.score = data.score || 0;
      this.teamName = data.team_name || '—';
      if (data.team_name) {
        try { localStorage.setItem('team_name', this.teamName); } catch {}
      }

      const langId = data.language;
      this.currentLanguage = langId;
      this.languageConfig = LANGUAGES[langId];
      if (!this.languageConfig) throw new Error('Unsupported team language');
      try { localStorage.setItem('team_language', langId); } catch {}

      const manifestRes = await fetch(`/api/questions/manifest?language=${langId}`);
      if (!manifestRes.ok) throw new Error('Failed to load question manifest');
      this.bugManifest = await manifestRes.json();
      if (this.gridIndices.length !== 25 || this.gridIndices.some((id) => !this.bugManifest.some((q) => q.id === id))) {
        throw new Error('Contest grid is not ready');
      }
      this.questionCache = {};
    } catch {
      Toast.error('Failed to load contest data');
      return false;
    }

    this.activeCellIndex = -1;
    this.completedCells = Array.from({ length: 5 }, () => Array(5).fill(false));

    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const idx = r * 5 + c;
        if (this.correctAnswers.has(this.gridIndices[idx])) {
          this.completedCells[r][c] = true;
        }
      }
    }

    this._buildGrid();
    this._updateScoreUI();
    this._updateMissionProgress();

    const teamNameDisplay = document.getElementById('team-name-display');
    if (teamNameDisplay) teamNameDisplay.textContent = this.teamName;

    const teamLangBadge = document.getElementById('team-lang-badge');
    if (teamLangBadge) {
      teamLangBadge.textContent = this.languageConfig.name;
      teamLangBadge.style.display = 'inline-flex';
    }

    const editorLangPill = document.getElementById('editor-lang-pill');
    if (editorLangPill) {
      editorLangPill.textContent = this.languageConfig.name;
      editorLangPill.style.display = 'inline-flex';
    }

    EditorManager.setLanguage(this.languageConfig.monacoId);
    EditorManager.onChange(() => this.saveDraftDebounced());
    if (!this._unloadWired) {
      this._unloadWired = true;
      window.addEventListener('beforeunload', () => this.saveDraft());
    }
    EditorManager.setValue(`// Select a bug from the grid to start debugging...\n// Language: ${this.languageConfig.name}`);

    const problemTitle = document.getElementById('problem-title');
    if (problemTitle) problemTitle.textContent = 'Select a Bug';
    const problemDiff = document.getElementById('problem-difficulty');
    if (problemDiff) { problemDiff.textContent = ''; problemDiff.style.display = 'none'; }
    const problemDescription = document.getElementById('problem-description');
    if (problemDescription) {
      problemDescription.textContent = 'Choose a bug card to view its details.';
      if (!this._copyWired) {
        this._copyWired = true;
        problemDescription.addEventListener('click', async (e) => {
          const btn = e.target.closest('.copy-sample-btn');
          if (!btn) return;
          const text = btn.parentElement?.nextElementSibling?.textContent ?? '';
          try {
            await navigator.clipboard?.writeText(text);
            btn.textContent = 'Copied';
            setTimeout(() => { btn.textContent = 'Copy'; }, 1500);
          } catch {
            Toast.error('Clipboard unavailable');
          }
        });
      }
    }
    const problemMeta = document.getElementById('problem-meta');
    if (problemMeta) problemMeta.innerHTML = `<span>Language: ${this.languageConfig.name}</span><span>Cell: —</span>`;
    this._setVerdict('', 'neutral');

    document.getElementById('game-screen')?.classList.remove('contest-complete');
    this.clearCompilerOutput();
    this.closeDetail();
    this._checkBingoUI();
    if (!this.contestFinished) {
      this._startTimer();
    }

    return true;
  },

  _buildGrid() {
    const grid = document.getElementById('bingo-grid');
    grid.innerHTML = '';

    for (let i = 0; i < 25; i++) {
      const row = Math.floor(i / 5);
      const col = i % 5;
      const pid = this.gridIndices[i];
      const meta = this.bugManifest.find((q) => q.id === pid);
      const coord = cellCoord(i);
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'grid-cell';
      cell.dataset.index = i;
      cell.dataset.row = row;
      cell.dataset.col = col;
      const solved = this.correctAnswers.has(pid);
      cell.title = meta
        ? `${coord} · ${meta.title}${meta.difficulty ? ` (${meta.difficulty})` : ''}`
        : `${coord} · Bug #${i + 1}`;
      cell.setAttribute('aria-label', solved ? `${coord} Bug #${i + 1} (Solved)` : `${coord} Bug #${i + 1}`);
      if (solved) {
        cell.classList.add('correct');
        cell.setAttribute('aria-disabled', 'true');
      }
      cell.innerHTML = `<span class="cell-icon" aria-hidden="true">${solved ? '✓' : ''}</span><span class="cell-label">${i + 1}</span>`;
      cell.addEventListener('click', () => this.selectCell(i));
      grid.appendChild(cell);
    }
  },

  draftKey(pid) {
    return 'bingo:draft:' + this.teamId + ':' + this.contestStartTime + ':' + this.currentLanguage + ':' + pid;
  },
  saveDraft() {
    if (this._draftTimer) { clearTimeout(this._draftTimer); this._draftTimer = null; }
    if (this.activeCellIndex < 0 || !EditorManager.isReady()) return;
    try {
      localStorage.setItem(this.draftKey(this.gridIndices[this.activeCellIndex]), EditorManager.getValue());
    } catch {
      if (!this.draftWarning) {
        this.draftWarning = true;
        Toast.warning('Local draft storage unavailable');
      }
    }
  },
  saveDraftDebounced() {
    if (this._draftTimer) clearTimeout(this._draftTimer);
    this._draftTimer = setTimeout(() => this.saveDraft(), 400);
  },
  readDraft(pid, fallback) {
    try { return localStorage.getItem(this.draftKey(pid)) ?? fallback; }
    catch { return fallback; }
  },

  async selectCell(index) {
    if (this.contestFinished) {
      Toast.warning('Contest is finished!');
      return;
    }
    if (this.isSubmitting) {
      Toast.warning('Please wait for the current submission to finish.');
      return;
    }
    const pid = this.gridIndices[index];
    if (this.correctAnswers.has(pid)) return;

    this.saveDraft();
    this.clearCompilerOutput();
    const version = ++this.selectionVersion;
    this.isLoadingQuestion = true;
    this.activeCellIndex = -1;

    let bug = this.questionCache[pid];
    if (!bug) {
      document.getElementById('problem-title').textContent = 'Loading…';
      document.getElementById('problem-description').innerHTML = '';
      try {
        const res = await fetch(`/api/questions/${pid}?language=${this.currentLanguage}`);
        if (!res.ok) throw new Error(`Failed to load question ${pid}`);
        bug = await res.json();
        this.questionCache[pid] = bug;
      } catch {
        if (version === this.selectionVersion) {
          this.isLoadingQuestion = false;
          Toast.error('Failed to load question data.');
        }
        return;
      }
    }

    if (version !== this.selectionVersion) return;
    this.isLoadingQuestion = false;
    this.activeCellIndex = index;
    const coord = cellCoord(index);

    document.getElementById('problem-title').textContent = bug.title;
    const diffEl = document.getElementById('problem-difficulty');
    if (diffEl) {
      const diff = ['Easy', 'Medium', 'Hard'].includes(bug.difficulty) ? bug.difficulty : '';
      if (diff) {
        diffEl.textContent = diff;
        diffEl.className = `diff-badge diff-${diff}`;
        diffEl.style.display = 'inline-flex';
      } else {
        diffEl.style.display = 'none';
      }
    }

    const ps   = bug.problem_statement || '';
    const inf  = bug.input_format      || '';
    const outf = bug.output_format     || '';
    const cons = bug.constraints       || '';
    const si   = bug.sample_input      || '';
    const so   = bug.sample_output     || '';
    const expl = bug.explanation       || '';
    const note = bug.note              || '';

    const escapeHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    function section(heading, content) {
      if (!content) return '';
      return `<div class="problem-section"><h4>${heading}</h4><div class="problem-text">${escapeHtml(content)}</div></div>`;
    }

    const sampleBlock = (si || so)
      ? `<div class="problem-section problem-samples">
           ${si ? `<h4><span>Sample Input</span><button type="button" class="copy-sample-btn">Copy</button></h4><pre class="sample-block">${escapeHtml(si)}</pre>` : ''}
           ${so ? `<h4><span>Sample Output</span><button type="button" class="copy-sample-btn">Copy</button></h4><pre class="sample-block">${escapeHtml(so)}</pre>` : ''}
         </div>`
      : '';

    document.getElementById('problem-description').innerHTML = [
      section('Problem Statement', ps),
      section('Input Format',      inf),
      section('Output Format',     outf),
      section('Constraints',       cons),
      sampleBlock,
      section('Explanation', expl),
      section('Note',        note),
    ].filter(Boolean).join('');

    document.getElementById('problem-meta').innerHTML = `
      <span>Language: ${this.languageConfig.name}</span>
      <span>Cell: ${coord}</span>
      <span>Bug #${index + 1}</span>
    `;

    document.getElementById('active-bug').textContent = `Active: ${coord} · Bug #${index + 1}`;

    EditorManager.setValue(this.readDraft(pid, bug.code));
    EditorManager.focus();

    document.querySelectorAll('.grid-cell').forEach((c) => c.classList.remove('active'));
    document.querySelector(`[data-index="${index}"]`)?.classList.add('active');

    document.getElementById('reset-btn').style.display = 'inline-flex';
    document.getElementById('game-screen').classList.add('detail-open');
    requestAnimationFrame(() => EditorManager.layout());

    Toast.info(`${coord} · Bug #${index + 1} loaded`);
  },

  showCompilerOutput(output) {
    const panel = document.getElementById('compiler-output-panel');
    const body = document.getElementById('compiler-output-body');
    if (body) body.textContent = output;
    if (panel) panel.style.display = 'flex';
    requestAnimationFrame(() => EditorManager.layout());
  },

  clearCompilerOutput() {
    const panel = document.getElementById('compiler-output-panel');
    const body = document.getElementById('compiler-output-body');
    if (body) body.textContent = '';
    if (panel) panel.style.display = 'none';
    requestAnimationFrame(() => EditorManager.layout());
  },

  closeDetail() {
    this.clearCompilerOutput();
    document.getElementById('game-screen')?.classList.remove('detail-open');
    const resetBtn = document.getElementById('reset-btn');
    if (resetBtn) resetBtn.style.display = 'none';
    requestAnimationFrame(() => EditorManager.layout());
  },

  async resetCode() {
    if (this.contestFinished) return;
    if (this.activeCellIndex === -1) return;
    const pid = this.gridIndices[this.activeCellIndex];
    if (this.correctAnswers.has(pid)) return;

    const bug = this.questionCache[pid];
    if (!bug) return;
    const confirmed = await Modal.confirm({
      title: 'Reset Starter Code?',
      message: 'Your unsaved edits for this bug will be discarded and replaced with the original starter code.',
      confirmLabel: 'Reset Code',
      danger: true,
    });
    if (!confirmed) return;
    this.clearCompilerOutput();
    EditorManager.setValue(bug.code);
    Toast.info('Code reset to original starter version.');
  },

  _setVerdict(text, tone = 'neutral') {
    this._lastVerdict = { text, tone };
    const el = document.getElementById('submission-status');
    if (!el) return;
    el.textContent = text;
    el.className = text ? `submission-status status-${tone}` : 'submission-status';
  },

  _startCooldownTimer(rateLimitMs) {
    if (this.cooldownTimer) { clearInterval(this.cooldownTimer); this.cooldownTimer = null; }
    if (!rateLimitMs || !this.lastSubmitTime) return;
    const render = () => {
      const rem = Math.ceil((rateLimitMs - (Date.now() - this.lastSubmitTime)) / 1000);
      const el = document.getElementById('submission-status');
      if (!el) { clearInterval(this.cooldownTimer); this.cooldownTimer = null; return; }
      if (rem <= 0) {
        clearInterval(this.cooldownTimer);
        this.cooldownTimer = null;
        if (this._lastVerdict) {
          el.textContent = this._lastVerdict.text;
          el.className = this._lastVerdict.text ? `submission-status status-${this._lastVerdict.tone}` : 'submission-status';
        }
        return;
      }
      const prefix = this._lastVerdict?.text ? `${this._lastVerdict.text} · ` : '';
      el.textContent = `${prefix}Wait ${rem}s`;
    };
    render();
    this.cooldownTimer = setInterval(render, 1000);
  },

  async runCode() {
    if (this.isSubmitting || this.isLoadingQuestion) return;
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

    const userCode = EditorManager.getValue();
    if (!userCode.trim()) {
      Toast.warning('Code cannot be empty!');
      return;
    }
    this.saveDraft();

    const now = Date.now();
    const rateLimit = window.CONTEST_RATE_LIMIT || 30000;
    if (this.lastSubmitTime && (now - this.lastSubmitTime < rateLimit)) {
      const waitTime = Math.ceil((rateLimit - (now - this.lastSubmitTime)) / 1000);
      Toast.warning(`Submissions are rate-limited to once every ${rateLimit / 1000}s. Wait ${waitTime}s.`);
      return;
    }

    const cellIndex = this.activeCellIndex;
    const runBtn = document.getElementById('run-btn');

    runBtn.disabled = true;
    runBtn.innerHTML = '<span class="spinner"></span><span>Judging…</span>';
    this.isSubmitting = true;
    if (this.cooldownTimer) { clearInterval(this.cooldownTimer); this.cooldownTimer = null; }
    this._setVerdict('Judging…', 'pending');

    try {
      const res = await fetch('/api/judge/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + this.teamId },
        body: JSON.stringify({
          code: userCode,
          language: this.currentLanguage,
          language_id: this.languageConfig.judge0Id,
          pid: pid,
        }),
      });
      const result = await res.json();

      if (res.status !== 503 && res.status !== 403 && result.status !== 'judge_error') {
        this.lastSubmitTime = Date.now();
      }

      if (res.status === 429) {
        this.clearCompilerOutput();
        this._setVerdict('Cooldown active', 'warning');
        Toast.error(result.stderr || 'Rate limit exceeded.', 4000);
      } else if (res.status === 403) {
        this.clearCompilerOutput();
        this._setVerdict('Contest inactive', 'error');
        Toast.error(result.stderr || 'Contest is not active.', 4000);
      } else if (['compilation_error', 'wrong_answer', 'timeout', 'runtime_error', 'judge_error'].includes(result.status)) {
        const detail = typeof result.output === 'string' ? result.output.trim() : '';
        this._setVerdict(result.message || 'Judging failed', 'error');
        if (result.status === 'compilation_error' && detail) {
          this.showCompilerOutput(detail);
          const summary = detail.split(/\r?\n/).filter(Boolean).slice(0, 3).join('\n').slice(0, 240);
          Toast.error(`${result.message || 'Compilation Error'}\n${summary}`, 6000);
        } else {
          this.clearCompilerOutput();
          Toast.error(result.message || result.stderr || 'Judging failed', 4000);
        }
        if (res.status !== 503 && result.status !== 'judge_error') this._startCooldownTimer(rateLimit);
      } else if (result.status === 'success') {
        this.clearCompilerOutput();
        this._setVerdict('Accepted', 'success');
        this._startCooldownTimer(rateLimit);
        Toast.success('Accepted — cell claimed.', 4000);
        this.score = result.new_score;
        this._markCorrect(cellIndex, pid);
      } else if (result.status === 'queued') {
        this.clearCompilerOutput();
        this._setVerdict('Queued', 'pending');
        Toast.info(result.message || 'Submission queued for judging.', 6000);
      } else {
        this.clearCompilerOutput();
        this._setVerdict('Submission failed', 'error');
        Toast.error(result.stderr || result.message || 'Submission failed.', 6000);
      }
    } catch (err) {
      this._setVerdict('Network error', 'error');
      Toast.error('Execution failed: ' + err.message, 6000);
    } finally {
      this.isSubmitting = false;
      runBtn.disabled = this.contestFinished;
      runBtn.textContent = 'Submit';
    }
  },

  _markCorrect(index, pid) {
    this.correctAnswers.add(pid);
    const row = Math.floor(index / 5);
    const col = index % 5;
    const coord = cellCoord(index);
    this.completedCells[row][col] = true;

    this._updateScoreUI();
    this._updateMissionProgress();

    const cell = document.querySelector(`[data-index="${index}"]`);
    if (cell) {
      cell.classList.add('correct');
      cell.classList.remove('active');
      cell.setAttribute('aria-disabled', 'true');
      cell.setAttribute('aria-label', `${coord} Bug #${index + 1} (Solved)`);
      cell.innerHTML = `<span class="cell-icon" aria-hidden="true">✓</span><span class="cell-label">${index + 1}</span>`;
    }
    this.activeCellIndex = -1;
    const resetBtn = document.getElementById('reset-btn');
    if (resetBtn) resetBtn.style.display = 'none';
    document.getElementById('active-bug').textContent = `Solved ${coord} · Bug #${index + 1}. Select your next challenge.`;

    this._checkBingoUI();
    if (this.contestFinished) {
      this._updateFinishStats();
    }

    setTimeout(() => {
      if (this.activeCellIndex === -1 && !this.contestFinished) {
        this.closeDetail();
      }
    }, 1500);
  },

  _checkBingoUI() {
    const patterns = [
      ...Array.from({ length: 5 }, (_, r) => Array.from({ length: 5 }, (_, c) => [r, c])),
      ...Array.from({ length: 5 }, (_, c) => Array.from({ length: 5 }, (_, r) => [r, c])),
      [0, 1, 2, 3, 4].map((i) => [i, i]),
      [0, 1, 2, 3, 4].map((i) => [i, 4 - i]),
    ];

    const completedPatterns = patterns.filter((p) =>
      p.every(([r, c]) => this.completedCells[r][c])
    );
    const completedCount = completedPatterns.length;

    const lineIndices = new Set();
    completedPatterns.forEach((p) => p.forEach(([r, c]) => lineIndices.add(r * 5 + c)));
    document.querySelectorAll('#bingo-grid .grid-cell').forEach((el) => {
      el.classList.toggle('bingo-line-cell', lineIndices.has(Number(el.dataset.index)));
    });

    const linesCountEl = document.getElementById('lines-count');
    if (linesCountEl) {
      linesCountEl.textContent = completedCount >= 5 ? `${completedCount} lines ★` : `${completedCount} / 5`;
    }

    const letters = document.querySelectorAll('.bingo-letter');
    const currentLetters = Array.from(letters).filter((l) => l.classList.contains('completed')).length;

    if (completedCount > currentLetters) {
      for (let i = currentLetters; i < Math.min(completedCount, 5); i++) {
        letters[i].classList.add('completed');
      }
    }

    if (this.correctAnswers.size === 25 && !this.contestFinished) {
      this._finishContest();
      document.getElementById('game-screen')?.classList.add('contest-complete');
    }
  },

  _updateFinishStats() {
    let lines = 0;
    let diagonals = 0;
    for (let r = 0; r < 5; r++) {
      if (this.completedCells[r].every((x) => x)) lines++;
    }
    for (let c = 0; c < 5; c++) {
      let colSolved = true;
      for (let r = 0; r < 5; r++) {
        if (!this.completedCells[r][c]) colSolved = false;
      }
      if (colSolved) lines++;
    }
    let d1 = true;
    for (let i = 0; i < 5; i++) {
      if (!this.completedCells[i][i]) d1 = false;
    }
    if (d1) diagonals++;
    let d2 = true;
    for (let i = 0; i < 5; i++) {
      if (!this.completedCells[i][4 - i]) d2 = false;
    }
    if (d2) diagonals++;

    const finalTeam = document.getElementById('final-team');
    if (finalTeam) finalTeam.textContent = this.teamName || '—';
    const finalScore = document.getElementById('final-score');
    if (finalScore) finalScore.textContent = this.score;
    const finalLines = document.getElementById('final-lines');
    if (finalLines) finalLines.textContent = lines;
    const finalDiagonals = document.getElementById('final-diagonals');
    if (finalDiagonals) finalDiagonals.textContent = diagonals;
  },

  _finishContest() {
    if (this.contestFinished) return;
    this.contestFinished = true;
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    if (this.statusPollInterval) {
      clearInterval(this.statusPollInterval);
      this.statusPollInterval = null;
    }
    if (this.cooldownTimer) {
      clearInterval(this.cooldownTimer);
      this.cooldownTimer = null;
    }

    const timerPill = document.getElementById('timer-pill');
    if (timerPill) timerPill.classList.remove('is-warning', 'is-critical');

    const timerVal = document.getElementById('timer-value');
    if (timerVal) timerVal.textContent = '00:00';
    this._updateFinishStats();
    const overlay = document.getElementById('win-celebration');
    if (overlay) overlay.classList.add('active');
  },

  _updateMissionProgress() {
    const solved = this.correctAnswers.size;
    const solvedCount = document.getElementById('solved-count');
    if (solvedCount) solvedCount.textContent = `${solved} / 25`;
    const fill = document.getElementById('progress-bar-fill');
    if (fill) fill.style.width = `${Math.min(100, (solved / 25) * 100)}%`;
  },

  _updateScoreUI() {
    const el = document.getElementById('score-value');
    if (el) el.textContent = this.score;
  },

  _startTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    if (this.statusPollInterval) {
      clearInterval(this.statusPollInterval);
      this.statusPollInterval = null;
    }
    if (this.cooldownTimer) {
      clearInterval(this.cooldownTimer);
      this.cooldownTimer = null;
    }

    const tick = () => {
      const endTime = this.contestStartTime + this.contestDuration;
      const now = this._now();
      const diff = endTime - now;
      if (diff <= 0) {
        this._finishContest();
        return false;
      }
      const h = Math.floor(diff / (1000 * 60 * 60));
      const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)).toString().padStart(2, '0');
      const s = Math.floor((diff % (1000 * 60)) / 1000).toString().padStart(2, '0');
      const timerEl = document.getElementById('timer-value');
      if (timerEl) timerEl.textContent = h > 0 ? `${h}:${m}:${s}` : `${m}:${s}`;

      const timerPill = document.getElementById('timer-pill');
      if (timerPill) {
        timerPill.classList.toggle('is-critical', diff <= 3 * 60 * 1000);
        timerPill.classList.toggle('is-warning', diff > 3 * 60 * 1000 && diff <= 10 * 60 * 1000);
      }
      return true;
    };

    if (!tick()) return;

    this.statusPollInterval = setInterval(async () => {
      if (document.hidden || this.contestFinished) return;
      try {
        const res = await fetch('/api/contest_status');
        if (res.ok) {
          const data = await res.json();
          this.contestStartTime = data.startTime;
          this.contestDuration = data.duration;
          if (typeof data.serverTime === 'number') {
            this.clockOffset = data.serverTime - Date.now();
            window.CONTEST_CLOCK_OFFSET = this.clockOffset;
          }
          window.CONTEST_RATE_LIMIT = data.rateLimit || 30000;
        }
      } catch {
        // ignore transient polling errors
      }
    }, 30000);

    this.timerInterval = setInterval(tick, 1000);
  },
};
