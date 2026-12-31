// What a farm barn is built of inside, two families. `barnframe`: bay (one bay of the frame, front to back: posts, girts,
// plates, rafters, struts, a ridge), post (a post under the loft's edge with its braces and its stone), lamp (a barn light on
// its cord). `loftkit`: stair (a steep mill stair), ladder, rail, gate (a rail with a gate in it), hatch (a hay drop's lid),
// stage (the platform behind the hay door), track (the steel rail under the ridge), trolley (the carrier on it, its rope and
// hay fork).
// Looks: hewn (old brown oak, pegged), gray (weathered boards), sawn (new pine, steel plates and bolts), white (limewashed boards on aged dark timbers),
// log (peeled round logs). Front toward -y, back at +y. No words. BARNS_INSIDE_PLAN.md. F.barnKit is shared with
// js/furnish-stable.js. Loads after js/furnish-phones.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const F = G.MB.furnish, K = G.MB.meshkit, { looksOf, famIn, kind, dim, lin, X, Y, Z, NY, PI } = F.fitKit;
  const LOOKS = looksOf({
    hewn: { build: 'steel', a: 0x7e5c3e, b: 0x8a3a2c, mat: 0, body: 0x6e5038, base: 0x2b2826, ink: 0xe8dcc0, wash: 0xd8ccb4 },
    gray: { build: 'steel', a: 0x9a8d7c, b: 0x4a6a78, mat: 1, body: 0x8a7e6e, base: 0x34312e, ink: 0xece6d8, wash: 0xd6d0c4 },
    sawn: { build: 'steel', a: 0xc39c68, b: 0x3f7048, mat: 1, body: 0xb08a58, base: 0x4a4e52, ink: 0xf4ecd8, wash: 0xe4dac4 },
    white: { build: 'steel', a: 0x776552, b: 0x2f5f86, mat: 1, body: 0xe2dccd, base: 0x3a3d40, ink: 0xfaf6ea, wash: 0xeae6da },
    log: { build: 'steel', a: 0xa9773f, b: 0x9a4a2a, mat: 1, body: 0x8c6034, base: 0x2a2624, ink: 0xf0e2c4, wash: 0xdccaa8 },
  });
  const MATS = ['oak', 'pine'], zinc = lin(0xa4acb1), steel = lin(0xb4babf), rope = lin(0xb49a68), stone = lin(0x9a968c), warm = lin(0xffe2ae), galv = lin(0x9aa2a6);

  // what barn pieces are put together from
  const barnKit = (c) => {
    const { m, hi, V, C } = c, log = c.look === 'log', M = MATS[V.mat], r = F.rng((c.seed | 0) + 77), shade = (k = C.a, e = 0.16) => dim(k, 1 - e / 2 + e * r());
    // the fibre drawn long: on a thin stick or a pole the pattern of a wide board closes into rings. Each lies elsewhere in it
    let nth = 0; const wood = (d, f) => { const i0 = m.uv ? m.uv.length : 0; K.wood(m, d, f); if (!m.uv) return; const o = (nth++ * 0.377) % 1; for (let i = i0; i < m.uv.length; i += 2) { m.uv[i] = m.uv[i] * 0.22 + o; m.uv[i + 1] += o * 1.7; } };
    // a squared timber from a to b, w wide and t deep, its deep side along `up`
    const T = (n, a, b, w, t, k, o = {}) => { const d = K.unit(K.sub(b, a)), L = Math.hypot(...K.sub(b, a)), u0 = o.up || (Math.abs(d[2]) > 0.9 ? Y : Z), s = K.unit(K.cross(d, u0)), u = K.cross(s, d); const q = hi ? Math.min(0.02, Math.min(w, t) * 0.17) : 0, kk = k || shade();
      m.as(n, o.mat || M, () => wood(d, () => { if (!hi && L > Math.min(w, t) * 140) { for (const g of [0.25, 0.75]) K.rbox(m, K.add(a, d, L * g), d, L / 4, s, w / 2, u, t / 2, 0, kk); return; } if (!hi || L < Math.min(0.7, q * 180)) return K.rbox(m, K.scl(K.add(a, b), 0.5), d, L / 2, s, w / 2, u, t / 2, q, kk); const j = Math.ceil(L / Math.min(1.9, q * 190)); return K.sweepPath(m, Array.from({ length: j + 1 }, (_, i) => K.add(a, d, (L * i) / j)), K.rrect(w / 2, t / 2, q, 1), kk, s, { smooth: false }); }), { joint: true, wall: !!o.wall }); };
    // a peeled pole: a little thicker here and there
    const P = (n, a, b, q, k, sides = 12) => { const L = Math.hypot(...K.sub(b, a)), j = hi ? Math.max(3, Math.min(8, Math.round(L / 0.6))) : 1, kk = k || shade(); m.as(n, M, () => wood(K.sub(b, a), () => K.sweepPath(m, Array.from({ length: j + 1 }, (_, i) => K.add(a, K.sub(b, a), i / j)), K.circle(q, hi ? sides : q > 0.07 ? 7 : 5), kk, Math.abs(b[2] - a[2]) > 0.9 * L ? X : Z, { scale: Array.from({ length: j + 1 }, () => (hi ? 0.95 + 0.09 * r() : 1)) })), { joint: true }); };
    const Rd0 = c.Rd, B0 = c.B, woody = /^(oak|pine)$/; c.Rd = (n, mat, a, b, ...o) => (woody.test(mat) ? wood(K.sub(b, a), () => Rd0(n, mat, a, b, ...o)) : Rd0(n, mat, a, b, ...o)); c.B = (n, mat, x0, x1, y0, y1, z0, z1, ...o) => { if (!woody.test(mat)) return B0(n, mat, x0, x1, y0, y1, z0, z1, ...o); const l = [x1 - x0, y1 - y0, z1 - z0], i = l.indexOf(Math.max(...l)); return wood([X, Y, Z][i], () => B0(n, mat, x0, x1, y0, y1, z0, z1, ...o)); };
    // a member: a pole where the barn is of logs, else a timber
    const W = (n, a, b, w, t, o = {}) => (log && !o.sq ? P(n, a, b, Math.max(w, t) * 0.52, o.k, o.sides) : T(n, a, b, w, t, o.k, o));
    // boards side by side filling x0..x1, z0..z1 (upright) or lying along x; y0..y1 thick. gap between them
    const boards = (n, x0, x1, y0, y1, z0, z1, o = {}) => { const up = o.up !== false, A = up ? x0 : z0, E = up ? x1 : z1, q = hi ? Math.max(1, Math.round((E - A) / (o.w || 0.16))) : 1, g = hi ? (o.gap != null ? o.gap : 0.005) : 0, s = (E - A) / q; for (let i = 0; i < q; i++) { const a = A + i * s + (i ? g / 2 : 0), b = A + (i + 1) * s - (i < q - 1 ? g / 2 : 0), e = o.wavy && hi ? r() * o.wavy : 0, k = shade(o.k, o.vary != null ? o.vary : 0.24); if (up) c.B(n, o.mat || M, a, b, y0, y1, z0, z1 - e, k, 0.004); else c.B(n, o.mat || M, x0, x1 - e, y0, y1, a, b, k, 0.004); } };
    // the same lying flat, their length along y (or x)
    const deck = (n, x0, x1, y0, y1, z0, z1, o = {}) => { const ax = !!o.x, A = ax ? y0 : x0, E = ax ? y1 : x1, q = hi ? Math.max(1, Math.round((E - A) / (o.w || 0.18))) : 1, g = hi ? 0.006 : 0, s = (E - A) / q; for (let i = 0; i < q; i++) { const a = A + i * s + (i ? g / 2 : 0), b = A + (i + 1) * s - (i < q - 1 ? g / 2 : 0), k = shade(o.k, 0.22); if (ax) c.B(n, o.mat || M, x0, x1, a, b, z0, z1, k, 0.004); else c.B(n, o.mat || M, a, b, y0, y1, z0, z1, k, 0.004); } };
    // the head of a bolt, a peg or a nail plate at p, looking along ax
    const bolt = (n, p, ax, q = 0.014, k) => { if (hi) c.Lt(n, 'iron', p, ax, [[-0.004, q * 1.5], [0.004, q * 1.5], [0.0045, q], [0.016, q * 0.94], [0.018, q * 0.6]], k || C.base, 8); };
    const peg = (n, p, ax, q = 0.013) => { if (hi) c.Lt(n, M, p, ax, [[-0.004, q], [0.014, q], [0.017, q * 0.7]], dim(C.a, 0.72), 8); };
    const fix = (n, p, ax) => (log ? 0 : V.mat === 0 ? peg(n, p, ax) : bolt(n, p, ax));
    // a strap hinge on a face looking to -y: from its pin at (x, z) along dir, L long; and a hook-and-eye or a wooden button
    const strap = (n, x, y, z, L, dir, k = C.base) => { const s = (u, v) => [x + dir * u, z + v]; c.slab(n, 'iron', y - 0.006, y + 0.0005, [s(0, -0.022), s(L * 0.88, -0.013), s(L, 0), s(L * 0.88, 0.013), s(0, 0.022)], k); if (!hi) return; c.Lt(n, 'iron', [x - dir * 0.006, y - 0.004, z - 0.034], Z, [[0, 0.011], [0.068, 0.011]], k, 8); for (const u of [0.18, 0.5, 0.8]) c.Lt(n, 'iron', [x + dir * L * u, y - 0.0055, z], NY, [[0, 0.007], [0.0035, 0.006], [0.006, 0.003]], k, 6); };
    const hang = (n, x, y, z0, z1, q = 0.006, k = rope, mat = 'fabric') => c.Rd(n, mat, [x, y, z0], [x, y, z1], q, k, 6);
    // a coil of rope lying flat or hung: at p, its axis ax
    const coil = (n, p, ax, R, q, turns, k = rope) => { for (let i = 0; i < (hi ? turns : 1); i++) c.O(n, 'fabric', K.add(p, K.scl(ax, i * q * 1.7)), ax, R * (1 - 0.05 * ((i * 2) % 3)), hi ? q : q * 1.6, dim(k, 0.92 + 0.12 * r()), 22, 7); };
    // a brace between two members, cut straight, in the plane of a and b
    return Object.assign(c, { T, P, W, wood, board: c.look === 'white' ? lin(V.body) : C.a, boards, planks: deck, bolt, peg, fix, strap, hang, coil, shade, M, log, rr: r, zinc, steelK: steel, ropeK: rope, stoneK: stone, galvK: galv });
  };
  F.barnKit = { LOOKS, of: barnKit, zinc, steel, rope, stone, galv, warm };

  // ---- the roof's line inside: [x from the middle, z], from the eave to the ridge ---------------------------------------------
  F.barnKit.roofLine = (roof, w, e, h) => { const X0 = w / 2, R = h - e; return roof === 'gambrel' ? [[X0, e], [X0 * 0.58, e + R * 0.68], [0, h]] : [[X0, e], [0, h]]; };

  const pal = (s, q) => ({ wood: F.STAIN.natural, body: 0xffffff, seed: Math.floor(q() * 1e9) }), start = F.museumKit.start;
  const done = (o) => Object.assign({ mount: 'floor', clearance: { front: 0, back: 0, side: 0 }, probes: [], surfaces: [] }, o);
  F.family({
    id: 'barnframe', name: 'Barn frame', kind: 'display', budget: (s) => ({ bay: { l0: 26000, l1: 2600 }, post: { l0: 6000, l1: 700 }, lamp: { l0: 5000, l1: 600 } })[s.kind],
    slots: { kind: ['bay', 'post', 'lamp'], look: LOOKS, roof: ['gable', 'gambrel', 'flat'], way: ['none', 'left'] }, // (way: the big doors in the wall on its left)
    dims: { w: (s) => ({ bay: [5.3, 17.4], post: [0.9, 1.5], lamp: [0.34, 0.44] })[s.kind], d: (s) => ({ bay: [1.1, 6.6], post: [0.29, 0.34], lamp: [0.34, 0.44] })[s.kind], e: (s) => (s.kind === 'bay' ? [2.6, 7.6] : [1, 1]), h: (s) => (s.kind === 'bay' ? (s.roof === 'flat' ? [s.e + 0.02, s.e + 0.02] : s.roof === 'gambrel' ? [s.e + s.w * 0.42, s.e + s.w * 0.52] : [s.e + s.w * 0.3, s.e + s.w * 0.4]) : s.kind === 'post' ? [2.4, 4.2] : [0.7, 2.6]) },
    rules: () => [], styles: { barn: { kind: ['bay', 'post', 'lamp'], look: LOOKS, way: ['none', 'left'] } }, palette: pal,
    details: (s) => ({ bay: ['timber', 'rafter'], post: ['timber', 'stone'], lamp: ['shade', 'guard', 'cord'] })[s.kind],
    build: (s, lod, m) => { const c = barnKit(start(s, lod, m)); return FRAME[s.kind](c, s); },
  });
  const FRAME = {
    // a flat roof's bay: a post at each wall and one in the middle where it is wide, a girder over them on corbels, joists along the building
    flat(c, s) {
      const { hi, W, T, D, log, fix } = c, X0 = s.w / 2, y0 = -D / 2, y1 = D / 2, h = s.h, yb = y1 - 0.1, jt = 0.17, gt = 0.26, zj = h - jt / 2, zg = h - jt + 0.004 - gt / 2, zu = zg - gt / 2, post = log ? 0.2 : 0.17, zd = Math.min(4, h - 0.65) + 0.1;
      W('timber', [-X0 + 0.001, yb, zg], [X0 - 0.001, yb, zg], 0.16, gt, { up: Z });
      for (const g of [-1, 1]) {
        const px = g * (X0 - post / 2 - 0.002); W('timber', [px, yb, 0], [px, yb, zu + 0.003], post, post, { up: X });
        for (let z = 0.5, i = 0; z < zu - 0.45; z += i++ ? 0.95 : 1.72) if (s.way !== 'left' || g > 0 || z > zd + 0.2) T('timber', [g * (X0 - 0.024), y0, z], [g * (X0 - 0.024), y1, z], 0.046, 0.12, null, { up: Z, r: 0.005 });
        if (!hi) continue; const q = Math.min(1.05, X0 * 0.3); T('timber', [px - g * post * 0.42, yb, zu - q], [px - g * (post * 0.42 + q), yb, zu + 0.006], 0.085, 0.12, null, { up: Z }); for (const t of [0.1, 0.9]) fix('peg', [px - g * (post * 0.42 + q * t), yb - 0.043, zu - q * (1 - t)], NY);
      }
      const n = Math.max(6, Math.round(s.w / 0.62)); for (let i = 0; i < n; i++) { const x = -X0 + 0.055 + ((s.w - 0.11) * i) / (n - 1); T('rafter', [x, y0, zj], [x, y1, zj], 0.055, jt, null, { up: Z, r: 0.005 }); if (hi && i) { const g = (s.w - 0.11) / (n - 1); T('rafter', [x - g + 0.026, yb, zj], [x - 0.026, yb, zj], 0.045, jt - 0.012, null, { up: Z, r: 0.004 }); } } // (blocking between the joists over the girder)
      return done({ wall: true });
    },
    bay(c, s) {
      if (s.roof === 'flat') return FRAME.flat(c, s);
      const { hi, W, T, P, D, log, fix, C } = c, X0 = s.w / 2, y0 = -D / 2, y1 = D / 2, e = s.e, h = s.h, L = F.barnKit.roofLine(s.roof, s.w, e, h), t = log ? 0.13 : 0.15, yb = y1 - 0.1, segs = L.slice(1).map((B, i) => { const A = L[i], l = Math.hypot(B[0] - A[0], B[1] - A[1]); return { A, B, l, c: (A[0] - B[0]) / l, s: (B[1] - A[1]) / l }; });
      const under = (x) => { for (const q of segs) if (x <= q.A[0] + 1e-6 && x >= q.B[0] - 1e-6) return q.A[1] + ((q.A[0] - x) * q.s) / q.c - t / q.c; return h - t; };
      // the plates the rafters stand on, the posts under them, a girt here and there for the wall's boards
      const pw = 0.18, zp = e - segs[0].c * t + 0.004, ph = 0.2, post = log ? 0.2 : 0.17;
const zd = Math.min(4, e - 0.6) + 0.1, low = e < 3.3; if (s.way === 'left' && !low) T('timber', [-X0 + 0.06, y0, zd], [-X0 + 0.06, y1, zd], 0.11, 0.18, null, { up: Z }); // (over the big doors: nothing across them)
      for (const g of [-1, 1]) {
        const x = g * (X0 - pw / 2); W('timber', [x, y0, zp - ph / 2], [x, y1, zp - ph / 2], pw, ph, { up: Z }); const px = g * (X0 - post / 2); W('timber', [px, yb, 0], [px, yb, zp - ph + 0.003], post, post, { up: X });
        for (let z = 0.5, i = 0; z < zp - 0.45; z += i++ ? 0.95 : 1.72) if (s.way !== 'left' || g > 0 || z > zd + 0.2) T('timber', [g * (X0 - 0.024), y0, z], [g * (X0 - 0.024), y1, z], 0.046, 0.12, null, { up: Z, r: 0.005 });
        // (knee braces along the wall, from the post up to the plate; none over the door of a low room)
        const q = Math.min(1.0, D * 0.36); if (s.way !== 'left' || g > 0 || e > 4) T('timber', [px, yb - 0.05, zp - ph - q], [px, yb - q - 0.03, zp - ph + 0.01], 0.075, 0.12, null, { up: Z }); for (const z of [zp - ph - q + 0.12, zp - ph - q + 0.2]) fix('peg', [g * (X0 - post - 0.0005), yb - 0.03, z], [-g, 0, 0]);
        // a strut from the post up under the rafters: it carries them in place of a beam across the loft
        const xr = X0 - (log ? 0.1 : 0.09) - Math.min(1.7, X0 * 0.27), zr = under(xr) + 0.01, za = Math.max(e * 0.62, zr - 2.6); W('timber', [g * (X0 - post * 0.6), yb, za], [g * xr, yb, zr], 0.09, 0.14, { up: Z }); for (const v of [0.12, 0.88]) { const x9 = X0 - post * 0.6 + (xr - X0 + post * 0.6) * v, z9 = za + (zr - za) * v; fix('peg', [g * x9, yb - 0.0455 - (log ? 0.028 : 0), z9], NY); }
      }
      // the purlins half way up, a collar between them, the ridge
      const xk = s.roof === 'gambrel' ? L[1][0] : X0 * 0.46, zk = under(Math.min(X0, xk + 0.08)) + 0.004; for (const g of [-1, 1]) W('timber', [g * xk, y0, zk - 0.1], [g * xk, y1, zk - 0.1], 0.16, 0.2, { up: Z });
      const zc = zk - (log ? 0.34 : 0.31); W('timber', [-xk - 0.24, yb - 0.09, zc], [xk + 0.24, yb - 0.09, zc], 0.07, 0.2, { up: Z }); for (const g of [-1, 1]) { T('timber', [g * xk, yb - 0.09, zc - 0.06], [g * xk, yb - 0.09, zk - 0.19], 0.11, 0.14, null, { up: X }); for (const u of [-0.1, 0.1]) fix('peg', [g * xk + u, yb - (log ? 0.2 : 0.1255), zc + 0.03 * (u > 0 ? 1 : -1)], NY); if (hi) T('timber', [g * (xk - 0.1), yb - 0.06, zc + 0.02], [g * (xk - 1.0), yb - 0.06, under(xk - 1.0) - (s.roof === 'gambrel' ? 0.045 : 0.022)], 0.06, 0.11, null, { up: Z }); }
      T('timber', [0, y0, h - 0.17], [0, y1, h - 0.17], 0.04, 0.27, null, { up: Z, r: 0.004 });
      // the rafters, two feet apart, a doubled pair at the bent
      const n = Math.max(3, Math.round(D / 0.62)); for (let i = 0; i < n; i++) { const y = y0 + ((i + 0.5) * D) / n; for (const g of [-1, 1]) segs.forEach((q, j) => { const nx = -q.s, nz = -q.c, o = 0.028 * (j ? 1 : -1), a = [q.A[0] + (nx * t) / 2, q.A[1] + (nz * t) / 2]; let b = [q.B[0] + (nx * t) / 2, q.B[1] + (nz * t) / 2]; if (j === segs.length - 1) { const u = ((log ? 0.004 : 0.019) + (q.s * t) / 2 - b[0]) / q.c; b = [b[0] + u * q.c, b[1] - u * q.s]; } const A9 = [g * a[0], y + o, a[1]], B9 = [g * b[0], y + o, b[1]]; if (log) P('rafter', A9, B9, t / 2, null, 9); else T('rafter', A9, B9, 0.052, t, null, { up: Z, r: 0.005 }); }); }
      return done({ wall: true });
    },
    post(c, s) {
      const { W, T, fix, B, hi, H, C, log, rr } = c, p = log ? 0.2 : 0.18; if (hi) c.slab('stone', 'stone', -s.d / 2, s.d / 2, [[-0.17, 0], [0.17, 0], [0.16, 0.1], [0.12, 0.13], [-0.13, 0.125], [-0.165, 0.09]], dim(c.stoneK, 0.9 + 0.2 * rr())); else B('stone', 'stone', -0.17, 0.17, -s.d / 2, s.d / 2, 0, 0.13, c.stoneK);
      W('timber', [0, 0, 0.122], [0, 0, H - 0.2], p, p, { up: X }); T('timber', [-s.w / 2, 0, H - 0.1], [s.w / 2, 0, H - 0.1], 0.17, 0.2, null, { up: Z });
      const q = s.w / 2 - 0.1; for (const g of [-1, 1]) { T('timber', [g * p * 0.42, 0, H - 0.2 - q], [g * (q + 0.02), 0, H - 0.196], 0.075, 0.11, null, { up: Z }); fix('peg', [g * (p * 0.42 + 0.09), -0.0378, H - 0.2 - q + 0.1], NY); fix('peg', [g * (q - 0.06), -0.0378, H - 0.28], NY); }
      if (hi) { fix('peg', [0, -0.0855, H - 0.13], NY); for (const z of [0.9, 1.45, 1.62]) c.Lt('nail', 'iron', [(rr() * 0.08 - 0.04) * (log ? 0.4 : 1), -p / 2 + (log ? 0.007 : 0.003), z], NY, [[0, 0.004], [0.034, 0.004], [0.036, 0.006]], C.base, 6); }
      return done({ clearance: { front: 0.3, back: 0, side: 0 } });
    },
    lamp(c, s) {
      const { Lt, Rd, O, hi, H, C } = c, w = s.w, R = w / 2 - 0.004, k = c.look === 'white' ? lin(0xf0ece0) : c.look === 'sawn' ? galv : c.look === 'log' ? lin(0x7a3a26) : c.look === 'gray' ? lin(0x35506a) : lin(0x2f5a44), z = 0.17;
      c.m.as('canopy', 'iron', () => K.revolve(c.m, [0, 0, H - 0.026], Z, [[0, 0.03], [0.006, 0.052], [0.026, 0.056]], hi ? 16 : 8, C.base), { joint: true, wall: true }); Rd('cord', 'rubber', [0, 0, z + 0.2], [0, 0, H - 0.02], 0.006, lin(0x201e1c), 6);
      Lt('shade', 'gloss', [0, 0, z], Z, [[0.0, R], [0.012, R], [0.03, R * 0.94], [0.085, R * 0.62], [0.118, R * 0.32], [0.135, 0.042], [0.19, 0.036], [0.215, 0.02]], k, 28); O('shade.rim', 'gloss', [0, 0, z + 0.004], Z, R - 0.004, 0.0065, dim(k, 0.86), 28, 7);
      Lt('shade.in', 'gloss', [0, 0, z - 0.0035], Z, [[0, R - 0.012], [0.004, R - 0.012]], lin(0xf2ecdc), 24); Lt('bulb', 'lamp', [0, 0, z - 0.1], Z, [[0, 0.004], [0.006, 0.026], [0.028, 0.042], [0.056, 0.04], [0.082, 0.024], [0.098, 0.02]], warm, 14);
      const n = hi ? 6 : 3; for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, u = Math.cos(a), v = Math.sin(a), P = (q, zz) => [u * q, v * q, zz]; c.Sw('guard', 'iron', [P(0.082, z + 0.002), P(0.086, z - 0.05), P(0.07, z - 0.11), P(0.036, z - 0.145), P(0.002, z - 0.156)], 0.0034, C.base, null, 5); }
      for (const [q, zz] of [[0.0855, z - 0.045], [0.066, z - 0.115]]) O('guard', 'iron', [0, 0, zz], Z, q, 0.0034, C.base, 20, 5); Lt('guard', 'iron', [0, 0, 0], Z, [[0, 0.004], [0.004, 0.012], [0.018, 0.012]], C.base, 8);
      return done({ mount: 'ceiling', wall: true, lights: [{ p: [0, 0, z - 0.09], color: 0xffe2b4, power: 7.5, range: 10 }] });
    },
  };

  // ---- the everyday door in a barn's front: boards in two layers, their joints apart so that no light comes through, ledges and a brace behind, strap hinges outside (its hinge at
  // -x, the outside toward -y; s.paint: the outside's color as the building has it, linear)
  function leaf(c, s) {
    const { x0, x1, H, B, T, boards, hi, look, shade, C } = c, f = -0.017, bk = 0.017, paint = s.paint || null, w = x1 - x0, q = look === 'log' ? 0.2 : look === 'gray' ? 0.17 : 0.14;
    boards('board', x0, x1, f, 0.0005, 0, H, { w: q, vary: paint ? 0.12 : 0.22, k: paint || c.board }); if (hi) { const n = Math.max(1, Math.round(w / q)); for (let i = 1; i < n; i++) { const x = x0 + (w * i) / n; B('board', c.M, x - 0.0065, x + 0.0065, -0.0125, -0.0004, 0.003, H - 0.003, dim(paint || c.board, 0.1), 0); } } /* (dark down in the joints, or the lit back shows through them) */ boards('board', x0 + 0.002, x1 - 0.002, 0, bk, 0.002, H - 0.002, { w: q * 1.18, k: c.board }); const kl = () => (look === 'white' ? dim(c.board, 0.9 + 0.1 * c.rr()) : shade(C.a, 0.2));
    const zs = look === 'gray' || look === 'log' ? [0.24, H - 0.26] : [0.24, H * 0.52, H - 0.26]; for (const z of zs) B('ledge', c.M, x0 + 0.03, x1 - 0.03, bk - 0.0005, bk + 0.026, z - 0.065, z + 0.065, kl(), 0.005);
    for (let i = 0; i + 1 < zs.length; i++) { const up = 1; T('ledge', [up * (x0 + 0.09), bk + 0.0115, zs[i] + 0.05], [up * (x1 - 0.09), bk + 0.0115, zs[i + 1] - 0.05], 0.022, 0.1, kl(), { up: Z, r: 0.004 }); }
    if (hi) for (const z of zs) for (let i = 0; i < 6; i++) c.Lt('nail', 'iron', [x0 + 0.08 + ((w - 0.16) * i) / 5, bk + 0.0255, z + (i % 2 ? 0.03 : -0.03)], Y, [[-0.002, 0.007], [0.001, 0.007], [0.0025, 0.004]], C.base, 7);
    // outside: long strap hinges, a thumb latch on its plate, a pull; inside the bar of the latch in its keeper
    for (const z of [0.24, H - 0.26]) c.strap('hinge', x0 + 0.012, f, z, w * 0.62, 1); const xl = x1 - 0.075, zl = 1.02;
    c.slab('latch', 'iron', f - 0.005, f + 0.001, [[xl - 0.024, zl - 0.13], [xl, zl - 0.16], [xl + 0.024, zl - 0.13], [xl + 0.024, zl + 0.13], [xl, zl + 0.17], [xl - 0.024, zl + 0.13]], C.base); c.Sw('latch', 'iron', [[xl, f - 0.002, zl - 0.1], [xl, f - 0.042, zl - 0.075], [xl, f - 0.05, zl], [xl, f - 0.042, zl + 0.075], [xl, f - 0.002, zl + 0.1]], 0.0075, C.base, null, 8); if (hi) B('latch', 'iron', xl - 0.014, xl + 0.014, f - 0.036, f - 0.002, zl + 0.112, zl + 0.119, dim(C.base, 1.3), 0.002);
    B('latch', 'iron', xl - 0.16, x1 - 0.004, bk + 0.004, bk + 0.012, zl + 0.17, zl + 0.2, C.base, 0.002); B('latch', 'iron', xl - 0.05, xl - 0.03, bk - 0.001, bk + 0.02, zl + 0.15, zl + 0.22, dim(C.base, 1.2), 0.002); if (hi) c.Lt('latch', 'iron', [xl - 0.145, bk + 0.0, zl + 0.185], Y, [[0, 0.014], [0.014, 0.014], [0.018, 0.009]], C.base, 10);
    return done({ wall: true });
  }

  // ---- the steel door of a milk house or a workshop: a flush leaf, painted (outside as the building has it, s.paint), a steel
  // plate at its foot both sides, lever handles, butt hinges at -x, a closer over it on the inside
  function metal(c, s) {
    const { x0, x1, H, B, hi, look } = c, w = x1 - x0, st = lin(0xc4c8ca), out = s.paint || lin(0xb9bec0), k = lin({ hewn: 0xd8dad4, gray: 0xb8c0c2, sawn: 0xc8ccc8, white: 0xe6e8e4, log: 0xb4bcae }[look]), L = c.Lt;
    B('board', 'powder', x0, x1, -0.022, 0.0005, 0, H, out, 0.003); B('board', 'powder', x0, x1, 0, 0.022, 0, H, k, 0.003); if (hi) for (const [g, kk] of [[-1, out], [1, k]]) for (const [a, b] of [[0.36, H * 0.44], [H * 0.56, H - 0.24]]) { // (two panels pressed into each face of it, a finger's width of bead round them)
      const y = g * 0.022, y9 = [Math.min(y - g * 0.001, y + g * 0.002), Math.max(y - g * 0.001, y + g * 0.002)], p = x0 + 0.15, q = x1 - 0.17; for (const x of [p, q]) B('board', 'powder', x - 0.009, x + 0.009, ...y9, a, b, dim(kk, 0.85), 0); for (const z of [a, b]) B('board', 'powder', p + 0.0085, q - 0.0085, ...y9, z - 0.009 + (z === a ? 0.009 : -0.009), z + 0.009 + (z === a ? 0.009 : -0.009), dim(kk, 0.85), 0); }
    if (hi) for (const g of [-1, 1]) B('board', 'rubber', g * (x1 - 0.006) - 0.004, g * (x1 - 0.006) + 0.004, 0.0215, 0.0265, 0.02, H - 0.02, lin(0x2a2b2c), 0);
    for (const g of [-1, 1]) { const y = g * 0.022; B('kick', 'stainless', x0 + 0.03, x1 - 0.03, Math.min(y - g * 0.001, y + g * 0.0022), Math.max(y - g * 0.001, y + g * 0.0022), 0.03, 0.29, st, 0); if (hi) for (let i = 0; i < 5; i++) for (const z of [0.05, 0.27]) L('kick', 'stainless', [x0 + 0.06 + ((w - 0.12) * i) / 4, g * 0.0238, z], [0, g, 0], [[-0.001, 0.006], [0.0012, 0.006], [0.0024, 0.003]], dim(st, 0.85), 7);
      const xl = x1 - 0.07; L('latch', 'stainless', [xl, g * 0.021, 1.0], [0, g, 0], [[0, 0.027], [0.008, 0.027], [0.011, 0.022], [0.012, 0.011], [0.05, 0.0105]], st, 16); c.Sw('latch', 'stainless', [[xl, g * 0.066, 1.0], [xl - 0.02, g * 0.0715, 1.0], [xl - 0.125, g * 0.0715, 0.998]], 0.0095, st, null, 10); L('latch', 'stainless', [xl, g * 0.021, 1.09], [0, g, 0], [[0, 0.024], [0.009, 0.024], [0.012, 0.015]], dim(st, 0.92), 16); }
    for (const z of [0.25, H * 0.52, H - 0.23]) { c.Rd('hinge', 'stainless', [x0 - 0.002, 0.028, z - 0.05], [x0 - 0.002, 0.028, z + 0.05], 0.0072, st, 10); B('hinge', 'stainless', x0 - 0.002, x0 + 0.034, 0.0212, 0.0242, z - 0.05, z + 0.05, st, 0); }
    B('closer', 'powder', x0 + 0.1, x0 + 0.38, 0.0215, 0.07, H - 0.16, H - 0.1, lin(0x9aa0a2), 0.008); B('closer', 'powder', x0 + 0.19, x0 + 0.215, 0.034, 0.06, H - 0.101, H - 0.085, lin(0x70767a), 0.003); c.slab('closer', 'powder', 0.041, 0.05, [[x0 + 0.19, H - 0.0865], [x0 + 0.46, H - 0.0865], [x0 + 0.46, H - 0.068], [x0 + 0.19, H - 0.068]], lin(0x9aa0a2));
    return done({ wall: true });
  }

  // ---- an overhead door in its sections (js/barn-live.js runs them up): one section of it, pressed steel, a panel to each column outside as the
  // building draws it (s.paint), inside its stiles, a strut, hinges and the rollers it runs on
  function section(c, s) {
    const { x0, x1, H, B, hi, look } = c, w = x1 - x0, zn = lin(0xb4b8ba), out = s.paint || lin(0xd8d6d0), k = lin({ hewn: 0xdcdcd4, gray: 0xc4cacc, sawn: 0xd2d4d0, white: 0xe8e8e2, log: 0xc8ccc0 }[look]), n = Math.max(2, Math.round((w + 0.12) / 1.15)), cw = w / n, f = 0.07;
    B('board', 'powder', x0, x1, -0.0185, 0, 0, H - 0.002, dim(out, 0.95), 0.002); for (const [a, b] of [[0.0005, f], [H - f, H - 0.002]]) B('board', 'powder', x0, x1, -0.022, -0.018, a, b, out, 0.0015); for (let i = 0; i <= n; i++) { const x = x0 + cw * i; B('board', 'powder', i ? x - f : x, i < n ? x + f : x, -0.022, -0.018, f - 0.0005, H - f + 0.0005, out, 0.0015); }
    if (hi) for (let i = 0; i < n; i++) { const a = x0 + cw * i + f, b = a + cw - 2 * f; for (const [p, q, u, v] of [[a, b, f, f + 0.012], [a, b, H - f - 0.012, H - f], [a, a + 0.012, f + 0.0115, H - f - 0.0115], [b - 0.012, b, f + 0.0115, H - f - 0.0115]]) B('board', 'powder', p, q, -0.0202, -0.0178, u, v, dim(out, 0.84), 0); }
    const xs = [x0 + 0.04, ...Array.from({ length: n - 1 }, (_, i) => x0 + cw * (i + 1)), x1 - 0.04]; B('stile', 'powder', x0 + 0.004, x1 - 0.004, -0.0115, 0.0045, 0.006, H - 0.006, k, 0.002); for (const [a, b] of [[0.006, 0.034], [H - 0.034, H - 0.006]]) B('stile', 'powder', x0 + 0.004, x1 - 0.004, 0.004, 0.019, a, b, dim(k, 0.97), 0.002); xs.forEach((x) => B('stile', 'powder', x - 0.032, x + 0.032, 0.004, 0.0165, 0.0335, H - 0.0335, dim(k, 0.94), 0.002));
    xs.forEach((x, i) => { const e = i === 0 ? -1 : i === xs.length - 1 ? 1 : 0; B('hinge', 'galvanized', x - 0.03, x + 0.03, 0.0185, 0.0212, H - 0.07, H - 0.0045, zn, 0.0008); if (hi) { c.Rd('hinge', 'galvanized', [x - 0.03, 0.0225, H - 0.0085], [x + 0.03, 0.0225, H - 0.0085], 0.0055, zn, 10); for (const g of [-1, 1]) for (const z of [H - 0.056, H - 0.026]) c.Lt('hinge', 'galvanized', [x + g * 0.017, 0.0208, z], Y, [[0, 0.0062], [0.0035, 0.0062], [0.0045, 0.003]], dim(zn, 0.85), 6); } if (e) { c.Rd('roller', 'galvanized', [x - e * 0.008, 0.0285, H - 0.03], [x + e * 0.0645, 0.0285, H - 0.03], 0.0055, zn, 8); B('hinge', 'galvanized', x - 0.012, x + 0.012, 0.0205, 0.0355, H - 0.041, H - 0.019, zn, 0.002); c.Lt('roller', 'gloss', [x + e * 0.052, 0.0285, H - 0.03], [e, 0, 0], [[0, 0.014], [0.002, 0.022], [0.013, 0.022], [0.015, 0.014]], lin(0xe8e6dc), hi ? 18 : 6); } });
    return done({ wall: true });
  }
  // the rails such a door runs in, and the shaft with its springs over it. The door's own opening: from x0 to x1, its top at z = H - 0.4; R: the bend
  function track(c, s) {
    const { x0, x1, y0, y1, H, B, m, hi } = c, zn = lin(0xb4b8ba), top = H - 0.4, R = 0.25, y = y0 + 0.0285, D9 = y1 - 0.005; void s;
    const path = (o) => { const p = [], sp = hi ? 0.3 : 0.6, nv = Math.ceil((top - 0.07) / sp), nh = Math.ceil((D9 - y - R) / sp),  n = hi ? 8 : 3; for (let i = 0; i <= nv; i++) p.push([y - o, 0.05 + ((top - 0.07) * i) / nv]); for (let i = 0; i <= n; i++) { const a = (i / n) * PI / 2; p.push([y + R - (R + o) * Math.cos(a), top + (R + o) * Math.sin(a)]); } for (let i = 1; i <= nh; i++) p.push([y + R + ((D9 - y - R) * i) / nh, top + R + o]); return p; };
    for (const g of [-1, 1]) { const x = g < 0 ? x0 + 0.014 : x1 - 0.014, xb = g < 0 ? x0 : x1; for (const [o, a, b] of hi ? [[0, 0.0014, 0.0262], [0.0255, 0.0105, 0.0014], [-0.0255, 0.0105, 0.0014]] : [[0, 0.0105, 0.0262]]) { const q = path(o).map(([u, z]) => [o || !hi ? x - g * 0.0095 : x, u, z]); m.as('track', 'galvanized', () => K.sweepPath(m, q, K.rrect(a, b, 0.0004, 0), zn, X, { smooth: false }), { joint: true }); }
      for (const z of [0.4, 1.2, 2.0].filter((v) => v < top - 0.1)) { B('bracket', 'galvanized', Math.min(x + g * 0.001, xb), Math.max(x + g * 0.001, xb), y - 0.034, y + 0.02, z - 0.03, z + 0.03, dim(zn, 0.9), 0.001); }
      for (const v of [y0 + (D9 - y0) * 0.55, D9 - 0.06]) { B('bracket', 'galvanized', x + (g > 0 ? 0.001 : -0.0045), x + (g > 0 ? 0.0045 : -0.001), v - 0.016, v + 0.016, top + R - 0.018, H, dim(zn, 0.9), 0); if (hi) for (const z of [top + R - 0.006, top + R + 0.012]) c.Lt('bracket', 'galvanized', [x + g * 0.004, v, z], [g, 0, 0], [[0, 0.007], [0.004, 0.007], [0.005, 0.004]], dim(zn, 0.8), 6); } }
    // the shaft: its plates on the wall, two springs wound round it, a drum for the cable at each end
    const zs = H - 0.055, ys = y0 + 0.075; c.Rd('shaft', 'galvanized', [x0 + 0.03, ys, zs], [x1 - 0.03, ys, zs], 0.0125, zn, 12); for (const x of [x0 + 0.05, 0, x1 - 0.05]) { B('bracket', 'galvanized', x - 0.004, x + 0.004, y0 + 0.004, ys + 0.03, zs - 0.035, zs + 0.035, dim(zn, 0.9), 0.001); m.as('plate', 'galvanized', () => K.rbox(m, [x, y0 + 0.00225, zs], X, 0.04, Y, 0.00225, Z, 0.05, hi ? 0.001 : 0, dim(zn, 0.9)), { joint: true, wall: true }); }
    for (const g of [-1, 1]) { const a = 0.03, b = Math.min(x1 - 0.22, 0.95), n = hi ? 26 : 1, pr = []; if (hi) for (let i = 0; i <= n * 2; i++) pr.push([a + ((b - a) * i) / (n * 2), i % 2 ? 0.0285 : 0.0245]); else pr.push([a, 0.0265], [b, 0.0265]); c.Lt('spring', 'iron', [0, ys, zs], [g, 0, 0], pr, lin(0x3a3c3e), hi ? 14 : 5); c.Lt('spring', 'gloss', [g * (b - 0.004), ys, zs], [g, 0, 0], [[0, 0.03], [0.03, 0.03], [0.034, 0.018]], lin(0xa82a22), hi ? 14 : 6); c.Lt('spring', 'galvanized', [g * (x1 - 0.14), ys, zs], [g, 0, 0], [[0, 0.034], [0.006, 0.034], [0.01, 0.028], [0.05, 0.028], [0.054, 0.034], [0.06, 0.034]], zn, hi ? 20 : 8); }
    return done({ mount: 'ceiling', wall: true });
  }

  // ---- the inner side of a cold store's sliding leaf: white panels in a frame, a rubber seal round it, a steel plate at the foot, the
  // glowing knob that lets anybody out
  function cold(c, s) {
    const { x0, x1, H, B, hi, look } = c, W = x1 - x0, w = lin({ hewn: 0xe6e4da, gray: 0xdfe3e3, sawn: 0xe9e8e0, white: 0xeef0ec, log: 0xe2e0d6 }[look]), st = lin(0xc4c8ca), blk = lin(0x232527), n = Math.max(2, Math.round(W / 0.6)), f = 0.07, y1 = 0.0148, S9 = (a, b, y0, z0, z1, k, mat = 'powder', r = 0.002) => B(k === blk ? 'seal' : 'panel', mat, a, b, y0, k === blk ? y1 - 0.0005 : y1, z0, z1, k, r);
    for (let i = 0; i < n; i++) { const a = x0 + f - 0.001 + ((W - 2 * f + 0.002) * i) / n, b = x0 + f - 0.001 + ((W - 2 * f + 0.002) * (i + 1)) / n; S9(a + (i ? 0.002 : 0), b - (i < n - 1 ? 0.002 : 0), 0.0, f + 0.009, H - f + 0.001, dim(w, 0.97 + 0.03 * (i % 2))); if (i && hi) S9(a - 0.003, a + 0.003, 0.005, f + 0.01, H - f, dim(w, 0.6), 'powder', 0); }
    for (const [a, b, z0, z1] of [[x0 + 0.016, x1 - 0.016, H - f, H - 0.016], [x0 + 0.016, x1 - 0.016, 0.026, f + 0.01], [x0 + 0.016, x0 + f, f + 0.0095, H - f + 0.0005], [x1 - f, x1 - 0.016, f + 0.0095, H - f + 0.0005]]) S9(a, b, -0.007, z0, z1, dim(w, 0.94));
    for (const [a, b, z0, z1] of [[x0, x1, H - 0.0165, H], [x0, x1, 0, 0.0265], [x0, x0 + 0.0165, 0.026, H - 0.016], [x1 - 0.0165, x1, 0.026, H - 0.016]]) S9(a, b, -0.0105, z0, z1, blk, 'rubber', 0.004);
    for (let i = 0, q = Math.ceil((W - 0.18) / 0.6); i < q; i++) B('kick', 'stainless', x0 + 0.09 + ((W - 0.18) * i) / q + (i ? 0.0006 : 0), x0 + 0.09 + ((W - 0.18) * (i + 1)) / q, -0.0032, 0.0006, 0.1, 0.52, st, 0); if (hi) for (let i = 0; i < 6; i++) for (const z of [0.125, 0.495]) c.Lt('kick', 'stainless', [x0 + 0.12 + ((W - 0.24) * i) / 5, -0.0028, z], NY, [[-0.001, 0.007], [0.0012, 0.007], [0.0026, 0.0035]], dim(st, 0.85), 8);
    const xp = x1 - 0.2; B('pull', 'stainless', xp - 0.05, xp + 0.05, -0.0036, 0.0006, 0.92, 1.3, st, 0.0015); c.Rd('pull', 'stainless', [xp - 0.02, -0.0098, 0.97], [xp - 0.02, -0.0098, 1.25], 0.005, st, 10); for (const z of [0.985, 1.235]) c.Rd('pull', 'stainless', [xp - 0.02, -0.0098, z], [xp - 0.02, -0.002, z], 0.0045, st, 8); c.Lt('pull', 'gloss', [xp + 0.022, -0.0028, 1.11], NY, [[0, 0.018], [0.004, 0.017], [0.0075, 0.011]], lin(0x8ad05a), 16);
    return done({ wall: true });
  }

  // ---- the inner side of a big sliding leaf: boards nailed to ledges and braces, thin, for it runs between its outside and
  // the wall (js/barn-live.js hangs it behind the leaf the building itself draws)
  F.family({
    id: 'barndoor', name: 'Sliding barn door, its inner side', kind: 'display', budget: (s) => (s.kind === 'section' || s.kind === 'track' ? { l0: 7000, l1: 700 } : s.kind !== 'slide' && s.kind !== 'cold' ? { l0: 9000, l1: 900 } : { l0: 16000, l1: 1400 }),
    slots: { kind: ['slide', 'leaf', 'metal', 'cold', 'section', 'track'], look: LOOKS }, dims: { w: (s) => (s.kind === 'section' ? [1.7, 3] : s.kind === 'track' ? [1.8, 3.1] : s.kind === 'leaf' ? [0.74, 1.1] : s.kind === 'metal' ? [0.9, 1.2] : [1.0, 2.9]), d: (s) => (s.kind === 'section' ? [0.105, 0.105] : s.kind === 'track' ? [2.5, 3] : s.kind !== 'slide' && s.kind !== 'cold' ? [0.15, 0.15] : [0.03, 0.03]), h: (s) => (s.kind === 'section' ? [0.46, 0.62] : s.kind === 'track' ? [2.7, 2.9] : s.kind !== 'slide' && s.kind !== 'cold' ? [2.0, 2.15] : [2.2, 4.1]) },
    rules: () => [], styles: { barn: { kind: ['slide', 'leaf', 'metal', 'cold', 'section', 'track'], look: LOOKS } }, palette: pal, details: (s) => (s.kind === 'section' ? ['board', 'stile', 'hinge', 'roller'] : s.kind === 'track' ? ['track', 'bracket', 'shaft', 'spring'] : s.kind === 'cold' ? ['panel', 'seal', 'kick', 'pull'] : s.kind === 'metal' ? ['board', 'kick', 'hinge', 'latch', 'closer'] : s.kind === 'leaf' ? ['board', 'ledge', 'hinge', 'latch'] : ['board', 'ledge', 'pull']),
    build(s, lod, m) {
      if (s.kind === 'cold') return cold(barnKit(start(s, lod, m)), s); if (s.kind === 'section') return section(barnKit(start(s, lod, m)), s); if (s.kind === 'track') return track(barnKit(start(s, lod, m)), s);
      if (s.kind !== 'slide') return (s.kind === 'metal' ? metal : leaf)(barnKit(start(s, lod, m)), s);
      const c = barnKit(start(s, lod, m)), { x0, x1, H, B, T, boards, C, hi, shade, look } = c, yb = 0.001, W = x1 - x0, q = look === 'log' ? 0.2 : look === 'white' ? 0.13 : 0.17, wash = dim(c.board, 0.88), lw = look === 'log' ? 0.2 : 0.16;
      boards('board', x0, x1, yb, 0.0148, 0.01, H, { w: q, vary: 0.3, k: c.board });
      const L = (n, a, b, w) => T(n, [a[0], -0.0045, a[1]], [b[0], -0.0045, b[1]], w, 0.012, dim(wash || C.a, 0.92 + 0.16 * c.rr()), { up: Y, r: 0.003 }), rivet = (x, z, y = -0.0105, k = C.base) => { if (hi) c.Lt('nail', 'iron', [x, y, z], NY, [[-0.002, 0.0085], [0.001, 0.0085], [0.0026, 0.005]], k, 8); };
      const zs = { hewn: [0.32, H * 0.52, H - 0.3], gray: [0.3, H * 0.36, H * 0.66, H - 0.28], sawn: [0.22, H * 0.5, H - 0.2], white: [0.16, H * 0.5, H - 0.14], log: [0.4, H - 0.42] }[look], e = look === 'sawn' || look === 'white' ? lw : 0.03;
      for (const z of zs) { L('ledge', [x0 + (e > 0.1 ? e : 0.03), z], [x1 - (e > 0.1 ? e : 0.03), z], lw); const n = Math.max(3, Math.round(W / 0.34)); for (let i = 0; i < n; i++) for (const v of [-1, 1]) rivet(x0 + 0.1 + ((W - 0.2) * i) / (n - 1), z + v * lw * 0.28); }
      if (e > 0.1) for (const g of [-1, 1]) { L('ledge', [g * (x1 - lw / 2 - 0.004), 0.03], [g * (x1 - lw / 2 - 0.004), H - 0.03], lw); for (let z = 0.35; z < H - 0.2; z += 0.6) rivet(g * (x1 - lw / 2 - 0.004), z); }
      // the braces that keep it square, cut in between the ledges
      const brace = (za, zb, g) => { const u = x1 - (e > 0.1 ? e : 0.03) - lw * 0.55, a = [-g * u, za + lw * 0.42], b = [g * u, zb - lw * 0.42]; T('ledge', [a[0], -0.0037, a[1]], [b[0], -0.0037, b[1]], lw * 0.86, 0.0118, dim(wash || C.a, 0.96), { up: Y, r: 0.003 }); for (const v of [0.2, 0.5, 0.8]) rivet(a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v, -0.0095); };
      if (look === 'hewn' || look === 'sawn') { brace(zs[0], zs[1], 1); brace(zs[1], zs[2], look === 'sawn' ? -1 : 1); } else if (look === 'gray') { brace(zs[0], zs[1], 1); brace(zs[1], zs[2], -1); brace(zs[2], zs[3], 1); } else if (look === 'white') brace(zs[0], zs[1], 1); else brace(zs[0], zs[1], 1);
      // iron: the straps up to the rail's rollers, a flush pull let into the boards, a guide at the foot
      for (const g of [-1, 1]) { const x = g * (W * 0.3); c.slab('strap', 'iron', -0.0142, -0.0098, [[x - 0.028, H - 0.75], [x, H - 0.8], [x + 0.028, H - 0.75], [x + 0.028, H - 0.002], [x - 0.028, H - 0.002]], C.base); for (const z of [H - 0.66, H - 0.42, H - 0.08]) rivet(x, z, -0.0123, dim(C.base, 1.7)); }
      { const x = x1 - 0.3, z = [1.08, 1.2, 0.95, 1.32, 0.84, 1.42, 0.74, 1.55, 0.62, 1.7].find((v) => zs.every((q9) => Math.abs(q9 - v) > lw / 2 + 0.135)) || 1.08; c.slab('pull', 'iron', -0.0028, 0.0062, [[x - 0.055, z - 0.12], [x + 0.055, z - 0.12], [x + 0.055, z + 0.12], [x - 0.055, z + 0.12]], C.base); if (hi) { c.Rd('pull', 'iron', [x, -0.0092, z - 0.075], [x, -0.0092, z + 0.075], 0.0048, dim(C.base, 1.5), 8); for (const v of [-0.075, 0.075]) c.Rd('pull', 'iron', [x, -0.0092, z + v], [x, 0.0, z + v], 0.0048, dim(C.base, 1.5), 8); for (const g of [-1, 1]) for (const v of [-1, 1]) rivet(x + g * 0.042, z + v * 0.106, -0.0025, dim(C.base, 1.7)); } }
      B('guide', 'iron', x0 + 0.1, x1 - 0.1, -0.0118, 0.0, 0.0, 0.05, C.base, 0.002); void shade;
      return done({ wall: true });
    },
  });

  // ---- up to the loft and on it -----------------------------------------------------------------------------------------------
  const KIT = {
    stair: kind([1.0, 1.2], [2.6, 4.4], [2.9, 4.5], 22000, 2200), ladder: kind([0.5, 0.62], [0.12, 0.5], [2.2, 4.8], 9000, 1000), rail: kind([0.5, 3.4], [0.09, 0.13], [1.05, 1.1], 9000, 900), gate: kind([1.3, 2.4], [0.1, 0.16], [1.05, 1.12], 12000, 1100),
    hatch: kind([0.8, 0.9], [0.8, 0.9], [0.05, 0.12], 8000, 700), stage: kind([1.9, 5.0], [1.2, 1.5], [3.0, 5.4], 22000, 2200), track: kind([0.16, 0.24], [1.5, 5.0], [0.34, 0.42], 9000, 900), trolley: kind([0.6, 0.8], [0.4, 0.5], [2.0, 4.0], 14000, 1400),
  };
  famIn('barn', 'loftkit', 'Loft', LOOKS, KIT, { stair: ['tread', 'stringer', 'handrail'], ladder: ['rung', 'side'], rail: ['post', 'rail'], gate: ['post', 'rail', 'hinge'], hatch: ['frame', 'lid', 'hinge', 'ring'], stage: ['frame', 'floor'], track: ['track', 'hanger'], trolley: ['wheel', 'rope', 'fork'] }, {
    // up toward the back, open between the treads
    stair(c) {
      barnKit(c); const { x0, x1, y0, y1, D, H, T, W, B, hi, fix, C, shade, log } = c, n = Math.round(H / 0.212), rise = H / n, go = D / n, ts = 0.05, col = [], s = H / D, t0 = Math.atan2(H, D), q0 = 0.12 * Math.sin(t0), lo = Math.min(y0 + (0.12 * Math.cos(t0) - 0.12 * rise + 0.02) / s - q0, y0 + 0.06 - 0.0425 * Math.sin(t0)), top = Math.max(Math.min(y0 + (H - 0.12 * Math.cos(t0) - 0.12 * rise + 0.02) / s, y1 - 0.086) + q0, y1 - 0.04 + 0.0425 * Math.sin(t0)), at = (y) => (y - y0) * s;
      for (const g of [-1, 1]) { const x = g * (x1 - ts / 2 - 0.055), th = Math.atan2(H, D), z9 = (y) => (y - y0) * s + 0.12 * rise - 0.02, za = 0.12 * Math.cos(th), ya = y0 + (za - 0.12 * rise + 0.02) / s, ye = y0 + (H - 0.12 * Math.cos(th) - 0.12 * rise + 0.02) / s; T('stringer', [x, ya, za], [x, Math.min(ye, y1 - 0.086), z9(Math.min(ye, y1 - 0.086))], ts, 0.24, null, { up: Z }); }
      const xa = x0 + 0.055 + ts - 0.004, xb = x1 - 0.055 - ts + 0.004; for (let i = 1; i < n; i++) { const z = i * rise, y = y0 + (i - 0.62) * go; if (log && hi) c.m.as('tread', c.M, () => K.wood(c.m, X, () => F.slab(c.m, { o: [xa, 0, 0], u: Y, v: Z, w: X }, [[y - 0.03, z - 0.045], [y + go * 0.5, z - 0.085], [y + go + 0.03, z - 0.045], [y + go + 0.04, z], [y - 0.04, z]], 0, xb - xa, 0.004, shade(), { nE: 1, nT: 1 })), { joint: true }); else B('tread', c.M, xa, xb, y - 0.035, y + go + 0.035, z - 0.042, z, shade(null || C.a, 0.2), 0.006); if (hi) for (const g of [-1, 1]) for (const e of [0.02, go - 0.01]) c.bolt('nail', [g * (x1 - 0.0545), y + e, z - 0.02], [g, 0, 0], 0.006); }
      for (const g of [-1, 1]) { const x = g * (x1 - 0.034), rx = x; for (const y of [y0 + 0.16, 0, y1 - 0.12]) { T('handrail', [rx, y, at(y) - 0.05], [rx, y, at(y) + 0.9], 0.044, 0.07, null, { up: Y }); fix('peg', [g * (x1 - 0.0118), y, at(y) + 0.03], [g, 0, 0]); } if (log) c.P('handrail', [rx, y0 + 0.06, at(y0 + 0.06) + 0.93], [rx, y1 - 0.04, at(y1 - 0.04) + 0.93], 0.03, null, 10); else T('handrail', [rx, y0 + 0.06, at(y0 + 0.06) + 0.93], [rx, y1 - 0.04, at(y1 - 0.04) + 0.93], 0.044, 0.085, null, { up: Z }); T('handrail', [rx, y0 + 0.1, at(y0 + 0.1) + 0.45], [rx, y1 - 0.06, at(y1 - 0.06) + 0.45], 0.026, 0.09, null, { up: Z }); }
      for (let i = 1; i <= n; i++) { const y = y0 + (i - 0.62) * go; col.push({ min: [x0, i === 1 ? lo : y - 0.04, Math.max(0, i * rise - 0.35)], max: [x1, i === n - 1 ? top : Math.min(top, y + go + 0.04), i * rise] }); } for (const g of [-1, 1]) for (let i = 0; i < n; i++) col.push({ min: [g > 0 ? x1 - 0.1 : x0, i ? y0 + i * go : lo, Math.max(0, i * rise - 0.4)], max: [g > 0 ? x1 : x0 + 0.1, i === n - 1 ? top : Math.min(top, y0 + (i + 1) * go), i === n - 1 ? at(y1 - 0.04) + 0.93 + 0.0425 * Math.cos(t0) : (i + 1) * rise + 0.95] });
      void W; return done({ collide: col, clearance: { front: 0.8, back: 0, side: 0 }, wall: true });
    },
    ladder(c) {
      barnKit(c); const { x0, x1, y0, y1, H, W, hi, fix, D } = c, lean = Math.max(0, D - 0.12), at = (z) => y0 + 0.05 + (lean * z) / H, q = 0.045; for (const g of [-1, 1]) { const x = g * (x1 - (c.log ? 0.036 : q / 2 + 0.004)); if (c.log) c.P('side', [x, at(0), 0], [x, at(H), H], 0.033, null, 15); else W('side', [x, at(0), 0], [x, at(H), H], q, 0.09, { up: Y }); }
      const n = Math.floor((H - 0.1) / 0.3); for (let i = 1; i <= n; i++) { const z = i * 0.3 - 0.04; c.P('rung', [x0 + (c.log ? 0.055 : 0.034), at(z), z], [x1 - (c.log ? 0.055 : 0.034), at(z), z], 0.017, null, 9); for (const g of [-1, 1]) if (hi) fix('peg', [g * (x1 - 0.004 + (c.log ? 0.0005 : 0)), at(z), z], [g, 0, 0]); }
      void y1; return done({ clearance: { front: 0.6, back: 0, side: 0 }, wall: true });
    },
    rail(c) { barnKit(c); railOf(c, c.x0, c.x1, c.H); return done({ wall: true, clearance: { front: 0.4, back: 0, side: 0 } }); },
    gate(c) {
      barnKit(c); const { x0, x1, H, B, T, W, strap, hi, C, log } = c, p = 0.09, a = x0 + p + 0.012, b = x1 - p - 0.012, y = 0; for (const g of [-1, 1]) W('post', [g * (x1 - p / 2), y, 0], [g * (x1 - p / 2), y, H], p, p, { up: X, sides: 12 });
      const yb = y - 0.012, yf = y - 0.034, zs = [0.12, 0.38, 0.64, H - 0.13]; for (const z of zs) T('rail', [a, yb, z], [b, yb, z], 0.026, 0.11, null, { up: Z, r: 0.004 }); for (const x of [a + 0.045, b - 0.045]) T('rail', [x, yf, 0.07], [x, yf, H - 0.075], 0.022, 0.085, null, { up: X, r: 0.004 }); T('rail', [a + 0.09, yf, 0.12], [b - 0.09, yf, H - 0.13], 0.02, 0.085, null, { up: Z, r: 0.004 });
      for (const z of [zs[1], zs[3]]) { strap('hinge', a - 0.006, yf - 0.0106, z, Math.min(0.42, (b - a) * 0.4), 1); B('hinge', 'iron', a - 0.03, a + 0.0, yf - 0.015, yf + 0.03, z - 0.02, z + 0.02, C.base, 0.004); }
      { c.Rd('latch', 'iron', [b - 0.1, yf - 0.02, 0.8], [b + 0.05, yf - 0.02, 0.8], 0.007, C.base, 8); if (hi) for (const x of [b - 0.08, b - 0.02]) B('latch', 'iron', x - 0.008, x + 0.008, yf - 0.03, yf - 0.0105, 0.785, 0.815, C.base); B('latch', 'iron', b + 0.02, b + 0.062, yf - 0.032, y - 0.03, 0.78, 0.82, C.base, 0.003); } void log;
      return done({ clearance: { front: 0.6, back: 0, side: 0 } });
    },
    hatch(c) {
      barnKit(c); const { x0, x1, y0, y1, H, T, planks, strap, hi, C } = c, f = 0.07, zt = H - 0.022; for (const g of [-1, 1]) { T('frame', [x0, g * (y1 - f / 2), zt / 2], [x1, g * (y1 - f / 2), zt / 2], f, zt, null, { up: Z, r: 0.006 }); T('frame', [g * (x1 - f / 2), y0 + f - 0.001, zt / 2], [g * (x1 - f / 2), y1 - f + 0.001, zt / 2], f, zt, null, { up: Z, r: 0.006 }); }
      planks('lid', x0 + f + 0.008, x1 - f - 0.008, y0 + f + 0.008, y1 - f - 0.008, 0, zt - 0.024, { w: 0.15 }); for (const v of [-0.2, 0.2]) T('lid.batten', [x0 + f + 0.03, v, zt - 0.012], [x1 - f - 0.03, v, zt - 0.012], 0.09, 0.0245, null, { up: Z, r: 0.004 }); void strap;
      for (const g of [-1, 1]) { const x = g * 0.2; c.m.as('hinge', 'iron', () => K.rbox(c.m, [x, y1 - f - 0.09, zt + 0.0005], X, 0.018, Y, 0.13, Z, 0.0045, hi ? 0.002 : 0, C.base), { joint: true, sharp: true }); if (hi) { c.Rd('hinge', 'iron', [x - 0.026, y1 - f - 0.002, zt + 0.004], [x + 0.026, y1 - f - 0.002, zt + 0.004], 0.0085, C.base, 8); for (const v of [0.02, 0.1, 0.17]) c.Lt('hinge', 'iron', [x, y1 - f - 0.02 - v, zt + 0.0045], Z, [[0, 0.007], [0.003, 0.006], [0.0045, 0.003]], C.base, 6); } }
      c.O('ring', 'iron', [0, y0 + f + 0.13, zt + 0.008], Z, 0.042, 0.0065, C.base, 20, 7); if (hi) { c.Lt('ring', 'iron', [0, y0 + f + 0.085, zt - 0.025], Z, [[0, 0.024], [0.0065, 0.022]], C.base, 12); c.O('ring', 'iron', [0, y0 + f + 0.088, zt - 0.006], X, 0.014, 0.005, C.base, 12, 6); }
      return done({ floor: true, clearance: { front: 0.3, back: 0, side: 0 } });
    },
    stage(c) {
      barnKit(c); const { x0, x1, y0, y1, H, T, W, planks, hi, fix } = c, zf = H - 1.07, p = 0.13, n = Math.max(2, Math.round((x1 - x0) / 1.7) + 1), px = (i) => x0 + p / 2 + ((x1 - x0 - p) * i) / (n - 1);
      for (let i = 0; i < n; i++) { const x = px(i); W('frame', [x, y0 + p / 2, 0], [x, y0 + p / 2, i === 0 || i === n - 1 ? H : zf - 0.24], p, p, { up: X }); W('frame', [x, y1 - p / 2, 0], [x, y1 - p / 2, zf - 0.24], p, p, { up: X }); if (i < n - 1) { const w = px(1) - px(0), q = Math.min(0.7, w * 0.4); T('frame', [x + 0.05, y0 + p / 2, zf - 0.24 - q], [x + q + 0.05, y0 + p / 2, zf - 0.235], 0.06, 0.1, null, { up: Z }); fix('peg', [x + 0.14, y0 + p / 2 - 0.0305, zf - 0.24 - q + 0.09], NY); T('frame', [px(i + 1) - 0.05, y0 + p / 2, zf - 0.24 - q], [px(i + 1) - q - 0.05, y0 + p / 2, zf - 0.235], 0.06, 0.1, null, { up: Z }); } }
      for (const y of [y0 + p / 2, y1 - p / 2]) T('frame', [x0 + (y < 0 ? p : 0), y, zf - 0.14], [x1 - (y < 0 ? p : 0), y, zf - 0.14], 0.12, 0.2, null, { up: Z }); if (hi) for (let i = 0; i < 2 * n; i++) { const x = x0 + 0.2 + ((x1 - x0 - 0.4) * i) / (2 * n - 1); T('frame', [x, y0 + p - 0.005, zf - 0.11], [x, y1 - p + 0.005, zf - 0.11], 0.05, 0.13, null, { up: Z }); }
      T('frame', [x0 + p - 0.004, y0 + p / 2, zf - 0.02], [x1 - p + 0.004, y0 + p / 2, zf - 0.02], p, 0.04, null, { up: Z }); planks('floor', x0 + 0.001, x1 - 0.001, y0 + p - 0.003, y1, zf - 0.04, zf, { x: false, w: 0.2 }); for (const z of [zf + 0.5, H - 0.05]) { T('frame', [x0 + p - 0.005, y0 + 0.04, z], [x1 - p + 0.005, y0 + 0.04, z], 0.035, 0.09, null, { up: Z }); for (const g of [-1, 1]) T('frame', [g * (x1 - 0.04), y0 + p - 0.005, z], [g * (x1 - 0.04), y1, z], 0.035, 0.09, null, { up: Z }); }
      const col = []; for (let i = 0; i < n; i++) for (const y of [y0, y1 - p]) col.push({ min: [px(i) - p / 2, y, 0], max: [px(i) + p / 2, y + p, zf - 0.24] }); col.push({ min: [x0, y0, zf - 1.0], max: [x1, y1, zf] }, { min: [x0, y0, zf], max: [x1, y0 + p, H] }, { min: [x0, y0, zf], max: [x0 + p, y1, H] }, { min: [x1 - p, y0, zf], max: [x1, y1, H] });
      return done({ wall: true, collide: col, clearance: { front: 0.4, back: 0, side: 0 } });
    },
    track(c) {
      barnKit(c); const { y0, y1, H, B, T, hi, D, C } = c, z = 0.05, k = dim(C.base, 1.5); for (const [u0, u1, a, b] of [[-0.006, 0.006, z - 0.002, z + 0.072], [-0.05, -0.0055, z - 0.006, z + 0.006], [0.0055, 0.05, z - 0.006, z + 0.006], [-0.026, 0.026, z + 0.0715, z + 0.083]]) B('track', 'iron', u0, u1, y0, y1, a, b, k);
      const n = Math.max(2, Math.round(D / 1.1)); for (let i = 0; i < n; i++) { const y = y0 + ((i + 0.5) * D) / n; T('block', [-c.x1, y, H - 0.045], [c.x1, y, H - 0.045], 0.09, 0.09, null, { up: Z, wall: true }); for (const g of [-1, 1]) { B('hanger', 'iron', g * 0.03 - 0.005, g * 0.03 + 0.005, y - 0.016, y + 0.016, z + 0.0695, H - 0.089, C.base); if (hi) c.bolt('hanger', [g * 0.036, y, (z + H) / 2 + 0.02], [g, 0, 0], 0.009); } if (hi) c.Rd('hanger', 'iron', [-0.045, y, (z + H) / 2 + 0.02], [0.045, y, (z + H) / 2 + 0.02], 0.006, C.base, 7); }
      return done({ mount: 'ceiling', wall: true });
    },
    trolley(c) {
      barnKit(c); const { H, B, hi, C, m, hang, O, Lt, Rd, shade } = c, zt = H - 0.06, zp = H - 0.34, zf = 0.62, iron = dim(C.base, 1.25); for (const g of [-1, 1]) { c.slab('body', 'iron', g * 0.055 - 0.006, g * 0.055 + 0.006, [[-0.21, zt - 0.01], [0.21, zt - 0.01], [0.23, zt - 0.09], [0.07, zp + 0.05], [0.05, zp - 0.02], [-0.05, zp - 0.02], [-0.07, zp + 0.05], [-0.23, zt - 0.09]], iron); for (const x of [-0.16, 0.16]) Lt('wheel', 'iron', [x, g * 0.049, zt + 0.0], [0, -g, 0], [[0, 0.05], [0.006, 0.058], [0.008, 0.04], [0.03, 0.04]], c.C.b, 18); }
      if (hi) for (const x of [-0.16, 0.16]) Rd('wheel', 'iron', [x, -0.07, zt], [x, 0.07, zt], 0.009, iron, 8); Lt('wheel', 'iron', [0, -0.026, zp + 0.05], Y, [[0, 0.072], [0.008, 0.074], [0.016, 0.058], [0.036, 0.058], [0.044, 0.074], [0.052, 0.072]], c.C.b, 22); Rd('wheel', 'iron', [0, -0.07, zp + 0.05], [0, 0.07, zp + 0.05], 0.011, iron, 8);
      const zq = zf + 0.42; hang('rope', -0.062, 0, zq + 0.02, zp + 0.05, 0.011); hang('rope', 0.062, 0, zq + 0.02, zp + 0.05, 0.011); Lt('wheel', 'iron', [0, -0.022, zq + 0.01], Y, [[0, 0.066], [0.007, 0.068], [0.014, 0.054], [0.03, 0.054], [0.037, 0.068], [0.044, 0.066]], c.C.b, 22); c.slab('fork', 'iron', -0.032, -0.0215, [[-0.03, zq - 0.13], [0.03, zq - 0.13], [0.045, zq + 0.02], [0, zq + 0.09], [-0.045, zq + 0.02]], iron); c.slab('fork', 'iron', 0.0215, 0.032, [[-0.03, zq - 0.13], [0.03, zq - 0.13], [0.045, zq + 0.02], [0, zq + 0.09], [-0.045, zq + 0.02]], iron);
      // the grapple: four curved tines under a crossbar
      m.as('fork', M9(c), () => K.wood(m, X, () => K.rbox(m, [0, 0, zq - 0.15], X, c.x1 - 0.03, Y, 0.035, Z, 0.04, hi ? 0.008 : 0, shade())), { joint: true }); for (const g of [-1, 1]) for (const y of [-0.16, 0.16]) { const x = g * (c.x1 - 0.07); c.Sw('fork', 'iron', [[x * 0.8, y * 0.15, zq - 0.15], [x * 0.98, y * 0.7, zq - 0.13], [x * 1.06, y, zq - 0.22], [x * 1.02, y * 1.05, zq - 0.4], [x * 0.8, y, zq - 0.58], [x * 0.45, y * 0.9, zf - 0.6]], 0.0095, iron, (i, N) => 1 - 0.55 * Math.pow(i / (N - 1), 2), 7); }
      hang('trip', 0.02, 0.04, 0.0, zq - 0.12, 0.004); if (hi) O('trip', 'fabric', [0.02, 0.04, 0.03], Y, 0.024, 0.0048, c.ropeK, 14, 6); void B; return done({ mount: 'ceiling', wall: true });
    },
  });
  const M9 = (c) => c.M;
  // a rail from a to b, h high: posts, a top rail and what fills it by the look
  const railOf = (c, a, b, h, y = 0, n0 = '') => {
    const { T, W, P, boards, fix, hi, log, look } = c, p = log ? 0.075 : 0.08, n = Math.max(2, Math.round((b - a) / 1.5) + 1), x = (i) => a + p / 2 + ((b - a - p) * i) / (n - 1);
    for (let i = 0; i < n; i++) { W(n0 + 'post', [x(i), y, 0], [x(i), y, h - (log ? 0.07 : 0.045)], p, p, { up: X, sides: 14 }); if (hi && !log) fix('peg', [x(i), y - 0.0405, h - 0.12], NY); }
    if (log) { P(n0 + 'rail', [a, y, h - 0.045], [b, y, h - 0.045], 0.042, null, 16); for (const z of [0.3, 0.62]) P(n0 + 'rail', [a + 0.02, y - 0.05, z], [b - 0.02, y - 0.05, z], 0.03, null, 14); return; }
    T(n0 + 'rail', [a, y, h - 0.022], [b, y, h - 0.022], 0.09, 0.044, null, { up: Z, r: 0.006 }); T(n0 + 'rail', [a, y - 0.052 + 0.0, 0.09], [b, y - 0.052, 0.09], 0.024, 0.16, null, { up: Z, r: 0.004 });
    for (let i = 0; i < n - 1; i++) { const u = x(i) + p / 2 - 0.004, v = x(i + 1) - p / 2 + 0.004; if (v - u < 0.12) continue;
      if (look === 'white' || look === 'sawn') { const q = Math.max(2, Math.round((v - u) / 0.12)); T(n0 + 'rail', [u, y, h - 0.09], [v, y, h - 0.09], 0.036, 0.06, null, { up: Z, r: 0.004 }); if (hi) for (let j = 1; j < q; j++) { const e = u + ((v - u) * j) / q; T(n0 + 'baluster', [e, y, 0.0], [e, y, h - 0.118], 0.03, 0.03, null, { up: X, r: 0.003 }); } else T(n0 + 'baluster', [u, y, h * 0.5], [v, y, h * 0.5], 0.03, 0.04, null, { up: Z }); }
      else { T(n0 + 'rail', [u, y, 0.56], [v, y, 0.56], 0.032, 0.1, null, { up: Z, r: 0.004 }); if (look === 'hewn' && v - u > 0.5) { T(n0 + 'baluster', [u, y + 0.012, 0.6], [v, y + 0.012, h - 0.06], 0.022, 0.07, null, { up: Z, r: 0.003 }); T(n0 + 'baluster', [u, y - 0.012, h - 0.06], [v, y - 0.012, 0.6], 0.022, 0.07, null, { up: Z, r: 0.003 }); } else T(n0 + 'rail', [u, y, 0.81], [v, y, 0.81], 0.032, 0.1, null, { up: Z, r: 0.004 }); } }
    void boards;
  };
  F.barnKit.railOf = railOf;
})();
