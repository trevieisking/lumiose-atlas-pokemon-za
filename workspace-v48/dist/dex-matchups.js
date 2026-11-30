/* Pokédex matchups share the existing Atlas type chart; no remote data or saved state. */
(() => {
  'use strict';
  const rules = window.ATLAS_TYPE_RULES;
  if (!Array.isArray(rules) || rules.length !== 18) return;
  const rows = new Map(rules.map(row => [row.type, row]));
  const factor = (row, defender) => row.zero.includes(defender) ? 0 :
    row.super.includes(defender) ? 2 : row.half.includes(defender) ? 0.5 : 1;

  function calculate(typing) {
    const types = [...new Set(typing.split('/').map(type => type.trim()))];
    if (types.length < 1 || types.length > 2 || types.some(type => !rows.has(type))) return null;
    const incoming = {4: [], 2: [], 0.5: [], 0.25: [], 0: []};
    for (const row of rules) {
      const multiplier = types.reduce((result, type) => result * factor(row, type), 1);
      if (multiplier !== 1) incoming[multiplier].push(row.type);
    }
    return {incoming, outgoing: types.map(type => [type, [...rows.get(type).super]])};
  }

  function install(card) {
    const where = card.querySelector('.dex-location');
    const typing = card.querySelector('.dex-types')?.textContent;
    if (!where || !typing || where.querySelector('[data-dex-matchups]')) return;
    const result = calculate(typing);
    if (!result) return;

    const panel = document.createElement('section');
    panel.className = 'dex-matchups';
    panel.dataset.dexMatchups = '';
    const title = document.createElement('h3');
    title.textContent = 'Battle matchups';
    panel.append(title);
    function line(label, text) {
      const p = document.createElement('p');
      const strong = document.createElement('strong');
      strong.textContent = label + ':';
      p.append(strong, ' ' + text);
      panel.append(p);
    }
    const {incoming, outgoing} = result;
    for (const [amount, label] of [
      [4, 'Biggest weakness, four times damage'],
      [2, 'Weak to, double damage'],
      [0.5, 'Resists, half damage'],
      [0.25, 'Strongly resists, quarter damage'],
      [0, 'Immune to'],
    ]) {
      if (incoming[amount].length) line(label, incoming[amount].join(', ') + '.');
    }
    if (!incoming[4].length && !incoming[2].length) line('Weaknesses', 'None under standard type rules.');
    for (const [type, defenders] of outgoing) {
      if (defenders.length) line(type + ' moves are strong against', defenders.join(', ') + ' types.');
      else line(type + ' moves', 'No type takes super-effective damage from these moves.');
    }
    const note = document.createElement('p');
    note.className = 'dex-matchup-note';
    note.textContent = 'Standard matchups for the non-Mega typing shown. The attack strengths are against single types; two defending types are combined. Some moves and special battles can change these rules.';
    const link = document.createElement('a');
    link.href = 'type-chart.html';
    link.textContent = 'Check a two-type opponent';
    panel.append(note, link);
    where.append(panel);
  }

  window.ATLAS_DEX_MATCHUPS = {calculate};
  const grid = document.getElementById('dexGrid');
  if (!grid) return;
  const openCard = '.dex-card.open';
  for (const card of grid.querySelectorAll(openCard)) install(card);
  new MutationObserver(records => {
    for (const {target, addedNodes} of records) {
      if (target === grid) for (const node of addedNodes) if (node.nodeType === 1 && node.matches(openCard)) install(node);
      if (target.parentElement === grid && target.matches(openCard)) install(target);
    }
  }).observe(grid, {childList: true, subtree: true, attributes: true, attributeFilter: ['class']});
})();
