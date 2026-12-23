'use strict';
// Direction, firing, and browser key event integration.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const L = require('../js/logic.js');
const { createInputLatch } = require('../js/input.js');
global.window = {};
eval(fs.readFileSync(path.join(__dirname, '..', 'assets', 'data.js'), 'utf8'));
const DATA = global.window.BE_DATA;

let passed = 0;
function test(name, fn) { fn(); passed += 1; console.log('ok -', name); }

const DIR_KEY = { 0: 'ArrowDown', 1: 'ArrowLeft', 2: 'ArrowUp',
                  3: 'ArrowRight' };
const DIR_WASD = { 0: 'KeyS', 1: 'KeyA', 2: 'KeyW', 3: 'KeyD' };

function freshAt(x, y, heading) {
  const g = L.createGame(DATA, { seed: 42 });
  g.spawnTimer = 99999; // no enemies during input checks
  const p = g.player;
  p.x = x; p.y = y; p.px = x; p.py = y; p.fromX = x; p.fromY = y;
  p.heading = heading; p.moveHeading = heading;
  p.fireTimer = 0;
  p.queuedFire = false;
  return g;
}
/* Find a cell with a straight passable run of n cells in heading h. */
function openRun(h, n) {
  const g = L.createGame(DATA, { seed: 42 });
  const [dx, dy] = L.HEADINGS[h];
  for (let y = 2; y < 30; y++) for (let x = 2; x < 30; x++) {
    let ok = true, cx = x, cy = y;
    for (let i = 0; i < n; i++) {
      const nx = cx + dx, ny = cy + dy;
      if (!L.cellPassable(g, nx, ny, cx, cy, g.player, true)) {
        ok = false; break;
      }
      cx = nx; cy = ny;
    }
    if (ok) return [x, y];
  }
  throw new Error('no open run heading ' + h);
}
function drive(g, latch, ticks) {
  const log = [];
  for (let i = 0; i < ticks; i++) {
    const input = latch.consume();
    L.step(g, input);
    log.push({ tick: g.tick, input, x: g.player.x, y: g.player.y,
               heading: g.player.heading,
               visual: L.visualHeading(g.player, 1, true),
               shells: g.shells.length,
               fires: g.events.filter(e => e.kind === 'fire').length });
  }
  return log;
}

/* ---------- Part 1: latch + logic ---------- */

test('spawn Up regression: NW cell is walled, press still registers', () => {
  // Root cause of "Lên ko nhận lần đầu": spawn faces NW (Up) and the
  // NW cell is impassable, so no turn and no move were visible; SW
  // (Left) is passable. The press must register as the current heading.
  const g = L.createGame(DATA, { seed: 42 });
  assert.strictEqual(g.player.heading, 2);
  assert.strictEqual(L.cellPassable(g, 27, 15, 28, 15, g.player), false);
  assert.strictEqual(L.cellPassable(g, 28, 16, 28, 15, g.player), true);
  const latch = createInputLatch();
  latch.keyDown('ArrowUp'); latch.keyUp('ArrowUp'); // tap between ticks
  const input = latch.consume();
  assert.strictEqual(input.heading, 2);
  L.step(g, input);
  assert.strictEqual(g.player.heading, 2);
  assert.deepStrictEqual([g.player.x, g.player.y], [28, 15]); // walled
});

for (const h of [0, 1, 2, 3]) {
  test(`tap heading ${h} between ticks: faces and moves one cell`, () => {
    const [x, y] = openRun(h, 3);
    const g = freshAt(x, y, (h + 2) % 4); // facing opposite
    const latch = createInputLatch();
    latch.keyDown(DIR_KEY[h]); latch.keyUp(DIR_KEY[h]); // <1 tick tap
    const log = drive(g, latch, 6);
    assert.strictEqual(log[0].input.heading, h);   // consumed tick 1
    assert.strictEqual(log[0].input.move, false);  // tap, not held
    const [dx, dy] = L.HEADINGS[h];
    for (const frame of log) {
      assert.strictEqual(frame.visual, h);
      assert.strictEqual(frame.heading, h);
      assert.deepStrictEqual([frame.x, frame.y], [x + dx, y + dy]);
    }
  });

  test(`tap heading ${h} already facing: steps exactly one cell`, () => {
    const [x, y] = openRun(h, 3);
    const g = freshAt(x, y, h);
    const latch = createInputLatch();
    latch.keyDown(DIR_WASD[h]); latch.keyUp(DIR_WASD[h]);
    const log = drive(g, latch, 8);
    const [dx, dy] = L.HEADINGS[h];
    assert.deepStrictEqual([log[0].x, log[0].y], [x + dx, y + dy]);
    assert.deepStrictEqual([log[7].x, log[7].y], [x + dx, y + dy]);
  });

  test(`hold heading ${h}: turn completes before first move, continuous`, () => {
    const [x, y] = openRun(h, 6);
    const g = freshAt(x, y, (h + 2) % 4);
    const latch = createInputLatch();
    latch.keyDown(DIR_KEY[h]);
    const log = drive(g, latch, 24);
    const firstMove = log.findIndex(r => r.x !== x || r.y !== y);
    assert.strictEqual(firstMove, 0);
    assert.strictEqual(log[firstMove].heading, h);
    assert.strictEqual(log[firstMove].input.move, true);
    // Continuous held movement: cell changes never stall > 4 ticks.
    let lastChange = firstMove, changes = 0;
    for (let i = firstMove + 1; i < log.length; i++)
      if (log[i].x !== log[i - 1].x || log[i].y !== log[i - 1].y) {
        assert.ok(i - lastChange <= 4, 'stall at tick ' + i);
        lastChange = i; changes += 1;
      }
    assert.ok(changes >= 3, 'kept moving while held: ' + changes);
    latch.keyUp(DIR_KEY[h]);
    assert.strictEqual(latch.consume().heading, null);
  });
}

test('tap already facing during move gate: queued, not dropped', () => {
  const [x, y] = openRun(3, 3);
  const g = freshAt(x, y, 3);
  Object.assign(g.player, { moveStartTick: 0, moveDurTicks: 3 });
  const latch = createInputLatch();
  latch.keyDown('ArrowRight'); latch.keyUp('ArrowRight');
  const log = drive(g, latch, 6);
  assert.deepStrictEqual([log[1].x, log[1].y], [x, y]);     // gate shut
  assert.deepStrictEqual([log[5].x, log[5].y], [x, y - 1]); // one step
});

test('release after one tick: faces and moves one cell', () => {
  const [x, y] = openRun(1, 3);
  const g = freshAt(x, y, 3); // NE -> SW is 180 turn
  const latch = createInputLatch();
  latch.keyDown('ArrowLeft');
  drive(g, latch, 1);
  latch.keyUp('ArrowLeft');
  const log = drive(g, latch, 8);
  assert.strictEqual(g.player.heading, 1);
  assert.deepStrictEqual([g.player.x, g.player.y], [x, y + 1]);
  assert.strictEqual(log[0].input.heading, null); // no phantom tap
});

test('releasing a sustained direction does not leave an extra step', () => {
  const [x, y] = openRun(1, 3);
  const g = freshAt(x, y, 1);
  const latch = createInputLatch();
  latch.keyDown('ArrowLeft');
  drive(g, latch, 3);
  latch.keyUp('ArrowLeft');
  drive(g, latch, 6);
  assert.deepStrictEqual([g.player.x, g.player.y], [x, y + 1]);
});

test('latest key wins, releasing it resumes held keys in press order', () => {
  const latch = createInputLatch();
  latch.keyDown('ArrowLeft');
  assert.strictEqual(latch.consume().heading, 1);
  latch.keyDown('ArrowUp');                    // switch while holding
  let input = latch.consume();
  assert.strictEqual(input.heading, 2); assert.strictEqual(input.move, true);
  latch.keyDown('ArrowDown');                  // opposite of Up
  assert.strictEqual(latch.consume().heading, 0);
  latch.keyUp('ArrowDown');
  assert.strictEqual(latch.consume().heading, 2);
  latch.keyUp('ArrowUp');
  assert.strictEqual(latch.consume().heading, 1);
  latch.keyUp('ArrowLeft');
  assert.strictEqual(latch.consume().heading, null);
});

test('aliases: ArrowUp+KeyW same heading, no duplicate tap', () => {
  const latch = createInputLatch();
  latch.keyDown('ArrowUp'); latch.keyDown('KeyW');
  latch.keyUp('ArrowUp');
  const input = latch.consume();
  assert.strictEqual(input.heading, 2); assert.strictEqual(input.move, true);
  latch.keyUp('KeyW');
  assert.strictEqual(latch.consume().heading, null);
});

test('blur clears held+pending, keyup after blur makes no tap', () => {
  const latch = createInputLatch();
  latch.keyDown('ArrowRight'); latch.keyDown('Space');
  latch.keyDown('AltLeft');
  latch.clear();                                // window blur
  assert.deepStrictEqual(latch.consume(),
    { heading: null, move: false, pressed: false, resumed: false, fire: false, firePressed: false, airstrike: false });
  latch.keyUp('ArrowRight'); latch.keyUp('Space');
  assert.strictEqual(latch.consume().heading, null);
  assert.strictEqual(latch.consume().fire, false);
});

test('key repeat ignored by latch', () => {
  const latch = createInputLatch();
  latch.keyDown('ArrowUp');
  assert.strictEqual(latch.keyDown('ArrowUp', true), false);
  latch.keyDown('AltLeft');
  latch.keyDown('AltLeft', true); latch.keyDown('AltLeft', true);
  assert.strictEqual(latch.consume().airstrike, true);
  assert.strictEqual(latch.consume().airstrike, false); // not re-queued
});

for (const code of ['Space', 'ControlLeft', 'ControlRight']) {
  test(`fire tap ${code} between ticks registers once`, () => {
    const [x, y] = openRun(3, 3);
    const g = freshAt(x, y, 3);
    const latch = createInputLatch();
    latch.keyDown(code); latch.keyUp(code);
    const log = drive(g, latch, 3);
    assert.strictEqual(log[0].input.fire, true);
    assert.strictEqual(log[0].fires, 1);
    assert.strictEqual(log[1].input.fire, false);
  });
}

test('hold Space: autofire at original 4-tick cooldown', () => {
  const [x, y] = openRun(3, 3);
  const g = freshAt(x, y, 3);
  const latch = createInputLatch();
  latch.keyDown('Space');
  const log = drive(g, latch, 13);
  assert.deepStrictEqual(log.map(r => r.fires),
    [1,0,0,0,1,0,0,0,1,0,0,0,1]);
});

test('fire tap during cooldown queued until cooldown ends', () => {
  const [x, y] = openRun(3, 3);
  const g = freshAt(x, y, 3);
  const latch = createInputLatch();
  latch.keyDown('Space'); drive(g, latch, 1); latch.keyUp('Space');
  latch.keyDown('Space'); latch.keyUp('Space'); // tap in cooldown
  const log = drive(g, latch, 5);
  assert.deepStrictEqual(log.map(r => r.fires), [0,0,0,1,0]);
});

test('fire while turning and while moving', () => {
  const [x, y] = openRun(1, 4);
  const g = freshAt(x, y, 3);
  const latch = createInputLatch();
  latch.keyDown('ArrowLeft'); latch.keyDown('Space');
  const log = drive(g, latch, 10);
  assert.strictEqual(log[0].fires, 1);          // fired mid-turn
  assert.strictEqual(g.shells.length + log.reduce((a, r) => a + r.fires, 0)
                     >= 2, true);
  assert.ok(log.some(r => r.fires && (r.x !== x || r.y !== y)),
            'fired while moving');
});

for (const code of ['AltLeft', 'AltRight', 'ShiftLeft', 'ShiftRight',
                    'KeyX']) {
  test(`airstrike ${code}: edge-triggered once per press`, () => {
    const latch = createInputLatch();
    latch.keyDown(code);
    assert.strictEqual(latch.consume().airstrike, true);
    for (let i = 0; i < 9; i++)
      assert.strictEqual(latch.consume().airstrike, false); // held
    latch.keyUp(code); latch.keyDown(code);                  // re-press
    assert.strictEqual(latch.consume().airstrike, true);
  });
}

test('hold Alt in game consumes exactly one airstrike', () => {
  const [x, y] = openRun(3, 3);
  const g = freshAt(x, y, 3);
  const before = g.airstrikes;
  const latch = createInputLatch();
  latch.keyDown('AltLeft');
  drive(g, latch, 12);
  assert.strictEqual(g.airstrikes, before - 1);
});

/* ---------- Part 2: main.js key audit ---------- */

function boot() {
  let download;
  const handlers = {};
  const canvasHandlers = {};
  const ctxStub = new Proxy({}, {
    get: (t, k) => (k in t ? t[k] : () => {}),
    set: (t, k, v) => { t[k] = v; return true; },
  });
  let playerDraw, now = 0, inputHint;
  ctxStub.fillText = label => { if (label.startsWith('Input ')) inputHint = label; };
  const playerSprites = DATA.manifest.tanks.playerAllies;
  ctxStub.drawImage = (im, x, y, w, h) => {
    const heading = playerSprites.findIndex(sprite => im.src === 'assets/' + sprite.file);
    if (heading !== -1) playerDraw = { heading, x: x + w / 2, y: y + h / 2 };
  };
  ctxStub.createLinearGradient = () => ({ addColorStop() {} });
  ctxStub.measureText = () => ({ width: 10 });
  const canvas = {
    style: {},
    getContext: () => ctxStub,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1600, height: 1200 }),
    addEventListener: (ev, fn) => { canvasHandlers[ev] = fn; },
  };
  let rafCb = null;
  const sandbox = {
    console, performance: { now: () => now }, URLSearchParams, Math, JSON,
    location: { search: '' },
    navigator: { userAgent: 'test-browser' },
    BE_BUILD: 'test-build',
    Blob: class { constructor(parts, opts) { this.parts = parts; this.type = opts.type; } },
    URL: { createObjectURL: blob => { download = { blob }; return 'blob:debug-log'; },
           revokeObjectURL() {} },
    setTimeout: run => run(),
    localStorage: { getItem: () => null, setItem() {} },
    document: {
      getElementById: () => canvas,
      body: { appendChild() {} },
      createElement: () => ({
        click() { download.name = this.download; download.href = this.href; },
        remove() {},
      }),
    },
    Image: class {
      get src() { return this.url; }
      set src(v) { this.url = v; this.complete = true; if (this.onload) this.onload(); }
    },
    requestAnimationFrame: cb => { rafCb = cb; },
    addEventListener: (ev, fn) => { (handlers[ev] = handlers[ev] || []).push(fn); },
    dispatchEvent: ev => handlers.keydown.forEach(fn => fn(ev)),
    KeyboardEvent: class { constructor(type, opts) { this.code = opts.code; } },
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  for (const f of ['assets/data.js', 'js/input.js', 'js/logic.js', 'js/debuglog.js', 'js/audio.js', 'js/neon.js', 'js/main.js'])
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'),
                    sandbox, { filename: f });
  const prevented = [];
  const rawKey = (code, opts = {}) => handlers.keydown.forEach(fn => fn({
    code, repeat: !!opts.repeat, timeStamp: opts.timeStamp ?? now,
    preventDefault: () => prevented.push(code) }));
  const key = (code, opts = {}) => {
    const fromScreen=flow.screen;
    // Existing movement-phase fixtures start with an already-qualified press.
    if (flow.screen === 'playing' && !opts.repeat &&
        [...Object.values(DIR_KEY), ...Object.values(DIR_WASD)].includes(code)) {
      rawKey(code, { timeStamp: now - 30 });
      vm.runInContext('gameKeys.advance(performance.now())', sandbox);
    } else rawKey(code, opts);
    if (!opts.repeat && (fromScreen !== 'playing' || code === 'Escape')) keyUp(code);
  };
  const keyUp = code => handlers.keyup.forEach(fn => fn({
    code, timeStamp: now, preventDefault: () => prevented.push(code),
  }));
  const blur = () => (handlers.blur || []).forEach(fn => fn({}));
  const click = (x, y) => canvasHandlers.click({ clientX: x, clientY: y });
  const flow = sandbox.window.BE_FLOW;
  function frames(n, frameMs = 120) {
    for (let i = 0; i < n; i++) { now += frameMs; const cb = rafCb; rafCb = null; inputHint = undefined; cb(now); }
  }
  function ticks(n) { // advance until n logic ticks ran
    const target = flow.game.tick + n;
    for (let i = 0; i < n * 4 + 10 && flow.game.tick < target; i++) frames(1);
    assert.strictEqual(flow.game.tick, target);
  }
  function startAllies() { key('Enter'); key('Enter'); key('Enter'); keyUp('Enter'); }
  return { flow, key, rawKey, keyUp, blur, click, frames, ticks, startAllies,
           playerDraw: () => playerDraw,
           entries: sandbox.window.__beLog,
           inputHint: () => inputHint,
           download: () => download,
           resetGame: () => vm.runInContext('rawDown.clear(); blockedUntilUp.clear(); startGame(); acc = 0;', sandbox),
           prevented, logic: sandbox.window.BE_LOGIC,
           desiredHeading: () => vm.runInContext('gameKeys.desiredHeading', sandbox),
           tickFloat: () => vm.runInContext('lastTickFloat', sandbox) };
}

test('main: Log 5 blocked W draws Up on every frame, including unfinished settle', () => {
  const b = boot();
  b.startAllies();
  for (const [x, y, tile] of [[20, 9, 52], [18, 22, 50]])
  for (const phase of [null, 0.125, 1.5, 2.125, 3.875])
  for (const firstFrameMs of [2, 16]) {
    b.resetGame();
    const g = b.flow.game, p = g.player;
    g.spawnTimer = 99999;
    Object.assign(p, { x, y, px: x, py: y, fromX: x, fromY: y, heading: 3, moveHeading: 3 });
    if (phase !== null) {
      // Both nearest-cell settle outcomes end at the reported blocked position.
      const fromY = phase < 2 ? y : y - 1;
      Object.assign(p, { y: fromY + 1, py: fromY, fromY,
        heading: 1, moveHeading: 1, turretStep: 6,
        moveStartTick: -phase, moveDurTicks: 4 });
    }
    b.rawKey('KeyW');
    assert.equal(p.heading, 2);
    assert.equal(b.desiredHeading(), 2);
    const key = b.entries().filter(e => e.type === 'keydown').at(-1);
    b.frames(1, firstFrameMs);
    assert.equal(g.tick, 0);
    assert.equal(b.playerDraw().heading, 2);
    const drawn = b.entries().filter(e => e.type === 'visualHeading').at(-1);
    assert.equal(drawn.ms - key.ms, firstFrameMs);
    assert.equal(drawn.visualHeading, 2);
    // One physical press: qualification, settle and collision must never restore the old sprite.
    for (let frame = 0; frame < 30; frame++) {
      b.frames(1, 10);
      assert.equal(b.playerDraw().heading, 2, `phase ${phase}, frame ${frame}`);
    }
    const blocked = b.entries().filter(e => e.type === 'moveBlocked').at(-1);
    assert.equal(blocked.blockedReason, 'impassableTile');
    assert.equal(blocked.tileId, tile);
    assert.deepEqual([p.x, p.y], [x, y]);
    assert.equal(b.playerDraw().heading, 2);
  }
});

test('main: Log 4 startup A holds through duplicate chatter and stops on real release', () => {
  const b = boot();
  b.startAllies();
  const g = b.flow.game, p = g.player;
  g.spawnTimer = 99999;
  let ms = 0;
  function at(target) {
    while (ms < target) {
      const dt = Math.min(15, target - ms);
      b.frames(1, dt);
      ms += dt;
    }
  }
  function backspace() {
    b.rawKey('Backspace');
    b.keyUp('Backspace');
  }
  at(4900);
  b.rawKey('KeyA');
  const [key, heading] = b.entries().slice(-2);
  assert.equal(heading.type, 'heading');
  assert.equal(heading.heading, 1);
  assert.equal(heading.ms, key.ms);
  at(4915);
  assert.equal(b.playerDraw().heading, 1);
  const draw = b.entries().filter(e => e.type === 'visualHeading').at(-1);
  assert.ok(draw.ms - key.ms < 16);
  at(5398); b.rawKey('KeyA');
  at(5411); b.keyUp('KeyA'); backspace(); backspace();
  at(5427); b.rawKey('KeyA'); b.keyUp('KeyA');
  at(5484); b.rawKey('KeyA');
  at(5494); b.keyUp('KeyA');
  at(5513); b.rawKey('KeyA'); b.keyUp('KeyA');
  at(7867);
  assert.equal(b.desiredHeading(), 1);
  const moves = Array.from(b.entries().filter(e => e.type === 'moveStart'));
  assert.ok(moves.length >= 6, 'continues across the quiet interval after chatter');
  assert.ok(moves.every((e, i) => !i || e.startTick - moves[i - 1].startTick === 4));
  assert.equal(p.y, 15 + moves.length);
  b.keyUp('KeyA');
  assert.equal(b.desiredHeading(), null);
  const y = p.y;
  at(8457);
  assert.equal(p.y, y, 'no new step after release');
});

for (const lateRepeat of [false, true]) {
  test(`main: releasing A stops at the current cell (late repeat: ${lateRepeat})`, () => {
    const b = boot();
    b.startAllies();
    const g = b.flow.game, p = g.player;
    g.spawnTimer = 99999;
    b.rawKey('KeyA');
    assert.equal(p.heading, 1);
    b.frames(53, 10); // release just before the next movement tick
    assert.deepEqual([p.x, p.y], [28, 16]);
    b.keyUp('KeyA');
    if (lateRepeat) {
      b.frames(1, 10);
      b.rawKey('KeyA', { repeat: true });
    }
    b.frames(100, 10);
    assert.deepEqual([p.x, p.y], [28, 16]);
    assert.equal(b.desiredHeading(), null);
    b.key('Escape');
    b.key('Escape');
    b.rawKey('KeyA');
    b.frames(5, 10);
    b.keyUp('KeyA');
    b.frames(60, 10);
    assert.deepEqual([p.x, p.y], [28, 17], 'a fresh tap still works after pause');
  });
}

for (const paired of [false, true]) {
  test(`main: short duplicate A chatter cannot become a hold (Backspace: ${paired})`, () => {
    const b = boot();
    b.startAllies();
    const g = b.flow.game, p = g.player;
    g.spawnTimer = 99999;
    b.rawKey('KeyA');
    b.frames(1, 5);
    b.rawKey('KeyA');
    if (paired) {
      b.rawKey('Backspace');
      b.keyUp('Backspace');
    }
    b.frames(1, 5);
    b.keyUp('KeyA');
    b.frames(100, 10);
    assert.deepEqual([p.x, p.y], [28, 15]);
    assert.equal(p.heading, 2);
    assert.equal(b.desiredHeading(), null);
  });
}

test('direction release ignores repeat and allows fresh presses for all aliases', () => {
  const { qualifyDirections } = require('../js/input.js');
  for (const code of [...Object.values(DIR_KEY), ...Object.values(DIR_WASD)]) {
    const keys = qualifyDirections(createInputLatch(), () => {});
    keys.keyDown(code, false, 0);
    keys.advance(30);
    const original = keys.consume().heading;
    keys.keyUp(code, 100);
    keys.keyDown(code, true, 120);
    assert.equal(keys.consume().heading, null, code);
    keys.keyDown(code, false, 125);
    keys.advance(300);
    assert.equal(keys.consume().heading, original, code);
    keys.keyUp(code, 400);
    assert.equal(keys.consume().heading, null, code);
  }
});

test('main: Log 3 positions report real obstacles and retry after the tile clears', () => {
  const b = boot();
  b.startAllies();
  const cases = [
    [20, 13, 'KeyW', 52, 16], [17, 13, 'KeyA', 38, 8],
    [16, 15, 'KeyW', 46, 16], [14, 13, 'KeyW', 37, 8],
    [12, 14, 'KeyS', 37, 8],
  ];
  for (const [x, y, code, tileId, height] of cases) {
    b.resetGame();
    const g = b.flow.game, p = g.player;
    g.spawnTimer = 99999;
    Object.assign(p, { x, y, px: x, py: y, fromX: x, fromY: y });
    b.key(code);
    b.rawKey('Space'); // repeated shots clear original BLD chains
    b.ticks(1);
    assert.deepEqual([p.x, p.y], [x, y], code);
    const blocked = b.entries().filter(e => e.type === 'moveBlocked').at(-1);
    assert.equal(blocked.tick, g.tick);
    assert.deepEqual([blocked.blockedReason, blocked.tileId, blocked.passable, blocked.height],
                     ['impassableTile', tileId, false, height]);
    assert.equal(blocked.gateTicks, 0);
    const ahead = blocked.aheadY * 32 + blocked.aheadX;
    for (let i = 0; i < 8 && g.tiles[g.cells[ahead]].impassable; i++) b.ticks(1);
    assert.equal(g.tiles[g.cells[ahead]].impassable, false, 'shots should expose passable rubble');
    const clearedAt = g.tick;
    assert.deepEqual([p.x, p.y], [x, y], 'collision opened after the movement decision');
    b.ticks(1);
    assert.equal(p.moveStartTick, clearedAt + 1);
    assert.deepEqual([p.x, p.y], [blocked.aheadX, blocked.aheadY]);
  }
});

test('main: held movement with fire maintains exact cell cadence in all headings', () => {
  const b = boot();
  b.startAllies();
  for (const [id, code] of Object.entries(DIR_WASD)) {
    b.resetGame();
    const heading = Number(id);
    const g = b.flow.game, p = g.player;
    const ground = Object.keys(g.tiles).find(id => !g.tiles[id].impassable && !g.tiles[id].height);
    g.cells.fill(Number(ground));
    g.spawnTimer = 99999;
    Object.assign(p, { x: 15, y: 15, px: 15, py: 15, fromX: 15, fromY: 15 });
    const start = b.entries().length;
    b.key(code);
    b.rawKey('Space');
    b.ticks(17);
    const rows = b.entries().slice(start);
    const moves = rows.filter(e => e.type === 'moveStart');
    assert.deepEqual(Array.from(moves, e => e.tick), [1, 5, 9, 13, 17]);
    assert.ok(moves.every(e => e.heading === heading));
    assert.ok(rows.filter(e => e.type === 'fire').length >= 4);
    assert.ok(!rows.some(e => e.type === 'moveBlocked'));
  }
});

test('main: every immediate direction draws on the first frame of a mid-cell turn', () => {
  const b = boot();
  b.startAllies();
  for (const [code, heading] of [
    ['ArrowLeft', 1], ['KeyA', 1], ['KeyW', 2], ['KeyS', 0], ['KeyD', 3],
  ]) {
    b.resetGame();
    const g = b.flow.game, p = g.player;
    const ground = Object.keys(g.tiles).find(id => !g.tiles[id].impassable && !g.tiles[id].height);
    g.cells.fill(Number(ground));
    g.spawnTimer = 99999;
    Object.assign(p, { x: 15, y: 15, px: 15, py: 15, fromX: 15, fromY: 15 });
    b.key(DIR_KEY[(heading + 1) % 4]);
    b.ticks(1);
    b.frames(1, 41);
    assert.ok(L.interpPos(p, b.tickFloat()).progress < 1);
    const tick = g.tick;
    b.rawKey(code);
    const [key, change] = b.entries().slice(-2);
    assert.equal(key.type, 'keydown');
    assert.equal(change.type, 'heading');
    assert.equal(change.ms, key.ms);
    assert.equal(change.visualHeading, heading);
    b.frames(1, 15);
    assert.equal(g.tick, tick, 'drawn turn does not wait for a simulation tick');
    assert.equal(b.playerDraw().heading, heading);
    const draw = b.entries().filter(e => e.type === 'visualHeading').at(-1);
    assert.equal(draw.visualHeading, draw.desiredHeading);
    assert.ok(draw.ms - key.ms < 16);
  }
});

test('main: every direction faces, rolls back short taps, and resumes a held key', () => {
  const b = boot();
  b.startAllies();
  for (const bindings of [DIR_KEY, DIR_WASD]) for (const [id, code] of Object.entries(bindings)) {
    const heading = Number(id);
    const fallback = (heading + 2) % 4;
    const [dx, dy] = L.HEADINGS[heading];
    b.resetGame();
    const g = b.flow.game, p = g.player;
    const start = openRun(heading, 2);
    Object.assign(p, { x: start[0], y: start[1], px: start[0], py: start[1],
                       fromX: start[0], fromY: start[1], heading: fallback });
    b.rawKey(code);
    assert.equal(p.heading, heading, code);
    b.frames(1, 10);
    assert.match(b.inputHint(), new RegExp(`Input ${code} ·`));
    b.keyUp(code);
    assert.equal(p.heading, fallback, code);
    b.frames(2, 60);
    assert.deepEqual([p.x, p.y], start, code);

    b.rawKey(code);
    b.frames(1, 39);
    assert.equal(p.heading, heading, code);
    b.keyUp(code);
    b.ticks(6);
    assert.deepEqual([p.x, p.y], [start[0] + dx, start[1] + dy], code);

    const other = DIR_KEY[fallback];
    b.key(other);
    b.rawKey(code);
    b.frames(1, 36);
    b.rawKey(other, { repeat: true });
    assert.equal(p.heading, heading, code);
    b.keyUp(code);
    assert.equal(p.heading, fallback, code);
  }
});

test('main: every fire key starts on keydown, holds on cooldown, and stops on release', () => {
  const b = boot();
  b.startAllies();
  for (const code of ['Space', 'ControlLeft', 'ControlRight']) {
    b.resetGame();
    const g = b.flow.game;
    g.spawnTimer = 99999;
    const fireCount = () => b.entries().filter(e => e.type === 'fire' && e.owner === 'player').length;
    let before = fireCount();
    const tick = g.tick;
    b.rawKey(code);
    assert.equal(g.tick, tick);
    assert.equal(fireCount(), before + 1, code + ' fires on keydown');
    b.rawKey(code, { repeat: true });
    b.keyUp(code);
    b.ticks(5);
    assert.equal(fireCount(), before + 1, code + ' tap fires once');

    before = fireCount();
    b.key('ArrowRight');
    b.rawKey(code);
    b.frames(1, 16);
    assert.match(b.inputHint(), new RegExp(`Input ${code} ·`));
    b.ticks(8);
    assert.equal(fireCount(), before + 3, code + ' holds through two cooldowns');
    b.ticks(1);
    b.keyUp(code);
    b.ticks(6);
    assert.equal(fireCount(), before + 3, code + ' leaves no extra shot');
    assert.equal(g.player.heading, 3);
  }
});

test('main: all airstrike keys fire once per edge with a direction held', () => {
  const b = boot();
  b.startAllies();
  for (const code of ['AltLeft', 'AltRight', 'ShiftLeft', 'ShiftRight', 'KeyX']) {
    b.resetGame();
    const g = b.flow.game;
    g.spawnTimer = 99999;
    const before = g.airstrikes;
    b.key('KeyD');
    b.rawKey(code);
    assert.equal(g.airstrikes, before, code + ' queues until the next tick');
    b.rawKey(code, { repeat: true });
    b.ticks(2);
    assert.match(b.inputHint(), new RegExp(`Input ${code} ·`));
    assert.equal(g.airstrikes, before - 1);
    b.keyUp(code);
    b.rawKey(code);
    b.keyUp(code);
    b.ticks(2);
    assert.equal(g.airstrikes, before - 2);
    assert.equal(b.desiredHeading(), 3);
  }
});

test('main: keyboard HUD tracks navigation, editing and global shortcuts', () => {
  const b = boot();
  b.key('KeyS');
  b.frames(1, 16);
  assert.match(b.inputHint(), /Input KeyS/);
  b.key('KeyW', { repeat: true });
  assert.equal(b.flow.menuSel, 0, 'menu navigation can repeat');
  b.frames(1, 16);
  assert.match(b.inputHint(), /Input KeyS/, 'repeat does not replace the last press');
  b.key('Enter'); // SINGLE
  b.key('ArrowDown'); b.key('Enter'); // PASSWORD
  for (let i = 0; i < 10; i++) {
    b.key('Digit' + i);
    assert.equal(b.flow.password, String(i));
    b.key('Backspace');
  }
  b.frames(1, 16);
  assert.match(b.inputHint(), /Input Backspace/);
  b.key('KeyN');
  b.frames(1, 16);
  assert.match(b.inputHint(), /Input KeyN/);
  b.key('Escape');
  b.frames(1, 16);
  assert.match(b.inputHint(), /Input Escape/);
  b.key('F9');
  b.frames(1, 16);
  assert.match(b.inputHint(), /Input F9/);
  b.key('F8');
  b.frames(1, 16);
  assert.equal(b.inputHint(), undefined);
  b.key('F8', { repeat: true });
  b.frames(1, 16);
  assert.equal(b.inputHint(), undefined);
  b.keyUp('F8');
  b.key('F8');
  b.frames(1, 16);
  assert.match(b.inputHint(), /Input F8/);
});

test('main: Max log replay discards short A+Backspace artifacts during held D', () => {
  const b = boot();
  b.startAllies();
  const g = b.flow.game, p = g.player;
  const ground = Object.keys(g.tiles).find(id => !g.tiles[id].impassable && g.tiles[id].height === 0);
  g.cells.fill(Number(ground));
  g.spawnTimer = 99999;
  Object.assign(p, { x: 15, y: 20, px: 15, py: 20, fromX: 15, fromY: 20 });
  b.rawKey('KeyD');
  b.frames(1, 29);
  assert.equal(b.desiredHeading(), 3, 'D selects heading immediately');
  b.frames(1, 1);
  assert.equal(p.heading, 3, 'D keeps its heading after qualifying');
  b.frames(5, 20);
  const start = b.entries().length;
  const previous = L.interpPos(p, b.tickFloat()).y;
  // The report records four 0 ms pairs while D was held at 13897–14014.
  // Offsets inside that window are representative; the raw export is not in the repo.
  for (const dt of [0, 39, 39, 39]) {
    if (dt) b.frames(1, dt);
    b.rawKey('KeyA');
    b.rawKey('Backspace');
    b.keyUp('Backspace');
    b.keyUp('KeyA');
    assert.equal(b.desiredHeading(), 3);
    assert.equal(p.heading, 3);
    assert.equal(b.prevented.at(-1), 'Backspace');
  }
  for (const duration of [1, 10, 29]) {
    b.rawKey('KeyA');
    b.frames(1, duration);
    b.keyUp('KeyA');
    assert.equal(b.desiredHeading(), 3);
    assert.equal(p.heading, 3);
  }
  b.frames(30, 16);
  assert.ok(L.interpPos(p, b.tickFloat()).y < previous);
  assert.equal(b.playerDraw().heading, 3);
  assert.ok(b.entries().slice(start).every(row =>
    !['moveStart', 'moveSettle'].includes(row.type) || row.heading === 3));
});

test('main: W faces on keydown, a 39 ms tap steps, and a short W rolls back', () => {
  const b = boot();
  b.startAllies();
  const g = b.flow.game, p = g.player;
  const ground = Object.keys(g.tiles).find(id => !g.tiles[id].impassable && g.tiles[id].height === 0);
  g.cells.fill(Number(ground));
  g.spawnTimer = 99999;
  Object.assign(p, { x: 15, y: 15, px: 15, py: 15, fromX: 15, fromY: 15, heading: 3 });
  b.rawKey('KeyW');
  assert.equal(p.heading, 2);
  assert.equal(b.desiredHeading(), 2);
  b.frames(1, 39);
  assert.equal(b.playerDraw().heading, 2);
  b.keyUp('KeyW');
  b.frames(16, 39);
  assert.deepEqual([p.x, p.y], [14, 15]);
  b.rawKey('ArrowDown');
  assert.equal(p.heading, 0);
  b.frames(1, 10);
  b.keyUp('ArrowDown');
  assert.equal(p.heading, 2);
  assert.equal(b.desiredHeading(), null);
  b.frames(16, 39);
  assert.deepEqual([p.x, p.y], [14, 15], 'reverted pulse leaves no step');
});

test('main: Backspace pairs suppress 89–91 ms A holds while W or D is held', () => {
  for (const [other, heading] of [['KeyW', 2], ['KeyD', 3]]) {
    const b = boot();
    b.startAllies();
    const g = b.flow.game, p = g.player;
    const ground = Object.keys(g.tiles).find(id => !g.tiles[id].impassable && g.tiles[id].height === 0);
    g.cells.fill(Number(ground));
    g.spawnTimer = 99999;
    Object.assign(p, { x: 15, y: 15, px: 15, py: 15, fromX: 15, fromY: 15 });
    b.rawKey(other);
    b.frames(3, 40);
    const start = b.entries().length;
    for (const duration of [0, 17, 89, 90, 91]) {
      b.rawKey('KeyA');
      if (duration > 25) b.frames(1, 25);
      b.rawKey('Backspace');
      b.keyUp('Backspace');
      if (duration) b.frames(1, duration - (duration > 25 ? 25 : 0));
      b.keyUp('KeyA');
      b.frames(1, 20);
      assert.equal(p.heading, heading);
      assert.equal(b.desiredHeading(), heading);
      assert.equal(b.playerDraw().heading, heading);
    }
    assert.ok(b.entries().slice(start).every(row =>
      !['moveStart', 'moveSettle'].includes(row.type) || row.heading === heading));
  }
});

test('main: a paired A held over 100 ms is accepted and the input HUD can be hidden', () => {
  const b = boot();
  b.startAllies();
  const p = b.flow.game.player;
  b.rawKey('Backspace');
  b.keyUp('Backspace');
  b.rawKey('KeyA');
  b.frames(2, 50);
  assert.equal(p.heading, 2);
  assert.match(b.inputHint(), /Input KeyA/);
  b.frames(1, 1);
  assert.equal(p.heading, 1);
  b.key('F8');
  b.frames(1, 15);
  assert.equal(b.inputHint(), undefined);
});

test('main: a 679 ms A hold and a 50 ms A tap both qualify', () => {
  const b = boot();
  b.startAllies();
  const g = b.flow.game, p = g.player;
  const ground = Object.keys(g.tiles).find(id => !g.tiles[id].impassable && g.tiles[id].height === 0);
  g.cells.fill(Number(ground));
  g.spawnTimer = 99999;
  Object.assign(p, { x: 15, y: 15, px: 15, py: 15, fromX: 15, fromY: 15 });
  b.rawKey('KeyA');
  b.frames(1, 30);
  assert.equal(p.heading, 1);
  b.frames(40, 16);
  b.frames(1, 9);
  b.keyUp('KeyA');
  b.frames(30, 16);
  assert.equal(p.y, 17, '679 ms hold moves more than one cell');
  b.rawKey('KeyA');
  b.frames(1, 50);
  b.keyUp('KeyA');
  b.frames(60, 16);
  assert.equal(p.y, 18, '50 ms tap moves exactly one cell');
});

test('main: debug log captures input, heading, travel, firing and respawn, then exports', () => {
  const b = boot();
  b.startAllies();
  const g = b.flow.game, p = g.player;
  const ground = Object.keys(g.tiles).find(id => !g.tiles[id].impassable && g.tiles[id].height === 0);
  g.cells.fill(Number(ground));
  g.spawnTimer = 99999;
  Object.assign(p, { x: 15, y: 15, px: 15, py: 15, fromX: 15, fromY: 15 });
  b.key('ArrowRight');
  b.ticks(1);
  b.frames(1, 5);
  b.key('ArrowRight', { repeat: true });
  b.key('ArrowUp');
  b.keyUp('ArrowRight');
  b.key('Space');
  b.keyUp('Space');
  b.ticks(5);
  p.hp = 0;
  b.ticks(8);
  b.key('F9');
  const { name, blob, href } = b.download();
  assert.equal(name, 'battle-europe-log.json');
  assert.equal(href, 'blob:debug-log');
  assert.equal(blob.type, 'application/json');
  const exported = JSON.parse(blob.parts.join(''));
  assert.equal(exported.schemaVersion, 2);
  assert.equal(exported.current.header.build, 'test-build');
  assert.equal(exported.current.header.userAgent, 'test-browser');
  assert.ok(Date.parse(exported.current.header.startedAt) > 0);
  const rows = exported.current.entries;
  assert.equal(JSON.stringify(b.entries()), JSON.stringify(rows));
  for (const type of ['keydown', 'keyup', 'levelStart', 'heading', 'moveStart',
                      'moveSettle', 'cellArrival', 'fire', 'respawn'])
    assert.ok(rows.some(row => row.type === type), `missing ${type}`);
  assert.ok(rows.some(row => row.type === 'keydown' && row.code === 'ArrowRight' && row.repeat));
  assert.ok(rows.some(row => row.type === 'heading' &&
                 row.desiredHeading === 2 && row.heading === 2 && row.visualHeading === 2 &&
                 Number.isFinite(row.renderX) && Number.isFinite(row.renderY)));
  assert.ok(rows.some(row => row.type === 'fire' && row.owner === 'player' && row.heading === 2));
  assert.ok(rows.every((row, i) => !i || row.ms >= rows[i - 1].ms));
  b.key('F9', { repeat: true });
  assert.equal(b.download().blob, blob, 'repeat must not download again');
});

test('main: overlapping keys retarget and fall back across every movement phase', () => {
  const b = boot();
  b.startAllies();
  for (const [right, directions] of [
    ['ArrowRight', DIR_WASD], ['KeyD', DIR_KEY], ['ArrowRight', DIR_KEY],
  ]) for (const heading of [2, 1, 0]) for (let phase = 0; phase < 64; phase++) {
    for (const releaseOldFirst of [true, false]) {
      b.resetGame();
      const g = b.flow.game, p = g.player;
      const ground = Object.keys(g.tiles).find(id => !g.tiles[id].impassable && g.tiles[id].height === 0);
      g.cells.fill(Number(ground));
      g.spawnTimer = 99999;
      Object.assign(p, { x: 15, y: 15, px: 15, py: 15, fromX: 15, fromY: 15 });
      const next = directions[heading];
      const context = `${right}+${next}, phase ${phase}, old first ${releaseOldFirst}`;
      const sampleMs = 1000 / g.cfg.tickHz / 16 + 0.0001;
      b.key(right);
      b.frames(1, (16 + phase % 16) * sampleMs / 2);
      b.frames(1, (16 + phase % 16) * sampleMs / 2);
      for (let i = 0; i < Math.floor(phase / 16); i++) {
        b.key(right, { repeat: true });
        b.frames(2, 8 * sampleMs);
      }
      b.key(next);
      assert.equal(p.heading, heading, context);
      if (releaseOldFirst) b.keyUp(right);
      for (let i = 0; i < 3; i++) {
        if (!releaseOldFirst) b.key(right, { repeat: true });
        b.key(next, { repeat: true });
        b.frames(1, 62);
        assert.equal(b.desiredHeading(), heading, context);
        assert.equal(b.playerDraw().heading, heading, context);
      }
      assert.equal(p.moveHeading, heading, context);
      b.keyUp(next);
      const expected = releaseOldFirst ? heading : 3;
      assert.equal(b.desiredHeading(), releaseOldFirst ? null : 3, context);
      b.frames(5, 62);
      assert.equal(p.heading, expected, context);
      b.key(next, { repeat: true });
      assert.equal(b.playerDraw().heading, expected, context);
      if (!releaseOldFirst) assert.equal(p.moveHeading, 3, context);
    }
  }
});

test('overlapping tap resumes an already-held direction before the next tick', () => {
  const latch = createInputLatch();
  latch.keyDown('ArrowRight');
  latch.consume();
  latch.keyDown('KeyW');
  assert.equal(latch.desiredHeading, 2);
  assert.equal(latch.keyUp('KeyW'), 3);
  latch.keyUp('ArrowRight');
  assert.equal(latch.consume().heading, null, 'releasing both leaves no phantom step');
});

test('main: firing preserves drawn heading and travel at every movement phase', () => {
  const b = boot();
  b.startAllies();
  const trace = {};
  const tracePath = process.env.BE_RIGHT_FIRE_TRACE;
  for (const heading of [3, 0, 1, 2]) {
    const [x, y] = openRun(heading, 4);
    const [dx, dy] = L.HEADINGS[heading];
    const direction = DIR_KEY[heading];
    for (const fire of ['Space', 'ControlLeft', 'ControlRight']) {
      for (let phase = 0; phase < 72; phase++) {
        b.resetGame();
        const g = b.flow.game, p = g.player;
        g.spawnTimer = 99999;
        Object.assign(p, { x, y, px: x, py: y, fromX: x, fromY: y });
        if (phase < 64) {
          b.key(direction);
          const frameMs = 1000 / g.cfg.tickHz / 16;
          b.frames(16 + phase, frameMs + 0.0001);
        } else {
          // Start an opposite step, then reverse and fire during the settle.
          const old = (heading + 2) % 4;
          Object.assign(p, { x: x - dx, y: y - dy, heading: old, moveHeading: old,
                             moveStartTick: 0, moveDurTicks: 4 });
          b.frames(4, 1000 / g.cfg.tickHz / 16);
          b.key(direction);
          b.frames(phase - 64, 1000 / g.cfg.tickHz / 16);
        }
        assert.equal(p.heading, heading);
        const context = `${direction}+${fire}, phase ${phase}`;
        b.key(fire);
        assert.ok(g.events.some(e => e.kind === 'fire' && e.ent === p && e.heading === heading), context);
        assert.equal(b.prevented.at(-1), fire, 'fire key suppresses browser default');
        const pos = (p.x - x) * dx + (p.y - y) * dy;
        let prev = { cell: pos, draw: -Infinity };
        const rows = tracePath && heading === 3 && fire === 'Space' ? (trace[phase] = []) : null;
        let fired = false;
        for (let frame = 0; frame < 52; frame++) {
          const tick = g.tick;
          b.key(direction, { repeat: true });
          b.key(fire, { repeat: true });
          b.frames(1, 1000 / 60);
          const shot = g.tick !== tick && g.events.find(e => e.kind === 'fire' && e.ent === p);
          if (shot) {
            assert.equal(shot.heading, heading, context);
            fired = true;
          }
          const tickFloat = b.tickFloat();
          const v = L.interpPos(p, tickFloat);
          const draw = b.playerDraw();
          const desired = b.desiredHeading();
          if (rows) rows.push([frame, g.tick, +tickFloat.toFixed(5), desired,
                              p.heading, draw.heading, p.x, p.y, +v.x.toFixed(5),
                              +v.y.toFixed(5), shot ? shot.heading : null]);
          assert.equal(desired, heading, context);
          assert.equal(p.heading, heading, context);
          assert.equal(draw.heading, heading, context);
          const cell = (p.x - x) * dx + (p.y - y) * dy;
          const progress = (v.x - x) * dx + (v.y - y) * dy;
          assert.ok(cell >= prev.cell && progress >= prev.draw - 1e-8,
                    `movement reversed: ${context}, frame ${frame}`);
          assert.equal((p.x - x) * dy - (p.y - y) * dx, 0, context);
          prev = { cell, draw: progress };
        }
        assert.ok(fired, context);
        assert.ok((p.x - x) * dx + (p.y - y) * dy > pos, context);
      }
    }
  }
  if (tracePath) fs.writeFileSync(tracePath, JSON.stringify({
    headingCodes: ['Down', 'Left', 'Up', 'Right'],
    columns: ['frame', 'tick', 'tickFloat', 'desiredHeading', 'heading',
              'visualHeading', 'cellX', 'cellY', 'renderX', 'renderY', 'shotHeading'],
    framesByPressPhase: trace,
  }) + '\n');

});

test('main: Space keeps held Right until release falls back to Left', () => {
  const b = boot();
  b.startAllies();
  b.key('ArrowLeft');
  b.key('ArrowRight');
  b.key('Space');
  b.ticks(1);
  assert.equal(b.playerDraw().heading, 3);
  b.keyUp('ArrowRight');
  assert.equal(b.desiredHeading(), 1);
  b.ticks(1);
  assert.equal(b.playerDraw().heading, 1);
  b.blur();
  b.key('ArrowRight', { repeat: true });
  b.key('Space');
  b.ticks(1);
  assert.equal(b.desiredHeading(), null);
  assert.equal(b.playerDraw().heading, 1);
});

test('logic: a held-direction sample cannot write heading on a fire tick', () => {
  const [x, y] = openRun(3, 2);
  const g = freshAt(x, y, 3);
  L.step(g, { heading: 1, move: true, pressed: false, fire: true });
  assert.equal(g.player.heading, 3);
  assert.deepEqual([g.player.x, g.player.y], [x, y]);
  assert.equal(g.events.find(e => e.kind === 'fire').heading, 3);
});

test('main: respawn faces held Right on its first frame while firing', () => {
  const b = boot();
  b.startAllies();
  const g = b.flow.game, p = g.player;
  b.key('ArrowRight');
  b.key('Space');
  b.ticks(1);
  p.hp = 0;
  for (let i = 0; i <= g.cfg.deathDelayTicks && g.player === p; i++) b.ticks(1);
  assert.notEqual(g.player, p);
  assert.equal(b.desiredHeading(), 3);
  assert.equal(g.player.heading, 3);
  assert.equal(b.playerDraw().heading, 3);
});

test('main: real level-0 sand Left->Up at every phase, through rendered frames', () => {
  let route;
  const probe = L.createGame(DATA);
  for (let y = 2; y < 28 && !route; y++) for (let x = 3; x < 29 && !route; x++) {
    if (![0, 1].every(dy => [82, 97].includes(L.tileAt(probe, x, y + dy).sprite))) continue;
    if (!L.cellPassable(probe, x, y + 1, x, y, probe.player)) continue;
    if (![0, 1].every(dy => L.cellPassable(probe, x - 1, y + dy, x, y + dy, probe.player))) continue;
    route = [x, y];
  }
  assert.ok(route, 'actual sand route');
  for (let phase = 0; phase < 64; phase++) {
    const b = boot(); b.startAllies();
    const g = b.flow.game, p = g.player;
    g.spawnTimer = 99999;
    Object.assign(p, { x: route[0], y: route[1], px: route[0], py: route[1],
      fromX: route[0], fromY: route[1], heading: 1, moveHeading: 1 });
    b.key('ArrowLeft');
    b.frames(2, 500 / g.cfg.tickHz + 0.001); // start a genuine cell traversal
    b.frames(phase, 1000 / g.cfg.tickHz / 16);
    const before = b.logic.interpPos(p, b.tickFloat());
    b.key('ArrowUp');
    assert.strictEqual(p.heading, 2); // Left remains held
    const endpoint = [p.x, p.y];
    assert.ok(Math.abs(endpoint[1] - before.y) <= 0.5 + 1e-6);
    let firstNew = false;
    const start = p.moveStartTick;
    for (let frame = 1; frame <= 40; frame++) {
      b.frames(1, 10);
      const v = b.logic.interpPos(p, b.tickFloat());
      assert.strictEqual(b.logic.visualHeading(p, v.progress, true), 2);
      assert.ok(Math.abs(v.y - before.y) <= 0.5 + 1e-6, 'no extra SW sand cell');
      if (frame >= 6) assert.strictEqual(v.y, endpoint[1], 'old travel stopped by 60 ms');
      if (!firstNew && p.moveStartTick !== start && p.moveDurTicks >= 2) {
        assert.deepStrictEqual([p.x - p.px, p.y - p.py], [-1, 0]);
        assert.deepStrictEqual([p.px, p.py], endpoint);
        firstNew = true;
      }
    }
    assert.ok(firstNew, 'Up must start after the turn');
  }
});

test('main: direction keydown settles visual travel before the next logic tick', () => {
  const b = boot();
  b.startAllies();
  const g = b.flow.game, p = g.player;
  b.key('ArrowLeft');
  for (let phase = 0; phase < 64; phase++) {
    Object.assign(p, { x: 15, y: 16, px: 15, py: 15, fromX: 15, fromY: 15,
      heading: 1, moveHeading: 1, moveStartTick: g.tick - phase / 16,
      moveDurTicks: 4 });
    const before = b.logic.interpPos(p, g.tick);
    const tick = g.tick;
    b.key('ArrowUp');
    assert.strictEqual(g.tick, tick, 'keydown must not run an extra logic tick');
    const after = b.logic.interpPos(p, g.tick);
    assert.strictEqual(after.y, before.y, 'no position snap');
    assert.ok(Math.abs(p.y - before.y) <= 0.5);
    assert.strictEqual(b.logic.interpPos(p, g.tick + 0.5).y, p.y,
                       'keydown itself must bound old travel to half a tick');
    b.keyUp('ArrowUp');
  }
});

test('main: menu WASD/arrows navigate, Enter/Space confirm', () => {
  const b = boot();
  b.key('KeyS'); assert.strictEqual(b.flow.menuSel, 1);
  b.key('ArrowDown'); assert.strictEqual(b.flow.menuSel, 2);
  b.key('KeyW'); assert.strictEqual(b.flow.menuSel, 1);
  b.key('ArrowUp'); assert.strictEqual(b.flow.menuSel, 0);
  b.key('Space'); assert.strictEqual(b.flow.screen, 'mode');
  b.key('Space'); assert.strictEqual(b.flow.screen, 'faction');
  b.keyUp('Space');
  b.key('KeyD'); assert.strictEqual(b.flow.factionSel, 1);
  b.key('ArrowLeft'); assert.strictEqual(b.flow.factionSel, 0);
  b.key('KeyA'); assert.strictEqual(b.flow.factionSel, 0);
  b.key('ArrowRight'); assert.strictEqual(b.flow.factionSel, 1);
  b.key('Escape'); assert.strictEqual(b.flow.screen, 'mode');
});

test('main: Space confirming faction does not leak into fire', () => {
  const b = boot();
  b.key('Space'); b.key('Space'); // SINGLE -> NEW GAME -> FACTION
  b.rawKey('Space');                       // ALLIES, keep holding Space
  assert.strictEqual(b.flow.screen, 'playing');
  b.ticks(6);
  assert.strictEqual(b.flow.game.shells.length, 0);
  b.keyUp('Space');
  b.key('Space'); b.keyUp('Space');        // fresh tap fires
  b.ticks(1); // shell may die on the NW wall at spawn; cooldown proves fire
  assert.ok(b.flow.game.player.fireTimer > 0);
});

test('main: direction tap between frames registers (turn visible)', () => {
  const b = boot(); b.startAllies();
  const p = b.flow.game.player;
  b.key('ArrowLeft'); b.keyUp('ArrowLeft'); // tap, no frame in between
  assert.strictEqual(p.heading, 1);
  b.ticks(4);
  assert.strictEqual(p.heading, 1);
  assert.deepStrictEqual([p.x, p.y], [28, 16]); // one step
  b.key('ArrowLeft');                        // hold: now moves SW
  b.ticks(6); b.keyUp('ArrowLeft');
  assert.ok(p.y > 15, 'held Left moved');
});

test('main: preventDefault arrows/space/alt/ctrl, not letters', () => {
  const b = boot(); b.startAllies();
  for (const c of ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',
                   'Space','AltLeft','AltRight','ControlLeft'])
    b.key(c);
  for (const c of ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',
                   'Space','AltLeft','AltRight','ControlLeft'])
    assert.ok(b.prevented.includes(c), c + ' prevented');
  b.prevented.length = 0;
  b.key('KeyW'); b.key('KeyX');
  assert.deepStrictEqual(b.prevented, []);
});

test('main: N toggles once per press, repeat ignored', () => {
  const b = boot();
  assert.strictEqual(b.flow.smooth, false);
  b.key('KeyN'); assert.strictEqual(b.flow.smooth, true);
  b.key('KeyN', { repeat: true }); assert.strictEqual(b.flow.smooth, true);
  b.key('KeyN', { repeat: true }); assert.strictEqual(b.flow.smooth, true);
  b.keyUp('KeyN'); b.key('KeyN');
  assert.strictEqual(b.flow.smooth, false);
});

test('main: repeat Enter/Space/Esc do not skip screens', () => {
  const b = boot();
  b.key('Enter'); assert.strictEqual(b.flow.screen, 'mode');
  b.key('Enter', { repeat: true });
  assert.strictEqual(b.flow.screen, 'mode'); // not started by repeat
  b.key('Escape'); assert.strictEqual(b.flow.screen, 'menu');
  b.key('Escape', { repeat: true });
  assert.strictEqual(b.flow.screen, 'menu');    // not exit by repeat
});

test('main: Esc pause/resume, WASD nav, A/D toggle, repeat safe', () => {
  const b = boot(); b.startAllies(); b.ticks(2);
  b.key('ArrowRight');                          // hold direction...
  b.key('Escape');                              // ...then pause
  assert.strictEqual(b.flow.screen, 'paused');
  b.keyUp('ArrowRight');
  b.key('KeyS'); assert.strictEqual(b.flow.pauseSel, 1);
  b.key('ArrowUp'); assert.strictEqual(b.flow.pauseSel, 0);
  b.key('ArrowDown'); b.key('ArrowDown'); // MUSIC after RESUME and HELP
  assert.strictEqual(b.flow.pauseSel,2);
  const music = b.flow.musicOn;
  b.key('KeyD'); assert.strictEqual(b.flow.musicOn, !music);
  b.key('KeyD', { repeat: true });
  assert.strictEqual(b.flow.musicOn, !music);   // no repeat flip
  b.key('ArrowDown');                           // SOUND row
  const sound = b.flow.soundOn;
  b.key('ArrowLeft'); assert.strictEqual(b.flow.soundOn, !sound);
  b.key('Escape'); assert.strictEqual(b.flow.screen, 'playing');
  const p = b.flow.game.player, x = p.x, y = p.y;
  b.ticks(6);                                   // held key was cleared
  assert.deepStrictEqual([p.x, p.y], [x, y]);
});

test('main: password digits/backspace/pad-nav/Space-pad/Esc', () => {
  const b = boot();
  b.key('Enter'); b.key('ArrowDown'); b.key('Enter');
  assert.strictEqual(b.flow.screen, 'password');
  b.key('Digit5'); b.key('Digit0'); b.key('Digit9');
  assert.strictEqual(b.flow.password, '509');
  b.key('Backspace'); assert.strictEqual(b.flow.password, '50');
  b.key('Escape'); assert.strictEqual(b.flow.screen, 'mode');
  b.key('Enter');                             // PASSWORD selection is retained
  assert.strictEqual(b.flow.screen, 'password');
  b.key('KeyW'); b.key('ArrowLeft');            // pad focus moves
  b.key('Space'); b.keyUp('Space');             // presses focused key
  assert.ok(b.flow.password.length <= 1);
  b.key('Escape'); b.key('Enter');
  assert.strictEqual(b.flow.screen, 'password');
  b.key('Digit5'); b.key('Digit0'); b.key('Enter');
  assert.strictEqual(b.flow.screen, 'playing'); // 50 = ALLIES L1
});

test('main: PAGE/LINE pad digits/backspace/Enter when enabled', () => {
  const b = boot();
  b.logic.CONFIG.copyProtection = true;
  b.startAllies(); b.ticks(1);
  b.flow.game.phase = 'won'; b.frames(3);
  assert.strictEqual(b.flow.screen, 'won');
  b.key('Enter'); assert.strictEqual(b.flow.screen, 'europe');
  b.key('Enter'); assert.strictEqual(b.flow.screen, 'copyprot');
  for (const d of ['1','2','3','4','5','6','7']) b.key('Digit' + d);
  assert.strictEqual(b.flow.copyInput, '123456'); // capped at 6
  b.key('Backspace'); assert.strictEqual(b.flow.copyInput, '12345');
  b.key('Digit9'); b.key('Enter');               // any 6 digits pass
  assert.strictEqual(b.flow.screen, 'playing');
  b.logic.CONFIG.copyProtection = false;
});

test('main: TOP10 name entry typing/backspace/Enter', () => {
  const b = boot(); b.startAllies(); b.ticks(1);
  b.flow.game.phase = 'lost'; b.frames(3);
  assert.strictEqual(b.flow.screen, 'lost');
  b.key('Enter'); assert.strictEqual(b.flow.screen, 'top10');
  for (const c of ['KeyM','KeyA','KeyX','Digit1','Period','Space'])
    b.key(c);
  assert.strictEqual(b.flow.nameInput, 'MAX1. ');
  b.key('Backspace'); assert.strictEqual(b.flow.nameInput, 'MAX1.');
  b.key('Enter'); assert.strictEqual(b.flow.screen, 'menu');
});

test('main: blur in gameplay clears held direction (no stuck key)', () => {
  const b = boot(); b.startAllies();
  const p = b.flow.game.player;
  b.key('ArrowLeft'); b.ticks(6);               // turning/moving SW
  b.blur();                                     // focus lost, no keyup
  const x = p.x, y = p.y;
  b.ticks(10);
  assert.deepStrictEqual([p.x, p.y], [x, y]);
  b.keyUp('ArrowLeft'); b.ticks(4);             // late keyup: no tap
  assert.deepStrictEqual([p.x, p.y], [x, y]);
});

for (const [event, loseFocus] of [['blur', b => b.blur()], ['hide', b => b.visibility(true)]]) {
  test(`main: lost A keyup on ${event} cannot restart movement on refocus`, () => {
    const b = require('./browser-harness')();
    b.startSingle();
    const g = b.flow.game, p = g.player;
    g.spawnTimer = 99999;
    b.down('KeyA');
    b.frames(30, 16);
    assert.deepEqual([p.x, p.y], [28, 16]);
    loseFocus(b);
    b.visibility(false);
    b.focus();
    b.down('KeyA', { repeat: true });
    b.frames(60, 16);
    assert.deepEqual([p.x, p.y], [28, 16]);
    b.down('KeyA');
    b.frames(3, 16);
    b.up('KeyA');
    b.frames(60, 16);
    assert.deepEqual([p.x, p.y], [28, 17]);
  });
}

test('main: Ctrl fire + Shift/X airstrike in gameplay', () => {
  const b = boot(); b.startAllies();
  b.key('ControlLeft'); b.keyUp('ControlLeft');
  b.ticks(1);
  assert.ok(b.flow.game.player.fireTimer > 0, 'Ctrl fired');
  const air = b.flow.game.airstrikes;
  b.key('ShiftLeft'); b.ticks(3); b.keyUp('ShiftLeft');
  assert.strictEqual(b.flow.game.airstrikes, air - 1);
  b.key('KeyX'); b.keyUp('KeyX'); b.ticks(3);
  assert.strictEqual(b.flow.game.airstrikes, air - 2);
  b.key('AltLeft'); b.ticks(6); b.keyUp('AltLeft'); // held Alt: once
  assert.strictEqual(b.flow.game.airstrikes, air - 3);
});

console.log(`\n${passed} input tests passed`);
