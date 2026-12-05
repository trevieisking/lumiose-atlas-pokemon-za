import fs from 'node:fs';
import assert from 'node:assert/strict';
import {centreSymbols,centres,photoFinds,projectCity,sceneHeight,isOfficialPlacement,registeredStreetLabels,namedCentreSymbols} from '../workspace-v48/dist/lumiose-3d-data.mjs';
const dir=process.argv[2], read=p=>fs.readFileSync(dir+'/'+p,'utf8');
const refs=JSON.parse(read('atlas-explorer-data.json'));
assert.equal(refs.sectors.length,48); assert.equal(refs.holovators.length,21);
assert.equal(centreSymbols.length,9); assert.equal(centres.length,9);
for(const [id] of centres)assert.ok(read('game-content.html').includes('id="center-'+id+'"'),id);
for(const [id,,,scene,,name] of photoFinds) {
 assert.ok(read('collectible-fieldbook.html').includes('id="'+id+'"'),id);
 assert.ok(fs.existsSync(dir+'/assets/atlas/collectibles/'+id+'/'+name),name);
 assert.ok(scene in sceneHeight,scene);
}
const size={width:390,height:420},cam={x:0,y:0,zoom:1,yaw:0,tilt:true};
assert.ok(projectCity([960,960],sceneHeight.roof,cam,size)[1]<210);
assert.ok(projectCity([960,960],sceneHeight.underground,cam,size)[1]>210);
assert.deepEqual(projectCity([960,960],100,{...cam,tilt:false},size),[195,210]);
assert.equal(isOfficialPlacement({id:'item:20-66',eligible:true,xy:[1,1],scene:'ground',sources:[]}),false);
assert.ok(fs.existsSync(dir+'/'+registeredStreetLabels['Jaune Street'].image));
assert.equal(new Set(Object.values(namedCentreSymbols).map(x=>x.icon)).size,4);
for(const {icon,photo} of Object.values(namedCentreSymbols)){assert.ok(centreSymbols[icon]);if(photo)assert.ok(fs.existsSync(dir+'/'+photo),photo);}
console.log('48 sectors, 21 approach records, 9 center icons and 5 evidence routes; floor projection passed.');
