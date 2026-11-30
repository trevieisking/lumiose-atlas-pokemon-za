# AT-349 — Read Aloud release and Workspace handoff

## AT-349 — P0 Read Aloud owner-reported failure (Manifest 159 / Joint Ledger 167)

29 November 2026. Owner reports that Read Aloud does not work. Keep GitHub and Workspace release on HOLD; this supersedes any implication that simulated speech is native audio acceptance. Exact draft runtime `d1e8da16207db9d004abc5a6db4a6534dac9365a` passed CI 46203887196, 46203887203 and 46203887212, but real speech was not demonstrated. Source audit confirms the player immediately refuses an empty or non-local-English voice list, does not observe `voiceschanged`, and collapses speech errors into generic text. These are confirmed diagnostic/robustness gaps, not proof of the owner's device-specific root cause. Workspace preview `e8b35abcc95f8616e83081bc8156426e894d13ef` is separate; its exact source was not retrievable from this repository. Last recorded live v42 and v41 rollback are retained; no new publication inferred. First reproduce on the owner's actual browser and capture non-sensitive error/voice availability; then repair the existing shared component only, validate native audio and preserve maps, images, progress, feedback and Supabase. No paid service, remote voice fallback without local-service verification, autoplay or storage changes. A1/A2 and the owner-approved visual index/universal search planning remain independent. [Defect tracking #230](https://github.com/trevieisking/lumiose-atlas-pokemon-za/issues/230) · [Repair and acceptance procedure](AT349_READ_ALOUD_FAILURE_2026-11-29.md).


[Owner tracking issue #230](https://github.com/trevieisking/lumiose-atlas-pokemon-za/issues/230)

Read Aloud is a permanent accessibility requirement for current and future player-facing guide entries. Keep it available alongside A1 photograph intake and A2 Pokédex research.

## Checkpoints and status

| Edition | Implementation | Validation and publication |
| --- | --- | --- |
| GitHub | Dedicated Read Aloud branch extends the reviewed #229 guide candidate at `9f977360ac717006e1e538e3e25e1f8d98ebf3e2`. | Static build, 200 existing checks and the new playback simulation at phone and desktop widths pass locally. Review the draft PR for exact-commit CI. GitHub Pages publication is pending. |
| Original Workspace | Same two assets applied in place to the existing v42 source on `atlas/read-aloud-preview`, commit `e8b35abcc95f8616e83081bc8156426e894d13ef`. | Six preservation checks pass. The preview verified fallback, map rotation and north reset, full-size photo opening, and progress across reload. Native audible speech on supported Android, desktop and Safari remains to be checked where available. **Release on hold.** |

Workspace v42 is the live recovery point at source `e3cc835196a241f05d6013f7be8519529aeffa58`. Version 41 is the previous live rollback. GitHub production baseline at implementation start was `bdfce92bfa7324517d0a1e2f8db7eec84983eefb`. A1 photographs in PR #226 and A2 guide development in PR #229 can proceed independently.

## Guide template contract

The shared `atlas-read-aloud.mjs` and `atlas-read-aloud.css` attach controls to existing guide templates and to new published sections marked `data-atlas-read-aloud`. Mark any private or unrelated fragment `data-read-aloud-skip`. The reader speaks visible public guide text from the chosen entry, including open disclosures and the Pokédex's named Wild Zone locations. Use a second player only for a separately selectable guide entry.

Playback starts with an explicit action and uses an available local English device voice. Normal speed is 1×. Also offer 0.75×, 1.25× and 1.5×. Keep the written guide and fallback available. Pause keeps the most recent reported word, or resumes from the current short chunk if the device provides no word boundaries. A second selection, section replacement or navigation stops the first playback. The player attaches to selected map records and leaves overlap choices available. Long inbound guide links retain their target after the controls load. The budget stays £0. Speech uses no external API, subscription, media, database or storage of player information.

## Workspace prompt for release validation

> Continue the existing Lumiose Atlas Site. Open issue #230 and review the exact GitHub Read Aloud draft and its checks. Use the saved Workspace source branch `atlas/read-aloud-preview` as the scoped change over v42. Reapply only the Read Aloud assets and public guide entry points if newer independently approved guide releases have landed. Retain the current live version as the rollback. Keep guides, photographs, map data and gestures, saved progress, feedback and Supabase in place.
>
> Preview the existing Site. With a local English device voice, listen to a Pokémon capture and evolution guide. Check pause, resume, restart, stop and all four speeds. Switch to another Pokémon while playing and confirm the first voice stops. Repeat on Android, desktop and Safari where available. Check an Alpha route, a mission, a map direction and a collectible. Confirm native audio and fallback separately. Check at phone and desktop widths that zoom, pan, rotation, the compass, full-size photographs and saved checkmarks still work. Record the exact GitHub head, Workspace candidate, tested devices and results. Publish the scoped upgrade to the current Site only after GitHub validation and the applicable preview checks pass. Record the deployed version and live readback separately in the joint ledger. Keep ongoing Pokédex and photograph work active.
