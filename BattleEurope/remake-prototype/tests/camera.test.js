'use strict';
const assert=require('node:assert/strict');
const boot=require('./browser-harness');
const b=boot();b.startMulti();
let passed=0;
function test(name,run){run();passed++;console.log('ok -',name);}
function place(p,x,y){Object.assign(p,{x,y,px:x,py:y,fromX:x,fromY:y,moveStartTick:-99,moveDurTicks:1});}
test('all-map camera fits edge, corner and fractional actor positions',()=>{
 let cases=0;
 for(let level=0;level<20;level++){
  b.evaluate(`game=L.createGame(DATA,{mode:'multi',level:${level}});worldBounds=coopWorldBounds(game)`);
  const g=b.flow.game;
  for(const positions of [[[0,0],[31,31]],[[0,31],[31,0]],[[0,0],[0,0]],[[31,31],[31,31]],[[15.125,0],[0,15.875]],[[28,15],[28,16]]]){
   positions.forEach(([x,y],i)=>place(g.players[i],x,y));
   const view=b.evaluate('computeCoopCamera(game,game.tick,0,null,worldBounds)');
   for(const p of g.players){const sx=800+view.z*(54*(p.x-p.y)-view.cx),sy=668+view.z*(27*(p.x+p.y)-view.cy);
    assert.ok(sx>=112-1e-7&&sx<=1488+1e-7);assert.ok(sy>=288-1e-7&&sy<=1048+1e-7);}
   assert.ok(view.z<=1&&view.z>0);cases++;
  }
 }
 assert.equal(cases,120);
});
test('zoom out is immediate and zoom in respects dwell and frame-independent rate',()=>{
 for(const hz of [30,60,144]){
  b.evaluate("game=L.createGame(DATA,{mode:'multi'});worldBounds=coopWorldBounds(game);coopView=null");
  place(b.flow.game.players[0],0,31);place(b.flow.game.players[1],31,0);
  const out=b.evaluate('computeCoopCamera(game,game.tick,0,{z:1,dwell:0,zooming:false},worldBounds)');assert.ok(out.z<0.5);
  b.evaluate(`coopView=${JSON.stringify(out)}`);
  place(b.flow.game.players[0],15,15);place(b.flow.game.players[1],16,15);
  for(let i=0;i<Math.floor(hz*0.2);i++)b.evaluate(`coopView=computeCoopCamera(game,game.tick,${1/hz},coopView,worldBounds)`);
  assert.equal(b.evaluate('coopView.z'),out.z);
  b.evaluate(`coopView=${JSON.stringify(out)}`);
  for(let i=0;i<hz;i++)b.evaluate(`coopView=computeCoopCamera(game,game.tick,${1/hz},coopView,worldBounds)`);
  assert.ok(Math.abs(b.evaluate('coopView.z')-1)<1e-6);
 }
});
test('waiting and dying use spawn anchors; permanently-out teammate no longer pulls camera',()=>{
 b.evaluate("game=L.createGame(DATA,{mode:'multi'});worldBounds=coopWorldBounds(game)");const g=b.flow.game;
 place(g.players[0],0,31);g.players[1].status='waiting';g.players[1].replacementReserved=true;
 const wide=b.evaluate('computeCoopCamera(game,0,0,null,worldBounds)');assert.ok(wide.z<1);
 g.players[1].status='out';const solo=b.evaluate('computeCoopCamera(game,0,0,null,worldBounds)');assert.equal(solo.z,1);
 g.players[0].status='out';b.evaluate(`coopView=${JSON.stringify(wide)}`);assert.equal(b.evaluate('computeCoopCamera(game,0,0,coopView,worldBounds)===coopView'),true);
});
test('two sprites, labels, all HUD effects and notices render independently',()=>{
 b.evaluate("game=L.createGame(DATA,{mode:'multi'});configureInputs();coopView=null;worldBounds=null;screen='playing'");
 const g=b.flow.game;place(g.players[0],14,15);place(g.players[1],15,15);
 g.players[0].heading=0;g.players[1].heading=2;
 for(const p of g.players){p.powerTimer=p.shieldTimer=p.speedTimer=100;}
 g.freezeTimer=g.gateTimer=100;
 b.logic.applyItem(g,'1up',g.players[0]);b.logic.applyItem(g,'fire',g.players[1]);b.evaluate('playEvents(game.events)');b.frames();
 assert.equal(b.draws.filter(d=>/^tank-playerAllies/.test(d.file)).length,2);
 const text=b.texts.map(t=>t.text).join('|');
 for(const name of ['P1','P2','SPARES 4','AIR 4','POWER','SHIELD','SPEED','FREEZE','GATE','Picked up: Extra life','Picked up: Airstrike +1'])assert.ok(text.includes(name),name);
 assert.ok(b.calls.some(c=>c.name==='rect'&&c.args.join(',')==='0,176,1600,984'));
 const draws=b.entries().filter(e=>e.type==='visualHeading').slice(-2);
 assert.deepEqual(Array.from(draws,e=>[e.playerId,e.visualHeading]),[['p1',0],['p2',2]]);
});
console.log(`\n${passed} camera/render tests passed`);
