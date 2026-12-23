# Neon Strike supplementary art for all 20 maps

This is Gatz’s inventory of Classic terrain slots still visible in Neon Strike. Azure visits map 01 through map 20. Crimson visits the same maps in reverse. Solo and co-op share the same map data. Each map cell is counted once across the campaign inventory.

## Coverage

| Scope | Neon | Classic fallback | Total |
| --- | ---: | ---: | ---: |
| Unique PAT IDs at map start | 69 | 381 | 450 |
| Unique PAT IDs including alternative terrain states | 108 | 541 | 649 |
| Initial cell placements | 4,025 | 16,454 | 20,479 |
| Blank ground-only cells | 0 | 0 | 1 |
| Potential alternative cell states | 2,072 | 9,268 | 11,340 |

Initial placements come from the 20 original 32×32 cell arrays. Alternative counts follow each cell’s existing damage chain using `bld[localId - 1]` and include the plain-sand destination for cactus crush where available. One cell can contribute several alternative states. These are possible states from the data, not expected destructions or a playthrough count. The two HQ PAT slots (334, 335) count as Neon on every map. Map cells with local ID 0 and no sprite metadata keep the renderer’s ground fill and count as blank ground-only cells. Classic ground fill below sprites is a renderer color, outside this sprite inventory. The only later-level change is that the same art lookup is active throughout Neon.

### Initial placements by map

| Map (1-based) | Azure level | Crimson level | Neon | Classic fallback | Blank ground only |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 01 | 1 | 20 | 389 | 635 | 0 |
| 02 | 2 | 19 | 313 | 711 | 0 |
| 03 | 3 | 18 | 263 | 761 | 0 |
| 04 | 4 | 17 | 303 | 721 | 0 |
| 05 | 5 | 16 | 193 | 831 | 0 |
| 06 | 6 | 15 | 369 | 655 | 0 |
| 07 | 7 | 14 | 277 | 747 | 0 |
| 08 | 8 | 13 | 302 | 722 | 0 |
| 09 | 9 | 12 | 294 | 730 | 0 |
| 10 | 10 | 11 | 260 | 763 | 1 |
| 11 | 11 | 10 | 4 | 1020 | 0 |
| 12 | 12 | 9 | 187 | 837 | 0 |
| 13 | 13 | 8 | 123 | 901 | 0 |
| 14 | 14 | 7 | 62 | 962 | 0 |
| 15 | 15 | 6 | 116 | 908 | 0 |
| 16 | 16 | 5 | 97 | 927 | 0 |
| 17 | 17 | 4 | 10 | 1014 | 0 |
| 18 | 18 | 3 | 2 | 1022 | 0 |
| 19 | 19 | 2 | 10 | 1014 | 0 |
| 20 | 20 | 1 | 451 | 573 | 0 |

## Supplementary sheet groups

| Group | Unique missing PAT IDs | Initial placements | Potential alternative states |
| --- | ---: | ---: | ---: |
| Ground / terrain | 206 | 9,749 | 5,370 |
| Tall props | 68 | 929 | 0 |
| Houses | 44 | 375 | 316 |
| Walls / fences | 138 | 1,281 | 894 |
| Trees | 16 | 1,196 | 2,608 |
| Water / snow / other | 69 | 2,924 | 80 |

Use the [existing sprite spec](NEON-SPRITE-SPEC.md) for delivery. The groups below are art-production categories inferred from PAT families and Classic metadata. The renderer has no authored art categories. Use each Classic PNG for the exact orientation, silhouette, terrain edges, and any destruction-stage differences.

- **Reference and delivery.** Classic references are in `BattleEurope/remake-prototype/assets/`. The Classic PNG size, draw size, and proposed delivery canvas are identical for every row below. Deliver one sprite per image on solid `#FF00FF`, with a keyed transparent PNG using the proposed filename under `assets/neon/`.
- **Footprint and anchor.** Every row occupies one **108×54 px** nominal ground diamond. Anchors are draw-space `(x,y)` from the canvas top-left, with y down. Place the diamond bottom tip at the listed point; retain the original ground under short overlays, and keep the exact canvas even when the anchor is above its bottom edge.
- **Map slot keys.** Entries in the last column use `map:local tile ID` and cover both initial and reachable alternative states. Map numbers are one-based. The PAT ID is the cross-map binding key, and the local ID identifies the tile entry in that map.

### Ground / terrain

| PAT ID | Classic PNG | Draw / delivery canvas | Anchor | Deliver as | Initial | Alternative | Map:local IDs |
| ---: | --- | ---: | --- | --- | ---: | ---: | --- |
| 0 | `tile-s0.png` | 108×57 | (54, 57) | `muse-tile-s0.png` | 3 | 0 | 14:1, 15:1, 16:1 |
| 1 | `tile-s1.png` | 108×57 | (54, 57) | `muse-tile-s1.png` | 4 | 0 | 12:1 |
| 2 | `tile-s2.png` | 108×57 | (54, 57) | `muse-tile-s2.png` | 9 | 0 | 16:2 |
| 3 | `tile-s3.png` | 108×57 | (54, 57) | `muse-tile-s3.png` | 125 | 0 | 13:1, 14:2, 15:2, 16:3 |
| 4 | `tile-s4.png` | 108×57 | (54, 57) | `muse-tile-s4.png` | 232 | 0 | 13:2, 14:3, 15:3, 16:4 |
| 5 | `tile-s5.png` | 108×57 | (54, 57) | `muse-tile-s5.png` | 1 | 0 | 16:5 |
| 6 | `tile-s6.png` | 108×57 | (54, 57) | `muse-tile-s6.png` | 6 | 0 | 12:2, 13:3, 14:4 |
| 7 | `tile-s7.png` | 108×57 | (54, 57) | `muse-tile-s7.png` | 30 | 0 | 12:3, 13:4, 14:5, 16:6 |
| 8 | `tile-s8.png` | 108×57 | (54, 57) | `muse-tile-s8.png` | 14 | 0 | 12:4, 13:5 |
| 9 | `tile-s9.png` | 108×57 | (54, 57) | `muse-tile-s9.png` | 10 | 0 | 12:5, 13:6, 16:7 |
| 10 | `tile-s10.png` | 108×57 | (54, 57) | `muse-tile-s10.png` | 22 | 0 | 12:6, 13:7, 14:6, 15:4, 16:8 |
| 11 | `tile-s11.png` | 108×57 | (54, 57) | `muse-tile-s11.png` | 21 | 0 | 12:7, 13:8, 14:7, 15:5, 16:9 |
| 12 | `tile-s12.png` | 108×57 | (54, 57) | `muse-tile-s12.png` | 13 | 0 | 12:8, 14:8, 15:6 |
| 13 | `tile-s13.png` | 108×57 | (54, 57) | `muse-tile-s13.png` | 26 | 0 | 12:9, 13:9, 14:9, 15:7, 16:10 |
| 14 | `tile-s14.png` | 108×57 | (54, 57) | `muse-tile-s14.png` | 18 | 0 | 12:10, 15:8, 16:11 |
| 15 | `tile-s15.png` | 108×57 | (54, 57) | `muse-tile-s15.png` | 8 | 0 | 09:1, 12:11, 15:9 |
| 16 | `tile-s16.png` | 108×57 | (54, 57) | `muse-tile-s16.png` | 68 | 0 | 07:1, 09:2, 12:12, 13:10, 15:10, 16:12 |
| 17 | `tile-s17.png` | 108×57 | (54, 57) | `muse-tile-s17.png` | 18 | 0 | 09:3, 12:13, 15:11, 16:13 |
| 18 | `tile-s18.png` | 108×57 | (54, 57) | `muse-tile-s18.png` | 27 | 0 | 09:4, 12:14, 13:11, 15:12, 16:14 |
| 19 | `tile-s19.png` | 108×57 | (54, 57) | `muse-tile-s19.png` | 16 | 0 | 09:5, 12:15, 13:12, 15:13, 16:15 |
| 20 | `tile-s20.png` | 108×57 | (54, 57) | `muse-tile-s20.png` | 1562 | 0 | 05:1, 07:2, 08:1, 09:6, 10:1, 12:16, 13:13, 14:10, 15:14, 16:16 |
| 21 | `tile-s21.png` | 108×57 | (54, 57) | `muse-tile-s21.png` | 19 | 0 | 12:17, 13:14, 16:17 |
| 22 | `tile-s22.png` | 108×57 | (54, 57) | `muse-tile-s22.png` | 9 | 0 | 13:15, 15:15 |
| 23 | `tile-s23.png` | 108×57 | (54, 57) | `muse-tile-s23.png` | 23 | 0 | 07:3, 12:18, 13:16, 15:16, 16:18 |
| 24 | `tile-s24.png` | 108×57 | (54, 57) | `muse-tile-s24.png` | 24 | 0 | 13:17, 14:11, 15:17, 16:19 |
| 25 | `tile-s25.png` | 108×57 | (54, 57) | `muse-tile-s25.png` | 43 | 0 | 05:2, 12:19, 13:18, 14:12, 16:20 |
| 26 | `tile-s26.png` | 108×57 | (54, 57) | `muse-tile-s26.png` | 20 | 0 | 05:3, 12:20, 13:19, 16:21 |
| 27 | `tile-s27.png` | 108×57 | (54, 57) | `muse-tile-s27.png` | 28 | 0 | 07:4, 12:21, 13:20, 14:13, 15:18, 16:22 |
| 28 | `tile-s28.png` | 108×72 | (54, 72) | `muse-tile-s28.png` | 24 | 0 | 07:5, 09:7, 13:21, 14:14, 15:19, 16:23 |
| 29 | `tile-s29.png` | 108×57 | (54, 57) | `muse-tile-s29.png` | 30 | 0 | 13:22, 14:15, 15:20, 16:24 |
| 30 | `tile-s30.png` | 108×57 | (54, 57) | `muse-tile-s30.png` | 29 | 0 | 09:8, 13:23, 14:16, 15:21, 16:25 |
| 31 | `tile-s31.png` | 108×57 | (54, 57) | `muse-tile-s31.png` | 19 | 0 | 09:9, 13:24, 14:17, 15:22, 16:26 |
| 32 | `tile-s32.png` | 108×57 | (54, 57) | `muse-tile-s32.png` | 3 | 0 | 13:25, 14:18, 15:23 |
| 46 | `tile-s46.png` | 108×57 | (54, 57) | `muse-tile-s46.png` | 15 | 0 | 13:26, 14:19, 15:24, 16:27 |
| 47 | `tile-s47.png` | 108×57 | (54, 57) | `muse-tile-s47.png` | 22 | 0 | 13:27, 14:20, 15:25, 16:28 |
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
| 82 | `tile-1.png` | 108×57 | (54, 57) | `muse-tile-1.png` | 655 | 38 | 01:1, 02:1, 03:1 |
| 83 | `tile-2.png` | 108×72 | (54, 72) | `muse-tile-2.png` | 13 | 0 | 01:2, 02:2 |
| 84 | `tile-s84.png` | 108×57 | (54, 57) | `muse-tile-s84.png` | 1 | 0 | 02:3 |
| 85 | `tile-3.png` | 108×57 | (54, 57) | `muse-tile-3.png` | 3 | 0 | 01:3, 02:4 |
| 87 | `tile-s87.png` | 108×57 | (54, 57) | `muse-tile-s87.png` | 13 | 0 | 03:2 |
| 90 | `tile-4.png` | 108×57 | (54, 57) | `muse-tile-4.png` | 42 | 0 | 01:4, 02:5, 03:3 |
| 91 | `tile-5.png` | 108×57 | (54, 57) | `muse-tile-5.png` | 10 | 0 | 01:5, 03:4 |
| 95 | `tile-s95.png` | 108×105 | (54, 105) | `muse-tile-s95.png` | 1 | 0 | 03:7 |
| 96 | `tile-8.png` | 108×57 | (54, 57) | `muse-tile-8.png` | 16 | 0 | 01:8, 02:8 |
| 97 | `tile-9.png` | 108×57 | (54, 57) | `muse-tile-9.png` | 854 | 0 | 01:9, 02:9, 03:8 |
| 98 | `tile-10.png` | 108×57 | (54, 57) | `muse-tile-10.png` | 28 | 0 | 01:10, 02:10, 03:9 |
| 108 | `tile-s108.png` | 108×57 | (54, 57) | `muse-tile-s108.png` | 3 | 0 | 02:11, 03:10 |
| 109 | `tile-s109.png` | 108×57 | (54, 57) | `muse-tile-s109.png` | 2 | 0 | 02:12, 03:11 |
| 111 | `tile-s111.png` | 108×57 | (54, 57) | `muse-tile-s111.png` | 2 | 0 | 18:11 |
| 113 | `tile-11.png` | 108×57 | (54, 57) | `muse-tile-11.png` | 11 | 0 | 01:11 |
| 115 | `tile-12.png` | 108×57 | (54, 57) | `muse-tile-12.png` | 8 | 0 | 01:12, 10:16 |
| 117 | `tile-s117.png` | 108×57 | (54, 57) | `muse-tile-s117.png` | 5 | 0 | 20:2 |
| 118 | `tile-13.png` | 108×57 | (54, 57) | `muse-tile-13.png` | 951 | 0 | 01:13, 04:2, 05:11, 06:1, 11:6, 12:38, 20:3 |
| 119 | `tile-14.png` | 108×57 | (54, 57) | `muse-tile-14.png` | 36 | 0 | 01:14, 02:13, 03:12, 06:2, 10:17 |
| 120 | `tile-s120.png` | 108×57 | (54, 57) | `muse-tile-s120.png` | 81 | 0 | 06:3, 10:18, 19:14 |
| 121 | `tile-s121.png` | 108×57 | (54, 57) | `muse-tile-s121.png` | 5 | 0 | 10:19 |
| 122 | `tile-s122.png` | 108×57 | (54, 57) | `muse-tile-s122.png` | 3 | 0 | 06:4 |
| 123 | `tile-s123.png` | 108×57 | (54, 57) | `muse-tile-s123.png` | 9 | 0 | 05:12, 10:20 |
| 124 | `tile-s124.png` | 108×57 | (54, 57) | `muse-tile-s124.png` | 8 | 0 | 05:13 |
| 125 | `tile-s125.png` | 108×57 | (54, 57) | `muse-tile-s125.png` | 5 | 0 | 10:21 |
| 126 | `tile-s126.png` | 108×57 | (54, 57) | `muse-tile-s126.png` | 15 | 0 | 10:22 |
| 127 | `tile-s127.png` | 108×57 | (54, 57) | `muse-tile-s127.png` | 33 | 0 | 06:5, 10:23, 20:4 |
| 128 | `tile-s128.png` | 108×57 | (54, 57) | `muse-tile-s128.png` | 27 | 0 | 06:6, 10:24, 20:5 |
| 129 | `tile-s129.png` | 108×57 | (54, 57) | `muse-tile-s129.png` | 26 | 0 | 06:7, 10:25, 20:6 |
| 130 | `tile-s130.png` | 108×57 | (54, 57) | `muse-tile-s130.png` | 24 | 0 | 06:8, 10:26, 20:7 |
| 131 | `tile-s131.png` | 108×57 | (54, 57) | `muse-tile-s131.png` | 20 | 0 | 06:9, 20:8 |
| 132 | `tile-s132.png` | 108×57 | (54, 57) | `muse-tile-s132.png` | 9 | 0 | 06:10, 10:27 |
| 133 | `tile-s133.png` | 108×57 | (54, 57) | `muse-tile-s133.png` | 2 | 0 | 10:28 |
| 134 | `tile-s134.png` | 108×57 | (54, 57) | `muse-tile-s134.png` | 10 | 0 | 06:11, 10:29 |
| 135 | `tile-s135.png` | 108×57 | (54, 57) | `muse-tile-s135.png` | 3 | 0 | 10:30 |
| 136 | `tile-s136.png` | 108×57 | (54, 57) | `muse-tile-s136.png` | 2 | 0 | 10:31 |
| 137 | `tile-s137.png` | 108×57 | (54, 57) | `muse-tile-s137.png` | 38 | 0 | 06:12, 20:9 |
| 138 | `tile-s138.png` | 108×57 | (54, 57) | `muse-tile-s138.png` | 483 | 0 | 06:13, 10:32, 20:10 |
| 139 | `tile-s139.png` | 108×57 | (54, 57) | `muse-tile-s139.png` | 130 | 0 | 10:33 |
| 155 | `tile-15.png` | 108×57 | (54, 57) | `muse-tile-15.png` | 126 | 0 | 01:15, 07:30, 09:30, 10:40, 13:43, 15:48, 16:48 |
| 156 | `tile-s156.png` | 108×57 | (54, 57) | `muse-tile-s156.png` | 21 | 0 | 06:21, 08:23, 10:41, 14:39, 17:14 |
| 195 | `tile-18.png` | 108×72 | (54, 72) | `muse-tile-18.png` | 23 | 0 | 01:18, 02:17, 03:15, 20:28 |
| 196 | `tile-s196.png` | 108×78 | (54, 78) | `muse-tile-s196.png` | 1 | 0 | 12:41 |
| 197 | `tile-s197.png` | 108×72 | (54, 72) | `muse-tile-s197.png` | 8 | 0 | 04:18, 05:21, 12:42, 16:49 |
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
| 314 | `tile-s314.png` | 108×72 | (54, 72) | `muse-tile-s314.png` | 53 | 0 | 11:13, 17:45, 18:35, 19:41 |
| 315 | `tile-s315.png` | 108×72 | (54, 72) | `muse-tile-s315.png` | 10 | 0 | 17:46, 19:42 |
| 316 | `tile-s316.png` | 108×72 | (54, 72) | `muse-tile-s316.png` | 14 | 0 | 05:29, 07:53, 08:37, 13:63, 20:33 |
| 317 | `tile-s317.png` | 108×72 | (54, 72) | `muse-tile-s317.png` | 2 | 0 | 13:64, 16:71 |
| 318 | `tile-s318.png` | 108×72 | (54, 72) | `muse-tile-s318.png` | 37 | 0 | 12:52, 13:65, 14:51, 16:72 |
| 818 | `tile-78.png` | 108×57 | (54, 57) | `muse-tile-78.png` | 0 | 12 | 01:78, 02:82, 03:75 |
| 820 | `tile-80.png` | 108×57 | (54, 57) | `muse-tile-80.png` | 0 | 13 | 01:80, 02:84, 03:77 |
| 822 | `tile-82.png` | 108×57 | (54, 57) | `muse-tile-82.png` | 0 | 4 | 01:82, 03:79 |
| 825 | `tile-84.png` | 108×57 | (54, 57) | `muse-tile-84.png` | 0 | 281 | 01:84, 02:87, 03:81 |
| 826 | `tile-s826.png` | 108×57 | (54, 57) | `muse-tile-s826.png` | 0 | 77 | 02:88, 03:82 |
| 827 | `tile-s827.png` | 108×57 | (54, 57) | `muse-tile-s827.png` | 0 | 1078 | 11:65, 17:94, 18:100, 19:102 |
| 828 | `tile-s828.png` | 108×57 | (54, 57) | `muse-tile-s828.png` | 0 | 26 | 11:66, 17:95, 18:101, 19:103 |
| 829 | `tile-s829.png` | 108×57 | (54, 57) | `muse-tile-s829.png` | 0 | 81 | 02:89, 12:98, 13:168, 14:113, 15:119, 16:189 |
| 830 | `tile-s830.png` | 108×57 | (54, 57) | `muse-tile-s830.png` | 0 | 106 | 12:99, 13:169, 14:114, 15:120, 16:190 |
| 831 | `tile-s831.png` | 108×57 | (54, 57) | `muse-tile-s831.png` | 0 | 20 | 13:170, 16:191 |
| 832 | `tile-s832.png` | 108×57 | (54, 57) | `muse-tile-s832.png` | 0 | 236 | 12:100, 13:171, 14:115, 15:121, 16:192 |
| 833 | `tile-s833.png` | 108×57 | (54, 57) | `muse-tile-s833.png` | 0 | 84 | 12:101, 13:172, 14:116, 15:122, 16:193 |
| 834 | `tile-85.png` | 108×57 | (54, 57) | `muse-tile-85.png` | 0 | 200 | 01:85, 02:90, 03:83, 04:71, 05:90, 06:91, 07:123, 08:108, 09:102, 10:130, 12:102, 13:173, 14:117, 15:123, 16:194, 17:96, 19:104, 20:104 |
| 835 | `tile-86.png` | 108×57 | (54, 57) | `muse-tile-86.png` | 0 | 48 | 01:86, 02:91, 03:84 |
| 836 | `tile-87.png` | 108×57 | (54, 57) | `muse-tile-87.png` | 0 | 243 | 01:87, 02:92, 03:85 |
| 837 | `tile-88.png` | 108×57 | (54, 57) | `muse-tile-88.png` | 0 | 21 | 01:88, 02:93, 03:86 |
| 838 | `tile-89.png` | 108×57 | (54, 57) | `muse-tile-89.png` | 0 | 71 | 01:89, 02:94, 03:87 |
| 839 | `tile-90.png` | 108×57 | (54, 57) | `muse-tile-90.png` | 0 | 88 | 01:90, 02:95, 03:88 |
| 840 | `tile-91.png` | 108×57 | (54, 57) | `muse-tile-91.png` | 0 | 41 | 01:91, 02:96, 03:89 |
| 842 | `tile-s842.png` | 108×57 | (54, 57) | `muse-tile-s842.png` | 0 | 41 | 13:174, 15:124, 16:195 |
| 843 | `tile-s843.png` | 108×57 | (54, 57) | `muse-tile-s843.png` | 0 | 19 | 12:103, 13:175 |
| 845 | `tile-s845.png` | 108×57 | (54, 57) | `muse-tile-s845.png` | 0 | 21 | 12:104, 13:176, 14:118, 15:125, 16:196 |
| 846 | `tile-s846.png` | 108×57 | (54, 57) | `muse-tile-s846.png` | 0 | 25 | 13:177, 16:197 |
| 847 | `tile-s847.png` | 108×57 | (54, 57) | `muse-tile-s847.png` | 0 | 4 | 13:178 |
| 848 | `tile-s848.png` | 108×57 | (54, 57) | `muse-tile-s848.png` | 0 | 3 | 16:198 |
| 853 | `tile-s853.png` | 108×57 | (54, 57) | `muse-tile-s853.png` | 0 | 217 | 06:92, 20:105 |
| 854 | `tile-92.png` | 108×57 | (54, 57) | `muse-tile-92.png` | 0 | 69 | 01:92, 20:106 |
| 855 | `tile-s855.png` | 108×57 | (54, 57) | `muse-tile-s855.png` | 0 | 6 | 20:107 |
| 860 | `tile-s860.png` | 108×57 | (54, 57) | `muse-tile-s860.png` | 0 | 59 | 07:124, 08:109, 09:103, 10:131, 14:119 |
| 861 | `tile-s861.png` | 108×57 | (54, 57) | `muse-tile-s861.png` | 0 | 177 | 05:91, 07:125, 08:110, 09:104, 10:132 |
| 862 | `tile-s862.png` | 108×57 | (54, 57) | `muse-tile-s862.png` | 0 | 19 | 05:92, 07:126, 08:111, 09:105, 10:133, 15:126 |
| 863 | `tile-s863.png` | 108×57 | (54, 57) | `muse-tile-s863.png` | 0 | 240 | 05:93, 07:127, 08:112, 09:106, 10:134, 13:179, 16:199 |
| 864 | `tile-s864.png` | 108×57 | (54, 57) | `muse-tile-s864.png` | 0 | 164 | 05:94, 07:128, 08:113, 09:107, 10:135, 13:180, 16:200 |
| 865 | `tile-s865.png` | 108×57 | (54, 57) | `muse-tile-s865.png` | 0 | 41 | 05:95, 07:129, 08:114, 09:108, 10:136, 13:181, 14:120, 16:201 |
| 866 | `tile-s866.png` | 108×57 | (54, 57) | `muse-tile-s866.png` | 0 | 10 | 09:109, 16:202 |
| 867 | `tile-s867.png` | 108×57 | (54, 57) | `muse-tile-s867.png` | 0 | 141 | 11:68, 17:97, 18:103, 19:105 |
| 868 | `tile-s868.png` | 108×57 | (54, 57) | `muse-tile-s868.png` | 0 | 15 | 11:69, 18:104, 19:106 |
| 869 | `tile-s869.png` | 108×57 | (54, 57) | `muse-tile-s869.png` | 0 | 23 | 11:70, 17:98, 18:105, 19:107 |
| 870 | `tile-93.png` | 108×57 | (54, 57) | `muse-tile-93.png` | 0 | 72 | 01:93, 07:130, 08:115, 09:110, 13:182, 15:127, 16:203, 20:108 |
| 871 | `tile-s871.png` | 108×60 | (54, 60) | `muse-tile-s871.png` | 0 | 47 | 04:72, 06:93, 07:131, 08:116, 09:111, 20:109 |
| 872 | `tile-94.png` | 108×57 | (54, 57) | `muse-tile-94.png` | 0 | 98 | 01:94, 04:73, 05:96, 06:94, 07:132, 08:117, 09:112, 13:183, 14:121, 15:128, 16:204, 20:110 |
| 873 | `tile-95.png` | 108×60 | (54, 60) | `muse-tile-95.png` | 0 | 98 | 01:95, 04:74, 05:97, 06:95, 07:133, 08:118, 09:113, 13:184, 14:122, 15:129, 16:205, 20:111 |
| 874 | `tile-s874.png` | 108×57 | (54, 57) | `muse-tile-s874.png` | 0 | 16 | 05:98, 06:96, 07:134, 08:119, 10:137, 13:185, 20:112 |
| 875 | `tile-s875.png` | 108×57 | (54, 57) | `muse-tile-s875.png` | 0 | 16 | 05:99, 06:97, 07:135, 08:120, 10:138, 13:186, 20:113 |
| 876 | `tile-s876.png` | 108×57 | (54, 57) | `muse-tile-s876.png` | 0 | 173 | 04:75, 05:100, 06:98, 07:136, 08:121, 09:114, 12:105, 13:187, 15:130, 16:206, 20:114 |
| 877 | `tile-s877.png` | 108×57 | (54, 57) | `muse-tile-s877.png` | 0 | 87 | 04:76, 07:137, 08:122, 09:115, 10:139, 13:188 |
| 878 | `tile-s878.png` | 108×57 | (54, 57) | `muse-tile-s878.png` | 0 | 37 | 06:99, 10:140, 20:115 |
| 879 | `tile-s879.png` | 108×57 | (54, 57) | `muse-tile-s879.png` | 0 | 37 | 06:100, 10:141, 20:116 |
| 880 | `tile-s880.png` | 108×57 | (54, 57) | `muse-tile-s880.png` | 0 | 5 | 10:142 |
| 881 | `tile-s881.png` | 108×57 | (54, 57) | `muse-tile-s881.png` | 0 | 5 | 10:143 |
| 882 | `tile-s882.png` | 108×57 | (54, 57) | `muse-tile-s882.png` | 0 | 73 | 04:77, 05:101, 06:101, 10:144, 20:117 |
| 883 | `tile-s883.png` | 108×57 | (54, 57) | `muse-tile-s883.png` | 0 | 73 | 04:78, 05:102, 06:102, 10:145, 20:118 |
| 884 | `tile-s884.png` | 108×57 | (54, 57) | `muse-tile-s884.png` | 0 | 78 | 04:79, 05:103, 06:103, 10:146, 20:119 |
| 885 | `tile-s885.png` | 108×57 | (54, 57) | `muse-tile-s885.png` | 0 | 78 | 04:80, 05:104, 06:104, 10:147, 20:120 |
| 886 | `tile-s886.png` | 108×57 | (54, 57) | `muse-tile-s886.png` | 0 | 3 | 04:81, 14:123 |
| 887 | `tile-s887.png` | 108×57 | (54, 57) | `muse-tile-s887.png` | 0 | 3 | 04:82, 14:124 |
| 888 | `tile-s888.png` | 108×57 | (54, 57) | `muse-tile-s888.png` | 0 | 1 | 14:125 |
| 889 | `tile-s889.png` | 108×57 | (54, 57) | `muse-tile-s889.png` | 0 | 1 | 14:126 |
| 890 | `tile-s890.png` | 108×57 | (54, 57) | `muse-tile-s890.png` | 0 | 3 | 05:105, 07:138, 08:123 |
| 891 | `tile-s891.png` | 108×57 | (54, 57) | `muse-tile-s891.png` | 0 | 3 | 05:106, 07:139, 08:124 |
| 892 | `tile-s892.png` | 108×57 | (54, 57) | `muse-tile-s892.png` | 0 | 41 | 04:83, 06:105, 07:140, 12:106, 13:189, 16:207 |
| 893 | `tile-s893.png` | 108×63 | (54, 63) | `muse-tile-s893.png` | 0 | 39 | 17:99, 19:108 |
| 894 | `tile-s894.png` | 108×60 | (54, 60) | `muse-tile-s894.png` | 0 | 118 | 11:71, 17:100, 18:106, 19:109 |
| 895 | `tile-s895.png` | 108×60 | (54, 60) | `muse-tile-s895.png` | 0 | 2 | 17:101, 19:110 |
| 896 | `tile-s896.png` | 108×57 | (54, 57) | `muse-tile-s896.png` | 0 | 2 | 17:102, 19:111 |
| 897 | `tile-s897.png` | 108×63 | (54, 63) | `muse-tile-s897.png` | 0 | 47 | 11:72, 17:103, 19:112 |
| 898 | `tile-s898.png` | 108×57 | (54, 57) | `muse-tile-s898.png` | 0 | 20 | 17:104, 18:107, 19:113 |
| 899 | `tile-s899.png` | 108×57 | (54, 57) | `muse-tile-s899.png` | 0 | 32 | 11:73, 17:105, 18:108, 19:114 |

### Tall props

| PAT ID | Classic PNG | Draw / delivery canvas | Anchor | Deliver as | Initial | Alternative | Map:local IDs |
| ---: | --- | ---: | --- | --- | ---: | ---: | --- |
| 144 | `tile-s144.png` | 108×132 | (54, 132) | `muse-tile-s144.png` | 39 | 0 | 06:16, 10:36 |
| 147 | `tile-s147.png` | 108×111 | (54, 111) | `muse-tile-s147.png` | 3 | 0 | 06:18 |
| 149 | `tile-s149.png` | 108×111 | (54, 111) | `muse-tile-s149.png` | 7 | 0 | 06:20, 10:39 |
| 152 | `tile-s152.png` | 108×108 | (54, 108) | `muse-tile-s152.png` | 3 | 0 | 12:39 |
| 153 | `tile-s153.png` | 108×114 | (54, 114) | `muse-tile-s153.png` | 1 | 0 | 12:40 |
| 154 | `tile-s154.png` | 108×108 | (54, 111) | `muse-tile-s154.png` | 5 | 0 | 11:7, 17:13, 19:15 |
| 263 | `tile-s263.png` | 108×96 | (54, 96) | `muse-tile-s263.png` | 51 | 0 | 17:35, 18:25, 19:36 |
| 264 | `tile-s264.png` | 108×96 | (54, 96) | `muse-tile-s264.png` | 23 | 0 | 17:36, 18:26 |
| 265 | `tile-s265.png` | 108×99 | (54, 99) | `muse-tile-s265.png` | 7 | 0 | 17:37, 18:27 |
| 266 | `tile-s266.png` | 108×99 | (54, 99) | `muse-tile-s266.png` | 5 | 0 | 17:38, 18:28 |
| 267 | `tile-s267.png` | 108×96 | (54, 96) | `muse-tile-s267.png` | 6 | 0 | 17:39, 18:29 |
| 268 | `tile-s268.png` | 108×87 | (54, 87) | `muse-tile-s268.png` | 8 | 0 | 17:40, 18:30 |
| 278 | `tile-s278.png` | 108×96 | (54, 96) | `muse-tile-s278.png` | 30 | 0 | 05:24, 07:43, 13:49, 16:60 |
| 279 | `tile-s279.png` | 108×96 | (54, 96) | `muse-tile-s279.png` | 8 | 0 | 07:44, 13:50 |
| 280 | `tile-s280.png` | 108×99 | (54, 99) | `muse-tile-s280.png` | 2 | 0 | 07:45, 13:51 |
| 281 | `tile-s281.png` | 108×96 | (54, 96) | `muse-tile-s281.png` | 1 | 0 | 07:46 |
| 282 | `tile-s282.png` | 108×96 | (54, 96) | `muse-tile-s282.png` | 1 | 0 | 07:47 |
| 283 | `tile-s283.png` | 108×84 | (54, 84) | `muse-tile-s283.png` | 1 | 0 | 07:48 |
| 287 | `tile-s287.png` | 108×96 | (54, 96) | `muse-tile-s287.png` | 1 | 0 | 16:61 |
| 288 | `tile-s288.png` | 108×96 | (54, 96) | `muse-tile-s288.png` | 2 | 0 | 16:62 |
| 289 | `tile-s289.png` | 108×84 | (54, 84) | `muse-tile-s289.png` | 3 | 0 | 13:52, 14:40, 16:63 |
| 290 | `tile-s290.png` | 108×96 | (54, 96) | `muse-tile-s290.png` | 138 | 0 | 12:46, 13:53, 14:41, 15:49, 16:64 |
| 291 | `tile-s291.png` | 108×96 | (54, 96) | `muse-tile-s291.png` | 62 | 0 | 13:54, 14:42, 15:50, 16:65 |
| 292 | `tile-s292.png` | 108×99 | (54, 99) | `muse-tile-s292.png` | 6 | 0 | 13:55, 14:43, 15:51 |
| 293 | `tile-s293.png` | 108×96 | (54, 96) | `muse-tile-s293.png` | 10 | 0 | 12:47, 13:56, 14:44, 15:52, 16:66 |
| 294 | `tile-s294.png` | 108×96 | (54, 96) | `muse-tile-s294.png` | 5 | 0 | 13:57, 14:45, 15:53 |
| 295 | `tile-s295.png` | 108×84 | (54, 84) | `muse-tile-s295.png` | 10 | 0 | 13:58, 14:46, 15:54 |
| 302 | `tile-s302.png` | 108×96 | (54, 96) | `muse-tile-s302.png` | 1 | 0 | 06:26 |
| 306 | `tile-s306.png` | 108×96 | (54, 96) | `muse-tile-s306.png` | 1 | 0 | 06:27 |
| 307 | `tile-s307.png` | 108×84 | (54, 84) | `muse-tile-s307.png` | 3 | 0 | 04:20, 06:28, 11:8 |
| 309 | `tile-s309.png` | 108×96 | (54, 96) | `muse-tile-s309.png` | 10 | 0 | 06:30, 10:58, 11:10 |
| 310 | `tile-s310.png` | 108×99 | (54, 99) | `muse-tile-s310.png` | 1 | 0 | 06:31 |
| 311 | `tile-s311.png` | 108×96 | (54, 96) | `muse-tile-s311.png` | 3 | 0 | 06:32, 11:11 |
| 355 | `tile-s355.png` | 108×87 | (54, 87) | `muse-tile-s355.png` | 34 | 0 | 02:39, 13:68, 14:54, 15:61, 16:75 |
| 356 | `tile-s356.png` | 108×87 | (54, 87) | `muse-tile-s356.png` | 17 | 0 | 02:40, 12:55, 13:69, 15:62, 16:76 |
| 357 | `tile-s357.png` | 108×84 | (54, 84) | `muse-tile-s357.png` | 12 | 0 | 12:56, 13:70, 16:77 |
| 358 | `tile-s358.png` | 108×84 | (54, 84) | `muse-tile-s358.png` | 6 | 0 | 13:71, 16:78 |
| 359 | `tile-s359.png` | 108×84 | (54, 84) | `muse-tile-s359.png` | 1 | 0 | 12:57 |
| 360 | `tile-s360.png` | 108×84 | (54, 84) | `muse-tile-s360.png` | 5 | 0 | 12:58, 16:79 |
| 361 | `tile-s361.png` | 108×87 | (54, 87) | `muse-tile-s361.png` | 6 | 0 | 02:41, 12:59, 16:80 |
| 389 | `tile-s389.png` | 108×87 | (54, 87) | `muse-tile-s389.png` | 4 | 0 | 02:42, 03:35 |
| 390 | `tile-s390.png` | 108×87 | (54, 87) | `muse-tile-s390.png` | 13 | 0 | 02:43, 03:36 |
| 392 | `tile-s392.png` | 108×84 | (54, 84) | `muse-tile-s392.png` | 3 | 0 | 02:45, 03:38 |
| 394 | `tile-s394.png` | 108×84 | (54, 84) | `muse-tile-s394.png` | 1 | 0 | 02:46 |
| 395 | `tile-s395.png` | 108×87 | (54, 87) | `muse-tile-s395.png` | 13 | 0 | 02:47, 03:39 |
| 424 | `tile-s424.png` | 108×87 | (54, 87) | `muse-tile-s424.png` | 26 | 0 | 13:89, 15:78, 16:104 |
| 425 | `tile-s425.png` | 108×87 | (54, 87) | `muse-tile-s425.png` | 8 | 0 | 13:90, 15:79, 16:105 |
| 426 | `tile-s426.png` | 108×84 | (54, 84) | `muse-tile-s426.png` | 1 | 0 | 16:106 |
| 429 | `tile-s429.png` | 108×84 | (54, 84) | `muse-tile-s429.png` | 2 | 0 | 16:107 |
| 430 | `tile-s430.png` | 108×87 | (54, 87) | `muse-tile-s430.png` | 4 | 0 | 15:80, 16:108 |
| 432 | `tile-s432.png` | 108×75 | (54, 75) | `muse-tile-s432.png` | 3 | 0 | 13:91 |
| 440 | `tile-s440.png` | 108×132 | (54, 132) | `muse-tile-s440.png` | 21 | 0 | 12:70, 13:92, 14:66, 15:81, 16:109 |
| 514 | `tile-s514.png` | 108×87 | (54, 87) | `muse-tile-s514.png` | 15 | 0 | 07:60, 09:48, 10:67 |
| 515 | `tile-s515.png` | 108×87 | (54, 87) | `muse-tile-s515.png` | 34 | 0 | 07:61, 08:44, 09:49, 10:68, 14:71 |
| 516 | `tile-s516.png` | 108×84 | (54, 84) | `muse-tile-s516.png` | 6 | 0 | 07:62, 08:45, 09:50, 10:69 |
| 517 | `tile-s517.png` | 108×84 | (54, 84) | `muse-tile-s517.png` | 3 | 0 | 08:46 |
| 519 | `tile-s519.png` | 108×84 | (54, 84) | `muse-tile-s519.png` | 1 | 0 | 09:51 |
| 521 | `tile-s521.png` | 108×75 | (54, 75) | `muse-tile-s521.png` | 30 | 0 | 07:63, 08:47, 09:52, 10:70 |
| 522 | `tile-s522.png` | 108×75 | (54, 75) | `muse-tile-s522.png` | 79 | 0 | 05:36, 07:64, 08:48, 09:53, 10:71 |
| 523 | `tile-s523.png` | 108×81 | (54, 81) | `muse-tile-s523.png` | 68 | 0 | 05:37, 07:65, 08:49, 09:54 |
| 524 | `tile-s524.png` | 108×132 | (54, 132) | `muse-tile-s524.png` | 19 | 0 | 05:38, 07:66, 08:50, 09:55, 10:72, 15:86 |
| 587 | `tile-s587.png` | 108×165 | (54, 165) | `muse-tile-s587.png` | 3 | 0 | 05:57, 07:88, 08:74 |
| 606 | `tile-s606.png` | 108×87 | (54, 90) | `muse-tile-s606.png` | 3 | 0 | 18:64, 19:71 |
| 607 | `tile-s607.png` | 108×90 | (54, 90) | `muse-tile-s607.png` | 8 | 0 | 17:70, 18:65, 19:72 |
| 608 | `tile-s608.png` | 108×87 | (54, 87) | `muse-tile-s608.png` | 2 | 0 | 18:66 |
| 609 | `tile-s609.png` | 108×87 | (54, 87) | `muse-tile-s609.png` | 4 | 0 | 18:67, 19:73 |
| 610 | `tile-s610.png` | 108×90 | (54, 90) | `muse-tile-s610.png` | 3 | 0 | 17:71, 19:74 |
| 611 | `tile-s611.png` | 108×135 | (54, 135) | `muse-tile-s611.png` | 14 | 0 | 11:38, 17:72, 18:68, 19:75 |

### Houses

| PAT ID | Classic PNG | Draw / delivery canvas | Anchor | Deliver as | Initial | Alternative | Map:local IDs |
| ---: | --- | ---: | --- | --- | ---: | ---: | --- |
| 574 | `tile-s574.png` | 108×96 | (54, 96) | `muse-tile-s574.png` | 87 | 0 | 04:35, 07:87, 08:73, 09:73, 10:82, 13:119 |
| 577 | `tile-s577.png` | 108×126 | (54, 126) | `muse-tile-s577.png` | 5 | 0 | 10:85 |
| 578 | `tile-s578.png` | 108×132 | (54, 132) | `muse-tile-s578.png` | 5 | 0 | 10:86 |
| 583 | `tile-s583.png` | 108×144 | (54, 144) | `muse-tile-s583.png` | 3 | 0 | 04:40, 14:76 |
| 584 | `tile-s584.png` | 108×135 | (54, 135) | `muse-tile-s584.png` | 3 | 0 | 04:41, 14:77 |
| 585 | `tile-s585.png` | 108×126 | (54, 126) | `muse-tile-s585.png` | 1 | 0 | 14:78 |
| 586 | `tile-s586.png` | 108×114 | (54, 114) | `muse-tile-s586.png` | 1 | 0 | 14:79 |
| 591 | `tile-s591.png` | 108×93 | (54, 93) | `muse-tile-s591.png` | 3 | 0 | 05:58, 07:89, 08:75 |
| 593 | `tile-s593.png` | 108×108 | (54, 108) | `muse-tile-s593.png` | 18 | 0 | 04:42, 07:90, 12:76, 16:133 |
| 594 | `tile-s594.png` | 108×108 | (54, 108) | `muse-tile-s594.png` | 3 | 0 | 13:120, 16:134 |
| 595 | `tile-s595.png` | 108×108 | (54, 108) | `muse-tile-s595.png` | 20 | 0 | 04:43, 06:58 |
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
| 725 | `tile-s725.png` | 108×78 | (54, 78) | `muse-tile-s725.png` | 0 | 87 | 04:52, 07:110, 08:95, 09:90, 10:103, 13:155 |
| 728 | `tile-s728.png` | 108×126 | (54, 126) | `muse-tile-s728.png` | 0 | 5 | 10:106 |
| 729 | `tile-s729.png` | 108×132 | (54, 132) | `muse-tile-s729.png` | 0 | 5 | 10:107 |
| 734 | `tile-s734.png` | 108×144 | (54, 144) | `muse-tile-s734.png` | 0 | 3 | 04:57, 14:95 |
| 735 | `tile-s735.png` | 108×120 | (54, 120) | `muse-tile-s735.png` | 0 | 3 | 04:58, 14:96 |
| 736 | `tile-s736.png` | 108×120 | (54, 120) | `muse-tile-s736.png` | 0 | 1 | 14:97 |
| 737 | `tile-s737.png` | 108×102 | (54, 102) | `muse-tile-s737.png` | 0 | 1 | 14:98 |
| 738 | `tile-s738.png` | 108×87 | (54, 87) | `muse-tile-s738.png` | 0 | 3 | 05:74, 07:111, 08:96 |
| 742 | `tile-s742.png` | 108×93 | (54, 93) | `muse-tile-s742.png` | 0 | 3 | 05:75, 07:112, 08:97 |
| 744 | `tile-s744.png` | 108×99 | (54, 99) | `muse-tile-s744.png` | 0 | 47 | 17:83, 19:91 |
| 745 | `tile-s745.png` | 108×99 | (54, 99) | `muse-tile-s745.png` | 0 | 5 | 17:84, 18:89 |
| 746 | `tile-s746.png` | 108×99 | (54, 99) | `muse-tile-s746.png` | 0 | 45 | 11:56, 18:90, 19:92 |
| 747 | `tile-s747.png` | 108×99 | (54, 99) | `muse-tile-s747.png` | 0 | 21 | 11:57, 18:91 |
| 748 | `tile-s748.png` | 108×147 | (54, 147) | `muse-tile-s748.png` | 0 | 2 | 17:85, 19:93 |
| 749 | `tile-s749.png` | 108×75 | (54, 75) | `muse-tile-s749.png` | 0 | 2 | 17:86, 19:94 |
| 750 | `tile-s750.png` | 108×99 | (54, 99) | `muse-tile-s750.png` | 0 | 47 | 11:58, 17:87, 19:95 |
| 751 | `tile-s751.png` | 108×99 | (54, 99) | `muse-tile-s751.png` | 0 | 18 | 11:59, 17:88, 19:96 |
| 808 | `tile-s808.png` | 108×90 | (54, 90) | `muse-tile-s808.png` | 0 | 5 | 10:124 |
| 809 | `tile-s809.png` | 108×84 | (54, 84) | `muse-tile-s809.png` | 0 | 5 | 10:125 |
| 814 | `tile-s814.png` | 108×123 | (54, 123) | `muse-tile-s814.png` | 0 | 3 | 04:69, 14:109 |
| 815 | `tile-s815.png` | 108×108 | (54, 108) | `muse-tile-s815.png` | 0 | 3 | 04:70, 14:110 |
| 816 | `tile-s816.png` | 108×90 | (54, 90) | `muse-tile-s816.png` | 0 | 1 | 14:111 |
| 817 | `tile-s817.png` | 108×93 | (54, 93) | `muse-tile-s817.png` | 0 | 1 | 14:112 |

### Walls / fences

| PAT ID | Classic PNG | Draw / delivery canvas | Anchor | Deliver as | Initial | Alternative | Map:local IDs |
| ---: | --- | ---: | --- | --- | ---: | ---: | --- |
| 362 | `tile-s362.png` | 108×75 | (54, 75) | `muse-tile-s362.png` | 48 | 0 | 12:60, 14:55, 15:63, 16:81 |
| 363 | `tile-s363.png` | 108×75 | (54, 75) | `muse-tile-s363.png` | 23 | 0 | 13:72, 14:56, 15:64, 16:82 |
| 364 | `tile-s364.png` | 108×81 | (54, 81) | `muse-tile-s364.png` | 35 | 0 | 14:57, 15:65, 16:83 |
| 365 | `tile-s365.png` | 108×66 | (54, 66) | `muse-tile-s365.png` | 12 | 0 | 13:73, 16:84 |
| 366 | `tile-s366.png` | 108×66 | (54, 66) | `muse-tile-s366.png` | 7 | 0 | 13:74, 16:85 |
| 368 | `tile-s368.png` | 108×69 | (54, 69) | `muse-tile-s368.png` | 1 | 0 | 13:75 |
| 371 | `tile-s371.png` | 108×90 | (54, 90) | `muse-tile-s371.png` | 8 | 0 | 13:76, 15:66, 16:86 |
| 372 | `tile-s372.png` | 108×90 | (54, 90) | `muse-tile-s372.png` | 16 | 0 | 13:77, 15:67, 16:87 |
| 373 | `tile-s373.png` | 108×90 | (54, 90) | `muse-tile-s373.png` | 37 | 0 | 12:61, 13:78, 14:58, 15:68, 16:88 |
| 374 | `tile-s374.png` | 108×90 | (54, 90) | `muse-tile-s374.png` | 77 | 0 | 12:62, 13:79, 14:59, 15:69, 16:89 |
| 375 | `tile-s375.png` | 108×90 | (54, 90) | `muse-tile-s375.png` | 6 | 0 | 13:80, 15:70, 16:90 |
| 376 | `tile-s376.png` | 108×90 | (54, 90) | `muse-tile-s376.png` | 9 | 0 | 13:81, 15:71, 16:91 |
| 377 | `tile-s377.png` | 108×90 | (54, 90) | `muse-tile-s377.png` | 68 | 0 | 12:63, 13:82, 14:60, 15:72, 16:92 |
| 378 | `tile-s378.png` | 108×90 | (54, 90) | `muse-tile-s378.png` | 15 | 0 | 12:64, 13:83, 15:73, 16:93 |
| 379 | `tile-s379.png` | 108×90 | (54, 90) | `muse-tile-s379.png` | 17 | 0 | 12:65, 13:84, 14:61, 15:74, 16:94 |
| 380 | `tile-s380.png` | 108×90 | (54, 90) | `muse-tile-s380.png` | 22 | 0 | 12:66, 14:62, 15:75, 16:95 |
| 381 | `tile-s381.png` | 108×90 | (54, 90) | `muse-tile-s381.png` | 18 | 0 | 12:67, 13:85, 14:63, 15:76, 16:96 |
| 382 | `tile-s382.png` | 108×78 | (54, 78) | `muse-tile-s382.png` | 27 | 0 | 12:68, 13:86, 14:64, 15:77, 16:97 |
| 383 | `tile-s383.png` | 108×96 | (54, 96) | `muse-tile-s383.png` | 17 | 0 | 13:87, 16:98 |
| 384 | `tile-s384.png` | 108×96 | (54, 96) | `muse-tile-s384.png` | 32 | 0 | 13:88, 14:65, 16:99 |
| 385 | `tile-s385.png` | 108×99 | (54, 99) | `muse-tile-s385.png` | 2 | 0 | 16:100 |
| 386 | `tile-s386.png` | 108×96 | (54, 96) | `muse-tile-s386.png` | 1 | 0 | 16:101 |
| 387 | `tile-s387.png` | 108×96 | (54, 96) | `muse-tile-s387.png` | 1 | 0 | 16:102 |
| 388 | `tile-s388.png` | 108×84 | (54, 84) | `muse-tile-s388.png` | 3 | 0 | 16:103 |
| 397 | `tile-s397.png` | 108×75 | (54, 75) | `muse-tile-s397.png` | 64 | 0 | 02:49, 03:41 |
| 409 | `tile-s409.png` | 108×90 | (54, 90) | `muse-tile-s409.png` | 20 | 0 | 02:57, 03:50 |
| 412 | `tile-s412.png` | 108×90 | (54, 90) | `muse-tile-s412.png` | 10 | 0 | 02:58, 03:51 |
| 433 | `tile-s433.png` | 108×81 | (54, 81) | `muse-tile-s433.png` | 16 | 0 | 12:69 |
| 442 | `tile-s442.png` | 108×90 | (54, 90) | `muse-tile-s442.png` | 1 | 0 | 16:110 |
| 443 | `tile-s443.png` | 108×90 | (54, 90) | `muse-tile-s443.png` | 7 | 0 | 13:93, 16:111 |
| 444 | `tile-s444.png` | 108×90 | (54, 90) | `muse-tile-s444.png` | 5 | 0 | 13:94 |
| 445 | `tile-s445.png` | 108×90 | (54, 90) | `muse-tile-s445.png` | 1 | 0 | 13:95 |
| 446 | `tile-s446.png` | 108×90 | (54, 90) | `muse-tile-s446.png` | 1 | 0 | 13:96 |
| 447 | `tile-s447.png` | 108×90 | (54, 90) | `muse-tile-s447.png` | 8 | 0 | 13:97 |
| 448 | `tile-s448.png` | 108×90 | (54, 90) | `muse-tile-s448.png` | 2 | 0 | 13:98 |
| 449 | `tile-s449.png` | 108×90 | (54, 90) | `muse-tile-s449.png` | 1 | 0 | 13:99 |
| 450 | `tile-s450.png` | 108×90 | (54, 90) | `muse-tile-s450.png` | 1 | 0 | 13:100 |
| 451 | `tile-s451.png` | 108×90 | (54, 90) | `muse-tile-s451.png` | 1 | 0 | 13:101 |
| 452 | `tile-s452.png` | 108×78 | (54, 78) | `muse-tile-s452.png` | 1 | 0 | 13:102 |
| 454 | `tile-s454.png` | 108×96 | (54, 96) | `muse-tile-s454.png` | 3 | 0 | 16:112 |
| 477 | `tile-s477.png` | 108×57 | (54, 57) | `muse-tile-s477.png` | 3 | 0 | 06:40 |
| 525 | `tile-s525.png` | 108×66 | (54, 66) | `muse-tile-s525.png` | 17 | 0 | 05:39, 07:67, 08:51 |
| 526 | `tile-s526.png` | 108×66 | (54, 66) | `muse-tile-s526.png` | 83 | 0 | 05:40, 07:68, 08:52, 09:56, 16:117 |
| 527 | `tile-s527.png` | 108×66 | (54, 66) | `muse-tile-s527.png` | 111 | 0 | 05:41, 07:69, 08:53, 09:57, 10:73, 13:107, 16:118 |
| 528 | `tile-s528.png` | 108×69 | (54, 69) | `muse-tile-s528.png` | 8 | 0 | 05:42, 16:119 |
| 529 | `tile-s529.png` | 108×69 | (54, 69) | `muse-tile-s529.png` | 9 | 0 | 05:43, 08:54, 09:58 |
| 530 | `tile-s530.png` | 108×57 | (54, 57) | `muse-tile-s530.png` | 12 | 0 | 05:44, 07:70, 08:55, 09:59 |
| 531 | `tile-s531.png` | 108×90 | (54, 90) | `muse-tile-s531.png` | 4 | 0 | 07:71, 09:60 |
| 532 | `tile-s532.png` | 108×90 | (54, 90) | `muse-tile-s532.png` | 12 | 0 | 07:72, 09:61, 16:120 |
| 533 | `tile-s533.png` | 108×90 | (54, 90) | `muse-tile-s533.png` | 41 | 0 | 05:45, 07:73, 08:56, 09:62, 16:121 |
| 534 | `tile-s534.png` | 108×90 | (54, 90) | `muse-tile-s534.png` | 53 | 0 | 05:46, 07:74, 08:57, 09:63, 10:74, 16:122 |
| 535 | `tile-s535.png` | 108×90 | (54, 90) | `muse-tile-s535.png` | 4 | 0 | 08:58, 13:108, 16:123 |
| 536 | `tile-s536.png` | 108×90 | (54, 90) | `muse-tile-s536.png` | 2 | 0 | 08:59, 16:124 |
| 537 | `tile-s537.png` | 108×90 | (54, 90) | `muse-tile-s537.png` | 43 | 0 | 07:75, 08:60, 09:64, 10:75 |
| 538 | `tile-s538.png` | 108×90 | (54, 90) | `muse-tile-s538.png` | 5 | 0 | 08:61, 13:109 |
| 539 | `tile-s539.png` | 108×90 | (54, 90) | `muse-tile-s539.png` | 15 | 0 | 05:47, 07:76, 08:62, 10:76, 13:110, 14:72, 16:125 |
| 540 | `tile-s540.png` | 108×90 | (54, 90) | `muse-tile-s540.png` | 7 | 0 | 07:77, 08:63, 09:65, 10:77 |
| 541 | `tile-s541.png` | 108×90 | (54, 90) | `muse-tile-s541.png` | 9 | 0 | 07:78, 08:64, 10:78, 13:111, 14:73, 16:126 |
| 542 | `tile-s542.png` | 108×78 | (54, 78) | `muse-tile-s542.png` | 10 | 0 | 07:79, 08:65, 09:66, 10:79, 13:112 |
| 543 | `tile-s543.png` | 108×96 | (54, 96) | `muse-tile-s543.png` | 2 | 0 | 16:127 |
| 544 | `tile-s544.png` | 108×96 | (54, 96) | `muse-tile-s544.png` | 8 | 0 | 09:67, 16:128 |
| 551 | `tile-s551.png` | 108×93 | (54, 93) | `muse-tile-s551.png` | 38 | 0 | 11:24, 18:48 |
| 552 | `tile-s552.png` | 108×93 | (54, 93) | `muse-tile-s552.png` | 15 | 0 | 11:25, 18:49, 19:55 |
| 553 | `tile-s553.png` | 108×93 | (54, 93) | `muse-tile-s553.png` | 4 | 0 | 11:26, 18:50, 19:56 |
| 554 | `tile-s554.png` | 108×93 | (54, 93) | `muse-tile-s554.png` | 4 | 0 | 11:27, 18:51, 19:57 |
| 555 | `tile-s555.png` | 108×93 | (54, 93) | `muse-tile-s555.png` | 62 | 0 | 11:28, 17:59, 18:52, 19:58 |
| 556 | `tile-s556.png` | 108×93 | (54, 93) | `muse-tile-s556.png` | 18 | 0 | 17:60, 19:59 |
| 557 | `tile-s557.png` | 108×93 | (54, 93) | `muse-tile-s557.png` | 6 | 0 | 11:29, 18:53, 19:60 |
| 558 | `tile-s558.png` | 108×93 | (54, 93) | `muse-tile-s558.png` | 2 | 0 | 11:30, 18:54 |
| 559 | `tile-s559.png` | 108×93 | (54, 93) | `muse-tile-s559.png` | 3 | 0 | 11:31, 18:55 |
| 560 | `tile-s560.png` | 108×81 | (54, 81) | `muse-tile-s560.png` | 4 | 0 | 11:32, 18:56, 19:61 |
| 561 | `tile-s561.png` | 108×96 | (54, 96) | `muse-tile-s561.png` | 4 | 0 | 18:57 |
| 562 | `tile-s562.png` | 108×96 | (54, 96) | `muse-tile-s562.png` | 17 | 0 | 11:33, 17:61, 18:58, 19:62 |
| 564 | `tile-s564.png` | 108×99 | (54, 99) | `muse-tile-s564.png` | 1 | 0 | 18:59 |
| 566 | `tile-s566.png` | 108×87 | (54, 87) | `muse-tile-s566.png` | 1 | 0 | 18:60 |
| 616 | `tile-s616.png` | 108×72 | (54, 72) | `muse-tile-s616.png` | 0 | 8 | 13:121, 15:91, 16:135 |
| 617 | `tile-s617.png` | 108×66 | (54, 66) | `muse-tile-s617.png` | 0 | 16 | 13:122, 15:92, 16:136 |
| 618 | `tile-s618.png` | 108×69 | (54, 69) | `muse-tile-s618.png` | 0 | 114 | 12:77, 13:123, 14:80, 15:93, 16:137 |
| 619 | `tile-s619.png` | 108×60 | (54, 60) | `muse-tile-s619.png` | 0 | 6 | 13:124, 15:94, 16:138 |
| 620 | `tile-s620.png` | 108×66 | (54, 66) | `muse-tile-s620.png` | 0 | 9 | 13:125, 15:95, 16:139 |
| 621 | `tile-s621.png` | 108×60 | (54, 60) | `muse-tile-s621.png` | 0 | 83 | 12:78, 13:126, 14:81, 15:96, 16:140 |
| 622 | `tile-s622.png` | 108×69 | (54, 69) | `muse-tile-s622.png` | 0 | 17 | 12:79, 13:127, 14:82, 15:97, 16:141 |
| 623 | `tile-s623.png` | 108×69 | (54, 69) | `muse-tile-s623.png` | 0 | 22 | 12:80, 14:83, 15:98, 16:142 |
| 624 | `tile-s624.png` | 108×66 | (54, 66) | `muse-tile-s624.png` | 0 | 18 | 12:81, 13:128, 14:84, 15:99, 16:143 |
| 625 | `tile-s625.png` | 108×57 | (54, 57) | `muse-tile-s625.png` | 0 | 27 | 12:82, 13:129, 14:85, 15:100, 16:144 |
| 626 | `tile-s626.png` | 108×96 | (54, 96) | `muse-tile-s626.png` | 0 | 17 | 13:130, 16:145 |
| 627 | `tile-s627.png` | 108×96 | (54, 96) | `muse-tile-s627.png` | 0 | 32 | 13:131, 14:86, 16:146 |
| 628 | `tile-s628.png` | 108×99 | (54, 99) | `muse-tile-s628.png` | 0 | 2 | 16:147 |
| 629 | `tile-s629.png` | 108×96 | (54, 96) | `muse-tile-s629.png` | 0 | 1 | 16:148 |
| 630 | `tile-s630.png` | 108×96 | (54, 96) | `muse-tile-s630.png` | 0 | 1 | 16:149 |
| 631 | `tile-s631.png` | 108×84 | (54, 84) | `muse-tile-s631.png` | 0 | 3 | 16:150 |
| 649 | `tile-s649.png` | 108×66 | (54, 66) | `muse-tile-s649.png` | 0 | 1 | 16:151 |
| 650 | `tile-s650.png` | 108×69 | (54, 69) | `muse-tile-s650.png` | 0 | 12 | 13:132, 16:152 |
| 651 | `tile-s651.png` | 108×60 | (54, 60) | `muse-tile-s651.png` | 0 | 1 | 13:133 |
| 652 | `tile-s652.png` | 108×66 | (54, 66) | `muse-tile-s652.png` | 0 | 1 | 13:134 |
| 653 | `tile-s653.png` | 108×60 | (54, 60) | `muse-tile-s653.png` | 0 | 10 | 13:135 |
| 654 | `tile-s654.png` | 108×69 | (54, 69) | `muse-tile-s654.png` | 0 | 1 | 13:136 |
| 655 | `tile-s655.png` | 108×69 | (54, 69) | `muse-tile-s655.png` | 0 | 1 | 13:137 |
| 656 | `tile-s656.png` | 108×66 | (54, 66) | `muse-tile-s656.png` | 0 | 1 | 13:138 |
| 657 | `tile-s657.png` | 108×57 | (54, 57) | `muse-tile-s657.png` | 0 | 1 | 13:139 |
| 659 | `tile-s659.png` | 108×96 | (54, 96) | `muse-tile-s659.png` | 0 | 3 | 16:153 |
| 686 | `tile-s686.png` | 108×72 | (54, 72) | `muse-tile-s686.png` | 0 | 4 | 07:95, 09:78 |
| 687 | `tile-s687.png` | 108×66 | (54, 66) | `muse-tile-s687.png` | 0 | 12 | 07:96, 09:79, 16:158 |
| 688 | `tile-s688.png` | 108×69 | (54, 69) | `muse-tile-s688.png` | 0 | 94 | 05:63, 07:97, 08:80, 09:80, 10:95, 16:159 |
| 689 | `tile-s689.png` | 108×60 | (54, 60) | `muse-tile-s689.png` | 0 | 4 | 08:81, 13:144, 16:160 |
| 690 | `tile-s690.png` | 108×66 | (54, 66) | `muse-tile-s690.png` | 0 | 2 | 08:82, 16:161 |
| 691 | `tile-s691.png` | 108×60 | (54, 60) | `muse-tile-s691.png` | 0 | 48 | 07:98, 08:83, 09:81, 10:96, 13:145 |
| 692 | `tile-s692.png` | 108×69 | (54, 69) | `muse-tile-s692.png` | 0 | 15 | 05:64, 07:99, 08:84, 10:97, 13:146, 14:91, 16:162 |
| 693 | `tile-s693.png` | 108×69 | (54, 69) | `muse-tile-s693.png` | 0 | 7 | 07:100, 08:85, 09:82, 10:98 |
| 694 | `tile-s694.png` | 108×66 | (54, 66) | `muse-tile-s694.png` | 0 | 9 | 07:101, 08:86, 10:99, 13:147, 14:92, 16:163 |
| 695 | `tile-s695.png` | 108×57 | (54, 57) | `muse-tile-s695.png` | 0 | 10 | 07:102, 08:87, 09:83, 10:100, 13:148 |
| 696 | `tile-s696.png` | 108×96 | (54, 96) | `muse-tile-s696.png` | 0 | 2 | 16:164 |
| 697 | `tile-s697.png` | 108×96 | (54, 96) | `muse-tile-s697.png` | 0 | 8 | 09:84, 16:165 |
| 704 | `tile-s704.png` | 108×72 | (54, 72) | `muse-tile-s704.png` | 0 | 53 | 11:47, 18:77, 19:84 |
| 705 | `tile-s705.png` | 108×63 | (54, 63) | `muse-tile-s705.png` | 0 | 4 | 11:48, 18:78, 19:85 |
| 706 | `tile-s706.png` | 108×69 | (54, 69) | `muse-tile-s706.png` | 0 | 4 | 11:49, 18:79, 19:86 |
| 707 | `tile-s707.png` | 108×63 | (54, 63) | `muse-tile-s707.png` | 0 | 80 | 11:50, 17:81, 18:80, 19:87 |
| 708 | `tile-s708.png` | 108×72 | (54, 72) | `muse-tile-s708.png` | 0 | 6 | 11:51, 18:81, 19:88 |
| 709 | `tile-s709.png` | 108×72 | (54, 72) | `muse-tile-s709.png` | 0 | 2 | 11:52, 18:82 |
| 710 | `tile-s710.png` | 108×69 | (54, 69) | `muse-tile-s710.png` | 0 | 3 | 11:53, 18:83 |
| 711 | `tile-s711.png` | 108×57 | (54, 57) | `muse-tile-s711.png` | 0 | 4 | 11:54, 18:84, 19:89 |
| 712 | `tile-s712.png` | 108×96 | (54, 96) | `muse-tile-s712.png` | 0 | 4 | 18:85 |
| 713 | `tile-s713.png` | 108×96 | (54, 96) | `muse-tile-s713.png` | 0 | 17 | 11:55, 17:82, 18:86, 19:90 |
| 715 | `tile-s715.png` | 108×99 | (54, 99) | `muse-tile-s715.png` | 0 | 1 | 18:87 |
| 717 | `tile-s717.png` | 108×87 | (54, 87) | `muse-tile-s717.png` | 0 | 1 | 18:88 |
| 764 | `tile-s764.png` | 108×93 | (54, 93) | `muse-tile-s764.png` | 0 | 17 | 13:162, 16:176 |
| 765 | `tile-s765.png` | 108×90 | (54, 90) | `muse-tile-s765.png` | 0 | 32 | 13:163, 14:104, 16:177 |
| 766 | `tile-s766.png` | 108×96 | (54, 96) | `muse-tile-s766.png` | 0 | 2 | 16:178 |
| 767 | `tile-s767.png` | 108×96 | (54, 96) | `muse-tile-s767.png` | 0 | 1 | 16:179 |
| 768 | `tile-s768.png` | 108×93 | (54, 93) | `muse-tile-s768.png` | 0 | 1 | 16:180 |
| 769 | `tile-s769.png` | 108×81 | (54, 81) | `muse-tile-s769.png` | 0 | 3 | 16:181 |
| 777 | `tile-s777.png` | 108×90 | (54, 90) | `muse-tile-s777.png` | 0 | 3 | 16:182 |
| 794 | `tile-s794.png` | 108×93 | (54, 93) | `muse-tile-s794.png` | 0 | 2 | 16:187 |
| 795 | `tile-s795.png` | 108×90 | (54, 90) | `muse-tile-s795.png` | 0 | 8 | 09:101, 16:188 |
| 800 | `tile-s800.png` | 108×93 | (54, 93) | `muse-tile-s800.png` | 0 | 4 | 18:96 |
| 801 | `tile-s801.png` | 108×90 | (54, 90) | `muse-tile-s801.png` | 0 | 17 | 11:64, 17:93, 18:97, 19:101 |
| 803 | `tile-s803.png` | 108×96 | (54, 96) | `muse-tile-s803.png` | 0 | 1 | 18:98 |
| 805 | `tile-s805.png` | 108×84 | (54, 84) | `muse-tile-s805.png` | 0 | 1 | 18:99 |

### Trees

| PAT ID | Classic PNG | Draw / delivery canvas | Anchor | Deliver as | Initial | Alternative | Map:local IDs |
| ---: | --- | ---: | --- | --- | ---: | ---: | --- |
| 343 | `tile-s343.png` | 108×117 | (54, 117) | `muse-tile-s343.png` | 4 | 0 | 02:33 |
| 345 | `tile-s345.png` | 108×117 | (54, 117) | `muse-tile-s345.png` | 11 | 0 | 02:35 |
| 347 | `tile-s347.png` | 108×141 | (54, 141) | `muse-tile-s347.png` | 40 | 0 | 02:37, 03:33 |
| 348 | `tile-s348.png` | 108×141 | (54, 141) | `muse-tile-s348.png` | 37 | 0 | 02:38, 03:34 |
| 349 | `tile-s349.png` | 108×111 | (54, 111) | `muse-tile-s349.png` | 17 | 0 | 11:16, 17:49, 18:38, 19:45 |
| 350 | `tile-s350.png` | 108×108 | (54, 108) | `muse-tile-s350.png` | 16 | 0 | 17:50, 18:39, 19:46 |
| 351 | `tile-s351.png` | 108×96 | (54, 96) | `muse-tile-s351.png` | 26 | 0 | 17:51, 18:40, 19:47 |
| 352 | `tile-s352.png` | 108×153 | (54, 153) | `muse-tile-s352.png` | 288 | 0 | 11:17, 17:52, 18:41, 19:48 |
| 353 | `tile-s353.png` | 108×132 | (54, 132) | `muse-tile-s353.png` | 661 | 0 | 11:18, 17:53, 18:42, 19:49 |
| 354 | `tile-s354.png` | 108×132 | (54, 132) | `muse-tile-s354.png` | 22 | 0 | 11:19, 17:54, 18:43, 19:50 |
| 612 | `tile-s612.png` | 108×75 | (54, 75) | `muse-tile-s612.png` | 0 | 17 | 11:39, 17:73, 18:69, 19:76 |
| 613 | `tile-s613.png` | 108×105 | (54, 105) | `muse-tile-s613.png` | 43 | 288 | 11:40, 17:74, 18:70, 19:77 |
| 614 | `tile-s614.png` | 108×87 | (54, 87) | `muse-tile-s614.png` | 27 | 661 | 11:41, 17:75, 18:71, 19:78 |
| 615 | `tile-s615.png` | 108×90 | (54, 90) | `muse-tile-s615.png` | 4 | 22 | 11:42, 17:76, 18:72, 19:79 |
| 900 | `tile-s900.png` | 108×57 | (54, 57) | `muse-tile-s900.png` | 0 | 1303 | 04:84, 05:107, 06:106, 07:141, 08:125, 09:116, 10:148, 12:107, 13:190, 14:127, 15:131, 16:208, 20:121 |
| 901 | `tile-s901.png` | 108×57 | (54, 57) | `muse-tile-s901.png` | 0 | 317 | 05:108, 06:107, 07:142, 08:126, 09:117, 10:149, 12:108, 13:191, 14:128, 15:132, 16:209, 20:122 |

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
| 43 | `tile-s43.png` | 108×57 | (54, 57) | `muse-tile-s43.png` | 32 | 0 | 17:10, 18:8, 19:11 |
| 44 | `tile-s44.png` | 108×57 | (54, 57) | `muse-tile-s44.png` | 543 | 0 | 17:11, 18:9, 19:12 |
| 45 | `tile-s45.png` | 108×57 | (54, 57) | `muse-tile-s45.png` | 998 | 0 | 11:5, 17:12, 18:10, 19:13 |
| 159 | `tile-s159.png` | 108×57 | (54, 57) | `muse-tile-s159.png` | 2 | 0 | 02:14 |
| 161 | `tile-16.png` | 108×57 | (54, 57) | `muse-tile-16.png` | 11 | 0 | 01:16, 02:15, 03:13 |
| 162 | `tile-17.png` | 108×57 | (54, 57) | `muse-tile-17.png` | 13 | 0 | 01:17, 02:16, 03:14 |
| 165 | `tile-s165.png` | 108×57 | (54, 57) | `muse-tile-s165.png` | 8 | 0 | 07:31, 08:24 |
| 166 | `tile-s166.png` | 108×57 | (54, 57) | `muse-tile-s166.png` | 8 | 0 | 07:32, 08:25 |
| 167 | `tile-s167.png` | 108×57 | (54, 57) | `muse-tile-s167.png` | 8 | 0 | 07:33, 08:26 |
| 168 | `tile-s168.png` | 108×57 | (54, 57) | `muse-tile-s168.png` | 8 | 0 | 07:34, 08:27 |
| 169 | `tile-s169.png` | 108×57 | (54, 57) | `muse-tile-s169.png` | 8 | 0 | 07:35, 08:28 |
| 170 | `tile-s170.png` | 108×57 | (54, 57) | `muse-tile-s170.png` | 8 | 0 | 07:36, 08:29 |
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
| 259 | `tile-19.png` | 108×57 | (54, 57) | `muse-tile-19.png` | 52 | 0 | 01:19, 02:18, 03:16, 04:19, 07:40, 08:30 |
| 260 | `tile-s260.png` | 108×57 | (54, 57) | `muse-tile-s260.png` | 8 | 0 | 07:41, 08:31 |
| 261 | `tile-s261.png` | 108×57 | (54, 57) | `muse-tile-s261.png` | 9 | 0 | 02:19, 07:42, 08:32 |
| 262 | `tile-20.png` | 108×57 | (54, 57) | `muse-tile-20.png` | 15 | 0 | 01:20, 02:20, 03:17 |
| 819 | `tile-79.png` | 108×57 | (54, 57) | `muse-tile-79.png` | 0 | 17 | 01:79, 02:83, 03:76 |
| 821 | `tile-81.png` | 108×57 | (54, 57) | `muse-tile-81.png` | 0 | 32 | 01:81, 02:85, 03:78 |
| 824 | `tile-83.png` | 108×57 | (54, 57) | `muse-tile-83.png` | 0 | 31 | 01:83, 02:86, 03:80 |

## Other sprite fallbacks

All gameplay tank headings and tiers, enemy classes, projectiles, explosion frames, both HQ colors, and all item sprite slots have Neon bindings. Classic menu backdrops, HUD primitives, terrain fill colors and procedural effects are shared with Neon and are outside this supplementary terrain batch.
