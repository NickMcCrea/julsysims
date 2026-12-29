# Things for the bag: each season's own crop and find, and what can be cooked at the stove.
# A crop has three pictures, as in garden.py: 0 just sprouted, 1 leafy, 2 ripe. They stand on the soil, 0.13 up.
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from kit import *

start(); S = Sheet(); Z = 0.13


def tuft(n, length, width, tilt, cols=('green', 'green_l'), at=(0, 0, Z), spin=0):
    for i in range(n): leaf(at, length, width, cols[i % len(cols)], turn=spin + i * 360 / n, tilt=tilt)


def done(name): S.add(name, group(name))
def once(name, **kw): S.add(name + '/0', group(name), shadow=True, **kw)


SPOTS = ((-0.21, 0.2), (0.2, 0.22), (-0.2, -0.2), (0.22, -0.19), (0, 0.01))
# spring: tulips
for x, y in SPOTS: tuft(3, 0.14, 0.05, 68, at=(x, y, Z), spin=x * 300)
done('tulip/0')
for x, y in SPOTS: tuft(4, 0.28, 0.08, 66, at=(x, y, Z), spin=x * 300); cyl(0.013, 0.26, (x, y, Z + 0.13), 'green'); ball(0.04, (x, y, Z + 0.28), 'green_l', (1, 1, 1.4))
done('tulip/1')
for i, (x, y) in enumerate(SPOTS):
    tuft(4, 0.32, 0.09, 64, at=(x, y, Z), spin=x * 300); h = 0.4 + 0.05 * (i % 3); cyl(0.015, h, (x, y, Z + h / 2), 'green'); c = ('red', 'yellow', 'pink', 'lilac', 'orange')[i]
    ball(0.075, (x, y, Z + h + 0.05), c, (1, 1, 1.15)); [ball(0.05, (x + 0.05 * math.cos(k * 2.09), y + 0.05 * math.sin(k * 2.09), Z + h + 0.085), c, (0.8, 0.8, 1.6)) for k in range(3)]
done('tulip/2')

# summer: a melon
tuft(4, 0.16, 0.12, 40); done('melon/0')
tuft(7, 0.34, 0.2, 28, ('green_d', 'green')); ball(0.09, (0.14, -0.12, Z + 0.08), 'green_l'); done('melon/1')
tuft(7, 0.43, 0.22, 20, ('green_d', 'green')); ball(0.25, (0, 0, Z + 0.21), '#58a85a', (1.15, 1, 0.95), rough=0.35)
for i in range(9): ring(0.243, 0.014, (0, 0, Z + 0.21), '#a9de86' if i % 2 else '#3d8347', rot=(90, 0, i * 20), squash=(1.15, 0.97, 1)) if i % 2 else None
cyl(0.018, 0.1, (0, 0, Z + 0.47), 'green_d', rot=(15, 10, 0)); done('melon/2')

# winter: a frosty cabbage
def cabbage(r, n):
    for k, (t, m) in enumerate(((18, 1.35), (40, 1.15), (62, 0.95))): tuft(n - k, r * m, r * 0.95, t, ('#7fc4a0', '#a5dcc0'), at=(0, 0, Z + k * 0.02), spin=k * 25)
    ball(r * 0.55, (0, 0, Z + r * 0.5), '#cdeedd')
tuft(4, 0.14, 0.12, 40, ('#7fc4a0', '#a5dcc0')); done('cabbage/0'); cabbage(0.24, 7); done('cabbage/1'); cabbage(0.36, 9)
for i in range(12): a = i * 2.4; ball(0.022, (0.26 * math.cos(a), 0.26 * math.sin(a), Z + 0.17 + 0.05 * (i % 3)), 'white')
done('cabbage/2')

# ---------- finds, one for each season ----------
for i in range(5): a = i * 1.2566; ball(0.085, (0.085 * math.cos(a), 0.085 * math.sin(a), 0.1), ('pink_l', '#ffb3c6')[i % 2], (1, 1, 0.4), rot=(0, -18, math.degrees(a)))
ball(0.045, (0, 0, 0.12), 'yellow'); [ball(0.05, (0.2 + 0.045 * math.cos(i * 1.2566), -0.1 + 0.045 * math.sin(i * 1.2566), 0.06), 'pink_l', (1, 1, 0.4)) for i in range(5)]; ball(0.025, (0.2, -0.1, 0.075), 'yellow')
once('blossom', height=0.2)
cyl(0.24, 0.03, (0, 0, 0.05), 'honey', bevel=0.012); cyl(0.13, 0.13, (0, 0, 0.12), 'honey', r2=0.1, bevel=0.035); cyl(0.133, 0.045, (0, 0, 0.085), 'rose'); once('strawhat', height=0.2)
for i, (t, l) in enumerate(((-150, 0.2), (-95, 0.26), (-45, 0.3), (5, 0.26), (60, 0.2))): leaf((-0.03, 0.05, 0.05), l, 0.13, ('red', 'orange')[i % 2], turn=t, tilt=16)
cyl(0.013, 0.16, (-0.09, 0.13, 0.05), 'wood_d', rot=(90, 0, 35)); once('redleaf', height=0.2)
for t in (-160, -30, 80): leaf((0, 0, 0.04), 0.28, 0.13, '#3f8f55', turn=t, tilt=18)
for x, y in ((0.03, 0.02), (-0.05, -0.04), (0.05, -0.07)): ball(0.052, (x, y, 0.11), 'red', rough=0.25)
once('holly', height=0.2)

# ---------- dishes ----------
def plate(r=0.26, c='white'): cyl(r, 0.03, (0, 0, 0.02), c, r2=r * 1.1, bevel=0.012)
plate(0.24, 'yellow')
for i, c in enumerate(('green_l', 'red', 'orange', 'green', 'yellow', 'green_l', 'red', 'green')): ball(0.075, (0.12 * math.cos(i * 0.8), 0.12 * math.sin(i * 0.8), 0.09 + 0.02 * (i % 2)), c, (1, 1, 0.75))
tuft(6, 0.2, 0.1, 35, at=(0, 0, 0.1)); once('feastbowl', height=0.2)
plate(); cyl(0.19, 0.1, (0, 0, 0.09), '#d98e4a'); cyl(0.19, 0.05, (0, 0, 0.16), 'white', bevel=0.025); cyl(0.19, 0.09, (0, 0, 0.23), '#d98e4a'); cyl(0.2, 0.05, (0, 0, 0.29), 'white', bevel=0.025)
for i in range(5): a = i * 1.2566; cyl(0.03, 0.1, (0.12 * math.cos(a), 0.12 * math.sin(a), 0.35), 'orange', r2=0.008); 
once('cake', height=0.3)
cyl(0.15, 0.24, (0, 0, 0.13), '#e2445c', bevel=0.04, rough=0.12); cyl(0.13, 0.03, (0, 0, 0.26), '#f4d9dd', rough=0.1); cyl(0.165, 0.05, (0, 0, 0.29), 'white', bevel=0.02); [ball(0.03, (0.1 * math.cos(i), 0.1 * math.sin(i), 0.315), 'rose') for i in range(6)]; box((0.17, 0.02, 0.1), (0, -0.145, 0.13), 'cream', 0.01); once('jam', height=0.3)
cyl(0.17, 0.16, (0, 0, 0.1), 'teal', r2=0.25, bevel=0.025); cyl(0.225, 0.02, (0, 0, 0.175), '#ee6a3c', rough=0.2); ball(0.05, (0.05, 0.04, 0.185), 'white', (1.4, 1, 0.3)); [ball(0.025, (0.1 * math.cos(i * 2), 0.1 * math.sin(i * 2), 0.19), 'green') for i in range(4)]; once('soup', height=0.2)
cyl(0.2, 0.09, (0, 0, 0.06), 'blue_l', r2=0.26, bevel=0.015); cyl(0.235, 0.04, (0, 0, 0.11), 'orange'); [ball(0.04, (0.235 * math.cos(i * 0.349), 0.235 * math.sin(i * 0.349), 0.12), 'honey') for i in range(18)]; [box((0.44, 0.035, 0.02), (0, y, 0.137), 'honey', 0.008) for y in (-0.1, 0, 0.1)]; [box((0.035, 0.44, 0.02), (x, 0, 0.145), 'honey', 0.008) for x in (-0.1, 0, 0.1)]; once('pie', height=0.2)
cyl(0.08, 0.02, (0, 0, 0.01), 'white'); cyl(0.02, 0.1, (0, 0, 0.06), 'white'); cyl(0.07, 0.12, (0, 0, 0.15), '#d6f0fa', r2=0.16, rough=0.1); [ball(0.09, p, c) for p, c in (((-0.06, 0.02, 0.25), '#ff8fa0'), ((0.07, 0.03, 0.25), '#c5ecb0'), ((0, -0.05, 0.3), '#ff8fa0'))]; leaf((0.02, 0, 0.36), 0.12, 0.07, 'green', 30, 50); once('sorbet', height=0.3)
cyl(0.23, 0.2, (0, 0, 0.12), 'rose', bevel=0.04, rough=0.3); cyl(0.2, 0.02, (0, 0, 0.215), '#e6c98a'); [ring(0.05, 0.018, (s * 0.26, 0, 0.16), 'rose', rot=(90, 0, 0)) for s in (-1, 1)]; [ball(0.045, (0.12 * math.cos(i * 1.05), 0.12 * math.sin(i * 1.05), 0.225), ('orange', '#a5dcc0', 'green')[i % 3], (1, 1, 0.6)) for i in range(6)]; once('stew', height=0.2)

S.save()
