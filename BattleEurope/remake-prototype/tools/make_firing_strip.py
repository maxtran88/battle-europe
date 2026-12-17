#!/usr/bin/env python3
"""Firing-sequence strip from ACTUAL computed positions:
tools/firing_sim.js (node, VM) samples shell/recoil/flash at 60fps and
writes renders/firing-strip.json; this script draws selected frames
with the real tank sprite. PIL composite, not a browser screenshot.
Usage: node tools/firing_sim.js renders/firing-strip.json &&
       python3 tools/make_firing_strip.py"""
import json, os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
data = json.load(open(os.path.join(ROOT, 'renders', 'firing-strip.json')))
frames = data['frames']
# tank at cell (20,16): iso origin; panel shows area around it
OX, OY = (20 - 16) * 54, (20 + 16) * 27
tank = Image.open(os.path.join(ROOT, 'assets', 'tank-playerAllies-2.png')).convert('RGBA')
font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 22)
small = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 18)

picks_ms = [0, 35, 110, 220, 440, 880]
panels = []
for ms in picks_ms:
    f = min(frames, key=lambda fr: abs(fr['ageMs'] - ms))
    W, H = 420, 340
    im = Image.new('RGB', (W, H), (24, 30, 16))
    d = ImageDraw.Draw(im, 'RGBA')
    cx, cy = 250, 200  # tank cell centre in panel
    # ground diamond
    d.polygon([(cx, cy - 27), (cx + 54, cy), (cx, cy + 27), (cx - 54, cy)],
              fill=(150, 128, 84))
    # tank sprite with recoil offset (bottom at cy+27, as renderer)
    tw, th = tank.size
    im.paste(tank, (int(cx - tw / 2 + f['recoilX']),
                    int(cy + 27 - th + f['recoilY'])), tank)
    # muzzle flash at barrel tip (heading NW: screen dir (-1,-0.5) norm)
    ex, ey = -0.894, -0.447
    if f['flashAlpha'] > 0:
        fx = cx + f['recoilX'] + ex * 36
        fy = cy + f['recoilY'] - 30 + ey * 36
        r = f['flashR']
        d.ellipse([fx - r, fy - r, fx + r, fy + r],
                  fill=(255, 140, 48, int(255 * f['flashAlpha'])))
        d.ellipse([fx - r * .55, fy - r * .55, fx + r * .55, fy + r * .55],
                  fill=(255, 233, 168, int(255 * f['flashAlpha'])))
    # shell at computed screen position relative to tank origin
    sx = cx + (f['screenX'] - OX)
    sy = cy + (f['screenY'] - OY)
    d.line([sx - ex * 11, sy - ey * 11, sx + ex * 11, sy + ey * 11],
           fill=(255, 176, 48), width=6)
    d.line([sx - ex * 6, sy - ey * 6, sx + ex * 8, sy + ey * 8],
           fill=(255, 246, 216), width=3)
    d.text((14, 10), f"t={f['ageMs']}ms", font=font, fill=(244, 241, 228))
    d.text((14, H - 58), f"shell dist {f['dist']:.2f} cells", font=small,
           fill=(205, 187, 122))
    d.text((14, H - 32), f"recoil {f['recoilPx']:.1f}px", font=small,
           fill=(205, 187, 122))
    panels.append(im)

strip = Image.new('RGB', (420 * len(panels), 340), (0, 0, 0))
for i, p in enumerate(panels):
    strip.paste(p, (420 * i, 0))
out = os.path.join(ROOT, 'renders', 'firing-strip.png')
strip.save(out)
print('wrote', out, strip.size)
