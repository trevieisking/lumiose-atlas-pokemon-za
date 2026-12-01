# AT-348 • Main Access sewer map and field survey

GitHub Pages only. The original Workspace v48 site is unchanged. This is a separate underground schematic; it does not modify city map coordinates, save keys, checklists or the photo-report form.

- Intake: evergreen PR #226, exact photo intake commit `ef5d6c5cabd11bc5b238ff8d3e44426a4c2df68a`.
- Runtime: `workspace-v48/dist/sewers.html`, linked from Maps. Match 28 JPEGs to their original filenames, sizes and SHA-256 hashes in `sewer-photo-register.json`. No original files were altered.
- Seven previously matched positions, plus Ultra Ball from the central ledge sequence; HP Up is matched from the upper eastern dead-end photo and the public reference map. Water Stone and Max Revive use the public item map and are explicitly distinguished from pickup-confirmation photos. See the [Main Access item map](https://www.serebii.net/pokearth/lumiosecity/thesewers-mainaccess.shtml) and [Water Stone location account](https://altissimo1.github.io/Supplementary-Series/Legends/Legends-Z-A/evo-items.html). Map positions are schematic, not city coordinates. Main Access only; not the separate Canal Access.
- Rollback: prior GitHub release `409d7b445827df196571919d1b43b60aa8432a43`. Preserve the photo intake PR and its originals if rolling back.
- Release checks: exact-head Pages validation, mobile and desktop browser checks, all photo hashes and live bytes. Do not treat this file as deployment proof.
