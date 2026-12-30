// The light in a section, worked out when the asset is made and kept in it (js/unitypack.js bake): the sun, the
// sky and every lamp, with what comes off walls and floors. The scene needs no lights of its own to show it.
// Unity's own baked light can only travel in a scene file, which a prefab isn't, so this is our own: broad flat
// parts get a place in one picture (a light map), small ones their corners' light (Shaders/MBLight.cginc).
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Threading;
using UnityEditor;
using UnityEngine;
using UnityEngine.Rendering;

public class BakeLight {
  public class Item {
    public Mesh mesh; public string layer; public Color look = Color.white; // (look: its picture's mean color, linear; a: how much of it is there)
    public float glow; public bool back, both, along, leaf, glass, windows;
  }
  public class Sun { public Vector3 at; public Color sun, zenith, horizon, floor; public float inside; public float[] lamps; }
  public Texture2D light, sunlit;
  public string told = ""; bool rough; // (rough: fewer paths than there should be)

  [StructLayout(LayoutKind.Sequential)] struct Node { public Vector3 lo; public int at; public Vector3 hi; public int n; }
  [StructLayout(LayoutKind.Sequential)] struct Tri { public Vector4 a, e1, e2; }
  [StructLayout(LayoutKind.Sequential)] struct Spot { public Vector4 p, n; }
  [StructLayout(LayoutKind.Sequential)] struct Lamp { public Vector4 p, c, d, k; }
  [StructLayout(LayoutKind.Explicit)] struct Bits { [FieldOffset(0)] public float f; [FieldOffset(0)] public uint u; }

  // a flat part: its triangles, the way across and up it, metres a texel, its place in the picture
  class Chart { public int item; public List<int> tris = new List<int>(); public Vector3 u, v; public float ts; public int i0, j0, w, h, x, y; public Spot[] spots; public bool flip; }
  class Work { public Vector3[] v, n; public Vector2[] uv; public Vector2[] uv2; public Vector4[] tan; public Color32[] col; public int[] ix; public int[] chart; public int[] map; public int[] from; public int first; public bool[] flip; }

  const int PAD = 2;

  static void Each(int n, Action<int> f) {
    int next = -1; Exception bad = null; var ts = new Thread[Math.Max(1, Math.Min(12, Environment.ProcessorCount - 4))];
    for (int k = 0; k < ts.Length; k++) { ts[k] = new Thread(() => { try { for (int i; (i = Interlocked.Increment(ref next)) < n;) f(i); } catch (Exception e) { bad = e; } }, 4 << 20); ts[k].Start(); }
    foreach (var t in ts) t.Join();
    if (bad != null) throw new Exception("the light: " + bad.Message + " " + bad.StackTrace);
  }

  // metres a texel, and the longest side a triangle may have before it needs them
  static void Fine(string layer, float away, out float ts, out float side) {
    // (coarser the farther from the marker, where people stand)
    if (layer == "room") { ts = away < 14 ? 0.06f : away < 30 ? 0.1f : 0.16f; side = ts * 8; } else if (layer != "view") { ts = away < 20 ? 0.11f : away < 45 ? 0.2f : 0.32f; side = ts * 7; } else if (away < 120) { ts = 0.4f; side = 3f; } else { ts = 1.5f; side = 9f; }
  }

  public bool Run(List<Item> items, Sun sun, string shader, Action<string> say) {
    if (SystemInfo.graphicsDeviceType == GraphicsDeviceType.Null || !SystemInfo.supportsComputeShaders) { say("No graphics: the baked light left out"); return false; }
    var clock = System.Diagnostics.Stopwatch.StartNew();
    say("Light: getting ready");
    var W = new Work[items.Count];
    for (int k = 0; k < W.Length; k++) {
      var m = items[k].mesh; var w = W[k] = new Work { v = m.vertices, n = m.normals, uv = m.uv, uv2 = m.uv2, tan = m.tangents, col = m.colors32, ix = m.triangles };
      w.chart = new int[w.ix.Length / 3]; for (int i = 0; i < w.chart.Length; i++) w.chart[i] = -1;
    }
    // the shapes light meets
    int nt = 0; var at0 = new int[W.Length];
    for (int k = 0; k < W.Length; k++) { at0[k] = nt; if (!items[k].glass) nt += W[k].ix.Length / 3; }
    var tris = new Tri[nt];
    Each(W.Length, k => {
      var w = W[k]; var it = items[k]; if (it.glass) return;
      uint solid = (uint)Mathf.Clamp(Mathf.RoundToInt(it.look.a * 255), 0, 255) << 24;
      for (int i = 0, t = at0[k]; i < w.ix.Length; i += 3, t++) {
        Vector3 a = w.v[w.ix[i]], b = w.v[w.ix[i + 1]], c = w.v[w.ix[i + 2]];
        float r = 0, g = 0, l = 0;
        for (int q = 0; q < 3; q++) { var x = w.col[w.ix[i + q]]; r += x.r * x.r; g += x.g * x.g; l += x.b * x.b; }
        const float K = 1f / (3 * 255f * 255f);
        Func<float, uint> B = f => (uint)Mathf.Clamp(Mathf.RoundToInt(Mathf.Sqrt(f) * 255), 0, 255);
        var z = new Bits { u = B(r * K * it.look.r) | (B(g * K * it.look.g) << 8) | (B(l * K * it.look.b) << 16) | solid };
        tris[t] = new Tri { a = new Vector4(a.x, a.y, a.z, z.f), e1 = new Vector4(b.x - a.x, b.y - a.y, b.z - a.z, it.glow), e2 = new Vector4(c.x - a.x, c.y - a.y, c.z - a.z, it.back ? 1 : 0) };
      }
    });
    int[] order; var nodes = Tree(tris, out order);
    var sorted = new Tri[nt]; for (int i = 0; i < nt; i++) sorted[i] = tris[order[i]];

    // the flat parts, and room for them in the picture
    var per = new List<Chart>[W.Length];
    Each(W.Length, k => { per[k] = items[k].leaf || items[k].windows || items[k].glass ? new List<Chart>() : Flat(W[k], items[k].layer, k); });
    var charts = new List<Chart>(); for (int k = 0; k < per.Length; k++) charts.AddRange(per[k]);
    for (int c = 0; c < charts.Count; c++) foreach (int t in charts[c].tris) W[charts[c].item].chart[t] = c;
    say("Light: " + nodes.Length + " boxes, " + clock.ElapsedMilliseconds + " ms"); int SW = 2048, SH = 0; float scale = 1;
    for (int go = 0; ; go++) {
      Each(charts.Count, c => Size(charts[c], W[charts[c].item], scale));
      SH = Pack(charts, SW);
      if (SH <= 4096) break;
      if (SW == 2048) SW = 4096; else scale *= 1.2f;
      if (go > 40) throw new Exception("the light's picture will not hold it all");
    }
    SH = SH <= 256 ? 256 : Mathf.NextPowerOfTwo(SH);
    Each(charts.Count, c => Dots(charts[c], W[charts[c].item]));

    // the spots: the picture's texels, then the corners of what isn't in it
    int ns = 0; var chartAt = new int[charts.Count];
    for (int c = 0; c < charts.Count; c++) { chartAt[c] = ns; ns += charts[c].spots.Length; }
    int texels = ns;
    Each(W.Length, k => Corners(W[k]));
    for (int k = 0; k < W.Length; k++) { W[k].first = ns; ns += W[k].from.Length; }
    var spots = new Spot[ns];
    Each(charts.Count, c => { Array.Copy(charts[c].spots, 0, spots, chartAt[c], charts[c].spots.Length); float kind = Kind(items[charts[c].item]); for (int i = 0; i < charts[c].spots.Length; i++) spots[chartAt[c] + i].n.w = kind; });
    Each(W.Length, k => At(W[k], items[k], spots));
    told = nt + " triangles, " + nodes.Length + " boxes, " + charts.Count + " flat parts in " + SW + "x" + SH + " (" + texels + " texels), " + (ns - texels) + " corners, " + sun.lamps.Length / 14 + " lamps; ready in " + clock.ElapsedMilliseconds / 1000f + " s";
    say("Light: " + told);

    var got = Trace(shader, nodes, sorted, spots, sun, say, wrong => {
      // (a flat part the way most of it says, a corner for itself)
      Each(charts.Count, c => { int o = chartAt[c], n = 0, all = 0; for (int i = 0; i < charts[c].spots.Length; i++) if (spots[o + i].p.w > -0.5f) { all++; if (wrong[o + i]) n++; } charts[c].flip = n * 2 > all; for (int i = 0; i < charts[c].spots.Length; i++) wrong[o + i] = charts[c].flip; });
      foreach (var w in W) { w.flip = new bool[w.from.Length]; for (int i = 0; i < w.flip.Length; i++) w.flip[i] = w.map[i] >= 0 ? charts[w.map[i]].flip : wrong[w.first + i]; }
    });

    Each(W.Length, k => {
      // (the same for corners: from their triangles' others)
      var w = W[k]; int n = w.from.Length; var e = new Vector4[n]; var m = new int[n];
      for (int go = 0; go < 3; go++) {
        bool any = false;
        for (int i = 0; i < w.ix.Length; i += 3) for (int a = 0; a < 3; a++) { int p = w.ix[i + a]; if (w.map[p] >= 0 || spots[w.first + p].n.w < 0.5f) continue; for (int b = 0; b < 3; b++) { int r = w.ix[i + b]; if (r == p || spots[w.first + r].n.w > 0.5f) continue; e[p] += got[w.first + r]; m[p]++; any = true; } }
        if (!any) break;
        for (int i = 0; i < n; i++) if (m[i] > 0) { got[w.first + i] = e[i] / m[i]; spots[w.first + i].n.w = 0; m[i] = 0; e[i] = Vector4.zero; }
      }
    });
    // the picture, a little smoothed inside each part (never across to another)
    var px = new Color[SW * SH]; var sx = new Color32[SW * SH];
    Each(charts.Count, c => {
      var q = charts[c]; int o = chartAt[c], R = rough ? 3 : 2;
      // (a buried spot takes its light from those beside it that aren't)
      for (int go = 0; go < 12; go++) {
        var fix = new List<int>(); var with = new List<Vector4>();
        for (int j = 0; j < q.h; j++) for (int i = 0; i < q.w; i++) {
          int m = o + j * q.w + i; if (spots[m].p.w < -0.5f || spots[m].n.w < 0.5f) continue;
          Vector4 e = Vector4.zero; int k = 0;
          for (int b = -1; b <= 1; b++) for (int a = -1; a <= 1; a++) { int x = i + a, y = j + b; if (x < 0 || y < 0 || x >= q.w || y >= q.h) continue; int r = o + y * q.w + x; if (spots[r].p.w < -0.5f || spots[r].n.w > 0.5f) continue; e += got[r]; k++; }
          if (k > 0) { fix.Add(m); with.Add(e / k); }
        }
        if (fix.Count == 0) break;
        for (int i = 0; i < fix.Count; i++) { got[fix[i]] = with[i]; spots[fix[i]].n.w = 0; }
      }
      for (int j = 0; j < q.h; j++) for (int i = 0; i < q.w; i++) {
        int m = o + j * q.w + i; float wt = 0; Vector3 e = Vector3.zero;
        if (spots[m].p.w < -0.5f) continue;
        for (int b = -R; b <= R; b++) for (int a = -R; a <= R; a++) {
          int x = i + a, y = j + b; if (x < 0 || y < 0 || x >= q.w || y >= q.h) continue;
          int r = o + y * q.w + x; if (spots[r].p.w < -0.5f) continue;
          float g = (R + 1 - Mathf.Abs(a)) * (R + 1 - Mathf.Abs(b)); wt += g; e += new Vector3(got[r].x, got[r].y, got[r].z) * g;
        }
        int p = (q.y + j) * SW + q.x + i; e /= wt;
        px[p] = new Color(e.x, e.y, e.z, 1); byte s = (byte)Mathf.Clamp(Mathf.RoundToInt(got[m].w * 255), 0, 255); sx[p] = new Color32(s, s, s, 255);
      }
    });
    light = new Texture2D(SW, SH, TextureFormat.RGBAHalf, false, true) { name = "light", wrapMode = TextureWrapMode.Clamp, filterMode = FilterMode.Bilinear };
    light.SetPixels(px); light.Apply(false);
    EditorUtility.CompressTexture(light, TextureFormat.BC6H, TextureCompressionQuality.Normal);
    sunlit = new Texture2D(SW, SH, TextureFormat.RGBA32, false, true) { name = "sunlit", wrapMode = TextureWrapMode.Clamp, filterMode = FilterMode.Bilinear };
    sunlit.SetPixels32(sx); sunlit.Apply(false);
    EditorUtility.CompressTexture(sunlit, TextureFormat.BC4, TextureCompressionQuality.Normal);

    for (int k = 0; k < W.Length; k++) Put(items[k], W[k], charts, got, SW, SH, sun);
    say("Light: done in " + Mathf.RoundToInt(clock.ElapsedMilliseconds / 1000f) + " s");
    return true;
  }

  // ---- what light meets, in boxes in boxes ---------------------------------------------------------------
  static Node[] Tree(Tri[] T, out int[] order) {
    int n = T.Length; var ord = new int[n]; var mid = new Vector3[n]; var lo = new Vector3[n]; var hi = new Vector3[n];
    for (int i = 0; i < n; i++) {
      ord[i] = i; Vector3 a = T[i].a, b = a + (Vector3)T[i].e1, c = a + (Vector3)T[i].e2;
      lo[i] = Vector3.Min(a, Vector3.Min(b, c)); hi[i] = Vector3.Max(a, Vector3.Max(b, c)); mid[i] = (lo[i] + hi[i]) * 0.5f;
    }
    // (many hands: a box's two halves are nobody else's; small ones are finished by whoever has them)
    var N = new Node[Math.Max(1, n * 2)]; int used = 1, open = 1; var todo = new Stack<int[]>(); todo.Push(new[] { 0, 0, n, 0 });
    Vector3 big = Vector3.one * 1e30f;
    Each(Math.Max(1, Math.Min(12, Environment.ProcessorCount - 4)), who => {
      const int B = 12; var cnt = new int[B]; var bl = new Vector3[B]; var bh = new Vector3[B]; var ra = new float[B]; var rn = new int[B]; var own = new Stack<int[]>();
      for (;;) {
        int[] j = null;
        if (own.Count > 0) j = own.Pop();
        else {
          lock (todo) if (todo.Count > 0) j = todo.Pop();
          if (j == null) { if (Interlocked.CompareExchange(ref open, 0, 0) == 0) return; Thread.Sleep(0); continue; }
        }
        int me = j[0], from = j[1], num = j[2], deep = j[3];
        Vector3 l = big, h = -big, cl = big, ch = -big;
        for (int i = from; i < from + num; i++) { int o = ord[i]; Grow(ref l, ref h, ref lo[o], ref hi[o]); Grow(ref cl, ref ch, ref mid[o], ref mid[o]); }
        var q = new Node { lo = l, hi = h, at = from, n = num };
        if (num > 2 && deep < 44) {
          float best = 1e30f; int ax = -1, cut = 0; var ext = ch - cl;
          for (int x = 0; x < 3; x++) {
            if (ext[x] < 1e-6f) continue;
            float s = B / ext[x], c0 = cl[x];
            for (int b = 0; b < B; b++) { cnt[b] = 0; bl[b] = big; bh[b] = -big; }
            for (int i = from; i < from + num; i++) { int o = ord[i], b = Math.Min(B - 1, (int)(((x == 0 ? mid[o].x : x == 1 ? mid[o].y : mid[o].z) - c0) * s)); cnt[b]++; Grow(ref bl[b], ref bh[b], ref lo[o], ref hi[o]); }
            Vector3 L = big, H = -big; int c = 0;
            for (int b = B - 1; b > 0; b--) { Grow(ref L, ref H, ref bl[b], ref bh[b]); c += cnt[b]; rn[b] = c; ra[b] = c > 0 ? Skin(H - L) : 0; }
            L = big; H = -big; c = 0;
            for (int b = 0; b < B - 1; b++) { Grow(ref L, ref H, ref bl[b], ref bh[b]); c += cnt[b]; if (c == 0 || rn[b + 1] == 0) continue; float k = Skin(H - L) * c + ra[b + 1] * rn[b + 1]; if (k < best) { best = k; ax = x; cut = b; } }
          }
          if (ax >= 0 && (num > 6 || best + Skin(h - l) < Skin(h - l) * num)) {
            float s = B / ext[ax], c0 = cl[ax]; int a = from, z = from + num - 1;
            while (a <= z) { int o = ord[a]; if (Math.Min(B - 1, (int)((mid[o][ax] - c0) * s)) <= cut) a++; else { ord[a] = ord[z]; ord[z] = o; z--; } }
            if (a > from && a < from + num) {
              q.at = Interlocked.Add(ref used, 2) - 2; q.n = 0;
              Interlocked.Add(ref open, 2);
              foreach (var e in new[] { new[] { q.at, from, a - from, deep + 1 }, new[] { q.at + 1, a, from + num - a, deep + 1 } }) { if (e[2] < 4096) own.Push(e); else lock (todo) todo.Push(e); }
            }
          }
        }
        N[me] = q;
        Interlocked.Decrement(ref open);
      }
    });
    order = ord;
    Array.Resize(ref N, used);
    return N;
  }
  static void Grow(ref Vector3 l, ref Vector3 h, ref Vector3 a, ref Vector3 b) {
    if (a.x < l.x) l.x = a.x; if (a.y < l.y) l.y = a.y; if (a.z < l.z) l.z = a.z;
    if (b.x > h.x) h.x = b.x; if (b.y > h.y) h.y = b.y; if (b.z > h.z) h.z = b.z;
  }
  static float Skin(Vector3 e) { return e.x * e.y + e.y * e.z + e.z * e.x; }

  // ---- flat parts ------------------------------------------------------------------------------------------
  static List<Chart> Flat(Work w, string layer, int item) {
    var res = new List<Chart>(); int n = w.ix.Length / 3;
    // (which triangles are at a corner)
    var head = new int[w.v.Length + 1]; var list = new int[w.ix.Length];
    for (int i = 0; i < w.ix.Length; i++) head[w.ix[i] + 1]++;
    for (int i = 0; i < w.v.Length; i++) head[i + 1] += head[i];
    var fill = new int[w.v.Length]; for (int i = 0; i < w.ix.Length; i++) { int v = w.ix[i]; list[head[v] + fill[v]++] = i / 3; }
    var done = new bool[n]; var todo = new Stack<int>();
    for (int t = 0; t < n; t++) {
      if (done[t]) continue;
      Vector3 a = w.v[w.ix[t * 3]], b = w.v[w.ix[t * 3 + 1]], c = w.v[w.ix[t * 3 + 2]], N = Vector3.Cross(b - a, c - a).normalized;
      float ts, side, away = Mathf.Sqrt(a.x * a.x + a.z * a.z); Fine(layer, away, out ts, out side);
      float l0 = (b - a).magnitude, l1 = (c - b).magnitude, l2 = (a - c).magnitude, L = Mathf.Max(l0, Mathf.Max(l1, l2));
      if (L < side || N.sqrMagnitude < 0.5f) continue;
      var q = new Chart { item = item, ts = ts };
      done[t] = true; todo.Push(t);
      while (todo.Count > 0) {
        int s = todo.Pop(); q.tris.Add(s);
        for (int e = 0; e < 3; e++) { int v = w.ix[s * 3 + e]; for (int i = head[v]; i < head[v + 1]; i++) { int o = list[i]; if (done[o]) continue;
          Vector3 p0 = w.v[w.ix[o * 3]], M = Vector3.Cross(w.v[w.ix[o * 3 + 1]] - p0, w.v[w.ix[o * 3 + 2]] - p0);
          if (M.sqrMagnitude > 1e-12f && Vector3.Dot(M.normalized, N) < 0.985f) continue;
          done[o] = true; todo.Push(o); } }
      }
      // across and up it: level and upright on a wall; on the flat along its longest side (the ground's all one way, so
      // neighbors' texels line up)
      if (Mathf.Abs(N.y) < 0.9f) { q.u = Vector3.Cross(Vector3.up, N).normalized; q.v = Vector3.Cross(N, q.u); }
      else {
        float r = 0;
        if (Square(q, w, 0) > 1.3f * Square(q, w, Turned(L == l0 ? b - a : L == l1 ? c - b : a - c)) || layer == "room") { var e = L == l0 ? b - a : L == l1 ? c - b : a - c; r = Turned(e); }
        q.u = new Vector3(Mathf.Cos(r * Mathf.Deg2Rad), 0, Mathf.Sin(r * Mathf.Deg2Rad)); q.v = new Vector3(-q.u.z, 0, q.u.x);
      }
      res.Add(q);
    }
    return res;
  }
  static float Turned(Vector3 e) { float r = Mathf.Round(Mathf.Atan2(e.z, e.x) * Mathf.Rad2Deg * 2) * 0.5f; return r - Mathf.Floor(r / 90) * 90; }
  static float Square(Chart q, Work w, float r) {
    float c = Mathf.Cos(r * Mathf.Deg2Rad), s = Mathf.Sin(r * Mathf.Deg2Rad), a = 1e30f, b = 1e30f, x = -1e30f, y = -1e30f;
    foreach (int t in q.tris) for (int e = 0; e < 3; e++) { var p = w.v[w.ix[t * 3 + e]]; float u = p.x * c + p.z * s, v = p.z * c - p.x * s; a = Mathf.Min(a, u); x = Mathf.Max(x, u); b = Mathf.Min(b, v); y = Mathf.Max(y, v); }
    return (x - a) * (y - b);
  }
  static void Size(Chart q, Work w, float scale) {
    float a = 1e30f, b = 1e30f, c = -1e30f, d = -1e30f;
    foreach (int t in q.tris) for (int e = 0; e < 3; e++) { var p = w.v[w.ix[t * 3 + e]]; float u = Vector3.Dot(p, q.u), v = Vector3.Dot(p, q.v); a = Mathf.Min(a, u); c = Mathf.Max(c, u); b = Mathf.Min(b, v); d = Mathf.Max(d, v); }
    q.ts = Mathf.Max(q.ts * (scale > 1 ? 1.2f : 1), Mathf.Max(c - a, d - b) / 1000);
    q.i0 = Mathf.FloorToInt(a / q.ts) - 1; q.j0 = Mathf.FloorToInt(b / q.ts) - 1;
    q.w = Mathf.FloorToInt(c / q.ts) + 2 - q.i0; q.h = Mathf.FloorToInt(d / q.ts) + 2 - q.j0;
  }
  // rows of parts, the tallest first; -> how high it comes
  static int Pack(List<Chart> C, int W) {
    var o = new List<Chart>(C); o.Sort((p, q) => q.h != p.h ? q.h - p.h : q.w - p.w);
    int x = 0, y = 0, row = 0;
    foreach (var q in o) { if (x + q.w + PAD > W) { x = 0; y += row; row = 0; } q.x = x; q.y = y; x += q.w + PAD; row = Math.Max(row, q.h + PAD); }
    return y + row;
  }
  // where each texel is: in the part, or at the nearest place on it for those round its edge (p.w -1: not near it)
  static void Dots(Chart q, Work w) {
    int n = q.w * q.h; q.spots = new Spot[n]; var far = new float[n];
    for (int i = 0; i < n; i++) { far[i] = 1.6f; q.spots[i].p.w = -1; }
    foreach (int t in q.tris) {
      int i0 = w.ix[t * 3], i1 = w.ix[t * 3 + 1], i2 = w.ix[t * 3 + 2]; Vector3 A = w.v[i0], B = w.v[i1], C = w.v[i2], mid = (A + B + C) / 3;
      var a = On(q, A); var b = On(q, B); var c = On(q, C); float area = X(b - a, c - a);
      if (Mathf.Abs(area) < 1e-7f) continue;
      int x0 = Mathf.Max(0, Mathf.FloorToInt(Mathf.Min(a.x, Mathf.Min(b.x, c.x)) - 2)), x1 = Mathf.Min(q.w - 1, Mathf.CeilToInt(Mathf.Max(a.x, Mathf.Max(b.x, c.x)) + 1)), y0 = Mathf.Max(0, Mathf.FloorToInt(Mathf.Min(a.y, Mathf.Min(b.y, c.y)) - 2)), y1 = Mathf.Min(q.h - 1, Mathf.CeilToInt(Mathf.Max(a.y, Mathf.Max(b.y, c.y)) + 1));
      for (int y = y0; y <= y1; y++) for (int x = x0; x <= x1; x++) {
        int k = y * q.w + x; if (far[k] <= 0) continue;
        var p = new Vector2(x + 0.5f, y + 0.5f); float u = X(p - a, c - a) / area, v = X(b - a, p - a) / area, d = 0;
        if (u < 0 || v < 0 || u + v > 1) {
          Vector2 e = Near(p, a, b), f = Near(p, b, c), g = Near(p, c, a); float de = (p - e).magnitude, df = (p - f).magnitude, dg = (p - g).magnitude;
          var z = de <= df && de <= dg ? e : df <= dg ? f : g; d = Mathf.Min(de, Mathf.Min(df, dg));
          if (d >= far[k]) continue;
          u = X(z - a, c - a) / area; v = X(b - a, z - a) / area;
        }
        far[k] = d; Vector3 P = A * (1 - u - v) + B * u + C * v, N = (w.n[i0] * (1 - u - v) + w.n[i1] * u + w.n[i2] * v).normalized;
        if (d > 0) { var m = mid - P; P += m * Mathf.Min(0.5f, 0.012f / Mathf.Max(1e-4f, m.magnitude)); }
        q.spots[k] = new Spot { p = new Vector4(P.x, P.y, P.z, 0), n = new Vector4(N.x, N.y, N.z, 0) };
      }
    }
  }
  static Vector2 On(Chart q, Vector3 p) { return new Vector2(Vector3.Dot(p, q.u) / q.ts - q.i0, Vector3.Dot(p, q.v) / q.ts - q.j0); }
  static float X(Vector2 a, Vector2 b) { return a.x * b.y - a.y * b.x; }
  static Vector2 Near(Vector2 p, Vector2 a, Vector2 b) { var d = b - a; return a + d * Mathf.Clamp01(Vector2.Dot(p - a, d) / Mathf.Max(1e-12f, d.sqrMagnitude)); }

  // ---- corners ----------------------------------------------------------------------------------------------
  // a corner of two parts is two: map: old corner and part -> new
  // (told to Trace in a spot's n.w: 2 indoors, 4 drawn from both sides)
  static float Kind(Item it) { return (it.layer == "room" ? 2 : 0) + (it.both && !it.leaf ? 4 : 0); }
  static void Corners(Work w) {
    var seen = new Dictionary<long, int>(w.v.Length); var from = new List<int>(w.v.Length); w.map = new int[w.ix.Length];
    var part = new List<int>(w.v.Length);
    for (int i = 0; i < w.ix.Length; i++) {
      long key = ((long)(w.chart[i / 3] + 1) << 32) | (uint)w.ix[i]; int k;
      if (!seen.TryGetValue(key, out k)) { k = from.Count; seen[key] = k; from.Add(w.ix[i]); part.Add(w.chart[i / 3]); }
      w.map[i] = k;
    }
    w.from = from.ToArray(); w.ix = w.map; w.map = part.ToArray(); // (map now: each new corner's part)
  }
  static void At(Work w, Item it, Spot[] S) {
    int n = w.from.Length; var sum = new Vector3[n]; var num = new int[n];
    for (int i = 0; i < w.ix.Length; i += 3) { var c = (w.v[w.from[w.ix[i]]] + w.v[w.from[w.ix[i + 1]]] + w.v[w.from[w.ix[i + 2]]]) / 3; for (int e = 0; e < 3; e++) { sum[w.ix[i + e]] += c; num[w.ix[i + e]]++; } }
    for (int i = 0; i < n; i++) {
      Vector3 p = w.v[w.from[i]], N = w.n[w.from[i]];
      // (a little in from the edge: a corner touching the next thing would be in the dark)
      if (num[i] > 0) { var m = sum[i] / num[i] - p; p += m * Mathf.Min(0.3f, 0.02f / Mathf.Max(1e-4f, m.magnitude)); }
      if (it.windows) p += N * 0.02f;
      S[w.first + i] = new Spot { p = new Vector4(p.x, p.y, p.z, w.map[i] >= 0 ? -1 : it.leaf ? 1 : 0), n = new Vector4(N.x, N.y, N.z, Kind(it)) };
    }
  }

  // ---- the graphics card's part --------------------------------------------------------------------------------
  Vector4[] Trace(string shader, Node[] nodes, Tri[] tris, Spot[] spots, Sun sun, Action<string> say, Action<bool[]> settle) {
    // (only the spots there are; those far off with fewer paths, so they go in two lots)
    var near = new List<int>(spots.Length); var off = new List<int>(); var rooms = new List<int>(); var both = new List<int>();
    for (int i = 0; i < spots.Length; i++) if (spots[i].p.w > -0.5f) { var p = spots[i].p; int kind = Mathf.RoundToInt(spots[i].n.w); if (kind >= 4) both.Add(i); if ((kind & 2) != 0) rooms.Add(i); else if (p.x * p.x + p.z * p.z < 90 * 90) near.Add(i); else off.Add(i); }
    var res = new Vector4[spots.Length]; var clock = System.Diagnostics.Stopwatch.StartNew();
    for (int i = 0; i < spots.Length; i++) spots[i].n.w = 0;
    say("Light: " + rooms.Count + " spots indoors, " + near.Count + " out, " + off.Count + " far off");
    var cs = AssetDatabase.LoadAssetAtPath<ComputeShader>(shader);
    if (cs == null) throw new Exception("the light's shader is missing (" + shader + ")");
    int nl = sun.lamps.Length / 14; var L = new Lamp[Math.Max(1, nl)];
    for (int k = 0; k < nl; k++) {
      var f = sun.lamps; int o = k * 14; bool room = f[o + 13] > 0.5f;
      // (three.js's lamps are in candela: over pi, and as open as the editor's eye is indoors and at night)
      float g = room ? 0.62f : 1f;
      L[k] = new Lamp { p = new Vector4(f[o], f[o + 1], f[o + 2], f[o + 6]), c = new Vector4(f[o + 3] * g, f[o + 4] * g, f[o + 5] * g, f[o + 7]), d = new Vector4(f[o + 8], f[o + 9], f[o + 10], f[o + 11]), k = new Vector4(f[o + 12], room ? 0.35f : 0.7f, 0, 0) };
    }
    ComputeBuffer bn = null, bt = null, bs = null, bl = null, bo = null, bi = null;
    try {
      bn = new ComputeBuffer(nodes.Length, 32); bn.SetData(nodes); bt = new ComputeBuffer(tris.Length, 48); bt.SetData(tris); bl = new ComputeBuffer(L.Length, 64); bl.SetData(L);
      int kn = cs.FindKernel("Trace");
      cs.SetBuffer(kn, "Nodes", bn); cs.SetBuffer(kn, "Tris", bt); cs.SetBuffer(kn, "Lamps", bl);
      cs.SetInt("NLamps", nl); cs.SetInt("Bounces", 4);
      float on = sun.sun.maxColorComponent > 0.001f ? 1 : 0;
      cs.SetVector("SunE", new Vector4(sun.sun.r, sun.sun.g, sun.sun.b, on)); cs.SetVector("SunAt", sun.at);
      cs.SetVector("Zenith", sun.zenith); cs.SetVector("Horizon", sun.horizon); cs.SetVector("Floor", new Vector4(sun.floor.r, sun.floor.g, sun.floor.b, sun.inside));
      const float BUDGET = 90; float spent = 0; bool fewer = false; const int LOT = 49152, STEP = 8; long all = (long)rooms.Count * 384 + (long)near.Count * 128 + (long)off.Count * 64, did = 0; int told = -10; var wait = new Vector4[1];
      // what is drawn from both sides may face either way: where its front is inside something and its back isn't, turn it
      var wrong = new bool[spots.Length]; var indoor = new bool[spots.Length]; foreach (int i in rooms) indoor[i] = true;
      for (int side = 0; side < 2; side++) {
        var next = new List<int>(); cs.SetInt("Bounces", 1); cs.SetFloat("Tight", 0.35f);
        for (int a = 0; a < both.Count; a += LOT) {
          int n = Math.Min(LOT, both.Count - a); var S = new Spot[n]; for (int i = 0; i < n; i++) { S[i] = spots[both[a + i]]; if (side == 1) S[i].n = -S[i].n; S[i].n.w = indoor[both[a + i]] ? 2 : 0; } // (n.w 2: a room's, for Tight)
          bs = new ComputeBuffer(n, 32); bs.SetData(S); bo = new ComputeBuffer(n, 16); bo.SetData(new Vector4[n]); bi = new ComputeBuffer(n, 4); var I = new float[n]; bi.SetData(I);
          cs.SetBuffer(kn, "Shut_", bi); cs.SetBuffer(kn, "Spots", bs); cs.SetBuffer(kn, "Out", bo); cs.SetInt("From", 0); cs.SetInt("Count", n); cs.SetInt("SN", 16); cs.SetInt("S0", 0);
          cs.Dispatch(kn, (n + 63) / 64, 1, 1); bi.GetData(I); bs.Release(); bo.Release(); bi.Release(); bs = bo = bi = null;
          for (int i = 0; i < n; i++) if (side == 0 ? I[i] > 8 : I[i] < 5) { if (side == 0) next.Add(both[a + i]); else wrong[both[a + i]] = true; }
        }
        both = next;
      }
      settle(wrong); cs.SetInt("Bounces", 4); cs.SetFloat("Tight", 0);
      int turned = 0; for (int i = 0; i < spots.Length; i++) if (wrong[i]) { turned++; spots[i].n = new Vector4(-spots[i].n.x, -spots[i].n.y, -spots[i].n.z, 0); }
      if (turned > 0) say("Light: " + turned + " spots faced the wrong way");
      foreach (var lot in new[] { rooms, near, off }) {
        int most = lot == rooms ? 384 : lot == near ? 128 : 64;
        for (int a = 0; a < lot.Count; a += LOT) {
          // (a slow card, or one busy with something else: fewer paths, a sixth at least, to be done in about BUDGET)
          float took = clock.ElapsedMilliseconds / 1000f, fast = took > 12 ? spent / Mathf.Max(0.01f, took) : 1e30f, need = (all - did) / Mathf.Max(1, BUDGET - took);
          int paths = Mathf.Clamp(Mathf.RoundToInt(most * Mathf.Min(1, fast / need) / STEP) * STEP, Mathf.CeilToInt(most / 6f / STEP) * STEP, most); if (paths < most) fewer = true;
          int n = Math.Min(LOT, lot.Count - a); var S = new Spot[n]; for (int i = 0; i < n; i++) S[i] = spots[lot[a + i]];
          bs = new ComputeBuffer(n, 32); bs.SetData(S); bo = new ComputeBuffer(n, 16); var R = new Vector4[n]; bo.SetData(R); bi = new ComputeBuffer(n, 4); var I = new float[n]; bi.SetData(I); cs.SetBuffer(kn, "Shut_", bi);
          cs.SetBuffer(kn, "Spots", bs); cs.SetBuffer(kn, "Out", bo); cs.SetInt("From", 0); cs.SetInt("Count", n); cs.SetInt("SN", STEP);
          for (int s = 0; s < paths; s += STEP) { cs.SetInt("S0", s); cs.Dispatch(kn, (n + 63) / 64, 1, 1); if (s / STEP % 4 == 3) bo.GetData(wait, 0, 0, 1); } // (short turns, each waited for: the card is shared)
          bo.GetData(R); bi.GetData(I); bs.Release(); bo.Release(); bi.Release(); bs = bo = bi = null;
          for (int i = 0; i < n; i++) { res[lot[a + i]] = Soft(R[i] / paths); if (I[i] > paths * 0.4f) spots[lot[a + i]].n.w = 1; } // (n.w 1: buried)
          did += (long)n * most; spent += (long)n * paths; int pc = (int)(100 * did / Math.Max(1, all)); if (pc >= told + 10) { told = pc; say("Light: " + pc + "% " + clock.ElapsedMilliseconds / 1000 + " s"); }
        }
      }
      rough = fewer; if (fewer) say("Light: the graphics card is slow or busy, so it is a little rougher");
    } finally { foreach (var b in new[] { bn, bt, bs, bl, bo, bi }) if (b != null) b.Release(); }
    return res;
  }

  // (the app shows light as it is, with nothing to hold back what is too bright: what an eye does is done here)
  static Vector4 Soft(Vector4 e) {
    const float A = 0.5f, B = 0.45f; float l = e.x * 0.3f + e.y * 0.6f + e.z * 0.1f;
    if (l <= A) return e;
    float k = (A + B * (1 - Mathf.Exp(-(l - A) / B))) / l; return new Vector4(e.x * k, e.y * k, e.z * k, e.w);
  }

  // the light into the mesh: texcoord2 (a window's in what its other corners leave free)
  static void Put(Item it, Work w, List<Chart> C, Vector4[] got, int SW, int SH, Sun sun) {
    int n = w.from.Length; var m = it.mesh;
    if (it.windows) {
      var u2 = new List<Vector4>(); var u3 = new List<Vector4>(); m.GetUVs(2, u2); m.GetUVs(3, u3);
      for (int i = 0; i < n; i++) { int o = w.from[i]; var g = got[w.first + i]; float s = g.w * Mathf.Max(0, Vector3.Dot(w.n[o], sun.at)); var a = u2[o]; a.z = g.x + sun.sun.r * s; a.w = g.y + sun.sun.g * s; u2[o] = a; var b = u3[o]; b.w = g.z + sun.sun.b * s; u3[o] = b; }
      m.SetUVs(2, u2); m.SetUVs(3, u3); return;
    }
    var v = new Vector3[n]; var nr = new Vector3[n]; var col = new Color32[n]; var uv = w.uv.Length > 0 ? new Vector2[n] : null; var uv2 = w.uv2.Length > 0 ? new Vector2[n] : null; var tan = w.tan.Length > 0 ? new Vector4[n] : null; var lit = new List<Vector4>(n);
    for (int i = 0; i < n; i++) {
      int o = w.from[i]; v[i] = w.v[o]; nr[i] = w.flip[i] ? -w.n[o] : w.n[o]; col[i] = w.col[o]; if (uv != null) uv[i] = w.uv[o]; if (uv2 != null) uv2[i] = w.uv2[o]; if (tan != null) { tan[i] = w.tan[o]; if (w.flip[i] && !it.along) tan[i].w = -tan[i].w; }
      if (w.map[i] >= 0) { var q = C[w.map[i]]; var p = On(q, v[i]); lit.Add(new Vector4((q.x + p.x) / SW, (q.y + p.y) / SH, -1, 0)); } else lit.Add(got[w.first + i]);
    }
    for (int i = 0; i < w.ix.Length; i += 3) if (w.flip[w.ix[i]] && w.flip[w.ix[i + 1]] && w.flip[w.ix[i + 2]]) { int z = w.ix[i + 1]; w.ix[i + 1] = w.ix[i + 2]; w.ix[i + 2] = z; }
    m.Clear(); m.indexFormat = n > 65535 ? IndexFormat.UInt32 : IndexFormat.UInt16;
    m.vertices = v; m.normals = nr; m.colors32 = col; if (uv != null) m.uv = uv; if (uv2 != null) m.uv2 = uv2; if (tan != null) m.tangents = tan;
    m.SetUVs(2, lit); m.SetTriangles(w.ix, 0); m.RecalculateBounds();
  }
}
