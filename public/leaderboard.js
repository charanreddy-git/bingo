const leaderboardBody = document.getElementById('leaderboard-body');
const rowTemplate = document.getElementById('row-template');
const timerText = document.getElementById('timer-text');
const statusPill = document.getElementById('lb-status-pill');
const statusText = document.getElementById('lb-status-text');
const searchInput = document.getElementById('lb-search');
const langFilter = document.getElementById('lb-lang-filter');

const statTeams = document.getElementById('lb-stat-teams');
const statSolves = document.getElementById('lb-stat-solves');
const statTop = document.getElementById('lb-stat-top');
const statUpdated = document.getElementById('lb-stat-updated');

let currentData = [];
let contestStartTime = 0;
let contestDuration = 0;
let clockOffset = 0;
let leaderboardEtag = null;
let currentTeamName = localStorage.getItem('team_name') || null;
let lastFetchFailed = false;
let hasLoadedOnce = false;

function serverNow() {
  return Date.now() + clockOffset;
}

function setStatusPill(phase, label) {
  if (!statusPill || !statusText) return;
  statusPill.className = `status-pill is-${phase}`;
  statusText.textContent = label;
}

async function fetchContestStatus() {
  try {
    const res = await fetch('/api/contest_status');
    if (res.ok) {
      const data = await res.json();
      contestStartTime = data.startTime;
      contestDuration = data.duration;
      if (typeof data.serverTime === 'number') {
        clockOffset = data.serverTime - Date.now();
      }
      updateTimerDisplay();
    }
  } catch (e) {
    console.error('Failed to fetch contest status', e);
  }
}

async function fetchCurrentTeam() {
  const myTeamId = localStorage.getItem('team_id');
  if (!myTeamId) return;
  try {
    const res = await fetch('/api/team_status', {
      headers: { Authorization: 'Bearer ' + myTeamId },
    });
    if (res.ok) {
      const data = await res.json();
      if (data.team_name) {
        currentTeamName = data.team_name;
        localStorage.setItem('team_name', data.team_name);
        if (currentData.length > 0) renderLeaderboard(currentData, true);
      }
    } else if (res.status === 400 || res.status === 401 || res.status === 404) {
      currentTeamName = null;
      localStorage.removeItem('team_name');
    }
  } catch (e) {
    console.error('Failed to fetch team status', e);
  }
}

function updateTimerDisplay() {
  if (!contestStartTime) {
    timerText.textContent = 'Not scheduled';
    setStatusPill('unscheduled', 'Unscheduled');
    return;
  }
  const now = serverNow();
  let timeLeft = 0;
  let isLive = false;
  if (now < contestStartTime) {
    timeLeft = Math.floor((contestStartTime - now) / 1000);
    isLive = false;
    setStatusPill('upcoming', 'Upcoming');
  } else {
    const end = contestStartTime + contestDuration;
    const diff = Math.floor((end - now) / 1000);
    if (diff <= 0) {
      timerText.textContent = 'Ended';
      setStatusPill('ended', 'Ended');
      return;
    }
    timeLeft = diff;
    isLive = true;
    setStatusPill('live', 'Live');
  }
  const h = Math.floor(timeLeft / 3600);
  const m = Math.floor((timeLeft % 3600) / 60);
  const s = timeLeft % 60;
  let formatted = '';
  if (h > 0) formatted += h.toString().padStart(2, '0') + ':';
  formatted += `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  timerText.textContent = isLive ? formatted : `Starts in ${formatted}`;
}

function updateSummaryStats(data) {
  const totalTeams = Array.isArray(data) ? data.length : 0;
  let totalSolves = 0;
  let topScore = 0;
  if (Array.isArray(data)) {
    for (const row of data) {
      totalSolves += Number(row.solved || 0);
      const sc = Number(row.score || 0);
      if (sc > topScore) topScore = sc;
    }
  }
  if (statTeams) statTeams.textContent = String(totalTeams);
  if (statSolves) statSolves.textContent = String(totalSolves);
  if (statTop) statTop.textContent = String(topScore);
  if (statUpdated) statUpdated.textContent = new Date().toLocaleTimeString();
}

function showEmptyState(message) {
  const empty = document.createElement('div');
  empty.className = 'empty-state';
  empty.textContent = message;
  leaderboardBody.replaceChildren(empty);
}

function renderLeaderboard(data, force = false) {
  if (!Array.isArray(data) || data.length === 0) {
    currentData = [];
    updateSummaryStats([]);
    if (lastFetchFailed) {
      showEmptyState('Unable to reach leaderboard — retrying…');
    } else if (!contestStartTime) {
      showEmptyState('Waiting for contest to begin…');
    } else {
      showEmptyState('No teams have registered yet.');
    }
    return;
  }

  if (!force && !leaderboardEtag && JSON.stringify(data) === JSON.stringify(currentData)) return;
  currentData = data;
  updateSummaryStats(data);

  const query = (searchInput?.value || '').trim().toLowerCase();
  const lang = (langFilter?.value || '').toLowerCase();

  const indexed = data.map((team, index) => ({
    team,
    rank: team.rank || (index + 1),
  }));

  const filtered = indexed.filter(({ team }) => {
    const name = String(team.team_name || team.team || '').toLowerCase();
    const tLang = String(team.language || '').toLowerCase();
    if (query && !name.includes(query)) return false;
    if (lang && tLang !== lang) return false;
    return true;
  });

  if (filtered.length === 0) {
    showEmptyState('No teams match your filter.');
    return;
  }

  const frag = document.createDocumentFragment();
  filtered.forEach(({ team, rank }) => {
    const clone = rowTemplate.content.cloneNode(true);
    const rowDiv = clone.querySelector('.row');
    if (rank <= 3) rowDiv.classList.add(`rank-${rank}`);
    const teamName = team.team_name || team.team;
    const isMe = currentTeamName && teamName && teamName.toLowerCase() === currentTeamName.toLowerCase();
    if (isMe) {
      rowDiv.classList.add('current-user');
      const badge = document.createElement('span');
      badge.className = 'you-badge';
      badge.textContent = 'You';
      clone.querySelector('.team-name-row').appendChild(badge);
    }
    clone.querySelector('.rank-badge').textContent = rank;
    clone.querySelector('.team-name').textContent = teamName;
    clone.querySelector('.team-language').textContent = team.language;
    clone.querySelector('.score').textContent = team.score;
    clone.querySelector('.solved').textContent = team.solved || 0;
    clone.querySelector('.bingos').textContent = team.bingos || 0;
    frag.appendChild(clone);
  });
  leaderboardBody.replaceChildren(frag);
}

async function fetchLeaderboard() {
  try {
    const headers = leaderboardEtag ? { 'If-None-Match': leaderboardEtag } : undefined;
    const res = await fetch('/api/leaderboard', headers ? { headers } : undefined);
    if (res.status === 304) return;
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    lastFetchFailed = false;
    hasLoadedOnce = true;
    leaderboardEtag = res.headers.get('etag') || null;
    const data = await res.json();
    renderLeaderboard(data, true);
  } catch (e) {
    console.error('Failed to fetch leaderboard', e);
    lastFetchFailed = true;
    if (!hasLoadedOnce) showEmptyState('Unable to reach leaderboard — retrying…');
  }
}

searchInput?.addEventListener('input', () => renderLeaderboard(currentData, true));
langFilter?.addEventListener('change', () => renderLeaderboard(currentData, true));

setInterval(updateTimerDisplay, 1000);
fetchContestStatus();
fetchCurrentTeam();
fetchLeaderboard();
setInterval(() => { if (!document.hidden) fetchLeaderboard(); }, 10000);
setInterval(() => { if (!document.hidden) fetchContestStatus(); }, 15000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    fetchContestStatus();
    fetchLeaderboard();
  }
});
