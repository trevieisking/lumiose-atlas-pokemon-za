// Native XY below were digitised from the red symbols on the in-game map itself.
// These mark the map icons, never a door, and are deliberately not matched to names.
export const centreSymbols = [[437,66],[575,241],[758,288],[437,346],[91,288],[283,406],[408,654],[224,729],[625,726]].map(([x,y])=>[x*1920/850,y*1920/850]);
export const centres = [
 ['vert','Vert','Vert Sector 8 · South Boulevard'],['bleu','Bleu','Bleu Sector 7 · South Boulevard'],
 ['vernal','Vernal','Aymlis Park · Bleu Sector 3 · Vernal Avenue'],['magenta','Magenta','Magenta Sector 8 · North Boulevard'],
 ['magenta-plaza','Magenta Plaza','Magenta Sector 1 · Estival Avenue'],['rouge','Rouge','Rouge Sector 8 · North Boulevard'],
 ['centrico','Centrico','Rouge Sector 2 · Centrico Plaza'],['jaune','Jaune','Jaune Street · North Boulevard'],
 ['hibernal','Hibernal','Hibernal Avenue · Jaune District']
];
// The gallery verifies the named pickup and its scene, not an exact map XY.
// Optional zone references frame a whole Wild Zone, without moving or placing a pin.
export const photoFinds = [
 ['wild-zone-20-prism-tower-northeast-rare-candy','Rare Candy','Wild Zone 20 · northeast tower base','ground',20,'approach.webp','Check the base of the low, mossy ledge near the tree and shrubs.'],
 ['wild-zone-20-prism-tower-southwest-full-restore','Full Restore','Wild Zone 20 · southwest tower base','ground',20,'approach.webp','Look at the bottom of the dark boulder next to the tree.'],
 ['vert-7-rare-candy-waterway','Rare Candy','Vert Sector 7 · Coulant Waterway','ground',null,'pickup-in-flower-bed.webp','Look for the flowerbed near the crossing by Café Cyclone.'],
 ['bleu-8-old-building-rare-candy','Rare Candy','Bleu Sector 8 · Old Building','indoor',null,'pickup-warehouse.webp','In Main Mission 20, check the aisle near the green chair between boxes and shelves.'],
 ['vert-6-southwest-gazebo-roof-great-ball','Great Ball','Vert Sector 6 · southwest blue gazebo','roof',null,'approach.jpg','From the rooftop southeast of the gazebo, cross to the blue dome and check its centre. The full climb from the street is not shown.'],
 ['wz15-cafe-ultimo-rooftop-earth-power','TM052 Earth Power','Wild Zone 15 · Café Ultimo','roof',15,'map-close.jpg','Use the Hibernal Avenue Holovator that reopens after Side Mission 80. Follow the roof route and the web bridge.']
];
export const sceneLabel = {ground:'Ground level',roof:'Rooftop',indoor:'Inside a building',underground:'Underground',scaffold:'Scaffolding',bridge:'Bridge'};
export const sceneHeight = {ground:0,roof:100,indoor:24,underground:-62,scaffold:60,bridge:35};
export function projectCity([x,y],z,camera,size){
 const angle=camera.yaw*Math.PI/180, pitch=camera.tilt?46*Math.PI/180:0;
 const a=Math.sin(angle),b=Math.cos(angle), dx=x-960,dy=y-960,s=Math.min(size.width,size.height)*.96/1920*camera.zoom;
 return [size.width/2+camera.x+(dx*b-dy*a)*s,size.height/2+camera.y+((dx*a+dy*b)*Math.cos(pitch)-z*Math.sin(pitch))*s];
}

// Each future approval binds the exact Atlas placement ID and XY to a reviewed
// publisher/in-game coordinate source. Do not put a generic city-map URL here.
const approvedXY = Object.freeze({});
export function isOfficialPlacement(record) {
 if(record?.eligible!==true||!Object.hasOwn(approvedXY,record.id))return false;
 const a=approvedXY[record.id];
 return Array.isArray(record.xy)&&record.xy.length===2&&record.xy[0]===a.xy[0]&&record.xy[1]===a.xy[1]
  &&record.scene===a.scene&&record.sources.some(s=>s.reference===a.source);
}

// A label is a bearing, not a polyline and not an exact collectible position.
// Fitted to four vertices of the in-game Prism Tower footprint and checked
// against the pictured roadway. Apply an independent fit to each next label.
export const registeredStreetLabels = {'Jaune Street':{
 xy:[1179,876],source:'collectible-fieldbook.html#wild-zone-20-prism-tower-northeast-rare-candy',
 image:'assets/atlas/collectibles/wild-zone-20-prism-tower-northeast-rare-candy/map-close.webp',
 note:'The in-game close-up labels this road east of Prism Tower. The label is for orientation, not a surveyed road segment.'
},'Saison Canal':{
 xy:[748,888],source:'collectible-fieldbook.html#wild-zone-20-prism-tower-southwest-full-restore',
 image:'assets/atlas/collectibles/wild-zone-20-prism-tower-southwest-full-restore/map-close.webp',
 note:'The southwest in-game close-up labels the canal west of Prism Tower. The map label is only a bearing.'
}};

// Name-to-symbol matches based on documented street references and matching
// the in-game map landmarks. The coordinates are icons, never door locations.
export const namedCentreSymbols = {
 hibernal:{icon:1,photo:'assets/atlas/collectibles/jaune-4-hibernal-pokemon-center-ultra-ball/map-neighbourhood.jpg'},
 jaune:{icon:2,photo:'assets/atlas/collectibles/jaune-4-hibernal-pokemon-center-ultra-ball/map-neighbourhood.jpg'},
 centrico:{icon:3,photo:'assets/atlas/collectibles/jaune-4-hibernal-pokemon-center-ultra-ball/map-wide.jpg'},
 magenta:{icon:4,photo:'assets/atlas/sector-streets/magenta/magenta-sector-8.png'},
 rouge:{icon:0,photo:'assets/atlas/sector-context/20261126_142840.jpg'},
 'magenta-plaza':{icon:5,photo:'assets/atlas/sector-context/20261126_151459.jpg'},
 vernal:{icon:6,photo:'assets/atlas/sector-context/20261126_160741.jpg'},
 bleu:{icon:7,photo:'assets/atlas/sector-context/20261126_160741.jpg'},
 vert:{icon:8,photo:'assets/atlas/sector-context/20261126_141757.jpg'}
};

// Orientation geometry only. Footprint measured on the Atlas map image;
// eaves and apex heights are illustrative (map-scale units, not game heights).
export const gazebos = {
  'vert-6-southwest-gazebo-roof-great-ball':{xy:[1555,1346],radius:11,roof:27,eaves:14}
 };
