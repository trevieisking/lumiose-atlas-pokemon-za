"""Add a static, menu-independent set of next steps to published guide entries."""
from pathlib import Path
from html import escape
import re

DIST = Path(__file__).resolve().parents[1] / "dist"
INDEX = ("Guide index", "guide-directory.html#browse-by-topic")
WALK = ("Walkthrough", "walkthrough.html")
SIDE = ("Side missions", "side-missions.html")
PLAY = ("Mission checklist", "index.html#walkthrough")
TRACK = ("Side mission checklist", "index.html#sidequests")
DEX = ("Pokédex", "index.html#pokedex")
ALPHA = ("Alpha locations", "alphas.html")
BOSS = ("Boss strategies", "boss-guide.html")
ITEM = ("Item locations", "items.html")
TM = ("TM catalogue", "items.html#tm-catalogue")
PHOTO = ("Pickup photos", "collectible-fieldbook.html")
MAP = ("Wild Zone maps", "maps.html")
SECTOR = ("Sector maps", "sector-maps.html")
STREETS = ("Find a street", "sector-maps.html#find-a-street")
SEWER = ("Sewer map", "sewers.html#sewer-map")
MEGA = ("Hyperspace walkthrough", "mega-dimension.html")
HMAP = ("Hyperspace maps", "hyperspace-maps.html")
BERRIES = ("Berry Book", "index.html#berries")
D = ("Legendary routes", "legendaries.html")
SHOP = ("Shops and prices", "shops.html")
CITY = ("City life", "game-content.html")
SHINY = ("Shiny hunting", "shiny-hunting.html")
TYPE = ("Type matchups", "type-chart.html")
MABLE = ("Mable’s research", "mable-research.html")
ROYALE = ("Z-A Royale route", "royale-guide.html")
TOOLS = ("Battle tools", "battles.html")
JOURNEY = ("Journey checkpoints", "journey.html")
REWARDS = ("Online rewards", "rewards.html")
CLOTH = ("Clothing boutiques", "clothing-guide.html")
HAIR = ("Hair salons", "hair-beauty-guide.html")
HOME = ("Pokémon HOME", "home-connection.html")

# Give each page a small, distinct set of useful next actions.
PAGES = {
 "alphas": (DEX, MAP, SHINY),
 "atlas-explorer": (STREETS, MAP, ITEM),
 "battles": (ROYALE, BOSS, TYPE),
 "boss-guide": (WALK, MEGA, TYPE),
 "clothing-guide": (HAIR, SHOP, SECTOR),
 "collectible-fieldbook": (ITEM, TM, SECTOR),
 "coverage": (PHOTO, DEX, SECTOR),
 "game-content": (SHOP, SIDE, SECTOR),
 "hair-beauty-guide": (CLOTH, SHOP, SECTOR),
 "home-connection": (DEX, ALPHA, REWARDS),
 "hyperspace-maps": (MEGA, BERRIES, BOSS),
 "items": (TM, PHOTO, MAP),
 "journey": (PLAY, TRACK, MAP),
 "legendaries": (BOSS, MEGA, DEX),
 "lumiose-3d": (("Classic city map", "atlas-explorer.html"), STREETS, ITEM),
 "mable-research": (DEX, ALPHA, MAP),
 "maps": (SECTOR, SEWER, ITEM),
 "mega-dimension": (BERRIES, HMAP, BOSS),
 "rewards": (D, HOME, TOOLS),
 "royale-guide": (PLAY, TOOLS, BOSS),
 "sector-maps": (STREETS, PHOTO, MAP),
 "sewers": (("Pickup checklist", "#pickup-heading"), PHOTO, MAP),
 "shiny-hunting": (DEX, ALPHA, MAP),
 "shops": (CLOTH, HAIR, CITY),
 "side-missions": (TRACK, MAP, WALK),
 "type-chart": (DEX, BOSS, TOOLS),
 "walkthrough": (PLAY, SIDE, MAP),
}
VIEWS = {
 "home": (SIDE, DEX, MAP, ("Browse the guide", INDEX[1])),
 "walkthrough": (WALK, SIDE, MAP),
 "sidequests": (SIDE, MAP, JOURNEY),
 "dimension": (MEGA, BERRIES, BOSS),
 "bosses": (BOSS, TYPE, D),
 "alphas": (ALPHA, DEX, MAP),
 "maps": (SECTOR, SEWER, ITEM),
 "items": (ITEM, TM, PHOTO),
 "legends": (D, BOSS, DEX),
 "berries": (MEGA, HMAP, D),
 "starters": (DEX, PLAY, TYPE),
 "pokedex": (ALPHA, MAP, TYPE),
 "essentials": (PLAY, MABLE, SHOP),
 "secrets": (D, PHOTO, SHINY),
 "rewards": (REWARDS, D, HOME),
 "battles": (TOOLS, ROYALE, TYPE),
 "sources": (("Guide coverage", "coverage.html"), MAP, DEX),
}
CSS = '<link rel="stylesheet" href="atlas-page-paths.css">'
START, END = '<!-- atlas-page-paths:start -->', '<!-- atlas-page-paths:end -->'

def nav(links, label="Keep exploring"):
    links = tuple(links)
    markup = ''.join(f'<a href="{escape(href, quote=True)}">{escape(text)}</a>' for text, href in links)
    return START + f'<nav class="atlas-page-paths" aria-label="{label}" data-read-aloud-skip><span aria-hidden="true">{label}</span><div>{markup}</div></nav>' + END

def strip_generated(s):
    return re.sub(re.escape(START)+r'.*?'+re.escape(END), '', s, flags=re.S).replace(CSS, '')

def after_intro(s, markup):
    match = re.search(r'<h1\b[^>]*>.*?</h1>\s*(?:<p(?:\s[^>]*)?>.*?</p>)?', s, flags=re.S|re.I)
    if not match:
        raise ValueError("Missing page heading")
    return s[:match.end()] + markup + s[match.end():]

def save(name,s):
    assert s.count('</head>') == 1, name
    (DIST/name).write_text(s.replace('</head>', CSS+'</head>',1))

for name, links in PAGES.items():
    file = name + '.html'
    s = strip_generated((DIST/file).read_text())
    head, sep, main = s.partition('<main')
    assert sep, name
    markup = nav((*links, INDEX))
    body = main.replace('>','>'+markup,1) if name == "lumiose-3d" else after_intro(main, markup)
    save(file, head+sep+body)

file = 'index.html'
s = strip_generated((DIST/file).read_text())
pattern = r'<section id="([^"]+)" class="view(?: [^"]*)?"'
sections = list(re.finditer(pattern,s))
assert set(VIEWS)=={m[1] for m in sections}
for i in range(len(sections)-1,-1,-1):
    m=sections[i]
    end=sections[i+1].start() if i+1<len(sections) else s.index('</main>',m.end())
    view = s[m.start():end]
    links = VIEWS[m[1]]
    s=s[:m.start()]+after_intro(view, nav(links if m[1]=='home' else (*links, INDEX), "Start exploring" if m[1]=='home' else "Keep exploring"))+s[end:]
save(file,s)

# Match the full Atlas map suite with direct in-content links, not menu-only routes.
file='guide-directory.html'
s=strip_generated((DIST/file).read_text())
needle='<nav aria-label="Popular guide sections">'
assert s.count(needle)==1
addition=nav((("3D city preview", "lumiose-3d.html"),STREETS,("Photo fieldbook", "collectible-fieldbook.html")), "More ways to explore")
save(file,s.replace(needle,addition+needle,1))
