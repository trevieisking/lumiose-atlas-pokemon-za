import assert from 'node:assert/strict';
import {sites,faces,siteFor,cameraFor,siteFaces,project,projectedFaces,meshFaces,rasterizeFaces} from './scene.mjs';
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
 }
}
console.log('Two independent meshes, elevation, back-face filtering, depth and camera rotation passed.');

// At (980,997), B is nearer even though A has the higher mean face depth.
// Deliberately test both draw orders, plus a transparent pixel outside the roofs.
const overlap=[
 {footprint:[[-40,0],[40,0],[480,900],[400,900]],height:10,wall:'#101010',roof:'#aa0000'},
 {footprint:[[-40,240],[40,240],[40,260],[-40,260]],height:150,wall:'#101010',roof:'#00bb00'},
];
const dims={width:1920,height:1920}, view={target:[0,0],zoom:1,yaw:0,pitch:52};
const roofs=projectedFaces(view,dims,overlap.flatMap(meshFaces)).filter(f=>f.kind==='roof');
assert.equal(roofs.length,2);assert.ok(roofs[0].depth>roofs[1].depth);
const plane=new Float32Array(dims.width*dims.height), pixels=new Uint8ClampedArray(plane.length*4);
for(const order of [roofs,[...roofs].reverse()]){
 rasterizeFaces(order,dims.width,dims.height,plane,pixels);
 const ix=997*dims.width+980;
 assert.deepEqual([...pixels.subarray(ix*4,ix*4+4)],[0,187,0,255]);
 assert.ok(plane[ix]>290&&plane[ix]<294);
 assert.equal(pixels[3],0);
}
console.log('The nearer overlapping roof wins per pixel in either draw order.');

const [plaza,gazebo]=sites;
assert.equal(siteFor(null),plaza);
assert.equal(siteFor('unknown'),plaza);
assert.equal(siteFor('vert-gazebo'),gazebo);
assert.notEqual(cameraFor(gazebo).target,gazebo.target);
assert.deepEqual(cameraFor(gazebo),{target:[1555,1346],zoom:10,yaw:0,pitch:52});
// Scope the geometry, not merely the focus. At minimum zoom both sites would be visible otherwise.
const overview={...cameraFor(plaza),zoom:.9}, small={width:393,height:380};
assert.ok(projectedFaces(overview,small).some(f=>f.colour==='#3695d3'));
assert.equal(siteFaces(plaza).length,5);
assert.equal(siteFaces(gazebo).length,16);
assert.equal(projectedFaces(overview,small,siteFaces(plaza)).some(f=>f.colour==='#3695d3'),false);
assert.equal(projectedFaces(overview,small,siteFaces(gazebo)).some(f=>f.colour==='#8fb6c6'),false);
console.log('Landmark isolation, safe deep-link fallback and fresh camera defaults passed.');
