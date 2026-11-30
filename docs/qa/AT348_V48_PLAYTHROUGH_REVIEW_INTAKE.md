# AT-348 — GitHub v48 playthrough review intake

Status: verified items implemented in this GitHub-only candidate. Sections below retain the original review observations before the fix. Reviewed
30 November 2026 against GitHub Pages v48 at `c175e6ed0bfcc9f5cecff63d9cf016b20a93ceb2` (PR #240).
The previously shared `release=f38efca` parameter was a cache hint, not proof
of the deployed revision. Live items, side-mission and fieldbook responses
matched the release files byte-for-byte. The original ChatGPT site and
progress were not tested or changed.

## 1. Existing photos beside collectible rows (priority 1)

- `workspace-v48/dist/items.html#zone-1` and `zone-items.json` show TM103 by
  number. The matching fieldbook anchor is
  `wild-zone-1-work-up-rooftop-terrace`, with five original photographs and
  a confirmed Work Up collection screen. The rooftop terrace is documented;
  the entry ladder or other rooftop approach is not.
- `items.html#zone-2` and `zone-items.json` list TM027 next to a tree by the
  lake. `wild-zone-2-swift-central-island` gives the wooden crossings,
  central island and ground-level search area. The location and pickup beam
  have four photographs. The move identity in this photo sequence is
  contributor-reported; there is no final pickup screenshot.

Add both move names to visible and searchable text without editing any
collection keys. Link the two corresponding fieldbook entries directly.
Start with these two; expand only to explicit matches. Accept after phone
and desktop tests search by number and move name, open the correct photo
in one tap, preserve both evidence labels and retain saved checkmarks.
No new uploads or pins.

## 2. Preserve the selected side request (priority 2)

All 203 Track this request links use the generic `index.html#sidequests`.
Verified #17, #23, #120 and EX3. Plan exact IDs for base, DLC and EX requests;
route selection waits for the tracker data and never changes completion.
Keep the generic bookmark working. Use a verified map approach only where
one exists. On #17 and #23, review whether the first action and the
optional-catch/route-clear distinction can be surfaced without removing
the existing exact solution. Accept when all four sample IDs arrive at
their matching rows and untouched saved progress survives navigation.

## 3. Keep both gift rows and the unlocated Revives

`zone-items.json` contains two separate Wild Zone 1 rows with the same
display text and quantity (10). It also contains two Revives with blank
clues and one labelled under rocks. A [detailed played walkthrough](https://www.thonky.com/pokemon-legends-z-a/main-mission-03-a-new-life-in-lumiose-city)
describes two handouts, around the initial Fletchling tutorial and after the
Bunnelby/crouch lesson. [Another played route](https://www.pokemon-france.com/en/guides/pokemon-legends-z-a/arrival-lumiose/)
places the second after Fletchling, while [an independent collection record](https://altissimo1.github.io/Supplementary-Series/Legends/Legends-Z-A/poke-balls.html)
lists 5 at the first and 10 at the later handout. Sources support treating
the rows as potentially separate, not deleting a duplicate. Record both
in-game receipt prompts before choosing exact labels or changing quantities.
Keep both checklist keys. Label unknown Revive locations as unverified
until photos or a reproducible route distinguish them.

## 4. Put uncertainty where players meet it

The guide already explains the R/roof marker and uncertain approaches in
Maps, and Coverage lists missing exact placements and nine original
Hyperspace close-up images. The Alpha fieldbook already distinguishes
fixed, rotating and one-time encounters. Keep these explanations; surface
ground/roof, the verified starting point, source type and what remains
unknown beside affected entries. Where the start is uncertain, retain the
in-game marker or map fallback. No permanent random Hyperspace pins.

Photo intake PR #226 stays open. Nothing in this plan changes photos, IDs,
pins, checklist counts, production URLs, or the ChatGPT Site.

## Verified implementation and evidence decision

- The original playthrough accounts at [Thonky](https://www.thonky.com/pokemon-legends-z-a/main-mission-03-a-new-life-in-lumiose-city) and [Bulbapedia](https://bulbapedia.bulbagarden.net/wiki/Walkthrough:Pok%C3%A9mon_Legends:_Z-A/Part_3#Walk_on_the_Wild_side) independently describe two ten-ball gifts in Main Mission 3: before the Fletchling catching lesson and after the Bunnelby catching lesson. [GameWith’s Japanese guide](https://gamewith.jp/pokemon-za/523074) also reports the first ten. The Pokémon France item table corroborates the later Bunnelby handout even though its prose gives a different moment. The earlier lone five-ball reference remains recorded above for transparency; the supported normal route is shown, without making claims about retries, game variants or reserve balls. Quantities and their separate existing checkoff keys are unchanged.
- TM103 Work Up and TM027 Swift are searchable by name or number in the photo-linked item checklist and interactive tracker. The route limitations are shown on the rows: no verified rooftop entry for Work Up; identifiable location but no final pickup photo for contributor-identified Swift. Blank Wild Zone 1 Revive routes are explicitly unverified. No photo upload or pin change.
- All 203 Track this request links have exact IDs. The tracker waits for data and focuses the requested row with field notes open. #17 and #23 have a brief first action and an area-map link, without inventing a pin. Navigation does not clear or set any checkmarks.
- Local Chromium tested both item search surfaces and photo links at 393px and 1440px, plus base #17/#23, DLC #120 and EX3 with existing fixture saves preserved. The browser release workflow repeats the checks on the built Pages output.
