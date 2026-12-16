import { apiRequest, showToast } from './api.js';
import { contestLifecycle } from './state.js';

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

function updateSchedulePreview() {
  const el = document.getElementById('settings-schedule-preview');
  if (!el) return;
  const startRaw = document.getElementById('f-start-time')?.value.trim();
  const tz = document.getElementById('f-timezone')?.value.trim() || '+05:30';
  const mins = Number(document.getElementById('f-duration')?.value.trim() || '90');
  if (!startRaw) {
    el.textContent = 'Schedule preview: Not scheduled';
    return;
  }
  const iso = `${startRaw.length === 16 ? startRaw + ':00' : startRaw}${tz}`;
  const startMs = Date.parse(iso);
  if (!Number.isFinite(startMs) || !Number.isFinite(mins) || mins <= 0) {
    el.textContent = 'Schedule preview: Invalid date, timezone offset, or duration';
    return;
  }
  const endMs = startMs + mins * 60000;
  el.textContent = `Start: ${new Date(startMs).toISOString()} (${new Date(startMs).toLocaleString()}) → End: ${new Date(endMs).toISOString()}`;
}

function applySettingsLockState() {
  const banner = document.getElementById('settings-lock-banner');
  const saveBtn = document.getElementById('save-settings-btn');
  const { phase } = contestLifecycle;
  if (phase === 'live') {
    if (banner) { banner.textContent = 'Settings are locked while a contest is live.'; banner.style.display = 'block'; }
    if (saveBtn) saveBtn.disabled = true;
  } else if (phase === 'ended') {
    if (banner) { banner.textContent = 'This contest has ended. Use Registered Teams → Archive & reset before scheduling a new contest.'; banner.style.display = 'block'; }
    if (saveBtn) saveBtn.disabled = true;
  } else {
    if (banner) banner.style.display = 'none';
    if (saveBtn) saveBtn.disabled = false;
  }
}

export async function loadSettingsForm() {
  applySettingsLockState();
  try {
    const res = await apiRequest('/api/admin/settings').then((r) => r.json());
    const map = Object.fromEntries((res.settings || []).map((r) => [r.key, r.value]));
    document.getElementById('f-start-time').value = toDatetimeLocal(map.contest_start_time || '');
    document.getElementById('f-timezone').value = map.contest_timezone || '+05:30';
    document.getElementById('f-duration').value = map.contest_duration || '90';
    document.getElementById('f-rate').value = map.submission_rate_limit || '30';
    updateSchedulePreview();
  } catch (err) {
    showToast('Failed to load settings', 'toast-err');
  }
}

export function wireSettingsSave() {
  for (const id of ['f-start-time', 'f-timezone', 'f-duration']) {
    document.getElementById(id)?.addEventListener('input', updateSchedulePreview);
  }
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
        await refreshDashboard(true);
        applySettingsLockState();
      } else {
        throw new Error(res.error || 'Update failed');
      }
    } catch (err) {
      msg.textContent = err.message;
      msg.style.color = 'var(--danger)';
      showToast(err.message, 'toast-err');
    } finally {
      btn.disabled = contestLifecycle.phase === 'live' || contestLifecycle.phase === 'ended';
      btn.textContent = 'Save & Apply Instantly';
    }
  });
}