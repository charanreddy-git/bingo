import { apiRequest, showToast, escHtml } from './api.js';
import { Modal } from '../utils/modal.js';
import { contestLifecycle } from './state.js';

let cachedTeams = [];
let teamsFilterTimer = null;

function syncTeamsLockState() {
  const archiveBtn = document.getElementById('archive-reset-btn');
  const noteEl = document.getElementById('teams-lock-note');
  const { phase, startTime } = contestLifecycle;
  if (archiveBtn) archiveBtn.disabled = phase !== 'ended';
  if (noteEl) {
    if (phase === 'ended') noteEl.textContent = 'Contest ended: archive & reset is available. Individual team reset is disabled.';
    else if (startTime > 0) noteEl.textContent = 'Archive & reset unlocks after the contest ends.';
    else noteEl.textContent = 'Archive & reset unlocks after an ended contest.';
  }
}

function renderTeamsTable() {
  const tbody = document.getElementById('teams-tbody');
  if (!tbody) return;
  const query = (document.getElementById('teams-search')?.value || '').trim().toLowerCase();
  const canResetTeam = contestLifecycle.startTime === 0;

  if (!cachedTeams.length) {
    tbody.innerHTML = '<tr><td colspan="7" style="color:var(--text-muted)">No teams registered yet.</td></tr>';
    return;
  }

  const filtered = cachedTeams
    .map((t, idx) => ({ ...t, rank: idx + 1 }))
    .filter((t) => !query || (t.team_name || '').toLowerCase().includes(query) || (t.language || '').toLowerCase().includes(query));

  if (!filtered.length) {
    tbody.innerHTML = '<tr><td colspan="7" style="color:var(--text-muted)">No matching teams.</td></tr>';
    return;
  }

  const frag = document.createDocumentFragment();
  for (const t of filtered) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td style="font-family:var(--font-mono);color:var(--text-secondary)">#${t.rank}</td>
      <td style="font-weight:600;color:var(--text-bright)">${escHtml(t.team_name)}</td>
      <td><span style="font-family:var(--font-mono);font-size:0.78rem;background:var(--bg-primary);padding:3px 8px;border:1px solid var(--border);border-radius:2px;">${escHtml(t.language)}</span></td>
      <td style="font-family:var(--font-mono);font-weight:600;color:var(--success)">${t.score}</td>
      <td style="font-family:var(--font-mono);">${t.solved} / 25</td>
      <td style="color:var(--text-secondary);font-size:0.8rem;">${t.last_submission ? new Date(t.last_submission).toLocaleTimeString() : '—'}</td>
      <td></td>
    `;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-ide-danger';
    btn.textContent = 'Reset';
    btn.disabled = !canResetTeam;
    if (!canResetTeam) btn.title = 'Available only before scheduling a contest';
    btn.onclick = () => resetTeamScore(t.team_name);
    tr.lastElementChild.appendChild(btn);
    frag.appendChild(tr);
  }
  tbody.replaceChildren(frag);
}

export async function loadTeams() {
  syncTeamsLockState();
  const tbody = document.getElementById('teams-tbody');
  tbody.innerHTML = '<tr><td colspan="7" style="color:var(--text-muted)">Loading teams…</td></tr>';
  try {
    const data = await apiRequest('/api/admin/teams').then((r) => r.json());
    cachedTeams = data.teams || [];
    renderTeamsTable();
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" style="color:var(--danger)">Error loading teams: ${escHtml(err.message)}</td></tr>`;
  }
}

async function resetTeamScore(teamName) {
  const confirmed = await Modal.confirm({
    title: 'Reset Team Progress?',
    message: `This will clear the score and solved history for "${teamName}". This action cannot be undone.`,
    confirmLabel: 'Reset Team',
    danger: true,
  });
  if (!confirmed) return;
  try {
    const res = await apiRequest('/api/admin/teams/reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ team_name: teamName }),
    }).then((r) => r.json());
    if (res.success) {
      showToast(`Team ${teamName} reset successfully`, 'toast-ok');
      await loadTeams();
      const { refreshDashboard } = await import('./overview.js');
      refreshDashboard(true);
    } else {
      throw new Error(res.error);
    }
  } catch (err) {
    showToast('Reset failed: ' + err.message, 'toast-err');
  }
}

async function downloadJson(url, name) {
  try {
    const res = await apiRequest(url), data = await res.json();
    if (!res.ok) throw Error(data.error);
    const link = document.createElement('a'), objectUrl = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    link.href = objectUrl; link.download = name; link.click();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  } catch (e) { showToast(e.message, 'toast-err'); }
}

export function wireTeamsUI() {
  document.getElementById('teams-search')?.addEventListener('input', () => {
    if (teamsFilterTimer) clearTimeout(teamsFilterTimer);
    teamsFilterTimer = setTimeout(renderTeamsTable, 150);
  });
  document.getElementById('download-archives-btn')?.addEventListener('click', () => downloadJson('/api/admin/contest/archives', 'bingo-archives.json'));
  document.getElementById('download-submissions-btn')?.addEventListener('click', () => downloadJson('/api/admin/submissions', 'bingo-recent-submissions.json'));
  document.getElementById('archive-reset-btn')?.addEventListener('click', async (e) => {
    const confirmation = await Modal.prompt({
      title: 'Archive & Reset Contest',
      message: 'This archives final standings and clears scores for every team. Questions and team accounts are kept.',
      label: 'Type RESET CONTEST to confirm',
      placeholder: 'RESET CONTEST',
      confirmLabel: 'Archive & Reset',
      danger: true,
      expectedText: 'RESET CONTEST',
    });
    if (confirmation !== 'RESET CONTEST') return;
    e.target.disabled = true;
    try {
      const res = await apiRequest('/api/admin/contest/reset', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ confirm: 'RESET CONTEST' }) });
      const data = await res.json();
      if (!res.ok) throw Error(data.error);
      showToast('Contest archived. Scores reset.', 'toast-ok');
      const { refreshDashboard } = await import('./overview.js');
      await refreshDashboard(true);
      await loadTeams();
    } catch (err) {
      showToast(err.message, 'toast-err');
    } finally {
      syncTeamsLockState();
    }
  });
}
