import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import * as scene from './scene.mjs';

const html=await readFile(new URL('./index.html',import.meta.url),'utf8');
const [,entry]=html.match(/<script type="module">\n([\s\S]+?)<\/script>/);
const source=entry.replace(/^import [^;]+;\n/,'');
class Element{
 constructor(dataset={},textContent=''){this.dataset=dataset;this.textContent=textContent;this.attributes=new Map();this.events=new Map();}
 setAttribute(key,value){this.attributes.set(key,value);}
 addEventListener(type,callback){this.events.set(type,callback);}
 fire(type,event={}){this.events.get(type)?.(event);}
}
function harness(width,height,href){
 const landmarkButtons=scene.sites.map(({id})=>new Element({site:id}));
 const cameraButtons=['left','right','in','out','tilt','reset'].map(camera=>new Element({camera}));
 const note=new Element(),blockEvidence=new Element(),rougeEvidence=new Element();
 const canvas=new Element();
 canvas.getBoundingClientRect=()=>({width,height});canvas.setPointerCapture=()=>{};
 let draws=0,groundDraws=0,paint,labels=[];
 const ctx={setTransform(){},clearRect(){labels=[];},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillRect(){},fillText(s){labels.push(s);},measureText(s){return {width:s.length*7};},save(){},transform(){},restore(){},drawImage(source){if(source instanceof Img)groundDraws++;else draws++;}};
 canvas.getContext=()=>ctx;
 const overlay={getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(image){paint=image.data.slice();}})};
 const window=new Element();window.devicePixelRatio=2;
 const location={href};let cursor=0;
 const urls=[href];const history={pushState(_state,_unused,url){urls.splice(cursor+1,Infinity,String(url));location.href=urls[++cursor];}};
 const document={querySelector(selector){
  if(selector==='canvas')return canvas;
  if(selector==='#evidence')return note;
  if(selector==='#block-evidence')return blockEvidence;
  if(selector==='#rouge-evidence')return rougeEvidence;
  if(selector==='[data-camera="tilt"]')return cameraButtons[4];
  throw new Error(selector);
 },querySelectorAll(selector){switch(selector){case '[data-site]':return landmarkButtons;case '[data-camera]':return cameraButtons;default:throw new Error(selector);}},createElement(){return overlay;}};
 class Img extends Element{complete=true;naturalWidth=1920;}
 class ResizeObserver{constructor(cb){this.cb=cb;}observe(){this.cb();}}
 vm.runInNewContext(source,{...scene,window,document,location,history,URL,Image:Img,ResizeObserver,Float32Array});
 return {canvas,note,blockEvidence,rougeEvidence,labels:()=>labels,location,camera:(id)=>cameraButtons.find(b=>b.dataset.camera===id),
  landmark:(id)=>landmarkButtons.find(b=>b.dataset.site===id),pixel:()=>paint,
  count:()=>draws,ground:()=>groundDraws,pop(step){location.href=urls[cursor+=step];window.fire('popstate');}};
}
function colourCount(bytes,r,g,b){
 let count=0;
 for(let i=0;i<bytes.length;i+=4)if(bytes[i]===r&&bytes[i+1]===g&&bytes[i+2]===b&&bytes[i+3]===255)count++;
 return count;
}
const gazebo='vert-gazebo',plaza='prism-plaza',base='https://example.test/prototypes/lumiose-city/';
for(const [w,h] of [[393,440],[1056,515]]){
 const t=harness(w,h,base+'?site=vert-gazebo&review=1#view');
 assert.ok(t.ground()>0);
 assert.equal(t.canvas.dataset.landmark,gazebo);
 assert.equal(t.landmark(gazebo).attributes.get('aria-pressed'),'true');
 assert.match(t.note.textContent,/octagonal footprint/);
 assert.equal(t.blockEvidence.hidden,true);
 const standard=t.pixel();
 assert.ok(colourCount(standard,54,149,211)>0);
 t.camera('tilt').fire('click');
 t.camera('right').fire('click');
 t.camera('in').fire('click');
 assert.equal(t.camera('tilt').attributes.get('aria-pressed'),'false');
 assert.notDeepEqual(t.pixel(),standard);
 t.camera('reset').fire('click');
 assert.equal(t.camera('tilt').attributes.get('aria-pressed'),'true');
 assert.deepEqual(t.pixel(),standard);
 t.canvas.fire('pointerdown',{pointerId:1,clientX:100});
 t.canvas.fire('pointermove',{pointerId:1,clientX:185});
 t.canvas.fire('pointerup',{pointerId:1});
 assert.notDeepEqual(t.pixel(),standard);
 t.landmark(plaza).fire('click');
 assert.equal(t.location.href,base+'?site=prism-plaza&review=1#view');
 assert.equal(t.canvas.dataset.landmark,plaza);
 assert.equal(t.landmark(gazebo).attributes.get('aria-pressed'),'false');
 assert.match(t.note.textContent,/Endgame/);
 for(let i=0;i<16;i++)t.camera('out').fire('click');
 assert.equal(colourCount(t.pixel(),54,149,211),0);
 assert.ok(colourCount(t.pixel(),143,182,198)>0);
 t.pop(-1);assert.equal(t.canvas.dataset.landmark,gazebo);assert.deepEqual(t.pixel(),standard);
 t.pop(1);assert.equal(t.canvas.dataset.landmark,plaza);
 t.landmark('centrico-east-block').fire('click');
 assert.equal(t.canvas.dataset.landmark,'centrico-east-block');
 assert.equal(t.blockEvidence.hidden,false);
 assert.match(t.note.textContent,/schematic/);
 assert.ok(t.labels().includes('Jaune Street'));
 assert.ok(t.labels().includes('Saison Canal'));
 assert.ok(colourCount(t.pixel(),230,164,124)>0);
 assert.equal(colourCount(t.pixel(),54,149,211),0);
 for(let i=0;i<12;i++)t.camera('out').fire('click');
 assert.equal(t.labels().length,0);
 t.landmark('rouge-street-north').fire('click');
 assert.equal(t.canvas.dataset.landmark,'rouge-street-north');
 assert.equal(t.location.href,base+'?site=rouge-street-north&review=1#view');
 assert.equal(t.rougeEvidence.hidden,false);
 assert.equal(t.blockEvidence.hidden,true);
 assert.match(t.note.textContent,/not a verified walking route/);
 assert.deepEqual(t.labels(),['Rouge Street']);
 assert.equal(t.pixel().some(Boolean),false);
 t.pop(-1);assert.equal(t.canvas.dataset.landmark,'centrico-east-block');assert.equal(t.rougeEvidence.hidden,true);
 t.pop(1);assert.equal(t.canvas.dataset.landmark,'rouge-street-north');assert.equal(t.rougeEvidence.hidden,false);
 t.landmark(gazebo).fire('click');
 assert.equal(t.blockEvidence.hidden,true);
 assert.equal(t.rougeEvidence.hidden,true);
 assert.equal(t.labels().length,0);
 assert.deepEqual(t.pixel(),standard);
 assert.ok(t.count()>20);
}
assert.equal(harness(393,440,base+'?site=unknown').canvas.dataset.landmark,plaza);
console.log('Exact workbench entry script: desktop/mobile-size deep links, canvas draw, reset, rotate, zoom, landmark isolation and history passed.');
