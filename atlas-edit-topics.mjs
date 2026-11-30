export default [
  {id:'mission',label:'Main missions',view:'walkthrough.html',edit:'src/sections/walkthrough.html',related:['walkthrough.html','journey.html']},
  {id:'side',label:'Side and EX missions',view:'side-missions.html',edit:'src/sections/sidequests.html',related:['side-missions.html']},
  {id:'dex',label:'Pokédex and catch routes',view:'index.html#pokedex',edit:'src/sections/pokedex.html',related:['dex-matchups.js']},
  {id:'maps',label:'Sector maps and access',view:'sector-maps.html',edit:'sector-maps.html',related:['atlas-area-evidence.json']},
  {id:'items',label:'Items and Colorful Screws',view:'items.html',edit:'items-data.js',related:['src/sections/items.html']},
  {id:'photos',label:'Collectible photo fieldbook',view:'collectible-fieldbook.html',edit:'docs/field-guides/collectible-locations.md',related:['docs/field-guides/collectible-photo-register.json']},
  {id:'hyperspace',label:'Mega Dimension',view:'mega-dimension.html',edit:'src/sections/dimension.html',related:['mega-dimension.html']},
  {id:'city',label:'Shops and city life',view:'game-content.html',edit:'game-content.html',related:['shops.html']},
];
