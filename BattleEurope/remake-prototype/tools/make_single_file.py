#!/usr/bin/env python3
"""Build the playable HTML beside the remake-prototype source folder.
Inline artwork, audio and scripts so the game opens from file://."""
import base64
import json
import os
import sys
from datetime import datetime, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..'))
PACKAGE_DIR = os.path.dirname(ROOT)
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(PACKAGE_DIR, 'BattleEurope.html')

adir = os.path.join(ROOT, 'assets')
assets = {}
for directory, prefix, types in (
    (adir, '', {'.png': 'image/png', '.webp': 'image/webp'}),
    (os.path.join(adir, 'neon'), 'neon/', {'.png': 'image/png'}),
    (os.path.join(adir, 'audio'), 'audio/', {'.mp3': 'audio/mpeg', '.wav': 'audio/wav'}),
):
    for name in sorted(os.listdir(directory)):
        mime = types.get(os.path.splitext(name)[1])
        if mime:
            with open(os.path.join(directory, name), 'rb') as f:
                assets[prefix + name] = f'data:{mime};base64,' + base64.b64encode(f.read()).decode()

def read(*parts):
    with open(os.path.join(ROOT, *parts)) as f:
        return f.read()

html = read('index.html')
epoch = os.environ.get('SOURCE_DATE_EPOCH')
build_time = datetime.fromtimestamp(int(epoch), timezone.utc) if epoch else datetime.now(timezone.utc)
build = build_time.isoformat(timespec='seconds')
html = html.replace(
    '<script src="assets/data.js"></script>',
    '<script>window.BE_BUILD = ' + json.dumps(build) + ';\n'
    'window.BE_ASSETS = ' + json.dumps(assets) + ';</script>\n'
    '<script>\n' + read('assets', 'data.js') + '\n</script>')
html = html.replace('<script src="assets/tank-arena-hd.js"></script>',
                    '<script>\n' + read('assets', 'tank-arena-hd.js') + '\n</script>')
for name in ('input.js', 'logic.js', 'debuglog.js', 'audio.js', 'neon.js', 'main.js'):
    html = html.replace(f'<script src="js/{name}"></script>',
                        '<script>\n' + read('js', name) + '\n</script>')
assert 'src="assets/' not in html and 'src="js/' not in html
outputs = [OUT]
if len(sys.argv) == 1:
    pages = os.path.normpath(os.path.join(PACKAGE_DIR, '..', 'docs'))
    os.makedirs(pages, exist_ok=True)
    with open(os.path.join(pages, '.nojekyll'), 'w'):
        pass
    outputs.append(os.path.join(pages, 'index.html'))
for output in outputs:
    os.makedirs(os.path.dirname(os.path.abspath(output)), exist_ok=True)
    with open(output, 'w', encoding='utf-8') as f:
        f.write(html)
    print(f'{output}: {len(html.encode("utf-8"))} bytes, {len(assets)} assets inlined')
