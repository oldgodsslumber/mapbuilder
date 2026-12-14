// Imported 3D objects (assets/catalog.json + GLB files made by tools/asset_pipeline.py).
// MB.assets reads each GLB into plain triangle arrays (position + linear colour per corner), so
// the 3D view can merge copies straight into its own geometry like any other prop: no extra
// draw calls, the same flat-coloured look. An asset may stand in for a built-in prop kind
// (car, van, dumpster...); its "tint" palette colour takes the prop's own colour, so parked cars
// keep their variety.
(function () {
  const MB = (window.MB = window.MB || {});
  const A = (MB.assets = { list: [], ready: false, error: null });
  const byKind = new Map(); // prop kind -> [asset]

  // ---- GLB reading ----------------------------------------------------------------------------
  const COMP = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
  const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  const NORM = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };

  function parseGlb(buf) {
    const dv = new DataView(buf);
    if (dv.getUint32(0, true) !== 0x46546c67) throw new Error('not a GLB file');
    let off = 12, json = null, bin = null;
    while (off + 8 <= buf.byteLength) {
      const len = dv.getUint32(off, true), type = dv.getUint32(off + 4, true);
      if (type === 0x4e4f534a) json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, off + 8, len)));
      else if (type === 0x004e4942) bin = buf.slice(off + 8, off + 8 + len);
      off += 8 + len + ((4 - (len % 4)) % 4);
    }
    if (!json) throw new Error('GLB has no JSON chunk');
    return { json, bin };
  }

  // An accessor as an array of numbers (normalised integers become 0..1), item width w.
  function readAccessor(g, i) {
    const acc = g.json.accessors[i], w = WIDTH[acc.type], C = COMP[acc.componentType];
    const out = new Float32Array(acc.count * w);
    if (acc.bufferView == null) return { a: out, w };
    const bv = g.json.bufferViews[acc.bufferView];
    const base = (bv.byteOffset || 0) + (acc.byteOffset || 0), size = C.BYTES_PER_ELEMENT;
    const stride = bv.byteStride || size * w;
    const dv = new DataView(g.bin), get = {
      5120: (o) => dv.getInt8(o), 5121: (o) => dv.getUint8(o), 5122: (o) => dv.getInt16(o, true),
      5123: (o) => dv.getUint16(o, true), 5125: (o) => dv.getUint32(o, true), 5126: (o) => dv.getFloat32(o, true),
    }[acc.componentType];
    const n = acc.normalized ? NORM[acc.componentType] : 0;
    for (let k = 0; k < acc.count; k++) {
      for (let j = 0; j < w; j++) {
        const v = get(base + k * stride + j * size);
        out[k * w + j] = n ? Math.max(v / n, -1) : v;
      }
    }
    return { a: out, w };
  }

  // 4x4 column-major helpers for node transforms
  const ident = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  function mul(a, b) {
    const o = new Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
      o[c * 4 + r] = s;
    }
    return o;
  }
  function nodeMatrix(n) {
    if (n.matrix) return n.matrix.slice();
    const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [sx, sy, sz] = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0];
    return [
      (1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
      2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
      2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0,
      t[0], t[1], t[2], 1,
    ];
  }

  // Every triangle under the given nodes, in model space: {pos, col, uv} (9, 9 and 6 numbers per
  // triangle), and the image index of the first textured material met (or -1).
  function collect(g, roots, skip) {
    const pos = [], col = [], uv = [];
    let image = -1;
    const visit = (ni, parent) => {
      if (skip.has(ni)) return;
      const n = g.json.nodes[ni], m = mul(parent, nodeMatrix(n));
      if (n.mesh != null) {
        for (const pr of g.json.meshes[n.mesh].primitives) {
          if ((pr.mode != null && pr.mode !== 4) || pr.attributes.POSITION == null) continue;
          const P = readAccessor(g, pr.attributes.POSITION).a;
          const Cc = pr.attributes.COLOR_0 != null ? readAccessor(g, pr.attributes.COLOR_0) : null;
          const mat = pr.material != null ? g.json.materials[pr.material] : null;
          const f = (mat && mat.pbrMetallicRoughness && mat.pbrMetallicRoughness.baseColorFactor) || [1, 1, 1, 1];
          const idx = pr.indices != null ? readAccessor(g, pr.indices).a : null;
          const tex = mat && mat.pbrMetallicRoughness && mat.pbrMetallicRoughness.baseColorTexture;
          const T = tex && pr.attributes.TEXCOORD_0 != null ? readAccessor(g, pr.attributes.TEXCOORD_0).a : null;
          if (T && image < 0) image = g.json.textures[tex.index].source;
          const count = idx ? idx.length : P.length / 3;
          for (let i = 0; i < count; i++) {
            const v = idx ? idx[i] : i, x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
            pos.push(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]);
            if (Cc) col.push(Cc.a[v * Cc.w] * f[0], Cc.a[v * Cc.w + 1] * f[1], Cc.a[v * Cc.w + 2] * f[2]);
            else col.push(f[0], f[1], f[2]);
            if (T) uv.push(T[v * 2], T[v * 2 + 1]);
            else uv.push(0, 0);
          }
        }
      }
      for (const c of n.children || []) visit(c, m);
    };
    for (const r of roots) visit(r, ident());
    return { pos: new Float32Array(pos), col: new Float32Array(col), uv: new Float32Array(uv), image };
  }

  // A detail level: triangles, the tint flag per triangle, and its extent.
  function level(tris, tintKey) {
    const n = tris.pos.length / 9, tint = new Uint8Array(n);
    if (tintKey) {
      for (let t = 0; t < n; t++) {
        const c = t * 9;
        if (Math.abs(tris.col[c] - tintKey[0]) < 0.004 && Math.abs(tris.col[c + 1] - tintKey[1]) < 0.004 && Math.abs(tris.col[c + 2] - tintKey[2]) < 0.004) tint[t] = 1;
      }
    }
    return { pos: tris.pos, col: tris.col, uv: tris.uv, tint, count: n };
  }

  // The part nodes under the asset's root (not the map version), parents first: {name, parent,
  // t (translation from the parent's pivot), pos and uv in the part's own frame}.
  function partsOf(g, rootId, skip) {
    const out = [];
    const visit = (ni, parent) => {
      if (skip.has(ni)) return;
      const n = g.json.nodes[ni];
      if (n.mesh != null && ni !== rootId) {
        const one = collect(g, [ni], new Set(n.children || []));
        // collect() applies the node's own matrix: take its translation back off (part nodes are not turned)
        const t = n.translation || [0, 0, 0];
        for (let i = 0; i < one.pos.length; i += 3) { one.pos[i] -= t[0]; one.pos[i + 1] -= t[1]; one.pos[i + 2] -= t[2]; }
        out.push({ name: n.name, parent: parent, t: t.slice(), pos: one.pos, uv: one.uv });
      }
      for (const c of n.children || []) visit(c, n.mesh != null && ni !== rootId ? n.name : parent);
    };
    visit(rootId, null);
    return out;
  }
  // An image of the GLB as RGBA pixels: {w, h, d}.
  async function pixelsOf(g, im) {
    const bv = g.json.bufferViews[im.bufferView];
    const bmp = await createImageBitmap(new Blob([new Uint8Array(g.bin, bv.byteOffset || 0, bv.byteLength)], { type: im.mimeType || 'image/png' }));
    const cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(bmp.width, bmp.height) : Object.assign(document.createElement('canvas'), { width: bmp.width, height: bmp.height });
    const cx = cv.getContext('2d', { willReadFrequently: true });
    cx.drawImage(bmp, 0, 0);
    return { w: bmp.width, h: bmp.height, d: cx.getImageData(0, 0, bmp.width, bmp.height).data };
  }
  // Per triangle: 1 where the mask's red says body paint, 2 for the second paint, else 0 (the
  // corners and the middle vote).
  function paintFlags(uv, n, m) {
    const out = new Uint8Array(n);
    const at = (u, v, ch) => {
      const x = Math.min(m.w - 1, Math.max(0, Math.floor(u * m.w))), y = Math.min(m.h - 1, Math.max(0, Math.floor(v * m.h)));
      return m.d[(y * m.w + x) * 4 + ch];
    };
    for (let t = 0; t < n; t++) {
      const o = t * 6, cu = (uv[o] + uv[o + 2] + uv[o + 4]) / 3, cv = (uv[o + 1] + uv[o + 3] + uv[o + 5]) / 3;
      let r = 0, gr = 0;
      for (const [u, v] of [[cu, cv], [uv[o], uv[o + 1]], [uv[o + 2], uv[o + 3]], [uv[o + 4], uv[o + 5]]]) { r += at(u, v, 0) > 127; gr += at(u, v, 1) > 127; }
      out[t] = r >= 2 ? 1 : gr >= 2 ? 2 : 0;
    }
    return out;
  }
  const toS = (x) => { x = Math.max(0, Math.min(1, x)); return Math.round(255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055)); };
  const linHex = (c) => '#' + c.map((v) => toS(v).toString(16).padStart(2, '0')).join('');
  const toLin = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  // The colour multiplier for a painted asset's paint triangles: chosen colour over the texture's mean (linear).
  A.paintK = function (a, hex) {
    if (!a || !a.paintMean || !hex || !/^#[0-9a-f]{6}$/i.test(hex)) return null;
    return [0, 1, 2].map((k) => toLin(parseInt(hex.slice(1 + k * 2, 3 + k * 2), 16) / 255) / Math.max(1e-3, a.paintMean[k]));
  };

  // A rideable asset's close-up version in a pose: {pos, uv, paint, count} in model space.
  // pose: {steer, fold, stand, lean (degrees), spinF, spinR (radians)}; missing = the rest pose.
  function rotAxis(ax, ang) {
    const l = Math.hypot(ax[0], ax[1], ax[2]) || 1, x = ax[0] / l, y = ax[1] / l, z = ax[2] / l, c = Math.cos(ang), s = Math.sin(ang), t = 1 - c;
    return [t * x * x + c, t * x * y + s * z, t * x * z - s * y, 0, t * x * y - s * z, t * y * y + c, t * y * z + s * x, 0, t * x * z + s * y, t * y * z - s * x, t * z * z + c, 0, 0, 0, 0, 1];
  }
  const tr = (t) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, t[0], t[1], t[2], 1];
  A.partMatrices = function (a, pose) {
    pose = pose || {};
    const P = a.ride.parts, deg = Math.PI / 180, world = new Map();
    const turn = {
      steer: P.steer ? [P.steer.axis, (pose.steer || 0) * deg] : null, fold: P.fold ? [P.fold.axis, (pose.fold || 0) * deg] : null,
      stand: P.stand ? [P.stand.axis, (pose.stand || 0) * deg] : null,
      wheel_f: P.wheelF ? [P.wheelF.axis, pose.spinF || 0] : null, wheel_r: P.wheelR ? [P.wheelR.axis, pose.spinR || 0] : null,
    };
    const root = rotAxis((a.ride.lean && a.ride.lean.axis) || [0, 0, 1], (pose.lean || 0) * deg);
    for (const pt of a.parts) {
      let m = mul(pt.parent ? world.get(pt.parent) : root, tr(pt.t));
      const r = turn[pt.name];
      if (r && r[1]) m = mul(m, rotAxis(r[0], r[1]));
      world.set(pt.name, m);
    }
    return world;
  };
  A.posed = function (a, pose) {
    if (!a || !a.rideable) return null;
    const world = A.partMatrices(a, pose);
    let n = 0;
    for (const pt of a.parts) n += pt.pos.length;
    const pos = new Float32Array(n), uv = new Float32Array((n / 3) * 2), paint = new Uint8Array(n / 9);
    let o = 0, ou = 0, ot = 0;
    for (const pt of a.parts) {
      const m = world.get(pt.name), P = pt.pos;
      for (let i = 0; i < P.length; i += 3) {
        const x = P[i], y = P[i + 1], z = P[i + 2];
        pos[o++] = m[0] * x + m[4] * y + m[8] * z + m[12];
        pos[o++] = m[1] * x + m[5] * y + m[9] * z + m[13];
        pos[o++] = m[2] * x + m[6] * y + m[10] * z + m[14];
      }
      uv.set(pt.uv, ou);
      ou += pt.uv.length;
      if (pt.paint) paint.set(pt.paint, ot);
      ot += P.length / 9;
    }
    return { pos, uv, paint, count: n / 9 };
  };
  // The poses a placed rideable asset is drawn in: parked on its stand, or folded as well.
  A.parkedPose = (a, folded) => {
    const pk = (a && a.ride && a.ride.parked) || {};
    const fold = folded && a.ride.parts.fold ? a.ride.parts.fold.foldedDeg : 0;
    return { steer: folded ? 0 : pk.steerDeg || 0, stand: pk.standDeg || 0, lean: pk.leanDeg || 0, fold };
  };

  async function build(entry, buf) {
    const g = parseGlb(buf), J = g.json;
    const scene = J.scenes[J.scene || 0];
    const lodIds = new Set();
    for (const n of J.nodes) for (const id of (n.extensions && n.extensions.MSFT_lod && n.extensions.MSFT_lod.ids) || []) lodIds.add(id);
    const ex = (J.extras && J.extras.mapbuilder) ? J.extras : {};
    const tintKey = ex.palette && ex.tint != null ? ex.palette[ex.tint] : null;
    const top = collect(g, scene.nodes, lodIds);
    const lods = [level(top, tintKey)];
    for (const id of lodIds) lods.push(level(collect(g, [id], new Set()), tintKey));
    // a textured asset keeps its image (as an ImageBitmap: the 3D view makes the texture)
    let image = null;
    if (top.image >= 0) {
      const im = J.images[top.image], bv = J.bufferViews[im.bufferView];
      const blob = new Blob([new Uint8Array(g.bin, bv.byteOffset || 0, bv.byteLength)], { type: im.mimeType || 'image/png' });
      image = await createImageBitmap(blob);
    }
    // a rideable asset (tools/scooter_import.py): its moving parts, its ride settings and the mask
    // of its painted areas, so it can be posed (parked, folded, ridden) and repainted
    const ride = entry.rideable && ex.ride ? ex.ride : null;
    let parts = null, mask = null;
    if (ride) parts = partsOf(g, scene.nodes[0], lodIds);
    if (ex.maskTexture != null && J.images[ex.maskTexture]) {
      try { mask = await pixelsOf(g, J.images[ex.maskTexture]); } catch (e) { mask = null; }
    }
    if (mask) {
      for (const L of lods) L.paint = paintFlags(L.uv, L.count, mask);
      if (parts) for (const pt of parts) pt.paint = paintFlags(pt.uv, pt.pos.length / 9, mask);
    }
    // extent from the close-up version: y from 0 up, centred on x and z
    const p = lods[0].pos;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < p.length; i += 3) {
      x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]);
      y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]);
      z0 = Math.min(z0, p[i + 2]); z1 = Math.max(z1, p[i + 2]);
    }
    return {
      id: entry.id, name: entry.name || entry.id, replaces: entry.replaces || [], weight: entry.weight || 1,
      lods, image, textured: !!image, w: x1 - x0, h: y1 - y0, len: z1 - z0, base: y0, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2,
      file: entry.file, stamp: entry.stamp || 0,
      rideable: !!(ride && parts && parts.length), ride, parts,
      paintable: !!mask && !!(ride && ride.paint && ride.paint.mean), paintMean: ride && ride.paint ? ride.paint.mean : null,
      paint: ride && ride.paint && ride.paint.mean ? linHex(ride.paint.mean) : undefined,
    };
  }

  // ---- catalogue -------------------------------------------------------------------------------
  A.load = async function () {
    A.list = [];
    byKind.clear();
    A.error = null;
    try {
      const r = await fetch('assets/catalog.json', { cache: 'no-store' });
      if (!r.ok) throw new Error(r.status === 404 ? '' : 'catalog.json: ' + r.status);
      const cat = await r.json();
      for (const e of cat.assets || []) {
        if (e.enabled === false || !e.file) continue;
        try {
          const res = await fetch(e.file + (e.stamp ? '?v=' + e.stamp : ''));
          if (!res.ok) throw new Error(res.status);
          const a = await build(e, await res.arrayBuffer());
          A.list.push(a);
          for (const k of a.replaces) {
            if (!byKind.has(k)) byKind.set(k, []);
            byKind.get(k).push(a);
          }
        } catch (err) {
          console.warn('Map Builder: could not load asset ' + e.id + ' (' + (err.message || err) + ')');
        }
      }
    } catch (err) {
      if (err.message) {
        A.error = err.message;
        console.warn('Map Builder: assets: ' + err.message);
      }
    }
    A.ready = true;
    if (MB.view3d && MB.view3d.redrawProps) MB.view3d.redrawProps();
    if (MB.view && MB.view.request) MB.view.request();
    if (MB.ui && MB.ui.refresh) MB.ui.refresh();
    return A.list;
  };

  A.get = (id) => A.list.find((a) => a.id === id) || null;
  A.has = (kind) => byKind.has(kind);
  A.forKind = (kind) => byKind.get(kind) || [];

  // Pick one of the assets standing in for a prop kind, steadily for the same seed.
  A.pick = function (kind, seed) {
    const list = byKind.get(kind);
    if (!list || !list.length) return null;
    if (list.length === 1) return list[0];
    let tot = 0;
    for (const a of list) tot += a.weight;
    let h = Math.imul((seed | 0) ^ 0x9e3779b9, 0x85ebca6b) >>> 0;
    h = (h ^ (h >>> 13)) >>> 0;
    let r = (h / 4294967296) * tot;
    for (const a of list) if ((r -= a.weight) < 0) return a;
    return list[list.length - 1];
  };

  // Add a copy of an asset to a view3d Geo: standing at (x, y, z) in 3D-view space, its front
  // (model +z) turned by ang the way Geo.box turns, scaled by s, tint faces painted tint (linear rgb).
  A.addTo = function (geo, a, o) {
    const L = a.lods[Math.min(o.lod || 0, a.lods.length - 1)];
    const cs = Math.cos(o.ang || 0), sn = Math.sin(o.ang || 0), s = o.s || 1;
    const P = L.pos, C = L.col;
    for (let t = 0; t < L.count; t++) {
      const pts = [];
      for (let k = 0; k < 3; k++) {
        const i = t * 9 + k * 3, x = (P[i] - a.cx) * s, y = (P[i + 1] - a.base) * s, z = (P[i + 2] - a.cz) * s;
        pts.push([o.x + x * cs - z * sn, o.y + y, o.z + x * sn + z * cs]);
      }
      const k = L.tint[t] && o.tint ? o.tint : [C[t * 9], C[t * 9 + 1], C[t * 9 + 2]];
      geo.tri(pts[0], pts[1], pts[2], k);
    }
    return L.count;
  };

  // A copy for a textured mesh: positions and UVs pushed onto plain arrays (pos 9, uv 6 per triangle).
  // o.tris: triangles to use instead of a detail level ({pos, uv, paint, count}, e.g. A.posed);
  // o.paintK: the colour multiplier for paint triangles (A.paintK). out.col, when given, gets a
  // colour per corner (white, or paintK on the paint).
  A.addTextured = function (out, a, o) {
    const L = o.tris || a.lods[Math.min(o.lod || 0, a.lods.length - 1)];
    const cs = Math.cos(o.ang || 0), sn = Math.sin(o.ang || 0), s = o.s || 1, P = L.pos;
    for (let i = 0; i < P.length; i += 3) {
      const x = (P[i] - a.cx) * s, y = (P[i + 1] - a.base) * s, z = (P[i + 2] - a.cz) * s;
      out.pos.push(o.x + x * cs - z * sn, o.y + y, o.z + x * sn + z * cs);
    }
    for (let i = 0; i < L.uv.length; i++) out.uv.push(L.uv[i]);
    if (out.col) {
      const K = o.paintK, flags = L.paint;
      for (let t = 0; t < L.count; t++) {
        const c = K && flags && flags[t] === 1 ? K : null;
        for (let k = 0; k < 3; k++) c ? out.col.push(c[0], c[1], c[2]) : out.col.push(1, 1, 1);
      }
    }
    return L.count;
  };
  // Assets for the Objects tool: everything in the catalogue (stand-ins can be placed too).
  A.placeable = () => A.list.slice().sort((p, q) => (p.replaces.length ? 1 : 0) - (q.replaces.length ? 1 : 0) || p.name.localeCompare(q.name));

  if (typeof fetch === 'function') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => A.load());
    else A.load();
  }
})();
