# Shell alignment playtest fix

The old renderer used `MUZZLE_CELLS = 0.42` plus a fixed -30 px height.
That did not match the actual tank barrel tips, and a moving tank could fire
from its reserved destination rather than its displayed position. The old
preview independently assumed a 36 px muzzle, so it did not expose the mismatch.
The shell anchors were also hand-picked before resizing; the POW art retained
a 3.68-degree core-axis error.

The renderer now captures the displayed tank muzzle at each fire event, using
native PAT-pixel calibration for both factions, all five tiers, all headings,
and matching enemy sprites. A WeakMap holds the fixed launch offset outside
simulation state. Rotation compensates for each final PNG's measured bright
head/tail axis. The flash shares the calibrated muzzle. Later movement, turning,
upgrades, death and respawn cannot move an in-flight shell's launch offset.

`js/logic.js` is byte-identical to its pre-fix version (SHA-256
`b0ccd5336e1d9af976b5142642d05674f40cf0b48026de9f25751b43dc875fd3`).
Simulation fields and shell PNG dimensions are unchanged.

## Measurement

480 real renderer samples: 2 factions × 5 tiers × 4 headings × 3 damage levels
× idle/moving × spawn/mid-flight. Spawn is at the existing initial visual
distance; mid-flight is one cell farther, at `spawnTick + 3`. Moving cases fire
partway through an unfinished cell step, including firing across the old
movement direction. Co-op regression checks both moving actors independently.

The reference muzzle is manually calibrated on the visible barrel-tip pixels.
All offsets are canvas pixels at 1600×1200, before co-op zoom or CSS scaling.
Coordinate head/axis error after correction is below 1e-9 px. Independent
nearest-neighbour PIL rasterization of the actual Canvas draw calls measures
the bright head and tail centroids directly from the PNG pixels:

- Maximum head-to-expected-position error: **64.404 → 0.207 px**.
- Maximum perpendicular head-to-barrel-axis error: **34.682 → 0.183 px**.
- Maximum perpendicular tail-core error: **34.615 → 0.094 px**.

The subpixel figures describe centroid alignment against the calibrated
reference; they do not imply subpixel certainty in the original pixel-art
barrel outline. Each table entry is the worst of both phases, factions, tiers
and idle/moving cases for that heading and damage.

| Heading | Damage | Head before px | Head after px | Axis before px | Axis after px |
| --- | --- | ---: | ---: | ---: | ---: |
| 0 | 1 | 35.465 | 0.105 | 8.504 | 0.091 |
| 0 | 2 | 35.097 | 0.192 | 8.441 | 0.115 |
| 0 | 4 | 34.644 | 0.047 | 8.870 | 0.026 |
| 1 | 1 | 63.303 | 0.075 | 34.353 | 0.061 |
| 1 | 2 | 63.705 | 0.207 | 34.495 | 0.183 |
| 1 | 4 | 64.404 | 0.045 | 34.682 | 0.025 |
| 2 | 1 | 63.296 | 0.089 | 11.668 | 0.056 |
| 2 | 2 | 63.630 | 0.192 | 11.684 | 0.115 |
| 2 | 4 | 64.148 | 0.047 | 11.286 | 0.026 |
| 3 | 1 | 39.670 | 0.075 | 32.127 | 0.061 |
| 3 | 2 | 39.394 | 0.135 | 32.025 | 0.135 |
| 3 | 4 | 38.844 | 0.045 | 31.740 | 0.025 |

## Diagnostics and reproduction

- [Main spawn/mid-flight sheet](TANK-FIRING-COMET.png): all four headings and
  three damage levels, displayed at 2x. Cyan = barrel axis, green = expected
  head, red = previous head. The tank is held at its launch pose as a reference.
- Full native-scale sheets: [Allies idle](shell-diagnostics/allies-idle.png),
  [Allies moving](shell-diagnostics/allies-moving.png),
  [German idle](shell-diagnostics/german-idle.png),
  [German moving](shell-diagnostics/german-moving.png).
- `SHELL-ALIGNMENT-BEFORE.json` preserves pre-fix renderer calls and calibration
  references; `SHELL-ALIGNMENT.json` contains current calls and measured errors.
- From `remake-prototype`: run `python3 tools/extract_tank_tiers.py`, then
  `python3 tools/extract_shell_sprites.py`, then
  `python3 tools/make_shell_comparison.py`. The last command samples the actual
  renderer and asserts raster head/axis/tail errors below 0.75 px. The frozen
  baseline JSON must remain unchanged for the before/after comparison.
- `node tests/render.test.js` verifies placement, ownership, all 480 cases,
  co-op, enemy calibration, muzzle flash and immutable launch offsets.
  `node tests/build.test.js` repeats all 480 placements in each embedded build.

These are draw-call diagnostic composites, not native browser screenshots.
Native Chrome execution was unavailable in this environment.
