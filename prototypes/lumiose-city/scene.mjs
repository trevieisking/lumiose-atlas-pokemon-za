// All coordinates use the 1920×1920 Atlas map. Elevations are illustrative only.
const ring=(cx,cy,r)=>Array.from({length:8},(_,i)=>{
 const a=(22.5+i*45)*Math.PI/180;return [cx+Math.cos(a)*r,cy+Math.sin(a)*r];
});
export const sites=[
 {id:'prism-plaza',title:'Prism Tower plaza',target:[954,959],zoom:4,
  note:'Registered base outline only. This is not a reconstruction of the tower above it.',
  meshes:[{footprint:[[890,883],[1018,883],[1017,1034],[891,1034]],height:14,wall:'#5b778e',roof:'#8fb6c6'}]},
 {id:'vert-gazebo',title:'Vert Sector 6 gazebo',target:[1555,1346],zoom:10,
  note:'The octagonal footprint matches the map. The roof is modelled from the photo shape; its height is illustrative.',
  meshes:[{footprint:ring(1555,1346,11),height:14,peak:27,wall:'#86a5ad',roof:'#3695d3'}]},
];
export function meshFaces({footprint,height,peak,wall,roof}){
 const low=footprint.map(([x,y])=>[x,y,0]);
 const high=footprint.map(([x,y])=>[x,y,height]);
 const faces=high.map((p,i)=>{
  const j=(i+1)%high.length;
  return {vertices:[low[i],low[j],high[j],p],colour:wall,kind:'wall'};
 });
 if(peak!==undefined){
  const apex=[0,1].map(d=>footprint.reduce((sum,p)=>sum+p[d],0)/footprint.length).concat(peak);
  high.forEach((p,i)=>faces.push({vertices:[p,high[(i+1)%high.length],apex],colour:roof,kind:'roof'}));
 }else faces.push({vertices:high,colour:roof,kind:'roof'});
 return faces;
}
export function project([x,y,z],{target:[cx,cy],zoom,yaw,pitch},{width,height}){
 const a=yaw*Math.PI/180,b=pitch*Math.PI/180,s=zoom*Math.min(width,height)/1920;
 const dx=x-cx,dy=y-cy,across=dx*Math.cos(a)-dy*Math.sin(a), along=dx*Math.sin(a)+dy*Math.cos(a);
 return [width/2+across*s,height/2+(along*Math.cos(b)-z*Math.sin(b))*s,along*Math.sin(b)+z*Math.cos(b)];
}
export const faces=sites.flatMap(s=>s.meshes.flatMap(meshFaces));
export function projectedFaces(camera,size){
 return faces.flatMap(f=>{
  const points=f.vertices.map(v=>project(v,camera,size));
  const normal=points.reduce((n,p,i)=>{const q=points[(i+1)%points.length];return n+p[0]*q[1]-p[1]*q[0];},0);
  if(normal<=.00001)return [];
  return [{...f,points,depth:points.reduce((n,p)=>n+p[2],0)/points.length}];
 }).sort((a,b)=>a.depth-b.depth);
}
