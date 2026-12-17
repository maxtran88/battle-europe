#!/bin/bash
# Battle Europe (1993) - install + English patch + fullscreen launch.
# Personal use only. Keeps existing files (unzip -n) so FAME.LST high
# scores survive reinstalls; the patch itself never touches FAME.LST.
set -e
cd "$(dirname "$0")"

GAME_DIR="$HOME/Games/BattleEurope"
CONF="$HOME/Games/battle-europe.conf"
CONTROLS="${CONTROLS:-wasd}"   # wasd | clockwise | numpad | original

if ! command -v dosbox-staging >/dev/null 2>&1; then
  echo "Installing DOSBox Staging via Homebrew..."
  brew install dosbox-staging
fi

mkdir -p "$GAME_DIR"
unzip -n -q battle-europe.zip -d "$GAME_DIR"

# English translation + movement keys (idempotent, hash-verified).
# Needs apply-english.py next to this script (or in translation/).
PATCH=""
for candidate in "./apply-english.py" "./translation/apply-english.py"; do
  [ -f "$candidate" ] && PATCH="$candidate" && break
done
if [ -n "$PATCH" ]; then
  python3 "$PATCH" "$GAME_DIR" --controls "$CONTROLS"
else
  echo "WARNING: apply-english.py not found next to installer; game stays unpatched."
fi

cat > "$CONF" <<EOF
[sdl]
fullscreen = on
window_size = 1280x960
output = opengl

[render]
shader = sharp
aspect = on
integer_scaling = vertical

[dosbox]
machine = svga_s3
memsize = 16

[cpu]
core = auto
cputype = auto
cycles = 20000

[mixer]
rate = 44100

[sblaster]
sbtype = sb16
sbbase = 220
irq = 7
dma = 1
hdma = 5

[autoexec]
mount c "$GAME_DIR"
c:
PLAY.BAT
exit
EOF

echo "Battle Europe - controls:"
echo "  Move:    Arrow keys or WASD (isometric diagonals)"
echo "           Up/W = up-left, Right/D = up-right,"
echo "           Down/S = down-right, Left/A = down-left"
echo "  Fire:    Space (Alt also fires)"
echo "  Select:  Enter / Space    Back: Esc"
echo "  Fullscreen toggle: Option+Enter"
exec dosbox-staging --conf "$CONF"
