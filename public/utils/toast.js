// Minimal Toast Notification System
export const Toast = {
  _container: null,

  _init() {
    if (this._container) return;
    this._container = document.createElement('div');
    this._container.id = 'toast-container';
    document.body.appendChild(this._container);
  },

  show(message, type = 'info', duration = 3000) {
    this._init();

    const toast = document.createElement('div');
    toast.className = `toast-notification toast-${type}`;

    const msgSpan = document.createElement('span');
    msgSpan.className = 'toast-message';
    
    // Convert newlines to <br> safely via DOM (avoids innerHTML)
    message.split('\n').forEach((line, i, arr) => {
      msgSpan.appendChild(document.createTextNode(line));
      if (i < arr.length - 1) msgSpan.appendChild(document.createElement('br'));
    });

    toast.appendChild(msgSpan);
    this._container.appendChild(toast);

    // Trigger transition
    requestAnimationFrame(() => {
      toast.classList.add('show');
    });

    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 300);
    }, duration);
  },

  success(msg, ms) { this.show(msg, 'success', ms || 3000); },
  error(msg, ms)   { this.show(msg, 'error',   ms || 4000); },
  warning(msg, ms) { this.show(msg, 'warning', ms || 3000); },
  info(msg, ms)    { this.show(msg, 'info',    ms || 3000); }
};
