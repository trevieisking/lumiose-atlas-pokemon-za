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
  if (!location || !/hyperspace/i.test(location)) links.push(internal("/atlas-explorer.html", "Interactive Lumiose map"));
  if (!/^\/journey(?:\.html)?\/?$/.test(host?.ownerDocument.location.pathname ?? "")) links.push(internal("/journey.html#mission-" + number, "Complete journey checkpoint"));
  appendGuidePanel(host, "Route map references", links,
    "Use the named area to get your bearings, then follow the active mission marker.");
}

export function appendSideMissionLinks(host, id, location) {
  const number = Number(id);
  const links = locationLinks(location);
  if (number === 61) links.push(internal("/atlas-explorer.html?place=bleu3-fav", "Five Holovator photographs and written directions"));
  appendGuidePanel(host, "Map and written directions", links,
    "Use the map for area orientation. Follow the active in-game marker for changing locations.");
}
