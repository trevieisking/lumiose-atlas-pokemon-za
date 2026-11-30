# Lumiose Atlas Thursday handoff: Preview only

Target: the existing Lumiose Atlas project `appgprj_6afda588d5948191b4143e40a1f9c291`
and its original address
https://lumiose-atlas-za-trev.chatterfriendsstreambandit.chatgpt.site.
Verify its current published version before editing. The known baseline is
native Workspace v48, source `6e3ff70d672efee8aa810e0a646412ffcbca9ec4`.
Record the actual currently published version as the immediate rollback point
(v48 if unchanged; keep v47 as an older rollback). Saved v49 is a separate,
unpublished export experiment and is not the base for this preview.

## Workspace instructions

1. Use the latest **verified exact GitHub Pages commit** containing this handoff
   in `trevieisking/lumiose-atlas-pokemon-za`. Use `workspace-v48/dist/` as the
   canonical guide, not GitHub's classic root or a cache query string. Confirm
   Pages QA, actual deployment and the exact SHA before importing. The
   verified playthrough release already in this edition is PR #241
   (`761bb6018be2878c19fba6f691ecf79c03529b32`).
2. **Keep the original address.** Apply verified GitHub files to the existing
   native site, not an iframe or redirect to GitHub. For the known v48
   baseline, the minimal overlay is `app.js`, `items.html`,
   `side-missions.html`, `side-guide.json`, `atlas-mission-guidance.js`, `zone-items.json`, `field-item-search.mjs`, `collectible-fieldbook.html`,
   `collectible-photo-register.json`, `journey.html`, `walkthrough.html`, `legendaries.html`, `maps.html`, `sector-maps.html`,
   `wild-zone-fieldbook.mjs`, `dex-capture-guides.mjs`, `atlas-article-links.js` and
   `atlas-area-evidence.json`, all under the native `dist/`. Review any newer deltas
   file-by-file before widening this set. Do not copy the GitHub edition
   banner, its feedback relay/owner route, GitHub host paths, CI, old archives
   or diagnostic pages. Preserve the existing native Rate / report panel,
   photo upload and private owner page. Retain all 323 existing originals. For
   the 337-photo release, copy only the 14 missing original JPEGs from the
   three find 66–68 folders named in the register, matching their SHA-256
   digests. The photos are already in GitHub; do not ask Trev to upload them.
3. Retain these six browser storage keys, value types and ID meanings, without
   migration, clearing, server copies or automatic rewrites:
   - `lumiose-atlas-progress`: numeric main mission IDs.
   - `lumiose-atlas-side-progress`: string numbered or EX quest IDs.
   - `lumiose-atlas-items`: existing zone/index ID strings; do not reorder rows.
   - `lumiose-atlas-screws`: numeric screw IDs.
   - `lumiose-atlas-legends`: existing legend name strings.
   - `lumiose-atlas-gh-pages-home-register-v1`: HOME national-ID checkmark record
     (despite its name, native v48 uses it too).
   Do not add player accounts. Existing GitHub saves live at a different
   address and are not automatically imported. Do not claim a preview on a
   different origin can see real live saves. Use synthetic saves instead.
4. Compare before and after in an isolated browser. Open Main 03, Main 39’s Floette battle plan, Main 42’s written Zygarde strategy and optional outbound link, the two
   Wild Zone 1 gifts, Work Up and Swift photos, exact side trackers #17,
   #23, #120 and EX3, the regular and Hyperspace walkthroughs, the maps,
   the Zone 15 Earth Power and Larvitar routes, Side Mission 80’s lift,
   the Zone 16 TM076 Liquidation route and Side Mission 100’s separate Moon Stone pickup,
   the Zone 17 pickup notes and searchable TM062 Flamethrower,
   the Zone 18 ladder route, day/night Pokédex entries and searchable TM065
   Stone Edge route, Zone 19’s item
   directions and searchable TM079 Hurricane with existing checkmarks, the 337-photo
   register, the three new galleries, and the optional Side Mission 4 Roar and two-screw route and the existing photo-report panel. Check public
   navigation with no login, admin protection without reading real reports,
   audible Read Aloud on Android and desktop, and phone/desktop layout.
   Use mocks for report submissions; don't create production test reports.
5. Save a **Preview only**, record its exact version, source SHA, test results
   and immediate rollback in the joint ledger, and return the Preview link.
   Do not publish, change the URL, reset data or touch photo PR #226.
   Wait for Trevor to review and explicitly approve a specific live Preview
   release.

## Evidence already checked

The walkthrough and interactive guidance had all 42 Main ordered routes.
Eight Journey summaries weren't using the full route. This GitHub batch
brings Missions 1, 2 and 5–10 to the same full steps while preserving Journey
order, detours and anchors. The other 34 Main and all 14 Hyperspace ordered
routes already agreed. All 203 standalone Side/EX answer lists also matched
the interactive guide. This is consistency verification, not a claim to
have independently replayed every mission, audited every location or
resolved every unknown pin.

The local test served exact native v48, then the GitHub playthrough overlay,
then native v48 again, under one test browser origin. All six synthetic
progress records remained intact and were rendered checked, including
the two existing gift keys, EX3, screws, Xerneas and a HOME entry. The
Journey-only change does not read or write any save key. This is not a
live native release or a real player's save test.
