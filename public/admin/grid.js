import { apiRequest, showToast, escHtml } from './api.js';
import { gridState, gridQuestionsMap, gridDirty, contestLifecycle, updateGridState, setGridData, markGridSaved } from './state.js';
import { openPreview } from './preview.js';

let selectedPoolPid = null;
let poolFilterTimer = null;

function isGridLocked() {
  return contestLifecycle.phase === 'live' || contestLifecycle.phase === 'ended';
}

function syncGridChrome() {
  const dirtyBadge = document.getElementById('grid-dirty-badge');
  if (dirtyBadge) dirtyBadge.style.display = gridDirty ? 'inline' : 'none';
  const locked = isGridLocked();
  const banner = document.getElementById('grid-lock-banner');
  if (banner) {
    if (contestLifecycle.phase === 'live') {
      banner.textContent = 'Grid layout is locked during a live contest.';
      banner.style.display = 'block';
    } else if (contestLifecycle.phase === 'ended') {
      banner.textContent = 'Archive & reset the ended contest before changing the grid.';
      banner.style.display = 'block';
    } else {
      banner.style.display = 'none';
    }
  }
  for (const id of ['save-grid-btn', 'randomize-grid-btn', 'reload-grid-btn']) {
    const btn = document.getElementById(id);
    if (btn) btn.disabled = locked;
  }
}

export async function loadGridEditor(force = false) {
  syncGridChrome();
  if (!force && gridDirty) {
    renderGridEditor();
    renderPoolList();
    return;
  }
  try {
    const data = await apiRequest('/api/admin/grid').then(r => r.json());
    const map = data.questions || {};
    let state = new Array(25).fill(-1);
    if (Array.isArray(data.grid) && data.grid.length === 25) {
      state = data.grid.map(Number).map(id=>Object.hasOwn(map,id)?id:-1);
    }
    selectedPoolPid = null;
    setGridData(state, map);
    syncGridChrome();
    renderGridEditor();
    renderPoolList();
  } catch (err) {
    showToast('Failed to load grid data: ' + err.message, 'toast-err');
  }
}

function assignPidToCell(index, pid) {
  if (isGridLocked()) return;
  if (!Object.hasOwn(gridQuestionsMap, pid)) return;
  const newState = [...gridState];
  const existingIdx = newState.indexOf(pid);
  if (existingIdx !== -1) newState[existingIdx] = newState[index];
  newState[index] = pid;
  selectedPoolPid = null;
  updateGridState(newState);
  syncGridChrome();
  renderGridEditor();
  renderPoolList();
}

const EYE_ICON = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"></path><circle cx="12" cy="12" r="3"></circle></svg>';
const CLOSE_ICON = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"></path><path d="m6 6 12 12"></path></svg>';

function renderGridEditor() {
  const container = document.getElementById('grid-editor');
  const frag = document.createDocumentFragment();
  const locked = isGridLocked();
  for (let i = 0; i < 25; i++) {
    const pid = gridState[i];
    const q = pid >= 0 ? gridQuestionsMap[pid] : null;
    const row = Math.floor(i / 5);
    const col = i % 5;
    const bingoLetters = 'BINGO';
    const cell = document.createElement('div');
    cell.className = 'grid-editor-cell' + (q ? ' has-question' : '');
    cell.dataset.index = i;
    let inner = `<span class="cell-pos">${bingoLetters[col]}${row + 1}</span>`;
    if (q) {
      const diffClass = `badge-${(['Easy','Medium','Hard'].includes(q.difficulty)?q.difficulty:'Medium')}`;
      inner += `<button type="button" class="cell-preview-btn" onclick="event.stopPropagation();window.__openPreview(${pid})" title="Preview" aria-label="Preview question ${pid}">${EYE_ICON}</button>`;
      if (!locked) inner += `<button type="button" class="cell-remove-btn" onclick="event.stopPropagation();window.__removeGridCell(${i})" title="Remove" aria-label="Remove from slot">${CLOSE_ICON}</button>`;
      inner += `<span class="cell-pid">PID ${pid}</span>`;
      inner += `<span class="cell-title">${escHtml(q.title || 'Untitled')}</span>`;
      inner += `<span class="cell-diff ${diffClass}">${(['Easy','Medium','Hard'].includes(q.difficulty)?q.difficulty:'Medium')}</span>`;
    } else {
      inner += `<span class="cell-empty">Empty</span>`;
      inner += `<span style="font-size:0.65rem;color:var(--text-muted);">${selectedPoolPid !== null ? 'Click to assign' : 'Drag here'}</span>`;
    }
    cell.innerHTML = inner;
    if (q) {
      cell.draggable = !locked;
      if (!locked) cell.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/plain', String(pid)); });
      cell.addEventListener('click', () => {
        if (!locked && selectedPoolPid !== null) assignPidToCell(i, selectedPoolPid);
        else openPreview(pid);
      });
    } else if (!locked) {
      cell.addEventListener('click', () => {
        if (selectedPoolPid !== null) assignPidToCell(i, selectedPoolPid);
      });
    }
    cell.addEventListener('dragover', (e) => { if (!locked) { e.preventDefault(); cell.classList.add('drag-over'); } });
    cell.addEventListener('dragleave', () => { cell.classList.remove('drag-over'); });
    cell.addEventListener('drop', (e) => {
      e.preventDefault();
      cell.classList.remove('drag-over');
      if (locked) return;
      const rawPid = e.dataTransfer.getData('text/plain').trim();
      if (!/^\d+$/.test(rawPid)) return;
      assignPidToCell(i, Number(rawPid));
    });
    frag.appendChild(cell);
  }
  container.replaceChildren(frag);
}

function removeGridCell(index) {
  if (isGridLocked()) return;
  const newState = [...gridState];
  newState[index] = -1;
  updateGridState(newState);
  syncGridChrome();
  renderGridEditor();
  renderPoolList();
}
window.__removeGridCell = removeGridCell;

function renderPoolList() {
  const container = document.getElementById('grid-pool-list');
  const usedPids = new Set(gridState.filter(p => p >= 0));
  const query = (document.getElementById('grid-pool-search')?.value || '').trim().toLowerCase();
  const diffFilter = document.getElementById('grid-pool-diff')?.value || '';
  const unassignedOnly = document.getElementById('grid-pool-unassigned')?.checked ?? true;
  const locked = isGridLocked();

  const allPids = Object.keys(gridQuestionsMap).map(Number).sort((a, b) => a - b);
  if (allPids.length === 0) {
    container.innerHTML = '<div style="color:var(--text-muted);padding:12px 0;">No active questions found in database.</div>';
    return;
  }

  const filtered = allPids.filter((pid) => {
    const q = gridQuestionsMap[pid];
    const used = usedPids.has(pid);
    if (unassignedOnly && used) return false;
    if (diffFilter && q.difficulty !== diffFilter) return false;
    if (query && !String(pid).includes(query) && !(q.title || '').toLowerCase().includes(query)) return false;
    return true;
  });

  if (filtered.length === 0) {
    container.innerHTML = '<div style="color:var(--text-muted);padding:12px 0;">No matching questions.</div>';
    return;
  }

  const frag = document.createDocumentFragment();
  for (const pid of filtered) {
    const q = gridQuestionsMap[pid];
    const used = usedPids.has(pid);
    const diffClass = `badge-${(['Easy','Medium','Hard'].includes(q.difficulty)?q.difficulty:'Medium')}`;
    const item = document.createElement('div');
    item.className = `pool-question-item${used ? ' used' : ''}${selectedPoolPid === pid ? ' selected' : ''}`;
    item.draggable = !used && !locked;
    item.dataset.pid = pid;
    item.innerHTML = `
      <span class="pq-pid">#${pid}</span>
      <span class="pq-title">${escHtml(q.title || 'Untitled')}</span>
      <span class="pq-diff badge-diff ${diffClass}">${(['Easy','Medium','Hard'].includes(q.difficulty)?q.difficulty:'Medium')}</span>
      <button type="button" class="pq-preview" onclick="event.stopPropagation();window.__openPreview(${pid})" title="Preview question" aria-label="Preview question ${pid}">${EYE_ICON}</button>
    `;
    item.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/plain', String(pid)); });
    item.addEventListener('click', () => {
      if (used || locked) return;
      selectedPoolPid = selectedPoolPid === pid ? null : pid;
      renderGridEditor();
      renderPoolList();
    });
    item.addEventListener('dblclick', () => {
      if (used || locked) return;
      const firstEmpty = gridState.indexOf(-1);
      if (firstEmpty !== -1) {
        assignPidToCell(firstEmpty, pid);
      } else {
        showToast('Grid is full!', 'toast-err');
      }
    });
    frag.appendChild(item);
  }
  container.replaceChildren(frag);
}

export function wireGridButtons() {
  document.getElementById('grid-pool-search')?.addEventListener('input', () => {
    if (poolFilterTimer) clearTimeout(poolFilterTimer);
    poolFilterTimer = setTimeout(renderPoolList, 150);
  });
  document.getElementById('grid-pool-diff')?.addEventListener('change', renderPoolList);
  document.getElementById('grid-pool-unassigned')?.addEventListener('change', renderPoolList);

  document.getElementById('reload-grid-btn')?.addEventListener('click', () => loadGridEditor(true));

  document.getElementById('randomize-grid-btn').addEventListener('click', () => {
    if (isGridLocked()) return;
    const allPids = Object.keys(gridQuestionsMap).map(Number);
    const available = [...allPids];
    for (let i = available.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [available[i], available[j]] = [available[j], available[i]];
    }
    const newState = new Array(25).fill(-1);
    let pIdx = 0;
    for (let i = 0; i < 25; i++) {
      if (newState[i] === -1 && pIdx < available.length) {
        newState[i] = available[pIdx++];
      }
    }
    updateGridState(newState);
    syncGridChrome();
    renderGridEditor();
    renderPoolList();
    showToast('Grid randomized!', 'toast-ok');
  });

  document.getElementById('save-grid-btn').addEventListener('click', async () => {
    if (isGridLocked()) return;
    const emptyCount = gridState.filter(p => p < 0).length;
    if (emptyCount > 0) {
      showToast('Fill all 25 cells before saving.','toast-err'); return;
    }
    const gridToSave = [...gridState];
    const btn = document.getElementById('save-grid-btn');
    btn.disabled = true;
    btn.textContent = 'Saving…';
    try {
      const res = await apiRequest('/api/admin/grid', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ grid: gridToSave }),
      }).then(r => r.json());
      if (res.success) {
        showToast('Grid layout saved & applied live!', 'toast-ok');
        markGridSaved(res.grid ? res.grid.map(Number) : gridToSave);
        syncGridChrome();
        renderGridEditor();
        renderPoolList();
        const { refreshDashboard } = await import('./overview.js');
        refreshDashboard(true);
      } else {
        throw new Error(res.error || 'Save failed');
      }
    } catch (err) {
      showToast('Failed to save grid: ' + err.message, 'toast-err');
    } finally {
      btn.disabled = isGridLocked();
      btn.textContent = 'Save Grid';
    }
  });
}