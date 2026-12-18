'use strict';
const assert=require('node:assert/strict');
const boot=require('./browser-harness');
let passed=0;
function test(name,run){run();passed++;console.log('ok -',name);}
test('main has SINGLE MULTI HELP EXIT in order, keys and mouse enter each mode',()=>{
 const b=boot();b.frames();assert.deepEqual(b.texts.filter(t=>['SINGLE','MULTI','HELP','EXIT'].includes(t.text)).map(t=>t.text),['SINGLE','MULTI','HELP','EXIT']);
 b.tap('Enter');assert.equal(b.flow.screen,'mode');assert.equal(b.flow.selectedMode,'single');
 b.tap('Escape');b.click(800,690);assert.equal(b.flow.selectedMode,'multi');assert.equal(b.flow.screen,'mode');
 b.tap('Escape');b.tap('ArrowDown');b.tap('Enter');assert.equal(b.flow.screen,'help');
 b.tap('Escape');b.tap('ArrowDown');b.tap('Enter');assert.equal(b.flow.screen,'exit');
});
test('SINGLE new game reaches both factions with no protection/password gate',()=>{
 for(const german of [false,true]){
  const b=boot();b.tap('Enter');b.tap('Enter');assert.equal(b.flow.screen,'faction');
  if(german)b.tap('ArrowRight');b.tap('Enter');assert.equal(b.flow.screen,'playing');
  assert.equal(b.flow.game.mode,'single');assert.equal(b.flow.game.faction,german?'german':'allies');assert.equal(b.flow.game.level,0);
 }
});
test('all faction/password back paths preserve mode and selected menu',()=>{
 for(const multi of [false,true]){
  const b=boot();if(multi)b.tap('ArrowDown');b.tap('Enter');b.tap('Enter');b.tap('Escape');
  assert.equal(b.flow.screen,'mode');b.tap('ArrowDown');b.tap('Enter');assert.equal(b.flow.screen,'password');
  b.tap('Escape');assert.equal(b.flow.screen,'mode');assert.equal(b.flow.modeMenuSel,1);assert.equal(b.flow.selectedMode,multi?'multi':'single');
 }
});
test('PASSWORD valid/invalid works in either mode and resolves the existing first match',()=>{
 for(const multi of [false,true]){
  const b=boot();if(multi)b.tap('ArrowDown');b.tap('Enter');b.tap('ArrowDown');b.tap('Enter');
  for(let i=0;i<4;i++)b.tap('Digit9');b.tap('Enter');assert.equal(b.flow.screen,'password');assert.match(b.flow.passwordMsg,/Invalid/);
  b.tap('Digit5');b.tap('Digit0');b.tap('Enter');assert.equal(b.flow.screen,multi?'ready':'playing');
  assert.equal(b.flow.faction,'allies');assert.equal(b.flow.level,0);
  if(multi){b.tap('Space');b.tap('NumpadEnter');b.frames(2);assert.equal(b.flow.game.mode,'multi');}
 }
});
test('password mouse pad and menu mouse cards reach real gameplay',()=>{
 const b=boot();b.click(800,560);b.click(800,690);b.click(800,716);b.click(800,936);b.click(968,936);
 assert.equal(b.flow.screen,'playing');assert.equal(b.flow.game.level,0);
});
test('Ready Enter conflict, held controls, release barrier and first tick do not leak fire',()=>{
 const b=boot();b.tap('ArrowDown');b.tap('Enter');b.tap('Enter');b.down('Enter');
 assert.equal(b.flow.screen,'ready');b.down('Enter',{repeat:true});assert.deepEqual(Array.from(b.flow.ready),[false,false]);
 b.up('Enter');b.down('Space');b.down('Enter');assert.deepEqual(Array.from(b.flow.ready),[true,true]);
 b.frames(3);assert.equal(b.flow.screen,'ready');assert.equal(b.flow.game,null);
 b.up('Space');b.up('Enter');b.frames(1);assert.equal(b.flow.screen,'ready');b.frames(1);assert.equal(b.flow.screen,'playing');
 assert.equal(b.flow.game.shells.length,0);b.frames(10);assert.equal(b.flow.game.shells.length,0);
 b.down('Enter');assert.equal(b.flow.game.players[1].fireTimer,4);assert.equal(b.flow.game.players[0].fireTimer,0);
});
test('Ready supports mouse, help/back origin, and blur resets readiness',()=>{
 const b=boot();b.tap('ArrowDown');b.tap('Enter');b.tap('Enter');b.tap('Enter');
 b.click(470,660);b.click(1100,660);assert.deepEqual(Array.from(b.flow.ready),[true,true]);
 b.blur();b.frames(3);assert.equal(b.flow.screen,'ready');assert.deepEqual(Array.from(b.flow.ready),[false,false]);
 b.focus();b.tap('Space');b.tap('Enter');b.tap('KeyH');assert.equal(b.flow.screen,'help');
 b.tap('Escape');assert.equal(b.flow.screen,'ready');assert.deepEqual(Array.from(b.flow.ready),[false,false]);
 b.tap('Escape');assert.equal(b.flow.screen,'faction');
});
test('pause and HELP freeze both actors and timers; held Enter cannot resume and fire',()=>{
 const b=boot();b.startMulti();const g=b.flow.game;g.freezeTimer=123;b.tap('Escape');assert.equal(b.flow.screen,'paused');
 const tick=g.tick;b.tap('ArrowDown');b.tap('Enter');assert.equal(b.flow.screen,'help');b.frames(30);assert.equal(g.tick,tick);assert.equal(g.freezeTimer,123);
 b.tap('Escape');assert.equal(b.flow.screen,'paused');b.tap('ArrowUp');b.down('Enter');assert.equal(b.flow.screen,'playing');
 b.down('Enter',{repeat:true});b.frames(3);assert.equal(g.players[1].fireTimer,0);b.up('Enter');b.down('Enter');assert.equal(g.players[1].fireTimer,4);
});
test('HELP draws all eleven real icons and correct shared/personal instructions',()=>{
 const b=boot();b.tap('ArrowDown');b.tap('ArrowDown');b.tap('Enter');b.frames();
 for(const sprite of ['1up','bomb','fire','time','pow','shield','shield2','speed','score5','score10','upgrade'])assert.ok(b.draws.some(d=>d.file==='item-'+sprite+'.png'),sprite);
 const text=b.texts.map(t=>t.text).join('|');
 for(const value of ['49.5s','Collector','SINGLE','MULTI','Space/F','Enter/Num0','shared AIR','F9'])assert.ok(text.includes(value),value);
});
test('new level keeps multi mode and separate lives, AIR resets once',()=>{
 const b=boot();b.startMulti();const g=b.flow.game;g.players[0].lives=1;g.players[1].lives=2;g.airstrikes=0;g.phase='won';
 b.frames(2,60);b.tap('Enter');assert.equal(b.flow.screen,'europe');b.tap('Enter');assert.equal(b.flow.screen,'playing');
 assert.equal(b.flow.game.mode,'multi');assert.deepEqual(Array.from(b.flow.game.players,p=>p.lives),[1,2]);assert.equal(b.flow.game.airstrikes,3);
});
test('co-op high scores stay separate from solo and run log identities survive mode changes',()=>{
 const b=boot();b.startMulti();b.flow.game.score=100;b.flow.game.phase='lost';b.frames(2,60);b.tap('Enter');b.tap('Enter');
 assert.ok(b.storage.has('be-top10-multi'));assert.equal(b.storage.has('be-top10'),false);
 b.tap('ArrowUp');b.tap('Enter');b.tap('Enter');b.tap('Enter');
 const starts=b.entries().filter(e=>e.type==='runStart');assert.equal(starts.length,2);assert.notEqual(starts[0].runId,starts[1].runId);
 assert.deepEqual(Array.from(starts,e=>e.mode),['multi','single']);
});
test('turbo terminal frame presents its event batch exactly once',()=>{
 const b=boot({search:'?tick=18.2'});b.startMulti();const g=b.flow.game;g.spawnTimer=99999;
 g.items.push({kind:'score5',x:g.players[0].x,y:g.players[0].y,t:300});g.clearTimer=1;g.clearSetTick=-1;g.remaining=0;
 b.frames(1,100);assert.equal(g.phase,'won');assert.equal(b.entries().filter(e=>e.type==='item').length,1);
});
test('HELP opened from Ready uses selected mode rather than a prior solo run',()=>{
 const b=boot();b.startSingle();b.tap('Escape');b.tap('ArrowUp');b.tap('Enter'); // QUIT
 b.tap('ArrowDown');b.tap('Enter');b.tap('Enter');b.tap('Enter');b.tap('KeyH');
 assert.equal(b.flow.screen,'help');b.tap('F8');const raw=b.entries().filter(e=>e.type==='keydown').at(-1);
 assert.equal(raw.mode,'multi');assert.equal(raw.runId,null);
});
console.log(`\n${passed} flow tests passed`);
