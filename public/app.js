// Bug Bingo — Main Application Entry Point

document.addEventListener('DOMContentLoaded', async () => {
  let selectedLangId = null;

  // Build language selection cards
  const grid = document.getElementById('lang-grid');
  Object.values(LANGUAGES).forEach(lang => {
    const card = document.createElement('div');
    card.className = 'lang-card';
    card.style.setProperty('--accent', lang.color);
    card.innerHTML = `
      <div class="lang-icon" style="background:${lang.gradient}">${lang.icon}</div>
      <h3>${lang.name}</h3>
      <p class="lang-ext">${lang.extension}</p>
    `;
    card.addEventListener('click', () => {
      document.querySelectorAll('.lang-card').forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      selectedLangId = lang.id;
      document.getElementById('selected-lang-label').textContent = lang.name;
      document.getElementById('start-contest-btn').removeAttribute('disabled');
    });
    grid.appendChild(card);
  });

  // Start contest button listener
  document.getElementById('start-contest-btn').addEventListener('click', () => {
    if (selectedLangId) {
      selectLanguage(selectedLangId);
    }
  });

  // Initialize Monaco Editor
  await EditorManager.init('monaco-container');


  // Run button
  document.getElementById('run-btn').addEventListener('click', () => Game.runCode());

  // Detail view close button
  document.getElementById('detail-close').addEventListener('click', () => Game.closeDetail());

  // Language switcher in game
  document.getElementById('lang-switcher').addEventListener('change', async (e) => {
    const newLang = e.target.value;
    if (newLang && newLang !== Game.currentLanguage) {
      await Game.switchLanguage(newLang);
    }
  });

  // Global key shortcuts
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      Game.runCode();
    }
  });
});

async function selectLanguage(langId) {
  // Request full screen like a test environment
  if (document.documentElement.requestFullscreen) {
    document.documentElement.requestFullscreen().catch(e => console.log('Fullscreen error:', e));
  }

  // Transition screens
  const selectScreen = document.getElementById('language-select-screen');
  const gameScreen = document.getElementById('game-screen');

  selectScreen.style.opacity = '0';
  setTimeout(async () => {
    selectScreen.style.display = 'none';
    gameScreen.style.display = 'grid';
    requestAnimationFrame(() => {
      gameScreen.style.opacity = '1';
      EditorManager.layout();
    });

    // Update language switcher
    document.getElementById('lang-switcher').value = langId;

    // Start game
    const success = await Game.start(langId);
    if (!success) {
      gameScreen.style.display = 'none';
      selectScreen.style.display = 'flex';
      selectScreen.style.opacity = '1';
    }
  }, 300);
}

// Global functions for win celebration buttons
window.resetGame = () => Game.reset();
window.exitGame = () => {
  if (document.fullscreenElement && document.exitFullscreen) {
    document.exitFullscreen().catch(e => console.log('Exit fullscreen error:', e));
  }
  Game.exit();
};
