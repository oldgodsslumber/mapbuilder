"""Map Builder person clips: animation clips for the Person Builder's bodies -> js/person-clips.js,
for walking around the map and for the rigged glTF export.

Run it through Blender (4.2 or later), with no window, AFTER tools/person_kit.py (it reads the
kit's skeletons so the bone order matches):

    blender -b --factory-startup -P tools/person_clips.py -- --anims ZIP [--kit js/person-kit.js] [--out js/person-clips.js]

  --anims ZIP   Quaternius' "Universal Animation Library[Standard].zip" (CC0): 43 clips on the
                mannequin whose 65 bones the base bodies share

What it does
  * Samples each wanted clip as WORLD bone matrices on the mannequin (kit axes), then copies it
    onto each body (tools/person_rig.py: each bone's turn away from the shared T-pose; hips moved
    by hip height; the whole body moved up or down so the lowest foot keeps its height off the
    ground), and stores LOCAL rotation + translation per kit bone.
  * Clips the library lacks are made from others: runBack is the jog played backwards, runLeft /
    runRight the jog turned a quarter (the body faces the way it goes), jump is Jump_Start +
    Jump_Loop + Jump_Land, and runJump is the same jump.
  * Loops drop their last frame when it repeats the first.
  * Measures how fast each moving clip travels (a planted foot slides backwards at the walking
    speed), so the app can play it at the rate that matches the ground speed.
  * Checks the decoded clips against the matrices they were made from.
"""
import bpy, sys, os, json, math, base64, struct, argparse, zipfile, tempfile, glob
from mathutils import Matrix, Vector, Quaternion

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import person_rig as R

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ap = argparse.ArgumentParser()
here = os.path.dirname(os.path.abspath(__file__))
ap.add_argument("--anims", required=True)
ap.add_argument("--kit", default=os.path.join(here, "..", "js", "person-kit.js"))
ap.add_argument("--out", default=os.path.join(here, "..", "js", "person-clips.js"))
args = ap.parse_args(argv)

POS_UNIT = 10000.0  # translations as int16 tenths of a millimetre
Q_UNIT = 32767.0
FPS = 30            # clips are stored at this rate

# app name -> (source clips joined end to end, loops, how it's made)
CLIPS = {
    "idle": (["Idle_Loop"], True, None),
    "walk": (["Walk_Loop"], True, None),
    "run": (["Jog_Fwd_Loop"], True, None),
    "sprint": (["Sprint_Loop"], True, None),
    "runBack": (["Jog_Fwd_Loop"], True, "reverse"),
    "runLeft": (["Jog_Fwd_Loop"], True, "left"),
    "runRight": (["Jog_Fwd_Loop"], True, "right"),
    "jump": (["Jump_Start", "Jump_Loop", "Jump_Land"], False, None),
    "runJump": (["Jump_Start", "Jump_Loop", "Jump_Land"], False, None),
    "sitDown": (["Sitting_Enter"], False, None),
    "sit": (["Sitting_Idle_Loop"], True, None),
    "standUp": (["Sitting_Exit"], False, None),
    "talk": (["Idle_Talking_Loop"], True, None),
    "interact": (["Interact"], False, None),
    "pickUp": (["PickUp_Table"], False, None),
    "dance": (["Dance_Loop"], True, None),
    "crouch": (["Crouch_Idle_Loop"], True, None),
    "crouchWalk": (["Crouch_Fwd_Loop"], True, None),
    "swim": (["Swim_Fwd_Loop"], True, None),
}
MOVING = {"walk", "run", "sprint", "runBack", "runLeft", "runRight", "crouchWalk"}

# ---- the kit's skeletons ------------------------------------------------------------------------
src = open(args.kit, encoding="utf-8").read()
kit = json.loads(src[src.index("personKit = ") + len("personKit = "):].rstrip().rstrip(";"))
TGT = {}
for f, F in kit["frames"].items():
    names = [b["name"] for b in F["bones"]]
    parent = [b["parent"] for b in F["bones"]]
    bindL = [Matrix([b["bind"][c * 4:c * 4 + 4] for c in range(4)]).transposed() for b in F["bones"]]
    TGT[f] = R.Rig(names, parent, R.worlds_of(parent, bindL))

# ---- sampling the mannequin ---------------------------------------------------------------------
def unzip(zp, tag):
    if os.path.isdir(zp): return zp
    d = os.path.join(tempfile.gettempdir(), "person_kit_" + tag)
    if not os.path.isdir(d):
        with zipfile.ZipFile(zp) as z: z.extractall(d)
    return d
anim_file = sorted(glob.glob(os.path.join(unzip(args.anims, "anims"), "**", "UAL1_Standard.glb"), recursive=True))[0]
arm = R.import_any(anim_file)
src_names = [b.name for b in arm.data.bones]
src_parent = [src_names.index(b.parent.name) if b.parent else -1 for b in arm.data.bones]
SRC = R.Rig(src_names, src_parent, R.bind_worlds(arm, src_names))
sc = bpy.context.scene
src_fps = sc.render.fps / sc.render.fps_base
acts = {a.name.split("|")[-1]: a for a in bpy.data.actions}
arm.animation_data_create()
arm.data.pose_position = "POSE"
cache = {}
def sample(name):
    """World matrices per frame at FPS, mannequin."""
    if name in cache: return cache[name]
    a = acts[name]
    arm.animation_data.action = a
    if hasattr(arm.animation_data, "action_slot") and a.slots and arm.animation_data.action_slot is None:
        arm.animation_data.action_slot = a.slots[0]
    f0, f1 = a.frame_range
    n = max(2, int(round((f1 - f0) / src_fps * FPS)) + 1)
    out = []
    for i in range(n):
        t = f0 + (f1 - f0) * i / (n - 1)
        sc.frame_set(int(math.floor(t)), subframe=t - math.floor(t))
        bpy.context.view_layer.update()
        out.append(R.pose_worlds(arm, src_names))
    cache[name] = out
    return out
print("mannequin: %d bones, %d clips, %.0f fps" % (len(src_names), len(acts), src_fps))

def turned(frames, deg):
    Ry = Matrix.Rotation(math.radians(deg), 4, "Y")
    return [[Ry @ Wd for Wd in fw] for fw in frames]

# ---- measuring -------------------------------------------------------------------------------------
def travel(rig, frames, fps):
    """Ground speed (m/s) and direction [x, z] of an in-place clip, from how fast a planted foot
    slides backwards."""
    vs, n = [], len(frames)
    for b in ("ball_l", "ball_r"):  # the ball of the foot is what stays on the ground
        i = rig.idx[b]
        ys = [fw[i].translation.y for fw in frames]
        lo = min(ys)
        for f in range(n):
            g = (f + 1) % n
            if ys[f] < lo + 0.01 and ys[g] < lo + 0.01:
                d = frames[g][i].translation - frames[f][i].translation
                vs.append(Vector((d.x, d.z)) * fps)
    if not vs: return 0, [0, 1]
    v = sum(vs, Vector((0, 0))) / len(vs)
    return v.length, [round(-v.x / (v.length or 1), 3), round(-v.y / (v.length or 1), 3)]

# ---- packing -----------------------------------------------------------------------------------------
def b64(fmt, values):
    return base64.b64encode(struct.pack("<" + fmt * len(values), *values)).decode()

def pack(rig, worlds, loop):
    locs = [R.locals_of(rig.parent, fw) for fw in worlds]
    if loop and len(locs) > 2:
        d = max((locs[0][i].translation - locs[-1][i].translation).length + (1 - abs(locs[0][i].to_quaternion().dot(locs[-1][i].to_quaternion()))) for i in range(len(rig.names)))
        if d < 2e-3: locs, worlds = locs[:-1], worlds[:-1]
    n = len(locs)
    r_tracks, t_tracks = [], []
    for i in range(len(rig.names)):
        qs, ts, prev = [], [], None
        for fl in locs:
            q = fl[i].to_quaternion().normalized()
            if prev is not None and prev.dot(q) < 0: q = -q  # keep slerps short
            prev = q
            qs.append(q); ts.append(fl[i].translation)
        rq = [[int(round(c * Q_UNIT)) for c in (q.x, q.y, q.z, q.w)] for q in qs]
        tq = [[int(round(c * POS_UNIT)) for c in (t.x, t.y, t.z)] for t in ts]
        assert max(abs(v) for row in tq for v in row) < 32767, "translation out of int16 range"
        rconst = all(max(abs(a - b) for a, b in zip(r, rq[0])) <= 2 for r in rq)
        tconst = all(max(abs(a - b) for a, b in zip(t, tq[0])) <= 1 for t in tq)
        r_tracks.append(b64("h", rq[0] if rconst else [v for r in rq for v in r]))
        t_tracks.append(b64("h", tq[0] if tconst else [v for t in tq for v in t]))
    return {"frames": n, "loop": loop, "duration": round(n / FPS if loop else (n - 1) / FPS, 4), "r": r_tracks, "t": t_tracks}, worlds

def unpack_check(rig, clip, worlds):
    """Decode the packed clip like the app does and compare bone positions."""
    n, nb, worst = clip["frames"], len(rig.names), 0
    Rr = [struct.unpack("<%dh" % (len(base64.b64decode(r)) // 2), base64.b64decode(r)) for r in clip["r"]]
    Tt = [struct.unpack("<%dh" % (len(base64.b64decode(t)) // 2), base64.b64decode(t)) for t in clip["t"]]
    for f in range(n):
        L = []
        for i in range(nb):
            r = Rr[i][f * 4:f * 4 + 4] if len(Rr[i]) > 4 else Rr[i]
            t = Tt[i][f * 3:f * 3 + 3] if len(Tt[i]) > 3 else Tt[i]
            L.append(Matrix.LocRotScale(Vector(t) / POS_UNIT, Quaternion((r[3], r[0], r[1], r[2])).normalized(), None))
        W = R.worlds_of(rig.parent, L)
        for i in range(nb): worst = max(worst, (W[i].translation - worlds[f][i].translation).length)
    return worst

# ---- run --------------------------------------------------------------------------------------------
out = {f: {"bones": len(TGT[f].names), "clips": {}} for f in TGT}
for name, (srcs, loop, how) in CLIPS.items():
    if any(s not in acts for s in srcs):
        print("  (skipped %s: %s not in the library)" % (name, [s for s in srcs if s not in acts])); continue
    sframes = [fw for s in srcs for fw in sample(s)]
    if how == "reverse": sframes = sframes[::-1]
    elif how == "left": sframes = turned(sframes, 90)
    elif how == "right": sframes = turned(sframes, -90)
    for f, rig in TGT.items():
        tw = R.retarget(SRC, rig, sframes)
        tw, lift = R.ground(SRC, rig, sframes, tw)
        packed, worlds = pack(rig, tw, loop)
        packed = dict({"source": "+".join(srcs) + (" (%s)" % how if how else "")}, **packed)
        note = "decode off %.1f mm, feet corrected up to %.0f mm" % (unpack_check(rig, packed, worlds) * 1000, lift * 1000)
        if name in MOVING:
            sp, d = travel(rig, worlds, FPS)
            packed["speed"], packed["dir"] = round(sp, 3), d
            packed["metresPerCycle"] = round(sp * packed["duration"], 3)
            note += ", %.2f m/s dir %s" % (sp, d)
        out[f]["clips"][name] = packed
        print("  %-6s %-10s %3d fr %s" % (f, name, packed["frames"], note))

data = {
    "format": "open-world-map-builder/person-clips", "version": 2, "fps": FPS,
    "kit": kit["format"] + "@" + str(kit["version"]), "posUnit": 1 / POS_UNIT, "qUnit": 1 / Q_UNIT,
    "frames": out,
    "credits": "Universal Animation Library by Quaternius (quaternius.com), CC0. Sampled and retargeted by tools/person_clips.py.",
}
body = json.dumps(data, separators=(",", ":"))
header = """// GENERATED by tools/person_clips.py - do not edit by hand; re-run the tool instead.
// Animation clips for the Person Builder's bodies (see js/person-kit.js), in the kit's bone order
// and space. Loaded on demand (walking around, rigged glTF export).
//
// Format (plain JSON, readable by other apps):
//   frames[f].clips[name] = {source, frames, loop, duration (s), r, t,
//                            speed (m/s at the kit height), dir ([x, z] of travel), metresPerCycle}
//     r[bone]: base64 int16 quaternion xyzw * qUnit; 4 numbers = constant, else 4 per frame.
//     t[bone]: base64 int16 local translation * posUnit metres; 3 numbers = constant, else 3 per frame.
//     Frames are 1/fps apart. A loop wraps from the last frame back to the first.
"""
with open(args.out, "w", encoding="utf-8", newline="\n") as fh:
    fh.write(header + "(window.MB = window.MB || {}).personClips = " + body + ";\n")
print("wrote %s: %.0f KB" % (args.out, len(body) / 1024))
