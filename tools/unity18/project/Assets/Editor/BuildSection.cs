// A Map Builder section pack (js/unitypack.js) made into an asset bundle for Unity 2018.1.
//   Unity.exe -batchmode -quit -projectPath <this project> -executeMethod BuildSection.Run
//     -mbPack <pack.mbup> -mbOut <folder> -mbName <name> [-mbProgress <file>]
// (with its graphics on: what glass mirrors is drawn here, see Probes)
// Writes <folder>/<name>.assetbundle and, when the pack has a picture, <name>.jpg.
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using UnityEditor;
using UnityEngine;
using UnityEngine.Rendering;

public static class BuildSection {
  const string Gen = "Assets/Gen";
  // (the header, as JsonUtility reads it)
  [Serializable] class Head { public int version; public string name; public bool collision; public MeshRec[] meshes; public MeshRec[] solids; public MatRec[] materials; public TexRec[] textures; public int[] thumb; public SkyRec sky, light; public HazeRec haze; public float[] frame; public float sea; public SurfRec surf; public WinRec[] windows; public ProbeRec[] probes; public BakeRec bake; }
  [Serializable] class BakeRec { public string mode; public float[] sun, sunCol, zenith, horizon; public float sunE, skyK, night; public int[] lamps; }
  [Serializable] class SurfRec { public int asph = -1, conc = -1, grass = -1; }
  [Serializable] class WinRec { public string name, layer; public int n; public int[] data; }
  [Serializable] class ProbeRec { public float x, y, z, w, h, d; public bool room; }
  [Serializable] class SkyRec { public float[] zenith, horizon, sunCol, sun; public float night; }
  [Serializable] class HazeRec { public float from, to; public float[] color; }
  [Serializable] class MeshRec { public string name, layer; public int mat, n, i; public int[] pos, nrm, col, uv, gnd, idx; }
  [Serializable] class MatRec { public int id; public string shader; public int map = -1, normal = -1; public bool clampV; public float rough, metal, opacity, glow, grain, rubble, crisp; public int row, rows; public float[] wood; public bool @double, sharp, pane; }
  [Serializable] class TexRec { public int id, w, h; public string kind; public bool clampV, cutout; public int[] png; }

  static string progress;
  static void Say(string s) { Debug.Log("[mb] " + s + "  (" + DateTime.Now.ToString("HH:mm:ss") + ")"); if (progress != null) File.AppendAllText(progress, s + "\n"); }
  static string Arg(string name) { var a = Environment.GetCommandLineArgs(); int k = Array.IndexOf(a, name); return k >= 0 && k + 1 < a.Length ? a[k + 1] : null; }

  public static void Run() {
    progress = Arg("-mbProgress");
    try { Build(Arg("-mbPack"), Arg("-mbOut"), Arg("-mbName")); Say("DONE"); }
    catch (Exception e) { Say("ERROR " + e.Message.Replace('\n', ' ')); Debug.LogException(e); EditorApplication.Exit(1); }
  }

  // what the asset is made for: linear color, single-pass stereo (its shaders' variants are only made for these)
  static void Settings() {
    if (EditorSettings.serializationMode != SerializationMode.ForceBinary) EditorSettings.serializationMode = SerializationMode.ForceBinary;
    if (PlayerSettings.colorSpace != ColorSpace.Linear) PlayerSettings.colorSpace = ColorSpace.Linear;
    PlayerSettings.SetUseDefaultGraphicsAPIs(BuildTarget.StandaloneWindows64, false);
    PlayerSettings.SetGraphicsAPIs(BuildTarget.StandaloneWindows64, new[] { GraphicsDeviceType.Direct3D11 });
    PlayerSettings.stereoRenderingPath = StereoRenderingPath.SinglePass;
    PlayerSettings.virtualRealitySupported = true;
  }

  static void Build(string packPath, string outDir, string name) {
    if (packPath == null || outDir == null || name == null) throw new Exception("-mbPack, -mbOut and -mbName are needed");
    Settings();
    Say("Reading the section");
    byte[] all = File.ReadAllBytes(packPath);
    if (all.Length < 8 || Encoding.ASCII.GetString(all, 0, 4) != "MBUP") throw new Exception("this is not a Map Builder pack");
    int hl = BitConverter.ToInt32(all, 4), at = 8 + hl;
    var head = JsonUtility.FromJson<Head>(Encoding.UTF8.GetString(all, 8, hl).Replace("\"map\":null", "\"map\":-1").Replace("\"normal\":null", "\"normal\":-1"));
    if (head.version != 1) throw new Exception("this pack is of another version (" + head.version + ")");
    if (AssetDatabase.IsValidFolder(Gen)) AssetDatabase.DeleteAsset(Gen);
    AssetDatabase.CreateFolder("Assets", "Gen");

    // the pictures (their import settings: TexRules below, by the file's name)
    Say("Pictures: " + head.textures.Length);
    foreach (var t in head.textures) File.WriteAllBytes(TexPath(t), Bytes(all, at, t.png));
    AssetDatabase.Refresh(ImportAssetOptions.ForceSynchronousImport);
    var tex = head.textures.ToDictionary(t => t.id, t => AssetDatabase.LoadAssetAtPath<Texture2D>(TexPath(t)));

    Say("Materials: " + head.materials.Length);
    var mats = new Dictionary<int, Material>();
    AssetDatabase.StartAssetEditing(); // (all of them written in one go: one at a time takes a quarter of a minute and more)
    try { foreach (var m in head.materials) {
      string sn = m.shader == "glass" ? "MapBuilder/Glass" : m.shader == "cutout" ? "MapBuilder/Cutout" : m.shader == "opaque" ? "MapBuilder/Opaque" : "MapBuilder/" + char.ToUpper(m.shader[0]) + m.shader.Substring(1);
      var sh = Shader.Find(sn);
      if (sh == null) throw new Exception("the shader " + sn + " is missing");
      var q = new Material(sh) { name = "m" + m.id, enableInstancing = false };
      if (m.map >= 0) q.SetTexture("_MainTex", tex[m.map]);
      if (m.normal >= 0 && m.shader == "wall") q.SetTexture("_BumpMap", tex[m.normal]);
      if (m.normal >= 0 && m.shader == "opaque") { q.SetTexture("_BumpMap", tex[m.normal]); q.EnableKeyword("MB_NORMAL"); }
      if (m.shader == "opaque") { q.SetFloat("_Sharp", m.sharp ? 1 : 0); q.SetFloat("_Bump", m.clampV ? 0.4f : 1f); } // (the wall patterns' relief is drawn for the editor's softer light)
      if (m.shader == "wall") { q.SetFloat("_Bump", 0.4f); q.SetFloat("_Sharp", m.crisp); q.SetFloat("uRow", m.row); q.SetFloat("uRows", m.rows); q.SetFloat("uGrain", m.grain); q.SetFloat("uRubble", m.rubble); q.SetVector("uWood", Vec(m.wood)); }
      if (q.HasProperty("_Rough")) { q.SetFloat("_Rough", m.rough); q.SetFloat("_Glow", m.glow); }
      Place(q, head);
      if (q.HasProperty("uAsph") && head.surf != null && head.surf.asph >= 0) { q.SetTexture("uAsph", tex[head.surf.asph]); q.SetTexture("uConc", tex[head.surf.conc]); q.SetTexture("uGrass", tex[head.surf.grass]); }
      if (q.HasProperty("_Metal")) { q.SetFloat("_Metal", m.metal); }
      if (q.HasProperty("_Cull")) q.SetFloat("_Cull", m.@double ? 0 : 2);
      if (m.shader == "glass") q.SetFloat("_Opacity", m.opacity);
      AssetDatabase.CreateAsset(q, Gen + "/m" + m.id + ".mat");
      mats[m.id] = q;
    } } finally { AssetDatabase.StopAssetEditing(); }

    Say("Shapes: " + head.meshes.Length);
    var root = new GameObject(name);
    var holder = ScriptableObject.CreateInstance<MeshHolder>();
    AssetDatabase.CreateAsset(holder, Gen + "/meshes.asset");
    var layers = new Dictionary<string, Transform>();
    var recs = head.materials.ToDictionary(m => m.id);
    var lit = new List<BakeLight.Item>(); var looks = new Dictionary<int, Color>();
    foreach (var r in head.meshes) {
      var m = Make(all, at, r, recs[r.mat].normal >= 0);
      if (r.gnd != null && r.gnd.Length == 2) { var f = Floats(all, at, r.gnd); var g = new Vector2[r.n]; for (int k = 0; k < r.n; k++) g[k] = new Vector2(f[k], 0); m.uv2 = g; }
      if (Array.IndexOf(new[] { "ground", "paved", "yard", "surface" }, recs[r.mat].shader) >= 0) Along(m, head.frame);
      AssetDatabase.AddObjectToAsset(m, holder);
      if (!layers.ContainsKey(r.layer)) { var g = new GameObject(r.layer).transform; g.SetParent(root.transform, false); layers[r.layer] = g; }
      var go = new GameObject(r.name);
      go.transform.SetParent(layers[r.layer], false);
      go.AddComponent<MeshFilter>().sharedMesh = m;
      var mr = go.AddComponent<MeshRenderer>();
      mr.sharedMaterial = mats[r.mat];
      mr.shadowCastingMode = recs[r.mat].shader == "glass" || r.layer == "view" ? ShadowCastingMode.Off : recs[r.mat].@double ? ShadowCastingMode.TwoSided : ShadowCastingMode.On;
      if (!looks.ContainsKey(r.mat)) looks[r.mat] = recs[r.mat].map < 0 ? Color.white : Mean(Bytes(all, at, head.textures.First(t => t.id == recs[r.mat].map).png), recs[r.mat].shader == "leaf" || recs[r.mat].shader == "cutout");
      lit.Add(new BakeLight.Item { mesh = m, layer = r.layer, look = looks[r.mat], both = recs[r.mat].@double, along = Array.IndexOf(new[] { "ground", "paved", "yard", "surface" }, recs[r.mat].shader) >= 0, back = !recs[r.mat].@double || r.layer == "ground" || recs[r.mat].shader == "paved" || recs[r.mat].shader == "yard", glow = recs[r.mat].shader == "leaf" ? 0 : recs[r.mat].glow, leaf = recs[r.mat].shader == "leaf" || recs[r.mat].shader == "tree", glass = recs[r.mat].shader == "glass" });
      // (a room's furniture is bumped into by its plain solids below; leaves and water by nothing)
      if (head.collision && r.layer != "room" && r.layer != "detail" && r.layer != "plant" && r.layer != "water" && r.layer != "view") go.AddComponent<MeshCollider>().sharedMesh = m;
    }
    if (head.windows != null && head.windows.Length > 0) {
      var sh = Shader.Find("MapBuilder/Window");
      if (sh == null) throw new Exception("the shader MapBuilder/Window is missing");
      var q = new Material(sh) { name = "windows" };
      Place(q, head);
      AssetDatabase.CreateAsset(q, Gen + "/windows.mat");
      foreach (var r in head.windows) {
        var m = Windows(r, Floats(all, at, r.data));
        AssetDatabase.AddObjectToAsset(m, holder);
        lit.Add(new BakeLight.Item { mesh = m, layer = r.layer, look = new Color(.4f, .4f, .4f, 1), windows = true });
        if (!layers.ContainsKey(r.layer)) { var g = new GameObject(r.layer).transform; g.SetParent(root.transform, false); layers[r.layer] = g; }
        var go = new GameObject(r.name);
        go.transform.SetParent(layers[r.layer], false);
        go.AddComponent<MeshFilter>().sharedMesh = m;
        var mr = go.AddComponent<MeshRenderer>();
        mr.sharedMaterial = q; mr.shadowCastingMode = r.layer == "view" ? ShadowCastingMode.Off : ShadowCastingMode.On;
        if (head.collision && r.layer != "view") go.AddComponent<MeshCollider>().sharedMesh = m;
      }
    }
    foreach (var r in head.solids ?? new MeshRec[0]) {
      var m = Make(all, at, r, false);
      AssetDatabase.AddObjectToAsset(m, holder);
      var go = new GameObject(r.name);
      go.transform.SetParent(root.transform, false);
      go.AddComponent<MeshCollider>().sharedMesh = m;
    }
    bool baked = head.bake != null && head.bake.sun != null && head.bake.sun.Length == 3 && Light(head.bake, all, at, lit);
    if (head.sky != null && head.sky.zenith != null && head.sky.zenith.Length == 3) Sky(head.sky, holder, root.transform);
    if (head.probes != null && head.probes.Length > 0) Probes(head, root, baked, new HashSet<Material>(recs.Values.Where(m => m.pane).Select(m => mats[m.id])));
    PrefabUtility.CreatePrefab(Gen + "/" + name + ".prefab", root);
    UnityEngine.Object.DestroyImmediate(root);
    AssetDatabase.SaveAssets();

    Say("Writing the bundle");
    string tmp = Path.Combine(outDir, "_bundle");
    Directory.CreateDirectory(tmp);
    string file = "mb_" + Guid.NewGuid().ToString("N").Substring(0, 12) + ".assetbundle"; // (Unity won't load two bundles of one inner name)
    var man = BuildPipeline.BuildAssetBundles(tmp, new[] { new AssetBundleBuild { assetBundleName = file, assetNames = new[] { Gen + "/" + name + ".prefab" } } },
      BuildAssetBundleOptions.ChunkBasedCompression | BuildAssetBundleOptions.ForceRebuildAssetBundle | BuildAssetBundleOptions.StrictMode, BuildTarget.StandaloneWindows64);
    if (man == null) throw new Exception("Unity could not write the bundle (its log says why)");
    string dst = Path.Combine(outDir, name + ".assetbundle");
    if (File.Exists(dst)) File.Delete(dst);
    File.Move(Path.Combine(tmp, file), dst);
    Directory.Delete(tmp, true);
    if (head.thumb != null && head.thumb.Length == 2) File.WriteAllBytes(Path.Combine(outDir, name + ".jpg"), Bytes(all, at, head.thumb));
    AssetDatabase.DeleteAsset(Gen);
  }

  // the baked light (BakeLight.cs), and every material told where it is
  static bool Light(BakeRec b, byte[] all, int at, List<BakeLight.Item> lit) {
    // the sky by its look, less blue than it is painted: what it throws on a white wall is nearer white
    Func<float[], Color> soft = c => { float l = c[0] * 0.3f + c[1] * 0.6f + c[2] * 0.1f, k = 1.6f * b.skyK / Mathf.Max(0.08f, 1 - 0.5f * b.night); return new Color(Mathf.Lerp(l * 0.94f, c[0], 0.4f) * k, Mathf.Lerp(l, c[1], 0.4f) * k, Mathf.Lerp(l * 1.12f, c[2], 0.4f) * k, 1); };
    Color hor = soft(b.horizon), zen = soft(b.zenith), least = new Color(0.02f, 0.025f, 0.04f, 0); // (the least there is outdoors at night)
    var s = new BakeLight.Sun { at = new Vector3(b.sun[0], Mathf.Max(b.sun[1], 0.03f), b.sun[2]).normalized, sun = new Color(b.sunCol[0], b.sunCol[1], b.sunCol[2]) * (1.05f * b.sunE), zenith = zen + least, horizon = hor + least, floor = hor * 0.25f + least, inside = 0.1f, lamps = b.lamps != null && b.lamps.Length == 2 && b.lamps[1] > 0 ? Floats(all, at, b.lamps) : new float[0] };
    var v = new BakeLight();
    if (!v.Run(lit, s, "Assets/Editor/Bake.compute", Say)) return false;
    AssetDatabase.CreateAsset(v.light, Gen + "/light.asset"); AssetDatabase.CreateAsset(v.sunlit, Gen + "/sunlit.asset");
    foreach (var id in AssetDatabase.FindAssets("t:Material", new[] { Gen })) {
      var q = AssetDatabase.LoadAssetAtPath<Material>(AssetDatabase.GUIDToAssetPath(id));
      if (!q.HasProperty("_SunE")) continue;
      q.SetTexture("_LightTex", v.light); q.SetTexture("_SunTex", v.sunlit); q.SetVector("_SunE", new Vector4(s.sun.r, s.sun.g, s.sun.b, 1)); q.SetVector("_SunAt", s.at);
      EditorUtility.SetDirty(q);
    }
    return true;
  }
  // a picture's mean color (linear), and how much of it there is
  static Color Mean(byte[] png, bool cut) {
    var t = new Texture2D(2, 2); t.LoadImage(png);
    var p = t.GetPixels32(); int step = Math.Max(1, p.Length / 20000), n = 0, on = 0; float r = 0, g = 0, b = 0;
    for (int i = 0; i < p.Length; i += step) { n++; if (cut && p[i].a < 128) continue; on++; r += Mathf.Pow(p[i].r / 255f, 2.2f); g += Mathf.Pow(p[i].g / 255f, 2.2f); b += Mathf.Pow(p[i].b / 255f, 2.2f); }
    UnityEngine.Object.DestroyImmediate(t);
    return on == 0 ? Color.white : new Color(r / on, g / on, b / on, cut ? (float)on / n : 1);
  }

  // what the shaders from the editor need to know: where on the map this is, the haze, the sky's light
  static void Place(Material q, Head h) {
    if (h.haze != null && h.haze.to > 0 && q.HasProperty("_HazeTo")) { q.SetFloat("_HazeFrom", h.haze.from); q.SetFloat("_HazeTo", h.haze.to); q.SetVector("_HazeColor", Vec(h.haze.color)); }
    if (h.frame != null && h.frame.Length == 5 && q.HasProperty("_Mid")) { q.SetVector("_Mid", new Vector4(h.frame[0], h.frame[1], h.frame[2], 0)); q.SetVector("_Turn", new Vector4(h.frame[3], h.frame[4], 0, 0)); }
    if (q.HasProperty("uSea")) q.SetFloat("uSea", h.sea);
    if (q.HasProperty("_Fill") && h.sky != null && h.sky.horizon != null && h.sky.horizon.Length == 3) q.SetVector("_Fill", Vec(h.sky.horizon));
    if (q.HasProperty("uZenith") && h.light != null) { q.SetVector("uSun", Vec(h.light.sun)); q.SetVector("uZenith", Vec(h.light.zenith)); q.SetVector("uHorizon", Vec(h.light.horizon)); }
  }
  // tangents along the map's east (MBEdit.cginc mbTilt)
  static void Along(Mesh m, float[] f) {
    var n = m.normals; var t = new Vector4[n.Length];
    var e = new Vector3(f[3], 0, f[4]); var s = new Vector3(f[4], 0, -f[3]);
    for (int k = 0; k < n.Length; k++) { var v = e - n[k] * Vector3.Dot(n[k], e); if (v.sqrMagnitude < 1e-4f) v = s - n[k] * Vector3.Dot(n[k], s); v.Normalize(); t[k] = new Vector4(v.x, v.y, v.z, 1); }
    m.tangents = t;
  }
  // painted openings: a rectangle each, what its shader is told in its corners
  static Mesh Windows(WinRec r, float[] f) {
    const int W = 19;
    var v = new Vector3[r.n * 4]; var nr = new Vector3[r.n * 4]; var tg = new Vector4[r.n * 4]; var c = new Color[r.n * 4]; var ix = new int[r.n * 6];
    var u = new List<Vector4>(); var u2 = new List<Vector4>(); var u3 = new List<Vector4>(); var u4 = new List<Vector4>();
    for (int k = 0; k < r.n; k++) {
      int o = k * W;
      Vector3 mid = new Vector3(f[o], f[o + 1], f[o + 2]), n = new Vector3(f[o + 3], 0, f[o + 4]), a = new Vector3(-n.z, 0, n.x);
      for (int q = 0; q < 4; q++) {
        float x = q == 0 || q == 3 ? -.5f : .5f, y = q < 2 ? -.5f : .5f; int i = k * 4 + q;
        v[i] = mid + a * (x * f[o + 5]) + Vector3.up * (y * f[o + 6]); nr[i] = n; tg[i] = new Vector4(a.x, 0, a.z, 1);
        c[i] = new Color(Mathf.Sqrt(Mathf.Max(0, f[o + 16])), Mathf.Sqrt(Mathf.Max(0, f[o + 17])), Mathf.Sqrt(Mathf.Max(0, f[o + 18])), 1);
        u.Add(new Vector4(x, y, f[o + 5], f[o + 6])); u2.Add(new Vector4(f[o + 7], f[o + 8], f[o + 9], f[o + 10])); u3.Add(new Vector4(f[o + 11], f[o + 12], 0, 0)); u4.Add(new Vector4(f[o + 13], f[o + 14], f[o + 15], 0));
      }
      // (clockwise from outside)
      int j = k * 4; new[] { j, j + 1, j + 2, j, j + 2, j + 3 }.CopyTo(ix, k * 6);
    }
    var m = new Mesh { name = r.name, indexFormat = v.Length > 65535 ? IndexFormat.UInt32 : IndexFormat.UInt16 };
    m.vertices = v; m.normals = nr; m.tangents = tg; m.colors = c; m.SetUVs(0, u); m.SetUVs(1, u2); m.SetUVs(2, u3); m.SetUVs(3, u4);
    m.SetTriangles(ix, 0); m.RecalculateBounds();
    return m;
  }
  // What glass and polished floors mirror: a picture all round from the street and from inside each room,
  // blurred for duller things. Every mesh is told which is its own.
  static void Probes(Head h, GameObject root, bool baked, HashSet<Material> panes) {
    if (SystemInfo.graphicsDeviceType == GraphicsDeviceType.Null) { Say("No graphics: reflections left out"); return; }
    Say("Reflections: " + h.probes.Length);
    bool night = h.light != null && h.light.night > 0.5f;
    var lamp = new GameObject("lamp").AddComponent<Light>();
    lamp.type = LightType.Directional; lamp.shadows = LightShadows.None; lamp.transform.eulerAngles = new Vector3(50, 30, 0);
    RenderSettings.ambientMode = AmbientMode.Flat;
    var cam = new GameObject("eye").AddComponent<Camera>();
    cam.nearClipPlane = 0.05f; cam.farClipPlane = 1500; cam.clearFlags = CameraClearFlags.SolidColor; cam.backgroundColor = new Color(.35f, .4f, .45f); cam.enabled = false; cam.allowHDR = false;
    var at = new List<Transform>();
    for (int k = 0; k < h.probes.Length; k++) {
      var p = h.probes[k]; int N = p.room ? 128 : 256;
      lamp.intensity = p.room ? 0.25f : night ? 0.05f : 1f; RenderSettings.ambientLight = p.room ? new Color(.5f, .48f, .45f) : night ? new Color(.03f, .03f, .05f) : new Color(.35f, .38f, .42f);
      if (baked) { lamp.intensity = h.bake.mode == "soft" && !p.room && !night ? 0.8f : 0; RenderSettings.ambientLight = Color.black; } // (lit already)
      cam.transform.position = new Vector3(p.x, p.y, p.z);
      var cube = new Cubemap(N, TextureFormat.RGBA32, false);
      if (!cam.RenderToCubemap(cube)) throw new Exception("the reflections could not be drawn");
      var strip = new Texture2D(N * 6, N, TextureFormat.RGB24, false);
      for (int f = 0; f < 6; f++) { var px = cube.GetPixels((CubemapFace)f); var up = new Color[px.Length]; for (int y = 0; y < N; y++) Array.Copy(px, y * N, up, (N - 1 - y) * N, N); strip.SetPixels(f * N, 0, N, N, up); }
      string file = Gen + "/probe" + k + ".png";
      File.WriteAllBytes(file, strip.EncodeToPNG());
      UnityEngine.Object.DestroyImmediate(cube); UnityEngine.Object.DestroyImmediate(strip);
      AssetDatabase.ImportAsset(file, ImportAssetOptions.ForceSynchronousImport);
      var tex = AssetDatabase.LoadAssetAtPath<Cubemap>(file);
      if (tex == null) throw new Exception("the reflections could not be read back (" + (AssetDatabase.LoadMainAssetAtPath(file) ?? (object)"nothing").GetType().Name + ")");
      var go = new GameObject(p.room ? "room mirror " + k : "street mirror");
      go.transform.SetParent(root.transform, false); go.transform.localPosition = new Vector3(p.x, p.y, p.z);
      var q = go.AddComponent<ReflectionProbe>();
      q.mode = ReflectionProbeMode.Custom; q.customBakedTexture = tex; q.size = new Vector3(p.w, p.h * 2, p.d); q.importance = p.room ? 2 : 1; q.intensity = p.room ? 0.6f : 0.9f; q.boxProjection = false;
      at.Add(go.transform);
    }
    UnityEngine.Object.DestroyImmediate(cam.gameObject); UnityEngine.Object.DestroyImmediate(lamp.gameObject);
    foreach (var mr in root.GetComponentsInChildren<MeshRenderer>()) {
      mr.reflectionProbeUsage = ReflectionProbeUsage.Simple; mr.probeAnchor = at[0];
      if (mr.transform.parent == null || mr.transform.parent.name != "room" || panes.Contains(mr.sharedMaterial)) continue; // (a shopfront's glass: the street)
      float best = 1e9f; var c = mr.bounds.center;
      for (int k = 1; k < at.Count; k++) { var d = c - at[k].position; float e = Mathf.Max(Mathf.Abs(d.x) - h.probes[k].w / 2, Mathf.Abs(d.z) - h.probes[k].d / 2) + d.magnitude * 0.001f; if (e < best) { best = e; mr.probeAnchor = at[k]; } }
    }
  }

  // the sky: a ball its shader keeps round whoever looks, behind everything
  static void Sky(SkyRec s, MeshHolder holder, Transform root) {
    var sh = Shader.Find("MapBuilder/Sky");
    if (sh == null) throw new Exception("the shader MapBuilder/Sky is missing");
    var q = new Material(sh) { name = "sky" };
    q.SetVector("_Zenith", Vec(s.zenith)); q.SetVector("_Horizon", Vec(s.horizon)); q.SetVector("_SunCol", Vec(s.sunCol)); q.SetVector("_Sun", Vec(s.sun)); q.SetFloat("_Night", s.night);
    AssetDatabase.CreateAsset(q, Gen + "/sky.mat");
    const int U = 32, V = 16;
    var v = new List<Vector3>(); var ix = new List<int>();
    for (int j = 0; j <= V; j++) for (int i = 0; i <= U; i++) { float a = Mathf.PI * 2 * i / U, b = Mathf.PI * j / V; v.Add(new Vector3(Mathf.Sin(b) * Mathf.Cos(a), Mathf.Cos(b), Mathf.Sin(b) * Mathf.Sin(a))); }
    for (int j = 0; j < V; j++) for (int i = 0; i < U; i++) { int k = j * (U + 1) + i; ix.AddRange(new[] { k, k + 1, k + U + 1, k + 1, k + U + 2, k + U + 1 }); }
    var m = new Mesh { name = "sky" };
    m.SetVertices(v); m.SetTriangles(ix, 0);
    m.bounds = new Bounds(Vector3.zero, Vector3.one * 8000); // (never out of sight)
    AssetDatabase.AddObjectToAsset(m, holder);
    var go = new GameObject("sky");
    go.transform.SetParent(root, false);
    go.AddComponent<MeshFilter>().sharedMesh = m;
    var mr = go.AddComponent<MeshRenderer>();
    mr.sharedMaterial = q; mr.shadowCastingMode = ShadowCastingMode.Off; mr.receiveShadows = false;
    mr.lightProbeUsage = LightProbeUsage.Off; mr.reflectionProbeUsage = ReflectionProbeUsage.Off;
  }
  static Vector4 Vec(float[] c) { return new Vector4(c[0], c[1], c[2], 1); }

  static string TexPath(TexRec t) { return Gen + "/t" + t.id + (t.kind == "normal" ? "_n" : t.kind == "data" ? "_d" : "") + (t.clampV ? "_v" : "") + (t.cutout ? "_a" : "") + ".png"; }
  static byte[] Bytes(byte[] all, int at, int[] r) { var b = new byte[r[1]]; Buffer.BlockCopy(all, at + r[0], b, 0, r[1]); return b; }
  static float[] Floats(byte[] all, int at, int[] r) { var f = new float[r[1] / 4]; Buffer.BlockCopy(all, at + r[0], f, 0, r[1]); return f; }

  static Mesh Make(byte[] all, int at, MeshRec r, bool tangents) {
    var m = new Mesh { name = r.name };
    m.indexFormat = r.n > 65535 ? IndexFormat.UInt32 : IndexFormat.UInt16;
    var p = Floats(all, at, r.pos);
    var v = new Vector3[r.n];
    for (int k = 0; k < r.n; k++) v[k] = new Vector3(p[k * 3], p[k * 3 + 1], p[k * 3 + 2]);
    m.vertices = v;
    if (r.nrm != null && r.nrm.Length == 2) {
      var n = new Vector3[r.n];
      int o = at + r.nrm[0];
      for (int k = 0; k < r.n; k++) n[k] = new Vector3((sbyte)all[o + k * 4], (sbyte)all[o + k * 4 + 1], (sbyte)all[o + k * 4 + 2]).normalized;
      m.normals = n;
    }
    if (r.col != null && r.col.Length == 2) {
      var c = new Color32[r.n];
      int o = at + r.col[0];
      for (int k = 0; k < r.n; k++) c[k] = new Color32(all[o + k * 4], all[o + k * 4 + 1], all[o + k * 4 + 2], all[o + k * 4 + 3]);
      m.colors32 = c;
    }
    if (r.uv != null && r.uv.Length == 2) {
      var f = Floats(all, at, r.uv);
      var u = new Vector2[r.n];
      for (int k = 0; k < r.n; k++) u[k] = new Vector2(f[k * 2], f[k * 2 + 1]);
      m.uv = u;
    }
    var ix = new int[r.i];
    Buffer.BlockCopy(all, at + r.idx[0], ix, 0, r.idx[1]);
    m.SetTriangles(ix, 0);
    m.RecalculateBounds();
    if (tangents) m.RecalculateTangents();
    return m;
  }
}

// How a pack's picture is imported, by its file's name: _n a normal map, _v not repeated upward, _a cut out, _d
// numbers, not a color; probe: a picture all round, blurred down its smaller copies
class TexRules : AssetPostprocessor {
  void OnPreprocessTexture() {
    if (!assetPath.StartsWith("Assets/Gen/")) return;
    var n = Path.GetFileNameWithoutExtension(assetPath);
    var t = (TextureImporter)assetImporter;
    if (n.StartsWith("probe")) {
      var s = new TextureImporterSettings();
      t.ReadTextureSettings(s);
      t.textureType = TextureImporterType.Default; s.textureType = TextureImporterType.Default; s.textureShape = TextureImporterShape.TextureCube; s.generateCubemap = TextureImporterGenerateCubemap.FullCubemap; s.cubemapConvolution = TextureImporterCubemapConvolution.Specular; s.seamlessCubemap = true; s.mipmapEnabled = true; s.sRGBTexture = true; s.filterMode = FilterMode.Trilinear; s.npotScale = TextureImporterNPOTScale.ToNearest;
      t.SetTextureSettings(s);
      t.textureShape = TextureImporterShape.TextureCube; t.npotScale = TextureImporterNPOTScale.ToNearest; t.maxTextureSize = 4096;
      t.textureCompression = TextureImporterCompression.Uncompressed;
      return;
    }
    bool normal = n.Contains("_n"), cut = n.Contains("_a");
    t.textureType = normal ? TextureImporterType.NormalMap : TextureImporterType.Default;
    t.sRGBTexture = !normal && !n.Contains("_d");
    t.mipmapEnabled = true;
    t.maxTextureSize = 4096;
    t.anisoLevel = 8;
    t.npotScale = n.Contains("_v") ? TextureImporterNPOTScale.None : TextureImporterNPOTScale.ToNearest; // (a wall pattern: small, kept to the pixel)
    t.wrapModeU = TextureWrapMode.Repeat;
    t.wrapModeV = n.Contains("_v") ? TextureWrapMode.Clamp : TextureWrapMode.Repeat;
    t.alphaSource = cut ? TextureImporterAlphaSource.FromInput : TextureImporterAlphaSource.None;
    if (cut) { t.mipMapsPreserveCoverage = true; t.alphaTestReferenceValue = 0.5f; }
    t.textureCompression = n.Contains("_v") ? TextureImporterCompression.Uncompressed : n.Contains("_d") ? TextureImporterCompression.CompressedHQ : TextureImporterCompression.Compressed;
  }
}
