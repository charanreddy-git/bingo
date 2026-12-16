import { setAdminKey } from './state.js';
import { showToast } from './api.js';
import { refreshDashboard } from './overview.js';
import { loadSettingsForm, wireSettingsSave } from './settings.js';
import { loadQuestions, wireCreateForm, clearQuestionsUI } from './questions.js';
import { loadTeams } from './teams.js';
import { loadGridEditor, wireGridButtons } from './grid.js';
import { wirePreview } from './preview.js';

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
    await refreshDashboard();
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
  setAdminKey('');
  document.getElementById('admin-key-input').value = '';
  document.getElementById('login-error').textContent = '';
  clearQuestionsUI();
  document.getElementById('teams-tbody')?.replaceChildren();
  document.getElementById('grid-editor')?.replaceChildren();
  document.getElementById('grid-pool-list')?.replaceChildren();
  document.getElementById('preview-overlay')?.classList.remove('open');
  document.getElementById('preview-body')?.replaceChildren();
  document.getElementById('dashboard').style.display = 'none';
  document.getElementById('login-screen').style.display = 'flex';
});

// Tab Navigation
document.querySelectorAll('.admin-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.admin-tab').forEach((t) => t.classList.remove('active'));
    document.querySelectorAll('.admin-panel').forEach((p) => p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(`panel-${tab.dataset.panel}`).classList.add('active');
    if (tab.dataset.panel === 'overview') refreshDashboard();
    if (tab.dataset.panel === 'questions') loadQuestions();
    if (tab.dataset.panel === 'teams') loadTeams();
    if (tab.dataset.panel === 'settings') loadSettingsForm();
    if (tab.dataset.panel === 'grid') loadGridEditor();
  });
});

wireSettingsSave();
wireCreateForm();
wireGridButtons();
wirePreview();