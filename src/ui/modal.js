let activeModal = null;

export function showModal({ title, html, buttons }) {
  closeModal();
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML =
    '<div class="modal">' +
      '<div class="modal-title">' + title + '</div>' +
      '<div class="modal-body">' + html + '</div>' +
      '<div class="modal-buttons"></div>' +
    '</div>';
  const btnContainer = overlay.querySelector('.modal-buttons');
  buttons.forEach(b => {
    const btn = document.createElement('button');
    btn.className = 'modal-btn' + (b.primary ? ' primary' : '');
    btn.textContent = b.label;
    btn.addEventListener('click', () => {
      if (b.action) b.action();
      if (b.close !== false) closeModal(overlay);
    });
    btnContainer.appendChild(btn);
  });
  document.body.appendChild(overlay);
  activeModal = overlay;
  return overlay;
}
export function closeModal(expected = activeModal) {
  if (expected !== activeModal) return;
  activeModal?.remove();
  activeModal = null;
}
