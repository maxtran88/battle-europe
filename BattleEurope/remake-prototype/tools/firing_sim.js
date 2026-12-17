'use strict';
/* Headless VM verification of firing visuals (no browser on VM):
 * loads logic + level data, fires the player shell, samples frames at
 * rAF rate (60 fps) and asserts (a) shell screen position projected on
 * the heading axis is monotonic non-decreasing from the muzzle — no
 * backward jerk; (b) recoil offset points opposite the heading, peaks,
 * then decays to exactly 0 by RECOIL_MS; (c) muzzle flash fades out.
 * CLI: node tools/firing_sim.js [out.json]  (writes strip data). */
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const L = require('../js/logic.js');
global.window = {};
eval(fs.readFileSync(path.join(__dirname, '..', 'assets', 'data.js'), 'utf8'));
const DATA = global.window.BE_DATA;

const STEP_X = 54, STEP_Y = 27; // renderer iso step (3x)
const iso = (x, y) => [(x - y) * STEP_X, (x + y) * STEP_Y];
const SCREEN_DIR = [[1, 0.5], [-1, 0.5], [-1, -0.5], [1, -0.5]];

function simulate(heading = 2, type = 1) {
  const g = L.createGame(DATA, { seed: 42 });
  // place player on a clear lane, face heading, fire once
  g.player.x = 20; g.player.y = 16;
  g.player.heading = heading; g.player.targetHeading = heading;
  g.player.turretStep = heading * 2;
  if (type >= 2) g.upgrade = 4;
  L.step(g, { heading: null, fire: true });
  const ev = g.events.find(e => e.kind === 'fire');
  assert.ok(ev && ev.ent === g.player, 'fire event carries firing tank');
  assert.strictEqual(g.shells.length, 1);
  const sh = g.shells[0];
  assert.strictEqual(sh.type, type);
  const spawnTick = sh.spawnTick;
  const [ux, uy] = SCREEN_DIR[heading];
  const ul = Math.hypot(ux, uy), ex = ux / ul, ey = uy / ul;
  const frames = [];
  // sample from fire tick to spawn+8 ticks at 60 fps (tickHz 9.1)
  const tickHz = L.CONFIG.tickHz, fps = 60;
  for (let t = spawnTick; t <= spawnTick + 8; t += tickHz / fps) {
    const v = L.shellVisualPos(sh, t);
    const [sx, sy] = iso(v.x, v.y);
    const ageMs = (t - spawnTick) / tickHz * 1000;
    const rec = L.recoilOffset(heading, ageMs, type);
    const flash = L.muzzleFlash(ageMs, type);
    frames.push({ tick: +t.toFixed(3), ageMs: Math.round(ageMs),
      cellX: +v.x.toFixed(3), cellY: +v.y.toFixed(3), dist: +v.dist.toFixed(3),
      screenX: Math.round(sx), screenY: Math.round(sy - 30),
      forwardPx: +(sx * ex + sy * ey).toFixed(2),
      recoilX: +rec.x.toFixed(2), recoilY: +rec.y.toFixed(2),
      recoilPx: +rec.amount.toFixed(2),
      flashAlpha: +flash.alpha.toFixed(2), flashR: +flash.radius.toFixed(1) });
  }
  // (a) monotonic forward, starts exactly at muzzle
  assert.ok(Math.abs(frames[0].dist - L.MUZZLE_CELLS) < 1e-9,
    'shell appears at muzzle');
  for (let i = 1; i < frames.length; i++) {
    assert.ok(frames[i].forwardPx >= frames[i - 1].forwardPx - 1e-9,
      `no backward jerk at frame ${i}: ${frames[i-1].forwardPx} -> ${frames[i].forwardPx}`);
    assert.ok(frames[i].dist >= frames[i - 1].dist, 'dist monotonic');
  }
  // holds at muzzle during spawn-next-tick delay, then 1 cell/2 ticks
  const atSpawnPlus1 = L.shellVisualPos(sh, spawnTick + 1);
  const atSpawnPlus3 = L.shellVisualPos(sh, spawnTick + 3);
  assert.ok(Math.abs(atSpawnPlus1.dist - L.MUZZLE_CELLS) < 1e-9);
  assert.ok(Math.abs(atSpawnPlus3.dist - (L.MUZZLE_CELLS + 1)) < 1e-9,
    '1 cell per 2 ticks after spawn delay');
  // (b) recoil: opposite heading, peaks, decays to 0
  let peak = 0, peakAge = 0;
  for (let age = 0; age <= 400; age += 5) {
    const r = L.recoilOffset(heading, age, type);
    assert.ok(r.x * ex + r.y * ey <= 1e-9, 'recoil opposite heading');
    if (r.amount > peak) { peak = r.amount; peakAge = age; }
  }
  assert.strictEqual(peak, type >= 2 ? 11 : 8, 'recoil peak px');
  assert.ok(peakAge >= 30 && peakAge <= 45, 'fast attack ~35ms');
  assert.strictEqual(L.recoilOffset(heading, L.RECOIL_MS, type).amount, 0);
  assert.strictEqual(L.recoilOffset(heading, 1000, type).amount, 0);
  let prev = peak;
  for (let age = 40; age <= L.RECOIL_MS; age += 10) {
    const a = L.recoilOffset(heading, age, type).amount;
    assert.ok(a <= prev + 1e-9, 'recoil recovery monotonic');
    prev = a;
  }
  // (c) flash present early, gone by 80ms
  assert.ok(L.muzzleFlash(10, type).alpha > 0.5);
  assert.strictEqual(L.muzzleFlash(80, type).alpha, 0);
  return { heading, type, spawnTick, frames,
           peakRecoilPx: peak, peakAgeMs: peakAge };
}

if (require.main === module) {
  const runs = [simulate(2, 1), simulate(2, 2),
                simulate(0, 1), simulate(1, 1), simulate(3, 1)];
  for (const r of runs)
    console.log(`heading ${r.heading} type ${r.type}: ${r.frames.length} frames, ` +
      `forward ${r.frames[0].forwardPx} -> ${r.frames.at(-1).forwardPx}px monotonic, ` +
      `recoil peak ${r.peakRecoilPx}px @${r.peakAgeMs}ms -> 0 @${L.RECOIL_MS}ms`);
  console.log('VM firing sim: all assertions passed');
  const out = process.argv[2];
  if (out) fs.writeFileSync(out, JSON.stringify(runs[0], null, 1));
}
module.exports = { simulate };
