#!/usr/bin/env python3
"""Build the playable HTML beside the remake-prototype source folder.
Inline all asset PNGs as data
URIs (window.BE_ASSETS, used by js/main.js loader) + data/logic/main
scripts. No external references; opens from file://."""
import base64
import json
import os
import sys
from datetime import datetime, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..'))
PACKAGE_DIR = os.path.dirname(ROOT)
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(PACKAGE_DIR, 'BattleEurope.html')

assets = {}
adir = os.path.join(ROOT, 'assets')
for name in sorted(os.listdir(adir)):
    if name.endswith('.png'):
        with open(os.path.join(adir, name), 'rb') as f:
            assets[name] = ('data:image/png;base64,' +
                            base64.b64encode(f.read()).decode())

def read(*parts):
    with open(os.path.join(ROOT, *parts)) as f:
        return f.read()

html = read('index.html')
build = datetime.now(timezone.utc).isoformat(timespec='seconds')
html = html.replace(
    '<script src="assets/data.js"></script>',
    '<script>window.BE_BUILD = ' + json.dumps(build) + ';\n'
    'window.BE_ASSETS = ' + json.dumps(assets) + ';</script>\n'
    '<script>\n' + read('assets', 'data.js') + '\n</script>')
for name in ('input.js', 'logic.js', 'debuglog.js', 'main.js'):
    html = html.replace(f'<script src="js/{name}"></script>',
                        '<script>\n' + read('js', name) + '\n</script>')
assert 'src="assets/' not in html and 'src="js/' not in html
os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
with open(OUT, 'w') as f:
    f.write(html)
print(f'{OUT}: {len(html)} bytes, {len(assets)} assets inlined')
