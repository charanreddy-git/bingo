import { apiRequest, showToast, escHtml } from './api.js';
import { setContestLifecycle, gridState, gridDirty } from './state.js';

let lastRefreshTime = 0;
let lastJudgeHealth = { available: null, checkedAt: 0 };
let overviewTimer = null;
let wiredOverviewBtn = false;

export function stopOverviewTimer() {
  if (overviewTimer) {
    clearInterval(overviewTimer);
    overviewTimer = null;
  }
}

function formatDurationMs(ms) {
  if (ms <= 0) return '00:00';
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60).toString().padStart(2, '0');
  const s = (totalSec % 60).toString().padStart(2, '0');
  return h > 0 ? `${h}:${m}:${s}` : `${m}:${s}`;
}

function startOverviewCountdown(phase, start, duration, serverOffset) {
  stopOverviewTimer();
  const el = document.getElementById('overview-countdown');
  if (!el) return;
  if (phase === 'unscheduled') { el.textContent = 'Not scheduled'; return; }
  if (phase === 'ended') { el.textContent = 'Contest Ended'; return; }
  const tick = () => {
    const now = Date.now() + serverOffset;
    if (phase === 'upcoming') {
      const diff = start - now;
      el.textContent = diff > 0 ? `Starts in ${formatDurationMs(diff)}` : 'Starting…';
    } else {
      const diff = start + duration - now;
      el.textContent = diff > 0 ? `${formatDurationMs(diff)} remaining` : 'Contest Ended';
    }
  };
  tick();
  overviewTimer = setInterval(() => {
    if (!document.hidden && document.getElementById('panel-overview')?.classList.contains('active')) {
      tick();
    }
  }, 1000);
}

function renderReadiness(assignedCount, judgeOk, start) {
  const root = document.getElementById('readiness-list');
  if (!root) return;
  const items = [
    {
      label: `Grid Layout: ${assignedCount} / 25 slots assigned`,
      ok: assignedCount === 25,
      okText: 'Ready',
      warnText: 'Incomplete',
      tab: 'grid',
      actionLabel: 'Open Grid →',
    },
    {
      label: 'Judge0 Service',
      ok: judgeOk === true,
      okText: 'Reachable',
      warnText: judgeOk === false ? 'Unavailable' : 'Unknown',
      tab: null,
      actionLabel: null,
    },
    {
      label: start ? `Schedule: ${new Date(start).toLocaleString()}` : 'Schedule: Not configured',
      ok: start > 0,
      okText: 'Configured',
      warnText: 'Not set',
      tab: 'settings',
      actionLabel: 'Configure →',
    },
  ];
  const frag = document.createDocumentFragment();
  for (const item of items) {
    const row = document.createElement('div');
    row.className = 'readiness-item';
    const left = document.createElement('span');
    left.textContent = item.label;
    const right = document.createElement('div');
    right.style.cssText = 'display:flex;align-items:center;gap:10px;';
    const badge = document.createElement('span');
    badge.className = item.ok ? 'readiness-ok' : 'readiness-warn';
    badge.textContent = item.ok ? item.okText : item.warnText;
    right.appendChild(badge);
    if (!item.ok && item.tab) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-ide-danger';
      btn.style.cssText = 'padding:3px 9px;font-size:0.74rem;';
      btn.textContent = item.actionLabel;
      btn.onclick = async () => {
        const { switchTab } = await import('./app.js');
        switchTab(item.tab);
      };
      right.appendChild(btn);
    }
    row.append(left, right);
    frag.appendChild(row);
  }
  root.replaceChildren(frag);
}

function verdictTone(verdict) {
  const v = String(verdict || '').toLowerCase();
  if (v.includes('accept') || v === 'success' || v === 'ac') return 'is-ac';
  if (v.includes('queue') || v.includes('pending')) return 'is-pending';
  if (v.includes('time') || v.includes('limit') || v.includes('rate')) return 'is-warn';
  return 'is-err';
}

function renderRecentSubmissions(rows) {
  const el = document.getElementById('overview-recent-submissions');
  if (!el) return;
  if (!Array.isArray(rows) || rows.length === 0) {
    el.textContent = 'No submissions recorded yet for the active contest.';
    return;
  }
  const frag = document.createDocumentFragment();
  rows.slice(0, 8).forEach((s) => {
    const line = document.createElement('div');
    line.className = 'verdict-row';
    const left = document.createElement('div');
    left.className = 'verdict-left';

    const team = document.createElement('span');
    team.className = 'verdict-team';
    team.textContent = s.team_name || '—';

    const qid = document.createElement('span');
    qid.className = 'verdict-qid';
    qid.textContent = `Q#${Number(s.question_id)}`;

    const pill = document.createElement('span');
    pill.className = `verdict-pill ${verdictTone(s.verdict)}`;
    pill.textContent = s.verdict || 'Unknown';

    left.append(team, qid, pill);

    const right = document.createElement('span');
    right.className = 'verdict-time';
    right.textContent = s.created_at ? new Date(s.created_at).toLocaleTimeString() : '—';
    line.append(left, right);
    frag.appendChild(line);
  });
  el.replaceChildren(frag);
}

export async function refreshDashboard(force = true) {
  if (!wiredOverviewBtn) {
    wiredOverviewBtn = true;
    document.getElementById('refresh-overview-btn')?.addEventListener('click', () => refreshDashboard(true));
  }
  const nowMs = Date.now();
  if (!force && nowMs - lastRefreshTime < 5000) return;

  try {
    const checkHealth = force || nowMs - lastJudgeHealth.checkedAt > 15000;
    const [statusRes, teamsRes, qRes, gridRes, healthRes] = await Promise.all([
      fetch('/api/contest_status').then((r) => r.json()),
      apiRequest('/api/admin/teams').then((r) => r.json()),
      apiRequest('/api/questions/manifest').then((r) => r.json()),
      apiRequest('/api/admin/grid').then((r) => r.json()),
      checkHealth ? fetch('/api/judge/health').then((r) => r.json()).catch(() => ({ available: false })) : Promise.resolve(lastJudgeHealth),
    ]);

    if (checkHealth) {
      lastJudgeHealth = { available: Boolean(healthRes?.available), checkedAt: Date.now() };
    }
    lastRefreshTime = Date.now();

    const serverOffset = typeof statusRes.serverTime === 'number' ? (statusRes.serverTime - Date.now()) : 0;
    const now = Date.now() + serverOffset;
    const start = statusRes.startTime;
    const duration = statusRes.duration;
    const end = start + duration;
    let statusText = 'Waiting', isLive = false, phase = 'unscheduled';
    if (start === 0) { statusText = 'Not Configured'; phase = 'unscheduled'; }
    else if (now < start) { statusText = 'Upcoming'; phase = 'upcoming'; }
    else if (now >= end) { statusText = 'Ended'; phase = 'ended'; }
    else { statusText = 'LIVE NOW'; isLive = true; phase = 'live'; }

    setContestLifecycle({ phase, startTime: start, duration, serverOffset });

    document.getElementById('stat-status').textContent = statusText;
    document.getElementById('stat-status').style.color = isLive ? 'var(--success)' : 'var(--warning)';
    document.getElementById('status-indicator-dot').classList.toggle('active', isLive);
    document.getElementById('topbar-contest-status').textContent = statusText;
    document.getElementById('stat-start').textContent = start ? new Date(start).toLocaleString() : 'Not Set';
    document.getElementById('stat-duration').textContent = `${Math.round(duration / 60000)} min`;
    document.getElementById('stat-rate').textContent = `${statusRes.rateLimit / 1000}s`;
    document.getElementById('stat-teams').textContent = teamsRes.total || 0;
    document.getElementById('stat-questions').textContent = qRes.length || 0;

    const validMap = gridRes?.questions || {};
    const activeGrid = gridDirty ? gridState : (Array.isArray(gridRes?.grid) ? gridRes.grid : []);
    const assignedCount = activeGrid.filter((id) => Number.isInteger(id) && id >= 0 && Object.hasOwn(validMap, id)).length;

    renderReadiness(assignedCount, lastJudgeHealth.available, start);
    startOverviewCountdown(phase, start, duration, serverOffset);

    const refreshedEl = document.getElementById('overview-refreshed');
    if (refreshedEl) refreshedEl.textContent = `Last refreshed: ${new Date().toLocaleTimeString()}`;

    if (phase === 'live' || phase === 'ended') {
      const subs = await apiRequest('/api/admin/submissions').then((r) => r.json()).catch(() => []);
      renderRecentSubmissions(subs);
    } else {
      renderRecentSubmissions([]);
    }
  } catch (err) {
    showToast('Error refreshing data: ' + err.message, 'toast-err');
  }
}