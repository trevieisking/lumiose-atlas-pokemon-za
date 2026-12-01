#!/usr/bin/env python3
"""Render the checked acquisition data into the existing Atlas Items guide."""
import argparse, json
from html import escape
from pathlib import Path

def render(items, data):
    old_intro=' <a class="small-cta" href="sewers.html#pickup-heading">Lumiose sewer pickups and TMs</a>'
    new_intro=old_intro+' <a class="small-cta" href="#tm-catalogue">Find all 160 TMs</a>'
    assert items.count(old_intro)==1 and 'id="tm-catalogue"' not in items
    items=items.replace(old_intro,new_intro)
    header = ('<section id="tm-catalogue" class="lead" aria-labelledby="tm-catalogue-heading">'
      '<h2 id="tm-catalogue-heading">All 160 TMs: where to get them</h2>'
      '<p>Use Search Atlas at the top of any page and type a TM number or move name. The 107 base-game TMs are listed first, followed by the 53 Mega Dimension TMs. Pickups, mission rewards and shop purchases are labelled separately.</p>'
      '<p><a href="#tm-001">TM001–107: Base game</a> · <a href="#tm-108">TM108–160: Mega Dimension</a></p></section>')
    source = ('<p>Acquisition references: <a href="https://altissimo1.github.io/Supplementary-Series/Legends/Legends-Z-A/moves.html">Played location survey</a> · '
      '<a href="https://www.serebii.net/legendsz-a/tm.shtml">TM number and reward catalogue</a> · '
      '<a href="https://bulbapedia.bulbagarden.net/wiki/List_of_TMs_in_Pok%C3%A9mon_Legends:_Z-A">TM acquisition and prices</a> · '
      '<a href="https://psypokes.com/plza/mdtm.php">Photographed Mega Dimension acquisitions</a>.</p>')
    blocks=[]
    labels={'Photo route':'Open photo directions','Research reward':'Open Mable’s reward list',
      'Story reward':'Open the story walkthrough','Side Mission reward':'Open the Side Mission walkthrough',
      'Mega Shard Exchange':'Open the DLC trader guide','Pickup':'Open the area or pickup guide','NPC gift':'Open the area guide'}
    for first,last,title in [(1,27,'Base game: TM001–027'),(28,54,'Base game: TM028–054'),
        (55,81,'Base game: TM055–081'),(82,107,'Base game: TM082–107'),
        (108,134,'Mega Dimension: TM108–134'),(135,160,'Mega Dimension: TM135–160')]:
        rows=[]
        for row in data[first-1:last]:
            n=row['number']; name=escape(row['move']); how=escape(row['directions']); method=escape(row['method'])
            url=escape(row['href'],quote=True); label=labels[row['method']]
            rows.append(f'<li id="tm-{n:03}" style="scroll-margin-top:5rem"><div><strong>TM{n:03} {name}</strong><p>{method}: {how}</p><a href="{url}">{label}</a></div></li>')
        blocks.append(f'<section class="lead"><h2>{title}</h2><ul class="item-list">{"".join(rows)}</ul></section>')
    assert items.count('</main>')==1
    return items.replace('</main>', header+'\n'.join(blocks)+source+'</main>')

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('original',type=Path);p.add_argument('data',type=Path);p.add_argument('output',type=Path)
    a=p.parse_args()
    rows=json.loads(a.data.read_text())
    assert [r['number'] for r in rows]==list(range(1,161))
    a.output.write_text(render(a.original.read_text(),rows),encoding='utf-8')
