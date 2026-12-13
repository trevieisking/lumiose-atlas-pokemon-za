import assert from 'node:assert/strict';
import {sites,faces,siteFor,cameraFor,siteFaces,project,projectedFaces,meshFaces,rasterizeFaces} from './scene.mjs';
assert.equal(sites.length,4);
assert.equal(faces.length,49);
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
console.log('Separate scene geometry, elevation, back-face filtering, depth and camera rotation passed.');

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

const block=siteFor('centrico-east-block');
assert.equal(block.meshes.length,5);
assert.equal(block.references.length,3);
assert.ok(block.references.every(r=>!('route' in r)&&r.line.length>=2));
const isConvex=a=>a.every(([x,y],i)=>{
 const [x2,y2]=a[(i+1)%a.length], [x3,y3]=a[(i+2)%a.length];
 return (x2-x)*(y3-y2)-(y2-y)*(x3-x2)>=-1e-9;
});
assert.ok(block.meshes.every(m=>isConvex(m.footprint)));
const inPoly=([x,y],poly)=>poly.reduce((inside,[a,b],i)=>{
 const [c,d]=poly[(i+1)%poly.length];
 return ((b>y)!==(d>y))&&(x<(c-a)*(y-b)/(d-b)+a)?!inside:inside;
},false);
assert.equal(block.meshes.some(m=>inPoly([1207,935],m.footprint)),false,'mapped courtyard stays open');
for(const yaw of [0,30,90,180,270]){
 const result=projectedFaces({...cameraFor(block),yaw},{width:378,height:380},siteFaces(block));
 assert.equal(result.filter(f=>f.kind==='roof').length,5);
 assert.ok(result.some(f=>f.kind==='wall'));
 assert.ok(result.every(f=>!['#3695d3','#8fb6c6'].includes(f.colour)));
}
console.log('Centrico: five isolated roof sections, open central map courtyard and three non-routing references passed.');

const rouge=siteFor('rouge-street-north');
assert.deepEqual(rouge.meshes,[], 'street-only reference does not infer building or roof geometry');
assert.deepEqual(rouge.references.map(r=>r.label),['Rouge Street']);
assert.deepEqual(rouge.references[0].line,[[954,107],[955,453]]);
assert.equal(siteFaces(rouge).length,0);
assert.ok(rouge.references.every(r=>!('route' in r)));
console.log('Rouge Street is an isolated ground reference, without roofs, pins or routes.');
