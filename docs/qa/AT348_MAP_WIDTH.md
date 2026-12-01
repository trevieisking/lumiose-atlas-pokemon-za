# AT-348: Lumiose Sewers map display size

The 118px phone thumbnail in the Maps section is now an inline figure that uses the city map's responsive width (up to 470 CSS pixels). The dedicated Sewers page gives its map the same width above the pickup guide; the original portrait aspect ratio prevents crop or distortion. The image opens the full SVG, and larger vector labels and pin numbers help readability.

All traced walls, water routes and pickup centres remain unchanged. The schematic's caveat and all eleven pickup links remain. Tests compare city and sewer image widths in both phone and desktop layouts, confirm the full-size link, and exercise the search result, original photos, saved progress and Read Aloud. Previous live source v58 is the rollback.
