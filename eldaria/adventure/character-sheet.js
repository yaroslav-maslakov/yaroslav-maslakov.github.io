(() => {
  const overlay = document.getElementById('characterSheet');
  const openButton = document.querySelector('.character-tab');
  const closeButton = document.querySelector('.character-close');
  const viewport = document.getElementById('folioViewport');
  const canvas = document.getElementById('folioCanvas');
  const image = document.getElementById('folioPageImage');
  if (!overlay || !openButton || !closeButton || !viewport || !canvas || !image) return;

  const ART_WIDTH = 1536;
  const ART_HEIGHT = 1024;
  const pages = {
    person: 'person-active',
    development: 'development',
    abilities: 'abilities',
    knowledge: 'knowledge',
    equipment: 'equipment'
  };
  let currentPage = 'person';
  let resizeObserver;

  function fitCanvas() {
    if (overlay.hidden) return;
    const style = getComputedStyle(overlay);
    const availableWidth = Math.max(0, overlay.clientWidth -
      parseFloat(style.paddingLeft) - parseFloat(style.paddingRight));
    const availableHeight = Math.max(0, overlay.clientHeight -
      parseFloat(style.paddingTop) - parseFloat(style.paddingBottom));
    if (!availableWidth || !availableHeight) return;

    const scale = Math.min(availableWidth / ART_WIDTH, availableHeight / ART_HEIGHT);
    const renderedWidth = ART_WIDTH * scale;
    const renderedHeight = ART_HEIGHT * scale;

    viewport.style.width = renderedWidth + 'px';
    viewport.style.height = renderedHeight + 'px';
    canvas.style.transform = 'scale(' + scale + ')';
  }

  // Temporary presentation data. Replace this source with the calculated character state later.
  const demoCharacter = {
    name: "Ярко",
    level: "2",
    experience: { value: "100 / 100", current: 100, max: 100 },
    attributes: {
      strength: { value: "8", modifier: "+2" },
      dexterity: { value: "12", modifier: "-1" },
      constitution: { value: "10", modifier: "-1" },
      intelligence: { value: "15", modifier: "+3" },
      wisdom: { value: "13", modifier: "0" },
      charisma: { value: "11", modifier: "+4" }
    },
    states: {
      health: { value: "20 / 20", current: 20, max: 20 },
      endurance: { value: "16 / 16", current: 16, max: 16 },
      resolve: { value: "10 / 10", current: 10, max: 10 },
      influence: { value: "5 / 5", current: 5, max: 5 }
    },
    // Temporary layout test content for the first folio page.
    personalDetails: [
      "Походження: сучасний світ",
      "Фах: журналіст",
      "Мета: знайти шлях додому"
    ],
    skills: [
      "Спостережливість",
      "Аналіз інформації",
      "Ведення нотаток",
      "Орієнтування"
    ],
    knowledge: [
      "Незнайомі місцеві назви",
      "Перші зразки невідомого письма",
      "Ознаки покинутого поселення",
      "Невідомі рослини",
      "Місцеві звичаї (попередні)",
      "Невідомі символи"
    ],
    equipmentSlots: [
      "Польова сумка",
      "Фляга",
      "Компас",
      "Ліхтар",
      "Мапа місцевості"
    ],
    equipment: {}
  };

  function addDemoValue(className, value, label) {
    const node = document.createElement('span');
    node.className = 'folio-demo-value ' + className;
    node.textContent = value;
    node.setAttribute('aria-label', label + ': ' + value);
    canvas.appendChild(node);
  }

  function renderDemoCharacter() {
    canvas.querySelectorAll('.folio-demo-value').forEach(node => node.remove());
    addDemoValue('folio-demo-name', demoCharacter.name, 'Ім’я персонажа');
    addDemoValue('folio-demo-level', demoCharacter.level, 'Рівень');
    const experienceBar = document.createElement('span');
    experienceBar.className = 'folio-demo-bar folio-demo-bar-experience';
    experienceBar.setAttribute('role', 'img');
    experienceBar.setAttribute('aria-label', 'Досвід: ' + demoCharacter.experience.value);
    const experienceFill = document.createElement('i');
    experienceFill.style.width = Math.max(0, Math.min(100, demoCharacter.experience.current / demoCharacter.experience.max * 100)) + '%';
    experienceBar.appendChild(experienceFill);
    canvas.appendChild(experienceBar);
    addDemoValue('folio-demo-experience', demoCharacter.experience.value, 'Досвід');
    Object.entries(demoCharacter.attributes).forEach(([key, data]) => {
      const label = ({
        strength: 'Сила', dexterity: 'Спритність', constitution: 'Витривалість',
        intelligence: 'Інтелект', wisdom: 'Мудрість', charisma: 'Харизма'
      })[key];
      addDemoValue('folio-demo-' + key, data.value, label);
      addDemoValue('folio-demo-modifier folio-demo-mod-' + key, data.modifier, 'Модифікатор: ' + label);
    });
    demoCharacter.personalDetails.forEach((value, index) =>
      addDemoValue('folio-demo-personal folio-demo-personal-' + index, value, 'Особисті відомості'));
    demoCharacter.skills.forEach((value, index) =>
      addDemoValue('folio-demo-skill folio-demo-skill-' + index, value, 'Навичка'));
    demoCharacter.knowledge.forEach((value, index) =>
      addDemoValue('folio-demo-knowledge folio-demo-knowledge-' + index, value, 'Знання та відкриття'));
    demoCharacter.equipmentSlots.forEach((value, index) =>
      addDemoValue('folio-demo-equipment folio-demo-equipment-' + index, value, 'Тестове спорядження'));

    Object.entries(demoCharacter.states).forEach(([key, data]) => {
      const bar = document.createElement('span');
      bar.className = 'folio-demo-bar folio-demo-bar-' + key;
      bar.setAttribute('role', 'img');
      bar.setAttribute('aria-label', key + ': ' + data.value);
      const fill = document.createElement('i');
      fill.style.width = Math.max(0, Math.min(100, data.current / data.max * 100)) + '%';
      bar.appendChild(fill);
      canvas.appendChild(bar);
      addDemoValue('folio-demo-state-' + key, data.value, key);
    });
  }

  function showPage(page) {
    if (!pages[page]) return;
    currentPage = page;
    // Demo overlays are layout tests for the portrait page only; never show them on other folios.
    canvas.querySelectorAll('.folio-demo-value, .folio-demo-bar').forEach(node => {
      node.hidden = page !== 'person';
    });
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
    fitCanvas();
    closeButton.focus();
  }

  function closeSheet() {
    overlay.hidden = true;
    document.body.classList.remove('character-sheet-open');
    openButton.focus();
  }

  if ('ResizeObserver' in window) {
    resizeObserver = new ResizeObserver(fitCanvas);
    resizeObserver.observe(overlay);
  }
  window.addEventListener('resize', fitCanvas, { passive: true });
  window.addEventListener('orientationchange', fitCanvas, { passive: true });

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

  renderDemoCharacter();
  showPage('person');
})();