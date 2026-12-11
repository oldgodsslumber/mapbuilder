"""Map Builder asset pipeline: a detailed model (Hunyuan3D export, scan, kitbash) -> a light,
flat-coloured GLB the map's 3D view can drop in, plus a before/after preview picture.

Run it through Blender (4.2 or later), with no window:

    blender -b --factory-startup -P tools/asset_pipeline.py -- MODEL.glb [options]

or drag a model onto tools/make-asset.bat.  Options:

    --id NAME          asset id (default: the file name)
    --name TEXT        name to show in the app (default: from the id)
    --tris N           triangle budget for the close-up version (default 1200)
    --lod1 F           far version as a fraction of that (default 0.3; 0 = none)
    --colors K         palette size (default 8; 0 = keep every face's own colour)
    --tint auto|none|I which palette colour the map may repaint, e.g. a car's body colour
                       (auto = the colour covering the most area)
    --height M / --length M / --width M
                       real size in metres (pick one); Hunyuan exports are about 2 units across
    --up y|z           which axis is up in the file (default: y for STL/PLY, which Hunyuan writes
                       Y-up; GLB/OBJ/FBX are already converted on import). 3D-print STLs: z
    --turn DEG|auto    turn the model about the vertical axis so its front faces Blender's Front
                       view (-Y). auto (default): line its long axis up front-to-back, by the
                       smallest turn - Hunyuan sets a 3/4-view picture diagonally. If it then
                       faces backwards, add 180 to the reported turn and give that.
    --symmetry x       keep the left/right halves matching while simplifying
    --remesh M         rebuild the surface on an M-metre grid first (for broken, holey meshes;
                       done automatically, at 1/100 of the model's size, when the cut stalls)
    --flatten DEG      snap faces within DEG degrees of each other onto one flat plane and merge
                       them (default 20; 0 = off, e.g. for soft organic shapes)
    --texture          keep the model's own texture image instead of a flat-colour palette: for
                       one-off objects you place yourself (a prop repeated 50 times wants the
                       palette). Also --tex-size N (default 1024).
    --paint #RRGGBB    colour for a model with none of its own (STL files carry no colour)
    --keep-floaters    keep small loose bits (they are dropped by default)
    --replaces KINDS   map props this stands in for, comma separated
                       (car, van, pickup, box-truck, pallets, dumpster, container, tank,
                       enclosure, icebox, propane, bollard, table, flag)
    --out-dir DIR      where the GLB and preview go (default: assets/props in the app)
    --catalog FILE     catalogue to add it to (default: assets/catalog.json; 'none' to skip)
    --no-preview       skip the before/after picture

Output GLB: one mesh per detail level (LOD0, plus LOD1 linked by MSFT_lod), triangles with
flat normals and a colour per face (COLOR_0, linear), Y up, front toward +Z, standing on y = 0,
centred on x = z = 0, in metres.  The palette and the tint colour ride along in the file's
extras so the app can recolour the tint faces.
"""

import bpy, bmesh, sys, os, json, math, struct, argparse, time
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from mathutils.geometry import barycentric_transform

APP = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROPS = ['car', 'van', 'pickup', 'box-truck', 'pallets', 'dumpster', 'container', 'tank', 'enclosure', 'icebox', 'propane', 'bollard', 'table', 'flag']


def args():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    ap = argparse.ArgumentParser(prog='asset_pipeline')
    ap.add_argument('input')
    ap.add_argument('--id')
    ap.add_argument('--name')
    ap.add_argument('--tris', type=int, default=1200)
    ap.add_argument('--lod1', type=float, default=0.3)
    ap.add_argument('--colors', type=int, default=8)
    ap.add_argument('--tint', default='auto')
    ap.add_argument('--height', type=float)
    ap.add_argument('--length', type=float)
    ap.add_argument('--width', type=float)
    ap.add_argument('--turn', default='auto')
    ap.add_argument('--up', choices=['auto', 'y', 'z'], default='auto')
    ap.add_argument('--symmetry', choices=['x', 'y'])
    ap.add_argument('--remesh', type=float, default=0)
    ap.add_argument('--paint')
    ap.add_argument('--flatten', type=float, default=20)
    ap.add_argument('--texture', action='store_true')
    ap.add_argument('--tex-size', type=int, default=1024)
    ap.add_argument('--keep-floaters', action='store_true')
    ap.add_argument('--replaces', default='')
    ap.add_argument('--out-dir', default=os.path.join(APP, 'assets', 'props'))
    ap.add_argument('--catalog', default=os.path.join(APP, 'assets', 'catalog.json'))
    ap.add_argument('--no-preview', action='store_true')
    a = ap.parse_args(argv)
    a.input = os.path.abspath(a.input)
    a.out_dir = os.path.abspath(a.out_dir)
    if a.catalog.lower() != 'none':
        a.catalog = os.path.abspath(a.catalog)
    if not a.id:
        a.id = os.path.splitext(os.path.basename(a.input))[0]
    a.id = ''.join(c if c.isalnum() or c in '-_' else '-' for c in a.id.lower()).strip('-') or 'asset'
    a.replaces = [k.strip() for k in a.replaces.split(',') if k.strip()]
    bad = [k for k in a.replaces if k not in PROPS]
    if bad:
        ap.error('unknown prop kind(s): ' + ', '.join(bad) + ' (known: ' + ', '.join(PROPS) + ')')
    if sum(v is not None for v in (a.height, a.length, a.width)) > 1:
        ap.error('give only one of --height, --length, --width')
    return a


def log(*m):
    print('[asset]', *m, flush=True)


# ---- colour helpers ------------------------------------------------------------------------------
def to_lin(c):
    c = np.asarray(c, dtype=np.float64)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def to_srgb(c):
    c = np.clip(np.asarray(c, dtype=np.float64), 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


def hexc(lin):
    s = to_srgb(lin)
    return '#%02x%02x%02x' % tuple(int(round(v * 255)) for v in s)


# ---- scene -----------------------------------------------------------------------------------------
def load(path):
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    ext = os.path.splitext(path)[1].lower()
    if ext in ('.glb', '.gltf'):
        bpy.ops.import_scene.gltf(filepath=path)
    elif ext == '.obj':
        bpy.ops.wm.obj_import(filepath=path)
    elif ext == '.fbx':
        bpy.ops.import_scene.fbx(filepath=path)
    elif ext == '.ply':
        bpy.ops.wm.ply_import(filepath=path)
    elif ext == '.stl':
        bpy.ops.wm.stl_import(filepath=path)
    else:
        raise SystemExit('cannot read ' + ext + ' files (use glb, gltf, obj, fbx, ply or stl)')
    meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    if not meshes:
        raise SystemExit('no meshes in ' + path)
    for o in meshes:
        mw = o.matrix_world.copy()
        o.parent = None
        o.matrix_world = mw
    for o in list(bpy.context.scene.objects):
        if o.type != 'MESH':
            bpy.data.objects.remove(o, do_unlink=True)
    bpy.ops.object.select_all(action='DESELECT')
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes) > 1:
        bpy.ops.object.join()
    hi = bpy.context.view_layer.objects.active
    if hi.data.users > 1:
        hi.data = hi.data.copy()
    hi.data.transform(hi.matrix_world)
    hi.matrix_world = Matrix.Identity(4)
    hi.name = 'hi'
    return hi


def tri_count(me):
    me.calc_loop_triangles()
    return len(me.loop_triangles)


def bounds(me):
    co = np.empty(len(me.vertices) * 3)
    me.vertices.foreach_get('co', co)
    co = co.reshape(-1, 3)
    return co.min(0), co.max(0)


def place(hi, a):
    """Turn, scale to real size, centre on x/y and stand it on z = 0 (Blender: Z up, front -Y)."""
    me = hi.data
    up = a.up if a.up != 'auto' else ('y' if os.path.splitext(a.input)[1].lower() in ('.stl', '.ply') else 'z')
    if up == 'y':
        me.transform(Matrix.Rotation(math.radians(90), 4, 'X'))  # Y-up file -> Blender Z-up, front -Y
    turn = 0.0
    if a.turn == 'auto':
        co = np.empty(len(me.vertices) * 3)
        me.vertices.foreach_get('co', co)
        xy = co.reshape(-1, 3)[:, :2]
        xy = xy - xy.mean(0)
        val, vec = np.linalg.eigh(np.cov(xy.T))
        if val[1] > 1.3 * max(val[0], 1e-12):  # clearly longer one way than the other
            ax = vec[:, 1]
            turn = 90.0 - math.degrees(math.atan2(ax[1], ax[0]))
            turn = (turn + 90.0) % 180.0 - 90.0  # the smallest turn that lines the axis up with Y
            if abs(turn) < 3:
                turn = 0.0
        log('turned %.0f degrees to line the long side up front-to-back (--turn auto)' % turn)
    else:
        turn = float(a.turn)
    if turn:
        me.transform(Matrix.Rotation(math.radians(turn), 4, 'Z'))
    lo, hi_ = bounds(me)
    size = hi_ - lo
    want = None
    if a.height:
        want = a.height / max(size[2], 1e-6)
    elif a.length:
        want = a.length / max(size[1], 1e-6)
    elif a.width:
        want = a.width / max(size[0], 1e-6)
    elif max(size) < 3.5:
        log('note: no size given and the model is %.2f units across; it is kept as metres. '
            'Use --height/--length/--width for its real size.' % max(size))
    s = want or 1.0
    c = (lo + hi_) / 2
    me.transform(Matrix.Scale(s, 4) @ Matrix.Translation((-c[0], -c[1], -lo[2])))
    me.update()


def clean(hi, keep_floaters):
    """Weld split vertices, drop loose crumbs, make faces point outward."""
    me = hi.data
    lo, top = bounds(me)
    diag = float(np.linalg.norm(top - lo))
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=diag * 2e-5)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_area() < 1e-14], context='FACES')
    dropped = 0
    if not keep_floaters and len(bm.faces):
        bm.verts.index_update()
        bm.faces.index_update()
        lab = np.arange(len(bm.verts))
        ed = np.array([(e.verts[0].index, e.verts[1].index) for e in bm.edges], dtype=np.int64).reshape(-1, 2)
        while len(ed):
            m = np.minimum(lab[ed[:, 0]], lab[ed[:, 1]])
            new = lab.copy()
            np.minimum.at(new, ed[:, 0], m)
            np.minimum.at(new, ed[:, 1], m)
            new = new[new]
            if np.array_equal(new, lab):
                break
            lab = new
        fl = np.array([lab[f.verts[0].index] for f in bm.faces])
        ids, counts = np.unique(fl, return_counts=True)
        co = np.array([v.co[:] for v in bm.verts])
        _, inv = np.unique(lab, return_inverse=True)
        bmin = np.full((inv.max() + 1, 3), np.inf)
        bmax = np.full((inv.max() + 1, 3), -np.inf)
        np.minimum.at(bmin, inv, co)
        np.maximum.at(bmax, inv, co)
        ext_of = dict(zip(np.unique(lab).tolist(), np.linalg.norm(bmax - bmin, axis=1).tolist()))
        keep = set()
        for i, n in zip(ids, counts):
            if n >= 0.002 * len(bm.faces) or ext_of[int(i)] >= 0.05 * diag:
                keep.add(int(i))
        gone = [f for f, l in zip(bm.faces, fl) if int(l) not in keep]
        dropped = len(ids) - len(keep)
        if gone:
            bmesh.ops.delete(bm, geom=gone, context='FACES')
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    me.update()
    return dropped


def simplified(src, target, symmetry, remesh=0):
    """A new object: src cut down to about `target` triangles (optionally rebuilt on a voxel grid first)."""
    base = src
    tmp_objs = []
    if remesh:
        r = src.copy()
        bpy.context.scene.collection.objects.link(r)
        m = r.modifiers.new('remesh', 'REMESH')
        m.mode = 'VOXEL'
        m.voxel_size = remesh
        dg = bpy.context.evaluated_depsgraph_get()
        me = bpy.data.meshes.new_from_object(r.evaluated_get(dg))
        bpy.data.objects.remove(r, do_unlink=True)
        base = bpy.data.objects.new('remeshed', me)
        bpy.context.scene.collection.objects.link(base)
        tmp_objs.append(base)
    n0 = tri_count(base.data)
    if n0 > target * 40:
        # one huge jump collapses badly on detailed scans: step down through ~20x the budget first
        mid = simplified(base, target * 20, symmetry)
        for o in tmp_objs:
            bpy.data.objects.remove(o, do_unlink=True)
        out = simplified(mid, target, symmetry)
        bpy.data.objects.remove(mid, do_unlink=True)
        return out
    ratio = min(1.0, target / max(n0, 1))
    me = None
    for _ in range(5):
        t = base.copy()
        bpy.context.scene.collection.objects.link(t)
        m = t.modifiers.new('decimate', 'DECIMATE')
        m.decimate_type = 'COLLAPSE'
        m.ratio = ratio
        m.use_collapse_triangulate = True
        if symmetry:
            m.use_symmetry = True
            m.symmetry_axis = symmetry.upper()
        dg = bpy.context.evaluated_depsgraph_get()
        if me:
            bpy.data.meshes.remove(me)
        me = bpy.data.meshes.new_from_object(t.evaluated_get(dg))
        bpy.data.objects.remove(t, do_unlink=True)
        n = tri_count(me)
        if os.environ.get('ASSET_DEBUG'):
            log('decimate ratio %.5f -> %d triangles' % (ratio, n))
        if ratio >= 1.0 or abs(n - target) <= 0.06 * target:
            break
        ratio = min(1.0, ratio * target / max(n, 1))
    for o in tmp_objs:
        bpy.data.objects.remove(o, do_unlink=True)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    me.materials.clear()
    ob = bpy.data.objects.new('lo', me)
    bpy.context.scene.collection.objects.link(ob)
    if symmetry and tri_count(me) > target * 1.06:
        # symmetric collapse has a floor: finish the cut without it (the halves mostly still match)
        log('symmetry stopped at %d triangles; finishing without it' % tri_count(me))
        rest = simplified(ob, target, None)
        bpy.data.objects.remove(ob, do_unlink=True)
        return rest
    return ob


def flatten(ob, angle_deg, sampler=None):
    """Hunyuan's flat panels ripple, and a plain cut spends triangles keeping the ripples. Grow
    regions of faces facing within angle_deg of their region's mean direction, fit a plane to
    each, move every vertex onto its regions' planes (onto the crease where regions meet, so
    edges stay sharp), then merge the faces that came out coplanar and re-triangulate them.
    With a sampler, faces of different colour are never merged (headlights stay on the panel)."""
    me = ob.data
    me.calc_loop_triangles()
    n = len(me.loop_triangles)
    if not n or angle_deg <= 0:
        return 0
    F = np.empty(n * 3, dtype=np.int64)
    me.loop_triangles.foreach_get('vertices', F)
    F = F.reshape(-1, 3)
    V = np.empty(len(me.vertices) * 3)
    me.vertices.foreach_get('co', V)
    V = V.reshape(-1, 3)
    P = V[F]
    cr = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0])
    A = np.linalg.norm(cr, axis=1) / 2
    N = cr / np.maximum(2 * A, 1e-20)[:, None]
    C = P.mean(1)
    # face neighbours across shared edges
    E = np.sort(np.stack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]], 1).reshape(-1, 2), axis=1)
    key = E[:, 0] * (len(V) + 1) + E[:, 1]
    order = np.argsort(key, kind='stable')
    ks, fo = key[order], order // 3
    nbr = [[] for _ in range(n)]
    same = np.nonzero(ks[1:] == ks[:-1])[0]
    for i in same:
        a_, b_ = int(fo[i]), int(fo[i + 1])
        if a_ != b_:
            nbr[a_].append(b_)
            nbr[b_].append(a_)
    cosl = math.cos(math.radians(angle_deg))
    reg = np.full(n, -1)
    planes = []
    for seed in np.argsort(-A):
        if reg[seed] >= 0:
            continue
        r = len(planes)
        reg[seed] = r
        acc = N[seed] * A[seed]
        nn = acc / max(np.linalg.norm(acc), 1e-20)
        members, stack = [seed], [seed]
        while stack:
            f = stack.pop()
            for g in nbr[f]:
                if reg[g] < 0 and float(N[g] @ nn) >= cosl:
                    reg[g] = r
                    members.append(g)
                    stack.append(g)
                    acc = acc + N[g] * A[g]
                    nn = acc / max(np.linalg.norm(acc), 1e-20)
        m = np.array(members)
        w = A[m] + 1e-20
        d = float((C[m] @ nn * w).sum() / w.sum())
        planes.append((nn, d))
    # each vertex: least-squares point on all its regions' planes, gently held near where it was
    lo_, hi_ = V.min(0), V.max(0)
    diag = float(np.linalg.norm(hi_ - lo_))
    lam = 1e-3
    vreg = [set() for _ in range(len(V))]
    for f in range(n):
        for v in F[f]:
            vreg[v].add(int(reg[f]))
    newV = V.copy()
    for v, rs in enumerate(vreg):
        if not rs:
            continue
        M = np.eye(3) * lam
        b = V[v] * lam
        for r in rs:
            nn, d = planes[r]
            M += np.outer(nn, nn)
            b += nn * d
        x = np.linalg.solve(M, b)
        if np.linalg.norm(x - V[v]) < 0.03 * diag:  # a spike means nearly parallel planes: leave it
            newV[v] = x
    me.vertices.foreach_set('co', newV.ravel())
    me.update()
    bm = bmesh.new()
    bm.from_mesh(me)
    delimit = set()
    if sampler is not None:
        # colour group per face (coarse sRGB bins of a few samples' average) as a stand-in material
        for f in bm.faces:
            c = f.calc_center_median()
            pts = [c] + [c * 0.4 + v.co * 0.6 for v in f.verts]
            col = to_srgb(np.mean([sampler.at(q) for q in pts], axis=0))
            q = np.minimum((col * 4).astype(int), 3)
            f.material_index = int(q[0] * 16 + q[1] * 4 + q[2])
        delimit = {'MATERIAL'}
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(1.0), use_dissolve_boundaries=False, verts=bm.verts, edges=bm.edges, delimit=delimit)
    for f in bm.faces:
        f.material_index = 0
    bmesh.ops.dissolve_degenerate(bm, dist=diag * 1e-5, edges=bm.edges)
    bmesh.ops.triangulate(bm, faces=bm.faces, quad_method='BEAUTY', ngon_method='BEAUTY')
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    me.update()
    return len(planes)


def level(src, target, a, first, hi, sampler, remesh=None):
    """One detail level. With flattening: cut to more than the budget, flatten, merge coplanar
    faces; adjust how far the first cut goes until the merged result lands at the budget. Only
    merging happens after flattening, so colour edges on flat panels survive."""
    vox = remesh if remesh is not None else (a.remesh if first else 0)
    colour = sampler if 'texture' in sampler.source or 'vertex' in sampler.source else None
    cut = int(target * 2.5) if a.flatten > 0 else target
    lo = None
    for _ in range(4):
        if lo is not None:
            bpy.data.objects.remove(lo, do_unlink=True)
        lo = simplified(src, cut, a.symmetry, vox)
        if a.flatten <= 0:
            break
        flatten(lo, a.flatten, colour)
        n = tri_count(lo.data)
        if os.environ.get('ASSET_DEBUG'):
            log('first cut %d -> %d after flattening' % (cut, n))
        if abs(n - target) <= 0.08 * target or (n < target and cut >= tri_count(src.data)):
            break
        cut = max(target // 2, min(tri_count(src.data), int(cut * target / max(n, 1))))
    if first and not vox and tri_count(lo.data) > target * 1.15:
        # tangled spots (non-manifold edges) stop the collapse: rebuild the surface and start over
        mn, mx = bounds(hi.data)
        vox = float(np.max(mx - mn)) / 100
        log('the cut stalled at %d triangles; rebuilding the surface on a %.1f mm grid' % (tri_count(lo.data), vox * 1000))
        bpy.data.objects.remove(lo, do_unlink=True)
        return level(src, target, a, first, hi, sampler, vox)
    return lo


# ---- reading the detailed model's colour ------------------------------------------------------------
def find_image(mat):
    """The image feeding the material's base colour (searching upstream), else None."""
    if not mat or not mat.node_tree:
        return None
    nodes = mat.node_tree.nodes
    out = next((n for n in nodes if n.type == 'BSDF_PRINCIPLED'), None)
    start = out.inputs.get('Base Color') if out else None
    seen = set()
    stack = [l.from_node for l in start.links] if start and start.is_linked else []
    while stack:
        n = stack.pop()
        if n in seen:
            continue
        seen.add(n)
        if n.type == 'TEX_IMAGE' and n.image:
            return n.image
        for i in n.inputs:
            stack.extend(l.from_node for l in i.links)
    imgs = [n.image for n in nodes if n.type == 'TEX_IMAGE' and n.image]
    return imgs[0] if len(imgs) == 1 else None


def base_colour(mat):
    if not mat:
        return np.array([0.6, 0.6, 0.6])
    if mat.node_tree:
        p = next((n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if p:
            return np.array(p.inputs['Base Color'].default_value[:3], dtype=np.float64)
    return np.array(mat.diffuse_color[:3], dtype=np.float64)


class Sampler:
    """Colour (linear RGB) of the detailed model at the surface point nearest to a position."""

    def __init__(self, hi):
        me = hi.data
        me.calc_loop_triangles()
        n = len(me.loop_triangles)
        self.tv = np.empty(n * 3, dtype=np.int64)
        me.loop_triangles.foreach_get('vertices', self.tv)
        self.tv = self.tv.reshape(-1, 3)
        self.tl = np.empty(n * 3, dtype=np.int64)
        me.loop_triangles.foreach_get('loops', self.tl)
        self.tl = self.tl.reshape(-1, 3)
        self.tm = np.empty(n, dtype=np.int64)
        me.loop_triangles.foreach_get('material_index', self.tm)
        co = np.empty(len(me.vertices) * 3)
        me.vertices.foreach_get('co', co)
        self.co = co.reshape(-1, 3)
        self.bvh = BVHTree.FromPolygons([Vector(v) for v in self.co], self.tv.tolist())
        self.uv = None
        if me.uv_layers.active:
            uv = np.empty(len(me.loops) * 2)
            me.uv_layers.active.data.foreach_get('uv', uv)
            self.uv = uv.reshape(-1, 2)
        self.vc = None
        ca = me.color_attributes.active_color if hasattr(me, 'color_attributes') else None
        if ca is not None:
            d = np.empty(len(ca.data) * 4)
            ca.data.foreach_get('color', d)
            d = d.reshape(-1, 4)[:, :3]
            self.vc = (ca.domain, d)
        self.mats = []
        for slot in (me.materials if len(me.materials) else [None]):
            img = find_image(slot)
            if img is not None and self.uv is not None:
                w, h = img.size
                if w and h:
                    px = np.empty(w * h * 4, dtype=np.float32)
                    img.pixels.foreach_get(px)
                    px = px.reshape(h, w, 4)[:, :, :3].astype(np.float64)
                    if not img.is_float and img.colorspace_settings.name in ('sRGB', 'sRGB OETF'):
                        px = to_lin(px)
                    self.mats.append(('image', px))
                    continue
            if self.vc is not None:
                self.mats.append(('vc', None))
            else:
                self.mats.append(('flat', base_colour(slot)))
        kinds = sorted(set(k for k, _ in self.mats))
        self.source = '+'.join({'image': 'texture', 'vc': 'vertex colours', 'flat': 'material colours'}[k] for k in kinds)

    def at(self, p):
        loc, _n, ti, _d = self.bvh.find_nearest(Vector(p))
        if ti is None:
            return np.array([0.5, 0.5, 0.5])
        mi = int(self.tm[ti])
        kind, data = self.mats[min(mi, len(self.mats) - 1)]
        if kind == 'flat':
            return data
        a, b, c = (Vector(self.co[i]) for i in self.tv[ti])
        if kind == 'image':
            # read a little in from the triangle's edge: texture atlases have gaps between islands
            loc = loc * 0.8 + (a + b + c) * (0.2 / 3)
            ua, ub, uc = (Vector((self.uv[l][0], self.uv[l][1], 0)) for l in self.tl[ti])
            u = barycentric_transform(loc, a, b, c, ua, ub, uc)
            h, w = data.shape[:2]
            x = int(math.floor((u.x % 1.0) * w)) % w
            y = int(math.floor((u.y % 1.0) * h)) % h
            return data[y, x]
        dom, d = self.vc
        idx = self.tl[ti] if dom == 'CORNER' else self.tv[ti]
        wts = barycentric_transform(loc, a, b, c, Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1)))
        wv = np.clip(np.array(wts[:]), 0, None)
        wv = wv / max(wv.sum(), 1e-9)
        return (d[idx] * wv[:, None]).sum(0)


def face_samples(lo, sampler, seed):
    """Per triangle of `lo`: its corner positions, area, and colour samples spread over it."""
    me = lo.data
    me.calc_loop_triangles()
    n = len(me.loop_triangles)
    tv = np.empty(n * 3, dtype=np.int64)
    me.loop_triangles.foreach_get('vertices', tv)
    co = np.empty(len(me.vertices) * 3)
    me.vertices.foreach_get('co', co)
    P = co.reshape(-1, 3)[tv.reshape(-1, 3)]  # (n, 3, 3)
    area = 0.5 * np.linalg.norm(np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]), axis=1)
    mean = max(float(area.mean()), 1e-12)
    rng = np.random.default_rng(seed)
    owner, cols = [], []
    for i in range(n):
        k = int(np.clip(round(area[i] / mean * 8), 4, 32))
        r = rng.random((k, 2))
        flip = r.sum(1) > 1
        r[flip] = 1 - r[flip]
        pts = P[i, 0] + r[:, :1] * (P[i, 1] - P[i, 0]) + r[:, 1:] * (P[i, 2] - P[i, 0])
        pts = np.vstack([P[i].mean(0), pts])
        for p in pts:
            owner.append(i)
            cols.append(sampler.at(p))
    return P, area, np.array(owner), np.array(cols)


def kmeans(x, w, k, seed, iters=40):
    """Weighted k-means; x in sRGB-ish space. Returns centres."""
    uniq = np.unique(np.round(x, 3), axis=0)
    k = max(1, min(k, len(uniq)))
    rng = np.random.default_rng(seed)
    cen = [x[rng.choice(len(x), p=w / w.sum())]]
    for _ in range(1, k):
        d = np.min(((x[:, None, :] - np.array(cen)[None]) ** 2).sum(-1), axis=1) * w
        if d.sum() <= 0:
            break
        cen.append(x[rng.choice(len(x), p=d / d.sum())])
    cen = np.array(cen)
    for _ in range(iters):
        lab = np.argmin(((x[:, None, :] - cen[None]) ** 2).sum(-1), axis=1)
        new = cen.copy()
        for j in range(len(cen)):
            m = lab == j
            if m.any():
                new[j] = (x[m] * w[m, None]).sum(0) / w[m].sum()
        if np.allclose(new, cen, atol=1e-5):
            break
        cen = new
    # merge near-twins (two shades of the same paint), so a tint repaints the whole panel
    lab = np.argmin(((x[:, None, :] - cen[None]) ** 2).sum(-1), axis=1)
    wt = np.array([w[lab == j].sum() for j in range(len(cen))])
    while len(cen) > 1:
        d = np.sqrt(((cen[:, None, :] - cen[None]) ** 2).sum(-1)) + np.eye(len(cen)) * 9
        i, j = np.unravel_index(np.argmin(d), d.shape)
        if d[i, j] > 0.07:
            break
        cen[i] = (cen[i] * wt[i] + cen[j] * wt[j]) / max(wt[i] + wt[j], 1e-12)
        wt[i] += wt[j]
        cen = np.delete(cen, j, axis=0)
        wt = np.delete(wt, j)
    return cen


def colour_faces(P, area, owner, cols, palette):
    """Each face takes the palette colour most of its surface shows (or its average, unquantised)."""
    n = len(P)
    wsamp = area[owner] / np.bincount(owner, minlength=n)[owner]
    if palette is None:
        acc = np.zeros((n, 3))
        np.add.at(acc, owner, cols * wsamp[:, None])
        tot = np.bincount(owner, weights=wsamp, minlength=n)
        return acc / np.maximum(tot, 1e-12)[:, None], None
    s = to_srgb(cols)
    lab = np.argmin(((s[:, None, :] - to_srgb(palette)[None]) ** 2).sum(-1), axis=1)
    votes = np.zeros((n, len(palette)))
    np.add.at(votes, (owner, lab), wsamp)
    idx = votes.argmax(1)
    return palette[idx], idx


# ---- output ----------------------------------------------------------------------------------------
def to_gltf(P):
    """Blender (x, y, z), Z up, front -Y  ->  glTF (x, z, -y), Y up, front +Z."""
    return np.stack([P[..., 0], P[..., 2], -P[..., 1]], axis=-1)


def write_glb(path, lods, extras, name, uvs=None, image=None):
    binb = bytearray()
    views, accs, meshes, nodes = [], [], [], []

    def add_bytes(data):
        off = len(binb)
        binb.extend(data)
        while len(binb) % 4:
            binb.append(0)
        views.append({'buffer': 0, 'byteOffset': off, 'byteLength': len(data)})
        return len(views) - 1

    def add(arr, typ, minmax=False):
        data = np.ascontiguousarray(arr, dtype='<f4')
        off = len(binb)
        binb.extend(data.tobytes())
        while len(binb) % 4:
            binb.append(0)
        views.append({'buffer': 0, 'byteOffset': off, 'byteLength': data.nbytes, 'target': 34962})
        acc = {'bufferView': len(views) - 1, 'componentType': 5126, 'count': int(data.shape[0]), 'type': typ}
        if minmax:
            acc['min'] = [float(v) for v in data.min(0)]
            acc['max'] = [float(v) for v in data.max(0)]
        accs.append(acc)
        return len(accs) - 1

    for i, (P, C) in enumerate(lods):
        G = to_gltf(P)
        nrm = np.cross(G[:, 1] - G[:, 0], G[:, 2] - G[:, 0])
        nrm /= np.maximum(np.linalg.norm(nrm, axis=1, keepdims=True), 1e-12)
        attrs = {
            'POSITION': add(G.reshape(-1, 3), 'VEC3', True),
            'NORMAL': add(np.repeat(nrm, 3, axis=0), 'VEC3'),
        }
        if uvs is not None:
            uv = uvs[i].reshape(-1, 2).copy()
            uv[:, 1] = 1.0 - uv[:, 1]  # glTF images run top-down
            attrs['TEXCOORD_0'] = add(uv, 'VEC2')
        else:
            attrs['COLOR_0'] = add(np.repeat(C, 3, axis=0), 'VEC3')
        meshes.append({'name': '%s_LOD%d' % (name, i), 'primitives': [{'attributes': attrs, 'material': 0, 'mode': 4}]})
        nodes.append({'name': 'LOD%d' % i, 'mesh': i})
    doc = {
        'asset': {'version': '2.0', 'generator': 'Map Builder asset pipeline'},
        'scene': 0,
        'scenes': [{'nodes': [0]}],
        'nodes': nodes,
        'meshes': meshes,
        'materials': [{'name': 'palette', 'pbrMetallicRoughness': {'baseColorFactor': [1, 1, 1, 1], 'metallicFactor': 0.0, 'roughnessFactor': 0.9}}],
        'accessors': accs,
        'bufferViews': views,
        'buffers': [{'byteLength': len(binb)}],
        'extras': extras,
    }
    if image is not None:
        data, mime = image
        doc['images'] = [{'bufferView': add_bytes(data), 'mimeType': mime}]
        doc['samplers'] = [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}]
        doc['textures'] = [{'source': 0, 'sampler': 0}]
        doc['materials'][0]['pbrMetallicRoughness']['baseColorTexture'] = {'index': 0}
        doc['buffers'][0]['byteLength'] = len(binb)
    if len(nodes) > 1:
        nodes[0]['extensions'] = {'MSFT_lod': {'ids': list(range(1, len(nodes)))}}
        doc['extensionsUsed'] = ['MSFT_lod']
    js = json.dumps(doc, separators=(',', ':')).encode('utf-8')
    while len(js) % 4:
        js += b' '
    total = 12 + 8 + len(js) + 8 + len(binb)
    with open(path, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, total))
        f.write(struct.pack('<II', len(js), 0x4E4F534A))
        f.write(js)
        f.write(struct.pack('<II', len(binb), 0x004E4942))
        f.write(bytes(binb))


def preview(hi, lo, colours, path, image=None):
    """Before (the detailed model with its own colour) beside after (the simplified flat-coloured one)."""
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_WORKBENCH'
    sc.render.resolution_x, sc.render.resolution_y = 560, 460
    sc.render.image_settings.file_format = 'PNG'
    sc.display.shading.light = 'STUDIO'
    sc.display.shading.show_cavity = False
    sc.display.shading.show_specular_highlight = False
    if not sc.world:
        sc.world = bpy.data.worlds.new('w')
    sc.world.color = (0.62, 0.64, 0.66)
    me = lo.data
    me.shade_flat()  # as the map draws it: one normal per face
    if image is not None:
        mat = bpy.data.materials.new('tex')
        nt = mat.node_tree
        tn = nt.nodes.new('ShaderNodeTexImage')
        tn.image = image
        nt.links.new(tn.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color'])
        me.materials.append(mat)
    else:
        attr = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
        attr.data.foreach_set('color', np.hstack([np.repeat(colours, 3, axis=0), np.ones((len(colours) * 3, 1))]).ravel())
        me.color_attributes.active_color = attr
    mn, mx = bounds(hi.data)
    ctr = Vector(((mn + mx) / 2).tolist())
    span = float(np.max(mx - mn))
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    sc.collection.objects.link(cam)
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = span * 1.45
    d = Vector((1.0, -1.5, 0.85)).normalized()
    cam.location = ctr + d * span * 3
    cam.rotation_euler = (ctr - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = cam
    shots = []
    for ob, mode in ((hi, 'TEXTURE'), (lo, 'TEXTURE' if image is not None else 'VERTEX')):
        for o in sc.objects:
            if o.type == 'MESH':
                o.hide_render = o is not ob
        try:
            sc.display.shading.color_type = mode
        except TypeError:
            sc.display.shading.color_type = 'ATTRIBUTE' if mode == 'VERTEX' else 'MATERIAL'
        f = path + ('.a.png' if ob is hi else '.b.png')
        sc.render.filepath = f
        bpy.ops.render.render(write_still=True)
        im = bpy.data.images.load(f)
        px = np.empty(im.size[0] * im.size[1] * 4, dtype=np.float32)
        im.pixels.foreach_get(px)
        shots.append(px.reshape(im.size[1], im.size[0], 4))
        bpy.data.images.remove(im)
        os.remove(f)
    gap = np.ones((shots[0].shape[0], 6, 4), dtype=np.float32)
    both = np.concatenate([shots[0], gap, shots[1]], axis=1)
    out = bpy.data.images.new('preview', both.shape[1], both.shape[0])
    out.pixels.foreach_set(both.ravel())
    out.filepath_raw = path
    out.file_format = 'PNG'
    out.save()


def update_catalog(path, entry):
    cat = {'version': 1, 'assets': []}
    if os.path.exists(path):
        with open(path, 'r', encoding='utf-8') as f:
            cat = json.load(f)
    cat.setdefault('assets', [])
    cat['assets'] = [e for e in cat['assets'] if e.get('id') != entry['id']] + [entry]
    cat['assets'].sort(key=lambda e: e['id'])
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(cat, f, indent=2)
        f.write('\n')


def tri_uv(lo):
    """Per triangle of lo: corner positions (n, 3, 3) and corner UVs (n, 3, 2)."""
    me = lo.data
    me.calc_loop_triangles()
    n = len(me.loop_triangles)
    tv = np.empty(n * 3, dtype=np.int64)
    me.loop_triangles.foreach_get('vertices', tv)
    tl = np.empty(n * 3, dtype=np.int64)
    me.loop_triangles.foreach_get('loops', tl)
    co = np.empty(len(me.vertices) * 3)
    me.vertices.foreach_get('co', co)
    uv = np.empty(len(me.loops) * 2)
    me.uv_layers.active.data.foreach_get('uv', uv)
    return co.reshape(-1, 3)[tv.reshape(-1, 3)], uv.reshape(-1, 2)[tl.reshape(-1, 3)]


def main_texture(a, hi, n_in, dropped, t0):
    """--texture: keep the model's own image and UVs; only cut the triangles if over budget."""
    imgs = [find_image(m) for m in hi.data.materials if m]
    imgs = [i for i in imgs if i is not None]
    if not imgs or not hi.data.uv_layers.active:
        raise SystemExit('--texture needs a model with a texture image (this one has none: leave --texture off)')
    if len(set(imgs)) > 1:
        raise SystemExit('--texture handles one texture image; this model has %d (leave --texture off)' % len(set(imgs)))
    img = imgs[0]
    log('%d triangles in; keeping its %dx%d texture; %d loose bit(s) dropped' % (n_in, img.size[0], img.size[1], dropped))
    targets = [a.tris] + ([max(12, int(a.tris * a.lod1))] if a.lod1 > 0 else [])
    los, src = [], hi
    for t in targets:
        if tri_count(src.data) <= t * 1.06:
            lo = src.copy()
            lo.data = src.data.copy()
            bpy.context.scene.collection.objects.link(lo)
        else:
            lo = simplified(src, t, a.symmetry)  # collapse keeps the UVs; no flattening or rebuild here
        los.append(lo)
        src = lo
    geo = [tri_uv(lo) for lo in los]
    # the image, at most --tex-size, as JPEG (PNG if it has see-through parts)
    w, h = img.size
    k = min(1.0, a.tex_size / max(w, h))
    im2 = img.copy()
    if k < 1:
        im2.scale(max(1, int(w * k)), max(1, int(h * k)))
    alpha = False
    px = np.empty(im2.size[0] * im2.size[1] * 4, dtype=np.float32)
    im2.pixels.foreach_get(px)
    alpha = bool((px[3::4] < 0.98).any())
    ext, mime = ('.png', 'image/png') if alpha else ('.jpg', 'image/jpeg')
    tmp = os.path.join(a.out_dir, a.id + '.tex' + ext)
    im2.file_format = 'PNG' if alpha else 'JPEG'
    im2.save(filepath=tmp, quality=88)
    data = open(tmp, 'rb').read()
    os.remove(tmp)
    mn, mx = bounds(los[0].data)
    size = [round(float(mx[0] - mn[0]), 3), round(float(mx[2] - mn[2]), 3), round(float(mx[1] - mn[1]), 3)]
    extras = {'mapbuilder': 1, 'id': a.id, 'size': size, 'textured': True, 'palette': None, 'tint': None,
              'source': os.path.basename(a.input)}
    glb = os.path.join(a.out_dir, a.id + '.glb')
    write_glb(glb, [(P, None) for P, _ in geo], extras, a.id, uvs=[uv for _, uv in geo], image=(data, mime))
    pic = None
    if not a.no_preview:
        pic = os.path.join(a.out_dir, a.id + '.png')
        preview(hi, los[0], None, pic, image=img)
    if a.catalog.lower() != 'none':
        rel = lambda q: os.path.relpath(q, os.path.dirname(os.path.dirname(os.path.abspath(a.catalog)))).replace('\\', '/')
        update_catalog(a.catalog, {
            'id': a.id, 'name': a.name or a.id.replace('-', ' ').replace('_', ' ').capitalize(),
            'file': rel(glb), 'preview': rel(pic) if pic else None, 'replaces': a.replaces,
            'tris': [len(P) for P, _ in geo], 'size': size, 'textured': True, 'tint': None, 'palette': None,
            'stamp': int(time.time())})
    log('wrote %s (%s triangles, %s texture %dx%d; %.1f KB)' % (glb, ' / '.join(str(len(P)) for P, _ in geo), mime.split('/')[1], im2.size[0], im2.size[1], os.path.getsize(glb) / 1024))
    log('size %.2f wide x %.2f high x %.2f long (m)' % tuple(size))
    if pic:
        log('preview', pic)
    if a.catalog.lower() != 'none':
        log('catalogue', a.catalog, '(replaces: %s)' % (', '.join(a.replaces) or 'nothing: a placeable object'))
    log('done in %.1fs' % (time.time() - t0))


def main():
    a = args()
    t0 = time.time()
    os.makedirs(a.out_dir, exist_ok=True)
    log('reading', a.input)
    hi = load(a.input)
    n_in = tri_count(hi.data)
    place(hi, a)
    dropped = clean(hi, a.keep_floaters)
    sampler = Sampler(hi)
    if a.paint:
        h = a.paint.lstrip('#')
        if len(h) != 6:
            raise SystemExit('--paint wants a colour like #8a5a3c')
        if sampler.source != 'material colours':
            log('note: --paint ignored, the model has its own %s' % sampler.source)
        else:
            sampler.mats = [('flat', to_lin([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]))]
    log('%d triangles in; colour from %s; %d loose bit(s) dropped' % (n_in, sampler.source, dropped))

    if a.texture:
        return main_texture(a, hi, n_in, dropped, t0)
    targets = [a.tris] + ([max(12, int(a.tris * a.lod1))] if a.lod1 > 0 else [])
    los = []
    src = hi
    for i, t in enumerate(targets):
        lo = level(src, t, a, i == 0, hi, sampler)
        los.append(lo)
        src = lo  # each further level comes from the one before: keeps the shapes consistent
    data = [face_samples(lo, sampler, 7 + i) for i, lo in enumerate(los)]

    palette = None
    if a.colors > 0:
        P, area, owner, cols = data[0]
        w = area[owner] / np.bincount(owner, minlength=len(P))[owner]
        palette = to_lin(kmeans(to_srgb(cols), w, a.colors, 11))
    lods, cover = [], None
    for i, (P, area, owner, cols) in enumerate(data):
        C, idx = colour_faces(P, area, owner, cols, palette)
        lods.append((P, C))
        if i == 0 and idx is not None:
            cover = np.bincount(idx, weights=area, minlength=len(palette))
    tint = None
    if palette is not None and a.tint != 'none':
        if a.tint == 'auto':
            # the colour covering the most area, leaving out near-black and near-white
            # (tyres, glass, chrome) unless nothing else is left
            lum = to_srgb(palette).mean(1)
            ok = (lum > 0.12) & (lum < 0.9)
            tint = int(np.argmax(np.where(ok, cover, -1))) if ok.any() else int(np.argmax(cover))
        else:
            tint = int(a.tint)
        if not 0 <= tint < len(palette):
            raise SystemExit('--tint must be auto, none or 0..%d' % (len(palette) - 1))

    mn, mx = bounds(los[0].data)
    size = [round(float(mx[0] - mn[0]), 3), round(float(mx[2] - mn[2]), 3), round(float(mx[1] - mn[1]), 3)]  # w, h, len
    extras = {
        'mapbuilder': 1,
        'id': a.id,
        'size': size,
        'palette': [[round(float(v), 5) for v in c] for c in palette] if palette is not None else None,
        'paletteHex': [hexc(c) for c in palette] if palette is not None else None,
        'tint': tint,
        'source': os.path.basename(a.input),
    }
    glb = os.path.join(a.out_dir, a.id + '.glb')
    write_glb(glb, lods, extras, a.id)
    pic = None
    if not a.no_preview:
        pic = os.path.join(a.out_dir, a.id + '.png')
        preview(hi, los[0], lods[0][1], pic)

    if a.catalog.lower() != 'none':
        rel = lambda p: os.path.relpath(p, os.path.dirname(os.path.dirname(os.path.abspath(a.catalog)))).replace('\\', '/')
        entry = {
            'id': a.id,
            'name': a.name or a.id.replace('-', ' ').replace('_', ' ').capitalize(),
            'file': rel(glb),
            'preview': rel(pic) if pic else None,
            'replaces': a.replaces,
            'tris': [len(P) for P, _ in lods],
            'size': size,
            'tint': tint,
            'palette': extras['paletteHex'],
            'stamp': int(time.time()),
        }
        update_catalog(a.catalog, entry)

    log('wrote %s (%s triangles; %.1f KB)' % (glb, ' / '.join(str(len(P)) for P, _ in lods), os.path.getsize(glb) / 1024))
    log('size %.2f wide x %.2f high x %.2f long (m)' % tuple(size))
    if palette is not None:
        log('palette: ' + '  '.join('%d %s%s' % (i, hexc(c), ' (tint)' if i == tint else '') for i, c in enumerate(palette)))
    if pic:
        log('preview', pic)
    if a.catalog.lower() != 'none':
        log('catalogue', a.catalog, '(replaces: %s)' % (', '.join(a.replaces) or 'nothing yet'))
    log('done in %.1fs' % (time.time() - t0))


try:
    main()
except SystemExit as e:
    if e.code not in (0, None):
        print('[asset] error:', e.code, flush=True)
        sys.exit(1)
