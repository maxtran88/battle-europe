#!/usr/bin/env python3
"""Crop the approved Muse sheets and pack the existing Tank Arena HD atlas."""
import json
import math
from functools import lru_cache
from pathlib import Path

from PIL import Image, ImageChops, ImageEnhance, ImageFilter, ImageOps
from hd_fence_tiles import FENCES, fence_art, fence_key, textures as fence_textures
from hd_wall_tiles import (CORNERS, X, Y, DIRECTIONS as WALL_DIRECTIONS, HEIGHT,
    HALF_WIDTH, barrier_art, quad_crop, sandbag_art, textures as wall_textures, wall_art)

ASSETS = Path(__file__).resolve().parents[1] / 'assets'
ROOT = ASSETS.parents[2]
DATA = json.loads((ASSETS / 'data.js').read_text().split('window.BE_DATA = ', 1)[1].strip().rstrip(';'))
LANCZOS = Image.Resampling.LANCZOS
BICUBIC = Image.Resampling.BICUBIC

# Crop coordinates use the review thumbnails' widths. The WebPs stay unmodified.
SHEETS = {'TERRAIN':('SPRITE-TERRAIN-HD-V2.webp',950),
          'ENEMIES-REWARDS':('SPRITE-ENEMIES-REWARDS-HD-V2.webp',950),
          'PALMS':('SPRITE-PALMS-HD-V3.webp',1100), 'FENCES':('SPRITE-FENCES-HD-V4.webp',1100),
          'PALMS-UPRIGHT':('SPRITE-PALMS-UPRIGHT-HD-V4.webp',1100),
          'TANKS-ALLIES':('SPRITE-TANKS-ALLIES-BE-HD-V7.webp',950),
          'TANKS-GERMAN':('SPRITE-TANKS-GERMAN-BE-HD-V7.webp',1100),
          'WALLS-THIN':('SPRITE-WALLS-THIN-HD-V6.webp',950),
          'SANDBAG-TOWER':('SPRITE-SANDBAG-TOWER-HD-V6.webp',950),
          'SNOW':('SPRITE-SNOW-HD.webp',1600),
          'PROPS-WALLS':('TankArenaHD-PROPS-WALLS.webp',1600),
          'PROPS-BUILDINGS':('TankArenaHD-PROPS-BUILDINGS.webp',1600),
          'PROPS-INDUSTRIAL':('TankArenaHD-PROPS-INDUSTRIAL.webp',1408),
          'PROPS-NATURE':('TankArenaHD-PROPS-NATURE.webp',1792),
          'HQ-EAGLE':('TankArenaHD-HQ-EAGLE.webp',1840)}
PALMS = ((48,3,306,408),(412,3,681,408),(790,3,1047,408),(48,418,306,824))
TREES = {'pine':(720,447,890,815),'pine2':(888,479,1096,815),
         'tree':(201,495,464,815),'tree2':(451,488,736,815)}
# Only use rows whose tracks and cannon share the same heading. The supplied
# NW row crosses the hull axis. German SE repeats SW or crosses the hull.
# Recover those directions by reflecting the entire matching NE or SW pose.
TANK_POSES = {
    'ALLIES': {
        'NE': ((266,452), ((4,193),(193,373),(373,560),(555,744),(739,945)),
               ((189,284),(368,282),(555,279),(741,278),(929,278)),
               ((124,333),(303,332),(488,328),(676,327),(857,329))),
        'SW': ((720,903), ((3,197),(186,380),(366,562),(548,744),(731,945)),
               ((9,880),(189,881),(370,881),(550,880),(734,882)),
               ((81,824),(262,822),(447,823),(631,823),(815,827))),
    },
    'GERMAN': {
        'NE': ((205,414), ((5,140),(148,336),(342,550),(554,787),(806,1091)),
               ((118,275),(328,248),(544,241),(779,236),(1072,218)),
               ((92,293),(265,284),(472,282),(699,282),(978,268))),
        'SW': ((620,815), ((6,137),(135,331),(321,548),(530,791),(779,1096)),
               ((47,728),(139,758),(329,764),(541,771),(790,778)),
               ((72,709),(208,715),(403,719),(627,720),(907,713))),
    },
}
HEADING_NAMES = ('SE','SW','NW','NE')
REFLECTED_FROM = {'NW':'NE','SE':'SW'}
BOMBER = (446,95,625,287)
REWARDS = {
    'blast0':(14,337,120,498), 'blast1':(116,318,246,498),
    'blast2':(239,306,388,509), 'blast3':(382,342,513,500),
    'dust':(585,391,676,493),
    '1up':(16,564,202,726), 'bomb':(228,546,369,725),
    'fire':(388,553,571,722), 'time':(589,569,738,722),
    'pow':(782,551,913,728), 'shield':(43,751,173,914),
    'shield2':(217,744,364,921), 'speed':(390,765,555,909),
    'score5':(585,749,740,905), 'upgrade':(759,752,917,914),
}
TERRAIN = {
    'house':(29,408,182,564), 'houseTall':(200,379,367,565),
    'shed':(375,389,571,560), 'ruin':(567,389,753,561), 'rubble':(748,396,936,561),
    'cactus':(629,623,688,705), 'fence':(763,593,914,721),
    'post':(889,597,913,650), 'bunker':(352,738,601,943),
}
# Insets of the upper faces, clockwise from the top, omit the black matte.
SURFACES = {
    'grass':((129,42),(235,105),(129,168),(22,105)),
    'sand':((359,42),(465,105),(359,168),(253,105)),
    'road':((590,42),(696,105),(590,168),(484,105)),
    'water':((821,42),(928,105),(821,168),(715,105)),
}
HEADINGS = ((1,1),(-1,1),(-1,-1),(1,-1))


def load_sheet(kind):
    filename,width = SHEETS[kind]
    im = Image.open(ROOT / filename).convert('RGB')
    r,g,b = im.split()
    peak = ImageChops.lighter(ImageChops.lighter(r,g),b)
    im.putalpha(peak.point([min(255,max(0,(value-10)*17)) for value in range(256)]))
    im.info['reference_width'] = width
    return im


def source_xy(im, p):
    return tuple(round(c*im.width/im.info['reference_width']) for c in p)


def isolate(section):
    """Keep the main silhouette where adjacent cells overlap a crop rectangle."""
    alpha = section.getchannel('A')
    size = (max(1,section.width//3),max(1,section.height//3))
    mask = alpha.resize(size,LANCZOS).point(lambda value: 255 if value>64 else 0)
    mask = mask.filter(ImageFilter.MaxFilter(3))
    w,h = size
    pending = {(x,y) for y in range(h) for x in range(w) if mask.getpixel((x,y))}
    largest = []
    while pending:
        start = pending.pop()
        stack = [start]
        component = [start]
        while stack:
            x,y = stack.pop()
            for p in ((x-1,y),(x+1,y),(x,y-1),(x,y+1)):
                if p in pending:
                    pending.remove(p)
                    stack.append(p)
                    component.append(p)
        if len(component)>len(largest):
            largest = component
    keep = Image.new('L',size)
    for p in largest:
        keep.putpixel(p,255)
    section.putalpha(ImageChops.multiply(alpha,keep.resize(section.size,LANCZOS)))
    return section


def crop(im, box, axis=None):
    left,top = source_xy(im,box[:2])
    right,bottom = source_xy(im,box[2:])
    section = im.crop((left,top,right,bottom))
    section = isolate(section)
    extent = section.getbbox()
    assert extent, box
    if axis:
        offset = (left+extent[0],top+extent[1])
        axis = tuple(tuple(c-o for c,o in zip(source_xy(im,p),offset)) for p in axis)
    return section.crop(extent),axis


def placement(im, size, bounds, bottom, mirrored=False):
    if mirrored:
        im = ImageOps.mirror(im)
    im = ImageOps.contain(im,bounds,LANCZOS)
    out = Image.new('RGBA',size)
    out.alpha_composite(im,((size[0]-im.width)//2,bottom-im.height))
    return out


@lru_cache
def flat_ground_colors():
    colors = set()
    for name in ('tile-1.png','tile-9.png','tile-13.png','tile-19.png','tile-s48.png','tile-s138.png'):
        with Image.open(ASSETS/name) as ref:
            channels = iter(ref.convert('RGBA').tobytes())
            colors.update(p for p in zip(channels,channels,channels,channels) if p[3])
    return colors


@lru_cache
def classic_tile_mask(file, anchor):
    """Isolate the original prop from the baked ground diamond."""
    im = Image.open(ASSETS/file).convert('RGBA')
    ground_colors = flat_ground_colors().copy()
    pixels = im.load()
    for x in (0,1,2,im.width-3,im.width-2,im.width-1):
        ground_colors.update(pixels[x,y] for y in range(max(0,anchor-30),im.height) if pixels[x,y][3])
    mask = Image.new('L',im.size)
    mask.putdata([255 if pixels[x,y][3] and
                  (y < anchor-57+abs(x-im.width/2)*.5-2 or pixels[x,y] not in ground_colors)
                  else 0 for y in range(im.height) for x in range(im.width)])
    return mask


@lru_cache
def classic_footprint(file, anchor=0):
    if anchor:
        extent = classic_tile_mask(file,anchor).getbbox()
        if extent:
            return extent
    return Image.open(ASSETS/file).convert('RGBA').getbbox()


def fit_prop(im, meta, flip):
    w,h = meta['w']*3,meta['h']*3
    x0,y0,x1,y1 = classic_footprint(meta['file'],meta['anchor']*3)
    im = (ImageOps.mirror(im) if flip else im).resize((x1-x0,y1-y0),LANCZOS)
    frame = Image.new('RGBA',(w,h))
    frame.alpha_composite(im,(x0,y0))
    return frame


def wall_axis(file, meta):
    mask = classic_tile_mask(file,meta['anchor']*3)
    points = [(i%mask.width,i//mask.width) for i,value in enumerate(mask.tobytes()) if value]
    mx,my = sum(x for x,y in points)/len(points),sum(y for x,y in points)/len(points)
    xx = sum((x-mx)**2 for x,y in points)
    yy = sum((y-my)**2 for x,y in points)
    xy = sum((x-mx)*(y-my) for x,y in points)
    angle = math.degrees(.5*math.atan2(2*xy,xx-yy))%180
    return X if min(abs(angle-27),abs(angle-153)) == abs(angle-27) else Y


def palm_frame(im, meta):
    h = meta['h']*3
    x0,y0,x1,y1 = classic_footprint(meta['file'],meta['anchor']*3)
    bottom = min(h,meta['anchor']*3-11)
    # Keep the planted end centered independently of the direction of the lean.
    foot = im.getchannel('A').crop((0,round(im.height*.89),im.width,im.height)).getbbox()
    height = min(bottom,y1-y0)
    width = min(108,max(66,x1-x0))
    scaled = im.resize((width,height),LANCZOS)
    center = (foot[0]+foot[2])/2 if foot else im.width/2
    frame = Image.new('RGBA',(172,h))
    frame.alpha_composite(scaled,(86-round(center*width/im.width),bottom-height))
    return frame


def authored_tank(sheet, side, tier, heading):
    name = HEADING_NAMES[heading]
    poses = TANK_POSES[side.upper()]
    reflected = name not in poses
    source = REFLECTED_FROM[name] if reflected else name
    rows,boxes,tips,collars = poses[source]
    left,right = boxes[tier]
    image,_ = crop(sheet,(left,rows[0],right,rows[1]))
    alpha = image.getchannel('A')
    pixels = [(x,y) for y in range(image.height) for x in range(image.width)
              if alpha.getpixel((x,y))>=160]
    center = (sum(x for x,y in pixels)/len(pixels),sum(y for x,y in pixels)/len(pixels))
    sx,sy = HEADINGS[HEADING_NAMES.index(source)]
    muzzle = max(pixels,key=lambda p:(p[0]-center[0])*sx+(p[1]-center[1])*sy)
    vx,vy = center[0]-muzzle[0],center[1]-muzzle[1]
    length = math.hypot(vx,vy)
    ux,uy = vx/length,vy/length
    candidates = []
    for p in pixels:
        distance = (p[0]-muzzle[0])*ux+(p[1]-muzzle[1])*uy
        cross = abs((p[0]-muzzle[0])*uy-(p[1]-muzzle[1])*ux)
        if not 10<=distance<=min(80,length*.8) or cross>8:
            continue
        hits = sum(alpha.crop((round(muzzle[0]+(p[0]-muzzle[0])*n/10)-1,
                              round(muzzle[1]+(p[1]-muzzle[1])*n/10)-1,
                              round(muzzle[0]+(p[0]-muzzle[0])*n/10)+2,
                              round(muzzle[1]+(p[1]-muzzle[1])*n/10)+2)).getextrema()[1]>=125
                    for n in range(1,9))
        candidates.append((hits,-cross,-abs(distance-30),p))
    collar = max(candidates)[-1]
    if reflected:
        image = ImageOps.mirror(image)
        muzzle = (image.width-1-muzzle[0],muzzle[1])
        collar = (image.width-1-collar[0],collar[1])
    return image,muzzle,collar


def tank_frame(pose, meta, heading):
    """Scale the authored silhouette as a whole, with the hull over the cell."""
    im,(mx,my),(cx,cy) = pose
    dx,dy = mx-cx,my-cy
    sx_sign,sy_sign = HEADINGS[heading]
    assert sx_sign*dx>0 and sy_sign*dy>0,meta['file']
    angle = math.atan2(sy_sign*.5,sx_sign)-math.atan2(dy,dx)
    cosine,sine = math.cos(angle),math.sin(angle)
    center = (im.width/2,im.height/2)
    turn = lambda x,y: (cosine*(x-center[0])-sine*(y-center[1]),
                        sine*(x-center[0])+cosine*(y-center[1]))
    corners = [turn(x,y) for x,y in ((0,0),(im.width,0),(0,im.height),(im.width,im.height))]
    min_x,min_y = min(x for x,y in corners),min(y for x,y in corners)
    max_x,max_y = max(x for x,y in corners),max(y for x,y in corners)
    width,height = math.ceil(max_x-min_x),math.ceil(max_y-min_y)
    im = im.transform((width,height),Image.Transform.AFFINE,
        (cosine,sine,cosine*min_x+sine*min_y+center[0],
         -sine,cosine,-sine*min_x+cosine*min_y+center[1]),BICUBIC)
    muzzle = turn(mx,my)
    collar = turn(cx,cy)
    mx,my = muzzle[0]-min_x,muzzle[1]-min_y
    cx,cy = collar[0]-min_x,collar[1]-min_y
    dx,dy = mx-cx,my-cy
    # Measure the body without letting the long, protruding barrel set its
    # scale or anchor. No pixels are removed from the actual image.
    alpha = im.getchannel('A')
    mask = alpha.load()
    length = math.hypot(dx,dy)
    hull = []
    for y in range(0,im.height,2):
        for x in range(0,im.width,2):
            forward = (x-cx)*dx+(y-cy)*dy
            cross = abs((x-cx)*dy-(y-cy)*dx)/length
            if mask[x,y]>=155 and (forward<=0 or cross>=im.width*.047):
                hull.append((x,y))
    left,top,right,bottom = min(x for x,y in hull),min(y for x,y in hull),max(x for x,y in hull),max(y for x,y in hull)
    x0,y0,x1,y1 = classic_footprint(meta['file'])
    # Rotate the whole pose to the renderer's 2:1 axes, then scale uniformly.
    sx = min((x1-x0)/(right-left+1),(y1-y0)*1.15/(bottom-top))
    sy = sx
    size = (math.ceil(im.width*sx),math.ceil(im.height*sy))
    samples = 3
    image = im.transform((size[0]*samples,size[1]*samples),Image.Transform.AFFINE,
                         (1/(sx*samples),0,0,0,1/(sy*samples),0),BICUBIC).resize(size,LANCZOS)
    # Use the same unrounded transform for sprite pixels and muzzle coordinates.
    left = -round((left+right)*.5*sx)
    top = -round((bottom+1)*sy)
    feature = lambda x,y: (round(left+(x+.5)*sx,4),round(top+(y+.5)*sy,4))
    muzzle = feature(mx,my)
    collar = feature(cx,cy)
    assert image.getchannel('A').crop((round(muzzle[0]-left)-2,round(muzzle[1]-top)-2,
                                    round(muzzle[0]-left)+2,round(muzzle[1]-top)+2)).getextrema()[1]>=125
    return image,[left,top,*muzzle,*collar]


def surface(im, vertices):
    xy = [v for p in (vertices[0],vertices[1],vertices[2],vertices[3])
          for v in source_xy(im,p)]
    x0,y0,x1,y1,_,_,x3,y3 = xy
    texture = im.convert('RGB').transform((80,80),Image.Transform.AFFINE,
        ((x1-x0)/80,(x3-x0)/80,x0,(y1-y0)/80,(y3-y0)/80,y0),BICUBIC)
    # Blend the opposite edges toward one another so adjacent instances meet.
    for axis in (0,1):
        if axis:
            texture = texture.transpose(Image.Transpose.TRANSPOSE)
        for n in range(8):
            left = texture.crop((n,0,n+1,80))
            right = texture.crop((79-n,0,80-n,80))
            mean = Image.blend(left,right,.5)
            texture.paste(Image.blend(left,mean,1-n/8),(n,0))
            texture.paste(Image.blend(right,mean,1-n/8),(79-n,0))
        if axis:
            texture = texture.transpose(Image.Transpose.TRANSPOSE)
    return texture


def project(texture, phase=0):
    """Reproject just the painted surface, leaving the sheet's raised edge out."""
    src = texture.load()
    out = Image.new('RGBA',(112,58))
    pixels = out.load()
    for y in range(58):
        for x in range(112):
            u,v = ((y+.5-2)/54+(x+.5-56)/108, (y+.5-2)/54-(x+.5-56)/108)
            alpha = round(255*max(0,min(1,1.5 + min(u,v,1-u,1-v)*55)))
            if alpha:
                pixels[x,y] = (*src[(round(u*79)+phase)%80,round(v*79)%80],alpha)
    return out


def transition(image, side):
    overlay = image.copy()
    alpha = overlay.getchannel('A')
    for y in range(image.height):
        for x in range(image.width):
            u = (y+.5-2)/54+(x+.5-56)/108
            v = (y+.5-2)/54-(x+.5-56)/108
            distance = (u,1-u,v,1-v)[side]
            weight = max(0,min(1,1-distance/.19))
            alpha.putpixel((x,y),round(alpha.getpixel((x,y))*.5*weight**2))
    overlay.putalpha(alpha)
    return overlay


def land_kind(meta):
    if meta.get('ground') == '#cccccc':
        return None
    sprite = meta['sprite']
    if sprite in (48,316) or 752 <= sprite <= 757 or sprite >= 900:
        return 'grass'
    if sprite in (131,137,138):
        return 'paving'
    if (113 <= sprite <= 155 or 171 <= sprite <= 193 or sprite in (308,334,335,481,666)
            or 473 <= sprite <= 496 or 571 <= sprite <= 582 or 665 <= sprite <= 685
            or 722 <= sprite <= 733 or 782 <= sprite <= 817 or 853 <= sprite <= 885):
        return 'road'
    return 'sand'


def ground(meta, land, paving, water_frames):
    classic = Image.open(ASSETS/meta['file']).convert('RGBA')
    bottom = meta['anchor']*3
    source = classic.crop((0,bottom-54,108,bottom))
    if 127 <= meta['sprite'] <= 130:
        channels = iter(source.tobytes())
        paved = Image.new('L',source.size)
        paved.putdata([255 if a and r==g==b else 0 for r,g,b,a in zip(channels,channels,channels,channels)])
        junction = Image.new('L',land.size)
        junction.paste(paved,(2,2))
        land = Image.composite(paving,land,junction.filter(ImageFilter.GaussianBlur(.65)))
    mask = Image.new('L',source.size)
    channels = iter(source.tobytes())
    mask.putdata([255 if a and b>=100 and b>1.6*max(r,g) else 0
                  for r,g,b,a in zip(channels,channels,channels,channels)])
    if not mask.getbbox():
        return land.copy(),[]
    # Keep the original shore's shape. A two-pixel bleed closes projected seams.
    shore = Image.new('L',land.size)
    shore.paste(mask.filter(ImageFilter.MaxFilter(3)),(2,2))
    for x in range(112):
        for y in range(58):
            if 2<=x<110 and 2<=y<56:
                continue
            shore.putpixel((x,y),shore.getpixel((max(2,min(109,x)),max(2,min(55,y)))))
    shore = shore.filter(ImageFilter.GaussianBlur(.8))
    base = Image.composite(water_frames[0],land,shore)
    overlays = []
    for frame in water_frames:
        overlay = frame.crop((2,2,110,56))
        coverage = shore.crop((2,2,110,56)).point(lambda a: a//3)
        overlay.putalpha(ImageChops.multiply(overlay.getchannel('A'),coverage))
        overlays.append(overlay)
    return base,overlays


def prop(meta, art):
    sprite,w,h = meta['sprite'],meta['w']*3,meta['h']*3
    anchor = meta['anchor']*3
    flip = False
    width,height = 100,h-2
    if sprite in (83,85,93,94,95):
        kind,width = 'cactus',30 if sprite in (93,94,95) else 20
    elif 752 <= sprite <= 757:
        kind = {752:'pine',753:'pine2',754:'tree',755:'tree2',756:'tree',757:'tree2'}[sprite]
        return fit_prop(art[kind],meta,sprite%2==1)
    elif 567 <= sprite <= 582:
        kind = 'houseTall' if sprite in (569,570,575,576,579,580,581,582) else 'house'
        if sprite in (571,572,573):
            kind='shed'
        flip = sprite in (570,572,576,580,582)
        return fit_prop(art[kind],meta,flip)
    elif 718 <= sprite <= 733 or 806 <= sprite <= 813:
        kind = 'ruin'
        flip = sprite%2==1
    elif sprite in (334,335):
        return fit_prop(art['bunker'],meta,sprite==335)
    elif sprite == 399:
        return fit_prop(art['tower'],meta,False)
    elif sprite == 837:
        return fit_prop(art['tower-rubble'],meta,False)
    elif sprite in (142,143,145,148):
        kind,width,height = 'post',17,min(50,h-3)
    elif 171<=sprite<=193:
        kind,width,height = 'rubble',55,23
    elif sprite in (90,91,96,98,131,195,316) or sprite>=818:
        kind,width,height = 'rubble',58,28
        if sprite in (90,91,96,98,131):
            width,height = 28,13
    else:
        return None
    # Retain the old ground contact line and top-of-sprite height limits.
    inset = 4 if kind=='cactus' else 2
    bottom = min(h,anchor-inset)
    return placement(art[kind],(w,h),(width,min(height,bottom)),bottom,flip)


def main():
    tanks = {side:load_sheet('TANKS-'+side.upper()) for side in ('allies','german')}
    terrain = load_sheet('TERRAIN')
    enemies = load_sheet('ENEMIES-REWARDS')
    palm_sheet = load_sheet('PALMS-UPRIGHT')
    palms = [crop(palm_sheet,box)[0] for box in PALMS]
    sandbag_sheet = load_sheet('SANDBAG-TOWER')
    snow = load_sheet('SNOW')
    hq_eagle = load_sheet('HQ-EAGLE')
    wall_crops = wall_textures(load_sheet('WALLS-THIN'),sandbag_sheet,source_xy)
    fence_crops = fence_textures(load_sheet('FENCES'),sandbag_sheet,source_xy,crop)
    props = {name:crop(terrain,box)[0] for name,box in TERRAIN.items()}
    tree_sheet = load_sheet('PALMS')
    props.update((name,crop(tree_sheet,box)[0]) for name,box in TREES.items())
    props['tower'],_ = crop(sandbag_sheet,(175,26,426,339))
    props['tower-damaged'],_ = crop(sandbag_sheet,(518,26,779,340))
    rubble,_ = crop(sandbag_sheet,(518,270,779,340))
    feather = Image.linear_gradient('L').resize(rubble.size).point(lambda a:min(255,5*a))
    rubble.putalpha(ImageChops.multiply(rubble.getchannel('A'),feather))
    props['tower-rubble'] = rubble
    icons = {name:crop(enemies,box)[0] for name,box in REWARDS.items()}
    textures = {name:surface(terrain,vertices) for name,vertices in SURFACES.items()}
    # The road sheet has strong wheel grooves. Blend with the matching sand
    # crop to keep the road readable without repeating harsh strips of gravel.
    road = Image.blend(textures['sand'],textures['road'],.70)
    paving = ImageEnhance.Brightness(ImageEnhance.Color(road).enhance(.50)).enhance(.75)
    land = {name:project(textures[name]) for name in ('grass','sand')}
    land.update(road=project(road),paving=project(paving))
    muted_water = ImageEnhance.Color(textures['water']).enhance(.60)
    water = [project(muted_water,i) for i in (0,2,4,6)]
    sprites = {'dust':icons['dust']}
    snow_ground = [crop(snow,box)[0].resize((108,58),LANCZOS) for box in
        ((15,85,394,355),(410,85,789,355),(810,85,1190,355),(1205,85,1587,355))]
    snow_props = {
        'pine':crop(snow,(85,424,303,771))[0], 'house':crop(snow,(414,424,791,775))[0],
        'wall':crop(snow,(806,423,1191,775))[0], 'wall2':crop(snow,(1204,423,1584,775))[0],
        'tower':crop(snow,(78,825,353,1192))[0], 'fence':crop(snow,(414,826,791,1191))[0],
        'sandbag':crop(snow,(812,827,1195,1194))[0], 'rock':crop(snow,(1207,828,1584,1190))[0],
        'bush':crop(snow,(40,1260,375,1510))[0],
    }
    prop_walls = load_sheet('PROPS-WALLS')
    prop_buildings = load_sheet('PROPS-BUILDINGS')
    prop_industrial = load_sheet('PROPS-INDUSTRIAL')
    prop_nature = load_sheet('PROPS-NATURE')
    wall_artwork = {name:crop(prop_walls,box)[0] for name,box in {
        'concrete':(24,88,312,384),'concrete2':(344,88,632,384),
        'cracked':(664,88,952,384),'cracked2':(976,88,1256,384),
        'corner':(1280,120,1568,336),'steel':(32,472,312,776),
        'steel2':(344,472,624,776),'steelCorner':(664,496,936,736),
        'barrels':(992,464,1240,776),'barrels2':(1304,464,1552,776),
        'snowBarrels':(48,872,304,1144),'logs':(336,872,640,1136),
        'logs2':(648,872,936,1136),'berm0':(936,888,1280,1136),
        'berm1':(1248,888,1592,1136),'berm2':(8,1240,360,1504),
        'berm3':(328,1240,680,1504),'berm4':(648,1256,1152,1504),
    }.items()}
    building_art = {f'house{i}':crop(prop_buildings,box)[0] for i,box in enumerate((
        (40,136,400,488),(448,160,768,480),(824,176,1144,496),(1184,216,1568,504),
        (32,632,392,968),(424,608,768,984),(816,640,1200,984),(1240,592,1536,984),
        (72,1072,336,1480),(440,1080,640,1480),(712,1112,1120,1472),(1152,1192,1568,1480)),1)}
    industrial_art = {f'crate{i}':crop(prop_industrial,box)[0] for i,box in enumerate((
        (288,16,456,200),(480,16,640,200),(760,16,928,200),(944,16,1112,200),
        (288,224,456,424),(472,224,640,424),(760,224,928,416),(936,224,1112,424)),1)}
    industrial_art.update({f'damaged{i}':crop(prop_industrial,box)[0] for i,box in enumerate((
        (288,696,456,880),(472,696,640,880),(760,696,920,880),(944,696,1112,880)),1)})
    industrial_art.update({f'pillar{i}':crop(prop_industrial,box)[0] for i,box in enumerate(((320,440,432,680),(960,440,1080,680)),1)})
    industrial_art.update({f'barrier{i}':crop(prop_industrial,box)[0] for i,box in enumerate(((304,888,600,1112),(792,888,1088,1112)),1)})
    industrial_art.update({f'stack{i}':crop(prop_industrial,box)[0] for i,box in enumerate(((248,1336,656,1544),(744,1336,1144,1536)),1)})
    industrial_art.update({f'trench{i}':crop(prop_industrial,box)[0] for i,box in enumerate(((336,1112,568,1320),(832,1112,1056,1320)),1)})
    industrial_art.update({f'bunker{i}':crop(prop_industrial,box)[0] for i,box in enumerate(((336,1552,584,1752),(816,1552,1064,1752)),1)})
    nature_art = {name:crop(prop_nature,box)[0] for name,box in {
        'tree':(32,32,472,520),'pine':(552,24,768,520),'dead':(984,80,1216,528),
        'bush':(1344,184,1744,448),'rocks':(80,616,376,848),'boulder':(576,648,776,824),
        'woodFence':(1400,568,1696,864),'wireFence':(80,616,376,848),
        'bridge':(488,1016,856,1248),'dock':(936,1000,1280,1296),'reeds':(1400,960,1720,1296),
    }.items()}
    missing_art = {}
    def assign(ids, image_names, art):
        names = tuple(image_names)
        for index,slot in enumerate(ids):
            missing_art[slot] = (art[names[index%len(names)]],bool(index%2))
    assign((591,593,594,595,734,735,736,737,738,742,749,750,751),
           ('house1','house2','house3','house4'),building_art)
    assign((814,815,816,817),('house9','house10','house9','house10'),building_art)
    assign((440,524,583,584,585,586,587,748),
           ('house9','house9','house9','house10','house9','house10','house10','house12'),building_art)
    assign((744,745,746,747),('house5','house5','house5','house5'),building_art)
    assign((347,348,349,350,351,354,612,613,614,615),('dead','dead','tree','dead'),nature_art)
    assign((196,197,361,392,394,395,397,424,425,426,429,430),('rocks','boulder'),nature_art)
    assign((255,257),('bridge','dock'),nature_art)
    assign((362,363,364,365,366,368,432,433,514,515,516,517,519,521,522,523,525,526,527,528,529,530),
           ('wireFence','woodFence'),nature_art)
    crate_slots=(*range(263,269),*range(278,284),*range(287,296),302,306,307,309,310,311,
                 *range(383,390),*range(626,632),659,696,697,712,713,715,717,*range(764,770),777)
    assign(crate_slots,tuple(f'crate{i}' for i in range(1,9)),industrial_art)
    assign((454,477,564,566),('pillar1','barrier1','bunker1','bunker2'),industrial_art)
    wall_ids=(*((317,318)),*range(355,361),*range(371,391),409,412,*range(442,453),
              *range(531,545),*range(551,563),*range(606,611),*range(616,626),
              *range(649,658),*range(686,696),*range(704,712),794,795)
    wall_material={}
    for slot in (317,318,*range(616,626)): wall_material[slot]='logs'
    for slot in (*range(355,361),*range(606,611),*range(686,696)): wall_material[slot]=f'berm{slot%5}'
    for slot in (*range(371,391),409,412,*range(442,453),*range(531,545),*range(551,563),
                 *range(649,658),*range(704,712),794,795):
        wall_material[slot]='cracked' if slot%3==0 else ('steel' if slot%5==0 else 'concrete')
    for slot in wall_ids:
        missing_art[slot]=(wall_artwork[wall_material[slot]],False)
    snow_wall_crops = {}
    for axis,face_quad,top_quad,cap_quad in (
        ('x',((840,535),(1128,680),(1128,711),(840,566)),((840,535),(1128,680),(1158,641),(874,492)),((1128,680),(1158,641),(1158,673),(1128,711))),
        ('y',((1240,680),(1535,526),(1535,557),(1240,711)),((1240,680),(1535,526),(1498,492),(1207,647)),((1240,680),(1207,647),(1207,679),(1240,711))),
    ):
        snow_wall_crops['brick',axis,'face'] = quad_crop(snow,source_xy,face_quad,(192,96))
        snow_wall_crops['brick',axis,'top'] = quad_crop(snow,source_xy,top_quad,(192,24))
        snow_wall_crops['brick',axis,'cap'] = quad_crop(snow,source_xy,cap_quad,(192,96))
    for axis,quad in (('x',((950,971),(1111,1052),(1111,1083),(950,1002))),
                      ('y',((854,1103),(1024,1028),(1024,1059),(854,1134)))):
        snow_wall_crops['sandbag',axis,'face'] = quad_crop(snow,source_xy,quad,(192,96))
        snow_wall_crops['sandbag',axis,'top'] = quad_crop(snow,source_xy,quad,(192,24))
        snow_wall_crops['sandbag',axis,'cap'] = snow_wall_crops['sandbag',axis,'face']
    snow_fence_crops = {
        'rail':quad_crop(snow,source_xy,((462,1046),(697,924),(703,936),(468,1058)),(160,40)),
        'broken':quad_crop(snow,source_xy,((462,1046),(697,924),(703,936),(468,1058)),(160,40)),
        'post':crop(snow,(438,1034,463,1104))[0],
        'wire':quad_crop(snow,source_xy,((462,1046),(697,924),(703,936),(468,1058)),(160,40)),
        'wire-coils':quad_crop(snow,source_xy,((462,1046),(697,924),(703,936),(468,1058)),(160,40)),
        'wire-post':crop(snow,(438,1034,463,1104))[0],
        'gate':quad_crop(snow,source_xy,((462,1046),(697,924),(703,936),(468,1058)),(160,40)),
    }
    prop_wall_crops = {}
    for material,ox in (('muse',0),('muse_cracked',640)):
        quads = {
            'face':((72+ox,274),(300+ox,135),(300+ox,215),(72+ox,374)),
            'top':((42+ox,250),(271+ox,95),(300+ox,120),(72+ox,274)),
            'cap':((42+ox,250),(72+ox,274),(72+ox,374),(42+ox,350)),
        }
        for axis in ('x','y'):
            for layer,quad in quads.items():
                size=(192,24) if layer=='top' else (192,96)
                image=quad_crop(prop_walls,source_xy,quad,size).convert('RGBA')
                prop_wall_crops[material,axis,layer]=ImageOps.mirror(image) if axis=='y' else image
    for material,image in (('muse_berm',wall_artwork['berm0']),('muse_logs',wall_artwork['logs'])):
        face=image.resize((192,96),LANCZOS)
        top=face.resize((192,24),LANCZOS)
        for axis in ('x','y'):
            prop_wall_crops[material,axis,'face']=ImageOps.mirror(face) if axis=='y' else face
            prop_wall_crops[material,axis,'top']=top
            prop_wall_crops[material,axis,'cap']=face
    muse_fence_crops=fence_crops
    ground_material = {}
    walls = {}
    fences = {}
    sandbags = []
    snow_sandbags = {}
    palm_files = []
    for kind in ('sand','road'):
        for side in range(4):
            sprites[f'edge/{kind}/{side}'] = transition(land[kind],side)
    for dirs in (X,Y,*CORNERS):
        allowed = (1 in dirs) + 2*(3 in dirs)
        for joined in range(4):
            if joined & allowed == joined:
                sprites[f'sandbag/{"".join(map(str,dirs))}/{joined}'] = sandbag_art(wall_crops,dirs,joined)
    sprites['menu'] = road.resize((1000,750),BICUBIC)
    manifest = DATA['manifest']
    vehicle_layout = {}
    for side,sheet in tanks.items():
        for tier,metas in enumerate(manifest['playerTiers'][side]):
            for heading,meta in enumerate(metas):
                pose = authored_tank(sheet,side,tier,heading)
                file = meta['file']
                sprites[file],vehicle_layout[file] = tank_frame(pose,meta,heading)
                enemy = manifest['tanks'][f'enemy{tier}'][heading]
                key = f'enemy/{side}/'+enemy['file']
                sprites[key],vehicle_layout[key] = tank_frame(pose,enemy,heading)
                portrait_heading = 3 if tier==0 else (0 if side=='allies' else 1)
                if tier in (0,3) and heading==portrait_heading:
                    sprites['portrait/'+file] = pose[0]
    bomber,_ = crop(enemies,BOMBER)
    for heading,meta in enumerate(manifest['tanks']['bomber']):
        w,h = meta['w']*3,meta['h']*3
        sprites[meta['file']] = placement(bomber,(w,h),(w-2,h-2),h,heading in (0,2))
    for kind,meta in manifest['items'].items():
        w,h = meta['w']*3,meta['h']*3
        icon = icons['score5' if kind=='score10' else 'shield2' if kind=='gate' else kind]
        if kind=='score5':
            bounds=(w*3//4,h*3//4)
        else:
            bounds=(w-4,h-4)
        sprites[meta['file']] = placement(icon,(w,h),bounds,h-2)
    for i in range(4):
        meta = manifest['fx'][f'explosion{i}']
        w,h = meta['w']*3,meta['h']*3
        sprites[meta['file']] = placement(icons[f'blast{i}'],(w,h),(w,h),h)
    for level_index,level in enumerate(DATA['levels']):
        for meta in level['tiles'].values():
            file = meta['file']
            if level_index in (10,16,17,18):
                sprite = meta['sprite']
                ground_index = 3 if meta.get('ground') in ('#0000c0','#0000a4','#000050') else (1 if sprite in (243,250,251) else (2 if sprite in (244,245,252,253,254,255,256,257,258) else 0))
                sprites['snow/ground/'+file] = snow_ground[ground_index]
                overlay = None
                if sprite in (352,353): overlay = fit_prop(snow_props['pine'],meta,sprite==353)
                elif 596<=sprite<=605: overlay = fit_prop(snow_props['house'],meta,sprite in (597,599,601,603,605))
                elif sprite == 611: overlay = fit_prop(snow_props['tower'],meta,False)
                elif 800<=sprite<=805: overlay = fit_prop(snow_props['wall' if sprite%2==0 else 'wall2'],meta,False)
                elif sprite in (314,315): overlay = fit_prop(snow_props['sandbag'],meta,sprite==315)
                elif sprite in (242,868): overlay = fit_prop(snow_props['rock'],meta,False)
                elif sprite == 898: overlay = fit_prop(snow_props['bush'],meta,False)
                if overlay: sprites['snow/'+file] = overlay
                if sprite in WALL_DIRECTIONS:
                    dirs = WALL_DIRECTIONS[sprite]
                    walls[file] = dirs
                    for joined in range(4):
                        sprites[f'snow/wall/{joined}/{file}'] = barrier_art(
                            snow_wall_crops,'brick',dirs,HEIGHT,HALF_WIDTH,joined)
                if sprite in FENCES:
                    kind,dirs = FENCES[sprite]
                    fences[file] = (kind,dirs)
                    for state in range(9):
                        sprites[f'snow/fence/{kind}/{"".join(map(str,dirs))}/{state}'] = fence_art(
                            kind,dirs,snow_fence_crops,state)
                if sprite in (314,315):
                    dirs = X if sprite == 314 else Y
                    snow_sandbags[file] = dirs
                    for joined in range(4):
                        sprites[f'snow/sandbag/{"".join(map(str,dirs))}/{joined}'] = sandbag_art(
                            snow_wall_crops,dirs,joined)
            key = 'ground/'+file
            if key in sprites:
                continue
            material = land_kind(meta)
            if material is None:
                continue
            sprites[key],frames = ground(meta,land[material],land['paving'],water)
            if material in ('sand','road') and not frames and not 127<=meta['sprite']<=130:
                ground_material[file] = material
            for i,frame in enumerate(frames):
                sprites[f'water{i}/'+file] = frame
            if meta['sprite'] in FENCES:
                kind,dirs = FENCES[meta['sprite']]
                fences[file] = (kind,dirs)
                for state in range(9):
                    key = fence_key(kind,dirs,state)
                    if key not in sprites:
                        sprites[key] = fence_art(kind,dirs,fence_crops,state)
                overlay = sprites[fence_key(kind,dirs,0)]
                damage = fence_key(kind,dirs,'damaged')
                if kind=='wood' and damage not in sprites:
                    sprites[damage] = fence_art(kind,dirs,fence_crops,damaged=True)
            elif meta['sprite'] == 391:
                sandbags.append(file)
                overlay = sprites['sandbag/01/0']
            elif meta['sprite'] in WALL_DIRECTIONS:
                overlay = wall_art(meta['sprite'],wall_crops)
                dirs = WALL_DIRECTIONS[meta['sprite']]
                walls[file] = dirs
                allowed = (1 in dirs) + 2*(3 in dirs)
                for joined in range(1,4):
                    if joined & allowed == joined:
                        sprites[f'wall/{joined}/{file}'] = wall_art(meta['sprite'],wall_crops,joined)
            elif 336<=meta['sprite']<=346:
                palm_files.append(file)
                overlay = palm_frame(palms[0],meta)
                for i,palm in enumerate(palms[1:],1):
                    sprites[f'palm/{i}/{file}'] = palm_frame(palm,meta)
            else:
                overlay = prop(meta,props)
                if meta['sprite'] == 399:
                    sprites['damage/'+file] = fit_prop(props['tower-damaged'],meta,False)
            if overlay:
                sprites[file] = overlay
    fence_slots = {362,363,364,365,366,368,432,433,514,515,516,517,519,521,522,523,525,526,527,528,529,530}
    wire_slots = {362,363,364,432,433,514,515,516,517,519,521,522,523}
    joined_wall_slots = set(wall_ids)
    for level in DATA['levels']:
        for meta in level['tiles'].values():
            file=meta['file']
            try: slot=int(file[6:-4]) if file.startswith('tile-s') else -1
            except ValueError: continue
            if slot not in missing_art: continue
            image,flip=missing_art[slot]
            if slot in joined_wall_slots:
                dirs=wall_axis(file,meta)
                source=wall_material[slot]
                material='muse_cracked' if source=='cracked' else ('muse_logs' if source=='logs' else ('muse_berm' if source.startswith('berm') else 'muse'))
                walls[file]=dirs
                sprites[file]=barrier_art(prop_wall_crops,material,dirs,HEIGHT,HALF_WIDTH,0)
                allowed=(1 in dirs)+2*(3 in dirs)
                for joined in range(1,4):
                    if joined & allowed == joined:
                        sprites[f'wall/{joined}/{file}']=barrier_art(
                            prop_wall_crops,material,dirs,HEIGHT,HALF_WIDTH,joined)
            elif slot in fence_slots:
                kind='wire' if slot in wire_slots else 'wood'
                dirs=wall_axis(file,meta)
                fences[file]=(kind,dirs)
                for state in range(9):
                    key=fence_key(kind,dirs,state)
                    sprites[key]=fence_art(kind,dirs,muse_fence_crops,state)
                if kind=='wood':
                    sprites[fence_key(kind,dirs,'damaged')]=fence_art(kind,dirs,muse_fence_crops,damaged=True)
            else:
                sprites[file]=fit_prop(image,meta,flip)
    split=hq_eagle.width//2
    assert hq_eagle.width%2==0
    eagle_left=hq_eagle.crop((0,0,split,hq_eagle.height)).resize((108,135),LANCZOS).crop((0,24,108,135))
    eagle_right=hq_eagle.crop((split,0,hq_eagle.width,hq_eagle.height)).resize((108,135),LANCZOS)
    assert eagle_left.size==(108,111) and eagle_right.size==(108,135)
    sprites['tile-26.png']=eagle_left
    sprites['tile-27.png']=eagle_right
    atlas = Image.new('RGBA',(2560,8192))
    regions = {}
    x=y=2
    row_height=0
    for key,image in sorted(sprites.items(),key=lambda entry:-entry[1].height):
        w,h = image.size
        if x+w+2>atlas.width:
            x=2
            y+=row_height+4
            row_height=0
        assert y+h+2<=atlas.height,key
        atlas.paste(image,(x,y))
        regions[key] = [x,y,w,h]
        x+=w+4
        row_height=max(row_height,h)
    atlas.crop((0,0,atlas.width,y+row_height+2)).save(ASSETS/'tank-arena-hd.png',optimize=True)
    (ASSETS/'tank-arena-hd.js').write_text(
        '// Packed from the approved Muse sheets by tools/make_hd_assets.py.\nwindow.BE_HD = '+
        json.dumps({'atlas':{'file':'tank-arena-hd.png'},'regions':regions,'ground':ground_material,
                    'walls':walls,'fences':fences,'sandbags':sandbags,'snowSandbags':snow_sandbags,
                    'palms':palm_files,'vehicles':vehicle_layout},
                   separators=(',',':'))+';\n',
        encoding='utf-8')


if __name__=='__main__':
    main()
