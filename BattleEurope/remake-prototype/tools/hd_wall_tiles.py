"""Project approved barrier-sheet pixels onto shared isometric faces."""
from PIL import Image

# The canvas bottom is the original diamond tip. Faces share this plane.
SIZE = (108, 96)
BASE = SIZE[1] - 27
HEIGHT = 47
HALF_WIDTH = .11
SANDBAG_HEIGHT = 27
SANDBAG_HALF_WIDTH = .18
JOIN = .025
SCALE = 3

# x- x+ y- y+, ordered as the original wall connections.
X, Y = (0, 1), (2, 3)
CORNERS = ((0,2),(0,3),(1,2),(1,3))
SHAPES = {
    (408, 480, 481, 482, 492, 634, 665, 666, 675, 783): Y,
    (413, 491, 637, 674, 782): X,
    (414, 487, 494, 638, 670, 677, 785): (1, 2),
    (415, 488, 639, 671): (0, 2),
    (416, 489, 640, 672): (0, 3),
    (417, 490, 496, 641, 673, 679, 787): (1, 3),
}
DIRECTIONS = {sprite: dirs for family, dirs in SHAPES.items() for sprite in family}

# Front, top, exposed end, and damaged face crops from the 950px v6 reference.
SURFACES = {
    ('brick','x'): (
        ((35,170),(165,301),(165,358),(35,226)),
        ((35,157),(165,288),(165,295),(35,164)),
        ((202,342),(207,339),(207,393),(202,396)),
        ((208,201),(326,320),(326,371),(208,253)),
    ),
    ('brick','y'): (
        ((36,727),(165,600),(165,658),(36,783)),
        ((36,713),(165,587),(165,595),(36,721)),
        ((19,735),(24,739),(24,792),(19,788)),
        ((193,733),(330,599),(330,652),(193,786)),
    ),
    ('steel','x'): (
        ((365,202),(475,313),(475,374),(365,263)),
        ((365,190),(475,301),(475,307),(365,196)),
        ((500,342),(505,338),(505,394),(500,399)),
        ((486,180),(631,325),(631,382),(486,236)),
    ),
    ('steel','y'): (
        ((370,691),(465,598),(465,655),(370,749)),
        ((370,679),(465,586),(465,592),(370,685)),
        ((319,737),(324,741),(324,792),(319,788)),
        ((490,725),(630,585),(630,638),(490,777)),
    ),
    ('sandbag','x'): (
        ((183,368),(380,475),(380,522),(183,414)),
        ((181,347),(380,454),(380,465),(181,358)),
        ((665,649),(688,639),(688,670),(665,688)),
    ),
    ('sandbag','y'): (
        ((552,481),(773,364),(773,412),(552,528)),
        ((552,464),(773,346),(773,357),(552,475)),
        ((559,599),(582,611),(582,645),(559,632)),
    ),
}
CORNERS_FACES = {
    ('brick','x'):((715,187),(760,231),(760,285),(715,241)),
    ('brick','y'):((648,208),(680,183),(680,240),(648,261)),
    ('sandbag','x'):((166,599),(271,654),(271,684),(166,630)),
    ('sandbag','y'):((320,653),(400,608),(400,638),(320,688)),
}


def quad_crop(sheet, source_xy, quad, size):
    source = tuple(v for i in (0,3,2,1) for v in source_xy(sheet,quad[i]))
    return sheet.transform(size,Image.Transform.QUAD,source,Image.Resampling.BICUBIC)


def textures(walls, sandbags, source_xy):
    crops = {}
    for (material,axis), quads in SURFACES.items():
        sheet = sandbags if material=='sandbag' else walls
        for layer,quad in zip(('face','top','cap','damage'),quads):
            size = (192,24) if layer=='top' else (192,96)
            crops[material,axis,layer] = quad_crop(sheet,source_xy,quad,size)
        corner = CORNERS_FACES.get((material,axis))
        if corner:
            crops[material,axis,'corner'] = quad_crop(sheet,source_xy,corner,(192,96))
    return crops


def xy(u, v, z):
    return ((54 + 54*(u-v))*SCALE,(BASE + 27*(u+v)-z)*SCALE)


def face(target, source, a, b, d):
    """Map an approved face crop to a projected parallelogram."""
    ax,ay = a
    ux,uy = b[0]-ax,b[1]-ay
    vx,vy = d[0]-ax,d[1]-ay
    det = ux*vy-uy*vx
    sw,sh = source.size
    sa,sb = sw*vy/det,-sw*vx/det
    da,db = -sh*uy/det,sh*ux/det
    target.alpha_composite(source.transform(target.size,Image.Transform.AFFINE,
                            (sa,sb,-sa*ax-sb*ay,da,db,-da*ax-db*ay),Image.Resampling.BICUBIC))


def barrier_art(crops, material, dirs, height, half, joined, damage_margin=None):
    out = Image.new('RGBA',(SIZE[0]*SCALE,SIZE[1]*SCALE))
    reach = .5+JOIN
    straight = dirs in (X,Y)
    if straight:
        rects = [(-reach,-half,reach,half,'x')] if dirs==X else [(-half,-reach,half,reach,'y')]
    else:
        # Both arms share the same top plane and width at the join.
        rects = [(-reach if 0 in dirs else -half,-half,reach if 1 in dirs else half,half,'x'),
                 (-half,-reach if 2 in dirs else half-.02,half,half if 2 in dirs else reach,'y')]
    for u0,v0,u1,v1,axis in rects:
        key = (material,axis,'face')
        surface = crops[key] if straight else crops.get((material,axis,'corner'),crops[key])
        if damage_margin is not None:
            damage = crops[material,axis,'damage']
            surface = surface.copy()
            middle = damage.crop((damage_margin,0,damage.width-damage_margin,damage.height))
            surface.alpha_composite(middle,(damage_margin,0))
        cap = crops[material,axis,'cap']
        front = surface if axis=='x' else cap
        side = surface if axis=='y' else cap
        if axis=='x' or not (joined & 2 and v1==reach):
            face(out,front,xy(u0,v1,height),xy(u1,v1,height),xy(u0,v1,0))
        if axis=='y' or not (joined & 1 and u1==reach):
            face(out,side,xy(u1,v1,height),xy(u1,v0,height),xy(u1,v1,0))
    for u0,v0,u1,v1,axis in rects:
        top = crops[material,axis,'top']
        if axis=='x':
            face(out,top,xy(u0,v0,height),xy(u1,v0,height),xy(u0,v1,height))
        else:
            face(out,top,xy(u0,v1,height),xy(u0,v0,height),xy(u1,v1,height))
    return out.resize(SIZE,Image.Resampling.LANCZOS)


def wall_art(sprite, crops, joined=0):
    material = 'steel' if 491<=sprite<=496 or 674<=sprite<=679 or sprite>=782 else 'brick'
    margin = (27 if sprite>=782 else 50) if sprite>=634 else None
    return barrier_art(crops,material,DIRECTIONS[sprite],HEIGHT,HALF_WIDTH,joined,margin)


def sandbag_art(crops, dirs, joined=0):
    return barrier_art(crops,'sandbag',dirs,SANDBAG_HEIGHT,SANDBAG_HALF_WIDTH,joined)
