import { apiRequest, showToast, escHtml } from './api.js';

export async function loadTeams() {
  const tbody = document.getElementById('teams-tbody');
  tbody.innerHTML = '<tr><td colspan="7" style="color:var(--text-muted)">Loading teams…</td></tr>';
  try {
    const data = await apiRequest('/api/admin/teams').then((r) => r.json());
    if (!data.teams || data.teams.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" style="color:var(--text-muted)">No teams registered yet.</td></tr>';
      return;
    }
    tbody.innerHTML = data.teams.map((t, idx) => `
      <tr>
        <td style="font-family:var(--font-mono);color:var(--text-secondary)">#${idx + 1}</td>
        <td style="font-weight:600;color:var(--text-bright)">${escHtml(t.team_name)}</td>
        <td><span style="font-family:var(--font-mono);font-size:0.78rem;background:var(--bg-primary);padding:3px 8px;border:1px solid var(--border);border-radius:2px;">${escHtml(t.language)}</span></td>
        <td style="font-family:var(--font-mono);font-weight:600;color:var(--success)">${t.score}</td>
        <td style="font-family:var(--font-mono);">${t.solved} / 25</td>
        <td style="color:var(--text-secondary);font-size:0.8rem;">${t.last_submission ? new Date(t.last_submission).toLocaleTimeString() : '—'}</td>
        <td><button class="btn-ide-danger" data-reset-index="${idx}">Reset</button></td>
      </tr>
    `).join('');
    tbody.querySelectorAll('[data-reset-index]').forEach(btn=>btn.onclick=()=>resetTeamScore(data.teams[Number(btn.dataset.resetIndex)].team_name));
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" style="color:var(--danger)">Error loading teams: ${escHtml(err.message)}</td></tr>`;
  }
}

async function resetTeamScore(teamName) {
  if (!confirm(`Reset score and solved history for team "${teamName}"?`)) return;
  try {
    const res = await apiRequest('/api/admin/teams/reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ team_name: teamName }),
    }).then((r) => r.json());
    if (res.success) {
      showToast(`Team ${teamName} reset successfully`, 'toast-ok');
      loadTeams();
      const { refreshDashboard } = await import('./overview.js');
      refreshDashboard();
    } else {
      throw new Error(res.error);
    }
  } catch (err) {
    showToast('Reset failed: ' + err.message, 'toast-err');
  }
}
window.resetTeamScore = resetTeamScore;
async function downloadJson(url,name){
  try{
    const res=await apiRequest(url),data=await res.json();if(!res.ok)throw Error(data.error);
    const link=document.createElement('a'),objectUrl=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
    link.href=objectUrl;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(objectUrl),1000);
  }catch(e){showToast(e.message,'toast-err');}
}
document.getElementById('download-archives-btn')?.addEventListener('click',()=>downloadJson('/api/admin/contest/archives','bingo-archives.json'));
document.getElementById('download-submissions-btn')?.addEventListener('click',()=>downloadJson('/api/admin/submissions','bingo-recent-submissions.json'));
document.getElementById('archive-reset-btn')?.addEventListener('click',async e=>{
  if(prompt('This archives standings and clears scores for every team. Questions and accounts are kept. Type RESET CONTEST to confirm.')!=='RESET CONTEST')return;
  e.target.disabled=true;
  try{
    const res=await apiRequest('/api/admin/contest/reset',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({confirm:'RESET CONTEST'})});
    const data=await res.json();if(!res.ok)throw Error(data.error);
    showToast('Contest archived. Scores reset.','toast-ok');await loadTeams();
    const {refreshDashboard}=await import('./overview.js');await refreshDashboard();
  }catch(e){showToast(e.message,'toast-err');}finally{e.target.disabled=false;}
});
