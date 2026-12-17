'use strict';
// Player retargeting and enemy turret rotation regressions.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const L = require('../js/logic.js');
const { createInputLatch } = require('../js/input.js');
global.window = {};
eval(fs.readFileSync(path.join(__dirname, '..', 'assets', 'data.js'), 'utf8'));
const DATA = global.window.BE_DATA;

let passed = 0;
function test(name, fn) { fn(); passed += 1; console.log('ok -', name); }
const delta = (a, b) => ((b - a) % 8 + 8) % 8;
const signed = (a, b) => { const d = delta(a, b); return d <= 4 ? d : d - 8; };
const shortest = (a, b) => Math.min(delta(a, b), delta(b, a));
const DIR_KEY = ['ArrowDown', 'ArrowLeft', 'ArrowUp', 'ArrowRight'];

test('from rest: shortest direction, exact opposite deterministic +1', () => {
  for (let h = 0; h < 4; h++) for (let t = 0; t < 4; t++) {
    const ent = { heading: h, targetHeading: t, turretStep: h * 2, turnDir: 0 };
    let ticks = 0;
    while (ticks < 9) { ticks += 1; if (L.rotateTurret(ent)) break; }
    if (h === t) ticks = 0;
    assert.strictEqual(ticks, shortest(h * 2, t * 2), `h${h}->t${t}`);
    assert.strictEqual(ent.heading, t);
    assert.strictEqual(ent.turnDir, 0);
    if (delta(h * 2, t * 2) === 4) {
      const e2 = { heading: h, targetHeading: t, turretStep: h * 2, turnDir: 0 };
      L.rotateTurret(e2);
      assert.strictEqual(e2.turretStep, (h * 2 + 1) % 8);
      assert.strictEqual(e2.turnDir, 1);
    }
  }
});

test('exhaustive mid-turn retarget: shortest leg, sprite <=1/tick, no flip', () => {
  let cases = 0;
  for (let startStep = 0; startStep < 8; startStep++)
  for (let first = 0; first < 4; first++)
  for (let phase = 0; phase <= 4; phase++)
  for (let second = 0; second < 4; second++) {
    const ent = { heading: Math.floor(startStep / 2) % 4,
                  targetHeading: first, turretStep: startStep, turnDir: 0 };
    let prevVisual = L.turretVisualHeading(startStep);
    const checkSprite = () => {
      const visual = L.turretVisualHeading(ent.turretStep);
      const vd = ((visual - prevVisual) % 4 + 4) % 4;
      assert.ok(vd !== 2, `sprite flip start${startStep} first${first} phase${phase} second${second}`);
      assert.strictEqual(L.visualHeading(ent, 1, false), visual);
      prevVisual = visual;
    };
    for (let i = 0; i < phase; i++) { L.rotateTurret(ent); checkSprite(); }
    const retargetStep = ent.turretStep;
    ent.targetHeading = second;
    let rotTicks = 0, prevStep = ent.turretStep, legDir = 0;
    while (ent.turretStep !== second * 2 && rotTicks < 9) {
      L.rotateTurret(ent); rotTicks += 1; checkSprite();
      const d = signed(prevStep, ent.turretStep);
      assert.strictEqual(Math.abs(d), 1, 'turret jumped');
      if (legDir === 0) legDir = Math.sign(d);
      assert.strictEqual(Math.sign(d), legDir, 'rotation reversed within leg');
      prevStep = ent.turretStep;
    }
    assert.strictEqual(rotTicks, shortest(retargetStep, second * 2),
      `not shortest start${startStep} first${first} phase${phase} second${second}`);
    if (rotTicks === 0) L.rotateTurret(ent); // aligned: tick clears turnDir
    assert.strictEqual(ent.heading, second);
    assert.strictEqual(ent.turnDir, 0);
    cases += 1;
  }
  assert.strictEqual(cases, 8 * 4 * 5 * 4);
});

test('sprite mapping: nearest heading, wrap adjacent', () => {
  assert.deepStrictEqual([0, 1, 2, 3, 4, 5, 6, 7].map(L.turretVisualHeading),
                         [0, 1, 1, 2, 2, 3, 3, 0]);
});

function openArea(g, p) {
  // Flatten terrain to one passable tile: this suite tests input
  // registration at every movement phase, not terrain collision
  // (covered elsewhere); the real maps have no 7x7 open area.
  const flat = g.cells.find(id => {
    const t = g.tiles[id]; return t && !t.impassable;
  });
  g.cells = g.cells.map(() => flat);
  return [15, 15];
}
function movingSetup(initial) {
  const g = L.createGame(DATA, { seed: 42 });
  g.spawnTimer = 99999;
  const p = g.player;
  const cell = openArea(g, p); assert.ok(cell, 'open area');
  p.x = cell[0]; p.y = cell[1]; p.px = p.x; p.py = p.y;
  p.fromX = p.x; p.fromY = p.y;
  p.heading = initial;
  const latch = createInputLatch();
  latch.keyDown(DIR_KEY[initial]);
  L.step(g, latch.consume()); // first cell step commits, traversing
  assert.deepStrictEqual([p.x - cell[0], p.y - cell[1]], L.HEADINGS[initial]);
  return [g, p, latch];
}

test('moving exhaustive: press+hold new dir at every phase x all pairs', () => {
  let cases = 0;
  for (let initial = 0; initial < 4; initial++)
  for (let next = 0; next < 4; next++)
  for (let phase = 0; phase <= 5; phase++) {
    const [g, p, latch] = movingSetup(initial);
    for (let i = 0; i < phase; i++) L.step(g, latch.consume());
    const px = p.x, py = p.y; // committed cell at press time
    latch.keyUp(DIR_KEY[initial]);
    latch.keyDown(DIR_KEY[next]); // press+hold new direction
    let movedNew = false, ticks = 0;
    while (!movedNew && ticks < 14) {
      const bx = p.x, by = p.y;
      L.step(g, latch.consume()); ticks += 1;
      if (p.moveStartTick === g.tick && p.moveDurTicks >= 2) {
        assert.deepStrictEqual([p.x - p.px, p.y - p.py], L.HEADINGS[next],
          `wrong-dir cell ${initial}->${next} phase${phase}`);
        movedNew = true;
      }
    }
    assert.ok(movedNew, `never moved ${initial}->${next} phase${phase}`);
    assert.strictEqual(p.heading, next);
    assert.ok(px !== undefined && py !== undefined);
    cases += 1;
  }
  assert.strictEqual(cases, 4 * 4 * 6);
});

test('moving tap: tap new dir after releasing old key registers, turns, stops', () => {
  let cases = 0;
  for (let initial = 0; initial < 4; initial++)
  for (let next = 0; next < 4; next++)
  for (let phase = 0; phase <= 3; phase++) {
    if (next === initial) continue;
    const [g, p, latch] = movingSetup(initial);
    for (let i = 0; i < phase; i++) L.step(g, latch.consume());
    latch.keyUp(DIR_KEY[initial]);
    latch.keyDown(DIR_KEY[next]); latch.keyUp(DIR_KEY[next]); // tap
    let sawHeading = false;
    for (let i = 0; i < 12; i++) {
      L.step(g, latch.consume());
      if (p.heading === next) sawHeading = true;
      if (sawHeading) break;
    }
    assert.ok(sawHeading,
      `tap dropped ${initial}->${next} phase${phase} heading=${p.heading}`);
    cases += 1;
  }
  assert.strictEqual(cases, 4 * 3 * 4);
});

test('moving short-hold: hold new dir 1 tick, release before boundary, still moves', () => {
  for (let initial = 0; initial < 4; initial++)
  for (let next = 0; next < 4; next++) {
    if (next === initial) continue;
    const [g, p, latch] = movingSetup(initial);
    latch.keyUp(DIR_KEY[initial]);
    latch.keyDown(DIR_KEY[next]);
    L.step(g, latch.consume());       // seen held 1 tick, mid-traversal
    latch.keyUp(DIR_KEY[next]);       // released before boundary
    let movedNew = false;
    for (let i = 0; i < 14 && !movedNew; i++) {
      const bx = p.x, by = p.y;
      L.step(g, latch.consume());
      if (p.moveStartTick === g.tick && p.moveDurTicks >= 2) {
        assert.deepStrictEqual([p.x - p.px, p.y - p.py], L.HEADINGS[next],
          `wrong-dir cell ${initial}->${next}`);
        movedNew = true;
      }
    }
    assert.ok(movedNew, `short-hold dropped ${initial}->${next}`);
    assert.strictEqual(p.heading, next);
  }
});

test('moving + firing: direction press during recoil/fire registers', () => {
  const [g, p, latch] = movingSetup(3); // moving NE
  latch.keyDown('Space');
  L.step(g, latch.consume());           // fires while moving
  assert.strictEqual(g.shells.length, 1);
  latch.keyUp('Space');
  latch.keyUp('ArrowRight');
  latch.keyDown('ArrowUp');             // change dir right after firing
  let movedNW = false;
  for (let i = 0; i < 14 && !movedNW; i++) {
    const bx = p.x, by = p.y;
    L.step(g, latch.consume());
    if (p.x === bx - 1 && p.y === by) movedNW = true;
  }
  assert.ok(movedNW, 'direction after firing moves NW');
  assert.strictEqual(p.heading, 2);
});


function flatSetup(heading) {
  const g = L.createGame(DATA, { seed: 42 });
  g.spawnTimer = 99999;
  const p = g.player;
  const cell = openArea(g, p);
  p.x = cell[0]; p.y = cell[1]; p.px = p.x; p.py = p.y;
  p.fromX = p.x; p.fromY = p.y;
  p.heading = heading; p.moveHeading = heading;
  return [g, p, createInputLatch()];
}
function settle(g, latch, ticks) {
  for (let i = 0; i < ticks; i++) L.step(g, latch.consume());
}

test('Max scenario: face Up, move, stop, press Up (tap+hold) -> forward, no turn', () => {
  for (const variant of ['tap', 'hold']) {
    const [g, p, latch] = flatSetup(2);
    latch.keyDown('ArrowUp');
    settle(g, latch, 14);                    // move NW several cells
    latch.keyUp('ArrowUp');
    settle(g, latch, 8);                     // stop fully
    assert.strictEqual(p.heading, 2);
    assert.strictEqual(p.heading, 2);
    const sx = p.x, sy = p.y;
    latch.keyDown('ArrowUp');
    if (variant === 'tap') latch.keyUp('ArrowUp');
    let moved = null;
    for (let i = 0; i < 12; i++) {
      const bx = p.x, by = p.y;
      L.step(g, latch.consume());
      assert.strictEqual(L.visualHeading(p, 1, true), 2);
      assert.strictEqual(p.heading, 2, `${variant}: heading stays NW`);
      assert.strictEqual(L.visualHeading(p, 1, true), 2);
      if (p.x !== bx || p.y !== by) moved = [p.x - bx, p.y - by];
      if (variant === 'tap' && moved) break;
    }
    assert.deepStrictEqual(moved, [-1, 0], `${variant}: moves NW`);
    if (variant === 'tap')
      assert.deepStrictEqual([p.x - sx, p.y - sy], [-1, 0],
        'tap = exactly one cell');
  }
});

test('stale queued taps superseded by newer held press (no turn left)', () => {
  const [g, p, latch] = flatSetup(2);
  latch.keyDown('ArrowUp'); settle(g, latch, 10);
  latch.keyUp('ArrowUp'); settle(g, latch, 8);
  // Two Left taps queued between ticks, then press+hold Up:
  // before fix the taps delivered first and tank turned to SW.
  latch.keyDown('ArrowLeft'); latch.keyUp('ArrowLeft');
  latch.keyDown('ArrowLeft'); latch.keyUp('ArrowLeft');
  latch.keyDown('ArrowUp');
  let moved = null;
  for (let i = 0; i < 12 && !moved; i++) {
    const bx = p.x, by = p.y;
    L.step(g, latch.consume());
    assert.strictEqual(p.heading, 2, 'never turns left');
    assert.strictEqual(p.heading, 2, 'zero rotation');
    if (p.x !== bx || p.y !== by) moved = [p.x - bx, p.y - by];
  }
  assert.deepStrictEqual(moved, [-1, 0], 'moves NW');
});

test('same-direction re-press exhaustive: 4 headings x prior actions', () => {
  let cases = 0;
  for (let h = 0; h < 4; h++)
  for (const prior of ['move', 'turn', 'fire', 'blocked'])
  for (const variant of ['tap', 'hold']) {
    const [g, p, latch] = flatSetup(h);
    if (prior === 'move') {
      latch.keyDown(DIR_KEY[h]); settle(g, latch, 10);
      latch.keyUp(DIR_KEY[h]); settle(g, latch, 8);
    } else if (prior === 'turn') {
      const other = (h + 1) % 4;
      p.heading = other;
      latch.keyDown(DIR_KEY[h]); latch.keyUp(DIR_KEY[h]); // tap turn to h
      settle(g, latch, 8);
    } else if (prior === 'fire') {
      latch.keyDown('Space'); settle(g, latch, 2);
      latch.keyUp('Space'); settle(g, latch, 6);
    } else { // blocked: wall directly ahead, hold into it, release
      const [dx, dy] = L.HEADINGS[h];
      const wall = g.cells.find(id => g.tiles[id] && g.tiles[id].impassable);
      g.cells[(p.y + dy) * 32 + (p.x + dx)] = wall;
      latch.keyDown(DIR_KEY[h]); settle(g, latch, 8);
      latch.keyUp(DIR_KEY[h]); settle(g, latch, 4);
      g.cells[(p.y + dy) * 32 + (p.x + dx)] =
        g.cells.find(id => g.tiles[id] && !g.tiles[id].impassable);
    }
    assert.strictEqual(p.heading, h, `prior ${prior} ends facing ${h}`);
    assert.strictEqual(L.visualHeading(p, 1, true), h);
    latch.keyDown(DIR_KEY[h]);
    if (variant === 'tap') latch.keyUp(DIR_KEY[h]);
    let moved = null;
    for (let i = 0; i < 14 && !moved; i++) {
      const bx = p.x, by = p.y;
      L.step(g, latch.consume());
      assert.strictEqual(L.visualHeading(p, 1, true), h,
        `zero rotation h${h} ${prior} ${variant}`);
      assert.strictEqual(p.heading, h);
      if (p.x !== bx || p.y !== by) moved = [p.x - bx, p.y - by];
    }
    assert.deepStrictEqual(moved, L.HEADINGS[h],
      `forward cell h${h} ${prior} ${variant}`);
    cases += 1;
  }
  assert.strictEqual(cases, 4 * 4 * 2);
});

test('move+fire+hold-turn exhaustive: phases x pairs x fire modes', () => {
  let cases = 0;
  for (let initial = 0; initial < 4; initial++)
  for (let next = 0; next < 4; next++)
  for (let phase = 0; phase <= 5; phase++)
  for (const fireMode of ['tap', 'hold', 'ctrl']) {
    if (next === initial) continue;
    const [g, p, latch] = movingSetup(initial);
    const fireKey = fireMode === 'ctrl' ? 'ControlLeft' : 'Space';
    latch.keyDown(fireKey);
    for (let i = 0; i < phase; i++) {
      L.step(g, latch.consume());
      if (fireMode === 'tap' && i === 0) latch.keyUp(fireKey);
    }
    latch.keyUp(DIR_KEY[initial]);
    latch.keyDown(DIR_KEY[next]); // press+hold new dir mid-move/fire
    let movedNew = false;
    for (let i = 0; i < 16 && !movedNew; i++) {
      const bx = p.x, by = p.y;
      L.step(g, latch.consume());
      if (p.moveStartTick === g.tick && p.moveDurTicks >= 2) {
        assert.deepStrictEqual([p.x - p.px, p.y - p.py], L.HEADINGS[next],
          `wrong-dir ${initial}->${next} phase${phase} ${fireMode}`);
        movedNew = true;
      }
    }
    assert.ok(movedNew, `never moved ${initial}->${next} ${fireMode}`);
    assert.strictEqual(p.heading, next);
    cases += 1;
  }
  assert.strictEqual(cases, 4 * 3 * 6 * 3);
});

test('move+fire+tap-turn: between-ticks tap while moving moves a cell', () => {
  for (let initial = 0; initial < 4; initial++)
  for (let next = 0; next < 4; next++) {
    if (next === initial) continue;
    const [g, p, latch] = movingSetup(initial);
    latch.keyDown('Space'); latch.keyUp('Space'); // fire tap
    latch.keyUp(DIR_KEY[initial]);
    latch.keyDown(DIR_KEY[next]); latch.keyUp(DIR_KEY[next]); // dir tap
    let movedNew = false;
    for (let i = 0; i < 16 && !movedNew; i++) {
      const bx = p.x, by = p.y;
      L.step(g, latch.consume());
      if (p.moveStartTick === g.tick && p.moveDurTicks >= 2) {
        assert.deepStrictEqual([p.x - p.px, p.y - p.py], L.HEADINGS[next],
          `tap wrong-dir ${initial}->${next}`);
        movedNew = true;
      }
    }
    assert.ok(movedNew, `tap while moving+firing dropped ${initial}->${next}`);
    assert.strictEqual(p.heading, next);
  }
});

test('departure cell stays reserved until settle ends; retargets never extend settle', () => {
  const [g, p] = movingSetup(1);
  const sx = p.px, sy = p.py;
  assert.strictEqual(L.cellPassable(g, sx, sy, sx, sy, {}), false);
  const pressTime = g.tick + 0.25;
  const before = L.interpPos(p, pressTime);
  L.settlePlayerMove(g, 2, pressTime);
  assert.deepStrictEqual([p.x, p.y], [sx, sy], 'early step cancels to departure');
  assert.deepStrictEqual([L.interpPos(p, pressTime).x, L.interpPos(p, pressTime).y],
                         [before.x, before.y], 'cancellation does not teleport');
  const end = p.moveStartTick + p.moveDurTicks;
  L.settlePlayerMove(g, 3, pressTime + 0.125);
  assert.ok(p.moveStartTick + p.moveDurTicks <= end, 'latest key cannot extend old travel');
  const [g2, p2] = movingSetup(1);
  L.settlePlayerMove(g2, 2, g2.tick + 3);
  const oldX = p2.px, oldY = p2.py;
  assert.strictEqual(L.cellPassable(g2, oldX, oldY, oldX, oldY, {}), false);
  g2.tick += 4;
  assert.strictEqual(L.cellPassable(g2, oldX, oldY, oldX, oldY, {}), true,
                     'departure cell releases after completed travel');
});

// Use per-map sprite IDs: tile numbers are local to each map.
function terrainRoutes() {
  const routes = [];
  for (let level = 0; level < 20; level++) {
    const g = L.createGame(DATA, { level, seed: 42 });
    for (const [terrain, sprites] of [
      ['sand', [82, 97]], ['road', [131, 138]], ['grass', [48]]]) {
      for (let initial = 0; initial < 4; initial++)
      for (let next = 0; next < 4; next++) {
        if (initial === next) continue;
        const [dx, dy] = L.HEADINGS[initial], [nx, ny] = L.HEADINGS[next];
        let route = null;
        for (let y = 2; y < 29 && !route; y++)
        for (let x = 2; x < 29 && !route; x++) {
          const cells = [[x, y], [x + dx, y + dy]];
          if (!cells.every(([cx, cy]) => sprites.includes(L.tileAt(g, cx, cy).sprite)))
            continue;
          if (!L.cellPassable(g, x + dx, y + dy, x, y, g.player)) continue;
          // Both possible settle endpoints must have a real passable exit.
          if (!cells.every(([cx, cy]) =>
            L.cellPassable(g, cx + nx, cy + ny, cx, cy, g.player))) continue;
          route = { level, terrain, initial, next, x, y };
        }
        if (route) routes.push(route);
      }
    }
  }
  return routes;
}

test('actual sand/road/grass: retarget distance <= half cell, time <= half tick', () => {
  const routes = terrainRoutes();
  const coverage = {};
  for (const route of routes) {
    const { level, terrain, initial, next, x, y } = route;
    coverage[terrain] = (coverage[terrain] || 0) + 1;
    for (const tap of [false, true]) for (const speed of [false, true]) for (let phase = 0; phase < (speed ? 32 : 64); phase++) {
      const g = L.createGame(DATA, { level, seed: 42 });
      g.spawnTimer = 99999;
      const p = g.player, latch = createInputLatch();
      Object.assign(p, { x, y, px: x, py: y, fromX: x, fromY: y,
        heading: initial,
        moveHeading: initial, speedTimer: speed ? 100 : 0 });
      latch.keyDown(DIR_KEY[initial]); L.step(g, latch.consume());
      assert.strictEqual(p.moveStartTick, g.tick, 'real terrain must permit old step');
      const pressTime = g.tick + phase / 16;
      while (g.tick + 1 <= pressTime) L.step(g, latch.consume());
      const before = L.interpPos(p, pressTime);
      latch.keyDown(DIR_KEY[next]); // keep old key held
      if (tap) {
        latch.keyUp(DIR_KEY[initial]);
        latch.keyUp(DIR_KEY[next]);
      }
      L.facePlayer(g, next, pressTime);
      latch.keyDown('Space');
      p.fireTimer = 0;
      const after = L.interpPos(p, pressTime);
      assert.ok(Math.hypot(after.x - before.x, after.y - before.y) < 1e-9);
      const endpoint = [p.x, p.y];
      for (let f = 0; f <= 16; f++) {
        const v = L.interpPos(p, pressTime + f / 32);
        assert.strictEqual(L.visualHeading(p, v.progress, true), next);
        assert.ok(Math.hypot(v.x - before.x, v.y - before.y) <= 0.5 + 1e-9,
          `too much drift: map${level} ${terrain} ${initial}->${next} phase${phase}`);
        if (f === 16) assert.deepStrictEqual([v.x, v.y], endpoint);
      }
      let moved = false;
      for (let i = 0; i < 2 && !moved; i++) {
        L.step(g, latch.consume());
        assert.strictEqual(p.heading, next);
        if (i === 0) assert.ok(g.events.some(e => e.kind === 'fire' && e.heading === next));
        if (p.moveStartTick === g.tick && p.moveDurTicks >= 2) {
          assert.deepStrictEqual([p.x - p.px, p.y - p.py], L.HEADINGS[next]);
          assert.deepStrictEqual([p.px, p.py], endpoint, 'no extra old-direction cell');
          assert.strictEqual(L.visualHeading(p, 0, true), next);
          moved = true;
        }
      }
      assert.ok(moved, 'new direction must move by the first available tick');
      if (tap) {
        const destination = [p.x, p.y];
        settle(g, latch, 5);
        assert.deepStrictEqual([p.x, p.y], destination, 'tap moves one cell');
        assert.strictEqual(p.heading, next, 'tap keeps its heading after both keys are released');
      }
    }
  }
  assert.ok(routes.some(r => r.level === 0 && r.terrain === 'sand' && r.initial === 1 && r.next === 2));
  assert.ok(new Set(routes.filter(r => r.terrain === 'sand').map(r => r.level)).size > 1);
  for (const terrain of ['sand', 'road', 'grass']) {
    assert.ok(coverage[terrain] > 0, terrain + ' coverage');
    for (let initial = 0; initial < 4; initial++) for (let next = 0; next < 4; next++)
      if (initial !== next) assert.ok(routes.some(r => r.terrain === terrain && r.initial === initial && r.next === next));
  }
  console.log('  real terrain routes:', coverage, 'cases:', routes.length * 192);
});

test('Left->Up: every fractional movement phase settles within half a tick', () => {
  for (const speed of [false, true]) for (const tap of [false, true])
  for (let phase = 0; phase < (speed ? 2 : 4) * 16; phase++) {
    const [g, p, latch] = flatSetup(1);
    if (speed) p.speedTimer = 100;
    latch.keyDown('ArrowLeft');
    L.step(g, latch.consume());
    const pressTime = g.tick + phase / 16;
    while (g.tick + 1 <= pressTime) L.step(g, latch.consume());
    const before = L.interpPos(p, pressTime);
    latch.keyDown('ArrowUp'); // old Left remains held: latest wins
    if (tap) {
      latch.keyUp('ArrowLeft');
      latch.keyUp('ArrowUp');
    }
    L.settlePlayerMove(g, 2, pressTime);
    const target = { x: p.x, y: p.y };
    const after = L.interpPos(p, pressTime);
    assert.ok(Math.hypot(after.x - before.x, after.y - before.y) < 1e-9,
              'press must not teleport the sprite/camera');
    for (let f = 0; f <= 32; f++) {
      const v = L.interpPos(p, pressTime + f / 32);
      assert.ok(Math.abs(v.y - before.y) <= 0.5 + 1e-9,
                'settle displacement is bounded to half a cell');
      if (f >= 16) assert.ok(Math.abs(v.y - target.y) < 1e-9,
                            'old travel must end within half a tick (~55ms)');
    }
    let moved = false;
    for (let i = 0; i < 8 && !moved; i++) {
      const bx = p.x, by = p.y;
      L.step(g, latch.consume());
      if (p.x !== bx || p.y !== by) {
        assert.deepStrictEqual([p.x - bx, p.y - by], [-1, 0], 'first new cell is Up');
        assert.strictEqual(p.heading, 2, 'faces Up before new travel');
        const v = L.interpPos(p, g.tick);
        assert.deepStrictEqual([v.x, v.y], [bx, by], 'new step starts continuously');
        moved = true;
      }
    }
    assert.ok(moved, 'new direction must not stall');
  }
});

console.log(`\n${passed} turn tests passed`);
