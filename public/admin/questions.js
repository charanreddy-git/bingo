import { apiRequest, showToast } from './api.js';

const fields = {
  title: 'title', difficulty: 'difficulty', problem_statement: 'statement',
  input_format: 'input-format', output_format: 'output-format', constraints: 'constraints',
  sample_input: 'sample-input', sample_output: 'sample-output', explanation: 'explanation',
  note: 'note', test_input: 'test-input', expected_output: 'expected-output',
};
const langs = ['python', 'c', 'cpp', 'java'];
const el = (id) => document.getElementById(id);
const input = (id) => el('cq-' + id);

let editing = null;
let cachedQuestions = [];
let qFilterTimer = null;

async function json(url, options) {
  const r = await apiRequest(url, options);
  const d = await r.json();
  if (!r.ok) throw Error(d.error || 'Request failed');
  return d;
}

function setActiveQSection(name) {
  document.querySelectorAll('[data-qtab]').forEach((btn) => btn.classList.toggle('active', btn.dataset.qtab === name));
  document.querySelectorAll('[data-qsection]').forEach((sec) => {
    sec.style.display = sec.dataset.qsection === name ? 'block' : 'none';
  });
}

function setActiveQLang(lang) {
  document.querySelectorAll('[data-qlang]').forEach((btn) => btn.classList.toggle('active', btn.dataset.qlang === lang));
  document.querySelectorAll('[data-qlang-pane]').forEach((pane) => {
    pane.style.display = pane.dataset.qlangPane === lang ? 'block' : 'none';
  });
}

function fill(q = {}) {
  editing = q.id ?? null;
  for (const [k, id] of Object.entries(fields)) input(id).value = q[k] ?? (k === 'difficulty' ? 'Medium' : '');
  for (const l of langs) {
    input('code-' + l).value = q.starter_code?.[l] ?? '';
    input('ref-' + l).value = '';
  }
  input('validation').textContent = q.validation_hash
    ? 'Previously validated. Changing tests or buggy code requires new validation.'
    : 'Not yet validated. Provide reference solutions before activating.';
  for (const f of ['test-input', 'expected-output']) input(f + '-file').value = '';
  input('active').checked = q.is_active === true;
  input('heading').textContent = editing === null ? 'Create New Problem' : 'Edit Problem #' + editing;
  input('submit-btn').textContent = 'Save Problem';
  input('status').textContent = '';
  setActiveQSection('problem');
  setActiveQLang('python');
  el('create-q-form').style.display = 'block';
}

function renderQuestionsList() {
  const root = el('questions-list');
  if (!root) return;
  const query = (el('q-search')?.value || '').trim().toLowerCase();
  const statusFilter = el('q-status-filter')?.value || 'all';

  if (!cachedQuestions.length) {
    root.textContent = 'No questions yet. Create your first problem.';
    return;
  }

  const filtered = cachedQuestions.filter((q) => {
    if (statusFilter === 'active' && !q.is_active) return false;
    if (statusFilter === 'inactive' && q.is_active) return false;
    if (statusFilter === 'unvalidated' && q.validated) return false;
    if (query && !String(q.id).includes(query) && !(q.title || '').toLowerCase().includes(query)) return false;
    return true;
  });

  if (!filtered.length) {
    root.textContent = 'No matching questions.';
    return;
  }

  const frag = document.createDocumentFragment();
  for (const q of filtered) {
    const row = document.createElement('div');
    row.className = 'q-row';

    const idEl = document.createElement('span');
    idEl.className = 'q-row-id';
    idEl.textContent = `#${q.id}`;

    const titleEl = document.createElement('span');
    titleEl.className = 'q-row-title';
    titleEl.textContent = q.title || 'Untitled';
    titleEl.title = q.title || '';

    const badges = document.createElement('div');
    badges.className = 'q-row-badges';

    const diff = ['Easy', 'Medium', 'Hard'].includes(q.difficulty) ? q.difficulty : 'Medium';
    const diffBadge = document.createElement('span');
    diffBadge.className = `badge-diff badge-${diff}`;
    diffBadge.textContent = diff;

    const activeBadge = document.createElement('span');
    activeBadge.className = `status-chip${q.is_active ? ' is-active' : ''}`;
    activeBadge.textContent = q.is_active ? 'Active' : 'Draft';

    const valBadge = document.createElement('span');
    valBadge.className = `status-chip${q.validated ? ' is-active' : ' is-warn'}`;
    valBadge.textContent = q.validated ? 'Validated' : 'Unvalidated';

    badges.append(diffBadge, activeBadge, valBadge);

    const actions = document.createElement('div');
    actions.className = 'q-row-actions';

    const edit = document.createElement('button');
    edit.type = 'button';
    edit.className = 'btn-ide-primary btn-sm';
    edit.textContent = 'Edit';
    edit.onclick = async () => {
      edit.disabled = true;
      try {
        fill(await json('/api/admin/questions/' + q.id));
        el('create-q-form').scrollIntoView?.({ behavior: 'smooth', block: 'start' });
      } catch (e) { showToast(e.message, 'toast-err'); }
      finally { edit.disabled = false; }
    };
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'btn-ide-danger btn-sm';
    toggle.textContent = q.is_active ? 'Disable' : 'Activate';
    toggle.onclick = async () => {
      toggle.disabled = true;
      try {
        await json('/api/admin/questions/' + q.id, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ is_active: !q.is_active }),
        });
        await loadQuestions();
      } catch (e) {
        showToast(e.message, 'toast-err');
        toggle.disabled = false;
      }
    };
    actions.append(edit, toggle);
    row.append(idEl, titleEl, badges, actions);
    frag.appendChild(row);
  }
  root.replaceChildren(frag);
}

export async function loadQuestions() {
  const root = el('questions-list');
  root.textContent = 'Loading problems…';
  try {
    cachedQuestions = await json('/api/admin/questions');
    renderQuestionsList();
  } catch (e) {
    root.textContent = 'Failed to load questions: ' + e.message;
  }
}

export function clearQuestionsUI() {
  editing = null;
  cachedQuestions = [];
  const form = el('create-q-form');
  if (form) form.style.display = 'none';
  for (const [k, id] of Object.entries(fields)) {
    const node = input(id);
    if (node) node.value = k === 'difficulty' ? 'Medium' : '';
  }
  for (const l of langs) {
    for (const p of ['code-', 'ref-']) {
      const node = input(p + l);
      if (node) node.value = '';
    }
  }
  for (const f of ['test-input', 'expected-output']) {
    const node = input(f + '-file');
    if (node) node.value = '';
  }
  if (input('active')) input('active').checked = false;
  if (input('status')) input('status').textContent = '';
  if (input('validation')) input('validation').textContent = '';
  el('questions-list')?.replaceChildren();
}

export function wireCreateForm() {
  document.querySelectorAll('[data-qtab]').forEach((btn) => {
    btn.addEventListener('click', () => setActiveQSection(btn.dataset.qtab));
  });
  document.querySelectorAll('[data-qlang]').forEach((btn) => {
    btn.addEventListener('click', () => setActiveQLang(btn.dataset.qlang));
  });
  el('q-search')?.addEventListener('input', () => {
    if (qFilterTimer) clearTimeout(qFilterTimer);
    qFilterTimer = setTimeout(renderQuestionsList, 150);
  });
  el('q-status-filter')?.addEventListener('change', renderQuestionsList);

  el('create-q-btn').onclick = () => fill();
  input('cancel-btn').onclick = () => { el('create-q-form').style.display = 'none'; editing = null; };
  for (const f of ['test-input', 'expected-output']) {
    input(f + '-file').onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      if (file.size > 24 * 1024 * 1024) {
        showToast('File exceeds 24 MiB', 'toast-err');
        e.target.value = '';
        return;
      }
      try { input(f).value = await file.text(); }
      catch { showToast('File read failed', 'toast-err'); }
    };
  }
  input('submit-btn').onclick = async () => {
    const btn = input('submit-btn');
    btn.disabled = true;
    input('status').textContent = 'Saving…';
    const data = Object.fromEntries(Object.entries(fields).map(([k, id]) => [k, input(id).value]));
    data.starter_code = Object.fromEntries(langs.map((l) => [l, input('code-' + l).value]));
    data.is_active = input('active').checked;
    const refs = Object.fromEntries(langs.map((l) => [l, input('ref-' + l).value]));
    if (Object.values(refs).some((v) => v.trim())) {
      data.reference_solutions = refs;
      input('status').textContent = 'Validating reference solutions…';
    }
    try {
      const r = await json('/api/admin/questions' + (editing === null ? '' : '/' + editing), {
        method: editing === null ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      showToast('Problem #' + r.id + ' saved', 'toast-ok');
      el('create-q-form').style.display = 'none';
      editing = null;
      await loadQuestions();
    } catch (e) {
      input('status').textContent = e.message;
      showToast(e.message, 'toast-err');
    } finally {
      btn.disabled = false;
    }
  };
}
