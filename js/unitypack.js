// A section of the map packed for Unity (UNITY18_EXPORT_PLAN.md): what stands inside a box, as the
// editor's own 3D view draws it, with the rooms furnished as they were saved (js/room-bake.js).
// tools/unity18 turns the pack into an asset bundle for Unity 2018.1.
//
// Everything is made triangles in the section's own frame and merged by material, a block of BLOCK
// metres at a time, so an engine draws few meshes and can still skip those out of sight.
//
// Axes: map x east, y north, z up -> Unity x right, y up, z back along the marker's arrow. That is
// the same place with its axes named otherwise, so three's anticlockwise faces are still that, and
// Unity's front is clockwise: every triangle's 2nd and 3rd corners are swapped.
//
// The pack: 'MBUP', u32 the header's length, the header's JSON (padded to 4), then the numbers. A ref
// is [byte offset into the numbers, bytes].
//   {version, name, meshes: [{name, layer, mat, cell, n (corners), i (indexes), pos f32x3, nrm i8x4,
//    col u8x4 (the square root of the linear color), uv f32x2, idx u32}], solids: [{name, n, i, pos, idx}],
//    materials: [{id, shader 'opaque'|'cutout'|'glass'|'leaf'|'wall'|one of LOOKS, map, normal, clampV, rough, metal, opacity, glow,
//    double, sharp (its texels' edges kept crisp close up)}], textures: [{id, kind 'color'|'normal', clampV, cutout, png}], thumb, stats,
//    sky (V3.skyAt, its sun in Unity's axes; null: none), haze {from, to (m from the marker), color},
//    frame [x, height, -y of the marker, cos, sin of its heading], light {sun (three's space), zenith,
//    horizon}, sea, surf {asph, conc, grass: textures (view3d.js surfTextures) or null}, windows [{layer,
//    cell, n, data f32xWIN: middle x y z, outward x z, width, height, role, seed, use, panes x3, frame's
//    color x3, own color x3}], probes [{x, y, z, w, h, d, room}] (where what glass and polish mirror is seen from)}
//
// The ground, paving, painted surfaces, simple trees and painted windows keep the editor's own shaders
// (tools/unity18/port-shaders.mjs): 'surface' has its pattern's own metres in uv and its number in col's
// 4th byte (255 for everything else). 'wall' is a building's pattern sheet, a row of it to a material (row, rows,
// grain, rubble, wood: V3.sheetClose); its meshes have gnd, the ground's height under each corner (f32).
//
// bake {mode 'full' (sun, sky, lamps) | 'soft' (no sun), sun (Unity's axes), sunE, skyK, lamps: f32 x LAMP each: x y z, r g b
// (strength), range, the cone's cosine (-2: all round), its way x y z, soft edge, spill, 1 a room's | 0 the street's}, or null: the
// light Unity works out and keeps in the asset (tools/unity18/project/Assets/Editor/BakeLight.cs).
//
// Beyond the box (s.beyond metres of it) the map goes on as a view, layer 'view': the 3D view's own far
// shapes, nothing to bump into, fading into the sky's horizon so there is no edge to see.
(function () {
  'use strict';
  const MB = window.MB;
  const UP = (MB.unityPack = {});
  const BLOCK = (UP.BLOCK = 16), VERSION = (UP.VERSION = 1);
  const K = 12; // a corner while it is being cut: x y z (three's space), nx ny nz, u v, r g b, a pattern's number (or nothing)
  const WIN = 19, LAMP = 14, LOOKS = ['ground', 'paved', 'yard', 'surface', 'tree'];

  // ---- cutting triangles -------------------------------------------------------------------------
  // a plane is [a, b, c, d]: inside where a x + b y + c z <= d
  const side = (p, v) => p[0] * v[0] + p[1] * v[1] + p[2] * v[2] - p[3];
  const EPS = 1e-6;
  // the part of a convex polygon inside (sign 1) or outside (-1) a plane
  function clip(poly, plane, sign) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const A = poly[i], B = poly[(i + 1) % poly.length], a = side(plane, A) * sign, b = side(plane, B) * sign;
      if (a <= EPS) out.push(A);
      if ((a < -EPS && b > EPS) || (a > EPS && b < -EPS)) { const t = a / (a - b), v = new Array(K); for (let k = 0; k < K; k++) v[k] = A[k] + (B[k] - A[k]) * t; out.push(v); }
    }
    return out.length > 2 ? out : null;
  }
  const inside = (UP.inside = (poly, planes) => { for (const p of planes) if (!(poly = clip(poly, p, 1))) return null; return poly; });
  // what is left of a polygon with a convex solid taken out of it: [polygons]
  const without = (UP.without = (poly, planes) => {
    if (planes.some((p) => poly.every((v) => side(p, v) >= -EPS))) return [poly];
    const out = [];
    for (const p of planes) { const o = clip(poly, p, -1); if (o) out.push(o); if (!(poly = clip(poly, p, 1))) return out; }
    return out;
  });
  // a cut (js/interiors.js: cx, cy, ux, uy, hu, hd, z0, z1; map space) as planes in three's space
  const cutPlanes = (c) => {
    const u = [c.ux, -c.uy], n = [-c.uy, -c.ux], x = c.cx, z = -c.cy, du = u[0] * x + u[1] * z, dn = n[0] * x + n[1] * z;
    return [[u[0], 0, u[1], du + c.hu], [-u[0], 0, -u[1], c.hu - du], [n[0], 0, n[1], dn + c.hd], [-n[0], 0, -n[1], c.hd - dn], [0, 1, 0, c.z1], [0, -1, 0, -c.z0]];
  };
  const cutBox = (c) => { const r = Math.hypot(c.hu, c.hd); return [c.cx - r, c.z0, -c.cy - r, c.cx + r, c.z1, -c.cy + r]; };
  const cutter = (list) => list.map((c) => ({ planes: cutPlanes(c), box: cutBox(c) }));
  const away = (polys, cuts) => {
    for (const c of cuts) {
      const next = [];
      for (const p of polys) {
        const B = c.box;
        let far = false;
        for (let k = 0; k < 3 && !far; k++) far = p.every((v) => v[k] < B[k]) || p.every((v) => v[k] > B[k + 3]);
        if (far) next.push(p); else next.push(...without(p, c.planes));
      }
      polys = next;
    }
    return polys;
  };

  // ---- the area ----------------------------------------------------------------------------------
  // area: {x, y (its middle), w, d (its sides, m), turn (degrees anticlockwise)}
  UP.corners = (a) => {
    const t = ((a.turn || 0) * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const u = (i * a.w) / 2, v = (j * a.d) / 2; return [a.x + u * c - v * s, a.y + u * s + v * c]; });
  };
  UP.holds = (a, x, y, by = 0) => {
    const t = ((a.turn || 0) * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t), dx = x - a.x, dy = y - a.y;
    return Math.abs(dx * c + dy * s) <= a.w / 2 + by && Math.abs(-dx * s + dy * c) <= a.d / 2 + by;
  };
  // a map polygon (convex, anticlockwise) as upright planes in three's space
  const polyPlanes = (P) => P.map((p, i) => { const q = P[(i + 1) % P.length], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, nx = dy / l, ny = -dx / l; return [nx, 0, -ny, nx * p[0] + ny * p[1]]; });
  const inPoly = (fp, x, y) => { let c = false; for (let i = 0, j = fp.length - 1; i < fp.length; j = i++) if ((fp[i][1] > y) !== (fp[j][1] > y) && x < ((fp[j][0] - fp[i][0]) * (y - fp[i][1])) / (fp[j][1] - fp[i][1]) + fp[i][0]) c = !c; return c; };
  const cross = (a, b, c, d) => { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
  const footOf = (b) => (b.resolved && b.resolved.footprint && b.resolved.footprint.length > 2 ? b.resolved.footprint : null);
  const touches = (a, fp) => {
    const C = UP.corners(a);
    return fp.some((p) => UP.holds(a, p[0], p[1])) || C.some((p) => inPoly(fp, p[0], p[1])) || fp.some((p, i) => C.some((q, j) => cross(p, fp[(i + 1) % fp.length], q, C[(j + 1) % 4])));
  };
  const allBuildings = () => {
    const out = MB.doc.list('buildings').slice();
    if (MB.parks) for (const { L } of MB.parks.all()) if (L.building && L.building.resolved) out.push(L.building);
    return out.filter(footOf);
  };
  // the buildings an export of this area has, whole: those any part of which is in it (one room: the
  // one the marker stands in, else the nearest to it)
  UP.buildings = (s) => {
    const all = allBuildings().filter((b) => touches(s.area, footOf(b)));
    if (s.preset !== 'room') return all;
    const m = s.stand, dist = (b) => (inPoly(footOf(b), m.x, m.y) ? 0 : Math.min(...footOf(b).map((p) => Math.hypot(p[0] - m.x, p[1] - m.y))));
    return all.length ? [all.reduce((p, q) => (dist(q) < dist(p) ? q : p))] : [];
  };

  // Where a new box's marker goes: in the road nearest the box's middle, looking along it to where more of
  // the box's buildings are; no road in the box: its middle, looking at them. -> {x, y, z, heading}
  UP.lookout = (area) => {
    const all = allBuildings().map(footOf).filter((f) => touches(area, f)).map((f) => [f.reduce((n, p) => n + p[0], 0) / f.length, f.reduce((n, p) => n + p[1], 0) / f.length, f]), box = UP.corners(area);
    let at = null;
    for (const seg of MB.doc.list(MB.roads.SEGS)) {
      const geo = MB.roads.geo(seg);
      if (!geo || geo.poly.length < 2) continue;
      const n = MB.geom.nearestOnPoly(geo.poly, area.x, area.y);
      if ((at && n.d >= at.n.d) || !inPoly(box, n.x, n.y) || all.some((q) => inPoly(q[2], n.x, n.y))) continue;
      const a = geo.poly[n.i], b = geo.poly[n.i + 1];
      at = { n, along: Math.atan2(b[0] - a[0], b[1] - a[1]) };
    }
    const x = at ? at.n.x : area.x, y = at ? at.n.y : area.y;
    // (how much there is to see that way: each building in front, the near ones more)
    const seen = (h) => all.reduce((n, q) => { const dx = q[0] - x, dy = q[1] - y, d = Math.hypot(dx, dy) || 1; return n + Math.max(0, (dx * Math.sin(h) + dy * Math.cos(h)) / d - 0.3) / (1 + d / 30); }, 0);
    const ways = at ? [at.along, at.along + Math.PI] : [0, 1, 2, 3, 4, 5, 6, 7].map((k) => (k * Math.PI) / 4);
    const h = ways.reduce((p, q) => (seen(q) > seen(p) + 1e-9 ? q : p));
    return { x: MB.util.r2(x), y: MB.util.r2(y), z: null, heading: ((Math.round((h * 180) / Math.PI) % 360) + 360) % 360 };
  };

  // ---- three.js materials as plain ones ------------------------------------------------------------
  function Mats() {
    const list = [], byKey = new Map(), textures = [], texOf = new Map();
    const round = (v, k) => Math.round(v * k) / k;
    const M = { list, textures };
    M.add = (d) => {
      const m = Object.assign({ shader: 'opaque', map: null, normal: null, clampV: false, rough: 0.9, metal: 0, opacity: 1, glow: 0, double: false, sharp: false }, d);
      m.rough = round(m.rough, 20); m.metal = round(m.metal, 10); m.opacity = round(m.opacity, 20); m.glow = round(m.glow, 50);
      const key = JSON.stringify(m);
      if (!byKey.has(key)) { byKey.set(key, list.length); list.push(Object.assign({ id: list.length }, m)); }
      return byKey.get(key);
    };
    M.image = (img, kind, o = {}) => {
      const key = (o.name || '') + kind + (o.tint || '') + (o.flip ? 'f' : '') + (o.cutout ? 'c' : '');
      let by = texOf.get(img);
      if (!by) texOf.set(img, (by = new Map()));
      if (by.has(key)) return by.get(key);
      const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height;
      if (!w0 || !h0) return null;
      const k = Math.min(1, (o.max || 4096) / Math.max(w0, h0)), cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(w0 * k)); cv.height = Math.max(1, Math.round(h0 * k));
      const cx = cv.getContext('2d', { willReadFrequently: true });
      if (img.data) { const d = new ImageData(new Uint8ClampedArray(img.data.buffer, img.data.byteOffset, w0 * h0 * 4), w0, h0), c2 = document.createElement('canvas'); c2.width = w0; c2.height = h0; c2.getContext('2d').putImageData(d, 0, 0); cx.drawImage(c2, 0, 0, cv.width, cv.height); } else cx.drawImage(img, 0, 0, cv.width, cv.height);
      if (o.tint) { const id = cx.getImageData(0, 0, cv.width, cv.height); o.tint(id.data); cx.putImageData(id, 0, 0); }
      if (o.flip) { const c2 = document.createElement('canvas'), x2 = c2.getContext('2d'); c2.width = cv.width; c2.height = cv.height; x2.translate(0, cv.height); x2.scale(1, -1); x2.drawImage(cv, 0, 0); cx.clearRect(0, 0, cv.width, cv.height); cx.drawImage(c2, 0, 0); }
      const id = textures.length;
      textures.push({ id, kind, clampV: !!o.clampV, cutout: !!o.cutout, canvas: cv });
      by.set(key, id);
      return id;
    };
    // -> {mat, color [r g b] linear, vc (its corners' colors count), rep [u, v]}
    const known = new Map();
    M.looks = new Map(); // (the editor's own materials that keep their shader: one of LOOKS)
    M.of = (m) => {
      if (known.has(m)) { const q = known.get(m); return Object.assign({}, q, { color: m.color ? [m.color.r, m.color.g, m.color.b] : q.color }); }
      const std = !!m.isMeshStandardMaterial, basic = !!m.isMeshBasicMaterial, glass = !!m.transparent && m.opacity < 0.95;
      const t = m.map && m.map.image ? m.map : null, clampV = !!t && t.wrapT !== 1000; // (three's RepeatWrapping)
      const e = m.emissive ? Math.max(m.emissive.r, m.emissive.g, m.emissive.b) * (m.emissiveIntensity == null ? 1 : m.emissiveIntensity) : 0;
      const d = { shader: glass ? 'glass' : m.alphaTest > 0 ? 'cutout' : 'opaque', rough: std ? m.roughness : 0.9, metal: std ? m.metalness : 0, opacity: glass ? m.opacity : 1, glow: basic ? 1 : e, double: m.side !== 0, clampV };
      // (a shopfront's panes, js/interiors.js SHELL_MATS: they mirror the street, not the room behind)
      const G0 = MB.interiors ? MB.interiors.SHELL_MATS.glass : {};
      if (glass && std && !t && m.roughness === G0.rough && m.metalness === G0.metal) d.pane = true;
      if (t) d.map = M.image(t.image, 'color', { clampV, cutout: m.alphaTest > 0 });
      if (m.normalMap && m.normalMap.image) d.normal = M.image(m.normalMap.image, 'normal', { clampV });
      if (M.looks.has(m)) Object.assign(d, { shader: M.looks.get(m), rough: 0.9, metal: 0, glow: 0 });
      const q = { mat: M.add(d), color: m.color ? [m.color.r, m.color.g, m.color.b] : [1, 1, 1], vc: !!m.vertexColors, rep: t ? [t.repeat.x, t.repeat.y, t.offset.x, t.offset.y] : null, lift: m.polygonOffset ? Math.max(0, -m.polygonOffsetFactor) * 0.006 : 0 };
      known.set(m, q);
      return q;
    };
    return M;
  }

  // ---- merging -------------------------------------------------------------------------------------
  class Bag {
    constructor() { this.n = 0; this.cap = 0; this.grow(384); }
    grow(c) {
      const o = this.f, b = this.b;
      this.cap = c; this.f = new Float32Array(c * 5); this.b = new Int8Array(c * 8);
      if (o) this.f.set(o), this.b.set(b);
    }
  }
  // the marker's frame: a point in three's space to Unity's
  const framer = (st) => {
    const h = ((st.heading || 0) * Math.PI) / 180, s = Math.sin(h), c = Math.cos(h);
    return { s, c, x: st.x, y: st.y, z: st.z };
  };
  // (the view is seen from the middle of it: eight slices round the marker, each near and far, are all
  // that need skipping)
  const wedge = (x, z) => 'v' + (Math.floor((Math.atan2(z, x) / Math.PI + 1) * 4) % 8) + (Math.hypot(x, z) < 150 ? 'n' : 'f');
  function Store(st) {
    const F = framer(st), bags = new Map(), S = { bags, tris: 0, turn: (v) => [v[0] * F.c + v[2] * F.s, v[1], v[0] * F.s - v[2] * F.c] };
    const q8 = (v) => Math.max(-127, Math.min(127, Math.round(v * 127)));
    const c8 = (v) => Math.round(Math.sqrt(v < 0 ? 0 : v > 1 ? 1 : v) * 255) - 128;
    const put = (B, v) => {
      if (B.n === B.cap) B.grow(B.cap * 2);
      const f = B.f, b = B.b, i = B.n * 5, j = B.n * 8, dx = v[0] - F.x, dy = -v[2] - F.y;
      f[i] = dx * F.c - dy * F.s; f[i + 1] = v[1] - F.z; f[i + 2] = dx * F.s + dy * F.c; f[i + 3] = v[6]; f[i + 4] = v[7];
      b[j] = q8(v[3] * F.c + v[5] * F.s); b[j + 1] = q8(v[4]); b[j + 2] = q8(v[3] * F.s - v[5] * F.c); b[j + 3] = 0;
      b[j + 4] = c8(v[8]); b[j + 5] = c8(v[9]); b[j + 6] = c8(v[10]); b[j + 7] = v[11] > 0 ? Math.round(v[11]) - 128 : 127;
      B.n++;
    };
    // a triangle, corners as K numbers in three's space
    S.tri = (layer, mat, a, b, c) => {
      const cx = (a[0] + b[0] + c[0]) / 3 - F.x, cz = (a[2] + b[2] + c[2]) / 3 + F.y, key = layer + '|' + mat + '|' + (layer === 'view' ? wedge(cx, cz) : Math.floor(cx / BLOCK) + ',' + Math.floor(cz / BLOCK));
      let B = bags.get(key);
      if (!B) bags.set(key, (B = Object.assign(new Bag(), { layer, mat, cell: key.split('|')[2] })));
      put(B, a); put(B, c); put(B, b);
      S.tris++;
    };
    S.poly = (layer, mat, p) => { for (let i = 2; i < p.length; i++) S.tri(layer, mat, p[0], p[i - 1], p[i]); };
    // a painted opening (js/view3d.js windowMesh): WIN numbers
    S.windows = new Map();
    S.window = (layer, w, role) => {
      const out = 0.07, x = w.x + w.nx * out - F.x, y = w.y + w.ny * out - F.y, X = x * F.c - y * F.s, Z = x * F.s + y * F.c, cell = layer === 'view' ? wedge(X, Z) : Math.floor(X / BLOCK) + ',' + Math.floor(Z / BLOCK), key = layer + '|' + cell;
      const seed = Math.floor(Math.abs(Math.sin(w.x * 12.9898 + w.y * 78.233 + w.z * 37.719) * 43758.5453) % 1 * 4095 + 0.5) / 4096, p = w.pn || [0, 0, 0];
      if (!S.windows.has(key)) S.windows.set(key, { layer, cell, d: [] });
      S.windows.get(key).d.push(X, w.z - F.z, Z, w.nx * F.c - w.ny * F.s, w.nx * F.s + w.ny * F.c, w.w, w.h, role, seed, w.use || 0, p[0], p[1], p[2], w.frame[0], w.frame[1], w.frame[2], w.k[0], w.k[1], w.k[2]);
    };
    S.point = (x, y, z, out, o) => { const dx = x - F.x, dy = y - F.y; out[o] = dx * F.c - dy * F.s; out[o + 1] = z - F.z; out[o + 2] = dx * F.s + dy * F.c; };
    return S;
  }
  // corners that are the same made one: {n, i, f (5 a corner), b (8), idx}
  // once: of two triangles on the same three corners (a thin sheet's two sides) only the last is kept, for a
  // material drawn from both sides anyway
  const weld = (UP.weld = (B, once) => {
    const n = B.n, f = B.f, b = B.b, size = 1 << Math.ceil(Math.log2(n * 2 + 2)), slot = new Int32Array(size).fill(-1), I = new Int32Array(f.buffer, 0, n * 5), J = new Int32Array(b.buffer, 0, n * 2);
    const at = new Uint32Array(n), keep = new Uint32Array(n);
    let m = 0;
    for (let v = 0; v < n; v++) {
      const p = v * 5, q = v * 2;
      let h = 2166136261;
      for (let k = 0; k < 5; k++) h = Math.imul(h ^ I[p + k], 16777619) ^ (h >>> 13);
      h = Math.imul(h ^ J[q], 16777619); h = Math.imul(h ^ (h >>> 15) ^ J[q + 1], 16777619); h ^= h >>> 16;
      let s = h & (size - 1);
      for (;;) {
        const o = slot[s];
        if (o < 0) { slot[s] = m; keep[m] = v; at[v] = m++; break; }
        const w = keep[o], P = w * 5, Q = w * 2;
        if (I[P] === I[p] && I[P + 1] === I[p + 1] && I[P + 2] === I[p + 2] && I[P + 3] === I[p + 3] && I[P + 4] === I[p + 4] && J[Q] === J[q] && J[Q + 1] === J[q + 1]) { at[v] = o; break; }
        s = (s + 1) & (size - 1);
      }
    }
    // (a triangle with two corners the same is nothing)
    const idx = new Uint32Array(n);
    let i = 0;
    for (let v = 0; v < n; v += 3) { const x = at[v], y = at[v + 1], z = at[v + 2]; if (x !== y && y !== z && x !== z) { idx[i++] = x; idx[i++] = y; idx[i++] = z; } }
    if (once) {
      const place = new Map(), at3 = new Uint32Array(m);
      for (let o = 0; o < m; o++) { const p = keep[o] * 5, k = I[p] + ',' + I[p + 1] + ',' + I[p + 2]; if (!place.has(k)) place.set(k, place.size); at3[o] = place.get(k); }
      const seen = new Map();
      for (let v = 0; v < i; v += 3) seen.set([at3[idx[v]], at3[idx[v + 1]], at3[idx[v + 2]]].sort((a, c) => a - c).join(), v);
      if (seen.size * 3 < i) { const l = [...seen.values()].sort((a, c) => a - c); i = 0; for (const v of l) { idx[i++] = idx[v]; idx[i++] = idx[v + 1]; idx[i++] = idx[v + 2]; } }
    }
    const pos = new Float32Array(m * 3), uv = new Float32Array(m * 2), nrm = new Int8Array(m * 4), col = new Uint8Array(m * 4);
    for (let o = 0; o < m; o++) {
      const p = keep[o] * 5, q = keep[o] * 8;
      pos.set(f.subarray(p, p + 3), o * 3); uv.set(f.subarray(p + 3, p + 5), o * 2); nrm.set(b.subarray(q, q + 4), o * 4);
      for (let k = 0; k < 4; k++) col[o * 4 + k] = b[q + 4 + k] + 128;
    }
    return { n: m, i, pos, uv, nrm, col, idx: idx.slice(0, i) };
  });

  // ---- a three.js mesh into the store ----------------------------------------------------------------
  // keep(polygon) -> the polygons of it to put in, or nothing for "as it is"; whole(x, z): is a placed
  // copy standing there in
  function addMesh(THREE, S, mats, o, layer, { keep = null, place = null, planted = false } = {}) {
    const g = o.geometry, P = g.getAttribute('position');
    if (!P || !P.count) return;
    const an = planted ? g.getAttribute('anchor') : null, anI = !!an && !!an.isInstancedBufferAttribute; // (1e6 and over: no plant's)
    const own = (n) => { const a = g.getAttribute(n); return a && !a.isInstancedBufferAttribute ? a : null; };
    const N = own('normal'), C = own('color'), T = own('uv'), SP = own('sp'), ix = g.index, dr = g.drawRange || { start: 0, count: Infinity };
    const total = ix ? ix.count : P.count, first = dr.start, last = Math.min(total, dr.start + dr.count);
    const all = Array.isArray(o.material) ? g.groups.map((q) => [Math.max(first, q.start), Math.min(last, q.start + q.count), o.material[q.materialIndex]]) : [[first, last, o.material]];
    const m4 = new THREE.Matrix4(), im = new THREE.Matrix4(), n3 = new THREE.Matrix3(), v = new THREE.Vector3(), c3 = new THREE.Color();
    const copies = o.isInstancedMesh ? o.count : 1;
    for (let k = 0; k < copies; k++) {
      m4.copy(o.matrixWorld);
      let tint = [1, 1, 1];
      if (o.isInstancedMesh) {
        o.getMatrixAt(k, im); m4.multiply(im);
        if (o.instanceColor) { o.getColorAt(k, c3); tint = [c3.r, c3.g, c3.b]; }
      }
      if (place && !place(m4.elements[12], m4.elements[14])) continue;
      if (anI && an.getX(k) < 1e6) continue;
      n3.getNormalMatrix(m4);
      const turned = m4.determinant() < 0;
      for (const [a, b, mat] of all) {
        if (!mat || mat.visible === false) continue;
        const q = mats.of(mat), col = [q.color[0] * tint[0], q.color[1] * tint[1], q.color[2] * tint[2]];
        const corner = (i) => {
          const r = new Array(K);
          v.fromBufferAttribute(P, i).applyMatrix4(m4); r[0] = v.x; r[1] = v.y + q.lift; r[2] = v.z;
          if (N) { v.fromBufferAttribute(N, i).applyMatrix3(n3).normalize(); r[3] = v.x; r[4] = v.y; r[5] = v.z; } else r[3] = r[4] = r[5] = 0;
          if (T) { r[6] = q.rep ? T.getX(i) * q.rep[0] + q.rep[2] : T.getX(i); r[7] = q.rep ? T.getY(i) * q.rep[1] + q.rep[3] : T.getY(i); } else r[6] = r[7] = 0;
          if (mats.list[q.mat].shader === 'surface' && SP) { r[6] = SP.getX(i); r[7] = SP.getY(i); r[11] = Math.max(1, SP.getZ(i)); } else if (mats.list[q.mat].map == null) r[6] = r[7] = 0; // (no picture: nothing to keep corners apart for)
          for (let j = 0; j < 3; j++) r[8 + j] = col[j] * (C && q.vc ? (j ? (j === 1 ? C.getY(i) : C.getZ(i)) : C.getX(i)) : 1);
          return r;
        };
        for (let t = a; t + 2 < b; t += 3) {
          const i = ix ? [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)] : [t, t + 1, t + 2];
          if (an && !anI && an.getX(i[0]) < 1e6) continue;
          const A = corner(i[0]), B = corner(i[1]), D = corner(i[2]);
          if (!N) flat(A, B, D);
          const tri = turned ? [A, D, B] : [A, B, D], got = keep ? keep(tri) : null;
          if (keep && got) for (const p of got) S.poly(layer, q.mat, p); else if (!keep) S.tri(layer, q.mat, tri[0], tri[1], tri[2]);
        }
      }
    }
  }
  const flat = (A, B, D) => {
    const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = D[0] - A[0], vy = D[1] - A[1], vz = D[2] - A[2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1;
    for (const r of [A, B, D]) (r[3] = x / l), (r[4] = y / l), (r[5] = z / l);
  };

  // ---- windows and doors as plain shapes ---------------------------------------------------------
  // (the editor paints rooms behind its glass and doors' panels in a shader: a rectangle for it goes to
  // S.windows; its sashes and doors are the close level's own parts, js/openings.js. Far off: dark glass)
  const GLASS = [0.022, 0.028, 0.034];
  // plain: far off, its frame (if near enough to tell) and its glass, both flat
  function addWindow(S, solid, glass, w, plain = null) {
    const layer = plain ? 'view' : 'building';
    const n = [w.nx, 0, -w.ny], u = [-w.ny, 0, -w.nx];
    const quad = (mat, col, x0, x1, y0, y1, d0, d1, nn) => {
      const at = (x, y, d) => [w.x + u[0] * x + n[0] * d, w.z + y, -w.y + u[2] * x + n[2] * d, ...nn, 0, 0, ...col];
      return { at, mat };
    };
    const face = (mat, col, x0, x1, y0, y1, d) => { const { at } = quad(mat, col, 0, 0, 0, 0, 0, 0, n); S.poly(layer, mat, [at(x0, y0, d), at(x1, y0, d), at(x1, y1, d), at(x0, y1, d)]); };
    // a board on the wall: its face and its four sides
    const board = (col, x0, x1, y0, y1, d) => {
      face(solid, col, x0, x1, y0, y1, d);
      const at = (x, y, z, nn) => [w.x + u[0] * x + n[0] * z, w.z + y, -w.y + u[2] * x + n[2] * z, ...nn, 0, 0, ...col], ur = u, ul = [-u[0], 0, -u[2]];
      S.poly('building', solid, [at(x1, y0, d, ur), at(x1, y0, 0, ur), at(x1, y1, 0, ur), at(x1, y1, d, ur)]);
      S.poly('building', solid, [at(x0, y0, 0, ul), at(x0, y0, d, ul), at(x0, y1, d, ul), at(x0, y1, 0, ul)]);
      S.poly('building', solid, [at(x0, y1, d, [0, 1, 0]), at(x1, y1, d, [0, 1, 0]), at(x1, y1, 0, [0, 1, 0]), at(x0, y1, 0, [0, 1, 0])]);
      S.poly('building', solid, [at(x0, y0, 0, [0, -1, 0]), at(x1, y0, 0, [0, -1, 0]), at(x1, y0, d, [0, -1, 0]), at(x0, y0, d, [0, -1, 0])]);
    };
    const role = w.role != null ? w.role : w.solid ? 2.2 : 1, W = w.w / 2, H = w.h / 2, g = (w.fg != null ? w.fg : 0.22) / 2;
    const pane = () => S.window(layer, w, role === 1 && w.up ? 1.25 : role);
    if (plain) { if (plain.frame && g > 0) face(solid, w.frame, -W - g, W + g, -H - g, H + g, 0.06); if (plain.frame) { pane(); return; } const s = role < 1.9; face(s ? glass : solid, s ? GLASS : w.k, -W, W, -H, H, 0.12); return; }
    if (g > 0) face(solid, w.frame, -W - g, W + g, -H - g, H + g, w.fo || 0.04);
    pane();
    if (w.cs) { const c = 0.11, D = 0.135; board(w.frame, -W - c, -W, -H - c, H + c, D); board(w.frame, W, W + c, -H - c, H + c, D); board(w.frame, -W, W, H, H + c, D); board(w.frame, -W, W, -H - c, -H, D); }
  }

  // is a room drawn in full: within NEAR of the marker, or every one of them (s.detail 'full'), or none
  // ('simple'). The furniture's full shapes are some hundreds of thousands of triangles a room.
  const NEAR = (UP.NEAR = 8);
  UP.full = (s, b, unit) => s.detail === 'full' || (s.detail !== 'simple' && MB.interiorsLive.far(b, unit, s.stand.x, s.stand.y) <= NEAR);

  // ---- the pack --------------------------------------------------------------------------------------
  const NEXT = 70, THINGS = 90, HOURS = { day: 14, sunset: 18.4, night: 0 }; // (past the box: close shapes this far, street things this far)
  const LAWN = 24, BLADES = 150000; // (grass tufts this far round the marker, triangles of them at most)
  const LEAVES = 300000; // (triangles of close trees past the box, the nearest first)
  const pause = () => new Promise((r) => setTimeout(r, 0));
  // s: {name, area, stand {x, y, z (null: the ground), heading (what is seen first, degrees clockwise from north)}, preset
  // 'street' | 'rooms' | 'room', trees, vehicles, furniture, people, doors (open), collision,
  // upstairs (the flats over the shops too), detail 'near' | 'full' | 'simple' (UP.full), beyond (metres
  // of plain view round the box, 0: none), sky 'day' | 'sunset' | 'night' | 'none'}
  // light 'full' | 'soft' | 'none' (what is baked: see bake above)
  // o: {log(text), stopped() -> true to give up}
  // -> {bytes: Blob, stats}
  UP.pack = async function (s, o = {}) {
    const log = o.log || (() => {}), stop = () => { if (o.stopped && o.stopped()) { const e = new Error('Stopped.'); e.name = 'AbortError'; throw e; } };
    const V3 = MB.view3d, t0 = performance.now(), one = s.preset === 'room';
    log('Building the 3D view');
    await V3.loadThree();
    const was = V3.allTiles;
    let sc;
    try { sc = await V3.cookbookScene(); } finally { V3.allTiles = was; }
    const THREE = V3.walkHost().THREE;
    stop();
    const list = UP.buildings(s);
    if (one && !list.length) throw new Error('There is no building in the box');
    // (a scene opens looking back down z, at a person who stands in the middle facing it: so the
    // arrow, what is seen first, is -z)
    const st = Object.assign({}, s.stand, { heading: ((s.stand.heading || 0) + 180) % 360 }), mats = Mats();
    for (const k of LOOKS) if (sc.mats[k]) for (const m of sc.mats[k].families || [sc.mats[k]]) mats.looks.set(m, k);
    if (sc.groups.flat) mats.looks.set(sc.groups.flat.material, 'ground');
    const solid = mats.add({ rough: 0.8 }), glass = mats.add({ rough: 0.05 });
    const solids = [], stats = { buildings: list.length, rooms: 0, roomKinds: {}, plants: 0 };

    // the rooms first: they say what is cut out of the walls and which windows are real. The store waits
    // for the marker's height: in a room, its floor
    const cuts = new Map(), hidden = new Set(), pits = [], rooms = [];
    if (s.preset !== 'street') {
      if (!(await MB.interiorsLive.load())) throw new Error('The rooms could not be loaded');
      if (MB.barnLive && list.some((b) => MB.barnLive.of(b).length)) await MB.barnLive.all(); // (the farms' barns and sheds: laid out first)
      for (const b of list) for (const unit of await MB.interiorsLive.units(b)) if (unit !== 'up' || s.upstairs) rooms.push([b, unit]);
    }
    // (a barn's big doors, hung apart from its walls, js/barn-live.js: of the same patterns as the walls, and packed with them)
    const hungLeaves = [], leafOf = (m) => {
      const mt = Array.isArray(m.material) ? m.material[0] : m.material, g = m.geometry, at = g && g.attributes; if (!m.userData.wall || !mt.map || !at.uv || !at.color) return false;
      const p = new THREE.Vector3(), ix = g.index, n = ix ? ix.count : at.position.count, P = [], C = [], T = []; for (let i = 0; i < n; i++) { const k = ix ? ix.getX(i) : i; p.fromBufferAttribute(at.position, k).applyMatrix4(m.matrixWorld); P.push(p.x, p.y, p.z); C.push(at.color.getX(k), at.color.getY(k), at.color.getZ(k)); T.push(at.uv.getX(k), at.uv.getY(k)); }
      hungLeaves.push([P, C, T]); return true;
    };
    const ground = (x, y) => { const g = V3.walkHost().meshGroundAt(x, y); return Number.isFinite(g) ? g : MB.terrain.groundAt(x, y); };
    if (st.z == null) {
      st.z = ground(st.x, st.y);
      const b = list.find((q) => inPoly(footOf(q), st.x, st.y));
      if (b && rooms.some((r) => r[0] === b)) { const w = V3.buildingWins(b.id).filter((q) => q.h >= 1.9); if (w.length) st.z = Math.min(...w.map((q) => q.z - q.h / 2)); }
    }
    const S = Store(st), lamps = [], lit = s.light === 'full' || s.light === 'soft', probes = [], roomBox = new THREE.Box3(), mid = new THREE.Vector3(), big = new THREE.Vector3(), pt3 = [0, 0, 0];
    for (const [i, [b, unit]] of rooms.entries()) {
      stop();
      log(`Room ${i + 1} of ${rooms.length}`);
      const r = await MB.interiorsLive.forExport(b, unit, { open: s.doors, lod: UP.full(s, b, unit) ? 0 : 1 });
      if (!r) continue;
      stats.rooms++; stats.roomKinds[r.recipe] = (stats.roomKinds[r.recipe] || 0) + 1;
      (cuts.get(b.id) || cuts.set(b.id, []).get(b.id)).push(...r.cuts);
      for (const w of r.wins) hidden.add(w);
      pits.push(...r.pits);
      r.grp.traverse((m) => { if (m.isMesh && m.visible && !leafOf(m)) addMesh(THREE, S, mats, m, 'room'); });
      if (s.collision && r.tris.length) solids.push(r.tris);
      if (lit) for (const l of r.grp.userData.roomLights || []) {
        const p = mid.set(...l.at).applyMatrix4(r.grp.matrixWorld), d = big.set(...(l.dir || [0, -1, 0])).transformDirection(r.grp.matrixWorld), c = new THREE.Color().setHex(l.color != null ? l.color : 0xffe6c0);
        S.point(p.x, -p.z, p.y, pt3, 0);
        lamps.push(...pt3, c.r * l.power, c.g * l.power, c.b * l.power, l.range || 6, l.dir ? Math.cos(l.angle || 0.8) : -2, ...S.turn([d.x, d.y, d.z]), l.pen != null ? l.pen : 0.45, Math.min(0.99, l.spill || 0), 1);
      }
      if (s.reflect !== false) {
        roomBox.setFromObject(r.grp).getCenter(mid); roomBox.getSize(big);
        S.point(mid.x, -mid.z, roomBox.min.y, pt3, 0);
        const turnC = Math.abs(Math.cos((st.heading || 0) * Math.PI / 180)), turnS = Math.abs(Math.sin((st.heading || 0) * Math.PI / 180));
        probes.push({ x: pt3[0], y: pt3[1] + Math.min(1.7, big.y * 0.6), z: pt3[2], w: big.x * turnC + big.z * turnS, h: big.y, d: big.x * turnS + big.z * turnC, room: true });
      }
      r.done();
      await pause();
    }

    // the buildings: their walls with the rooms cut out, their windows and doors
    const sheet = V3.buildingWall(), rowsN = V3.sheetRows.length, crisp = sheetSharp(sheet), close = V3.sheetClose, wallMat = new Map();
    // (the walls' pattern sheet, js/view3d.js SHEET_ROWS, is taller than Unity takes: each of its rows a
    // picture of its own, made as it is first used)
    const wall = (v) => {
      const row = Math.max(0, Math.min(rowsN - 1, Math.floor((1 - v) * rowsN)));
      if (!wallMat.has(row)) {
        const cut = (tex) => { const I = tex.image, h0 = Math.round(I.height / rowsN), cv = document.createElement('canvas'); cv.width = I.width; cv.height = h0; cv.getContext('2d').drawImage(I, 0, row * h0, I.width, h0, 0, 0, I.width, h0); return cv; };
        wallMat.set(row, { row, mat: mats.add({ shader: 'wall', row, rows: rowsN, crisp: crisp[row], grain: close.grain[row], rubble: close.rubble[row], wood: close.wood[row], map: mats.image(cut(sheet.map), 'color', { clampV: true }), normal: mats.image(cut(sheet.normalMap), 'normal', { clampV: true }), rough: 0.9, double: true, clampV: true, sharp: crisp[row] > 0.5 }) });
      }
      return wallMat.get(row);
    };
    // a building's triangles (9 numbers each, 6 of uv) in: skip(t) -> not this one; plain(x, z): there, one
    // color for its pattern, all in one material
    const plainOf = new Map(), mean = (row) => {
      if (!plainOf.has(row)) {
        const cv = mats.textures[mats.list[wall(1 - (row + 0.5) / rowsN).mat].map].canvas, d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, q = [0, 0, 0];
        for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) q[k] += Math.pow(d[i + k] / 255, 2.2);
        plainOf.set(row, q.map((v) => v / (d.length / 4)));
      }
      return plainOf.get(row);
    };
    const far2 = mats.add({ rough: 0.9, double: true });
    const walls = (layer, P, C, T, cut, skip, plain) => {
      for (let t = 0; t + 8 < P.length; t += 9) {
        if (skip && skip(t)) continue;
        const c = [0, 1, 2].map((k) => [P[t + k * 3], P[t + k * 3 + 1], P[t + k * 3 + 2], 0, 0, 0, T ? T[(t / 9) * 6 + k * 2] : 0, T ? T[(t / 9) * 6 + k * 2 + 1] : 0, C[t + k * 3], C[t + k * 3 + 1], C[t + k * 3 + 2]]);
        flat(c[0], c[1], c[2]);
        const at = wall((c[0][7] + c[1][7] + c[2][7]) / 3);
        if (plain && plain(c[0][0], c[0][2])) { const m = mean(at.row); for (const q of c) { q[6] = q[7] = 0; for (let k = 0; k < 3; k++) q[8 + k] *= m[k]; } S.tri(layer, far2, c[0], c[1], c[2]); continue; }
        for (const q of c) q[7] = q[7] * rowsN - (rowsN - 1 - at.row);
        if (!cut.length) S.tri(layer, at.mat, c[0], c[1], c[2]);
        else for (const q of away([c], cut)) S.poly(layer, at.mat, q);
      }
    };
    for (const [P, C, T] of hungLeaves) walls('building', P, C, T, [], null, null);
    for (const [i, b] of list.entries()) {
      stop();
      if (i % 10 === 0) { log(`Building ${i + 1} of ${list.length}`); await pause(); }
      const p = b.resolved && footOf(b).length >= 3 ? V3.nearParts(b) : null; // (what folds away for the close level's own is left out: detail, below)
      if (!p) continue;
      walls('building', p.pos, p.col, p.uv, cutter(cuts.get(b.id) || []));
      const kept = V3.buildingWins(b.id), wins = (kept.length ? kept : p.wins).filter((w) => !hidden.has(w));
      for (const w of wins) addWindow(S, solid, glass, w);
      const g = wins.length && MB.openings.build(THREE, wins, 0, 0, 1e12);
      if (g) { addMesh(THREE, S, mats, new THREE.Mesh(g, sc.mats.flat), 'building'); g.dispose(); }
    }

    // the close level's own pieces of the box and its buildings (js/close-city.js, close-props.js,
    // close-structures.js): signs, awnings, ornament, lamps, hydrants, the curb. Layer 'detail'
    log('Signs, trim and street things close up');
    await pause();
    stats.detail = detail(THREE, S, mats, s, st, sc, list, one);
    if (s.furniture && MB.worksLive && MB.worksLive.plain) for (const b of list) {
      stop();
      if (!MB.worksLive.has(b)) continue;
      for (const y of await MB.worksLive.plain(b)) { // (a yard's racks, pumps, stands)
        const g = new THREE.BufferGeometry();
        for (const k of ['position', 'normal', 'color']) g.setAttribute(k, new THREE.BufferAttribute(y[k], 3));
        const m = new THREE.Mesh(g, sc.mats.flat), of = y.material.opacity < 1 ? { list: mats.list, of: () => ({ mat: glass, color: [1, 1, 1], vc: true, rep: null, lift: 0 }) } : mats;
        addMesh(THREE, S, of, m, 'object'); g.dispose();
      }
    }

    // how far the view goes: from the marker, past the box's farthest corner; street things less far
    const reach = one ? 6 : Math.max(...UP.corners(s.area).map((p) => Math.hypot(p[0] - st.x, p[1] - st.y))), beyond = Math.max(0, +s.beyond || 0), R1 = reach + beyond, R2 = reach + Math.min(beyond, THINGS);
    const sky = s.sky && s.sky !== 'none' ? V3.skyAt(s.sky in HOURS ? HOURS[s.sky] : HOURS.day) : null;
    if (!one || beyond) {
      log('Ground, streets and what stands on them');
      await pause();
      // the ground: the box, and under every building that sticks out of it
      const regions = one ? [] : [polyPlanes(UP.corners(s.area))];
      if (!one) for (const b of list) {
        const fp = footOf(b);
        if (fp.every((p) => UP.holds(s.area, p[0], p[1]))) continue;
        const xs = fp.map((p) => p[0]), ys = fp.map((p) => p[1]), x0 = Math.min(...xs) - 1, x1 = Math.max(...xs) + 1, y0 = Math.min(...ys) - 1, y1 = Math.max(...ys) + 1;
        regions.push(polyPlanes([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]));
      }
      const pit = cutter(pits);
      const within = (tri, area) => {
        const out = [];
        for (let i = 0; i < area.length; i++) {
          const p = inside(tri, area[i]);
          if (!p) continue;
          let got = [p];
          for (let j = 0; j < i; j++) got = got.flatMap((q) => without(q, area[j]));
          out.push(...got);
        }
        return pit.length ? away(out, pit) : out;
      };
      // the view: a round of ground about the marker, less what the box has
      const disc = polyPlanes(Array.from({ length: 48 }, (_, i) => [st.x + R1 * Math.cos((i * Math.PI) / 24), st.y + R1 * Math.sin((i * Math.PI) / 24)]));
      const round = (x, z, r) => Math.hypot(x - st.x, -z - st.y) <= r, outBox = (x, z) => one || !UP.holds(s.area, x, -z);
      const past = (tri, area, things) => {
        const x = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, z = (tri[0][2] + tri[1][2] + tri[2][2]) / 3;
        if (things && !round(x, z, R2)) return [];
        const p = things ? tri : inside(tri, disc);
        let got = p ? [p] : [];
        for (const a of area) got = got.flatMap((q) => without(q, a));
        return pit.length ? away(got, pit) : got;
      };
      // (the endless plane lies 1 cm under the ground: too little for a far camera to tell apart)
      const sink = (m, tri) => { if (m === sc.groups.flat) for (const v of tri) v[1] -= 0.12; };
      const boxOnly = regions.slice(0, 1), people = new Set(), cars = new Set();
      for (const q of MB.doc.list('objects')) { const a = MB.objects.asset(q); if (a && a.personDesign) people.add(q.id); else if (a && (a.vehicle || a.vehicleDesign || a.rideable)) cars.add(q.id); }
      const pos = new THREE.Vector3(), whole = (x, z) => UP.holds(s.area, x, -z);
      const water = mats.add({ rough: 0.08 }), wet = { list: mats.list, of: () => ({ mat: water, color: [0.02, 0.06, 0.07], vc: false, rep: null, lift: 0 }) };
      const size = new THREE.Box3(), ext = new THREE.Vector3();
      const view = (m, id, layer) => {
        if (id != null) {
          // (of the things put down by hand, only what shows from afar)
          if (people.has(id) || cars.has(id) || !s.furniture) return;
          const at = MB.doc.get('objects', id), g = m.geometry, n = ((g.index || g.getAttribute('position')).count / 3) * (m.isInstancedMesh ? m.count : 1);
          let top = m;
          while (top.parent && !(top.userData && top.userData.objId != null)) top = top.parent;
          if (!at || !outBox(at.x, -at.y) || !round(at.x, -at.y, R1) || n > 20000) return;
          size.setFromObject(top).getSize(ext);
          if (Math.max(ext.x, ext.y, ext.z) >= 6) addMesh(THREE, S, mats, m, 'view');
          return;
        }
        const things = layer === 'object';
        if (things && !s.furniture) return;
        if (m.isInstancedMesh) { addMesh(THREE, S, mats, m, 'view', { place: (x, z) => outBox(x, z) && round(x, z, things ? R2 : R1) }); return; }
        if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
        const bs = m.geometry.boundingSphere.clone().applyMatrix4(m.matrixWorld);
        if (Math.hypot(bs.center.x - st.x, -bs.center.z - st.y) > bs.radius + (things ? R2 : R1)) return;
        const keep = (tri) => { sink(m, tri); return past(tri, things ? boxOnly : regions, things); };
        if (layer !== 'water') { addMesh(THREE, S, mats, m, 'view', { keep }); return; }
        const plain = new THREE.Mesh(m.geometry, water3(THREE));
        plain.matrixWorld.copy(m.matrixWorld);
        addMesh(THREE, S, wet, plain, 'view', { keep });
      };
      for (const [gk, grp] of Object.entries(sc.groups)) {
        if (gk === 'buildings' || gk === 'windows' || gk === 'trees') continue;
        if (!grp || !grp.traverse) continue;
        if ((gk === 'furniture' || gk === 'fences') && !s.furniture && !s.vehicles) continue;
        stop();
        grp.updateMatrixWorld(true);
        const meshes = [];
        const walk = (m, obj) => {
          const u = m.userData || {}, id = u.objId != null ? u.objId : obj;
          if (u.lodAll || (u.lod === 'far' && !beyond) || (!m.visible && !u.lod) || /^close-/.test(m.name || '')) return;
          if (m.isMesh && !m.isSkinnedMesh) meshes.push([m, id]);
          for (const c of m.children) walk(c, id);
        };
        walk(grp, null);
        const layer = gk === 'ground' || gk === 'surfaces' || gk === 'roads' || gk === 'rail' || gk === 'flat' ? 'ground' : gk === 'water' ? 'water' : 'object';
        for (const [m, id] of meshes) {
          if (beyond && m.userData.lod !== 'near') view(m, id, layer);
          if (one || m.userData.lod === 'far') continue;
          if (id != null) {
            if (people.has(id) ? !s.people : cars.has(id) ? !s.vehicles : !s.furniture) continue;
            let top = m;
            while (top.parent && !(top.userData && top.userData.objId != null)) top = top.parent;
            top.getWorldPosition(pos);
            const at = MB.doc.get('objects', id);
            if (at ? UP.holds(s.area, at.x, at.y) : whole(pos.x, pos.z)) addMesh(THREE, S, mats, m, 'object');
            continue;
          }
          if (layer === 'object' && !s.furniture) continue;
          // (garden plants, corners or copies with an anchor: the close level's models stand for them)
          const planted = m.material === sc.mats.plant;
          if (m.isInstancedMesh) { addMesh(THREE, S, mats, m, layer, { place: whole, planted }); continue; }
          // (nothing of it near: not looked at corner by corner)
          if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
          const bs = m.geometry.boundingSphere.clone().applyMatrix4(m.matrixWorld), R = Math.hypot(s.area.w, s.area.d) / 2 + 80;
          if (Math.hypot(bs.center.x - s.area.x, -bs.center.z - s.area.y) > bs.radius + R) continue;
          const area = layer === 'object' ? boxOnly : regions, keep = (tri) => {
            for (const pl of [0, 2]) { const c = pl ? -s.area.y : s.area.x; if (tri.every((v) => v[pl] < c - R) || tri.every((v) => v[pl] > c + R)) return []; }
            sink(m, tri);
            return within(tri, area);
          };
          if (layer === 'water') {
            const plain = new THREE.Mesh(m.geometry, water3(THREE));
            plain.matrixWorld.copy(m.matrixWorld);
            addMesh(THREE, S, wet, plain, layer, { keep });
          } else addMesh(THREE, S, mats, m, layer, { keep, planted });
        }
        await pause();
      }
      if (s.trees && !one) {
        stats.plants = await plants(THREE, S, mats, s, sc);
        const lawn = await MB.closeup.lawn(sc.host, { x: st.x, y: st.y, gz: ground(st.x, st.y) }, LAWN);
        lawn.items = lawn.items.filter((it) => UP.holds(s.area, it.x, it.y));
        stats.tufts = await plants(THREE, S, mats, s, sc, { layer: 'plant', lawn, from: st, most: BLADES, took: () => {} });
      }
      if (beyond) {
        log('The view beyond');
        await pause();
        const mine = new Set(list.map((b) => b.id)), seen = new Map(), nearest = (b) => Math.min(...footOf(b).map((p) => Math.hypot(p[0] - st.x, p[1] - st.y)));
        for (const b of MB.doc.list('buildings')) { if (!footOf(b) || mine.has(b.id)) continue; const d = nearest(b); if (d < R1 * 0.95) seen.set(b.id, d); }
        const plainAt = (x, z) => !round(x, z, reach + NEXT + 20);
        for (const m of sc.groups.buildings.children) {
          if (!m.userData || !m.userData.ids || !m.geometry.getAttribute('bid')) continue;
          stop();
          // (next door to the box as the 3D view draws it close by, further on its far shapes)
          const near = m.userData.lod !== 'far', want = (id) => seen.has(id) && seen.get(id) < reach + NEXT === near;
          const ids = m.userData.ids, g = m.geometry, B = g.getAttribute('bid').array;
          if (!ids.some(want)) continue;
          walls('view', g.getAttribute('position').array, g.getAttribute('color').array, g.getAttribute('uv').array, [], (t) => !want(ids[Math.round(B[t] * 255) + Math.round(B[t + 1] * 255) * 256 + Math.round(B[t + 2] * 255) * 65536 - 1]), plainAt);
          await pause();
        }
        // (next door's signs, awnings and boxes, as plain as they are from a little way off)
        for (const [id, d] of seen) {
          const f = d < reach + NEXT && V3.nearParts(MB.doc.get('buildings', id)).fold;
          if (f) for (let t = 0; t + 8 < f.pos.length; t += 9) { const c = [0, 1, 2].map((k) => [...f.pos.slice(t + k * 3, t + k * 3 + 3), 0, 0, 0, 0, 0, ...f.col.slice(t + k * 3, t + k * 3 + 3)]); flat(c[0], c[1], c[2]); S.tri('view', far2, c[0], c[1], c[2]); }
        }
        for (const [id, d] of seen) for (const w of V3.buildingWins(id)) addWindow(S, solid, glass, w, { frame: d < reach + NEXT + 20 });
        if (s.trees) {
          sc.groups.trees.updateMatrixWorld(true);
          const copies = sc.groups.trees.children.filter((m) => m.isInstancedMesh), M4 = new THREE.Matrix4(), spots = new Map(), spot = (x, y) => Math.round(x) + ',' + Math.round(y), next = (x, z) => outBox(x, z) && round(x, z, Math.min(R1, reach + NEXT));
          // (the trees next to the box as those in it; the rest as the 3D view draws them from afar)
          for (const m of copies) if (m.userData.lod !== 'far') for (let k = 0; k < m.count; k++) { m.getMatrixAt(k, M4); M4.premultiply(m.matrixWorld); const e = M4.elements; if (next(e[12], e[14])) spots.set(spot(e[12], -e[14]), 0); }
          const by = (x, y) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = Math.round(x) + i + ',' + (Math.round(y) + j); if (spots.has(k)) return k; } return null; };
          if (spots.size) stats.viewTrees = await plants(THREE, S, mats, s, sc, { layer: 'view', from: st, most: LEAVES, pick: (it) => next(it.x, -it.y) && by(it.x, it.y) != null, took: (it) => spots.set(by(it.x, it.y), 1) });
          for (const m of copies) { const near = m.userData.lod !== 'far'; addMesh(THREE, S, mats, m, 'view', { place: (x, z) => outBox(x, z) && round(x, z, R1) && round(x, z, reach + NEXT) === near && !spots.get(spot(x, -z)) }); }
        }
        stats.view = seen.size;
      }
    }
    stop();
    if (s.reflect !== false) {
      // (the street's: the nearest spot in a road to the marker, else as near it as it can stand clear of
      // the walls; a dozen rooms, the nearest)
      const near = allBuildings().filter((b) => footOf(b).some((p) => Math.hypot(p[0] - st.x, p[1] - st.y) < 120)).map(footOf);
      const clear = (x, y) => Math.min(6, ...near.map((f) => (inPoly(f, x, y) ? 0 : Math.min(...f.map((p, i) => { const q = f[(i + 1) % f.length], dx = q[0] - p[0], dy = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] + dx * t - x, p[1] + dy * t - y); })))));
      let best = null;
      for (let r = 0; r <= 40; r += 4) for (let k = 0; k < (r ? 12 : 1); k++) { const x = st.x + r * Math.cos((k * Math.PI) / 6), y = st.y + r * Math.sin((k * Math.PI) / 6), v = clear(x, y) - r * 0.08; if (!best || v > best.v + 1e-9) best = { x, y, v }; }
      let road = null;
      for (const seg of MB.doc.list(MB.roads.SEGS)) {
        const geo = MB.roads.geo(seg);
        if (!geo || geo.poly.length < 2) continue;
        const n = MB.geom.nearestOnPoly(geo.poly, st.x, st.y);
        if (n.d < 40 && (!road || n.d < road.d) && clear(n.x, n.y) >= 2) road = n;
      }
      if (road) best = road;
      S.point(best.x, best.y, ground(best.x, best.y) + 2.2, pt3, 0);
      const own = probes.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)).splice(0);
      probes.push({ x: pt3[0], y: pt3[1], z: pt3[2], w: 4000, h: 2000, d: 4000, room: false }, ...own.slice(0, 12));
    }

    // the light: the sun as strong as the 3D view has it at that hour, the street's lamps once they are on
    let bake = null;
    if (lit) {
      const L = V3.skyAt(s.sky in HOURS ? HOURS[s.sky] : HOURS.day), up = L.sun[1], ease = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
      const h = Math.max(0, Math.min(1, (up + 0.02) / 0.62)), on = ease(0.2, 0.02, up);
      if (on > 0) for (const p of V3.lampSpots(st.x - R1, -st.y - R1, st.x + R1, -st.y + R1)) {
        if (p.dock || Math.hypot(p.x - st.x, -p.z - st.y) > R1) continue;
        // (its light on the ground right under it, times its height squared: updateLampPools)
        const e = on * 2.2 * p.e * Math.sqrt(8.6 / p.H) * p.H * p.H;
        S.point(p.x, -p.z, p.g + p.H - 0.15, pt3, 0);
        lamps.push(...pt3, e * p.k[0], e * p.k[1], e * p.k[2], p.H * 3.2, Math.cos(1.25), 0, -1, 0, 0.7, 0.03, 0);
      }
      bake = { mode: s.light, sun: S.turn(L.sun), sunE: s.light === 'full' ? h * (2 - h) * ease(-0.015, 0.06, up) : 0, skyK: up >= 0 ? 0.55 + 0.45 * ease(0, 0.6, up) : 0.08 + 0.47 * ease(-0.2, 0, up), sunCol: L.sunCol, zenith: L.zenith, horizon: L.horizon, night: L.night };
    }

    log('Putting it together');
    await pause();
    const bufs = [];
    let bytes = 0;
    const put = (a) => { const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength), pad = (4 - (b.length % 4)) % 4, at = bytes; bufs.push(b); if (pad) bufs.push(new Uint8Array(pad)); bytes += b.length + pad; return [at, b.length]; };
    const meshes = [];
    // (the ground under a wall's corners, for the grime at its foot; asked once a spot)
    const gndAt = new Map(), under = (w) => {
      const c = Math.cos((st.heading * Math.PI) / 180), q = Math.sin((st.heading * Math.PI) / 180), out = new Float32Array(w.n);
      for (let i = 0; i < w.n; i++) {
        const X = w.pos[i * 3], Z = w.pos[i * 3 + 2], x = st.x + X * c + Z * q, y = st.y - X * q + Z * c, k = Math.round(x * 4) + ',' + Math.round(y * 4);
        if (!gndAt.has(k)) gndAt.set(k, ground(x, y) - st.z);
        out[i] = gndAt.get(k);
      }
      return out;
    };
    let nTri = 0, nCorner = 0, nView = 0;
    for (const key of [...S.bags.keys()].sort()) {
      const B = S.bags.get(key), w = weld(B, mats.list[B.mat].double && (B.layer === 'building' || B.layer === 'object' || B.layer === 'view'));
      S.bags.delete(key);
      if (!w.i) continue;
      nTri += w.i / 3; nCorner += w.n; if (B.layer === 'view') nView += w.i / 3;
      meshes.push({ name: B.layer + ' ' + B.mat + ' ' + B.cell, layer: B.layer, mat: B.mat, cell: B.cell, n: w.n, i: w.i, pos: put(w.pos), nrm: put(w.nrm), col: put(w.col), uv: mats.list[B.mat].map != null || mats.list[B.mat].shader === 'surface' ? put(w.uv) : null, gnd: mats.list[B.mat].shader === 'wall' ? put(under(w)) : null, idx: put(w.idx) });
    }
    const windows = [...S.windows.keys()].sort().map((k) => { const w = S.windows.get(k); nTri += (w.d.length / WIN) * 2; if (w.layer === 'view') nView += (w.d.length / WIN) * 2; return { name: w.layer + ' windows ' + w.cell, layer: w.layer, cell: w.cell, n: w.d.length / WIN, data: put(new Float32Array(w.d)) }; });
    if (!meshes.length) throw new Error('There is nothing in the box to export');
    const solidsOut = solids.map((a, k) => {
      const f = new Float32Array(a.length), idx = new Uint32Array(a.length / 3);
      for (let i = 0; i < a.length; i += 3) { S.point(a[i], a[i + 1], a[i + 2], f, i); idx[i / 3] = i / 3 + [0, 1, -1][(i / 3) % 3]; }
      return { name: 'room solid ' + k, n: idx.length, i: idx.length, pos: put(f), idx: put(idx) };
    });
    const used = new Set(meshes.map((m) => m.mat)), materials = mats.list.filter((m) => used.has(m.id)), surf = materials.some((m) => m.shader === 'wall' || (LOOKS.includes(m.shader) && m.shader !== 'tree')) ? Object.fromEntries(Object.entries(V3.surfTextures()).map(([k, t]) => [k, mats.image(t.image, 'data', { flip: true })])) : null, texUsed = new Set([...materials.flatMap((m) => [m.map, m.normal]), ...Object.values(surf || {})].filter((t) => t != null)), textures = [];
    let texBytes = 0;
    for (const t of mats.textures) {
      if (!texUsed.has(t.id)) continue;
      const blob = await new Promise((r) => t.canvas.toBlob(r, 'image/png'));
      textures.push({ id: t.id, kind: t.kind, clampV: t.clampV, cutout: t.cutout, w: t.canvas.width, h: t.canvas.height, png: put(new Uint8Array(await blob.arrayBuffer())) });
      texBytes += t.canvas.width * t.canvas.height * 1.33; // (DXT5 with its smaller copies: a byte a pixel and a third)
      await pause();
    }
    if (bake) { bake.lamps = put(new Float32Array(lamps)); stats.lamps = lamps.length / LAMP; }
    const thumb = o.thumb ? put(new Uint8Array(await o.thumb.arrayBuffer())) : null;
    Object.assign(stats, { triangles: nTri, viewTriangles: nView, corners: nCorner, meshes: meshes.length, materials: materials.length, textures: textures.length, textureMB: +(texBytes / 1048576).toFixed(1) });
    const json = { version: VERSION, name: s.name, collision: !!s.collision, stand: st, meshes, solids: solidsOut, materials, textures, thumb, stats,
      sky: sky && { zenith: sky.zenith, horizon: sky.horizon, sunCol: sky.sunCol, sun: S.turn(sky.sun), night: sky.night },
      frame: [st.x, st.z, -st.y, Math.cos(((st.heading || 0) * Math.PI) / 180), Math.sin(((st.heading || 0) * Math.PI) / 180)], light: V3.skyAt(s.sky in HOURS ? HOURS[s.sky] : HOURS.day), sea: MB.terrain.exists() ? MB.terrain.seaLevel() : -1e5, surf, windows, probes, bake,
      haze: sky && beyond ? { from: reach + beyond * 0.12, to: R1 * 0.97, color: sky.horizon } : null };
    let head = new TextEncoder().encode(JSON.stringify(json));
    const pad = (4 - (head.length % 4)) % 4;
    if (pad) { const h = new Uint8Array(head.length + pad).fill(32); h.set(head); head = h; }
    const top = new Uint8Array(8);
    top.set([77, 66, 85, 80]); new DataView(top.buffer).setUint32(4, head.length, true);
    return { bytes: new Blob([top, head, ...bufs], { type: 'application/octet-stream' }), stats, json, ms: Math.round(performance.now() - t0) };
  };
  // which rows of the pattern sheet keep crisp edges close up: what its shader is told (view3d.js SHARP)
  const sheetSharp = (m) => { const sh = { uniforms: {}, vertexShader: '', fragmentShader: '' }; m.onBeforeCompile(sh); return sh.uniforms.uSharp.value; };
  let water3m = null;
  const water3 = (THREE) => water3m || (water3m = new THREE.MeshLambertMaterial());

  // ---- the close level's pieces -----------------------------------------------------------------------
  // Everything js/closeup.js would build round someone in the box, but once, for the box: what stands in it
  // or on one of its buildings (list). The finest ones only near the marker, as near as the editor has them.
  function detail(THREE, S, mats, s, st, sc, list, one) {
    const feet = list.map((b) => { const f = footOf(b), xs = f.map((p) => p[0]), ys = f.map((p) => p[1]); return { f, x0: Math.min(...xs) - 4, x1: Math.max(...xs) + 4, y0: Math.min(...ys) - 4, y1: Math.max(...ys) + 4 }; });
    const onOne = (x, y) => feet.some((q) => x > q.x0 && x < q.x1 && y > q.y0 && y < q.y1 && (inPoly(q.f, x, y) || MB.geom.nearestOnPoly([...q.f, q.f[0]], x, y).d < 4));
    const has = (x, y) => (!one && s.furniture && UP.holds(s.area, x, y)) || onOne(x, y), H = sc.host, few = (o) => has(o.x, o.y), was = S.tris;
    const all = (k) => (x, y, r) => H[k](x, y, r).filter(few), corners = [...UP.corners(s.area), ...feet.flatMap((q) => [[q.x0, q.y0], [q.x1, q.y1]])];
    const cx = s.area.x, cy = s.area.y, R = Math.max(...corners.map((p) => Math.hypot(p[0] - cx, p[1] - cy))) + 2;
    const mine = Object.assign({}, H, { cityNear: all('cityNear'), treesNear: s.trees && !one ? all('treesNear') : () => [], archesNear: all('archesNear'), aerialNear: (x, y, r) => { const a = H.aerialNear(x, y, r); return { towers: a.towers.filter(few), cabins: a.cabins.filter(few), cables: a.cables.filter((c) => c.pts.some((p) => has(p[0], p[1]))) }; } });
    const mat = sc.mats.flat, within = { keep: (t) => (has((t[0][0] + t[1][0] + t[2][0]) / 3, -(t[0][2] + t[1][2] + t[2][2]) / 3) ? [t] : []) };
    const add = (g, o) => { if (g) { addMesh(THREE, S, mats, new THREE.Mesh(g, mat), 'detail', o); g.dispose(); } };
    const CC = MB.closeCity, CP = MB.closeProps, box = Object.assign([-1e9, -1e9, 1e9, 1e9], { has });
    add(CC.build(THREE, mine, cx, cy, R, box));
    add(CC.build(THREE, mine, cx, cy, R, box, [st.x, st.y]));
    add(CC.buildHigh(THREE, mine, cx, cy, 0, 1e5));
    add(CP.build(THREE, mine, cx, cy, R, { cell: box, has }));
    if (!one && s.furniture) {
      add(CP.build(THREE, mine, cx, cy, R, { live: true }), within); // (rails, platforms, rice rows)
      for (const m of MB.closeStructures.build(THREE, mine, cx, cy, R)) { m.updateMatrixWorld(true); addMesh(THREE, S, mats, m, 'detail'); }
    }
    return S.tris - was;
  }

  // ---- trees and garden plants: the close level's models ---------------------------------------------
  // A leaf texture takes its plant's color: its own light and dark over its average, times the color
  // (js/closeup.js material). Kept at half that here, and the color doubled, so nothing is clipped.
  // o: past the box instead: {layer, pick(item), from {x, y}, most triangles, took(item)}
  // or the lawn's tufts: {layer, lawn (MB.closeup.lawn's)}
  async function plants(THREE, S, mats, s, sc, o = null) {
    const c = o && o.lawn ? o.lawn : await MB.closeup.cookbook(sc.host);
    let items = o && o.lawn ? c.items : c.items.filter((it) => (o ? o.pick(it) : UP.holds(s.area, it.x, it.y)));
    if (o) {
      const far = (it) => Math.hypot(it.x - o.from.x, it.y - o.from.y), size = (id) => c.models[id].reduce((n, p) => n + (p.geo.index || p.geo.getAttribute('position')).count / 3, 0);
      let left = o.most;
      items = items.sort((a, b) => far(a) - far(b) || a.x - b.x || a.y - b.y).filter((it) => (left -= size(it.id)) >= 0);
      items.forEach(o.took);
    }
    if (!items.length) return 0;
    const lin = (v) => Math.pow(v / 255, 2.2), srgb = (v) => Math.round(255 * Math.pow(Math.min(1, v), 1 / 2.2));
    const load = (n) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('could not load ' + n)); i.src = 'assets/nature/' + n; });
    const imgs = new Map(), get = async (n) => { if (!imgs.has(n)) imgs.set(n, await load(n)); return imgs.get(n); };
    const grey = (d) => {
      let sum = 0, n = 0;
      const lum = (i) => 0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]);
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] >= 128 && Math.min(d[i], d[i + 1], d[i + 2]) <= 235) (sum += lum(i)), n++;
      const mean = n ? Math.max(0.02, sum / n) : 0.2;
      for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = srgb((lum(i) / mean) * 0.5);
    };
    const made = new Map(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Z = new THREE.Vector3(), UPV = new THREE.Vector3(0, 1, 0);
    for (const id of new Set(items.map((i) => i.id))) {
      const parts = [];
      for (const p of c.models[id]) {
        let mat, k = 1;
        if (p.kind === 'plain' || !p.tex) mat = mats.add({ rough: 0.9 });
        else {
          const leaf = p.kind === 'tint', map = mats.image(await get(p.tex), 'color', { name: p.tex, tint: grey, cutout: leaf, max: 1024 });
          mat = mats.add({ shader: leaf ? 'leaf' : 'opaque', glow: leaf || !s.sky || s.sky === 'none' || s.sky === 'night' ? 0 : 0.08, map, normal: p.ntex && !leaf ? mats.image(await get(p.ntex), 'normal', { name: p.ntex, max: 1024 }) : null, rough: 0.9, double: leaf });
          k = 2;
        }
        parts.push({ geo: p.geo, mat, k });
      }
      made.set(id, parts);
    }
    for (const it of items) {
      M4.compose(V.set(it.x, it.z, -it.y), Q.setFromAxisAngle(UPV, it.rot), Z.set(it.sx, it.sy, it.sz));
      made.get(it.id).forEach((p, i) => {
        const m = new THREE.Mesh(p.geo), col = (it.colours[i] || [1, 1, 1]).map((v) => v * p.k);
        m.matrixWorld.copy(M4);
        addMesh(THREE, S, { list: mats.list, of: () => ({ mat: p.mat, color: col, vc: false, rep: null, lift: 0 }) }, m, o ? o.layer : 'plant');
      });
    }
    return items.length;
  }
})();
