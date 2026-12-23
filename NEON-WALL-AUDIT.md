# Neon wall alignment audit

The atlas covers **245 barrier slots** and **3,063 initial placements** across **20 maps**. Placement counts use one copy of each map. The initial layouts use 162 slots. Following the original terrain-damage table from those layouts reaches all 83 additional slots.

The current atlas uses Gatz's source pixels from neon-walls-redrawn.webp for all 245 barrier faces. The generator removes the magenta background and projects the keyed textures into the original geometry. Each crop keeps the exact alpha mask, draw size, center and diamond-bottom anchor from 396f96b. Straight walls use a continuous 2:1 isometric plane on each axis so their light strips align across tile joins. The existing terrain pixels beneath the barriers retain their colors.

| Sheet cell | Use | Slots |
| --- | --- | ---: |
| R1C1 | SW–NE straight walls and fences | 31 |
| R1C2 | NW–SE straight walls and fences | 30 |
| R1C3 | Front and offset corners | 26 |
| R1C4 | Rear corners, projected to the original rear crest | 5 |
| R2C1 | SW–NE damage stages | 43 |
| R2C2 | NW–SE damage stages | 40 |
| R2C3 | Energy gate panels | 2 |
| R2C4 | End posts and round stockades | 42 |
| R3C1 | SW–NE sandbag and rounded stack profiles | 8 |
| R3C2 | NW–SE sandbag and rounded stack profiles, mirrored | 7 |
| R3C3 | Low wire layouts, mirrored to match their PATs | 7 |
| R3C4 | Tall wire layouts, mirrored to match their PATs | 4 |

The rear cell has the same painted perspective as the front cell. The projection places its arms on the existing rear geometry. The sheet's two sandbag poses share one screen direction, and both wire poses share the other. The mirrored inputs above follow the directions of the original map slots.

The inventory below groups the slots from the original alignment audit. The last column records the mapping before 396f96b. Dimensions are 3× game pixels and anchor coordinates are measured from the crop's top left.

The gate panels in this audit are PAT 296 and 308. The temporary gate power-up and its collision behavior use the original game logic. The separate Energy Core artwork and freestanding watchtowers were outside the wall-segment audit. All audited slots have Neon art. Open ends and gaps from Classic retain the original spacing.

Regenerate from BattleEurope/remake-prototype with python3 tools/make_neon_barriers.py. Use --check to validate the original alpha masks and the packed crops before rebuilding the self-contained HTML.

## Gate panels

2 slots, 120 initial placements. The warehouse crop replaced the gate footprint with a wider building. These slots retain the closed diagonal panel.

| PAT | Classic PNG | Draw / canvas | Anchor (x, y) | Initial placements | Previous Neon sprite |
| --- | --- | --- | --- | ---: | --- |
| 296 | tile-21.png | 108 × 96 | 54, 96 | 44 | house-warehouse.png |
| 308 | tile-s308.png | 108 × 96 | 54, 96 | 76 | house-warehouse.png |

## Sandbag and log barricades

6 slots, 130 initial placements. Generic thin sandbags and the vegetation crop did not preserve the original heights, seams or sandbag rows.

| PAT | Classic PNG | Draw / canvas | Anchor (x, y) | Initial placements | Previous Neon sprite |
| --- | --- | --- | --- | ---: | --- |
| 314 | tile-s314.png | 108 × 72 | 54, 72 | 53 | gatz-sandbags.png (flipped) |
| 315 | tile-s315.png | 108 × 72 | 54, 72 | 10 | gatz-sandbags.png |
| 316 | tile-s316.png | 108 × 72 | 54, 72 | 14 | gatz-sandbags.png (flipped) |
| 317 | tile-s317.png | 108 × 72 | 54, 72 | 2 | gatz-sandbags.png |
| 318 | tile-s318.png | 108 × 72 | 54, 72 | 37 | gatz-sandbags.png (flipped) |
| 391 | tile-36.png | 108 × 84 | 54, 84 | 14 | muse-tile-36.png |

## Barbed wire

11 slots, 545 initial placements. A repeated wire silhouette or debris crop hid the difference between low coils and upright frames.

| PAT | Classic PNG | Draw / canvas | Anchor (x, y) | Initial placements | Previous Neon sprite |
| --- | --- | --- | --- | ---: | --- |
| 362 | tile-s362.png | 108 × 75 | 54, 75 | 48 | gatz-barbed-wire.png (flipped) |
| 363 | tile-s363.png | 108 × 75 | 54, 75 | 23 | gatz-barbed-wire.png (flipped) |
| 364 | tile-s364.png | 108 × 81 | 54, 81 | 35 | gatz-barbed-wire.png (flipped) |
| 396 | tile-37.png | 108 × 75 | 54, 75 | 62 | muse-tile-37.png |
| 397 | tile-s397.png | 108 × 75 | 54, 75 | 64 | gatz-barbed-wire.png (flipped) |
| 398 | tile-38.png | 108 × 81 | 54, 81 | 117 | muse-tile-38.png |
| 432 | tile-s432.png | 108 × 75 | 54, 75 | 3 | gatz-barbed-wire.png (flipped) |
| 433 | tile-s433.png | 108 × 81 | 54, 81 | 16 | gatz-barbed-wire.png (flipped) |
| 521 | tile-s521.png | 108 × 75 | 54, 75 | 30 | gatz-barbed-wire.png (flipped) |
| 522 | tile-s522.png | 108 × 75 | 54, 75 | 79 | gatz-barbed-wire.png (flipped) |
| 523 | tile-s523.png | 108 × 81 | 54, 81 | 68 | gatz-barbed-wire.png (flipped) |

## Standard fences

15 slots, 331 initial placements. Generic straights and approximate corner crops changed rail lengths and the front/rear and offset junctions.

| PAT | Classic PNG | Draw / canvas | Anchor (x, y) | Initial placements | Previous Neon sprite |
| --- | --- | --- | --- | ---: | --- |
| 365 | tile-s365.png | 108 × 66 | 54, 66 | 12 | fence-modern.png |
| 366 | tile-s366.png | 108 × 66 | 54, 66 | 7 | fence-modern.png (flipped) |
| 368 | tile-s368.png | 108 × 69 | 54, 69 | 1 | muse-tile-43.png |
| 400 | tile-40.png | 108 × 66 | 54, 66 | 24 | fence-modern.png |
| 401 | tile-41.png | 108 × 66 | 54, 66 | 27 | fence-modern.png (flipped) |
| 402 | tile-42.png | 108 × 69 | 54, 69 | 4 | muse-tile-42.png |
| 403 | tile-43.png | 108 × 69 | 54, 69 | 3 | muse-tile-43.png |
| 404 | tile-44.png | 108 × 57 | 54, 57 | 5 | muse-tile-44.png |
| 405 | tile-45.png | 108 × 66 | 54, 66 | 8 | muse-tile-45.png |
| 525 | tile-s525.png | 108 × 66 | 54, 66 | 17 | muse-tile-45.png |
| 526 | tile-s526.png | 108 × 66 | 54, 66 | 83 | fence-modern.png |
| 527 | tile-s527.png | 108 × 66 | 54, 66 | 111 | fence-modern.png (flipped) |
| 528 | tile-s528.png | 108 × 69 | 54, 69 | 8 | gatz-wall-front.png |
| 529 | tile-s529.png | 108 × 69 | 54, 69 | 9 | muse-tile-43.png |
| 530 | tile-s530.png | 108 × 57 | 54, 57 | 12 | gatz-wall-rear.png |

## Crimson fences

6 slots, 217 initial placements. The same issues affected the Crimson rail set. PAT 476 also used a straight crop for an offset corner.

| PAT | Classic PNG | Draw / canvas | Anchor (x, y) | Initial placements | Previous Neon sprite |
| --- | --- | --- | --- | ---: | --- |
| 473 | tile-s473.png | 108 × 66 | 54, 66 | 66 | fence-modern.png |
| 474 | tile-s474.png | 108 × 66 | 54, 66 | 133 | fence-modern.png (flipped) |
| 475 | tile-s475.png | 108 × 69 | 54, 69 | 5 | muse-tile-s475.png |
| 476 | tile-s476.png | 108 × 69 | 54, 69 | 5 | fence-modern.png |
| 477 | tile-s477.png | 108 × 57 | 54, 57 | 3 | gatz-wall-rear.png |
| 478 | tile-s478.png | 108 × 66 | 54, 66 | 5 | muse-tile-s478.png |

## Stockades and snow stacks

18 slots, 171 initial placements. Barrel and snow-stack crops changed the top profile, side widths or spacing. These pieces keep their Classic stack profiles.

| PAT | Classic PNG | Draw / canvas | Anchor (x, y) | Initial placements | Previous Neon sprite |
| --- | --- | --- | --- | ---: | --- |
| 355 | tile-s355.png | 108 × 87 | 54, 87 | 34 | gatz-barrels.png |
| 356 | tile-s356.png | 108 × 87 | 54, 87 | 17 | gatz-barrels.png |
| 357 | tile-s357.png | 108 × 84 | 54, 84 | 12 | gatz-barrels.png |
| 358 | tile-s358.png | 108 × 84 | 54, 84 | 6 | gatz-barrels.png |
| 359 | tile-s359.png | 108 × 84 | 54, 84 | 1 | gatz-barrels.png |
| 360 | tile-s360.png | 108 × 84 | 54, 84 | 5 | gatz-barrels.png |
| 389 | tile-s389.png | 108 × 87 | 54, 87 | 4 | gatz-barrels.png |
| 390 | tile-s390.png | 108 × 87 | 54, 87 | 13 | gatz-barrels.png |
| 514 | tile-s514.png | 108 × 87 | 54, 87 | 15 | gatz-barrels.png |
| 515 | tile-s515.png | 108 × 87 | 54, 87 | 34 | gatz-barrels.png |
| 516 | tile-s516.png | 108 × 84 | 54, 84 | 6 | gatz-barrels.png |
| 517 | tile-s517.png | 108 × 84 | 54, 84 | 3 | gatz-barrels.png |
| 519 | tile-s519.png | 108 × 84 | 54, 84 | 1 | gatz-barrels.png |
| 606 | tile-s606.png | 108 × 87 | 54, 90 | 3 | gatz2-snow-barrels.png |
| 607 | tile-s607.png | 108 × 90 | 54, 90 | 8 | gatz2-snow-barrels.png |
| 608 | tile-s608.png | 108 × 87 | 54, 87 | 2 | muse-tile-s608.png |
| 609 | tile-s609.png | 108 × 87 | 54, 87 | 4 | muse-tile-s609.png |
| 610 | tile-s610.png | 108 × 90 | 54, 90 | 3 | gatz-barrels.png |

## Concrete and masonry walls

60 slots, 914 initial placements. Generic straights, cubes and standalone posts shortened wall runs and replaced full corner arms.

| PAT | Classic PNG | Draw / canvas | Anchor (x, y) | Initial placements | Previous Neon sprite |
| --- | --- | --- | --- | ---: | --- |
| 371 | tile-s371.png | 108 × 90 | 54, 90 | 8 | gatz-wall.png (flipped) |
| 372 | tile-s372.png | 108 × 90 | 54, 90 | 16 | gatz-wall.png (flipped) |
| 373 | tile-s373.png | 108 × 90 | 54, 90 | 37 | gatz-wall.png (flipped) |
| 374 | tile-s374.png | 108 × 90 | 54, 90 | 77 | gatz-wall.png (flipped) |
| 375 | tile-s375.png | 108 × 90 | 54, 90 | 6 | gatz-wall.png |
| 376 | tile-s376.png | 108 × 90 | 54, 90 | 9 | gatz-wall.png |
| 377 | tile-s377.png | 108 × 90 | 54, 90 | 68 | gatz-wall.png |
| 378 | tile-s378.png | 108 × 90 | 54, 90 | 15 | gatz-wall.png |
| 379 | tile-s379.png | 108 × 90 | 54, 90 | 17 | gatz-wall-post.png |
| 380 | tile-s380.png | 108 × 90 | 54, 90 | 22 | gatz-wall-front.png |
| 381 | tile-s381.png | 108 × 90 | 54, 90 | 18 | gatz-wall-post.png (flipped) |
| 382 | tile-s382.png | 108 × 78 | 54, 78 | 27 | gatz-wall-post.png |
| 408 | tile-46.png | 108 × 90 | 54, 90 | 48 | brick-modern.png |
| 409 | tile-s409.png | 108 × 90 | 54, 90 | 20 | gatz-wall.png (flipped) |
| 412 | tile-s412.png | 108 × 90 | 54, 90 | 10 | gatz-wall.png |
| 413 | tile-47.png | 108 × 90 | 54, 90 | 10 | brick-modern.png (flipped) |
| 414 | tile-48.png | 108 × 90 | 54, 90 | 14 | wall_alloy_intact.png |
| 415 | tile-49.png | 108 × 90 | 54, 90 | 6 | wall_alloy_intact.png |
| 416 | tile-50.png | 108 × 90 | 54, 90 | 14 | wall_alloy_intact.png |
| 417 | tile-51.png | 108 × 78 | 54, 78 | 7 | wall_alloy_intact.png |
| 442 | tile-s442.png | 108 × 90 | 54, 90 | 1 | gatz-wall.png (flipped) |
| 443 | tile-s443.png | 108 × 90 | 54, 90 | 7 | gatz-wall.png (flipped) |
| 444 | tile-s444.png | 108 × 90 | 54, 90 | 5 | gatz-wall.png (flipped) |
| 445 | tile-s445.png | 108 × 90 | 54, 90 | 1 | gatz-wall.png |
| 446 | tile-s446.png | 108 × 90 | 54, 90 | 1 | gatz-wall.png |
| 447 | tile-s447.png | 108 × 90 | 54, 90 | 8 | gatz-wall.png |
| 448 | tile-s448.png | 108 × 90 | 54, 90 | 2 | gatz-wall.png |
| 449 | tile-s449.png | 108 × 90 | 54, 90 | 1 | gatz-wall-post.png |
| 450 | tile-s450.png | 108 × 90 | 54, 90 | 1 | gatz-wall-front.png |
| 451 | tile-s451.png | 108 × 90 | 54, 90 | 1 | gatz-wall-post.png (flipped) |
| 452 | tile-s452.png | 108 × 78 | 54, 78 | 1 | gatz-wall-post.png |
| 480 | tile-s480.png | 108 × 90 | 54, 90 | 9 | brick-modern.png |
| 481 | tile-52.png | 108 × 90 | 54, 90 | 58 | brick-modern.png |
| 482 | tile-s482.png | 108 × 90 | 54, 90 | 2 | brick-modern.png |
| 487 | tile-s487.png | 108 × 90 | 54, 90 | 1 | brick-modern.png (flipped) |
| 488 | tile-s488.png | 108 × 90 | 54, 90 | 2 | wall_alloy_intact.png |
| 489 | tile-s489.png | 108 × 90 | 54, 90 | 2 | wall_alloy_intact.png |
| 490 | tile-s490.png | 108 × 78 | 54, 78 | 1 | wall_alloy_intact.png |
| 531 | tile-s531.png | 108 × 90 | 54, 90 | 4 | gatz-wall.png (flipped) |
| 532 | tile-s532.png | 108 × 90 | 54, 90 | 12 | gatz-wall.png (flipped) |
| 533 | tile-s533.png | 108 × 90 | 54, 90 | 41 | gatz-wall.png (flipped) |
| 534 | tile-s534.png | 108 × 90 | 54, 90 | 53 | gatz-wall.png (flipped) |
| 535 | tile-s535.png | 108 × 90 | 54, 90 | 4 | gatz-wall.png |
| 536 | tile-s536.png | 108 × 90 | 54, 90 | 2 | gatz-wall.png |
| 537 | tile-s537.png | 108 × 90 | 54, 90 | 43 | gatz-wall.png |
| 538 | tile-s538.png | 108 × 90 | 54, 90 | 5 | gatz-wall.png |
| 539 | tile-s539.png | 108 × 90 | 54, 90 | 15 | gatz-wall-post.png |
| 540 | tile-s540.png | 108 × 90 | 54, 90 | 7 | gatz-wall-front.png |
| 541 | tile-s541.png | 108 × 90 | 54, 90 | 9 | gatz-wall-post.png (flipped) |
| 542 | tile-s542.png | 108 × 78 | 54, 78 | 10 | gatz-wall-post.png |
| 551 | tile-s551.png | 108 × 93 | 54, 93 | 38 | gatz-wall.png (flipped) |
| 552 | tile-s552.png | 108 × 93 | 54, 93 | 15 | gatz-wall.png (flipped) |
| 553 | tile-s553.png | 108 × 93 | 54, 93 | 4 | gatz-wall.png |
| 554 | tile-s554.png | 108 × 93 | 54, 93 | 4 | gatz-wall.png |
| 555 | tile-s555.png | 108 × 93 | 54, 93 | 62 | gatz-wall.png |
| 556 | tile-s556.png | 108 × 93 | 54, 93 | 18 | gatz-wall.png |
| 557 | tile-s557.png | 108 × 93 | 54, 93 | 6 | gatz-wall-post.png |
| 558 | tile-s558.png | 108 × 93 | 54, 93 | 2 | gatz-wall-front.png |
| 559 | tile-s559.png | 108 × 93 | 54, 93 | 3 | gatz-wall-post.png (flipped) |
| 560 | tile-s560.png | 108 × 81 | 54, 81 | 4 | gatz-wall-post.png |

## Damaged concrete and masonry

49 slots, 0 initial placements. Identical generic damage and rubble crops erased the oriented cracks, end faces and low walls in distinct Classic stages.

| PAT | Classic PNG | Draw / canvas | Anchor (x, y) | Initial placements | Previous Neon sprite |
| --- | --- | --- | --- | ---: | --- |
| 616 | tile-s616.png | 108 × 72 | 54, 72 | 0 | gatz-damaged-wall.png (flipped) |
| 617 | tile-s617.png | 108 × 66 | 54, 66 | 0 | gatz-damaged-wall.png (flipped) |
| 618 | tile-s618.png | 108 × 69 | 54, 69 | 0 | gatz-damaged-wall.png (flipped) |
| 619 | tile-s619.png | 108 × 60 | 54, 60 | 0 | gatz-damaged-wall.png |
| 620 | tile-s620.png | 108 × 66 | 54, 66 | 0 | gatz-damaged-wall.png |
| 621 | tile-s621.png | 108 × 60 | 54, 60 | 0 | gatz-damaged-wall.png |
| 622 | tile-s622.png | 108 × 69 | 54, 69 | 0 | wall_alloy_damage3.png |
| 623 | tile-s623.png | 108 × 69 | 54, 69 | 0 | wall_alloy_damage3.png |
| 624 | tile-s624.png | 108 × 66 | 54, 66 | 0 | wall_alloy_damage3.png |
| 625 | tile-s625.png | 108 × 57 | 54, 57 | 0 | wall_alloy_damage3.png |
| 634 | tile-60.png | 108 × 69 | 54, 69 | 0 | wall_alloy_damage3.png |
| 637 | tile-61.png | 108 × 60 | 54, 60 | 0 | wall_alloy_damage3.png |
| 638 | tile-62.png | 108 × 69 | 54, 69 | 0 | wall_alloy_damage3.png |
| 639 | tile-63.png | 108 × 69 | 54, 69 | 0 | wall_alloy_damage3.png |
| 640 | tile-64.png | 108 × 66 | 54, 66 | 0 | wall_alloy_damage3.png |
| 641 | tile-65.png | 108 × 57 | 54, 57 | 0 | wall_alloy_damage3.png |
| 649 | tile-s649.png | 108 × 66 | 54, 66 | 0 | gatz-damaged-wall.png (flipped) |
| 650 | tile-s650.png | 108 × 69 | 54, 69 | 0 | gatz-damaged-wall.png (flipped) |
| 651 | tile-s651.png | 108 × 60 | 54, 60 | 0 | gatz-damaged-wall.png |
| 652 | tile-s652.png | 108 × 66 | 54, 66 | 0 | gatz-damaged-wall.png |
| 653 | tile-s653.png | 108 × 60 | 54, 60 | 0 | gatz-damaged-wall.png |
| 654 | tile-s654.png | 108 × 69 | 54, 69 | 0 | wall_alloy_damage3.png |
| 655 | tile-s655.png | 108 × 69 | 54, 69 | 0 | wall_alloy_damage3.png |
| 656 | tile-s656.png | 108 × 66 | 54, 66 | 0 | wall_alloy_damage3.png |
| 657 | tile-s657.png | 108 × 57 | 54, 57 | 0 | wall_alloy_damage3.png |
| 665 | tile-s665.png | 108 × 66 | 54, 66 | 0 | wall_alloy_damage3.png |
| 666 | tile-66.png | 108 × 69 | 54, 69 | 0 | wall_alloy_damage3.png |
| 670 | tile-s670.png | 108 × 69 | 54, 69 | 0 | wall_alloy_damage3.png |
| 671 | tile-s671.png | 108 × 69 | 54, 69 | 0 | wall_alloy_damage3.png |
| 672 | tile-s672.png | 108 × 66 | 54, 66 | 0 | wall_alloy_damage3.png |
| 673 | tile-s673.png | 108 × 57 | 54, 57 | 0 | wall_alloy_damage3.png |
| 686 | tile-s686.png | 108 × 72 | 54, 72 | 0 | gatz-damaged-wall.png (flipped) |
| 687 | tile-s687.png | 108 × 66 | 54, 66 | 0 | gatz-damaged-wall.png (flipped) |
| 688 | tile-s688.png | 108 × 69 | 54, 69 | 0 | gatz-damaged-wall.png (flipped) |
| 689 | tile-s689.png | 108 × 60 | 54, 60 | 0 | gatz-damaged-wall.png |
| 690 | tile-s690.png | 108 × 66 | 54, 66 | 0 | gatz-damaged-wall.png |
| 691 | tile-s691.png | 108 × 60 | 54, 60 | 0 | gatz-damaged-wall.png |
| 692 | tile-s692.png | 108 × 69 | 54, 69 | 0 | wall_alloy_damage3.png |
| 693 | tile-s693.png | 108 × 69 | 54, 69 | 0 | wall_alloy_damage3.png |
| 694 | tile-s694.png | 108 × 66 | 54, 66 | 0 | wall_alloy_damage3.png |
| 695 | tile-s695.png | 108 × 57 | 54, 57 | 0 | wall_alloy_damage3.png |
| 704 | tile-s704.png | 108 × 72 | 54, 72 | 0 | gatz-damaged-wall.png (flipped) |
| 705 | tile-s705.png | 108 × 63 | 54, 63 | 0 | gatz-damaged-wall.png |
| 706 | tile-s706.png | 108 × 69 | 54, 69 | 0 | gatz-damaged-wall.png |
| 707 | tile-s707.png | 108 × 63 | 54, 63 | 0 | gatz-damaged-wall.png |
| 708 | tile-s708.png | 108 × 72 | 54, 72 | 0 | wall_alloy_damage3.png |
| 709 | tile-s709.png | 108 × 72 | 54, 72 | 0 | wall_alloy_damage3.png |
| 710 | tile-s710.png | 108 × 69 | 54, 69 | 0 | wall_alloy_damage3.png |
| 711 | tile-s711.png | 108 × 57 | 54, 57 | 0 | wall_alloy_damage3.png |

## Damaged steel

34 slots, 0 initial placements. A generic damaged rail, post or block shifted the wall line and obscured the difference between intact and collapsed spans.

| PAT | Classic PNG | Draw / canvas | Anchor (x, y) | Initial placements | Previous Neon sprite |
| --- | --- | --- | --- | ---: | --- |
| 626 | tile-s626.png | 108 × 96 | 54, 96 | 0 | gatz-damaged-wall.png |
| 627 | tile-s627.png | 108 × 96 | 54, 96 | 0 | gatz-damaged-wall.png (flipped) |
| 628 | tile-s628.png | 108 × 99 | 54, 99 | 0 | wall_alloy_damage3.png |
| 629 | tile-s629.png | 108 × 96 | 54, 96 | 0 | gatz-wall-post.png |
| 630 | tile-s630.png | 108 × 96 | 54, 96 | 0 | gatz-wall-post.png (flipped) |
| 631 | tile-s631.png | 108 × 84 | 54, 84 | 0 | gatz-wall-post.png |
| 659 | tile-s659.png | 108 × 96 | 54, 96 | 0 | gatz-damaged-wall.png (flipped) |
| 674 | tile-67.png | 108 × 96 | 54, 96 | 0 | wall_alloy_damage2.png |
| 675 | tile-68.png | 108 × 96 | 54, 96 | 0 | wall_alloy_damage2.png |
| 677 | tile-69.png | 108 × 96 | 54, 96 | 0 | wall_alloy_damage2.png |
| 679 | tile-70.png | 108 × 84 | 54, 84 | 0 | wall_alloy_damage2.png |
| 696 | tile-s696.png | 108 × 96 | 54, 96 | 0 | gatz-damaged-wall.png |
| 697 | tile-s697.png | 108 × 96 | 54, 96 | 0 | gatz-damaged-wall.png (flipped) |
| 712 | tile-s712.png | 108 × 96 | 54, 96 | 0 | gatz-damaged-wall.png |
| 713 | tile-s713.png | 108 × 96 | 54, 96 | 0 | gatz-damaged-wall.png (flipped) |
| 715 | tile-s715.png | 108 × 99 | 54, 99 | 0 | gatz-wall-post.png |
| 717 | tile-s717.png | 108 × 87 | 54, 87 | 0 | gatz-wall-post.png |
| 764 | tile-s764.png | 108 × 93 | 54, 93 | 0 | gatz-damaged-wall.png |
| 765 | tile-s765.png | 108 × 90 | 54, 90 | 0 | gatz-damaged-wall.png (flipped) |
| 766 | tile-s766.png | 108 × 96 | 54, 96 | 0 | wall_alloy_damage3.png |
| 767 | tile-s767.png | 108 × 96 | 54, 96 | 0 | gatz-wall-post.png |
| 768 | tile-s768.png | 108 × 93 | 54, 93 | 0 | gatz-wall-post.png (flipped) |
| 769 | tile-s769.png | 108 × 81 | 54, 81 | 0 | gatz-wall-post.png |
| 777 | tile-s777.png | 108 × 90 | 54, 90 | 0 | gatz-damaged-wall.png (flipped) |
| 782 | tile-74.png | 108 × 93 | 54, 93 | 0 | wall_alloy_damage3.png |
| 783 | tile-75.png | 108 × 90 | 54, 90 | 0 | wall_alloy_damage3.png |
| 785 | tile-76.png | 108 × 93 | 54, 93 | 0 | wall_alloy_damage3.png |
| 787 | tile-77.png | 108 × 81 | 54, 81 | 0 | wall_alloy_damage3.png |
| 794 | tile-s794.png | 108 × 93 | 54, 93 | 0 | gatz-damaged-wall.png |
| 795 | tile-s795.png | 108 × 90 | 54, 90 | 0 | gatz-damaged-wall.png (flipped) |
| 800 | tile-s800.png | 108 × 93 | 54, 93 | 0 | gatz-damaged-wall.png |
| 801 | tile-s801.png | 108 × 90 | 54, 90 | 0 | gatz-damaged-wall.png (flipped) |
| 803 | tile-s803.png | 108 × 96 | 54, 96 | 0 | gatz-wall-post.png |
| 805 | tile-s805.png | 108 × 84 | 54, 84 | 0 | gatz-wall-post.png |

## Steel walls and ends

44 slots, 635 initial placements. The narrow projections and centered posts changed the straight wall widths, caps and continuity at junctions.

| PAT | Classic PNG | Draw / canvas | Anchor (x, y) | Initial placements | Previous Neon sprite |
| --- | --- | --- | --- | ---: | --- |
| 263 | tile-s263.png | 108 × 96 | 54, 96 | 51 | gatz-wall.png (flipped) |
| 264 | tile-s264.png | 108 × 96 | 54, 96 | 23 | gatz-wall.png |
| 265 | tile-s265.png | 108 × 99 | 54, 99 | 7 | gatz-wall-front.png |
| 266 | tile-s266.png | 108 × 99 | 54, 99 | 5 | gatz-wall-post.png |
| 267 | tile-s267.png | 108 × 96 | 54, 96 | 6 | gatz-wall-post.png (flipped) |
| 268 | tile-s268.png | 108 × 87 | 54, 87 | 8 | gatz-wall-post.png |
| 278 | tile-s278.png | 108 × 96 | 54, 96 | 30 | gatz-wall.png (flipped) |
| 279 | tile-s279.png | 108 × 96 | 54, 96 | 8 | gatz-wall.png |
| 280 | tile-s280.png | 108 × 99 | 54, 99 | 2 | gatz-wall-front.png |
| 281 | tile-s281.png | 108 × 96 | 54, 96 | 1 | gatz-wall-post.png |
| 282 | tile-s282.png | 108 × 96 | 54, 96 | 1 | gatz-wall-post.png (flipped) |
| 283 | tile-s283.png | 108 × 84 | 54, 84 | 1 | gatz-wall-post.png |
| 287 | tile-s287.png | 108 × 96 | 54, 96 | 1 | gatz-wall-post.png |
| 288 | tile-s288.png | 108 × 96 | 54, 96 | 2 | gatz-wall-post.png (flipped) |
| 289 | tile-s289.png | 108 × 84 | 54, 84 | 3 | gatz-wall-post.png |
| 290 | tile-s290.png | 108 × 96 | 54, 96 | 138 | gatz-wall.png (flipped) |
| 291 | tile-s291.png | 108 × 96 | 54, 96 | 62 | gatz-wall.png |
| 292 | tile-s292.png | 108 × 99 | 54, 99 | 6 | gatz-wall-front.png |
| 293 | tile-s293.png | 108 × 96 | 54, 96 | 10 | gatz-wall-post.png |
| 294 | tile-s294.png | 108 × 96 | 54, 96 | 5 | gatz-wall-post.png (flipped) |
| 295 | tile-s295.png | 108 × 84 | 54, 84 | 10 | gatz-wall-post.png |
| 302 | tile-s302.png | 108 × 96 | 54, 96 | 1 | gatz-wall.png (flipped) |
| 306 | tile-s306.png | 108 × 96 | 54, 96 | 1 | gatz-wall-post.png (flipped) |
| 307 | tile-s307.png | 108 × 84 | 54, 84 | 3 | gatz-wall-post.png |
| 309 | tile-s309.png | 108 × 96 | 54, 96 | 10 | gatz-wall.png |
| 310 | tile-s310.png | 108 × 99 | 54, 99 | 1 | gatz-wall-front.png |
| 311 | tile-s311.png | 108 × 96 | 54, 96 | 3 | gatz-wall-post.png |
| 383 | tile-s383.png | 108 × 96 | 54, 96 | 17 | gatz-wall.png |
| 384 | tile-s384.png | 108 × 96 | 54, 96 | 32 | gatz-wall.png (flipped) |
| 385 | tile-s385.png | 108 × 99 | 54, 99 | 2 | gatz-wall-front.png |
| 386 | tile-s386.png | 108 × 96 | 54, 96 | 1 | gatz-wall-post.png |
| 387 | tile-s387.png | 108 × 96 | 54, 96 | 1 | gatz-wall-post.png (flipped) |
| 388 | tile-s388.png | 108 × 84 | 54, 84 | 3 | gatz-wall-post.png |
| 454 | tile-s454.png | 108 × 96 | 54, 96 | 3 | gatz-wall.png (flipped) |
| 491 | tile-53.png | 108 × 96 | 54, 96 | 72 | steel-modern.png (flipped) |
| 492 | tile-54.png | 108 × 96 | 54, 96 | 36 | steel-modern.png |
| 494 | tile-55.png | 108 × 96 | 54, 96 | 18 | wall_alloy_intact.png |
| 496 | tile-56.png | 108 × 84 | 54, 84 | 18 | wall_alloy_intact.png |
| 543 | tile-s543.png | 108 × 96 | 54, 96 | 2 | gatz-wall.png |
| 544 | tile-s544.png | 108 × 96 | 54, 96 | 8 | gatz-wall.png (flipped) |
| 561 | tile-s561.png | 108 × 96 | 54, 96 | 4 | gatz-wall.png |
| 562 | tile-s562.png | 108 × 96 | 54, 96 | 17 | gatz-wall.png (flipped) |
| 564 | tile-s564.png | 108 × 99 | 54, 99 | 1 | gatz-wall-post.png |
| 566 | tile-s566.png | 108 × 87 | 54, 87 | 1 | gatz-wall-post.png |
