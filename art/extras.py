# More furniture: what the new rooms want, what the festivals give, and the picnic table they happen at.
# Same rules as furniture.py: footprints must match src/catalog.js, and a two-tile piece is two long across X.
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


# washbasin with a round mirror
cyl(0.1, 0.5, (0, 0.12, 0.25), 'white', r2=0.14, rough=0.25); box((0.66, 0.5, 0.16), (0, 0.08, 0.55), 'white', 0.07, rough=0.25); cyl(0.17, 0.02, (0, 0.02, 0.632), 'blue_l', rough=0.1)
cyl(0.022, 0.14, (0, 0.24, 0.69), 'honey', rough=0.3); cyl(0.018, 0.12, (0, 0.19, 0.76), 'honey', rot=(90, 0, 0), rough=0.3); cyl(0.045, 0.1, (0.24, 0.16, 0.68), 'pink')
box((0.05, 0.05, 0.75), (0, 0.36, 0.95), 'honey', 0.015); cyl(0.27, 0.05, (0, 0.34, 1.2), 'honey', rot=(90, 0, 0)); cyl(0.225, 0.06, (0, 0.335, 1.2), '#c9ecfb', rot=(90, 0, 0), rough=0.08)
item('basin')

# kitchen sink, two wide, with cupboards under and the washing up done
box((1.8, 0.7, 0.68), (0, 0.04, 0.38), 'cream', 0.04); box((1.88, 0.78, 0.07), (0, 0.04, 0.75), 'wood_l', 0.025)
for x in (-0.6, 0, 0.6): box((0.52, 0.04, 0.5), (x, -0.32, 0.38), 'mint', 0.03); ball(0.03, (x + 0.17, -0.36, 0.48), 'honey')
box((0.62, 0.46, 0.05), (-0.36, 0.0, 0.775), 'white', 0.03, rough=0.25); box((0.5, 0.34, 0.03), (-0.36, 0.0, 0.795), 'blue_l', 0.015, rough=0.1)
for i in range(4): ball(0.06, (-0.5 + i * 0.09, -0.02 + 0.05 * (i % 2), 0.81), 'white', (1, 1, 0.7))
cyl(0.025, 0.28, (-0.36, 0.3, 0.92), 'grey', rough=0.2); cyl(0.022, 0.2, (-0.36, 0.21, 1.05), 'grey', rot=(90, 0, 0), rough=0.2)
box((0.5, 0.34, 0.04), (0.5, 0.05, 0.8), 'wood', 0.015)
for i, c in enumerate(('pink', 'yellow', 'teal')): cyl(0.14, 0.025, (0.36 + i * 0.13, 0.06, 0.95), c, rot=(0, 78, 0))
item('sink', res=440)

# wardrobe
box((0.92, 0.6, 1.5), (0, 0.12, 0.8), 'lilac', 0.05); box((1.0, 0.68, 0.08), (0, 0.12, 1.57), 'white', 0.03); legs(0.36, 0.2, 0.08, 'white')
for s in (-1, 1): box((0.4, 0.04, 1.26), (s * 0.215, -0.19, 0.82), '#d6c3f4', 0.03); box((0.28, 0.03, 0.5), (s * 0.215, -0.215, 1.1), 'white', 0.03); ball(0.035, (s * 0.06, -0.24, 0.76), 'honey')
ball(0.07, (0, 0.08, 1.67), 'pink', (1, 0.6, 1))
item('wardrobe', res=440)

# dressing table with a mirror and a little pot of flowers
box((0.88, 0.5, 0.18), (0, 0.12, 0.56), 'pink_l', 0.04); legs(0.36, 0.17, 0.48, 'white'); box((0.34, 0.03, 0.11), (0, -0.14, 0.56), 'white', 0.02); ball(0.026, (0, -0.17, 0.56), 'honey')
for s in (-1, 1): cyl(0.022, 0.55, (s * 0.24, 0.31, 0.9), 'white')
ball(0.3, (0, 0.32, 1.02), 'white', (0.92, 0.12, 1.1)); ball(0.255, (0, 0.305, 1.02), '#c9ecfb', (0.92, 0.12, 1.1), rough=0.08)
cyl(0.05, 0.1, (0.3, 0.08, 0.7), 'teal', r2=0.06); [ball(0.04, (0.3 + 0.05 * math.cos(i * 1.6), 0.08 + 0.05 * math.sin(i * 1.6), 0.79), ('yellow', 'pink')[i % 2]) for i in range(4)]
cyl(0.04, 0.12, (-0.3, 0.05, 0.71), 'rose', r2=0.025); ball(0.035, (-0.3, 0.05, 0.79), 'honey'); item('dresser')

# upright piano, two wide
box((1.6, 0.46, 1.06), (0, 0.18, 0.6), 'wood_d', 0.05); box((1.68, 0.54, 0.07), (0, 0.18, 1.15), 'wood', 0.03); box((1.6, 0.36, 0.12), (0, -0.16, 0.6), 'wood', 0.03)
box((1.44, 0.25, 0.05), (0, -0.19, 0.675), 'white', 0.01)
for i in range(13): box((0.008, 0.25, 0.052), (-0.66 + i * 0.11, -0.19, 0.677), 'grey', 0)
for i in range(13):
    if i % 7 not in (2, 6): box((0.055, 0.14, 0.05), (-0.605 + i * 0.11 - 0.055, -0.13, 0.71), 'ink', 0.01)
for x in (-0.72, 0.72): box((0.1, 0.14, 0.54), (x, -0.24, 0.27), 'wood_d', 0.03)
box((0.5, 0.03, 0.26), (0, -0.07, 0.92), 'cream', 0.01, rot=(-12, 0, 0))
for z in (0.86, 0.93, 1.0): box((0.4, 0.02, 0.012), (0, -0.095 + (z - 0.86) * 0.2, z), 'grey_d', 0)
cyl(0.05, 0.12, (0.6, 0.18, 1.24), 'blue_l'); [ball(0.05, (0.6 + 0.06 * math.cos(i * 1.3), 0.18 + 0.06 * math.sin(i * 1.3), 1.35), ('red', 'pink')[i % 2]) for i in range(5)]
item('piano', res=440)

# armchair
box((0.78, 0.7, 0.24), (0, 0.04, 0.22), 'green', 0.09); box((0.78, 0.22, 0.68), (0, 0.3, 0.46), 'green', 0.11)
for s in (-1, 1): box((0.2, 0.74, 0.44), (s * 0.36, 0.02, 0.32), 'green', 0.09)
box((0.54, 0.54, 0.15), (0, -0.05, 0.37), 'green_l', 0.07); ball(0.16, (0, 0.14, 0.58), 'rose', (1, 0.5, 1)); legs(0.3, 0.26, 0.1); item('armchair')

# fireplace, two wide
box((1.56, 0.42, 1.0), (0, 0.22, 0.5), '#c9705a', 0.03)
for k in range(8):
    for i in range(7):
        x = -0.68 + i * 0.226 + 0.1 * (k % 2); z = 0.08 + k * 0.118
        if abs(x) < 0.74 and not (abs(x) < 0.45 and z < 0.7): box((0.205, 0.04, 0.1), (x, 0.0, z), ('#c9705a', '#b9604d', '#d58467')[(i * 3 + k) % 3], 0.02)
box((0.8, 0.06, 0.64), (0, 0.0, 0.32), 'black', 0.02); box((1.72, 0.54, 0.1), (0, 0.18, 1.05), 'wood', 0.03); box((1.1, 0.3, 0.05), (0, -0.12, 0.025), 'stone', 0.02)
for x, r in ((-0.12, 20), (0.12, -20)): cyl(0.055, 0.46, (x, -0.06, 0.1), 'wood_d', rot=(0, 90, r))
for x, z, r, c in ((0, 0.27, 0.15, '#ff9a3c'), (-0.14, 0.2, 0.1, '#ff7a3c'), (0.14, 0.21, 0.11, '#ff7a3c'), (0, 0.23, 0.09, '#ffe27a')): ball(r, (x, -0.06 - (0.05 if r < 0.1 else 0), z), c, (0.8, 0.5, 1.4), glow=0.9)
cyl(0.05, 0.16, (-0.6, 0.18, 1.18), 'white'); cyl(0.012, 0.05, (-0.6, 0.18, 1.28), '#ffe27a', glow=0.8); box((0.26, 0.05, 0.22), (0.1, 0.2, 1.21), 'honey', 0.02); box((0.19, 0.055, 0.15), (0.1, 0.195, 1.21), 'blue_l', 0.01); ball(0.09, (0.58, 0.18, 1.17), 'teal', (1, 1, 0.9))
item('fireplace', res=440)

# grandfather clock
box((0.5, 0.38, 0.3), (0, 0.18, 0.16), 'wood_d', 0.03); box((0.38, 0.3, 0.9), (0, 0.18, 0.7), 'wood', 0.03); box((0.52, 0.38, 0.46), (0, 0.18, 1.28), 'wood_d', 0.05); box((0.24, 0.04, 0.6), (0, 0.02, 0.72), 'cream', 0.02)
cyl(0.18, 0.04, (0, -0.02, 1.29), 'white', rot=(90, 0, 0)); box((0.02, 0.02, 0.12), (0, -0.045, 1.33), 'ink', 0.004); box((0.09, 0.02, 0.02), (0.04, -0.045, 1.29), 'ink', 0.004)
cyl(0.012, 0.36, (0.03, -0.01, 0.76), 'honey', rot=(0, 8, 0)); cyl(0.07, 0.03, (0.055, -0.015, 0.56), 'yellow', rot=(90, 0, 0), rough=0.2); ball(0.06, (0, 0.18, 1.55), 'honey'); item('clock', res=440)

# beanbag
ball(0.4, (0, 0, 0.23), 'orange', (1, 1, 0.62)); ball(0.29, (0, 0.14, 0.4), 'orange', (1.1, 0.75, 0.8)); ball(0.05, (0, 0.18, 0.64), 'yellow'); item('beanbag')

# ---------- from the festivals ----------
cyl(0.045, 1.05, (0, 0, 0.52), 'wood_d'); box((0.4, 0.36, 0.36), (0, 0, 1.18), 'blue_l', 0.03)
for s in (-1, 1): box((0.34, 0.5, 0.05), (s * 0.13, 0, 1.42), 'rose', 0.02, rot=(0, s * 38, 0))
cyl(0.075, 0.04, (0, -0.18, 1.2), 'ink', rot=(90, 0, 0)); cyl(0.014, 0.12, (0, -0.22, 1.08), 'wood', rot=(90, 0, 0)); ball(0.07, (0.14, -0.23, 1.13), 'yellow', (1, 1, 0.9)); ball(0.045, (0.14, -0.26, 1.22), 'yellow')
leaves([((random.Random(i).uniform(-0.2, 0.2), -0.02 - 0.1 * (i % 2), 0.03 + 0.05 * (i % 4)), (0, -0.4, 1)) for i in range(40)], 0.11, ('#5fae58', '#8fd272'), 2); [ball(0.045, (-0.16 + i * 0.08, -0.12, 0.2 + 0.04 * (i % 2)), ('pink', 'yellow', 'white')[i % 3]) for i in range(5)]
item('birdhouse', res=440)

# parasol over a little table
cyl(0.16, 0.05, (0, 0, 0.03), 'stone'); cyl(0.028, 1.45, (0, 0, 0.75), 'wood_l'); cyl(0.33, 0.05, (0, 0, 0.5), 'white', bevel=0.02)
for i in range(10): a = i * 36; leaf((0, 0, 1.52), 0.68, 0.42, ('rose', 'white')[i % 2], turn=a, tilt=-16)
cyl(0.62, 0.24, (0, 0, 1.38), 'rose', r2=0.04, verts=10, bevel=0.01); [box((0.4, 0.1, 0.012), (0.34 * math.cos(math.radians(a)), 0.34 * math.sin(math.radians(a)), 1.4), 'white', 0.004, rot=(0, 22, a)) for a in range(18, 360, 72)]
ball(0.05, (0, 0, 1.54), 'yellow'); cyl(0.05, 0.13, (0.16, -0.12, 0.6), 'yellow', r2=0.06, rough=0.15); cyl(0.05, 0.13, (-0.14, -0.1, 0.6), 'orange', r2=0.06, rough=0.15); item('parasol', res=460)

# scarecrow, a cheerful one
cyl(0.04, 1.0, (0, 0.03, 0.5), 'wood_d'); cyl(0.032, 0.95, (0, 0.03, 0.82), 'wood_d', rot=(0, 90, 0)); box((0.42, 0.26, 0.44), (0, 0, 0.72), 'red', 0.09)
for s in (-1, 1):
    box((0.28, 0.18, 0.18), (s * 0.31, 0, 0.82), 'red', 0.07); box((0.05, 0.03, 0.4), (s * 0.11, -0.13, 0.7), 'blue', 0.01)
    for k in range(5): leaf((s * 0.44, 0, 0.82), 0.17, 0.04, 'honey', turn=(0 if s > 0 else 180) + (k - 2) * 22, tilt=(k - 2) * 12)
box((0.4, 0.28, 0.24), (0, 0, 0.5), 'blue', 0.07); box((0.13, 0.02, 0.13), (0.08, -0.145, 0.5), 'yellow', 0.01)
ball(0.2, (0, -0.01, 1.15), 'wood_l'); cyl(0.32, 0.035, (0, 0, 1.27), 'honey', bevel=0.015); cyl(0.19, 0.2, (0, 0, 1.36), 'honey', r2=0.12); cyl(0.185, 0.05, (0, 0, 1.3), 'rose')
for s in (-1, 1): ball(0.028, (s * 0.07, -0.19, 1.17), 'ink'); ball(0.035, (s * 0.12, -0.165, 1.09), 'pink', (1, 0.4, 0.8))
for i in range(5): ball(0.012, (-0.05 + i * 0.025, -0.2, 1.07 + 0.008 * abs(i - 2)), 'ink')
item('scarecrow', res=440)

# snowman, who never melts
ball(0.34, (0, 0, 0.29), '#f4f8ff', (1, 1, 0.92)); ball(0.25, (0, 0, 0.72), '#f4f8ff'); ball(0.19, (0, 0, 1.06), '#f4f8ff'); ring(0.17, 0.05, (0, 0, 0.92), 'red'); box((0.09, 0.05, 0.26), (0.13, -0.2, 0.8), 'red', 0.02, rot=(-8, 0, 8))
cyl(0.03, 0.2, (0, -0.24, 1.06), 'orange', r2=0.005, rot=(90, 0, 0)); [ball(0.026, (s * 0.07, -0.17, 1.12), 'ink') for s in (-1, 1)]; [ball(0.028, (0, -0.245 + 0.02 * abs(i - 1), 0.64 + i * 0.09), 'ink') for i in range(3)]
cyl(0.22, 0.03, (0, 0, 1.21), 'navy'); cyl(0.14, 0.2, (0, 0, 1.31), 'navy'); cyl(0.144, 0.045, (0, 0, 1.25), 'yellow')
for s in (-1, 1): cyl(0.016, 0.36, (s * 0.38, 0, 0.82), 'wood_d', rot=(0, s * 60, 0))
item('snowman', res=440)

# ---------- the picnic table by the pond, bare and laid for a festival. Two by one ----------
for feast in (False, True):
    for i in range(3): box((1.8, 0.17, 0.05), (0, -0.18 + i * 0.18, 0.6), 'wood', 0.015)
    for x in (-0.7, 0.7): [box((0.08, 0.07, 0.66), (x, s * 0.17, 0.3), 'wood_d', 0.015, rot=(s * 24, 0, 0)) for s in (-1, 1)]; box((0.07, 0.6, 0.06), (x, 0, 0.35), 'wood_d', 0.012)
    if feast:
        box((1.84, 0.62, 0.02), (0, 0, 0.635), 'white', 0.008); [box((0.15, 0.625, 0.022), (-0.75 + i * 0.3, 0, 0.636), 'rose', 0.006) for i in range(6)]
        for x in (-0.86, 0.86): cyl(0.022, 1.5, (x, 0.32, 0.75), 'white'); ball(0.04, (x, 0.32, 1.52), 'yellow')
        for i in range(11): t = i / 10; cyl(0.075, 0.012, (-0.8 + 1.6 * t, 0.32, 1.42 - 0.22 * math.sin(math.pi * t)), ('rose', 'yellow', 'teal', 'lilac')[i % 4], r2=0.075, verts=3, rot=(90, 0, 0), bevel=0)
        cyl(0.17, 0.1, (-0.5, 0, 0.7), 'pink_l'); cyl(0.12, 0.09, (-0.5, 0, 0.79), 'white'); ball(0.04, (-0.5, 0, 0.86), 'red'); cyl(0.14, 0.06, (0, 0.05, 0.68), 'teal', r2=0.17)
        for i in range(6): ball(0.055, (0.08 * math.cos(i), 0.05 + 0.08 * math.sin(i), 0.74), ('red', 'orange', 'green_l')[i % 3])
        cyl(0.15, 0.05, (0.46, -0.02, 0.67), 'honey'); cyl(0.13, 0.02, (0.46, -0.02, 0.7), 'orange'); cyl(0.045, 0.14, (0.74, 0.1, 0.71), 'yellow', rough=0.15); cyl(0.045, 0.14, (-0.77, -0.08, 0.71), 'blue_l', rough=0.15)
    item('feast' if feast else 'picnic', res=460)

S.save()
