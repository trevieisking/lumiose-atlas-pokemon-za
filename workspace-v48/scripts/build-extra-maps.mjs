import fs from 'node:fs';
import path from 'node:path';

const root=path.resolve('dist');
const sectorPhotos = new Map(JSON.parse(fs.readFileSync(path.join(root, 'atlas-explorer-data.json'))).sectors.map(sector => [sector.id, sector.source_map_reference]));
const points=JSON.parse(fs.readFileSync(path.join(root,'map-items.json')));
const access=JSON.parse(fs.readFileSync(path.join(root,'map-access.json')));
const screws=JSON.parse(fs.readFileSync(path.join(root,'screw-areas.json')));
const districts=[
  ['Vert',[
    [1,57,57,'Just southeast of Prism Tower, by the post office. Vert Street borders the southwest side.'],
    [2,51,59,'Immediately south of Prism Tower, between Vert Street and Vernal Avenue.'],
    [3,64,57,'East of Sector 1; the Coulant Waterway runs along its eastern edge.'],
    [4,54,66,'South of Sector 2, on the western side of this district’s inner blocks.'],
    [5,62,73,'East of Sector 4 and south of Vert Plaza.'],
    [6,71,69,'The canal-side blocks south of Jaune Sector 10.'],
    [7,76,77,'South of the Coulant Waterway, around Wild Zone 17.'],
    [8,64,81,'South of Sector 5; use Hotel Z as your landmark.'],
    [9,59,88,'South of the Vernal Avenue edge; the northern part of Wild Zone 1 sits here.']]],
  ['Bleu',[
    [1,41,58,'The inner Bleu blocks next to Centrico Plaza and Vernal Avenue. Wild Zone 5 and a sewer entrance are nearby.'],
    [2,45,60,'Beside Centrico Plaza and Estival Avenue; Wild Zone 5 covers much of this block.'],
    [3,39,65,'South of Sector 1 against Vernal Avenue, near the police station.'],
    [4,38,76,'East of Espace Vide toward Estival Avenue; find the Rust Syndicate office and library.'],
    [5,31,71,'The blocks west of Aymlis Park.'],
    [6,30,75,'North of Sector 8, toward the Passage de la Félicité area.'],
    [7,33,84,'South of Aymlis Park along South Boulevard.'],
    [8,29,79,'South of Sector 6, within the Passage de la Félicité area.'],
    [9,23,80,'The southern Passage de la Félicité blocks, below Sector 10.'],
    [10,16,67,'East of South Boulevard and south of Estival Avenue; Wild Zone 10 covers much of it later.']]],
  ['Magenta',[
    [1,43,49,'West of Centrico Plaza, beside Magenta Street and Estival Avenue.'],
    [2,42,42,'Northwest of Centrico Plaza, by Magenta Street and Autumnal Avenue.'],
    [3,34,47,'Southwest of Magenta Plaza along Autumnal Avenue.'],
    [4,30,37,'North of Magenta Plaza, near Autumnal Avenue.'],
    [5,15,55,'South of Sector 6 against South Boulevard; Wild Zone 9 eventually occupies most of this area.'],
    [6,17,47,'Around the eastern and southern sides of the Electrical Substation.'],
    [7,27,29,'West of Quasartico Inc. and southeast of Sector 8.'],
    [8,20,29,'By Magenta Street and North Boulevard, west of Sector 7.'],
    [9,22,20,'North of Quasartico Inc. by North Boulevard; Wild Zone 18 touches this sector.']]],
  ['Rouge',[
    [1,46,41,'North of Prism Tower, southwest of Rouge Plaza; berry and herb stalls are useful landmarks.'],
    [2,55,40,'North of Prism Tower toward Académie Étoile; Galerie de la Lune is the shopping landmark.'],
    [3,40,34,'Along the northeast side of Autumnal Avenue, southwest of Sector 4.'],
    [4,42,28,'Northeast of Sector 3, around the Passage Ombragé shops.'],
    [5,50,22,'North of Rouge Plaza, with Rouge Street along the eastern side.'],
    [6,59,18,'North of Académie Étoile and south of Dormez Bien Cemetery.'],
    [7,47,15,'North of Sector 5, on the western side of Rouge Street.'],
    [8,65,20,'The far northeastern Rouge blocks around Passage du Palais.']]],
  ['Jaune',[
    [1,56,42,'Immediately east of Prism Tower, between Jaune Street and Hibernal Avenue. This pocket has no buildings.'],
    [2,59,55,'East of Prism Tower; Jaune Street is to the north and Saison Canalside to the south.'],
    [3,65,45,'East of Sector 1 and north of Jaune Plaza.'],
    [4,69,35,'Along the south side of Hibernal Avenue, west of Sector 7.'],
    [5,73,36,'North of Jaune Plaza, west of Sector 8.'],
    [6,69,50,'South of Jaune Plaza and southwest of Sector 9.'],
    [7,81,20,'North of Sector 8 against North Boulevard; Wild Zone 15 touches the block.'],
    [8,81,31,'North of Jaune Street, where the Wild Zone 19 park later appears.'],
    [9,82,43,'East of Jaune Plaza, west of Sector 11.'],
    [10,80,59,'North of Saison Canal, around a substantial part of Wild Zone 11.'],
    [11,89,40,'East of Sector 9, with North Boulevard on the outer edge.'],
    [12,90,51,'Far southeast Jaune; Wild Zone 6 covers much of this end of the district.']]]
];
const zones=[[1,'Vert',59.4,91.7],[2,'Vert',61.2,66.1],[3,'Rouge',49.7,27.9],[4,'Rouge',56.3,14.8],[5,'Bleu',41.4,58.3],[6,'Jaune',90.9,51.8],[7,'Magenta',29.2,43.5],[8,'Jaune',71.9,42.7],[9,'Magenta',13,55.7],[10,'Bleu',16.1,66.7],[11,'Jaune',82.3,59.1],[12,'Bleu',41.7,81.8],[13,'Rouge',40.4,7.5],[14,'Magenta',10.9,41.7],[15,'Jaune',80.5,18],[16,'Bleu',37,67.4],[17,'Vert',76.6,77.1],[18,'Magenta',20.3,18.8],[19,'Jaune',80.7,31.3],[20,'Centrico',49.5,50]];
const e=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const crop=(x,y,size=20)=>({left:Math.max(0,Math.min(100-size,x-size/2)),top:Math.max(0,Math.min(100-size,y-size/2)),size});
const pos=(x,y,c)=>`left:${((x-c.left)/c.size*100).toFixed(2)}%;top:${((y-c.top)/c.size*100).toFixed(2)}%`;
const inCrop=(p,c)=>p.x>=c.left&&p.x<=c.left+c.size&&p.y>=c.top&&p.y<=c.top+c.size;
function map(x,y,label,opts={}){
 const c=crop(x,y,opts.size||20);
 const pins=opts.pins===false?[]:points.filter(p=>inCrop(p,c)&&Math.hypot(p.x-x,p.y-y)<(opts.radius||8));
 const leads=opts.leads===false?[]:access.filter(a=>inCrop(a,c)&&Math.hypot(a.x-x,a.y-y)<(opts.radius||8));
 const markers=pins.map(p=>`<span class="static-pin-item" style="${pos(p.x,p.y,c)}" title="${e(p.name)} near Wild Zone ${p.zone}" aria-label="${e(p.name)} near Wild Zone ${p.zone}">◉</span>`).join('')+
   leads.map(a=>`<span class="static-access type-${a.type}" style="${pos(a.x,a.y,c)}" title="${e(a.label)} · approximate access area" aria-label="${e(a.label)} approximate access area">${a.type}</span>`).join('');
 return `<div class="extra-map" role="img" aria-label="Enlarged Lumiose map near ${e(label)}${opts.pins===false?' showing the surface reference footprint':` with ${pins.length} nearby item pins`}"><img loading="lazy" src="/maps/lumiose-game-map.jpg" alt="" style="width:${10000/c.size}%;height:${10000/c.size}%;left:${-c.left/c.size*100}%;top:${-c.top/c.size*100}%"><span class="extra-map-target" style="${pos(x,y,c)}">⌖</span>${markers}</div><p class="extra-map-key">${opts.pins===false?'⌖ Approximate real-city reference point · the distortion’s access pieces and rewards can differ.':'⌖ Approximate sector focus · ◉ nearby mapped pickup · S scaffold · L ladder · H Holovator · G glide. Levels may overlap.'}</p>`;
}
const head=(title,desc,canonical)=>`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="index,follow,max-image-preview:large"><meta name="description" content="${e(desc)}"><title>${e(title)} · Free Pokémon Legends: Z-A Player’s Guide</title><link rel="canonical" href="https://lumiose-atlas-za-trev.chatterfriendsstreambandit.chatgpt.site/${canonical}"><link rel="stylesheet" href="/guide-pages.css"><link rel="stylesheet" href="/atlas-guide-links.css"><script type="module" src="/atlas-article-links.js?v=2"></script>${canonical === 'sector-maps.html' ? '<link rel="stylesheet" href="/atlas-source-maps.css">' : ''}</head><body><header class="guide-subpage-header"><div class="brand">◈ LUMIOSE ATLAS <span>FREE ONLINE PLAYER’S GUIDE</span></div><div class="guide-subpage-actions"><a class="guide-back" href="/#walkthrough">← Back to walkthrough</a><details class="guide-submenu"><summary>Guide sections</summary><nav aria-label="Related guide pages"><a href="/walkthrough.html">Walkthrough</a><a href="/mega-dimension.html">Mega Dimension</a><a href="/maps.html">Wild Zones</a><a href="/sector-maps.html">Sectors</a><a href="/hyperspace-maps.html">Hyperspace maps</a><a href="/items.html">Items</a><a href="/alphas.html">Alphas</a></nav></details></div></header><main>`;
const foot=`</main><footer>Independent fan guide. Pokémon and Pokémon Legends: Z-A belong to Nintendo, Creatures, Game Freak and The Pokémon Company. <a href="/#sources">Sources and credits</a> · <a href="/">Interactive guide</a></footer></body></html>`;

let directory=`<div class="sector-jump" aria-label="District index">${districts.map(([d])=>`<a href="#${d.toLowerCase()}">${d} District</a>`).join('')}</div>`;
let cards='';
for(const [district,rows] of districts){
 cards+=`<section id="${district.toLowerCase()}" class="extra-district"><div class="extra-district-head"><p class="eyebrow">CITY SECTOR ATLAS</p><h2>${district} District</h2><p>${rows.length} numbered sectors · choose a card for its enlarged city map and nearby recorded pickups.</p></div><div class="extra-cards">`;
 for(const [n,x,y,note] of rows){
  const label=`${district} Sector ${n}`,localScrews=screws.filter(s=>s.district===district&&new RegExp(`\\b${district} Sector ${n}\\b`).test(s.location));
  const near=zones.filter(z=>z[1]===district&&Math.hypot(z[2]-x,z[3]-y)<13).sort((a,b)=>Math.hypot(a[2]-x,a[3]-y)-Math.hypot(b[2]-x,b[3]-y)).slice(0,3);
  const photo = sectorPhotos.get(`${district.toLowerCase()}-sector-${n}`);
  if (!photo) throw Error(`Missing source photo for ${label}`);
  const image = `<figure class="atlas-source-map"><a href="/${e(photo.image_path)}" aria-label="Open full map photograph for ${e(label)}"><img loading="lazy" src="/${e(photo.image_path)}" width="${photo.width}" height="${photo.height}" alt="In-game map reference for ${e(label)}"></a><figcaption>In-game map photograph · ${e(photo.visible_labels.join(', '))}. Use for orientation.</figcaption></figure>`;
  const nearby=points.filter(p=>Math.hypot(p.x-x,p.y-y)<8&&inCrop(p,crop(x,y,20)));
  cards+=`<article id="${district.toLowerCase()}-${n}" class="extra-sector"><div class="extra-card-title"><span class="sector-number">${String(n).padStart(2,'0')}</span><div><p class="eyebrow">${district.toUpperCase()} DISTRICT</p><h3>${label}</h3></div></div><p>${e(note)}</p>${map(x,y,label)}<div class="extra-references"><b>Nearby on this map</b><p>${near.length?near.map(z=>`<a href="/maps.html#zone-${z[0]}">Wild Zone ${z[0]}</a>`).join(' · '):'City streets and district landmarks'}${nearby.length? ` · ${nearby.length} mapped pickup${nearby.length===1?'':'s'} in the close-up`:''}.</p>${nearby.length?`<details><summary>Nearby pickup names</summary><p>${e([...new Set(nearby.map(p=>p.name))].join(' · '))}</p></details>`:''}${localScrews.length?`<details><summary>${localScrews.length} Colorful Screw landmark${localScrews.length===1?'':'s'}</summary><ul>${localScrews.map(s=>`<li>#${s.number} · ${e(s.location)}</li>`).join('')}</ul><a href="/#items">Open the 100-screw checklist ↗</a></details>`:''}</div>${image}</article>`;
 }
 cards+='</div></section>';
}
fs.writeFileSync(path.join(root,'sector-maps.html'),head('All 48 Lumiose sector maps','Enlarged maps for every numbered Lumiose City sector, with nearby item pickup pins, climb leads, Wild Zones and Colorful Screw landmarks.','sector-maps.html')+`<div class="mast"><p class="eyebrow">THE CITY / 48 SECTOR CLOSE-UPS</p><h1>Every Lumiose sector,<br>up close.</h1><p>Pick a district and follow its numbered blocks. Each 5× close-up uses the same city map as our Wild Zone guide, with nearby item pins and known climb leads. Sector focus marks and pickup alignment are approximate; inspect the in-game map for exact boundaries and roof levels.</p><a class="cta" href="/#maps">Interactive Wild Zone map ↗</a></div><section class="lead"><h2>Map room key</h2><p><strong>⌖</strong> approximate sector focus · <strong>◉</strong> nearby mapped item · <strong>S</strong> scaffold · <strong>L</strong> ladder · <strong>H</strong> Holovator · <strong>G</strong> glide return. The letters mark a search area, and an item shown nearby is not necessarily inside that numbered sector. Colorful Screw entries give a landmark clue instead of an invented roof coordinate.</p><p>For each item’s height clue and picture, open its nearest <a href="/maps.html">Wild Zone map</a>. The <a href="/items.html">item atlas</a> lists pickups and collection methods.</p></section>${directory}<p><a class="small-cta" href="/atlas-explorer.html">Open the interactive Lumiose map</a></p>${cards}<p class="source">Sector names and relative positions checked against in-game district descriptions; coordinates and overlays are our own approximate map alignment. Item and access pins reuse Lumiose Atlas fieldbook data.</p>`+foot);

const hyper=[
 ['Small','Jaune Sector 1',56,42,'Open pocket east of Prism Tower','The open center makes a quick perimeter sweep practical. Check any new scaffold before crossing back over the middle.',''],
 ['Small','Magenta Street sewer entrance',26,39,'Sewer pocket / entrance reference','The surface crop marks the Magenta Street approach only. Inside, use the walls and branches as your sweep pattern; the surface map does not represent tunnel geometry.','sewer'],
 ['Medium','Vert Sector 9',59,88,'Southern Vert blocks','Use the Wild Zone 1 side as an orientation landmark, then clear the outer edge and the center. Recheck a different scaffold arrangement each entry.',''],
 ['Medium','Magenta Sector 8',20,29,'North Boulevard blocks','Recognize the northwestern city footprint first. Collect low-level task objects before taking a vertical detour if the Holovator is present.',''],
 ['Medium','Rouge Sector 8 · Passage du Palais',65,20,'Northeastern shopping blocks','Look for the passage layout; sweep storefront edges, then any added upward route. The shop footprint stays recognizable while access pieces vary.',''],
 ['Large','Bleu Sectors 6, 8 & 9 · Passage de la Félicité',29,77,'Southwestern passage blocks','Split the large footprint into three loops. The Meloetta Special Scan uses this map; read the active objective before climbing.','Meloetta scan'],
 ['Large','Magenta Sectors 1 & 2',42,45,'West-of-Centrico blocks','Work the inner streets and perimeter in separate loops. Latios and Latias Special Scans use this map; do not pin their encounter to a normal portal.','Latios / Latias scan'],
 ['Large','Jaune Sectors 2 & 6 · Saison Canalside',69,55,'Eastern canalside blocks','Trace the canal edge first, then clear the inner blocks and raised routes. The Swords of Justice and Keldeo Special Scans use this footprint.','Cobalion / Terrakion / Virizion / Keldeo scan'],
 ['Large','Bleu Sector 1 sewer entrance',41,58,'Sewer pocket / entrance reference','The surface crop marks the Bleu entrance near Wild Zone 5 only. Follow the actual tunnel branches after entering; the city streets are not the interior route.','sewer']
];
let hyperCards=hyper.map(([size,name,x,y,where,route,tag],i)=>`<article id="layout-${i+1}" class="hyper-layout"><div class="extra-card-title"><span class="sector-number">${String(i+1).padStart(2,'0')}</span><div><p class="eyebrow">${size.toUpperCase()} FOOTPRINT${tag&&tag!=='sewer'?' · SPECIAL SCAN':''}</p><h2>${e(name)}</h2></div></div><p class="hyper-where">${e(where)}</p>${map(x,y,name,{pins:false,leads:false,size:size==='Large'?28:20})}<p class="hyper-caution">${tag==='sewer'?'ENTRANCE REFERENCE · underground layout is separate':'SURFACE FOOTPRINT · route objects and portal contents vary'}</p><p>${e(route)}</p></article>`).join('');
fs.writeFileSync(path.join(root,'hyperspace-maps.html'),head('All 9 Hyperspace Lumiose map layouts','Nine Mega Dimension distortion footprints with clear city-map close-ups, size classes, repeatable survey patterns and special scan landmarks.','hyperspace-maps.html')+`<div class="mast hyper-mast"><p class="eyebrow">MEGA DIMENSION / MAP ROOM</p><h1>Nine layouts.<br>Different surprises.</h1><p>Distortions vary, but their city footprints repeat. Match your portal to one of these small, medium or large areas, then use a consistent sweep. These are reference clips of real Lumiose locations, not a claim that a portal appears at that coordinate.</p><a class="cta" href="/mega-dimension.html">DLC story and donut routes ↗</a></div><section class="lead"><h2>Read the pattern before entering</h2><div class="pattern-grid"><div><b>1 · Inspect the portal</b><p>Read danger stars, size when displayed, type focus and your survey objectives. Choose a donut with enough energy for the rank.</p></div><div><b>2 · Recognize the footprint</b><p>The streets, passage or sewer type tell you which of the nine map templates you are on. A real Wild Zone number does not define the Hyperspace roster.</p></div><div><b>3 · Check this variation</b><p>Scaffolds and Holovators can be rearranged. Survey tasks, Pokémon, type pools and item objects change; establish the current climb route before spending your timer on it.</p></div><div><b>4 · Sweep for the Bonus Ball</b><p>Clear the outer edge, then interior and any raised route. Finish all current tasks for the golden Bonus Ball. Adjust the order when a catch target or timed task needs priority.</p></div></div></section><section class="lead"><h2>What repeats and what changes</h2><p><strong>Repeatable:</strong> nine recognizable physical footprints, grouped into two small, three medium and four large maps. <strong>Variable:</strong> portal location, challenge rank and type, the Pokémon and tasks, and sometimes scaffold or Holovator arrangement. Five-star portals are reached through Special Scan. The four legendary scan groups named below have their own consistent large-map footprint.</p><p>These clips show the source city area. The two sewer panels mark an entrance neighborhood; they are not false surface diagrams of underground tunnels. Indoor story areas and Rogue Mega arenas are separate destinations.</p></section><div class="hyper-layout-grid">${hyperCards}</div><div class="lead"><h2>Quick map legend</h2><p><strong>⌖</strong> approximate surface focus · <strong>Small / Medium / Large</strong> footprint class. No fixed Poké Ball item or spawn pins are placed inside these clips: distortion rewards and wild Pokémon are generated per entry. For item and climb pins in the real city, use our <a href="/sector-maps.html">sector atlas</a> and <a href="/maps.html">Wild Zone maps</a>.</p></div><p class="source">Footprint names and size grouping checked against the Hyperspace Lumiose location record. The overlays and sweep advice are Lumiose Atlas interpretations; the active in-game portal is authoritative for the current run.</p>`+foot);
const hyperPath=path.join(root,'hyperspace-maps.html');
fs.writeFileSync(hyperPath,fs.readFileSync(hyperPath,'utf8').replace('The four legendary scan groups named below','The three special scan families named below'));
for(const [file,needle,insert] of [
 ['maps.html','<section class="lead">','<div class="extra-map-room-links"><a href="/sector-maps.html">48 numbered sector close-ups ↗</a><a href="/hyperspace-maps.html">9 Mega Dimension layouts ↗</a></div>'],
 ['mega-dimension.html','<section class="lead">','<div class="extra-map-room-links"><a href="/hyperspace-maps.html">Explore the 9 recurring Hyperspace maps ↗</a><a href="/sector-maps.html">Browse all 48 city sectors ↗</a></div>']
]){
 const full=path.join(root,file),html=fs.readFileSync(full,'utf8');
 if(!html.includes('extra-map-room-links'))fs.writeFileSync(full,html.replace(needle,insert+needle));
}
const site='https://lumiose-atlas-za-trev.chatterfriendsstreambandit.chatgpt.site';
const sitemap=path.join(root,'sitemap.xml');let xml=fs.readFileSync(sitemap,'utf8');
for(const page of ['sector-maps.html','hyperspace-maps.html'])if(!xml.includes(page))xml=xml.replace('</urlset>',`<url><loc>${site}/${page}</loc></url></urlset>`);
fs.writeFileSync(sitemap,xml);
console.log('Built 48 sector close-ups and 9 Hyperspace layout cards.');
