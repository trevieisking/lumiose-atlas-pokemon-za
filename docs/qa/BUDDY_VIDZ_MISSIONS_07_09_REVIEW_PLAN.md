# Buddy Vidz: Missions 07–09 review and release plan

11 December 2026. Evidence and planned changes only. This is a companion to the [Atlas master plan](../../MAPS_SECTOR_UPGRADE_MASTER_PLAN.md). The three owner-submitted clips were matched by their private review footage; review is partial. The candidate public links below are not live walkthrough links and have not passed signed-out playback checks. Only the public links may be used in the product, with Buddy Vidz credit. No private video address or timing is needed in public Atlas.

| Mission | Candidate public link | Review and placement |
| --- | --- | --- |
| 07: Reaching Rank W | [Rank W](https://youtu.be/JU5vr0nfk1c) | Distinguish Xavi’s promotion from the earlier Naveen training clip. Xavi’s 4,000-point objective matches Atlas. Check opponent order as recorded in this run; leave the unidentified Rouge Street pickup unpinned. |
| 08: Reaching Rank V | [Rank V](https://youtu.be/8uGlAxwXzgY) | Mission title matches. Confirm Battle Court in Vert Sector 5 and Restaurant Le Nah in Vert Sector 6 and add these to the existing directions if verified. Check Rintaro’s screen and payout; do not replace the existing Lv. 24 or ₽1,440 from a conflicting reference alone. |
| 09: Chase That Mysterious Pokémon! | [Zygarde chase](https://youtu.be/ocUylhsjIA4) | Footage shows the Vert Sector 6 approach, the steps to the market below the green-lit bridge, the story transition onto the roof, and Absol starting its Rogue transformation there. The independent played mission references also treat the roof arrival as a story event. No new pin or standalone route needed. |

## Verified wording candidate: Mission 09

“Follow Zygarde down the steps into the market plaza beneath the green-lit bridge in Vert Sector 6. Keep following it at street level. A story scene takes you onto the roof for the Absol battle, so you don’t need to look for a ladder or lift.”

Apply to existing route wording, not an extra duplicate step. Check the canonical [walkthrough source](../../src/sections/walkthrough.html), [Journey edition](../../workspace-v48/dist/journey.html) and any generated or fallback copies using the existing build route. Do not change battles, private reports, settings, progress, maps or Photo PR #226. This text fix does not depend on making a video public.

## Release gate

1. Finish the open footage ranges and log the actual evidence separately from uncertain observations.
2. For the video links, check each exact public clip signed out, match to the mission and keep written directions independently usable. Do not carry across private links, private timestamps, embeds or credentials.
3. Review the exact GitHub candidate and verify both guide views, desktop and phone display, Read Aloud, and retained progress. Verify the current original Site source and rollback. Publish only a verified slice; otherwise leave it in draft and state what remains open. Do not alter the live URL.

## Evening evidence update

- **Mission 07:** The promotion footage shows Xavi sending Roselia out before the later Kadabra and Furfrou appearances. Kadabra visibly uses Shadow Ball. This supports Roselia before Kadabra **in this run** and the existing move warning; the whole send-out sequence was not visually captured in this pass. Keep the existing prep for either opponent and do not treat those sampled frames as proof of a universally fixed order.
- **Mission 08:** The game shows Rintaro’s Simisear at **Lv. 24** and the victory award at **+₽1,440**, followed by Rank V. Keep the existing payout. This verifies Simisear’s level, not levels for unobserved roster members. The two sector waypoints still need direct map/scene comparison before editing; no new pin.
- **Mission 09:** The fight shows **Rogue Mega Absol Lv. 25** and Mega Lucario with Aura Sphere, Rock Smash, Bullet Punch and Protect available. These corroborate Atlas’s current boss plan. The route cues and explicit story transition remain the candidate change.

No uninterrupted full viewing, signed-out playback of the public editions, validated build, promotion or live site change is claimed.

## Mission 09 text-only candidate staged

[Draft PR #365](https://github.com/trevieisking/lumiose-atlas-pokemon-za/pull/365), exact head `a9d27f09e1a10004d259d9524058cff1029b52e2`, keeps this correction separate from the video links and the unfinished footage review. The longer route now calls out the market steps beneath the green-lit bridge in Vert Sector 6 and the story's automatic roof transfer. Short mission/search copy agrees, and boss checks tell the Trainer to run over the Mega Power orbs that Lucario drops. Root Journey retains `#journey-mission-9`; Pages retains `#mission-9`. The Pages rendered Absol card's data was also corrected.

Validated: exact readback of all 12 changed files, only Mission 09 changed in the search JSON, known deep-link counts and external URLs stayed identical, and the generated root homepage contains the exact edited section. First exact-head CI check: three runs in progress. Desktop/phone, Read Aloud, progress and verified rollback remain open. No merges, hosted edits or publication; video review remains separate.
