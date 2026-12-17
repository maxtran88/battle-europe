'use strict';
/* Render-math tests (VM headless): node tests/render.test.js
 * Shell monotonic-forward from muzzle + recoil direction/peak/decay,
 * via tools/firing_sim.js sampling frames at 60 fps. */
const assert = require('assert');
const L = require('../js/logic.js');
const { simulate } = require('../tools/firing_sim.js');

let passed = 0;
function test(name, fn) { fn(); passed += 1; console.log('ok -', name); }

for (const heading of [0, 1, 2, 3])
  test(`shell monotonic forward + recoil opposite heading ${heading}`,
       () => simulate(heading, 1));
test('type-2 shell: stronger recoil (11px), same shell motion',
     () => simulate(2, 2));
test('recoil/flash are zero outside their windows', () => {
  assert.strictEqual(L.recoilOffset(2, -5).amount, 0);
  assert.strictEqual(L.recoilOffset(2, L.RECOIL_MS).amount, 0);
  assert.strictEqual(L.muzzleFlash(-1).alpha, 0);
  assert.strictEqual(L.muzzleFlash(80).alpha, 0);
});

console.log(`\n${passed} render tests passed`);
