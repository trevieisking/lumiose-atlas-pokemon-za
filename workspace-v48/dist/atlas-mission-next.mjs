/* Mission-local suggestions. No tracking, writes to player progress or external requests. */
const link = (href, label) => ({href, label});
const mission = n => 'walkthrough.html#mission-' + n;
const quest = n => 'side-missions.html#quest-' + n;
const dlc = n => 'mega-dimension.html#hyper-' + n;
const zone = n => link('items.html#zone-' + n, 'Check Wild Zone ' + n + ' pickups');
const map = n => link('maps.html#zone-' + n, 'Find Wild Zone ' + n + ' on the map');
const survey = link('mega-dimension.html#survey-point-routes', 'Find ways to earn Survey Points');
const donuts = link('index.html#berries', 'Open the Berry Book and doughnut planner');
const bosses = {
  9:'absol',11:'slowbro',12:'camerupt',13:'victreebel',16:'beedrill',17:'hawlucha',
  18:'banette',21:'mawile',22:'barbaracle',23:'ampharos',27:'froslass',28:'altaria',
  29:'venusaur',32:'dragonite',33:'tyranitar',34:'starmie'
};
const ranks = {4:'y',6:'x',7:'w',8:'v',10:'f',14:'e',19:'d',24:'c',30:'b',35:'a'};
const storyHelp = {
  3:[link('maps.html#zone-1','Find the Wild Zone 1 entrances')],
  15:[link('atlas-explorer.html?place=hotel-z-ladder','See the Hotel Z ladder approach')],
  19:[link('sewers.html#sewer-map','Optional detour: Main Access sewer map')],
  20:[link('collectible-fieldbook.html#bleu-8-old-building-rare-candy','Optional: Old Building Rare Candy photos'),
      link('collectible-fieldbook.html#sewers-canal-access-taunt','Optional: Canal Access Taunt photos')],
  34:[link(quest(92),'Lift still blocked? Open Side Mission 92')],
  39:[zone(20)],42:[link('boss-guide.html#zygarde-fight','See the battle strategy')]
};
const sideHelp = {
  3:[map(4)],
  8:[map(5)],
  9:[link(mission(15),'Final course locked? Find when you learn Roto-Glide')],
  12:[link('hair-beauty-guide.html#flabebe-route','Find all five Flabébé colours')],
  16:[map(2)],
  19:[link(quest(5),'Need berries for paralysis or poison? Check Side Mission 5')],
  24:[map(5)],
  17:[map(1),link('shiny-hunting.html','Optional catch: read the shiny-catching tips')],
  23:[map(1)],
  46:[map(8)],
  55:[map(10),link(quest(105),'After this shoot: check Side Mission 105’s other unlock requirement')],
  57:[link('sewers.html#main-sewers-ultra-ball','Optional pickup: locate the Ultra Ball'),
      link('sewers.html#main-sewers-waterfall','Optional pickup: locate TM Waterfall')],
  80:[link('collectible-fieldbook.html#wz15-cafe-ultimo-rooftop-earth-power','After clearing the lift: see the Earth Power rooftop route')],
  92:[link('sector-maps.html#bleu-8','Get your bearings around the Holovator')],
  105:[link(quest(55),'Missing the prerequisite? Finish Side Mission 55'),map(13),
       link(quest(115),'After this shoot: check the next request')],
  112:[link('index.html?berry-order=112#berries','Calculate what berries you still need to buy')],
  115:[link(quest(105),'Missing the prerequisite? Finish Side Mission 105'),
       link('shops.html#shop-stones','Find the Stone Emporium for the Jaw Fossil')],
  119:[link(mission(39),'Check the Infinite Z-A Royale unlock')],
  120:[donuts,link(dlc(1),'After this request: open Hyperspace Mission 1')],
  188:[survey],
  190:[link(quest(195),'After this request: check Side Mission 195')],
  195:[link(quest(190),'Need the earlier request? Open Side Mission 190')],
  EX3:[link(quest('EX1'),'Check the EX1 prerequisite'),link(quest('EX2'),'Check the EX2 prerequisite'),donuts]
};
const hyperHelp = {
  11:[survey,donuts,link(dlc(12),'After this survey: open Hyperspace Mission 12')],
  12:[link(dlc(13),'Open the ruby branch: Hyperspace Mission 13'),
      link(dlc(14),'Open the sapphire branch: Hyperspace Mission 14'),survey],
  13:[link(dlc(14),'Still need the sapphire branch? Open Mission 14'),
      link(dlc(12),'Both branches done? Return to Hyperspace Mission 12'),donuts],
  14:[link(dlc(13),'Still need the ruby branch? Open Mission 13'),
      link(dlc(12),'Both branches done? Return to Hyperspace Mission 12'),donuts]
};

export function missionSuggestions(kind,id,{refs=[],zones=[],page=''}={}){
  const n=Number(id);
  let links=[];
  if(kind==='story'&&Number.isInteger(n)&&n>=1&&n<=42){
    const prep=[...(storyHelp[n]||[])];
    if(bosses[n])prep.unshift(link('boss-guide.html#boss-'+bosses[n],'Prepare for this boss: attacks and counters'));
    if(ranks[n])prep.unshift(link('royale-guide.html#rank-'+ranks[n],'Prepare for your promotion match'));
    if(zones.length&&!prep.some(item=>item.href===zone(zones[0]).href))prep.push(zone(zones[0]));
    if(!prep.length&&refs.length)prep.push(refs[0]);
    const next=n<42?link(mission(n+1),'After this: open Main Mission '+(n+1)):null;
    links=[...prep.slice(0,next?2:3),next];
  }
  if(kind==='side'&&/^(?:[1-9]\d{0,2}|EX[1-9]\d*)$/.test(String(id))){
    const tracking=page==='index'?link(quest(id),'Open the full instructions for this request'):
      link('index.html#sidequests:quest-'+id,'Open this request in your progress tracker');
    links=[...(sideHelp[id]||refs.slice(0,1)).slice(0,2),tracking];
    if(sideHelp[id]?.length===3)links=[...sideHelp[id]];
  }
  if(kind==='hyperspace'&&Number.isInteger(n)&&n>=1&&n<=14){
    links=hyperHelp[n]||[donuts,link(dlc(n+1),'After this: open Hyperspace Mission '+(n+1))];
  }
  return [...new Map(links.filter(Boolean).map(item=>[item.href,item])).values()]
    .filter(item=>/^[a-z0-9-]+\.html(?:\?[a-z0-9=%&-]+)?(?:#[a-zA-Z0-9_:-]+)?$/.test(item.href))
    .slice(0,3);
}

export function appendMissionNext(host, mapPanel, kind, id, options){
  if(!host||host.querySelector(':scope > [data-atlas-mission-next]'))return null;
  const page=(host.ownerDocument.location?.pathname.split('/').filter(Boolean).at(-1)||'index').replace(/\.html$/i,'');
  const links=missionSuggestions(kind,id,{...options,page});
  if(!links.length)return null;
  const doc=host.ownerDocument, panel=doc.createElement('aside'), heading=doc.createElement('strong'), row=doc.createElement('div');
  panel.className='atlas-guide-links atlas-mission-next';
  panel.dataset.atlasMissionNext=kind;
  panel.setAttribute('aria-label','What’s next?');
  panel.setAttribute('data-read-aloud-skip','');
  heading.textContent='What’s next?';
  row.className='atlas-guide-link-row';
  for(const {href,label} of links){
    const a=doc.createElement('a');a.href=href;a.textContent=label;row.append(a);
  }
  panel.append(heading,row);
  if(mapPanel)mapPanel.before(panel);else host.append(panel);
  return panel;
}
