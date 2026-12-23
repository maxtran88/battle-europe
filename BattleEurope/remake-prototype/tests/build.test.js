'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'../../..'),prototype=path.join(__dirname,'..');
const offline=fs.readFileSync(path.join(root,'BattleEurope/BattleEurope.html'));
const pages=fs.readFileSync(path.join(root,'docs/index.html'));
assert.ok(offline.equals(pages),'offline and Pages builds must be byte-identical');
assert.equal(fs.readFileSync(path.join(root,'docs/.nojekyll'),'utf8'),'');
const html=offline.toString('utf8');
assert.ok(!/<(?:script|img|link)[^>]+(?:src|href)=["'](?!data:)/i.test(html),'no external markup references');
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);assert.equal(scripts.length,9);
const sandbox={window:{}};vm.runInNewContext(scripts[0],sandbox);
const files=fs.readdirSync(path.join(prototype,'assets')).filter(f=>f.endsWith('.png'));
assert.equal(files.length,737);
const neonFiles=fs.readdirSync(path.join(prototype,'assets/neon')).map(file=>'neon/'+file);
files.push(...neonFiles);
assert.equal(Object.keys(sandbox.window.BE_ASSETS).length,files.length+9);
for(const file of files)assert.equal(sandbox.window.BE_ASSETS[file],'data:image/png;base64,'+fs.readFileSync(path.join(prototype,'assets',file)).toString('base64'),file);
assert.equal(sandbox.window.BE_ASSETS['hd-menu-background.webp'],'data:image/webp;base64,'+fs.readFileSync(path.join(prototype,'assets/hd-menu-background.webp')).toString('base64'));
for(const name of ['TITLE.mp3','OPTION.mp3','WAR1.mp3','WAR2.mp3','WAR3.mp3','WAR4.mp3','TANKBOMB.wav','HBOMB.wav']){
 const file='audio/'+name,mime=name.endsWith('.mp3')?'audio/mpeg':'audio/wav';
 assert.equal(sandbox.window.BE_ASSETS[file],`data:${mime};base64,`+fs.readFileSync(path.join(prototype,'assets',file)).toString('base64'),file);
}
for(const [i,file] of ['assets/data.js','assets/tank-arena-hd.js','js/input.js','js/logic.js','js/debuglog.js','js/audio.js','js/neon.js','js/main.js'].entries())
 assert.equal(scripts[i+1].trim(),fs.readFileSync(path.join(prototype,file),'utf8').trim(),file);
const boot=require('./browser-harness');
for(const htmlFile of ['BattleEurope/BattleEurope.html','docs/index.html']){
 const b=boot({html:path.join(root,htmlFile)});b.startMulti();assert.equal(b.flow.screen,'playing');
 b.down('KeyF');b.down('Enter');assert.deepEqual(Array.from(b.flow.game.players,p=>p.fireTimer),[4,4]);
 b.frames();assert.equal(b.draws.filter(d=>/^tank-playerAllies/.test(d.file)).length,2);
 assert.equal(b.draws.filter(d=>d.file==='shell-damage1.png').length,2,'both embedded shell sprites draw');
 const hd=boot({html:path.join(root,htmlFile),search:'?theme=hd'});hd.startSingle();hd.frames();
 assert.ok(hd.draws.some(d=>d.file==='tank-arena-hd.png'&&d.region?.startsWith('ground/')),'embedded HD terrain');
 const neon=boot({html:path.join(root,htmlFile),search:'?theme=neon'});neon.startSingle();neon.frames();
 assert.ok(neon.draws.some(d=>d.file==='neon/wall-atlas.png'),'embedded Neon walls');
}
for(const htmlFile of ['BattleEurope/BattleEurope.html','docs/index.html'])for(const theme of ['classic','hd']){
 const r=require('../tools/shell_alignment').sample(path.join(root,htmlFile),'?theme='+theme);
 assert.equal(r.cases.length,480);assert.ok(r.maxHeadError<1e-9&&r.maxAxisError<1e-9,'embedded muzzle alignment');
}
console.log(`Self-contained offline + Pages builds verified: ${pages.length} bytes each, ${files.length} PNGs, 8 audio assets, HD terrain, Neon walls and co-op startup/fire`);
