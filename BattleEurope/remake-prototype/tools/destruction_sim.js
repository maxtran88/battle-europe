'use strict';
/* Headless VM verification of wall destruction (no browser on VM).
 * Max playtest: shooting a wall showed a perpendicular square chunk
 * before it collapsed. Root cause: BLD indexing — the original reads
 * bld[tile-1] (DS:eb86+tile, table loaded at eb87, code 0x544b), the
 * prototype read bld[tile], so each wall took the NEXT wall's damaged
 * sprite. This sim drives a real player shell into every destructible
 * tile type used on all 20 maps (type-1, plus type-2 multi-step) and
 * asserts the cell follows the exact bld[tile-1] chain, every
 * intermediate state has sprite metadata, a terrain event fires with
 * from/to, and the render-only collapseAnim sinks/fades monotonic.
 * CLI: node tools/destruction_sim.js [out.json] (writes strip data). */
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const L = require('../js/logic.js');
global.window = {};
eval(fs.readFileSync(path.join(__dirname, '..', 'assets', 'data.js'), 'utf8'));
const DATA = global.window.BE_DATA;

/* Expected final tile after `times` BLD steps (original 0x541c):
 * class<=4 transforms via bld[tile-1], repeated up to shell-type
 * times while the result is impassable-class. */
function expectedChain(level, start, times) {
  const chain = [start];
  let cur = start;
  for (let i = 0; i < times; i++) {
    const t = level.tiles[String(cur)];
    if (!t || t.class > 4) break;
    const next = cur > 0 ? level.bld[cur - 1] : 0;
    if (!next || next === cur) break;
    chain.push(next);
    cur = next;
    const nt = level.tiles[String(cur)];
    if (!nt || !nt.impassable) break;
  }
  return chain;
}

/* Fire one player shell east (heading 0 = +x) into a target cell
 * holding `tileId` on map `mapIndex`; return observed frames. */
function shootWall(mapIndex, tileId, type = 1) {
  const g = L.createGame(DATA, { faction: 'allies', level: mapIndex,
                                 seed: 7 });
  g.spawnTimer = 99999; g.enemies = [];
  const flat = Object.keys(g.tiles).map(Number)
    .find(id => g.tiles[String(id)].height < 8);
  for (let y = 10; y <= 12; y++)
    for (let x = 10; x <= 16; x++) g.cells[y * 32 + x] = flat;
  g.cells[11 * 32 + 14] = tileId;
  Object.assign(g.player, { x: 11, y: 11, fromX: 11, fromY: 11,
    heading: 0, targetHeading: 0, turretStep: 0, moveTimer: 99,
    fireTimer: 0, shieldTimer: 99 });
  if (type >= 2) g.upgrade = 4; // type-2 shell (rules §5)
  const frames = [];
  let terrainEvent = null;
  for (let tick = 0; tick < 16; tick++) {
    L.step(g, { heading: null, fire: tick === 0 });
    const ev = g.events.find(e => e.kind === 'terrain');
    if (ev) terrainEvent = ev;
    frames.push({ tick: g.tick, cell: g.cells[11 * 32 + 14],
                  fx: g.effects.map(f => f.kind + f.t),
                  shells: g.shells.length });
    if (terrainEvent && tick > 8) break;
  }
  return { g, frames, terrainEvent,
           final: g.cells[11 * 32 + 14] };
}

function simulateAll() {
  let shots = 0, transforms = 0;
  const perMap = [];
  DATA.levels.forEach((level, mapIndex) => {
    const types = [...new Set(level.cells)].sort((a, b) => a - b)
      .filter(id => {
        const t = level.tiles[String(id)];
        return t && t.height >= 8 && t.class <= 4;
      });
    for (const tileId of types) {
      for (const type of [1, 2]) {
        const chain = expectedChain(level, tileId, type);
        const { frames, terrainEvent, final } =
          shootWall(mapIndex, tileId, type);
        shots++;
        assert.strictEqual(final, chain[chain.length - 1],
          `map ${mapIndex} tile ${tileId} type ${type}: ` +
          `expected chain ${chain.join('->')}, got final ${final} ` +
          `(bld[tile] glitch would give ${level.bld[tileId]})`);
        // no frame ever shows a tile outside the expected chain
        for (const f of frames)
          assert.ok(chain.includes(f.cell),
            `map ${mapIndex} tile ${tileId}: frame cell ${f.cell} ` +
            `not in chain ${chain.join('->')}`);
        // every intermediate state renderable
        for (const id of chain)
          assert.ok(level.tiles[String(id)],
            `map ${mapIndex} chain tile ${id} has sprite metadata`);
        if (chain.length > 1) {
          transforms++;
          assert.ok(terrainEvent &&
                    terrainEvent.from === tileId &&
                    terrainEvent.to === final,
            `map ${mapIndex} tile ${tileId}: terrain event from/to`);
          assert.ok(frames.some(f => f.fx.some(s =>
                      s.startsWith('explosion'))),
            `map ${mapIndex} tile ${tileId}: impact explosion fx`);
        }
      }
    }
    perMap.push({ map: mapIndex, types: types.length });
  });
  // collapse animation: old sprite fades + sinks monotonic, dust
  // expands/fades, fully done by COLLAPSE_MS
  let prevAlpha = 1, prevSink = 0, prevDustR = 0;
  for (let age = 0; age < L.COLLAPSE_MS; age += 10) {
    const a = L.collapseAnim(age);
    assert.ok(a.active && a.oldAlpha <= prevAlpha &&
              a.sinkPx >= prevSink && a.dustRadius >= prevDustR,
              `collapse monotonic at ${age}ms`);
    prevAlpha = a.oldAlpha; prevSink = a.sinkPx; prevDustR = a.dustRadius;
  }
  assert.strictEqual(L.collapseAnim(L.COLLAPSE_MS).active, false);
  assert.strictEqual(L.collapseAnim(-1).active, false);
  // headline regression cases (level 0 walls/fence/house)
  const cases = [[45, 89], [46, 60], [47, 61], [52, 66], [53, 67],
                 [57, 71], [58, 72], [59, 73]];
  for (const [tileId, want] of cases) {
    const { final } = shootWall(0, tileId, 1);
    assert.strictEqual(final, want,
      `level0 tile ${tileId} -> ${want}, got ${final}`);
  }
  return { shots, transforms, perMap };
}

if (require.main === module) {
  const r = simulateAll();
  console.log(`destruction sim: ${r.shots} shell shots into every ` +
    `destructible tile type on 20 maps (type-1 + type-2), ` +
    `${r.transforms} transforms, all follow bld[tile-1] chains, ` +
    `no glitch frame, collapseAnim monotonic`);
  console.log('VM destruction sim: all assertions passed');
  const out = process.argv[2];
  if (out) {
    // strip data: level-0 stone wall 46 -> 60 -> 90 over two hits
    const strip = { tile: 46, chain: [46, 60, 90],
      metas: [46, 60, 90].map(id => DATA.levels[0].tiles[String(id)]),
      collapse: [0, 75, 150, 225, 300].map(ageMs =>
        ({ ageMs, ...L.collapseAnim(ageMs) })) };
    fs.writeFileSync(out, JSON.stringify(strip, null, 1));
  }
}
module.exports = { simulateAll, shootWall, expectedChain };
