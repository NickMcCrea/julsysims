# Walls, doors, windows, floors and fences. Each sits on a tile edge: name/0 runs along map x, name/1 along
# map y. A post fills every corner. "low" pieces are the cut-away walls you see over.
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from kit import *

start(); S = Sheet()
H, LOW, T, L = 1.55, 0.2, 0.12, 0.89          # wall height, cut-away height, thickness, length between posts


def edge(name): S.turns(name, group(name), n=2, res=460)


def cap(w, z, x=0): box((w, T + 0.03, 0.05), (x, 0, z), 'wood_l', 0.015)
def skirt(w, x=0): box((w, T + 0.03, 0.1), (x, 0, 0.05), 'wood_l', 0.012)
def slab(w, z0, z1, x=0): box((w, T, z1 - z0), (x, 0, (z0 + z1) / 2), 'cream', 0.004)


slab(L, 0, H); skirt(L); cap(L, H); edge('wall')
slab(L, 0, LOW); skirt(L); cap(L, LOW); edge('wall_low')

slab(L, 0, 0.55); slab(L, 1.25, H); skirt(L); cap(L, H)
for s in (-1, 1): slab(0.12, 0.55, 1.25, s * (L / 2 - 0.06)); box((0.06, T + 0.05, 0.74), (s * 0.31, 0, 0.9), 'white', 0.015)
box((0.6, 0.02, 0.7), (0, 0, 0.9), '#c9ecfb', 0, rough=0.1, glow=0.15)
for z in (0.55, 0.9, 1.25): box((0.66, T + 0.05, 0.05), (0, 0, z), 'white', 0.015)
box((0.04, T + 0.03, 0.7), (0, 0, 0.9), 'white', 0.01); box((0.74, T + 0.12, 0.05), (0, 0, 0.53), 'wood_l', 0.02)
edge('window')

slab(L, 1.33, H); cap(L, H)
for s in (-1, 1): slab(0.1, 0, 1.33, s * (L / 2 - 0.05)); box((0.08, T + 0.07, 1.34), (s * 0.34, 0, 0.67), 'rose', 0.02)
box((0.76, T + 0.07, 0.09), (0, 0, 1.33), 'rose', 0.02); ball(0.05, (0, -0.09, 1.34), 'yellow', (1, 0.5, 1)); ball(0.05, (0, 0.09, 1.34), 'yellow', (1, 0.5, 1))
edge('door')
for s in (-1, 1): slab(0.1, 0, LOW, s * (L / 2 - 0.05)); box((0.08, T + 0.07, LOW + 0.03), (s * 0.34, 0, LOW / 2), 'rose', 0.02)
edge('door_low')

for n, h in (('post', H), ('post_low', LOW)):
    box((T, T, h), (0, 0, h / 2), 'cream', 0.004); box((T + 0.03, T + 0.03, 0.1), (0, 0, 0.05), 'wood_l', 0.012)
    box((T + 0.03, T + 0.03, 0.05), (0, 0, h), 'wood_l', 0.012); S.add(n, group(n))

# picket fence
for i in range(4):
    x = -0.375 + i * 0.25
    box((0.13, 0.04, 0.42), (x, 0, 0.25), 'white', 0.02); cyl(0.065, 0.04, (x, 0, 0.46), 'white', rot=(90, 0, 0))
for z in (0.16, 0.36): box((1.0, 0.035, 0.05), (0, 0.03, z), 'cream', 0.01)
edge('fence')

# Pieces of one wall must meet, not overlap: two faces in the same place come out as black specks.

# floors: only the top shows, a hair bigger than the tile so no line shows between two
F = 1.012
box((F, F, 0.02), (0, 0, -0.012), 'wood_d', 0)
for i in range(4):
    y = -0.375 + i * 0.25; cut = (-0.2, 0.25, -0.05, 0.12)[i]
    for a, b in ((-F / 2, cut), (cut, F / 2)):
        box((b - a - 0.012, 0.238, 0.02), ((a + b) / 2, y, -0.008), ('wood', '#dfa566', '#d4945a', '#e2ab6e')[(i * 2 + (a > -0.4)) % 4], 0.004)
S.turns('floor_wood', group(), n=2, height=0)
box((F, F, 0.02), (0, 0, -0.012), '#cfe3ea', 0)
for i in range(4): box((0.485, 0.485, 0.02), (-0.25 + 0.5 * (i % 2), -0.25 + 0.5 * (i // 2), -0.008), 'white' if i in (0, 3) else 'blue_l', 0.006, rough=0.3)
S.turns('floor_tile', group(), n=2, height=0)
box((F, F, 0.02), (0, 0, -0.01), 'pink_l', 0)
for i in range(4): ball(0.05, (-0.25 + 0.5 * (i % 2), -0.25 + 0.5 * (i // 2), -0.004), 'pink', (1, 1, 0.1))
S.add('floor_carpet/0', group(), height=0)
# stepping stones: the earth under them is painted by the game
for x, y, w, d in ((-0.26, 0.24, 0.42, 0.44), (0.24, 0.28, 0.46, 0.36), (-0.2, -0.24, 0.54, 0.42), (0.3, -0.2, 0.34, 0.48)): box((w, d, 0.05), (x, y, -0.02), 'stone', 0.022)
S.turns('floor_path', group(), n=2, height=0)

S.save()
