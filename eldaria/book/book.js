(() => {
  const intro = document.getElementById('book-intro');
  const volume = document.getElementById('open-volume');
  const openButton = document.getElementById('open-book');
  const closeButton = document.getElementById('close-book');
  const spread = document.getElementById('book-spread');
  const viewButtons = document.querySelectorAll('[data-view]');
  const fontButtons = document.querySelectorAll('[data-font]');
  let fontSize = 18;

  function openBook() {
    intro.hidden = true;
    volume.hidden = false;
    closeButton.focus();
  }
  function closeBook() {
    volume.hidden = true;
    intro.hidden = false;
    openButton.focus();
  }
  openButton.addEventListener('click', openBook);
  closeButton.addEventListener('click', closeBook);

  viewButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const scroll = button.dataset.view === 'scroll';
      spread.classList.toggle('scroll-mode', scroll);
      viewButtons.forEach((item) => {
        const active = item === button;
        item.classList.toggle('active', active);
        item.setAttribute('aria-pressed', String(active));
      });
    });
  });

  fontButtons.forEach((button) => {
    button.addEventListener('click', () => {
      fontSize = Math.min(26, Math.max(14, fontSize + (button.dataset.font === 'up' ? 1 : -1)));
      spread.style.setProperty('--reader-font-size', fontSize + 'px');
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !volume.hidden) closeBook();
  });
})();