import { apiRequest, showToast } from './api.js';

export async function refreshDashboard() {
  try {
    const [statusRes, teamsRes, qRes] = await Promise.all([
      fetch('/api/contest_status').then((r) => r.json()),
      apiRequest('/api/admin/teams').then((r) => r.json()),
      apiRequest('/api/questions/manifest').then((r) => r.json()),
    ]);

    const now = Date.now();
    const start = statusRes.startTime;
    const end = start + statusRes.duration;
    let statusText = 'Waiting', isLive = false;
    if (start === 0) statusText = 'Not Configured';
    else if (now < start) statusText = 'Upcoming';
    else if (now >= end) statusText = 'Ended';
    else { statusText = 'LIVE NOW'; isLive = true; }

    document.getElementById('stat-status').textContent = statusText;
    document.getElementById('stat-status').style.color = isLive ? 'var(--success)' : 'var(--warning)';
    document.getElementById('status-indicator-dot').classList.toggle('active', isLive);
    document.getElementById('topbar-contest-status').textContent = statusText;
    document.getElementById('stat-start').textContent = start ? new Date(start).toLocaleString() : 'Not Set';
    document.getElementById('stat-duration').textContent = `${Math.round(statusRes.duration / 60000)} min`;
    document.getElementById('stat-rate').textContent = `${statusRes.rateLimit / 1000}s`;
    document.getElementById('stat-teams').textContent = teamsRes.total || 0;
    document.getElementById('stat-questions').textContent = qRes.length || 0;
  } catch (err) {
    showToast('Error refreshing data: ' + err.message, 'toast-err');
  }
}