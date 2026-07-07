// Toast Notification System
const Toast = {
  _container: null,

  _init() {
    if (this._container) return;
    this._container = document.createElement('div');
    this._container.id = 'toast-container';
    document.body.appendChild(this._container);
  },

  show(message, type = 'info', duration = 3000) {
    this._init();

    const icons = { success: '[SUCCESS]', error: '[ERROR]', warning: '[WARNING]', info: '[INFO]' };
    const toast = document.createElement('div');
    toast.className = `toast-notification toast-${type}`;

    // Build DOM safely — never use innerHTML with user-supplied content (XSS risk)
    const content = document.createElement('div');
    content.className = 'toast-content';

    const iconSpan = document.createElement('span');
    iconSpan.className = 'toast-icon';
    iconSpan.textContent = icons[type] || '[INFO]';

    const msgSpan = document.createElement('span');
    msgSpan.className = 'toast-message';
    // Convert newlines to <br> safely via DOM (avoids innerHTML)
    message.split('\n').forEach((line, i, arr) => {
      msgSpan.appendChild(document.createTextNode(line));
      if (i < arr.length - 1) msgSpan.appendChild(document.createElement('br'));
    });

    content.appendChild(iconSpan);
    content.appendChild(msgSpan);
    toast.appendChild(content);

    this._container.appendChild(toast);

    // Trigger transition
    requestAnimationFrame(() => {
      toast.style.transform = 'translateX(0)';
    });

    setTimeout(() => {
      toast.style.transform = 'translateX(-120%)';
      setTimeout(() => toast.remove(), 300);
    }, duration);
  },

  success(msg, ms) { this.show(msg, 'success', ms); },
  error(msg, ms)   { this.show(msg, 'error', ms); },
  warning(msg, ms) { this.show(msg, 'warning', ms); },
  info(msg, ms)    { this.show(msg, 'info', ms); }
};
