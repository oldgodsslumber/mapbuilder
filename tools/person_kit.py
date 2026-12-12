"""Map Builder person kit: rigged low-poly people (FBX) -> js/person-kit.js, the parts the
Person Builder mixes and matches.

Run it through Blender (4.2 or later), with no window:

    blender -b --factory-startup -P tools/person_kit.py -- --man DIR --woman FILE [--out js/person-kit.js]

  --man DIR      folder holding the men's FBX files (Male_Casual, Male_LongSleeve, Male_Suit,
                 Male_Shirt): one shared base mesh, skeleton 'HumanArmature'
  --woman FILE   the woman's FBX (Formal.fbx): separate Head/Body/Legs/Feet meshes, skeleton
                 'CharacterArmature'
  --out FILE     where the kit goes (default: js/person-kit.js beside this tool)

What it does
  * Two body FRAMES, 'man' and 'woman', each with its own skeleton (bind pose + a standing pose
    taken from frame 1 of the idle clip; both rest poses are T-poses).
  * Every model is cut into SLOT pieces by material and by the bone region each face hangs off:
      body        head + neck skin, eyes, hands (one per frame, always worn)
      hair        hair faces above the eyes / behind the face
      facialHair  hair faces on the lower front of the face (the suit's beard)
      top         shirt materials + bare arm/torso skin (a T-shirt carries its own forearms)
      bottom      trouser/skirt materials + bare leg skin
      shoes       shoes, socks + foot skin
    The men share one base mesh, so seams at the neck, wrists and ankles line up and any top
    fits any bottom. The men's files paint the shoes with the 'Eyes' material: faces on the feet
    are treated as shoes whatever their material says.
  * Hair and facial hair hang off the head bone only, so each one is also fitted onto the other
    frame's head (box-to-box in head space) and weighted fully to its Head bone.
  * Tops, bottoms and shoes are also fitted onto the other frame (tools/person_fit.py, run in
    place near the end): see that file's header.
  * Identical pieces (same shape and colours) are kept once.
  * Each triangle carries a colour ROLE the user repaints (skin, hair, top, top2, ...).

Output: js/person-kit.js sets window.MB.personKit (see that file's header for the format). It is
plain data plus base64 typed arrays, readable by any other app without this one.
"""
import bpy, sys, os, json, math, base64, struct, argparse, hashlib, re
import mathutils
from mathutils import Matrix, Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument("--man", required=True)
ap.add_argument("--woman", required=True)
ap.add_argument("--out", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "js", "person-kit.js"))
args = ap.parse_args(argv)

ROLES = ["skin", "eyes", "hair", "hair2", "top", "top2", "detail", "bottom", "socks", "shoes"]
# Height of the top of the head (skin, not hair) after scaling, metres
HEAD_TOP = {"man": 1.76, "woman": 1.64}
STAND = {"man": "Man_Idle", "woman": "Idle_Neutral"}
POS_UNIT = 10000.0  # positions stored as int16 tenths of a millimetre (+-3.27 m)

# glTF / vehicle frame: x across, y up, z forward. Blender: z up, the models face -y.
C = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)))

# Which bone region a face hangs off (by the bone that carries most of its weight)
def zone_of(bone):
    b = re.sub(r"\.(L|R)$", "", bone)
    if b in ("Head", "Neck"): return "head"
    if b in ("Foot",): return "foot"
    if b in ("Hips", "UpperLeg", "LowerLeg"): return "leg"
    if b in ("Palm", "MiddleHand", "Fingers", "Wrist") or re.match(r"^(Thumb|Index|Middle|Ring|Pinky)\d", b): return "hand"
    return "torso"  # Body, Abdomen, Torso, Chest, Shoulder, UpperArm, LowerArm

# Men's pieces: (source file stem, slot) -> (id, name). Pieces not listed keep an id from the file.
NAMES = {
    ("Male_Casual", "body"): ("man", "Man"),
    ("Male_Casual", "hair"): ("crop", "Short crop"),
    ("Male_LongSleeve", "hair"): ("crop", "Short crop"),
    ("Male_Suit", "hair"): ("swept", "Swept back"),
    ("Male_Shirt", "hair"): ("spiky", "Spiky"),
    ("Male_Suit", "facialHair"): ("beard", "Full beard"),
    ("Male_Casual", "top"): ("tee", "T-shirt"),
    ("Male_LongSleeve", "top"): ("sweater", "Sweater"),
    ("Male_Suit", "top"): ("suit-jacket", "Suit jacket, shirt and tie"),
    ("Male_Shirt", "top"): ("raglan", "Raglan tee"),
    ("Male_Casual", "bottom"): ("shorts", "Shorts"),
    ("Male_LongSleeve", "bottom"): ("jeans", "Jeans"),
    ("Male_Suit", "bottom"): ("suit-trousers", "Suit trousers"),
    ("Male_Shirt", "bottom"): ("slim-trousers", "Slim trousers"),
    ("Male_Casual", "shoes"): ("shoes", "Shoes and socks"),
    ("Male_LongSleeve", "shoes"): ("shoes", "Shoes and socks"),
    ("Male_Suit", "shoes"): ("shoes", "Shoes and socks"),  # same shoe, sock ring under the cuff
    ("Male_Shirt", "shoes"): ("trainers", "Trainers"),  # same shoe as the casual one: dropped as a duplicate
    ("Formal", "body"): ("woman", "Woman"),
    ("Formal", "hair"): ("updo", "Updo with ponytail"),
    ("Formal", "top"): ("sleeveless-bodice", "Sleeveless dress top"),
    ("Formal", "bottom"): ("flared-skirt", "Flared skirt"),
    ("Formal", "shoes"): ("flats", "Flats"),
}
# The body piece comes from one model per frame (the others share it)
BODY_FROM = {"man": "Male_Casual", "woman": "Formal"}
# Models whose lower-face hair is a beard (elsewhere it is sideburns or loose locks: still hair)
BEARDS = {"Male_Suit"}
# Men read in this order: the first model to give a piece id keeps it
MEN_ORDER = ["Male_Casual", "Male_LongSleeve", "Male_Suit", "Male_Shirt"]

def material_role(mat, zone, mesh=""):
    """(slot, role) for a face, from its material name and bone region. The woman's model comes
    already split into Head / Body / Legs / Feet meshes, which decide her slots."""
    m = mat.lower()
    part = next((k for k in ("head", "body", "legs", "feet") if mesh.lower().endswith("_" + k)), None)
    if part:
        if part == "head": return ("body", "skin") if m == "skin" else ("body", "eyes") if m == "brown" else ("hair", "hair")
        if part == "feet": return "shoes", ("skin" if m == "skin" else "shoes")
        if part == "legs": return "bottom", ("skin" if m == "skin" else "bottom")
        if m == "skin": return ("body" if zone == "hand" else "top"), "skin"
        return "top", ("detail" if m == "gold" else "top")
    if zone == "foot":
        # the ankle ring is socks on one model and trouser cuff on another: it always goes with
        # the shoes (as socks), so any trousers or shorts meet any shoes without a gap
        if m in ("socks", "pants"): return "shoes", "socks"
        if m == "skin": return "shoes", "skin"
        return "shoes", "shoes"
    if m == "eyes" or m == "brown":
        # the men's files paint the shoes with the eye material: away from the head (shoe faces
        # weighted mostly to the shin land here, not in the foot zone) it is shoe
        if zone != "head": return "shoes", "shoes"
        return "body", "eyes"
    if m == "hair": return "hair", "hair"
    if m == "hair2": return "hair", "hair2"
    if m == "shirt": return "top", "top"
    if m == "shirt2": return "top", "top2"
    if m == "details": return "top", "top2"
    if m == "tietexture": return "top", "detail"
    if m == "gold": return "top", "detail"
    if m == "pants": return "bottom", "bottom"
    if m in ("socks",): return "shoes", "socks"
    if m in ("shoes",): return "shoes", "shoes"
    if m == "skin":
        return {"head": "body", "hand": "body", "torso": "top", "leg": "bottom", "foot": "shoes"}[zone], "skin"
    return None, None

def load(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=path)
    arm = [o for o in bpy.data.objects if o.type == "ARMATURE"][0]
    arm.data.pose_position = "REST"
    bpy.context.view_layer.update()
    return arm, [o for o in bpy.data.objects if o.type == "MESH"]

def frame_skeleton(arm, meshes, frame):
    """Bones that deform (plus their parents), bind and stand matrices in glTF space (unscaled)."""
    used = set()
    for o in meshes:
        for g in o.vertex_groups:
            if g.name in arm.data.bones: used.add(g.name)
    keep = set()
    for n in used:
        b = arm.data.bones[n]
        while b: keep.add(b.name); b = b.parent
    order = [b.name for b in arm.data.bones if b.name in keep]  # parents come first in Blender's list
    idx = {n: i for i, n in enumerate(order)}
    W = arm.matrix_world
    bind_w = {n: C @ (W @ arm.data.bones[n].matrix_local) @ C.inverted() for n in order}
    # standing pose: frame 1 of the idle clip
    act = [a for a in bpy.data.actions if a.name.endswith("|" + STAND[frame])][0]
    arm.animation_data.action = act
    arm.data.pose_position = "POSE"
    bpy.context.scene.frame_set(1)
    bpy.context.view_layer.update()
    stand_w = {n: C @ (W @ arm.pose.bones[n].matrix) @ C.inverted() for n in order}
    arm.data.pose_position = "REST"
    bpy.context.view_layer.update()
    # each bone as a line from head to tail (bind pose, glTF axes, unscaled), for fitting clothes
    segs = {n: (C @ (W @ arm.data.bones[n].head_local), C @ (W @ arm.data.bones[n].tail_local)) for n in order}
    return order, idx, bind_w, stand_w, act, segs

def faces_of(arm, meshes, frame, stem, scale, idx):
    """Cut the meshes into pieces: {slot: {verts: {key: (pos, joints, weights)}, tris: [(k0,k1,k2,role)]}}"""
    arm.data.pose_position = "REST"
    bpy.context.view_layer.update()
    pieces = {}
    eye_pts, head_pts = [], []
    recs = []
    for o in meshes:
        me = o.data
        gname = {g.index: g.name for g in o.vertex_groups}
        M = C @ o.matrix_world
        def vinfo(vi):
            v = me.vertices[vi]
            p = (M @ v.co) * scale
            ws = sorted(((g.weight, gname[g.group]) for g in v.groups if gname.get(g.group) in idx and g.weight > 0), reverse=True)[:4]
            tot = sum(w for w, _ in ws) or 1
            return p, [(idx[n], w / tot) for w, n in ws]
        cache = {}
        for poly in me.polygons:
            mat = me.materials[poly.material_index].name if poly.material_index < len(me.materials) and me.materials[poly.material_index] else ""
            vs = list(poly.vertices)
            infos = []
            for vi in vs:
                if vi not in cache: cache[vi] = vinfo(vi)
                infos.append(cache[vi])
            acc = {}
            for _, ws in infos:
                for j, w in ws: acc[j] = acc.get(j, 0) + w
            dom = max(acc, key=acc.get) if acc else 0
            zone = zone_of(ORDER[frame][dom])
            slot, role = material_role(mat, zone, o.name)
            if slot is None:
                print("  ! unmapped material", mat, "in", stem); continue
            cen = sum((i[0] for i in infos), Vector()) / len(infos)
            recs.append((o.name, vs, infos, slot, role, cen, zone))
            if role == "eyes" and zone == "head": eye_pts.append(cen)
            if role == "skin" and zone == "head": head_pts.append(cen)
    eye_z = sum(p.y for p in eye_pts) / len(eye_pts)
    face_z = sum(p.z for p in head_pts) / len(head_pts)  # z = forward
    for oname, vs, infos, slot, role, cen, zone in recs:
        # beard: hair faces below the eyes, on the front half of the head
        if slot == "hair" and stem in BEARDS and cen.y < eye_z - 0.01 and cen.z > face_z - 0.005:
            slot = "facialHair"
        pc = pieces.setdefault(slot, {"verts": {}, "tris": []})
        keys = []
        for vi, info in zip(vs, infos):
            k = (oname, vi)
            pc["verts"].setdefault(k, info)
            keys.append(k)
        for t in range(1, len(keys) - 1):  # fan: the models' faces are convex quads/tris
            pc["tris"].append((keys[0], keys[t], keys[t + 1], role))
    return pieces

def head_box(piece, head_bind):
    """The head skin's box in head-bone space."""
    inv = head_bind.inverted()
    pts = []
    for k0, k1, k2, role in piece["tris"]:
        if role != "skin": continue
        for k in (k0, k1, k2):
            pts.append(inv @ piece["verts"][k][0])
    mn = Vector([min(p[i] for p in pts) for i in range(3)])
    mx = Vector([max(p[i] for p in pts) for i in range(3)])
    return mn, mx

def b64(fmt, values):
    return base64.b64encode(struct.pack("<" + fmt * len(values), *values)).decode()

def pack_piece(pc, frame, slot, pid, name, src, native):
    keys = list(pc["verts"].keys())
    kidx = {k: i for i, k in enumerate(keys)}
    pos, joints, weights = [], [], []
    for k in keys:
        p, ws = pc["verts"][k]
        pos += [int(round(c * POS_UNIT)) for c in p]
        ws = (ws + [(0, 0.0)] * 4)[:4]
        q = [int(round(w * 255)) for _, w in ws]
        q[0] += 255 - sum(q)
        joints += [j for j, _ in ws]
        weights += q
    idx, roles = [], []
    for k0, k1, k2, role in pc["tris"]:
        idx += [kidx[k0], kidx[k1], kidx[k2]]
        roles.append(ROLES.index(role))
    lo = [min(pos[i::3]) / POS_UNIT for i in range(3)]
    hi = [max(pos[i::3]) / POS_UNIT for i in range(3)]
    return {"id": pid, "slot": slot, "frame": frame, "name": name, "from": src, "native": native,
            "verts": len(keys), "tris": len(roles), "box": [round(v, 3) for v in lo + hi],
            "pos": b64("h", pos), "joints": b64("B", joints), "weights": b64("B", weights),
            "index": b64("H", idx), "roles": b64("B", roles)}

def geom_hash(pc):
    h = hashlib.sha1()
    for k0, k1, k2, role in pc["tris"]:
        for k in (k0, k1, k2):
            h.update(struct.pack("<3i", *[int(round(c * 1000)) for c in pc["verts"][k][0]]))
        h.update(role.encode())
    return h.hexdigest()

def mat16(m):
    return [round(m[r][c], 6) for c in range(4) for r in range(4)]  # column-major like glTF

ORDER = {}
frames, raw = {}, []  # raw: (frame, stem, pieces)

def do_frame(frame, paths):
    first = True
    for path in paths:
        arm, meshes = load(path)
        order, idx, bind_w, stand_w, act, segs = frame_skeleton(arm, meshes, frame)
        stem = os.path.splitext(os.path.basename(path))[0]
        if first:
            ORDER[frame] = order
            # scale so the top of the head skin lands at HEAD_TOP
            arm.data.pose_position = "REST"; bpy.context.view_layer.update()
            ztop = -1e9
            for o in meshes:
                me = o.data
                for poly in me.polygons:
                    if me.materials[poly.material_index].name.lower() != "skin": continue
                    for vi in poly.vertices:
                        ztop = max(ztop, (o.matrix_world @ me.vertices[vi].co).z)
            scale = HEAD_TOP[frame] / ztop
            S = Matrix.Scale(scale, 4)
            def local(wmap):
                out = []
                for n in order:
                    pn = arm.data.bones[n].parent
                    w = S @ wmap[n] @ S.inverted()
                    if pn and pn.name in wmap:
                        w = (S @ wmap[pn.name] @ S.inverted()).inverted() @ w
                    out.append(w)
                return out
            bones = []
            bl, sl = local(bind_w), local(stand_w)
            for i, n in enumerate(order):
                pn = arm.data.bones[n].parent
                bones.append({"name": n, "parent": order.index(pn.name) if pn and pn.name in idx else -1,
                              "bind": mat16(bl[i]), "stand": mat16(sl[i])})
            frames[frame] = {"name": frame.capitalize(), "height": HEAD_TOP[frame], "scale": round(scale, 6), "bones": bones,
                             "head": order.index("Head"), "headBind": S @ bind_w["Head"] @ S.inverted(),
                             "clip": act.name.split("|")[-1], "standCheck": (arm, meshes),
                             "segs": {n: (h * scale, t * scale) for n, (h, t) in segs.items()},
                             "parents": {n: (arm.data.bones[n].parent.name if arm.data.bones[n].parent and arm.data.bones[n].parent.name in idx else None) for n in order}}
            first = False
            # check: our skinning of the standing pose against Blender's own
            check_stand(arm, meshes, frame, scale, idx, bl, sl, order)
        else:
            assert order == ORDER[frame], "skeletons differ between " + stem + " and the first model"
        pieces = faces_of(arm, meshes, frame, stem, frames[frame]["scale"], idx)
        raw.append((frame, stem, pieces))
        print("  %s: %s" % (stem, ", ".join("%s %d" % (s, len(p["tris"])) for s, p in sorted(pieces.items()))))

def worlds(locals_, order, arm):
    out = []
    for i, n in enumerate(order):
        pn = arm.data.bones[n].parent
        out.append(out[order.index(pn.name)] @ locals_[i] if pn and pn.name in order else locals_[i])
    return out

def check_stand(arm, meshes, frame, scale, idx, bl, sl, order):
    """Skin every vertex with the stored matrices and compare with Blender's evaluated mesh."""
    Wb, Ws = worlds(bl, order, arm), worlds(sl, order, arm)
    K = [Ws[i] @ Wb[i].inverted() for i in range(len(order))]
    arm.data.pose_position = "POSE"; bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    worst = 0
    for o in meshes:
        gname = {g.index: g.name for g in o.vertex_groups}
        ev = o.evaluated_get(dg); em = ev.to_mesh()
        M = C @ o.matrix_world
        for v, e in zip(o.data.vertices, em.vertices):
            p = (M @ v.co) * scale
            ws = sorted(((g.weight, gname[g.group]) for g in v.groups if gname.get(g.group) in idx and g.weight > 0), reverse=True)[:4]
            tot = sum(w for w, _ in ws) or 1
            q = Vector()
            for w, n in ws: q += (K[idx[n]] @ p) * (w / tot)
            want = (C @ ev.matrix_world @ e.co) * scale
            worst = max(worst, (q - want).length)
        ev.to_mesh_clear()
    arm.data.pose_position = "REST"; bpy.context.view_layer.update()
    print("  stand pose check (%s): worst vertex off by %.1f mm (4 strongest bones kept)" % (frame, worst * 1000))

men = sorted(os.path.join(args.man, d, f) for d in os.listdir(args.man) if os.path.isdir(os.path.join(args.man, d))
             for f in os.listdir(os.path.join(args.man, d)) if f.lower().endswith(".fbx"))
men += sorted(os.path.join(args.man, f) for f in os.listdir(args.man) if f.lower().endswith(".fbx"))
rank = lambda p: MEN_ORDER.index(os.path.splitext(os.path.basename(p))[0]) if os.path.splitext(os.path.basename(p))[0] in MEN_ORDER else 99
men.sort(key=rank)
print("men:", [os.path.basename(m) for m in men])
do_frame("man", men)
do_frame("woman", [args.woman])

# ---- trouser waists --------------------------------------------------------------------------------
# The suit's trousers carry a flared skirt round the hips, made to sit inside the jacket's tails.
# Under any other top it sticks out below the hem. Their waistband under it is the casual jeans'
# own, so a man's bottom drops any face above the hips that the body model's bottom doesn't have:
# every bottom then meets every top the same way.
HIP_Y = 0.85  # metres, kit units; the shortest top's hem is at about 0.92
def tri_keys(pc):
    out = []
    for k0, k1, k2, role in pc["tris"]:
        cs = [tuple(int(round(c * 1000)) for c in pc["verts"][k][0]) for k in (k0, k1, k2)]
        out.append((tuple(sorted(cs)), sum(c[1] for c in cs) / 3000.0))
    return out
for frame in frames:
    ref = next((p["bottom"] for f, st, p in raw if f == frame and st == BODY_FROM[frame] and "bottom" in p), None)
    if ref is None: continue
    have = {k for k, _ in tri_keys(ref)}
    for f, st, pieces in raw:
        if f != frame or st == BODY_FROM[frame] or "bottom" not in pieces: continue
        pc = pieces["bottom"]
        keep = [t for t, (k, y) in zip(pc["tris"], tri_keys(pc)) if k in have or y < HIP_Y]
        if len(keep) != len(pc["tris"]):
            print("  %s bottom: dropped %d faces above the hips the %s bottom lacks" % (st, len(pc["tris"]) - len(keep), BODY_FROM[frame]))
            pc["tris"] = keep
            used = {k for t in keep for k in t[:3]}
            pc["verts"] = {k: v for k, v in pc["verts"].items() if k in used}

# ---- collect pieces ------------------------------------------------------------------------------
out_pieces, seen = [], {}
headpieces = []  # (frame, slot, pid, name, src, pc) for cross-fitting
natives = []     # every native piece, unpacked: the same tuples
for frame, stem, pieces in raw:
    for slot, pc in pieces.items():
        if slot == "body" and BODY_FROM[frame] != stem: continue
        pid, name = NAMES.get((stem, slot), (stem.lower().replace("male_", "") + "-" + slot, stem + " " + slot))
        h = geom_hash(pc)
        if (frame, slot, pid) in seen or h in seen:
            continue
        seen[(frame, slot, pid)] = seen[h] = True
        out_pieces.append(pack_piece(pc, frame, slot, pid, name, stem, True))
        if slot in ("hair", "facialHair"): headpieces.append((frame, slot, pid, name, stem, pc))
        natives.append((frame, slot, pid, name, stem, pc))

# Every man's model wears the same shoe, so the pack has one. Ankle boots are that shoe plus a
# shaft: the casual jeans' lower leg, pushed out a few millimetres and painted as shoe, so it shows
# over any trousers (tucked in) or bare shins. The sock band under it becomes shoe too.
BOOT_TOP, BOOT_PUSH = 0.16, 0.005  # metres: shaft height above the floor, how far it stands out
def mix_info(i0, i1, t):
    """A vertex part-way along an edge: position and skin weights blended, 4 strongest kept."""
    (p0, w0), (p1, w1) = i0, i1
    acc = {}
    for j, w in w0: acc[j] = acc.get(j, 0) + w * (1 - t)
    for j, w in w1: acc[j] = acc.get(j, 0) + w * t
    ws = sorted(acc.items(), key=lambda e: -e[1])[:4]
    tot = sum(w for _, w in ws) or 1
    return (p0.lerp(p1, t), [(j, w / tot) for j, w in ws])
for frame, stem, pieces in raw:
    if frame == "man" and stem == BODY_FROM[frame] and "shoes" in pieces and "bottom" in pieces:
        pc, legs = pieces["shoes"], pieces["bottom"]
        # the trouser legs below BOOT_TOP, each face clipped at that height
        sv, st, cut = {}, [], {}
        def edge_point(ka, kb):
            key = (ka, kb) if ka < kb else (kb, ka)
            if key not in cut:
                ia, ib = legs["verts"][key[0]], legs["verts"][key[1]]
                t = (BOOT_TOP - ia[0].y) / (ib[0].y - ia[0].y)
                cut[key] = ("bootcut", len(cut))
                sv[cut[key]] = mix_info(ia, ib, t)
            return cut[key]
        # the shoe's own ankle ring (socks, or the trouser cuff over them) is part of the shaft too
        src = dict(legs["verts"]); src.update(pc["verts"])
        legs = {"verts": src, "tris": legs["tris"] + [t for t in pc["tris"] if t[3] == "socks"]}
        for k0, k1, k2, _ in legs["tris"]:
            ks = [k0, k1, k2]
            below = [legs["verts"][k][0].y <= BOOT_TOP for k in ks]
            if not any(below): continue
            poly = []
            for i in range(3):
                a, b = ks[i], ks[(i + 1) % 3]
                if below[i]:
                    sv[a] = legs["verts"][a]; poly.append(a)
                if below[i] != below[(i + 1) % 3]: poly.append(edge_point(a, b))
            for i in range(1, len(poly) - 1): st.append((poly[0], poly[i], poly[i + 1]))
        # push each vertex out from its leg's centre at that height
        verts = dict(pc["verts"])
        for k, (p, ws) in sv.items():
            ring = [q[0] for q in sv.values() if abs(q[0].y - p.y) < 0.03 and (q[0].x > 0) == (p.x > 0)]
            c = sum(ring, Vector()) / len(ring)
            out = Vector((p.x - c.x, 0, p.z - c.z))
            verts[("boot", k)] = (p + out.normalized() * BOOT_PUSH if out.length > 1e-6 else p, ws)
        tris = [(a, b, c, "shoes" if r == "socks" else r) for a, b, c, r in pc["tris"]]
        tris += [(("boot", a), ("boot", b), ("boot", c), "shoes") for a, b, c in st]
        out_pieces.append(pack_piece({"verts": verts, "tris": tris}, frame, "shoes", "boots", "Ankle boots", stem, True))
        natives.append((frame, "shoes", "boots", "Ankle boots", stem, {"verts": verts, "tris": tris}))
        print("  boots: shoe + %d shaft faces" % len(st))

# head boxes per frame, from each frame's body piece
boxes = {}
for frame, stem, pieces in raw:
    if BODY_FROM[frame] == stem: boxes[frame] = head_box(pieces["body"], frames[frame]["headBind"])

for frame, slot, pid, name, stem, pc in headpieces:
    for other in frames:
        if other == frame: continue
        (smn, smx), (tmn, tmx) = boxes[frame], boxes[other]
        Hs, Ht = frames[frame]["headBind"], frames[other]["headBind"]
        Hs_inv = Hs.inverted()
        hj = frames[other]["head"]
        verts = {}
        for k, (p, ws) in pc["verts"].items():
            l = Hs_inv @ p
            l = Vector([tmn[i] + (l[i] - smn[i]) * (tmx[i] - tmn[i]) / (smx[i] - smn[i]) for i in range(3)])
            verts[k] = (Ht @ l, [(hj, 1.0)])
        out_pieces.append(pack_piece({"verts": verts, "tris": pc["tris"]}, other, slot, pid, name, stem, False))

# ---- bald styles (man) -----------------------------------------------------------------------------
# The man's head is open under his hair. Bald is a dome of skin filling that hole, shaped like the
# skull; Friar Tuck is the dome plus the short crop's sides and back (bare crown and forehead).
# Neither is fitted onto the woman: her head is whole, so she needs no scalp.
FRIAR_UP, FRIAR_FRONT = 38, 60  # degrees: hair below this angle up the skull, and this far round from the front
def open_loops(pc, near=0.0005):
    """Boundary loops of a piece, as lists of vertex keys (welded by position)."""
    q = lambda k: tuple(int(round(c / near)) for c in pc["verts"][k][0])
    rep, edges = {}, {}
    for t in pc["tris"]:
        ks = [rep.setdefault(q(k), k) for k in t[:3]]
        for i in range(3):
            a, b = ks[i], ks[(i + 1) % 3]
            e = (a, b) if q(a) < q(b) else (b, a)
            edges[e] = edges.get(e, 0) + 1
    nxt = {}
    for (a, b), n in edges.items():
        if n == 1:
            nxt.setdefault(a, []).append(b); nxt.setdefault(b, []).append(a)
    loops, seen = [], set()
    for s0 in nxt:
        if s0 in seen: continue
        loop, cur, prev = [], s0, None
        while cur is not None and cur not in seen:
            seen.add(cur); loop.append(cur)
            cand = [n for n in nxt[cur] if n != prev and n not in seen]
            prev, cur = cur, (cand[0] if cand else None)
        loops.append(loop)
    return loops

for frame, stem, pieces in raw:
    if frame != "man" or stem != BODY_FROM[frame]: continue
    body, crop = pieces["body"], pieces["hair"]
    hj = frames[frame]["head"]
    loops = [l for l in open_loops(body) if min(body["verts"][k][0].y for k in l) > HEAD_TOP[frame] - 0.15]
    loop = max(loops, key=len)
    rim = [body["verts"][k][0] for k in loop]
    # the skull as an ellipsoid: across and front-back from the hole, height from the hair's top
    hair_top = max(v[0].y for v in crop["verts"].values())
    cx = sum(p.x for p in rim) / len(rim); cz = (min(p.z for p in rim) + max(p.z for p in rim)) / 2
    rx = max(abs(p.x - cx) for p in rim) * 1.02
    rz = (max(p.z for p in rim) - min(p.z for p in rim)) / 2 * 1.02
    cy = min(p.y for p in rim)
    ry = hair_top - 0.012 - cy  # the scalp sits about a centimetre under the hair
    SC = Vector((cx, cy, cz))
    def onskull(p):
        d = p - SC
        n = math.sqrt((d.x / rx) ** 2 + (max(d.y, 0) / ry) ** 2 + (d.z / rz) ** 2) or 1
        return SC + d / n
    apex = Vector((cx, cy + ry, cz))
    RINGS = 5
    verts, tris = {}, []
    for i, p in enumerate(rim):
        fix = p - onskull(p)  # keeps ring 0 exactly on the hole's edge
        for r in range(RINGS + 1):
            t = r / RINGS
            # rings close in on the apex; each point is pushed out onto the skull
            q = p.lerp(apex, t)
            verts[("scalp", i, r)] = (onskull(q) + fix * (1 - t) ** 2, [(hj, 1.0)])
    verts[("scalp", "apex")] = (apex, [(hj, 1.0)])
    n = len(rim)
    # winding: face outward (away from the skull centre)
    def tri(a, b, c):
        pa, pb, pc_ = verts[a][0], verts[b][0], verts[c][0]
        nrm = (pb - pa).cross(pc_ - pa)
        if nrm.dot((pa + pb + pc_) / 3 - SC) < 0: a, b = b, a
        tris.append((a, b, c, "skin"))
    for i in range(n):
        j = (i + 1) % n
        for r in range(RINGS):
            tri(("scalp", i, r), ("scalp", j, r), ("scalp", j, r + 1))
            tri(("scalp", i, r), ("scalp", j, r + 1), ("scalp", i, r + 1))
    # the last ring is all but the apex: close it with a fan
    for i in range(n):
        tri(("scalp", i, RINGS), ("scalp", (i + 1) % n, RINGS), ("scalp", "apex"))
    scalp = {"verts": verts, "tris": tris}
    out_pieces.append(pack_piece(scalp, frame, "hair", "bald", "Bald", stem, True))
    # Friar Tuck: the crop's faces low on the skull (by angle up from its centre), all round but
    # the front: a horseshoe over the ears and round the back
    def keep_friar(t):
        c = sum((crop["verts"][k][0] for k in t[:3]), Vector()) / 3 - SC
        up = math.degrees(math.atan2(c.y / ry, math.hypot(c.x / rx, c.z / rz)))
        round_ = abs(math.degrees(math.atan2(c.x, c.z)))  # 0 = straight ahead, 180 = the back
        return up < FRIAR_UP and round_ > FRIAR_FRONT
    ring = [t for t in crop["tris"] if keep_friar(t)]
    fv = dict(verts); fv.update({k: crop["verts"][k] for t in ring for k in t[:3]})
    out_pieces.append(pack_piece({"verts": fv, "tris": tris + ring}, frame, "hair", "friar", "Friar Tuck", stem, True))
    print("  bald: scalp %d faces over a %d-edge hole; friar: + %d hair faces" % (len(tris), n, len(ring)))

# ---- clothes and shoes fitted across to the other frame (tools/person_fit.py) -------------------------
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "person_fit.py"), encoding="utf-8").read())

for f in frames.values():
    del f["headBind"], f["standCheck"], f["segs"], f["parents"]

kit = {
    "format": "open-world-map-builder/person-kit", "version": 1,
    "units": "metres; x across (+x = the person's left), y up, z forward (the person faces +z); feet at y = 0",
    "posUnit": 1 / POS_UNIT, "roles": ROLES, "slots": ["body", "hair", "facialHair", "top", "bottom", "shoes"],
    "frames": frames, "pieces": out_pieces,
    "credits": "Low-poly men and woman by Quaternius (quaternius.com), CC0. Cut into parts by tools/person_kit.py.",
}
os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
body = json.dumps(kit, separators=(",", ":"))
header = """// GENERATED by tools/person_kit.py - do not edit by hand; re-run the tool instead.
// The Person Builder's parts: two body frames (man, woman), each with a skeleton, and slot pieces
// (body, hair, facialHair, top, bottom, shoes) cut from Quaternius' CC0 low-poly people.
//
// Format (all plain JSON, readable by other apps):
//   frames[f] = {name, height (top of the head, metres), scale (applied to the source file),
//                head (bone index), clip (the stand pose's source), bones: [{name, parent, bind, stand}]}
//     bind / stand: the bone's LOCAL matrix (16 numbers, column-major, like glTF) in the bind
//     (T-)pose and in the standing pose. Skinning matrix = world(stand) * inverse(world(bind)).
//   pieces[] = {id, slot, frame, name, from, native, verts, tris, box, pos, joints, weights,
//               index, roles}
//     pos: base64 int16 xyz in units of posUnit metres (bind pose); joints: base64 uint8 x4
//     (bone indices into the frame's bones); weights: base64 uint8 x4 (sum 255); index: base64
//     uint16 triangle corners; roles: base64 uint8 per triangle, into roles[].
//     native false = a piece made for the other frame and fitted across: hair and beards head box
//     to head box; clothes and shoes by tools/person_fit.py (skin distance along the bones, cut and
//     stitched to this frame's seam rings).
//   Pieces of one frame share a base surface: where two worn pieces have a face in the same
//   place (a cuff over the wrist, jeans over the sock ring) draw only the outer one
//   (top > bottom > shoes > hair > facialHair > body).
"""
with open(args.out, "w", encoding="utf-8", newline="\n") as fh:
    fh.write(header + "(window.MB = window.MB || {}).personKit = " + body + ";\n")
print("wrote %s: %d pieces, %.0f KB" % (args.out, len(out_pieces), len(body) / 1024))
for p in out_pieces:
    print("  %-6s %-11s %-20s %5d tris %s%s" % (p["frame"], p["slot"], p["id"], p["tris"], "" if p["native"] else "(fitted)", ""))
