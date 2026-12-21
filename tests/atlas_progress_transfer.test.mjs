import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ids from '../atlas-progress-ids.mjs';
import {makeBackup,mergeBackup,readBackup,MAX_BACKUP_BYTES,transferPageEdition} from '../atlas-progress-transfer.mjs';
const PROGRESS = 'lumiose-atlas-reconstruction-v1';
const HOME = 'lumiose-atlas-gh-pages-home-register-v1';
const MABLE = 'lumiose-atlas-gh-pages-mable-claims-v1';
const W = ['lumiose-atlas-progress','lumiose-atlas-side-progress','lumiose-atlas-legends','lumiose-atlas-items','lumiose-atlas-screws',HOME];
const store = (initial={}) => {
  const map = new Map(Object.entries(initial).map(([k,v]) => [k,JSON.stringify(v)]));
  return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k),map};
};
const get=(s,k)=>JSON.parse(s.getItem(k));
const serialized=(s,m)=>JSON.stringify(makeBackup(s,m));
const wFixture=()=>store(Object.fromEntries(W.map((k,i)=>[k,[[42],['EX3'],['Zeraora'],['1-0'],[100],{'1':true}][i]])));
const html=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const attr=(name,field)=>new Set([...html(name).matchAll(new RegExp(field+'="([^"]+)"','g'))].map(m=>m[1]));

test('the agreed backup IDs match the rendered GitHub checklists',()=>{
  for(const [key,file,field] of [
    ['check','index.html','data-check'], ['sideCheck','index.html','data-side-check'],
    ['legendCheck','legendaries.html','data-atlas-legend'], ['pickup','items.html','data-atlas-pickup'],
    ['screw','items.html','data-atlas-screw'], ['home','home-connection.html','data-home-register'],
    ['mable','mable-research.html','data-research-level'],
  ]) assert.deepEqual(new Set(ids[key]),attr(file,field),key);
});

test('Workspace file merges all six types, retaining GitHub additions and native data',()=>{
  const source=wFixture();
  source.setItem('unrelated-private-state', '"not for export"');
  const start = [...source.map];
  const file=serialized(source,'workspace');
  assert.deepEqual(Object.values(readBackup(file)).map(x=>x.length),[1,1,1,1,1,1,0]);
  assert.doesNotMatch(file,/private/);
  const dest=store({[PROGRESS]:{check:{'1':true,'2':false},future:{keep:true}},[HOME]:{'4':true},[MABLE]:[7]});
  assert.equal(mergeBackup(dest,file),6);
  assert.deepEqual(get(dest,PROGRESS),{check:{'1':true,'2':false,'42':true},sideCheck:{EX3:true},legendCheck:{Zeraora:true},pickup:{'1-0':true},screw:{'100':true},future:{keep:true}});
  assert.deepEqual(get(dest,HOME),{'1':true,'4':true});
  assert.deepEqual(get(dest,MABLE),[7]);
  assert.equal(mergeBackup(dest,file),0);
  assert.deepEqual([...source.map],start);
});

test('GitHub origin backup includes Mable and restores to a fresh address',()=>{
  const from=store({[MABLE]:[2,50],[PROGRESS]:{check:{'5':true,'6':false}},[HOME]:{'25':true}});
  const to=store();
  assert.equal(mergeBackup(to,serialized(from,'github')),4);
  assert.deepEqual(makeBackup(to,'github'),makeBackup(from,'github'));
});

test('reject invalid, oversized, duplicate and out-of-range backups before any write',()=>{
  const file=serialized(wFixture(),'workspace');
  const bad=[file.replace('"EX3"','"EX4"'),file.replace('"EX3"','"EX3","EX3"'),
    file.replace('"EX3"','"__proto__"'),file.replace('"EX3"','25'),'bad',' '.repeat(MAX_BACKUP_BYTES+1)];
  const s=store({[PROGRESS]:{check:{'2':true}}});
  const before=[...s.map];
  for(const x of bad) assert.throws(()=>mergeBackup(s,x));
  assert.deepEqual([...s.map],before);
});

test('preserves corrupt existing storage and rolls back a simulated second write failure',()=>{
  const source=serialized(wFixture(),'workspace');
  const s=store({[PROGRESS]:{check:{'8':true}}});
  s.setItem(HOME,'{');
  assert.throws(()=>mergeBackup(s,source));
  assert.deepEqual(get(s,PROGRESS),{check:{'8':true}});
  s.removeItem(HOME);
  const original=s.setItem;
  s.setItem=(key,value)=>{if(key===HOME)throw new Error('blocked');original(key,value);};
  assert.throws(()=>mergeBackup(s,source),/prior progress was not changed/);
  assert.deepEqual(get(s,PROGRESS),{check:{'8':true}});
});

test('same-origin copies keep different missions and pickups; HOME alone does not prove the destination',()=>{
  const s=store({[W[0]]:[42],[W[3]]:['1-0'],[PROGRESS]:{check:{'1':true},pickup:{'1-1':true}},[HOME]:{'1':true}});
  const work=makeBackup(s,'workspace').progress, root=makeBackup(s,'github').progress;
  assert.deepEqual([work.check,work.pickup,work.home],[['42'],['1-0'],['1']]);
  assert.deepEqual([root.check,root.pickup,root.home],[['1'],['1-1'],['1']]);
  const file=serialized(s,'workspace');
  assert.equal(mergeBackup(s,file),2);
  assert.deepEqual(makeBackup(s,'workspace').progress,work);
  assert.deepEqual(makeBackup(s,'github').progress.check,['1','42']);
  assert.deepEqual(new Set(makeBackup(s,'github').progress.pickup),new Set(['1-0','1-1']));
  assert.equal(mergeBackup(s,file),0);
});

test('root import is blocked if the root tool is copied to the Workspace-style route',()=>{
  assert.equal(transferPageEdition('github','/lumiose-atlas-pokemon-za/progress-transfer.html'),'github');
  assert.equal(transferPageEdition('github','/lumiose-atlas-pokemon-za/workspace-v48/dist/progress-transfer.html'),null);
  assert.equal(transferPageEdition('workspace','/lumiose-atlas-pokemon-za/workspace-v48/dist/progress-transfer.html'),'workspace');
  assert.equal(transferPageEdition('unrecognised','/progress-transfer.html'),null);
});
