import fs from 'node:fs';import assert from 'node:assert/strict';
const root=process.argv[2]||'_site/workspace-v48/dist';
const js=fs.readFileSync(root+'/atlas-search-overlay.mjs','utf8');
const rows=JSON.parse(fs.readFileSync(root+'/atlas-search-index.json')).entries;
import vm from 'node:vm';
const make=vm.runInNewContext(js.slice(js.indexOf('const TYPES'),js.indexOf('function mount'))+`
rows=>{
 const prepared=rows.map(row=>{
   const titleFold=folded(row.title), keys=folded([TYPES[row.type],...row.keywords].join(' '));
   return {...row,titleFold,keys,search:titleFold+' '+keys+' '+folded(row.summary)};
 });
 return (_rows,query)=>rank(prepared,query);
}`);
const rank=make(rows);
const species=rows.filter(r=>r.type==='pokemon');
assert.equal(species.length,364);
assert.equal(new Set(rows.map(r=>r.id)).size, rows.length);
let count=0;
for(const row of species){
 const f=row.dexFacts;
 for(const query of [row.title,'where to catch '+row.title,row.title+' weaknesses',row.title+' base stats','National '+f.national,f.region+' Pokédex '+f.number]){
  const hit=rank(rows,query)[0]; assert.equal(hit?.id,row.id,query);assert.equal(hit.href, query.startsWith('where to catch ') && f.legendHref ? f.legendHref : row.href);assert.ok(hit.summary);count++;
 }
}
for(const [q,id,clue] of [
 ['Abra location','dex-lumiose-62',/ladder.*roofs/i],
 ['Pikachu weaknesses','dex-lumiose-53',/2×: Ground/],
 ['where to catch Feebas',null,/Water 2★/],
 ['Alpha Pikachu','dex-lumiose-53',/Wild Zone 6/],
 ['Alpha Dratini','topic-alpha-dratini',/Vert Sector 6/],
 ['Staryu at night','dex-lumiose-36',/night/i],
 ['Hawlucha weather','dex-lumiose-181',/weather/i],
 ['how to evolve Yamask','dex-hyperspace-59',/Galarian Yamask.*49 HP/],
 ['Dratini evolution','dex-lumiose-145',/Dragonair.*30/],
 ['Farfetchd',null,/Normal/],
 ['Porygon Z stats','dex-hyperspace-13',/Base stat total/],
 ['Goomy sewers','dex-lumiose-165',/Side Mission 57/],
 ['TM144','tm-catalogue-144',/Side Mission 124/],
 ['Sewers Map','topic-sewers-map',/Main Access/],
 ['Zygarde Gardevoir','topic-zygarde',/Draining Kiss/],
 ['TM098','main-sewers-waterfall',/Fire move/],
]){
 const hit=rank(rows,q)[0];if(id) assert.equal(hit?.id,id,q);assert.match(hit?.summary||'',clue,q);count++;
}
const formRows=species.filter(r=>r.dexFacts.forms?.length);
assert.equal(formRows.length,13);
assert.equal(formRows.reduce((n,row)=>n+row.dexFacts.forms.length,0),33);
for(const row of formRows)for(const form of row.dexFacts.forms)for(const alias of form.aliases){
  const result=rank(rows,'where to catch '+alias)[0];
  assert.equal(result?.id,row.id,alias);assert.equal(result.title,form.name,alias);
  for (const [rank,type,level] of form.pools) assert(result.summary.includes(rank+'★ '+type+': Lv. '+level),alias);
  count++;
}
for(const [query,title,target] of [
  ['Alolan Meowth','Alolan Meowth',/1★ Dark: Lv\. 17–19/],
  ['where to catch Rotom Wash','Wash Rotom',/5★ Electric: Lv\. 54–56/],
  ['where to catch Galarian Farfetchd','Galarian Farfetch’d',/3★ Fighting/],
  ['Gimmighoul chest form','Gimmighoul (Chest Form)',/Special Scan candidate.*5★ Ghost/],
  ['Alolan Meowth stats','Alolan Meowth',/does not have a separate/],
  ['Kantonian Meowth stats','Kantonian Meowth',/Normal.*Base stat total/],
  ['Mega Charizard X weaknesses','Charizard',/No separate answer/],
  ['evolve Galarian Yamask','Galarian Yamask',/49 HP/],
]){
  const result=rank(rows,query)[0];assert.equal(result?.title,title,query);assert.match(result.summary,target,query);count++;
}
for(const [query, species, line] of [
  ['Shiny Yveltal','yveltal',/password is due on 10 December/],
  ['when can I claim Shiny Yveltal','yveltal',/4 February 2027/],
  ['Yveltal code','yveltal',/Get with Code\/Password/],
  ['Shiny Xerneas','xerneas',/Level 100.*CELEBRATE30TH/],
  ['what is the Xerneas Mystery Gift password','xerneas',/CELEBRATE30TH/],
]){
  const hit=rank(rows,query)[0];
  assert.equal(hit?.href,'rewards.html#gift-shiny-'+species,query);
  assert.match(hit.summary,line,query);
  if(species==='yveltal')assert.doesNotMatch(hit.summary,/CELEBRATE30TH|Level 100|perfect IV/);
  count++;
}
const legends = species.filter(row=>row.dexFacts.legendHref);
assert.equal(legends.length,20);
for(const row of legends)for(const query of ['where to catch '+row.title,'how do I catch '+row.title]){
 const hit=rank(rows,query)[0];
 assert.equal(hit?.id,row.id,query);
 assert.equal(hit.href,row.dexFacts.legendHref,query);
 assert.equal(hit.summary,row.dexFacts.legendRoute,query);
 count++;
}
for(const [query,href,clue] of [
 ['Darkrai catch','legendaries.html#legend-darkrai',/50,000.*Bad Dreams Cruller.*Prism Tower.*Lv. 85/],
 ['how do I catch Rayquaza','legendaries.html#legend-rayquaza',/Groudon and Kyogre.*100,000.*Hotel Z.*Lv. 85/],
 ['where to catch Keldeo','legendaries.html#legend-keldeo',/sixth-scan.*any eligible Legendary/],
 ['how to beat Darkrai','mega-dimension.html#hyper-11',/Dark Void/],
 ['Rayquaza boss','mega-dimension.html#hyper-12',/Delta Stream/],
 ['TM026','items.html#tm-026',/Holovator.*Roto-Glide.*Aymlis Park/],
 ['TM058','items.html#tm-058',/Holovator.*north side/],
]){
 const hit=rank(rows,query)[0]; assert.equal(hit?.href,href,query); assert.match(hit.summary,clue,query); count++;
}
for(const [query,id,answer] of [
 ['what level does Abra evolve','dex-lumiose-62',/Kadabra.*Lv\. 16.*choose Evolve/],
 ['Kadabra evolution','dex-lumiose-63',/Alakazam.*Trade Kadabra.*Wild Zone 20.*How to get Kadabra.*Lv\. 16/],
 ['how to evolve Abra into Kadabra','dex-lumiose-63',/From Abra.*Lv\. 16/],
 ['how to evolve Kadabra to Alakazam','dex-lumiose-64',/Trade Kadabra.*separate no-trade catch/],
 ['Fletchinder evolution','dex-lumiose-11',/Talonflame.*Lv\. 35/],
 ['how to evolve Magikarp','dex-lumiose-32',/Gyarados.*Lv\. 20/],
 ['Garbodor evolution','dex-lumiose-50',/Trubbish.*Lv\. 36/],
 ['how do I evolve Pichu into Pikachu','dex-lumiose-53',/From Pichu.*160 friendship.*No day or night restriction/],
 ['Pikachu evolution','dex-lumiose-53',/Raichu.*Thunder Stone.*Pichu.*160 friendship/],
 ['Pidgeotto evolution','dex-lumiose-22',/Pidgeot.*Lv\. 36.*How to get Pidgeotto.*From Pidgey.*Lv\. 18/],
 ['how to evolve Goomy','dex-lumiose-165',/Sliggoo.*Lv\. 40.*No rain is required/],
 ['how to evolve Sliggoo into Goodra','dex-lumiose-167',/Sliggoo.*Lv\. 50.*raining in Lumiose/],
 ['where to catch Abra','dex-lumiose-62',/Wild Zone 5.*ladder/],
]){
 const hit=rank(rows,query)[0]; assert.equal(hit?.id,id,query); assert.match(hit.summary,answer,query); count++;
}

const screwPhotos=rows.filter(r=>r.screwPhotoFind);
assert.equal(screwPhotos.length,30);
for(const photo of screwPhotos){
  assert.doesNotMatch(photo.summary,/^Collectible find|^Pickup notification/i);
  assert.equal(rank(rows,'screw find '+photo.screwPhotoFind)[0]?.id,photo.id);
  count++;
}
for(let n=1;n<=100;n++){
  for(const query of ['Colourful Screw #'+n,'where is screw '+n,'where do I find the colorful screw '+n, 'how do I get screw '+String(n).padStart(3,'0')]){
    const hit=rank(rows,query);
    assert.equal(hit.length,1,query);
    assert.equal(hit[0]?.id,'screw-'+n,query);
    assert.equal(hit[0]?.href,'index.html?screw='+n+'#items',query);
    count++;
  }
}
for(const q of ['Screw photos','photos of colorful screws','Colorful Screw gallery']){
  assert.equal(rank(rows,q)[0]?.href,'collectible-fieldbook.html#screw',q);
  count++;
}
for(const q of ['Screw photos Magenta 9','Colorful screws Magenta Sector 09','Screw Magenta Sector 9']){
  assert.equal(rank(rows,q).map(r=>r.screwPhotoFind).join(','),'55,56,65',q);
  count++;
}
for(const q of ['where is Screw 0','Screw 101','Screw photos Magenta 6','Screw photos Magenta 90']){
  assert.equal(rank(rows,q).length,0,q);
  count++;
}
assert.match(rank(rows,'screw find 66')[0].summary,/Lysandre Café/);
assert.match(rank(rows,'Colorful Screw #66')[0].summary,/Jaune/);
assert.match(rank(rows,'Screw photos Magenta 9')[0].summary,/blue-window facade/);
assert.match(rank(rows,'Screw photos Magenta 9')[1].summary,/purple banner/);
assert.match(rank(rows,'Screw photos Magenta 9')[2].summary,/short metal stairs/);
count+=5;
for (const q of ['TM19','TM019','TM 019']) {
  const hits = rank(rows,q);
  assert.equal(hits[0]?.href,'collectible-fieldbook.html#vert-9-hotel-z-rooftop-power-gem',q);
  assert.ok(hits.some(r => r.href === 'items.html#tm-019'),q);
  count++;
}
assert.equal(rank(rows,'Screw photos Bleu Sector 3')[0]?.href,'collectible-fieldbook.html#bleu-3-aymlis-park-scaffold-colorful-screw');
assert.equal(rank(rows,'Colorful Screw #70')[0]?.href,'index.html?screw=70#items');
count+=2;
for(const [n, name, slug] of [[62,'Flamethrower','wz17-north-rooftop-flamethrower'],[74,'Shadow Ball','coulant-waterway-rooftop-shadow-ball'],[101,'Electroweb','bleu-7-courtyard-electroweb']]){
 const href = 'collectible-fieldbook.html#'+slug;
 for(const q of ['TM'+n, 'TM '+String(n).padStart(3,'0')]){
  const hits=rank(rows,q);
  assert.equal(hits[0]?.href,href,q);
  assert.ok(hits.some(r=>r.href==='items.html#tm-'+String(n).padStart(3,'0')),q);
  count++;
 }
 const hit = rank(rows,name+' photos').find(r=>r.href===href);
 assert.ok(hit,name);
 count++;
}

for(const [q,href,answer] of [
 ['Poké Ball Pattern Vivillon','rewards.html#gift-poke-ball-vivillon',/Get via Internet, no password/],
 ['Vivillon gift','rewards.html#gift-poke-ball-vivillon',/26 February 2027/],
 ['Vivillon Mystery Gift','rewards.html#gift-poke-ball-vivillon',/Get via Internet/],
 ['Vivillon code','rewards.html#gift-poke-ball-vivillon',/no password/],
 ['Vivillon','index.html?dex=lumiose&pokemon=Vivillon#pokedex',/Bug\/Flying/],
 ['where to catch Vivillon','index.html?dex=lumiose&pokemon=Vivillon#pokedex',/Wild Zones 13, 20/],
 ['where to catch Steelix','index.html?dex=lumiose&pokemon=Steelix#pokedex',/Main Mission 40.*Wild Zone 3/],
 ['Steelix without trading','index.html?dex=lumiose&pokemon=Steelix#pokedex',/one-time encounter/],
 ['how to get Steelix without trading','index.html?dex=lumiose&pokemon=Steelix#pokedex',/No trade/],
 ['Alpha Steelix','index.html?dex=lumiose&pokemon=Steelix#pokedex',/Lv\. 70 Alpha Steelix/],
 ['where to find Alpha Steelix','index.html?dex=lumiose&pokemon=Steelix#pokedex',/one-time encounter/],
 ['how to evolve Onix into Steelix','index.html?dex=lumiose&pokemon=Steelix#pokedex',/Metal Coat/],
 ['Steelix weakness','index.html?dex=lumiose&pokemon=Steelix#pokedex',/Fire, Water, Fighting, Ground/],
 ['Steelixite','shops.html#shop-stones',/₽70,000/],
 ['Steelix mega stone','shops.html#shop-stones',/Stone Emporium/],
]){
 const hit=rank(rows,q)[0];assert.equal(hit?.href,href,q);assert.match(hit?.summary||'',answer,q);count++;
}
console.log(count,'lookup checks passed');
for(const [q,id,clue] of [
 ['Alpha Gardevoir before postgame','dex-lumiose-89',/Café Classe.*Lv\. 20.*Lv\. 30/],
 ['Gardevoir mega stone','topic-gardevoirite',/240 Mega Shards/],
 ['Gengar without trading','dex-lumiose-67',/Main Mission 20.*Old Building/],
 ['Alpha Gengar','dex-lumiose-67',/Wild Zone 20.*63–64/],
 ['how to evolve Haunter','dex-lumiose-66',/Gengar.*Trade Haunter/],
 ['Gengar mega stone','topic-gengarite',/50,000/],
 ['Alpha Pangoro early','dex-lumiose-48',/Wild Zone 3 survey.*Alpha Pancham.*Lv\. 32.*Dark type/],
 ['Alpha Pancham','dex-lumiose-47',/Alphas unlock.*finish the Wild Zone 3 survey.*19–20 Alpha Pancham/],
 ['how to evolve Pancham','dex-lumiose-47',/Lv\. 32.*Dark-type/],
 ['Pangoro Mission 40','dex-lumiose-48',/Main Mission 40.*Lv\. 70 Alpha Pangoro.*Wild Zone 9 rooftop.*Catch it/],
 ['Alpha Pangoro','dex-lumiose-48',/Wild Zone 3 survey.*Lv\. 32.*Lv\. 70.*Wild Zone 9.*Main Mission 40.*Lv\. 64–65.*Wild Zone 20/],
 ['where to catch Alpha Pangoro','dex-lumiose-48',/Wild Zone 3 survey.*Wild Zone 9.*Wild Zone 20/],
 ['where to get Gardevoir mega stone','topic-gardevoirite',/240 Mega Shards.*Quasartico/],
 ['how to get Gardevoirite','topic-gardevoirite',/240 Mega Shards.*Quasartico/],
 ['where to get Gengar mega stone','topic-gengarite',/50,000.*Stone Emporium/],
 ['how to get Gengarite','topic-gengarite',/50,000.*Stone Emporium/],
 ['how to evolve Ralts into Gardevoir','dex-lumiose-89',/Ralts → Kirlia.*Lv\. 20.*Kirlia → Gardevoir.*Lv\. 30/],
 ['how to evolve Ralts into Kirlia','dex-lumiose-88',/From Ralts:.*Lv\. 20/],
 ['how to evolve Kirlia into Gardevoir','dex-lumiose-89',/From Kirlia:.*Lv\. 30/],
 ['alpha catch rate','topic-catching-alphas',/stars.*3×/],
 ['where to spend Colourful Screws','topic-blue-canari-plush',/3 Colorful Screws/]
]){
 const hit=rank(rows,q)[0];assert.equal(hit?.id,id,q);assert.match(hit.summary,clue,q);
}
console.log('21 base-game Alpha lookups passed');
const verifiedRoutes = fs.readFileSync(root+'/dex-verified-routes.mjs','utf8');
const pangoro = verifiedRoutes.split('  "48": ')[1].split('\n')[0];
assert.match(pangoro,/After the credits, Main Mission 40.*Lv\. 70 Alpha Pangoro.*Wild Zone 9 rooftop/);
assert.match(pangoro,/Lv\. 64–65 Alpha Pangoro.*central Wild Zone 20 rotation/);
assert.match(pangoro,/alphas\.html#alpha-mission-40/);
console.log('Pangoro direct encounters remain distinct from the early evolution');

for(const q of ["TM8","TM008","TM 008","where is thunder wave","Thunder Wave photos","Hotel Z courtyard TM"]) {
 const hits=rank(rows,q);
 assert.equal(hits[0]?.href,'collectible-fieldbook.html#vert-8-hotel-z-courtyard-thunder-wave',q);
 if(q.toLowerCase().startsWith('tm')) assert.ok(hits.some(r=>r.href==='items.html#tm-008'),q);
}
console.log('Thunder Wave photo lookups passed');

for (const [id, queries] of [["topic-unlock-roto-glide",["roto glide","how to unlock roto glide","when do i get roto glide","how to glide in pokemon legends za"]],["topic-white-rooftop-web",["white web bridge","how to open white web bridge","what move opens spider webs"]]]) {
  for (const q of queries) {
    const hit = rank(rows,q)[0];
    assert.equal(hit?.id,id,q);
    assert.equal(hit.href,'walkthrough.html#mission-16',q);
  }
}
const powerGemPhoto = 'collectible-fieldbook.html#vert-9-hotel-z-rooftop-power-gem';
for (const [q,first] of [['Power Gem','items.html#tm-019'],['TM19',powerGemPhoto],['TM019',powerGemPhoto],['Power Gem photos',powerGemPhoto]]) {
  const hits = rank(rows,q);
  assert.equal(hits[0]?.href,first,q);
  assert.match(hits[0].summary,/ladder.*Roto-Glide.*white web bridge/,q);
  assert.ok(hits.some(hit=>hit.href===powerGemPhoto),q);
  if (q !== 'Power Gem photos') assert.ok(hits.some(hit=>hit.href==='items.html#tm-019'),q);
}
for (const [q,href] of [
  ['Main Mission 15','walkthrough.html#mission-15'],['Main Mission 16','walkthrough.html#mission-16'],
  ['Side Mission 9','side-missions.html#quest-9'],['Screw 19','index.html?screw=19#items'],
]) assert.equal(rank(rows,q)[0]?.href,href,q);
console.log('Rooftop access and Power Gem lookups passed');

for(const q of ["TM52","TM052","TM 052","Earth Power photos","Wild Zone 15 Earth Power","where is earth power","Café Ultimo rooftop TM"]) {
  const hits=rank(rows,q);
  assert.equal(hits[0]?.href,'collectible-fieldbook.html#wz15-cafe-ultimo-rooftop-earth-power',q);
  assert.match(hits[0].summary,/Holovator.*Side Mission 80.*upper Wild Zone 15 gate.*hedge/,q);
  if(q.startsWith("TM")) assert.ok(hits.some(r=>r.href==='items.html#tm-052'),q);
}
console.log("Earth Power photo and rooftop lookups passed");

for (const [query, href, answer] of [
  ['Rogue Mega Arena', 'mega-dimension.html#survey-point-routes', /10,000/],
  ['Hyperspace Rogue Mega Arena rewards', 'mega-dimension.html#survey-point-routes', /gold Bonus Ball/],
  ['Arena Bonus Ball', 'mega-dimension.html#survey-point-routes', /before leaving/],
  ['Survey Points', 'mega-dimension.html#survey-point-routes', /10,000/],
  ['which Pokémon cannot be Alpha', 'alphas.html#limits', /no obtainable Alpha/],
  ['unobtainable Alpha Pokémon', 'alphas.html#limits', /no obtainable Alpha/],
  ['Alpha Gholdengo', 'alphas.html#dlc-roster', /Alpha Gimmighoul.*999/],
  ['Heatran boss fight', 'legendaries.html#legend-heatran', /quadruple/],
  ['Alpha Gyarados', 'index.html?dex=lumiose&pokemon=Gyarados#pokedex', /Wild Zone 11/],
]) {
  const hit = rank(rows, query)[0];
  assert.equal(hit?.href, href, query);
  assert.match(hit.summary, answer, query);
}
const unavailable = fs.readFileSync(root+'/alphas.html','utf8').match(/<div class="alpha-name-cloud alpha-unavailable">([^]*?)<\/div>/)[1];
for (const [,name] of unavailable.matchAll(/<span>([^<]+)<\/span>/g)) {
  const hit = rank(rows, 'Alpha '+name)[0];
  assert.equal(hit?.href, 'alphas.html#limits', name);
  assert.match(hit.summary, /has no obtainable Alpha form/,name);
}

for (const query of [
  'how to refresh Hyperspace distortions',
  'bench reset portals',
  'reroll Hyperspace Wild Zones',
  'Arena boss not changing',
  '5 star Wild and Battle portals',
  '4 star Hyper Berry farming',
]) {
  const result = rank(rows, query)[0];
  assert.equal(result?.href,'mega-dimension.html#survey-point-routes', query);
  assert.match(result.summary,/pending Rogue Mega Arena keeps the same boss/, query);
}
