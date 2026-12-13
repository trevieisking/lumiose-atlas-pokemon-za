"""Check actual Jekyll output, not just the authored HTML guide."""
from pathlib import Path
import re
import hashlib
import sys
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote

dist = Path(sys.argv[1])
snapshot = Path("workspace-v48")
published = dist / snapshot
for path in ("scripts", "tests", "README.md", "verify_snapshot.py", "dist/robots.txt", "dist/sitemap.xml",
             "dist/feedback-admin.html", "dist/read-aloud-check"):
    assert not (published / path).exists(), path
for source in (snapshot / "dist").rglob("*"):
    if not source.is_file() or source.name in ("robots.txt", "sitemap.xml"):
        continue
    built = dist / source
    assert built.is_file() and built.read_bytes() == source.read_bytes(), source
assert (dist / "guide.html").read_bytes() == Path("guide.html").read_bytes()
# The live guide contents must be copied unchanged by the hosting config.
pages = (
    "index.html", "walkthrough.html", "side-missions.html", "maps.html",
    "atlas-explorer.html", "sector-maps.html", "items.html", "feedback.html",
    "maps/lumiose-game-map.jpg", "atlas-collectibles-data.json",
)
for rel in pages:
    assert (dist / rel).is_file(), rel
    assert (dist / rel).read_bytes() == Path(rel).read_bytes(), rel

# AT-348: verify restored originals in the actual built site, not archive URLs.
originals = (
    ("assets/atlas/wild-zones/originals/wild-zone-15-overview.jpg", "20261125_165929.jpg", "7d86a7863b52cf9fa45c223655f524e0fcf9917a72260034a8fde3804ca2891a"),
    ("assets/atlas/wild-zones/originals/wild-zone-17-overview.jpg", "20261125_170158.jpg", "f6c2cf3ed37d362dfc54890c3730614b35f4a709b378e8eeffcc3e47363b9ee5"),
    ("assets/atlas/wild-zones/originals/wild-zone-17-closeup.jpg", "20261125_170238.jpg", "57a4746a3896f8f4abf664486aa79f740d884e2cfe8bc73608f57d1085e38617"),
)
for rel, filename, expected_hash in originals:
    archive = Path("docs/qa/at344-sector-source-survey/sources") / filename
    assert not (dist / archive).exists(), f"Research archive unexpectedly hosted: {archive}"
    original = archive.read_bytes()
    assert hashlib.sha256(original).hexdigest() == expected_hash, filename
    assert Path(rel).read_bytes() == original, rel
    assert (dist / rel).is_file(), rel
    assert (dist / rel).read_bytes() == original, rel

# A1-03: verify actual hosted images on every root player-facing HTML surface.
# External artwork is inventoried, not fetched or conflated with owner photos.
image_suffixes = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg", ".avif", ".ico"}
class GuideImages(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.references = []
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "img" and attrs.get("src"):
            self.references.append(attrs["src"])
        if tag == "a" and attrs.get("href") and Path(urlsplit(attrs["href"]).path).suffix.lower() in image_suffixes:
            self.references.append(attrs["href"])

source_pages = sorted(Path(".").glob("*.html"))
assert len(source_pages) >= 27, "Existing player guide pages must remain present"
local_images, external_images = set(), set()
for page in source_pages:
    built = dist / page
    assert built.is_file() and built.read_bytes() == page.read_bytes(), page
    scan = GuideImages()
    scan.feed(built.read_text(encoding="utf-8"))
    for raw in scan.references:
        parsed = urlsplit(raw)
        if parsed.scheme or parsed.netloc:
            external_images.add(raw)
            continue
        rel = Path(unquote(parsed.path))
        assert not rel.is_absolute() and ".." not in rel.parts, (page, raw)
        assert rel.is_file(), (page, raw, "missing source image")
        local_images.add(rel)

# The shared modules choose these gallery images dynamically. Check the entire
# runtime inventory as well as the static HTML references, preserving duplicates
# that are deliberate wider views, source fallbacks or separate capture roles.
for folder in ("wild-zones", "holovators", "sector-context", "sector-streets", "ladders"):
    root = Path("assets/atlas") / folder
    assert root.is_dir(), root
    local_images.update(p for p in root.rglob("*") if p.is_file() and p.suffix.lower() in image_suffixes)
for rel in sorted(local_images):
    built = dist / rel
    assert built.is_file(), (rel, "missing from actual Pages output")
    assert built.read_bytes() == rel.read_bytes(), (rel, "changed by Pages build")
assert len(local_images) >= 200, "Photo/image inventory coverage unexpectedly fell"
print(f"A1-03: {len(source_pages)} guide HTML pages; {len(local_images)} local image assets present byte-for-byte; {len(external_images)} external image URLs inventoried (not network-verified).")

rules = Path("_config.yml").read_text().splitlines()
excluded = [m[1] for line in rules if (m := re.fullmatch(r"  - '(.+\.md)'", line))]
assert len(excluded) == 7, excluded
for rel in excluded:
    assert Path(rel).is_file(), rel
    assert not (dist / rel).exists(), rel
    assert not (dist / Path(rel).with_suffix(".html")).exists(), rel

provider = re.compile(r"youtube(?:-nocookie)?\.com|youtu\.be|buddyvidz|maestro\.tv|mux\.com|<\s*video\b", re.I)
# Trevor explicitly approved the Mission 42 outbound link and these two
# named in-page guides. Keep the guard for all other references, including private Mux.
allowed = {"workspace-v48/dist/walkthrough.html", "workspace-v48/dist/journey.html", "workspace-v48/dist/boss-guide.html"}
outbound = (
    '<a href="https://www.youtube.com/watch?v=fuNasrR4ZkQ" target="_blank" rel="noopener noreferrer">'
    'Watch Trev’s Zygarde fight on Buddy Vidz (optional YouTube video)</a>'
)
approved_guides = {
    "workspace-v48/dist/cobalion-video-guide.html": (
        "How to catch Cobalion in Hyperspace", "RABhGwofsvg", "Open on YouTube if the player doesn’t load ↗"),
    "workspace-v48/dist/hoopa-video-guide.html": (
        "How to beat Hoopa Unbound", "HWJm3PRWBzw", "Open Hoopa on YouTube if the player doesn’t load ↗"),
}
guide_seen = set()
seen = set()
bad = []
for file in dist.rglob("*.html"):
    rel = file.relative_to(dist).as_posix()
    content = file.read_text(encoding="utf-8", errors="replace")
    if rel in allowed:
        assert content.count(outbound) == 1, rel
        anchor = 'id="zygarde-fight"' if rel.endswith("/boss-guide.html") else 'id="mission-42"'
        assert anchor in content and content.index(anchor) < content.index(outbound), rel
        content = content.replace(outbound, "", 1)
        seen.add(rel)
    if rel in approved_guides:
        heading, video_id, fallback_label = approved_guides[rel]
        embed = f"frame.src = 'https://www.youtube-nocookie.com/embed/{video_id}';"
        fallback = f'<a href="https://www.youtube.com/watch?v={video_id}">{fallback_label}</a>'
        assert content.count(embed) == 1 and content.count(fallback) == 1, rel
        assert f"<h1>{heading}</h1>" in content, rel
        assert "document.createElement('iframe')" in content and '<iframe' not in content.lower(), rel
        assert "{once:true}" in content and "frame.allowFullscreen = true;" in content, rel
        content = content.replace(embed, "", 1).replace(fallback, "", 1)
        guide_seen.add(rel)
    if provider.search(content):
        bad.append(rel)
assert seen == allowed, seen
assert guide_seen == set(approved_guides), guide_seen
assert not bad, "Archived or unapproved media references still served: " + ", ".join(bad)
print("PASS: seven archive pages unhosted, one approved Zygarde link per permitted guide surface, the approved Cobalion and Hoopa embeds and fallbacks, no other public HTML media references, canonical assets unchanged.")

# Main Access: all original JPEGs remain at the documented paths and hashes.
import json
sewer_root = published / "dist"
sewer_page = (sewer_root / "sewers.html").read_text(encoding="utf-8")
sewers = json.loads((sewer_root / "sewer-photo-register.json").read_text(encoding="utf-8"))
photos = sewers["photos"]
assert len(photos) == len({photo["originalFilename"] for photo in photos}) == 28
for photo in photos:
    assert re.fullmatch(r"assets/atlas/sewers/main-access/[0-9]+[.]jpg", photo["path"]), photo
    source = sewer_root / photo["path"]
    raw = source.read_bytes()
    assert source.name == photo["originalFilename"] and raw.startswith(b"\xff\xd8")
    assert len(raw) == photo["bytes"] and hashlib.sha256(raw).hexdigest() == photo["sha256"]
    assert 'src="' + photo["path"] + '"' in sewer_page, photo
assert [p["pin"] for p in sewers["pickups"]] == list(range(1, 12))
assert {p["name"] for p in sewers["pickups"] if p["evidence"] == "reference"} == {"Water Stone", "Max Revive"}
for p in sewers["pickups"]:
    assert f'id="{p["id"]}"' in sewer_page and f'href="#{p["id"]}"' in sewer_page
    for name in p["pickupPhotos"] + ([p["positionPhoto"]] if p["positionPhoto"] else []):
        assert name in {photo["originalFilename"] for photo in photos}
map_room = (sewer_root / "maps.html").read_text(encoding="utf-8")
assert 'id="sewer-maps"' in map_room and 'href="sewers.html#sewer-map"' in map_room
directory = (sewer_root / "guide-directory.html").read_text(encoding="utf-8")
assert directory.count('data-guide-result data-keywords') == 38
assert 'href="maps.html#sewer-maps"' in directory
assert 'src="guide-directory.mjs"' in directory
assert 'src="atlas-read-aloud.mjs"' in sewer_page
print("PASS: Main Access map, 11 numbered descriptions, 28 exact original photos, separate reference evidence.")
