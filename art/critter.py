# The animals. They share one body so they share every pose; what differs is in KINDS.
# Each is a stack of pivots (legs, arms, head, tail), turned by pose() and photographed facing four ways.
from kit import *

KINDS = dict(
    westie=dict(fur='#fbf6ec', light='#fffdf7', inner='pink_l', nose='black', shirt='#f6efe2', ears='perky', tail='carrot'),
    bunny=dict(fur='#fff1ea', light='white', inner='pink_l', nose='rose', shirt='blue', ears='long', tail='pom'),
    cat=dict(fur='#f7a75a', light='#fff0dc', inner='pink_l', nose='rose', shirt='teal', ears='point', tail='long'),
    bear=dict(fur='#b98058', light='#ecd0ae', inner='#ecd0ae', nose='ink', shirt='yellow', ears='round', tail='nub'),
    fox=dict(fur='#ee7a45', light='white', inner='ink', nose='ink', shirt='green', ears='point', tail='brush'),
)
POSES = dict(idle=4, walk=8, work=4, eat=2, sit=2, sleep=2, bath=2, cheer=2)
from kit import _made


def fur_of(k, i): return k['fur'] if i % 2 else k['light']


def shaggy(k):
    """A westie's face: a fluffy ruff on the cheeks, a square beard, brows, and a little tousle on top."""
    for s in (-1, 1):
        for i in range(7):            # the ruff, from beside the eye down to the chin
            a = math.radians(18 - i * 17); ball(0.066, (s * 0.3 * math.cos(a), -0.1, 0.22 + 0.25 * math.sin(a)), fur_of(k, i), (0.8, 0.75, 1.35), rot=(0, s * (12 + i * 11), 0))
        ball(0.085, (s * 0.07, -0.265, 0.15), k['light'], (1.05, 0.8, 0.95))
        ball(0.04, (s * 0.125, -0.236, 0.362), k['light'], (1.25, 0.6, 0.6), rot=(0, s * 5, 0))      # brows, set high and level: friendly, never cross
    for i in range(5): ball(0.045, ((i - 2) * 0.055, -0.245, 0.07 + 0.01 * abs(i - 2)), k['light'], (0.8, 0.9, 1.5))
    for i in range(3): ball(0.05, ((i - 1) * 0.055, -0.1, 0.5 - 0.01 * abs(i - 1)), fur_of(k, i), (0.7, 1.1, 1.25), rot=(0, (i - 1) * 24, 0))


def build(kind):
    k = KINDS[kind]; P = {}
    root = P['root'] = empty(kind); hip = P['hip'] = empty('hip', (0, 0, 0.17), root)
    part = lambda name, at, parent=hip: P.__setitem__(name, group(name, at, parent))
    # body: shirt, with a tummy patch of dungaree bib
    ball(0.2, (0, 0, 0.17), k['shirt'], (1, 0.9, 1.08)); ball(0.196, (0, 0.002, 0.09), 'navy' if kind == 'bunny' else k['shirt'], (1.03, 0.94, 0.8))
    if kind == 'westie':              # all white coat, shaggy round the hem, and a red neckerchief
        ring(0.135, 0.042, (0, 0, 0.325), 'red', squash=(1.1, 1.02, 0.8))
        cyl(0.125, 0.03, (0, -0.172, 0.255), 'red', verts=3, bevel=0.012, rot=(80, 0, 180)); ball(0.02, (0, -0.2, 0.27), 'yellow', (1, 0.6, 1))
        for i in range(16): ball(0.042, (0.175 * math.cos(i * 0.393), 0.16 * math.sin(i * 0.393), 0.02), fur_of(k, i), (1, 1, 1.5))
    elif kind == 'fox': ring(0.13, 0.055, (0, 0, 0.33), 'cream', squash=(1.1, 1, 0.8)); box((0.09, 0.05, 0.2), (0.09, -0.17, 0.22), 'cream', 0.02, rot=(8, 0, -8))
    elif kind == 'bunny':
        box((0.2, 0.05, 0.15), (0, -0.168, 0.2), 'navy', 0.024)
        for s in (-1, 1): ball(0.018, (s * 0.07, -0.198, 0.25), 'yellow')
    else:
        for z in (0.12, 0.2): ball(0.02, (0, -0.187, z), 'white')
    part('body', (0, 0, 0))
    for s, n in ((-1, 'leg_l'), (1, 'leg_r')):
        cyl(0.075, 0.13, (0, 0, -0.06), 'navy' if kind == 'bunny' else k['fur'], bevel=0.03); ball(0.09, (0, -0.03, -0.115), k['light'] if kind != 'bear' else k['fur'], (0.95, 1.3, 0.6)); part(n, (s * 0.1, 0, 0.0))
    for s, n in ((-1, 'arm_l'), (1, 'arm_r')):
        ball(0.066, (0, 0, -0.07), k['shirt'], (1, 1, 1.5)); ball(0.064, (0, 0, -0.165), k['fur']); part(n, (s * 0.17, 0, 0.29))
    # tail
    if k['tail'] == 'pom': ball(0.08, (0, 0.05, 0), 'white')
    elif k['tail'] == 'carrot':       # short and straight up, like they should be
        for i in range(7): ball(0.062 - 0.006 * i, (0.004 * (-1) ** i, 0.07 + 0.03 * i, 0.05 * i), k['fur'])
    elif k['tail'] == 'nub': ball(0.06, (0, 0.03, 0), k['fur'])
    elif k['tail'] == 'long':
        for i in range(9): ball(0.045, (0.02 * math.sin(i), 0.03 + 0.035 * i, 0.006 * i * i), k['light'] if i > 7 else k['fur'])
    else:
        for i, r in enumerate((0.06, 0.085, 0.105, 0.11, 0.09, 0.06)): ball(r, (0, 0.03 + 0.062 * i, 0.012 * i * i), k['light'] if i > 3 else k['fur'])
    part('tail', (0, 0.17, 0.08))
    # head
    fur = k['fur']
    ball(0.3, (0, 0, 0.24), fur, (1.1, 0.95, 0.93)); ball(0.13, (0, -0.225, 0.165), k['light'], (1.25, 0.75, 0.85))
    if kind == 'westie': shaggy(k)
    if kind == 'fox':
        for s in (-1, 1): ball(0.14, (s * 0.19, -0.15, 0.15), 'white', (0.95, 0.8, 0.85))
    big = 1.35 if kind == 'westie' else 1
    ball(0.034 * big, (0, -0.32 - 0.03 * (big > 1), 0.205), k['nose'], (1.35, 0.8, 0.9), rough=0.25)
    for s in (-1, 1):
        ball(0.05, (s * 0.195, -0.215, 0.17), 'pink', (1, 0.45, 0.7))
        if k['ears'] == 'long': ball(0.085, (s * 0.12, 0.02, 0.66), fur, (0.85, 0.6, 2.5), rot=(-6, s * 10, 0)); ball(0.06, (s * 0.12, -0.028, 0.66), k['inner'], (0.75, 0.4, 2.5), rot=(-6, s * 10, 0))
        elif k['ears'] == 'perky': cyl(0.115, 0.29, (s * 0.175, -0.01, 0.56), fur, r2=0.02, bevel=0.016, rot=(0, s * 9, 0)); cyl(0.072, 0.2, (s * 0.175, -0.07, 0.545), k['inner'], r2=0.012, rot=(8, s * 9, 0))
        elif k['ears'] == 'round': ball(0.11, (s * 0.23, 0.02, 0.47), fur, (1, 0.6, 1)); ball(0.07, (s * 0.23, -0.035, 0.47), k['inner'], (1, 0.5, 1))
        else:
            big = 1.2 if kind == 'fox' else 1
            cyl(0.115 * big, 0.25 * big, (s * 0.185, 0.0, 0.53), fur, r2=0.02, bevel=0.018, rot=(0, s * 17, 0)); cyl(0.07 * big, 0.17 * big, (s * 0.185, -0.055, 0.51), k['inner'], r2=0.012, rot=(8, s * 17, 0))
    if kind == 'cat':
        for s in (-1, 0, 1): box((0.03, 0.14, 0.02), (s * 0.075, -0.1, 0.505), '#dd8136', 0.009, rot=(24, 0, 0))
    face = {'open': [], 'shut': [], 'joy': []}
    for s in (-1, 1):
        face['open'] += [ball(0.047, (s * 0.108, -0.258, 0.265), 'black', (0.88, 0.5, 1.15), rough=0.15), ball(0.0135, (s * 0.108 + 0.013, -0.281, 0.291), 'white', glow=1)]
        # shut: a lid curving down; joy: curving up
        for i in range(7):
            a = math.pi * i / 6; x = s * 0.108 + 0.042 * math.cos(a); d = 0.026 * math.sin(a)
            face['shut'].append(ball(0.0115, (x, -0.274, 0.268 - d), 'black')); face['joy'].append(ball(0.0125, (x, -0.272, 0.255 + d * 1.3), 'black'))
    for i in range(2):                    # the mouth, a little w
        for j in range(5): a = math.pi * j / 4; ball(0.0075, ((i - 0.5) * 0.05 + 0.025 * math.cos(a), -0.318, 0.158 - 0.018 * math.sin(a)), 'ink')
    if kind == 'westie': face['tongue'] = [ball(0.034, (0, -0.33, 0.112), 'pink', (0.85, 0.5, 1.15), rough=0.4), ball(0.03, (0, -0.32, 0.135), 'ink', (1.2, 0.5, 0.6))]      # hanging out when she's pleased
    part('head', (0, 0, 0.35)); P['face'] = face
    # things only some poses show
    cyl(0.012, 0.17, (0, 0, 0), 'orange', r2=0.045, rot=(0, 0, 0), bevel=0.01); 
    for i in range(3): leaf((0, 0, 0.08), 0.09, 0.03, 'green', i * 120, 65)
    P['snack'] = list(_made); part('snack', (0, -0.33, 0.44))
    P['snack_bits'] = list(P['snack'].children)
    box((0.84, 1.1, 0.34), (0, -0.36, 0.15), 'pink', 0.13); box((0.85, 0.18, 0.36), (0, 0.18, 0.15), 'pink_l', 0.09); part('quilt', (0, 0, 0), root)
    for i in range(16):
        a = i * 0.3927; r = 0.3 + 0.03 * (i % 2); ball(0.1 + 0.025 * (i % 3), (r * math.cos(a), r * 0.8 * math.sin(a), 0.0), 'white', (1, 1, 0.75))
    part('foam', (0, 0, 0.02), root)
    return P


def pose(P, name, f):
    R = math.radians
    for n in ('hip', 'body', 'leg_l', 'leg_r', 'arm_l', 'arm_r', 'tail', 'head'): P[n].rotation_euler = (0, 0, 0)
    hip = P['hip']; hip.location = (0, 0, 0.17); hip.scale = (1, 1, 1); P['quilt'].scale = (1, 1, 1)
    arm = lambda l, r, out=16: (setattr(P['arm_l'], 'rotation_euler', (R(l), R(out), 0)), setattr(P['arm_r'], 'rotation_euler', (R(r), R(-out), 0)))
    leg = lambda l, r: (setattr(P['leg_l'], 'rotation_euler', (R(l), 0, 0)), setattr(P['leg_r'], 'rotation_euler', (R(r), 0, 0)))
    eyes, show = 'open', set()
    arm(0, 0)
    if name == 'idle': eyes = 'shut' if f == 1 else 'open'; P['tail'].rotation_euler = (0, 0, R((0, 0, 32, -32)[f])); P['head'].rotation_euler = (0, R((0, 0, 3, -3)[f]), 0)
    elif name == 'walk':
        t = 2 * math.pi * f / 8; s = math.sin(t)
        leg(42 * s, -42 * s); arm(-30 * s, 30 * s); hip.location.z += 0.03 * abs(math.cos(t)); hip.rotation_euler = (R(4), R(3.5 * s), 0); P['tail'].rotation_euler = (0, 0, R(14 * s))
    elif name == 'work':
        s = math.sin(2 * math.pi * f / 4); hip.rotation_euler = (R(20 + 7 * s), 0, 0); arm(-62 + 22 * s, -62 + 22 * s, 4); leg(-20, -20); P['head'].rotation_euler = (R(6), 0, 0)
    elif name == 'eat': arm(-118, -118, -16); show.add('snack'); eyes = ('open', 'joy')[f]; P['head'].rotation_euler = (R(4 * f), 0, 0); P['snack'].location.z = 0.45 + 0.015 * f
    elif name == 'sit': hip.location.z = 0.06; leg(-84, -84); arm(-26, -26, 8); eyes = ('open', 'joy')[f]
    elif name == 'sleep':
        hip.rotation_euler = (R(-90), 0, 0); hip.location = (0, -0.06, 0.1); eyes = 'shut'; show.add('quilt'); P['quilt'].scale = (1, 1, 1 + 0.16 * f)
    elif name == 'bath': hip.location.z = -0.1; show.add('foam'); arm(*((-150, -20), (-20, -150))[f]); eyes = 'joy'; P['head'].rotation_euler = (0, R((-6, 6)[f]), 0)
    elif name == 'cheer': arm(-20, -20, (105, 125)[f]); eyes = 'joy'; hip.location.z += 0.02 * f
    for e, objs in P['face'].items():
        for o in objs: o['off'] = not (eyes == 'joy' or (name == 'idle' and f > 1)) if e == 'tongue' else e != eyes
    for n in ('snack', 'quilt', 'foam'):
        for o in P[n].children: o['off'] = n not in show
    for o in P['leg_l'].children + P['leg_r'].children: o['off'] = name == 'bath'


def make(kind):
    start(samples=32); S = Sheet(); P = build(kind)
    only = os.environ.get('ONLY')
    for name, n in POSES.items():
        if only and name not in only.split(','): continue
        for f in range(n):
            pose(P, name, f); tilt = P['head'].rotation_euler.copy()
            for d in range(4):
                # Facing us, it turns its head a little to the camera, so both eyes and the smile show.
                P['head'].rotation_euler = (tilt.x, tilt.y, math.radians(0 if name == 'sleep' else (24, -24, 0, 0)[d]))
                P['root'].rotation_euler.z = math.radians(90 * d); bpy.context.view_layer.update()
                S.add(f'{name}{f}/{d}', P['root'], res=360, height=0.5)
            P['root'].rotation_euler.z = 0
    S.save()
