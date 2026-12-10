// Original Lumiose Atlas recipe planner. Ingredient values are game reference data.
const starMarks=['☆☆☆☆☆','★☆☆☆☆','★★☆☆☆','★★★☆☆','★★★★☆','★★★★★'];
const thresholds=[0,120,240,350,700,960], drains=[1,1.6,3.5,7.5,10];
const names=['Sweet','Spicy','Sour','Bitter','Fresh'];
const power={Sweet:'Shiny chance, Alpha chance and size powers',Spicy:'Moves, Attack, Sp. Atk and Speed',Sour:'Item drops, Big Haul, Mega charging and Mega conservation',Bitter:'Defense, Sp. Def and type resistance',Fresh:'Encounter frequency and catching'};
const presets=[
 {title:'1★ first survey',goal:'A three-berry start after finding the first Hyper Berries.',ingredients:[['Hyper Aspear Berry',3]]},
 {title:'2★ modest run',goal:'A longer survey using only shop berries, once eight slots open.',ingredients:[['Roseli Berry',8]]},
 {title:'3★ survey',goal:'A balanced midgame donut for a three-star distortion.',ingredients:[['Hyper Oran Berry',8]]},
 {title:'4★ berry hunt',goal:'Sour flavor favours item, Big Haul and Mega powers; the roll is random.',ingredients:[['Hyper Kasib Berry',6]]},
 {title:'5★ shiny hunt',goal:'Strong Sweet flavor makes Sparkling Power eligible, with no guaranteed roll.',ingredients:[['Hyper Tanga Berry',8]]},
 {title:'5★ item and treasure hunt',goal:'Sour flavor can roll Item Power: Berries, Treasure or other item variants.',ingredients:[['Hyper Kasib Berry',8]]},
 {title:'5★ Mega conservation',goal:'Sour flavor can roll Mega Power Conservation or Charging.',ingredients:[['Hyper Kasib Berry',8]]},
 {title:'5★ catching and encounters',goal:'Fresh flavor can roll Catching or Encounter Power.',ingredients:[['Hyper Payapa Berry',8]]},
 {title:'5★ combat boost',goal:'Spicy flavor can roll offensive powers; large temporary level boost.',ingredients:[['Hyper Coba Berry',8]]},
 {title:'5★ Hoopa · six-minute mix',goal:'Calculated for Side Mission 196. Matches the recorded donut’s time and level boost, not its confirmed ingredients or rolled powers. Check Ansha’s preview before baking.',ingredients:[['Hyper Shuca Berry',4],['Hyper Roseli Berry',2],['Hyper Babiri Berry',1],['Hyper Chilan Berry',1]]},
 {title:'5★ longest timer',goal:'High calorie total for longer 5★ survey time; power mix varies.',ingredients:[['Hyper Babiri Berry',8]]},
 {title:'1★ spicy practice',goal:'A short offensive-power practice donut while learning the early survey loop.',ingredients:[['Hyper Cheri Berry',4]]},
 {title:'1★ shop-berry sweet',goal:'A four-slot option made from regular shop berries. Sweet can roll Alpha or size powers.',ingredients:[['Roseli Berry',4]]},
 {title:'2★ fresh scouting',goal:'A modest Fresh donut for encounter or catching power attempts.',ingredients:[['Hyper Chesto Berry',6]]},
 {title:'2★ mixed supply run',goal:'A low-cost mixed-flavor recipe to reach two stars. Its power focus is less predictable.',ingredients:[['Hyper Oran Berry',4]]},
 {title:'3★ fresh and bitter scout',goal:'Fresh leads, with a sizeable Bitter score. Inspect Ansha’s actual power roll before entering.',ingredients:[['Hyper Kelpsy Berry',5]]},
 {title:'3★ spicy trainer route',goal:'Favor Attack, Sp. Atk, Speed or move powers before a Trainer-heavy battle zone.',ingredients:[['Hyper Grepa Berry',5]]},
 {title:'3★ catch and item mix',goal:'Fresh and Sour both contribute; use when you can accept a variable catching or item roll.',ingredients:[['Hyper Hondew Berry',6]]},
 {title:'3★ short sweet hunt',goal:'Three rare Hyper Tanga Berries clear the three-star score; plan for a shorter timer.',ingredients:[['Hyper Tanga Berry',3]]},
 {title:'4★ sweet sweep',goal:'A six-berry Sweet option for Alpha, size or Sparkling Power attempts in four-star zones.',ingredients:[['Hyper Tanga Berry',6]]},
 {title:'4★ offensive sweep',goal:'Strong Spicy score for a four-star Trainer route or a difficult boss attempt.',ingredients:[['Hyper Coba Berry',7]]},
 {title:'4★ long catch sweep',goal:'Fresh-focus donut with more energy for catching and encounter attempts.',ingredients:[['Hyper Payapa Berry',7]]},
 {title:'4★ economical item sweep',goal:'Seven mid-tier Sour berries reach four stars without using Hyper Kasib.',ingredients:[['Hyper Shuca Berry',7]]},
 {title:'4★ Sour with Courier berries',goal:'Use eight slots and save rarer berries for special orders. Wacan and Passho can drop from 3★ Battle Zone Couriers.',ingredients:[['Hyper Wacan Berry',5],['Hyper Passho Berry',3]]},
 {title:'4★ Bitter with Courier berries',goal:'An eight-slot alternative if you have plenty of Hyper Passho. Check the rolled powers in Ansha’s preview.',ingredients:[['Hyper Passho Berry',8]]},
 {title:'5★ mixed Sour stockpile',goal:'A Kasib-and-Roseli mix with Sour leading. Try for Item Power: Berries or Big Haul.',ingredients:[['Hyper Kasib Berry',4],['Hyper Roseli Berry',4]]},
 {title:'5★ fewer Kasib berries',goal:'Stretch a small Kasib supply with Roseli while keeping Sour in the lead.',ingredients:[['Hyper Kasib Berry',2],['Hyper Roseli Berry',6]]},
 {title:'5★ long Sour survey',goal:'Sour leads for item or Mega powers, with more energy than the all-Kasib mix.',ingredients:[['Hyper Kasib Berry',4],['Hyper Babiri Berry',4]]},
 {title:'5★ Sweet with longer timer',goal:'Blend Tanga and Haban for a longer Sweet run while aiming for Sparkling or Alpha powers.',ingredients:[['Hyper Tanga Berry',4],['Hyper Haban Berry',4]]},
 {title:'5★ high-energy Sweet',goal:'A calorie-rich Sweet mix with a Fresh secondary score. Choose the rolled powers in game.',ingredients:[['Hyper Haban Berry',8]]},
 {title:'5★ Sour without Kasib',goal:'Hyper Roseli alone reaches five stars and favors item or Mega power rolls.',ingredients:[['Hyper Roseli Berry',8]]},
 {title:'5★ defensive route',goal:'Bitter flavor favors Defense, Sp. Def or resistance powers for dangerous fights.',ingredients:[['Hyper Charti Berry',8]]},
 {title:'5★ high-level Spicy',goal:'A strong Spicy and secondary Bitter combination with a high temporary level boost.',ingredients:[['Hyper Chilan Berry',8]]},
 {title:'5★ long Fresh route',goal:'Fresh leads for catching and encounters, with a high-energy Haban blend.',ingredients:[['Hyper Haban Berry',5],['Hyper Payapa Berry',3]]},
 {title:'5★ high-energy Bitter',goal:'Seven high-calorie berries reach five stars for a long defensive-power run.',ingredients:[['Hyper Babiri Berry',7]]},
 {title:'Bad Dreams Cruller · story',goal:'Calculated mix that clears all five Darkrai flavor targets. Select the special order after its story ingredient unlocks.',ingredients:[['Hyper Haban Berry',4],['Hyper Babiri Berry',1],['Hyper Roseli Berry',3]]},
 {title:'Omega Old-Fashioned · Groudon',goal:'Calculated mix that clears the Groudon flavor targets. Use Ansha’s special order when available.',ingredients:[['Hyper Haban Berry',5],['Hyper Chilan Berry',1],['Hyper Roseli Berry',2]]},
 {title:'Alpha Old-Fashioned · Kyogre',goal:'Calculated mix that clears the Kyogre flavor targets. Use Ansha’s special order when available.',ingredients:[['Hyper Haban Berry',1],['Hyper Colbur Berry',4],['Hyper Chilan Berry',3]]},
 {title:'Delta Old-Fashioned · Rayquaza',goal:'Calculated mix that clears the Rayquaza flavor targets. Use Ansha’s special order when available.',ingredients:[['Hyper Tanga Berry',2],['Hyper Colbur Berry',5],['Hyper Chilan Berry',1]]},
 {title:'Plasma-Glazed · Zeraora',goal:'Calculated mix that clears the Zeraora flavor targets after the EX request unlocks.',ingredients:[['Hyper Kasib Berry',4],['Hyper Babiri Berry',1],['Hyper Chilan Berry',3]]}
];
// These are calculated Atlas recipe cards. Flavor columns
// are Sweet, Spicy, Sour, Bitter, Fresh; Ansha's in-game preview is final.
const specialAlternatives={
 "Omega Old-Fashioned · Groudon":{id:"omega",min:[260,160,160,20,260],options:[
  {"id":"omega-1","label":"Start here • saves Colbur and Chilan","ingredients":[["Hyper Payapa Berry",3],["Hyper Tanga Berry",3],["Hyper Roseli Berry",2]]},
  {"id":"omega-2","label":"No Payapa, Haban or Roseli","ingredients":[["Hyper Tamato Berry",1],["Hyper Rindo Berry",2],["Hyper Yache Berry",1],["Hyper Tanga Berry",2],["Hyper Kasib Berry",1],["Hyper Colbur Berry",1]]},
  {"id":"omega-3","label":"Seven slots • strong all-rounder","ingredients":[["Hyper Occa Berry",1],["Hyper Coba Berry",2],["Hyper Kasib Berry",1],["Hyper Haban Berry",2],["Hyper Colbur Berry",1]]},
  {"id":"omega-4","label":"No Tanga • four ingredients","ingredients":[["Hyper Yache Berry",2],["Hyper Coba Berry",2],["Hyper Kasib Berry",2],["Hyper Haban Berry",2]]},
  {"id":"omega-5","label":"No Kasib • use Shuca instead","ingredients":[["Hyper Tamato Berry",1],["Hyper Shuca Berry",1],["Hyper Coba Berry",1],["Hyper Payapa Berry",1],["Hyper Tanga Berry",3],["Hyper Colbur Berry",1]]},
  {"id":"omega-6","label":"More energy • use a stocked bag","ingredients":[["Hyper Haban Berry",4],["Hyper Babiri Berry",1],["Hyper Chilan Berry",1],["Hyper Roseli Berry",2]]},
 ]},
 "Alpha Old-Fashioned · Kyogre":{id:"alpha",min:[50,50,210,180,370],options:[
  {"id":"alpha-1","label":"Start here • saves Colbur and Chilan","ingredients":[["Hyper Payapa Berry",3],["Hyper Charti Berry",2],["Hyper Kasib Berry",1],["Hyper Haban Berry",1],["Hyper Roseli Berry",1]]},
  {"id":"alpha-2","label":"No Haban, Colbur, Babiri, Chilan or Roseli","ingredients":[["Hyper Yache Berry",1],["Hyper Kebia Berry",1],["Hyper Shuca Berry",1],["Hyper Payapa Berry",3],["Hyper Charti Berry",1],["Hyper Kasib Berry",1]]},
  {"id":"alpha-3","label":"Seven slots • if you have Colbur","ingredients":[["Hyper Yache Berry",2],["Hyper Charti Berry",1],["Hyper Colbur Berry",3],["Hyper Chilan Berry",1]]},
  {"id":"alpha-4","label":"No Payapa","ingredients":[["Hyper Tamato Berry",1],["Hyper Yache Berry",2],["Hyper Charti Berry",2],["Hyper Kasib Berry",1],["Hyper Colbur Berry",2]]},
  {"id":"alpha-5","label":"No Charti or Kasib","ingredients":[["Hyper Passho Berry",1],["Hyper Shuca Berry",2],["Hyper Payapa Berry",4],["Hyper Babiri Berry",1]]},
  {"id":"alpha-6","label":"Three ingredients • no Chilan","ingredients":[["Hyper Tamato Berry",2],["Hyper Passho Berry",3],["Hyper Colbur Berry",3]]},
 ]},
 "Delta Old-Fashioned · Rayquaza":{id:"delta",min:[120,40,340,40,390],options:[
  {"id":"delta-1","label":"Start here • two Colbur, no Chilan","ingredients":[["Hyper Yache Berry",1],["Hyper Payapa Berry",2],["Hyper Tanga Berry",1],["Hyper Kasib Berry",1],["Hyper Colbur Berry",2],["Hyper Roseli Berry",1]]},
  {"id":"delta-2","label":"Only one Colbur","ingredients":[["Hyper Kelpsy Berry",1],["Hyper Payapa Berry",2],["Hyper Kasib Berry",2],["Hyper Haban Berry",1],["Hyper Colbur Berry",1],["Hyper Roseli Berry",1]]},
  {"id":"delta-3","label":"No Tanga or Chilan","ingredients":[["Hyper Occa Berry",1],["Hyper Chople Berry",1],["Hyper Payapa Berry",2],["Hyper Kasib Berry",1],["Hyper Colbur Berry",2],["Hyper Roseli Berry",1]]},
  {"id":"delta-4","label":"No Payapa or Kasib","ingredients":[["Hyper Tamato Berry",1],["Hyper Chople Berry",2],["Hyper Shuca Berry",1],["Hyper Colbur Berry",4]]},
  {"id":"delta-5","label":"No Roseli","ingredients":[["Hyper Kelpsy Berry",1],["Hyper Shuca Berry",1],["Hyper Payapa Berry",1],["Hyper Tanga Berry",1],["Hyper Kasib Berry",1],["Hyper Colbur Berry",3]]},
  {"id":"delta-6","label":"Berry Book original • three ingredients","ingredients":[["Hyper Tanga Berry",2],["Hyper Colbur Berry",5],["Hyper Chilan Berry",1]]},
  {"id":"delta-7","label":"More energy • two Colbur, no Chilan","ingredients":[["Hyper Babiri Berry",2],["Hyper Haban Berry",2],["Hyper Colbur Berry",2],["Hyper Roseli Berry",1],["Hyper Payapa Berry",1]]},
 ]},
 "Bad Dreams Cruller · story":{id:"cruller",min:[310,100,310,40,40],options:[
  {"id":"cruller-1","label":"Start here • no Haban, Colbur, Babiri, Chilan or Roseli","ingredients":[["Hyper Chople Berry",2],["Hyper Shuca Berry",3],["Hyper Tanga Berry",2],["Hyper Kasib Berry",1]]},
  {"id":"cruller-2","label":"Seven slots","ingredients":[["Hyper Occa Berry",1],["Hyper Chople Berry",1],["Hyper Tanga Berry",2],["Hyper Kasib Berry",2],["Hyper Roseli Berry",1]]},
  {"id":"cruller-3","label":"No Tanga","ingredients":[["Hyper Chople Berry",2],["Hyper Coba Berry",1],["Hyper Kasib Berry",3],["Hyper Haban Berry",2]]},
  {"id":"cruller-4","label":"No Kasib","ingredients":[["Hyper Occa Berry",2],["Hyper Wacan Berry",2],["Hyper Tanga Berry",2],["Hyper Roseli Berry",2]]},
  {"id":"cruller-5","label":"Three ingredients • no Haban, Babiri or Roseli","ingredients":[["Hyper Tanga Berry",3],["Hyper Kasib Berry",4],["Hyper Chilan Berry",1]]},
  {"id":"cruller-6","label":"Berry Book original • more energy","ingredients":[["Hyper Haban Berry",4],["Hyper Babiri Berry",1],["Hyper Roseli Berry",3]]},
 ]},
 "Plasma-Glazed · Zeraora":{id:"plasma",min:[40,200,400,280,40],options:[
  {"id":"plasma-1","label":"Start here • no Chilan","ingredients":[["Hyper Coba Berry",2],["Hyper Charti Berry",1],["Hyper Kasib Berry",3],["Hyper Babiri Berry",2]]},
  {"id":"plasma-2","label":"No Babiri","ingredients":[["Hyper Kebia Berry",1],["Hyper Charti Berry",1],["Hyper Kasib Berry",4],["Hyper Chilan Berry",2]]},
  {"id":"plasma-3","label":"No Kasib","ingredients":[["Hyper Yache Berry",2],["Hyper Charti Berry",1],["Hyper Babiri Berry",2],["Hyper Roseli Berry",3]]},
  {"id":"plasma-4","label":"No Charti","ingredients":[["Hyper Persim Berry",1],["Hyper Coba Berry",2],["Hyper Kasib Berry",2],["Hyper Babiri Berry",3]]},
  {"id":"plasma-5","label":"One fewer Chilan than the original","ingredients":[["Hyper Kasib Berry",4],["Hyper Babiri Berry",1],["Hyper Chilan Berry",2],["Hyper Charti Berry",1]]},
  {"id":"plasma-6","label":"Berry Book original • three ingredients","ingredients":[["Hyper Kasib Berry",4],["Hyper Babiri Berry",1],["Hyper Chilan Berry",3]]},
  {"id":"plasma-7","label":"More energy • no Kasib","ingredients":[["Hyper Haban Berry",1],["Hyper Babiri Berry",4],["Hyper Chilan Berry",1],["Hyper Roseli Berry",2]]},
 ]},
};
const ingredientsFor=p=>p.ingredients.flatMap(([name,count])=>Array(count).fill(name));
const ingredientList=p=>`<div class="donut-ingredients">${p.ingredients.map(([name,count])=>`<span><img src="${icon(name)}" alt="">${count} × ${escape(name)}</span>`).join('')}</div>`;
const recipeOptions=Object.values(specialAlternatives).flatMap(order=>order.options.map(mix=>({mix,order})));
function renderAlternative(p,db){
 const order=specialAlternatives[p.title];if(!order)return '';
 const cards=order.options.map(v=>{
  const list=ingredientsFor(v),r=result(list,db),{totals}=r;
  if(list.length<1||list.length>8||!v.ingredients.every(([name])=>db.some(berry=>berry.name===name))||!order.min.every((min,i)=>totals[i]>=min)) return '';
  return `<section class="donut-variant" data-donut-variant="${v.id}"><h5>${escape(v.label)}</h5>${ingredientList(v)}<p><strong>${r.energy.toLocaleString()} Donut Energy</strong> · +${r.boost} approx. levels · ~${time(r.energy/drains[4])} at ordinary 5★ drain.</p><p>${list.length} berry slots. Flavors (total / minimum): ${names.map((name,i)=>`${name} ${totals[i]}/${order.min[i]}`).join(' · ')}.</p><button type="button" data-load-alternate="${v.id}" aria-label="${escape(v.label)}: load into donut planner">Load this mix ↗</button></section>`;
 }).filter(Boolean);
 if(!cards.length)return '';
 return `<details class="donut-alternative" data-alternate-order="${order.id}"><summary>Recipe options (${cards.length})</summary>${cards.join('')}</details>`;
}
const icon=name=>`items/${name.replace(/^Hyper /,'').toLowerCase().replace(/[^a-z0-9]/g,'')}.png`;
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const time=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
function result(list,db){let totals=[0,0,0,0,0],cal=0,level=0;for(const name of list){const b=db.find(x=>x.name===name);if(!b)continue;b.flavors.forEach((v,i)=>totals[i]+=v);cal+=b.calories;level+=b.level}const score=totals.reduce((a,b)=>a+b,0),stars=[...thresholds].reverse().findIndex(t=>score>=t);const n=5-stars,mult=10+n;return {totals,cal,level,score,stars:n,energy:Math.floor(cal*mult/10),boost:Math.floor(level*mult/10),dominant:names[totals.indexOf(Math.max(...totals))],list}}
function powerHint(r,special){
 if(!special)return `Leading flavor: <b>${r.dominant} (${r.totals[names.indexOf(r.dominant)]})</b>. Possible focus: ${power[r.dominant]}. Exact powers are random.`;
 const qualifies=special.min.every((min,i)=>r.totals[i]>=min);
 return `<b>Special order.</b> ${qualifies?'This mix meets all five flavor minimums.':'This mix does not meet the selected order’s flavor minimums.'} Special donuts cannot roll Catching Power or Encounter Power. Check Ansha’s preview for the actual battle powers.`;
}
const breakdown=r=>`<div class="donut-numbers"><span><b>${starMarks[r.stars]}</b><small>${r.score} flavor points</small></span><span><b>${r.energy.toLocaleString()}</b><small>Donut Energy</small></span><span><b>+${r.boost}</b><small>approx. level boost</small></span></div><div class="flavor-bars">${r.totals.map((v,i)=>`<span title="${names[i]} ${v}"><b>${names[i]}</b><i style="width:${Math.min(100,v/8)}%"></i><em>${v}</em></span>`).join('')}</div>`;
export async function initDonuts(){const host=document.querySelector('#donutLab');if(!host)return;let db;try{db=await fetch('donut-berries.json').then(r=>{if(!r.ok)throw Error();return r.json()})}catch{host.innerHTML='<p class="empty">The donut ingredient table could not load. Refresh to retry.</p>';return}
 const cards=presets.map((p,i)=>{const list=p.ingredients.flatMap(([name,count])=>Array(count).fill(name)),r=result(list,db),special=i>=presets.length-5;return `<article class="donut-card" data-recipe-stars="${r.stars}" data-recipe-special="${special}"><div class="donut-card-top"><span class="donut-art" aria-hidden="true">◉</span><div><span class="kicker">${starMarks[r.stars]} · ${r.dominant.toUpperCase()}</span><h4>${escape(p.title)}</h4></div></div><div class="donut-ingredients">${p.ingredients.map(([name,count])=>`<span><img src="${icon(name)}" alt="">${count} × ${escape(name)}</span>`).join('')}</div>${breakdown(r)}<div class="recipe-time"><b>~${time(r.energy/drains[Math.max(r.stars,1)-1])}</b><span>at ${r.stars || 1}★ drain · ${list.length} berry slots</span></div><p>${escape(p.goal)}</p><button type="button" data-load-recipe="${i}">Try in planner ↗</button>${renderAlternative(p,db)}</article>`}).join('');
 const options='<option value="">Empty slot</option>'+db.map(b=>`<option value="${escape(b.name)}">${escape(b.name)}</option>`).join('');
 host.innerHTML=`<div class="donut-heading"><div><span class="kicker">MEGA DIMENSION · ANSHA’S KITCHEN</span><h3>The Hyperspace donut book.</h3><p>Use a recipe or build your own. These are ingredient targets, not guaranteed Flavor Powers: Ansha’s roll can differ even with the same berries.</p></div><span class="donut-hero" aria-hidden="true">✦<span>◉</span>✦</span></div><div class="donut-rules"><div><b>Score → stars</b><p>1★ 120 · 2★ 240 · 3★ 350 · 4★ 700 · 5★ 960 flavor points.</p></div><div><b>Energy → time</b><p>Berry calories × star multiplier. Higher-star distortions drain more each second.</p></div><div><b>Flavor → possible power</b><p>Sweet, Spicy, Sour, Bitter or Fresh biases the random power roll.</p></div></div><div class="recipe-toolbar"><div><span class="kicker">CALCULATED RECIPE TARGETS</span><h4>${presets.length} recipes for every survey rank</h4><p>Filter by donut strength. Each timer estimates the matching distortion rank before travel and actions; the rolled powers still vary.</p></div><div class="recipe-filters" aria-label="Filter donut recipes">${['All','1★','2★','3★','4★','5★','Special'].map((v,i)=>`<button type="button" data-recipe-filter="${v}" aria-pressed="${i===0}" class="${i===0?'active':''}">${v}</button>`).join('')}</div></div><div class="donut-recipe-grid">${cards}</div><p class="donut-calc-note">Tap Special, then open “Recipe options” on a special order to compare the mixes. The times are based on ordinary 5★ drain, not a promise of boss battle time. Check whether you have enough berry slots. The totals are calculated from berry flavor values, not tested in the game. Select the unlocked special order with Ansha and check her in-game preview before spending berries.</p><div class="donut-planner"><div><span class="kicker">YOUR OWN COMBINATION</span><h3>Try eight berry slots.</h3><p>Start with three slots in the story; better butter unlocks more, up to eight. Leave unneeded slots empty.</p><div id="donutSlots" class="donut-slots">${Array.from({length:8},(_,i)=>`<label>${i+1}<select aria-label="Berry slot ${i+1}">${options}</select></label>`).join('')}</div><button type="button" id="donutClear" class="clear-button">Clear recipe</button></div><div id="donutResult" class="donut-result" aria-live="polite"></div></div><div class="donut-power-guide"><h3>Choose the flavor for your goal.</h3><div class="power-grid">${names.map(n=>`<div><span>${n}</span><p>${power[n]}</p></div>`).join('')}</div><p><b>Timer advice:</b> Mega Power Conservation extends Mega Evolution; it does not slow Hoopa’s Donut Energy. For a longer visit, raise calories, match or exceed the distortion’s star rating, and use the time estimate below to plan the route.</p></div><div class="donut-shop-guide"><h3>Where to get the ingredients</h3><div class="shop-cards"><div><b>Nouveau Café, Truck No. 3</b><p>After starting Mega Dimension, its clerk sells regular Berries. The January 2026 update also lets you buy multiple Berries at once from food stalls.</p></div><div><b>District berry stalls</b><p>Magenta Sector 6 has training and resistance Berries; Wild Zone 8 and Jaune Plaza are useful for training Berries. Common cure Berries appear at stalls around the city.</p></div><div><b>Hyper Berry farming</b><p>Break floating Poké Balls in Hyperspace. Complete all survey tasks to reveal the gold Bonus Ball. A Sour Item Power: Berries or Big Haul roll can improve a farming trip.</p></div></div><p>Hyper Berries come from Hyperspace rewards, not the normal city berry shop. Check the game’s shop inventory and Ansha’s preview before spending rare ingredients.</p></div>`;
 const selects=[...host.querySelectorAll('#donutSlots select')];const output=host.querySelector('#donutResult');let activeSpecial=null;function update(){const r=result(selects.map(s=>s.value).filter(Boolean),db);if(!r.list.length){output.innerHTML='<div class="donut-blank">Choose berries or tap a recipe to see its score, energy and estimated time.</div>';return}output.innerHTML=`<span class="kicker">YOUR DONUT / ${r.list.length} BERRIES</span>${breakdown(r)}<p>${powerHint(r,activeSpecial)}</p><div class="duration-grid">${drains.map((v,i)=>`<span><b>${i+1}★</b><strong>~${time(r.energy/v)}</strong><small>at ${v} Cal/s</small></span>`).join('')}</div><small>Estimated maximum before actions and travel. Use a donut at least as strong as the distortion; lower star ratings may shorten the visit and reduce catch odds.</small>`}selects.forEach(s=>s.addEventListener('change',update));host.querySelector('#donutClear').addEventListener('click',()=>{activeSpecial=null;selects.forEach(s=>s.value='');update()});host.querySelectorAll('[data-recipe-filter]').forEach(b=>b.addEventListener('click',()=>{const filter=b.dataset.recipeFilter;host.querySelectorAll('[data-recipe-filter]').forEach(t=>{t.classList.toggle('active',t===b);t.setAttribute('aria-pressed',String(t===b))});host.querySelectorAll('.donut-card').forEach(card=>card.hidden=filter!=='All'&&(filter==='Special'?card.dataset.recipeSpecial!=='true':card.dataset.recipeSpecial==='true'||card.dataset.recipeStars!==filter[0]))}));host.querySelectorAll('[data-load-recipe]').forEach(b=>b.addEventListener('click',()=>{const p=presets[Number(b.dataset.loadRecipe)];loadRecipe(p)}));
 function loadRecipe(p,order=specialAlternatives[p?.title]){
  if(!p)return;
  activeSpecial=order||null;
  const l=ingredientsFor(p);selects.forEach((s,i)=>s.value=l[i]||'');
  update();host.querySelector('.donut-planner').scrollIntoView({behavior:'smooth',block:'center'});
 }
 host.querySelectorAll('[data-load-alternate]').forEach(b=>b.addEventListener('click',()=>{const selected=recipeOptions.find(({mix})=>mix.id===b.dataset.loadAlternate);if(selected)loadRecipe(selected.mix,selected.order)}));
 update();
 if(location.hash==='#berries'){
  const requested=new URLSearchParams(location.search).get('donut');
  const order=requested && host.querySelectorAll('[data-alternate-order]');
  const target=order && Array.from(order).find(detail=>detail.dataset.alternateOrder===requested);
  if(requested==='farming'){
   host.querySelector('[data-recipe-filter="4★"]').click();
   requestAnimationFrame(()=>host.querySelector('.recipe-toolbar').scrollIntoView({block:'start'}));
  }else if(target){
   host.querySelector('[data-recipe-filter="Special"]').click();
   target.open=true;
   requestAnimationFrame(()=>target.scrollIntoView({block:'start'}));
  }
 }
}
