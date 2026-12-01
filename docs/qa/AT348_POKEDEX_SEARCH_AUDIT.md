# AT-348: Pokédex search coverage

The live v60 baseline returned all 364 official entries first by exact name (232 Lumiose, 132 Hyperspace). Natural questions sometimes failed or misranked another page. This change adds targeted answers for catch routes, available weather/time notes, evolution, base stats, weaknesses/resistances and recorded Alpha routes. It adds scoped National and regional Dex number queries and tolerates omitted accents or common punctuation in species names.

Facts are derived from the existing Atlas Pokédex, field notes and type chart. The answer points at the full card. It does not claim to index every sentence, every form or an unstated weather condition. Goomy sewers uses the documented Main Access route; Alpha Dratini keeps the standalone rooftop guide. No new game data, markers, photos, player storage or Read Aloud changes.

Local audit: 2,200 assertions, including six lookup types per species, representative field questions, and the existing TM, boss and map controls. All 1,343 old result IDs and destinations still resolve. Phone and desktop CI tests the real overlay and clicking through to Abra's expanded card. Native rollback v60.
