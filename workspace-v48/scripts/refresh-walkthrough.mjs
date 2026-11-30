import {obedienceNote, obedienceOverview} from '../dist/atlas-story-obedience.mjs';
import fs from 'node:fs';
import {missions} from '../dist/data.js';
import {missionFocus,missionSteps,missionNotes,missionZones} from '../dist/atlas-data.js';

const file=new URL('../dist/walkthrough.html',import.meta.url);
const previous=fs.readFileSync(file,'utf8');
const start=previous.indexOf('<div class="cards">');
const end=previous.lastIndexOf('</div></main>');
if(start<0||end<start)throw Error('Walkthrough page structure changed');
const pins=JSON.parse(fs.readFileSync(new URL('../dist/map-items.json',import.meta.url)));
const e=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const boss={9:'absol',11:'slowbro',12:'camerupt',13:'victreebel',16:'beedrill',17:'hawlucha',18:'banette',21:'mawile',22:'barbaracle',23:'ampharos',27:'froslass',28:'altaria',29:'venusaur',32:'dragonite',33:'tyranitar',34:'starmie'};
const bossArt={9:359,11:80,12:323,13:71,16:15,17:701,18:354,21:303,22:689,23:181,27:478,28:334,29:3,32:149,33:248,34:121};
const rank={4:'y',6:'x',7:'w',8:'v',14:'e',19:'d',24:'c',30:'b',35:'a'};
const cards=missions.map(m=>{
 const zones=missionZones[m.id]||[];
 const steps=missionSteps[m.id];
 if(!steps?.length)throw Error(`Mission ${m.id} has no route steps`);
 const zoneLinks=zones.length?`<p>New or revisited Wild Zones: ${zones.map(z=>`<a href="/maps.html#zone-${z}">${z}</a>`).join(' · ')}. ${pins.filter(p=>zones.includes(p.zone)).length} nearby mapped item pins in the interactive view.</p>`:'';
 const portrait=bossArt[m.id]?`<img class="mission-art" loading="lazy" src="/dex-art/${bossArt[m.id]}.webp" alt="${e(boss[m.id])} species portrait">`:'';
 return `<article id="mission-${m.id}"><p class="eyebrow">MISSION ${String(m.id).padStart(2,'0')} · ${e(m.phase)}</p>${portrait}<h2>${e(m.title)}</h2><p>${e(m.route)}</p>${obedienceNote(m.id)}<ol>${steps.map(s=>`<li>${e(s)}</li>`).join('')}</ol>${missionNotes[m.id]?.length?`<div class="walkthrough-notes"><h3>Practical checks</h3><ul>${missionNotes[m.id].map(note=>`<li>${e(note)}</li>`).join('')}</ul></div>`:''}<p class="focus">Map focus: ${e(missionFocus[m.id]||'Follow the current game marker')}</p>${zoneLinks}<p><strong>Field tip:</strong> ${e(m.tip)}</p>${boss[m.id]?`<a class="small-cta" href="/boss-guide.html#boss-${boss[m.id]}">Boss moves and safe openings ↗</a>`:''}${rank[m.id]?`<a class="small-cta" href="/royale-guide.html#rank-${rank[m.id]}">Promotion team and counters ↗</a>`:''}<a class="small-cta" href="/#walkthrough">Open map and illustrated pickup list ↗</a></article>`;
}).join('');
let prefix=previous.slice(0,start);
const old='<p>Follow the 42 numbered base story and postgame missions. Chapters that open Wild Zones link to their nearby mapped pickups. The interactive guide adds checkboxes, illustrated cards and Poké Ball pins.</p>';
const next='<p>Follow the 42 numbered story and postgame missions. Each route now has practical steps. Chapters that open Wild Zones link to nearby mapped pickups; the interactive guide adds checkboxes, enlarged map clips and Poké Ball pins. Boss and promotion cards show counters when those fights appear.</p><p class="walkthrough-jumps"><a href="#mission-1">Arrival</a><a href="#mission-9">First Mega</a><a href="#mission-20">Syndicate</a><a href="#mission-30">Rank B</a><a href="#mission-37">Finale</a><a href="#mission-38">Postgame</a><a href="/mega-dimension.html">DLC route</a></p>';
if(prefix.includes(old))prefix=prefix.replace(old,next);
fs.writeFileSync(file,prefix.replace(/<details class="journey-callout" id="rank-obedience"[\s\S]*?<\/details>/, '')+obedienceOverview+'<div class="cards">'+cards+previous.slice(end));
console.log(`Refreshed ${missions.length} mission cards, all with steps`);
