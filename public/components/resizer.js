import { EditorManager } from './editor.js';

const gameScreen = document.getElementById('game-screen');
const resizer1 = document.getElementById('resizer-1');
const resizer2 = document.getElementById('resizer-2');

let isResizing1 = false;
let isResizing2 = false;
let startX = 0;
let startCol1 = 420;
let startCol2 = 0;
let startCol3 = 0;

gameScreen.style.setProperty('--col-sidebar', '420px');
gameScreen.style.setProperty('--col-problem', '1.1fr');
gameScreen.style.setProperty('--col-editor', '1.2fr');

resizer1.addEventListener('mousedown', (e) => {
  isResizing1 = true;
  startX = e.clientX;
  const sidebar = document.querySelector('.side-panel');
  startCol1 = sidebar.getBoundingClientRect().width;
  resizer1.classList.add('active');
  document.body.style.cursor = 'col-resize';
  e.preventDefault();
});

resizer2.addEventListener('mousedown', (e) => {
  isResizing2 = true;
  startX = e.clientX;
  const problem = document.querySelector('.problem-panel');
  const editor = document.querySelector('.editor-panel');
  startCol2 = problem.getBoundingClientRect().width;
  startCol3 = editor.getBoundingClientRect().width;
  resizer2.classList.add('active');
  document.body.style.cursor = 'col-resize';
  e.preventDefault();
});

let rafId = null;
let lastClientX = 0;

function applyResize() {
  rafId = null;
  if (isResizing1) {
    const dx = lastClientX - startX;
    let newCol1 = startCol1 + dx;
    if (newCol1 < 250) newCol1 = 250;
    if (newCol1 > 600) newCol1 = 600;
    gameScreen.style.setProperty('--col-sidebar', `${newCol1}px`);
  }
  if (isResizing2) {
    const dx = lastClientX - startX;
    const totalWidth = startCol2 + startCol3;
    let newCol2 = startCol2 + dx;
    let newCol3 = startCol3 - dx;
    if (newCol2 < 300) { newCol2 = 300; newCol3 = totalWidth - 300; }
    if (newCol3 < 300) { newCol3 = 300; newCol2 = totalWidth - 300; }
    gameScreen.style.setProperty('--col-problem', `${newCol2 / totalWidth}fr`);
    gameScreen.style.setProperty('--col-editor', `${newCol3 / totalWidth}fr`);
  }
  EditorManager.layout();
}

window.addEventListener('mousemove', (e) => {
  if (!isResizing1 && !isResizing2) return;
  lastClientX = e.clientX;
  if (!rafId) rafId = requestAnimationFrame(applyResize);
});

window.addEventListener('mouseup', () => {
  if (isResizing1 || isResizing2) {
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    isResizing1 = false;
    isResizing2 = false;
    resizer1.classList.remove('active');
    resizer2.classList.remove('active');
    document.body.style.cursor = 'default';
    requestAnimationFrame(() => EditorManager.layout());
  }
});