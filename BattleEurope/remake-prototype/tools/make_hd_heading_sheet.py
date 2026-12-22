#!/usr/bin/env python3
"""Inspect the actual HD atlas poses and their render-only muzzle calibration."""
import argparse
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ASSETS = Path(__file__).resolve().parents[1]/'assets'


def js_data(file, name):
    return json.loads((ASSETS/file).read_text().split(f'window.{name} = ',1)[1].strip().rstrip(';'))


def heading_sheet(output):
    manifest = js_data('data.js','BE_DATA')['manifest']
    hd = js_data('tank-arena-hd.js','BE_HD')
    atlas = Image.open(ASSETS/hd['atlas']['file']).convert('RGBA')
    order = ((2,'NW',-1,-1),(3,'NE',1,-1),(0,'SE',1,1),(1,'SW',-1,1))
    left,width,row,header = 170,388,143,112
    sheet = Image.new('RGBA',(left+4*width,header+10*row+28),'#18201d')
    draw = ImageDraw.Draw(sheet)
    title = ImageFont.load_default(size=32)
    text = ImageFont.load_default(size=20)
    small = ImageFont.load_default(size=15)
    draw.text((25,22),'TANK ARENA HD / V7 HEADINGS',font=title,fill='#efe6ce')
    for i,(_,label,_,_) in enumerate(order):
        draw.text((left+i*width+width/2,84),label,font=text,anchor='mm',fill='#e2bd79')
    checked = 0
    for group,side in enumerate(('allies','german')):
        for tier in range(5):
            y = header+(group*5+tier)*row
            draw.text((25,y+24),side.upper(),font=text,fill='#efe6ce')
            draw.text((25,y+54),f'TIER {tier+1}',font=small,fill='#aebdb0')
            for column,(heading,_,dx,dy) in enumerate(order):
                x = left+column*width
                draw.rectangle((x,y,x+width-3,y+row-3),fill='#26312b')
                player = manifest['playerTiers'][side][tier][heading]['file']
                enemy = manifest['tanks'][f'enemy{tier}'][heading]['file']
                for center,label,key in ((x+width*.25,'PLAYER',player),
                                         (x+width*.75,'ENEMY',f'enemy/{side}/'+enemy)):
                    u,v,w,h = hd['regions'][key]
                    ox,oy,mx,my,cx,cy = hd['vehicles'][key]
                    frame = atlas.crop((u,v,u+w,v+h))
                    alpha = frame.getchannel('A')
                    assert dx*(mx-cx)>0 and dy*(my-cy)>0,key
                    assert abs((my-cy)*dx-(mx-cx)*dy*.5)<.0002,key
                    mx0,my0 = round(mx-ox),round(my-oy)
                    assert alpha.crop((mx0-2,my0-2,mx0+3,my0+3)).getextrema()[1]>=125,key
                    # Verify the sightline also crosses the painted shaft,
                    # independently of the renderer's ballistic checks.
                    hits = 0
                    for i in range(1,9):
                        t = i/10
                        xx,yy = round(mx+(cx-mx)*t-ox),round(my+(cy-my)*t-oy)
                        hits += alpha.crop((xx-1,yy-1,xx+2,yy+2)).getextrema()[1]>=125
                    assert hits>=7,(key,hits)
                    baseline = y+111
                    scale = 1.28
                    sheet.alpha_composite(frame.resize((round(w*scale),round(h*scale)),Image.Resampling.LANCZOS),
                                          (round(center+ox*scale),round(baseline+oy*scale)))
                    ax,ay = center+mx*scale,baseline+my*scale
                    draw.line((ax,ay,ax+dx*16,ay+dy*8),fill='#e3b96d',width=1)
                    draw.ellipse((ax-2,ay-2,ax+2,ay+2),fill='#e3b96d')
                    draw.text((center,y+124),label,font=small,anchor='mm',fill='#afbcad')
                    checked += 1
    sheet.convert('RGB').save(output,optimize=True)
    print(f'{checked} player/enemy heading crops checked and saved to {output}')


if __name__=='__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('output',type=Path)
    heading_sheet(parser.parse_args().output)
