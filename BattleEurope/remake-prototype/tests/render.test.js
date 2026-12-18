'use strict';
/* Render-math tests (VM headless): node tests/render.test.js
 * Shell monotonic-forward from muzzle + recoil direction/peak/decay,
 * via tools/firing_sim.js sampling frames at 60 fps. */
const assert = require('assert');
const L = require('../js/logic.js');
const { simulate } = require('../tools/firing_sim.js');
const boot = require('./browser-harness');

let passed = 0;
function test(name, fn) { fn(); passed += 1; console.log('ok -', name); }

test('both faction starts draw their map terrain, HQ, and starting tank', () => {
  for (const [side, map, road] of [['allies', 0, 'tile-15.png'], ['german', 19, 'tile-s138.png']]) {
    const b = boot();
    b.tap('Enter');
    b.tap('Enter');
    if (side === 'german') b.tap('ArrowRight');
    b.tap('Enter');
    b.frames();

    const g = b.flow.game;
    assert.strictEqual(g.faction, side);
    assert.strictEqual(g.mapIndex, map);
    const drawn = new Set(b.draws.map(d => d.file));
    assert.ok(drawn.has(road), `${side} spawn road ${road} draws`);
    for (const [x, y] of b.logic.HQ_CELLS)
      assert.ok(drawn.has(g.tiles[g.cells[y * 32 + x]].file), `${side} HQ (${x},${y}) draws`);
    assert.ok(drawn.has(b.data.manifest.playerTiers[side][0][g.player.heading].file),
              `${side} starting tank draws`);
  }
});

test('preloads terrain for every campaign map, including destruction variants', () => {
  const b = boot();
  const loaded = new Set(b.evaluate('Object.keys(images)'));
  for (const [map, level] of b.data.levels.entries())
    for (const {file} of Object.values(level.tiles))
      assert.ok(loaded.has(file), `map ${map} terrain ${file} loaded`);
});

for (const heading of [0, 1, 2, 3])
  test(`shell monotonic forward + recoil opposite heading ${heading}`,
       () => simulate(heading, 1));
test('type-2 shell: stronger recoil (11px), same shell motion',
     () => simulate(2, 2));
test('approved damage profiles stay compact and have transparent PNGs', () => {
  const fs = require('node:fs'), path = require('node:path');
  const b = boot();
  for (const [type, powered, damage, width] of [[1,false,1,26],[1,true,2,38],[2,false,2,38],[2,true,4,54]]) {
    const p = b.evaluate(`shellVisualProfile(${type},${powered})`);
    assert.strictEqual(p.file, `shell-damage${damage}.png`);
    assert.strictEqual(p.w, width);
    assert.ok(p.h <= 18 && p.headX > p.w * .7 && p.headX < p.w);
    assert.ok(p.headY > 0 && p.headY < p.h);
    const png = fs.readFileSync(path.join(__dirname,'../assets',p.file));
    assert.strictEqual(png.readUInt32BE(16), p.w);
    assert.strictEqual(png.readUInt32BE(20), p.h);
    assert.strictEqual(png[25], 6, 'RGBA PNG');
  }
});
test('actual shell drawing uses each damage sprite along all four barrel axes', () => {
  const b = boot(); b.startSingle();
  for (const heading of [0,1,2,3]) for (const [type,power,damage] of [[1,0,1],[1,10,2],[2,0,2],[2,10,4]]) {
    b.frames();
    b.evaluate(`game.player.powerTimer=${power}; drawShell({type:${type},heading:${heading},owner:'player'}, {x:20,y:16},0,10,20)`);
    const p=b.data.manifest.shells[damage], d=b.draws.at(-1);
    assert.strictEqual(d.file,p.file);
    assert.deepStrictEqual([d.x,d.y,d.w,d.h],[-p.headX,-p.headY,p.w,p.h]);
    const angle=b.calls.filter(c=>c.name==='rotate').at(-1).args[0];
    const [x,y]=[[1,.5],[-1,.5],[-1,-.5],[1,-.5]][heading];
    assert.strictEqual(angle,Math.atan2(y,x)-p.axisAngle);
    assert.deepStrictEqual(b.calls.filter(c=>c.name==='translate').at(-1).args,[206,922]);
  }
});
test('calibrated muzzle alignment at spawn and mid-flight: both factions, all tiers/damages/headings, idle and moving', () => {
  const {sample}=require('../tools/shell_alignment');
  const result=sample();
  assert.strictEqual(result.cases.length,480);
  assert.ok(result.maxHeadError<1e-9, `head error ${result.maxHeadError}`);
  assert.ok(result.maxAxisError<1e-9, `axis error ${result.maxAxisError}`);
});
test('launch calibration survives tank turning, upgrading, death and shell flight', () => {
  const b=boot();b.startSingle();
  b.evaluate(`game.tick=10;acc=0;Object.assign(game.player,{x:20,y:16,fromX:20,fromY:16,
    heading:3,upgrade:0,fireTimer:0});playEvents([L.firePlayer(game,game.player)]);
    globalThis.savedShell=game.shells[0];`);
  const position=()=>{
    b.calls.length=0;
    b.evaluate('drawShell(savedShell,L.shellVisualPos(savedShell,13),13,0,0)');
    return b.calls.find(c=>c.name==='translate').args.slice();
  };
  const before=position();
  b.evaluate('Object.assign(game.player,{x:25,y:20,heading:1,upgrade:4,alive:false,lifeId:999});');
  assert.deepStrictEqual(position(),before);
});
test('co-op captures each moving player muzzle independently in all four directions', () => {
  const b=boot();b.startMulti();
  for(const heading of [0,1,2,3])for(const damage of [1,2,4]){
    b.evaluate(`game.tick=10;acc=.25/tickHz;game.shells=[];
      game.players.forEach((p,i)=>{
        Object.assign(p,{x:20+i*2,y:16,fromX:19+i*2,fromY:16,moveStartTick:9,moveDurTicks:4,
          heading:${heading},upgrade:i?4:0,powerTimer:${damage===4?10:0},fireTimer:0});
        const event=L.firePlayer(game,p);game.shells.at(-1).type=${damage===1?1:2};playEvents([event]);
      });`);
    for(let slot=0;slot<2;slot++){
      b.calls.length=0;
      b.evaluate(`drawShell(game.shells[${slot}],L.shellVisualPos(game.shells[${slot}],10.25),10.25,0,0)`);
      const actual=b.calls.find(c=>c.name==='translate').args;
      const expected=b.evaluate(`{const p=game.players[${slot}],v=L.interpPos(p,10.25),[x,y]=iso(v.x,v.y),m=tankMuzzle(p,${heading},'player');[x+m.x,y+m.y]}`);
      for(let i=0;i<2;i++)assert.ok(Math.abs(actual[i]-expected[i])<1e-9);
    }
  }
});
test('muzzle flash uses the calibrated barrel tip, including recoil offset', () => {
  const b=boot();b.startSingle();
  for(const h of [0,1,2,3]) {
    b.evaluate(`game.player.heading=${h};game.player.fireTimer=0;playEvents([L.firePlayer(game,game.player)]);`);
    const muzzle=b.evaluate('recoils.get(game.player).muzzle');b.calls.length=0;
    b.evaluate('drawMuzzleFlash(210,950,recoils.get(game.player),35)');
    const arc=b.calls.find(c=>c.name==='arc').args;
    assert.deepStrictEqual(arc.slice(0,2),[210+muzzle.x,950+muzzle.y]);
  }
});
test('every firing enemy sprite has barrel calibration and registers shell origins',()=>{
  const b=boot();b.startSingle();
  for(let cls=0;cls<5;cls++)for(let h=0;h<4;h++){
    const m=b.data.manifest.tanks['enemy'+cls][h];assert.ok(m.muzzle);
    b.evaluate(`game.tick=10;game.shells=[];globalThis.enemy={cls:${cls},x:20,y:16,heading:${h}};
      game.shells.push({spawnTick:10,owner:'enemy',shooterId:null,lifeId:null,ox:20,oy:16,heading:${h}});
      playEvents([{kind:'fire',ent:enemy,owner:'enemy',playerId:null,lifeId:null,x:20,y:16,heading:${h},type:1}]);`);
    const offset=b.evaluate('shellOrigins.get(game.shells[0])');assert.ok(Number.isFinite(offset.x)&&Number.isFinite(offset.y));
  }
});
test('co-op shell art follows shooter life and orphan POW expiry, enemy stays standard', () => {
  const b=boot(); b.startMulti();
  const draw = () => {
    b.frames(); b.evaluate('drawShell(testShell,{x:20,y:16},0,0,0)');
    return b.draws.at(-1).file;
  };
  b.evaluate(`game.players[0].powerTimer=10; game.players[1].powerTimer=0;
    globalThis.testShell={type:2,heading:2,owner:'player',shooterId:game.players[1].id,lifeId:game.players[1].lifeId,powerUntilTick:game.tick+5}`);
  assert.strictEqual(draw(),'shell-damage2.png','partner POW cannot affect shell');
  b.evaluate('testShell.lifeId--;');
  assert.strictEqual(draw(),'shell-damage4.png','orphan retains POW until expiry');
  b.evaluate('testShell.powerUntilTick=game.tick;');
  assert.strictEqual(draw(),'shell-damage2.png','expired orphan uses base damage');
  b.evaluate("testShell.owner='enemy'; testShell.type=1; testShell.powerUntilTick=game.tick+10;");
  assert.strictEqual(draw(),'shell-damage1.png');
});
test('recoil/flash are zero outside their windows', () => {
  assert.strictEqual(L.recoilOffset(2, -5).amount, 0);
  assert.strictEqual(L.recoilOffset(2, L.RECOIL_MS).amount, 0);
  assert.strictEqual(L.muzzleFlash(-1).alpha, 0);
  assert.strictEqual(L.muzzleFlash(80).alpha, 0);
});

console.log(`\n${passed} render tests passed`);
