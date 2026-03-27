// Toast Notification System
const Toast = {
  _container: null,

  _init() {
    if (this._container) return;
    this._container = document.createElement('div');
    this._container.id = 'toast-container';
    this._container.style.cssText = `
      position: fixed; top: 20px; right: 20px; z-index: 10000;
      display: flex; flex-direction: column; gap: 10px;
      pointer-events: none;
    `;
    document.body.appendChild(this._container);
  },

  show(message, type = 'info', duration = 3000) {
    this._init();

    const icons = { success: '✓', error: '✕', warning: '⚠', info: 'ℹ' };
    const colors = {
      success: { bg: '#059669', border: '#34d399' },
      error:   { bg: '#dc2626', border: '#f87171' },
      warning: { bg: '#d97706', border: '#fbbf24' },
      info:    { bg: '#2563eb', border: '#60a5fa' }
    };
    const color = colors[type] || colors.info;

    const toast = document.createElement('div');
    toast.className = 'toast-notification';
    toast.style.cssText = `
      background: ${color.bg}; color: white; padding: 12px 20px;
      border-radius: 8px; border-left: 4px solid ${color.border};
      display: flex; align-items: center; gap: 10px;
      font-family: 'Inter', system-ui, sans-serif; font-size: 14px;
      box-shadow: 0 8px 32px rgba(0,0,0,0.3); pointer-events: auto;
      transform: translateX(120%); transition: transform 0.3s cubic-bezier(0.4,0,0.2,1);
      max-width: 400px; backdrop-filter: blur(10px);
    `;

    toast.innerHTML = `
      <span style="font-size:18px;flex-shrink:0">${icons[type]}</span>
      <span style="flex:1">${message}</span>
    `;

    this._container.appendChild(toast);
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
