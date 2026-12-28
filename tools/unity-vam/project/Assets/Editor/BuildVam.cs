// A Map Builder section pack (js/unitypack.js) made into an asset bundle for Virt-A-Mate.
//   Unity.exe -batchmode -nographics -quit -projectPath <this project> -executeMethod BuildVam.Run
//     -mbPack <pack.mbup> -mbOut <folder> -mbName <name> [-mbProgress <file>]
// Writes <folder>/<name>.assetbundle and, when the pack has a picture, <name>.jpg.
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using UnityEditor;
using UnityEngine;
using UnityEngine.Rendering;

public static class BuildVam {
  const string Gen = "Assets/Gen";
  // (the header, as JsonUtility reads it)
  [Serializable] class Head { public int version; public string name; public bool collision; public MeshRec[] meshes; public MeshRec[] solids; public MatRec[] materials; public TexRec[] textures; public int[] thumb; public SkyRec sky; public HazeRec haze; }
  [Serializable] class SkyRec { public float[] zenith, horizon, sunCol, sun; public float night; }
  [Serializable] class HazeRec { public float from, to; public float[] color; }
  [Serializable] class MeshRec { public string name, layer; public int mat, n, i; public int[] pos, nrm, col, uv, idx; }
  [Serializable] class MatRec { public int id; public string shader; public int map = -1, normal = -1; public bool clampV; public float rough, metal, opacity, glow; public bool @double, sharp; }
  [Serializable] class TexRec { public int id, w, h; public string kind; public bool clampV, cutout; public int[] png; }

  static string progress;
  static void Say(string s) { Debug.Log("[mb] " + s); if (progress != null) File.AppendAllText(progress, s + "\n"); }
  static string Arg(string name) { var a = Environment.GetCommandLineArgs(); int k = Array.IndexOf(a, name); return k >= 0 && k + 1 < a.Length ? a[k + 1] : null; }

  public static void Run() {
    progress = Arg("-mbProgress");
    try { Build(Arg("-mbPack"), Arg("-mbOut"), Arg("-mbName")); Say("DONE"); }
    catch (Exception e) { Say("ERROR " + e.Message.Replace('\n', ' ')); Debug.LogException(e); EditorApplication.Exit(1); }
  }

  // what VaM runs with: linear color, single-pass stereo (its shaders' variants are only made for these)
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
    foreach (var m in head.materials) {
      string sn = m.shader == "glass" ? "MapBuilder/Glass" : m.shader == "cutout" ? "MapBuilder/Cutout" : "MapBuilder/Opaque";
      var sh = Shader.Find(sn);
      if (sh == null) throw new Exception("the shader " + sn + " is missing");
      var q = new Material(sh) { name = "m" + m.id, enableInstancing = false };
      if (m.map >= 0) q.SetTexture("_MainTex", tex[m.map]);
      if (m.normal >= 0 && m.shader == "opaque") { q.SetTexture("_BumpMap", tex[m.normal]); q.EnableKeyword("MB_NORMAL"); }
      if (m.shader == "opaque") { q.SetFloat("_Sharp", m.sharp ? 1 : 0); q.SetFloat("_Bump", m.clampV ? 0.4f : 1f); } // (the wall patterns' relief is drawn for the editor's softer light)
      q.SetFloat("_Rough", m.rough); q.SetFloat("_Glow", m.glow);
      if (m.shader == "opaque" && head.haze != null && head.haze.to > 0) { q.SetFloat("_HazeFrom", head.haze.from); q.SetFloat("_HazeTo", head.haze.to); q.SetVector("_HazeColor", Vec(head.haze.color)); }
      if (m.shader != "cutout") { q.SetFloat("_Metal", m.metal); q.SetFloat("_Cull", m.@double ? 0 : 2); }
      if (m.shader == "glass") q.SetFloat("_Opacity", m.opacity);
      AssetDatabase.CreateAsset(q, Gen + "/m" + m.id + ".mat");
      mats[m.id] = q;
    }

    Say("Shapes: " + head.meshes.Length);
    var root = new GameObject(name);
    var holder = ScriptableObject.CreateInstance<MeshHolder>();
    AssetDatabase.CreateAsset(holder, Gen + "/meshes.asset");
    var layers = new Dictionary<string, Transform>();
    var recs = head.materials.ToDictionary(m => m.id);
    foreach (var r in head.meshes) {
      var m = Make(all, at, r, recs[r.mat].normal >= 0);
      AssetDatabase.AddObjectToAsset(m, holder);
      if (!layers.ContainsKey(r.layer)) { var g = new GameObject(r.layer).transform; g.SetParent(root.transform, false); layers[r.layer] = g; }
      var go = new GameObject(r.name);
      go.transform.SetParent(layers[r.layer], false);
      go.AddComponent<MeshFilter>().sharedMesh = m;
      var mr = go.AddComponent<MeshRenderer>();
      mr.sharedMaterial = mats[r.mat];
      mr.shadowCastingMode = recs[r.mat].shader == "glass" || r.layer == "view" ? ShadowCastingMode.Off : recs[r.mat].@double ? ShadowCastingMode.TwoSided : ShadowCastingMode.On;
      // (a room's furniture is bumped into by its plain solids below; leaves and water by nothing)
      if (head.collision && r.layer != "room" && r.layer != "plant" && r.layer != "water" && r.layer != "view") go.AddComponent<MeshCollider>().sharedMesh = m;
    }
    foreach (var r in head.solids ?? new MeshRec[0]) {
      var m = Make(all, at, r, false);
      AssetDatabase.AddObjectToAsset(m, holder);
      var go = new GameObject(r.name);
      go.transform.SetParent(root.transform, false);
      go.AddComponent<MeshCollider>().sharedMesh = m;
    }
    if (head.sky != null && head.sky.zenith != null && head.sky.zenith.Length == 3) Sky(head.sky, holder, root.transform);
    PrefabUtility.CreatePrefab(Gen + "/" + name + ".prefab", root);
    UnityEngine.Object.DestroyImmediate(root);
    AssetDatabase.SaveAssets();

    Say("Writing the bundle");
    string tmp = Path.Combine(outDir, "_bundle");
    Directory.CreateDirectory(tmp);
    string file = "mb_" + Guid.NewGuid().ToString("N").Substring(0, 12) + ".assetbundle"; // (VaM won't load two bundles of one inner name)
    var man = BuildPipeline.BuildAssetBundles(tmp, new[] { new AssetBundleBuild { assetBundleName = file, assetNames = new[] { Gen + "/" + name + ".prefab" } } },
      BuildAssetBundleOptions.ForceRebuildAssetBundle | BuildAssetBundleOptions.StrictMode, BuildTarget.StandaloneWindows64);
    if (man == null) throw new Exception("Unity could not write the bundle (its log says why)");
    string dst = Path.Combine(outDir, name + ".assetbundle");
    if (File.Exists(dst)) File.Delete(dst);
    File.Move(Path.Combine(tmp, file), dst);
    Directory.Delete(tmp, true);
    if (head.thumb != null && head.thumb.Length == 2) File.WriteAllBytes(Path.Combine(outDir, name + ".jpg"), Bytes(all, at, head.thumb));
    AssetDatabase.DeleteAsset(Gen);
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

  static string TexPath(TexRec t) { return Gen + "/t" + t.id + (t.kind == "normal" ? "_n" : "") + (t.clampV ? "_v" : "") + (t.cutout ? "_a" : "") + ".png"; }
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
      for (int k = 0; k < r.n; k++) c[k] = new Color32(all[o + k * 4], all[o + k * 4 + 1], all[o + k * 4 + 2], 255);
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

// How a pack's picture is imported, by its file's name: _n a normal map, _v not repeated upward, _a cut out
class TexRules : AssetPostprocessor {
  void OnPreprocessTexture() {
    if (!assetPath.StartsWith("Assets/Gen/")) return;
    var n = Path.GetFileNameWithoutExtension(assetPath);
    var t = (TextureImporter)assetImporter;
    bool normal = n.Contains("_n"), cut = n.Contains("_a");
    t.textureType = normal ? TextureImporterType.NormalMap : TextureImporterType.Default;
    t.sRGBTexture = !normal;
    t.mipmapEnabled = true;
    t.maxTextureSize = 4096;
    t.anisoLevel = 8;
    t.npotScale = n.Contains("_v") ? TextureImporterNPOTScale.None : TextureImporterNPOTScale.ToNearest; // (a wall pattern: small, kept to the pixel)
    t.wrapModeU = TextureWrapMode.Repeat;
    t.wrapModeV = n.Contains("_v") ? TextureWrapMode.Clamp : TextureWrapMode.Repeat;
    t.alphaSource = cut ? TextureImporterAlphaSource.FromInput : TextureImporterAlphaSource.None;
    if (cut) { t.mipMapsPreserveCoverage = true; t.alphaTestReferenceValue = 0.5f; }
    t.textureCompression = n.Contains("_v") ? TextureImporterCompression.Uncompressed : TextureImporterCompression.Compressed;
  }
}
