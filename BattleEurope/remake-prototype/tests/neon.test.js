'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const boot = require('./browser-harness');

function start(side, mode, theme) {
  const math = Object.create(Math);
  math.random = () => .271828;
  const b = boot({ globals: { Math: math } });
  assert.equal(b.flow.theme, 'classic');
  if (theme !== 'classic') b.tap('KeyT');
  if (theme === 'neon') b.tap('KeyT');
  assert.equal(b.flow.theme, theme);
  if (mode === 'multi') b.tap('ArrowDown');
  b.tap('Enter');
  b.tap('Enter');
  if (side === 'german') b.tap('ArrowRight');
  b.tap('Enter');
  if (mode === 'multi') {
    b.tap('Space');
    b.tap('Enter');
  }
  b.frames(2);
  assert.equal(b.flow.screen, 'playing');
  return b;
}

test('shared menu theme toggle works by mouse and keyboard and ignores repeat', () => {
  const b = boot();
  b.click(1275, 77);
  assert.equal(b.flow.theme, 'hd');
  b.click(1275, 77);
  assert.equal(b.flow.theme, 'neon');
  b.down('KeyT', { repeat: true });
  assert.equal(b.flow.theme, 'neon');
  b.tap('KeyT');
  assert.equal(b.flow.theme, 'classic');
});

for (const side of ['allies', 'german']) for (const mode of ['single', 'multi']) {
  test(`level 1 theme parity, ${side} ${mode}`, () => {
    const classic = start(side, mode, 'classic');
    const neon = start(side, mode, 'neon');
    const hd = start(side, mode, 'hd');
    const games = [classic, hd, neon];
    const snapshot = b => JSON.stringify(b.flow.game);
    assert.equal(neon.flow.game.mapIndex, side === 'allies' ? 0 : 19);
    assert.equal(snapshot(hd), snapshot(classic));
    assert.equal(snapshot(neon), snapshot(classic));

    const color = side === 'allies' ? 'azure' : 'crimson';
    const paintedPlayers = neon.draws.filter(d => d.file.startsWith(`neon/${color}_tier1_`));
    const classicPlayers = classic.draws.filter(d => d.file.startsWith(
      side === 'allies' ? 'tank-playerAllies-' : 'tank-playerGerman-'));
    assert.equal(paintedPlayers.length, mode === 'single' ? 1 : 2);
    for (const [i, draw] of paintedPlayers.entries()) {
      const original = classicPlayers[i];
      const skin = neon.evaluate(`BE_NEON.players[faction][0].find(sprite => sprite.file === '${draw.file}')`);
      assert.ok(Math.abs(draw.x + draw.w / 2 - original.x - original.w / 2) < 1e-9, 'same lateral anchor');
      assert.ok(Math.abs(draw.y + skin.anchor * 3 - original.y - original.h) < 1e-9, 'same tread baseline');
    }
    const core = neon.draws.filter(d => d.file === `neon/core_${color}.png`).sort((a,b) => a.x-b.x);
    assert.equal(core.length, 2);
    assert.equal(core[0].x + core[0].w, core[1].x);
    assert.equal(core[0].y, core[1].y);

    for (const b of games) {
      b.evaluate("game.items.push({kind:'upgrade',x:game.players[0].x,y:game.players[0].y,t:100})");
      b.frames(2, 70);
      assert.equal(b.flow.game.players[0].upgrade, 1);
    }
    for (const [i, key] of ['KeyW','KeyD','KeyS','KeyA'].entries()) {
      for (const b of games) {
        b.down(key);
        b.tap('Space');
        if (mode === 'multi') {
          b.tap(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'][i]);
          b.tap('Enter');
        }
      }
      for (let frame = 0; frame < 24; frame++) {
        for (const b of games) b.frames(1, 60);
        assert.equal(snapshot(hd), snapshot(classic));
        assert.equal(snapshot(neon), snapshot(classic));
      }
      for (const b of games) b.up(key);
    }
    assert.ok(neon.entries().some(e => e.type === 'item'));
    assert.ok(neon.flow.game.enemies.length > 0, 'trace reached live enemy AI');
    neon.evaluate("game.phase='won'");
    neon.frames(2, 70);
    neon.tap('Enter');
    neon.tap('Enter');
    neon.frames();
    assert.equal(neon.flow.game.level, 1);
    const playerArt = neon.evaluate('BE_NEON.players[faction][game.players[0].upgrade][game.players[0].heading].file');
    assert.ok(neon.draws.some(d => d.file === playerArt), 'next level keeps the Neon theme');
  });
}

test('every mapped asset exists and every copied asset is mapped', () => {
  const b = boot();
  const mapped = b.evaluate("Object.keys(images).filter(file => file.startsWith('neon/')).sort().join(' ')");
  const copied = fs.readdirSync(path.join(__dirname, '../assets/neon')).sort().map(name => 'neon/' + name);
  assert.deepEqual(mapped.split(' '), copied);
});

test('Muse tanks match Classic draw sizes, tread anchors and heading-specific muzzles', () => {
  const headings = ['se', 'sw', 'nw', 'ne'];
  const classic = boot().data.manifest;
  function checkSprite(sprite, slot, file) {
    assert.equal(sprite.file, 'neon/muse-' + file + '.png');
    assert.deepEqual([sprite.w, sprite.h, sprite.anchor], [slot.w, slot.h, slot.h]);
    const png = fs.readFileSync(path.join(__dirname, '../assets', sprite.file));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [slot.w * 3, slot.h * 3]);
    assert.equal(png[25], 6, 'PNG stores alpha');
  }
  for (const [side, color, enemyColor] of [['allies','azure','crimson'], ['german','crimson','azure']]) {
    const b = start(side, 'single', 'neon');
    for (let tier = 1; tier <= 4; tier++) for (const [heading, direction] of headings.entries()) {
      if (tier < 4 && heading < 2) continue;
      const actor = `{upgrade:${tier}}`;
      const sprite = b.evaluate(`neonVehicle(${actor}, ${heading}, true)`);
      const original = classic.playerTiers[side][tier][heading];
      checkSprite(sprite, original, `${color}-tier${tier+1}-${direction}`);
      checkMuzzle(b, actor, heading, 'player', sprite);
    }
    for (const cls of [2,3,4]) for (const [heading, direction] of headings.entries()) {
      const actor = `{cls:${cls}}`;
      const sprite = b.evaluate(`neonVehicle(${actor}, ${heading}, false)`);
      checkSprite(sprite, classic.tanks['enemy'+cls][heading], `${enemyColor}-enemy${cls}-${direction}`);
      checkMuzzle(b, actor, heading, 'enemy', sprite);
    }
    b.evaluate('level = 4; startGame()');
    assert.equal(b.evaluate("neonVehicle({upgrade:4}, 2, true).file"), `neon/muse-${color}-tier5-nw.png`);
    assert.equal(b.evaluate("neonVehicle({cls:1}, 2, false).file"), `neon/${enemyColor}_enemy2_nw.png`);
    assert.equal(b.evaluate("neonVehicle({cls:2}, 2, false).file"), `neon/muse-${enemyColor}-enemy2-nw.png`);
  }
});

function checkMuzzle(b, actor, heading, owner, meta) {
  const tip = b.evaluate(`tankMuzzle(${actor}, ${heading}, '${owner}')`);
  assert.ok(Math.abs(tip.x - (meta.muzzle[0] * 3 - meta.w * 1.5)) < 1e-9);
  assert.ok(Math.abs(tip.y - (27 + (meta.muzzle[1] - meta.h) * 3)) < 1e-9);
}

test('Muse shore trees and rewards use the original slot sizes', () => {
  const b = boot();
  const patIds = [336,337,338,339,340,342];
  for (const id of patIds) {
    const slot = [0,19].flatMap(map => Object.values(b.data.levels[map].tiles)).find(tile => tile.sprite === id);
    const sprite = b.evaluate(`BE_NEON.sprites[${id}]`);
    assert.equal(sprite.file, 'neon/muse-' + slot.file);
    assert.deepEqual([sprite.w, sprite.h, sprite.left, sprite.anchor], [slot.w, slot.h, slot.w / 2, slot.anchor]);
    const png = fs.readFileSync(path.join(__dirname, '../assets', sprite.file));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20), png[25]], [slot.w * 3, slot.h * 3, 6]);
  }
  for (const kind of ['score5','score10']) {
    const slot = b.data.manifest.items[kind];
    const sprite = b.evaluate(`BE_NEON.sprites['item-${kind}.png']`);
    assert.equal(sprite.file, 'neon/muse-' + slot.file);
    assert.deepEqual([sprite.w,sprite.h,sprite.anchor], [slot.w,slot.h,slot.h]);
  }
});

test('opening-map standing and damaged tree slots use the specified transparent redraws', () => {
  const b = boot();
  const tilesByPat = new Map([0,19].flatMap(map => Object.values(b.data.levels[map].tiles))
    .map(tile => [tile.sprite, tile]));
  const slots = [
    [336,108,126,54,126], [337,108,123,54,123], [338,108,126,54,126],
    [339,108,114,54,114], [340,108,117,54,117], [342,108,108,54,108],
    [344,90,117,45,113.49], [346,90,117,45,113.49],
    [752,90,117,45,113.49], [753,90,117,45,113.49],
    [754,96,132,45.6,129.36], [755,96,132,45.6,129.36],
    [756,108,123,54,123], [757,108,99,54,99],
  ];
  for (const [id, width, height, anchorX, anchorY] of slots) {
    const sprite = b.evaluate(`BE_NEON.sprites[${id}]`);
    const filename = 'neon/muse-' + tilesByPat.get(id).file;
    assert.equal(sprite.file, filename);
    assert.deepEqual([sprite.w * 3, sprite.h * 3], [width, height], filename);
    assert.ok(Math.abs(sprite.left * 3 - anchorX) < 1e-9, filename);
    assert.ok(Math.abs(sprite.anchor * 3 - anchorY) < 1e-9, filename);
    const png = fs.readFileSync(path.join(__dirname, '../assets', filename));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20), png[25]], [width, height, 6], filename);
  }
});

for (const side of ['allies', 'german']) for (const mode of ['single', 'multi']) {
  test(`all 20 levels preserve seeded gameplay state across all themes in ${side} ${mode}`, () => {
    const classic = start(side, mode, 'classic');
    const neon = start(side, mode, 'neon');
    const hd = start(side, mode, 'hd');
    const games = [classic, hd, neon];
    const snapshot = b => JSON.stringify(b.flow.game);
    const { sprites, cores } = neon.evaluate('BE_NEON');
    for (let level = 0; level < 20; level++) {
      const context = `level ${level + 1}`;
      for (const b of games) {
        b.evaluate(`level = ${level}; startGame()`);
        b.frames();
      }
      assert.equal(neon.flow.game.mapIndex, side === 'allies' ? level : 19 - level, context);
      assert.equal(snapshot(hd), snapshot(classic), context);
      assert.equal(snapshot(neon), snapshot(classic), context);
      const artBySlot = new Map(Object.values(classic.flow.game.tiles).map(tile => [
        tile.file, (cores[side][tile.sprite] || sprites[tile.sprite] || tile).file,
      ]));
      const expected = classic.draws.filter(draw => artBySlot.has(draw.file))
        .map(draw => artBySlot.get(draw.file)).sort();
      const terrainFiles = new Set(artBySlot.values());
      const actual = neon.draws.map(draw => draw.file).filter(file => terrainFiles.has(file)).sort();
      assert.deepEqual(actual, expected, `terrain replacements and fallbacks: ${context}`);
      for (const key of ['KeyW', 'KeyD', 'KeyS', 'KeyA']) {
        for (const b of games) {
          b.down(key);
          b.tap('Space');
          if (mode === 'multi') b.tap('Enter');
        }
        for (let frame = 0; frame < 16; frame++) {
          for (const b of games) b.frames(1, 100);
          assert.equal(snapshot(hd), snapshot(classic), context);
          assert.equal(snapshot(neon), snapshot(classic), context);
        }
        for (const b of games) b.up(key);
      }
    }
  });
}

test('supplementary PAT art keeps Classic draw rectangles and terrain anchors', () => {
  const b = boot();
  const sprites = b.evaluate('BE_NEON.sprites');
  const slots = new Map(b.data.levels.flatMap(level => Object.values(level.tiles))
    .map(tile => [tile.sprite, tile]));
  const remapped = Object.entries(sprites).filter(([, sprite]) => sprite.file.startsWith('neon/gatz-'));
  assert.ok(remapped.length > 150);
  for (const [id, sprite] of remapped) {
    const slot = slots.get(Number(id));
    assert.deepEqual([sprite.w, sprite.h, sprite.left], [slot.w, slot.h, slot.w / 2], slot.file);
    assert.ok(Math.abs(sprite.anchor - slot.anchor) < 1e-9, slot.file);
  }
  assert.equal(sprites[242].file, 'neon/gatz3-tile-s242.png');
});

test('later materials and props retain their Classic PAT slot geometry', () => {
  const b = boot();
  const sprites = b.evaluate('BE_NEON.sprites');
  const slots = new Map(b.data.levels.flatMap(level => Object.values(level.tiles))
    .map(tile => [tile.sprite, tile]));
  const roundTwo = Object.entries(sprites).filter(([, sprite]) => sprite.file.startsWith('neon/gatz2-'));
  assert.equal(roundTwo.length, 100);
  const roundThree = Object.entries(sprites).filter(([, sprite]) => sprite.file.startsWith('neon/gatz3-'));
  assert.equal(roundThree.length, 61);
  const finalSheet = [147,149,152,153,154,587,602,748].map(id => [id, sprites[id]]);
  for (const [id, sprite] of [...roundTwo, ...roundThree, ...finalSheet]) {
    const slot = slots.get(Number(id));
    assert.deepEqual([sprite.w, sprite.h, sprite.left], [slot.w, slot.h, slot.w / 2], slot.file);
    assert.ok(Math.abs(sprite.anchor - slot.anchor) < 1e-9, slot.file);
    const png = fs.readFileSync(path.join(__dirname, '../assets', sprite.file));
    assert.equal(png[25], 6, sprite.file);
    if (/^neon\/(gatz[23]|muse)-tile-/.test(sprite.file)) {
      const prefix = finalSheet.some(([finalId]) => finalId === id) ? 'neon/muse-' :
        sprite.file.startsWith('neon/gatz2-') ? 'neon/gatz2-' : 'neon/gatz3-';
      assert.equal(sprite.file, prefix + slot.file);
      assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [slot.w * 3, slot.h * 3]);
    }
  }
  assert.equal(sprites[745].flip, true);
  assert.equal(sprites[744].flip, false);
});

test('Neon walls use Classic rectangles and unique atlas crops across all barrier families', () => {
  const b = boot({ search: '?theme=neon' });
  const filename = 'neon/wall-atlas.png';
  const png = fs.readFileSync(path.join(__dirname, '../assets', filename));
  const atlasWidth = png.readUInt32BE(16), atlasHeight = png.readUInt32BE(20);
  const sprites = b.evaluate('BE_NEON.sprites');
  const slots = new Map(b.data.levels.flatMap(level => Object.values(level.tiles))
    .map(tile => [tile.sprite, tile]));
  const walls = Object.entries(sprites).filter(([, sprite]) => sprite.file === filename);
  assert.equal(walls.length, 245);
  const crops = new Set();
  for (const [id, sprite] of walls) {
    const slot = slots.get(Number(id));
    assert.deepEqual([sprite.w, sprite.h, sprite.anchor], [slot.w, slot.h, slot.anchor], slot.file);
    assert.equal(sprite.left, undefined, slot.file);
    assert.equal(sprite.flip, undefined, slot.file);
    const [x,y,w,h] = sprite.source;
    assert.ok(x >= 0 && y >= 0 && x + w <= atlasWidth && y + h <= atlasHeight, slot.file);
    assert.deepEqual([w,h], [slot.w * 3, slot.h * 3], slot.file);
    assert.ok(!crops.has(x + ',' + y), slot.file);
    crops.add(x + ',' + y);
  }
  for (const id of [263,264,296,308,314,315,391,396,398,403,404,405,478,481,608,609,666,674])
    assert.equal(sprites[id].file, filename, slots.get(id).file);
});
