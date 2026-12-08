# Lumiose City 3D workbench

**Draft only.** The current Atlas maps remain usable and unchanged. Do not merge this branch into a production deployment just to share the preview. This prototype is not yet a navigable city or a source of pickup directions.

## What runs

The map stays as a ground reference. Walls and roof faces are instead built from vertices with independent heights on the shared 1920×1920 map grid. The two test meshes can be inspected from different angles or top-down. They are only a raised sample from the registered endgame Prism Tower base outline (not the standing tower) and the already photographed Vert Sector 6 gazebo. All heights are illustrative. The full city, interior routes, road labels and markers are not implemented in this workbench.

See [registered control points and gazebo images](../../docs/qa/ATLAS_LUMIOSE_3D_PREVIEW.md) and the [official city overview](https://legends.pokemon.com/en-us/story-world/lumiose-city). The overview does not verify pickup positions or building heights.

Run `node prototypes/lumiose-city/scene.test.mjs` and `node prototypes/lumiose-city/workbench.test.mjs` from the repository root. The latter executes the HTML entry script with simulated browser controls and checks rendered geometry at mobile and desktop sizes; it does not replace a real-device review. Serve the repo root in development and open `/prototypes/lumiose-city/`; the renderer uses the existing map asset and requires no new services. `?site=vert-gazebo` opens the gazebo directly; `?site=prism-plaza` opens the endgame plaza reference. Landmark changes reset the camera and render only that landmark’s mesh, even when zoomed out. Reset view restores the current landmark’s default camera. Browser Back and Forward restore the landmark selection. Browser preview checked the two landmark controls, zoom, rotation and top-down tilt; 393 and 1056 pixel render maths tested separately, not on physical phones.

## Work in progress

1. Build the first usable block around Centrico Plaza. Register a small set of adjacent, visible building footprints and verify street names and approaches against the original wide and close in-game references. Label schematic heights as such.
2. Expand by sectors. Keep a coverage list for the 48 sector references, named streets, nine Pokémon Centers, and Holovators, distinguishing map icons, entrance approaches and unverified service positions. Show roads as routes only when the map evidence supports their alignment. Use sector loading and consider a GPU depth buffer if the capped software depth pass cannot handle larger areas on phones.
3. Add floors as separate surfaces when evidence supports them: street, rooftop, indoor, sewer, bridge or scaffold. Do not infer which building or floor a pickup uses from screen position. Verified pins get small filterable Poké Ball markers, correct floor and automatic focus; uncertain pickups can link to the reference without a pin. Reuse image PR #226 and don't ask for a duplicate photo set.
4. Before public integration: compare the first district against the source views from more than one bearing; test tap, drag, zoom and rotate on phone and desktop; check that old targets clear, and preserve the existing 2D map, Read Aloud, URL and saved progress. No paid map service and no invented positions.

## Centrico release gate

- Keep main-story Centrico Plaza and endgame Wild Zone 20 as explicitly different map references. The four registered base corners came from endgame photos; they are not evidence for the intact tower. Do not auto-select a story phase from saved checkmarks.
- Keep Saison Canal below the plaza and separate from the street and the canalside path. The reference confirms layering, not public access under the plaza. Do not show a crossing there without route evidence.
- Start alignment with the north Centrico Center symbol (not its door), the east Jaune Street label and west Saison Canal label. They are control/label anchors, not a connected path. The first route passes only after one photographed street approach and the gap between real neighbouring buildings can be followed when zoomed in on a phone. Then add verified lifts and scaffolds before pickups.
- The renderer now resolves overlapping faces with interpolated depth per pixel instead of ordering whole faces by their average. The synthetic overlap regression checks the nearer roof at pixel (980,997) in either draw order. The isolated production map is unchanged. The draft still needs a phone frame-rate check before expanding the scene.
