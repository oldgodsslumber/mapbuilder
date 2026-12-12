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

ROLES = ["skin", "eyes", "hair", "hair2", "top", "top2", "detail", "bottom", "socks", "shoes", "underwear", "sclera", "sole", "outer"]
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
LODS = {"body": (None, 3000, 800), "hair": (None, 0.35, 0.12), "shell": (0.55, 0.45, 0.17)}  # (shell lods 1, 2: of the thinned lod 0)  # triangle targets (body) or ratios (hair)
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

def pack(pc, frame, slot, pid, name, src, native, lod, morphs=None, hide=None, extra=None, over=None):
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
           "shade": b64("B", pc["shade"])}
    if len(set(pc["roles"])) == 1: out["role"] = pc["roles"][0]  # one colour role: just its name
    else: out["roles"] = b64("B", [ROLES.index(r) for r in pc["roles"]])
    if extra: out.update(extra)
    if over is not None: out["over"] = b64("H", over)
    if hide is not None:  # body triangles (same frame and lod) this piece covers: a bit each
        bits = bytearray((len(hide) + 7) // 8)
        for i, hd in enumerate(hide):
            if hd: bits[i >> 3] |= 1 << (i & 7)
        out["hide"] = base64.b64encode(bytes(bits)).decode()
    if morphs:
        q = {n: [int(round(c * POS_UNIT)) for k in used for c in d[k]] for n, d in morphs.items()}
        q = {n: v for n, v in q.items() if any(v)}  # (a shape that moves nothing is left out)
        if q: out["morphs"] = {n: b64("h", v) for n, v in q.items()}
    return out

def mat16(m):
    return [round(m[r][c], 6) for c in range(4) for r in range(4)]  # column-major like glTF

# ---- clothes: shells cut from the body -------------------------------------------------------------------
# A shell garment is the body's own surface over the region it covers, cut on smooth hem lines and
# pushed out a few mm. It is skinned and morphed like the body (the sliders move it exactly), and it
# hides the body triangles well inside it. A region is a list of fields f(p, m) over kit-space
# points: inside where every field > 0; m (metres) shrinks the region, for hiding.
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
    uw_top = max(p.y for p in uw if p.y < 0.62 * top)  # the lower underwear's highest point (bikini sides)
    bones = {n: at(n).copy() for n in ("upperarm_l", "lowerarm_l", "hand_l", "upperarm_r", "lowerarm_r", "hand_r",
                                        "thigh_l", "calf_l", "foot_l", "thigh_r", "calf_r", "foot_r") if n in idx}
    return {"pts": vs, "bones": bones, "uw_top": uw_top, "bra_side": max(bra) if bra else None, "top": top, "neck_y": neck_y, "neck_r": neck_r, "waist": waist, "sh_x": abs(sh.x), "sh_y": sh.y, "k": top / 1.8}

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

def limb_cut(M, bone, child, frac, back=0.0, end=False):
    """A cut across each arm or leg, `frac` of the way down the bone (moved `back` metres toward its
    start): keeps the body side (end=True: the hand / foot side). Each side's plane only judges that
    side's points."""
    out = []
    for sd in ("_l", "_r"):
        a, b = M["bones"][bone + sd], M["bones"][child + sd]
        n = (b - a).normalized()
        q = a + (b - a) * frac - n * back
        sx = 1 if a.x > 0 else -1
        sg = -1 if end else 1
        out.append(lambda p, m=0, q=q, n=n, sx=sx, sg=sg: (sg * (q - p).dot(n) - m) if p.x * sx > 0 else 1.0)
    return out

def neck_cut(M, front, back, width=0.015):
    """A neckline: an ellipse around the neck, `front` / `back` metres deep below the neck bone."""
    k = M["k"]; rx = M["neck_r"] + width * k
    def neck(p, m=0):
        ry = (front + back) / 2 * k + (front - back) / 2 * k * math.tanh(p.z / 0.03)
        return (p.x / (rx + m)) ** 2 + (min(0.0, p.y - M["neck_y"]) / (ry + m)) ** 2 - 1
    return [neck, lambda p, m=0: M["neck_y"] + 0.06 * k - p.y - m]

def ramp(v, a, b):
    return max(0.0, min(1.0, (v - a) / (b - a)))

def tee(M, long=False):
    k = M["k"]
    hem = M["waist"] - 0.05 * k
    sleeve = limb_cut(M, "lowerarm", "hand", 1.0, 0.02) if long else limb_cut(M, "upperarm", "lowerarm", 0.45)
    return [lambda p, m=0: p.y - hem - m] + neck_cut(M, 0.045, 0.02) + sleeve

def bottoms(M, leg):
    k = M["k"]
    top = max(M["waist"] + 0.015 * k, M["uw_top"] + 0.01 * k)  # covers the underwear, sides too
    return [lambda p, m=0: top - p.y - m] + leg

def shoe_fields(M):
    ankle = max(M["bones"]["foot_l"].y, M["bones"]["foot_r"].y) + 0.025 * M["k"]
    return [lambda p, m=0: ankle - p.y - m]

def sweat_top(M):
    k = M["k"]
    hem = M["waist"] - 0.09 * k                 # down over the hips
    return [lambda p, m=0: p.y - hem - m] + neck_cut(M, 0.03, 0.015, 0.012) + limb_cut(M, "lowerarm", "hand", 1.0, 0.015)

def sweat_off(M):
    """Roomy, gathered into ribbing at the cuffs and the waist."""
    k, hx = M["k"], abs(M["bones"]["hand_l"].x)
    hem = M["waist"] - 0.09 * k
    def off(p):
        cuff = ramp(hx - 0.02 * k - abs(p.x), 0, 0.07 * k) if abs(p.x) > M["sh_x"] else 1.0
        return 0.011 + 0.020 * min(cuff, ramp(p.y - hem, 0, 0.06 * k))
    return off

def sweat_legs_off(M):
    k, fy = M["k"], M["bones"]["foot_l"].y
    return lambda p: 0.004 + 0.032 * ramp(M["waist"] - 0.08 * k - p.y, 0, 0.08 * k) * ramp(p.y - fy - 0.04 * k, 0, 0.1 * k)

# ---- parts made from scratch, fitted to a shell (collars, hoods) ------------------------------------------
def neck_ring(sh, M_):
    """The shell's neckline: angle (0 at the back, +-pi at the front, + on the person's left) ->
    (point, outward direction), interpolated round the boundary loop near the neck."""
    M = C @ sh.matrix_world
    me = sh.data
    import bmesh
    bm = bmesh.new(); bm.from_mesh(me)
    pts = [M @ v.co for v in bm.verts if v.is_boundary and (M @ v.co).y > M_["sh_y"] - 0.12 * M_["k"] and abs((M @ v.co).x) < M_["neck_r"] + 0.07 * M_["k"]]
    bm.free()
    cx = sum(p.x for p in pts) / len(pts); cz = sum(p.z for p in pts) / len(pts)
    ang = lambda p: math.atan2(p.x - cx, -(p.z - cz))
    pts.sort(key=ang)
    A = [ang(p) for p in pts]
    def at(t):
        t = (t + math.pi) % (2 * math.pi) - math.pi
        i = next((i for i in range(len(A)) if A[i] >= t), len(A))
        a, b = pts[(i - 1) % len(pts)], pts[i % len(pts)]
        ta, tb = A[(i - 1) % len(A)], A[i % len(A)]
        if tb < ta: tb += 2 * math.pi
        if t < ta: t += 2 * math.pi
        w = 0 if tb == ta else (t - ta) / (tb - ta)
        p = a.lerp(b, w)
        out = Vector((p.x - cx, 0, p.z - cz)).normalized()
        return p, out
    return at

def grid(rows, closed=False, double=False):
    """Faces between consecutive rows of points (each row a list, same length)."""
    verts, faces, n = [], [], len(rows[0])
    for r in rows: verts += r
    for i in range(len(rows) - 1):
        for j in range(n if closed else n - 1):
            a, b = i * n + j, i * n + (j + 1) % n
            q = (a, b, b + n, a + n)
            faces.append(q)
            if double: faces.append(q[::-1])
    return verts, faces

def add_part(sh, pv, pf, pc0, names, mask, weights=None):
    """Joins made-up geometry (kit-space points) into a shell, skinned like the body under it (or by
    `weights`: per point {bone name: weight})."""
    kd = KDTree(len(pc0["verts"]))
    for i, ((p, _), m_) in enumerate(zip(pc0["verts"], mask)):
        if m_: kd.insert(p, i)
    kd.balance()
    me = bpy.data.meshes.new("part"); me.from_pydata([CI @ p for p in pv], [], pf); me.update()
    o = bpy.data.objects.new("part", me); bpy.context.collection.objects.link(o)
    o.matrix_world = sh.matrix_world.copy()
    Mi = (C @ sh.matrix_world).inverted()
    for v, p in zip(me.vertices, pv): v.co = Mi @ p
    groups = {}
    for vi, p in enumerate(pv):
        if weights:
            acc = {names.index(n): w for n, w in weights[vi].items() if w > 1e-4}
        else:
            acc = {}
            for q, i, d in kd.find_n(p, 6):
                for j, w in pc0["verts"][i][1]: acc[j] = acc.get(j, 0.0) + w / (d + 0.005)
        tot = sum(acc.values()) or 1
        for j, w in acc.items():
            n = names[j]
            if n not in groups: groups[n] = o.vertex_groups.get(n) or o.vertex_groups.new(name=n)
            groups[n].add([vi], w / tot, "REPLACE")
    for g in sh.vertex_groups:  # same group names on both, so the join keeps the weights
        if g.name not in o.vertex_groups: o.vertex_groups.new(name=g.name)
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True); sh.select_set(True); bpy.context.view_layer.objects.active = sh
    bpy.ops.object.join()

def ring_rows(ring, t0, t1, n, profile):
    """Rows of a strip round the neckline from angle t0 to t1: profile(t, base, out) -> [points]."""
    cols = []
    for i in range(n + 1):
        t = t0 + (t1 - t0) * i / n
        p, out = ring(t)
        cols.append(profile(t, p, out))
    return [[c[r] for c in cols] for r in range(len(cols[0]))]

UP = Vector((0, 1, 0))
def collar(M, size=1.0):
    """A shirt collar: a band standing round the neck, folded over and down, open at the front with
    the points dropping onto the chest."""
    k = M["k"] * size
    def part(sh, M_):
        ring = neck_ring(sh, M_)
        def prof(t, p, out):
            front = max(0.0, (abs(t) - 2.2) / (math.pi - 2.2))  # 0 at the back, 1 at the front
            base = p + out * 0.002
            top = base + UP * 0.032 * k + out * 0.006 * k
            leaf = top + out * (0.012 + 0.012 * front) * k - UP * (0.030 + 0.035 * front) * k
            return [base, top, leaf]
        rows = ring_rows(ring, -2.75, 2.75, 28, prof)
        return grid(rows, double=True)
    return part

def hood(M):
    """A hood lying down: a soft roll round the back of the neck, deepest at the back, tapering to the
    front where it opens; it lies on the upper back."""
    k = M["k"]
    def part(sh, M_):
        ring = neck_ring(sh, M_)
        rows = []
        n, m = 30, 10
        for i in range(n + 1):
            t = -2.6 + 5.2 * i / n
            p, out = ring(t)
            back = math.cos(t / 2.6 * math.pi / 2)      # 1 at the back, 0 at the front ends
            a, b = (0.018 + 0.03 * back) * k, (0.018 + 0.05 * back) * k
            c = p + out * (a * 0.9) - UP * (0.015 + 0.03 * back) * k
            rows.append([c + out * a * math.cos(2 * math.pi * j / m) + UP * b * math.sin(2 * math.pi * j / m) for j in range(m)])
        verts, faces = [], []
        for r in rows: verts += r
        for i in range(n):
            for j in range(m):
                a0, b0 = i * m + j, i * m + (j + 1) % m
                faces.append((a0, b0, b0 + m, a0 + m))
        for end in (0, n):  # close the ends
            c = len(verts); verts.append(sum(rows[end], Vector()) / m)
            for j in range(m):
                f = (end * m + j, end * m + (j + 1) % m, c)
                faces.append(f if end == n else f[::-1])
        return verts, faces
    return part

def strings(M):
    """A hoodie's two drawstrings, hanging from the front of the neckline."""
    k = M["k"]
    def part(sh, M_):
        ring = neck_ring(sh, M_)
        verts, faces = [], []
        for t in (2.55, -2.55):
            p, out = ring(t)
            side = Vector((out.z, 0, -out.x)) * 0.003 * k
            top = p + out * 0.01 * k
            if True:
                q = [top - side, top + side, top + side - UP * 0.16 * k + out * 0.01 * k, top - side - UP * 0.16 * k + out * 0.01 * k]
                c = len(verts); verts += q
                faces += [(c, c + 1, c + 2, c + 3), (c + 3, c + 2, c + 1, c)]
        return verts, faces
    return part

def pocket(M):
    """A hoodie's front pocket: a raised panel low on the belly."""
    k, hem = M["k"], M["waist"] - 0.09 * M["k"]
    lo, hi, w = hem + 0.035 * k, hem + 0.19 * k, 0.12 * k
    return [([lambda p: p.z - 0.02, lambda p: w - abs(p.x) - 0.03 * ramp(p.y, lo, hi), lambda p: p.y - lo, lambda p: hi - p.y], 0.005)]

def placket(M, length):
    """The button strip down the front of a shirt: raised a little."""
    k = M["k"]
    lo = M["neck_y"] - length * k
    return [([lambda p: p.z - 0.02, lambda p: 0.014 * k - abs(p.x), lambda p: p.y - lo], 0.0025)]

def skirt_part(length):
    """An A-line skirt hanging from the hips to `length` of the way down the thigh: rings sized to the
    body below them (never narrower than the ring above), flaring a little. Skinned to the pelvis at
    the waist, blending to the thighs at the hem, so it swings with the legs without tearing."""
    def make(M):
        k = M["k"]
        def part(sh, M_):
            pts = M_["pts"]
            top = M_["uw_top"] + 0.005 * k
            th, ca = M_["bones"]["thigh_l"], M_["bones"]["calf_l"]
            hem = th.y + (ca.y - th.y) * length
            band = [p for p in pts if abs(p.y - (top - 0.05 * k)) < 0.03]
            cz = sum(p.z for p in band) / len(band)
            N, R = 40, 9
            rows, wts, prev = [], [], [0.0] * N
            for r in range(R + 1):
                y = top + (hem - top) * r / R
                slab = [p for p in pts if abs(p.y - y) < 0.02 and abs(p.x) < 0.35]
                ring, cur = [], []
                for i in range(N):
                    t = 2 * math.pi * i / N
                    d = Vector((math.sin(t), 0, math.cos(t)))
                    near = [Vector((p.x, 0, p.z - cz)).dot(d) for p in slab
                            if Vector((p.x, 0, p.z - cz)).normalized().dot(d) > math.cos(math.pi / N * 1.5)]
                    rad = max([prev[i]] + near) if r else max(near or [0.12])
                    cur.append(rad)
                    out = rad + (0.006 if r == 0 else 0.012) * k + 0.12 * (top - y)
                    ring.append(Vector((0, y, cz)) + d * out)
                    f = r / R  # pelvis at the waist, thighs at the hem (each side its own thigh)
                    left = max(0.0, min(1.0, 0.5 + math.sin(t) * 2.5))
                    wts.append({"pelvis": 1 - 0.7 * f, "thigh_l": 0.7 * f * left, "thigh_r": 0.7 * f * (1 - left)})
                prev = cur
                rows.append(ring)
            verts, faces = grid(rows, closed=True, double=True)
            return verts, faces, wts
        return part
    return make

def shirt(M, long=True):
    k = M["k"]
    hem = M["waist"] - 0.07 * k
    sleeve = limb_cut(M, "lowerarm", "hand", 1.0, 0.02) if long else limb_cut(M, "upperarm", "lowerarm", 0.5)
    return [lambda p, m=0: p.y - hem - m] + neck_cut(M, 0.035, 0.012, 0.012) + sleeve

def vneck_cut(M, depth, back=0.015, width=0.015):
    """A V neckline at the front (point `depth` below the neck bone), round at the back."""
    k = M["k"]; rx = M["neck_r"] + width * k
    round_ = neck_cut(M, back, back, width)
    def neck(p, m=0):
        if p.z <= 0.02: return round_[0](p, m)
        v = (M["neck_y"] - depth * k + 1.9 * abs(p.x)) - p.y - m
        return max(v, abs(p.x) - rx - m)
    return [neck, round_[1]]

def jacket(M, hem_drop=0.07, long=True, vdepth=None):
    k = M["k"]
    hem = M["waist"] - hem_drop * k
    neck = vneck_cut(M, vdepth, 0.012, 0.02) if vdepth else neck_cut(M, 0.03, 0.01, 0.02)
    sleeve = limb_cut(M, "lowerarm", "hand", 1.0, 0.025) if long else []
    return [lambda p, m=0: p.y - hem - m] + neck + sleeve

def vest(M, hem_drop=0.06):
    k = M["k"]
    hem = M["waist"] - hem_drop * k
    ax, ay = M["sh_x"], M["sh_y"] + 0.06 * k
    bottom = M["sh_y"] - 0.2 * k
    arx, ary = ax + 0.02 * k - (M["neck_r"] + 0.07 * k), ay - bottom
    return [lambda p, m=0: p.y - hem - m, lambda p, m=0: ax - abs(p.x),
            lambda p, m=0: ((abs(p.x) - ax - 0.02 * k) / (arx + m)) ** 2 + ((p.y - ay) / (ary + m)) ** 2 - 1] + vneck_cut(M, 0.16, 0.012, 0.02)

def outer_off(base, extra=0.0):
    return lambda M: (lambda p: base + extra * ramp(abs(p.x), M["sh_x"], M["sh_x"] + 0.06 * M["k"]))

def thigh_x(M): return abs(M["bones"]["thigh_l"].x)
def knee_y(M): return M["bones"]["calf_l"].y

def cargo_pockets(M):
    k, kx, ky = M["k"], thigh_x(M), knee_y(M)
    return [([lambda p: abs(p.x) - kx - 0.02 * k, lambda p: p.y - ky - 0.09 * k, lambda p: ky + 0.24 * k - p.y,
              lambda p: 0.07 * k - abs(p.z - 0.0)], 0.007)]

def hiviz_lines(M):
    w = M["waist"]; k = M["k"]
    return [lambda p: p.y - w - 0.06 * k, lambda p: p.y - w - 0.11 * k, lambda p: p.y - w - 0.2 * k, lambda p: p.y - w - 0.25 * k]

def hiviz_role(M):
    w = M["waist"]; k = M["k"]
    return lambda cen: "detail" if (w + 0.06 * k < cen.y < w + 0.11 * k) or (w + 0.2 * k < cen.y < w + 0.25 * k) else "outer"

def stripe_lines(M):
    return [lambda p: abs(p.x) - thigh_x(M) - 0.07 * M["k"]]

def stripe_role(M):
    return lambda cen: "detail" if abs(cen.x) > thigh_x(M) + 0.07 * M["k"] else "bottom"

def shaft(M, frac):
    """A boot's shaft: the shin from the ankle up to `frac` of the calf bone."""
    return lambda M: limb_cut(M, "calf", "foot", frac, 0, True) + [lambda p, m=0: p.y - 0.04 - m]

# Every shell garment: id, name, slot, region (from the body's landmarks), how far off the skin
# (metres, may vary over the body), smoothing passes before that (shoes lose the toes), the colour
# role of each triangle (by its middle; default: the slot's), and the soles' height (flattened).
def top_off(extra):
    return lambda M: (lambda p: 0.011 + extra * ramp(abs(p.x), M["sh_x"], M["sh_x"] + 0.06 * M["k"]))
def leg_off(extra):
    return lambda M: (lambda p: 0.004 + extra * ramp(M["waist"] - 0.08 * M["k"] - p.y, 0, 0.08 * M["k"]))
GARMENTS = [
    {"id": "tee", "name": "T-shirt", "slot": "top", "region": tee, "off": top_off(0.008), "smooth": 10},
    {"id": "longsleeve", "name": "Long-sleeve tee", "slot": "top", "region": lambda M: tee(M, True), "off": top_off(0.004), "smooth": 10},
    # Fitted styles (tank, fitted tee, crop top, leggings, dress) keep the body's shape on purpose;
    # everything else is smoothed so it hangs instead of shrink-wrapping the muscles.
    {"id": "fittedtee", "name": "Fitted tee", "slot": "top", "region": tee, "off": top_off(0.003), "smooth": 3},
    {"id": "tank", "name": "Tank top", "slot": "top", "region": tank_top, "off": top_off(0.0), "smooth": 3},
    {"id": "shorts", "name": "Shorts", "slot": "bottom", "region": lambda M: bottoms(M, limb_cut(M, "thigh", "calf", 0.5)), "off": leg_off(0.012), "smooth": 10},
    {"id": "jeans", "name": "Jeans", "slot": "bottom", "region": lambda M: bottoms(M, limb_cut(M, "calf", "foot", 1.0, -0.005)), "off": leg_off(0.009), "smooth": 16},
    {"id": "sweatpants", "name": "Sweatpants", "slot": "bottom", "region": lambda M: bottoms(M, limb_cut(M, "calf", "foot", 1.0, -0.005)), "off": sweat_legs_off, "smooth": 26},
    {"id": "sweatshirt", "name": "Sweatshirt", "slot": "top", "region": sweat_top, "off": sweat_off, "smooth": 24},
    {"id": "hoodie", "name": "Hoodie", "slot": "top", "region": sweat_top, "off": sweat_off, "smooth": 24,
     "panels": pocket, "parts": (hood, strings)},
    {"id": "shirt", "name": "Collared shirt", "slot": "top", "region": shirt, "off": top_off(0.006), "smooth": 14,
     "panels": lambda M: placket(M, 0.75), "parts": (collar,)},
    {"id": "polo", "name": "Polo shirt", "slot": "top", "region": lambda M: shirt(M, False), "off": top_off(0.008), "smooth": 12,
     "panels": lambda M: placket(M, 0.16), "parts": (lambda M: collar(M, 0.85),)},
    {"id": "skirt", "name": "Skirt", "slot": "bottom", "smooth": 2, "frames": ("woman",),
     "region": lambda M: bottoms(M, [lambda p, m=0: p.y - (M["uw_top"] - 0.06 * M["k"]) - m]), "off": lambda M: (lambda p: 0.005),
     "parts": (skirt_part(0.55),)},
    {"id": "vneck", "name": "V-neck tee", "slot": "top", "smooth": 10, "off": top_off(0.008),
     "region": lambda M: [lambda p, m=0: p.y - M["waist"] + 0.05 * M["k"] - m] + vneck_cut(M, 0.13) + limb_cut(M, "upperarm", "lowerarm", 0.45)},
    {"id": "croptop", "name": "Crop top", "slot": "top", "smooth": 4, "off": top_off(0.006), "frames": ("woman",),
     "region": lambda M: [lambda p, m=0: p.y - M["waist"] - 0.16 * M["k"] - m] + neck_cut(M, 0.05, 0.02) + limb_cut(M, "upperarm", "lowerarm", 0.3)},
    {"id": "sweater", "name": "Sweater", "slot": "top", "smooth": 22, "off": sweat_off,
     "region": lambda M: [lambda p, m=0: p.y - M["waist"] + 0.08 * M["k"] - m] + vneck_cut(M, 0.12, 0.015, 0.012) + limb_cut(M, "lowerarm", "hand", 1.0, 0.015)},
    {"id": "blouse", "name": "Blouse", "slot": "top", "region": shirt, "off": top_off(0.01), "smooth": 12, "frames": ("woman",),
     "panels": lambda M: placket(M, 0.6), "parts": (lambda M: collar(M, 0.7),)},
    {"id": "dress", "name": "Dress", "slot": "top", "smooth": 3, "frames": ("woman",), "off": top_off(0.0),
     "region": lambda M: tank_top(M)[1:] + [lambda p, m=0: p.y - M["uw_top"] + 0.04 * M["k"] - m], "parts": (skirt_part(0.75),)},
    {"id": "coveralls", "name": "Coveralls", "slot": "top", "smooth": 16, "off": top_off(0.006),
     "region": lambda M: [lambda p, m=0: p.y - M["uw_top"] + 0.02 * M["k"] - m] + neck_cut(M, 0.04, 0.012, 0.015) + limb_cut(M, "lowerarm", "hand", 1.0, 0.02),
     "also": [(lambda M: [lambda p, m=0: M["uw_top"] + 0.04 * M["k"] - p.y - m] + limb_cut(M, "calf", "foot", 1.0, -0.005), leg_off(0.014), 8)],
     "panels": lambda M: placket(M, 0.55)},
    {"id": "athshorts", "name": "Athletic shorts", "slot": "bottom", "smooth": 10, "off": leg_off(0.014),
     "region": lambda M: bottoms(M, limb_cut(M, "thigh", "calf", 0.32)), "lines_m": stripe_lines, "role_m": stripe_role},
    {"id": "cargo", "name": "Cargo shorts", "slot": "bottom", "smooth": 12, "off": leg_off(0.016),
     "region": lambda M: bottoms(M, limb_cut(M, "thigh", "calf", 0.85)), "panels": cargo_pockets},
    {"id": "chinos", "name": "Chinos", "slot": "bottom", "smooth": 18, "off": leg_off(0.013),
     "region": lambda M: bottoms(M, limb_cut(M, "calf", "foot", 1.0, -0.005))},
    {"id": "leggings", "name": "Leggings / yoga pants", "slot": "bottom", "smooth": 1, "off": lambda M: (lambda p: 0.0035),
     "region": lambda M: bottoms(M, limb_cut(M, "calf", "foot", 1.0, 0.01))},
    # outerwear: over the top (sits further out than the thickest top)
    {"id": "zipjacket", "name": "Zip jacket", "slot": "outer", "smooth": 30, "off": outer_off(0.042, 0.006), "region": jacket,
     "lines_m": lambda M: [lambda p: (abs(p.x) - 0.006) if p.z > 0 else 1.0], "role": lambda cen: "detail" if abs(cen.x) < 0.006 and cen.z > 0 else "outer",
     "parts": (lambda M: collar(M, 0.9),)},
    {"id": "denim", "name": "Denim jacket", "slot": "outer", "smooth": 28, "off": outer_off(0.042, 0.004), "region": lambda M: jacket(M, 0.0),
     "panels": lambda M: [([lambda p: p.z - 0.02, lambda p: abs(p.x) - 0.05 * M["k"], lambda p: 0.12 * M["k"] - abs(p.x),
                            lambda p: p.y - M["neck_y"] + 0.2 * M["k"], lambda p: M["neck_y"] - 0.11 * M["k"] - p.y], 0.005)],
     "parts": (collar,)},
    {"id": "blazer", "name": "Blazer", "slot": "outer", "smooth": 30, "off": outer_off(0.04, 0.002), "region": lambda M: jacket(M, 0.13, True, 0.24),
     "parts": (lambda M: collar(M, 1.1),)},
    {"id": "puffer", "name": "Puffer jacket", "slot": "outer", "smooth": 36, "off": outer_off(0.07, 0.004), "region": lambda M: jacket(M, 0.05),
     "shade_fn": lambda cen: 0.86 + 0.14 * abs(math.sin(cen.y * math.pi / 0.09)), "parts": (lambda M: collar(M, 1.2),)},
    {"id": "coat", "name": "Long coat", "slot": "outer", "smooth": 30, "off": outer_off(0.042, 0.004), "region": lambda M: jacket(M, 0.0, True, 0.2),
     "parts": (skirt_part(0.95), lambda M: collar(M, 1.15))},
    {"id": "vest", "name": "Vest", "slot": "outer", "smooth": 24, "off": outer_off(0.04), "region": vest},
    {"id": "hiviz", "name": "High-vis vest", "slot": "outer", "smooth": 24, "off": outer_off(0.042), "region": vest,
     "lines_m": hiviz_lines, "role_m": hiviz_role},
    {"id": "crewsocks", "name": "Crew socks", "slot": "socks", "region": lambda M: limb_cut(M, "calf", "foot", 0.7, 0, True), "off": lambda M: (lambda p: 0.0045), "smooth": 2},
    {"id": "anklesocks", "name": "Ankle socks", "slot": "socks", "region": lambda M: limb_cut(M, "calf", "foot", 1.0, 0.03, True), "off": lambda M: (lambda p: 0.0045), "smooth": 2},
    {"id": "kneesocks", "name": "Knee socks", "slot": "socks", "region": lambda M: limb_cut(M, "calf", "foot", 0.12, 0, True), "off": lambda M: (lambda p: 0.0045), "smooth": 2},
    {"id": "sneakers", "name": "Sneakers", "slot": "shoes", "region": shoe_fields, "off": lambda M: (lambda p: 0.008), "hull": True, "smooth": 2,
     "role": lambda cen: "sole" if cen.y < 0.026 else "shoes", "sole": 0.016, "line": lambda p: p.y - 0.026},
    {"id": "boots", "name": "Ankle boots", "slot": "shoes", "region": lambda M: limb_cut(M, "calf", "foot", 0.78, 0, True), "off": lambda M: (lambda p: 0.007), "hull": True, "smooth": 2,
     "role": lambda cen: "sole" if cen.y < 0.03 else "shoes", "sole": 0.016, "line": lambda p: p.y - 0.03},
    {"id": "tallboots", "name": "Tall boots", "slot": "shoes", "region": shoe_fields, "off": lambda M: (lambda p: 0.006), "hull": True, "smooth": 2,
     "role": lambda cen: "sole" if cen.y < 0.022 else "shoes", "sole": 0.014, "line": lambda p: p.y - 0.022,
     "also": [(lambda M: shaft(M, 0.25)(M), lambda M: (lambda p: 0.008), 3)]},
    {"id": "dressshoes", "name": "Dress shoes", "slot": "shoes", "region": shoe_fields, "off": lambda M: (lambda p: 0.004), "hull": True, "smooth": 3,
     "role": lambda cen: "sole" if cen.y < 0.014 else "shoes", "sole": 0.01, "line": lambda p: p.y - 0.014},
]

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

def make_shell(body, fields, off, smooth=0, sole=None, hull=False, line=None, wsmooth=4, panels=()):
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
    if hull:  # a closed blob over the region (a shoe without toes): its convex hull, a little finer
        keep = set()
        for side in (1, -1):  # one per foot
            res = bmesh.ops.convex_hull(bm, input=[v for v in bm.verts if (M @ v.co).x * side > 0])
            keep |= {g for g in res["geom"] if isinstance(g, bmesh.types.BMFace)}
        bmesh.ops.delete(bm, geom=[fc for fc in bm.faces if fc not in keep], context="FACES")
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=1, use_grid_fill=True)
        bmesh.ops.triangulate(bm, faces=bm.faces[:])
    # smoothing keeps the hems where they were cut
    inner = [v for v in bm.verts if not v.is_boundary]
    for _ in range(smooth):
        bmesh.ops.smooth_vert(bm, verts=inner, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.normal_update()
    scale = (M.to_3x3() @ Vector((1, 0, 0))).length
    for v in bm.verts: v.co += v.normal * (off(M @ v.co) / scale)
    # cloth bends more smoothly than skin: average the bone weights with the neighbours' a few times
    # (sitting further out, a shell copying the skin's sharp shoulder weights creases into folds)
    dl = bm.verts.layers.deform.active
    if dl is not None:
        for _ in range(wsmooth):
            new = {}
            for v in bm.verts:
                acc = dict(v[dl]); n = 1
                for e in v.link_edges:
                    for g, w in e.other_vert(v)[dl].items(): acc[g] = acc.get(g, 0.0) + w
                    n += 1
                new[v] = {g: w / n for g, w in acc.items()}
            for v, ws in new.items():
                dv = v[dl]; dv.clear()
                for g, w in ws.items():
                    if w > 1e-4: dv[g] = w
    for ln in (line if isinstance(line, (list, tuple)) else [line] if line else []):
        cut_field(bm, M, ln)  # a clean line between two colours (a sole's top, a stripe)
    # raised panels (a pocket, a button strip): cut out and lifted, so their edges catch the light
    for pf, lift_by in panels:
        for f in pf: cut_field(bm, M, f)
        bm.normal_update()
        inside = [v for v in bm.verts if all(f(M @ v.co) > 1e-6 for f in pf)]
        for v in inside: v.co += v.normal * (lift_by / scale)
    if sole is not None:  # a flat sole a little under the ground
        Mi = M.inverted()
        for v in bm.verts:
            kp = M @ v.co
            if kp.y < sole: kp.y = -0.004; v.co = Mi @ kp
    bm.verts.index_update()
    hems = {v.index for v in bm.verts if v.is_boundary}
    bm.to_mesh(c.data); bm.free(); c.data.update()
    # vertices on the hems, colour lines and panel edges, held when the cloth is thinned out
    edges_f = list(line if isinstance(line, (list, tuple)) else [line] if line else []) + [f for pf, _ in panels for f in pf]
    on = hems | {v.index for v in c.data.vertices if any(abs(f(M @ v.co)) < 2e-4 for f in edges_f)}
    vg = c.vertex_groups.new(name="keep_lines"); vg.add(list(on), 1.0, "REPLACE")
    vg.add([v.index for v in c.data.vertices if v.index not in on], 0.0, "REPLACE")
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

def over_of(body_pc, g):
    """For each garment triangle: the body triangle (same level of detail) nearest its middle. A
    garment's triangle is hidden when a higher layer covers that body triangle."""
    tree = BVHTree.FromPolygons([p for p, _ in body_pc["verts"]], body_pc["tris"])
    out = []
    for t in g["tris"]:
        cen = sum((g["verts"][q][0] for q in t), Vector()) / 3
        out.append(tree.find_nearest(cen)[2] or 0)
    return out

def covered_any(pc, regions, margin=HIDE_IN):
    hs = [covered(pc, f, margin) for f in regions]
    return [any(h[i] for h in hs) for i in range(len(hs[0]))]

def join_into(sh, o):
    for g in sh.vertex_groups:
        if g.name not in o.vertex_groups: o.vertex_groups.new(name=g.name)
    for g in o.vertex_groups:
        if g.name not in sh.vertex_groups: sh.vertex_groups.new(name=g.name)
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True); sh.select_set(True); bpy.context.view_layer.objects.active = sh
    bpy.ops.object.join()

def covered(pc, fields, margin=HIDE_IN):
    """Per triangle of a body pc: hidden under the garment?"""
    inside = [all(f(p, margin) > 0 for f in fields) for p, _ in pc["verts"]]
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
    print("  marks", {k: round(v, 3) for k, v in marks.items() if isinstance(v, float)})
    for G in GARMENTS:
        if frame not in G.get("frames", BODIES): continue  # (skirts and dresses: the woman only, for now)
        gid, gname, gslot = G["id"], G["name"], G["slot"]
        fields = G["region"](marks)
        line = G["lines_m"](marks) if "lines_m" in G else G.get("line")
        sh = make_shell(body, fields, G["off"](marks), G.get("smooth", 0), G.get("sole"), G.get("hull", False), line,
                        panels=G["panels"](marks) if "panels" in G else ())
        regions = [fields]
        for reg, offf, smo in G.get("also", ()):  # more shells joined in (a boot's shaft, a coat's legs)
            f2 = reg(marks); regions.append(f2)
            join_into(sh, make_shell(body, f2, offf(marks), smo, panels=G["panels"](marks) if "panels" in G else ()))
        for part in G.get("parts", ()):
            got = part(marks)(sh, marks)
            add_part(sh, got[0], got[1], pc0, names, mask, got[2] if len(got) > 2 else None)
        if not G.get("hull") and LODS["shell"][0]:  # cloth needs less detail than skin: thin lod 0 out
            thin = decimated([sh], LODS["shell"][0], "keep_lines"); bpy.data.objects.remove(sh); sh = thin
            scl = ((C @ sh.matrix_world).to_3x3() @ Vector((1, 0, 0))).length
            for v in sh.data.vertices: v.co += v.normal * (0.002 / scl)  # (thinning pulls the cloth in a little)
        rolef = G["role_m"](marks) if "role_m" in G else G.get("role") or (lambda cen: gslot)
        g0 = collect([sh], idx, lambda o, col, cen, t: rolef(cen))
        roles0 = list(g0["roles"])
        gm0 = transfer(pc0, g0, morphs0)
        g0["roles"] = roles0
        g0["shade"] = [int(round(128 + (v - 128) * 0.15)) for v in g0["shade"]]  # cloth: a little of the skin's creases
        if "shade_fn" in G:  # (quilting)
            for ti, t in enumerate(g0["tris"]):
                cen = sum((g0["verts"][q][0] for q in t), Vector()) / 3
                g0["shade"][ti] = max(0, min(255, int(round(g0["shade"][ti] * G["shade_fn"](cen)))))
        if tips and "breasts" in gm0 and gslot in ("top", "outer"): bridge_bust(g0, gm0, pc0, morphs0, tips)
        # a top hides the bottoms above its hem (bind pose y, a little above the lowest cloth)
        ext = {"coverAbove": round(min(p.y for p, _ in g0["verts"]) + 0.03, 4)} if gslot in ("top", "outer") else None
        if gslot == "shoes":  # shoes hide the socks inside them (below their top edge)
            ext = {"coverBelow": round(max(p.y for p, _ in g0["verts"]) - 0.015, 4)}
        hide0 = covered_any(body_pcs[0], regions)
        out_pieces.append(pack(g0, frame, gslot, gid, gname, "shell", True, 0, gm0, hide=hide0, extra=ext, over=over_of(body_pcs[0], g0)))
        print("  %s lod0: %d tris, hides %d body tris" % (gid, len(g0["tris"]), sum(hide0)))
        for lod in (1, 2):
            j = decimated([sh], LODS["shell"][lod])
            # decimating cuts across curves, pulling the cloth in: push the coarse copy back out
            sc = ((C @ j.matrix_world).to_3x3() @ Vector((1, 0, 0))).length
            for v in j.data.vertices: v.co += v.normal * ((0.003 if lod == 1 else 0.006) / sc)
            g = collect([j], idx, lambda *a: gslot)  # (roles come from lod 0)
            gm = transfer(g0, g, gm0)
            out_pieces.append(pack(g, frame, gslot, gid, gname, "shell", True, lod, gm, hide=covered_any(body_pcs[lod], regions, 0.0), extra=ext, over=over_of(body_pcs[lod], g)))  # (coarse copies don't match: hide all under it)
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
