# The outsides of the houses: one-tile lengths of wall, seen from the front only, in a style for each house.
# style_piece/0 faces map +y, /1 faces +x. The game puts them round a house and draws the roof on top.
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from kit import *

start(samples=48); S = Sheet(); H, T = 1.55, 0.12
rnd = random.Random(4)
STYLES = dict(home=dict(wall='#fff1d6', trim='wood_d', frame='white', door='rose', flowers=('pink', 'rose', 'white')),
              blue=dict(wall='#a9cfe6', trim='white', frame='white', door='yellow', flowers=('yellow', 'orange', 'white')),
              shop=dict(wall='#f6c9a0', trim='teal', frame='cream', door='teal', flowers=('red', 'white', 'lilac')),
              log=dict(wall='wood', trim='wood_d', frame='cream', door='green_d', flowers=('red', 'orange', 'yellow')),
              plum=dict(wall='#cdb7ea', trim='white', frame='white', door='orange', flowers=('yellow', 'white', 'lilac')))


def base(st, name, gap=None):
    """The wall itself: plaster, boards or brick, with a row of stones along the foot. gap: (x0, x1, z0, z1) left out."""
    def put(x0, x1, z0, z1):
        if x1 - x0 > 0.01 and z1 - z0 > 0.01: box((x1 - x0, T, z1 - z0), ((x0 + x1) / 2, 0, (z0 + z1) / 2), st['wall'], 0.002)
    g = gap or (0, 0, 0, 0); put(-0.503, g[0], 0, H); put(g[1], 0.503, 0, H); put(g[0], g[1], 0, g[2]); put(g[0], g[1], g[3], H)
    solid = lambda x, z: not (g[0] - 0.05 < x < g[1] + 0.05 and g[2] - 0.04 < z < g[3] + 0.04)
    if name == 'blue':
        for i in range(9): z = 0.36 + i * 0.133; [box((0.25, 0.03, 0.125), (x, -T / 2 - 0.005, z), st['wall'], 0.008, rot=(-5, 0, 0)) for x in (-0.375, -0.125, 0.125, 0.375) if solid(x, z)]
    elif name == 'log':
        for i in range(8): z = 0.37 + i * 0.148; [cyl(0.072, 0.251, (x, -T / 2, z), ('wood', 'wood_l', 'honey')[(i * 2) % 3], rot=(0, 90, 0), bevel=0) for x in (-0.375, -0.125, 0.125, 0.375) if solid(x, z)]
    elif name == 'shop':
        for i in range(14):
            for k in range(3):
                x, z = -0.36 + k * 0.36 + 0.15 * (i % 2) - 0.07, 0.34 + i * 0.086
                if rnd.random() < 0.34 and abs(x) < 0.42 and solid(x, z): box((0.15, 0.03, 0.062), (x, -T / 2, z), ('#e9a67c', '#f0b78c', '#e2976f')[(i + k) % 3], 0.012)
    else:
        for x in (-0.5, 0.5):
            if not gap: box((0.07, 0.04, H - 0.3), (x, -T / 2 - 0.005, 0.28 + (H - 0.3) / 2), st['trim'], 0.012)
    x = -0.5
    while x < 0.46:
        w = min(rnd.uniform(0.13, 0.22), 0.5 - x)
        for z, h in ((0.075, 0.15), (0.215, 0.13)):
            if solid(x + w / 2, z): box((w - 0.012, 0.09, h), (x + w / 2, -T / 2 - 0.015, z), ('stone', 'grey', '#cbbfae', '#e3dacd')[rnd.randrange(4)], 0.03)
        x += w
    box((1.004, 0.05, 0.09), (0, -T / 2 - 0.01, H - 0.05), st['trim'], 0.012)


def climb(st, seed, path):
    """Roses up the wall, following a list of (x, z)."""
    r = random.Random(seed); P = []; B = []
    for i in range(150): x, z = path[r.randrange(len(path))]; q = (x + r.gauss(0, 0.075), -T / 2 - 0.03 - r.random() * 0.05, max(0.03, z + r.gauss(0, 0.075))); P.append((q, (r.uniform(-0.5, 0.5), -1, 0.4))) if abs(q[0]) < 0.47 and q[2] < H - 0.05 else 0
    leaves(P, 0.085, ('#5fae58', '#74c063', '#4c9a54'), seed)
    for i in range(13): p, n = P[r.randrange(len(P))]; ball(0.034, (p[0], p[1] - 0.045, p[2]), st['flowers'][i % 3], (1, 0.7, 1))


def flowerbox(st, z, w=0.62):
    box((w, 0.13, 0.12), (0, -T / 2 - 0.09, z), 'wood', 0.025)
    r = random.Random(3); leaves([((r.uniform(-w / 2, w / 2), -T / 2 - 0.09 + r.uniform(-0.07, 0.05), z + 0.05 + r.random() * 0.06), (0, -0.6, 1)) for _ in range(70)], 0.09, ('#5fae58', '#8fd272', '#4c9a54'), 3, droop=0.3)
    for i in range(11): ball(0.036, (-w / 2 + 0.04 + i * (w - 0.08) / 10, -T / 2 - 0.1 - 0.04 * (i % 2), z + 0.13 + 0.035 * (i % 3)), st['flowers'][i % 3], (1, 0.8, 0.9))


for name, st in STYLES.items():
    out = lambda n: S.turns(f'{name}_{n}', group(n), n=2, res=480)
    base(st, name); out('wall')
    base(st, name); climb(st, 5, [(-0.3, 0.05), (-0.28, 0.25), (-0.2, 0.45), (-0.14, 0.65), (-0.02, 0.85), (0.1, 1.0), (0.25, 1.12), (0.36, 1.2), (-0.28, 0.9), (-0.32, 1.1)]); out('wall2')
    big = name == 'shop'; w, z0, z1 = (0.4, 0.42, 1.2) if big else (0.29, 0.58, 1.2)
    base(st, name, (-w, w, z0, z1)); box((2 * w, 0.02, z1 - z0), (0, 0.0, (z0 + z1) / 2), '#8fc4dc', 0, rough=0.08)
    for s in (-1, 1): box((0.06, T + 0.07, z1 - z0 + 0.1), (s * w, -0.01, (z0 + z1) / 2), st['frame'], 0.014)
    for z in (z0, z1): box((2 * w + 0.1, T + 0.08, 0.06), (0, -0.01, z), st['frame'], 0.014)
    box((0.035, 0.05, z1 - z0), (0, -0.03, (z0 + z1) / 2), st['frame'], 0.008); box((2 * w, 0.05, 0.035), (0, -0.03, (z0 + z1) / 2 + 0.06), st['frame'], 0.008)
    if big:                                 # a striped awning, and wares in the window
        for i in range(8): box((0.125, 0.4, 0.03), (-0.4375 + i * 0.125, -0.22, 1.27), ('teal', 'white')[i % 2], 0.01, rot=(24, 0, 0)); ball(0.062, (-0.4375 + i * 0.125, -0.4, 1.17), ('teal', 'white')[i % 2], (1, 0.4, 0.9))
        for i, c in enumerate(('red', 'yellow', 'green', 'pink')): ball(0.06, (-0.27 + i * 0.18, -0.03, z0 + 0.1), c, (1, 0.6, 1.1))
    else:
        for s in (-1, 1):                   # shutters and a flower box
            box((0.17, 0.035, z1 - z0), (s * (w + 0.1), -T / 2 - 0.03, (z0 + z1) / 2), st['door'], 0.012)
            for k in range(4): box((0.12, 0.02, 0.03), (s * (w + 0.1), -T / 2 - 0.052, z0 + 0.12 + k * 0.13), 'white', 0.006)
        flowerbox(st, z0 - 0.1)
    out('window')
    base(st, name, (-0.33, 0.33, -0.1, 1.22)); box((0.6, 0.06, 1.18), (0, -0.01, 0.59), st['door'], 0.02)
    for x in (-0.15, 0.15):
        for z, h in ((0.32, 0.42), (0.84, 0.42)): box((0.22, 0.03, h), (x, -0.045, z), st['door'], 0.025) if z < 0.5 else box((0.2, 0.03, h - 0.04), (x, -0.04, z), '#ffe7a8', 0.02, rough=0.2)
    for s in (-1, 1): box((0.09, T + 0.09, 1.28), (s * 0.35, -0.01, 0.64), st['frame'], 0.018)
    box((0.82, T + 0.1, 0.1), (0, -0.01, 1.25), st['frame'], 0.018); ball(0.035, (0.21, -0.08, 0.58), 'yellow')
    box((0.74, 0.3, 0.07), (0, -0.2, 0.03), 'stone', 0.025); box((0.56, 0.2, 0.02), (0, -0.21, 0.072), 'honey', 0.008)
    if big: [box((0.15, 0.44, 0.03), (-0.375 + i * 0.15, -0.22, 1.4), ('teal', 'white')[i % 2], 0.01, rot=(22, 0, 0)) for i in range(6)]
    else:                                   # a little lantern by the door
        cyl(0.05, 0.1, (-0.44, -0.13, 1.02), '#ffe9a8', glow=0.6); cyl(0.065, 0.04, (-0.44, -0.13, 1.09), 'navy', r2=0.02)
    out('door')
    box((0.17, 0.17, H), (0, 0, H / 2), st['trim'], 0.02); S.add(name + '_corner', group('corner'))

# the light in a window at night, laid over the window
for n, w, z0, z1 in (('glow', 0.29, 0.58, 1.2), ('glow_big', 0.4, 0.42, 1.2)):
    for x in (-w / 2, w / 2):
        for z in ((z0 + (z0 + z1) / 2) / 2 + 0.03, (z1 + (z0 + z1) / 2) / 2 + 0.03): box((w - 0.08, 0.01, (z1 - z0) / 2 - 0.07), (x, 0, z), '#ffd98a', 0, glow=1.2)
    S.turns(n, group(n), n=2, res=480)
S.save()
