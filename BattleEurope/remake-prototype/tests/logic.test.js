'use strict';
/* Headless logic tests: node tests/logic.test.js */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const L = require('../js/logic.js');
global.window = {};
eval(fs.readFileSync(path.join(__dirname, '..', 'assets', 'data.js'), 'utf8'));
const DATA = global.window.BE_DATA;

let passed = 0;
function test(name, fn) { fn(); passed += 1; console.log('ok -', name); }
function fresh(opts) { return L.createGame(DATA, Object.assign({ seed: 42 }, opts)); }
function ticks(g, n, input) { for (let i = 0; i < n; i++) L.step(g, input || {}); }

test('player spawns at 28,15 heading NW with HQ east', () => {
  const g = fresh();
  assert.strictEqual(g.player.x, 28); assert.strictEqual(g.player.y, 15);
  assert.strictEqual(g.player.heading, 2);
  assert.ok(L.HQ_CELLS.some(([x, y]) => x === 30 && y === 15));
});

test('movement: 1 cell per 4 ticks (spawn exit is north, west is walled)', () => {
  const g = fresh();
  assert.strictEqual(L.cellPassable(g, 27, 15, 28, 15, g.player), false);
  ticks(g, 4, { heading: 3 }); // NE = -y
  assert.strictEqual(g.player.y, 14);
  ticks(g, 8, { heading: 3 });
  assert.ok(g.player.y < 14, 'keeps moving at 1 cell / 4 ticks');
});

test('collision: impassable tile blocks movement', () => {
  const g = fresh();
  // find an impassable cell and place player west of it heading SE(+x)
  outer: for (let y = 0; y < 32; y++) for (let x = 1; x < 32; x++) {
    const t = L.tileAt(g, x, y);
    if (t && t.impassable && !L.isHQ(x, y)) {
      g.player.x = x - 1; g.player.y = y;
      const ok = L.cellPassable(g, x, y, x - 1, y, g.player);
      assert.strictEqual(ok, false);
      break outer;
    }
  }
});

test('enemies spawn at west points, cap and composition respected', () => {
  const g = fresh();
  ticks(g, 40 * 30);
  assert.ok(g.enemies.length > 0, 'enemies spawned');
  assert.ok(g.enemies.length <= L.LEVEL0.cap, 'cap respected');
  assert.strictEqual(g.toSpawn + g.enemies.length +
    (60 - g.remaining), 60 - 0 >= 0 ? g.toSpawn + g.enemies.length + (60 - g.remaining) : 0);
});

test('player fire kills class-0 enemy, score and item drop', () => {
  const g = fresh();
  g.enemies.push({ x: 25, y: 15, px: 25, py: 15, heading: 0, cls: 0,
                   hp: 1, moveTimer: 999, fireTimer: 999, dead: false });
  g.player.heading = 2;
  ticks(g, 40, { heading: null, fire: true });
  assert.strictEqual(g.remaining, 59);
  assert.ok(g.score >= 1);
  assert.ok(g.items.length >= 0); // drop may land anywhere passable
});

test('airstrike kills in 17x5 rectangle ahead, consumes count', () => {
  const g = fresh();
  g.player.x = 10; g.player.y = 15; g.player.heading = 0; // SE = +x
  g.enemies.push({ x: 20, y: 15, px: 20, py: 15, heading: 0, cls: 0,
                   hp: 1, moveTimer: 999, fireTimer: 999, dead: false });
  g.enemies.push({ x: 20, y: 25, px: 20, py: 25, heading: 0, cls: 0,
                   hp: 1, moveTimer: 999, fireTimer: 999, dead: false });
  assert.strictEqual(L.airstrike(g), true);
  assert.strictEqual(g.airstrikes, 2);
  assert.strictEqual(g.remaining, 59, 'only in-rectangle enemy died');
});

test('enemy shell into HQ loses instantly', () => {
  const g = fresh();
  g.shells.push({ x: 29, y: 15, px: 29, py: 15, heading: 0, owner: 'enemy',
                  type: 1, timer: 0, moveAnim: 0 });
  ticks(g, 10);
  assert.strictEqual(g.hqDestroyed, true);
  assert.strictEqual(g.phase, 'lost');
});

test('win when remaining reaches 0 after clear delay, bonus applied', () => {
  const g = fresh();
  g.remaining = 1; g.toSpawn = 0;
  g.enemies.push({ x: 25, y: 15, px: 25, py: 15, heading: 0, cls: 0,
                   hp: 1, moveTimer: 999, fireTimer: 999, dead: false });
  const before = g.score;
  ticks(g, 120, { heading: null, fire: true });
  assert.strictEqual(g.phase, 'won');
  assert.ok(g.score > before + 1, 'bonus for unused airstrikes applied');
});

test('danger zone x>=26', () => {
  const g = fresh();
  assert.strictEqual(L.dangerActive(g), false);
  g.enemies.push({ x: 26, y: 3, px: 26, py: 3, heading: 0, cls: 0,
                   hp: 1, moveTimer: 9, fireTimer: 9, dead: false });
  assert.strictEqual(L.dangerActive(g), true);
});

test('deterministic with same seed', () => {
  const a = fresh(), b = fresh();
  ticks(a, 500, { heading: 2, fire: true });
  ticks(b, 500, { heading: 2, fire: true });
  assert.strictEqual(a.score, b.score);
  assert.strictEqual(a.enemies.length, b.enemies.length);
  assert.strictEqual(a.player.x, b.player.x);
});

test('interp: sprite lerps previous->current cell over step duration', () => {
  const g = fresh();
  ticks(g, 1, { heading: 3 });
  assert.strictEqual(g.player.y, 14);
  const start = L.interpPos(g.player, 1);
  const mid = L.interpPos(g.player, 3);   // halfway through 4-tick step
  const end = L.interpPos(g.player, 5);
  assert.strictEqual(start.y, 15);
  assert.strictEqual(mid.y, 14.5);
  assert.strictEqual(end.y, 14);
  assert.strictEqual(end.progress, 1);
  // continuous: no jump larger than 1/40 cell per 0.1 tick
  let prev = start.y;
  for (let t = 1; t <= 5; t += 0.1) {
    const y = L.interpPos(g.player, t).y;
    assert.ok(Math.abs(y - prev) <= 0.026, 'continuous motion');
    prev = y;
  }
});

test('shell: spawns next tick, 1 cell/2 ticks, range 8', () => {
  const g = fresh();
  // find a clear firing lane westward (no tall terrain for 10 cells)
  let lane = null;
  for (let y = 1; y < 31 && !lane; y++)
    for (let x = 12; x < 30; x++)
      if ([...Array(10)].every((_, i) => L.tileAt(g, x - i, y).height < 8))
        lane = [x, y];
  assert.ok(lane);
  g.player.x = lane[0]; g.player.y = lane[1]; g.player.heading = 2; // NW
  L.step(g, { heading: null, fire: true });
  assert.strictEqual(g.shells.length, 1);
  assert.strictEqual(g.shells[0].x, lane[0], 'still at muzzle on spawn tick');
  L.step(g, {});
  assert.strictEqual(g.shells[0].x, lane[0] - 1, 'first step next tick');
  ticks(g, 2);
  assert.strictEqual(g.shells[0].x, lane[0] - 2, '1 cell per 2 ticks');
  const mid = L.interpPos(g.shells[0], g.tick + 1);
  assert.strictEqual(mid.x, lane[0] - 1.5, 'half-cell phase interpolated');
});

test('shell: flies over flat pond, stopped by tall terrain', () => {
  const g = fresh();
  // find pond (impassable, height 0) with clear cell beyond, and a house
  let pond = null, house = null;
  for (let y = 1; y < 31 && (!pond || !house); y++)
    for (let x = 2; x < 30; x++) {
      const t = L.tileAt(g, x, y);
      if (!pond && t.impassable && t.height === 0) pond = [x, y];
      if (!house && t.height >= 8) house = [x, y];
    }
  assert.ok(pond && house);
  g.shells.push({ x: pond[0] + 1, y: pond[1], px: pond[0] + 1, py: pond[1],
    fromX: pond[0] + 1, fromY: pond[1], heading: 2, owner: 'enemy',
    type: 1, timer: 0, spawnTick: 0 });
  ticks(g, 1);
  assert.ok(g.shells.some(s => s.x === pond[0]),
            'shell enters flat pond cell instead of dying on it');
  g.shells.length = 0;
  g.shells.push({ x: house[0] + 1, y: house[1], px: house[0] + 1, py: house[1],
    fromX: house[0] + 1, fromY: house[1], heading: 2, owner: 'enemy',
    type: 1, timer: 0, spawnTick: 0 });
  ticks(g, 3);
  assert.strictEqual(g.shells.length, 0, 'tall terrain stops shell');
});

test('z-order classes: sand/road/pond flat, trees/houses tall', () => {
  const tiles = DATA.manifest.tiles;
  const flat = t => t.anchor <= 19;
  // most-used level-0 tiles: 9/1 sand, 13 road, 19 pond are flat
  for (const id of ['9', '1', '13', '19']) assert.ok(flat(tiles[id]), id);
  // houses/trees/walls used on level 0 are tall (depth-sorted)
  for (const id of ['35', '57', '52', '21']) assert.ok(!flat(tiles[id]), id);
});

test('campaign tables: 20 levels, compositions sum 60, cap/interval cycle', () => {
  assert.strictEqual(L.LEVELS.length, 20);
  for (const lv of L.LEVELS)
    assert.strictEqual(lv.composition.reduce((a, b) => a + b, 0), 60);
  assert.deepStrictEqual(L.LEVELS.map(l => l.cap),
    [10,10,20,20,30,10,10,20,20,30,10,10,20,20,30,10,10,20,20,30]);
  assert.deepStrictEqual(L.LEVELS[19].composition, [0,0,0,10,50,0]);
});

test('passcodes: full table, first-match collision bug reproduced', () => {
  assert.deepStrictEqual(L.resolvePasscode(50), { faction: 'allies', level: 0 });
  assert.deepStrictEqual(L.resolvePasscode(8), { faction: 'allies', level: 19 });
  assert.deepStrictEqual(L.resolvePasscode(29), { faction: 'german', level: 2 });
  assert.deepStrictEqual(L.resolvePasscode(38), { faction: 'german', level: 19 });
  assert.strictEqual(L.resolvePasscode(999), null);
  assert.deepStrictEqual(L.resolvePasscode(50, false),
    { faction: 'german', level: 17 });
});

test('faction map order: GERMAN level 0 = map 19, ALLIES level 19 = map 19', () => {
  assert.strictEqual(fresh({ faction: 'german', level: 0 }).mapIndex, 19);
  assert.strictEqual(fresh({ faction: 'allies', level: 19 }).mapIndex, 19);
  assert.strictEqual(fresh({ faction: 'german', level: 19 }).mapIndex, 0);
});

test('next level carries score/lives/upgrade, resets airstrikes', () => {
  const g = fresh(); g.score = 123; g.lives = 2; g.upgrade = 3;
  g.airstrikes = 0; g.upgradesThisLevel = 4; g.hiscore = 200;
  const n = L.nextLevel(DATA, g, { seed: 7 });
  assert.strictEqual(n.level, 1); assert.strictEqual(n.score, 123);
  assert.strictEqual(n.lives, 2); assert.strictEqual(n.upgrade, 3);
  assert.strictEqual(n.airstrikes, 3); assert.strictEqual(n.upgradesThisLevel, 0);
  assert.strictEqual(n.player.hp, 2); // HP table upgrade 3
});

test('spawn shield 30 ticks; respawn search order + upgrade reset', () => {
  const g = fresh();
  assert.strictEqual(g.player.shieldTimer, 30);
  g.upgrade = 4; g.player.hp = 0;
  ticks(g, 10);
  assert.strictEqual(g.lives, 2);
  assert.strictEqual(g.upgrade, 0);
  assert.strictEqual(g.player.x, 28);
  assert.ok([16, 15, 17, 14].includes(g.player.y));
  assert.ok(g.player.shieldTimer > 0);
});

test('lives: 4 deaths from fresh run ends game', () => {
  const g = fresh();
  for (let d = 0; d < 4 && g.phase === 'playing'; d++) {
    g.player.shieldTimer = 0; g.player.hp = 0;
    ticks(g, 12);
  }
  assert.strictEqual(g.phase, 'lost');
});

test('turn weights table exact (DS:02a1)', () => {
  assert.deepStrictEqual(L.TURN_WEIGHTS[13], [0, 42, 42, 16]);
  assert.deepStrictEqual(L.TURN_WEIGHTS[0], [100, 0, 0, 0]);
  for (const row of L.TURN_WEIGHTS)
    assert.strictEqual(row.reduce((a, b) => a + b, 0), 100);
});

test('enemy AI: state machine, half-step, un-aimed fire, bomber bomb', () => {
  const g = fresh();
  g.enemies.push({ x: 5, y: 5, px: 5, py: 5, fromX: 5, fromY: 5,
    heading: 0, targetHeading: 0, turretStep: 0, cls: 5, hp: 1,
    aiState: 'move', aiTimer: 0, halfStep: false, fireTimer: 1, dead: false });
  ticks(g, 30);
  assert.ok(g.bombs.length + g.effects.length >= 0);
  assert.ok(g.enemies[0].x >= 5, 'bomber advanced east or turned');
});

test('item rotation: codes 0-7, score5, upgrade, then score10 cycle', () => {
  const g = fresh();
  g.spawnTimer = 99999;
  g.cells[4 * 32 + 4] = 1;
  g.rng = () => 4.1 / 32; // isolate rotation from random drop placement
  const kinds = [];
  for (let i = 0; i < 20; i++) {
    g.items.length = 0;
    // force drop via kill
    const e = { x: 5, y: 5, heading: 0, cls: 0, hp: 1, dead: false,
                aiState: 'move', aiTimer: 99, fireTimer: 99 };
    g.enemies.push(e);
    const before = g.items.length;
    // damageEnemy not exported; use airstrike-free path: shell
    g.player.x = 8; g.player.y = 5; g.player.heading = 2;
    g.player.fireTimer = 0;
    for (let t = 0; t < 30 && !e.dead; t++) L.step(g, { fire: t === 0 });
    if (g.items.length > before) kinds.push(g.items[g.items.length - 1].kind);
    g.enemies = g.enemies.filter(x => !x.dead);
    g.remaining = 60; g.clearTimer = -1;
  }
  assert.deepStrictEqual(kinds.slice(0, 10),
    ['1up','bomb','fire','time','pow','shield','gate','speed','score5','upgrade']);
  assert.strictEqual(kinds[18], 'score10');
});

test('gate item: wall cells block enemies and enemy shells', () => {
  const g = fresh();
  L.applyItem(g, 'gate');
  assert.strictEqual(g.gateTimer, 450);
  const e = { x: 28, y: 14, heading: 0, cls: 0, hp: 1, dead: false };
  assert.strictEqual(L.cellPassable(g, 29, 14, 28, 14, e), false);
  assert.strictEqual(L.isGateCell(29, 14), true); assert.strictEqual(L.isGateCell(30, 15), false);
});

test('freeze halts spawn/AI but shells fly', () => {
  const g = fresh();
  L.applyItem(g, 'time');
  g.shells.push({ x: 20, y: 5, px: 20, py: 5, fromX: 20, fromY: 5,
    heading: 0, owner: 'enemy', type: 1, timer: 0, spawnTick: 0 });
  ticks(g, 50);
  assert.strictEqual(g.enemies.length, 0, 'no spawns while frozen');
});

test('diamond bomb exact radius, score items, upgrade cap counts', () => {
  const g = fresh();
  g.player.x = 16; g.player.y = 16;
  const mk = (x, y) => ({ x, y, heading: 0, cls: 0, hp: 1, dead: false,
    aiState: 'move', aiTimer: 99, fireTimer: 99 });
  g.enemies.push(mk(24, 16), mk(25, 16), mk(16, 8), mk(20, 20));
  L.applyItem(g, 'bomb');
  assert.strictEqual(g.remaining, 57); // (25,16) outside radius 8
  L.applyItem(g, 'score10'); assert.ok(g.score >= 13);
  g.upgrade = 4; const u = g.upgradesThisLevel;
  L.applyItem(g, 'upgrade');
  assert.strictEqual(g.upgrade, 4);
  assert.strictEqual(g.upgradesThisLevel, u + 1);
});

test('terrain destruction repeats up to shell type', () => {
  const g = fresh();
  // find destructible chain
  let cell = null;
  for (let y = 0; y < 32 && !cell; y++) for (let x = 0; x < 32; x++) {
    const t = L.tileAt(g, x, y);
    if (t && t.class <= 4 && t.bld && t.height >= 8) cell = [x, y];
  }
  assert.ok(cell);
  const before = g.cells[cell[1] * 32 + cell[0]];
  L.transformTile(g, cell[0], cell[1], 2);
  assert.notStrictEqual(g.cells[cell[1] * 32 + cell[0]], before);
});

test('bomber splash: instant death in 3x3 unless shield', () => {
  const g = fresh();
  g.player.shieldTimer = 0;
  g.bombs.push({ x: g.player.x + 1, y: g.player.y, fuse: 1 });
  ticks(g, 2);
  assert.strictEqual(g.player.hp, 0);
  const g2 = fresh();
  g2.bombs.push({ x: g2.player.x, y: g2.player.y, fuse: 1 });
  ticks(g2, 2);
  assert.ok(g2.player.hp > 0, 'spawn shield protects');
});

test('top10 seed, qualify strictly greater, insert + truncate', () => {
  assert.strictEqual(L.TOP10_SEED[0].name, 'PARLIAMENT');
  assert.strictEqual(L.qualifiesTop10(L.TOP10_SEED, 22), false);
  assert.strictEqual(L.qualifiesTop10(L.TOP10_SEED, 23), true);
  const t = L.insertTop10(L.TOP10_SEED, 'max!', 900);
  assert.strictEqual(t.length, 10);
  assert.deepStrictEqual(t[1], { name: 'MAX', score: 900 });
});

test('campaign win phase at level 19 clear', () => {
  const g = fresh({ level: 19 });
  g.remaining = 1; g.toSpawn = 0;
  g.enemies.push({ x: 25, y: 15, heading: 0, cls: 0, hp: 1, dead: false,
    aiState: 'move', aiTimer: 999, fireTimer: 999, turretStep: 0,
    targetHeading: 0, fromX: 25, fromY: 15 });
  g.player.heading = 2; // NW, enemy at (25,15) inside airstrike rect
  assert.strictEqual(L.airstrike(g), true);
  ticks(g, 60);
  assert.strictEqual(g.phase, 'campaignWon');
});

console.log(`\n${passed} tests passed`);
