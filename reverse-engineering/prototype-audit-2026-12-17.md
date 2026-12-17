# Battle Europe prototype logic audit — 17 Dec 2026

Scope: `remake-prototype/js/logic.js`, `js/main.js`, shipped tests/data, `remake-prototype.zip`, `reverse-engineering/logic-report.md`, and `reverse-engineering/extracted/`. This is a static audit, not execution of the original DOS game. The REA service was unavailable according to `logic-report.md`; I treat its Ghidra-derived findings and addresses as the supplied evidence. Severity ranks behavioral mismatch against that evidence.

## Findings by area

### Movement, turn, input timing

- **Critical, fixed: old cell could finish after retarget.** In `logic.js` (`interpPos`, `settlePlayerMove`, `step`) and `main.js` keydown, the earlier fix capped settle time but still targeted the old reserved cell, allowing nearly one full cell of old-axis travel on an early press. Real level-0 sand routes reproduce it. New behavior settles at nearest cell center: before midpoint cancel reservation to departure; after midpoint complete to destination. It rebases smoothly, bounded by half a cell and 0.5 tick (~55 ms). Departure cell is reserved until interpolation completes to prevent enemy overlap after cancellation. This meets Max’s requirement; it is not asserted as original DOS behavior.
- **Unknown: exact original player input/turn timing.** `logic-report.md`, Input/audio: IRQ1 scan-code state and queued translated keys (`TANK.EXE 1000:9424–9445`, ISR `1000:9483–94eb`), but the complete binding map was not validated and no player movement/turn tick values are given. REA report says gameplay cadence is unresolved. Current 9.1 Hz, four ticks/cell and 45°/tick are project rules-note claims. Recommendation: compare with a runnable original before altering constants or turn policy.
- **Unknown: original partial-cell response to a direction change.** Nearest-cell settling is specifically Max’s responsiveness requirement. No REA evidence establishes cancellation versus finishing. Preserve pending controlled reference playtest.

### Terrain and sand

- **Confirmed data fact; no sand-specific gate found.** `assets/data.js`: level maps 0–2 use sand sprites 82/97, passable, height 0; common `playerMoveTicks:4` applies. `cellPassable` and interpolation are shared for sand/road/grass. REA `logic-report.md`, Assets/maps describes `LAYMAP`, `.IDX`, `.INF` loading (`TANK.EXE 1000:351c–3605`); README’s prior audit identifies height/passability from INF. Tests now cover actual map routes: sand in levels 0–2, road and grass, not flattened terrain.
- **Unknown: `.ADJ` past EOF on maps 1–19.** Existing README lists zero fallback / INF-only height as open Q3. Recommendation: trace binary read behavior for short `.ADJ` before changing terrain.
- **Unknown: complete original collision edge cases and visual depth.** Current collision uses bounds, occupancy, impassable and height delta ≤8; project README says this follows rules notes. REA report alone does not provide the gameplay collision routine. Web renderer’s camera/depth is a port choice; supplied disassembly report establishes VGA display/page flip, not equivalent isometric ordering.

### Shells

- **Project rules-note match, not independently proven by logic-report:** `logic.js` and README claim next-tick spawn, one cell/2 ticks, range 8, collision at terrain height ≥8, and BLD transform. `logic-report.md` documents asset/map loading but does not show these gameplay routine traces; cited `remake/rules-notes.md` is not present as a standalone working file or separate zip member. Treat constants as prior project evidence, not fresh REA confirmation.
- **Known visual approximation:** shell form is synthesized; README says no shell sprite was identified in `TANK.PAT`. Keep pending evidence.
- **Unknown:** exact original muzzle position, frame cadence, and collision corner cases. Recommend targeted routine trace or original-game test; no speculative changes.

### Enemy AI

- **Prior rules-note match:** `logic.js` tables and `enemyAI`; README lists 20-level compositions/cap/interval (`DS:011f`, `00df`, `00f3`), turn weights (`DS:02a1`, reported byte-verified), spawn points and state machine. `logic-report.md` itself does not expose these game routine traces, so this is not independently revalidated here.
- **Unknown:** RNG algorithm/sequence equivalence (`mulberry32` in prototype) and exact blocked-turn interleaving. No RNG evidence in logic-report. Leave unchanged pending trace or reference runs.
- **Unknown:** exact fire/recoil timing around enemy half-step; only summary claims are present. No blind edits.

### Items

- **Known documentation conflict / original effect unknown:** README overview says gate item becomes shield; later fidelity audit describes gate timer/cell walls and lists exact visual/height behavior as Q5. Current code has `gateTimer` and gate-cell checks. Resolve the stale overview and trace item behavior before changing logic.
- **Unknown/medium evidence:** drop rejection ranges are explicitly Q7 in README; current code uses them and four tries. Upgrade healing, freeze treatment of existing shells/bombs, expiry blink and other details are also open in README. Keep current behavior pending evidence.
- **Prior rules-note match only:** item rotation, durations, bomb and airstrike geometry are documented in README, but not independently evidenced in `logic-report.md`.

### Passcode and entry flow

- **Intentional product difference:** `CONFIG.copyProtection=false`; README says original PAGE/LINE prompt is neutered / once-per-run and keeps it off by default. Not a gameplay defect; enabling it needs product direction.
- **Prior rules-note match only:** `PASS_CODES` and first-match collision option are documented in README; logic-report does not include the passcode routine/table. Complete correctness of all 40 values remains **unknown** until compared with a source transcription or traced executable.
- **Intentional web-flow differences:** faction-first menu and optional password level-jump are documented. `logic-report.md` confirms `PLAY.BAT` starts TITLE then TANK, not these web menu semantics.

## Critical fix and regressions

Only the user-reported movement issue was changed. The settle helper picks the nearest cell center and protects the departure cell while the old traversal is active. Regression coverage uses real map cells and sprite IDs, all 12 changed-direction pairs, each 1/16-tick phase and normal/speed-item rates across sand, road and grass. A main.js frame-driven level-0 sand test presses Left then Up at all phases while Left remains held and checks interpolation, bounded old-axis travel and first new cell. It rejects any extra old-direction cell.

## Deliberately left

No changes to uncertain constants or mechanics: 9.1 vs 18.2 feel, original direction-turn policy, `.ADJ` fallback, airstrike offset, gate visual/effect, upgrade healing, freeze semantics, HISCORE persistence, item ranges, RNG, shell art or 8-step turret art. README has stale/conflicting overview statements (gate item, one-level description, copy protection); product intent or source notes should settle them before editing behavior.

## Verification and delivery

All suites passed: assets 18,662; destruction 3; flow 7; input 45; logic 30; render 6; turn 19; zorder 5. Build inlines 701 PNG assets; external references and bundled input/flow harness are checked. Interactive browser review was unavailable: browser host reported unavailable and Chrome access was denied, so no verified tab could be left open. No commit, push or install.
