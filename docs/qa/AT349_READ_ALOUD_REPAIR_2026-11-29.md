# AT-349 — Read Aloud repair verification

## Live release and handset confirmation

29 November 2026. The owner confirmed audible playback on the hosted check in physical Android Chrome. Workspace v44 enabled the guide player from `333cd4fb4cc0c287e9740dc521bb03b6753afc50`, version `appgprj_6afda588d5948191b4143e40a1f9c291~appgver_ce070695df8c8191abdd6dcc460f7e7e`, deployment `appgdep_6b0bfa0885a88191b47cf6e1fa366f5d`. Live desktop Chrome completed Test Voice and exercised Read Aloud, pause, resume, restart and stop.

Workspace v45 added the four-step Fennekin mission route from the checked GitHub fieldbook at `fe3947d1cbcd7fdb39186a23adb3c08d33435f7a`. The owner reported the glowing twigs and the Alpha Whirlipede chase. The expanded guide identifies the north ladder and the right turn to the intact twig. Only the Side Mission 8 solution changed in the fieldbook, journey and interactive mission data. The same engine runs in v44 and v45. Preview verified playback and switching. All six preservation tests passed. Live desktop Chrome showed four steps, completed Test Voice and started, paused and stopped the selected guide. [Live mission](https://lumiose-atlas-za-trev.chatterfriendsstreambandit.chatgpt.site/side-missions#quest-8) · [Route corroboration](https://www.thonky.com/pokemon-legends-z-a/side-mission-008-get-well-fennekin)

v45 source `730748b9568bedb70e5803ee3996794a3eb0647f`, saved version `appgprj_6afda588d5948191b4143e40a1f9c291~appgver_c56da3e960c4819184b8a1705eed5b6e`, deployment `appgdep_6b0bfb159ff48191874be5ae1f1a5d8a`. Immediate rollback v44, pre-repair recovery v42. GitHub runtime `fc7dc3b4bc798217d569f9e488c1ccbcd5dd1391` passed exact workflows 46248811782, 46248811764 and 46248811780. Draft #231 is pending a separately scoped GitHub publication. Manifest 163 and Joint Ledger 171. Added service cost £0.

**Voice choice follow-up.** Offer male and female local English voice choices. Keep the current default and confirm both choices on Android Chrome before publishing the follow-up. Added service budget £0.

## Earlier verification

29 November 2026. Manifest 161 and Joint Ledger 169. [Issue #230](https://github.com/trevieisking/lumiose-atlas-pokemon-za/issues/230)

## Reproduced

Workspace v42 at `e3cc835196a241f05d6013f7be8519529aeffa58` is the current live version. Its public homepage has no Read Aloud module. The earlier staged source required an enumerated local English voice and stopped when the list was empty or native speech errored. This reproduced in the available preview browser. The exact failure on the owner's physical handset has not been observed.

## Implemented and checked

- The shared player refreshes names on `voiceschanged`. A user gesture starts device speech immediately when there is a local English voice and unlocks the audio output. Missing voices, interrupted or prematurely ended speech, initialization errors and watchdog timeouts recover to the bundled voice. Test Voice uses the same player.
- The fallback uses compiled Flite 2.2 and the 16 kHz CMU SLT voice in a worker. The 3.2 MiB binary is a same-origin static asset loaded on demand. It processes the selected public guide inside the browser. The asset SHA-256 is `af14b2385b22ccd162612b444473da179bfa02b76ccca5de06237ae6eac6c23f`. [Flite source](https://github.com/festvox/flite/tree/e9e2e37c329dbe98bfeb27a1828ef9a71fa84f88) and [WASI SDK 34](https://github.com/WebAssembly/wasi-sdk/releases/tag/wasi-sdk-34). Build and port changes are in `scripts/build-atlas-voice.sh` and `scripts/atlas-flite.c`. The upstream notices ship with the voice.
- Desktop Chromium with the device voice removed and Android-emulated Chromium with a device interruption both rendered real speech through Web Audio. Tests observed live audio, stopped it, resumed from a nonzero position, restarted at the beginning, switched guide entries, changed speed and played a six-part guide to completion. The browser-produced first test phrase was 1.63 seconds, 16 kHz mono, peak −3.8 dBFS. Voice enumeration and native callback behaviour have separate simulated coverage.
- Local static build and 200 regression checks pass. Original Workspace preview at `7f98b89596a79c71eacdf9bc1998fa8ea809ddfd` passed six preservation tests and browser checks for Test Voice, read/pause/resume/stop, map zoom and rotation, compass reset, photo opening at full size, Pokédex search and saved mission progress. Runtime assets match the GitHub candidate.

## Publication

GitHub draft [#231](https://github.com/trevieisking/lumiose-atlas-pokemon-za/pull/231) and the same-site Workspace preview source are separate. Check the draft actions for the exact head. Physical Android listening is pending under the acceptance requirement. Hold publication and retain v42 as the recovery point. Prior rollback v41 is retained. A1 photo intake and A2 Pokédex research continue. Added service cost £0.

## Hosted handset check

29 November 2026. The downloaded HTML opened as coloured source in the owner's Android ChatGPT app. The device had not run the speech player. The browser check now opens as a normal page served by the original Atlas. It includes the exact engine from the validated repair and excerpts for Chespin and Fennekin. [Phone check](https://lumiose-atlas-za-trev.chatterfriendsstreambandit.chatgpt.site/read-aloud-check/)

Workspace v43 source `c7b0ba0bed3557fa06b55e1f957a05ccf6e25b53` and deployment `appgdep_6b0bf853464c8191999ec34af022c9dd` contain six additions under `dist/read-aloud-check/`. Every v42 guide file is identical. The v43 check completed Test Voice and the full Chespin sample in desktop Chrome. Preview also passed pause, resume, restart, switching and stop. The v42 recovery point and v41 prior rollback remain available.

GitHub draft #231 runtime `fc7dc3b4bc798217d569f9e488c1ccbcd5dd1391` passed all three workflows (46248811782, 46248811764, 46248811780). GitHub and Workspace guide feature publication are pending the physical Android listening result. Manifest 162 and Joint Ledger 170. Added service cost £0.
