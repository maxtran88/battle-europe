#!/usr/bin/env python3
"""Render renders/destruction-strip.png + renders/tank-sprites.png
from computed data (PIL composite, not a browser screenshot; VM has
no browser). Destruction strip: level-0 stone wall 46, impact,
collapseAnim frames (old sprite sinking/fading over damaged 60),
damaged 60, rubble 90 — same orientation throughout, no square chunk.
Tank sheet: all 32 tank sprites after the overlay-span fix."""
import json
import os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..'))
ASSETS = os.path.join(ROOT, 'assets')
RENDERS = os.path.join(ROOT, 'renders')

data = json.load(open(os.path.join(RENDERS, 'destruction-strip.json')))
metas = data['metas']  # 46, 60, 90


def sprite(meta):
    return Image.open(os.path.join(ASSETS, meta['file'])).convert('RGBA')


def ground(d, cx, cy, color):
    d.polygon([(cx, cy - 27), (cx + 54, cy), (cx, cy + 27), (cx - 54, cy)],
              fill=color)


# --- destruction strip -------------------------------------------------
frames = [
    ('before: wall 46', metas[0], None, None),
    ('impact', metas[0], None, 'fx'),
    ('collapse 75ms', metas[1], (metas[0], data['collapse'][1]), 'dust'),
    ('collapse 150ms', metas[1], (metas[0], data['collapse'][2]), 'dust'),
    ('collapse 225ms', metas[1], (metas[0], data['collapse'][3]), 'dust'),
    ('damaged 60', metas[1], None, None),
    ('rubble 90', metas[2], None, None),
]
cellw, cellh = 220, 260
im = Image.new('RGB', (cellw * len(frames), cellh), (18, 22, 10))
d = ImageDraw.Draw(im, 'RGBA')
for i, (label, meta, old, fx) in enumerate(frames):
    x = i * cellw
    cx, cy = x + cellw // 2, 150
    d.rectangle([x, 0, x + cellw - 1, cellh - 1], outline=(80, 90, 60))
    ground(d, cx, cy, tuple(int(meta['ground'][j:j + 2], 16)
                            for j in (1, 3, 5)))
    sp = sprite(meta)
    im.paste(sp, (cx - sp.width // 2, cy + 27 - meta['anchor'] * 3), sp)
    if old:
        ometa, anim = old
        osp = sprite(ometa)
        alpha = osp.split()[3].point(
            lambda a: int(a * anim['oldAlpha']))
        osp.putalpha(alpha)
        # dust
        r = anim['dustRadius']
        for ox, oy, rr in [(-26, -4, .55), (0, 0, .8), (26, -4, .55)]:
            d.ellipse([cx + ox - r * rr, cy + 27 + oy - r * rr * .42,
                       cx + ox + r * rr, cy + 27 + oy + r * rr * .42],
                      fill=(184, 168, 136, int(255 * anim['dustAlpha'])))
        im.paste(osp, (cx - osp.width // 2,
                       cy + 27 - ometa['anchor'] * 3 +
                       int(anim['sinkPx'])), osp)
    if fx == 'fx':
        fxm = {'file': 'fx-explosion1.png'}
        fsp = sprite(fxm)
        im.paste(fsp, (cx - fsp.width // 2, cy - 60), fsp)
    d.text((x + 8, 8), label, fill=(255, 255, 0))
im.save(os.path.join(RENDERS, 'destruction-strip.png'))
print('destruction-strip.png', im.size)

# --- tank sprite sheet (after overlay fix) -----------------------------
s = open(os.path.join(ASSETS, 'data.js')).read()
D = json.loads(s[s.index('{'):s.rindex(';')])
groups = D['manifest']['tanks']
cellw, cellh, cols = 200, 200, 4
rows = len(groups)
im = Image.new('RGB', (cols * cellw, rows * cellh), (24, 28, 16))
d = ImageDraw.Draw(im)
for r, (name, set_) in enumerate(groups.items()):
    for c, meta in enumerate(set_):
        x, y = c * cellw, r * cellh
        d.rectangle([x, y, x + cellw - 1, y + cellh - 1],
                    outline=(80, 90, 60))
        sp = sprite(meta)
        im.paste(sp, (x + (cellw - sp.width) // 2,
                      y + 34 + (140 - sp.height) // 2), sp)
        d.text((x + 4, y + 4), f'{name}-{c}', fill=(255, 255, 0))
        d.text((x + 4, y + cellh - 16), f"{meta['w']}x{meta['h']} native",
               fill=(255, 255, 255))
im.save(os.path.join(RENDERS, 'tank-sprites.png'))
print('tank-sprites.png', im.size)
