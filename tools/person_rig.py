"""Shared by tools/person_kit.py and tools/person_clips.py (run inside Blender): reading a
skeleton in the kit's space, and copying a pose from one skeleton to another of the same bone
names (the Universal Animation Library's mannequin -> the base bodies).

Kit space: metres, x across (+x = the person's left), y up, z forward (the person faces +z).
"""
import bpy
from mathutils import Matrix, Vector

# Blender (z up, the person faces -y) -> kit / glTF axes
C = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)))
CI = C.inverted()
FEET = ("foot_l", "foot_r")
HIPS = "pelvis"
MOVED = {"root", "pelvis"}  # bones the clips move bodily (not just turn): scaled by hip height


def import_any(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if path.lower().endswith((".gltf", ".glb")): bpy.ops.import_scene.gltf(filepath=path)
    else: bpy.ops.import_scene.fbx(filepath=path)
    arms = [o for o in bpy.data.objects if o.type == "ARMATURE"]
    return arms[0] if arms else None


def bind_worlds(arm, names):
    """Rest (bind) world matrix of each bone, kit space."""
    W = arm.matrix_world
    return [C @ (W @ arm.data.bones[n].matrix_local) @ CI for n in names]


def pose_worlds(arm, names):
    """Current pose world matrix of each bone, kit space (call after frame_set)."""
    W = arm.matrix_world
    return [C @ (W @ arm.pose.bones[n].matrix) @ CI for n in names]


def locals_of(parent, worlds):
    return [(worlds[parent[i]].inverted() @ Wd if parent[i] >= 0 else Wd.copy()) for i, Wd in enumerate(worlds)]


def worlds_of(parent, locals_):
    out = []
    for i, L in enumerate(locals_):
        out.append(out[parent[i]] @ L if parent[i] >= 0 else L.copy())
    return out


class Rig:
    """A skeleton in kit space: names, parent indices, bind locals and worlds."""
    def __init__(self, names, parent, bindW):
        self.names, self.parent, self.bindW = names, parent, bindW
        self.bindL = locals_of(parent, bindW)
        self.idx = {n: i for i, n in enumerate(names)}

    def hips_y(self):
        return self.bindW[self.idx[HIPS]].translation.y


def retarget(src, tgt, frames):
    """Source pose worlds per frame -> target pose worlds per frame. Both skeletons rest in the
    same T-pose, so each target bone takes its source bone's turn away from rest, in world space;
    hips movement is scaled by hip height; bones the source lacks follow their parent."""
    k = tgt.hips_y() / src.hips_y()
    out = []
    for fw in frames:
        tw = [None] * len(tgt.names)
        for i, n in enumerate(tgt.names):
            p = tgt.parent[i]
            rest = (tw[p] if p >= 0 else Matrix.Identity(4)) @ tgt.bindL[i]
            j = src.idx.get(n)
            if j is None:
                tw[i] = rest
                continue
            Rt = fw[j].to_quaternion() @ src.bindW[j].to_quaternion().inverted() @ tgt.bindW[i].to_quaternion()
            if n in MOVED:
                pos = tgt.bindW[i].translation + (fw[j].translation - src.bindW[j].translation) * k
            else:
                pos = rest.translation
            tw[i] = Matrix.LocRotScale(pos, Rt, None)
        out.append(tw)
    return out


def foot_ys(rig, frames):
    ids = [rig.idx[f] for f in FEET]
    return [min(fw[i].translation.y for i in ids) for fw in frames]


def ground(src, tgt, src_frames, tgt_frames):
    """The legs differ in proportion, so copied joint angles put the feet at another height: move
    each target frame up or down so the lowest foot is as far off its rest height as the
    source's (scaled by hip height). Returns (frames, worst shift in metres)."""
    k = tgt.hips_y() / src.hips_y()
    s0 = min(foot_ys(src, [src.bindW])); t0 = min(foot_ys(tgt, [tgt.bindW]))
    out, worst = [], 0
    for fw, sy, ty in zip(tgt_frames, foot_ys(src, src_frames), foot_ys(tgt, tgt_frames)):
        dy = t0 + (sy - s0) * k - ty
        worst = max(worst, abs(dy))
        up = Matrix.Translation((0, dy, 0))
        out.append([up @ Wd for Wd in fw])
    return out, worst
