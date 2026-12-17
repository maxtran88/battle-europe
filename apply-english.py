#!/usr/bin/env python3
"""Battle Europe (1993) English translation + movement-key patch.

Transforms an installed game directory in place:
  * OPTION.ICV  - five Chinese menu buttons redrawn in English
                  (FACTION / PASSWORD / EXIT / GERMAN / ALLIES)
  * OPTMENU.ICV - same buttons in the menu panels and crossfade frames
  * TANK.EXE    - movement-key poll remapped (see --controls)
Everything else, including FAME.LST high scores, is left untouched.
Idempotent: files already patched are detected by hash and skipped.
Refuses to patch a file whose hash matches neither the known original
nor the known patched version. Personal use only.

Usage: apply-english.py GAME_DIR [--controls wasd|clockwise|numpad|original]
  wasd      (default) Arrows+WASD rotated to the isometric screen
            diagonals the other way: Up/W=NW, Right/D=NE, Down/S=SE,
            Left/A=SW. Numpad diagonals no longer move the tank.
  clockwise Arrows keep the original rotation (Up=NW is NOT used;
            Up=NE, Right=SE, Down=SW, Left=NW) and WASD mirrors them.
  numpad    Arrows as in "wasd", numpad diagonals keep their true
            screen directions (7=NW, 9=NE, 1=SW, 3=SE), no WASD.
  original  No TANK.EXE change (translation only).
Menu navigation is unaffected in every mode: menus read key codes
1-4 from the keyboard translation table, which is not modified.
"""
import argparse
import base64
import hashlib
import os
import struct
import sys
import zlib

SPRITES = {26: 'c-p;^OA5ds3`CDxgb|_lnX}r~CdLRYO&4ZiKIZ8d1mae)m#}4&_)Y0A#LLdOEs&HHFBND573$5m!*B-Yib8OZiZDpC)<7qZvN1y@t;J5B5T7A?Ki}nv!VxmzPlK4DQ6oKMBbRDg`Xd%WHK(v`2bMRS>H', 27: 'c-qa8T?)V;41<q5gov>F<g5<2Xsh_r7g<m#A)oaJh^yi*VP%wfr*srz6VN795ufo6Eh+~DWu_2>LSgoxgSd1O<lF@^Z=uZWweJL&J+>g-@pjPeM&PvB^bkM)+(S^!DXi-O4tkw^', 28: 'c-qU!AszhBDat1q<mTj)Zc`>TG|dGAAPr^%sktx_yqe%Nl3qeKAzMkbCYW0w6tS8Rx^qZ(9w~l81Vj#LeuCHn336gI(Jw{NP}Be1Op-x50D-rR)&', 29: 'c-p;^OAde_3`CD>NQRJjpPm(i{Y=$WT~I@+bzY|sfO<@vqZ}Qh?$mxmvI3SReQM2Lt)P$!<JX;hDfH-KklRX1Dm6JLaYzWc#8*IWvMK>ljkHC5gk1<BHp%g#u|aOA6Y?OE6WI9WMCfzm<{YwAKtTI$#2#q&R*vHW_CBH&', 30: 'c-p;^;R?VY2!tPZ1V*s;xo2$<=Q5mxjLjdG(WlpuNItrpEge-_eo}b}0VA`}j1gQN#6u6wmb%|Viw*}#Fp15kx(Vs{NS?(E#0LlRtVBNvtCe^CU<5Bgti#w^{^O7M8tS#A<G27{MU<}'}
ORIG_HASHES = {'OPTION.ICV': '419ee646794c5434897763f84c8ee5b9d33bcdbedb76f750b0fbc4dca4ddaa6e', 'OPTMENU.ICV': 'f2ffe8885e4e99403d8d093086f178e84568577e4a114844c7262627592957d6', 'TANK.EXE': '2a0a2693c6432342874fe97aea83205abb153a2b79ae617cedb3421f8a1165f6', 'TANK.PAL': '0fc9055355100da1e11cb9276642da0da6067e46ce0b680cb79c4832475cfe52'}
# Filled in by the generator after a verified scratch run; empty = unknown.
PATCHED_HASHES = {'any': {'OPTION.ICV': '66a1260ba83edd70604d15ee870885f2df6d1098735600ff3d179c84d77f368b', 'OPTMENU.ICV': '4ad30bd61422f7da6c285a59b3cb8e8af27e571e4ccd65ea96ac5ee3f9083cf4'}, 'wasd': {'TANK.EXE': '15685deea48029a554adec3eb71923b02293361adb3c46da80d06a1e59a947d3'}, 'clockwise': {'TANK.EXE': '9dc3633a6671f6b426b419ff39d082ffc237487e8a8718f7428a547afa58b258'}, 'numpad': {'TANK.EXE': 'b43a7f4f44166ffd2f105170de09f85dd9b6eae3bde87789945a3541e1e85f78'}, 'original': {'TANK.EXE': '2a0a2693c6432342874fe97aea83205abb153a2b79ae617cedb3421f8a1165f6'}}

BUTTONS = {26: 'FACTION', 27: 'PASSWORD', 28: 'EXIT', 29: 'GERMAN', 30: 'ALLIES'}
FACE = 108
TEXT_INDICES = {0, 82, 155, 156, 157, 158, 159}
# OPTMENU clean frames: frame -> [(button_block, x, y), ...]
MENU_RECTS = {
    0: [(26, 9, 7), (27, 9, 29), (28, 9, 51)],
    1: [(30, 17, 48), (29, 84, 48)],
    3: [(26, 31, 7), (27, 32, 29), (28, 31, 51)],
    8: [(26, 49, 7), (27, 50, 29), (28, 49, 51)],
    12: [(30, 16, 48), (29, 83, 48)],
}
# Crossfade frames: frame -> (endpoint_a, endpoint_b, alpha_of_a)
FADES = {4: (3, 7, 0.772), 5: (3, 7, 0.503), 6: (3, 7, 0.229),
         9: (8, 12, 0.774), 10: (8, 12, 0.512), 11: (8, 12, 0.215)}

# --- ICV/GDV codec (GIF-style LZW, min code 8, chunked sub-blocks) ---
CLEAR, EOI = 256, 257


def unchunk(b, off=0):
    out, i = bytearray(), off
    while i < len(b):
        n = b[i]
        i += 1
        if n == 0:
            break
        out += b[i:i + n]
        i += n
    return bytes(out), i


def chunk(data):
    out = bytearray()
    for i in range(0, len(data), 252):
        part = data[i:i + 252]
        out.append(len(part))
        out += part
    out.append(0)
    return bytes(out)


def lzw_decode(data, expected=None):
    bitpos = 0

    def read(width):
        nonlocal bitpos
        if bitpos // 8 >= len(data):
            raise ValueError('LZW stream overrun')
        byte, bit = bitpos // 8, bitpos % 8
        v = int.from_bytes(data[byte:byte + 3].ljust(3, b'\0'), 'little') >> bit
        bitpos += width
        return v & ((1 << width) - 1)

    out = bytearray()
    table = {i: bytes([i]) for i in range(256)}
    next_code, width, prev = 258, 9, None
    while True:
        code = read(width)
        if code == CLEAR:
            table = {i: bytes([i]) for i in range(256)}
            next_code, width, prev = 258, 9, None
            continue
        if code == EOI:
            break
        if prev is None:
            entry = table[code]
            out += entry
            prev = entry
            continue
        if code in table:
            entry = table[code]
        elif code == next_code:
            entry = prev + prev[:1]
        else:
            raise ValueError(f'bad LZW code {code}')
        out += entry
        if next_code < 4096:
            table[next_code] = prev + entry[:1]
            next_code += 1
            if next_code >= (1 << width) and width < 12:
                width += 1
        prev = entry
        if expected is not None and len(out) >= expected:
            break
    return bytes(out)


def lzw_encode(data):
    table = {bytes([i]): i for i in range(256)}
    next_code = 258
    dec_next, dec_width, dec_first = 258, 9, True
    codes = []

    def emit(code):
        nonlocal dec_next, dec_width, dec_first
        codes.append((code, dec_width))
        if code == CLEAR:
            dec_next, dec_width, dec_first = 258, 9, True
            return
        if dec_first:
            dec_first = False
            return
        if dec_next < 4096:
            dec_next += 1
            if dec_next >= (1 << dec_width) and dec_width < 12:
                dec_width += 1

    emit(CLEAR)
    w = data[:1]
    for byte in data[1:]:
        c = bytes([byte])
        if w + c in table:
            w = w + c
            continue
        emit(table[w])
        if next_code < 4096:
            table[w + c] = next_code
            next_code += 1
        else:
            emit(CLEAR)
            table = {bytes([i]): i for i in range(256)}
            next_code = 258
        w = c
    if w:
        emit(table[w])
    emit(EOI)
    out, acc, accbits = bytearray(), 0, 0
    for code, width in codes:
        acc |= code << accbits
        accbits += width
        while accbits >= 8:
            out.append(acc & 0xFF)
            acc >>= 8
            accbits -= 8
    if accbits:
        out.append(acc & 0xFF)
    return bytes(out)


def decode_block(b):
    w, h = struct.unpack_from('<HH', b, 0)
    stream, _ = unchunk(b, 4)
    px = lzw_decode(stream, expected=w * h)
    assert len(px) == w * h
    return w, h, px


def encode_block(w, h, px):
    return struct.pack('<HH', w, h) + chunk(lzw_encode(px))


def read_directory(data):
    return [(i, *struct.unpack_from('<II', data, i * 8))
            for i in range(64) if struct.unpack_from('<I', data, i * 8 + 4)[0]]


def rebuild(original, replacements):
    blocks = {i: replacements.get(i, original[o:o + l])
              for i, o, l in read_directory(original)}
    out = bytearray(0x200)
    for i in sorted(blocks):
        struct.pack_into('<II', out, i * 8, len(out), len(blocks[i]))
        out += blocks[i]
    return bytes(out)


def sprite_for(block):
    return zlib.decompress(base64.b85decode(SPRITES[block]))


def patch_option(data):
    ents = {i: (o, l) for i, o, l in read_directory(data)}
    repl = {}
    for block in BUTTONS:
        o, l = ents[block]
        w, h, px = decode_block(data[o:o + l])
        assert (w, h) == (53, 17), (block, w, h)
        repl[block] = encode_block(w, h, sprite_for(block))
    return rebuild(data, repl)


def patch_optmenu(data, palette):
    ents = {i: (o, l) for i, o, l in read_directory(data)}
    frames = {}
    for i, (o, l) in ents.items():
        frames[i] = decode_block(data[o:o + l])
    patched = {}
    for fi, rects in MENU_RECTS.items():
        w, h, px = frames[fi]
        out = bytearray(px)
        for block, rx, ry in rects:
            sprite = sprite_for(block)
            for y in range(17):
                for x in range(53):
                    out[(ry + y) * w + rx + x] = sprite[y * 53 + x]
        patched[fi] = (w, h, bytes(out))
    pal_rgb = [tuple(min(255, palette[i * 3 + k] * 4) for k in range(3))
               for i in range(256)]

    def nearest(r, g, b):
        return min(range(256),
                   key=lambda i: (pal_rgb[i][0] - r) ** 2 +
                                 (pal_rgb[i][1] - g) ** 2 +
                                 (pal_rgb[i][2] - b) ** 2)

    cache = {}
    for fi, (a, b, alpha) in FADES.items():
        w, h, _ = frames[fi]
        pa = patched.get(a, frames[a])[2]
        pb = patched.get(b, frames[b])[2]
        out = bytearray(w * h)
        for i in range(w * h):
            key = (pa[i], pb[i])
            if key not in cache:
                ra, ga, ba = pal_rgb[pa[i]]
                rb, gb, bb = pal_rgb[pb[i]]
                cache[key] = nearest(alpha * ra + (1 - alpha) * rb,
                                     alpha * ga + (1 - alpha) * gb,
                                     alpha * ba + (1 - alpha) * bb)
            out[i] = cache[key]
        patched[fi] = (w, h, bytes(out))
    repl = {i: encode_block(w, h, px) for i, (w, h, px) in patched.items()}
    return rebuild(data, repl)


# Movement poll in TANK.EXE (image offset 0x87e, file offset +0xf0):
# eight `cmp byte [toggle+scancode],0` checks, two keys per direction.
# Direction 1..4 -> heading 0..3 -> screen SE, SW, NW, NE.
POLL_FILE_OFFSETS = [0x87e + 0xf0 + 2, 0x885 + 0xf0 + 2, 0x890 + 0xf0 + 2,
                     0x897 + 0xf0 + 2, 0x8a2 + 0xf0 + 2, 0x8a9 + 0xf0 + 2,
                     0x8b4 + 0xf0 + 2, 0x8bb + 0xf0 + 2]
TOGGLE = 0x4558
KEY = {'esc': 0x01, 'w': 0x11, 'a': 0x1e, 's': 0x1f, 'd': 0x20,
       'home': 0x47, 'up': 0x48, 'pgup': 0x49, 'left': 0x4b,
       'right': 0x4d, 'end': 0x4f, 'down': 0x50, 'pgdn': 0x51}
# dir1 SE, dir2 SW, dir3 NW, dir4 NE; two keys each, in poll order.
CONTROL_MODES = {
    'original': [('pgdn', 'right'), ('end', 'down'),
                 ('home', 'left'), ('pgup', 'up')],
    'wasd': [('down', 's'), ('left', 'a'), ('up', 'w'), ('right', 'd')],
    'clockwise': [('right', 'd'), ('down', 's'), ('left', 'a'), ('up', 'w')],
    'numpad': [('down', 'pgdn'), ('left', 'end'),
               ('up', 'home'), ('right', 'pgup')],
}


def patch_tank(data, mode):
    out = bytearray(data)
    pairs = [k for pair in CONTROL_MODES[mode] for k in pair]
    for off, key in zip(POLL_FILE_OFFSETS, pairs):
        struct.pack_into('<H', out, off, TOGGLE + KEY[key])
    return bytes(out)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def process(game_dir, name, make_new, mode_key):
    path = os.path.join(game_dir, name)
    data = open(path, 'rb').read()
    digest = sha(data)
    patched_hash = PATCHED_HASHES.get(mode_key, {}).get(name)
    if patched_hash and digest == patched_hash:
        print(f'{name}: already patched, skipped')
        return
    if digest != ORIG_HASHES[name]:
        # Maybe patched with a different control mode: allow re-patching
        # TANK.EXE from any known mode by restoring poll bytes first.
        known = {h.get(name) for h in PATCHED_HASHES.values()}
        if name == 'TANK.EXE' and digest in known:
            data = patch_tank(data, 'original')
        else:
            raise SystemExit(f'{name}: hash {digest} matches neither the '
                             f'known original nor a known patched version; '
                             f'refusing to patch')
    new = make_new(data)
    if new == data:
        print(f'{name}: unchanged')
        return
    tmp = path + '.tmp-patch'
    with open(tmp, 'wb') as f:
        f.write(new)
    os.replace(tmp, path)
    print(f'{name}: patched ({len(data)} -> {len(new)} bytes, '
          f'sha256 {sha(new)[:12]}...)')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('game_dir')
    ap.add_argument('--controls', default='wasd',
                    choices=sorted(CONTROL_MODES))
    args = ap.parse_args()
    pal_path = os.path.join(args.game_dir, 'TANK.PAL')
    palette = open(pal_path, 'rb').read()
    if sha(palette) != ORIG_HASHES['TANK.PAL']:
        raise SystemExit('TANK.PAL: unexpected hash; refusing to patch')
    process(args.game_dir, 'OPTION.ICV', patch_option, 'any')
    process(args.game_dir, 'OPTMENU.ICV',
            lambda d: patch_optmenu(d, palette), 'any')
    process(args.game_dir, 'TANK.EXE',
            lambda d: patch_tank(d, args.controls), args.controls)
    print('Done. FAME.LST and all other files untouched.')


if __name__ == '__main__':
    main()
