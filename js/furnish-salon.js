// Salon and laundry for the furniture catalog (section 14.1, family 13). Two families. `salon`: the
// barber chair (hydraulic base, headrest, footrest), the styling chair, the shampoo unit (a basin
// on its cabinet and a reclined chair), the manicure table, the pedicure throne (a chair on a raised
// base over its foot basin), the styling station (counter and mirror) and the massage chair.
// `laundry`: washers (front and top loading; a coin box in a laundromat), the dryer, a washer with a
// dryer stacked on it, the folding table and the dry cleaner's garment conveyor. Unnamed brands only.
// Front toward -y. Loads after js/furnish-equipment.js (F.kitTools) and furnish.js (F.COVER).
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish, K = MB.meshkit;
  const { lin, add, sub, scl, unit, cross } = K;
  const pick = F.pick;

  // ---- upholstery ----------------------------------------------------------------------------------
  // F.plump: a stuffed cushion across x, its middle line along pts [[y, z], ...] (a curve: a back that leans and
  // bows), 2 hw wide, t thick, soft at every edge, its face on the side x cross the line (a seat's from front to back:
  // up; a back's from foot to head: forward). o: crown (how far the face swells), ribs / rows (channels sewn along it /
  // across it, how many), deep, buttons ([across, along] pulled in), wrap (its sides brought forward), waist (0..1: how
  // much narrower at the start), r (edge), rc (corners seen from the face), cx, pipe (a cord's color), kb (the buttons').
  F.plump = (m, name, mat, hw, pts, t, k, o = {}) => {
    const h = t / 2, r = Math.min(o.r || 0.03, h * 0.96), rc = Math.min(o.rc || 0.045, hw * 0.6), cx = o.cx || 0, wrap = o.wrap || 0, crown = o.crown === undefined ? 0.012 : o.crown, deep = o.deep || 0.009;
    const G9 = pts.length > 2 ? Array.from({ length: 13 }, (_, i) => { const q = (i / 12) * (pts.length - 1), a = Math.min(pts.length - 2, Math.floor(q)), f = q - a, P = (j) => pts[Math.max(0, Math.min(pts.length - 1, j))]; return [0, 1].map((c) => { const [p0, p1, p2, p3] = [P(a - 1)[c], P(a)[c], P(a + 1)[c], P(a + 2)[c]]; return 0.5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f * f * f); }); }) : pts;
    const len = [0]; for (let i = 1; i < G9.length; i++) len.push(len[i - 1] + Math.hypot(G9[i][0] - G9[i - 1][0], G9[i][1] - G9[i - 1][1]));
    const L = len[len.length - 1], mid = (q) => { const d = Math.max(0, Math.min(L, q * L)); let i = 1; while (i < G9.length - 1 && len[i] < d) i++; const f = (d - len[i - 1]) / (len[i] - len[i - 1]); return [0, 1].map((c) => G9[i - 1][c] + (G9[i][c] - G9[i - 1][c]) * f); };
    const at = (x, q, w) => { const a = mid(q - 0.03), b = mid(q + 0.03), l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = mid(q), over = (Math.max(0, q - 1) + Math.min(0, q)) * L, v = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], ww = w + wrap * (x / hw) ** 2; return [cx + x * (1 - (o.waist || 0) * (1 - Math.max(0, Math.min(1, q)))), p[0] + v[0] * over - v[1] * ww, p[1] + v[1] * over + v[0] * ww]; };
    const e = r / L, ends = (x) => { const d = Math.abs(x) - (hw - rc); return d <= 0 ? 0 : (rc * (1 - Math.sqrt(Math.max(0, 1 - (d / rc) ** 2)))) / L; };
    // round the section: the face (sampled at its channels), the far edge, the back, the near edge
    const ch = (n, i) => [0, 0.09, 0.3, 0.7, 0.91].map((f) => (i + f) / n), along = (n, by, few) => { const A = by ? Array.from({ length: by }, (_, i) => ch(by, i)).flat() : Array.from({ length: few }, (_, i) => i / few); void n; return A.concat(1); };
    const nb = o.buttons || [0, 0], fs = along(0, o.rows, nb[1] ? nb[1] * 4 : pts.length > 2 ? 8 : 6), S = [], arc = [0.25, 0.5, 0.75].map((f) => (f * PI9) / 2);
    fs.forEach((q) => S.push([e + (1 - 2 * e) * q, 1, 1, q])); for (const a of arc) S.push([1 - e + e * Math.sin(a), (h - r + r * Math.cos(a)) / h]); S.push([1, (h - r) / h]); if (h - r > 0.004) S.push([1, -(h - r) / h]); for (const a of arc.slice().reverse()) S.push([1 - e + e * Math.sin(a), -(h - r + r * Math.cos(a)) / h]);
    for (const q of [1, 0.66, 0.33, 0]) S.push([e + (1 - 2 * e) * q, -1]); for (const a of arc) S.push([e - e * Math.sin(a), -(h - r + r * Math.cos(a)) / h]); S.push([0, -(h - r) / h]); if (h - r > 0.004) S.push([0, (h - r) / h]); for (const a of arc.slice().reverse()) S.push([e - e * Math.sin(a), (h - r + r * Math.cos(a)) / h]);
    const xs = along(0, o.ribs, nb[0] ? nb[0] * 4 : 8).map((u) => (2 * u - 1) * (hw - r)), side = [0.3, 0.6, 0.85, 1].map((f) => (f * PI9) / 2), X9 = [...side.slice().reverse().map((a) => [-(hw - r + r * Math.sin(a)), Math.cos(a)]), ...xs.map((x) => [x, 1]), ...side.map((a) => [hw - r + r * Math.sin(a), Math.cos(a)])];
    const dip = (n, u) => { if (!n) return 0; const f = u * n, d = Math.abs(f - Math.round(f)) / n; if (Math.round(f) <= 0 || Math.round(f) >= n) return 0; return Math.max(0, 1 - (d * n) / 0.3) ** 1.6; };
    const B9 = []; for (let i = 0; i < nb[0]; i++) for (let j = 0; j < nb[1]; j++) B9.push([(2 * (i + 0.5)) / nb[0] - 1, (j + 0.5) / nb[1]]);
    const face = (x, q) => { const u = x / (hw - r), c = crown * Math.max(0, 1 - u ** 4) * Math.max(0, 1 - (2 * q - 1) ** 4); let g = deep * Math.max(dip(o.ribs, (u + 1) / 2), dip(o.rows, q)); for (const [bx, bq] of B9) { const d = Math.hypot((u - bx) * (hw - r), (q - bq) * L * (1 - 2 * e)); g = Math.max(g, 0.012 * Math.exp(-((d / 0.028) ** 2))); } return h + c - g; };
    const P = X9.map(([x, q9]) => { const z = 1 - 2 * ends(x); return S.map(([q, w, f, fq]) => at(x, 0.5 + (q - 0.5) * z, (f ? face(Math.max(-(hw - r), Math.min(hw - r, x)), fq) : w * h) * q9)); }), I = P.length, J = S.length;
    m.as(name, mat, () => {
      const Nn = P.map((R9, i) => R9.map((p, j) => { const a = sub(P[Math.min(I - 1, i + 1)][j], P[Math.max(0, i - 1)][j]), b = sub(R9[(j + 1) % J], R9[(j + J - 1) % J]), n = cross(a, b), l = Math.hypot(...n); return l < 1e-10 || i === 0 || i === I - 1 ? [i < I / 2 ? -1 : 1, 0, 0] : n.map((v) => v / l); }));
      const T3 = (a, b, c, na, nb2, nc) => { const q = cross(sub(b, a), sub(c, a)), l = Math.hypot(...q), g = Math.max(Math.hypot(...sub(a, b)), Math.hypot(...sub(b, c)), Math.hypot(...sub(c, a))); if (l < 6e-8 || (g * g) / l > 150) return; const f = q.map((v) => v / l), n = (v) => (v[0] * f[0] + v[1] * f[1] + v[2] * f[2] > 0.1 ? v : f); m.tri(a, b, c, f, k, n(na), n(nb2), n(nc)); };
      for (let i = 0; i + 1 < I; i++) for (let j = 0; j < J; j++) { const j1 = (j + 1) % J; T3(P[i][j], P[i + 1][j], P[i + 1][j1], Nn[i][j], Nn[i + 1][j], Nn[i + 1][j1]); T3(P[i][j], P[i + 1][j1], P[i][j1], Nn[i][j], Nn[i + 1][j1], Nn[i][j1]); }
    }, { joint: true, solid: false });
    if (o.pipe) { // (the cord sewn round the face's edge)
      const w = h * 0.62 + (h > r ? (h - r) * 0.3 : 0), X = hw - r * 0.2, cor = [0, 0.33, 0.67, 1].map((f) => (f * PI9) / 2), Q = [], c9 = rc * 0.9, sq = c9 / L, e9 = e * 0.2;
      for (const [sx, sq9, turn] of [[1, 1, 0], [-1, 1, 1], [-1, 0, 0], [1, 0, 1]]) for (const a of turn ? cor.slice().reverse() : cor) { const x = X - c9 + c9 * Math.cos(a), q = c9 * (1 - Math.sin(a)) / L + e9; void sq; Q.push([sx * x, sq9 ? 1 - q : q]); }
      const path = []; Q.forEach((p, i) => { const n = Q[(i + 1) % Q.length], d = Math.hypot(n[0] - p[0], (n[1] - p[1]) * L), c = Math.max(1, Math.ceil(d / 0.09)); for (let j = 0; j < c; j++) path.push(at(p[0] + ((n[0] - p[0]) * j) / c, p[1] + ((n[1] - p[1]) * j) / c, w)); });
      m.as(name + '.pipe', mat, () => K.sweepPath(m, path, K.circle(0.0055, 6), o.pipe, [1, 0.3, 0.2], { closed: true }), { joint: true });
    }
    for (const [bx, bq] of B9) { const x = bx * (hw - r), q = e + (1 - 2 * e) * bq, a = at(x, q, face(x, bq) - 0.003), b = at(x, q, face(x, bq) + 0.02); m.as(name + '.button', mat, () => K.revolve(m, a, unit(sub(b, a)), [[0, 0.0105], [0.004, 0.0105], [0.0068, 0.0075], [0.0078, 0.003]], 10, o.kb || k), { joint: true }); }
    return { at: (x, q, w = h) => at(x, q, w), L };
  };
  const PI9 = Math.PI;
  // a run of points made into a smooth path (each corner eased), n steps a side
  const flow = (P, n = 5) => { const O = []; for (let i = 0; i + 1 < P.length; i++) for (let j = 0; j < n; j++) { const f = j / n, g = (q) => P[Math.max(0, Math.min(P.length - 1, q))]; O.push([0, 1, 2].map((c) => 0.5 * (2 * g(i)[c] + (g(i + 1)[c] - g(i - 1)[c]) * f + (2 * g(i - 1)[c] - 5 * g(i)[c] + 4 * g(i + 1)[c] - g(i + 2)[c]) * f * f + (3 * g(i)[c] - g(i - 1)[c] - 3 * g(i + 1)[c] + g(i + 2)[c]) * f * f * f))); } O.push(P[P.length - 1]); return O; };

  // ---- salon -------------------------------------------------------------------------------------
  const SK = {
    barber: { w: [0.62, 0.7], d: [0.85, 0.95], h: [1.1, 1.25], sh: [0.52, 0.58] },
    styling: { w: [0.56, 0.64], d: [0.6, 0.68], h: [0.9, 1.0], sh: [0.5, 0.56] },
    shampoo: { w: [0.62, 0.7], d: [1.2, 1.4], h: [0.95, 1.05], sh: [0.46, 0.5] },
    manicure: { w: [1.0, 1.2], d: [0.45, 0.52], h: [0.74, 0.78], sh: [0.74, 0.78] },
    pedicure: { w: [0.82, 0.95], d: [1.35, 1.55], h: [1.2, 1.35], sh: [0.72, 0.8] },
    station: { w: [0.7, 0.9], d: [0.42, 0.5], h: [1.85, 2.0], sh: [0.8, 0.86] },
    massage: { w: [0.8, 0.9], d: [1.2, 1.35], h: [1.1, 1.2], sh: [0.48, 0.52] },
    // (the hood dryer: a chair with the hood on its post over the sitter's head; the color bar: a
    // cabinet with a small mixing sink, open shelves of color tubes on its backing above)
    hooddryer: { w: [0.62, 0.7], d: [0.8, 0.9], h: [1.5, 1.6], sh: [0.44, 0.48] },
    colorbar: { w: [1.2, 1.8], d: [0.5, 0.6], h: [1.9, 2.1], sh: [0.88, 0.92] },
  };
  F.family({
    id: 'salon', name: 'Salon', kind: 'salon',
    budget: (s) => ({ l0: { barber: 15000, styling: 13000, shampoo: 14000, manicure: 13000, pedicure: 15000, station: 13000, massage: 14000, hooddryer: 14000, colorbar: 28000 }[s.kind], l1: { barber: 700, styling: 500, shampoo: 600, manicure: 400, pedicure: 700, station: 300, massage: 600 , hooddryer: 700, colorbar: 700 }[s.kind] }),
    slots: { kind: Object.keys(SK), cover: ['vinyl', 'leather'], metal: ['chrome', 'black'] },
    dims: { w: (s) => SK[s.kind].w, d: (s) => SK[s.kind].d, h: (s) => SK[s.kind].h, sh: (s) => SK[s.kind].sh },
    rules: () => [],
    styles: {
      barber: { kind: ['barber', 'station'], cover: ['leather', 'vinyl'], metal: ['chrome'] },
      salon: { kind: ['styling', 'shampoo', 'station', 'hooddryer', 'colorbar'], cover: ['vinyl', 'leather'], metal: ['chrome', 'black'] },
      nails: { kind: ['manicure', 'pedicure'], cover: ['vinyl', 'leather'] },
      relax: { kind: ['massage'], cover: ['leather', 'vinyl'] },
    },
    palette(s, r) { return { cover: pick(F.COVER[s.cover] || F.COVER.vinyl, r), body: pick([0xf0eee8, 0x1e1e20, 0x6a4a2a, 0xd8d4cc], r), seed: Math.floor(r() * 1e9) }; },
    details(s) {
      return ({
        barber: ['base', 'column', 'seat', 'back', 'headrest', 'arm', 'footrest'],
        styling: ['base', 'column', 'seat', 'back', 'arm', 'footrest'],
        shampoo: ['cabinet', 'bowl', 'faucet', 'seat', 'back', 'frame'],
        manicure: ['top', 'leg', 'lamp', 'drawer'],
        pedicure: ['base', 'basin', 'seat', 'back', 'arm', 'step'],
        station: ['counter', 'mirror', 'frame', 'drawer'],
        massage: ['base', 'seat', 'back', 'arm', 'legrest'],
        hooddryer: ['frame', 'seat', 'back', 'arm', 'post', 'hood'],
        colorbar: ['cabinet', 'top', 'sink', 'faucet', 'panel', 'shelf', 'tube'],
      })[s.kind];
    },
    build: (s, lod, m) => buildSalon(s, lod, m),
  });

  function buildSalon(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod, tslab } = T;
    const W = s.w, D = s.d, H = s.h, SH = s.sh, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const sharp = { as: { sharp: true } };
    const kC = lin(s.colors.cover), kB = lin(s.colors.body), kM = s.metal === 'black' ? lin(0x1e1e20) : lin(0xd8dadc), mMat = s.metal === 'black' ? 'powder' : 'chrome';
    const cMat = s.cover === 'leather' ? 'leather' : 'vinyl', kDark = lin(0x1e1e20), kWhite = lin(0xf4f2ea);
    const seats = [], probes = [{ name: 'height', size: 'h', value: H, range: SK[s.kind].h }];
    // a padded slab across x (cx +- hw), its mid-plane from A to B, t thick (rounded at L0)
    function pad(name, cx, hw, A, B, t, k = kC, mat = cMat) {
      const v = unit(sub(B, A)), u = [1, 0, 0], w = cross(u, v), hl = Math.hypot(...sub(B, A)) / 2, o = [cx, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2];
      const r = hi ? Math.min(0.025, t * 0.45) : 0;
      const out = hi ? F.densify(K.rrect(hw, hl, Math.max(r + 0.015, 0.04), 3), 0.25) : [[-hw, -hl], [hw, -hl], [hw, hl], [-hw, hl]];
      m.as(name, mat, () => F.slab(m, { o, u, v, w }, out, -t / 2, t / 2, r, k, { nE: hi ? 3 : 1, nT: 1, inset: hi ? 0.05 : undefined }), { joint: true });
    }
    // the same at L0 as a stuffed cushion, three ways of sewing it (by the chair's roll: ribs, piping, rows or buttons)
    const way = (s.colors.seed || 0) % 4, kP = kC.map((v) => (way === 1 && v < 0.5 ? Math.min(1, v * 0.4 + 0.42) : v * 0.55)), sewn = (back) => (way === 0 ? { ribs: back ? 6 : 5 } : way === 1 ? { pipe: kP } : way === 2 ? (back ? { rows: 4, pipe: kP } : { rows: 3, pipe: kP }) : back ? { buttons: [3, 3], pipe: kP } : { pipe: kP });
    const plump = (name, hw, pts, t, o = {}) => { if (hi) return F.plump(m, name, cMat, hw, pts, t, o.k || kC, o); const a = pts[0], b = pts[pts.length - 1], up = name === 'seat' ? SH - 0.001 - t / 2 - (a[1] + b[1]) / 2 : 0; pad(name, o.cx || 0, hw, [0, a[0], a[1] + up], [0, b[0], b[1] + up], t, o.k || kC); };
    const bar = (name, P, a, b, k = kM, mat = mMat, n = 5) => m.as(name, mat, () => K.sweepPath(m, hi ? flow(P, n) : P, K.rrect(a, b, Math.min(a, b) * 0.9, N(2, 0)), k, [1, 0, 0]), { joint: true });
    // a panel standing along y (an arm's side): its outline [[y, z], ...], corners eased by r, from xa to xb
    const ease = (P, r) => P.flatMap((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), q = Math.min(p[2] === undefined ? r : p[2], lu * 0.45, lv * 0.45); if (q < 0.006) return [[p[0], p[1]]]; const n = Math.max(1, Math.min(4, Math.round(q / 0.013))), A = [p[0] + (u[0] / lu) * q, p[1] + (u[1] / lu) * q], B = [p[0] + (v[0] / lv) * q, p[1] + (v[1] / lv) * q]; return Array.from({ length: n + 1 }, (_, j) => { const f = j / n, g = 1 - f; return [0, 1].map((c) => g * g * A[c] + 2 * g * f * p[c] + f * f * B[c]); }); });
    const side = (name, mat, xa, xb, P, r, k, e = 0.008) => m.as(name, mat, () => F.slab(m, { o: [0, 0, 0], u: [0, 1, 0], v: [0, 0, 1], w: [1, 0, 0] }, ease(P, r), xa, xb, e, k, { nE: 2, nT: 1 }), { joint: true });
    // a block standing up, round at its corners seen from above
    const block = (name, mat, xa, xb, ya, yz, za, zb, r, k, e = 0.006) => (hi ? m.as(name, mat, () => F.slab(m, { o: [(xa + xb) / 2, (ya + yz) / 2, 0], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, F.densify(K.rrect((xb - xa) / 2, (yz - ya) / 2, r, 4), 0.2), za, zb, e, k, { nE: 2, nT: 1 }), { joint: true }) : box(name, mat, xa, xb, ya, yz, za, zb, 0, k));
    const kSt = lin(0xd8dadc), dimmer = (k, f) => k.map((v) => v * f);
    // a hydraulic chair (barber or styling): disc base, column, seat, back, arms, footrest
    function hydraulic(barber) {
      const bz = 0.06, cz = SH - 0.1, sd = 0.48, sw = Math.min(0.5, W - 0.14), ys = -0.02;
      const star = !barber && way === 1, square = !barber && way === 3;
      if (star && hi) { for (let i = 0; i < 5; i++) { const a = (i / 5) * PI9 * 2 - PI9 / 2, c = Math.cos(a), d = Math.sin(a); m.as('base', mMat, () => K.sweepPath(m, [[c * 0.055, ys + d * 0.055, 0.0605], [c * 0.16, ys + d * 0.16, 0.044], [c * 0.29, ys + d * 0.29, 0.0165]], K.rrect(0.024, 0.0135, 0.008, 2), kM, [-d, c, 0], { scale: [1.25, 1, 0.72] }), { joint: true }); lathe('base.glide', 'plastic', [c * 0.275, ys + d * 0.275, 0], [0, 0, 1], [[0, 0.016], [0.012, 0.014]], 10, kDark); } }
      else if (square && hi) m.as('base', mMat, () => F.slab(m, { o: [0, ys, 0], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, K.rrect(0.26, 0.26, 0.05, 5), 0, 0.022, 0.006, kM, { nE: 2, nT: 1 }), { joint: true });
      else if (square) box('base', mMat, -0.26, 0.26, ys - 0.26, ys + 0.26, 0, bz, 0, kM);
      else lathe('base', mMat, [0, ys, 0], [0, 0, 1], hi ? [[0, 0.3], [0.012, 0.3], [0.02, 0.294], [0.03, 0.25], [0.04, 0.19], [0.05, 0.12], [bz, 0.085]] : [[0, 0.3], [bz, 0.1]], N(40, 10), kM);
      const zc = (star || square) && hi ? 0.02 : bz - 0.004;
      lathe('column', mMat, [0, ys, zc], [0, 0, 1], hi ? [[0, 0.072], [0.05, 0.064], [0.055, 0.052], [(cz - zc) * 0.62, 0.052], [(cz - zc) * 0.62 + 0.004, 0.036], [cz - zc - 0.05, 0.036], [cz - zc - 0.045, 0.075], [cz - zc + 0.004, 0.095]] : [[0, 0.06], [cz - zc + 0.004, 0.06]], N(24, 8), kM);
      if (hi) { // (the pump's pedal, off to one side; the lock's lever under the seat)
        bar('column.pedal', [[0.045, ys + 0.03, 0.075], [0.13, ys + 0.09, 0.09], [0.2, ys + 0.14, 0.085]], 0.009, 0.006); box('column.pedal', 'rubber', 0.185, 0.235, ys + 0.115, ys + 0.165, 0.078, 0.098, 0.006, kDark);
      }
      // the seat: a pan, the cushion on it swelling, rolled over at the front
      box('seat.pan', mMat, -sw / 2 + 0.02, sw / 2 - 0.02, ys - sd / 2 + 0.03, ys + sd / 2 - N(0.02, 0.04), cz, cz + N(0.0315, 0.012), N(0.01, 0), kM);
      const zs = SH - 0.056, st = 0.09; plump('seat', sw / 2 - 0.004, [[ys - sd / 2 - 0.005, zs - 0.008], [ys - sd / 2 + 0.1, zs], [ys + sd / 2 - 0.02, zs - 0.006]], st, Object.assign({ r: 0.04, rc: 0.075, crown: 0.012 }, sewn(false)));
      // the back: leaning 12 degrees, bowed in at the small of it, its sides brought round
      const tilt = (12 * Math.PI) / 180, bt = 0.08, bTop = barber ? H - 0.2 : H - 0.02;
      const A = [0, ys + sd / 2 - bt / 2 + 0.022, SH - 0.02], B = [0, A[1] + Math.tan(tilt) * (bTop - A[2]), bTop], bl = (f, y) => [A[1] + (B[1] - A[1]) * f + y, A[2] + (B[2] - A[2]) * f];
      plump('back', sw / 2 - 0.006, [bl(0, 0.008), bl(0.35, -0.008), bl(0.7, 0), bl(1, 0.012)], bt, Object.assign({ r: 0.036, rc: barber ? 0.06 : 0.09, wrap: 0.026, waist: barber ? 0 : 0.1 }, sewn(true)));
      if (hi) for (const g of [-1, 1]) bar('back.strut', [[g * 0.13, ys + 0.12, cz + 0.012], [g * 0.13, ys + sd / 2 + 0.05, cz + 0.02], [g * 0.13, A[1] + 0.06, SH + 0.06], [g * 0.13, bl(0.5, 0)[0] + 0.029, bl(0.5, 0)[1]]], 0.014, 0.005);
      if (barber) {
        // the headrest on its two posts
        for (const g of N([-1, 1], [0])) rod('headrest.post', mMat, add(B, [g * 0.045, 0.012, N(-0.03, -0.01)]), add(B, [g * 0.045, 0.03, N(0.1, 0.07)]), 0.008, kM, { n: N(8, 4) });
        const y9 = B[1]; plump('headrest', 0.13, [[y9 + 0.022, B[2] + 0.06], [y9 + 0.026, B[2] + 0.13], [y9 + 0.045, B[2] + 0.195]], 0.075, Object.assign({ r: 0.034, rc: 0.05, wrap: 0.014, crown: 0.008 }, way === 0 ? { ribs: 3 } : { pipe: kP }));
      }
      // the arms: a bent bar up from the seat's front, back along the top and down behind, a pad on it
      const az = SH + 0.2, ya = ys - sd / 2 + 0.03, yz = ys + sd / 2 - 0.05;
      for (const [sx, j] of [[-1, 0], [1, 1]]) {
        const x = sx * (sw / 2 + 0.035);
        if (hi) { bar('arm.post.' + j, [[x, yz - 0.03, cz + 0.004], [x, ya + 0.11, cz + 0.002], [x, ya + 0.045, cz + 0.03], [x, ya + 0.02, az - 0.06], [x, ya + 0.045, az - 0.006], [x, yz - 0.1, az - 0.006], [x, yz - 0.02, az - 0.03], [x, yz + 0.0, cz + 0.06], [x, yz - 0.045, cz + 0.004]], 0.014, 0.005, kM, mMat, 5); }
        else { box('arm.post.' + j, mMat, x - 0.015, x + 0.015, ys - 0.09, ys - 0.06, cz - 0.001, az, 0, kM); box('arm.post.' + j + '.b', mMat, x - 0.015, x + 0.015, ys + 0.075, ys + 0.105, cz - 0.001, az, 0, kM); }
        plump('arm.' + j, 0.035, [[ya - 0.004, az + 0.012], [ya + 0.06, az + 0.022], [yz - 0.03, az + 0.022]], 0.046, { cx: x, r: 0.021, rc: 0.03, crown: 0.004 });
        for (const y of [ys - 0.075, ys + 0.09]) box('seat.rail', mMat, Math.min(x + sx * 0.0085, sx * (sw / 2 - 0.06)), Math.max(x + sx * 0.0085, sx * (sw / 2 - 0.06)), y - 0.015, y + 0.015, cz - 0.006, cz + 0.012, N(0.004, 0), kM);
      }
      if (barber) {
        // the leg rest under the seat's front and the plate the feet stand on, treads across it
        const fz = 0.17, fy = yf + 0.07, y0 = ys - sd / 2 + 0.05;
        for (const [sx, j] of [[-1, 0], [1, 1]]) { if (hi) bar('footrest.strut.' + j, [[sx * 0.15, y0 + 0.04, cz + 0.012], [sx * 0.15, y0 - 0.04, cz - 0.02], [sx * 0.15, fy + 0.075, fz + 0.07], [sx * 0.15, fy + 0.03, fz + 0.008]], 0.013, 0.006); else rod('footrest.strut.' + j, mMat, [sx * 0.15, y0 + 0.03, cz + 0.01], [sx * 0.15, fy + 0.03, fz + 0.01], 0.012, kM, { n: 4 }); }
        if (hi) F.plump(m, 'footrest.pad', cMat, 0.145, [[fy + 0.082, fz + 0.1], [y0 - 0.062, cz - 0.05]], 0.036, kC, Object.assign({ r: 0.016, rc: 0.03, crown: 0.005 }, way === 0 ? { ribs: 4 } : {}));
        box('footrest', mMat, -0.185, 0.185, fy - 0.055, fy + 0.055, fz, fz + 0.016, N(0.006, 0), kM); if (hi) for (let i = 0; i < 6; i++) box('footrest.tread', 'rubber', -0.165, 0.165, fy - 0.042 + i * 0.0152, fy - 0.034 + i * 0.0152, fz + 0.0155, fz + 0.02, 0, kDark, sharp);
      } else if (way !== 2) {
        // a loop for the feet, out from under the seat, its bar sleeved
        const fz = 0.22, fy = yf + 0.055, y0 = ys - sd / 2 + 0.06; if (hi) bar('footrest', [[-0.12, y0 + 0.03, cz + 0.008], [-0.125, y0 - 0.05, cz - 0.03], [-0.14, fy + 0.03, fz + 0.05], [-0.13, fy, fz], [0, fy - 0.004, fz - 0.004], [0.13, fy, fz], [0.14, fy + 0.03, fz + 0.05], [0.125, y0 - 0.05, cz - 0.03], [0.12, y0 + 0.03, cz + 0.008]], 0.0095, 0.0095); else { for (const g of [-1, 1]) rod('footrest', mMat, [g * 0.13, y0 + 0.03, cz + 0.008], [g * 0.13, fy, fz], 0.0095, kM, { n: 4 }); rod('footrest', mMat, [-0.139, fy - 0.004, fz], [0.139, fy - 0.004, fz], 0.013, kM, { n: 4 }); } if (hi) rod('footrest.sleeve', 'rubber', [-0.1, fy - 0.003, fz - 0.003], [0.1, fy - 0.003, fz - 0.003], 0.0155, kDark, { n: 12 });
      } else {
        const fz = 0.24;
        m.as('footrest', mMat, () => K.sweepPath(m, Array.from({ length: N(28, 8) }, (_, i) => { const a = (i / N(28, 8)) * Math.PI * 2; return [Math.cos(a) * 0.22, ys + Math.sin(a) * 0.22, fz]; }), K.circle(0.011, N(8, 4)), kM, [0, 0, 1], { closed: true }), { joint: true });
        for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5; rod('footrest.spoke.' + i, mMat, [Math.cos(a) * 0.045, ys + Math.sin(a) * 0.045, fz], [Math.cos(a) * 0.215, ys + Math.sin(a) * 0.215, fz], 0.008, kM, { n: N(8, 4) }); }
      }
      seats.push({ p: [0, ys - 0.06, SH], facing: [0, -1], h: SH });
    }
    switch (s.kind) {
      case 'barber': hydraulic(true); break;
      case 'styling': hydraulic(false); break;
      case 'shampoo': {
        // the cabinet at the back with its basin (tilted toward the chair, a neck notch), a faucet
        // with its sprayer; in front, the reclined chair on its frame
        const cd = 0.48, cy0 = yb - cd, ch = H - 0.12;
        if (hi) { block('cabinet.kick', 'powder', x0 + 0.06, x1 - 0.06, cy0 + 0.04, yb - 0.03, 0, 0.0705, 0.04, kDark, 0); block('cabinet', 'powder', x0 + 0.02, x1 - 0.02, cy0, yb, 0.07, ch - 0.0245, 0.07, kB); block('cabinet.top', 'gloss', x0 + 0.012, x1 - 0.012, cy0 - 0.004, yb, ch - 0.025, ch, 0.075, kDark); for (const g of [-1, 1]) { const x = g * (W / 2 - 0.02); for (const [z0, z1] of [[0.13, 0.42], [0.45, ch - 0.07]]) box('cabinet.panel', 'powder', Math.min(x, x + g * 0.005) - (g > 0 ? 0.001 : 0), Math.max(x, x + g * 0.005) + (g < 0 ? 0.001 : 0), cy0 + 0.1, yb - 0.09, z0, z1, 0.0018, dimmer(kB, 0.86)); } for (const [i, x] of [[0, -0.235], [1, 0.235]]) { const k9 = lin([0x7a4a8a, 0x2f7a6a, 0xe8e0d0, 0xc87a3a][(way + i) % 4]); lathe('cabinet.bottle', 'gloss', [x, yb - 0.055, ch - 0.0004], [0, 0, 1], [[0, 0.026], [0.004, 0.028], [0.1, 0.028], [0.118, 0.012], [0.13, 0.012]], 14, k9); rod('cabinet.bottle', 'plastic', [x, yb - 0.055, ch + 0.125], [x, yb - 0.055, ch + 0.158], 0.006, kDark, { n: 8 }); box('cabinet.bottle', 'plastic', x - 0.008, x + 0.008, yb - 0.09, yb - 0.045, ch + 0.156, ch + 0.168, 0.003, kDark); } }
        else box('cabinet', 'powder', x0 + 0.02, x1 - 0.02, cy0, yb, 0, ch, 0, kB);
        // (the bowl, its rim dropping at the front for the neck)
        if (hi) {
          const HT = F.homeTools(m, true), cb = cy0 + 0.22, R9 = (r, z, d = 1) => Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * PI9 * 2, f = Math.max(0, -Math.sin(a)) ** 7; return [Math.cos(a) * r, cb + Math.sin(a) * r, ch + z - 0.045 * f * d]; });
          HT.loft('bowl', 'gloss', [R9(0.13, -0.006, 0), R9(0.17, 0.012, 0), R9(0.215, 0.05, 0.1), R9(0.244, 0.1, 0.7), R9(0.25, 0.116), R9(0.249, 0.123), R9(0.242, 0.127), R9(0.234, 0.123), R9(0.226, 0.1, 0.8), R9(0.19, 0.045, 0.2), R9(0.13, 0.018, 0), R9(0.05, 0.013, 0)], kDark);
          lathe('bowl.drain', 'chrome', [0, cb, ch + 0.0115], [0, 0, 1], [[0, 0.026], [0.004, 0.026], [0.0055, 0.02]], 14, kSt);
          m.as('bowl.neck', 'rubber', () => K.sweepPath(m, Array.from({ length: 11 }, (_, i) => { const a = -PI9 / 2 + (i / 10 - 0.5) * 1.05, f = Math.max(0, -Math.sin(a)) ** 7; return [Math.cos(a) * 0.243, cb + Math.sin(a) * 0.243, ch + 0.128 - 0.045 * f]; }), K.circle(0.013, 8), dimmer(kB, 0.35), [0, 0, 1]), { joint: true });
        } else lathe('bowl', 'gloss', [0, cy0 + 0.22, ch - 0.006], [0, 0, 1], [[0, 0.2], [0.13, 0.25], [0.128, 0.234], [0.03, 0.17]], 10, kDark);
        rod('faucet', 'chrome', [0, yb - 0.024, ch + 0.118], [0, yb - 0.024, ch + 0.22], 0.012, lin(0xd8dadc), { n: N(8, 4) });
        rod('faucet.spout', 'chrome', [0, yb - 0.024, ch + 0.22], [0, yb - 0.16, ch + 0.2], 0.01, lin(0xd8dadc), { n: N(8, 4) });
        // the chair: a frame box on the floor, seat, back reclining onto the basin's rim
        const fy0 = yf + 0.05, fy1 = cy0 - 0.02, sw = W - 0.1;
        const A = [0, fy1 - 0.04, SH - 0.01], B = [0, cy0 - 0.08, ch + 0.02];
        if (hi) {
          block('frame.kick', 'powder', -sw / 2 + 0.05, sw / 2 - 0.05, fy0 + 0.06, fy1 - 0.02, 0, 0.0605, 0.03, kDark, 0); block('frame', 'powder', -sw / 2 + 0.012, sw / 2 - 0.012, fy0 + 0.04, fy1, 0.06, SH - 0.085, 0.03, dimmer(kB, 0.9));
          for (const g of [-1, 1]) {
            const n = g < 0 ? '' : '.r', a = g < 0 ? -sw / 2 - 0.02 : sw / 2 - 0.006, b = a + 0.026; side('frame.wing' + n, 'powder', a, b, [[fy0 + 0.06, 0], [cy0 - 0.03, 0], [cy0 - 0.005, SH + 0.15], [fy0 + 0.26, SH + 0.15, 0.09], [fy0, SH - 0.02, 0.09]], 0.03, kB);
            F.plump(m, 'arm.' + (g > 0 ? 1 : 0), cMat, 0.03, [[fy0 + 0.17, SH + 0.147], [fy0 + 0.24, SH + 0.166], [cy0 - 0.05, SH + 0.168]], 0.04, kC, { cx: (a + b) / 2, r: 0.018, rc: 0.026, crown: 0.003 });
          }
          F.plump(m, 'seat.leg', cMat, sw / 2 - 0.03, [[fy0 + 0.02, SH - 0.33], [fy0 + 0.026, SH - 0.13]], 0.05, kC, Object.assign({ r: 0.023, crown: 0.006 }, way === 0 ? { ribs: 5 } : {}));
        } else { box('frame', 'powder', -sw / 2, sw / 2, fy0, fy1, 0, SH - 0.07, 0, kB); box('frame.wing', 'powder', -sw / 2 - 0.02, -sw / 2, fy0, cy0, 0, SH + 0.15, 0, kB); box('frame.wing.r', 'powder', sw / 2, sw / 2 + 0.02, fy0, cy0, 0, SH + 0.15, 0, kB); }
        plump('seat', sw / 2 - N(0.01, 0), [[fy0 - N(0.012, -0.01), SH - 0.05], [fy0 + 0.12, SH - 0.046], [fy1, SH - 0.05]], 0.085, Object.assign({ r: 0.038, rc: 0.05, crown: 0.004 }, sewn(false)));
        plump('back', sw / 2 - 0.03, [[A[1], A[2]], [A[1] * 0.68 + B[1] * 0.32 - 0.014, A[2] * 0.68 + B[2] * 0.32], [A[1] * 0.3 + B[1] * 0.7, A[2] * 0.3 + B[2] * 0.7], [B[1], B[2]]], 0.08, Object.assign({ r: 0.036, rc: 0.09, wrap: 0.012 }, sewn(true)));
        seats.push({ p: [0, fy0 + (fy1 - fy0) * 0.35, SH], facing: [0, -1], h: SH });
        probes.push({ name: 'seat', size: 'sh', value: SH, range: SK.shampoo.sh });
        break;
      }
      case 'manicure': {
        // a table with a lamp on an arm, a drawer box, a hand rest; the client sits at the front
        const t = 0.03, kT = lin(pick([0xf0eee8, 0x1e1e20, 0xe8d8c8], F.rng(7))), lx = W / 2 - 0.04, ly = D / 2 - 0.04;
        box('top', 'gloss', x0, x1, yf, yb, H - t, H, N(0.006, 0), kT);
        for (const [x, y, j] of [[-lx, -ly, 0], [lx, -ly, 1], [lx, ly, 2], [-lx, ly, 3]]) box('leg.' + j, 'chrome', x - 0.015, x + 0.015, y - 0.015, y + 0.015, 0, H - t, N(0.004, 0), lin(0xd8dadc));
        const V = [0, 0, 1], zt = H - 0.0004, kN = [0xc8283a, 0xe88aa0, 0x6a2a6a, 0xe8b04a, 0x2a6a8a, 0xd84a6a, 0xf0c8c0, 0x3a2a4a, 0x8a1a2a, 0xb8a0d0], R = F.rng((s.colors.seed || 1) + 5);
        // (the drawers open to the one who works there: a box under the top, or a pedestal down to the floor)
        const tall = way % 2 === 1, dz = tall ? 0.09 : H - t - 0.16; box('drawer', 'gloss', x1 - 0.42, x1 - 0.07, yf + 0.06, yb - 0.05, dz, H - t, N(0.006, 0), kT);
        if (hi) {
          const nd = tall ? 4 : 1, dh = (H - t - 0.012 - dz) / nd; for (let i = 0; i < nd; i++) { const z = dz + i * dh; box('drawer.face', 'gloss', x1 - 0.41, x1 - 0.08, yb - 0.0505, yb - 0.038, z + 0.004, z + dh - 0.004, 0.003, kT); box('drawer.pull', 'chrome', x1 - 0.295, x1 - 0.195, yb - 0.0385, yb - 0.022, z + dh - 0.045, z + dh - 0.034, 0.003, kSt); }
          if (tall) for (const x of [x1 - 0.38, x1 - 0.11]) for (const y of [yf + 0.1, yb - 0.09]) lathe('drawer.foot', 'chrome', [x, y, 0], V, [[0, 0.02], [0.006, 0.02], [0.012, 0.011], [0.0905, 0.011]], 12, kSt);
          for (const y of [-ly, ly]) rod('leg.tie', 'chrome', [-lx, y, 0.11], [y > 0 && tall ? x1 - 0.43 : lx, y, 0.11], 0.008, kSt, { n: 8 }); // (the rail between the legs)
        } else if (tall) box('drawer.foot', 'chrome', x1 - 0.38, x1 - 0.11, yf + 0.1, yb - 0.09, 0, dz, 0, kSt);
        // the lamp: a clamp at the back, two arms with a joint between them, a shade with its bulb
        const lxp = x0 + 0.12, lyp = yb - 0.06, e9 = [lxp, lyp - 0.05, H + 0.42], h9 = [lxp + 0.18, lyp - 0.22, H + 0.38];
        lathe('lamp.clamp', 'powder', [lxp, lyp, H - 0.0004], V, N([[0, 0.052], [0.01, 0.052], [0.018, 0.045], [0.022, 0.016], [0.045, 0.013]], [[0, 0.05], [0.04, 0.03]]), N(20, 6), kDark);
        rod('lamp', 'powder', [lxp, lyp, H + 0.035], e9, 0.0075, kDark, { n: N(8, 4) }); rod('lamp.arm', 'powder', e9, h9, 0.007, kDark, { n: N(8, 4) });
        if (hi) { lathe('lamp.joint', 'chrome', add(e9, [-0.014, 0, 0]), [1, 0, 0], [[0, 0.009], [0.003, 0.0155], [0.025, 0.0155], [0.028, 0.009]], 14, kSt); lathe('lamp.shade', 'powder', [h9[0], h9[1], H + 0.25], V, [[0, 0.085], [0.05, 0.072], [0.095, 0.036], [0.105, 0.022], [0.145, 0.018], [0.145, 0.006], [0.1, 0.006], [0.09, 0.03], [0.046, 0.066], [0.002, 0.08], [0, 0.085]], 22, kDark, { caps: [false, false] }); lathe('lamp.bulb', 'lamp', [h9[0], h9[1], H + 0.278], V, [[0, 0.008], [0.012, 0.026], [0.032, 0.03], [0.055, 0.016], [0.078, 0.012]], 14, lin(0xfff0d0)); }
        else lathe('lamp.shade', 'powder', [h9[0], h9[1], H + 0.25], V, [[0, 0.085], [0.1, 0.035], [0.134, 0.014]], 6, kDark);
        // the curing lamp on the right, open toward the client, violet inside
        const ux = x1 - 0.24, u0 = yf + 0.07, u1 = u0 + 0.19, kU = lin([0xf2f0ec, 0xe8c8cc, 0x26262a, 0xf2f0ec][way]);
        if (hi) {
          const arch = (w, h, n = 9) => [[-w, 0], [w, 0], ...Array.from({ length: n }, (_, i) => { const a = (i / (n - 1)) * PI9; return [Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.6 * w, 0.02 + Math.sin(a) ** 0.6 * (h - 0.02)]; })], fr = (y) => ({ o: [ux, y, zt], u: [1, 0, 0], v: V, w: [0, -1, 0] });
          m.as('uvlamp', 'gloss', () => F.slab(m, fr(u1), arch(0.105, 0.095), 0, u1 - u0, 0.012, kU, { nE: 3, nT: 1 }), { joint: true }); m.as('uvlamp.mouth', 'plastic', () => F.slab(m, { ...fr(u0 + 0.004), o: [ux, u0 + 0.004, zt + 0.011] }, arch(0.078, 0.062), 0, 0.0055, 0, kDark, { nE: 1, nT: 1 }), { joint: true });
          for (let i = 0; i < 3; i++) lathe('uvlamp.led', 'lamp', [ux - 0.045 + i * 0.045, u0 + 0.0015, zt + 0.054], [0, -1, 0], [[0, 0.006], [0.0045, 0.005]], 10, lin(0x9a6aff)); box('uvlamp.key', 'chrome', ux - 0.018, ux + 0.018, u0 + 0.05, u0 + 0.07, zt + 0.0935, zt + 0.0975, 0.0015, kSt);
          // (polish in two rows on a stepped stand; the files in a cup; a bowl to soak in; a towel under the hand rest)
          const a = x1 - 0.41, b = x1 - 0.05; box('polish.stand', 'gloss', a, b, yb - 0.13, yb - 0.02, zt, zt + 0.012, 0.003, kWhite); box('polish.stand', 'gloss', a, b, yb - 0.075, yb - 0.02, zt + 0.0115, zt + 0.045, 0.003, kWhite);
          for (const [y, z] of [[yb - 0.102, zt + 0.0117], [yb - 0.047, zt + 0.0447]]) for (let i = 0; i < 9; i++) { if (R() < 0.12) continue; const x = a + 0.022 + (i * (b - a - 0.044)) / 8; lathe('polish', 'gloss', [x, y, z], V, [[0, 0.0125], [0.022, 0.0135], [0.029, 0.0065]], 8, lin(kN[(R() * 10) | 0])); lathe('polish', 'plastic', [x, y, z + 0.0285], V, [[0, 0.007], [0.033, 0.0055]], 7, kDark); }
          const cx = lxp + 0.13, cy = yb - 0.05; lathe('files.cup', 'china', [cx, cy, zt], V, [[0, 0.028], [0.08, 0.033], [0.08, 0.029], [0.006, 0.025]], 16, lin(pick([0xe8b8c0, 0xf0eee8, 0x9ab8b0], R))); for (let i = 0; i < 5; i++) { const q = i * 1.26 + 0.4, c = Math.cos(q), d = Math.sin(q); rod('files', i % 2 ? 'beech' : 'plastic', [cx + c * 0.008, cy + d * 0.008, zt + 0.006], [cx + c * 0.022, cy + d * 0.022, zt + 0.13 + i * 0.008], 0.0035, lin([0xd8b888, 0xe85a8a, 0xf0f0ec, 0x3a3a40, 0x8ac8d0][i]), { n: 6 }); }
          lathe('bowl', 'china', [x0 + 0.11, yf + 0.12, zt], V, [[0, 0.035], [0.008, 0.037], [0.04, 0.064], [0.045, 0.064], [0.043, 0.059], [0.014, 0.034]], 22, kWhite); lathe('bowl.water', 'glass', [x0 + 0.11, yf + 0.12, zt + 0.0136], V, [[0, 0.0345], [0.014, 0.0475]], 22, lin(0xa8d8e0));
          const rx = -0.07; box('towel', 'fabric', rx - 0.14, rx + 0.14, yf + 0.02, yf + 0.235, zt, zt + 0.011, 0.005, kWhite); box('towel.fold', 'fabric', rx - 0.135, rx + 0.135, yf + 0.026, yf + 0.14, zt + 0.0106, zt + 0.02, 0.0045, kWhite);
          F.plump(m, 'top.rest', 'vinyl', 0.1, [[yf + 0.055, zt + 0.041], [yf + 0.125, zt + 0.05], [yf + 0.195, zt + 0.041]], 0.05, kC, { cx: rx, r: 0.023, rc: 0.03, crown: 0.006, pipe: way === 1 ? kP : undefined });
        } else { box('uvlamp', 'gloss', ux - 0.1, ux + 0.1, u0, u1, H - 0.001, H + 0.09, 0, kU); box('polish', 'gloss', x1 - 0.41, x1 - 0.05, yb - 0.12, yb - 0.03, H - 0.001, H + 0.09, 0, lin(kN[way])); }
        probes[0] = { name: 'top', x: 0, y: 0.08, range: SK.manicure.h };
        return { probes, seats, surfaces: [{ rect: [x0 + 0.05, yf + 0.25, x1 - 0.45, yb - 0.12], z: H }], mount: 'floor', clearance: { front: 0.7, back: 0.6, side: 0 } };
      }
      case 'pedicure': {
        // a raised base with a step, the basin sunk in its front, an armchair on top
        const bz = SH - 0.12, bd = D - 0.55, by0 = yb - bd, kBase = kB;
        if (hi) { block('base.kick', 'powder', x0 + 0.05, x1 - 0.05, by0 + 0.0, yb - 0.04, 0, 0.0605, 0.04, kDark, 0); block('base', 'powder', x0, x1, by0, yb, 0.06, bz, 0.06, kBase); block('step.kick', 'powder', x0 + 0.1, x1 - 0.1, yf + 0.04, by0 + 0.012, 0, 0.0505, 0.05, kDark, 0); block('step', 'powder', x0 + 0.06, x1 - 0.06, yf, by0 + 0.015, 0.05, 0.2805, 0.09, kBase); block('step.top', 'gloss', x0 + 0.052, x1 - 0.052, yf + 0.006, by0 + 0.012, 0.28, 0.3, 0.09, dimmer(kBase, 0.8)); for (const g of [-1, 1]) { const x = g * (W / 2 - 0.0005); box('base.panel', 'powder', Math.min(x, x - g * 0.004), Math.max(x, x - g * 0.004) + 0, by0 + 0.1, yb - 0.1, 0.12, bz - 0.05, 0.0015, dimmer(kBase, 0.84)); } box('base.line', 'chrome', x0 + 0.08, x1 - 0.08, by0 - 0.003, by0 + 0.003, bz - 0.05, bz - 0.038, 0.001, kSt); }
        else { box('base', 'powder', x0, x1, by0, yb, 0, bz, 0, kBase); box('step', 'powder', x0 + 0.06, x1 - 0.06, yf, by0, 0, 0.3, 0, kBase); }
        // the basin: a round bowl set in the step's top
        lathe('basin', 'gloss', [0, yf + (by0 - yf) / 2, 0.3 - 0.002], [0, 0, 1], hi ? [[0, 0.2], [0.04, 0.23], [0.082, 0.24], [0.09, 0.237], [0.092, 0.23], [0.087, 0.222], [0.04, 0.208], [0.018, 0.17], [0.012, 0.06]] : [[0, 0.2], [0.09, 0.24], [0.088, 0.225], [0.018, 0.17]], N(28, 10), kWhite); if (hi) { lathe('basin.drain', 'chrome', [0, yf + (by0 - yf) / 2 + 0.1, 0.3 + 0.0145], [0, 0, 1], [[0, 0.02], [0.004, 0.02], [0.005, 0.015]], 12, lin(0xd8dadc)); box('basin.footrest', 'rubber', -0.05, 0.05, yf + (by0 - yf) / 2 - 0.09, yf + (by0 - yf) / 2 + 0.02, 0.31, 0.352, 0.012, kDark); }
        if (hi) rod('basin.spout', 'chrome', [0.2, by0 - 0.02, 0.3 + 0.085], [0.12, by0 - 0.08, 0.3 + 0.085], 0.01, lin(0xd8dadc), { n: 8 });
        // the chair: seat, back, two padded arm blocks
        const sw = W - 0.24, aw = 0.12;
        plump('seat', sw / 2 + N(0.004, 0), [[by0 - N(0.012, -0.02), SH - 0.066], [by0 + 0.12, SH - 0.06], [yb - 0.12, SH - 0.064]], 0.115, Object.assign({ r: 0.05, rc: 0.07, crown: 0.003 }, sewn(false)));
        const A = [0, yb - 0.1, SH - N(0.05, 0.02)], B = [0, yb - 0.04, H - 0.02];
        if (hi) {
          plump('back', W / 2 - 0.115, [[A[1], A[2]], [A[1] * 0.65 + B[1] * 0.35 - 0.02, A[2] * 0.65 + B[2] * 0.35], [A[1] * 0.3 + B[1] * 0.7 - 0.006, A[2] * 0.3 + B[2] * 0.7], [B[1] - 0.012, B[2]]], 0.1, Object.assign({ r: 0.045, rc: 0.1, wrap: 0.024 }, sewn(true)));
          F.plump(m, 'headrest', cMat, 0.15, [[B[1] - 0.085, B[2] - 0.15], [B[1] - 0.082, B[2] - 0.045]], 0.055, kC, { r: 0.025, rc: 0.045, wrap: 0.02, crown: 0.006, pipe: way ? kP : undefined });
          for (const [a, b, j] of [[x0, x0 + aw, 0], [x1 - aw, x1, 1]]) {
            side('arm.' + j, 'powder', a + 0.022, b - 0.022, [[by0 + 0.05, bz - 0.0005, 0.004], [yb - 0.08, bz - 0.0005, 0.004], [yb - 0.1, SH + 0.145], [by0 + 0.14, SH + 0.145, 0], [by0 + 0.09, SH + 0.1, 0], [by0 + 0.06, SH + 0.065, 0], [by0 + 0.025, SH + 0.065, 0]], 0.03, kBase);
            F.plump(m, 'arm.' + j + '.pad', cMat, aw / 2 - 0.004, [[by0 + 0.008, SH + 0.09], [by0 + 0.028, SH + 0.156], [by0 + 0.11, SH + 0.17], [yb - 0.12, SH + 0.168]], 0.062, kC, { cx: (a + b) / 2, r: 0.028, rc: 0.04, crown: 0.004 });
          }
          // (a little tray on the left arm, a cup in its hole, polish bottles)
          const tx = x0 + aw / 2 - 0.01, ty = by0 + 0.2, tz = SH + 0.203; block('tray', 'gloss', tx - 0.05, tx + 0.09, ty - 0.1, ty + 0.13, tz - 0.004, tz + 0.012, 0.03, dimmer(kDark, 1.6), 0.003); lathe('tray.cup', 'china', [tx + 0.045, ty - 0.045, tz + 0.0116], [0, 0, 1], [[0, 0.024], [0.075, 0.031], [0.075, 0.028], [0.006, 0.022]], 14, kWhite); for (let i = 0; i < 3; i++) { const p = [tx - 0.022 + i * 0.035, ty + 0.085, tz + 0.0116]; lathe('tray.polish', 'gloss', p, [0, 0, 1], [[0, 0.011], [0.026, 0.012], [0.032, 0.006]], 10, lin([0xc8283a, 0xe88aa0, 0x6a2a6a, 0xe8b04a, 0x2a6a8a][(way + i * 2) % 5])); lathe('tray.polish', 'plastic', add(p, [0, 0, 0.0315]), [0, 0, 1], [[0, 0.0065], [0.034, 0.005]], 8, kDark); }
          box('step.lip', 'chrome', x0 + 0.15, x1 - 0.15, yf - 0.004, yf + 0.008, 0.235, 0.247, 0.0015, kSt);
        } else { pad('back', 0, W / 2 - 0.115, A, B, 0.1); for (const [a, b, j] of [[x0, x0 + aw, 0], [x1 - aw, x1, 1]]) box('arm.' + j, cMat, a, b, by0 + 0.02, yb - 0.1, bz, SH + 0.2, 0, kC); }
        seats.push({ p: [0, by0 + (yb - 0.12 - by0) * 0.35, SH], facing: [0, -1], h: SH });
        probes.push({ name: 'seat', size: 'sh', value: SH, range: SK.pedicure.sh });
        break;
      }
      case 'station': {
        // a counter cabinet with drawers, a mirror on a backing panel above it
        const ch = SH, kT = kB;
        const V = [0, 0, 1], zt = ch - 0.0004, R = F.rng((s.colors.seed || 1) + 9), kI = lin(0x26262a);
        if (hi) { box('counter.kick', 'powder', x0 + 0.03, x1 - 0.03, yf + 0.05, yb, 0, 0.0805, 0, kDark, sharp); box('counter', 'powder', x0, x1, yf, yb, 0.08, ch - 0.03, 0.006, kT); } else box('counter', 'powder', x0, x1, yf, yb, 0, ch - 0.03, 0, kT);
        box('counter.top', 'gloss', x0 - 0.01, x1 + 0.01, yf - 0.01, yb, ch - 0.03, ch, N(0.005, 0), lin([0x2a2c30, 0xe8e4dc, 0x2a2c30, 0x5a4a40][way]));
        // (three drawers, or two over a door)
        const fr9 = way % 2 ? [[0.1, 0.42, 1], [0.426, 0.6, 0], [0.606, ch - 0.045, 0]] : [[0.1, 0.34, 0], [0.346, 0.58, 0], [0.586, ch - 0.045, 0]];
        fr9.forEach(([z0, z1, door], i) => { box('drawer.' + i, 'powder', x0 + 0.012, x1 - 0.012, yf - 0.016, yf + 0.0005, z0, z1, N(0.003, 0), kT.map((v) => v * 0.94)); if (hi) { const px = door ? x1 - 0.09 : 0, w = door ? 0.0055 : 0.075, a = door ? z1 - 0.17 : z1 - 0.052, b = door ? z1 - 0.03 : z1 - 0.041; box('drawer.' + i + '.pull', 'chrome', px - w, px + w, yf - 0.0305, yf - 0.0215, a, b, 0.003, kSt); for (const g of [-1, 1]) { const q = [px + (door ? 0 : g * 0.06), 0, door ? (a + b) / 2 + g * 0.05 : (a + b) / 2]; rod('drawer.' + i + '.pull', 'chrome', [q[0], yf - 0.026, q[2]], [q[0], yf - 0.0155, q[2]], 0.004, kSt, { n: 8 }); } } });
        // the mirror, four ways: tubes of light at its sides, bulbs round it, an arch in a thin black frame, a round-cornered one with its glow behind
        const ym = yb - 0.04, mz0 = ch + 0.16, mz1 = H - 0.05, mc = (mz0 + mz1) / 2, mh = (mz1 - mz0) / 2, fw = { u: [1, 0, 0], v: V, w: [0, -1, 0] };
        box('frame', 'powder', x0, x1, ym, yb, ch - 0.001, H, N(0.008, 0), kT);
        if (!hi) box('mirror', 'mirror', x0 + 0.07, x1 - 0.07, ym - 0.006, ym, mz0, mz1, 0, lin(0xe8eef0), sharp);
        else {
          const plate = (name, mat, w, h, r, top, a, b, k, e = 0) => { const P = top ? F.densify([[-w, -h], [w, -h], ...Array.from({ length: 13 }, (_, i) => { const q = (i / 12) * PI9; return [Math.cos(q) * w, h - w + Math.sin(q) * w]; })], 0.15) : r ? F.densify(K.rrect(w, h, r, 5), 0.2) : [[-w, -h], [w, -h], [w, h], [-w, h]]; m.as(name, mat, () => F.slab(m, Object.assign({ o: [0, ym, mc] }, fw), P, a, b, e, k, { nE: e ? 2 : 1, nT: 1 }), { joint: true }); }, kG = lin(0xe8eef0), kL = lin(0xfff2dc), hw = W / 2;
          if (way === 0) { plate('mirror', 'mirror', hw - 0.11, mh, 0, 0, -0.0005, 0.006, kG); for (const g of [-1, 1]) { const x = g * (hw - 0.055); rod('light', 'lamp', [x, ym - 0.026, mz0 + 0.05], [x, ym - 0.026, mz1 - 0.05], 0.014, kL, { n: 12 }); for (const z of [mz0 + 0.03, mz1 - 0.055]) { lathe('light.cap', 'chrome', [x, ym - 0.026, z], V, [[0, 0.013], [0.003, 0.017], [0.0235, 0.017], [0.026, 0.0145]], 14, kSt); box('light.cap', 'chrome', x - 0.012, x + 0.012, ym - 0.024, ym + 0.0005, z + 0.004, z + 0.022, 0.002, kSt); } } }
          else if (way === 1) { plate('mirror.edge', 'gloss', hw - 0.02, mh + 0.03, 0.02, 0, -0.0005, 0.012, kI, 0.003); plate('mirror', 'mirror', hw - 0.095, mh - 0.045, 0, 0, 0.003, 0.0155, kG); const bulb = (x, z) => { lathe('light.cap', 'chrome', [x, ym - 0.0115, z], [0, -1, 0], [[0, 0.02], [0.006, 0.017], [0.008, 0.012]], 12, kSt); lathe('light', 'lamp', [x, ym - 0.019, z], [0, -1, 0], [[0, 0.01], [0.008, 0.019], [0.02, 0.023], [0.033, 0.018], [0.041, 0.007]], 12, kL); }; for (let i = 0; i < 6; i++) for (const g of [-1, 1]) bulb(g * (hw - 0.0575), mz0 + 0.02 + (i / 5) * (2 * mh - 0.035)); for (const x of [-0.5, 0, 0.5]) bulb(x * (hw - 0.0575), mz1 - 0.015); }
          else if (way === 2) { plate('mirror.edge', 'powder', hw - 0.07, mh, 0, 1, -0.0005, 0.016, kI); plate('mirror', 'mirror', hw - 0.082, mh - 0.012, 0, 1, 0.006, 0.019, kG); }
          else { plate('light', 'lamp', hw - 0.055, mh - 0.005, 0.07, 0, -0.0005, 0.007, kL); plate('mirror', 'mirror', hw - 0.07, mh - 0.02, 0.06, 0, 0.0065, 0.022, kG, 0.002); }
          // on the counter, along the back: combs in blue, bottles, the brushes in their pot, the dryer and irons in a holder
          const y = ym - 0.055, g = R() < 0.5 ? 1 : -1, X = (u) => g * u * (hw - 0.07), jar = [X(-0.98), y, zt], kA = lin(pick([0x7a4a8a, 0x2f7a6a, 0xe8e0d0, 0xc87a3a, 0xd8909a], R));
          lathe('jar', 'glass', jar, V, [[0, 0.036], [0.15, 0.036]], 16, lin(0xd8ecf4)); lathe('jar', 'gloss', add(jar, [0, 0, 0.004]), V, [[0, 0.033], [0.1, 0.033]], 14, lin(0x3a8ac0)); lathe('jar', 'chrome', add(jar, [0, 0, 0.1495]), V, [[0, 0.038], [0.012, 0.038], [0.016, 0.02]], 16, kSt); for (let i = 0; i < 3; i++) box('jar', 'plastic', jar[0] - 0.012 + i * 0.01, jar[0] - 0.009 + i * 0.01, y - 0.013, y + 0.013, ch + 0.09, ch + 0.2 + i * 0.012, 0, lin([0x26262a, 0xe8e0d0, 0x26262a][i]), sharp);
          for (let i = 0; i < 2; i++) { const x = X(-0.68 + i * 0.22), h = 0.13 + i * 0.025; lathe('bottle', 'gloss', [x, y + 0.012, zt], V, [[0, 0.022], [0.004, 0.025], [h, 0.025], [h + 0.016, 0.011], [h + 0.028, 0.011]], 14, i ? kA : lin(0x26262a)); if (i) { rod('bottle', 'plastic', [x, y + 0.012, ch + h + 0.025], [x, y + 0.012, ch + h + 0.05], 0.005, kI, { n: 8 }); box('bottle', 'plastic', x - 0.007, x + 0.007, y - 0.022, y + 0.02, ch + h + 0.048, ch + h + 0.06, 0.003, kI); } else { box('bottle', 'plastic', x - 0.011, x + 0.011, y - 0.026, y + 0.026, ch + h + 0.0265, ch + h + 0.05, 0.004, kA); rod('bottle', 'plastic', [x, y - 0.018, ch + h + 0.028], [x, y - 0.03, ch + h - 0.002], 0.0035, kA, { n: 6 }); } lathe('bottle', 'paper', [x, y + 0.012, ch + h * 0.25], V, [[0, 0.0256], [h * 0.45, 0.0256]], 14, i ? kWhite : kA); }
          const pot = [X(-0.12), y, zt]; lathe('brush.pot', 'china', pot, V, [[0, 0.036], [0.09, 0.041], [0.09, 0.037], [0.006, 0.033]], 18, way === 1 ? kI : kWhite); for (let i = 0; i < 4; i++) { const q = i * 1.57 + 0.5, c = Math.cos(q), d = Math.sin(q) * 0.7, b0 = [pot[0] + c * 0.012, y + d * 0.012, zt + 0.007], b1 = [pot[0] + c * 0.032, y + d * 0.03, zt + 0.115], up = unit(sub(b1, b0)); rod('brush.' + i, i % 2 ? 'beech' : 'plastic', b0, b1, 0.0055, i % 2 ? lin(0x9a6a40) : kI, { n: 8 }); lathe('brush.' + i, i % 2 ? 'fabric' : 'rubber', add(b1, up.map((v) => v * -0.003)), up, [[0, 0.007], [0.006, 0.018], [0.075, 0.018], [0.083, 0.008]], 12, lin([0x26262a, 0xc8a878, 0x7a2a3a, 0x3a3a40][i])); }
          const hx = X(0.55), hy = y - 0.002; box('holder', 'stainless', hx - 0.1, hx + 0.1, hy - 0.042, hy + 0.042, zt, zt + 0.075, 0.006, kSt); const dx = hx - g * 0.05, kDry = lin(pick([0x26262a, 0xb03048, 0xe8e6e0, 0x4a4a8a], R));
          lathe('dryer', 'gloss', [dx, hy, zt + 0.07], V, [[0, 0.021], [0.05, 0.024], [0.056, 0.03], [0.09, 0.038], [0.15, 0.04], [0.165, 0.036]], 18, kDry); lathe('dryer.grille', 'chrome', [dx, hy, zt + 0.2345], V, [[0, 0.033], [0.004, 0.032], [0.006, 0.024]], 18, kSt);
          m.as('dryer.grip', 'gloss', () => K.sweepPath(m, [[dx, hy - 0.03, zt + 0.185], [dx, hy - 0.08, zt + 0.178], [dx, hy - 0.135, zt + 0.16]], K.rrect(0.015, 0.012, 0.01, 2), kDry, [1, 0, 0]), { joint: true }); m.as('dryer.cord', 'rubber', () => K.sweepPath(m, flow([[dx, hy - 0.132, zt + 0.162], [dx + g * 0.01, hy - 0.16, zt + 0.12], [dx + g * 0.05, hy - 0.12, zt + 0.02], [dx + g * 0.12, hy - 0.07, zt + 0.0045], [dx + g * 0.165, hy + 0.0, zt + 0.0045]], 4), K.circle(0.0035, 6), kI, [1, 0.2, 0.1]), { joint: true });
          for (let i = 0; i < 2; i++) { const x = hx + g * (0.022 + i * 0.046); lathe('iron.' + i, 'plastic', [x, hy, zt + 0.07], V, [[0, 0.011], [0.02, 0.0155], [0.13, 0.014], [0.145, 0.009]], 12, i ? kI : kDry); box('iron.' + i, 'chrome', x - 0.004, x + 0.004, hy - 0.021, hy - 0.012, zt + 0.1, zt + 0.15, 0.002, kSt); }
        }
        probes.push({ name: 'counter', x: 0, y: 0, range: SK.station.sh });
        return { probes, seats, surfaces: [{ rect: [x0 + 0.04, yf + 0.03, x1 - 0.04, yb - 0.2], z: ch }], mount: 'floor', clearance: { front: 1.0, back: 0, side: 0 } };
      }
      case 'hooddryer': {
        // the chair on its frame (seat, back, padded arms), a post rising behind it and an arm forward
        // from its top holding the hood, its rim at the sitter's ears (about 1.1 m)
        const sw = W - 0.16, fy0 = yf + 0.04, fy1 = yb - 0.16, aw = 0.07;
        const A = [0, fy1 - 0.02, SH - 0.01], B = [0, fy1 + 0.06, SH + 0.5];
        if (hi) {
          block('frame.kick', 'powder', -sw / 2 + 0.05, sw / 2 - 0.05, fy0 + 0.05, fy1 - 0.04, 0, 0.0605, 0.03, kDark, 0); block('frame', 'powder', -sw / 2 + 0.012, sw / 2 - 0.012, fy0 + 0.012, fy1, 0.06, SH - 0.09, 0.03, kB);
          for (const [a, b, j] of [[x0, x0 + aw, 0], [x1 - aw, x1, 1]]) {
            const cx = (a + b) / 2, z1 = SH + 0.165; for (const [i, x] of [[0, a + 0.014], [1, b - 0.014]]) if (i === (j ? 1 : 0)) m.as('arm.' + j + '.bar', mMat, () => K.sweepPath(m, F.densify(ease([[fy0 + 0.03, 0.0125], [fy1, 0.0125], [fy1, z1], [fy0 + 0.03, z1]], 0.09), 0.2).map(([y, z]) => [x, y, z]), K.circle(0.0115, 8), kM, [1, 0, 0], { closed: true }), { joint: true });
            for (const y of [fy0 + 0.13, fy1 - 0.1]) rod('arm.' + j + '.tie', mMat, [j ? b - 0.014 : a + 0.014, y, SH - 0.13], [j ? sw / 2 - 0.02 : -sw / 2 + 0.02, y, SH - 0.13], 0.009, kM, { n: 8 }), rod('arm.' + j + '.tie', mMat, [j ? b - 0.014 : a + 0.014, y, 0.0125], [j ? b - 0.014 : a + 0.014, y, SH - 0.13], 0.007, kM, { n: 8 });
            F.plump(m, 'arm.' + j, cMat, aw / 2, [[fy0 + 0.035, z1 + 0.008], [fy0 + 0.11, z1 + 0.022], [fy1 - 0.05, z1 + 0.022]], 0.046, kC, { cx, r: 0.021, rc: 0.032, crown: 0.004 });
          }
        } else { box('frame', 'powder', -sw / 2, sw / 2, fy0, fy1, 0, SH - 0.088, 0, kB); for (const [a, b, j] of [[x0, x0 + aw, 0], [x1 - aw, x1, 1]]) box('arm.' + j, cMat, a, b, fy0 + 0.04, fy1, 0, SH + 0.2, 0, kC); }
        plump('seat', sw / 2 - N(0.008, 0), [[fy0 - N(0.012, -0.01), SH - 0.055], [fy0 + 0.1, SH - 0.05], [fy1, SH - 0.054]], 0.092, Object.assign({ r: 0.042, rc: 0.055, crown: 0.004 }, sewn(false)));
        plump('back', sw / 2 - 0.02, [[A[1], A[2]], [A[1] * 0.65 + B[1] * 0.35 - 0.014, A[2] * 0.65 + B[2] * 0.35], [A[1] * 0.3 + B[1] * 0.7, A[2] * 0.3 + B[2] * 0.7], [B[1], B[2]]], 0.085, Object.assign({ r: 0.038, rc: 0.08, wrap: 0.024 }, sewn(true)));
        const py = yb - 0.04, hz0 = 1.1, hr = Math.min(0.2, W / 2 - 0.06), hy = fy1 - 0.14;
        lathe('post.foot', mMat, [0, py, 0], [0, 0, 1], [[0, 0.12], [0.03, 0.12], [0.04, 0.03]], N(20, 8), kM);
        rod('post', mMat, [0, py, 0.03], [0, py, H - 0.04], 0.022, kM, { n: N(10, 6) });
        rod('post.arm', mMat, [0, py, H - 0.04], [0, hy + N(hr * 0.38, hr - 0.015), H - 0.04], 0.018, kM, { n: N(10, 6) });
        const hh = H - 0.02 - hz0; lathe('hood', 'gloss', [0, hy, hz0], [0, 0, 1], hi ? [[0, hr - 0.004], [0.006, hr], [0.1, hr * 0.985], [0.17, hr * 0.92], [0.235, hr * 0.78], [hh * 0.82, hr * 0.56], [hh * 0.94, hr * 0.38], [hh, hr * 0.3], [hh, hr * 0.12], [hh * 0.9, hr * 0.12], [hh * 0.8, hr * 0.46], [0.22, hr * 0.7], [0.16, hr * 0.83], [0.095, hr * 0.9], [0.004, hr * 0.92], [0, hr - 0.004]] : [[0, hr], [hh, hr * 0.35]], N(32, 10), kB, hi ? { caps: [false, false] } : undefined);
        if (hi) {
          lathe('hood.rim', 'chrome', [0, hy, hz0], [0, 0, 1], [[0.012, hr * 0.99], [0.012, hr + 0.004], [0.024, hr + 0.004], [0.024, hr * 0.98]], 32, kSt); lathe('hood.cap', 'plastic', [0, hy, H - 0.0204], [0, 0, 1], [[0, hr * 0.3], [0.008, hr * 0.28], [0.014, hr * 0.12]], 20, kDark);
          // (its controls, on the side by the hand: a dial, a timer, two lamps)
          const px = hr * 0.93 + 0.008; box('hood.panel', 'plastic', px - 0.008, px + 0.024, hy - 0.05, hy + 0.05, hz0 + 0.045, hz0 + 0.155, 0.008, kDark); for (const [i, z] of [[0, 0.075], [1, 0.122]]) { lathe('hood.dial', 'chrome', [px + 0.0235, hy - 0.012, hz0 + z], [1, 0, 0], [[0, 0.016], [0.01, 0.014], [0.012, 0.01]], 14, kSt); lathe('hood.light', 'lamp', [px + 0.0235, hy + 0.028, hz0 + z], [1, 0, 0], [[0, 0.005], [0.0035, 0.004]], 8, lin(i ? 0xe85a3a : 0x5ad07a)); }
        }
        seats.push({ p: [0, fy0 + (fy1 - fy0) * 0.35, SH], facing: [0, -1], h: SH });
        probes.push({ name: 'seat', size: 'sh', value: SH, range: SK.hooddryer.sh });
        break;
      }
      case 'colorbar': {
        // the base cabinet and its top, a small square sink with its faucet at one end, a backing
        // panel up the wall and two open shelves of color tubes on it
        const ch = SH, kT = kB, kTop = lin(0x2a2c30), pt = 0.03, sd = 0.18;
        box('cabinet', 'powder', x0, x1, yf, yb, 0, ch - 0.03, N(0.008, 0), kT);
        box('top', 'gloss', x0 - 0.01, x1 + 0.01, yf - 0.01, yb, ch - 0.03, ch, N(0.005, 0), kTop);
        const sx = x1 - 0.3;
        if (!hi) box('sink', 'stainless', sx - 0.17, sx + 0.17, yf + 0.08, yf + 0.38, ch, ch + 0.09, 0, lin(0xc8cacc));
        else { // (a steel basin standing on the top, open, its drain; the cabinet's doors; the shades on a board, brushes on a rail)
          const kSt = lin(0xc8cacc), a = sx - 0.17, b = sx + 0.17, c = yf + 0.08, d = yf + 0.38, w = 0.012; box('sink', 'stainless', a + 0.006, b - 0.006, c + 0.006, d - 0.006, ch, ch + 0.014, 0, kSt, { as: { sharp: true } }); for (const [e, f, g, h] of [[a, b, c, c + w], [a, b, d - w, d], [a, a + w, c + w - 0.0005, d - w + 0.0005], [b - w, b, c + w - 0.0005, d - w + 0.0005]]) box('sink', 'stainless', e, f, g, h, ch, ch + 0.09, 0, kSt, { as: { sharp: true } }); lathe('sink.drain', 'chrome', [sx, (c + d) / 2, ch + 0.0136], [0, 0, 1], [[0, 0.024], [0.004, 0.02]], 14, lin(0x8a8e92));
          const put = (n, mat, e, f, g, h, k, t = 0.004) => box(n, mat, e, f, yf - t, yf + 0.0005, g, h, 0, k, { as: { sharp: true } }), nd = W > 1.5 ? 3 : 2, dw = W / nd, kR = kT.map((v) => v * 0.7); for (let i = 0; i < nd; i++) { const e = x0 + i * dw + 0.012, f = x0 + (i + 1) * dw - 0.012; F.rim((u, v, g, h) => put('cabinet.rim', 'powder', u, v, g, h, kR), e, f, 0.11, ch - 0.045, 0.022); put('cabinet.pull', 'chrome', i % 2 ? e + 0.04 : f - 0.052, i % 2 ? e + 0.052 : f - 0.04, ch - 0.28, ch - 0.12, lin(0xd8dadc), 0.0095); } put('cabinet.kick', 'powder', x0 + 0.006, x1 - 0.006, 0.002, 0.09, kDark);
          const yp = yb - pt, wall = (n, mat, e, f, g, h, k, t = 0.004) => box(n, mat, e, f, yp - t, yp + 0.0005, g, h, 0, k, { as: { sharp: true } }), xl = x0 + 0.08, xr = sx - 0.3, SW = [0x2a1c18, 0x4a2a1c, 0x7a4424, 0xa8683a, 0xd0a060, 0xe8d0a0, 0xb83a2a, 0x7a2a5a, 0x3a4a9a, 0x2a8a7a], q = Math.min(10, Math.floor((xr - xl) / 0.055)), sw = (xr - xl) / q; F.words(m, 'panel.text', 'gloss', 'COLOR BAR', (xl + xr) / 2, ch + 0.3, 0.09, yp - 0.0036, yp + 0.0004, kT[1] < 0.3 ? lin(0xe8dcc4) : kDark, { wide: xr - xl }); { const zr = ch + 0.262; rod('panel.bar', 'chrome', [xl, yp - 0.026, zr], [xr, yp - 0.026, zr], 0.0042, lin(0xd8dadc), { n: 8 }); for (const u of [xl + 0.006, xr - 0.006]) rod('panel.bar', 'chrome', [u, yp - 0.026, zr], [u, yp + 0.0005, zr], 0.0036, lin(0xd8dadc), { n: 6 }); /* (locks of dyed hair on rings: strands fanning to a cut end) */ for (let i = 0; i < q; i++) { const u = xl + (i + 0.5) * sw, kh = lin(SW[i]), y9 = yp - 0.026; m.as('panel.shade', 'chrome', () => K.torus(m, [u, y9, zr - 0.006], [1, 0.25, 0], 0.0105, 0.0016, 12, 5, lin(0xd8dadc)), { joint: true }); lathe('panel.shade', 'plastic', [u, y9, zr - 0.017], [0, 0, -1], [[0, 0.0062], [0.002, 0.0074], [0.013, 0.0074]], 10, lin(0x2a2c34)); for (let v = 0; v < 7; v++) { const e = (v - 3) / 3, f = v % 2 ? 0.004 : -0.002, kk = kh.map((w) => Math.min(1, w * (0.85 + 0.12 * ((v * 3) % 4)))); m.as('panel.shade', 'gloss', () => K.sweepPath(m, [[u + e * 0.004, y9 + f * 0.4, zr - 0.029], [u + e * 0.0125, y9 - 0.004 + f, zr - 0.055], [u + e * 0.0145 + 0.002, y9 + f, zr - 0.085], [u + e * 0.0115, y9 + 0.003 + f, zr - 0.112 - 0.004 * ((v * 5) % 3)]], K.circle(0.0042, 6), kk, [1, 0, 0], { scale: (g) => [0.8, 1.05, 1, 0.55][Math.min(3, g)] }), { joint: true }); } } }
          const bx = sx - 0.22; rod('rail', 'chrome', [bx, yp - 0.03, ch + 0.34], [x1 - 0.06, yp - 0.03, ch + 0.34], 0.005, lin(0xd8dadc), { n: 6 }); for (const u of [bx + 0.01, x1 - 0.07]) rod('rail', 'chrome', [u, yp - 0.03, ch + 0.34], [u, yp + 0.0005, ch + 0.34], 0.004, lin(0xd8dadc), { n: 6 }); for (let i = 0; i < 4; i++) { const u = bx + 0.05 + i * 0.045; rod('brush', 'plastic', [u, yp - 0.03, ch + 0.337], [u, yp - 0.03, ch + 0.22], 0.0045, kDark, { n: 6 }); box('brush.head', 'fabric', u - 0.014, u + 0.014, yp - 0.034, yp - 0.026, ch + 0.17, ch + 0.222, 0, lin([0xd8c8a8, 0xc83a32, 0x2a2420, 0x8a3a8a][i]), { as: { sharp: true } }); }
        }
        rod('faucet', 'chrome', [sx, yb - pt - 0.04, ch], [sx, yb - pt - 0.04, ch + 0.3], 0.012, lin(0xd8dadc), { n: N(8, 4) });
        rod('faucet.spout', 'chrome', [sx, yb - pt - 0.04, ch + 0.3], [sx, yf + 0.26, ch + 0.26], 0.01, lin(0xd8dadc), { n: N(8, 4) });
        box('panel', 'powder', x0, x1, yb - pt, yb, ch, H, N(0.006, 0), kT);
        const R = F.rng(s.colors.seed || 1), TUBE = [0xc83a32, 0x8a3a8a, 0xe3a91c, 0x5a3420, 0x2a2420, 0xd8c8a8, 0xa86a3a, 0x3a5aa8];
        for (const [z, j] of [[ch + 0.45, 0], [ch + 0.8, 1]]) {
          box('shelf.' + j, 'powder', x0 + 0.02, x1 - 0.02, yb - pt - sd, yb - pt, z, z + 0.02, N(0.004, 0), kT);
          const n = Math.floor((W - 0.08) / 0.05);
          for (let i = 0; i < n; i++) {
            const tx = x0 + 0.04 + 0.05 * i + 0.025, th = 0.14 + 0.04 * R();
            if (hi) { const nm = 'tube.' + j + '.' + i, k = lin(pick(TUBE, R)), ya = yb - pt - 0.15, z9 = z + 0.02; const say = (t, zc, h, kk) => F.flatWords(m, nm, 'paper', t, { o: [tx, ya - 0.0004, zc], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, h, kk, { mid: 1, wide: 0.032, d: 0.0008 }), no = ((i >> 2) % 9) + 1 + '.' + ((i * 3 + j) % 7);
              // (tubes standing on their caps, crimped at the top; cartons with their shade in the window and its number; a jar of powder)
              if ((i >> 2) % 4 === 2) { const yc = ya + 0.02; lathe(nm, 'plastic', [tx, yc, z9 - 0.0002], [0, 0, 1], [[0, 0.0105], [0.002, 0.0118], [0.02, 0.0112], [0.0222, 0.0095]], 12, lin(0xf0eee8)); lathe(nm, 'gloss', [tx, yc, z9 + 0.0218], [0, 0, 1], [[0, 0.0095], [0.003, 0.0165], [0.05, 0.017], [th - 0.05, 0.0165]], 14, lin(0xe8e6e2), { as: { joint: true } }); lathe(nm, 'gloss', [tx, yc, z9 + 0.034], [0, 0, 1], [[0, 0.0172], [0.034, 0.0176], [0.036, 0.0168]], 14, k, { as: { joint: true } }); m.as(nm, 'gloss', () => { const q = 14, za = z9 + th - 0.0285, zb = z9 + th - 0.008, P = (i9, t) => { const a = (i9 / q) * 2 * Math.PI, e = 1 - t; return [tx + Math.cos(a) * (0.0165 + 0.0035 * t), yc + Math.sin(a) * (0.0165 * e + 0.0016 * t), za + (zb - za) * t]; }; for (let v = 0; v < q; v++) for (let t = 0; t < 2; t++) { const A = P(v, t / 2), C2 = P(v + 1, t / 2), E = P(v + 1, (t + 1) / 2), G9 = P(v, (t + 1) / 2), am = ((v + 0.5) / q) * 2 * Math.PI; m.quad(A, C2, E, G9, K.unit([Math.cos(am), Math.sin(am), 0.3]), lin(0xe8e6e2)); } }, { solid: false, joint: true }); box(nm, 'foil', tx - 0.02, tx + 0.02, yc - 0.0019, yc + 0.0019, z9 + th - 0.0085, z9 + th, 0, lin(0xd8d6d2), { as: { sharp: true, joint: true } }); }
              else if ((i >> 2) % 4 === 3 && i % 4 < 3) { const jx = tx + 0.01 + 0.0175 * (i % 4), yc = ya + 0.036; lathe(nm, 'plastic', [jx, yc, z9 - 0.0002], [0, 0, 1], [[0, 0.03], [0.004, 0.033], [0.072, 0.033], [0.08, 0.029]], 18, lin(0xf2f0ec)); lathe(nm, 'paper', [jx, yc, z9 + 0.014], [0, 0, 1], [[0, 0.0334], [0.046, 0.0334]], 18, k); lathe(nm, 'gloss', [jx, yc, z9 + 0.0795], [0, 0, 1], [[0, 0.033], [0.002, 0.0345], [0.02, 0.0345], [0.023, 0.032]], 18, lin(0x2a2c34)); }
              else if ((i >> 2) % 4 !== 3) { const wt = (i >> 2) % 4 === 1, kc = lin(wt ? 0xf0ece4 : 0x2a2c34), ki = lin(wt ? 0x2a2c34 : 0xf0ece4); box(nm, 'carton', tx - 0.02, tx + 0.02, ya, ya + 0.05, z9, z9 + 0.15, 0.002, kc, { seg: 1 }); box(nm, 'paper', tx - 0.0204, tx + 0.0204, ya - 0.0006, ya + 0.02, z9 + 0.0215, z9 + 0.024, 0, k, { as: { sharp: true, joint: true } }); m.as(nm, 'gloss', () => K.torus(m, [tx, ya, z9 + 0.05], [0, 1, 0], 0.0125, 0.0024, 14, 5, k), { joint: true }); lathe(nm, 'gloss', [tx, ya + 0.0005, z9 + 0.05], [0, -1, 0], [[0, 0.0115], [0.003, 0.006]], 12, k.map((v) => Math.min(1, v * 1.25)), { as: { joint: true } }); say(no, z9 + 0.118, 0.017, ki); box(nm, 'paper', tx - 0.013, tx + 0.013, ya - 0.0006, ya + 0.002, z9 + 0.0935, z9 + 0.0955, 0, k, { as: { sharp: true, joint: true } }); } }
          }
          if (!hi) box('tube.' + j, 'gloss', x0 + 0.04, x0 + 0.04 + 0.05 * n, yb - pt - 0.15, yb - pt - 0.11, z + 0.02, z + 0.16, 0, lin(pick(TUBE, R)));
        }
        probes.push({ name: 'counter', x: 0, y: yf + 0.1, range: SK.colorbar.sh });
        return { probes, seats, surfaces: [{ rect: [x0 + 0.04, yf + 0.04, sx - 0.25, yb - pt - 0.02], z: ch }], mount: 'floor', clearance: { front: 0.9, back: 0, side: 0 } };
      }
      default: {
        // massage chair: a plinth, a deep seat between arm enclosures, a tall reclined back with a
        // head pillow, a leg rest sloping down in front
        const bz = SH - 0.12, sw = W - 0.28, aw = 0.14, sy0 = yf + 0.42, sy1 = yb - 0.25;
        box('base', 'powder', x0 + aw - 0.01, x1 - aw + 0.01, sy0, yb - 0.1, 0, bz, N(0.02, 0), kDark);
        const A = [0, sy1 + 0.01, SH - 0.02], B = [0, yb - 0.08, H - 0.02], L0 = [0, sy0 - N(0.002, 0.02), SH - N(0.076, 0.08)], L1 = [0, yf + N(0.05, 0.072), 0.12], hb = sw / 2 + 0.005, q9 = (f, y = 0) => [A[1] + (B[1] - A[1]) * f + y, A[2] + (B[2] - A[2]) * f];
        plump('seat', sw / 2, [[sy0 - N(0.012, -0.01), SH - 0.07], [sy0 + 0.1, SH - 0.063], [sy1, SH - 0.07]], 0.12, Object.assign({ r: 0.05, rc: 0.06, crown: 0.003 }, sewn(false)));
        if (hi) {
          // (the back: a dark shell behind, its padding in rolls, a pad down each side, a pillow for the head)
          plump('back', hb, [q9(0), q9(0.3, -0.022), q9(0.65, -0.004), q9(1, 0.006)], 0.12, { r: 0.05, rc: 0.1, rows: way % 2 ? 6 : 0, ribs: way % 2 ? 0 : 2, deep: 0.014, wrap: 0.02 });
          for (const g of [-1, 1]) F.plump(m, 'back.wing', cMat, 0.042, [q9(0.38, -0.082), q9(0.68, -0.09), q9(0.95, -0.062)], 0.085, dimmer(kC, 0.8), { cx: g * (hb - 0.036), r: 0.036, rc: 0.04, crown: 0.004 });
          F.plump(m, 'back.pillow', cMat, hb * 0.6, [q9(0.74, -0.083), q9(0.94, -0.07)], 0.06, kC, { r: 0.027, rc: 0.05, wrap: 0.014, pipe: way === 1 ? kP : undefined });
          for (const [a, b, j] of [[x0, x0 + aw, 0], [x1 - aw, x1, 1]]) {
            side('arm.' + j, 'gloss', a + 0.008, b - 0.008, [[sy0 + 0.05, 0, 0], [yb - 0.15, 0, 0], [yb - 0.122, SH + 0.1, 0.06], [yb - 0.2, SH + 0.154, 0.06], [sy0 + 0.145, SH + 0.152, 0], [sy0 + 0.102, SH + 0.092, 0], [sy0 + 0.055, SH + 0.035, 0], [sy0 + 0.004, SH + 0.03, 0], [sy0 + 0.002, SH - 0.1, 0.05]], 0.05, kDark, 0.02);
            F.plump(m, 'arm.' + j + '.pad', cMat, aw / 2, [[sy0 - 0.004, SH + 0.06], [sy0 + 0.018, SH + 0.15], [sy0 + 0.1, SH + 0.182], [yb - 0.2, SH + 0.186]], 0.07, kC, { cx: (a + b) / 2, r: 0.032, rc: 0.045, crown: 0.004 });
            const xo = j ? b - 0.008 : a + 0.008; box('arm.' + j + '.trim', 'chrome', Math.min(xo, xo + (j ? 0.004 : -0.004)) - 0.0005, Math.max(xo, xo + (j ? 0.004 : -0.004)) + 0.0005, sy0 + 0.1, yb - 0.2, SH - 0.09, SH - 0.078, 0.001, kSt);
          }
          F.plump(m, 'legrest', cMat, sw / 2 - 0.02, [[L1[1], L1[2]], [(L0[1] + L1[1]) / 2 + 0.012, (L0[2] + L1[2]) / 2 - 0.012], [L0[1], L0[2]]], 0.12, kC, { r: 0.05, rc: 0.06, ribs: 2, deep: 0.03, crown: 0.012 });
          // (the remote in its stand on the right arm)
          const rx = x1 - aw / 2, ry = sy0 + 0.16, rz = SH + 0.222; box('remote', 'plastic', rx - 0.03, rx + 0.03, ry - 0.06, ry + 0.06, rz - 0.008, rz + 0.016, 0.006, lin(0x2c2e34)); box('remote.screen', 'lamp', rx - 0.022, rx + 0.022, ry + 0.005, ry + 0.045, rz + 0.0155, rz + 0.019, 0, lin(0x4a8ab8), sharp); for (let i = 0; i < 6; i++) box('remote.key', 'plastic', rx - 0.021 + (i % 3) * 0.0155, rx - 0.01 + (i % 3) * 0.0155, ry - 0.045 + (i >> 1 & 1) * 0 + Math.floor(i / 3) * 0.019, ry - 0.033 + Math.floor(i / 3) * 0.019, rz + 0.0155, rz + 0.0195, 0, lin(i === 0 ? 0xc8463a : 0xd8dade), sharp);
        } else {
          pad('back', 0, hb, A, B, 0.14); for (const [a, b, j] of [[x0, x0 + aw, 0], [x1 - aw, x1, 1]]) box('arm.' + j, cMat, a, b, sy0, yb - 0.12, 0, SH + 0.22, 0, kC); pad('legrest', 0, sw / 2 - 0.02, L0, L1, 0.12);
        }
        seats.push({ p: [0, sy0 + (sy1 - sy0) * 0.4, SH], facing: [0, -1], h: SH });
        probes.push({ name: 'seat', size: 'sh', value: SH, range: SK.massage.sh });
      }
    }
    return { probes, seats, surfaces: [], mount: 'floor', clearance: { front: 0.6, back: 0, side: 0 }, collideSplit: [SH + 0.02] };
  }

  // ---- laundry -----------------------------------------------------------------------------------
  const LK = {
    front: { w: [0.66, 0.72], d: [0.7, 0.8], h: [0.95, 1.05] },
    top: { w: [0.66, 0.72], d: [0.68, 0.74], h: [1.05, 1.12] },
    dryer: { w: [0.75, 0.82], d: [0.75, 0.85], h: [1.75, 1.9] },
    stack: { w: [0.66, 0.72], d: [0.7, 0.8], h: [1.85, 1.95] },
    folding: { w: [1.5, 2.4], d: [0.7, 0.8], h: [0.88, 0.92] },
    conveyor: { w: [2.4, 4.8], d: [0.8, 1.0], h: [2.0, 2.2] },
    drycleaner: { w: [1.6, 2.2], d: [1.2, 1.6], h: [1.9, 2.2] },
    cart: { w: [0.6, 0.95], d: [0.45, 0.65], h: (s) => (s.shelf === 'yes' ? [1.6, 1.85] : [0.85, 1.0]) },
    bulkhead: { w: [1.4, 7.2], d: [2.2, 2.5], h: [1.4, 1.65] },
  };
  F.family({
    id: 'laundry', name: 'Laundry', kind: 'laundry',
    budget: (s) => ({ l0: { front: 7500, top: 5000, dryer: 7500, stack: 14000, folding: 14000, conveyor: 6000 + Math.round(s.w * 9000), drycleaner: 18000, cart: 13000, bulkhead: 5000 + Math.round(s.w * 3400) }[s.kind], l1: { front: 300, top: 260, dryer: 360, stack: 500, folding: 300, conveyor: 300 + Math.round(s.w * 150), drycleaner: 900, cart: 600, bulkhead: 400 + Math.round(s.w * 70) }[s.kind] }),
    slots: { kind: Object.keys(LK), coin: ['yes', 'no'], shelf: ['yes', 'no'] },
    dims: { w: (s) => LK[s.kind].w, d: (s) => LK[s.kind].d, h: (s) => (typeof LK[s.kind].h === 'function' ? LK[s.kind].h(s) : LK[s.kind].h) },
    rules(s) {
      const out = [];
      if (s.coin === 'yes' && s.kind !== undefined && !['front', 'top', 'dryer', 'stack'].includes(s.kind)) out.push('a coin box is on a machine');
      return out;
    },
    styles: {
      laundromat: { kind: ['front', 'top', 'dryer', 'stack', 'folding'], coin: ['yes'], shelf: ['yes', 'no'] },
      home: { kind: ['front', 'top', 'stack'], coin: ['no'] },
      cleaners: { kind: ['conveyor', 'folding', 'drycleaner', 'cart'], coin: ['no'], shelf: ['no', 'yes'] },
      // (the laundromat's floor kit: the laundromat style's coin boxes don't fit these)
      island: { kind: ['bulkhead', 'cart'], coin: ['no'] },
    },
    // (accent and chase added after seed, so the older kinds' rolls are unchanged)
    palette(s, r) { return { body: pick([0xf2f2ee, 0xe8e8e4, 0xc8ccd0, 0x9aa0a6], r), seed: Math.floor(r() * 1e9), accent: pick([0x2a5aa8, 0x2a7a6a, 0x8a2a2a, 0x3a3c40], r), canvas: pick([0xd8cfb8, 0x6a7a5a, 0x3a4a6a, 0xe8e4da], r), chase: pick([0xc8ccd0, 0xe8e4dc, 0xd8d0c0], r) }; },
    details(s) {
      const m = ['front', 'top', 'dryer', 'stack'].includes(s.kind);
      if (m) return ['cabinet', 'panel', s.kind !== 'top' && 'door', s.kind === 'top' && 'lid', s.kind !== 'top' && 'glass', 'knob', s.coin === 'yes' && 'coin'];
      if (s.kind === 'drycleaner') return ['plinth', 'cabinet', 'door', 'door.glass', 'door.handle', 'door.hinge', 'panel', 'panel.screen', 'panel.stop', 'trap', 'vent', 'tank', 'tank.gauge', 'still', 'filter', 'pipe'];
      if (s.kind === 'cart') return ['caster', 'caster.0.fork', 'frame', 'basket', s.shelf === 'yes' && 'rack', s.shelf === 'yes' && 'rack.hanger'];
      if (s.kind === 'bulkhead') return ['plinth', 'nosing', 'chase', 'chase.cap', 'panel', 'panel.0.screw'];
      return s.kind === 'folding' ? ['top', 'leg', 'goods', s.shelf === 'yes' && 'shelf'] : ['rail', 'post', 'garment', 'hook'];
    },
    build: (s, lod, m) => buildLaundry(s, lod, m),
  });

  // a heap of wash: soft lumps, each its own piece of clothing. L: [[x, y, z, rx, ry, rz], ...] (its middle)
  const WASH = [0xe8e4da, 0x3a5a8a, 0xb83a34, 0x6a8a5a, 0xd8b84a, 0x8a8a8e, 0xf2f2ee, 0x2a3040, 0xc88aa0, 0x5a8aa8];
  // (n points round each: more for a heap seen close; folds run over a lump aslant, its rim limp and uneven)
  function heap(m, name, L, R, n = 12, lim = null) {
    const HT = F.homeTools(m, true), HS = n > 14 ? [-0.93, -0.7, -0.4, -0.1, 0.2, 0.46, 0.68, 0.85, 0.96] : [-0.92, -0.62, -0.2, 0.22, 0.58, 0.84, 0.97]; let last = -1;
    for (const [x, y, z, rx, ry, rz, turn] of L) {
      let c = Math.floor(R() * WASH.length); if (c === last) c = (c + 3) % WASH.length; last = c; const p1 = R() * 6, p2 = R() * 6, p3 = R() * 6, tw = 1.2 + R() * 1.4, ct = Math.cos(turn || 0), st = Math.sin(turn || 0), nf = n > 14 ? 5 : 3, dp = n > 14 ? 0.15 : 0.09;
      HT.loft(name, 'fabric', HS.map((h) => { const q = Math.sqrt(1 - h * h); return Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, fold = 1 - 2 * Math.abs(Math.sin((nf * a + p1 + tw * h * 2) / 2)), w = 1 + 0.12 * Math.sin(2 * a + p2) * (1 - h * 0.5) + dp * fold * q, dz = h > -0.5 ? q * (0.16 * Math.sin(2 * a + p3) + dp * fold) : 0, u = Math.cos(a) * rx * q * w, v = Math.sin(a) * ry * q * w; const X = x + u * ct - v * st, Y = y + u * st + v * ct, soft = (g, l) => (Math.abs(g) < l * 0.86 ? g : Math.sign(g) * l * (0.86 + 0.14 * (1 - Math.exp(-(Math.abs(g) / l - 0.86) / 0.14)))); return [lim ? soft(X, lim[0]) : X, lim ? soft(Y, lim[1]) : Y, z + (h + dz) * rz]; }); }), lin(WASH[c]), { as: { solid: false } });
    }
  }
  // what is on a folding table. At the cleaner's: shirts folded with a paper band round each pile, wrapped parcels tied
  // with string, shirt boxes, trousers laid over, a roll of wrapping paper, thread, the ticket book. At a coin laundry:
  // towels and shirts folded in piles, a jug of soap, a basket, a box of sheets, socks in pairs. One place is kept
  // clear to work in. In places 0.37 m wide, each thing [half width, half depth, height, how it is drawn, how it reads far off]
  function tableWork(m, hi, T, R, W, D, H, wash) {
    const { box, lathe, rod } = T, SH = { as: { sharp: true } }, z = H - 0.0004, fold = F.garments.folded, white = 0xf0eee8;
    const SHIRT = [0xf0eeea, 0xf0eeea, 0xa8c0dc, 0xd8c8d0, 0xc8d4c0], KP = pick([0x7aa4c8, 0xb8925e, 0xd8d2c4], R), kP = lin(KP), kStr = lin(0xf0ece0), TOWEL = pick([[0xe8e4dc, 0x7a9ab8], [0xd8b0a0, 0xf0e8dc], [0x8aa890, 0xe8e4d4], [0xf2f2ee, 0xc8ccd0]], R);
    const tie = (n, x, y, hw, hd, z0, z1) => { box(n, 'fabric', x - 0.002, x + 0.002, y - hd - 0.002, y + hd + 0.002, z0 + 0.001, z1 + 0.0022, 0, kStr, SH); box(n, 'fabric', x - hw - 0.002, x + hw + 0.002, y - 0.002, y + 0.002, z0 + 0.001, z1 + 0.0026, 0, kStr, SH); for (const g of [-1, 1]) box(n, 'fabric', x + (g < 0 ? -0.034 : 0.001), x + (g < 0 ? -0.001 : 0.034), y - 0.008, y + 0.008, z1 + 0.0004, z1 + 0.007, 0.002, kStr); };
    const slip = (n, x, y, z0, k) => { box(n, 'paper', x - 0.026, x + 0.026, y - 0.04, y + 0.04, z0 - 0.0004, z0 + 0.0008, 0, lin(0xf6f3e6), SH); box(n, 'paper', x - 0.026, x + 0.026, y + 0.022, y + 0.0398, z0, z0 + 0.0014, 0, lin(k), SH); for (let i = 0; i < 3; i++) box(n, 'paper', x - 0.02, x + 0.004 + 0.005 * i, y + 0.008 - i * 0.014, y + 0.012 - i * 0.014, z0, z0 + 0.0014, 0, lin(0x4a4c54), SH); };
    const n4 = 3 + Math.floor(R() * 3), nP = 2 + Math.floor(R() * 2), nB = 3 + Math.floor(R() * 3), nT = 4 + Math.floor(R() * 3), nC = 4 + Math.floor(R() * 4), sd = Math.floor(R() * 1e6);
    const THINGS = wash ? {
      towels: [0.15, 0.2, nT * 0.042, (n, x, y) => fold(m, n, x, y, z, 0.15, 0.2, nT * 0.042, Array.from({ length: nT }, (_, i) => lin(TOWEL[i % 2])), { n: nT, seed: sd, top: 'none', mat: 'fabric' }), TOWEL[0]],
      clothes: [0.13, 0.17, nC * 0.03, (n, x, y) => fold(m, n, x, y, z, 0.13, 0.17, nC * 0.03, Array.from({ length: nC }, () => lin(pick(WASH, R))), { n: nC, seed: sd + 1, top: 'crew' }), 0x5a7aa8],
      jeans: [0.12, 0.17, 0.09, (n, x, y) => fold(m, n, x, y, z, 0.12, 0.17, 0.09, [lin(0x3a5272), lin(0x2a3a5a)], { n: 2, seed: sd + 2, top: 'waist', mat: 'cloth.denim' }), 0x3a5272],
      soap: [0.13, 0.1, 0.27, (n, x, y) => { const k = lin(pick([0xd8622a, 0x2a6ab0, 0x3a9a6a], R)); box(n, 'plastic', x - 0.12, x, y - 0.05, y + 0.05, z, z + 0.22, 0.018, k); lathe(n, 'plastic', [x - 0.06, y, z + 0.219], [0, 0, 1], [[0, 0.03], [0.012, 0.03], [0.014, 0.027], [0.05, 0.025]], 16, lin(0xf0f0ea)); box(n, 'paper', x - 0.105, x - 0.015, y - 0.0512, y - 0.0496, z + 0.05, z + 0.17, 0, lin(0xf4f2ea), SH); F.flatWords(m, n, 'paper', 'WASH', { o: [x - 0.06, y - 0.0512, z + 0.1], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, 0.034, k, { mid: true, wide: 0.074, d: 0.0008 });
        box(n, 'carton', x + 0.03, x + 0.12, y - 0.06, y + 0.06, z, z + 0.05, 0, lin(0x8ac0d8), SH); box(n, 'paper', x + 0.05, x + 0.1, y - 0.03, y + 0.03, z + 0.0495, z + 0.056, 0.002, lin(0xf4f4f0)); }, 0xd8622a],
      socks: [0.13, 0.15, 0.05, (n, x, y) => { for (let i = 0; i < 5; i++) { const a = x - 0.085 + (i % 3) * 0.082, b = y + (i < 3 ? -0.08 : 0.06), k = lin(pick(WASH, R)); fold(m, n, a, b, z, 0.032, 0.055, 0.046, k, { n: 2, seed: sd + i, top: 'none' }); } }, 0x8a8a8e],
    } : {
      shirts: [0.14, 0.18, n4 * 0.034, (n, x, y) => { fold(m, n, x, y, z, 0.14, 0.18, n4 * 0.034, Array.from({ length: n4 }, () => lin(pick(SHIRT, R))), { n: n4, seed: sd, top: 'shirt' }); const zt = z + n4 * 0.034, k = lin(KP === 0xd8d2c4 ? 0x4a7ab0 : KP); box(n, 'paper', x - 0.143, x + 0.143, y - 0.06, y - 0.01, zt - 0.001, zt + 0.0022, 0, k, SH); for (const g of [-1, 1]) box(n, 'paper', x + (g < 0 ? -0.1432 : 0.1395), x + (g < 0 ? -0.1395 : 0.1432), y - 0.06, y - 0.01, z, zt + 0.002, 0, k, SH); }, 0xf0eeea],
      parcels: [0.155, 0.2, nP * 0.075 + 0.007, (n, x, y) => { for (let i = 0; i < nP; i++) { const a = z + i * 0.075, dx = (R() - 0.5) * 0.02, dy = (R() - 0.5) * 0.03, w = 0.142 - 0.006 * i, e = 0.182 - 0.008 * i; box(n, 'paper', x + dx - w, x + dx + w, y + dy - e, y + dy + e, a, a + 0.0752, 0.008, i % 2 ? kP.map((v) => v * 0.92) : kP); if (i === nP - 1) { tie(n, x + dx, y + dy, w, e, a, a + 0.0752); slip(n, x + dx + 0.07, y + dy - 0.09, a + 0.0752, 0xe8a0b0); } } }, KP],
      boxes: [0.155, 0.2, nB * 0.042, (n, x, y) => { for (let i = 0; i < nB; i++) { const a = z + i * 0.042, dx = (R() - 0.5) * 0.016; box(n, 'carton', x + dx - 0.145, x + dx + 0.145, y - 0.19, y + 0.19, a, a + 0.0421, 0.002, lin(i % 2 ? 0xe4e0d6 : white)); for (const g of [-1, 1]) { const fr = { o: [x + dx, y + g * 0.19, a + 0.021], u: [-g, 0, 0], v: [0, 0, 1], w: [0, g, 0] }; F.flatWords(m, n, 'paper', 'SHIRTS', fr, 0.02, kP.map((v) => v * 0.6), { mid: true, wide: 0.16 }); } if (i === nB - 1) F.flatWords(m, n, 'paper', 'CLEANERS', { o: [x + dx, y, a + 0.0421], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, 0.05, kP.map((v) => v * 0.6), { mid: true, wide: 0.23 }); } }, white],
      trousers: [0.13, 0.27, 0.066, (n, x, y) => fold(m, n, x, y, z, 0.13, 0.27, 0.066, [lin(0x3a3e4a), lin(0x6a6058), lin(0x34405a)], { n: 3, seed: sd + 3, top: 'waist' }), 0x4a4c54],
      roll: [0.16, 0.29, 0.15, (n, x, y) => { const kI = lin(0x4a4e54); for (const g of [-1, 1]) { box(n, 'iron', x - 0.08, x + 0.08, y + g * 0.28 - 0.005, y + g * 0.28 + 0.005, z, z + 0.012, 0, kI, SH); box(n, 'iron', x - 0.02, x + 0.02, y + g * 0.28 - 0.005, y + g * 0.28 + 0.005, z + 0.0115, z + 0.1, 0, kI, SH); } rod(n, 'chrome', [x, y - 0.279, z + 0.082], [x, y + 0.279, z + 0.082], 0.01, lin(0xc8ccd0), { n: 8 }); lathe(n, 'paper', [x, y - 0.255, z + 0.082], [0, 1, 0], [[0, 0.02], [0.0005, 0.066], [0.17, 0.066], [0.34, 0.066], [0.5095, 0.066], [0.51, 0.02]], 26, kP);
        box(n, 'paper', x + 0.01, x + 0.15, y - 0.25, y + 0.25, z, z + 0.0032, 0, kP.map((v) => v * 1.06), SH); }, KP],
      desk: [0.15, 0.24, 0.09, (n, x, y) => { // the ticket book and pen, the stapler, thread, a dish of pins
        box(n, 'carton', x - 0.12, x + 0.02, y - 0.2, y - 0.02, z, z + 0.018, 0, lin(0xe8a0b0), SH); box(n, 'paper', x - 0.117, x + 0.017, y - 0.197, y - 0.023, z + 0.0176, z + 0.022, 0, lin(0xf6f3e6), SH); for (let i = 0; i < 5; i++) box(n, 'paper', x - 0.1, x - 0.02 + 0.008 * ((i * 2) % 3), y - 0.07 - i * 0.024, y - 0.065 - i * 0.024, z + 0.0216, z + 0.0226, 0, lin(0x4a4c54), SH); rod(n, 'plastic', [x - 0.03, y - 0.18, z + 0.0262], [x + 0.006, y - 0.06, z + 0.0262], 0.0045, lin(0x2a4a9a), { n: 8 });
        box(n, 'plastic', x + 0.06, x + 0.1, y - 0.19, y - 0.04, z, z + 0.012, 0.003, lin(0x3a3c40)); box(n, 'plastic', x + 0.063, x + 0.097, y - 0.18, y - 0.045, z + 0.028, z + 0.05, 0.006, lin(0xb0342c)); box(n, 'chrome', x + 0.068, x + 0.092, y - 0.178, y - 0.05, z + 0.0115, z + 0.0285, 0, lin(0xc8ccd0), SH);
        const kT = [0xb0342c, 0x2a5aa0, 0xe8e4d4, 0x34343a, 0x3a7a4a, 0xd8a838]; for (let i = 0; i < 6; i++) lathe(n, 'fabric', [x - 0.1 + (i % 3) * 0.052, y + 0.06 + (i > 2 ? 0.056 : 0), z], [0, 0, 1], [[0, 0.021], [0.006, 0.021], [0.007, 0.016], [0.048, 0.016], [0.049, 0.021], [0.055, 0.021]], 14, lin(kT[(i + sd) % 6]));
        lathe(n, 'chrome', [x + 0.09, y + 0.1, z], [0, 0, 1], [[0, 0.03], [0.004, 0.036], [0.022, 0.046], [0.0225, 0.042], [0.008, 0.032], [0.0082, 0.001]], 20, lin(0xc8ccd0)); }, 0xe8a0b0],
    };
    // (the tall things as they come, the desk always; the order is each table's own)
    const cells = Math.max(3, Math.floor((W - 0.08) / 0.37)), cw = (W - 0.08) / cells, all = Object.keys(THINGS), must = wash ? 'clothes' : 'desk', L = all.filter((k) => k !== must);
    for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
    const put = [must, ...L].slice(0, cells - 1), free = Math.floor(R() * cells); for (let i = put.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [put[i], put[j]] = [put[j], put[i]]; }
    for (let c = 0, i = 0; c < cells && i < put.length; c++) {
      if (c === free) continue; const [hw, hd, h, draw, far] = THINGS[put[i]], x = -W / 2 + 0.04 + (c + 0.5) * cw, y = (R() - 0.5) * 2 * Math.max(0, D / 2 - 0.03 - hd); i++;
      if (hi) draw('goods.' + c, x, y); else box('goods.' + c, 'fabric', x - hw, x + hw, y - hd, y + hd, H - 0.001, H + h, 0, lin(far), SH);
    }
  }
  function buildLaundry(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod } = T, R = F.rng(s.colors.seed | 0);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const sharp = { as: { sharp: true } };
    const kB = lin(s.colors.body), kDark = lin(0x1e1e20), kSteel = lin(0xd8dadc), kGlass = lin(0xd8e8e8);
    const probes = [{ name: 'height', size: 'h', value: H, range: typeof LK[s.kind].h === 'function' ? LK[s.kind].h(s) : LK[s.kind].h }];
    // a front-loading machine from z0 to z1: cabinet, panel band, round door with its glass, knobs
    function machine(tag, z0, z1, dryer) {
      const fr = yf + 0.02, ph = 0.14;
      const dr = Math.min((x1 - x0) / 2 - 0.08, (z1 - z0 - ph) / 2 - 0.08), dz = z0 + 0.03 + (z1 - ph - z0 - 0.03) / 2, rh = dr * 0.72, V = [0, 0, 1], F9 = [0, -1, 0], kBez = dryer ? kB.map((v) => v * 0.9) : lin(0xc8ccd0), put = (n, mat, a, b, z8, z9, k, t = 0.004) => box(n + tag, mat, a, b, fr - t, fr + 0.0005, z8, z9, 0, k, sharp);
      box('cabinet' + tag + '.toe', 'rubber', x0 + 0.03, x1 - 0.03, fr + 0.03, yb - 0.03, z0, z0 + 0.031, 0, kDark, sharp);
      if (!hi) {
        box('cabinet' + tag, 'powder', x0, x1, fr, yb, z0 + 0.03, z1, 0, kB); box('panel' + tag, 'plastic', x0 + 0.02, x1 - 0.02, fr - 0.012, fr, z1 - ph, z1 - 0.02, 0, lin(0x2a2c30));
        lathe('knob' + tag, 'plastic', [x1 - 0.14, fr - 0.012, z1 - ph / 2 - 0.01], F9, [[0, 0.03], [0.02, 0.028]], 6, kSteel);
        lathe('door' + tag, 'powder', [0, fr, dz], F9, [[0, dr], [0.045, dr * 0.8]], 10, kBez); lathe('glass' + tag, 'gloss', [0, fr - 0.044, dz], F9, [[0, rh], [0.018, dr * 0.5]], 8, lin(0x3a4248));
        if (s.coin === 'yes') box('coin' + tag, 'stainless', x0 + 0.26, x0 + 0.4, fr - 0.03, fr - 0.012, z1 - ph + 0.01, z1 - 0.03, 0, kSteel);
        return;
      }
      // the body: its front a panel with the hole for the drum, the rest behind a seam
      const xi = W / 2 - 0.003, HT = F.homeTools(m, true), n9 = 40, ye = fr + 0.3, za = z0 + 0.03, zu = Math.min(z1 - ph + 0.004, dz + dr + 0.07), zl = Math.max(za, dz - dr - 0.07) < za + 0.06 ? za : dz - dr - 0.07, box9 = (y, e) => Array.from({ length: n9 }, (_, i) => { const a = (i / n9) * PI9 * 2 + PI9 / 4, c = Math.cos(a), d = Math.sin(a), q = 1 / Math.max(Math.abs(c), Math.abs(d)), hx = xi - e, u = d > 0 ? zu - e - dz : dz - zl - e; return [c * q * hx, y, dz + d * q * u]; }), hole = (y, r) => Array.from({ length: n9 }, (_, i) => { const a = (i / n9) * PI9 * 2 + PI9 / 4; return [Math.cos(a) * r, y, dz + Math.sin(a) * r]; });
      HT.loft('cabinet' + tag, 'powder', [box9(ye - 0.002, 0), box9(fr + 0.007, 0), box9(fr + 0.002, 0.002), box9(fr, 0.007), hole(fr, rh + 0.012), hole(fr + 0.012, rh), hole(ye - 0.002, rh)], (j) => (j === 5 || j === 6 ? kDark : kB), { loop: true, crease: [0, 3, 4, 6] });
      box('cabinet' + tag, 'powder', -xi, xi, ye, yb, za, z1 - 0.003, 0, kB, sharp); box('cabinet' + tag, 'powder', -xi, xi, fr, ye, zu, z1 - 0.003, 0.003, kB); if (zl > za) box('cabinet' + tag, 'powder', -xi, xi, fr, ye, za, zl, 0.003, kB);
      // (one sheet down each side and one over the top, so no joint shows but the front's)
      for (const g of [-1, 1]) box('cabinet' + tag, 'powder', g < 0 ? x0 : xi - 0.001, g < 0 ? -xi + 0.001 : x1, fr + 0.001, yb, za, z1, 0, kB, sharp); box('cabinet' + tag, 'powder', -xi, xi, fr + 0.001, yb, z1 - 0.0035, z1, 0, kB, sharp);
      // (each side sheet stamped with a panel, screwed along its foot)
      for (const g of [-1, 1]) { const zs = za + 0.07, zt = z1 - 0.07, ya = fr + 0.07, yz = yb - 0.06, zm = (zs + zt) / 2, ym = (ya + yz) / 2, kS9 = kB.map((v) => v * 0.8), on = (a, b, c, d) => box('cabinet' + tag, 'powder', g < 0 ? x0 - 0.0016 : x1 - 0.0005, g < 0 ? x0 + 0.0005 : x1 + 0.0016, a, b, c, d, 0, kS9, sharp);
        for (const [a, b] of [[ya, ym], [ym, yz]]) for (const z of [zs, zt - 0.012]) on(a, b, z, z + 0.012); for (const [a, b] of [[zs + 0.012, zm], [zm, zt - 0.012]]) for (const y of [ya, yz - 0.012]) on(y, y + 0.012, a, b); for (const y of [ya, ym, yz]) lathe('cabinet' + tag + '.screw', 'chrome', [g < 0 ? x0 + 0.0005 : x1 - 0.0005, y, za + 0.03], [g, 0, 0], [[0, 0.007], [0.003, 0.005]], 8, lin(0xa8acb0)); }
      // (its lid stamped the same way, screwed along the back)
      if (z1 >= H - 0.001) { const ya = fr + 0.06, yz = yb - 0.07, ym = (ya + yz) / 2, a = -xi + 0.055, b = xi - 0.055, kS9 = kB.map((v) => v * 0.84), on = (p, q, c, d) => box('cabinet' + tag, 'powder', p, q, c, d, z1 - 0.0005, z1 + 0.0014, 0, kS9, sharp);
        for (const [p, q] of [[a, 0], [0, b]]) for (const y of [ya, yz - 0.012]) on(p, q, y, y + 0.012); for (const [c, d] of [[ya + 0.012, ym], [ym, yz - 0.012]]) for (const x of [a, b - 0.012]) on(x, x + 0.012, c, d); for (const x of [a, 0, b]) lathe('cabinet' + tag + '.screw', 'chrome', [x, yb - 0.03, z1 - 0.0005], [0, 0, 1], [[0, 0.007], [0.0028, 0.005]], 8, lin(0xa8acb0)); }
      // the drum, its three ribs, a hub, and what is in it
      const D9 = [0, 1, 0], r9 = rh - 0.002, y9 = fr + 0.016, L9 = ye - y9 + 0.003, kDr = lin(0xb8bcc0); lathe('drum' + tag, 'stainless', [0, y9, dz], D9, [[0, r9], [L9, r9], [L9, 0.03], [L9 - 0.014, 0.03], [L9 - 0.016, r9 - 0.03], [L9 - 0.03, r9 - 0.012], [0, r9 - 0.012], [0, r9]], 28, kDr, { caps: [false, false] }); lathe('drum' + tag + '.hub', 'chrome', [0, y9 + L9 - 0.0145, dz], F9, [[0, 0.05], [0.006, 0.045], [0.012, 0.02]], 18, kSteel);
      const t0 = R() * 2; for (let i = 0; i < 3; i++) { const a = t0 + (i / 3) * PI9 * 2, c = Math.cos(a), d = Math.sin(a), q = r9 - 0.0135; m.as('drum' + tag, 'stainless', () => K.sweepPath(m, [[c * q, y9 + 0.02, dz + d * q], [c * q, y9 + L9 - 0.03, dz + d * q]], [[-0.022, -0.004], [0.022, -0.004], [0.007, 0.028], [-0.007, 0.028]], kDr, [-d, 0, c]), { joint: true }); }
      if (R() < 0.72) { const q = r9 - 0.012, L = []; for (let i = 0; i < 6; i++) { const a = -PI9 / 2 + (i % 3 - 1) * 0.62 + (R() - 0.5) * 0.2, up = i > 2 ? 0.045 : 0, rz = 0.045 + R() * 0.012, rr = q - rz - up + 0.004; L.push([Math.cos(a) * rr * (i > 2 ? 0.8 : 1), y9 + 0.075 + (i % 2) * 0.1 + R() * 0.03, dz + Math.sin(a) * rr, 0.062, 0.07, rz]); } heap(m, 'wash' + tag, L, R); }
      // the door: a deep ring with its catch and two hinges, the bowl of glass in it
      const kH = lin(0xa8acb0); lathe('door' + tag, 'powder', [0, fr, dz], F9, [[-0.0005, dr], [0.018, dr], [0.032, dr - 0.008], [0.042, dr - 0.03], [0.046, dr * 0.79], [0.044, dr * 0.735], [0.034, dr * 0.705], [-0.0005, dr * 0.74], [-0.0005, dr]], 36, kBez, { caps: [false, false] }); lathe('door' + tag + '.seal', 'rubber', [0, fr, dz], F9, [[0.03, dr * 0.72], [0.0365, dr * 0.72], [0.0385, dr * 0.69], [0.034, dr * 0.675], [0.03, dr * 0.72]], 32, kDark, { caps: [false, false] });
      lathe('glass' + tag, 'glass', [0, fr - 0.032, dz], F9, [[0, dr * 0.69], [0.008, dr * 0.68], [0.02, dr * 0.52], [0.027, dr * 0.28]], 28, kGlass, { as: { solid: false } });
      for (const g of [-1, 1]) { box('door' + tag + '.hinge', 'chrome', -dr - 0.03, -dr + 0.022, fr - 0.0235, fr + 0.002, dz + g * 0.07 - 0.022, dz + g * 0.07 + 0.022, 0.004, kH); }
      box('door' + tag + '.handle', 'gloss', dr * 0.8, dr + 0.022, fr - 0.056, fr - 0.036, dz - 0.06, dz + 0.06, 0.007, kDark); box('door' + tag + '.catch', 'chrome', dr - 0.004, dr + 0.034, fr - 0.02, fr + 0.0005, dz - 0.03, dz + 0.03, 0.004, kH);
      // the panel: a readout, the cycles to press, a dial with its marks
      const zm = z1 - ph / 2 - 0.01, kP9 = dryer ? lin(0x3a3c40) : lin(0x2a2c30), coin = s.coin === 'yes'; box('panel' + tag, 'plastic', x0 + 0.02, x1 - 0.02, fr - 0.012, fr + 0.0005, z1 - ph, z1 - 0.02, 0.004, kP9);
      box('panel' + tag + '.screen', 'screen', x0 + 0.05, x0 + 0.18, fr - 0.0155, fr - 0.0115, zm + 0.004, zm + 0.042, 0, lin(0x1a3a2a), sharp); F.words(m, 'panel' + tag + '.text', 'gloss', dryer ? '45' : '32', x0 + 0.115, zm + 0.023, 0.022, fr - 0.018, fr - 0.015, lin(0x7ae8a0), {}); F.words(m, 'panel' + tag + '.text', 'gloss', dryer ? 'DRYER' : 'WASHER', x0 + 0.115, zm - 0.026, 0.018, fr - 0.0145, fr - 0.0115, lin(0xd8dadc), { wide: 0.13 });
      lathe('knob' + tag, 'chrome', [x1 - 0.12, fr - 0.0115, zm], F9, [[0, 0.036], [0.004, 0.036], [0.006, 0.029], [0.022, 0.026], [0.026, 0.021]], 20, kSteel); box('knob' + tag, 'plastic', x1 - 0.1225, x1 - 0.1175, fr - 0.0395, fr - 0.036, zm + 0.004, zm + 0.022, 0, kDark, sharp);
      for (let i = 0; i < 7; i++) { const a = PI9 * (1.25 - i * 0.25), x = x1 - 0.12 + Math.cos(a) * 0.045, z = zm + Math.sin(a) * 0.045; box('panel' + tag + '.mark', 'gloss', x - 0.002, x + 0.002, fr - 0.0145, fr - 0.0115, z - 0.002, z + 0.002, 0, kSteel, sharp); }
      const bx = coin ? x0 + 0.44 : x0 + 0.24, nb = coin ? 2 : 4, bw = Math.min(0.05, (x1 - 0.18 - bx) / nb); if (bw > 0.024) for (let i = 0; i < nb; i++) for (const z of [zm + 0.022, zm - 0.022]) { const x = bx + (i + 0.5) * bw; box('panel' + tag + '.button', 'plastic', x - bw * 0.36, x + bw * 0.36, fr - 0.0165, fr - 0.0115, z - 0.011, z + 0.011, 0.0015, lin(z > zm && i === 0 ? 0x5ad07a : 0xb8bcc4)); }
      // under the panel: the soap drawer (a washer), the lint door (a dryer); a rating plate, the kick panel's screws
      const zt = z1 - ph - 0.014; if (!dryer) { box('drawer' + tag, 'plastic', x0 + 0.03, x0 + 0.17, fr - 0.01, fr + 0.0005, zt - 0.055, zt, 0.004, lin(0xd8dce0)); box('drawer' + tag + '.grip', 'plastic', x0 + 0.06, x0 + 0.14, fr - 0.0145, fr - 0.0095, zt - 0.05, zt - 0.036, 0.0015, kDark); }
      else if (z1 - z0 > 1.3) { const zb = z0 + 0.09, zc = dz - dr - 0.1; if (zc - zb > 0.1) { F.rim((a, b, c, d) => put('lint', 'powder', a, b, c, d, kB.map((v) => v * 0.8)), x0 + 0.06, x1 - 0.06, zb, zc, 0.012); for (let i = 0; i < 5; i++) put('lint', 'gloss', -0.12, 0.12, zb + 0.05 + i * 0.022, zb + 0.058 + i * 0.022, kDark); put('lint', 'chrome', -0.03, 0.03, zc - 0.05, zc - 0.036, kH, 0.012); } }
      box('plate' + tag, 'paper', x1 - 0.11, x1 - 0.035, fr - 0.0025, fr + 0.0005, zt - 0.062, zt, 0, lin(0xf0f0ea), sharp); put('plate', 'paper', x1 - 0.1095, x1 - 0.0355, zt - 0.016, zt - 0.001, lin(dryer ? 0xc84a2a : 0x2a5aa8), 0.0045); for (let i = 0; i < 4; i++) put('plate', 'paper', x1 - 0.104, x1 - 0.05 + (i % 2) * 0.008, zt - 0.026 - i * 0.0085, zt - 0.023 - i * 0.0085, lin(0x6a6e74), 0.0045);
      for (const g of [-1, 1]) lathe('cabinet' + tag + '.screw', 'chrome', [g * (W / 2 - 0.045), fr + 0.0005, za + 0.035], F9, [[0, 0.008], [0.0025, 0.007], [0.004, 0.004]], 10, kH);
      if (coin) {
        // the coin box: a push slide with its slots, a price, a lock, the cup the change drops in
        const a = x0 + 0.225, b = x0 + 0.415, zc = z1 - ph + 0.008, zd = z1 - 0.028, y = fr - 0.03; box('coin' + tag, 'stainless', a, b, y, fr - 0.0115, zc, zd, 0.004, kSteel); box('coin' + tag + '.slide', 'chrome', a + 0.014, a + 0.1, y - 0.016, y + 0.0005, zc + 0.02, zc + 0.036, 0.002, kSteel); box('coin' + tag + '.slide', 'plastic', a + 0.01, a + 0.104, y - 0.024, y - 0.0155, zc + 0.012, zc + 0.044, 0.003, kDark);
        for (let i = 0; i < 4; i++) box('coin' + tag + '.slot', 'iron', a + 0.022 + i * 0.022, a + 0.026 + i * 0.022, y - 0.003, y + 0.0005, zd - 0.044, zd - 0.018, 0, kDark, sharp); box('coin' + tag + '.read', 'screen', b - 0.07, b - 0.014, y - 0.0035, y + 0.0005, zd - 0.036, zd - 0.014, 0, lin(0x4a1414), sharp); for (let i = 0; i < 3; i++) box('coin' + tag + '.digit', 'lamp', b - 0.062 + i * 0.016, b - 0.0525 + i * 0.016, y - 0.006, y - 0.003, zd - 0.032, zd - 0.018, 0, lin(0xff6a4a), sharp); lathe('coin' + tag + '.lock', 'chrome', [b - 0.042, y + 0.0005, zc + 0.026], F9, [[0, 0.013], [0.005, 0.012], [0.007, 0.007]], 14, kH);
      }
    }
    switch (s.kind) {
      case 'front': machine('', 0, H, false); break;
      case 'dryer': machine('', 0, H, true); break;
      case 'stack': { const zs = 0.96; machine('', 0, zs, false); machine('.up', zs, H, true); break; }
      case 'drycleaner': return buildDrycleaner(s, hi, m, T, probes);
      case 'cart': return buildCart(s, hi, m, T, probes);
      case 'bulkhead': return buildBulkhead(s, hi, m, T, probes);
      case 'top': {
        // a top loader: cabinet, lid on top with its seam, the console at the back
        const fr = yf + 0.02, cz = H - 0.16;
        box('cabinet', 'powder', x0, x1, fr, yb, 0.03, cz, N(0.01, 0), kB);
        box('cabinet.toe', 'rubber', x0 + 0.03, x1 - 0.03, fr + 0.03, yb - 0.03, 0, 0.03, 0, kDark, sharp);
        box('lid', 'powder', x0 + 0.03, x1 - 0.03, fr + 0.03, yb - 0.2, cz, cz + 0.012, N(0.004, 0), kB.map((v) => v * 0.97));
        if (hi) { // (a glass in the lid, a finger grip, the front panel's seam and its screws, a soap drawer)
          box('lid.window', 'gloss', x0 + 0.1, x1 - 0.1, fr + 0.09, yb - 0.27, cz + 0.0115, cz + 0.0155, 0.0015, lin(0x3a4650)); F.rim((a, b, c, d) => box('lid.trim', 'chrome', a, b, c, d, cz + 0.0115, cz + 0.018, 0, kSteel, sharp), x0 + 0.088, x1 - 0.088, fr + 0.078, yb - 0.258, 0.012); box('lid.handle', 'plastic', -0.1, 0.1, fr + 0.02, fr + 0.05, cz + 0.0115, cz + 0.022, 0.003, kDark);
          const put = (n, mat, a, b, c, d, k, t = 0.004) => box(n, mat, a, b, fr - t, fr + 0.0005, c, d, 0, k, sharp), kS9 = kB.map((v) => v * 0.8); put('cabinet.seam', 'powder', x0 + 0.02, x1 - 0.02, 0.15, 0.156, kS9, 0.0025); put('cabinet.seam', 'powder', x0 + 0.02, x1 - 0.02, cz - 0.07, cz - 0.064, kS9, 0.0025); for (const g of [-1, 1]) lathe('cabinet.screw', 'chrome', [g * (W / 2 - 0.045), fr + 0.0005, 0.09], [0, -1, 0], [[0, 0.008], [0.0025, 0.007], [0.004, 0.004]], 10, kSteel);
          put('plate', 'gloss', x0 + 0.05, x0 + 0.17, cz - 0.045, cz - 0.02, lin(0x2a3a5a), 0.003); put('plate', 'chrome', x0 + 0.06, x0 + 0.16, cz - 0.035, cz - 0.03, kSteel, 0.006);
          // (the console's face plate, each dial's marks)
          box('panel.face', 'plastic', x0 + 0.02, x1 - 0.02, yb - 0.1635, yb - 0.1595, cz + 0.022, H - 0.018, 0, lin(0x2a2c30), sharp); for (let i = 0; i < (s.coin === 'yes' ? 2 : 3); i++) for (let q = 0; q < 7; q++) { const a = PI9 * (1.25 - q * 0.25), x = x0 + 0.14 + i * 0.2 + Math.cos(a) * 0.044, z = H - 0.08 + Math.sin(a) * 0.044; box('panel.mark', 'gloss', x - 0.0022, x + 0.0022, yb - 0.166, yb - 0.163, z - 0.0022, z + 0.0022, 0, kSteel, sharp); }
        }
        box('panel', 'powder', x0, x1, yb - 0.16, yb, cz, H, N(0.01, 0), kB);
        for (let i = 0; i < (s.coin === 'yes' ? 2 : 3); i++) { const x = x0 + 0.14 + i * 0.2; lathe('knob.' + i, N('chrome', 'plastic'), [x, yb - 0.16, H - 0.08], [0, -1, 0], N([[0, 0.034], [0.008, 0.034], [0.01, 0.028], [0.025, 0.025], [0.029, 0.02]], [[0, 0.03], [0.026, 0.025]]), N(20, 6), kSteel); if (hi) box('knob.' + i, 'plastic', x - 0.0025, x + 0.0025, yb - 0.1925, yb - 0.1885, H - 0.076, H - 0.06, 0, kDark, sharp); }
        if (s.coin === 'yes') {
          box('coin', 'stainless', x1 - 0.2, x1 - 0.05, yb - 0.18, yb - 0.16, H - 0.14, H - 0.02, N(0.004, 0), kSteel);
          if (hi) box('coin.slot', 'iron', x1 - 0.16, x1 - 0.09, yb - 0.184, yb - 0.18, H - 0.05, H - 0.045, 0, kDark, sharp);
        }
        break;
      }
      case 'folding': {
        // a laminate top on four square steel legs, a wire shelf below with baskets on it
        const t = 0.03, kT = lin(pick([0xe8e4dc, 0xd8dce0, 0xc8b89a], R)), lx = W / 2 - 0.05, ly = D / 2 - 0.05;
        box('top', 'gloss', x0, x1, yf, yb, H - t, H, N(0.006, 0), kT);
        for (const [x, y, j] of [[-lx, -ly, 0], [lx, -ly, 1], [lx, ly, 2], [-lx, ly, 3]]) box('leg.' + j, 'powder', x - 0.02, x + 0.02, y - 0.02, y + 0.02, 0, H - t, N(0.004, 0), lin(0x3a3c40));
        if (s.shelf === 'yes') {
          box('shelf', 'powder', -lx + 0.02, lx - 0.02, -ly - 0.02, ly + 0.02, 0.2, 0.22, 0, lin(0x3a3c40), sharp);
          if (hi) {
            const nb = Math.max(1, Math.floor((2 * lx - 0.1) / 0.6));
            for (let i = 0; i < nb; i++) {
              const cx = -lx + 0.05 + (i + 0.5) * ((2 * lx - 0.1) / nb), kBk = lin(pick([0x3a7ac8, 0xd84a3a, 0xf0eee8, 0x3a8a4a], R));
              box('shelf.basket.' + i, 'plastic', cx - 0.22, cx + 0.22, -0.16, 0.16, 0.22, 0.24, 0, kBk, sharp);
              // (a laundry basket: a rolled rim, rows of slots in its sides, the wash heaped in it)
              const kIn = kBk.map((v) => v * 0.35), nm = 'shelf.basket.' + i; for (const [a, b, c, d2] of [[cx - 0.232, cx + 0.232, -0.172, -0.158], [cx - 0.232, cx + 0.232, 0.158, 0.172], [cx - 0.232, cx - 0.218, -0.16, 0.16], [cx + 0.218, cx + 0.232, -0.16, 0.16]]) box(nm + '.rim', 'plastic', a, b, c, d2, 0.466, 0.486, 0.004, kBk);
              for (let r = 0; r < 3; r++) { for (let q = 0; q < 8; q++) for (const g of [-1, 1]) box(nm + '.slot', 'plastic', cx - 0.196 + q * 0.05, cx - 0.154 + q * 0.05, g < 0 ? -0.1636 : 0.1596, g < 0 ? -0.1596 : 0.1636, 0.275 + r * 0.062, 0.315 + r * 0.062, 0, kIn, sharp); for (let q = 0; q < 5; q++) for (const g of [-1, 1]) box(nm + '.slot', 'plastic', cx + (g < 0 ? -0.2236 : 0.2196), cx + (g < 0 ? -0.2196 : 0.2236), -0.121 + q * 0.05, -0.079 + q * 0.05, 0.275 + r * 0.062, 0.315 + r * 0.062, 0, kIn, sharp); }
              for (let q = 0; q < 3; q++) { const u = cx - 0.135 + q * 0.135, n = 3 + Math.floor(R() * 3); box(nm + '.wash', 'fabric', u - 0.062, u + 0.062, -0.135, 0.135, 0.2396, 0.4, 0.01, lin(0xd8d4cc)); const kW = Array.from({ length: n }, () => lin(pick([0xe8e4dc, 0x5a7aa8, 0xb85a4a, 0x7a9a7a, 0xd8b860, 0x3a4458, 0xc8a0b0], R))); F.garments.folded(m, nm + '.wash', u, 0, 0.3996, 0.061, 0.133, n * 0.028, kW, { n, seed: i * 7 + q, top: 'none', mat: 'fabric' }); }
              for (const [a, b, c, d2, k2] of [[cx - 0.22, cx + 0.22, -0.16, -0.15, 0], [cx - 0.22, cx + 0.22, 0.15, 0.16, 1], [cx - 0.22, cx - 0.21, -0.15, 0.15, 2], [cx + 0.21, cx + 0.22, -0.15, 0.15, 3]]) box('shelf.basket.' + i + '.w' + k2, 'plastic', a, b, c, d2, 0.24, 0.48, 0, kBk, sharp);
            }
          }
        } else for (const [x, j] of [[-lx, 0], [lx, 1]]) box('leg.rail.' + j, 'powder', x - 0.012, x + 0.012, -ly + 0.01, ly - 0.01, 0.15, 0.18, 0, lin(0x3a3c40), sharp);
        tableWork(m, hi, T, F.rng((s.colors.seed ^ 0x51f3) | 0), W, D, H, (s.work || ((s.colors.seed >> 3) % 2 ? 'wash' : 'press')) === 'wash');
        probes[0] = { name: 'top', x: x0 + 0.018, y: 0, range: LK.folding.h };
        return { probes, mount: 'floor', clearance: { front: 0.8, back: 0.8, side: 0 } };
      }
      default: {
        // the garment conveyor: an oval rail on posts at the ends, garments in bags on hangers
        const rz = H - 0.04, ry = D / 2 - 0.1, L = W / 2 - ry - 0.04, kRail = lin(0xc8ccd0), n = N(8, 4);
        const loop = [];
        const ns = hi ? Math.max(1, Math.ceil((2 * L) / 0.15)) : 1;
        for (const [cx, a0] of [[L, -Math.PI / 2], [-L, Math.PI / 2]]) {
          for (let i = 0; i <= n; i++) { const a = a0 + (Math.PI * i) / n; loop.push([cx + ry * Math.cos(a), ry * Math.sin(a), rz]); }
          // the straight run to the other end, split so its triangles are not slivers
          for (let i = 1; i < ns; i++) loop.push([cx - Math.sign(cx) * (2 * L * i) / ns, Math.sign(cx) * ry, rz]);
        }
        m.as('rail', 'chrome', () => K.sweepPath(m, loop, hi ? K.circle(0.02, 8) : [[-0.02, -0.02], [0.02, -0.02], [0.02, 0.02], [-0.02, 0.02]], kRail, [0, 0, 1], { closed: true, miter: !hi, smooth: hi }), { joint: true });
        // posts at the loop's two ends (under the rail), each on a foot
        for (const [x, j] of [[L + ry, 0], [-L - ry, 1]]) {
          rod('post.' + j, 'powder', [x, 0, 0.01], [x, 0, rz - 0.015], 0.03, lin(0x3a3c40), { n: N(10, 6) });
          box('post.' + j + '.foot', 'powder', x - 0.15, x + 0.15, -0.15, 0.15, 0, 0.015, N(0.004, 0), lin(0x3a3c40));
        }
        // the garments along both straight runs: a hook over the rail, the bag hanging under it
        const pitch = 0.09, nG = Math.max(2, Math.floor((2 * L - 0.2) / pitch));
        for (const [y, side] of [[-ry, 0], [ry, 1]]) for (let i = 0; i < nG; i++) {
          if (!hi || R() < 0.15) continue;
          const x = -L + 0.1 + i * pitch, gl = 0.75 + R() * 0.45, kG = lin(pick([0x2a2c30, 0x3a4a6a, 0xd8d4cc, 0x6a2a2a, 0x2a4a3a, 0xc8b89a], R));
          rod('hook.' + side + '.' + i, 'chrome', [x, y, rz + 0.018], [x, y, rz - 0.05], 0.003, kRail, { n: 4 });
          F.garments.hang(m, 'garment.' + side + '.' + i, [x, y, rz], [0, 1, 0], ['shirt', 'suit', 'dress', 'shirt', 'coat', 'trousers'][(i * 5 + side * 2) % 6], kG, { rr: 0.018, len: gl + 0.09, hw: 0.232, t: 0.024, seed: i + side * 50, bag: i % 7 !== 1, cape: i % 6 < 3 ? lin([0x2a5aa0, 0xb0342c, 0x2a7a5a][(s.colors.seed >> 2) % 3]) : null, ticket: i % 3 === 0 ? lin([0xe8a0b0, 0xf0d060, 0x8ac0e0, 0x9ad0a0][(i / 3) % 4]) : null, near: i === 0 || i === nG - 1 });
        }
        if (!hi) for (const [y, side] of [[-ry, 0], [ry, 1]]) box('garment.' + side, 'fabric', -L + 0.08, L - 0.08, y - 0.25, y + 0.25, rz - 1.1, rz - 0.012, 0, lin(0x3a4a6a));
      }
    }
    return { probes, mount: 'floor', clearance: { front: 0.9, back: 0, side: 0 } };
  }

  // the dry-cleaning machine: an enclosed cabinet on a dark skid, the round loading door (bezel,
  // window, hinge block, latch) low on its left, the control panel (screen, buttons, emergency
  // stop) high on its right, the button trap below it, a louvered vent and an accent band; behind
  // it on the skid the solvent tank (its sight gauges on the back), the still standing on the tank
  // at the right, the filter canister at the left, and the pipes back into the cabinet
  function buildDrycleaner(s, hi, m, T, probes) {
    const N = (a, b) => (hi ? a : b), { box, lathe, rod, knob } = T, kDark = T.kDark;
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kB = lin(s.colors.body), kS = lin(0xd0d4d6), kA = lin(s.colors.accent), sharp = { as: { sharp: true } };
    const cd = D - 0.5, yk = yf + cd, zc = H - 0.16, zk = 0.8;
    box('plinth', 'powder', x0 + 0.02, x1 - 0.02, yf + 0.03, yb - 0.02, 0, 0.06, N(0.004, 0), kDark);
    box('cabinet', 'powder', x0, x1, yf, yk, 0.06, zc, N(0.012, 0), kB);
    box('cabinet.band', 'powder', x0 + 0.012, x1 - 0.012, yf - 0.003, yf, zc - 0.11, zc - 0.06, 0, kA, sharp);
    box('vent', 'iron', x0 + 0.1, x0 + 0.7, yf - 0.004, yf, zc - 0.36, zc - 0.18, 0, kDark, sharp);
    if (hi) for (let z = zc - 0.34; z < zc - 0.2; z += 0.035) box('vent.slat', 'powder', x0 + 0.11, x0 + 0.69, yf - 0.01, yf - 0.004, z, z + 0.012, 0, kB, sharp);
    // the loading door
    const dr = 0.34, dx = x0 + 0.58, dz = 0.92;
    lathe('door', 'stainless', [dx, yf, dz], [0, -1, 0], [[0, dr], [0.03, dr - 0.006], [0.05, dr - 0.05], [0.056, dr * 0.72]], N(40, 12), kS);
    lathe('door.glass', 'glass', [dx, yf - 0.054, dz], [0, -1, 0], [[0, dr * 0.73], [0.012, dr * 0.7], [0.02, dr * 0.6]], N(32, 10), lin(0xd8e8e8), { as: { solid: false } });
    box('door.hinge', 'stainless', dx - dr - 0.06, dx - dr + 0.012, yf - 0.035, yf, dz - 0.1, dz + 0.1, N(0.006, 0), kS);
    box('door.handle', 'stainless', dx + dr - 0.015, dx + dr + 0.04, yf - 0.06, yf - 0.03, dz - 0.05, dz + 0.05, N(0.006, 0), kS);
    if (hi) box('door.handle.grip', 'rubber', dx + dr, dx + dr + 0.06, yf - 0.08, yf - 0.06, dz - 0.04, dz + 0.04, 0.006, kDark);
    // the control panel, the emergency stop, the button trap
    const px0 = x1 - 0.6, px1 = x1 - 0.08;
    box('panel', 'plastic', px0, px1, yf - 0.03, yf, 1.1, 1.55, N(0.006, 0), lin(0x2a2c30));
    box('panel.screen', 'screen', px0 + 0.06, px0 + 0.32, yf - 0.033, yf - 0.03, 1.3, 1.5, 0, lin(0x2a5a7a), sharp);
    if (hi) for (let i = 0; i < 6; i++) knob('panel.button.' + i, px0 + 0.38 + (i % 2) * 0.05, yf - 0.03, 1.48 - Math.floor(i / 2) * 0.06, lin([0xe8e4da, 0x2a8a4a, 0xe8b81a][i % 3]), 0.012);
    if (hi) { // (the wash seen through the glass, bolts round the door's ring; the cycle on the screen, two gauges, the maker's plate)
      const cl = [0xb83a3a, 0x3a5a9a, 0xe8e0cc, 0x5a7a4a, 0xc89a3a, 0x7a4a7a], sd = (s.colors.seed || 0) >>> 0; lathe('door.drum', 'iron', [dx, yf - 0.0555, dz], [0, -1, 0], [[-0.003, dr * 0.695], [0.0014, dr * 0.69]], 32, lin(0x15181a)); for (let i = 0; i < 9; i++) { const a = Math.PI + (i * Math.PI) / 8, q = i % 2 ? 0.42 : 0.24, r = 0.05 + 0.014 * ((i * 5 + sd) % 3); const kc = lin(cl[(i + sd) % 6]), ox = dx + Math.cos(a) * dr * q, oz = dz + Math.sin(a) * dr * q + 0.02, tw = i * 1.7 + sd % 7, NU = 7, NV = 26; F.skin(m, 'door.wash', 'fabric', NU, NV, (u, v) => { const t = v * 2 * Math.PI, w = r * 1.12 * u * (1 + 0.1 * Math.sin(3 * t + tw) + 0.05 * Math.sin(5 * t + tw * 2)), sw = t + u * 0.9; return [ox + Math.cos(t) * w, yf - 0.0562 - i * 0.0003 - 0.0068 * (1 - u * u) - 0.0022 * u * Math.sin(6 * sw + tw) * (1 - u * 0.6), oz + Math.sin(t) * w * 0.86]; }, (u, v) => kc.map((z) => z * (1.02 - 0.42 * u * u + 0.2 * Math.sin(6 * (v * 2 * Math.PI + u * 0.9) + tw) * u)), { wrap: true, as: { solid: false, joint: true } }); } // (each a crumpled thing with its folds twisting round)
      for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6 + 0.26, q = dr - 0.022; lathe('door.bolt', 'chrome', [dx + Math.cos(a) * q, yf - 0.032, dz + Math.sin(a) * q], [0, -1, 0], [[-0.004, 0.011], [0.0095, 0.011], [0.0125, 0.007]], 6, lin(0xe4e6e8)); }
      const fr = (x, z, y = yf) => ({ o: [x, y, z], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }), plate = (n, mt, f, a, b, c, d, k, t = 0.0032, e = -0.0006) => m.as(n, mt, () => F.slab(m, f, [[a, c], [b, c], [b, d], [a, d]], e, t, 0, k, { nE: 1, nT: 1 }), { joint: true, sharp: true }), wd = (n, mt, t, f, x, z, y, h, k, wide) => F.flatWords(m, n, mt, t, { o: [f.o[0] + x, f.o[1] - y, f.o[2] + z], u: f.u, v: f.v, w: f.w }, h, k, { mid: true, wide });
      const S = fr(px0 + 0.19, 1.4, yf - 0.033), wh = lin(0xf0f6f8), gr = lin(0x3ac070); plate('panel.face', 'screen', S, -0.13, 0.13, 0.062, 0.1, lin(0x123448), 0.0024); wd('panel.word', 'screen', 'DRYING', S, -0.03, 0.081, 0.0024, 0.02, wh, 0.16); wd('panel.word', 'screen', '24 MIN', S, 0, 0.018, 0.0008, 0.05, wh, 0.22); plate('panel.bar', 'screen', S, -0.11, 0.11, -0.05, -0.034, lin(0x123448), 0.0024); plate('panel.bar', 'screen', S, -0.107, 0.035, -0.0475, -0.0365, gr, 0.0036, 0.0018); for (let i = 0; i < 4; i++) plate('panel.step', 'screen', S, -0.11 + i * 0.058, -0.064 + i * 0.058, -0.088, -0.064, i < 2 ? gr : lin(0x5a8098), 0.0024);
      for (const i of [0, 1]) { const g = [px0 + 0.1 + i * 0.13, yf - 0.029, 1.2], a = 2.2 - i * 1.1; lathe('panel.dial', 'chrome', g, [0, -1, 0], [[0, 0.05], [0.012, 0.05], [0.015, 0.046], [0.008, 0.044]], 26, lin(0xe4e6e8)); lathe('panel.dial', 'paper', g, [0, -1, 0], [[0, 0.0445], [0.0088, 0.0445]], 26, wh); for (let j = 0; j < 7; j++) { const t = -0.6 + j * 0.72, c = Math.cos(t), q = Math.sin(t), f = { o: [g[0], g[1] - 0.0088, g[2]], u: [c, 0, q], v: [-q, 0, c], w: [0, -1, 0] }; plate('panel.dial', 'gloss', f, 0.031, 0.04, -0.0014, 0.0014, lin(j > 5 ? 0xc82a2a : 0x2a2c30), 0.0016); } const f = { o: [g[0], g[1] - 0.0088, g[2]], u: [Math.cos(a), 0, Math.sin(a)], v: [-Math.sin(a), 0, Math.cos(a)], w: [0, -1, 0] }; plate('panel.dial', 'gloss', f, -0.01, 0.034, -0.0016, 0.0016, lin(0xc82a2a), 0.0034, 0.0014); }
      const B = fr((x0 + 0.7 + x1 - 0.02) / 2 + 0.02, zc - 0.27), bw = Math.min(0.62, x1 - x0 - 0.8); plate('maker', 'gloss', B, -bw / 2, bw / 2, -0.065, 0.065, kA); wd('maker.word', 'gloss', 'BRIGHTWELL', B, 0, 0.018, 0.0032, 0.05, wh, bw * 0.88); wd('maker.word', 'gloss', 'DRY CLEANING', B, 0, -0.038, 0.0032, 0.024, wh, bw * 0.7);
      const L = fr(x1 - 0.36, 0.61); plate('trap.plate', 'gloss', L, -0.12, 0.12, -0.02, 0.02, lin(0xe8b81a)); wd('trap.word', 'gloss', 'BUTTON TRAP', L, 0, 0, 0.0032, 0.022, lin(0x1e1e20), 0.21); for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; lathe('trap.bolt', 'chrome', [x1 - 0.36 + Math.cos(a) * 0.112, yf - 0.0366, 0.42 + Math.sin(a) * 0.112], [0, -1, 0], [[0, 0.008], [0.0075, 0.008], [0.0095, 0.005]], 6, lin(0xe4e6e8)); }
      // (a lint drawer below the door, its handle; hand wheels on the pipes behind)
      const kl = kB.map((v) => v * 0.86), Q = fr(dx, 0.3); plate('lint', 'powder', Q, -0.26, 0.26, -0.13, 0.13, kl, 0.012); plate('lint.plate', 'gloss', Q, -0.1, 0.1, 0.055, 0.095, kA, 0.0152, 0.0115); wd('lint.word', 'gloss', 'LINT', Q, 0, 0.075, 0.0152, 0.024, wh, 0.17); for (const e of [-1, 1]) rod('lint.pull', 'chrome', [dx + e * 0.09, yf - 0.011, 0.29], [dx + e * 0.09, yf - 0.04, 0.29], 0.006, kS, { n: 8 }); rod('lint.pull', 'chrome', [dx - 0.105, yf - 0.04, 0.29], [dx + 0.105, yf - 0.04, 0.29], 0.0085, kS, { n: 10 }); for (const a of [-0.24, 0.24]) for (const b of [-0.11, 0.11]) lathe('lint.screw', 'chrome', [dx + a, yf - 0.0115, 0.3 + b], [0, -1, 0], [[0, 0.008], [0.004, 0.006]], 8, kS);
    }
    lathe('panel.stop', 'plastic', [px1 - 0.08, yf - 0.03, 1.2], [0, -1, 0], [[0, 0.022], [0.02, 0.022], [0.024, 0.034], [0.042, 0.03]], N(16, 6), lin(0xc82a2a));
    lathe('trap', 'stainless', [x1 - 0.36, yf, 0.42], [0, -1, 0], [[0, 0.13], [0.03, 0.125], [0.04, 0.11]], N(28, 8), kS);
    if (hi) box('trap.handle', 'iron', x1 - 0.44, x1 - 0.28, yf - 0.06, yf - 0.035, 0.41, 0.43, 0.004, kDark);
    // (each side a sheet stamped with two panels, screwed at their corners)
    if (hi) for (const g of [-1, 1]) for (const [a, b] of [[0.14, 0.14 + (zc - 0.24) * 0.5], [0.18 + (zc - 0.24) * 0.5, zc - 0.08]]) { const ya = yf + 0.07, yz = yk - 0.07, ym = (ya + yz) / 2, zm = (a + b) / 2, X0 = g < 0 ? x0 - 0.0016 : x1 - 0.0005, X1 = g < 0 ? x0 + 0.0005 : x1 + 0.0016, k = kB.map((v) => v * 0.78);
      for (const [p, q] of [[ya, ym], [ym, yz]]) for (const z of [a, b - 0.014]) box('cabinet', 'powder', X0, X1, p, q, z, z + 0.014, 0, k, sharp); for (const [p, q] of [[a + 0.014, zm], [zm, b - 0.014]]) for (const y of [ya, yz - 0.014]) box('cabinet', 'powder', X0, X1, y, y + 0.014, p, q, 0, k, sharp); for (const y of [ya + 0.04, yz - 0.04]) for (const z of [a + 0.04, b - 0.04]) lathe('cabinet.screw', 'stainless', [g < 0 ? x0 + 0.0005 : x1 - 0.0005, y, z], [g, 0, 0], [[0, 0.009], [0.004, 0.006]], 8, kS); }
    // behind: the tank, its sight gauges, the still, the filter and the pipes
    box('tank', 'stainless', x0 + 0.05, x1 - 0.05, yk, yb - 0.03, 0.06, zk, N(0.008, 0), kS);
    for (const [x, j] of [[x0 + 0.35, 0], [x0 + 0.55, 1]]) {
      rod('tank.gauge.' + j, 'glass', [x, yb - 0.021, 0.16], [x, yb - 0.021, 0.68], 0.008, lin(0xc8e0d8), { n: N(10, 4) });
      if (hi) for (const [z, q] of [[0.16, 0], [0.68, 1]]) lathe('tank.gauge.' + j + '.fit.' + q, 'brass', [x, yb - 0.032, z], [0, 1, 0], [[0, 0.014], [0.022, 0.014]], 10, lin(0xc9a14a));
    }
    const yS = (yk + yb) / 2, rS = Math.min(0.2, (yb - yk) / 2 - 0.03), xs = x1 - 0.32, hs = H - zk;
    lathe('still', 'stainless', [xs, yS, zk], [0, 0, 1], [[0, rS], [hs - 0.12, rS], [hs - 0.04, rS * 0.75], [hs, rS * 0.35]], N(32, 10), kS);
    if (hi) m.as('still.flange', 'stainless', () => K.revolve(m, [xs + 0.00003, yS + 0.00003, zk + 0.45], [0, 0, 1], [[0, rS + 0.012], [0.035, rS + 0.012], [0.035, rS - 0.004], [0, rS - 0.004], [0, rS + 0.012]], 32, kS, [false, false]), { joint: true });
    const xF = x0 + 0.3, rF = Math.min(0.14, rS);
    lathe('filter', 'powder', [xF, yS, zk], [0, 0, 1], [[0, rF], [0.62, rF], [0.7, rF * 0.7], [0.74, rF * 0.3]], N(24, 8), kA);
    rod('pipe.0', 'stainless', [xs, yS - rS + 0.01, zc - 0.3], [xs, yk - 0.01, zc - 0.3], 0.03, kS, { n: N(12, 6) });
    rod('pipe.1', 'stainless', [xF, yS - rF + 0.01, 1.3], [xF, yk - 0.01, 1.3], 0.025, kS, { n: N(12, 6) });
    rod('pipe.2', 'stainless', [xF + rF - 0.01, yS, 1.0], [xs - rS + 0.01, yS, 1.0], 0.025, kS, { n: N(12, 6) });
    if (hi) { const zm = 1.0, xm = (xF + rF + xs - rS) / 2; lathe('pipe.2', 'brass', [xm, yS, zm], [1, 0, 0], [[-0.045, 0.034], [-0.03, 0.036], [-0.02, 0.044], [0.02, 0.044], [0.03, 0.036], [0.045, 0.034]], 16, lin(0xc09a4a)); rod('valve', 'chrome', [xm, yS + 0.03, zm], [xm, yS + 0.105, zm], 0.007, kS, { n: 8 }); m.as('valve.wheel', 'gloss', () => K.sweepPath(m, Array.from({ length: 21 }, (_, i) => { const a = (i * Math.PI) / 10; return [xm + Math.cos(a) * 0.05, yS + 0.1, zm + Math.sin(a) * 0.05]; }), K.circle(0.0065, 8), lin(0xc82a2a), [0, 1, 0], {}), { joint: true }); for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; rod('valve.wheel', 'gloss', [xm - Math.cos(a) * 0.05, yS + 0.1, zm - Math.sin(a) * 0.05], [xm + Math.cos(a) * 0.05, yS + 0.1, zm + Math.sin(a) * 0.05], 0.0042, lin(0xc82a2a), { n: 6 }); }
      for (const [z, r] of [[0.1, 1], [0.52, 1]]) lathe('filter', 'chrome', [xF, yS, zk + z], [0, 0, 1], [[0, rF + 0.004], [0.024, rF + 0.004]], 24, kS.map((v) => v * r)); }
    return { probes, mount: 'floor', clearance: { front: 0.9, back: 0.9, side: 0.3 } };
  }

  // the laundry cart: a chrome frame on four casters, its basket either chrome wire (a grid floor,
  // wires up the sides between the rims) or canvas hung in the frame; laundry in it, often; with a
  // rack (shelf yes) two uprights from the end rims carry a hanging rail with empty wire hangers
  function buildCart(s, hi, m, T, probes) {
    const N = (a, b) => (hi ? a : b), { box, lathe, rod } = T, R = F.rng(s.colors.seed | 0);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kC = lin(0xd8dadc), kRub = T.kRub, rack = s.shelf === 'yes', canvas = R() < (s.style === 'cleaners' ? 0.6 : 0.3);
    const zt = rack ? 0.88 : H, zf = 0.11, zb = 0.14, ax = [x0 + 0.02, x1 - 0.02], ay = [yf + 0.02, yb - 0.02];
    // the casters and the frame (an outline of tube, two cross members over the casters)
    const cy = [yf + 0.06, yb - 0.06];
    let ci = 0;
    for (const x of [x0 + 0.07, x1 - 0.07]) for (const y of cy) {
      if (!hi) box('caster.' + ci, 'rubber', x - 0.035, x + 0.035, y - 0.035, y + 0.035, 0, zf + 0.002, 0, kRub, { as: { sharp: true } });
      else {
        lathe('caster.' + ci, 'rubber', [x, y, 0], [0, 0, 1], [[0, 0.03], [0.012, 0.038], [0.06, 0.038], [0.075, 0.03]], 12, kRub);
        box('caster.' + ci + '.fork', 'chrome', x - 0.03, x + 0.03, y - 0.025, y + 0.025, 0.074, zf + 0.002, 0.004, kC);
      }
      ci++;
    }
    for (const y of cy) box('frame.cross.' + (y < 0 ? 0 : 1), 'chrome', ax[0], ax[1], y - 0.012, y + 0.012, zf, zf + 0.024, N(0.004, 0), kC);
    for (const [y, j] of [[ay[0], 0], [ay[1], 1]]) rod('frame.side.' + j, 'chrome', [ax[0], y, zb], [ax[1], y, zb], 0.006, kC, { n: N(8, 4) });
    for (const [x, j] of [[ax[0], 0], [ax[1], 1]]) rod('frame.end.' + j, 'chrome', [x, ay[0], zb], [x, ay[1], zb], 0.006, kC, { n: N(8, 4) });
    let pi = 0;
    for (const x of ax) for (const y of ay) rod('frame.post.' + pi++, 'chrome', [x, y, zf + 0.012], [x, y, zt - 0.012], 0.011, kC, { n: N(10, 6) });
    const zr = zt - 0.012;
    rod('frame.rim.0', 'chrome', [ax[0], ay[0], zr], [ax[1], ay[0], zr], 0.012, kC, { n: N(10, 6) });
    rod('frame.rim.1', 'chrome', [ax[0], ay[1], zr], [ax[1], ay[1], zr], 0.012, kC, { n: N(10, 6) });
    rod('frame.rim.2', 'chrome', [ax[0], ay[0], zr], [ax[0], ay[1], zr], 0.012, kC, { n: N(10, 6) });
    rod('frame.rim.3', 'chrome', [ax[1], ay[0], zr], [ax[1], ay[1], zr], 0.012, kC, { n: N(10, 6) });
    // the basket
    let zFloor = zb + 0.006;
    if (!hi) box('basket', canvas ? 'fabric' : 'chrome', ax[0], ax[1], ay[0], ay[1], zb, zr, 0, canvas ? lin(s.colors.canvas) : kC, { as: { sharp: true, solid: false } });
    else if (canvas) {
      T.openBox('basket', 'fabric', ax[0] + 0.012, ax[1] - 0.012, ay[0] + 0.012, ay[1] - 0.012, zb - 0.006, zr, lin(s.colors.canvas), { t: 0.006, floorT: 0.006, r: 0.002 });
      // (the hem folded over the rim, laced to it; a seam up each corner; a band of webbing round the middle)
      { const kH = lin(s.colors.canvas).map((v) => v * 0.72), za = zr - 0.055, zm = (zb + zr) / 2, wrap = (n, z0, z1, t, k) => { for (const [y, g] of [[ay[0] + 0.012, -1], [ay[1] - 0.012, 1]]) box(n, 'fabric', ax[0] + 0.02, ax[1] - 0.02, Math.min(y + g * t, y - g * 0.001), Math.max(y + g * t, y - g * 0.001), z0, z1, 0, k, { as: { sharp: true } }); for (const [x, g] of [[ax[0] + 0.012, -1], [ax[1] - 0.012, 1]]) box(n, 'fabric', Math.min(x + g * t, x - g * 0.001), Math.max(x + g * t, x - g * 0.001), ay[0] + 0.02, ay[1] - 0.02, z0, z1, 0, k, { as: { sharp: true } }); };
        wrap('basket.hem', za, zr - 0.004, 0.003, kH); wrap('basket.band', zm - 0.022, zm + 0.022, 0.0035, kH);
        for (const [y, g] of [[ay[0], -1], [ay[1], 1]]) for (let x = ax[0] + 0.07; x < ax[1] - 0.05; x += 0.085) box('basket.lace', 'fabric', x - 0.006, x + 0.006, y - 0.0145, y + 0.0145, zr - 0.026, zr + 0.0145, 0.003, lin(0xe8e4d8)); void 0; }
      zFloor = zb;
    } else {
      const wr = 0.0025, step = 0.06;
      // the floor grid along x, then wires up all four sides, then a middle band
      for (let y = ay[0] + 0.05, i = 0; y < ay[1] - 0.02; y += 0.05, i++) rod('basket.floor.' + i, 'chrome', [ax[0], y, zb + 0.0035], [ax[1], y, zb + 0.0035], wr, kC, { n: 6 });
      let k = 0;
      for (const y of ay) for (let x = ax[0] + step; x < ax[1] - 0.02; x += step) rod('basket.w.' + k++, 'chrome', [x, y, zb], [x, y, zr], wr, kC, { n: 6 });
      for (const x of ax) for (let y = ay[0] + step; y < ay[1] - 0.02; y += step) rod('basket.w.' + k++, 'chrome', [x, y, zb], [x, y, zr], wr, kC, { n: 6 });
      const zm = (zb + zr) / 2;
      for (const [a, b, j] of [[[ax[0], ay[0], zm], [ax[1], ay[0], zm], 0], [[ax[0], ay[1], zm], [ax[1], ay[1], zm], 1], [[ax[0], ay[0], zm], [ax[0], ay[1], zm], 2], [[ax[1], ay[0], zm], [ax[1], ay[1], zm], 3]]) rod('basket.band.' + j, 'chrome', a, b, 0.004, kC, { n: 6 });
      zFloor = zb + 0.006;
    }
    // laundry in it, often
    if (hi && (s.load ? s.load !== 'none' : R() < 0.85)) {
      const lw = (ax[1] - ax[0]) / 2 - 0.03, ld = (ay[1] - ay[0]) / 2 - 0.03, full = canvas ? 0.75 + R() * 0.2 : 0.4 + R() * 0.45, L = [], rows = Math.max(1, Math.round(((zr - zFloor) * full) / 0.085));
      for (let j = 0; j < rows; j++) for (let i = 0, t = R() * 6, n = j === rows - 1 ? 2 : 3; i < n; i++) { const q = t + (i / n) * Math.PI * 2, r = 0.3 + R() * 0.24, rr = 0.85 + R() * 0.3; L.push([Math.cos(q) * lw * r, Math.sin(q) * ld * r, zFloor + 0.0665 + j * 0.072 + (j ? R() * 0.02 - 0.01 : 0), lw * 0.62 * rr, ld * 0.72 / rr, 0.074, R() * 1.2 - 0.6]); }
      heap(m, 'load', L, R, 16, [lw, ld]);
    }
    // the rack: uprights off the end rims, the rail, empty hangers
    if (rack) {
      const zR = H - 0.012;
      for (const [x, j] of [[ax[0], 0], [ax[1], 1]]) rod('rack.' + j, 'chrome', [x, 0, zr], [x, 0, zR], 0.012, kC, { n: N(10, 6) });
      rod('rack.rail', 'chrome', [ax[0], 0, zR], [ax[1], 0, zR], 0.012, kC, { n: N(10, 6) });
      if (hi) {
        const nh = 3 + Math.floor(R() * 3), hw = Math.min(0.2, D / 2 - 0.03);
        for (let i = 0; i < nh; i++) {
          const x = ax[0] + 0.08 + ((ax[1] - ax[0] - 0.16) * (i + 0.5)) / nh, nm = 'rack.hanger.' + i, zs = H - 0.06, zbar = H - 0.15;
          rod(nm, 'chrome', [x, 0, H - 0.003], [x, 0, zs], 0.0025, kC, { n: 6 });
          rod(nm + '.l', 'chrome', [x, 0, zs], [x, -hw, zbar], 0.0025, kC, { n: 6 });
          rod(nm + '.r', 'chrome', [x, 0, zs], [x, hw, zbar], 0.0025, kC, { n: 6 });
          rod(nm + '.bar', 'chrome', [x, -hw, zbar], [x, hw, zbar], 0.0025, kC, { n: 6 });
        }
      }
    }
    probes[0] = { name: 'height', size: 'h', value: H, range: LK.cart.h(s) };
    return { probes, mount: 'floor', clearance: { front: 0.4, back: 0.4, side: 0.2 } };
  }

  // the washer island's bulkhead: a plinth (tiled, a stainless nosing along its long top edges, or
  // all stainless) the two rows of washers stand on, the chase down its middle between the rows
  // with its cap, screwed access panels along the top of both long faces and on both ends
  function buildBulkhead(s, hi, m, T, probes) {
    const N = (a, b) => (hi ? a : b), { box, lathe } = T, R = F.rng(s.colors.seed | 0);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const ph = [0.2, 0.25, 0.3][Math.floor(R() * 3)], tile = R() < 0.55, cw = D - 1.6, kS = lin(0xd0d4d6);
    const kT = tile ? lin(pick([0x8a4a3a, 0x9aa0a6, 0xe8e4dc, 0x3a3c40], R)) : kS, cMat = s.colors.chase === 0xc8ccd0 ? 'stainless' : 'gloss', kCh = lin(s.colors.chase);
    box('plinth', tile ? 'walltile.square' : 'stainless', x0, x1, yf, yb, 0, ph, N(0.006, 0), kT);
    for (const [a, b, j] of [[yf - 0.004, yf, 0], [yb, yb + 0.004, 1]]) box('nosing.' + j, 'stainless', x0 + 0.004, x1 - 0.004, a, b, ph - 0.04, ph - 0.001, 0, kS, { as: { sharp: true } });
    box('chase', cMat, x0, x1, -cw / 2, cw / 2, ph, H - 0.02, N(0.006, 0), kCh);
    box('chase.cap', 'stainless', x0, x1, -cw / 2 - 0.012, cw / 2 + 0.012, H - 0.02, H, N(0.004, 0), kS);
    // the access panels: along both long faces above the washers, and on the ends
    // (its cap in lengths, a batten over each joint, and what people leave on it: soap, a lost sock, a cup)
    if (hi) for (let i = 0, q = Math.max(2, Math.round(W / 0.6)); i <= q; i++) { const x = Math.min(x1 - 0.02, Math.max(x0 + 0.02, x0 + (i * W) / q)); box('chase.cap', 'stainless', x - 0.018, x + 0.018, -cw / 2 - 0.006, cw / 2 + 0.006, H - 0.0005, H + 0.0025, 0, kS.map((v) => v * 0.8), { as: { sharp: true } }); }
    { const R2 = F.rng((s.colors.seed ^ 0x2b71) | 0), q = Math.max(1, Math.round(W / 1.7)), z = H - 0.0022, y9 = cw / 2 - 0.09;
      for (let i = 0; i < q; i++) { const x = x0 + (W * (i + 0.25 + 0.5 * R2())) / q, y = y9 * (R2() * 1.6 - 0.8), t = Math.floor(R2() * 4), k = lin(pick([0xd8622a, 0x2a6ab0, 0x3a9a6a, 0xc83a5a, 0xf0f0ea], R2)), nm = 'left.' + i;
        if (t < 2) { box(nm, 'plastic', x - 0.055, x + 0.055, y - 0.035, y + 0.035, z, z + 0.17, N(0.014, 0), k); if (hi) { lathe(nm, 'plastic', [x, y, z + 0.169], [0, 0, 1], [[0, 0.022], [0.01, 0.022], [0.012, 0.019], [0.04, 0.018]], 12, lin(0xf0f0ea)); for (const g of [-1, 1]) box(nm, 'paper', x - 0.04, x + 0.04, g < 0 ? y - 0.036 : y + 0.0346, g < 0 ? y - 0.0346 : y + 0.036, z + 0.04, z + 0.13, 0, lin(0xf4f2ea), { as: { sharp: true } }); } else box(nm, 'plastic', x - 0.018, x + 0.018, y - 0.018, y + 0.018, z + 0.169, z + 0.208, 0, k); }
        else if (t === 2) { box(nm, 'carton', x - 0.09, x + 0.09, y - 0.04, y + 0.04, z, z + 0.13, 0, k, { as: { sharp: true } }); if (hi) for (const g of [-1, 1]) box(nm, 'paper', x - 0.075, x + 0.075, g < 0 ? y - 0.0412 : y + 0.0396, g < 0 ? y - 0.0396 : y + 0.0412, z + 0.03, z + 0.09, 0, lin(0xf4f2ea), { as: { sharp: true } }); }
        else if (!hi) box(nm, 'cloth.jersey', x - 0.035, x + 0.035, y - 0.06, y + 0.06, z, z + 0.044, 0, k, { as: { sharp: true } });
        else F.garments.folded(m, nm, x, y, z, 0.035, 0.06, 0.044, k, { n: 2, seed: i, top: 'none' }); } }
    const n = Math.max(1, Math.round(W / 1.2)), pw = W / n, kPn = kCh.map((v) => v * 0.93), sharp = { as: { sharp: true } };
    const screw = (nm, p, dir) => lathe(nm, 'stainless', p, dir, [[0, 0.007], [0.004, 0.0055]], 8, kS);
    let k = 0;
    for (const [y0, y1, dir] of [[-cw / 2 - 0.004, -cw / 2, -1], [cw / 2, cw / 2 + 0.004, 1]]) for (let i = 0; i < n; i++, k++) {
      const a = x0 + i * pw + 0.02, b = x0 + (i + 1) * pw - 0.02, za = H - 0.27, zb = H - 0.05, nm = 'panel.' + k;
      box(nm, cMat, a, b, y0, y1, za, zb, 0, kPn, sharp);
      if (hi) { let q = 0; for (const x of [a + 0.03, b - 0.03]) for (const z of [za + 0.03, zb - 0.03]) screw(nm + '.screw.' + q++, [x, dir < 0 ? y0 : y1, z], [0, dir, 0]); }
    }
    for (const [x0e, x1e, dir] of [[x0 - 0.004, x0, -1], [x1, x1 + 0.004, 1]]) {
      const ya = -cw / 2 + 0.04, yb2 = cw / 2 - 0.04, za = ph + 0.06, zb = H - 0.08, nm = 'panel.' + k++;
      box(nm, cMat, x0e, x1e, ya, yb2, za, zb, 0, kPn, sharp);
      if (hi) { let q = 0; for (const y of [ya + 0.03, yb2 - 0.03]) for (const z of [za + 0.03, zb - 0.03]) screw(nm + '.screw.' + q++, [dir < 0 ? x0e : x1e, y, z], [dir, 0, 0]); }
    }
    if (hi) {
      // below them on both faces: the lower covers in their battens, the louvers that let the heat of
      // the pipes out, a hot, a cold and a drain stub to each washer, the outlet it plugs into
      const kD = lin(0x26282b), dk = kCh.map((v) => v * 0.62), kH = lin(0xb42a26), kB = lin(0x2a5a9a), kW = lin(0xf0f0ea), kC = lin(0xdfe3e5);
      const zl = ph + 0.035, zu = H - 0.31, zm = (zl + zu) / 2;
      for (const e of [-1, 1]) {
        const y = (e * cw) / 2, on = (nm, mt, a, b, v0, v1, z0, z1, kk, r = 0) => box(nm, mt, a, b, Math.min(y + e * v0, y + e * v1), Math.max(y + e * v0, y + e * v1), z0, z1, r, kk, r ? undefined : sharp);
        on('chase.rail', 'stainless', x0 + 0.004, x1 - 0.004, -0.002, 0.007, zu + 0.006, zu + 0.026, kS);
        for (let i = 0; i < n; i++) {
          const a = x0 + i * pw, b = a + pw, half = pw / 2;
          if (i) on('chase.batten', 'stainless', a - 0.014, a + 0.014, -0.0035, 0.0088, zl, H - 0.022, kS);
          on('chase.joint', 'iron', a + half - 0.004, a + half + 0.004, -0.004, 0.0022, zl, zu, dk);
          for (const q of [0.25, 0.75]) {
            const u = a + pw * q, hot = q < 0.5 ? -1 : 1; void hot;
            [[-0.13, kH], [-0.05, kB]].forEach(([d, kk]) => { lathe('valve', 'chrome', [u + d, y - e * 0.002, zu - 0.09], [0, e, 0], [[0, 0.026], [0.006, 0.026], [0.009, 0.016], [0.02, 0.016]], 14, kC); lathe('valve.ring', 'gloss', [u + d, y + e * 0.017, zu - 0.09], [0, e, 0], [[0, 0.012], [0.006, 0.011]], 12, kk); });
            lathe('drain', 'rubber', [u + 0.05, y - e * 0.002, zu - 0.1], [0, e, 0], [[0, 0.036], [0.008, 0.036], [0.012, 0.028], [0.022, 0.028]], 16, kD);
            on('outlet', 'plastic', u + 0.115, u + 0.185, -0.002, 0.007, zu - 0.15, zu - 0.04, kW, 0.002);
            for (const z of [zu - 0.128, zu - 0.083]) on('outlet.hole', 'plastic', u + 0.135, u + 0.165, 0.005, 0.0095, z, z + 0.022, kD);
            for (let j = 0; j < 5; j++) on('louver', cMat, u - 0.16, u + 0.16, -0.002, 0.009, zl + 0.1 + j * 0.034, zl + 0.112 + j * 0.034, dk);
            for (const [p, z] of [[u - 0.24, zl + 0.05], [u + 0.24, zl + 0.05]]) screw('chase.screw', [p, y - e * 0.0005, z], [0, e, 0]);
          }
        }
      }
      void zm;
      // on each end: the shutoffs behind their little door, a hose bib with its coil
      for (const e of [-1, 1]) {
        const x = e < 0 ? x0 - 0.004 : x1 + 0.004, on = (nm, mt, a, b, v0, v1, z0, z1, kk, r = 0) => box(nm, mt, Math.min(x + e * v0, x + e * v1), Math.max(x + e * v0, x + e * v1), a, b, z0, z1, r, kk, r ? undefined : sharp);
        const w = Math.min(0.17, cw / 2 - 0.09), z1 = H - 0.13;
        for (const [a, b, z, t] of [[-w, w, z1 - 0.3, 0.012], [-w, w, z1 - 0.012, 0.012]]) on('hatch', 'stainless', a, b, -0.002, 0.006, z, z + t, kS);
        for (const u of [-w, w - 0.012]) on('hatch', 'stainless', u, u + 0.012, -0.002, 0.006, z1 - 0.2881, z1 - 0.0119, kS);
        lathe('hatch.lock', 'chrome', [x - e * 0.001, w - 0.05, z1 - 0.15], [e, 0, 0], [[0, 0.014], [0.01, 0.012]], 12, kC);
        on('hatch.tag', 'gloss', -w + 0.03, 0.02, -0.002, 0.004, z1 - 0.12, z1 - 0.05, lin(0xe0b020)); on('hatch.tag', 'gloss', -w + 0.045, 0.005, 0.002, 0.0065, z1 - 0.095, z1 - 0.082, kD); on('hatch.tag', 'gloss', -w + 0.045, -0.02, 0.002, 0.0065, z1 - 0.074, z1 - 0.066, kD);
        for (let j = 0; j < 7; j++) on('louver', cMat, -w, w, -0.002, 0.009, ph + 0.13 + j * 0.036, ph + 0.142 + j * 0.036, dk);
      }
    }
    probes.push({ name: 'deck', x: 0, y: yf + 0.3, range: [0.2, 0.3] });
    return {
      probes, mount: 'floor', clearance: { front: 1.5, back: 1.5, side: 0.3 },
      surfaces: [{ rect: [x0 + 0.03, yf + 0.03, x1 - 0.03, -cw / 2 - 0.03], z: ph }, { rect: [x0 + 0.03, cw / 2 + 0.03, x1 - 0.03, yb - 0.03], z: ph }],
    };
  }
})();
