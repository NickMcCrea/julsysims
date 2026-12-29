# The home-screen icon: the westie in front of a green hill, 512 and 192 across.
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from critter import *
import critter

start(samples=128); P = build('westie'); pose(P, 'cheer', 0); P['head'].rotation_euler.z = math.radians(24)
for o in bpy.data.objects:
    if o.type == 'MESH': o.hide_render = bool(o.get('off')) or o.name == 'shadow floor'
sc = bpy.context.scene; cam = sc.camera; sc.render.film_transparent = False
bg = next(n for n in sc.world.node_tree.nodes if n.type == 'BACKGROUND')
# The camera sees sky blue; the light on the model stays as it is.
nt = sc.world.node_tree; lp = nt.nodes.new('ShaderNodeLightPath'); sky = nt.nodes.new('ShaderNodeBackground'); mx = nt.nodes.new('ShaderNodeMixShader')
sky.inputs[0].default_value = (0.36, 0.72, 0.95, 1); out = next(n for n in nt.nodes if n.type == 'OUTPUT_WORLD')
nt.links.new(lp.outputs['Is Camera Ray'], mx.inputs[0]); nt.links.new(bg.outputs[0], mx.inputs[1]); nt.links.new(sky.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs[0])
ball(3, (0, 0, -2.98), 'green_l', rough=0.9)
cam.data.ortho_scale = 1.55
away = Vector((0.612, -0.612, 0.5)); cam.location = Vector((0, 0, 0.6)) + away * 12; cam.rotation_euler = (-away).to_track_quat('-Z', 'Y').to_euler()
d = os.path.join(os.path.dirname(OUT), '..', 'icons'); os.makedirs(d, exist_ok=True)
for px in (512, 192):
    sc.render.resolution_x = sc.render.resolution_y = px; sc.render.filepath = os.path.abspath(os.path.join(d, f'icon-{px}.png')); sc.render.image_settings.color_mode = 'RGB'
    bpy.ops.render.render(write_still=True)
print('SHEET icon: 2 pictures')
