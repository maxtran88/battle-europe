"""Fit approved Neon material colors to the original barrier pixels and anchors."""
import argparse
import io
import json
from pathlib import Path

from PIL import Image, ImageColor

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'assets'
MATERIALS = ROOT / 'tools' / 'neon-wall-materials'
ATLAS = ASSETS / 'neon' / 'wall-atlas.png'
JS = ROOT / 'js' / 'neon.js'
COLUMNS, CELL_W, CELL_H = 12, 108, 99

# The set includes inherited damage frames as well as tiles present at map start.
GROUPS = {
    'gatz-gate': (
        296, 308,
    ),
    'gatz-sandbags': (
        314, 315, 316, 317, 318, 391,
    ),
    'gatz-barbed-wire': (
        362, 363, 364, 396, 397, 398, 432, 433, 521, 522, 523,
    ),
    'fence-modern': (
        365, 366, 368, 400, 401, 402, 403, 404, 405, 525, 526, 527, 528, 529, 530,
    ),
    'muse-tile-s475': (
        473, 474, 475, 476, 477, 478,
    ),
    'gatz-wall-post': (
        355, 356, 357, 358, 359, 360, 389, 390, 514, 515, 516, 517, 519, 606, 607, 608, 609, 610,
    ),
    'brick-modern': (
        371, 372, 373, 374, 375, 376, 377, 378, 379, 380, 381, 382, 408, 409, 412, 413, 414,
        415, 416, 417, 442, 443, 444, 445, 446, 447, 448, 449, 450, 451, 452, 480, 481, 482,
        487, 488, 489, 490, 531, 532, 533, 534, 535, 536, 537, 538, 539, 540, 541, 542, 551,
        552, 553, 554, 555, 556, 557, 558, 559, 560,
    ),
    'gatz-damaged-wall': (
        616, 617, 618, 619, 620, 621, 622, 623, 624, 625, 634, 637, 638, 639, 640, 641, 649,
        650, 651, 652, 653, 654, 655, 656, 657, 665, 666, 670, 671, 672, 673, 686, 687, 688,
        689, 690, 691, 692, 693, 694, 695, 704, 705, 706, 707, 708, 709, 710, 711,
    ),
    'wall_alloy_damage2': (
        626, 627, 628, 629, 630, 631, 659, 674, 675, 677, 679, 696, 697, 712, 713, 715, 717,
        764, 765, 766, 767, 768, 769, 777, 782, 783, 785, 787, 794, 795, 800, 801, 803, 805,
    ),
    'gatz-wall': (
        263, 264, 265, 266, 267, 268, 278, 279, 280, 281, 282, 283, 287, 288, 289, 290, 291,
        292, 293, 294, 295, 302, 306, 307, 309, 310, 311, 383, 384, 385, 386, 387, 388, 454,
        491, 492, 494, 496, 543, 544, 561, 562, 564, 566,
    ),
}

# Reference colors for selecting real pixels from the supplied crops.
# These distinguish dark faces, lit faces and trim when mapping Classic luminance.
TARGETS = {
    'gatz-gate': ('#0a182a', '#235176', '#29b2df', '#a8f1ff'),
    'gatz-sandbags': ('#180e2a', '#41315c', '#954baf', '#ec8bda'),
    'gatz-barbed-wire': ('#220d33', '#663275', '#cf63ca', '#ffb2ee'),
    'fence-modern': ('#160f29', '#463553', '#d130a4', '#ff9ee1'),
    'muse-tile-s475': ('#220d32', '#58234f', '#e43aab', '#ff90cc'),
    'gatz-wall-post': (
        355, 356, 357, 358, 359, 360, 389, 390, 514, 515, 516, 517, 519, 606, 607, 608, 609, 610,
    ),
    'gatz-wall-post': ('#131326', '#353755', '#62658f', '#a4b8df'),
    'brick-modern': ('#1b1226', '#44314d', '#893d75', '#ee67d0'),
    'gatz-damaged-wall': ('#181329', '#523556', '#945293', '#e979bd'),
    'wall_alloy_damage2': ('#111627', '#2e3d64', '#476b96', '#a0cdeb'),
    'gatz-wall': ('#100c29', '#293252', '#39779e', '#a1d9f8'),
}
GROUNDS = {
    0: ('#271e31', '#795053'),
    43: ('#323450', '#c4c3df'),
    48: ('#212b34', '#667059'),
    82: ('#30203d', '#90626d'),
    118: ('#201b2e', '#5c5268'),
    131: ('#18172a', '#4a455d'),
}


def data():
    line = (ASSETS / 'data.js').read_text().splitlines()[1]
    return json.loads(line.removeprefix('window.BE_DATA = ').removesuffix(';'))


def sprite(file):
    return Image.open(ASSETS / file).convert('RGBA')


def crop_colors(file, refs):
    crop = Image.open(MATERIALS / (file + '.png')).convert('RGBA')
    opaque = {p[:3] for p in crop.get_flattened_data() if p[3] == 255}
    return tuple(min(opaque, key=lambda p: (sum((a - b) ** 2 for a, b in zip(p, target)), p))
                 for target in map(ImageColor.getrgb, refs))


def lighten(colors, level):
    pos = min(1, max(0, level)) * (len(colors) - 1)
    lo = min(int(pos), len(colors) - 2)
    return tuple(round(a + (b - a) * (pos - lo)) for a, b in zip(colors[lo], colors[lo + 1]))


def in_diamond(x, y, bottom):
    return abs(x + .5 - 54) + 2 * abs(y + .5 - (bottom - 27)) <= 56


def snow_mask(original, bottom, templates):
    # Snow and the barrier can share gray palette entries. Require the original
    # snow texture to agree locally as well as matching the pixel's color.
    im = original.resize((36, original.height // 3), Image.Resampling.NEAREST)
    native = im.get_flattened_data()
    start = bottom // 3 - 19
    def matches(template):
        return {(x, y) for y in range(max(start, 0), im.height) for x in range(36)
                if 0 <= y - start < 19 and native[y * 36 + x][3]
                and native[y * 36 + x] == template[(y - start) * 36 + x]}
    candidates = [matches(t) for t in templates]
    best = max(candidates, key=lambda m: (sum(x < 3 or x >= 33 or y >= bottom // 3 - 2
                                           for x, y in m), len(m)))
    return {(x,y) for x,y in best if sum((x+dx,y+dy) in best
            for dx,dy in ((-1,0),(1,0),(0,-1),(0,1))) >= 2}


def fit(original, bottom, colors, grounds, ground, snow, bright_trim):
    pixels = original.get_flattened_data()
    edge = [rgb[:3] for i, rgb in enumerate(pixels) if rgb[3]
            and (i % 108 < 9 or i % 108 >= 99 or i // 108 >= bottom - 5)
            and in_diamond(i % 108, i // 108, bottom)]
    family = max(grounds, key=lambda k: (sum(p in grounds[k] for p in edge), ground in grounds[k]))
    base = tuple(map(ImageColor.getrgb, GROUNDS[family]))
    mask = snow_mask(original, bottom, snow) if family == 43 else None
    def substrate(x, y, rgb):
        if mask is not None:
            return (x // 3, y // 3) in mask
        return rgb in grounds[family] and in_diamond(x, y, bottom)

    top = {}
    if bright_trim:
        for i, p in enumerate(pixels):
            y, x = divmod(i, 108)
            if p[3] and not in_diamond(x, y, bottom):
                top.setdefault(x, y)

    def shade(i, pixel):
        r, g, b, alpha = pixel
        if not alpha:
            return 0, 0, 0, 0
        luma = (3 * r + 6 * g + b) / 10
        y, x = divmod(i, 108)
        if substrate(x, y, (r, g, b)):
            return (*lighten(base, luma / 220), alpha)
        amount = (luma - 8) / 205
        if x in top and y < top[x] + 3:
            amount = .72 + .3 * amount
        color = lighten(colors, amount)
        return (*color, alpha)
    painted = original.copy()
    painted.putdata([shade(i, p) for i, p in enumerate(pixels)])
    assert painted.getchannel('A').tobytes() == original.getchannel('A').tobytes()
    return painted


def build():
    slots = {t['sprite']: t for level in data()['levels'] for t in level['tiles'].values()}
    palette = {material: crop_colors(material, refs) for material, refs in TARGETS.items()}
    materials = {i: material for material, ids in GROUPS.items() for i in ids}
    assert len(materials) == sum(map(len, GROUPS.values()))
    grounds = {i: {p[:3] for p in sprite(slots[i]['file']).get_flattened_data() if p[3]} for i in GROUNDS}
    snow = [sprite(slots[i]['file']).resize((36,19), Image.Resampling.NEAREST).get_flattened_data()
            for i in (*range(33,36), *range(37,46))]
    ids = sorted(materials)
    atlas = Image.new('RGBA', (COLUMNS * CELL_W, ((len(ids) + COLUMNS - 1) // COLUMNS) * CELL_H))
    for index, pid in enumerate(ids):
        slot = slots[pid]
        original = sprite(slot['file'])
        assert original.size == (CELL_W, slot['h'] * 3) and original.height <= CELL_H
        material = materials[pid]
        painted = fit(original, slot['anchor'] * 3, palette[material], grounds,
                      ImageColor.getrgb(slot['ground']), snow, material in ('gatz-wall', 'brick-modern'))
        row, col = divmod(index, COLUMNS)
        atlas.paste(painted, (col * CELL_W, row * CELL_H))
    out = io.BytesIO()
    atlas.save(out, format='PNG', optimize=True)
    js = JS.read_text()
    left = js.index('  // BEGIN NEON WALL ATLAS')
    right = js.index('  // END NEON WALL ATLAS')
    rows = ['    ' + ', '.join(map(str, ids[i:i + 16])) + ',' for i in range(0, len(ids), 16)]
    block = ['  // BEGIN NEON WALL ATLAS — generated by tools/make_neon_barriers.py',
             '  [', *rows, '  ].forEach((id, index) => {',
             '    const { w, h, anchor } = terrainSlots.get(id);',
             "    sprites[id] = { file: 'neon/wall-atlas.png', w, h, anchor,",
             f'      source: [(index % {COLUMNS}) * {CELL_W}, Math.floor(index / {COLUMNS}) * {CELL_H}, w * 3, h * 3] }};',
             '  });', '']
    return out.getvalue(), js[:left] + '\n'.join(block) + js[right:]


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    png, source = build()
    if args.check:
        assert ATLAS.read_bytes() == png and JS.read_text() == source, 'Neon wall atlas has drifted'
        print(f'{sum(map(len, GROUPS.values()))} Neon barrier masks, canvases and atlas crop rectangles verified')
    else:
        ATLAS.write_bytes(png)
        JS.write_text(source)
