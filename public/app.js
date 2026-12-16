import { Toast } from './utils/toast.js';
import { EditorManager } from './components/editor.js';
import { Game } from './components/game.js';
import './components/resizer.js';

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

const step1          = document.getElementById('landing-step-1');
const step2          = document.getElementById('landing-step-2');
const step3          = document.getElementById('landing-step-3');
const step4          = document.getElementById('landing-step-4');
const nextStepBtn    = document.getElementById('next-step-btn');
const backBtn        = document.getElementById('back-btn');
const showRegBtn     = document.getElementById('show-register-btn');
const backBtn2       = document.getElementById('back-btn-2');
const registerBtn    = document.getElementById('register-btn');
const enterNowBtn    = document.getElementById('enter-now-btn');
const clearRegBtn    = document.getElementById('clear-registration-btn');
const countdownEl    = document.getElementById('landing-countdown');
const countdownEl2   = document.getElementById('landing-countdown-2');

function showStep(n) {
  [step1, step2, step3, step4].forEach((el, i) => {
    if (el) el.style.display = (i + 1 === n) ? 'flex' : 'none';
  });
}

async function fetchContestConfig() {
  try {
    const res  = await fetch('/api/contest_status');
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
      durationEl.textContent = h > 0 ? `${h}h ${m > 0 ? m + 'm' : ''}`.trim() : `${m} Minutes`;
    }
  } catch (e) {
    console.error('Failed to fetch contest status:', e);
  }
}

let editorReady = null;
function ensureEditorReady() {
  if (!editorReady) {
    editorReady = EditorManager.init('monaco-container').catch(err => {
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
  const m = Math.floor((diff % 3600000)  / 60000).toString().padStart(2, '0');
  const s = Math.floor((diff % 60000)    / 1000).toString().padStart(2, '0');
  return d > 0 ? `${d}d ${h}:${m}:${s}` : `${h}:${m}:${s}`;
}

function isContestEnded(now = serverNow()) {
  return contestStartTime > 0 && contestDuration > 0 && now >= contestStartTime + contestDuration;
}

function updateCountdown() {
  if (countdownTimer) { clearTimeout(countdownTimer); countdownTimer = null; }
  const now  = serverNow();
  const labelEl  = document.getElementById('countdown-label');
  const labelEl2 = document.getElementById('countdown-label-2');
  if (!contestStartTime) {
    if (labelEl)  labelEl.textContent  = 'Contest Begins In';
    if (labelEl2) labelEl2.textContent = 'Contest Begins In';
    if(countdownEl)countdownEl.textContent='Not scheduled';
    if(countdownEl2)countdownEl2.textContent='Not scheduled';
    if(enterNowBtn)enterNowBtn.style.display='none';
    countdownTimer = setTimeout(updateCountdown,1000);return;
  }
  if (isContestEnded(now)) {
    if (labelEl)  labelEl.textContent  = 'Contest Has Ended';
    if (labelEl2) labelEl2.textContent = 'Contest Has Ended';
    if (countdownEl)  countdownEl.textContent  = '00:00:00';
    if (countdownEl2) countdownEl2.textContent = '00:00:00';
    if (enterNowBtn) {
      if (teamId) {
        enterNowBtn.style.display = 'block';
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
  const text = formatTime(diff);
  if (countdownEl)  countdownEl.textContent  = text;
  if (countdownEl2) countdownEl2.textContent = text;
  if (diff <= 0) {
    if (labelEl)  labelEl.textContent  = 'Contest is Live!';
    if (labelEl2) labelEl2.textContent = 'Contest is Live!';
    if (enterNowBtn) {
      enterNowBtn.style.display = 'block';
      if (!contestEntered) {
        enterNowBtn.textContent = 'Enter Contest Now';
        enterNowBtn.disabled = false;
      }
    }
    if (teamId && !contestEntered && !autoEnterAttempted) {
      autoEnterAttempted = true;
      contestEntered = true;
      _setLoadingState('Entering Contest...');
      enterContest(teamId, contestStartTime, contestDuration);
      return;
    }
    countdownTimer = setTimeout(updateCountdown, 1000);
    return;
  }
  if (labelEl)  labelEl.textContent  = 'Contest Begins In';
  if (labelEl2) labelEl2.textContent = 'Contest Begins In';
  if (enterNowBtn) enterNowBtn.style.display = 'none';
  countdownTimer = setTimeout(updateCountdown, 1000);
}

function _setLoadingState(msg) {
  if (nextStepBtn) { nextStepBtn.textContent = msg; nextStepBtn.disabled = true; }
  if (enterNowBtn) { enterNowBtn.textContent = msg; enterNowBtn.disabled = true; }
}

if (teamId) {
  showStep(4);
  const now = serverNow();
  if (contestStartTime > 0 && now >= contestStartTime && !isContestEnded(now)) {
    autoEnterAttempted = true;
    contestEntered = true;
    _setLoadingState('Entering Contest...');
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
  if (!teamId || contestEntered || !contestStartTime || serverNow()<contestStartTime) return;
  contestEntered = true;
  _setLoadingState('Entering Contest...');
  await enterContest(teamId, contestStartTime, contestDuration);
});

clearRegBtn?.addEventListener('click', () => {
  if (confirm('Clear your local registration? You cannot recover the same team without the original browser token.')) {
    localStorage.removeItem('team_id');
    localStorage.removeItem('team_name');
    teamId = null;
    contestEntered = false;
    autoEnterAttempted = false;
    showStep(1);
    if (nextStepBtn) { nextStepBtn.disabled = false; nextStepBtn.textContent = 'View Instructions & Register'; }
    if (registerBtn) { registerBtn.disabled = false; registerBtn.textContent = 'Register & Enter Contest'; }
    if (enterNowBtn) { enterNowBtn.style.display = 'none'; enterNowBtn.disabled = false; enterNowBtn.textContent = 'Enter Contest Now'; }
  }
});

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
      localStorage.setItem('team_name', name);
      if(data.recovery_code)prompt('Save this private recovery code somewhere safe. It restores your team on another browser.',data.recovery_code);
      teamId = data.team_id;
      autoEnterAttempted = false;
      registerBtn.disabled = false;
      registerBtn.textContent = 'Register & Enter Contest';
      const now = serverNow();
      if (contestStartTime > 0 && now >= contestStartTime && !isContestEnded(now)) {
        autoEnterAttempted = true;
        contestEntered = true;
        _setLoadingState('Entering Contest...');
        await enterContest(teamId, contestStartTime, contestDuration);
      } else {
        Toast.success('Successfully registered! Waiting for contest to start.');
        showStep(4);
        updateCountdown();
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

document.getElementById('recover-team-btn')?.addEventListener('click',async()=>{
  const code=prompt('Enter your private recovery code');if(!code)return;
  try{
    const res=await fetch('/api/team/recover',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({recovery_code:code.trim()})});
    const data=await res.json();if(!res.ok)throw Error(data.error);
    localStorage.setItem('team_id',data.team_id);localStorage.removeItem('team_name');location.reload();
  }catch(e){Toast.error(e.message||'Recovery failed');}
});
document.getElementById('recovery-code-btn')?.addEventListener('click',async()=>{
  if(!teamId||!confirm('Replace your old recovery code?'))return;
  try{
    const res=await fetch('/api/team/recovery-code',{method:'POST',headers:{Authorization:'Bearer '+teamId}});
    const data=await res.json();if(!res.ok)throw Error(data.error);
    prompt('Save this new private recovery code.',data.recovery_code);
  }catch(e){Toast.error(e.message||'Could not create recovery code');}
});
document.getElementById('team-name')?.addEventListener('keydown', e => {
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

document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    const gameEl = document.getElementById('game-screen');
    if (!gameEl || gameEl.style.display === 'none') return;
    if (document.getElementById('monaco-container')?.contains(document.activeElement)) return;
    e.preventDefault();
    Game.runCode();
  }
});

async function enterContest(teamId, startTime, duration) {
  try { await ensureEditorReady(); } catch { contestEntered=false; Toast.error("Editor failed to load. Refresh to retry."); return false; }
  const success = await Game.start(teamId, startTime, duration);
  if (!success) {
    contestEntered=false;
    showStep(4);
    if(nextStepBtn){nextStepBtn.disabled=false;nextStepBtn.textContent='View Instructions & Register';}
    if(enterNowBtn){enterNowBtn.textContent='Retry entering contest';enterNowBtn.disabled=false;enterNowBtn.style.display='block';}
    Toast.error('Failed to load contest data. Please refresh and try again.');
    return false;
  }
  if (configPollInterval) { clearInterval(configPollInterval); configPollInterval = null; }
  const landing = document.getElementById('landing-screen');
  const game    = document.getElementById('game-screen');
  landing.style.transition = 'opacity 0.3s ease';
  landing.style.opacity = '0';
  setTimeout(() => {
    landing.style.display = 'none';
    game.style.display = (Game.contestFinished && Game.correctAnswers.size === 25) ? 'flex' : 'grid';
    game.style.transition = 'opacity 0.3s ease';
    requestAnimationFrame(() => {
      game.style.opacity = '1';
      EditorManager.layout();
    });
  }, 300);
  return true;
}