"""Fit the approved fence crops to the original tile edges."""
from PIL import Image, ImageOps

from hd_wall_tiles import BASE, JOIN, SCALE, SIZE, X, Y, face, quad_crop, xy

# Original PAT sprite orientations, in x-, x+, y-, y+ order.
FENCE_TYPES = {
    'wood': {
        X:(400,473), Y:(401,474),
        (0,2):(402,475), (0,3):(403,476), (1,3):(404,), (1,2):(405,478),
    },
    'wire': {Y:(396,398)},
    'gate': {Y:(296,308)},
}
FENCES = {sprite:(kind,dirs) for kind,shapes in FENCE_TYPES.items()
          for dirs,sprites in shapes.items() for sprite in sprites}
TOP_RAIL = 26
POST_HEIGHT = 33
# Same material strips at the same height in both views.
QUADS = {
    'rail':((62,182),(159,244),(159,254),(62,192)),
    'broken':((201,174),(317,253),(317,268),(201,189)),
    'gate':((648,247),(761,170),(761,235),(648,316)),
}
POINTS = ((-1,0),(1,0),(0,-1),(0,1))


def textures(sheet, sandbag_sheet, source_xy, crop):
    crops = {name:quad_crop(sheet,source_xy,quad,(160,40)) for name,quad in QUADS.items()}
    wire = quad_crop(sandbag_sheet,source_xy,((176,721),(388,830),(388,910),(176,801)),(160,96))
    # Rectifying one wire strand lets all three stay aligned at the joint.
    alpha = wire.getchannel('A')
    row = max(range(3,37),key=lambda y: sum(alpha.crop((4,y,156,y+1)).tobytes()))
    # Repeat the clearest short stretch so the strand itself runs through
    # junctions, then layer the irregular approved coils between the strands.
    start = max(range(4,145),key=lambda x:sum(alpha.crop((x,row-1,x+12,row+2)).tobytes()))
    strand = wire.crop((start,row-2,start+12,row+3))
    joined = Image.new('RGBA',(160,5))
    for x in range(0,160,12):
        joined.paste(strand if x%24==0 else ImageOps.mirror(strand),(x,0))
    crops['wire'] = joined
    wire.putalpha(alpha.point(lambda a:a*2//3))
    crops['wire-coils'] = wire
    crops['post'],_ = crop(sheet,(34,151,54,252))
    crops['wire-post'],_ = crop(sandbag_sheet,(150,696,167,793))
    return crops


def fence_key(kind, dirs, state):
    return f'fence/{kind}/{"".join(map(str,dirs))}/{state}'


def fence_art(kind, dirs, crops, state=0, damaged=False):
    frame = Image.new('RGBA',(SIZE[0]*SCALE,SIZE[1]*SCALE))
    states = {d:(state//(3**i))%3 for i,d in enumerate(dirs)}
    ends = {
        d: .5 + JOIN if states[d]==1 else .5 - JOIN if states[d]==2 else .5
        for d in dirs
    }
    points = {d:(u*ends[d],v*ends[d]) for d,(u,v) in enumerate(POINTS) if d in dirs}
    rails = {'wood':((TOP_RAIL,TOP_RAIL-6),(14,8)),
             'wire':((26,23),(18,15),(10,7)),
             'gate':((44,5),)}[kind]
    spans = (dirs,) if dirs in (X,Y) else tuple((d,) for d in dirs)
    for span in spans:
        a,b = (points[span[0]],points[span[1]]) if len(span)==2 else ((0,0),points[span[0]])
        if a[0]-a[1]>b[0]-b[1]:
            a,b = b,a
        tex = crops['wire' if kind=='wire' else 'gate' if kind=='gate' else 'rail']
        if damaged and kind=='wood':
            tex = crops['broken']
        if span[0]>=2 and kind!='gate':
            tex = ImageOps.mirror(tex)
        if kind=='wire':
            coils = crops['wire-coils']
            face(frame,ImageOps.mirror(coils) if span[0]>=2 else coils,
                 xy(*a,24),xy(*b,24),xy(*a,3))
        for top,bottom in rails:
            face(frame,tex,xy(*a,top),xy(*b,top),xy(*a,bottom))
    post = crops['wire-post' if kind=='wire' else 'post']
    height = 47 if kind=='gate' else POST_HEIGHT
    width = 7 if kind=='wire' else 9
    post = post.resize((width*SCALE,height*SCALE),Image.Resampling.LANCZOS)
    planted = [(POINTS[d][0]*.5,POINTS[d][1]*.5)
               for d in dirs if states[d]==0 or (states[d]==1 and d in (0,2))]
    if len(spans)>1:
        planted.append((0,0))
    for u,v in sorted(planted,key=lambda p:sum(p)):
        x,y = xy(u,v,0)
        frame.alpha_composite(post,(round(x-post.width/2),round(y-post.height)))
    return frame.resize(SIZE,Image.Resampling.LANCZOS)
