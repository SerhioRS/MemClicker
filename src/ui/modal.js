let activeModal = null;

export function showModal({ title, html, buttons }) {
  const opener = activeModal?.opener ?? document.activeElement;
  activeModal?.remove();
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.opener = opener;
  overlay.innerHTML =
    '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="dialogTitle" tabindex="-1">' +
      '<div class="modal-title" id="dialogTitle">' + title + '</div>' +
      '<div class="modal-body">' + html + '</div>' +
      '<div class="modal-buttons"></div>' +
    '</div>';
  const btnContainer = overlay.querySelector('.modal-buttons');
  buttons.forEach(b => {
    const btn = document.createElement('button');
    btn.className = 'modal-btn' + (b.primary ? ' primary' : '');
    btn.type = 'button';
    btn.textContent = b.label;
    btn.disabled = Boolean(b.disabled);
    if (b.disabled) btn.dataset.unavailable = 'true';
    btn.addEventListener('click', () => {
      if (b.action) b.action();
      if (b.close !== false) closeModal(overlay);
    });
    btnContainer.appendChild(btn);
  });
  document.body.appendChild(overlay);
  activeModal = overlay;
  overlay.addEventListener('keydown', event => {
    if (event.key === 'Escape' && overlay.getAttribute('aria-busy') !== 'true') {
      event.preventDefault();
      closeModal(overlay);
    }
    if (event.key !== 'Tab') return;
    const items = [...overlay.querySelectorAll('button:not(:disabled), a[href]')];
    const first = items[0];
    const last = items.at(-1);
    if (!first || (event.shiftKey && (document.activeElement === first || !items.includes(document.activeElement)))) {
      event.preventDefault();
      (last ?? overlay.querySelector('.modal')).focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
  overlay.querySelector('.modal').focus();
  document.dispatchEvent(new Event('game-dialog-change'));
  return overlay;
}
export function closeModal(expected = activeModal) {
  if (expected !== activeModal) return;
  const opener = activeModal?.opener;
  activeModal?.remove();
  activeModal = null;
  document.dispatchEvent(new Event('game-dialog-change'));
  if (opener?.isConnected) opener.focus();
}

export function hasOpenModal() { return Boolean(activeModal); }

export function setModalBusy(dialog, busy) {
  dialog.setAttribute('aria-busy', String(busy));
  for (const button of dialog.querySelectorAll('button')) {
    button.disabled = busy || button.dataset.unavailable === 'true';
  }
  if (busy) dialog.querySelector('.modal').focus();
  else dialog.querySelector('button:not(:disabled)')?.focus();
}
