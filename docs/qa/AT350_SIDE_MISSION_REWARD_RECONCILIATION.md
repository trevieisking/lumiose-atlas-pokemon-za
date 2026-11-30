# AT-350 — Side-mission objectives and rewards (Manifest 181 / Joint Ledger 189)

29 November 2026. Draft PR #233, parent `845bea13a1da9a37445eb7f6fa16bab41e9f1db8`. Parent articles 46282898449 passed; Explorer 46282898453 was running when this slice was reviewed.

Compare all 203 existing card IDs against two independent source indexes. The second source supplies mission objectives. 201 titles match both; Side 101 and 168 have wording differences, with matching IDs. Do not rename saved keys. The per-card ledger distinguishes matching structured rosters from no-roster cases with no mandatory battle in the indexed objective. It does not conflate that with per-move or in-game proof.

Add 141 reward-quantity notes confirmed by independent tables, preserving the current reward notes, repeatability caveats and tracker. Across all side cards, 172 have at least one independently corroborated item quantity, including already-detailed cards. Keep the existing Side 8 payout at 1,200 Pokédollars, supported by the directly played walkthrough; a separate index gives 1,000. Do not silently replace this value pending direct receipt.

Add the missing Champion Soignée six-Furfrou roster, all six move sets, the Furfrou-only rule and Café Woof. Add mission-specific tactics for the overlooked fights in Side 127, 134 and 162. Side 173 is an evasion challenge, not a trainer-roster gap. Remove empty move placeholders from the earlier source import so the spoken lists contain only actual move names. 107 side battle cards and 137 parsed rosters are staged. Phase-legal named counter review and source exceptions are still open.

Sources: [Serebii side missions and detailed reward tables](https://www.serebii.net/legendsz-a/sidemissions.shtml), [independent objectives and rewards](https://bulbapedia.bulbagarden.net/wiki/Mission_(Legends:_Z-A)#Side_missions), [Furfrou League party restriction and Champion roster](https://bulbapedia.bulbagarden.net/wiki/Furfrou_League), [Thonky Fennekin walkthrough and payout](https://www.thonky.com/pokemon-legends-z-a/side-mission-008-get-well-fennekin). [Current side evidence index](AT350_SIDE_MISSION_EVIDENCE_INDEX.json).

All 200 local tests and static QA passed. Fresh exact-head CI, Android listening and remaining field validation stay open. No public release, runtime playback change, photo, geometry, storage or account change. The related [Workspace handoff checklist](AT350_WORKSPACE_MISSION_HANDOFF_GATES.md) is not an executable prompt yet.
