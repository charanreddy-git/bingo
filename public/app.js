// Bug Bingo — Contest Application Entry Point

// ── Security guards ──────────────────────────────────────────────────────────
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('keydown', e => {
  if (e.key === 'F12' || e.keyCode === 123) e.preventDefault();
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && ['I','i','C','c','J','j'].includes(e.key)) e.preventDefault();
  if (e.metaKey && e.altKey && ['I','i','C','c','J','j'].includes(e.key)) e.preventDefault();
  if ((e.ctrlKey || e.metaKey) && ['U','u'].includes(e.key)) e.preventDefault();
});

// Restrict pasting inside the contest workspace
document.addEventListener('paste', e => {
  const gameScreen = document.getElementById('game-screen');
  if (gameScreen && gameScreen.style.display === 'grid') {
    e.preventDefault();
    Toast.warning('Pasting code is not allowed during the contest!');
  }
});

// ── Main App ─────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  let contestStartTime = 0;
  let contestDuration  = 0;
  let teamId = localStorage.getItem('team_id');
  let contestEntered = false;

  // ── DOM refs ────────────────────────────────────────────────────────────────
  const step1          = document.getElementById('landing-step-1');
  const step2          = document.getElementById('landing-step-2');
  const step3          = document.getElementById('landing-step-3');
  const step4          = document.getElementById('landing-step-4');
  const nextStepBtn    = document.getElementById('next-step-btn');       // Step 1 → 2
  const backBtn        = document.getElementById('back-btn');            // Step 2 → 1
  const showRegBtn     = document.getElementById('show-register-btn');   // Step 2 → 3
  const backBtn2       = document.getElementById('back-btn-2');          // Step 3 → 2
  const registerBtn    = document.getElementById('register-btn');        // Step 3 submit
  const enterNowBtn    = document.getElementById('enter-now-btn');       // Step 4 enter
  const clearRegBtn    = document.getElementById('clear-registration-btn'); // Step 4 clear
  const countdownEl    = document.getElementById('landing-countdown');
  const countdownEl2   = document.getElementById('landing-countdown-2');

  // ── Helper: show only one step ───────────────────────────────────────────
  function showStep(n) {
    [step1, step2, step3, step4].forEach((el, i) => {
      if (el) el.style.display = (i + 1 === n) ? 'flex' : 'none';
    });
  }

  // ── Fetch contest config ─────────────────────────────────────────────────
  try {
    const res  = await fetch('/api/contest_status');
    const data = await res.json();
    contestStartTime = data.startTime;
    contestDuration  = data.duration;
    window.CONTEST_RATE_LIMIT = data.rateLimit || 30000;

    const rateLimitEl = document.getElementById('rate-limit-display');
    if (rateLimitEl) rateLimitEl.textContent = Math.round(window.CONTEST_RATE_LIMIT / 1000);

    const durationEl = document.getElementById('duration-display');
    if (durationEl) {
      const totalMins = Math.floor(contestDuration / 60000);
      const h = Math.floor(totalMins / 60);
      const m = totalMins % 60;
      durationEl.textContent = h > 0
        ? `${h}h ${m > 0 ? m + 'm' : ''}`.trim()
        : `${m} Minutes`;
    }
  } catch (e) {
    console.error('Failed to fetch contest status:', e);
    Toast.error('Could not connect to server. Please refresh.');
  }

  // ── Countdown ticker ─────────────────────────────────────────────────────
  function formatTime(diff) {
    if (diff <= 0) return '00:00:00';
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000).toString().padStart(2, '0');
    const m = Math.floor((diff % 3600000)  / 60000).toString().padStart(2, '0');
    const s = Math.floor((diff % 60000)    / 1000).toString().padStart(2, '0');
    return d > 0 ? `${d}d ${h}:${m}:${s}` : `${h}:${m}:${s}`;
  }

  function updateCountdown() {
    const now  = Date.now();
    const diff = contestStartTime - now;
    const text = formatTime(diff);

    // Update both countdown displays (step 1 and step 4)
    if (countdownEl)  countdownEl.textContent  = text;
    if (countdownEl2) countdownEl2.textContent = text;

    if (diff <= 0) {
      // Contest is live
      const labelEl  = document.getElementById('countdown-label');
      const labelEl2 = document.getElementById('countdown-label-2');
      if (labelEl)  labelEl.textContent  = '🟢 Contest is Live!';
      if (labelEl2) labelEl2.textContent = '🟢 Contest is Live!';

      // Show enter button on step 4 for registered users
      if (enterNowBtn) enterNowBtn.style.display = 'block';

      // Auto-enter if registered and not yet entered
      if (teamId && !contestEntered) {
        contestEntered = true;
        _setLoadingState('Entering Contest...');
        enterContest(teamId, contestStartTime, contestDuration);
      }
      return; // stop ticking
    }

    setTimeout(updateCountdown, 1000);
  }

  function _setLoadingState(msg) {
    if (nextStepBtn) { nextStepBtn.textContent = msg; nextStepBtn.disabled = true; }
    if (enterNowBtn) { enterNowBtn.textContent = msg; enterNowBtn.disabled = true; }
  }

  // ── Initial state ────────────────────────────────────────────────────────
  if (teamId) {
    // Already registered: go straight to the waiting screen
    showStep(4);
    const now = Date.now();
    if (now >= contestStartTime && contestStartTime > 0) {
      // Contest already live — enter immediately
      contestEntered = true;
      _setLoadingState('Entering Contest...');
      enterContest(teamId, contestStartTime, contestDuration);
    }
  } else {
    showStep(1);
  }

  updateCountdown();

  // ── Navigation: Step 1 → 2 ──────────────────────────────────────────────
  nextStepBtn?.addEventListener('click', () => showStep(2));

  // ── Navigation: Step 2 → 1 ──────────────────────────────────────────────
  backBtn?.addEventListener('click', () => showStep(1));

  // ── Navigation: Step 2 → 3 ──────────────────────────────────────────────
  showRegBtn?.addEventListener('click', () => showStep(3));

  // ── Navigation: Step 3 → 2 ──────────────────────────────────────────────
  backBtn2?.addEventListener('click', () => showStep(2));

  // ── Enter contest (step 4, contest live) ────────────────────────────────
  enterNowBtn?.addEventListener('click', async () => {
    if (!teamId || contestEntered) return;
    contestEntered = true;
    _setLoadingState('Entering Contest...');
    await enterContest(teamId, contestStartTime, contestDuration);
  });

  // ── Clear registration (step 4) ─────────────────────────────────────────
  clearRegBtn?.addEventListener('click', () => {
    if (confirm('Are you sure you want to clear your registration? You will need to register again.')) {
      localStorage.removeItem('team_id');
      teamId = null;
      contestEntered = false;
      showStep(1);
      // Reset enter button in case contest went live
      if (enterNowBtn) { enterNowBtn.style.display = 'none'; enterNowBtn.disabled = false; enterNowBtn.textContent = 'Enter Contest Now'; }
    }
  });

  // ── Registration submit ──────────────────────────────────────────────────
  registerBtn?.addEventListener('click', async () => {
    const name = document.getElementById('team-name').value.trim();
    const lang = document.getElementById('team-language').value;
    if (!name) {
      Toast.error('Please enter a team name');
      document.getElementById('team-name').focus();
      return;
    }

    registerBtn.disabled = true;
    registerBtn.textContent = 'Registering...';

    try {
      const res  = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ team_name: name, language: lang }),
      });
      const data = await res.json();

      if (data.status === 'success') {
        localStorage.setItem('team_id', data.team_id);
        teamId = data.team_id;

        const now = Date.now();
        if (now >= contestStartTime && contestStartTime > 0) {
          // Contest already live — enter immediately
          contestEntered = true;
          _setLoadingState('Entering Contest...');
          await enterContest(teamId, contestStartTime, contestDuration);
        } else {
          // Not live yet — go to the waiting screen
          Toast.success('Successfully registered! Waiting for contest to start.');
          showStep(4);
          if (enterNowBtn) enterNowBtn.style.display = 'none';
        }
      } else {
        Toast.error(data.error || 'Registration failed. Please try again.');
        registerBtn.disabled = false;
        registerBtn.textContent = 'Register & Enter Contest';
      }
    } catch (e) {
      Toast.error('Connection failed. Please check your network and try again.');
      registerBtn.disabled = false;
      registerBtn.textContent = 'Register & Enter Contest';
    }
  });

  // ── Also allow Enter key to submit the registration form ────────────────
  document.getElementById('team-name')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') registerBtn?.click();
  });

  // ── Game screen setup ────────────────────────────────────────────────────
  await EditorManager.init('monaco-container');
  document.getElementById('run-btn')?.addEventListener('click', () => Game.runCode());
  document.getElementById('reset-btn')?.addEventListener('click', () => Game.resetCode());
  document.getElementById('detail-close')?.addEventListener('click', () => Game.closeDetail());

  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      Game.runCode();
    }
  });
});

// ── Enter contest transition ─────────────────────────────────────────────────
async function enterContest(teamId, startTime, duration) {
  const success = await Game.start(teamId, startTime, duration);

  if (!success) {
    // Failed to load — clear and reset to step 1
    localStorage.removeItem('team_id');
    const step1 = document.getElementById('landing-step-1');
    const step2 = document.getElementById('landing-step-2');
    const step3 = document.getElementById('landing-step-3');
    const step4 = document.getElementById('landing-step-4');
    [step2, step3, step4].forEach(el => { if (el) el.style.display = 'none'; });
    if (step1) step1.style.display = 'flex';
    const nextStepBtn = document.getElementById('next-step-btn');
    if (nextStepBtn) { nextStepBtn.textContent = 'View Instructions & Register'; nextStepBtn.disabled = false; }
    Toast.error('Failed to load contest data. Please refresh and try again.');
    return false;
  }

  // Request fullscreen
  if (document.documentElement.requestFullscreen) {
    document.documentElement.requestFullscreen().catch(() => {});
  }

  // Fade landing out, fade game in
  const landing = document.getElementById('landing-screen');
  const game    = document.getElementById('game-screen');

  landing.style.transition = 'opacity 0.3s ease';
  landing.style.opacity = '0';
  setTimeout(() => {
    landing.style.display = 'none';
    game.style.display = 'grid';
    game.style.transition = 'opacity 0.3s ease';
    requestAnimationFrame(() => {
      game.style.opacity = '1';
      EditorManager.layout();
    });
  }, 300);

  return true;
}
