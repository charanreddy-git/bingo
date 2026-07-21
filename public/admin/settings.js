import { apiRequest, showToast } from './api.js';

function toDatetimeLocal(ddMmYyyyThhMmSs) {
  if (!ddMmYyyyThhMmSs) return '';
  const m = ddMmYyyyThhMmSs.match(/^(\d{2})-(\d{2})-(\d{4})T(\d{2}:\d{2})/);
  if (m) return `${m[3]}-${m[2]}-${m[1]}T${m[4]}`;
  return '';
}

function toBackendFormat(datetimeLocal) {
  if (!datetimeLocal) return '';
  const m = datetimeLocal.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}:\d{2})/);
  if (m) return `${m[3]}-${m[2]}-${m[1]}T${m[4]}:00`;
  return datetimeLocal;
}

export async function loadSettingsForm() {
  try {
    const res = await apiRequest('/api/admin/settings').then((r) => r.json());
    const map = Object.fromEntries((res.settings || []).map((r) => [r.key, r.value]));
    document.getElementById('f-start-time').value = toDatetimeLocal(map.contest_start_time || '');
    document.getElementById('f-timezone').value = map.contest_timezone || '+05:30';
    document.getElementById('f-duration').value = map.contest_duration || '90';
    document.getElementById('f-rate').value = map.submission_rate_limit || '30';
  } catch (err) {
    showToast('Failed to load settings', 'toast-err');
  }
}

export function wireSettingsSave() {
  document.getElementById('save-settings-btn').addEventListener('click', async () => {
    const btn = document.getElementById('save-settings-btn');
    const msg = document.getElementById('save-status-msg');
    btn.disabled = true;
    btn.textContent = 'Applying…';
    try {
      const payload = {
        contest_start_time: toBackendFormat(document.getElementById('f-start-time').value.trim()),
        contest_timezone: document.getElementById('f-timezone').value.trim(),
        contest_duration: document.getElementById('f-duration').value.trim(),
        submission_rate_limit: document.getElementById('f-rate').value.trim(),
      };
      const res = await apiRequest('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }).then((r) => r.json());

      if (res.success) {
        msg.textContent = 'Parameters applied immediately';
        msg.style.color = 'var(--success)';
        showToast('Contest settings updated live', 'toast-ok');
        const { refreshDashboard } = await import('./overview.js');
        refreshDashboard();
      } else {
        throw new Error(res.error || 'Update failed');
      }
    } catch (err) {
      msg.textContent = err.message;
      msg.style.color = 'var(--danger)';
      showToast(err.message, 'toast-err');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Save & Apply Instantly';
    }
  });
}