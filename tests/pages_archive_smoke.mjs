import './atlas_dex_search.mjs';
import './atlas_calculators_unit.mjs';
import './atlas_donut_variants.mjs';
import assert from "node:assert/strict";
import fs from "node:fs";
import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import { chromium } from "playwright";

const base = "http://127.0.0.1:18795/";
const server = spawn("python3", ["-m", "http.server", "18795", "--bind", "127.0.0.1", "--directory", "_site"], {stdio:"ignore"});
let browser;
try {
  for (let n = 0; n < 30; n++) {
    try { if ((await fetch(base + "atlas-explorer.html")).ok) break; } catch {}
    await sleep(200);
  }
  assert.ok((await fetch(base + "atlas-explorer.html")).ok);
  assert.equal((await fetch(base + "ATLAS_DUAL_SITE_FIX_LEDGER.html")).status, 404);
  fs.mkdirSync("test-artifacts/pages-archive", {recursive:true});
  browser = await chromium.launch({channel:"chrome",headless:true,args:["--no-sandbox"]});
  for (const [name, width, height] of [["phone",393,852],["desktop",1440,900]]) {
    const page = await browser.newPage({viewport:{width,height},isMobile:name==="phone",hasTouch:name==="phone"});
    await page.route("**/*", route =>
      route.request().url().startsWith(base) ? route.continue() : route.abort());
    await page.goto(base + "atlas-explorer.html?collectible=screw%3A1", {waitUntil:"networkidle"});
    await page.locator("#aeCollectibleDirectory").waitFor({state:"visible"});
    const item = page.locator('[data-layer="item"]'), screw = page.locator('[data-layer="screw"]');
    assert.equal(await item.isChecked(),false);
    assert.equal(await screw.isChecked(),false);
    const snap = () => page.evaluate(() => localStorage.getItem("lumiose-atlas-reconstruction-v1"));
    const before = await snap();
    await item.check();
    assert.equal(await screw.isChecked(),false);
    assert.equal(await page.locator("#aeCollectiblePins button").count(),0);
    assert.equal(await snap(),before);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await page.locator("#aeViewport").screenshot({path:"test-artifacts/pages-archive/" + name + "-map.png"});
    // Exercise the published v48 copy from the same folder prefix as Pages.
    const v48 = base + "workspace-v48/dist/";
    // Cobalion: no provider request before deliberate play; preserve the exact return route.
    {
      const embedURL = "https://www.youtube-nocookie.com/embed/RABhGwofsvg?playsinline=1";
      let embedLoads = 0;
      const stubEmbed = async route => {
        embedLoads++;
        await route.fulfill({contentType:"text/html",body:"<!doctype html><title>Test player</title><body>Deterministic Atlas player test</body>"});
      };
      await page.route(embedURL, stubEmbed);
      await page.goto(v48 + "legendaries.html#legend-cobalion", {waitUntil:"domcontentloaded"});
      await page.locator("#legend-cobalion").getByRole("link",{name:"Cobalion: video and picture guide · Buddy Vidz"}).click();
      await page.waitForURL("**/cobalion-video-guide.html");
      await page.getByRole("heading",{name:"How to catch Cobalion in Hyperspace",exact:true}).waitFor();
      assert.equal(await page.locator("#video-player iframe").count(),0);
      assert.equal(embedLoads,0);
      const pictures = page.locator(".guide-frames img");
      assert.equal(await pictures.count(),3);
      for (const picture of await pictures.all()) {
        await picture.scrollIntoViewIfNeeded();
        const decoded = await picture.evaluate(async img => { await img.decode(); return img.naturalWidth > 0 && Boolean(img.alt); });
        assert.ok(decoded);
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      assert.equal(await page.locator('a[href*="youtube.com"], a[href*="youtu.be"]').count(),0);
      assert.equal(await page.locator('script[src="atlas-guide-player.js"]').count(),1);
      await page.getByRole("button",{name:"Load the Cobalion video"}).click();
      await page.frameLocator("#video-player iframe").getByText("Deterministic Atlas player test").waitFor();
      assert.equal(embedLoads,1);
      assert.equal(await page.locator("#video-player iframe").getAttribute("src"),embedURL);
      await page.getByRole("link",{name:"Return to Cobalion’s Legendary Fieldbook card"}).click();
      await page.waitForURL("**/legendaries.html#legend-cobalion");
      await page.unroute(embedURL, stubEmbed);
      console.log("Cobalion guide and simulated click-to-load passed on " + name);
    }
    // Hoopa: no provider request before deliberate play; preserve the exact return route.
    {
      const embedURL = "https://www.youtube-nocookie.com/embed/HWJm3PRWBzw?playsinline=1";
      let embedLoads = 0;
      const stubEmbed = async route => {
        embedLoads++;
        await route.fulfill({contentType:"text/html",body:"<!doctype html><title>Test player</title><body>Deterministic Atlas player test</body>"});
      };
      await page.route(embedURL, stubEmbed);
      await page.goto(v48 + "legendaries.html#legend-hoopa", {waitUntil:"domcontentloaded"});
      await page.locator("#legend-hoopa").getByRole("link",{name:"Hoopa Unbound: video and picture guide · Buddy Vidz"}).click();
      await page.waitForURL("**/hoopa-video-guide.html");
      await page.getByRole("heading",{name:"How to beat Hoopa Unbound",exact:true}).waitFor();
      assert.equal(await page.locator("#video-player iframe").count(),0);
      assert.equal(embedLoads,0);
      const pictures = page.locator(".guide-frames img");
      assert.equal(await pictures.count(),3);
      for (const picture of await pictures.all()) {
        await picture.scrollIntoViewIfNeeded();
        const decoded = await picture.evaluate(async img => { await img.decode(); return img.naturalWidth > 0 && Boolean(img.alt); });
        assert.ok(decoded);
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      assert.equal(await page.locator('a[href*="youtube.com"], a[href*="youtu.be"]').count(),0);
      assert.equal(await page.locator('script[src="atlas-guide-player.js"]').count(),1);
      await page.getByRole("button",{name:"Load the Hoopa video"}).click();
      await page.frameLocator("#video-player iframe").getByText("Deterministic Atlas player test").waitFor();
      assert.equal(embedLoads,1);
      assert.equal(await page.locator("#video-player iframe").getAttribute("src"),embedURL);
      await page.getByRole("link",{name:"Return to Hoopa’s Legendary Fieldbook card"}).click();
      await page.waitForURL("**/legendaries.html#legend-hoopa");
      await page.unroute(embedURL, stubEmbed);
      console.log("Hoopa guide and simulated click-to-load passed on " + name);
    }
    for (const route of ["battles.html", "index.html#battles"]) {
      await page.goto(v48 + route, {waitUntil:"domcontentloaded"});
      const panel = page.locator("#battles");
      const official = panel.getByRole("link", {name:"Official Ranked Battles news",exact:false});
      await official.waitFor({state:"visible"});
      assert.equal(await official.getAttribute("href"),"https://plza-news.pokemon-home.com/en/list");
      const archive = panel.locator("#ranked-season-x-archive");
      assert.equal(await archive.evaluate(el => el.open),false);
      await archive.locator("summary").click();
      assert.equal(await archive.evaluate(el => el.open),true);
      assert.equal(await archive.getByRole("link", {name:"official Season X notice"}).getAttribute("href"),"https://plza-news.pokemon-home.com/en/page/53.html");
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    }
    // Mission-local next steps: verify coverage and actually follow the shopping shortcut.
    await page.goto(v48 + "walkthrough.html#mission-3", {waitUntil:"domcontentloaded"});
    await page.locator("#mission-3 [data-atlas-mission-next]").waitFor({state:"visible"});
    assert.equal(await page.locator('[data-atlas-mission-next="story"]').count(),42);
    assert.equal(await page.locator('#mission-3 [data-atlas-mission-next] a[href="walkthrough.html#mission-4"]').count(),1);
    assert.equal(await page.locator('#mission-42 [data-atlas-mission-next] a[href$="#mission-43"]').count(),0);
    await page.goto(v48 + "mega-dimension.html#hyper-12", {waitUntil:"domcontentloaded"});
    await page.locator("#hyper-12 [data-atlas-mission-next]").waitFor({state:"visible"});
    assert.equal(await page.locator('[data-atlas-mission-next="hyperspace"]').count(),14);
    for(const id of [13,14]) assert.equal(await page.locator('#hyper-12 [data-atlas-mission-next] a[href="mega-dimension.html#hyper-'+id+'"]').count(),1);
    await page.goto(v48 + "legendaries.html#legend-kyogre", {waitUntil:"domcontentloaded"});
    await page.locator("#legend-kyogre").getByRole("link",{name:"How to dodge Primal Kyogre’s beams"}).click();
    await page.waitForURL("**/mega-dimension.html#kyogre-origin-pulse");
    const primal = page.locator('#hyper-14 .mission-battle-plan');
    await primal.locator('#kyogre-origin-pulse').waitFor({state:"visible"});
    assert.match(await primal.innerText(),/thin blue lines.*open lane.*more than once.*whole volley ends/is);
    assert.match(await primal.innerText(),/Revive.*Energy Ball.*same attempt/s);
    await page.goto(v48 + "legendaries.html#legend-groudon", {waitUntil:"domcontentloaded"});
    await page.locator("#legend-groudon").getByRole("link",{name:"How to dodge Primal Groudon’s lava"}).click();
    await page.waitForURL("**/mega-dimension.html#groudon-shifting-lava");
    const magma = page.locator('#hyper-13 .mission-battle-plan');
    await magma.locator('#groudon-shifting-lava').waitFor({state:"visible"});
    assert.match(await magma.innerText(),/recall your Pokémon.*patch that stays dark.*next dark patch.*last eruption/is);
    assert.match(await magma.innerText(),/Solar Beam.*separate attack.*dodge the sweep/s);
    await page.goto(v48 + "side-missions.html#quest-112", {waitUntil:"domcontentloaded"});
    const nextBerry = page.locator("#quest-112 [data-atlas-mission-next]");
    await nextBerry.waitFor({state:"visible"});
    assert.equal(await page.locator('[data-atlas-mission-next="side"]').count(),203);
    assert.equal(await page.locator('#quest-EX3 [data-atlas-mission-next] a[href="side-missions.html#quest-EX2"]').count(),1);
    const progressBeforeNext = await page.evaluate(() => localStorage.getItem("lumiose-atlas-side-progress"));
    await nextBerry.getByRole("link",{name:"Calculate what berries you still need to buy"}).click();
    await page.waitForURL("**/index.html?berry-order=112#berries");
    await page.locator('[data-berry-total]').waitFor({state:"visible"});
    await page.waitForFunction(()=>document.querySelector('[data-berry-total]')?.textContent==="₽3,600");
    await page.locator('[data-in-bag]').first().fill("8");
    await page.waitForFunction(()=>document.querySelector('[data-berry-total]')?.textContent==="₽2,960");
    assert.equal(await page.evaluate(() => localStorage.getItem("lumiose-atlas-side-progress")),progressBeforeNext);
    await page.goto(v48 + "index.html#sidequests:quest-112", {waitUntil:"domcontentloaded"});
    await page.locator('#tracker-quest-112 [data-atlas-mission-next] a[href*="berry-order"]').waitFor({state:"visible"});

    // New map is opt-in. Follow its actual navigation and verify no false pickup pin.
    await page.goto(v48+"atlas-explorer.html",{waitUntil:"domcontentloaded"});
    await page.getByRole("link",{name:/Open 3D map/}).click();
    await page.waitForURL("**/lumiose-3d.html");
    await page.getByRole("button",{name:"Pokémon Centers",exact:true}).click();
    assert.match(await page.locator("#city-result-status").innerText(),/9 results/);
    await page.locator("#city-search").fill("Vernal");
    await page.locator("#city-list").getByRole("button",{name:/Vernal Pokémon Center/}).click();
    assert.match(await page.locator("#city-selection").innerText(),/In-game map symbol/);
    await page.getByRole("button",{name:"Holovators",exact:true}).click();
    assert.match(await page.locator("#city-result-status").innerText(),/21 results.*approach/);
    await page.getByRole("button",{name:"Pickups",exact:true}).click();
    await page.locator("#city-floor").selectOption("roof");
    await page.locator("#city-list").getByRole("button",{name:/Great Ball/}).click();
    assert.match(await page.locator("#city-selection").innerText(),/Rooftop.*Vert Sector 6/s);
    await page.locator("#city-models .gazebo-roof-0").first().waitFor({state:"attached"});
    assert.equal(await page.locator("#city-models .gazebo-roof-0").count(),4);
    assert.equal(await page.locator('#city-pins [data-kind="pickups"]').count(),0);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    const cityRows = page.locator("#city-list");
    const model = page.locator("#city-models");
    await page.locator("#city-floor").selectOption("all");
    await cityRows.getByRole("button",{name:/Rare Candy.*Old Building/s}).click();
    assert.match(await page.locator("#city-selection").innerText(),/Inside a building.*Old Building/s);
    assert.equal(await model.evaluate(el=>el.style.display),"none");
    // Switch again before the Great Ball animation can paint a frame.
    const cameraDuringSwitch = await page.evaluate(async () => {
      const button = id => document.querySelector('#city-list button[data-city-id="'+id+'"]');
      const surface = document.querySelector("#city-surface");
      const before = surface.style.transform;
      button("vert-6-southwest-gazebo-roof-great-ball").click();
      button("vert-7-rare-candy-waterway").click();
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      return {before,after:surface.style.transform};
    });
    assert.equal(cameraDuringSwitch.after,cameraDuringSwitch.before);
    assert.match(await page.locator("#city-selection").innerText(),/Coulant Waterway/);
    assert.equal(await model.evaluate(el=>el.style.display),"none");
    await cityRows.getByRole("button",{name:/Great Ball/}).click();
    await model.waitFor({state:"visible"});
    await page.getByRole("link",{name:"See pickup photos"}).click();
    await page.waitForURL("**/collectible-fieldbook.html#vert-6-southwest-gazebo-roof-great-ball");
    await page.locator("#vert-6-southwest-gazebo-roof-great-ball").waitFor({state:"visible"});
    await page.locator("#vert-6-southwest-gazebo-roof-great-ball img").first().scrollIntoViewIfNeeded();
    await page.waitForFunction(()=>document.querySelector("#vert-6-southwest-gazebo-roof-great-ball img")?.naturalWidth>0);

    const failedLocal = [];
    page.on("response", r => { if (r.url().startsWith(base) && r.status() >= 400) failedLocal.push(r.url()); });
    await page.addInitScript(() => {
      window.atlasSpoken = [];
      window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
      Object.defineProperty(window, "speechSynthesis", { value: {
        getVoices: () => [{name:"Local English test",lang:"en-GB",localService:true}],
        speak(u) { window.atlasSpoken.push(u.text); u.onstart?.(); setTimeout(() => u.onend?.({elapsedTime:1}), 0); },
        cancel() {}, addEventListener() {}, removeEventListener() {},
      }});
    });
    // Calculators are intentionally read-only with respect to the saved guide.
    await page.goto(v48 + "shiny-hunting.html#shiny-odds-calculator");
    const hunt = page.locator("#shiny-odds-calculator");
    await hunt.locator("[data-spawns]").fill("1000");
    assert.equal(await hunt.locator("[data-shiny-chance]").innerText(),"21.66%");
    await hunt.locator("[data-shiny-charm]").check();
    assert.equal(await hunt.locator("[data-shiny-chance]").innerText(),"62.34%");
    assert.ok(await hunt.locator("[data-shiny-per]").isVisible());
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1));
    await page.goto(v48 + "index.html#berries");
    const basket = page.locator("#berry-shopping-calculator");
    await basket.getByRole("button",{name:"Load Side Mission 112"}).click();
    assert.equal(await basket.locator("[data-berry-total]").innerText(),"₽3,600");
    await basket.locator("[data-in-bag]").first().fill("8");
    assert.equal(await basket.locator("[data-berry-total]").innerText(),"₽2,960");
    assert.equal(await basket.locator("[data-berry-shopping] a").count(),3);
    await basket.getByRole("button",{name:"Clear list"}).click();
    assert.equal(await basket.locator("[data-berry-total]").innerText(),"₽0");
    assert.ok(await page.locator("#donutLab").isVisible());
    const donutBook = page.locator("#donutLab");
    await donutBook.getByRole("button",{name:"Special",exact:true}).click();
    assert.equal(await donutBook.locator(".donut-card:visible").count(),5);
    assert.equal(await donutBook.locator("[data-donut-variant]").count(),32);
    for (const [id,choice,berry,count,slots] of [
      ["omega",3,"Hyper Colbur Berry",1,7],
      ["alpha",1,"Hyper Haban Berry",1,8],
      ["delta",2,"Hyper Colbur Berry",1,8],
    ]) {
      const options = donutBook.locator('[data-alternate-order="'+id+'"]');
      const optionCount=id==="delta"?7:6;
      await options.locator("summary").click();
      assert.equal(await options.locator("[data-donut-variant]:visible").count(),optionCount);
      const variant=options.locator('[data-donut-variant="'+id+'-'+choice+'"]');
      await variant.getByRole("button",{name:/load into donut planner/}).click();
      const selected=await donutBook.locator("#donutSlots select").evaluateAll(rows=>rows.map(node=>node.value));
      assert.equal(selected.filter(Boolean).length,slots);
      assert.equal(selected.filter(name=>name===berry).length,count);
      assert.ok((await donutBook.locator("#donutResult").innerText()).includes(slots+" BERRIES"));
      assert.ok(await variant.evaluate(node=>node.scrollWidth<=node.clientWidth+1));
      await options.locator("summary").click();
    }
    await donutBook.getByRole("button",{name:"Clear recipe",exact:true}).click();
    assert.ok(await donutBook.locator("#donutResult .donut-blank").isVisible());
    await page.goto(v48 + "mega-dimension.html#hyperspace-quick-start");
    const goals = page.locator("#hyperspace-quick-start");
    assert.equal(await goals.getByRole("link").count(),3);
    await goals.getByRole("link",{name:"Compare 4★ farming mixes"}).click();
    assert.match(await page.locator("#hyperspace-berry-farming").innerText(),/5 Hyper Wacan.*3 Hyper Passho/);
    await page.getByRole("link",{name:"Open 4★ mixes in the Berry Book"}).click();
    await page.waitForURL("**/index.html?donut=farming#berries");
    const farmingBook = page.locator("#donutLab");
    await farmingBook.locator('[data-recipe-filter="4★"][aria-pressed="true"]').waitFor();
    for (const [flavor,energy] of [["Sour","1,960"],["Bitter","2,240"]]) {
      const recipe=farmingBook.locator(".donut-card:visible").filter({hasText:flavor+" with Courier berries"});
      assert.match(await recipe.innerText(),new RegExp(energy));
    }
    await page.goto(v48 + "mega-dimension.html#hyper-12");
    await page.locator("#hyper-12").getByRole("link",{name:"Compare recipe mixes"}).click();
    await page.waitForURL("**/index.html?donut=delta#berries");
    const delta = page.locator('#donutLab [data-alternate-order="delta"][open]');
    await delta.waitFor();
    assert.equal(await delta.locator("[data-donut-variant]:visible").count(),7);
    assert.equal(await page.locator('#donutLab [data-alternate-order][open]').count(),1);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));


    for (const [order,energy,minutes,berries] of [
      ["delta","4,380","7:18",["Hyper Babiri Berry","Hyper Babiri Berry","Hyper Haban Berry","Hyper Haban Berry","Hyper Colbur Berry","Hyper Colbur Berry","Hyper Roseli Berry","Hyper Payapa Berry"]],
      ["plasma","4,530","7:33",["Hyper Haban Berry","Hyper Babiri Berry","Hyper Babiri Berry","Hyper Babiri Berry","Hyper Babiri Berry","Hyper Chilan Berry","Hyper Roseli Berry","Hyper Roseli Berry"]],
    ]) {
      await page.goto(v48 + "index.html?donut="+order+"#berries");
      const group = page.locator('#donutLab [data-alternate-order="'+order+'"][open]');
      const variant = group.locator('[data-donut-variant="'+order+'-7"]');
      await variant.waitFor();
      const comparison = await variant.innerText();
      assert.ok(comparison.includes(energy+" Donut Energy") && comparison.includes(minutes+" at ordinary 5★ drain"),order);
      await variant.getByRole("button",{name:/load into donut planner/}).click();
      assert.deepEqual(await donutBook.locator("#donutSlots select").evaluateAll(rows=>rows.map(node=>node.value)),berries);
      assert.match(await donutBook.locator("#donutResult").innerText(),/cannot roll Catching Power/);
      assert.ok(await variant.evaluate(node=>node.scrollWidth<=node.clientWidth+1));
    }
    await donutBook.getByRole("button",{name:"5★",exact:true}).click();
    await donutBook.locator(".donut-card:visible").filter({hasText:"5★ catching and encounters"}).getByRole("button",{name:"Try in planner"}).click();
    assert.match(await donutBook.locator("#donutResult").innerText(),/Possible focus: Encounter frequency and catching/);
    await donutBook.getByRole("button",{name:"Clear recipe",exact:true}).click();
    await basket.getByRole("button",{name:"Read Aloud",exact:true}).click();
    await page.waitForFunction(()=>window.atlasSpoken.join(" ").includes("Choose up to three regular berries"));
    assert.ok(await basket.evaluate(node=>node.scrollWidth<=node.clientWidth+1));
    assert.equal(await snap(),before);
    await page.goto(base + "guide.html");
    await page.getByRole("link", {name:/Full Atlas v48 guide/}).click();
    assert.ok(page.url().startsWith(v48));
    await page.goto(v48 + "index.html#walkthrough");
    const check = page.locator('[data-check="3"]');
    await check.check();
    await page.reload();
    assert.ok(await check.isChecked());
    assert.equal(await snap(), before, "Existing GitHub edition save changed");
    await page.goto(v48 + "walkthrough.html#mission-3");
    const mission = page.locator("#mission-3");
    assert.match(await mission.innerText(), /Pichu/i);
    await mission.getByRole("button", {name:"Read Aloud",exact:true}).first().click();
    await page.waitForFunction(() => window.atlasSpoken.some(t => t.includes("Pichu")));
    // Test the real pointer path; the route used to paint over these controls at desktop width.
    for (const direct of [false, true]) {
      await page.goto(v48 + (direct ? "index.html#sidequests:quest-33" : "index.html#home"));
      const tracker = page.locator("#tracker-quest-33");
      if (!direct) {
        await page.locator('#sideNav a[data-view="sidequests"]').click();
        await page.getByRole("searchbox", {name:"Search side missions"}).fill("Who Has the Bigger Magikarp");
        await tracker.locator("details.side-route > summary").click();
      }
      const fieldNotes = tracker.locator("details.side-route");
      const controls = fieldNotes.locator(":scope > div > [data-atlas-speech-controls]");
      await controls.waitFor({state:"visible"});
      assert.equal(await fieldNotes.locator(":scope > div").count(), 1);
      const play = controls.getByRole("button", {name:"Read Aloud",exact:true});
      // Bring the control clear of the fixed phone toolbar before testing the hit target.
      await play.evaluate(node => node.scrollIntoView({block:"center", inline:"nearest", behavior:"instant"}));
      const target = await play.evaluate(node => {
        const b = node.getBoundingClientRect();
        const hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
        return {ok:node.contains(hit), hit:hit?.className, top:b.top, bottom:b.bottom, screen:innerHeight};
      });
      assert.ok(target.ok, name + " tracker Read Aloud must receive pointer input: " + JSON.stringify(target));
      const mark = tracker.getByRole("checkbox", {name:"Mark side mission 33 complete"});
      const beforeMark = await mark.isChecked();
      await play.click();
      await page.waitForFunction(() => /go during the day/i.test(window.atlasSpoken.join(" ")) &&
        /at night, alpha staryu/i.test(window.atlasSpoken.join(" ")));
      assert.equal(await mark.isChecked(), beforeMark);
    }
    await page.goto(v48 + "journey.html#mission-26");
    assert.match(await page.locator("#mission-26").innerText(), /Lebanne/);
    await page.goto(v48 + "index.html#pokedex");
    const dex = page.getByRole("button",{name:"Pichu, show stats and where to find it"});
    await dex.waitFor();
    await dex.click();
    await page.goto(v48 + "atlas-explorer.html");
    await page.waitForFunction(() => document.querySelector("#aeMapImage")?.naturalWidth > 0);
    await page.goto(v48 + "collectible-fieldbook.html#magenta-9-wild-zone-18-gate-colorful-screw");
    const photos = page.locator("#magenta-9-wild-zone-18-gate-colorful-screw");
    assert.equal(await photos.locator("img").count(),5);
    if (!(await photos.evaluate(el => el.open))) await photos.locator("summary").click();
    await photos.locator("a:has(img)").first().click();
    await page.waitForFunction(() => document.querySelector("dialog[open] img")?.naturalWidth > 0);
    await page.locator("dialog[open]").getByRole("button",{name:"Close",exact:true}).click();

    // Every guide route gets a nearby map link; only checked places get a photo.
    await page.goto(v48 + "walkthrough.html");
    await page.locator('#mission-42 [data-atlas-route-map="story"]').waitFor();
    assert.equal(await page.locator('[data-atlas-route-map="story"]').count(),42);
    const cityOnly = page.locator('#mission-37 [data-atlas-route-map="story"]');
    assert.match(await cityOnly.innerText(),/does not show Tarragon/);
    assert.equal(await cityOnly.locator("img").count(),0);
    const rareMap = page.locator('#mission-20 [data-atlas-route-map="story"]');
    assert.equal(await rareMap.getByRole("link",{name:"View photos: Taunt in Canal Access"}).count(),1);
    const refPhotos = rareMap.getByRole("tab",{name:"Photos",exact:true});
    const refMaps = rareMap.getByRole("tab",{name:"Maps",exact:true});
    assert.equal(await refPhotos.getAttribute("aria-selected"),"true");
    await refMaps.click();
    assert.equal(await refMaps.getAttribute("aria-selected"),"true");
    assert.ok(await rareMap.getByRole("tabpanel",{name:"Maps",exact:true}).getByRole("link").first().isVisible());
    await refMaps.press("ArrowRight");
    assert.equal(await refPhotos.getAttribute("aria-selected"),"true");

    assert.equal(await rareMap.locator('a[href^="sewers.html"]').count(),0);
    // The pickup figure is in its own step; zoom never navigates out of Atlas.
    const figures = [
      [19,"main-access","optional detour","sewers/main-access/sewer-map.svg"],
      [20,"old-building-rare-candy","green chair","bleu-8-old-building-rare-candy/pickup-warehouse.webp"],
      [20,"canal-access-taunt","electrical switches","sewers-canal-access-taunt/pickup-by-electrical-switches.webp"]
    ];
    for (const surface of ["walkthrough.html","journey.html","index.html#walkthrough"]) {
      await page.goto(v48 + surface);
      const interactive=surface.startsWith("index");
      let prior;
      for(const [mission,key,phrase,src] of figures) {
        if(interactive && mission!==prior) {
          const toggle=page.locator('button[data-expand="'+mission+'"]');
          await toggle.click();
        }
        prior=mission;
        const fig=page.locator('#mission-'+mission+' [data-atlas-step-photo="'+key+'"]');
        assert.equal(await fig.count(),1);
        assert.match(await fig.evaluate(el=>el.closest("li").textContent),new RegExp(phrase,"i"));
        assert.ok((await fig.locator("img").getAttribute("src")).endsWith(src));
        const thumb=fig.locator(":scope > a");
        await thumb.scrollIntoViewIfNeeded();
        await page.waitForFunction(sel=>document.querySelector(sel+' img')?.naturalWidth>0, '[data-atlas-step-photo="'+key+'"]');
        const before=page.url();
        await thumb.click();
        const zoom=page.locator("dialog.atlas-photo-viewer[open]");
        await zoom.waitFor({state:"visible"});
        await page.waitForFunction(()=>document.querySelector("dialog.atlas-photo-viewer[open] img")?.naturalWidth>0);
        await zoom.getByRole("button",{name:"Actual size",exact:true}).click();
        await zoom.getByRole("button",{name:"Close",exact:true}).click();
        await page.waitForFunction(sel=>document.activeElement===document.querySelector(sel), '[data-atlas-step-photo="'+key+'"] > a');
        assert.equal(page.url(),before);
      }
      if(interactive){
        const toggle=page.locator('button[data-expand="20"]');
        await toggle.click();
        await toggle.click();
        assert.equal(await page.locator('#mission-20 [data-atlas-step-photo]').count(),2);
      }
    }
    // Open a specific pickup list without stale filters or losing the mission.
    await page.goto(v48 + "index.html#items");
    const originalProgress=await page.evaluate(()=>localStorage.getItem("lumiose-atlas-progress"));
    const itemSearch=page.locator("#itemSearch");
    const cube=page.locator("#itemResults .pickup").filter({hasText:"Zygarde Cube"});
    const zone20=page.locator('#itemZoneTabs [data-item-zone="20"]');
    await itemSearch.fill("Work Up");
    await page.locator("#itemResults .pickup").filter({hasText:"Work Up"}).first().waitFor();
    await page.goto(v48 + "index.html#walkthrough");
    const mission42=page.locator("#mission-42");
    // Wait until the area data has arrived before opening the mission.
    await mission42.locator('[data-pickup="20-0"]').waitFor({state:"attached"});
    await mission42.locator("[data-expand]").click();
    const pickupJump=mission42.locator('[data-items-zone="20"]');
    await pickupJump.click();
    await page.waitForURL("**/index.html#items:zone-20");
    assert.match(await zone20.getAttribute("class"),/active/);
    assert.equal(await itemSearch.inputValue(),"");
    await cube.waitFor();
    await page.reload();
    await cube.waitFor();
    assert.match(await zone20.getAttribute("class"),/active/);
    await page.goBack();
    await page.waitForURL("**/index.html#walkthrough:mission-42:pickups-20");
    await pickupJump.waitFor();
    assert.equal(await mission42.locator("[data-expand]").getAttribute("aria-expanded"),"true");
    await page.waitForFunction(()=>document.activeElement===document.querySelector('#mission-42 [data-items-zone="20"]'));
    assert.equal(await page.evaluate(()=>localStorage.getItem("lumiose-atlas-progress")),originalProgress);

    // Alpha close-ups should select the right detail, even after Zone 12.
    await page.goto(v48 + "index.html#alphas");
    const alphaSearch=page.locator("#alphaSearch");
    const alphaJump=page.locator('#alphaGrid [data-open-zone="20"]');
    const mapDetail=page.locator("#mapZoneDetail");
    await alphaSearch.fill("20");
    await alphaJump.click();
    await mapDetail.getByText(/Wild Zone 20 · enlarged area/).waitFor();
    await page.locator('#mapZones [data-select-zone="12"]').click();
    await mapDetail.getByText(/Wild Zone 12 · enlarged area/).waitFor();
    await page.goto(v48 + "index.html" + new URL(page.url()).search + "#alphas");
    await alphaJump.click();
    await mapDetail.getByText(/Wild Zone 20 · enlarged area/).waitFor();
    assert.match(await page.locator('#mapZones [data-select-zone="20"]').getAttribute("class"),/selected/);
    assert.equal(new URL(page.url()).searchParams.get("area"),"wz-20");
    // The selected map’s equivalent pickup jump also clears any old filters.
    const mapAddress = v48 + "index.html" + new URL(page.url()).search;
    await page.goto(mapAddress + "#items");
    await itemSearch.fill("Work Up");
    await page.goto(mapAddress + "#maps");
    await mapDetail.getByRole("button",{name:/Show all .* pickups/}).click();
    await page.waitForURL(mapAddress + "#items:zone-20").catch(error => {
      throw new Error("The map pickup jump should retain the map address and select the item zone; observed "+page.url(),{cause:error});
    });
    await cube.waitFor();
    assert.equal(await itemSearch.inputValue(),"");

    await page.goto(v48 + "side-missions.html#quest-33");
    await page.locator('#quest-33 [data-atlas-route-map="side"]').waitFor();
    assert.equal(await page.locator('[data-atlas-route-map="side"]').count(),203);
    const sideMap = page.locator('#quest-33 [data-atlas-route-map="side"]');
    assert.match(await sideMap.locator("img").getAttribute("src"),/wild-zone-02-closeup/);
    await sideMap.locator(".atlas-guide-link-row a").filter({hasText:"Wild Zone 2"}).click();
    await page.waitForURL("**/maps.html#zone-2");
    assert.equal(await page.locator("#zone-2 figure img").first().getAttribute("src"),"assets/atlas/wild-zones/wild-zone-02-closeup.png");
    for (const [path, scope] of [["side-missions.html#quest-51","#quest-51"],["index.html#sidequests:quest-51","#tracker-quest-51"],["journey.html",'li:has(> a[href="side-missions.html#quest-51"])']]) {
      await page.goto(v48 + path);
      const mission51=page.locator(scope);
      if(path==="journey.html") {
        await page.locator("#mission-19 > details.route-quests > summary").filter({hasText:"Side requests to check during this chapter"}).click();
        await mission51.locator(":scope > details.route-answer > summary").click();
      }
      const pickup=mission51.locator('a[href="hair-beauty-guide.html#flabebe-route"]');
      await pickup.click();
      await page.waitForURL("**/hair-beauty-guide.html#flabebe-route");
      assert.match(await page.locator("#flabebe-route h2").innerText(), /all five Flabébé colours/);
    }
    await page.goto(v48 + "index.html#sidequests:quest-33");
    const localSide = page.locator('#tracker-quest-33 [data-atlas-route-map="side"]');
    await localSide.waitFor({state:"visible"});
    assert.equal(await localSide.locator("img").getAttribute("src"),null,"Do not load tracker thumbnails until requested");
    await localSide.locator("summary").click();
    await page.waitForFunction(() => document.querySelector('#tracker-quest-33 [data-atlas-route-map] img')?.naturalWidth > 0);
    await page.goto(v48 + "journey.html");
    await page.locator('#mission-42 [data-atlas-route-map="story"]').waitFor();
    assert.equal(await page.locator('[data-atlas-route-map="side"]').count(),203);
    assert.equal(await page.locator('[data-atlas-route-map="hyperspace"]').count(),14);
    await page.goto(v48 + "index.html#dimension");
    const dynamicHyper = page.locator('[data-atlas-route-map="hyperspace"]');
    await dynamicHyper.first().waitFor();
    assert.equal(await dynamicHyper.count(),14);
        const reportRequests = [];
    const relayPattern = /^https:\/\/xzxqfrvqdgkzwujbkdbk\.supabase\.co\/functions\/v1\/lumiose-atlas-feedback(?:-github)?$/;
    await page.route(relayPattern, async route => {
      const req = route.request();
      const cors = {"access-control-allow-origin":"*","access-control-allow-headers":"content-type","access-control-allow-methods":"POST, OPTIONS"};
      if (req.method() === "OPTIONS") return route.fulfill({status:204,headers:cors});
      assert.equal(req.method(),"POST");
      reportRequests.push({url:req.url(),body:req.postDataBuffer().toString("latin1"),type:req.headers()["content-type"]});
      return route.fulfill({status:reportRequests.length === 1 ? 502 : 201,headers:cors,
        json:{saved:reportRequests.length !== 1}});
    });
    const review = page.getByRole("button",{name:"Rate / report"});
    const share = page.getByRole("button",{name:"Share this guide page"});
    const feedback = page.getByRole("dialog",{name:"Help us improve the guide"});
    assert.ok(await share.isVisible());
    assert.ok(await review.isVisible());
    assert.equal(await feedback.isVisible(),false);
    await review.click();
    await feedback.waitFor();
    assert.match(await feedback.getByRole("link",{name:"Private feedback admin"}).getAttribute("href"),/feedback-owner\.html/);
    const choose = feedback.getByRole("button",{name:"Choose photo"});
    await choose.waitFor();
    assert.equal(reportRequests.length,0,"Opening feedback must not send data");
    const details = feedback.getByLabel("Where, and what should we check?");
    const submit = feedback.getByRole("button",{name:"Send report"});
    await details.fill("QA test report, not submitted to production.");
    await feedback.getByRole("button",{name:"Rate 4 out of 5"}).click();
    await submit.click();
    await feedback.getByText(/Your feedback is still here/).waitFor();
    assert.match(await details.inputValue(),/QA test report/);
    assert.equal(reportRequests[0].url.endsWith("-github"),true);
    assert.match(JSON.parse(reportRequests[0].body).details,/Guide rating: 4\/5/);
    await feedback.locator("[data-photo-file]").setInputFiles("workspace-v48/dist/favicon.png");
    await submit.click();
    await feedback.getByText("Thank you! Your feedback was saved.").waitFor();
    assert.equal(reportRequests.length,2);
    assert.equal(reportRequests[1].url.endsWith("-github"),false);
    assert.match(reportRequests[1].type,/multipart\/form-data/);
    assert.match(reportRequests[1].body,/filename="report.jpg"/);
    assert.equal(await details.inputValue(),"");
    await page.keyboard.press("Escape");
    assert.equal(await review.getAttribute("aria-expanded"),"false");
    assert.deepEqual([...new Set(failedLocal)], [], "Broken local requests in v48 Pages copy");
    await page.goto(v48 + "items.html#zone-1");
    const fieldSearch = page.locator("#field-item-search");
    for (const [query, anchor] of [["Work Up","wild-zone-1-work-up-rooftop-terrace"],
      ["TM103","wild-zone-1-work-up-rooftop-terrace"],["Swift","wild-zone-2-swift-central-island"],
      ["TM 027","wild-zone-2-swift-central-island"]]) {
      await fieldSearch.fill(query);
      const link = page.locator("#field-item-zones").getByRole("link",{name:/Photo directions/});
      assert.equal(await link.count(),1);
      assert.equal(await link.getAttribute("href"),"collectible-fieldbook.html#"+anchor);
    }
    await page.locator("#field-item-zones").getByRole("link",{name:/Photo directions/}).click();
    assert.equal(new URL(page.url()).hash, "#wild-zone-2-swift-central-island");
    await page.evaluate(() => {
      localStorage.setItem("lumiose-atlas-side-progress",'["23","EX3"]');
      localStorage.setItem("lumiose-atlas-items",'["1-10","1-1"]');
    });
    await page.goto(v48 + "index.html#items");
    await page.locator("#itemSearch").fill("Work Up");
    const workUp = page.locator('#itemResults [data-pickup="1-10"]');
    await workUp.waitFor();
    assert.equal(await workUp.isChecked(),true);
    for (const id of ["17","23","120","EX3"]) {
      await page.goto(v48 + "side-missions.html#quest-" + id);
      await page.locator("#quest-"+id).getByRole("link",{name:/Track this request/}).click();
      assert.equal(new URL(page.url()).hash,"#sidequests:quest-"+id);
      const card = page.locator("#tracker-quest-"+id);
      await card.locator("details[open]").waitFor();
      assert.equal(await card.evaluate(el => el === document.activeElement),true);
      assert.equal(await card.locator("input").isChecked(),["23","EX3"].includes(id));
    }
    assert.equal(await page.evaluate(() => localStorage.getItem("lumiose-atlas-side-progress")),'["23","EX3"]');
    assert.equal(await page.evaluate(() => localStorage.getItem("lumiose-atlas-items")),'["1-10","1-1"]');
    await page.goto(v48 + "items.html#zone-16");
    for (const query of ["Liquidation", "TM076", "TM 076"]) {
      await fieldSearch.fill(query);
      assert.match(await page.locator("#zone-16 .item-list > li:visible").innerText(), /behind the northern fountain.*Alpha Ampharos/);
    }
    await page.evaluate(() => localStorage.setItem("lumiose-atlas-items", '["1-10","1-1","16-0","16-1"]'));
    await page.goto(v48 + "index.html#items");
    await page.locator("#itemSearch").fill("Liquidation");
    const liquidation = page.locator('#itemResults [data-pickup="16-1"]');
    await liquidation.waitFor();
    assert.equal(await liquidation.isChecked(), true);
    await page.locator("#itemSearch").fill("Moon Stone");
    const moonStone = page.locator('#itemResults [data-pickup="16-0"]');
    await moonStone.waitFor();
    assert.equal(await moonStone.isChecked(), true);
    await page.goto(v48 + "side-missions.html#quest-100");
    const starmie = page.locator("#quest-100");
    await starmie.getByRole("button", {name:"Read Aloud",exact:true}).first().click();
    await page.waitForFunction(() => window.atlasSpoken.join(" ").includes("Moon Stone"));
    assert.match(await starmie.innerText(), /₽2,800, Eviolite, Big Pearl/);
    assert.equal(await starmie.getByRole("link",{name:/Wild Zone 16 pickup checklist/}).getAttribute("href"),"items.html#zone-16");
    await starmie.getByRole("link",{name:/Track this request/}).click();
    const starmieTracker = page.locator("#tracker-quest-100");
    await starmieTracker.locator("details[open]").waitFor();
    assert.match(await starmieTracker.innerText(), /Moon Stone from the glow in front of the northern fountain/);
    assert.equal(await starmieTracker.locator("input").isChecked(),false);
    assert.equal(await page.evaluate(() => localStorage.getItem("lumiose-atlas-side-progress")),'["23","EX3"]');
    assert.equal(await page.evaluate(() => localStorage.getItem("lumiose-atlas-items")),'["1-10","1-1","16-0","16-1"]');
    await page.goto(v48 + "side-missions.html#quest-4");
    const sommi = page.locator("#quest-4");
    await sommi.getByRole("button",{name:"Read Aloud",exact:true}).first().click();
    await page.waitForFunction(() => window.atlasSpoken.join(" ").includes("Roar by the chimney"));
    assert.match(await sommi.innerText(), /₽1,200, Exp. Candy S ×3, Fresh Water ×1/);
    const stops = [
      ["TM005 Roar photos","rouge-plaza-cafe-pokemon-amie-roar-rooftop",5],
      ["Lower blue-sign scaffold","rouge-plaza-west-lower-blue-sign-scaffold-colorful-screw",5],
      ["Higher scaffold below the web bridge","rouge-plaza-west-upper-web-bridge-scaffold-colorful-screw",5]
    ];
    for (const [name,slug,count] of stops) {
      await page.goto(v48 + "side-missions.html#quest-4");
      await sommi.getByRole("link",{name,exact:true}).click();
      assert.equal(new URL(page.url()).hash,"#"+slug);
      const gallery = page.locator("#"+slug);
      assert.equal(await gallery.locator("img").count(),count);
      if (!(await gallery.evaluate(el => el.open))) await gallery.locator("summary").click();
      await gallery.locator("a:has(img)").last().click();
      await page.waitForFunction(() => document.querySelector("dialog[open] img")?.naturalWidth > 0);
      await page.locator("dialog[open]").getByRole("button",{name:"Close",exact:true}).click();
    }
    await page.goto(v48 + "items.html#tm-019");
    assert.match(await page.locator("#tm-019").innerText(),/ladder.*Roto-Glide.*white web bridge/);
    await page.locator("#tm-019").getByRole("link",{name:"See Power Gem pickup photos"}).click();
    assert.equal(new URL(page.url()).hash,"#vert-9-hotel-z-rooftop-power-gem");
    for (const slug of ["vert-9-hotel-z-rooftop-power-gem","bleu-3-aymlis-park-scaffold-colorful-screw"]) {
      await page.goto(v48 + "collectible-fieldbook.html#" + slug);
      const entry = page.locator("#" + slug);
      assert.equal(await entry.locator("img").count(),5);
      if (!(await entry.evaluate(el => el.open))) await entry.locator("summary").click();
      await entry.locator("a:has(img)").last().click();
      await page.waitForFunction(() => document.querySelector("dialog[open] img")?.naturalWidth > 0);
      await page.locator("dialog[open]").getByRole("button",{name:"Close",exact:true}).click();
    }
    await page.goto(v48 + "collectible-fieldbook.html#vert-9-hotel-z-rooftop-power-gem");
    const powerGem = page.locator("#vert-9-hotel-z-rooftop-power-gem");
    if (!(await powerGem.evaluate(el => el.open))) await powerGem.locator("summary").click();
    await powerGem.getByRole("link",{name:"Glide and web bridge help"}).click();
    await page.waitForURL("**/walkthrough.html#mission-16");
    assert.match(await page.locator("#mission-16").innerText(),/bunched up.*damaging ranged move.*stretched flat/);
    for (const [n, name, slug, count] of [[8,"Thunder Wave","vert-8-hotel-z-courtyard-thunder-wave",5],[52,"Earth Power","wz15-cafe-ultimo-rooftop-earth-power",5],[62,"Flamethrower","wz17-north-rooftop-flamethrower",5],[74,"Shadow Ball","coulant-waterway-rooftop-shadow-ball",5],[101,"Electroweb","bleu-7-courtyard-electroweb",4]]) {
      const tm = "tm-" + String(n).padStart(3,"0");
      await page.goto(v48 + "items.html#" + tm);
      await page.locator("#" + tm).getByRole("link",{name:"See " + name + " photos",exact:true}).click();
      assert.equal(new URL(page.url()).hash,"#" + slug);
      const card = page.locator("#" + slug);
      assert.equal(await card.locator("img").count(),count);
      if (!(await card.evaluate(el => el.open))) await card.locator("summary").click();
      await card.locator("a:has(img)").first().click();
      await page.waitForFunction(() => document.querySelector("dialog[open] img")?.naturalWidth > 0);
      await page.locator("dialog[open]").getByRole("button",{name:"Close",exact:true}).click();
      assert.equal(await card.getByRole("link",{name:new RegExp(name + " in the Item Atlas")}).getAttribute("href"),"items.html#" + tm);
    }
    await page.goto(v48 + "sector-maps.html");
    await page.locator('a.cta[href="#find-a-street"]').and(page.getByRole("link",{name:"Find a street",exact:true})).click();
    assert.equal(new URL(page.url()).hash,"#find-a-street");
    const streetIndex = page.locator("#find-a-street");
    assert.equal(await streetIndex.locator("details").count(),14);
    assert.equal(await page.locator("article.extra-sector").count(),48);
    for(const [road,sector,originalMap] of [["hibernal-avenue","rouge-8"],["north-boulevard","jaune-11"],["saison-canal","vert-1"],["autumnal-avenue","magenta-2","20261126_151459.jpg"],["rouge-street","rouge-1","20261126_143129.jpg"]]) {
      await streetIndex.locator("#street-"+road+" summary").click();
      const link = streetIndex.locator("#street-"+road+' a[href="#'+sector+'"]');
      assert.ok(await link.isVisible());
      await link.click();
      assert.equal(new URL(page.url()).hash,"#"+sector);
      assert.equal(await page.locator("#"+sector+" figure.atlas-source-map img").count(),1);
      if(originalMap) {
        const photo=page.locator("#"+sector+" .sector-context-photo a");
        assert.equal(await photo.getAttribute("href"),"assets/atlas/sector-context/"+originalMap);
        await photo.locator("img").evaluate(async img=>{await img.decode();});
      }
      assert.equal(await page.evaluate(() => localStorage.getItem("lumiose-atlas-side-progress")),'["23","EX3"]');
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth<=innerWidth+2),"street index page must not overflow horizontally");
    await page.goto(v48 + "sector-maps.html#vert-8");
    assert.equal(await page.locator("#vert-8").getByRole("link",{name:"TM008 Thunder Wave courtyard photos"}).getAttribute("href"),"collectible-fieldbook.html#vert-8-hotel-z-courtyard-thunder-wave");
    await page.goto(v48 + "maps.html#zone-15");
    assert.equal(await page.locator("#zone-15").getByRole("link",{name:"TM052 Earth Power rooftop photos"}).getAttribute("href"),"collectible-fieldbook.html#wz15-cafe-ultimo-rooftop-earth-power");
    const galleryData = await (await fetch(v48 + "collectible-photo-register.json")).json();
    assert.equal(galleryData.counts.photos,543);
    assert.equal(galleryData.counts.collectibleFinds,110);
    assert.ok(galleryData.entries.slice(-35).every(e => e.atlasCoordinate === null && e.canonicalChecklistId === null));
    assert.equal(galleryData.latestBatch.photos,55);
    for(const find of galleryData.entries.slice(-35)) {
      const marker = page.locator("#"+find.id);
      await page.goto(v48 + "collectible-fieldbook.html#" + find.id);
      assert.equal(await marker.evaluate(e=>e.open),true);
      assert.equal(await marker.locator("img").count(),find.photos.length);
      await marker.locator("img").last().evaluate(async img=>{await img.decode();});
      assert.equal(await page.evaluate(() => localStorage.getItem("lumiose-atlas-side-progress")),'["23","EX3"]');
    }
    const photoCatchup = await (await fetch(v48 + "collectible-intake-catchup.json")).json();
    assert.equal(photoCatchup.entries.length,51);
    assert.equal(photoCatchup.entries.flatMap(entry=>entry.photos).length,222);
    await page.goto(v48+"collectible-fieldbook.html#hotel-z-northwest-scaffold-hidden-nest-ball");
    for(const entry of photoCatchup.entries) {
      const card=page.locator("#"+entry.id);
      assert.equal(await card.count(),1);
      const srcs=await card.locator("img").evaluateAll(imgs=>imgs.map(img=>img.getAttribute("src")));
      for(const photo of entry.photos) assert.ok(srcs.includes(photo.path), entry.id+" missing "+photo.path);
    }
    const hiddenNest=page.locator("#hotel-z-northwest-scaffold-hidden-nest-ball");
    assert.equal(await hiddenNest.evaluate(el=>el.open),true);
    await hiddenNest.locator("img").last().evaluate(async img=>{await img.decode();});
    assert.equal(await page.evaluate(()=>localStorage.getItem("lumiose-atlas-side-progress")),'["23","EX3"]');
    await page.goto(v48 + "sector-maps.html#jaune-4");
    const jaune = page.locator("#jaune-4");
    await jaune.getByRole("link",{name:"Open the Jaune pickup routes"}).click();
    await page.waitForURL("**/collectible-fieldbook.html#jaune-pickup-route");
    assert.equal(await page.locator("#jaune-pickup-route li").count(),13);
    await page.goto(v48 + "sector-maps.html#vert-6");
    await page.locator("#vert-6").getByRole("link",{name:"More Jaune and Vert pickup routes"}).click();
    await page.waitForURL("**/collectible-fieldbook.html#jaune-vert-pickup-route");
    const nextBatch = page.locator("#jaune-vert-pickup-route");
    assert.equal(await nextBatch.locator("li").count(),11);
    await page.goto(v48 + "maps.html#zone-11");
    await page.locator("#zone-11").getByRole("link",{name:"Screw #69 rooftop photos by Saison Canal"}).click();
    assert.equal(await page.locator("#wz11-northwest-canal-roof-colorful-screw").getByRole("link",{name:"Open existing Screw #69"}).getAttribute("href"),"index.html?screw=69#items");
    await page.goto(v48 + "collectible-fieldbook.html#vert-3-6-pickup-route");
    assert.equal(await page.locator("#vert-3-6-pickup-route li").count(),11);
    assert.match(await page.locator("main").innerText(), /543 photographs/);
    for (const [sector, id] of [["vert-6","vert-6-le-nah-rooftop-luxury-ball"],["vert-3","vert-3-courtyard-hedge-super-potion"]]) {
      await page.goto(v48 + "sector-maps.html#" + sector);
      await page.locator("#" + sector + ' a[href="collectible-fieldbook.html#' + id + '"]').click();
      await page.waitForURL("**/collectible-fieldbook.html#" + id);
      await page.locator("#" + id + "[open]").waitFor();
      assert.equal(await page.locator("#" + id + " img").count(),5);
    }
    await page.goto(v48 + "collectible-fieldbook.html#vert-6-le-nah-rooftop-luxury-ball");
    const trimmedThumb = page.locator("#vert-6-le-nah-rooftop-luxury-ball .field-trim").first();
    await trimmedThumb.locator("img").evaluate(img => img.decode());
    assert.ok(await trimmedThumb.evaluate(a => {
      const img=a.querySelector("img");
      return a.href===img.src && a.getBoundingClientRect().height < img.getBoundingClientRect().height;
    }));
    await trimmedThumb.click();
    await page.waitForFunction(path => [...document.querySelectorAll('dialog[open] img')].some(i=>i.src.endsWith(path) && i.naturalHeight===1153), "assets/atlas/collectibles/vert-6-le-nah-rooftop-luxury-ball/map-neighbourhood.jpg", {timeout:7000});
    await page.locator("dialog[open]").getByRole("button",{name:"Close",exact:true}).click();
    const galleryIndex = await (await fetch(v48 + "atlas-search-index.json")).json();
    for (const id of ["vert-6-le-nah-rooftop-luxury-ball","vert-6-south-boulevard-planter-antidote","vert-6-south-boulevard-roof-shiny-stone","vert-6-south-park-scaffold-rare-candy","vert-6-southwest-gazebo-roof-great-ball","vert-6-southeast-park-roof-iron","vert-6-upper-pool-islet-potion","vert-6-coulant-railing-awakening","vert-3-coulant-west-bridge-lamp-great-ball","vert-3-courtyard-fountain-great-ball","vert-3-courtyard-hedge-super-potion"]) assert.equal(galleryIndex.entries.find(e=>e.id==="photo-"+id).href,"collectible-fieldbook.html#"+id);
    assert.equal(galleryIndex.entries.find(e => e.id === "photo-vert-9-hotel-z-rooftop-power-gem").tmNumber,19);
    assert.equal(galleryIndex.entries.find(e => e.id === "photo-bleu-3-aymlis-park-scaffold-colorful-screw").screwPhotoSector,"bleu 3");
    await page.goto(v48 + "sector-maps.html#magenta-2");
    await page.locator("#magenta-2").getByRole("link",{name:"See the courtyard scaffold photos"}).click();
    const courtyard = page.locator("#magenta-2-lysandre-cafe-courtyard-colorful-screw");
    assert.equal(await courtyard.count(),1);
    assert.deepEqual(await courtyard.locator("img").evaluateAll(imgs => imgs.map(img => img.getAttribute("src").split("/").at(-1))),[
      "approach.jpg","map-neighbourhood.jpg","map-close.jpg","pickup-confirmation.jpg",
      "approach.webp","map-wide.webp","map-neighbourhood.webp","map-close.webp","pickup-confirmation.webp"
    ]);
    for (const [sector, pickup] of [["magenta-2","magenta-2-courtyard-upper-scaffold-ultra-ball"],["rouge-1","rouge-1-bank-of-kalos-steps-antidote"]]) {
      await page.goto(v48 + "sector-maps.html#" + sector);
      const section = sector + "-pickup-photos";
      await page.locator("#" + sector + ' a[href="collectible-fieldbook.html#' + section + '"]').click();
      await page.waitForURL("**/collectible-fieldbook.html#" + section);
      const gallery = page.locator("#" + pickup);
      await gallery.locator("summary").click();
      assert.equal(await gallery.getAttribute("open"),"");
      assert.equal(await gallery.locator("img").count(),5);
      const img = gallery.locator('img[src$="/pickup-confirmation.webp"]');
      assert.ok(await img.evaluate(async el => { await el.decode(); return el.naturalWidth > 0; }));
    }
    assert.equal(await page.evaluate(() => localStorage.getItem("lumiose-atlas-side-progress")),'["23","EX3"]');
    await page.goto(v48 + "items.html#zone-15");
    for (const q of ["Earth Power","TM052","TM 052"]) {
      await fieldSearch.fill(q);
      assert.match(await page.locator("#zone-15 li:visible").innerText(), /Café Action!.*Roto-Glide.*Hibernal Avenue Holovator/);
    }
    await page.evaluate(() => localStorage.setItem("lumiose-atlas-items", '["1-10","1-1","16-0","16-1","15-4"]'));
    await page.goto(v48 + "index.html#items");
    await page.locator("#itemSearch").fill("Earth Power");
    const earthPower = page.locator('#itemResults [data-pickup="15-4"]');
    await earthPower.waitFor();
    assert.equal(await earthPower.isChecked(),true);
    await page.goto(v48 + "side-missions.html#quest-80");
    const lift = page.locator("#quest-80");
    await lift.getByRole("button",{name:"Read Aloud",exact:true}).first().click();
    await page.waitForFunction(() => window.atlasSpoken.join(" ").includes("Earth Power is near Larvitar"));
    await lift.getByRole("link",{name:"Larvitar in the Pokédex",exact:true}).click();
    const larvitar = page.locator('[data-city-capture-note="206"]');
    await larvitar.waitFor();
    await larvitar.getByText("Wild Zone levels and conditions",{exact:true}).click();
    assert.match(await larvitar.innerText(), /Roto-Glide.*projectile move.*Earth Power/s);
    assert.equal(await larvitar.getByRole("link",{name:/Earth Power and both Wild Zone 15 roof routes/}).getAttribute("href"),"items.html#zone-15");
    assert.equal(await page.evaluate(() => localStorage.getItem("lumiose-atlas-items")),'["1-10","1-1","16-0","16-1","15-4"]');
    await page.goto(v48 + "walkthrough.html#mission-42");
    const zygarde = page.locator("#mission-42");
    assert.equal(await page.locator(".walkthrough-pickup-links").count(),42);
    assert.equal(await page.getByRole("link",{name:/Open map and illustrated pickup list/}).count(),0);
    assert.equal(await page.locator("#mission-5 .walkthrough-pickup-links a").count(),5);
    assert.equal(await page.locator('#mission-19 .walkthrough-pickup-links a').getAttribute("href"),"sewers.html#pickup-heading");
    assert.equal(await page.locator('#mission-37 .walkthrough-pickup-links a').getAttribute("href"),"#mission-37-pickups");
    const pickupsBeforeJump=await page.evaluate(() => localStorage.getItem("lumiose-atlas-items"));
    await zygarde.getByRole("link",{name:/Wild Zone 20 pickup list/}).click();
    await page.waitForURL("**/items.html#zone-20");
    assert.match(await page.locator("#zone-20").innerText(), /WILD ZONE 20.*Zygarde Cube/s);
    const finalZone = page.locator("#zone-20");
    const fixedBeforeRandom=await finalZone.locator(".item-list > li").allTextContents();
    assert.equal(fixedBeforeRandom.length,67);
    assert.match(fixedBeforeRandom[1], /large dark rock.*lamppost/);
    assert.match(fixedBeforeRandom[7], /Max Revive.*northeast.*bench/);
    assert.match(fixedBeforeRandom[8], /Draco Meteor.*shipping container/);
    assert.match(fixedBeforeRandom[9], /Full Restore.*southwest/);
    assert.match(fixedBeforeRandom[10], /Poke Ball.*Unverified.*Skip it for the photo sweep/);
    assert.equal(fixedBeforeRandom.slice(11).filter(row=>/Hidden.*Chance/.test(row)).length,56);
    assert.equal(await page.locator("#field-item-zones article .item-list li > span > small").count(),265);
    assert.match(await page.locator("#zone-6 .item-list").innerText(), /TM041.*Water Pulse.*rooftop terrace/s);
    assert.equal(await page.evaluate(() => localStorage.getItem("lumiose-atlas-items")),pickupsBeforeJump);
    await finalZone.locator(".item-list > li").filter({hasText:"Full Restore"}).getByRole("link",{name:"Photo directions"}).click();
    const fullRestoreGallery = page.locator("#wild-zone-20-prism-tower-southwest-full-restore");
    await fullRestoreGallery.locator("figure").first().waitFor();
    assert.equal(await fullRestoreGallery.locator("figure img").count(),5);
    const loadedPhoto = fullRestoreGallery.locator("figure img").first();
    await loadedPhoto.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelector("#wild-zone-20-prism-tower-southwest-full-restore figure img").naturalWidth > 0);
    assert.equal(await page.locator("#wild-zone-20-photo-sweep details").count(),9);
    await page.goto(v48 + "walkthrough.html#mission-42");
    const battleVideo = zygarde.getByRole("link", {name:/Watch Trev.*Zygarde fight/});
    assert.equal(await battleVideo.count(),1);
    assert.equal(await battleVideo.getAttribute("href"),"https://www.youtube.com/watch?v=fuNasrR4ZkQ");
    assert.equal(await zygarde.locator("iframe").count(),0);
    await zygarde.getByRole("link",{name:"Open this strategy in Boss Battles",exact:true}).click();
    assert.equal(new URL(page.url()).hash,"#zygarde-fight");
    const plan = page.locator("#zygarde-fight");
    assert.match(await plan.innerText(),/level 94 Gardevoir.*triangular gaps/s);
    assert.match(await plan.innerText(),/Draining Kiss.*Moonblast/s);
    assert.equal(await plan.locator("iframe").count(),0);
    assert.equal(await plan.getByRole("link",{name:/Watch Trev.*Zygarde fight/}).getAttribute("href"),"https://www.youtube.com/watch?v=fuNasrR4ZkQ");
    await plan.getByRole("button",{name:"Read Aloud",exact:true}).first().click();
    await page.waitForFunction(() => window.atlasSpoken.join(" ").includes("triangular gaps"));
    await page.goto(v48 + "index.html#bosses");
    await page.getByRole("link",{name:"Zygarde: team, dodge timing and all three phases",exact:true}).click();
    assert.equal(new URL(page.url()).hash,"#zygarde-fight");
    await page.goto(v48 + "walkthrough.html#mission-42");
    await zygarde.getByRole("button",{name:"Read Aloud",exact:true}).first().click();
    await page.waitForFunction(() => {
      const spoken = window.atlasSpoken.join(" ");
      return spoken.includes("Draining Kiss") && spoken.includes("triangular gaps");
    });
    await page.goto(v48 + "journey.html#mission-42");
    assert.equal(await page.locator("#mission-42").locator('a[href="https://www.youtube.com/watch?v=fuNasrR4ZkQ"]').count(),1);
    await page.goto(v48 + "walkthrough.html#mission-39");
    const floette = page.locator("#mission-39");
    assert.match(await floette.innerText(), /Thunderbolt, Moonblast, Psychic and Shadow Ball.*neutral damage/s);
    assert.match(await floette.innerText(), /Steel or Poison coverage/);
    await floette.getByRole("button",{name:"Read Aloud",exact:true}).first().click();
    await page.waitForFunction(() => window.atlasSpoken.join(" ").includes("pure Fairy Mega Floette for neutral damage"));
    await page.goto(v48 + "journey.html#mission-39");
    assert.match(await page.locator("#mission-39").innerText(), /Move clear of Light of Ruin/);
    await page.goto(v48+"index.html#home");
    assert.match(await page.locator("#homeTitle").innerText(), /Interactive Pokémon Legends: Z-A Online Walkthrough Guide/);
    assert.match(await page.title(),/Atlas: The Interactive Pokémon Legends: Z-A Online Walkthrough Guide/);
    assert.match(await page.locator('meta[property="og:description"]').getAttribute("content"), /Read Aloud.*save your progress/);
    await page.locator("#sideNav").getByRole("link",{name:/A–Z guide index/}).click();
    await page.getByRole("heading",{name:"Atlas Guide Index",exact:true}).waitFor();
    const directory=page.getByRole("searchbox",{name:"Search topics"});
    await directory.fill("waterfall");
    const found=page.locator("[data-guide-result]:visible");
    assert.equal(await found.count(),1);
    assert.equal(await found.locator("a").getAttribute("href"),"maps.html#sewer-maps");
    await directory.fill("zzzznoresult");
    await page.getByText(/No topic matched/).waitFor();
    await directory.fill("");
    assert.ok(await found.count()>=30);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    for (const entry of ["index.html#maps","walkthrough.html#mission-19","coverage.html","guide-directory.html","sewers.html#photos"]) {
      await page.goto(v48 + entry);
      const trigger=page.getByRole("button",{name:"Search Atlas",exact:true});
      await trigger.waitFor();
      const previous=page.url();
      const beforeSearch = await page.evaluate(() => window.scrollY);
      await trigger.click();
      const overlay=page.getByRole("dialog",{name:"Search Atlas",exact:true});
      await overlay.waitFor();
      await overlay.getByRole("searchbox").fill("Waterfall");
      const result=overlay.locator(".atlas-search-results li").filter({hasText:/TM098.*Waterfall/s}).first();
      await result.waitFor();
      assert.match(await result.innerText(), /Waterfall/);
      assert.match(await result.getByRole("link").getAttribute("href"), /sewers[.]html#main-sewers-waterfall$/);
      assert.equal(page.url(), previous);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await overlay.getByRole("button",{name:"Close search",exact:true}).click();
      assert.equal(await overlay.isVisible(),false);
      assert.equal(page.url(),previous);
      assert.ok(await trigger.evaluate(el=>el===document.activeElement));
      // Chromium can round the reconstructed scroll position by one CSS pixel after closing a dialog.
      assert.ok(Math.abs(await page.evaluate(() => window.scrollY)-beforeSearch)<=1,"Search must not jump the page");
    }
    await page.getByRole("button",{name:"Search Atlas",exact:true}).click();
    const pickupSearch=page.getByRole("dialog",{name:"Search Atlas",exact:true});
    const pickupQuery=pickupSearch.getByRole("searchbox");
    for (const [query, hrefs] of [
      ["Autumnal Avenue",["sector-maps.html#magenta-2"]],
      ["Rouge Street",["sector-maps.html#rouge-1"]],
      ["Bank of Kalos Antidote",["collectible-fieldbook.html#rouge-1-bank-of-kalos-steps-antidote"]],
      ["Magenta Sector 2 upper scaffold Ultra Ball",["collectible-fieldbook.html#magenta-2-courtyard-upper-scaffold-ultra-ball"]],
      ["Rouge Sector 1 Screw photos",["collectible-fieldbook.html#rouge-1-courtyard-low-tarp-crate-colorful-screw","collectible-fieldbook.html#rouge-1-courtyard-upper-sign-colorful-screw"]],
      ["Colorful Screw 23",["index.html?screw=23#items"]],
    ]){
      await pickupQuery.fill(query);
      for(const href of hrefs) await pickupSearch.locator('a[href$="'+href+'"]').waitFor({timeout:10000});
    }
    const findZygarde=page.getByRole("dialog",{name:"Search Atlas",exact:true});
    await findZygarde.getByRole("searchbox").fill("Zygarde finale");
    await findZygarde.getByRole("link",{name:/Zygarde/}).first().waitFor();
    for (const [query, destination, answer] of [
      ["Main Mission 4", "walkthrough.html#mission-4", /Main Mission 04:/],
      ["Hyperspace Mission 1", "mega-dimension.html#hyper-1", /Hyperspace Mission 01:/],
      ["Side Mission EX3", "side-missions.html#quest-EX3", /Raging Lightning/],
      ["Wild Zone 01", "maps.html#zone-1", /Wild Zone 1/],
      ["WZ15", "maps.html#zone-15", /Wild Zone 15/],
      ["Colourful Screw 4", "index.html?screw=4#items", /Colorful Screw #4/],
      ["Sewers Map", "maps.html#sewer-maps", /Lumiose Sewers Map/],
      ["where to catch Abra", "index.html?dex=lumiose&pokemon=Abra#pokedex", /ladder.*roofs/],
      ["Pikachu weaknesses", "index.html?dex=lumiose&pokemon=Pikachu#pokedex", /2×: Ground/],
      ["Alolan Meowth", "index.html?dex=hyperspace&pokemon=Meowth#pokedex", /1★ Dark: Lv. 17–19/],
      ["Wash Rotom", "index.html?dex=hyperspace&pokemon=Rotom#pokedex", /5★ Electric: Lv. 54–56/],
      ["Dratini evolution", "index.html?dex=lumiose&pokemon=Dratini#pokedex", /Dragonair.*30/],
      ["where to catch Feebas", "index.html?dex=hyperspace&pokemon=Feebas#pokedex", /Water 2★/],
      ["Goomy sewers", "index.html?dex=lumiose&pokemon=Goomy#pokedex", /Side Mission 57/],
      ["TM001", "collectible-fieldbook.html#vert-5-headbutt-coulant-waterway", /blue storefront/],
      ["tm5", "collectible-fieldbook.html#rouge-plaza-cafe-pokemon-amie-roar-rooftop", /Sommi/],
      ["TM 009", "collectible-fieldbook.html#magenta-3-flip-turn-rooftop", /Flip Turn/],
      ["TM095", "collectible-fieldbook.html#sewers-canal-access-taunt", /electrical panels/],
      ["TM098", "sewers.html#main-sewers-waterfall", /Waterfall/],
      ["TM026", "items.html#tm-026", /Aymlis Park/],
      ["TM 049", "items.html#tm-049", /inner courtyard/],
      ["TM030", "items.html#tm-030", /level 21/],
      ["TM 108", "items.html#tm-108", /360 Mega Shards/],
      ["TM144", "items.html#tm-144", /Side Mission 124/],
      ["TM160", "items.html#tm-160", /Meganium/],
      ["Alpha Dratini", "alphas.html#alpha-dratini-rooftops", /Restaurant Le Nah/],
      ["Alpha Darkrai", "alphas.html#limits", /no obtainable Alpha form/],
      ["Alpha Gholdengo", "alphas.html#dlc-roster", /Alpha Gimmighoul.*999/],
      ["Arena Bonus Ball", "mega-dimension.html#survey-point-routes", /gold Bonus Ball before leaving/],
      ["Arena boss not changing", "mega-dimension.html#survey-point-routes", /keeps the same boss/],
      ["Zygarde Gardevoir", "boss-guide.html#zygarde-fight", /Draining Kiss/],
      ["Nihil Light", "boss-guide.html#nihil-light", /Core Enforcer/],
      ["night light", "boss-guide.html#nihil-light", /Zygardite/],
      ["how to beat Heatran", "legendaries.html#legend-heatran", /quadruple damage/],
      ["Heatranite", "legendaries.html#legend-heatran", /receive Heatranite/],
      ["Great Ball Wild Zone 4", "items.html#zone-4", /behind a grave/],
    ]) {
      await findZygarde.getByRole("searchbox").fill(query);
      await page.waitForFunction(([href, source]) => {
        const first = document.querySelector("#atlas-search-overlay .atlas-search-results li");
        return first?.querySelector("a")?.href.endsWith(href) && new RegExp(source).test(first.textContent);
      }, [destination, answer.source]);
    }
    await page.keyboard.press("Escape");
    assert.equal(await findZygarde.isVisible(),false);

    // Existing photo find IDs and checklist numbers are independent.
    const openAtlasSearch = async (query) => {
      await page.getByRole("button",{name:"Search Atlas",exact:true}).click();
      const search=page.getByRole("dialog",{name:"Search Atlas",exact:true});
      await search.getByRole("searchbox").fill(query);
      return search;
    };
    for (const [query, label, dest, heading] of [
      ["Alpha Darkrai", "Darkrai", "alphas.html#limits", /Which Pokémon cannot be Alpha/],
      ["Arena Bonus Ball", "Rogue Mega Arena rewards and Survey Points", "mega-dimension.html#survey-point-routes", /How to earn Hyperspace Survey Points/],
      ["bench reset portals", "Refresh Hyperspace distortions", "mega-dimension.html#survey-point-routes", /How to earn Hyperspace Survey Points/],
      ["night light", "Nihil Light: Mega Zygarde boss tip", "boss-guide.html#nihil-light", /Trev’s postgame tip/],
      ["how to beat Heatran", "Rogue Mega Heatran boss fight", "legendaries.html#legend-heatran", /^Heatran$/],
    ]) {
      const search = await openAtlasSearch(query);
      await search.getByRole("link",{name:label,exact:true}).click();
      await page.waitForURL("**/"+dest);
      await page.locator("#"+dest.split("#")[1]).getByRole("heading",{name:heading}).waitFor();
    }
    const refreshPanel = page.locator("#survey-point-routes");
    await page.goto(base+"workspace-v48/dist/mega-dimension.html#survey-point-routes");
    assert.match(await refreshPanel.innerText(), /resting won’t change its boss.*only comes from a Special Scan/s);
    assert.match(await refreshPanel.innerText(), /4★ Wild or Battle distortion.*Hyper Colbur or Hyper Chilan/s);
    assert.equal(await refreshPanel.getByRole("link",{name:"Plan your donut in the Berry Book"}).getAttribute("href"),"index.html#berries");
    await page.evaluate(() => localStorage.setItem("lumiose-atlas-screws","[4]"));
    const screwState = () => page.evaluate(() => localStorage.getItem("lumiose-atlas-screws"));
    for(const [n,checked] of [[4,true],[66,false]]){
      const search=await openAtlasSearch("where is Screw "+n);
      const link=search.getByRole("link",{name:new RegExp("Colorful Screw #"+n+"$")});
      await link.click();
      await page.waitForURL("**/index.html?screw="+n+"#items");
      const box=page.locator('[data-screw="'+n+'"]');
      await box.waitFor({state:"visible"});
      await page.waitForFunction(n=>{
        const row=document.activeElement;
        const rect=row.getBoundingClientRect();
        return !!row.querySelector('[data-screw="'+n+'"]') && rect.top>=0 && rect.bottom<=innerHeight;
      },n).catch(async error => {
        const observed=await box.evaluate(el=>{
          const row=el.closest('.screw-row'), rect=row.getBoundingClientRect();
          return {number:el.dataset.screw, focused:document.activeElement===row, focus:document.activeElement?.tagName, top:rect.top, bottom:rect.bottom, viewport:innerHeight, scrollY};
        });
        throw new Error('Screw deep-link focus/viewport: '+JSON.stringify(observed),{cause:error});
      });
      assert.equal(await box.isChecked(),checked);
      assert.equal(await screwState(),"[4]");
    }
    {
      const search=await openAtlasSearch("Screw photos Magenta 9");
      const hits=search.locator(".atlas-search-results li");
      await search.getByRole("link",{name:/Café Triste upper scaffold/}).waitFor();
      assert.equal(await hits.count(),3);
      assert.match(await hits.nth(1).innerText(),/purple banner/);
      assert.match(await hits.nth(2).innerText(),/short metal stairs/);
      await search.getByRole("link",{name:/Wild Zone 18 gate lower landing/}).click();
      await page.waitForURL("**/collectible-fieldbook.html#magenta-9-wild-zone-18-gate-colorful-screw");
      const photo=page.locator("#magenta-9-wild-zone-18-gate-colorful-screw img").first();
      await photo.scrollIntoViewIfNeeded();
      await page.waitForFunction(()=>document.querySelector("#magenta-9-wild-zone-18-gate-colorful-screw img")?.naturalWidth > 0);
      assert.equal(await screwState(),"[4]");
    }
    {
      const search=await openAtlasSearch("Screw photos");
      await search.getByRole("link",{name:"Colorful Screw photos",exact:true}).click();
      await page.waitForURL("**/collectible-fieldbook.html#screw");
      assert.equal(await screwState(),"[4]");
    }


    await page.goto(v48 + "index.html");
    {
      const search=await openAtlasSearch("Vivillon gift");
      await search.getByRole("link",{name:"Poké Ball Pattern Vivillon Mystery Gift",exact:true}).click();
      await page.waitForURL("**/rewards.html#gift-poke-ball-vivillon");
      const vivillon=page.locator("#gift-poke-ball-vivillon");
      assert.match(await vivillon.innerText(), /26 FEBRUARY 2027, 01:59 UTC/i);
      assert.match(await vivillon.innerText(), /Get via Internet.*No password/s);
    }
    {
      const search=await openAtlasSearch("Alpha Steelix");
      await search.getByRole("link",{name:"Steelix",exact:true}).click();
      await page.waitForURL("**/index.html?dex=lumiose&pokemon=Steelix#pokedex");
      const steelix=page.locator("#dex-base-198.open");
      await steelix.waitFor();
      assert.match(await steelix.locator('[data-acquisition-kind="mission"]').innerText(), /Lv\. 70 Alpha Steelix.*Wild Zone 3.*knocking it out/);
      assert.match(await steelix.locator('[data-acquisition-kind="trade"]').innerText(), /Onix.*Metal Coat/);
      assert.equal(await steelix.getByRole("link",{name:"Main Mission 40 walkthrough",exact:true}).getAttribute("href"),"walkthrough.html#mission-40");
      await steelix.getByRole("link",{name:"Stone Emporium",exact:true}).click();
      await page.waitForURL("**/shops.html#shop-stones");
      assert.match(await page.locator("#shop-stones").innerText(), /Steelixite/);
    }
    await page.getByRole("button",{name:"Search Atlas",exact:true}).click();
    const dexAnswer=page.getByRole("dialog",{name:"Search Atlas",exact:true});
    await dexAnswer.getByRole("searchbox").fill("Yveltal code");
    await dexAnswer.getByRole("link",{name:"Shiny Yveltal Mystery Gift",exact:true}).click();
    const gift=page.locator("#gift-shiny-yveltal");
    await gift.waitFor();
    const giftArt = gift.getByRole("img", {name:"Shiny Yveltal with red and white wings"});
    await giftArt.scrollIntoViewIfNeeded();
    assert.equal(await giftArt.evaluate(async img => { await img.decode(); return img.naturalWidth; }),475);
    assert.ok(await giftArt.isVisible());
    await gift.getByRole("button",{name:/Read Aloud/}).first().waitFor();
    assert.match(await gift.innerText(), /10 December 2026.*4 February 2027/s);
    assert.doesNotMatch(await gift.innerText(), /CELEBRATE30TH/);
    assert.match(await page.locator("#gift-shiny-xerneas").innerText(), /CELEBRATE30TH/);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await gift.getByRole("link",{name:"Level 75 story encounter"}).click();
    await page.locator("#legend-yveltal").waitFor();
    await page.locator("#legend-yveltal").getByRole("link",{name:"Shiny Yveltal Mystery Gift"}).click();
    await gift.waitFor();
    await page.getByRole("button",{name:"Search Atlas",exact:true}).click();
    await dexAnswer.getByRole("searchbox").fill("what level does Abra evolve");
    await page.waitForFunction(() => /Kadabra.*Lv\. 16/.test(document.querySelector("#atlas-search-overlay .atlas-search-results li")?.textContent || ""));
    await dexAnswer.getByRole("searchbox").fill("how do I evolve Pichu into Pikachu");
    await page.waitForFunction(() => /From Pichu.*160 friendship/.test(document.querySelector("#atlas-search-overlay .atlas-search-results li")?.textContent || ""));
    await dexAnswer.getByRole("searchbox").fill("how to evolve Abra into Kadabra");
    await dexAnswer.getByRole("link",{name:"Kadabra",exact:true}).click();
    const kadabra = page.locator("#dex-base-63.open");
    await kadabra.waitFor();
    assert.match(await kadabra.innerText(), /Lv\. 16.*Wild Zone 9/s);
    await page.getByRole("button",{name:"Search Atlas",exact:true}).click();
    await dexAnswer.getByRole("searchbox").fill("where to catch Abra");
    await dexAnswer.getByRole("link",{name:"Abra",exact:true}).click();
    await page.locator("#dex-base-62.open").waitFor();
    assert.equal(new URL(page.url()).searchParams.get("pokemon"),"Abra");
    await page.getByRole("button",{name:"Search Atlas",exact:true}).click();
    await dexAnswer.getByRole("searchbox").fill("where to catch Darkrai");
    await dexAnswer.getByRole("link",{name:"Darkrai",exact:true}).click();
    const darkrai = page.locator("#legend-darkrai");
    await darkrai.waitFor();
    assert.match(await darkrai.innerText(), /50,000 Survey Points.*Bad Dreams Cruller/s);
    await darkrai.getByRole("link",{name:/donut recipe and battle plan/}).click();
    await page.locator("#hyper-11").waitFor();
    for (const route of ["mega-dimension.html", "journey.html"]) {
      await page.goto(v48 + route + "#hyper-12");
      assert.match(await page.locator("#hyper-12").innerText(),
        /70,000 Survey Points.*100,000 Survey Point.*Return to Hotel Z.*Corbeau gives you Arboliva Oil.*Talk to Ansha.*Delta Old-Fashioned/s);
    }
    await page.goto(v48+"items.html#tm-026");
    const energyBall = page.locator("#tm-026");
    assert.match(await energyBall.innerText(), /gold arrows.*Roto-Glide.*Wild Zone 12/s);
    await energyBall.getByRole("link",{name:/Same lift: TM058/}).click();
    await page.locator("#tm-058").getByRole("link",{name:/Side Mission 45/}).click();
    await page.locator("#quest-45").waitFor();
    await page.goto(v48+"items.html#tm-108");
    assert.equal(await page.locator('li[id^="tm-"]').count(),160);
    assert.match(await page.locator("#tm-108").innerText(), /Comet Punch.*360 Mega Shards/s);
    assert.equal(await page.locator("#tm-144 a").getAttribute("href"),"side-missions.html#quest-124");
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    const articleBackgrounds = [];
    const auditGuide = async path => {
      await page.goto(v48 + path);
      assert.ok(await page.locator("main h1").first().isVisible(), path);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "Guide overflow: " + path);
      articleBackgrounds.push(await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor));
    };
    for (const entry of ["walkthrough.html#mission-19", "journey.html#mission-19", "side-missions.html#quest-57",
                         "items.html", "collectible-fieldbook.html", "maps.html", "sewers.html"]) await auditGuide(entry);
    assert.equal(articleBackgrounds.at(-1), articleBackgrounds.at(-2), "Sewers and Maps should use the same guide canvas");
    for (const entry of ["walkthrough.html", "journey.html"]) {
      await page.goto(v48 + entry + "#mission-19");
      await page.locator("#mission-19").getByRole("link", {name:"numbered sewer map",exact:true}).click();
      assert.equal(new URL(page.url()).hash, "#sewer-map");
    }
    await page.goto(v48 + "side-missions.html#quest-57");
    await page.locator("#quest-57").getByRole("link", {name:"TM098 Waterfall detour",exact:true}).click();
    assert.equal(new URL(page.url()).hash, "#main-sewers-waterfall");
    await page.goto(v48 + "index.html#maps");
    const underground = page.locator("#sewer-maps");
    assert.ok(await underground.getByRole("heading",{name:"Lumiose Sewers",exact:true}).isVisible());
    assert.ok(await underground.locator("img").evaluate(async img => { img.loading="eager"; await img.decode(); return img.naturalWidth > 0; }));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await page.getByRole("link",{name:"Lumiose Sewers map, pickups and photos",exact:true}).click();
    assert.equal(new URL(page.url()).hash, "#sewer-map");
    await page.getByRole("heading",{name:"Lumiose Sewers",exact:true}).waitFor();
    await page.locator("#encounters").getByRole("link",{name:"Goomy",exact:true}).click();
    const goomy=page.locator("#dex-base-165.open");
    await goomy.waitFor();
    assert.match(await goomy.locator("[data-dex-sewer-route]").innerText(),/Side Mission 57/);
    assert.equal(await goomy.locator("[data-dex-sewer-route] a").first().getAttribute("href"),"sewers.html#encounters");
    assert.equal(await page.evaluate(() => localStorage.getItem("lumiose-atlas-items")),'["1-10","1-1","16-0","16-1","15-4"]');
    await page.goto(v48+"index.html?dex=hyperspace&pokemon=Zeraora#pokedex");
    await page.locator(".dex-card.open").getByText("Zeraora",{exact:true}).first().waitFor();
    assert.equal(await page.locator('[data-dex-source="Hyperspace"]').getAttribute("aria-pressed"),"true");
    await page.goto(v48 + "maps.html");
    await page.getByRole("link", {name:"Jump to Lumiose Sewers ↓",exact:true}).click();
    assert.equal(new URL(page.url()).hash,"#sewer-maps");
    const compareMapWidths = await page.evaluate(async () => {
      const sewer = document.querySelector("#sewer-maps figure img");
      const city = document.querySelector("img.citymap");
      for (const img of [sewer,city]) { img.loading="eager"; await img.decode(); }
      return [sewer.getBoundingClientRect().width,city.getBoundingClientRect().width];
    });
    assert.ok(compareMapWidths[0] >= 270, "Sewer diagram should not render as a thumbnail");
    assert.ok(Math.abs(compareMapWidths[0]-compareMapWidths[1])<2, "Sewer and city map share a width");
    assert.match(await page.locator("#sewer-maps figure a").getAttribute("href"), /sewer-map[.]svg$/);
    await page.locator("#sewer-maps").getByRole("link", {name:/Lumiose Sewers map and pickups/}).click();
    assert.equal(new URL(page.url()).pathname, "/workspace-v48/dist/sewers.html");
    const fullMap = page.locator("#sewer-map .sewer-map-image-link img");
    const ownWidth = await fullMap.evaluate(async img => { await img.decode(); return img.getBoundingClientRect().width; });
    assert.ok(Math.abs(ownWidth-compareMapWidths[1])<2, "Sewer guide uses the same map width");
    assert.match(await page.locator("#sewer-map .sewer-map-image-link").getAttribute("href"), /sewer-map[.]svg$/);
    await fullMap.screenshot({path:"test-artifacts/pages-archive/" + name + "-sewer-map.png"});
    assert.equal(await page.locator(".pickups>li").count(), 11);
    assert.equal(await page.locator(".gallery img").count(), 28);
    assert.match(await page.locator("#main-sewers-water-stone").innerText(), /Location from the item map/);
    assert.ok(await page.evaluate(async () => {
      const images = [...document.querySelectorAll(".map, .gallery img")];
      await Promise.all(images.map(img => { img.loading = "eager"; return img.decode(); }));
      return images.length === 29 && images.every(img => img.naturalWidth > 0);
    }));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await page.locator(".jump").getByRole("link", {name:"8. Water Stone",exact:true}).click();
    assert.equal(new URL(page.url()).hash, "#main-sewers-water-stone");
    await page.locator(".sewer-pickups").getByRole("button", {name:"Read Aloud",exact:true}).first().click();
    await page.waitForFunction(() => window.atlasSpoken.join(" ").includes("Water Stone"));
    const shot = page.locator("#photo-1000035795 a:has(img)");
    await shot.click();
    const viewer=page.locator("dialog.atlas-photo-viewer[open]");
    await viewer.waitFor();
    await page.waitForFunction(() => document.querySelector("dialog[open] img")?.naturalWidth === 2048);
    const actual=viewer.getByRole("button",{name:"Actual size",exact:true});
    await actual.click();
    assert.equal(await viewer.getByRole("button",{name:"Fit to screen",exact:true}).getAttribute("aria-pressed"),"true");
    await viewer.getByRole("button", {name:"Close",exact:true}).click();
    assert.equal(await shot.evaluate(el => document.activeElement===el),true);
    await page.screenshot({path:"test-artifacts/pages-archive/" + name + "-sewers-gallery.png"});

    // Sativa handoff: keep the publication prefix and the selected route.
    for (const [n,pins] of [[1,8],[12,8],[20,4]]) {
      const nn=String(n).padStart(2,"0");
      await page.goto(v48+"maps.html#zone-"+n);
      const link=page.locator("#zone-"+n).getByRole("link",{name:/Show Poké Ball pins/});
      assert.equal(await link.getAttribute("href"),"index.html?area=wz-"+nn+"#maps");
      await link.click();
      await page.waitForURL("**/index.html?area=wz-"+nn+"#maps");
      await page.waitForFunction(([no,count])=>
        document.querySelector("#mapDistrictTitle")?.textContent==="Wild Zone "+no &&
        document.querySelector("#mapDistrictDesc")?.textContent?.includes(count+" approximate pickup leads"),[nn,pins]);
    }
    await page.goto(v48+"index.html#maps");
    await page.getByText("Choose a numbered pin",{exact:true}).waitFor();
    const dexRoute = async (link,region,pokemon) => {
      const url=new URL(await link.getAttribute("href"),v48);
      assert.equal(url.pathname,new URL(v48+"index.html").pathname);
      assert.equal(url.searchParams.get("dex"),region);
      assert.equal(url.searchParams.get("pokemon"),pokemon);
      await page.goto(url.toString());
      await page.locator(".dex-card.open").getByText(pokemon,{exact:true}).waitFor();
      const tab=page.locator('button[data-dex-source="'+(region==="lumiose"?"Lumiose":"Hyperspace")+'"]');
      assert.equal(await tab.getAttribute("aria-pressed"),"true");
    };
    for (const [name,region] of [["Pidgey","lumiose"],["Aerodactyl","lumiose"],["Farfetch'd","hyperspace"],["Mankey","hyperspace"]]) {
      await page.goto(v48+"alphas.html");
      assert.equal(await page.locator('a[href^="/?pokemon="],a[href^="/?dex="]').count(),0);
      const hits=page.locator('a[href^="index.html?dex="]').filter({hasText:name});
      await dexRoute(hits.first(),region,name);
    }
    await page.goto(v48+"alphas.html#dlc");
    assert.equal(await page.locator('#dlc a[href="index.html?dex=hyperspace#pokedex"]').count(),1);
    for (const [name,national] of [["Glimmet",969],["Mankey",56],["Farfetch'd",83]]) {
      await page.goto(v48+"alphas.html#alpha-catalogue");
      await page.locator("[data-alpha-catalogue-search]").fill(name);
      const row=page.locator('[data-alpha-national="'+national+'"]');
      await row.waitFor();
      await dexRoute(row.locator('a[href*="dex=hyperspace"]'),"hyperspace",name);
    }
    for (const [name,national] of [["Chikorita",152],["Tepig",498],["Totodile",158]]) {
      await page.goto(v48+"alphas.html#alpha-catalogue");
      await page.locator("[data-alpha-catalogue-search]").fill(name);
      const gift=page.locator('[data-alpha-national="'+national+'"] a[href="home-connection.html#claim"]');
      await gift.click();
      await page.waitForURL("**/home-connection.html#claim");
      await page.locator("#claim").getByRole("heading",{name:"Three Alpha first partners"}).waitFor();
    }

    {
    // The book index is driven by the public catalogue, with a no-data topic fallback.
    await page.goto(v48+"index.html#home");
    await page.locator("#sideNav").getByRole("link",{name:/A–Z guide index/}).click();
    const book=page.locator("#guide-book-index");
    const letters=book.getByRole("navigation",{name:"Jump to an index letter"});
    await letters.getByRole("link",{name:"Jump to P",exact:true}).waitFor();
    const bookCount=await book.locator("[data-book-list] li").count();
    const data=JSON.parse(fs.readFileSync("_site/workspace-v48/dist/atlas-search-index.json","utf8"));
    const display=await book.locator("[data-book-list] li a").evaluateAll(as=>as.map(a=>[a.firstChild.textContent,a.getAttribute("href")]));
    const label=s=>s.normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/['’]/g,"").replace(/colourful/g,"colorful");
    const destinations=new Set(display.map(([title,href])=>label(title)+"\n"+href));
    assert.ok(bookCount>1300);
    assert.equal(destinations.size,bookCount);
    assert.equal(new Set(display.map(([,href])=>href.split(/[?#]/)[0])).size,28);
    assert.ok(!display.some(([,href])=>href.startsWith("feedback-admin")));
    for(const r of data.entries) assert.ok(destinations.has(label(r.title)+"\n"+r.href),r.id);
    await letters.getByRole("link",{name:"Jump to P",exact:true}).click();
    await page.waitForURL("**/guide-directory.html#atlas-index-p");
    const pika=book.locator("#atlas-index-p").getByRole("link",{name:/^Pikachu\s*Pokémon$/});
    assert.match(await pika.getAttribute("href"),/pokemon=Pikachu#pokedex$/);
    await pika.click();
    await page.locator(".dex-card.open").getByText("Pikachu",{exact:true}).waitFor();
    await page.goto(v48+"guide-directory.html#guide-book-index");
    const bookQuery=book.getByRole("searchbox",{name:"Find an index entry"});
    await bookQuery.fill("Rouge Street");
    await book.getByRole("link",{name:/^Rouge Street\s*Place or topic$/}).waitFor({timeout:10000});
    await bookQuery.fill("Bank of Kalos Antidote");
    await book.locator('a[href="collectible-fieldbook.html#rouge-1-bank-of-kalos-steps-antidote"]').waitFor({timeout:10000});
    await bookQuery.fill("Colourful Screw 66");
    // A plain numbered label, without needing a # on the keyboard.
    const item=book.getByRole("link",{name:/Colorful Screw #66/});
    await item.waitFor();
    assert.equal(await item.getAttribute("href"),"index.html?screw=66#items");
    await book.getByRole("combobox",{name:"Category"}).selectOption("pokemon");
    await book.getByText(/No index entries match/).waitFor();
    await bookQuery.fill("Glimmet");
    const gl=book.getByRole("link",{name:/^Glimmet\s*Pokémon$/});
    assert.match(await gl.getAttribute("href"),/dex=hyperspace.*pokemon=Glimmet#pokedex$/);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await book.getByRole("link",{name:"Browse by topic instead."}).click();
    await page.waitForURL("**/guide-directory.html#browse-by-topic");
    await page.getByRole("searchbox",{name:"Search topics"}).waitFor();
    }

    {
      // Mobile and desktop: tools stay below the page and do not hide Back.
      await page.goto(v48+"guide-directory.html");
      const bottom=page.locator(".atlas-tools");
      const back=page.getByRole("link",{name:/Back to walkthrough/}).first();
      const srch=bottom.getByRole("button",{name:"Search Atlas",exact:true});
      await srch.waitFor();
      await page.waitForFunction(()=>{
        const b=document.querySelector(".atlas-tools")?.getBoundingClientRect();
        if(!b) return false;
        const gap=innerHeight-b.bottom;
        return matchMedia("(max-width:600px)").matches ? Math.abs(gap)<1 : gap>=4 && gap<30;
      });
      const b=await bottom.boundingBox(),a=await back.boundingBox();
      assert.ok(a.x+a.width/2>width/2 && a.y<100 && a.y+a.height<b.y);
      assert.ok(b.x>=0 && b.x+b.width<=width && b.height>=48);
      await page.evaluate(()=>scrollTo(0,750));
      await page.waitForFunction(()=>scrollY>500);
      const scrolled=await bottom.boundingBox();
      assert.ok(Math.abs(scrolled.y-b.y)<2);
      for(const title of ["Search Atlas","Share this guide page","Rate / report"]){
        const control=bottom.getByRole("button",{name:title,exact:true});
        const rect=await control.boundingBox();
        assert.ok(rect.width>=44 && rect.height>=44,title);
      }
      await srch.click();
      const sheet=page.getByRole("dialog",{name:"Search Atlas",exact:true});
      await sheet.waitFor();
      const open=await sheet.boundingBox();
      assert.ok(open && height-open.y-open.height<30);
      await sheet.getByRole("searchbox").fill("Pikachu");
      await sheet.getByRole("link",{name:"Pikachu",exact:true}).waitFor();
      await page.keyboard.press("Escape");
      assert.ok(await srch.evaluate(el=>document.activeElement===el));
      await bottom.getByRole("button",{name:"Rate / report"}).click();
      const report=page.getByRole("dialog",{name:"Help us improve the guide"});
      await report.waitFor();
      const form=await report.boundingBox();
      assert.ok(form.y>=0 && form.y+form.height<=b.y);
      await report.getByRole("button",{name:"Close feedback"}).click();
      assert.ok(await bottom.getByRole("button",{name:"Rate / report"}).evaluate(el=>document.activeElement===el));
      await page.goto(v48+"guide-directory.html");
      // Exercise the real Pages toolbar; intercept the write before clicking.
      const relay = "**/functions/v1/lumiose-atlas-feedback-github";
      const sent = [];
      const mockLike = async route => {
        const request = route.request();
        if (request.method() === "OPTIONS") return route.fulfill({status:204,headers:{"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"content-type"}});
        if (request.method() !== "POST") return route.fallback();
        sent.push(request.postDataJSON());
        await route.fulfill({status:201,json:{saved:true},headers:{"Access-Control-Allow-Origin":"*"}});
      };
      await page.route(relay,mockLike);
      const like = bottom.getByRole("button",{name:"Like this guide",exact:true});
      await like.waitFor();
      const lk = await like.boundingBox();
      const dock = await bottom.boundingBox();
      assert.ok(lk && lk.width>=44 && lk.height>=44 && dock.x>=0 && dock.x+dock.width<=width);
      await like.click();
      await bottom.getByRole("button",{name:"Guide liked on this browser"}).waitFor();
      // The local smoke server omits the repository prefix, so verify the canonical Pages fallback too.
      const canonicalRoot = "/lumiose-atlas-pokemon-za/workspace-v48/dist/";
      const currentPage = new URL(page.url()).pathname;
      assert.deepEqual(sent,[{kind:"like",page:currentPage.startsWith(canonicalRoot) ? currentPage : canonicalRoot+"index.html"}]);
      await page.reload();
      await bottom.getByRole("button",{name:"Guide liked on this browser"}).waitFor();
      assert.equal(sent.length,1);
      await page.unroute(relay,mockLike);
      await back.click();
      await page.waitForURL("**/index.html#walkthrough");
      await page.goto(v48+"sewers.html");
      const mapsBack=page.getByRole("link",{name:/Back to Lumiose Maps/}).first();
      const href=await mapsBack.getAttribute("href");
      await mapsBack.click();
      await page.waitForURL("**/"+href);
    }

    {
      // File names under the words players know, while retaining the numbered lookup and exact targets.
      await page.goto(v48+"guide-directory.html#guide-book-index");
      const book=page.locator("#guide-book-index");
      const letters=book.getByRole("navigation",{name:"Jump to an index letter"});
      await letters.getByRole("link",{name:"Jump to F",exact:true}).click();
      await page.waitForURL("**/guide-directory.html#atlas-index-f");
      const floette=book.locator('#atlas-index-f a[href="side-missions.html#quest-51"]');
      assert.match(await floette.textContent(),/Side Mission 051: Floette Frolicking with Flowers/);
      await book.locator('#atlas-index-a a[href="side-missions.html#quest-1"]').waitFor();
      await book.locator('#atlas-index-e a[href="items.html#tm-026"]').waitFor();
      await book.locator('#atlas-index-w a[href="sewers.html#main-sewers-waterfall"]').waitFor();
      await book.locator('#atlas-index-r a[href="side-missions.html#quest-EX3"]').waitFor();
      const filter=book.getByRole("searchbox",{name:"Find an index entry"});
      for(const [query,href] of [
        ["TM98","sewers.html#main-sewers-waterfall"],["TM098","sewers.html#main-sewers-waterfall"],
        ["TM26","items.html#tm-026"],["TM026","items.html#tm-026"],
        ["TM58","items.html#tm-058"],["TM058","items.html#tm-058"],
        ["TM95","collectible-fieldbook.html#sewers-canal-access-taunt"],["TM095","collectible-fieldbook.html#sewers-canal-access-taunt"]
      ]){
        await filter.fill(query);
        await book.locator('[data-book-list] a[href="'+href+'"]').first().waitFor();
      }
      await filter.fill("Side Mission 051");
      await floette.click();
      await page.waitForURL("**/side-missions.html#quest-51");
      await page.goto(v48+"walkthrough.html#mission-19");
      await page.locator('#mission-19 a.small-cta[href="royale-guide.html#rank-d"]').click();
      await page.waitForURL("**/royale-guide.html#rank-d");
      const ivor=page.locator("#rank-d");
      await ivor.getByText(/Air Slash and Moonblast both hit Medicham super effectively/).waitFor();
      assert.match(await ivor.innerText(),/Flying is 4× against Bug\/Fighting Heracross/);
      assert.match(await ivor.innerText(),/Rock Slide/);
    }
    assert.deepEqual([...new Set(failedLocal)], [], "Broken local requests including sewers");
    // Use a disposable two-tab context: both pages load before either edits.
    const progressContext = await browser.newContext({
      viewport:{width,height}, isMobile:name==="phone", hasTouch:name==="phone"
    });
    try {
      await progressContext.route("**/*", r =>
        r.request().url().startsWith(base) ? r.continue() : r.abort());
      const [tabA,tabB] = await Promise.all([progressContext.newPage(),progressContext.newPage()]);
      const openBoth = async fragment => Promise.all([tabA,tabB].map(p =>
        p.goto(v48 + "index.html#" + fragment, {waitUntil:"domcontentloaded"})));
      const tick = async (p, selector, checked) => {
        const box=p.locator(selector).first();
        await box.waitFor({state:"visible"});
        // Capture the user's intended value even in the simultaneous test.
        await box.evaluate((el,checked)=>{
          el.checked=checked;
          el.dispatchEvent(new Event("change",{bubbles:true}));
        },checked);
      };
      const keys = [
        ["walkthrough","lumiose-atlas-progress","[data-check='1']","[data-check='2']",1,2],
        ["sidequests","lumiose-atlas-side-progress","[data-side-check='8']","[data-side-check='12']","8","12"],
        ["items","lumiose-atlas-items","#itemResults [data-pickup='1-1']","#itemResults [data-pickup='1-10']","1-1","1-10"],
        ["items","lumiose-atlas-screws","[data-screw='69']","[data-screw='70']",69,70],
        ["legends","lumiose-atlas-legends","[data-legend-check='Zygarde']","[data-legend-check='Xerneas']","Zygarde","Xerneas"]
      ];
      const saved=async (key, expected) => tabA.waitForFunction(({key,expected})=>{
        const actual=JSON.parse(localStorage.getItem(key)||"[]");
        return actual.length===expected.length&&expected.every(n=>actual.includes(n));
      }, {key,expected}, {timeout:5000});
      for (const [view,key,left,right,leftId,rightId] of keys) {
        await openBoth(view);
        await tick(tabA,left,true);
        await saved(key,[leftId]);
        await tick(tabB,right,true);
        await saved(key,[leftId,rightId]);
        await tabA.waitForFunction(sel=>document.querySelector(sel)?.checked,right,{timeout:5000});
        await tick(tabA,left,false);
        await saved(key,[rightId]);
        await tabB.reload({waitUntil:"domcontentloaded"});
        await tabB.waitForFunction(({left,right})=>document.querySelector(left)?.checked===false&&document.querySelector(right)?.checked===true,{left,right},{timeout:5000});
      }
      // Two client writes overlap, then an explicit reset clears only the main checklist.
      await openBoth("walkthrough");
      await Promise.all([tick(tabA,"[data-check='1']",true), tick(tabB,"[data-check='3']",true)]);
      await saved("lumiose-atlas-progress",[1,2,3]);
      tabA.once("dialog",d=>d.accept());
      await tabA.locator("#clearProgress").click();
      await saved("lumiose-atlas-progress",[]);
      await tick(tabB,"[data-check='4']",true);
      await saved("lumiose-atlas-progress",[4]);
      await saved("lumiose-atlas-side-progress",["12"]);
    } finally { await progressContext.close(); }
    await page.close();
  }
} finally { await browser?.close();server.kill(); }
