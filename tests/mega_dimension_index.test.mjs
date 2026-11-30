import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const html=read("mega-dimension.html"),css=read("mega-dimension-index.css");
const source=read("src/sections/dimension.html"),template=read("src/template.html");
const starts=[...source.matchAll(/<article class="hyper-card">/g)];
assert.equal(starts.length,14,"Preserved DLC source must have 14 Hyperspace missions");
for(let i=0;i<starts.length;i++){
 const n=i+1,raw=source.slice(starts[i].index,i+1<starts.length?starts[i+1].index:source.indexOf('</div><div class="precision-map">'));
 const title=raw.match(/<h3>([\s\S]*?)<\/h3>/)?.[1];
 const steps=raw.match(/<ol class="hyper-steps">([\s\S]*?)<\/ol>/)?.[1];
 const detour=raw.match(/<details class="journey-detour">([\s\S]*?)<\/details>/)?.[0];
 assert.ok(title&&steps,"Original DLC route incomplete "+n);
 assert.ok(html.includes('id="hyper-'+n+'"'),"Missing standalone route "+n);
 assert.ok(html.includes("<h3>"+title+"</h3>"),"Title not source exact "+n);
 assert.ok(html.includes('<ol class="dlc-index-steps">'+steps+"</ol>"),"Original steps altered "+n);
 if(detour) {
   // Preserve original side-request text byte for byte; correct only its broken Journey href.
   const correctedDetour=detour.replace(/href="journey\.html#hyper-(\d+)"/g,(_,id)=>
     'href="journey.html#journey-dlc-'+id+'"');
   assert.ok(html.includes(correctedDetour),"Original optional side requests changed beyond the verified href fix "+n);
 }
 assert.ok(html.includes('href="journey.html#journey-dlc-'+n+'"'),"Missing real Complete Journey DLC mission target "+n);
}
// AT-273: compare the 20 mission links against real ids; 3 DLC overview links are intentionally separate.
const journey=read("journey.html");
const journeyIds=new Set([...journey.matchAll(/\bid="([^"]+)"/g)].map(match=>match[1]));
const dlcTargets=[...html.matchAll(/href="journey\.html#(journey-dlc-\d+)"/g)].map(match=>match[1]);
assert.equal(dlcTargets.length,20,"Preserve all 20 DLC-to-Journey mission links");
assert.deepEqual([...new Set(dlcTargets)].sort((a,b)=>Number(a.split("-").at(-1))-Number(b.split("-").at(-1))),
  Array.from({length:14},(_,i)=>"journey-dlc-"+(i+1)),"All 14 distinct DLC missions must be linked");
for(const target of dlcTargets)assert.ok(journeyIds.has(target),"Broken Complete Journey destination #"+target);
assert.doesNotMatch(html,/href="journey\.html#hyper-\d+"/,"Previous dead-link form must not recur");
assert.equal((journey.match(/id="journey-dlc-\d+"/g)||[]).length,14,"Do not remove DLC destination cards");
assert.equal((html.match(/class="dlc-index-card"/g)||[]).length,14);
assert.equal((html.match(/class="dlc-index-steps"/g)||[]).length,14);
const nav=html.match(/<nav class="atlas-article-nav"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
const originalNav=template.match(/<nav id="sideNav">([\s\S]*?)<\/nav>/)?.[1];
assert.ok(nav&&originalNav);
assert.equal((nav.match(/<a /g)||[]).length,25);
assert.equal(nav.replace(' aria-current="page"',"").trim(),originalNav.trim());
assert.match(nav,/href="index\.html#dimension" aria-current="page"/);
assert.match(html,/← Back to walkthrough/);
assert.match(html,/id="atlasArticleFeedback"/);
assert.match(html,/source-derived standalone index/);
assert.match(html,/original separate standalone Mega Dimension article/);
assert.match(html,/nine detailed Hyperspace map layouts remain uncaptured/);
assert.match(html,/adds no checkboxes and never writes saved data/);
assert.doesNotMatch(html,/<input[^>]*type="checkbox"|localStorage\.setItem|service_role_key|sk-proj-|github_pat_/);
assert.match(css,/@media\(max-width:600px\)/);
assert.match(css,/min-height:44px/);
for(const link of html.matchAll(/href="([^"]+)"/g)){
 const href=link[1];if(href.startsWith("#")||href.startsWith("http"))continue;
 const path=href.split("#")[0].split("?")[0];
 if(path)assert.ok(existsSync(new URL("../"+path,import.meta.url)),"Missing local route "+href);
}
for(const img of html.matchAll(/<img[^>]*src="([^"]+)"/g)){
 assert.ok(existsSync(new URL("../"+img[1],import.meta.url)),"Missing image "+img[1]);
}
console.log("PASS: 14 original DLC missions with source-exact steps and side request notes, 25-link menu, live local links, read-only page and responsive layout.");

// AT-346: difficulty estimates, temporary wild levels, and drain are distinct.
{
 const rankBlock=read("mega-dimension.html").split('id="portal-prep"')[1].split("</section>")[0];
 const actual=[...rankBlock.matchAll(/<tr><th scope="row">(\d)★<\/th><td>(\d+)<\/td><td>\+(\d+)<\/td><td>([\d.]+)<\/td><\/tr>/g)].map(m=>m.slice(1).map(Number));
 assert.deepEqual(actual,[[1,105,85,1],[2,120,95,1.6],[3,140,110,3.5],[4,170,125,7.5],[5,200,140,10]]);
 assert.match(rankBlock,/5 min 43 sec at 3★.*2 min 40 sec at 4★/);
 assert.match(rankBlock,/caught wild Pokémon return to their normal levels/);
 assert.match(read("hyperspace-maps.html"),/href="mega-dimension.html#portal-prep"/);
 const substitution="4 Hyper Kasib, 2 Hyper Chilan, 1 Hyper Charti and 1 Hyper Babiri";
 for(const file of ["legendaries.html","side-missions.html"])assert.ok(read(file).includes(substitution));
}

// AT-350: battle prep/route notes appear in all authored views and the generated index.
for (let n=1;n<=14;n++) {
 const pattern=new RegExp('<div class="mission-battle-plan" data-hyperspace-battle="'+n+'">([\\s\\S]*?)<\\/div>');
 const block=source.match(pattern)?.[1];assert.ok(block,n);
 for(const view of [html,journey,read("index.html")])assert.equal(view.match(pattern)?.[1],block,n);
}
assert.match(source,/Ice is still useful but no longer hits for four times damage/);
assert.match(source,/Desolate Land blocks Water damage/);

// AT-350: unused move slots must not be displayed or spoken as punctuation.
for (const i of [2, 8, 9]) {
 const block=source.match(new RegExp(`data-hyperspace-battle="${i}">([\\s\\S]*?)</div>`))[1];
 const moves=[...block.matchAll(/Moves: ([^.]+)\./g)];
 assert.equal(moves.length,6);
 for (const [, roster] of moves) {
  assert.equal(roster.split(', ').length,2);
  assert.doesNotMatch(roster, /(?:,\s*,|,\s*$|,\s*\(Plus\))/);
 }
 assert.match(block,/level 69 or 73/);
 assert.match(block,/is your partner/);
}
assert.match(source,/Mega Evolve that Pokémon during Korrina’s fight before you win, or the test starts again/);
