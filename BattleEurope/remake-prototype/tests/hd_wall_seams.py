"""Check the top edge of the actual packed wall pixels at grid joins."""
import json
from pathlib import Path
import sys
import unittest

from PIL import Image

PROTOTYPE = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(PROTOTYPE/'tools'))
from hd_wall_tiles import BASE, HALF_WIDTH, HEIGHT, SANDBAG_HALF_WIDTH, SANDBAG_HEIGHT  # noqa: E402

ASSETS = PROTOTYPE/'assets'
ATLAS = Image.open(ASSETS/'tank-arena-hd.png').convert('RGBA')
MANIFEST = json.loads((ASSETS/'tank-arena-hd.js').read_text().split('window.BE_HD = ',1)[1].strip().rstrip(';'))


def barrier(tile, joined, sandbag):
    if sandbag:
        key = f'sandbag/{tile}/{joined}'
    else:
        key = f'wall/{joined}/tile-{tile}.png' if joined else f'tile-{tile}.png'
    x,y,w,h = MANIFEST['regions'][key]
    return ATLAS.crop((x,y,x+w,y+h))


class WallSeams(unittest.TestCase):
    def check_join(self, first, second, dx, dy, overlaid=False,sandbag=False):
        cx,cy = 140,105
        image = Image.new('RGBA',(280,220))
        end = 1 if dx==dy*2 else 2
        tiles = [(first,cx,cy,end if dy>0 else 0),(second,cx+dx,cy+dy,end if dy<0 else 0)]
        for tile,x,y,joined in sorted(tiles,key=lambda part:part[2]):
            sprite = barrier(tile,joined,sandbag)
            image.alpha_composite(sprite,(x-sprite.width//2,y-BASE))
        alpha = image.getchannel('A')
        slope = dy/dx
        join = cx+dx//2
        height,half = (SANDBAG_HEIGHT,SANDBAG_HALF_WIDTH) if sandbag else (HEIGHT,HALF_WIDTH)
        samples = []
        for x in range(join-6,join+7):
            expected = cy-height-54*half + (x+.5-cx)*slope
            if overlaid:
                # The other arm projects above this branch. Test coverage on
                # this arm's plane through the join instead of its silhouette.
                self.assertGreaterEqual(alpha.getpixel((x,round(expected)+1)),128,(first,second,x))
                continue
            top = next((y for y in range(round(expected)-5,round(expected)+6)
                        if alpha.getpixel((x,y))>=128),None)
            self.assertIsNotNone(top,(first,second,x,'gap at wall top'))
            samples.append(top-expected)
        if samples:
            self.assertLessEqual(max(map(abs,samples)),1.6,(first,second,samples))
            self.assertLessEqual(max(samples)-min(samples),1.25,(first,second,'top step',samples))

    def test_straights_and_damage_share_top_both_directions(self):
        for tiles,dx,dy in (
            ((47,53,61,67,74),54,27),  # brick and steel along map X
            ((46,54,60,66,68,75),54,-27), # brick and steel along map Y
        ):
            for first in tiles:
                for second in tiles:
                    with self.subTest(first=first,second=second):
                        self.check_join(first,second,dx,dy)

    def test_each_elbow_arm_joins_the_same_plane(self):
        directions = {'x-':(47,-54,-27),'x+':(53,54,27),'y-':(54,54,-27),'y+':(46,-54,27)}
        for tile,arms in ((48,('x+','y-')),(49,('x-','y-')),
                          (50,('x-','y+')),(51,('x+','y+')),
                          (55,('x+','y-')),(56,('x+','y+'))):
            for arm in arms:
                with self.subTest(tile=tile,arm=arm):
                    self.check_join(tile,*directions[arm],overlaid=(tile,arm) in ((48,'x+'),(50,'y+'),(55,'x+')))

    def test_sandbag_straights_corners_and_end_sections_share_the_top(self):
        offsets = ((-54,-27),(54,27),(54,-27),(-54,27))
        for shape in ('01','23','02','03','12','13'):
            for arm in map(int,shape):
                straight = '01' if arm<2 else '23'
                with self.subTest(shape=shape,arm=arm):
                    self.check_join(shape,straight,*offsets[arm],
                                    overlaid=(shape,arm) in (('03',3),('12',1)),sandbag=True)


if __name__=='__main__':
    unittest.main()
