#!/usr/bin/env python3
"""Crop approved shell art, key black to alpha, and align each axis to +X."""
import json
import math
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
source = Image.open(ROOT.parent / 'SHELL-LEVELS-SPRITES.png').convert('RGBA')
data_file = ROOT / 'assets/data.js'
data = json.loads(data_file.read_text().split('window.BE_DATA =', 1)[1].strip().removesuffix(';'))
profiles = {}
# Crop, head and tail points in the approved sheet; lengths are canvas pixels.
for damage, box, head, tail, length in [
    (1, (90, 380, 450, 690), (373, 452), (110, 660), 26),
    (2, (540, 285, 1180, 790), (1042, 414), (570, 761), 38),
    (4, (850, 100, 2190, 1010), (1970, 335), (900, 970), 54),
]:
    im = source.crop(box)
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, _ = px[x, y]
            # The diagonal gap separates the overlapping crop rectangles.
            other = damage > 1 and ((y + box[1] > -.8 * (x + box[0]) + 1500) != (damage == 4))
            px[x, y] = (r, g, b, 0 if max(r, g, b) <= 24 or other else 255)
    angle = math.degrees(math.atan2(head[1] - tail[1], head[0] - tail[0]))
    im = im.rotate(angle, Image.Resampling.BICUBIC, expand=True)
    bounds = im.getbbox()
    assert bounds
    im = im.crop(bounds)
    scale = length / im.width
    size = (length, round(im.height * scale))
    im = im.resize(size, Image.Resampling.LANCZOS)
    # Resampling can leave near-black ringing at almost transparent edges.
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            if max(px[x, y][:3]) <= 24:
                px[x, y] = (0, 0, 0, 0)
    assert all(a == 0 or max(r, g, b) > 24 for r, g, b, a in
               (im.getpixel((x, y)) for y in range(im.height) for x in range(im.width)))

    def core_centre(lo, hi):
        points = [(x + .5, y + .5, a * (min(r, g, b) / 255) ** 2)
                  for y in range(im.height) for x in range(im.width) if lo <= x + .5 < hi
                  for r, g, b, a in [px[x, y]]]
        total = sum(w for x, y, w in points)
        assert total > 0
        return (sum(x * w for x, y, w in points) / total,
                sum(y * w for x, y, w in points) / total)

    # Calibrate on the final resized pixels; hand-picked sheet points missed the bright core.
    head_x, head_y = core_centre(.75 * length, length)
    tail_x, tail_y = core_centre(.25 * length, .6 * length)
    axis_angle = math.atan2(head_y - tail_y, head_x - tail_x)
    name = f'shell-damage{damage}.png'
    im.save(ROOT / 'assets' / name)
    assert im.mode == 'RGBA' and im.getextrema()[3][0] == 0
    assert 0 < head_x < size[0] and 0 < head_y < size[1]
    profiles[str(damage)] = dict(file=name, w=size[0], h=size[1], headX=round(head_x, 4), headY=round(head_y, 4), axisAngle=round(axis_angle, 6))
    print(damage, profiles[str(damage)])
data['manifest']['shells'] = profiles
data_file.write_text('// Generated assets; see tools/extract_assets.py, extract_tank_tiers.py and extract_shell_sprites.py.\nwindow.BE_DATA = ' + json.dumps(data, separators=(',', ':')) + ';\n')
