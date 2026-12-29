(() => {
  const overlay = document.getElementById('characterSheet');
  const openButton = document.querySelector('.character-tab');
  const closeButton = document.querySelector('.character-close');
  const canvas = document.getElementById('folioCanvas');
  const image = document.getElementById('folioPageImage');
  if (!overlay || !openButton || !closeButton || !canvas || !image) return;

  const pages = {
    person: 'person-active',
    development: 'development',
    abilities: 'abilities',
    knowledge: 'knowledge',
    equipment: 'equipment'
  };
  let currentPage = 'person';

  function showPage(page) {
    if (!pages[page]) return;
    currentPage = page;
    canvas.dataset.page = page;
    image.src = '/eldaria/assets/eldaria-character-sheet-' + pages[page] + '.webp';
    image.alt = 'Сторінка сувою персонажа: ' + ({
      person: 'Лист мандрівника',
      development: 'Розвиток',
      abilities: 'Здібності',
      knowledge: 'Знання та відкриття',
      equipment: 'Спорядження'
    }[page]);
    canvas.querySelectorAll('[data-folio-page]').forEach(button => {
      const active = button.dataset.folioPage === page;
      button.setAttribute('aria-current', active ? 'page' : 'false');
    });
  }

  function openSheet() {
    overlay.hidden = false;
    document.body.classList.add('character-sheet-open');
    showPage(currentPage);
    closeButton.focus();
  }

  function closeSheet() {
    overlay.hidden = true;
    document.body.classList.remove('character-sheet-open');
    openButton.focus();
  }

  openButton.addEventListener('click', openSheet);
  closeButton.addEventListener('click', closeSheet);
  overlay.addEventListener('click', event => {
    if (event.target === overlay) closeSheet();
  });
  canvas.querySelectorAll('[data-folio-page]').forEach(button => {
    button.addEventListener('click', () => showPage(button.dataset.folioPage));
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !overlay.hidden) closeSheet();
  });

  showPage('person');
})();