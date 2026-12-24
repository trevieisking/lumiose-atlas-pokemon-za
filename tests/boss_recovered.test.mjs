import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {runInNewContext} from "node:vm";
const read=name=>readFileSync(new URL("../"+name,import.meta.url),"utf8");
const html=read("boss-guide.html"),js=read("boss-guide.js"),css=read("boss-guide.css"),source=read("src/template.html"),dataJs=read("boss-guide-data.js");
const vm={window:{}};runInNewContext(dataJs,vm);
const cards=vm.window.ATLAS_ROGUE_BOSSES;
assert.equal(cards.length,28);
assert.deepEqual(["story","dlc","finale"].map(group=>cards.filter(c=>c.group===group).length),[16,10,2]);
assert.equal(new Set(cards.map(c=>c.id)).size,28);
assert.equal((html.match(/data-boss-card(?:\s|>)/g)||[]).length,28);
for(const c of cards){
  assert.ok(html.includes('id="'+c.id+'"'),"Missing boss "+c.name);
  for(const field of ["name","counter","move","watch","tactic"]){
    // Mission 09: retain the original PDF transcription, but the visible Absol
    // tactic has one documented gameplay clarification (Trainer collects orbs).
    if(c.id==="boss-01" && field==="tactic"){
      assert.equal(c.tactic,"Use the Lucario lent to you for this fight. Attack to release Mega Power, collect the orbs and Mega Evolve Lucario. Leave the large Dark Pulse circle before it hits, then use Fighting moves during Absol’s recovery.","Original Absol PDF tactic changed");
      const card=html.match(/<article class="boss-card" id="boss-01"[^>]*>[\s\S]*?<\/article>/)?.[0];
      assert.ok(card,"Missing exact Absol card");
      const reviewed="Use the Lucario lent to you for this fight. Attack with Lucario to release Mega Power orbs, run over them with your Trainer, then Mega Evolve Lucario when the gauge is full. Leave the large Dark Pulse circle before it hits, then use Fighting moves during Absol’s recovery.";
      assert.ok(card.includes("<p>"+reviewed+"</p>"),"Reviewed Mission 09 Absol tactic missing from its card");
      continue;
    }
    const escaped=c[field].replace(/&/g,"&amp;").replace(/</g,"&lt;");
    assert.ok(html.includes(escaped),"PDF transcription missing "+c.name+" / "+field);
  }
}
const nav=html.match(/<nav class="atlas-article-nav"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
const main=source.match(/<nav id="sideNav">([\s\S]*?)<\/nav>/)?.[1];
assert.ok(nav&&main);
assert.equal(nav.replace(' aria-current="page"',"").trim(),main.trim());
assert.equal((nav.match(/<a /g)||[]).length,25);
assert.match(html,/href="index.html#walkthrough"/);
assert.match(html,/id="atlasArticleFeedback"/);
assert.match(html,/id="bossSearch"/);
assert.match(html,/id="bossNoResults"/);
assert.match(css,/@media\(max-width:800px\)/);
assert.doesNotMatch(html+js+dataJs,/sb_secret_|service_role_key|sk-proj-|github_pat_/i);
assert.doesNotMatch(js,/\bfetch\s*\(|localStorage|sessionStorage/);
for(const name of ["index.html","journey.html","royale-guide.html","recovered-articles.css","recovered-articles.js","boss-guide.css","boss-guide.js","favicon.png","atlas-logo.png"])assert.ok(existsSync(new URL("../"+name,import.meta.url)),"Missing asset "+name);
const nodes={};
function node(dataset={}){return {dataset,value:"",hidden:false,textContent:"",attrs:{},events:{},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,v){this.events[k]=v}}}
const cardsUI=cards.map(c=>node({bossGroup:c.group,search:[c.name,c.where,c.counter,c.move,c.weak].join(" ").toLowerCase()}));
for(const id of ["bossSearch","bossStatus","bossNoResults"])nodes[id]=node();
const filters=["all","story","dlc","finale"].map(k=>node({bossFilter:k}));
runInNewContext(js,{document:{querySelectorAll:q=>q==="[data-boss-card]"?cardsUI:filters,getElementById:id=>nodes[id]}});
assert.equal(nodes.bossStatus.textContent,"28 of 28 boss cards shown");
filters[1].events.click();assert.equal(nodes.bossStatus.textContent,"16 of 28 boss cards shown");
filters[2].events.click();assert.equal(nodes.bossStatus.textContent,"10 of 28 boss cards shown");
nodes.bossSearch.value="darkrai";nodes.bossSearch.events.input();assert.equal(nodes.bossStatus.textContent,"1 of 28 boss cards shown");
nodes.bossSearch.value="not-a-boss";nodes.bossSearch.events.input();assert.equal(nodes.bossNoResults.hidden,false);
console.log("PASS: 28 PDF boss cards, 25-link menu, internal assets, responsive cards, offline filters and unchanged player state.");


/* AT-268: archive parity — every boss portrait must actually exist, or be an
 * already documented external HOME sprite. Do not silently break images again.
 * This check uses only read-only resources and never touches player progress. */
const homeCtx={window:{}};
runInNewContext(read("home-dex-data.js"),homeCtx);
const homeByNumber=new Map(homeCtx.window.ATLAS_HOME_SOURCE.records.map(r=>[r.number,r]));
const portraitSources=[...html.matchAll(/<article class="boss-card"[\s\S]*?<img\s+src="([^"]+)"\s+alt="([^"]+)"[^>]*>/g)]
  .map(m=>({src:m[1],alt:m[2]}));
assert.ok(portraitSources.length>=26,"All pictured boss cards need real source assets");
for(const {src,alt} of portraitSources){
  assert.match(alt,/species portrait/i,"Boss art must retain its form-accuracy disclosure");
  if(src.startsWith("https://")){
    const match=src.match(/^https:\/\/raw\.githubusercontent\.com\/PokeAPI\/sprites\/master\/sprites\/pokemon\/other\/home\/(\d+)\.png$/);
    assert.ok(match,"No unreviewed external boss-image host");
    const ref=homeByNumber.get(Number(match[1]));
    assert.ok(ref&&ref.image===src&&ref.imageSource==="external-sprite-fallback",
      "External boss art must match the already-working HOME guide's disclosed source");
  }else{
    assert.ok(existsSync(new URL("../"+src,import.meta.url)),"Broken local Rogue Mega Boss image: "+src);
  }
}
for(const n of [398,978,485,491,383,382,384,807]){
  const ref=homeByNumber.get(n);
  assert.ok(ref,"Missing species in trusted HOME source: "+n);
  assert.ok(html.includes('src="'+ref.image+'"'),"Broken boss gallery fallback for "+ref.name);
  assert.ok(!html.includes('src="dex-art/'+n+'.webp"'),"Missing image path has regressed for "+ref.name);
}
