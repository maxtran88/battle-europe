#!/usr/bin/env python3
"""Compose menu + gameplay preview PNGs from the prototype's own assets
and layout math (no headless browser on VM; labelled as PIL composites,
not browser screenshots)."""
import json
import os

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..'))
ASSETS = os.path.join(ROOT, 'assets')
OUT = os.path.join(ROOT, 'renders')
W, H = 1600, 1200
STEP_X, STEP_Y, SCALE = 54, 27, 3  # assets baked x3, pasted 1:1


def load_data():
    text = open(os.path.join(ASSETS, 'data.js')).read()
    return json.loads(text[text.index('{'):text.rindex('}') + 1])


def font(size):
    for p in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
              '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'):
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def img(meta):
    return Image.open(os.path.join(ASSETS, meta['file'])).convert('RGBA')


# --- modern menu UI renders: PIL approximation of js/main.js vector UI
# (same layout constants, colours and copy; not browser screenshots) ---
GOLD = (232, 195, 60); KHAKI = (205, 187, 122); TEXT = (244, 241, 228)
MUTED = (169, 176, 140); PANEL = (14, 20, 9); EDGE = (120, 110, 70)
BTN = (38, 50, 24); BTN_SEL = (84, 102, 38)


def backdrop(data):
    im = img(data['manifest']['screens']['eurmap']).resize(
        (W, H), Image.BILINEAR).convert('RGB')
    dark = Image.new('RGB', (W, H), (6, 10, 3))
    return Image.blend(im, dark, 0.62)


def title_block(d, eyebrow, title, sub):
    d.text((W // 2, 128), eyebrow, font=font(30), fill=KHAKI, anchor='mm')
    d.text((W // 2, 205), title, font=font(100), fill=TEXT, anchor='mm',
           stroke_width=2, stroke_fill=(0, 0, 0))
    d.rectangle([W // 2 - 150, 270, W // 2 + 150, 275], fill=GOLD)
    if sub:
        d.text((W // 2, 338), sub, font=font(34), fill=MUTED, anchor='mm')


def button(d, r, label, sub, selected):
    x, y, w, h = r
    d.rounded_rectangle([x, y, x + w, y + h], 18,
                        fill=BTN_SEL if selected else BTN,
                        outline=GOLD if selected else EDGE,
                        width=4 if selected else 2)
    if selected:
        d.rounded_rectangle([x + 14, y + 16, x + 22, y + h - 16], 4,
                            fill=GOLD)
        d.text((x + 40, y + h // 2), '>', font=font(44), fill=GOLD,
               anchor='lm')
    d.text((x + 78, y + h // 2 - 24), label, font=font(46),
           fill=(255, 255, 255) if selected else TEXT, anchor='lm')
    if sub:
        d.text((x + 80, y + h // 2 + 26), sub, font=font(27),
               fill=MUTED, anchor='lm')


def footer(d, text):
    d.text((W // 2, H - 46), text, font=font(28), fill=TEXT, anchor='mm')


def menu_render(data):
    im = backdrop(data)
    d = ImageDraw.Draw(im)
    title_block(d, 'H D   R E M A K E', 'BATTLE EUROPE',
                'Isometric tank warfare - 20 levels')
    items = [('FACTION', 'Choose Allies or German campaign'),
             ('PASSWORD', 'Jump to a level with a passcode'),
             ('EXIT', 'Leave the game')]
    for i, (label, sub) in enumerate(items):
        button(d, (470, 512 + i * 132, 660, 104), label, sub, i == 0)
    footer(d, 'Up/Down select - Enter confirm - Click works too')
    return im


def faction_render(data):
    im = backdrop(data)
    d = ImageDraw.Draw(im)
    title_block(d, 'C A M P A I G N', 'CHOOSE FACTION',
                'Same war, opposite direction')
    info = [('ALLIES', (91, 141, 217), 'playerAllies',
             'Advance west -> east', 'Levels 1 - 20'),
            ('GERMAN', (200, 75, 60), 'playerGerman',
             'Advance east -> west', 'Levels 20 - 1')]
    for i, (name, color, tank_set, d1, d2) in enumerate(info):
        x, y, w, h = 210 + i * 640, 400, 540, 560
        sel = i == 0
        d.rounded_rectangle([x, y, x + w, y + h], 28,
                            fill=(30, 42, 18) if sel else PANEL,
                            outline=GOLD if sel else EDGE,
                            width=5 if sel else 2)
        d.rectangle([x + 4, y + 4, x + w - 4, y + 18], fill=color)
        meta = data['manifest']['tanks'][tank_set][3]
        sp = img(meta)
        tw = 360
        sp = sp.resize((tw, tw * sp.height // sp.width), Image.NEAREST)
        im.paste(sp, (x + (w - tw) // 2, y + 78), sp)
        d = ImageDraw.Draw(im)
        d.text((x + w // 2, y + 420), name, font=font(68),
               fill=(255, 255, 255) if sel else TEXT, anchor='mm')
        d.text((x + w // 2, y + 480), d1, font=font(31), fill=MUTED,
               anchor='mm')
        d.text((x + w // 2, y + 522), d2, font=font(31), fill=MUTED,
               anchor='mm')
    footer(d, 'Left/Right select - Enter start campaign - Esc back')
    return im


def password_render(data):
    im = backdrop(data)
    d = ImageDraw.Draw(im)
    title_block(d, 'L E V E L   S E L E C T', 'PASSCODE',
                'Enter the code from the Europe map')
    value = '50'
    w, h, gap = 92, 118, 20
    total = 4 * w + 3 * gap
    for i in range(4):
        x = W // 2 - total // 2 + i * (w + gap)
        active = i == len(value)
        d.rounded_rectangle([x, 400, x + w, 400 + h], 14, fill=(10, 14, 5),
                            outline=GOLD if active else EDGE,
                            width=4 if active else 2)
        if i < len(value):
            d.text((x + w // 2, 400 + h // 2), value[i], font=font(72),
                   fill=TEXT, anchor='mm')
    keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'DEL', '0', 'OK']
    bw, bh, pgap, top = 150, 92, 18, 560
    for i, k in enumerate(keys):
        x = W // 2 - (bw * 3 + pgap * 2) // 2 + (i % 3) * (bw + pgap)
        y = top + (i // 3) * (bh + pgap)
        sel = k == 'OK'
        d.rounded_rectangle([x, y, x + bw, y + bh], 16,
                            fill=BTN_SEL if sel else BTN,
                            outline=GOLD if sel else EDGE,
                            width=4 if sel else 2)
        d.text((x + bw // 2, y + bh // 2), k,
               font=font(36 if len(k) > 1 else 48),
               fill=GOLD if k == 'OK' else TEXT, anchor='mm')
    d.rounded_rectangle([620, 1046, 980, 1118], 16, fill=(20, 26, 12),
                        outline=EDGE, width=2)
    d.text((W // 2, 1082), 'CANCEL', font=font(34), fill=TEXT, anchor='mm')
    footer(d, 'Type digits or use the pad - Enter OK - Esc cancel')
    return im


def gameplay_render(data):
    cells = data['level0']['cells']
    tiles = data['level0']['tiles']  # per-level meta: impassable/height
    im = Image.new('RGB', (W, H), (7, 10, 4))
    d = ImageDraw.Draw(im)
    # camera centred near player spawn (28,15), same math as main.js
    pcx, pcy = (28 - 15) * STEP_X, (28 + 15) * STEP_Y
    cam_x = max(-31 * STEP_X - 60, min(31 * STEP_X + 60 - W, pcx - W // 2))
    cam_y = max(-190, min(62 * STEP_Y + 40 - H,
                          pcy - (H - 86) // 2 - 43))

    def iso(x, y):
        return (x - y) * STEP_X - cam_x, (x + y) * STEP_Y - cam_y

    entities = [(28, 15, 'playerAllies', 2), (20, 10, 'enemy0', 0),
                (18, 18, 'enemy1', 0), (22, 22, 'bomber', 0),
                (24, 8, 'enemy0', 0), (23, 17, 'playerAllies', 0)]
    # Two-pass z-order, same as main.js / logic.js isTallTile:
    # passable terrain (incl. palms) always below tanks; impassable
    # tall overlays (houses/walls/fences) depth-sort by x+y.
    def is_tall(meta):
        return bool(meta and meta.get('impassable') and
                    (meta.get('anchor', 0) > 19 or
                     meta.get('height', 0) >= 8))
    drawables = [(x + y - 1000, 'cell', x, y)
                 for y in range(32) for x in range(32)]
    for y in range(32):
        for x in range(32):
            meta = tiles.get(str(cells[y * 32 + x]))
            if is_tall(meta):
                drawables.append((x + y, 'tall', x, y))
    drawables += [(x + y + 0.5, 'ent', x, y) for x, y, _, _ in entities]
    drawables.append((26 + 13 + 0.55, 'shell', 26, 13))
    for _, kind, x, y in sorted(drawables):
        cx, cy = iso(x, y)
        if kind == 'cell':
            meta = tiles.get(str(cells[y * 32 + x]))
            ground = (185, 154, 104)
            if meta and meta.get('ground'):
                g = meta['ground'].lstrip('#')
                ground = tuple(int(g[i:i + 2], 16) for i in (0, 2, 4))
            d.polygon([(cx, cy - STEP_Y - 1), (cx + STEP_X + 1, cy),
                       (cx, cy + STEP_Y + 1), (cx - STEP_X - 1, cy)],
                      fill=ground)
            if meta and not is_tall(meta):
                sp = img(meta)  # baked x3, ground/passable terrain
                top = cy + STEP_Y - meta.get('anchor', meta['h']) * SCALE
                im.paste(sp, (cx - sp.width // 2, top), sp)
        elif kind == 'tall':
            meta = tiles.get(str(cells[y * 32 + x]))
            if meta:
                sp = img(meta)
                top = cy + STEP_Y - meta.get('anchor', meta['h']) * SCALE
                im.paste(sp, (cx - sp.width // 2, top), sp)
        elif kind == 'shell':
            # small elongated shell heading NW, as in main.js drawShell
            d.line([(cx + 8, cy - 26), (cx - 8, cy - 34)],
                   fill=(255, 176, 48), width=6)
            d.line([(cx + 5, cy - 27), (cx - 6, cy - 33)],
                   fill=(255, 246, 216), width=3)
        else:
            name, heading = [(n, h) for ex, ey, n, h in entities
                             if ex == x and ey == y][0]
            meta = data['manifest']['tanks'][name][heading]
            sp = img(meta)  # baked x3
            im.paste(sp, (cx - sp.width // 2, cy + STEP_Y - sp.height), sp)
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, 86], fill=(0, 0, 0))
    d.text((36, 22), 'SCORE 0000   HISCORE 0000', font=font(40),
           fill=(255, 217, 77))
    d.text((940, 26), 'ENEMY 60   LIVES 3   AIR 3', font=font(34),
           fill='white')
    d.text((W // 2, H - 40),
           'Arrows/WASD move · Space fire · Alt airstrike · Esc pause',
           font=font(24), fill='white', anchor='mm')
    return im


def main():
    os.makedirs(OUT, exist_ok=True)
    data = load_data()
    menu_render(data).save(os.path.join(OUT, 'menu.png'))
    faction_render(data).save(os.path.join(OUT, 'faction.png'))
    password_render(data).save(os.path.join(OUT, 'password.png'))
    game = gameplay_render(data)
    game.save(os.path.join(OUT, 'gameplay.png'))
    # crop around player spawn on sand: tank must sit ON the sand,
    # flat sand in front must not cover the hull (z-order regression)
    # tank at (23,17) sits on foreground sand (see gameplay_render)
    cells = data['level0']['cells']
    pcx, pcy = (28 - 15) * STEP_X, (28 + 15) * STEP_Y
    cam_x = max(-31 * STEP_X - 60, min(31 * STEP_X + 60 - W, pcx - W // 2))
    cam_y = max(-190, min(62 * STEP_Y + 40 - H, pcy - (H - 86) // 2 - 43))
    tx, ty = (23 - 17) * STEP_X - cam_x, (23 + 17) * STEP_Y - cam_y
    game.crop((max(0, tx - 240), max(0, ty - 200),
               min(W, tx + 240), min(H, ty + 200))).save(
        os.path.join(OUT, 'tank-on-sand.png'))
    print('renders ->', OUT)


if __name__ == '__main__':
    main()
