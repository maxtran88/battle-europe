'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const L = require('../js/logic.js');
global.window = {};
require('../assets/data.js');
const DATA = window.BE_DATA;
const labels = { '1up': 'Extra life', bomb: 'Diamond bomb', fire: 'Airstrike +1',
  time: 'Freeze', pow: 'Power', shield: 'Shield', gate: 'HQ gate',
  speed: 'Speed', score5: 'Score +5', score10: 'Score +10', upgrade: 'Upgrade' };
let passed = 0, failed = 0;
function test(name, run) {
  try { run(); passed++; console.log('ok -', name); }
  catch (e) { failed++; console.error('FAIL -', name, '\n', e.stack); }
}
function prepare(g) {
  g.cells.fill(1); // level-0 plain sand
  g.spawnTimer = 99999;
  Object.assign(g.player, { x: 16, y: 16, px: 16, py: 16, fromX: 16, fromY: 16,
    heading: 3, moveHeading: 3, shieldTimer: 0 });
  return g;
}
const fresh = () => prepare(L.createGame(DATA, { seed: 1993 }));
const item = (g, kind, x = g.player.x, y = g.player.y) =>
  g.items.push({ kind, x, y, t: g.cfg.itemLifetimeTicks });
const enemy = (x, y, hp = 1) => ({ x, y, heading: 0, cls: 0, hp,
  aiState: 'move', aiTimer: 999, fireTimer: 999 });
const ticks = (g, n) => { for (let i = 0; i < n; i++) L.step(g); };
function boot() {
  const handlers = {}, texts = [], draws = [];
  let now = 0;
  const ctx = new Proxy({ fillText: s => texts.push(s), drawImage: im => draws.push(im.src),
    measureText: () => ({ width: 10 }), createLinearGradient: () => ({ addColorStop() {} }) },
    { get: (t, k) => k in t ? t[k] : () => {} });
  const sandbox = { console, performance: { now: () => now }, URLSearchParams, Math, JSON,
    location: { search: '' }, localStorage: { getItem: () => null, setItem() {} },
    document: { getElementById: () => ({ getContext: () => ctx, style: {}, addEventListener() {} }) },
    Image: class { set src(v) { this.url = v; this.complete = true; this.onload?.(); }
      get src() { return this.url; } },
    requestAnimationFrame() {}, addEventListener: (k, f) => (handlers[k] ||= []).push(f) };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  for (const file of ['assets/data.js', 'js/input.js', 'js/logic.js', 'js/debuglog.js', 'js/audio.js', 'js/neon.js', 'js/main.js'])
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), sandbox);
  vm.runInContext('startGame()', sandbox);
  const g = prepare(sandbox.BE_FLOW.game);
  return { g, logic: sandbox.BE_LOGIC, texts, draws,
    events: () => vm.runInContext('playEvents(game.events)', sandbox),
    render: () => { texts.length = 0; draws.length = 0; vm.runInContext('drawGame(game.tick)', sandbox); },
    elapse: ms => { now += ms; } };
}

for (const [kind, label] of Object.entries(labels)) {
  test(`${kind}: pickup changes state once and gives visible feedback`, () => {
    const b = boot(), g = b.g, p = g.player;
    if (kind === 'bomb') g.enemies.push(enemy(17, 16), enemy(25, 16));
    item(g, kind);
    b.render();
    assert.ok(b.draws.includes('assets/' + DATA.manifest.items[kind].file), 'reward is drawn before pickup');
    b.logic.step(g);
    assert.ok(!g.items.some(i => i.kind === kind && i.x === p.x && i.y === p.y));
    assert.equal(g.events.filter(e => e.kind === 'item' && e.item === kind).length, 1);
    if (kind === '1up') assert.equal(g.lives, 4);
    if (kind === 'fire') assert.equal(g.airstrikes, 4);
    if (kind === 'time') assert.equal(g.freezeTimer, 450);
    if (kind === 'pow') assert.equal(g.powerTimer, 450);
    if (kind === 'shield') assert.equal(p.shieldTimer, 450);
    if (kind === 'gate') { assert.equal(g.gateTimer, 450); assert.equal(p.shieldTimer, 0); }
    if (kind === 'speed') assert.equal(p.speedTimer, 450);
    if (kind === 'score5' || kind === 'score10') {
      assert.equal(g.score, kind === 'score5' ? 5 : 10); assert.equal(g.hiscore, g.score);
    }
    if (kind === 'upgrade') { assert.equal(g.upgrade, 1); assert.equal(g.upgradesThisLevel, 1); }
    if (kind === 'bomb') {
      assert.equal(g.remaining, 59); assert.equal(g.enemies.length, 1);
      assert.equal(g.score, 1); assert.ok(g.effects.some(e => e.kind === 'explosion'));
    }
    b.events(); b.render();
    assert.ok(b.texts.includes('Picked up: ' + label), 'pickup must be visible even without an immediate gameplay target');
    const hud = b.texts.join(' | ');
    if (kind === '1up') assert.ok(hud.includes('LIVES 4'));
    if (kind === 'fire') assert.ok(hud.includes('AIR 4'));
    if (kind === 'upgrade') assert.ok(hud.includes('LEVEL 1/4'));
    if (kind === 'time') assert.ok(hud.includes('FREEZE 50s'));
    if (kind === 'pow') assert.ok(hud.includes('POWER 50s'));
    if (kind === 'shield') assert.ok(hud.includes('SHIELD 50s'));
    if (kind === 'gate') assert.ok(hud.includes('GATE 50s'));
    if (kind === 'speed') assert.ok(hud.includes('SPEED 50s'));
    b.logic.step(g);
    assert.ok(!g.events.some(e => e.kind === 'item'), 'no duplicate pickup next tick');
    b.elapse(2100); b.render();
    assert.ok(!b.texts.some(t => t.startsWith('Picked up:')), 'pickup notice expires');
  });
}

test('pickup waits for arrival; cancelling a reservation cannot consume the reward', () => {
  const g = fresh(), p = g.player;
  item(g, 'fire', 16, 15);
  L.step(g, { heading: 3, move: true });
  assert.equal(g.airstrikes, 3, 'reserved cell is not yet reached on screen');
  assert.equal(g.items.length, 1);
  L.facePlayer(g, 2, g.tick + 0.125);
  ticks(g, 2);
  assert.equal(g.airstrikes, 3, 'cancelled entry keeps item');
  L.step(g, { heading: 3, move: true });
  ticks(g, 4);
  assert.equal(g.airstrikes, 4, 'arrival collects once');
});

test('continuous movement collects on arrival before reserving the next cell', () => {
  const g = fresh(); item(g, 'speed', 16, 15);
  for (let i = 0; i < 5; i++) L.step(g, { heading: 3, move: true });
  assert.equal(g.player.speedTimer, 450);
  assert.equal(g.player.moveDurTicks, 2, 'new speed applies to the next step');
});

test('speed halves travel duration and expiry restores normal cadence', () => {
  for (const speed of [true, false]) {
    const g = fresh(); item(g, 'speed'); L.step(g);
    if (!speed) g.player.speedTimer = 1;
    L.step(g, { heading: 3, move: true });
    assert.equal(g.player.moveDurTicks, speed ? 2 : 4);
  }
});

test('targetless diamond bomb still confirms pickup; dead players cannot collect', () => {
  const b = boot(); item(b.g, 'bomb'); b.logic.step(b.g); b.events(); b.render();
  assert.ok(b.texts.includes('Picked up: Diamond bomb'));
  assert.equal(b.g.remaining, 60);
  b.g.player.hp = 0; item(b.g, '1up'); b.logic.step(b.g);
  assert.equal(b.g.lives, 3); assert.equal(b.g.items.length, 1);
});

for (const [kind, target, field] of [['time', 'game', 'freezeTimer'], ['pow', 'game', 'powerTimer'],
  ['gate', 'game', 'gateTimer'], ['shield', 'player', 'shieldTimer'], ['speed', 'player', 'speedTimer']]) {
  test(`${kind}: refresh, independent timers, expiry and HUD countdown`, () => {
    const b = boot(), g = b.g;
    for (const k of ['time', 'pow', 'gate', 'shield', 'speed']) item(g, k);
    b.logic.step(g); b.events();
    const obj = target === 'game' ? g : g.player;
    for (let i = 0; i < 449; i++) b.logic.step(g);
    assert.equal(obj[field], 1);
    b.render();
    const status = { time: 'FREEZE', pow: 'POWER', gate: 'GATE', shield: 'SHIELD', speed: 'SPEED' }[kind];
    assert.ok(b.texts.join('|').includes(status + ' 1s'));
    item(g, kind); b.logic.step(g);
    assert.equal(obj[field], 450, 'same reward refreshes duration');
    b.render(); assert.ok(b.texts.join('|').includes(status + ' 50s'));
    for (let i = 0; i < 450; i++) b.logic.step(g);
    assert.equal(obj[field], 0);
    b.render(); assert.ok(!b.texts.join('|').includes(status + ' '), 'expired status removed');
  });
}

test('freeze stops AI/spawning/fire timers, but not shells or bomb fuses', () => {
  const g = fresh(), e = enemy(4, 4); g.enemies.push(e);
  item(g, 'time'); L.step(g);
  const before = [e.x, e.y, e.aiTimer, e.fireTimer, g.spawnTimer];
  g.shells.push({ x: 5, y: 5, owner: 'enemy', heading: 0, type: 1, timer: 1 });
  g.bombs.push({ x: 1, y: 1, fuse: 3 });
  L.step(g);
  assert.deepEqual([e.x, e.y, e.aiTimer, e.fireTimer, g.spawnTimer], before);
  assert.equal(g.shells[0].x, 6); assert.equal(g.bombs[0].fuse, 2);
  g.freezeTimer = 1; L.step(g); assert.ok(g.spawnTimer < before[4]);
});

test('power increases shell type and damage, restores normal damage at expiry', () => {
  for (const powered of [false, true]) {
    const g = fresh(), e = enemy(17, 16, 5); g.enemies.push(e);
    if (powered) { item(g, 'pow'); L.step(g); }
    const shot = L.firePlayer(g); assert.equal(shot.type, powered ? 2 : 1);
    g.shells = [{ x: 16, y: 16, owner: 'player', heading: 0, type: shot.type, timer: 1 }];
    L.step(g); assert.equal(e.hp, powered ? 1 : 4);
    g.powerTimer = 1; L.step(g); g.player.fireTimer = 0;
    assert.equal(L.firePlayer(g).type, 1);
  }
});

test('shield prevents shell and bomb damage, expires back to vulnerable', () => {
  const g = fresh(); item(g, 'shield'); L.step(g);
  const hit = () => {
    g.shells.push({ x: 15, y: 16, owner: 'enemy', heading: 0, type: 1, timer: 1 });
    g.bombs.push({ x: 16, y: 16, fuse: 1 });
    L.step(g);
  };
  hit(); assert.equal(g.player.hp, 1);
  g.player.shieldTimer = 1; hit(); assert.equal(g.player.hp, 0);
});

test('gate blocks enemies and enemy shells, passes player; expiry opens it', () => {
  const g = fresh(), e = enemy(28, 14); item(g, 'gate'); L.step(g);
  assert.equal(L.cellPassable(g, 29, 14, 28, 14, e), false);
  assert.equal(L.cellPassable(g, 29, 14, 28, 14, g.player), true);
  g.shells.push({ x: 28, y: 14, owner: 'enemy', heading: 0, type: 1, timer: 1 });
  L.step(g); assert.equal(g.shells.length, 0);
  g.gateTimer = 1; L.step(g);
  assert.equal(L.cellPassable(g, 29, 14, 28, 14, e), true);
});

test('airstrike reward is spendable and kills enemies ahead', () => {
  const g = fresh(); g.airstrikes = 0; item(g, 'fire'); L.step(g);
  const e = enemy(16, 14); g.enemies.push(e);
  assert.equal(L.airstrike(g), true); assert.equal(g.airstrikes, 0); assert.equal(e.dead, true);
});

test('original upgrade fully heals only when tier increases; capped pickups retain bonus', () => {
  const b = boot(), g = b.g;
  for (let n = 1; n <= 6; n++) {
    item(g, 'upgrade'); b.logic.step(g); b.events(); b.render();
    assert.equal(g.upgrade, Math.min(n, 4)); assert.equal(g.upgradesThisLevel, n);
    assert.equal(g.player.maxHp, [1, 1, 2, 2, 3][Math.min(n, 4)]);
    assert.equal(g.player.hp, g.player.maxHp, 'added armor must grant usable HP');
    assert.ok(b.texts.join('|').includes('HP ' + g.player.hp + '/' + g.player.maxHp));
    assert.ok(b.texts.join('|').includes('LEVEL ' + g.upgrade + '/4'));
    assert.ok(b.texts.includes('UP ' + n));
    assert.ok(b.texts.includes('Picked up: Upgrade'));
  }
  assert.equal(L.firePlayer(g).type, 2);
  const damaged = fresh();
  damaged.upgrade = 3; damaged.player.maxHp = 2; damaged.player.hp = 1;
  item(damaged, 'upgrade'); L.step(damaged);
  assert.equal(damaged.player.hp, 3, 'original upgrade restores full current HP');
  damaged.player.hp = 1;
  item(damaged, 'upgrade'); L.step(damaged);
  assert.equal(damaged.player.hp, 1, 'original capped pickup does not heal');
});

test('drop rotation, rejected cells, lifetime and all variant codes', () => {
  const g = fresh(); let coord = 0;
  g.rng = () => (coord++ % 2 ? 10.1 : 11.1) / 32;
  const kinds = [];
  for (let n = 0; n < 20; n++) {
    g.items = []; g.enemies = [enemy(16, 17)];
    g.shells = [{ x: 16, y: 16, owner: 'player', heading: 1, type: 1, timer: 1 }];
    L.step(g);
    assert.equal(g.items.length, 1); const it = g.items[0];
    kinds.push(it.kind); assert.deepEqual([it.x, it.y], [11, 10]);
    assert.equal(it.t, 299); assert.ok(DATA.manifest.items[it.kind]);
  }
  assert.deepEqual(kinds.slice(0, 10), ['1up','bomb','fire','time','pow','shield','gate','speed','score5','upgrade']);
  assert.equal(kinds[18], 'score10');
  const it = g.items[0]; ticks(g, 298); assert.equal(it.t, 1); L.step(g); assert.equal(g.items.length, 0);
  // Drop failure after four rejected locations is the existing original-data policy.
  const rejected = fresh();
  const wall = Object.keys(rejected.tiles).find(id => {
    const s = rejected.tiles[id].sprite; return s >= 0xdb && s <= 0x139;
  });
  rejected.cells.fill(Number(wall)); rejected.rng = () => 0.25;
  rejected.enemies = [enemy(16, 17)];
  rejected.shells = [{ x: 16, y: 16, owner: 'player', heading: 1, type: 1, timer: 1 }];
  // Clear the shell target so the kill itself succeeds.
  rejected.cells[17 * 32 + 16] = 1;
  L.step(rejected); assert.equal(rejected.remaining, 59); assert.equal(rejected.items.length, 0);
  for (const faction of ['allies', 'german']) for (const parity of [0, 1]) {
    const variant = prepare(L.createGame(DATA, { faction }));
    // Use the level-0 terrain metadata to keep both faction fixtures on sand.
    variant.tiles = DATA.levels[0].tiles;
    variant.itemCycle = 9; variant.tick = parity;
    variant.rng = () => 0.25;
    variant.enemies = [enemy(16, 17)];
    variant.shells = [{ x: 16, y: 16, owner: 'player', heading: 1, type: 1, timer: 1 }];
    L.step(variant);
    assert.equal(variant.items[0].kind, 'upgrade');
    assert.equal(variant.items[0].code, (faction === 'allies' ? 14 : 12) + (variant.tick % 2));
  }
});

test('drop retries impassable and HQ cells outside legacy sprite rejection ranges', () => {
  for (const [x, y, tile] of [[8, 8, 26], [30, 15, 1]]) {
    const g = fresh();
    g.cells[y * 32 + x] = tile;
    const samples = [x + 0.1, y + 0.1, 11.1, 10.1];
    let i = 0; g.rng = () => samples[i++] / 32;
    g.enemies = [enemy(16, 17)];
    g.shells = [{ x: 16, y: 16, owner: 'player', heading: 1, type: 1, timer: 1 }];
    L.step(g);
    assert.equal(g.items.length, 1);
    assert.deepEqual([g.items[0].x, g.items[0].y], [11, 10], 'reward must be on enterable terrain');
  }
});

console.log(`\n${passed} item tests passed, ${failed} failed`);
process.exitCode = failed ? 1 : 0;
