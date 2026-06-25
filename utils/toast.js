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

    const icons = { success: '✅', error: '❌', warning: '⚠️', info: '💡' };
    const toast = document.createElement('div');
    toast.className = `toast-notification toast-${type}`;

    toast.innerHTML = `
      <span class="toast-icon">${icons[type] || '💡'}</span>
      <span class="toast-msg">${message}</span>
    `;

    this._container.appendChild(toast);
    
    // Trigger transition
    requestAnimationFrame(() => {
      toast.style.transform = 'translateX(0)';
    });

    setTimeout(() => {
      toast.style.transform = 'translateX(120%)';
      setTimeout(() => toast.remove(), 300);
    }, duration);
  },

  success(msg, ms) { this.show(msg, 'success', ms); },
  error(msg, ms)   { this.show(msg, 'error', ms); },
  warning(msg, ms) { this.show(msg, 'warning', ms); },
  info(msg, ms)    { this.show(msg, 'info', ms); }
};
