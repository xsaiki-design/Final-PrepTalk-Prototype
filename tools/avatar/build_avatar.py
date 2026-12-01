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


def revolve(name, profile, seg=48, sy=1.0, mat=None, subsurf=1, cap_top=True, cap_bot=True, center=(0, 0, 0), deform=None):
    """Lathe a (radius, z) profile around Z. sy squashes depth (y). deform(t, z) scales the radius
    at angle t (front of the body is t = 3*pi/2) and height z, for creases and folds."""
    bm = bmesh.new()
    rings = []
    for r, z in profile:
        ring = []
        for i in range(seg):
            t = 2 * math.pi * i / seg
            rr = r * (deform(t, z) if deform else 1)
            ring.append(bm.verts.new((center[0] + rr * math.cos(t), center[1] + rr * math.sin(t) * sy, center[2] + z)))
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


def blobs(name, elems, mat, res=.012, decimate=None, smooth=4):
    """One seamless soft shape from overlapping ellipsoids (Blender metaballs), converted to a mesh.
    elems: (centre, half sizes (x, y, z), optional rotation Matrix). Half sizes are the visible surface."""
    mb = bpy.data.metaballs.new(name + '_mb')
    mb.resolution = mb.render_resolution = res
    mb.threshold = .6
    tmp = link(bpy.data.objects.new(name + '_mb', mb))
    for e in elems:
        co, half = e[0], e[1]
        R = max(half) / .575                    # a metaball's surface sits at about 0.575 x its radius
        el = mb.elements.new(type='ELLIPSOID')
        el.co, el.radius, el.stiffness = co, R, 2.0
        el.size_x, el.size_y, el.size_z = (h / max(half) for h in half)
        if len(e) > 2:
            el.rotation = e[2].to_quaternion()
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(dg))
    me.name = name
    bpy.data.objects.remove(tmp)
    obj = link(bpy.data.objects.new(name, me))
    for p in me.polygons:
        p.use_smooth = True
    me.materials.append(mat)
    if decimate:
        d = obj.modifiers.new('decimate', 'DECIMATE')
        d.ratio = decimate
    if smooth:
        sm = obj.modifiers.new('smooth', 'SMOOTH')
        sm.factor, sm.iterations = .5, smooth
    return obj


def chain(p0, p1, r0, r1, n=4, flat=1.0):
    """Ellipsoid blobs along a segment, radius r0 -> r1: a smooth tapered tube."""
    p0, p1 = Vector(p0), Vector(p1)
    return [(tuple(p0.lerp(p1, i / (n - 1))), (r, r * flat, r)) for i, r in ((i, r0 + (r1 - r0) * i / (n - 1)) for i in range(n))]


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



# ---------------------------------------------------------------- outfits
# Each outfit is a set of meshes named outfit_<id>_<part>, hidden by default. The app shows the set for the
# chosen outfit and hides the base pieces it covers. Materials: 'shirt' is recoloured with the chosen top
# colour; the others (fur, gold, black, santaRed, wizardPurple, accent, cream) keep their own colours.
SHIRT_PROFILE = [(.30, .545), (.445, .545), (.452, .565), (.43, .615), (.415, .70), (.408, .78),
                 (.40, .83), (.375, .875), (.33, .918), (.27, .948), (.2, .972), (.13, .99), (.09, .996)]
SHIRT_SY = .64


def torso_r(z, grow=0.0):
    """Radius of the shirt's body at height z (outer part of the profile)."""
    pts = SHIRT_PROFILE[1:]
    if z <= pts[0][1]:
        return pts[0][0] + grow
    for (r0, z0), (r1, z1) in zip(pts, pts[1:]):
        if z0 <= z <= z1:
            return r0 + (r1 - r0) * (z - z0) / (z1 - z0) + grow
    return pts[-1][0] + grow


def front_y(x, z, grow=0.0):
    """y of the shirt surface in front (the character faces -y)."""
    r = torso_r(z, grow)
    return -math.sqrt(max(r * r - x * x, 0.0)) * SHIRT_SY


def panel(name, z0, z1, half_w, mat, xc=0.0, grow=.02, rows=12, cols=8, thick=.012, subsurf=1):
    """A patch that follows the front of the body: rows from z0 to z1, half width half_w(z)."""
    bm = bmesh.new()
    grid = []
    for i in range(rows + 1):
        z = z0 + (z1 - z0) * i / rows
        w = max(half_w(z), .002)
        row = []
        for j in range(cols + 1):
            x = xc - w + 2 * w * j / cols
            row.append(bm.verts.new((x, front_y(x, z, grow), z)))
        grid.append(row)
    for i in range(rows):
        for j in range(cols):
            bm.faces.new((grid[i][j], grid[i][j + 1], grid[i + 1][j + 1], grid[i + 1][j]))
    obj = mesh_obj(name, bm, mat, subsurf=0)
    if thick:
        so = obj.modifiers.new('thick', 'SOLIDIFY')
        so.thickness, so.offset = thick, 1
    if subsurf:
        m = obj.modifiers.new('subsurf', 'SUBSURF')
        m.levels = subsurf
    return obj


def star(name, r, depth, mat):
    bm = bmesh.new()
    pts = [bm.verts.new(((r if k % 2 == 0 else r * .45) * math.cos(math.pi / 2 + k * math.pi / 5), 0,
                         (r if k % 2 == 0 else r * .45) * math.sin(math.pi / 2 + k * math.pi / 5))) for k in range(10)]
    f = bm.faces.new(pts)
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    for v in ext['geom']:
        if isinstance(v, bmesh.types.BMVert):
            v.co.y -= depth
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    obj = mesh_obj(name, bm, mat, subsurf=0, smooth=False)
    b = obj.modifiers.new('bevel', 'BEVEL')
    b.width, b.segments = depth * .4, 2
    return obj


def aligned(v):
    """Rotation taking +Z onto direction v."""
    return Vector((0, 0, 1)).rotation_difference(Vector(v).normalized()).to_matrix().to_4x4()


def add_outfits(M, add):
    W = lambda s: (s * .585, -.01, .675)            # wrist, where long sleeves end
    ARM = lambda s: (s * .2, 0, -.135)              # forearm direction

    # --- hoodie: a roomier body with a ribbed hem, a soft hood bunched behind the neck, kangaroo pocket,
    #     drawstrings, ribbed cuffs (the long sleeves come from sleeveLong)
    add(revolve('outfit_hoodie_body', [(.3, .53), (.455, .53), (.462, .545), (.455, .575), (.44, .62), (.425, .7)]
                + [(r + .018, z) for r, z in SHIRT_PROFILE[5:]], seg=32, sy=SHIRT_SY, mat=M['shirt'], subsurf=1), 'spine')
    add(torus('outfit_hoodie_hem', .452, .022, (0, 0, .55), scale=(1, SHIRT_SY + .02, 1), mat=M['shirt'], seg=56, rseg=8, subsurf=0), 'spine')
    hood = []
    for k in range(9):
        a = math.pi * (.08 + .84 * k / 8)          # around the back of the neck
        x, y = .2 * math.cos(a), .2 * math.sin(a) * .9 + .03
        r = .085 + .045 * math.sin(math.pi * k / 8)
        hood.append(((x, y, .985 + .03 * math.sin(math.pi * k / 8)), (r, r * .85, r * .8)))
    hood.append(((0, .2, .93), (.13, .07, .1)))     # the hood's fold hanging down the back
    add(blobs('outfit_hoodie_hood', hood, M['shirt'], decimate=.2), 'spine')
    add(panel('outfit_hoodie_pocket', .585, .72, lambda z: .2 - (z - .585) * .45, M['shirt'], grow=.028, rows=6, cols=8, thick=.016), 'spine')
    for s in (1, -1):
        x = s * .06
        add(tube_between(f'outfit_hoodie_string{s > 0 and "L" or "R"}', (x, front_y(x, .955, .04), .955), (x + s * .01, front_y(x, .82, .04), .82),
                         [(.009, 0), (.009, 1)], seg=8, mat=M['cream'], subsurf=0), 'spine')
        add(superellipsoid(f'outfit_hoodie_aglet{s > 0 and "L" or "R"}', .014, .02, .02, .014, 2, seg=10, rings=8, mat=M['cream'],
                           center=(x + s * .01, front_y(x, .81, .045), .81), subsurf=0), 'spine')
    for s, side in ((1, 'L'), (-1, 'R')):
        c = torus(f'outfit_hoodie_cuff.{side}', .1, .024, (0, 0, 0), mat=M['shirt'], seg=32, rseg=8, subsurf=0)
        c.data.transform(aligned(ARM(s)))
        c.data.transform(Matrix.Translation(Vector(W(s))))
        add(c, f'shoulder.{side}')

    # --- blazer: tailored body over a cream shirt V with a tie, rolled lapels, two buttons, a pocket line
    add(revolve('outfit_blazer_body', [(.3, .5), (.45, .5), (.455, .52)] + [(r + .02, z) for r, z in SHIRT_PROFILE[3:]],
                seg=32, sy=SHIRT_SY, mat=M['shirt'], subsurf=1), 'spine')
    vw = lambda z: .155 * (z - .64) / (.985 - .64)
    add(panel('outfit_blazer_shirtV', .64, .985, vw, M['cream'], grow=.024, rows=10, cols=6, thick=.006), 'spine')
    add(panel('outfit_blazer_tie', .7, .965, lambda z: .028 + .012 * (z < .74) * (.74 - z) / .04, M['accent'], grow=.03, rows=8, cols=3, thick=.01), 'spine')
    for s, side in ((1, 'L'), (-1, 'R')):
        lap = []
        for k in range(7):
            z = .66 + (.975 - .66) * k / 6
            x = s * (vw(z) + .03)
            lap.append(((x, front_y(x, z, .04), z), (.045, .02, .05)))
        add(blobs(f'outfit_blazer_lapel.{side}', lap, M['shirt'], res=.008, decimate=.2), 'spine')
    for z in (.6, .55):
        add(superellipsoid(f'outfit_blazer_button{int(z * 100)}', .016, .016, .016, .008, 2, seg=12, rings=8, mat=M['black'],
                           center=(0, front_y(0, z, .03), z), subsurf=0), 'spine')
    add(panel('outfit_blazer_pocket', .8, .812, lambda z: .06, M['black'], xc=.25, grow=.026, rows=1, cols=4, thick=.004, subsurf=0), 'spine')

    # --- Santa suit: red body, fluffy fur hem, front stripe, collar and cuffs, black belt and gold buckle, black boots
    add(revolve('outfit_santa_body', [(.3, .52), (.45, .52)] + [(r + .02, z) for r, z in SHIRT_PROFILE[2:]],
                seg=32, sy=SHIRT_SY, mat=M['santaRed'], subsurf=1), 'spine')
    fur = lambda name, *a, **k: (lambda o: (displace(o, .02, size=.04), o)[1])(torus(name, *a, **k))
    add(fur('outfit_santa_hem', .462, .045, (0, 0, .545), scale=(1, SHIRT_SY + .03, 1), mat=M['fur'], seg=72, rseg=10, subsurf=0), 'spine')
    add(fur('outfit_santa_collar', .17, .05, (0, 0, .99), scale=(1, .8, 1), mat=M['fur'], seg=28, rseg=8, subsurf=1), 'spine')
    stripe = panel('outfit_santa_stripe', .57, .965, lambda z: .045, M['fur'], grow=.03, rows=10, cols=3, thick=.025)
    displace(stripe, .01, size=.03)
    add(stripe, 'spine')
    add(revolve('outfit_santa_belt', [(.44, .625), (.452, .63), (.452, .69), (.44, .695)], seg=48, sy=SHIRT_SY + .01, mat=M['black'], subsurf=1,
                cap_top=False, cap_bot=False), 'spine')
    add(superellipsoid('outfit_santa_buckle', .07, .05, .05, .02, 4, seg=16, rings=10, mat=M['gold'],
                       center=(0, front_y(0, .66, .045), .66), subsurf=0), 'spine')
    for s, side in ((1, 'L'), (-1, 'R')):
        c = fur(f'outfit_santa_cuff.{side}', .108, .04, (0, 0, 0), mat=M['fur'], seg=24, rseg=8, subsurf=1)
        c.data.transform(aligned(ARM(s)))
        c.data.transform(Matrix.Translation(Vector(W(s))))
        add(c, f'shoulder.{side}')
        fx = s * .235
        add(superellipsoid(f'outfit_santa_boot.{side}', .175, .2, .06, .255, 2.4, 3.6, seg=18, rings=14, mat=M['black'],
                           center=(fx, -.045, .1)), f'foot.{side}')
        add(fur(f'outfit_santa_bootfur.{side}', .175, .045, (s * .2, 0, .27), scale=(1, .95, 1), mat=M['fur'], seg=24, rseg=8, subsurf=1), f'foot.{side}')

    # --- wizard robe: floor-length with soft folds, bell sleeves with gold trim, a gold rope belt with tassels, stars
    robe_prof = [(.001, .035), (.52, .035), (.535, .065), (.5, .2), (.47, .4), (.45, .55), (.432, .7), (.418, .8),
                 (.392, .87), (.335, .925), (.255, .962), (.165, .988), (.1, 1.0)]
    folds = lambda t, z: 1 + .03 * math.sin(7 * t) * max(0, (.75 - z) / .75)
    add(revolve('outfit_wizard_robe', robe_prof, seg=44, sy=.7, mat=M['wizardPurple'], subsurf=1, deform=folds), 'spine')
    add(torus('outfit_wizard_belt', .445, .02, (0, 0, .7), scale=(1, .7, 1), mat=M['gold'], seg=56, rseg=8, subsurf=0), 'spine')
    for k, (dx, dz) in enumerate(((.05, .62), (.09, .58))):
        add(tube_between(f'outfit_wizard_cord{k}', (.3, -.32, .69), (.3 + dx, -.33, dz), [(.012, 0), (.012, 1)], seg=8, mat=M['gold'], subsurf=0), 'spine')
        add(superellipsoid(f'outfit_wizard_tassel{k}', .025, .02, .045, .025, 2, seg=12, rings=10, mat=M['gold'],
                           center=(.3 + dx, -.33, dz - .03), subsurf=0), 'spine')
    for s, side in ((1, 'L'), (-1, 'R')):
        add(tube_between(f'outfit_wizard_sleeve.{side}', (s * .2, 0, .815), (s * .52, -.01, .64),
                         [(.06, 0), (.12, .12), (.15, .4), (.2, .75), (.235, .96), (.225, 1.0), (.2, .99)],
                         seg=28, mat=M['wizardPurple'], subsurf=1), f'shoulder.{side}')
        ring = torus(f'outfit_wizard_trim.{side}', .228, .016, (0, 0, 0), mat=M['gold'], seg=40, rseg=8, subsurf=0)
        ring.data.transform(aligned((s * .32, -.01, -.175)))
        ring.data.transform(Matrix.Translation(Vector((s * .515, -.01, .643))))
        add(ring, f'shoulder.{side}')
    for k, (a, z, r) in enumerate(((.35, .32, .06), (-.55, .48, .07), (.15, .15, .045), (-.95, .2, .05), (1.0, .55, .05), (-.2, .82, .04))):
        st = star(f'outfit_wizard_star{k}', r, .012, M['gold'])
        rr = next(rp for rp, zp in robe_prof[::-1] if zp <= z + .05) if False else None
        # place on the robe surface, facing outward
        R = [p for p in robe_prof if p[1] >= z]
        rad = (R[0][0] if R else .45) * (1 + .03 * math.sin(7 * (1.5 * math.pi + a)) * max(0, (.75 - z) / .75)) + .004
        st.data.transform(Matrix.Rotation(a, 4, 'Z'))
        st.data.transform(Matrix.Translation(Vector((rad * math.sin(a), -rad * math.cos(a) * .7, z))))
        add(st, 'spine')


# ---------------------------------------------------------------- build
def build():
    reset()
    M = {
        'skin': material('skin', '#E8322B', .6, sheen=.2, coat=.1, coat_rough=.6),
        'shirt': material('shirt', '#F2EEE4', .85),
        'trousers': material('trousers', '#1F2B4A', .85),
        'shoeUpper': material('shoeUpper', '#F5F5F2', .5, sheen=.1),
        'shoeSole': material('shoeSole', '#E9E6DF', .6),
        'shoeTread': material('shoeTread', '#D6D0C4', .7),
        'fur': material('fur', '#F7F4EE', .95, sheen=1.0),
        'gold': material('gold', '#E3AE3A', .35),
        'black': material('black', '#26262A', .45, coat=.4),
        'santaRed': material('santaRed', '#C8312E', .85, sheen=.3),
        'wizardPurple': material('wizardPurple', '#4B3A8C', .8, sheen=.3),
        'accent': material('accent', '#B0503A', .7),
        'cream': material('cream', '#F6F3EC', .8),
        'face': material('face', '#FFFFFF', .55),
    }
    parts = {}  # name -> (object, bone)

    def add(obj, bone):
        parts[obj.name] = (obj, bone)
        return obj

    # --- head: a soft bun, widest just below the middle, domed top, flatter bottom
    head = superellipsoid('headShape', HEAD_W, HEAD_TOP, HEAD_BOT, HEAD_D, HEAD_N_TOP, HEAD_N_BOT,
                          seg=30, rings=22, mat=M['skin'], center=(0, 0, HEAD_ZC), flatten_bottom=.05)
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
    shirt = revolve('shirt', [(.30, .545), (.445, .545), (.452, .565), (.43, .615), (.415, .70), (.408, .78),
                              (.40, .83), (.375, .875), (.33, .918), (.27, .948), (.2, .972), (.13, .99), (.09, .996)],
                    seg=40, sy=.64, mat=M['shirt'], subsurf=1, cap_top=True, cap_bot=True,
                    deform=lambda t, z: 1 - .022 * math.exp(-((z - .66) / .03) ** 2) * abs(math.cos(t))      # waist fold at the sides
                                          - .03 * math.exp(-((z - .80) / .035) ** 2) * max(0, abs(math.cos(t)) - .55))  # armpit folds
    displace(shirt, .016, size=.14)
    add(shirt, 'spine')
    add(torus('collar', .145, .028, (0, 0, .985), scale=(1, .78, 1), mat=M['shirt'], seg=40, rseg=10, subsurf=0), 'spine')

    # --- arms: one seamless arm + mitten (the thumb melts into the palm, no wrist joint),
    #     soft rounded sleeves, and a hidden long sleeve that long-sleeve outfits switch on
    for s, side in ((1, 'L'), (-1, 'R')):
        hand_c = (s * .615, -.012, .605)
        arm = chain((s * .38, 0, .76), (s * .56, -.005, .665), .086, .092, n=5) + [
            (hand_c, (.118, .1, .13)),                                                        # mitten palm
            ((s * .585, -.01, .675), (.098, .088, .07)),                                     # soft wrist blend
            ((hand_c[0] - s * .1, hand_c[1] - .07, hand_c[2] + .03), (.058, .054, .076),     # thumb lobe
             Matrix.Rotation(s * .45, 3, 'Y') @ Matrix.Rotation(-.35, 3, 'X')),
        ]
        add(blobs(f'arm.{side}', arm, M['skin'], decimate=.28), f'shoulder.{side}')
        # short sleeve: a soft tube that starts inside the body and ends in a gently rolled hem
        # the sleeve's top edge continues the shoulder slope; it starts thin inside the body and is
        # flattened front-to-back to the shirt's depth, so it reads as part of the shirt, not a separate oval
        sl = tube_between(f'sleeve.{side}', (s * .2, 0, .815), (s * .46, 0, .69),
                          [(.06, 0), (.1, .15), (.128, .32), (.142, .55), (.15, .82), (.148, .93), (.137, 1.0), (.122, .985)],
                          seg=24, mat=M['shirt'], subsurf=1, caps=(True, True))
        sl.data.transform(Matrix.Diagonal(Vector((1, .8, 1, 1))))
        add(sl, f'shoulder.{side}')
        add(blobs(f'sleeveLong.{side}', chain((s * .24, 0, .83), (s * .43, -.004, .72), .11, .148, n=3, flat=.8)
                  + chain((s * .4, -.003, .76), (s * .56, -.006, .675), .108, .104, n=4), M['shirt'], decimate=.2), f'shoulder.{side}')

    # --- trousers: hip block, one smooth slightly flared tube per leg with a soft turned-up hem and a front crease
    add(revolve('trouserHips', [(.30, .40), (.385, .41), (.395, .47), (.39, .56), (.30, .57)], seg=32, sy=.62,
                mat=M['trousers'], subsurf=1), 'hips')
    for s, side in ((1, 'L'), (-1, 'R')):
        x = s * .168
        crease = lambda t, z: 1 + .035 * math.exp(-((t - 1.5 * math.pi) / .13) ** 2) * (z > .245)
        add(revolve(f'trouserLeg.{side}', [(.15, .18), (.172, .185), (.18, .205), (.178, .23), (.17, .245), (.168, .3),
                                           (.163, .38), (.157, .46), (.15, .49)], seg=32, sy=.92,
                    mat=M['trousers'], subsurf=1, center=(x, 0, 0), deform=crease), f'thigh.{side}')
        # sneakers: rounded white upper on a thicker off-white sole, tongue and lace hints
        fx = s * .235
        add(superellipsoid(f'shoeUpper.{side}', .17, .095, .075, .25, 2.5, 3.6, seg=22, rings=14,
                           mat=M['shoeUpper'], center=(fx, -.05, .11)), f'foot.{side}')
        add(superellipsoid(f'shoeSole.{side}', .174, .035, .035, .256, 3.2, 4.0, seg=22, rings=10,
                           mat=M['shoeSole'], center=(fx, -.053, .038)), f'foot.{side}')
        add(superellipsoid(f'tongue.{side}', .07, .03, .02, .06, 2.4, seg=14, rings=8, mat=M['shoeUpper'],
                           center=(fx, -.13, .185)), f'foot.{side}')
        for k in range(5):
            add(superellipsoid(f'tread{k}.{side}', .135, .006, .004, .016, 3.0, seg=10, rings=6, mat=M['shoeTread'],
                               center=(fx, -.053 - .19 + k * .095, .006), subsurf=0), f'foot.{side}')
        for k, dz in enumerate((0, .03)):
            lace = tube_between(f'lace{k}.{side}', (fx - .055, -.20 + k * .035, .172 + dz * .7), (fx + .055, -.20 + k * .035, .172 + dz * .7),
                                [(.011, 0), (.011, 1)], seg=8, mat=M['shoeSole'], subsurf=0)
            add(lace, f'foot.{side}')

    add_outfits(M, add)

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
        bone(f'hand.{side}', (s * .59, 0, .68), (s * .61, 0, .55), f'shoulder.{side}')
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
    big = sorted(((sum(len(p.vertices) - 2 for p in o.data.polygons), n) for n, (o, _) in parts.items()), reverse=True)[:16]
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
