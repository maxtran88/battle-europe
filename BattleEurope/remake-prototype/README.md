# Battle Europe — HD remake prototype (web)

Playable single-player and local cooperative remake using all 20 decoded original maps. Personal use only. Canvas design resolution **1600×1200** (Max's
chosen size), no external dependencies, works from `file://`.

## Run

```sh
cd BattleEurope/remake-prototype
python3 -m http.server 8765
# open http://localhost:8765/
```

For offline play, open the bundled `BattleEurope.html` one folder up. It includes the audio assets. Press a key, click or tap to start audio, and use **MUSIC**, **SOUND** or **MUTE** in the pause menu to adjust playback. [Audio sources and mix](AUDIO.md)

Feel comparison: `index.html?tick=18.2` runs the `-T` turbo tick rate;
default is the original divisor-2 rate **9.1 Hz**.

## Entry flow (fixed 17 Dec playtest)

Fresh start never asks for a code: SINGLE/MULTI → NEW GAME → ALLIES/GERMAN. SINGLE starts immediately; MULTI waits for both players to ready and release controls. The original PAGE/LINE copy-protection gate is
**off by default** (`CONFIG.copyProtection = false` in `js/logic.js`;
set `true` to restore the once-per-run any-6-digits gate, Esc cancels
it). PASSWORD is optional level-jump only (wrong code shows a message,
Esc cancels). The Europe interstitial between levels displays the next
passcode as info only — Enter, click anywhere, or Esc starts the level;
never type it. Esc backs out of every menu screen.

## Player direction controls

Direction keys show the new heading on keydown. Movement waits for the
30 ms tap threshold. A shorter press rolls back to the previous heading
without taking a step. If Backspace arrives within 25 ms of KeyA, A
needs a continuous hold of more than 100 ms to move. A Backspace signal
after A can also cancel A's provisional heading.

Once a key qualifies, keyup gets a 90 ms grace period. A new down or
repeat on the same key cancels release without changing priority. A
short duplicate down/up pair on an already-held key is ignored even if
there are no more repeats. When the grace expires, the game stops
starting new steps in that direction or resumes another held direction.
A step already in progress can finish. F8 toggles the raw key display.

If a step is underway when
the heading changes, the tank settles to the nearest cell centre within
half a cell and half a tick (~55 ms at the default rate). It can start
the new step on the first logic tick after settling, if the cell is
passable. The same heading drives the player sprite and new shots.
Enemy turrets still use eight rotation steps.

Tanks can drive through cacti. A tank that reaches the cell clears the
cactus to matching plain sand (PAT sprite 82), for both player and
enemy tanks. Cancelling a step before arrival leaves the cactus standing.
Shells pass through cactus without destroying it. Original sprites
93–95 have INF `0x00` (passable, height zero) and BLD zero; no dedicated
burned or flattened sprite was identified. Clearing on arrival is a
documented remake choice, not a verified original DOS crush rule.

## Exporting a playtest log

After reproducing an issue, press **F9** while the game is focused to
download `battle-europe-log.json`. On keyboards where F9 controls
media, use **Fn+F9**. Attach the file to the report. The export includes
the current session and, when available, the previous session from the
same page and browser. The game saves locally about every two seconds
when events are pending, plus when the page is hidden or closed.
If the browser blocks local storage for local files, export before
closing or reloading the game.

Each session holds the most recent 5,000 events. The JSON includes
the build timestamp, browser user agent, key codes, and game state.
Event times are in milliseconds since page load. Heading IDs
0/1/2/3 correspond to Down/Left/Up/Right. `window.__beLog()` returns
the current session's buffered entries in order.

## Controls (same as patched DOSBox version)

| Key | Action |
|---|---|
| Up / W | NW (up-left) |
| Right / D | NE (up-right) |
| Down / S | SE (down-right) |
| Left / A | SW (down-left) |
| Space / Ctrl | Fire (hold = autofire, 4-tick cooldown) |
| Alt / Shift / X | Airstrike (17×5 rectangle ahead, once per press) |
| Esc | Pause / back |
| N | Toggle nearest (classic pixels) ↔ smooth upscale |

Menu: arrows + Enter, or click. SINGLE/MULTI → NEW GAME or PASSWORD → ALLIES/GERMAN; HELP and EXIT are on the main menu. PASSWORD
(try `50` = ALLIES level 1; first-match table, original collision bug
kept for the codes included), EXIT.

## What is faithful (from `remake/rules-notes.md` static proof)

- Level 0 real map data (32×32), tile sprites from `LAYMAP.PAT`,
  impassable/height from `LAYMAP.INF`, destructible transform via
  `LAYMAP.BLD`; isometric step 3× original (54×27), sprites baked
  integer ×3 NEAREST and drawn 1:1, z-order by x+y (shells/effects
  sorted in too), ground diamond in each tile's own ground colour
  under every cell (seamless, no black diamonds).
- Player spawn (28,15) heading NW, HQ cells (30–31, 15–16) outlined,
  1 cell/4 ticks, HP by upgrade 1/1/2/2/3, fire cooldown 4 ticks,
  shell spawns next tick then 1 cell/2 ticks (half-cell phase),
  player shell range 8, damage 1 (2 at max upgrade / double-damage
  item, stacking to 4). Shells fly over flat terrain (ponds) and are
  stopped only by terrain height ≥ 8 (original collision `0x5677`).
- Exactly 60 enemies, level-0 composition 50×class0 + 5×class1 +
  5×bomber, cap 10 concurrent, spawn every 40 ticks at (0,0)/(0,16)/
  (0,31), random-walk AI with weighted-random turns (reverse least
  likely), un-aimed fire every 30–40 ticks by class, bomber drops a
  50-tick-fuse bomb, class HP/score tables verbatim.
- Item drop exactly one per kill, 10-type rotation, 300-tick lifetime;
  effects: 1UP, diamond bomb, +airstrike, freeze, double damage,
  shield, HQ gate, speed, +5/+10 score, upgrade.
- Win: kill all 60 (+10/unused airstrike, +5/upgrade item bonus).
  Lose: death at lives 0, or enemy shell into HQ (instant).
  DANGER!! when enemy x≥26 or enemy shell x≥26, 11≤y≤20.
- English menu art (FACTION/PASSWORD/EXIT/ALLIES/GERMAN) and Europe
  map from decoded original screens; tank/tile/item/explosion sprites
  decoded from `TANK.PAT`/`LAYMAP.PAT` (sequential-column span
  placement — fixes the squeezed sprites in the research sheet).

## Placeholder / simplified

- Audio: WebAudio beeps only. Music is a later phase (capture AdLib
  from DOSBox on the M4 → OGG, per `remake/audio-engine-notes.md`).
- GERMAN faction: same level-0 map with swapped tank sprite set
  (original plays maps in reverse; only level 0 is in the prototype).
- Tank type→sprite-group mapping is by visual group, not yet correlated
  with the original type-id table; turret 8-step rotation simplified to
  4 headings. Recoil + muzzle flash are render-only (below).
- Gate item (code 6) blocks enemies and enemy shells at the HQ perimeter;
  its exact original wall animation is unverified. Airstrike has no
  plane flyover animation; lives off-by-one follows rules-notes reading (3 spares).
- Two tiles (59, 69) decode 35/36 columns; the ground diamond fills
  the missing column. Sprite-group correlation still approximate.
- HUD is clean text, not the original OPTION-sprite HUD.

## Tunable feel constants

`js/logic.js` `CONFIG`: `tickHz` (9.1 default / 18.2 turbo),
`playerMoveTicks`, `enemyMoveTicks`, `shellMoveTicks`,
`fireCooldownTicks`, `playerShellRange`. Renderer: `STEP_X/STEP_Y`
(54×27), `SPRITE_SCALE` (3) in `js/main.js`.

## Graphics pass (17 Dec 2026)

Faithful-first per Max: original colours/sprites, nearest pixels by
default, smooth only via `N` toggle, no xBR/palette recolor.

- **Span compositing fixed:** tile overlay spans (trees/houses/walls)
  now share their diamond column instead of stretching the sprite —
  every tile is exactly 36 native px wide (was 40–88), striped
  transparent columns gone, HQ eagle/houses/palms render solid.
- **Camera:** smooth follow-player (original scrolled a window),
  clamped to the map diamond; 3× zoom fills 1600×1200 instead of the
  whole map small with empty margins.
- **Ground:** per-tile ground-colour diamonds, edges shared exactly;
  dark original-style backdrop beyond the map.
- **Screens:** menu/faction/password panels at largest integer scale
  (≤8×), EURMAP at original 4:3 CRT aspect; GAME OVER uses original
  art. Shells/effects depth-sorted with tall objects.
- Tests: `node tests/logic.test.js` (10) + `node tests/assets.test.js`
  (tile width/ground/anchor/baked-size invariants).

## Structure / Godot port path

- `js/logic.js` — pure data-driven simulation (no DOM), node-testable;
  port 1:1 to GDScript. `js/main.js` — canvas renderer + menu flow.
- `tools/extract_assets.py` — stdlib+PIL pipeline: original PAT/ICV/GDV
  → `assets/*.png` (integer NEAREST upscale) + `assets/data.js`.
  Deterministic rerun (same md5). `tools/make_renders.py` — PIL preview
  composites from the same assets/layout (no headless browser on VM).
- `tests/logic.test.js` — `node tests/logic.test.js` (10 tests).

Godot port: reuse extracted PNGs + level JSON shape, translate
`logic.js` state machine, custom iso renderer for z-order, design
1600×1200 (or 2560×1440 expand), export `.app` ad-hoc signed.

## Next phases

1. Max playtest feel: tick rate 9.1 vs 18.2, movement/camera zoom,
   nearest vs smooth.
2. Full campaign: 20 maps, Europe-map progression, passcode table
   complete, TOP 10, WIN/LOSE screens.
3. Audio capture, sprite-group correlation,
   Godot port + packaging.

## Playtest fixes (17 Dec 2026)

Max reported: movement not continuous, bullets unlike the original,
sand rendering over the tank. Root causes and fixes:

- **Smooth movement:** the renderer chased logic cells with a
  frame-rate-dependent ease, applied `dt` twice per frame for the
  player (camera + draw), moved shells at half their true speed, and
  lagged the camera exponentially — visible stutter/rubber-banding.
  Now logic records each cell step's start tick + duration
  (`fromX/fromY/moveStartTick/moveDurTicks`, mirroring the original
  two-phase half-step) and the renderer lerps sprite position over
  exactly that window at rAF rate (`logic.js interpPos`, fractional
  tick time). Player/enemies/shells all interpolate; sprite faces the
  direction of travel while traversing, logic heading when arrived;
  camera follows the interpolated player directly. Logic speeds and
  tick rate unchanged.
- **Bullets:** was a large glowing circle moving at half speed from
  the tank centre on the fire tick. Now: small elongated shell along
  the heading at turret height, spawning at the barrel next tick
  (original `DS:d48a` state), 1 cell/2 ticks with half-cell
  interpolation, range 8, terrain-height collision (above). No
  original shell sprite was identified in `TANK.PAT`, so the shell
  shape is a faithful approximation; speed/spawn/range/collision are
  from rules-notes §5 evidence.
- **Z-order:** every cell (including flat sand/road/pond sprites in
  front of the tank) depth-sorted against tanks, so foreground sand
  covered the hull. Now two passes: ground diamonds + flat terrain
  (anchor ≤ 19 native px) always below tanks; tall overlays
  (trees/houses/walls, anchor > 19) depth-sort by x+y against
  tanks/items/shells/effects. See `renders/tank-on-sand.png`.
- Tests: logic 14/14 (added interpolation continuity, shell
  spawn/speed/range, pond-vs-tall collision, z-order classes),
  assets 356/356.

## Logic fidelity audit (17 Dec 2026, Max: "y hệt logic game cũ")

Systematic audit of `remake/rules-notes.md` vs `js/logic.js`; every
deviation found was fixed. Summary by system:

- **Tick/update order:** 9.1 Hz divisor-2 (18.2 `-T` via `?tick=18.2`);
  timers → player → spawn/AI → shells → bombs/items; death/clear
  delays counted from the tick after they are set (5 / 50 ticks).
- **Player:** spawn (28,15) NW + 30-tick shield; respawn search
  y∈{16,15,17,14}, lives−1, upgrade reset 0, shield 30; lives=3
  spares (4 deaths); HP 1/1/2/2/3; turret rotates 45°/tick shortest
  way before moving; collision bounds/occupancy/impassable/height
  step |Δh|≤8; fire cooldown 4, shell next tick, 1 cell/2 ticks,
  range 8, type-2 at upgrade 4 or double-damage, damage stacks to 4.
- **Enemies:** all 20 level compositions/caps/intervals verbatim;
  weighted-random class; spawn points (0,0)/(0,16)/(0,31) cycling;
  AI state machine move/turn/fire/recoil, AI step 2 ticks, half-step
  commit, exact DS:02a1 turn-weight table (mask-indexed), un-aimed
  fire at cell boundary, bomber 50-tick bomb with 3×3 instant kill
  + neighbour tile transforms.
- **Terrain:** shell height rule (≥8), destruction via per-map BLD
  repeated up to shell type, gate wall cells x29–31/y14–17 block
  enemies + enemy shells while active, HQ instant-lose enemy-only.
- **Items:** exactly 1/kill, rotation codes 0–7, then +5/+10
  alternating, then upgrade variant; drop rejection by sprite-id
  ranges [0xab,0xc2]/[0xdb,0x139] plus enterable terrain, 4 tries; 300-tick lifetime,
  expiry blink; freeze/power/shield/gate/speed all 450 ticks;
  diamond bomb exact Manhattan-8 rows; airstrike 17×5.
- **Campaign/flow:** 20 maps extracted, ALLIES 0→19 / GERMAN 19→0,
  score/lives/upgrade/hiscore carry, airstrikes reset 3, bonus
  +10/unused airstrike +5/upgrade-item, Europe-map interstitial
  showing next passcode, full passcode table with original
  first-match collision bug (`CONFIG.originalPasscodeBug`, default
  true), copy-protection PAGE/LINE once per run (any 6 digits, as
  in the neutered original), pause MUSIC/SOUND/QUIT (QUIT abandons
  run, no TOP 10), TOP 10 seeded from shipped FAME.LST with name
  entry, persisted in localStorage.
- **HUD/DANGER:** ENEMY remaining, LIVES, AIR, upgrade-items counter;
  DANGER!! enemy x≥26 or enemy shell x≥26 & 11≤y≤20, blinking.

### DEVIATIONS / UNKNOWNS (best-evidence reading, needs original playtest)

1. Tick feel 9.1 vs 18.2 Hz — which is intended (rules §14 Q1).
2. Lives off-by-one reading (3 spares = 4 deaths) — Q2.
3. `LAYMAP.ADJ` past-EOF on maps 1–19 treated as zero (height from
   INF only) — Q3.
4. Airstrike rectangle exact offset by heading parity — Q8.
5. Gate item exact visual/height toggle; implemented as wall
   blocking enemies/shells (cells are already wall tiles) — Q5.
6. Upgrade increases restore full HP using the original 1/1/2/2/3 table;
   capped tier-4 pickups count toward bonus but do not heal. Fresh binary
   evidence is documented in `../UPGRADE-EVIDENCE.md`.
7. Freeze: spawn/AI/fire-timers halt, shells + bomb fuses continue — Q11.
8. HISCORE session-only (reset each run), not seeded from FAME — §9 Med.
9. Item drop rejection sprite ranges are Med-confidence — Q7.
10. Shell sprite shape approximate (none identified in TANK.PAT);
    speed/spawn/range/collision are evidence-based.
11. Audio beeps only; MUSIC toggle has no music yet (capture phase).
12. Tank sprite-group mapping by visual group; turret 8-step rotation
    tracked in logic, rendered with 4 heading sprites.

## Modern menu redesign (17 Dec 2026, Max: "sắc nét, không cần cổ điển")

All selection menus are now vector-drawn canvas UI at 1600×1200 —
no baked/blurry UI art. Military green/khaki/gold identity over the
dimmed Europe-map backdrop; system sans typography, gold focus ring,
accent bar + chevron, subtle pulse/scale on the selected item, and a
300 ms fade/slide transition between screens.

- **Main menu:** FACTION / PASSWORD / EXIT as large buttons with
  descriptions. Arrows/WASD + Enter, mouse hover selects, click picks.
- **Faction:** two large cards with sharp tank sprites, faction colour
  band (Allies blue / German red), campaign direction + level range.
  ←/→/A/D + Enter, hover + click.
- **Password:** 4 digit slots with blinking caret + modern digit pad
  (DEL/0/OK) and CANCEL button. Type digits, arrows/WASD move pad
  focus, Space presses the focused key, Enter submits, Esc cancels.
- **Europe interstitial / copy protection:** level + passcode panel
  with CONTINUE button; PAGE/LINE with 6 digit slots + same pad.
  (These screens previously had no draw code — now rendered.)
- **Pause:** MUSIC / SOUND toggle buttons showing ON/OFF state, QUIT;
  ↑/↓ select, ←/→ or Enter toggles, Esc resumes, click works.
- **Win / campaign victory / game over:** modern result panels with
  score and CONTINUE/TOP 10 button (Enter or click).
- **TOP 10:** striped table, name entry with caret when qualifying.
- Menu flow, passcode table (incl. original collision bug), campaign
  and gameplay logic are unchanged; logic tests 30/30, asset tests
  18,646/18,646. Renders in `renders/` are PIL approximations of the
  same layout constants (no headless browser on VM), not screenshots.

## Firing recoil fix (17 Dec 2026 playtest)

Max: no recoil when firing, and the bullet jerked backward before
flying out of the barrel. Root cause: `drawShell` added a decaying
+0.42-cell "settle" offset on top of cell interpolation, so during
the spawn-next-tick delay the shell slid backward toward the tank,
then flew forward. Fixes (render-only; logic spawn tick, 1 cell/2
ticks, range 8, cooldown 4 unchanged):

- **Shell motion:** `logic.js shellVisualPos` — shell appears at the
  muzzle (0.42 cells ahead of the firing cell), holds during the
  spawn delay, then travels at exactly 1 cell/2 ticks. Distance
  along heading is monotonic; no backward jerk, no pop.
- **Recoil:** firing tank (player + enemies) kicks opposite its
  heading — peak 8 screen px at 3x zoom (11 px for type-2 shells),
  ~35 ms attack, smooth recovery, settled by 220 ms
  (`logic.js recoilOffset`). Sprite offset only; logic position,
  collision, and camera untouched.
- **Muzzle flash:** subtle original-palette flash at the barrel tip,
  gone by 80 ms (`logic.js muzzleFlash`).

## Verification practice (standing, Max: "check trên VM luôn")

Every fix is verified on the VM before packaging: node test suites
(logic/flow/render/assets) plus headless simulation/render of the
changed behaviour (VM has node + python3, no browser). For firing:
`node tools/firing_sim.js renders/firing-strip.json` samples 60 fps
frames for all 4 headings + type-2 and asserts shell screen position
is monotonic forward from the muzzle and recoil peaks opposite the
heading then decays to 0; `python3 tools/make_firing_strip.py` draws
`renders/firing-strip.png` from those computed positions (PIL
composite, not a browser screenshot). `tests/render.test.js` wraps
the same assertions in the test suite.

## Wall destruction + tank stripe fixes (17 Dec 2026 playtest)

Max: shooting a wall showed a perpendicular square chunk before it
collapsed; tanks had stripe columns in front of the hull. Both were
baked-in data bugs, verified headless on the VM before packaging:

- **Wall chunk = BLD off-by-one.** The BLD table loads at DS:eb87 but
  destruction (0x544b) reads `[bx-0x147a]` = DS:eb86+tile, i.e.
  target = `bld[tile-1]`. The prototype read `bld[tile]`, so every
  wall took the NEXT wall's damaged sprite (stone wall 46 -> 61, the
  perpendicular chunk; fence 45 -> stone wall 60). Fixed in
  `js/logic.js transformTile` and `tools/extract_assets.py` (closure
  + per-tile `bld`); chains are now clean same-orientation
  progressions (46->60->90, 53->67->74->85, fences 40-45->89,
  houses 57->71->93). Logic destruction rules (BLD steps up to shell
  type, class<=4) unchanged. Render-only collapse transition added:
  terrain event -> old tall sprite sinks/fades over the damaged/
  rubble sprite for 300 ms with a dust puff (`logic.js collapseAnim`,
  depth-sorted with tall overlays); impact explosion as before.
- **Tank stripes = overlay spans as own columns.** Barrel spans
  (bottom a 32-39 vs hull profile a 43-56) are interleaved before the
  hull column they belong to in NW/NE headings; sequential-column
  compositing baked them as separated stripe columns. Same family as
  the tile overlay fix. `extract_assets.py` now shares the following
  column for spans with `a <= max(a)-14` (also cleans item/fx
  sprites: upgrade medal, explosion3). All 32 tank sprites audited:
  no transparent gap/stripe columns, widths consistent per group
  (playerAllies 28/28/28/28 was 28/28/31/31; enemy0/1/2 34-35,
  enemy3 26, enemy4 26-27, playerGerman 27-28, bomber 25-27).
  Before/after sheets: `renders/tank-sheet-before.png`,
  `renders/tank-sprites.png`; destruction sequence:
  `renders/destruction-strip.png` (PIL composites, no browser on VM).
- **VM verification:** `node tools/destruction_sim.js` drives real
  shells into every destructible tile type on all 20 maps (1,440
  shots type-1+type-2, 1,360 transforms) asserting exact
  `bld[tile-1]` chains, no glitch frame, terrain events, collapse
  monotonic; `tests/destruction.test.js` wraps it. Asset tests now
  decode tank PNGs and assert no stripe/gap columns. Suites: logic
  30/30, flow 7/7, render 6/6, destruction 3/3, assets 18,662.
  Assets regenerated deterministically (data.js md5 stable on rerun).

## Input responsiveness + full key audit (17 Dec 2026 playtest)

Max: Up not registered on first press, Left moved immediately; turn
first, then move while held. Plus full audit of all other keys.

**Root causes found on VM:**
1. Spawn faces NW (= Up) and the NW cell (27,15) is impassable, so a
   first Up press produced no turn and no move — invisible — while
   SW (Left) is passable and turn+move showed at once.
2. Input was a raw key-state object sampled only on 9.1 Hz ticks:
   taps shorter than ~110 ms between ticks were dropped entirely,
   and releasing during the 2-4 tick turret turn cancelled the move.
3. Fixed priority Up>Right>Down>Left: a held/stuck key shadowed
   later directions. Sprite heading also only changed at turn end,
   so a registered turn looked like nothing happened for 220-440 ms.
4. Other keys: Ctrl did not fire; holding Alt drained one airstrike
   per tick; Space confirming faction leaked into gameplay fire;
   holding N or A/D in pause flipped toggles via key repeat; no blur
   handling (stuck keys after focus loss).

**Fix — input latch (`logic.js createInputLatch`, fed by main.js):**
every physical press is recorded until a tick consumes it. Direction
tap = turn to heading then stop (move only while held, Max's rule;
release during turn completes the turn and stops); tap in the
already-faced heading steps one cell, queued past the move gate.
Held direction = latest key wins, fallback to other held keys on
release, aliases (ArrowUp+KeyW) independent. Player sprite faces
targetHeading the tick input registers (turn visible before move);
logic heading/fire direction and all speeds/turn rates unchanged.
Fire Space/Ctrl tap latched (queued through cooldown), hold =
autofire 4-tick cooldown. Airstrike Alt + Shift/X fallback (browser
Alt-menu pitfalls) edge-triggered once per press. Repeat ignored for
gameplay/confirm/Esc/N/pause-toggles; latch cleared on start, pause,
win/lose, and window blur; arrows/Space/Alt/Ctrl preventDefault.

**VM verification:** `node tests/input.test.js` — 43 tests driving
keydown/keyup between ticks for all 4 directions (tap/hold/switch/
opposite/alias/blur/repeat), fire Space/Ctrl (tap/hold/cooldown/
turning/moving), airstrike Alt/Shift/X (edge, held drains one), and
main.js harness for menus, password + PAGE/LINE pads, pause, TOP10
name entry, preventDefault, no menu-key leak. Suites: logic 30/30,
flow 7/7, render 6/6, destruction 3/3, assets 18,662, input 43/43.

## Turn + held-key retarget fix (17 Dec 2026 playtest)

Max: "khi dang quay phai, bam len tren thi thanh quay trai", then
clarified he presses AND HOLDS the new direction to move
immediately, and still hit the bug. Two failed iterations:
(1) sprite jumped straight to targetHeading (instant flip);
(2) committed turn direction, so a held retarget spun the long
way round — reproduced headless: hold Right from spawn NW
(turretStep 4->5, turning right), press+hold Up mid-turn ->
steps 6,7,0,1,2,3,4 (7 ticks through SE/SW sprite headings)
before heading NW, no movement meanwhile. That long spin is
what Max saw.

Fix: `rotateTurret` always takes the shortest path from the
current turret step (exact opposite keeps current turn direction
if mid-turn, else +1/clockwise), sprite tracks turretStep
(step 0..7 -> headings 0,1,1,2,2,3,3,0, at most one heading
change per tick, no flip). Max scenario now: step 5 -> 4 in one
tick, heading NW, moves NW the same tick while held. Movement
waits for alignment, so the tank never moves in a direction
other than the held key and never takes the long way.

## Direction change while moving fix (17 Dec 2026 playtest)

Max: "khi xe dang di chuyen, toi chuyen huong thi dang khong
nhan phim" — changing direction while moving was not registered.
Reproduced headless, three root causes: (a) a tap during cell
traversal was cancelled the next tick by the older key still
held (target snapped back); (b) a short hold released before the
cell boundary turned but never moved; (c) rotation during
traversal was invisible (sprite faces travel direction) and
snapped at the boundary, so a held change looked unregistered
for up to 4 ticks.

Fix: direction presses at any phase (idle/turning/moving/firing)
queue as `pendingDir` with press sequence (latch now reports
`fresh`/`seq`); a stale older key still held cannot cancel a
newer queued press. The current cell step finishes smoothly
(no hidden rotation), then the tank turns shortest to the queued
heading, then moves that way: held = continuous movement,
queued-while-moving = one cell even if released before the
boundary, tap = turn only (tap facing the heading = one cell).
Release during an idle-started turn still stops after turning.

VM verification: `node tests/turn.test.js` — 10 tests: Max exact
held scenario; exhaustive mid-turn retarget (640 cases, shortest
leg + sprite agreement); held-key exhaustive (8 turret steps x
initial held x new held = 128, final heading + first movement =
new direction, rotation = shortest distance); tap preserved;
moving exhaustive press+hold at every movement phase x all
direction pairs (96 cases, no wrong-direction cells, no stall);
tap-while-moving with old key held (48 cases); short-hold
released before boundary; direction press right after firing.
`node tools/turn_sim.js` + `tools/make_turn_strip.py` render the
Max scenario frame strip from simulated positions. Suites:
turn 10/10, input 43/43, logic 30/30, flow 7/7, render 6/6,
destruction 3/3, assets 18,662.

## Heading-repeat fix (17 Dec 2026 playtest)

Max: "khi toi huong len tren, di chuyen, dung lai. roi bam nut
len tren thi xe quay sang trai" — facing Up, move, stop, press Up
again and the tank turned left. The clean scenario already moved
forward headless; the turn came from stale queued intent: taps
queued between ticks were delivered before a newer held press
(latch `consume` prioritised `pendingTaps`), and `step()` ignored
the latch's `fresh` flag, so an older queued direction could
rotate the tank after the new press. Reproduced: two Left taps
queued between ticks, then press+hold Up — taps delivered first,
tank turned to SW before the held Up took over.

Fix: latest press wins everywhere — a new direction `keyDown`
drops superseded queued taps in the latch; a fresh press in
`step()` always replaces `pendingDir` regardless of seq (only a
stale held key is ignored, preserving direction-change-while-
moving); facing is the logic heading even while the turret is
still settling onto its step, so re-pressing the faced direction
always moves forward (tap = one cell, hold = continuous) with
zero rotation, after moving/turning/firing/blocked stops. Turret
step settles exactly on `heading * 2` when aligned.

VM verification: `node tests/turn.test.js` — 13 tests (3 new: Max
exact scenario tap+hold, stale-tap supersession, same-direction
re-press exhaustive 4 headings x move/turn/fire/blocked priors x
tap/hold = 32 cases, zero rotation + forward cell). Suites:
turn 13/13, input 43/43, logic 30/30, flow 7/7, render 6/6,
destruction 3/3, assets 18,662.

## Z-order spots + move/fire/turn fix (17 Dec 2026 playtest)

Max: "1 so cho tren map con bi loi, di chuyen vao thi tank khong
o ben tren ma bi de len" + "khi vua di vua ban thi chuyen huong
van loi".

Z-order root causes (audit all 20 maps, 20,480 cells): anchor-only
classification depth-sorted passable tall vegetation as tall —
253 cells (palms/bushes anchor 24-52, height 0, e.g. level-0
tile-6/7) — so driving into a grove put the front palm's canopy
over the tank; low impassable fences (anchor 19, height 8, 20
cells, tile-44 kin) were ground-pass, so tanks behind them drew
over the fence; entity depth from the interpolated position
crossed neighbouring tall tiles' x+y mid-traversal, flipping
draw order halfway through a cell step. Fix: `logic.js
isTallTile` (tall = impassable AND (anchor > 19 OR height >= 8);
all passable terrain is ground, below tanks) + `entityDepth`
(logic cell + bias, stable through traversal: over own/behind/
same-depth tiles, under genuinely-in-front tall tiles). Renderer
and `tools/make_renders.py` mirror it; `tools/make_zorder_strip.py`
renders before/after (`renders/zorder-strip.png`, PIL composite).

Move+fire+turn root causes: a direction change queued while
traversing did not rotate until the cell boundary — sprite faced
travel, so the press looked unregistered for step+turn (up to ~8
ticks) while firing/recoil masked it further; and a pure
between-ticks tap while moving only turned (never moved), unlike
a short hold seen by a tick. Fix: `pendingDir` applies
immediately, turret rotates during traversal (sprite tracks it
via `visualHeading`), aligned by the boundary and moves the new
way at once; movement still waits for alignment + move gate, so
no wrong-direction cells; tap queued while moving moves one
cell, same as short hold. Latest-key-wins, same-direction
forward, tap-turn-from-idle preserved.

VM verification: `node tests/zorder.test.js` 5/5 (20-map audit:
253 passable tall-anchor cells ground, 20 fences tall, 7,970 tall
overlays; draw-order + depth-stability + renderer wiring);
turn 16/16 (new: move+fire+hold-turn exhaustive 216 cases,
move+fire+tap-turn, turret-rotates-during-traversal); input
43/43, logic 30/30, flow 7/7, render 6/6, destruction 3/3,
assets 18,662.

## Direction-change drift fix (Mac playtest)

The turret/intent fixes left the entire old cell interpolation running
for up to four ticks. Camera follow used that same position, so a new
heading still visibly travelled SW before travelling NW. Cell-only
tests did not observe this render-time drift.

Direction keydown now rebases interpolation at the displayed position
and settles only the already reserved cell fraction in at most half a
tick (~55 ms at 9.1 Hz), without teleporting. The move gate shortens to
match; the next cell still waits for normal shortest-path alignment.
The same shared helper handles tick-only input. Normal cell speed,
turret rate, collision cells, latest-key/tap/fire behavior stay intact.
The final interpolated fraction counts as moving for queued tap intent.
The brief accelerated settle is intentional; no extra old-heading cell
is committed in response to a retarget.

Regression: turn suite samples all 1/16-tick phases for Left->Up at
normal and speed-item rates, tap and held (192 cases), checks continuous
positions, bounds old travel to the reserved fraction and half a tick,
and requires the first new cell to be Up after alignment. Input suite
also checks actual main.js keydown wiring across 64 fractional phases.

Mac verification: turn 17/17, input 44/44, logic 30/30, flow 7/7,
render 6/6, destruction 3/3, zorder 5/5, assets 18,662 checks.
Bundled HTML input/flow harness also passes with 701 data-URI assets
and no external markup references. Interactive browser verification
and leaving a verified game tab open were blocked: browser automation
requires unavailable approval and the alternate browser host is offline.

## Sand follow-up: bound settle distance as well as time

Max's sand report exposed a remaining error in the previous fix: the
55 ms limit could still rush nearly a complete cell to the old reserved
destination. The previous synthetic test explicitly allowed that full
remaining distance. Actual map-0 sand reproduces this excessive travel.
There is no sand-specific movement delay: sand sprites 82/97 in maps
0–2 are passable at height 0, use the common four-tick gate, and are
ground-pass terrain. Tile IDs are local to each map; tests identify
terrain by original sprite ID, not tile number. Road sprites 131/138
and grass sprite 48 have the same input/interpolation path.

The shared settle helper now chooses the nearest cell centre. In the
first half of travel it cancels the uncompleted reservation back to
the departure cell; in the second half it finishes to the destination.
Interpolation rebases without teleporting, stays within half a cell,
and completes within half a tick (~55 ms at default rate). Retargets
cannot extend settling. The departure cell is reserved against enemy
entry until traversal ends so cancellation cannot overlap another tank.
Normal travel speed, turret rate and tap/hold/latest-key/fire semantics
are retained. Tests distinguish cancelling a reservation from starting
a new travel step; the first new step must use the requested heading.
This supersedes the previous section's always-finish-cell behavior.

Regression coverage: 19,296 cases over 201 actual map routes (36 sand,
33 road, 132 grass), all 12 changed-direction pairs and every 1/16-tick
movement phase at normal/speed-item rates. Sand includes all three
sand maps (0, 1, 2), including Left->Up. A separate main.js harness drives
real Left/Up key events through rendered frames on actual level-0 sand
at all 64 phases, holding Left while pressing/holding Up, and checks
that old-axis motion ends and no additional SW cell starts. Existing
tap/fire/turn/input/flow/asset/destruction/zorder suites remain required.

Mac verification after the sand fix: turn 19/19, input 45/45, logic
30/30, flow 7/7, render 6/6, destruction 3/3, zorder 5/5, assets
18,662 checks. The rebuilt HTML also passes the input/flow harness.
HTML: 1,767,214 bytes, 701 inline PNG assets, no external markup
references. Visual browser playtest and leaving a verified tab open
remain blocked: browser host unavailable; native Chrome access denied.

## Log 5 continuation verification

Preserved the partial fixes already in the source: player sprite selection
uses `p.heading` directly, independent of old travel interpolation, turret
steps and settling. The observed 2–16 ms heading-to-draw interval is the
next animation frame, not evidence of a delayed heading. The raw Log 5
and a video were unavailable, so the reported remaining visual delay is
not independently reproduced.

The blocked-W regression checks both reported map positions, idle and
four unfinished-travel phases, first frames at 2/16 ms, then every 10 ms
through qualification, settling and collision. It inspects the actual
player image passed to canvas; a single W keydown must keep drawing Up.
The cactus source audit checks all 20 maps against original files and
shoot/drive regressions cover all three variants, player/enemy shells,
player/enemy arrival, cancellation and matching sand ground colour.

## Reward audit and HELP

Pickups previously used the reserved destination cell, so rewards could
vanish before the sprite arrived, even after a cancelled step. Collection
now happens on arrival, before reserving another step. Drop placement
keeps the original sprite exclusions and four tries, and also rejects
impassable cells and HQ cells. Four rejected attempts can still yield no
drop; no flood-fill guarantee is made about isolated passable cells.

Upgrade pickups now match the original HP write: each actual tier increase
restores full HP to the new maximum 1/1/2/2/3. At tier 4 the original
branches around the HP write, so capped pickups grant no healing.
Each upgrade still adds +5 to the eventual level-clear bonus, including
at the cap. Level 4 uses type-2 shells. Other reward mechanics were
verified rather than changed.

Every pickup shows a two-second confirmation. The HUD displays current
HP/capacity, upgrade level, and independent FREEZE/POWER/SHIELD/GATE/SPEED
countdowns. Repeated timed pickups refresh their own 450-tick duration.
That is about 49.5 seconds at 9.1 Hz (24.7 at 18.2 Hz); the HUD rounds
remaining seconds up. Pause and HELP do not advance timers.

HELP is available from the main menu and pause menu. It uses the actual
item sprites, English names, effect/condition descriptions and controls.
Enter/Space/Esc/Backspace or the mouse BACK button returns to the caller;
opening it from pause keeps the same run paused.

| Item | Implemented effect | Audit result |
| --- | --- | --- |
| Extra life | +1 spare life | Verified; pickup feedback added |
| Diamond bomb | Kill enemies within Manhattan radius 8; normal kill score/drops | Verified; targetless pickup now has visual feedback |
| Airstrike | +1 charge; Alt/Shift/X spends it on 17×5 area ahead | Verified; AIR counter and feedback |
| Freeze | Pause spawning, AI and enemy fire timers for 450 ticks; shells/fuses continue | Verified; countdown added |
| Power | New type-2 shells plus ×2 hit damage while active (4 damage on new shots) | Verified; countdown added |
| Shield | Block tank shell and bomb damage for 450 ticks; not HQ damage | Verified; countdown added |
| HQ gate | Block enemy tanks/shells at HQ perimeter for 450 ticks; not tank shield | Verified; countdown added |
| Speed | Halve duration of new player steps for 450 ticks | Verified; countdown added |
| Score +5 / +10 | Add score and update session high score | Verified; pickup feedback added |
| Upgrade | Increase level through 4 and restore full HP; capped bonus only; stronger level-4 shots; +5/pickup at clear | Fixed to original healing branch; tier art, HP/level/feedback verified |

`node tests/items.test.js` covers all eleven kinds through the actual
pickup path and canvas HUD, expiry/refresh, simultaneous effects,
arrival/cancellation/continuous movement, damage, freeze, gate, speed,
airstrike use, upgrade levels/cap, drop rotation/variant codes and lifetime.
The flow suite covers HELP keyboard/mouse entry, icons/text and return
to menu or the unchanged paused run.


## Local co-op implementation

See [player instructions](../README.md), [implementation specification](../TWO-PLAYER-RESEARCH.md), and [original tier evidence](../UPGRADE-EVIDENCE.md). Main menu SINGLE/MULTI/HELP/EXIT, per-mode NEW GAME/PASSWORD, independent input latches and Ready/release fences are implemented. P1 uses WASD + Space/F, Q/E AIR; P2 arrows/numpad 8/4/2/6 + Enter/NumpadEnter/Num0/Backslash, Slash/NumpadDecimal AIR. Pause HELP shows both profiles.

Canonical `players[]` holds each actor's life, upgrade and buffs; single-player accessor aliases preserve existing callers. Three spare lives each, friendly fire off, shared score and three AIR per level. Respawn consumes only the dead actor's spare and retries blocked cells; 90 unfrozen ticks with no active actor and blocked paid replacements loses. Eliminated partners return with zero spares on level clear. Shared world systems tick once.

Two independent HUD panels and a midpoint camera fit both active tanks. Safe camera padding is 112 canvas pixels, increased from the design's 96 after extracting taller tier art. Shells retain shooter/life identity so a respawn or partner's POW cannot alter orphan-shell damage. Separate solo/team scoreboards share the existing browser-local persistence.

Art now selects each faction's actual tier 0–4 and heading (the previous fixed player art was tier 1). Reproduce assets and the sheet with `tools/extract_tank_tiers.py` and `tools/make_tier_sheet.py`, then build with `tools/make_single_file.py`. Run the tier exporter again after any full legacy asset extraction. The default builder refreshes both `../BattleEurope.html` and `../../docs/index.html`.

Regression coverage includes both actors, all item types, life/respawn boundaries, key chatter and fences, all-map camera bounds, actual tier rendering, HELP/menu flows, and the self-contained builds. Browser automation uses controlled Canvas/DOM fixtures; physical keyboard rollover and native browser rendering still require a playtest. No gamepad, versus or online mode is included.


## Shell visuals

Approved art comes from `../SHELL-LEVELS-SPRITES.png`: damage 1 uses the small
shell, damage 2 the fire ring, and damage 4 the POW comet. Transparent PNGs
are 26×8, 38×12 and 54×18 canvas pixels. Each sprite is normalized along +X,
then rotated onto the four isometric barrel axes. The renderer captures the
visible tank muzzle at fire time, including unfinished movement, and compensates
for each PNG’s measured head/tail axis. The tail stays behind the head. Selection
mirrors existing damage rules, including shooter life and orphan POW expiry;
movement, collision, damage and recoil logic are unchanged.

Run `python3 tools/extract_shell_sprites.py` to crop/key/normalize the approved
sheet and refresh the shell manifest (also rerun after full legacy asset
extraction). Run `python3 tools/make_shell_comparison.py` for the
[comparison](../SHELL-TYPE-COMPARISON.png) and
[tank firing render](../TANK-FIRING-COMET.png), both PIL composites showing
actual game scale in all four directions. `node tests/render.test.js` checks
profile selection, RGBA PNG sizes, head anchors, actual canvas draw calls,
rotation and co-op POW ownership/expiry, alongside existing motion/recoil checks.
The default `tools/make_single_file.py` embeds these assets into both HTML
builds; `tests/build.test.js` verifies all 736 embedded PNGs and co-op startup.


The [alignment playtest fix](../SHELL-ALIGNMENT.md) documents 480 spawn/mid-flight
samples covering every tier, faction, heading and damage while idle or moving.
Worst raster head error fell from 64.404 to 0.207 canvas pixels; perpendicular
barrel-axis error fell from 34.682 to 0.183 pixels. Native barrel-tip calibration
is maintained in `extract_tank_tiers.py`; the head/core-axis calibration comes
from the final PNG pixels in `extract_shell_sprites.py`. The preview tool now
consumes actual renderer draw calls and asserts raster error bounds. Both HTML
builds repeat the placement checks. Shell launch offsets and muzzle flashes
share the same per-sprite muzzle. Logic is unchanged.
