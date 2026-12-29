# The garden: soil beds, each crop as it grows, and things that live outdoors.
# A crop has three pictures: 0 just sprouted, 1 leafy, 2 ripe. They stand on the soil, 0.13 up.
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from kit import *

start(); S = Sheet(); Z = 0.13

for name, c in (('soil_dry', 'soil'), ('soil_wet', 'soil_wet')):
    box((0.9, 0.9, 0.13), (0, 0, 0.055), c, 0.03, rough=0.9)
    for i in range(3): box((0.8, 0.16, 0.07), (0, -0.27 + i * 0.27, Z - 0.01), c, 0.034, rough=0.9)
    for s in (-1, 1): box((0.96, 0.06, 0.16), (0, s * 0.45, 0.08), 'wood', 0.02); box((0.06, 0.839, 0.158), (s * 0.45, 0, 0.08), 'wood', 0.02)
    S.add(name, group(name))


def tuft(n, length, width, tilt, cols=('green', 'green_l'), at=(0, 0, Z), spin=0):
    for i in range(n): leaf(at, length, width, cols[i % len(cols)], turn=spin + i * 360 / n, tilt=tilt)


def done(name): S.add(name, group(name))
def spots(): return ((-0.21, 0.2), (0.2, 0.22), (-0.2, -0.2), (0.22, -0.19))


# carrot: four in a bed, orange shoulders showing when ripe
for x, y in spots(): tuft(3, 0.12, 0.05, 55, at=(x, y, Z), spin=x * 200)
done('carrot/0')
for x, y in spots(): tuft(6, 0.24, 0.07, 62, at=(x, y, Z), spin=x * 200)
done('carrot/1')
for x, y in spots(): cyl(0.075, 0.13, (x, y, Z + 0.05), 'orange', bevel=0.04); tuft(7, 0.32, 0.08, 64, at=(x, y, Z + 0.1), spin=x * 200)
done('carrot/2')

# strawberry: a low mound of leaves with berries hanging round it
tuft(4, 0.13, 0.1, 40); done('strawberry/0')
tuft(8, 0.32, 0.18, 34, ('green_d', 'green')); tuft(5, 0.22, 0.15, 58, ('green',)); done('strawberry/1')
tuft(8, 0.34, 0.2, 34, ('green_d', 'green')); tuft(5, 0.24, 0.16, 58, ('green',))
for i in range(7):
    a = i * 0.9; x, y = 0.31 * math.cos(a), 0.31 * math.sin(a)
    ball(0.075, (x, y, Z + 0.1), 'red', (1, 1, 1.25), rough=0.3); ball(0.045, (x, y, Z + 0.185), 'green_l', (1, 1, 0.4))
for x, y in ((0.05, -0.12), (-0.12, 0.1)): ball(0.05, (x, y, Z + 0.26), 'white', (1, 1, 0.5)); ball(0.022, (x, y, Z + 0.285), 'yellow')
done('strawberry/2')

# tomato: up a cane
def cane(h): cyl(0.02, h, (0, 0.03, Z + h / 2), 'wood_l')
tuft(4, 0.16, 0.09, 50); cane(0.5); done('tomato/0')
cane(0.9)
for k in range(4): tuft(5, 0.27, 0.15, 30, ('green', 'green_d'), (0, 0, Z + 0.08 + k * 0.17), k * 37)
done('tomato/1')
cane(0.95)
for k in range(5): tuft(5, 0.3 - k * 0.025, 0.16, 30, ('green', 'green_d'), (0, 0, Z + 0.08 + k * 0.17), k * 37)
for i in range(9):
    a = i * 2.4; ball(0.082, (0.21 * math.cos(a), 0.21 * math.sin(a), Z + 0.12 + i * 0.075), 'red' if i % 4 else 'orange', (1, 1, 0.9), rough=0.25)
done('tomato/2')

# pumpkin: one big one
tuft(4, 0.17, 0.13, 45); done('pumpkin/0')
tuft(6, 0.36, 0.24, 30, ('green_d', 'green')); ball(0.1, (0.12, -0.14, Z + 0.09), 'green_l', (1, 1, 0.8)); done('pumpkin/1')
tuft(6, 0.42, 0.26, 24, ('green_d', 'green'))
for i in range(9):
    a = i * 2 * math.pi / 9; ball(0.17, (0.14 * math.cos(a), 0.14 * math.sin(a), Z + 0.19), 'orange', (1, 1, 1.12), rough=0.45)
cyl(0.04, 0.14, (0, 0, Z + 0.41), 'green_d', r2=0.025, rot=(8, 6, 0)); done('pumpkin/2')

# sunflower: the tall one
def sunflower(h, r, head):
    cyl(0.025, h, (0, 0, Z + h / 2), 'green_d')
    for k in range(int(h / 0.17)): leaf((0, 0, Z + 0.08 + k * 0.17), 0.26, 0.15, 'green', turn=k * 140, tilt=25)
    if head:
        # The face looks at the camera side, between +x and -y, whichever way the garden turns.
        g = [ball(r * 0.55, (0, 0, 0), 'wood_d', (1, 1, 0.4))]
        for i in range(14): g.append(leaf((0, 0, 0), r * 1.25, r * 0.5, ('yellow', '#ffc23a')[i % 2], turn=i * 360 / 14, tilt=8))
        e = empty('face', (0, 0, Z + h)); e.rotation_euler = (math.radians(62), 0, math.radians(45))
        for o in g: o.parent = e; _made.remove(o)
        return e
    ball(0.07, (0, 0, Z + h), 'green_l', (1, 1, 1.2))


from kit import _made
tuft(4, 0.15, 0.11, 50); done('sunflower/0')
sunflower(0.6, 0.2, False); done('sunflower/1')
f = sunflower(1.0, 0.23, True); g = group(); f.parent = g; S.add('sunflower/2', g)

# outdoors
def outdoor(name, **kw): S.add(name + '/0', group(name), shadow=True, **kw)


cyl(0.1, 0.6, (0, 0, 0.3), 'wood_d', r2=0.075)
for x, y, z, r, c in ((0, 0, 1.05, 0.46, 'green'), (-0.27, 0.05, 0.85, 0.32, 'green_d'), (0.27, 0.08, 0.88, 0.33, 'green'), (0.03, -0.26, 0.84, 0.31, 'green'), (0.05, 0, 1.38, 0.3, 'green_l')): ball(r, (x, y, z), c, rough=0.85)
for x, y, z in ((-0.2, -0.38, 1.12), (0.3, -0.24, 1.06), (0.05, -0.5, 0.92), (0.44, -0.12, 0.85), (0.08, -0.26, 1.46)): ball(0.07, (x, y, z), 'red', rough=0.3)
outdoor('appletree', res=520)

cyl(0.09, 0.4, (0, 0, 0.2), 'wood_d', r2=0.07)
for i, (r, z) in enumerate(((0.5, 0.55), (0.42, 0.88), (0.32, 1.2), (0.2, 1.48))): cyl(r, 0.46, (0, 0, z), ('green_d', '#58a95f', '#62b566', 'green')[i], r2=0.05, bevel=0.05, rough=0.85)
outdoor('pine', res=520)

for x, y, r, c in ((0, 0.05, 0.3, 'green'), (-0.2, -0.03, 0.21, 'green_d'), (0.21, -0.04, 0.22, 'green')): ball(r, (x, y, r * 0.8), c, (1, 1, 0.9), rough=0.85)
for i in range(8): ball(0.045, (0.33 * math.cos(-2.6 + i * 0.45), 0.29 * math.sin(-2.6 + i * 0.45), 0.17 + 0.09 * (i * 3 % 4)), ('pink', 'white')[i % 2])
outdoor('bush')

for i in range(7):
    x, y = 0.29 * math.cos(i * 2.4) * (0.4 + i / 10), 0.29 * math.sin(i * 2.4) * (0.4 + i / 10); h = 0.2 + 0.04 * (i % 3)
    cyl(0.012, h, (x, y, h / 2), 'green_d'); leaf((x, y, 0.02), 0.16, 0.06, 'green', i * 80, 50)
    for a in range(5): ball(0.035, (x + 0.045 * math.cos(a * 1.257), y + 0.045 * math.sin(a * 1.257), h), ('pink', 'lilac', 'red')[i % 3], (1, 1, 0.6))
    ball(0.028, (x, y, h + 0.015), 'yellow')
outdoor('flowers')

cyl(0.44, 0.1, (0, 0, 0.05), 'stone', bevel=0.04); cyl(0.36, 0.04, (0, 0, 0.09), 'blue', rough=0.1)
for i in range(9): ball(0.1, (0.42 * math.cos(i * 0.698), 0.42 * math.sin(i * 0.698), 0.07), ('stone', 'grey')[i % 2], (1, 1, 0.7))
cyl(0.1, 0.012, (-0.12, 0.08, 0.118), 'green'); ball(0.05, (-0.12, 0.08, 0.15), 'pink', (1, 1, 0.7)); cyl(0.07, 0.012, (0.14, -0.1, 0.118), 'green_l')
outdoor('pond')

for n, c in (('tuft', ('green', 'green_d')), ('tuft2', ('green_l', 'green'))): tuft(5, 0.15, 0.04, 62, c, (0, 0, 0)); done(n)
for i in range(3): x = (-0.1, 0.08, 0.02)[i]; y = (0, 0.05, -0.1)[i]; ball(0.035, (x, y, 0.07), 'white', (1, 1, 0.5)); ball(0.018, (x, y, 0.085), 'yellow'); cyl(0.008, 0.07, (x, y, 0.035), 'green_d')
done('daisies')

S.save()
