import { setAdminKey, resetGridCache } from './state.js';
import { showToast } from './api.js';
import { refreshDashboard, stopOverviewTimer } from './overview.js';
import { loadSettingsForm, wireSettingsSave } from './settings.js';
import { loadQuestions, wireCreateForm, clearQuestionsUI } from './questions.js';
import { loadTeams, wireTeamsUI } from './teams.js';
import { loadGridEditor, wireGridButtons } from './grid.js';
import { wirePreview } from './preview.js';

export function switchTab(panelName) {
  const tabs = Array.from(document.querySelectorAll('.admin-tab'));
  tabs.forEach((t) => {
    const active = t.dataset.panel === panelName;
    t.classList.toggle('active', active);
    t.setAttribute('aria-selected', active ? 'true' : 'false');
  });
  document.querySelectorAll('.admin-panel').forEach((p) => {
    p.classList.toggle('active', p.id === `panel-${panelName}`);
  });
  if (panelName === 'overview') refreshDashboard(false);
  if (panelName === 'questions') loadQuestions();
  if (panelName === 'teams') loadTeams();
  if (panelName === 'settings') loadSettingsForm();
  if (panelName === 'grid') loadGridEditor(false);
}

// Login
document.getElementById('login-btn').addEventListener('click', async () => {
  const key = document.getElementById('admin-key-input').value.trim();
  if (!key) {
    document.getElementById('login-error').textContent = 'Please enter an admin key.';
    return;
  }
  document.getElementById('login-btn').textContent = 'Verifying…';
  try {
    const res = await fetch('/api/admin/settings', { headers: { 'x-admin-key': key } });
    if (!res.ok) throw new Error(res.status===401?'Invalid admin key':(res.status===429?'Too many login attempts. Try again shortly.':'Admin service unavailable'));
    setAdminKey(key);
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('dashboard').style.display = 'flex';
    await refreshDashboard(true);
  } catch (err) {
    document.getElementById('login-error').textContent = err.message;
  } finally {
    document.getElementById('login-btn').textContent = 'Access Dashboard';
  }
});

document.getElementById('admin-key-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') document.getElementById('login-btn').click();
});

document.getElementById('logout-btn').addEventListener('click', () => {
  stopOverviewTimer();
  setAdminKey('');
  resetGridCache();
  document.getElementById('admin-key-input').value = '';
  document.getElementById('login-error').textContent = '';
  clearQuestionsUI();
  document.getElementById('teams-tbody')?.replaceChildren();
  document.getElementById('grid-editor')?.replaceChildren();
  document.getElementById('grid-pool-list')?.replaceChildren();
  document.getElementById('readiness-list')?.replaceChildren();
  document.getElementById('overview-recent-submissions')?.replaceChildren();
  const qSearch = document.getElementById('q-search'); if (qSearch) qSearch.value = '';
  const tSearch = document.getElementById('teams-search'); if (tSearch) tSearch.value = '';
  document.getElementById('preview-overlay')?.classList.remove('open');
  document.getElementById('preview-body')?.replaceChildren();
  document.getElementById('dashboard').style.display = 'none';
  document.getElementById('login-screen').style.display = 'flex';
});

// Tab Navigation (click + ArrowLeft/ArrowRight keyboard support)
const tabNodes = Array.from(document.querySelectorAll('.admin-tab'));
tabNodes.forEach((tab, idx) => {
  tab.addEventListener('click', () => switchTab(tab.dataset.panel));
  tab.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const next = tabNodes[(idx + (e.key === 'ArrowRight' ? 1 : -1) + tabNodes.length) % tabNodes.length];
      next.focus();
      switchTab(next.dataset.panel);
    }
  });
});

wireSettingsSave();
wireCreateForm();
wireGridButtons();
wireTeamsUI();
wirePreview();