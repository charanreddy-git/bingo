import { apiRequest, showToast } from './api.js';

export async function loadQuestions() {
  const container = document.getElementById('questions-list');
  container.innerHTML = '<div style="color:var(--text-muted)">Loading problems…</div>';
  try {
    const qList = await apiRequest('/api/questions/manifest').then((r) => r.json());
    container.innerHTML = qList.map((q) => `
      <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 14px;background:var(--bg-primary);border:1px solid var(--border);border-radius:var(--radius-card);">
        <div style="display:flex;align-items:center;gap:12px;">
          <span style="font-family:var(--font-mono);color:var(--text-secondary);width:32px;">#${q.id}</span>
          <strong style="color:var(--text-bright)">${q.title}</strong>
          <span class="badge-diff badge-${q.difficulty}">${q.difficulty}</span>
        </div>
        <button class="btn-ide-danger" style="${q.is_active === false ? 'border-color:var(--danger);color:var(--danger)' : ''}"
                onclick="toggleQuestionStatus(${q.id}, ${q.is_active !== false}, this)">
          ${q.is_active === false ? 'Disabled' : 'Active'}
        </button>
      </div>
    `).join('');
  } catch (err) {
    container.innerHTML = `<div style="color:var(--danger)">Failed to load problems: ${err.message}</div>`;
  }
}

async function toggleQuestionStatus(id, currentlyActive, btn) {
  try {
    await apiRequest(`/api/admin/questions/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_active: !currentlyActive }),
    });
    showToast(`Problem #${id} ${!currentlyActive ? 'activated' : 'disabled'}`, 'toast-ok');
    loadQuestions();
  } catch (err) {
    showToast('Update failed: ' + err.message, 'toast-err');
  }
}
window.toggleQuestionStatus = toggleQuestionStatus;

function clearCreateForm() {
  ['cq-title', 'cq-difficulty', 'cq-statement', 'cq-input-format',
   'cq-output-format', 'cq-constraints', 'cq-sample-input', 'cq-sample-output'].forEach(id => {
    const el = document.getElementById(id);
    if (el.tagName === 'SELECT') el.selectedIndex = 1;
    else el.value = '';
  });
  document.getElementById('cq-status').textContent = '';
}

export function wireCreateForm() {
  document.getElementById('create-q-btn').addEventListener('click', () => {
    const form = document.getElementById('create-q-form');
    form.style.display = form.style.display === 'none' ? 'block' : 'none';
  });

  document.getElementById('cq-cancel-btn').addEventListener('click', () => {
    document.getElementById('create-q-form').style.display = 'none';
    clearCreateForm();
  });

  document.getElementById('cq-submit-btn').addEventListener('click', async () => {
    const btn = document.getElementById('cq-submit-btn');
    const status = document.getElementById('cq-status');
    const title = document.getElementById('cq-title').value.trim();
    const statement = document.getElementById('cq-statement').value.trim();

    if (!title || !statement) {
      status.textContent = 'Title and Problem Statement are required';
      status.style.color = 'var(--danger)';
      return;
    }

      const payload = {
        title,
        difficulty: document.getElementById('cq-difficulty').value,
        problem_statement: statement,
        input_format: document.getElementById('cq-input-format').value.trim() || null,
        output_format: document.getElementById('cq-output-format').value.trim() || null,
        constraints: document.getElementById('cq-constraints').value.trim() || null,
        sample_input: document.getElementById('cq-sample-input').value.trim() || null,
        sample_output: document.getElementById('cq-sample-output').value.trim() || null,
      };

    btn.disabled = true;
    btn.textContent = 'Creating…';
    status.textContent = '';

    try {
      const res = await apiRequest('/api/admin/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Creation failed');
      }
      const data = await res.json();
      showToast(`Problem #${data.id} created successfully!`, 'toast-ok');
      clearCreateForm();
      document.getElementById('create-q-form').style.display = 'none';
      loadQuestions();
      const { loadGridEditor } = await import('./grid.js');
      loadGridEditor();
    } catch (err) {
      status.textContent = err.message;
      status.style.color = 'var(--danger)';
      showToast(err.message, 'toast-err');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Create Problem';
    }
  });
}