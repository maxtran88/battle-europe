#!/usr/bin/env python3
"""Before/after z-order strip: tank in a palm grove (level-0 tile-6,
passable anchor 44). Before: anchor-only classification depth-sorted
palms as tall, front canopy covered the tank. After: isTallTile
(passable = ground) draws palms below the tank. PIL composite from
real assets/layout, same math as main.js (VM has no browser)."""
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.join(os.path.dirname(__file__), '..')
ASSETS = os.path.join(ROOT, 'assets')
STEP_X, STEP_Y, SCALE = 54, 27, 3


def img(name):
    return Image.open(os.path.join(ASSETS, name)).convert('RGBA')


def font(size):
    for p in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',):
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def panel(before):
    W, H = 560, 460
    im = Image.new('RGB', (W, H), (185, 154, 104))
    d = ImageDraw.Draw(im)
    palm = img('tile-6.png')            # 108x132 baked x3, anchor 44
    tank = img('tank-playerAllies-2.png')
    cells = [(x, y) for y in range(5) for x in range(5)]

    def iso(x, y):
        return W // 2 + (x - y) * STEP_X, 150 + (x + y) * STEP_Y

    def ground(x, y):
        cx, cy = iso(x, y)
        d.polygon([(cx, cy - STEP_Y - 1), (cx + STEP_X + 1, cy),
                   (cx, cy + STEP_Y + 1), (cx - STEP_X - 1, cy)],
                  fill=(185, 154, 104))

    def draw_palm(x, y):
        cx, cy = iso(x, y)
        im.paste(palm, (cx - palm.width // 2, cy + STEP_Y - 44 * SCALE), palm)

    def draw_tank():
        cx, cy = iso(2, 2)
        im.paste(tank, (cx - tank.width // 2, cy + STEP_Y - tank.height), tank)

    for x, y in cells:
        ground(x, y)
    if before:
        # anchor-only: palms depth-sort x+y vs tank depth 2+2+0.5
        for depth, kind, x, y in sorted(
                [(x + y, 'palm', x, y) for x, y in cells] +
                [(4.5, 'tank', 2, 2)]):
            draw_palm(x, y) if kind == 'palm' else draw_tank()
    else:
        for x, y in cells:      # passable palms = ground pass
            draw_palm(x, y)
        draw_tank()
    d.rectangle([0, 0, W, 44], fill=(10, 14, 6))
    d.text((16, 10), 'BEFORE: canopy covers tank' if before
           else 'AFTER: tank on top in grove',
           font=font(22), fill=(255, 217, 77))
    return im


def main():
    out = Image.new('RGB', (1120, 460), (0, 0, 0))
    out.paste(panel(True), (0, 0))
    out.paste(panel(False), (560, 0))
    path = os.path.join(ROOT, 'renders', 'zorder-strip.png')
    out.save(path)
    print('render ->', path)


if __name__ == '__main__':
    main()
