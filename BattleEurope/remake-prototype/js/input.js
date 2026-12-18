'use strict';
const BE_INPUT = (() => {
  const DIR_CODES = { ArrowUp: 2, KeyW: 2, ArrowRight: 3, KeyD: 3,
                      ArrowDown: 0, KeyS: 0, ArrowLeft: 1, KeyA: 1 };
  const FIRE_CODES = ['Space', 'ControlLeft', 'ControlRight'];
  const AIR_CODES = ['AltLeft', 'AltRight', 'ShiftLeft', 'ShiftRight', 'KeyX'];

  const SOLO = { DIR_CODES, FIRE_CODES, AIR_CODES };
  const MULTI = [
    { DIR_CODES: {KeyW:2,KeyA:1,KeyS:0,KeyD:3}, FIRE_CODES:['Space','KeyF'], AIR_CODES:['KeyQ','KeyE'] },
    { DIR_CODES: {ArrowUp:2,ArrowLeft:1,ArrowDown:0,ArrowRight:3,Numpad8:2,Numpad4:1,Numpad2:0,Numpad6:3},
      FIRE_CODES:['Enter','NumpadEnter','Numpad0','Backslash'], AIR_CODES:['Slash','NumpadDecimal'] },
  ];

  function createInputLatch(fireNow = () => false, bindings = SOLO) {
    const { DIR_CODES, FIRE_CODES, AIR_CODES } = bindings;
    const held = new Set();
    let latest = null, directionPressed = false, resumed = false;
    let firePressed = false, airPresses = 0;
    return {
      keyDown(code, repeat) {
        if (repeat || held.has(code)) return false;
        if (Object.hasOwn(DIR_CODES, code)) {
          latest = code;
          directionPressed = true;
          resumed = false;
        } else if (FIRE_CODES.includes(code)) {
          firePressed = !fireNow();
        } else if (AIR_CODES.includes(code)) {
          airPresses++;
        } else {
          return false;
        }
        held.add(code);
        return true;
      },
      keyUp(code) {
        if (!held.delete(code) || code !== latest) return null;
        // Set iteration follows press order. Repeats never reinsert a key.
        let fallback = null;
        for (const key of held)
          if (Object.hasOwn(DIR_CODES, key)) fallback = key;
        if (fallback === null) {
          resumed = false;
          return null;
        }
        latest = fallback;
        directionPressed = false;
        resumed = true;
        return DIR_CODES[latest];
      },
      clear() {
        held.clear();
        latest = null;
        directionPressed = resumed = firePressed = false;
        airPresses = 0;
      },
      get desiredHeading() {
        return held.has(latest) || directionPressed ? DIR_CODES[latest] : null;
      },
      consume() {
        const move = held.has(latest);
        const input = {
          heading: this.desiredHeading,
          move,
          pressed: directionPressed,
          resumed,
          fire: firePressed || FIRE_CODES.some(code => held.has(code)),
          firePressed,
          airstrike: airPresses > 0,
        };
        directionPressed = resumed = firePressed = false;
        if (input.airstrike) airPresses--;
        return input;
      },
    };
  }
  const TAP_MS = 30, RELEASE_MS = 90, REMAP_WINDOW_MS = 25, REMAP_HOLD_MS = 100;

  function qualifyDirections(actions, face, bindings = SOLO) {
    const { DIR_CODES } = bindings;
    const held = new Map();
    let lastBackspace = -Infinity;
    let active = null, tap = null, pressed = false, resumed = false;
    let lastHeld = null;
    let preview = false;

    function advance(now) {
      let next = null, speculative = false;
      lastHeld = null;
      for (const [code, key] of held) {
        if (now >= key.releaseAt) {
          held.delete(code);
          continue;
        }
        lastHeld = key;
        const age = now - key.started;
        const ready = key.remap ? age > REMAP_HOLD_MS : age >= TAP_MS;
        if (!ready && key.remap) continue;
        next = key;
        speculative = !ready;
      }
      if (next === active && speculative === preview) return;
      const old = active;
      const wasPreview = preview;
      active = next;
      preview = speculative;
      if (active && !preview) {
        pressed = !active.used;
        resumed = active.used;
        active.used = true;
        tap = null;
      } else if (!active && old && !wasPreview && pressed) {
        tap = old;
      }
      face(active?.heading ?? tap?.heading ?? null, preview);
    }

    return {
      advance,
      get desiredHeading() { return active?.heading ?? tap?.heading ?? null; },
      keyDown(code, repeat, now) {
        if (code === 'Backspace') {
          if (!repeat) {
            lastBackspace = now;
            const a = held.get('KeyA');
            if (a && Math.abs(now - a.started) <= REMAP_WINDOW_MS)
              a.remap = true;
          }
        } else if (!Object.hasOwn(DIR_CODES, code)) {
          actions.keyDown(code, repeat);
        } else {
          const key = held.get(code);
          if (key && now < key.releaseAt) {
            // A repeat reaffirms a hold, but cannot take over from a newer direction.
            if (key.releaseAt !== Infinity) key.releaseAt = Infinity;
            else if (!repeat) key.duplicateAt = now;
          } else if (!repeat) {
            held.delete(code);
            held.set(code, { heading: DIR_CODES[code], started: now,
                             remap: code === 'KeyA' && Math.abs(now - lastBackspace) <= REMAP_WINDOW_MS,
                             used: false, releaseAt: Infinity, duplicateAt: -Infinity });
          }
        }
        advance(now);
      },
      keyUp(code, now) {
        const key = held.get(code);
        if (key) {
          if (now - key.duplicateAt < TAP_MS) {
            // The matching short duplicate release does not end the original hold.
            key.duplicateAt = -Infinity;
          } else {
            const age = now - key.started;
            if (!(key.remap ? age > REMAP_HOLD_MS : age >= TAP_MS)) {
              held.delete(code);
            } else if (key.releaseAt === Infinity) {
              // Preserve a deliberate tap that crossed the threshold between frames.
              advance(now);
              key.releaseAt = now + RELEASE_MS;
            }
          }
        } else {
          actions.keyUp(code);
        }
        advance(now);
      },
      consume() {
        const input = { ...actions.consume(), heading: preview ? null : this.desiredHeading,
                        move: !preview && active !== null, pressed: !preview && pressed,
                        resumed: !preview && resumed, blockMovement: preview,
                        heldHeading: active?.heading ?? lastHeld?.heading ?? null };
        if (!preview) {
          pressed = resumed = false;
          tap = null;
        }
        return input;
      },
      clear() {
        held.clear();
        actions.clear();
        const wasPreview = preview;
        lastBackspace = -Infinity;
        active = tap = lastHeld = null;
        preview = pressed = resumed = false;
        if (wasPreview) face(null, false);
      },
    };
  }

  return { DIR_CODES, FIRE_CODES, AIR_CODES, SOLO, MULTI, createInputLatch, qualifyDirections };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = BE_INPUT;
