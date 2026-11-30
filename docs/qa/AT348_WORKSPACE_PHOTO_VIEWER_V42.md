# AT-348 — Workspace photo viewer repair

28 November 2026 · Manifest 154 · Joint Ledger 162

| Record | Evidence |
| --- | --- |
| Original Workspace | [Vert Sector 8 gallery](https://lumiose-atlas-za-trev.chatterfriendsstreambandit.chatgpt.site/sector-maps#vert-8) |
| Published version | v42, `appgprj_6afda588d5948191b4143e40a1f9c291~appgver_ac3154358cf48191953fc0ffbec73d30` |
| Workspace source | `e3cc835196a241f05d6013f7be8519529aeffa58` |
| Deployment | `appgdep_6b0b4965bfc08191899716a93086c573`, succeeded 2026-11-28T21:36:52.311175+00:00 |
| Rollback | v41, `appgprj_6afda588d5948191b4143e40a1f9c291~appgver_3ae55592ba6c8191b4f02e119f7d9e30`, source `586d20bde90c36220ab38beb75031dee1e6b99ff` |
| Additional cost | £0 |

Existing linked photographs opened standalone asset routes. The original Vert Sector 8 photograph loaded at 4000 × 2218 in a separate desktop tab. The owner reported a white screen on image taps. The repair opens the selected asset in an accessible in-page dialog, with fit and actual-size modes, scrolling for the original dimensions, a visible Close action and keyboard dismissal. Standard modified clicks still use the original link. The original photographs, all linked destinations, map engine, marker data, capture batch and storage remain intact.

The six-file Workspace patch adds a presentation module and stylesheet to the guide homepage, Maps, Sector Maps and Atlas Explorer. The six Workspace regression tests passed. All 1,217 site files in the package matched the tested checkout. Desktop tests checked the exact wider original and detail crop, full-size rendering and Escape focus restoration. The 390 px Chromium preview checked the image, fit, full-size scrolling and Close without horizontal page overflow. Wild Zone and two Explorer photograph selections, along with map controls, passed in preview.

On the live site, Vert Sector 8 loaded the original 4000 × 2218 photograph while staying on the gallery page, Actual size displayed at natural width, and Close returned to the gallery. Wild Zone 3 and Favorite Holovator also opened the exact selected photographs. The independent GitHub Pages implementation and photo intake PR #226 remain separate.
