import {obedienceNote} from '../dist/atlas-story-obedience.mjs';
import {readFileSync, writeFileSync} from 'node:fs';
import {missions} from '../dist/data.js';
import {zones, missionSteps, missionNotes} from '../dist/atlas-data.js';
import {hyperSteps} from '../dist/hyper-route.js';

const directory = new URL('../dist/', import.meta.url);
const side = JSON.parse(readFileSync(new URL('side-guide.json', directory)));
const old = readFileSync(new URL('walkthrough.html', directory), 'utf8');
const esc = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const zpad = number => String(number).padStart(2, '0');
const stageRanges = [
  [5,1,3],[6,4,9],[7,10,16],[8,17,22],[10,23,29],[14,30,40],
  [15,41,43],[19,44,55],[20,56,69],[24,70,73],[26,74,85],
  [30,86,90],[31,91,94],[35,95,106],[38,107,116],[39,117,119]
];
const hyperRanges = [[1,121,130],[3,131,146],[6,147,150],[8,151,165],
  [9,166,174],[11,175,187],[14,188,200]];
const recommended = new Map([
  [1,'Required for Mission 5; introduces Alphas'],[2,'Required for Mission 5; Heracross trade'],
  [3,'Required for Mission 5; visit Zone 4'],[7,'Chespin gift'],[8,'Fennekin gift'],
  [9,'Froakie gift'],[17,'Guaranteed Shiny Mareep'],[22,'Choose a Kanto starter after 30 registrations'],
  [24,'Riolu trade'],[27,'Unlock fossil restoration'],[119,'Late Infinite Royale request'],
  [120,'Required to start Mega Dimension'],[188,'Unlock Special Scans'],
  [191,'Genesect Drive route'],[192,'Marshadow route'],[193,'Meltan route'],
  [200,'Requires all 199 numbered requests before it']
]);
const ranks = {4:['Y','Zach'],6:['X','Yvon'],7:['W','Xavi'],8:['V','Rintaro'],
  10:['F','Vinnie'],14:['E','Canari'],19:['D','Ivor'],24:['C','Corbeau'],
  30:['B','Jacinthe'],35:['A','Grisham']};
const orderCues = {
  3:'Daylight: learn catching in Wild Zone 1 and register five species. Next chapter: enter the night Battle Zone for your first Challenger’s Ticket.',
  5:'Complete Emma’s three required requests, then visit the newly opened Wild Zones 2–6 in numbered order. Return later for unreachable roofs. The next promotion ticket is earned at night in Mission 6.',
  10:'Night: earn the ticket and beat Vinnie for Rank F. Daylight: check Wild Zones 7–10. Then take the Slowbro, Camerupt and Victreebel boss cards (Missions 11–13) in any order; report back after all three.',
  14:'Night: secure the ticket. Then follow Naveen’s password, Canari’s contest, Tarragon’s battle and the Rank E promotion in the exact order below.',
  15:'Learn Roto-Glide, survey Wild Zones 11–13, then take the Beedrill, Hawlucha and Banette boss cards (Missions 16–18) in any order. Return to Hotel Z after all three.',
  19:'A ticket alone does not start this promotion: find Gwynn and win her battle first. Then return to Ivor for Rank D.',
  20:'Visit Wild Zones 14–15 during daylight, resolve the Mawile, Barbaracle and Ampharos boss cards (Missions 21–23), then follow Corbeau’s remaining errands. Rank C follows in Mission 24.',
  25:'Complete the Team MZ court battles, then check newly opened Wild Zones 16–17 before accepting the SBC invitation.',
  26:'Accept the SBC invitation, resolve Froslass, Altaria and Venusaur (Missions 27–29), then return to the tournament and Rank B in Mission 30.',
  30:'Check Wild Zones 18–19 during daylight. Earn the ticket at night, then prepare for Lebanne, the tournament rounds, Zygarde’s interruption and Jacinthe.',
  31:'Accept Vinnie’s three reports, take Dragonite, Tyranitar and Starmie (Missions 32–34) in any order, and report back before working toward Rank A.',
  38:'Postgame fork: start Mega Dimension from Hotel Z’s roof if installed, or continue the Infinite Royale and legendary Missions 39–42. Both paths remain available.',
  39:'Wild Zone 20 opens here. Catch and train there between repeatable night ticket runs; the 15th reward match advances the Floette story.'
};
for (const id of [4,6,7,8,24,35]) orderCues[id] = 'Daylight: catch, train and restock. Night: enter the red Battle Zone, defeat Trainers for Ticket Points and claim a Challenger’s Ticket. Heal, then follow the promotion marker.';
const unlock = value => value.replace(/Main Mission 8Register/, 'Main Mission 8; register')
  .replace(/Mission 15After Rogue Mega Evolutions appear in Main Mission 15/, 'Mission 15')
  .replace(/Mewtwonite YBegin/, 'Mewtwonite Y; begin')
  .replace(/Maion Mission/, 'Main Mission');
const quest = row => {
  const n = Number(row.number), hint = recommended.get(n);
  return `<li><a href="/side-missions.html#quest-${esc(row.number)}"><b>${esc(row.number)}</b> ${esc(row.name)}</a>${hint?`<strong class="route-pick">${esc(hint)}</strong>`:''}<small>${esc(row.location||'Follow the mission marker')} · ${esc(unlock(row.unlock))}</small>${row.solution?.length?`<details class="route-answer"><summary>Show the answer</summary><ol>${row.solution.map(step=>`<li>${esc(step)}</li>`).join('')}</ol></details>`:''}</li>`;
};
function sideStop(rows, title) {
  if (!rows.length) return '';
  return `<details class="route-quests"><summary>${esc(title)} <span>${rows.length} requests</span></summary><p>These requests appear during this chapter or after the stated prerequisite. Check each unlock line before searching; complete them on a nearby city or zone trip.</p><ol>${rows.map(quest).join('')}</ol></details>`;
}
function zoneStop(z, next) {
  return `<article class="route-zone" id="zone-${z.id}"><div><span class="route-chip">WILD ZONE ${zpad(z.id)} · ${esc(z.district.toUpperCase())}</span><h3>Visit Zone ${z.id}${next?`, then Zone ${next.id}`:''}</h3><p>It opens when Main Mission ${z.mission} begins. Follow the numbered city map, survey the available Pokémon, check the item pickups and note the Alpha target. Register a nearby Pokémon Center in person before expecting to fast travel back.</p></div><div class="route-links"><a href="/maps.html#zone-${z.id}">Close-up map and access notes</a><a href="/items.html#zone-${z.id}">Item checklist</a><a href="/alphas.html#${z.id===20?'zone-20':`zone-${z.id}`}">Alpha locations</a></div></article>`;
}
function missionCard(m) {
  const currentZones = zones.filter(z=>z.mission===m.id);
  const range = stageRanges.find(([id])=>id===m.id);
  const requests = range?side.filter(q=>Number(q.number)>=range[1]&&Number(q.number)<=range[2]):[];
  const rank = ranks[m.id];
  const next = m.id<42?`<a class="route-next" href="#mission-${m.id+1}">Next: Mission ${zpad(m.id+1)} · ${esc(missions[m.id].title)}</a>`:'<a class="route-next" href="#dlc-start">Next: Mega Dimension and remaining requests</a>';
  return `<section class="journey-stage" id="mission-${m.id}"><div class="route-heading"><span class="route-chip">MAIN MISSION ${zpad(m.id)} · ${esc(m.phase)}</span><h2>${esc(m.title)}</h2></div>${orderCues[m.id]?`<p class="route-flow"><strong>Recommended order:</strong> ${esc(orderCues[m.id])}</p>`:''}${obedienceNote(m.id)}<ol class="route-steps">${(missionSteps[m.id]||[m.route]).map(s=>`<li>${esc(s)}</li>`).join('')}</ol>${missionNotes[m.id]?.length?`<details class="route-quests route-notes" open><summary>Practical checks <span>${missionNotes[m.id].length} ${missionNotes[m.id].length===1?'note':'notes'}</span></summary><ul>${missionNotes[m.id].map(note=>`<li>${esc(note)}</li>`).join('')}</ul></details>`:''}${rank?`<p class="route-royale">${`Promotion to Rank ${rank[0]} against ${rank[1]}`}. <a href="/royale-guide.html#rank-${rank[0].toLowerCase()}">See the opponent and counter plan</a>.</p>`:''}${currentZones.length?`<div class="route-detour"><h3>Wild Zone circuit · before moving on</h3><p>These zones open at this point. Walk them in the order below for a clear next destination; the story does not require every optional catch or pickup.</p>${currentZones.map((z,i)=>zoneStop(z,currentZones[i+1])).join('')}</div>`:''}${sideStop(requests,'Side requests to check during this chapter')}<div class="route-end"><a href="/walkthrough.html#mission-${m.id}">Detailed mission card</a>${m.id===38?'<a class="route-next" href="#dlc-start">DLC branch available: meet Ansha</a>':''}${next}</div></section>`;
}
const hyper = [
  ['Hyperspace Lumiose Survey No. 1','Meet Corbeau at Hotel Z, follow Ansha and Hoopa into the first distortion, learn donuts and report the survey.'],
  ['Lebanne Arrives with a Bang!','Return to Hotel Z and resolve Lebanne’s interruption before the next survey.'],
  ['Hyperspace Lumiose Survey No. 2','Take the marked Hyperspace survey trips with Ansha and Korrina, complete their tasks and report progress.'],
  ['Le Musée et le Café','Visit Lumiose Museum first, then Café Soleil with Ansha and Korrina before returning to Hotel Z.'],
  ['A Boom from the Strategy Room','Inspect the noise in Hotel Z’s strategy room to reveal the next lead.'],
  ['Hyperspace Lumiose Survey No. 3','Use the improved detector, bring a donut suitable for each portal and finish the survey milestones.'],
  ["Naveen’s Not OK",'Follow Scrafty to Naveen’s room and find his misplaced Canari plush with Gulpin.'],
  ['Hyperspace Lumiose Survey No. 4','Investigate the Prism Tower distortion through the newly marked survey pockets.'],
  ['Hyperspace Lumiose Survey No. 5','Build the next research milestone and follow the marked lead to contain the expanding distortion.'],
  ['Mayhem at Midnight','Go to Lida’s room when she wakes the hotel and resolve the sleep-dancing scene.'],
  ['Hyperspace Lumiose Survey No. 6','Follow the final survey lead, bake Ansha’s Bad Dreams Cruller and complete the Darkrai story.'],
  ['The Greatest Gift','Start Ansha’s Rayquaza request. Complete the ruby and sapphire branches in Missions 13 and 14, then return for the emerald portal and Rayquaza.'],
  ['A Ruby-Red Legend','Follow the ruby distortion, make the Omega Old-Fashioned and complete the Groudon encounter.'],
  ['A Sapphire-Blue Legend','Follow the sapphire distortion, make the Alpha Old-Fashioned and complete the Kyogre encounter. Return to Mission 12 afterward.']
];
const hyperCards = hyper.map(([title,route],index)=>{
  const id=index+1,range=hyperRanges.find(([n])=>n===id);
  const requests=range?side.filter(q=>Number(q.number)>=range[1]&&Number(q.number)<=range[2]):[];
  return `<section class="journey-stage" id="hyper-${id}"><span class="route-chip">HYPERSPACE MISSION ${zpad(id)}</span><h2>${esc(title)}</h2><ol class="route-steps">${hyperSteps[id].map(step=>`<li>${esc(step)}</li>`).join('')}</ol><p>In repeatable distortions, check the displayed type, star rank and donut duration. Finish the listed survey tasks before reporting the research milestone.</p>${sideStop(requests,id===14?'After completing the Rayquaza route: final requests':'Side requests unlocked during or after this chapter')}<div class="route-end"><a href="/mega-dimension.html#hyper-${id}">DLC mission fieldbook</a>${id===14?'<a class="route-next" href="#hyper-12">Return to Mission 12 for Rayquaza</a>':`<a class="route-next" href="#hyper-${id+1}">Next DLC chapter</a>`}${id===12?'<a href="#finish">After Rayquaza: completion sweep</a>':''}</div></section>`;
}).join('');
const ex=side.filter(q=>String(q.number).startsWith('EX'));
const header=old.match(/<header[\s\S]*?<\/header>/)?.[0];
const footer=old.match(/<footer>[\s\S]*?<\/footer>/)?.[0];
const sharedMenu=old.match(/<aside class="guide-site-menu"[\s\S]*?<\/aside>/)?.[0] || '';
if (!header||!footer||side.length!==203||zones.length!==20||missions.length!==42||hyper.length!==14) throw Error('Guide source changed');
const assigned = new Set([120,...[...stageRanges,...hyperRanges].flatMap(([,start,end])=>Array.from({length:end-start+1},(_,i)=>start+i))]);
if (assigned.size!==200||side.some(q=>!String(q.number).startsWith('EX')&&!assigned.has(Number(q.number)))) throw Error('Side request checkpoint gap');
const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="index,follow,max-image-preview:large"><meta name="description" content="Follow Pokémon Legends: Z-A from Royale promotion through every Wild Zone, side request checkpoint, postgame and Mega Dimension chapter."><title>Complete journey route · Lumiose Atlas</title><link rel="canonical" href="https://lumiose-atlas-za-trev.chatterfriendsstreambandit.chatgpt.site/journey.html"><link rel="stylesheet" href="/guide-pages.css"><link rel="stylesheet" href="/journey.css"><link rel="icon" type="image/png" href="/favicon.png"><meta property="og:image" content="https://lumiose-atlas-za-trev.chatterfriendsstreambandit.chatgpt.site/atlas-logo.png"><meta name="twitter:card" content="summary"><link rel="stylesheet" href="/site-feedback.css"><script defer src="/site-feedback.js"></script><script defer src="/journey.js"></script><link rel="stylesheet" href="/atlas-guide-links.css"><script type="module" src="/atlas-article-links.js?v=2"></script></head><body class="guide-with-menu">${header}${sharedMenu}<main><div class="mast journey-mast"><p class="eyebrow">THE COMPLETE PLAYER ROUTE</p><h1>Never wonder where to go next.</h1><p>From the Z-A Royale to every newly opened Wild Zone, optional request, postgame encounter and Mega Dimension chapter.</p><a class="cta" href="#mission-1">Start at Mission 1</a></div><section class="lead journey-intro"><h2>Research and shiny hunting along the route</h2><p>After Mable gives you the Pokédex in Mission 3, check her research in the X menu and claim rewards as new Wild Zones open. <a href="/mable-research.html">See the full Mable reward list</a>, including the level 50 Shiny Charm. For spawn resets and Mega Dimension’s Sparkling Power, use the <a href="/shiny-hunting.html">shiny hunting guide</a>.</p></section><section class="lead journey-intro"><h2>How to use this route</h2><p>Follow each chapter’s recommended order and numbered steps. Visit the newly opened Wild Zones in daylight for catches, items and training; do the nearby requests you want; then enter the red Battle Zone at night when a chapter calls for a Challenger’s Ticket. Heal and follow the promotion marker. Rogue Mega cases can be cleared in any order, but this guide lists their boss cards numerically so you always have a next stop. A request with an extra condition may become completable later. Follow the active in-game marker when a story objective moves.</p><p><b>Travel reminder:</b> Walk to a Pokémon Center once to register it before fast travelling back. Check its map icon. The close-up maps mark search areas and access clues, not exact Pokémon or item coordinates.</p><nav class="journey-jumps" aria-label="Journey chapters"><a href="#mission-1">Arrival</a><a href="#mission-5">First zone circuit</a><a href="#mission-10">Mega Evolution</a><a href="#mission-20">Syndicate</a><a href="#mission-30">Rank B</a><a href="#mission-38">Postgame</a><a href="#dlc-start">Mega Dimension</a><a href="#finish">Completion</a></nav><label class="journey-find">Find a mission, Wild Zone or side request<input id="journey-search" type="search" placeholder="Try Zone 8, Chespin, Mission 20…" autocomplete="off"></label><p id="journey-search-help" aria-live="polite">Type to find the matching chapter; the route stays in story order.</p></section><p><a href="/walkthrough.html#rank-obedience">Check the obedience limit for each Royale rank</a>.</p><div class="journey-list">${missions.map(missionCard).join('')}</div><section class="journey-bridge" id="dlc-start"><span class="route-chip">AVAILABLE AFTER THE MAIN STORY</span><h2>Open Mega Dimension</h2><p>After the main story and Mission 38, with Mega Dimension installed, check the roof of Hotel Z for Side Mission 120, “Donuts of Unworldly Deliciousness.” Missions 39–42 and their legendary investigations are a separate postgame branch.</p><p>Meet Ansha on the roof of Hotel Z, obtain Lumiosian Butter in Magenta Sector 6, make her donut and follow her into the first distortion.</p><ul class="route-ex">${quest(side.find(q=>q.number==='120'))}</ul><p><a href="/mega-dimension.html">DLC systems and donut guide</a> · <a href="/hyperspace-maps.html">Hyperspace maps</a></p><p>The three EX requests are separate branches. Follow their listed item and story conditions; EX3 also needs the DLC Rayquaza route and the earlier EX requests.</p><ul class="route-ex">${ex.map(quest).join('')}</ul></section><div class="journey-list">${hyperCards}</div><section class="journey-bridge" id="finish"><span class="route-chip">COMPLETION / NO MISSED ROUTES</span><h2>Make your last sweep</h2><ol><li>Finish every remaining numbered side request; Side Mission 200 only opens after the previous 199.</li><li>Check <a href="/maps.html">every Wild Zone map</a> and <a href="/items.html">item checklist</a>, revisiting roofs after Holovators and Roto-Glide.</li><li>Use the <a href="/alphas.html">Alpha fieldbook</a> for fixed, rotating, fossil, HOME and DLC methods; catch Mission 40’s one-time anomalous Alphas.</li><li>Finish the <a href="/legendaries.html">legendary routes</a>, <a href="/home-connection.html">HOME rewards</a> and <a href="/rewards.html">current online gifts</a> when eligible.</li></ol><p>All 200 numbered side missions and three EX missions appear once in this route. The detailed side mission fieldbook gives their start, unlock and recorded route. The game’s own tracked objective remains the final position cue when a marker moves.</p></section><p class="source">Independent fan guide. Route order and unlock checkpoints reviewed 20 November 2026. Optional requests may have additional prerequisites shown beside their names.</p></main>${footer}</body></html>`;
writeFileSync(new URL('journey.html',directory),html);
console.log('Wrote 42 story chapters, 20 zone visits, 14 DLC chapters and 203 side/EX request links.');
