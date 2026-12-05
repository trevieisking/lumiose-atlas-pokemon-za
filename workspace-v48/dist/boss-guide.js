import {bosses} from './data.js';
// Counter, move, arena tell, and safe response in the same order as the story boss index.
const STORY=[
 ['AZ’s Lucario','Aura Sphere + Rock Smash','A broad Dark Pulse blooms around Absol.','Use the Lucario lent to you for this fight. Attack to release Mega Power, collect the orbs and Mega Evolve Lucario. Leave the large Dark Pulse circle before it hits, then use Fighting moves during Absol’s recovery.'],
 ['Pikachu','Thunder Shock → Thunderbolt','Slowbro hops between positions and casts whirlpools.','Circle the edge of the island, dodge the splash, and fire Electric moves while Slowbro settles. Grass also hits its Water side.'],
 ['Gyarados','Waterfall','Camerupt scatters volcanic rocks before a chained detonation.','Reach the rooftop first. Move to clear floor as the rocks land, then exploit its 4× Water weakness after the blast. Croconaw’s Aqua Jet works if you chose Totodile.'],
 ['Fletchinder','Flame Wheel','Poison pools linger where Victreebel’s Sludge Bomb lands.','Avoid the pools and the close Power Whip. Attack from a clean side of the arena; Psychic coverage works too.'],
 ['Talonflame','Flame Wheel → Flare Blitz','Beedrill calls in Kakuna and winds up a stream of homing pins.','Keep moving through the volley and ignore the decoys when safe. Fire or Flying damage catches its short recovery.'],
 ['Manectric','Spark → Thunderbolt','Hawlucha rises before a large Flying Press shockwave.','Run out of the landing circle, then strike with Electric. A Fairy move from Gardevoir is a good backup.'],
 ['Absol','Night Slash','Banette produces Double Team decoys and rushes with Shadow Claw.','Find the real target between casts; do not spend the whole move cycle on copies. Dark attacks punish its Ghost typing.'],
 ['Camerupt','Earth Power','Mawile chases up close and later throws exploding energy into the arena.','Keep the Trainer mobile until the volley ends. Ground or Fire is super effective against its Steel/Fairy form.'],
 ['Gardevoir','Psychic / Dazzling Gleam','Barbaracle can summon Binacle before a charging Close Combat sequence.','Clear room to dodge the charge. Grass hits Mega Barbaracle twice and summoned Rock/Water Binacle four times; dodge the punch barrage and beam.'],
 ['Gardevoir','Moonblast','Ampharos charges Discharge, leaving dangerous electric patches.','Retreat during the glow, wait for a clean patch, then use Fairy or Ground. Dragon attacks are riskier against its Dragon moves.'],
 ['Absol','Night Slash','Froslass drops large icicles before Blizzard.','Once the large icicles stop falling and stick in the ground, get behind a standing icicle to shelter from Blizzard. Use Night Slash when it ends.'],
 ['Skarmory','Steel Wing','Altaria’s giant Twister sends smaller cyclones outward.','Dodge across the gaps between cyclones. Its Mega form is Dragon/Fairy: Steel is strong, and Dragon does no damage. Skarmory is available after Zone 17 opens.'],
 ['Talonflame','Flare Blitz','Venusaur lays a thorn field and then charges Solar Beam.','Clear thorns with Fire or Flying attacks, move out of the beam line and hit its Grass/Poison form from range.'],
 ['Abomasnow','Ice Beam → Blizzard','Dragonite chains Hurricane, stray lightning and a later central Hyper Beam.','Ice strikes its Dragon/Flying typing for 4×. Preserve stamina for the beam warning; dodge before casting.'],
 ['Machoke','Brick Break','Tyranitar throws lines of Stone Edge, widening the pattern later.','Run across the line rather than along it. Fighting hits Rock/Dark for 4×; commit after the stone wave passes. Machop is found in Zone 8.'],
 ['Manectric','Thunderbolt','Starmie glows purple, rushes repeatedly and finishes with Hydro Pump.','Dodge sideways through each dash. Return Electric or Dark damage after the final water blast.']
];
const DLC=[
 ['Mega Absol Z',359,'Dark / Ghost','Fairy','Gardevoir','Moonblast','Watch for repeated Shadow Claw waves; Fighting does no damage to the Ghost half.'],
 ['Mega Staraptor',398,'Fighting / Flying','Electric · Ice · Fairy','Manectric','Thunderbolt','Move sideways when it dives, then counter after the slash across the arena.'],
 ['Mega Tatsugiri',978,'Dragon / Water','Fairy · Dragon','Gardevoir','Moonblast','Avoid the falling blobs and its Surf lane. Electric and Grass are neutral against Dragon/Water.'],
 ['Mega Meowstic',678,'Psychic','Bug · Ghost · Dark','Absol','Night Slash','Get behind its barrier and land several hits before it explodes.'],
 ['Mega Heatran',485,'Fire / Steel','Ground ×4 · Water · Fighting','Garchomp','Earthquake','Prioritise Ground damage. Sprint sideways when Heatran fires its tracking beam. Below half health the beam turns faster, so be ready to dodge-roll. Dodge through the gaps between the fiery boulders. Keep enough range to dodge the close-range attack, then strike when you have an opening.'],
 ['Mega Darkrai',491,'Dark','Fighting · Bug · Fairy','Gardevoir','Moonblast','Two phases. Cure drowsiness and look for the safe gaps in the falling energy.'],
 ['Primal Groudon',383,'Ground / Fire','Ground','Garchomp','Earthquake','Two phases. Water stops working in the Primal phase; follow the safe patch as lava shifts.'],
 ['Primal Kyogre',382,'Water','Electric · Grass','Manectric','Thunderbolt','Two phases. Dodge the rotating Origin Pulse beams; Fire stops working in the Primal phase.'],
 ['Mega Rayquaza',384,'Dragon / Flying','Ice · Fairy · Dragon','Gardevoir','Moonblast','Two phases. Its Mega form changes the usual Flying weakness; strike the summoned twister and avoid Meteor Beam.'],
 ['Mega Zeraora',807,'Electric','Ground','Garchomp','Earthquake','Dodge the first three Plasma Fists; the later zigzag pattern needs a longer sideways route.']
];
const LEGEND=[
 ['Zygarde Complete',718,'Dragon / Ground','Ice ×4 · Fairy · Dragon','Abomasnow','Ice Beam','The 10%, 50% and Complete phases change the arena. Watch the ground for the large Core Enforcer pattern, move into the gaps and resume Ice damage after it passes.'],
 ['Rogue Mega Rush',0,'Boss gauntlet','Team coverage','Gardevoir + Manectric + Lucario','Moonblast + Thunderbolt + Close Combat','After the DLC Rogue encounters, prepare a balanced six-Pokémon party. The Rush chains the bosses in order; conserve the limited full-team heals and use items deliberately.']
];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function card({name,dex,type,weak,where,pokemon,move,tell,plan,id,extra=''}){
 return `<article class="strategy-boss" id="${id}"><div class="boss-top"><img loading="lazy" src="dex-art/${dex||359}.webp" alt="${esc(dex?name.replace(/^(Rogue )?Mega |^Primal /,'').replace(/ Z$/,'')+' species portrait':'Absol species portrait')}"><div><span class="eyebrow">${esc(where)}</span><h3>${esc(name)}</h3><span class="boss-type">${esc(type)}</span></div></div><div class="boss-answer"><div><small>BEST EXAMPLE</small><b>${esc(pokemon)}</b></div><div><small>MOVE PLAN</small><b>${esc(move)}</b></div></div><p><b>Weak to:</b> ${esc(weak)}</p><p><b>Watch for:</b> ${esc(tell)}</p><p class="boss-plan">${esc(plan)}</p>${extra}<small class="species-note">Species portrait · the battle form can look different.</small></article>`
}
document.querySelector('#bossCards').innerHTML=bosses.map((b,i)=>card({name:`Rogue Mega ${b.name}`,dex:b.dex,type:b.type,weak:b.weak,where:b.where,pokemon:STORY[i][0],move:STORY[i][1],tell:STORY[i][2],plan:STORY[i][3],id:`boss-${b.name.toLowerCase()}`})).join('');
document.querySelector('#dlcCards').innerHTML=DLC.map(([name,dex,type,weak,pokemon,move,plan],i)=>card({name,dex,type,weak,where:'MEGA DIMENSION / HYPERSPACE',pokemon,move,tell:dex===485?'The tracking beam turns faster below half health.':'The charged attack changes the safe part of the arena.',plan,id:`dlc-${i+1}`,extra:dex===485?`<p>${esc("Trev’s tested setup: Equip Zygardite and set Core Enforcer. When Zygarde reaches half HP or less in battle, it becomes Complete Forme. Mega Evolve once the gauge is ready to turn Core Enforcer into Nihil Light. Trev won with Nihil Light, Thousand Waves, Thousand Arrows and Stone Edge. Ground is still your best type matchup against Heatran.")}</p><p><a href="#nihil-light">Nihil Light setup</a> · <a href="mega-dimension.html#hyper-9">Hyperspace Mission 9 walkthrough</a> · <a href="maps.html#zone-9">View Wild Zone 9 map</a></p>`:''})).join('');
document.querySelector('#legendCards').innerHTML=LEGEND.map(([name,dex,type,weak,pokemon,move,plan],i)=>card({name,dex,type,weak,where:i?'ULTIMATE CHALLENGE':'POSTGAME / LEGENDARY',pokemon,move,tell:'The phase transition changes its attack pattern.',plan,id:`final-${i+1}`})).join('');

if (document.querySelector('#final-1')) document.querySelector('#final-1').insertAdjacentHTML('beforeend','<p><a class="small-cta" href="#zygarde-fight">Full Zygarde battle plan</a></p>');
