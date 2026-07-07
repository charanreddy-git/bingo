// Bug Bingo — Contest Application Entry Point

document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('keydown', e => {
  if (e.key === 'F12' || e.keyCode === 123) e.preventDefault();
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && ['I','i','C','c','J','j'].includes(e.key)) e.preventDefault();
  if (e.metaKey && e.altKey && ['I','i','C','c','J','j'].includes(e.key)) e.preventDefault();
  if ((e.ctrlKey || e.metaKey) && ['U','u'].includes(e.key)) e.preventDefault();
});

// Restrict pasting
document.addEventListener('paste', e => {
  e.preventDefault();
  alert("Pasting code is not allowed during the contest!");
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
  } catch(e) {
    console.error("Failed to fetch contest status");
  }

  const countdownEl = document.getElementById('landing-countdown');
  const btn = document.getElementById('show-register-btn');
  const form = document.getElementById('registration-form');

  const updateCountdown = () => {
    const now = Date.now();
    const diff = contestStartTime - now;
    if (diff <= 0) {
      countdownEl.textContent = "00:00:00";
      document.getElementById('countdown-label').textContent = "Contest is Live!";
      btn.textContent = "Register / Enter Contest";
      btn.disabled = false;
      return;
    }
    const h = Math.floor(diff / (1000 * 60 * 60)).toString().padStart(2, '0');
    const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)).toString().padStart(2, '0');
    const s = Math.floor((diff % (1000 * 60)) / 1000).toString().padStart(2, '0');
    countdownEl.textContent = `${h}:${m}:${s}`;
    setTimeout(updateCountdown, 1000); // 1s tick is sufficient for a seconds-resolution display
  };
  updateCountdown();

  btn.addEventListener('click', async () => {
    if (teamId) {
      // Check if team is valid and try to enter
      const success = await enterContest(teamId, contestStartTime, contestDuration);
      if (success) return;
    }
    btn.style.display = 'none';
    form.style.display = 'flex';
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
        await enterContest(teamId, contestStartTime, contestDuration);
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
