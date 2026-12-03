"""The hook of Chessigma video 2 (Principles) in Blender, as the author asked on 29.11: «а попробуй блендер для этого
ролика, типо 2д интегрированное в 3д, ведь блендер лучше с тенями и светом работает».

A lit 3D room (Cycles): a dark floor, a table with a board and its pieces, a chess clock, a lamp over the table, a faint
haze in the air. Magnus and Fischer are our 2D drawings (cards.mjs paints them for every frame: colour, mask, normal
map), each a card that turns to face the camera; the lights model them through the normal map, and the table lamp
behind whoever stands near the camera lays a rim along the edge of his hair and shoulders (a shader term toward the
lamp, since a flat card cannot catch light from behind): Fischer's in the first shot, over his shoulder, Magnus's in
the slide's framing. The camera is the engine's (hook.js: camAt), written per quarter frame by cards.mjs, with the size
of Magnus's card (cheated larger while he stands far off).

  /home/user/venv-bpy/bin/python episodes/principles/blender/hook.py --still 0,60,110 [--pct 50] [--samples 16]
      -> build/blender/stills/f0000.png ...           (test frames)
  /home/user/venv-bpy/bin/python episodes/principles/blender/hook.py --frames 0-143 [--samples 48]
      -> build/blender/out/0000.png ... 0143.png       (the shot; frames already there are kept unless --force)
  --check: print where Magnus, Fischer and the table land on screen, to compare with the engine and the slide.
World units: the engine's decimetres with y up become metres with z up: (x, y, z) -> (x, z, y) / 10.
"""
import bpy
import bmesh
import json
import math
import os
import sys
import time
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
EP = os.path.dirname(HERE)
BL = os.path.join(EP, 'build', 'blender')
ARGS = sys.argv[1:]


def arg(k, d=None):
    return ARGS[ARGS.index('--' + k) + 1] if '--' + k in ARGS else d


def W(p):  # engine (dm, y up) -> Blender (m, z up)
    return Vector((p[0] / 10, p[2] / 10, p[1] / 10))


CAMS = json.load(open(os.path.join(BL, 'cameras.json')))
FPS, NFR = CAMS['FPS'], round(CAMS['DUR'] * CAMS['FPS'])
CARD = CAMS['CARD']
M = Vector((0, 0, 1.68))                 # Magnus's head (hook.js M)
LAMP = W([16.0, 27, 49.5])
TB = dict(x0=1.23, x1=2.09, y0=4.54, y1=5.26, z=0.75, th=0.04)
BD = dict(x=1.50, y=4.90, sq=0.052, fr=0.026, h=0.018)

# ---------------------------------------------------------------- scene, render settings
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
bpy.context.preferences.edit.keyframe_new_interpolation_type = 'LINEAR'
sc.render.engine = 'CYCLES'
cy = sc.cycles
cy.device = 'CPU'
cy.samples = int(arg('samples', 24))
cy.use_adaptive_sampling = True
cy.adaptive_threshold = float(arg('noise', 0.03))
cy.use_denoising = True
cy.denoiser = 'OPENIMAGEDENOISE'
cy.use_light_tree = True
cy.max_bounces, cy.diffuse_bounces, cy.glossy_bounces = 4, 2, 2
cy.transmission_bounces, cy.volume_bounces, cy.transparent_max_bounces = 0, 0, 12
cy.sample_clamp_indirect = 2.0
cy.caustics_reflective = cy.caustics_refractive = False
cy.volume_step_rate = 3.0
cy.volume_max_steps = 256
cy.film_exposure = float(arg('exposure', 1.0))
sc.render.resolution_x, sc.render.resolution_y = 1080, 1920
sc.render.resolution_percentage = int(arg('pct', 100))
sc.render.fps = FPS
sc.frame_start, sc.frame_end = 0, NFR - 1
sc.render.use_motion_blur = True
sc.render.motion_blur_shutter = float(arg('shutter', 0.5))
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_mode = 'RGB'
sc.render.image_settings.color_depth = '8'
sc.render.image_settings.compression = 15
try:
    sc.view_settings.view_transform = arg('view', 'AgX')
    sc.view_settings.look = arg('look', 'AgX - Medium High Contrast')
except Exception as e:  # noqa: BLE001
    print('colour management:', e)
world = bpy.data.worlds.new('dark')
sc.world = world
world.use_nodes = True
bg = world.node_tree.nodes['Background']
bg.inputs['Color'].default_value = (0, 0, 0, 1)
bg.inputs['Strength'].default_value = 0.0


# ---------------------------------------------------------------- materials
def principled(name, color, rough=0.5, spec=0.5, coat=0.0, noise=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Specular IOR Level'].default_value = spec
    b.inputs['Coat Weight'].default_value = coat
    if noise:  # a grain: the colour darker and lighter in long streaks (wood) or blotches (floor)
        scale, amt, stretch = noise
        tc = nt.nodes.new('ShaderNodeTexCoord')
        mp = nt.nodes.new('ShaderNodeMapping')
        mp.inputs['Scale'].default_value = (stretch, 1, 1)
        nz = nt.nodes.new('ShaderNodeTexNoise')
        nz.inputs['Scale'].default_value = scale
        nz.inputs['Detail'].default_value = 6
        ramp = nt.nodes.new('ShaderNodeValToRGB')
        ramp.color_ramp.elements[0].color = tuple(c * (1 - amt) for c in color) + (1,)
        ramp.color_ramp.elements[1].color = tuple(min(1, c * (1 + amt)) for c in color) + (1,)
        nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
        nt.links.new(mp.outputs['Vector'], nz.inputs['Vector'])
        nt.links.new(nz.outputs['Fac'], ramp.inputs['Fac'])
        nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])
    return m


MAT = dict(
    floor=principled('floor', (0.012, 0.011, 0.011), rough=0.42, spec=0.4, noise=(3.0, 0.4, 1)),
    wood=principled('wood', (0.055, 0.032, 0.02), rough=0.38, spec=0.45, coat=0.25, noise=(14, 0.35, 0.12)),
    frame=principled('frame', (0.07, 0.04, 0.024), rough=0.32, spec=0.5, coat=0.4),
    white=principled('white', (0.78, 0.63, 0.42), rough=0.34, spec=0.5, coat=0.35),
    black=principled('black', (0.03, 0.024, 0.02), rough=0.24, spec=0.5, coat=0.5),
    dial=principled('dial', (0.8, 0.77, 0.68), rough=0.3, spec=0.5),
    button=principled('button', (0.5, 0.42, 0.3), rough=0.3, spec=0.5),
)


def board_material():
    m = bpy.data.materials.new('squares')
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = 0.33
    b.inputs['Coat Weight'].default_value = 0.3
    tc = nt.nodes.new('ShaderNodeTexCoord')
    ch = nt.nodes.new('ShaderNodeTexChecker')
    ch.inputs['Scale'].default_value = 8
    ch.inputs['Color1'].default_value = (0.66, 0.5, 0.32, 1)    # light squares
    ch.inputs['Color2'].default_value = (0.26, 0.15, 0.08, 1)   # dark squares (a1 is dark)
    nt.links.new(tc.outputs['UV'], ch.inputs['Vector'])
    nt.links.new(ch.outputs['Color'], b.inputs['Base Color'])
    return m


MAT['squares'] = board_material()

COLL = sc.collection


def obj(name, me, mat=None, loc=(0, 0, 0)):
    o = bpy.data.objects.new(name, me)
    o.location = loc
    if mat:
        me.materials.append(mat)
    COLL.objects.link(o)
    return o


def box(name, x0, x1, y0, y1, z0, z1, mat):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=(x1 - x0, y1 - y0, z1 - z0), verts=bm.verts)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    bev = None
    o = obj(name, me, mat, ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
    if min(x1 - x0, y1 - y0, z1 - z0) > 0.008:  # a small rounded edge catches the light
        bev = o.modifiers.new('bevel', 'BEVEL')
        bev.width = min(0.004, min(x1 - x0, y1 - y0, z1 - z0) * 0.2)
        bev.segments = 2
    return o


def plane(name, sx, sy, mat, loc):
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=0.5, calc_uvs=True)
    bmesh.ops.scale(bm, vec=(sx, sy, 1), verts=bm.verts)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    return obj(name, me, mat, loc)


# ---------------------------------------------------------------- the set
plane('floor', 40, 40, MAT['floor'], (0, 3, 0))
z = TB['z']
box('tabletop', TB['x0'], TB['x1'], TB['y0'], TB['y1'], z - TB['th'], z, MAT['wood'])
box('apron', TB['x0'] + 0.03, TB['x1'] - 0.03, TB['y0'] + 0.03, TB['y1'] - 0.03, z - 0.12, z - TB['th'], MAT['wood'])
for lx in (TB['x0'] + 0.04, TB['x1'] - 0.09):
    for ly in (TB['y0'] + 0.04, TB['y1'] - 0.09):
        box('leg', lx, lx + 0.05, ly, ly + 0.05, 0, z - 0.12, MAT['wood'])
half = BD['sq'] * 4
bz = z + BD['h']
box('board', BD['x'] - half - BD['fr'], BD['x'] + half + BD['fr'], BD['y'] - half - BD['fr'], BD['y'] + half + BD['fr'], z, bz, MAT['frame'])
plane('squares', 2 * half, 2 * half, MAT['squares'], (BD['x'], BD['y'], bz + 0.0004))


def lathe(name, prof, segs=36):
    """A turned piece from its profile [(radius, height)] in centimetres, bottom to top."""
    bm = bmesh.new()
    rings = []
    for r, h in prof:
        r, h = r / 100, h / 100
        if r < 1e-5:
            rings.append([bm.verts.new((0, 0, h))])
        else:
            rings.append([bm.verts.new((r * math.cos(2 * math.pi * k / segs), r * math.sin(2 * math.pi * k / segs), h)) for k in range(segs)])
    for a, b in zip(rings, rings[1:]):
        if len(a) == 1 and len(b) == 1:
            continue
        for k in range(segs):
            k1 = (k + 1) % segs
            if len(a) == 1:
                bm.faces.new((a[0], b[k], b[k1]))
            elif len(b) == 1:
                bm.faces.new((a[k], a[k1], b[0]))
            else:
                bm.faces.new((a[k], a[k1], b[k1], b[k]))
    if len(rings[0]) > 1:
        bm.faces.new(list(reversed(rings[0])))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    try:
        me.set_sharp_from_angle(angle=math.radians(50))
    except Exception:  # noqa: BLE001
        pass
    return me


def arc(cx, cz, rx, rz, a0, a1, n=8):
    return [(rx * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cz + rz * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


def base(br):
    return [(br, 0), (br, 0.32), (br * 0.92, 0.48), (br * 0.94, 0.7), (br * 0.78, 0.92), (br * 0.66, 1.08)]


PROF = {
    'p': base(1.45) + [(0.62, 1.5), (0.5, 2.5), (0.86, 2.75), (0.86, 2.92), (0.46, 3.08)] + arc(0, 3.92, 0.9, 0.9, -68, 90),
    'r': base(1.62) + [(1.06, 1.4), (0.96, 4.0), (1.24, 4.5), (1.24, 5.6), (0.86, 5.6), (0.86, 5.25), (0, 5.25)],
    'b': base(1.55) + [(0.72, 1.55), (0.5, 3.9), (0.88, 4.15), (0.88, 4.32), (0.46, 4.48)] + arc(0, 5.45, 0.82, 1.18, -62, 90) + arc(0, 6.82, 0.26, 0.26, -40, 90, 4),
    'q': base(1.85) + [(0.86, 1.7), (0.56, 5.1), (1.02, 5.42), (1.02, 5.6), (0.62, 5.76), (1.08, 7.25), (0.94, 7.55), (0.5, 7.7)] + arc(0, 8.05, 0.36, 0.36, -45, 90, 4),
    'k': base(1.9) + [(0.9, 1.7), (0.6, 5.6), (1.06, 5.9), (1.06, 6.08), (0.66, 6.24), (1.02, 7.6), (0.86, 7.86), (0.36, 8.0), (0, 8.0)],
    'n': base(1.6) + [(1.0, 1.4), (0, 1.5)],
}
MESH = {t: lathe('piece_' + t, p) for t, p in PROF.items()}
BACK_RANK = 'rnbqkbnr'


def piece(t, col, f, r):
    x = BD['x'] - half + (f + 0.5) * BD['sq']
    y = BD['y'] - half + (r + 0.5) * BD['sq']
    mat = MAT['white' if col == 'w' else 'black']
    o = obj(f'{col}{t}{f}{r}', MESH[t], None, (x, y, bz))
    if not o.data.materials:          # one mesh per kind of piece, the colour set on each piece
        o.data.materials.append(MAT['white'])
    o.material_slots[0].link = 'OBJECT'
    o.material_slots[0].material = mat
    face = 1 if col == 'w' else -1   # the knights look across the board
    if t == 'k':   # the cross
        box(f'{col}kc{f}', x - 0.0016, x + 0.0016, y - 0.0016, y + 0.0016, bz + 0.08, bz + 0.094, mat)
        box(f'{col}kh{f}', x - 0.0048, x + 0.0048, y - 0.0016, y + 0.0016, bz + 0.0855, bz + 0.0885, mat)
    if t == 'n':   # the horse: neck and head as two blocks, leaning forward
        nk = box(f'{col}nn{f}', x - 0.0042, x + 0.0042, y - 0.006, y + 0.006, bz + 0.013, bz + 0.048, mat)
        nk.rotation_euler = (math.radians(-14 * face), 0, 0)
        hd = box(f'{col}nh{f}', x - 0.004, x + 0.004, y - 0.004 + 0.006 * face, y + 0.004 + 0.016 * face, bz + 0.04, bz + 0.054, mat)
        hd.rotation_euler = (math.radians(-22 * face), 0, 0)
        hd.location.z -= 0.002
    return o


for f in range(8):
    piece(BACK_RANK[f], 'w', f, 0)
    piece('p', 'w', f, 1)
    piece('p', 'b', f, 6)
    piece(BACK_RANK[f], 'b', f, 7)

# the chess clock to the right of the board, its dials toward Magnus
box('clock', 1.79, 1.96, 4.89, 4.97, z, z + 0.095, MAT['wood'])
for u in (1.838, 1.912):
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.024, depth=0.004, location=(u, 4.888, z + 0.052), rotation=(math.pi / 2, 0, 0))
    bpy.context.active_object.data.materials.append(MAT['dial'])
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.008, depth=0.012, location=(u, 4.93, z + 0.1))
    bpy.context.active_object.data.materials.append(MAT['button'])

# haze: a faint volume round the table lamp's cone (only that lamp lights the air; a smaller box renders much faster)
hz = box('haze', -0.4, 3.6, 2.9, 6.4, 0.001, 2.78, None)   # the camera behind Fischer stays outside it
hz.modifiers.clear()
vm = bpy.data.materials.new('haze')
vm.use_nodes = True
nt = vm.node_tree
nt.nodes.remove(nt.nodes['Principled BSDF'])
pv = nt.nodes.new('ShaderNodeVolumePrincipled')
pv.inputs['Density'].default_value = float(arg('haze', 0.022))
pv.inputs['Anisotropy'].default_value = 0.35
pv.inputs['Color'].default_value = (1, 0.96, 0.92, 1)
nt.links.new(pv.outputs['Volume'], nt.nodes['Material Output'].inputs['Volume'])
hz.data.materials.append(vm)
hz.visible_shadow = False


# ---------------------------------------------------------------- lights
def spot(name, loc, aim, watts, color, size_deg, blend, radius=0.05, only=None):
    ld = bpy.data.lights.new(name, 'SPOT')
    ld.energy = watts
    ld.color = color
    ld.spot_size = math.radians(size_deg)
    ld.spot_blend = blend
    ld.shadow_soft_size = radius
    o = bpy.data.objects.new(name, ld)
    o.location = loc
    d = (Vector(aim) - Vector(loc)).normalized()
    o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    COLL.objects.link(o)
    if only is not None:  # light linking: this light reaches these objects alone
        c = bpy.data.collections.new(name + '_gets')
        for t in only:
            c.objects.link(t)
        o.light_linking.receiver_collection = c
    return o


spot('lamp', LAMP, (LAMP.x, LAMP.y, 0), float(arg('lamp', 60)), (1.0, 0.8, 0.58), 66, 0.6, radius=0.06)
# the lamp itself, hanging over the table: a dark metal shade on a cord, the bulb glowing inside it
metal = principled('shade', (0.025, 0.022, 0.02), rough=0.38, spec=0.5)
metal.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = 0.7
bpy.ops.mesh.primitive_cone_add(vertices=48, radius1=0.17, radius2=0.04, depth=0.15, end_fill_type='NOTHING', location=(LAMP.x, LAMP.y, LAMP.z + 0.045))
sh = bpy.context.active_object
sh.data.materials.append(metal)
sh.modifiers.new('thick', 'SOLIDIFY').thickness = 0.004
for p in sh.data.polygons:
    p.use_smooth = True
bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.004, depth=5.0, location=(LAMP.x, LAMP.y, LAMP.z + 0.12 + 2.5))
bpy.context.active_object.data.materials.append(metal)
bulb = bpy.data.materials.new('bulb')
bulb.use_nodes = True
bulb.node_tree.nodes.remove(bulb.node_tree.nodes['Principled BSDF'])
be = bulb.node_tree.nodes.new('ShaderNodeEmission')
be.inputs['Color'].default_value = (1.0, 0.78, 0.5, 1)
be.inputs['Strength'].default_value = float(arg('bulb', 25))
bulb.node_tree.links.new(be.outputs['Emission'], bulb.node_tree.nodes['Material Output'].inputs['Surface'])
bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=0.028, location=(LAMP.x, LAMP.y, LAMP.z + 0.035))
bo = bpy.context.active_object
bo.data.materials.append(bulb)
bo.visible_shadow = False


# ---------------------------------------------------------------- the cards: our 2D drawings, turning to the camera
def seq_image(path):
    im = bpy.data.images.load(path)
    im.source = 'SEQUENCE'
    return im


def card_material(who, rim=0.0, lamp_dir=None, normal=0.85, glow=0.03):
    d = os.path.join(BL, 'cards')
    m = bpy.data.materials.new('card_' + who)
    m.use_nodes = True
    nt = m.node_tree
    N, L = nt.nodes, nt.links
    out = N['Material Output']
    b = N['Principled BSDF']
    b.inputs['Roughness'].default_value = 0.72
    b.inputs['Specular IOR Level'].default_value = 0.18

    def tex(kind, colour):
        t = N.new('ShaderNodeTexImage')
        t.image = seq_image(os.path.join(d, f'{who}_{kind}', '0001.png'))
        t.image.colorspace_settings.name = 'sRGB' if colour else 'Non-Color'
        t.image.alpha_mode = 'NONE'
        t.interpolation = 'Linear'
        u = t.image_user
        u.frame_start, u.frame_offset, u.frame_duration, u.use_auto_refresh, u.use_cyclic = 0, 0, NFR, True, False
        return t
    tc, tm, tn = tex('c', True), tex('m', False), tex('n', False)
    nm = N.new('ShaderNodeNormalMap')
    nm.uv_map = 'UVMap'
    nm.inputs['Strength'].default_value = normal
    L.new(tn.outputs['Color'], nm.inputs['Color'])
    L.new(tc.outputs['Color'], b.inputs['Base Color'])
    L.new(nm.outputs['Normal'], b.inputs['Normal'])
    # light of its own: a little of the drawing's colour, so the darkest parts are not dead black
    em = N.new('ShaderNodeEmission')
    gl = N.new('ShaderNodeMixRGB')
    gl.blend_type = 'MULTIPLY'
    gl.inputs['Fac'].default_value = 1
    gl.inputs['Color2'].default_value = (glow, glow, glow, 1)
    L.new(tc.outputs['Color'], gl.inputs['Color1'])
    col_out = gl.outputs['Color']
    if rim > 0:
        # the lamp behind him: along the edges whose (normal-mapped) normal leans toward the lamp, sideways in the card's
        # plane; nothing when the lamp is in front of the card (the real lights do that side)
        geo = N.new('ShaderNodeNewGeometry')
        Ld = N.new('ShaderNodeCombineXYZ')
        Ld.inputs[0].default_value, Ld.inputs[1].default_value, Ld.inputs[2].default_value = lamp_dir

        def vm(op, a, bb=None, val=None):
            n = N.new('ShaderNodeVectorMath')
            n.operation = op
            L.new(a, n.inputs[0])
            if bb is not None:
                L.new(bb, n.inputs[1])
            if val is not None:
                n.inputs['Scale'].default_value = val
            return n

        def mth(op, a, bb=None, v1=None):
            n = N.new('ShaderNodeMath')
            n.operation = op
            L.new(a, n.inputs[0])
            if bb is not None:
                L.new(bb, n.inputs[1])
            elif v1 is not None:
                n.inputs[1].default_value = v1
            return n
        ng = geo.outputs['True Normal']
        behind = mth('MAXIMUM', mth('MULTIPLY', vm('DOT_PRODUCT', ng, Ld.outputs['Vector']).outputs['Value'], v1=-1).outputs[0], v1=0.0)
        n_ng = vm('DOT_PRODUCT', nm.outputs['Normal'], ng).outputs['Value']
        sc_n = N.new('ShaderNodeVectorMath')
        sc_n.operation = 'SCALE'
        L.new(ng, sc_n.inputs[0])
        L.new(n_ng, sc_n.inputs['Scale'])
        n_lat = vm('SUBTRACT', nm.outputs['Normal'], sc_n.outputs['Vector'])
        l_ng = vm('DOT_PRODUCT', Ld.outputs['Vector'], ng).outputs['Value']
        sc_l = N.new('ShaderNodeVectorMath')
        sc_l.operation = 'SCALE'
        L.new(ng, sc_l.inputs[0])
        L.new(l_ng, sc_l.inputs['Scale'])
        l_lat = vm('NORMALIZE', vm('SUBTRACT', Ld.outputs['Vector'], sc_l.outputs['Vector']).outputs['Vector'])
        edge = mth('MAXIMUM', vm('DOT_PRODUCT', n_lat.outputs['Vector'], l_lat.outputs['Vector']).outputs['Value'], v1=0.0)
        edge = mth('POWER', edge.outputs[0], v1=8.0)   # only the last few pixels of the outline
        k = mth('MULTIPLY', mth('MULTIPLY', edge.outputs[0], behind.outputs[0]).outputs[0], v1=rim)
        tint = N.new('ShaderNodeMixRGB')   # the lamp's warm light on the drawing's own colour (curls glow, the suit barely)
        tint.blend_type = 'MULTIPLY'
        tint.inputs['Fac'].default_value = 1.0
        tint.inputs['Color1'].default_value = (1.0, 0.78, 0.55, 1)
        L.new(tc.outputs['Color'], tint.inputs['Color2'])
        add = N.new('ShaderNodeMixRGB')
        add.blend_type = 'ADD'
        L.new(k.outputs[0], add.inputs['Fac'])
        L.new(gl.outputs['Color'], add.inputs['Color1'])
        L.new(tint.outputs['Color'], add.inputs['Color2'])
        col_out = add.outputs['Color']
    L.new(col_out, em.inputs['Color'])
    em.inputs['Strength'].default_value = 1.0
    both = N.new('ShaderNodeAddShader')
    L.new(b.outputs['BSDF'], both.inputs[0])
    L.new(em.outputs['Emission'], both.inputs[1])
    tr = N.new('ShaderNodeBsdfTransparent')
    mix = N.new('ShaderNodeMixShader')
    sep = N.new('ShaderNodeSeparateColor')
    L.new(tm.outputs['Color'], sep.inputs['Color'])
    L.new(sep.outputs[0], mix.inputs['Fac'])
    L.new(tr.outputs['BSDF'], mix.inputs[1])
    L.new(both.outputs['Shader'], mix.inputs[2])
    L.new(mix.outputs['Shader'], out.inputs['Surface'])
    return m


def card(who, mat):
    c = CARD[who]
    k = c['k'] / 10                       # rig units -> metres
    x0, y0, x1, y1 = c['box']
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new('UVMap')
    zb, zt = -y1 * k, -y0 * k
    vs = [bm.verts.new((x0 * k, 0, zb)), bm.verts.new((x1 * k, 0, zb)), bm.verts.new((x1 * k, 0, zt)), bm.verts.new((x0 * k, 0, zt))]
    f = bm.faces.new(vs)
    for loop, (u, v) in zip(f.loops, [(0, 0), (1, 0), (1, 1), (0, 1)]):
        loop[uv].uv = (u, v)
    me = bpy.data.meshes.new('card_' + who)
    bm.to_mesh(me)
    bm.free()
    o = obj('card_' + who, me, mat, W(c['at']))
    o.cycles.motion_steps = 3
    return o


MAG = card('magnus', card_material('magnus', rim=float(arg('rim', 9.0)), lamp_dir=tuple((LAMP - W(CARD['magnus']['at'])).normalized()), normal=float(arg('normal', 0.85))))
FIS = card('fischer', card_material('fischer', rim=float(arg('frim', 30.0)), lamp_dir=tuple((LAMP - W(CARD['fischer']['at'])).normalized()), normal=float(arg('normal', 0.85))))

# lights on Magnus: over him (one a little in front, one a little behind, so his top is lit from whichever side the
# camera is on), a warm key from the table's side and a faint cool fill from behind him (both for him alone)
Mh = W(CARD['magnus']['at'])
top = float(arg('top', 22))
FLOOR = bpy.data.objects['floor']
spot('top_front', (0, 0.22, 3.0), (0, 0.05, 1.5), top, (1.0, 0.88, 0.74), 42, 0.75, only=[MAG, FLOOR])   # not in the haze:
spot('top_back', (0, -0.22, 3.0), (0, -0.05, 1.5), top, (1.0, 0.88, 0.74), 42, 0.75, only=[MAG, FLOOR])  # no column of light
spot('key', (0.75, 2.2, 2.35), Mh, float(arg('key', 110)), (1.0, 0.82, 0.62), 30, 0.9, radius=0.3, only=[MAG])
spot('fill', (-1.0, -1.7, 2.0), Mh, float(arg('fill', 12)), (0.62, 0.72, 1.0), 40, 0.9, radius=0.4, only=[MAG])
# a pool of light on the floor round his feet (the floor alone, so it is strong: the floor is nearly black): far off in
# the first shot, his dark trousers stand against it instead of the jacket floating in the black. It lies a little
# behind him, so that its near edge stays off the first row of his caption.
spot('pool', (0, -0.2, 3.2), (0, -0.3, 0), float(arg('pool', 1800)), (1.0, 0.86, 0.7), 24, 0.85, radius=0.2, only=[FLOOR])
# Fischer stands at the edge of the table lamp's pool: its light on him alone, from the lamp, a little stronger
Fh = W(CARD['fischer']['at'])
spot('lamp_fischer', LAMP, Fh - Vector((0, 0, 0.35)), float(arg('fkey', 40)), (1.0, 0.8, 0.58), 34, 0.8, radius=0.06, only=[FIS])
# from behind him (shot A): a faint cool light from over the camera's shoulder, so that his dark back has a shape against
# the black (as Magnus's back has his fill)
spot('fill_fischer', W([22.0, 24.0, 70.0]), Fh - Vector((0, 0, 0.3)), float(arg('ffill', 40)), (0.62, 0.72, 1.0), 40, 0.9, radius=0.4, only=[FIS])
# and over him, a little behind (as Magnus's top_back): the top of his hair and his shoulders catch it from behind
spot('top_fischer', Fh + Vector((0, 0.25, 1.3)), Fh + Vector((0, 0.05, -0.2)), float(arg('ftop', 18)), (1.0, 0.86, 0.7), 44, 0.75, only=[FIS])

# ---------------------------------------------------------------- the camera, the engine's, a key every quarter frame
cd = bpy.data.cameras.new('cam')
cd.lens = 1300 * 36 / 1920
cd.sensor_fit = 'AUTO'
cd.sensor_width = 36
cd.clip_start, cd.clip_end = 0.03, 120
CAM = bpy.data.objects.new('cam', cd)
COLL.objects.link(CAM)
sc.camera = CAM
CAM.cycles.motion_steps = 4
prev, spin = None, {}
for c in CAMS['cams']:
    fr = c['i'] / 4
    E, T = W(c['E']), W(c['T'])
    rot = (T - E).normalized().to_track_quat('-Z', 'Y').to_euler()
    if prev is not None:
        rot.make_compatible(prev)
    prev = rot
    CAM.location = E
    CAM.rotation_euler = rot
    cd.shift_x = (540 - c['cx']) / 1920
    cd.shift_y = (c['cy'] - 960) / 1920
    CAM.keyframe_insert('location', frame=fr)
    CAM.keyframe_insert('rotation_euler', frame=fr)
    cd.keyframe_insert('shift_x', frame=fr)
    cd.keyframe_insert('shift_y', frame=fr)
    MAG.scale = (c['mk'] / CARD['magnus']['k'],) * 3   # Magnus's size for this frame (hook.js magnusK)
    MAG.keyframe_insert('scale', frame=fr)
    for o in (MAG, FIS):   # each card turns about its upright to face the camera (unwrapped: no turn through 2π)
        d = E - o.location
        a = math.atan2(d.x, -d.y)
        if o.name in spin:
            a += 2 * math.pi * round((spin[o.name] - a) / (2 * math.pi))
        spin[o.name] = a
        o.rotation_euler = (0, 0, a)
        o.keyframe_insert('rotation_euler', index=2, frame=fr)

# ---------------------------------------------------------------- check, stills, frames
if '--check' in ARGS:
    from bpy_extras.object_utils import world_to_camera_view
    pts = {'M': M, 'card_M': W(CARD['magnus']['at']), 'M_feet': Vector((0, 0, 0)), 'F': W(CARD['fischer']['at']), 'board': Vector((BD['x'], BD['y'], bz)), 'lamp': LAMP,
           'table_front_l': Vector((TB['x0'], TB['y0'], z)), 'table_front_r': Vector((TB['x1'], TB['y0'], z)), 'table_back_l': Vector((TB['x0'], TB['y1'], z))}
    for f in (0, 30, 58, 62, 64, 66, 68, 75, 110, 143):
        sc.frame_set(f)
        row = []
        for k, p in pts.items():
            v = world_to_camera_view(sc, CAM, p)
            row.append(f'{k} ({v.x * 1080:.0f}, {(1 - v.y) * 1920:.0f}, d {v.z:.2f})')
        print(f'frame {f}:', '  '.join(row))


def render_to(path, f):
    sc.frame_set(f)
    sc.render.filepath = path
    t = time.time()
    bpy.ops.render.render(write_still=True)
    print(f'frame {f} -> {path}  {time.time() - t:.1f} s', flush=True)


if arg('still'):
    os.makedirs(os.path.join(BL, 'stills'), exist_ok=True)
    for f in map(int, arg('still').split(',')):
        render_to(os.path.join(BL, 'stills', f'f{f:04d}.png'), f)
if arg('frames'):
    a, b = map(int, arg('frames').split('-'))
    os.makedirs(os.path.join(BL, 'out'), exist_ok=True)
    for f in range(a, b + 1):
        p = os.path.join(BL, 'out', f'{f:04d}.png')
        if os.path.exists(p) and '--force' not in ARGS:
            continue
        render_to(p, f)
if arg('save'):
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(arg('save')))
