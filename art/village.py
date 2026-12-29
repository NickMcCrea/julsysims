# The village beyond the garden gate: shop fittings, street furniture, the big pond, and little things to find on the ground.
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from kit import *

start(); S = Sheet()
def item(name, **kw): S.turns(name, group(name), shadow=True, **kw)
def once(name, **kw): S.add(name + '/0', group(name), shadow=True, **kw)


# letterbox on a post; its flag is up when there is post
for post in (False, True):
    cyl(0.05, 0.62, (0, 0, 0.31), 'wood_d'); box((0.36, 0.5, 0.26), (0, 0, 0.72), 'red', 0.06)
    cyl(0.18, 0.5, (0, 0, 0.84), 'red', rot=(90, 0, 0), bevel=0.03); cyl(0.14, 0.03, (0, -0.25, 0.8), '#ffd9d2', rot=(90, 0, 0)); ball(0.025, (0, -0.28, 0.86), 'yellow')
    box((0.03, 0.05, 0.26 if post else 0.05), (0.2, 0.06, 0.95 if post else 0.8), 'yellow', 0.012); box((0.03, 0.15, 0.09), (0.2, 0.02 if post else -0.06, 1.05 if post else 0.8), 'yellow', 0.012)
    if post: box((0.24, 0.05, 0.17), (0, -0.29, 0.79), 'white', 0.012, rot=(-14, 0, 0)); ball(0.028, (0, -0.325, 0.79), 'rose', (1, 0.5, 1))
    item('mailbox_full' if post else 'mailbox')

# shop counter, two long: till, a jar of sweets, a stripy front
box((1.86, 0.62, 0.6), (0, 0, 0.32), 'cream', 0.04); box((1.96, 0.74, 0.07), (0, 0, 0.66), 'wood_l', 0.03)
for i in range(9): box((0.1, 0.03, 0.52), (-0.8 + i * 0.2, -0.315, 0.32), 'teal', 0.012)
box((0.34, 0.3, 0.2), (0.52, 0, 0.8), 'rose', 0.05); box((0.28, 0.05, 0.16), (0.52, 0.08, 0.96), 'rose', 0.03, rot=(-12, 0, 0)); box((0.2, 0.02, 0.09), (0.52, 0.045, 0.97), '#c9ecfb', 0.008, rot=(-12, 0, 0))
cyl(0.13, 0.24, (-0.5, 0, 0.82), '#d8f1fa', rough=0.15); cyl(0.09, 0.06, (-0.5, 0, 0.97), 'rose')
for i in range(8): ball(0.045, (-0.5 + 0.09 * math.cos(i * 2.4), -0.1 + 0.03 * math.sin(i), 0.75 + 0.025 * i), ('pink', 'yellow', 'green', 'lilac')[i % 4])
item('counter', res=440)

# shop shelf with parcels, plants and tins
box((0.88, 0.4, 1.2), (0, 0.24, 0.62), 'teal', 0.04)
for z in (0.12, 0.5, 0.88): box((0.78, 0.05, 0.33), (0, 0.05, z + 0.18), '#3d938c', 0.01); box((0.84, 0.28, 0.05), (0, 0.02, z), 'wood_l', 0.015)
for i, (x, z, c) in enumerate(((-0.26, 0.15, 'pink'), (0.02, 0.15, 'yellow'), (0.27, 0.15, 'blue'), (-0.2, 0.53, 'orange'), (0.2, 0.53, 'lilac'))): box((0.2, 0.18, 0.2), (x, -0.03, z + 0.1), c, 0.03); box((0.205, 0.04, 0.205), (x, -0.03, z + 0.1), 'white', 0.01)
for x, c in ((-0.25, 'red'), (0, 'green_l'), (0.25, 'blue')): cyl(0.08, 0.17, (x, -0.02, 1.0), c); cyl(0.083, 0.06, (x, -0.02, 1.0), 'white')
item('shopshelf')

# signpost outside the shop: a carrot and coin on a board
cyl(0.045, 1.15, (0, 0, 0.58), 'wood_d'); ball(0.07, (0, 0, 1.17), 'yellow'); box((0.74, 0.07, 0.46), (0, -0.05, 0.86), 'wood_l', 0.05); box((0.62, 0.03, 0.34), (0, -0.09, 0.86), 'cream', 0.03)
cyl(0.1, 0.02, (0.14, -0.11, 0.86), 'yellow', rot=(90, 0, 0)); cyl(0.05, 0.2, (-0.14, -0.115, 0.85), 'orange', r2=0.012, rot=(180, 0, 0))
for a in (-20, 0, 20): box((0.025, 0.02, 0.1), (-0.14 + a * 0.0016, -0.115, 0.98), 'green', 0.008, rot=(0, a, 0))
item('shopsign')

# street lantern, bench
cyl(0.12, 0.08, (0, 0, 0.04), 'navy'); cyl(0.035, 1.2, (0, 0, 0.62), 'navy'); cyl(0.12, 0.26, (0, 0, 1.36), '#ffe9a8', r2=0.16, glow=0.5); cyl(0.2, 0.12, (0, 0, 1.55), 'navy', r2=0.03); cyl(0.13, 0.04, (0, 0, 1.22), 'navy')
once('lantern', res=460)
for x in (-0.7, 0.7): box((0.1, 0.5, 0.36), (x, 0.04, 0.18), 'navy', 0.03); box((0.08, 0.07, 0.5), (x, 0.26, 0.55), 'navy', 0.02, rot=(-8, 0, 0))
for y in (-0.16, 0.0, 0.16): box((1.7, 0.13, 0.05), (0, y, 0.38), 'wood', 0.02)
for z in (0.56, 0.72): box((1.7, 0.05, 0.12), (0, 0.24 + (z - 0.56) * 0.14, z), 'wood', 0.02)
item('bench', res=440)

# the big pond, three by two. The water is painted by the game, so here are only the lilies, reeds and stones
for x, y, r in ((-0.8, 0.2, 0.15), (-0.55, 0.32, 0.1), (0.85, -0.1, 0.13)): cyl(r, 0.012, (x, y, 0.078), 'green')
ball(0.065, (-0.8, 0.2, 0.12), 'pink', (1, 1, 0.8)); ball(0.03, (-0.8, 0.2, 0.17), 'yellow')
for i in range(9):
    a = 2.2 + i * 0.13; x, y = 1.32 * math.cos(a), 0.86 * math.sin(a); h = 0.4 + 0.07 * (i % 3); cyl(0.012, h, (x, y, h / 2), 'green_d')
    if i % 2: cyl(0.03, 0.13, (x, y, h), 'wood_d', bevel=0.02)
for i in range(7): a = i * 0.9 + 0.3; ball(0.09 + 0.02 * (i % 3), (1.45 * math.cos(a), 0.9 * math.sin(a), 0.05), ('grey', 'stone')[i % 2], (1.2, 1, 0.7))
item('bigpond', res=560)

# odds and ends that make it lived in
def stones(R, h, n, at=(0, 0, 0)):
    for k in range(2):
        for i in range(n): a = (i + k * 0.5) * 6.283 / n; box((6.283 * R / n * 0.94, 0.16, h * 0.47), (at[0] + R * math.cos(a), at[1] + R * math.sin(a), h * (0.25 + 0.5 * k)), ('stone', 'grey', '#cbbfae')[(i + k) % 3], 0.035, rot=(0, 0, math.degrees(a) + 90))
stones(0.62, 0.62, 13); cyl(0.55, 0.03, (0, 0, 0.36), 'blue', rough=0.06)
for x in (-0.6, 0.6): cyl(0.045, 1.55, (x, 0, 0.8), 'wood_d')
cyl(0.045, 1.2, (0, 0, 1.28), 'wood', rot=(0, 90, 0)); cyl(0.012, 0.42, (0.1, 0, 1.08), 'honey'); cyl(0.11, 0.18, (0.1, 0, 0.84), 'wood_l', r2=0.13); ring(0.12, 0.012, (0.1, 0, 0.9), 'grey_d')
for s in (-1, 1):
    for k in range(4): box((1.62, 0.2, 0.045), (0, s * (0.09 + k * 0.155), 1.86 - k * 0.105), ('red', 'rose')[k % 2], 0.015, rot=(s * -34, 0, 0))
item('well', res=600)

for x in (-0.85, 0.85): cyl(0.035, 1.25, (x, 0, 0.62), 'wood_d'); box((0.08, 0.5, 0.05), (x, 0, 1.2), 'wood_d', 0.015)
cyl(0.008, 1.7, (0, 0, 1.18), 'white', rot=(0, 90, 0))
for x, w, h, c in ((-0.56, 0.36, 0.56, 'pink_l'), (-0.14, 0.34, 0.44, 'blue_l'), (0.2, 0.22, 0.34, 'yellow'), (0.55, 0.38, 0.6, 'white')):
    box((w, 0.025, h), (x, 0, 1.17 - h / 2), c, 0.01, rot=(4, 0, 0)); box((w, 0.028, 0.05), (x, -0.004, 1.17 - h * 0.7), 'rose' if c == 'white' else 'white', 0.008, rot=(4, 0, 0))
    for s in (-1, 1): box((0.025, 0.04, 0.07), (x + s * w * 0.38, 0, 1.18), 'wood_l', 0.008)
item('washing', res=480)

box((0.5, 0.62, 0.22), (0, 0.02, 0.36), 'teal', 0.05); box((0.42, 0.54, 0.06), (0, 0.02, 0.46), 'soil', 0.02)
cyl(0.16, 0.07, (0, -0.42, 0.17), 'grey_d', rot=(0, 90, 0))
for s in (-1, 1): box((0.04, 0.95, 0.04), (s * 0.23, 0.18, 0.28), 'wood', 0.012, rot=(8, 0, 0)); box((0.04, 0.04, 0.26), (s * 0.22, 0.3, 0.13), 'wood_d', 0.01)
for i in range(6): x, y = -0.13 + 0.13 * (i % 3), -0.1 + 0.24 * (i // 3); leaf((x, y, 0.48), 0.14, 0.06, 'green', i * 70, 60); ball(0.06, (x, y, 0.6), ('pink', 'yellow', 'lilac')[i % 3], (1, 1, 0.7))
item('barrow')

for x, y, z, w in ((-0.2, 0.08, 0, 0.46), (0.24, 0.12, 0, 0.4), (-0.02, 0.08, 0.42, 0.4)):
    box((w - 0.05, w - 0.05, 0.36), (x, y, z + 0.2), 'wood_d', 0.01)
    for k in range(3): box((w, 0.03, 0.1), (x, y - w / 2, z + 0.07 + k * 0.13), 'wood_l', 0.01); box((0.03, w, 0.1), (x + w / 2, y, z + 0.07 + k * 0.13), 'wood_l', 0.01)
for i in range(7): ball(0.075, (-0.02 + 0.11 * math.cos(i * 0.9), 0.08 + 0.11 * math.sin(i * 0.9), 0.83 + 0.03 * (i % 2)), ('red', 'orange', 'red')[i % 3], rough=0.3)
cyl(0.17, 0.42, (0.22, -0.26, 0.21), 'wood', bevel=0.05)
for z in (0.09, 0.33): ring(0.172, 0.014, (0.22, -0.26, z), 'grey_d')
item('crates')

for i, (z, r) in enumerate(((0.36, 0.25), (0.5, 0.265), (0.63, 0.235), (0.75, 0.17), (0.84, 0.09))): ring(r * 0.72, 0.085, (0, 0, z), 'honey')
cyl(0.2, 0.5, (0, 0, 0.54), 'honey', r2=0.06); ball(0.055, (0, -0.255, 0.42), 'ink', (1, 0.4, 1)); box((0.62, 0.62, 0.05), (0, 0, 0.25), 'wood', 0.02)
for x in (-0.24, 0.24):
    for y in (-0.24, 0.24): box((0.05, 0.05, 0.24), (x, y, 0.12), 'wood_d', 0.01)
item('beehive')

cyl(0.05, 1.3, (0, 0, 0.65), 'wood_d'); ball(0.065, (0, 0, 1.32), 'red')
for z, a, c in ((1.1, 8, 'wood_l'), (0.88, -10, 'honey'), (0.66, 5, 'wood_l')): box((0.62, 0.05, 0.16), (0.16 if a > 0 else -0.16, -0.05, z), c, 0.02, rot=(0, 0, a)); box((0.3, 0.02, 0.025), (0.16 if a > 0 else -0.16, -0.085, z), 'wood_d', 0.006, rot=(0, 0, a))
item('signpost')

# the bridge: planks to walk on, and a rail for each side
for i in range(7): box((0.205, 2.16, 0.06), (-0.63 + i * 0.21, 0, 0.09 + 0.05 * math.cos((i - 3) * 0.45)), ('wood', 'wood_l', 'honey')[i % 3], 0.018)
for y in (-1.06, 1.06): box((1.62, 0.1, 0.12), (0, y, 0.07), 'wood_d', 0.03)
item('bridge', res=520)
for x in (-0.72, 0, 0.72): cyl(0.05, 0.62, (x, 0, 0.31), 'wood_d'); ball(0.06, (x, 0, 0.63), 'wood_l')
for z in (0.32, 0.52): box((1.5, 0.05, 0.07), (0, 0, z), 'wood', 0.02)
item('rail', res=460)

# chimney, stands on a roof
for k in range(6):
    for s in range(4): a = s * 90 + 45 * 0; box((0.2 if k % 2 else 0.3, 0.1, 0.105), (0.13 * math.cos(math.radians(a)) + (0.05 if k % 2 else 0) * (s % 2), 0.13 * math.sin(math.radians(a)), 0.05 + k * 0.115), ('#c9705a', '#b9604d', '#d58467')[(k + s) % 3], 0.02, rot=(0, 0, a + 90))
box((0.3, 0.3, 0.66), (0, 0, 0.33), '#b9604d', 0.01); box((0.44, 0.44, 0.08), (0, 0, 0.72), 'stone', 0.025); cyl(0.09, 0.16, (0, 0, 0.82), 'orange', r2=0.075); cyl(0.06, 0.02, (0, 0, 0.9), 'ink')
S.add('chimney', group('chimney'), height=0.4)


# finds: small, bright and a touch bigger than life, so a thumb can hit them
for i in range(7): a = math.radians(-66 + i * 22); ball(0.13, (0.09 * math.sin(a), -0.02, 0.1 + 0.1 * math.cos(a)), ('pink', 'pink_l')[i % 2], (0.36, 0.42, 1.0), rot=(-20, math.degrees(a), 0))
once('shell', height=0.2)
cyl(0.055, 0.17, (0, 0, 0.09), 'cream', bevel=0.03); ball(0.16, (0, 0, 0.18), 'red', (1, 1, 0.68))
for i in range(6): ball(0.028, (0.12 * math.cos(i * 1.05), 0.12 * math.sin(i * 1.05), 0.235), 'white', (1, 1, 0.6))
ball(0.032, (0, 0, 0.287), 'white', (1, 1, 0.6)); cyl(0.03, 0.09, (0.15, -0.1, 0.05), 'cream'); ball(0.08, (0.15, -0.1, 0.1), 'red', (1, 1, 0.7)); once('mushroom', height=0.2)
for x, y in ((-0.07, 0), (0.09, -0.06)): ball(0.085, (x, y, 0.1), 'honey', (1, 1, 1.25)); ball(0.095, (x, y, 0.17), 'wood_d', (1, 1, 0.6)); cyl(0.013, 0.06, (x, y, 0.24), 'wood_d')
once('acorn', height=0.2)
leaf((-0.16, 0.06, 0.03), 0.42, 0.15, 'blue', turn=-115, tilt=20); leaf((-0.16, 0.06, 0.045), 0.42, 0.05, 'blue_l', turn=-115, tilt=20); once('feather', height=0.2)
for i in range(4): a = i * 90 + 20; ball(0.085, (0.085 * math.cos(math.radians(a)), 0.085 * math.sin(math.radians(a)), 0.17), 'green', (1, 1, 0.35)); ball(0.045, (0.085 * math.cos(math.radians(a)), 0.085 * math.sin(math.radians(a)), 0.19), 'green_l', (1, 1, 0.35))
cyl(0.013, 0.16, (0, 0, 0.08), 'green_d'); once('clover', height=0.2)
ball(0.1, (0, 0, 0.11), '#a5e0f5', (0.8, 0.8, 1.25), rough=0.08); ball(0.07, (0.11, -0.04, 0.08), 'lilac', (0.8, 0.8, 1.2), rough=0.08); ball(0.06, (-0.1, -0.05, 0.07), 'pink_l', (0.8, 0.8, 1.1), rough=0.08); once('gem', height=0.2)

S.save()
