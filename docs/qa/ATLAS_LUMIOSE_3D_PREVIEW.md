# Lumiose City 3D preview: pilot and evidence gate

The standalone preview uses the existing 1920×1920 in-game map at the same native coordinates. It adds tilt, rotation, panning, pinch/dedicated zoom, automatic focus, keyboard controls and floor-tagged pickup evidence. Height offsets are schematic; this is not a full 3D mesh with measured building heights. No new service, asset upload, checkmark write or changes to the current Atlas map.

- [Nintendo's in-game city map and Holovator feature](https://www.nintendo.com/us/store/products/pokemon-legends-z-a-nintendo-switch-2-edition-switch-2/) and [the official Pokémon city overview](https://legends.pokemon.com/en-gb/story-world/lumiose-city) support layout and lift behaviour. They are not a verified collectible-coordinate or building-height registry.
- The nine centre symbols are digitised from the map image, not surveyed doors; the separate nine-name directory links to Atlas's street/sector references. The 21 Holovator points are labelled approximate approach areas. All 48 sector photographs stay available with their road labels. Two reviewed orientation labels, Jaune Street and Saison Canal, are on the city plane. Other street names remain in the source-photo directory. No guessed road position, moving portal, or building interior is drawn.
- Six primary gameplay photo sequences are available to try: Rare Candy and Full Restore around the tower in Wild Zone 20, Vert 7 Rare Candy, indoor Old Building Rare Candy, rooftop TM052 Earth Power, and the Great Ball on the blue gazebo roof. Their photos establish the scene but do not approve exact city XY. Zone-backed examples focus on the relevant zone. The production placement register currently approves zero exact pickup pins; the 3D layer requires both the existing evidence validator and an explicit official-placement approval for the same ID, XY, scene and exact source. A generic official city map cannot approve a pickup.
- Next evidence gate: register wide shots against stable crossings, canal bends, or multiple map control points. Match entrance, floor and pickup receipt without changing photo originals. Verify centre name-to-icon pairing and road labels against labelled in-game screenshots before putting those labels directly on the city plane. Only verified placements get a Poké Ball marker at their registered coordinate.

Scope is a draft preview. No publication, no navigation changes, no asset replacement and no promotion of image PR #226.

## Pilot map registration: Prism Tower area

Use western and eastern Wild Zone 20 `map-close.webp` images in the photo register. Correspondences are in an 850px-wide photo copy, measured on the actual tower footprint, not badges. Fit a projective transform to the four beveled footprint corner points and check streets/canal geometry away from the controls. Native pixel mapping uses the original 1920×1920 city map.

| Photo | Corner controls, NW/NE/SE/SW | Native reference |
| --- | --- | --- |
| NE Rare Candy | (246,173), (486,176), (487,446), (244,446) | (890,883), (1018,883), (1017,1034), (891,1034) |
| SW Full Restore | (383,60), (615,58), (616,315), (384,317) | same footprint |

Jaune Street near the east junction registered to roughly (1179,876); Saison Canal west of the tower roughly (748,888). Label anchors are orientation markers, not road centerlines. Player rings near the pickups map to roughly (981,919) and (913,989), respectively. They are **research leads only**: a standing ring is not the item, and there is no official exact pickup location source to pair with them. Neither is shipped as a Poké Ball pin.

## Pokémon Center name-matching pilot

Hibernal (Académie Étoile), Jaune (North Boulevard beyond Wild Zone 19), and Centrico (just north of Prism Tower) are matched to the in-game Center symbols by the Hibernal Ultra Ball gallery’s three labelled zoom levels, native city overlay, and Atlas City Life names. Magenta is matched by the labelled Magenta Sector 8 gallery image next to the adjacent sewer access and waterway. The remaining five matches were completed against the original wide sector photographs: Rouge is north of the cemetery (20261126_142840); Magenta Plaza is southeast of the plaza and east of the canal crossing (20261126_151459); Vernal is by Aymlis Park, and Bleu is on the outer South Boulevard (both 20261126_160741); Vert is beside Station Front, east of Hotel Z (20261126_141757). All nine name matches focus the map icons, not building entrances.

## Vert Sector 6 gazebo model

[Find 104](https://trevieisking.github.io/lumiose-atlas-pokemon-za/workspace-v48/dist/collectible-fieldbook.html#vert-6-southwest-gazebo-roof-great-ball): approach photograph shows the red beam on the apex of the blue roof; the receipt confirms Great Ball ×1 while standing on the dome. The [played item survey](https://altissimo1.github.io/Supplementary-Series/Legends/Legends-Z-A/poke-balls.html) corroborates the roof and approach from southeast. The photographs do not show the entire climb from street level.

The unique octagonal footprint matches in the labelled Vert Sector 6 map, the close in-game map and native city overview. Independent shape checks: pond immediately north, short crossing farther north and long southeast building. Native map footprint centre visually measured about (1555, 1346), radius about 11 native pixels; this is a landmark anchor, not an approved collectible coordinate. The rendered geometry uses an eight-sided shell and an illustrative roof. In-browser test: Rooftop filter shows Great Ball, opens the correct description, focuses and renders the shell, and leaves the Poké Ball pin count at zero. No exact official pickup coordinate, measured height, new pin, original image change or live publication. The photo gallery is already on GitHub Pages, but it is not in Native v114; future native packaging must verify the gallery and available package size before enabling this card there.

## Opt-in release and guide polish

Trevor requested the preview on Atlas when safe. The existing 2D map remains the default. Players can open the separately labelled 3D preview from the existing map explorer or map directory, switch layers with buttons, and return to 2D without changing progress. Only guides with mixed map/photo references and at least three actions get tabs; existing destinations, photo captions, written routes and Read Aloud are preserved. Full phone and desktop CI follows the original map button, checks nine Centers / 21 Holovators, Rooftop filter, gazebo model vs zero exact pickup pins, and follows the photo gallery. Native supplies three compressed local gallery copies of find 104; originals and the open photo PR are untouched.
