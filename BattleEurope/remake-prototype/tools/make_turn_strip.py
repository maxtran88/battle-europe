#!/usr/bin/env python3
"""Turn-retarget strip from ACTUAL simulated frames: tools/turn_sim.js
(node, VM) drives press+hold Right then press+hold Up mid-turn and
writes renders/turn-strip.json; this draws each tick with the real
tank sprite for that visual heading. PIL composite, not a browser
screenshot.
Usage: node tools/turn_sim.js renders/turn-strip.json &&
       python3 tools/make_turn_strip.py"""
import json, os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
frames = json.load(open(os.path.join(ROOT, 'renders', 'turn-strip.json')))['frames']
sprites = [Image.open(os.path.join(ROOT, 'assets', f'tank-playerAllies-{h}.png')).convert('RGBA')
           for h in range(4)]
font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 20)
small = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 17)
NAMES = ['SE', 'SW', 'NW', 'NE']
panels = []
for f in frames:
    W, H = 360, 320
    im = Image.new('RGB', (W, H), (24, 30, 16))
    d = ImageDraw.Draw(im, 'RGBA')
    cx, cy = 180 + (f['dx'] - f['dy']) * 54, 190 + (f['dx'] + f['dy']) * 27
    d.polygon([(180, 190 - 27), (180 + 54, 190), (180, 190 + 27), (180 - 54, 190)],
              outline=(110, 96, 62), width=2)
    d.polygon([(cx, cy - 27), (cx + 54, cy), (cx, cy + 27), (cx - 54, cy)],
              fill=(150, 128, 84))
    tank = sprites[f['visual']]
    tw, th = tank.size
    im.paste(tank, (int(cx - tw / 2), int(cy + 27 - th)), tank)
    d.text((12, 10), f['label'], font=font, fill=(244, 241, 228))
    d.text((12, H - 56), f"sprite {NAMES[f['visual']]}",
           font=small, fill=(205, 187, 122))
    d.text((12, H - 30), f"cell offset ({f['dx']},{f['dy']})",
           font=small, fill=(205, 187, 122))
    panels.append(im)
strip = Image.new('RGB', (360 * len(panels), 320), (0, 0, 0))
for i, p in enumerate(panels):
    strip.paste(p, (360 * i, 0))
out = os.path.join(ROOT, 'renders', 'turn-strip.png')
strip.save(out)
print(out, strip.size)
