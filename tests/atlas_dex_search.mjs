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
  const hit=rank(rows,query)[0]; assert.equal(hit?.id,row.id,query);assert.equal(hit.href,row.href);assert.ok(hit.summary);count++;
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
console.log(count,'lookup checks passed');
