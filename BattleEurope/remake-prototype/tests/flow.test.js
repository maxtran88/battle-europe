'use strict';
/* Headless menu-flow tests: node tests/flow.test.js
 * Stubs DOM/canvas, loads data+logic+main, drives keys and clicks.
 * Regression: fresh entry must reach gameplay with NO passcode and
 * NO PAGE/LINE copy-protection block (Max playtest 17 Dec). */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function boot() {
  let frame;
  const texts = [], icons = [];
  const handlers = { keydown: [], keyup: [] };
  const canvasHandlers = {};
  const ctxStub = new Proxy({}, {
    get: (t, k) => (k in t ? t[k] : () => {}),
    set: (t, k, v) => { t[k] = v; return true; },
  });
  ctxStub.createLinearGradient = () => ({ addColorStop() {} });
  ctxStub.fillText = text => texts.push(text);
  ctxStub.drawImage = im => icons.push(im.src);
  const canvas = {
    style: {},
    getContext: () => ctxStub,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1600, height: 1200 }),
    addEventListener: (ev, fn) => { canvasHandlers[ev] = fn; },
  };
  const sandbox = {
    console, performance, URLSearchParams, Math, JSON,
    location: { search: '' },
    localStorage: { getItem: () => null, setItem() {} },
    document: { getElementById: () => canvas },
    Image: class { set src(v) { this.url = v; this.complete = true; this.onload?.(); }
      get src() { return this.url; } },
    requestAnimationFrame: cb => { frame = cb; },
    addEventListener: (ev, fn) => { (handlers[ev] = handlers[ev] || []).push(fn); },
    dispatchEvent: ev => handlers.keydown.forEach(fn => fn(ev)),
    KeyboardEvent: class { constructor(type, opts) { this.code = opts.code; } },
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  for (const f of ['assets/data.js', 'js/input.js', 'js/logic.js', 'js/debuglog.js', 'js/main.js'])
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'),
                    sandbox, { filename: f });
  const key = (code, repeat = false) => handlers.keydown.forEach(fn =>
    fn({ code, repeat, preventDefault() {} }));
  const click = (x, y) => canvasHandlers.click({ clientX: x, clientY: y });
  return { flow: sandbox.window.BE_FLOW, key, click, texts, icons,
           render: () => { texts.length = 0; icons.length = 0; frame(performance.now()); },
           config: sandbox.window.BE_LOGIC.CONFIG };
}

let passed = 0;
function test(name, fn) { fn(); passed += 1; console.log('ok -', name); }

test('copy-protection gate is off by default', () => {
  assert.strictEqual(boot().config.copyProtection, false);
});

test('fresh start ALLIES: menu -> faction -> playing, no passcode', () => {
  const { flow, key } = boot();
  assert.strictEqual(flow.screen, 'menu');
  key('Enter');                       // FACTION
  assert.strictEqual(flow.screen, 'faction');
  key('Enter');                       // ALLIES
  assert.strictEqual(flow.screen, 'playing');
  assert.strictEqual(flow.faction, 'allies');
  assert.strictEqual(flow.game.level, 0);
});

test('fresh start GERMAN by click: straight into gameplay', () => {
  const { flow, click } = boot();
  click(800, 560);                    // FACTION button
  assert.strictEqual(flow.screen, 'faction');
  click(1100, 680);                   // GERMAN card
  assert.strictEqual(flow.screen, 'playing');
  assert.strictEqual(flow.faction, 'german');
  assert.strictEqual(flow.game.level, 0);
});

test('Esc backs out of faction and password, never dead-ends', () => {
  const { flow, key } = boot();
  key('Enter'); assert.strictEqual(flow.screen, 'faction');
  key('Escape'); assert.strictEqual(flow.screen, 'menu');
  key('ArrowDown'); key('Enter');     // PASSWORD
  assert.strictEqual(flow.screen, 'password');
  key('Escape'); assert.strictEqual(flow.screen, 'menu');
});

test('PASSWORD wrong code: message, stays safe, Esc cancels', () => {
  const { flow, key } = boot();
  key('ArrowDown'); key('Enter');
  for (const d of ['9', '9', '9', '9']) key('Digit' + d);
  key('Enter');
  assert.strictEqual(flow.screen, 'password');
  assert.ok(/Invalid code/.test(flow.passwordMsg));
  key('Escape');
  assert.strictEqual(flow.screen, 'menu');
});

test('PASSWORD correct code starts that level immediately', () => {
  const { flow, key } = boot();
  key('ArrowDown'); key('Enter');
  key('Digit5'); key('Digit0');       // 50 = ALLIES level 1 (first match)
  key('Enter');
  assert.strictEqual(flow.screen, 'playing');
  assert.strictEqual(flow.faction, 'allies');
  assert.strictEqual(flow.game.level, 0);
});

test('PASSWORD via digit-pad clicks', () => {
  const { flow, click } = boot();
  click(800, 692);                    // PASSWORD button
  assert.strictEqual(flow.screen, 'password');
  click(632, 606);                    // pad '5' (col1,row1 centre-ish)
  click(800, 936);                    // pad '0'
  click(968, 936);                    // pad 'OK'
  assert.strictEqual(flow.screen, 'playing');
});

test('HELP opens from menu with keys, renders every reward, and backs out', () => {
  const b = boot();
  b.key('KeyS'); b.key('ArrowDown'); b.key('Enter');
  assert.equal(b.flow.screen, 'help');
  b.key('Enter', true); assert.equal(b.flow.screen, 'help', 'repeat cannot immediately close help');
  b.render();
  for (const sprite of ['1up', 'bomb', 'fire', 'time', 'pow', 'shield', 'shield2', 'speed', 'score5', 'score10', 'upgrade'])
    assert.ok(b.icons.includes('assets/item-' + sprite + '.png'), sprite + ' icon is shown');
  const text = b.texts.join('|');
  for (const phrase of ['Extra life', 'Diamond bomb', 'Airstrike +1', 'Freeze', 'Power',
    'Shield', 'HQ gate', 'Speed', 'Score +5', 'Score +10', 'Upgrade', '49.5s', 'Space / Ctrl', 'F9'])
    assert.ok(text.includes(phrase), phrase);
  b.key('Escape'); assert.equal(b.flow.screen, 'menu');
  b.key('Space'); assert.equal(b.flow.screen, 'help');
  b.key('Backspace'); assert.equal(b.flow.screen, 'menu');
  b.key('ArrowDown'); b.key('Enter'); assert.equal(b.flow.screen, 'exit', 'EXIT stays reachable');
});

test('HELP mouse entry and BACK return to their origin without advancing a paused run', () => {
  const b = boot();
  b.click(800, 820); assert.equal(b.flow.screen, 'help');
  b.click(800, 1080); assert.equal(b.flow.screen, 'menu');
  b.click(800, 560); b.key('Enter'); b.key('Escape');
  assert.equal(b.flow.screen, 'paused');
  const game = b.flow.game, tick = game.tick;
  game.freezeTimer = 123;
  b.click(800, 750); assert.equal(b.flow.screen, 'help');
  b.render(); b.render();
  assert.equal(game.tick, tick); assert.equal(game.freezeTimer, 123);
  b.click(800, 1080); assert.equal(b.flow.screen, 'paused');
  b.key('Enter'); assert.equal(b.flow.screen, 'help', 'pause selection is preserved');
  b.key('Space'); assert.equal(b.flow.screen, 'paused');
  b.key('Escape'); assert.equal(b.flow.screen, 'playing');
  assert.equal(b.flow.game, game);
});

console.log(`\n${passed} flow tests passed`);
