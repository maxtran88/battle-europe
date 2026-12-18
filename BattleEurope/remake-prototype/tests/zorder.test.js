'use strict';
/* Z-order audit (Max playtest: "some map spots the tank is covered
 * instead of on top"). Anchor-only classification put passable
 * vegetation (anchor 24-52) in the depth-sorted tall pass, so driving
 * into a grove covered the tank with the front palm's canopy;
 * low impassable fences (anchor 19, height 8) were ground-pass,
 * so tanks behind them rendered over the fence; and entity depth
 * from the interpolated position flipped draw order mid-traversal
 * beside tall tiles. Fix: logic.js isTallTile (impassable tall
 * only) + entityDepth (logic cell, stable through a step). */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const L = require('../js/logic.js');
global.window = {};
eval(fs.readFileSync(path.join(__dirname, '..', 'assets', 'data.js'), 'utf8'));
const DATA = global.window.BE_DATA;

let passed = 0;
function test(name, fn) { fn(); passed += 1; console.log('ok -', name); }

test('audit all 20 maps: passable never tall, impassable tall sorted', () => {
  let passableTallAnchor = 0, fences = 0, tall = 0, cells = 0;
  for (const lv of DATA.levels) {
    for (const id of lv.cells) {
      cells += 1;
      const m = lv.tiles[String(id)];
      if (!m) continue;
      if (!m.impassable) {
        assert.strictEqual(L.isTallTile(m), false,
          `passable ${m.file} anchor${m.anchor} must be ground`);
        if (m.anchor > 19) passableTallAnchor += 1;
      } else if (m.anchor > 19 || (m.height || 0) >= 8) {
        assert.strictEqual(L.isTallTile(m), true,
          `impassable ${m.file} anchor${m.anchor} h${m.height} tall`);
        tall += 1;
        if (m.anchor <= 19) fences += 1;
      }
    }
  }
  assert.strictEqual(cells, 20 * 32 * 32);
  assert.ok(passableTallAnchor >= 200,
    `passable palms/bushes audited: ${passableTallAnchor}`);
  assert.ok(fences >= 20, `low fences audited: ${fences}`);
  assert.ok(tall > 1000, `tall overlays audited: ${tall}`);
  console.log(`   cells=${cells} passableTallAnchor=${passableTallAnchor}` +
              ` fences=${fences} tall=${tall}`);
});

test('examples: level-0 cactus stays on the ground pass; fences and houses sort by depth', () => {
  const t = DATA.levels[0].tiles;
  assert.strictEqual(L.isTallTile(t['6']), false);   // cactus anchor44
  assert.strictEqual(L.isTallTile(t['7']), false);   // cactus anchor35
  assert.strictEqual(L.isTallTile(t['2']), false);  // bush anchor24 passable
  assert.strictEqual(L.isTallTile(t['44']), true);  // fence anchor19 h8
  assert.strictEqual(L.isTallTile(t['57']), true);  // house
  assert.strictEqual(L.isTallTile(t['9']), false);  // sand
  assert.strictEqual(L.isTallTile(null), false);
});

test('draw order: tank over own/behind/same-depth, under front tall', () => {
  const tank = { x: 10, y: 10 };
  const d = L.entityDepth(tank);
  assert.ok(d > 10 + 10, 'over own cell tile (palm grove)');
  assert.ok(d > 9 + 10 && d > 10 + 9, 'over tall behind (NW/NE)');
  assert.ok(d > 11 + 9 && d > 9 + 11, 'over same-depth diagonal tall');
  assert.ok(d < 11 + 10 && d < 10 + 11, 'under tall genuinely in front');
});

test('entity depth stable through traversal (no mid-step flip)', () => {
  const ent = { x: 11, y: 10, fromX: 10, fromY: 10,
                moveStartTick: 5, moveDurTicks: 4 };
  const depths = new Set();
  for (let tf = 5; tf <= 9.001; tf += 0.25) {
    const v = L.interpPos(ent, tf);
    assert.ok(v.x >= 10 && v.x <= 11);
    depths.add(L.entityDepth(ent));
  }
  assert.strictEqual(depths.size, 1, 'depth constant while sprite lerps');
  assert.strictEqual([...depths][0], 21.5);
});

test('renderer uses shared classification + logic-cell depth', () => {
  const main = fs.readFileSync(path.join(__dirname, '..', 'js', 'main.js'),
                               'utf8');
  assert.ok(main.includes('L.isTallTile'), 'main.js isTallTile');
  assert.ok(main.includes('L.entityDepth(actor)'), 'player logic depth');
  assert.ok(main.includes('L.entityDepth(e)'), 'enemy logic depth');
  assert.ok(!main.includes('anchor > 19'), 'no anchor-only classification');
  assert.ok(!main.includes('pv.x + pv.y'), 'no interp player depth');
});

console.log(`\n${passed} zorder tests passed`);
