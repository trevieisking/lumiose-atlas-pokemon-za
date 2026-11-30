import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { missions } from "../dist/data.js";
import { mainGuidance, hyperspaceGuidance, sideGuidance } from "../dist/atlas-mission-guidance.js";
import { eligibleMapPin } from "../dist/atlas-explorer-geometry.mjs";
import { locationLinks, sectorLinks, zoneLinks } from "../dist/atlas-guide-links.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const baseline = "7f4fe1a5932353eac98ac9946ae7b980e8986ad6";
const git = (...args) => execFileSync("git", args, { cwd: root });
const before = path => git("show", baseline + ":" + path);
const read = name => readFileSync(new URL("../dist/" + name, import.meta.url));
const text = name => read(name).toString();
const json = name => JSON.parse(read(name));
const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
const atlas = json("atlas-explorer-data.json");
const oldSide = JSON.parse(before("dist/side-guide.json"));
const side = json("side-guide.json");
const fennekinRoute = side.find(quest => quest.number === "8").solution;

test("original protected paths and saved progress writes survive the upgrade", () => {
  const changed = git("diff", "--name-only", baseline).toString().trim().split("\n").filter(Boolean);
  const editableHtml = new Set([
    "alphas", "hyperspace-maps", "index", "items", "journey", "maps",
    "battles", "boss-guide", "home-connection", "legendaries", "rewards", "shops",
    "mega-dimension", "sector-maps", "shiny-hunting", "side-missions", "walkthrough", "feedback-admin",
  ].map(name => "dist/" + name + ".html"));
  const editableModules = new Set([
    "dist/app.js", "dist/atlas-data.js", "dist/side-guide.json",
    "dist/alpha-guide-data.json", "dist/sitemap.xml",
    "dist/royale-guide.js", "dist/styles.css", "dist/journey.css", "dist/guide-pages.css",
    "dist/site-feedback.js", "dist/site-feedback.css", "dist/data.js", "dist/boss-guide.js",
  ]);
  const v48FieldbookNav = /<p><a class="small-cta" href="\/collectible-fieldbook\.html">Open the photographic collectible fieldbook<\/a><\/p>|<p><a href="\/collectible-fieldbook\.html#magenta-9-wild-zone-18-gate-colorful-screw">Photo route: Wild Zone 18 gate scaffold Screw<\/a> \(field evidence; not a calibrated pin\)\.<\/p>/g;
  const missionPages = new Set(["index", "journey", "mega-dimension", "side-missions", "walkthrough"]
    .map(name => "dist/" + name + ".html"));
  const originalFiles = new Set(git("ls-tree", "-r", "--name-only", baseline).toString().trim().split("\n"));
  for (const name of changed) {
    if (originalFiles.has(name)) {
      if (name.endsWith(".html")) {
        const candidate = readFileSync(new URL("../" + name, import.meta.url), "utf8");
        const readAloudAssets = '  <link rel="stylesheet" href="atlas-read-aloud.css">\n' +
          '  <script type="module" src="atlas-read-aloud.mjs"></script>\n';
        if (candidate.includes(readAloudAssets) && !missionPages.has(name)) {
          const v42 = git("show", "e3cc835196a241f05d6013f7be8519529aeffa58:" + name).toString();
          assert.equal(candidate.replace(v48FieldbookNav, ""), v42.replace("</head>", readAloudAssets + "</head>"), name);
          if (!editableHtml.has(name)) assert.equal(v42, before(name).toString(), name);
          continue;
        }
      }
      assert.ok(editableHtml.has(name) || editableModules.has(name) || name.startsWith("scripts/"), name);
    }
  }
  const storageLines = code => [...code.matchAll(/localStorage\.(?:getItem|setItem)\(['"][^'"]+['"]/g)].map(match => match[0]);
  assert.deepEqual(storageLines(text("app.js")), storageLines(before("dist/app.js").toString()));
  const originalFeedback = before("dist/site-feedback.js").toString();
  const currentFeedback = text("site-feedback.js");
  const ratingCode = source => source.split("  const post =")[1].split("  review.addEventListener")[0];
  const interactionCode = source => source.split("  function sendEvent")[1];
  assert.equal(ratingCode(currentFeedback), ratingCode(originalFeedback));
  assert.equal(interactionCode(currentFeedback), interactionCode(originalFeedback));
  const stripPhotoStyles = source => source.split("\n").filter(line => !line.includes(".report-photo")).join("\n");
  assert.equal(stripPhotoStyles(text("site-feedback.css")), before("dist/site-feedback.css").toString());
  const stripPhotoLink = source => source.replace(/      if \(typeof report\.photo_url[\s\S]*?\n(?=      root\.append\(article\);)/, "");
  assert.equal(stripPhotoLink(text("feedback-admin.html")), before("dist/feedback-admin.html").toString());
  assert.deepEqual(read("maps/lumiose-game-map.jpg"), before("dist/maps/lumiose-game-map.jpg"));
});

test("verified story and side mission details keep source IDs and appear across guide views", () => {
  assert.deepEqual(missions.map(m => m.id), Array.from({ length: 42 }, (_, i) => i + 1));
  assert.deepEqual(side.map(q => q.number), oldSide.map(q => q.number));
  assert.deepEqual(Object.keys(mainGuidance).map(Number), missions.map(m => m.id));
  assert.deepEqual(Object.keys(hyperspaceGuidance).map(Number), Array.from({ length: 14 }, (_, i) => i + 1));
  assert.deepEqual(Object.keys(sideGuidance), side.map(q => q.number));
  assert.deepEqual(side.map(q => q.name), oldSide.map(q => q.name));
  for (const q of side) assert.ok(q.solution.length && q.reward.length, q.number);
  assert.equal(fennekinRoute.length, 4);
  assert.match(fennekinRoute[2], /Alpha Whirlipede.*all four there are unsuitable.*ladder at the north end.*turn right.*Revitalizing Twig/);
  assert.match(side.find(q => q.number === "98").solution.join(" "), /Jumbo Variety/);
  assert.match(side.find(q => q.number === "103").unlock, /Side Mission 87/);
  assert.ok(side.find(q => q.number === "61").reward.join(" ").includes("Mega Shard ×20"));
  for (const [id, fragment] of [[24, "TM100 Gunk Shot"], [25, "Mega Scrafty"], [37, "Mega Kangaskhan"]]) {
    assert.ok(mainGuidance[id].route.includes(fragment));
    for (const page of ["walkthrough.html", "journey.html"]) {
      const card = text(page).match(new RegExp('<(?:article|section)[^>]+id="mission-' + id + '"[\\s\\S]*?</(?:article|section)>'));
      assert.ok(card?.[0].includes(fragment), page + " mission " + id);
    }
  }
  assert.match(mainGuidance[24].route, /Ground is neutral/);
  assert.match(text("side-missions.html"), /₽2,000, Poison Barb ×1, Mega Shard ×20/);
  for (const page of ["walkthrough.html", "journey.html"]) {
    assert.match(text(page), /Turn right and leave through the zone exit.*Turn left outside the zone.*next green Wild Zone 1 gate/);
    assert.match(text(page), /Noivern, Tyrantrum, Garchomp and Mega Dragalge.*3,456 Pokédollars/);
  }
  assert.match(hyperspaceGuidance[1], /Mega Evolve.*during Korrina’s fight before you win, or the test starts again/);
  assert.match(sideGuidance.EX3, /Plasma Fists and Electroweb/);
  const v46 = "2fda2ddd8f9da882cd19cdf0aed64f7a87a3ed89";
  const allowed = new Set(["app.js", "atlas-mission-guidance.css", "atlas-mission-guidance.js", "boss-guide.js",
    "data.js", "index.html", "journey.html", "mega-dimension.html", "royale-guide.js", "side-guide.json",
    "side-missions.html", "walkthrough.html", "items.html", "atlas-explorer.html", "sector-maps.html"].map(path => "dist/" + path));
  assert.deepEqual(git("diff", "--name-only", v46).toString().trim().split("\n")
    .filter(path => path !== "tests/at297-workspace.test.mjs" && !allowed.has(path)), []);
  for (const page of ["walkthrough.html", "journey.html", "mega-dimension.html", "side-missions.html", "index.html"]) {
    const ids = markup => [...markup.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);
    assert.deepEqual(ids(text(page)), ids(git("show", v46 + ":dist/" + page).toString()), page);
  }

});

test("48 sector entries use 42 unmodified original photos", () => {
  const page = text("sector-maps.html");
  const photos = new Set();
  assert.equal(atlas.sectors.length, 48);
  for (const sector of atlas.sectors) {
    const { image_path: image, sha256: digest, geographically_registered: registered } = sector.source_map_reference;
    assert.equal(sha256(read(image)), digest);
    assert.equal(registered, false);
    assert.equal(sector.xy, null);
    const fragment = sector.link.split("#")[1];
    const card = page.match(new RegExp('<article id="' + fragment + '"[^>]*>[\\s\\S]*?</article>'));
    assert.ok(card?.[0].includes('src="/' + image + '"'), fragment);
    photos.add(image);
  }
  assert.equal(photos.size, 42);
});

test("21 approximate Holovators retain 111 original photo paths and 42 documented routes", () => {
  assert.equal(atlas.holovators.length, 21);
  assert.equal(atlas.routes.length, 42);
  assert.equal(atlas.routes.reduce((total, route) => total + route.steps.length, 0), 217);
  const photos = new Set();
  for (const h of atlas.holovators) {
    assert.equal(h.entrance_exact, false);
    assert.equal(h.roof_exact, false);
    assert.equal(h.precision, "approx_owner_map_research");
    for (const p of h.photos) {
      assert.ok(read(p.path).subarray(0, 3).equals(Buffer.from([255, 216, 255])));
      photos.add(p.path);
    }
  }
  assert.equal(photos.size, 111);
  assert.equal(atlas.holovators.find(lift => lift.id === "bleu3-fav").photos.length, 5);
  assert.equal(atlas.scaffolds?.length ?? 0, 0);
  assert.equal(atlas.hyperspace?.length ?? 0, 0);
  assert.equal(eligibleMapPin({ kind: "scaffold", xy: [100, 100] }), false);
});

test("added local map links target original Workspace route IDs and photo-only navigation", () => {
  const urls = [
    ...atlas.zones.map(zone => zone.link),
    ...atlas.sectors.map(sector => sector.link),
    ...atlas.zones.flatMap(zone => zoneLinks(zone.number).map(link => link.href)),
    ...atlas.sectors.flatMap(sector => {
      const [district, number] = sector.id.split("-sector-");
      return sectorLinks(district, Number(number)).map(link => link.href);
    }),
    ...locationLinks("Bleu Sector 3, Wild Zones 16–17 and Hyperspace").map(link => link.href),
  ];
  for (const path of new Set(urls)) {
    const url = new URL(path, "https://example.invalid/");
    const file = url.pathname.slice(1) || "index.html";
    assert.ok(existsSync(new URL("../dist/" + file, import.meta.url)), path);
    if (url.hash) assert.ok(text(file).includes('id="' + url.hash.slice(1) + '"'), path);
  }
  for (const name of ["app.js", "atlas-article-links.js", "atlas-guide-links.mjs", "atlas-explorer.js"]) {
    assert.doesNotMatch(text(name), /youtube|video-bookmark|video_refs/i);
  }
});


test("v38 source and services survive the reviewed map and guide import", async () => {
  const v38 = "6f7808db2d3cfaa2bb660f381b13dbab452332ce";
  const old = name => git("show", v38 + ":" + name);
  for (const path of [".openai/hosting.json", "dist/map-items.json", "dist/maps/lumiose-game-map.jpg"]) {
    assert.deepEqual(readFileSync(new URL("../" + path, import.meta.url)), old(path), path);
  }
  for (const path of git("ls-tree", "-r", "--name-only", v38, "dist/assets", "dist/maps", "supabase").toString().trim().split("\n")) {
    assert.equal(git("hash-object", path).toString().trim(), git("rev-parse", v38 + ":" + path).toString().trim(), path);
  }
  assert.equal(json("map-items.json").length, 146);
  assert.equal(json("atlas-collectibles-data.json").placements.length, 0);
  const priorAtlas = JSON.parse(old("dist/atlas-explorer-data.json"));
  for (const key of ["zones", "sectors", "holovators", "ladders", "landmarks"]) {
    assert.deepEqual(atlas[key].map(r => [r.id, r.xy, r.link]), priorAtlas[key].map(r => [r.id, r.xy, r.link]), key);
  }
  assert.equal(atlas.ladders[0].photos.length, 3);
  const grid = json("atlas-cross-grid.json");
  assert.equal(grid.native_sha256, sha256(read(grid.map_path)));
  assert.equal(sha256(read("atlas-cross-grid.json")), "f4e851f22e52ca9aec6889221bda0ea762fbd185404a00b1a62952bae7dcb2e5");
  assert.equal(sha256(read("atlas-cross-grid-ui.mjs")), "adca497d4392b9cd3d7d176f9f8bdee8830035db911c0e78a273580bdb9e118d");
  assert.equal(sha256(read("atlas-cross-grid.mjs")), "aa79564d644c70488d7282d2638e977f38a6c67aff337beb0f54436ec250412a");
  assert.equal(sha256(read("atlas-explorer-geometry.mjs")), "0d83e1fa04fbca00a6761dbbbecc32555dd9618617aad30028a3528b3dde0b69");

  const {wildZoneRecords} = await import("../dist/wild-zone-fieldbook.mjs");
  const {buildAreaModel} = await import("../dist/atlas-area-model.mjs");
  const evidence = json("atlas-area-evidence.json");
  const model = buildAreaModel({atlas, rosters:wildZoneRecords, evidence});
  assert.equal(model.areas.filter(area => area.geometry.eligible).length, 68);
  for (const zone of wildZoneRecords) {
    assert.equal(zone.photos.length, 2);
    for (const photo of zone.photos) assert.ok(read(photo.path).length > 0);
  }
  for (const asset of JSON.stringify(evidence).matchAll(/assets\/atlas\/[a-z0-9_./-]+\.(?:png|webp|jpe?g)/gi)) {
    assert.ok(existsSync(new URL("../dist/" + asset[0], import.meta.url)), asset[0]);
  }
  for (const page of ["walkthrough.html", "journey.html", "alphas.html", "maps.html", "sector-maps.html", "atlas-explorer.html"]) {
    assert.equal(text(page).match(/<aside class="guide-site-menu"[\s\S]*?<\/aside>/)?.[0],
      old("dist/" + page).toString().match(/<aside class="guide-site-menu"[\s\S]*?<\/aside>/)?.[0], page);
  }
  for (const page of ["walkthrough.html", "journey.html"]) {
    assert.equal([...text(page).matchAll(/data-obedience-mission="/g)].length, 42);
    assert.match(text(page), /After beating Vinnie:<\/strong> Rank F/);
  }
  assert.match(text("alphas.html"), /id="alpha-dratini-rooftops"/);
  assert.match(text("alphas.html"), /female Meowstic by day and male Meowstic at night/);
});
