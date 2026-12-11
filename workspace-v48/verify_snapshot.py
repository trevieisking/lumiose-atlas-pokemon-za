#!/usr/bin/env python3
"""Check this static source snapshot without a network connection."""
import json
from hashlib import sha256
from html import unescape
from html.parser import HTMLParser
from urllib.parse import unquote, urlsplit
from pathlib import Path
from re import compile, findall, sub, I

ROOT = Path(__file__).resolve().parent
DIST = ROOT / "dist"
asset_paths = set()
manifest = json.loads((DIST / "collectible-photo-register.json").read_text(encoding="utf-8"))
assert manifest["counts"]["photos"] == 543 and len(manifest["entries"]) == 111
fieldbook = (DIST / "collectible-fieldbook.html").read_text(encoding="utf-8")
for entry in manifest["entries"]:
    assert entry.get("atlasCoordinate") is None
    for image in entry["photos"]:
        path = image["path"]
        assert path.startswith(("assets/atlas/collectibles/", "assets/atlas/access/bleu-6-western-scaffold/")) and ".." not in Path(path).parts
        assert (DIST / path).is_file() and path in fieldbook
        assert path not in asset_paths, path
        asset_paths.add(path)
        if entry.get("fieldFind") in range(66, 111):
            assert entry["canonicalChecklistId"] is None
            assert sha256((DIST / path).read_bytes()).hexdigest() == image["sha256"], path
assert len(asset_paths) == manifest["counts"]["photos"]
assert '>' + str(manifest["counts"]["photos"]) + ' photographs<' in fieldbook
counts = manifest["counts"]
assert f'>{counts["tm"]} TMs · {counts["item"]} items · {counts["screw"]} Screws · {counts["access"]} access survey<' in fieldbook
assert f'Technical Machines (TMs) · {counts["tm"]}</h2>' in fieldbook
registered_galleries = {entry["id"]: [photo["path"] for photo in entry["photos"]] for entry in manifest["entries"]}
# The Zone 20 gallery uses smaller display copies; the original register stays intact.
zone20_display = json.loads((ROOT / "zone-20-photo-display-register.json").read_text(encoding="utf-8"))
assert [e["fieldFind"] for e in zone20_display["entries"]] == list(range(153, 162))
assert zone20_display["sourcePR"] == 226 and zone20_display["originals"] == 45
for entry in zone20_display["entries"]:
    assert entry["id"] not in registered_galleries
    assert len(entry["photos"]) == 3
    registered_galleries[entry["id"]] = []
    for photo in entry["photos"]:
        path = photo["path"]
        assert path.startswith("assets/atlas/collectibles/wild-zone-20-")
        assert not ".." in Path(path).parts and path.endswith(".webp")
        assert path not in asset_paths
        assert sha256((DIST / path).read_bytes()).hexdigest() == photo["sha256"], path
        assert len(photo["originalSha256"]) == 64 and photo["original"].endswith(".jpg")
        registered_galleries[entry["id"]].append(path)
        assert sum(p["path"] == path for e in zone20_display["entries"] for p in e["photos"]) == 1
assert sum(len(e["photos"]) for e in zone20_display["entries"]) == zone20_display["displayCopies"] == 27
# December 6: 21 new finds, plus five additional views on existing find 66.
dec6 = json.loads((ROOT / "dec6-collectible-photo-display-register.json").read_text(encoding="utf-8"))
assert dec6["sourcePR"] == 226 and dec6["sourcePRRemainsOpen"]
assert len(dec6["entries"]) == 22 and dec6["newGalleryFinds"] == 21
assert dec6["displayCopies"] == dec6["originals"] == 110
search_entries = json.loads((DIST / "atlas-search-index.json").read_text(encoding="utf-8"))["entries"]
for registered in dec6["entries"]:
    slug = registered["id"]
    href = "collectible-fieldbook.html#" + slug
    hits = [row for row in search_entries if row["href"] == href or row["id"] == "photo-" + slug]
    assert len(hits) == 1 and hits[0]["id"] == "photo-" + slug and hits[0]["href"] == href, slug
    if slug.startswith("rouge-1-") and slug.endswith("-colorful-screw"):
        assert hits[0]["screwPhotoSector"] == "rouge 1"
dec6_paths = set()
for entry in dec6["entries"]:
    id_ = entry["id"]
    if entry.get("supplementsExisting"):
        assert id_ == dec6["supplementalGallery"] == "magenta-2-lysandre-cafe-courtyard-colorful-screw"
        assert id_ in registered_galleries
    else:
        assert id_ not in registered_galleries
        registered_galleries[id_] = []
    assert len(entry["photos"]) == 5
    for photo in entry["photos"]:
        path = photo["path"]
        assert path.startswith("assets/atlas/collectibles/") and path.endswith(".webp")
        assert ".." not in Path(path).parts and path not in asset_paths and path not in dec6_paths
        assert sha256((DIST / path).read_bytes()).hexdigest() == photo["sha256"], path
        assert len(photo["originalGitBlob"]) == 40 and len(photo["originalSha256"]) == 64
        assert photo["original"].endswith(".jpg") and photo["originalFilename"].endswith(".jpg")
        registered_galleries[id_].append(path)
        dec6_paths.add(path)
assert len(dec6_paths) == 110
for sector in ("magenta-2", "rouge-1"):
    assert f'id="{sector}-pickup-photos"' in fieldbook
    for page in ("items.html", "sector-maps.html"):
        assert f'collectible-fieldbook.html#{sector}-pickup-photos' in (DIST / page).read_text(encoding="utf-8")
catchup = json.loads((DIST / "collectible-intake-catchup.json").read_text(encoding="utf-8"))
assert catchup["sourcePR"] == 226
assert [entry["fieldFind"] for entry in catchup["entries"]] == list(range(111, 162))
catchup_paths = set()
for entry in catchup["entries"]:
    slug = entry["id"]
    if entry["fieldFind"] <= 152:
        assert slug not in registered_galleries
        registered_galleries[slug] = []
    else:
        assert slug in registered_galleries and len(entry["photos"]) == 2
    for photo in entry["photos"]:
        path = photo["path"]
        assert path.startswith(f"assets/atlas/collectibles/{slug}/")
        assert ".." not in Path(path).parts and path not in catchup_paths
        assert path not in registered_galleries[slug]
        bb = (DIST / path).read_bytes()
        assert len(bb) == photo["bytes"] and sha256(bb).hexdigest() == photo["sha256"], path
        registered_galleries[slug].append(path)
        catchup_paths.add(path)
assert len(catchup_paths) == 222
rendered_galleries = dict((slug, findall(r'<img\b[^>]*\bsrc="([^"]+)"', card)) for slug, card in findall(r'<details class="field-find" id="([^"]+)"[^>]*>([\s\S]*?)</details>', fieldbook))
assert registered_galleries == rendered_galleries
assert fieldbook.count('class="field-trim"') == 4
baseline_assets = ROOT.parent / "assets/atlas/collectibles"
if baseline_assets.is_dir():
    new_asset_paths = {photo["path"] for entry in manifest["entries"] if entry.get("fieldFind") in range(66, 111) for photo in entry["photos"]}
    assert len(new_asset_paths) == 220
    for path in asset_paths - new_asset_paths:
        assert (ROOT.parent / path).is_file() and (DIST / path).read_bytes() == (ROOT.parent / path).read_bytes(), path
# Pin the tested accessibility engine with the accessibility panel; content edits do not change it.
speech = (DIST / "atlas-read-aloud.mjs").read_bytes()
search_bootstrap = b"\n// Load the optional player search independently so a failed index or search\n// request cannot disable Read Aloud on any existing guide page.\nif (typeof document !== 'undefined') {\n  import('./atlas-search-overlay.mjs').catch(() => {});\n}\n"
assert speech.endswith(search_bootstrap)
# Only this tracker placement change may differ from the audited speech engine.
tracker_placement = "    // Keep the tracker controls in its one positioned Field notes body.\n    const trackerBody = scope.matches('details.side-route') ? scope.querySelector(':scope > div') : null;\n    if (trackerBody) trackerBody.prepend(panel);\n    else if (summary) summary.after(panel);".encode("utf-8")
assert speech.count(tracker_placement) == 1
baseline_speech = speech[:-len(search_bootstrap)].replace(tracker_placement, "    if (summary) summary.after(panel);".encode("utf-8"), 1)
assert sha256(baseline_speech).hexdigest() == "a6ec1f9a22fd2175429dfa7c2933231c7bae588d2ea66993c235c69f46033d9e"
for file in ("index.html", "walkthrough.html", "journey.html", "side-missions.html",
             "atlas-explorer.html", "sector-maps.html", "collectible-fieldbook.html", "atlas-read-aloud.mjs"):
    assert (DIST / file).is_file(), file
for name in ("feedback-admin.html", "read-aloud-check", ".openai", "supabase"):
    assert not (DIST / name).exists(), name
def route_text(page, identifier, css_class=None):
    start = page.index(f'id="{identifier}"')
    opening = page.index('<ol class="' + css_class + '">' if css_class else '<ol', start)
    depth, body = 0, None
    for token in compile(r"<(/?)ol\b[^>]*>").finditer(page, opening):
        if not token[1]:
            depth += 1
            if body is None:
                body = token.end()
        else:
            depth -= 1
            if depth == 0:
                text = unescape(sub(r"<[^>]*>", " ", page[body:token.start()]))
                return " ".join(text.split())
    raise ValueError(identifier)

walk = (DIST / "walkthrough.html").read_text(encoding="utf-8")
journey = (DIST / "journey.html").read_text(encoding="utf-8")
hyper = (DIST / "mega-dimension.html").read_text(encoding="utf-8")
for n in range(1, 43):
    key = f"mission-{n}"
    assert route_text(walk, key) == route_text(journey, key, "route-steps"), key
for n in range(1, 15):
    key = f"hyper-{n}"
    assert route_text(hyper, key, "hyper-steps") == route_text(journey, key, "route-steps"), key
side_page = (DIST / "side-missions.html").read_text(encoding="utf-8")
tracker_links = findall(r'href="index\.html#sidequests:quest-([^"]+)"[^>]*>Track this request', side_page)
assert tracker_links == [str(n) for n in range(1, 201)] + ["EX1", "EX2", "EX3"]
items = json.loads((DIST / "zone-items.json").read_text(encoding="utf-8"))
assert len(items["1"]) == 11 and len(items["2"]) == 6
assert [r["quantity"] for r in items["1"][:2]] == ["10","10"]
assert "early catching supplies" in items["1"][0]["method"] and "Bunnelby" in items["1"][1]["method"]
work_up = items["1"][10]
assert work_up["name"] == "TM103 — Work Up"
assert "Rock Smash" in work_up["method"] and "small pond" in work_up["method"]
assert work_up["method"] in fieldbook
assert work_up["method"] in (DIST / "items.html").read_text(encoding="utf-8")
assert work_up["method"] in next(e for e in manifest["entries"] if e["id"] == work_up["photoAnchor"])["notes"]
for row in (items["1"][10], items["2"][0]):
    assert 'id="' + row["photoAnchor"] + '"' in fieldbook
zone17 = items["17"]
assert [row["name"] for row in zone17] == [
    "Ultra Ball", "Dusk Ball", "Rare Candy", "Max Revive", "Big Nugget", "Potion", "TM062 — Flamethrower",
]
zone17_article = (DIST / "items.html").read_text(encoding="utf-8").split('id="zone-17"', 1)[1].split("</article>", 1)[0]
assert all(row["method"] and row["method"] in zone17_article for row in zone17)
assert "not verified" in zone17[5]["method"]
assert all(cue in zone17[6]["method"] for cue in ("ladder", "Alpha Mawile", "roof"))
zone18 = items["18"]
assert [row["name"] for row in zone18] == [
    "Burn Heal", "Timer Ball", "Big Nugget", "Hyper Potion", "Seed of Mastery Z-A",
    "Quick Ball", "Rare Candy", "TM065 — Stone Edge", "Iron", "Carbos",
]
zone18_article = (DIST / "items.html").read_text(encoding="utf-8").split('id="zone-18"', 1)[1].split("</article>", 1)[0]
assert all(row["method"] and row["method"] in zone18_article for row in zone18)
assert "not verified" in zone18[1]["method"] and "Repeat Ball" in zone18[1]["method"]
assert all(cue in zone18[7]["method"] for cue in ("Fennekin", "scaffold", "Dodge-roll", "Roto-Glide"))
assert "drop" in zone18[4]["method"] and "Roto-Glide" not in zone18[4]["method"]
zone19 = items["19"]
assert [row["name"] for row in zone19] == [
    "Full Heal", "Ultra Ball", "Nugget", "Quick Ball", "Repeat Ball",
    "Luxury Ball", "Rare Candy", "Super Potion", "TM079 — Hurricane",
]
zone19_article = (DIST / "items.html").read_text(encoding="utf-8").split('id="zone-19"', 1)[1].split("</article>", 1)[0]
assert all(row["method"] and row["method"] in zone19_article for row in zone19)
assert "not verified" in zone19[7]["method"] and "Hyper Potion" in zone19[7]["method"]
assert "northern path" in zone19[8]["method"] and "Ember" in zone19[8]["method"]
zone16 = json.loads((DIST / "zone-items.json").read_text(encoding="utf-8"))["16"]
assert [row["name"] for row in zone16] == [
    "Moon Stone", "TM076 — Liquidation", "Luxury Ball", "Dusk Ball", "Quick Ball",
    "Rare Candy", "Heal Ball", "Big Pearl", "Ultra Ball",
]
zone16_items = (DIST / "items.html").read_text(encoding="utf-8").split('id="zone-16"', 1)[1].split("</article>", 1)[0]
assert all(row["method"] and row["method"] in zone16_items for row in zone16)
quest100 = next(row for row in json.loads((DIST / "side-guide.json").read_text(encoding="utf-8")) if row["number"] == "100")
assert quest100["reward"] == ["₽2,800, Eviolite, Big Pearl"]
assert len(quest100["solution"]) == 4 and "Optional after finishing" in quest100["solution"][-1]
for filename in ["side-missions.html", "journey.html", "atlas-mission-guidance.js"]:
    content = (DIST / filename).read_text(encoding="utf-8")
    for step in quest100["solution"]:
        assert content.count("<li>" + step + "</li>") == 1, filename
    assert "See the Wild Zone 16 pickup checklist</a>" in content, filename
side4 = next(q for q in json.loads((DIST / "side-guide.json").read_text(encoding="utf-8")) if q["number"] == "4")
assert len(side4["solution"]) == 2 and "Optional after the battle" in side4["solution"][1]
for f in ("side-missions.html", "journey.html", "atlas-mission-guidance.js"):
    assert (DIST / f).read_text(encoding="utf-8").count(side4["solution"][1]) == 1, f
for entry in (e for e in manifest["entries"] if e.get("fieldFind") in (66, 67, 68, 69, 70, 71, 72, 73, 74, 75)):
    assert entry["evidenceStatus"] == ("gift_npc_photographed" if entry["fieldFind"] == 73 else "pickup_confirmed")
    slug = entry["id"]
    assert fieldbook.count('id="' + slug + '"') == 1
    if entry["fieldFind"] in (67, 68):
        assert ('collectible-fieldbook.html#' + slug) in (DIST / "side-missions.html").read_text(encoding="utf-8")
    elif entry["fieldFind"] == 66:
        assert ('collectible-fieldbook.html#' + slug) in (DIST / "sector-maps.html").read_text(encoding="utf-8")
    elif entry["fieldFind"] == 69:
        tm_item = (DIST / "items.html").read_text(encoding="utf-8").split('id="tm-019"', 1)[1].split("</li>", 1)[0]
        assert ('collectible-fieldbook.html#' + slug) in tm_item
        assert 'items.html#tm-019' in fieldbook.split('id="' + slug + '"', 1)[1].split("</details>", 1)[0]
    elif entry["fieldFind"] == 70:
        assert 'sector-maps.html#bleu-3' in fieldbook.split('id="' + slug + '"', 1)[1].split("</details>", 1)[0]
    else:
        n = {71:62, 72:74, 73:101, 74:8, 75:52}[entry["fieldFind"]]
        tm = f"tm-{n:03}"
        row = (DIST / "items.html").read_text(encoding="utf-8").split('id="' + tm + '"', 1)[1].split("</li>", 1)[0]
        card = fieldbook.split('id="' + slug + '"', 1)[1].split("</details>", 1)[0]
        assert "collectible-fieldbook.html#" + slug in row and "items.html#" + tm in card
        assert len(entry["photos"]) == (4 if n == 101 else 5)
for entry in (e for e in manifest["entries"] if e.get("fieldFind") in range(76, 89)):
    assert entry["evidenceStatus"] == "pickup_confirmed"
    slug = entry["id"]
    assert fieldbook.count('id="' + slug + '"') == 1
    assert ('collectible-fieldbook.html#' + slug) in (DIST / "sector-maps.html").read_text(encoding="utf-8")
    if entry.get("relatedChecklistHref"):
        assert entry["relatedChecklistHref"] in fieldbook.split('id="' + slug + '"', 1)[1].split("</details>", 1)[0]
zone15 = json.loads((DIST / "zone-items.json").read_text(encoding="utf-8"))["15"]
assert [q["name"] for q in zone15] == ["Ultra Ball", "Nugget", "Super Potion", "Timer Ball", "TM052 — Earth Power", "Burn Heal", "Dusk Ball"]
zone15_items = (DIST / "items.html").read_text(encoding="utf-8").split('id="zone-15"', 1)[1].split("</article>", 1)[0]
assert all(q["method"] in zone15_items for q in zone15)
assert all("verified" in zone15[i]["method"] for i in (2, 3, 5))
assert all(clue in zone15[4]["method"] for clue in ("Main Mission 20", "Café Action!", "Roto-Glide", "Side Mission 80", "projectile move", "Larvitar"))
quest80 = next(q for q in json.loads((DIST / "side-guide.json").read_text(encoding="utf-8")) if q["number"] == "80")
assert quest80["reward"] == ["₽3,500, Quick Ball ×4, Lumiose Galette ×1"]
for f in ("side-missions.html", "journey.html", "atlas-mission-guidance.js"):
    assert (DIST / f).read_text(encoding="utf-8").count(quest80["solution"][-1]) == 1, f
zygarde_url = "https://www.youtube.com/watch?v=fuNasrR4ZkQ"
for f in ("walkthrough.html", "journey.html", "atlas-mission-guidance.js"):
    content = (DIST / f).read_text(encoding="utf-8")
    assert content.count(zygarde_url) == 1, f
    assert "first attempt on this run with a level 94 Gardevoir" in content
    assert "If the opening is too short, skip it." in content
    assert "triangular gaps clear of the glowing lines" in content
    assert "The later arena-wide ground eruption is a different attack" in content
    assert "youtube.com/embed" not in content and "youtube-nocookie.com/embed" not in content
for f in ("walkthrough.html", "journey.html", "atlas-mission-guidance.js"):
    boss_text = (DIST / f).read_text(encoding="utf-8")
    assert "Thunderbolt, Moonblast, Psychic and Shadow Ball" in boss_text, f
    assert "all hit pure Fairy Mega Floette for neutral damage" in boss_text, f
    assert "If a caught Gardevoir lacks Dazzling Gleam, you can use TM092." in boss_text, f
# The Darkrai fight advice is visible and identical across the three walkthrough views.
fight_tips = []
for f in ("mega-dimension.html", "journey.html", "atlas-mission-guidance.js"):
    source = (DIST / f).read_text(encoding="utf-8")
    fight = source.split("Battle plan: rescue Darkrai</h4>", 1)[1].split("</div>", 1)[0]
    fragment = fight.split("<p><strong>When the floor lights up red:</strong>", 1)[1].split("it does not refill the timer.</p>", 1)[0]
    assert all(t in fragment for t in ("Moonblast and Dazzling Gleam", "defeat one copy to open a gap", "recall your Pokémon", "briefly pauses Donut Energy drain")), f
    fight_tips.append(fragment)
assert len(set(fight_tips)) == 1
boss_guide = (DIST / "boss-guide.js").read_text(encoding="utf-8")
assert 'href="mega-dimension.html#hyper-11">Darkrai walkthrough and battle plan' in boss_guide
# Keep the pre- and post-catch survey objectives in order across all mission views.
for f in ("mega-dimension.html", "journey.html", "atlas-mission-guidance.js", "hyper-route.js"):
    route = (DIST / f).read_text(encoding="utf-8").split("After catching Darkrai, speak to Corbeau at Rust Syndicate HQ.", 1)[1]
    clues = ["70,000 Survey Points", "Nouveau Café", "Hoennian Salt", "Complete Missions 13 and 14", "After both catches", "100,000 Survey Point objective for Rayquaza"]
    slots = [route.index(clue) for clue in clues]
    assert slots == sorted(slots) and slots[-1] < 650, f
index_items = json.loads((DIST / "atlas-search-index.json").read_text(encoding="utf-8"))["entries"]
greatest_gift = next(e for e in index_items if e["id"] == "hyper-12")
assert greatest_gift["href"] == "mega-dimension.html#hyper-12"
assert greatest_gift["summary"].index("70,000") < greatest_gift["summary"].index("Nouveau Café") < greatest_gift["summary"].index("100,000")
feedback = (DIST / "site-feedback.js").read_text(encoding="utf-8")
assert "feedback-owner.html" in feedback and "lumiose-atlas-feedback-github" in feedback
assert feedback.count("fetch(") == 1 and "report.addEventListener('submit'" in feedback
assert "method: 'POST'" in feedback
assert not compile(r'XMLHttpRequest|sendBeacon|lumiose-atlas-signal', I).search(feedback)
secret = compile(r'gh[pousr]_[a-z0-9]{20,}|github_pat_[a-z0-9_]{20,}|sb_secret_[a-z0-9_-]{10,}|-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----', I)
for path in ROOT.rglob("*"):
    if path.suffix not in {".html", ".js", ".mjs", ".json", ".py", ".css", ".md", ".txt"} or path == Path(__file__).resolve():
        continue
    assert not secret.search(path.read_text(encoding="utf-8")), path
class LocalLinks(HTMLParser):
    def __init__(self, page):
        super().__init__()
        self.page = page

    def handle_starttag(self, tag, attrs):
        for name, value in attrs:
            if name not in {"href", "src", "poster"} or not value:
                continue
            url = urlsplit(value)
            if url.scheme or url.netloc or not url.path:
                continue
            path = unquote(url.path)
            local = (DIST if path.startswith("/") else self.page.parent) / path.lstrip("/")
            assert local.is_relative_to(DIST) and local.exists(), (self.page.name, path)

for page in DIST.glob("*.html"):
    LocalLinks(page).feed(page.read_text(encoding="utf-8"))
print(f"PASS: {len(asset_paths)} registered originals, required player pages, no copied admin or automatic feedback requests.")

