"""Map Builder person clips: the animation clips of the Person Builder's two body frames ->
js/person-clips.js, for walking around the map and for the rigged glTF export.

Run it through Blender (4.2 or later), with no window, AFTER tools/person_kit.py (it reads the
kit's skeletons so the bone order and scale match):

    blender -b --factory-startup -P tools/person_clips.py -- --man FILE --woman FILE [--kit js/person-kit.js] [--out js/person-clips.js]

  --man FILE     one of the men's FBX files (they share one skeleton and one set of clips)
  --woman FILE   the woman's FBX (Formal.fbx)

What it does
  * Samples each wanted clip at the source rate (24 fps) as LOCAL rotation + translation per kit
    bone, in the kit's space (glTF axes, scaled to the kit's height). IK and constraints are
    baked in, because it reads Blender's evaluated pose.
  * Loops (idle, walk, run...) drop their last frame when it repeats the first.
  * BORROWS clips across frames (retargeting): the two skeletons share their body bone names
    and both rest in a T-pose, so each target bone takes the source bone's rotation away from
    its rest pose, in world space. Body/Hips movement is scaled by hip height. The feet hang off
    the root in both rigs (IK bones), so they are placed at the end of their shin. Bones with no
    partner (the woman's chest and finger joints, the man's knuckle bone) keep their rest pose
    relative to their parent.
  * Measures how fast each moving clip travels (a planted foot slides backwards at the walking
    speed), so the app can play it at the rate that matches the ground speed.
  * Checks: the decoded clips against Blender's own bone positions (native clips), and how far
    the feet of each borrowed clip end up from the target's standing foot height.
"""
import bpy, sys, os, json, math, base64, struct, argparse, re
from mathutils import Matrix, Vector, Quaternion

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ap = argparse.ArgumentParser()
here = os.path.dirname(os.path.abspath(__file__))
ap.add_argument("--man", required=True)
ap.add_argument("--woman", required=True)
ap.add_argument("--kit", default=os.path.join(here, "..", "js", "person-kit.js"))
ap.add_argument("--out", default=os.path.join(here, "..", "js", "person-clips.js"))
args = ap.parse_args(argv)

C = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)))  # Blender -> glTF axes
POS_UNIT = 10000.0  # translations as int16 tenths of a millimetre
Q_UNIT = 32767.0

# name -> (source clip, loops)
CLIPS = {
    "man": {
        "idle": ("Man_Idle", True), "walk": ("Man_Walk", True), "run": ("Man_Run", True),
        "jump": ("Man_Jump", False), "runJump": ("Man_RunningJump", False),
        "sit": ("Man_Sitting", False), "standUp": ("Man_Standing", False), "clap": ("Man_Clapping", True),
    },
    "woman": {
        "idle": ("Idle_Neutral", True), "walk": ("Walk", True), "run": ("Run", True),
        "runBack": ("Run_Back", True), "runLeft": ("Run_Left", True), "runRight": ("Run_Right", True),
        "wave": ("Wave", True), "interact": ("Interact", False),
    },
}
# clips each frame borrows from the other
BORROW = {"woman": ["jump", "runJump", "sit", "standUp", "clap"], "man": ["runBack", "runLeft", "runRight", "wave", "interact"]}
MOVING = {"walk", "run", "runBack", "runLeft", "runRight"}

SHARED = ["Body", "Hips", "Abdomen", "Torso", "Neck", "Head"] + [b + s for b in ("Shoulder", "UpperArm", "LowerArm", "UpperLeg", "LowerLeg", "Foot", "Thumb1", "Thumb2") for s in (".L", ".R")]
# target bone -> source bone
MAP = {
    "woman": dict({n: n for n in SHARED}, Root="Bone", Chest="Torso", **{f"Wrist{s}": f"Palm{s}" for s in (".L", ".R")},
                  **{f"{f}1{s}": f"Fingers{s}" for f in ("Index", "Middle", "Ring", "Pinky") for s in (".L", ".R")}),
    "man": dict({n: n for n in SHARED}, Bone="Root", **{f"Palm{s}": f"Wrist{s}" for s in (".L", ".R")},
                **{f"Fingers{s}": f"Middle1{s}" for s in (".L", ".R")}),
}
# woman's Chest takes the man's Torso rotation too: the same world rotation, so it holds still
# relative to her torso. Bones moved bodily (not just turned) by the source: scaled by hip height.
MOVED = {"Body", "Hips"}
# bones placed at the end of another bone rather than by their parent (IK feet under the root)
ANCHOR = {"Foot.L": "LowerLeg.L", "Foot.R": "LowerLeg.R"}

# ---- the kit's skeletons -------------------------------------------------------------------------
src = open(args.kit, encoding="utf-8").read()
kit = json.loads(src[src.index("personKit = ") + len("personKit = "):].rstrip().rstrip(";"))
SK = {}
for f, F in kit["frames"].items():
    names = [b["name"] for b in F["bones"]]
    SK[f] = {"names": names, "parent": [b["parent"] for b in F["bones"]], "scale": F["scale"],
             "bindL": [Matrix([b["bind"][c * 4:c * 4 + 4] for c in range(4)]).transposed() for b in F["bones"]]}

def worlds_of(sk, locals_):
    out = []
    for i, L in enumerate(locals_):
        p = sk["parent"][i]
        out.append(out[p] @ L if p >= 0 else L.copy())
    return out

def locals_of(sk, worlds):
    return [(worlds[sk["parent"][i]].inverted() @ W if sk["parent"][i] >= 0 else W.copy()) for i, W in enumerate(worlds)]

for f in SK: SK[f]["bindW"] = worlds_of(SK[f], SK[f]["bindL"])

# ---- sampling --------------------------------------------------------------------------------------
def sample_file(path, frame):
    """{clip name: [per-frame list of world matrices per kit bone]} for every clip the file has."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=path)
    sc = bpy.context.scene
    fps = sc.render.fps / sc.render.fps_base
    arm = [o for o in bpy.data.objects if o.type == "ARMATURE"][0]
    sk = SK[frame]
    s = sk["scale"]
    S, Si = Matrix.Scale(s, 4), Matrix.Scale(1 / s, 4)
    W = arm.matrix_world
    arm.data.pose_position = "POSE"
    acts = {a.name.split("|")[-1]: a for a in bpy.data.actions}
    out = {}
    for name, (clip, loop) in CLIPS[frame].items():
        a = acts[clip]
        arm.animation_data.action = a
        f0, f1 = int(a.frame_range[0]), int(a.frame_range[1])
        frames = []
        for fr in range(f0, f1 + 1):
            sc.frame_set(fr)
            bpy.context.view_layer.update()
            frames.append([S @ C @ W @ arm.pose.bones[n].matrix @ C.inverted() @ Si for n in sk["names"]])
        out[name] = {"source": clip, "loop": loop, "worlds": frames}
    return fps, out

def retarget(sframes, sf, tf):
    """Source world matrices per frame (frame sf) -> target world matrices per frame (frame tf)."""
    S, T = SK[sf], SK[tf]
    sidx = {n: i for i, n in enumerate(S["names"])}
    tidx = {n: i for i, n in enumerate(T["names"])}
    k = T["bindW"][tidx["Hips"]].translation.y / S["bindW"][sidx["Hips"]].translation.y
    mp = MAP[tf]
    out = []
    order = [i for i, n in enumerate(T["names"]) if n not in ANCHOR] + [i for i, n in enumerate(T["names"]) if n in ANCHOR]
    for fw in sframes:
        tw = [None] * len(T["names"])
        for i in order:  # feet last: they are placed at the end of their shins
            n = T["names"][i]
            p = T["parent"][i]
            Pw = tw[p] if p >= 0 else Matrix.Identity(4)
            rest = Pw @ T["bindL"][i]  # where it sits if it just follows its parent
            m = mp.get(n)
            if m is None or m not in sidx:
                tw[i] = rest
                continue
            j = sidx[m]
            Rs, Rsb, Rtb = fw[j].to_quaternion(), S["bindW"][j].to_quaternion(), T["bindW"][i].to_quaternion()
            Rt = Rs @ Rsb.inverted() @ Rtb
            if n in MOVED:
                pos = T["bindW"][i].translation + (fw[j].translation - S["bindW"][j].translation) * k
            elif n in ANCHOR:
                a = tidx[ANCHOR[n]]
                pos = tw[a] @ (T["bindW"][a].inverted() @ T["bindW"][i]).translation
            else:
                pos = rest.translation
            tw[i] = Matrix.LocRotScale(pos, Rt, None)
        out.append(tw)
    return out

# ---- measuring --------------------------------------------------------------------------------------
def foot_ys(sk, frames):
    li, ri = sk["names"].index("Foot.L"), sk["names"].index("Foot.R")
    return [min(fw[li].translation.y, fw[ri].translation.y) for fw in frames]

def travel(sk, frames, fps):
    """Ground speed (m/s at kit height) and direction [x, z] of a moving in-place clip, from how
    fast a planted foot slides backwards."""
    vs = []
    n = len(frames)
    for b in ("Foot.L", "Foot.R"):
        i = sk["names"].index(b)
        ys = [fw[i].translation.y for fw in frames]
        lo = min(ys)
        for f in range(n):
            g = (f + 1) % n
            if ys[f] < lo + 0.015 and ys[g] < lo + 0.015:
                d = frames[g][i].translation - frames[f][i].translation
                vs.append(Vector((d.x, d.z)) * fps)
    if not vs: return 0, [0, 1]
    v = sum(vs, Vector((0, 0))) / len(vs)
    return v.length, [round(-v.x / (v.length or 1), 3), round(-v.y / (v.length or 1), 3)]

# ---- packing -----------------------------------------------------------------------------------------
def b64(fmt, values):
    return base64.b64encode(struct.pack("<" + fmt * len(values), *values)).decode()

def pack(sk, worlds, fps, loop):
    locs = [locals_of(sk, fw) for fw in worlds]
    if loop and len(locs) > 2:
        d = max((locs[0][i].translation - locs[-1][i].translation).length + (1 - abs(locs[0][i].to_quaternion().dot(locs[-1][i].to_quaternion()))) for i in range(len(sk["names"])))
        if d < 2e-3: locs, worlds = locs[:-1], worlds[:-1]
    n = len(locs)
    r_tracks, t_tracks, worst_t = [], [], 0
    for i in range(len(sk["names"])):
        qs, ts, prev = [], [], None
        for fl in locs:
            L = fl[i]
            q = L.to_quaternion().normalized()
            if prev is not None and prev.dot(q) < 0: q = -q  # keep slerps short
            prev = q
            qs.append(q)
            ts.append(L.translation)
        rq = [[int(round(c * Q_UNIT)) for c in (q.x, q.y, q.z, q.w)] for q in qs]
        tq = [[int(round(c * POS_UNIT)) for c in (t.x, t.y, t.z)] for t in ts]
        worst_t = max(worst_t, max(abs(v) for row in tq for v in row))
        rconst = all(max(abs(a - b) for a, b in zip(r, rq[0])) <= 2 for r in rq)
        tconst = all(max(abs(a - b) for a, b in zip(t, tq[0])) <= 1 for t in tq)
        r_tracks.append(b64("h", rq[0] if rconst else [v for r in rq for v in r]))
        t_tracks.append(b64("h", tq[0] if tconst else [v for t in tq for v in t]))
    assert worst_t < 32767, "translation out of int16 range"
    return {"frames": n, "loop": loop, "duration": round(n / fps if loop else (n - 1) / fps, 4), "r": r_tracks, "t": t_tracks}, worlds, locs

def unpack_check(sk, clip, worlds):
    """Decode the packed clip like the app does and compare bone positions."""
    n, nb, worst = clip["frames"], len(sk["names"]), 0
    R = [struct.unpack("<%dh" % (len(base64.b64decode(r)) // 2), base64.b64decode(r)) for r in clip["r"]]
    T = [struct.unpack("<%dh" % (len(base64.b64decode(t)) // 2), base64.b64decode(t)) for t in clip["t"]]
    for f in range(n):
        L = []
        for i in range(nb):
            r = R[i][f * 4:f * 4 + 4] if len(R[i]) > 4 else R[i]
            t = T[i][f * 3:f * 3 + 3] if len(T[i]) > 3 else T[i]
            q = Quaternion((r[3], r[0], r[1], r[2])).normalized()
            L.append(Matrix.LocRotScale(Vector(t) / POS_UNIT, q, None))
        W = worlds_of(sk, L)
        for i in range(nb): worst = max(worst, (W[i].translation - worlds[f][i].translation).length)
    return worst

# ---- run --------------------------------------------------------------------------------------------
sampled, fps_of = {}, {}
for frame, path in (("man", args.man), ("woman", args.woman)):
    print("sampling", frame, os.path.basename(path))
    fps_of[frame], sampled[frame] = sample_file(path, frame)

out = {}
stand_of = {f: min(foot_ys(SK[f], [worlds_of(SK[f], [Matrix([b["stand"][c * 4:c * 4 + 4] for c in range(4)]).transposed() for b in kit["frames"][f]["bones"]])])) for f in SK}
for frame in ("man", "woman"):
    sk, fps = SK[frame], fps_of[frame]
    stand_y = stand_of[frame]
    clips = {}
    todo = [(n, c, False) for n, c in sampled[frame].items()]
    other = "woman" if frame == "man" else "man"
    todo += [(n, {"source": sampled[other][n]["source"], "loop": sampled[other][n]["loop"], "worlds": retarget(sampled[other][n]["worlds"], other, frame)}, True) for n in BORROW[frame]]
    for name, c, borrowed in todo:
        lift = 0
        if borrowed:
            # the legs differ in proportion, so copied knee and hip angles put the feet at a
            # different height. Frame by frame, move the whole person up or down so the lowest
            # foot is as far off the ground as the source's (scaled by hip height).
            osk = SK[other]
            src_ys = foot_ys(osk, sampled[other][name]["worlds"])
            k = sk["bindW"][sk["names"].index("Hips")].translation.y / osk["bindW"][osk["names"].index("Hips")].translation.y
            ys0 = foot_ys(sk, c["worlds"])
            fixed = []
            for fw, sy, ty in zip(c["worlds"], src_ys, ys0):
                dy = stand_y + (sy - stand_of[other]) * k - ty
                lift = max(lift, abs(dy))
                up = Matrix.Translation((0, dy, 0))
                fixed.append([up @ W for W in fw])
            c["worlds"] = fixed
        packed, worlds, _ = pack(sk, c["worlds"], fps, c["loop"])
        packed = dict({"source": c["source"], "from": other if borrowed else frame, "borrowed": borrowed}, **packed)
        err = unpack_check(sk, packed, worlds)
        ys = foot_ys(sk, worlds)
        note = "decode off %.1f mm" % (err * 1000)
        note += ", lowest foot %+.0f mm vs standing" % ((min(ys) - stand_y) * 1000)
        if borrowed: note += " (feet corrected up to %.0f mm)" % (lift * 1000)
        if name in MOVING:
            sp, d = travel(sk, worlds, fps)
            packed["speed"], packed["dir"] = round(sp, 3), d
            packed["metresPerCycle"] = round(sp * packed["duration"], 3)
            note += ", %.2f m/s dir %s, %.2f m/cycle" % (sp, d, packed["metresPerCycle"])
        clips[name] = packed
        print("  %-6s %-9s %-16s %3d fr %s %s" % (frame, name, c["source"], packed["frames"], "(borrowed)" if borrowed else "          ", note))
    out[frame] = {"bones": len(sk["names"]), "clips": clips}

data = {
    "format": "open-world-map-builder/person-clips", "version": 1, "fps": fps_of["man"],
    "kit": kit["format"] + "@" + str(kit["version"]), "posUnit": 1 / POS_UNIT, "qUnit": 1 / Q_UNIT,
    "frames": out,
    "credits": "Animations by Quaternius (quaternius.com), CC0. Sampled and retargeted by tools/person_clips.py.",
}
body = json.dumps(data, separators=(",", ":"))
header = """// GENERATED by tools/person_clips.py - do not edit by hand; re-run the tool instead.
// Animation clips for the Person Builder's two body frames (see js/person-kit.js), in the kit's
// bone order and space. Loaded on demand (walking around, rigged glTF export).
//
// Format (plain JSON, readable by other apps):
//   frames[f].clips[name] = {source, from, borrowed, frames, loop, duration (s), r, t,
//                            speed (m/s at the kit height), dir ([x, z] of travel), metresPerCycle}
//     r[bone]: base64 int16 quaternion xyzw * qUnit; 4 numbers = constant, else 4 per frame.
//     t[bone]: base64 int16 local translation * posUnit metres; 3 numbers = constant, else 3 per frame.
//     Frames are 1/fps apart. A loop wraps from the last frame back to the first.
//     borrowed = retargeted from the other frame's clip of the same name.
"""
with open(args.out, "w", encoding="utf-8", newline="\n") as fh:
    fh.write(header + "(window.MB = window.MB || {}).personClips = " + body + ";\n")
print("wrote %s: %.0f KB" % (args.out, len(body) / 1024))
