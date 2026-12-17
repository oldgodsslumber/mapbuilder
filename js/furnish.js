// The furniture catalog (FURNITURE_GUIDE.md): families of modular pieces, each a skeleton with
// slots of options, real dimensions, rules, styles and palettes, built at two levels of detail
// (L0 close, L1 room) by one builder, in materials from js/furnish-materials.js.
//   F.family(def)            register a family
//   F.defaults(fid, style)   the default spec (first option of each slot, mid dimensions)
//   F.roll(fid, seed, style) a random valid spec
//   F.problems(spec)         the rules it breaks ([] when it is valid)
//   F.build(spec, lod)       { mesh (a full meshkit Mesh, map space, front toward -y), meta }
//   F.three(THREE, spec, lod, renderer)  a THREE.Mesh (browser)
// meta: { seats: [{p, facing, h}], surfaces: [{rect: [x0, y0, x1, y1], z}], collide: [{min, max}],
//         clearance: {front, back, side}, probes: [{name, x, y, range} | {name, part, from, range}] }
// Pure geometry apart from F.three: tests/furniture-check.mjs runs it in Node.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB || (G.MB = {});
  const K = MB.meshkit;
  const { Mesh, lin, add, sub, scl, cross, dot, unit, rbox, revolve, tube, torus, sweepPath, circle, rrect, arcPath } = K;
  const F = (MB.furnish = { families: {}, list: [] });

  // ---- the registry ---------------------------------------------------------------------------
  F.family = (def) => { F.families[def.id] = def; F.list.push(def.id); return def; };
  const mulberry = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  F.rng = mulberry;
  // the options a slot may take under a style (a style's name, or a constraint object of the
  // same shape: { slot: [options], dim: [min, max] }, as the checker uses to force an option)
  const styleOf = (def, style) => (!style ? null : typeof style === 'object' ? style : def.styles && def.styles[style]);
  const allowed = (def, slot, style) => {
    const st = styleOf(def, style);
    return st && st[slot] ? def.slots[slot].filter((o) => st[slot].includes(o)) : def.slots[slot];
  };
  const dimRange = (def, d, style, spec) => {
    const st = styleOf(def, style);
    let r = typeof def.dims[d] === 'function' ? def.dims[d](spec) : def.dims[d];
    if (st && st[d]) r = [Math.max(r[0], st[d][0]), Math.min(r[1], st[d][1])];
    return r;
  };
  F.defaults = (fid, style) => {
    const def = F.families[fid], s = { family: fid, style: typeof style === 'string' ? style : null, seed: 1 };
    // each slot the first option the rules allow with the slots before it
    for (const k in def.slots) {
      const opts = allowed(def, k, style);
      s[k] = opts.find((o) => { s[k] = o; return !(def.rules ? def.rules(s, k) : []).length; }) || opts[0];
    }
    if (def.fix) def.fix(s);
    for (const d in def.dims) { const r = dimRange(def, d, style, s); s[d] = +((r[0] + r[1]) / 2).toFixed(3); }
    s.colors = def.palette ? def.palette(s, () => 0) : {};
    return s;
  };
  F.problems = (s) => {
    const def = F.families[s.family];
    const out = [];
    for (const k in def.slots) if (!def.slots[k].includes(s[k])) out.push(`${k}: no option ${s[k]}`);
    for (const d in def.dims) { const r = dimRange(def, d, null, s); if (!(s[d] >= r[0] - 1e-6 && s[d] <= r[1] + 1e-6)) out.push(`${d} ${s[d]} outside ${r}`); }
    return out.concat(def.rules ? def.rules(s) : []);
  };
  // A roll: each slot in turn from what the style allows and the rules leave, then the dimensions in
  // their ranges, then the colours. Tries again (a new draw) if the result breaks a rule.
  F.roll = (fid, seed, style) => {
    const def = F.families[fid], rnd = mulberry((seed * 2654435761) ^ 0x9e3779b9);
    for (let attempt = 0; attempt < 60; attempt++) {
      const s = { family: fid, style: typeof style === 'string' ? style : null, seed };
      for (const k in def.slots) {
        const opts = allowed(def, k, style).filter((o) => { s[k] = o; return !(def.rules ? def.rules(s, k) : []).length; });
        const pool = opts.length ? opts : allowed(def, k, style);
        s[k] = pool[Math.floor(rnd() * pool.length)];
      }
      if (def.fix) def.fix(s);
      for (const d in def.dims) { const r = dimRange(def, d, style, s); s[d] = +(r[0] + rnd() * (r[1] - r[0])).toFixed(3); }
      s.colors = def.palette ? def.palette(s, rnd) : {};
      if (!F.problems(s).length) return s;
    }
    return F.defaults(fid, style);
  };
  F.build = (spec, lod = 0) => {
    const def = F.families[spec.family];
    const m = new Mesh({ full: true });
    const meta = def.build(spec, lod, m) || {};
    meta.details = def.details ? def.details(spec).filter(Boolean) : [];
    // collision boxes: the piece's outline in bands split at meta.collideSplit (heights), so a
    // walker is stopped by what is there and not by the air over a seat
    if (!meta.collide) {
      const cuts = [-Infinity, ...(meta.collideSplit || []), Infinity], boxes = cuts.slice(0, -1).map(() => null);
      for (let i = 0; i < m.pos.length; i += 3) {
        const x = m.pos[i], y = -m.pos[i + 2], z = m.pos[i + 1];
        const b = cuts.findIndex((c, j) => z >= c && z <= cuts[j + 1]);
        const B = boxes[b] || (boxes[b] = { min: [x, y, z], max: [x, y, z] });
        const p = [x, y, z];
        for (let k = 0; k < 3; k++) { if (p[k] < B.min[k]) B.min[k] = p[k]; if (p[k] > B.max[k]) B.max[k] = p[k]; }
      }
      meta.collide = boxes.filter(Boolean);
    }
    return { mesh: m, meta };
  };

  // ---- palettes -------------------------------------------------------------------------------
  const STAIN = { natural: 0xc79a62, honey: 0xb57d3e, walnut: 0x6b4428, espresso: 0x3a2618, ebony: 0x2a1c14, maple: 0xe0c08a, cherry: 0x9a4a2c, hinoki: 0xe8cf9e, whiteoak: 0xd2b48a, red: 0x8c2a20, black: 0x1e1c1a };
  const SPECIES_STAIN = { oak: ['natural', 'honey', 'whiteoak', 'espresso', 'black'], walnut: ['walnut'], maple: ['maple', 'honey'], cherry: ['cherry'], pine: ['natural', 'honey'], beech: ['natural', 'espresso', 'black', 'red'], hinoki: ['hinoki'] };
  const METAL = { chrome: [0xe8eaec], 'powder': [0x26272a, 0xe8e6e0, 0xa82a26, 0x2a7a78, 0xc8962a, 0x6f7275, 0x2f5a3a], 'black-steel': [0x2e2f31], brass: [0xc9a14a] };
  const COVER = { vinyl: [0xa81e22, 0x2a9a96, 0x1c1c1e, 0xe6dcc4, 0x2f6a3c, 0x5e1e1c, 0x9ad0b8, 0xe0b02a, 0x7a2a5a], fabric: [0x6a6c70, 0x2a3550, 0xb88a30, 0x8a3e26, 0x5a6034, 0x4a2e3c], leather: [0x9a6236, 0x5a3622, 0x1e1a18, 0x6e2a20] };
  F.STAIN = STAIN; F.METAL = METAL; F.COVER = COVER;
  const pick = (a, r) => a[Math.floor(r() * a.length) % a.length];

  // ---- shapes for furniture ---------------------------------------------------------------------
  // A slab: an outline (convex, counter-clockwise, [[u, v], ...] in the frame's u, v) thick from w0 to
  // w1 along the frame's w, every edge rounded by r (nE steps a quarter), the top face (at w1) shaped
  // by top(u, v) (a saddle's dish, a cushion's crown; 0 for flat), in rings toward the middle (nT).
  // fr: { o, u, v, w } (map vectors). Closed: one solid.
  function slab(m, fr, outline, w0, w1, r, k, o = {}) {
    const nE = o.nE || 3, nT = o.nT || 4, top = o.top || (() => 0);
    const L = outline.length;
    r = Math.min(r, (w1 - w0) * 0.49);
    // outward normals at the outline's corners
    const N2 = outline.map((p, i) => {
      const a = outline[(i - 1 + L) % L], b = outline[(i + 1) % L];
      const e1 = unit([p[0] - a[0], p[1] - a[1], 0]), e2 = unit([b[0] - p[0], b[1] - p[1], 0]);
      return unit([e1[1] + e2[1], -(e1[0] + e2[0]), 0]);
    });
    const inner = outline.map((p, i) => [p[0] - N2[i][0] * r, p[1] - N2[i][1] * r]);
    const P = (u, v, w) => add(add(add(fr.o, fr.u, u), fr.v, v), fr.w, w);
    const Nv = (nu, nv, nw) => unit(add(add(scl(fr.u, nu), scl(fr.v, nv)), scl(fr.w, nw)));
    // the rings round the edge: bottom arc (-90..0 degrees about w0 + r), top arc (0..90 about w1 - r)
    const rings = [];
    // a square edge (r 0): just the bottom and top of the side wall
    if (r <= 1e-9) rings.push({ a: 0, wc: w0, lift: 0 }, { a: 0, wc: w1, lift: 1 });
    else for (let j = 0; j <= nE; j++) { const a = -Math.PI / 2 + (j / nE) * (Math.PI / 2); rings.push({ a, wc: w0 + r }); }
    if (r > 1e-9) for (let j = 0; j <= nE; j++) { const a = (j / nE) * (Math.PI / 2); rings.push({ a, wc: w1 - r }); }
    const ringPt = (R, i) => {
      const c = Math.cos(R.a), s = Math.sin(R.a);
      const u = inner[i][0] + N2[i][0] * r * c, v = inner[i][1] + N2[i][1] * r * c;
      const w = R.wc + r * s + (R.lift != null ? top(u, v) * R.lift : R.wc > w0 + r + 1e-9 || R.a > 0 ? top(u, v) * Math.max(0, s) : 0);
      return [P(u, v, w), Nv(N2[i][0] * c, N2[i][1] * c, s)];
    };
    const R = rings.map((rg) => inner.map((_, i) => ringPt(rg, i)));
    for (let j = 0; j + 1 < R.length; j++) {
      for (let i = 0; i < L; i++) {
        const i1 = (i + 1) % L, A = R[j][i], B = R[j][i1], C = R[j + 1][i1], D = R[j + 1][i];
        if (Math.hypot(...sub(A[0], D[0])) < 1e-9 && Math.hypot(...sub(B[0], C[0])) < 1e-9) continue;
        const fn = unit(add(add(A[1], B[1]), add(C[1], D[1])));
        m.tri(A[0], B[0], C[0], fn, k, A[1], B[1], C[1]);
        m.tri(A[0], C[0], D[0], fn, k, A[1], C[1], D[1]);
      }
    }
    // the top: rings of the inner outline shrinking to the middle, lifted by top()
    const cu = inner.reduce((a, p) => a + p[0], 0) / L, cv = inner.reduce((a, p) => a + p[1], 0) / L;
    const eps = 0.004;
    const tp = (u, v) => {
      const h = top(u, v), hu = (top(u + eps, v) - top(u - eps, v)) / (2 * eps), hv = (top(u, v + eps) - top(u, v - eps)) / (2 * eps);
      return [P(u, v, w1 + h), Nv(-hu, -hv, 1)];
    };
    const TR = [];
    for (let t = 0; t <= nT; t++) {
      const f = 1 - t / nT;
      TR.push(t === nT ? null : inner.map((p) => (t === 0 && r > 1e-9 ? R[R.length - 1][inner.indexOf(p)] : tp(cu + (p[0] - cu) * f, cv + (p[1] - cv) * f))));
    }
    const mid = tp(cu, cv);
    for (let t = 0; t < nT; t++) for (let i = 0; i < L; i++) {
      const i1 = (i + 1) % L;
      if (t === nT - 1) { m.tri(TR[t][i][0], TR[t][i1][0], mid[0], Nv(0, 0, 1), k, TR[t][i][1], TR[t][i1][1], mid[1]); continue; }
      const A = TR[t][i], B = TR[t][i1], C = TR[t + 1][i1], D = TR[t + 1][i];
      m.tri(A[0], B[0], C[0], Nv(0, 0, 1), k, A[1], B[1], C[1]);
      m.tri(A[0], C[0], D[0], Nv(0, 0, 1), k, A[1], C[1], D[1]);
    }
    // the bottom: a fan to the middle
    const bm = P(cu, cv, w0), bn = Nv(0, 0, -1);
    for (let i = 0; i < L; i++) m.tri(bm, R[0][(i + 1) % L][0], R[0][i][0], bn, k);
  }
  F.slab = slab;
  // an outline moved in by d along its corners' normals (out for d < 0), as slab() rounds its edge
  function offsetIn(outline, d) {
    const L = outline.length;
    return outline.map((p, i) => {
      const a = outline[(i - 1 + L) % L], b = outline[(i + 1) % L];
      const e1 = unit([p[0] - a[0], p[1] - a[1], 0]), e2 = unit([b[0] - p[0], b[1] - p[1], 0]);
      const n = unit([e1[1] + e2[1], -(e1[0] + e2[0]), 0]);
      return [p[0] - n[0] * d, p[1] - n[1] * d];
    });
  }
  F.offsetIn = offsetIn;
  const XY = (o) => ({ o, u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] });
  // a turned or tapered leg from a (foot) to b (top): round (n sides, a profile of [t 0..1, radius]) or
  // square (a rounded square section tapering from ra to rb)
  function leg(m, a, b, ra, rb, k, o = {}) {
    if (o.square) {
      const d = unit(sub(b, a)), side = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
      const L = Math.hypot(...sub(b, a)), path = L > 0.3 ? [a, scl(add(a, b), 0.5), b] : [a, b];
      sweepPath(m, path, rrect(1, 1, o.round || 0.25, o.nc != null ? o.nc : 2), k, side, { smooth: false, scale: path.length > 2 ? [ra, (ra + rb) / 2, rb] : [ra, rb] });
      return;
    }
    const L = Math.hypot(...sub(b, a)), prof = (o.prof || [[0, 1], [1, rb / ra]]).map(([t, f]) => [t * L, f * ra]);
    revolve(m, a, sub(b, a), prof, o.n || 12, k);
  }
  // a glide (or a metal cap) under a leg's foot: a short disc on the floor, h high
  function glide(m, c, r, h, k, n) {
    revolve(m, [c[0], c[1], 0], [0, 0, 1], [[0, r * 0.88], [h * 0.35, r], [h, r * 0.92]], n, k);
  }

  // ---- three.js (browser) ------------------------------------------------------------------------
  let envTex = null;
  // The interiors' reflection: a pale room with bright panels overhead and a window, pre-filtered.
  F.envMap = (THREE, renderer) => {
    if (envTex || !renderer) return envTex;
    const sc = new THREE.Scene();
    sc.add(new THREE.Mesh(new THREE.BoxGeometry(12, 4, 12), new THREE.MeshBasicMaterial({ color: 0x8c8a86, side: THREE.BackSide })));
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshBasicMaterial({ color: 0x4a4440 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -1.99; sc.add(floor);
    for (const [x, z] of [[-2.5, -2.5], [2.5, -2.5], [-2.5, 2.5], [2.5, 2.5], [0, 0]]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.5), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 6, 5.6) }));
      p.rotation.x = Math.PI / 2; p.position.set(x, 1.98, z); sc.add(p);
    }
    const win = new THREE.Mesh(new THREE.PlaneGeometry(8, 2.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.7, 3.1) }));
    win.position.set(0, 0.2, -5.98); sc.add(win);
    const pm = new THREE.PMREMGenerator(renderer);
    envTex = pm.fromScene(sc, 0.03).texture;
    pm.dispose();
    return envTex;
  };
  const matCache = new Map();
  F.material = (THREE, id, renderer) => {
    if (matCache.has(id)) return matCache.get(id);
    const M = MB.furnishMaterials.lib[id], cv = MB.furnishMaterials.canvases(id), f = M.finish;
    const tex = (c, srgb) => {
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(1 / M.size, 1 / M.size);
      t.anisotropy = 8;
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true, map: tex(cv.color, true), roughness: f.rough != null ? f.rough : 0.6, metalness: f.metal || 0,
      envMap: F.envMap(THREE, renderer), envMapIntensity: f.env != null ? f.env : 0.3,
    });
    if (f.normal) { mat.normalMap = tex(cv.normal, false); mat.normalScale = new THREE.Vector2(1, 1); }
    if (f.glass) { mat.transparent = true; mat.opacity = f.opacity || 0.25; mat.depthWrite = false; mat.side = THREE.DoubleSide; }
    if (f.lit) { mat.emissive = new THREE.Color(1, 1, 1); mat.emissiveMap = mat.map; mat.emissiveIntensity = f.lit; }
    matCache.set(id, mat);
    return mat;
  };
  // A built spec as a THREE.Mesh: one geometry, a group per material.
  F.three = (THREE, spec, lod = 0, renderer = null) => {
    const { mesh: m, meta } = F.build(spec, lod);
    const n = m.count, order = [...new Set(m.mats)];
    const pos = new Float32Array(n * 9), nrm = new Float32Array(n * 9), col = new Float32Array(n * 9), uv = new Float32Array(n * 6);
    let o = 0;
    const groups = [];
    for (const id of order) {
      const start = o;
      for (let t = 0; t < n; t++) {
        if (m.mats[t] !== id) continue;
        pos.set(m.pos.slice(t * 9, t * 9 + 9), o * 9);
        nrm.set(m.nrm.slice(t * 9, t * 9 + 9), o * 9);
        col.set(m.col.slice(t * 9, t * 9 + 9), o * 9);
        uv.set(m.uv.slice(t * 6, t * 6 + 6), o * 6);
        o++;
      }
      groups.push([start, o - start, id]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    groups.forEach(([s, c], i) => g.addGroup(s * 3, c * 3, i));
    const mesh = new THREE.Mesh(g, groups.map(([, , id]) => F.material(THREE, id, renderer)));
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData = { spec, meta, tris: n };
    return mesh;
  };

  // ==== 6.2 Chairs and stools ==================================================================
  // Skeleton: the seat (its top at seatH in the middle, seatW across, seatD deep; round for stools),
  // the leg sockets under its corners (or the pedestal under its middle), the back's posts at its
  // back edge rising to backH over the seat, leaned back by rake; arms from front posts to the back.
  // Front toward -y.
  const HEIGHT = { low: [0.43, 0.48], counter: [0.61, 0.66], bar: [0.74, 0.79] };
  const METALS = ['chrome', 'powder', 'black-steel'];
  F.family({
    id: 'chair', name: 'Chairs and stools', kind: 'seat',
    budget: { l0: 3000, l1: 400 },
    // combinations the rules must refuse (the checker tries each on the defaults)
    bad: [{ kind: 'side-chair', height: 'bar' }, { legs: 'pedestal', frame: 'wood' }, { kind: 'stool', height: 'bar', footrest: 'none' }, { back: 'spindle', frame: 'chrome' }, { seat: 'padded-round', cover: 'none' }, { kind: 'armchair', arms: 'none' }, { legs: 'three', frame: 'chrome' }],
    slots: {
      kind: ['stool', 'side-chair', 'armchair'],
      height: ['low', 'counter', 'bar'],
      frame: ['wood', 'chrome', 'powder', 'black-steel'],
      legs: ['four-straight', 'four-splayed', 'pedestal', 'sled', 'three'],
      seat: ['flat-wood', 'saddle', 'padded-round', 'padded-square', 'rattan'],
      back: ['none', 'low', 'ladder', 'spindle', 'solid', 'upholstered'],
      cover: ['none', 'vinyl', 'fabric', 'leather'],
      footrest: ['none', 'ring', 'rungs', 'bar'],
      arms: ['none', 'wood', 'padded'],
      feet: ['glides', 'felt', 'caps'],
      species: ['oak', 'beech', 'walnut', 'maple', 'cherry', 'pine', 'hinoki'],
      piping: ['yes', 'no'],
    },
    dims: {
      seatH: (s) => HEIGHT[s.height] || HEIGHT.low,
      seatW: (s) => (s.kind === 'stool' ? [0.34, 0.42] : [0.42, 0.48]),
      seatD: (s) => (s.kind === 'stool' ? [0.34, 0.42] : [0.40, 0.45]),
      backH: (s) => (s.back === 'low' ? [0.16, 0.24] : s.kind === 'stool' ? [0.26, 0.36] : [0.36, 0.46]),
      rake: [4, 11],
    },
    // a combination that doesn't exist (k: only the rules about slots chosen so far, while rolling)
    rules(s) {
      const out = [], metal = METALS.includes(s.frame), padded = /padded/.test(s.seat) || s.back === 'upholstered' || s.arms === 'padded';
      const def = (k) => s[k] !== undefined;
      const stool = s.kind === 'stool';
      if (def('height') && !stool && s.height !== 'low') out.push('chairs are table height');
      if (def('legs') && s.legs === 'pedestal' && (!stool || !metal)) out.push('a swivel pedestal is a metal stool');
      if (def('legs') && s.legs === 'sled' && !metal) out.push('a sled base is metal tube');
      if (def('seat') && s.legs === 'sled' && stool && s.seat !== 'padded-square') out.push('a sled stool has a square seat');
      if (def('legs') && s.kind === 'armchair' && !/^four/.test(s.legs)) out.push('an armchair\'s arms stand on its front legs');
      if (def('legs') && s.legs === 'three' && (!stool || s.frame !== 'wood')) out.push('three legs: a wood stool');
      if (def('seat') && s.seat === 'rattan' && (stool || s.frame !== 'wood')) out.push('a rattan seat is on a wood chair');
      if (def('seat') && s.seat === 'saddle' && s.frame !== 'wood' && def('frame')) out.push('a saddle seat is carved wood on wood');
      if (def('seat') && s.seat === 'padded-round' && !stool) out.push('a round cushion is a stool\'s');
      if (def('seat') && s.seat === 'padded-square' && stool && s.legs === 'pedestal') out.push('a pedestal stool has a round seat');
      if (def('seat') && /wood|saddle/.test(s.seat) && s.legs === 'pedestal') out.push('a swivel stool has a padded seat');
      if (def('back')) {
        if (!stool && (s.back === 'none' || s.back === 'low')) out.push('a chair has a back');
        if (s.back === 'spindle' && s.frame !== 'wood') out.push('a spindle back is wood');
        if (s.back === 'solid' && stool) out.push('a stool has no panel back');
        if (s.back === 'low' && s.legs === 'three') out.push('a three-legged stool has no back');
        if (s.back !== 'none' && s.legs === 'three') out.push('a three-legged stool has no back');
        if (stool && s.back !== 'none' && s.height === 'low') out.push('a low stool has no back');
      }
      if (def('cover')) {
        if (padded && s.cover === 'none') out.push('padding has a cover');
        if (!padded && s.cover !== 'none') out.push('no padding, no cover');
      }
      if (def('footrest')) {
        if (stool && s.height !== 'low' && s.footrest === 'none') out.push('a tall stool has a footrest');
        if (s.footrest === 'ring' && (!(metal || s.legs === 'pedestal') || s.legs === 'sled' || s.legs === 'three' || s.height === 'low')) out.push('a footrest ring is on a tall metal stool');
        if (s.footrest === 'rungs' && (s.legs === 'pedestal' || s.legs === 'sled')) out.push('rungs join legs');
        if (s.footrest === 'bar' && (!stool || s.height === 'low' || !/^four/.test(s.legs))) out.push('a footrest bar is across a tall stool\'s front legs');
        if (s.footrest !== 'none' && s.legs === 'sled' ) out.push('a sled base has no footrest');
      }
      if (def('arms')) {
        if (s.kind === 'armchair' && s.arms === 'none') out.push('an armchair has arms');
        if (s.kind !== 'armchair' && s.arms !== 'none') out.push('only an armchair has arms');
      }
      if (def('feet')) {
        if ((s.legs === 'pedestal' || s.legs === 'sled') && s.feet !== 'glides') out.push('a pedestal or sled sits on its own glides');
        if (s.feet === 'felt' && metal && s.legs !== 'four-straight' && s.legs !== 'four-splayed') out.push('felt pads go on legs');
      }
      if (def('species') && s.frame !== 'wood' && !/wood|saddle/.test(s.seat) && s.species !== 'oak') out.push('no wood, no species (oak as a placeholder)');
      if (def('piping') && !/padded/.test(s.seat) && s.piping === 'yes') out.push('piping is on a seat cushion');
      return out;
    },
    fix(s) { /* nothing derived */ },
    styles: {
      diner: { kind: ['stool'], height: ['counter'], frame: ['chrome'], legs: ['pedestal'], seat: ['padded-round'], cover: ['vinyl'], back: ['none', 'low'], footrest: ['ring'], piping: ['yes'] },
      ramen: { kind: ['stool'], height: ['counter'], frame: ['chrome', 'powder'], legs: ['four-straight', 'pedestal'], seat: ['padded-round'], cover: ['vinyl'], back: ['none'], footrest: ['ring', 'rungs'] },
      bar: { kind: ['stool'], height: ['bar'], frame: ['wood', 'black-steel'], legs: ['four-splayed', 'four-straight'], seat: ['saddle', 'flat-wood', 'padded-round'], back: ['none', 'low', 'ladder', 'spindle'], footrest: ['ring', 'rungs'] },
      izakaya: { kind: ['stool'], height: ['low'], frame: ['wood'], legs: ['four-straight', 'four-splayed'], seat: ['flat-wood'], back: ['none'], footrest: ['rungs', 'none'], species: ['hinoki', 'maple', 'pine', 'beech'] },
      cafe: { kind: ['side-chair'], frame: ['wood', 'black-steel'], legs: ['four-splayed', 'four-straight'], seat: ['flat-wood', 'rattan', 'padded-square'], back: ['ladder', 'spindle', 'solid'] },
      dining: { kind: ['side-chair', 'armchair'], frame: ['wood'], legs: ['four-straight'], seat: ['flat-wood', 'padded-square'], back: ['ladder', 'spindle', 'solid', 'upholstered'] },
      fastfood: { kind: ['side-chair'], frame: ['powder', 'chrome'], legs: ['four-straight', 'sled'], seat: ['flat-wood', 'padded-square'], back: ['solid', 'upholstered', 'ladder'], cover: ['none', 'vinyl'] },
      office: { kind: ['side-chair', 'armchair'], frame: ['powder', 'chrome', 'black-steel'], legs: ['sled', 'four-straight'], seat: ['padded-square'], back: ['upholstered'], cover: ['fabric', 'vinyl'] },
    },
    palette(s, r) {
      const st = SPECIES_STAIN[s.species] || ['natural'];
      const metalK = s.frame === 'wood' ? null : pick(METAL[s.frame] || METAL.powder, r);
      return {
        wood: STAIN[pick(st, r)],
        metal: metalK != null ? metalK : 0x2e2f31,
        cover: s.cover !== 'none' ? pick(COVER[s.cover], r) : 0x888888,
        glide: s.feet === 'felt' ? 0x5a5650 : s.feet === 'caps' ? 0xb8bcc0 : 0x1e1e20,
      };
    },
    details(s) {
      const tall = s.height !== 'low';
      return ['seat', s.legs === 'pedestal' ? 'pedestal' : s.legs === 'sled' ? 'runner' : s.kind === 'stool' || s.back === 'none' ? 'leg' : 'back.post', s.legs === 'pedestal' ? 'base' : s.legs === 'sled' ? 'runner.shoe' : 'glide',
        s.footrest !== 'none' && 'footrest', s.back !== 'none' && 'back', s.arms !== 'none' && 'arm',
        s.piping === 'yes' && 'piping', s.legs === 'pedestal' && 'swivel', s.kind !== 'stool' && s.frame === 'wood' && 'apron',
        tall && s.legs === 'pedestal' && s.footrest === 'ring' && 'footrest.spoke', s.frame === 'chrome' && s.seat === 'padded-round' && 'seat.band'];
    },
    build: buildChair,
  });

  function buildChair(s, lod, m) {
    const hi = lod === 0, stool = s.kind === 'stool', metal = METALS.includes(s.frame);
    const kWood = lin(s.colors.wood), kMetal = lin(s.colors.metal), kCover = lin(s.colors.cover), kGlide = lin(s.colors.glide);
    const frameMat = s.frame === 'wood' ? s.species : s.frame === 'chrome' ? 'chrome' : s.frame === 'powder' ? 'powder' : 'iron';
    const kFrame = s.frame === 'wood' ? kWood : kMetal;
    const coverMat = s.cover === 'none' ? 'vinyl' : s.cover;
    const nR = hi ? 20 : 8, nT = hi ? 12 : 5;
    const W = s.seatW, D = s.seatD, roundSeat = stool && s.seat !== 'padded-square';
    const R = W / 2;
    // a polygon of n sides round radius r, circumscribed at L1 so its outline keeps L0's
    const ring = (r, n) => (hi ? r : r / Math.cos(Math.PI / n));
    const top = s.seatH;
    // the seat's thickness and its underside
    const padded = /padded/.test(s.seat);
    const tSeat = padded ? 0.085 : s.seat === 'saddle' ? 0.05 : s.seat === 'rattan' ? 0.04 : stool ? 0.038 : 0.032;
    const crown = padded ? 0.012 : 0, dish = s.seat === 'saddle' ? 0.016 : 0;
    // top(u, v): the seat top relative to the flat top at its edge (crown up, a saddle dished)
    const seatTop = padded ? (u, v) => crown * Math.max(0, 1 - (u * u) / (R * R) - (v * v) / ((D / 2) * (D / 2))) : dish ? (u, v) => {
      const q = Math.max(0, 1 - Math.pow(u / (R * 0.95), 2) - Math.pow((v - D * 0.06) / (D * 0.5), 2));
      return -dish * q + 0.008 * Math.max(0, -u * u / (0.04 * 0.04) + 1) * (v < 0 ? Math.min(1, -v / (D * 0.3)) : 0); // the pommel ridge at the front
    } : () => 0;
    const sitY = dish ? D * 0.06 : 0; // where you sit: the dish's lowest point, or the middle
    const edgeTop = top - (padded ? crown : 0) + (dish ? dish : 0) - (s.seat === 'rattan' ? 0.002 : 0); // the top face's level at the edge (the sit point is at seatH; a cane panel stands 2 mm proud)
    const under = edgeTop - tSeat; // the seat's underside
    const outline = roundSeat ? circle(ring(R, 12), hi ? 24 : 12) : rrect(W / 2, D / 2, padded ? 0.05 : stool ? 0.03 : 0.05, hi ? 4 : 2).map(([x, y]) => [x * (y < 0 ? 1 : 0.94), y]);
    // ---- the seat
    if (padded) {
      const base = 0.018;
      if (hi) m.as('seat', 'plyedge', () => slab(m, XY([0, 0, 0]), outline, under, under + base, 0.003, kWood, { nE: 1, nT: 1 }));
      m.as(hi ? 'seat.cushion' : 'seat', coverMat, () => slab(m, XY([0, 0, 0]), outline, hi ? under + base : under, edgeTop, hi ? 0.028 : 0, kCover, { nE: hi ? 3 : 1, nT: hi ? 4 : 1, top: seatTop }));
      if (hi && s.piping === 'yes') {
        // piping along the cushion's top seam: on its rounded edge halfway round, half sunk in
        const rc = 0.028, inset = rc * (1 - Math.SQRT1_2) - 0.0015;
        m.as('piping.top', coverMat, () => sweepPath(m, offsetIn(outline, inset).map(([x, y]) => [x, y, edgeTop - rc * (1 - Math.SQRT1_2) + 0.0005]), circle(0.0045, 6), kCover, [0, 0, 1], { closed: true }), { joint: true });
      }
      if (s.frame === 'chrome' && roundSeat && hi) {
        // the diner stool's chrome band round the cushion's foot
        // round the seat pan's edge, from just under it to the cushion's foot
        m.as('seat.band', 'chrome', () => sweepPath(m, offsetIn(outline, -0.0035).map(([x, y]) => [x, y, under + 0.012]), rrect(0.0145, 0.004, 0.003, 1), kMetal, [0, 0, 1], { closed: true }), { joint: true });
      }
    } else if (s.seat === 'rattan') {
      // a wooden frame round a woven cane panel
      const fw = 0.04;
      m.as('seat', s.species, () => slab(m, XY([0, 0, 0]), outline, under, edgeTop, hi ? 0.008 : 0, kWood, { nE: hi ? 2 : 1, nT: 1 }));
      if (hi) m.as('seat.cane', 'rattan', () => slab(m, XY([0, 0, 0]), outline.map(([x, y]) => [x * (1 - fw / R), y * (1 - fw / (D / 2))]), edgeTop - 0.012, edgeTop + 0.002, 0.003, lin(0xd8b880), { nE: 1, nT: 1 }), { joint: true });
    } else {
      K.wood(m, [1, 0, 0], () => m.as('seat', s.species, () => slab(m, XY([0, 0, 0]), outline, under, edgeTop, hi ? (dish ? 0.014 : 0.008) : 0, kWood, { nE: hi ? 3 : 1, nT: hi ? 6 : 1, top: seatTop })));
    }
    // ---- legs
    const legR = metal ? (s.frame === 'black-steel' ? 0.011 : 0.0125) : stool ? 0.019 : 0.018;
    const glH = hi ? 0.009 : 0; // the glide's height under each leg (L1 has none: its legs reach the floor)
    const feetAt = [];
    const kLegMat = frameMat;
    const sockets = [];
    if (s.legs === 'four-straight' || s.legs === 'four-splayed' || s.legs === 'three') {
      const n = s.legs === 'three' ? 3 : 4;
      const splay = s.legs === 'four-straight' ? 0 : Math.tan(((stool ? 7 : 4) * Math.PI) / 180) * under;
      for (let i = 0; i < n; i++) {
        let tx, ty;
        if (n === 3) { const a = Math.PI / 2 + (i / 3) * Math.PI * 2; tx = Math.cos(a) * R * 0.62; ty = Math.sin(a) * R * 0.62; }
        else if (roundSeat) { const a = Math.PI / 4 + (i / 4) * Math.PI * 2; tx = Math.cos(a) * R * 0.66; ty = Math.sin(a) * R * 0.66; }
        else if (!stool && i >= 2 && s.back !== 'none') { tx = (i % 2 ? 1 : -1) * ((W / 2) * 0.94 - 0.017 - 0.008); ty = D / 2 + 0.017 - 0.003; }
        else { tx = (i % 2 ? 1 : -1) * (W / 2 - legR - 0.012) * (i < 2 ? 1 : 0.94); ty = (i < 2 ? -1 : 1) * (D / 2 - legR - 0.012); }
        const l = Math.hypot(tx, ty) || 1;
        const fx = tx + (tx / l) * splay, fy = ty + (ty / l) * splay;
        // (a leaning leg's end tips: at L1, with no glide, lift its foot so the low edge meets the floor)
        const lean = Math.atan2(Math.hypot(fx - tx, fy - ty), under), lift = hi ? glH : legR * Math.sin(lean);
        sockets.push({ top: [tx, ty, under], foot: [fx, fy, lift], back: ty > 0 });
      }
      // a chair's back legs run on up as the back's posts (drawn with the back); the rest stop under the seat
      sockets.forEach((sk, i) => {
        if (!stool && sk.back && s.back !== 'none') return;
        const a = sk.foot, b = add(sk.top, [0, 0, 0.004]);
        m.as('leg.' + i, kLegMat, () => K.wood(m, sub(b, a), () => {
          if (metal) leg(m, a, b, legR, legR, kFrame, { n: hi ? 12 : 5, square: s.frame === 'black-steel', round: 0.2, nc: hi ? 1 : 0 });
          else if (stool) leg(m, a, b, legR * 0.82, legR, kFrame, { n: hi ? 14 : 6, prof: hi ? [[0, 0.82], [0.55, 0.95], [0.6, 1.05], [0.64, 0.95], [0.97, 1], [1, 1]] : [[0, 0.82], [1, 1]] });
          else leg(m, a, b, legR * 0.72, legR, kFrame, { square: true, round: 0.22, nc: hi ? 1 : 0 });
        }), { joint: true });
        feetAt.push({ c: a, r: legR });
      });
    } else if (s.legs === 'pedestal') {
      // the disc base on its rubber ring, the column, the gas-lift collar, the swivel plate
      const baseR = Math.max(0.19, R * 1.0), colR = 0.026;
      if (hi) m.as('base.ring', 'rubber', () => revolve(m, [0, 0, 0], [0, 0, 1], [[0, baseR - 0.008], [0.005, baseR - 0.004]], nR, kGlide), {});
      m.as('base', kLegMat, () => revolve(m, [0, 0, hi ? 0.005 : 0], [0, 0, 1], hi ? [[0, baseR], [0.006, baseR + 0.002], [0.016, baseR - 0.004], [0.03, baseR * 0.45], [0.04, colR + 0.012], [0.046, colR + 0.012]] : [[0, ring(baseR + 0.002, nR)], [0.02, ring(baseR, nR)], [0.046, colR + 0.01]], nR, kFrame), { joint: true });
      const colTop = under - 0.03;
      m.as('pedestal', kLegMat, () => revolve(m, [0, 0, 0.045], [0, 0, 1], [[0, colR], [colTop - 0.11 - 0.045, colR], [colTop - 0.1 - 0.045, colR * 0.72], [colTop - 0.045 + 0.002, colR * 0.72]], hi ? 16 : 6, kFrame), { joint: true });
      if (hi) m.as('pedestal.collar', 'rubber', () => revolve(m, [0, 0, colTop - 0.115], [0, 0, 1], [[0, colR * 0.72 - 0.001], [0, colR + 0.002], [0.012, colR + 0.004], [0.02, colR + 0.002], [0.02, colR * 0.72 - 0.001], [0, colR * 0.72 - 0.001]], 16, kGlide, [false, false]), { joint: true });
      m.as('swivel', 'powder', () => revolve(m, [0, 0, colTop], [0, 0, 1], [[0, colR * 0.9], [0.018, 0.07], [0.03, ring(0.09, 8)]], hi ? 16 : 8, lin(0x2a2b2d)), { joint: true });
      if (s.footrest === 'ring') {
        const fz = s.seatH - (s.height === 'bar' ? 0.46 : 0.41), fR = Math.max(0.17, R * 0.95); // fz: the ring's top
        m.as('footrest', kLegMat, () => torus(m, [0, 0, fz - 0.011], [0, 0, 1], ring(fR, 8), 0.011, hi ? 24 : 8, hi ? 6 : 4, kFrame), { joint: true });
        for (let i = 0; i < (hi ? 4 : 3); i++) {
          const a = (i / (hi ? 4 : 3)) * Math.PI * 2 + Math.PI / 4;
          m.as('footrest.spoke.' + i, kLegMat, () => tube(m, [Math.cos(a) * (colR - 0.004), Math.sin(a) * (colR - 0.004), fz - 0.011], [Math.cos(a) * (fR + 0.004), Math.sin(a) * (fR + 0.004), fz - 0.011], 0.0075, hi ? 8 : 3, kFrame), { joint: true });
        }
      }
    } else if (s.legs === 'sled') {
      // a bent tube each side: up the front, under the seat, down the back, back along the floor
      const xs = W / 2 - 0.03, r0 = 0.0115, bend = 0.04, zf = r0 + (hi ? 0.002 : 0); // (L1 has no shoes: the runner sits on the floor)
      for (const sx of [-1, 1]) {
        const x = sx * xs, y0 = -D / 2 + 0.03, y1 = D / 2 - 0.02, z1 = under - r0;
        const pts = [];
        const corner = (c, a0, a1, axU, axV) => { for (const p of arcPath(c, axU, axV, bend, a0, a1, hi ? 5 : 1)) pts.push(p); };
        corner([x, y0 + bend, zf + bend], -Math.PI / 2, -Math.PI, [0, 1, 0], [0, 0, 1]);
        corner([x, y0 + bend, z1 - bend], Math.PI, Math.PI / 2, [0, 1, 0], [0, 0, 1]);
        corner([x, y1 - bend, z1 - bend], Math.PI / 2, 0, [0, 1, 0], [0, 0, 1]);
        corner([x, y1 - bend, zf + bend], 0, -Math.PI / 2, [0, 1, 0], [0, 0, 1]);
        const clean = pts.filter((p, i) => i === 0 || Math.hypot(...sub(p, pts[i - 1])) > 1e-6);
        if (Math.hypot(...sub(clean[0], clean[clean.length - 1])) < 1e-6) clean.pop();
        m.as('runner.' + (sx > 0 ? 1 : 0), kLegMat, () => sweepPath(m, clean, hi ? circle(r0, 10) : rrect(r0, r0, 0, 0), kFrame, [1, 0, 0], { closed: true }), { joint: true });
        // the shoes under the runner
        if (hi) for (const y of [y0 + bend + 0.02, y1 - bend - 0.02]) m.as('runner.shoe', 'rubber', () => rbox(m, [x, y, 0.0035], [1, 0, 0], 0.009, [0, 1, 0], 0.02, [0, 0, 1], 0.0035, 0.0015, kGlide), { joint: true });
      }
      // cross tubes under the seat
      for (const y of [-D / 2 + 0.07, D / 2 - 0.07]) m.as('runner.cross', kLegMat, () => tube(m, [-xs, y, under - 0.0115], [xs, y, under - 0.0115], 0.009, hi ? 8 : 3, kFrame), { joint: true });
    }
    // glides under the legs' feet
    if (hi) for (const f of feetAt) m.as('glide', s.feet === 'caps' ? 'chrome' : s.feet === 'felt' ? 'felt' : 'plastic', () => glide(m, f.c, f.r * (metal ? 1.15 : 0.92), glH + 0.002, kGlide, hi ? 12 : 5), {});
    // ---- the back
    const backTop = edgeTop + s.backH, rk = (s.rake * Math.PI) / 180;
    const postR = metal ? legR : stool ? 0.017 : 0.017;
    let posts = [];
    if (s.back !== 'none') {
      const yb = roundSeat ? Math.min(R * 0.9, Math.max(R * 0.78, sitY + 0.1 + (s.back === 'upholstered' ? 0.045 : postR + 0.005))) : D / 2 - postR; // (clear of where you sit)
      const xb = roundSeat ? R * 0.55 : W / 2 * 0.94 - postR - 0.012;
      const lean = (z) => (z - edgeTop) * Math.tan(rk);
      posts = [-1, 1].map((sx) => {
        const legSock = !stool ? sockets.find((k) => k.back && Math.sign(k.top[0]) === sx) : null;
        const foot = legSock ? legSock.foot : null;
        const x = legSock ? legSock.top[0] : sx * xb, y = legSock ? legSock.top[1] : yb;
        const pTop = [x, y + lean(backTop), backTop];
        return { sx, x, y, foot, pTop, seat: [x, y, legSock ? under : edgeTop + seatTop(x, y) - 0.006] }; // (into the seat where it stands: a dished seat is lower inside)
      });
      posts.forEach((p, i) => m.as('back.post.' + i, kLegMat, () => K.wood(m, [0, 0, 1], () => {
        const path = p.foot ? [p.foot, [p.x, p.y, under], [p.x, p.y + 0.002, edgeTop], p.pTop] : [p.seat, p.pTop];
        if (metal) sweepPath(m, path, s.frame === 'black-steel' ? rrect(postR, postR, postR * 0.2, hi ? 1 : 0) : circle(ring(postR, 4), hi ? 12 : 4), kFrame, [1, 0, 0], { smooth: s.frame !== 'black-steel' });
        else sweepPath(m, path, rrect(postR, postR, postR * 0.25, hi ? 2 : 0), kFrame, [1, 0, 0], { smooth: false, scale: p.foot ? [0.75, 1, 1, 0.9] : [1, 0.9] });
      }), { joint: true }));
      if (posts[0].foot) feetAt.push({ c: posts[0].foot, r: postR }, { c: posts[1].foot, r: postR });
      if (hi) for (const p of posts) if (p.foot) m.as('glide', s.feet === 'caps' ? 'chrome' : s.feet === 'felt' ? 'felt' : 'plastic', () => glide(m, p.foot, postR * (metal ? 1.15 : 0.92), glH + 0.002, kGlide, hi ? 12 : 5), {});
      // what spans the posts: a curve bowed back by `bow`, from post to post, at height z
      const span = (z, bow, n) => {
        const a = posts[0], b = posts[1], y0 = a.y + lean(z);
        return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, x = a.x + (b.x - a.x) * t; return [x, y0 + bow * Math.sin(t * Math.PI), z]; });
      };
      const bow = roundSeat ? 0.035 : 0.022, nS = hi ? 10 : 2;
      const backMat = s.frame === 'wood' || s.back === 'solid' || s.back === 'ladder' ? s.species : frameMat;
      const kBack = backMat === frameMat ? kFrame : kWood;
      const slat = (name, z, h, t, ext = 0.006) => m.as(name, backMat, () => K.wood(m, [1, 0, 0], () => {
        const path = span(z, bow, nS).map((p, i, A) => (i === 0 ? add(p, [-ext, 0, 0]) : i === A.length - 1 ? add(p, [ext, 0, 0]) : p));
        sweepPath(m, path, rrect(t, h, Math.min(t, h) * 0.45, hi ? 2 : 0), kBack, [0, 1, 0], { smooth: false });
      }), { joint: true });
      if (s.back === 'ladder') {
        const n = stool ? 2 : 3;
        for (let i = 0; i < n; i++) slat('back.slat.' + i, backTop - 0.035 - i * ((s.backH - 0.1) / Math.max(1, n - 0.5)), 0.028, 0.009);
      } else if (s.back === 'low') {
        slat('back.band', backTop - 0.04, 0.04, 0.008);
      } else if (s.back === 'spindle' || s.back === 'solid' || s.back === 'upholstered') {
        slat('back.rail', backTop - 0.03, 0.03, 0.013);
        if (s.back === 'spindle') {
          const n = hi ? 5 : 2, zr = backTop - 0.06;
          const path0 = span(zr, bow, n + 1), pathB = span(edgeTop, bow * 0.6, n + 1);
          for (let i = 1; i <= n; i++) {
            const ax = pathB[i][0], ay = Math.min(pathB[i][1], (roundSeat ? Math.sqrt(Math.max(0, R * R - ax ** 2)) : D / 2) - 0.02);
            const a = [ax, ay, edgeTop + seatTop(ax, ay) - 0.004];
            const b = add(path0[i], [0, 0, 0.004]);
            m.as('back.spindle.' + i, s.species, () => K.wood(m, sub(b, a), () => leg(m, a, b, 0.0085, 0.0085, kFrame, { n: hi ? 10 : 5, prof: hi ? [[0, 0.8], [0.35, 1.15], [0.7, 0.9], [1, 0.75]] : [[0, 1], [1, 1]] })), { joint: true });
          }
        }
        if (s.back === 'solid') slat('back.panel', backTop - 0.06 - (s.backH * 0.45) / 2 + 0.01, (s.backH * 0.45) / 2, 0.007, -0.004); // (its ends stop inside the posts, clear of the rail's end faces)
        if (s.back === 'upholstered') {
          // a padded back between the posts: a cushion on the rail, square to the lean
          const zc = edgeTop + 0.12 + (backTop - 0.06 - edgeTop - 0.12) / 2, hz = (backTop - 0.06 - edgeTop - 0.12) / 2 + 0.03;
          const yc = posts[0].y + lean(zc) - 0.01, hx = Math.abs(posts[1].x - posts[0].x) / 2 - postR * 0.2;
          const fr = { o: [0, yc, zc], u: [1, 0, 0], v: unit([0, Math.sin(rk), Math.cos(rk)]), w: unit([0, -Math.cos(rk), Math.sin(rk)]) };
          m.as('back.cushion', coverMat, () => slab(m, fr, rrect(hx, hz, 0.04, hi ? 4 : 0), -0.012, 0.03, hi ? 0.016 : 0, kCover, { nE: hi ? 3 : 1, nT: hi ? 3 : 1, top: (u, v) => 0.008 * Math.max(0, 1 - (u * u) / (hx * hx) - (v * v) / (hz * hz)) }), { joint: true });
        }
      }
    }
    // ---- a chair's apron (rails under the seat between its legs) and arms
    if (!stool && s.frame === 'wood') {
      const legsXY = sockets.map((k) => k.top);
      const pairs = [[0, 1], [2, 3], [0, 2], [1, 3]];
      pairs.forEach(([i, j], n) => {
        const a = legsXY[i], b = legsXY[j];
        const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, under - 0.035], d = unit(sub(b, a)), L = Math.hypot(...sub(b, a)) / 2;
        m.as('apron.' + n, s.species, () => K.wood(m, d, () => rbox(m, mid, d, L, unit(cross([0, 0, 1], d)), 0.009, [0, 0, 1], 0.033, hi ? 0.003 : 0, kWood)), { joint: true });
      });
    } else if (!stool && metal && s.legs !== 'sled') {
      // a metal chair's seat frame: a tube ring under the seat joining the legs' tops
      const t = sockets.map((k) => [k.top[0], k.top[1], under - 0.012]);
      const ring = [t[0], t[1], t[3], t[2]];
      ring.forEach((a, i) => { const b = ring[(i + 1) % 4]; m.as('apron.' + i, frameMat, () => tube(m, a, b, 0.009, hi ? 8 : 3, kFrame), { joint: true }); });
    } else if (stool && s.legs !== 'pedestal' && s.legs !== 'sled' && metal) {
      // a metal stool's seat ring
      const t = sockets.map((k) => k.top);
      const rr = Math.hypot(t[0][0], t[0][1]);
      m.as('apron', frameMat, () => torus(m, [0, 0, under - 0.012], [0, 0, 1], rr, 0.009, hi ? 24 : 8, hi ? 6 : 4, kFrame), { joint: true });
    }
    if (s.arms !== 'none') {
      const az = edgeTop + 0.21;
      for (const sx of [-1, 1]) {
        const front = sockets.find((k) => !k.back && Math.sign(k.top[0]) === sx), post = posts.find((p) => p.sx === sx);
        if (!front || !post) continue;
        const fx = front.top[0], fy = front.top[1];
        m.as('arm.post.' + (sx > 0 ? 1 : 0), frameMat, () => K.wood(m, [0, 0, 1], () => {
          const z0 = edgeTop - (padded ? 0.015 : 0.004);
          if (metal) tube(m, [fx, fy, z0], [fx, fy, az], legR, hi ? 10 : 4, kFrame);
          else leg(m, [fx, fy, z0], [fx, fy, az], 0.014, 0.015, kFrame, { square: true, round: 0.3, nc: hi ? 2 : 0 });
        }), { joint: true });
        const by = post.y + (az - edgeTop) * Math.tan(rk);
        const mid = [fx, (fy + by) / 2 - 0.01, az + 0.012], L = (by - fy) / 2 + 0.04;
        m.as('arm.rest.' + (sx > 0 ? 1 : 0), s.arms === 'padded' ? coverMat : s.frame === 'wood' ? s.species : s.species, () => K.wood(m, [0, 1, 0], () => rbox(m, mid, [0, 1, 0], L, [1, 0, 0], s.arms === 'padded' ? 0.028 : 0.022, [0, 0, 1], s.arms === 'padded' ? 0.02 : 0.012, hi ? (s.arms === 'padded' ? 0.012 : 0.006) : 0, s.arms === 'padded' ? kCover : kWood)), { joint: true });
      }
    }
    // ---- footrests that join legs
    if ((s.footrest === 'ring' && s.legs !== 'pedestal') || s.footrest === 'rungs' || s.footrest === 'bar') {
      const legsAt = sockets.filter((k) => stool || !k.back || s.back === 'none').concat(posts.filter((p) => p.foot).map((p) => ({ top: [p.x, p.y, under], foot: p.foot })));
      const atZ = (k, z) => { const t = (z - k.foot[2]) / (k.top[2] - k.foot[2]); return [k.foot[0] + (k.top[0] - k.foot[0]) * t, k.foot[1] + (k.top[1] - k.foot[1]) * t, z]; };
      const fz = (s.height === 'low' ? 0.18 : s.seatH - (s.height === 'bar' ? 0.46 : 0.41)) - 0.011; // the top rung's centre (its top at the footrest line)
      if (s.footrest === 'ring') {
        const p = atZ(legsAt[0], fz), rr = Math.hypot(p[0], p[1]);
        m.as('footrest', frameMat, () => torus(m, [0, 0, fz], [0, 0, 1], ring(rr, 8), 0.011, hi ? 28 : 8, hi ? 6 : 4, kFrame), { joint: true });
      } else {
        // rungs: round between the legs, front and back a little lower than the sides (so they miss)
        const order = legsAt.slice().sort((a, b) => Math.atan2(a.top[1], a.top[0]) - Math.atan2(b.top[1], b.top[0]));
        const n = order.length;
        for (let i = 0; i < n; i++) {
          const a0 = order[i], b0 = order[(i + 1) % n];
          const mx = (a0.top[0] + b0.top[0]) / 2, my = (a0.top[1] + b0.top[1]) / 2;
          const frontRung = my < 0 && Math.abs(my) > Math.abs(mx) * 0.8;
          if (s.footrest === 'bar' && !frontRung) continue;
          const z = n === 4 ? fz - (Math.abs(mx) > Math.abs(my) ? 0.035 : 0) : fz - i * 0.03;
          const a = atZ(a0, z), b = atZ(b0, z), d = unit(sub(b, a));
          const A = sub(a, scl(d, legR * 0.5)), B = add(b, scl(d, legR * 0.5));
          m.as('footrest.' + i, frameMat, () => K.wood(m, d, () => {
            if (s.footrest === 'bar') rbox(m, scl(add(A, B), 0.5), d, Math.hypot(...sub(B, A)) / 2, unit(cross([0, 0, 1], d)), 0.018, [0, 0, 1], 0.005, 0.002, kFrame);
            else if (metal) tube(m, A, B, 0.009, hi ? 8 : 4, kFrame);
            else leg(m, A, B, 0.011, 0.011, kFrame, { n: hi ? 10 : 4, prof: hi ? [[0, 0.8], [0.5, 1.12], [1, 0.8]] : [[0, 1], [1, 1]] });
          }), { joint: true });
        }
      }
    }
    // ---- metadata
    const reach = Math.max(R, D / 2) + 0.05;
    const backY = posts.length ? Math.max(...posts.map((p) => p.pTop[1])) + postR : D / 2;
    const footExt = feetAt.concat(sockets.map((k) => ({ c: k.foot, r: legR }))).reduce((a, f) => Math.max(a, Math.abs(f.c[0]) + f.r, Math.abs(f.c[1]) + f.r), 0);
    const ext = Math.max(footExt, R, D / 2, s.legs === 'pedestal' ? Math.max(0.19, R) : 0);
    // collision: the piece's own outline below the seat top and above it (F.build measures them)
    const collideSplit = [top + 0.02];
    return {
      seats: [{ p: [0, sitY, top], facing: [0, -1], h: top }],
      collideSplit,
      clearance: { front: 0.6, back: 0.1, side: 0.1 },
      probes: [
        { name: 'seat height', x: 0, y: sitY, range: HEIGHT[s.height] },
        s.footrest !== 'none' && s.height !== 'low' && { name: 'footrest below the seat', part: 'footrest', from: top, range: [0.38, 0.5] },
        !stool && { name: 'seat depth', size: 'seatD', value: D, range: [0.4, 0.46] },
      ].filter(Boolean),
      reach,
    };
  }
})();
