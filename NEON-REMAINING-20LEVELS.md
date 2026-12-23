# Neon Strike remaining Classic terrain slots after the Gatz sheets

This is Gatz’s inventory of Classic terrain slots still visible in Neon Strike. Azure visits map 01 through map 20. Crimson visits the same maps in reverse. Solo and co-op share the same map data. Each map cell is counted once across the campaign inventory.

## Coverage

| Scope | Neon | Classic fallback | Total |
| --- | ---: | ---: | ---: |
| Unique PAT IDs at map start | 302 | 148 | 450 |
| Unique PAT IDs including alternative terrain states | 476 | 173 | 649 |
| Initial cell placements | 15,313 | 5,166 | 20,479 |
| Blank ground-only cells | 0 | 0 | 1 |
| Potential alternative cell states | 9,521 | 1,819 | 11,340 |

Initial placements come from the 20 original 32×32 cell arrays. Alternative counts follow each cell’s existing damage chain using `bld[localId - 1]` and include the plain-sand destination for cactus crush where available. One cell can contribute several alternative states. These are possible states from the data, not expected destructions or a playthrough count. The two HQ PAT slots (334, 335) count as Neon on every map. Map cells with local ID 0 and no sprite metadata keep the renderer’s ground fill and count as blank ground-only cells. Classic ground fill below sprites is a renderer color, outside this sprite inventory. The same art lookup is active throughout Neon. Supplemental crops use the Classic draw rectangle and anchor for each PAT ID.

Before this integration, 108 unique reachable PAT IDs and 4,025 initial placements had Neon art. The remaining table omits IDs that now have Neon art.

### Initial placements by map

| Map (1-based) | Azure level | Crimson level | Neon | Classic fallback | Blank ground only |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 01 | 1 | 20 | 996 | 28 | 0 |
| 02 | 2 | 19 | 990 | 34 | 0 |
| 03 | 3 | 18 | 1004 | 20 | 0 |
| 04 | 4 | 17 | 876 | 148 | 0 |
| 05 | 5 | 16 | 619 | 405 | 0 |
| 06 | 6 | 15 | 911 | 113 | 0 |
| 07 | 7 | 14 | 486 | 538 | 0 |
| 08 | 8 | 13 | 428 | 596 | 0 |
| 09 | 9 | 12 | 446 | 578 | 0 |
| 10 | 10 | 11 | 652 | 371 | 1 |
| 11 | 11 | 10 | 849 | 175 | 0 |
| 12 | 12 | 9 | 743 | 281 | 0 |
| 13 | 13 | 8 | 819 | 205 | 0 |
| 14 | 14 | 7 | 864 | 160 | 0 |
| 15 | 15 | 6 | 780 | 244 | 0 |
| 16 | 16 | 5 | 797 | 227 | 0 |
| 17 | 17 | 4 | 717 | 307 | 0 |
| 18 | 18 | 3 | 857 | 167 | 0 |
| 19 | 19 | 2 | 639 | 385 | 0 |
| 20 | 20 | 1 | 840 | 184 | 0 |

## Supplementary sheet groups

| Group | Unique missing PAT IDs | Initial placements | Potential alternative states |
| --- | ---: | ---: | ---: |
| Ground / terrain | 81 | 3,605 | 1,552 |
| Tall props | 11 | 53 | 0 |
| Houses | 18 | 226 | 187 |
| Walls / fences | 0 | 0 | 0 |
| Trees | 0 | 0 | 0 |
| Water / snow / other | 63 | 1,282 | 80 |

Use the [existing sprite spec](NEON-SPRITE-SPEC.md) for delivery. The groups below are art-production categories inferred from PAT families and Classic metadata. The renderer has no authored art categories. Use each Classic PNG for the exact orientation, silhouette, terrain edges, and any destruction-stage differences.

- **Reference and delivery.** Classic references are in `BattleEurope/remake-prototype/assets/`. The Classic PNG size, draw size, and proposed delivery canvas are identical for every row below. Deliver one sprite per image on solid `#FF00FF`, with a keyed transparent PNG using the proposed filename under `assets/neon/`.
- **Footprint and anchor.** Every row occupies one **108×54 px** nominal ground diamond. Anchors are draw-space `(x,y)` from the canvas top-left, with y down. Place the diamond bottom tip at the listed point; retain the original ground under short overlays, and keep the exact canvas even when the anchor is above its bottom edge.
- **Map slot keys.** Entries in the last column use `map:local tile ID` and cover both initial and reachable alternative states. Map numbers are one-based. The PAT ID is the cross-map binding key, and the local ID identifies the tile entry in that map.

### Ground / terrain

| PAT ID | Classic PNG | Draw / delivery canvas | Anchor | Deliver as | Initial | Alternative | Map:local IDs |
| ---: | --- | ---: | --- | --- | ---: | ---: | --- |
| 24 | `tile-s24.png` | 108×57 | (54, 57) | `muse-tile-s24.png` | 24 | 0 | 13:17, 14:11, 15:17, 16:19 |
| 25 | `tile-s25.png` | 108×57 | (54, 57) | `muse-tile-s25.png` | 43 | 0 | 05:2, 12:19, 13:18, 14:12, 16:20 |
| 28 | `tile-s28.png` | 108×72 | (54, 72) | `muse-tile-s28.png` | 24 | 0 | 07:5, 09:7, 13:21, 14:14, 15:19, 16:23 |
| 48 | `tile-s48.png` | 108×57 | (54, 57) | `muse-tile-s48.png` | 2196 | 0 | 04:1, 05:4, 07:6, 08:2, 09:10, 10:2, 12:22, 13:28, 14:21, 15:26, 16:29, 20:1 |
| 49 | `tile-s49.png` | 108×57 | (54, 57) | `muse-tile-s49.png` | 5 | 0 | 08:3, 09:11, 13:29, 16:30 |
| 50 | `tile-s50.png` | 108×57 | (54, 57) | `muse-tile-s50.png` | 14 | 0 | 08:4, 09:12, 13:30, 14:22, 15:27, 16:31 |
| 51 | `tile-s51.png` | 108×57 | (54, 57) | `muse-tile-s51.png` | 26 | 0 | 05:5, 08:5, 10:3, 12:23, 13:31, 14:23, 15:28, 16:32 |
| 52 | `tile-s52.png` | 108×57 | (54, 57) | `muse-tile-s52.png` | 19 | 0 | 05:6, 08:6, 09:13, 12:24, 13:32, 14:24, 15:29, 16:33 |
| 53 | `tile-s53.png` | 108×57 | (54, 57) | `muse-tile-s53.png` | 10 | 0 | 07:7, 08:7, 10:4, 12:25, 15:30, 16:34 |
| 54 | `tile-s54.png` | 108×57 | (54, 57) | `muse-tile-s54.png` | 47 | 0 | 07:8, 08:8, 09:14, 10:5, 12:26, 13:33, 14:25, 15:31, 16:35 |
| 55 | `tile-s55.png` | 108×57 | (54, 57) | `muse-tile-s55.png` | 27 | 0 | 07:9, 09:15, 12:27, 14:26, 15:32, 16:36 |
| 56 | `tile-s56.png` | 108×57 | (54, 57) | `muse-tile-s56.png` | 44 | 0 | 07:10, 09:16, 10:6, 12:28, 13:34, 14:27, 15:33, 16:37 |
| 57 | `tile-s57.png` | 108×57 | (54, 57) | `muse-tile-s57.png` | 30 | 0 | 07:11, 09:17, 13:35, 14:28, 15:34, 16:38 |
| 58 | `tile-s58.png` | 108×57 | (54, 57) | `muse-tile-s58.png` | 36 | 0 | 07:12, 10:7, 13:36, 14:29, 15:35, 16:39 |
| 59 | `tile-s59.png` | 108×57 | (54, 57) | `muse-tile-s59.png` | 87 | 0 | 05:7, 07:13, 10:8, 12:29, 13:37, 14:30, 15:36, 16:40 |
| 60 | `tile-s60.png` | 108×57 | (54, 57) | `muse-tile-s60.png` | 40 | 0 | 07:14, 08:9, 12:30, 13:38, 14:31, 15:37, 16:41 |
| 61 | `tile-s61.png` | 108×57 | (54, 57) | `muse-tile-s61.png` | 10 | 0 | 08:10, 10:9, 12:31, 13:39, 14:32, 15:38 |
| 62 | `tile-s62.png` | 108×57 | (54, 57) | `muse-tile-s62.png` | 10 | 0 | 07:15, 12:32, 14:33, 15:39, 16:42 |
| 63 | `tile-s63.png` | 108×57 | (54, 57) | `muse-tile-s63.png` | 45 | 0 | 05:8, 07:16, 08:11, 09:18, 10:10, 12:33, 13:40, 14:34, 15:40, 16:43 |
| 64 | `tile-s64.png` | 108×57 | (54, 57) | `muse-tile-s64.png` | 17 | 0 | 08:12, 10:11, 12:34, 13:41, 14:35, 15:41, 16:44 |
| 65 | `tile-s65.png` | 108×57 | (54, 57) | `muse-tile-s65.png` | 28 | 0 | 05:9, 07:17, 08:13, 10:12, 12:35, 13:42, 14:36, 15:42, 16:45 |
| 66 | `tile-s66.png` | 108×57 | (54, 57) | `muse-tile-s66.png` | 4 | 0 | 08:14, 09:19, 12:36, 14:37 |
| 67 | `tile-s67.png` | 108×57 | (54, 57) | `muse-tile-s67.png` | 10 | 0 | 08:15, 09:20, 10:13, 14:38, 15:43 |
| 68 | `tile-s68.png` | 108×57 | (54, 57) | `muse-tile-s68.png` | 3 | 0 | 09:21, 15:44 |
| 69 | `tile-s69.png` | 108×57 | (54, 57) | `muse-tile-s69.png` | 4 | 0 | 07:18 |
| 70 | `tile-s70.png` | 108×57 | (54, 57) | `muse-tile-s70.png` | 66 | 0 | 05:10, 07:19, 08:16, 09:22, 10:14, 12:37 |
| 71 | `tile-s71.png` | 108×57 | (54, 57) | `muse-tile-s71.png` | 19 | 0 | 07:20, 10:15 |
| 72 | `tile-s72.png` | 108×57 | (54, 57) | `muse-tile-s72.png` | 8 | 0 | 07:21 |
| 73 | `tile-s73.png` | 108×57 | (54, 57) | `muse-tile-s73.png` | 16 | 0 | 07:22 |
| 74 | `tile-s74.png` | 108×57 | (54, 57) | `muse-tile-s74.png` | 10 | 0 | 08:17, 09:23 |
| 75 | `tile-s75.png` | 108×57 | (54, 57) | `muse-tile-s75.png` | 12 | 0 | 07:23, 08:18, 09:24, 16:46 |
| 76 | `tile-s76.png` | 108×57 | (54, 57) | `muse-tile-s76.png` | 9 | 0 | 07:24, 09:25, 16:47 |
| 77 | `tile-s77.png` | 108×57 | (54, 57) | `muse-tile-s77.png` | 184 | 0 | 07:25, 08:19, 09:26, 15:45 |
| 78 | `tile-s78.png` | 108×57 | (54, 57) | `muse-tile-s78.png` | 79 | 0 | 07:26, 08:20, 09:27, 15:46 |
| 79 | `tile-s79.png` | 108×57 | (54, 57) | `muse-tile-s79.png` | 1 | 0 | 07:27 |
| 80 | `tile-s80.png` | 108×57 | (54, 57) | `muse-tile-s80.png` | 13 | 0 | 07:28, 08:21, 09:28, 15:47 |
| 81 | `tile-s81.png` | 108×57 | (54, 57) | `muse-tile-s81.png` | 11 | 0 | 07:29, 08:22, 09:29 |
| 83 | `tile-2.png` | 108×72 | (54, 72) | `muse-tile-2.png` | 13 | 0 | 01:2, 02:2 |
| 98 | `tile-10.png` | 108×57 | (54, 57) | `muse-tile-10.png` | 28 | 0 | 01:10, 02:10, 03:9 |
| 123 | `tile-s123.png` | 108×57 | (54, 57) | `muse-tile-s123.png` | 9 | 0 | 05:12, 10:20 |
| 124 | `tile-s124.png` | 108×57 | (54, 57) | `muse-tile-s124.png` | 8 | 0 | 05:13 |
| 125 | `tile-s125.png` | 108×57 | (54, 57) | `muse-tile-s125.png` | 5 | 0 | 10:21 |
| 126 | `tile-s126.png` | 108×57 | (54, 57) | `muse-tile-s126.png` | 15 | 0 | 10:22 |
| 127 | `tile-s127.png` | 108×57 | (54, 57) | `muse-tile-s127.png` | 33 | 0 | 06:5, 10:23, 20:4 |
| 128 | `tile-s128.png` | 108×57 | (54, 57) | `muse-tile-s128.png` | 27 | 0 | 06:6, 10:24, 20:5 |
| 129 | `tile-s129.png` | 108×57 | (54, 57) | `muse-tile-s129.png` | 26 | 0 | 06:7, 10:25, 20:6 |
| 130 | `tile-s130.png` | 108×57 | (54, 57) | `muse-tile-s130.png` | 24 | 0 | 06:8, 10:26, 20:7 |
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
| 818 | `tile-78.png` | 108×57 | (54, 57) | `muse-tile-78.png` | 0 | 12 | 01:78, 02:82, 03:75 |
| 820 | `tile-80.png` | 108×57 | (54, 57) | `muse-tile-80.png` | 0 | 13 | 01:80, 02:84, 03:77 |
| 822 | `tile-82.png` | 108×57 | (54, 57) | `muse-tile-82.png` | 0 | 4 | 01:82, 03:79 |
| 827 | `tile-s827.png` | 108×57 | (54, 57) | `muse-tile-s827.png` | 0 | 1078 | 11:65, 17:94, 18:100, 19:102 |
| 828 | `tile-s828.png` | 108×57 | (54, 57) | `muse-tile-s828.png` | 0 | 26 | 11:66, 17:95, 18:101, 19:103 |
| 867 | `tile-s867.png` | 108×57 | (54, 57) | `muse-tile-s867.png` | 0 | 141 | 11:68, 17:97, 18:103, 19:105 |
| 868 | `tile-s868.png` | 108×57 | (54, 57) | `muse-tile-s868.png` | 0 | 15 | 11:69, 18:104, 19:106 |
| 869 | `tile-s869.png` | 108×57 | (54, 57) | `muse-tile-s869.png` | 0 | 23 | 11:70, 17:98, 18:105, 19:107 |
| 893 | `tile-s893.png` | 108×63 | (54, 63) | `muse-tile-s893.png` | 0 | 39 | 17:99, 19:108 |
| 894 | `tile-s894.png` | 108×60 | (54, 60) | `muse-tile-s894.png` | 0 | 118 | 11:71, 17:100, 18:106, 19:109 |
| 895 | `tile-s895.png` | 108×60 | (54, 60) | `muse-tile-s895.png` | 0 | 2 | 17:101, 19:110 |
| 896 | `tile-s896.png` | 108×57 | (54, 57) | `muse-tile-s896.png` | 0 | 2 | 17:102, 19:111 |
| 897 | `tile-s897.png` | 108×63 | (54, 63) | `muse-tile-s897.png` | 0 | 47 | 11:72, 17:103, 19:112 |
| 899 | `tile-s899.png` | 108×57 | (54, 57) | `muse-tile-s899.png` | 0 | 32 | 11:73, 17:105, 18:108, 19:114 |

### Tall props

| PAT ID | Classic PNG | Draw / delivery canvas | Anchor | Deliver as | Initial | Alternative | Map:local IDs |
| ---: | --- | ---: | --- | --- | ---: | ---: | --- |
| 147 | `tile-s147.png` | 108×111 | (54, 111) | `muse-tile-s147.png` | 3 | 0 | 06:18 |
| 149 | `tile-s149.png` | 108×111 | (54, 111) | `muse-tile-s149.png` | 7 | 0 | 06:20, 10:39 |
| 152 | `tile-s152.png` | 108×108 | (54, 108) | `muse-tile-s152.png` | 3 | 0 | 12:39 |
| 153 | `tile-s153.png` | 108×114 | (54, 114) | `muse-tile-s153.png` | 1 | 0 | 12:40 |
| 154 | `tile-s154.png` | 108×108 | (54, 111) | `muse-tile-s154.png` | 5 | 0 | 11:7, 17:13, 19:15 |
| 587 | `tile-s587.png` | 108×165 | (54, 165) | `muse-tile-s587.png` | 3 | 0 | 05:57, 07:88, 08:74 |
| 606 | `tile-s606.png` | 108×87 | (54, 90) | `muse-tile-s606.png` | 3 | 0 | 18:64, 19:71 |
| 607 | `tile-s607.png` | 108×90 | (54, 90) | `muse-tile-s607.png` | 8 | 0 | 17:70, 18:65, 19:72 |
| 608 | `tile-s608.png` | 108×87 | (54, 87) | `muse-tile-s608.png` | 2 | 0 | 18:66 |
| 609 | `tile-s609.png` | 108×87 | (54, 87) | `muse-tile-s609.png` | 4 | 0 | 18:67, 19:73 |
| 611 | `tile-s611.png` | 108×135 | (54, 135) | `muse-tile-s611.png` | 14 | 0 | 11:38, 17:72, 18:68, 19:75 |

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
| 744 | `tile-s744.png` | 108×99 | (54, 99) | `muse-tile-s744.png` | 0 | 47 | 17:83, 19:91 |
| 745 | `tile-s745.png` | 108×99 | (54, 99) | `muse-tile-s745.png` | 0 | 5 | 17:84, 18:89 |
| 746 | `tile-s746.png` | 108×99 | (54, 99) | `muse-tile-s746.png` | 0 | 45 | 11:56, 18:90, 19:92 |
| 747 | `tile-s747.png` | 108×99 | (54, 99) | `muse-tile-s747.png` | 0 | 21 | 11:57, 18:91 |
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
| 33 | `tile-s33.png` | 108×57 | (54, 57) | `muse-tile-s33.png` | 10 | 0 | 17:1, 18:1, 19:1 |
| 34 | `tile-s34.png` | 108×57 | (54, 57) | `muse-tile-s34.png` | 14 | 0 | 17:2, 18:2, 19:2 |
| 35 | `tile-s35.png` | 108×57 | (54, 57) | `muse-tile-s35.png` | 256 | 0 | 11:1, 17:3, 18:3, 19:3 |
| 36 | `tile-s36.png` | 108×57 | (54, 57) | `muse-tile-s36.png` | 19 | 0 | 11:2, 17:4, 19:4 |
| 37 | `tile-s37.png` | 108×57 | (54, 57) | `muse-tile-s37.png` | 106 | 0 | 11:3, 17:5, 18:4, 19:5 |
| 38 | `tile-s38.png` | 108×57 | (54, 57) | `muse-tile-s38.png` | 15 | 0 | 17:6, 18:5, 19:6 |
| 39 | `tile-s39.png` | 108×57 | (54, 57) | `muse-tile-s39.png` | 18 | 0 | 17:7, 18:6, 19:7 |
| 40 | `tile-s40.png` | 108×57 | (54, 57) | `muse-tile-s40.png` | 5 | 0 | 17:8, 19:8 |
| 41 | `tile-s41.png` | 108×57 | (54, 57) | `muse-tile-s41.png` | 2 | 0 | 19:9 |
| 42 | `tile-s42.png` | 108×57 | (54, 57) | `muse-tile-s42.png` | 72 | 0 | 11:4, 17:9, 18:7, 19:10 |
| 159 | `tile-s159.png` | 108×57 | (54, 57) | `muse-tile-s159.png` | 2 | 0 | 02:14 |
| 161 | `tile-16.png` | 108×57 | (54, 57) | `muse-tile-16.png` | 11 | 0 | 01:16, 02:15, 03:13 |
| 162 | `tile-17.png` | 108×57 | (54, 57) | `muse-tile-17.png` | 13 | 0 | 01:17, 02:16, 03:14 |
| 165 | `tile-s165.png` | 108×57 | (54, 57) | `muse-tile-s165.png` | 8 | 0 | 07:31, 08:24 |
| 166 | `tile-s166.png` | 108×57 | (54, 57) | `muse-tile-s166.png` | 8 | 0 | 07:32, 08:25 |
| 167 | `tile-s167.png` | 108×57 | (54, 57) | `muse-tile-s167.png` | 8 | 0 | 07:33, 08:26 |
| 168 | `tile-s168.png` | 108×57 | (54, 57) | `muse-tile-s168.png` | 8 | 0 | 07:34, 08:27 |
| 169 | `tile-s169.png` | 108×57 | (54, 57) | `muse-tile-s169.png` | 8 | 0 | 07:35, 08:28 |
| 171 | `tile-s171.png` | 108×57 | (54, 57) | `muse-tile-s171.png` | 16 | 0 | 05:15, 06:22, 10:42, 20:15 |
| 172 | `tile-s172.png` | 108×66 | (54, 66) | `muse-tile-s172.png` | 16 | 0 | 05:16, 06:23, 10:43, 20:16 |
| 173 | `tile-s173.png` | 108×63 | (54, 63) | `muse-tile-s173.png` | 7 | 0 | 04:3 |
| 174 | `tile-s174.png` | 108×69 | (54, 69) | `muse-tile-s174.png` | 7 | 0 | 04:4 |
| 177 | `tile-s177.png` | 108×72 | (54, 72) | `muse-tile-s177.png` | 8 | 0 | 04:5, 10:44 |
| 178 | `tile-s178.png` | 108×66 | (54, 66) | `muse-tile-s178.png` | 43 | 0 | 05:17, 10:45, 20:17 |
| 179 | `tile-s179.png` | 108×66 | (54, 66) | `muse-tile-s179.png` | 69 | 0 | 04:6, 05:18, 06:24, 10:46, 20:18 |
| 180 | `tile-s180.png` | 108×60 | (54, 60) | `muse-tile-s180.png` | 7 | 0 | 04:7, 20:19 |
| 181 | `tile-s181.png` | 108×57 | (54, 57) | `muse-tile-s181.png` | 25 | 0 | 05:19, 10:47 |
| 182 | `tile-s182.png` | 108×57 | (54, 57) | `muse-tile-s182.png` | 66 | 0 | 04:8, 05:20, 10:48, 20:20 |
| 183 | `tile-s183.png` | 108×57 | (54, 57) | `muse-tile-s183.png` | 28 | 0 | 04:9, 06:25, 10:49 |
| 184 | `tile-s184.png` | 108×57 | (54, 57) | `muse-tile-s184.png` | 3 | 0 | 04:10 |
| 185 | `tile-s185.png` | 108×57 | (54, 57) | `muse-tile-s185.png` | 6 | 0 | 04:11, 20:21 |
| 186 | `tile-s186.png` | 108×66 | (54, 66) | `muse-tile-s186.png` | 6 | 0 | 04:12, 20:22 |
| 187 | `tile-s187.png` | 108×66 | (54, 66) | `muse-tile-s187.png` | 3 | 0 | 04:13 |
| 188 | `tile-s188.png` | 108×57 | (54, 57) | `muse-tile-s188.png` | 49 | 0 | 04:14, 20:23 |
| 189 | `tile-s189.png` | 108×66 | (54, 66) | `muse-tile-s189.png` | 47 | 0 | 04:15, 20:24 |
| 190 | `tile-s190.png` | 108×57 | (54, 57) | `muse-tile-s190.png` | 6 | 0 | 04:16, 20:25 |
| 191 | `tile-s191.png` | 108×63 | (54, 63) | `muse-tile-s191.png` | 5 | 0 | 04:17, 20:26 |
| 193 | `tile-s193.png` | 108×57 | (54, 57) | `muse-tile-s193.png` | 4 | 0 | 20:27 |
| 239 | `tile-s239.png` | 108×57 | (54, 57) | `muse-tile-s239.png` | 7 | 0 | 17:15, 19:16 |
| 240 | `tile-s240.png` | 108×57 | (54, 57) | `muse-tile-s240.png` | 8 | 0 | 17:16, 18:12, 19:17 |
| 241 | `tile-s241.png` | 108×57 | (54, 57) | `muse-tile-s241.png` | 6 | 0 | 17:17, 18:13, 19:18 |
| 242 | `tile-s242.png` | 108×57 | (54, 57) | `muse-tile-s242.png` | 8 | 0 | 17:18, 19:19 |
| 243 | `tile-s243.png` | 108×57 | (54, 57) | `muse-tile-s243.png` | 8 | 0 | 17:19, 19:20 |
| 244 | `tile-s244.png` | 108×57 | (54, 57) | `muse-tile-s244.png` | 8 | 0 | 17:20, 19:21 |
| 245 | `tile-s245.png` | 108×57 | (54, 57) | `muse-tile-s245.png` | 9 | 0 | 17:21, 18:14, 19:22 |
| 246 | `tile-s246.png` | 108×57 | (54, 57) | `muse-tile-s246.png` | 11 | 0 | 17:22, 19:23 |
| 247 | `tile-s247.png` | 108×57 | (54, 57) | `muse-tile-s247.png` | 11 | 0 | 17:23, 18:15, 19:24 |
| 248 | `tile-s248.png` | 108×57 | (54, 57) | `muse-tile-s248.png` | 32 | 0 | 17:24, 18:16, 19:25 |
| 249 | `tile-s249.png` | 108×57 | (54, 57) | `muse-tile-s249.png` | 31 | 0 | 17:25, 18:17, 19:26 |
| 250 | `tile-s250.png` | 108×57 | (54, 57) | `muse-tile-s250.png` | 32 | 0 | 17:26, 18:18, 19:27 |
| 251 | `tile-s251.png` | 108×57 | (54, 57) | `muse-tile-s251.png` | 29 | 0 | 17:27, 18:19, 19:28 |
| 252 | `tile-s252.png` | 108×57 | (54, 57) | `muse-tile-s252.png` | 14 | 0 | 17:28, 18:20, 19:29 |
| 253 | `tile-s253.png` | 108×57 | (54, 57) | `muse-tile-s253.png` | 9 | 0 | 17:29, 18:21, 19:30 |
| 254 | `tile-s254.png` | 108×54 | (54, 54) | `muse-tile-s254.png` | 10 | 0 | 17:30, 18:22, 19:31 |
| 255 | `tile-s255.png` | 108×66 | (54, 66) | `muse-tile-s255.png` | 10 | 0 | 17:31, 18:23, 19:32 |
| 256 | `tile-s256.png` | 108×54 | (54, 54) | `muse-tile-s256.png` | 3 | 0 | 17:32, 19:33 |
| 257 | `tile-s257.png` | 108×66 | (54, 66) | `muse-tile-s257.png` | 3 | 0 | 17:33, 19:34 |
| 258 | `tile-s258.png` | 108×57 | (54, 57) | `muse-tile-s258.png` | 6 | 0 | 17:34, 18:24, 19:35 |
| 260 | `tile-s260.png` | 108×57 | (54, 57) | `muse-tile-s260.png` | 8 | 0 | 07:41, 08:31 |
| 262 | `tile-20.png` | 108×57 | (54, 57) | `muse-tile-20.png` | 15 | 0 | 01:20, 02:20, 03:17 |
| 819 | `tile-79.png` | 108×57 | (54, 57) | `muse-tile-79.png` | 0 | 17 | 01:79, 02:83, 03:76 |
| 821 | `tile-81.png` | 108×57 | (54, 57) | `muse-tile-81.png` | 0 | 32 | 01:81, 02:85, 03:78 |
| 824 | `tile-83.png` | 108×57 | (54, 57) | `muse-tile-83.png` | 0 | 31 | 01:83, 02:86, 03:80 |

## Other sprite fallbacks

All gameplay tank headings and tiers, enemy classes, projectiles, explosion frames, both HQ colors, and all item sprite slots have Neon bindings. Classic menu backdrops, HUD primitives, terrain fill colors and procedural effects are shared with Neon and are outside this supplementary terrain batch.
