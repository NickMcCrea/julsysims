# What the ground is made of: pictures that repeat without a join, 4 by 4 tiles, seen from the game's angle. Also roof tiles,
# seen from straight above in grey, which the game colours and lays on each slope.
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from kit import *

D = os.path.dirname(OUT); N = 4; W, H = TILE * N, TILE * N // 2
start(samples=160); sc = bpy.context.scene; bpy.data.objects['shadow floor'].hide_render = True
sc.render.film_transparent = False; sc.render.image_settings.color_mode = 'RGB'


def wave(x, y, seed):
    """A soft up and down over the patch that joins up with itself, from -1 to 1."""
    r = random.Random(seed); t = 0
    for _ in range(7): a, b, p = r.randint(-3, 3), r.randint(-3, 3), r.uniform(0, 6.283); t += math.sin(2 * math.pi * (a * x + b * y) / N + p)
    return max(-1, min(1, t / 3.2))


def paint(colour):
    """A colour that takes no light or shade, so thousands of blades stay soft instead of turning to noise."""
    m = bpy.data.materials.new(colour); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    e = nt.nodes.new('ShaderNodeEmission'); o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], o.inputs[0])
    e.inputs[0].default_value = (*[(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4) for c in (int(colour[i:i + 2], 16) / 255 for i in (1, 3, 5))], 1); return m


def field(n, seed, colours, size, pick, tilt=0.5, wide=0.16, z=0, shade=False):
    """n blades scattered on the patch as one mesh. pick(x, y, random) -> (colour index, length) or None."""
    r = random.Random(seed); vs, fs, ms = [], [], []
    for _ in range(n):
        x, y = r.uniform(0, N), r.uniform(0, N); c = pick(x, y, r)
        if c is None: continue
        i, l = c; a = r.uniform(0, 6.283); d = Vector((math.cos(a) * tilt, math.sin(a) * tilt, 1)).normalized() * size * l; s = Vector((-math.sin(a), math.cos(a), 0)) * size * wide
        k = len(vs); b = Vector((x, y, z)); vs += [b - s, b + s, b + d * 0.6 + s * 0.7, b + d + Vector((d.x, d.y, -abs(d.x) - abs(d.y))) * 0.4, b + d * 0.6 - s * 0.7]; fs.append(tuple(range(k, k + 5))); ms.append(i)
    me = bpy.data.meshes.new('blades'); me.from_pydata(vs, [], fs)
    for c in colours: me.materials.append(paint(c))
    for p, i in zip(me.polygons, ms): p.material_index = i
    me.update(); o = bpy.data.objects.new('blades', me); sc.collection.objects.link(o); o.visible_shadow = shade; return o


def sheet_of(colour, bump, seed, step=48):
    """The soil or snow itself: gently uneven."""
    vs = [(i * N / step, j * N / step, bump * (wave(i * N / step, j * N / step, seed) + 0.5 * wave(i * N / step, j * N / step, seed + 1))) for j in range(step + 1) for i in range(step + 1)]
    me = bpy.data.meshes.new('soil'); me.from_pydata(vs, [], [(j * (step + 1) + i, j * (step + 1) + i + 1, (j + 1) * (step + 1) + i + 1, (j + 1) * (step + 1) + i) for j in range(step) for i in range(step)])
    for p in me.polygons: p.use_smooth = True
    me.materials.append(flat(colour)); o = bpy.data.objects.new('soil', me); sc.collection.objects.link(o); return o


def flat(colour):                       # without the drift in shade, which would not join up
    m = mat(colour, 0.951); nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    for l in list(b.inputs['Base Color'].links) + list(b.inputs['Normal'].links): nt.links.remove(l)
    return m


def shoot(name, objs, quality=86):
    """Repeat the patch all round, photograph a piece exactly one repeat across, save it."""
    copies = []
    for o in objs:
        o.location = (-N / 2, -N / 2, 0)
        for i in range(-2, 3):
            for j in range(-2, 3):
                if i or j: q = o.copy(); q.location = (-N / 2 + i * N, -N / 2 + j * N, 0); sc.collection.objects.link(q); copies.append(q)
    cam = sc.camera; away = Vector((math.cos(math.radians(30)) / math.sqrt(2), -math.cos(math.radians(30)) / math.sqrt(2), 0.5)); cam.location = away * 14; cam.rotation_euler = (-away).to_track_quat('-Z', 'Y').to_euler()
    cam.data.ortho_scale = W / PPU; sc.render.resolution_x, sc.render.resolution_y = W, H; save(name, quality)
    for o in copies + list(objs): bpy.data.objects.remove(o)


def save(name, quality):
    sc.render.image_settings.file_format = 'WEBP'; sc.render.image_settings.quality = quality; sc.render.filepath = os.path.abspath(os.path.join(D, name + '.webp')); bpy.ops.render.render(write_still=True)


def stones(n, seed, colours, r0, r1):
    r = random.Random(seed); out = []
    for i in range(n):
        q = r.uniform(r0, r1); ball(q, (0, 0, 0), colours[i % len(colours)], (r.uniform(0.9, 1.4), 1, 0.55)); o = bpy.context.object; o.data.transform(__import__('mathutils').Matrix.Translation((r.uniform(0, N), r.uniform(0, N), q * 0.1))); out.append(o)
    return out


GREEN = ('#83c56c', '#8acb72', '#91d178', '#98d67e', '#a2dd87')
def lawn(x, y, r):
    w = wave(x, y, 11); return (min(4, max(0, int(2.5 + w * 1.1 + r.gauss(0, 0.75)))), 0.75 + 0.35 * w + r.random() * 0.3)
shoot('ground_grass', [sheet_of('#74b85e', 0.015, 3), field(60000, 1, GREEN, 0.1, lawn)])
GOLD = ('#a9b765', '#b2be6a', '#bcc570', '#c6cc77', '#d1d382')
fallen = field(420, 5, ('#ee9a4e', '#f2bd62', '#dd7a48'), 0.07, lambda x, y, r: (r.randrange(3), r.uniform(0.7, 1.2)) if wave(x, y, 21) > -0.2 else None, tilt=2.2, wide=0.42, z=0.09, shade=True)
shoot('ground_autumn', [sheet_of('#aca550', 0.015, 3), field(60000, 1, GOLD, 0.1, lawn), fallen])
shoot('ground_winter', [sheet_of('#cbd8ea', 0.075, 7), field(900, 2, ('#b8b285', '#a79f72'), 0.1, lambda x, y, r: (r.randrange(2), r.uniform(0.6, 1.2)) if wave(x, y, 31) > 0.35 else None, wide=0.07)])
shoot('ground_dirt', [sheet_of('#cdaa7c', 0.03, 9)] + stones(190, 4, ('#b9986c', '#d9bd92', '#ac8f68', '#c4bbad'), 0.014, 0.05))

# roof tiles: 2 by 2 units, eight across and eight rows
r = random.Random(6); objs = []
for j in range(-2, 11):
    for i in range(-2, 11):
        g = random.Random((i % 8) * 31 + (j % 8) * 7 + 1); c = ('#b9b5b0', '#aeaaa5', '#c4c0bb', '#a29e99')[g.randrange(4)]
        x = 0.125 + i * 0.25 + 0.125 * (j % 2); t = (9 + g.uniform(-1.5, 1.5)); cyl(0.119, 0.05, (x, j * 0.25 + 0.04, 0.09), c, bevel=0.018, rot=(-t, 0, 0)); box((0.238, 0.27, 0.05), (x, j * 0.25 + 0.17, 0.069), c, 0.012, rot=(-t, 0, 0))
box((8, 8, 0.02), (1, 1, -0.02), '#8a8078', 0)
cam = sc.camera; cam.location = (1, 1, 10); cam.rotation_euler = (0, 0, 0); cam.data.ortho_scale = 2; sc.render.resolution_x = sc.render.resolution_y = 512; save('roof', 88)
print('SHEET ground: 5 pictures', *(f'{n} {os.path.getsize(os.path.join(D, n + ".webp")) // 1024} KB' for n in ('ground_grass', 'ground_autumn', 'ground_winter', 'ground_dirt', 'roof')))
