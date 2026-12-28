(() => {
  const cards = [...document.querySelectorAll('.chapter-card')];
  const grid = document.getElementById('chapterGrid');
  const panel = document.getElementById('detailPanel');
  const title = document.getElementById('panelTitle');
  const text = document.getElementById('panelText');
  const eyebrow = document.getElementById('panelEyebrow');
  const back = document.getElementById('panelBack');
  const content = {
    story: ['Історія', 'Тут відображатиметься поточна сцена пригоди, текст оповіді та доступні рішення журналіста. Сюжетне наповнення додамо окремо, після завершення технічної основи.'],
    inventory: ['Інвентар', 'Тут зберігатимуться речі, спорядження, документи та знахідки. На самому початку в журналіста є лише блокнот і олівець.'],
    journal: ['Журнал подій', 'Хронологія важливих зустрічей, рішень, завдань і наслідків, які варто пам’ятати.'],
    map: ['Мапа', 'Тут відкриватимуться досліджені місця, шляхи та регіони. Невідомі території залишатимуться прихованими.'],
    relations: ['Знайомства і стосунки', 'Тут з’являтимуться персонажі, яких зустріне журналіст, а також стан довіри, репутація та історія взаємодій.'],
    dice: ['Історія кидків', 'Тут зберігатимуться результати перевірок: тип і значення кубика, модифікатор, складність та підсумок.']
  };
  function openPanel(key) {
    const item = content[key];
    if (!item) return;
    title.textContent = item[0];
    text.textContent = item[1];
    eyebrow.textContent = 'РОЗДІЛ ЩОДЕННИКА';
    grid.hidden = true;
    panel.hidden = false;
  }
  function showGrid() { panel.hidden = true; grid.hidden = false; }
  cards.forEach(card => card.addEventListener('click', () => openPanel(card.dataset.panel)));
  back.addEventListener('click', showGrid);
  document.querySelectorAll('.nav-item[data-nav]').forEach(item => item.addEventListener('click', event => {
    if (item.tagName === 'A') event.preventDefault();
    document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
    item.classList.add('active');
    const map = {diary: null, hero: 'story', bag: 'inventory', world: 'map', notes: 'journal'};
    const target = map[item.dataset.nav];
    if (target) openPanel(target); else showGrid();
    if (item.dataset.nav === 'hero') { title.textContent = 'Персонаж'; text.textContent = 'Картка журналіста, його характеристики, навички та розвиток будуть доступні в цьому розділі.'; }
  }));
})();