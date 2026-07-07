// Simple Vanilla JS Resizer for the layout
document.addEventListener('DOMContentLoaded', () => {
  const gameScreen = document.getElementById('game-screen');
  const resizer1 = document.getElementById('resizer-1');
  const resizer2 = document.getElementById('resizer-2');
  
  let isResizing1 = false;
  let isResizing2 = false;
  
  // Starting sizes (percentages / pixels)
  let startX = 0;
  let startCol1 = 420;
  let startCol2 = 0; // this will represent width of problem panel
  let startCol3 = 0; // this will represent width of editor panel
  let gridWidth = 0;

  // Initialize custom properties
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
  
  window.addEventListener('mousemove', (e) => {
    if (!isResizing1 && !isResizing2) return;
    
    // We need to re-layout Monaco editor on resize
    if (window.EditorManager && window.EditorManager.layout) {
      window.EditorManager.layout();
    }
    
    if (isResizing1) {
      const dx = e.clientX - startX;
      let newCol1 = startCol1 + dx;
      
      // Constraints for sidebar
      if (newCol1 < 250) newCol1 = 250;
      if (newCol1 > 600) newCol1 = 600;
      
      gameScreen.style.setProperty('--col-sidebar', `${newCol1}px`);
    }
    
    if (isResizing2) {
      const dx = e.clientX - startX;
      const totalWidth = startCol2 + startCol3;
      
      let newCol2 = startCol2 + dx;
      let newCol3 = startCol3 - dx;
      
      // Constraints for problem & editor
      if (newCol2 < 300) {
        newCol2 = 300;
        newCol3 = totalWidth - 300;
      }
      if (newCol3 < 300) {
        newCol3 = 300;
        newCol2 = totalWidth - 300;
      }
      
      // Use fr units for responsiveness
      const fr2 = newCol2 / totalWidth;
      const fr3 = newCol3 / totalWidth;
      
      gameScreen.style.setProperty('--col-problem', `${fr2}fr`);
      gameScreen.style.setProperty('--col-editor', `${fr3}fr`);
    }
  });
  
  window.addEventListener('mouseup', () => {
    if (isResizing1 || isResizing2) {
      isResizing1 = false;
      isResizing2 = false;
      resizer1.classList.remove('active');
      resizer2.classList.remove('active');
      document.body.style.cursor = 'default';
      
      if (window.EditorManager && window.EditorManager.layout) {
        requestAnimationFrame(() => window.EditorManager.layout());
      }
    }
  });
});
