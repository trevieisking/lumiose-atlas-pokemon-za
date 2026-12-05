const berries=Object.freeze({
 Cheri:{price:80,shop:'Vert berry stalls',href:'shops.html#shop-berries-vert'},
 Chesto:{price:80,shop:'Vert berry stalls',href:'shops.html#shop-berries-vert'},
 Pecha:{price:80,shop:'Vert berry stalls',href:'shops.html#shop-berries-vert'},
 Rawst:{price:80,shop:'Vert berry stalls',href:'shops.html#shop-berries-vert'},
 Aspear:{price:80,shop:'Vert berry stalls',href:'shops.html#shop-berries-vert'},
 Oran:{price:80,shop:'Vert berry stalls',href:'shops.html#shop-berries-vert'},
 Tamato:{price:200,shop:'Wild Zone 8 berry stalls',href:'shops.html#shop-berries-jaune'},
 Occa:{price:200,shop:'Wild Zone 8 berry stalls',href:'shops.html#shop-berries-jaune'}
});
const boundedCount=(value,max)=>Math.max(0,Math.min(max,Math.trunc(Number(value)||0)));
export function shinyOdds(spawns,charm){
 const perSpawn=-Math.expm1((charm?4:1)*Math.log1p(-1/4096)), n=boundedCount(spawns,1000000);
 return {perSpawn,chance:-Math.expm1(n*Math.log1p(-perSpawn)),
 checksAt:target=>Math.ceil(Math.log1p(-target)/Math.log1p(-perSpawn))};
}
export function berryOrder(lines){
 const combined=new Map();
 for(const {berry,need,inBag} of lines){
  if(!Object.hasOwn(berries,berry))continue;
  const before=combined.get(berry)||{need:0,inBag:0};
  combined.set(berry,{need:before.need+boundedCount(need,999),inBag:Math.max(before.inBag,boundedCount(inBag,999))});
 }
 const items=[...combined].map(([berry,{need,inBag}])=>{const n=Math.max(0,need-inBag);return {berry,need,inBag,n,...berries[berry],cost:n*berries[berry].price};});
 return {items,total:items.reduce((s,row)=>s+row.cost,0)};
}
const number=new Intl.NumberFormat('en-GB'), percent=new Intl.NumberFormat('en-GB',{style:'percent',maximumFractionDigits:2});
const money=n=>'₽'+number.format(n);
const text=(root,key,s)=>{root.querySelector('[data-'+key+']').textContent=s;};
const listen=(root,event,run)=>root.addEventListener(event,run);
function initShiny(root){
 const field=root.querySelector('[data-spawns]'), charm=root.querySelector('[data-shiny-charm]');
 function update(){
  const n=boundedCount(field.value,1000000), o=shinyOdds(n,charm.checked);
  text(root,'shiny-per','1 in '+number.format(Math.round(1/o.perSpawn))+' per fresh spawn');
  text(root,'shiny-chance',o.chance>.9999?'More than 99.99% (not guaranteed)':percent.format(o.chance));
  text(root,'shiny-50',number.format(o.checksAt(.5)));
  text(root,'shiny-90',number.format(o.checksAt(.9)));
  text(root,'shiny-95',number.format(o.checksAt(.95)));
 }
 listen(root,'input',update);update();
}
function initBerry(root){
 const rows=[...root.querySelectorAll('[data-berry-line]')];
 const update=()=>{
  const info=berryOrder(rows.map(r=>({berry:r.querySelector('select').value,need:r.querySelector('[data-need]').value,inBag:r.querySelector('[data-in-bag]').value})));
  const list=root.querySelector('[data-berry-shopping]');list.replaceChildren();
  for(const line of info.items.filter(x=>x.need>0)){
   const li=document.createElement('li'), a=document.createElement('a');a.href=line.href;a.textContent=line.shop;
   li.append(line.n?line.berry+' ×'+line.n+' · '+money(line.cost)+' · ':line.berry+': already have enough · ',a);list.append(li);
  }
  text(root,'berry-total',money(info.total));
  root.querySelector('[data-berry-none]').hidden=info.items.some(x=>x.need>0);
 };
 function usePreset(empty){
  const start=[['Cheri',20],['Tamato',5],['Occa',5]];
  rows.forEach((r,i)=>{
   r.querySelector('select').value=empty?'':start[i][0];
   r.querySelector('[data-need]').value=empty?0:start[i][1];
   r.querySelector('[data-in-bag]').value=0;
  });
  update();
 }
 listen(root,'input',update);listen(root,'change',update);
 root.querySelector('[data-berry-preset]').addEventListener('click',()=>usePreset(false));
 root.querySelector('[data-berry-reset]').addEventListener('click',()=>usePreset(true));
 if(new URLSearchParams(location.search).get('berry-order')==='112'&&location.hash==='#berries'){
  usePreset(false);
  // Explicit mission shortcut only. Do not persist calculator input or change guide progress.
  requestAnimationFrame(()=>root.scrollIntoView({block:'start'}));
 }else update();
}
if(typeof document!=='undefined'){
 const s=document.querySelector('[data-atlas-shiny-tool]'),b=document.querySelector('[data-atlas-berry-tool]');
 if(s)initShiny(s);if(b)initBerry(b);
}
