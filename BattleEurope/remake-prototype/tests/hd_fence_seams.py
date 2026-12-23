"""Check rail and post continuity in the packed HD fence artwork."""
import json
from pathlib import Path
import sys
import unittest

from PIL import Image, ImageChops

PROTOTYPE = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(PROTOTYPE/'tools'))
from hd_fence_tiles import POST_HEIGHT, TOP_RAIL, fence_key  # noqa: E402
from hd_wall_tiles import BASE  # noqa: E402
from make_hd_assets import classic_footprint  # noqa: E402

ASSETS = PROTOTYPE/'assets'
ATLAS = Image.open(ASSETS/'tank-arena-hd.png').convert('RGBA')
MANIFEST = json.loads((ASSETS/'tank-arena-hd.js').read_text().split('window.BE_HD = ',1)[1].strip().rstrip(';'))


def sprite(key):
    x,y,w,h = MANIFEST['regions'][key]
    return ATLAS.crop((x,y,x+w,y+h))


class FenceSeams(unittest.TestCase):
    def check_join(self, kind, first, second, direction):
        offsets = ((-54,-27),(54,27),(54,-27),(-54,27))
        dx,dy = offsets[direction]
        cx,cy = 140,105
        image = Image.new('RGBA',(280,220))
        fences = [(first,direction,cx,cy),(second,direction^1,cx+dx,cy+dy)]
        for dirs,side,x,y in sorted(fences,key=lambda f:f[3]):
            key = fence_key(kind,dirs,3**dirs.index(side))
            art = sprite(key)
            image.alpha_composite(art,(x-art.width//2,y-BASE))
        alpha = image.getchannel('A')
        slope = dy/dx
        join = cx+dx//2
        z = 24.5 if kind=='wire' else TOP_RAIL-3
        for x in range(join-11,join+12):
            y = round(cy-z+(x+.5-cx)*slope)
            threshold = 44 if kind=='wire' else 128
            self.assertGreaterEqual(max(alpha.getpixel((x,y+i)) for i in (-1,0,1)),
                                    threshold,(kind,first,second,direction,x))
        # The joint's one post touches the ground plane and ends above the rail.
        y = cy+dy//2
        for post_y in (y-1,y-POST_HEIGHT+2):
            self.assertGreaterEqual(max(alpha.getpixel((join+i,post_y)) for i in range(-3,4)),
                                    112,(kind,direction,post_y))

    def test_straight_rails_follow_both_axes(self):
        for direction in range(4):
            axis = (0,1) if direction<2 else (2,3)
            with self.subTest(direction=direction):
                self.check_join('wood',axis,axis,direction)

    def test_corners_and_wire_join_the_same_rails(self):
        for dirs in ((0,2),(0,3),(1,2),(1,3)):
            for direction in dirs:
                axis = (0,1) if direction<2 else (2,3)
                with self.subTest(dirs=dirs,direction=direction):
                    self.check_join('wood',dirs,axis,direction)
        for direction in (2,3):
            with self.subTest(wire=direction):
                self.check_join('wire',(2,3),(2,3),direction)

    def test_wall_contact_has_no_terminal_post(self):
        for dirs in ((0,1),(2,3)):
            block = sprite(fence_key('wood',dirs,8)).getchannel('A')
            open_end = sprite(fence_key('wood',dirs,0)).getchannel('A')
            for x,y in ((27,BASE-14),(81,BASE+14)) if dirs==(0,1) else ((27,BASE+14),(81,BASE-14)):
                self.assertLess(block.getpixel((x,y-5)),30,(dirs,x,y))
                self.assertGreaterEqual(open_end.getpixel((x,y-5)),128,(dirs,x,y))

    def test_tower_and_damage_use_original_footprint(self):
        original = Image.open(ASSETS/'tile-39.png').convert('RGBA')
        expected = classic_footprint('tile-39.png',132)
        intact,damaged = map(sprite,('tile-39.png','damage/tile-39.png'))
        for packed in (intact,damaged):
            self.assertEqual(packed.size,original.size)
            self.assertEqual(packed.getbbox(),expected)
        self.assertIsNotNone(ImageChops.difference(intact.getchannel('A'),damaged.getchannel('A')).getbbox())


if __name__=='__main__':
    unittest.main()
