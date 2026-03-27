// Monaco Editor Wrapper
const EditorManager = {
  _editor: null,
  _currentLanguage: 'python',
  _darkMode: true,

  async init(containerId) {
    return new Promise((resolve) => {
      require.config({ paths: { vs: 'https://cdn.jsdelivr.net/npm/monaco-editor@0.45.0/min/vs' } });
      require(['vs/editor/editor.main'], () => {
        this._editor = monaco.editor.create(document.getElementById(containerId), {
          value: '// Select a bug to start debugging...',
          language: 'python',
          theme: 'vs-dark',
          fontSize: 14,
          fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', Consolas, monospace",
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          lineNumbers: 'on',
          roundedSelection: true,
          automaticLayout: true,
          padding: { top: 12, bottom: 12 },
          renderLineHighlight: 'all',
          cursorBlinking: 'smooth',
          cursorSmoothCaretAnimation: 'on',
          smoothScrolling: true,
          bracketPairColorization: { enabled: true },
          tabSize: 4,
          wordWrap: 'on',
          contextmenu: true,
          folding: true,
          lineDecorationsWidth: 10,
          overviewRulerBorder: false,
          hideCursorInOverviewRuler: true,
          scrollbar: {
            verticalScrollbarSize: 8,
            horizontalScrollbarSize: 8,
            useShadows: false
          }
        });

        // Add keyboard shortcut for run
        this._editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
          document.getElementById('run-btn')?.click();
        });

        resolve(this._editor);
      });
    });
  },

  setLanguage(langId) {
    this._currentLanguage = langId;
    if (this._editor) {
      const model = this._editor.getModel();
      monaco.editor.setModelLanguage(model, langId);
    }
  },

  setValue(code) {
    if (this._editor) {
      this._editor.setValue(code);
    }
  },

  getValue() {
    return this._editor ? this._editor.getModel().getValue() : '';
  },

  setTheme(dark) {
    this._darkMode = dark;
    if (this._editor) {
      monaco.editor.setTheme(dark ? 'vs-dark' : 'vs');
    }
  },

  toggleTheme() {
    this.setTheme(!this._darkMode);
    return this._darkMode;
  },

  focus() {
    if (this._editor) this._editor.focus();
  },

  layout() {
    if (this._editor) this._editor.layout();
  }
};
