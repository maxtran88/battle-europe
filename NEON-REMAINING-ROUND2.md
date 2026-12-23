# Neon Strike remaining Classic terrain slots after the Gatz round-two sheets

This is Gatz’s inventory of Classic terrain slots still visible in Neon Strike. Azure visits map 01 through map 20. Crimson visits the same maps in reverse. Solo and co-op share the same map data. Each map cell is counted once across the campaign inventory.

## Coverage

| Scope | Neon | Classic fallback | Total |
| --- | ---: | ---: | ---: |
| Unique PAT IDs at map start | 383 | 67 | 450 |
| Unique PAT IDs including alternative terrain states | 578 | 71 | 649 |
| Initial cell placements | 19,614 | 865 | 20,479 |
| Blank ground-only cells | 0 | 0 | 1 |
| Potential alternative cell states | 11,271 | 69 | 11,340 |

Initial placements come from the 20 original 32×32 cell arrays. Alternative counts follow each cell’s existing damage chain using `bld[localId - 1]` and include the plain-sand destination for cactus crush where available. One cell can contribute several alternative states. These are possible states from the data, not expected destructions or a playthrough count. The two HQ PAT slots (334, 335) count as Neon on every map. Map cells with local ID 0 and no sprite metadata keep the renderer’s ground fill and count as blank ground-only cells. Classic ground fill below sprites is a renderer color, outside this sprite inventory. The same art lookup is active throughout Neon. Supplemental crops use the Classic draw rectangle and anchor for each PAT ID.

Before round two, 476 unique reachable PAT IDs and 15,313 initial placements had Neon art. Round two uses the supplied materials through the original terrain silhouettes and crops or mirrors matching props. These tables list the slots still waiting for matching art.

### Initial placements by map

| Map (1-based) | Azure level | Crimson level | Neon | Classic fallback | Blank ground only |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 01 | 1 | 20 | 1022 | 2 | 0 |
| 02 | 2 | 19 | 1013 | 11 | 0 |
| 03 | 3 | 18 | 1024 | 0 | 0 |
| 04 | 4 | 17 | 942 | 82 | 0 |
| 05 | 5 | 16 | 978 | 46 | 0 |
| 06 | 6 | 15 | 989 | 35 | 0 |
| 07 | 7 | 14 | 991 | 33 | 0 |
| 08 | 8 | 13 | 1023 | 1 | 0 |
| 09 | 9 | 12 | 1006 | 18 | 0 |
| 10 | 10 | 11 | 969 | 54 | 1 |
| 11 | 11 | 10 | 976 | 48 | 0 |
| 12 | 12 | 9 | 1000 | 24 | 0 |
| 13 | 13 | 8 | 1003 | 21 | 0 |
| 14 | 14 | 7 | 1019 | 5 | 0 |
| 15 | 15 | 6 | 1021 | 3 | 0 |
| 16 | 16 | 5 | 950 | 74 | 0 |
| 17 | 17 | 4 | 882 | 142 | 0 |
| 18 | 18 | 3 | 971 | 53 | 0 |
| 19 | 19 | 2 | 889 | 135 | 0 |
| 20 | 20 | 1 | 946 | 78 | 0 |

## Supplementary sheet groups

Ground fallbacks include directional excavations and isolated tufts. Water fallbacks need the original raised banks, ledges and ramps. House and prop fallbacks include snow-covered roof and damaged-house profiles, steeples, utility markers and elongated snow-covered stacks. The bridge, dock, crane and turbine crops have different silhouettes from these slots.

| Group | Unique missing PAT IDs | Initial placements | Potential alternative states |
| --- | ---: | ---: | ---: |
| Ground / terrain | 22 | 223 | 0 |
| Tall props | 8 | 28 | 0 |
| Houses | 14 | 226 | 69 |
| Walls / fences | 0 | 0 | 0 |
| Trees | 0 | 0 | 0 |
| Water / snow / other | 27 | 388 | 0 |

Use the [existing sprite spec](NEON-SPRITE-SPEC.md) for delivery. The groups below are art-production categories inferred from PAT families and Classic metadata. The renderer has no authored art categories. Use each Classic PNG for the exact orientation, silhouette, terrain edges, and any destruction-stage differences.

- **Reference and delivery.** Classic references are in `BattleEurope/remake-prototype/assets/`. The Classic PNG size, draw size, and proposed delivery canvas are identical for every row below. Deliver one sprite per image on solid `#FF00FF`, with a keyed transparent PNG using the proposed filename under `assets/neon/`.
- **Footprint and anchor.** Every row occupies one **108×54 px** nominal ground diamond. Anchors are draw-space `(x,y)` from the canvas top-left, with y down. Place the diamond bottom tip at the listed point; retain the original ground under short overlays, and keep the exact canvas even when the anchor is above its bottom edge.
- **Map slot keys.** Entries in the last column use `map:local tile ID` and cover both initial and reachable alternative states. Map numbers are one-based. The PAT ID is the cross-map binding key, and the local ID identifies the tile entry in that map.

### Ground / terrain

| PAT ID | Classic PNG | Draw / delivery canvas | Anchor | Deliver as | Initial | Alternative | Map:local IDs |
| ---: | --- | ---: | --- | --- | ---: | ---: | --- |
| 28 | `tile-s28.png` | 108×72 | (54, 72) | `muse-tile-s28.png` | 24 | 0 | 07:5, 09:7, 13:21, 14:14, 15:19, 16:23 |
| 83 | `tile-2.png` | 108×72 | (54, 72) | `muse-tile-2.png` | 13 | 0 | 01:2, 02:2 |
| 199 | `tile-s199.png` | 108×57 | (54, 57) | `muse-tile-s199.png` | 13 | 0 | 12:43, 13:44, 16:50 |
| 200 | `tile-s200.png` | 108×57 | (54, 57) | `muse-tile-s200.png` | 2 | 0 | 16:51 |
| 201 | `tile-s201.png` | 108×57 | (54, 57) | `muse-tile-s201.png` | 2 | 0 | 16:52 |
| 202 | `tile-s202.png` | 108×57 | (54, 57) | `muse-tile-s202.png` | 13 | 0 | 12:44, 13:45, 16:53 |
| 203 | `tile-s203.png` | 108×57 | (54, 57) | `muse-tile-s203.png` | 46 | 0 | 09:31, 12:45, 13:46, 16:54 |
| 204 | `tile-s204.png` | 108×57 | (54, 57) | `muse-tile-s204.png` | 4 | 0 | 16:55 |
| 205 | `tile-s205.png` | 108×57 | (54, 57) | `muse-tile-s205.png` | 3 | 0 | 16:56 |
| 206 | `tile-s206.png` | 108×57 | (54, 57) | `muse-tile-s206.png` | 1 | 0 | 16:57 |
| 207 | `tile-s207.png` | 108×57 | (54, 57) | `muse-tile-s207.png` | 3 | 0 | 16:58 |
| 208 | `tile-s208.png` | 108×57 | (54, 57) | `muse-tile-s208.png` | 14 | 0 | 16:59 |
| 209 | `tile-s209.png` | 108×57 | (54, 57) | `muse-tile-s209.png` | 12 | 0 | 05:22, 07:37, 09:32, 10:50 |
| 210 | `tile-s210.png` | 108×57 | (54, 57) | `muse-tile-s210.png` | 49 | 0 | 05:23, 07:38, 09:33, 10:51, 13:47 |
| 211 | `tile-s211.png` | 108×57 | (54, 57) | `muse-tile-s211.png` | 2 | 0 | 09:34 |
| 212 | `tile-s212.png` | 108×57 | (54, 57) | `muse-tile-s212.png` | 2 | 0 | 10:52 |
| 213 | `tile-s213.png` | 108×57 | (54, 57) | `muse-tile-s213.png` | 1 | 0 | 10:53 |
| 214 | `tile-s214.png` | 108×57 | (54, 57) | `muse-tile-s214.png` | 2 | 0 | 10:54 |
| 215 | `tile-s215.png` | 108×57 | (54, 57) | `muse-tile-s215.png` | 1 | 0 | 10:55 |
| 216 | `tile-s216.png` | 108×57 | (54, 57) | `muse-tile-s216.png` | 2 | 0 | 09:35 |
| 217 | `tile-s217.png` | 108×57 | (54, 57) | `muse-tile-s217.png` | 12 | 0 | 07:39, 09:36, 10:56, 13:48 |
| 218 | `tile-s218.png` | 108×57 | (54, 57) | `muse-tile-s218.png` | 2 | 0 | 09:37 |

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
| 596 | `tile-s596.png` | 108×90 | (54, 90) | `muse-tile-s596.png` | 22 | 0 | 17:62, 19:63 |
| 597 | `tile-s597.png` | 108×90 | (54, 90) | `muse-tile-s597.png` | 17 | 0 | 17:63, 19:64 |
| 598 | `tile-s598.png` | 108×99 | (54, 99) | `muse-tile-s598.png` | 47 | 0 | 17:64, 19:65 |
| 599 | `tile-s599.png` | 108×99 | (54, 99) | `muse-tile-s599.png` | 5 | 0 | 17:65, 18:61 |
| 600 | `tile-s600.png` | 108×99 | (54, 99) | `muse-tile-s600.png` | 45 | 0 | 11:34, 18:62, 19:66 |
| 601 | `tile-s601.png` | 108×99 | (54, 99) | `muse-tile-s601.png` | 21 | 0 | 11:35, 18:63 |
| 602 | `tile-s602.png` | 108×168 | (54, 168) | `muse-tile-s602.png` | 2 | 0 | 17:66, 19:67 |
| 603 | `tile-s603.png` | 108×93 | (54, 93) | `muse-tile-s603.png` | 2 | 0 | 17:67, 19:68 |
| 604 | `tile-s604.png` | 108×99 | (54, 99) | `muse-tile-s604.png` | 47 | 0 | 11:36, 17:68, 19:69 |
| 605 | `tile-s605.png` | 108×99 | (54, 99) | `muse-tile-s605.png` | 18 | 0 | 11:37, 17:69, 19:70 |
| 748 | `tile-s748.png` | 108×147 | (54, 147) | `muse-tile-s748.png` | 0 | 2 | 17:85, 19:93 |
| 749 | `tile-s749.png` | 108×75 | (54, 75) | `muse-tile-s749.png` | 0 | 2 | 17:86, 19:94 |
| 750 | `tile-s750.png` | 108×99 | (54, 99) | `muse-tile-s750.png` | 0 | 47 | 11:58, 17:87, 19:95 |
| 751 | `tile-s751.png` | 108×99 | (54, 99) | `muse-tile-s751.png` | 0 | 18 | 11:59, 17:88, 19:96 |

### Walls / fences

| PAT ID | Classic PNG | Draw / delivery canvas | Anchor | Deliver as | Initial | Alternative | Map:local IDs |
| ---: | --- | ---: | --- | --- | ---: | ---: | --- |

### Trees

| PAT ID | Classic PNG | Draw / delivery canvas | Anchor | Deliver as | Initial | Alternative | Map:local IDs |
| ---: | --- | ---: | --- | --- | ---: | ---: | --- |

### Water / snow / other

| PAT ID | Classic PNG | Draw / delivery canvas | Anchor | Deliver as | Initial | Alternative | Map:local IDs |
| ---: | --- | ---: | --- | --- | ---: | ---: | --- |
| 171 | `tile-s171.png` | 108×57 | (54, 57) | `muse-tile-s171.png` | 16 | 0 | 05:15, 06:22, 10:42, 20:15 |
| 172 | `tile-s172.png` | 108×66 | (54, 66) | `muse-tile-s172.png` | 16 | 0 | 05:16, 06:23, 10:43, 20:16 |
| 173 | `tile-s173.png` | 108×63 | (54, 63) | `muse-tile-s173.png` | 7 | 0 | 04:3 |
| 174 | `tile-s174.png` | 108×69 | (54, 69) | `muse-tile-s174.png` | 7 | 0 | 04:4 |
| 177 | `tile-s177.png` | 108×72 | (54, 72) | `muse-tile-s177.png` | 8 | 0 | 04:5, 10:44 |
| 178 | `tile-s178.png` | 108×66 | (54, 66) | `muse-tile-s178.png` | 43 | 0 | 05:17, 10:45, 20:17 |
| 179 | `tile-s179.png` | 108×66 | (54, 66) | `muse-tile-s179.png` | 69 | 0 | 04:6, 05:18, 06:24, 10:46, 20:18 |
| 180 | `tile-s180.png` | 108×60 | (54, 60) | `muse-tile-s180.png` | 7 | 0 | 04:7, 20:19 |
| 184 | `tile-s184.png` | 108×57 | (54, 57) | `muse-tile-s184.png` | 3 | 0 | 04:10 |
| 185 | `tile-s185.png` | 108×57 | (54, 57) | `muse-tile-s185.png` | 6 | 0 | 04:11, 20:21 |
| 186 | `tile-s186.png` | 108×66 | (54, 66) | `muse-tile-s186.png` | 6 | 0 | 04:12, 20:22 |
| 187 | `tile-s187.png` | 108×66 | (54, 66) | `muse-tile-s187.png` | 3 | 0 | 04:13 |
| 189 | `tile-s189.png` | 108×66 | (54, 66) | `muse-tile-s189.png` | 47 | 0 | 04:15, 20:24 |
| 191 | `tile-s191.png` | 108×63 | (54, 63) | `muse-tile-s191.png` | 5 | 0 | 04:17, 20:26 |
| 193 | `tile-s193.png` | 108×57 | (54, 57) | `muse-tile-s193.png` | 4 | 0 | 20:27 |
| 242 | `tile-s242.png` | 108×57 | (54, 57) | `muse-tile-s242.png` | 8 | 0 | 17:18, 19:19 |
| 244 | `tile-s244.png` | 108×57 | (54, 57) | `muse-tile-s244.png` | 8 | 0 | 17:20, 19:21 |
| 245 | `tile-s245.png` | 108×57 | (54, 57) | `muse-tile-s245.png` | 9 | 0 | 17:21, 18:14, 19:22 |
| 250 | `tile-s250.png` | 108×57 | (54, 57) | `muse-tile-s250.png` | 32 | 0 | 17:26, 18:18, 19:27 |
| 251 | `tile-s251.png` | 108×57 | (54, 57) | `muse-tile-s251.png` | 29 | 0 | 17:27, 18:19, 19:28 |
| 252 | `tile-s252.png` | 108×57 | (54, 57) | `muse-tile-s252.png` | 14 | 0 | 17:28, 18:20, 19:29 |
| 253 | `tile-s253.png` | 108×57 | (54, 57) | `muse-tile-s253.png` | 9 | 0 | 17:29, 18:21, 19:30 |
| 254 | `tile-s254.png` | 108×54 | (54, 54) | `muse-tile-s254.png` | 10 | 0 | 17:30, 18:22, 19:31 |
| 255 | `tile-s255.png` | 108×66 | (54, 66) | `muse-tile-s255.png` | 10 | 0 | 17:31, 18:23, 19:32 |
| 256 | `tile-s256.png` | 108×54 | (54, 54) | `muse-tile-s256.png` | 3 | 0 | 17:32, 19:33 |
| 257 | `tile-s257.png` | 108×66 | (54, 66) | `muse-tile-s257.png` | 3 | 0 | 17:33, 19:34 |
| 258 | `tile-s258.png` | 108×57 | (54, 57) | `muse-tile-s258.png` | 6 | 0 | 17:34, 18:24, 19:35 |

## Other sprite fallbacks

All gameplay tank headings and tiers, enemy classes, projectiles, explosion frames, both HQ colors, and all item sprite slots have Neon bindings. Classic menu backdrops, HUD primitives, terrain fill colors and procedural effects are shared with Neon and are outside this supplementary terrain batch.
