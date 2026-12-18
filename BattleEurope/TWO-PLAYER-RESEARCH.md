# Battle Europe SINGLE / MULTI implementation specification

**Status: implemented; baseline design retained below.** Updated 17 December 2026 against commit `63f946e` on `battle-europe-main`. MULTI means two local cooperative tanks on one keyboard defending one HQ. It does not mean versus or online play. This revision replaces the earlier “add LOCAL CO-OP beside FACTION” menu and solo-only-password proposals.

The research-only restriction below was superseded by Max’s explicit implementation approval. The implementation includes co-op, tests, HELP and rebuilt offline/Pages artifacts; no commit or push is authorized. Final implementation adjustments: upgrade increases restore full HP (cap remains bonus-only, verified in UPGRADE-EVIDENCE.md); camera safe padding is 112 instead of 96 to fit tall tier art; solo singleton accessor aliases and optional actor parameters preserve existing callers.

## 1. Scope and binding decisions

| Decision | Specification |
| --- | --- |
| Main menu | **SINGLE / MULTI / HELP / EXIT**, in that order; SINGLE selected on fresh load |
| Mode identity | Internal `mode: 'single' | 'multi'`; one or two player slots respectively. MULTI always co-op, same faction and campaign level |
| Controls | P1 WASD + Space/F; P2 arrows + Enter/numpad; exact aliases and transition handling below |
| Friendly fire | Off: allied shots pass through teammates and do not cancel allied shots |
| Camera | SINGLE retains its existing camera. MULTI uses projected midpoint follow + fit-both zoom, without a movement tether |
| Lives | Three spare lives **per player**, one initial active tank each; reserves are not shared |
| Score/airstrikes | One team score and one team airstrike pool, starting/resetting at three total charges |
| Personal effects | HP, upgrade, shield, speed and power belong to the collector; freeze/gate affect the shared world |
| Campaign | One shared map/faction/passcode progression; passcodes select a starting level in the selected mode, not an exact saved game |
| Difficulty | Existing 60-enemy composition, cap, spawn intervals, HP, damage and AI unchanged initially |
| Exclusions | No versus, online, gamepad implementation, custom key-remapping editor, split-screen, drop-in/out, mid-game save or new art pipeline |

These are explicit defaults, not unresolved implementation choices. Max's requested SINGLE/MULTI labels, primary controls and friendly-fire-off rule are mandatory. The life economy/catch-up rule, shared AIR pool and blocked-respawn safety rule are product defaults that Max can change before authorizing implementation; see section 13. None is a missing technical input for this document.

## 2. Source evidence and compatibility boundary

The current remake is a DOM-free fixed-tick simulation in [logic.js](remake-prototype/js/logic.js), a canvas/menu controller in [main.js](remake-prototype/js/main.js), input filtering in [input.js](remake-prototype/js/input.js), and diagnostic logging in [debuglog.js](remake-prototype/js/debuglog.js). One `step` advances the whole world; rendering interpolates positions between ticks. Default logic frequency is 9.1 Hz; the existing turbo query uses 18.2 Hz. Do not call the world tick once per player.

Current maps are 32×32, with HQ cells (30,15), (31,15), (30,16), (31,16), and enemy entry cells (0,0), (0,16), (0,31). Enemy AI is weighted random turning and unaimed firing, not nearest-player targeting. [World/constants](remake-prototype/js/logic.js#L1), [enemyAI](remake-prototype/js/logic.js#L498).

The supplied [DOS analysis](../reverse-engineering/logic-report.md#input-and-audio) establishes keyboard/mouse/joystick routines but does not establish simultaneous two-human play or two-player rules. Joystick support alone does not prove multiplayer. The separately cited `remake/rules-notes.md` is absent; the [earlier fidelity audit](../reverse-engineering/prototype-audit-2026-12-17.md) records that evidence limit. This co-op is a remake extension, not a claim of restored DOS functionality.

Preserve SINGLE movement, first-frame facing, nearest-cell settle, fire cadence, reward outcomes, campaign order and existing passcode collision behavior while refactoring. UI entry changes intentionally because SINGLE replaces the old FACTION entry. Current **solo power survives respawn** because `powerTimer` is global and the respawn path does not reset it; preserve that behavior in SINGLE even after moving the timer onto its sole actor. MULTI deliberately clears only the dead actor's power on replacement. [applyItem](remake-prototype/js/logic.js#L433), [step/death](remake-prototype/js/logic.js#L746).

Existing terrain inspection established all **80** HQ-side candidate cells x=28, y=14/15/16/17 are passable across all 20 maps, ignoring occupancy; each has at least one cardinal exit. This does not prove two-tank navigation. Map 0 has a narrow x=28 lane and maps 6/9 have additional local constraints. No runtime hardware or original-DOS multiplayer test has been performed.

## 3. Exact menus, passcodes and input context

### 3.1 Screen graph and placement

Reuse existing visual components, faction cards, password pad, buttons and focus styles. Keep game-design resolution 1600×1200. Main buttons use the existing centered menu layout at x=470, y=512+132×row, w=660, h=104; four rows fit without adding a fifth entry.

| Screen | Ordered choices / action | Destination and Back behavior |
| --- | --- | --- |
| Main | SINGLE, MULTI, HELP, EXIT | SINGLE sets selected mode to `single`; MULTI sets `multi`; both open mode menu at NEW GAME. HELP shows both control sets and returns to Main with HELP selected. EXIT retains existing exit screen |
| Mode menu | NEW GAME, PASSWORD, BACK; title SINGLE or MULTI | NEW GAME → existing faction cards. PASSWORD → existing digit pad. BACK/Esc → Main, retaining SINGLE/MULTI selection |
| Faction | ALLIES / GERMAN; show selected mode in subtitle | Confirmation creates pending start at campaign level 0. SINGLE → gameplay with transition-key fence; MULTI → Ready. Esc → mode menu, NEW GAME selected |
| Password | Existing digits/DEL/OK/CANCEL; show selected mode | Use current `resolvePasscode` and first-match table. Successful code determines faction/level, even if a different faction was previously highlighted. SINGLE → gameplay; MULTI → Ready. Invalid code stays here with message. CANCEL/Esc → mode menu, PASSWORD selected |
| MULTI Ready | P1 panel, P2 panel; each with READY button; HELP and BACK | Own fire key or own mouse READY button marks that player ready; readiness is idempotent, not a toggle. Both ready + all gameplay controls released for one full animation frame → create game on next frame. No extra Enter-to-start action. HELP returns here with readiness reset; BACK/Esc returns to the originating faction/password screen |
| Gameplay | Mode-specific controls only | Esc → Pause. A P2 Enter fire press never dispatches a menu confirmation |
| Pause | RESUME, HELP, MUSIC, SOUND, QUIT | RESUME/Esc → same game, fenced inputs. HELP → mode-specific help then back to Pause with HELP selected. MUSIC/SOUND retain existing toggles; QUIT abandons run and returns Main, selected mode highlighted |
| HELP | Existing reward icons + actual rules; explicit SINGLE and MULTI control labels | Esc/Enter/NumpadEnter/Space/Backspace or mouse BACK returns exactly one screen to its caller, not directly to gameplay from Pause. Main HELP documents both modes; Ready/Pause HELP uses that context |
| Level clear / Europe / result | Existing progression screens, with mode label | Fresh confirm required. Continue preserves mode/faction/players' campaign state. Neither player chooses a separate level. Existing optional copy-protection flag remains once per run, not once per tank; default stays off |

Ready stores a **pending start** containing mode, faction, campaign index and origin screen. Do not initialize or tick a hidden game behind Ready/HELP. Returning to Password preserves its digits for editing; returning to faction preserves card selection. A new Main SINGLE/MULTI selection resets pending-start and ready flags. Each new run resets score, lives, upgrades and team AIR; do not inherit a previous run's fields accidentally.

Shared menu navigation accepts arrows/WASD, Enter/NumpadEnter/Space confirmation, Esc back, and mouse. Navigation can retain current repeat behavior; confirmations and pause/help transitions accept only non-repeat presses. F is fire/ready only, not a second global menu-confirm key. Ready accepts P1 fire only for P1 and P2 fire only for P2.

### 3.2 Transition fence: resolves Enter and Space conflicts

Track physical gameplay keys in a shared `rawDown` set independently of latch state. A genuine keyup removes its code immediately; the movement latch may still retain its existing 90 ms grace. For unfenced codes, keep sending repeated/duplicate gameplay downs to the owning qualifier: those events can reaffirm a held direction and must not be globally deduplicated. Fenced codes never reach a qualifier until released; the fence takes precedence over repeat/chatter handling.

On every screen transition, and on MULTI actor-life transitions (SINGLE retains its existing held-input respawn behavior):

1. Handle the triggering event in its **original screen only**. Screen changes never fall through into another screen's handler in the same keydown.
2. Revert any provisional heading via the existing clear/rollback behavior; clear affected action/qualified latches and preview state. Global transitions clear both actors; one death/respawn clears only that actor.
3. Add all currently held relevant codes, including the triggering confirmation code, to `blockedUntilUp`. Ignore their gameplay/ready actions until their keyup; do not deliver that release to an already-cleared latch as a new tap/fallback.
4. A new non-repeat down after release is required. An auto-repeat arriving after blur must also be quarantined until release, rather than treated as a fresh hold.

Ready → gameplay additionally requires all observed mapped gameplay controls up for one complete rendered frame; physical keys the browser never reported cannot be inferred. Show “Both ready — release controls to start” while waiting. P2 must release the Enter used to choose faction/password, then press again to ready, then release to start. Mouse readiness is supported for both panels and still observes the release fence. Blur/visibility loss pauses an active game, clears both inputs/raw state and invalidates old fences, and requires fresh input on return. In the new focus epoch an unfenced fresh non-repeat press can work immediately; a held-key repeat cannot reconstruct a hold. Do not keep an obsolete pre-blur fence that forces the first real W press to be ignored after a keyup was lost while unfocused. In Ready it also resets both ready flags, the released-frame barrier and any scheduled start, while preserving pending faction/level/mode. Ready cannot start while the page is unfocused/hidden; focus return requires both players to ready again. Do not use a timeout to assume a missing keyup occurred.

### 3.3 Campaign persistence and passcodes

`game.mode`, faction, campaign index and map index are shared for the run. ALLIES keeps ascending map order and GERMAN descending order. Continue carries team score/hiscore and each player's eligible life/upgrade state; temporary effects reset and team AIR resets to 3. Section 6 defines dead-player carry precisely.

PASSWORD is available after **either** SINGLE or MULTI. A passcode starts that selected mode at the resolved faction/level with a fresh economy. Existing duplicate-code first-match behavior remains; display the resolved faction/level in MULTI Ready so it is visible. A passcode does not encode lives, upgrades, team score, readiness, player locations or buffs. There is no new mid-game save feature. Pause/resume preserves the in-memory run; F9 exports diagnostics, not a restorable save.

Keep solo TOP10 at existing `be-top10`; use `be-top10-multi` for team records. Fresh co-op storage uses ten zero-score placeholder entries (display as empty); this allows current strict-positive qualification/insertion logic without comparing co-op teams to solo seeded names. Retain the current ten-character allowed-name policy; default co-op name is TEAM. Never erase or migrate solo records into co-op. Storage-denied fallback remains in-memory.

## 4. Controls, chatter isolation and ghosting acceptance

### 4.1 Exact MULTI bindings

| Action | P1 physical codes | P2 physical codes |
| --- | --- | --- |
| Move NW / SW / SE / NE | `KeyW / KeyA / KeyS / KeyD` | `ArrowUp / ArrowLeft / ArrowDown / ArrowRight`; aliases `Numpad8 / Numpad4 / Numpad2 / Numpad6` in the same order |
| Fire, held = autofire | `Space`, `KeyF` | `Enter`, `NumpadEnter`, `Numpad0`; compact-keyboard fallback `Backslash` |
| Airstrike, press edge | `KeyQ`; fallback `KeyE` | `Slash`; fallback `NumpadDecimal` |
| Pause | `Escape`, shared | `Escape`, shared |
| Global diagnostics | N smoothing, F8 input display, F9 log export | Same shared commands, not duplicated per player |
| Chatter signal | Backspace routed to P1's A guard only | No Backspace action or remap guard |

Aliases are always available; a key-remapping editor is not required. Pressing two fire aliases cannot bypass the one fire cooldown or double-fire in one tick. Retain the existing queued-tap-through-cooldown semantics. Airstrike aliases produce one activation per accepted press, never browser-repeat autofire. Do not add Ctrl/Alt/Shift as co-op gameplay actions; preserve their existing **solo** meanings. Browser/OS modifier shortcuts are not gameplay commands; ignore modified Ctrl/Meta/Alt key combinations in MULTI rather than turning Cmd+F into fire. Prevent default navigation/scrolling for assigned game keys while handling them, including arrows, Space, Enter and gameplay Backspace.

Bindings use physical `KeyboardEvent.code`; Enter and NumpadEnter are distinct. NumLock/layout can change `key`, so do not bind movement using translated characters. Optional numpad aliases do not make a numpad mandatory. [W3C code values](https://www.w3.org/TR/uievents-code/).

### 4.2 Reuse the existing filters, do not rewrite their timing

In `input.js`, supply a binding profile to **both** `createInputLatch` and `qualifyDirections`; both currently close over module-wide DIR/FIRE/AIR maps. Preserve existing solo defaults/signatures where possible. Construct one action latch + one qualified-direction latch per player with a callback bound to that player's slot/life. Main's router sends a code to exactly one actor; global commands are handled once.

Each qualifier retains its own held Map, active/tap/fallback/preview state and clock. Keep current behavior: immediate provisional heading on keydown; movement qualifies at **30 ms**; shorter releases roll back; qualified release grace **90 ms**; short duplicate down/up pairs do not end the original hold; repeats reaffirm a hold without stealing newer-direction priority. For P1 KeyA, a Backspace within **25 ms** invokes the existing guard requiring a continuous hold **over 100 ms**. Do not spread that workaround to P2 or add delays to both players globally. [Current latch/filter](remake-prototype/js/input.js#L1).

Use the same event/performance monotonic time domain as today. Route each keyup to the original owning player regardless of which player pressed most recently; only the screen/life fence can consume it. Preserve per-player preview origin so P1 short-tap rollback cannot restore P2's heading. The renderer must select each player's direct current heading on the first frame, independent of turret/recoil/old movement or camera zoom. [Facing/render path](remake-prototype/js/main.js#L173).

### 4.3 Ghosting matrix: hardware gate, not a software promise

Ghosting/rollover can suppress combinations before JavaScript sees them. Chatter filtering cannot reconstruct missing events. Two USB keyboards also do not give standard DOM events a reliable per-keyboard identity. F/Backslash/numpad are alternative combinations to test, not guaranteed repairs. [Microsoft explanation](https://www.microsoft.com/applied-sciences/projects/anti-ghosting), [UI Events](https://www.w3.org/TR/uievents/).

| Matrix ID | Physical combination / action | Acceptance / fallback |
| --- | --- | --- |
| G1 | All 4 P1 directions × 4 P2 arrow directions: 16 pairs | Both held directions remain stable for 2 seconds, then both release cleanly |
| G2 | G1 + P1 fire choice (Space/F) + P2 fire choice (Enter/NumpadEnter/Numpad0/Backslash): up to 128 four-key chords | Each present key is observed; both tanks move and maintain fire cadence. Compact keyboards skip absent numpad keys and must test Enter/Backslash |
| G3 | G2 while each player changes direction before releasing the old one: up to six held keys | Own latest direction wins; releasing new resumes own old direction only |
| G4 | Representative G2/G3 chords + Q/E and Slash/NumpadDecimal, including both airstrikes | May reach eight held keys. Both press edges are observed; no repeat drain or movement loss |
| G5 | P1 A plus Backspace chatter/duplicates while P2 holds Up+Enter, then swap P2 directions | Only P1 guard/preview changes; P2 remains stable. This checks delivered chatter, not absent hardware events |
| G6 | Same tests with numpad movement where available; NumLock on/off | Physical-code bindings remain consistent; no accidental menu confirmation |
| G7 | Both players firing/moving, then blur, pause, HELP and resume | No stuck holds, phantom resumed direction or leaked confirm/fire |

Run G1–G7 on the target Mac internal keyboard and one external keyboard; record OS/browser, observed received codes and failing chords. On failure, retest Space→F and Enter→Backslash/numpad before changing filters. If no usable same-keyboard combination exists, the honest fallback is another keyboard with suitable rollover or the later keyboard+gamepad adapter. Do not remove the A+Backspace protections or advertise universal compatibility. No hardware combination has been certified by this research.

## 5. Canonical state refactor and function contracts

### 5.1 Every current world field

Use `game.players` as canonical slots `[p1]` or `[p1,p2]`; mode/slot count is fixed for a run. Update all logic to these slots. A read-only `game.player` view may remain **in SINGLE only** for solo preview tools, returning `players[0]`; MULTI must not offer a silent P1 alias. Do not keep mirrored mutable root lives/upgrade/power fields.

| Current field(s) | Target ownership / exact name | Main functions to change/check |
| --- | --- | --- |
| `player` | Replace with `players[]`; actor `id` is `p1`/`p2`; team is allied | `createGame`, `spawnPlayer`, `nextLevel`, `step`, all `.player` callers |
| `lives` | `players[i].lives`, explicitly spare lives | `createGame`, `applyItem`, death/respawn in `step`, `nextLevel`, HUD/results |
| `upgrade` | `players[i].upgrade`, 0–4 | `spawnPlayer`, `firePlayer`, `applyItem`, death/nextLevel, HUD |
| `powerTimer` | `players[i].powerTimer` | timer phase, `firePlayer`, `stepShells`, `applyItem`, respawn/carry |
| `deathTimer`, dynamically assigned `deathSetTick` | `players[i].deathTimer`, `players[i].deathSetTick` | lifecycle helpers/`step`, respawn tests |
| `cfg`, `tick`, `phase` | Shared, same names; cfg read-only during run | `createGame`, `step`, frame loop |
| `faction`, `level`, `mapIndex` | Shared, same names | `createGame`, `nextLevel`, faction/password/Europe flow |
| `cells`, `tiles`, `bld` | Shared terrain; cells mutable, metadata reused | `tileAt`, `transformTile`, `dropItem`, cactus arrival, drawGame |
| `rng` | One shared generator; never reseed for each player | `createGame`, `spawnEnemy`, `enemyAI`, `dropItem` |
| `score`, `hiscore` | Shared team/session totals in MULTI; current meaning in SINGLE | `damageEnemy`, `applyItem`, bonus phase, TOP10/HUD |
| `airstrikes` | Shared team reserve, same name | `airstrike`, `applyItem`, nextLevel/clear bonus/HUD |
| `upgradesThisLevel` | Shared count of all upgrade pickups, including capped pickups | `applyItem`, clear bonus, nextLevel, HUD |
| `enemies`, `shells`, `items`, `effects`, `bombs` | Shared entity lists, same names | spawn/AI, combat, pickup and render phases |
| `remaining`, `toSpawn`, `composition`, `cap`, `spawnInterval`, `spawnTimer`, `spawnCycle` | Shared enemy/wave state, same names | `createGame`, `spawnEnemy`, `enemyAI`, `damageEnemy`, `step` |
| `itemCycle` | Shared drop rotation, same name | `dropItem` |
| `freezeTimer`, `gateTimer` | Shared world effects, same names | timer phase, spawn/AI, `cellBlocker`, shells, `applyItem` |
| `clearTimer`, dynamically assigned `clearSetTick`, `bonusApplied` | Shared terminal/bonus state, same names | `damageEnemy`, `step`, `nextLevel` |
| `hqDestroyed` | Shared boolean, independent of actor death | `stepShells`, result arbitration |
| `events` | One shared event list cleared once per tick | all effect producers; `playEvents` consumes once |
| New `mode`, `lossReason`, `respawnStallTicks` | Shared; loss reason is `hq`/`noPlayers`/`spawnBlocked` | create/start, lifecycle/result/HUD/logging |

### 5.2 Every current actor field and new lifecycle fields

| Current actor field(s) | Target |
| --- | --- |
| `x`, `y`, `px`, `py`, `fromX`, `fromY` | Same fields on each actor; destination/current cell, departure/history and fractional interpolation start retain current meanings |
| `moveStartTick`, `moveDurTicks`, `moveHeading` | Same fields per actor; never reuse P1's interpolation for P2 |
| `heading` | Same field per actor; drives facing and fresh shots directly |
| `hp`, `maxHp` | Same fields per actor; same armor table 1/1/2/2/3 |
| `fireTimer`, `stepRequested`, `queuedFire` | Same fields per actor; no shared fire cooldown/queue |
| `shieldTimer`, `speedTimer` | Same fields per actor |
| `alive` | Replace writable boolean with canonical `status: active/dying/waiting/out`; a read-only `alive` compatibility view means `status === active`. Update test fixtures that assign `.alive` rather than introducing a second mutable lifecycle authority |
| New identity | `id`, allied `team: players`, plus `lifeId` integer increasing on each successful placement of a new tank. Player ID never changes; another life does not reuse an old lifeId |
| New moved fields | `lives`, `upgrade`, `powerTimer`, `deathTimer`, `deathSetTick` from world table |
| New replacement ticket | `replacementReserved` boolean: one spare has already been debited for this pending tank; true while waiting, cleared on successful placement/level transfer |

An active MULTI actor has hp>0 at tick boundaries. `dying` has hp=0 and no collision/input; `waiting` owns a paid replacement ticket but no positioned tank; `out` has no current/future tank this level. SINGLE can retain its legacy one-tick lethal-hit observation internally, while all new co-op result logic normalizes lethal damage at the end of the impact tick. Section 6 pins replacement timing so this does not silently speed up respawn.

### 5.3 Function/caller changes

`createGame(data, opts)` gains mode (default single) and internal `playerStates` carry records containing id/lives/upgrade/lifeId. Fresh menu/passcode starts supply no carry. `nextLevel` finalizes death/ticket debits first, then supplies those records, new level, team score/hiscore, mode and existing config/seed. Legacy single-player opts.lives/opts.upgrade remain input-only adapters into p1; they do not recreate mutable root fields. MULTI must not interpret scalar legacy lives/upgrade options as both players' economy: use explicit per-player records for internal/test setup. Placement increments lifeId from each supplied prior-life value.

The following are design contracts, not code added by this task. Pass the selected actor explicitly to `spawnPlayer`, `settlePlayerMove`, `facePlayer`, `firePlayer`, `applyItem`, `killInDiamond` and `airstrike`; none may read an implicit singleton in MULTI. Keep world context first. `spawnPlayer` returns placement success and updates the selected slot only; failure cannot replace a partner.

`step` retains the existing scalar intent form for SINGLE. MULTI receives an array indexed by fixed player slot: `[p1Intent,p2Intent]`; undefined/absent entries mean neutral, and an omitted argument means both neutral. A legacy scalar intent object supplied to MULTI is an API error rather than an implicit P1 command. Normalize once at the boundary. It must never call itself per actor. `cellBlocker`/`cellPassable` use actor/team identity, all active players and a pre-move reservation snapshot. `dropItem` tests terrain/HQ with allied movement rules without using P1 as the definition of “player.” `stepShells`, `stepBombs`, `logMoveWait`, `createGame`, `nextLevel` and result arbitration must use the actor list.

Planned actor-explicit contracts are `spawnPlayer(state, slot, first, heading)`, `settlePlayerMove(state, actor, heading, tickFloat)`, `facePlayer(state, actor, heading, tickFloat)`, `firePlayer(state, actor)`, `applyItem(state, actor, kind)`, `killInDiamond(state, actor)` and `airstrike(state, actor)`. Placement returns success/failure; spare debit belongs to lifecycle, never to repeated `spawnPlayer` calls. SINGLE retains its initial (28,15) and legacy replacement order [16,15,17,14]; MULTI uses section 6's per-player preferences. A small `computeCoopCamera` helper in `main.js` returns center/zoom plus `zoomInDwellMs`/`zoomInActive` cache; it takes active-frame dt explicitly and can be tested through the existing VM approach without adding a public gameplay API.

Reuse entity-oriented `tryMove`, `interpPos`, `visualHeading`, `entityDepth`, `crushCactusOnArrival`, recoil math and destruction helpers. `fireShell` adds ownership metadata. `damageEnemy` remains one team score/drop/remaining-count path with its existing dead guard; attribution identifies the player where available but never awards two drops for two hits on an already dead enemy. `spawnEnemy` and `enemyAI` retain their behavior and call updated occupancy helpers.

Audit direct consumers in `tests/logic.test.js`, `turn.test.js`, `input.test.js`, `items.test.js`, `tile-source.test.js`, plus `tools/firing_sim.js`, `turn_sim.js`, `destruction_sim.js`. Python preview/extraction tools may keep their solo sprite assumptions; they do not need a wholesale engine/asset rewrite. No ECS, generic team framework or network adapter is required.

### 5.4 Input, renderer, flow and log state ownership

| Current state / closure fields | Required scope |
| --- | --- |
| `createInputLatch`: held Set, latest, directionPressed, resumed, firePressed, airPresses, fireNow callback | One complete instance per player; bindings supplied to each |
| `qualifyDirections`: held Map, lastBackspace, active, tap, pressed, resumed, lastHeld, preview | One complete instance per player; Backspace/A guard enabled/routed only for P1 |
| Per-key record: heading, started, remap, used, releaseAt, duplicateAt | Remains inside that player's qualifier |
| Main `inputLatch`, `gameKeys`, `previewOrigin {player,heading}`, `trackPlayer`, `lastKey`, `lastKeyAt`, `pickupNotice`, `lastDrawnPlayer`, `lastDrawnHeading` | Per-player slots. Notice/tracker cache keys include lifeId; own lifecycle changes clear own slot |
| `recoils` Map | Shared container already keyed by actor/entity; retire old-life entries on replacement; never read partner recoil |
| `collapses` Map | Shared per terrain cell, unchanged |
| `screen`, menuSel, factionSel, faction, helpReturn, password/passwordMsg, level, carry, pauseSel, musicOn/soundOn, copyProtDone/copyInput/copyPage/copyLine, passwordSel/copySel, screenSince/lastScreen, mouseX/mouseY | Shared UI; helpReturn stores caller screen; selected mode, mode-menu selection, pending-start, page-local runId and two ready flags are explicit new shared UI state |
| `game`, smooth, cam, audioCtx, last, acc, lastTickFloat | Shared; one frame accumulator/camera/audio world. MULTI camera adds its own zoom/dwell cache; SINGLE retains old camera path |
| `top10`, nameInput | Shared active result view, selected by game mode/storage key; not one high-score list per player |
| New rawDown / blockedUntilUp | Shared physical-code routing/fence state; per-player ownership is disjoint, not a shared direction-priority latch |
| Debug `createLog`: ring buffer, next, size, dropped, dirty, lastWrite, storage, header | One session/ring, unchanged capacity and persistence cadence |
| Debug `trackPlayer`: player, desired, heading, visual, start, duration, end, x, y, arrived | One tracker closure per player; no cross-player cache replacement |

Touch points in `main.js`: `startGame`, `startNextLevel`, `fireOnKeyDown`, `faceInputHeading`, keydown/keyup/blur handlers, `frame`, `playEvents`, `drawGame`, `drawHUD`, menu/faction/password/ready/pause/HELP/results, and `BE_FLOW` test view.

## 6. Lifecycle, spawn reservations and terminal results

Sections 6–10 specify MULTI unless SINGLE compatibility is named explicitly. Do not apply MULTI's immediate all-out adjudication, input fence on respawn, power reset or life-scoped orphan-shot rules to SINGLE silently. SINGLE keeps its legacy terminal/respawn/input behavior; all new multi-actor invariants are enforced on MULTI tick boundaries.

### 6.1 Position and collision rules

First placement: P1 (28,15), P2 (28,16), both facing NW. Both use the selected faction's player sprite set; add blue/gold outlines plus P1/P2 text, rather than representing the partner as the enemy faction. Spawn preferences are exact: P1 rows **[15,14,16,17]**, P2 **[16,17,15,14]**, x=28. Use the same preference list for replacement, but validate every candidate against current terrain, HQ exclusion, all active tanks/enemies and active movement reservations.

An active tank reserves its logical destination cell and its departure cell while `interpPos(..., tickFloat).progress < 1`. Release departure reservation when arrival completes; do not reserve historical px/py forever. When retarget settling cancels the destination, release that cancelled cell and hold the new settle endpoint/departure until settling completes. Existing reservation protection must make rollback safe against both partners and enemies.

No pushing, phasing, head-on cell swaps or following into a cell another tank is vacating **in the same decision phase**. At each tick, finish/release both actors' completed reservations first, then snapshot occupied/reserved cells before deciding new moves. Form both requests against that same snapshot. If both want the same otherwise-empty destination, even ticks prioritize P1 and odd ticks P2; reserve the winner, reject the other. Do not let loop order make P2 see a newly freed P1 cell that P1 could not have seen symmetrically. One player's own departure/endpoint is exempt from its own blocker query.

Initial creation/respawn must never produce stacked active tanks. Defensive test fixtures that place both on one cell still have deterministic pickup/damage behavior; they do not make stacking a supported gameplay tactic. Enemies see both active actors and their reservations, and neither ally is blocked by the HQ gate. Dead/out/waiting actors do not occupy terrain.

### 6.2 Life state machine and exact tick timing

| State / event | Required transition |
| --- | --- |
| Fresh run | Each actor active, hp/maxHp from upgrade 0, lives=3 spares, lifeId=1, 30-tick shield; no ticket |
| Lethal hit in MULTI tick d | After all that tick's combat, mark dying once, hp=0; release occupancy, emit one death/explosion and clear/fence own input. Snapshot old-shot power metadata before resetting any effects |
| Death timing | Preserve current observed delay: old code notices lethal damage at d+1, then waits five further ticks. Record deathSetTick=d+1 and deathTimer=5; decrement only on ticks greater than deathSetTick. Earliest replacement attempt is **d+6**, not d+5. Do not decrement on d or d+1 |
| Dying delay completes with lives>0 | Debit one spare exactly once; set replacementReserved=true; clear own upgrade/power/speed/shield/cooldown/queues for MULTI; attempt placement |
| Safe candidate available | Place at first free preferred row, increment lifeId, status active, ticket false, fresh full base HP and 30-tick shield. Require a fresh gameplay press; old held intent cannot move/fire the replacement |
| All four candidates blocked | status waiting; preserve paid ticket; retry once each world tick, respecting the same arbitration order. Repeated failures do not debit another spare or grant a shield that expires before placement |
| Delay completes with no spare | status out for the rest of the level. No pickup/revive/borrow-life menu and no input queue |
| 1UP | Living collector gets one spare; it does not revive an out teammate |

Timers advance in logic ticks, not rAF milliseconds. World freeze pauses enemy activity, not actor lifecycle or remaining personal effects; Pause/HELP stop the world tick. A single actor's death must not clear partner input, upgrades, buffs, cooldown, score or life reserves. SINGLE respawn retains its existing power carry; all MULTI replacements reset only their own power.

Define a player as **viable** when active with hp>0, dying with an unspent spare, or waiting with replacementReserved=true. A dying actor with zero spares is not a future tank merely because its animation timer remains positive. A waiting actor whose last spare was already spent is viable even though lives=0.

**Blocked-respawn safety default:** if there are zero active actors and at least one paid waiting replacement, increment shared respawnStallTicks on each **unfrozen** world tick where no candidate can be placed. Freeze holds this counter; Pause/HELP advance nothing. Reset it if an actor becomes active, placement succeeds, or there is no paid waiting replacement. At **90 eligible ticks** (about 9.9 unfrozen seconds at 9.1 Hz), lose with reason spawnBlocked and show “No safe respawn.” This prevents an endless no-input match behind spawn campers. It does not kill a waiting teammate while the other tank can still clear the lane. This is a new co-op safety rule, not DOS evidence; flag it for product review.

### 6.3 Win/lose decision table

Resolve once at tick end after both actors' commands, AI, all shells/bombs and lethal-hit normalization. Terminal state latches once; never apply clear bonus and then replace won with lost in a later phase of that same tick.

| End-of-tick condition | Result |
| --- | --- |
| HQ hit by enemy shell | lost/hq, independent of either actor's health, including during clear delay or while P1 is out |
| No viable actor | lost/noPlayers; both final deaths lose even if shells remain in flight. No posthumous grace win |
| All waiting; blocked safety limit reached | lost/spawnBlocked |
| remaining>0 and at least one viable actor | Continue, including one out teammate or both temporarily dying/waiting with replacements |
| remaining=0, clear delay not elapsed, team viable | Keep normal 50-tick clear delay; enemy shells/bomb fuses can still threaten tanks/HQ |
| Clear delay elapsed and no loss condition | Apply team bonus once, then won/campaignWon according to shared campaign index |
| HQ/all-out/blocked loss and clear mature on same tick | **Loss wins**; no clear bonus, no next level |

HQ semantics remain the current enemy-shell trigger; friendly shots/airstrikes/diamond bombs cannot damage HQ. Enemy bomber blast retains its current player/terrain behavior; this spec does not invent a new bomber-versus-HQ rule.

On next level: active players carry spare lives and upgrade but restore full HP from that upgrade's armor table, matching current level creation; non-active replacements/catch-up return at full base HP. Personal/world temporary effects reset; both receive fresh placement shield. Non-active players return at upgrade 0. If a dying player has a spare not yet debited, consume exactly one before creating its next-level tank; if already waiting on a paid ticket, consume no second spare. An out/dying-no-spares player receives one catch-up active tank with **zero** spares. Reset tickets/death timers, clear all old shells/effects, retain stable player IDs and increase lifeId for each new placed tank. Team score carries; team AIR resets to 3; upgradesThisLevel resets to 0. Campaign completion allocates no next-level tanks and does not debit a pending spare solely for the results screen. This catch-up rule is an explicit co-op choice.

## 7. One world tick: exact ordering and contested actions

Use one shared tick number and one event batch. Even/odd priority applies to two-player contested movement, replacement placement, invalid-stack pickup ties and simultaneous shared-AIR spending; solo has no tie. It is not permission to reorder global timers or run AI twice.

1. Return without work if phase is terminal. Clear events once; tick increments once.
2. Decrement shared freeze/gate once and each actor's power/shield/speed/fire timer once, clamped at zero. At this same timer phase, decrement enemy fireTimer once only if freezeTimer is now zero, as current code does; a freeze picked up later this tick prevents AI but does not undo that already-applied decrement. Preserve existing timer-before-pickup convention. Advance due lifecycle states/replacement tickets, using even/odd placement priority. SINGLE retains legacy death observation behavior and the same replacement cadence.
3. Complete both actors' arrivals/reservation releases at this tick. Process cactus arrival once per arriving actor. Snapshot living eligible pickup claims before movement and award each item once in tie priority. This preserves continuous-move pickups before the next step reserves another cell.
4. Snapshot actor/enemy occupied/reserved cells. Apply both normalized heading/intent requests; validate/arbitrate new moves against that snapshot; commit winners. Immediate keydown preview/facing/settle already occurred through the correct actor callback between ticks and must not be reinterpreted through P1.
5. Process per-player queued/held fire once, with existing fire cooldown. Process airstrike requests in priority order, spending shared charges atomically. Pickup effects from phase 3 are available to the same tick's new step/shot/airstrike.
6. Run enemy spawn schedule and each enemy AI once if unfrozen. Existing unaimed fire/turn tables remain unchanged; collision considers both allies. Enemy fire timers have already been handled in phase 2; do not decrement them again here.
7. Advance shells once, then bomber bombs/fuses once; shared damageEnemy guards score/drop/remaining updates. Apply shield/power by the correct actor/life. A target killed earlier in the batch cannot award another score/drop.
8. Normalize all MULTI lethal actors and release their occupancy; never leave hp=0 counted as active for result adjudication. Advance item/effect lifetimes once and remove dead entries as today. New drops are not picked up retroactively by an actor that already passed phase 3; they can be collected next tick.
9. Update blocked-respawn safety; evaluate loss before mature clear; apply clear bonus exactly once only on win; update team hiscore; emit/present one result batch.

Fire-on-keydown remains the current immediate action path: it calls the selected actor's fire helper once, obeys its cooldown, and presents that fire event once. It must not be replayed by the next tick if it already succeeded. Retain the input latch's queued-fire semantics when cooldown prevents the immediate shot. Immediate player actions do not advance timers/AI or call step.

## 8. Combat and reward ownership

### 8.1 Shells and incoming damage

Replace overloaded shell `owner` string with `team: players/enemies`, plus `shooterId: p1/p2/null`, `lifeId` for player shots. Keep existing position/from/origin/timing/type fields; shot type is determined at firing, not rewritten on partner upgrades. Enemy shots need not introduce a new enemy-ID system solely for co-op. Update shell hit, HQ, range, opposing-shell cancellation, draw/log/test callers consistently; changing only the fire helper is insufficient. [Current shell path](remake-prototype/js/logic.js#L612).

- Allied shells ignore both allied tank bodies and allied shells, but still interact with terrain/enemies. Opposing-team shells cancel by existing cell collision rules.
- Enemy shell impact checks every active, living player in the impact cell; normally occupancy guarantees at most one. In an invalid stacked fixture, apply one impact to each occupant using each shield, with one shell/explosion consumed. Bomber 3×3 splash independently checks both actors and their own shields.
- Per-player power at **impact time** doubles that shooter's shot type, as current power semantics do. A type-1 shot already flying when its shooter picks up power can hit for 2; newly powered shots are type 2 and hit for 4 while power remains active. A partner's power never applies.
- Range retains the existing distance-from-current-shooter anchor while that same life is active. If that life ends, anchor old shots to their firing origin, never to partner or respawn position. Keep existing eight-cell boundary/advance order; no new travel speed/range tuning.
- Within phase 7, use a matching same-life status-active shooter as range/power reference even if a preceding impact in that combat batch has just reduced its HP to zero. Normalize deaths only after the batch; do not let shell iteration order switch later shots prematurely to uncached orphan rules. Incoming damage still checks hp>0 to avoid a second lethal hit.
- On the shooter's death at tick d, tag its in-flight shells with old-life `powerUntilTick = d + remainingPowerTimer`. While orphaned, boost only if impactTick < powerUntilTick. The global tick makes this decay while the owner is dying/waiting/out. New-life pickup/respawn cannot change old-life shells. No need to retain a history of dead actor objects; this bounded metadata lives on surviving shells and is discarded with them.
- The old-life anchor/power rules above are MULTI rules. SINGLE continues its legacy current-sole-player reference across respawn, including the existing range/power behavior; pin that with baseline tests rather than accidentally changing it during ownership migration.
- Do not despawn shots merely because their shooter died. On a level transition all previous-level shots are cleared with the rest of that world. If the whole team is already lost, the simulation stops and old shots cannot revive it with a later kill.

### 8.2 Rewards, economy and race resolution

| Item | Recipient / effect in MULTI | Duration / constraints |
| --- | --- | --- |
| Extra life | Collector's spare lives +1 | Immediate; out partner not revived |
| Diamond bomb | Enemies within Manhattan radius 8 of collector die | Instant; no friendly damage; normal kill score/drop guard |
| Airstrike | Shared AIR +1; activation uses requester's position/heading | Starts/resets at 3 total. Area 17×5 ahead; friendly tanks/HQ safe |
| Freeze | Shared enemy activity/spawn pause | 450 ticks; flying shells/bomb fuses and lifecycle continue |
| Power | Collector only; type/damage as above | 450 ticks; refresh own timer, no partner overwrite |
| Shield | Collector blocks enemy shells and bomber damage | 450 ticks; not partner/HQ protection |
| HQ gate | Shared perimeter blocks enemies and enemy shells | 450 ticks; both allies exempt from movement block |
| Speed | Collector's next new steps use half normal duration | 450 ticks; current reserved step finishes at recorded duration; shells unchanged |
| Score +5 / +10 | Add to team score and hiscore | Immediate, one award |
| Upgrade | Collector level +1 up to 4; HP/maxHP table 1/1/2/2/3; level-4 type-2 shots | Restore full HP on tier increase (original binary verified). Each pickup increments shared upgradesThisLevel even at cap; no capped healing |

Keep existing drop rotation, map-local metadata, terrain/HQ rejection, four placement attempts, expiry/blink and cactus crush behavior. Four rejected attempts may still produce no drop; no new flood-fill/drop guarantee. Both actors can collect on arrival, before reserving a next cell; a cancelled destination cannot consume an item. Award living actors only. Same-item invalid-stack tie uses even-P1/odd-P2 priority and marks the item dead before applying it; a bomb's new drops must not recursively enter the same phase's claim snapshot. Simultaneous different items can apply independently; neither notice/timer overwrites the partner's.

For one remaining AIR charge and two same-tick requests, even-P1/odd-P2 priority grants one activation, decrements once and shows the other requester “No airstrikes.” Two charges permit both. An AIR pickup in the arrival phase is spendable by the team that tick. Freeze/gate repeats refresh one shared timer to 450; personal repeats refresh only the collector's timer. Never decrement world timers once per actor. At 9.1/18.2 Hz, 450 ticks is approximately 49.5/24.7 seconds.

Clear bonus remains **10 × unused team AIR + 5 × all upgrade pickups this level**, exactly once. Do not sum the same team AIR once for each actor. Death is not a score debit. Same-tick damage and pickup ordering is deliberately fixed by section 7: pickup shield/power applies before subsequent enemy impacts; an actor already dead before phase 3 cannot collect.

## 9. Shared camera: implementable math and clipping

SINGLE keeps existing viewport/HUD/camera behavior. The following constants and equations apply only to MULTI; they replace the earlier approximate camera recommendation.

### 9.1 Viewport, focus and minimum zoom

MULTI top HUD is 176 design pixels; footer occupies 40. World viewport V is **(x=0, y=176, w=1600, h=984)**, ending at y=1160. Safe margin M=96 on each side gives safe width **1408**, height **792**, center **(800,668)**. Margin includes tank/recoil extent and fixed-size player labels; it is screen-space, not multiplied by zoom.

Project interpolated map position (x,y) with existing isometric math:

    u = 54 × (x − y)
    v = 27 × (x + y)

Build focus anchors from active actors' interpolated positions. Dying actors with a future spare contribute their death position and all four possible spawn-row centers; waiting actors contribute those spawn centers until placement; permanently out actors contribute nothing. During zero-focus terminal drawing reuse the last camera (or HQ center before the first frame), rather than dividing by an empty set. Spawn anticipation can zoom out but must not simulate a tank at every candidate.

For anchor bounds xmin/xmax/ymin/ymax, dx=xmax−xmin and dy=ymax−ymin:

    zFit = min(1, 1408 / max(dx,1), 792 / max(dy,1))
    midpoint = ((xmin+xmax)/2, (ymin+ymax)/2)

World units here are current 3× render units; **z=1** preserves current sprite size. Compute initial world bounds B once per level: union each ground diamond AABB and each existing tile sprite AABB at its projected position, then expand by 56 world pixels for actor/recoil extent. Ground AABB is (u−54,v−27,u+54,v+27). Tile sprite left/right are u ± 3×meta.w/2; top is v+27−3×(meta.anchor or meta.h), bottom is top+3×meta.h. For a missing metadata cell, include ground but skip the sprite; do not turn the known missing map-9 metadata into a camera crash. Keep B stable while tiles collapse so camera bounds do not oscillate with destruction.

    zMin = min(1, 1408 / B.width, 792 / B.height)
    zTarget = clamp(zFit, zMin, 1)

All legal focus anchors lie inside B, so this minimum does not force a zoom that excludes a player. Do not hardcode 0.5: ground alone is about 3456×1728 at current art scale. With the specified margins/padding, full separation can shrink an 84×69 tank to roughly 33×27 design pixels, and browser CSS scaling can shrink it further. Full-map visibility cannot also guarantee close-up-sized tanks.

### 9.2 Temporal zoom and center constraints

Zoom-out is immediate: if zTarget < current zoom, assign it that rendered frame. For zoom-in, require zTarget >= current zoom+0.02 continuously for 250 ms of active rendering; then increase at no more than 0.8 zoom units/second until target is reached. While zooming in, a newly smaller fit target always caps zoom immediately and resets zoom-in readiness. Use the frame dt, clamped as today, never a fixed amount per frame. On the frame that crosses the 250 ms dwell boundary, apply only the fraction of dt after that boundary to zoom-in speed. Accumulate the 250 ms dwell from active-frame dt, not a wall-clock deadline that elapses during Pause/HELP. Freeze camera updates while paused/in HELP; reuse its last transform behind overlays. Positions follow the current projected midpoint/constraints directly; do not reintroduce exponential follow lag.

At chosen z, focus visibility constrains the world-space center independently per axis:

    Sx = 1408 / (2z);  Sy = 792 / (2z)
    visibilityX = [xmax−Sx, xmin+Sx]
    visibilityY = [ymax−Sy, ymin+Sy]

Prefer keeping the viewport in map bounds: for an axis whose B span is at least V.span/z, mapCenterInterval = [B.min+V.span/(2z), B.max−V.span/(2z)]; otherwise its preferred interval is the single B midpoint. If its intersection with visibilityInterval is nonempty, clamp desired midpoint to that intersection. Otherwise clamp to visibilityInterval alone and permit background outside the map. **Actor visibility wins over map-edge clamping.** A later unconditional map clamp must not hide a player near an edge.

Screen transform and existing camera-offset equivalents are:

    screenX = 800 + z × (u − centerX)
    screenY = 668 + z × (v − centerY)
    camX = centerX − 1600/(2z)
    camY = centerY − 984/(2z)

Clip world drawing to V, translate by (0,176), scale by z, then use existing world draw coordinates minus camX/camY. Culling uses width=1600/z and height=984/z, not unscaled canvas width/height. Restore the canvas transform before HUD, labels and menu overlays. Recoil/muzzle flashes/terrain collapse share the same world transform; player labels use the screen projection and fixed font size. Keep existing depth order based on logical cells, not post-zoom pixel positions.

For audit numbers: opposite map corners can have projected separation 3348 horizontally or 1674 vertically. Tests must cover both axes, all corners and speed/settle interpolation. A fixed full-map camera is a development comparison only; fixed current zoom can clip partners and is not accepted. No split-screen, partner teleport, forced tether or camera wall is part of this MVP.

## 10. Exact MULTI HUD, HELP and logs

### 10.1 HUD layout

| Region | Geometry / content |
| --- | --- |
| Team row | x=16..1584, y=0..47. Six cells: SCORE, HIGH, ENEMIES, AIR, UP PICKUPS, HQ/DANGER. x starts 16/280/544/808/1072/1336; each 248 wide. Font 22 px maximum, fit long values by measurement to 18 px minimum, then compact suffix rather than overlap |
| P1 panel | x=16, y=48, w=776, h=96; blue outline + P1 label |
| P2 panel | x=808, y=48, w=776, h=96; gold outline + P2 label |
| Panel line 1 | y=76: P1/P2, HP current/max, LEVEL n/4, SPARES n; fixed-size 24 px |
| Panel line 2 | y=104: POWER / SHIELD / SPEED remaining seconds, only own active effects, or “No personal effects”; 20 px; hide effects for non-active actors |
| Panel line 3 | y=132: own latest pickup notice for 2 seconds or lifecycle status ACTIVE / RESPAWNING / WAITING FOR SPAWN / OUT THIS LEVEL. Lifecycle status wins if dead; no partner notice overwrite; show denied-AIR notices in this same own-player slot; 20 px |
| Team effects | x=16, y=144, w=776, h=32; two 388-pixel slots for FREEZE and GATE. Hide inactive text but retain the fixed band; 22 px |
| F8 diagnostic band | x=808, y=144, w=776, h=32; P1/P2 last-key indicators and last global code at 18 px. Blank when F8 is off; never replaces gameplay fields |
| Footer | y=1160..1199: concise P1/P2 fire/air and Esc hints; fixed UI size |

All team effects and F8 diagnostics stay inside the 176-pixel HUD; no extra overlay can obscure the fitted tanks. The HQ cell in the team row remains the danger/state label. DANGER can blink/color but must include readable text, not color alone.

Use ceil(timer/tickHz) seconds; show no negative/expired status. Keep two independent pickup notices keyed by player/life, not one global actor reference. Render P1/P2 labels above tanks with outline and a small icon/shape so color alone is not needed. Distinguish per-player HP/lives from shared AIR/score in HELP. SINGLE HUD stays as it is unless a pure shared rendering helper preserves its layout.

Ready and Pause HELP must list exact P1 and P2 controls, aliases, personal/team reward scopes and durations from the same binding/config data used by gameplay. Main HELP shows both SINGLE and MULTI sections clearly. Avoid stale Ctrl/Alt instructions in MULTI; no generic “Enter starts” text on Ready. Mouse BACK and keyboard Back are equivalent and restore the caller's selection/state.

### 10.2 Per-player diagnostic contract

Bump exported debug schema to **2**, retaining ability to keep/export a previous schema-1 session as previous data. One ring remains capacity 5000, with the existing throttled storage/download behavior. The static header includes schemaVersion, build, tickHz and available control-profile IDs. A page can run SINGLE and MULTI successively: emit runStart with a new page-local runId, mode, playerIds, faction/level/map and actual RNG seed; every gameplay record includes runId and mode. Menu records use runId=null and explicit selected mode/context rather than borrowing an old game. A missing schema tag in stored previous data means legacy schema 1; keep that data intact. Two actors will fill it faster; do not silently double capacity or change retention behavior in this feature.

Within that run, actor-specific heading, visualHeading, moveStart, cellArrival, moveBlocked, fire, hit, pickup, death, respawn, waiting events include playerId and lifeId. Raw keydown/keyup include routed playerId or null for global/menu events, original physical code, repeat flag, screen and whether quarantined; do not infer player by last-pressed key. Shared gate/freeze/HQ/level/result events have no fictitious P1 owner, but can include the requesting/collecting ID.

Make `trackPlayer` independent per slot; a P2 heading change cannot reset P1 arrival cache. Draw events report actual chosen sprite heading plus world renderX/renderY, projected screen coordinates and camera zoom; log visualHeading only after that actor's sprite is actually drawn. Fire logs identify shooter; pickup logs identify collector; respawn waits identify the actor and blocked candidates. Serialize IDs/values, not live event.ent references or a full duplicate actor object. Recoil can continue using entity references internally.

## 11. Small implementation phases and exact tests

The following estimates were the pre-implementation plan; this document alone was not the implementation. Estimates are focused engineering time for one developer familiar with the code; a day means roughly six productive hours. Expanded menu/passcode/lifecycle acceptance makes the revised estimate **6–10 days**, rather than treating the earlier 5–8-day research estimate as a fixed quote. Gamepads remain a separate 2–3-day follow-up; online/versus are excluded.

| Phase | Small deliverable and files | Gate / estimate |
| --- | --- | --- |
| P0 | Record solo baseline and caller inventory; deterministic fixtures in existing tests/tools, no gameplay behavior change | All 11 current suites; snapshot current solo respawn/power/range behavior. 0.25–0.5 day |
| P1 | Canonical one-player state + actor-explicit helpers in `js/logic.js`; update solo test/tool callers and compatibility views | S01–S04, existing suites. 0.75–1.25 days |
| P2 | Two-actor lifecycle, same-snapshot collision, placement and results in `logic.js`; new `tests/coop.test.js` | M/L cases below with neutral inputs and synthetic intents; no new menu needed yet. 1–1.5 days |
| P3 | Bindable existing latch/filter, two routes, transition fences in `input.js`/`main.js`; extend `tests/input.test.js` | I cases; both independent callbacks first-frame, no chatter regression. 0.75–1.25 days |
| P4 | Shot/team/life ownership and collector-specific items in `logic.js`; extend `items.test.js`, combat cases in `coop.test.js` | R/P cases; every item × both collectors; no shared-state leakage. 0.75–1.25 days |
| P5 | Two drawables, midpoint/zoom/clipping and fixed HUD in `main.js`; new `tests/camera.test.js`, render/z-order assertions | C/H cases plus manual together/apart readability. 1–1.5 days |
| P6 | SINGLE/MULTI/mode menu/Ready/passcode/HELP/Pause/TOP10/log schema in `main.js`/`debuglog.js`; flow/log tests; update READMEs/INPUT-AUDIT | F/D cases; all entry/return paths work by keyboard/mouse. 0.75–1 day |
| P7 | G1–G7 hardware acceptance, all-map checks, source+bundled regression, builder and source archive | B cases and complete suites; only now regenerate delivery artifacts. 0.75–1.25 days |

Keep increments reviewable and runnable. Existing solo entry can stay functional until P6 wires MULTI publicly; do not ship an unfinished main-menu path. Reuse `tools/make_single_file.py`; only update builder/index script lists if a genuinely necessary source file is introduced. No engine/framework/dependency migration is required.

### Exact automated test inventory

IDs below are required test cases/parameterized groups, not vague “test multiplayer” placeholders. Existing solo tests remain; update only intentional menu routes/state access and add assertions so old menu-wrap accidents cannot pass as password tests.

| ID / file | Exact scenario and assertions |
| --- | --- |
| S01 `logic.test.js` | SINGLE creates one canonical p1; MULTI exactly p1/p2; no mutable root lives/upgrade/power; solo `.player` view refers to same slot; no MULTI P1 fallback; old SINGLE construction opts map only into p1, explicit MULTI carry records map by slot/id |
| S02 `logic.test.js` | Existing movement/fire/shell cadence, range boundary and armor table match baseline after refactor; one call increments tick once |
| S03 `logic.test.js` | Solo power survives respawn as before; MULTI dead actor power resets and partner power remains |
| S04 existing tools/suites | `firing_sim`, `turn_sim`, `destruction_sim` keep working through intentional solo API; existing frame-by-frame turn/input and terrain tests remain required |
| F01 `flow.test.js` | Main labels/order/geometry SINGLE/MULTI/HELP/EXIT; keyboard wrap and mouse select each exact item |
| F02 `flow.test.js` | Each mode → mode menu → NEW GAME → each faction; Back/Esc at every screen preserves correct mode and selection |
| F03 `flow.test.js` | PASSWORD valid/invalid/CANCEL in each mode, duplicate-code first match, resolved faction overrides prior card selection, initial score/lives reset |
| F04 `flow.test.js` | MULTI faction/passcode confirm Enter held across frames cannot ready P2 or fire; release/new press readies only P2 |
| F05 `flow.test.js` | P1 Space/F and P2 fire aliases ready their own panel; mouse readiness works; both ready plus held direction/fire blocks start until one complete released frame; no first-tick shot |
| F06 `flow.test.js` | Ready HELP/Back and Ready origin Back preserve pending faction/code/mode; readiness resets after HELP; no hidden tick behind setup; blur/visibility loss resets both ready flags and cancels scheduled start until fresh readiness |
| F07 `flow.test.js` | Either player pauses; RESUME, mouse/Esc, HELP return and optional copy-protection once-per-run preserve the same run; fresh input required |
| F08 `flow.test.js` | Clear/Europe/next level keeps mode, both players' specified carry and team economy; held Enter cannot auto-continue or fire |
| F09 `flow.test.js` | Solo/co-op TOP10 storage isolated; fresh placeholder co-op table accepts positive score; storage failure fallback; no mid-game save/passcode restoration implied |
| I01 `input.test.js` | 16 direction pairs with both firing; each latest/fallback/preview independent; movement/fire cooldowns unchanged |
| I02 `input.test.js` | 2 P1 fire aliases × 4 P2 fire aliases × direction pairs; simultaneous aliases cannot bypass cooldown; Enter/NumpadEnter code distinction and numpad direction aliases |
| I03 `input.test.js` | 29/30/31 ms qualification, 89/90/91 ms release, duplicate down/up, repeat reaffirmation for both players independently |
| I04 `input.test.js` | P1 A+Backspace at ±25 ms and held 99/100/101 ms while P2 holds Up+Enter; reproduce existing real chatter patterns and assert P2 unaffected |
| I05 `input.test.js` | Both actors retarget during every 1/16-tick normal/speed movement phase; requested sprite on first frame when blocked/settling; no extra old-axis cell |
| I06 `input.test.js` | Esc/HELP/blur/death/respawn clear proper latches; partner continues through one death; quarantined/later repeated keys cannot create new-life fire/tap |
| I07 `input.test.js` | Q/E and Slash/NumpadDecimal are edge actions, repeat ignored; Ctrl/Alt/Meta shortcuts do not act as MULTI gameplay; solo bindings unchanged |
| M01 `coop.test.js` | Initial unique positions and both row preference orders on all 20 maps, both faction orders; no HQ/terrain/occupied/reserved placement |
| M02 `coop.test.js` | Same empty destination contested at even/odd ticks; winner alternates; no head-on swap or follow-into-vacating-cell loop-order advantage |
| M03 `coop.test.js` | Departure reservation held during interpolation/settle, released after arrival; cancelled destination released safely; enemy/partner cannot occupy rollback endpoint |
| M04 `coop.test.js` | One/both safe spawn slots blocked; retries debit no extra lives; simultaneous waiting claims reserve different slots; shield begins at placement |
| M05 `coop.test.js` | No active actors + paid waiting replacements does not false-lose for lives=0; safety loses at 90 eligible unfrozen ticks only, resets on successful placement/active player, pauses with freeze/help |
| L01 `coop.test.js` | Lethal tick d → own dying once; no decrement d/d+1; earliest normal replacement d+6; own inputs/upgrade reset only; partner state unchanged |
| L02 `coop.test.js` | Each player gets four deaths from fresh run before out; one out teammate does not end live partner's run |
| L03 `coop.test.js` | Both final deaths lose; both dying with spare/ticket continue; no posthumous victory after terminal loss |
| L04 `coop.test.js` | HQ shell loses with either/both active, P1 already out, both waiting, during clear countdown; player shots/airstrike/bomb cannot destroy HQ |
| L05 `coop.test.js` | Last enemy starts 50-tick clear; same-tick mature clear and HQ/all-out/blocked loss favors loss with no bonus |
| L06 `coop.test.js` | Clear with active+out, active+dying, two paid waiting replacements; next-level catch-up/ticket debit exactly as specified, no double spare debit |
| L07 `coop.test.js` | One team clear bonus only; AIR reset 3, upgrade pickup count reset, active upgrade carry/non-active reset, full next-level HP from carried/base upgrade, temporary buffs reset, no final-campaign replacement debit |
| P01 `coop.test.js` | Allied shells pass both allies and one another; enemy/player shells cancel by team; both actors can damage enemies without duplicate kill/drop |
| P02 `coop.test.js` | Enemy shell and bomber blast hit either/both independently; own shield protects only its holder, including invalid stacked fixture |
| P03 `coop.test.js` | P1 power does not amplify P2; type-1 in-flight pickup boost, powered new shot 4 damage, expiration drops multiplier; own upgrade/type snapshot |
| P04 `coop.test.js` | Shooter dies/respawns, partner walks elsewhere, old shot range uses origin after old life ends; old power expiration absolute tick, no new-life/partner influence |
| P05 `coop.test.js` | Enemy AI/spawn/fire clocks advance once; both actors and reservations block enemies; both allies cross active gate; existing unaimed AI retained |
| R01 `items.test.js` | Eleven item kinds × two collectors: assert recipient/shared field delta, actual correct panel/counter/notice, exactly one award and no partner overwrite |
| R02 `items.test.js` | Arrival/cancel/continuous movement at normal/speed duration for each player; delayed new drops wait until next pickup phase |
| R03 `items.test.js` | Invalid same-cell item claim at even/odd ticks awards one; simultaneous different pickups keep separate notices; bomb does not recursively collect fresh drops |
| R04 `items.test.js` | All five timed effects expire/refresh independently; shared freeze/gate decrement once with two actors; zero clamping, 450 ticks at normal/turbo, no tick while paused/help |
| R05 `items.test.js` | Upgrade levels/cap/armor damage retained for either collector; 1UP collector only; +5/+10 team/hiscore and single clear-count bookkeeping |
| R06 `coop.test.js` | Shared AIR 0/1/2 with both requests, even/odd grant, pickup then spend same tick, correct actor rectangle and denied feedback |
| R07 existing terrain tests | Both players and enemies crush cactus on arrival only; shells pass through; rejection/lifetime/drop rotation unchanged |
| C01 `camera.test.js` | Single focus, same positions, both opposite x corners and opposite y corners; safe bounds contain all focused anchors without division by zero |
| C02 `camera.test.js` | Every map edge; empty map/visibility interval intersection chooses visibility and background, not a clipped actor; missing map-9 sprite metadata tolerated |
| C03 `camera.test.js` | Immediate zoom out; 250 ms dwell and 0.8/second zoom-in at 30/60/144 Hz produce equivalent bounds/rate; no zoom-in overshoot above fit target |
| C04 `camera.test.js` | Dying/waiting spawn anchors, permanent out, survivor, successful respawn and zero-focus terminal fallback |
| C05 `render.test.js` | World projection, clip V, culling at 1600/z × 984/z, fixed-size UI/labels, camera transform restored before overlay/HELP |
| C06 `zorder.test.js` | Both actor depths stable beside walls/cactus and under zoom; no stale heading, recoil/shield applied to wrong tank |
| H01 canvas harness | Team row, two panels, concurrent personal effects plus freeze/gate, large counters and both notices fit assigned rectangles without overlap |
| H02 canvas harness | HELP/Ready show actual bindings and item scopes from profiles; lifecycle waiting/out and denied AIR have visible feedback; player labels distinguish without color |
| D01 `debuglog.test.js` | Two independent heading/arrival tracker caches with same tick, stable playerId/lifeId, raw quarantine flag, correct shooter/collector |
| D02 `debuglog.test.js` | Draw log corresponds to actual sprite and includes world/screen/zoom; old life replacement does not steal partner cache |
| D03 `debuglog.test.js` | Schema-2 current plus schema-1 previous export, same ring capacity/flush/storage fallback, two differently-mode runs in one page with distinct runId and correct modes |
| B01 all suites | Run every `tests/*.test.js`; update existing intentional menu/state fixtures, never weaken behavior assertions to accept broken routes |
| B02 bundled harness | Rebuild HTML, verify 701 current inline assets and no external script/image references, then run input/flow/item/co-op cases against its embedded scripts |
| B03 artifact/hardware | Verify source zip against source files; G1–G7 and camera/HUD together/apart on target Mac before calling same-keyboard support validated |

## 12. Original research retained: alternatives and platform limits

| Mode | Reuse / missing work | Estimate / operation |
| --- | --- | --- |
| A local co-op | Existing campaign/HQ/maps/AI/items; specification above supplies two-actor rules | Revised 6–10 days, no required backend |
| B local versus | Needs opposing player damage, fair arena/starts, rounds, spawn-camp protection and explicit item rebalance; freeze/gate currently have no sensible duel objective | Earlier estimate 6–10 days standalone or 4–7 after local foundation; no backend, balance iteration excluded |
| C online | Needs authority/protocol/rooms, input validation, prediction/reconciliation, latency/reconnect/versioning, deployment/monitoring | Earlier estimate 15–30 additional days after local foundation for private-room beta; public matchmaking/accounts/high availability excluded |

A future standard Gamepad adapter should poll near rAF, use explicit device assignment/standard mapping, quantize four directions with calibrated dead zone/hysteresis, latch fire/airstrike edges, pause/neutralize on disconnect and require release after reconnect/join. Keyboard P1 + pad P2 is the first fallback target, not a required feature of this same-keyboard MVP. Browser/controller/file-origin support needs real validation; API availability and first-button activation cannot be promised from source inspection. [W3C Gamepad draft](https://www.w3.org/TR/gamepad/), [getGamepads](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/getGamepads), [Secure Contexts](https://www.w3.org/TR/secure-contexts/).

For later online work, prefer authoritative WebSocket rooms running the pure JS simulation with bounded player intents and versioned snapshots. Seeded RNG alone does not make current keydown/fractional-settle mutation deterministic lockstep; current RNG closure/live event references also need explicit transport state. One 9.1 Hz simulation interval is about 110 ms before network delay. WebRTC DataChannel still needs signaling and can require STUN/TURN relays; it is not inherently server-free. [WebSockets](https://websockets.spec.whatwg.org/), [WebRTC connection guide](https://webrtc.org/getting-started/peer-connections), [TURN guide](https://webrtc.org/getting-started/turn-server).

No vendor quote without concurrency, payload, region and reliability requirements. Cost categories are server CPU/memory/idle rooms, egress, static delivery/TLS, monitoring and deployment; WebRTC can add signaling/relay cost. Illustration only: two recipients × 9.1 snapshots/second × 8000 bytes ≈ 0.524 GB outbound payload per room-hour before transport overhead. Measure actual payloads first. Nothing in this spec provisions a service.

## 13. Product defaults, risks and readiness

| Item | Default to implement unless Max requests a change | Why flagged |
| --- | --- | --- |
| Life economy | Separate 3-spare reserves; eliminated teammate returns next cleared level with one active tank and 0 spares | Easier than solo and includes a catch-up rule; original DOS behavior unproven |
| Airstrike economy | One shared pool, 3 total per level, contention alternates by tick | Cooperation can spend a partner's shared resource; separate 3-per-player would double early air support |
| Fully blocked replacements | After 90 unfrozen no-active/waiting ticks, lose with visible spawnBlocked reason | Prevents indefinite no-input stalemate; introduces a new loss condition requiring product awareness |

No additional technical clarification is required to begin implementation **using these written defaults** once implementation is authorized. If Max wants different economics or no blocked-respawn timeout, decide before P2/P4 tests are locked in; do not leave those behaviors implicit in loop order.

Remaining risks: hardware may suppress valid chords; protected chatter filters cannot fix that. Fractional shared-camera zoom can shimmer nearest pixels and two distant tanks must become small. Friendly solid collision in the narrow HQ lane needs real playtesting. Separate lives/two fire streams change difficulty, so first balance pass measures rather than changes all enemy constants. Original multiplayer support and exact DOS timing/controller rules remain unverified. No new difficulty multiplier or gamepad/network scope is hidden in the phases.

Research verification: source/field inventory review, the prior read-only 80-cell spawn-terrain check, 13 local source-link checks, 58 unique named test groups, and 5,120 numerical camera configurations across all 20 maps. Every tested focus anchor satisfied the safe rectangle; computed minimum zoom was about 0.394619 for the supplied maps. These are equation checks, not an implemented camera or a live readability test. Tracked source/index and the existing zip hash were unchanged. No gameplay feature, test implementation, hardware certification, code refactor or artifact rebuild is completed by writing this document.
