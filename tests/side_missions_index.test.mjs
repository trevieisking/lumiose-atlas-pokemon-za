import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {runInNewContext} from "node:vm";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const html=read("side-missions.html"),css=read("side-missions-index.css");
const js=read("side-missions-index.js"),source=read("src/sections/sidequests.html");
const template=read("src/template.html"),mainJS=read("app.js");
const original=[...source.matchAll(/<article class="side-quest" id="quest-(\d+)">([\s\S]*?)<\/article>/g)];
const recovered=[...html.matchAll(/<article class="side-quest restored-side-quest" id="quest-(\d+)" data-quest-key="([^"]+)" data-quest-category="([^"]+)">([\s\S]*?)<\/article>/g)];
assert.equal(original.length,203,"The archived guide must retain 200 numbered and 3 EX requests");
assert.equal(recovered.length,203,"Every original quest must be restored exactly once");
// AT-281: verified side-mission route addenda supplement, never overwrite, archived 203 quest records.
const forQuest=n=>recovered.find(m=>Number(m[1])===n)?.[4]||"";
// Mission 008: confirmed giver, usable access directions and complete reward; keep the original key.
const fennekin=forQuest(8);
assert.ok(fennekin.includes('Branche'));
assert.ok(!fennekin.includes('Jardin'));
assert.ok(fennekin.includes('Water-type attack'));
assert.ok(fennekin.includes('tunnel to the southeast'));
assert.ok(fennekin.includes('ladder at the north end'));
assert.ok(fennekin.includes('Revitalizing Twig'));
assert.ok(fennekin.includes('₽1,200, Exp. Candy XS ×3, Exp. Candy S ×1 and Fennekin (Lv. 14)'));
assert.ok(fennekin.includes('data-side-check="8"'));
assert.ok(!fennekin.includes('href="https://'));
const generatedFennekin=read('index.html').match(/<article class="side-quest" id="quest-8">([\s\S]*?)<\/article>/)?.[1];
assert.equal(generatedFennekin,original.find(m=>Number(m[1])===8)?.[2],
  'Generated home guidance must match the corrected authored article');
// Written-source correction: Montée is in Jaune Sector 1; preserve quest/progress key 11.
const source11=original.find(m=>Number(m[1])===11)?.[2]||"";
const home11=read("index.html").match(/<article class="side-quest" id="quest-11">([\s\S]*?)<\/article>/)?.[1]||"";
for(const card of [source11,home11,forQuest(11)]){
 assert.match(card,/<b>Start:<\/b> Jaune Sector 1/);
 assert.match(card,/Challenge Montée in Jaune Sector 1\./);
 assert.match(card,/two level 8 Kakuna, level 9 Kakuna and level 11 Beedrill/);
 assert.doesNotMatch(card,/evolves during the battle/);
 assert.doesNotMatch(card,/Rouge Sector 1/);
 assert.match(card,/data-side-check="11"/);
}
const h03=forQuest(40),h04=forQuest(45);
assert.match(h03,/data-verified-holovator="H-03"/);
assert.match(h03,/Vert Pokémon Center/);
assert.match(h03,/speak to Élec|Speak to Élec/);
assert.match(h03,/₽1,700, 3 Ultra Balls, 10 Mega Shards/);
assert.match(h03,/href="atlas-explorer\.html\?sector=vert-sector-7"/);
assert.match(h03,/not a verified physical entrance or rooftop pin/);
assert.match(h04,/data-verified-holovator="H-04"/);
assert.match(h04,/Bleu Pokémon Center/);
assert.match(h04,/Durstin/);
assert.match(h04,/₽800, 1 Serious Mint, 10 Chilan Berries/);
assert.match(h04,/href="atlas-explorer\.html\?place=bleu7-south"/);
assert.match(h04,/precise door and rooftop coordinates remain unverified/);
const h05=forQuest(56),h06=forQuest(61);
assert.match(h05,/data-verified-holovator="H-05"/);
assert.match(h05,/physical Fighting-type move/);
assert.match(h05,/Rock Smash/);
assert.match(h05,/₽900, 1 Muscle Band/);
assert.match(h05,/href="atlas-explorer\.html\?sector=jaune-sector-6"/);
assert.match(h05,/not an exact lift pin/);
assert.match(h06,/data-verified-holovator="H-06"/);
assert.match(h06,/Rust Syndicate grunt blocking access/);
assert.match(h06,/level 45 Trubbish, level 45 Roselia and level 46 Mawile/);
assert.match(h06,/₽2,000, 1 Poison Barb, 20 Mega Shards/);
assert.match(h06,/href="atlas-explorer\.html\?place=bleu3-fav"/);
assert.match(h06,/not a precisely verified doorway or rooftop XY/);
assert.match(source,/id="quest-56"[\s\S]*?<b>Reward:<\/b> ₽900, Muscle Band ×1/);
assert.match(source,/id="quest-61"[\s\S]*?<b>Reward:<\/b> ₽2,000, Poison Barb ×1, Mega Shard ×20/);
assert.doesNotMatch(source,/id="quest-61"[\s\S]*?At the broken Holovator in Bleu Sector 3/);
// AT-283: mission-specific Alpha capture opportunity and uncatchable scripted encounter.
const h07=forQuest(71),h08=forQuest(80);
assert.ok(h07.includes('data-verified-holovator="H-07"'));
assert.ok(h07.includes("The Lv. 50 Alpha Watchog"));
assert.ok(h07.includes("<strong>caught or defeated</strong>"));
assert.ok(h07.includes("₽1,200, 1 Assault Vest and 3 Full Heals"));
assert.ok(h07.includes('href="atlas-explorer.html?place=lysandre-autumnal"'));
assert.ok(h07.includes("not yet proven to be Chuckie's exact mission entrance"));
assert.ok(h08.includes('data-verified-holovator="H-08"'));
assert.ok(h08.includes("Lv. 52 Manectric and Lv. 52 Ampharos"));
assert.ok(h08.includes("cannot be caught in this scripted mission"));
assert.ok(h08.includes("₽3,500, 4 Quick Balls and 1 Lumiose Galette"));
assert.ok(h08.includes('href="atlas-explorer.html"'));
assert.ok(h08.includes("not yet verified"));
assert.ok(source.includes("Catch it if you want to keep this Alpha, or defeat it; either outcome clears the lift."));
assert.ok(source.includes("<b>Reward:</b> ₽1,200, Assault Vest ×1, Full Heal ×3"));
assert.ok(source.includes("<b>Reward:</b> ₽3,500, Quick Ball ×4, Lumiose Galette ×1"));
assert.ok(html.includes('href="alphas.html#alpha-watchog-mission-71"'));
// AT-284: mission 092 is four uncatchable scripted Beldum; do not pick an unverified level.
const h09=forQuest(92);
assert.ok(h09.includes('data-verified-holovator="H-09"'));
assert.ok(h09.includes("Café Soleil"));
assert.ok(h09.includes("Aimant"));
assert.ok(h09.includes("cannot be caught during this mission"));
assert.ok(h09.includes("Published guides disagree about the Beldum levels"));
assert.ok(h09.includes("₽3,000, 1 Rocky Helmet and 1 Full Restore"));
assert.ok(h09.includes('href="atlas-explorer.html?place=bleu8-soleil"'));
assert.ok(h09.includes("not a uniquely verified mission-device entrance or exact rooftop XY"));
const source92=source.slice(source.indexOf('id="quest-92"'),source.indexOf('id="quest-93"'));
assert.ok(source92.includes("<b>Reward:</b> ₽3,000, Rocky Helmet ×1, Full Restore ×1"));
assert.ok(source92.includes("cannot be caught in this scripted battle"));
assert.ok(!source92.includes("level 36") && !source92.includes("level 49") && !source92.includes("Lv. 36") && !source92.includes("Lv. 49"),"Do not assign contested Beldum level");
assert.equal((html.match(/data-verified-holovator=/g)||[]).length,7);

const categoryCounts={base:0,dlc:0,ex:0};
const names=[];
for(let i=0;i<203;i++){
 const n=i+1,raw=original[i][2],restored=recovered[i][4];
 const key=n<=200?String(n):"EX"+(n-200);
 const category=n<=119?"base":n<=200?"dlc":"ex";
 assert.equal(Number(original[i][1]),n,"Original request out of sequence");
 assert.equal(Number(recovered[i][1]),n,"Restored quest ID out of sequence");
 assert.equal(recovered[i][2],key,"Restored persisted completion key mismatch");
 assert.equal(recovered[i][3],category,"Wrong request filter category");
 categoryCounts[category]++;
 const title=raw.match(/<strong>([\s\S]*?)<\/strong><details class="side-route">/)?.[1];
 const number=raw.match(/<span class="side-quest-number">([\s\S]*?)<\/span>/)?.[1];
 assert.ok(title&&number,"Missing request heading "+key);
 assert.ok(restored.includes("<strong>"+title+"</strong>"),"Wrong quest title "+key);
 assert.ok(restored.includes('<span class="side-quest-number">'+number+"</span>"),"Wrong original display number "+key);
 names.push([key,title,raw]);
 const lines=[...raw.matchAll(/<p><b>(Unlock|Start|Reward|Exact solution):<\/b>([\s\S]*?)<\/p>/g)];
 assert.deepEqual(lines.map(x=>x[1]),["Unlock","Start","Reward","Exact solution"],"Original side request fields missing "+key);
 for(const line of lines)assert.ok(restored.includes(line[0]),"Changed original metadata "+key+"/"+line[1]);
 const originalSteps=raw.match(/<ol class="answer-steps">([\s\S]*?)<\/ol>/)?.[1];
 assert.ok(originalSteps,"Source answer notes missing for "+key);
 const updated={"194":["Main Mission 42","Yvonne","Lv. 80 Volcanion","legend-volcanion"],"196":["15th Infinite Z-A Royale Reward Match","southwest of Wild Zone 16","Lv. 80 Hoopa Confined","legend-hoopa"],"EX3":["Tarragon","400 Sour","Lv. 85 Zeraora","legend-zeraora"]}[key];
 if(updated)for(const signal of updated)assert.ok(restored.includes(signal),key+" updated route missing "+signal);
 else assert.ok(restored.includes('<ol class="answer-steps">'+originalSteps+"</ol>"),"Original field instructions changed "+key);
 assert.ok(restored.includes('href="index.html#sidequests:quest-'+n+'"'),"Broken original guide deep-link for "+key);
 assert.ok(restored.includes('data-side-check="'+key+'" type="checkbox" disabled'),"Read-only checkbox not enforced "+key);
 assert.ok(restored.includes('data-quest-status'),"Read-only completion text missing "+key);
 assert.ok(html.includes('id="quest-'+n+'"'));
 if(n>200)assert.ok(restored.includes('id="quest-'+key+'"'),"Original EX link target missing "+key);
}
assert.deepEqual(categoryCounts,{base:119,dlc:81,ex:3});
assert.equal((html.match(/class="side-quest restored-side-quest"/g)||[]).length,203);
assert.equal((html.match(/data-quest-status>/g)||[]).length,203);
assert.equal((html.match(/type="checkbox" disabled/g)||[]).length,203);
assert.match(html,/id="sideMissionSearch"/);
assert.match(html,/This working replacement index comes from the preserved/);
assert.match(html,/not<\/em> a recreation of the missing original article layout/);
assert.match(html,/<strong>read-only<\/strong>/);
assert.match(html,/href="index\.html#walkthrough"/);
assert.match(html,/id="atlasArticleFeedback"/);
const nav=html.match(/<nav class="atlas-article-nav"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
const mainNav=template.match(/<nav id="sideNav">([\s\S]*?)<\/nav>/)?.[1];
assert.ok(nav&&mainNav);
assert.equal((nav.match(/<a /g)||[]).length,25);
assert.equal(nav.replace(' aria-current="page"',"").trim(),mainNav.trim(),"Global overview navigation must remain identical");
assert.match(nav,/href="index\.html#sidequests" aria-current="page"/);
assert.match(css,/@media\(max-width:530px\)/);
assert.match(css,/min-height:44px/);
assert.doesNotMatch(html,/REBUILD STATUS|unrecovered-route|<script[^>]*app\.js|data-go=|src="http/);
assert.doesNotMatch(js,/\bfetch\s*\(|XMLHttpRequest|localStorage\.(?:setItem|removeItem|clear)|sessionStorage|indexedDB/);
assert.match(js,/localStorage\.getItem\(KEY\)/);
assert.match(js,/lumiose-atlas-reconstruction-v1/);
assert.match(mainJS,/sideCheck:\s*'data-side-check'/);
assert.doesNotMatch(html+css+js,/sb_secret_|service_role_key|github_pat_|sk-proj-|eyJhbGciOi/i);
for(const image of html.matchAll(/<img[^>]*src="([^"]+)"/g))
 assert.ok(existsSync(new URL("../"+image[1],import.meta.url)),"Missing image asset "+image[1]);
for(const link of html.matchAll(/href="([^"]+)"/g)){
 const url=link[1];if(url.startsWith("#")||url.startsWith("http"))continue;
 const path=url.split("#")[0].split("?")[0];if(!path)continue;
 assert.ok(existsSync(new URL("../"+path,import.meta.url)),"Broken local page link "+url);
}
// Exercise client behaviour in an offline DOM/localStorage mock; never write player progress.
function node(extra={}){
 const events={},attrs={},classes=new Set();
 const ret={dataset:{},value:"",checked:false,disabled:false,hidden:false,open:false,
  events,attrs,textContent:"",nodes:{},...extra,
  addEventListener(name,cb){events[name]=cb;},
  setAttribute(name,val){attrs[name]=val;},
  classList:{toggle(name,yes){if(yes)classes.add(name);else classes.delete(name)},contains(name){return classes.has(name)}},
  querySelector(q){return this.nodes?.[q]||null;},
  closest(){return this.parentCard||null;},
  scrollIntoView(){this.scrolled=true;}
 };return ret;
}
const items=names.map(([key,title,raw],i)=>{
 const id=i+1;
 const checkbox=node(),state=node(),detail=node();
 return node({dataset:{questKey:key,questCategory:id<=119?"base":id<=200?"dlc":"ex"},
  textContent:title+" "+raw.replace(/<[^>]+>/g," "),nodes:{"input[data-side-check]":checkbox,"[data-quest-status]":state,"details.side-route":detail}
 });
});
const search=node(),count=node(),empty=node(),progress=node();
const buttons=["all","base","dlc","ex"].map(sideFilter=>node({dataset:{sideFilter}}));
const byId={sideMissionSearch:search,sideIndexVisible:count,sideIndexEmpty:empty,sideIndexProgress:progress};
for(let i=0;i<203;i++)byId["quest-"+(i+1)]=Object.assign(node({parentCard:items[i]}),{});
for(let i=1;i<=3;i++)byId["quest-EX"+i]=node({parentCard:items[199+i]});
const document={
 querySelectorAll(q){if(q===".restored-side-quest[data-quest-key]")return items;if(q==="[data-side-filter]")return buttons;return [];},
 getElementById(id){return byId[id]||null;}
};
let stored=JSON.stringify({check:{"1":true},sideCheck:{"1":true,"120":true,"EX3":true},futureFlag:"preserve"});
let reads=0,writes=0,hash="";
const localStorage={getItem(key){assert.equal(key,"lumiose-atlas-reconstruction-v1");reads++;return stored;},setItem(){writes++;throw Error("Read-only violation");}};
const listeners={},window={addEventListener(name,fn){listeners[name]=fn;}};
runInNewContext(js,{document,window,localStorage,location:{get hash(){return hash;}},requestAnimationFrame:fn=>fn(),Array,Number,JSON,String});
assert.equal(progress.textContent,"3 of 203 marked complete in the original main guide. Read-only on this page.");
assert.equal(count.textContent,"Showing 203 of 203 requests");
assert.equal(items[0].nodes["input[data-side-check]"].checked,true);
assert.equal(items[119].nodes["input[data-side-check]"].checked,true);
assert.equal(items[202].nodes["input[data-side-check]"].checked,true);
assert.equal(items[2].nodes["input[data-side-check]"].checked,false);
for(const item of items)assert.equal(item.nodes["input[data-side-check]"].disabled,true);
buttons[1].events.click();assert.equal(count.textContent,"Showing 119 of 203 requests");
buttons[2].events.click();assert.equal(count.textContent,"Showing 81 of 203 requests");
buttons[3].events.click();assert.equal(count.textContent,"Showing 3 of 203 requests");
buttons[0].events.click();
search.value="Gp58JatW";search.events.input();
assert.equal(count.textContent,"Showing 1 of 203 requests");
search.value="";
hash="#quest-EX3";listeners.hashchange();
assert.equal(items[202].nodes["details.side-route"].open,true);
assert.equal(items[202].scrolled,true);
assert.equal(search.value,"");
assert.equal(count.textContent,"Showing 203 of 203 requests");
hash="#quest-201";listeners.hashchange();
assert.equal(items[200].nodes["details.side-route"].open,true);
stored="{bad json";listeners.focus();
assert.match(progress.textContent,/Could not read/);
assert.equal(writes,0,"No original quest progress or unrelated data may be modified");
assert.equal(reads,2,"Only initial and focus read: filters and deep links must not access storage");
console.log("PASS: 203 source-exact quest fields, 119/81/3 filters, EX aliases, 25-link menu, no writes, mobile and old feedback compatibility.");

const jumboSource = original.find(x=>x[1]==="98")?.[2];
const jumboHome = read("index.html").match(/<article class="side-quest" id="quest-98">([\s\S]*?)<\/article>/)?.[1];
assert.equal(jumboSource,jumboHome);
for (const body of [jumboSource,forQuest(98)]) {
  assert.match(body,/Wild Zone 15 at night/);
  assert.match(body,/non-Alpha/);
  assert.match(body,/Summary says <strong>Jumbo Variety/);
  assert.match(body,/XL is a separate size rating/);
  assert.match(body,/She keeps it/);
  assert.match(body,/₽6,000, 5 Seeds of Mastery and 2 Rare Candies/);
  assert.match(body,/alphas\.html#alpha-pumpkaboo-varieties/);
  assert.doesNotMatch(body,/An Alpha does not count as Jumbo/);
}

const weedleSource = original.find(x=>x[1]==="43")?.[2];
const weedleHome = read("index.html").match(/<article class="side-quest" id="quest-43">([\s\S]*?)<\/article>/)?.[1];
assert.equal(weedleSource,weedleHome);
for (const body of [weedleSource,forQuest(43)]) {
  assert.match(body,/Magenta Sector 3 during the day/);
  assert.match(body,/you can keep the Alpha Weedle/);
  assert.match(body,/Either choice completes the mission and gives the same rewards/);
  assert.match(body,/₽1,500/);
  assert.match(body,/alphas\.html#alpha-weedle-mission-43/);
  assert.doesNotMatch(body,/give him the Weedle when he asks/);
}

// AT-346: encounter location and acquisition vs battle-only distinction.
for(const n of [1,180]) {
  const s=original.find(x=>Number(x[1])===n)?.[2];
  const home=read("index.html").match(new RegExp('<article class="side-quest" id="quest-'+n+'">([\\s\\S]*?)<\\/article>'))?.[1];
  assert.equal(s,home);
  for(const body of [s,forQuest(n)]) {
    if(n===1) {assert.match(body,/east of Wild Zone 4 in Rouge Sector 8/);assert.match(body,/Lv\. 10 Alpha Bunnelby/);assert.match(body,/or defeat it to complete the mission/);assert.match(body,/₽400, Fresh Water ×2/);assert.match(body,/alphas\.html#alpha-bunnelby-mission-1/);}
    else {assert.match(body,/Southwest entrance of Wild Zone 6/);assert.match(body,/Lv\. 99 Alpha Annihilape/);assert.match(body,/Rosebud cannot be caught/);assert.match(body,/₽3,700, Love Ball ×10/);assert.match(body,/alphas\.html#alpha-rosebud-mission-180/);}
  }
}

// AT-347: keep the two usable Furfrou League routes and their saved keys in sync.
for (const [id, reward] of [[47,'₽800, Revive ×1, Exp. Candy S ×3'],[62,'₽1,600, Revive ×3, Exp. Candy M ×3'],[87,'₽2,400, Max Revive ×1, Exp. Candy L ×2'],[103,'₽30,000 and Gold Bottle Cap ×1']]) {
 for (const card of [forQuest(id), original.find(m=>Number(m[1])===id)?.[2]]) {
  assert.ok(card.includes(reward));
  assert.ok(card.includes(`data-side-check="${id}"`));
  if (id===103) {
   assert.match(card,/Complete Side Mission 87 and return to Hotel Z after Lysandre Labs in Main Mission 35/);
   assert.match(card,/five Lv\. 59 Furfrou and a shiny Lv\. 60 Furfrou/);
   assert.match(card,/alphas\.html#alpha-furfrou-route/);
   assert.doesNotMatch(card,/62After|After request 62/);
  }
 }
}
const beautyFurfrou = read('hair-beauty-guide.html').match(/<section id="furfrou">([\s\S]*?)<\/section>/)[1];
assert.match(beautyFurfrou,/Wild Zone 19/);
assert.match(beautyFurfrou,/after the early-morning window/);
assert.doesNotMatch(beautyFurfrou,/Wild Zone 17|completing Main Mission 15/);
assert.match(read('alphas.html'),/id="alpha-furfrou-route"[^>]*>[\s\S]*?4★ Normal portals/);

for (const card of [forQuest(173), original.find(m=>Number(m[1])===173)?.[2]]) {
 assert.match(card,/data-side-check="173"/);
 assert.match(card,/Defeat Canari and Ivor in Hyperspace Mission 9/);
 assert.match(card,/First clear: ₽3,400, TM130 Charge Beam and the Defenseless Dodger title/);
 assert.match(card,/first-clear payout is not a confirmed repeat reward/);
}
for (const card of [forQuest(144), original.find(m=>Number(m[1])===144)?.[2]]) {
 assert.match(card,/data-side-check="144"/);
 assert.match(card,/₽2,300 and Fast Ball ×5/);
 assert.match(card,/right-hand bench.*?higher balcony.*?Take Photo.*?other prompt spot/);
 assert.doesNotMatch(card,/adjust the photo angle/);
}

for (const card of [forQuest(25), original.find(m=>Number(m[1])===25)?.[2]]) {
 assert.match(card,/data-side-check="25"/);
 assert.match(card,/₽1,200, Rare Candy ×2 and Dusk Ball ×5/);
 assert.match(card,/Walk slowly.*?marked bins.*?game-content\.html#service-friendship-checker/);
}

for (const [id, cash, item] of [[29,'₽300','Iron ×2'],[60,'₽1,000','Zinc ×3'],[73,'₽1,500','10 each'],[94,'₽2,000','Carbos ×5']]) {
 for (const card of [forQuest(id), original.find(m=>Number(m[1])===id)?.[2]]) {
  assert.ok(card.includes(cash)&&card.includes(item),String(id));
  assert.match(card,/Compare the paid repeat course/);
 }
}
for (const card of [forQuest(176), original.find(m=>Number(m[1])===176)?.[2]]) {
 assert.match(card,/data-side-check="176"/);
 assert.match(card,/₽100, Lumiose Galette ×3, Moomoo Milk ×3 and the Discerning Trainer title/);
 assert.match(card,/₽999,900.*?side-missions\.html#quest-200/);
}

// AT-350: preserve the exact side-card roster and don't promote unverified records to complete.
const battleEvidence=JSON.parse(read("docs/qa/AT350_SIDE_MISSION_EVIDENCE_INDEX.json"));
assert.equal(battleEvidence.side_entries.length,203);
assert.equal(new Set(battleEvidence.side_entries.map(e=>e.card_id)).size,203);
assert.ok(battleEvidence.side_entries.every(e=>e.title_comparison==="confirmed"&&e.objective_reward_and_phase_check));
assert.equal(battleEvidence.added_structured_rosters,137);
const sideBattle=(s)=>[...s.matchAll(/<div class="mission-battle-plan" data-side-battle="(\d+)">([\s\S]*?)<\/div>/g)].map(m=>[m[1],m[2]]);
const allBattle=sideBattle(read("src/sections/sidequests.html"));
assert.equal(allBattle.length,108);
assert.deepEqual(sideBattle(html),allBattle);
assert.deepEqual(sideBattle(read("index.html")),allBattle);
assert.equal(battleEvidence.side_titles_cross_checked_independently,203);
assert.equal(battleEvidence.with_two_source_item_counts,177);
assert.deepEqual(battleEvidence.cash_conflict_review_cards,[8]);
assert.equal((html.match(/data-side-verified-reward="/g)||[]).length,battleEvidence.player_facing_item_quantity_addenda);
assert.doesNotMatch(html,/Moves:[^<]*,\s*,|Moves:\s*\./);
assert.match(html,/Champion Soignée at Café Woof.*five at level 59 and one shiny Furfrou at level 60/s);

// AT-350 early pass: preserve usable moves and rewards on every existing side-mission surface.
const earlySide = {
  1: [/TM004 Rock Smash/, /level 12 Heracross/, /throw promptly once it falls/],
  2: [/ordinary level 6–8 Pikachu in Wild Zone 3/, /₽800, Poké Ball ×5, Potion ×3/],
  3: [/northeast corner of Dormez Bien Cemetery/, /Fairy Wind once it is level 6/, /Great Ball ready/, /₽4,000, Revive ×2/],
  4: [/₽480 separately/, /₽1,200, Exp\. Candy S ×3/, /Thunder Shock/, /Rock Throw/, /Ground attacks cannot hit Emolga/],
  5: [/first trip through the cemetery/, /You keep the Pokémon/, /₽500, Pecha Berry ×3/],
  6: [/₽1,088 separately/, /₽1,000, Nugget ×1/, /starting Absorb/, /Leafage from level 6/, /Peck against Skiddo/],
};
for (const [n, signals] of Object.entries(earlySide)) {
  const authored = original.find(m=>m[1]===n)[2];
  const built = read('index.html').match(new RegExp('<article class="side-quest" id="quest-'+n+'">([\\s\\S]*?)</article>'))?.[1];
  assert.equal(authored,built,'Early side mission must match the built home card '+n);
  for (const card of [authored,forQuest(Number(n))]) {
    for (const signal of signals) assert.match(card,signal);
  }
}

// Reviewed cash must be on both views, and unverified payouts do not get promoted.
const payoutBatch = battleEvidence.base_mission_cash_crosscheck;
assert.equal(payoutBatch.visibly_added_on.length,91);
assert.equal(new Set(payoutBatch.visibly_added_on).size,91);
for (const n of payoutBatch.visibly_added_on) {
  const e=battleEvidence.side_entries[n-1];
  assert.equal(e.mission_cash_receipt.amount,e.independent_index_cash);
  assert.ok(e.mission_cash_receipt.direct_play.includes('/side-mission-'));
  const tag='<b>Reward:</b> ₽'+e.mission_cash_receipt.amount.toLocaleString('en-US')+', ';
  assert.ok(forQuest(n).includes(tag),'Wrong visible mission reward '+n);
  assert.ok(original[n-1][2].includes(tag),'Wrong authored mission reward '+n);
}
for (const card of [forQuest(9),original[8][2]]) {
  assert.match(card,/Roto-Glide from Main Mission 16/);
  assert.match(card,/30-second.*40 seconds.*50 seconds/s);
  assert.match(card,/₽1,800, Exp\. Candy XS ×3/);
}
assert.match(forQuest(7),/Wing Attack if you have evolved it into Fletchinder/);
assert.match(forQuest(11),/₽440 separately.*?Ember from a Wild Zone 6 Houndour/s);
assert.match(forQuest(15),/₽960 separately.*?Rock Smash.*?Zen Headbutt/s);
assert.match(forQuest(90),/<b>Reward:<\/b> ₽400, Dawn Stone ×1/);

const localizedCash = battleEvidence.dlc_localized_cash_crosscheck;
assert.equal(localizedCash.visibly_added_on.length,69);
assert.equal(new Set(localizedCash.visibly_added_on).size,69);
for (const n of localizedCash.visibly_added_on) {
  const e=battleEvidence.side_entries[n-1];
  assert.equal(e.localized_cash_receipt.amount,e.independent_index_cash);
  const tag='<b>Reward:</b> ₽'+e.localized_cash_receipt.amount.toLocaleString('en-US');
  const matchReward=card=>card.includes(tag+', ') || card.includes(tag+'</p>');
  assert.ok(matchReward(forQuest(n)),'Wrong DLC completion payout '+n);
  assert.ok(matchReward(original[n-1][2]),'Wrong authored DLC payout '+n);
}
assert.match(forQuest(197),/<b>Reward:<\/b> ₽30,000 and Lucarionite Z/);
assert.match(forQuest(17),/two ladders.*guaranteed level 11 Shiny Mareep.*Catching it is optional/);
assert.match(forQuest(19),/₽1,088.*₽768.*Mud Shot.*Houndour/s);
assert.match(forQuest(20),/₽1,056 separately.*Rock Throw.*Fletchinder with Wing Attack/s);
assert.match(forQuest(21),/stair rail.*Poké Ball display table.*red-headdress mannequin.*Dia[l]ga and Palkia.*Riolu statue.*Marine Pattern/s);
assert.match(forQuest(23),/Catch or defeat the level 28 Diggersby.*Water Gun/s);
assert.match(forQuest(26),/level 30 Litleo, Houndoom and Numel.*Water Gun.*Numel for four-times damage/s);
assert.match(forQuest(28),/₽1,440 separately.*Rock Smash.*Super Fang/s);
assert.match(forQuest(29),/first course is free.*₽1,440.*Occa Berries.*Rindo Berries.*Passho Berries/s);
assert.match(forQuest(30),/level 33.*Cameruptite from Main Mission 12.*Sharpedo’s Aqua Jet/s);
assert.match(forQuest(31),/180 Mega Shards.*Dazzling Gleam/s);
assert.match(forQuest(32),/during the day.*level 37.*₽50,000.*Mega Evolve Medicham/s);
assert.match(forQuest(33),/north edge.*shallow water.*Rock Smash.*Alpha Magikarp/s);
assert.match(forQuest(34),/Night Slash.*Reflect.*Rock Throw.*Light Screen/s);
assert.match(forQuest(35),/indoor stairs to the roof/);
assert.match(forQuest(36),/Poison Jab at level 36.*Heracross/s);
assert.match(forQuest(90),/check during Main Mission 30.*start Main Mission 31.*hit the ice chunk/i);

assert.match(forQuest(37),/five Binacle.*cannot be caught.*Grass move/s);
assert.match(forQuest(38),/Each battle pays ₽1,728 separately.*Wing Attack.*Mud Shot/s);
assert.match(forQuest(39),/Wild Zone 10.*Spicy.*level 30 Galarian Slowpoke/s);
assert.match(forQuest(40),/Aim at the lift itself.*Thunder Shock/s);
assert.match(forQuest(41),/₽1,776 separately.*Bubble Beam.*level 14.*four-times damage.*Mud Shot/s);
assert.match(forQuest(42),/₽1,728 separately.*Poison Jab at level 36.*Draining Kiss/s);
assert.match(forQuest(43),/Rindo Berry ×5.*Net Ball.*four arrows/s);
assert.match(forQuest(44),/Wild Zone 7.*You keep Vanillite/);
assert.match(forQuest(45),/go southeast.*Fresh Water.*Moomoo Milk/s);

assert.match(forQuest(46),/₽2,064 separately.*Ice Beam.*Fly/s);
assert.match(forQuest(47),/Drilbur.*Slash at level 24.*Substitute doll.*₽500/s);
assert.match(forQuest(48),/100 base power.*Future Sight.*level 45/s);
assert.match(forQuest(49),/₽2,112 separately.*Air Slash.*Leech Seed/s);
assert.match(forQuest(50),/Goomy by the bench.*₽1,920 separately.*Drill Run.*Flamethrower/s);
assert.match(forQuest(51),/Main Missions 27–29.*none are catch targets/s);
assert.match(forQuest(52),/Exp\. Candy M ×2.*Heat Wave or Flamethrower.*level 35/s);
assert.match(forQuest(53),/Drill Run.*Levitate ability is not active/);
assert.match(forQuest(54),/Foco’s level 44.*Scyther.*₽2,112 separately/s);
assert.doesNotMatch(forQuest(54),/Roco/);
assert.match(forQuest(55),/Wild Zone 10.*Carvanha in your party.*perform alone/);
assert.match(forQuest(56),/TM004 Rock Smash.*Aura Sphere.*does not count/s);
assert.match(forQuest(57),/₽2,208 separately.*Bubble Beam.*Earthquake/s);
assert.match(forQuest(58),/Air Slash against all three.*activate Detect/);
assert.match(forQuest(59),/Café Gallant.*Hawlucha to rematch it at level 45/s);
assert.match(forQuest(60),/Each win pays ₽2,160.*Ice Beam.*Drill Run.*Night Slash.*Dazzling Gleam/s);

assert.match(forQuest(61),/₽2,208 separately.*Drill Run.*Air Slash/s);
assert.match(forQuest(62),/Bellsprout.*Razor Leaf at level 10.*use the Plus version/s);
assert.match(forQuest(63),/XL Gogoat to hand over.*Alpha Skiddo.*level 32/s);
assert.match(forQuest(64),/wait for rain.*₽2,208 separately.*Grass move is only neutral against Skrelp/s);
assert.match(forQuest(65),/level 45 Dedenne; you cannot catch it.*Drill Run/);
for(const n of [66,67,68,69]) assert.match(forQuest(n),/Rogue Mega Mawile, Barbaracle and Ampharos missions/);
assert.match(forQuest(69),/only Pokémon with Flying.*Aerodactyl.*Rock Slide \(level 20\)/s);
assert.match(forQuest(70),/exactly one Pokémon.*Drill Run.*Metal Claw/s);
assert.match(forQuest(72),/southwest riverbank.*Pick Up/);
assert.match(forQuest(73),/three level 50 Pokémon together.*Round one: Ariados.*Round two: Emolga.*Round three: Lucario.*Round four: Trevenant.*Round five: Jolteon/s);
assert.match(forQuest(74),/Seed of Mastery ×5.*Aspear Berry.*Roto-Glide.*Catch or defeat the level 50 Garbodor/s);
assert.match(forQuest(75),/₽3,000 separately.*Galarica Cuff.*Galarian Slowbro.*Wreath for Galarian Slowking.*Night Slash/s);

assert.match(forQuest(76),/Jondre.*Mega Stones.*Eelektrossite.*Plus Moves.*Mega Ampharos/s);
assert.match(forQuest(77),/southwest of Wild Zone 14.*scaffold.*throw an Ultra Ball promptly/s);
assert.match(forQuest(79),/₽4,368 separately.*Poison Jab.*Metronome/s);
assert.match(forQuest(81),/Racine Construction.*₽3,744 separately.*Drill Run.*Bubble Beam.*Flamethrower/s);
assert.match(forQuest(82),/circle the building clockwise.*use Water Gun specifically.*Bubble Beam is not a substitute/s);
assert.match(forQuest(83),/leave only Pupitar.*level 53 Honedge.*Crunch.*Earthquake.*Iron Head/s);
assert.doesNotMatch(forQuest(83),/level 52 Honedge/);
assert.match(forQuest(84),/₽4,452 separately.*Thunderbolt.*four-times damage.*Drill Run/s);
assert.match(forQuest(86),/level 54 Drilbur, which cannot be caught/);
assert.match(forQuest(87),/Psycho Cut at level 20.*Substitute doll/);
assert.match(forQuest(88),/Swift Feather ×10.*Ice Beam.*Rock Smash.*₽3,888 separately/s);
assert.match(forQuest(89),/Roto-Glide.*catch or defeat level 53 Emolga/s);

assert.match(forQuest(91),/₽4,998 separately.*Ice Beam.*Gabite.*Iron Head/s);
assert.match(forQuest(92),/cannot be caught.*level-46 Earthquake/);
assert.match(forQuest(93),/Café Gallant.*food stalls.*long ladder/);
assert.match(forQuest(94),/Mega Tyranitar stays Rock and Dark.*four-times Fighting damage/);
assert.match(forQuest(95),/only Ghost-type.*Dazzling Gleam from Wild Zone 7/s);
assert.match(forQuest(96),/All six opponents know Self-Destruct or Explosion.*Gengar/s);
assert.match(forQuest(97),/level 59.*cannot be caught/);
assert.match(forQuest(99),/scrap metal, not on an Aron.*Trubbish learns it at level 27/);
assert.match(forQuest(100),/northern fountain in Wild Zone 16 at night.*Staryu at night in Wild Zone 2.*Water Stone.*free stone.*Vert Sector 5.*Return to Cate at night/);
assert.match(forQuest(101),/level 55 Excadrill, Steelix and Mawile, then level 56 Scizor/);
assert.match(forQuest(102),/only Pokémon with Ice.*Avalugg.*TM012 Rock Slide/s);
assert.match(forQuest(103),/Only Furfrou are allowed.*TM004 Rock Smash/s);
assert.match(forQuest(104),/Air Slash.*Heracross.*Rock Slide.*after it Mega Evolves/s);
assert.match(forQuest(105),/return to the Director at night/);

assert.match(forQuest(106),/Hotel Richissime.*Vert Sector 9.*ground sparkle/s);
assert.match(forQuest(107),/only one Pikachu.*Level 66|only one Pikachu.*level 66/s);
assert.match(forQuest(107),/₽5,940.*TM028 Dig/s);
assert.match(forQuest(108),/one regular Raichu.*₽3,072.*Floffy.*TM028 Dig/s);
assert.match(forQuest(109),/Poison Jab for Clefable.*Flamethrower for Avalugg.*₽5,628/s);
assert.match(forQuest(110),/Perish Song.*four-times damage on Altaria.*countdown/s);
assert.match(forQuest(113),/Wild Zone 19.*ice chunk.*Alpha Avalugg.*keep it/s);
assert.match(forQuest(114),/level 67 Skarmory.*can’t be caught/);
assert.match(forQuest(116),/only Aurorus.*₽3,600.*Ice Beam.*Dodge Earthquake/s);
assert.match(forQuest(117),/Seed of Mastery ×10.*two level 65 Alpha Pangoro.*Dazzling Gleam/s);
assert.match(forQuest(118),/Side Mission 117.*₽4,480.*Galerie de la Lune/s);
for(const s of [forQuest(119),read("workspace-v48/dist/side-missions.html").match(/<article id="quest-119">[\s\S]*?<\/article>/)?.[0]||""]){
 assert.match(s,/Win 20 Reward Matches in the Infinite Z-A Royale at Quasartico/);
 assert.match(s,/Luxury Ball ×30.*not 20 ordinary night battles or online ranks.*four rounds.*same six Pokémon.*fully healed between rounds.*Thunderbolt/s);
 assert.match(s,/After Mega Evolution, use Steel, Electric, Ice, Poison, or Rock/);
}
assert.match(forQuest(187),/href="side-missions\.html#quest-119"/);
assert.match(forQuest(187),/After Mega Evolution, use Steel, Electric, Ice, Poison, or Rock/);
for(const n of [201,202]) assert.match(forQuest(n),/Complete the main story.*Get via Internet/s);

assert.match(forQuest(120),/Lumiosian Butter.*Saison Canal.*defeat the wild Primeape/s);
assert.match(forQuest(121),/Complete Side Mission 120.*Seed of Mastery ×5.*level 78 Bunnelby.*Drill Run/s);
assert.match(forQuest(122),/413 coins.*586 more.*999.*decline to hand it over/s);
assert.match(forQuest(123),/Complete one Hyperspace Lumiose outing.*Galarian Farfetch.*TM146 Skull Bash/s);
assert.match(forQuest(124),/roof north of the Wild Zone 12 battle court.*Triple Axel/);
assert.match(forQuest(126),/all three level 81 Cyclizar.*Flame Charge.*Ice Beam/s);
assert.match(forQuest(127),/two Sandile and one Krokorok/);
assert.match(forQuest(128),/three different Pokémon.*Flamethrower equipped.*holding a Mega Stone/);
assert.match(forQuest(129),/four different Pokémon.*Fairy.*Dragon.*two separate Alphas/);
assert.match(forQuest(130),/five different Pokémon.*Normal, Dark, Fighting.*Teleport equipped/);
assert.match(forQuest(131),/female Pyroar.*male Pyroar will not count/);
assert.match(forQuest(132),/only your chosen evolution.*Shadow Ball.*Shadow Claw.*alternate fights/s);
assert.match(forQuest(133),/only one Farfetch’d.*Leek.*At night.*all three ambush battles/s);
assert.match(forQuest(134),/Rowdey.*four squabbling Squawkabilly.*Thunderbolt/s);

assert.match(forQuest(136),/Reward:<\/b> ₽750<\/p>.*loop around Wild Zone 19/s);
assert.match(forQuest(137),/register your birthday.*Poké Ball ×30.*give it to her.*Do not evolve it into Amoonguss/s);
assert.match(forQuest(138),/Taunt at level 35.*Equip Octolock and target the requester/s);
assert.match(forQuest(139),/Passage du Palais.*Drill Run.*pure Electric/s);
assert.match(forQuest(140),/Important Letter.*Director Moire.*Racine Construction.*Bubble Beam/s);
assert.match(forQuest(141),/west of Wild Zone 17.*Gardevoir’s level-38 Psychic/s);
assert.match(forQuest(143),/choose one.*play with.*not receive it.*Rock Smash/s);
assert.match(forQuest(146),/Hyperspace Mission 6.*Five Sandygast.*Catch or defeat all five/s);
assert.match(forQuest(148),/exactly one Pokémon.*“Scary!” Then defeat.*Absol.*Night Slash/s);
assert.match(forQuest(149),/Side Mission 26.*Fire Stone.*Spicy Extract, learned on evolution/s);

assert.match(forQuest(150),/Dirty Scarf.*Asami at Boutique Couture.*Destin at Académie Étoile/s);
assert.match(forQuest(151),/Naveen.*Canari and Tarragon.*Drill Run.*Mega Eelektross/s);
assert.match(forQuest(152),/Korrina.*Ivor and Gwynn.*Air Slash.*Mega Falinks/s);
assert.match(forQuest(153),/Corbeau and Philippe.*Thunderbolt.*Mega Skarmory.*don’t try Ground/s);
assert.match(forQuest(154),/Join Lida.*Metal Claw.*Ice Beam.*Clefable Mega Evolves/s);
assert.match(forQuest(155),/Emma.*Grisham and Griselle.*Rock Slide.*Charizard Mega Evolves into X/s);
assert.match(forQuest(157),/Land Bubble Beam.*before finishing.*Do not knock out Wigglytuff/s);
assert.match(forQuest(159),/shopping arcade.*Catch it, rather than just defeating it/);
assert.match(forQuest(160),/give it to her, not just show it.*Vert Sector 4 waterway/s);
assert.match(forQuest(161),/Start:<\/b> Wild Zone 10.*Bergmite, Torchic and Zangoose/s);
assert.match(forQuest(164),/₽49,700.*₽50,000 tip.*₽30,000/s);
assert.match(forQuest(165),/complete Side Mission 50.*Première, Deuxième and Troisième.*second floor.*Sinnohan outfit/s);

assert.match(forQuest(166),/Amoonguss.*Thievul.*Mr\. Rime.*Air Slash.*Dazzling Gleam.*Flamethrower/s);
assert.match(forQuest(167),/incoming Porygon.*Upgrade.*Porygon2.*outgoing Pokémon.*Dubious Disc/s);
assert.match(forQuest(168),/Musharna.*Dream Eater at level 28.*Flamigo with Hypnosis/s);
for(const type of ["Fire","Water","Grass","Flying","Ice"]) assert.ok(forQuest(170).includes("level 70, Electric and "+type));
assert.doesNotMatch(forQuest(170),/level 70, Electric and Ghost/);
assert.match(forQuest(171),/complete Side Mission 85.*northeast corner.*ceiling/s);
assert.match(forQuest(172),/only a single|Leave either one Sawk or one Throh/);
assert.match(forQuest(172),/TM059 Zen Headbutt.*Storm Throw/);
assert.match(forQuest(174),/Nouveau Café Truck No\. 3.*return to Lysandre Café.*Scrafty takes four-times damage/s);
assert.match(forQuest(178),/northern bridge.*Alpha Dondozo.*Thunderbolt/);
assert.match(forQuest(179),/within 30 seconds.*Ice Beam.*Shadow Ball.*Torment/s);

assert.match(forQuest(181),/Wild Zone 14.*Gwynn.*Excadrill’s Drill Run.*both Stunfisk/s);
assert.doesNotMatch(forQuest(181),/, \(Plus\)\./);
assert.match(forQuest(182),/Lebanne.*level 60 rematch.*Air Slash.*Mega Chandelure/s);
assert.match(forQuest(184),/near Hotel Z.*Team up with Jacinthe.*Mega Clefable/s);
assert.match(forQuest(186),/TM158 Blast Burn.*only Meganium.*only Emboar.*only Feraligatr.*Ancient Power.*Solar Blade.*Ice Fang/s);
assert.match(forQuest(187),/Seed of Mastery ×5.*Station Front|Seed of Mastery ×5.*Gare de Lumiose/s);
assert.match(forQuest(190),/Hyperspace Mission 12 and Main Mission 42.*give it to him/s);
assert.match(forQuest(193),/Bank of Kalos.*catch the Meltan.*bank wall.*receive Melmetal/s);
assert.match(forQuest(195),/999 Mega Shards and hand them over.*story gift/s);
assert.match(forQuest(197),/only Lucario.*Aura Sphere.*Fighting and Steel Mega Lucario Z/s);
assert.match(forQuest(200),/Seed of Mastery ×10.*Gp58JatW.*Hotel Z roof.*starter choice/s);
assert.match(forQuest(203),/Popping Candy.*400 Sour.*level 200 Rogue Mega Zeraora.*level 85 Zeraora/s);
