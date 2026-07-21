import { adminKey } from './state.js';

export function showToast(msg, type = 'toast-ok') {
  const el = document.createElement('div');
  el.className = `toast-msg ${type}`;
  el.textContent = msg;
  document.getElementById('admin-toast').appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

export async function apiRequest(url, options = {}) {
  const headers = { 'x-admin-key': adminKey, ...options.headers };
  const res = await fetch(url, { ...options, headers });
  if (res.status === 401) throw new Error('Unauthorized');
  return res;
}

export function escHtml(str) {
  if (!str) return '';
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

export function simpleMarkdown(text) {
  if (!text) return '';
  let html = escHtml(text);
  html = html.replace(/```([\s\S]*?)```/g, '<pre>$1</pre>');
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  html = html.replace(/\n/g, '<br>');
  return `<div>${html}</div>`;
}