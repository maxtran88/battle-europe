# Neon Strike art needed for Battle Europe

Dimensions below are the current **in-game draw sizes at 1600 × 1200**, before co-op zoom. Transparent padding on source PNGs is fine. Match the Classic slot's centerline and tread baseline. Keep barrel tips fully inside the source canvas and identify the muzzle pixel for each firing orientation. BE headings in sprite order are SE, SW, NW, NE. The projected barrel axes have a 2:1 horizontal-to-vertical ratio.

## Player tanks

Neon source tier 1 corresponds to BE upgrade 0. The source tier 2–4 NW/NE frames have clipped or obscured barrels. The source tier 5 has reversed or clipped barrels, depending on heading. These entries use their own Classic heading and tier. The Classic slot pattern is `tank-playerAllies-tier{BE upgrade}-{heading}.png` for Azure and `tank-playerGerman-tier{BE upgrade}-{heading}.png` for Crimson, with heading suffixes 0 = SE, 1 = SW, 2 = NW, and 3 = NE.

| Faction | BE upgrade / Neon source tier | SE | SW | NW | NE |
|---|---|---|---|---|---|
| Azure Alliance | 1 / 2 | Mapped | Mapped | 84×69 | 84×69 |
| Azure Alliance | 2 / 3 | Mapped | Mapped | 102×72 | 102×72 |
| Azure Alliance | 3 / 4 | Mapped | Mapped | 102×72 | 102×72 |
| Azure Alliance | 4 / 5 | 105×69 | 105×69 | 105×75 | 105×72 |
| Crimson Syndicate | 1 / 2 | Mapped | Mapped | 81×60 | 81×63 |
| Crimson Syndicate | 2 / 3 | Mapped | Mapped | 93×72 | 93×72 |
| Crimson Syndicate | 3 / 4 | Mapped | Mapped | 93×81 | 93×81 |
| Crimson Syndicate | 4 / 5 | 99×81 | 99×90 | 99×72 | 99×72 |

## Opening-map obstacle art

Use the original tile's 108×54 ground footprint and bottom tip as the base. Match the relevant Classic reference's footprint, shoreline direction, or fence branches. The numbers in the slot names refer to exact PNGs in the prototype's Classic assets.

| Classic PNG slot | Opening map | Needed art | Draw size |
|---|---|---|---|
| tile-28.png | Azure | Shore palm, preserve exposed right bank | 108×126 |
| tile-29.png | Azure | Shore palm, preserve exposed front-right bank | 108×123 |
| tile-30.png | Azure | Shore palm, preserve water at front | 108×126 |
| tile-31.png | Azure | Shore palm, preserve water at front-left | 108×114 |
| tile-32.png | Azure | Shore palm, preserve water at left | 108×117 |
| tile-33.png | Azure | Shore palm, preserve water behind | 108×108 |
| tile-36.png | Azure | Low vegetation obstacle | 108×84 |
| tile-37.png | Azure | Low debris pile, same footprint | 108×75 |
| tile-38.png | Azure | Taller debris pile, same footprint | 108×81 |
| tile-42.png, tile-43.png | Azure | Front fence corner with NW and NE arms for tile-42, left-offset short corner for tile-43 | 108×69 each |
| tile-44.png | Azure | Short rear corner with SW and SE arms | 108×57 |
| tile-45.png | Azure | Right-offset short fence corner, match Classic branch lengths | 108×66 |
| tile-s475.png | Crimson | Front fence corner with NW and NE arms on Crimson ground | 108×69 |
| tile-s478.png | Crimson | Right-offset short fence corner, match Classic branch lengths | 108×66 |

## Other retained Classic slots

- `item-score5.png` (84×42) and `item-score10.png` (102×42) retain separate symbols so the reward values stay visually distinct. Need two transparent icons of corresponding proportions. The source supplies one credits icon.
- The unused level-1 enemy classes `tank-enemy2-{0..3}` (102×72 each), `tank-enemy3-{0..3}` (78×60, 78×60, 78×66, 78×63), and `tank-enemy4-{0..3}` (81×63, 81×63, 78×63, 78×63) all use Classic. For later art, supply four headings per class per faction. The level-1 classes `enemy0`, `enemy1`, and `bomber` already have mapped sets.
- Existing ground textures, most shore and water tiles, ground rubble, hills, flat road treatment, and the procedural bomb marker retain their Classic visuals by design. All later campaign levels use Classic battlefield sprites.
