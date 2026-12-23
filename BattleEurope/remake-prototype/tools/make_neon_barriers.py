"""Fit Gatz barrier textures to the original barrier silhouettes and anchors."""
import argparse
from collections import Counter
import io
import json
from pathlib import Path
from statistics import median

from PIL import Image, ImageColor, ImageOps

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'assets'
MATERIALS = ROOT / 'tools' / 'neon-wall-materials'
ATLAS = ASSETS / 'neon' / 'wall-atlas.png'
JS = ROOT / 'js' / 'neon.js'
COLUMNS, CELL_W, CELL_H = 12, 108, 99

# The set includes inherited damage frames as well as tiles present at map start.
GROUPS = {
    'gate': (
        296, 308,
    ),
    'sandbags': (
        314, 315, 316, 317, 318, 391,
    ),
    'wire': (
        362, 363, 364, 396, 397, 398, 432, 433, 521, 522, 523,
    ),
    'fence': (
        365, 366, 368, 400, 401, 402, 403, 404, 405, 525, 526, 527, 528, 529, 530,
    ),
    'crimson-fence': (
        473, 474, 475, 476, 477, 478,
    ),
    'stockade': (
        355, 356, 357, 358, 359, 360, 389, 390, 514, 515, 516, 517, 519, 606, 607, 608, 609, 610,
    ),
    'masonry': (
        371, 372, 373, 374, 375, 376, 377, 378, 379, 380, 381, 382, 408, 409, 412, 413, 414,
        415, 416, 417, 442, 443, 444, 445, 446, 447, 448, 449, 450, 451, 452, 480, 481, 482,
        487, 488, 489, 490, 531, 532, 533, 534, 535, 536, 537, 538, 539, 540, 541, 542, 551,
        552, 553, 554, 555, 556, 557, 558, 559, 560,
    ),
    'damaged-masonry': (
        616, 617, 618, 619, 620, 621, 622, 623, 624, 625, 634, 637, 638, 639, 640, 641, 649,
        650, 651, 652, 653, 654, 655, 656, 657, 665, 666, 670, 671, 672, 673, 686, 687, 688,
        689, 690, 691, 692, 693, 694, 695, 704, 705, 706, 707, 708, 709, 710, 711,
    ),
    'damaged-steel': (
        626, 627, 628, 629, 630, 631, 659, 674, 675, 677, 679, 696, 697, 712, 713, 715, 717,
        764, 765, 766, 767, 768, 769, 777, 782, 783, 785, 787, 794, 795, 800, 801, 803, 805,
    ),
    'steel': (
        263, 264, 265, 266, 267, 268, 278, 279, 280, 281, 282, 283, 287, 288, 289, 290, 291,
        292, 293, 294, 295, 302, 306, 307, 309, 310, 311, 383, 384, 385, 386, 387, 388, 454,
        491, 492, 494, 496, 543, 544, 561, 562, 564, 566,
    ),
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


# The paired sandbag crops both rise to the right. Both wire crops fall.
# The rear corner has the front cell's baked perspective, so the target
# column heights turn its two arms around the original rear junction.
CELLS = (
    ('wall-swne', False), ('wall-nwse', False), ('front', False), ('rear', False),
    ('damage-swne', False), ('damage-nwse', False), ('gate', False), ('post', False),
    ('sandbag-swne', False), ('sandbag-nwse', True), ('wire-swne', True), ('wire-tall-swne', True),
)


def keyed_cell(sheet, index, flip):
    col, row = index % 4, index // 4
    w, h = sheet.width // 4, sheet.height // 3
    cell = sheet.crop((col * w, row * h, (col + 1) * w, (row + 1) * h))
    cell.putalpha(Image.frombytes('L', cell.size, bytes(
        0 if r - g > 125 and b - g > 100 and r > 185 and b > 145 else 255
        for r, g, b in cell.get_flattened_data())))
    box = cell.getbbox()
    assert box and box[2] - box[0] > 120 and box[3] - box[1] > 150, index
    cell = cell.crop(box)
    return ImageOps.mirror(cell) if flip else cell


def flatten_columns(cell, straight):
    # Unskew the painted art so each source column can follow the rise and
    # height of its destination. Pick the closest painted pixel in keyed holes.
    pix = cell.load()
    columns = [[y for y in range(cell.height) if pix[x, y][3]] for x in range(cell.width)]
    spans = [x for x, ys in enumerate(columns) if len(ys) >= 7]
    low, high = spans[0], spans[-1]
    if straight:
        span = high - low
        middle = [x for x in spans if low + .12 * span <= x <= high - .12 * span]
        left, right = middle[:len(middle)//4], middle[-len(middle)//4:]
        slope = (median(columns[x][0] for x in right) - median(columns[x][0] for x in left)) / (
            median(right) - median(left))
        crest = median(columns[x][0] - slope*x for x in middle)
        foot = median(columns[x][-1] - slope*x for x in middle)
    texture = Image.new('RGB', (high - low + 1, 96))
    output = texture.load()
    for dx, sx in enumerate(range(low, high + 1)):
        if len(columns[sx]) < 7:
            sx = min(spans, key=lambda x: abs(x - sx))
        ys = columns[sx]
        # Ignore stray spark pixels when measuring the face, but keep any
        # spark or hole edge that lands inside the transported strip.
        inset = len(ys) // 30
        top, bottom = ((crest + slope*sx, foot + slope*sx) if straight
                       else (ys[inset], ys[-1 - inset]))
        occupied = set(ys)
        for y in range(texture.height):
            sy = round(top + (bottom - top) * y / (texture.height - 1))
            if sy not in occupied:
                sy = min(ys, key=lambda row: abs(row - sy))
            output[dx, y] = pix[sx, sy][:3]
    return texture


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


def ground_mask(pixels, original, bottom, grounds, ground, snow):
    edge = [rgb[:3] for i, rgb in enumerate(pixels) if rgb[3]
            and (i % CELL_W < 9 or i % CELL_W >= 99 or i // CELL_W >= bottom - 5)
            and in_diamond(i % CELL_W, i // CELL_W, bottom)]
    family = max(grounds, key=lambda k: (sum(p in grounds[k] for p in edge), ground in grounds[k]))
    snow_pixels = snow_mask(original, bottom, snow) if family == 43 else None
    mask = set()
    for i, pixel in enumerate(pixels):
        y, x = divmod(i, CELL_W)
        substrate = ((x // 3, y // 3) in snow_pixels if snow_pixels is not None
                     else pixel[:3] in grounds[family] and in_diamond(x, y, bottom))
        if pixel[3] and substrate:
            mask.add(i)
    return mask, tuple(map(ImageColor.getrgb, GROUNDS[family]))


FENCE_NWSE = {365,400,473,526}
FENCE_SWNE = {366,401,474,527}
FRONT = {265,280,292,310,380,385,402,415,450,475,488,528,540,558}
REAR = {404,417,477,490,530}
END_POST = {266,267,268,281,282,283,287,288,289,293,294,295,306,307,311,
            379,381,382,386,387,388,449,451,452,496,539,541,542,557,559,
            560,564,566}


def texture_for(pid, material, section):
    # The original rails turn at different points for the two offset forms.
    # Put the source post over that same point when fitting the two columns.
    offset_left = {368,403,416,476,489,529}
    offset_right = {405,414,478,487,494,525}
    if pid in offset_left:
        return 'front', 1 / 3
    if pid in offset_right:
        return 'front', 2 / 3
    if pid in FRONT:
        return 'front', .5
    if pid in REAR:
        return 'rear', .5
    if pid in FENCE_SWNE:
        return 'wall-swne', None
    if pid in FENCE_NWSE:
        return 'wall-nwse', None
    if pid in END_POST:
        return 'post', None
    start, middle, end = (median(crest for _, crest in part) for part in (
        section[:max(1,len(section)//3)], section[len(section)//3:max(len(section)//3+1,len(section)*2//3)],
        section[max(0,len(section)*2//3):]))
    delta = end - start
    axis = 'nwse' if delta > 0 else 'swne'
    if material == 'gate':
        return 'gate', None
    if material == 'wire':
        return ('wire-tall-swne' if pid in {364,398,433,523} else 'wire-swne'), None
    if material == 'sandbags':
        return ('sandbag-nwse' if pid in {315,317,391} else 'sandbag-swne'), None
    if material == 'stockade':
        if pid in {357,358,359,360,516,517,519,608,609}:
            return 'sandbag-' + axis, None
        return 'post', None
    if material in ('damaged-masonry', 'damaged-steel'):
        return 'damage-' + axis, None

    if middle > max(start, end) + 3:
        return 'front', .5
    if middle < min(start, end) - 3:
        return 'rear', .5
    if abs(delta) < 4 and section[-1][0] - section[0][0] < 67:
        return 'post', None
    return 'wall-' + axis, None


def fit(pid, material, original, bottom, textures, grounds, ground, snow):
    pixels = original.get_flattened_data()
    base_mask, ground_colors = ground_mask(pixels, original, bottom, grounds, ground, snow)
    columns = [[] for _ in range(CELL_W)]
    for i, p in enumerate(pixels):
        if p[3] and i not in base_mask:
            y, x = divmod(i, CELL_W)
            columns[x].append(y)
    populated = [(x, ys[0]) for x, ys in enumerate(columns) if ys]
    assert populated, pid
    # The geometry above the ground diamond identifies the diagonal even
    # when the flat terrain has a palette entry in common with the face.
    profile = [(x,y) for x,y in populated if not in_diamond(x,y,bottom)]
    name, pivot = texture_for(pid, material, profile if len(profile) >= 15 else populated)
    texture = textures[name]
    texels = texture.load()
    left, right = populated[0][0], populated[-1][0]
    assert right > left, pid
    straight = name.startswith('wall-')
    if straight:
        # One continuous isometric plane per straight. Fitting the face to
        # individual stepped cap pixels bends the light strips at every join.
        slope = .5 if name == 'wall-nwse' else -.5
        face = [(x, crest) for x, crest in (profile or populated) if left + 9 <= x <= right - 9]
        if not face:
            face = profile or populated
        crest = median(y - slope*x for x, y in face)
        foot = median(columns[x][-1] - slope*x for x, _ in face)
    output = []
    used = set()
    for i, (r, g, b, alpha) in enumerate(pixels):
        if not alpha:
            output.append((0,0,0,0))
        elif i in base_mask:
            output.append((*lighten(ground_colors, (3*r + 6*g + b) / 2200), alpha))
        else:
            y, x = divmod(i, CELL_W)
            top = columns[x][0]
            u = (x - left) / (right - left)
            if pivot is not None:
                u = .5 * u / pivot if u <= pivot else .5 + .5 * (u - pivot) / (1 - pivot)
            if straight:
                u = .10 + u * .80
                v = (y - (crest + slope*x)) / max(1, foot - crest)
            else:
                v = (y - top) / max(1, columns[x][-1] - top)
            v = min(1, max(0, v))
            painted = texels[round(u * (texture.width - 1)), round(v * (texture.height - 1))]
            used.add(painted)
            output.append((*painted, alpha))
    assert len(used) >= 16, (pid, name, len(used))
    painted = original.copy()
    painted.putdata(output)
    assert painted.getchannel('A').tobytes() == original.getchannel('A').tobytes(), pid
    return painted, name


def build():
    slots = {t['sprite']: t for level in data()['levels'] for t in level['tiles'].values()}
    sheet = Image.open(MATERIALS / 'neon-walls-redrawn.webp').convert('RGB')
    textures = {name: flatten_columns(keyed_cell(sheet, i, flip), name.startswith('wall-'))
                for i, (name, flip) in enumerate(CELLS)}
    materials = {i: material for material, ids in GROUPS.items() for i in ids}
    assert len(materials) == sum(map(len, GROUPS.values()))
    grounds = {i: {p[:3] for p in sprite(slots[i]['file']).get_flattened_data() if p[3]} for i in GROUNDS}
    snow = [sprite(slots[i]['file']).resize((36,19), Image.Resampling.NEAREST).get_flattened_data()
            for i in (*range(33,36), *range(37,46))]
    ids = sorted(materials)
    atlas = Image.new('RGBA', (COLUMNS * CELL_W, ((len(ids) + COLUMNS - 1) // COLUMNS) * CELL_H))
    usage = Counter()
    for index, pid in enumerate(ids):
        slot = slots[pid]
        original = sprite(slot['file'])
        assert original.size == (CELL_W, slot['h'] * 3) and original.height <= CELL_H
        painted, name = fit(pid, materials[pid], original, slot['anchor'] * 3, textures, grounds,
                            ImageColor.getrgb(slot['ground']), snow)
        usage[name] += 1
        row, col = divmod(index, COLUMNS)
        atlas.paste(painted, (col * CELL_W, row * CELL_H))
    assert set(usage) == set(textures), usage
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
    return out.getvalue(), js[:left] + '\n'.join(block) + js[right:], usage


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    png, source, usage = build()
    if args.check:
        assert ATLAS.read_bytes() == png and JS.read_text() == source, 'Neon wall atlas has drifted'
        print(f'{sum(usage.values())} barrier crops verified across all {len(usage)} source cells')
        print(', '.join(f'{name} {usage[name]}' for name, _ in CELLS))
    else:
        ATLAS.write_bytes(png)
        JS.write_text(source)
