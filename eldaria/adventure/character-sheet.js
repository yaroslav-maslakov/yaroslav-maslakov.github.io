(() => {
  const overlay = document.getElementById('characterSheet');
  const openButton = document.querySelector('.character-tab');
  const closeButton = document.querySelector('.character-close');
  const canvas = document.getElementById('folioCanvas');
  const image = document.getElementById('folioPageImage');
  const content = document.getElementById('folioPageContent');
  const status = document.getElementById('folioSaveStatus');
  if (!overlay || !openButton || !closeButton || !canvas || !image || !content) return;

  const STORAGE_KEY = 'eldaria-character-sheet-v1';
  const pages = {
    person: { file: 'person-active', title: 'Персонаж' },
    development: { file: 'development', title: 'Розвиток' },
    abilities: { file: 'abilities', title: 'Здібності' },
    knowledge: { file: 'knowledge', title: 'Знання' },
    equipment: { file: 'equipment', title: 'Спорядження' }
  };
  const statNames = {
    strength: 'Сила', dexterity: 'Спритність', constitution: 'Витривалість',
    intelligence: 'Інтелект', wisdom: 'Мудрість', charisma: 'Харизма'
  };
  const defaults = {
    page: 'person',
    name: 'Журналіст',
    origin: 'Чужинець із сучасного світу',
    level: 1,
    xp: 0,
    nextLevelXp: 100,
    stats: { strength: 10, dexterity: 10, constitution: 8, intelligence: 14, wisdom: 14, charisma: 10 },
    skills: [
      { name: 'Спостережливість', rank: 1 },
      { name: 'Пошук інформації', rank: 2 },
      { name: 'Аналітика', rank: 1 },
      { name: 'Переконання', rank: 0 },
      { name: 'Виживання', rank: 0 },
      { name: 'Спритність рук', rank: 0 }
    ],
    abilities: [
      { name: 'Уважне око', description: 'Помічає дрібні деталі та невідповідності.' },
      { name: 'Журналістське чуття', description: 'Вміє знаходити зв’язки між подіями.' },
      { name: 'Сила слова', description: 'Може переконувати співрозмовників.' }
    ],
    talents: [
      { name: 'Спостереження', description: 'Пасивний талант', active: true },
      { name: 'Пам’ять', description: 'Пасивний талант', active: false },
      { name: 'Імпровізація', description: 'Пасивний талант', active: false },
      { name: 'Витримка', description: 'Пасивний талант', active: false }
    ],
    discoveries: [
      'Прокинувся в невідомому лісі.',
      'Має при собі блокнот та олівець.',
      '', ''
    ],
    places: ['Невідомий ліс', '', ''],
    people: ['Поки нікого не зустрів', '', ''],
    journal: ['Потрібно з’ясувати, де я опинився.', '', '', ''],
    condition: { health: 3, fatigue: 1, hunger: 1, thirst: 1 },
    tree: [true, false, false, false, false, false, false, false, false, false],
    equipment: [
      { id: 'notebook', name: 'Блокнот', slot: 'Особисте', equipped: true, bonuses: {} },
      { id: 'pencil', name: 'Олівець', slot: 'Особисте', equipped: true, bonuses: {} }
    ],
    inventory: []
  };

  const clone = value => JSON.parse(JSON.stringify(value));
  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (!saved || typeof saved !== 'object') return clone(defaults);
      return {
        ...clone(defaults), ...saved,
        stats: { ...defaults.stats, ...(saved.stats || {}) },
        condition: { ...defaults.condition, ...(saved.condition || {}) },
        skills: Array.isArray(saved.skills) ? saved.skills : clone(defaults.skills),
        abilities: Array.isArray(saved.abilities) ? saved.abilities : clone(defaults.abilities),
        talents: Array.isArray(saved.talents) ? saved.talents : clone(defaults.talents),
        discoveries: Array.isArray(saved.discoveries) ? saved.discoveries : clone(defaults.discoveries),
        places: Array.isArray(saved.places) ? saved.places : clone(defaults.places),
        people: Array.isArray(saved.people) ? saved.people : clone(defaults.people),
        journal: Array.isArray(saved.journal) ? saved.journal : clone(defaults.journal),
        tree: Array.isArray(saved.tree) ? saved.tree : clone(defaults.tree),
        equipment: Array.isArray(saved.equipment) ? saved.equipment : clone(defaults.equipment),
        inventory: Array.isArray(saved.inventory) ? saved.inventory : []
      };
    } catch (_) { return clone(defaults); }
  }
  let state = loadState();
  let currentPage = pages[state.page] ? state.page : 'person';

  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const mod = score => Math.floor((Number(score) - 10) / 2);
  const signed = value => Number(value) >= 0 ? '+' + Number(value) : String(value);
  const equipmentBonus = key => state.equipment.reduce((sum, item) =>
    sum + (item.equipped ? Number((item.bonuses || {})[key] || 0) : 0), 0);
  const effective = key => Number(state.stats[key] || 0) + equipmentBonus(key);
  const save = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, page: currentPage }));
      status.textContent = 'Збережено на цьому пристрої.';
    } catch (_) {
      status.textContent = 'Не вдалося зберегти дані браузера. Перевір доступне місце та налаштування приватності.';
    }
  };

  const input = (label, value, field, type = 'text', extra = '') =>
    '<label class="folio-field"><span>' + label + '</span><input ' + extra +
    ' type="' + type + '" value="' + esc(value) + '" data-field="' + field + '"></label>';
  const area = (label, value, field) =>
    '<label class="folio-field folio-area"><span>' + label + '</span><textarea data-field="' + field + '">' + esc(value) + '</textarea></label>';
  const heading = title => '<h3 class="folio-panel-title">' + title + '</h3>';
  const statRow = key => '<div class="folio-stat-row">' +
    '<span>' + statNames[key] + '</span>' +
    '<input aria-label="' + statNames[key] + '" type="number" min="1" max="30" value="' + Number(state.stats[key]) + '" data-stat="' + key + '">' +
    '<strong class="folio-modifier">' + signed(mod(effective(key))) + '</strong>' +
    (equipmentBonus(key) ? '<small>спорядження ' + signed(equipmentBonus(key)) + '</small>' : '') +
    '</div>';

  function personPage() {
    return '<div class="folio-person">' +
      '<div class="folio-person-id">' + input('Ім’я', state.name, 'name') + input('Рівень', state.level, 'level', 'number', 'min="1" max="99"') + input('Досвід', state.xp, 'xp', 'number', 'min="0"') + '</div>' +
      '<section class="folio-person-stats">' + heading('Характеристики') + Object.keys(statNames).map(statRow).join('') + '</section>' +
      '<section class="folio-person-skills">' + heading('Навички') + state.skills.slice(0,4).map((s,i) => input('Навичка ' + (i+1), s.name, 'skill-name-' + i)).join('') + '</section>' +
      '<section class="folio-person-abilities">' + heading('Особливі здібності') + state.abilities.slice(0,3).map((a,i) => '<div class="folio-compact"><b>' + esc(a.name) + '</b><span>' + esc(a.description) + '</span></div>').join('') + '</section>' +
      '<section class="folio-person-discoveries">' + heading('Знання та відкриття') + state.discoveries.slice(0,4).map((v,i) => input('Запис ' + (i+1),v,'discovery-'+i)).join('') + '</section>' +
      '<section class="folio-person-condition">' + heading('Стан персонажа') + Object.entries({health:'Здоров’я',fatigue:'Втома',hunger:'Голод',thirst:'Спрага'}).map(([k,n]) => '<label class="folio-meter"><span>'+n+'</span><input type="range" min="0" max="5" value="'+state.condition[k]+'" data-condition="'+k+'"><b>'+state.condition[k]+'/5</b></label>').join('') + '</section>' +
      '<section class="folio-person-gear">' + heading('Спорядження') + state.equipment.filter(x=>x.equipped).map(x=>'<span class="folio-chip">'+esc(x.name)+'</span>').join(' ') + '</section>' +
      '</div>';
  }
  function developmentPage() {
    const xpPercent = Math.max(0,Math.min(100,(Number(state.xp)/Math.max(1,Number(state.nextLevelXp)||100))*100));
    return '<div class="folio-development">' +
      '<div class="folio-dev-top"><div><b>'+esc(state.name)+'</b><span>Рівень '+state.level+'</span></div><div><b>'+state.xp+' / '+state.nextLevelXp+' XP</b><span class="folio-progress"><i style="width:'+xpPercent+'%"></i></span></div></div>' +
      '<section class="folio-dev-skills">'+heading('Майстерність')+state.skills.map((s,i)=>'<label class="folio-skill"><span>'+input('Навичка '+(i+1),s.name,'skill-name-'+i)+'</span><input type="range" min="0" max="5" value="'+s.rank+'" data-skill-rank="'+i+'"><b>'+s.rank+'/5</b></label>').join('')+'</section>' +
      '<section class="folio-dev-tree">'+heading('Шлях розвитку')+'<div class="folio-tree-nodes">'+state.tree.map((active,i)=>'<button type="button" class="folio-tree-node '+(active?'is-open':'')+'" data-tree="'+i+'" aria-pressed="'+active+'" aria-label="Вузол розвитку '+(i+1)+'">'+(active?'✦':'')+'</button>').join('')+'</div><p>Обирай доступні вузли розвитку. Їхні умови та винагороди будуть пов’язані з ігровими подіями.</p></section>' +
      '<section class="folio-dev-rewards">'+heading('Досягнення та нагороди')+input('Наступна ціль','', 'nextGoal')+input('Нагорода','', 'nextReward')+'</section>' +
      '</div>';
  }
  function abilitiesPage() {
    return '<div class="folio-abilities"><section class="folio-ability-feature">'+heading('Особливі здібності')+state.abilities.map((a,i)=>'<div class="folio-ability-row">'+input('Назва '+(i+1),a.name,'ability-name-'+i)+area('Опис',a.description,'ability-desc-'+i)+'</div>').join('')+'</section>' +
      '<section class="folio-ability-list">'+heading('Уміння та прийоми')+state.skills.slice(0,6).map((s,i)=>'<div class="folio-ability-card"><b>'+esc(s.name)+'</b><span>Рівень майстерності: '+s.rank+'/5</span><small>Бонус: '+signed(s.rank)+'</small></div>').join('')+'</section>' +
      '<section class="folio-talents">'+heading('Таланти та пасивні ефекти')+state.talents.map((t,i)=>'<label class="folio-talent"><input type="checkbox" data-talent="'+i+'" '+(t.active?'checked':'')+'><span><b>'+esc(t.name)+'</b><small>'+esc(t.description)+'</small></span></label>').join('')+'</section></div>';
  }
  function knowledgePage() {
    return '<div class="folio-knowledge"><section class="folio-knowledge-top">'+heading('Важливі відкриття')+state.discoveries.map((v,i)=>input('Відкриття '+(i+1),v,'discovery-'+i)).join('')+'</section>' +
      '<section class="folio-knowledge-places">'+heading('Місця та мапи')+state.places.map((v,i)=>input('Місце '+(i+1),v,'place-'+i)).join('')+'</section>' +
      '<section class="folio-knowledge-people">'+heading('Люди та фракції')+state.people.map((v,i)=>input('Знайомство '+(i+1),v,'people-'+i)).join('')+'</section>' +
      '<section class="folio-knowledge-journal">'+heading('Щоденник мандрівника')+state.journal.map((v,i)=>input('Нотатка '+(i+1),v,'journal-'+i)).join('')+'</section></div>';
  }
  function equipmentPage() {
    const gear = state.equipment.concat(state.inventory);
    return '<div class="folio-equipment"><section class="folio-gear-slots">'+heading('Екіпірування')+['Голова','Амулет','Плечі','Зброя','Торс','Щит','Руки','Пояс','Ноги','Черевики'].map(slot=>{const item=gear.find(x=>x.slot===slot&&x.equipped);return '<div class="folio-slot"><span>'+slot+'</span><b>'+esc(item?item.name:'—')+'</b></div>';}).join('')+'</section>' +
      '<section class="folio-inventory">'+heading('Інвентар')+gear.map((item,i)=>'<div class="folio-item-row"><label><input type="checkbox" data-equipped="'+item.id+'" '+(item.equipped?'checked':'')+'><span>'+esc(item.name)+'</span></label><small>'+esc(item.slot||'Різне')+'</small></div>').join('')+
      '<form class="folio-add-item" id="folioAddItem"><input name="itemName" placeholder="Назва нового предмета" required><select name="itemSlot"><option>Різне</option><option>Зброя</option><option>Торс</option><option>Щит</option><option>Голова</option><option>Амулет</option><option>Руки</option><option>Пояс</option><option>Ноги</option><option>Черевики</option></select><button type="submit">Додати</button></form></section>' +
      '<section class="folio-item-details">'+heading('Властивості предметів')+gear.map(item=>'<div class="folio-bonus-row"><b>'+esc(item.name)+'</b>'+Object.keys(statNames).map(k=>'<label>'+statNames[k]+' <input type="number" min="-5" max="5" value="'+Number((item.bonuses||{})[k]||0)+'" data-item-bonus="'+item.id+'" data-bonus-stat="'+k+'"></label>').join('')+'</div>').join('')+'</section>' +
      '<section class="folio-equipment-total">'+heading('Поточні бонуси')+Object.keys(statNames).map(k=>'<span>'+statNames[k]+': <b>'+signed(equipmentBonus(k))+'</b></span>').join('')+'</section></div>';
  }

  function render() {
    const page = pages[currentPage] ? currentPage : 'person';
    currentPage = page;
    canvas.dataset.page = page;
    image.src = '/eldaria/assets/eldaria-character-sheet-' + pages[page].file + '.webp';
    image.alt = 'Сторінка сувою: ' + pages[page].title;
    content.innerHTML = ({
      person: personPage, development: developmentPage, abilities: abilitiesPage,
      knowledge: knowledgePage, equipment: equipmentPage
    })[page]();
    canvas.querySelectorAll('[data-folio-page]').forEach(button => {
      const active = button.dataset.folioPage === page;
      button.setAttribute('aria-current', active ? 'page' : 'false');
      button.tabIndex = active ? 0 : -1;
    });
    save();
  }

  function updateField(field, value) {
    if (field === 'name') state.name = value;
    else if (field === 'level' || field === 'xp') state[field] = Math.max(0,Number(value)||0);
    else if (/^skill-name-\d+$/.test(field)) state.skills[Number(field.split('-').pop())].name = value;
    else if (/^discovery-\d+$/.test(field)) state.discoveries[Number(field.split('-').pop())] = value;
    else if (/^place-\d+$/.test(field)) state.places[Number(field.split('-').pop())] = value;
    else if (/^people-\d+$/.test(field)) state.people[Number(field.split('-').pop())] = value;
    else if (/^journal-\d+$/.test(field)) state.journal[Number(field.split('-').pop())] = value;
    else if (/^ability-name-\d+$/.test(field)) state.abilities[Number(field.split('-').pop())].name = value;
    else if (/^ability-desc-\d+$/.test(field)) state.abilities[Number(field.split('-').pop())].description = value;
    else if (field === 'nextGoal' || field === 'nextReward') state[field] = value;
  }
  function openSheet() {
    overlay.hidden = false;
    document.body.classList.add('character-sheet-open');
    render();
    closeButton.focus();
  }
  function closeSheet() {
    overlay.hidden = true;
    document.body.classList.remove('character-sheet-open');
    openButton.focus();
  }

  openButton.addEventListener('click', openSheet);
  closeButton.addEventListener('click', closeSheet);
  overlay.addEventListener('click', event => { if (event.target === overlay) closeSheet(); });
  canvas.querySelector('.folio-tabs').addEventListener('click', event => {
    const button = event.target.closest('[data-folio-page]');
    if (!button) return;
    currentPage = button.dataset.folioPage;
    render();
  });
  content.addEventListener('change', event => {
    const target = event.target;
    if (target.dataset.field) updateField(target.dataset.field,target.value);
    if (target.dataset.stat) state.stats[target.dataset.stat] = Math.max(1,Math.min(30,Number(target.value)||1));
    if (target.dataset.condition) state.condition[target.dataset.condition] = Number(target.value);
    if (target.dataset.skillRank !== undefined) state.skills[Number(target.dataset.skillRank)].rank = Number(target.value);
    if (target.dataset.talent !== undefined) state.talents[Number(target.dataset.talent)].active = target.checked;
    if (target.dataset.equipped) {
      const item = state.equipment.concat(state.inventory).find(x=>x.id===target.dataset.equipped);
      if (item) item.equipped = target.checked;
    }
    if (target.dataset.itemBonus) {
      const item = state.equipment.concat(state.inventory).find(x=>x.id===target.dataset.itemBonus);
      if (item) { item.bonuses = item.bonuses || {}; item.bonuses[target.dataset.bonusStat] = Number(target.value)||0; }
    }
    save();
    if (target.dataset.stat || target.dataset.equipped || target.dataset.itemBonus || target.dataset.skillRank !== undefined || target.dataset.talent !== undefined) render();
  });
  content.addEventListener('submit', event => {
    if (event.target.id !== 'folioAddItem') return;
    event.preventDefault();
    const form = new FormData(event.target);
    const name = String(form.get('itemName')||'').trim();
    if (!name) return;
    state.inventory.push({id:'item-'+Date.now(),name,slot:String(form.get('itemSlot')||'Різне'),equipped:false,bonuses:{}});
    render();
  });
  content.addEventListener('click', event => {
    const node = event.target.closest('[data-tree]');
    if (!node) return;
    const index = Number(node.dataset.tree);
    if (index > 0 && !state.tree[index-1]) {
      status.textContent = 'Спершу відкрий попередній вузол цього шляху.';
      return;
    }
    state.tree[index] = !state.tree[index];
    render();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !overlay.hidden) closeSheet();
  });
  render();
})();