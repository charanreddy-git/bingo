// Toast Notification System

const ICONS = {
  success: ['M20 6 9 17l-5-5'],
  error: ['M12 9v4', 'M12 17h.01', 'M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z'],
  warning: ['M12 9v4', 'M12 17h.01', 'M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z'],
  info: ['M12 16v-4', 'M12 8h.01', 'M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10Z'],
};

const MAX_TOASTS = 4;

function buildIcon(type) {
  const paths = ICONS[type] || ICONS.info;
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
  paths.forEach((d) => {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', d);
    svg.appendChild(p);
  });
  return svg;
}

export const Toast = {
  _container: null,

  _init() {
    if (this._container) return;
    this._container = document.createElement('div');
    this._container.id = 'toast-container';
    this._container.setAttribute('role', 'status');
    this._container.setAttribute('aria-live', 'polite');
    document.body.appendChild(this._container);
  },

  show(message, type = 'info', duration = 3200) {
    this._init();

    while (this._container.children.length >= MAX_TOASTS) {
      this._container.firstElementChild?.remove();
    }

    const toast = document.createElement('div');
    toast.className = `toast-notification toast-${type}`;
    toast.title = 'Click to dismiss';

    const iconWrap = document.createElement('span');
    iconWrap.className = 'toast-icon';
    iconWrap.appendChild(buildIcon(type));

    const msgSpan = document.createElement('span');
    msgSpan.className = 'toast-message';

    String(message).split('\n').forEach((line, i, arr) => {
      msgSpan.appendChild(document.createTextNode(line));
      if (i < arr.length - 1) msgSpan.appendChild(document.createElement('br'));
    });

    toast.append(iconWrap, msgSpan);
    this._container.appendChild(toast);

    let dismissed = false;
    const dismiss = () => {
      if (dismissed) return;
      dismissed = true;
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 260);
    };

    const timer = setTimeout(dismiss, duration);
    toast.addEventListener('click', () => {
      clearTimeout(timer);
      dismiss();
    });

    requestAnimationFrame(() => toast.classList.add('show'));
  },

  success(msg, ms) { this.show(msg, 'success', ms || 3000); },
  error(msg, ms)   { this.show(msg, 'error',   ms || 4200); },
  warning(msg, ms) { this.show(msg, 'warning', ms || 3400); },
  info(msg, ms)    { this.show(msg, 'info',    ms || 3000); },
};
