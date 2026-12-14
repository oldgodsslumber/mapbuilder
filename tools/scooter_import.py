"""Map Builder scooter import: one design from the Scooter Generator Blender add-on -> a rideable
GLB for the map (SCOOTER_PLAN.md step 1).

The add-on is bought separately and is GPL-3.0: nothing of it is copied into this repo. This tool
loads the user's copy from the path given, asks it to build a design, and keeps only what it
generates (the mesh) and the look of its materials (baked; its textures are CC0).

Run it through Blender (4.2 or later), with no window:

    blender -b --factory-startup -P tools/scooter_import.py -- --addon PATH [options]

    --addon PATH      the add-on: its zip (scooter_generator-1.1.0.zip) or unpacked folder
    --preset KEY      the add-on's design (default COMMUTER_BLACK, the folding commuter)
    --id NAME         asset id (default escooter-folding)
    --name TEXT       name in the app (default "Folding e-scooter")
    --detail L|M|H    the add-on's detail level for the close version (default MEDIUM: Low's
                      tyres are visibly polygonal from a rider's view)
    --map-tris N      triangle budget for the map version (default 3000; below that the tyres
                      and fenders tear)
    --tex N           texture size (default 1024)
    --out-dir DIR     where the GLB and preview go (default: assets/props in the app)
    --catalog FILE    catalogue to add it to (default: assets/catalog.json; 'none' to skip)
    --check-dir DIR   also render the GLB read back: parked, steered and folded (for testing)

Output GLB (Y up, front toward +Z, standing on y = 0, metres; +X is the rider's left):

    <id>            the asset (MSFT_lod: the map version)
      body          deck, rear fender, the stem's foot
        steer       fork, stem and bars: turns about extras.ride.parts.steer.axis
          fold      the stem above the hinge: folds about its axis
          wheel_f   spins about its x axis (a positive turn rolls forward)
        wheel_r
        stand       the kickstand: swings down about its axis
    map             the map version: one mesh, parked (stand down, leaning on it, bars turned)

Every part node has no rotation and sits on its pivot, so a pose is a rotation of the node about
the axis given. One material, textures baked from the add-on's: colour, metal/roughness, normal,
glow; a mask image (red: body paint, green: second paint) lets the app repaint the body.
extras.ride holds the pivots, the rider's places (deck, grips) and the handling.
"""

import bpy, sys, os, json, math, struct, argparse, tempfile, zipfile, shutil, importlib, time
import numpy as np
from mathutils import Vector, Matrix, Quaternion

APP = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PART_NODE = {'BODY': 'body', 'STEER': 'steer', 'FOLD': 'fold', 'WHEEL_F': 'wheel_f', 'WHEEL_R': 'wheel_r', 'STAND': 'stand'}
PARENT = {'body': None, 'steer': 'body', 'fold': 'steer', 'wheel_f': 'steer', 'wheel_r': 'body', 'stand': 'body'}
ORDER = ['body', 'steer', 'fold', 'wheel_f', 'wheel_r', 'stand']


def args():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument('--addon', required=True)
    ap.add_argument('--preset', default='COMMUTER_BLACK')
    ap.add_argument('--id', default='escooter-folding')
    ap.add_argument('--name', default='Folding e-scooter')
    ap.add_argument('--detail', default='MEDIUM', choices=['LOW', 'MEDIUM', 'HIGH'])
    ap.add_argument('--map-tris', type=int, default=3000)
    ap.add_argument('--tex', type=int, default=1024)
    ap.add_argument('--out-dir', default=os.path.join(APP, 'assets', 'props'))
    ap.add_argument('--catalog', default=os.path.join(APP, 'assets', 'catalog.json'))
    ap.add_argument('--check-dir', default=None)
    return ap.parse_args(argv)


def log(*m):
    print('[scooter]', *m, flush=True)


# ---- the add-on --------------------------------------------------------------------------------

def load_addon(path):
    """Unpack (or copy) the add-on into a temporary folder as the package scooter_generator and
    register it. Nothing is written into the app."""
    tmp = tempfile.mkdtemp(prefix='scooter_addon_')
    dst = os.path.join(tmp, 'scooter_generator')
    if path.lower().endswith('.zip'):
        with zipfile.ZipFile(path) as z:
            names = z.namelist()
            manifest = next((n for n in names if n.endswith('blender_manifest.toml')), None)
            if manifest is None:
                raise SystemExit('Not the Scooter Generator add-on (no blender_manifest.toml): ' + path)
            prefix = manifest[: -len('blender_manifest.toml')]
            for n in names:
                if not n.startswith(prefix) or n.endswith('/'):
                    continue
                out = os.path.join(dst, *n[len(prefix):].split('/'))
                os.makedirs(os.path.dirname(out), exist_ok=True)
                with z.open(n) as src, open(out, 'wb') as f:
                    shutil.copyfileobj(src, f)
    else:
        shutil.copytree(path, dst, ignore=shutil.ignore_patterns('__pycache__'))
    sys.path.insert(0, tmp)
    pkg = importlib.import_module('scooter_generator')
    pkg.register()
    return tmp


# ---- coordinates -------------------------------------------------------------------------------
# Blender: Z up, the design faces -Y, +X is the rider's left.  glTF: Y up, front +Z, +X left.

def gl(v):
    return [float(v[0]), float(v[2]), float(-v[1])]


def gl_arr(P):
    return np.stack([P[..., 0], P[..., 2], -P[..., 1]], axis=-1)


def rot_about(point, axis, angle):
    """4x4 rotation by angle (radians, right hand) about the line through point along axis."""
    p = Vector(point)
    return Matrix.Translation(p) @ Matrix.Rotation(angle, 4, Vector(axis).normalized()) @ Matrix.Translation(-p)


def apply(M, P):
    M = np.array(M, dtype=np.float64)
    return P @ M[:3, :3].T + M[:3, 3]


# ---- building the design -----------------------------------------------------------------------

def build(preset, detail):
    from scooter_generator import generator, presets
    from scooter_generator.build import Build
    from scooter_generator.properties import suspended_updates
    if preset not in presets.PRESETS:
        raise SystemExit('No such design: %s (the add-on has %s)' % (preset, ', '.join(presets.PRESETS)))
    ctx = bpy.context
    root = generator.create_design(ctx, preset, (0, 0, 0), {'detail': detail, 'steer': 0.0, 'fold': 0.0, 'parked': False})
    s = root.scooter_generator
    # the rest pose: straight bars, unfolded, stand up (what the add-on's own rig poses from)
    with suspended_updates():
        s.rigged = True
    b = Build(s)
    generator.build_design(b)
    generator.write_mesh(root, b)
    names = []
    for part, count in b.mesh.vertex_parts():
        names.extend([part] * count)
    me = root.data
    if len(names) != len(me.vertices):
        raise SystemExit('Part list (%d) does not match the mesh (%d vertices)' % (len(names), len(me.vertices)))
    part = np.array([PART_NODE.get(n, 'body') for n in names])
    from scooter_generator import rig
    return root, part, dict(b.anchors), {'max_steer': float(getattr(rig, 'MAX_STEER', math.radians(40)))}


# ---- baking the look into one set of textures ----------------------------------------------------

def principled(nt):
    return next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)


def output(nt):
    outs = [n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL']
    return next((n for n in outs if n.is_active_output), outs[0] if outs else None)


def new_image(name, size, data):
    img = bpy.data.images.new(name, size, size, alpha=False)
    img.colorspace_settings.name = 'Non-Color' if data else 'sRGB'
    return img


def bake_target(obj, img):
    for slot in obj.material_slots:
        nt = slot.material.node_tree
        node = nt.nodes.get('_bake') or nt.nodes.new('ShaderNodeTexImage')
        node.name = '_bake'
        node.image = img
        for n in nt.nodes:
            n.select = False
        node.select = True
        nt.nodes.active = node


def bake(obj, img, kind):
    bake_target(obj, img)
    bpy.ops.object.bake(type=kind, margin=6, use_clear=True, normal_space='TANGENT')


def bake_socket(obj, img, value_of):
    """Bake what value_of(material) gives (a socket to show, or a colour) through an emission shader."""
    saved = []
    for slot in obj.material_slots:
        mat = slot.material
        nt = mat.node_tree
        out = output(nt)
        old = out.inputs['Surface'].links[0].from_socket if out.inputs['Surface'].links else None
        em = nt.nodes.new('ShaderNodeEmission')
        em.inputs['Strength'].default_value = 1.0
        v = value_of(mat)
        if isinstance(v, bpy.types.NodeSocket):
            if v.is_linked:
                nt.links.new(v.links[0].from_socket, em.inputs['Color'])
            else:
                d = v.default_value
                c = tuple(d)[:3] if hasattr(d, '__len__') else (d, d, d)
                em.inputs['Color'].default_value = (*c, 1.0)
        else:
            em.inputs['Color'].default_value = (*v, 1.0)
        nt.links.new(em.outputs[0], out.inputs['Surface'])
        saved.append((nt, out, old, em))
    bake(obj, img, 'EMIT')
    for nt, out, old, em in saved:
        if old is not None:
            nt.links.new(old, out.inputs['Surface'])
        nt.nodes.remove(em)


def socket(name, fallback):
    def f(mat):
        p = principled(mat.node_tree)
        if p is not None and name in p.inputs:
            return p.inputs[name]
        return fallback
    return f


def pixels(img):
    a = np.empty(img.size[0] * img.size[1] * 4, dtype=np.float32)
    img.pixels.foreach_get(a)
    return a.reshape(img.size[1], img.size[0], 4)


def encode(img, path, fmt, quality=90):
    img.filepath_raw = path
    img.file_format = fmt
    if fmt == 'JPEG':
        bpy.context.scene.render.image_settings.quality = quality
    img.save(filepath=path, quality=quality) if fmt == 'JPEG' else img.save(filepath=path)
    with open(path, 'rb') as f:
        return f.read()


def bake_look(root, size, tmp):
    me = root.data
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 8
    sc.render.bake.use_selected_to_active = False
    # a second uv layout for the atlas; the materials keep reading their own (the render layout)
    src_name = me.uv_layers.active.name
    me.uv_layers.new(name='atlas')  # (adding a layer invalidates references to the others: go by name)
    def layers():
        me.uv_layers[src_name].active_render = True
        me.uv_layers.active = me.uv_layers['atlas']
    layers()
    bpy.context.view_layer.objects.active = root
    for o in bpy.context.view_layer.objects:
        o.select_set(o == root)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.004, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    layers()
    log('atlas uv: active %s, render %s' % (me.uv_layers.active.name, [l.name for l in me.uv_layers if l.active_render]))
    t = time.time()
    col = new_image('scooter_col', size, False)
    bake_socket(root, col, socket('Base Color', (0.5, 0.5, 0.5)))
    rough = new_image('scooter_rough', size, True)
    bake_socket(root, rough, socket('Roughness', (0.6, 0.6, 0.6)))
    metal = new_image('scooter_metal', size, True)
    bake_socket(root, metal, socket('Metallic', (0.0, 0.0, 0.0)))
    nrm = new_image('scooter_nrm', size, True)
    bake(root, nrm, 'NORMAL')
    glow = new_image('scooter_glow', size, False)
    bake(root, glow, 'EMIT')
    zone = lambda mat: mat.name.split(' ')[-1].lower()
    def mask_of(mat):
        n = mat.name.lower()
        if n.endswith(' second paint'):
            return (0.0, 1.0, 0.0)
        if n.endswith(' paint'):
            return (1.0, 0.0, 0.0)
        return (0.0, 0.0, 0.0)
    mask = new_image('scooter_mask', size, True)
    bake_socket(root, mask, mask_of)
    log('baked 6 passes in %.1fs' % (time.time() - t))
    # metal (blue) and roughness (green) in one image, as glTF wants
    R, M = pixels(rough), pixels(metal)
    orm = new_image('scooter_orm', size, True)
    o = np.ones_like(R)
    o[..., 1] = R[..., 0]
    o[..., 2] = M[..., 0]
    orm.pixels.foreach_set(o.ravel())
    # the body paint's mean colour (linear), so the app can swap it: chosen / mean
    C, K = pixels(col), pixels(mask)
    lin = lambda c: np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    means = {}
    for key, ch in (('paint', 0), ('paint2', 1)):
        sel = K[..., ch] > 0.5
        means[key] = [round(float(v), 4) for v in lin(C[..., :3][sel]).mean(0)] if sel.any() else None
    glow_used = float(pixels(glow)[..., :3].max()) > 0.02
    files = {
        'color': (encode(col, os.path.join(tmp, 'col.jpg'), 'JPEG', 92), 'image/jpeg'),
        'orm': (encode(orm, os.path.join(tmp, 'orm.jpg'), 'JPEG', 92), 'image/jpeg'),
        'normal': (encode(nrm, os.path.join(tmp, 'nrm.png'), 'PNG'), 'image/png'),
        'mask': (encode(mask, os.path.join(tmp, 'mask.png'), 'PNG'), 'image/png'),
    }
    if glow_used:
        files['glow'] = (encode(glow, os.path.join(tmp, 'glow.jpg'), 'JPEG', 92), 'image/jpeg')
    return files, means


# ---- mesh data ---------------------------------------------------------------------------------

def corners(me, uv_name='atlas'):
    """Per triangle corner: position (Blender), normal, atlas uv; and each triangle's first vertex."""
    me.calc_loop_triangles()
    nt = len(me.loop_triangles)
    loops = np.empty(nt * 3, dtype=np.int32)
    me.loop_triangles.foreach_get('loops', loops)
    verts = np.empty(nt * 3, dtype=np.int32)
    me.loop_triangles.foreach_get('vertices', verts)
    co = np.empty(len(me.vertices) * 3, dtype=np.float32)
    me.vertices.foreach_get('co', co)
    co = co.reshape(-1, 3)
    nl = np.empty(len(me.loops) * 3, dtype=np.float32)
    me.corner_normals.foreach_get('vector', nl)
    nl = nl.reshape(-1, 3)
    uv = np.empty(len(me.loops) * 2, dtype=np.float32)
    me.uv_layers[uv_name].data.foreach_get('uv', uv)
    uv = uv.reshape(-1, 2)
    return co[verts], nl[loops], uv[loops], verts


def indexed(P, N, T):
    """Corner lists -> (vertices, normals, uvs, indices), merging identical corners."""
    key = np.concatenate([np.round(P * 1e5), np.round(N * 1e3), np.round(T * 1e5)], axis=1)
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    return P[first], N[first], T[first], inv.reshape(-1).astype(np.uint32)


def decimated(root, P_by_vertex, ratio):
    """A copy of the mesh with moved vertices, decimated; returns its corner data."""
    me = root.data.copy()
    me.vertices.foreach_set('co', P_by_vertex.astype(np.float32).ravel())
    ob = bpy.data.objects.new('map_tmp', me)
    bpy.context.scene.collection.objects.link(ob)
    md = ob.modifiers.new('dec', 'DECIMATE')
    md.ratio = ratio
    dg = bpy.context.evaluated_depsgraph_get()
    ev = ob.evaluated_get(dg)
    m2 = bpy.data.meshes.new_from_object(ev)
    if hasattr(m2, 'set_sharp_from_angle'):
        m2.set_sharp_from_angle(angle=math.radians(46))
    out = corners(m2)
    bpy.data.objects.remove(ob)
    return out


# ---- the ride settings ---------------------------------------------------------------------------

def ride_settings(root, part, anchors, extra, me):
    lift = float(anchors.get('lift', 0.0))
    up = lambda v: Vector((v[0], v[1], v[2] + lift))
    front, rear = up(anchors['front_axle']), up(anchors['rear_axle'])
    steer_point, steer_axis = up(anchors['steer_point']), Vector(anchors['steer_axis']).normalized()
    pivots = {'body': Vector((0, 0, 0)), 'steer': steer_point, 'wheel_f': front, 'wheel_r': rear}
    parts = {
        'steer': {'node': 'steer', 'axis': gl(steer_axis), 'limitDeg': round(math.degrees(extra['max_steer']), 1), 'note': 'positive turns left'},
        'wheelF': {'node': 'wheel_f', 'axis': [1, 0, 0], 'radius': round(float(anchors['front_radius']), 4), 'note': 'positive rolls forward'},
        'wheelR': {'node': 'wheel_r', 'axis': [1, 0, 0], 'radius': round(float(anchors['rear_radius']), 4)},
    }
    if 'fold_hinge' in anchors and (part == 'fold').any():
        pivots['fold'] = up(anchors['fold_hinge'])
        parts['fold'] = {'node': 'fold', 'axis': [-1, 0, 0], 'foldedDeg': round(math.degrees(abs(float(anchors.get('fold_angle', 0.0)))), 1)}
    stand_axis, stand_angle = None, 0.0
    if 'stand_pivot' in anchors and (part == 'stand').any():
        pv = up(anchors['stand_pivot'])
        u, d = up(anchors['stand_up']) - pv, up(anchors['stand_down']) - pv
        stand_axis = u.cross(d)
        if stand_axis.length > 1e-6:
            stand_axis.normalize()
            stand_angle = u.angle(d)
            pivots['stand'] = pv
            parts['stand'] = {'node': 'stand', 'axis': gl(stand_axis), 'downDeg': round(math.degrees(stand_angle), 1), 'foot': None}
    # the rider's places, measured from the mesh in the rest pose
    co = np.empty(len(me.vertices) * 3, dtype=np.float32)
    me.vertices.foreach_get('co', co)
    co = co.reshape(-1, 3)
    mi = np.empty(len(me.polygons), dtype=np.int32)
    me.polygons.foreach_get('material_index', mi)
    zone_of_vertex = np.full(len(co), -1)
    for poly, m in zip(me.polygons, mi):
        zone_of_vertex[list(poly.vertices)] = m
    names = [m.name.lower() for m in me.materials]
    def verts_of(*words):
        ids = [i for i, n in enumerate(names) if any(n.endswith(' ' + w) for w in words)]
        return co[np.isin(zone_of_vertex, ids)] if ids else np.zeros((0, 3))
    deck = verts_of('deck mat', 'grip tape', 'deck')
    body = co[part == 'body']
    if not len(deck):
        deck = body
    top = float(np.percentile(deck[:, 2], 95))
    on = deck[deck[:, 2] > top - 0.01]
    grips = verts_of('grips')
    if not len(grips):
        bar = co[(part == 'fold') | (part == 'steer')]
        grips = bar[bar[:, 2] > np.percentile(bar[:, 2], 97)]
    left, right = grips[grips[:, 0] > 0], grips[grips[:, 0] < 0]
    grip = lambda g: gl(g.mean(0)) if len(g) else None
    rider = {
        'deckTop': round(top, 4),
        'deckBack': round(float(-on[:, 1].max()), 4), 'deckFront': round(float(-on[:, 1].min()), 4),
        'deckHalfWidth': round(float(np.abs(on[:, 0]).max()), 4),
        'gripLeft': grip(left), 'gripRight': grip(right),
        'barHeight': round(float(grips[:, 2].max()), 4) if len(grips) else None,
        'gripsOn': 'fold' if (part == 'fold').any() else 'steer',
    }
    # parked: bars turned a little, stand down, leaning onto it until its foot touches the ground
    parked = {'steerDeg': 12.0, 'standDeg': round(math.degrees(stand_angle), 1), 'leanDeg': 0.0}
    if 'stand' in parts:
        foot = up(anchors['stand_down'])
        parts['stand']['foot'] = gl(foot)
        # lean about the contact line (the forward axis through the tyres' contact points) until the
        # stand first touches the ground: its mesh swung down, the corner that meets the ground
        # first (the anchor marks the stand's end, not its foot pad). leanDeg turns about glTF +Z
        # (forward), Blender -Y: positive leans right, onto a stand on the right (x < 0).
        sign = 1 if foot.x < 0 else -1
        def lean_for(angle):
            sv = apply(rot_about(pivots['stand'], stand_axis, angle), co[part == 'stand'].astype(np.float64))
            side = sv[sv[:, 0] * sign < -1e-4]
            if not len(side):
                return None
            return float(np.arctan(side[:, 2] / np.abs(side[:, 0])).min()) * sign  # each corner's lean to the ground
        # a stand swung all the way down can be longer than the gap to the ground (the scooter would
        # lean away from it and fall): swing it down only as far as gives a lean of about 7 degrees
        # onto it
        down, lean = stand_angle, lean_for(stand_angle)
        a = stand_angle
        while lean is not None and lean * sign < math.radians(7) and a > stand_angle * 0.4:
            a -= math.radians(0.5)
            la = lean_for(a)
            if la is None:
                break
            down, lean = a, la
        if lean is None:
            lean = -math.atan(foot.z / foot.x) if abs(foot.x) > 1e-4 else 0.0
        parked['standDeg'] = round(math.degrees(down), 1)
        parked['leanDeg'] = round(math.degrees(lean), 2)
    wheelbase = abs(rear.y - front.y)
    ride = {
        'kind': 'escooter', 'frame': 'glTF: +Y up, +Z forward, +X the rider\'s left; angles right-handed about the axis given',
        'parts': parts, 'lean': {'axis': [0, 0, 1], 'note': 'the whole scooter turns about the line where the tyres touch the ground; positive leans right'}, 'wheelbase': round(wheelbase, 4), 'rider': rider, 'parked': parked,
        'handling': {'topSpeed': 6.9, 'accel': 2.0, 'brake': 5.0, 'coast': 0.6, 'kerb': 0.12, 'reverse': False},
    }
    return ride, pivots, stand_axis


def parked_positions(co, part, ride, pivots, stand_axis):
    """The rest pose -> the parked pose, per vertex (Blender coordinates)."""
    P = co.astype(np.float64).copy()
    pk = ride['parked']
    if 'stand' in pivots and stand_axis is not None:
        sel = part == 'stand'
        P[sel] = apply(rot_about(pivots['stand'], stand_axis, math.radians(pk['standDeg'])), P[sel])
    sel = np.isin(part, ['steer', 'fold', 'wheel_f'])
    axis_b = Vector((ride['parts']['steer']['axis'][0], -ride['parts']['steer']['axis'][2], ride['parts']['steer']['axis'][1]))
    P[sel] = apply(rot_about(pivots['steer'], axis_b, math.radians(pk['steerDeg'])), P[sel])
    P = apply(rot_about((0, 0, 0), (0, -1, 0), math.radians(pk['leanDeg'])), P)
    return P


# ---- the GLB -------------------------------------------------------------------------------------

def write_glb(path, name, pieces, map_piece, images, extras):
    binb = bytearray()
    views, accs = [], []

    def view(data, target=None):
        off = len(binb)
        binb.extend(data)
        while len(binb) % 4:
            binb.append(0)
        v = {'buffer': 0, 'byteOffset': off, 'byteLength': len(data)}
        if target:
            v['target'] = target
        views.append(v)
        return len(views) - 1

    def acc(arr, typ, comp=5126, minmax=False, target=34962):
        dt = {5126: '<f4', 5125: '<u4', 5123: '<u2'}[comp]
        data = np.ascontiguousarray(arr, dtype=dt)
        a = {'bufferView': view(data.tobytes(), target), 'componentType': comp, 'count': int(data.shape[0]), 'type': typ}
        if minmax:
            a['min'] = [float(v) for v in data.min(0)]
            a['max'] = [float(v) for v in data.max(0)]
        accs.append(a)
        return len(accs) - 1

    def mesh(mname, V, N, T, I):
        uv = T.copy()
        uv[:, 1] = 1.0 - uv[:, 1]  # glTF images run top-down
        big = V.shape[0] > 65535
        return {'name': mname, 'primitives': [{
            'attributes': {'POSITION': acc(V, 'VEC3', minmax=True), 'NORMAL': acc(N, 'VEC3'), 'TEXCOORD_0': acc(uv, 'VEC2')},
            'indices': acc(I, 'SCALAR', 5125 if big else 5123, target=34963), 'material': 0, 'mode': 4}]}

    meshes, nodes = [], [{'name': name, 'children': []}]
    index_of = {}
    for pname in ORDER:
        if pname not in pieces:
            continue
        V, N, T, I, pivot_world, parent_world = pieces[pname]
        meshes.append(mesh(name + '_' + pname, V, N, T, I))
        node = {'name': pname, 'mesh': len(meshes) - 1}
        t = [a - b for a, b in zip(pivot_world, parent_world)]
        if any(abs(x) > 1e-7 for x in t):
            node['translation'] = t
        nodes.append(node)
        index_of[pname] = len(nodes) - 1
        par = PARENT[pname]
        while par is not None and par not in index_of:
            par = PARENT[par]
        (nodes[index_of[par]] if par else nodes[0]).setdefault('children', []).append(len(nodes) - 1)
    V, N, T, I = map_piece
    meshes.append(mesh(name + '_map', V, N, T, I))
    nodes.append({'name': 'map', 'mesh': len(meshes) - 1})
    nodes[0]['extensions'] = {'MSFT_lod': {'ids': [len(nodes) - 1]}}
    nodes[0]['extras'] = {'MSFT_screencoverage': [0.08, 0.0]}
    order = ['color', 'orm', 'normal', 'glow', 'mask']
    imgs, texs = [], {}
    for k in order:
        if k in images:
            data, mime = images[k]
            imgs.append({'name': k, 'bufferView': view(data), 'mimeType': mime})
            texs[k] = len(imgs) - 1
    mat = {'name': name, 'pbrMetallicRoughness': {
        'baseColorTexture': {'index': texs['color']}, 'metallicRoughnessTexture': {'index': texs['orm']},
        'metallicFactor': 1.0, 'roughnessFactor': 1.0}, 'normalTexture': {'index': texs['normal']}}
    if 'glow' in texs:
        mat['emissiveTexture'] = {'index': texs['glow']}
        mat['emissiveFactor'] = [1.0, 1.0, 1.0]
    extras = dict(extras)
    extras['maskTexture'] = texs.get('mask')
    doc = {
        'asset': {'version': '2.0', 'generator': 'Map Builder scooter import'},
        'extensionsUsed': ['MSFT_lod'],
        'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': nodes, 'meshes': meshes, 'materials': [mat],
        'images': imgs, 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}],
        'textures': [{'source': i, 'sampler': 0} for i in range(len(imgs))],
        'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(binb)}], 'extras': extras,
    }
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
    return total


# ---- reading it back: preview and checks ---------------------------------------------------------

def read_back(glb, ride, renders):
    """Import the GLB we wrote (a fresh scene), pose it, render. renders: [(path, pose)] where pose is
    {'steer': deg, 'fold': deg, 'stand': deg, 'lean': deg}."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=glb)
    obs = {o.name.split('.')[0]: o for o in bpy.data.objects}
    for name in ('map', 'map_tmp'):
        if name in obs:
            obs[name].hide_render = True
    sc = bpy.context.scene
    root = next(o for o in bpy.data.objects if o.parent is None and o.name.split('.')[0] not in ('map',))
    bl = lambda a: Vector((a[0], -a[2], a[1]))  # glTF axis -> Blender
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.data.lens = 50
    for loc, e in (((-3, -3, 3), 700), ((3, -1, 2.5), 300), ((0, 3, 3), 300)):
        l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'AREA'))
        l.data.energy, l.data.size = e, 3
        l.location = loc
        l.rotation_euler = (Vector((0, 0, 0.6)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
        sc.collection.objects.link(l)
    w = bpy.data.worlds.new('w')
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0.72, 0.76, 0.8, 1)
    w.node_tree.nodes['Background'].inputs[1].default_value = 0.7
    bpy.ops.mesh.primitive_plane_add(size=6)
    eng = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]
    sc.render.engine = 'BLENDER_EEVEE' if 'BLENDER_EEVEE' in eng else 'BLENDER_EEVEE_NEXT'
    sc.render.resolution_x, sc.render.resolution_y = 900, 900
    sc.view_settings.view_transform = 'Standard'
    parts = ride['parts']
    def turn(node, axis, deg):
        o = obs.get(node)
        if o is None:
            return
        o.rotation_mode = 'QUATERNION'
        o.rotation_quaternion = Quaternion(bl(axis), math.radians(deg))
    for path, pose in renders:
        turn('steer', parts['steer']['axis'], pose.get('steer', 0))
        if 'fold' in parts:
            turn('fold', parts['fold']['axis'], pose.get('fold', 0))
        if 'stand' in parts:
            turn('stand', parts['stand']['axis'], pose.get('stand', 0))
        root.rotation_mode = 'QUATERNION'
        root.rotation_quaternion = Quaternion(bl([0, 0, 1]), math.radians(pose.get('lean', 0)))
        view = pose.get('view', (2.1, -1.6, 1.1))
        cam.location = view
        cam.rotation_euler = (Vector((0, 0, 0.5)) - Vector(view)).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = path
        bpy.ops.render.render(write_still=True)


def update_catalog(path, entry):
    cat = {'version': 1, 'assets': []}
    if os.path.exists(path):
        with open(path, encoding='utf-8') as f:
            cat = json.load(f)
    cat['assets'] = [a for a in cat['assets'] if a.get('id') != entry['id']] + [entry]
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(cat, f, indent=2)
        f.write('\n')


# ---- main ----------------------------------------------------------------------------------------

def main():
    a = args()
    t0 = time.time()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    tmp = load_addon(a.addon)
    try:
        root, part, anchors, extra = build(a.preset, a.detail)
        me = root.data
        log('built %s at %s detail: %d vertices, %d materials, parts %s' % (a.preset, a.detail, len(me.vertices), len(me.materials),
            {p: int((part == p).sum()) for p in ORDER}))
        log('materials: ' + ', '.join(m.name for m in me.materials))
        ride, pivots, stand_axis = ride_settings(root, part, anchors, extra, me)
        images, means = bake_look(root, a.tex, tmp)
        ride['paint'] = {'mask': 'red: paint, green: paint2', 'mean': means['paint'], 'mean2': means['paint2']}
        # the close version, split into its moving parts
        P, N, T, verts = corners(me)
        tri_part = part[verts[0::3]]
        if not (part[verts[1::3]] == tri_part).all() or not (part[verts[2::3]] == tri_part).all():
            raise SystemExit('A triangle spans two parts')
        pieces, tris = {}, {}
        for pname in ORDER:
            if pname not in pivots and pname != 'body':
                continue
            sel = np.repeat(tri_part == pname, 3)
            if not sel.any():
                continue
            pv = pivots[pname]
            par = PARENT[pname]
            while par is not None and par not in pivots:
                par = PARENT[par]
            ppv = pivots[par] if par else Vector((0, 0, 0))
            V, Nn, Tt, I = indexed(gl_arr(P[sel] - np.array(pv)), gl_arr(N[sel]), T[sel])
            pieces[pname] = (V, Nn, Tt, I, gl(pv), gl(ppv))
            tris[pname] = int(sel.sum() // 3)
        # the map version: parked, simplified
        co = np.empty(len(me.vertices) * 3, dtype=np.float32)
        me.vertices.foreach_get('co', co)
        Pp = parked_positions(co.reshape(-1, 3), part, ride, pivots, stand_axis)
        total = sum(tris.values())
        mP, mN, mT, _ = decimated(root, Pp, min(1.0, a.map_tris / max(1, total)))
        map_piece = indexed(gl_arr(mP), gl_arr(mN), mT)
        b = anchors['object_bounds']
        size = [round(b[3] - b[0], 3), round(b[5] - b[2], 3), round(b[4] - b[1], 3)]  # width, height, length
        extras = {'mapbuilder': 1, 'id': a.id, 'name': a.name, 'size': size, 'textured': True, 'palette': None, 'tint': None,
                  'tris': [total, len(map_piece[3]) // 3], 'source': 'Scooter Generator add-on, design ' + a.preset + ', ' + a.detail + ' detail',
                  'ride': ride}
        os.makedirs(a.out_dir, exist_ok=True)
        glb = os.path.join(a.out_dir, a.id + '.glb')
        nbytes = write_glb(glb, a.id, pieces, map_piece, images, extras)
        log('wrote %s (%.2f MB): close %d triangles %s, map %d' % (glb, nbytes / 1048576, total, tris, len(map_piece[3]) // 3))
        log('ride: ' + json.dumps(ride))
        # preview (parked) and, when asked, the checks
        pk = ride['parked']
        parkpose = {'steer': pk['steerDeg'], 'stand': pk['standDeg'], 'lean': pk['leanDeg']}
        renders = [(os.path.join(a.out_dir, a.id + '.png'), parkpose)]
        if a.check_dir:
            os.makedirs(a.check_dir, exist_ok=True)
            fold = ride['parts'].get('fold', {}).get('foldedDeg', 0)
            renders += [
                (os.path.join(a.check_dir, 'rest.png'), {}),
                (os.path.join(a.check_dir, 'parked.png'), parkpose),
                (os.path.join(a.check_dir, 'steer30.png'), {'steer': 30, 'view': (0.01, 0.0, 3.2)}),
                (os.path.join(a.check_dir, 'folded.png'), {'fold': fold, 'stand': pk['standDeg'], 'lean': pk['leanDeg'], 'view': (2.4, 0.2, 0.9)}),
                (os.path.join(a.check_dir, 'front.png'), dict(parkpose, view=(0.0, -2.6, 0.7))),
            ]
        read_back(glb, ride, renders)
        if a.catalog and a.catalog.lower() != 'none':
            rel = lambda p: os.path.relpath(p, APP).replace(os.sep, '/')
            update_catalog(a.catalog, {
                'id': a.id, 'name': a.name, 'file': rel(glb), 'preview': rel(os.path.join(a.out_dir, a.id + '.png')),
                'replaces': [], 'tris': extras['tris'], 'size': size, 'textured': True, 'tint': None, 'palette': None,
                'rideable': True, 'stamp': int(time.time()),
            })
        log('done in %.1fs' % (time.time() - t0))
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


main()
