# Lumiose Atlas: editable Workspace v48 source

This is the player-site source snapshot from the published Workspace v48 commit
`6e3ff70d672efee8aa810e0a646412ffcbca9ec4`. It is separate from the original
ChatGPT Site and does not replace the GitHub Pages guide. GitHub baseline:
`724d9dcbf9c73794a2d60814dbd0b81aa7b4b2ac`. Atlas release records:
Manifest 215 / Joint Ledger 223 (content reference PR #235).

## Open and edit

From this directory, run `python3 -m http.server 8765 --bind 127.0.0.1 --directory dist`
and open `http://127.0.0.1:8765/`. Serve `dist` at the preview root so absolute
guide links stay inside the copy. Do not deploy it as a Pages subdirectory.
The existing guide and Pages deployment are not changed by this snapshot.
GitHub's separate parity PR #238 does not need to be merged to inspect this copy.

- Walkthrough, Complete Journey, side missions: `dist/walkthrough.html`,
  `dist/journey.html`, `dist/side-missions.html`, `dist/atlas-mission-guidance.js`.
- Pokédex and capture entries: `dist/index.html`, `dist/app.js`,
  `dist/dex-capture-guides.mjs`, `dist/dex-verified-routes.mjs` and the adjacent data.
- Atlas maps, photo fieldbook and original images: `dist/atlas-explorer.html`,
  `dist/sector-maps.html`, `dist/collectible-fieldbook.html`, its register and assets.
- Read Aloud uses the existing browser voices and bundled local fallback.
- Checkmarks are local to the browser and site address. This source contains no
  actual checkmarks and does not sync or clear anybody's saves. No player sign-in.
- Feedback uses the existing GitHub report form including photo uploads, and
  the existing private owner panel. This preview does not send analytics, ratings
  or background requests to the production report service. It contains no private
  reports, owner session, Workspace hosting configuration, or database dump.
- `scripts/` and `tests/` are the bounded source tools from v48. Do not run
  builders blindly: some are historic rebuild tools. The public diagnostics
  route was deliberately not copied. Do not upload photos again or close PR #226.

Run `python3 verify_snapshot.py` to check the photo register and source boundaries.

The archived v48 tests that compare two native Site commits are provided for
reference; those native commit objects are not in the GitHub snapshot history.
Use `verify_snapshot.py` for the standalone checks. The access-survey link in
the fieldbook uses the already published GitHub `MAPS_ACCESS_ROUTE_SURVEY.json`
at the baseline above. All 323 originals reuse the existing GitHub blob bytes.
