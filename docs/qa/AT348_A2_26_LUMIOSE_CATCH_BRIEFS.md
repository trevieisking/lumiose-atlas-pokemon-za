# AT-348 A2-26 — Catch directions on eight existing Lumiose Pokédex cards

29 November 2026 · Manifest 199 / Joint Ledger 207. Scope: existing draft #233, parent `6672c525cad734cdf2f78d33a117fa876168eef3`. AT-350's separately published mission package stays on Workspace v47; v46 remains its rollback. This follow-up adds a content-only batch and does not change either live site.

| Entry | Added to the existing Where to get panel |
| --- | --- |
| #036 Staryu | Zone 2 nighttime water and separate fixed Alpha; Zone 10 lower canal, story gate and day/night distinction |
| #037 Starmie | Zone 16 northern fountain and Rank C gate; Water Stone option and existing Mission 100 link; Zone 20 not guaranteed |
| #111 Shuppet | Nighttime central plaza in Zone 7 and central trees in Zone 15, with both unlocks |
| #112 Banette | Zone 15 at night; ordinary catch versus fixed Alpha on the west-garden route |
| #158 Furfrou | Zone 11 south bank and Zone 19 garden paths; fixed Alpha timing qualified |
| #182 Phantump | Zone 13's northern path at night, beside the buildings north of Rouge Sector 7 |
| #183 Trevenant | Fixed Alpha on the northern path at night without a trade; Zone 15 disputed, not promoted |
| #190 Lampent | Zone 17 upper roofs at night from the Rank C unlock |

## Sources and limits

- Staryu: [Zone 2 encounter table](https://www.serebii.net/pokearth/lumiosecity/wildzone2.shtml), [nighttime water encounter](https://www.powerpyx.com/pokemon-legends-z-a-staryu-location/), [Zone 10 timing and level](https://bulbapedia.bulbagarden.net/wiki/Wild_Zone_10), [zone unlock groups](https://www.serebii.net/legendsz-a/wildzones.shtml). Zone 2 night-only does not mean Zone 10 is night-only.
- Starmie: [Zone 16 firsthand fountain route](https://www.nintendolife.com/guides/pokemon-legends-z-a-wild-zone-16-guide-all-pokemon-and-alphas), [level table](https://www.serebii.net/pokearth/lumiosecity/wildzone16.shtml), [Mission 100 playthrough](https://www.thonky.com/pokemon-legends-z-a/side-mission-100-starmie-on-high). The existing side mission already gives the Water Stone route, so leave its directions unchanged.
- Shuppet, Banette and Trevenant: [Zone 7 levels](https://www.serebii.net/pokearth/lumiosecity/wildzone7.shtml), [Zone 15 field guide](https://www.nintendolife.com/guides/pokemon-legends-z-a-wild-zone-15-guide-all-pokemon-and-alphas), [Zone 15 Pokéarth table](https://www.serebii.net/pokearth/lumiosecity/wildzone15.shtml), [independent Zone 15 roster](https://bulbapedia.bulbagarden.net/wiki/Wild_Zone_15), [Zone 13 roster and levels](https://www.serebii.net/pokearth/lumiosecity/wildzone13.shtml). Pokéarth includes Zone 15 ordinary Trevenant while the independent roster omits it, so recommend the fixed Zone 13 route instead.
- Furfrou and Lampent: [Zone 11 existing evidence](AT348_A2_06_ZONE_11_CAPTURE_RESEARCH.md), [Zone 19 access/conditions](https://bulbapedia.bulbagarden.net/wiki/Wild_Zone_19), [Zone 19 existing timing qualification](AT348_A2_13_ZONES_19_20_CAPTURE_RESEARCH.md), [Zone 17 timing and levels](https://bulbapedia.bulbagarden.net/wiki/Wild_Zone_17), [rooftop evidence](AT348_A2_11_ZONE_17_CAPTURE_RESEARCH.md). Published Furfrou fixed-Alpha details support daylight; no precise later-morning cutoff is asserted.
- [Weather reference](https://www.serebii.net/legendsz-a/weather.shtml) and the existing exact-ID condition register support writing “no special weather requirement is documented” rather than promising every weather has been field-tested. No new captures were field-tested in-game. Full regional and Alpha research remains open; prioritise other entries relying entirely on links, then reconcile mismatches across the catalogues.

## Validation and promotion

Build the homepage from `src/sections/pokedex.html`; the same edited entries power the generated homepage. No changes to encounter data, Alpha classifications, existing mission text, saved progress, layout, speech engine, photographs, or URLs. Browser assertions cover the eight existing cards, link and Staryu's actual visible phrases reaching the shared player. Android physical audio and exact-head CI are separate gates, not inferred from headless tests. The open #226 photo intake remains untouched at `04347376a33d71c11dff232bc3e959952fcda9bc`.

After exact checks pass, Workspace should preview only `data-atlas-catch-brief` for IDs 36, 37, 111, 112, 158, 182, 183 and 190 plus the existing Mission 100 link in #037. Preserve the installed shared player, site project, routes, checkmarks, form, data and photos. Listen to the newly added route in the card on Android Chrome and desktop where possible before owner publication. Do not import whole pages or change a live version from this draft.
