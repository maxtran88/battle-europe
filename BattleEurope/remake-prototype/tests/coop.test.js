'use strict';
const assert = require('node:assert/strict');
const L = require('../js/logic.js');
global.window = {};
require('../assets/data.js');
const DATA = window.BE_DATA;
let passed = 0;
function test(name, run) { run(); passed++; console.log('ok -', name); }
function fresh(options = {}) {
  const g = L.createGame(DATA, { mode: 'multi', seed: 1993, ...options });
  g.cells.fill(1); g.spawnTimer = 99999;
  return g;
}
function at(p, x, y, heading = 0) {
  Object.assign(p, { x, y, px: x, py: y, fromX: x, fromY: y,
    heading, moveHeading: heading, moveStartTick: -99, moveDurTicks: 1, shieldTimer: 0 });
}
const ticks = (g, n, input) => { for (let i = 0; i < n; i++) L.step(g, input); };
const enemy = (x, y, hp = 1) => ({ x, y, hp, cls: 0, heading: 0, aiState: 'move', aiTimer: 999, fireTimer: 999 });
const item = (g, kind, p) => g.items.push({ kind, x: p.x, y: p.y, t: 300 });

test('canonical player slots preserve the solo API and isolate multi actors', () => {
  const s = L.createGame(DATA);
  assert.equal(s.mode, 'single'); assert.equal(s.players.length, 1);
  assert.equal(s.players[0], s.player);
  s.upgrade = 2; assert.equal(s.players[0].upgrade, 2);
  const g = fresh();
  assert.equal(g.mode, 'multi'); assert.equal(g.players.length, 2);
  assert.equal(g.player, undefined);
  assert.deepEqual(g.players.map(p => [p.id, p.x, p.y, p.lives, p.upgrade, p.lifeId]),
    [['p1',28,15,3,0,1], ['p2',28,16,3,0,1]]);
  assert.equal(g.airstrikes, 3);
});
test('two actors advance in one world tick with independent fire and timers', () => {
  const g = fresh(), [a,b] = g.players; at(a,10,10); at(b,14,10);
  a.powerTimer=20; b.speedTimer=20;
  L.step(g, [{ heading:0, move:true, fire:true }, { heading:3, move:true, fire:true }]);
  assert.equal(g.tick,1); assert.equal(g.spawnTimer,99998);
  assert.deepEqual([a.x,a.y,b.x,b.y],[11,10,14,9]);
  assert.equal(a.powerTimer,19); assert.equal(b.speedTimer,19);
  assert.deepEqual(g.shells.map(s=>[s.shooterId,s.type]).sort(),[['p1',2],['p2',1]]);
});


for (const parity of [0,1]) test(`contested movement and AIR use tick priority ${parity}`,()=>{
  const g=fresh(),[a,b]=g.players;g.tick=parity;
  at(a,10,10,0);at(b,12,10,2);g.airstrikes=1;
  L.step(g,[{heading:0,move:true,airstrike:true},{heading:2,move:true,airstrike:true}]);
  const winner=g.tick%2===0?a:b,loser=winner===a?b:a;
  assert.equal(winner.x,11);assert.notEqual(loser.x,11);
  assert.equal(g.airstrikes,0);
  assert.equal(g.events.find(e=>e.kind==='airstrike').playerId,winner.id);
  assert.equal(g.events.find(e=>e.kind==='noAirstrike').playerId,loser.id);
});

test('same-snapshot occupancy rejects swaps and following; settle protects departure',()=>{
  const g=fresh(),[a,b]=g.players;at(a,10,10);at(b,11,10);
  L.step(g,[{heading:0,move:true},{heading:2,move:true}]);
  assert.deepEqual([a.x,b.x],[10,11]);
  L.step(g,[{heading:0,move:true},{heading:0,move:true}]);
  assert.deepEqual([a.x,b.x],[10,12]);
  assert.equal(L.cellPassable(g,11,10,10,10,a),false);
  L.facePlayer(g,3,g.tick+0.1,b);
  assert.equal(L.cellPassable(g,11,10,10,10,a),false);
  ticks(g,1);assert.equal(L.cellPassable(g,12,10,10,10,a),true);
});

test('all maps and both campaign orders start two unique legal tanks',()=>{
  for(const faction of ['allies','german'])for(let level=0;level<20;level++){
    const g=L.createGame(DATA,{mode:'multi',faction,level});
    assert.deepEqual(g.players.map(p=>[p.x,p.y]),[[28,15],[28,16]]);
    for(const p of g.players)assert.equal(L.cellPassable(g,p.x,p.y,p.x,p.y,p),true);
  }
});

test('one death preserves partner; replacement d+6 costs exactly one spare and resets own buffs',()=>{
  const g=fresh(),[a,b]=g.players;at(a,10,10);at(b,15,15);
  a.upgrade=4;a.powerTimer=200;b.upgrade=2;b.powerTimer=200;
  a.hp=0;L.step(g);const d=g.tick;
  assert.equal(a.status,'dying');ticks(g,5);assert.equal(g.players[0],a);
  L.step(g);const next=g.players[0];assert.equal(g.tick,d+6);
  assert.notEqual(next,a);assert.equal(next.lifeId,2);assert.equal(next.lives,2);
  assert.equal(next.upgrade,0);assert.equal(next.powerTimer,0);assert.equal(next.shieldTimer,30);
  assert.equal(b.upgrade,2);assert.equal(b.powerTimer,193);
});

test('four deaths exhaust own spares while the other player continues',()=>{
  const g=fresh();at(g.players[1],10,10);
  for(let death=0;death<4;death++){
    g.players[0].hp=0;L.step(g);ticks(g,6);
  }
  assert.equal(g.players[0].status,'out');assert.equal(g.players[0].lives,0);
  assert.equal(g.phase,'playing');
  g.players[1].lives=0;g.players[1].hp=0;L.step(g);
  assert.equal(g.phase,'lost');assert.equal(g.lossReason,'noPlayers');
});

test('paid blocked replacements stay viable at zero spares; 90 unfrozen ticks lose',()=>{
  const g=fresh();g.cells.fill(37);g.freezeTimer=500;
  for(const p of g.players){p.lives=1;p.hp=0;}
  L.step(g);ticks(g,6);
  for(const p of g.players){assert.equal(p.status,'waiting');assert.equal(p.lives,0);assert.equal(p.replacementReserved,true);}
  ticks(g,100);assert.equal(g.phase,'playing');assert.equal(g.respawnStallTicks,0);
  g.freezeTimer=0;ticks(g,89);assert.equal(g.phase,'playing');
  L.step(g);assert.equal(g.phase,'lost');assert.equal(g.lossReason,'spawnBlocked');
});

test('blocked spawn retries never double debit and two waiting slots cannot overlap',()=>{
  const g=fresh();g.cells.fill(37);for(const p of g.players)p.hp=0;
  L.step(g);ticks(g,10);for(const p of g.players)assert.equal(p.lives,2);
  g.cells.fill(1);L.step(g);
  assert.equal(g.respawnStallTicks,0);assert.ok(g.players.every(p=>p.alive&&p.lives===2&&p.shieldTimer===30));
  assert.notEqual(g.players[0].y,g.players[1].y);
});

test('HQ loss overrides mature clear even with P1 out; no duplicate bonus',()=>{
  const g=fresh();g.players[0].status='out';g.players[0].lives=0;
  g.remaining=0;g.clearTimer=1;g.clearSetTick=0;
  g.shells=[{x:29,y:15,heading:0,owner:'enemy',timer:1,type:1}];
  L.step(g);assert.equal(g.phase,'lost');assert.equal(g.lossReason,'hq');assert.equal(g.bonusApplied,false);
  const score=g.score;L.step(g);assert.equal(g.score,score);
});

test('level carry handles active, dying, paid and eliminated teammates without double cost',()=>{
  for(const status of ['active','dying','waiting','out']){
    const g=fresh(),[a,b]=g.players;g.score=40;a.upgrade=4;a.lives=2;
    b.status=status;b.lives=status==='out'?0:2;b.upgrade=3;b.replacementReserved=status==='waiting';
    const n=L.nextLevel(DATA,g);
    assert.equal(n.mode,'multi');assert.equal(n.score,40);assert.equal(n.airstrikes,3);
    assert.equal(n.players[0].hp,3);assert.equal(n.players[0].upgrade,4);
    assert.equal(n.players[1].upgrade,status==='active'?3:0);
    assert.equal(n.players[1].lives,status==='dying'?1:status==='out'?0:2);
    assert.equal(n.players[1].lifeId,2);
  }
});

for (const slot of [0,1]) for(const kind of ['1up','bomb','fire','time','pow','shield','gate','speed','score5','score10','upgrade'])
  test(`pickup ${kind} belongs to collector p${slot+1} or shared team`,()=>{
    const g=fresh(),p=g.players[slot],q=g.players[1-slot];at(p,10,10);at(q,20,20);
    if(kind==='bomb')g.enemies=[enemy(11,10),enemy(20,20)];
    item(g,kind,p);L.step(g);
    assert.equal(g.events.filter(e=>e.kind==='item').length,1);
    assert.equal(g.events.find(e=>e.kind==='item').playerId,p.id);
    if(kind==='1up'){assert.equal(p.lives,4);assert.equal(q.lives,3);}
    if(kind==='fire')assert.equal(g.airstrikes,4);
    if(kind==='time')assert.equal(g.freezeTimer,450);
    if(kind==='gate')assert.equal(g.gateTimer,450);
    for(const[k,f]of[['pow','powerTimer'],['shield','shieldTimer'],['speed','speedTimer']])if(kind===k){assert.equal(p[f],450);assert.equal(q[f],0);}
    if(kind==='score5'||kind==='score10'){assert.equal(g.score,kind==='score5'?5:10);assert.equal(g.hiscore,g.score);}
    if(kind==='upgrade'){assert.equal(p.upgrade,1);assert.equal(q.upgrade,0);assert.equal(g.upgradesThisLevel,1);}
    if(kind==='bomb'){assert.equal(g.remaining,59);assert.equal(g.enemies.length,1);}
  });

test('personal/shared timers refresh and expire once, and simultaneous pickup notices keep IDs',()=>{
  const g=fresh(),[a,b]=g.players;at(a,10,10);at(b,20,20);
  item(g,'pow',a);item(g,'shield',b);item(g,'time',a);item(g,'gate',b);L.step(g);
  assert.equal(g.events.filter(e=>e.kind==='item').length,4);
  ticks(g,449);assert.equal(a.powerTimer,1);assert.equal(b.shieldTimer,1);assert.equal(g.freezeTimer,1);assert.equal(g.gateTimer,1);
  item(g,'pow',a);L.step(g);assert.equal(a.powerTimer,450);assert.equal(b.shieldTimer,0);assert.equal(g.gateTimer,0);
});

test('both players collect on arrival only; cancellation retains rewards and ties alternate',()=>{
  for(const slot of [0,1]){
    const g=fresh(),p=g.players[slot];at(p,10,10);at(g.players[1-slot],20,20);
    item(g,'fire',{x:11,y:10});const ins=[{},{}];ins[slot]={heading:0,move:true};L.step(g,ins);
    assert.equal(g.airstrikes,3);L.facePlayer(g,3,g.tick+0.1,p);ticks(g,1);assert.equal(g.airstrikes,3);
    L.step(g,ins);ticks(g,4);assert.equal(g.airstrikes,4);
  }
  for(const parity of [0,1]){
    const g=fresh();g.tick=parity;for(const p of g.players)at(p,10,10);item(g,'1up',g.players[0]);L.step(g);
    assert.equal(g.players[g.tick%2===0?0:1].lives,4);assert.equal(g.players.reduce((n,p)=>n+p.lives,0),7);
  }
});

test('allies do not hurt/cancel each other, enemies hit each shield independently',()=>{
  const g=fresh(),[a,b]=g.players;at(a,10,10);at(b,11,10);b.shieldTimer=20;
  L.firePlayer(g,a);ticks(g,2);assert.equal(b.hp,1);assert.equal(g.shells.length,1);
  g.shells=[{x:10,y:10,heading:0,owner:'enemy',timer:1,type:1}];L.step(g);assert.equal(b.hp,1);
  b.shieldTimer=0;g.shells=[{x:10,y:10,heading:0,owner:'enemy',timer:1,type:1}];L.step(g);
  assert.equal(b.status,'dying');assert.equal(a.hp,1);
});

test('power and range follow shooter life, never partner or replacement',()=>{
  const g=fresh(),[a,b]=g.players;at(a,10,10);at(b,20,20);a.powerTimer=10;
  const e=enemy(11,10,5);g.enemies=[e];L.firePlayer(g,a);ticks(g,2);assert.equal(e.hp,1);
  g.enemies=[];a.fireTimer=0;L.firePlayer(g,a);a.hp=0;L.step(g);
  const sh=g.shells[0];assert.equal(sh.powerUntilTick,g.tick+a.powerTimer);
  ticks(g,6);assert.equal(g.players[0].lifeId,2);assert.equal(g.players[0].powerTimer,0);
  assert.ok(g.shells.length,'old shell is not anchored to respawn position');
});

test('enemy occupancy and gate protect both allies; bomber checks both players',()=>{
  const g=fresh(),[a,b]=g.players;at(a,10,10);at(b,11,10);
  const e=enemy(9,10);assert.equal(L.cellPassable(g,11,10,9,10,e),false);
  g.gateTimer=20;for(const p of g.players)assert.equal(L.cellPassable(g,29,14,28,14,p),true);
  assert.equal(L.cellPassable(g,29,14,28,14,e),false);
  a.shieldTimer=20;g.bombs=[{x:10,y:10,fuse:1}];L.step(g);
  assert.equal(a.hp,1);assert.equal(b.hp,0);
});
test('replacement never consumes dead-life sampled move, fire or AIR intents',()=>{
  const g=fresh();at(g.players[1],10,10);g.players[0].hp=0;L.step(g);
  for(let i=0;i<6;i++)L.step(g,[{heading:0,move:true,fire:true,airstrike:true},{}]);
  assert.equal(g.players[0].lifeId,2);assert.equal(g.players[0].moveStartTick,-99);
  assert.equal(g.players[0].fireTimer,0);assert.equal(g.airstrikes,3);
});
test('invalid multi API calls do not mutate tick/events and scalar economy is rejected',()=>{
  assert.throws(()=>fresh({lives:1}),/per-player/);const g=fresh();g.events=[{kind:'sentinel'}];
  assert.throws(()=>L.step(g,{heading:1}),/slot array/);assert.equal(g.tick,0);assert.equal(g.events[0].kind,'sentinel');
});
test('old-life projectile damage after respawn uses its own real expiry, not a new power pickup',()=>{
  for(const remaining of [4,20]){
    const g=fresh(),[a,b]=g.players;at(a,10,10);at(b,20,20);a.powerTimer=remaining;
    const e=enemy(14,10,5);g.enemies=[e];L.firePlayer(g,a);a.hp=0;L.step(g);ticks(g,6);
    assert.equal(g.players[0].lifeId,2);g.players[0].powerTimer=450;b.powerTimer=450;L.step(g);
    assert.equal(e.hp,remaining===20?1:3);
  }
});
console.log(`\n${passed} co-op tests passed`);
