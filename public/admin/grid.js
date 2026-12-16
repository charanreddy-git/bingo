import { apiRequest, showToast, escHtml } from './api.js';
import { gridState, gridQuestionsMap, updateGridState, setGridData, onGridChange } from './state.js';
import { openPreview } from './preview.js';

export async function loadGridEditor() {
  try {
    const data = await apiRequest('/api/admin/grid').then(r => r.json());
    const map = data.questions || {};
    let state = new Array(25).fill(-1);
    if (Array.isArray(data.grid) && data.grid.length === 25) {
      state = data.grid.map(Number).map(id=>Object.hasOwn(map,id)?id:-1);
    }
    setGridData(state, map);
    renderGridEditor();
    renderPoolList();
  } catch (err) {
    showToast('Failed to load grid data: ' + err.message, 'toast-err');
  }
}

function renderGridEditor() {
  const container = document.getElementById('grid-editor');
  container.innerHTML = '';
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
      inner += `<button class="cell-preview-btn" onclick="event.stopPropagation();window.__openPreview(${pid})" title="Preview">⊙</button>`;
      inner += `<button class="cell-remove-btn" onclick="event.stopPropagation();window.__removeGridCell(${i})" title="Remove">✕</button>`;
      inner += `<span class="cell-pid">PID ${pid}</span>`;
      inner += `<span class="cell-title">${escHtml(q.title || 'Untitled')}</span>`;
      inner += `<span class="cell-diff ${diffClass}">${(['Easy','Medium','Hard'].includes(q.difficulty)?q.difficulty:'Medium')}</span>`;
    } else {
      inner += `<span class="cell-empty">Empty</span>`;
      inner += `<span style="font-size:0.65rem;color:var(--text-muted);">Drag here</span>`;
    }
    cell.innerHTML = inner;
    if (q) {
      cell.draggable = true;
      cell.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/plain', String(pid)); });
      cell.addEventListener('click', () => openPreview(pid));
    }
    cell.addEventListener('dragover', (e) => { e.preventDefault(); cell.classList.add('drag-over'); });
    cell.addEventListener('dragleave', () => { cell.classList.remove('drag-over'); });
    cell.addEventListener('drop', (e) => {
      e.preventDefault();
      cell.classList.remove('drag-over');
      const rawPid = e.dataTransfer.getData('text/plain').trim();
      if (!/^\d+$/.test(rawPid)) return;
      const draggedPid = Number(rawPid);
      if (Object.hasOwn(gridQuestionsMap,draggedPid)) {
        const newState = [...gridState];
        const existingIdx = newState.indexOf(draggedPid);
        if (existingIdx !== -1) { newState[existingIdx] = newState[i]; }
        newState[i] = draggedPid;
        updateGridState(newState);
        renderGridEditor();
        renderPoolList();
      }
    });
    container.appendChild(cell);
  }
}

function removeGridCell(index) {
  const newState = [...gridState];
  newState[index] = -1;
  updateGridState(newState);
  renderGridEditor();
  renderPoolList();
}
window.__removeGridCell = removeGridCell;

function renderPoolList() {
  const container = document.getElementById('grid-pool-list');
  const usedPids = new Set(gridState.filter(p => p >= 0));
  const allPids = Object.keys(gridQuestionsMap).map(Number).sort((a, b) => a - b);
  if (allPids.length === 0) {
    container.innerHTML = '<div style="color:var(--text-muted);padding:12px 0;">No questions found in database.</div>';
    return;
  }
  const elements = allPids.map(pid => {
    const q = gridQuestionsMap[pid];
    const used = usedPids.has(pid);
    const diffClass = `badge-${(['Easy','Medium','Hard'].includes(q.difficulty)?q.difficulty:'Medium')}`;
    const item = document.createElement('div');
    item.className = `pool-question-item ${used ? 'used' : ''}`;
    item.draggable = !used;
    item.dataset.pid = pid;
    item.innerHTML = `
      <span class="pq-pid">#${pid}</span>
      <span class="pq-title">${escHtml(q.title || 'Untitled')}</span>
      <span class="pq-diff badge-diff ${diffClass}">${(['Easy','Medium','Hard'].includes(q.difficulty)?q.difficulty:'Medium')}</span>
      <button class="pq-preview" onclick="event.stopPropagation();window.__openPreview(${pid})" title="Preview question">⊙</button>
    `;
    item.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/plain', pid); });
    item.addEventListener('dblclick', () => {
      if (used) return;
      const firstEmpty = gridState.indexOf(-1);
      if (firstEmpty !== -1) {
        const newState = [...gridState];
        newState[firstEmpty] = pid;
        updateGridState(newState);
        renderGridEditor();
        renderPoolList();
      } else {
        showToast('Grid is full!', 'toast-err');
      }
    });
    return item;
  });
  container.innerHTML = '';
  elements.forEach(el => container.appendChild(el));
}

export function wireGridButtons() {
  document.getElementById('randomize-grid-btn').addEventListener('click', () => {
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
    renderGridEditor();
    renderPoolList();
    showToast('Grid randomized!', 'toast-ok');
  });

  document.getElementById('save-grid-btn').addEventListener('click', async () => {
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
        if (res.grid) {
          const newState = res.grid.map(Number);
          updateGridState(newState);
        }
        renderGridEditor();
        renderPoolList();
      } else {
        throw new Error(res.error || 'Save failed');
      }
    } catch (err) {
      showToast('Failed to save grid: ' + err.message, 'toast-err');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Save Grid';
    }
  });
}