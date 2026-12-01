// Checked against the Main Access encounter tables, not the separate canal
// entrance. These are encounter ranges, not guaranteed Alpha or story catches.
export const mainSewerEncounterSource = 'https://www.serebii.net/pokearth/lumiosecity/thesewers-mainaccess.shtml#spawns';
export const mainSewerEncounters = Object.freeze([
  {name:'Gastly', national:92, ordinary:'34–36', alpha:'45–47'},
  {name:'Haunter', national:93, ordinary:'36–38', alpha:'47–49'},
  {name:'Patrat', national:504, ordinary:'34–35', alpha:'45–46'},
  {name:'Scraggy', national:559, ordinary:'34–37', alpha:'45–48', direction:'Search the southeastern tunnels.'},
  {name:'Litwick', national:607, ordinary:'34–37', alpha:'45–48', direction:'Search the southern tunnels.'},
  {name:'Inkay', national:686, ordinary:'35–37', alpha:'46–48'},
  {name:'Skrelp', national:690, ordinary:'34–36', alpha:'45–47', direction:'Search beside the water in the southern and northwestern passages.'},
  {name:'Dragalge', national:691, ordinary:'48–49', alpha:'58–59'},
  {name:'Goomy', national:704, ordinary:'36–37', alpha:'47–48', direction:'Start Side Mission 57 to reach the far-west room and search by the water. You do not need to wait for outdoor rain.'},
  {name:'Klefki', national:707, ordinary:'35–37', alpha:'46–48', direction:'The Lv. 40 Klefki you catch during Main Mission 19 is separate from the wild encounters below.'},
  {name:'Noibat', national:714, ordinary:'34–37', alpha:'45–48', direction:'Try at night if none appear; the level table does not give conditions for each slot.'}
]);

const byNational = new Map(mainSewerEncounters.map(route=>[route.national,route]));

export function mainSewerDexMarkup(national) {
  const route = byNational.get(national);
  if (!route) return '';
  const range = national===704 ? '' : ` Ordinary Lv. ${route.ordinary}; chance Alpha Lv. ${route.alpha}.`;
  return `<section class="dex-capture-guide" data-dex-sewer-route aria-label="Main Access sewer route"><b>Main Access sewers</b><p>${route.direction||'Look in the larger Bleu District sewer network, not the separate canal branch.'}${range} The guide map shows the layout and pickups, not exact Pokémon spawn pins.</p><div class="dex-location-links"><a href="sewers.html#encounters">Sewer map and Pokémon</a><a href="walkthrough.html#mission-19">Main Mission 19</a><a href="side-missions.html#quest-57">Return via Side Mission 57</a><a href="${mainSewerEncounterSource}">Encounter table</a></div></section>`;
}
