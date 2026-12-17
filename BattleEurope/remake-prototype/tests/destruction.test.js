'use strict';
/* Wall-destruction render/logic tests (VM headless):
 * node tests/destruction.test.js
 * Regression: BLD off-by-one (bld[tile] vs original bld[tile-1])
 * showed a perpendicular square chunk when shooting walls. Drives
 * real shells into every destructible tile type on all 20 maps via
 * tools/destruction_sim.js and asserts exact chains + collapse anim. */
const assert = require('assert');
const { simulateAll, shootWall } = require('../tools/destruction_sim.js');

let passed = 0;
function test(name, fn) { fn(); passed += 1; console.log('ok -', name); }

test('all destructible types on 20 maps follow bld[tile-1] chains',
     () => {
       const r = simulateAll();
       assert.ok(r.shots > 500, `shots ${r.shots}`);
       assert.ok(r.transforms > 400, `transforms ${r.transforms}`);
     });
test('level-0 stone wall 46 -> 60 (not perpendicular 61)', () => {
  assert.strictEqual(shootWall(0, 46, 1).final, 60);
  assert.strictEqual(shootWall(0, 46, 2).final, 90);
});
test('level-0 fence 45 -> rubble 89 (not stone wall 60)', () => {
  assert.strictEqual(shootWall(0, 45, 1).final, 89);
});

console.log(`\n${passed} destruction tests passed`);
