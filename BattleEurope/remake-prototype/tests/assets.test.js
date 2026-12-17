'use strict';
/* Asset/layout invariants for all 20 maps: every level has 1024 cells
 * and a 256-entry BLD table, metadata exists for every used tile plus
 * its iterated BLD-transform closure, every tile sprite is exactly 36
 * native px wide (overlay spans share their column, no striped
 * stretching) with a ground colour + anchor, and baked PNG dimensions
 * match manifest x3. Backward compat: level0 === levels[0] (deep) and
 * manifest.tiles === levels[0].tiles (deep).
 * Known anomaly: map 9 cell (0,21) is tile 0, whose IDX entry is out
 * of range on every map (tile 0 / BLD 0 = no-transform sentinel), so
 * it is the one used tile with no metadata.
 * Run: node tests/assets.test.js */
const fs = require('fs');
const path = require('path');
global.window = {};
require('../assets/data.js');
const DATA = window.BE_DATA;
const m = DATA.manifest;
let n = 0;
function ok(cond, msg) { if (!cond) throw new Error(msg); n++; }
const pngSize = {};
function bakedOk(meta) {
  if (!pngSize[meta.file]) {
    const buf = fs.readFileSync(path.join(__dirname, '..', 'assets',
                                          meta.file));
    pngSize[meta.file] = [buf.readUInt32BE(16), buf.readUInt32BE(20)];
  }
  const [w, h] = pngSize[meta.file];
  return w === meta.w * 3 && h === meta.h * 3;
}

ok(Array.isArray(DATA.levels) && DATA.levels.length === 20, '20 levels');
ok(JSON.stringify(DATA.level0) === JSON.stringify(DATA.levels[0]),
   'level0 is levels[0]');
ok(JSON.stringify(m.tiles) === JSON.stringify(DATA.levels[0].tiles),
   'manifest.tiles is levels[0].tiles');

DATA.levels.forEach((level, map) => {
  ok(Array.isArray(level.cells) && level.cells.length === 1024,
     `map ${map} 1024 cells`);
  ok(level.cells.every(c => Number.isInteger(c) && c >= 0 && c <= 255),
     `map ${map} cell tile ids`);
  ok(Array.isArray(level.bld) && level.bld.length === 256 &&
     level.bld.every(b => Number.isInteger(b) && b >= 0 && b <= 255),
     `map ${map} bld[256]`);

  // Used tiles + iterated BLD closure (0 = no transform). Original
  // reads bld[tile-1] (DS:eb86+tile, table at eb87) — bld[tile] gave
  // walls the next wall's damaged sprite (perpendicular chunk).
  const needed = new Set(level.cells);
  const stack = [...needed];
  while (stack.length) {
    const t = stack.pop();
    const target = t > 0 ? level.bld[t - 1] : 0;
    if (target && !needed.has(target)) { needed.add(target); stack.push(target); }
  }
  for (const id of [...needed].sort((a, b) => a - b)) {
    const t = level.tiles[String(id)];
    if (map === 9 && id === 0) {  // known decode failure, see header
      ok(t === undefined, 'map 9 tile 0 has no metadata (known failure)');
      continue;
    }
    ok(t, `map ${map} tile ${id} metadata`);
    ok(t.w === 36, `map ${map} tile ${id} width ${t.w} != 36`);
    ok(/^#[0-9a-f]{6}$/.test(t.ground || ''),
       `map ${map} tile ${id} ground`);
    ok(t.anchor >= t.h - 1, `map ${map} tile ${id} anchor`);
    ok(Number.isInteger(t.sprite) && t.sprite >= 0 && t.sprite < 912,
       `map ${map} tile ${id} sprite`);
    ok(typeof t.impassable === 'boolean' &&
       t.height === t.class * 8 && t.class >= 0 && t.class <= 7,
       `map ${map} tile ${id} info`);
    ok(t.bld === (id > 0 ? level.bld[id - 1] : 0),
       `map ${map} tile ${id} bld is bld[tile-1]`);
    ok(bakedOk(t), `map ${map} tile ${id} baked size`);
  }
  // No metadata beyond the needed set.
  ok(Object.keys(level.tiles).length ===
     needed.size - (map === 9 && needed.has(0) ? 1 : 0),
     `map ${map} tile metadata count`);
});
ok(DATA.levels[9].cells.filter(c => c === 0).length === 1 &&
   DATA.levels[9].cells[21 * 32] === 0, 'map 9 single tile-0 cell at (0,21)');

/* Tank sprites: barrel overlay spans share their hull column, so no
 * baked stripe columns in front of the hull (Max playtest). Decode
 * the PNG (zlib + unfilter, RGBA8) and assert no fully transparent
 * native column sits between opaque columns, widths are consistent
 * across the 4 headings of a group, and baked size matches. */
const zlib = require('zlib');
function pngAlphaColumns(meta) {
  const buf = fs.readFileSync(path.join(__dirname, '..', 'assets',
                                        meta.file));
  let off = 8, w = 0, h = 0; const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off), type = buf.toString('ascii',
                                                           off + 4, off + 8);
    if (type === 'IHDR') { w = buf.readUInt32BE(off + 8);
                           h = buf.readUInt32BE(off + 12); }
    if (type === 'IDAT') idat.push(buf.subarray(off + 8, off + 8 + len));
    off += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = w * 4, px = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], row = raw.subarray(
      y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let i = 0; i < stride; i++) {
      const a = i >= 4 ? px[y * stride + i - 4] : 0;
      const b = y > 0 ? px[(y - 1) * stride + i] : 0;
      const c = i >= 4 && y > 0 ? px[(y - 1) * stride + i - 4] : 0;
      let v = row[i];
      if (f === 1) v += a; else if (f === 2) v += b;
      else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) {
        const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b),
              pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      px[y * stride + i] = v & 0xff;
    }
  }
  const cols = [];
  for (let nx = 0; nx < meta.w; nx++) { // native cols, baked x3
    let opaque = false;
    for (let y = 0; y < h && !opaque; y++)
      opaque = px[y * stride + (nx * 3 + 1) * 4 + 3] > 0;
    cols.push(opaque);
  }
  return cols;
}
for (const [name, set] of Object.entries(m.tanks)) {
  const widths = set.map(t => t.w);
  ok(Math.max(...widths) - Math.min(...widths) <= 2,
     `${name} heading widths consistent ${widths}`);
  set.forEach((t, heading) => {
    ok(t.w >= 20 && t.h >= 15, `${name}-${heading} tank sprite size`);
    ok(bakedOk(t), `${name}-${heading} baked size`);
    const cols = pngAlphaColumns(t);
    const first = cols.indexOf(true), last = cols.lastIndexOf(true);
    ok(first >= 0 && cols.slice(first, last + 1).every(Boolean),
       `${name}-${heading} no transparent stripe/gap columns`);
  });
}
for (const name of ['1up', 'bomb', 'fire', 'time', 'pow', 'shield',
                    'shield2', 'speed', 'score5', 'score10', 'upgrade',
                    'gate']) {
  const t = m.items[name];
  ok(t && t.w >= 20 && t.h >= 10, `item ${name} sprite`);
  ok(bakedOk(t), `item ${name} baked size`);
}
ok(m.items.gate.file === m.items.shield2.file, 'gate reuses shield2 file');
console.log(n + ' asset checks passed');
