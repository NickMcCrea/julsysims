# Trees, bushes and wild things, with a picture for each season where they change. name/0 is how it looks most of the year
# (and in the shop); name_spring/0, name_autumn/0 and name_winter/0 take over in their season.
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from kit import *

start(samples=40); S = Sheet()
def once(name, shadow=True, **kw): S.add(name + '/0', group(name), shadow=shadow, **kw)
SUMMER = ('#6bb85e', '#7cc568', '#8fd272', '#59a857'); SPRING = ('#ffc4d6', '#ffdbe6', '#fbaec6', '#fff0f4'); AUTUMN = ('#f08a3c', '#f7b04a', '#dd6236', '#e8773a'); SNOW = ('#ffffff', '#eef5fd', '#dfeaf7')


def trunk(h, r, colour='wood_d', lean=0, roots=True):
    cyl(r, h, (lean / 2, 0, h / 2), colour, r2=r * 0.7, rot=(0, math.degrees(lean / h), 0))
    if roots:
        for i in range(5): a = i * 1.257 + 0.3; ball(r * 0.62, (r * 0.95 * math.cos(a), r * 0.95 * math.sin(a), 0.03), colour, (1.3, 1.3, 0.8))


def branches(h, r, seed, colour='wood_d', reach=0.5):
    """Bare wood for winter, with snow lying along it."""
    rnd = random.Random(seed)
    for i in range(9):
        a = i * 2.4 + rnd.uniform(-0.3, 0.3); z = h * (0.62 + 0.045 * i); l = reach * rnd.uniform(0.75, 1.15) * (1.15 - i * 0.06); d = Vector((math.cos(a), math.sin(a), rnd.uniform(0.7, 1.3))).normalized()
        for t, k in ((0, 1.0), (1, 0.62)):
            s = Vector((0, 0, z)) + d * l * 0.62 * t; e = d if not t else (d + Vector((rnd.uniform(-0.5, 0.5), rnd.uniform(-0.5, 0.5), 0.3))).normalized(); rot = [math.degrees(q) for q in e.to_track_quat('Z', 'Y').to_euler()]
            cyl(r * 0.34 * k, l * 0.75, s + e * l * 0.36, colour, r2=r * 0.13 * k, rot=rot, verts=10, bevel=0.004); ball(r * 0.36 * k, s + e * l * 0.4 + Vector((0, 0, r * 0.22)), 'white', (0.9, 0.9, 0.6))


def crown(balls, cols, n, size, seed=3, core=None, extra=None):
    for x, y, z, r in balls: ball(r * 0.93, (x, y, z), core or cols[-1], rough=0.95)
    leaves(on_balls(balls, int(n * 3.2), seed), size * 0.72, cols, seed, droop=0.35, wide=0.85)


def tree(name, balls, h, r, n, size=0.13, bark='wood_d', fruit=None, spring=SUMMER, res=560, lean=0, green=SUMMER):
    for season, cols in (('', green), ('_spring', spring), ('_autumn', AUTUMN), ('_winter', None)):
        trunk(h, r, bark, lean)
        if cols: crown(balls, cols, n, size)
        else: branches(balls[0][2] * 1.02, r, len(name) * 7, bark, balls[0][3] * 1.15)
        if fruit and season == '':
            for x, y, z in fruit: ball(0.072, (x, y, z), 'red', rough=0.3); leaf((x, y, z + 0.06), 0.08, 0.04, 'green_d', 40, 50)
        once(name + season, res=res)


tree('appletree', ((0, 0, 1.12, 0.5), (-0.34, 0.06, 0.92, 0.34), (0.33, 0.08, 0.95, 0.36), (0.04, -0.33, 0.9, 0.33), (0.05, 0.02, 1.5, 0.33)), 0.75, 0.11, 900, fruit=((-0.25, -0.42, 1.18), (0.36, -0.26, 1.16), (0.08, -0.66, 0.98), (0.58, -0.16, 0.9), (0.1, -0.33, 1.56), (-0.02, -0.55, 1.28)), spring=SPRING)
tree('oak', ((0, 0, 1.55, 0.66), (-0.5, 0.05, 1.28, 0.46), (0.5, 0.1, 1.32, 0.48), (0.08, -0.48, 1.24, 0.44), (-0.12, 0.45, 1.36, 0.42), (0.1, 0.05, 2.08, 0.44), (-0.32, -0.2, 1.86, 0.36)), 1.05, 0.16, 1700, 0.14, res=740, green=('#4f9d57', '#62ae5b', '#7cc166', '#438a4e'), spring=('#8ccf6d', '#a3dd80', '#76bf62', '#b9e890'))
tree('birch', ((0, 0, 1.5, 0.36), (-0.16, 0.06, 1.18, 0.3), (0.2, -0.04, 1.22, 0.3), (0.04, 0, 1.92, 0.27), (-0.02, -0.18, 0.98, 0.22)), 1.3, 0.07, 800, 0.1, bark='#efe9df', res=640, green=('#9bd06c', '#b4de80', '#83c060'), spring=('#c3e88e', '#aedb7a', '#d6f0a6'))

for season in ('', '_winter'):
    trunk(0.45, 0.1); rnd = random.Random(5); green, white = [], []
    for r, z, h in ((0.58, 0.32, 0.62), (0.49, 0.68, 0.58), (0.38, 1.02, 0.54), (0.27, 1.34, 0.5), (0.15, 1.64, 0.42)):
        cyl(r * 0.86, h, (0, 0, z + h / 2), '#377c50', r2=0.03, rough=0.9)
        for i in range(int(1100 * r)):
            t = rnd.random() ** 1.5; a = rnd.uniform(0, 6.283); q = r * (1 - t); p = (q * math.cos(a), q * math.sin(a), z + h * t); n = (math.cos(a), math.sin(a), 0.75); (white if season and rnd.random() < 0.62 else green).append((p, n))
    leaves(green, 0.13, ('#3f8a58', '#4c9b62', '#5bab6a', '#377c50'), 2, droop=0.9, wide=0.4)
    if white: leaves(white, 0.16, SNOW, 4, droop=0.5, wide=0.7); ball(0.09, (0, 0, 2.02), 'white')
    once('pine' + season, res=640)

B = ((0, 0.05, 0.27, 0.31), (-0.22, -0.03, 0.2, 0.23), (0.23, -0.04, 0.21, 0.24), (0.03, -0.2, 0.17, 0.19))
for season, cols in (('', SUMMER), ('_autumn', AUTUMN), ('_winter', SNOW)):
    crown(B, cols, 420, 0.1, 6, core='#7d9b7a' if season == '_winter' else None)
    if season != '_winter':
        for i, (p, n) in enumerate(on_balls(B, 26, 9, 0.0)):
            q = p + n * 0.03
            if season: ball(0.028, q, 'red', rough=0.3)
            else:
                for a in range(5): ball(0.026, q + Vector((0.032 * math.cos(a * 1.257), 0.01, 0.032 * math.sin(a * 1.257))), ('pink', 'white', 'rose')[i % 3], (1, 0.7, 1))
                ball(0.018, q + n * 0.02, 'yellow')
    once('bush' + season)

# a clipped hedge, one tile long, that joins up with the next
for season, cols in (('', ('#4f9d57', '#5dab5c', '#6fb964')), ('_autumn', ('#c98a3c', '#d9a24a', '#a9803c')), ('_winter', SNOW)):
    box((1.0, 0.4, 0.58), (0, 0, 0.3), cols[0] if season != '_winter' else '#6f9a78', 0.12); rnd = random.Random(8); P = []
    for i in range(1300):
        f = rnd.random()
        P.append(((rnd.uniform(-0.5, 0.5), -0.2, rnd.uniform(0.03, 0.56)), (0, -1, 0.35)) if f < 0.36 else ((rnd.uniform(-0.5, 0.5), 0.2, rnd.uniform(0.03, 0.56)), (0, 1, 0.35)) if f < 0.6 else ((rnd.uniform(-0.5, 0.5), rnd.uniform(-0.19, 0.19), 0.59), (0, 0, 1)))
    leaves(P * 1, 0.085, cols, 8, wide=0.85); S.turns('hedge' + season, group('hedge'), n=2, shadow=not season)

# flowers for the garden, thicker than before
def bloom(x, y, h, c, r=0.036, petals=6, heart='yellow'):
    cyl(0.009, h, (x, y, h / 2), 'green_d', verts=8, bevel=0)
    for a in range(petals): ball(r, (x + r * 1.25 * math.cos(a * 6.283 / petals), y + r * 1.25 * math.sin(a * 6.283 / petals), h), c, (1, 1, 0.55))
    ball(r * 0.8, (x, y, h + r * 0.4), heart)
rnd = random.Random(3)
for i in range(15): a = i * 2.4; q = 0.09 * math.sqrt(i); bloom(q * math.cos(a), q * math.sin(a), 0.2 + 0.1 * rnd.random(), ('pink', 'lilac', 'red', 'white', 'yellow')[i % 5], heart='yellow' if i % 5 != 4 else 'orange')
for i in range(26): a = i * 2.4; q = 0.07 * math.sqrt(i); leaf((q * math.cos(a), q * math.sin(a), 0.01), 0.2, 0.06, ('green', 'green_d', 'green_l')[i % 3], i * 80, 55)
once('flowers')

# wild things, too small to bump into: grass in clumps, and flowers of the meadow
def clump(n, h, w, cols, spread=0.12, seed=1):
    rnd = random.Random(seed)
    for i in range(n): a = rnd.uniform(0, 6.283); q = spread * math.sqrt(rnd.random()); leaf((q * math.cos(a), q * math.sin(a), 0), h * rnd.uniform(0.65, 1.15), w, cols[i % len(cols)], math.degrees(a) - 90 + rnd.uniform(-50, 50), rnd.uniform(58, 84))
for tag, cols in (('', ('#6cba5c', '#82cb69', '#57a653')), ('_autumn', ('#d9b14e', '#c4963f', '#e6c768')), ('_winter', ('#c9bd8e', '#e9e6d6', '#b7aa7c'))):
    k = 0.6 if tag == '_winter' else 1
    clump(int(9 * k), 0.17, 0.03, cols, 0.08, 1); once('tuft' + tag, False); clump(int(16 * k), 0.3, 0.032, cols, 0.13, 2); once('tall' + tag, False); clump(int(24 * k), 0.42, 0.036, cols, 0.18, 3); once('reedy' + tag, False)
for i in range(5): bloom((-0.12, 0.08, 0.02, -0.04, 0.14)[i], (0, 0.08, -0.1, 0.12, -0.03)[i], 0.09 + 0.02 * i, 'white', 0.022)
clump(5, 0.1, 0.025, ('green', 'green_l'), 0.12, 4); once('daisies', False)
for i in range(4): x, y = (-0.1, 0.1, 0.0, 0.05)[i], (0.02, 0.06, -0.1, 0.14)[i]; h = 0.24 + 0.04 * i; cyl(0.007, h, (x, y, h / 2), 'green_d', verts=8, bevel=0); ball(0.055, (x, y, h), 'red', (1, 1, 0.75)); ball(0.024, (x, y, h + 0.035), 'ink')
clump(7, 0.18, 0.028, ('green', 'green_d'), 0.13, 5); once('poppies', False)
for i in range(5):
    x, y = 0.1 * math.cos(i * 2.4), 0.1 * math.sin(i * 2.4); h = 0.2 + 0.03 * i; cyl(0.007, h, (x, y, h / 2), 'green_d', verts=8, bevel=0)
    for k in range(5): ball(0.024 - 0.002 * k, (x + 0.018 * (-1) ** k, y, h - 0.09 + k * 0.03), '#8f8bea', (1, 1, 1.2))
clump(8, 0.17, 0.03, ('green', 'green_d'), 0.12, 6); once('bluebells', False)
for i in range(9):
    for t in range(6): a = i * 40; q = 0.05 + 0.05 * t; leaf((q * math.cos(math.radians(a)), q * math.sin(math.radians(a)), 0.05 + 0.05 * t - 0.007 * t * t), 0.12 - 0.012 * t, 0.04, ('green_d', '#5dab5c')[t % 2], a - 90 + 60 * (-1) ** t, 20)
once('fern', False)
for x, y, r in ((-0.09, 0, 0.05), (0.06, 0.05, 0.035), (0.02, -0.08, 0.028)): ball(r, (x, y, r * 0.5), ('stone', 'grey', '#cbbfae')[int(r * 100) % 3], (1.25, 1, 0.75))
once('pebbles', False)

# things too big to walk through
ball(0.36, (-0.05, 0.05, 0.16), 'grey', (1.15, 0.95, 0.85), rot=(0, 8, 20)); ball(0.22, (0.27, -0.14, 0.1), 'stone', (1.1, 1, 0.8)); ball(0.12, (-0.32, -0.2, 0.06), 'stone', (1.1, 1, 0.8)); leaves([(p, n) for p, n in on_balls(((-0.05, 0.05, 0.16, 0.355),), 260, 4, 0.55)], 0.06, ('#6fae5c', '#86bf68'), 4); once('rock')
cyl(0.25, 0.3, (0, 0, 0.15), 'wood_d', r2=0.22, bevel=0.03); cyl(0.2, 0.02, (0, 0, 0.305), 'wood_l')
for r in (0.06, 0.11, 0.16): ring(r, 0.006, (0, 0, 0.315), 'wood')
for i in range(5): a = i * 1.257; ball(0.1, (0.24 * math.cos(a), 0.24 * math.sin(a), 0.04), 'wood_d', (1.5, 0.9, 0.7), rot=(0, 0, math.degrees(a)))
for x, y, z, r in ((0.26, -0.12, 0.13, 0.05), (0.22, -0.2, 0.08, 0.036)): cyl(r * 0.4, 0.06, (x, y, z), 'cream'); ball(r, (x, y, z + 0.035), 'red', (1, 1, 0.65))
once('stump')
cyl(0.21, 1.5, (0, 0, 0.21), 'wood_d', rot=(0, 90, 0), bevel=0.03)
for s in (-1, 1): cyl(0.17, 0.02, (s * 0.752, 0, 0.21), 'wood_l', rot=(0, 90, 0)); ring(0.09, 0.006, (s * 0.765, 0, 0.21), 'wood', rot=(0, 90, 0))
cyl(0.06, 0.25, (0.3, -0.12, 0.4), 'wood_d', rot=(30, 20, 0)); rnd = random.Random(2)
leaves([((rnd.uniform(-0.7, 0.5), rnd.uniform(-0.1, 0.13), 0.41), (0, 0, 1)) for _ in range(150)], 0.07, ('#6fae5c', '#86bf68', '#5b9a52'), 3); S.turns('log', group('log'), shadow=True, res=440)

# a robin: standing, pecking, wings up, wings down
def robin(peck, wing):
    b = ball(0.085, (0, 0, 0.1), '#a98564', (0.95, 1.2, 1), rot=(-14, 0, 0)); ball(0.06, (0, -0.05, 0.11), 'red', (1, 0.95, 1)); z, y = (0.05, -0.12) if peck else (0.2, -0.05)
    ball(0.062, (0, y, z), '#a98564'); ball(0.045, (0, y - 0.022, z - 0.012), 'red', (1, 0.9, 1)); cyl(0.014, 0.04, (0, y - 0.07, z), 'orange', r2=0.002, rot=(90, 0, 0), bevel=0)
    for s in (-1, 1):
        ball(0.01, (s * 0.034, y - 0.045, z + 0.018), 'black'); ball(0.055, (s * (0.075 + 0.05 * bool(wing)), 0.015, 0.11 + 0.05 * wing), '#8a6a4e', (0.35 + 1.5 * bool(wing), 1.2, 0.8 - 0.4 * bool(wing)), rot=(0, s * -38 * wing, 0))
        if not wing: cyl(0.006, 0.05, (s * 0.03, 0, 0.022), 'orange', bevel=0)
    box((0.05, 0.11, 0.015), (0, 0.13, 0.13), '#8a6a4e', 0.006, rot=(20, 0, 0))
for i, (p, w) in enumerate(((0, 0), (1, 0), (0, 1), (0, -1))):
    robin(p, w); g = group('robin')
    for d in (0, 1): g.rotation_euler.z = math.radians(90 * d); bpy.context.view_layer.update(); S.add(f'robin{i}/{d}', g, height=0.2)

S.save()
