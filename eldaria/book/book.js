(() => {
  const surface = document.getElementById('reading-surface');
  const viewButtons = document.querySelectorAll('[data-view]');
  const fontButtons = document.querySelectorAll('[data-font]');
  let fontSize = 17;

  viewButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const isScroll = button.dataset.view === 'scroll';
      surface.classList.toggle('scroll-mode', isScroll);
      surface.classList.toggle('pages-mode', !isScroll);
      viewButtons.forEach((item) => {
        const active = item === button;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-pressed', String(active));
      });
    });
  });

  fontButtons.forEach((button) => {
    button.addEventListener('click', () => {
      fontSize = Math.min(24, Math.max(14, fontSize + (button.dataset.font === 'up' ? 1 : -1)));
      surface.style.setProperty('--reader-font-size', fontSize + 'px');
    });
  });
})();