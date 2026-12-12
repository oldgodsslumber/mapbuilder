"""Map Builder person kit: the Person Builder's base bodies -> js/person-kit.js

Run it through Blender (4.2 or later), with no window:

    blender -b --factory-startup -P tools/person_kit.py -- --bodies ZIP --anims ZIP [--out js/person-kit.js]

  --bodies ZIP  Quaternius' "Universal Base Characters[Standard].zip" (CC0): a man and a woman in
                underwear, six hairstyles, a beard
  --anims ZIP   Quaternius' "Universal Animation Library[Standard].zip" (CC0): the same 65-bone
                skeleton, used here only for the standing pose (tools/person_clips.py makes the clips)

What it does (see PERSON_BASE_BODY_PLAN.md)
  * Two frames, man and woman: their own meshes on one rig (the same bone names and T-pose).
  * The body piece of each = the body + eyes + eyebrows. The painted texture is read once: each
    triangle gets a colour ROLE (skin, underwear, eyes, sclera, hair) and a brightness (shade) baked
    from the paint relative to its role's middle, so the skin colour stays one colour the user picks
    and the muscles keep their definition.
  * Sliders as morph shapes (bind-pose offsets, added before skinning): muscle (+1 muscular, -1
    slim) on both, breasts (+1 larger, -1 smaller) on the woman.
  * Hair and the beard: rigged to the head bone. Made for one head; the other frame gets a copy
    fitted head box to head box. The texture's see-through parts (hair cards) are dropped.
  * Levels of detail: every piece also as lod 1 (about 3,000 triangles for a body) and lod 2
    (about 800), decimated in Blender; their roles, shade and morphs come from the nearest point
    of lod 0.

Output: js/person-kit.js sets window.MB.personKit (format in that file's header).
"""
import bpy, sys, os, json, math, base64, struct, argparse, zipfile, tempfile, glob
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import person_rig as R
from person_rig import C, CI

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument("--bodies", required=True)
ap.add_argument("--anims", required=True)
ap.add_argument("--out", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "js", "person-kit.js"))
args = ap.parse_args(argv)

ROLES = ["skin", "eyes", "hair", "hair2", "top", "top2", "detail", "bottom", "socks", "shoes", "underwear", "sclera"]
POS_UNIT = 10000.0  # positions stored as int16 tenths of a millimetre (+-3.27 m)
STAND_CLIP = "Idle_Loop"
BODIES = {"man": ("Superhero_Male_FullBody.gltf", "Man"), "woman": ("Superhero_Female_FullBody.gltf", "Woman")}
# hair file -> (id, name, slot, the head it was made for, also fitted to the other head?)
HAIR = [  # each frame's first native piece is its default
    ("Hair_SimpleParted", "parted", "Side parted", "hair", "man", True),
    ("Hair_Long", "long", "Long", "hair", "woman", True),
    ("Hair_Buns", "buns", "Two buns", "hair", "woman", True),
    ("Hair_Buzzed", "buzzed", "Buzz cut", "hair", "man", False),
    ("Hair_BuzzedFemale", "buzzed", "Buzz cut", "hair", "woman", False),
    ("Hair_Beard", "beard", "Full beard", "facialHair", "man", False),
]
LODS = {"body": (None, 3000, 800), "hair": (None, 0.35, 0.12), "shell": (None, 0.3, 0.1)}  # triangle targets (body) or ratios (hair)
ALPHA_MIN = 0.35  # hair faces whose texture is mostly see-through are dropped

# ---- sources ------------------------------------------------------------------------------------
def unzip(zp, tag):
    if os.path.isdir(zp): return zp
    d = os.path.join(tempfile.gettempdir(), "person_kit_" + tag)
    if not os.path.isdir(d):
        with zipfile.ZipFile(zp) as z: z.extractall(d)
    return d
bdir, adir = unzip(args.bodies, "bodies"), unzip(args.anims, "anims")
def find(root, pattern):
    hits = sorted(glob.glob(os.path.join(root, "**", pattern), recursive=True))
    if not hits: raise FileNotFoundError(pattern + " in " + root)
    return hits[0]
anim_file = find(adir, "UAL1_Standard.glb")

# ---- texture sampling -----------------------------------------------------------------------------
_img = {}
def image_of(mat):
    """The material's first image texture as a float array [row][col] = rgba (row 0 = bottom)."""
    if not mat or not mat.node_tree: return None
    ims = [nd.image for nd in mat.node_tree.nodes if nd.type == "TEX_IMAGE" and nd.image and nd.image.size[0] > 0]
    ims = [im for im in ims if not any(k in im.name.lower() for k in ("normal", "rough", "metal", "_orm"))]
    if not ims: return None
    im = ims[0]
    if im.name not in _img:
        w, h = im.size
        _img[im.name] = np.array(im.pixels[:], dtype=np.float32).reshape(h, w, 4)
        print("  texture", im.name, w, h)
    return _img[im.name]

def sample(px, uv):
    h, w = px.shape[:2]
    x = int((uv[0] % 1.0) * w) % w; y = int((uv[1] % 1.0) * h) % h
    return px[y, x]

def face_colour(me, tri, px):
    """Mean texture colour (rgba) of a loop triangle: its corners pulled a third of the way in, and its middle."""
    uvl = me.uv_layers.active.data
    uvs = [Vector(uvl[li].uv) for li in tri.loops]
    mid = sum(uvs, Vector((0, 0))) / 3
    pts = [mid] + [u.lerp(mid, 0.33) for u in uvs]
    return sum((sample(px, p) for p in pts)) / len(pts)

lum = lambda c: 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]

def underwear_mask(px, r=2):
    """1 where the paint is underwear (a flat dark grey; skin is a saturated tan), box-blurred a little
    so stray pixels don't count."""
    sat = px[..., :3].max(-1) - px[..., :3].min(-1)
    m = ((sat < 0.1) & (lum(px.transpose(2, 0, 1)) < 0.45)).astype(np.float32)
    acc = np.zeros_like(m)
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1): acc += np.roll(np.roll(m, dy, 0), dx, 1)
    return acc / (2 * r + 1) ** 2

def mask_at(mask, uv):
    h, w = mask.shape
    return mask[int((uv[1] % 1.0) * h) % h, int((uv[0] % 1.0) * w) % w] > 0.5

def cut_paint_border(o, mask, below):
    """Splits the mesh along the painted underwear border, below the height `below` (kit space), so each
    triangle lies on one side of it: the border then follows the paint instead of whole triangles."""
    import bmesh
    bm = bmesh.new(); bm.from_mesh(o.data)
    uv = bm.loops.layers.uv.active
    M = C @ o.matrix_world
    todo = []
    for e in bm.edges:
        if not e.link_loops or any((M @ v.co).y >= below for v in e.verts): continue
        l = e.link_loops[0]
        a, b = l[uv].uv.copy(), l.link_loop_next[uv].uv.copy()
        ca = mask_at(mask, a)
        if ca == mask_at(mask, b): continue
        n = 24
        i = next(i for i in range(1, n + 1) if mask_at(mask, a.lerp(b, i / n)) != ca)
        todo.append((e, l.vert, (i - 0.5) / n))
    new = set()
    for e, v, t in todo:
        new.add(bmesh.utils.edge_split(e, v, t)[1])
    joined = 0
    for f in list(bm.faces):
        if not f.is_valid: continue
        vs = [v for v in f.verts if v in new]
        if len(vs) == 2:
            bmesh.ops.connect_verts(bm, verts=vs); joined += 1
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bm.to_mesh(o.data); bm.free(); o.data.update()
    print("  cut the paint border: %d edges split, %d faces joined" % (len(todo), joined))

# ---- pieces from Blender meshes ---------------------------------------------------------------------
def mesh_tris(o):
    me = o.data
    me.calc_loop_triangles()
    return me, list(me.loop_triangles)

def weights_of(o, v, idx, fixed=None):
    if fixed is not None: return [(fixed, 1.0)]
    gname = {g.index: g.name for g in o.vertex_groups}
    acc = {}
    for g in v.groups:
        n = gname.get(g.group)
        if n in idx and g.weight > 0: acc[n] = acc.get(n, 0) + g.weight
    ws = sorted(acc.items(), key=lambda e: -e[1])[:4]
    tot = sum(w for _, w in ws) or 1
    return [(idx[n], w / tot) for n, w in ws]

def collect(objs, idx, classify, fixed=None, keep=None):
    """objs -> {verts: [(pos, ws)], tris: [(a, b, c)], roles, lum (paint brightness per tri), normals}"""
    verts, tris, roles, lums, nrm = [], [], [], [], []
    for o in objs:
        me, lt = mesh_tris(o)
        M = C @ o.matrix_world
        N = M.to_3x3().inverted().transposed()
        base = len(verts)
        for v in me.vertices:
            verts.append((M @ v.co, weights_of(o, v, idx, fixed)))
            nrm.append((N @ v.normal).normalized())
        mat_px = {}
        for t in lt:
            mi = t.material_index
            if mi not in mat_px: mat_px[mi] = image_of(me.materials[mi] if mi < len(me.materials) else None)
            px = mat_px[mi]
            col = face_colour(me, t, px) if px is not None and me.uv_layers.active else None
            role = classify(o, col, sum((verts[base + i][0] for i in t.vertices), Vector()) / 3, t)
            if role is None or (keep and not keep(col)): continue
            tris.append(tuple(base + i for i in t.vertices))
            roles.append(role)
            lums.append(lum(col) if col is not None else None)
    return {"verts": verts, "tris": tris, "roles": roles, "lum": lums, "normals": nrm}

def smooth_roles(pc, passes=2):
    """Tidy the skin / underwear border: a triangle takes the role most of its edge neighbours have."""
    edge = {}
    for fi, (a, b, c) in enumerate(pc["tris"]):
        for e in ((a, b), (b, c), (c, a)): edge.setdefault((min(e), max(e)), []).append(fi)
    nb = [[] for _ in pc["tris"]]
    for fs in edge.values():
        for f in fs: nb[f] += [g for g in fs if g != f]
    for _ in range(passes):
        new = list(pc["roles"])
        for fi, r in enumerate(pc["roles"]):
            if r not in ("skin", "underwear") or len(nb[fi]) < 2: continue
            other = "underwear" if r == "skin" else "skin"
            if sum(pc["roles"][g] == other for g in nb[fi]) >= 2: new[fi] = other
        pc["roles"] = new

def shade_of(pc):
    """Brightness per triangle: its paint against the middle of its role (128 = 1.0)."""
    mid = {}
    for r in set(pc["roles"]):
        ls = sorted(l for l, rr in zip(pc["lum"], pc["roles"]) if rr == r and l is not None)
        mid[r] = ls[len(ls) // 2] if ls else None
    out = []
    for l, r in zip(pc["lum"], pc["roles"]):
        if l is None or not mid[r] or r in ("sclera", "eyes"): out.append(128); continue
        s = max(0.6, min(1.3, l / mid[r]))
        s = 1 + (s - 1) * 0.85
        out.append(max(1, min(255, int(round(s * 128)))))
    return out

# ---- morphs -----------------------------------------------------------------------------------------
MUSCLE = {"upperarm": 0.020, "lowerarm": 0.012, "clavicle": 0.016, "spine_03": 0.015, "spine_02": 0.010,
          "thigh": 0.019, "calf": 0.013, "neck_01": 0.008, "pelvis": 0.007}  # metres out along the normal at +1
def neighbours(pc):
    nb = [set() for _ in pc["verts"]]
    for a, b, c in pc["tris"]:
        nb[a].update((b, c)); nb[b].update((a, c)); nb[c].update((a, b))
    return nb

def muscle_morph(pc, names, body_mask):
    amt = []
    for i, (p, ws) in enumerate(pc["verts"]):
        a = 0.0
        if body_mask[i]:
            for j, w in ws:
                n = names[j]
                key = n[:-2] if n[-2:] in ("_l", "_r") else n
                a += MUSCLE.get(key, 0.0) * w
        amt.append(a)
    nb = neighbours(pc)
    for _ in range(4):
        amt = [(amt[i] * 0.5 + 0.5 * sum(amt[k] for k in nb[i]) / len(nb[i])) if nb[i] and body_mask[i] else amt[i] for i in range(len(amt))]
    return [pc["normals"][i] * amt[i] for i in range(len(amt))]

def breast_morph(pc, names, body_mask):
    """A rounded bump on each breast: tips found as the most forward chest points each side."""
    torso = {n for n in names if n in ("spine_02", "spine_03") or n.startswith("clavicle")}
    H = max(p.y for p, _ in pc["verts"])
    tips = {}
    for i, (p, ws) in enumerate(pc["verts"]):
        if not body_mask[i] or not (0.70 * H < p.y < 0.83 * H) or abs(p.x) < 0.02: continue
        if sum(w for j, w in ws if names[j] in torso) < 0.5: continue
        s = p.x > 0
        if s not in tips or p.z > tips[s].z: tips[s] = p.copy()
    out = []
    R_ = 0.12
    fwd, down = Vector((0, 0, 1)), Vector((0, -1, 0))
    for i, (p, ws) in enumerate(pc["verts"]):
        d = Vector()
        if body_mask[i]:
            tw = sum(w for j, w in ws if names[j] in torso)
            for s, tip in tips.items():
                dist = (p - tip).length
                if dist < R_ and (p.x > 0) == s:
                    f = (1 - (dist / R_) ** 2) ** 2 * tw
                    n = pc["normals"][i]
                    d += ((n + fwd * 0.6).normalized() * 0.042 + down * 0.008) * f
        out.append(d)
    return out, tips

# ---- LODs -------------------------------------------------------------------------------------------
def decimated(objs, target, keep_group=None):
    """A joined, decimated copy of objs: target is a triangle count (int) or a ratio (float)."""
    bpy.ops.object.select_all(action="DESELECT")
    copies = []
    for o in objs:
        c = o.copy(); c.data = o.data.copy(); bpy.context.collection.objects.link(c); copies.append(c)
    for c in copies: c.select_set(True)
    bpy.context.view_layer.objects.active = copies[0]
    if len(copies) > 1: bpy.ops.object.join()
    j = bpy.context.view_layer.objects.active
    for m in list(j.modifiers):
        if m.type == "ARMATURE": j.modifiers.remove(m)
    tris = sum(len(p.vertices) - 2 for p in j.data.polygons)
    ratio = target if isinstance(target, float) else min(1.0, target / tris)
    md = j.modifiers.new("dec", "DECIMATE"); md.ratio = ratio
    if keep_group and keep_group in j.vertex_groups:
        # inverted, the group's vertices are the ones held back (straddling triangles halve at lod1)
        md.vertex_group = keep_group; md.invert_vertex_group = True; md.vertex_group_factor = 10.0
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(j.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    j.modifiers.remove(md)
    j.data = me
    return j

MIXED = [0]
def transfer(pc0, pc, morphs0):
    """Roles, shade and morphs for a decimated copy, from the nearest point of lod 0."""
    pts = [p for p, _ in pc0["verts"]]
    tree = BVHTree.FromPolygons(pts, pc0["tris"])
    roles, shade = [], []
    for a, b, c in pc["tris"]:
        ps = [pc["verts"][k][0] for k in (a, b, c)]
        cen = sum(ps, Vector()) / 3
        votes, sh = {}, []
        for q in [cen] + [p.lerp(cen, 0.5) for p in ps]:  # the middle and halfway to each corner
            fi = tree.find_nearest(q)[2] or 0
            votes[pc0["roles"][fi]] = votes.get(pc0["roles"][fi], 0) + 1
            sh.append(pc0["shade"][fi])
        if len(votes) > 1: MIXED[0] += 1
        roles.append(max(votes, key=lambda r: (votes[r], r == pc0["roles"][tree.find_nearest(cen)[2] or 0])))
        shade.append(int(round(sum(sh) / len(sh))))
    morphs = {}
    for name, d0 in morphs0.items():
        out = []
        for p, _ in pc["verts"]:
            loc, _, fi, _ = tree.find_nearest(p)
            a, b, c = pc0["tris"][fi]
            pa, pb, pc_ = pts[a], pts[b], pts[c]
            v0, v1, v2 = pb - pa, pc_ - pa, loc - pa  # barycentric weights of loc in the triangle
            d00, d01, d11, d20, d21 = v0.dot(v0), v0.dot(v1), v1.dot(v1), v2.dot(v0), v2.dot(v1)
            den = d00 * d11 - d01 * d01 or 1e-12
            wb = (d11 * d20 - d01 * d21) / den; wc = (d00 * d21 - d01 * d20) / den; wa = 1 - wb - wc
            out.append(d0[a] * wa + d0[b] * wb + d0[c] * wc)
        morphs[name] = out
    pc["roles"], pc["shade"] = roles, shade
    return morphs

def refit(pc, frame, made):
    """Hair made for another head: head box to head box."""
    Hb, mn, mx, _ = heads[frame]
    Hs, smn, smx, _ = heads[made]
    Hs_inv = Hs.inverted()
    for i, (p, ws) in enumerate(pc["verts"]):
        l = Hs_inv @ p
        l = Vector([mn[k] + (l[k] - smn[k]) * (mx[k] - mn[k]) / (smx[k] - smn[k]) for k in range(3)])
        pc["verts"][i] = (Hb @ l, ws)

# ---- packing ----------------------------------------------------------------------------------------
def b64(fmt, values):
    return base64.b64encode(struct.pack("<" + fmt * len(values), *values)).decode()

def pack(pc, frame, slot, pid, name, src, native, lod, morphs=None, hide=None):
    used = sorted({k for t in pc["tris"] for k in t})
    remap = {k: i for i, k in enumerate(used)}
    pos, joints, weights = [], [], []
    for k in used:
        p, ws = pc["verts"][k]
        pos += [int(round(c * POS_UNIT)) for c in p]
        ws = (ws + [(0, 0.0)] * 4)[:4]
        q = [int(round(w * 255)) for _, w in ws]
        q[0] += 255 - sum(q)
        joints += [j for j, _ in ws]; weights += q
    index = [remap[k] for t in pc["tris"] for k in t]
    ps = [pc["verts"][k][0] for k in used]
    out = {"id": pid, "slot": slot, "frame": frame, "name": name, "from": src, "native": native, "lod": lod,
           "verts": len(used), "tris": len(pc["tris"]),
           "box": [round(min(p[i] for p in ps), 4) for i in range(3)] + [round(max(p[i] for p in ps), 4) for i in range(3)],
           "pos": b64("h", pos), "joints": b64("B", joints), "weights": b64("B", weights), "index": b64("H", index),
           "roles": b64("B", [ROLES.index(r) for r in pc["roles"]]), "shade": b64("B", pc["shade"])}
    if hide is not None:  # body triangles (same frame and lod) this piece covers: a bit each
        bits = bytearray((len(hide) + 7) // 8)
        for i, hd in enumerate(hide):
            if hd: bits[i >> 3] |= 1 << (i & 7)
        out["hide"] = base64.b64encode(bytes(bits)).decode()
    if morphs:
        out["morphs"] = {n: b64("h", [int(round(c * POS_UNIT)) for k in used for c in d[k]]) for n, d in morphs.items()}
    return out

def mat16(m):
    return [round(m[r][c], 6) for c in range(4) for r in range(4)]  # column-major like glTF

# ---- clothes: shells cut from the body -------------------------------------------------------------------
# A shell garment is the body's own surface over the region it covers, cut on smooth hem lines and
# pushed out a few mm. It is skinned and morphed like the body (the sliders move it exactly), and it
# hides the body triangles well inside it. A region is a list of fields f(p, m) over kit-space
# points: inside where every field > 0; m (metres) shrinks the region, for hiding.
SHELL_OFF = 0.005   # how far a shell sits off the skin
HIDE_IN = 0.015     # body triangles this far inside a garment are hidden (nearer the hems they stay,
                    # so looking into a sleeve or the neck shows skin, not a hole)

def body_marks(pc0, rig, idx, mask):
    """Landmarks a garment's hem lines are placed from (kit space, bind pose)."""
    at = lambda n: rig.bindW[idx[n]].translation
    vs = [p for (p, _), m_ in zip(pc0["verts"], mask) if m_]
    top = max(p.y for p in vs)
    neck_y = at("neck_01").y
    neck_r = max(abs(p.x) for p in vs if abs(p.y - (neck_y + 0.06)) < 0.01 and abs(p.x) < 0.12)
    uw = [pc0["verts"][k][0] for t, r in zip(pc0["tris"], pc0["roles"]) if r == "underwear" for k in t]
    waist = max(p.y for p in uw if abs(p.x) < 0.06 and p.y < 0.62 * top and p.z > 0)
    sh = at("upperarm_l")
    # the top of a bra at the sides (an armhole must stay above it), or None
    bra = [p.y for p in uw if abs(p.x) > 0.6 * abs(sh.x) and p.y > waist + 0.15]
    return {"bra_side": max(bra) if bra else None,"top": top, "neck_y": neck_y, "neck_r": neck_r, "waist": waist, "sh_x": abs(sh.x), "sh_y": sh.y, "k": top / 1.8}

def tank_top(M):
    k = M["k"]
    strap_in, strap_out = M["neck_r"] + 0.012 * k, M["neck_r"] + 0.05 * k
    hem = M["waist"] - 0.035 * k                # over the waistband
    # the armhole: an ellipse from the strap's outer edge (at its widest, up at shoulder level) down to
    # the armpit, kept above a bra
    ax = M["sh_x"]
    bottom = M["sh_y"] - 0.17 * k
    if M["bra_side"] is not None: bottom = max(bottom, M["bra_side"] + 0.04 * k)
    cx, ay = ax + 0.02 * k, M["sh_y"] + 0.06 * k
    arx, ary = cx - strap_out, ay - bottom
    def neck(p, m=0):                           # scooped deeper at the front
        ry = 0.07 * k + 0.05 * k * math.tanh(p.z / 0.03)
        return (p.x / (strap_in + m)) ** 2 + (min(0.0, p.y - M["neck_y"]) / (ry + m)) ** 2 - 1
    def armhole(p, m=0):
        return ((abs(p.x) - cx) / (arx + m)) ** 2 + ((p.y - ay) / (ary + m)) ** 2 - 1
    return [
        lambda p, m=0: p.y - hem - m,
        lambda p, m=0: M["neck_y"] + 0.06 * k - p.y - m,
        lambda p, m=0: ax - abs(p.x),           # the arms (no margin: the torso's sides come close)
        neck, armhole]

GARMENTS = [("tank", "Tank top", "top", tank_top)]

def cut_field(bm, M, f):
    """Splits the mesh where the field f crosses zero (linear along each edge)."""
    import bmesh
    val = {v: f(M @ v.co) for v in bm.verts}
    todo = [(e, e.verts[0], val[e.verts[0]] / (val[e.verts[0]] - val[e.verts[1]])) for e in bm.edges
            if (val[e.verts[0]] < 0) != (val[e.verts[1]] < 0)]
    new = set()
    for e, a, t in todo:
        new.add(bmesh.utils.edge_split(e, a, t)[1])
    for fc in list(bm.faces):
        if fc.is_valid:
            vs = [v for v in fc.verts if v in new]
            if len(vs) == 2: bmesh.ops.connect_verts(bm, verts=vs)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])

def make_shell(body, fields):
    import bmesh
    c = body.copy(); c.data = body.data.copy(); bpy.context.collection.objects.link(c)
    M = C @ c.matrix_world
    bm = bmesh.new(); bm.from_mesh(c.data)
    # the source splits vertices along texture seams; welded, the shell can't crack open there
    nv = len(bm.verts)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-5)
    print("  shell: welded %d seam vertices" % (nv - len(bm.verts)))
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    for f in fields: cut_field(bm, M, f)
    bmesh.ops.delete(bm, geom=[fc for fc in bm.faces if not all(f(M @ fc.calc_center_median()) > 0 for f in fields)], context="FACES")
    # stray islands (a sliver caught between two hem lines) go
    seen, islands = set(), []
    for f0 in bm.faces:
        if f0 in seen: continue
        isl, stack = [], [f0]; seen.add(f0)
        while stack:
            f1 = stack.pop(); isl.append(f1)
            for e in f1.edges:
                for f2 in e.link_faces:
                    if f2 not in seen: seen.add(f2); stack.append(f2)
        islands.append(isl)
    small = [f1 for isl in islands if len(isl) < 40 for f1 in isl]
    if small: bmesh.ops.delete(bm, geom=small, context="FACES")
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    bm.normal_update()
    scale = (M.to_3x3() @ Vector((1, 0, 0))).length
    for v in bm.verts: v.co += v.normal * (SHELL_OFF / scale)
    bm.to_mesh(c.data); bm.free(); c.data.update()
    return c

def bridge_bust(g, gm, pc0, morphs0, tips):
    """Cloth spans the gap between the breasts and drapes from them, instead of following the skin
    into the cleavage. Done for the slider at 0 and at +1 (tips moved by the breast morph), and the
    breast morph is reset to the difference, so the bridge grows with the slider."""
    tree = KDTree(len(pc0["verts"]))
    for i, (p, _) in enumerate(pc0["verts"]): tree.insert(p, i)
    tree.balance()
    def tips_at(w):
        t = [tp + morphs0["breasts"][tree.find(tp)[1]] * w for tp in tips.values()]
        return sum((q.y for q in t)) / 2, sum((abs(q.x) for q in t)) / 2, sum((q.z for q in t)) / 2
    def lift(p, tp):
        ty, tx, tz = tp
        if p.z <= 0: return p
        dy, xs = p.y - ty, max(0.0, abs(p.x) - tx)
        zb = tz - 0.004 - (0.55 * -dy if dy < 0 else 1.6 * dy) - 1.2 * xs
        return Vector((p.x, p.y, zb)) if p.z < zb else p
    t0, t1, tm = tips_at(0), tips_at(1), tips_at(-1)
    # the slider's two ends differ here, so the negative end gets its own shape (breasts_neg: the
    # offset at -1, used for slider values below 0)
    mb, n = gm["breasts"], 0
    neg = [-d for d in mb]
    for i, (p, ws) in enumerate(g["verts"]):
        a, b, c = lift(p, t0), lift(p + mb[i], t1), lift(p - mb[i], tm)
        if a is not p or (b - (p + mb[i])).length > 1e-6 or (c - (p - mb[i])).length > 1e-6:
            g["verts"][i] = (a, ws); mb[i] = b - a; neg[i] = c - a; n += 1
    gm["breasts_neg"] = neg
    print("  bridged the bust: %d vertices" % n)

def covered(pc, fields):
    """Per triangle of a body pc: hidden under the garment?"""
    inside = [all(f(p, HIDE_IN) > 0 for f in fields) for p, _ in pc["verts"]]
    return [inside[a] and inside[b] and inside[c] for a, b, c in pc["tris"]]

# ---- the standing pose from the animation library ------------------------------------------------------
arm = R.import_any(anim_file)
src_names = [b.name for b in arm.data.bones]
src_parent = [src_names.index(b.parent.name) if b.parent else -1 for b in arm.data.bones]
SRC = R.Rig(src_names, src_parent, R.bind_worlds(arm, src_names))
act = next(a for a in bpy.data.actions if a.name.split("|")[-1] == STAND_CLIP)
arm.animation_data_create(); arm.animation_data.action = act
arm.data.pose_position = "POSE"
bpy.context.scene.frame_set(int(act.frame_range[0])); bpy.context.view_layer.update()
SRC_STAND = R.pose_worlds(arm, src_names)
print("animation rig: %d bones, upperarm_l at x %+.3f" % (len(src_names), SRC.bindW[SRC.idx["upperarm_l"]].translation.x))

# ---- bodies -----------------------------------------------------------------------------------------
frames, out_pieces, heads = {}, [], {}
for frame, (fname, label) in BODIES.items():
    arm = R.import_any(find(bdir, fname))
    arm.data.pose_position = "REST"; bpy.context.view_layer.update()
    meshes = [o for o in bpy.data.objects if o.type == "MESH" and o.vertex_groups and o.data.polygons]
    used = {g.name for o in meshes for g in o.vertex_groups}
    keep = set()
    for n in used:
        b = arm.data.bones.get(n)
        while b: keep.add(b.name); b = b.parent
    names = [b.name for b in arm.data.bones if b.name in keep]
    parent = [names.index(arm.data.bones[n].parent.name) if arm.data.bones[n].parent else -1 for n in names]
    idx = {n: i for i, n in enumerate(names)}
    TGT = R.Rig(names, parent, R.bind_worlds(arm, names))
    stand, lift = R.ground(SRC, TGT, [SRC_STAND], R.retarget(SRC, TGT, [SRC_STAND]))
    standL = R.locals_of(parent, stand[0])
    body = next(o for o in meshes if o.name.lower().startswith("superhero"))
    eyes = [o for o in meshes if o.name.lower().startswith("eyes")]
    brows = [o for o in meshes if o.name.lower().startswith("eyebrows")]
    print("%s: %s, bones %d, stand pose feet moved %.0f mm" % (frame, [o.name for o in meshes], len(names), lift * 1000))

    # roles from the paint
    px = image_of(body.data.materials[0])
    top = max((C @ body.matrix_world @ v.co).y for v in body.data.vertices)
    uwm = underwear_mask(px)
    cut_paint_border(body, uwm, 0.8 * top)
    me, lt = mesh_tris(body)
    ls = sorted(lum(face_colour(me, t, px)) for t in lt)
    skin_mid = ls[len(ls) // 2]
    # underwear is painted a flat dark grey, skin a saturated tan (the scalp's stubble is brownish
    # too, so only below the neck). The mesh was cut along the border, so a triangle's middle decides.
    uvl = me.uv_layers.active.data
    def classify(o, col, cen, t):
        n = o.name.lower()
        if n.startswith("eyebrows"): return "hair"
        if n.startswith("eyes"): return "sclera" if col is not None and lum(col) > 0.55 else "eyes"
        if col is None or cen.y >= 0.8 * top: return "skin"
        mid = sum((Vector(uvl[li].uv) for li in t.loops), Vector((0, 0))) / 3
        return "underwear" if mask_at(uwm, mid) else "skin"
    objs = [body] + eyes + brows
    pc0 = collect(objs, idx, classify)
    # (no smooth_roles: the cut border is already clean and smoothing would re-tooth it)
    pc0["shade"] = shade_of(pc0)
    nb = len(body.data.vertices)
    mask = [i < nb for i in range(len(pc0["verts"]))]
    morphs0 = {"muscle": muscle_morph(pc0, names, mask)}
    tips = None
    if frame == "woman":
        morphs0["breasts"], tips = breast_morph(pc0, names, mask)
        print("  breast tips", {("L" if s else "R"): tuple(round(c, 3) for c in p) for s, p in tips.items()})
    cnt = {r: pc0["roles"].count(r) for r in set(pc0["roles"])}
    print("  body lod0: %d tris %s, skin paint middle %.3f, paint lum 5/50/95%%: %.3f %.3f %.3f" % (len(pc0["tris"]), cnt, skin_mid, ls[len(ls) // 20], skin_mid, ls[-len(ls) // 20]))
    out_pieces.append(pack(pc0, frame, "body", frame, label, fname[:-5], True, 0, morphs0))
    # the paint border's vertices, for decimation to keep
    vg = body.vertex_groups.new(name="paint_border")
    touch = {}
    for (a, b, c), r in zip(pc0["tris"], pc0["roles"]):
        if r in ("skin", "underwear"):
            for k in (a, b, c): touch.setdefault(k, set()).add(r)
    edge = [k for k, rs in touch.items() if len(rs) == 2 and k < nb]
    vg.add(edge, 1.0, "REPLACE")
    vg.add([k for k in range(nb) if k not in set(edge)], 0.0, "REPLACE")
    body_pcs = {0: pc0}
    for lod in (1, 2):
        MIXED[0] = 0
        # (lod 2 is too coarse to spend triangles on the border: holding it there crushes the limbs)
        j = decimated(objs, LODS["body"][lod], "paint_border" if lod == 1 else None)
        pc = collect([j], idx, lambda *a: "skin")
        m = transfer(pc0, pc, morphs0)
        body_pcs[lod] = pc
        out_pieces.append(pack(pc, frame, "body", frame, label, fname[:-5], True, lod, m))
        print("  body lod%d: %d tris, %d straddle the border" % (lod, len(pc["tris"]), MIXED[0]))
        bpy.data.objects.remove(j)

    # clothes cut from this body (shells)
    marks = body_marks(pc0, TGT, idx, mask)
    print("  marks", {k: (round(v, 3) if v is not None else None) for k, v in marks.items()})
    for gid, gname, gslot, fields_of in GARMENTS:
        fields = fields_of(marks)
        sh = make_shell(body, fields)
        g0 = collect([sh], idx, lambda *a: gslot)
        gm0 = transfer(pc0, g0, morphs0)
        g0["roles"] = [gslot] * len(g0["tris"])
        g0["shade"] = [int(round(128 + (v - 128) * 0.3)) for v in g0["shade"]]  # cloth: a little of the skin's creases
        if tips and "breasts" in gm0: bridge_bust(g0, gm0, pc0, morphs0, tips)
        out_pieces.append(pack(g0, frame, gslot, gid, gname, "shell", True, 0, gm0, hide=covered(body_pcs[0], fields)))
        print("  %s lod0: %d tris, hides %d body tris" % (gid, len(g0["tris"]), sum(covered(body_pcs[0], fields))))
        for lod in (1, 2):
            j = decimated([sh], LODS["shell"][lod])
            g = collect([j], idx, lambda *a: gslot)
            gm = transfer(g0, g, gm0)
            out_pieces.append(pack(g, frame, gslot, gid, gname, "shell", True, lod, gm, hide=covered(body_pcs[lod], fields)))
            print("  %s lod%d: %d tris" % (gid, lod, len(g["tris"])))
            bpy.data.objects.remove(j)
        bpy.data.objects.remove(sh)

    # head box (skin that follows the head bone, in head-bone space) for fitting hair across
    hj = idx["Head"]
    Hb = TGT.bindW[hj]
    hinv = Hb.inverted()
    hp = [hinv @ p for (p, ws), m_ in zip(pc0["verts"], mask) if m_ and sum(w for jj, w in ws if jj == hj) >= 0.5]
    heads[frame] = (Hb, Vector([min(q[i] for q in hp) for i in range(3)]), Vector([max(q[i] for q in hp) for i in range(3)]), hj)

    height = max(p.y for (p, _), m_ in zip(pc0["verts"], mask) if m_)
    bones = [{"name": n, "parent": parent[i], "bind": mat16(TGT.bindL[i]), "stand": mat16(standL[i])} for i, n in enumerate(names)]
    frames[frame] = {"name": label, "height": round(height, 4), "scale": 1.0, "bones": bones, "head": hj, "hips": idx[R.HIPS], "clip": STAND_CLIP}

# ---- hair and the beard --------------------------------------------------------------------------------
hair_dir = os.path.dirname(find(bdir, os.path.join("Rigged to Head Bone", "glTF*", "Hair_Long.gltf")))
hair_keep = lambda col: col is None or col[3] >= ALPHA_MIN
for fname, pid, name, slot, made, cross in HAIR:
    R.import_any(os.path.join(hair_dir, fname + ".gltf"))
    objs = [o for o in bpy.data.objects if o.type == "MESH" and o.data.polygons and not o.name.lower().startswith("ico")]
    for frame in BODIES:
        if frame != made and not cross: continue
        hj = heads[frame][3]
        pc0 = collect(objs, {}, lambda *a: "hair", fixed=hj, keep=hair_keep)
        if frame != made: refit(pc0, frame, made)
        pc0["shade"] = shade_of(pc0)
        out_pieces.append(pack(pc0, frame, slot, pid, name, fname, frame == made, 0))
        for lod in (1, 2):
            j = decimated(objs, LODS["hair"][lod])
            pc = collect([j], {}, lambda *a: "hair", fixed=hj, keep=hair_keep)
            if frame != made: refit(pc, frame, made)
            transfer(pc0, pc, {})
            out_pieces.append(pack(pc, frame, slot, pid, name, fname, frame == made, lod))
            bpy.data.objects.remove(j)
        print("  %s on %s: %d tris (%s)" % (pid, frame, len(pc0["tris"]), "native" if frame == made else "fitted"))

kit = {
    "format": "open-world-map-builder/person-kit", "version": 2,
    "units": "metres; x across (+x = the person's left), y up, z forward (the person faces +z); feet at y = 0",
    "posUnit": 1 / POS_UNIT, "roles": ROLES, "slots": ["body", "hair", "facialHair", "top", "bottom", "shoes"],
    "morphs": {"muscle": "+1 muscular, -1 slim", "breasts": "+1 larger, -1 smaller (woman)"},
    "frames": frames, "pieces": out_pieces,
    "credits": "Universal Base Characters by Quaternius (quaternius.com), CC0. Converted by tools/person_kit.py.",
}
body = json.dumps(kit, separators=(",", ":"))
header = """// GENERATED by tools/person_kit.py - do not edit by hand; re-run the tool instead.
// The Person Builder's parts: two base bodies (man, woman) in underwear on one 65-bone skeleton,
// with hair, from Quaternius' CC0 Universal Base Characters.
//
// Format (all plain JSON, readable by other apps):
//   frames[f] = {name, height (top of the head, metres), scale, head (bone index), hips (bone
//                index), clip (the stand pose's source), bones: [{name, parent, bind, stand}]}
//     bind / stand: the bone's LOCAL matrix (16 numbers, column-major, like glTF) in the bind
//     (T-)pose and in the standing pose. Skinning matrix = world(stand) * inverse(world(bind)).
//   pieces[] = {id, slot, frame, name, from, native, lod, verts, tris, box, pos, joints, weights,
//               index, roles, shade, morphs}
//     lod: 0 full, 1 about a quarter, 2 far off. pos: base64 int16 xyz in units of posUnit
//     metres (bind pose); joints: base64 uint8 x4 (bone indices into the frame's bones);
//     weights: base64 uint8 x4 (sum 255); index: base64 uint16 triangle corners; roles: base64
//     uint8 per triangle, into roles[]; shade: base64 uint8 per triangle, brightness (128 = 1.0)
//     to multiply the role's colour by; morphs[name]: base64 int16 xyz offsets (posUnit) added
//     to pos times the slider (-1..1) before skinning.
//     native false = made for the other head and fitted head box to head box.
"""
with open(args.out, "w", encoding="utf-8", newline="\n") as fh:
    fh.write(header + "(window.MB = window.MB || {}).personKit = " + body + ";\n")
print("wrote %s: %d pieces, %.0f KB" % (args.out, len(out_pieces), len(body) / 1024))
