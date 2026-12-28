(() => {
  const overlay = document.getElementById('characterSheet');
  const openButton = document.querySelector('.character-tab');
  const closeButton = document.querySelector('.character-close');
  if (!overlay || !openButton || !closeButton) return;

  // One character record is the source for all displayed values.
  // Initial scores are a working draft from the approved profile, not final balance.
  const character = {
    name: 'Журналіст',
    origin: 'Чужинець із сучасного світу',
    levelLabel: 'Початок шляху',
    stats: [
      { key: 'strength', name: 'Сила', value: 10, tier: 'Середня' },
      { key: 'dexterity', name: 'Спритність', value: 10, tier: 'Середня' },
      { key: 'constitution', name: 'Витривалість', value: 8, tier: 'Низька' },
      { key: 'intelligence', name: 'Інтелект', value: 14, tier: 'Висока' },
      { key: 'wisdom', name: 'Мудрість', value: 14, tier: 'Висока' },
      { key: 'charisma', name: 'Харизма', value: 10, tier: 'Середня' }
    ],
    skills: [],
    abilities: [],
    discoveries: [
      { label: 'Місцева мова', value: 'Не відома' },
      { label: 'Знання Ельдарії', value: 'Ще не здобуті' }
    ],
    condition: [
      { label: 'Фізичний стан', value: 'Визначається пригодою' },
      { label: 'Тимчасові ефекти', value: 'Немає записаних' }
    ],
    inventory: [
      { id: 'notebook', name: 'Блокнот', modifiers: {} },
      { id: 'pencil', name: 'Олівець', modifiers: {} }
    ]
  };

  const signed = value => value >= 0 ? '+' + value : String(value);
  const modifier = score => Math.floor((score - 10) / 2);

  // Equipment modifiers change the effective score first; the D20 modifier is then recalculated.
  // Direct bonuses to a particular check are kept in checkBonuses and are not folded into the score.
  const equipmentBonuses = character.inventory.reduce((sum, item) => {
    Object.entries(item.modifiers || {}).forEach(([key, value]) => {
      sum[key] = (sum[key] || 0) + Number(value || 0);
    });
    return sum;
  }, {});
  const directCheckBonuses = character.inventory.reduce((sum, item) => {
    Object.entries(item.checkBonuses || {}).forEach(([key, value]) => {
      sum[key] = (sum[key] || 0) + Number(value || 0);
    });
    return sum;
  }, {});
  const effectiveStats = Object.fromEntries(character.stats.map(stat => [
    stat.key, stat.value + (equipmentBonuses[stat.key] || 0)
  ]));
  overlay.dataset.effectiveStats = JSON.stringify(effectiveStats);
  overlay.dataset.directCheckBonuses = JSON.stringify(directCheckBonuses);

  const statList = document.getElementById('characterStats');
  statList.innerHTML = character.stats.map(stat => {
    const effectiveValue = effectiveStats[stat.key];
    const mod = modifier(effectiveValue);
    const itemBonus = equipmentBonuses[stat.key] || 0;
    return '<div class="character-stat">' +
      '<span class="character-stat-name">' + stat.name + '</span>' +
      '<span class="character-stat-meta"><b class="character-stat-value">' + effectiveValue + '</b><b class="character-stat-mod">' + signed(mod) + '</b></span>' +
      '<span class="character-stat-level">' + stat.tier + (itemBonus ? ' · предмет ' + signed(itemBonus) : '') + ' · робоче значення</span>' +
    '</div>';
  }).join('');

  const renderFacts = (id, rows) => {
    document.getElementById(id).innerHTML = rows.map(row =>
      '<div class="character-fact"><span>' + row.label + '</span><strong>' + row.value + '</strong></div>'
    ).join('');
  };
  renderFacts('characterDiscoveries', character.discoveries);
  renderFacts('characterCondition', character.condition);

  document.getElementById('characterSkills').textContent = character.skills.length
    ? character.skills.join(' · ')
    : 'Опанованих навичок поки не зафіксовано. Вони відкриватимуться через практику, навчання та сюжет.';
  document.getElementById('characterAbilities').textContent = character.abilities.length
    ? character.abilities.join(' · ')
    : 'Особливі здібності відкриватимуться разом із розвитком героя та подіями пригоди.';
  document.getElementById('characterInventory').innerHTML = character.inventory.map(item =>
    '<span class="character-item" data-item-id="' + item.id + '">' + item.name + '</span>'
  ).join('');

  // Equipment modifiers are applied to the effective score before its modifier is calculated.
  // Direct check bonuses remain separate so the same effect is never counted twice.
  const equipmentBonuses = character.inventory.reduce((sum, item) => {
    Object.entries(item.modifiers || {}).forEach(([key, value]) => {
      sum[key] = (sum[key] || 0) + Number(value || 0);
    });
    return sum;
  }, {});
  const effectiveStats = Object.fromEntries(character.stats.map(stat => [
    stat.key, stat.value + (equipmentBonuses[stat.key] || 0)
  ]));
  overlay.dataset.effectiveStats = JSON.stringify(effectiveStats);

  function openSheet() {
    overlay.hidden = false;
    document.body.classList.add('character-sheet-open');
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
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !overlay.hidden) closeSheet();
  });
})();
