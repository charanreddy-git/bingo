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

    toast.innerHTML = `
      <div class="toast-content">
        <span class="toast-icon">${icons[type] || '[INFO]'}</span>
        <span class="toast-message">${message.replace(/\n/g, '<br>')}</span>
      </div>
    `;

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
