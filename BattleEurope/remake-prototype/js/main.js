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

const images = {};
function loadImages(done) {
  const files = new Set();
  const walk = o => { if (o && typeof o === 'object') {
    if (o.file) files.add(o.file); else Object.values(o).forEach(walk); } };
  walk(DATA.manifest);
  let left = files.size;
  for (const f of files) {
    const im = new Image();
    im.onload = im.onerror = () => { if (--left === 0) done(); };
    im.src = (window.BE_ASSETS && window.BE_ASSETS[f]) || ('assets/' + f);
    images[f] = im;
  }
}

let screen = 'menu'; // menu|help|faction|password|europe|copyprot|playing|paused|won|lost|top10|exit
let menuSel = 0, factionSel = 0, faction = 'allies';
let helpReturn = 'menu';
let password = '', passwordMsg = '';
let level = 0, carry = null, pauseSel = 0;
let musicOn = true, soundOn = true;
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
const ITEM_LABELS = { '1up': 'Extra life', bomb: 'Diamond bomb', fire: 'Airstrike +1',
  time: 'Freeze', pow: 'Power', shield: 'Shield', gate: 'HQ gate',
  speed: 'Speed', score5: 'Score +5', score10: 'Score +10', upgrade: 'Upgrade' };
let pickupNotice = null;
function fireOnKeyDown() {
  const shot = L.firePlayer(game);
  if (!shot) return false;
  playEvents([shot]);
  return true;
}

function playEvents(events) {
  for (const e of events) {
    if (e.kind === 'moveBlocked') {
      const { kind, ...detail } = e;
      debugLog.add(kind, { ...detail, level: game.level, tick: game.tick,
                           desiredHeading: gameKeys.desiredHeading });
    } else if (e.kind === 'item')
      pickupNotice = { player: game.player, label: ITEM_LABELS[e.item], until: performance.now() + 2000 };
    else if (e.kind === 'fire')
      debugLog.add('fire', { level: game.level, tick: game.tick, owner: e.owner, heading: e.heading,
                             x: e.x, y: e.y, shellType: e.type });
  }
  registerRecoils(events);
  registerCollapses(events);
  sfx(events);
}

function registerRecoils(events) {
  const now = performance.now();
  for (const e of events)
    if (e.kind === 'fire' && e.ent)
      recoils.set(e.ent, { start: now, heading: e.heading, type: e.type });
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
const inputLatch = BE_INPUT.createInputLatch(fireOnKeyDown);
const gameKeys = BE_INPUT.qualifyDirections(inputLatch, faceInputHeading);
const debugLog = BE_DEBUG.createLog({
  clock: () => performance.now(),
  storage: () => window.localStorage,
  header: {
    startedAt: new Date().toISOString(),
    build: window.BE_BUILD || 'source',
    userAgent: window.navigator?.userAgent || '',
    tickHz,
  },
});
const trackPlayer = BE_DEBUG.trackPlayer(debugLog, L);
window.__beLog = debugLog.entries;
addEventListener('pagehide', () => debugLog.flush(true));
document.addEventListener?.('visibilitychange', () => {
  debugLog.add('visibility', { state: document.visibilityState });
  if (document.hidden) debugLog.flush(true);
});

let audioCtx = null;

function beep(freq, dur, type = 'square', gain = 0.04) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
    o.connect(g).connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + dur);
  } catch (e) { /* audio is placeholder-only */ }
}
function sfx(events) {
  if (!soundOn) return;
  for (const e of events) {
    if (e.kind === 'fire') beep(220, 0.08, 'sawtooth', 0.02);
    else if (e.kind === 'kill') beep(90, 0.25, 'triangle', 0.08);
    else if (e.kind === 'item') beep(880, 0.12, 'sine', 0.05);
    else if (e.kind === 'playerHit') beep(140, 0.2, 'square', 0.06);
    else if (e.kind === 'airstrike') beep(440, 0.4, 'sawtooth', 0.04);
  }
}

function startGame() {
  // Fresh run / passcode start: score 0, lives 3, upgrade 0 (rules §3).
  game = L.createGame(DATA, { faction, level, config: { tickHz },
                              seed: (Math.random() * 1e9) | 0 });
  cam = null; recoils.clear(); collapses.clear(); gameKeys.clear();
  screen = 'playing';
  trackPlayer(game, null, game.tick, true);
}
function startNextLevel() {
  game = L.nextLevel(DATA, game, { seed: (Math.random() * 1e9) | 0 });
  level = game.level;
  cam = null; recoils.clear(); collapses.clear(); gameKeys.clear();
  screen = 'playing';
  trackPlayer(game, null, game.tick, true);
}
function europeScreen(next) {
  // Europe-map interstitial between levels: DISPLAYS the next level's
  // passcode as info only — Enter/click/Esc starts, never type it.
  // Fresh starts skip this screen entirely (factionPick -> startGame).
  carry = next;
  screen = 'europe';
}
function europeContinue() {
  if (L.CONFIG.copyProtection && !copyProtDone) {
    copyPage = 1 + Math.floor(Math.random() * 24);
    copyLine = 1 + Math.floor(Math.random() * 40);
    copyInput = ''; copySel = 11; screen = 'copyprot';
  } else if (carry) { const f = carry; carry = null; f(); }
  else screen = 'menu';
}

let previewOrigin = null;
let showLastInput = true, lastKey = null, lastKeyAt = 0;

function faceInputHeading(heading, preview) {
  const p = game.player;
  const tickFloat = game.tick + acc * tickHz;
  if (p.alive && p.hp > 0) {
    if (preview) {
      if (previewOrigin?.player !== p) previewOrigin = { player: p, heading: p.heading };
      if (heading !== p.heading) recoils.delete(p);
      p.heading = heading;
    } else {
      if (previewOrigin?.player === p) p.heading = previewOrigin.heading;
      previewOrigin = null;
      if (heading !== null) {
        if (heading !== p.heading) recoils.delete(p);
        L.facePlayer(game, heading, tickFloat);
      }
    }
  }
  trackPlayer(game, gameKeys.desiredHeading, tickFloat);
}

addEventListener('keydown', e => {
  debugLog.add('keydown', { code: e.code, repeat: !!e.repeat, screen, tick: game?.tick });
  if (!e.repeat) {
    lastKey = e.code;
    lastKeyAt = performance.now();
  }
  if (e.code === 'F9') {
    e.preventDefault();
    if (!e.repeat) {
      debugLog.flush(true);
      BE_DEBUG.download(debugLog.exportData(), document, URL, setTimeout);
    }
    return;
  }
  // Arrows/Space scroll the page; Alt opens browser menus (Windows);
  // Ctrl is a fire key. All are game keys: never let browser act.
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space',
       'AltLeft', 'AltRight', 'ControlLeft', 'ControlRight']
      .includes(e.code))
    e.preventDefault();
  if (e.code === 'F8') {
    e.preventDefault();
    if (!e.repeat) showLastInput = !showLastInput;
    return;
  }
  if (screen === 'playing') {
    if (e.code === 'Backspace') e.preventDefault();
    gameKeys.keyDown(e.code, e.repeat, e.timeStamp ?? performance.now());
  }
  // Key repeat: held state/latch already covers gameplay; confirm,
  // Esc, N-toggle and pause toggles must fire once per physical press
  // (holding N or A/D in pause used to flip state repeatedly).
  if (e.repeat && ['Space', 'Enter', 'Escape', 'KeyN'].includes(e.code))
    return;
  if (e.repeat && screen === 'paused' &&
      ['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code))
    return;
  if (e.code === 'KeyN') smooth = !smooth;
  if (screen === 'menu') {
    if (e.code === 'ArrowUp' || e.code === 'KeyW') menuSel = (menuSel + MENU_ITEMS.length - 1) % MENU_ITEMS.length;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') menuSel = (menuSel + 1) % MENU_ITEMS.length;
    if (e.code === 'Enter' || e.code === 'Space') menuPick();
    if (e.code === 'Escape') screen = 'exit';
  } else if (screen === 'help') {
    if (['Escape', 'Enter', 'Space', 'Backspace'].includes(e.code)) {
      e.preventDefault(); screen = helpReturn;
    }
  } else if (screen === 'faction') {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') factionSel = 0;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') factionSel = 1;
    if (e.code === 'Enter' || e.code === 'Space') factionPick();
    if (e.code === 'Escape') screen = 'menu';
  } else if (screen === 'password') {
    if (/^Digit\d$/.test(e.code) && password.length < 4)
      password += e.code.slice(5);
    if (e.code === 'Backspace') password = password.slice(0, -1);
    if (e.code === 'Escape') { screen = 'menu'; password = ''; }
    passwordSel = padNav(passwordSel, e.code);
    if (e.code === 'Space') padPress('password', PAD_KEYS[passwordSel]);
    if (e.code === 'Enter') submitPassword();
  } else if (screen === 'europe' &&
             ['Enter', 'Space', 'Escape'].includes(e.code)) {
    europeContinue();
  } else if (screen === 'copyprot') {
    if (e.code === 'Escape') { carry = null; copyInput = ''; screen = 'menu'; }
    // Neutered in original build: any 6 digits pass, once per run (§1).
    if (/^Digit\d$/.test(e.code) && copyInput.length < 6)
      copyInput += e.code.slice(5);
    if (e.code === 'Backspace') copyInput = copyInput.slice(0, -1);
    copySel = padNav(copySel, e.code);
    if (e.code === 'Space') padPress('copyprot', PAD_KEYS[copySel]);
    if (e.code === 'Enter') submitCopyProt();
  } else if (screen === 'playing' && e.code === 'Escape') {
    screen = 'paused'; pauseSel = 0;
    gameKeys.clear(); // resume needs a fresh press, no stuck keys
    if (game) {
      game.player.stepRequested = false;
      game.player.queuedFire = false;
      trackPlayer(game, null, game.tick + acc * tickHz);
    }
  } else if (screen === 'paused') {
    // HELP returns here without advancing the simulation.
    if (e.code === 'ArrowUp' || e.code === 'KeyW')
      pauseSel = (pauseSel + 3) % 4;
    if (e.code === 'ArrowDown' || e.code === 'KeyS')
      pauseSel = (pauseSel + 1) % 4;
    if (e.code === 'Escape') screen = 'playing';
    if (['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code)) {
      if (pauseSel === 0) musicOn = !musicOn;
      else if (pauseSel === 1) soundOn = !soundOn;
    }
    if (e.code === 'Enter' || e.code === 'Space') pausePick();
  } else if (screen === 'won' && (e.code === 'Enter' || e.code === 'Space')) {
    level = game.level + 1;
    europeScreen(startNextLevel);
  } else if (screen === 'won' && e.code === 'Escape') {
    screen = 'menu';
  } else if ((screen === 'lost' || screen === 'campaignWon') &&
             (e.code === 'Enter' || e.code === 'Space')) {
    nameInput = ''; screen = 'top10';
  } else if ((screen === 'lost' || screen === 'campaignWon') &&
             e.code === 'Escape') {
    screen = 'menu';
  } else if (screen === 'top10') {
    if (e.code === 'Escape') { screen = 'menu'; }
    if (/^Key[A-Z]$/.test(e.code) && nameInput.length < 10)
      nameInput += e.code.slice(3);
    else if (/^Digit\d$/.test(e.code) && nameInput.length < 10)
      nameInput += e.code.slice(5);
    else if (e.code === 'Period' && nameInput.length < 10) nameInput += '.';
    else if (e.code === 'Space' && nameInput.length < 10) nameInput += ' ';
    else if (e.code === 'Backspace') nameInput = nameInput.slice(0, -1);
    else if (e.code === 'Enter') {
      if (game && L.qualifiesTop10(top10, game.score)) {
        top10 = L.insertTop10(top10, nameInput || 'PLAYER', game.score);
        try { localStorage.setItem('be-top10', JSON.stringify(top10)); }
        catch (err) {}
      }
      screen = 'menu';
    }
  } else if (screen === 'exit' &&
             (e.code === 'Enter' || e.code === 'Escape')) screen = 'menu';
});
addEventListener('keyup', e => {
  debugLog.add('keyup', { code: e.code, repeat: !!e.repeat, screen, tick: game?.tick });
  if (screen === 'playing') {
    if (e.code === 'Backspace') {
      e.preventDefault();
      return;
    }
    gameKeys.keyUp(e.code, e.timeStamp ?? performance.now());
    trackPlayer(game, gameKeys.desiredHeading, game.tick + acc * tickHz);
  }
});
addEventListener('blur', () => {
  debugLog.add('blur', { screen, tick: game?.tick });
  gameKeys.clear();
  if (game) {
    game.player.stepRequested = false;
    trackPlayer(game, null, game.tick + acc * tickHz);
  }
});
/* ---- modern menu UI: layouts shared by drawing + mouse hit-tests ---- */
const PAD_KEYS = ['1','2','3','4','5','6','7','8','9','DEL','0','OK'];
function menuLayout() {
  return MENU_ITEMS.map((_, i) => ({ x: 470, y: 512 + i * 132, w: 660, h: 104 }));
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
  return [0, 1, 2, 3].map(i => ({ x: 520, y: 470 + i * 124, w: 560, h: 96 }));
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
  if (hit) { faction = hit.faction; level = hit.level; password = '';
             passwordMsg = ''; startGame(); }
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
function pausePick() {
  if (pauseSel === 0) musicOn = !musicOn;
  else if (pauseSel === 1) soundOn = !soundOn;
  else if (pauseSel === 2) { helpReturn = 'paused'; screen = 'help'; }
  else screen = 'menu';
}
function menuPick() {
  if (menuSel === 0) screen = 'faction';
  else if (menuSel === 1) { screen = 'password'; password = ''; passwordMsg = ''; }
  else if (menuSel === 2) { helpReturn = 'menu'; screen = 'help'; }
  else screen = 'exit';
}
function factionPick() {
  // Fresh start goes straight into the game: no passcode, no
  // PAGE/LINE gate, no interstitial to get stuck on.
  faction = factionSel === 0 ? 'allies' : 'german';
  level = 0; startGame();
}
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return [(e.clientX - r.left) * W / r.width,
          (e.clientY - r.top) * H / r.height];
}
canvas.addEventListener('mousemove', e => {
  [mouseX, mouseY] = canvasPos(e);
  let hover = false;
  if (screen === 'menu')
    menuLayout().forEach((r, i) => {
      if (inRect(mouseX, mouseY, r)) { menuSel = i; hover = true; } });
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
  if (screen === 'menu')
    menuLayout().forEach((r, i) => {
      if (inRect(x, y, r)) { menuSel = i; menuPick(); } });
  else if (screen === 'faction')
    factionLayout().forEach((r, i) => {
      if (inRect(x, y, r)) { factionSel = i; factionPick(); } });
  else if (screen === 'password') {
    padLayout(W / 2, 560).forEach((r, i) => {
      if (inRect(x, y, r)) { passwordSel = i; padPress('password', r.key); } });
    if (inRect(x, y, { x: 620, y: 1046, w: 360, h: 72 })) {
      screen = 'menu'; password = '';
    }
  } else if (screen === 'copyprot') {
    padLayout(W / 2, 600).forEach((r, i) => {
      if (inRect(x, y, r)) { copySel = i; padPress('copyprot', r.key); } });
    if (inRect(x, y, { x: 620, y: 1046, w: 360, h: 72 })) {
      carry = null; copyInput = ''; screen = 'menu';
    }
  }
  else if (screen === 'paused')
    pauseLayout().forEach((r, i) => {
      if (inRect(x, y, r)) { pauseSel = i; pausePick(); } });
  else if (screen === 'help' && inRect(x, y, helpBackLayout())) screen = helpReturn;
  else if (screen === 'europe') europeContinue(); // click anywhere starts
  else if ((screen === 'won' || screen === 'lost' ||
            screen === 'campaignWon') && inRect(x, y, continueLayout()))
    dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter' }));
  else if (screen === 'exit' && inRect(x, y, continueLayout()))
    screen = 'menu';
});

function iso(x, y) { return [(x - y) * STEP_X, (x + y) * STEP_Y]; }

function drawSprite(meta, cx, bottomY) {
  if (!meta) return;
  const im = images[meta.file];
  if (!im || !im.complete) return;
  const w = meta.w * SPRITE_SCALE, h = meta.h * SPRITE_SCALE;
  // meta.anchor: native px from sprite top to diamond bottom-tip line
  const top = meta.anchor ? bottomY - meta.anchor * SPRITE_SCALE
                          : bottomY - h;
  ctx.drawImage(im, cx - w / 2, top, w, h);
  return true;
}

/* Smooth rendering: logic commits a cell step every N ticks; the
 * original showed a half-step phase in between. We lerp the sprite
 * from the previous cell to the current cell over exactly that step
 * duration (logic.js interpPos), so motion is continuous at rAF rate
 * while logic speeds stay faithful. tickFloat = fractional logic time. */
const SCREEN_DIR = [[1, 0.5], [-1, 0.5], [-1, -0.5], [1, -0.5]]; // iso dirs
function drawShell(sh, v, tickFloat, camX, camY) {
  // Small elongated shell along the heading at turret height. v comes
  // from logic.js shellVisualPos: appears at the muzzle, holds during
  // the spawn-next-tick delay, then moves only forward (monotonic) —
  // no decaying settle offset, so no backward jerk out of the barrel.
  const [sx, sy] = iso(v.x, v.y);
  const cx = sx - camX, cy = sy - camY - 30;
  const [ux, uy] = SCREEN_DIR[sh.heading];
  const len = Math.hypot(ux, uy), ex = ux / len, ey = uy / len;
  ctx.strokeStyle = sh.owner === 'player' ? '#ffb030' : '#ff7040';
  ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - ex * 11, cy - ey * 11);
  ctx.lineTo(cx + ex * 11, cy + ey * 11);
  ctx.stroke();
  ctx.strokeStyle = '#fff6d8'; ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx - ex * 6, cy - ey * 6);
  ctx.lineTo(cx + ex * 8, cy + ey * 8);
  ctx.stroke();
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
  const [ux, uy] = SCREEN_DIR[rec.heading];
  const len = Math.hypot(ux, uy), ex = ux / len, ey = uy / len;
  const fx = cx + ex * 36, fy = cy - 30 + ey * 36;
  ctx.save();
  ctx.globalAlpha = f.alpha;
  ctx.fillStyle = '#ff8c30';
  ctx.beginPath(); ctx.arc(fx, fy, f.radius, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(fx, fy, f.radius * 0.55, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

let lastDrawnPlayer, lastDrawnHeading;
function drawGame(tickFloat) {
  const p = game.player;
  const pv = L.interpPos(p, tickFloat);
  const [pcx, pcy] = iso(pv.x, pv.y);
  // Camera follows the interpolated player position directly (the
  // original scrolled a window); no exponential lag, which caused
  // rubber-banding against the sprite. Clamped to the map diamond.
  const viewH = H - HUD_H;
  cam = { x: pcx - W / 2, y: pcy - viewH / 2 - HUD_H / 2 };
  const camX = Math.max(-31 * STEP_X - 60,
                        Math.min(31 * STEP_X + 60 - W, cam.x));
  const camY = Math.max(-190, Math.min(62 * STEP_Y + 40 - H, cam.y));
  ctx.fillStyle = '#070a04'; ctx.fillRect(0, 0, W, H);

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
  }
  for (const e of game.enemies) {
    const v = L.interpPos(e, tickFloat);
    drawables.push({ depth: L.entityDepth(e), kind: 'enemy', e, v });
  }
  for (const it of game.items) drawables.push({ depth: it.x + it.y + 0.4, kind: 'item', it });
  if (p.alive) drawables.push({ depth: L.entityDepth(p), kind: 'player', v: pv });
  for (const sh of game.shells) {
    const v = L.shellVisualPos(sh, tickFloat);
    drawables.push({ depth: L.entityDepth(sh, 0.55), kind: 'shell', sh, v });
  }
  for (const fx of game.effects) drawables.push({ depth: fx.x + fx.y + 0.6, kind: 'fx', fx });
  for (const b of game.bombs || [])
    drawables.push({ depth: b.x + b.y + 0.6, kind: 'bomb', b });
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
      if (cx < -140 || cx > W + 140 || cy < -320 || cy > H + 140) continue;
      const meta = d.meta;
      // seamless ground: diamond in the tile's own ground colour,
      // expanded 1px so neighbouring diamonds share edges exactly
      ctx.fillStyle = (meta && meta.ground) || '#b99a68';
      ctx.beginPath();
      ctx.moveTo(cx, cy - STEP_Y - 1); ctx.lineTo(cx + STEP_X + 1, cy);
      ctx.lineTo(cx, cy + STEP_Y + 1); ctx.lineTo(cx - STEP_X - 1, cy);
      ctx.closePath(); ctx.fill();
      if (!isTall(meta)) drawSprite(meta, cx, cy + STEP_Y);
      if (L.HQ_CELLS.some(([hx, hy]) => hx === d.x && hy === d.y)) {
        ctx.strokeStyle = 'rgba(255,220,80,0.85)'; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx, cy - STEP_Y); ctx.lineTo(cx + STEP_X, cy);
        ctx.lineTo(cx, cy + STEP_Y); ctx.lineTo(cx - STEP_X, cy);
        ctx.closePath(); ctx.stroke();
      }
    } else if (d.kind === 'tall') {
      const [sx, sy] = iso(d.x, d.y);
      const cx = sx - camX, cy = sy - camY;
      if (cx < -140 || cx > W + 140 || cy < -320 || cy > H + 140) continue;
      drawSprite(d.meta, cx, cy + STEP_Y);
    } else if (d.kind === 'enemy' || d.kind === 'player') {
      const ent = d.kind === 'player' ? p : d.e;
      const v = d.v;
      const [sx, sy] = iso(v.x, v.y);
      const set = d.kind === 'player'
        ? (faction === 'allies' ? 'playerAllies' : 'playerGerman')
        : (d.e.cls === 5 ? 'bomber' : 'enemy' + Math.min(d.e.cls, 4));
      if (d.kind === 'player' && p.shieldTimer > 0 && (game.tick % 2 === 0))
        ctx.globalAlpha = 0.45;
      const rc = recoilFor(ent, d.kind === 'player' && v.progress < 1);
      const isPlayer = d.kind === 'player';
      // Position interpolates, but the player sprite is selected directly from current facing.
      const visualHeading = isPlayer ? p.heading : L.visualHeading(ent, v.progress, false);
      const drawn = drawSprite(DATA.manifest.tanks[set][visualHeading],
                               sx - camX + rc.x, sy - camY + STEP_Y + rc.y);
      if (isPlayer && drawn && (p !== lastDrawnPlayer || visualHeading !== lastDrawnHeading)) {
        lastDrawnPlayer = p;
        lastDrawnHeading = visualHeading;
        debugLog.add('visualHeading', { level: game.level, tick: game.tick, tickFloat,
          heading: p.heading, desiredHeading: gameKeys.desiredHeading, visualHeading,
          x: p.x, y: p.y, renderX: v.x, renderY: v.y });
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
      drawSprite(meta, sx - camX, sy - camY + STEP_Y);
    } else if (d.kind === 'shell') {
      drawShell(d.sh, d.v, tickFloat, camX, camY);
    } else if (d.kind === 'fx') {
      const [sx, sy] = iso(d.fx.x, d.fx.y);
      if (d.fx.kind === 'explosion') {
        const meta = DATA.manifest.fx['explosion' + Math.min(3, d.fx.t >> 1)];
        drawSprite(meta, sx - camX, sy - camY + STEP_Y);
      }
    } else if (d.kind === 'collapse') {
      const [sx, sy] = iso(d.col.x, d.col.y);
      const cx = sx - camX, cy = sy - camY;
      if (cx < -140 || cx > W + 140 || cy < -320 || cy > H + 140) continue;
      // dust puff at the base, expanding and fading
      ctx.save();
      ctx.globalAlpha = d.anim.dustAlpha;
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
      ctx.restore();
      // old wall sprite sinking into the rubble, fading out
      ctx.globalAlpha = d.anim.oldAlpha;
      drawSprite(d.col.fromMeta, cx, cy + STEP_Y + d.anim.sinkPx);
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
  drawHUD();
}

function drawHUD() {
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
  ctx.fillText('Arrows/WASD move · Space fire · Alt airstrike · Esc pause · N smooth · F9 save log',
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
function titleBlock(eyebrow, title, sub) {
  ctx.textAlign = 'center';
  try { ctx.letterSpacing = '10px'; } catch (e) {}
  ctx.fillStyle = UI.khaki;
  ctx.font = '700 30px ' + UI.font;
  ctx.fillText(eyebrow, W / 2, 128);
  try { ctx.letterSpacing = '4px'; } catch (e) {}
  ctx.fillStyle = UI.text;
  ctx.font = '800 104px ' + UI.font;
  ctx.shadowColor = 'rgba(0,0,0,0.65)'; ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 5;
  ctx.fillText(title, W / 2, 238);
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  try { ctx.letterSpacing = '0px'; } catch (e) {}
  // gold rule under title
  ctx.fillStyle = UI.gold;
  ctx.fillRect(W / 2 - 150, 272, 300, 5);
  if (sub) {
    ctx.fillStyle = UI.muted;
    ctx.font = '500 34px ' + UI.font;
    ctx.fillText(sub, W / 2, 338);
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
  ['FACTION', 'Choose Allies or German campaign'],
  ['PASSWORD', 'Jump to a level with a passcode'],
  ['HELP', 'Rewards, effects and controls'],
  ['EXIT', 'Leave the game'],
];
function drawMenu() {
  backdrop();
  uiBegin();
  titleBlock('HD REMAKE', 'BATTLE EUROPE', 'Isometric tank warfare · 20 levels');
  menuLayout().forEach((r, i) =>
    drawButton(r, MENU_ITEMS[i][0], MENU_ITEMS[i][1], i === menuSel));
  footerHint('↑ ↓ / W S select · Enter confirm · Click works too');
  uiEnd();
}
function drawHelp() {
  backdrop(); uiBegin();
  titleBlock('FIELD GUIDE', 'REWARDS & CONTROLS', 'Drive onto a reward to collect it on arrival');
  const seconds = ticks => (ticks / tickHz).toFixed(1) + 's';
  const guide = [
    ['1up', '+1 spare life.', 'Used automatically after death.'],
    ['bomb', 'Destroys enemies in a diamond, radius 8.', 'Instant; no targets means no kills.'],
    ['fire', '+1 airstrike charge.', 'Alt / Shift / X: strike a 17 × 5 area ahead.'],
    ['time', 'Stops enemies + spawning for ' + seconds(L.CONFIG.freezeTicks) + '.', 'Shells and bomb fuses keep moving.'],
    ['pow', 'New shots deal 4 damage for ' + seconds(L.CONFIG.powerTicks) + '.', 'Normal shots: 1; max-upgrade shots: 2.'],
    ['shield', 'Blocks shell + bomb damage for ' + seconds(L.CONFIG.shieldTicks) + '.', 'Protects your tank; HQ stays vulnerable.'],
    ['gate', 'Blocks enemy tanks + shells near HQ.', seconds(L.CONFIG.gateTicks) + '; does not shield your tank.'],
    ['speed', 'Moves twice as fast for ' + seconds(L.CONFIG.speedTicks) + '.', 'Applies to new steps; shots unchanged.'],
    ['score5', '+5 score. Immediate.', 'Also updates the session high score.'],
    ['score10', '+10 score. Immediate.', 'Also updates the session high score.'],
    ['upgrade', '+1 level (cap 4); keeps existing damage.', 'Adds armor HP; level 4 shots deal 2 damage.'],
  ];
  drawPanel(100, 370, 1400, 530);
  guide.forEach(([kind, effect, condition], i) => {
    const x = 132 + Math.floor(i / 6) * 700, y = 392 + (i % 6) * 83;
    drawSprite(DATA.manifest.items[kind], x + 44, y + 68);
    ctx.textAlign = 'left'; ctx.fillStyle = UI.gold; ctx.font = '700 27px ' + UI.font;
    ctx.fillText(ITEM_LABELS[kind], x + 108, y + 20);
    ctx.fillStyle = UI.text; ctx.font = '500 22px ' + UI.font;
    ctx.fillText(effect, x + 108, y + 45);
    ctx.fillStyle = UI.muted; ctx.fillText(condition, x + 108, y + 70);
  });
  ctx.textAlign = 'center'; ctx.fillStyle = UI.khaki; ctx.font = '500 23px ' + UI.font;
  ctx.fillText('Buff repeats refresh duration. Every upgrade pickup adds +5 at level clear, even at the cap.', W / 2, 934);
  ctx.fillStyle = UI.text;
  ctx.fillText('Arrows / WASD: move · Space / Ctrl: fire · Alt / Shift / X: airstrike · Esc: pause / back', W / 2, 974);
  ctx.fillText('N: smoothing · F8: input display · F9: save playtest log · Menus: arrows / WASD + Enter, or mouse', W / 2, 1008);
  drawButton(helpBackLayout(), 'BACK', null, true);
  footerHint('Esc / Enter / Space or BACK to return');
  uiEnd();
}
function drawFaction() {
  backdrop();
  uiBegin();
  titleBlock('CAMPAIGN', 'CHOOSE FACTION', 'Same war, opposite direction');
  const cards = factionLayout();
  const info = [
    { name: 'ALLIES', color: UI.allies, set: 'playerAllies',
      desc: ['Advance west → east', 'Levels 1 – 20'] },
    { name: 'GERMAN', color: UI.german, set: 'playerGerman',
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
    if (im && im.complete) {
      ctx.imageSmoothingEnabled = false;
      const tw = 360, th = tw * meta.h / meta.w;
      ctx.drawImage(im, r.x + (r.w - tw) / 2, r.y + 78, tw, th);
      ctx.imageSmoothingEnabled = smooth;
    }
    ctx.textAlign = 'center';
    try { ctx.letterSpacing = '6px'; } catch (e) {}
    ctx.font = '800 68px ' + UI.font;
    ctx.fillStyle = selected ? '#ffffff' : UI.text;
    ctx.fillText(info[i].name, r.x + r.w / 2, r.y + 440);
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
  titleBlock('LEVEL SELECT', 'PASSCODE', 'Optional — jump to a level. New game: FACTION');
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
  const fname = faction === 'allies' ? 'ALLIES' : 'GERMAN';
  titleBlock(fname + ' CAMPAIGN', 'LEVEL ' + (level + 1),
             'Passcode for this level (info only): ' +
             L.PASS_CODES[faction === 'allies' ? 0 : 1][level]);
  drawPanel(470, 440, 660, 330);
  ctx.textAlign = 'center';
  ctx.font = '500 34px ' + UI.font; ctx.fillStyle = UI.muted;
  ctx.fillText('Destroy all 60 enemy tanks.', W / 2, 540);
  ctx.fillText('Protect your HQ — one hit ends the level.', W / 2, 596);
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
  const items = [['MUSIC', 'Background music', musicOn ? 'ON' : 'OFF'],
                 ['SOUND', 'Sound effects', soundOn ? 'ON' : 'OFF'],
                 ['HELP', 'Rewards and controls', undefined],
                 ['QUIT', 'Abandon this run', undefined]];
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
  if (screen === 'playing' && game) {
    gameKeys.advance(now);
    acc += dt;
    const tickDur = 1 / tickHz;
    while (acc >= tickDur) {
      acc -= tickDur;
      L.step(game, gameKeys.consume());
      trackPlayer(game, gameKeys.desiredHeading, game.tick);
      playEvents(game.events);
      if (game.phase === 'won') { screen = 'won'; gameKeys.clear(); }
      if (game.phase === 'campaignWon') {
        screen = 'campaignWon'; gameKeys.clear(); }
      if (game.phase === 'lost') { screen = 'lost'; gameKeys.clear(); }
    }
    lastTickFloat = game.tick + acc / tickDur;
    trackPlayer(game, gameKeys.desiredHeading, lastTickFloat);
    drawGame(lastTickFloat);
  } else if (screen === 'menu') drawMenu();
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
                ['Score ' + game.score,
                 'Reached level ' + (game.level + 1) + ' of 20'],
                'TOP 10');
  else if (screen === 'top10') drawTop10();
  else if (screen === 'exit') drawExit();
  if (showLastInput) {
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
window.BE_FLOW = { get screen() { return screen; },
                   get game() { return game; },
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
