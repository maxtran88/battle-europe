'use strict';
const BE_DEBUG = (() => {
  const CURRENT = 'be-log-current';
  const PREVIOUS = 'be-log-previous';
  const VERSION = 2;

  function createLog({ clock, storage, header, capacity = 5000, interval = 2000 }) {
    const buffer = new Array(capacity);
    let next = 0, size = 0, dropped = 0, dirty = true, lastWrite = clock();

    function read(key) {
      try {
        const session = JSON.parse(storage().getItem(key));
        return Array.isArray(session?.entries) ? session : null;
      } catch { return null; }
    }

    const last = read(CURRENT);
    const previous = last?.entries.length ? last : read(PREVIOUS);
    if (previous && previous === last) {
      try { storage().setItem(PREVIOUS, JSON.stringify(previous)); } catch {}
    }

    function entries() {
      const first = (next - size + capacity) % capacity;
      return Array.from({ length: size }, (_, i) => buffer[(first + i) % capacity]);
    }

    const session = () => ({ header, dropped, entries: entries() });
    function flush(force = false) {
      if (!dirty) return;
      const now = clock();
      if (!force && now - lastWrite < interval) return;
      lastWrite = now;
      try {
        storage().setItem(CURRENT, JSON.stringify(session()));
        dirty = false;
      } catch {
        // Storage can be disabled or full. The buffered events can still be exported.
      }
    }

    flush(true);
    return {
      add(type, fields) {
        buffer[next] = { ms: Math.round(clock()), type, ...fields };
        next = (next + 1) % capacity;
        if (size === capacity) dropped++;
        else size++;
        dirty = true;
      },
      entries,
      flush,
      exportData: () => ({ schemaVersion: VERSION, current: session(), previous }),
    };
  }

  function download(data, doc, urls, defer) {
    const link = doc.createElement('a');
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const url = urls.createObjectURL(blob);
    link.href = url;
    link.download = 'battle-europe-log.json';
    doc.body.appendChild(link);
    try { link.click(); }
    finally {
      link.remove();
      defer(() => urls.revokeObjectURL(url), 1000);
    }
  }

  function trackPlayer(log, logic) {
    let player, desired, heading, visual, start, duration, end, x, y, arrived;

    return (game, desiredHeading, tickFloat, levelStart = false, p = game.player) => {
      const replaced = p !== player;
      const moveChanged = replaced || p.moveStartTick !== start || p.moveDurTicks !== duration;
      const arrival = !replaced && !arrived && tickFloat >= end;
      const visible = logic.visualHeading(p, 1, true);
      const headingChanged = replaced || desired !== desiredHeading ||
        heading !== p.heading || visual !== visible;

      if (arrival || moveChanged || headingChanged) {
        const info = {
          playerId: p.id, lifeId: p.lifeId, mode: game.mode,
          level: game.level, tick: game.tick, tickFloat: +tickFloat.toFixed(4),
          desiredHeading, heading: p.heading, visualHeading: visible,
          x: p.x, y: p.y,
        };
        if (arrival) {
          log.add('cellArrival', { ...info, x, y, renderX: x, renderY: y });
          arrived = true;
        }
        if (replaced || headingChanged || (moveChanged && p.moveStartTick >= 0)) {
          const v = logic.interpPos(p, tickFloat);
          const position = { ...info, renderX: +v.x.toFixed(4), renderY: +v.y.toFixed(4) };
          if (replaced) log.add(levelStart ? 'levelStart' : 'respawn',
                                { ...position, faction: game.faction, mapIndex: game.mapIndex });
          if (headingChanged) log.add('heading', position);
          if (moveChanged && p.moveStartTick >= 0) {
            // In gameplay only the nearest-cell settle uses half a tick or less.
            log.add(p.moveDurTicks <= 0.5 ? 'moveSettle' : 'moveStart', {
              ...position, fromX: p.fromX, fromY: p.fromY,
              startTick: p.moveStartTick, durationTicks: p.moveDurTicks,
            });
          }
        }
        if (moveChanged) {
          start = p.moveStartTick;
          duration = p.moveDurTicks;
          end = start + duration;
          x = p.x;
          y = p.y;
          arrived = tickFloat >= end;
        }
        player = p;
        desired = desiredHeading;
        heading = p.heading;
        visual = visible;
      }
    };
  }

  return { createLog, download, trackPlayer };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = BE_DEBUG;
