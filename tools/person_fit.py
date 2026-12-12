"""Clothes and shoes fitted across from the other body frame (man <-> woman).

Not a script of its own: tools/person_kit.py runs this file in place (exec), after it has cut
the native pieces, so everything here sees the kit script's names (frames, raw, natives,
out_pieces, ORDER, BODY_FROM, pack_piece, mix_info, open_loops, Vector...).

How a piece is fitted onto the other body
  1. Skin distance. Each vertex is described against every bone it follows: how far along the
     bone (0..1), which way round it, and how far it stands off the source body's surface in
     that direction (a ray from the bone's axis). It is rebuilt at the same place on the
     partner bone, the same distance off the target body. The results are blended by the skin
     weights, like skinning. Where a ray finds no surface (the woman has no legs under her
     skirt) the bone's typical size ratio is used instead, and the difference is smoothed out
     over the mesh so there's no step where the rays stop.
     Shoes are simpler: fitted foot box to foot box, like hair is fitted head to head.
  2. Weights are renamed onto the partner bones.
  3. Seams. Where a fitted piece meets a target piece at a seam ring (neck, wrists, waist,
     ankles), whatever reaches past the ring is cut off, the opening is moved onto the ring if
     it's within SNAP, and a strip of triangles stitches it to the ring's own vertices. Same
     positions and weights as the target piece's, so nothing tears when it moves.
  4. Clipping. A fitted piece is pushed outside any piece it's worn over (and inside any piece
     worn over it), FIT_GAP clear, wherever the two overlap.
"""
from mathutils.bvhtree import BVHTree

FIT_GAP = 0.005   # metres a fitted piece stays clear of the surface under or over it
SNAP = 0.075      # an opening this close to a seam ring is moved onto it, not bridged
FALL = 0.09       # how far into the garment that move fades out
REACH = 0.12      # furthest an opening can be from its ring and still be stitched to it
SMOOTH = 12       # smoothing passes over the ray-measured part of the fit
PRIO = ["top", "bottom", "shoes", "hair", "facialHair", "body"]  # outermost first, as the app draws them
FINGERS = re.compile(r"^(Index|Middle|Ring|Pinky)\d$")
OTHER = {"man": "woman", "woman": "man"}

def side_of(n):
    return (n[:-2], n[-2:]) if n[-2:] in (".L", ".R") else (n, "")

def partner(S, T, n):
    """The target frame's bone for a source bone."""
    names = set(ORDER[T])
    if n in names: return n
    b, sd = side_of(n)
    m = {"Bone": "Root", "Root": "Bone", "Chest": "Torso", "Palm": "Wrist", "MiddleHand": "Wrist",
         "Wrist": "Palm", "Fingers": "Middle1", "Thumb3": "Thumb2"}.get(b)
    if m is None and FINGERS.match(b): m = "Fingers"
    if m and m + sd in names: return m + sd
    p = frames[S]["parents"].get(n)
    return partner(S, T, p) if p else ORDER[T][0]

def segpair(S, T, n):
    """A source bone's line and the target line it maps onto. The man's Torso runs from the belly
    to the shoulders; the woman splits that into Torso and Chest."""
    ss, ts = frames[S]["segs"], frames[T]["segs"]
    if S == "man" and n == "Torso":
        return ss["Torso"], (ts["Torso"][0], ts["Chest"][1]), ["Torso", "Chest"]
    if S == "woman" and n in ("Torso", "Chest"):
        lt = (ss["Torso"][1] - ss["Torso"][0]).length; lc = (ss["Chest"][1] - ss["Chest"][0]).length
        h, t = ts["Torso"]; m = h.lerp(t, lt / (lt + lc))
        return ss[n], ((h, m) if n == "Torso" else (m, t)), ["Torso"]
    p = partner(S, T, n)
    return ss[n], ts[p], [p]

def basis(u):
    un = u.normalized()
    ref = Vector((0, 0, 1)) if abs(un.z) < 0.7 else Vector((0, 1, 0))
    e1 = (ref - un * ref.dot(un)).normalized()
    return un, e1, un.cross(e1)

# ---- each frame's reference surface: the body model's own tight outfit ---------------------------
REF = {}
for frame, stem, pieces in raw:
    if stem != BODY_FROM[frame]: continue
    tris = []
    for slot in ("body", "top", "bottom", "shoes"):
        pc = pieces.get(slot)
        if not pc: continue
        for k0, k1, k2, role in pc["tris"]:
            if frame == "woman" and slot == "bottom" and role != "skin": continue  # her skirt stands off her legs
            if role == "eyes": continue
            vs = [pc["verts"][k] for k in (k0, k1, k2)]
            acc = {}
            for _, ws in vs:
                for j, w in ws: acc[j] = acc.get(j, 0) + w
            tris.append(([v[0] for v in vs], ORDER[frame][max(acc, key=acc.get)]))
    REF[frame] = tris

_bvh = {}
def region(F, names):
    out = set(names)
    for n in names:
        p = frames[F]["parents"].get(n)
        if p: out.add(p)
        out |= {c for c, pp in frames[F]["parents"].items() if pp == n}
    return frozenset(out)

def ref_tree(F, bones):
    key = (F, bones)
    if key not in _bvh:
        pts, polys = [], []
        for ps, b in REF[F]:
            if b in bones:
                polys.append((len(pts), len(pts) + 1, len(pts) + 2)); pts += ps
        _bvh[key] = BVHTree.FromPolygons(pts, polys) if polys else None
    return _bvh[key]

def skin_dist(F, names, a, d):
    """Distance from a point on a bone's axis to the frame's surface, looking along d. Only the
    surface hanging off that bone and its neighbours counts, so a ray never lands on another limb."""
    t = ref_tree(F, region(F, names))
    if t is None: return None
    hit = t.ray_cast(a, d, 0.6)
    return hit[3] if hit[0] is not None else None

def cyl(p, seg):
    (h, t) = seg
    u = t - h
    tt = (p - h).dot(u) / u.length_squared
    a = h + u * tt
    r = p - a
    return tt, a, r

def on_bone(S, T, n, p, use_rays):
    """p (on the source body, following bone n) rebuilt on the target body."""
    sseg, tseg, tnames = segpair(S, T, n)
    tt, a, r = cyl(p, sseg)
    rho = r.length
    un, e1, e2 = basis(sseg[1] - sseg[0])
    h2, t2 = tseg
    a2 = h2 + (t2 - h2) * tt
    vn, f1, f2 = basis(t2 - h2)
    if rho < 1e-6: return a2
    c1, c2 = r.dot(e1) / rho, r.dot(e2) / rho
    d2 = (f1 * c1 + f2 * c2).normalized()
    k = ratio(S, T, n)
    if not use_rays: return a2 + d2 * (rho * k)
    Rs = skin_dist(S, [n], a, r / rho)
    Rt = skin_dist(T, tnames, a2, d2)
    if Rs is not None and Rt is not None: rho2 = rho + Rt - Rs
    elif Rs is not None: rho2 = rho + Rs * (k - 1)
    else: rho2 = rho * k
    return a2 + d2 * max(rho2, 0.002)

_k = {}
def ratio(S, T, n):
    """How much bigger round this bone the target body is than the source (median over the
    source surface hanging off it)."""
    if (S, T, n) in _k: return _k[(S, T, n)]
    _k[(S, T, n)] = HEAD_TOP[T] / HEAD_TOP[S]  # guard against recursion while measuring
    sseg, tseg, tnames = segpair(S, T, n)
    rs = []
    pts = [p for ps, b in REF[S] if b == n for p in ps][::2]
    for p in pts:
        tt, a, r = cyl(p, sseg)
        if r.length < 1e-4: continue
        un, e1, e2 = basis(sseg[1] - sseg[0])
        h2, t2 = tseg
        a2 = h2 + (t2 - h2) * tt
        vn, f1, f2 = basis(t2 - h2)
        d2 = (f1 * (r.dot(e1) / r.length) + f2 * (r.dot(e2) / r.length)).normalized()
        Rs = skin_dist(S, [n], a, r.normalized()); Rt = skin_dist(T, tnames, a2, d2)
        if Rs and Rt and Rs > 0.005: rs.append(Rt / Rs)
    if len(rs) >= 6:
        rs.sort(); k = rs[len(rs) // 2]
    else:
        # borrow from the neighbours that could be measured
        near = [m for m in region(S, [n]) if m != n]
        ks = []
        for m in near:
            if (S, T, m) in _k and _k[(S, T, m)] != HEAD_TOP[T] / HEAD_TOP[S]: ks.append(_k[(S, T, m)])
        k = sum(ks) / len(ks) if ks else HEAD_TOP[T] / HEAD_TOP[S]
    _k[(S, T, n)] = k
    return k

def neighbours(pc):
    """Vertex adjacency over the piece, with vertices at the same spot treated as one."""
    q = lambda k: tuple(int(round(c / 0.0005)) for c in pc["verts"][k][0])
    grp = {}
    for k in pc["verts"]: grp.setdefault(q(k), []).append(k)
    nb = {g: set() for g in grp}
    for t in pc["tris"]:
        gs = [q(k) for k in t[:3]]
        for i in range(3):
            for j in range(3):
                if i != j: nb[gs[i]].add(gs[j])
    return q, grp, nb

def rename_weights(S, T, ws, pos):
    acc = {}
    chest_y = frames[T]["segs"]["Chest"][0].y if "Chest" in frames[T]["segs"] else None
    for j, w in ws:
        n = partner(S, T, ORDER[S][j])
        if n == "Torso" and chest_y is not None and pos.y > chest_y: n = "Chest"
        jj = ORDER[T].index(n)
        acc[jj] = acc.get(jj, 0) + w
    out = sorted(acc.items(), key=lambda e: -e[1])[:4]
    tot = sum(w for _, w in out) or 1
    return [(j, w / tot) for j, w in out]

def fit_body(S, T, pc):
    """Step 1 and 2 for clothes: every vertex moved onto the target body, weights renamed."""
    base, full = {}, {}
    for k, (p, ws) in pc["verts"].items():
        tot = sum(w for _, w in ws) or 1
        b = Vector(); f = Vector()
        for j, w in ws:
            n = ORDER[S][j]
            b += on_bone(S, T, n, p, False) * (w / tot)
            f += on_bone(S, T, n, p, True) * (w / tot)
        base[k], full[k] = b, f
    # the ray-measured difference, smoothed over the mesh
    q, grp, nb = neighbours(pc)
    D = {g: sum((full[k] - base[k] for k in ks), Vector()) / len(ks) for g, ks in grp.items()}
    for _ in range(SMOOTH):
        D = {g: D[g] * 0.5 + (sum((D[m] for m in nb[g]), Vector()) / len(nb[g])) * 0.5 if nb[g] else D[g] for g in D}
    verts = {}
    for k, (p, ws) in pc["verts"].items():
        np_ = base[k] + D[q(k)]
        verts[k] = (np_, rename_weights(S, T, ws, np_))
    return {"verts": verts, "tris": list(pc["tris"])}

def foot_box(pc, left):
    pts = [pc["verts"][k][0] for t in pc["tris"] if t[3] == "shoes" for k in t[:3] if (pc["verts"][k][0].x > 0) == left]
    return (Vector([min(p[i] for p in pts) for i in range(3)]), Vector([max(p[i] for p in pts) for i in range(3)]))

def fit_shoes(S, T, pc):
    """Shoes: foot box to foot box, per foot. Above the shoe the leg is the box's width too, which
    is wrong for the ankle: from the top of the shoe up to the ankle ring it tapers to the target
    leg's own thickness there."""
    ref = {F: next(p for f, sl, pid, nm, st, p in natives if f == F and sl == "shoes" and st == BODY_FROM[F]) for F in (S, T)}
    rs, rt = rings_of(S), rings_of(T)
    verts = {}
    for k, (p, ws) in pc["verts"].items():
        left = p.x > 0
        (smn, smx), (tmn, tmx) = foot_box(ref[S], left), foot_box(ref[T], left)
        sc = [(tmx[i] - tmn[i]) / (smx[i] - smn[i]) for i in range(3)]
        np_ = Vector([tmn[i] + (p[i] - smn[i]) * sc[i] for i in range(3)])
        an = "ankleL" if left else "ankleR"
        _, sc_c, _, _ = rs[an]; tr, tc, _, _ = rt[an]
        srr = sum(((q - sc_c) - Vector((0, (q - sc_c).y, 0))).length for q, _ in rs[an][0]) / len(rs[an][0])
        trr = sum(((q - tc) - Vector((0, (q - tc).y, 0))).length for q, _ in tr) / len(tr)
        f = trr / (srr * (sc[0] + sc[2]) / 2)
        ramp = max(0.0, min(1.0, (np_.y - tmx.y) / max(tc.y - tmx.y, 0.01)))
        if ramp > 0:
            # the leg's axis: where the source's ankle centre lands
            ax = Vector([tmn[i] + (sc_c[i] - smn[i]) * sc[i] for i in range(3)])
            d = Vector((np_.x - ax.x, 0, np_.z - ax.z))
            np_ = np_ - d + d * (1 + (f - 1) * ramp)
        verts[k] = (np_, rename_weights(S, T, ws, np_))
    return {"verts": verts, "tris": list(pc["tris"])}

# ---- seam rings ------------------------------------------------------------------------------------
def ring_info(pc, loop):
    pts = [pc["verts"][k][0] for k in loop]
    c = sum(pts, Vector()) / len(pts)
    nrm = Vector()
    for i in range(len(pts)):  # Newell's method
        a, b = pts[i] - c, pts[(i + 1) % len(pts)] - c
        nrm += a.cross(b)
    nrm = nrm.normalized() if nrm.length > 1e-9 else Vector((0, 1, 0))
    rad = max((p - c).length for p in pts)
    return c, nrm, rad

def rings_of(T):
    """The target frame's seam rings, named, from its body model's own top and bottom:
    {name: (ring [(pos, ws)], centre, normal pointing toward the piece across the seam, radius)}"""
    pcs = {sl: p for f, sl, pid, nm, st, p in natives if f == T and st == BODY_FROM[T] and sl in ("top", "bottom")}
    out = {}
    for sl, pc in pcs.items():
        for loop in open_loops(pc):
            c, n, rad = ring_info(pc, loop)
            ring = [pc["verts"][k] for k in loop]
            if sl == "top":
                if c.x > 0.3: name, hint = "wristL", Vector((1, 0, 0))
                elif c.x < -0.3: name, hint = "wristR", Vector((-1, 0, 0))
                elif c.y > 1.2: name, hint = "neck", Vector((0, 1, 0))
                else: name, hint = "waist", Vector((0, -1, 0))  # seen from the top: the bottom is below
            else:
                if c.y < 0.3: name, hint = ("ankleL" if c.x > 0 else "ankleR"), Vector((0, -1, 0))
                else: continue  # the waist comes from the top; skirt hems and thigh openings aren't seams
            if n.dot(hint) < 0: n = -n
            out[name] = (ring, c, n, rad)
    return out

def clip_plane(pc, c, n, rad, only_role=None):
    """Cut off the part of pc beyond the plane through c (n points at the part removed), within
    1.3 x rad of the line through c along n. only_role: only cut triangles of that role."""
    def near(p):
        d = p - c
        return (d - n * d.dot(n)).length < rad * 1.3
    cut, out, removed = {}, [], 0
    for t in pc["tris"]:
        ks = list(t[:3]); role = t[3]
        ps = [pc["verts"][k][0] for k in ks]
        ds = [(p - c).dot(n) for p in ps]
        if max(ds) <= 0 or not any(near(p) for p in ps) or (only_role and role != only_role):
            out.append(t); continue
        removed += 1
        if min(ds) >= 0: continue
        poly = []
        for i in range(3):
            a, b = ks[i], ks[(i + 1) % 3]
            if ds[i] <= 0: poly.append(a)
            if (ds[i] <= 0) != (ds[(i + 1) % 3] <= 0):
                key = (a, b) if str(a) < str(b) else (b, a)
                if key not in cut:
                    da, db = (pc["verts"][key[0]][0] - c).dot(n), (pc["verts"][key[1]][0] - c).dot(n)
                    cut[key] = ("cut", id(pc), len(cut), str(c))
                    pc["verts"][cut[key]] = mix_info(pc["verts"][key[0]], pc["verts"][key[1]], da / (da - db))
                poly.append(cut[key])
        for i in range(1, len(poly) - 1): out.append((poly[0], poly[i], poly[i + 1], role))
    pc["tris"] = out
    used = {k for t in out for k in t[:3]}
    pc["verts"] = {k: v for k, v in pc["verts"].items() if k in used}
    return removed

def angle_in(c, n, p):
    un, e1, e2 = basis(n)
    d = p - c
    return math.atan2(d.dot(e2), d.dot(e1))

def stitch(pc, loop, ring, c, n, tag, role_override=None, snap=SNAP, fall=FALL):
    """Move an opening onto its seam ring where it's close, then fill between them with a strip
    whose ring side is the ring's own vertices."""
    q, grp, nb = neighbours(pc)
    angs = [angle_in(c, n, p) for p, _ in ring]
    order = sorted(range(len(ring)), key=lambda i: angs[i])
    R = [ring[i] for i in order]; RA = [angs[i] for i in order]
    def on_ring(a):
        """The point (and weights) on the ring polyline at angle a."""
        m = len(R)
        for i in range(m):
            a0, a1 = RA[i], RA[(i + 1) % m] + (2 * math.pi if i == m - 1 else 0)
            aa = a if a >= RA[0] else a + 2 * math.pi
            if a0 <= aa <= a1:
                t = (aa - a0) / (a1 - a0) if a1 > a0 else 0
                return mix_info(R[i], R[(i + 1) % m], t)
        return R[0]
    moved = {}
    lpos = [pc["verts"][k][0] for k in loop]
    def to_ring(p):
        best = 1e9
        for i in range(len(ring)):
            a, b = ring[i][0], ring[(i + 1) % len(ring)][0]
            ab = b - a
            t = max(0.0, min(1.0, (p - a).dot(ab) / (ab.length_squared or 1)))
            best = min(best, (p - (a + ab * t)).length)
        return best
    dist = max(to_ring(p) for p in lpos)
    snapped = dist < snap
    if snapped:
        lg = {q(k): k for k in loop}
        for g, k in lg.items():
            p, ws = pc["verts"][k]
            np_, nws = on_ring(angle_in(c, n, p))
            moved[g] = np_ - p
            for kk in grp[g]: pc["verts"][kk] = (np_, nws)
        # the rest of the garment follows, fading out over FALL from the opening
        ops = [(pc["verts"][grp[g][0]][0] - moved[g], moved[g]) for g in lg]  # (where it was, how it moved)
        for g, ks in grp.items():
            if g in lg: continue
            p0 = pc["verts"][ks[0]][0]
            d, mv = min(((p0 - o).length, m) for o, m in ops)
            if d >= fall: continue
            w = (1 - d / fall) ** 2
            for kk in ks:
                p, ws = pc["verts"][kk]
                pc["verts"][kk] = (p + mv * w, ws)
    # the strip: the opening and the ring zipped together, both walked the same way round and
    # matched by how far along each one is (angles alone tangle on a lopsided opening)
    un, e1, e2 = basis(n)
    flat = lambda p: ((p - c).dot(e1), (p - c).dot(e2))
    def turn(pts):
        f = [flat(p) for p in pts]
        return sum(f[i][0] * f[(i + 1) % len(f)][1] - f[(i + 1) % len(f)][0] * f[i][1] for i in range(len(f)))
    A = list(loop)
    if turn([pc["verts"][k][0] for k in A]) < 0: A.reverse()
    RW = list(ring)
    if turn([p for p, _ in RW]) < 0: RW.reverse()
    a0 = angle_in(c, n, RW[0][0])
    s0 = min(range(len(A)), key=lambda i: abs(math.remainder(angle_in(c, n, pc["verts"][A[i]][0]) - a0, 2 * math.pi)))
    A = A[s0:] + A[:s0]
    def params(pts):
        L = [0.0]
        for i in range(len(pts)): L.append(L[-1] + (pts[(i + 1) % len(pts)] - pts[i]).length)
        return [x / (L[-1] or 1) for x in L]
    uA = params([pc["verts"][k][0] for k in A]); uR = params([p for p, _ in RW])
    rk = []
    for i, info in enumerate(RW):
        key = ("ring", tag, i)
        pc["verts"][key] = info
        rk.append(key)
    # role from the opening's own faces
    roles = {}
    ls = set(loop)
    for t in pc["tris"]:
        if any(k in ls for k in t[:3]): roles[t[3]] = roles.get(t[3], 0) + 1
    role = role_override or max(roles, key=roles.get)
    i = j = 0; na, nr = len(A), len(RW)
    new = []
    while i < na or j < nr:
        if j >= nr or (i < na and uA[i + 1] <= uR[j + 1]):
            new.append((A[i % na], A[(i + 1) % na], rk[j % nr])); i += 1
        else:
            new.append((A[i % na], rk[(j + 1) % nr], rk[j % nr])); j += 1
    # face outward, away from the ring's axis
    for a, b, d in new:
        pa, pb, pd = pc["verts"][a][0], pc["verts"][b][0], pc["verts"][d][0]
        cen = (pa + pb + pd) / 3
        out = (cen - c) - n * (cen - c).dot(n)
        if (pb - pa).cross(pd - pa).dot(out) < 0: a, b = b, a
        pc["tris"].append((a, b, d, role))
    return snapped, dist, set(loop) | set(rk)

# which seams a fitted piece meets, by slot
SEAMS = {"top": ["neck", "wristL", "wristR", "waist"], "bottom": ["waist", "ankleL", "ankleR"], "shoes": ["ankleL", "ankleR"]}

def seam_up(S, T, slot, pc, pid):
    """Step 3: cut at and stitch to each seam ring the piece meets."""
    rings = rings_of(T)
    locked = set()
    notes = []
    for name in SEAMS[slot]:
        # her waist ring is her natural waist (the bodice's hem): men's tops hang on to the hips,
        # over the trousers, whose waistband still comes up to that ring underneath
        if T == "woman" and slot == "top" and name == "waist": continue
        if name not in rings: continue
        ring, c, n, rad = rings[name]
        # the piece's side of the seam is opposite to n, except a bottom at the waist and shoes at the ankle
        nn = n
        if slot == "bottom" and name == "waist": nn = -n
        if slot == "shoes": nn = -n
        # ankles: only bare legs end at the ankle ring; trousers come down over the shoes
        only = "skin" if slot == "bottom" and name.startswith("ankle") else None
        cc, cn = c, nn
        if slot == "bottom" and name == "waist":
            # cut level with the lowest point of the ring: a sloping cut can miss the back of a
            # piece that stops short of the ring there (the skirt on the man), leaving half an opening
            cc, cn = Vector((c.x, min(p.y for p, _ in ring), c.z)), Vector((0, 1, 0))
        removed = clip_plane(pc, cc, cn, rad * {"neck": 1.0, "waist": 2.4}.get(name, 1.4), only)
        found = []
        for loop in open_loops(pc):
            lc, ln, lrad = ring_info(pc, loop)
            d = (lc - c).length
            if d > REACH: continue
            if only:
                ls = set(loop)
                if not any(t[3] == "skin" and any(k in ls for k in t[:3]) for t in pc["tris"]): continue
            # made by the cut: lies on the ring's plane (a collar of two layers leaves two of these)
            oncut = all(abs((pc["verts"][k][0] - cc).dot(cn)) < 0.002 for k in loop)
            found.append((d, oncut, loop))
        if not found:
            if removed: notes.append("%s cut %d" % (name, removed))
            if os.environ.get("FIT_DEBUG"):
                notes.append("(no opening near %s %s: %s)" % (name, tuple(round(v, 3) for v in c), ["%s n%d" % (tuple(round(v, 3) for v in ring_info(pc, l)[0]), len(l)) for l in open_loops(pc)]))
            continue
        found.sort(key=lambda e: e[0])
        todo = [found[0][2]] + [l for d, oc, l in found[1:] if oc]
        for li, loop in enumerate(todo):
            # a long bridge above men's shoes on the woman is her ankle: skin, not a sock
            lc, _, _ = ring_info(pc, loop)
            override = "skin" if slot == "shoes" and (lc - c).length > 0.04 else None
            # a waist can be gathered in a long way (a flared skirt onto a man's hips)
            snap, fall = (0.15, 0.2) if name == "waist" else (SNAP, FALL)
            snapped, dist, lk = stitch(pc, loop, ring, c, n, (pid, name, li), override, snap, fall)
            locked |= lk
            notes.append("%s%s %s %.0fmm%s" % (name, "+%d" % li if li else "", "snap" if snapped else "bridge", dist * 1000, (" cut %d" % removed) if removed and not li else ""))
        if os.environ.get("FIT_DEBUG") and not snapped:
            notes.append("(loops: %s)" % ["%.0f@%.3f" % ((ring_info(pc, l)[0] - c).length * 1000, ring_info(pc, l)[0].y) for l in open_loops(pc)])
    return locked, notes

def push_clear(F_pc, F_slot, G_pc, G_slot, locked):
    """Step 4: keep F outside G (or inside it, when G is worn over F)."""
    pts, polys = [], []
    gk = list(G_pc["verts"].keys()); gi = {k: i for i, k in enumerate(gk)}
    pts = [G_pc["verts"][k][0] for k in gk]
    polys = [(gi[a], gi[b], gi[c]) for a, b, c, _ in G_pc["tris"]]
    tree = BVHTree.FromPolygons(pts, polys)
    outer = PRIO.index(F_slot) < PRIO.index(G_slot)
    moved = 0
    for k, (p, ws) in list(F_pc["verts"].items()):
        if k in locked: continue
        hit = tree.find_nearest(p, 0.06)
        if hit[0] is None: continue
        loc, nrm = hit[0], hit[1]
        v = p - loc
        d = v.dot(nrm)
        if (v - nrm * d).length > 0.002: continue  # nearest to an edge of G: beside it, not over it
        if outer and d < FIT_GAP:
            F_pc["verts"][k] = (p + nrm * (FIT_GAP - d), ws); moved += 1
        elif not outer and d > -FIT_GAP:
            F_pc["verts"][k] = (p - nrm * (d + FIT_GAP), ws); moved += 1
    return moved

# ---- fit every native top, bottom and shoe onto the other frame -----------------------------------
fitted = {F: [] for F in frames}  # (slot, pid, name, stem, pc, locked)
for S, slot, pid, name, stem, pc in list(natives):
    if slot not in ("top", "bottom", "shoes"): continue
    T = OTHER[S]
    f = fit_shoes(S, T, pc) if slot == "shoes" else fit_body(S, T, pc)
    locked, notes = seam_up(S, T, slot, f, pid)
    fitted[T].append((slot, pid, name, stem, f, locked))
    print("  fit %s %s -> %s: %s" % (S, pid, T, ", ".join(notes) or "no seams"))
for T in frames:
    tn = [(sl, p) for f, sl, pid, nm, st, p in natives if f == T and sl in PRIO]
    for slot, pid, name, stem, f, locked in fitted[T]:
        moved = 0
        for gs, g in tn:
            if gs != slot: moved += push_clear(f, slot, g, gs, locked)
        for gs, gpid, _, _, g, _ in fitted[T]:
            if gs != slot: moved += push_clear(f, slot, g, gs, locked)
        if moved: print("  %s on %s: %d vertices pushed clear" % (pid, T, moved))
for T in frames:
    for slot, pid, name, stem, f, locked in fitted[T]:
        out_pieces.append(pack_piece(f, T, slot, pid, name, stem, False))
if os.environ.get("FIT_DEBUG"):
    for (S, T, n), k in sorted(_k.items()): print("  ratio %s->%s %-12s %.3f" % (S, T, n, k))
    for T in frames:
        for name, (ring, c, n, rad) in rings_of(T).items():
            print("  ring %s %-7s c=(%.3f %.3f %.3f) rad %.3f" % (T, name, c.x, c.y, c.z, rad))
