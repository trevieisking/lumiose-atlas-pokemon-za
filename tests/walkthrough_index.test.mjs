import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {runInNewContext} from "node:vm";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const html=read("walkthrough.html"),script=read("walkthrough-index.js"),css=read("walkthrough-index.css");
const original=read("src/sections/walkthrough.html"),template=read("src/template.html");
const starts=[...original.matchAll(/<article class="mission" id="mission-(\d+)"/g)];
assert.equal(starts.length,42,"The original source must still contain all 42 missions");
const titlePairs=[],originalPortraits=[];
for(let i=0;i<42;i++){
 const m=starts[i],n=Number(m[1]);
 assert.equal(n,i+1,"Preserved original mission IDs must remain in order");
 const src=original.slice(m.index,i+1<42?starts[i+1].index:original.length);
 const title=src.match(/<div class="mission-title"><strong>([\s\S]*?)<\/strong><span>([\s\S]*?)<\/span><\/div>/);
 const steps=src.match(/<ol class="mission-steps">([\s\S]*?)<\/ol>/);
 const checks=src.match(/<div class="mission-practical"><b>PRACTICAL CHECKS<\/b><ul>([\s\S]*?)<\/ul><\/div>/);
 const tip=src.match(/<div class="field-tip"><b>FIELD TIP<\/b><span>([\s\S]*?)<\/span><\/div>/);
 const map=src.match(/<div class="mission-map-caption"><b>([\s\S]*?)<\/b><span>([\s\S]*?)<\/span><\/div>/);
 assert.ok(title&&steps&&checks&&tip&&map,"Missing original mission content #"+n);
 assert.ok(html.includes('id="mission-'+n+'" data-mission="'+n+'"'),"Missing standalone index card "+n);
 assert.ok(html.includes("<h3>"+title[1]+"</h3>"),"Wrong mission title #"+n);
 assert.ok(html.includes('<ol class="route-index-steps">'+steps[1]+"</ol>"),"Original mission steps changed #"+n);
 assert.ok(html.includes("<ul>"+checks[1]+"</ul>"),"Original mission checks changed #"+n);
 assert.ok(html.includes("<p>"+tip[1]+"</p>"),"Original field tip changed #"+n);
 assert.ok(html.includes("<span aria-hidden=\"true\">⌖</span> "+map[1]),"Original map cue changed #"+n);
 assert.ok(html.includes('href="index.html#walkthrough:mission-'+n+'"'),"Full canonical source mission link missing "+n);
 assert.ok(html.includes('href="journey.html#journey-mission-'+n+'"'),"PDF journey link missing "+n);
 const portrait=src.match(/<img[^>]*class="mission-portrait"[^>]*src="([^"]+)"/)?.[1];
 if(portrait)originalPortraits.push(portrait);
 titlePairs.push([n,title[1]]);
}
assert.equal((html.match(/class="route-index-card"/g)||[]).length,42);
assert.equal((html.match(/class="route-index-details"/g)||[]).length,42);
assert.equal((html.match(/class="route-index-steps"/g)||[]).length,42);
assert.equal((html.match(/data-mission-state/g)||[]).length,42);
assert.equal((html.match(/href="index.html#walkthrough:mission-\d+"/g)||[]).length,42);
assert.equal((html.match(/href="journey.html#journey-mission-\d+"/g)||[]).length,42);
assert.equal((html.match(/class="route-index-portrait"/g)||[]).length,originalPortraits.length,"Original source artwork counts differ");
const nav=html.match(/<nav class="atlas-article-nav"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
const mainNav=template.match(/<nav id="sideNav">([\s\S]*?)<\/nav>/)?.[1];
assert.ok(nav&&mainNav);
assert.equal((nav.match(/<a /g)||[]).length,25,"Preserve complete main-guide navigation");
assert.equal(nav.replace(' aria-current="page"',"").trim(),mainNav.trim(),"Menu must exactly match overview");
assert.match(nav,/href="index\.html#walkthrough" aria-current="page"/);
assert.match(html,/← Back to walkthrough/);
assert.match(html,/id="atlasArticleFeedback"/);
assert.match(html,/The original separate Walkthrough article was/);
assert.match(html,/not.*a claim that the inaccessible original standalone source was recovered/);
assert.match(html,/This separate index never resets or changes your saved completion state/);
assert.match(html,/read-only/i);
assert.match(css,/@media\(max-width:520px\)/);
assert.match(css,/min-height:44px/);
assert.doesNotMatch(script,/\bfetch\s*\(|XMLHttpRequest|localStorage\.setItem|localStorage\.removeItem|localStorage\.clear|indexedDB/);
assert.match(script,/localStorage\.getItem\(KEY\)/);
assert.match(script,/lumiose-atlas-reconstruction-v1/);
assert.doesNotMatch(html+css+script,/sb_secret_|service_role_key|github_pat_|sk-proj-|eyJhbGciOi/i);
for(const img of html.matchAll(/<img[^>]*src="([^"]+)"/g)){
 assert.ok(existsSync(new URL("../"+img[1],import.meta.url)),"Missing source image "+img[1]);
}
for(const link of html.matchAll(/href="([^"]+)"/g)){
 const url=link[1];
 if(url.startsWith("#")||url.startsWith("http"))continue;
 const path=url.split("#")[0].split("?")[0];if(!path)continue;
 assert.ok(existsSync(new URL("../"+path,import.meta.url)),"Missing internal route "+url);
}
function makeNode(extra={}){
 const events={};const attrs={};const classes=new Set();
 return {dataset:{},value:"",hidden:false,textContent:"",open:false,events,attrs,
 ...extra,
 addEventListener(name,cb){events[name]=cb;},
 setAttribute(name,value){attrs[name]=value;},
 classList:{toggle(name,yes){if(yes)classes.add(name);else classes.delete(name)},remove(name){classes.delete(name)},contains(name){return classes.has(name)}},
 querySelector(selector){return this.nodes?.[selector]||null;},
 scrollIntoView(){this.scrolled=true;}
 };
}
const elements={missionIndexSearch:makeNode(),missionIndexVisible:makeNode(),missionIndexEmpty:makeNode(),missionIndexProgress:makeNode()};
const cards=titlePairs.map(([n,title])=>makeNode({
 dataset:{mission:String(n),chapter:n<=4?"arrival":n>=38?"postgame":"the-royale"},
 textContent:title+" MISSION "+n,
 nodes:{"[data-mission-state]":makeNode(),details:makeNode()}
}));
const filters=["all","arrival","the-royale","mega-mysteries","syndicate","final-climb","finale","postgame"].map(x=>makeNode({dataset:{missionChapter:x}}));
const listeners={};let reads=0,writes=0;
let stored=JSON.stringify({check:{"1":true,"42":true},sideCheck:{"15":true},pickup:{"1-0":true},futureField:{a:1}});
const localStorage={getItem(key){assert.equal(key,"lumiose-atlas-reconstruction-v1");reads++;return stored;},setItem(){writes++;throw Error("This is read-only");}};
let hash="";
const document={
 querySelectorAll(selector){if(selector===".route-index-card[data-mission]")return cards;if(selector==="[data-mission-chapter]")return filters;return [];},
 getElementById(id){return id.startsWith("mission-")?cards[Number(id.slice(8))-1]:elements[id]||null;}
};
const window={addEventListener(name,fn){listeners[name]=fn;}};
runInNewContext(script,{document,window,localStorage,location:{get hash(){return hash}},requestAnimationFrame:(fn)=>fn(),Array,Number,JSON,String});
assert.equal(elements.missionIndexProgress.textContent,"2 of 42 marked complete in this browser's main guide. Read-only here.");
assert.equal(cards[0].classList.contains("is-complete"),true);
assert.equal(cards[41].classList.contains("is-complete"),true);
assert.equal(cards[1].classList.contains("is-complete"),false);
assert.equal(elements.missionIndexVisible.textContent,"Showing 42 of 42 missions");
filters[1].events.click();
assert.equal(elements.missionIndexVisible.textContent,"Showing 4 of 42 missions");
filters[0].events.click();
elements.missionIndexSearch.value="Get Your Travel Bag Back";
elements.missionIndexSearch.events.input();
assert.equal(elements.missionIndexVisible.textContent,"Showing 1 of 42 missions");
elements.missionIndexSearch.value="";
elements.missionIndexSearch.events.input();
hash="#mission-42";listeners.hashchange();
assert.equal(cards[41].nodes.details.open,true);
assert.equal(cards[41].scrolled,true);
stored="{not-json";listeners.focus();
assert.match(elements.missionIndexProgress.textContent,/could not be read/);
assert.equal(writes,0,"Never overwrite a saved mission, report or future progress field");
assert.equal(reads,2,"The index only reads on initial load and focus; filtering and deep links never need extra storage access");
console.log("PASS: 42 source-exact mission steps/tips/maps, 25-link menu, working links/images, read-only shared progress, search/filter/hash and mobile UI.");

// AT-348: source-reviewed mission identity, order and introductory purpose notes.
const expectedTitles=["Get Your Travel Bag Back","Escape from the Battle Zone","A New Life in Lumiose City","Battling in the Z-A Royale","The City in the Shadow of Prism Tower","Reaching Rank X","Reaching Rank W","Reaching Rank V","Chase That Mysterious Pokémon","The Secrets of Mega Evolution","A Rogue Mega Slowbro","A Rogue Mega Camerupt","A Rogue Mega Victreebel","Reaching Rank E","A Job for Team MZ","A Rogue Mega Beedrill","A Rogue Mega Hawlucha","A Rogue Mega Banette","Reaching Rank D","A Request from the Rust Syndicate","A Rogue Mega Mawile","A Rogue Mega Barbaracle","A Rogue Mega Ampharos","Reaching Rank C","A Showdown on the Battle Court","An Invitation from the SBC","A Rogue Mega Froslass","A Rogue Mega Altaria","A Rogue Mega Venusaur","Reaching Rank B","A Summons from Vinnie","A Rogue Mega Dragonite","A Rogue Mega Tyranitar","A Rogue Mega Starmie","Reaching Rank A","Prism Tower's Dark Turn","Operation Protect Lumiose","The Future of Lumiose City","The Infinite Z-A Royale","The One That Gives","The One That Takes","To Keep the World in Balance"];
const normalTitle=s=>s.replace(/[’‘]/g,"'").replace(/[!.]$/,"").trim();
assert.deepEqual(titlePairs.map(([n,title])=>[n,normalTitle(title)]),expectedTitles.map((title,i)=>[i+1,title]));
const journey=read("journey.html");
const jTitles=[...journey.matchAll(/<article[^>]*id="journey-mission-(\d+)"[^>]*>[\s\S]*?<h3>([\s\S]*?)<\/h3>/g)].map(m=>[Number(m[1]),normalTitle(m[2])]);
assert.deepEqual(jTitles,expectedTitles.map((title,i)=>[i+1,title]));
for(let n=1;n<=3;n++){const pattern=new RegExp('<p class="mission-purpose" data-mission-purpose="'+n+'">([^<]+)</p>');const a=original.match(pattern),b=html.match(pattern),c=journey.match(pattern);assert.ok(a&&b&&c);assert.equal(a[1],b[1]);assert.equal(a[1],c[1]);}

// AT-350: the accessible battle plan stays in sync across all mission views.
const battle4=c=>c.match(/<div class="mission-battle-plan" data-mission-battle="4">([\s\S]*?)<\/div>/)?.[1];
const plan4=battle4(original);
assert.ok(plan4);
for (const source of [html,journey,read("index.html")]) assert.equal(battle4(source),plan4);
assert.match(plan4,/Second: Pidgey, level 9, Normal and Flying/);
assert.doesNotMatch(plan4,/Sources differ on whether it is level 8 or 9/);
for (const path of ['src/sections/walkthrough.html','walkthrough.html','journey.html','index.html']) {
  const html = readFileSync(path, 'utf8');
  assert.match(html,/Your starter, Fletchling and Bunnelby already count as three species/);
  assert.match(html,/Scatterbug in the central grass and Mareep in the grass by the west exit/);
  assert.match(html,/Send Bunnelby out, target the rocks and use Rock Smash/);
}
assert.match(plan4,/Thunder Shock against Slowpoke.*again against Pidgey.*After Pidgey faints, switch to Bunnelby.*Mud Shot against Pikachu.*540 Pokédollars.*Rank Y/s);
assert.match(plan4,/1,000 Ticket Points.*Erica.*Daniel.*Jean/s);
assert.deepEqual([...plan4.matchAll(/src="dex-art\/(\d+).webp"/g)].map(m=>Number(m[1])),[79,16,25,69,659,661,13]);

 // AT-350: Mission 5 battle plan must remain identical in all guide surfaces.
const battle5=c=>c.match(/<div class="mission-battle-plan" data-mission-battle="5">([\s\S]*?)<\/div>/)?.[1];
const plan5=battle5(original);
assert.ok(plan5);
for(const source of [html,journey,read("index.html")]) assert.equal(battle5(source),plan5);
assert.match(plan5,/Fletchling with Peck against Josée.*Flabébé for Fairy Wind.*request 002 first.*Heracross with Rock Smash.*Alpha Bunnelby.*Sableye.*Bunnelby with Mud Shot against Emma’s Mareep/s);
assert.match(plan5,/Machop, level 10.*Meditite, level 11.*528 Pokédollars.*Mareep, level 15.*900 Pokédollars/s);
assert.match(plan5,/scripted level and moves still need confirmation/);
assert.deepEqual([...plan5.matchAll(/src="dex-art\/(\d+).webp"/g)].map(m=>Number(m[1])),[661,66,307,214,659,302,669,179]);

 // AT-350: Mission 6 and both Mission 7 battles stay at their own walkthrough steps.
const plans67=[
  ["6",[23,688,682,684,666],/Poison Sting against Spritzee and Swirlix.*switch to Binacle.*Rock Throw against Vivillon.*960 Pokédollars.*Rank X/s],
  ["7",[662,669,167,302,559],/Fletchinder with Ember against Spinarak.*Switch to Flabébé or Floette with Fairy Wind for Sableye and Scraggy.*952 Pokédollars/s],
  ["7-promotion",[228,214,543,315,64,676],/4,000 Ticket Points.*Ember against Venipede and Roselia.*Bite against Kadabra.*switch to Heracross.*Rock Smash against Furfrou.*1,260 Pokédollars.*Rank W/s],
];
for(const [id,art,quickPlan] of plans67){
  const extract=s=>s.match(new RegExp('<div class="mission-battle-plan" data-mission-battle="'+id+'">([\\s\\S]*?)<\\/div>'))?.[1];
  const plan=extract(original);assert.ok(plan,id);
  for(const s of [html,journey,read("index.html")]) assert.equal(extract(s),plan,id);
  assert.match(plan,quickPlan);
  assert.deepEqual([...plan.matchAll(/src="dex-art\/(\d+).webp"/g)].map(m=>Number(m[1])),art);
  if(id==="7-promotion")assert.match(plan,/Sources disagree whether Roselia or Kadabra comes out second/);
  if(id==="6")assert.match(plan,/3,000 Ticket Points.*up to three Bonus Cards/s);
}

 // AT-350: keep both Mission 8 battles and the first Rogue Mega encounter at their route steps.
const plans89=[
  ["8",[180,688,692,582,120],/Thunder Shock against Clauncher.*Rock Throw against Vanillite.*Flaaffy back for Staryu.*1,288 Pokédollars/s],
  ["8-promotion",[662,512,516,514],/5,000 Ticket Points.*Wing Attack or Ember against Simisage.*Thunder Shock against Simipour.*Rock Throw against Simisear.*1,440 Pokédollars.*Rank V/s],
  ["9",[718,359,448],/AZ’s borrowed Lucario, not your own party.*Aura Sphere and Rock Smash.*Mega Power orbs.*right stick.*Mega Evolve Lucario.*Dark Pulse.*Absolite.*level 30 Absol/s],
];
for(const [id,art,quickPlan] of plans89){
  const extract=s=>s.match(new RegExp('<div class="mission-battle-plan" data-mission-battle="'+id+'">([\\s\\S]*?)<\\/div>'))?.[1];
  const plan=extract(original);assert.ok(plan,id);
  for(const s of [html,journey,read("index.html")]) assert.equal(extract(s),plan,id);
  assert.match(plan,quickPlan);
  assert.deepEqual([...plan.matchAll(/src="dex-art\/(\d+).webp"/g)].map(m=>Number(m[1])),art);
  if(id==="8-promotion")assert.match(plan,/Each opponent can use Plus Protect/);
  if(id==="9")assert.match(plan,/Rogue Mega Absol, level 25, Dark.*Borrowed Lucario, Fighting and Steel/s);
}

 // AT-350: all four Mission 10 encounters and the Slowbro boss plan match every guide surface.
const plans1011=[
  ["10",[359,153,159,499,310],/Give Absol its Absolite.*Fletchinder against Bayleef.*Flaaffy against Croconaw.*Binacle against Pignite.*Diggersby against Manectric.*1,560 Pokédollars/s],
  ["10-security",[660,702],/Diggersby with Mud Shot or Dig against both level 30 Dedenne.*damaging Dedenne first.*support Dedenne/s],
  ["10-promotion",[229,319,427,780],/6,000 Ticket Points.*Bubble Beam against Houndoom.*Thunder Shock against Sharpedo.*Brick Break against Buneary and Mega Drampa.*2,048 Pokédollars.*Rank F.*TM051 Safeguard/s],
  ["10-zygarde",[582,718],/Complete Missions 11, 12 and 13 first.*Vanillite with Icy Wind against level 33 Zygarde.*four times damage.*mysterious Pebble.*cannot catch Zygarde here/s],
  ["11",[80,214,180],/Heracross with Bug Buzz.*special attacks against Mega Slowbro.*Mega Power orbs.*Water Pulse, Psybeam and the water tornadoes.*Slowbronite/s],
];
for(const [id,art,quickPlan] of plans1011){
  const extract=s=>s.match(new RegExp('<div class="mission-battle-plan" data-mission-battle="'+id+'">([\\s\\S]*?)<\\/div>'))?.[1];
  const plan=extract(original);assert.ok(plan,id);
  for(const s of [html,journey,read("index.html")]) assert.equal(extract(s),plan,id);
  assert.match(plan,quickPlan);
  assert.deepEqual([...plan.matchAll(/src="dex-art\/(\d+).webp"/g)].map(m=>Number(m[1])),art);
  if(id==="10")assert.match(plan,/Chikorita: fight Croconaw, then Pignite.*Tepig: fight Bayleef, then Croconaw.*Totodile: fight Pignite, then Bayleef/s);
  if(id==="11")assert.match(plan,/Rogue Mega Slowbro, level 34.*Bug Buzz at level 30/s);
}

 // AT-350: Mission 12 access battle and both Rogue Mega boss plans.
const plans1213=[
  ["12-access",[660,120,602,322],/Mud Shot against Tynamo.*Bubble Beam against Numel.*1,536 Pokédollars.*opens the scaffolding route/s],
  ["12",[323],/Bubble Beam against level 34 Mega Camerupt.*four times damage.*Mega Power orbs.*Earth Power.*Cameruptite/s],
  ["13",[71,662,323],/Fletchinder with Ember, Flame Wheel or Wing Attack against level 34 Mega Victreebel.*poison pools.*Antidotes.*Victreebelite/s],
];
for(const [id,art,quickPlan] of plans1213){
  const extract=s=>s.match(new RegExp('<div class="mission-battle-plan" data-mission-battle="'+id+'">([\\s\\S]*?)<\\/div>'))?.[1];
  const plan=extract(original);assert.ok(plan,id);
  for(const s of [html,journey,read("index.html")]) assert.equal(extract(s),plan,id);
  assert.match(plan,quickPlan);
  assert.deepEqual([...plan.matchAll(/src="dex-art\/(\d+).webp"/g)].map(m=>Number(m[1])),art);
  if(id==="12-access")assert.match(plan,/exact equipped moves and held items have not been verified/);
  if(id==="13")assert.match(plan,/you do not have to complete Mission 12 before Mission 13/);
}


// AT-350: Mission 14 has four trainer battles with identical guide content.
const plans14=[
  ["14",[121,282,168,302,559],/Psybeam against Ariados.*Dazzling Gleam against Sableye and Scraggy.*1,848 Pokédollars.*32,000 Ticket Points/s],
  ["14-mani",[530,694,587,26],/Bulldoze or Dig against Helioptile.*Rock Slide against Emolga.*Ground attacks against Raichu.*1,680 Pokédollars/s],
  ["14-tarragon",[121,450,660,530],/Bubble Beam against Hippowdon, Diggersby and Mega Excadrill.*2,368 Pokédollars/s],
  ["14-promotion",[530,282,695,181,618,604],/Dig or Bulldoze against Heliolisk, Ampharos and Mega Eelektross.*Magical Leaf against Stunfisk.*2,808 Pokédollars.*Rank E.*TM066 Volt Switch.*Autographed Plush/s],
];
for(const [id,art,quickPlan] of plans14){
  const extract=s=>s.match(new RegExp('<div class="mission-battle-plan" data-mission-battle="'+id+'">([\\s\\S]*?)<\\/div>'))?.[1];
  const plan=extract(original);assert.ok(plan,id);
  for(const s of [html,journey,read("index.html")]) assert.equal(extract(s),plan,id);
  assert.match(plan,quickPlan);
  assert.deepEqual([...plan.matchAll(/src="dex-art\/(\d+).webp"/g)].map(m=>Number(m[1])),art);
  if(id==="14-mani")assert.match(plan,/Flying type makes them ineffective/);
  if(id==="14-promotion")assert.match(plan,/Ordinary Levitate is not active.*Ground moves work.*disagree on whether Ampharos or Stunfisk appears second/s);
}


// AT-350: Mission 15 preparation and three distinct level-41 bosses.
const plans1518=[
  ["15-prep",[663,181,359,582],/no separate boss battle in Mission 15.*three level 41 Rogue Mega battles.*Talonflame for Beedrill, Ampharos for Hawlucha and Mega Absol for Banette.*level 35 for Ice Beam.*Missions 16, 17 and 18 in any order/s],
  ["16",[15,14,663,323],/Talonflame with Air Slash or Flame Wheel against level 41 Mega Beedrill.*Mega Camerupt with Lava Plume.*Pin Missile volleys.*Beedrillite.*web bridges.*level 7 summoned/s],
  ["17",[701,181,282,80],/Ampharos with Thunderbolt against level 41 Mega Hawlucha.*charged Flying Press attack.*Hawluchanite.*Holovator.*scaffold.*Ampharosite comes from Mission 23.*Slowbronite from Mission 11/s],
  ["18",[354,359],/Mega Absol with Night Slash and Knock Off against level 41 Mega Banette.*lack of a small overhead health bar.*Banettite.*Double Team.*Phantom Force.*Shadow Claw/s],
];
for(const [id,art,quickPlan] of plans1518){
  const extract=s=>s.match(new RegExp('<div class="mission-battle-plan" data-mission-battle="'+id+'">([\\s\\S]*?)<\\/div>'))?.[1];
  const plan=extract(original);assert.ok(plan,id);
  for(const s of [html,journey,read("index.html")])assert.equal(extract(s),plan,id);
  assert.match(plan,quickPlan);
  assert.deepEqual([...plan.matchAll(/src="dex-art\/(\d+).webp"/g)].map(m=>Number(m[1])),art);
}


// AT-350: Mission 19 — four battles, fountain and capture.
const plans19=[
  ["19",[282,663,67,308],/35,000 Ticket Points.*Psychic against Machoke.*Dazzling Gleam against Medicham.*Seed of Mastery.*2,064 or 2,374 Pokédollars/s],
  ["19-canari",[530,282,695,181,618,604],/Drill Run against Heliolisk, Ampharos and Mega Eelektross.*Magical Leaf against Stunfisk.*3,168 Pokédollars.*Fire Punch.*Giga Drain/s],
  ["19-fountain",[582],/Equip Ice Beam.*level 35.*TM013 Ice Beam.*Icy Wind is not a substitute/s],
  ["19-klefki",[707],/10 Ultra Balls.*mandatory capture.*event data lists level 40.*Check the actual in-game level/s],
  ["19-gwynn",[359,354,711,609],/Mega Absol with Night Slash and Knock Off against Banette, Gourgeist and Mega Chandelure.*2,880 Pokédollars.*Trick-or-Treat.*Protect/s],
  ["19-promotion",[663,282,214,308,68,870],/Air Slash against Heracross.*Dazzling Gleam against Medicham.*Psychic against Machamp and Mega Falinks.*3,384 Pokédollars.*TM011 Bulk Up.*level 45; one guide lists 44.*super effective; Psychic is neutral.*level 70.*Performance Sneakers/s],
];
for(const [id,art,quickPlan] of plans19){
  const extract=s=>s.match(new RegExp('<div class="mission-battle-plan" data-mission-battle="'+id+'">([\\s\\S]*?)<\\/div>'))?.[1];
  const plan=extract(original);assert.ok(plan,id);
  for(const s of [html,journey,read("index.html")])assert.equal(extract(s),plan,id);
  assert.match(plan,quickPlan);
  assert.deepEqual([...plan.matchAll(/src="dex-art\/(\d+).webp"/g)].map(m=>Number(m[1])),art);
}
const rankD=read("royale-guide.html").match(/id="royale-match-7"[\s\S]*?<\/article>/)?.[0];
assert.match(rankD,/Medicham is weak to Flying and Fairy; Psychic is neutral/);
assert.doesNotMatch(rankD,/Flying neutral/);
assert.match(journey,/Vanillite from Wild Zone 12 learns it at Lv\. 35/);


// AT-350: owner field-verified Wild Zone 1 Pichu shortcut without a speculative early gate.
const pichuRoute=s=>s.match(/<div class="mission-battle-plan" data-owner-route="wz1-pichu">([\s\S]*?)<\/div>/)?.[1];
const pichuPlan=pichuRoute(original);
assert.ok(pichuPlan);
for(const s of [html,journey,read("index.html")])assert.equal(pichuRoute(s),pichuPlan);
assert.match(pichuPlan,/Turn right and leave through the zone exit.*Turn left outside the zone.*follow the alleyway.*next green Wild Zone 1 gate.*Crouch in the tall grass/s);
assert.match(pichuPlan,/once the side gate is open.*exact earliest gate unlock is disputed.*return after Mission 4.*later save/s);
const pichuDex=read("src/sections/pokedex.html").match(/<div data-owner-route="wz1-pichu-dex">([\s\S]*?)<\/div>/)?.[1];
assert.ok(pichuDex);
assert.ok(read("index.html").includes(pichuDex));
assert.match(pichuDex,/Turn right and leave through the zone exit.*Turn left outside the zone.*level 5 Pichu catch at dawn/s);
const pichuConditions=JSON.parse(read("atlas-area-condition-evidence.json")).records.filter(r=>r.id==="g3-evidence-wz-01-pichu-ordinary");
assert.equal(pichuConditions.length,1);
assert.equal(pichuConditions[0].condition.level,"4–5");
assert.equal(pichuConditions[0].condition.time,"Day and night");
assert.match(pichuConditions[0].condition.directions,/Turn right and leave through the zone exit.*Turn left outside the zone.*alleyway/s);
assert.match(pichuConditions[0].condition.unlock,/Side gate timing disputed.*after Mission 4/s);


// AT-350: Mission 20 — all five trainer battles and both errands in the four guide views.
const plans20=[["20-grunt",[323,569,305]],["20-philippe",[663,181,208,212,227]],["20-ghosts",[359,92,94]],["20-crystals",[]],["20-sbc",[121,530,444,705,683,685]],["20-safety",[127,95,362]]];
for(const [id,art] of plans20){
  const extract=s=>s.match(new RegExp('<div class="mission-battle-plan" data-mission-battle="'+id+'">([\\s\\S]*?)<\\/div>'))?.[1];
  const plan=extract(original);assert.ok(plan,id);
  for(const s of [html,journey,read("index.html")])assert.equal(extract(s),plan,id);
  assert.deepEqual([...plan.matchAll(/src="dex-art\/(\d+)\.webp"/g)].map(m=>Number(m[1])),art);
}
const mission20=original.match(/id="mission-20"[\s\S]*?<\/article>/)?.[0];
assert.match(mission20,/Earth Power against Garbodor and Lairon.*2,112 Pokédollars.*Earth Power against Steelix.*3,008 Pokédollars.*Catch them before ending the job.*Two Gengar, level 42 each.*27 Mega Crystals.*TM013 Ice Beam against Gabite and Sliggoo.*without a healing break.*3,196 and 3,264 Pokédollars.*Bubble Beam against Onix.*2,352 Pokédollars.*Rank D remains unchanged/s);
assert.match(mission20,/Ground cannot hit it.*Skarmorite/s);
assert.match(mission20,/Rare Candy photographs.*Taunt photographs and interior map/s);


// AT-350: Missions 21–23 — three level-48 bosses and Gwynn's mandatory access battle.
const plans2123=[["21",[323,530,303],"Earth Power or Lava Plume against level 48 Mega Mawile.*Mawilite.*Roto-Glide across the gap.*tracking orbs"],["22",[282,689,688],"Psychic or Dazzling Gleam against level 48 Mega Barbaracle.*Rock and Fighting, not Rock and Water.*Grass is only twice effective.*Electric is neutral.*Barbaracite.*Summoned Binacle, level 23.*four times damage.*Fire move on the ice block.*punch barrage"],["23-gwynn",[359,354,711,94,609],"Mega Absol with Night Slash and Knock Off.*3,008 Pokédollars.*Banette, level 45.*Gourgeist, level 46.*Gengar, level 46.*Chandelure, level 47.*Chandelurite.*Phantump.*Holovator.*scaffolding.*Toxic Spikes"],["23",[530,282,181],"Drill Run or Earthquake against level 48 Mega Ampharos.*Dazzling Gleam.*Ampharosite.*Mission 12 Cameruptite.*Dragon Pulse.*Breaking Swipe.*Discharge.*Trainer can still be hurt.*resume Mission 20"]];
for(const [id,art,pattern] of plans2123){
  const extract=s=>s.match(new RegExp('<div class="mission-battle-plan" data-mission-battle="'+id+'">([\\s\\S]*?)<\\/div>'))?.[1];
  const plan=extract(original);assert.ok(plan,id);
  for(const s of [html,journey,read("index.html")])assert.equal(extract(s),plan,id);
  assert.deepEqual([...plan.matchAll(/src="dex-art\/(\d+)\.webp"/g)].map(m=>Number(m[1])),art);
  assert.match(plan,new RegExp(pattern,"s"));
}
for(const s of [original,html,journey,read("index.html")]){
  const card=s.match(/id="(?:journey-)?mission-22"[\s\S]*?<\/article>/)?.[0];
  assert.ok(card);assert.doesNotMatch(card,/4× Grass weakness|Barbaracle is Rock\/Water and takes fourfold Grass damage/);
  assert.match(card,/Mega Barbaracle is Rock\/Fighting and takes twice damage/);
}
const barbaracleBoss=read("boss-guide.html").match(/id="boss-09"[\s\S]*?<\/article>/)?.[0];
assert.match(barbaracleBoss,/Rock \/ Fighting.*Psychic \/ Dazzling Gleam.*Fighting · Ground · Steel · Water · Grass · Psychic · Fairy/s);
assert.doesNotMatch(barbaracleBoss,/Grass ×4 · Electric/);
const barbaracleHome=read("src/sections/bosses.html").match(/<h3>Mega Barbaracle<\/h3>[\s\S]*?<\/article>/)?.[0];
assert.match(barbaracleHome,/Rock \/ Fighting.*Fighting · Ground · Steel · Water · Grass · Psychic · Fairy/s);
assert.ok(read("index.html").includes(barbaracleHome));


// AT-350: Missions 24–25, promotion and both separately initiated Team MZ battles.
const plans2425=[["24",[530,181,663,24,130,407,545],"38,000 Ticket Points.*Drill Run against Arbok.*Thunderbolt against Gyarados.*Air Slash against Roserade and Mega Scolipede.*3,744 Pokédollars.*TM100 Gunk Shot.*Ground is neutral.*Scolipite.*Return to Hotel Z.*following morning"],["25-lida",[181,323,693,583,587,120],"Thunderbolt against Clawitzer and Staryu.*Power Gem against Emolga and Vanillish.*2,688 Pokédollars.*Clawitzer, level 46.*Vanillish, level 46.*Emolga, level 47.*Ground cannot hit it.*Staryu, level 48.*cannot Mega Evolve.*Heal and change your party first"],["25-naveen",[663,282,168,302,553,560],"Air Slash against Ariados.*Dazzling Gleam or Moonblast against Sableye, Krookodile and Mega Scrafty.*2,800 Pokédollars.*Ariados, level 48.*Sableye, level 48.*Krookodile, level 49.*Scrafty, level 50.*Fairy deals four times damage.*Scraftinite.*Rank C remains unchanged"]];
for(const [id,art,pattern] of plans2425){
  const extract=s=>s.match(new RegExp('<div class="mission-battle-plan" data-mission-battle="'+id+'">([\\s\\S]*?)<\\/div>'))?.[1];
  const plan=extract(original);assert.ok(plan,id);
  for(const s of [html,journey,read("index.html")])assert.equal(extract(s),plan,id);
  assert.deepEqual([...plan.matchAll(/src="dex-art\/(\d+)\.webp"/g)].map(m=>Number(m[1])),art);
  assert.match(plan,new RegExp(pattern,"s"));
}
const bossCtx={window:{}};runInNewContext(read("boss-guide-data.js"),bossCtx);
const correctedBarbaracle=bossCtx.window.ATLAS_ROGUE_BOSSES.find(x=>x.id==="boss-09");
assert.equal(correctedBarbaracle.type,"Rock / Fighting");
assert.equal(correctedBarbaracle.counter,"Gardevoir");
assert.equal(correctedBarbaracle.weak,"Fighting · Ground · Steel · Water · Grass · Psychic · Fairy");
assert.match(correctedBarbaracle.tactic,/Mega Barbaracle twice and summoned Rock\/Water Binacle four times/);

// AT-350: every main mission has a visible battle or story-only preparation block.
for (const n of [1,2,...Array.from({length:17},(_,i)=>26+i)]) {
 const re=new RegExp('<div class="mission-battle-plan" data-mission-battle="'+n+'">([\\s\\S]*?)<\\/div>');
 const text=original.match(re)?.[1];assert.ok(text,n);
 for(const view of [html,journey,read("index.html")])assert.equal(view.match(re)?.[1],text,n);
 for (const img of text.matchAll(/src="([^"]+)"/g)) assert.ok(existsSync(new URL("../"+img[1],import.meta.url)),img[1]);
}
assert.match(original,/Garchomp, level 53, Dragon and Ground/);
assert.match(original,/41,000 Ticket Points.*Ice Beam for Zygarde/s);
assert.match(original,/Nihil Light/);

// AT-350: training advice must not turn optional captures or online stones into story gates.
const prepBlock = n => original.match(new RegExp('data-mission-battle="' + n + '">([\\s\\S]*?)</div>'))?.[1];
assert.match(prepBlock(31), /Use the team you already have.*not need to catch an Alpha.*online Z-A Battle Club, not the postgame Infinite Z-A Royale/s);
assert.match(prepBlock(32), /Ice move your Pokémon already knows/);
assert.match(prepBlock(33), /Start with a Fighting move you already have.*Aura Sphere.*If you need a new catch.*chance spawn.*not a requirement/s);
assert.match(prepBlock(34), /Greninja.*Night Slash.*do not need Greninjite/s);

assert.match(prepBlock(34), /Tested Grass option.*Victreebel.*Energy Ball from range.*Hydro Pump to end.*Power Whip while it recovers.*level 44.*TM026 from Aymlis Park/s);

assert.match(prepBlock(35), /45,000 Ticket Points, heal up, then speak to Grisham at Nouveau Café.*Optional Dragonite setup.*Protect.*Fly.*Dragon Rush and follow with Dragon Claw.*Fly is TM043 from Side Mission 46.*Main Mission 32 awards Dragoninite/s);
assert.match(prepBlock(42), /catch is guaranteed.*save your Master Ball.*Gardevoir.*Moonblast.*Icy Wind.*TM049.*Vert Sector 2.*Ansha and Hoopa rooftop event.*Side Mission 120 untouched/s);
