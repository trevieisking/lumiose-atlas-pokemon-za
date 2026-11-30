import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import test from 'node:test';
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const context = {window: {}, document: {getElementById: () => null}};
runInNewContext(read('type-chart-data.js') + '\n' + read('dex-matchups.js'), context);
const {calculate} = context.window.ATLAS_DEX_MATCHUPS;
const result = type => JSON.parse(JSON.stringify(calculate(type)));

test('dual typings multiply, nullify and cancel incoming damage', () => {
  const dragonite = result('Dragon / Flying').incoming;
  assert.deepEqual(dragonite[4], ['Ice']);
  assert.deepEqual(dragonite[2], ['Rock', 'Dragon', 'Fairy']);
  assert.deepEqual(dragonite[0], ['Ground']);
  assert.deepEqual(dragonite[0.25], ['Grass']);
  assert.ok(!Object.values(dragonite).flat().includes('Electric'));
  const camerupt = result('Fire / Ground').incoming;
  assert.deepEqual(camerupt[4], ['Water']);
  assert.deepEqual(camerupt[2], ['Ground']);
  assert.deepEqual(camerupt[0], ['Electric']);
  assert.deepEqual(result('Steel / Fairy').incoming[0], ['Poison', 'Dragon']);
});
test('same-type attack strengths are kept separate; Normal has no super-effective matchups', () => {
  assert.deepEqual(result('Fire / Ground').outgoing, [
    ['Fire', ['Grass', 'Ice', 'Bug', 'Steel']],
    ['Ground', ['Fire', 'Electric', 'Poison', 'Rock', 'Steel']],
  ]);
  assert.deepEqual(result('Normal').outgoing, [['Normal', []]]);
  assert.deepEqual(result('Steel / Steel'), result('Steel'));
  assert.equal(calculate('Mystery / Dragon'), null);
});
test('every existing Lumiose and Hyperspace entry uses a supported typing', () => {
  const source = read('src/sections/pokedex.html');
  const base = [...source.matchAll(/class="dex-types">([^<]+)<\/span>/g)];
  runInNewContext(read('home-dex-data.js'), context);
  const hyper = context.window.ATLAS_HOME_SOURCE.records.filter(row => row.group === 'Hyperspace');
  assert.equal(base.length, 232);
  assert.equal(hyper.length, 132);
  for (const typer of [...base.map(row => row[1]), ...hyper.map(row => row.types)]) {
    assert.ok(calculate(typer), typer);
  }
  const template = read('src/template.html');
  const index = read('index.html');
  for (const doc of [template, index]) {
    assert.match(doc, /src="type-chart-data.js"><\/script><script defer src="dex-matchups.js"/);
  }
});

test('all 232 authored cards use the approved habitat-first layout and six retained stats', () => {
  const source = read('src/sections/pokedex.html');
  const cards = [...source.matchAll(/<article class="dex-card" id="dex-base-(\d+)" data-dex-field-preview>[\s\S]*?<\/article>/g)];
  assert.equal(cards.length, 232);
  for (const [, id] of cards) assert.ok(+id >= 1 && +id <= 232, id);
  for (const [card, id] of cards) {
    assert.match(card, /class="dex-location"[\s\S]*class="dex-field-stats"/, id);
    assert.equal((card.match(/class="stat-row"/g) || []).length, 6, id);
  }
});
