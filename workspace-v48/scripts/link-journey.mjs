import {readFileSync, writeFileSync, readdirSync} from 'node:fs';
const root=new URL('../dist/',import.meta.url);
const files=readdirSync(root).filter(name=>name.endsWith('.html')&&name!=='journey.html');
for(const name of files){
  const path=new URL(name,root);let html=readFileSync(path,'utf8');
  const old=html;
  if(html.includes('<a href="/">Interactive guide</a>')&&!html.includes('<a href="/journey.html">Full journey</a>'))
    html=html.replace('<a href="/">Interactive guide</a>','<a href="/">Interactive guide</a><a href="/journey.html">Full journey</a>');
  if(name==='walkthrough.html'&&!html.includes('Follow the integrated story route'))
    html=html.replace('<h2>Start to finish, mission by mission</h2>','<h2>Start to finish, mission by mission</h2><p><a class="small-cta" href="/journey.html">Follow the integrated story route, Wild Zones and side requests</a></p>');
  if(name==='royale-guide.html'&&!html.includes('Follow this rank into the next Wild Zone'))
    html=html.replace('<h2>How to earn the next fight</h2>','<h2>How to earn the next fight</h2><p><a class="small-cta" href="/journey.html#mission-4">Follow this rank into the next Wild Zone and side requests</a></p>');
  if(name==='mega-dimension.html'&&!html.includes('id="hyper-1"')){
    let count=0;
    html=html.replace(/<article><p class="eyebrow">HYPERSPACE (\d{2})<\/p>/g,(match,id)=>{
      count++;return `<article id="hyper-${Number(id)}"><p class="eyebrow">HYPERSPACE ${id}</p>`;
    });
    if(count!==14)throw Error(`Expected 14 DLC mission cards, got ${count}`);
  }
  if(name==='maps.html'&&!html.includes('When to visit this Wild Zone')){
    let links=0;
    html=html.replace(/(<article id="zone-(\d+)">[\s\S]*?<a class="small-cta" href="\/#maps">Show Poké Ball pins ↗<\/a>)/g,(match,_,number)=>{
      links++;return `${match}<a class="small-cta" href="/journey.html#zone-${number}">When to visit this Wild Zone</a>`;
    });
    if(links!==20)throw Error(`Expected 20 map cards, got ${links}`);
  }
  if(name==='side-missions.html'&&!html.includes('Journey checkpoint for this request')){
    let count=0;
    html=html.replace(/<article id="quest-((?:EX)?\d+)">/g,(match,n)=>{
      const number=Number(n),stage=n==='EX3'?'dlc-start':n.startsWith('EX')?'mission-39':number<=120?'mission-'+([3,9,16,22,29,40,43,55,69,73,85,90,94,106,116,119,120].findIndex(max=>number<=max)===-1?42:[5,6,7,8,10,14,15,19,20,24,26,30,31,35,38,39,42][[3,9,16,22,29,40,43,55,69,73,85,90,94,106,116,119,120].findIndex(max=>number<=max)]):'hyper-'+([130,146,150,165,174,187,200].findIndex(max=>number<=max)===-1?14:[1,3,6,8,9,11,14][[130,146,150,165,174,187,200].findIndex(max=>number<=max)]);
      count++;return `${match}<a class="small-cta" href="/journey.html#${stage}">Journey checkpoint for this request</a>`;
    });
    if(count!==203)throw Error(`Expected 203 requests, got ${count}`);
  }
  if(html!==old)writeFileSync(path,html);
}
console.log(`Linked the complete journey throughout ${files.length} guide pages.`);
