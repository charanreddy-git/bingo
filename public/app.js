import { Toast } from './utils/toast.js';
import { Modal } from './utils/modal.js';
import { EditorManager } from './components/editor.js';
import { Game } from './components/game.js';
import './components/resizer.js';
import { LANGUAGES } from './data/languages.js';

let contestStartTime = 0;
let contestDuration  = 0;
let clockOffset      = 0;
let teamId = localStorage.getItem('team_id');
let contestEntered = false;
let autoEnterAttempted = false;
let countdownTimer = null;

function serverNow() {
  return Date.now() + clockOffset;
}

const step1            = document.getElementById('landing-step-1');
const step2            = document.getElementById('landing-step-2');
const step3            = document.getElementById('landing-step-3');
const step4            = document.getElementById('landing-step-4');
const nextStepBtn      = document.getElementById('next-step-btn');
const backBtn          = document.getElementById('back-btn');
const showRegBtn       = document.getElementById('show-register-btn');
const backBtn2         = document.getElementById('back-btn-2');
const registerBtn      = document.getElementById('register-btn');
const enterNowBtn      = document.getElementById('enter-now-btn');
const clearRegBtn      = document.getElementById('clear-registration-btn');
const countdownEl      = document.getElementById('landing-countdown');
const countdownEl2     = document.getElementById('landing-countdown-2');
const statusPill       = document.getElementById('landing-status-pill');
const statusText       = document.getElementById('landing-status-text');
const lobbyTeamNameEl  = document.getElementById('lobby-team-name');
const lobbyTeamLangEl  = document.getElementById('lobby-team-lang');

function showStep(n) {
  [step1, step2, step3, step4].forEach((el, i) => {
    if (el) el.style.display = (i + 1 === n) ? 'flex' : 'none';
  });
}

function setStatusPill(phase, label) {
  if (!statusPill || !statusText) return;
  statusPill.className = `status-pill is-${phase}`;
  statusText.textContent = label;
}

function setCountdownText(el, text, isStatus = false) {
  if (!el) return;
  el.textContent = text;
  el.classList.toggle('is-status-text', isStatus);
}

function hydrateLobbyIdentity(name = null, lang = null) {
  const storedName = name || localStorage.getItem('team_name') || 'Registered Team';
  const storedLang = lang || localStorage.getItem('team_language') || '';
  if (lobbyTeamNameEl) lobbyTeamNameEl.textContent = storedName;
  if (lobbyTeamLangEl) {
    lobbyTeamLangEl.textContent = LANGUAGES[storedLang]?.name || (storedLang ? storedLang.toUpperCase() : '—');
  }
}

async function fetchTeamLobbyInfo() {
  if (!teamId) return;
  hydrateLobbyIdentity();
  try {
    const res = await fetch('/api/team_status', {
      headers: { Authorization: 'Bearer ' + teamId },
    });
    if (!res.ok) return;
    const data = await res.json();
    if (data.team_name) localStorage.setItem('team_name', data.team_name);
    if (data.language) localStorage.setItem('team_language', data.language);
    hydrateLobbyIdentity(data.team_name, data.language);
  } catch {
    // non-fatal on lobby screen
  }
}

async function fetchContestConfig() {
  try {
    const res = await fetch('/api/contest_status');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    contestStartTime = data.startTime;
    contestDuration  = data.duration;
    if (typeof data.serverTime === 'number') {
      clockOffset = data.serverTime - Date.now();
      window.CONTEST_CLOCK_OFFSET = clockOffset;
    }
    window.CONTEST_RATE_LIMIT = data.rateLimit || 30000;
    const rateLimitEl = document.getElementById('rate-limit-display');
    if (rateLimitEl) rateLimitEl.textContent = Math.round(window.CONTEST_RATE_LIMIT / 1000);
    const durationEl = document.getElementById('duration-display');
    if (durationEl) {
      const totalMins = Math.floor(contestDuration / 60000);
      const h = Math.floor(totalMins / 60);
      const m = totalMins % 60;
      durationEl.textContent = h > 0 ? `${h}h ${m > 0 ? m + 'm' : ''}`.trim() : `${m} min`;
    }
  } catch (e) {
    console.error('Failed to fetch contest status:', e);
  }
}

let editorReady = null;
function ensureEditorReady() {
  if (!editorReady) {
    editorReady = EditorManager.init('monaco-container').catch((err) => {
      editorReady = null;
      throw err;
    });
  }
  return editorReady;
}

await fetchContestConfig();
let configPollInterval = setInterval(() => {
  if (!document.hidden && !contestEntered) fetchContestConfig();
}, 15000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && !contestEntered) fetchContestConfig();
});

function formatTime(diff) {
  if (diff <= 0) return '00:00:00';
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000).toString().padStart(2, '0');
  const m = Math.floor((diff % 3600000) / 60000).toString().padStart(2, '0');
  const s = Math.floor((diff % 60000) / 1000).toString().padStart(2, '0');
  return d > 0 ? `${d}d ${h}:${m}:${s}` : `${h}:${m}:${s}`;
}

function isContestEnded(now = serverNow()) {
  return contestStartTime > 0 && contestDuration > 0 && now >= contestStartTime + contestDuration;
}

function updateCountdown() {
  if (countdownTimer) { clearTimeout(countdownTimer); countdownTimer = null; }
  const now = serverNow();
  const labelEl = document.getElementById('countdown-label');
  const labelEl2 = document.getElementById('countdown-label-2');
  const step4Heading = document.getElementById('step-4-heading');

  if (!contestStartTime) {
    if (labelEl)  labelEl.textContent  = 'Schedule Status';
    if (labelEl2) labelEl2.textContent = 'Schedule Status';
    setCountdownText(countdownEl, 'Not Scheduled', true);
    setCountdownText(countdownEl2, 'Not Scheduled', true);
    setStatusPill('unscheduled', 'Unscheduled');
    if (enterNowBtn) enterNowBtn.style.display = 'none';
    countdownTimer = setTimeout(updateCountdown, 1000);
    return;
  }

  if (isContestEnded(now)) {
    if (labelEl)  labelEl.textContent  = 'Contest Status';
    if (labelEl2) labelEl2.textContent = 'Contest Status';
    if (step4Heading) step4Heading.textContent = 'Contest Has Ended';
    setCountdownText(countdownEl, 'Contest Ended', true);
    setCountdownText(countdownEl2, 'Contest Ended', true);
    setStatusPill('ended', 'Ended');
    if (enterNowBtn) {
      if (teamId) {
        enterNowBtn.style.display = 'inline-flex';
        if (!contestEntered) {
          enterNowBtn.textContent = 'View Final Results';
          enterNowBtn.disabled = false;
        }
      } else {
        enterNowBtn.style.display = 'none';
      }
    }
    if (!contestEntered) countdownTimer = setTimeout(updateCountdown, 1000);
    return;
  }

  const diff = contestStartTime - now;
  if (diff <= 0) {
    const remaining = Math.max(0, contestStartTime + contestDuration - now);
    if (labelEl)  labelEl.textContent  = 'Time Remaining';
    if (labelEl2) labelEl2.textContent = 'Time Remaining';
    if (step4Heading) step4Heading.textContent = 'Contest Is Live';
    setCountdownText(countdownEl, formatTime(remaining), false);
    setCountdownText(countdownEl2, formatTime(remaining), false);
    setStatusPill('live', 'Live Now');
    if (enterNowBtn) {
      enterNowBtn.style.display = 'inline-flex';
      if (!contestEntered) {
        enterNowBtn.textContent = 'Enter Contest Now';
        enterNowBtn.disabled = false;
      }
    }
    if (teamId && !contestEntered && !autoEnterAttempted) {
      autoEnterAttempted = true;
      contestEntered = true;
      _setLoadingState('Entering Contest…');
      enterContest(teamId, contestStartTime, contestDuration);
      return;
    }
    countdownTimer = setTimeout(updateCountdown, 1000);
    return;
  }

  if (labelEl)  labelEl.textContent  = 'Contest Begins In';
  if (labelEl2) labelEl2.textContent = 'Contest Begins In';
  if (step4Heading) step4Heading.textContent = 'Ready for Contest';
  setCountdownText(countdownEl, formatTime(diff), false);
  setCountdownText(countdownEl2, formatTime(diff), false);
  setStatusPill('upcoming', 'Upcoming');
  if (enterNowBtn) enterNowBtn.style.display = 'none';
  countdownTimer = setTimeout(updateCountdown, 1000);
}

function _setLoadingState(msg) {
  if (nextStepBtn) { nextStepBtn.textContent = msg; nextStepBtn.disabled = true; }
  if (enterNowBtn) { enterNowBtn.textContent = msg; enterNowBtn.disabled = true; }
}

if (teamId) {
  showStep(4);
  fetchTeamLobbyInfo();
  const now = serverNow();
  if (contestStartTime > 0 && now >= contestStartTime && !isContestEnded(now)) {
    autoEnterAttempted = true;
    contestEntered = true;
    _setLoadingState('Entering Contest…');
    enterContest(teamId, contestStartTime, contestDuration);
  }
} else {
  showStep(1);
}

updateCountdown();

nextStepBtn?.addEventListener('click', () => showStep(2));
backBtn?.addEventListener('click', () => showStep(1));
showRegBtn?.addEventListener('click', () => showStep(3));
backBtn2?.addEventListener('click', () => showStep(2));

enterNowBtn?.addEventListener('click', async () => {
  if (!teamId || contestEntered || !contestStartTime || serverNow() < contestStartTime) return;
  contestEntered = true;
  _setLoadingState('Entering Contest…');
  await enterContest(teamId, contestStartTime, contestDuration);
});

clearRegBtn?.addEventListener('click', async () => {
  const confirmed = await Modal.confirm({
    title: 'Clear Local Registration?',
    message: 'This removes your saved session from this browser. You will need your private recovery code to restore this team.',
    confirmLabel: 'Clear Registration',
    danger: true,
  });
  if (!confirmed) return;

  localStorage.removeItem('team_id');
  localStorage.removeItem('team_name');
  localStorage.removeItem('team_language');
  teamId = null;
  contestEntered = false;
  autoEnterAttempted = false;
  showStep(1);
  if (nextStepBtn) { nextStepBtn.disabled = false; nextStepBtn.textContent = 'View Rules & Register'; }
  if (registerBtn) { registerBtn.disabled = false; registerBtn.textContent = 'Register Team'; }
  if (enterNowBtn) { enterNowBtn.style.display = 'none'; enterNowBtn.disabled = false; enterNowBtn.textContent = 'Enter Contest Now'; }
});

registerBtn?.addEventListener('click', async () => {
  const name = document.getElementById('team-name').value.trim();
  const lang = document.getElementById('team-language').value;
  if (!name) {
    Toast.error('Please enter a team name.');
    document.getElementById('team-name').focus();
    return;
  }
  registerBtn.disabled = true;
  registerBtn.textContent = 'Registering…';
  try {
    const res = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ team_name: name, language: lang }),
    });
    const data = await res.json();
    if (data.status === 'success') {
      localStorage.setItem('team_id', data.team_id);
      localStorage.setItem('team_name', name);
      localStorage.setItem('team_language', lang);
      hydrateLobbyIdentity(name, lang);
      if (data.recovery_code) {
        await Modal.recoveryCode({
          title: 'Save Your Recovery Code',
          message: 'Store this private code safely. It is shown only once and lets you restore your team on another browser.',
          code: data.recovery_code,
        });
      }
      teamId = data.team_id;
      autoEnterAttempted = false;
      registerBtn.disabled = false;
      registerBtn.textContent = 'Register Team';
      const now = serverNow();
      if (contestStartTime > 0 && now >= contestStartTime && !isContestEnded(now)) {
        autoEnterAttempted = true;
        contestEntered = true;
        _setLoadingState('Entering Contest…');
        await enterContest(teamId, contestStartTime, contestDuration);
      } else {
        Toast.success('Team registered. Waiting for contest start.');
        showStep(4);
        updateCountdown();
      }
    } else {
      Toast.error(data.error || 'Registration failed. Please try again.');
      registerBtn.disabled = false;
      registerBtn.textContent = 'Register Team';
    }
  } catch {
    Toast.error('Connection failed. Please check your network and try again.');
    registerBtn.disabled = false;
    registerBtn.textContent = 'Register Team';
  }
});

async function handleRecoverTeam() {
  const code = await Modal.prompt({
    title: 'Recover Team',
    message: 'Enter the private recovery code issued when your team registered.',
    label: 'Recovery Code',
    placeholder: 'Paste recovery code…',
    confirmLabel: 'Recover Team',
  });
  if (!code) return;
  try {
    const res = await fetch('/api/team/recover', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ recovery_code: code.trim() }),
    });
    const data = await res.json();
    if (!res.ok) throw Error(data.error || 'Recovery failed');
    localStorage.setItem('team_id', data.team_id);
    localStorage.removeItem('team_name');
    localStorage.removeItem('team_language');
    location.reload();
  } catch (e) {
    Toast.error(e.message || 'Recovery failed');
  }
}

document.getElementById('step1-recover-btn')?.addEventListener('click', handleRecoverTeam);
document.getElementById('recover-team-btn')?.addEventListener('click', handleRecoverTeam);

document.getElementById('recovery-code-btn')?.addEventListener('click', async () => {
  if (!teamId) return;
  const confirmed = await Modal.confirm({
    title: 'Generate New Recovery Code?',
    message: 'This immediately invalidates your previous recovery code.',
    confirmLabel: 'Generate New Code',
    danger: true,
  });
  if (!confirmed) return;
  try {
    const res = await fetch('/api/team/recovery-code', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + teamId },
    });
    const data = await res.json();
    if (!res.ok) throw Error(data.error || 'Could not create recovery code');
    await Modal.recoveryCode({
      title: 'New Recovery Code',
      message: 'Your previous recovery code has been revoked. Save this replacement code somewhere safe.',
      code: data.recovery_code,
    });
  } catch (e) {
    Toast.error(e.message || 'Could not create recovery code');
  }
});

document.getElementById('team-name')?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') registerBtn?.click();
});

document.getElementById('run-btn')?.addEventListener('click', () => Game.runCode());
document.getElementById('reset-btn')?.addEventListener('click', () => Game.resetCode());
document.getElementById('detail-close')?.addEventListener('click', () => Game.closeDetail());
document.getElementById('compiler-output-close')?.addEventListener('click', () => Game.clearCompilerOutput());

const fullscreenBtn = document.getElementById('fullscreen-btn');
fullscreenBtn?.addEventListener('click', () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
});
document.addEventListener('fullscreenchange', () => {
  if (fullscreenBtn) fullscreenBtn.textContent = document.fullscreenElement ? 'Exit Fullscreen' : 'Fullscreen';
});

document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    const gameEl = document.getElementById('game-screen');
    if (!gameEl || gameEl.style.display === 'none') return;
    if (document.getElementById('monaco-container')?.contains(document.activeElement)) return;
    e.preventDefault();
    Game.runCode();
  }
});

async function enterContest(teamId, startTime, duration) {
  try {
    await ensureEditorReady();
  } catch {
    contestEntered = false;
    Toast.error('Editor failed to load. Refresh to retry.');
    return false;
  }
  const success = await Game.start(teamId, startTime, duration);
  if (!success) {
    contestEntered = false;
    showStep(4);
    if (nextStepBtn) { nextStepBtn.disabled = false; nextStepBtn.textContent = 'View Rules & Register'; }
    if (enterNowBtn) { enterNowBtn.textContent = 'Retry Entering Contest'; enterNowBtn.disabled = false; enterNowBtn.style.display = 'inline-flex'; }
    Toast.error('Failed to load contest data. Please refresh and try again.');
    return false;
  }
  if (configPollInterval) { clearInterval(configPollInterval); configPollInterval = null; }
  const landing = document.getElementById('landing-screen');
  const game = document.getElementById('game-screen');
  landing.style.transition = 'opacity 0.25s ease';
  landing.style.opacity = '0';
  setTimeout(() => {
    landing.style.display = 'none';
    game.style.display = 'grid';
    game.style.transition = 'opacity 0.25s ease';
    requestAnimationFrame(() => {
      game.style.opacity = '1';
      EditorManager.layout();
    });
  }, 250);
  return true;
}
