const MODULE_ROOT = new URL('./', import.meta.url);
const INDEX = new URL('./atlas-search-index.json', MODULE_ROOT);
const TYPES = { mission:'Main mission', 'side-mission':'Side mission', hyperspace:'Hyperspace mission', pokemon:'Pokémon', item:'Item / TM', sewer:'Sewer pickup', topic:'Guide' };
const QUICK = [['Lumiose Sewers','maps.html#sewer-maps'],['Pokédex','index.html#pokedex'],['Boss Battles','boss-guide.html'],['Item and TM guide','items.html']];
const PAGE_SIZE = 18;
const make = (tag, cls, text) => {
  const el = document.createElement(tag);
  if (cls) el.className=cls;
  if (text) el.textContent=text;
  return el;
};
const folded = value => String(value??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/colourful/g,'colorful').replace(/t\s*m\s*0*(\d{1,3})\b/g,'tm$1').replace(/[^a-z0-9%]+/g,' ').trim();
const safeLink = href => {
  try {
    if (!/^[a-z0-9-]+\.html(?:[?#]|$)/i.test(href)) return null;
    const link = new URL(href,MODULE_ROOT);
    return link.origin===MODULE_ROOT.origin && link.pathname.startsWith(MODULE_ROOT.pathname) ? link.href : null;
  } catch { return null; }
};
let rowsPromise;
function load(){
  if(!rowsPromise)rowsPromise=fetch(INDEX).then(r=>{
    if(!r.ok)throw new Error('Search unavailable');
    return r.json();
  }).then(data=>{
    if(data.version!==1||!Array.isArray(data.entries))throw new Error('Search format');
    return data.entries.flatMap(row=>{
      const href=safeLink(row.href);
      if(!href||typeof row.title!=='string'||typeof row.summary!=='string')return [];
      const title=folded(row.title), keys=folded([TYPES[row.type],...(Array.isArray(row.keywords)?row.keywords:[])].join(' '));
      return [{...row,href,titleFold:title,keys,search:title+' '+keys+' '+folded(row.summary)}];
    });
  }).catch(e=>{rowsPromise=null;throw e;});
  return rowsPromise;
}
// Keep standalone guide identifiers exact; longer questions use text search.
const GUIDE_NUMBERS = [
  [/^(?:main(?: mission)?|story mission|mm)\s*0*(\d{1,3})$/, 'mission-'],
  [/^(?:hyperspace(?: mission)?|dlc mission|hm)\s*0*(\d{1,3})$/, 'hyper-'],
  [/^(?:side missions?|side quests?|sm)\s*0*(\d{1,3})$/, 'side-'],
  [/^(?:(?:side mission|side quest)\s+)?ex(?: mission)?\s*0*(\d{1,3})$/, 'side-EX'],
  [/^(?:wild zone|zone|wz)\s*0*(\d{1,3})(?: map)?$/, 'zone-'],
];
const DEX_FACETS = [
  ['weak', /\b(?:weak(?:ness(?:es)?)?|super effective against|counters?)\b/],
  ['resist', /\b(?:resistan(?:t|ce|ces)|resists?|immune|immunit(?:y|ies))\b/],
  ['evolution', /\b(?:evolv(?:e|es|ed|ing)|evolutions?)\b/],
  ['stats', /\b(?:stats?|bst|stat total|stat spread|hp|attack|defen[cs]e|speed|typing|what type|which type)\b/],
  ['conditions', /\b(?:weather|sunny|rain(?:y|ing)?|fog(?:gy)?|clear skies|daytime|night(?:time)?|morning|daylight|dusk|dawn|time of day|when)\b/],
  ['alpha', /\balpha\b/],
  ['route', /\b(?:where|locations?|catch|capture|find|habitats?|spawn(?:s)?|obtain|how to get|levels?|wild zone|sewers?|portals?)\b/],
];
const compact = value => value.replace(/ /g,'');
const formNormalize = value => folded(value).replace(/\bfarfetch d\b/g,'farfetchd');
function formAnswer(dex, query, facet) {
  // Match an explicit form before the species-only answer. Use word boundaries
  // and the longest alias, so "Wash Rotom" can never return Heat Rotom.
  const padded=' '+formNormalize(query)+' ';
  const matched=[];
  for(const row of dex)for(const form of (row.dexFacts.forms||[])){
    const length=Math.max(0,...form.aliases.map(formNormalize)
      .filter(alias=>padded.includes(' '+alias+' ')).map(alias=>alias.length));
    if(length)matched.push({row,form,length});
  }
  matched.sort((a,b)=>b.length-a.length);
  if(matched.length!==1)return null;
  const {row,form} = matched[0], f=row.dexFacts;
  let answer;
  if(facet==='stats'||facet==='weak'||facet==='resist'){
    if(!form.base)answer='Atlas does not have a separate '+form.name+' stat or matchup table indexed. The full card labels its default stats and lists this form’s encounter routes.';
    else if(facet==='weak')answer=f.weak?'Weak to '+f.weak+'.':'No type weaknesses recorded for this form.';
    else if(facet==='resist')answer=f.resist?'Takes '+f.resist+'.':'No resistances or immunities recorded for this form.';
    else answer=form.name+': '+f.stats;
  } else if(facet==='evolution'){
    answer=form.evolution||'No separate evolution method is indexed for this form. Open the full Pokédex entry for the recorded routes.';
  } else {
    const pools=form.pools.map(([rank,type,ordinary,alpha])=>facet==='alpha'?
      rank+'★ '+type+': chance Alpha Lv. '+alpha:
      rank+'★ '+type+': Lv. '+ordinary+' (chance Alpha '+alpha+')');
    answer=(row.dexFacts.national===999?'Chest Form Special Scan candidate. ':'Mega Dimension portal pools: ')+
      pools.join('; ')+'. These encounters are not guaranteed.';
    if(facet==='conditions')answer+=' No separate outdoor weather or time requirement is indexed here.';
  }
  return [{...row,title:form.name,summary:answer}];
}
function dexAnswer(rows, query) {
  const dex = rows.filter(r=>r.type==='pokemon' && r.dexFacts);
  const number = query.match(/^national(?: pokedex| dex)?(?: no)?\s*(\d{1,4})$/)
    || query.match(/^(lumiose|hyperspace)(?: pokedex| dex)?(?: no)?\s*(\d{1,3})$/);
  if(number){
    const hit = number.length===2 ? dex.find(r=>r.dexFacts.national===Number(number[1])) :
      dex.find(r=>r.dexFacts.region===number[1] && r.dexFacts.number===Number(number[2]));
    return hit ? [hit] : [];
  }
  const [facet] = DEX_FACETS.find(([,rule])=>rule.test(query)) || [];
  const form = formAnswer(dex,query,facet);
  if(form) return form;
  let hits = dex.filter(r=>r.titleFold===query || compact(r.titleFold)===compact(query));
  if(hits.length===1)return hits;
  if(!facet && !/\b(?:pangoro (?:main )?(?:mission|mm)\s*40|(?:mission|mm)\s*40 pangoro)\b/.test(query))return null;
  const padded=' '+query+' ';
  hits=dex.filter(r=>padded.includes(' '+r.titleFold+' ') ||
    (compact(r.titleFold)!==r.titleFold && query.split(' ').includes(compact(r.titleFold))));
  if(hits.length>1){
    // If a shorter name is wholly inside a longer match, keep the actual
    // species requested (Porygon-Z rather than its Porygon prefix).
    hits=hits.filter(r=>!hits.some(other=>other!==r && (' '+other.titleFold+' ').includes(' '+r.titleFold+' ')));
  }
  if(facet==='evolution' && hits.length===2){
    if(/\bralts (?:into|to) gardevoir\b/.test(query) && !/\b(?:mega|alolan|galarian|hisuian|paldean)\b/.test(query)){
      const gardevoir=hits.find(r=>r.titleFold==='gardevoir');
      const kirlia=dex.find(r=>r.titleFold==='kirlia' && r.dexFacts.evolvesFrom==='Ralts');
      if(kirlia?.dexFacts.evolveIntoThis && gardevoir?.dexFacts.evolvesFrom==='Kirlia' && gardevoir.dexFacts.evolveIntoThis){
        return [{...gardevoir,summary:'Ralts → Kirlia: '+kirlia.dexFacts.evolveIntoThis+
          ' Kirlia → Gardevoir: '+gardevoir.dexFacts.evolveIntoThis+' An Alpha stays Alpha.'}];
      }
    }
    const result=hits.find(target=>hits.some(source=>source!==target && target.dexFacts.evolvesFrom===source.title &&
      new RegExp(' '+source.titleFold+' (?:into|to) '+target.titleFold+' ').test(padded)));
    if(result){
      const f=result.dexFacts;
      return [{...result,summary:'From '+f.evolvesFrom+': '+f.evolveIntoThis}];
    }
  }
  if(hits.length!==1)return null;
  const row=hits[0], f=row.dexFacts;
  // Never silently offer default-form stats for a request that explicitly
  // names a regional or Mega form we do not have indexed here.
  if(['stats','weak','resist','route','alpha','evolution','conditions'].includes(facet) &&
      (/\b(?:alolan|galarian|hisuian|paldean|kantonian|johto(?:nian)?|unovan|kalosian)\b/.test(query) ||
       ['stats','weak','resist'].includes(facet) && padded.includes(' mega '+row.titleFold+' '))){
    return [{...row,summary:'No separate answer for that form is indexed. Open the Pokédex or its linked guide; the default form may have different stats or encounters.'}];
  }
  if(f.directAlphaMission && /\b(?:mission|mm)\s*40\b/.test(query) && (!facet || ['alpha','route'].includes(facet))){
    return [{...row,summary:f.directAlphaMission}];
  }
  if(facet==='alpha' && row.titleFold==='dratini')return null; // Keep the dedicated rooftop photo-backed result.
  if(f.legendRoute && f.legendHref &&
      (facet==='route' || facet==='conditions' && /\b(?:catch|capture|obtain)\b/.test(query) &&
       !/\b(?:weather|night|daytime|dusk|morning|dawn|rain)\b/.test(query))){
    const href = row.href.startsWith('http') ? safeLink(f.legendHref) : f.legendHref;
    if(href)return [{...row,href,summary:f.legendRoute}];
  }
  let answer = '';
  if(facet==='weak') answer=f.weak?'Weak to '+f.weak+'.':'No type weaknesses recorded for this typing.';
  else if(facet==='resist')answer=f.resist?'Takes '+f.resist+'.':'No resistances or immunities for this typing.';
  else if(facet==='stats')answer=(f.form||'Default, non-Mega form')+': '+f.stats;
  else if(facet==='conditions'){
    const weather=/\b(weather|sunny|rain(?:y|ing)?|fog(?:gy)?|clear skies)\b/.test(query);
    const target=weather ? /\b(weather|sunny|rain(?:y|ing)?|fog(?:gy)?|clear skies)\b/i : /\b(night(?:time)?|daytime|daylight|day and night|morning|dusk|dawn)\b/i;
    const line=(f.conditions||[]).flatMap(v=>v.split(/(?<!\bLv)(?<=[.!?])\s+/)).find(v=>target.test(v));
    answer=[f.route,line&&!f.route?.includes(line)?line:'',
      !line?(weather?'No specific weather condition is indexed here.':'No specific time-of-day condition is indexed here.'):''].filter(Boolean).join(' ');
  }else if(facet==='alpha' && f.alphaHref){
    const href = row.href.startsWith('http') ? safeLink(f.alphaHref) : f.alphaHref;
    if(href)return [{...row,href,summary:f.alpha}];
  }else if(facet==='evolution')answer=f.evolution||'No evolution method surfaced for this entry. The full Pokédex card lists the routes Atlas has recorded.';
  else if(facet==='alpha')answer=f.alpha||'No separate Alpha answer is indexed for this entry. Open the Pokédex or Alpha Fieldbook for the routes Atlas has recorded.';
  else answer=(/\bsewers?\b/.test(query)&&f.sewer)||f.route||'Open the Pokédex card for the catch and acquisition details Atlas has recorded.';
  return [{...row,summary:answer}];
}
function rank(rows, raw){
  const query=folded(raw), terms=query.split(' ').filter(Boolean);
  if(!terms.length)return [];
  const number=query.match(/^(?:(?:where (?:is|do i find|can i find|to find)|how (?:do i|to) (?:get|find)|location of) (?:the )?)?(?:colorful )?screw\s*0*(\d{1,3})(?: location)?$/);
  if(number)return rows.filter(row=>row.id==='screw-'+Number(number[1]));
  const find=query.match(/^(?:colorful )?screw (?:photo )?find\s*0*(\d{1,3})$/);
  if(find)return rows.filter(row=>row.screwPhotoFind===Number(find[1]));
  if(terms.some(t=>t==='screw'||t==='screws')){
    const sector=query.match(/\b(vert|rouge|bleu|jaune|magenta) (?:sector )?0*(\d{1,2})\b/);
    if(sector){
      const sectorKey=sector[1]+' '+Number(sector[2]);
      const hits=rows.filter(row=>row.screwPhotoSector===sectorKey);
      if(hits.length)return hits;
      if(/\b(?:photos?|photographs?|gallery|screenshots?)\b/.test(query))return [];
    }
    if(/^(?:(?:colorful )?screws? (?:photos?|photographs?|gallery|screenshots?)|(?:photos?|photographs?|gallery|screenshots?) (?:of |for )?(?:colorful )?screws?)$/.test(query)){
      const hit=rows.find(row=>row.id==='topic-screw-photos');
      if(hit)return [hit];
    }
  }
  const tm = query.match(/^tm(\d{1,3})$/);
  if (tm) {
    const hits = rows.filter(row => row.tmNumber === Number(tm[1]));
    if (hits.length) {
      // Actual photo guides first; keep other matching acquisition entries.
      const acquisitionPriority = row => row.id.startsWith('photo-') ? 2 :
        row.id.startsWith('tm-catalogue-') ? 1 : 0;
      return hits.sort((a,b) => acquisitionPriority(b) - acquisitionPriority(a));
    }
    // Keep existing exact mentions as a fallback, never TM013 for TM001.
    return rows.filter(row => row.search.split(' ').includes(query));
  }
  for (const [pattern, prefix] of GUIDE_NUMBERS) {
    const match = query.match(pattern);
    if (match) return rows.filter(row => row.id === prefix + Number(match[1]));
  }
  const giftSpecies = ['yveltal','xerneas'].filter(name=>terms.includes(name));
  if(giftSpecies.length===1 && (/\b(?:mystery gift|password|code|distribution|redeem|claim)\b/.test(query) || (/\bshiny\b/.test(query) && !/\b(?:lock(?:ed)?|weakness(?:es)?|stats?|type matchup)\b/.test(query)))){
    const hit=rows.find(row=>row.id==='topic-gift-shiny-'+giftSpecies[0]);
    if(hit)return [hit];
  }
  if(/\b(?:boss|battle plan|how (?:do i|to) (?:beat|defeat))\b/.test(query)){
    const names=['darkrai','rayquaza'].filter(name=>terms.includes(name));
    if(names.length===1){
      const hit=rows.find(row=>row.id==='topic-'+names[0]+'-battle');
      if(hit)return [hit];
    }
  }
  const stoneLocation = /\b(?:where|how|find|buy|get|obtain|location|cost|price)\b/.test(query) &&
    !/\b(?:weakness(?:es)?|stats?|typing|evolv\w*)\b/.test(query);
  const stone = ['gardevoir','gengar'].find(name=>
    query===name+'ite' || query===name+' mega stone' ||
    stoneLocation && [' '+name+'ite ', ' '+name+' mega stone '].some(term=>(' '+query+' ').includes(term)));
  if(stone){
    const hit=rows.find(row=>row.id==='topic-'+stone+'ite');
    if(hit)return [hit];
  }
  // Keep generic shiny-hunt and guaranteed Side Mission 17 results intact.
  const shinyPersistence = /\b(?:shiny|shinies)\b/.test(query) &&
    /\b(?:despawn\w*|disappear\w*|persistence|persist\w*)\b/.test(query);
  const exactMareepQuest = /^(?:a )?shiny mareep$/.test(query);
  const mareepHunt = /\bmareep\b/.test(query) && /\bshiny\b/.test(query) &&
    /\b(?:wild zone 1|lock\w*|unlock\w*)\b/.test(query);
  const preferredShiny = exactMareepQuest ? ['side-17'] : mareepHunt ?
    ['topic-mareep-shiny-lock'] : shinyPersistence ?
    (/\b(?:hyperspace|portal|distortion|dlc)\b/.test(query) ? ['topic-shiny-hyperspace-persistence'] :
      ['topic-shiny-city-persistence','topic-shiny-hyperspace-persistence']) : [];
  if(preferredShiny.length){
    const matched=preferredShiny.map(id=>rows.find(row=>row.id===id)).filter(Boolean);
    if(matched.length)return matched;
  }
  const detail = dexAnswer(rows, query);
  if(detail) return detail;
  const tmTerm = /^tm(\d{1,3})$/;
  const wantedTMs = terms.map(t => Number(t.match(tmTerm)?.[1])).filter(Number.isInteger);
  return rows.flatMap(row=>{
    if(!terms.every(t=>{
      const code=t.match(tmTerm);
      return code ? row.tmNumber===Number(code[1]) || row.search.split(' ').includes(t) : row.search.includes(t);
    }))return [];
    let score=0;
    if(row.titleFold===query)score+=180;
    if(row.titleFold.startsWith(query))score+=75;
    if(row.titleFold.includes(query))score+=36;
    if(row.keys.includes(query))score+=18;
    score+=terms.reduce((n,t)=>n+(row.titleFold.includes(t)?10:row.keys.includes(t)?3:1),0);
    if(row.type==='sewer')score+=2;
    if(wantedTMs.includes(row.tmNumber))score+=row.id.startsWith('photo-')?400:150;
    return [{row,score}];
  }).sort((a,b)=>b.score-a.score||a.row.title.localeCompare(b.row.title)).map(x=>x.row);
}
function mount(){
  if(document.querySelector('#atlas-search-overlay'))return;
  const header=document.querySelector('header');
  if(!header)return; // Owner-only pages have no player search surface.
  const start=make('button','atlas-search-launcher');
  start.type='button';
  start.setAttribute('aria-label','Search Atlas');
  start.setAttribute('aria-haspopup','dialog');
  start.setAttribute('aria-expanded','false');
  start.setAttribute('aria-controls','atlas-search-overlay');
  const glyph=document.createElementNS('http://www.w3.org/2000/svg','svg');
  for(const [k,v] of Object.entries({viewBox:'0 0 24 24','aria-hidden':'true',focusable:'false'}))glyph.setAttribute(k,v);
  const c=document.createElementNS(glyph.namespaceURI,'circle');
  for(const [k,v] of Object.entries({cx:'10.8',cy:'10.8',r:'6.5'}))c.setAttribute(k,v);
  const path=document.createElementNS(glyph.namespaceURI,'path');
  path.setAttribute('d','m16 16 4 4');glyph.append(c,path);
  start.append(glyph,make('span','atlas-search-launcher-label','Search'));
  const style=make('link');style.rel='stylesheet';style.href=new URL('./atlas-search-overlay.css',MODULE_ROOT);
  document.head.append(style);
  const top=document.querySelector('.atlas-tools');
  if(top)top.prepend(start);
  else (header.querySelector('.guide-subpage-actions')||header).append(start);
  const dialog=make('dialog','atlas-search-overlay');
  dialog.id='atlas-search-overlay';
  dialog.setAttribute('aria-labelledby','atlas-search-heading');
  dialog.setAttribute('data-read-aloud-skip','');
  const head=make('div','atlas-search-heading-row');
  const heading=make('h2','', 'Search Atlas');heading.id='atlas-search-heading';
  const close=make('button','atlas-search-close','×');close.type='button';close.setAttribute('aria-label','Close search');
  head.append(heading,close);
  const label=make('label','atlas-search-field-label','Search guides, Pokémon, missions and items');label.htmlFor='atlas-search-query';
  const query=make('input','atlas-search-query');query.id='atlas-search-query';query.type='search';query.autocomplete='off';query.placeholder='Try Waterfall, Zygarde or Main Mission 19';query.spellcheck=false;
  const rules=make('p','atlas-search-status','Type at least two characters to see answers.');rules.setAttribute('role','status');
  const quick=make('ul','atlas-search-quick');
  for(const [name,url] of QUICK){
    const item=make('li'),a=make('a','',name);a.href=safeLink(url);item.append(a);quick.append(item);
  }
  const list=make('ul','atlas-search-results');list.setAttribute('aria-label','Search results');
  const more=make('button','atlas-search-more','Show more results');more.type='button';more.hidden=true;
  const body=make('div','atlas-search-scroll');body.append(rules,quick,list,more);
  const panel=make('section','atlas-search-panel');panel.append(head,label,query,body);
  dialog.append(panel);document.body.append(dialog);
  // On phones the keyboard can shrink the visual viewport without resizing the page.
  const viewport=window.visualViewport;
  const fitSearchSheet=()=>{
    if(!viewport || Math.abs(viewport.scale-1)>0.01)return;
    const hidden=Math.max(0,innerHeight-viewport.height-viewport.offsetTop);
    dialog.style.setProperty('--atlas-search-occluded',hidden+'px');
    dialog.style.setProperty('--atlas-search-viewport',viewport.height+'px');
  };
  let generation=0, matches=[], rendered=0, timer;
  function append(){
    for(const row of matches.slice(rendered,rendered+PAGE_SIZE)){
      const li=make('li'), tag=make('span','atlas-search-type',TYPES[row.type]||'Guide');
      const a=make('a','atlas-search-result-title',row.title);a.href=row.href;
      const snippet=make('p','atlas-search-snippet',row.summary);
      li.append(tag,a,snippet);list.append(li);
    }
    rendered=list.children.length;
    more.hidden=rendered>=matches.length;
    if(!more.hidden)more.textContent='Show '+Math.min(PAGE_SIZE,matches.length-rendered)+' more results';
  }
  async function search(){
    const request=++generation, text=query.value.trim();
    list.replaceChildren();matches=[];rendered=0;more.hidden=true;
    quick.hidden=folded(text).length>=2;
    if(!quick.hidden){rules.textContent='Type at least two characters to see answers.';return;}
    rules.textContent='Searching Atlas…';
    try{
      const rows=await load();
      if(request!==generation||!dialog.open)return;
      matches=rank(rows,text);
      rules.textContent=matches.length ? matches.length+(matches.length===1?' answer':' answers') : 'No indexed answers found. Try a Pokémon name, a TM number or the name of the guide.';
      append();
    }catch{
      if(request===generation&&dialog.open){rules.textContent='Search couldn’t load. Try typing again, or use a guide shortcut below.';quick.hidden=false;}
    }
  }
  start.addEventListener('click',()=>{
    if(dialog.open)return;
    dialog.showModal();start.setAttribute('aria-expanded','true');
    fitSearchSheet();viewport?.addEventListener('resize',fitSearchSheet);viewport?.addEventListener('scroll',fitSearchSheet);
    query.focus({preventScroll:true});
    if(query.value)search();
    else load().catch(()=>{});
  });
  close.addEventListener('click',()=>dialog.close());
  // Chromium clears a focused search input on Escape by default. Give
  // Escape to the dialog so keyboard users can always return to the page.
  dialog.addEventListener('keydown',event=>{
    if(event.key==='Escape'){event.preventDefault();event.stopPropagation();dialog.close();}
  },true);
  dialog.addEventListener('click',event=>{
    // Matching links can point to the page already open, e.g. a different
    // Atlas tab in index.html. Let the browser follow the link, but close first.
    if(event.target.closest?.('a[href]')&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey)dialog.close();
  });
  dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
  dialog.addEventListener('close',()=>{
    clearTimeout(timer);generation++;
    viewport?.removeEventListener('resize',fitSearchSheet);viewport?.removeEventListener('scroll',fitSearchSheet);
    start.setAttribute('aria-expanded','false');
    start.focus({preventScroll:true});
  });
  query.addEventListener('input',()=>{clearTimeout(timer);generation++;timer=setTimeout(search,90);});
  more.addEventListener('click',()=>{const old=rendered;append();list.children[old]?.querySelector('a')?.focus();});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});
else mount();
