import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';
import {atlasPalette,atlasThemeKey} from '../workspace-v48/dist/atlas-menu-current.mjs';

const dist = new URL('../workspace-v48/dist/', import.meta.url);
const files = readdirSync(dist).filter(f=>f.endsWith('.html') && !['feedback-owner.html','feedback-admin.html','palette-check.html'].includes(f));
const slug = file => '/lumiose-atlas-pokemon-za/workspace-v48/dist/'+file;
function light([h,s,l]) {
  s/=100; l/=100;
  const a=s*Math.min(l,1-l);
  const f=n=>{const k=(n+h/30)%12; const v=l-a*Math.max(-1,Math.min(k-3,9-k,1)); return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;};
  return .2126*f(0)+.7152*f(8)+.0722*f(4);
}
function contrast(a,b){return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);}

test('every public guide HTML and view is assigned one unique, contrast-safe accent',()=>{
  const keys=[];
  for(const file of files){
    const html=readFileSync(new URL(file,dist),'utf8');
    assert.match(html,/atlas-menu-current\.mjs/,file);
    assert.match(html,/atlas-menu-current\.css/,file);
    keys.push(atlasThemeKey(slug(file)));
    if(file==='index.html') for(const m of html.matchAll(/<section id="([^"]+)" class="view"/g)){
      keys.push(atlasThemeKey(slug(file),'#'+m[1]));
    }
  }
  assert.equal(keys.filter(Boolean).length,keys.length);
  assert.equal(new Set(keys).size,keys.length);
  assert.equal(Object.keys(atlasPalette).length,keys.length);
  assert.equal(new Set(Object.values(atlasPalette).map(x=>x.join(','))).size,keys.length);
  for(const [key,[h,s,l]] of Object.entries(atlasPalette)){
    const ink=light([h,s,l]);
    const berry= .2126*((227/255+.055)/1.055)**2.4+.7152*((240/255+.055)/1.055)**2.4+.0722*((220/255+.055)/1.055)**2.4;
    const wash=key==='section:berries'?berry:light([h,Math.max(29,s-12),92]);
    assert.ok(contrast(ink,1)>=4.5,key+' filled button text');
    assert.ok(contrast(ink,wash)>=4.5,key+' soft button and menu text');
  }
});

test('hash shortcuts, direct pages and unthemed admin are resolved correctly',()=>{
  assert.equal(atlasThemeKey(slug(''),'#items:zone-20'),'section:items');
  assert.equal(atlasThemeKey(slug('index.html'),'#berries'),'section:berries');
  assert.equal(atlasThemeKey('/sewers.html','#waterfall'),'sewers');
  assert.equal(atlasThemeKey('/feedback-admin.html'),null);
  assert.equal(atlasThemeKey(slug('index.html'),'#unexpected'),'home');
});

function okLab([h,s,l]){
  s/=100; l/=100;
  const a=s*Math.min(l,1-l);
  const f=n=>{const k=(n+h/30)%12; const v=l-a*Math.max(-1,Math.min(k-3,9-k,1)); return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;};
  const r=f(0),g=f(8),b=f(4);
  const x=Math.cbrt(.41222147*r+.53633254*g+.05144599*b);
  const y=Math.cbrt(.21190350*r+.68069955*g+.10739696*b);
  const z=Math.cbrt(.08830246*r+.28171884*g+.62997870*b);
  return [.21045426*x+.79361779*y-.00407205*z,1.97799850*x-2.42859221*y+.45059371*z,.02590404*x+.78277177*y-.80867577*z];
}
test('the twelve A–Z shortcuts use clearly separated destination swatches',()=>{
  const keys=[
    ['lumiose-3d.html',''],['sector-maps.html','#find-a-street'],['collectible-fieldbook.html',''],
    ['walkthrough.html',''],['side-missions.html',''],['index.html','#pokedex'],
    ['maps.html',''],['maps.html','#sewer-maps'],['boss-guide.html',''],['items.html',''],
    ['shiny-hunting.html','#shiny-odds-calculator'],['index.html','#berries']
  ].map(([file,hash])=>atlasThemeKey(slug(file),hash));
  assert.equal(new Set(keys).size,12);
  assert.equal(atlasThemeKey(slug('maps.html'),'#sewer-maps'),atlasThemeKey(slug('sewers.html')));
  assert.deepEqual(atlasPalette['section:berries'],[131,39,27]);
  const css=readFileSync(new URL('atlas-menu-current.css',dist),'utf8');
  assert.match(css,/Popular guide sections[\s\S]*?background: var\(--atlas-link-ink\)/);
  assert.match(css,/-maps-tab[\s\S]*?--atlas-map-tab-ink[\s\S]*?-photos-tab[\s\S]*?--atlas-photo-tab-ink/);
  for(let i=0;i<keys.length;i++) for(let j=0;j<i;j++){
    const a=okLab(atlasPalette[keys[i]]),b=okLab(atlasPalette[keys[j]]);
    assert.ok(Math.hypot(...a.map((c,k)=>c-b[k]))>=.06,keys[i]+' and '+keys[j]+' look too similar');
  }
});
