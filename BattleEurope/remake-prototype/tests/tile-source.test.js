'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const L = require('../js/logic.js');
global.window = {};
require('../assets/data.js');
const DATA = window.BE_DATA;

const original = name => fs.readFileSync(path.join(
  __dirname, '../../../reverse-engineering/extracted', name));
const mapBytes = original('LAYMAP');
const idx = original('LAYMAP.IDX');
const adj = original('LAYMAP.ADJ');
const inf = original('LAYMAP.INF');
const pat = original('LAYMAP.PAT');
const bld = original('LAYMAP.BLD');
const cactus = new Set([93, 94, 95]);

function spriteGeometry(sprite) {
  const index = 2 + sprite * 4;
  const record = pat.subarray(pat.readUInt32LE(index), pat.readUInt32LE(index + 4));
  // The first span points to the pixel data, relative to its descriptor
  // and top row. A zero after a descriptor advances to the next column.
  let pos = record[0] === 0 ? 1 : 0;
  const end = pos + record.readUInt16LE(pos + 1) + record[pos + 3];
  let top = Infinity, bottom = 0;
  while (pos + 4 <= Math.min(end, record.length)) {
    const spanBottom = record[pos];
    if (spanBottom <= 70) {
      top = Math.min(top, record[pos + 3]);
      bottom = Math.max(bottom, spanBottom);
    }
    pos += 4;
    if (pos < end && record[pos] === 0) pos++;
  }
  return { anchor: 59 - top, h: bottom - top };
}

assert.equal(DATA.levels.length, 20);
assert.equal(mapBytes.length, 20 * 1024);
assert.equal(idx.length, 20 * 256 * 2);
assert.equal(adj.length, 1024 * 2);
assert.ok(adj.every(b => b === 0), 'the sole supplied ADJ block is all zero');
assert.equal(pat.readUInt16LE(0), 912);

const sprites = new Set();
const cactusCells = new Map();
let entries = 0;
for (const [map, level] of DATA.levels.entries()) {
  assert.deepEqual(level.cells, [...mapBytes.subarray(map * 1024, (map + 1) * 1024)]);
  assert.deepEqual(level.bld, [...bld.subarray(map * 256, (map + 1) * 256)]);
  for (const [id, t] of Object.entries(level.tiles)) {
    const sprite = idx.readUInt16LE((map * 256 + Number(id)) * 2);
    const label = `map ${map}, tile ${id}, sprite ${sprite}`;
    const info = inf[sprite];
    const { anchor, h } = spriteGeometry(sprite);
    assert.equal(t.sprite, sprite, label);
    assert.equal(t.impassable, Boolean(info & 8), label);
    assert.equal(t.height, (info & 7) * 8, label);
    assert.equal(t.class, info & 7, label);
    assert.equal(t.anchor, anchor, label);
    assert.equal(t.h, h, label);
    assert.equal(L.isTallTile(t), Boolean(info & 8) && (anchor > 19 || (info & 7) !== 0), label);
    sprites.add(sprite);
    entries++;
  }
  for (const [cell, id] of level.cells.entries()) {
    const t = level.tiles[id];
    if (!t) {
      assert.deepEqual([map, cell, id, idx.readUInt16LE(map * 512)], [9, 672, 0, 7118]);
    } else if (cactus.has(t.sprite)) {
      assert.equal(inf[t.sprite], 0, 'original cactus is passable at height zero');
      assert.equal(t.bld, 0, `no BLD replacement for cactus ${t.sprite}`);
      cactusCells.set(t.sprite, (cactusCells.get(t.sprite) || 0) + 1);
    }
  }
}
assert.equal(sprites.size, 649);
assert.equal(entries, 2306);
assert.deepEqual(cactusCells, new Map([[93, 15], [94, 22], [95, 1]]));
console.log(`Tile source audit: ${sprites.size} sprites, ${entries} metadata entries, ${mapBytes.length} cells`);

const tested = new Set();
for (let level = 0; level < 3; level++) {
  const map = DATA.levels[level];
  for (const [cell, id] of map.cells.entries()) {
    const sprite = map.tiles[id]?.sprite;
    if (!cactus.has(sprite) || tested.has(sprite)) continue;
    const g = L.createGame(DATA, { level });
    g.spawnTimer = 99999;
    const cx = cell % 32, cy = cell >> 5;
    for (const [heading, [dx, dy]] of L.HEADINGS.entries()) {
      const x = cx - dx, y = cy - dy;
      const p = g.player;
      if (!L.cellPassable(g, x, y, x, y, p)) continue;
      Object.assign(p, { x, y, px: x, py: y, heading,
                         shieldTimer: 100 });
      for (const owner of ['player', 'enemy']) {
        g.shells = [{ x, y, heading, owner, timer: 1, type: 1 }];
        L.step(g);
        assert.ok(g.shells.some(s => s.owner === owner && s.x === cx && s.y === cy),
                  `${owner} shell crosses height-zero cactus ${sprite}`);
        assert.equal(g.cells[cell], id, 'shells leave cactus intact');
      }
      g.shells = [];
      L.step(g, { heading });
      assert.deepEqual([p.x, p.y], [cx, cy], `player enters cactus ${sprite}`);
      assert.equal(g.cells[cell], id, 'reservation alone does not crush cactus');
      L.facePlayer(g, (heading + 2) % 4, g.tick + 0.25);
      L.step(g);
      assert.equal(g.cells[cell], id, 'a reversal before entry leaves the cactus standing');
      L.step(g, { heading });
      assert.deepEqual([p.x, p.y], [cx, cy], 'player can re-enter the cactus cell');
      for (let i = 0; i < g.cfg.playerMoveTicks; i++) L.step(g);
      assert.equal(g.tiles[g.cells[cell]].sprite, 82, 'player arrival clears cactus to sand');
      assert.equal(g.tiles[g.cells[cell]].ground, map.tiles[id].ground, 'sand matches cactus ground');

      g.cells[cell] = id;
      p.alive = false;
      const enemy = { x, y, px: x, py: y, heading, cls: 0, hp: 1,
                      aiState: 'move', aiTimer: 0, fireTimer: 40 };
      g.enemies.push(enemy);
      L.step(g);
      assert.deepEqual([enemy.x, enemy.y], [cx, cy], `enemy enters cactus ${sprite}`);
      assert.equal(g.cells[cell], id, 'enemy reservation alone does not crush cactus');
      for (let i = 0; i < g.cfg.enemyMoveTicks; i++) L.step(g);
      assert.equal(g.tiles[g.cells[cell]].sprite, 82, 'enemy arrival clears cactus to sand');
      tested.add(sprite);
      break;
    }
    if (tested.size === 3) break;
  }
}
assert.deepEqual(tested, cactus);
console.log('All 3 cacti survive shells and are cleared by player/enemy arrival');
