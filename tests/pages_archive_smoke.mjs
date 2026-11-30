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
    assert.match(await page.getByRole("link",{name:"Report a problem or send a photo"}).getAttribute("href"),/trevieisking\.github\.io.*feedback\.html/);
    assert.match(await page.getByRole("link",{name:"Private feedback admin"}).getAttribute("href"),/feedback-owner\.html/);
    assert.deepEqual([...new Set(failedLocal)], [], "Broken local requests in v48 Pages copy");
    await page.close();
  }
} finally { await browser?.close();server.kill(); }
