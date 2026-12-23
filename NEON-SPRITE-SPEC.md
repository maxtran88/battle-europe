# Neon Strike sprite specification for Muse

This is a reskin specification for the two Battle Europe campaign opening maps. Dimensions are **width × height in pixels**. The listed draw sizes are gameplay sprite rectangles on the **1600×1200** design canvas before co-op zoom or browser scaling.

## 1. Shared sprite standard

- **One ground cell** is a **108×54 px** isometric diamond at draw scale, or **36×18** in manifest units. Screen east is right and screen south is down. From the cell center, the exact nominal diamond vertices are top `(0, −27)`, right `(+54, 0)`, bottom `(0, +27)`, and left `(−54, 0)`. The ground fill extends each edge by 1 px in the renderer. Use the nominal diamond for drawing references.
- **Tile anchor** is the bottom tip of that diamond. Draw calls pass `bottomY = cellCenterY + 27`. Express artist anchors from the top left of the delivered canvas, with x right and y down. For the six full-tile fallback props the exact anchor is `(54, H)` in continuous canvas coordinates. It sits on the bottom edge of the canvas. With that anchor, the nominal diamond vertices on the source canvas are top `(54, H−54)`, right `(108, H−27)`, bottom `(54, H)`, left `(0, H−27)`. There is no extra padding below the bottom tip. The renderer uses the same Classic tile metadata and depth order for both themes.
- **Source size versus draw size.** In `neon.js`, `art(name,w,h,anchor,left,flip)` stores native units. The default fractions are `anchor=1` and `left=0.5`; these are multiplied by `h` and `w` respectively. In `main.js`, `drawSprite` calculates `drawWidth=3*w`, `drawHeight=3*h`, and places the top left at `(cellCenterX−3*left, bottomY−3*anchor)`. Without an explicit anchor, it uses the sprite bottom. It stretches the full PNG into this rectangle unless an explicit source crop is provided. It can mirror selected props around the world x anchor. Older source PNGs can be larger than their draw rectangles. The per-sprite **delivery canvases** below are a handoff choice at final draw resolution, so the keyed versions can use the same dimensions. Co-op applies its camera scale afterward.
- **Delivery and chroma key.** Deliver one RGB or RGBA PNG per sprite, with a lossless solid **#FF00FF** background. Keep RGB magenta outside the silhouette, including between fence slats. Avoid pink spill, shadows against the matte, or magenta guide marks. Colored emissions within the sprite are fine; give key-sensitive edges a visible color separation from the matte. Runtime uses transparent PNGs after keying. It does not remove magenta. Copy the specified canvas and anchor even when the visible figure is narrower than the tile; transparent or magenta side/top padding is expected. Keep trunks, fence feet and props on their listed ground contact, and trim or key within the declared canvas. If cropping a source for processing, update the anchor and muzzle by the crop offset and retain the declared final canvas. Avoid painted grid lines, sky, labels, and metallic/checkerboard ground.
- **Names.** Use the filenames in the redraw tables. Put keyed sprites under `BattleEurope/remake-prototype/assets/neon/`. Map terrain art by the global PAT sprite ID, since local map tile IDs can differ. Existing imported vehicle names are `muse-{azure|crimson}-tier{2..5}-{se|sw|nw|ne}.png` and `muse-{azure|crimson}-enemy{2..4}-{se|sw|nw|ne}.png`. Legacy Neon assets use underscore separators; the integrated tables record the exact current filenames. Classic vehicle suffixes are `0=SE`, `1=SW`, `2=NW`, `3=NE`. BE upgrade 0 is Neon source tier 1. BE upgrades 1–4 are Neon source tiers 2–5.
- **Facing and muzzle.** The projected heading axes are SE `(1,+0.5)`, SW `(−1,+0.5)`, NW `(−1,−0.5)`, NE `(1,−0.5)`. Align the tread axis and the main barrel to the named heading and keep the whole muzzle inside the canvas. Provide the **center of the muzzle opening** as `(x,y)` from the delivered sprite's top left, in PNG pixels. The `museVehicle` helper converts exact-draw muzzle pixels to native units with `pixel/3`. With a centered tank, `tankMuzzle` calculates the visual displacement from the entity center as `dx=3*(muzzleX−w/2)`, `dy=27+3*(muzzleY−(anchor||h))`, in draw pixels. The renderer uses this for the shot head and flash; gameplay offsets and collisions live in the game logic. For a mirrored bitmap measured in pixel indices, mirror the muzzle with `x'=W−1−x`; if the opposite canvas dimensions differ, scale the mirrored coordinates to the destination canvas. For a multi-barrel tank, identify one primary firing muzzle. Bomber art has no firing muzzle requirement.

**UNVERIFIED in code:** Props have no authored rail joints, rail lengths, trunk positions or water polygons in the manifest. The geometry notes below come from the Classic raster references. Approximate fence coordinates are alignment guides in draw pixels. The listed canvas dimensions, map bindings, and runtime anchors are exact. Exact future palette choices and matte edge tolerance are art/export decisions.

## 2. Redraw set

The set contains **19 unique slots**: the six original fallback props, 11 additional standing tree slots, and two additional damaged-tree slots. `tile-33` is in both the six-prop list and the tree list and needs just one PNG.

### Six remaining Classic fallback props

The Classic reference PNGs are in `BattleEurope/remake-prototype/assets/`. All six currently use those PNGs. Draw each on its **delivery canvas**, one sprite on solid magenta. All six are one **108×54** ground-cell footprint. For the fence measurements, arm directions run outward from the junction; lengths below are **horizontal screen runs**, which makes comparisons to the 2:1 projection straightforward.

| Opening map • local tile / PAT ID | Classic reference PNG • pixel dimensions | Exact draw / delivery canvas | Anchor | Delivery filename | Geometry to match and rejected Muse cell |
| --- | --- | --- | --- | --- | --- |
| Azure • 33 / 342 | `tile-33.png` • 108×108 | 108×108 | (54, 108) | `muse-tile-33.png` | Preserve the water wedge on the far/back-right (NE) edge, from the back tip toward the right tip. The Classic blue pixels span x=33–107, y=51–89 with the middle partly occluded by trunks. Keep the left/SW edge and the front tip dry. Replace the coconut canopy with purple pines or cyber trees, rooted on the same dry bank. **Props R1C6** adds a separate water patch on the left. |
| Azure • 38 / 398 | `tile-38.png` • 108×81 | 108×81 | (54, 81) | `muse-tile-38.png` | Dry tan diamond. Match the narrow upright broken fence/debris panel along SW–NE. The open lattice rises toward the right, with a left post around x=24 and right post around x=81 (about 57 px of horizontal run). Left high rail is around y=24–30; the right high post reaches the canvas top. Keep holes/open air, damaged fragments and a shallow footprint. **Props R2C3** is a bulky vertical rubble stack with a blue water patch. |
| Azure • 43 / 403 | `tile-43.png` • 108×69 | 108×69 | (54, 69) | `muse-tile-43.png` | Left-offset two-arm corner with an open right half of the diamond. From the joint near (51,20), the long arm runs NW to around (16,3), about 35 px; the short arm runs SW to around (28,31), about 23 px. Match the left-biased feet on dry tan ground. **Props R2C5** is a centered, symmetric front V. |
| Azure • 44 / 404 | `tile-44.png` • 108×57 | 108×57 | (54, 57) | `muse-tile-44.png` | Centered low rear corner. From the rear joint near (54,9), the arms run toward SW and SE to around (27,22) and (81,22), about 27 px each. The front tip stays open, with the arms visibly branching toward the viewer. **Props R2C6** uses a front-facing V with NW and NE arms. |
| Azure • 45 / 405 | `tile-45.png` • 108×66 | 108×66 | (54, 66) | `muse-tile-45.png` | Right-offset two-arm corner with an open left half of the diamond. From the joint near (50,20), the long arm runs NE to around (86,3), about 36 px; the short arm runs SE to around (73,32), about 23 px. Keep the feet on the right side of the dry tan diamond. **Props R3C1** is a centered, symmetric V. |
| Crimson • 40 / 478 | `tile-s478.png` • 108×66 | 108×66 | (54, 66) | `muse-tile-s478.png` | Right-offset two-arm corner on Crimson brown cobbles. Match the same stepped right-hand profile as tile-45: joint near (50,20), NE long arm ≈36 px and SE short arm ≈23 px of horizontal run. Keep the left cobblestone area open and match Classic dark ground. **Props R3C3** is a straight single panel with a red platform, missing the short return. |

### Every standing or damaged palm/tree slot in either opening map

The counts are initial placements, or the number of trees that can transition into a standing damaged sprite. Each count covers the entire map. The six-prop batch includes the additional trees in this table.

Keep the **existing purple synthwave pine/cyber tree look** as the color, silhouette, and scale reference, using `pine.png` and `pine-wide.png` under `assets/neon/`. Use layered conifer branches, dark purple trunks, restrained cyan/magenta emissive details and matching purple shadows. **No coconut palms, palm fronds or tropical crowns**, including at water edges. On shore cells, preserve the Classic water edge and keep the land silhouette/diamond contact. On prop-only cells, preserve the current narrower art rectangle and exact anchor over the underlying **108×54** tile. On damaged tree slots use a short broken conifer trunk with split branches; retain the existing height, footprint and dry ground.

The **draw size doubles as the exact per-slot delivery canvas**, one sprite on magenta. The anchor is the draw-space point measured from its top left. Shared current textures still get explicit per-slot delivery names so each footprint and silhouette can be reviewed separately.

| Opening map • local tile / PAT ID | Classic reference | Current source • source PNG size | Current draw / delivery canvas | Footprint • anchor | Deliver as | Redraw notes • placements |
| --- | --- | --- | --- | --- | --- | --- |
| Azure • 28 / 336 | `tile-28.png` | `neon/muse-tile-28.png` • 108×126 | 108×126 | 108×54 • (54, 126) | `muse-tile-28.png` | Water at the right tip. **6** |
| Azure • 29 / 337 | `tile-29.png` | `neon/muse-tile-29.png` • 108×123 | 108×123 | 108×54 • (54, 123) | `muse-tile-29.png` | Water along the front-right/SE edge. **8** |
| Azure • 30 / 338 | `tile-30.png` | `neon/muse-tile-30.png` • 108×126 | 108×126 | 108×54 • (54, 126) | `muse-tile-30.png` | Water at the front/bottom tip. **6** |
| Azure • 31 / 339 | `tile-31.png` | `neon/muse-tile-31.png` • 108×114 | 108×114 | 108×54 • (54, 114) | `muse-tile-31.png` | Water along the front-left/SW edge. **9** |
| Azure • 32 / 340 | `tile-32.png` | `neon/muse-tile-32.png` • 108×117 | 108×117 | 108×54 • (54, 117) | `muse-tile-32.png` | Water at the left tip. **3** |
| Azure • 33 / 342 | `tile-33.png` | `tile-33.png` • 108×108 | 108×108 | 108×54 • (54, 108) | `muse-tile-33.png` | Water along the back-right/NE edge. Same slot as the six-prop table. **11** |
| Azure • 34 / 344 | `tile-34.png` | `neon/pine.png` • 174×210 | 90×117 | 108×54 • (45, 113.49) | `muse-tile-34.png` | Dry land; regular-height narrow purple pine. **26** |
| Azure • 35 / 346 | `tile-35.png` | `neon/pine.png` • 174×210 | 90×117 | 108×54 • (45, 113.49) | `muse-tile-35.png` | Dry land; regular-height narrow purple pine. **69** |
| Crimson • 88 / 752 | `tile-s752.png` | `neon/pine.png` • 174×210 | 90×117 | 108×54 • (45, 113.49) | `muse-tile-s752.png` | Dry grass; regular-height narrow purple pine. **58** |
| Crimson • 89 / 753 | `tile-s753.png` | `neon/pine.png` • 174×210 | 90×117 | 108×54 • (45, 113.49) | `muse-tile-s753.png` | Dry grass; regular-height narrow purple pine. **19** |
| Crimson • 90 / 754 | `tile-s754.png` | `neon/pine-wide.png` • 198×346 | 96×132 | 108×54 • (45.6, 129.36) | `muse-tile-s754.png` | Dry grass; tall, broad cyber conifer; retain the current wide silhouette. **5** |
| Crimson • 91 / 755 | `tile-s755.png` | `neon/pine-wide.png` • 198×346 | 96×132 | 108×54 • (45.6, 129.36) | `muse-tile-s755.png` | Dry grass; tall, broad cyber conifer; retain the current wide silhouette. **10** |
| Crimson • 92 / 756 | `tile-s756.png` | `tile-s756.png` • 108×123 | 108×123 | 108×54 • (54, 123) | `muse-tile-s756.png` | Damage state of tile-s754; dry grass, taller snapped trunk and sparse purple branches. **5** possible damaged placements |
| Crimson • 93 / 757 | `tile-s757.png` | `tile-s757.png` • 108×99 | 108×99 | 108×54 • (54, 99) | `muse-tile-s757.png` | Damage state of tile-s755; dry grass, lower snapped trunk and sparse purple branches. **10** possible damaged placements |

**Ground-only tree aftermath** is recorded here for completeness. These are craters, debris, or low stump patches with no standing canopy. They retain their ground and water geometry and are outside this 19-sprite redraw.

| Opening map | Classic PNG / PAT IDs in corresponding order | Draw size / anchor |
| --- | --- | --- |
| Azure | `tile-78.png` to `tile-84.png` / 818, 819, 820, 821, 822, 824, 825 | 108×57 / (54, 57) each |
| Crimson | `tile-s900.png`, `tile-s901.png` / 900, 901 | 108×57 / (54, 57) each |

Cacti (Azure `tile-6.png` and `tile-7.png`), shrubs, short standing tufts, and Crimson water-bank reeds are separate vegetation classes. The tree audit used both opening maps' cell IDs and their reachable damage art, checked against the actual sprite images. It includes the currently replaced palms and the existing purple pine slots.

## 3. Integrated Neon reference inventory

Sizes below reflect the running renderer. Grouped entries share the dimensions listed. Terrain entries use global PAT IDs; reward and explosion entries use the Classic filename key. All image filenames here are relative to `assets/neon/`. Source PNG sizes are measured from the current files.

| Terrain PAT slot(s) | Current file | Draw size | Source PNG size |
| --- | --- | --- | --- |
| 93 | `cactus.png` | 54×99 | 164×282 |
| 94 | `cactus.png` | 42×78 | 164×282 |
| 142, 143 | `lamp-modern.png` | 36×105 | 125×272 |
| 145, 148, 399 | `antenna-modern.png` | 66×120 | 166×318 |
| 296, 308 | `house-warehouse.png` | 105×102 | 518×380 |
| 336 | `muse-tile-28.png` | 108×126 | 108×126 |
| 337 | `muse-tile-29.png` | 108×123 | 108×123 |
| 338 | `muse-tile-30.png` | 108×126 | 108×126 |
| 339 | `muse-tile-31.png` | 108×114 | 108×114 |
| 340 | `muse-tile-32.png` | 108×117 | 108×117 |
| 344, 346, 752, 753 | `pine.png` | 90×117 | 174×210 |
| 391 | `muse-tile-36.png` | 108×84 | 108×84 |
| 396 | `muse-tile-37.png` | 108×75 | 108×75 |
| 400, 473, 476 | `fence-modern.png` | 78×66 | 213×216 |
| 401, 474 | `fence-modern.png` (horizontal flip) | 78×66 | 213×216 |
| 402 | `muse-tile-42.png` | 108×69 | 108×69 |
| 408, 480, 481, 482 | `brick-modern.png` | 81×90 | 220×232 |
| 413, 487 | `brick-modern.png` (horizontal flip) | 81×90 | 220×232 |
| 414, 415, 416, 488, 489, 494, 496 | `wall_alloy_intact.png` | 90×96 | 160×160 |
| 417, 490 | `wall_alloy_intact.png` | 75×78 | 160×160 |
| 475 | `muse-tile-s475.png` | 108×69 | 108×69 |
| 491 | `steel-modern.png` (horizontal flip) | 87×96 | 231×234 |
| 492 | `steel-modern.png` | 87×96 | 231×234 |
| 567, 568, 571, 572, 573 | `house-two-story.png` | 108×99 | 523×443 |
| 569 | `house-warehouse.png` | 108×102 | 518×380 |
| 570 | `house-small-cottage.png` | 108×96 | 513×350 |
| 575, 576 | `house-warehouse.png` | 108×129 | 518×380 |
| 579, 580, 581, 582 | `house-apartment.png` | 108×144 | 516×485 |
| 634, 637, 638, 639, 640, 641, 665, 666, 670, 671, 672, 673, 782, 783, 785, 787 | `wall_alloy_damage3.png` | 90×66 | 160×160 |
| 674, 675, 677, 679 | `wall_alloy_damage2.png` | 90×93 | 160×160 |
| 718, 719, 720, 721, 722, 723, 724, 726, 727, 730, 731, 732, 733, 806, 807, 810, 811, 812, 813 | `house-ruined.png` | 108×96 | 520×400 |
| 754, 755 | `pine-wide.png` | 96×132 | 198×346 |

### Vehicles

Each group contains four files in **SE, SW, NW, NE** order. Original and current file stems are listed; append the indicated suffix and `.png`. Enemy color refers to the enemy vehicle's faction. The game selects the opposing palette.

| Classic slot stem • append -0/-1/-2/-3 | Current stem • append heading | Draw SE / SW / NW / NE | Source SE / SW / NW / NE |
| --- | --- | --- | --- |
| `tank-playerAllies` | `azure_tier1_{se,sw,nw,ne}.png` | 120×120 / 120×120 / 120×120 / 120×120 | 256×256 / 256×256 / 256×256 / 256×256 |
| `tank-playerAllies-tier1` | `azure_tier2_{se,sw}.png`; `muse-azure-tier2-{nw,ne}.png` | 117×117 / 117×117 / 84×69 / 84×69 | 256×256 / 256×256 / 84×69 / 84×69 |
| `tank-playerAllies-tier2` | `azure_tier3_{se,sw}.png`; `muse-azure-tier3-{nw,ne}.png` | 126×126 / 126×126 / 102×72 / 102×72 | 256×256 / 256×256 / 102×72 / 102×72 |
| `tank-playerAllies-tier3` | `azure_tier4_{se,sw}.png`; `muse-azure-tier4-{nw,ne}.png` | 123×123 / 123×123 / 102×72 / 102×72 | 256×256 / 256×256 / 102×72 / 102×72 |
| `tank-playerAllies-tier4` | `muse-azure-tier5-{se,sw,nw,ne}.png` | 105×69 / 105×69 / 105×75 / 105×72 | 105×69 / 105×69 / 105×75 / 105×72 |
| `tank-playerGerman` | `crimson_tier1_{se,sw,nw,ne}.png` | 120×120 / 120×120 / 120×120 / 120×120 | 256×256 / 256×256 / 256×256 / 256×256 |
| `tank-playerGerman-tier1` | `crimson_tier2_{se,sw}.png`; `muse-crimson-tier2-{nw,ne}.png` | 117×117 / 117×117 / 81×60 / 81×63 | 256×256 / 256×256 / 81×60 / 81×63 |
| `tank-playerGerman-tier2` | `crimson_tier3_{se,sw}.png`; `muse-crimson-tier3-{nw,ne}.png` | 126×126 / 126×126 / 93×72 / 93×72 | 256×256 / 256×256 / 93×72 / 93×72 |
| `tank-playerGerman-tier3` | `crimson_tier4_{se,sw}.png`; `muse-crimson-tier4-{nw,ne}.png` | 123×123 / 123×123 / 93×81 / 93×81 | 256×256 / 256×256 / 93×81 / 93×81 |
| `tank-playerGerman-tier4` | `muse-crimson-tier5-{se,sw,nw,ne}.png` | 99×81 / 99×90 / 99×72 / 99×72 | 99×81 / 99×90 / 99×72 / 99×72 |
| `tank-enemy0` | `azure_enemy1_{se,sw,nw,ne}.png` | 132×132 / 132×132 / 132×132 / 132×132 | 256×256 / 256×256 / 256×256 / 256×256 |
| `tank-enemy1` | `azure_enemy2_{se,sw,nw,ne}.png` | 126×126 / 126×126 / 126×126 / 126×126 | 256×256 / 256×256 / 256×256 / 256×256 |
| `tank-enemy2` | `muse-azure-enemy2-{se,sw,nw,ne}.png` | 102×72 / 102×72 / 102×72 / 102×72 | 102×72 / 102×72 / 102×72 / 102×72 |
| `tank-enemy3` | `muse-azure-enemy3-{se,sw,nw,ne}.png` | 78×60 / 78×60 / 78×66 / 78×63 | 78×60 / 78×60 / 78×66 / 78×63 |
| `tank-enemy4` | `muse-azure-enemy4-{se,sw,nw,ne}.png` | 81×63 / 81×63 / 78×63 / 78×63 | 81×63 / 81×63 / 78×63 / 78×63 |
| `tank-bomber` | `azure_enemy3_{se,sw,nw,ne}.png` | 135×135 / 135×135 / 135×135 / 135×135 | 256×256 / 256×256 / 256×256 / 256×256 |
| `tank-enemy0` | `crimson_enemy1_{se,sw,nw,ne}.png` | 132×132 / 132×132 / 132×132 / 132×132 | 256×256 / 256×256 / 256×256 / 256×256 |
| `tank-enemy1` | `crimson_enemy2_{se,sw,nw,ne}.png` | 126×126 / 126×126 / 126×126 / 126×126 | 256×256 / 256×256 / 256×256 / 256×256 |
| `tank-enemy2` | `muse-crimson-enemy2-{se,sw,nw,ne}.png` | 102×72 / 102×72 / 102×72 / 102×72 | 102×72 / 102×72 / 102×72 / 102×72 |
| `tank-enemy3` | `muse-crimson-enemy3-{se,sw,nw,ne}.png` | 78×60 / 78×60 / 78×66 / 78×63 | 78×60 / 78×60 / 78×66 / 78×63 |
| `tank-enemy4` | `muse-crimson-enemy4-{se,sw,nw,ne}.png` | 81×63 / 81×63 / 78×63 / 78×63 | 81×63 / 81×63 / 78×63 / 78×63 |
| `tank-bomber` | `crimson_enemy3_{se,sw,nw,ne}.png` | 135×135 / 135×135 / 135×135 / 135×135 | 256×256 / 256×256 / 256×256 / 256×256 |

### Rewards, effects, HQ, and projectiles

The HQ source is shared by its two side-by-side draw slots. Shots use the source size and a fractional draw scale separate from `SPRITE_SCALE`. The head of each projectile source is at `(112,72)`; the source SE axis angle is `atan(0.5)`. At draw time the renderer rotates the shot rectangle to the active heading and keeps the head on the captured muzzle-origin path.

| Slot | Current Neon file | Draw size | Source PNG size / region |
| --- | --- | --- | --- |
| `item-score5.png` | `muse-item-score5.png` | 84×42 | 84×42 |
| `item-score10.png` | `muse-item-score10.png` | 102×42 | 102×42 |
| `item-1up.png` | `icon_extra_mech.png` | 75×75 | 128×128 |
| `item-bomb.png` | `icon_emp_nova.png` | 75×75 | 128×128 |
| `item-fire.png` | `icon_orbital_strike.png` | 75×75 | 128×128 |
| `item-time.png` | `icon_chrono_freeze.png` | 75×75 | 128×128 |
| `item-pow.png` | `icon_overcharge.png` | 75×75 | 128×128 |
| `item-shield.png` | `icon_energy_shield.png` | 75×75 | 128×128 |
| `item-shield2.png` (gate / shield2 alias) | `icon_barrier_wall.png` | 75×75 | 128×128 |
| `item-speed.png` | `icon_boost.png` | 75×75 | 128×128 |
| `item-upgrade.png` | `icon_mech_upgrade.png` | 75×75 | 128×128 |
| `fx-explosion0.png` | `explosion_plasma_f1.png` | 45×45 | 256×256 |
| `fx-explosion1.png` | `explosion_plasma_f2.png` | 60×60 | 256×256 |
| `fx-explosion2.png` | `explosion_plasma_f3.png` | 105×105 | 256×256 |
| `fx-explosion3.png` | `explosion_plasma_f4.png` | 96×96 | 256×256 |
| HQ allies PAT 334 | `core_azure.png` | 108×156 | 256×256; source rect (0, 0, 128, 256) |
| HQ allies PAT 335 | `core_azure.png` | 108×156 | 256×256; source rect (128, 0, 128, 256) |
| HQ german PAT 334 | `core_crimson.png` | 108×156 | 256×256; source rect (0, 0, 128, 256) |
| HQ german PAT 335 | `core_crimson.png` | 108×156 | 256×256; source rect (128, 0, 128, 256) |
| allies shell damage 1 | `bullet_azure_plasma1_se.png` | (26/76) × (224×144) ≈ 76.632×49.263 | 224×144 |
| allies shell damage 2 | `bullet_azure_plasma2_se.png` | (38/101) × (224×144) ≈ 84.277×54.178 | 224×144 |
| allies shell damage 4 | `bullet_azure_plasma3_se.png` | (54/120) × (224×144) ≈ 100.8×64.8 | 224×144 |
| german shell damage 1 | `bullet_crimson_plasma1_se.png` | (26/76) × (224×144) ≈ 76.632×49.263 | 224×144 |
| german shell damage 2 | `bullet_crimson_plasma2_se.png` | (38/101) × (224×144) ≈ 84.277×54.178 | 224×144 |
| german shell damage 4 | `bullet_crimson_plasma3_se.png` | (54/120) × (224×144) ≈ 100.8×64.8 | 224×144 |

## Verification sources

- [Sprite bindings and calibrations](BattleEurope/remake-prototype/js/neon.js)
- [Camera, draw rectangles, cutouts, projection and muzzle placement](BattleEurope/remake-prototype/js/main.js)
- [Classic map and sprite metadata](BattleEurope/remake-prototype/assets/data.js)
- [Bottom-tip extraction and 3× Classic PNG bake](BattleEurope/remake-prototype/tools/extract_assets.py)
- [Damage-state lookup](BattleEurope/remake-prototype/js/logic.js)

All table entries refer to the current worktree. Bounding artwork position within a new Muse PNG remains **UNVERIFIED until the delivered art is overlaid on its Classic slot and checked in-game**.
