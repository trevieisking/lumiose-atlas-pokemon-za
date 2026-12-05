/* Shared local guide references. Written routes and photographs only.
   No coordinates, tracking, storage, external player or progress writes. */
const LIMITS=Object.freeze({vert:9,bleu:10,magenta:9,rouge:8,jaune:12});
const cap=s=>s[0].toUpperCase()+s.slice(1);
const zoneOK=n=>Number.isInteger(n)&&n>=1&&n<=20;
const sectorOK=(d,n)=>Object.hasOwn(LIMITS,d)&&Number.isInteger(n)&&n>=1&&n<=LIMITS[d];
const internal=(href,label)=>({href,label});

const dedupe=links=>[...new Map(links.map(l=>[l.href,l])).values()];
export function zoneLinks(n,current=""){
  if(!zoneOK(n))return [];
  const links=[
    internal("atlas-explorer.html?area=wz-"+String(n).padStart(2,"0"),"Interactive map · Zone "+n),
    internal("maps.html#zone-"+n,"City map and Wild Zone "+n+" notes"),
    internal("alphas.html#zone-"+n,"Zone "+n+" Alpha Pokémon"),
    internal("items.html#zone-"+n,"Zone "+n+" item checklist")
  ].filter(l=>!current||l.href.split(/[?#]/)[0]!==current);
  return links;
}

export function sectorLinks(d,n,current=""){
  if(!sectorOK(d,n))return [];
  const id=d+"-sector-"+n, title=cap(d)+" Sector "+n;
  return [
    internal("atlas-explorer.html?area="+id,"Reviewed map outline · "+title),
    internal("sector-maps.html#"+d+"-"+n,title+" photos and written clues"),
    internal("index.html#items","Item and Colorful Screw checklist")
  ].filter(l=>!current||l.href.split(/[?#]/)[0]!==current);
}

export function locationLinks(text){
  const links=[];
  if(typeof text!=="string")return links;
  for(const m of text.matchAll(/\b(Vert|Bleu|Magenta|Rouge|Jaune) Sector (\d{1,2})\b/gi)){
    const d=m[1].toLowerCase(),n=Number(m[2]);
    if(sectorOK(d,n))links.push(internal("sector-maps.html#"+d+"-"+n,"Area reference · "+cap(d)+" Sector "+n));
  }
  for(const m of text.matchAll(/\bWild Zones? (\d{1,2})(?:\s*[-–—]\s*(\d{1,2}))?\b/gi)){
    const a=Number(m[1]),b=m[2]?Number(m[2]):a;
    if(zoneOK(a)&&zoneOK(b)&&b>=a)for(let n=a;n<=b;n++)links.push(internal("maps.html#zone-"+n,"Area reference · Wild Zone "+n));
  }
  if(/hyperspace|distortion|portal/i.test(text))links.push(internal("hyperspace-maps.html","Hyperspace portal guide (live in-game location)"));
  return dedupe(links);
}

export function appendGuidePanel(host,title,links,note=""){
  const local=dedupe(links.filter(item=>item&&typeof item.href==="string"&&!item.external&&/^\/?[a-z0-9-]+\.html(?:[?#][a-zA-Z0-9_=&%.-]+)?$/.test(item.href)));
  if(!host||!local.length||host.querySelector(":scope > .atlas-guide-links"))return null;
  const doc=host.ownerDocument,panel=doc.createElement("aside");
  panel.className="atlas-guide-links";panel.setAttribute("aria-label",title);
  const heading=doc.createElement("strong");heading.textContent=title;panel.append(heading);
  const row=doc.createElement("div");row.className="atlas-guide-link-row";
  for(const item of local){
    const a=doc.createElement("a");a.href=item.href;a.textContent=item.label;row.append(a);
  }
  panel.append(row);
  if(note){const p=doc.createElement("p");p.textContent=note;panel.append(p);}
  host.append(panel);return panel;
}

export function appendMissionLinks(host, number, location, zones = []) {
  const links = [
    ...locationLinks(location),
    ...zones.map(n => internal("maps.html#zone-" + n, "Wild Zone " + n + " map")),
  ];
  if (!links.length) links.push(internal("maps.html", "Lumiose city map"), internal("sector-maps.html", "Browse all 48 sector maps"));
  if (!location || !/hyperspace/i.test(location)) links.push(internal("atlas-explorer.html", "Interactive Lumiose map"));
  if (!/\/journey(?:\.html)?\/?$/.test(host?.ownerDocument.location.pathname ?? "")) links.push(internal("journey.html#mission-" + number, "Complete journey checkpoint"));
  appendGuidePanel(host, "Route map references", links,
    "Use the named area to get your bearings, then follow the active mission marker.");
}

export function appendSideMissionLinks(host, id, location) {
  const number = Number(id);
  const links = locationLinks(location);
  if (number === 61) links.push(internal("atlas-explorer.html?place=bleu3-fav", "Five Holovator photographs and written directions"));
  appendGuidePanel(host, "Map and written directions", links,
    "Use the map for area orientation. Follow the active in-game marker for changing locations.");
}

let routeTabSerial=0;

// Only split busy mixed reference rows. Leave photos, captions and instructions
// outside the tab panels, so selecting a category never changes the guide text.
export function enhanceGuideLinkTabs(panel){
  const row=panel?.querySelector(":scope > .atlas-guide-link-row");
  if(!row || panel.dataset.atlasRouteTabs) return false;
  const links=[...row.querySelectorAll(":scope > a[href]")];
  if(links.length<3) return false;
  const groups={maps:[],photos:[]};
  for(const link of links){
    const isPhoto=/(?:^|\/)collectible-fieldbook\.html(?:[?#]|$)/i.test(link.getAttribute("href")) ||
      /^View photos:/i.test(link.textContent);
    groups[isPhoto?"photos":"maps"].push(link);
  }
  if(!groups.maps.length || !groups.photos.length) return false;
  const doc=panel.ownerDocument,id="atlas-route-tabs-"+(++routeTabSerial),tabs=[],panes=[];
  const controls=doc.createElement("div");
  controls.className="atlas-route-tabs";
  controls.setAttribute("role","tablist");
  controls.setAttribute("aria-label","Route references");
  const bins=doc.createDocumentFragment();
  for(const [key,label] of [["maps","Maps"],["photos","Photos"]]){
    const button=doc.createElement("button"),pane=doc.createElement("div"),actions=doc.createElement("div");
    button.type="button";
    button.id=id+"-"+key+"-tab";
    button.textContent=label;
    button.setAttribute("role","tab");
    button.setAttribute("aria-controls",id+"-"+key+"-panel");
    pane.id=id+"-"+key+"-panel";
    pane.className="atlas-route-tabpanel";
    pane.setAttribute("role","tabpanel");
    pane.setAttribute("aria-labelledby",button.id);
    actions.className="atlas-guide-link-row";
    actions.append(...groups[key]);
    pane.append(actions);
    controls.append(button);
    bins.append(pane);
    tabs.push(button);
    panes.push(pane);
  }
  function activate(index,moveFocus=false){
    for(const [i,tab] of tabs.entries()){
      tab.setAttribute("aria-selected",String(i===index));
      tab.tabIndex=i===index?0:-1;
      panes[i].hidden=i!==index;
    }
    if(moveFocus) tabs[index].focus();
  }
  for(const [index,tab] of tabs.entries()){
    tab.addEventListener("click",()=>activate(index));
    tab.addEventListener("keydown",event=>{
      let next;
      if(event.key==="Home") next=0;
      else if(event.key==="End") next=tabs.length-1;
      else if(event.key==="ArrowLeft") next=(index+tabs.length-1)%tabs.length;
      else if(event.key==="ArrowRight") next=(index+1)%tabs.length;
      else return;
      event.preventDefault();
      activate(next,true);
    });
  }
  row.replaceWith(controls,bins);
  panel.dataset.atlasRouteTabs="true";
  activate(groups.photos[0]===links[0]?1:0);
  return true;
}
