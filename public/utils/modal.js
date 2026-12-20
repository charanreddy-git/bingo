// Accessible in-app Modal dialogs (replaces native confirm/prompt)

function createSvgIcon(pathData) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '15');
  svg.setAttribute('height', '15');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  pathData.forEach((d) => {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', d);
    svg.appendChild(p);
  });
  return svg;
}

function buildShell({ title, dismissible = true }) {
  const previouslyFocused = document.activeElement;

  const backdrop = document.createElement('div');
  backdrop.className = 'bb-modal-backdrop';

  const dialog = document.createElement('div');
  dialog.className = 'bb-modal';
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');

  const titleId = `bb-modal-title-${Math.random().toString(36).slice(2, 8)}`;
  dialog.setAttribute('aria-labelledby', titleId);

  const header = document.createElement('div');
  header.className = 'bb-modal-header';

  const h = document.createElement('h3');
  h.className = 'bb-modal-title';
  h.id = titleId;
  h.textContent = title;
  header.appendChild(h);

  let closeBtn = null;
  if (dismissible) {
    closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'bb-modal-close';
    closeBtn.setAttribute('aria-label', 'Close dialog');
    closeBtn.appendChild(createSvgIcon(['M18 6 6 18', 'm6 6 12 12']));
    header.appendChild(closeBtn);
  }

  const body = document.createElement('div');
  body.className = 'bb-modal-body';

  const footer = document.createElement('div');
  footer.className = 'bb-modal-footer';

  dialog.append(header, body, footer);
  backdrop.appendChild(dialog);
  document.body.appendChild(backdrop);

  requestAnimationFrame(() => backdrop.classList.add('open'));

  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    backdrop.classList.remove('open');
    document.removeEventListener('keydown', onKeyDown, true);
    setTimeout(() => backdrop.remove(), 180);
    if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
      try { previouslyFocused.focus(); } catch {}
    }
  }

  let onCancel = () => {};
  let onKeyDown = (e) => {
    if (e.key === 'Escape' && dismissible) {
      e.preventDefault();
      e.stopPropagation();
      onCancel();
    }
  };
  document.addEventListener('keydown', onKeyDown, true);

  if (dismissible) {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) onCancel();
    });
    closeBtn?.addEventListener('click', () => onCancel());
  }

  return {
    backdrop,
    dialog,
    body,
    footer,
    close,
    setCancelHandler(fn) { onCancel = fn; },
  };
}

export const Modal = {
  confirm({
    title = 'Confirm Action',
    message = '',
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    danger = false,
  } = {}) {
    return new Promise((resolve) => {
      const shell = buildShell({ title, dismissible: true });

      if (message) {
        const p = document.createElement('p');
        p.className = 'bb-modal-message';
        p.textContent = message;
        shell.body.appendChild(p);
      }

      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'bb-btn bb-btn-secondary';
      cancelBtn.textContent = cancelLabel;

      const confirmBtn = document.createElement('button');
      confirmBtn.type = 'button';
      confirmBtn.className = `bb-btn ${danger ? 'bb-btn-danger' : 'bb-btn-primary'}`;
      confirmBtn.textContent = confirmLabel;

      shell.footer.append(cancelBtn, confirmBtn);

      const finish = (val) => {
        shell.close();
        resolve(val);
      };

      shell.setCancelHandler(() => finish(false));
      cancelBtn.addEventListener('click', () => finish(false));
      confirmBtn.addEventListener('click', () => finish(true));

      requestAnimationFrame(() => (danger ? cancelBtn : confirmBtn).focus());
    });
  },

  prompt({
    title = 'Enter Value',
    message = '',
    label = '',
    placeholder = '',
    confirmLabel = 'Continue',
    cancelLabel = 'Cancel',
    danger = false,
    expectedText = null,
    defaultValue = '',
  } = {}) {
    return new Promise((resolve) => {
      const shell = buildShell({ title, dismissible: true });

      if (message) {
        const p = document.createElement('p');
        p.className = 'bb-modal-message';
        p.textContent = message;
        shell.body.appendChild(p);
      }

      const fieldWrap = document.createElement('div');
      const inputId = `bb-modal-input-${Math.random().toString(36).slice(2, 8)}`;

      if (label) {
        const lbl = document.createElement('label');
        lbl.className = 'bb-modal-label';
        lbl.htmlFor = inputId;
        lbl.textContent = label;
        fieldWrap.appendChild(lbl);
      }

      const input = document.createElement('input');
      input.type = 'text';
      input.id = inputId;
      input.className = 'bb-modal-input';
      input.placeholder = placeholder;
      input.value = defaultValue;
      input.autocomplete = 'off';
      input.spellcheck = false;
      fieldWrap.appendChild(input);
      shell.body.appendChild(fieldWrap);

      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'bb-btn bb-btn-secondary';
      cancelBtn.textContent = cancelLabel;

      const confirmBtn = document.createElement('button');
      confirmBtn.type = 'button';
      confirmBtn.className = `bb-btn ${danger ? 'bb-btn-danger' : 'bb-btn-primary'}`;
      confirmBtn.textContent = confirmLabel;

      shell.footer.append(cancelBtn, confirmBtn);

      const isValid = () => {
        const val = input.value.trim();
        if (expectedText !== null) return val === expectedText;
        return val.length > 0;
      };

      const syncState = () => {
        confirmBtn.disabled = !isValid();
      };
      syncState();

      const finish = (val) => {
        shell.close();
        resolve(val);
      };

      shell.setCancelHandler(() => finish(null));
      cancelBtn.addEventListener('click', () => finish(null));
      confirmBtn.addEventListener('click', () => {
        if (!isValid()) return;
        finish(input.value.trim());
      });
      input.addEventListener('input', syncState);
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && isValid()) {
          e.preventDefault();
          finish(input.value.trim());
        }
      });

      requestAnimationFrame(() => input.focus());
    });
  },

  recoveryCode({
    title = 'Save Your Recovery Code',
    message = 'Store this private code somewhere safe. You will need it to restore your team on another browser.',
    code = '',
    confirmLabel = 'I have saved this code',
  } = {}) {
    return new Promise((resolve) => {
      const shell = buildShell({ title, dismissible: false });

      if (message) {
        const p = document.createElement('p');
        p.className = 'bb-modal-message';
        p.textContent = message;
        shell.body.appendChild(p);
      }

      const codeBox = document.createElement('div');
      codeBox.className = 'bb-modal-code-box';

      const codeEl = document.createElement('code');
      codeEl.className = 'bb-modal-code';
      codeEl.textContent = code;

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'bb-modal-copy-btn';
      copyBtn.textContent = 'Copy';

      copyBtn.addEventListener('click', async () => {
        let copied = false;
        try {
          if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(code);
            copied = true;
          }
        } catch {}
        if (!copied) {
          try {
            const range = document.createRange();
            range.selectNodeContents(codeEl);
            const sel = window.getSelection();
            sel.removeAllRanges();
            sel.addRange(range);
            copied = document.execCommand('copy');
            sel.removeAllRanges();
          } catch {}
        }
        copyBtn.textContent = copied ? 'Copied' : 'Select & Copy';
        copyBtn.classList.toggle('copied', copied);
        setTimeout(() => {
          copyBtn.textContent = 'Copy';
          copyBtn.classList.remove('copied');
        }, 1800);
      });

      codeBox.append(codeEl, copyBtn);
      shell.body.appendChild(codeBox);

      const warn = document.createElement('div');
      warn.className = 'bb-modal-warning';
      warn.textContent = 'This code will not be shown again once you close this dialog.';
      shell.body.appendChild(warn);

      const doneBtn = document.createElement('button');
      doneBtn.type = 'button';
      doneBtn.className = 'bb-btn bb-btn-primary';
      doneBtn.textContent = confirmLabel;
      shell.footer.appendChild(doneBtn);

      doneBtn.addEventListener('click', () => {
        shell.close();
        resolve();
      });

      requestAnimationFrame(() => copyBtn.focus());
    });
  },
};
