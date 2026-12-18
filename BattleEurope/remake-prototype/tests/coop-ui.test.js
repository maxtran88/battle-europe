'use strict';
const assert=require('node:assert/strict'),boot=require('./browser-harness');
let passed=0;
function test(name,run){run();passed++;console.log('ok -',name);}
function setup(){const b=boot();b.startMulti();const g=b.flow.game;g.cells.fill(1);g.spawnTimer=99999;
 g.players.forEach((p,i)=>Object.assign(p,{x:10+i*10,y:10,px:10+i*10,py:10,fromX:10+i*10,fromY:10,heading:0,moveHeading:0,moveStartTick:-99,moveDurTicks:1}));return b;}
test('real key events drive both tanks, fire separately and face on the first frame',()=>{
 for(const [a,ha]of [['KeyW',2],['KeyA',1],['KeyS',0],['KeyD',3]])
 for(const [c,hb]of [['ArrowUp',2],['ArrowLeft',1],['ArrowDown',0],['ArrowRight',3]]){
  const b=setup(),g=b.flow.game;b.down(a);b.down(c);assert.deepEqual(Array.from(g.players,p=>p.heading),[ha,hb]);
  b.frames(1,2);assert.equal(g.tick,0);assert.equal(b.draws.filter(d=>/^tank-playerAllies/.test(d.file)).length,2);
  b.down('KeyF');b.down('Enter');assert.deepEqual(Array.from(g.players,p=>p.fireTimer),[4,4]);
  assert.deepEqual(Array.from(g.shells,s=>s.shooterId).sort(),['p1','p2']);
  b.frames(20,16);assert.ok(g.players.every(p=>p.moveStartTick>=1));
 }
});
test('blocked and unfinished-settle first-frame turns use each actor heading',()=>{
 for(const slot of [0,1])for(const phase of [0.125,1.5,2.125,3.875]){
  const b=setup(),g=b.flow.game,p=g.players[slot],x=p.x,y=p.y;
  Object.assign(p,{py:y,fromY:y,y:y+1,heading:1,moveHeading:1,moveStartTick:-phase,moveDurTicks:4});
  g.cells[(y)*32+x-1]=37;g.cells[(y+1)*32+x-1]=37;
  b.down(slot===0?'KeyW':'ArrowUp');b.frames(1,2);assert.equal(p.heading,2);
  for(let frame=0;frame<30;frame++){b.frames(1,10);assert.equal(p.heading,2);}
  const draw=b.entries().filter(e=>e.type==='visualHeading'&&e.playerId===p.id).at(-1);
  assert.equal(draw.visualHeading,2);assert.ok(draw.ms>=0);
 }
});
test('A+Backspace chatter stays on P1, while P2 keeps moving and firing',()=>{
 const b=setup(),g=b.flow.game;b.down('ArrowUp');b.down('Enter');b.frames(3,16);
 b.down('KeyA');b.frames(1,10);b.down('Backspace');b.up('Backspace');b.frames(5,16);
 assert.equal(g.players[1].heading,2);assert.equal(g.players[0].heading,0);
 b.frames(3,16);assert.equal(g.players[0].heading,1);assert.equal(g.players[1].heading,2);
 assert.ok(b.entries().some(e=>e.type==='fire'&&e.playerId==='p2'));
});
test('death fences only its actor, stale held input cannot move/fire the replacement',()=>{
 const b=setup(),g=b.flow.game;b.down('KeyD');b.down('KeyF');b.down('ArrowUp');b.down('Enter');b.frames(3,16);
 g.players[0].hp=0;
 for(let i=0;i<80&&g.players[0].lifeId===1;i++)b.frames(1,16);
 assert.equal(g.players[0].lifeId,2);assert.equal(g.players[0].fireTimer,0);assert.equal(g.players[0].moveStartTick,-99);
 assert.ok(g.players[1].moveStartTick>0);
 b.up('KeyD');b.up('KeyF');b.down('KeyF');assert.equal(g.players[0].fireTimer,4);
});
test('simultaneous pickup UI shows collector and team deltas for every kind',()=>{
 for(const slot of [0,1])for(const kind of ['1up','bomb','fire','time','pow','shield','gate','speed','score5','score10','upgrade']){
  const b=setup(),g=b.flow.game,p=g.players[slot];g.items.push({kind,x:p.x,y:p.y,t:300});
  b.frames(8,16);const rows=b.texts.filter(t=>t.y===132);
  assert.ok(rows[slot].text.startsWith('Picked up:'),kind+' '+p.id);assert.equal(rows[1-slot].text,'ACTIVE');
  assert.ok(b.entries().some(e=>e.type==='item'&&e.item===kind&&e.playerId===p.id));
 }
});
console.log(`\n${passed} co-op UI tests passed`);
