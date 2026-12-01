"""Build the PrepTalk avatar in Blender and export it as a glTF binary.

Run with Blender's Python module (pip install bpy) or Blender itself:
    python tools/avatar/build_avatar.py            # writes src/app/avatar/avatar.glb
    blender -b -P tools/avatar/build_avatar.py

Everything is generated from numbers in this file, so edit the script and rebuild;
never hand-edit the .glb. Measurements come from docs/avatar/reference.png
(front view: total height 2.0 units, about 220 px per unit).

Blender axes: Z is up and the character faces -Y. The glTF exporter turns that into
three.js axes (Y up, facing +Z).
"""
import math
import os
import sys

import bpy  # must come first: it makes bmesh and mathutils importable
import bmesh
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
OUT = os.path.join(ROOT, 'src', 'app', 'avatar', 'avatar.glb')

# ---------------------------------------------------------------- dimensions
HEAD_W, HEAD_D = .65, .575          # half width (x) and half depth (y)
HEAD_ZC = 1.42                      # widest line of the head (just below its middle)
HEAD_TOP, HEAD_BOT = .58, .44       # extents above and below the widest line
HEAD_N_TOP, HEAD_N_BOT = 2.55, 1.95   # superellipse exponents: domed top, flatter bottom
SHOULDER_Z = .90
FACE_BOX = (-.65, .85, 1.3)         # planar face texture: x0, z0, size (square)


def srgb(h):
    """'#RRGGBB' -> linear RGBA for Blender."""
    def lin(c):
        c /= 255
        return c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
    return (lin(int(h[1:3], 16)), lin(int(h[3:5], 16)), lin(int(h[5:7], 16)), 1.0)


# ---------------------------------------------------------------- scene helpers
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def link(obj):
    bpy.context.scene.collection.objects.link(obj)
    return obj


def mesh_obj(name, bm, mat=None, subsurf=1, smooth=True):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    obj = link(bpy.data.objects.new(name, me))
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    if mat:
        me.materials.append(mat)
    if subsurf:
        m = obj.modifiers.new('subsurf', 'SUBSURF')
        m.levels = m.render_levels = subsurf
    return obj


def apply_mods(obj):
    bpy.context.view_layer.objects.active = obj
    for m in list(obj.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)


# ---------------------------------------------------------------- shape builders
def superellipsoid(name, a, b_top, b_bot, c, n_top, n_bot=None, seg=48, rings=36, mat=None, subsurf=1,
                   center=(0, 0, 0), n_xy=None, flatten_bottom=0.0):
    """Rounded blob: half sizes a (x), c (y) and b_top/b_bot (z above/below the centre)."""
    n_bot = n_bot or n_top
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=1)
    for v in bm.verts:
        d = v.co.normalized()
        top = d.z >= 0
        n = n_top if top else n_bot
        b = b_top if top else b_bot
        nx = n_xy or n
        # radius along d that lands on |x/a|^nx + |y/c|^nx + |z/b|^n = 1 (approximately, via a 2-step blend)
        rxy = (abs(d.x / a) ** nx + abs(d.y / c) ** nx) ** (1 / nx)
        r = (rxy ** n + abs(d.z / b) ** n) ** (-1 / n)
        p = d * r
        if not top and flatten_bottom:
            k = -p.z / b
            p.z *= 1 - flatten_bottom * k ** 4
        v.co = p + Vector(center)
    return mesh_obj(name, bm, mat, subsurf)


def revolve(name, profile, seg=48, sy=1.0, mat=None, subsurf=1, cap_top=True, cap_bot=True, center=(0, 0, 0)):
    """Lathe a (radius, z) profile around Z. sy squashes depth (y)."""
    bm = bmesh.new()
    rings = []
    for r, z in profile:
        ring = [bm.verts.new((center[0] + r * math.cos(t), center[1] + r * math.sin(t) * sy, center[2] + z))
                for t in (2 * math.pi * i / seg for i in range(seg))]
        rings.append(ring)
    for r0, r1 in zip(rings, rings[1:]):
        for i in range(seg):
            bm.faces.new((r0[i], r0[(i + 1) % seg], r1[(i + 1) % seg], r1[i]))
    if cap_bot:
        bm.faces.new(list(reversed(rings[0])))
    if cap_top:
        bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return mesh_obj(name, bm, mat, subsurf)


def tube_between(name, p0, p1, profile, seg=32, mat=None, subsurf=1, caps=(True, True)):
    """A revolved profile (radius, t in 0..1) laid along the segment p0 -> p1."""
    p0, p1 = Vector(p0), Vector(p1)
    L = (p1 - p0).length
    obj = revolve(name, [(r, t * L) for r, t in profile], seg=seg, mat=mat, subsurf=subsurf,
                  cap_bot=caps[0], cap_top=caps[1])
    rot = Vector((0, 0, 1)).rotation_difference((p1 - p0).normalized())
    obj.data.transform(rot.to_matrix().to_4x4())
    obj.data.transform(Matrix.Translation(p0))
    return obj


def torus(name, R, r, center, scale=(1, 1, 1), mat=None, seg=48, rseg=12, rot=None, subsurf=1):
    bm = bmesh.new()
    verts = []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        row = []
        for j in range(rseg):
            b = 2 * math.pi * j / rseg
            p = Vector(((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * math.sin(b)))
            row.append(bm.verts.new(p))
        verts.append(row)
    for i in range(seg):
        for j in range(rseg):
            a, b = verts[i][j], verts[(i + 1) % seg][j]
            c, d = verts[(i + 1) % seg][(j + 1) % rseg], verts[i][(j + 1) % rseg]
            bm.faces.new((a, b, c, d))
    obj = mesh_obj(name, bm, mat, subsurf)
    m = Matrix.Diagonal(Vector(scale)).to_4x4()
    if rot:
        m = rot @ m
    obj.data.transform(m)
    obj.data.transform(Matrix.Translation(Vector(center)))
    return obj


def displace(obj, strength, size=.25, seed=1):
    """Very soft lumps for fabric folds (applied into the mesh)."""
    tex = bpy.data.textures.new(obj.name + '_folds', 'CLOUDS')
    tex.noise_scale = size
    tex.noise_depth = 1
    m = obj.modifiers.new('folds', 'DISPLACE')
    m.texture = tex
    m.strength = strength
    m.mid_level = .5


# ---------------------------------------------------------------- materials
def material(name, hexcol, rough, sheen=0.0, coat=0.0, coat_rough=.5):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = srgb(hexcol)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = 0.0
    if 'Sheen Weight' in b.inputs:
        b.inputs['Sheen Weight'].default_value = sheen
        b.inputs['Sheen Roughness'].default_value = .6
    if 'Coat Weight' in b.inputs:
        b.inputs['Coat Weight'].default_value = coat
        b.inputs['Coat Roughness'].default_value = coat_rough
    if 'Specular IOR Level' in b.inputs:
        b.inputs['Specular IOR Level'].default_value = .3
    m.diffuse_color = srgb(hexcol)
    return m


# ---------------------------------------------------------------- build
def build():
    reset()
    M = {
        'skin': material('skin', '#E8322B', .6, sheen=.2, coat=.1, coat_rough=.6),
        'shirt': material('shirt', '#F2EEE4', .85),
        'trousers': material('trousers', '#1F2B4A', .85),
        'shoeUpper': material('shoeUpper', '#F5F5F2', .5, sheen=.1),
        'shoeSole': material('shoeSole', '#E9E6DF', .6),
        'face': material('face', '#FFFFFF', .55),
    }
    parts = {}  # name -> (object, bone)

    def add(obj, bone):
        parts[obj.name] = (obj, bone)
        return obj

    # --- head: a soft bun, widest just below the middle, domed top, flatter bottom
    head = superellipsoid('headShape', HEAD_W, HEAD_TOP, HEAD_BOT, HEAD_D, HEAD_N_TOP, HEAD_N_BOT,
                          seg=36, rings=30, mat=M['skin'], center=(0, 0, HEAD_ZC), flatten_bottom=.05)
    add(head, 'head')
    apply_mods(head)
    # --- face decal: a copy of the front of the head, nudged out, with UVs projected from the front
    face = head.copy()
    face.data = head.data.copy()
    face.name = face.data.name = 'face'
    link(face)
    bm = bmesh.new()
    bm.from_mesh(face.data)
    kill = [v for v in bm.verts if v.co.y > -.18 or v.co.z < .98 or v.co.z > 1.95]
    bmesh.ops.delete(bm, geom=kill, context='VERTS')
    uv = bm.loops.layers.uv.verify()
    x0, z0, size = FACE_BOX
    for f in bm.faces:
        for lp in f.loops:
            co = lp.vert.co
            lp[uv].uv = ((co.x - x0) / size, (co.z - z0) / size)
    for v in bm.verts:
        v.co += v.normal * .004
    bm.to_mesh(face.data)
    bm.free()
    face.data.materials.clear()
    face.data.materials.append(M['face'])
    add(face, 'head')

    # --- neck stub filling the collar
    add(revolve('neck', [(.13, .93), (.135, 1.0), (.12, 1.04)], seg=32, mat=M['skin'], subsurf=1), 'spine')

    # --- t-shirt: rounded body, gently flared hem, crew-neck rim
    shirt = revolve('shirt', [(.30, .545), (.445, .545), (.452, .565), (.43, .615), (.415, .70), (.405, .78),
                              (.385, .83), (.35, .875), (.30, .915), (.23, .955), (.16, .982), (.10, .995)],
                    seg=40, sy=.64, mat=M['shirt'], subsurf=1, cap_top=True, cap_bot=True)
    displace(shirt, .012, size=.18)
    add(shirt, 'spine')
    add(torus('collar', .145, .028, (0, 0, .985), scale=(1, .78, 1), mat=M['shirt'], seg=40, rseg=10, subsurf=0), 'spine')

    # --- arms: short flared sleeve, red arm, mitten hand (palm + thumb lobe)
    for s, side in ((1, 'L'), (-1, 'R')):
        sh = (s * .25, 0, .86)
        elbow = (s * .43, 0, .685)
        sleeve = tube_between(f'sleeve.{side}', sh, elbow, [(.11, 0), (.145, .3), (.162, .72), (.168, .9), (.15, 1.0)],
                              seg=24, mat=M['shirt'], subsurf=1, caps=(True, True))
        add(sleeve, f'shoulder.{side}')
        add(tube_between(f'arm.{side}', (s * .38, 0, .75), (s * .54, 0, .64), [(.088, 0), (.088, .5), (.084, 1.0)],
                         seg=16, mat=M['skin'], subsurf=1), f'shoulder.{side}')
        hand_c = (s * .575, -.01, .595)
        add(superellipsoid(f'palm.{side}', .118, .13, .12, .1, 2.6, seg=18, rings=14, mat=M['skin'],
                           center=hand_c), f'hand.{side}')
        th = superellipsoid(f'thumb.{side}', .055, .075, .07, .052, 2.2, seg=14, rings=10, mat=M['skin'])
        th.data.transform(Matrix.Rotation(s * -.5, 4, 'Y'))
        th.data.transform(Matrix.Translation(Vector((hand_c[0] - s * .095, hand_c[1] - .055, hand_c[2] + .025))))
        add(th, f'hand.{side}')

    # --- trousers: hip block, two slightly flared legs split at the knee, turned-up cuffs
    add(revolve('trouserHips', [(.30, .40), (.385, .41), (.395, .47), (.39, .56), (.30, .57)], seg=32, sy=.62,
                mat=M['trousers'], subsurf=1), 'hips')
    for s, side in ((1, 'L'), (-1, 'R')):
        x = s * .168
        add(revolve(f'trouserThigh.{side}', [(.165, .27), (.166, .30), (.162, .40), (.155, .47)], seg=28, sy=.92,
                    mat=M['trousers'], subsurf=1, center=(x, 0, 0)), f'thigh.{side}')
        add(revolve(f'trouserShin.{side}', [(.165, .185), (.172, .20), (.168, .26), (.165, .3), (.15, .31)], seg=28, sy=.92,
                    mat=M['trousers'], subsurf=1, center=(x, 0, 0)), f'shin.{side}')
        add(torus(f'cuff.{side}', .167, .02, (x, 0, .2), scale=(1, .92, 1), mat=M['trousers'], seg=36, rseg=8, subsurf=0), f'shin.{side}')
        # sneakers: rounded white upper on a thicker off-white sole, tongue and lace hints
        fx = s * .235
        add(superellipsoid(f'shoeUpper.{side}', .17, .095, .075, .25, 2.5, 3.6, seg=22, rings=14,
                           mat=M['shoeUpper'], center=(fx, -.05, .11)), f'foot.{side}')
        add(superellipsoid(f'shoeSole.{side}', .174, .035, .035, .256, 3.2, 4.0, seg=22, rings=10,
                           mat=M['shoeSole'], center=(fx, -.053, .038)), f'foot.{side}')
        add(superellipsoid(f'tongue.{side}', .07, .03, .02, .06, 2.4, seg=14, rings=8, mat=M['shoeUpper'],
                           center=(fx, -.13, .185)), f'foot.{side}')
        for k, dz in enumerate((0, .03)):
            lace = tube_between(f'lace{k}.{side}', (fx - .055, -.20 + k * .035, .172 + dz * .7), (fx + .055, -.20 + k * .035, .172 + dz * .7),
                                [(.011, 0), (.011, 1)], seg=8, mat=M['shoeSole'], subsurf=0)
            add(lace, f'foot.{side}')

    # --- apply modifiers on everything before rigging
    for name, (obj, bone) in parts.items():
        if obj.modifiers:
            apply_mods(obj)

    # --- cylindrical UVs on every part (for the clay-noise and fabric-weave normal maps)
    for name, (obj, bone) in parts.items():
        if name == 'face':
            continue
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        uv = bm.loops.layers.uv.verify()
        c = sum((v.co for v in bm.verts), Vector()) / max(1, len(bm.verts))
        for f in bm.faces:
            us = [math.atan2(lp.vert.co.y - c.y, lp.vert.co.x - c.x) / (2 * math.pi) + .5 for lp in f.loops]
            wrap = max(us) - min(us) > .5          # keep each face on one side of the seam
            for lp, u in zip(f.loops, us):
                lp[uv].uv = ((u + 1 if wrap and u < .5 else u) * 4, lp.vert.co.z * 4)
        bm.to_mesh(obj.data)
        bm.free()

    # --- armature: root > hips > spine > head; spine > shoulder > hand; hips > thigh > shin > foot
    arm_data = bpy.data.armatures.new('rig')
    rig = link(bpy.data.objects.new('rig', arm_data))
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    eb = arm_data.edit_bones

    def bone(name, head_, tail, parent=None):
        b = eb.new(name)
        b.head, b.tail = head_, tail
        if parent:
            b.parent = eb[parent]
        return b

    bone('root', (0, 0, 0), (0, 0, .15))
    bone('hips', (0, 0, .48), (0, 0, .56), 'root')
    bone('spine', (0, 0, .56), (0, 0, .95), 'hips')
    bone('head', (0, 0, .98), (0, 0, 1.4), 'spine')
    for s, side in ((1, 'L'), (-1, 'R')):
        bone(f'shoulder.{side}', (s * .27, 0, .85), (s * .45, 0, .68), 'spine')
        bone(f'hand.{side}', (s * .54, 0, .68), (s * .56, 0, .55), f'shoulder.{side}')
        bone(f'thigh.{side}', (s * .175, 0, .48), (s * .175, 0, .3), 'hips')
        bone(f'shin.{side}', (s * .175, 0, .3), (s * .175, 0, .15), f'thigh.{side}')
        bone(f'foot.{side}', (s * .2, 0, .15), (s * .22, -.2, .06), f'shin.{side}')
    bpy.ops.object.mode_set(mode='OBJECT')

    # rigid toy-style binding: each mesh follows one bone
    bpy.context.view_layer.update()
    for name, (obj, bname) in parts.items():
        mw = obj.matrix_world.copy()
        obj.parent = rig
        obj.parent_type = 'BONE'
        obj.parent_bone = bname
        bpy.context.view_layer.update()
        obj.matrix_world = mw

    tris = sum(len(p.vertices) - 2 for o, _ in parts.values() for p in o.data.polygons)
    print(f'[avatar] meshes={len(parts)} triangles={tris}')
    big = sorted(((sum(len(p.vertices) - 2 for p in o.data.polygons), n) for n, (o, _) in parts.items()), reverse=True)[:6]
    print('[avatar] largest:', big)
    return rig, parts, tris


def export(path=OUT):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_apply=True, export_yup=True,
                              export_materials='EXPORT', export_texcoords=True, export_normals=True,
                              export_skins=False, export_animations=False, export_extras=False)
    print(f'[avatar] wrote {os.path.relpath(path, ROOT)} ({os.path.getsize(path) // 1024} KB)')


if __name__ == '__main__':
    build()
    export(sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else OUT)
