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

            this._editor = monaco.editor.create(container, {
              value: "// Select a bug to start debugging...",
              language: this._currentLanguage,
              theme: "vs-dark",
              fontSize: 14,
              fontFamily:
                "'JetBrains Mono', 'Fira Code', 'Cascadia Code', Consolas, monospace",
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              lineNumbers: "on",
              roundedSelection: true,
              automaticLayout: false,
              padding: { top: 12, bottom: 12 },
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

  setReadOnly(flag) {
    if (this._editor) this._editor.updateOptions({ readOnly: !!flag });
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
