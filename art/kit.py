# Shared helpers: soft rounded shapes, the colour palette, and rendering models to a sprite sheet.
#
# Every art script builds models from nothing, hands each to a Sheet, and saves. The camera is the classic
# "two across, one down" Sims angle, so sprites line up on the game's diamond tiles.
#
#   Blender +X  = map x (on screen: right and down)
#   Blender -Y  = map y (on screen: left and down). Models FACE -Y.
#   One unit = one tile. The origin is the middle of the model's footprint, on the floor.

import bpy, json, math, os, random, sys, tempfile
import numpy as np
from mathutils import Vector

OUT = sys.argv[sys.argv.index('--') + 1]
TILE = 256                          # width of one floor diamond in sheet pixels
BIGGER = TILE / 160                 # res= is given for tiles 160 wide and scaled up from there
PPU = TILE / math.sqrt(2)           # pixels per unit
UP = PPU * math.cos(math.radians(30))  # pixels one unit of height covers

PAL = dict(
    cream='#fff3dc', white='#fffaf2', wood='#d99a5b', wood_d='#b87642', wood_l='#edbd82', honey='#f4c06a',
    pink='#f59ab0', pink_l='#ffc9d4', rose='#e8657f', red='#e9574f', orange='#ff9447', yellow='#ffd057',
    green='#7cc46a', green_d='#4f9d57', green_l='#a9de86', mint='#a5e0cc', teal='#4fb8b0', blue='#6cb4ee',
    blue_l='#b9defa', navy='#4a5f94', lilac='#c0a5ec', purple='#8f6fce', grey='#b9b6c4', grey_d='#77738a',
    ink='#3a2f52', soil='#8a5a3c', soil_wet='#5f3b2a', stone='#d8d0c4', black='#2c2438',
)
_mats = {}


def mat(colour, rough=0.65, glow=0.0):
    key = (colour, rough, glow)
    if key in _mats: return _mats[key]
    h = PAL.get(colour, colour).lstrip('#')
    srgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb]
    m = bpy.data.materials.new(colour); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*lin, 1)
    b.inputs['Roughness'].default_value = rough
    if not (glow or colour in ('black', 'ink')):
        # Nothing in life is one flat colour: a little drift in shade, grain along wood, and a faint unevenness.
        nt = m.node_tree; co = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); inf = nt.nodes.new('ShaderNodeObjectInfo')
        no = nt.nodes.new('ShaderNodeTexNoise'); rp = nt.nodes.new('ShaderNodeMapRange'); hs = nt.nodes.new('ShaderNodeHueSaturation'); bu = nt.nodes.new('ShaderNodeBump')
        woody = str(colour).startswith('wood') or colour == 'honey'
        mp.inputs['Scale'].default_value = (3, 26, 26) if woody else (9, 9, 9); no.inputs['Scale'].default_value = 1; no.inputs['Detail'].default_value = 4
        nt.links.new(co.outputs['Object'], mp.inputs['Vector']); nt.links.new(inf.outputs['Random'], mp.inputs['Location']); nt.links.new(mp.outputs[0], no.inputs['Vector'])
        rp.inputs['From Min'].default_value = 0.3; rp.inputs['From Max'].default_value = 0.7; d = 0.2 if woody else 0.09; rp.inputs['To Min'].default_value = 1 - d; rp.inputs['To Max'].default_value = 1 + d * 0.6
        hs.inputs['Color'].default_value = (*lin, 1); nt.links.new(no.outputs[0], rp.inputs['Value']); nt.links.new(rp.outputs[0], hs.inputs['Value']); nt.links.new(hs.outputs[0], b.inputs['Base Color'])
        bu.inputs['Strength'].default_value = 0.22 if woody else 0.1; bu.inputs['Distance'].default_value = 0.02; nt.links.new(no.outputs[0], bu.inputs['Height']); nt.links.new(bu.outputs[0], b.inputs['Normal'])
    if glow:
        b.inputs['Emission Color'].default_value = (*lin, 1)
        b.inputs['Emission Strength'].default_value = glow
    _mats[key] = m
    return m


# ---------- shapes ----------
_made = []                          # everything built since the last model was finished


def _done(o, colour, rot, bevel=0, segs=4, smooth=True, **kw):
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.rotation_euler = [math.radians(a) for a in rot]
    if bevel:
        m = o.modifiers.new('bevel', 'BEVEL'); m.width = bevel; m.segments = segs; m.limit_method = 'ANGLE'
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
        if bevel:
            w = o.modifiers.new('flat faces', 'WEIGHTED_NORMAL'); w.keep_sharp = True
    o.data.materials.append(mat(colour, **kw))
    _made.append(o)
    return o


def box(size, at, colour, bevel=0.03, rot=(0, 0, 0), **kw):
    """at is the middle of the box."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=at)
    o = bpy.context.object; o.scale = size
    return _done(o, colour, rot, min(bevel, min(size) * 0.49), smooth=bevel > 0.005, **kw)


def cyl(r, h, at, colour, r2=None, bevel=0.02, rot=(0, 0, 0), verts=40, **kw):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r if r2 is None else r2, depth=h, location=at)
    return _done(bpy.context.object, colour, rot, min(bevel, h * 0.45, r * 0.45), **kw)


def ball(r, at, colour, squash=(1, 1, 1), rot=(0, 0, 0), **kw):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=24, radius=r, location=at)
    o = bpy.context.object; o.scale = squash
    return _done(o, colour, rot, **kw)


def ring(R, r, at, colour, rot=(0, 0, 0), squash=(1, 1, 1), **kw):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=at, major_segments=40, minor_segments=14)
    o = bpy.context.object; o.scale = squash
    return _done(o, colour, rot, **kw)


def leaf(at, length, width, colour, turn=0, tilt=45):
    """A flat pointed leaf growing out of `at`, turned round the stem and tilted up from the ground."""
    n, vs, fs = 8, [], []
    for i in range(n + 1):
        t = i / n; w = width * math.sin(math.pi * min(1, t * 0.92 + 0.08)) ** 0.8 / 2; z = -0.35 * length * t * t
        vs += [(-w, t * length, z), (0, t * length, z - w * 0.35), (w, t * length, z)]
    for i in range(n):
        a = i * 3
        fs += [(a, a + 1, a + 4, a + 3), (a + 1, a + 2, a + 5, a + 4)]
    me = bpy.data.meshes.new('leaf'); me.from_pydata(vs, [], fs)
    o = bpy.data.objects.new('leaf', me); bpy.context.scene.collection.objects.link(o)
    o.location = at; o.rotation_euler = (math.radians(tilt), 0, math.radians(turn))
    s = o.modifiers.new('thick', 'SOLIDIFY'); s.thickness = 0.012
    for p in me.polygons: p.use_smooth = True
    me.materials.append(mat(colour)); _made.append(o)
    return o


def leaves(spots, size, colours, seed=1, droop=0.0, wide=0.62):
    """Hundreds of small leaves as one mesh. spots: [(point, outward normal)]. They are shaded by the normal given, so a
    crown of them reads as one soft mass."""
    rnd = random.Random(seed); vs, fs, ns, ms = [], [], [], []
    for p, n in spots:
        n = Vector(n).normalized(); p = Vector(p); s = size * rnd.uniform(0.7, 1.3)
        side = n.cross(Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1)))).normalized(); out = (n.cross(side) + n * rnd.uniform(0.1, 0.7) + Vector((0, 0, -droop))).normalized()
        a = len(vs); vs += [p, p + out * s * 0.3 + side * s * wide * 0.46, p + out * s * 0.72 + side * s * wide * 0.4, p + out * s, p + out * s * 0.72 - side * s * wide * 0.4, p + out * s * 0.3 - side * s * wide * 0.46]; fs.append(tuple(range(a, a + 6))); ns += [(n + Vector((0, 0, 0.25))).normalized()] * 6; ms.append(rnd.randrange(len(colours)))
    me = bpy.data.meshes.new('leaves'); me.from_pydata(vs, [], fs)
    for c in colours: me.materials.append(mat(c, rough=0.8))
    for p, i in zip(me.polygons, ms): p.material_index = i; p.use_smooth = True
    me.update(); me.normals_split_custom_set_from_vertices(ns)
    o = bpy.data.objects.new('leaves', me); bpy.context.scene.collection.objects.link(o); _made.append(o); return o


def on_balls(balls, n, seed=1, low=-0.75):
    """n points spread over the outside of a cluster of balls (x, y, z, r)."""
    rnd = random.Random(seed); out = []; area = sum(b[3] ** 2 for b in balls)
    for bx, by, bz, r in balls:
        for _ in range(int(n * r * r / area)):
            z = rnd.uniform(low, 1); a = rnd.uniform(0, 6.283); q = math.sqrt(1 - z * z); d = Vector((q * math.cos(a), q * math.sin(a), z)); p = Vector((bx, by, bz)) + d * r
            if all((p - Vector(b[:3])).length > b[3] * 0.93 or b[:4] == (bx, by, bz, r) for b in balls): out.append((p, d))
    return out


def empty(name, at=(0, 0, 0), parent=None):
    o = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(o)
    o.location = at; o.parent = parent
    return o


def group(name='model', at=(0, 0, 0), parent=None):
    """Hang everything made since the last group on one pivot at `at` (given in the parent's space)."""
    e = empty(name, at, parent)
    for o in _made: o.parent = e
    _made.clear()
    return e


# ---------- scene ----------

def start(samples=48):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for kind in ('OPTIX', 'CUDA'):
        try:
            prefs.compute_device_type = kind; prefs.get_devices()
            if any(d.type == kind for d in prefs.devices):
                for d in prefs.devices: d.use = d.type == kind
                sc.cycles.device = 'GPU'; break
        except Exception: pass
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 4
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('sky'); sc.world = w; w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs[0].default_value = (0.74, 0.84, 1.0, 1); bg.inputs[1].default_value = 0.66
    # The sun stays put while models turn, so every sprite is lit from the same side.
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
    sun.data.energy = 2.9; sun.data.angle = math.radians(9); sun.data.color = (1, 0.92, 0.79)
    sun.rotation_euler = Vector((-0.42, 0.8, -1.35)).to_track_quat('-Z', 'Y').to_euler()
    sc.collection.objects.link(sun)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    cam.data.type = 'ORTHO'; sc.collection.objects.link(cam); sc.camera = cam
    bpy.ops.mesh.primitive_plane_add(size=14)
    f = bpy.context.object; f.name = 'shadow floor'; f.is_shadow_catcher = True; f.hide_render = True


def _family(root):
    return [root] + list(root.children_recursive)


class Sheet:
    """Renders models and packs them on one picture, with a list of where each one is."""

    def __init__(self):
        self.pics = []; self.tmp = os.path.join(tempfile.mkdtemp(), 'x.png')

    def _render(self, res, height):
        sc = bpy.context.scene; cam = sc.camera
        sc.render.resolution_x = sc.render.resolution_y = res
        cam.data.ortho_scale = res / PPU
        away = Vector((math.cos(math.radians(30)) / math.sqrt(2), -math.cos(math.radians(30)) / math.sqrt(2), 0.5))
        cam.location = Vector((0, 0, height)) + away * 12
        cam.rotation_euler = (-away).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = self.tmp
        bpy.ops.render.render(write_still=True)
        im = bpy.data.images.load(self.tmp)
        px = np.empty(res * res * 4, np.float32); im.pixels.foreach_get(px)
        bpy.data.images.remove(im)
        return px.reshape(res, res, 4)[::-1]          # top row first

    def add(self, name, root, res=420, height=0.7, shadow=False):
        """Photograph `root` as it stands. The anchor is where the model's origin falls in the picture."""
        res = int(res * BIGGER); mine = set(_family(root)); floor = bpy.data.objects['shadow floor']
        for o in bpy.data.objects:
            if o.type == 'MESH': o.hide_render = o not in mine or bool(o.get('off'))
        self._keep(name, self._render(res, height), res, height)
        if shadow:
            floor.hide_render = False
            for o in mine: o.visible_camera = False
            self._keep(name + '~', self._render(res, height), res, height, flat=True)
            for o in mine: o.visible_camera = True
            floor.hide_render = True

    def _keep(self, name, a, res, height, flat=False):
        a = a.copy()
        if flat: a[..., 3] = np.clip((a[..., 3] - 0.09) / 0.91, 0, 1) * 0.62; a[..., :3] = (0.16, 0.12, 0.3)
        on = a[..., 3] > 0.02
        if not on.any(): raise SystemExit(f'{name}: nothing in the picture')
        ys, xs = np.where(on.any(1))[0], np.where(on.any(0))[0]
        x0, x1, y0, y1 = xs[0], xs[-1] + 1, ys[0], ys[-1] + 1
        if not flat and (x0 == 0 or y0 == 0 or x1 == res or y1 == res): raise SystemExit(f'{name}: does not fit, raise res')
        self.pics.append((name, a[y0:y1, x0:x1], res / 2 - x0, res / 2 + height * UP - y0))

    def turns(self, name, root, n=4, **kw):
        """The four ways it can face: name/0 faces map +y, then each is a quarter turn on (+x, -y, -x)."""
        for k in range(n):
            root.rotation_euler.z = math.radians(90 * k)
            bpy.context.view_layer.update()
            self.add(f'{name}/{k}', root, **kw)
        root.rotation_euler.z = 0

    def save(self):
        order = sorted(self.pics, key=lambda p: -p[1].shape[0])
        area = sum(p[1].shape[0] * p[1].shape[1] for p in order)
        W = max(int(math.sqrt(area) * 1.08), max(p[1].shape[1] for p in order) + 4); W += -W % 4
        x = y = 2; row = 0; at = {}
        for name, a, ax, ay in order:
            h, w = a.shape[:2]
            if x + w + 2 > W: x = 2; y += row + 2; row = 0
            at[name] = [x, y, w, h, round(float(ax), 1), round(float(ay), 1)]
            x += w + 2; row = max(row, h)
        H = y + row + 2
        if max(W, H) > 4096: raise SystemExit(f'sheet is {W}x{H}: over 4096 some phones refuse it. Split the script.')
        sheet = np.zeros((H, W, 4), np.float32)
        for name, a, *_ in order:
            sx, sy, w, h = at[name][:4]; sheet[sy:sy + h, sx:sx + w] = a
        im = bpy.data.images.new('sheet', W, H, alpha=True)
        im.pixels.foreach_set(sheet[::-1].ravel().astype(np.float32)); im.update()
        im.file_format = 'WEBP'; im.save(filepath=OUT + '.webp', quality=90)
        with open(OUT + '.json', 'w', newline='\n') as f:
            json.dump({'tile': TILE, 'up': round(UP, 2), 'at': dict(sorted(at.items()))}, f, separators=(',', ':'))
        print(f'SHEET {os.path.basename(OUT)}: {len(at)} pictures, {W}x{H}, {os.path.getsize(OUT + ".webp") // 1024} KB')
