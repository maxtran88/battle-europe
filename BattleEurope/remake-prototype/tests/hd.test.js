'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const boot = require('./browser-harness');

const hd = () => boot({search:'?theme=hd'});
const resolve = name => path.join(__dirname,'../assets',name);
const plain = v => JSON.parse(JSON.stringify(v));
const regions = b => new Set(b.draws.map(d => d.region).filter(Boolean));

test('HD menu uses the full-frame menu background without changing Classic or Neon', () => {
  const hdMenu = hd();
  hdMenu.frames();
  const background = hdMenu.draws.find(d => d.file === 'hd-menu-background.webp');
  assert.deepEqual([background.x, background.y, background.w, background.h], [0, 0, 1600, 1200]);
  assert.equal(hdMenu.texts.find(t => t.text === 'TANK ARENA HD').x, 405);
  assert.equal(hdMenu.evaluate('menuLayout()[0].x'), 55, 'HD menu buttons use the left dark space');
  for (const theme of ['classic', 'neon']) {
    const b = boot({search:`?theme=${theme}`});
    b.frames();
    assert.ok(!b.draws.some(d => d.file === 'hd-menu-background.webp'), `${theme} keeps its background`);
  }
  hdMenu.startSingle();
  hdMenu.frames();
  assert.ok(!hdMenu.draws.some(d => d.file === 'hd-menu-background.webp'), 'gameplay keeps its own background');
});

test('theme switch works by keyboard and mouse, persists, and supports a URL override', () => {
  const b = boot();
  b.frames();
  assert.equal(b.flow.theme,'classic');
  assert.equal(regions(b).size,0);
  b.tap('KeyT');
  b.frames(20);
  assert.equal(b.flow.theme,'hd');
  assert.ok(b.texts.some(t => t.text === 'TANK ARENA HD'));
  assert.ok(b.draws.some(d => d.file === 'hd-menu-background.webp'));
  assert.equal(boot({storage:b.storage}).flow.theme,'hd');
  assert.equal(boot({storage:b.storage,search:'?theme=classic'}).flow.theme,'classic');
  b.click(1275,77);
  assert.equal(b.flow.theme,'neon');
  assert.equal(boot({storage:b.storage}).flow.theme,'neon');
  assert.equal(boot({search:'?theme=neon'}).flow.theme,'neon');
  b.click(1275,77);
  assert.equal(b.flow.theme,'classic');
});

test('renderer waits for the atlas and recovers to classic if it cannot be loaded', () => {
  for (const fail of [false,true]) {
    let scheduled = 0;
    let atlas;
    const b = boot({search:'?theme=hd',globals:{
      requestAnimationFrame:() => ++scheduled,
      Image:class {
        set src(url) {
          if (url.endsWith('tank-arena-hd.png')) atlas=this;
          else {this.complete=true;this.onload();}
        }
      }
    }});
    assert.ok(atlas);
    assert.equal(scheduled,0);
    atlas.complete=true;
    if (fail) atlas.onerror(); else atlas.onload();
    assert.equal(scheduled,1);
    assert.equal(b.flow.theme,fail?'classic':'hd');
  }
});

test('atlas entries fit the image without overlap and cover terrain for every map and both factions', () => {
  const b = hd();
  const png = fs.readFileSync(resolve('tank-arena-hd.png'));
  const width = png.readUInt32BE(16), height = png.readUInt32BE(20);
  const art = b.evaluate('HD');
  const rects = Object.entries(art.regions);
  for (const [i,[name,[x,y,w,h]]] of rects.entries()) {
    assert.ok(x>=0 && y>=0 && x+w<=width && y+h<=height,name);
    for (const [prev,[xx,yy,ww,hh]] of rects.slice(0,i))
      assert.ok(x+w<=xx || xx+ww<=x || y+h<=yy || yy+hh<=y,`${name} overlaps ${prev}`);
  }
  for (const level of b.data.levels) {
    for (const meta of Object.values(level.tiles)) {
      assert.ok(art.regions['ground/'+meta.file] || b.evaluate(`images['${meta.file}']?.complete`),meta.file);
      if (b.logic.isTallTile(meta) && !art.regions[meta.file])
        assert.ok(b.evaluate(`images['${meta.file}']?.complete`),`${meta.file} Classic fallback preload`);
    }
  }
  const {playerTiers,tanks,items} = b.data.manifest;
  for (const {file,w,h} of [...tanks.bomber,...Object.values(items)])
    assert.deepEqual(Array.from(art.regions[file].slice(2)),[w*3,h*3],file);
  for (const [side, tiers] of Object.entries(playerTiers))
    for (const [tier,frames] of tiers.entries())
      for (const [heading,meta] of frames.entries())
        for (const key of [meta.file,'enemy/'+side+'/'+tanks['enemy'+tier][heading].file]) {
          assert.ok(art.regions[key] && art.vehicles[key],key);
          const [,,mx,my,cx,cy] = art.vehicles[key];
          const [dx,dy] = [[1,.5],[-1,.5],[-1,-.5],[1,-.5]][heading];
          assert.ok((mx-cx)*dx>0 && Math.abs((my-cy)*dx-(mx-cx)*dy)<.0002,key);
        }
});

test('both campaign directions keep every cell, draw HD scenery, and animate water without changing game state', () => {
  for (const [side,map] of [['allies',0],['german',19]]) {
    const b=hd();
    b.evaluate(`faction='${side}';startGame()`);
    b.frames();
    assert.equal(b.data.levels.length,20);
    assert.equal(b.flow.game.mapIndex,map);
    assert.equal(b.flow.game.cells.length,1024);
    assert.deepEqual(plain(b.flow.game.cells),plain(b.data.levels[map].cells));
    const original = plain(b.flow.game);
    const first = regions(b);
    assert.ok(first.has('item-1up.png') && first.has('item-fire.png') && first.has('item-upgrade.png'));
    assert.ok([...first].some(key=>key.startsWith('water')));
    assert.ok(!b.draws.some(d=>/^(tile-|tank-(player|enemy|bomber)|item-)/.test(d.file)));
    assert.ok(first.has(b.data.manifest.playerTiers[side][0][b.flow.game.player.heading].file));
    b.draws.length=0;
    b.evaluate('drawGame(11)');
    const later = regions(b);
    assert.notDeepEqual([...later].filter(k=>k.startsWith('water')),[...first].filter(k=>k.startsWith('water')));
    assert.deepEqual(plain(b.flow.game),original);
    b.evaluate('level=1;startGame()');
    b.frames();
    assert.ok(b.draws.some(d=>/^(snow\/)?ground\//.test(d.region||'')),'level 2 draws HD ground');
  }
});

test('HD renders all 20 maps in both campaign directions for solo and co-op', () => {
  const b=hd();
  for (const faction of ['allies','german']) for (const mode of ['single','multi'])
    for (let level=0;level<20;level++) {
      b.evaluate(`faction='${faction}';selectedMode='${mode}';level=${level};startGame()`);
      b.frames();
      assert.equal(b.flow.theme,'hd');
      assert.equal(b.flow.game.level,level,`${faction} ${mode} level ${level+1}`);
      assert.equal(b.flow.game.mapIndex,faction==='allies'?level:19-level);
      assert.equal(b.flow.game.players.length,mode==='multi'?2:1);
      const hasGround=b.draws.some(d=>d.region?.startsWith('ground/'));
      const hasClassicFallback=b.evaluate("Object.values(game.tiles).some(meta=>!HD.regions['ground/'+meta.file]&&images[meta.file]?.complete)");
      assert.ok(hasGround||hasClassicFallback,`${faction} ${mode} level ${level+1} terrain fallback`);
      assert.ok(b.draws.some(d=>d.region?.startsWith('tank-player')),`${faction} ${mode} level ${level+1} HD tank`);
      const muzzle=b.evaluate(`{const p=game.players[0],meta=DATA.manifest.playerTiers[faction][p.upgrade][p.heading],v=HD.vehicles[meta.file],m=tankMuzzle(p,p.heading,'player');[m.x,m.y,v[2],STEP_Y+v[3]]}`);
      assert.deepEqual(muzzle.slice(0,2),muzzle.slice(2),`${faction} ${mode} level ${level+1} HD muzzle`);
    }
});

test('snow campaign maps use preloaded snow ground and matching approved props', () => {
  const b=hd();
  for(const map of [10,16,17,18]) for(const side of ['allies','german']) {
    b.evaluate(`faction='${side}';level=${side==='allies'?map:19-map};startGame()`);
    b.frames();
    assert.ok(b.draws.some(d=>d.region?.startsWith('snow/ground/')),`${side} map ${map+1} snow ground`);
  }
  const art=b.evaluate('HD.regions');
  for(const file of ['tile-s352.png','tile-s353.png','tile-s596.png','tile-s611.png','tile-s800.png','tile-s314.png'])
    assert.ok(art['snow/'+file],file);
  b.draws.length=0;
  b.evaluate("{faction='allies';level=16;startGame();game.mapIndex=16;const meta=Object.values(DATA.levels[16].tiles).find(v=>HD.walls[v.file]);drawTerrain(meta,4,4,200,300,true)}");
  assert.ok(b.draws.at(-1)?.region?.startsWith('snow/wall/'),'winter wall uses joined snow surface');
  b.draws.length=0;
  b.evaluate("{faction='allies';level=10;startGame();game.mapIndex=10;const meta=Object.values(DATA.levels[10].tiles).find(v=>HD.fences[v.file]);drawTerrain(meta,4,4,200,300,true)}");
  assert.ok(b.draws.at(-1)?.region?.startsWith('snow/fence/'),'winter fence uses tileable snow rail');
  b.draws.length=0;
  b.evaluate("{faction='allies';level=16;startGame();game.mapIndex=16;const meta=Object.values(DATA.levels[16].tiles).find(v=>HD.snowSandbags[v.file]);drawTerrain(meta,4,4,200,300,true)}");
  assert.ok(b.draws.at(-1)?.region?.startsWith('snow/sandbag/'),'winter sandbag uses joined snow surface');
});

test('HD HQ uses both approved eagle halves at the Classic footprints across both campaigns', () => {
  const b=hd(), art=b.evaluate('HD');
  assert.deepEqual(plain(b.evaluate('L.HQ_CELLS')),[[30,15],[31,15],[30,16],[31,16]]);
  for(const [file,size] of [['tile-26.png',[108,111]],['tile-27.png',[108,135]]])
    assert.deepEqual(Array.from(art.regions[file].slice(2)),size,file);
  for(const side of ['allies','german']) for(let level=0;level<20;level++) {
    b.evaluate(`faction='${side}';selectedMode='single';level=${level};startGame()`);
    assert.equal(b.evaluate('game.tiles[game.cells[15*32+31]].file'),'tile-27.png',`${side} ${level+1} HQ right`);
    assert.equal(b.evaluate('game.tiles[game.cells[16*32+30]].file'),'tile-26.png',`${side} ${level+1} HQ left`);
    b.draws.length=0;
    b.evaluate('drawTerrain(game.tiles[game.cells[15*32+31]],31,15,100,100,true)');
    assert.equal(b.draws.at(-1)?.region,'tile-27.png',`${side} ${level+1} HD HQ render`);
  }
});

test('every unsupported tall prop falls back to its preloaded Classic sprite', () => {
  const b=hd();
  b.evaluate('startGame()');
  const art=b.evaluate('HD'), slots=new Map();
  for(const level of b.data.levels) for(const meta of Object.values(level.tiles))
    if(b.logic.isTallTile(meta)&&!art.regions[meta.file]&&!art.walls[meta.file]&&!art.fences[meta.file]) slots.set(meta.file,meta);
  assert.ok(slots.size>0);
  for(const meta of slots.values()) {
    b.draws.length=0;
    b.evaluate(`drawTerrain(DATA.levels.flatMap(l=>Object.values(l.tiles)).find(m=>m.file==='${meta.file}'),0,0,100,100,true)`);
    assert.equal(b.draws.at(-1)?.file,meta.file,meta.file);
  }
});

test('all 237 classified missing prop slots now have an HD mapping', () => {
  const b=hd(), report=fs.readFileSync(path.join(__dirname,'../../../TankArenaHD-MISSING-GROUPS.txt'),'utf8');
  const membership=report.split('Slot membership (slot IDs omit the common tile-s prefix):')[1].split('Assembly caveat:')[0];
  const slots=[...membership.matchAll(/(?:^|\n)[^\n]*?: ([\d,]+)/g)].flatMap(([,ids])=>ids.split(',').map(Number));
  const art=b.evaluate('HD');
  assert.equal(new Set(slots).size,237);
  for(const slot of slots) {
    const file=`tile-s${slot}.png`;
    assert.ok(art.regions[file]||art.walls[file]||art.fences[file],file);
  }
});

test('wall damage uses the original BLD chain and HD art for each stage', () => {
  const b=hd();
  b.startSingle();
  b.evaluate(`{const x=19,y=16,index=y*32+x;
    if(game.cells[index]!==52) throw Error('expected the original section of concrete wall');
    globalThis.wallFrames=[game.tiles[game.cells[index]].file];
    for(let i=0;i<2;i++){
      L.transformTile(game,x,y,1);
      registerCollapses(game.events);
      wallFrames.push(game.tiles[game.cells[index]].file);
    }
  }`);
  const stages=plain(b.evaluate('wallFrames'));
  assert.deepEqual(stages,['tile-52.png','tile-66.png','tile-92.png']);
  b.frames();
  const draw=regions(b);
  assert.ok([...draw].some(key=>key.endsWith(stages[1])),'old wall drawn while it collapses');
  assert.ok(draw.has('ground/'+stages[2]) && draw.has(stages[2]),'rubble drawn under collapse');
});

test('joined walls omit the internal end cap, and adjacent palms keep distinct stable variants', () => {
  const b=hd();
  b.startSingle();
  const wall = plain(b.evaluate(`{
    const meta=game.tiles[52];
    drawTerrain(meta,19,16,0,0,true);
    drawTerrain(meta,19,31,0,0,true);
    HD.walls[meta.file]
  }`));
  assert.deepEqual(wall,[2,3]);
  assert.deepEqual(b.draws.map(d=>d.region),['wall/2/tile-52.png','tile-52.png']);
  b.draws.length=0;
  b.evaluate(`{
    const meta=game.tiles[34];
    for (const [x,y] of [[5,5],[4,4],[5,4],[6,4],[4,5],[6,5],[4,6],[5,6],[6,6],[5,5]])
      drawTerrain(meta,x,y,300,400,true);
  }`);
  const palms = b.draws.map(d=>d.region);
  assert.equal(palms[0],palms.at(-1));
  assert.ok(!palms.slice(1,-1).includes(palms[0]));
  assert.equal(new Set(palms).size,4);
  assert.ok(b.draws.every(d=>d.x===214 && d.y===280),'variants share the original cell placement');
});

test('fences attach only to reciprocal boundaries and the tower uses its Classic anchor', () => {
  const b=hd();
  b.startSingle();
  b.evaluate(`{
    const x=20,y=15;
    game.cells[y*32+x]=40;
    game.cells[y*32+x-1]=40;
    game.cells[y*32+x+1]=47;
    game.cells[(y+1)*32+x]=41;
    drawTerrain(game.tiles[40],x,y,240,300,true);
    drawTerrain(game.tiles[39],x,y,240,300,true);
    drawTerrain(game.tiles[39],x,y,240,300,false);
  }`);
  const [fence,hdTower,classicTower] = b.draws;
  assert.equal(fence.region,'fence/wood/01/7');
  assert.equal(hdTower.region,'tile-39.png');
  for(const field of ['x','y','w','h']) assert.equal(hdTower[field],classicTower[field]);
});

test('sandbags connect along the original cells and damaged tower art keeps its anchor', () => {
  const b=hd();
  b.startSingle();
  b.evaluate(`{
    for(const [x,y] of [[15,2],[16,2],[15,3],[16,13],[16,14],[17,31]])
      drawTerrain(game.tiles[36],x,y,300,400,true);
    drawTerrain(game.tiles[39],16,12,300,400,true);
    drawTerrain(game.tiles[39],16,12,300,400,true,true);
  }`);
  assert.deepEqual(b.draws.map(d=>d.region),[
    'sandbag/13/3','sandbag/01/0','sandbag/23/0','sandbag/23/2','sandbag/23/0','sandbag/01/0',
    'tile-39.png','damage/tile-39.png',
  ]);
  assert.ok(b.draws.slice(0,6).every(d=>d.x===246 && d.y===304));
  for(const field of ['x','y','w','h']) assert.equal(b.draws[6][field],b.draws[7][field]);
});

test('HD sand and road blend on opposite sides of their shared edge', () => {
  const b=hd();
  b.startSingle();
  b.frames();
  const draw=regions(b);
  assert.ok(draw.has('edge/sand/0') && draw.has('edge/road/1'));
  assert.ok(draw.has('edge/sand/2') && draw.has('edge/road/3'));
});

test('HD co-op draws two tanks, reward icons, tracks, dust and unmodified shell artwork', () => {
  const b=hd();
  b.startMulti();
  b.down('KeyF'); b.down('Enter');
  b.frames();
  assert.equal(b.draws.filter(d=>d.region?.startsWith('tank-playerAllies')).length,2);
  assert.equal(b.draws.filter(d=>d.file==='shell-damage1.png').length,2);
  b.up('KeyF');b.up('Enter');
  b.evaluate(`{const p=game.players[0];game.items.push({kind:'upgrade',x:p.x,y:p.y,t:30});
    Object.assign(p,{fromX:p.x-1,moveStartTick:0,moveDurTicks:4});
    drawGame(2);
  }`);
  assert.ok(regions(b).has('item-upgrade.png'));
  assert.ok(regions(b).has('dust'));
  assert.ok(b.evaluate('treadMarks.length') > 0);
});

test('original comet head stays aligned in HD for both factions, five tiers and four headings', () => {
  const {sample}=require('../tools/shell_alignment');
  const r=sample(undefined,'?theme=hd');
  assert.equal(r.cases.length,480);
  assert.ok(r.maxHeadError<1e-9 && r.maxAxisError<1e-9);
});

test('each HD enemy class draws the opposing faction pose and launches at its muzzle', () => {
  const b=hd();
  for (const [side,opposing] of [['allies','german'],['german','allies']]) {
    b.evaluate(`faction='${side}';startGame()`);
    for (let cls=0;cls<5;cls++) for (let heading=0;heading<4;heading++) {
      b.draws.length=0;
      b.calls.length=0;
      const file=b.data.manifest.tanks['enemy'+cls][heading].file;
      const key='enemy/'+opposing+'/'+file;
      const [, , mx, my] = b.evaluate(`HD.vehicles['${key}']`);
      const [dx,dy]=[[1,.5],[-1,.5],[-1,-.5],[1,-.5]][heading];
      b.evaluate(`{
        game.tick=10;acc=0;
        const enemy={cls:${cls},x:25,y:16,heading:${heading},hp:1};
        const shell={spawnTick:10,owner:'enemy',shooterId:null,lifeId:null,
          ox:25,oy:16,x:25,y:16,heading:${heading},type:1};
        game.enemies=[enemy];game.shells=[shell];
        playEvents([{kind:'fire',ent:enemy,owner:'enemy',playerId:null,lifeId:null,
          x:25,y:16,heading:${heading},type:1}]);
        drawGame(10);
        drawShell(shell,L.shellVisualPos(shell,10),10,0,0);
        drawShell(shell,L.shellVisualPos(shell,13),13,0,0);
      }`);
      assert.ok(regions(b).has(key),key);
      const [spawn,flight]=b.calls.filter(call=>call.name==='translate').slice(-2).map(call=>call.args);
      const expected=[486+mx,1107+27+my];
      for (let i=0;i<2;i++) {
        assert.ok(Math.abs(spawn[i]-expected[i])<1e-9,key);
        assert.ok(Math.abs(flight[i]-expected[i]-54*[dx,dy][i])<1e-9,key);
      }
    }
  }
});
