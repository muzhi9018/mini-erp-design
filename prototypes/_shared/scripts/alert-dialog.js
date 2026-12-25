(() => {
  const ICONS = {
    warning: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.3 3.9 2.6 17.3A2 2 0 0 0 4.3 20h15.4a2 2 0 0 0 1.7-2.7L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4.5"/><path d="M12 17h.01"/></svg>',
    danger: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v5"/><path d="M12 16.5h.01"/></svg>',
    info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 16v-4.5"/><path d="M12 8h.01"/></svg>'
  };

  function safe(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  function prepare(dialog, { tone = 'warning', bodyId = '' } = {}) {
    if (!dialog) return;
    dialog.classList.add('erp-alert-dialog');
    dialog.setAttribute('role', 'alertdialog');
    dialog.dataset.tone = ICONS[tone] ? tone : 'warning';
    if (bodyId) dialog.setAttribute('aria-describedby', bodyId);
    else dialog.removeAttribute('aria-describedby');
  }

  function reset(dialog) {
    if (!dialog) return;
    dialog.classList.remove('erp-alert-dialog');
    dialog.removeAttribute('role');
    delete dialog.dataset.tone;
    dialog.removeAttribute('aria-describedby');
  }

  function render({ titleId, bodyId, title, bodyHtml, tone = 'warning', closeButtonHtml = '', actionsHtml = '' }) {
    const iconSvg = ICONS[tone] || ICONS.warning;
    return `<div class="erp-alert-shell"><div class="erp-alert-header"><div class="erp-alert-heading"><span class="erp-alert-icon" aria-hidden="true">${iconSvg}</span><h2 id="${safe(titleId)}" class="erp-alert-title">${safe(title)}</h2></div>${closeButtonHtml}</div><div id="${safe(bodyId)}" class="erp-alert-body">${bodyHtml}</div><footer class="erp-alert-actions">${actionsHtml}</footer></div>`;
  }

  function focusInitial(dialog, { safeSelector, confirmSelector, preferSafe = true } = {}) {
    if (!dialog) return;
    const target = preferSafe
      ? (safeSelector && dialog.querySelector(safeSelector)) || (confirmSelector && dialog.querySelector(confirmSelector))
      : (confirmSelector && dialog.querySelector(confirmSelector)) || (safeSelector && dialog.querySelector(safeSelector));
    target?.focus();
  }

  window.ERPAlertDialog = { prepare, reset, render, focusInitial };
})();
