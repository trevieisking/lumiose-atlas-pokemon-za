import './items-data.js';
import {buildCollectibleCatalog,buildCollectibleIndex} from './atlas-collectibles.mjs';
import {centreSymbols,centres,photoFinds,sceneLabel,sceneHeight,projectCity,isOfficialPlacement,registeredStreetLabels,namedCentreSymbols,gazebos} from './lumiose-3d-data.mjs';
const by=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const node=document.createElement(tag);if(text)node.textContent=text;if(cls)node.className=cls;return node;};
const link=(href,text)=>{const node=el('a',text);node.href=href;return node;};
const norm=s=>s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'');
const view=by('city-view'),surface=by('city-surface'),shadow=by('city-shadow'),markerLayer=by('city-pins'),stems=by('city-stems'),models=by('city-models');
const search=by('city-search'),layer=by('city-layer'),floorFilter=by('city-floor'),list=by('city-list'),status=by('city-result-status'),details=by('city-selection');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const initial={zoom:1,yaw:0,tilt:true,x:0,y:0};let cam={...initial},size={width:view.clientWidth,height:view.clientHeight};
let records=[],selected=null,currentPins=[],animation=0,focusAnchor=null,selectedLandmark=null;
const modelPolygons=Array.from({length:17},()=>{const p=document.createElementNS('http://www.w3.org/2000/svg','polygon');models.append(p);return p;});
const project=(xy,z=0,camera=cam)=>projectCity(xy,z,camera,size);
const clampZoom=z=>Math.max(.75,Math.min(7,z));
const xyOk=p=>Array.isArray(p)&&p.length===2&&p.every(v=>Number.isFinite(v)&&v>=0&&v<=1920);
function renderModel(){
 const m=selectedLandmark;
 models.style.display=m?'':'none';
 if(!m)return;
 const points=Array.from({length:8},(_,i)=>{
  const a=(22.5+i*45)*Math.PI/180;
  return [m.xy[0]+m.radius*Math.cos(a),m.xy[1]+m.radius*Math.sin(a)];
 });
 const foot=points.map(p=>project(p)),eaves=points.map(p=>project(p,m.eaves)),top=project(m.xy,m.roof);
 const faces=[];
 for(let i=0;i<8;i++){
  const j=(i+1)%8;
  faces.push({points:[foot[i],foot[j],eaves[j],eaves[i]],depth:(foot[i][1]+foot[j][1])/2,cls:'gazebo-wall'});
 }
 for(let i=0;i<8;i++){
  const j=(i+1)%8;
  faces.push({points:[eaves[i],eaves[j],top],depth:10000+(foot[i][1]+foot[j][1])/2,cls:'gazebo-roof-'+(i%2)});
 }
 faces.sort((a,b)=>a.depth-b.depth).unshift({points:foot,cls:'gazebo-foot'});
 for(const [i,face] of faces.entries()){
  modelPolygons[i].setAttribute('points',face.points.map(p=>p.join(',')).join(' '));
  modelPolygons[i].setAttribute('class',face.cls);
 }
}
function render(){
 const origin=project([0,0]),x=project([1,0]),y=project([0,1]);
 const matrix=(z)=>'matrix('+[x[0]-origin[0],x[1]-origin[1],y[0]-origin[0],y[1]-origin[1],...project([0,0],z)].join(',')+')';
 surface.style.transform=matrix(0);shadow.style.transform=matrix(-40);renderModel();
 view.querySelector('.north').style.rotate=cam.yaw+'deg';
 for(const p of currentPins){
  const floor=p.row.scene?sceneHeight[p.row.scene]||0:0;
  const [left,top]=project(p.row.xy,floor),[baseX,baseY]=project(p.row.xy);
  p.node.style.left=left+'px';p.node.style.top=top+'px';
  const visible=left>=7&&left<=size.width-7&&top>=7&&top<=size.height-7;
  p.node.hidden=!visible;
  if(p.stem){
   for(const [key,value] of Object.entries({x1:baseX,y1:baseY,x2:left,y2:top}))p.stem.setAttribute(key,value);
   p.stem.style.display=visible&&cam.tilt?'':'none';
  }
 }
}
function stop(){if(animation)cancelAnimationFrame(animation);animation=0;}
function animate(next){
 stop();if(reduce.matches){cam=next;render();return;}
 const from={...cam},start=performance.now();
 function frame(now){const t=Math.min(1,(now-start)/270),e=1-(1-t)**3;
  cam={...next};for(const k of ['x','y','zoom','yaw'])cam[k]=from[k]+(next[k]-from[k])*e;
  render();animation=t<1?requestAnimationFrame(frame):0;
 }animation=requestAnimationFrame(frame);
}
function centred(next,anchor){
 const p=project(anchor.xy,anchor.height||0,{...next,x:0,y:0});
 return {...next,x:size.width*.50-p[0],y:size.height*.46-p[1]};
}
function zoom(f){
 const z=clampZoom(cam.zoom*f);
 animate(focusAnchor?centred({...cam,zoom:z},focusAnchor):{...cam,x:cam.x*z/cam.zoom,y:cam.y*z/cam.zoom,zoom:z});
}
function select(row,{mobileScroll=false}={}){
 selected=row.id;focusAnchor=null;selectedLandmark=row.landmark||null;renderDetail(row);
 if(xyOk(row.xy)||xyOk(row.areaXY)||xyOk(row.landmark?.xy)){
  const n={...cam,zoom:row.landmark?7:row.areaXY?3.05:row.kind==='zone'?2.65:4.5};
  focusAnchor={xy:row.xy||row.areaXY||row.landmark.xy,height:row.xy?sceneHeight[row.scene]||0:row.landmark?.roof||0};
  animate(centred(n,focusAnchor));
 }else{
  // Unpositioned pickups have directions, not a camera target. Clear the old model now.
  stop();render();
 }
 for(const b of document.querySelectorAll('[data-city-id]'))b.setAttribute('aria-pressed',String(b.dataset.cityId===selected));
 if(mobileScroll&&matchMedia('(max-width:750px)').matches)by('selection-title').scrollIntoView({block:'start',behavior:reduce.matches?'instant':'smooth'});
}
function renderDetail(row){
 const name=el('h3',row.name),chip=el('span',row.scene?sceneLabel[row.scene]:row.badge,'chip');
 const nodes=[name,chip];if(row.area)nodes.push(el('p',row.area));
 if(row.description)nodes.push(el('p',row.description));
 if(row.photo){
  const photo=new Image();photo.src=row.photo;photo.loading='lazy';photo.alt='In-game evidence: '+row.name+' · '+row.area;
  nodes.push(photo);
 }
 if(row.directions?.length){const ol=el('ol');ol.append(...row.directions.map(s=>el('li',s)));nodes.push(ol);}
 if(row.kind==='pickups'){
  nodes.push(el('p',row.xy?'Exact reviewed city placement. The raised layer is illustrative, not a measured height.':
   row.landmark?'The map frames the gazebo footprint and shows an illustrative roof. This is a landmark model, not an exact item pin.':
   row.areaXY?'The map zooms to the Wild Zone, not to a guessed pickup pin. The photo shows the actual spot.':
   'The gallery shows the spot. No exact city-map coordinate has been verified.'));
 }
 let actions=el('div',null,'city-action-links');if(row.href)actions.append(link(row.href,row.linkText||'Open the full Atlas reference'));
 if(row.xy||row.areaXY||row.landmark){actions.append(link('#city-view','See the map focus'));}
 if(actions.childNodes.length)nodes.push(actions);details.replaceChildren(...nodes);
}
function build(){
 const kind=layer.value,q=norm(search.value.trim()),floor=floorFilter.value;
 by('floor-filter').hidden=kind!=='pickups';
 const matches=records.filter(x=>x.kind===kind&&!x.pinOnly&&(kind!=='pickups'||floor==='all'||floor===x.scene)&&(!q||norm([x.name,x.area,x.description,x.badge].join(' ')).includes(q)));
 if(q)matches.sort((a,b)=>Number(norm(b.name)===q)-Number(norm(a.name)===q));
 list.replaceChildren();markerLayer.replaceChildren();stems.replaceChildren();currentPins=[];
 status.textContent=matches.length+' '+(matches.length===1?'result':'results')+(kind==='lifts'?' · approach areas, not exact lift pins':'');
 for(const row of matches){
  if(!row.pinOnly){
   const b=el('button',row.name);b.type='button';b.dataset.cityId=row.id;
   b.setAttribute('aria-pressed',String(row.id===selected));
   b.append(el('small',[row.scene?sceneLabel[row.scene]:row.badge,row.area].filter(Boolean).join(' · ')));
   b.addEventListener('click',()=>select(row,{mobileScroll:true}));const li=el('li');li.append(b);list.append(li);
  }
 }
 // Unmatched centre icons stay visible in the unfiltered view only.
 const rows=kind==='centres'&&!q?[...matches,...records.filter(r=>r.pinOnly)]:matches;
 for(const row of rows){
  if(!xyOk(row.xy))continue;
  const b=el('button',row.symbol||row.name,'city-pin');b.type='button';b.dataset.kind=kind;b.dataset.cityId=row.id;
  b.setAttribute('aria-label',row.name+(row.badge?', '+row.badge:''));b.setAttribute('aria-pressed',String(row.id===selected));
  const tip=el('span',row.name,'tooltip');tip.setAttribute('aria-hidden','true');b.append(tip);b.addEventListener('click',()=>select(row));
  markerLayer.append(b);
  const stem=row.scene&&sceneHeight[row.scene]!==0?document.createElementNS('http://www.w3.org/2000/svg','line'):null;
  if(stem){stem.setAttribute('stroke','#ffe2a0');stem.setAttribute('stroke-width','2');stem.setAttribute('stroke-dasharray','4 3');stems.append(stem);}
  currentPins.push({row,node:b,stem});
 }
 if(!list.children.length){const p=el('li','No matching names in this layer. Try a shorter search.');list.append(p);}
 render();
}
const get=async name=>{const r=await fetch(name);if(!r.ok)throw Error(name);return r.json();};
try{
 const [map,register]=await Promise.all([get('atlas-explorer-data.json'),get('atlas-collectibles-data.json')]);
 const catalogue=buildCollectibleIndex(buildCollectibleCatalog(window.ATLAS_ITEM_EVIDENCE),register);
 const pickups=catalogue.filter(r=>isOfficialPlacement(r)&&xyOk(r.xy));
 const zones=new Map(map.zones.map(z=>[z.number,z]));
 for(const item of pickups)records.push({id:item.id,kind:'pickups',name:item.name,xy:item.xy,scene:item.scene,area:item.floor,description:item.unlock,directions:item.directions,href:item.link,symbol:'●',badge:'Collectible #'+item.number});
 for(const [id,name,area,scene,zone,photo,description] of photoFinds)records.push({id,name,area,scene,description,kind:'pickups',
  areaXY:zones.get(zone)?.xy,landmark:gazebos[id],photo:'assets/atlas/collectibles/'+id+'/'+photo,href:'collectible-fieldbook.html#'+id,linkText:'See pickup photos'});
 for(const z of map.zones)records.push({id:z.id,kind:'zone',name:z.name,area:z.district,xy:z.xy,href:z.link,badge:'Zone centre for orientation',symbol:String(z.number)});
 for(const a of map.holovators)records.push({id:a.id,kind:'lifts',name:a.name,area:a.area,xy:a.xy,description:a.directions,
  href:'atlas-explorer.html?place='+encodeURIComponent(a.id),badge:'Photographed approach area',symbol:'↑'});
 const matchedCentreIcons=new Set();
 for(const [id,name,area] of centres){
  const match=namedCentreSymbols[id];
  if(match)matchedCentreIcons.add(match.icon);
  records.push({id:'center-'+id,kind:'centres',name:name+' Pokémon Center',area,href:'game-content.html#center-'+id,
   badge:match?'In-game map symbol, not the door':'Named location in the city directory',
   xy:match?centreSymbols[match.icon]:null,photo:match?.photo,symbol:'✚'});
 }
 for(const [i,xy] of centreSymbols.entries())if(!matchedCentreIcons.has(i))records.push({id:'centre-symbol-'+(i+1),kind:'centres',name:'Pokémon Center symbol '+(i+1),xy,pinOnly:true,symbol:'✚',badge:'In-game map symbol, not the door',href:'game-content.html#services'});
 const streetGroups=new Map();
 for(const sector of map.sectors){
  const ref=sector.source_map_reference;
  if(!ref?.image_path)continue;
  for(const name of ref.visible_labels||[]){
   if(!/\b(street|avenue|boulevard|canalside|canal|waterway|plaza)\b/i.test(name))continue;
   if(!streetGroups.has(name))streetGroups.set(name,{id:'street-'+streetGroups.size,kind:'street',name,area:sector.name,
    badge:'Visible in the in-game sector photograph',href:sector.link,photo:ref.image_path,linkText:'Open the labelled sector map'});
  }
  records.push({id:sector.id,kind:'street',name:sector.name,area:sector.street_bearing?.text,href:sector.link,
    badge:'Labelled sector reference',photo:ref.image_path,linkText:'Open the labelled sector map'});
 }
 for(const row of streetGroups.values()){
  const confirmed=registeredStreetLabels[row.name];
  if(!confirmed)continue;
  Object.assign(row,{xy:confirmed.xy,description:confirmed.note,photo:confirmed.image,href:confirmed.source,
   linkText:'Open the evidence map photo',badge:'Checked street label · orientation only'});
 }
 records.push(...[...streetGroups.values()].sort((a,b)=>a.name.localeCompare(b.name)));
 by('city-coverage').textContent=pickups.length+' exact pickup pins · '+photoFinds.length+' photographed pickups in this preview. More appear only when their positions are verified.';
 build();
}catch(e){status.textContent='Map references could not load. The existing interactive Atlas is still available.';}
search.addEventListener('input',build);floorFilter.addEventListener('change',build);const modeButtons=[...document.querySelectorAll('[data-city-layer]')];
for(const button of modeButtons)button.addEventListener('click',()=>{
 if(layer.value===button.dataset.cityLayer)return;
 layer.value=button.dataset.cityLayer;
 for(const b of modeButtons)b.setAttribute('aria-pressed',String(b===button));
 search.value='';selected=null;focusAnchor=null;selectedLandmark=null;
 details.replaceChildren(el('p','Choose a result to see the route, evidence and floor.'));
 build();
});
new ResizeObserver(()=>{size={width:view.clientWidth,height:view.clientHeight};if(focusAnchor)cam=centred(cam,focusAnchor);render();}).observe(view);
document.querySelector('.bar').addEventListener('click',e=>{
 const button=e.target.closest('[data-action]');if(!button)return;
 switch(button.dataset.action){
  case 'in':zoom(1.35);break;case 'out':zoom(1/1.35);break;
  case 'left':case 'right':{const next={...cam,yaw:cam.yaw+(button.dataset.action==='left'?-30:30)};animate(focusAnchor?centred(next,focusAnchor):next);break;}
  case 'tilt':{const next={...cam,tilt:!cam.tilt};button.setAttribute('aria-pressed',String(next.tilt));animate(focusAnchor?centred(next,focusAnchor):next);break;}
  case 'reset':focusAnchor=null;selectedLandmark=null;animate({...initial});document.querySelector('[data-action=tilt]').setAttribute('aria-pressed','true');break;
 }
});
view.addEventListener('keydown',e=>{
 if(e.target!==view)return;
 if(e.key==='+'||e.key==='='){e.preventDefault();zoom(1.35);return;}
 if(e.key==='-'){e.preventDefault();zoom(1/1.35);return;}
 const d={ArrowLeft:[32,0],ArrowRight:[-32,0],ArrowUp:[0,32],ArrowDown:[0,-32]}[e.key];
 if(d){e.preventDefault();focusAnchor=null;stop();cam.x+=d[0];cam.y+=d[1];render();}
});
const pointers=new Map();const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
view.addEventListener('pointerdown',e=>{
 if(e.target.closest('button'))return;
 stop();focusAnchor=null;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});view.setPointerCapture(e.pointerId);view.dataset.dragging='';
});
view.addEventListener('pointermove',e=>{
 const old=pointers.get(e.pointerId);if(!old)return;
 const next={x:e.clientX,y:e.clientY},other=[...pointers].find(([id])=>id!==e.pointerId)?.[1];
 pointers.set(e.pointerId,next);
 if(other){
  const r=clampZoom(cam.zoom*dist(next,other)/Math.max(5,dist(old,other)))/cam.zoom;
  const rect=view.getBoundingClientRect(),cx=(next.x+other.x)/2-rect.left-size.width/2,cy=(next.y+other.y)/2-rect.top-size.height/2;
  cam.x=cx+(cam.x-cx)*r;cam.y=cy+(cam.y-cy)*r;cam.zoom*=r;
 }else{cam.x+=next.x-old.x;cam.y+=next.y-old.y;}
 const edge=Math.max(size.width,size.height)*cam.zoom;
 cam.x=Math.max(-edge,Math.min(edge,cam.x));cam.y=Math.max(-edge,Math.min(edge,cam.y));render();
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(event,e=>{pointers.delete(e.pointerId);if(!pointers.size)delete view.dataset.dragging;});
render();
