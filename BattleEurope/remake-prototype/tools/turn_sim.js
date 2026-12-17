'use strict';
// Show the Right-to-Up retarget on an open route.
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const L = require('../js/logic.js');
const { createInputLatch } = require('../js/input.js');
global.window = {};
eval(fs.readFileSync(path.join(__dirname, '..', 'assets', 'data.js'), 'utf8'));
const DATA = global.window.BE_DATA;

const g = L.createGame(DATA, { seed: 42 });
g.spawnTimer = 99999;
const p = g.player;
let cell = null;
outer: for (let y = 4; y < 28; y++) for (let x = 4; x < 28; x++)
  if (L.HEADINGS.every(([dx, dy]) => L.cellPassable(g, x + dx, y + dy, x, y, p, true))) {
    cell = [x, y]; break outer;
  }
assert.ok(cell);
p.x = p.px = p.fromX = cell[0];
p.y = p.py = p.fromY = cell[1];
const [ox, oy] = cell;
const frames = [];
const snap = label => frames.push({
  label, visual: L.visualHeading(p, 1, true),
  heading: p.heading, dx: p.x - ox, dy: p.y - oy,
});
const latch = createInputLatch();
snap('spawn NW');
latch.keyDown('ArrowRight');
L.step(g, latch.consume()); snap('hold Right: NE');
assert.strictEqual(p.heading, 3);
latch.keyDown('ArrowUp');
L.facePlayer(g, 2, g.tick + 0.5);
snap('press Up: NW');
for (let i = 0; i < 6; i++) {
  L.step(g, latch.consume());
  snap(`hold Up tick ${i + 1}`);
}
assert.ok(frames.slice(2).every(f => f.visual === 2), 'face NW immediately');
assert.strictEqual(frames[2].heading, 2);
assert.ok(frames.some(f => f.dx === -1 && f.dy === 0), 'moves NW while held');
assert.equal(frames[2].dy, 0, 'early retarget settles to departure');
console.log('turn sim ok:', frames.map(f =>
  `${f.label} vis${f.visual} d(${f.dx},${f.dy})`).join(' | '));
if (process.argv[2]) fs.writeFileSync(process.argv[2],
  JSON.stringify({ frames }, null, 1));
