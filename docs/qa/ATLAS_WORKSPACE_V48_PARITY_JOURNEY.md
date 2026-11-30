# v48 parity checkpoint: Complete Journey
Source: published native v48, commit `6e3ff70d672efee8aa810e0a646412ffcbca9ec4` and GitHub main after #237, `724d9dcbf9c73794a2d60814dbd0b81aa7b4b2ac`.

- Both standalone walkthroughs have all 42 Main Mission anchors and the same 64 main battle-plan blocks. Both Complete Journey pages have 42 Main and 14 Hyperspace mission cards. The GitHub Journey still had counts from its PDF recovery where v48 provided named side requests with inline instructions.
- Restore exactly the chapter placements evidenced in v48. The 203 canonical numbered/EX quests appear in 24 Journey groups; Quest 200 appears twice intentionally, as it does in v48. The panel reads titles, unlock condition, start, reward, steps and battle text from the GitHub side-mission cards instead of creating a second copy to edit. Old bookmarks, links and native v48 remain unchanged. A failed load leaves the existing guide and fallback links in place.
- Existing progress stays at its current website address. The Journey does not write progress. Existing import PR #236 and unpublished native v49 are separate from this change and from any domain switch.
- The original private admin and the GitHub owner console share the protected report service. The existing GitHub admin and report relays accepted browser preflight; an unauthenticated owner request returned 401. Existing owner and photo API tests passed. No real account signed in, no submissions made, nothing copied into GitHub, no server changes. Signed-in report/photo review remains an owner-side cutover gate.
- Browser preview: Mission 26 opened 12 side cards; Quest 75 showed both Galarian opponents, linked to the exact anchor, and displayed a Read Aloud button. No new pins or photo uploads. The broader visual and functional parity audit remains open.

## Side and EX corrections in the editing desk

The prior desk opened the standalone guide but sent direct edits only to the homepage fragment. It now offers all 203 Side/EX entries, displays their existing answer steps and includes the exact quest key, title and reader link in a copyable proposal. Direct editors are linked to both source files and shown the card ID to find. EX1–EX3 retain public deep links while their actual source cards are numbered 201–203. No editing-desk action publishes, signs in, or saves player state.

For a checked wording correction, update `side-missions.html` (the standalone guide and Journey input) and `src/sections/sidequests.html` (the homepage input), then run `python3 scripts/build.py`. Never change quest IDs merely to change wording. Existing player checkmarks remain at the same origin and the existing private feedback panel is untouched.

Comparison note: the answer lists for source cards 194, 196 and 203 already differ between the homepage fragment and standalone guide. No copy was chosen or overwritten in this editing-desk change; fact-check those three existing differences separately before reconciling them.

Local Chromium verification at 393px and 1366px: all 203 choices loaded, Mission 75 showed both Galarian opponents and copied an exact-ID draft, and the EX3 choice resolved its reader and source IDs. A temporary test sentence added to both inputs appeared on the rebuilt homepage, standalone page and Journey chapter. That sentence was never committed; no guide wording or player data changed.

## Classic homepage answer reconciliation

Synced only the existing answer lists for #194 Volcanion Unleashed, #196 The
Djinn Unbound and #203 (EX3) Raging Lightning from the older standalone guide
into the classic homepage fragment and rebuilt `index.html`. The published
v48 side guide already agrees with those fuller steps; it did not change.
Existing quest IDs, EX3 alias, unlock and reward fields, artwork and progress
controls remain intact. A regression check compares all 203 answer lists across
the editable fragment, generated home and standalone guide. The Journey reads
these steps from the standalone guide.

The fuller Atlas answers were checked against [the played Volcanion route](https://www.gamerguides.com/pokemon-legends-z-a/guide/mega-dimensions-dlc/legendary-and-mythical-pokemon/how-to-catch-volcanion),
[the played Hoopa route](https://www.gamerguides.com/pokemon-legends-z-a/guide/mega-dimensions-dlc/legendary-and-mythical-pokemon/how-to-obtain-hoopa),
[the first Plasma-Glazed Donut recipe](https://www.serebii.net/legendsz-a/sidemissions/raginglightning.shtml)
and [the alternate recipe](https://www.nintendolife.com/guides/pokemon-legends-z-a-how-to-get-zeraora-in-mega-dimension-dlc).
