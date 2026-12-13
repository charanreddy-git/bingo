import { gridQuestionsMap } from './state.js';
import { escHtml, simpleMarkdown, showToast } from './api.js';

export function openPreview(pid) {
  const q = gridQuestionsMap[pid];
  if (!q) {
    showToast('Question data not loaded', 'toast-err');
    return;
  }
  document.getElementById('preview-title').textContent = q.title || 'Untitled';
  document.getElementById('preview-pid').textContent = `PID #${pid}`;
  const diffEl = document.getElementById('preview-diff');
  diffEl.textContent = q.difficulty || 'Medium';
  diffEl.className = `badge-diff badge-${['Easy','Medium','Hard'].includes(q.difficulty)?q.difficulty:'Medium'}`;
  const body = document.getElementById('preview-body');
  function section(title, content, preformatted) {
    if (!content) return '';
    const rendered = preformatted
      ? `<pre>${escHtml(content)}</pre>`
      : simpleMarkdown(content);
    return `<div class="p-section"><h4>${title}</h4>${rendered}</div>`;
  }
  let html = '';
  html += section('Problem Statement', q.problem_statement);
  html += section('Input Format', q.input_format);
  html += section('Output Format', q.output_format);
  html += section('Constraints', q.constraints);
  if (q.sample_input) {
    html += `<div class="p-section"><h4>Sample Input</h4><pre>${escHtml(q.sample_input)}</pre></div>`;
  }
  if (q.sample_output) {
    html += `<div class="p-section"><h4>Sample Output</h4><pre>${escHtml(q.sample_output)}</pre></div>`;
  }
  body.innerHTML = html || '<p style="color:var(--text-muted)">No problem details available.</p>';
  document.getElementById('preview-overlay').classList.add('open');
}
window.__openPreview = openPreview;

export function closePreview() {
  document.getElementById('preview-overlay').classList.remove('open');
}

export function wirePreview() {
  document.getElementById('preview-close-btn').addEventListener('click', closePreview);
  document.getElementById('preview-overlay').addEventListener('click', (e) => {
    if (e.target.id === 'preview-overlay') closePreview();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closePreview();
  });
}