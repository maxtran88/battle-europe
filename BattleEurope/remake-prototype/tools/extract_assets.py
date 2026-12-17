#!/usr/bin/env python3
"""Extract Battle Europe HD-remake prototype assets from original data.

Stdlib + PIL only. Reads ../../../original/ (pristine) plus the English-patched
OPTMENU.ICV at ../../../OPTMENU.ICV. Writes PNG sprites/screens and
assets/data.js (all 20 maps, per-map tile metadata, sprite manifest) so
the web prototype works from file:// with no fetch/CORS issues.

Maps: LAYMAP is 20 x 1024 cells, LAYMAP.IDX 20 x 256 u16 sprite ids
(65535 = unused), LAYMAP.BLD 20 x 256 transform targets (0 = none),
LAYMAP.INF is per-sprite info. BLD indexing is off by one in the
original: the table loads at DS:eb87 but destruction (0x544b) reads
[bx-0x147a] = DS:eb86+tile, i.e. target = bld[tile-1]. Using bld[tile]
gave every wall the NEXT wall's damaged sprite (a perpendicular
square chunk before collapse, Max playtest 17 Dec); bld[tile-1] gives
clean same-orientation chains (46->60->90, 53->67->74->85, fences
40-45->89). Each level's tile metadata covers every tile id used in
its cells plus the iterated BLD-transform closure, so destruction can
render every reachable state. Tile sprites are deduped
by sprite id across maps: level-0 sprites keep their historical
tile-{tileId}.png names, later sprites are tile-s{spriteId}.png (the
manifest/level file fields are authoritative either way).
BE_DATA.level0 is levels[0] and manifest.tiles is levels[0].tiles for
backward compatibility. Known anomaly: map 9 cell (0,21) is tile 0,
whose IDX entry (7118) is out of range on every map (tile 0 / BLD 0 is
the no-transform sentinel), so that one used tile has no metadata and
is reported as a decode failure.

PAT span placement: tank/item/fx spans are sequential columns
left-to-right, column top = c - min(c). Tile (LAYMAP.PAT) records are
36-column isometric diamonds: one column-defining span per column whose
bottom `a` follows the diamond profile below, plus overlay spans
(trees/houses/walls) interleaved BEFORE the column they belong to.
Overlay spans must share that column's x — treating every span as its
own column (the first prototype) stretched tiles to 40-88px wide and
left striped transparent columns. Column rule: a span defines the next
column iff a >= 49 and |a - PROFILE[x]| <= 1; otherwise it is an
overlay on column x. Verified: 36/36 columns for all but two level-0
tiles (59: 35, 69: 35 spans total).
Non-tile sprites (tanks/items/fx) have the same overlay structure:
barrel spans (bottom a 32-39, well above the hull bottom profile
a 43-56) are interleaved BEFORE the hull column they belong to.
Treating them as their own columns baked vertical stripe columns in
front of every tank heading NW/NE (Max playtest 17 Dec) and broke
item/fx sprites the same way. Rule: a span with a <= max(a)-14 is an
overlay sharing the FOLLOWING column; all other spans define columns
left-to-right. Verified: every tank group then has consistent width
across all 4 headings (playerAllies 28/28/28/28, was 28/28/31/31).
Palette index 0 is transparent in PAT sprites; the renderer fills a
ground diamond (tile's own dominant ground colour) under every cell.
Upscale: integer NEAREST x3 baked into PNGs, drawn 1:1 on the
1600x1200 canvas (STEP 54x27 = 3x original 18x9), imageSmoothing off
by default (classic pixels, Max's no-image-breaking choice), runtime
smoothing toggle kept as an option only.
"""
import json
import os
import struct
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..'))
ORIG = os.path.join(ROOT, 'original')
OUT = os.path.normpath(os.path.join(HERE, '..', 'assets'))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
sys.path.insert(0, os.path.join(ROOT, 'remake', 'tools'))
import icv  # noqa: E402
import pat  # noqa: E402

SCALE = 3
# Bottom `a` of each of the 36 diamond columns in a LAYMAP tile record.
PROFILE = [50, 51, 51, 52, 52, 53, 53, 54, 54, 55, 55, 56, 56, 57, 57,
           58, 58, 59, 59, 58, 58, 57, 57, 56, 56, 55, 55, 54, 54, 53,
           53, 52, 52, 51, 51, 50]


def palette():
    raw = open(os.path.join(ORIG, 'TANK.PAL'), 'rb').read()
    return [tuple(min(255, raw[i * 3 + k] * 4) for k in range(3))
            for i in range(256)]


PAL = palette()


def pat_sprite(record, tile=False):
    """Render a PAT record. tile=True: 36-column diamond + overlay spans
    sharing their column (see module docstring). Returns (image, meta)
    where meta['anchor'] = native px from sprite top to the diamond
    bottom-tip line (a=59), meta['ground'] = dominant colour of the
    diamond band (rows c>=40) for seamless ground fill."""
    p = pat.parse_record(record)
    ents = p['spans']
    if tile:
        # drop trailing garbage spans (e.g. sprite 335: a=118) that the
        # generic parser accepts; real tile spans have a <= 59
        ents = [e for e in ents if e[0] <= 70]
    if not ents:
        return None, {}
    minc = min(c for a, b, c in ents)
    h = max(a - minc for a, b, c in ents)
    if tile:
        xs, x = [], 0
        for a, b, c in ents:
            if x < 36 and a >= 49 and abs(a - PROFILE[x]) <= 1:
                xs.append(x)
                x += 1
            else:  # overlay on the upcoming column
                xs.append(min(x, 35))
        w = 36
    else:
        # Overlay spans (barrel etc., bottom far above the hull
        # profile) share the following column; see module docstring.
        maxa = max(a for a, b, c in ents)
        xs, x = [], 0
        for a, b, c in ents:
            xs.append(x)
            if a > maxa - 14:
                x += 1
        w = max(xs) + 1
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    pos = 0
    ground = {}
    for (a, b, c), x in zip(ents, xs):
        for j in range(a - c):
            if pos < len(p['pixels']):
                v = p['pixels'][pos]
                if v:
                    im.putpixel((x, c - minc + j), PAL[v] + (255,))
                    if c + j >= 40:  # diamond band
                        ground[PAL[v]] = ground.get(PAL[v], 0) + 1
            pos += 1
    meta = {'anchor': 59 - minc}
    if ground:
        meta['ground'] = '#%02x%02x%02x' % max(ground, key=ground.get)
    return im, meta


WRITTEN = set()


def save_scaled(im, name, scale=SCALE):
    big = im.resize((im.width * scale, im.height * scale), Image.NEAREST)
    big.save(os.path.join(OUT, name))
    WRITTEN.add(name)
    return {'file': name, 'w': im.width, 'h': im.height}


def icv_image(data, index, pal=None):
    ents = {i: (o, l) for i, o, l in icv.read_directory(data)}
    o, l = ents[index]
    w, h, px, block_pal = icv.decode_block(data[o:o + l],
                                            palette=pal is None and l > 4000)
    use = PAL
    if block_pal:
        use = [tuple(min(255, block_pal[i * 3 + k] * 4) for k in range(3))
               for i in range(256)]
        # GDV pixel order: per row, four VGA planes of w/4 bytes (deplane)
        out = bytearray(w * h)
        for y in range(h):
            for p in range(4):
                src = y * w + p * (w // 4)
                for i in range(w // 4):
                    out[y * w + p + i * 4] = px[src + i]
        px = bytes(out)
    im = Image.new('RGBA', (w, h))
    im.putdata([use[v] + (255,) for v in px])
    return im


def main():
    os.makedirs(OUT, exist_ok=True)
    manifest = {'tiles': {}, 'tanks': {}, 'fx': {}, 'items': {},
                'screens': {}}

    lay_recs = pat.records(open(os.path.join(ORIG, 'LAYMAP.PAT'), 'rb').read())
    tank_recs = pat.records(open(os.path.join(ORIG, 'TANK.PAT'), 'rb').read())

    # --- All 20 maps -------------------------------------------------------
    lay_all = open(os.path.join(ORIG, 'LAYMAP'), 'rb').read()
    idx_raw = open(os.path.join(ORIG, 'LAYMAP.IDX'), 'rb').read()
    bld_all = open(os.path.join(ORIG, 'LAYMAP.BLD'), 'rb').read()
    inf = open(os.path.join(ORIG, 'LAYMAP.INF'), 'rb').read()
    if (len(lay_all) < 20 * 1024 or len(idx_raw) < 20 * 256 * 2
            or len(bld_all) < 20 * 256):
        raise ValueError('LAYMAP/IDX/BLD too short for 20 maps')

    levels = []
    sprite_meta = {}   # sprite id -> {file,w,h,anchor,ground} (deduped PNG)
    failed_sprites = set()
    failures = []      # (map, tile, sprite) that could not be decoded
    for map_index in range(20):
        cells = list(lay_all[map_index * 1024:(map_index + 1) * 1024])
        idx = [struct.unpack_from('<H', idx_raw,
                                  (map_index * 256 + t) * 2)[0]
               for t in range(256)]
        bld = list(bld_all[map_index * 256:(map_index + 1) * 256])

        # Every used tile plus the iterated BLD closure (0 = no
        # transform). Original reads bld[tile-1] (DS:eb86+tile).
        needed = set(cells)
        stack = sorted(needed)
        while stack:
            t = stack.pop()
            target = bld[t - 1] if t > 0 else 0
            if target and target not in needed:
                needed.add(target)
                stack.append(target)

        tiles = {}
        for t in sorted(needed):
            sprite_id = idx[t]
            if sprite_id == 65535 or sprite_id >= len(lay_recs) \
                    or sprite_id in failed_sprites:
                failures.append((map_index, t, sprite_id))
                continue
            if sprite_id not in sprite_meta:
                im, smeta = pat_sprite(lay_recs[sprite_id], tile=True)
                if im is None:
                    failed_sprites.add(sprite_id)
                    failures.append((map_index, t, sprite_id))
                    continue
                # Level-0 names stay tile-{tileId}.png; new sprites dedupe
                # across maps as tile-s{spriteId}.png.
                name = (f'tile-{t}.png' if map_index == 0
                        else f'tile-s{sprite_id}.png')
                meta = save_scaled(im, name)
                meta.update(smeta)
                sprite_meta[sprite_id] = meta
            meta = dict(sprite_meta[sprite_id])
            info = inf[sprite_id] if sprite_id < len(inf) else 0
            meta.update({'sprite': sprite_id,
                         'impassable': bool(info & 8),
                         'height': (info & 7) * 8,
                         'class': info & 7,
                         'bld': bld[t - 1] if t > 0 else 0})
            tiles[str(t)] = meta
        levels.append({'cells': cells, 'tiles': tiles, 'bld': bld})
    manifest['tiles'] = levels[0]['tiles']

    # --- Tanks: 12 type groups of 24 records from 72; 8 rotations first --
    # Heading order in game: 0=SE,1=SW,2=NW,3=NE -> rotation idx 0,2,4,6.
    groups = {'playerAllies': 96, 'playerGerman': 240,
              'enemy0': 120, 'enemy1': 168, 'enemy2': 144,
              'enemy3': 216, 'enemy4': 72, 'bomber': 192}
    for name, base in groups.items():
        manifest['tanks'][name] = []
        for rot in (0, 2, 4, 6):
            im, _ = pat_sprite(tank_recs[base + rot])
            manifest['tanks'][name].append(
                save_scaled(im, f'tank-{name}-{rot // 2}.png'))

    # --- Effects + items ---------------------------------------------------
    for i, rec in enumerate((0, 3, 5, 6)):
        im, _ = pat_sprite(tank_recs[rec])
        if im:
            manifest['fx'][f'explosion{i}'] = save_scaled(
                im, f'fx-explosion{i}.png')
    item_names = ['1up', 'bomb', 'fire', 'time', 'pow', 'shield',
                  'shield2', 'speed']
    for i, name in enumerate(item_names):
        im, _ = pat_sprite(tank_recs[16 + i])
        if im:
            manifest['items'][name] = save_scaled(im, f'item-{name}.png')
    # Item codes 8-15 are NOT tank_recs[16+code]: records 24-31 are small
    # diagonal shell trails (several parse inexact / render 1x1). Visually
    # records 8/9 are "500" badges, 10/11 "1000" badges and 12-15 upgrade
    # eagle/medals, matching the code pairs 8/9 (+5), 10/11 (+10) and
    # 12-15 (upgrade, faction variants) in rules-notes. Take the first
    # record of each pair / the first Allies upgrade variant (14).
    for name, rec in (('score5', 8), ('score10', 10), ('upgrade', 14)):
        im, _ = pat_sprite(tank_recs[rec])
        if im and im.getbbox() is not None:  # renders non-empty
            manifest['items'][name] = save_scaled(im, f'item-{name}.png')
    # Gate item (code 6) reuses the shield2 sprite file.
    if 'shield2' in manifest['items']:
        manifest['items']['gate'] = dict(manifest['items']['shield2'])

    # --- Screens ------------------------------------------------------------
    eur = open(os.path.join(ORIG, 'EURMAP.GDV'), 'rb').read()
    # screens at native size: canvas scales them by exact integers
    # (EURMAP 320x200 -> 1600x1200 is the original 4:3 CRT aspect)
    manifest['screens']['eurmap'] = save_scaled(
        icv_image(eur, 0), 'screen-eurmap.png', scale=1)
    optmenu = open(os.path.join(ROOT, 'OPTMENU.ICV'), 'rb').read()  # English
    for idx_, name in ((0, 'menu'), (1, 'faction'), (2, 'password'),
                       (13, 'gameover')):
        manifest['screens'][name] = save_scaled(
            icv_image(optmenu, idx_, pal=PAL), f'screen-{name}.png', scale=1)

    data = {'manifest': manifest, 'levels': levels, 'level0': levels[0]}
    with open(os.path.join(OUT, 'data.js'), 'w') as f:
        f.write('// Generated by tools/extract_assets.py — do not edit.\n')
        f.write('window.BE_DATA = ')
        json.dump(data, f, separators=(',', ':'))
        f.write(';\n')

    # Drop stale generated tile/item PNGs so reruns are deterministic and
    # assets/ contains exactly what the manifest references.
    for name in os.listdir(OUT):
        if (name.startswith(('tile-', 'item-')) and name.endswith('.png')
                and name not in WRITTEN):
            os.remove(os.path.join(OUT, name))

    print(f"levels={len(levels)} tile_sprites={len(sprite_meta)} "
          f"tile_entries={sum(len(l['tiles']) for l in levels)} "
          f"tanks={len(groups)}x4 items={len(manifest['items'])} "
          f"screens={len(manifest['screens'])} "
          f"data_js={os.path.getsize(os.path.join(OUT, 'data.js'))} "
          f"failures={failures} -> {OUT}")


if __name__ == '__main__':
    main()
