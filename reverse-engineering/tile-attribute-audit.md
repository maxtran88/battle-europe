# Tile attribute audit

The audit checked all 20,480 cells on maps 0–19, 450 distinct sprites placed in the maps, and 649 distinct sprites including the destruction targets reachable through BLD. The 649 sprites account for 2,306 map-local tile metadata entries. Map, tile and sprite indices below start at zero. The test compares LAYMAP and BLD bytes with the generated arrays and resolves each tile through the map's IDX block. It checks movement flags and terrain height against INF and sprite anchor and image height against the PAT span records. It also verifies the renderer's depth rule for every entry.

The original INF bytes flag all three cactus sprites as passable at height 0. IDX identifies their map-local tile numbers and PAT supplies the cactus artwork and anchor geometry. The remake keeps these movement flags and clears cactus on tank arrival, as documented below.

| Sprite ID | Map:tile IDs | Cells | INF byte | Terrain height | PAT anchor | Movement and rendering |
| --- | --- | ---: | --- | ---: | ---: | --- |
| 93 | 0:6, 1:6, 2:5 | 15 | 0x00 | 0 | 44 | Passable, ground pass |
| 94 | 0:7, 1:7, 2:6 | 22 | 0x00 | 0 | 35 | Passable, ground pass |
| 95 | 2:7 | 1 | 0x00 | 0 | 35 | Passable, ground pass |

No passability, height or anchor overrides were warranted by the comparison. Both player and enemy shells cross all cactus variants under the height-based collision rule in `stepShells` (see the rule citation to TANK.EXE 0x5677 in the prototype). Depth sorting is the prototype's rule based on blocking and PAT geometry. The original source does not expose a separately validated depth class for the web renderer.

LAYMAP.ADJ contains one 2,048-byte block, all zeros. There are no additional ADJ blocks in the supplied file, so the audit makes no claim about original runtime behavior on a short read. Map 9 at (0,21) references tile 0 and an out-of-range IDX value of 7118. This existing unresolved cell still has no sprite metadata.

Run `node BattleEurope/remake-prototype/tests/tile-source.test.js` from the project root. The source test reads the original files from `reverse-engineering/extracted`. The build uses the generated assets; the extractor preserves the original INF flags for future regeneration.

## Cactus follow-up after playtest Log 5

This supersedes the earlier blocking-cactus product choice. The original
INF bytes for PAT sprites 93, 94 and 95 are all `0x00`: passable,
height 0. The seven map-local entries below all have BLD target zero
at the disassembly-backed index `tile-1` (TANK.EXE 0x544b, documented
in the prototype README). The neighboring `BLD[tile]` bytes are also
zero. The available ADJ block is all zero and provides no cactus height
override. The later maps have no supplied ADJ blocks.

| Map | Local tile → original PAT sprite | BLD targets |
| --- | --- | --- |
| 0 | 6 → 93, 7 → 94 | 0, 0 |
| 1 | 6 → 93, 7 → 94 | 0, 0 |
| 2 | 5 → 93, 6 → 94, 7 → 95 | 0, 0, 0 |

The traced terrain hit rule at 0x5677 requires height ≥8. This supports
ordinary projectiles passing over height-zero cactus. No verified
separate cactus burn or vehicle crush routine, or dedicated crushed
cactus PAT record, was found in the available evidence. The map-loader
evidence in `logic-report.md` does not establish an on-entry transform.

The remake restores passability and leaves normal shells passing through.
As a product choice, when a player or enemy tank reaches a cactus cell,
it clears the cactus to the matching plain sand already used on those
maps (local tile 1, PAT sprite 82). It uses the arrival boundary so
cancelling an unfinished step back to its origin leaves the cactus intact.
The original INF, IDX, ADJ and BLD files and original PAT art are unchanged.
