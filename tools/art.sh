#!/usr/bin/env bash
# Draws the game's pictures in Blender, without a window: tools/art.sh <name>... runs art/<name>.py and
# writes assets/sprites/<name>.webp and .json. No name: all of them. Set BLENDER to use a different Blender.
cd "$(dirname "$0")/.."
BLENDER="${BLENDER:-$HOME/tools/blender/blender-5.3.1-windows-x64/blender.exe}"
[ $# -eq 0 ] && set -- $(cd art && ls *.py | grep -vE '^(kit|critter).py$' | sed 's/\.py$//')
mkdir -p shots assets/sprites
for name in "$@"; do
  log=shots/art_$name.log
  "$BLENDER" --background --factory-startup --python-exit-code 1 --python "art/$name.py" -- "assets/sprites/$name" > "$log" 2>&1 \
    || { tail -20 "$log"; exit 1; }
  grep '^SHEET' "$log" || { tail -20 "$log"; exit 1; }
done
