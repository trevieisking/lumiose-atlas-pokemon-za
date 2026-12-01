const DIR=new URL("./",import.meta.url);
const CATEGORIES={
  page:"Guide page", pokemon:"Pokémon", mission:"Main mission",
  "side-mission":"Side mission", hyperspace:"DLC mission", item:"Item, TM or photo",
  sewer:"Sewer pickup", topic:"Place or topic"
};
// One top-level entry for every public page. The shared Atlas catalogue supplies the detailed entries.
export const PAGE_TITLES={
 "index.html":"Atlas overview",
 "alphas.html":"Alpha Fieldbook and Pokédex",
 "atlas-explorer.html":"Interactive city map",
 "battles.html":"Ranked battles",
 "boss-guide.html":"Boss battle plans",
 "clothing-guide.html":"Clothing and outfits",
 "collectible-fieldbook.html":"Collectible photo fieldbook",
 "coverage.html":"Guide coverage and evidence",
 "game-content.html":"City Life and activities",
 "guide-directory.html":"A–Z Atlas index",
 "hair-beauty-guide.html":"Hair, beauty and flower colours",
 "home-connection.html":"Pokémon HOME transfers and gifts",
 "hyperspace-maps.html":"Hyperspace maps",
 "items.html":"Items, TMs and pickups",
 "journey.html":"Complete journey route",
 "legendaries.html":"Legendary and Mythical Pokémon",
 "mable-research.html":"Mable’s research and rewards",
 "maps.html":"Lumiose maps and Wild Zones",
 "mega-dimension.html":"Mega Dimension DLC walkthrough",
 "rewards.html":"Online rewards and Mystery Gifts",
 "royale-guide.html":"Story Z-A Royale and promotions",
 "sector-maps.html":"City sector maps",
 "sewers.html":"Lumiose Sewers map and pickups",
 "shiny-hunting.html":"Shiny hunting",
 "shops.html":"Shops and Mega Shard exchanges",
 "side-missions.html":"Side and EX missions",
 "type-chart.html":"Type matchups",
 "walkthrough.html":"Main story walkthrough"
};
const LETTERS=["#",..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
const fold=s=>String(s??"").normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/['’]/g,"").replace(/colourful/g,"colorful");
const collator=new Intl.Collator("en",{sensitivity:"base",numeric:true});
const MISSION_TYPES=new Set(["mission","side-mission","hyperspace"]);
const tmForm=/\bt\s*m\s*0*(\d{1,3})\b/gi;
const tmToken=n=>"tm"+Number(n);
function fileUnder(row){
 if(MISSION_TYPES.has(row.type))return row.title.replace(/^(?:Main|Side|Hyperspace) Mission (?:EX)?\d+[:：]\s*/i,"").trim()||row.title;
 const tm=/^TM\d{1,3}\s+(.*)$/i.exec(row.title);
 if(!tm)return row.title;
 if(/^·/.test(tm[1]))return row.title; // Number-only pickup labels stay together.
 const move=tm[1].replace(/^[—–-]\s*/,"").trim();
 return /^[\p{L}]/u.test(move)?move:row.title;
}
function tmAliases(row,text){
 const ids=new Set([...text.matchAll(tmForm)].map(m=>tmToken(m[1])));
 if(Number.isInteger(row.tmNumber)&&row.tmNumber>=1&&row.tmNumber<=160)ids.add(tmToken(row.tmNumber));
 return [...ids];
}
export function bookQueryTerms(query){
 return fold(query).replace(tmForm,(_,n)=>tmToken(n)).trim().split(/\s+/).filter(Boolean);
}
export function bookMatch(item,terms,kind="all"){
 return (kind==="all"||kind===item.type)&&terms.every(word=>
   /^tm\d+$/.test(word)?item.tmAliases.includes(word):item.searchable.includes(word));
}
export function buildBookIndex(guideEntries,topics=[]){
 const chapters=Object.entries(PAGE_TITLES).map(([href,title])=>({href,title,type:"page"}));
 const seen=new Set();
 const groups=new Map(LETTERS.map(l=>[l,[]]));
 for(const row of [...chapters,...guideEntries,...topics]){
   if(!row||!Object.hasOwn(CATEGORIES,row.type)||typeof row.href!=="string"||typeof row.title!=="string"||!row.title.trim())continue;
   const match=/^([a-z0-9-]+\.html)(?:[?#].*)?$/.exec(row.href);
   if(!match||!Object.hasOwn(PAGE_TITLES,match[1]))continue;
   const href=new URL(row.href,DIR);
   if(href.origin!==DIR.origin||href.pathname!==DIR.pathname+match[1])continue;
   const key=fold(row.title)+"\n"+row.href;
   if(seen.has(key))continue;
   seen.add(key);
   const filingTitle=fileUnder(row);
   const searchText=[row.title,CATEGORIES[row.type],...(Array.isArray(row.keywords)?row.keywords:[])].join(" ");
   const first=fold(filingTitle.trim()).charAt(0).toUpperCase();
   groups.get(/^[A-Z]$/.test(first)?first:"#").push({
     title:row.title, href:row.href, type:row.type, filingTitle,
     searchable:fold(searchText),tmAliases:tmAliases(row,searchText)
   });
 }
 for(const entries of groups.values())entries.sort((a,b)=>collator.compare(a.filingTitle,b.filingTitle)||collator.compare(a.title,b.title)||collator.compare(a.href,b.href));
 return groups;
}
const anchor=l=>"atlas-index-"+(l==="#"?"numbers":l.toLowerCase());
const node=(t,s)=>{const el=document.createElement(t);if(s)el.textContent=s;return el;};
async function mount(host){
 const list=host.querySelector("[data-book-list]"), letters=host.querySelector("[data-book-letters]"),controls=host.querySelector("[data-book-controls]");
 const status=host.querySelector("[data-book-status]"),query=controls.querySelector("input"),kind=controls.querySelector("select");
 try{
   const response=await fetch(new URL("atlas-search-index.json",DIR));
   if(!response.ok)throw Error("book index unavailable");
   const payload=await response.json();
   if(payload.version!==1||!Array.isArray(payload.entries)||!payload.entries.length)throw Error("invalid book index");
   const topics=[...document.querySelectorAll("[data-guide-result]")].flatMap(item=>{
     const a=item.querySelector("a");
     return a?[{title:a.textContent.trim(),href:a.getAttribute("href"),type:"topic",keywords:[item.dataset.keywords]}]:[];
   });
   const groups=buildBookIndex(payload.entries,topics);
   for(const [key,label] of Object.entries(CATEGORIES)){
     const option=node("option",label);option.value=key;kind.append(option);
   }
   for(const [letter,entries] of groups){
     if(!entries.length)continue;
     const section=node("section");section.id=anchor(letter);section.className="book-letter";
     const link=node("a",letter);link.href="#"+section.id;link.setAttribute("aria-label",letter==="#"?"Jump to numbers":"Jump to "+letter);letters.append(link);
     const heading=node("h3",letter==="#"?"Numbers":letter);heading.tabIndex=-1;section.append(heading);
     const back=node("a","Back to letters");back.className="book-back";back.href="#guide-book-index";section.append(back);
     link.addEventListener("click",()=>heading.focus({preventScroll:true}));
     const ul=node("ul");section.append(ul);
     for(const row of entries){
       const li=node("li"),a=node("a",row.title),badge=node("small",CATEGORIES[row.type]);
       a.href=row.href;a.append(document.createTextNode(' '),badge);li.append(a);ul.append(li);row.el=li;
     }
     list.append(section);entries.section=section;entries.jump=link;
   }
   const filter=()=>{
     const terms=bookQueryTerms(query.value);
     let total=0;
     for(const entries of groups.values()){
       if(!entries.length)continue;
       let count=0;
       for(const item of entries){
         const show=bookMatch(item,terms,kind.value);
         item.el.hidden=!show;if(show)count++;
       }
       entries.section.hidden=count===0;entries.jump.hidden=count===0;total+=count;
     }
     status.textContent=total?total.toLocaleString("en-GB")+" "+(total===1?"entry":"entries"):"No index entries match. Try a shorter word or choose all categories.";
   };
   controls.hidden=false;letters.hidden=false;
   query.addEventListener("input",filter);kind.addEventListener("change",filter);filter();
   const linked=location.hash.slice(1);
   if(linked==="browse-by-topic"||LETTERS.map(anchor).includes(linked))document.getElementById(linked)?.scrollIntoView({block:"start"});
 }catch{
   status.textContent="The A–Z list couldn’t load. Browse by topic below or reload to try again.";
 }
}
if(typeof document!=="undefined"){
 const host=document.querySelector("#guide-book-index");
 if(host)mount(host);
}
