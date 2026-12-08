import {rewardCards} from './atlas-reward-cards.mjs';
import {verifiedRoutes} from './dex-verified-routes.mjs';
import {hyperspaceRoute, hyperspaceStatNote} from "./atlas-hyperspace-routes.mjs";
import {captureGuides} from './dex-capture-guides.mjs';
import {readDexAddress,dexCardHref,updateDexAddress,resolveDexSource} from './dex-navigation.mjs';
import {mainSewerDexMarkup} from './dex-sewer-routes.mjs';
import {appendGuidePanel, zoneLinks} from './atlas-guide-links.mjs';
import {appendStoryRouteMap, appendSideRouteMap, appendHyperspaceRouteMap} from './atlas-route-maps.mjs';
import {meowsticRooftop} from './atlas-field-notes.mjs';
import {obedienceNote} from './atlas-story-obedience.mjs';
import {wildZoneFieldbookMarkup,wildZone18DexMarkup,wildZone18UnlockMarkup} from './wild-zone-fieldbook.mjs';
import {installAreaSurface,installDexHabitatLinks} from './atlas-area-surfaces.mjs';
import {initDonuts} from './donuts.js';
import {mainGuidance, hyperspaceGuidance, sideGuidance} from './atlas-mission-guidance.js';
import {missions,bosses,alphaZones,berries,hyperBerries,starters} from './data.js';
import {zones,missionZones,missionFocus,legends,secrets} from './atlas-data.js';

const $=s=>document.querySelector(s);
const views=['home','walkthrough','sidequests','dimension','bosses','alphas','maps','items','legends','secrets','rewards','battles','berries','starters','pokedex','essentials','sources'];
const state={missionFilter:'All',sideFilter:'All',bossFilter:'All',alphaFilter:'All',berryFilter:'All',dexFilter:'All',dexSource:readDexAddress(location.search).source||'Lumiose',district:'All',zoneSelected:null,itemZone:'All',legendFilter:'All',completed:new Set(),sideCompleted:new Set(),itemsDone:new Set(),legendsDone:new Set()};
const progressGroups={
 completed:{key:'lumiose-atlas-progress',accept:n=>Number.isInteger(n)&&n>=1&&n<=42,attr:'check',id:Number,card:'.mission',cls:'done',refresh:updateProgress},
 sideCompleted:{key:'lumiose-atlas-side-progress',accept:id=>/^(?:[1-9]|[1-9]\d|1\d\d|200|EX[1-3])$/.test(id),attr:'side-check',card:'.side-quest',cls:'done',refresh:updateSideProgress},
 itemsDone:{key:'lumiose-atlas-items',attr:'pickup',card:'.pickup',cls:'checked',refresh:updateItemProgress},
 screwsDone:{key:'lumiose-atlas-screws',accept:n=>Number.isInteger(n)&&n>=1&&n<=100,attr:'screw',id:Number,card:'.screw-row',cls:'checked',refresh:updateScrewProgress},
 legendsDone:{key:'lumiose-atlas-legends',attr:'legend-check',card:'.legend-card',cls:'obtained',refresh:updateLegendProgress}
};
function readProgressList(group,fallback){
 try{
  const raw=localStorage.getItem(group.key);
  const values=raw===null?[]:JSON.parse(raw);
  if(Array.isArray(values))return new Set(group.accept?values.filter(group.accept):values);
 }catch{}
 return new Set(fallback);
}
for(const [name,group] of Object.entries(progressGroups))state[name]=readProgressList(group,[]);
function paintProgress(name){
 const group=progressGroups[name],list=state[name];
 document.querySelectorAll(`[data-${group.attr}]`).forEach(box=>{
  const value=box.getAttribute(`data-${group.attr}`);
  box.checked=list.has(group.id?group.id(value):value);
  box.closest(group.card)?.classList.toggle(group.cls,box.checked);
 });
 group.refresh();
}
function syncProgress(name){
 state[name]=readProgressList(progressGroups[name],state[name]);
 paintProgress(name);
}
const pendingProgressWrites=new Set();
function applyProgress(name,operation){
 const group=progressGroups[name];
 const write=(refresh=true)=>{
  if(!pendingProgressWrites.delete(write))return;
  const list=readProgressList(group,state[name]);
  operation(list);
  state[name]=list;
  try{localStorage.setItem(group.key,JSON.stringify([...list]))}catch{}
  if(refresh)paintProgress(name);
 };
 pendingProgressWrites.add(write);
 // Serialize the fresh read and single edit when tabs share Web Locks.
 try{
  if(navigator.locks?.request){
   navigator.locks.request(group.key,()=>write()).catch(()=>write());
   return;
  }
 }catch{}
 write();
}
// A tap followed by immediate reload/navigation must not discard a queued edit.
// Flush once using a fresh list; a later lock callback becomes a no-op.
window.addEventListener('pagehide',()=>{
 for(const write of pendingProgressWrites)write(false);
});
function toggleProgress(name,id,checked){
 applyProgress(name,list=>checked?list.add(id):list.delete(id));
}
window.addEventListener('storage',event=>{
 if(event.storageArea!==localStorage)return;
 for(const [name,group] of Object.entries(progressGroups))if(event.key===null||event.key===group.key)syncProgress(name);
});
window.addEventListener('pageshow',event=>{
 if(event.persisted)for(const name of Object.keys(progressGroups))syncProgress(name);
});
let areaUI=null;
let zoneItems={};
let mappedItems=[];
let zoneRosters={},accessRoutes=[],screwAreas=[],acquisition={base:{},hyper:{}};
let screwDistrict='All';
const sprite=id=>`art/${id}.png`;
const art=id=>`art/${id}.webp`;
const itemIcon=url=>{const file=String(url||'').split('/').pop();return `items/${/^tm(?:158|159|160)\.png$/.test(file)?'tm103.png':file}`};
const pad=n=>String(n).padStart(2,'0');
const zoneById=n=>zones.find(z=>z.id===Number(n));
const mapRings=ids=>ids.map(id=>{const z=zoneById(id);return z?`<span class="mission-map-ring" style="left:${z.x}%;top:${z.y}%">${pad(id)}</span>`:''}).join('');
function itemPins(ids){return mappedItems.filter(p=>ids.includes(p.zone)).map(p=>`<button type="button" class="item-map-pin" style="left:${p.x}%;top:${p.y}%" data-map-item="${p.id}" aria-label="${escape(p.name)} near Wild Zone ${p.zone}" title="${escape(p.name)} · near Wild Zone ${p.zone}"><span class="pin-ball" aria-hidden="true"></span></button>`).join('')}
function bindMapItems(scope){scope.querySelectorAll('[data-map-item]').forEach(b=>b.addEventListener('click',()=>{const p=mappedItems.find(p=>p.id===Number(b.dataset.mapItem));if(!p)return;const host=b.closest('.zone-close-card,.mission-map-card,.atlas-map-wrap');const info=host?.querySelector('.mapped-item-info');if(info)info.innerHTML=`<img src="${escape(itemIcon(p.icon))}" alt=""><span><b>${escape(p.name)}</b><small>Saved approximate lead near Wild Zone ${p.zone} · ${p.height>40?'check rooftops or an upper level':p.height<0?'check a lower level or underground':'check street level'}</small></span>`;scope.querySelectorAll('.item-map-pin.active').forEach(old=>old.classList.remove('active'));b.classList.add('active')}))}
const districtFoci={Vert:[67,79],Bleu:[32,68],Rouge:[61,24],Jaune:[79,44],Magenta:[26,36]};
function missionOverlay(m){const ids=missionZones[m.id]||[];if(ids.length)return mapRings(ids);const focus=missionFocus[m.id]||'';const district=Object.keys(districtFoci).find(d=>focus.startsWith(d+' District')||focus.startsWith(d+' Sector'));if(district){let [x,y]=districtFoci[district];return `<span class="mission-map-ring district-focus" style="left:${x}%;top:${y}%">${district.slice(0,2).toUpperCase()}</span>`}if(focus.startsWith('Prism Tower'))return mapRings([20]);return '<span class="citywide-map-label">CITYWIDE ROUTE · FOLLOW GAME MARKER</span>'}

const featuredPokemon={3:659,9:359,10:359,11:80,12:323,13:71,16:15,17:701,18:354,21:303,22:689,23:181,27:478,28:334,29:3,32:149,33:248,34:121,37:718,40:716,41:717,42:718};
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
function zoneCloseup(z){
 const crop=20,left=clamp(z.x-crop/2,0,100-crop),top=clamp(z.y-crop/2,0,100-crop);
 const pos=(x,y)=>`left:${((x-left)/crop*100).toFixed(2)}%;top:${((y-top)/crop*100).toFixed(2)}%`;
 const pins=mappedItems.filter(p=>p.zone===z.id&&p.x>=left&&p.x<=left+crop&&p.y>=top&&p.y<=top+crop).map(p=>`<button type="button" class="item-map-pin zoom-item" data-map-item="${p.id}" style="${pos(p.x,p.y)}" aria-label="${escape(p.name)} pickup near Zone ${z.id}" title="${escape(p.name)}"><span class="pin-ball" aria-hidden="true"></span></button>`).join('');
 const leads=accessRoutes.filter(r=>r.zone===z.id&&r.x>=left&&r.x<=left+crop&&r.y>=top&&r.y<=top+crop).map(r=>`<button type="button" class="access-pin type-${r.type}" data-access-zone="${z.id}" style="${pos(r.x,r.y)}" aria-label="${escape(r.label)} approximate access search area" title="${escape(r.label)} · approximate area">${r.type}</button>${r.screws?.length?`<button type="button" class="screw-map-pin" data-screw-lead="${z.id}" style="${pos(r.x+2,r.y+2)}" aria-label="Colorful Screw ${r.screws.join(', ')} search area near Zone ${z.id}" title="Colorful Screws #${r.screws.join(', #')} · approximate area">✣</button>`:''}`).join('');
 return `<div class="zone-close-card"><div class="zone-close-title"><b>Wild Zone ${pad(z.id)} · enlarged area</b><small>About 5× the city map · pins aligned approximately</small></div><div class="zoom-map-frame" role="group" aria-label="Enlarged map near Wild Zone ${z.id}"><img loading="lazy" src="maps/lumiose-game-map.jpg" alt="Enlarged map of the streets and buildings near Wild Zone ${z.id}" style="width:${10000/crop}%;height:${10000/crop}%;left:${-left/crop*100}%;top:${-top/crop*100}%"><span class="zoom-zone-center" style="${pos(z.x,z.y)}">${pad(z.id)}</span>${pins}${leads}</div><div class="mapped-item-info" aria-live="polite"><span class="pin-ball" aria-hidden="true"></span><span><b>${mappedItems.filter(p=>p.zone===z.id).length} recorded item pins</b><small>Tap a ball for the item and level clue; letters and screws mark approximate search areas.</small></span></div></div>`;
}
function zoneRoster(z){const names=zoneRosters[z.id]||[];return `<details class="zone-roster" ${z.id===20?'':'open'}><summary>Pokémon in Wild Zone ${pad(z.id)} · ${names.length} species</summary><div class="roster-grid">${names.map(name=>{const p=dexLumiose.find(d=>d.name===name);return `<button type="button" data-dex-name="${escape(name)}" title="Open ${escape(name)} in the Pokédex">${p?`<img loading="lazy" src="sprites/${p.national}.png" alt="">`:''}${escape(name)}</button>`}).join('')||'<small>Roster loading…</small>'}</div><p>Tap a Pokémon for its Pokédex entry and return here using its Wild Zone link. Species may depend on time, weather or a specific spawn.</p></details>`}
function accessNotes(z){const rows=accessRoutes.filter(r=>r.zone===z.id);return rows.length?`<div class="access-notes route-directions"><b>Follow this close-up</b>${rows.map(r=>`<div class="route-head"><span class="route-symbol type-${r.type}">${r.type}</span><div><strong>${escape(r.label)}</strong><small>Start: ${escape(r.start)}</small></div></div><ol>${r.steps.map(step=>`<li>${escape(step)}</li>`).join('')}</ol><p class="route-target"><b>Look for:</b> ${escape(r.target)}${r.screws?.length?` · Screw ${r.screws.map(n=>'#'+n).join(', ')}`:''}</p><p class="route-unlock"><b>When:</b> ${escape(r.unlock)}</p>`).join('')}<small>The pin locates a search area on a flat city map. The building entrance and roof level must be checked in the game; R is a roof target without a verified entry pin.</small></div>`:`<div class="access-notes route-directions"><b>How to use this close-up</b><ol><li>Start at the numbered Wild Zone emblem and orient the streets to the enlarged map above.</li><li>Tap a Poké Ball pin to see the item name and level clue. Ground and roof pickups can overlap on a flat map.</li><li>${z.id===18?'The Pokémon rooftop route is in the fieldbook below. No exact ladder or rooftop pickup coordinate has been verified on this close-up.':'No specific ladder, scaffold or Holovator entrance has been verified for this zone clip. Use the nearby sector map for other roof landmarks rather than treating a generic item pin as an access point.'}</li></ol><a href="sector-maps.html">Check numbered sector routes</a></div>`}
function bindAccess(scope){scope.querySelectorAll('[data-access-zone],[data-screw-lead]').forEach(b=>b.addEventListener('click',()=>{const r=accessRoutes.find(a=>a.zone===Number(b.dataset.accessZone||b.dataset.screwLead));const host=b.closest('.zone-close-card');const info=host?.querySelector('.mapped-item-info');if(info&&r)info.innerHTML=`<span class="access-info-symbol">${b.dataset.screwLead?'✣':r.type}</span><span><b>${escape(r.label)} · start: ${escape(r.start)}</b><small>${escape(r.steps[0])} Target: ${escape(r.target)}. Full directions below the map.</small></span>`}))}

function sideTarget(hash){
  return /^#sidequests:quest-([1-9]|[1-9]\d|1\d\d|200|EX[1-3])$/.exec(hash)?.[1] || '';
}
function itemZoneTarget(hash){
  return /^#items:zone-([1-9]|1\d|20)$/.exec(hash)?.[1] || '';
}
function missionPickupTarget(hash){
  const match=/^#walkthrough:mission-([1-9]|[1-3]\d|4[0-2]):pickups-([1-9]|1\d|20)$/.exec(hash);
  return match && (missionZones[Number(match[1])]||[]).includes(Number(match[2]))
    ? {mission:Number(match[1]),zone:Number(match[2])} : null;
}
function showMissionPickup(target, focus=false){
  const card=$('#mission-'+target.mission);
  const button=card?.querySelector('[data-expand]');
  const pickup=card?.querySelector('[data-items-zone="'+target.zone+'"]');
  if(!button||!pickup)return;
  card.classList.add('open');
  button.setAttribute('aria-expanded','true');
  button.textContent='Close guide ↑';
  if(focus){
    pickup.focus({preventScroll:true});
    pickup.scrollIntoView({block:'center',behavior:'instant'});
  }
}
function openZonePickups(button){
  const zone=zoneById(button.dataset.itemsZone);
  if(!zone)return;
  const mission=Number(button.closest('.mission')?.querySelector('[data-expand]')?.dataset.expand);
  if((missionZones[mission]||[]).includes(zone.id)){
    const origin='#walkthrough:mission-'+mission+':pickups-'+zone.id;
    if(location.hash!==origin)history.replaceState(history.state,'',origin);
  }
  const destination='#items:zone-'+zone.id;
  if(location.hash!==destination)history.pushState(null,'',destination);
  showLocation();
}
let pendingScrew;
let itemLayoutReady=false;
function showLocation(initial=false){
  const screw=new URLSearchParams(location.search).get('screw')||'';
  const quest=sideTarget(location.hash), itemZone=itemZoneTarget(location.hash);
  const pickupReturn=missionPickupTarget(location.hash);
  setView(initial&&readDexAddress(location.search).name?'pokedex':location.hash.slice(1).split(':')[0]||'home',{sideQuest:quest,itemZone,pickupReturn,screw:/^(?:[1-9]|[1-9]\d|100)$/.test(screw)?Number(screw):null});
}
function setView(name,options={}){
  if(!views.includes(name))name='home';
  pendingScrew=name==='items'?options.screw:null;
  if(pendingScrew)screwDistrict='All';
  else if(new URLSearchParams(location.search).has('screw')){
    const address=new URL(location.href);
    address.searchParams.delete('screw');
    history.replaceState(null,'',address);
  }
  if(name!=='pokedex'&&(readDexAddress(location.search).name||readDexAddress(location.search).source))setDexAddress('','');
  document.querySelectorAll('.view').forEach(el=>el.classList.toggle('active',el.id===name));
  document.querySelectorAll('#sideNav a').forEach(el=>{
    const current=el.dataset.view===name;
    el.classList.toggle('active',current);
    if(current)el.setAttribute('aria-current','page');
    else el.removeAttribute('aria-current');
  });
  const itemZone=name==='items'&&options.itemZone;
  const pickupReturn=name==='walkthrough'&&options.pickupReturn;
  const hash=name==='sidequests'&&options.sideQuest?'#sidequests:quest-'+options.sideQuest
    :itemZone?'#items:zone-'+itemZone
    :pickupReturn?'#walkthrough:mission-'+pickupReturn.mission+':pickups-'+pickupReturn.zone
    :'#'+name;
  if(location.hash!==hash)history.replaceState(null,'',hash);
  if(name==='walkthrough'&&options.mission){state.missionFilter='All';$('#missionSearch').value='';renderMissions()}
  window.scrollTo({top:0,behavior:'instant'});
  if(itemZone){
    state.itemZone=String(itemZone);
    $('#itemSearch').value='';
    renderItems();
  }
  if(pickupReturn)showMissionPickup(pickupReturn,true);
  if(pendingScrew)renderScrews();
  if(options.mission){const target=document.querySelector(`#mission-${options.mission}`);if(target){target.classList.add('open');target.scrollIntoView({behavior:'smooth',block:'center'})}}
  if(name==='sidequests'&&options.sideQuest)revealSideQuest(options.sideQuest);
  document.title=name==='home'?'Atlas: The Interactive Pokémon Legends: Z-A Online Walkthrough Guide':`${name[0].toUpperCase()+name.slice(1)} · Lumiose Atlas | Pokémon Legends: Z-A`;
}
document.addEventListener('click',e=>{
  const dexGo=e.target.closest('[data-dex-name]');if(dexGo){e.preventDefault();openDex(dexGo.dataset.dexName,dexGo.dataset.dexSource);return}
  const go=e.target.closest('[data-go]');if(go){if(go.dataset.dexOpen){state.dexSource=go.dataset.dexOpen;renderDex()}setView(go.dataset.go,{mission:go.dataset.mission});return}
  const nav=e.target.closest('#sideNav a[data-view]');if(nav){e.preventDefault();setView(nav.dataset.view);return}
  const mapGo=e.target.closest('[data-open-zone]');if(mapGo){state.district='All';state.zoneSelected=Number(mapGo.dataset.openZone);renderMap();setView('maps');areaUI?.selectArea('wz-'+pad(state.zoneSelected),{focus:false,history:'replace'});$('#mapZoneDetail').scrollIntoView({behavior:'smooth',block:'center'});return}
  const itemGo=e.target.closest('[data-items-zone]');if(itemGo){openZonePickups(itemGo);return}
});
window.addEventListener('hashchange',()=>showLocation());

function makeTabs(el,labels,current,onClick){el.innerHTML=labels.map(label=>`<button type="button" class="${current===label?'active':''}" data-filter="${escape(label)}" aria-pressed="${current===label}">${escape(label)}</button>`).join('');el.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>onClick(b.dataset.filter)))}
function updateProgress(){const n=state.completed.size,p=Math.round(n/42*100);$('#sideProgress').textContent=`${n} / 42 missions`;$('#sidePercent').textContent=p+'%';$('#sideMeter').style.width=p+'%';$('#progressText').textContent=`${n} of 42 missions complete`;$('#trackerMeter').style.width=p+'%'}
const missionFilters=['All','Arrival','The Royale','Mega mysteries','Syndicate','Final climb','Finale','Postgame'];
function missionPickupRows(m){
  const groups=missionZones[m.id]||[];
  if(!groups.length)return '<p class="mission-no-pickups">No fixed Wild Zone opens in this mission. Follow the active in-game objective marker and collect any glowing item balls along your route.</p>';
  return groups.map(zone=>{const rows=zoneItems[zone]||[];return `<div class="mission-pickup-group"><div class="mission-pickup-head"><b>Wild Zone ${pad(zone)} · ${escape(zoneById(zone)?.district||'Lumiose')}</b><button type="button" data-items-zone="${zone}">All pickups ↗</button></div><div class="mission-pickup-list">${rows.length?(Number(zone)===20?pickupZone20Groups(rows.map((r,i)=>({r,i})),entries=>entries.map(({r,i})=>pickupHTML(zone,i,r,true)).join('')):rows.map((r,i)=>pickupHTML(zone,i,r,true)).join('')):'<span class="muted">Loading zone item list…</span>'}</div></div>`}).join('');
}
function pickupHTML(zone,index,r,compact=false){
 const key=`${zone}-${index}`,checked=state.itemsDone.has(key),method=r.method||'Listed in this Wild Zone; compare the written clue and existing game landmarks';
 const photo=/^[a-z0-9-]+$/.test(r.photoAnchor||'')?`<a style="display:block" href="collectible-fieldbook.html#${r.photoAnchor}">Photo directions ↗</a>`:'';
 const tag=photo?'div':'label';
 return `<${tag} class="pickup ${compact?'compact':''} ${checked?'checked':''}"><input type="checkbox" data-pickup="${key}" ${checked?'checked':''} aria-label="Mark ${escape(r.name)} pickup ${index+1} in Wild Zone ${zone} collected"><span class="item-icon">${r.icon?`<img loading="lazy" src="${escape(itemIcon(r.icon))}" alt="" onerror="this.style.display='none'">`:''}</span><span class="pickup-copy"><b>${escape(r.name)}${r.quantity?' × '+escape(r.quantity):''}</b><small>${escape(method)}</small>${photo}</span></${tag}>`;
}
const routeWindows=[[5,1,3],[6,4,9],[7,10,16],[8,17,22],[10,23,29],[14,30,40],[15,41,43],[19,44,55],[20,56,69],[24,70,73],[26,74,85],[30,86,90],[31,91,94],[35,95,106],[38,107,116],[39,117,119]];
const hyperWindows=[[1,121,130],[3,131,146],[6,147,150],[8,151,165],[9,166,174],[11,175,187],[14,188,200]];
function routeRequests(range, limit=8){
  if(!range || !sideQuests.length) return '';
  const rows=sideQuests.filter(q=>Number(q.number)>=range[1]&&Number(q.number)<=range[2]);
  return `<details class="journey-detour"><summary>Side requests around this stage · ${rows.length}</summary><p>Check each unlock condition before searching. They are optional unless the story says otherwise.</p><ul>${rows.slice(0,limit).map(q=>`<li><a href="side-missions.html#quest-${escape(q.number)}">#${escape(q.number)} ${escape(q.name)}</a><small>${escape(q.unlock)}</small></li>`).join('')}</ul>${rows.length>limit?`<a href="journey.html#${range===hyperWindows.find(r=>r[0]===range[0])?'hyper':'mission'}-${range[0]}">See all ${rows.length} in this chapter</a>`:''}</details>`;
}
function journeyStops(m){
  const newlyOpen=zones.filter(z=>z.mission===m.id);
  const range=routeWindows.find(r=>r[0]===m.id);
  const circuit=newlyOpen.length?`<div class="journey-zone-circuit"><b>Visit newly open Wild Zones</b><p>Walk them in this order, then continue the story. Each close-up has climb clues, items and Alpha targets.</p><div>${newlyOpen.map(z=>`<a href="journey.html#zone-${z.id}">Zone ${pad(z.id)} · ${escape(z.district)}</a>`).join('')}</div></div>`:'';
  const dlc=m.id===38?'<p class="journey-dlc-start">Own Mega Dimension? After this postgame introduction, check Hotel Z’s roof for Side Mission 120. Meet Ansha on the Hotel Z roof to begin the DLC. <a href="journey.html#dlc-start">DLC starting route</a></p>':'';
  const preparation=m.id===10?'<p class="journey-dlc-start">Mega Evolution unlocked: <a href="shops.html#mega-shards">Mega Shard shops and stones</a> · <a href="items.html">item pickups</a> · <a href="alphas.html">Alpha encounters</a>.</p>':'';
  return `<div class="journey-inline">${circuit}${routeRequests(range)}${dlc}${preparation}<a href="journey.html#mission-${m.id}">Continue the complete route at Mission ${pad(m.id)}</a></div>`;
}
function renderMissions(){
  const pickupReturn=missionPickupTarget(location.hash);
  const oldPickup=pickupReturn&&$('#mission-'+pickupReturn.mission+' [data-items-zone="'+pickupReturn.zone+'"]');
  const restorePickupFocus=!!oldPickup&&document.activeElement===oldPickup;
  makeTabs($('#missionTabs'),missionFilters,state.missionFilter,v=>{state.missionFilter=v;renderMissions()});
  const q=$('#missionSearch').value.trim().toLowerCase();
  const rows=missions.filter(m=>(state.missionFilter==='All'||m.phase===state.missionFilter)&&(!q||`${m.id} ${m.title} ${m.route} ${missionFocus[m.id]||''} ${mainGuidance[m.id].search}`.toLowerCase().includes(q)));
  $('#missionsList').innerHTML=rows.length?rows.map(m=>{let selected=missionZones[m.id]||[],featured=featuredPokemon[m.id];return `<article class="mission ${state.completed.has(m.id)?'done':''}" id="mission-${m.id}"><div class="mission-top"><input class="mission-check" type="checkbox" data-check="${m.id}" aria-label="Mark mission ${m.id} complete" ${state.completed.has(m.id)?'checked':''}><span class="mission-num">${pad(m.id)}</span><div class="mission-title"><strong>${escape(m.title)}</strong><span>${escape(m.phase)} · ${m.id>37?'postgame':'main story'}</span></div>${featured?`<img class="mission-portrait" src="${featured===659?'sprites/659.png':[716,717,718].includes(featured)?art(featured):sprite(featured)}" alt="" loading="lazy">`:''}<button class="mission-toggle" type="button" aria-expanded="false" data-expand="${m.id}">Open guide ↓</button></div><div class="mission-body">${obedienceNote(m.id)}<div class="mission-guide-grid"><div class="mission-guide-copy"><span class="kicker">MISSION ${pad(m.id)} · YOUR ROUTE</span>${mainGuidance[m.id].route}<div class="mission-practical"><b>PRACTICAL CHECKS</b>${mainGuidance[m.id].checks}</div><div class="field-tip"><b>FIELD TIP</b><span>${escape(mainGuidance[m.id].tip)}</span></div><a class="guide-link" href="walkthrough.html#mission-${m.id}">Full route on this site ↗</a>${[4,6,7,8,14,19,24,30,35].includes(m.id)?`<a class="guide-link" href="royale-guide.html#rank-${({4:'y',6:'x',7:'w',8:'v',14:'e',19:'d',24:'c',30:'b',35:'a'})[m.id]}">Promotion opponent, team and moves ↗</a>`:''}${[9,11,12,13,16,17,18,21,22,23,27,28,29,32,33,34].includes(m.id)?`<a class="guide-link" href="boss-guide.html#boss-${({9:'absol',11:'slowbro',12:'camerupt',13:'victreebel',16:'beedrill',17:'hawlucha',18:'banette',21:'mawile',22:'barbaracle',23:'ampharos',27:'froslass',28:'altaria',29:'venusaur',32:'dragonite',33:'tyranitar',34:'starmie'})[m.id]}">Boss counter, moves and attack tells ↗</a>`:''}</div><div class="mission-map-card"><div class="mission-map-image"><img loading="lazy" src="maps/lumiose-game-map.jpg" alt="Lumiose City map with the relevant district or Wild Zone markers overlaid">${missionOverlay(m)}${itemPins(selected)}</div><div class="mapped-item-info" aria-live="polite"><span class="pin-ball" aria-hidden="true"></span><span><b>${selected.length?`${mappedItems.filter(p=>selected.includes(p.zone)).length} approximate pickup leads nearby`:'Follow the mission marker'}</b><small>${selected.length?'Tap a Poké Ball for its item and height clue.':'Saved approximate pickup leads appear when a Wild Zone opens.'}</small></span></div><div class="mission-map-caption"><b>${escape(missionFocus[m.id]||'Lumiose City')}</b><span>${selected.length?'Tap a zone to see its full map and Alpha list.':/District|Sector|Prism Tower/.test(missionFocus[m.id]||'')?'District focus only. Follow the in-game marker for the exact arena.':'This objective moves across the city; follow its in-game marker.'}</span></div>${selected.length?`<div class="mission-zone-links">${selected.map(z=>`<button type="button" data-open-zone="${z}">Zone ${pad(z)} ↗</button>`).join('')}</div><div class="mission-closeups">${selected.map(id=>{const zone=zoneById(id);return `<details><summary>Open Zone ${pad(id)} close-up · items and climbs</summary>${zoneCloseup(zone)}${zoneRoster(zone)}${accessNotes(zone)}</details>`}).join('')}</div>`:''}</div></div>${journeyStops(m)}<div class="mission-collect"><div class="mission-collect-title"><span class="kicker">PICKUP SWEEP</span><h4>${selected.length?(m.id>=40?'Revisit the legendary zone':'Collect while these zones open'):'Check the way forward'}</h4></div>${missionPickupRows(m)}</div></div></article>`}).join(''):'<div class="empty">No missions match that search.</div>';
  $('#missionsList').querySelectorAll('[data-check]').forEach(box=>box.addEventListener('change',()=>{toggleProgress('completed',Number(box.dataset.check),box.checked)}));
  $('#missionsList').querySelectorAll('[data-expand]').forEach(button=>button.addEventListener('click',()=>{const article=button.closest('.mission');let open=article.classList.toggle('open');button.setAttribute('aria-expanded',String(open));button.textContent=open?'Close guide ↑':'Open guide ↓'}));
  bindPickups($('#missionsList'));bindMapItems($('#missionsList'));bindAccess($('#missionsList'));
  for (const {id} of rows) {
    const card = $('#mission-'+id);
    appendStoryRouteMap(card.querySelector('.mission-guide-copy'), id, missionFocus[id], missionZones[id]);
  }
  if(pickupReturn)showMissionPickup(pickupReturn,restorePickupFocus);
}
$('#missionSearch').addEventListener('input',renderMissions);
$('#clearProgress').addEventListener('click',()=>{if(!readProgressList(progressGroups.completed,state.completed).size)return;if(confirm('Clear all 42 mission checkmarks on this device?'))applyProgress('completed',list=>list.clear())});

let sideQuests=[];
function revealSideQuest(id){
  if(!sideQuests.some(s=>s.number===id))return;
  state.sideFilter='All';
  $('#sideSearch').value='';
  renderSideQuests();
  const target=document.getElementById('tracker-quest-'+id);
  if(!target)return;
  target.querySelector('details').open=true;
  target.focus({preventScroll:true});
  target.scrollIntoView({block:'center'});
}
function renderSideQuests(){
  makeTabs($('#sideTabs'),['All','Base game','Mega Dimension','EX'],state.sideFilter,v=>{state.sideFilter=v;renderSideQuests()});
  const q=$('#sideSearch').value.trim().toLowerCase();
  let rows=sideQuests.filter(s=>{let n=Number(s.number);let category=s.number.startsWith('EX')?'EX':n<=119?'Base game':'Mega Dimension';return (state.sideFilter==='All'||state.sideFilter===category)&&(!q||`${s.number} ${s.name}`.toLowerCase().includes(q))});
  $('#sideList').innerHTML=rows.length?rows.map(s=>`<article id="tracker-quest-${escape(s.number)}" tabindex="-1" class="side-quest ${state.sideCompleted.has(s.number)?'done':''}"><input type="checkbox" data-side-check="${escape(s.number)}" aria-label="Mark side mission ${escape(s.number)} complete" ${state.sideCompleted.has(s.number)?'checked':''}><span class="side-quest-number">#${escape(s.number)}</span><strong>${escape(s.name)}</strong><details class="side-route"><summary>Field notes ↓</summary><div>${sideGuidance[s.number]}${rewardCards[s.number] || ''}<a href="side-missions.html#quest-${escape(s.number)}">Read this quest on our guide ↗</a></div></details></article>`).join(''):'<div class="empty">No side missions match that search.</div>';
  $('#sideList').querySelectorAll('[data-side-check]').forEach(box=>box.addEventListener('change',()=>{toggleProgress('sideCompleted',box.dataset.sideCheck,box.checked)}));
  for (const [index, quest] of rows.entries()) {
    const card = $('#sideList').children[index];
    appendSideRouteMap(card.querySelector('.side-route > div'), quest.number, quest.location, {compact:true});
  }
  updateSideProgress();
}
function updateSideProgress(){let n=state.sideCompleted.size;$('#sideQuestProgress').textContent=`${n} of 203 complete`;$('#sideQuestMeter').style.width=Math.round(n/203*100)+'%'}
$('#sideSearch').addEventListener('input',renderSideQuests);
fetch('side-guide.json').then(r=>{if(!r.ok)throw Error('Side mission index unavailable');return r.json()}).then(rows=>{sideQuests=rows;renderSideQuests();const target=sideTarget(location.hash);if(target)revealSideQuest(target);renderMissions();renderHyperRows()}).catch(()=>{$('#sideList').innerHTML='<div class="empty">The side mission index could not be loaded. Refresh to retry.</div>'});

let hyperRows=[];
function renderHyperRows(){if(!hyperRows.length)return;$('#hyperMissions').innerHTML=hyperRows.map(m=>`<article class="hyper-card"><div class="hyper-top"><span class="hyper-number">${String(m.number).padStart(2,'0')}</span><h3>${escape(m.name)}</h3></div>${hyperspaceGuidance[m.number]}<div class="journey-inline">${routeRequests(hyperWindows.find(r=>r[0]===m.number))}<a href="journey.html#hyper-${m.number}">Next steps in the complete DLC route</a> · <a href="hyperspace-maps.html">Hyperspace maps</a></div><button type="button" data-go="berries">Plan a Hyperspace donut ↗</button></article>`).join('');for(const card of $('#hyperMissions').querySelectorAll('.hyper-card'))appendHyperspaceRouteMap(card, Number(card.querySelector('.hyper-number')?.textContent));}
fetch('hyper.json').then(r=>{if(!r.ok)throw Error('Hyperspace route unavailable');return r.json()}).then(rows=>{hyperRows=rows;renderHyperRows()}).catch(()=>{$('#hyperMissions').innerHTML='<div class="empty">The Hyperspace route could not be loaded. Refresh to retry.</div>'});

function renderBosses(){
  makeTabs($('#bossTabs'),['All','Opening','Midgame','Late game'],state.bossFilter,v=>{state.bossFilter=v;renderBosses()});
  const q=$('#bossSearch').value.trim().toLowerCase();const filtered=bosses.filter((b,i)=>{const group=i<4?'Opening':i<10?'Midgame':'Late game';return (state.bossFilter==='All'||state.bossFilter===group)&&`${b.name} ${b.type} ${b.weak} ${b.where}`.toLowerCase().includes(q)});
  $('#bossGrid').innerHTML=filtered.length?filtered.map(b=>`<article class="boss-card"><div class="poke-frame"><img loading="lazy" src="${sprite(b.dex)}" alt="${escape(b.name)} artwork" onerror="this.classList.add('is-broken')"></div><div><span class="where">${escape(b.where)}</span><h3>Mega ${escape(b.name)}</h3><span class="type-pill">${escape(b.type)}</span><p><b>Bring:</b> ${escape(b.weak)}</p><p>${escape(b.tactic)}</p><button class="dex-inline-link" type="button" data-dex-name="${escape(b.name)}">Open ${escape(b.name)} Pokédex entry</button></div></article>`).join(''):'<div class="empty">No boss matches that search.</div>';
}
$('#bossSearch').addEventListener('input',renderBosses);

let alphaGuide=null;
const alphaSpecies=name=>name.replace(/ \(.*\)$/,'');
function renderAlphas(){
  makeTabs($('#alphaTabs'),['All','Zones 1–6','Zones 7–13','Zones 14–20'],state.alphaFilter,v=>{state.alphaFilter=v;renderAlphas()});
  if(!alphaGuide){$('#alphaGrid').innerHTML='<div class="empty">Loading Alpha locations…</div>';return}
  const q=$('#alphaSearch').value.trim().toLowerCase();const range=state.alphaFilter==='Zones 1–6'?[1,6]:state.alphaFilter==='Zones 7–13'?[7,13]:state.alphaFilter==='Zones 14–20'?[14,20]:[1,20];
  const filtered=alphaGuide.zones.filter(z=>z.zone>=range[0]&&z.zone<=range[1]&&(!q||(/^\d{1,2}$/.test(q)?z.zone===Number(q):`${z.zone} zone ${z.entries.map(e=>e[0]).join(' ')} ${(z.ordinary||[]).join(' ')}`.toLowerCase().includes(q))));
  const target=([name,level,time])=>`<li><button type="button" data-dex-name="${escape(alphaSpecies(name))}">${escape(name)}</button><small>${level?`Lv. ${escape(level)}`:'Lv. 63–65'}${time?` · ${escape(time)}`:''}</small></li>`;
  $('#alphaGrid').innerHTML=filtered.length?filtered.map(z=>{const first=alphaSpecies(z.entries[0][0]),p=dexLumiose.find(d=>d.name===first);return `<article class="alpha-card"><div class="zone-mark">${String(z.zone).padStart(2,'0')} <small>WILD ZONE</small></div>${p?`<img class="alpha-portrait" loading="lazy" src="dex-art/${p.national}.webp" alt="">`:''}<h3>Wild Zone ${z.zone}</h3>${z.rotating?`<p>Two random Alphas appear in the centre on each entry. The ${z.entries.length} species below are possible rolls. The outer ordinary spawns, including six starters, can also roll Alphas after the survey.</p><details class="alpha-pool"><summary>Show all ${z.entries.length} possible Alphas</summary><ul class="alpha-target-list">${z.entries.map(target).join('')}</ul></details>`:`<ul class="alpha-target-list">${z.entries.map(target).join('')}</ul>`}${z.zone===9?`<p>${meowsticRooftop}</p>`:""}<button type="button" data-open-zone="${z.zone}">Open close-up map</button></article>`}).join(''):'<div class="empty">No fixed Alpha zone matches. Try a city district below or the full fieldbook.</div>';
}
$('#alphaSearch').addEventListener('input',renderAlphas);
function renderAlphaExtras(){
  if(!alphaGuide)return;
  const entry=([name,level])=>`<li><button type="button" data-dex-name="${escape(alphaSpecies(name))}">${escape(name)}</button><small>Lv. ${escape(level)}</small></li>`;
  $('#alphaDlc').innerHTML=`<div class="alpha-dlc-head"><span class="kicker">BEYOND THE WILD ZONES</span><h3>Every kind of Alpha route.</h3><p>Fixed street encounters, one-time story Alphas, fossil restorations, HOME gifts, and the changing Mega Dimension portal pools all belong in your Alpha hunt.</p></div><div class="alpha-method-grid"><div><b>City districts</b><p>${alphaGuide.city.map(place=>`${escape(place.where)}: ${place.entries.map(e=>escape(e[0])).join(', ')}`).join(' · ')}</p></div><div><b>Mission 40: catch, do not defeat</b><p>${alphaGuide.anomalous.map(([name,zone])=>`${escape(name)} in Zone ${zone}`).join(' · ')}. Each level 70 encounter is one-time. Catch it before completing the objective.</p></div><div><b>HOME and fossils</b><p>Deposit a Z-A-caught Pokémon into HOME and claim the three Alpha starter gifts in the mobile app. After Side Mission 27, further restorations of Old Amber, Jaw and Sail Fossils have a 1% Alpha chance.</p></div></div><div class="alpha-dlc-head"><span class="kicker">MEGA DIMENSION / HYPERSPACE ALPHAS</span><h3>Match the portal, then roll Alpha Power.</h3><p>Open a portal with the species’ type and star tier shown in our Hyperspace Pokédex. The layout and Alpha spawns change. Sweet donuts can roll Alpha Power: 1% base, 11% at Lv. 1, 21% at Lv. 2, and 51% at Lv. 3 per eligible spawn. The power and target species are not guaranteed.</p></div><p class="alpha-dlc-note">Legendary and mythical encounters listed in the full fieldbook cannot be Alpha. Evolve an Alpha pre-evolution for Alpha evolved forms. Fixed city Alphas can be revisited; anomalous Mission 40 Alphas cannot.</p><p><a href="alphas.html#alpha-catalogue">Search all 364 species in the Alpha Pokédex</a> · <a href="alphas.html#alpha-dratini-rooftops">Chance-Alpha Dratini and Dragonair rooftops</a></p><a class="button primary" href="alphas.html">Full Alpha fieldbook: all locations, pool and exclusions</a> <button type="button" class="button" data-go="berries">Plan an Alpha Power donut</button>`;
}

function renderBerries(){
  makeTabs($('#berryTabs'),['All','Status','Recovery','Training','Resistance','Mega Dimension'],state.berryFilter,v=>{state.berryFilter=v;renderBerries()});
  const q=$('#berrySearch').value.trim().toLowerCase();let matches=[...berries,...hyperBerries].filter(b=>(state.berryFilter==='All'||b.kind===state.berryFilter)&&`${b.name} ${b.kind} ${b.effect} ${b.where}`.toLowerCase().includes(q));
  $('#berryRows').innerHTML=matches.length?matches.map(b=>`<tr><td><span class="berry-cell"><img loading="lazy" src="items/${escape(b.name.replace(/^Hyper /,'').toLowerCase().replace(/ /g,''))}.png" alt="">${escape(b.name)}</span></td><td>${escape(b.effect)}</td><td>${escape(b.where)}</td><td><span class="kind ${b.kind.toLowerCase().replace(' ','-')}">${escape(b.kind)}</span></td></tr>`).join(''):'<tr><td colspan="4">No berries match that search.</td></tr>';
}
$('#berrySearch').addEventListener('input',renderBerries);

const statLabels=['HP','Atk','Def','SpA','SpD','Spe'];
$('#starterGrid').innerHTML=starters.map(s=>`<article class="starter-card"><div class="starter-art"><img loading="lazy" src="${sprite(s.dex)}" alt="${escape(s.name)} artwork" onerror="this.style.display='none'"></div><h3>${escape(s.name)}</h3><span class="starter-type">${escape(s.type)} · ${escape(s.evolves)}</span><p>${escape(s.role)}</p>${s.stats.map((v,i)=>`<div class="stat-row"><span>${statLabels[i]}</span><span class="stat-bar"><i style="width:${Math.min(100,v)}%"></i></span><span>${v}</span></div>`).join('')}<div class="stat-total"><span>BASE STAT TOTAL</span><span>${s.stats.reduce((a,b)=>a+b,0)}</span></div></article>`).join('');

let dexLumiose=[],dexHyperspace=[];
function setDexAddress(source,name){
  const current=location.pathname+location.search+location.hash;
  const next=updateDexAddress(location.href,source,name);
  if(next!==current)history.replaceState(null,'',next);
}
function openDex(name,source){
  const selected=resolveDexSource(name,source,dexLumiose,dexHyperspace);
  if(!selected)return;
  state.dexSource=selected;state.dexFilter='All';state.dexFocused=name;
  $('#dexSearch').value=name;renderDex();
  setDexAddress(selected,name);
  setView('pokedex');
  document.querySelector('.dex-card.open')?.scrollIntoView({behavior:'smooth',block:'center'});
}
function captureGuideMarkup(guide, number, wild){
  if(!guide)return '';
  const additional=guide.additional.map(text=>`<p>${escape(text)}</p>`).join('');
  const zones=guide.zones.map(([title, text])=>`<li><strong>${escape(title)}</strong><p>${escape(text)}</p></li>`).join('');
  const links=guide.links.filter(([target])=>!wild.some(id=>target===`maps.html#zone-${id}`)).map(([target, label])=>(target.startsWith('/')||/^[a-z0-9-]+\.html(?:[?#]|$)/i.test(target))
    ? `<a href="${escape(target)}">${escape(label)}</a>`
    : `<button type="button" data-dex-name="${escape(target)}">${escape(label)}</button>`).join('');
  return `<section class="dex-capture-guide" data-city-capture-note="${number}" aria-label="Capture guide">
    <b>Where to look and how to get there</b>
    ${guide.directions.map(text=>`<p>${escape(text)}</p>`).join('')}
    ${additional}
    ${zones?`<details><summary>Wild Zone levels and conditions</summary><ul>${zones}</ul></details>`:''}
    <p class="dex-capture-uncertainty"><strong>Still to verify.</strong> ${escape(guide.unresolved)}</p>
    ${links?`<div class="dex-location-links">${links}</div>`:''}
  </section>`;
}
function renderDex(){
  makeTabs($('#dexTabs'),['All','Grass','Fire','Water','Electric','Psychic','Dragon','Fairy','Other'],state.dexFilter,v=>{state.dexFilter=v;state.dexFocused=null;setDexAddress(state.dexSource,'');renderDex()});
  const q=$('#dexSearch').value.trim().toLowerCase();
  const dex=state.dexSource==='Lumiose'?dexLumiose:dexHyperspace;
  document.querySelectorAll('[data-dex-source]').forEach(b=>{
    const active=b.dataset.dexSource===state.dexSource;
    b.classList.toggle('active',active);
    b.setAttribute('aria-pressed',String(active));
  });
  let rows=dex.filter(p=>(state.dexFilter==='All'||(state.dexFilter==='Other'?!['Grass','Fire','Water','Electric','Psychic','Dragon','Fairy'].some(t=>p.types.includes(t)):p.types.includes(state.dexFilter)))&&(!q||`${p.number} ${p.national} ${p.name} ${p.types.join(' ')}`.toLowerCase().includes(q)));
  const sort=$('#dexSort').value;if(sort==='name')rows.sort((a,b)=>a.name.localeCompare(b.name));if(sort==='total')rows.sort((a,b)=>b.total-a.total);if(sort==='speed')rows.sort((a,b)=>b.stats[5]-a.stats[5]);
  $('#dexCount').textContent=`${rows.length} of ${dex.length|| (state.dexSource==='Lumiose'?232:132)} ${state.dexSource} entries`;
  $('#dexGrid').innerHTML=rows.length?rows.map(p=>{
    const isHyper=state.dexSource==='Hyperspace',notes=acquisition.base[p.number];
    const wild=Object.entries(zoneRosters).filter(([,names])=>names.includes(p.name)).map(([id])=>Number(id)).sort((a,b)=>a-b);
    const zones=!isHyper?wild.map(id=>`<button type="button" data-open-zone="${id}">Wild Zone ${pad(id)} · ${[18,19].includes(id)?'after Rank B':`Mission ${zoneById(id)?.mission||'?'}`}</button>`).join(''):'';
    const note=isHyper?'':notes?.[1]||'';
    const parent=!isHyper&&notes?.[0]?`<button type="button" data-dex-name="${escape(notes[0])}">Find ${escape(notes[0])} first</button>`:'';
    const nearby=!isHyper&&!wild.length&&note.match(/Wild Zone (\d+)/i);
    const other=isHyper?`<a href="mega-dimension.html">How Hyperspace portals work</a>`:nearby?`<button type="button" data-open-zone="${nearby[1]}">Open nearby Wild Zone ${pad(nearby[1])} map</button>`:!wild.length&&/mission|fossil/i.test(note)?`<a href="side-missions.html">Open mission fieldbook</a>`:'';
    const open=state.dexFocused===p.name;
    return `<article class="dex-card ${open?'open':''}" data-dex-field-preview id="dex-${isHyper?'hyper':'base'}-${p.number}"><button type="button" class="dex-toggle" aria-expanded="${open}" aria-label="${escape(p.name)}, show stats and where to find it"><div class="dex-head"><img loading="lazy" src="dex-art/${p.national}.webp" alt="" onerror="this.onerror=null;this.src='sprites/${p.national}.png'"><div><span class="dex-number">#${String(p.number).padStart(3,'0')} · NATIONAL #${String(p.national).padStart(3,'0')}</span><strong>${escape(p.name)}</strong><span class="dex-types">${escape(p.types.join(' / '))}</span></div></div><div class="dex-total"><span>BASE STAT TOTAL</span><b>${p.total}</b></div><span class="dex-hint">Tap for stats and locations ↓</span></button><div class="dex-stats"><div class="dex-location"><b>Where to get ${escape(p.name)}</b>${!isHyper && verifiedRoutes[p.number] ? verifiedRoutes[p.number] : `${zones?`<div class="dex-location-links">${zones}</div>`:''}${isHyper?hyperspaceRoute(p.national,escape):note?`<p>${escape(note)}</p>`:''}${isHyper?'':captureGuideMarkup(captureGuides[p.number], p.number, wild)}${parent||other?`<div class="dex-location-links">${parent}${other}</div>`:''}`}${isHyper?'':mainSewerDexMarkup(p.national)+wildZone18DexMarkup(p.name)}<div class="dex-location-links" data-read-aloud-skip><a data-dex-permalink href="${escape(dexCardHref(p.name,state.dexSource))}">Link to ${escape(p.name)}’s Pokédex entry</a></div></div><details class="dex-field-stats"><summary>Base stats</summary>${isHyper?`<p class="dex-stat-source">${escape(hyperspaceStatNote(p.national))}</p>`:""}${p.stats.map((v,i)=>`<div class="stat-row"><span>${statLabels[i]}</span><span class="stat-bar"><i style="width:${Math.min(100,v/2)}%"></i></span><span>${v}</span></div>`).join('')}</details></div></article>`;
  }).join(''):'<div class="empty">No Pokémon match that search.</div>';
  $('#dexGrid').querySelectorAll('.dex-toggle').forEach(button=>button.addEventListener('click',()=>{
    const card=button.closest('.dex-card');
    const open=!card.classList.contains('open');
    for(const previous of $('#dexGrid').querySelectorAll('.dex-card.open')){
      if(previous===card)continue;
      previous.classList.remove('open');
      previous.querySelector('.dex-toggle').setAttribute('aria-expanded','false');
    }
    card.classList.toggle('open',open);
    button.setAttribute('aria-expanded',String(open));
    state.dexFocused=open?card.querySelector('strong').textContent:null;
    setDexAddress(state.dexSource,state.dexFocused);
  }));
  refreshDexHabitatLinks();
}
function refreshDexHabitatLinks(){installDexHabitatLinks(document).catch(()=>{});}
$('#dexSearch').addEventListener('input',()=>{state.dexFocused=null;setDexAddress(state.dexSource,'');renderDex()});$('#dexSort').addEventListener('change',renderDex);
document.querySelectorAll('[data-dex-source]').forEach(b=>b.addEventListener('click',()=>{state.dexSource=b.dataset.dexSource;state.dexFilter='All';state.dexFocused=null;$('#dexSearch').value='';setDexAddress(state.dexSource,'');renderDex()}));
Promise.all(['dex.json','hyperdex.json','dex-locations.json','alpha-guide-data.json'].map(path=>fetch(path).then(r=>{if(!r.ok)throw Error('Guide data unavailable');return r.json()}))).then(([base,hyper,locations,alpha])=>{dexLumiose=base;dexHyperspace=hyper;acquisition=locations;alphaGuide=alpha;renderDex();renderAlphas();renderAlphaExtras();renderMap();const target=readDexAddress(location.search);if(target.name)openDex(target.name,target.source)}).catch(()=>{$('#dexGrid').innerHTML='<div class="empty">The guide data could not be loaded. Refresh the page to retry.</div>';$('#alphaGrid').innerHTML='<div class="empty">Alpha data could not be loaded. Refresh the page to retry.</div>'});

function bindPickups(root){root.querySelectorAll('[data-pickup]').forEach(box=>box.addEventListener('change',()=>{toggleProgress('itemsDone',box.dataset.pickup,box.checked)}))}
function updateItemProgress(){const total=Object.values(zoneItems).reduce((a,b)=>a+b.length,0);$('#itemProgress').textContent=`${state.itemsDone.size} of ${total} listed pickups checked`}
function renderMap(){
  $('#districtButtons').innerHTML=['All','Vert','Bleu','Rouge','Jaune','Magenta','Centrico'].map(d=>`<button type="button" data-district="${d}" class="${state.district===d?'active':''}">${d}</button>`).join('');
  $('#districtButtons').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{state.district=b.dataset.district;state.zoneSelected=null;renderMap();areaUI?.clear({history:"replace"})}));
  $('#atlasPins').innerHTML=itemPins(state.zoneSelected?[state.zoneSelected]:[])+zones.filter(z=>state.district==='All'||z.district===state.district).map(z=>`<button type="button" class="atlas-pin ${state.zoneSelected===z.id?'selected':''}" data-select-zone="${z.id}" style="left:${z.x}%;top:${z.y}%" aria-label="Select Wild Zone ${z.id}, ${z.district}">${pad(z.id)}</button>`).join('');
  $('#atlasMap').parentElement.querySelector('.mapped-item-info').innerHTML=state.zoneSelected?`<span class="pin-ball" aria-hidden="true"></span><span><b>Wild Zone ${pad(state.zoneSelected)} selected</b><small>Tap a Poké Ball to identify its pickup, or use the enlarged area at right.</small></span>`:'<span class="pin-ball" aria-hidden="true"></span><span><b>Choose a numbered zone</b><small>Its nearby item pins will appear here.</small></span>';
  $('#atlasPins').querySelectorAll('[data-select-zone]').forEach(b=>b.addEventListener('click',()=>{state.zoneSelected=Number(b.dataset.selectZone);renderMap();areaUI?.selectArea('wz-'+pad(state.zoneSelected),{focus:false,history:true})}));bindMapItems($('#atlasMap'));
  const rows=zones.filter(z=>state.district==='All'||z.district===state.district);
  $('#mapDistrictTitle').textContent=state.zoneSelected?`Wild Zone ${pad(state.zoneSelected)}`:state.district==='All'?'All Wild Zones':`${state.district} District`;
  $('#mapDistrictDesc').textContent=state.zoneSelected?`Poké Ball pins show ${mappedItems.filter(p=>p.zone===state.zoneSelected).length} approximate pickup leads near this zone. Tap one for its item and height clue. These leads do not establish an exact location or floor. The close-up also lists all Wild Zone species and nearby climbing leads.`:`${rows.length} zone${rows.length===1?'':'s'} in this view. Choose a numbered pin or zone card.`;
  $('#mapZones').innerHTML=rows.map(z=>`<button type="button" class="atlas-zone-row ${state.zoneSelected===z.id?'selected':''}" data-select-zone="${z.id}"><span class="zone-badge">${pad(z.id)}</span><span><b>Wild Zone ${z.id} · ${escape(z.district)}</b><small>${[18,19].includes(z.id)?'After reaching Rank B':`Opens at Mission ${z.mission}`} · ${escape(alphaZones.find(a=>a.zone===z.id)?.names||'')}</small></span><span class="zone-arrow">↗</span></button>`).join('');
  $('#mapZones').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{state.zoneSelected=Number(b.dataset.selectZone);renderMap();areaUI?.selectArea('wz-'+pad(state.zoneSelected),{focus:false,history:true})}));
  const z=zoneById(state.zoneSelected);if(!z){$('#mapZoneDetail').innerHTML='<div class="atlas-empty"><span>↖</span><b>Choose a numbered pin</b><p>See an enlarged area map, Pokémon roster, access notes and illustrated item checklist here.</p></div>';return}
  const rowsItems=zoneItems[z.id]||[],alpha=alphaZones.find(a=>a.zone===z.id);
  $('#mapZoneDetail').innerHTML=`<div class="atlas-detail-head"><div><span class="kicker">ZONE ${pad(z.id)} / FIELD NOTES</span><h3>${escape(z.district)} District</h3>${[18,19].includes(z.id)?wildZone18UnlockMarkup():`<p>Opens at Main Mission ${z.mission}</p>`}<p>Alpha targets: ${escape(alpha?.names||'see fieldbook')}</p></div><button data-items-zone="${z.id}" type="button">Item atlas ↗</button></div>${zoneCloseup(z)}${zoneRoster(z)}${accessNotes(z)}<div class="atlas-item-preview"><b>Recorded pickups · ${rowsItems.length}</b>${rowsItems.length?rowsItems.slice(0,8).map((r,i)=>pickupHTML(z.id,i,r,true)).join(''):'<p>Loading item list…</p>'}${rowsItems.length>8?`<button type="button" data-items-zone="${z.id}" class="more-pickups">Show all ${rowsItems.length} pickups ↗</button>`:''}</div><div class="atlas-detail-actions"><button type="button" data-alpha-lookup="${z.id}">View Alpha targets ↗</button><button type="button" data-items-zone="${z.id}">Zone pickup guide ↗</button></div>`;
  $('#mapZoneDetail').querySelector('[data-alpha-lookup]').addEventListener('click',()=>{state.alphaFilter='All';$('#alphaSearch').value=String(z.id);renderAlphas();setView('alphas')});bindPickups($('#mapZoneDetail'));bindMapItems($('#mapZoneDetail'));bindAccess($('#mapZoneDetail'));
  $('#mapZoneDetail').insertAdjacentHTML('beforeend',wildZoneFieldbookMarkup(z.id));
  appendGuidePanel($('#mapZoneDetail'), 'Maps, photographs and written notes', zoneLinks(z.id));
}
$('#mapAll').addEventListener('click',()=>{state.district='All';state.zoneSelected=null;renderMap();areaUI?.clear({history:'replace'})});
function pickupZone20Groups(rows,renderRows){
 const groups=[
   ['Fixed pickups and story gift',rows.filter(({i,r})=>i!==63&&!r.method.startsWith('Hidden')), 'Nine fixed pickups have photos. L’s Zygarde Cube is a separate story gift. The ordinary Poké Ball is unverified; it is not needed for the photo sweep.', '<p><a href="collectible-fieldbook.html#wild-zone-20-photo-sweep">See all nine photo routes</a></p>'],
   ['Unverified pickup',rows.filter(({i})=>i===63),'',''],
   ['Hidden farming drops',rows.filter(({r})=>r.method.startsWith('Hidden')), '56 possible hidden drops: 33 berries, 21 mints, Tiny Mushroom and Pretty Feather. These can respawn as different items and have no individual fixed pins.', '']
 ];
 return groups.filter(([,entries])=>entries.length).map(([name,entries,note,link])=>'<h4>'+name+'</h4>'+(note?'<p>'+note+'</p>':'')+link+'<div class="item-pickup-grid">'+renderRows(entries)+'</div>').join('');
}
function renderItems(){
  $('#itemZoneTabs').innerHTML=['All',...zones.map(z=>z.id)].map(z=>`<button type="button" class="${String(state.itemZone)===String(z)?'active':''}" data-item-zone="${z}">${z==='All'?'All zones':pad(z)}</button>`).join('');
  $('#itemZoneTabs').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{state.itemZone=b.dataset.itemZone;if(itemZoneTarget(location.hash))history.replaceState(history.state,'','#items');renderItems()}));
  const q=$('#itemSearch').value.trim().toLowerCase().replace(/\btm\s+(?=\d)/g,'tm');let total=0;
  $('#itemResults').innerHTML=zones.filter(z=>state.itemZone==='All'||String(z.id)===String(state.itemZone)).map(z=>{const rows=(zoneItems[z.id]||[]).map((r,i)=>({r,i})).filter(({r})=>!q||`${r.name} ${r.method} ${z.id} ${z.district}`.toLowerCase().includes(q));if(!rows.length)return '';total+=rows.length;const renderRows=rows=>rows.map(({r,i})=>pickupHTML(z.id,i,r)).join('');const zone20=Number(z.id)===20;const grouped=zone20?pickupZone20Groups(rows,renderRows):`<div class="item-pickup-grid">${renderRows(rows)}</div>`;return `<article class="item-zone"><div class="item-zone-head"><div><span class="zone-badge">${pad(z.id)}</span><div><span class="kicker">WILD ZONE ${pad(z.id)} · ${escape(z.district)}</span><h3>${rows.length} pickup${rows.length===1?'':'s'} to check</h3></div></div><button type="button" data-open-zone="${z.id}">Show on map ↗</button></div>${grouped}<button type="button" class="zone-source" data-open-zone="${z.id}">See its mapped pickups ↗</button></article>`}).join('')||'<div class="empty">No listed item matches your search.</div>';
  bindPickups($('#itemResults'));updateItemProgress();
}
$('#itemSearch').addEventListener('input',renderItems);
function revealPendingScrew(){
 if(!itemLayoutReady||!pendingScrew)return;
 const n=pendingScrew;
 const target=$('#screwList').querySelector(`[data-screw="${n}"]`)?.closest('.screw-row');
 if(!target)return;
 // The item rows above the screw list load asynchronously. Wait until they
 // and the browser's fragment navigation have settled before placing focus.
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(pendingScrew!==n||!target.isConnected||!target.getClientRects().length)return;
  pendingScrew=null;
  target.focus({preventScroll:true});
  target.scrollIntoView({block:'center',behavior:'instant'});
 }));
}
function updateScrewProgress(){$('#screwProgress').textContent=`${state.screwsDone.size} / 100 found`}
function renderScrews(){
 makeTabs($('#screwTabs'),['All','Vert','Rouge','Bleu','Jaune','Magenta'],screwDistrict,d=>{screwDistrict=d;renderScrews()});
 updateScrewProgress();
 const rows=screwAreas.filter(r=>screwDistrict==='All'||r.district===screwDistrict);
 $('#screwList').innerHTML=rows.map(r=>`<label tabindex="-1" class="screw-row ${state.screwsDone.has(r.number)?'checked':''}"><input type="checkbox" data-screw="${r.number}" ${state.screwsDone.has(r.number)?'checked':''}><span class="screw-number">${pad(r.number)}</span><span><b>${escape(r.district)}</b><small>${escape(r.location)}</small></span></label>`).join('')||'<p>Loading the district checklist…</p>';
 revealPendingScrew();
 $('#screwList').querySelectorAll('[data-screw]').forEach(box=>box.addEventListener('change',()=>{toggleProgress('screwsDone',Number(box.dataset.screw),box.checked)}));
}
function renderLegends(){
  makeTabs($('#legendTabs'),['All','Base story','Gift mission','Mega Dimension','Special Scan'],state.legendFilter,v=>{state.legendFilter=v;renderLegends()});
  const q=$('#legendSearch').value.trim().toLowerCase();const rows=legends.filter(p=>(state.legendFilter==='All'||p.group===state.legendFilter)&&(!q||`${p.name} ${p.group} ${p.where} ${p.route}`.toLowerCase().includes(q)));
  $('#legendGrid').innerHTML=rows.length?rows.map(p=>`<article class="legend-card ${state.legendsDone.has(p.name)?'obtained':''}"><div class="legend-art"><img loading="lazy" src="${art(p.id)}" alt="${escape(p.name)} official artwork" onerror="this.style.display='none'"><span class="legend-art-label">NATIONAL #${p.id}</span></div><div class="legend-card-body"><div class="legend-card-top"><span class="kicker">${escape(p.group)}</span><label><input type="checkbox" data-legend-check="${escape(p.name)}" ${state.legendsDone.has(p.name)?'checked':''}> Obtained</label></div><h3>${escape(p.name)}</h3><div class="legend-place">⌖ ${escape(p.where)}</div><p>${escape(p.route)}</p><div class="legend-tip">${escape(p.tip)}</div><div class="legend-actions">${p.zone?`<button type="button" data-open-zone="${p.zone}">Find zone ${p.zone} ↗</button>`:''}<a href="legendaries.html#legend-${p.name.toLowerCase()}">Complete rare encounter fieldbook ↗</a></div></div></article>`).join(''):'<div class="empty">No route matches your search.</div>';
  $('#legendGrid').querySelectorAll('[data-legend-check]').forEach(box=>box.addEventListener('change',()=>{toggleProgress('legendsDone',box.dataset.legendCheck,box.checked)}));updateLegendProgress();
}
function updateLegendProgress(){const n=state.legendsDone.size;$('#legendProgress').textContent=`${n} of ${legends.length} obtained`;$('#legendMeter').style.width=Math.round(n/legends.length*100)+'%'}
$('#legendSearch').addEventListener('input',renderLegends);
$('#secretGrid').innerHTML=secrets.map(([title,note,href],i)=>`<article class="secret-card"><span class="secret-number">${pad(i+1)}</span><h3>${escape(title)}</h3><p>${escape(note)}</p>${href?`<a class="secret-more" href="${href}">Read the full field note</a>`:''}</article>`).join('');
fetch('map-items.json').then(r=>r.ok?r.json():Promise.reject(Error('Map pins unavailable'))).then(data=>{mappedItems=data;renderMap();renderMissions()}).catch(()=>{});
initDonuts();
fetch('zone-items.json').then(r=>{if(!r.ok)throw Error('Item atlas unavailable');return r.json()}).then(data=>{zoneItems=data;renderItems();renderMap();renderMissions()}).catch(()=>{$('#itemResults').innerHTML='<div class="empty">Item data could not be loaded. Refresh to retry.</div>'}).finally(()=>{itemLayoutReady=true;revealPendingScrew()});
Promise.all(['zone-rosters.json','map-access.json','screw-areas.json'].map(path=>fetch(path).then(r=>{if(!r.ok)throw Error(path);return r.json()}))).then(([rosters,access,screwList])=>{zoneRosters=rosters;accessRoutes=access;screwAreas=screwList;renderMap();renderMissions();renderDex();renderScrews()}).catch(()=>{$('#screwList').textContent='The roof fieldbook could not load. Refresh to retry.'});

renderMissions();renderBosses();renderAlphas();renderBerries();renderMap();renderScrews();renderLegends();updateProgress();showLocation(true);

installAreaSurface({surface:'main',onSelection:({selection})=>{
  const zone=/^wz-(\d{2})$/.exec(selection.areaId||'');
  const number=zone?Number(zone[1]):null;
  if(state.zoneSelected!==number){
    if(number&&state.district!=='All'&&zoneById(number)?.district!==state.district)state.district='All';
    state.zoneSelected=number;renderMap();
  }
}}).then(controller=>{areaUI=controller;}).catch(()=>{});
