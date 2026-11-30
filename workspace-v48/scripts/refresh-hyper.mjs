import {readFileSync,writeFileSync} from 'node:fs';
import {hyperSteps} from '../dist/hyper-route.js';

const path=new URL('../dist/mega-dimension.html',import.meta.url);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let count=0;
const result=readFileSync(path,'utf8').replace(/(<article id="hyper-(\d+)"><p class="eyebrow">[\s\S]*?<\/h2>)[\s\S]*?(<\/article>)/g,(_,head,id,tail)=>{
  const steps=hyperSteps[Number(id)];
  if(!steps?.length)throw Error(`No checked steps for Hyperspace Mission ${id}`);
  count++;
  return head+`<ol class="hyper-steps">${steps.map(step=>`<li>${esc(step)}</li>`).join('')}</ol>`+tail;
});
if(count!==14)throw Error(`Expected 14 DLC cards, found ${count}`);
writeFileSync(path,result);
console.log('Refreshed 14 checked DLC mission cards.');
