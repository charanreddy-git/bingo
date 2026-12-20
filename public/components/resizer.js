import { EditorManager } from './editor.js';

const gameScreen = document.getElementById('game-screen');
const resizer1 = document.getElementById('resizer-1');
const resizer2 = document.getElementById('resizer-2');

let isResizing1 = false;
let isResizing2 = false;
let startX = 0;
let startCol1 = 300;
let startCol2 = 0;
let startCol3 = 0;

const LAYOUT_KEY = 'bingo:layout';
let savedLayout = null;
try { savedLayout = JSON.parse(localStorage.getItem(LAYOUT_KEY) || 'null'); } catch {}

gameScreen.style.setProperty('--col-sidebar', savedLayout?.sidebar || '300px');
gameScreen.style.setProperty('--col-problem', savedLayout?.problem || '1.05fr');
gameScreen.style.setProperty('--col-editor', savedLayout?.editor || '1.35fr');

function saveLayout() {
  try {
    localStorage.setItem(LAYOUT_KEY, JSON.stringify({
      sidebar: gameScreen.style.getPropertyValue('--col-sidebar') || '300px',
      problem: gameScreen.style.getPropertyValue('--col-problem') || '1.05fr',
      editor: gameScreen.style.getPropertyValue('--col-editor') || '1.35fr',
    }));
  } catch {}
}

resizer1.addEventListener('mousedown', (e) => {
  isResizing1 = true;
  startX = e.clientX;
  const sidebar = document.querySelector('.side-panel');
  startCol1 = sidebar.getBoundingClientRect().width;
  resizer1.classList.add('active');
  document.body.classList.add('is-resizing');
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
  document.body.classList.add('is-resizing');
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
    document.body.classList.remove('is-resizing');
    saveLayout();
    requestAnimationFrame(() => EditorManager.layout());
  }
});