'use strict';
/* Battle Europe — pure gameplay logic, faithful to original TANK.EXE.
 * Evidence: remake/rules-notes.md (static disassembly, code addresses).
 * No DOM/canvas: node-testable, portable to Godot.
 * Headings: 0=SE(+1,0) 1=SW(0,+1) 2=NW(-1,0) 3=NE(0,-1) in map coords.
 * Tick = original timer callback 0x08dd: 9.1 Hz (divisor 2), 18.2 Hz
 * with -T. All durations in ticks.
 */
const HEADINGS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const HQ_CELLS = [[30, 15], [31, 15], [30, 16], [31, 16]];
const SPAWN_POINTS = [[0, 0], [0, 16], [0, 31]];
const RESPAWN_YS = [16, 15, 17, 14]; // table DS:05a1 (rules §4)
const GATE_CELLS = [];               // x29-31, y14-17 (rules §6 code 6)
for (let y = 14; y <= 17; y++) for (let x = 29; x <= 31; x++)
  if (!(x >= 30 && y >= 15 && y <= 16)) GATE_CELLS.push([x, y]);

// Enemy classes (rules §7 tables DS:00c6/00ba/00ae): hp/fire/score.
const ENEMY_CLASSES = [
  { hp: 1, fire: 40, score: 1 }, { hp: 1, fire: 40, score: 2 },
  { hp: 2, fire: 35, score: 3 }, { hp: 2, fire: 33, score: 4 },
  { hp: 3, fire: 30, score: 5 }, { hp: 1, fire: 40, score: 1, bomber: true },
];
// All 20 levels: composition DS:011f, cap DS:00df, interval DS:00f3.
const COMPOSITIONS = [
  [50,5,0,0,0,5],[44,10,0,0,0,6],[40,13,0,0,0,7],[30,23,0,0,0,7],
  [25,25,0,0,0,10],[20,20,15,0,0,5],[15,25,15,0,0,5],[10,25,20,0,0,5],
  [10,20,25,0,0,5],[10,10,35,0,0,5],[10,10,20,15,0,5],[10,10,15,20,0,5],
  [5,10,15,25,0,5],[0,5,10,30,10,5],[0,0,10,30,15,5],[0,0,5,25,25,5],
  [0,0,0,25,30,5],[0,0,0,30,30,0],[0,0,0,20,40,0],[0,0,0,10,50,0],
];
const CAPS =      [10,10,20,20,30,10,10,20,20,30,10,10,20,20,30,10,10,20,20,30];
const INTERVALS = [40,40,30,30,20,40,40,30,30,20,40,40,30,30,20,40,40,30,30,20];
const LEVELS = COMPOSITIONS.map((composition, i) => ({
  composition, cap: CAPS[i], spawnInterval: INTERVALS[i],
}));
const LEVEL0 = LEVELS[0];
const PLAYER_HP = [1, 1, 2, 2, 3]; // DS:00c7, upgrade 0-4

// AI turn weights DS:02a1: row = passableMask-1, 4 words per row,
// weights per absolute heading (rules §7; verified vs EXE bytes:
// heading 0, others open mask 1110 -> row 13 = [0,42,42,16]).
const TURN_WEIGHTS = [
  [100,0,0,0],[0,100,0,0],[62,38,0,0],[0,0,100,0],[80,0,20,0],
  [0,72,28,0],[54,33,13,0],[0,0,0,100],[62,0,0,38],[0,50,50,0],
  [44,28,0,28],[0,0,28,72],[54,0,13,33],[0,42,42,16],[40,25,10,25],
];

// Passcodes (rules §3): index faction*20+level, first-match scan bug.
const PASS_CODES = [
  [50,54,45,37,18,40,46,10,44,16,50,40,20,12,24,41,47,54,12,8],   // ALLIES
  [19,22,29,39,8,10,28,53,29,18,11,23,27,17,12,41,28,50,6,38],    // GERMAN
];
function resolvePasscode(code, originalBug = true) {
  const hits = [];
  for (let f = 0; f < 2; f++) for (let l = 0; l < 20; l++)
    if (PASS_CODES[f][l] === code)
      hits.push({ faction: f === 0 ? 'allies' : 'german', level: l });
  if (!hits.length) return null;
  return originalBug ? hits[0] : hits[hits.length - 1];
}

// Item drop rotation (rules §6): codes 0-7, then 8/10 alternating,
// then upgrade 12-15 variant. Exactly one drop per kill.
const ITEM_KINDS = { 0:'1up', 1:'bomb', 2:'fire', 3:'time', 4:'pow',
  5:'shield', 6:'gate', 7:'speed', 8:'score5', 9:'score5',
  10:'score10', 11:'score10', 12:'upgrade', 13:'upgrade',
  14:'upgrade', 15:'upgrade' };
const ITEM_CYCLE = ['1up','bomb','fire','time','pow','shield','gate',
                    'speed','score5','upgrade']; // nominal; see dropItem

const CONFIG = {
  tickHz: 9.1,            // divisor-2; 18.2 = -T turbo (rules §0)
  playerMoveTicks: 4,     // gate 2 x 2 phases (rules §4)
  enemyMoveTicks: 4,      // AI step 2 ticks x 2 phases (rules §7)
  aiStepTicks: 2,
  shellMoveTicks: 2,      // 1 cell / 2 ticks (rules §5)
  fireCooldownTicks: 4,
  playerShellRange: 8,    // Chebyshev > 7 despawns
  totalEnemies: 60,
  startLives: 3,          // spares; death at lives==0 ends (rules §4)
  startAirstrikes: 3,
  itemLifetimeTicks: 300,
  freezeTicks: 450, powerTicks: 450, shieldTicks: 450,
  gateTicks: 450, speedTicks: 450,
  respawnShieldTicks: 30, deathDelayTicks: 5, clearDelayTicks: 50,
  bombFuseTicks: 50,
  originalPasscodeBug: true, // reproduce first-match shadowing (rules §3)
  copyProtection: false,     // PAGE/LINE gate off by default (Max UX);
                             // true restores the original once-per-run gate
};

function turretVisualHeading(turretStep) {
  return Math.round(((turretStep % 8) + 8) % 8 / 2) % 4;
}
function visualHeading(ent, progress, isPlayer) {
  if (isPlayer) return ent.heading;
  if (progress < 1 && ent.moveHeading !== undefined) return ent.moveHeading;
  return ent.turretStep === undefined ? ent.heading : turretVisualHeading(ent.turretStep);
}

/* Z-order classification (Max playtest: "some map spots the tank
 * is covered instead of on top"). Anchor alone misclassifies:
 * - passable tall vegetation (vegetation with height 0,
 *   e.g. level-0 tile 2)
 *   depth-sorted as tall, so driving into a grove put the canopy
 *   of the palm in front over the tank. Passable = ground cover:
 *   always below tanks.
 * - low impassable fences (anchor 19, height 8, class 1: tile-44
 *   and kin, 20 cells) classified flat, drawn in the ground pass,
 *   so a tank behind a fence rendered over it.
 * Tall = impassable AND (anchor > 19 OR height >= 8): houses,
 * walls, fences depth-sort against tanks; everything passable
 * (sand/road/pond/palms) is ground. */
function isTallTile(meta) {
  return !!(meta && meta.impassable &&
            (meta.anchor > 19 || (meta.height || 0) >= 8));
}
/* Entity depth from its LOGIC cell, not the interpolated sprite
 * position: interp depth crossed neighbouring tall tiles'
 * x+y mid-traversal, flipping draw order (tank suddenly covered
 * by a house/palm beside the path) halfway through a cell step.
 * Logic cell commits at step start (tryMove), so depth is stable
 * for the whole traversal: over own/same-depth/behind tiles,
 * under genuinely-in-front tall tiles (x+y greater). */
function entityDepth(ent, bias) {
  return ent.x + ent.y + (bias === undefined ? 0.5 : bias);
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function levelData(data, mapIndex) {
  if (data.levels && data.levels[mapIndex]) return data.levels[mapIndex];
  return data.level0; // pre-campaign assets fallback
}

/* opts: faction, level (0-19), score, lives, upgrade, hiscore, seed,
 * config. Campaign: ALLIES maps 0->19, GERMAN maps 19->0 (rules §2);
 * difficulty tables indexed by level only. */
function createGame(data, opts = {}) {
  if (opts.mode === 'multi' && (opts.lives !== undefined || opts.upgrade !== undefined))
    throw new TypeError('MULTI economy requires per-player states');
  const cfg = Object.assign({}, CONFIG, opts.config || {});
  const faction = opts.faction || 'allies';
  const level = Math.max(0, Math.min(19, opts.level || 0));
  const mapIndex = faction === 'german' ? 19 - level : level;
  const ld = levelData(data, mapIndex);
  const spec = LEVELS[level];
  const state = {
    mode: opts.mode || 'single', players: [], respawnStallTicks: 0,
    cfg, tick: 0, phase: 'playing', // playing|won|lost
    faction, level, mapIndex,
    cells: ld.cells.slice(),
    tiles: ld.tiles || data.manifest.tiles,
    bld: ld.bld || null,
    rng: mulberry32(opts.seed || 1993),
    score: opts.score || 0,
    hiscore: opts.hiscore || 0, // session-best, reset per run (rules §9)
    airstrikes: cfg.startAirstrikes, // reset 3 every level (rules §6)
    upgradesThisLevel: 0,
    enemies: [], shells: [], items: [], effects: [],
    bombs: [],
    remaining: cfg.totalEnemies, toSpawn: cfg.totalEnemies,
    composition: spec.composition.slice(),
    cap: spec.cap, spawnInterval: spec.spawnInterval,
    spawnTimer: spec.spawnInterval, spawnCycle: 0, itemCycle: 0,
    freezeTimer: 0, gateTimer: 0,
    clearTimer: -1, hqDestroyed: false,
    bonusApplied: false, events: [],
  };
  if (!['single', 'multi'].includes(state.mode)) throw new TypeError('Unknown game mode');
  state.players = Array.from({ length: state.mode === 'multi' ? 2 : 1 }, (_, slot) => ({
    id: 'p' + (slot + 1), team: 'players', status: 'waiting', lifeId: 0,
    lives: opts.playerStates?.[slot]?.lives ?? opts.lives ?? cfg.startLives,
    upgrade: opts.playerStates?.[slot]?.upgrade ?? opts.upgrade ?? 0,
    powerTimer: 0, deathTimer: 0, ...opts.playerStates?.[slot],
  }));
  // Legacy solo accessors alias canonical actor fields; no second mutable copy.
  if (state.mode === 'single') {
    Object.defineProperty(state, 'player', { get: () => state.players[0] });
    for (const key of ['lives', 'upgrade', 'powerTimer', 'deathTimer', 'deathSetTick'])
      Object.defineProperty(state, key, { get: () => state.players[0][key],
        set: value => { state.players[0][key] = value; } });
  }
  for (let slot = 0; slot < state.players.length; slot++) spawnPlayer(state, true, 2, slot);
  return state;
}

/* Carry-over for next campaign level (rules §1/§9): score/lives/
 * upgrade/hiscore persist; airstrikes reset 3, upgradesThisLevel 0. */
function nextLevel(data, state, opts = {}) {
  return createGame(data, {
    mode: state.mode,
    playerStates: state.mode === 'multi' ? state.players.map(p => ({
      lives: p.lives - (p.status === 'dying' && p.lives > 0 && !p.replacementReserved ? 1 : 0),
      upgrade: p.alive && p.hp > 0 ? p.upgrade : 0, lifeId: p.lifeId,
    })) : undefined,
    faction: state.faction, level: state.level + 1,
    score: state.score, lives: state.lives, upgrade: state.upgrade,
    hiscore: state.hiscore, seed: opts.seed, config: state.cfg,
  });
}

function interpPos(ent, tickFloat) {
  if (ent.moveStartTick === undefined || !ent.moveDurTicks)
    return { x: ent.x, y: ent.y, progress: 1 };
  const progress = Math.max(0, Math.min(1,
    (tickFloat - ent.moveStartTick) / ent.moveDurTicks));
  return {
    x: ent.fromX + (ent.x - ent.fromX) * progress,
    y: ent.fromY + (ent.y - ent.fromY) * progress,
    progress,
  };
}

// Settle to the nearest cell centre: rushing to the destination can
// still travel almost a full cell even when capped to ~55 ms.
function settlePlayerMove(state, heading, tickFloat, p = state.player) {
  if (!p.alive || heading === p.moveHeading) return;
  const v = interpPos(p, tickFloat);
  if (v.progress >= 1) return;
  const remaining = p.moveStartTick + p.moveDurTicks - tickFloat;
  if (Math.hypot(v.x - p.px, v.y - p.py) <
      Math.hypot(v.x - p.x, v.y - p.y)) {
    p.x = p.px; p.y = p.py; // cancel the uncompleted cell reservation
  }
  p.fromX = v.x; p.fromY = v.y;
  p.moveStartTick = tickFloat;
  p.moveDurTicks = Math.min(remaining, 0.5);
}

function facePlayer(state, heading, tickFloat, p = state.player) {
  if (!p.alive || p.hp <= 0 || heading === p.heading) return;
  settlePlayerMove(state, heading, tickFloat, p);
  p.heading = heading;
  p.stepRequested = false;
}

/* ---- render-only firing math (no logic effect) ----
 * Shell visual position is a pure function of spawn tick: it appears
 * at the muzzle (MUZZLE_CELLS ahead of the firing cell centre), holds
 * there during the original spawn-next-tick delay, then travels at
 * exactly 1 cell / shellMoveTicks. Distance along heading is therefore
 * monotonic non-decreasing — the old renderer added a decaying
 * +0.42-cell "settle" offset on top of cell interpolation, so the
 * shell visibly jerked BACKWARD toward the tank before flying out. */
const MUZZLE_CELLS = 0.42;
const SCREEN_DIRS = [[1, 0.5], [-1, 0.5], [-1, -0.5], [1, -0.5]];
function shellVisualPos(sh, tickFloat) {
  const [dx, dy] = HEADINGS[sh.heading];
  if (sh.spawnTick === undefined || sh.ox === undefined) {
    const v = interpPos(sh, tickFloat);
    return { x: v.x + dx * MUZZLE_CELLS, y: v.y + dy * MUZZLE_CELLS,
             dist: MUZZLE_CELLS };
  }
  const dur = sh.moveDurTicks || 2;
  const dist = MUZZLE_CELLS +
    Math.max(0, tickFloat - (sh.spawnTick + 1)) / dur;
  return { x: sh.ox + dx * dist, y: sh.oy + dy * dist, dist };
}
/* Recoil: hull kicks opposite the heading, fast attack (~35 ms) then
 * smooth recovery, fully settled by 220 ms. Peak 8 screen px at 3x
 * zoom for a type-1 shell, 11 px for type-2 (upgrade/double-damage).
 * Render-only: never touches logic position, collision, or camera. */
const RECOIL_MS = 220, RECOIL_ATTACK_MS = 35;
function recoilOffset(heading, ageMs, type = 1) {
  if (ageMs < 0 || ageMs >= RECOIL_MS) return { x: 0, y: 0, amount: 0 };
  const peak = type >= 2 ? 11 : 8;
  const amount = ageMs < RECOIL_ATTACK_MS
    ? peak * (1 - Math.pow(1 - ageMs / RECOIL_ATTACK_MS, 2))
    : peak * Math.pow(1 - (ageMs - RECOIL_ATTACK_MS) /
                      (RECOIL_MS - RECOIL_ATTACK_MS), 1.6);
  const [ux, uy] = SCREEN_DIRS[heading];
  const len = Math.hypot(ux, uy);
  return { x: -ux / len * amount, y: -uy / len * amount, amount };
}
/* Muzzle flash: subtle, original palette, gone by 80 ms. */
function muzzleFlash(ageMs, type = 1) {
  if (ageMs < 0 || ageMs >= 80) return { alpha: 0, radius: 0 };
  const t = ageMs / 80;
  return { alpha: 0.9 * (1 - t),
           radius: (type >= 2 ? 17 : 13) * (0.55 + 0.45 * t) };
}

function tileAt(state, x, y) {
  if (x < 0 || y < 0 || x > 31 || y > 31) return null;
  return state.tiles[String(state.cells[y * 32 + x])] || null;
}
function isHQ(x, y) { return HQ_CELLS.some(([hx, hy]) => hx === x && hy === y); }
function isGateCell(x, y) {
  return GATE_CELLS.some(([gx, gy]) => gx === x && gy === y);
}

function spawnPlayer(state, first, heading = 2, slot = 0) {
  const old = state.players[slot];
  let y = 15;
  if (state.mode === 'multi') {
    const rows = slot === 0 ? [15,14,16,17] : [16,17,15,14];
    y = rows.find(cy => cellPassable(state, 28, cy, 28, cy, old));
    if (y === undefined) return false;
  } else if (!first) {
    for (const cy of RESPAWN_YS)
      if (cellPassable(state, 28, cy, 28, cy, null, true)) { y = cy; break; }
  }
  const p = {
    id: old.id, team: 'players', lifeId: old.lifeId + 1, status: 'active',
    lives: old.lives, upgrade: old.upgrade, powerTimer: state.mode === 'single' ? old.powerTimer : 0,
    deathTimer: 0, replacementReserved: false,
    x: 28, y, px: 28, py: y, fromX: 28, fromY: y,
    moveStartTick: -99, moveDurTicks: 1, moveHeading: heading, heading,
    hp: PLAYER_HP[old.upgrade], maxHp: PLAYER_HP[old.upgrade],
    fireTimer: 0, stepRequested: false, queuedFire: false,
    shieldTimer: state.cfg.respawnShieldTicks, speedTimer: 0,
  };
  Object.defineProperty(p, 'alive', { get: () => p.status === 'active',
    ...(state.mode === 'single' ? { set: value => { p.status = value ? 'active' : 'out'; } } : {}) });
  state.players[slot] = p;
  return true;
}

/* Collision (rules §4/§7, code 0x3a21/0x4f4f): bounds, occupancy,
 * impassable bit, height step |dh|<8 or dh==+-8. Gate cells block
 * enemies while gate active (defensive wall, rules §6 Med). */
function cellBlocker(state, x, y, fromX, fromY, self, ignoreOccupancy) {
  if (x < 0 || y < 0 || x >= 32 || y >= 32) return 'mapEdge';
  const t = tileAt(state, x, y);
  if (!t) return 'missingTile';
  if (t.impassable) return 'impassableTile';
  if (isHQ(x, y)) return 'hq';
  if (state.gateTimer > 0 && isGateCell(x, y) && self?.team !== 'players')
    return 'hqGate';
  const from = tileAt(state, fromX, fromY);
  if (from && Math.abs(t.height - from.height) > 8) return 'heightStep';
  if (ignoreOccupancy) return null;
  if (state.moveReservations) {
    const occupied = state.moveReservations.find(r => r.ent !== self && r.x === x && r.y === y);
    if (occupied) return occupied.ent.team === 'players' ? 'player' : 'enemy';
  }
  for (const p of state.players)
    if (p.alive && self !== p && ((p.x === x && p.y === y) ||
        (p.px === x && p.py === y && interpPos(p, state.tick).progress < 1))) return 'player';
  return state.enemies.some(e => e !== self && !e.dead && e.x === x && e.y === y)
    ? 'enemy' : null;
}

function cellPassable(state, x, y, fromX, fromY, self, ignoreOccupancy) {
  return cellBlocker(state, x, y, fromX, fromY, self, ignoreOccupancy) === null;
}

function tryMove(state, ent, heading, durTicks) {
  const [dx, dy] = HEADINGS[heading];
  const nx = ent.x + dx, ny = ent.y + dy;
  const blocked = cellBlocker(state, nx, ny, ent.x, ent.y, ent);
  if (blocked) return blocked;
  ent.px = ent.x; ent.py = ent.y;
  ent.fromX = ent.x; ent.fromY = ent.y;
  ent.x = nx; ent.y = ny;
  ent.moveStartTick = state.tick;
  ent.moveDurTicks = durTicks;
  ent.moveHeading = heading;
  state.moveReservations?.push({ ent, x: nx, y: ny });
  return null;
}

// Enemy turrets turn at 45° per tick. Keep the current direction on a tie.
function rotateTurret(ent) {
  const targetStep = ent.targetHeading * 2;
  const diff = ((targetStep - ent.turretStep) % 8 + 8) % 8;
  if (diff === 0) {
    ent.heading = ent.targetHeading;
    ent.turnDir = 0;
    return true;
  }
  ent.turnDir = diff < 4 ? 1 : diff > 4 ? -1 : (ent.turnDir || 1);
  ent.turretStep = (ent.turretStep + ent.turnDir + 8) % 8;
  if (ent.turretStep === targetStep) {
    ent.heading = ent.targetHeading;
    ent.turnDir = 0;
    return true;
  }
  return false;
}

function fireShell(state, owner, x, y, heading, type, ent) {
  // Spawns next tick (DS:d48a state), 1 cell/2 ticks (rules §5).
  state.shells.push({ x, y, px: x, py: y, fromX: x, fromY: y, ox: x, oy: y,
                      moveStartTick: state.tick + 1,
                      moveDurTicks: state.cfg.shellMoveTicks,
                      moveHeading: heading, spawnTick: state.tick,
                      heading, owner, shooterId: ent?.id ?? null, lifeId: ent?.lifeId ?? null, type, timer: 2 });
  const event = { kind: 'fire', x, y, owner, heading, type, ent: ent || null,
    playerId: ent?.id ?? null, lifeId: ent?.lifeId ?? null };
  state.events.push(event);
  return event;
}

function firePlayer(state, p = state.player) {
  if (state.phase !== 'playing' || !p.alive || p.hp <= 0 || p.fireTimer > 0) return null;
  p.queuedFire = false;
  p.fireTimer = state.cfg.fireCooldownTicks;
  const type = p.upgrade === 4 || p.powerTimer > 0 ? 2 : 1;
  return fireShell(state, 'player', p.x, p.y, p.heading, type, p);
}

function damageEnemy(state, enemy, dmg) {
  if (enemy.dead) return;
  enemy.hp -= dmg;
  if (enemy.hp > 0) return;
  enemy.dead = true;
  state.remaining -= 1;
  state.score += ENEMY_CLASSES[enemy.cls].score;
  state.effects.push({ kind: 'explosion', x: enemy.x, y: enemy.y, t: 0 });
  state.events.push({ kind: 'kill', x: enemy.x, y: enemy.y, cls: enemy.cls });
  dropItem(state);
  if (state.remaining === 0 && state.clearTimer < 0)
    state.clearTimer = state.cfg.clearDelayTicks; state.clearSetTick = state.tick;
}

function dropItem(state) {
  // Rotation (rules §6): index 0-7 codes 0-7; index 8 alternates
  // code 8 (+5) / 10 (+10) per cycle; index 9 upgrade variant.
  const idx = state.itemCycle % 10;
  const cycle = Math.floor(state.itemCycle / 10);
  state.itemCycle += 1;
  let code;
  if (idx < 8) code = idx;
  else if (idx === 8) code = cycle % 2 === 0 ? 8 : 10;
  else code = state.faction === 'german' ? 12 + (state.tick % 2)
                                          : 14 + (state.tick % 2);
  const kind = ITEM_KINDS[code];
  for (let tries = 0; tries < 4; tries++) {
    const x = Math.floor(state.rng() * 32), y = Math.floor(state.rng() * 32);
    const t = tileAt(state, x, y);
    // Keep the original sprite exclusions and reject cells the player cannot enter.
    const spr = t && t.sprite;
    const rejected = (!t || t.impassable || isHQ(x, y)) ||
      (spr !== undefined && ((spr >= 0xab && spr <= 0xc2) || (spr >= 0xdb && spr <= 0x139)));
    if (!rejected) {
      state.items.push({ kind, code, x, y, t: state.cfg.itemLifetimeTicks });
      return;
    }
  }
}

function killInDiamond(state, p = state.player) {
  // Diamond bomb (rules §6): rows y-9.., widths 1,3,...,15,...,1
  // around player — Manhattan radius 8 with row widths as coded.
  for (const e of state.enemies) {
    if (e.dead) continue;
    const dy = e.y - p.y, dx = Math.abs(e.x - p.x);
    if (Math.abs(dy) <= 8 && dx <= 8 - Math.abs(dy))
      damageEnemy(state, e, 99);
  }
}

function applyItem(state, kind, p = state.player) {
  const cfg = state.cfg;
  state.events.push({ kind: 'item', item: kind, playerId: p.id, lifeId: p.lifeId });
  switch (kind) {
    case '1up': p.lives += 1; break;
    case 'bomb': killInDiamond(state, p); break;
    case 'fire': state.airstrikes += 1; break;
    case 'time': state.freezeTimer = cfg.freezeTicks; break;
    case 'pow': p.powerTimer = cfg.powerTicks; break;
    case 'shield': p.shieldTimer = cfg.shieldTicks; break;
    case 'gate': state.gateTimer = cfg.gateTicks; break;
    case 'speed': p.speedTimer = cfg.speedTicks; break;
    case 'score5': state.score += 5; break;
    case 'score10': state.score += 10; break;
    case 'upgrade':
      state.upgradesThisLevel += 1; // Capped pickups still earn the level-clear bonus.
      if (p.upgrade < 4) {
        p.upgrade++;
        p.maxHp = PLAYER_HP[p.upgrade];
        p.hp = p.maxHp; // Original handler reloads current HP only when the tier increases.
      }
      break;
  }
}

function airstrike(state, p = state.player) {
  // 17x5 rectangle ahead along heading (rules §6). Exact offset by
  // heading parity not fully traced — rectangle starts at player
  // cell, extends 17 ahead, 2 either side. Flagged unknown.
  if (state.airstrikes <= 0 || !p.alive) return false;
  state.airstrikes -= 1;
  const [dx, dy] = HEADINGS[p.heading];
  state.events.push({ kind: 'airstrike', x: p.x, y: p.y, heading: p.heading, playerId: p.id, lifeId: p.lifeId });
  for (const e of [...state.enemies]) {
    if (e.dead) continue;
    const rx = e.x - p.x, ry = e.y - p.y;
    const along = rx * dx + ry * dy;
    const across = Math.abs(rx * dy - ry * dx);
    if (along >= 0 && along < 17 && across <= 2) damageEnemy(state, e, 99);
  }
  return true;
}

function spawnEnemy(state) {
  if (state.toSpawn <= 0) return;
  const alive = state.enemies.filter(e => !e.dead).length;
  if (alive >= state.cap) return; // cap by level (rules §7)
  for (let tries = 0; tries < 3; tries++) {
    const [x, y] = SPAWN_POINTS[state.spawnCycle % 3];
    state.spawnCycle += 1;
    if (!cellPassable(state, x, y, x, y, null)) continue;
    let roll = Math.floor(state.rng() * state.toSpawn), cls = 0;
    while (roll >= state.composition[cls]) { roll -= state.composition[cls]; cls += 1; }
    state.composition[cls] -= 1;
    state.toSpawn -= 1;
    state.enemies.push({
      x, y, px: x, py: y, fromX: x, fromY: y, moveStartTick: -99,
      moveDurTicks: 1, moveHeading: 0, heading: 0, targetHeading: 0,
      turretStep: 0, turnDir: 0, cls, hp: ENEMY_CLASSES[cls].hp,
      aiState: 'move', aiTimer: 0, halfStep: false,
      fireTimer: ENEMY_CLASSES[cls].fire, dead: false,
    });
    return;
  }
}

/* Enemy AI state machine (rules §7): move/turn/fire/recoil, AI step
 * every 2 ticks, half-step commit on second step, weighted-random
 * turn via DS:02a1 table, un-aimed fire at cell boundary. */
function enemyAI(state, e) {
  e.aiTimer -= 1;
  if (e.aiTimer > 0) return;
  e.aiTimer = state.cfg.aiStepTicks;
  if (e.aiState === 'turn') {
    if (rotateTurret(e)) e.aiState = 'move';
    return;
  }
  if (e.aiState === 'fire') {
    if (ENEMY_CLASSES[e.cls].bomber) {
      state.bombs.push({ x: e.x, y: e.y, fuse: state.cfg.bombFuseTicks });
      state.events.push({ kind: 'bombDrop', x: e.x, y: e.y });
    } else {
      fireShell(state, 'enemy', e.x, e.y, e.heading, 1, e);
    }
    e.fireTimer = ENEMY_CLASSES[e.cls].fire;
    e.aiState = 'recoil';
    return;
  }
  if (e.aiState === 'recoil') { e.aiState = 'move'; return; }
  // move state
  if (e.halfStep) {
    e.halfStep = false; // commit phase (cell already reserved)
    if (e.fireTimer <= 0) e.aiState = 'fire';
    return;
  }
  const [dx, dy] = HEADINGS[e.heading];
  if (cellPassable(state, e.x + dx, e.y + dy, e.x, e.y, e)) {
    tryMove(state, e, e.heading, state.cfg.enemyMoveTicks);
    e.halfStep = true;
    return;
  }
  // Blocked: weighted-random among other passable headings.
  let mask = 0;
  for (let h = 0; h < 4; h++) {
    if (h === e.heading) continue;
    const [hx, hy] = HEADINGS[h];
    if (cellPassable(state, e.x + hx, e.y + hy, e.x, e.y, e))
      mask |= (1 << h);
  }
  if (!mask) return; // keep heading (rules §7)
  const weights = TURN_WEIGHTS[mask - 1];
  let roll = state.rng() * 100;
  for (let h = 0; h < 4; h++) {
    roll -= weights[h];
    if (roll < 0) { e.targetHeading = h; break; }
  }
  e.aiState = 'turn';
}

function crushCactusOnArrival(state, ent) {
  if (ent.moveStartTick < 0) return;
  const arrival = ent.moveStartTick + ent.moveDurTicks;
  if (!(state.tick - 1 < arrival && arrival <= state.tick)) return;
  const { x, y } = ent;
  const sprite = tileAt(state, x, y)?.sprite;
  if (sprite !== 93 && sprite !== 94 && sprite !== 95) return;
  // The original BLD gives cactus no replacement. The remake clears it to plain sand.
  const sand = Object.keys(state.tiles).find(id => state.tiles[id].sprite === 82);
  if (sand === undefined) return;
  const cell = y * 32 + x;
  const from = state.cells[cell];
  state.cells[cell] = Number(sand);
  state.events.push({ kind: 'terrain', x, y, from, to: Number(sand), cause: 'crush' });
}

function transformTile(state, x, y, times) {
  // Terrain destruction (rules §5 0x541c): class<=4 transforms via
  // BLD table, repeated up to shell-type times while result is
  // impassable-class. BLD indexing is off by one in the original:
  // table loads at DS:eb87 but 0x544b reads [bx-0x147a] = DS:eb86+tile,
  // i.e. target = bld[tile-1]. bld[tile] gave each wall the next
  // wall's damaged sprite — a perpendicular square chunk appearing
  // before collapse (Max playtest). bld[tile-1] chains are clean
  // same-orientation progressions (46->60->90, 53->67->74->85).
  const from = state.cells[y * 32 + x];
  for (let i = 0; i < times; i++) {
    const t = tileAt(state, x, y);
    if (!t || t.class > 4) break;
    const cur = state.cells[y * 32 + x];
    const next = state.bld ? (cur > 0 ? state.bld[cur - 1] : 0) : t.bld;
    if (!next || next === cur) break;
    state.cells[y * 32 + x] = next;
    const nt = tileAt(state, x, y);
    if (!nt || !nt.impassable) break;
  }
  const to = state.cells[y * 32 + x];
  if (to !== from)
    state.events.push({ kind: 'terrain', x, y, from, to });
  return to !== from;
}

/* Render-only wall-collapse transition: on a terrain transform the
 * renderer keeps drawing the OLD sprite sinking + fading over the
 * new damaged/rubble sprite for COLLAPSE_MS, with a dust puff at the
 * base — impact -> collapse, no orientation flip or square chunk.
 * Logic state changes instantly as in the original; this only
 * smooths the visual swap. */
const COLLAPSE_MS = 300;
function collapseAnim(ageMs) {
  if (ageMs < 0 || ageMs >= COLLAPSE_MS)
    return { active: false, oldAlpha: 0, sinkPx: 0, dustAlpha: 0,
             dustRadius: 0 };
  const t = ageMs / COLLAPSE_MS;
  return { active: true,
           oldAlpha: 1 - t * t,
           sinkPx: 12 * t * t,
           dustAlpha: 0.55 * (1 - t),
           dustRadius: 18 + 46 * t };
}

function stepShells(state) {
  for (const s of state.shells) {
    s.timer -= 1;
    if (s.timer > 0) continue;
    s.timer = state.cfg.shellMoveTicks;
    const shooter = state.mode === 'single' ? state.player :
      state.players.find(p=>p.id===s.shooterId && p.lifeId===s.lifeId && p.alive);
    const anchor = shooter || {x:s.ox,y:s.oy};
    if (s.owner === 'player' &&
        (Math.abs(s.x - anchor.x) > 7 || Math.abs(s.y - anchor.y) > 7)) { s.dead = true; continue; }
    const [dx, dy] = HEADINGS[s.heading];
    const nx = s.x + dx, ny = s.y + dy;
    const t = tileAt(state, nx, ny);
    if (!t) { s.dead = true; continue; }
    // HQ: enemy shells only (rules §8); player shells cannot hit HQ.
    if (s.owner === 'enemy' && isHQ(nx, ny)) {
      s.dead = true; state.hqDestroyed = true;
      if (state.mode === 'single') state.player.hp = 0;
      state.effects.push({ kind: 'explosion', x: nx, y: ny, t: 0 });
      state.events.push({ kind: 'hq' });
      continue;
    }
    // Gate wall stops enemy shells while active (height 0x28, §6 Med).
    if (s.owner === 'enemy' && state.gateTimer > 0 && isGateCell(nx, ny)) {
      s.dead = true;
      state.effects.push({ kind: 'explosion', x: nx, y: ny, t: 0 });
      state.events.push({ kind: 'impact' });
      continue;
    }
    // Terrain hit only when height - shell height >= 8 (0x5677).
    if (t.height >= 8) {
      s.dead = true;
      state.effects.push({ kind: 'explosion', x: nx, y: ny, t: 0 });
      transformTile(state, nx, ny, s.type);
      state.events.push({ kind: 'impact' });
      continue;
    }
    s.px = s.x; s.py = s.y;
    s.fromX = s.x; s.fromY = s.y; s.x = nx; s.y = ny;
    s.moveStartTick = state.tick;
    s.moveDurTicks = state.cfg.shellMoveTicks;
    s.moveHeading = s.heading;
    if (s.owner === 'player') {
      const hit = state.enemies.find(e => !e.dead && e.x === nx && e.y === ny);
      if (hit) {
        s.dead = true;
        // damage = type, doubled while double-damage active (§5)
        damageEnemy(state, hit, s.type * ((shooter ? shooter.powerTimer>0 : state.tick<s.powerUntilTick) ? 2 : 1));
        if (!hit.dead) state.events.push({ kind: 'impact' });
      }
    } else {
      for (const p of state.players)
        if (p.alive && p.hp>0 && p.x===nx && p.y===ny) {
          s.dead=true;
          if (p.shieldTimer<=0) {
            p.hp--;
            state.events.push({kind:'playerHit',playerId:p.id,lifeId:p.lifeId});
          } else state.events.push({ kind: 'impact' });
        }
    }
  }
  // Opposing shells in same cell annihilate (rules §5).
  for (const a of state.shells) for (const b of state.shells)
    if (a !== b && !a.dead && !b.dead && a.owner !== b.owner &&
        a.x === b.x && a.y === b.y) {
      a.dead = b.dead = true;
      state.events.push({ kind: 'impact' });
    }
  state.shells = state.shells.filter(s => !s.dead);
}

function stepBombs(state) {
  for (const b of state.bombs) {
    b.fuse -= 1;
    if (b.fuse > 0) continue;
    b.dead = true;
    state.effects.push({ kind: 'explosion', x: b.x, y: b.y, t: 0 });
    state.events.push({ kind: 'bombBlast', x: b.x, y: b.y });
    // Splash: instant player death in 3x3 unless shield (rules §5);
    // 8 neighbours height in (0,0x28) tile-transformed.
    for (const p of state.players)
      if (p.alive && p.hp > 0 && p.shieldTimer <= 0 &&
          Math.abs(p.x - b.x) < 2 && Math.abs(p.y - b.y) < 2) p.hp = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const t = tileAt(state, b.x + dx, b.y + dy);
      if (t && t.height > 0 && t.height < 0x28)
        transformTile(state, b.x + dx, b.y + dy, 1);
    }
  }
  state.bombs = state.bombs.filter(b => !b.dead);
}

function dangerActive(state) {
  // rules §10: enemy x>=26, or enemy shell x>=26 and 11<=y<=20.
  return state.enemies.some(e => !e.dead && e.x >= 26) ||
    state.shells.some(s => s.owner === 'enemy' && s.x >= 26 &&
                            s.y >= 11 && s.y <= 20);
}

/* TOP 10 (rules §1): shipped FAME.LST seed; insert if strictly
 * greater than an entry; name max 10 chars A-Z 0-9 . space. */
const TOP10_SEED = [
  ['PARLIAMENT',1000],['MORE LUAN',850],['555 KAO',560],['WINSTON LI',310],
  ['MARBO CHEN',290],['MILD SEVEN',213],['KENT LIU',175],['Y.S.L.',129],
  ['G.W.S',38],['G.W.S',22],
].map(([name, score]) => ({ name, score }));
function qualifiesTop10(table, score) {
  return table.some(e => score > e.score);
}
function insertTop10(table, name, score) {
  const clean = String(name || '').toUpperCase()
    .replace(/[^A-Z0-9. ]/g, '').slice(0, 10);
  const out = table.map(e => ({ ...e }));
  const at = out.findIndex(e => score > e.score);
  if (at < 0) return out;
  out.splice(at, 0, { name: clean, score });
  return out.slice(0, 10);
}

/* One logic tick. Update order mirrors original as closely as the
 * evidence allows (rules §1): timers -> player fire/airstrike ->
 * enemy spawn+AI -> projectiles -> bombs/items; death/clear checks
 * at tick boundaries. Movement gates run in tick ISR originally. */
function logMoveWait(state, p, heading, blockedReason, ticksToArrival) {
  const [dx, dy] = HEADINGS[heading];
  const x = p.x + dx, y = p.y + dy;
  const t = tileAt(state, x, y);
  const enemy = state.enemies.find(e => !e.dead && e.x === x && e.y === y);
  const shell = state.shells.find(e => !e.dead && e.x === x && e.y === y);
  const item = state.items.find(e => !e.dead && e.x === x && e.y === y);
  state.events.push({
    kind: 'moveBlocked', playerId: p.id, lifeId: p.lifeId, blockedReason, heldHeading: heading,
    heading: p.heading, x: p.x, y: p.y, aheadX: x, aheadY: y,
    tileId: x >= 0 && x < 32 && y >= 0 && y < 32 ? state.cells[y * 32 + x] : null,
    passable: t ? !t.impassable : null, height: t?.height ?? null,
    occupant: enemy ? { kind: 'enemy', class: enemy.cls } :
      shell ? { kind: 'shell', owner: shell.owner } : item ? { kind: 'item', type: item.kind } : null,
    gateTicks: Math.max(0, ticksToArrival), hqGateTimer: state.gateTimer,
    fireTimer: p.fireTimer,
    settling: ticksToArrival > 0 && p.moveDurTicks <= 0.5,
  });
}

function controlPlayer(state, p, input) {
  const cfg = state.cfg;
    if (input.heading != null && (input.pressed !== false || input.resumed)) {
      facePlayer(state, input.heading, state.tick, p);
      p.stepRequested = !input.resumed;
    }
    const keepMoving = input.move && input.heading === p.heading;
    // The rendered cell's arrival is the only travel gate.
    const ticksToArrival = p.moveStartTick + p.moveDurTicks - state.tick;
    let blocked;
    if (!input.blockMovement && (p.stepRequested || keepMoving) && ticksToArrival <= 0) {
      const dur = p.speedTimer > 0 ? cfg.playerMoveTicks / 2 : cfg.playerMoveTicks;
      blocked = tryMove(state, p, p.heading, dur);
      p.stepRequested = false;
    }
    if (input.heldHeading != null && blocked !== null &&
        (ticksToArrival <= 0 || p.moveDurTicks <= 0.5)) {
      const waiting = ticksToArrival > 0 ? 'settling' :
        input.move && !keepMoving ? 'headingMismatch' : 'directionPending';
      logMoveWait(state, p, input.heldHeading, blocked || waiting, ticksToArrival);
    }
    // Remember a press during cooldown. A released hold stops automatic fire.
    if (input.fire && input.firePressed !== false && p.fireTimer > 0)
      p.queuedFire = true;
    if (input.fire || p.queuedFire) firePlayer(state, p);
    if (input.airstrike) airstrike(state, p);
}

function collectItems(state, p, claims = state.items) {
  if (!p.alive || p.hp <= 0 || interpPos(p, state.tick).progress < 1) return;
  for (const it of claims)
    if (!it.dead && it.x === p.x && it.y === p.y) {
      it.dead = true; applyItem(state, it.kind, p);
    }
}

function coopPlayers(state, inputs) {
  const order = state.tick % 2 === 0 ? [0,1] : [1,0];
  inputs = inputs.slice();
  for (const slot of order) {
    const p = state.players[slot];
    if (p.status === 'dying' && state.tick > p.deathSetTick && --p.deathTimer <= 0) {
      if (p.lives > 0) {
        p.lives--; p.replacementReserved = true; p.status = 'waiting';
        p.upgrade = p.powerTimer = p.speedTimer = p.shieldTimer = p.fireTimer = 0;
        p.queuedFire = p.stepRequested = false;
      } else p.status = 'out';
    }
    if (p.status === 'waiting' && p.replacementReserved) {
      if (spawnPlayer(state, false, 2, slot)) {
        inputs[slot] = {}; // An intent sampled from the dead life cannot control its replacement.
        const next = state.players[slot];
        state.events.push({kind:'respawn', playerId:next.id, lifeId:next.lifeId, x:next.x, y:next.y});
      } else state.events.push({kind:'respawnWait', playerId:p.id, lifeId:p.lifeId,
        candidates:[14,15,16,17].map(y=>({x:28,y,reason:cellBlocker(state,28,y,28,y,p)}))});
    }
  }
  const claims = state.items.slice(); // Bomb drops cannot recursively enter this pickup phase.
  for (const slot of order) collectItems(state, state.players[slot], claims);
  state.moveReservations = [];
  for (const ent of [...state.players.filter(p=>p.alive), ...state.enemies.filter(e=>!e.dead)]) {
    state.moveReservations.push({ent,x:ent.x,y:ent.y});
    if (ent.team === 'players' && interpPos(ent,state.tick).progress < 1)
      state.moveReservations.push({ent,x:ent.px,y:ent.py});
  }
  // Movement/fire is personal; shared AIR requests are arbitrated after both decisions.
  for (const slot of order) {
    const p = state.players[slot], input = inputs[slot] || {};
    if (p.alive && p.hp > 0) controlPlayer(state, p, {...input, airstrike:false});
  }
  delete state.moveReservations;
  for (const slot of order) {
    const p = state.players[slot];
    if (p.alive && p.hp > 0 && inputs[slot]?.airstrike && !airstrike(state,p))
      state.events.push({kind:'noAirstrike',playerId:p.id,lifeId:p.lifeId});
  }
}

function coopDeathsAndResult(state) {
  for (const p of state.players) {
    if (p.alive && p.hp <= 0) {
      p.hp = 0; p.status = 'dying';
      p.deathSetTick = state.tick + 1; p.deathTimer = state.cfg.deathDelayTicks;
      p.queuedFire = p.stepRequested = false;
      for (const sh of state.shells)
        if (sh.shooterId === p.id && sh.lifeId === p.lifeId)
          sh.powerUntilTick = state.tick + p.powerTimer;
      state.effects.push({kind:'explosion',x:p.x,y:p.y,t:0});
      state.events.push({kind:'death',playerId:p.id,lifeId:p.lifeId,x:p.x,y:p.y});
    }
  }
  const active = state.players.some(p=>p.alive && p.hp>0);
  const waiting = state.players.some(p=>p.status==='waiting' && p.replacementReserved);
  if (active || !waiting) state.respawnStallTicks=0;
  else if (state.freezeTimer<=0) state.respawnStallTicks++;
  const viable = state.players.some(p=>(p.alive && p.hp>0) ||
    (p.status==='dying' && p.lives>0) || (p.status==='waiting' && p.replacementReserved));
  const reason = state.hqDestroyed ? 'hq' : !viable ? 'noPlayers' :
    state.respawnStallTicks>=90 ? 'spawnBlocked' : null;
  if (reason) { state.phase='lost'; state.lossReason=reason; }
}

function step(state, input = {}) {
  if (state.phase !== 'playing') return state;
  if (state.mode === 'multi' && !Array.isArray(input)) {
    if (Object.keys(input).length) throw new TypeError('MULTI inputs must be a slot array');
    input = [];
  }
  state.events = [];
  state.tick += 1;
  const p = state.player, cfg = state.cfg;

  // --- timers (tick ISR) ---
  if (state.freezeTimer > 0) state.freezeTimer -= 1;
  if (state.gateTimer > 0) state.gateTimer -= 1;
  for (const actor of state.players)
    for (const field of ['powerTimer','shieldTimer','speedTimer','fireTimer'])
      if (actor[field] > 0) actor[field]--;
  for (const e of state.enemies)
    if (!e.dead && state.freezeTimer <= 0 && e.fireTimer > 0)
      e.fireTimer -= 1;

  for (const actor of state.players)
    if (actor.alive && actor.hp>0) crushCactusOnArrival(state, actor);
  for (const e of state.enemies)
    if (!e.dead) crushCactusOnArrival(state, e);

  // Solo retains the original death/input cadence; the world still ticks once.
  if (state.mode === 'multi') coopPlayers(state, input);
  else {
  // --- player ---
  if (p.alive && p.hp > 0) {
    collectItems(state, p);
    controlPlayer(state, p, input);
  } else if (p.hp <= 0 && p.alive) {
    p.alive = false;
    state.deathTimer = cfg.deathDelayTicks;
    state.deathSetTick = state.tick;
    state.effects.push({ kind: 'explosion', x: p.x, y: p.y, t: 0 });
    state.events.push({ kind: 'tankBlast' });
  }
  if (!p.alive && input.heldHeading != null)
    logMoveWait(state, p, input.heldHeading, 'respawning', 0);
  if (!p.alive && state.tick > state.deathSetTick) {
    state.deathTimer -= 1;
    if (state.deathTimer <= 0) {
      if (state.hqDestroyed || state.lives === 0) {
        state.phase = 'lost';
      } else {
        state.lives -= 1;
        state.upgrade = 0; // lost on death (rules §4)
        spawnPlayer(state, false, input.move ? input.heading : undefined);
      }
    }
  }

  }

  // --- enemies: spawn + AI (halted while frozen, rules §6) ---
  if (state.freezeTimer <= 0) {
    state.spawnTimer -= 1;
    if (state.spawnTimer <= 0) {
      state.spawnTimer = state.spawnInterval;
      spawnEnemy(state);
    }
    for (const e of state.enemies) if (!e.dead) enemyAI(state, e);
  }
  state.enemies = state.enemies.filter(e => !e.dead);

  // --- projectiles / bombs (shells fly while frozen) ---
  stepShells(state);
  stepBombs(state);

  // --- items / effects lifetimes ---
  for (const it of state.items) { it.t -= 1; if (it.t <= 0) it.dead = true; }
  state.items = state.items.filter(i => !i.dead);
  for (const fx of state.effects) {
    fx.t += 1;
    if (fx.kind === 'explosion' && fx.t > 6) fx.dead = true;
  }
  state.effects = state.effects.filter(f => !f.dead);

  if (state.mode === 'multi') coopDeathsAndResult(state);

  // --- level clear + bonus (rules §8/§9) ---
  if ((state.mode === 'single' || state.phase === 'playing') && state.clearTimer > 0 && state.tick > state.clearSetTick) {
    state.clearTimer -= 1;
    if (state.clearTimer === 0 && !state.bonusApplied) {
      state.bonusApplied = true;
      state.score += state.airstrikes * 10 + state.upgradesThisLevel * 5;
      state.phase = state.level === 19 ? 'campaignWon' : 'won';
    }
  }
  state.hiscore = Math.max(state.hiscore, state.score);
  return state;
}

const BE_LOGIC = { CONFIG, HEADINGS, HQ_CELLS, GATE_CELLS, SPAWN_POINTS,
  ENEMY_CLASSES, LEVELS, LEVEL0, PLAYER_HP, TURN_WEIGHTS, PASS_CODES,
  ITEM_CYCLE, ITEM_KINDS, TOP10_SEED, createGame, nextLevel, step,
  tileAt, cellPassable, dangerActive, isHQ, isGateCell, airstrike,
  applyItem, spawnEnemy, interpPos, settlePlayerMove, shellVisualPos, recoilOffset,
  muzzleFlash, MUZZLE_CELLS, RECOIL_MS, resolvePasscode, qualifiesTop10,
  insertTop10, transformTile, collapseAnim, COLLAPSE_MS,
  facePlayer, firePlayer, visualHeading,
  turretVisualHeading, rotateTurret, isTallTile, entityDepth };
if (typeof module !== 'undefined' && module.exports) module.exports = BE_LOGIC;
if (typeof window !== 'undefined') window.BE_LOGIC = BE_LOGIC;
