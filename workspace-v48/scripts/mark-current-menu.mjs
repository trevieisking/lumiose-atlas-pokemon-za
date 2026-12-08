import {readdirSync,readFileSync,writeFileSync} from 'node:fs';
const dist = new URL('../dist/',import.meta.url);
const related = {
  alphas:'alphas', 'atlas-explorer':'maps', battles:'battles',
  'clothing-guide':'shops', 'collectible-fieldbook':'items', coverage:'sources',
  'game-content':'essentials', 'hair-beauty-guide':'shops', 'hyperspace-maps':'dimension',
  items:'items', legendaries:'legends', maps:'maps', 'mega-dimension':'dimension',
  rewards:'rewards', 'sector-maps':'maps', sewers:'maps', 'side-missions':'sidequests',
  walkthrough:'walkthrough',
};
const direct = new Set(['boss-guide','guide-directory','home-connection','journey',
  'mable-research','royale-guide','shiny-hunting','shops','type-chart']);
const open = '<link rel="stylesheet" href="atlas-menu-current.css">';
const module = '<script type="module" src="atlas-menu-current.mjs"></script>';
for(const file of readdirSync(dist).filter(f=>f.endsWith('.html')&&f!=='feedback-admin.html')){
  const page=file.slice(0,-5), url=new URL(file,dist);
  let html=readFileSync(url,'utf8');
  if(page==='lumiose-3d'){
    const back='<a href="atlas-explorer.html">← Back to the 2D map</a>';
    const mini='<nav class="atlas-map-mini-menu" aria-label="Map views">'+back+'<span aria-current="page">3D map preview</span></nav>';
    if(!html.includes(mini)){
      if(!html.includes(back))throw Error('No 3D map navigation');
      html=html.replace(back,mini);
    }
  } else {
    const area = page==='index'?/<nav\b[^>]*id="sideNav"[^>]*>[\s\S]*?<\/nav>/:/<aside\b[^>]*class="guide-site-menu"[^>]*>[\s\S]*?<\/aside>/;
    let hits=0;
    if(!area.test(html))throw Error('No guide menu: '+file);
    html=html.replace(area,chunk=>chunk.replace(/<a\b[^>]*>/g,tag=>{
      const clean=tag.replace(/\saria-current="[^"]*"/g,'');
      const view=tag.match(/\bdata-view="([^"]+)"/)?.[1];
      const href=tag.match(/\bhref="([^"]+)"/)?.[1];
      const same=direct.has(page)&&href?.replace(/^\//,'').replace(/\.html$/,'')===page;
      const sameGroup=related[page]==='shops'&&/^(?:\/)?shops\.html$/.test(href??'');
      if(same||sameGroup||(view&&view===(page==='index'?'home':related[page]))){
        hits++;
        return clean.slice(0,-1)+` aria-current="${same||page==='index'?'page':'location'}">`;
      }
      return clean;
    }));
    if(hits!==1)throw Error(`Expected one current link per menu, found ${hits}: ${file}`);
    if(!html.includes(module))html=html.replace('</head>',module+'</head>');
  }
  if(!html.includes(open))html=html.replace('</head>',open+'</head>');
  writeFileSync(url,html);
}
