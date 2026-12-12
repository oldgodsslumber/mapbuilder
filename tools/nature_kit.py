"""Close-up nature kit: the Stylized Nature MegaKit (Quaternius) -> js/nature-kit.js + assets/nature/*.png.

Run through Blender (5.x), no window:

    blender -b --factory-startup -P tools/nature_kit.py -- --pack "C:/.../Stylized Nature MegaKit.undefined-zip.zip"

Each FBX is imported, set to its real size (SIZES below; the pack's own scale is uneven), stood on
y = 0 with its trunk (or middle) at x = z = 0, and written as parts, one per material: positions
(metres, Y up, three.js axes), normals, UVs, vertex colour, triangle indices, plus which texture
the part uses and whether it is foliage (alpha cut-out, may be tinted). The textures are written
once each as PNG. See CLOSE_DETAIL_PLAN.md.
"""
import bpy, bmesh, sys, os, re, json, base64, struct, zipfile, tempfile, shutil, math
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
def arg(name, default=None):
    return argv[argv.index(name) + 1] if name in argv else default

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.dirname(HERE)
PACK = arg("--pack", os.path.expanduser("~/Downloads/Stylized Nature MegaKit.undefined-zip.zip"))
OUT_JS = os.path.join(APP, "js", "nature-kit.js")
OUT_TEX = os.path.join(APP, "assets", "nature")
TEX_SIZE = int(arg("--tex", "1024"))

# Real size: ("h", metres tall) or ("w", metres across). Trees are refitted to each map tree anyway,
# so they keep the pack's own size (None).
SIZES = {
    "Bush_Common": ("h", 1.3), "Bush_Common_Flowers": ("h", 1.3),
    "Clover_1": ("h", 0.16), "Clover_2": ("h", 0.18),
    "Fern_1": ("w", 1.6),
    "Flower_3_Group": ("h", 0.55), "Flower_4_Group": ("h", 0.6), "Flower_3_Single": ("h", 0.5), "Flower_4_Single": ("h", 0.55),
    "Petal_1": ("w", 0.05), "Petal_2": ("w", 0.06), "Petal_3": ("w", 0.06), "Petal_4": ("w", 0.04), "Petal_5": ("w", 0.07),
    "Grass_Common_Short": ("h", 0.32), "Grass_Common_Tall": ("h", 0.6), "Grass_Wispy_Short": ("h", 0.38), "Grass_Wispy_Tall": ("h", 0.7),
    "Mushroom_Common": ("h", 0.12), "Mushroom_Laetiporus": ("h", 0.3),
    "Plant_1": ("h", 0.55), "Plant_1_Big": ("h", 1.3), "Plant_7": ("w", 0.5), "Plant_7_Big": ("w", 0.8),
    "Rock_Medium_1": ("h", 1.0), "Rock_Medium_2": ("h", 0.85), "Rock_Medium_3": ("h", 1.1),
}
for i in range(1, 7):
    SIZES["Pebble_Round_%d" % i] = ("w", 0.18)
    SIZES["Pebble_Square_%d" % i] = ("w", 0.16)
FOLIAGE = re.compile(r"Leaves|Grass|Flowers", re.I)

def b64(fmt, values):
    return base64.b64encode(struct.pack("<%d%s" % (len(values), fmt), *values)).decode()

def base_name(img):
    n = re.sub(r"\.\d{3}$", "", img.name)
    return re.sub(r"\.png$", "", n, flags=re.I)

def tex_of(mat, kind):
    """The image feeding the material's base colour ('color') or normal map ('normal')."""
    if not mat or not mat.node_tree:
        return None
    imgs = [n for n in mat.node_tree.nodes if n.type == "TEX_IMAGE" and n.image]
    for n in imgs:
        is_n = base_name(n.image).lower().endswith("_normal")  # (not "Bark_NormalTree": that's the colour)
        if (kind == "normal") == is_n:
            return n.image
    return None

# Foliage keeps its see-through edges (PNG); bark, rock and mushroom pictures are opaque and go as
# JPEG, normal maps at half size.
def save_tex(img, written, cutout=False):
    name = base_name(img)
    if name in written:
        return written[name]
    normal = name.lower().endswith("_normal")
    ext = ".png" if cutout else ".jpg"
    path = os.path.join(OUT_TEX, name + ext)
    copy = img.copy()
    size = TEX_SIZE // 2 if normal else TEX_SIZE
    if max(copy.size) > size:
        copy.scale(size, size)
    copy.filepath_raw = path
    copy.file_format = "PNG" if cutout else "JPEG"
    bpy.context.scene.render.image_settings.quality = 88
    copy.save()
    bpy.data.images.remove(copy)
    written[name] = name + ext
    return written[name]

def convert(path, written):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=path)
    objs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    bpy.context.view_layer.update()
    # world-space triangles per material
    parts = {}
    dg = bpy.context.evaluated_depsgraph_get()
    allp = []
    for o in objs:
        me = o.evaluated_get(dg).to_mesh()
        me.calc_loop_triangles()
        mw = o.matrix_world
        nm = mw.to_3x3().inverted().transposed()
        uvl = me.uv_layers.active
        ca = me.color_attributes.active_color if me.color_attributes else None
        for tri in me.loop_triangles:
            mat = o.material_slots[tri.material_index].material if o.material_slots else None
            key = mat.name if mat else "none"
            p = parts.setdefault(key, {"mat": mat, "corners": []})
            for li in tri.loops:
                v = me.vertices[me.loops[li].vertex_index]
                w = mw @ v.co
                n = (nm @ (me.loops[li].normal if not tri.use_smooth or True else v.normal)).normalized()
                uv = tuple(uvl.data[li].uv) if uvl else (0.0, 0.0)
                if ca is None:
                    c = (1.0, 1.0, 1.0)
                elif ca.domain == "CORNER":
                    c = tuple(ca.data[li].color[:3])
                else:
                    c = tuple(ca.data[me.loops[li].vertex_index].color[:3])
                p["corners"].append((Vector(w), Vector(n), uv, c))
                allp.append(Vector(w))
        o.evaluated_get(dg).to_mesh_clear()
    if not allp:
        return None
    mnz = min(p.z for p in allp)
    lo = [p for p in allp if p.z < mnz + 0.3] or allp
    cx, cy = sum(p.x for p in lo) / len(lo), sum(p.y for p in lo) / len(lo)
    mx, Mx = min(p.x for p in allp), max(p.x for p in allp)
    my, My = min(p.y for p in allp), max(p.y for p in allp)
    h0 = max(p.z for p in allp) - mnz
    w0 = max(Mx - mx, My - my)
    mid = os.path.splitext(os.path.basename(path))[0]
    size = SIZES.get(mid)
    k = 1.0 if size is None else (size[1] / h0 if size[0] == "h" else size[1] / w0)
    out = {"parts": []}
    crown = None
    for key, p in parts.items():
        mat = p["mat"]
        ctex = tex_of(mat, "color")
        ntex = tex_of(mat, "normal")
        foliage = bool(FOLIAGE.search(key))
        # weld identical corners
        index, verts, seen = [], [], {}
        for w, n, uv, c in p["corners"]:
            x, y, z = (w.x - cx) * k, (w.z - mnz) * k, -(w.y - cy) * k
            key2 = (round(x, 4), round(y, 4), round(z, 4), round(n.x, 2), round(n.y, 2), round(n.z, 2), round(uv[0], 4), round(uv[1], 4))
            i = seen.get(key2)
            if i is None:
                i = seen[key2] = len(verts)
                verts.append((x, y, z, n.x, n.z, -n.y, uv[0], uv[1], c))
            index.append(i)
        ps = max(max(abs(c) for v in verts for c in v[0:3]), 1e-6) / 32767
        uv0 = [min(v[6] for v in verts), min(v[7] for v in verts)]
        uvs = [max(max(v[6] for v in verts) - uv0[0], 1e-6), max(max(v[7] for v in verts) - uv0[1], 1e-6)]
        if foliage:
            ys = [v[1] for v in verts]
            r = max(max(abs(v[0]), abs(v[2])) for v in verts)
            c0 = crown or [1e9, -1e9, 0]
            crown = [min(c0[0], min(ys)), max(c0[1], max(ys)), max(c0[2], r)]
        out["parts"].append({
            "mat": re.sub(r"\.\d{3}$", "", key), "foliage": foliage,
            "tex": save_tex(ctex, written, foliage) if ctex else None,
            "ntex": save_tex(ntex, written) if ntex else None,
            "n": len(verts),
            # positions as 16-bit steps of `ps` metres, UVs as 16-bit steps across [uv0, uv0 + uvs]
            "ps": ps, "pos": b64("h", [int(round(c / ps)) for v in verts for c in v[0:3]]),
            "uv0": uv0, "uvs": uvs,
            "nrm": b64("b", [max(-127, min(127, int(round(c * 127)))) for v in verts for c in v[3:6]]),
            "uv": b64("H", [int(round((v[6 + a] - uv0[a]) / uvs[a] * 65535)) for v in verts for a in (0, 1)]),
            "index": b64("H" if len(verts) < 65536 else "I", index), "big": len(verts) >= 65536,
        })
    out["h"] = round(h0 * k, 3)
    out["w"] = round(w0 * k, 3)
    out["tris"] = sum(len(p["corners"]) // 3 for p in parts.values())
    if crown:
        out["crown"] = [round(crown[0], 3), round(crown[1], 3), round(crown[2], 3)]  # foliage y from, y to, radius
    return mid, out

def main():
    tmp = tempfile.mkdtemp(prefix="naturekit_")
    try:
        with zipfile.ZipFile(PACK) as z:
            z.extractall(tmp)
        os.makedirs(OUT_TEX, exist_ok=True)
        written, models = {}, {}
        for d, _, fs in os.walk(tmp):
            for f in sorted(fs):
                if not f.lower().endswith(".fbx"):
                    continue
                r = convert(os.path.join(d, f), written)
                if r:
                    models[r[0]] = r[1]
                    print("  %s: %d tris, h %.2f w %.2f" % (r[0], r[1]["tris"], r[1]["h"], r[1]["w"]))
        js = "// Generated by tools/nature_kit.py from the Stylized Nature MegaKit (Quaternius). Do not edit.\n"
        js += "window.MB = window.MB || {};\nMB.natureKit = " + json.dumps({"textures": sorted(written.values()), "models": dict(sorted(models.items()))}, separators=(",", ":")) + ";\n"
        with open(OUT_JS, "w", encoding="utf-8", newline="\n") as fh:
            fh.write(js)
        print("wrote %s: %d models, %d KB; %d textures" % (OUT_JS, len(models), len(js) // 1024, len(written)))
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

main()
