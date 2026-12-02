# AT-348 — Earlier Alpha team routes and catching tips

The original native site remains in place. Starting baseline: native v76 and GitHub main `c0ce61d6f973a7cfa74b29989f59987d075c2616`.

- Alpha Ralts: chance Lv. 20–22 in the courtyard behind Café Classe (Vert 4); evolve at Lv. 20 and 30. Direct Wild Zone 20 catches and the Gallade split are preserved.
- Alpha Pancham: chance Lv. 19–20 in Wild Zone 3 after Alphas unlock and you finish the Wild Zone 3 survey; evolve at Lv. 32 or higher with another Dark-type in the active party. Do not confuse this early option with the one-time Lv. 70 Pangoro in Main Mission 40 or the separate rotating Lv. 64–65 catch.
- Gengar: two regular Lv. 42 encounters in the Old Building in Main Mission 20. Catch before clearing; Haunter trade and rotating Wild Zone 20 Alpha are separate. Gengarite ₽50,000; Gardevoirite 240 Mega Shards.
- Alpha catch: throw during the brief stars window. The 3× capture modifier replaces status, and is not a guarantee. Blue Canari Plush Lv. 1 costs three Screws; rank affects catching separately from obedience.

Sources: [Ralts](https://rotomlabs.net/dex/legends-z-a/ralts), [Pancham](https://rotomlabs.net/dex/legends-z-a/pancham), [Pangoro](https://www.powerpyx.com/pokemon-legends-z-a-pangoro-location/), [Gengar](https://www.powerpyx.com/pokemon-legends-z-a-gengar-location/), [Mega Stone survey](https://altissimo1.github.io/Supplementary-Series/Legends/Legends-Z-A/mega-stones.html), [capture analysis](https://rotomlabs.net/guide/legends-z-a-capture-mechanics), and [original plush tests](https://gist.github.com/Lusamine/cc98ca39b7193c30a0733e1837791390).

Local generation produced 1,360 indexed entries and identical search indexes for both editions. The existing 2,807 lookups and 12 focused regressions passed. Check exact-head CI, phone/desktop interaction, Read Aloud, saved progress and the unchanged live origin before promoting. Photo intake PR #226 remains open.

## Follow-up review fixes, 2 December 2026

The candidate now surfaces both direct Alpha Pangoro catches as well as the early evolution, answers explicit Main Mission 40 searches with the one-time catch, sends stone acquisition questions to the correct shop sections, and gives both levels for Ralts through Kirlia to Gardevoir. Pancham's chance Alpha route now includes the local survey gate. Verified 2,807 existing and 21 candidate lookup checks; exact-head release checks and native verification are required before either publication. See [Alpha encounter rules](https://www.serebii.net/legendsz-a/alphapokemon.shtml) for the local survey requirement.
