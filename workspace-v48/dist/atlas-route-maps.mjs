/* Route references reuse registered originals. No new map coordinates or saves. */
import {appendGuidePanel, locationLinks, enhanceGuideLinkTabs} from './atlas-guide-links.mjs';
import {sectorContextFor, sectorContextImageStyle} from './atlas-sector-context.mjs';
import {wildZoneRecord} from './wild-zone-fieldbook.mjs';
import {appendMissionNext} from './atlas-mission-next.mjs';

const ref = (href, label, photo) => ({href, label, photo});
const city = ref('maps.html', 'View on map: Lumiose city');
const field = ref('sector-maps.html', 'Browse sector photos');
const sewer = ref('sewers.html#sewer-map', 'View on map: Lumiose Sewers', {
  path:'assets/atlas/sewers/main-access/sewer-map.svg', alt:'Reconstructed Main Access sewer map',
  caption:'Main Access overview. Other sewer passages can have different layouts; follow the name in your route.'
});
const hyper = ref('hyperspace-maps.html', 'View Hyperspace layout and surface maps');
const zone = n => ref('maps.html#zone-' + n, 'View on map: Wild Zone ' + n);
const sector = (d,n) => ref('sector-maps.html#'+d+'-'+n, 'View on map: '+d[0].toUpperCase()+d.slice(1)+' Sector '+n);
const gallery = (slug,label,file,caption) => ref('collectible-fieldbook.html#'+slug, 'View photos: '+label,
  file && {path:'assets/atlas/collectibles/'+slug+'/'+file,alt:label+' map photograph',caption:caption||'Original route photograph. Open the gallery for the full sequence.'});

const rare = gallery('bleu-8-old-building-rare-candy','Old Building Rare Candy','map-close.webp');
const oldBuilding = gallery('bleu-8-old-building-rare-candy','Old Building entrance (orientation)','map-neighbourhood.webp','Orientation only. This gallery records the Rare Candy collected during Main Mission 20.');
const hotelLadder=ref('atlas-explorer.html?place=hotel-z-ladder','View photos: Hotel Z starting ladder');
const taunt = gallery('sewers-canal-access-taunt','Taunt in Canal Access','map-room-close.webp');
const roar = gallery('rouge-plaza-cafe-pokemon-amie-roar-rooftop','Roar rooftop and access route','map-close.webp');
const earth = gallery('wz15-cafe-ultimo-rooftop-earth-power','Café Ultimo rooftop approach','map-close.jpg');
const landmarks = [
  [/hotel z/i, sector('vert',8), 'Hotel Z area'],
  [/passage du palais/i, sector('rouge',8), 'Passage du Palais area'],
  [/rust syndicate (?:office|hq)/i, sector('bleu',4), 'Rust Syndicate office area'],
  [/research lab/i, zone(1), 'Pokémon Research Lab area'],
  [/rouge plaza/i, zone(3), 'Rouge Plaza area'],
  [/quasartico/i, sector('magenta',9), 'Quasartico area'],
];
const fixed = {
  2:[sector('vert',8)], 3:[zone(1)],
  5:[zone(2),gallery('wild-zone-2-swift-central-island','Swift approach (pickup unpictured)'),gallery('wild-zone-3-aerial-ace-rouge-plaza-rooftop','Aerial Ace rooftop')],
  6:[zone(5)],8:[zone(2)], 10:[sector('magenta',9)], 11:[sector('bleu',5)], 12:[sector('jaune',3)], 13:[sector('magenta',9)], 15:[hotelLadder],16:[sector('vert',5),hotelLadder],
  17:[sector('magenta',3)], 18:[sector('jaune',9)],
  14:[ref('atlas-explorer.html?place=cafe-gallant','View on map: Café Gallant approach')],
  19:[sector('jaune',9),sector('vert',6),sector('bleu',7),sewer],
  20:[rare,taunt,sector('bleu',9),sector('bleu',8)],
  21:[sector('magenta',6)], 22:[sector('bleu',5)], 23:[sector('rouge',6)], 24:[sector('bleu',4)],
  25:[sector('vert',4)],
  26:[ref('sector-maps.html#rouge-8','View on map: Hibernal Avenue approach'),zone(1)],
  27:[sector('bleu',5)],28:[sector('magenta',4)], 29:[sector('jaune',8)],30:[ref('sector-maps.html#rouge-8','View on map: Hibernal Avenue approach')],31:[sector('magenta',9)],32:[sector('vert',3)], 33:[sector('jaune',4)],
  34:[sector('bleu',9)], 35:[sector('magenta',2)],36:[ref('atlas-explorer.html?place=prism-tower','View on map: Prism Tower area')],37:[ref('maps.html','View on map: Lumiose and Prism Tower')],
  40:[zone(3),zone(5),zone(9),zone(11)], 41:[sector('rouge',2)],
};
const moving = new Set([4,6,7,8,9,14,19,24,30,35]);
const specificSide = {
  4:[roar,gallery('rouge-plaza-west-upper-web-bridge-scaffold-colorful-screw','Upper scaffold Colorful Screw'),gallery('rouge-plaza-west-lower-blue-sign-scaffold-colorful-screw','Lower scaffold Colorful Screw')],
  23:[zone(1)],33:[zone(2)],
  40:[ref('atlas-explorer.html?sector=vert-sector-7','View on map: Vert Sector 7')],
  45:[ref('atlas-explorer.html?place=bleu7-south','View photos: Bleu Sector 7 Holovator')],
  51:[zone(6)],56:[ref('atlas-explorer.html?sector=jaune-sector-6','View on map: Jaune Sector 6')],
  57:[sewer],
  61:[ref('atlas-explorer.html?place=bleu3-fav','View photos: Favourite Holovator')],
  71:[ref('atlas-explorer.html?place=lysandre-autumnal','View on map: Lysandre Labs entrance')],
  80:[earth,zone(15)],92:[ref('atlas-explorer.html?place=bleu8-soleil','View on map: Café Soleil area')],
  118:[oldBuilding,sector('bleu',9)],
  178:[ref('sewers.html#sewer-map','View on map: Sewers (orientation)')]
};

export function sideRouteStart(card){
  return [...card.querySelectorAll(':scope > p')].find(p=>/^(Start|Location):$/i.test(p.querySelector('b,strong')?.textContent.trim()||''))?.textContent||'';
}

function landmarkRefs(text){
  return landmarks.filter(([test])=>test.test(text||'')).map(([,map,label])=>ref(map.href,'View on map: '+label));
}

function geographicRefs(text){
  return locationLinks(text).map(x => x.href === hyper.href ? hyper :
    ref(x.href, x.label.replace('Area reference · ', 'View on map: ')));
}

export function missionMapRefs(number, focus, zones=[]){
  return [...(fixed[number]||[]),...geographicRefs(focus),...zones.map(zone),...landmarkRefs(focus),...(moving.has(number)?[city]:[])];
}

export function sideMapRefs(id, start){
  const declared=geographicRefs(start);
  if(/sewer/i.test(start))declared.push(ref('sewers.html#sewer-map','View on map: Sewers (orientation)'));
  return [...(specificSide[id]||[]),...declared,...landmarkRefs(start)];
}

function referencePhoto(link) {
  if(link.photo)return link.photo;
  const z=/^maps\.html#zone-(\d+)$/.exec(link.href);
  if(z){
    const image=wildZoneRecord(Number(z[1]))?.photos.find(p=>p.kind==='closeup');
    if(image)return {path:image.path,width:1536,height:865,alt:'Original in-game map of Wild Zone '+z[1],
      caption:'Original Wild Zone '+z[1]+' close-up. Use the written route for the exact objective.'};
  }
  const match=/^sector-maps\.html#(vert|bleu|magenta|rouge|jaune)-(\d+)$/.exec(link.href);
  if(!match)return null;
  const context=sectorContextFor(match[1]+'-sector-'+match[2]);
  if(!context)return null;
  const label=match[1][0].toUpperCase()+match[1].slice(1)+' Sector '+match[2];
  return {path:context.path,width:context.width,height:context.height,crop:sectorContextImageStyle(context),
    alt:'Labelled in-game map close-up of '+label,caption:label+' · Original map for orientation, not a quest pin.'};
}

function addPhoto(panel, link, photo, compact) {
  const doc=panel.ownerDocument, figure=doc.createElement('figure'), a=doc.createElement('a'),
    image=doc.createElement('img'), caption=doc.createElement('figcaption');
  figure.className='atlas-route-map-photo';
  a.href=link.href;
  a.setAttribute('aria-label',link.label);
  if(photo.crop){a.className='atlas-route-map-crop';image.style.cssText=photo.crop;}
  image.alt=photo.alt;
  image.loading='lazy';
  image.decoding='async';
  if(photo.width&&photo.height){image.width=photo.width;image.height=photo.height;}
  caption.textContent=photo.caption;
  a.append(image);
  figure.append(a,caption);
  if(compact){
    const detail=doc.createElement('details'), summary=doc.createElement('summary');
    detail.className='atlas-route-map-preview';summary.textContent='Show the original map or photo';
    detail.append(summary,figure);panel.append(detail);
    detail.addEventListener('toggle',()=>{if(detail.open&&!image.hasAttribute('src'))image.src=photo.path;});
    image.addEventListener('error',()=>detail.remove(),{once:true});
  }else{
    panel.append(figure);
    image.addEventListener('error',()=>figure.remove(),{once:true});
    image.src=photo.path;
  }
}

function routePanel(host, refs, {kind,after,compact=false,note='',fallback=true}={}) {
  const links=refs.filter((link,i)=>refs.findIndex(x=>x.href===link.href)===i);
  const hasPlace=links.some(x=>x.href!==city.href);
  if(!links.length&&fallback)links.push(city,field);
  if(!links.length)return null;
  const panel=appendGuidePanel(host,'Map and pickup photos',links,note||
    (!hasPlace?'City orientation only. Follow the active marker in your game.':'Use the labelled areas to get your bearings. The written route tells you where to go.'));
  if(!panel)return null;
  panel.dataset.atlasRouteMap=kind;
  if(kind==='story'||kind==='side') enhanceGuideLinkTabs(panel);
  const matching=links.map(x=>[x,referencePhoto(x)]).find(([,photo])=>photo);
  if(matching)addPhoto(panel,...matching,compact);
  if(after?.parentElement===host)after.after(panel);
  return panel;
}

// These are step evidence, not replacement area maps or new pickup pins.
const stepPictures = {
  19: [{
    id:'main-access', path:'assets/atlas/sewers/main-access/sewer-map.svg', schematic:true, width:1770, height:2640,
    alt:'Numbered schematic of the Main Access sewers',
    caption:'Main Access sewers: numbered pickups. This schematic is not to scale.',
    href:'sewers.html#sewer-map', label:'Open the full Main Access sewer guide',
    match:'For the optional detour, open the'
  }],
  20: [{
    id:'old-building-rare-candy', path:'assets/atlas/collectibles/bleu-8-old-building-rare-candy/pickup-warehouse.webp', width:1536, height:865,
    alt:'Red pickup beam beside the green chair, shelves and boxes in the Old Building',
    caption:'Rare Candy: look for the red beam in the aisle beside the green chair.',
    href:'collectible-fieldbook.html#bleu-8-old-building-rare-candy', label:'See all Rare Candy photos',
    match:'Rare Candy between the shelves and boxes beside the green chair'
  },{
    id:'canal-access-taunt', path:'assets/atlas/collectibles/sewers-canal-access-taunt/pickup-by-electrical-switches.webp', width:1536, height:865,
    alt:'Gold TM pickup at the switches on the brick wall in Canal Access',
    caption:'TM095 Taunt: in the Canal Access northwest chamber, beneath the switches on the west wall.',
    href:'collectible-fieldbook.html#sewers-canal-access-taunt', label:'See all Taunt photos',
    match:'Taunt beneath the electrical switches'
  }]
};

function addStepPictures(host, number) {
  const pictures=stepPictures[number];
  const list=host?.querySelector(':scope > ol');
  if(!pictures||!list)return;
  const doc=host.ownerDocument;
  for(const photo of pictures){
    if(list.querySelector('[data-atlas-step-photo="'+photo.id+'"]'))continue;
    const steps=[...list.children].filter(step=>step.tagName==='LI'&&step.textContent.includes(photo.match));
    if(steps.length!==1)continue;
    const step=steps[0], detail=photo.schematic?[...step.querySelectorAll('p')].find(p=>p.textContent.includes(photo.match)):null;
    const figure=doc.createElement('figure'), zoom=doc.createElement('a'), img=doc.createElement('img'), caption=doc.createElement('figcaption'), more=doc.createElement('a');
    figure.className='atlas-step-photo';
    figure.dataset.atlasStepPhoto=photo.id;
    zoom.href=photo.path;
    zoom.setAttribute('aria-label','Enlarge: '+photo.alt);
    zoom.setAttribute('data-read-aloud-skip','');
    if(photo.schematic)zoom.setAttribute('data-atlas-step-schematic','');
    img.alt=photo.alt; img.width=photo.width; img.height=photo.height;
    img.loading='lazy'; img.decoding='async';
    caption.textContent=photo.caption+' ';
    more.href=photo.href; more.textContent=photo.label;
    more.setAttribute('data-read-aloud-skip','');
    caption.append(more); zoom.append(img); figure.append(zoom,caption);
    img.addEventListener('error',()=>zoom.remove(),{once:true});
    img.src=photo.path;
    if(detail)detail.after(figure); else step.append(figure);
  }
}

export function appendStoryRouteMap(host,number,focus,zones) {
  addStepPictures(host,number);
  const refs=missionMapRefs(number,focus,zones);
  const panel=routePanel(host,refs,{kind:'story',
    after:host?.querySelector(':scope > ol'),
    note:number===37?'City and Prism Tower orientation only. The map does not show Tarragon’s temporary scaffold.':
      moving.has(number)?'The map shows fixed locations or general orientation. Follow the active battle zone or mission marker in your game.':''});
  appendMissionNext(host,panel,'story',number,{refs,zones});
  return panel;
}

export function appendSideRouteMap(host,id,location,{compact=false}={}) {
  const refs=sideMapRefs(id,location);
  const panel=routePanel(host,refs,{kind:'side',compact,
    after:host?.querySelector(':scope > .answer-key, :scope > ol.answer-steps'),
    note:id==='118'?'Use the entrance photo for orientation. The Rare Candy was recorded during Main Mission 20.':''});
  appendMissionNext(host,panel,'side',id,{refs});
  return panel;
}

const hyperspaceBriefing = {
  1:sector('bleu',4),2:sector('vert',8),3:sector('bleu',4),4:sector('bleu',9),
  5:sector('vert',8),6:sector('bleu',4),7:sector('vert',8),8:ref('sector-maps.html#rouge-8','View on map: Hibernal Avenue surface reference'),9:sector('bleu',4),10:sector('vert',8),
  11:ref('atlas-explorer.html?place=prism-tower','View on map: Prism Tower area'),
  12:sector('vert',8),13:sector('jaune',11),14:zone(5)
};
export function appendHyperspaceRouteMap(host, number) {
  const land=hyperspaceBriefing[number];
  const panel=routePanel(host,land?[hyper,land]:[hyper],{kind:'hyperspace',
    after:host?.querySelector(':scope > ol, :scope > .hyper-route'),
    note:'These maps show layouts and surface references, not active portal locations. Follow the distortion in your current game.'});
  appendMissionNext(host,panel,'hyperspace',number);
  return panel;
}
