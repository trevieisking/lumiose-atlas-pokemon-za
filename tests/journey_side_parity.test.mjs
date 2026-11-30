import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import chapters from '../journey-side-index.mjs';
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
test('the v48 chapter mapping references all 203 canonical side cards without changing IDs',()=>{
  const ids=Object.values(chapters).flat();
  const side=[...read('side-missions.html').matchAll(/data-quest-key="([^"]+)"/g)].map(x=>x[1]);
  assert.equal(side.length,203);
  assert.deepEqual(new Set(ids),new Set(side));
  assert.equal(ids.length,204);
  assert.equal(ids.filter(x=>x==='200').length,2);
  assert.deepEqual(chapters['dlc-entry'],['120','EX1','EX2','EX3']);
  assert.deepEqual(chapters['journey-mission-26'],Array.from({length:12},(_,i)=>String(i+74)));
  for(const id of Object.keys(chapters).filter(x=>x!=='dlc-entry'))assert.match(read('journey.html'),new RegExp('id="'+id+'"'));
});
test('inline journey answers read canonical public cards; cannot change saved progress or reports',()=>{
  const code=read('journey-side-requests.mjs');
  assert.match(code,/parseFromString\(await response\.text\(\),'text\/html'\)/);
  assert.match(code,/records\.size !== needed\.size/);
  assert.match(code,/side-missions\.html#quest-/);
  assert.doesNotMatch(code,/innerHTML|localStorage|sessionStorage|supabase/);
  assert.match(read('journey.js'),/import\("\.\/journey-side-requests\.mjs"\)/);
});
