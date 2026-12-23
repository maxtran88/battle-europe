'use strict';
/* Battle Europe HD remake prototype — canvas renderer + menu flow.
 * Design resolution 1600x1200 (Max's chosen size). Logic in logic.js.
 * Controls mirror the patched DOSBox version:
 *   Up/W=NW  Right/D=NE  Down/S=SE  Left/A=SW  Space/Ctrl=fire
 *   Alt/Shift/X=airstrike (edge-triggered)
 *   Esc=pause/back  N=nearest/smooth toggle
 */
const W = 1600, H = 1200;
const STEP_X = 54, STEP_Y = 27;           // 3x original 18x9 iso step
const SPRITE_SCALE = 3;                   // assets baked x3, drawn 1:1
const HUD_H = 120;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const DATA = window.BE_DATA, L = window.BE_LOGIC;
const params = new URLSearchParams(location.search);
const tickHz = parseFloat(params.get('tick')) || L.CONFIG.tickHz;
const HD = window.BE_HD;
const HD_MENU_BG = 'hd-menu-background.webp';
const THEMES = ['classic', 'hd', 'neon'];
let theme = 'classic';
try {
  const saved = localStorage.getItem('be-theme');
  if (THEMES.includes(saved)) theme = saved;
} catch {}
if (THEMES.includes(params.get('theme'))) theme = params.get('theme');
const neonEnabled = () => theme === 'neon';

const images = {};
function loadImages(done) {
  const files = new Set();
  const walk = o => { if (o && typeof o === 'object') {
    if (o.file) files.add(o.file); else Object.values(o).forEach(walk); } };
  walk(DATA.manifest);
  walk(BE_NEON);
  walk(HD?.atlas);
  files.add(HD_MENU_BG);
  for (const level of DATA.levels || []) walk(level.tiles);
  let left = files.size;
  for (const f of files) {
    const im = images[f] = new Image();
    im.onload = () => { if (--left === 0) done(); };
    im.onerror = () => { delete images[f]; im.onload(); };
    im.src = (window.BE_ASSETS && window.BE_ASSETS[f]) || ('assets/' + f);
  }
}

let screen = 'menu'; // menu|help|faction|password|europe|copyprot|playing|paused|won|lost|top10|exit
let menuSel = 0, factionSel = 0, faction = 'allies';
const factionName = side => neonEnabled() ? BE_NEON.names[side] : side.toUpperCase();
const hqName = () => neonEnabled() ? 'energy core' : 'HQ';
const enemyFaction = () => faction === 'allies' ? 'german' : 'allies';
let helpReturn = 'menu';
let selectedMode = 'single', modeMenuSel = 0, ready = [false,false], readyOrigin = 'faction';
let releasedFrames = 0, pageFocused = true, runId = 0;
const rawDown = new Set(), blockedUntilUp = new Set();
let playerInputs = [], playerTrackers = [];
let password = '', passwordMsg = '';
let level = 0, carry = null, pauseSel = 0;
let musicOn = true, soundOn = true, muted = false;
const audio = BE_AUDIO();
let copyProtDone = false, copyInput = '', copyPage = 0, copyLine = 0;
let top10 = null, nameInput = '';
try { top10 = JSON.parse(localStorage.getItem('be-top10')) || null; } catch (e) {}
if (!top10) top10 = L.TOP10_SEED.map(e => ({ ...e }));
let game = null, smooth = false;
let passwordSel = 11, copySel = 11; // digit-pad focus (11 = OK)
let screenSince = performance.now(), lastScreen = screen;
let mouseX = -1, mouseY = -1;
let cam = null;   // smoothed camera {x,y} in iso px
const recoils = new Map(); // per-tank render effects
const shellOrigins = new WeakMap(); // muzzle captured at fire time, independent of later tank changes
const treadMarks = [];
const lastTread = new WeakMap();
const ITEM_LABELS = { '1up': 'Extra life', bomb: 'Diamond bomb', fire: 'Airstrike +1',
  time: 'Freeze', pow: 'Power', shield: 'Shield', gate: 'HQ gate',
  speed: 'Speed', score5: 'Score +5', score10: 'Score +10', upgrade: 'Upgrade' };
const itemLabel = kind => kind === 'gate' && neonEnabled() ? 'Energy core gate' : ITEM_LABELS[kind];
let pickupNotice = null;
function fireOnKeyDown(slot = 0) {
  const shot = L.firePlayer(game, game.players[slot]);
  if (!shot) return false;
  playEvents([shot]);
  return true;
}
function playEvents(events) {
  for (const e of events) {
    const slot = game?.players.findIndex(p=>p.id===e.playerId);
    const controls = playerInputs[slot];
    if (e.kind === 'death' || e.kind === 'respawn') fencePlayer(slot);
    if (e.kind === 'item' || e.kind === 'noAirstrike') {
      const notice = { player: game.players[slot], label: e.kind === 'item' ?
        'Picked up: ' + itemLabel(e.item) : 'No airstrikes', until: performance.now()+2000 };
      if (controls) controls.notice = notice;
      if (game.mode === 'single') pickupNotice = {...notice,label:itemLabel(e.item)};
    }
    if (['moveBlocked','fire','item','playerHit','death','respawnWait','noAirstrike','airstrike','hq'].includes(e.kind)) {
      const {kind,ent,type,...detail}=e;
      debugLog.add(kind,{...detail,level:game.level,tick:game.tick,
        ...(kind==='fire'?{shellType:type}:{}), desiredHeading:controls?.keys.desiredHeading ?? null});
    }
  }
  registerRecoils(events); registerCollapses(events); audio.play(events);
}

function registerRecoils(events) {
  const now = performance.now();
  for (const e of events)
    if (e.kind === 'fire' && e.ent) {
      const muzzle = tankMuzzle(e.ent, e.heading, e.owner);
      recoils.set(e.ent, { start: now, heading: e.heading, type: e.type, muzzle });
      const sh = game.shells.find(s => s.spawnTick === game.tick && s.owner === e.owner &&
        s.shooterId === e.playerId && s.lifeId === e.lifeId && s.ox === e.x && s.oy === e.y);
      if (sh) {
        const v = L.interpPos(e.ent, game.tick + acc * tickHz);
        const [sx, sy] = iso(v.x, v.y), [ox, oy] = iso(e.x, e.y);
        const [ux, uy] = SCREEN_DIR[e.heading];
        // Replace the generic logic muzzle with the displayed sprite's muzzle once, at launch.
        shellOrigins.set(sh, { x: sx - ox + muzzle.x - ux * STEP_X * L.MUZZLE_CELLS,
          y: sy - oy + muzzle.y - uy * STEP_X * L.MUZZLE_CELLS });
      }
    }
}
const collapses = new Map(); // "x,y" -> {fromMeta, start} render-only
function registerCollapses(events) {
  const now = performance.now();
  for (const e of events)
    if (e.kind === 'terrain' && game) {
      const fromMeta = game.tiles[String(e.from)];
      if (L.isTallTile(fromMeta)) // only tall walls/houses/fences
        collapses.set(e.x + ',' + e.y, { x: e.x, y: e.y, fromMeta,
                                         start: now });
    }
}
let gameKeys = BE_INPUT.qualifyDirections(BE_INPUT.createInputLatch(fireOnKeyDown), faceInputHeading);
function bindingProfile(slot, mode = selectedMode) { return mode === 'multi' ? BE_INPUT.MULTI[slot] : BE_INPUT.SOLO; }
function keyOwner(code, mode = selectedMode) {
  if (code === 'Backspace') return 0;
  for (let slot=0;slot<(mode==='multi'?2:1);slot++) {
    const p=bindingProfile(slot,mode);
    if (Object.hasOwn(p.DIR_CODES,code)||p.FIRE_CODES.includes(code)||p.AIR_CODES.includes(code)) return slot;
  }
  return -1;
}
function configureInputs() {
  playerInputs=game.players.map((p,slot)=>{
    const profile=bindingProfile(slot,game.mode);
    const keys=BE_INPUT.qualifyDirections(BE_INPUT.createInputLatch(()=>fireOnKeyDown(slot),profile),
      (h,preview)=>faceInputHeading(h,preview,slot),profile);
    return {keys,profile,previewOrigin:null,lastKey:null,lastKeyAt:0,notice:null};
  });
  gameKeys=playerInputs[0].keys;
  playerTrackers=game.players.map(()=>BE_DEBUG.trackPlayer(debugLog,L));
}
function fencePlayer(slot) {
  const controls=playerInputs[slot]; if (!controls) return;
  controls.keys.clear(); controls.previewOrigin=null;
  for (const code of rawDown) if (keyOwner(code,game.mode)===slot) blockedUntilUp.add(code);
  const p=game.players[slot];p.stepRequested=p.queuedFire=false;
}
function clearGameKeys() { for(let slot=0;slot<playerInputs.length;slot++) fencePlayer(slot); }
function changeScreen(next) {
  clearGameKeys();
  for(const code of rawDown) blockedUntilUp.add(code);
  if(next==='ready'){ready=[false,false];releasedFrames=0;}
  screen=next;
  syncAudio();
}
function trackPlayers(tickFloat,levelStart=false) {
  game.players.forEach((p,i)=>{if(p.alive)playerTrackers[i](game,playerInputs[i].keys.desiredHeading,tickFloat,levelStart,p);});
}
const debugLog = BE_DEBUG.createLog({
  clock: () => performance.now(),
  storage: () => window.localStorage,
  header: {
    startedAt: new Date().toISOString(),
    build: window.BE_BUILD || 'source',
    userAgent: window.navigator?.userAgent || '',
    tickHz, schemaVersion:2, controlProfiles:['single','multi-p1','multi-p2'],
  },
});
const addLog=debugLog.add;
debugLog.add=(type,fields={})=>{
  const inRun=game&&(['playing','paused','won','lost','europe','campaignWon','top10','copyprot'].includes(screen)||
    (screen==='help'&&helpReturn==='paused'));
  addLog(type,{runId:inRun?runId:null,mode:inRun?game.mode:selectedMode,...fields});
};
window.__beLog = debugLog.entries;
addEventListener('pagehide', () => debugLog.flush(true));
document.addEventListener?.('visibilitychange', () => {
  debugLog.add('visibility', { state: document.visibilityState });
  if (document.hidden) debugLog.flush(true);
});

function syncAudio() {
  const scene = screen === 'help' ? helpReturn : screen;
  let track;
  if (scene === 'menu') track = 'TITLE';
  else if (['mode', 'faction', 'password', 'ready'].includes(scene)) track = 'OPTION';
  else if (scene === 'playing' || scene === 'paused') track = 'WAR' + (game.mapIndex % 4 + 1);
  audio.sync(track, musicOn, soundOn, muted);
}
function unlockAudio() {
  audio.unlock();
  syncAudio();
}
function toggleAudio() {
  if (pauseSel === 2) musicOn = !musicOn;
  else if (pauseSel === 3) soundOn = !soundOn;
  else if (pauseSel === 4) muted = !muted;
  syncAudio();
}

function loadTop10() {
  try { top10=JSON.parse(localStorage.getItem(selectedMode==='multi'?'be-top10-multi':'be-top10'))||null; } catch { top10=null; }
  if(!top10)top10=selectedMode==='multi'?Array.from({length:10},()=>({name:'----------',score:0})):L.TOP10_SEED.map(e=>({...e}));
}
function startGame() {
  clearGameKeys(); loadTop10();
  const seed=((Math.random()*1e9)|0)||1993;
  game=L.createGame(DATA,{mode:selectedMode,faction,level,config:{tickHz},seed});
  runId++;cam=null;coopView=null;worldBounds=null;acc=0;lastTickFloat=0;
  recoils.clear();collapses.clear();treadMarks.length=0;configureInputs();changeScreen('playing');
  debugLog.add('runStart',{runId,mode:game.mode,playerIds:game.players.map(p=>p.id),faction,level,mapIndex:game.mapIndex,seed});
  trackPlayers(game.tick,true);
}
function startNextLevel() {
  clearGameKeys();game=L.nextLevel(DATA,game,{seed:((Math.random()*1e9)|0)||1993});level=game.level;
  cam=null;coopView=null;worldBounds=null;acc=0;lastTickFloat=0;
  recoils.clear();collapses.clear();treadMarks.length=0;configureInputs();changeScreen('playing');trackPlayers(game.tick,true);
}
function launchGame(origin) {
  if(selectedMode==='multi'){readyOrigin=origin;changeScreen('ready');} else startGame();
}
function europeScreen(next) {
  // Europe-map interstitial between levels: DISPLAYS the next level's
  // passcode as info only — Enter/click/Esc starts, never type it.
  // Fresh starts skip this screen entirely (factionPick -> startGame).
  carry = next;
  changeScreen('europe');
}
function europeContinue() {
  if (L.CONFIG.copyProtection && !copyProtDone) {
    copyPage = 1 + Math.floor(Math.random() * 24);
    copyLine = 1 + Math.floor(Math.random() * 40);
    copyInput = ''; copySel = 11; changeScreen('copyprot');
  } else if (carry) { const f = carry; carry = null; f(); }
  else changeScreen('menu');
}

let showLastInput = true, lastKey = null, lastKeyAt = 0;
function faceInputHeading(heading, preview, slot=0) {
  const p=game?.players[slot], controls=playerInputs[slot];
  if(!p||!controls)return;
  const tickFloat=game.tick+acc*tickHz;
  if(p.alive&&p.hp>0){
    if(preview){
      if(controls.previewOrigin?.player!==p)controls.previewOrigin={player:p,heading:p.heading};
      if(heading!==p.heading)recoils.delete(p);p.heading=heading;
    }else{
      if(controls.previewOrigin?.player===p)p.heading=controls.previewOrigin.heading;
      controls.previewOrigin=null;
      if(heading!==null){if(heading!==p.heading)recoils.delete(p);L.facePlayer(game,heading,tickFloat,p);}
    }
  }
  playerTrackers[slot]?.(game,controls.keys.desiredHeading,tickFloat,false,p);
}
function openHelp(origin){helpReturn=origin;changeScreen('help');}
function readyBack(){changeScreen(readyOrigin);}
function pauseGame(){pauseSel=0;changeScreen('paused');if(game)trackPlayers(game.tick+acc*tickHz);}
function loseFocus(){
  debugLog.add('blur',{screen,tick:game?.tick});pageFocused=false;
  if(screen==='playing'&&game.mode==='multi')pauseGame();else clearGameKeys();
  rawDown.clear();blockedUntilUp.clear();
  if(screen==='ready'){ready=[false,false];releasedFrames=0;}
}
addEventListener('blur',loseFocus);
addEventListener('focus',()=>{pageFocused=true;});
addEventListener('click', unlockAudio, { capture: true });
document.addEventListener?.('visibilitychange',()=>{
  if(document.hidden)loseFocus();else pageFocused=document.hasFocus?.()??true;
});
addEventListener('keydown',e=>{
  if (!e.repeat) unlockAudio();
  const code=e.code==='NumpadEnter'&&screen!=='playing'&&screen!=='ready'?'Enter':e.code;
  const slot=keyOwner(e.code,screen==='playing'?game.mode:selectedMode);
  debugLog.add('keydown',{code:e.code,repeat:!!e.repeat,screen,tick:game?.tick,
    playerId:['playing','ready'].includes(screen)&&slot>=0?'p'+(slot+1):null,quarantined:blockedUntilUp.has(e.code)});
  if(!e.repeat)rawDown.add(e.code);
  if(!e.repeat){lastKey=e.code;lastKeyAt=performance.now();if(['playing','ready'].includes(screen)&&playerInputs[slot]){
    playerInputs[slot].lastKey=e.code;playerInputs[slot].lastKeyAt=performance.now();}}
  if(code==='F9'){e.preventDefault();if(!e.repeat){debugLog.flush(true);BE_DEBUG.download(debugLog.exportData(),document,URL,setTimeout);}return;}
  if(code==='F8'){e.preventDefault();if(!e.repeat)showLastInput=!showLastInput;return;}
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Enter','AltLeft','AltRight','ControlLeft','ControlRight'].includes(code)||
    (screen==='playing'&&code==='Backspace'))e.preventDefault();
  if(blockedUntilUp.has(e.code))return;
  if(selectedMode==='multi'&&(e.ctrlKey||e.metaKey||e.altKey))return;
  if(screen==='playing'){
    if(slot>=0&&game.players[slot]?.alive&&game.players[slot].hp>0)
      playerInputs[slot].keys.keyDown(e.code,e.repeat,e.timeStamp??performance.now());
    if(code==='Escape'&&!e.repeat)pauseGame();
    if(code==='KeyN'&&!e.repeat)smooth=!smooth;
    return;
  }
  if(e.repeat&&['Space','Enter','Escape','KeyN'].includes(code))return;
  if(code==='KeyN'&&!e.repeat)smooth=!smooth;
  const up=code==='ArrowUp'||code==='KeyW', down=code==='ArrowDown'||code==='KeyS';
  const confirm=code==='Enter'||code==='Space';
  if(screen==='menu'){
    if(code==='KeyT'&&!e.repeat)toggleTheme();
    if(up)menuSel=(menuSel+3)%4;if(down)menuSel=(menuSel+1)%4;
    if(confirm)menuPick();if(code==='Escape')changeScreen('exit');
  }else if(screen==='mode'){
    if(up)modeMenuSel=(modeMenuSel+2)%3;if(down)modeMenuSel=(modeMenuSel+1)%3;
    if(confirm)modePick();if(code==='Escape')changeScreen('menu');
  }else if(screen==='faction'){
    if(code==='ArrowLeft'||code==='KeyA')factionSel=0;
    if(code==='ArrowRight'||code==='KeyD')factionSel=1;
    if(confirm)factionPick();if(code==='Escape')changeScreen('mode');
  }else if(screen==='password'){
    if(/^Digit\d$/.test(code)&&password.length<4)password+=code.slice(5);
    if(code==='Backspace')password=password.slice(0,-1);
    if(code==='Escape')changeScreen('mode');
    passwordSel=padNav(passwordSel,code);
    if(code==='Space')padPress('password',PAD_KEYS[passwordSel]);
    if(code==='Enter')submitPassword();
  }else if(screen==='ready'){
    if(!e.repeat&&slot>=0&&bindingProfile(slot,'multi').FIRE_CODES.includes(e.code))ready[slot]=true;
    if(code==='KeyH'&&!e.repeat)openHelp('ready');if(code==='Escape')readyBack();
  }else if(screen==='help'){
    if(['Escape','Enter','Space','Backspace'].includes(code)){e.preventDefault();changeScreen(helpReturn);}
  }else if(screen==='paused'){
    if(up)pauseSel=(pauseSel+5)%6;if(down)pauseSel=(pauseSel+1)%6;
    if(code==='Escape')changeScreen('playing');
    if(confirm)pausePick();
    if(!e.repeat&&['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(code)&&pauseSel>=2&&pauseSel<=4)
      toggleAudio();
  }else if(screen==='europe'&&['Enter','Space','Escape'].includes(code))europeContinue();
  else if(screen==='copyprot'){
    if(code==='Escape'){carry=null;copyInput='';changeScreen('menu');}
    if(/^Digit\d$/.test(code)&&copyInput.length<6)copyInput+=code.slice(5);
    if(code==='Backspace')copyInput=copyInput.slice(0,-1);
    copySel=padNav(copySel,code);if(code==='Space')padPress('copyprot',PAD_KEYS[copySel]);if(code==='Enter')submitCopyProt();
  }else if(screen==='won'){
    if(confirm){level=game.level+1;europeScreen(startNextLevel);}if(code==='Escape')changeScreen('menu');
  }else if(screen==='lost'||screen==='campaignWon'){
    if(confirm){nameInput='';changeScreen('top10');}if(code==='Escape')changeScreen('menu');
  }else if(screen==='top10'){
    if(code==='Escape')changeScreen('menu');
    if(/^Key[A-Z]$/.test(code)&&nameInput.length<10)nameInput+=code.slice(3);
    else if(/^Digit\d$/.test(code)&&nameInput.length<10)nameInput+=code.slice(5);
    else if(code==='Period'&&nameInput.length<10)nameInput+='.';
    else if(code==='Space'&&nameInput.length<10)nameInput+=' ';
    else if(code==='Backspace')nameInput=nameInput.slice(0,-1);
    else if(code==='Enter'){
      if(game&&L.qualifiesTop10(top10,game.score)){
        top10=L.insertTop10(top10,nameInput||(game.mode==='multi'?'TEAM':'PLAYER'),game.score);
        try{localStorage.setItem(game.mode==='multi'?'be-top10-multi':'be-top10',JSON.stringify(top10));}catch{}
      }changeScreen('menu');
    }
  }else if(screen==='exit'&&['Enter','Escape'].includes(code))changeScreen('menu');
});
addEventListener('keyup',e=>{
  const slot=keyOwner(e.code,screen==='playing'?game.mode:selectedMode);
  debugLog.add('keyup',{code:e.code,screen,tick:game?.tick,playerId:['playing','ready'].includes(screen)&&slot>=0?'p'+(slot+1):null,quarantined:blockedUntilUp.has(e.code)});
  rawDown.delete(e.code);if(blockedUntilUp.delete(e.code))return;
  if(screen==='playing'&&slot>=0&&e.code!=='Backspace'){
    playerInputs[slot].keys.keyUp(e.code,e.timeStamp??performance.now());trackPlayers(game.tick+acc*tickHz);
  }
});
/* ---- modern menu UI: layouts shared by drawing + mouse hit-tests ---- */
const PAD_KEYS = ['1','2','3','4','5','6','7','8','9','DEL','0','OK'];
function menuLayout() {
  const hdMenu = hdMenuBackground();
  return MENU_ITEMS.map((_, i) => ({ x: hdMenu ? 55 : 470, y: 512 + i * 132, w: hdMenu ? 690 : 660, h: 104 }));
}
const themeButton = { x: 1030, y: 48, w: 490, h: 58 };
function toggleTheme() {
  const choices = images[HD?.atlas.file]?.complete ? THEMES : ['classic', 'neon'];
  theme = choices[(choices.indexOf(theme) + 1) % choices.length];
  try { localStorage.setItem('be-theme', theme); } catch {}
}
function factionLayout() {
  return [{ x: 210, y: 400, w: 540, h: 560 },
          { x: 850, y: 400, w: 540, h: 560 }];
}
function padLayout(cx, top) {
  const bw = 150, bh = 92, gap = 18;
  return PAD_KEYS.map((k, i) => ({
    x: cx - (bw * 3 + gap * 2) / 2 + (i % 3) * (bw + gap),
    y: top + Math.floor(i / 3) * (bh + gap), w: bw, h: bh, key: k }));
}
function pauseLayout() {
  return [0, 1, 2, 3, 4, 5].map(i => ({ x: 520, y: 400 + i * 108, w: 560, h: 96 }));
}
function helpBackLayout() { return { x: 620, y: 1046, w: 360, h: 72 }; }
function continueLayout() { return { x: 620, y: 880, w: 360, h: 92 }; }
function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}
function padNav(sel, code) {
  const col = sel % 3, row = Math.floor(sel / 3);
  if (code === 'ArrowLeft' || code === 'KeyA')
    return row * 3 + (col + 2) % 3;
  if (code === 'ArrowRight' || code === 'KeyD')
    return row * 3 + (col + 1) % 3;
  if (code === 'ArrowUp' || code === 'KeyW')
    return ((row + 3) % 4) * 3 + col;
  if (code === 'ArrowDown' || code === 'KeyS')
    return ((row + 1) % 4) * 3 + col;
  return sel;
}
function submitPassword() {
  const hit = L.resolvePasscode(parseInt(password || '0', 10),
                                L.CONFIG.originalPasscodeBug);
  if (hit) { faction = hit.faction; level = hit.level;
             passwordMsg = ''; launchGame('password'); }
  else { passwordMsg = 'Invalid code — try again, or Esc to cancel';
         password = ''; }
}
function submitCopyProt() {
  if (copyInput.length !== 6) return;
  copyProtDone = true;
  if (carry) { const f = carry; carry = null; f(); }
}
function padPress(which, key) {
  if (which === 'password') {
    if (key === 'DEL') password = password.slice(0, -1);
    else if (key === 'OK') submitPassword();
    else if (password.length < 4) password += key;
  } else {
    if (key === 'DEL') copyInput = copyInput.slice(0, -1);
    else if (key === 'OK') submitCopyProt();
    else if (copyInput.length < 6) copyInput += key;
  }
}
function pausePick(){
  if(pauseSel===0)changeScreen('playing');else if(pauseSel===1)openHelp('paused');
  else if(pauseSel<=4)toggleAudio();
  else{menuSel=selectedMode==='multi'?1:0;changeScreen('menu');}
}
function menuPick(){
  if(menuSel<2){selectedMode=menuSel===0?'single':'multi';modeMenuSel=0;ready=[false,false];changeScreen('mode');}
  else if(menuSel===2)openHelp('menu');else changeScreen('exit');
}
function modePick(){
  if(modeMenuSel===0)changeScreen('faction');
  else if(modeMenuSel===1){password='';passwordMsg='';changeScreen('password');}
  else changeScreen('menu');
}
function factionPick(){faction=factionSel===0?'allies':'german';level=0;launchGame('faction');}
function modeLayout(){return [0,1,2].map(i=>({x:470,y:512+i*132,w:660,h:104}));}
function readyLayout(){return [{x:210,y:610,w:540,h:104},{x:850,y:610,w:540,h:104},
  {x:420,y:900,w:360,h:92},{x:820,y:900,w:360,h:92}];}
function readyPick(i){if(i<2)ready[i]=true;else if(i===2)openHelp('ready');else readyBack();}
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return [(e.clientX - r.left) * W / r.width,
          (e.clientY - r.top) * H / r.height];
}
canvas.addEventListener('mousemove', e => {
  [mouseX, mouseY] = canvasPos(e);
  let hover = false;
  if (screen === 'menu') {
    hover = inRect(mouseX, mouseY, themeButton);
    menuLayout().forEach((r, i) => {
      if (inRect(mouseX, mouseY, r)) { menuSel = i; hover = true; } });
  } else if (screen === 'mode')
    modeLayout().forEach((r,i)=>{if(inRect(mouseX,mouseY,r)){modeMenuSel=i;hover=true;}});
  else if (screen === 'ready')
    readyLayout().forEach(r=>{if(inRect(mouseX,mouseY,r))hover=true;});
  else if (screen === 'faction')
    factionLayout().forEach((r, i) => {
      if (inRect(mouseX, mouseY, r)) { factionSel = i; hover = true; } });
  else if (screen === 'password')
    padLayout(W / 2, 560).forEach((r, i) => {
      if (inRect(mouseX, mouseY, r)) { passwordSel = i; hover = true; } });
  else if (screen === 'copyprot')
    padLayout(W / 2, 600).forEach((r, i) => {
      if (inRect(mouseX, mouseY, r)) { copySel = i; hover = true; } });
  else if (screen === 'paused')
    pauseLayout().forEach((r, i) => {
      if (inRect(mouseX, mouseY, r)) { pauseSel = i; hover = true; } });
  else if (screen === 'help') hover = inRect(mouseX, mouseY, helpBackLayout());
  else if (['europe', 'won', 'lost', 'campaignWon', 'exit'].includes(screen))
    hover = inRect(mouseX, mouseY, continueLayout());
  canvas.style.cursor = hover ? 'pointer' : 'default';
});
canvas.addEventListener('click', e => {
  const [x, y] = canvasPos(e);
  if (screen === 'menu') {
    if (inRect(x, y, themeButton)) toggleTheme();
    menuLayout().forEach((r, i) => {
      if (inRect(x, y, r)) { menuSel = i; menuPick(); } });
  } else if (screen === 'mode')
    modeLayout().forEach((r,i)=>{if(inRect(x,y,r)){modeMenuSel=i;modePick();}});
  else if (screen === 'ready')
    readyLayout().forEach((r,i)=>{if(inRect(x,y,r))readyPick(i);});
  else if (screen === 'faction')
    factionLayout().forEach((r, i) => {
      if (inRect(x, y, r)) { factionSel = i; factionPick(); } });
  else if (screen === 'password') {
    padLayout(W / 2, 560).forEach((r, i) => {
      if (inRect(x, y, r)) { passwordSel = i; padPress('password', r.key); } });
    if (inRect(x, y, { x: 620, y: 1046, w: 360, h: 72 })) {
      changeScreen('mode');
    }
  } else if (screen === 'copyprot') {
    padLayout(W / 2, 600).forEach((r, i) => {
      if (inRect(x, y, r)) { copySel = i; padPress('copyprot', r.key); } });
    if (inRect(x, y, { x: 620, y: 1046, w: 360, h: 72 })) {
      carry = null; copyInput = ''; changeScreen('menu');
    }
  }
  else if (screen === 'paused')
    pauseLayout().forEach((r, i) => {
      if (inRect(x, y, r)) { pauseSel = i; pausePick(); } });
  else if (screen === 'help' && inRect(x, y, helpBackLayout())) changeScreen(helpReturn);
  else if (screen === 'europe') europeContinue(); // click anywhere starts
  else if ((screen === 'won' || screen === 'lost' ||
            screen === 'campaignWon') && inRect(x, y, continueLayout()))
    dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter' }));
  else if (screen === 'exit' && inRect(x, y, continueLayout()))
    changeScreen('menu');
});

function iso(x, y) { return [(x - y) * STEP_X, (x + y) * STEP_Y]; }

function hdEnabled() {
  return theme === 'hd' && !!images[HD?.atlas.file]?.complete;
}
function hdMenuBackground() {
  return hdEnabled() && !!images[HD_MENU_BG]?.complete && images[HD_MENU_BG].naturalWidth !== 0;
}
function vehicleKey(meta, enemy) {
  if (enemy && meta.file.startsWith('tank-enemy'))
    return 'enemy/' + (faction === 'allies' ? 'german' : 'allies') + '/' + meta.file;
  return meta.file;
}
function drawHD(key, x, y, w, h) {
  const region = HD.regions[key];
  if (!region) return false;
  ctx.drawImage(images[HD.atlas.file], ...region, x, y, w ?? region[2], h ?? region[3]);
  return true;
}
function availableArt(original, replacement) {
  return replacement && images[replacement.file]?.complete && images[replacement.file].naturalWidth !== 0
    ? replacement : original;
}

function drawSprite(meta, cx, bottomY, hd = false, replacement) {
  meta = availableArt(meta, replacement);
  if (!meta) return;
  const w = meta.w * SPRITE_SCALE, h = meta.h * SPRITE_SCALE;
  // meta.anchor: native px from sprite top to diamond bottom-tip line
  const top = meta.anchor ? bottomY - meta.anchor * SPRITE_SCALE
                          : bottomY - h;
  if (hd && drawHD(meta.file, cx - w / 2, top, w, h)) return true;
  const im = images[meta.file];
  if (!im || !im.complete) return;
  const left = (meta.left ?? meta.w / 2) * SPRITE_SCALE;
  if (meta.flip) {
    ctx.save();
    ctx.translate(cx, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(im, -left, top, w, h);
    ctx.restore();
  } else if (meta.source) {
    ctx.drawImage(im, ...meta.source, cx - left, top, w, h);
  } else ctx.drawImage(im, cx - left, top, w, h);
  return true;
}

function drawTerrain(meta, x, y, cx, bottomY, hd, damaged = false) {
  const winter = hd && [10, 16, 17, 18].includes(game.mapIndex);
  const snowKey = winter && 'snow/' + meta.file;
  const snowFence = winter && HD.fences[meta.file];
  if (snowFence) {
    const [kind, dirs] = snowFence;
    let state = 0;
    for (const [i, dir] of dirs.entries()) {
      const [dx, dy] = GROUND_EDGES[dir], nx = x + dx, ny = y + dy;
      if (nx < 0 || nx >= 32 || ny < 0 || ny >= 32) continue;
      const file = game.tiles[game.cells[ny*32+nx]]?.file;
      if (HD.fences[file]?.[1].includes(dir ^ 1)) state += 3**i;
      else if (HD.walls[file]?.includes(dir ^ 1)) state += 2*3**i;
    }
    const key = `snow/fence/${kind}/${dirs.join('')}/${state}`;
    if (HD.regions[key]) {
      const [, , width, height] = HD.regions[key];
      return drawHD(key, cx - width / 2, bottomY - height);
    }
  }
  if (winter && HD.walls[meta.file]) {
    const dirs = HD.walls[meta.file];
    let joined = 0;
    if (dirs.includes(1) && x < 31 && HD.walls[game.tiles[game.cells[y*32+x+1]]?.file]?.includes(0)) joined |= 1;
    if (dirs.includes(3) && y < 31 && HD.walls[game.tiles[game.cells[(y+1)*32+x]]?.file]?.includes(2)) joined |= 2;
    const key = `snow/wall/${joined}/${meta.file}`;
    if (HD.regions[key]) {
      const [, , width, height] = HD.regions[key];
      return drawHD(key, cx - width / 2, bottomY - height);
    }
  }
  const snowSandbag = winter && HD.snowSandbags[meta.file];
  if (snowSandbag) {
    const adjacent = GROUND_EDGES.flatMap(([dx,dy],dir)=>{
      const nx=x+dx,ny=y+dy;
      if(nx<0||nx>=32||ny<0||ny>=32)return [];
      const next=game.tiles[game.cells[ny*32+nx]]?.file;
      return HD.snowSandbags[next]?.includes(dir^1)?[dir]:[];
    });
    const dirs=adjacent.length===2?adjacent:snowSandbag;
    const joined=Number(dirs.includes(1)&&adjacent.includes(1))+2*Number(dirs.includes(3)&&adjacent.includes(3));
    const key=`snow/sandbag/${dirs.join('')}/${joined}`;
    if(HD.regions[key]) {
      const [, , width, height]=HD.regions[key];
      return drawHD(key,cx-width/2,bottomY-height);
    }
  }
  if (snowKey && HD.regions[snowKey])
    return drawHD(snowKey, cx - meta.w * SPRITE_SCALE / 2,
      bottomY - meta.anchor * SPRITE_SCALE, meta.w * SPRITE_SCALE, meta.h * SPRITE_SCALE);
  const breaking = hd && damaged && 'damage/' + meta.file;
  if (breaking && HD.regions[breaking])
    return drawHD(breaking, cx - meta.w * SPRITE_SCALE / 2, bottomY - meta.anchor * SPRITE_SCALE);
  if (hd && HD.sandbags.includes(meta.file)) {
    const adjacent = GROUND_EDGES.flatMap(([dx,dy], dir) => {
      const nx = x+dx, ny = y+dy;
      if (nx < 0 || nx >= 32 || ny < 0 || ny >= 32) return [];
      return HD.sandbags.includes(game.tiles[game.cells[ny*32+nx]]?.file) ? [dir] : [];
    });
    const dirs = adjacent.length === 2 ? adjacent : adjacent[0] >= 2 ? [2,3] : [0,1];
    const joined = Number(dirs.includes(1) && adjacent.includes(1)) +
      2*Number(dirs.includes(3) && adjacent.includes(3));
    const key = 'sandbag/' + dirs.join('') + '/' + joined;
    const [, , width, height] = HD.regions[key];
    return drawHD(key, cx - width / 2, bottomY - height);
  }
  const fence = hd && HD.fences[meta.file];
  if (fence) {
    const [kind, dirs] = fence;
    let state = 0;
    for (const [i, dir] of dirs.entries()) {
      const [dx, dy] = GROUND_EDGES[dir], nx = x + dx, ny = y + dy;
      if (nx < 0 || nx >= 32 || ny < 0 || ny >= 32) continue;
      const file = game.tiles[game.cells[ny*32+nx]]?.file;
      if (HD.fences[file]?.[1].includes(dir ^ 1)) state += 3**i;
      else if (HD.walls[file]?.includes(dir ^ 1)) state += 2*3**i;
    }
    const shape = damaged && kind === 'wood' ? 'damaged' : state;
    const key = 'fence/' + kind + '/' + dirs.join('') + '/' + shape;
    const [, , width, height] = HD.regions[key];
    return drawHD(key, cx - width / 2, bottomY - height);
  }
  const wall = hd && HD.walls[meta.file];
  if (wall) {
    let joined = 0;
    if (wall.includes(1) && x < 31 && HD.walls[game.tiles[game.cells[y*32+x+1]]?.file]?.includes(0))
      joined |= 1;
    if (wall.includes(3) && y < 31 && HD.walls[game.tiles[game.cells[(y+1)*32+x]]?.file]?.includes(2))
      joined |= 2;
    const key = joined ? 'wall/' + joined + '/' + meta.file : meta.file;
    const [, , width, height] = HD.regions[key];
    return drawHD(key, cx - width / 2, bottomY - height);
  }
  if (hd && HD.palms.includes(meta.file)) {
    const variant = (x & 1) + 2*(y & 1);
    const key = variant ? 'palm/' + variant + '/' + meta.file : meta.file;
    const [, , width] = HD.regions[key];
    return drawHD(key, cx - width / 2, bottomY - meta.anchor * SPRITE_SCALE);
  }
  return drawSprite(meta, cx, bottomY, hd);
}

/* Smooth rendering: logic commits a cell step every N ticks; the
 * original showed a half-step phase in between. We lerp the sprite
 * from the previous cell to the current cell over exactly that step
 * duration (logic.js interpPos), so motion is continuous at rAF rate
 * while logic speeds stay faithful. tickFloat = fractional logic time. */
const SCREEN_DIR = [[1, 0.5], [-1, 0.5], [-1, -0.5], [1, -0.5]]; // iso dirs
function neonVehicle(ent, heading, player) {
  if (!neonEnabled()) return;
  return player ? BE_NEON.players[faction][ent.upgrade]?.[heading] :
    BE_NEON.enemies[enemyFaction()][ent.cls]?.[heading];
}

const GROUND_EDGES = [[-1,0],[1,0],[0,-1],[0,1]];
function drawGroundEdges(d, left, top) {
  const material = HD.ground[d.meta?.file];
  if (!material) return;
  for (const [side, [dx, dy]] of GROUND_EDGES.entries()) {
    const x = d.x + dx, y = d.y + dy;
    if (x < 0 || x >= 32 || y < 0 || y >= 32) continue;
    const neighbor = game.tiles[game.cells[y*32+x]];
    const next = HD.ground[neighbor?.file];
    if (next && next !== material) drawHD('edge/' + next + '/' + side, left, top);
  }
}
function drawTreads(drawables, tickFloat, camX, camY) {
  const lifetime = tickHz * 2.1;
  while (treadMarks.length && tickFloat - treadMarks[0].tick > lifetime) treadMarks.shift();
  for (const {kind, e, v} of drawables) {
    if ((kind !== 'player' && kind !== 'enemy') || v.progress >= 1) continue;
    const [x, y] = iso(v.x, v.y);
    const last = lastTread.get(e);
    if (last && Math.hypot(x - last.x, y - last.y) < 10) continue;
    const [dx, dy] = iso(e.x - e.fromX, e.y - e.fromY);
    if (dx === 0 && dy === 0) continue;
    const mark = {x, y, angle: Math.atan2(dy, dx), tick: tickFloat};
    lastTread.set(e, mark);
    treadMarks.push(mark);
  }
  ctx.save();
  for (const mark of treadMarks) {
    const age = (tickFloat - mark.tick) / tickHz;
    ctx.save();
    ctx.translate(mark.x - camX, mark.y - camY + 6);
    ctx.rotate(mark.angle);
    ctx.globalAlpha = Math.max(0, .30 * (1 - age / 2.1));
    ctx.fillStyle = '#574937';
    ctx.fillRect(-6, -10, 10, 3);
    ctx.fillRect(-6, 7, 10, 3);
    ctx.restore();
  }
  ctx.restore();
}
function tankMuzzle(ent, heading, owner) {
  const classic = owner === 'player' ? DATA.manifest.playerTiers[faction][ent.upgrade][heading] :
    DATA.manifest.tanks['enemy' + Math.min(ent.cls, 4)][heading];
  const meta = availableArt(classic, neonVehicle(ent, heading, owner === 'player'));
  const vehicle = hdEnabled() && HD.vehicles[vehicleKey(classic, owner !== 'player')];
  if (vehicle) return { x: vehicle[2], y: STEP_Y + vehicle[3] };
  return { x: (meta.muzzle[0] - meta.w / 2) * SPRITE_SCALE,
    y: STEP_Y + (meta.muzzle[1] - (meta.anchor || meta.h)) * SPRITE_SCALE };
}
function shellVisualProfile(type, powered = false) {
  return DATA.manifest.shells[type * (powered ? 2 : 1)];
}
function drawShell(sh, v, tickFloat, camX, camY) {
  const [sx, sy] = iso(v.x, v.y);
  const [ux, uy] = SCREEN_DIR[sh.heading];
  const shooter = game.mode === 'single' ? game.player :
    game.players.find(p => p.id === sh.shooterId && p.lifeId === sh.lifeId && p.alive);
  const powered = sh.owner === 'player' && (shooter ? shooter.powerTimer > 0 : game.tick < sh.powerUntilTick);
  const damage = sh.type * (powered ? 2 : 1);
  const profile = availableArt(shellVisualProfile(sh.type, powered),
    neonEnabled() && BE_NEON.shells[sh.owner === 'player' ? faction : enemyFaction()][damage]);
  const im = images[profile.file];
  if (!im || !im.complete) return;
  ctx.save();
  const offset = shellOrigins.get(sh) || { x: 0, y: -30 };
  ctx.translate(sx - camX + offset.x, sy - camY + offset.y);
  ctx.rotate(Math.atan2(uy, ux) - profile.axisAngle);
  ctx.drawImage(im, -profile.headX, -profile.headY, profile.w, profile.h);
  ctx.restore();
}

/* Recoil + muzzle flash for a firing tank (render-only): sprite is
 * offset opposite the heading by logic.js recoilOffset (peak 8 px,
 * 11 px type-2, settled by 220 ms); flash at the barrel tip for
 * 80 ms in original palette colours. Logic/camera untouched. */
function recoilFor(ent, movingPlayer) {
  const rec = recoils.get(ent);
  if (!rec) return { x: 0, y: 0, rec: null, age: 0 };
  const age = performance.now() - rec.start;
  if (age >= L.RECOIL_MS) { recoils.delete(ent); return { x: 0, y: 0, rec: null, age }; }
  // A backward kick against the follow camera looks like reverse travel.
  if (movingPlayer) rec.noKick = true;
  if (rec.noKick) return { x: 0, y: 0, rec, age };
  const off = L.recoilOffset(rec.heading, age, rec.type);
  return { x: off.x, y: off.y, rec, age };
}
function drawMuzzleFlash(cx, cy, rec, age) {
  const f = L.muzzleFlash(age, rec.type);
  if (!f.alpha) return;
  const fx = cx + rec.muzzle.x, fy = cy + rec.muzzle.y;
  ctx.save();
  ctx.globalAlpha = f.alpha;
  ctx.fillStyle = '#ff8c30';
  ctx.beginPath(); ctx.arc(fx, fy, f.radius, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(fx, fy, f.radius * 0.55, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

let coopView=null,worldBounds=null;
function coopWorldBounds(g){
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
  const include=(l,t,r,b)=>{x0=Math.min(x0,l);y0=Math.min(y0,t);x1=Math.max(x1,r);y1=Math.max(y1,b);};
  for(let y=0;y<32;y++)for(let x=0;x<32;x++){
    const[u,v]=iso(x,y);include(u-54,v-27,u+54,v+27);
    const m=g.tiles[g.cells[y*32+x]];
    if(m){const top=v+27-3*(m.anchor||m.h);include(u-1.5*m.w,top,u+1.5*m.w,top+3*m.h);}
  }
  return {x0:x0-56,y0:y0-56,x1:x1+56,y1:y1+56};
}
function computeCoopCamera(g,tickFloat,dt,previous,bounds){
  const points=[];
  for(const p of g.players){
    if(p.alive&&p.hp>0){const v=L.interpPos(p,tickFloat);points.push(iso(v.x,v.y));}
    else if(p.status==='dying'&&p.lives>0){points.push(iso(p.x,p.y));}
    if((p.status==='dying'&&p.lives>0)||(p.status==='waiting'&&p.replacementReserved))
      for(const y of [14,15,16,17])points.push(iso(28,y));
  }
  if(!points.length)return previous||{cx:756,cy:1242,z:1,x:-44,y:750,dwell:0,zooming:false};
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const xmin=Math.min(...xs),xmax=Math.max(...xs),ymin=Math.min(...ys),ymax=Math.max(...ys);
  // Tall tier art, recoil and fixed-size labels require a 112-pixel safe margin.
  const floor=Math.min(1,1376/(bounds.x1-bounds.x0),760/(bounds.y1-bounds.y0));
  const target=Math.max(floor,Math.min(1,1376/Math.max(1,xmax-xmin),760/Math.max(1,ymax-ymin)));
  let z=previous?.z??target,dwell=previous?.dwell??0,zooming=previous?.zooming??false;
  if(target<z){z=target;dwell=0;zooming=false;}
  else{
    let zoomDt=dt;
    if(!zooming&&target>=z+0.02){const before=dwell;dwell+=1000*dt;zooming=dwell>=250;zoomDt=Math.max(0,(dwell-Math.max(250,before))/1000);}
    else if(!zooming)dwell=0;
    if(zooming){z=Math.min(target,z+0.8*zoomDt);if(z===target){zooming=false;dwell=0;}}
  }
  const center=(lo,hi,b0,b1,span,safe)=>{
    const vl=hi-safe/(2*z),vh=lo+safe/(2*z),mid=(lo+hi)/2;
    const ml=b1-b0>=span/z?b0+span/(2*z):(b0+b1)/2;
    const mh=b1-b0>=span/z?b1-span/(2*z):(b0+b1)/2;
    const il=Math.max(vl,ml),ih=Math.min(vh,mh);
    return il<=ih?Math.max(il,Math.min(ih,mid)):Math.max(vl,Math.min(vh,mid));
  };
  const cx=center(xmin,xmax,bounds.x0,bounds.x1,1600,1376),cy=center(ymin,ymax,bounds.y0,bounds.y1,984,760);
  return {cx,cy,z,x:cx-800/z,y:cy-492/z,dwell,zooming};
}
function drawGame(tickFloat,dt=0) {
  const multi=game.mode==='multi';
  const skin = neonEnabled() ? BE_NEON.sprites : null;
  const hd = hdEnabled();
  ctx.imageSmoothingEnabled = hd || smooth;
  const p=game.players[0],pv=L.interpPos(p,tickFloat),[pcx,pcy]=iso(pv.x,pv.y);
  let camX,camY,viewWidth=W,viewHeight=H;
  ctx.fillStyle=hd?'#20251f':'#070a04';ctx.fillRect(0,0,W,H);
  if(multi){
    worldBounds=worldBounds||coopWorldBounds(game);
    if(!coopView||screen==='playing')coopView=computeCoopCamera(game,tickFloat,dt,coopView,worldBounds);
    camX=coopView.x;camY=coopView.y;viewWidth=W/coopView.z;viewHeight=984/coopView.z;
    ctx.save();ctx.beginPath();ctx.rect(0,176,1600,984);ctx.clip();
    ctx.translate(0,176);ctx.scale(coopView.z,coopView.z);
  }else{
    const viewH=H-HUD_H;cam={x:pcx-W/2,y:pcy-viewH/2-HUD_H/2};
    camX=Math.max(-31*STEP_X-60,Math.min(31*STEP_X+60-W,cam.x));
    camY=Math.max(-190,Math.min(62*STEP_Y+40-H,cam.y));
  }

  // Pass 1 (ground): ground diamonds + passable terrain (sand/road/
  // pond and passable palms/bushes) always below tanks — driving
  // into a grove no longer puts the canopy over the tank. Pass 2
  // (depth-sorted): impassable tall overlays (houses/walls/fences,
  // logic.js isTallTile) sort against entities by LOGIC-cell depth
  // (entityDepth), stable through a cell step so draw order never
  // flips mid-traversal beside a tall tile.
  const isTall = L.isTallTile;
  const drawables = [];
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const meta = game.tiles[String(game.cells[y * 32 + x])];
    drawables.push({ depth: x + y - 1000, kind: 'cell', x, y, meta });
    if (isTall(meta))
      drawables.push({ depth: x + y, kind: 'tall', x, y, meta });
    else if (hd && (HD.regions[meta?.file] || ([10,16,17,18].includes(game.mapIndex) && HD.regions['snow/'+meta?.file])))
      drawables.push({ depth: x + y - 800, kind: 'tall', x, y, meta });
  }
  for (const e of game.enemies) {
    const v = L.interpPos(e, tickFloat);
    drawables.push({ depth: L.entityDepth(e), kind: 'enemy', e, v });
  }
  for (const it of game.items) drawables.push({ depth: it.x + it.y + 0.4, kind: 'item', it });
  for(const actor of game.players)if(actor.alive)drawables.push({depth:L.entityDepth(actor),kind:'player',e:actor,v:L.interpPos(actor,tickFloat)});
  for (const sh of game.shells) {
    const v = L.shellVisualPos(sh, tickFloat);
    drawables.push({ depth: L.entityDepth(sh, 0.55), kind: 'shell', sh, v });
  }
  for (const fx of game.effects) drawables.push({ depth: fx.x + fx.y + 0.6, kind: 'fx', fx });
  for (const b of game.bombs || [])
    drawables.push({ depth: b.x + b.y + 0.6, kind: 'bomb', b });
  if (hd) drawables.push({ depth: -900, kind: 'tracks' });
  // Wall collapse (render-only): old tall sprite sinks/fades over the
  // new damaged/rubble sprite, depth-sorted with tall overlays.
  for (const [key, col] of collapses) {
    const anim = L.collapseAnim(performance.now() - col.start);
    if (!anim.active) { collapses.delete(key); continue; }
    drawables.push({ depth: col.x + col.y + 0.05, kind: 'collapse',
                     col, anim });
  }
  drawables.sort((a, b) => a.depth - b.depth);

  for (const d of drawables) {
    if (d.kind === 'cell') {
      const [sx, sy] = iso(d.x, d.y);
      const cx = sx - camX, cy = sy - camY;
      if (cx < -140 || cx > viewWidth + 140 || cy < -320 || cy > viewHeight + 140) continue;
      const meta = d.meta;
      const snowGround = hd && [10,16,17,18].includes(game.mapIndex) && HD.regions['snow/ground/' + meta?.file];
      if (snowGround || (hd && HD.regions['ground/' + meta?.file])) {
        const left = cx - STEP_X - 2, top = cy - STEP_Y - 2;
        drawHD(snowGround ? 'snow/ground/' + meta?.file : 'ground/' + meta?.file, left, top);
        if (!snowGround) drawGroundEdges(d, left, top);
        const phase = tickFloat / tickHz * 2 + (d.x + d.y) * .17;
        const frame = Math.floor(phase);
        if (HD.regions['water0/' + meta?.file]) {
          ctx.globalAlpha = 1 - (phase - frame);
          drawHD('water' + frame % 4 + '/' + meta.file, cx - STEP_X, cy - STEP_Y);
          ctx.globalAlpha = phase - frame;
          drawHD('water' + (frame + 1) % 4 + '/' + meta.file, cx - STEP_X, cy - STEP_Y);
          ctx.globalAlpha = 1;
        }
      } else {
        // Overlap classic ground diamonds by one pixel to close seams.
        ctx.fillStyle = meta?.ground || '#b99a68';
        ctx.beginPath();
        ctx.moveTo(cx, cy - STEP_Y - 1); ctx.lineTo(cx + STEP_X + 1, cy);
        ctx.lineTo(cx, cy + STEP_Y + 1); ctx.lineTo(cx - STEP_X - 1, cy);
        ctx.closePath(); ctx.fill();
        if (!isTall(meta)) drawSprite(meta, cx, cy + STEP_Y, false, skin?.[meta?.sprite]);
      }
      if (L.HQ_CELLS.some(([hx, hy]) => hx === d.x && hy === d.y)) {
        ctx.strokeStyle = 'rgba(255,220,80,0.85)'; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx, cy - STEP_Y); ctx.lineTo(cx + STEP_X, cy);
        ctx.lineTo(cx, cy + STEP_Y); ctx.lineTo(cx - STEP_X, cy);
        ctx.closePath(); ctx.stroke();
      }
    } else if (d.kind === 'tracks') {
      drawTreads(drawables, tickFloat, camX, camY);
    } else if (d.kind === 'tall') {
      const [sx, sy] = iso(d.x, d.y);
      const cx = sx - camX, cy = sy - camY;
      if (cx < -140 || cx > viewWidth + 140 || cy < -320 || cy > viewHeight + 140) continue;
      if (skin) {
        const replacement = BE_NEON.cores[faction][d.meta.sprite] || skin[d.meta.sprite];
        drawSprite(d.meta, cx, cy + STEP_Y, false, replacement);
      } else drawTerrain(d.meta, d.x, d.y, cx, cy + STEP_Y, hd);
    } else if (d.kind === 'enemy' || d.kind === 'player') {
      const ent = d.e;
      const v = d.v;
      const [sx, sy] = iso(v.x, v.y);
      const set = d.kind === 'player'
        ? (faction === 'allies' ? 'playerAllies' : 'playerGerman')
        : (d.e.cls === 5 ? 'bomber' : 'enemy' + Math.min(d.e.cls, 4));
      const rc = recoilFor(ent, d.kind === 'player' && v.progress < 1);
      const isPlayer = d.kind === 'player';
      if (hd) {
        const x = sx - camX, y = sy - camY;
        if (v.progress < 1) {
          const [fromX, fromY] = iso(ent.fromX, ent.fromY);
          ctx.globalAlpha = .65 * Math.sin(Math.PI * v.progress);
          drawHD('dust', (fromX+sx)/2 - camX - 23, (fromY+sy)/2 - camY - 16, 50, 35);
          ctx.globalAlpha = 1;
        }
        if (rc.rec) {
          const fade = rc.age / L.RECOIL_MS;
          ctx.globalAlpha = .52 * (1 - fade);
          drawHD('dust', x+rc.rec.muzzle.x-17, y+rc.rec.muzzle.y-20-fade*15, 34+fade*13, 35+fade*13);
          ctx.globalAlpha = 1;
        }
      }
      if (isPlayer && ent.shieldTimer > 0 && (game.tick % 2 === 0)) ctx.globalAlpha = 0.45;
      // Position interpolates, but the player sprite is selected directly from current facing.
      const visualHeading = isPlayer ? ent.heading : L.visualHeading(ent, v.progress, false);
      const sprites=isPlayer?(DATA.manifest.playerTiers?.[faction]?.[ent.upgrade]||DATA.manifest.tanks[set]):DATA.manifest.tanks[set];
      const meta = sprites[visualHeading];
      const tx = sx - camX + rc.x, ty = sy - camY + STEP_Y + rc.y;
      const key = hd && vehicleKey(meta,!isPlayer);
      const vehicle = hd && HD.vehicles[key];
      const drawn = vehicle ? drawHD(key, tx + vehicle[0], ty + vehicle[1]) :
        drawSprite(meta, tx, ty, hd, neonVehicle(ent, visualHeading, isPlayer));
      const controls=isPlayer?playerInputs[game.players.indexOf(ent)]:null;
      if(isPlayer&&drawn&&(controls.drawnPlayer!==ent||controls.drawnHeading!==visualHeading||controls.drawnUpgrade!==ent.upgrade)){
        controls.drawnPlayer=ent;controls.drawnHeading=visualHeading;controls.drawnUpgrade=ent.upgrade;
        debugLog.add('visualHeading',{playerId:ent.id,lifeId:ent.lifeId,level:game.level,tick:game.tick,tickFloat,
          heading:ent.heading,desiredHeading:controls.keys.desiredHeading,visualHeading,upgrade:ent.upgrade,patRecord:sprites[visualHeading].patRecord,x:ent.x,y:ent.y,
          renderX:v.x,renderY:v.y,zoom:multi?coopView.z:1,
          screenX:multi?800+coopView.z*(sx-coopView.cx):sx-camX,
          screenY:multi?668+coopView.z*(sy-coopView.cy):sy-camY});
      }
      ctx.globalAlpha = 1;
      if (rc.rec) drawMuzzleFlash(sx - camX + rc.x, sy - camY + rc.y,
                                  rc.rec, rc.age);
      if (d.kind === 'enemy' && d.e.hp > 1) {
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(sx - camX + rc.x - 24, sy - camY + rc.y - 86, 48, 8);
        ctx.fillStyle = '#e33';
        ctx.fillRect(sx - camX + rc.x - 23, sy - camY + rc.y - 85,
                     46 * Math.min(1, d.e.hp / 3), 6);
      }
    } else if (d.kind === 'item') {
      const [sx, sy] = iso(d.it.x, d.it.y);
      if (d.it.t < 16 && game.tick % 2 === 0) continue; // expiry blink §6
      const meta = DATA.manifest.items[d.it.kind] ||
                   DATA.manifest.items.gate ||
                   DATA.manifest.items.shield;
      drawSprite(meta, sx - camX, sy - camY + STEP_Y, hd, skin?.[meta?.file]);
    } else if (d.kind === 'shell') {
      drawShell(d.sh, d.v, tickFloat, camX, camY);
    } else if (d.kind === 'fx') {
      const [sx, sy] = iso(d.fx.x, d.fx.y);
      if (d.fx.kind === 'explosion') {
        if (hd) {
          const size = 42 + d.fx.t * 5;
          ctx.globalAlpha = .64 - Math.min(.5,d.fx.t*.045);
          drawHD('dust', sx - camX - size/2, sy - camY - size*.6 - d.fx.t*3, size, size);
          ctx.globalAlpha = 1;
        }
        const meta = DATA.manifest.fx['explosion' + Math.min(3, d.fx.t >> 1)];
        drawSprite(meta, sx - camX, sy - camY + STEP_Y, hd, skin?.[meta?.file]);
      }
    } else if (d.kind === 'collapse') {
      const [sx, sy] = iso(d.col.x, d.col.y);
      const cx = sx - camX, cy = sy - camY;
      if (cx < -140 || cx > viewWidth + 140 || cy < -320 || cy > viewHeight + 140) continue;
      // dust puff at the base, expanding and fading
      ctx.save();
      ctx.globalAlpha = d.anim.dustAlpha;
      if (hd) {
        const r = d.anim.dustRadius;
        drawHD('dust', cx - r, cy + STEP_Y - r, 2*r, 1.35*r);
      } else {
        ctx.fillStyle = '#b8a888';
        for (const [ox, oy, r] of [[-26, -4, 0.55], [0, 0, 0.8],
                                 [26, -4, 0.55], [-12, -10, 0.45],
                                 [14, -10, 0.45]]) {
          ctx.beginPath();
          ctx.ellipse(cx + ox, cy + STEP_Y + oy,
                      d.anim.dustRadius * r, d.anim.dustRadius * r * 0.42,
                      0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
      // old wall sprite sinking into the rubble, fading out
      ctx.globalAlpha = d.anim.oldAlpha;
      if (skin) drawSprite(d.col.fromMeta, cx, cy + STEP_Y + d.anim.sinkPx, false, skin[d.col.fromMeta.sprite]);
      else drawTerrain(d.col.fromMeta, d.col.x, d.col.y, cx, cy + STEP_Y + d.anim.sinkPx, hd, true);
      ctx.globalAlpha = 1;
    } else if (d.kind === 'bomb') {
      const [sx, sy] = iso(d.b.x, d.b.y);
      ctx.fillStyle = '#222';
      ctx.beginPath();
      ctx.arc(sx - camX, sy - camY - 14, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff0';
      ctx.font = 'bold 24px monospace'; ctx.textAlign = 'center';
      ctx.fillText(String(Math.ceil(d.b.fuse / tickHz)),
                   sx - camX, sy - camY - 34);
    }
  }
  if(multi){
    ctx.restore();
    for(const actor of game.players)if(actor.alive){
      const v=L.interpPos(actor,tickFloat),[u,w]=iso(v.x,v.y);
      const x=800+coopView.z*(u-coopView.cx),y=668+coopView.z*(w-coopView.cy);
      ctx.strokeStyle=actor.id==='p1'?'#77baff':'#ffda62';ctx.lineWidth=3;
      ctx.beginPath();ctx.ellipse(x,y+20*coopView.z,44*coopView.z,20*coopView.z,0,0,Math.PI*2);ctx.stroke();
      ctx.textAlign='center';ctx.font='bold 22px monospace';ctx.lineWidth=5;ctx.strokeStyle='#10160c';
      const sprites=DATA.manifest.playerTiers?.[faction]?.[actor.upgrade]||DATA.manifest.tanks[faction==='allies'?'playerAllies':'playerGerman'];
      const skin = availableArt(null, neonVehicle(actor, actor.heading, true));
      const spriteHeight = skin ? (skin.anchor || skin.h) : sprites[actor.heading].h;
      const labelY=y-(spriteHeight*3-27+11)*coopView.z-8;
      ctx.strokeText(actor.id.toUpperCase(),x,labelY);
      ctx.fillStyle=actor.id==='p1'?'#77baff':'#ffda62';ctx.fillText(actor.id.toUpperCase(),x,labelY);
    }
    drawCoopHUD(hd);
  }else drawHUD(hd);
}

function hudText(text,x,y,width,size=22){
  ctx.textAlign='left';ctx.font='bold '+size+'px monospace';
  if(ctx.measureText(text).width>width){ctx.font='bold 18px monospace';}
  ctx.fillText(text,x,y,width);
}
function drawHDHudPlate(height) {
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0,'#263832');
  grad.addColorStop(1,'#172420');
  ctx.fillStyle=grad;
  ctx.fillRect(0,0,W,height);
  ctx.fillStyle='#9d9269';
  ctx.fillRect(0,height-2,W,2);
}
function drawCoopHUD(hd){
  if (hd) drawHDHudPlate(176);
  else {ctx.fillStyle='rgba(0,0,0,0.86)';ctx.fillRect(0,0,1600,176);}
  const danger=L.dangerActive(game);
  const stats=['SCORE '+game.score,'HIGH '+game.hiscore,'ENEMIES '+game.remaining,'AIR '+game.airstrikes,
    'UP PICKUPS '+game.upgradesThisLevel,game.hqDestroyed?hqName().toUpperCase()+' LOST':danger?'DANGER!':hqName().toUpperCase()+' SAFE'];
  ctx.fillStyle='#ffd94d';stats.forEach((t,i)=>hudText(t,16+i*264,32,248));
  game.players.forEach((p,i)=>{
    const x=16+i*792;ctx.strokeStyle=i===0?'#77baff':'#ffda62';ctx.lineWidth=2;ctx.strokeRect(x,48,776,96);
    ctx.fillStyle=i===0?'#77baff':'#ffda62';hudText(p.id.toUpperCase()+'  HP '+p.hp+'/'+p.maxHp+'  LEVEL '+p.upgrade+'/4  SPARES '+p.lives,x+12,76,748,24);
    const effects=[];if(p.alive)for(const[label,n]of[['POWER',p.powerTimer],['SHIELD',p.shieldTimer],['SPEED',p.speedTimer]])
      if(n>0)effects.push(label+' '+Math.ceil(n/tickHz)+'s');
    ctx.fillStyle='#cde5ac';hudText(effects.join('   ')||'No personal effects',x+12,104,748,20);
    const notice=playerInputs[i].notice;
    const status=p.status==='active'?(notice?.player===p&&performance.now()<notice.until?notice.label:'ACTIVE'):
      p.status==='dying'?'RESPAWNING':p.status==='waiting'?'WAITING FOR SPAWN'+(game.respawnStallTicks?' · '+Math.max(0,90-game.respawnStallTicks)+' ticks':''):'OUT THIS LEVEL';
    ctx.fillStyle='#fff';hudText(status,x+12,132,748,20);
  });
  ctx.fillStyle='#cde5ac';[['FREEZE',game.freezeTimer],['GATE',game.gateTimer]].forEach(([label,n],i)=>{
    if(n>0)hudText(label+' '+Math.ceil(n/tickHz)+'s',16+i*388,168,376);
  });
  if(showLastInput){ctx.fillStyle='#c0c2b5';hudText(playerInputs.map((c,i)=>'P'+(i+1)+' '+(c.lastKey||'—')).join('  |  ')+'  Global '+(lastKey||'—'),808,168,776,18);}
  ctx.fillStyle='rgba(0,0,0,0.8)';ctx.fillRect(0,1160,1600,40);ctx.fillStyle='#ddd';
  hudText('P1 WASD · Space/F fire · Q/E air   |   P2 arrows · Enter/Num0 fire · / air   |   Esc pause',24,1187,1552,22);
}

function drawHUD(hd) {
  if (hd) {
    drawHDHudPlate(HUD_H);
    const fields = [
      ['SCORE', String(game.score).padStart(4,'0')], ['HIGH SCORE', String(game.hiscore).padStart(4,'0')],
      ['ENEMIES', game.remaining], ['LIVES', game.lives, '1up'], ['AIR', game.airstrikes, 'fire'],
      ['UPGRADES', game.upgradesThisLevel, 'upgrade'],
    ];
    fields.forEach(([label,value,icon],i) => {
      const x = 36 + i*260;
      if (i) { ctx.fillStyle='#637267'; ctx.fillRect(x-18,18,1,59); }
      if (icon) drawHD(DATA.manifest.items[icon].file,x+139,22,49,38);
      ctx.textAlign='left'; ctx.font='700 17px '+UI.font; ctx.fillStyle='#d6c79e';
      ctx.fillText(label,x,33);
      ctx.font='700 34px '+UI.font; ctx.fillStyle='#f5efe0';
      ctx.fillText(String(value),x,72);
    });
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.72)'; ctx.fillRect(0, 0, W, HUD_H);
    ctx.fillStyle = '#ffd94d'; ctx.font = 'bold 40px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('SCORE ' + String(game.score).padStart(4, '0'), 36, 56);
    ctx.fillText('HISCORE ' + String(game.hiscore).padStart(4, '0'), 470, 56);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 34px monospace';
    ctx.fillText('ENEMY ' + game.remaining, 940, 56);
    ctx.fillText('LIVES ' + game.lives, 1180, 56);
    ctx.fillText('AIR ' + game.airstrikes, 1360, 56);
    ctx.fillText('UP ' + game.upgradesThisLevel, 1500, 56);
  }
  const statuses = ['HP ' + game.player.hp + '/' + game.player.maxHp, 'LEVEL ' + game.upgrade + '/4'];
  for (const [label, timer] of [['FREEZE', game.freezeTimer], ['POWER', game.powerTimer],
    ['SHIELD', game.player.shieldTimer], ['GATE', game.gateTimer], ['SPEED', game.player.speedTimer]])
    if (timer > 0) statuses.push(label + ' ' + Math.ceil(timer / tickHz) + 's');
  ctx.fillStyle = '#cde5ac'; ctx.font = '22px monospace';
  ctx.fillText(statuses.join('   '), 36, 100);
  if (pickupNotice?.player === game.player && performance.now() < pickupNotice.until) {
    ctx.fillStyle = 'rgba(0,0,0,0.85)'; ctx.fillRect(W / 2 - 260, H - 142, 520, 42);
    ctx.fillStyle = '#ffd94d'; ctx.font = 'bold 28px monospace'; ctx.textAlign = 'center';
    ctx.fillText('Picked up: ' + pickupNotice.label, W / 2, H - 112);
  }
  if (L.dangerActive(game) && game.tick % 2 === 0) {
    ctx.fillStyle = '#ff4040'; ctx.font = 'bold 52px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('DANGER!!', W / 2, 150);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.font = '24px monospace';
  ctx.textAlign = 'center';
  if (hd) {
    ctx.fillStyle='#192521'; ctx.fillRect(0,H-46,W,46);
    ctx.fillStyle='#ddd7c3'; ctx.font='20px '+UI.font;
  }
  ctx.fillText(hd ? 'Arrows / WASD move    ·    Space fire    ·    Alt airstrike    ·    Esc pause'
               : 'Arrows/WASD move · Space fire · Alt airstrike · Esc pause · N smooth · F9 save log',
               W / 2, H - 24);
}

/* ---- modern crisp menu UI (vector-drawn, no baked UI art) ---- */
const UI = {
  gold: '#e8c33c', khaki: '#cdbb7a', text: '#f4f1e4', muted: '#a9b08c',
  panel: 'rgba(14,20,9,0.88)', panelEdge: 'rgba(205,187,122,0.38)',
  btn: 'rgba(38,50,24,0.82)', btnSel: 'rgba(84,102,38,0.95)',
  allies: '#5b8dd9', german: '#c84b3c',
  font: '"Segoe UI", system-ui, -apple-system, Arial, sans-serif',
};
function uiT() { // screen transition 0..1, ease-out
  const t = Math.min(1, (performance.now() - screenSince) / 300);
  return 1 - (1 - t) * (1 - t);
}
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function backdrop() {
  if (screen === 'menu' && hdMenuBackground()) {
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(images[HD_MENU_BG], 0, 0, W, H);
    return;
  }
  if (hdEnabled()) {
    ctx.imageSmoothingEnabled = true;
    drawHD('menu', 0, 0, W, H);
    const shade = ctx.createLinearGradient(0, 0, 0, H);
    shade.addColorStop(0, 'rgba(16,24,21,.84)');
    shade.addColorStop(.55, 'rgba(16,24,21,.76)');
    shade.addColorStop(1, 'rgba(16,24,21,.93)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, W, H);
    return;
  }
  const bg = images[DATA.manifest.screens.eurmap.file];
  ctx.fillStyle = '#0a0f05'; ctx.fillRect(0, 0, W, H);
  if (bg && bg.complete) {
    ctx.imageSmoothingEnabled = true; // map is backdrop art only
    ctx.globalAlpha = 0.55;
    ctx.drawImage(bg, 0, 0, W, H);
    ctx.globalAlpha = 1;
  }
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(6,10,3,0.82)');
  g.addColorStop(0.45, 'rgba(6,10,3,0.45)');
  g.addColorStop(1, 'rgba(6,10,3,0.88)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = smooth;
}
function uiBegin() {
  const t = uiT();
  ctx.save();
  ctx.globalAlpha = t;
  ctx.translate(0, (1 - t) * 26);
  try { ctx.letterSpacing = '0px'; } catch (e) {}
}
function uiEnd() { ctx.restore(); }
function titleBlock(eyebrow, title, sub, centerX = W / 2, titleSize = 104) {
  ctx.textAlign = 'center';
  try { ctx.letterSpacing = '10px'; } catch (e) {}
  ctx.fillStyle = UI.khaki;
  ctx.font = '700 30px ' + UI.font;
  ctx.fillText(eyebrow, centerX, 128);
  try { ctx.letterSpacing = '4px'; } catch (e) {}
  ctx.fillStyle = UI.text;
  ctx.font = '800 ' + titleSize + 'px ' + UI.font;
  ctx.shadowColor = 'rgba(0,0,0,0.65)'; ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 5;
  ctx.fillText(title, centerX, 238);
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  try { ctx.letterSpacing = '0px'; } catch (e) {}
  // gold rule under title
  ctx.fillStyle = UI.gold;
  ctx.fillRect(centerX - 150, 272, 300, 5);
  if (sub) {
    ctx.fillStyle = UI.muted;
    ctx.font = '500 34px ' + UI.font;
    ctx.fillText(sub, centerX, 338);
  }
}
function footerHint(text) {
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(244,241,228,0.78)';
  ctx.font = '500 28px ' + UI.font;
  ctx.fillText(text, W / 2, H - 46);
}
function drawButton(r, label, sub, selected, value) {
  const pulse = selected ? 1.015 + 0.006 * Math.sin(performance.now() / 280) : 1;
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(pulse, pulse); ctx.translate(-cx, -cy);
  ctx.shadowColor = selected ? 'rgba(232,195,60,0.45)' : 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = selected ? 26 : 12;
  ctx.shadowOffsetY = 6;
  rr(r.x, r.y, r.w, r.h, 18);
  ctx.fillStyle = selected ? UI.btnSel : UI.btn;
  ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = selected ? 4 : 2;
  ctx.strokeStyle = selected ? UI.gold : UI.panelEdge;
  ctx.stroke();
  if (selected) { // left accent bar + chevron
    ctx.fillStyle = UI.gold;
    rr(r.x + 14, r.y + 16, 8, r.h - 32, 4); ctx.fill();
    ctx.font = '800 44px ' + UI.font;
    ctx.textAlign = 'left'; ctx.fillStyle = UI.gold;
    ctx.fillText('›', r.x + 36, cy + (sub ? 4 : 16));
  }
  ctx.textAlign = 'left';
  try { ctx.letterSpacing = '3px'; } catch (e) {}
  ctx.fillStyle = selected ? '#ffffff' : UI.text;
  ctx.font = '800 46px ' + UI.font;
  ctx.fillText(label, r.x + 78, cy + (sub ? -2 : 16));
  try { ctx.letterSpacing = '0px'; } catch (e) {}
  if (sub) {
    ctx.fillStyle = selected ? '#e6e2c8' : UI.muted;
    ctx.font = '500 27px ' + UI.font;
    ctx.fillText(sub, r.x + 80, cy + 38);
  }
  if (value !== undefined) {
    ctx.textAlign = 'right';
    ctx.font = '800 40px ' + UI.font;
    ctx.fillStyle = value === 'ON' ? '#9fe870' : '#e08a7a';
    ctx.fillText(value, r.x + r.w - 44, cy + 14);
  }
  ctx.restore();
}
function drawPanel(x, y, w, h) {
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
  rr(x, y, w, h, 26);
  ctx.fillStyle = UI.panel; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = 2; ctx.strokeStyle = UI.panelEdge; ctx.stroke();
}
function digitSlots(value, count, cx, y, w = 92, h = 118) {
  const gap = 20, total = count * w + (count - 1) * gap;
  for (let i = 0; i < count; i++) {
    const x = cx - total / 2 + i * (w + gap);
    const active = i === value.length;
    rr(x, y, w, h, 14);
    ctx.fillStyle = 'rgba(10,14,5,0.85)'; ctx.fill();
    ctx.lineWidth = active ? 4 : 2;
    ctx.strokeStyle = active ? UI.gold : UI.panelEdge; ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = '800 72px ' + UI.font;
    ctx.fillStyle = UI.text;
    if (value[i]) ctx.fillText(value[i], x + w / 2, y + h / 2 + 26);
    else if (active && Math.floor(performance.now() / 500) % 2 === 0) {
      ctx.fillStyle = UI.gold;
      ctx.fillRect(x + w / 2 - 22, y + h - 26, 44, 6);
    }
  }
}
function drawPad(cx, top, sel) {
  padLayout(cx, top).forEach((r, i) => {
    const selected = i === sel;
    rr(r.x, r.y, r.w, r.h, 16);
    ctx.fillStyle = selected ? UI.btnSel : UI.btn; ctx.fill();
    ctx.lineWidth = selected ? 4 : 2;
    ctx.strokeStyle = selected ? UI.gold : UI.panelEdge; ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = '800 ' + (r.key.length > 1 ? 36 : 48) + 'px ' + UI.font;
    ctx.fillStyle = r.key === 'OK' ? UI.gold : UI.text;
    ctx.fillText(r.key, r.x + r.w / 2, r.y + r.h / 2 + 17);
  });
}

const MENU_ITEMS = [
  ['SINGLE', 'One tank · original controls'],
  ['MULTI', 'Two local tanks · defend one HQ together'],
  ['HELP', 'Rewards, effects and controls'],
  ['EXIT', 'Leave the game'],
];
function drawMenu() {
  backdrop();
  uiBegin();
  const hd = hdEnabled();
  const menuBg = hdMenuBackground();
  if (hd && !menuBg) {
    for (const [side,heading,x] of [['allies',0,115],['german',1,1155]]) {
      const meta = DATA.manifest.playerTiers[side][3][heading];
      const width = 330, height = width * meta.h / meta.w;
      drawHD('portrait/' + meta.file, x, 740 - height, width, height);
    }
  }
  titleBlock(hd ? 'BATTLE EUROPE' : 'HD REMAKE', hd ? 'TANK ARENA HD' : neonEnabled() ? 'NEON STRIKE' : 'BATTLE EUROPE',
             'Isometric tank warfare · 20 levels', menuBg ? 405 : undefined, menuBg ? 90 : undefined);
  menuLayout().forEach((r, i) =>
    drawButton(r, MENU_ITEMS[i][0], MENU_ITEMS[i][1].replace('HQ', hqName()), i === menuSel));
  const {x,y,w,h} = themeButton;
  rr(x,y,w,h,9); ctx.fillStyle='#23332c'; ctx.fill();
  ctx.strokeStyle='#ae9b70'; ctx.lineWidth=2; ctx.stroke();
  ctx.textAlign='center'; ctx.fillStyle='#eee5cb'; ctx.font='700 23px '+UI.font;
  const name = hd ? 'Tank Arena HD' : neonEnabled() ? 'Neon Strike' : 'Classic';
  ctx.fillText(name + '    ·    T switches theme',x+w/2,y+37);
  footerHint('↑ ↓ / W S select · Enter confirm · Click works too');
  uiEnd();
}
function drawModeMenu(){
  backdrop();uiBegin();titleBlock('CAMPAIGN',selectedMode==='multi'?'MULTI':'SINGLE','Choose a new campaign or enter a level passcode');
  const items=[['NEW GAME',neonEnabled() ? 'Choose a faction' : 'Choose Allies or German'],['PASSWORD','Start this mode at a passcode level'],['BACK','Return to SINGLE / MULTI']];
  modeLayout().forEach((r,i)=>drawButton(r,...items[i],i===modeMenuSel));
  footerHint('Arrows / WASD select · Enter confirm · Esc back');uiEnd();
}
function drawReady(){
  backdrop();uiBegin();titleBlock('LOCAL CO-OP','TWO PLAYERS',factionName(faction)+' · Level '+(level+1)+' · Shared '+hqName()+', score and AIR');
  const lines=[['P1 · BLUE','WASD move · Space / F fire','Q / E airstrike'],['P2 · GOLD','Arrows / numpad move · Enter / Num0 fire','/ or NumDecimal airstrike · Backslash fires too']];
  lines.forEach((row,i)=>{
    const x=i===0?210:850;drawPanel(x,390,540,390);ctx.textAlign='center';ctx.fillStyle=i===0?'#77baff':'#ffda62';ctx.font='800 38px '+UI.font;
    ctx.fillText(row[0],x+270,452);ctx.fillStyle=UI.text;ctx.font='500 25px '+UI.font;
    ctx.fillText(row[1],x+270,512,500);ctx.fillText(row[2],x+270,552,500);
    drawButton(readyLayout()[i],ready[i]?'READY':'READY P'+(i+1),null,ready[i]);
  });
  drawButton(readyLayout()[2],'HELP',null,false);drawButton(readyLayout()[3],'BACK',null,false);
  ctx.textAlign='center';ctx.fillStyle=UI.gold;ctx.font='600 27px '+UI.font;
  ctx.fillText(ready.every(Boolean)?'Both ready — release all controls to start':'Each player: press your FIRE key or click READY',800,842);
  footerHint('H: help · Esc: back · Three spare lives each · Friendly fire off');uiEnd();
}
function drawHelp() {
  backdrop(); uiBegin();
  titleBlock('FIELD GUIDE', 'REWARDS & CONTROLS', 'Drive onto a reward to collect it on arrival');
  const seconds = ticks => (ticks / tickHz).toFixed(1) + 's';
  const guide = [
    ['1up', '+1 spare life for the collector.', 'MULTI: each player has a separate reserve.'],
    ['bomb', 'Destroys enemies in a diamond, radius 8.', 'Instant; no targets means no kills.'],
    ['fire', '+1 shared AIR in MULTI.', 'Strike a 17 × 5 area ahead of its user.'],
    ['time', 'Stops enemies + spawning for ' + seconds(L.CONFIG.freezeTicks) + '.', 'Shells and bomb fuses keep moving.'],
    ['pow', 'Collector: new shots deal 4 damage for ' + seconds(L.CONFIG.powerTicks) + '.', 'Normal shots: 1; max-upgrade shots: 2.'],
    ['shield', 'Collector: blocks damage for ' + seconds(L.CONFIG.shieldTicks) + '.', 'Protects your tank; '+hqName()+' stays vulnerable.'],
    ['gate', 'Blocks enemy tanks + shells near '+hqName()+'.', seconds(L.CONFIG.gateTicks) + '; does not shield your tank.'],
    ['speed', 'Collector: moves twice as fast for ' + seconds(L.CONFIG.speedTicks) + '.', 'Applies to new steps; shots unchanged.'],
    ['score5', '+5 score. Immediate.', 'Also updates the session high score.'],
    ['score10', '+10 score. Immediate.', 'Also updates the session high score.'],
    ['upgrade', 'Collector: level +1 and full HP (max 4).', 'Level 4: 2 damage; capped pickup: bonus only.'],
  ];
  drawPanel(100, 370, 1400, 530);
  guide.forEach(([kind, effect, condition], i) => {
    const x = 132 + Math.floor(i / 6) * 700, y = 392 + (i % 6) * 83;
    const icon = DATA.manifest.items[kind];
    drawSprite(icon, x + 44, y + 68, hdEnabled(), neonEnabled() && BE_NEON.sprites[icon.file]);
    ctx.textAlign = 'left'; ctx.fillStyle = UI.gold; ctx.font = '700 27px ' + UI.font;
    ctx.fillText(itemLabel(kind), x + 108, y + 20);
    ctx.fillStyle = UI.text; ctx.font = '500 22px ' + UI.font;
    ctx.fillText(effect, x + 108, y + 45);
    ctx.fillStyle = UI.muted; ctx.fillText(condition, x + 108, y + 70);
  });
  ctx.textAlign = 'center'; ctx.fillStyle = UI.khaki; ctx.font = '500 23px ' + UI.font;
  ctx.fillText('Buff repeats refresh duration. Every upgrade pickup adds +5 at level clear, even at the cap.', W / 2, 934);
  ctx.fillStyle = UI.text;
  ctx.fillText('SINGLE: arrows / WASD · Space / Ctrl fire · Alt / Shift / X air · Esc pause / back', W / 2, 974);
  ctx.fillText('MULTI: P1 WASD + Space/F + Q/E air  |  P2 arrows + Enter/Num0/Backslash + Slash/NumDecimal air', W / 2, 1008);
  drawButton(helpBackLayout(), 'BACK', null, true);
  footerHint('Esc / Enter / BACK return · N smoothing · F8 inputs · F9 save log');
  uiEnd();
}
function drawFaction() {
  backdrop();
  uiBegin();
  titleBlock(selectedMode.toUpperCase(), 'CHOOSE FACTION', neonEnabled() ? 'One shared campaign' : 'One shared campaign · Allies or German');
  const cards = factionLayout();
  const info = [
    { side: 'allies', color: neonEnabled() ? '#51caff' : UI.allies, set: 'playerAllies',
      desc: ['Advance west → east', 'Levels 1 – 20'] },
    { side: 'german', color: neonEnabled() ? '#ff4b93' : UI.german, set: 'playerGerman',
      desc: ['Advance east → west', 'Levels 20 – 1'] },
  ];
  cards.forEach((r, i) => {
    const selected = i === factionSel;
    const pulse = selected ? 1.02 + 0.006 * Math.sin(performance.now() / 280) : 1;
    ctx.save();
    ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
    ctx.scale(pulse, pulse);
    ctx.translate(-(r.x + r.w / 2), -(r.y + r.h / 2));
    ctx.shadowColor = selected ? 'rgba(232,195,60,0.5)' : 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = selected ? 34 : 16; ctx.shadowOffsetY = 10;
    rr(r.x, r.y, r.w, r.h, 28);
    ctx.fillStyle = selected ? 'rgba(30,42,18,0.94)' : UI.panel;
    ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.lineWidth = selected ? 5 : 2;
    ctx.strokeStyle = selected ? UI.gold : UI.panelEdge;
    ctx.stroke();
    // faction colour band
    ctx.save();
    rr(r.x, r.y, r.w, r.h, 28); ctx.clip();
    ctx.fillStyle = info[i].color;
    ctx.fillRect(r.x, r.y, r.w, 16);
    ctx.restore();
    // large sharp tank sprite
    const meta = DATA.manifest.tanks[info[i].set][3];
    const im = images[meta.file];
    const skin = neonEnabled() && availableArt(null, BE_NEON.players[info[i].side][0][0]);
    const tw = 360, th = tw * meta.h / meta.w;
    if (hdEnabled()) {
      drawHD('portrait/' + meta.file, r.x + (r.w - tw) / 2, r.y + 78, tw, th);
    } else if (skin) {
      ctx.save();
      ctx.translate(r.x + r.w / 2, r.y + 355);
      ctx.scale(3.7, 3.7);
      drawSprite(skin, 0, 0);
      ctx.restore();
    } else if (im && im.complete) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(im, r.x + (r.w - tw) / 2, r.y + 78, tw, th);
      ctx.imageSmoothingEnabled = smooth;
    }
    ctx.textAlign = 'center';
    try { ctx.letterSpacing = '6px'; } catch (e) {}
    ctx.font = '800 ' + (neonEnabled() ? 36 : 68) + 'px ' + UI.font;
    ctx.fillStyle = selected ? '#ffffff' : UI.text;
    ctx.fillText(factionName(info[i].side), r.x + r.w / 2, r.y + 440);
    try { ctx.letterSpacing = '0px'; } catch (e) {}
    ctx.font = '500 31px ' + UI.font;
    ctx.fillStyle = UI.muted;
    ctx.fillText(info[i].desc[0], r.x + r.w / 2, r.y + 492);
    ctx.fillText(info[i].desc[1], r.x + r.w / 2, r.y + 534);
    ctx.restore();
  });
  footerHint('← → / A D select · Enter starts the game now · Esc back');
  uiEnd();
}
function drawPassword() {
  backdrop();
  uiBegin();
  titleBlock(selectedMode.toUpperCase(), 'PASSCODE', 'Shared starting level; does not restore score, lives or upgrades');
  digitSlots(password, 4, W / 2, 400);
  drawPad(W / 2, 560, passwordSel);
  const cancel = { x: 620, y: 1046, w: 360, h: 72 };
  const hover = inRect(mouseX, mouseY, cancel);
  rr(cancel.x, cancel.y, cancel.w, cancel.h, 16);
  ctx.fillStyle = hover ? UI.btnSel : 'rgba(20,26,12,0.7)'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = UI.panelEdge; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = '700 34px ' + UI.font; ctx.fillStyle = UI.text;
  ctx.fillText('CANCEL', W / 2, cancel.y + 48);
  if (passwordMsg) {
    ctx.font = '600 32px ' + UI.font; ctx.fillStyle = '#ff9a86';
    ctx.fillText(passwordMsg, W / 2, 1024);
  }
  footerHint('Type digits or use the pad · Enter OK · Esc cancel');
  uiEnd();
}
function drawEurope() {
  backdrop();
  uiBegin();
  const fname = factionName(faction);
  titleBlock(fname + ' CAMPAIGN', 'LEVEL ' + (level + 1),
             'Passcode for this level (info only): ' +
             L.PASS_CODES[faction === 'allies' ? 0 : 1][level]);
  drawPanel(470, 440, 660, 330);
  ctx.textAlign = 'center';
  ctx.font = '500 34px ' + UI.font; ctx.fillStyle = UI.muted;
  ctx.fillText('Destroy all 60 enemy tanks.', W / 2, 540);
  ctx.fillText('Protect your ' + hqName() + ' — one hit ends the level.', W / 2, 596);
  ctx.font = '700 34px ' + UI.font; ctx.fillStyle = UI.khaki;
  ctx.fillText('WASD / arrows move · Space fire · Alt airstrike', W / 2, 680);
  drawButton(continueLayout(), 'CONTINUE', null, true);
  footerHint('Enter, click, or Esc to start the level — no code needed');
  uiEnd();
}
function drawCopyProt() {
  backdrop();
  uiBegin();
  titleBlock('COPY PROTECTION', 'PAGE ' + copyPage + ' · LINE ' + copyLine,
             'Enter the 6-digit code');
  digitSlots(copyInput, 6, W / 2, 420, 84, 108);
  drawPad(W / 2, 600, copySel);
  const cancel = { x: 620, y: 1046, w: 360, h: 72 };
  const hover = inRect(mouseX, mouseY, cancel);
  rr(cancel.x, cancel.y, cancel.w, cancel.h, 16);
  ctx.fillStyle = hover ? UI.btnSel : 'rgba(20,26,12,0.7)'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = UI.panelEdge; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = '700 34px ' + UI.font; ctx.fillStyle = UI.text;
  ctx.fillText('CANCEL', W / 2, cancel.y + 48);
  footerHint('Any 6 digits pass in this build · Enter confirm · Esc cancel');
  uiEnd();
}
function drawPause() {
  drawGame(lastTickFloat);
  ctx.fillStyle = 'rgba(4,7,2,0.72)'; ctx.fillRect(0, 0, W, H);
  uiBegin();
  titleBlock('BATTLE EUROPE', 'PAUSED', 'Level ' + (game.level + 1) +
             ' · Score ' + game.score);
  const items=[['RESUME','Continue this run',undefined],['HELP','Rewards and controls',undefined],
    ['MUSIC','Background music',musicOn?'ON':'OFF'],['SOUND','Sound effects',soundOn?'ON':'OFF'],
    ['MUTE','All audio',muted?'ON':'OFF'],['QUIT','Abandon this run',undefined]];
  pauseLayout().forEach((r, i) =>
    drawButton(r, items[i][0], items[i][1], i === pauseSel, items[i][2]));
  footerHint('↑ ↓ select · ← → / Enter toggle · Esc resume');
  uiEnd();
}
function resultPanel(title, lines, btnLabel) {
  drawGame(lastTickFloat);
  ctx.fillStyle = 'rgba(4,7,2,0.72)'; ctx.fillRect(0, 0, W, H);
  uiBegin();
  titleBlock('BATTLE EUROPE', title, null);
  drawPanel(470, 430, 660, 340);
  ctx.textAlign = 'center';
  lines.forEach((ln, i) => {
    ctx.font = (i === 0 ? '800 54px ' : '500 36px ') + UI.font;
    ctx.fillStyle = i === 0 ? UI.gold : UI.text;
    ctx.fillText(ln, W / 2, 540 + i * 66);
  });
  drawButton(continueLayout(), btnLabel, null, true);
  footerHint('Enter or click to continue');
  uiEnd();
}
function drawTop10() {
  backdrop();
  uiBegin();
  titleBlock('HALL OF FAME', 'TOP 10',
             game && L.qualifiesTop10(top10, game.score)
               ? 'New high score — enter your name'
               : 'Score ' + (game ? game.score : 0));
  drawPanel(420, 390, 760, 560);
  const rows = top10.map(e => ({ ...e }));
  ctx.font = '600 36px ' + UI.font;
  rows.forEach((e, i) => {
    const y = 462 + i * 50;
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.045)';
      ctx.fillRect(452, y - 36, 696, 46);
    }
    ctx.textAlign = 'right'; ctx.fillStyle = UI.khaki;
    ctx.fillText(String(i + 1) + '.', 530, y);
    ctx.textAlign = 'left'; ctx.fillStyle = UI.text;
    ctx.fillText(e.name, 560, y);
    ctx.textAlign = 'right'; ctx.fillStyle = UI.gold;
    ctx.fillText(String(e.score), 1110, y);
  });
  if (game && L.qualifiesTop10(top10, game.score)) {
    const caret = Math.floor(performance.now() / 500) % 2 === 0 ? '▌' : '';
    ctx.textAlign = 'center';
    ctx.font = '800 52px ' + UI.font; ctx.fillStyle = '#ffffff';
    ctx.fillText((nameInput || '') + caret, W / 2, 1030);
    footerHint('Type your name · Enter save · Esc menu');
  } else footerHint('Enter or Esc back to menu');
  uiEnd();
}
function drawExit() {
  backdrop();
  uiBegin();
  titleBlock('HD REMAKE', 'BATTLE EUROPE', 'Thanks for playing');
  drawButton(continueLayout(), 'BACK TO MENU', null, true);
  footerHint('Enter or click to return');
  uiEnd();
}

let last = performance.now(), acc = 0, lastTickFloat = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (screen !== lastScreen) {
    debugLog.add('screen', { from: lastScreen, screen, tick: game?.tick });
    lastScreen = screen;
    screenSince = now;
  }
  ctx.imageSmoothingEnabled = smooth;
  if(screen==='ready'){
    const held=[...rawDown].some(code=>keyOwner(code,'multi')>=0);
    if(pageFocused&&!document.hidden&&ready.every(Boolean)&&!held){if(++releasedFrames>=2)startGame();}else releasedFrames=0;
  }
  if (screen === 'playing' && game) {
    for(const controls of playerInputs)controls.keys.advance(now);
    acc += dt;
    const tickDur = 1 / tickHz;
    while (acc >= tickDur) {
      acc -= tickDur;
      const intents=playerInputs.map(c=>c.keys.consume());
      L.step(game,game.mode==='multi'?intents:intents[0]);
      playEvents(game.events);trackPlayers(game.tick);
      if (game.phase === 'won') { changeScreen('won'); clearGameKeys(); }
      if (game.phase === 'campaignWon') {
        changeScreen('campaignWon'); clearGameKeys(); }
      if (game.phase === 'lost') { changeScreen('lost'); clearGameKeys(); }
      if(game.phase!=='playing')break;
    }
    lastTickFloat = game.tick + acc / tickDur;
    trackPlayers(lastTickFloat);
    drawGame(lastTickFloat,dt);
  } else if (screen === 'menu') drawMenu();
  else if (screen === 'mode') drawModeMenu();
  else if (screen === 'ready') drawReady();
  else if (screen === 'help') drawHelp();
  else if (screen === 'faction') drawFaction();
  else if (screen === 'password') drawPassword();
  else if (screen === 'europe') drawEurope();
  else if (screen === 'copyprot') drawCopyProt();
  else if (screen === 'paused') drawPause();
  else if (screen === 'won')
    resultPanel('LEVEL CLEAR!',
                ['Score ' + game.score,
                 'Next: level ' + (game.level + 2) + ' of 20'],
                'CONTINUE');
  else if (screen === 'campaignWon')
    resultPanel('VICTORY!',
                ['Score ' + game.score, 'Europe is yours, commander.'],
                'TOP 10');
  else if (screen === 'lost')
    resultPanel('GAME OVER',
                ['Score ' + game.score + (game.lossReason==='spawnBlocked'?' · No safe respawn':''),
                 'Reached level ' + (game.level + 1) + ' of 20'],
                'TOP 10');
  else if (screen === 'top10') drawTop10();
  else if (screen === 'exit') drawExit();
  if (showLastInput && !(game?.mode==='multi'&&['playing','paused','won','lost','campaignWon'].includes(screen))) {
    ctx.fillStyle = '#c0c2b5'; ctx.font = '18px monospace';
    ctx.textAlign = 'right';
    const age = Math.floor((performance.now() - lastKeyAt) / 100) / 10;
    ctx.fillText(lastKey ? `Input ${lastKey} · ${age.toFixed(1)}s` : 'Input —',
                 W - 24, H - 60);
  }
  debugLog.flush();
  requestAnimationFrame(frame);
}
loadImages(() => requestAnimationFrame(frame));

// Test hook (headless flow tests): read-only view of flow state.
window.BE_SHELL_PROFILE = shellVisualProfile;
window.BE_FLOW = { get screen() { return screen; },
                   get theme() { return hdEnabled() ? 'hd' : neonEnabled() ? 'neon' : 'classic'; },
                   get game() { return game; },
                   get selectedMode(){return selectedMode;},get modeMenuSel(){return modeMenuSel;},get ready(){return ready.slice();},
                   get faction() { return faction; },
                   get level() { return level; },
                   get passwordMsg() { return passwordMsg; },
                   get menuSel() { return menuSel; },
                   get factionSel() { return factionSel; },
                   get pauseSel() { return pauseSel; },
                   get musicOn() { return musicOn; },
                   get soundOn() { return soundOn; },
                   get smooth() { return smooth; },
                   get password() { return password; },
                   get copyInput() { return copyInput; },
                   get nameInput() { return nameInput; } };
