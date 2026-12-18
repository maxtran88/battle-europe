#!/usr/bin/env python3
"""Refresh the 40 player tier/heading images from the supplied original PAT.

Reads reverse-engineering/extracted; preserves every map/item/enemy field in
assets/data.js. Uses the existing non-tile overlay placement rule from
extract_assets.py, without that older pipeline's external icv/pat imports.
"""
import json
import struct
from pathlib import Path
from PIL import Image

SOURCE = Path(__file__).resolve().parents[3] / 'reverse-engineering' / 'extracted'
ASSETS = Path(__file__).resolve().parents[1] / 'assets'


# Barrel-tip centres measured on the native PAT pixels, before the 3x bake.
# Rows are tiers 0..4; columns are Down/Left/Up/Right sprite headings.
MUZZLES = {
    'allies': [
        [(22.5, 8), (4.5, 8), (5.5, 1.5), (20.5, 1.5)],
        [(24, 9.5), (4, 9.5), (6.5, 2.5), (21.5, 2.5)],
        [(33, 11.5), (1, 11.5), (5.5, 1.5), (28.5, 1.5)],
        [(29.5, 12), (4.5, 12), (5.5, .5), (28.5, .5)],
        [(34, 13), (1, 13), (5.5, 1.5), (33, 3.5)],
    ],
    'german': [
        [(23.5, 8.5), (2.5, 8.5), (6.5, .5), (22.5, 1.5)],
        [(25.5, 9.5), (2.5, 9.5), (6.5, .5), (23.5, 1.5)],
        [(31, 12), (1, 12), (1, 1.5), (29.5, 1.5)],
        [(31, 18), (1, 20), (1, 1.5), (29.5, 1.5)],
        [(32, 19), (1, 21), (1, 1.5), (31.5, 1.5)],
    ],
}


def decode(record, palette):
    pos = 0
    while record[pos] == 0:
        pos += 1
    end = pos + struct.unpack_from('<H', record, pos + 1)[0] + record[pos + 3]
    spans = []
    while pos + 4 <= end:
        spans.append((record[pos], record[pos + 3]))
        pos += 4
        while pos < end and record[pos] == 0:
            pos += 1
    assert spans and end <= len(record)
    top = min(c for a, c in spans)
    bottom = max(a for a, c in spans)
    xs, x = [], 0
    for a, c in spans:
        xs.append(x)
        if a > bottom - 14:
            x += 1
    im = Image.new('RGBA', (max(xs) + 1, bottom - top))
    pixel = end
    for (a, c), x in zip(spans, xs):
        assert a >= c
        for y in range(c - top, a - top):
            assert pixel < len(record)
            index = record[pixel]
            pixel += 1
            if index:
                im.putpixel((x, y), palette[index] + (255,))
    return im


def main():
    raw = (SOURCE / 'TANK.PAT').read_bytes()
    count = struct.unpack_from('<H', raw)[0]
    assert count == 360
    offsets = struct.unpack_from('<361I', raw, 2)
    assert offsets[-1] == len(raw) and all(a <= b for a, b in zip(offsets, offsets[1:]))
    pal = (SOURCE / 'TANK.PAL').read_bytes()
    assert len(pal) == 768
    palette = [tuple(min(255, pal[3*i+k]*4) for k in range(3)) for i in range(256)]
    data_file = ASSETS / 'data.js'
    text = data_file.read_text()
    data = json.loads(text.split('window.BE_DATA =', 1)[1].strip().removesuffix(';'))
    tiers = {}
    for faction, bank, legacy in [('allies', 0, 'playerAllies'), ('german', 6, 'playerGerman')]:
        tiers[faction] = []
        for tier in range(5):
            headings = []
            for heading in range(4):
                index = 72 + 24 * (bank + tier) + 2 * heading
                im = decode(raw[offsets[index]:offsets[index+1]], palette)
                name = f'tank-{legacy}-{heading}.png' if tier == 0 else f'tank-{legacy}-tier{tier}-{heading}.png'
                im.resize((im.width*3, im.height*3), Image.Resampling.NEAREST).save(ASSETS / name)
                headings.append({'file': name, 'w': im.width, 'h': im.height, 'patRecord': index,
                                 'muzzle': MUZZLES[faction][tier][heading]})
            tiers[faction].append(headings)
        data['manifest']['tanks'][legacy] = tiers[faction][0]
    data['manifest']['playerTiers'] = tiers
    # Enemy groups reuse these exact PAT pixels; PNG compression can differ.
    muzzles = {(im.size, im.tobytes()): meta['muzzle']
               for faction_tiers in tiers.values() for tier in faction_tiers for meta in tier
               for im in [Image.open(ASSETS / meta['file']).convert('RGBA')]}
    for group in data['manifest']['tanks'].values():
        for meta in group:
            im = Image.open(ASSETS / meta['file']).convert('RGBA')
            if (im.size, im.tobytes()) in muzzles:
                meta['muzzle'] = muzzles[im.size, im.tobytes()]
    data_file.write_text('// Generated assets; player tiers refreshed by tools/extract_tank_tiers.py.\nwindow.BE_DATA = ' +
                         json.dumps(data, separators=(',', ':')) + ';\n')
    print('Extracted 2 factions × 5 tiers × 4 headings; map/item/enemy data preserved')


if __name__ == '__main__':
    main()
