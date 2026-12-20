export const EditorManager = {
  _editor: null,
  _currentLanguage: "python",
  _changeListener: null,
  _resizeObserver: null,
  _resizeRaf: null,

  async init(containerId) {
    return new Promise((resolve, reject) => {
      try {
        require.config({
          paths: {
            vs: "https://cdn.jsdelivr.net/npm/monaco-editor@0.45.0/min/vs",
          },
        });
        require(["vs/editor/editor.main"], () => {
          try {
            const container = document.getElementById(containerId);
            if (!container)
              throw new Error(`Container #${containerId} not found`);

            monaco.editor.defineTheme("bug-bingo-dark", {
              base: "vs-dark",
              inherit: true,
              rules: [],
              colors: {
                "editor.background": "#0B0F14",
                "editor.lineHighlightBackground": "#131A24",
                "editorGutter.background": "#0B0F14",
                "editorLineNumber.foreground": "#485464",
                "editorLineNumber.activeForeground": "#919DA9",
                "editor.selectionBackground": "#264F7866",
                "editorIndentGuide.background": "#1E2733",
                "editorIndentGuide.activeBackground": "#303D4F",
                "scrollbarSlider.background": "#303B4A66",
                "scrollbarSlider.hoverBackground": "#44536788",
                "scrollbarSlider.activeBackground": "#58A6FF66",
              },
            });

            this._editor = monaco.editor.create(container, {
              value: "// Select a bug to start debugging...",
              language: this._currentLanguage,
              theme: "bug-bingo-dark",
              fontSize: 14,
              fontFamily:
                "'JetBrains Mono', 'Fira Code', 'Cascadia Code', Consolas, monospace",
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              lineNumbers: "on",
              roundedSelection: true,
              automaticLayout: false,
              padding: { top: 14, bottom: 14 },
              renderLineHighlight: "all",
              cursorBlinking: "smooth",
              cursorSmoothCaretAnimation: "on",
              smoothScrolling: true,
              bracketPairColorization: { enabled: true },
              tabSize: 4,
              wordWrap: "on",
              contextmenu: true,
              folding: true,
              lineDecorationsWidth: 10,
              overviewRulerBorder: false,
              hideCursorInOverviewRuler: true,
              scrollbar: {
                verticalScrollbarSize: 8,
                horizontalScrollbarSize: 8,
                useShadows: false,
              },
            });

            this._editor.addCommand(
              monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter,
              () => {
                document.getElementById("run-btn")?.click();
              },
            );

            if (typeof ResizeObserver !== "undefined") {
              this._resizeObserver?.disconnect();
              this._resizeObserver = new ResizeObserver(() => {
                if (this._resizeRaf) cancelAnimationFrame(this._resizeRaf);
                this._resizeRaf = requestAnimationFrame(() => this.layout());
              });
              this._resizeObserver.observe(container);
            }

            resolve(this._editor);
          } catch (err) {
            reject(err);
          }
        }, (err) => reject(err));
      } catch (err) {
        reject(err);
      }
    });
  },

  setLanguage(langId) {
    this._currentLanguage = langId;
    if (this._editor) {
      monaco.editor.setModelLanguage(this._editor.getModel(), langId);
    }
  },

  setValue(code) {
    if (this._editor) this._editor.setValue(code ?? "");
  },

  getValue() {
    return this._editor ? this._editor.getModel().getValue() : "";
  },

  focus() {
    if (this._editor) this._editor.focus();
  },

  layout() {
    if (this._editor) this._editor.layout();
  },

  isReady() {
    return !!this._editor;
  },

  onChange(callback) {
    if (!this._editor) return null;
    if (this._changeListener) this._changeListener.dispose();
    this._changeListener = this._editor.onDidChangeModelContent(callback);
    return this._changeListener;
  },

  dispose() {
    if (this._resizeRaf) {
      cancelAnimationFrame(this._resizeRaf);
      this._resizeRaf = null;
    }
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
    }
    if (this._changeListener) {
      this._changeListener.dispose();
      this._changeListener = null;
    }
    if (this._editor) {
      this._editor.dispose();
      this._editor = null;
    }
  },
};
