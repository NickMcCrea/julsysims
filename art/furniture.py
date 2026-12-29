# Everything you can buy. Footprints must match src/catalog.js. A two-tile piece is two long across X.
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from kit import *

start(); S = Sheet()
only = os.environ.get('ONLY')


def item(name, **kw):
    g = group(name)
    if not only or name in only.split(','): S.turns(name, g, shadow=True, **kw)


def legs(x, y, h, colour='wood_d', r=0.04):
    for sx in (-1, 1):
        for sy in (-1, 1): cyl(r, h, (sx * x, sy * y, h / 2), colour, r2=r * 1.25)


# bed: one wide, two long, the pillow end at the back
box((0.86, 1.8, 0.2), (0, 0, 0.2), 'wood')
box((0.94, 0.1, 0.78), (0, 0.9, 0.39), 'wood_l', 0.05); ball(0.09, (0, 0.85, 0.62), 'pink', (1, 0.4, 1))
box((0.94, 0.09, 0.4), (0, -0.91, 0.2), 'wood_l', 0.04)
box((0.82, 1.7, 0.18), (0, 0, 0.36), 'white', 0.08)
box((0.88, 1.12, 0.17), (0, -0.28, 0.4), 'pink', 0.08); box((0.89, 0.2, 0.19), (0, 0.24, 0.41), 'pink_l', 0.08)
box((0.6, 0.36, 0.15), (0, 0.6, 0.5), 'cream', 0.07)
item('bed', res=440)

# fridge
box((0.78, 0.7, 1.36), (0, 0.04, 0.72), 'mint', 0.12, rough=0.35)
box((0.72, 0.05, 0.4), (0, -0.32, 1.13), '#b6ead8', 0.03, rough=0.35); box((0.72, 0.05, 0.78), (0, -0.32, 0.5), '#b6ead8', 0.03, rough=0.35)
box((0.05, 0.06, 0.2), (-0.27, -0.37, 1.08), 'white', 0.02); box((0.05, 0.06, 0.3), (-0.27, -0.37, 0.68), 'white', 0.02)
ball(0.045, (0.12, -0.35, 1.18), 'rose', (1, 0.4, 1)); ball(0.045, (0.2, -0.35, 1.12), 'yellow', (1, 0.4, 1))
item('fridge')

# stove
box((0.84, 0.74, 0.74), (0, 0.02, 0.4), 'cream', 0.06); box((0.88, 0.78, 0.07), (0, 0.02, 0.8), 'grey_d', 0.03, rough=0.3)
box((0.6, 0.05, 0.34), (0, -0.36, 0.34), 'ink', 0.04, rough=0.2); box((0.6, 0.06, 0.04), (0, -0.39, 0.57), 'white', 0.02)
for i, c in enumerate(('rose', 'yellow', 'teal')): cyl(0.04, 0.05, (-0.2 + i * 0.2, -0.37, 0.69), c, rot=(90, 0, 0))
for x in (-0.21, 0.21): cyl(0.14, 0.03, (x, 0.04, 0.845), 'ink')
cyl(0.15, 0.17, (0.21, 0.04, 0.94), 'rose', rough=0.3); cyl(0.155, 0.03, (0.21, 0.04, 1.04), '#f08a98'); ball(0.035, (0.21, 0.04, 1.075), 'wood_d')
item('stove')

# table
cyl(0.42, 0.07, (0, 0, 0.56), 'wood_l', bevel=0.03); cyl(0.07, 0.5, (0, 0, 0.29), 'wood'); cyl(0.24, 0.06, (0, 0, 0.04), 'wood')
cyl(0.08, 0.13, (0, 0, 0.66), 'blue_l', r2=0.06)
for a in range(5):
    x, y = 0.075 * math.cos(a * 1.256), 0.075 * math.sin(a * 1.256)
    ball(0.055, (x, y, 0.81 + 0.02 * (a % 2)), ('pink', 'yellow', 'white')[a % 3])
item('table')

# chair
legs(0.2, 0.2, 0.3); box((0.54, 0.54, 0.08), (0, 0, 0.33), 'wood_l', 0.04); box((0.46, 0.46, 0.08), (0, -0.01, 0.39), 'yellow', 0.04)
for x in (-0.21, 0.21): cyl(0.035, 0.5, (x, 0.23, 0.58), 'wood_d')
box((0.54, 0.07, 0.3), (0, 0.23, 0.74), 'wood_l', 0.035)
item('chair')

# sofa: two wide
box((1.7, 0.74, 0.26), (0, 0.04, 0.23), 'blue', 0.1); box((1.7, 0.24, 0.66), (0, 0.32, 0.44), 'blue', 0.12)
for x in (-0.82, 0.82): box((0.22, 0.8, 0.46), (x, 0.02, 0.32), 'blue', 0.1)
for x in (-0.36, 0.36): box((0.7, 0.54, 0.16), (x, -0.06, 0.38), '#8cc6f4', 0.07)
box((0.32, 0.12, 0.3), (-0.5, 0.12, 0.58), 'yellow', 0.06, rot=(-16, 0, 12)); legs(0.74, 0.3, 0.12)
item('sofa', res=440)

# telly on a little stand
box((0.86, 0.44, 0.34), (0, 0.1, 0.24), 'wood', 0.05); legs(0.34, 0.12, 0.08)
box((0.74, 0.34, 0.54), (0, 0.1, 0.72), 'orange', 0.09); box((0.52, 0.04, 0.4), (-0.07, -0.08, 0.72), '#bfeaf5', 0.05, rough=0.15, glow=0.35)
for z in (0.8, 0.66): cyl(0.035, 0.04, (0.28, -0.08, z), 'cream', rot=(90, 0, 0))
for s in (-1, 1): cyl(0.012, 0.32, (s * 0.09, 0.1, 1.12), 'grey_d', rot=(0, s * 30, 0)); ball(0.03, (s * 0.17, 0.1, 1.26), 'rose')
item('tv')

# bath: two wide
box((1.72, 0.8, 0.42), (0, 0, 0.32), 'white', 0.2, rough=0.25); box((1.8, 0.88, 0.08), (0, 0, 0.53), 'white', 0.04, rough=0.25)
box((1.54, 0.64, 0.04), (0, 0, 0.56), 'blue_l', 0.02, rough=0.1)
for x, y, r in ((-0.5, 0.1, 0.12), (-0.36, -0.1, 0.09), (0.3, 0.16, 0.1), (0.48, -0.06, 0.13), (-0.62, -0.08, 0.08)): ball(r, (x, y, 0.58), 'white', (1, 1, 0.6))
for x in (-0.66, 0.66):
    for y in (-0.26, 0.26): ball(0.08, (x, y, 0.07), 'honey', rough=0.3)
cyl(0.03, 0.3, (0.8, 0, 0.7), 'honey', rough=0.3); cyl(0.03, 0.2, (0.72, 0, 0.84), 'honey', rot=(0, 90, 0), rough=0.3)
ball(0.07, (0.1, -0.12, 0.62), 'yellow'); ball(0.045, (0.1, -0.16, 0.71), 'yellow'); cyl(0.02, 0.04, (0.1, -0.21, 0.71), 'orange', r2=0.005, rot=(90, 0, 0))
item('bath', res=440)

# loo
cyl(0.17, 0.3, (0, -0.04, 0.16), 'white', r2=0.2, rough=0.25); ball(0.27, (0, -0.08, 0.34), 'white', (0.9, 1.05, 0.5), rough=0.25)
ring(0.18, 0.05, (0, -0.1, 0.44), 'pink_l', squash=(0.95, 1.1, 0.7)); box((0.52, 0.22, 0.44), (0, 0.27, 0.62), 'white', 0.07, rough=0.25)
box((0.56, 0.26, 0.06), (0, 0.27, 0.85), 'pink_l', 0.03); ball(0.035, (0, 0.27, 0.9), 'honey')
box((0.2, 0.16, 0.44), (0, 0.24, 0.24), 'white', 0.04, rough=0.25)
item('loo')

# bookshelf
box((0.88, 0.36, 1.36), (0, 0.26, 0.7), 'wood', 0.04); box((0.94, 0.42, 0.07), (0, 0.26, 1.39), 'wood_l', 0.03)
cols = ('rose', 'yellow', 'teal', 'lilac', 'blue', 'orange', 'green', 'pink'); k = 0
for z in (0.14, 0.55, 0.96):
    box((0.76, 0.04, 0.36), (0, 0.07, z + 0.18), 'wood_d', 0.01); box((0.82, 0.2, 0.05), (0, 0.06, z), 'wood_l', 0.015)
    x = -0.33
    while x < 0.3:
        w = 0.07 + 0.025 * (k * 7 % 3); h = 0.22 + 0.03 * (k * 5 % 4)
        if k % 8 == 5: ball(0.07, (x + 0.05, 0.03, z + 0.09), 'pink_l'); x += 0.16
        else: box((w, 0.14, h), (x + w / 2, 0.05, z + 0.03 + h / 2), cols[k % 8], 0.012); x += w + 0.008
        k += 1
item('bookshelf')

# lamp
cyl(0.17, 0.05, (0, 0, 0.03), 'wood_d'); cyl(0.025, 1.0, (0, 0, 0.52), 'wood'); cyl(0.27, 0.32, (0, 0, 1.14), '#ffe3a0', r2=0.17, glow=0.35)
ball(0.035, (0, 0, 1.33), 'wood_d')
item('lamp')

# plant
cyl(0.16, 0.28, (0, 0, 0.15), 'orange', r2=0.21); cyl(0.225, 0.06, (0, 0, 0.29), '#ffab6b'); cyl(0.19, 0.02, (0, 0, 0.325), 'soil')
for i in range(11): leaf((0, 0, 0.3), 0.62 - 0.02 * i, 0.2, ('green', 'green_d', 'green_l')[i % 3], turn=i * 137, tilt=48 + 3.2 * i)
item('plant')

# rug: two by two, flat
cyl(0.92, 0.03, (0, 0, 0.015), 'cream', verts=72, bevel=0.012); cyl(0.76, 0.034, (0, 0, 0.02), 'pink', verts=72, bevel=0.01)
cyl(0.52, 0.038, (0, 0, 0.024), 'cream', verts=72, bevel=0.01); cyl(0.28, 0.042, (0, 0, 0.028), 'yellow', verts=72, bevel=0.01)
g = group('rug')
if not only: S.add('rug', g, height=0)

# toy box: a ball pit's worth of fun in one tile
box((0.76, 0.6, 0.4), (0, 0, 0.22), 'lilac', 0.06); box((0.64, 0.48, 0.04), (0, 0, 0.42), 'purple', 0.02)
for x, y, c in ((-0.2, 0.08, 'red'), (0.02, -0.08, 'yellow'), (0.22, 0.06, 'teal')): ball(0.13, (x, y, 0.48), c, rough=0.35)
ball(0.09, (0, -0.31, 0.24), 'yellow', (1, 0.3, 1))
item('toybox')

S.save()
