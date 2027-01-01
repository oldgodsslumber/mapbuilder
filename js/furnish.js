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
    // (a slot added since, def.late: a piece saved before has none, and is still good)
    for (const k in def.slots) if (!def.slots[k].includes(s[k]) && !(s[k] === undefined && (def.late || []).includes(k))) out.push(`${k}: no option ${s[k]}`);
    for (const d in def.dims) { const r = dimRange(def, d, null, s); if (!(s[d] >= r[0] - 1e-6 && s[d] <= r[1] + 1e-6)) out.push(`${d} ${s[d]} outside ${r}`); }
    return out.concat(def.rules ? def.rules(s) : []);
  };
  // A roll: each slot in turn from what the style allows and the rules leave, then the dimensions in
  // their ranges, then the colours. Tries again (a new draw) if the result breaks a rule.
  F.roll = (fid, seed, style) => {
    const def = F.families[fid], rnd = mulberry((seed * 2654435761) ^ 0x9e3779b9);
    for (let attempt = 0; attempt < (def.spare ? 200 : 60); attempt++) {
      const s = { family: fid, style: typeof style === 'string' ? style : null, seed };
      // (def.late: slots added to a family after its pieces were placed, rolled last so every other
      // slot, size and color rolls as it did before)
      const late = def.late || [], slot = (k) => {
        const opts = allowed(def, k, style).filter((o) => { s[k] = o; return !(def.rules ? def.rules(s, k) : []).length; });
        // (def.spare: a slot that does not apply to this kind takes its placeholder even where the style
        // never offers it, so a kind can be asked for in any style: after the other ways to roll it have failed)
        const more = !opts.length && def.spare && attempt >= 160 ? def.slots[k].filter((o) => { s[k] = o; return !(def.rules ? def.rules(s, k) : []).length; }) : [];
        const pool = opts.length ? opts : more.length ? more : allowed(def, k, style);
        s[k] = pool[Math.floor(rnd() * pool.length)];
      };
      for (const k in def.slots) if (!late.includes(k)) slot(k);
      if (def.fix) def.fix(s);
      for (const d in def.dims) { const r = dimRange(def, d, style, s); s[d] = +(r[0] + rnd() * (r[1] - r[0])).toFixed(3); }
      s.colors = def.palette ? def.palette(s, rnd) : {};
      for (const k of late) slot(k);
      if (!F.problems(s).length) return s;
    }
    return F.defaults(fid, style);
  };
  // a spec changed by hand (its slot `by`): a slot that only follows another (def.late) takes the option that fits
  F.refit = (s, by) => {
    const def = F.families[s.family];
    for (const k of def.late || []) if (k !== by && s[k] !== undefined && F.problems(s).length) for (const o of def.slots[k]) { const n = Object.assign({}, s, { [k]: o }); if (!F.problems(n).length) return n; }
    return s;
  };
  // 'carton' is a printed product's box: a band, a window, fine print. A box in cardboard's own brown is
  // a shipping box and has none of that: it takes plain 'cardboard'. So does a big one of any color (a storage
  // box: over 17 cm each way, more than one product's front; the print stretched over it looks like planks).
  const isKraft = (r, g, b) => {
    const s = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055), R = s(r), G = s(g), B = s(b), d = R - B;
    if (!(R > G && G > B) || R < 0.36 || R > 0.88) return false;
    const hue = (60 * (G - B)) / d, sat = d / R;
    return hue > 24 && hue < 44 && sat > 0.27 && sat < 0.67;
  };
  const isWhite = (r, g, b) => Math.min(r, g, b) > 0.42 && Math.max(r, g, b) / Math.min(r, g, b) < 1.45;
  // what a carton of this size and color really is: 'ship', 'store', or nothing special (a product's own box)
  F.boxSort = (w, d, h, k) => { const s = [w, d, h].sort((a, b) => a - b); if (s[0] < 0.1 || s[1] < 0.17 || s[2] > 0.9 || !k) return null; return isKraft(...k) ? 'ship' : s[0] > 0.17 && isWhite(...k) ? 'store' : null; };
  // (a big box goes as a whole: the triangles that share corners, and how far they reach)
  F.plainBoxes = (m) => {
    const c = m.col, p = m.pos, W = [], up = [], at = new Map(), root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
    for (let t = 0; t < m.mats.length; t++) {
      if (m.mats[t] !== 'carton') continue;
      if (isKraft(c[t * 9], c[t * 9 + 1], c[t * 9 + 2])) { m.mats[t] = 'cardboard'; continue; }
      const i = W.length; W.push(t); up.push(i); for (let j = 0; j < 3; j++) { const o = t * 9 + j * 3, k = `${Math.round(p[o] * 1e4)},${Math.round(p[o + 1] * 1e4)},${Math.round(p[o + 2] * 1e4)}`, h = at.get(k); if (h === undefined) at.set(k, i); else up[root(i)] = root(h); }
    }
    const box = new Map();
    W.forEach((t, i) => { const r = root(i); let b = box.get(r); if (!b) box.set(r, (b = { t: [], lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] })); b.t.push(t); for (let j = 0; j < 9; j++) { const v = p[t * 9 + j], d = j % 3; if (v < b.lo[d]) b.lo[d] = v; if (v > b.hi[d]) b.hi[d] = v; } });
    for (const b of box.values()) if (b.hi.filter((v, d) => v - b.lo[d] > 0.17).length > 1) for (const t of b.t) m.mats[t] = 'cardboard';
  };
  // Plywood shows its plies only on a cut edge. A face drawn in 'plyedge' that is broader than an edge
  // can be (over 5 cm: its area over its length) is the sheet's face, so it takes a plain pale wood:
  // the stripes on a broad face look like corrugated card. A face: triangles that share an edge and
  // turn less than 18 degrees from one to the next.
  const PLY_EDGE = 0.05;
  F.plyFaces = (m) => {
    const T = []; for (let t = 0; t < m.mats.length; t++) if (m.mats[t] === 'plyedge') T.push(t);
    if (!T.length) return;
    const p = m.pos, key = (i) => `${Math.round(p[i] * 5e3)},${Math.round(p[i + 1] * 5e3)},${Math.round(p[i + 2] * 5e3)}`, N = [], A = [], edges = new Map(), up = T.map((_, i) => i);
    const root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
    T.forEach((t, i) => {
      const o = t * 9, ax = p[o + 3] - p[o], ay = p[o + 4] - p[o + 1], az = p[o + 5] - p[o + 2], bx = p[o + 6] - p[o], by = p[o + 7] - p[o + 1], bz = p[o + 8] - p[o + 2];
      const n = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx], l = Math.hypot(...n) || 1e-12; N.push(n.map((v) => v / l)); A.push(l / 2);
      const k = [key(o), key(o + 3), key(o + 6)];
      for (let j = 0; j < 3; j++) { const a = k[j], b = k[(j + 1) % 3], e = a < b ? a + '|' + b : b + '|' + a, q = edges.get(e); if (!q) edges.set(e, [i]); else { for (const h of q) if (N[h][0] * N[i][0] + N[h][1] * N[i][1] + N[h][2] * N[i][2] > 0.95) up[root(i)] = root(h); q.push(i); } }
    });
    const face = new Map();
    T.forEach((t, i) => { const r = root(i); let f = face.get(r); if (!f) face.set(r, (f = { t: [], a: 0, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] })); f.t.push(t); f.a += A[i]; for (let j = 0; j < 9; j++) { const v = p[t * 9 + j], c = j % 3; if (v < f.lo[c]) f.lo[c] = v; if (v > f.hi[c]) f.hi[c] = v; } });
    for (const f of face.values()) if (f.a / Math.max(1e-6, Math.hypot(f.hi[0] - f.lo[0], f.hi[1] - f.lo[1], f.hi[2] - f.lo[2])) > PLY_EDGE) for (const t of f.t) m.mats[t] = 'maple';
  };
  // (measure: only its meta and corners are wanted, not a mesh to draw)
  // (a piece that comes out over its family's triangle budget (the longest runs, the fullest shelves) is built
  // again with the goods on it a step plainer, F.lean 1 to 4: first the same things with fewer corners, then only the row to the front)
  F.lean = 0;
  F.build = (spec, lod = 0, measure = false) => {
    if (lod || measure || F.lean) return build1(spec, lod, measure);
    let b = build1(spec, 0, false); const g = F.families[spec.family].budget, top = g && (typeof g === 'function' ? g(spec) : g).l0;
    try { while (top && b.mesh.count > top && F.lean < 4) { F.lean++; b = build1(spec, 0, false); } } finally { F.lean = 0; }
    return b;
  };
  const build1 = (spec, lod = 0, measure = false) => {
    const def = F.families[spec.family];
    const m = new Mesh({ full: true, measure });
    F.JP = !!spec.jp; F.sized = null; // (its signs in Japanese: js/furnish-prints.js)
    const meta = def.build(spec, lod, m) || {};
    F.JP = false;
    if (F.screens && !measure) F.screens.light(spec, m); // (a picture on every blank screen: js/furnish-pictures.js)
    if (F.soften && !measure && !lod) F.soften(spec, m); // (cushions swell, cloth ripples: js/furnish-softgoods.js)
    if (!measure) { F.plyFaces(m); F.plainBoxes(m); }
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
  // (shared with the catalog's files: a seeded pick, and the box options for a sharp-edged part and
  // a part that hangs on the wall)
  F.pick = pick;
  F.SHARP = { as: { sharp: true } };
  F.WALL = { as: { wall: true } };
  // (the catalog's two bright metals: brushed stainless, and chrome)
  F.STEEL = 0xd0d4d6;
  F.CHROME = 0xd8dadc;

  // ---- shapes for furniture ---------------------------------------------------------------------
  // A slab: an outline (it may have hollows: K.capOf; counter-clockwise, [[u, v], ...] in the frame's u, v) thick from w0 to
  // w1 along the frame's w, every edge rounded by r (nE steps a quarter), the top face (at w1) shaped
  // by top(u, v) (a saddle's dish, a cushion's crown; 0 for flat), in rings toward the middle (nT).
  // fr: { o, u, v, w } (map vectors). Closed: one solid.
  function slab(m, fr, outline, w0, w1, r, k, o = {}) {
    const nE = o.nE || 3, nT = o.nT || 4, top = o.top || (() => 0);
    const L = outline.length;
    // (an outline given clockwise would come out inside out: turned round here, so no caller can)
    { let a2 = 0; for (let i = 0; i < L; i++) { const p = outline[i], q = outline[(i + 1) % L]; a2 += p[0] * q[1] - p[1] * q[0]; } if (a2 < 0) outline = outline.slice().reverse(); }
    r = Math.min(r, (w1 - w0) * 0.49);
    if (w1 - w0 - 2 * r < 0.003) r = (w1 - w0) / 2; // (a sliver of straight side between the arcs: make it a full round)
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
    const fillOf = K.capOf(inner), [cu, cv] = fillOf.mid || [0, 0];
    const eps = 0.004;
    const tp = (u, v) => {
      const h = top(u, v), hu = (top(u + eps, v) - top(u - eps, v)) / (2 * eps), hv = (top(u, v + eps) - top(u, v - eps)) / (2 * eps);
      return [P(u, v, w1 + h), Nv(-hu, -hv, 1)];
    };
    if (fillOf.tris) {
      for (const t of fillOf.tris) {
        const [a, b, c] = t.map((i) => (r > 1e-9 ? R[R.length - 1][i] : tp(inner[i][0], inner[i][1])));
        m.tri(a[0], b[0], c[0], Nv(0, 0, 1), k, a[1], b[1], c[1]);
        m.tri(R[0][t[0]][0], R[0][t[2]][0], R[0][t[1]][0], Nv(0, 0, -1), k);
      }
      return;
    }
    if (o.inset > 0) {
      // a long top filled without slivers: a band in from the edge by `inset` (at a rounded corner
      // of that radius the band's inner side closes to the corner's centre), then a fan over what is
      // left. Bottom the same, facing down.
      const ins = offsetIn(inner, o.inset);
      // (a rounded corner's points all land on its centre; the two where it meets a straight side
      // land near it: merge those, or they leave slivers)
      for (let i = 1; i < L; i++) if (Math.hypot(ins[i][0] - ins[i - 1][0], ins[i][1] - ins[i - 1][1]) < o.inset * 0.5) ins[i] = ins[i - 1];
      if (Math.hypot(ins[0][0] - ins[L - 1][0], ins[0][1] - ins[L - 1][1]) < o.inset * 0.5) ins[L - 1] = ins[0];
      const keep = ins.map((_, i) => i).filter((i) => Math.hypot(ins[i][0] - ins[(i + 1) % L][0], ins[i][1] - ins[(i + 1) % L][1]) > 1e-7);
      const [cu2, cv2] = K.capOf(keep.map((i) => ins[i])).mid || [cu, cv];
      const fill = (outer, innerPts, mid2, up) => {
        const n = Nv(0, 0, up ? 1 : -1);
        const T3 = (a, b, c) => { if (Math.hypot(...cross(sub(b[0], a[0]), sub(c[0], a[0]))) < 2e-10) return; if (up) m.tri(a[0], b[0], c[0], n, k, a[1], b[1], c[1]); else m.tri(a[0], c[0], b[0], n, k); };
        for (let i = 0; i < L; i++) { const i1 = (i + 1) % L; T3(outer[i], outer[i1], innerPts[i1]); T3(outer[i], innerPts[i1], innerPts[i]); }
        for (let j = 0; j < keep.length; j++) T3(innerPts[keep[j]], innerPts[keep[(j + 1) % keep.length]], mid2);
      };
      fill(inner.map((q) => tp(q[0], q[1])), ins.map((q) => tp(q[0], q[1])), tp(cu2, cv2), true);
      const flat = (q) => [P(q[0], q[1], w0), Nv(0, 0, -1)];
      fill(inner.map(flat), ins.map(flat), flat([cu2, cv2]), false);
      return;
    }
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
  // a closed outline with no side longer than d (long sides split evenly), so long thin faces along
  // it don't become slivers
  function densify(outline, d) {
    const out = [];
    outline.forEach((p, i) => {
      const q = outline[(i + 1) % outline.length], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / d);
      for (let j = 0; j < n; j++) out.push([p[0] + ((q[0] - p[0]) * j) / n, p[1] + ((q[1] - p[1]) * j) / n]);
    });
    return out;
  }
  F.densify = densify;
  // a long bar from a to b: hs half its size along `side`, ho half across, edges rounded r; at L0
  // in lengths of at most 0.25 m (a rounded box's long edge faces are slivers past that)
  function bar(m, a, b, side, hs, ho, r, k, hi) {
    const L = Math.hypot(...sub(b, a)), n = hi ? Math.max(1, Math.ceil(L / 0.25)) : 1;
    const path = Array.from({ length: n + 1 }, (_, i) => add(a, scl(sub(b, a), i / n)));
    sweepPath(m, path, rrect(hs, ho, hi ? Math.min(r, hs * 0.9, ho * 0.9) : 0, hi && r > 0 ? 1 : 0), k, side, { smooth: false });
  }
  F.bar = bar;
  // A cloth hanging from a closed outline (CCW) at ztop, drop deep: flaring a little toward the hem
  // and, at L0, in soft folds about 0.2 m apart; a sheet 2 mm thick (8 at L1) with a hem.
  function drape(m, outline, ztop, drop, k, hi) {
    const pts = densify(outline, hi ? 0.1 : 0.7), N = pts.length, nR = hi ? 3 : 1, th = hi ? 0.002 : 0.008; // (L1's sheet thicker: its hem would be slivers)
    const nrm = pts.map((p, i) => { const a = pts[(i - 1 + N) % N], b = pts[(i + 1) % N]; return unit([b[1] - a[1], -(b[0] - a[0]), 0]); });
    const sAt = [0];
    for (let i = 1; i <= N; i++) sAt.push(sAt[i - 1] + Math.hypot(pts[i % N][0] - pts[i - 1][0], pts[i % N][1] - pts[i - 1][1]));
    const nf = Math.max(3, Math.round(sAt[N] / 0.2));
    const off = (j, h) => 0.0015 + 0.012 * h * h + (hi ? 0.01 * h * Math.sin((2 * Math.PI * nf * sAt[j]) / sAt[N]) : 0);
    const V = (j, r, d) => { const h = r / nR, o = off(j, h) + d; return [pts[j][0] + nrm[j][0] * o, pts[j][1] + nrm[j][1] * o, ztop - 0.0005 - drop * h]; };
    const out = [], inn = [];
    for (let r = 0; r <= nR; r++) { out.push(pts.map((_, j) => V(j, r, 0))); inn.push(pts.map((_, j) => V(j, r, -th))); }
    // vertex normals of the outer sheet: the faces round each corner
    const vn = out.map((row) => row.map(() => [0, 0, 0]));
    for (let r = 0; r < nR; r++) for (let j = 0; j < N; j++) {
      const j1 = (j + 1) % N, fn = unit(cross(sub(out[r][j1], out[r][j]), sub(out[r + 1][j], out[r][j])));
      const f = dot(fn, nrm[j]) < 0 ? scl(fn, -1) : fn;
      for (const [a, b] of [[r, j], [r, j1], [r + 1, j], [r + 1, j1]]) vn[a][b] = add(vn[a][b], f);
    }
    const VN = vn.map((row) => row.map(unit));
    for (let r = 0; r < nR; r++) for (let j = 0; j < N; j++) {
      const j1 = (j + 1) % N, n0 = nrm[j];
      m.tri(out[r][j], out[r][j1], out[r + 1][j1], n0, k, VN[r][j], VN[r][j1], VN[r + 1][j1]);
      m.tri(out[r][j], out[r + 1][j1], out[r + 1][j], n0, k, VN[r][j], VN[r + 1][j1], VN[r + 1][j]);
      const ni = scl(n0, -1), a = scl(VN[r][j], -1), b = scl(VN[r][j1], -1), c = scl(VN[r + 1][j1], -1), d = scl(VN[r + 1][j], -1);
      m.tri(inn[r][j], inn[r][j1], inn[r + 1][j1], ni, k, a, b, c);
      m.tri(inn[r][j], inn[r + 1][j1], inn[r + 1][j], ni, k, a, c, d);
    }
    for (const [r, n] of [[nR, [0, 0, -1]], [0, [0, 0, 1]]]) for (let j = 0; j < N; j++) {
      const j1 = (j + 1) % N;
      m.tri(out[r][j], out[r][j1], inn[r][j1], n, k);
      m.tri(out[r][j], inn[r][j1], inn[r][j], n, k);
    }
  }
  F.drape = drape;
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
      const nc = o.nc != null ? o.nc : 2, L = Math.hypot(...sub(b, a)), path = L > 0.3 && nc > 0 ? [a, scl(add(a, b), 0.5), b] : [a, b]; // (rounded corners on a long leg make slivers: two lengths)
      sweepPath(m, path, rrect(1, 1, o.round || 0.25, nc), k, side, { smooth: false, scale: path.length > 2 ? [ra, (ra + rb) / 2, rb] : [ra, rb] });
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
  // the share of the reflection's room that lights the pieces as fill (their diffuse light from
  // it; the reflections themselves stay): 1 for the catalog's shots, eased down indoors (the room's
  // own lamps light it then: js/interiors-live.js, furniture.html's dim)
  F.envDiffuse = { value: 1 };
  const envDiffuseShader = (THREE, sh, set) => {
    if (!set || !set.table) sh.uniforms.uEnvDiffuse = set ? set.env : F.envDiffuse; // (a shared one's: F.tableShader's)
    sh.fragmentShader = (set && set.table ? '' : 'uniform float uEnvDiffuse;\n') + sh.fragmentShader.replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );', 'iblIrradiance += uEnvDiffuse * getIBLIrradiance( geometryNormal );'));
  };
  // The room's own lamps, every one of them (up to F.ROOM_LIGHTS), lit in the shader as real lights
  // (three's own direct lighting: diffuse and specular): inverse-square to a smooth cutoff at each
  // lamp's range, a cone for those that point down (a pendant's shade, a can, a panel) with a share
  // spilled outside it, each lamp only inside its own room's box (no shadows: the box keeps a back
  // room's lamps off the front room, and every lamp off the street), and a soft bounce from the
  // room's lamps over the whole box. The uniforms are shared by every material that takes them
  // (the catalog's and the room shell's), so a new room only loads new values: no recompile.
  // Room frame: three's axes in the room's group (x along the front, up, -y), F.roomLights.uRLRoom
  // that frame's world matrix.
  F.ROOM_LIGHTS = 64;
  F.roomLights = null;
  // (bounce: the share of each lamp's power that comes back off the room's surfaces as fill)
  F.roomBounce = { value: 0.09 };
  // (and more of it on the room shell's own walls, o.wall below, the darker the paint the more (a
  // mid red no brighter for it): dark paint reads as paint, not a hole; never on the pieces, a
  // booth would wash out)
  F.roomWall = { value: 0.03 };
  const lampUniforms = (THREE, bounce, wall) => {
    const v4 = () => Array.from({ length: F.ROOM_LIGHTS }, () => new THREE.Vector4());
    return {
      uRLCount: { value: 0 }, uRLPos: { value: v4() }, uRLCol: { value: v4() }, uRLDir: { value: v4() }, uRLBox: { value: v4() },
      uRLRoom: { value: new THREE.Matrix4() }, uRLInv: { value: new THREE.Matrix4() }, uRLBounce: bounce, uRLWall: wall,
      // (the light worked out for the room, js/room-light.js: F.setRoomShade; none till it is there)
      uRSOn: { value: 0 }, uRSVol: { value: noShade(THREE).vol }, uRSFloor: { value: noShade(THREE).floor }, uRSSize: { value: new THREE.Vector3(1, 1, 1) },
    };
  };
  let none = null;
  const noShade = (THREE) => {
    if (none) return none;
    const v = new THREE.Data3DTexture(new Uint8Array([85, 85, 85, 255]), 1, 1, 1), f = new THREE.DataTexture(new Uint8Array([255, 255, 0, 255]), 1, 1);
    v.needsUpdate = f.needsUpdate = true;
    return (none = { vol: v, floor: f });
  };
  // F.roomShade(THREE, got): MB.roomLight.solve's answer as textures; F.setRoomShade(THREE, tex | null, set): a room lit by
  // it (set: that room's own, else the shared ones). The textures are the room's to dispose.
  F.roomShade = (THREE, got) => {
    const v = new THREE.Data3DTexture(got.vol, got.vx, got.vy, got.vz), f = new THREE.DataTexture(got.floor, got.fw, got.fh);
    for (const t of [v, f]) { t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.unpackAlignment = 1; t.needsUpdate = true; }
    return { vol: v, floor: f, size: [got.W, got.H, got.D], dispose() { v.dispose(); f.dispose(); } };
  };
  F.setRoomShade = (THREE, tex, set) => {
    const U = roomLightUniforms(THREE, set), t = tex || noShade(THREE);
    U.uRSVol.value = t.vol; U.uRSFloor.value = t.floor; U.uRSOn.value = tex ? 1 : 0;
    if (tex) U.uRSSize.value.set(...tex.size);
  };
  const roomLightUniforms = (THREE, set) => (set ? set.lamps : F.roomLights || (F.roomLights = lampUniforms(THREE, F.roomBounce, F.roomWall)));
  // Several rooms standing at once, each lit by its own lamps (js/interiors-live.js): a room's set, its
  // own uniforms and its own copies of the materials it uses (F.material, F.three, I.threeSteps o.set).
  // The copies share their textures, and their shaders are the same program: a new room compiles
  // nothing. A set is used again by a later room, never thrown away: the last material of a program
  // gone, three drops the program, and the next room would wait for it to be compiled.
  F.roomSet = (THREE) => {
    const bounce = { value: 0.09 }, wall = { value: 0.03 };
    return { env: { value: 1 }, lamps: lampUniforms(THREE, bounce, wall), mats: new Map(), shell: new Map() };
  };
  // F.setRoomLights(THREE, lights, matrixWorld, level): lights [{at: [x, y, z], color, power, range,
  // dir? (the cone's axis), angle? (its half angle), pen? (the soft edge, a share of the cone: a can's
  // crisp, a panel's broad), spill? (the share outside it), box: [x0, z0, x1, z1]}] in the room
  // frame; level {bounce, wall} the room's fill; none (or an empty list) puts them out. set: that
  // room's own (F.roomSet), else the shared ones
  F.setRoomLights = (THREE, lights, matrixWorld, level, set) => {
    const U = roomLightUniforms(THREE, set), c = new THREE.Color();
    const n = Math.min(F.ROOM_LIGHTS, (lights || []).length);
    for (let i = 0; i < n; i++) {
      const l = lights[i];
      c.setHex(l.color != null ? l.color : 0xffe6c0).convertSRGBToLinear();
      U.uRLPos.value[i].set(l.at[0], l.at[1], l.at[2], l.range || 6);
      // (w: the cosine of the cone's edge; -2 a bare lamp, lit all round)
      U.uRLCol.value[i].set(c.r * l.power, c.g * l.power, c.b * l.power, l.dir ? Math.cos(l.angle || 0.8) : -2);
      const d = l.dir || [0, -1, 0], dl = Math.hypot(...d) || 1;
      // (w: the soft edge in hundredths, the spill its fraction)
      U.uRLDir.value[i].set(d[0] / dl, d[1] / dl, d[2] / dl, Math.round(100 * (l.pen != null ? l.pen : 0.45)) + Math.min(0.99, l.spill || 0));
      U.uRLBox.value[i].set(...l.box);
    }
    U.uRLCount.value = n;
    U.uRLBounce.value = level && level.bounce != null ? level.bounce : 0.09;
    U.uRLWall.value = level && level.wall != null ? level.wall : 0.03;
    if (matrixWorld) { U.uRLRoom.value.copy(matrixWorld); U.uRLInv.value.copy(matrixWorld).invert(); }
    else { U.uRLRoom.value.identity(); U.uRLInv.value.identity(); }
  };
  // o.wall: a wall of the room's shell (its uniform its own: the program is shared)
  F.roomLightShader = (THREE, sh, o = {}) => {
    Object.assign(sh.uniforms, roomLightUniforms(THREE, o.set));
    sh.uniforms.uRLWallOn = { value: o.wall ? 1 : 0 };
    sh.uniforms.uRSShell = { value: o.shell || o.wall ? 1 : 0 }; // (o.shell: the room's own floor, walls, ceiling: darker toward its corners)
    sh.vertexShader = 'varying vec3 vRLWorld;\n' + sh.vertexShader.replace('#include <project_vertex>', [
      '#include <project_vertex>',
      '{ vec4 rlw = vec4( transformed, 1.0 );',
      '#ifdef USE_BATCHING',
      '  rlw = batchingMatrix * rlw;',
      '#endif',
      '#ifdef USE_INSTANCING',
      '  rlw = instanceMatrix * rlw;',
      '#endif',
      '  vRLWorld = ( modelMatrix * rlw ).xyz; }',
    ].join('\n'));
    sh.fragmentShader = [
      '#define RL_MAX ' + F.ROOM_LIGHTS,
      'varying vec3 vRLWorld;',
      'uniform int uRLCount;',
      'uniform vec4 uRLPos[ RL_MAX ]; uniform vec4 uRLCol[ RL_MAX ]; uniform vec4 uRLDir[ RL_MAX ]; uniform vec4 uRLBox[ RL_MAX ];',
      'uniform mat4 uRLRoom; uniform mat4 uRLInv; uniform float uRLBounce; uniform float uRLWall; uniform float uRLWallOn;',
      'uniform float uRSOn; uniform highp sampler3D uRSVol; uniform sampler2D uRSFloor; uniform vec3 uRSSize; uniform float uRSShell;',
      'float rsOpen = 1.0;',
    ].join('\n') + '\n' + sh.fragmentShader.replace('#include <lights_fragment_begin>', [
      '#include <lights_fragment_begin>',
      '#if defined( RE_Direct )',
      'if ( uRLCount > 0 ) {',
      '  vec3 rlp = ( uRLInv * vec4( vRLWorld, 1.0 ) ).xyz;',
      '  mat3 rlView = mat3( viewMatrix ) * mat3( uRLRoom );',
      '  vec3 rlNrm = normalize( transpose( rlView ) * geometryNormal );',
      '  vec3 rlBounce = vec3( 0.0 ), rsTint = vec3( 1.0 );',
      '  float rsLamp = 1.0;',
      '  if ( uRSOn > 0.5 ) {',
      '    vec3 rsAt = vec3( rlp.x, rlp.y, - rlp.z );',
      '    vec4 rsv = texture( uRSVol, ( rsAt + vec3( rlNrm.x, rlNrm.y, - rlNrm.z ) * 0.14 ) / uRSSize );',
      '    rsLamp = rsv.a; rsTint = rsv.rgb * 3.0;',
      '    if ( rlNrm.y > 0.2 && rsAt.y < 0.03 && rsAt.y > -0.05 ) { vec2 rsf = texture2D( uRSFloor, rsAt.xz / uRSSize.xz ).rg; rsLamp = rsf.r; rsOpen = rsf.g; }',
      '    else if ( uRSShell > 0.5 ) for ( int i = 0; i < RL_MAX; i ++ ) {',
      '      if ( i >= uRLCount ) break;',
      '      vec4 b = uRLBox[ i ];',
      '      if ( rlp.x < b.x || rlp.x > b.z || rlp.z < b.y || rlp.z > b.w ) continue;',
      // (a wall by the floor, the ceiling and the next wall; the ceiling by the walls. Its box is 8 cm wider than the room)
      '      vec3 e = vec3( min( rlp.x - b.x, b.z - rlp.x ) - 0.08, min( rlp.y, uRSSize.y - rlp.y ), min( rlp.z - b.y, b.w - rlp.z ) - 0.08 );',
      '      e = mix( exp( - max( e, 0.0 ) * 4.5 ), vec3( 0.0 ), step( 0.7, abs( rlNrm ) ) );',
      '      rsOpen = ( 1.0 - 0.42 * e.x ) * ( 1.0 - 0.42 * e.y ) * ( 1.0 - 0.42 * e.z );',
      '      break;',
      '    }',
      '    rsLamp *= 0.35 + 0.65 * rsOpen;',
      '  }',
      '  IncidentLight rlLight;',
      '  rlLight.visible = true;',
      '  for ( int i = 0; i < RL_MAX; i ++ ) {',
      '    if ( i >= uRLCount ) break;',
      '    vec4 b = uRLBox[ i ];',
      '    if ( rlp.x < b.x || rlp.x > b.z || rlp.z < b.y || rlp.z > b.w ) continue;',
      '    vec4 c = uRLCol[ i ];',
      '    vec4 p = uRLPos[ i ];',
      // (the bounce: off the room's surfaces, over the whole room, softly from the lamp's side)
      '    rlBounce += c.rgb / max( p.w * p.w, 4.0 );',
      '    vec3 d = p.xyz - rlp;',
      '    float dist = length( d );',
      '    if ( dist >= p.w ) continue;',
      '    vec3 l = d / max( dist, 1e-4 );',
      // (never nearer than 0.3 m: a candle on its own table a glow, not a blown spot)
      '    float k = getDistanceAttenuation( max( dist, 0.3 ), p.w, 2.0 );',
      '    if ( c.w > -1.5 ) {',
      '      vec4 a = uRLDir[ i ];',
      '      float cd = dot( - l, a.xyz );',
      '      k *= mix( fract( a.w ), 1.0, smoothstep( c.w, mix( c.w, 1.0, floor( a.w ) * 0.01 ), cd ) );',
      '    }',
      '    if ( k <= 0.0 ) continue;',
      '    rlLight.color = c.rgb * k * rsLamp;',
      '    rlLight.direction = normalize( rlView * l );',
      '    RE_Direct( rlLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );',
      '  }',
      // (more on what faces down, the floor's bounce, than on the floor itself)
      '  reflectedLight.indirectDiffuse += rlBounce * rsTint * ( uRLBounce * ( 0.6 - 0.3 * rlNrm.y ) + uRLWallOn * uRLWall * clamp( 0.03 / max( dot( material.diffuseColor, vec3( 0.2126, 0.7152, 0.0722 ) ), 0.003 ), 0.0, 1.0 ) * ( 1.0 - abs( rlNrm.y ) ) ) * BRDF_Lambert( material.diffuseColor );',
      '}',
      '#endif',
    ].join('\n')).replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= rsOpen;');
    if (o.set && o.set.table) F.tableShader(sh, o.set);
  };
  // The same shader for materials all the rooms share (js/room-batch.js): what was a uniform of one room's is read from a
  // table, a row a room (F.ROOM_ROW), by the row number each batched item carries; the light worked out for the rooms
  // from two pictures with a place for each. After roomLightShader, before wearShader (which reads uRLInv and uGrid).
  F.ROOM_ROW = { HEAD: 10, WIDE: 10 + F.ROOM_LIGHTS * 4 }; // (texels: the head, then each lamp's place, color, direction and box)
  F.tableShader = (sh, set) => {
    Object.assign(sh.uniforms, set.table);
    for (const k of ['uRLCount', 'uRLPos', 'uRLCol', 'uRLDir', 'uRLBox', 'uRLRoom', 'uRLInv', 'uRLBounce', 'uRLWall', 'uRSOn', 'uRSVol', 'uRSFloor', 'uRSSize']) delete sh.uniforms[k];
    sh.vertexShader = 'flat varying float vRow;\n' + sh.vertexShader.replace('  rlw = batchingMatrix * rlw;', '  rlw = batchingMatrix * rlw;\n  { int rn = int( getIndirectIndex( gl_DrawID ) ), rw = textureSize( batchingColorTexture, 0 ).x; vRow = texelFetch( batchingColorTexture, ivec2( rn % rw, rn / rw ), 0 ).a; }');
    sh.fragmentShader = sh.fragmentShader
      .replace(/uniform int uRLCount;\nuniform vec4 uRLPos.*\nuniform mat4 uRLRoom;.*\nuniform float uRSOn;.*\n/, [
        'flat varying float vRow;',
        'uniform highp sampler2D uRoomTable; uniform highp sampler2D uRoomVol; uniform highp sampler2D uRoomFloor;',
        'int uRLCount; mat4 uRLRoom; mat4 uRLInv; float uRLBounce; float uRLWall; float uRSOn; float uEnvDiffuse; vec3 uRSSize; vec2 uRoomGrid; vec4 rtV; vec4 rtF;',
        'uniform float uRLWallOn; uniform float uRSShell;',
        'vec4 rtAt( const in int k ) { return texelFetch( uRoomTable, ivec2( k, int( vRow + 0.5 ) ), 0 ); }',
        'void rtLoad() {',
        '  vec4 a = rtAt( 0 ), b = rtAt( 1 ), c = rtAt( 2 ), h = rtAt( 3 ), s = rtAt( 4 );',
        '  uRLInv = transpose( mat4( a, b, c, vec4( 0.0, 0.0, 0.0, 1.0 ) ) ); uRLRoom = mat4( transpose( mat3( uRLInv ) ) );', // (turned and moved only)
        '  uRLCount = int( h.x + 0.5 ); uRLBounce = h.y; uRLWall = h.z; uEnvDiffuse = h.w; uRSOn = s.x; uRSSize = s.yzw;',
        '  rtV = rtAt( 5 ); rtF = rtAt( 6 ); uRoomGrid = rtAt( 7 ).xy;',
        '}',
        // (rtV: cells across, up, in, and slices a line; the pictures in cells of 256 x 256 (light) and 512 x 256 (floor), eight and four to a line)
        'vec4 rtVol( vec3 q ) {',
        '  float z = clamp( q.z * rtV.z - 0.5, 0.0, rtV.z - 1.0 ), k = floor( z ), k2 = min( k + 1.0, rtV.z - 1.0 ), row = floor( vRow + 0.5 );',
        '  vec2 o = vec2( mod( row, 8.0 ), floor( row / 8.0 ) ) * 256.0 + clamp( q.xy * rtV.xy, vec2( 0.5 ), rtV.xy - 0.5 ), n = 1.0 / vec2( textureSize( uRoomVol, 0 ) );',
        '  return mix( textureLod( uRoomVol, ( o + vec2( mod( k, rtV.w ), floor( k / rtV.w ) ) * rtV.xy ) * n, 0.0 ), textureLod( uRoomVol, ( o + vec2( mod( k2, rtV.w ), floor( k2 / rtV.w ) ) * rtV.xy ) * n, 0.0 ), z - k );',
        '}',
        'vec4 rtFloor( vec2 q ) {',
        '  float row = floor( vRow + 0.5 ); if ( rtF.z > 0.5 ) q = q.yx;',
        '  return textureLod( uRoomFloor, ( vec2( mod( row, 4.0 ) * 512.0, floor( row / 4.0 ) * 256.0 ) + clamp( q * rtF.xy, vec2( 0.5 ), rtF.xy - 0.5 ) ) / vec2( textureSize( uRoomFloor, 0 ) ), 0.0 );',
        '}',
        '',
      ].join('\n'))
      .replace(/uRL(Pos|Col|Dir|Box)\[ i \]/g, (m, k) => `rtAt( ${F.ROOM_ROW.HEAD} + i * 4 + ${['Pos', 'Col', 'Dir', 'Box'].indexOf(k)} )`)
      .replace('texture( uRSVol,', 'rtVol(').replace('texture2D( uRSFloor,', 'rtFloor(')
      .replace('void main() {', 'void main() {\n  rtLoad();');
  };
  // ---- what use does to a surface: uneven shine, edges rubbed pale, scuffs near the floor, and no two copies of a
  // thing quite one tone; paint's faint stipple on walls and ceilings. All in the shader, from one small texture laid
  // over the room by where a spot is, near you only (gone by 7 m): no triangles, no textures of its own.
  // o: {wear (edges), smudge (shine), scuff (low down), copy (tone from copy to copy), paint (a wall's stipple)}
  let grainTex = null;
  const grain = (THREE) => {
    if (grainTex) return grainTex;
    const n = 128, d = new Uint8Array(n * n * 4), rnd = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
    const cloud = (x, y, c, s) => { const X = (x / n) * c, Y = (y / n) * c, i = Math.floor(X), j = Math.floor(Y), f = X - i, g = Y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), q = (p, w) => rnd(p % c, w % c, s); return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
    // (r: broad smudges; g: fine grain; b: thin marks, this way and that)
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = (y * n + x) * 4; d[k] = 255 * (cloud(x, y, 6, 1) * 0.6 + cloud(x, y, 13, 2) * 0.4); d[k + 1] = 255 * (cloud(x, y, 34, 3) * 0.6 + cloud(x, y, 64, 4) * 0.4); d[k + 3] = 255; }
    const put = (x, y, v) => { const k = ((((y | 0) + n) % n) * n + (((x | 0) + n) % n)) * 4 + 2; d[k] = Math.max(d[k], v); };
    for (let i = 0; i < 26; i++) { let x = rnd(i, 1, 9) * n, y = rnd(i, 2, 9) * n; const a = (rnd(i, 3, 9) - 0.5) * 1.1, l = 5 + rnd(i, 4, 9) * 18, v = 90 + rnd(i, 5, 9) * 165; for (let t = 0; t < l; t += 0.5) { const e = Math.sin((t / l) * Math.PI); put(x + Math.cos(a) * t, y + Math.sin(a) * t + 0.6 * e, v * e); } }
    grainTex = new THREE.DataTexture(d, n, n);
    grainTex.wrapS = grainTex.wrapT = THREE.RepeatWrapping; grainTex.magFilter = THREE.LinearFilter; grainTex.minFilter = THREE.LinearMipmapLinearFilter; grainTex.generateMipmaps = true; grainTex.anisotropy = 4; grainTex.needsUpdate = true;
    return grainTex;
  };
  F.wearOn = { value: 1 }; // (0: none of it anywhere)
  F.wearOf = (id, f) => {
    if (f.glass || f.lit) return {};
    const soft = /vinyl|leather|fabric|velvet|felt|cloth|carpet|paper|plaid|weave|print\.|curtain|towel|wool|tatami/.test(id), wood = /oak|beech|walnut|maple|cherry|pine|hinoki|wood|ply|board|bamboo/.test(id);
    return { wear: soft ? 0.05 : f.metal > 0.4 ? 0.22 : wood ? 0.34 : 0.3, smudge: soft ? 0.06 : f.metal > 0.4 ? 0.1 : 0.17, scuff: soft ? 0.12 : 0.26, copy: /print\./.test(id) ? 0.03 : 0.1 };
  };
  F.wearShader = (THREE, sh, o = {}) => {
    sh.uniforms.uGrain = { value: grain(THREE) }; sh.uniforms.uWearOn = F.wearOn;
    sh.uniforms.uWear = { value: new THREE.Vector4(o.wear || 0, o.smudge || 0, o.scuff || 0, o.copy || 0) }; sh.uniforms.uPaint = { value: o.paint || 0 }; sh.uniforms.uGrid = o.grid || { value: new THREE.Vector3() };
    const shared = !!sh.uniforms.uRoomTable;
    sh.vertexShader = 'varying float vCopy;\n' + sh.vertexShader.replace('#include <begin_vertex>', [
      '#include <begin_vertex>',
      'vCopy = 0.0;',
      shared ? '#if 0' : '#ifdef USE_BATCHING',
      '  vCopy = fract( sin( dot( batchingMatrix[ 3 ].xz, vec2( 12.99, 78.23 ) ) ) * 437.5453 ) - 0.5;',
      '#endif',
      '#ifdef USE_INSTANCING',
      '  vCopy = fract( sin( dot( instanceMatrix[ 3 ].xz, vec2( 12.99, 78.23 ) ) ) * 437.5453 ) - 0.5;',
      '#endif',
    ].join('\n'));
    sh.fragmentShader = 'varying float vCopy; uniform vec4 uWear; uniform float uPaint; uniform vec3 uGrid; uniform float uWearOn; uniform sampler2D uGrain;\nvec2 wrUv; vec3 wrG; float wrNear = 0.0;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', [
        '#include <color_fragment>',
        'wrG = vec3( 0.5, 0.5, 0.0 );',
        'if ( uWearOn > 0.5 ) {',
        '  wrNear = 1.0 - smoothstep( 3.5, 7.0, length( vViewPosition ) );',
        '  if ( wrNear > 0.0 ) {',
        '    vec3 wrP = ( uRLInv * vec4( vRLWorld, 1.0 ) ).xyz, wrN = mat3( uRLInv ) * ( normalize( vNormal ) * mat3( viewMatrix ) ), wrA = abs( wrN );',
        '    wrUv = wrA.y > 0.6 ? wrP.xz : wrA.x > wrA.z ? wrP.zy : wrP.xy;',
        '    wrG = texture2D( uGrain, wrUv * 0.55 ).rgb;',
        '    vec3 wnx = dFdx( vNormal ), wny = dFdy( vNormal ), wpx = dFdx( - vViewPosition ), wpy = dFdy( - vViewPosition );',
        '    float curv = ( dot( wnx, wpx ) + dot( wny, wpy ) ) / max( dot( wpx, wpx ) + dot( wpy, wpy ), 1e-9 );',
        '    float edge = smoothstep( 90.0, 260.0, curv ) * smoothstep( 0.32, 0.75, wrG.r * 0.6 + wrG.g * 0.4 ) * uWear.x;',
        '    diffuseColor.rgb = mix( diffuseColor.rgb, min( diffuseColor.rgb * 1.5 + 0.06, vec3( 0.85 ) ), edge * wrNear );',
        '    float low = ( 1.0 - smoothstep( 0.02, uPaint > 0.0 ? 0.5 : 0.24, wrP.y ) ) * ( 1.0 - smoothstep( 0.35, 0.7, wrA.y ) );',
        '    diffuseColor.rgb *= 1.0 - wrNear * uWear.z * low * ( uPaint > 0.0 ? wrG.b * 1.2 + max( 0.0, wrG.r - 0.45 ) * 0.5 : wrG.g + wrG.b * 0.6 );',
        '    diffuseColor.rgb *= 1.0 + uPaint * wrNear * 0.09 * ( wrG.r - 0.5 );',
        '  }',
        '  diffuseColor.rgb *= 1.0 + vCopy * uWear.w;',
        '}',
        // (a lay-in ceiling: white bars 24 mm wide every 0.6 m, a shadow line at each tile's edge, the tiles
        // pitted and a shade apart; uGrid: where the bars start, room x and y, and 1 for on)
        'if ( uGrid.z > 0.5 ) {',
        '  vec3 cgP = ( uRLInv * vec4( vRLWorld, 1.0 ) ).xyz;',
        '  vec2 cgT = ( vec2( cgP.x, - cgP.z ) - ' + (shared ? 'uRoomGrid' : 'uGrid.xy') + ' ) / 0.6, cgF = abs( fract( cgT - 0.5 ) - 0.5 ) * 0.6, cgW = max( fwidth( cgT ) * 0.6, vec2( 0.0004 ) ), cgI = floor( cgT );',
        '  vec2 cgB = clamp( ( 0.012 + 0.5 * cgW - cgF ) / cgW, 0.0, 1.0 ) * min( vec2( 1.0 ), 0.024 / cgW ), cgE = clamp( ( 0.0175 + 0.5 * cgW - cgF ) / cgW, 0.0, 1.0 ) * min( vec2( 1.0 ), 0.035 / cgW );',
        '  float cgBar = max( cgB.x, cgB.y ), cgEdge = max( cgE.x, cgE.y ), cgFar = 1.0 - smoothstep( 3.0, 9.0, length( vViewPosition ) );',
        '  float cgPit = smoothstep( 0.6, 0.74, texture2D( uGrain, cgP.xz * 2.7 ).g ) * cgFar, cgOwn = fract( sin( dot( cgI, vec2( 12.99, 78.23 ) ) ) * 437.5453 ) - 0.5;',
        '  diffuseColor.rgb *= 1.35;', // (it hangs in the light off the floor, not under a lamp of its own)
        '  vec3 cgC = diffuseColor.rgb * ( 0.93 + 0.035 * cgOwn - 0.2 * cgPit );',
        '  cgC = mix( cgC, diffuseColor.rgb * 0.62, cgEdge );',
        '  diffuseColor.rgb = mix( cgC, diffuseColor.rgb, cgBar );',
        '}',
      ].join('\n'))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = clamp( roughnessFactor + wrNear * uWear.y * ( ( wrG.r - 0.46 ) + 0.5 * ( wrG.g - 0.5 ) - 0.25 * wrG.b ), 0.05, 1.0 );')
      .replace('#include <normal_fragment_maps>', [
        '#include <normal_fragment_maps>',
        'if ( uPaint > 0.0 && wrNear > 0.0 ) {',
        // (the roller's stipple, half a millimeter deep; gone sooner than the rest, before it could shimmer)
        '  float ph = texture2D( uGrain, wrUv * 1.9 ).g * 0.00055 * uPaint * ( 1.0 - smoothstep( 1.5, 4.0, length( vViewPosition ) ) );',
        '  vec3 px = dFdx( - vViewPosition ), py = dFdy( - vViewPosition ), r1 = cross( py, normal ), r2 = cross( normal, px );',
        '  float pd = dot( px, r1 ) * ( gl_FrontFacing ? 1.0 : - 1.0 );',
        '  vec3 pg = abs( pd ) * normal - sign( pd ) * ( dFdx( ph ) * r1 + dFdy( ph ) * r2 );',
        '  if ( dot( pg, pg ) > 1e-20 ) { pg = normalize( pg ); if ( dot( pg, normal ) > 0.7 ) normal = pg; }',
        '}',
      ].join('\n'));
  };
  // (set: a room's own copy of it, lit by that room's lamps)
  F.material = (THREE, id, renderer, set) => {
    if (set) {
      if (!set.mats.has(id)) { const src = F.material(THREE, id, renderer), m = src.clone(); lit(THREE, m, MB.furnishMaterials.lib[id].finish, set, id); m.hookOf = (sh, on) => { const q = {}; lit(THREE, q, MB.furnishMaterials.lib[id].finish, on, id); q.onBeforeCompile(sh); }; m.share = { id, copy: F.wearOf(id, MB.furnishMaterials.lib[id].finish).copy || 0 }; set.mats.set(id, m); } // (share: js/room-batch.js)
      return set.mats.get(id);
    }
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
    lit(THREE, mat, f, null, id);
    if (f.glass) { mat.transparent = true; mat.opacity = f.opacity || 0.25; mat.depthWrite = false; mat.side = THREE.DoubleSide; }
    if (f.lit) {
      mat.emissive = new THREE.Color(1, 1, 1); mat.emissiveMap = mat.map; mat.emissiveIntensity = f.lit;
    }
    matCache.set(id, mat);
    return mat;
  };
  // (the shader's additions; the text of these functions is three's key to a program: the same for all sets)
  const lit = (THREE, mat, f, set, id) => {
    const worn = F.wearOf(id, f);
    if (f.lit) {
      // (brightest where it faces you, a globe's edge dimmer: a bulb is round, not a white disc)
      // (the glow takes each part's own color: a dark screen stays dark, a pink tube glows pink)
      mat.onBeforeCompile = (sh) => { envDiffuseShader(THREE, sh, set); F.roomLightShader(THREE, sh, { set }); sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_COLOR\n  totalEmissiveRadiance *= vColor.rgb;\n#endif\n  { float lf = clamp( dot( normalize( vNormal ), normalize( vViewPosition ) ), 0.0, 1.0 ); totalEmissiveRadiance *= 0.62 + 0.5 * lf * lf; }'); };
    } else mat.onBeforeCompile = (sh) => { envDiffuseShader(THREE, sh, set); F.roomLightShader(THREE, sh, { set }); F.wearShader(THREE, sh, worn); };
  };
  // F.glows(THREE, lamps): the soft glow in the air round each bare or hanging lamp ({at, color, power, size?}: the room's
  // frame), as one set of points facing you, hidden behind what stands before them
  let glowMat = null;
  F.glows = (THREE, lamps) => {
    if (!lamps.length) return null;
    if (!glowMat) glowMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uHigh: { value: 900 }, uGlow: { value: 0.2 } },
      vertexShader: 'attribute vec4 lamp; varying vec3 vC; uniform float uHigh; void main() { vec4 p = modelViewMatrix * vec4( position, 1.0 ); float d = length( p.xyz ); p.xyz *= 1.0 - 0.16 / max( d, 0.4 ); gl_Position = projectionMatrix * p; gl_PointSize = min( 1024.0, uHigh * projectionMatrix[ 1 ][ 1 ] * lamp.a / max( - p.z, 0.05 ) ); vC = lamp.rgb * smoothstep( 0.35, 1.1, d ) * ( 1.0 - smoothstep( 18.0, 30.0, d ) ); }',
      fragmentShader: 'varying vec3 vC; uniform float uGlow; void main() { float r = length( gl_PointCoord - 0.5 ) * 2.0; if ( r > 1.0 ) discard; float g = ( 1.0 - r ) * ( 1.0 - r ); gl_FragColor = vec4( vC * ( g * 0.45 + g * g * g * 0.9 ) * uGlow, 1.0 );\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    });
    const g = new THREE.BufferGeometry(), c = new THREE.Color(), pos = [], col = [];
    for (const l of lamps) { c.setHex(l.color != null ? l.color : 0xffe6c0).convertSRGBToLinear(); pos.push(...l.at); const k = Math.min(1.3, 0.55 + l.power * 0.08); col.push(c.r * k, c.g * k, c.b * k, l.size || 0.5); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('lamp', new THREE.Float32BufferAttribute(col, 4));
    const m = new THREE.Points(g, glowMat), v = new THREE.Vector2();
    m.name = 'glows'; m.renderOrder = 5; m.castShadow = m.receiveShadow = false;
    m.onBeforeRender = (rn) => { rn.getDrawingBufferSize(v); glowMat.uniforms.uHigh.value = v.y; };
    return m;
  };
  // A built spec's triangles grouped by material, as plain arrays (no three.js: the interiors' worker
  // makes these off the main thread): {pos, nrm, col, uv, groups: [[first, count, material]], meta,
  // tris}. built: F.build's result when the caller has it already.
  F.grouped = (spec, lod = 0, built = null) => {
    const { mesh: m, meta } = built || F.build(spec, lod);
    const n = m.count, order = [...new Set(m.mats)];
    const pos = new Float32Array(n * 9), nrm = new Float32Array(n * 9), col = new Float32Array(n * 9), uv = new Float32Array(n * 6);
    let o = 0;
    const groups = [];
    for (const id of order) {
      const start = o;
      // (copied a number at a time: slicing each triangle out allocated four arrays per triangle)
      const mp = m.pos, mn = m.nrm, mc = m.col, mu = m.uv;
      for (let t = 0; t < n; t++) {
        if (m.mats[t] !== id) continue;
        for (let k = 0, a = t * 9, b = o * 9; k < 9; k++) { pos[b + k] = mp[a + k]; nrm[b + k] = mn[a + k]; col[b + k] = mc[a + k]; }
        for (let k = 0, a = t * 6, b = o * 6; k < 6; k++) uv[b + k] = mu[a + k];
        o++;
      }
      groups.push([start, o - start, id]);
    }
    return { pos, nrm, col, uv, groups, meta, tris: n };
  };
  // A built spec as a THREE.Mesh: one geometry, a group per material. built: F.build's result, or
  // F.grouped's (from the worker), when the caller has it already.
  // F.shaded: F.grouped's with the piece's own corners darker (js/room-light.js), as a room shows it up close
  F.shaded = (spec, lod = 0, built = null) => { const G = F.grouped(spec, lod, built); return lod === 0 && MB.roomLight ? MB.roomLight.shadePiece(G) : G; };
  F.three = (THREE, spec, lod = 0, renderer = null, built = null, set = null) => {
    const G = built && built.groups ? built : F.shaded(spec, lod, built);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(G.pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(G.nrm, 3));
    g.setAttribute('color', new THREE.BufferAttribute(G.col, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(G.uv, 2));
    G.groups.forEach(([s, c], i) => g.addGroup(s * 3, c * 3, i));
    const mesh = new THREE.Mesh(g, G.groups.map(([, , id]) => F.material(THREE, id, renderer, set)));
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData = { spec, meta: G.meta, tris: G.tris };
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
    budget: { l0: 3400, l1: 400 },
    // combinations the rules must refuse (the checker tries each on the defaults)
    bad: [{ kind: 'side-chair', height: 'bar' }, { legs: 'pedestal', frame: 'wood' }, { kind: 'stool', height: 'bar', footrest: 'none' }, { back: 'spindle', frame: 'chrome' }, { seat: 'padded-round', cover: 'none' }, { kind: 'armchair', arms: 'none' }, { legs: 'three', frame: 'chrome' }],
    slots: {
      kind: ['stool', 'side-chair', 'armchair'],
      height: ['low', 'counter', 'bar'],
      frame: ['wood', 'chrome', 'powder', 'black-steel'],
      legs: ['four-straight', 'four-splayed', 'pedestal', 'sled', 'three'],
      seat: ['flat-wood', 'saddle', 'padded-round', 'padded-square', 'rattan'],
      back: ['none', 'low', 'ladder', 'spindle', 'solid', 'upholstered', 'tub'], // (tub: a padded band wrapped round a stool's seat)
      cover: ['none', 'vinyl', 'fabric', 'leather'],
      footrest: ['none', 'ring', 'rungs', 'bar'],
      arms: ['none', 'wood', 'padded'],
      feet: ['glides', 'felt', 'caps'],
      species: ['oak', 'beech', 'walnut', 'maple', 'cherry', 'pine', 'hinoki'],
      piping: ['yes', 'no'],
      // (late: every stool placed before it was added rolls, and is drawn, as it was)
      post: ['round', 'square'],
    },
    late: ['post'],
    dims: {
      seatH: (s) => HEIGHT[s.height] || HEIGHT.low,
      seatW: (s) => (s.kind === 'stool' ? [0.34, 0.42] : [0.42, 0.48]),
      seatD: (s) => (s.kind === 'stool' ? [0.34, 0.42] : [0.40, 0.45]),
      backH: (s) => (s.back === 'low' || s.back === 'tub' ? [0.16, 0.24] : s.kind === 'stool' ? [0.26, 0.36] : [0.36, 0.46]),
      rake: [4, 11],
    },
    // a combination that doesn't exist (k: only the rules about slots chosen so far, while rolling)
    rules(s) {
      const out = [], metal = METALS.includes(s.frame), padded = /padded/.test(s.seat) || s.back === 'upholstered' || s.back === 'tub' || s.arms === 'padded';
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
        if (def('post') && def('legs') && def('seat') && (s.post === 'square') !== (stool && s.legs === 'four-straight' && s.seat === 'padded-square')) out.push('square posts and a square frame go with a stool\'s square cushion, and only there');
        if (s.back === 'tub' && (!stool || (def('seat') && s.seat !== 'padded-round'))) out.push('a tub back wraps a stool\'s round cushion');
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
        // (only a stool that has its posts chosen: one saved before may have both, and stays)
        if (def('post') && s.footrest === 'ring' && s.seat === 'padded-square') out.push('a round footrest goes with a round seat');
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
      // (bar stools by the look of the place: a swivel seat on a post; bent steel with a plank seat; a square
      // padded seat on steel; a plain square seat on straight wood legs, at a Japanese counter)
      swivel: { kind: ['stool'], height: ['bar'], frame: ['chrome', 'black-steel'], legs: ['pedestal'], seat: ['padded-round'], cover: ['leather', 'vinyl', 'fabric'], back: ['none', 'low', 'tub'], footrest: ['ring'] },
      workshop: { kind: ['stool'], height: ['bar'], frame: ['powder', 'black-steel'], legs: ['four-splayed', 'four-straight'], seat: ['flat-wood'], back: ['none', 'low'], footrest: ['rungs', 'ring'], species: ['oak', 'walnut', 'pine'] },
      square: { kind: ['stool'], height: ['bar'], frame: ['black-steel', 'chrome'], legs: ['four-straight', 'sled'], seat: ['padded-square'], cover: ['leather', 'vinyl', 'fabric'], back: ['none', 'upholstered', 'low'], footrest: ['rungs', 'bar', 'none'] },
      counter: { kind: ['stool'], height: ['bar'], frame: ['wood'], legs: ['four-straight'], seat: ['padded-square'], cover: ['fabric', 'leather'], back: ['none', 'low', 'ladder'], footrest: ['rungs'], species: ['hinoki', 'oak', 'walnut', 'maple'] },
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
    const legR = metal ? (s.frame === 'black-steel' ? 0.011 : 0.0125) : stool ? 0.019 : 0.018, sqPost = s.post === 'square';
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
          if (sqPost && !metal) leg(m, a, b, legR * 0.84, legR * 0.84, kFrame, { square: true, round: 0.2, nc: hi ? 1 : 0 });
          else if (metal) leg(m, a, b, legR, legR, kFrame, { n: hi ? 12 : 5, square: sqPost || s.frame === 'black-steel', round: 0.2, nc: hi ? 1 : 0 });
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
    if (s.back === 'tub') {
      // a padded band hugging the seat from one arm round the back to the other
      const zl = under + 0.012, hz = (backTop - zl) / 2, t = 0.017, r = R + t - 0.004, a0 = -0.2, a1 = Math.PI + 0.2, n = hi ? 22 : 7;
      m.as('back.tub', coverMat, () => sweepPath(m, arcPath([0, 0, zl + hz], [1, 0, 0], [0, 1, 0], ring(r, 14), a0, a1, n), hi ? rrect(hz, t, t * 0.9, 3) : rrect(hz, t, 0, 0), kCover, [0, 0, 1]), { joint: true });
    } else if (s.back !== 'none') {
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
    if ((!stool || sqPost) && s.frame === 'wood') {
      const legsXY = sockets.map((k) => k.top);
      const pairs = [[0, 1], [2, 3], [0, 2], [1, 3]];
      pairs.forEach(([i, j], n) => {
        const a = legsXY[i], b = legsXY[j];
        const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, under - 0.035], d = unit(sub(b, a)), L = Math.hypot(...sub(b, a)) / 2;
        m.as('apron.' + n, s.species, () => K.wood(m, d, () => rbox(m, mid, d, L, unit(cross([0, 0, 1], d)), 0.009, [0, 0, 1], 0.033, hi ? 0.003 : 0, kWood)), { joint: true });
      });
    } else if ((!stool || sqPost) && metal && s.legs !== 'sled') {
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
            else if (sqPost) leg(m, A, B, 0.0105, 0.0105, kFrame, { square: true, round: 0.2, nc: hi ? 1 : 0 });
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
  // ==== 6.3 Tables =============================================================================
  // Skeleton: the top (its upper face at topH, W across x, D deep along y, t thick), the base under
  // it (four legs at the corners, a pedestal in the middle, trestles at the ends, hairpins, or a
  // booth's wall bracket and one leg at the aisle end). A booth table's back end (+y) is at the wall.
  const TOP_H = { dining: [0.72, 0.76], counter: [0.89, 0.94], bar: [1.02, 1.07], low: [0.30, 0.36], coffee: [0.45, 0.5] }; // (coffee: a snack bar's box-seat table, at the banquette)
  const LAMINATE = [0xb8282a, 0x2a8a88, 0xe8dcc0, 0x1e1e20, 0xd8a82a, 0x6a8ab0, 0xd0d2d0, 0x3a6a3a];
  const CLOTH = [0xf2efe8, 0xe8e0cc, 0x7a1e22, 0xf4f4f2, 0x2a3a5a];
  const STONE = { marble: [0xeeece6, 0xe2ded6, 0x2a2a2c], granite: [0xb0aca6, 0x3a3836, 0x8a7a6a], terrazzo: [0xe0dcd2, 0xc8c0b0] };
  F.family({
    id: 'table', name: 'Tables', kind: 'table',
    // (a checked cloth's squares and a grill's grate bars over the plain table's)
    budget: (s) => ({ l0: s.top === 'grill' || (s.top === 'tablecloth' && s.style === 'trattoria') ? 4000 : 2500, l1: 300 }),
    bad: [{ shape: 'round', base: 'trestle' }, { shape: 'booth', base: 'legs' }, { base: 'bracket', shape: 'square' }, { top: 'tablecloth', height: 'bar' }, { edge: 't-mold', top: 'wood' }, { base: 'pedestal-x', frame: 'wood' }, { height: 'low', base: 'pedestal-disc' }],
    slots: {
      shape: ['square', 'rectangle', 'round', 'booth'],
      height: ['dining', 'counter', 'bar', 'low', 'coffee'],
      top: ['wood', 'laminate', 'marble', 'granite', 'terrazzo', 'tablecloth', 'lacquer', 'glass', 'grill'],
      edge: ['square', 'rounded', 't-mold', 'bullnose'],
      base: ['legs', 'pedestal-x', 'pedestal-disc', 'trestle', 'hairpin', 'bracket'],
      frame: ['wood', 'iron', 'chrome', 'black-steel', 'powder'],
      feet: ['glides', 'levelers', 'felt'],
      species: ['oak', 'walnut', 'maple', 'cherry', 'pine', 'beech', 'hinoki'],
    },
    dims: {
      topH: (s) => TOP_H[s.height] || TOP_H.dining,
      W: (s) => (s.shape === 'rectangle' ? (s.height === 'coffee' ? [0.9, 1.2] : [1.1, 1.8]) : s.shape === 'round' ? (s.height === 'dining' || s.height === 'low' ? [0.6, 1.2] : [0.6, 0.8]) : s.shape === 'booth' ? [0.6, 0.76] : s.height === 'dining' || s.height === 'low' ? [0.6, 0.91] : [0.6, 0.76]),
      D: (s) => (s.shape === 'rectangle' ? (s.height === 'coffee' ? [0.5, 0.6] : [0.76, 0.91]) : s.shape === 'booth' ? [1.0, 1.4] : [s.W || 0.75, s.W || 0.75]),
      t: (s) => (s.top === 'grill' ? [0.03, 0.04] : s.top === 'glass' ? [0.032, 0.04] : s.top === 'lacquer' ? [0.025, 0.03] : s.top === 'laminate' ? [0.028, 0.032] : s.top === 'wood' ? (s.height === 'low' ? [0.022, 0.03] : [0.028, 0.045]) : s.top === 'tablecloth' ? [0.025, 0.03] : [0.02, 0.03]),
    },
    rules(s) {
      const out = [], def = (k) => s[k] !== undefined;
      if (def('height')) {
        if (s.shape === 'booth' && s.height !== 'dining') out.push('a booth table is dining height');
        if (s.height === 'low' && s.shape === 'booth') out.push('a chabudai is not a booth table');
        if ((s.height === 'counter' || s.height === 'bar') && s.shape === 'rectangle') out.push('a tall table is a small square or round');
        if (s.height === 'coffee' && s.shape === 'booth') out.push('a low table is not a booth table');
      }
      if (def('top')) {
        if (s.height === 'low' && s.top !== 'wood') out.push('a chabudai is wood');
        if (s.height === 'coffee' && !['wood', 'lacquer', 'glass', 'marble'].includes(s.top)) out.push('a low table is wood, lacquer, glass or marble');
        if ((s.top === 'lacquer' || s.top === 'glass') && s.height !== 'coffee') out.push('a lacquer or glass top is on a snack table');
        if (s.top === 'tablecloth' && s.height !== 'dining') out.push('a tablecloth is on a dining table');
        if (s.top === 'tablecloth' && s.shape === 'booth') out.push('no cloth in a booth');
        // (a yakiniku table: a gas grill set in the middle of a dark top, on four steel legs)
        if (s.top === 'grill' && (s.height !== 'dining' || !['square', 'rectangle'].includes(s.shape))) out.push('a grill is set in a square or oblong dining table');
      }
      if (def('edge')) {
        if (s.edge === 't-mold' && s.top !== 'laminate') out.push('a T-mold edge is on laminate');
        if (s.top === 'laminate' && s.edge !== 't-mold' && s.edge !== 'square') out.push('laminate is edged square or with a T-mold');
        if (s.edge === 'bullnose' && !['wood', 'marble', 'granite'].includes(s.top)) out.push('a bullnose is wood or stone');
        if (s.top === 'tablecloth' && s.edge !== 'square') out.push('under a cloth the edge is square');
        if (s.top === 'grill' && s.edge !== 'square') out.push('a grill table\'s top is edged square');
      }
      if (def('base')) {
        const b = s.base;
        if (b === 'bracket' && s.shape !== 'booth') out.push('a wall bracket holds a booth table');
        if (s.shape === 'booth' && !['pedestal-x', 'pedestal-disc', 'bracket'].includes(b)) out.push('a booth table stands on a pedestal or a bracket');
        if (b === 'trestle' && s.shape !== 'rectangle') out.push('trestles carry a long top');
        if (s.shape === 'rectangle' && /pedestal/.test(b)) out.push('one pedestal carries a small top');
        if (s.shape === 'round' && (b === 'hairpin' || b === 'trestle')) out.push('a round top is on legs or a pedestal');
        if (s.height === 'low' && b !== 'legs') out.push('a chabudai has short legs');
        if (s.height === 'coffee' && !['legs', 'hairpin', 'pedestal-disc'].includes(b)) out.push('a low table stands on legs or one pedestal');
        if (s.top === 'lacquer' && b !== 'legs') out.push('a lacquer table is lacquered to its feet');
        if ((s.height === 'counter' || s.height === 'bar') && (b === 'hairpin' || b === 'trestle')) out.push('a tall table is on a pedestal or legs');
        if (s.top === 'grill' && b !== 'legs') out.push('a grill table stands on four legs (the burner under its middle)');
      }
      if (def('frame')) {
        const b = s.base;
        if (/pedestal/.test(b) && !['iron', 'chrome', 'black-steel'].includes(s.frame)) out.push('a pedestal is cast iron or steel');
        if (b === 'hairpin' && !['black-steel', 'powder'].includes(s.frame)) out.push('hairpins are steel rod');
        if (b === 'trestle' && !['wood', 'black-steel'].includes(s.frame)) out.push('a trestle is wood or black steel');
        if (b === 'bracket' && !['black-steel', 'chrome'].includes(s.frame)) out.push('a booth bracket is steel');
        if (b === 'legs' && s.frame === 'iron') out.push('cast iron makes pedestals');
        if ((s.height === 'low' || (s.height === 'coffee' && b === 'legs')) && s.frame !== 'wood') out.push('a chabudai or a snack table is wood');
        if (s.top === 'grill' && !['black-steel', 'powder'].includes(s.frame)) out.push('a grill table\'s legs are steel');
        if (b === 'legs' && s.height !== 'dining' && s.height !== 'low' && s.height !== 'coffee' && s.frame === 'wood') out.push('tall tables stand on metal legs');
      }
      if (def('feet')) {
        if (/pedestal/.test(s.base) && s.base === 'pedestal-x' && s.feet !== 'levelers') out.push('an X foot ends in levelers');
        if (s.base === 'pedestal-disc' && s.feet !== 'glides') out.push('a disc base sits on its rim');
        if (s.feet === 'levelers' && s.base !== 'pedestal-x') out.push('levelers are on an X foot');
        if (s.feet === 'felt' && s.frame !== 'wood') out.push('felt pads go under wood');
        if ((s.base === 'hairpin' || s.base === 'bracket') && s.feet !== 'glides') out.push('a hairpin or a bracket has no feet to choose (glides as a placeholder)');
      }
      if (def('species')) {
        const wood = s.frame === 'wood' || s.top === 'wood';
        if (!wood && s.species !== 'oak') out.push('no wood, no species (oak as a placeholder)');
        if (s.height === 'low' && !['hinoki', 'walnut', 'cherry', 'maple', 'oak'].includes(s.species)) out.push('a chabudai is a fine wood');
        if (s.height === 'coffee' && !['walnut', 'oak', 'cherry'].includes(s.species)) out.push('a snack table is a dark wood');
      }
      return out;
    },
    styles: {
      diner: { shape: ['booth', 'square'], height: ['dining'], top: ['laminate'], edge: ['t-mold'], base: ['pedestal-x', 'pedestal-disc', 'bracket'], frame: ['chrome', 'black-steel'] },
      cafe: { shape: ['round', 'square'], height: ['dining'], top: ['marble', 'wood', 'laminate'], base: ['pedestal-x', 'pedestal-disc', 'hairpin', 'legs'], W: [0.6, 0.76] },
      bistro: { shape: ['round'], height: ['dining'], top: ['marble'], base: ['pedestal-disc', 'pedestal-x'], frame: ['iron'], W: [0.6, 0.76] },
      dining: { shape: ['rectangle', 'square'], height: ['dining'], top: ['wood'], base: ['legs', 'trestle'], frame: ['wood'] },
      restaurant: { shape: ['square', 'round', 'rectangle'], height: ['dining'], top: ['tablecloth'], base: ['legs', 'pedestal-x'] },
      fastfood: { shape: ['square', 'rectangle', 'booth'], height: ['dining'], top: ['laminate'], edge: ['square', 't-mold'], base: ['pedestal-x', 'legs', 'bracket'], frame: ['chrome', 'powder', 'black-steel'] },
      bar: { shape: ['round', 'square'], height: ['bar', 'counter'], top: ['wood', 'granite', 'laminate'], base: ['pedestal-x', 'pedestal-disc'] },
      izakaya: { shape: ['rectangle', 'square'], height: ['dining'], top: ['wood'], base: ['legs'], frame: ['wood'], species: ['hinoki', 'pine', 'maple', 'oak'] },
      chabudai: { shape: ['round', 'rectangle', 'square'], height: ['low'], top: ['wood'], base: ['legs'], frame: ['wood'], species: ['hinoki', 'walnut', 'cherry', 'oak'] },
      // (a red-sauce Italian place's tables under a checked cloth; a yakiniku table with its grill)
      trattoria: { shape: ['square', 'rectangle'], height: ['dining'], top: ['tablecloth'], edge: ['square'], base: ['legs'] },
      yakiniku: { shape: ['rectangle', 'square'], height: ['dining'], top: ['grill'], edge: ['square'], base: ['legs'], frame: ['black-steel', 'powder'] },
      // (a lounge's low tables: round on a post, square, or long on hairpins)
      lounge: { shape: ['round', 'square', 'rectangle'], height: ['coffee'], top: ['wood', 'glass', 'marble'], base: ['legs', 'hairpin', 'pedestal-disc'], frame: ['wood', 'black-steel', 'chrome', 'iron'], species: ['walnut', 'oak', 'cherry'] },
      snack: { shape: ['rectangle'], height: ['coffee'], top: ['wood', 'lacquer', 'glass'], edge: ['square', 'rounded'], base: ['legs'], frame: ['wood'], species: ['walnut', 'oak', 'cherry'] },
    },
    palette(s, r) {
      const st = SPECIES_STAIN[s.species] || ['natural'];
      const metal = s.frame === 'iron' ? 0x232426 : s.frame === 'chrome' ? 0xe8eaec : s.frame === 'black-steel' ? 0x2e2f31 : pick(METAL.powder, r);
      // (a snack table is dark: black lacquer, or a dark stain under its glass)
      const wood = STAIN[pick(st, r)], dark = s.top === 'lacquer' ? 0x141312 : s.height === 'coffee' ? STAIN[pick(['walnut', 'espresso', 'ebony'], r)] : wood;
      return {
        wood: dark,
        metal,
        top: s.top === 'laminate' ? pick(LAMINATE, r) : s.top === 'grill' ? pick([0x2a2826, 0x3a2e26, 0x1e1e20, 0x4a3a2e], r) : s.top === 'tablecloth' ? pick(CLOTH, r) : STONE[s.top] ? pick(STONE[s.top], r) : 0xffffff,
        glide: s.feet === 'felt' ? 0x5a5650 : 0x1e1e20,
      };
    },
    details(s) {
      const b = s.base;
      return ['top', s.edge === 't-mold' && 'edge.band', s.top === 'tablecloth' && 'cloth.skirt', s.top === 'glass' && 'glass', s.top === 'grill' && 'grill', s.top === 'grill' && 'grill.grate', s.top === 'grill' && 'grill.burner', s.top === 'grill' && 'grill.knob', s.style === 'trattoria' && s.top === 'tablecloth' && 'cloth.check',
        b === 'legs' && 'leg', b === 'legs' && s.frame === 'wood' && s.top !== 'tablecloth' && 'apron', b === 'legs' && 'glide',
        /pedestal/.test(b) && 'pedestal', /pedestal/.test(b) && 'spider', b === 'pedestal-x' && 'foot', b === 'pedestal-x' && 'leveler', b === 'pedestal-disc' && 'base',
        b === 'trestle' && 'trestle', b === 'trestle' && 'stretcher', b === 'trestle' && 'glide',
        b === 'hairpin' && 'hairpin', b === 'hairpin' && 'plate',
        b === 'bracket' && 'bracket', b === 'bracket' && 'leg'];
    },
    build: (s, lod, m) => buildTable(s, lod, m),
  });

  function buildTable(s, lod, m) {
    const hi = lod === 0;
    const W = s.W, D = s.D, t = s.t, top = s.topH, under = top - t;
    const round = s.shape === 'round', R = W / 2;
    const ring = (r, n) => (hi ? r : r / Math.cos(Math.PI / n));
    const kWood = lin(s.colors.wood), kMetal = lin(s.colors.metal), kTop = lin(s.colors.top), kGlide = lin(s.colors.glide);
    const frameMat = s.top === 'lacquer' ? 'gloss' : s.frame === 'wood' ? s.species : s.frame === 'chrome' ? 'chrome' : s.frame === 'powder' ? 'powder' : 'iron';
    const kFrame = s.frame === 'wood' ? kWood : kMetal;
    const topMat = s.top === 'wood' || s.top === 'glass' ? s.species : s.top === 'laminate' || s.top === 'lacquer' || s.top === 'grill' ? 'gloss' : s.top === 'tablecloth' ? 'fabric' : s.top;
    // (a trattoria's cloth: white, checked in red, green or blue; the style is set on the spec after its roll)
    const check = s.style === 'trattoria' && s.top === 'tablecloth' ? [0xb8282a, 0xb8282a, 0x2a6a3a, 0x2a3a6a][Math.round(W * 1000 + D * 7) % 4] : 0;
    const kT = s.top === 'wood' || s.top === 'glass' || s.top === 'lacquer' ? kWood : check ? lin(0xf4f2ec) : kTop;
    // ---- the top
    const er0 = s.edge === 'bullnose' ? t * 0.49 : s.edge === 'rounded' ? 0.008 : s.edge === 't-mold' ? 0.0015 : 0.003; // (L0's edge round)
    const cornerR = Math.max(s.shape === 'booth' ? 0.05 : s.height === 'low' ? 0.04 : 0.025, er0 + 0.015); // (the plan corner: at least 15 mm more than the edge round)
    const outline = round ? (hi ? circle(R, 40) : circle(ring(R, 12), 12).map(([x, y]) => [x * Math.cos(Math.PI / 12) - y * Math.sin(Math.PI / 12), x * Math.sin(Math.PI / 12) + y * Math.cos(Math.PI / 12)])) : // (L1: flats facing the axes, so its outline matches)
       (hi ? (q) => densify(q, 0.25) : (q) => q)(rrect(W / 2, D / 2, cornerR, hi ? 4 : 1)); // (L0's rounded edge in long thin faces: split the long sides)
    const er = hi ? er0 : 0;
    const gT = s.top === 'glass' ? 0.008 : 0; // (a glass sheet laid on a wood top: the wood stops under it)
    const topFn = () => slab(m, XY([0, 0, 0]), outline, under, top - gT, er, kT, { nE: s.edge === 'bullnose' ? 4 : s.edge === 'rounded' ? 2 : 1, nT: 1, inset: round ? 0 : cornerR - er });
    if (s.top === 'wood' || s.top === 'glass') K.wood(m, [1, 0, 0], () => m.as('top', topMat, topFn));
    else m.as('top', topMat, topFn);
    if (gT) {
      // the glass: a sheet on the wood, in from its edge past the round, its corners following the top's
      const gi = er + 0.006, gOut = round ? circle(ring(R - gi, 12), hi ? 40 : 12) : hi ? densify(rrect(W / 2 - gi, D / 2 - gi, cornerR - gi, 4), 0.25) : rrect(W / 2 - gi, D / 2 - gi, cornerR - gi, 1);
      m.as('glass', 'glass', () => slab(m, XY([0, 0, 0]), gOut, top - gT, top, hi ? 0.002 : 0, lin(0xc8dcd8), { nE: 1, nT: 1, inset: hi ? cornerR - gi - 0.002 : 0 }), { joint: true, sharp: true });
    }
    if (s.edge === 't-mold' && hi) {
      // the T-mold: a chrome band round the laminate's edge, a little proud of it and of the faces
      m.as('edge.band', 'chrome', () => sweepPath(m, offsetIn(outline, -0.0008).map(([x, y]) => [x, y, under + t / 2]), rrect(t / 2 + 0.0008, 0.0022, 0, 0), lin(0xe8eaec), [0, 0, 1], { closed: true, smooth: false }), { joint: true });
    }
    if (s.top === 'tablecloth') {
      // the cloth's skirt: hanging from the top's edge with a little flare, a hem at the bottom
      const drop = round ? 0.24 : 0.22;
      m.as('cloth.skirt', 'fabric', () => drape(m, outline, top, drop, check ? lin(check) : kTop, hi), { joint: true, solid: false });
      // (a checked cloth: its colored squares over the white top, every other one of a 10 cm grid)
      if (check && hi) {
        const cs = 0.1, nx = Math.floor((W - 0.02) / cs), ny = Math.floor((D - 0.02) / cs), kC = lin(check);
        m.as('cloth.check', 'fabric', () => {
          for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
            if ((i + j) % 2) continue;
            const x = -nx * cs / 2 + (i + 0.5) * cs, y = -ny * cs / 2 + (j + 0.5) * cs, e = cs / 2 - 0.001;
            if (round && Math.hypot(Math.abs(x) + cs / 2, Math.abs(y) + cs / 2) > R - 0.01) continue;
            rbox(m, [x, y, top + 0.001], [1, 0, 0], e, [0, 1, 0], e, [0, 0, 1], 0.001, 0, kC);
          }
        }, { joint: true, sharp: true, solid: false });
      }
    }
    if (s.top === 'grill') {
      // the grill set in the middle: a steel trim ring on the top, the dark grate in it with its bars,
      // the burner's can under the top, the gas knob on the near edge
      const rg = Math.max(0.13, Math.min(0.18, Math.min(W, D) * 0.2)), kSt = lin(0xd0d4d6), kIr = lin(0x26262a);
      m.as('grill', 'stainless', () => revolve(m, [0, 0, top - 0.002], [0, 0, 1], [[0, rg + 0.025], [0.008, rg + 0.022]], hi ? 32 : 10, kSt), { joint: true });
      m.as('grill.grate', 'iron', () => revolve(m, [0, 0, top + 0.006], [0, 0, 1], [[0, rg], [0.004, rg - 0.004]], hi ? 32 : 8, kIr), { joint: true });
      if (hi) for (let i = -3; i <= 3; i++) { const y = (i * rg) / 4.2, hw = Math.sqrt(Math.max(0, rg * rg - y * y)) - 0.01; if (hw > 0.02) m.as('grill.grate.bar', 'iron', () => rbox(m, [0, y, top + 0.0125], [1, 0, 0], hw, [0, 1, 0], 0.003, [0, 0, 1], 0.0025, 0, kIr), { joint: true, sharp: true }); }
      m.as('grill.burner', 'stainless', () => revolve(m, [0, 0, under - 0.13], [0, 0, 1], [[0, rg * 0.7], [0.132, rg * 0.85]], hi ? 20 : 6, kSt), { joint: true });
      // (the knob's box under the top's near edge, in front of the frame's rail)
      m.as('grill.knob.box', 'stainless', () => rbox(m, [0, -D / 2 + 0.037, under - 0.025], [1, 0, 0], 0.03, [0, 1, 0], 0.017, [0, 0, 1], 0.025, hi ? 0.002 : 0, kSt), { joint: true });
      if (hi) m.as('grill.knob', 'plastic', () => revolve(m, [0, -D / 2 + 0.021, under - 0.025], [0, -1, 0], [[0, 0.014], [0.01, 0.014], [0.017, 0.01]], 12, lin(0x1e1e20)), { joint: true });
    }
    // ---- the base
    const feet = [];
    const glideAt = (c, r) => feet.push({ c, r });
    const metal = s.frame !== 'wood';
    const legAt = [];
    if (s.base === 'legs') {
      const inset = s.top === 'tablecloth' ? 0.06 : 0.05;
      const legR = s.height === 'low' ? 0.02 : s.height === 'coffee' ? 0.022 : metal ? 0.016 : 0.025;
      const pts = round ? [0, 1, 2, 3].map((i) => { const a = Math.PI / 4 + (i * Math.PI) / 2; return [Math.cos(a) * R * 0.62, Math.sin(a) * R * 0.62]; })
        : [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy]) => [sx * (W / 2 - inset - legR), sy * (D / 2 - inset - legR)]);
      const glH = hi ? 0.008 : 0;
      pts.forEach(([x, y], i) => {
        const a = [x, y, glH], b = [x, y, under + 0.004];
        m.as('leg.' + i, frameMat, () => K.wood(m, [0, 0, 1], () => {
          if (metal) leg(m, a, b, legR, legR, kFrame, { n: hi ? 12 : 5, square: s.frame === 'black-steel', round: 0.2, nc: hi ? 1 : 0 });
          else if (s.height === 'low' || s.height === 'coffee') leg(m, a, b, legR, legR * 1.05, kFrame, { square: true, round: 0.2, nc: hi ? 1 : 0 });
          else leg(m, a, b, legR * 0.7, legR, kFrame, { square: true, round: 0.2, nc: hi ? 1 : 0 });
        }), { joint: true });
        legAt.push([x, y]);
        glideAt(a, legR);
      });
      // the apron: rails under the top joining the legs (wood); a metal frame's is a tube ring
      const ap = s.height === 'low' ? 0.045 : s.height === 'coffee' ? 0.06 : 0.08;
      const order = round ? [0, 1, 2, 3] : [0, 1, 3, 2]; // (round round the circle; square round the rectangle)
      // (none under a tablecloth: its skirt hides them)
      if (s.top !== 'tablecloth') order.forEach((i, n) => {
        const j = order[(n + 1) % 4];
        const a = legAt[i], b = legAt[j], d = unit([b[0] - a[0], b[1] - a[1], 0]), L = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2 - legR + 0.006; // (6 mm into each leg)
        const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, under - ap / 2 + 0.002];
        if (!metal) m.as('apron.' + n, s.species, () => K.wood(m, d, () => bar(m, sub(mid, scl(d, L)), add(mid, scl(d, L)), [0, 0, 1], ap / 2, 0.01, 0.003, kWood, hi)), { joint: true });
        else m.as('apron.' + n, frameMat, () => tube(m, [mid[0] - d[0] * L, mid[1] - d[1] * L, under - 0.014], [mid[0] + d[0] * L, mid[1] + d[1] * L, under - 0.014], 0.011, hi ? 8 : 3, kFrame), { joint: true });
      });
    } else if (/pedestal/.test(s.base)) {
      const colR = s.height === 'dining' ? 0.038 : 0.04;
      const span = round ? R : Math.min(W, D) / 2;
      const footR = s.base === 'pedestal-x' ? Math.max(0.24, span * (s.height === 'dining' ? 0.78 : 0.95)) : Math.max(0.2, span * (s.height === 'dining' ? 0.62 : 0.85));
      let colBase;
      if (s.base === 'pedestal-x') {
        // the X foot: two flat cast arms crossed, a leveler under each end
        const lvH = hi ? 0.012 : 0, armH = 0.045, armW = 0.03;
        for (const a of [Math.PI / 4, -Math.PI / 4]) {
          // (the second arm a millimeter in from top and bottom, so the crossed arms' faces are not in one plane)
          const d = [Math.cos(a), Math.sin(a), 0], hh = armH / 2 - (a > 0 ? 0 : 0.001);
          m.as('foot.' + (a > 0 ? 0 : 1), frameMat, () => bar(m, [-d[0] * footR, -d[1] * footR, lvH + armH / 2], [d[0] * footR, d[1] * footR, lvH + armH / 2], [0, 0, 1], hh, armW / 2, 0.004, kFrame, hi), { joint: true });
          for (const sg of [-1, 1]) {
            const c = [d[0] * sg * (footR - 0.03), d[1] * sg * (footR - 0.03), 0];
            if (hi) m.as('leveler', 'rubber', () => { revolve(m, c, [0, 0, 1], [[0, 0.02], [0.006, 0.022], [0.008, 0.008], [lvH + 0.002, 0.007]], 12, kGlide); }, { joint: true });
            else feet.push({ c, r: 0.022, none: true });
          }
        }
        colBase = lvH + armH - 0.004;
      } else {
        // the disc base: a heavy cast dome on a rubber rim
        const bR = footR;
        if (hi) m.as('base.ring', 'rubber', () => revolve(m, [0, 0, 0], [0, 0, 1], [[0, bR - 0.01], [0.005, bR - 0.006]], 28, kGlide), {});
        m.as('base', frameMat, () => revolve(m, [0, 0, hi ? 0.005 : 0], [0, 0, 1], hi ? [[0, bR], [0.008, bR + 0.002], [0.018, bR - 0.006], [0.035, bR * 0.5], [0.05, colR + 0.02], [0.06, colR + 0.012]] : [[0, ring(bR, 12)], [0.02, ring(bR - 0.004, 12)], [0.06, colR + 0.012]], hi ? 28 : 12, kFrame), { joint: true });
        colBase = 0.055;
      }
      // the column, and the spider (the plate and arms under the top)
      const spT = 0.012;
      m.as('pedestal', frameMat, () => revolve(m, [0, 0, colBase], [0, 0, 1], hi ? [[0, colR * 1.25], [0.03, colR], [under - spT - colBase - 0.03, colR], [under - spT - colBase + 0.002, colR * 1.2]] : [[0, colR], [under - spT - colBase + 0.002, colR]], hi ? 16 : 6, kFrame), { joint: true });
      const spR = Math.min(0.2, span * 0.55);
      [0, Math.PI / 2].forEach((a, i) => {
        // (the second arm a millimeter shallower, so the crossed arms' faces are not in one plane)
        const d = [Math.cos(a), Math.sin(a), 0], h = spT / 2 - i * 0.001;
        const zc = under + 0.001 - i * 0.001 - h;
        m.as('spider.' + i, frameMat, () => bar(m, [-d[0] * spR, -d[1] * spR, zc], [d[0] * spR, d[1] * spR, zc], [0, 0, 1], h, 0.016, 0.002, kFrame, hi), { joint: true });
      });
    } else if (s.base === 'trestle') {
      // an end frame each side: a foot along y on the floor, an upright, a cleat under the top; a
      // stretcher between the uprights
      const x0 = W / 2 - Math.min(0.3, W * 0.18), wood = s.frame === 'wood';
      const fw = wood ? 0.035 : 0.025, upT = wood ? 0.04 : 0.025, upW = wood ? 0.09 : 0.05;
      const glH = hi ? 0.006 : 0;
      for (const sx of [-1, 1]) {
        const x = sx * x0, fy = D / 2 - 0.08;
        m.as('trestle.foot.' + (sx > 0 ? 1 : 0), frameMat, () => K.wood(m, [0, 1, 0], () => bar(m, [x, -fy, glH + 0.03], [x, fy, glH + 0.03], [0, 0, 1], 0.03, fw, 0.005, kFrame, hi)), { joint: true });
        m.as('trestle.' + (sx > 0 ? 1 : 0), frameMat, () => K.wood(m, [0, 0, 1], () => rbox(m, [x, 0, (glH + 0.055 + under - 0.04) / 2], [0, 0, 1], (under - 0.04 - glH - 0.055) / 2 + 0.006, [1, 0, 0], upT / 2, [0, 1, 0], upW / 2, hi ? 0.004 : 0, kFrame)), { joint: true });
        m.as('trestle.cleat.' + (sx > 0 ? 1 : 0), frameMat, () => K.wood(m, [0, 1, 0], () => bar(m, [x, -(D / 2 - 0.06), under - 0.019], [x, D / 2 - 0.06, under - 0.019], [0, 0, 1], 0.02, fw, 0.004, kFrame, hi)), { joint: true });
        for (const sy of [-1, 1]) { const c = [x, sy * (fy - 0.03), 0]; if (hi) feet.push({ c, r: 0.016, box: [fw, 0.025] }); }
      }
      const sz = under * 0.42;
      const sL = x0 + upT / 2 - 0.006;
      m.as('stretcher', frameMat, () => K.wood(m, [1, 0, 0], () => bar(m, [-sL, 0, sz], [sL, 0, sz], [0, 0, 1], wood ? 0.04 : 0.02, wood ? 0.02 : 0.012, 0.004, kFrame, hi)), { joint: true });
    } else if (s.base === 'hairpin') {
      // four hairpin legs: a bent rod each, two prongs from a plate under the top meeting in a U on
      // the floor, splayed outward
      const rr = 0.0055, bend = 0.018;
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy], i) => {
        const px = sx * (W / 2 - 0.09), py = sy * (D / 2 - 0.09);
        const fx = px + sx * 0.03, fy = py + sy * 0.03;
        // prongs 0.1 apart along x at the plate, the U across x at the foot
        const A = [px - 0.05, py, under + 0.002], B = [px + 0.05, py, under + 0.002];
        const a = [fx - bend, fy, rr + bend], b = [fx + bend, fy, rr + bend];
        const pts = hi ? [A, a, ...arcPath([fx, fy, rr + bend], [1, 0, 0], [0, 0, 1], bend, Math.PI, 2 * Math.PI, 6).slice(1, -1), b, B] : [A, [fx - bend, fy, rr], [fx + bend, fy, rr], B]; // (L1: a flat bottom for the U)
        m.as('hairpin.' + i, frameMat, () => sweepPath(m, pts, hi ? circle(rr, 8) : rrect(rr, rr, 0, 0), kFrame, [0, 1, 0], { smooth: true, miter: true }), { joint: true });
        if (hi) m.as('plate.' + i, frameMat, () => rbox(m, [px, py, under - 0.003], [1, 0, 0], 0.07, [0, 1, 0], 0.035, [0, 0, 1], 0.003, hi ? 0.0015 : 0, kFrame), { joint: true });
      });
    } else if (s.base === 'bracket') {
      // a booth table: an L bracket screwed to the wall under the back end, one post at the aisle end
      const wy = D / 2;
      m.as('bracket', frameMat, () => {
        rbox(m, [0, wy - 0.005, under - 0.09], [1, 0, 0], 0.12, [0, 1, 0], 0.005, [0, 0, 1], 0.09, hi ? 0.002 : 0, kFrame);
        rbox(m, [0, wy - 0.15, under - 0.006 + 0.001], [0, 1, 0], 0.145, [1, 0, 0], 0.025, [0, 0, 1], 0.006, hi ? 0.002 : 0, kFrame);
      }, { joint: true, wall: true });
      const ly = -D / 2 + 0.16, legR = 0.032;
      m.as('leg', frameMat, () => revolve(m, [0, ly, 0], [0, 0, 1], hi ? [[0, 0.11], [0.006, 0.11], [0.012, legR * 1.3], [0.03, legR], [under - 0.012 - 0.002, legR], [under + 0.002 - 0.012, legR * 1.3]] : [[0, ring(0.11, 6)], [0.012, legR], [under - 0.01, legR]], hi ? 16 : 6, kFrame), { joint: true });
      m.as('leg.plate', frameMat, () => rbox(m, [0, ly, under - 0.006 + 0.001], [1, 0, 0], 0.07, [0, 1, 0], 0.07, [0, 0, 1], 0.006, hi ? 0.002 : 0, kFrame), { joint: true });
    }
    // glides under legs and trestle feet
    if (hi) for (const f of feet) {
      if (f.box) m.as('glide', s.feet === 'felt' ? 'felt' : 'plastic', () => rbox(m, [f.c[0], f.c[1], 0.003], [1, 0, 0], f.box[0] * 0.8, [0, 1, 0], f.box[1], [0, 0, 1], 0.003, 0.001, kGlide), {});
      else if (!f.none) m.as('glide', s.feet === 'felt' ? 'felt' : 'plastic', () => glide(m, f.c, f.r * 0.95, 0.01, kGlide, 12), {});
    }
    // ---- metadata
    const inner = round ? R * 0.68 : null;
    const rect = round ? [-inner, -inner, inner, inner] : [-W / 2 + 0.04, -D / 2 + 0.04, W / 2 - 0.04, D / 2 - 0.04];
    // (a grill table's free top: the ends past its trim ring)
    const rgS = Math.max(0.13, Math.min(0.18, Math.min(W, D) * 0.2)) + 0.04;
    const surfaces = s.top !== 'grill' ? [{ rect, z: top }] : W / 2 - 0.04 - rgS >= 0.1 ? [{ rect: [-W / 2 + 0.04, -D / 2 + 0.04, -rgS, D / 2 - 0.04], z: top }, { rect: [rgS, -D / 2 + 0.04, W / 2 - 0.04, D / 2 - 0.04], z: top }] : [];
    return {
      surfaces,
      wall: s.base === 'bracket',
      clearance: { front: 0.45, back: s.shape === 'booth' ? 0 : 0.45, side: 0.45 },
      probes: [
        { name: 'top height', x: round ? R * 0.3 : W * 0.2, y: round ? 0 : D * 0.2, range: TOP_H[s.height] },
        { name: 'top width', size: 'W', value: W, range: s.shape === 'booth' ? [0.6, 0.76] : s.shape === 'rectangle' ? (s.height === 'coffee' ? [0.9, 1.2] : [1.1, 1.8]) : [0.6, 1.2] },
      ],
    };
  }
})();
