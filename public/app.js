// Bug Bingo — Contest Application Entry Point

document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('keydown', e => {
  if (e.key === 'F12' || e.keyCode === 123) e.preventDefault();
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && ['I','i','C','c','J','j'].includes(e.key)) e.preventDefault();
  if (e.metaKey && e.altKey && ['I','i','C','c','J','j'].includes(e.key)) e.preventDefault();
  if ((e.ctrlKey || e.metaKey) && ['U','u'].includes(e.key)) e.preventDefault();
});

// Restrict pasting inside the contest workspace
document.addEventListener('paste', e => {
  if (document.getElementById('game-screen') && document.getElementById('game-screen').style.display === 'grid') {
    e.preventDefault();
    alert("Pasting code is not allowed during the contest!");
  }
});

// Prevent switching tabs/applications
document.addEventListener('visibilitychange', () => {
  if (document.hidden && document.getElementById('game-screen').style.display === 'grid') {
    alert("Warning: Switching tabs or minimizing the window is not allowed during the contest!");
  }
});

window.addEventListener('blur', () => {
  if (document.getElementById('game-screen').style.display === 'grid') {
    console.warn("Window lost focus. Please stay on the contest page.");
    // alert("Please stay on the contest page."); // Alert on blur can cause a loop, logging warning instead.
  }
});

document.addEventListener('DOMContentLoaded', async () => {
  let contestStartTime = 0;
  let contestDuration = 0;
  let teamId = localStorage.getItem('team_id');
  
  try {
    const res = await fetch('/api/contest_status');
    const data = await res.json();
    contestStartTime = data.startTime;
    contestDuration = data.duration;
    window.CONTEST_RATE_LIMIT = data.rateLimit || 30000;
    
    const rateLimitDisplay = document.getElementById('rate-limit-display');
    if (rateLimitDisplay) {
      rateLimitDisplay.textContent = Math.round(window.CONTEST_RATE_LIMIT / 1000);
    }
    
    // Update UI with dynamic duration
    const durationDisplay = document.getElementById('duration-display');
    if (durationDisplay) {
      const totalMinutes = Math.floor(contestDuration / (1000 * 60));
      const hours = Math.floor(totalMinutes / 60);
      const minutes = totalMinutes % 60;
      let displayStr = '';
      if (hours > 0) {
        displayStr += `${hours} Hour${hours > 1 ? 's' : ''}`;
      }
      if (minutes > 0) {
        if (hours > 0) displayStr += ' ';
        displayStr += `${minutes} Minute${minutes > 1 ? 's' : ''}`;
      }
      if (!displayStr) {
        displayStr = '0 Minutes';
      }
      durationDisplay.textContent = displayStr;
    }
  } catch(e) {
    console.error("Failed to fetch contest status");
  }

  const countdownEl = document.getElementById('landing-countdown');
  const btn = document.getElementById('show-register-btn');
  const form = document.getElementById('registration-form');
  const instructionsBox = document.getElementById('instructions-box');

  // Initial UI state
  if (teamId) {
    instructionsBox.style.display = 'none';
    form.style.display = 'none';
    btn.style.display = 'block';
    btn.textContent = "Registered. Waiting to start...";
    btn.disabled = true;
  } else {
    instructionsBox.style.display = 'block';
    form.style.display = 'none';
    btn.style.display = 'block';
    btn.textContent = "Proceed";
    btn.disabled = false;
  }

  const updateCountdown = () => {
    const now = Date.now();
    const diff = contestStartTime - now;
    if (diff <= 0) {
      countdownEl.textContent = "00:00:00";
      document.getElementById('countdown-label').textContent = "Contest is Live!";
      if (teamId) {
        btn.style.display = 'block';
        btn.textContent = "Entering Contest...";
        btn.disabled = true;
        enterContest(teamId, contestStartTime, contestDuration);
      }
      return;
    }
    
    const d = Math.floor(diff / (1000 * 60 * 60 * 24));
    const h = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)).toString().padStart(2, '0');
    const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)).toString().padStart(2, '0');
    const s = Math.floor((diff % (1000 * 60)) / 1000).toString().padStart(2, '0');
    
    if (d > 0) {
      countdownEl.textContent = `${d}d ${h}:${m}:${s}`;
    } else {
      countdownEl.textContent = `${h}:${m}:${s}`;
    }
    
    setTimeout(updateCountdown, 1000);
  };
  updateCountdown();

  btn.addEventListener('click', async () => {
    if (teamId) {
      const now = Date.now();
      if (now >= contestStartTime) {
        const success = await enterContest(teamId, contestStartTime, contestDuration);
        if (success) return;
      }
    } else {
      // User clicked Proceed
      instructionsBox.style.display = 'none';
      btn.style.display = 'none';
      form.style.display = 'flex';
    }
  });

  document.getElementById('register-btn').addEventListener('click', async () => {
    const name = document.getElementById('team-name').value.trim();
    const lang = document.getElementById('team-language').value;
    if (!name) {
      Toast.error("Please enter a team name");
      return;
    }
    
    try {
      const btnEl = document.getElementById('register-btn');
      btnEl.disabled = true;
      btnEl.textContent = "Registering...";
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ team_name: name, language: lang })
      });
      const data = await res.json();
      if (data.status === 'success') {
        localStorage.setItem('team_id', data.team_id);
        teamId = data.team_id;
        
        const now = Date.now();
        if (now >= contestStartTime) {
          await enterContest(teamId, contestStartTime, contestDuration);
        } else {
          Toast.success("Successfully registered!");
          form.style.display = 'none';
          btn.style.display = 'block';
          btn.textContent = "Registered. Waiting to start...";
          btn.disabled = true;
        }
      } else {
        Toast.error(data.error || "Registration failed");
        btnEl.disabled = false;
        btnEl.textContent = "Register & Enter Contest";
      }
    } catch (e) {
      Toast.error("Failed to connect");
      document.getElementById('register-btn').disabled = false;
      document.getElementById('register-btn').textContent = "Register & Enter Contest";
    }
  });

  await EditorManager.init('monaco-container');
  document.getElementById('run-btn').addEventListener('click', () => Game.runCode());
  const resetBtn = document.getElementById('reset-btn');
  if (resetBtn) resetBtn.addEventListener('click', () => Game.resetCode());
  document.getElementById('detail-close').addEventListener('click', () => Game.closeDetail());
  
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      Game.runCode();
    }
  });
});

async function enterContest(teamId, startTime, duration) {
  const success = await Game.start(teamId, startTime, duration);
  if (!success) {
    localStorage.removeItem('team_id');
    document.getElementById('show-register-btn').style.display = 'block';
    document.getElementById('registration-form').style.display = 'none';
    return false;
  }

  if (document.documentElement.requestFullscreen) {
    document.documentElement.requestFullscreen().catch(e => console.log('Fullscreen error:', e));
  }

  const landing = document.getElementById('landing-screen');
  const game = document.getElementById('game-screen');

  landing.style.opacity = '0';
  setTimeout(() => {
    landing.style.display = 'none';
    game.style.display = 'grid';
    requestAnimationFrame(() => {
      game.style.opacity = '1';
      EditorManager.layout();
    });
  }, 300);
  return true;
}
