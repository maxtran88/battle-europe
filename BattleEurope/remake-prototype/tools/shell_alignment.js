'use strict';
// Sample the real renderer; the PIL sheet consumes these draw calls, not a second positioning formula.
const fs=require('node:fs'),path=require('node:path');
const boot=require('../tests/browser-harness');
const DIRS=[[1,.5],[-1,.5],[-1,-.5],[1,-.5]];
function sample(html, search) {
  const b=boot({html,search}),cases=[];
  for(const side of ['allies','german']) {
    b.evaluate(`faction='${side}';selectedMode='single';startGame()`);
    for(let tier=0;tier<5;tier++)for(let heading=0;heading<4;heading++)
      for(const damage of [1,2,4])for(const moving of [false,true]) {
        const meta=b.data.manifest.playerTiers[side][tier][heading];
        b.evaluate(`{game.tick=10;acc=.25/tickHz;game.shells=[];game.events=[];
          Object.assign(game.player,{x:20,y:16,fromX:${moving?19:20},fromY:16,moveStartTick:9,
            moveDurTicks:4,heading:${heading},upgrade:${tier},powerTimer:${damage===4?10:0},fireTimer:0});
          globalThis.alignmentOrigin=L.interpPos(game.player,10.25);
          const shot=L.firePlayer(game,game.player);globalThis.alignmentShell=game.shells[0];
          alignmentShell.type=${damage===1?1:2};playEvents([shot]);}`);
        const origin=b.evaluate('iso(alignmentOrigin.x,alignmentOrigin.y)');
        const art=b.flow.theme==='hd'&&b.evaluate(`HD.vehicles['${meta.file}']`);
        const muzzle=art?[art[2],27+art[3]]:[(meta.muzzle[0]-meta.w/2)*3,27+(meta.muzzle[1]-meta.h)*3];
        const [dx,dy]=DIRS[heading],len=Math.hypot(dx,dy),axis=[dx/len,dy/len];
        for(const [phase,time] of [['spawn',10.25],['mid',13]]) {
          b.draws.length=b.calls.length=0;
          b.evaluate(`drawShell(alignmentShell,L.shellVisualPos(alignmentShell,${time}),${time},0,0)`);
          const draw=b.draws.at(-1),translate=b.calls.find(c=>c.name==='translate').args;
          const angle=b.calls.find(c=>c.name==='rotate').args[0];
          const dist=b.evaluate(`L.shellVisualPos(alignmentShell,${time}).dist`)-b.logic.MUZZLE_CELLS;
          const expected=[origin[0]+muzzle[0]+axis[0]*dist*Math.hypot(54,27),
                          origin[1]+muzzle[1]+axis[1]*dist*Math.hypot(54,27)];
          const profile=b.data.manifest.shells[damage];
          const head=[translate[0]+Math.cos(angle)*(draw.x+profile.headX)-Math.sin(angle)*(draw.y+profile.headY),
                      translate[1]+Math.sin(angle)*(draw.x+profile.headX)+Math.cos(angle)*(draw.y+profile.headY)];
          const delta=head.map((x,i)=>x-expected[i]);
          cases.push({side,tier,heading,damage,moving,phase,meta,origin:Array.from(origin),muzzle,axis,
            draw,translate,angle,expected,head,headError:Math.hypot(...delta),
            axisError:Math.abs(delta[0]*axis[1]-delta[1]*axis[0])});
        }
      }
  }
  return {cases,maxHeadError:Math.max(...cases.map(c=>c.headError)),maxAxisError:Math.max(...cases.map(c=>c.axisError))};
}
if(require.main===module) {
  const result=sample(process.argv[3]);
  const out=path.join(__dirname,'../../',process.argv[2]==='--before'?'SHELL-ALIGNMENT-BEFORE.json':'SHELL-ALIGNMENT.json');
  fs.writeFileSync(out,JSON.stringify(result,null,1)+'\n');
  console.log(`${result.cases.length} renderer samples: head error ${result.maxHeadError.toFixed(3)}px; perpendicular ${result.maxAxisError.toFixed(3)}px`);
}
module.exports={sample};
