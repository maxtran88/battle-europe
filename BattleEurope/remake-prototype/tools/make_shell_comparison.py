#!/usr/bin/env python3
"""Compare approved shells and rasterize actual renderer calls at spawn/mid-flight.
Cyan = calibrated barrel axis, green = expected head, red = previous head.
"""
import json
import math
import subprocess
from functools import lru_cache
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
DATA = json.loads((ROOT / 'assets/data.js').read_text().split('window.BE_DATA =', 1)[1].strip().removesuffix(';'))
PROFILES = DATA['manifest']['shells']
FONT = ImageFont.load_default(size=14)
DIRECTIONS = [(1, .5), (-1, .5), (-1, -.5), (1, -.5)]


@lru_cache(None)
def asset(name):
    return Image.open(ROOT / 'assets' / name).convert('RGBA')


def layer(sprite, draw, translate, angle, origin, centre, size):
    # Invert the exact translate/rotate/drawImage calls captured from main.js.
    c, s = math.cos(angle), math.sin(angle)
    dx = origin[0] - translate[0] - centre[0]
    dy = origin[1] - translate[1] - centre[1]
    sx, sy = sprite.width / draw['w'], sprite.height / draw['h']
    return sprite.transform(size, Image.Transform.AFFINE,
        (c*sx, s*sx, (c*dx+s*dy-draw['x'])*sx,
         -s*sy, c*sy, (-s*dx+c*dy-draw['y'])*sy), Image.Resampling.NEAREST)


@lru_cache(None)
def core(name, head):
    im = asset(name)
    lo, hi = (.75, 1) if head else (.25, .6)
    mask = Image.new('F', im.size)
    for y in range(im.height):
        for x in range(im.width):
            if lo * im.width <= x + .5 < hi * im.width:
                r, g, b, a = im.getpixel((x, y))
                mask.putpixel((x, y), a * (min(r, g, b) / 255) ** 2)
    return mask


def centroid(mask):
    x0, y0, x1, y1 = mask.getbbox()
    points = [(x+.5, y+.5, mask.getpixel((x, y))) for y in range(y0, y1) for x in range(x0, x1)]
    weight = sum(w for x, y, w in points)
    assert weight > 0
    return [sum(x*w for x, y, w in points)/weight, sum(y*w for x, y, w in points)/weight]


def measured(case, head=True):
    draw = case['draw']
    point = centroid(layer(core(draw['file'], head), draw, case['translate'], case['angle'],
                           case['origin'], (130, 110), (260, 190)))
    return [point[i] + case['origin'][i] - (130, 110)[i] for i in range(2)]


def mark(d, point, color):
    x, y = point
    d.line((x-3, y, x+3, y), fill=color)
    d.line((x, y-3, x, y+3), fill=color)


def panel(case, old):
    im = Image.new('RGBA', (260, 190), '#273323')
    d = ImageDraw.Draw(im)
    cx, cy = 130, 110
    meta = case['meta']
    tank = asset(meta['file'])
    im.alpha_composite(tank, (round(cx-tank.width/2), cy+27-tank.height))
    def local(point):
        return tuple(point[i]-case['origin'][i]+(cx, cy)[i] for i in range(2))
    muzzle = (cx+case['muzzle'][0], cy+case['muzzle'][1])
    head = local(case['expected'])
    dx, dy = case['axis']
    d.line((muzzle[0]-dx*20, muzzle[1]-dy*20, head[0]+dx*12, head[1]+dy*12), fill='#42b5b8')
    im.alpha_composite(layer(asset(case['draw']['file']), case['draw'], case['translate'],
                             case['angle'], case['origin'], (cx, cy), im.size))
    d = ImageDraw.Draw(im)
    mark(d, head, '#69ff80')
    mark(d, local(old['pixelHead']), '#ff6060')
    d.text((8, 6), f"T{case['tier']} H{case['heading']} D{case['damage']} {case['phase']}", font=FONT, fill='white')
    d.text((8, 165), f"Axis {old['pixelAxisError']:.1f} -> {case['pixelAxisError']:.2f}px", font=FONT, fill='#ffe08a')
    return im.convert('RGB')


if __name__ == '__main__':
    subprocess.run(['node', str(ROOT / 'tools/shell_alignment.js')], check=True)
    result = json.loads((ROOT.parent / 'SHELL-ALIGNMENT.json').read_text())
    before = json.loads((ROOT.parent / 'SHELL-ALIGNMENT-BEFORE.json').read_text())
    for group in (before, result):
        for case in group['cases']:
            head = measured(case)
            tail = measured(case, False)
            delta = [head[i]-case['expected'][i] for i in range(2)]
            tail_delta = [tail[i]-case['expected'][i] for i in range(2)]
            dx, dy = case['axis']
            case.update(pixelHead=head, pixelHeadError=math.hypot(*delta),
                        pixelAxisError=abs(delta[0]*dy-delta[1]*dx),
                        pixelTailAxisError=abs(tail_delta[0]*dy-tail_delta[1]*dx))
        group['maxPixelHeadError'] = max(c['pixelHeadError'] for c in group['cases'])
        group['maxPixelAxisError'] = max(c['pixelAxisError'] for c in group['cases'])
        group['maxPixelTailAxisError'] = max(c['pixelTailAxisError'] for c in group['cases'])
    assert result['maxPixelHeadError'] < .75, result['maxPixelHeadError']
    assert result['maxPixelAxisError'] < .75, result['maxPixelAxisError']
    assert result['maxPixelTailAxisError'] < .75, result['maxPixelTailAxisError']
    result['before'] = {k: v for k, v in before.items() if k != 'cases'}
    (ROOT.parent / 'SHELL-ALIGNMENT.json').write_text(json.dumps(result, indent=1)+'\n')
    for title, group in [('Before', before), ('After', result)]:
        print(f"{title}: raster head {group['maxPixelHeadError']:.3f}px, "
              f"axis {group['maxPixelAxisError']:.3f}px, tail axis {group['maxPixelTailAxisError']:.3f}px")

    # Every faction/tier/damage/direction has both frames, including moving launches.
    diagnostics = ROOT.parent / 'shell-diagnostics'
    diagnostics.mkdir(exist_ok=True)
    for side in ('allies', 'german'):
        for moving in (False, True):
            sheet = Image.new('RGB', (1040, 5750), '#182014')
            d = ImageDraw.Draw(sheet)
            d.text((10, 8), f"{side} / {'moving' if moving else 'idle'} - native scale, actual renderer draw calls", font=FONT, fill='white')
            d.text((10, 28), 'Cyan barrel axis; green expected head; red previous head. Rows: tier, damage, spawn/mid.', font=FONT, fill='white')
            for case, old in zip(result['cases'], before['cases']):
                if case['side'] != side or case['moving'] != moving:
                    continue
                row = case['tier']*6 + (1, 2, 4).index(case['damage'])*2 + (case['phase']=='mid')
                sheet.paste(panel(case, old), (case['heading']*260, 50+row*190))
            sheet.save(diagnostics / f'{side}-{"moving" if moving else "idle"}.png')

    sheet = Image.new('RGB', (2080, 2360), '#182014')
    d = ImageDraw.Draw(sheet)
    d.text((20, 15), 'Barrel alignment - actual renderer, 2x display. Columns H0/H1/H2/H3; rows D1/D2/D4, spawn then mid-flight.', font=FONT, fill='white')
    d.text((20, 40), 'Cyan barrel axis / green expected head / red previous head. Full tier/faction/moving sheets: shell-diagnostics/.', font=FONT, fill='white')
    for case, old in zip(result['cases'], before['cases']):
        if case['side'] != 'allies' or case['moving'] or case['tier'] != (0 if case['damage']==1 else 4):
            continue
        row = (1, 2, 4).index(case['damage'])*2 + (case['phase']=='mid')
        tile = panel(case, old).resize((520, 380), Image.Resampling.NEAREST)
        sheet.paste(tile, (case['heading']*520, 80+row*380))
    sheet.save(ROOT.parent / 'TANK-FIRING-COMET.png')

    im = Image.new('RGBA', (1100, 510), '#10170e')
    d = ImageDraw.Draw(im)
    d.text((28, 18), 'Approved shells - actual scale in four directions, plus 4x detail at right', font=FONT, fill='#ffe08a')
    for row, damage in enumerate((1, 2, 4)):
        p = PROFILES[str(damage)]
        y = 135 + row*130
        d.text((28, y-18), f"DAMAGE {damage} / {p['w']} x {p['h']} px", font=FONT, fill='white')
        for heading, (dx, dy) in enumerate(DIRECTIONS):
            draw = dict(x=-p['headX'], y=-p['headY'], w=p['w'], h=p['h'])
            im.alpha_composite(layer(asset(p['file']), draw, (300+heading*130, y),
                                     math.atan2(dy, dx)-p['axisAngle'], (0, 0), (0, 0), im.size))
        zoom = asset(p['file']).resize((p['w']*4, p['h']*4), Image.Resampling.NEAREST)
        im.alpha_composite(zoom, (850, y-zoom.height//2))
    im.convert('RGB').save(ROOT.parent / 'SHELL-TYPE-COMPARISON.png')
