import assert from 'node:assert/strict';
import {sites,faces,project,projectedFaces} from './scene.mjs';
assert.equal(sites.length,2);
assert.equal(faces.length,21);
for (const size of [{width:393,height:440},{width:1056,height:515}]){
 const target=sites[1].target,c={target,zoom:10,yaw:0,pitch:52};
 const ground=[...target,0],roof=[...target,27];
 assert.ok(project(roof,c,size)[1]<project(ground,c,size)[1]);
 const flat={...c,pitch:0};
 assert.equal(project(roof,flat,size)[1],project(ground,flat,size)[1]);
 assert.ok(projectedFaces(flat,size).every(f=>f.kind==='roof'));
 for(const yaw of [0,45,90,180,270]){
  const shown=projectedFaces({...c,yaw},size);
  assert.ok(shown.some(f=>f.kind==='wall'));
  assert.ok(shown.some(f=>f.kind==='roof'));
  assert.ok(shown.every((f,i)=>!i||f.depth>=shown[i-1].depth));
 }
}
console.log('Two independent meshes, elevation, back-face filtering, depth and camera rotation passed.');
