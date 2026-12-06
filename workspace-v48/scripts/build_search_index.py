#!/usr/bin/env python3
"""Build the public, relative-URL Atlas search index from authored guide data."""
from __future__ import annotations
from collections import Counter, defaultdict
from functools import lru_cache
from html import unescape
from html.parser import HTMLParser
import argparse
import json
from pathlib import Path
import re
import textwrap
from urllib.parse import parse_qs, urlencode, urlsplit


class Markup(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids: set[str] = set()
        self.chunks: list[str] = []
        self.quiet = 0

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if attrs.get('id'):
            self.ids.add(attrs['id'])
        if tag in ('style', 'script'):
            self.quiet += 1
        elif tag in ('p', 'li', 'div', 'h2', 'h3', 'h4', 'br'):
            self.chunks.append(' ')

    def handle_endtag(self, tag):
        if tag in ('style', 'script'):
            self.quiet = max(0, self.quiet - 1)
        elif tag in ('p', 'li', 'div', 'h2', 'h3', 'h4'):
            self.chunks.append(' ')

    def handle_data(self, data):
        if not self.quiet:
            self.chunks.append(data)


def plain(value):
    s = str(value or '')
    # Keep link labels but not URLs or Markdown syntax from photographic field notes.
    s = re.sub(r'!?\[([^\]]+)\]\([^)]*\)', r'\1', s)
    if re.search(r'<[/a-zA-Z]', s):
        p = Markup()
        p.feed(s)
        s = ''.join(p.chunks)
    s = re.sub(r'https?://[^\s<]+', '', unescape(s))
    return ' '.join(s.replace('**', '').replace('`','').split())


def shorter(value, limit):
    return textwrap.shorten(plain(value), width=limit, placeholder='…')


def join(*values):
    return ' · '.join(x for a in values if (x := plain(a)))


def region_ranges(s):
    if isinstance(s,list): return s, ''
    return s.get('stars',[]), s.get('note','')


def tagged_text(markup, tag):
    return [p for v in re.findall(rf'<{tag}\b[^>]*>(.*?)</{tag}>', markup, re.I|re.S) if (p:=plain(v))]


def exported_object(source, name):
    m = re.search(rf'^export const {name}\s*=\s*({{.*?^}});', source, flags=re.M | re.S)
    if not m:
        raise ValueError(f'Missing public export {name}')
    return json.loads(re.sub(r',\s*}$','}',m[1]))


def js_row_strings(source, name):
    # The authoring format is a one-line list of literals per mission, with
    # optional escaped apostrophes; never evaluate arbitrary JavaScript.
    block = source.split(f'export const {name} = [',1)[1].split('].map(',1)[0]
    strings = re.compile(r"'((?:[^'\\]|\\.)*)'|\"((?:[^\"\\]|\\.)*)\"")
    def string_value(a, b):
        return (a or b).replace("\\'", "'").replace('\\"','"').replace('\\\\','\\')
    for line in block.splitlines():
        if (m:=re.match(r'\s*\[(\d+)\s*,',line)):
            yield int(m[1]), [string_value(a,b) for a,b in strings.findall(line[m.end():])]


# Game TM numbers for the existing photo entries, not photo catalogue numbers.
# Compare https://www.serebii.net/legendsz-a/tm.shtml and the played survey at
# https://altissimo1.github.io/Supplementary-Series/Legends/Legends-Z-A/moves.html.
# Keep the register and published photo anchors unchanged.
PHOTO_TMS = {
    'vert-5-headbutt-coulant-waterway': 1,  # Headbutt
    'rouge-plaza-cafe-pokemon-amie-roar-rooftop': 5,  # Roar
    'vert-8-hotel-z-courtyard-thunder-wave': 8,
    'magenta-3-flip-turn-rooftop': 9,  # Flip Turn
    'wild-zone-12-ice-beam-sports-court': 13,  # Ice Beam
    'magenta-5-power-up-punch-rooftop': 18,  # Power-Up Punch
    'wz15-cafe-ultimo-rooftop-earth-power': 52,
    'wz17-north-rooftop-flamethrower': 62,
    'coulant-waterway-rooftop-shadow-ball': 74,
    'bleu-7-courtyard-electroweb': 101,
    'vert-9-hotel-z-rooftop-power-gem': 19,  # Power Gem
    'wild-zone-3-aerial-ace-rouge-plaza-rooftop': 22,  # Aerial Ace
    'wild-zone-2-swift-central-island': 27,  # Swift
    'bleu-10-night-slash-rooftop-terrace': 34,  # Night Slash
    'jaune-5-endure-rooftop-garden': 35,  # Endure
    'wild-zone-8-rock-tomb-market-stalls': 36,  # Rock Tomb
    'wild-zone-14-discharge-south-edge': 39,  # Discharge
    'bleu-1-bullet-seed-rooftop': 40,  # Bullet Seed
    'wild-zone-6-water-pulse-rooftop-terrace': 41,  # Water Pulse
    'jaune-canalside-future-sight-npc': 60,  # Future Sight
    'wild-zone-11-psychic-rock-wall': 63,  # Psychic
    'wild-zone-4-fire-spin-cemetery-wall': 72,  # Fire Spin
    'bleu-4-dragon-pulse-bamboo-rooftop': 75,  # Dragon Pulse
    'racine-construction-iron-defense-rooftop': 80,  # Iron Defense
    'wild-zone-13-x-scissor-rouge-7': 81,  # X-Scissor
    'magenta-plaza-dazzling-gleam-monument': 92,  # Dazzling Gleam
    'sewers-canal-access-taunt': 95,  # Taunt
    'wild-zone-1-work-up-rooftop-terrace': 103,  # Work Up
}


def build(dist):
    @lru_cache(None)
    def load(name):
        return json.loads((dist/name).read_text(encoding='utf-8'))

    @lru_cache(None)
    def read(name):
        return (dist/name).read_text(encoding='utf-8')

    @lru_cache(None)
    def anchors(name):
        p = Markup()
        p.feed(read(name))
        return p.ids

    rows, ids = [], set()

    def add(id, type, title, summary, href, *kw):
        if id in ids: raise ValueError(f'Duplicate search ID {id}')
        url = urlsplit(href)
        if url.scheme or url.netloc or not re.fullmatch(r'[a-z0-9-]+\.html', url.path):
            raise ValueError(f'Unsafe public link {href}')
        if not (dist/url.path).is_file() or (url.fragment and url.fragment not in anchors(url.path)):
            raise ValueError(f'Broken public destination {href}')
        if any(block in url.path for block in ('feedback', 'diagnostic','test', 'report')):
            raise ValueError(f'Private route in index {href}')
        keywords = list(dict.fromkeys(x for k in kw if (x:=shorter(k,128))))
        row = dict(id=id, type=type, title=plain(title), summary=shorter(summary,242), href=href, keywords=keywords)
        if not row['title'] or not row['summary']:
            raise ValueError(f'Blank title or summary {id}')
        ids.add(id)
        if id.startswith('photo-') and id[6:] in PHOTO_TMS:
            row['tmNumber'] = PHOTO_TMS[id[6:]]
        elif type in ('item', 'sewer'):
            number = re.match(r'^TM(\d{3})\b', row['title'])
            if number:
                row['tmNumber'] = int(number[1])
        rows.append(row)

    guidance = read('atlas-mission-guidance.js')
    main = exported_object(guidance,'mainGuidance')
    hyper = exported_object(guidance,'hyperspaceGuidance')
    for n, fields in js_row_strings(read('data.js'),'missions'):
        title, route = fields[:2]
        # The quick playable objective comes from the mission list. Index the
        # detailed guide's encounter headings; keep longer steps on the page.
        headings = tagged_text(main[str(n)]['route'],'h4')[:16]
        add(f'mission-{n}', 'mission', f'Main Mission {n:02}: {title}', route,
            f'walkthrough.html#mission-{n}', f'mission {n}', f'#{n:02}', 'story walkthrough', *headings)

    add("topic-unlock-roto-glide", 'topic', "Unlock Roto-Glide",
        "After the Main Mission 15 Hotel Z strategy meeting, climb the courtyard ladder and meet Urbain or Taunie at the start of the Beedrill route. Walk off a roof edge and press A while falling.",
        'walkthrough.html#mission-16', "roto glide", "how to unlock roto glide", "when do i get roto glide", "how to glide in pokemon legends za")
    add("topic-white-rooftop-web", 'topic', "Open white rooftop web bridges",
        "Target the centre of a bunched rooftop web and hit it with a damaging ranged move. If the web is already stretched flat, walk across.",
        'walkthrough.html#mission-16', "white web bridge", "how to open white web bridge", "what move opens spider webs")

    for record in load('side-guide.json'):
        n, name = record['number'],record['name']
        label = f'{int(n):03}' if n.isdigit() else n
        solution = [plain(v) for v in record.get('solution',[]) if plain(v)]
        reward = [plain(v) for v in record.get('reward',[]) if plain(v)]
        answer = join(' '.join(solution[:2]) or record.get('unlock'), record.get('location'))
        add(f'side-{n}', 'side-mission', f'Side Mission {label}: {name}', answer,
            f'side-missions.html#quest-{n}', f'side mission {n}', f'side mission {label}', f'#{label}',
            'side quest optional request', record.get('unlock'), record.get('location'),
            *reward[:3], *solution[1:4])

    for rec in load('hyper.json'):
        n, title = rec['number'], rec['name']
        steps = tagged_text(hyper[str(n)],'li')
        add(f'hyper-{n}', 'hyperspace', f'Hyperspace Mission {n:02}: {title}',
            ' '.join(steps[:2]), f'mega-dimension.html#hyper-{n}',
            f'hyperspace mission {n}', f'DLC mission {n}', 'Mega Dimension', *steps[1:4])

    type_source = read('dex-type-rules.js')
    type_rules = json.loads(type_source.split('window.ATLAS_TYPE_RULES =', 1)[1].strip().removesuffix(';'))
    assert len(type_rules) == 18
    evolution_to = defaultdict(list)
    dex_base = load('dex.json')
    base_names = {str(p['number']):p['name'] for p in dex_base}
    portal_source = read('atlas-hyperspace-routes.mjs')
    portal_types = json.loads(re.search(r'const reviewedPortalRoutes=(\{.*\});', portal_source).group(1))
    portal_evolutions = json.loads(re.search(r'const evolutionRoutes=(\{.*\});', portal_source).group(1))
    portal_legends = json.loads(re.search(r'const fieldbookRoutes=(\{.*\});', portal_source).group(1))
    legendary_cards = read('legendaries.html')
    def legend_search_route(national):
        slug = portal_legends.get(national)
        if not slug:
            return '', ''
        card = re.search(rf'<article id="legend-{re.escape(slug)}">(.+?)</article>', legendary_cards, flags=re.S)
        assert card, slug
        first = tagged_text(card[1], 'p')
        assert len(first) >= 4 and first[1].startswith('Where:'), slug
        if slug in {'darkrai','rayquaza'}:
            return f'legendaries.html#legend-{slug}', first[2]
        if slug in {'cobalion','terrakion','virizion','keldeo','meloetta'}:
            tail = 'A specific Pokémon is not guaranteed; the sixth-scan safeguard applies to any eligible Legendary in the group.'
        else:
            tail = first[3]
        return f'legendaries.html#legend-{slug}', join(first[2],tail)
    portal_forms = json.loads(re.search(r'const portalFormLabels=(\{.*\});',portal_source).group(1))
    portal_forms['999'] = ['Chest Form']
    form_requirements = {
        ('83',1): 'Evolution to Sirfetch’d: land at least three critical hits with Galarian Farfetch’d in one battle, then choose Evolve.',
        ('562',1): portal_evolutions['867']['note'],
        ('999',0): portal_evolutions['1000']['note'],
    }
    def search_forms(national,species):
        labels = portal_forms.get(national,[])
        encounters = portal_types.get(national,[])
        result = []
        for slot, label in enumerate(labels):
            routes = [r for r in encounters if r['form']==slot]
            if not routes:
                continue
            has_species = species.casefold().replace("’", "'") in label.casefold().replace("’", "'")
            aliases = [label] if has_species else [
                f'{species} {label}',f'{label} {species}',
                f'{species} {label.removesuffix(" Form").removesuffix(" Plumage")}',
            ]
            if label.endswith(' Rotom'):
                aliases.append('Rotom '+label.split(' ')[0])
            if label == 'Rotom (ordinary form)':
                aliases.extend(['ordinary Rotom','Rotom normal form','normal Rotom'])
            if label.startswith(('Male ', 'Female ')):
                aliases.append(species+' '+label.split(' ')[0])
            pretty = label if has_species else f'{species} ({label})'
            result.append({'name':pretty,'aliases':list(dict.fromkeys(aliases)),
                'base': label==portal_stat_forms.get(national),
                'pools': [[r['rank'],r['type'],'–'.join(map(str,r['catch'])),'–'.join(map(str,r['alpha']))] for r in routes],
                **({'evolution':form_requirements[national,slot]} if (national,slot) in form_requirements else {})})
        return result

    portal_stat_forms = json.loads(re.search(r'const hyperspaceStatForms=(\{.*\});',portal_source).group(1))
    hyper_parent_ids = {'350':349,'865':83,'867':562,'936':935,'937':935,'979':57,'1000':999}
    hyper_names = {str(p['national']):p['name'] for p in load('hyperdex.json')}
    hyper_forward = defaultdict(list)
    for child,parent in hyper_parent_ids.items():
        hyper_forward[str(parent)].append(hyper_names[child]+': '+portal_evolutions[child]['note'])

    # Use the public Fieldbook as the single list of unavailable Alphas.
    limits = re.search(r'<section[^>]+id="limits".*?<div class="alpha-name-cloud alpha-unavailable">(.*?)</div>', read('alphas.html'), re.S)
    unavailable_alphas = set(re.findall(r'<span>([^<]+)</span>', limits.group(1)))
    assert unavailable_alphas, 'Alpha limits section must contain the unavailable species'
    fixed_alphas = defaultdict(list)
    for zone in load('alpha-guide-data.json')['zones']:
        for name, level, *condition in zone['entries']:
            if zone.get('rotating'):
                continue
            c = f'Wild Zone {zone["zone"]}'
            if level: c += f' at Lv. {level}'
            if condition and condition[0]: c += f' ({condition[0]})'
            fixed_alphas[name.split(' (',1)[0]].append(c)
    locations = load('dex-locations.json')
    reviewed_base_evolution = set(locations.get('reviewedBaseEvolution', []))
    for number, (parent, instruction) in locations['base'].items():
        if parent and number in base_names:
            evolution_to[parent].append((base_names[number], instruction))
    def defence(types):
        rules = defaultdict(list)
        for row in type_rules:
            multiplier = 1
            for defender in types:
                multiplier *= 0 if defender in row['zero'] else 2 if defender in row['super'] else 0.5 if defender in row['half'] else 1
            rules[multiplier].append(row['type'])
        def describe(groups):
            return '; '.join(f'{label}: '+', '.join(rules[n]) for n,label in groups if rules[n])
        return describe([(4,'4×'),(2,'2×')]), describe([(0.5,'½×'),(0.25,'¼×'),(0,'immune to')])

    guides = exported_object(read('dex-capture-guides.mjs'),'captureGuides')
    verified = exported_object(read('dex-verified-routes.mjs'),'verifiedRoutes')
    zone_by_name = defaultdict(list)
    for n, names in load('zone-rosters.json').items():
        for name in names:
            zone_by_name[name].append(n)
    sewer_encounters = {}
    for m in re.finditer(r"\{name:'[^']+', national:(\d+), ordinary:'([^']+)', alpha:'([^']+)'(?:, direction:'([^']*)')?\}",read('dex-sewer-routes.mjs')):
        national, ordinary, alpha, direction = m.groups()
        sewer_encounters[int(national)] = join(f'Main Access sewers, Lv. {ordinary}; chance Alpha Lv. {alpha}',direction)
    for key, file, dex_label in [('lumiose','dex.json','Lumiose'),('hyperspace','hyperdex.json','Hyperspace')]:
        for p in load(file):
            name, n, types, stats = p['name'],p['number'],p['types'],p['stats']
            stats_text = ' · '.join(f'{label} {v}' for label,v in zip(('HP','Atk','Def','Sp.Atk','Sp.Def','Spe'),stats))
            no, stat_terms = str(n), [' '.join(types)+' type', stats_text, f'National #{p["national"]}',f'{dex_label} Pokédex #{n}']
            base_href = 'index.html?' + urlencode(dict(dex=key,pokemon=name)) + '#pokedex'
            parts, capture, evolution, alpha_answer, condition_lines, underground = [], '', '', '', [], ''
            if key == 'lumiose':
                exact = tagged_text(verified.get(no,''),'p')
                city = guides.get(no,{})
                generic = locations['base'].get(no,[])
                area = zone_by_name[name]
                zone_text = 'Wild Zones '+', '.join(area) if len(area)>1 else ('Wild Zone '+area[0] if area else '')
                underground = sewer_encounters.get(p['national'],'')
                generic_text = join((f'From {generic[0]}' if generic and generic[0] else None),*(generic[1:2]))
                route_parts = [*exact[:2],*city.get('directions',[])[:2],*city.get('additional',[])[:1],underground,generic_text,zone_text]
                capture = next((x for x in [exact[0] if exact else '', *(city.get('directions',[])[:1]), underground, generic_text, zone_text] if x),'')
                zone_notes = [join(*pair) for pair in city.get('zones',[])]
                parts = [*route_parts, *(f'Wild Zone {z}' for z in area), *zone_notes]
                condition_lines = [*exact, *city.get('directions',[]), *zone_notes, underground, generic_text]
                parts.extend({'47': ['Alpha Pancham', 'how to evolve Pancham', 'Pancham Dark type in party'], '48': ['Alpha Pangoro early', 'Pangoro Dark type in party', 'Pangoro Mission 40', 'Pangoro before postgame'], '67': ['Gengar without trading', 'Gengar no trade', 'how do I get Gengar without trading', 'how to get Gengar without trading'], '89': ['Alpha Gardevoir before postgame', 'Alpha Gardevoir early', 'Gardevoir without Mystery Gift', 'how to evolve Ralts into Gardevoir']}.get(no, []))
                if no == '198':
                    parts.extend(['Steelix without trading', 'Steelix no trade'])
                explicit_evolution = [v for v in exact if re.match(r'^(?:Level|Stone|Trade|Item|Friendship) evolution:',v,re.I)]
                if explicit_evolution:
                    evolution = explicit_evolution[0]
                elif generic and generic[0]:
                    evolution = (f'From {generic[0]}: {generic[1]}' if no in reviewed_base_evolution else join(f'From {generic[0]}', generic[1]))
                forwards = evolution_to[name]
                if forwards:
                    forward = '; '.join(f'{child}: {instruction}' for child,instruction in forwards)
                    evolution = join(forward, f'How to get {name}: {evolution}' if evolution else '')
                if no == "48":
                    alpha_answer = ('Early: finish the Wild Zone 3 survey after Alphas unlock. Evolve a chance Lv. 19–20 Alpha Pancham at Lv. 32+ with another Dark type. '
                                    'Direct: one-time Lv. 70 on the Wild Zone 9 roof in Main Mission 40; chance Lv. 64–65 in the Wild Zone 20 rotation.')
                elif fixed_alphas[name]:
                    alpha_answer = 'Fixed Alpha records: ' + '; '.join(fixed_alphas[name]) + '. See the Alpha Fieldbook for access.'
                elif underground:
                    alpha_answer = underground
                else:
                    exact_alpha = [v for v in condition_lines if v and re.search(r'\b(?:chance Alpha|Alpha '+re.escape(name)+r')\b',v,re.I)]
                    if exact_alpha:
                        alpha_answer = exact_alpha[0]
            else:
                stars,note = region_ranges(locations['hyper'].get(no,{}))
                star_text = 'Hyperspace danger '+', '.join(str(s)+'★' for s in stars) if stars else ''
                capture = join(star_text,note)
                national = str(p['national'])
                evo = portal_evolutions.get(national, {}).get('note','')
                if evo:
                    capture = evolution = evo
                elif re.search(r'^(?:Evolve|Trade|Use) ',note):
                    evolution = note
                if hyper_forward[national]:
                    evolution = join('; '.join(hyper_forward[national]), evolution)
                encounters = portal_types.get(national,[])
                if encounters:
                    pools = list(dict.fromkeys(f'{r["type"]} {r["rank"]}★' for r in encounters))
                    pool_text = ', '.join(pools)
                    if national in {'52','53','83','105','122','211','479','562','849','876','931','978'}:
                        capture = 'Mega Dimension pools: '+pool_text+'. Availability and levels depend on the form; check the Pokédex entry.'
                    else:
                        capture = 'Check '+pool_text+' Mega Dimension portals. Encounters rotate.'
                    alpha_answer = 'Chance Alpha pools: '+pool_text+'. Check the Pokédex for form and level ranges.'
                    if national == '999':
                        capture = 'Chest Form is a candidate in 5★ Ghost Special Scans, not a guaranteed encounter.'
                if national in portal_legends:
                    capture = 'See this Pokémon’s Legendary Fieldbook route linked from the Pokédex; the ordinary rotating portal rules do not replace its quest.'
                parts = [star_text,note,'Mega Dimension portal',capture]
            # Stats stay visible for every Pokémon; provide the most useful
            # capture lead where the Atlas actually has one, without inventing it.
            summary = join('/'.join(types),stats_text,shorter(capture,168) or 'See the Pokédex entry for capture notes.')
            weak,resist = defence(types)
            condition_candidates = (sentence for line in condition_lines if line
                for sentence in re.split(r'(?<!\bLv)(?<=[.!?])\s+',line))
            conditional = list(dict.fromkeys(shorter(t,250) for t in condition_candidates
                if re.search(r'\b(weather|sunny|night|daylight|day|daytime|rain(?:y|ing)?|dusk|dawn|morning)\b',t,re.I)))
            add(f'dex-{key}-{n}', 'pokemon', name,summary,base_href,'Pokémon Pokédex catch find evolve stats',*stat_terms,*parts)
            facts = {'stats':f'{"/".join(types)}. Base stat total {p["total"]}. {stats_text}.',
                     'route':shorter(capture,300), 'conditions':conditional[:8],
                     'evolution':shorter(evolution,330), 'weak':weak, 'resist':resist,
                     'form':portal_stat_forms.get(str(p['national'])) if key=='hyperspace' else None,
                     'forms':search_forms(str(p['national']),name) if key=='hyperspace' else None,
                     'alpha':shorter(alpha_answer,310), 'sewer':underground, 'national':p['national'], 'number':n, 'region':key}
            if name in unavailable_alphas:
                facts.update(alpha=f'{name} has no obtainable Alpha form in Legends: Z-A or Mega Dimension.', alphaHref='alphas.html#limits')
            elif name == 'Gholdengo':
                facts.update(alpha='Evolve an Alpha Gimmighoul using 999 Gimmighoul Coins. It stays Alpha after evolving.', alphaHref='alphas.html#dlc-roster')
            if key == 'lumiose' and no == '48':
                facts['directAlphaMission'] = next(p for p in exact if p.startswith('One-time direct catch:'))
            if key == 'lumiose' and no in reviewed_base_evolution:
                facts.update(evolvesFrom=generic[0], evolveIntoThis=generic[1])
            if key == 'hyperspace':
                legend_href, legend_route = legend_search_route(str(p['national']))
                if legend_href:
                    assert legend_href.partition('#')[2] in anchors('legendaries.html')
                    facts.update(legendHref=legend_href, legendRoute=shorter(legend_route,395))
            rows[-1]['dexFacts'] = {k:v for k,v in facts.items() if v}

    acquisitions = {r['number']:r for r in load('tm-acquisition.json')}
    for zone, items in load('zone-items.json').items():
        for index, p in enumerate(items):
            photo, name, clue = p.get('photoAnchor'),p['name'],p.get('method')
            href = (f'collectible-fieldbook.html#{photo}' if photo and photo in anchors('collectible-fieldbook.html')
                    else f'items.html#zone-{zone}')
            add(f'zone-item-{zone}-{index}', 'item', f'{name} · Wild Zone {zone}',
                join(clue or 'See the Wild Zone checklist; exact pickup details are not recorded here.',
                     f'Quantity {p["quantity"]}' if p.get('quantity') else None),
                href, name, f'Wild Zone {zone}', 'items pickups')
    # Explicit primary sectors only: a neighbouring sector isn't a pickup location.
    screw_sectors = {
        9:'vert 7', 33:'rouge 3', 36:'vert 1', 38:'vert 7', 51:'magenta 7',
        54:'rouge 4', 55:'magenta 9', 56:'magenta 9', 58:'jaune 6', 59:'jaune 9',
        60:'jaune 9', 61:'jaune 11', 62:'jaune 11', 63:'rouge 8', 65:'magenta 9',
        66:'magenta 2', 70:'bleu 3', 77:'jaune 4', 83:'jaune 5',
    }
    screw_titles = {
        55:'Colorful Screw · Magenta Sector 9 · Café Triste upper scaffold',
        56:'Colorful Screw · Magenta Sector 9 · Café Triste street-end scaffold',
        65:'Colorful Screw · Magenta Sector 9 · Wild Zone 18 gate lower landing',
    }
    for p in load('collectible-photo-register.json')['entries']:
        name, area = p['name'],p.get('location')
        note = p.get('notes') or p.get('directions') or ''
        if p.get('category') == 'screw':
            find = p['fieldFind']
            paragraphs = (p.get('notes') or '').split('\n\n')
            approach = p.get('directions') or (note if find in (77,83,93) else next(iter(paragraphs[1:]), ''))
            if find == 70: approach = 'Look down from the tiled rooftop north of Aymlis Park for the purple beam on the blue-edged scaffold, west of Café Woof.'
            if isinstance(approach,list): approach = ' '.join(approach)
            add(f'photo-{p["id"]}', 'item', screw_titles.get(find,p.get('title') or join(name,area)),
                approach or 'Open the photos for the approach and pickup details.',
                f'collectible-fieldbook.html#{p["id"]}',name,area,'photographs screenshot fieldbook',f'screw find {find}')
            rows[-1]['screwPhotoFind'] = find
            if find in screw_sectors: rows[-1]['screwPhotoSector'] = screw_sectors[find]
            continue
        if isinstance(note,list): note = ' '.join(note)
        add(f'photo-{p["id"]}', 'item', p.get('title') or join(name,area),
            ("Ride the Hibernal Avenue Holovator after Side Mission 80, then cross the rooftop web to the upper Wild Zone 15 gate. Pick up Earth Power beside the hedge on Café Ultimo’s roof." if p['id'] == 'wz15-cafe-ultimo-rooftop-earth-power' else
                acquisitions[PHOTO_TMS[p['id']]]['directions'] if p['id'] in PHOTO_TMS else
                join(area,note) if note else join(area,'Open the verified photo location and approach notes.')),
            f'collectible-fieldbook.html#{p["id"]}', name,area,'photographs screenshot fieldbook',
            p.get('category'), 'photos gallery' if p.get('fieldFind') in (71, 72, 73) else '',
            *(["where is thunder wave","Thunder Wave photos","Hotel Z courtyard TM"] if p['id'] == 'vert-8-hotel-z-courtyard-thunder-wave' else ()),
            *(['Power Gem photos', 'Hotel Z rooftop TM'] if p['id'] == 'vert-9-hotel-z-rooftop-power-gem' else ()),
            *(['Earth Power photos', 'Wild Zone 15 Earth Power', 'where is earth power', 'Café Ultimo rooftop TM'] if p['id'] == 'wz15-cafe-ultimo-rooftop-earth-power' else ()))
    add('jaune-pickup-route','item','Jaune pickup routes','Photographs for the Hibernal Avenue lift, Jaune Sector 4 scaffold and roofs, and Jaune Plaza.', 'collectible-fieldbook.html#jaune-pickup-route','Jaune pickup routes Hibernal scaffold Holovator photos')
    add('jaune-vert-pickup-route','item','More Jaune and Vert pickup routes','Photos and pickup clues for Jaune Plaza roofs, City Hall, Saison Canal and the Vert Sector 6 park.','collectible-fieldbook.html#jaune-vert-pickup-route','Vert 6 Le Nah Jaune 6 pickup photos')
    for p in load('screw-areas.json'):
        n = p['number']
        add(f'screw-{n}','item',f'Colorful Screw #{n}',join(p.get('district'),p.get('location'),'Approximate checklist clue.'),
            f'index.html?screw={n}#items', f'screw {n} colourful screw {n}',p.get('district'),'roof scaffold collectible')
    for p in load('sewer-photo-register.json')['pickups']:
        add(p['id'], 'sewer', f'{p["name"]} · Lumiose Sewers',
            join(p.get('placement'),f'Main Access map pin {p["pin"]}'),
            f'sewers.html#{p["id"]}',p['name'],'sewer underground pickup',f'pin {p["pin"]}')
    preexisting_tms = {r.get('tmNumber') for r in rows}
    for n, tm in acquisitions.items():
        if n in preexisting_tms and n not in {8, 19, 52, 54, 62, 74, 101, 158, 159, 160}:
            continue
        group = 'Mega Dimension DLC' if tm['edition'] == 'dlc' else 'Base game'
        add(f'tm-catalogue-{n}', 'item', f'TM{n:03} {tm["move"]}', tm['directions'],
            f'items.html#tm-{n:03}', tm['move'], tm['method'], group)
    assert {r['tmNumber'] for r in rows if 'tmNumber' in r} == set(range(1,161))
    for n, names in load('zone-rosters.json').items():
        add(f'zone-{n}', 'topic', f'Wild Zone {n}', 'Pokémon: '+', '.join(names),
            f'maps.html#zone-{n}',f'zone {n}', 'map roster Pokémon catch alpha', ' '.join(names))
    for zone in sorted(anchors('sector-maps.html')):
        if not (m := re.fullmatch(r'(bleu|jaune|magenta|rouge|vert)-(\d+)', zone)):
            continue
        district, number = m.groups()
        label = f'{district.title()} Sector {number}'
        add(f'sector-{zone}','topic',label,f'Open the {label} close-up for local routes, map images and access clues.',
            f'sector-maps.html#{zone}',f'{district} sector {number}', 'city district map roofs holovators')
    # Explicit allowlist for public guides. No whole-site crawl can inadvertently
    # add the feedback/admin tools, unpublished draft notes or personal data.
    topics = [
        ('directory','Find a guide','All public guide chapters organised by what you want to do.','guide-directory.html','navigation menu chapters quick links'),
        ('journey','Complete journey route','Follow the main story, side requests and Mega Dimension in play order.','journey.html','start play order walkthrough progress'),
        ('walkthrough','Walkthrough and saved story progress','Track all 42 story and postgame missions on this device.','index.html#walkthrough','story missions check marks'),
        ('side-tracker','Side missions and saved progress','Find or track 200 numbered requests and three EX missions.','index.html#sidequests','side quests optional checklist'),
        ('pokedex','Lumiose & Hyperspace Pokédex','Search regional Pokédex entries, stats, and capture directions.','index.html#pokedex','base game DLC all Pokémon'),
        ('alpha','Alpha Fieldbook','Find Alpha encounters by city area, fixed spawn and mission.','alphas.html','alpha pokemon red eyes alpha levels'),
        ('alpha-limits','Which Pokémon cannot be Alpha?','See the Alpha Fieldbook’s list of species with no obtainable Alpha form in Z-A or Mega Dimension.','alphas.html#limits','unobtainable Alpha Pokémon','unavailable Alphas','Alpha locked Pokémon','which Pokémon cannot be Alpha'),
        ('arena-rewards','Rogue Mega Arena rewards and Survey Points','Win a Lv. 200 city Arena rematch for 10,000 Survey Points. Break the gold Bonus Ball before leaving. This is not the Quasartico simulator.','mega-dimension.html#survey-point-routes','Hyperspace Rogue Mega Arena rewards','Arena Bonus Ball','Survey Points','gold Bonus Ball'),
        ('portal-refresh', 'Refresh Hyperspace distortions', 'Rest on a bench to refresh ordinary portals. A pending Rogue Mega Arena keeps the same boss. Check the rainbow portal’s silhouette before entering. Ordinary 5★ Wild and Battle portals need Special Scans.', 'mega-dimension.html#survey-point-routes', 'how to refresh Hyperspace distortions', 'bench reset portals', 'reroll Hyperspace Wild Zones', 'Arena boss not changing', 'refresh Rogue Mega Arena', '5 star Wild and Battle portals', '5 star Special Scan unlock', '4 star Hyper Berry farming'),
        ('alpha-dratini','Alpha Dratini rooftops','In Vert Sector 6, climb the ladder on the building beside Restaurant Le Nah and cross the roof gap. Alpha Dratini is Lv. 38–39 and is not guaranteed.','alphas.html#alpha-dratini-rooftops','Alpha Dratini, Restaurant Le Nah, Vert Sector 6, Café Kizuna, Jaune Sector 5, chance encounter'),
        ('legends','Legendary and mythical collection','Follow the story, gifts and DLC routes for legendary and mythical Pokémon.','legendaries.html','Xerneas Yveltal Zygarde Mewtwo Diancie'),
        ('shiny','Shiny hunting','Build a shiny-hunting route and see documented preparation.','shiny-hunting.html','shiny charm hunt'),
        ('mable','Mable’s research and rewards','Catch, evolve and survey Wild Zones. Mable gives the Shiny Charm at research level 50.','mable-research.html#reward-list','research tasks shiny charm'),
        ('maps','Lumiose maps and Wild Zones','Find city location maps and individual Wild Zone close-ups.','maps.html','city map wild zones districts'),
        ('tm-catalogue','All 160 TMs','Find every base-game and Mega Dimension TM by pickup, reward or trader.','items.html#tm-catalogue','TM list, TM catalogue, technical machines, all TM locations'),
        ('sewers-map','Lumiose Sewers Map','Open the separate Lumiose Sewers map for Main Access entrances, the underground layout and pickup routes.','maps.html#sewer-maps','sewer map, sewers map, underground map, Main Access, sewer entrances'),
        ('explorer','Interactive Lumiose map','Explore city locations and switch map overlays.','atlas-explorer.html','map explorer coordinates layers'),
        ('sewers','Lumiose Sewers: Main Access','See the route into the sewers, the eleven pickup pins, Pokémon encounters and original photos.','sewers.html','sewer underground tunnel main mission 19 side mission 57'),
        ('sewer-access','Sewers entrance and revisit','Enter through the Bleu Sector 7 Clawitzer fountain in Main Mission 19; return after starting Side Mission 57 using the underground path at Wild Zone 5.','sewers.html#access','ice beam fountain returning Camerupt Entrepreneur'),
        ('sewer-photos','Sewers photo gallery','Open the original sewer survey photos at full size.','sewers.html#photos','sewer map photographs screenshots'),
        ('item-checklist','Item Atlas and Colorful Screw checklist','Track Wild Zone pickups and Colorful Screws on this device.','index.html#items','colourful screws items saved progress'),
        ('screw-photos','Colorful Screw photos','See the existing Screw routes, with map, approach and pickup photographs where available. Photo find numbers are not checklist numbers.','collectible-fieldbook.html#screw','screw photo gallery colourful screw screenshots'),
        ('photos','Photographic collectible fieldbook','See original approach, map, pickup and access photos for TMs, items and Colorful Screws.','collectible-fieldbook.html','gallery item photo screenshots'),
        ('bosses','Boss battle plans','Find counters and arena tactics for Rogue Mega, DLC and legendary battles.','boss-guide.html','combat weakness rogue mega dodge counter'),
        ('zygarde','Zygarde: all three Formes','Use Moonblast at range, Dazzling Gleam when Zygarde closes in, and Draining Kiss in safe openings to heal. During the giant Z attack, move into a triangular gap at the edge.','boss-guide.html#zygarde-fight','Gardevoir, Draining Kiss, Moonblast, Dazzling Gleam, Energy Ball','serpent cell 10 percent 50 percent complete forme, finale, final boss, core enforcer'),
        ("nihil-light", "Nihil Light: Mega Zygarde boss tip", "Equip Zygardite and set Core Enforcer. At half HP or less, Zygarde becomes Complete Forme. Mega Evolve when Mega Power is ready to turn Core Enforcer into Nihil Light.", "boss-guide.html#nihil-light", "night light", "how to use Nihil Light", "how do I use Nihil Light", "how to get Nihil Light", "Mega Zygarde Nihil Light", "how to activate Nihil Light", "Nihil Light boss tip", "why is Nihil Light not showing", "what is Nihil Light", "does Nihil Light hit Fairy"),
        ("heatran-battle", "Rogue Mega Heatran boss fight", "Ground hits Heatran for quadruple damage; Water is a backup. Sprint sideways from the tracking beam and dodge through the fiery boulder gaps. The Mission 9 encounter opens at 28,000 Survey Points. Catch Heatran to receive Heatranite.", "legendaries.html#legend-heatran", "how to beat Heatran", "how do I beat Heatran", "how to defeat Mega Heatran", "how to beat Rogue Mega Heatran", "how to dodge Heatran", "Heatran battle plan", "Heatran counter", "Heatran weaknesses", "Rogue Mega boss", "Hyperspace Infernal Arena", "how to get Heatranite", "Heatran mega stone"),
        ('royale','Story Z-A Royale promotion battles','See opponent teams and ticket objectives for the story rankings.','royale-guide.html','story promotion ranks Z A challenger ticket'),
        ('darkrai-battle','How to beat Darkrai','Use Fairy, Fighting or Bug. Dodge Dark Void; recall a drowsy Pokémon. Attack during safe openings after the falling attacks.','mega-dimension.html#hyper-11','darkrai boss battle strategy tactics'),
        ('rayquaza-battle','How to beat Rayquaza','Use Ice before Mega Evolution. Delta Stream removes the four-times Ice weakness; keep Fairy or Dragon as backup. Dodge the twisters and strike after Meteor Beam.','mega-dimension.html#hyper-12','rayquaza boss battle strategy tactics'),
        ('ranked','Ranked Battles and Mega Stone rewards','See online Ranked Battles and how seasonal Mega Stone rewards work.','battles.html','competitive ranked online mega stones'),
        ('types','Type matchups and weaknesses','Check strengths, resistances and immunities for all 18 types.','type-chart.html','effectiveness weakness double super effective'),
        ('dlc','Mega Dimension expansion','Follow 14 Hyperspace missions and plan portal exploration.','mega-dimension.html','DLC Hoopa Ansha distortions'),
        ('hyperspace-maps','Hyperspace maps','Compare recurring Hyperspace layouts before following the live portal marker.','hyperspace-maps.html','DLC Hoopa distortion footprint map'),
        ('berries','Berries and donut recipes','Check berries, flavour effects and Hyperspace donut preparation.','index.html#berries','Hyper Berry Ansha timer ingredients'),
        ('city-life','City Life guide','Browse cafés, restaurants, useful services, training, photography and repeatable challenges.','game-content.html','places shops fashion food training'),
        ('shops','Shops, Mega Shards and supplies','See who sells supplies and how to exchange Mega Shards or spend Colorful Screws.','shops.html','store Pokédollars Mega Stones Quasartico'),
        ('clothing','Clothing and fashion','Shop the five arcades and locate outfits, accessories and unlocks.','clothing-guide.html','fashion outfits wardrobe boutiques'),
        ('hair','Hair and beauty','Locate all five salons and find hairstyle, colour and makeup options.','hair-beauty-guide.html','hairstyle makeup face colour'),
        ('gifts','Mystery Gifts and online rewards','Find gift-claim instructions and separate online rewards from story unlocks.','rewards.html','special event distribution codes mystery gift'),
        ('poke-ball-pattern-vivillon-gift','Poké Ball Pattern Vivillon Mystery Gift','Choose Get via Internet, no password. Ends 26 February 2027 at 01:59 UTC.','rewards.html#gift-poke-ball-vivillon','Vivillon gift Vivillon Mystery Gift Vivillon code Poké Ball Pattern Vivillon'),
        ('catching-alphas', 'How to catch Alpha Pokémon', 'Throw when stars appear above the stunned Alpha. That brief window gives a 3× capture modifier instead of the status bonus. Story rank affects catch difficulty separately from obedience.', 'alphas.html#catching-alphas', 'alpha catch rate', 'how to catch alphas', 'rank catch penalty', 'stun bonus', 'alpha catching tips'),
        ('blue-canari-plush', 'Blue Canari Plush', 'Spend 3 Colorful Screws at Racine Construction for Blue Lv. 1 after Rank Y. The three levels multiply the capture calculation by 1.10×, 1.20× and 1.35×.', 'shops.html#shop-plush', 'where to spend colorful screws', 'where to trade colorful screws', 'blue plush catch rate', 'canari plush exchange'),
        ('gardevoirite', 'Gardevoirite', 'Exchange 240 Mega Shards for Gardevoirite at Quasartico Inc.', 'shops.html#shop-quasartico', 'Gardevoir mega stone', 'where to get Gardevoirite'),
        ('gengarite', 'Gengarite', 'Buy Gengarite for ₽50,000 at the Stone Emporium on Vernal Avenue.', 'shops.html#shop-stones', 'Gengar mega stone', 'where to get Gengarite'),
        ('steelixite','Steelixite','Buy it for ₽70,000 at the Stone Emporium on Vernal Avenue.','shops.html#shop-stones','Steelix mega stone Steelixite location'),
        ('gift-shiny-xerneas','Shiny Xerneas Mystery Gift','Level 100. In Link Play → Mystery Gift → Get with Code/Password, enter CELEBRATE30TH. Available until 7 January 2027.','rewards.html#gift-shiny-xerneas','shiny xerneas gift event password code redeem claim'),
        ('gift-shiny-yveltal','Shiny Yveltal Mystery Gift','Announced for 10 December 2026 to 4 February 2027. The password is due on 10 December. Use Link Play → Mystery Gift → Get with Code/Password when it is released.','rewards.html#gift-shiny-yveltal','shiny yveltal gift event password code redeem claim'),
        ('home','Pokémon HOME connection','See the HOME fieldbook, gifts, and registering catches in HOME.','home-connection.html','transfer deposit register free gift'),
        ('essentials','Essentials for new players','Catch, evolve, master moves and learn game controls.','index.html#essentials','beginner controls basics evolution catching'),
        ('starters','Starter Pokémon','Compare Z-A’s three starters by type and stats.','index.html#starters','Chikorita Tepig Totodile new player'),
        ('secrets','Secrets and tricks','Browse extra game tips and optional discoveries.','index.html#secrets','hidden secrets tips'),
        ('coverage','Coverage and known gaps','See what the guide verifies and what still needs an in-game check.','coverage.html','sources credits known missing coverage')
    ]
    for id,title,summary,href,*kw in topics:
        add(f'topic-{id}','topic',title,summary,href,*kw)
    game = load('game-content-data.json')
    city_sections = {
        'cafes':'See café locations, menus and prices.',
        'restaurants':'See the repeatable three-course restaurant battles.',
        'services':'Find useful NPCs and services around Lumiose.',
        'training':'Learn ways to level up and train Pokémon.',
        'titles':'Browse titles and what unlocks them.',
        'multiplayer':'Find trade, battle and music features.',
        'photo':'Take in-game photos and customise your look.',
        'challenges':'Find repeatable activities, battles and challenges.',
        'world':'Check time, weather, and trainer health.',
        'acquisition':'Find gift Pokémon and NPC trade routes.',
        'completion':'A route for finishing side content and collection.'
    }
    for slug,title in game['sections']:
        add(f'city-{slug}','topic',title,city_sections[slug],f'game-content.html#{slug}','City Life',slug)
    for section in ('cafes','restaurants','services'):
        for row in game[section]:
            id,name = row['id'],row['name']
            summary = join(row.get('location'),row.get('unlock'),row.get('description'),
                           f'{len(row["menu"])} menu choices' if row.get('menu') else None)
            add(f'city-{id}','topic',name,summary,f'game-content.html#{id}','City Life',section,
                *(x['name'] for x in row.get('menu',[]) if x.get('name')))
    counts = Counter(x['type'] for x in rows)
    expect = {'mission':42,'side-mission':203,'hyperspace':14,'pokemon':364,'sewer':11}
    for k,v in expect.items(): assert counts[k]==v,(k,counts[k])
    for x in (r for r in rows if r['type']=='pokemon'):
        q=parse_qs(urlsplit(x['href']).query)
        assert q['dex'][0] in ('lumiose','hyperspace') and q['pokemon'][0]==x['title']
    return {'version':1,'entries':rows}, dict(sorted(counts.items()))


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('dist',type=Path)
    parser.add_argument('output',type=Path)
    args=parser.parse_args()
    data, counts=build(args.dist)
    args.output.write_text(json.dumps(data, ensure_ascii=False, separators=(',',':'))+'\n',encoding='utf-8')
    print(json.dumps({'entries':len(data['entries']),'types':counts,'bytes':args.output.stat().st_size},ensure_ascii=False))


if __name__=='__main__': main()
