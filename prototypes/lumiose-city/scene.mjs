// All coordinates use the 1920×1920 Atlas map. Elevations are illustrative only.
const edgeBlock=(footprint,height,wall,roof)=>({footprint,height,wall,roof});
const ring=(cx,cy,r)=>Array.from({length:8},(_,i)=>{
 const a=(22.5+i*45)*Math.PI/180;return [cx+Math.cos(a)*r,cy+Math.sin(a)*r];
});
export const sites=[
 {id:'prism-plaza',title:'Prism Tower plaza',target:[954,959],zoom:4,
  note:'Endgame map control only: the base outline does not establish the shape of the standing tower.',
  meshes:[{footprint:[[890,883],[1018,883],[1017,1034],[891,1034]],height:14,wall:'#5b778e',roof:'#8fb6c6'}]},
 {id:'vert-gazebo',title:'Vert Sector 6 gazebo',target:[1555,1346],zoom:10,
  note:'The octagonal footprint matches the map. The roof is modelled from the photo shape; its height is illustrative.',
  meshes:[{footprint:ring(1555,1346,11),height:14,peak:27,wall:'#86a5ad',roof:'#3695d3'}]},
 {id:'centrico-east-block',title:'Centrico east block',target:[1194,943],zoom:7.4,
  note:'Endgame orientation model. The Jaune Sector 2 roof outlines and courtyard come from map screenshots; roof heights, colours and walls are schematic. No doors, courtyard access, or routes are shown.',
  // Boundaries digitised on the native map and matched to the owner close-up. These
  // are roof-outline sections, not a claim about property divisions or entrances.
  meshes:[
   edgeBlock([[1155,918],[1184,907],[1189,920],[1177,959],[1159,954]],22,'#765c59','#e6a47c'),
   edgeBlock([[1184,900],[1212,890],[1219,911],[1189,921]],26,'#785b53','#e7bd8e'),
   edgeBlock([[1211,885],[1229,878],[1244,921],[1227,934],[1218,910]],28,'#7d6255','#edba87'),
   edgeBlock([[1227,934],[1244,921],[1257,927],[1239,981],[1215,975]],28,'#7d6255','#edba87'),
   edgeBlock([[1182,944],[1219,956],[1215,970],[1178,958]],17,'#866251','#f0ce9a'),
  ],
  references:[
   {label:'Jaune Street',line:[[1117,896],[1182,873],[1262,845]],anchor:[1170,865],colour:'#f4dcae'},
   {label:'Saison-Canalside',line:[[1139,969],[1186,984],[1263,1009]],anchor:[1205,995],colour:'#f4dcae'},
   {label:'Saison Canal',line:[[1137,1007],[1184,1022],[1256,1046]],anchor:[1189,1040],colour:'#79d6ed'},
  ]},
 {id:'rouge-street-north',title:'Rouge Street north',target:[978,280],zoom:4.7,
  note:'Rouge Street runs from North Boulevard to the north edge of Rouge Plaza, west of Dormez Bien Cemetery. This is a map reference, not a verified walking route.',
  meshes:[],
  references:[
   {label:'Rouge Street',line:[[954,107],[955,453]],anchor:[952,246],colour:'#f4dcae'},
  ]},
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
export const siteFor=id=>sites.find(site=>site.id===id)??sites[0];
export const cameraFor=site=>({target:[...site.target],zoom:site.zoom,yaw:0,pitch:52});
export const siteFaces=site=>site.meshes.flatMap(meshFaces);
export const faces=sites.flatMap(siteFaces);
export function projectedFaces(camera,size,sourceFaces=faces){
 return sourceFaces.flatMap(f=>{
  const points=f.vertices.map(v=>project(v,camera,size));
  const normal=points.reduce((n,p,i)=>{const q=points[(i+1)%points.length];return n+p[0]*q[1]-p[1]*q[0];},0);
  if(normal<=.00001)return [];
  return [{...f,points,depth:points.reduce((n,p)=>n+p[2],0)/points.length}];
 });
}

function edge(a,b,x,y){
 return (b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);
}
export function rasterizeFaces(shown,width,height,depth,rgba){
 depth.fill(-Infinity);
 rgba.fill(0);
 for(const f of shown){
  const colour=Number.parseInt(f.colour.slice(1),16);
  const light=f.kind==='wall'?.76:1;
  const red=(colour>>16)*light,blue=(colour&255)*light,green=((colour>>8)&255)*light;
  for(let i=1;i<f.points.length-1;i++){
   const [a,b,c]=[f.points[0],f.points[i],f.points[i+1]];
   const area=edge(a,b,c[0],c[1]);
   if(Math.abs(area)<1e-7)continue;
   const x0=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0])-.5));
   const x1=Math.min(width-1,Math.floor(Math.max(a[0],b[0],c[0])-.5));
   const y0=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1])-.5));
   const y1=Math.min(height-1,Math.floor(Math.max(a[1],b[1],c[1])-.5));
   if(x0>x1||y0>y1)continue;
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const u=edge(b,c,x+.5,y+.5)/area,v=edge(c,a,x+.5,y+.5)/area,w=1-u-v;
    if(Math.min(u,v,w)<-1e-7)continue;
    const z=a[2]*u+b[2]*v+c[2]*w, index=y*width+x;
    if(z<=depth[index]+.0001)continue;
    depth[index]=z;
    const offset=index*4;
    rgba[offset]=red;rgba[offset+1]=green;rgba[offset+2]=blue;rgba[offset+3]=255;
   }
  }
 }
}
