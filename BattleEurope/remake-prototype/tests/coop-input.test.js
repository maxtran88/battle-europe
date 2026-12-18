'use strict';
const assert=require('node:assert/strict');
const I=require('../js/input.js');
let passed=0;
function test(name,run){run();passed++;console.log('ok -',name);}
function latch(slot){const faces=[];const profile=I.MULTI[slot];const keys=I.qualifyDirections(I.createInputLatch(()=>false,profile),(h,p)=>faces.push([h,p]),profile);return {keys,faces};}
test('all simultaneous directions, fire aliases and independent latches',()=>{
 for(const a of Object.keys(I.MULTI[0].DIR_CODES))for(const b of Object.keys(I.MULTI[1].DIR_CODES))
 for(const af of I.MULTI[0].FIRE_CODES)for(const bf of I.MULTI[1].FIRE_CODES){
  const p=[latch(0),latch(1)];p[0].keys.keyDown(a,false,0);p[1].keys.keyDown(b,false,0);
  p[0].keys.keyDown(af,false,0);p[1].keys.keyDown(bf,false,0);
  for(let slot=0;slot<2;slot++){p[slot].keys.advance(30);const intent=p[slot].keys.consume();
   assert.equal(intent.heading,I.MULTI[slot].DIR_CODES[slot?b:a]);assert.equal(intent.move,true);assert.equal(intent.fire,true);}
 }
});
test('P1 chatter, release grace and fallback never disturb P2',()=>{
 const a=latch(0).keys,b=latch(1).keys;
 b.keyDown('ArrowUp',false,0);b.keyDown('Enter',false,0);b.advance(30);
 a.keyDown('KeyA',false,50);a.keyDown('Backspace',false,55);a.advance(150);assert.equal(a.consume().move,false);
 a.advance(151);assert.equal(a.consume().heading,1);
 assert.equal(b.consume().heading,2);assert.equal(b.consume().fire,true);
 a.keyDown('KeyD',false,170);a.advance(200);a.keyUp('KeyD',210);a.advance(299);assert.equal(a.consume().heading,3);
 a.advance(300);assert.equal(a.consume().heading,1);assert.equal(b.consume().heading,2);
});
test('qualification and release boundaries work independently for both players',()=>{
 for(const slot of [0,1])for(const code of Object.keys(I.MULTI[slot].DIR_CODES)){
  const {keys,faces}=latch(slot);keys.keyDown(code,false,0);assert.equal(faces.at(-1)[0],I.MULTI[slot].DIR_CODES[code]);
  keys.advance(29);assert.equal(keys.consume().move,false);keys.advance(30);assert.equal(keys.consume().move,true);
  keys.keyUp(code,100);keys.advance(189);assert.equal(keys.consume().move,true);keys.advance(190);assert.equal(keys.consume().move,false);
 }
});
test('both airstrike profiles latch edges once, and clear removes queued actions',()=>{
 for(const slot of [0,1])for(const code of I.MULTI[slot].AIR_CODES){
  const {keys}=latch(slot);keys.keyDown(code,false,0);keys.keyDown(code,true,1);
  assert.equal(keys.consume().airstrike,true);assert.equal(keys.consume().airstrike,false);
  keys.keyUp(code,20);keys.keyDown(code,false,30);keys.clear();assert.equal(keys.consume().airstrike,false);
 }
});
console.log(`\n${passed} co-op input tests passed`);
