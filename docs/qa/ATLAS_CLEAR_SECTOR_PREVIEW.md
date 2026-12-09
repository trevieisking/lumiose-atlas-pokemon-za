# Owner-photo city map pilot

The source reference found online was withdrawn. This pilot is built exclusively from verified owner captures and the existing owner-photo catalogue. It is deliberately outside the live map; don't add to public navigation or publish until separately verified.

## Evidence

- The eight AT-329 follow-up JPEGs and the AT-329 north overview PNG are already in the repo. SHA-256 was checked against the two source manifests. Keep the originals untouched. `owner-map.svg` is a reversible display composition, not a retouched photograph; its masks hide cursor rings and corner UI only, using other overlapping photographs as the replacement.
- The stored affine transforms come from the owner-crops manifest. A separate affine fit sampled a tiny window inside the official AT-329 north transform for the 1,261-pixel northern rim gap; local residual against that transform was 0.133 pixels max, not a world-accuracy claim. Source transforms remain approximate. `sources.json` lists exact source paths/hashes, matrices and per-frame masks in photograph coordinates.
- Source coverage analysis checked 2,659,025 pixel centres inside the design circle: all had an unmasked source, including the known red cursor masks. Checked the rendered whole-city draft visually: no red outline cursor rings, other in-game UI icons and some lighting seams remain. This is not proof that each road edge lines up perfectly, that every marker type is gone, or that the true city boundary is circular.
- The optional draft links all 48 existing sector cards and all 20 existing Wild Zone cards. These are reference links, not a spatial registration of 68 close-ups. Geography corrections must be checked against matching physical landmarks in the original close-ups before publication. Do not invent pins or infer game access based on early captures.

## Remaining acceptance

Manually check paired road and canal edges along horizontal seams, inspect the upper rim strip, compare critical landmark approaches with the labelled owner close-ups, and verify desktop and phone viewing, keyboard navigation, links, plus preservation of the current map and progress. Keep WZ and sector originals unchanged.

## Direct comparison available

On 9 December the owner explicitly confirmed that the first attachment, `1000037543.jpg`, was captured in their own game. It is byte-identical to the previously held copy, so the existing Git blob is reused with its original bytes (SHA-256 `59fd7f1cc03498f72f1cda0a40e7274205fa1d46d56062956aa43eefb9c80701`). Show it as a separate reference, never blend it into the nine-photo draft or infer encounter locations from this screenshot. No release or progress change.
