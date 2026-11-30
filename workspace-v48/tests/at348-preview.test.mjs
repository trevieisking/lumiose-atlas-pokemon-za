import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {verifiedRoutes} from '../dist/dex-verified-routes.mjs';
const prior='2b7661cc4609a95bcd6a5873d0365f614dcae341';
const files=(p)=>readFileSync('dist/'+p);
test('323 original paths are unique and the fieldbook exposes both thumbnail and original',()=>{
 const register=JSON.parse(files('collectible-photo-register.json'));
 const page=files('collectible-fieldbook.html').toString();
 const entries=register.entries;
 assert.equal(entries.length,66);
 const photos=entries.flatMap(e=>e.photos);
 assert.equal(new Set(photos.map(p=>p.path)).size,323);
 for(const e of entries){assert.equal(e.atlasCoordinate,null);assert.equal(e.canonicalChecklistId,null);assert.ok(page.includes('id="'+e.id+'"'));}
 for(const p of photos){
  const b=files(p.path);assert.ok(b.length&&page.includes('src="'+p.path+'"')&&page.includes('href="'+p.path+'"'));
  if(p.sha256)assert.equal(createHash('sha256').update(b).digest('hex'),p.sha256);
 }
});
test('v47 storage, reports, map inputs and speech engine are unchanged',()=>{
 for(const p of ['atlas-read-aloud.mjs','atlas-photo-viewer.js','site-feedback.js','feedback-photo.mjs','map-items.json','atlas-explorer-data.json','atlas-collectibles-data.json','dex.json','hyperdex.json']){
  assert.deepEqual(files(p),execFileSync('git',['show',prior+':dist/'+p]),p);
 }
 assert.equal(Object.keys(verifiedRoutes).length,32);
 assert.match(verifiedRoutes[181],/Magenta Sector 9 alternative/);
 assert.match(verifiedRoutes[42],/An XL Gogoat is enough/);
});
