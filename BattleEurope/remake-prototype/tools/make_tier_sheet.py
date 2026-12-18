#!/usr/bin/env python3
"""Render stationary original PAT player tiers; no game/source mutations."""
import json
import struct
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from extract_tank_tiers import SOURCE, ASSETS, decode


def font(size):
    for name in ['/System/Library/Fonts/Supplemental/Arial.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf']:
        if Path(name).exists():
            return ImageFont.truetype(name, size)
    return ImageFont.load_default()


def main():
    raw = (SOURCE / 'TANK.PAT').read_bytes()
    offsets = struct.unpack_from('<361I', raw, 2)
    pal = (SOURCE / 'TANK.PAL').read_bytes()
    palette = [tuple(min(255, pal[3*i+k]*4) for k in range(3)) for i in range(256)]
    data = json.loads((ASSETS / 'data.js').read_text().split('window.BE_DATA =', 1)[1].strip().removesuffix(';'))
    sheet = Image.new('RGB', (1500, 1630), '#11180d')
    draw = ImageDraw.Draw(sheet)
    draw.text((30, 20), 'Battle Europe — original player upgrade tiers', font=font(34), fill='#ffe08a')
    draw.text((30, 68), 'PAT record: 72 + 24 × ((faction ? 6 : 0) + upgrade) + rotation; rotations 0/2/4/6', font=font(18), fill='white')
    draw.text((30, 96), 'Original stationary art, nearest-neighbor ×3. Evidence and limits: UPGRADE-EVIDENCE.md', font=font(18), fill='#a6bc9a')
    for faction_index, side in enumerate(['allies', 'german']):
        for tier, headings in enumerate(data['manifest']['playerTiers'][side]):
            y = 135 + (faction_index*5+tier)*140
            draw.rectangle((20, y, 1480, y+132), fill='#263020' if tier % 2 == 0 else '#20291a')
            draw.text((35, y+12), f'{side.upper()}  tier {tier}', font=font(24), fill='#ffe08a')
            draw.text((35, y+48), f'Group {faction_index*6+tier}; base PAT record {headings[0]["patRecord"]}', font=font(18), fill='white')
            draw.text((350, y+12), f'HP {[1,1,2,2,3][tier]} | shot damage {2 if tier == 4 else 1}', font=font(18), fill='white')
            for h, meta in enumerate(headings):
                index = meta['patRecord']
                im = decode(raw[offsets[index]:offsets[index+1]], palette)
                im = im.resize((im.width*3, im.height*3), Image.Resampling.NEAREST)
                x = 700+h*190
                sheet.paste(im, (x+(112-im.width)//2, y+8), im)
                draw.text((x, y+108), ['Down / SE', 'Left / SW', 'Up / NW', 'Right / NE'][h], font=font(18), fill='#d7e1cf')
    draw.text((30, 1550), 'Tier increase restores full HP. Already at tier 4: pickup bonus only, no healing.', font=font(18), fill='#ffe08a')
    draw.text((30, 1584), 'Previous remake used fixed tier-1 artwork. POW gives 4-damage new shots at every tier.', font=font(18), fill='white')
    output = ASSETS.parents[1] / 'TANK-UPGRADE-TIERS.png'
    sheet.save(output)
    print(f'{output}: {output.stat().st_size} bytes')


if __name__ == '__main__':
    main()
