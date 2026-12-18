'use strict';
const assert=require('node:assert/strict');
const L=require('../js/logic.js');
global.window={};require('../assets/data.js');const DATA=window.BE_DATA;
let passed=0;
function test(name,run){run();passed++;console.log('ok -',name);}
function game(options={}){const g=L.createGame(DATA,{seed:1993,...options});g.cells.fill(1);g.spawnTimer=99999;return g;}
for(const faction of ['allies','german'])for(let tier=0;tier<5;tier++)test(`${faction} tier ${tier}: HP table, shell damage and level/death carry`,()=>{
 const hp=[1,1,2,2,3][tier],g=game({faction,upgrade:tier}),p=g.player;
 assert.equal(p.hp,hp);assert.equal(p.maxHp,hp);Object.assign(p,{x:10,y:10,heading:0});
 const e={x:11,y:10,hp:10,cls:0,heading:0,aiTimer:999,aiState:'move',fireTimer:999};g.enemies=[e];
 const shot=L.firePlayer(g);assert.equal(shot.type,tier===4?2:1);L.step(g);L.step(g);assert.equal(e.hp,tier===4?8:9);
 const next=L.nextLevel(DATA,g);assert.equal(next.upgrade,tier);assert.equal(next.player.hp,hp);
 g.player.hp=0;L.step(g);for(let t=0;t<5;t++)L.step(g);
 assert.equal(g.upgrade,0);assert.equal(g.player.hp,1);
});
test('POW stacks type-2 shots to four damage at every upgrade tier',()=>{
 for(let tier=0;tier<5;tier++){
  const g=game({upgrade:tier});Object.assign(g.player,{x:10,y:10,heading:0});g.player.powerTimer=450;
  const e={x:11,y:10,hp:10,cls:0,heading:0,aiTimer:999,aiState:'move',fireTimer:999};g.enemies=[e];
  assert.equal(L.firePlayer(g).type,2);L.step(g);L.step(g);assert.equal(e.hp,6);
 }
});
test('original upgrade heals on tier increase, capped pickups only count toward bonus',()=>{
 const g=game();for(let i=1;i<=6;i++){
  g.player.hp=1;L.applyItem(g,'upgrade');assert.equal(g.player.hp,i<=4?[1,1,2,2,3][i]:1);assert.equal(g.upgrade,Math.min(4,i));
  assert.equal(g.player.maxHp,[1,1,2,2,3][Math.min(4,i)]);assert.equal(g.upgradesThisLevel,i);
 }
 g.airstrikes=0;g.clearTimer=1;g.clearSetTick=0;L.step(g);assert.equal(g.score,30);L.step(g);assert.equal(g.score,30);
});
test('all ten original tier groups have four distinct sourced and correctly baked headings',()=>{
 const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
 const bases={allies:[72,96,120,144,168],german:[216,240,264,288,312]};
 for(const side of ['allies','german'])for(let h=0;h<4;h++){
  const hashes=new Set();for(let tier=0;tier<5;tier++){
   const meta=DATA.manifest.playerTiers[side][tier][h];assert.equal(meta.patRecord,bases[side][tier]+2*h);
   const png=fs.readFileSync(path.join(__dirname,'../assets',meta.file));assert.equal(png.readUInt32BE(16),meta.w*3);assert.equal(png.readUInt32BE(20),meta.h*3);
   hashes.add(crypto.createHash('sha256').update(png).digest('hex'));
  }assert.equal(hashes.size,5,'every tier must actually have different art');
 }
});
test('renderer switches tier artwork for both factions and all four headings',()=>{
 const boot=require('./browser-harness'),b=boot();
 for(const side of ['allies','german']){
  b.evaluate(`selectedMode='single';faction='${side}';startGame()`);b.flow.game.spawnTimer=99999;
  for(let tier=0;tier<5;tier++)for(let h=0;h<4;h++){
   Object.assign(b.flow.game.player,{upgrade:tier,heading:h});b.frames(1,2);
   assert.ok(b.draws.some(d=>d.file===b.data.manifest.playerTiers[side][tier][h].file));
   const draw=b.entries().filter(e=>e.type==='visualHeading').at(-1);assert.equal(draw.upgrade,tier);assert.equal(draw.patRecord,DATA.manifest.playerTiers[side][tier][h].patRecord);
  }
 }
});
console.log(`\n${passed} upgrade logic tests passed`);
