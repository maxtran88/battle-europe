# Neon Strike remaining Classic terrain slots after the Gatz round-three sheets

This is Gatz’s inventory of Classic terrain slots still visible in Neon Strike. Azure visits map 01 through map 20. Crimson visits the same maps in reverse. Solo and co-op share the same map data. Each map cell is counted once across the campaign inventory.

## Coverage

| Scope | Neon | Classic fallback | Total |
| --- | ---: | ---: | ---: |
| Unique PAT IDs at map start | 441 | 9 | 450 |
| Unique PAT IDs including alternative terrain states | 639 | 10 | 649 |
| Initial cell placements | 20,449 | 30 | 20,479 |
| Blank ground-only cells | 0 | 0 | 1 |
| Potential alternative cell states | 11,338 | 2 | 11,340 |

Initial placements come from the 20 original 32×32 cell arrays. Alternative counts follow each cell’s existing damage chain using `bld[localId - 1]` and include the plain-sand destination for cactus crush where available. One cell can contribute several alternative states. These are possible states from the data, not expected destructions or a playthrough count. The two HQ PAT slots (334, 335) count as Neon on every map. Map cells with local ID 0 and no sprite metadata keep the renderer’s ground fill and count as blank ground-only cells. Classic ground fill below sprites is a renderer color, outside this sprite inventory. The same art lookup is active throughout Neon. Supplemental crops use the Classic draw rectangle and anchor for each PAT ID.

Before round three, 578 unique reachable PAT IDs and 19,614 initial placements had Neon art. Round three applies sampled Gatz materials to the exact Classic raster silhouettes and transparency masks. The PNG dimensions and game anchors match the original slots. These tables list the slots still waiting for matching art.

### Initial placements by map

| Map (1-based) | Azure level | Crimson level | Neon | Classic fallback | Blank ground only |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 01 | 1 | 20 | 1024 | 0 | 0 |
| 02 | 2 | 19 | 1024 | 0 | 0 |
| 03 | 3 | 18 | 1024 | 0 | 0 |
| 04 | 4 | 17 | 1024 | 0 | 0 |
| 05 | 5 | 16 | 1023 | 1 | 0 |
| 06 | 6 | 15 | 1015 | 9 | 0 |
| 07 | 7 | 14 | 1023 | 1 | 0 |
| 08 | 8 | 13 | 1023 | 1 | 0 |
| 09 | 9 | 12 | 1024 | 0 | 0 |
| 10 | 10 | 11 | 1022 | 1 | 1 |
| 11 | 11 | 10 | 1023 | 1 | 0 |
| 12 | 12 | 9 | 1020 | 4 | 0 |
| 13 | 13 | 8 | 1024 | 0 | 0 |
| 14 | 14 | 7 | 1024 | 0 | 0 |
| 15 | 15 | 6 | 1024 | 0 | 0 |
| 16 | 16 | 5 | 1024 | 0 | 0 |
| 17 | 17 | 4 | 1021 | 3 | 0 |
| 18 | 18 | 3 | 1019 | 5 | 0 |
| 19 | 19 | 2 | 1020 | 4 | 0 |
| 20 | 20 | 1 | 1024 | 0 | 0 |

## Supplementary sheet groups

The Classic fallbacks are signposts (147, 149, 152–154), the intact and damaged steeple buildings (587, 602, 748), and the long snow-capped stacks (608, 609). The radio mast, billboard, floodlight and tower crops have different outlines from the signposts or steeples. No crop preserves the elongated snow-capped stack profile.

| Group | Unique missing PAT IDs | Initial placements | Potential alternative states |
| --- | ---: | ---: | ---: |
| Ground / terrain | 0 | 0 | 0 |
| Tall props | 8 | 28 | 0 |
| Houses | 2 | 2 | 2 |
| Walls / fences | 0 | 0 | 0 |
| Trees | 0 | 0 | 0 |
| Water / snow / other | 0 | 0 | 0 |

Use the [existing sprite spec](NEON-SPRITE-SPEC.md) for delivery. The groups below are art-production categories inferred from PAT families and Classic metadata. The renderer has no authored art categories. Use each Classic PNG for the exact orientation, silhouette, terrain edges, and any destruction-stage differences.

- **Reference and delivery.** Classic references are in `BattleEurope/remake-prototype/assets/`. The Classic PNG size, draw size, and proposed delivery canvas are identical for every row below. Deliver one sprite per image on solid `#FF00FF`, with a keyed transparent PNG using the proposed filename under `assets/neon/`.
- **Footprint and anchor.** Every row occupies one **108×54 px** nominal ground diamond. Anchors are draw-space `(x,y)` from the canvas top-left, with y down. Place the diamond bottom tip at the listed point; retain the original ground under short overlays, and keep the exact canvas even when the anchor is above its bottom edge.
- **Map slot keys.** Entries in the last column use `map:local tile ID` and cover both initial and reachable alternative states. Map numbers are one-based. The PAT ID is the cross-map binding key, and the local ID identifies the tile entry in that map.

### Ground / terrain

| PAT ID | Classic PNG | Draw / delivery canvas | Anchor | Deliver as | Initial | Alternative | Map:local IDs |
| ---: | --- | ---: | --- | --- | ---: | ---: | --- |

### Tall props

| PAT ID | Classic PNG | Draw / delivery canvas | Anchor | Deliver as | Initial | Alternative | Map:local IDs |
| ---: | --- | ---: | --- | --- | ---: | ---: | --- |
| 147 | `tile-s147.png` | 108×111 | (54, 111) | `muse-tile-s147.png` | 3 | 0 | 06:18 |
| 149 | `tile-s149.png` | 108×111 | (54, 111) | `muse-tile-s149.png` | 7 | 0 | 06:20, 10:39 |
| 152 | `tile-s152.png` | 108×108 | (54, 108) | `muse-tile-s152.png` | 3 | 0 | 12:39 |
| 153 | `tile-s153.png` | 108×114 | (54, 114) | `muse-tile-s153.png` | 1 | 0 | 12:40 |
| 154 | `tile-s154.png` | 108×108 | (54, 111) | `muse-tile-s154.png` | 5 | 0 | 11:7, 17:13, 19:15 |
| 587 | `tile-s587.png` | 108×165 | (54, 165) | `muse-tile-s587.png` | 3 | 0 | 05:57, 07:88, 08:74 |
| 608 | `tile-s608.png` | 108×87 | (54, 87) | `muse-tile-s608.png` | 2 | 0 | 18:66 |
| 609 | `tile-s609.png` | 108×87 | (54, 87) | `muse-tile-s609.png` | 4 | 0 | 18:67, 19:73 |

### Houses

| PAT ID | Classic PNG | Draw / delivery canvas | Anchor | Deliver as | Initial | Alternative | Map:local IDs |
| ---: | --- | ---: | --- | --- | ---: | ---: | --- |
| 602 | `tile-s602.png` | 108×168 | (54, 168) | `muse-tile-s602.png` | 2 | 0 | 17:66, 19:67 |
| 748 | `tile-s748.png` | 108×147 | (54, 147) | `muse-tile-s748.png` | 0 | 2 | 17:85, 19:93 |

### Walls / fences

| PAT ID | Classic PNG | Draw / delivery canvas | Anchor | Deliver as | Initial | Alternative | Map:local IDs |
| ---: | --- | ---: | --- | --- | ---: | ---: | --- |

### Trees

| PAT ID | Classic PNG | Draw / delivery canvas | Anchor | Deliver as | Initial | Alternative | Map:local IDs |
| ---: | --- | ---: | --- | --- | ---: | ---: | --- |

### Water / snow / other

| PAT ID | Classic PNG | Draw / delivery canvas | Anchor | Deliver as | Initial | Alternative | Map:local IDs |
| ---: | --- | ---: | --- | --- | ---: | ---: | --- |

## Other sprite fallbacks

All gameplay tank headings and tiers, enemy classes, projectiles, explosion frames, both HQ colors, and all item sprite slots have Neon bindings. Classic menu backdrops, HUD primitives, terrain fill colors and procedural effects are shared with Neon and are outside this supplementary terrain batch.
