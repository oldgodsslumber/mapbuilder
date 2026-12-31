// The shared mesh builder (FURNITURE_GUIDE.md section 2): a Mesh of triangles with a normal and a
// colour per corner, laid in map space ([x, y, z up]) and stored in three's ([x, z, -y]), and the
// shapes built with it (chamfered boxes, turned profiles, tubes, discs, rings, prisms, sweeps).
// close-props.js draws its close models with it; furnish.js draws the furniture catalog.
// A full Mesh (new Mesh({ full: true })) also records, per triangle, the material id (m.mat), the
// part (m.part) and UVs in meters, and each chamfered box drawn (m.prims), for the materials and
// for tests/furniture-check.mjs. Pure geometry: no three.js, so it runs in Node too.
(function () {
  const MB = (typeof window !== 'undefined' ? window : globalThis).MB || ((typeof window !== 'undefined' ? window : globalThis).MB = {});
  const lin = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255].map((v) => Math.pow(v, 2.2));
  const shade = (k, f) => [Math.min(1, k[0] * f), Math.min(1, k[1] * f), Math.min(1, k[2] * f)];
  const hash = (a, b, s) => {
    const v = Math.sin(a * 12.9898 + b * 78.233 + s * 37.719) * 43758.5453;
    return v - Math.floor(v);
  };
  const add = (a, b, f = 1) => [a[0] + b[0] * f, a[1] + b[1] * f, a[2] + b[2] * f];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const scl = (a, f) => [a[0] * f, a[1] * f, a[2] * f];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const UP = [0, 0, 1];

  // Box-projected UVs in meters: a flat face is mapped from its main axis (so tile and grain keep
  // their true size on any piece); the u axis follows the grain where wood sets one.
  function boxUV(p, n, grain) {
    const ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]);
    let u, v;
    if (az >= ax && az >= ay) { u = p[0]; v = p[1]; }
    else if (ax >= ay) { u = p[1] * Math.sign(n[0] || 1); v = p[2]; }
    else { u = -p[0] * Math.sign(n[1] || 1); v = p[2]; }
    if (grain && (grain[0] || grain[1] || grain[2])) {
      // u along the fibre, v across it on the face
      const g = unit(grain), w = unit(cross(n, g));
      u = dot(p, g); v = dot(p, w);
    }
    return [u, v];
  }

  class Mesh {
    // grain: while set, [x, y, z] the way the wood's fibre runs times how strongly it shows (map
    // axes); every triangle laid meanwhile carries it, and closeup.js draws the fibre
    // full: also keep material, part and UVs per triangle (furnish.js, the checker)
    // measure: the corners alone (a piece built to be measured, not drawn)
    constructor(o) {
      this.pos = []; this.nrm = []; this.col = []; this.grn = []; this.grain = null;
      this.full = !!(o && o.full); this.measure = !!(o && o.measure);
      if (this.full) { this.uv = []; this.mats = []; this.parts = []; this.prims = []; this.mat = 'plastic'; this.part = 'body'; this.solid = true; this.sharp = false; this.partInfo = {}; }
    }
    // one triangle, wound to face along n; na, nb, nc: optional normals per corner (smooth shapes)
    // (kb, kc: optional colours for the other two corners, k being the first's)
    tri(a, b, c, n, k, na, nb, nc, kb = k, kc = k) { this.triUV(a, b, c, n, k, na, nb, nc, null, null, null, kb, kc); }
    // the same with UVs given (turned and swept shapes wrap theirs round the shape)
    triUV(a, b, c, n, k, na, nb, nc, ua, ub, uc, kb = k, kc = k) {
      if (this.measure) { this.pos.push(a[0], a[2], -a[1], b[0], b[2], -b[1], c[0], c[2], -c[1]); return; }
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      if ((uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] < 0) { [b, c] = [c, b]; [nb, nc] = [nc, nb]; [kb, kc] = [kc, kb]; [ub, uc] = [uc, ub]; }
      for (const p of [a, b, c]) this.pos.push(p[0], p[2], -p[1]);
      for (const q of [na || n, nb || n, nc || n]) this.nrm.push(q[0], q[2], -q[1]);
      for (const q of [k, kb, kc]) this.col.push(q[0], q[1], q[2]);
      const gr = this.grain;
      for (let i = 0; i < 3; i++) if (gr) this.grn.push(gr[0], gr[2], -gr[1]); else this.grn.push(0, 0, 0);
      if (!this.full) return;
      if (ua) this.uv.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
      else for (const p of [a, b, c]) { const t = boxUV(p, n, gr); this.uv.push(t[0], t[1]); }
      this.mats.push(this.mat);
      this.parts.push(this.part);
      const pi = this.partInfo[this.part] || (this.partInfo[this.part] = { solid: this.solid, sharp: this.sharp, joint: false });
      if (!this.solid) pi.solid = false;
    }
    quad(a, b, c, d, n, k) { this.tri(a, b, c, n, k); this.tri(a, c, d, n, k); }
    get count() { return this.pos.length / 9; }
    // draw fn as part `name` in material `mat` (opts: solid false for open shells, sharp for panes,
    // joint for parts seated into another, as a leg into a seat)
    as(name, mat, fn, opts = {}) {
      if (!this.full) { fn(); return; }
      const was = [this.part, this.mat, this.solid, this.sharp];
      this.part = name; if (mat) this.mat = mat;
      this.solid = opts.solid !== false; this.sharp = !!opts.sharp;
      const pi = this.partInfo[name] || (this.partInfo[name] = { solid: this.solid, sharp: this.sharp, joint: !!opts.joint, loose: !!opts.loose, wall: !!opts.wall });
      if (opts.joint) pi.joint = true;
      if (opts.loose) pi.loose = true;
      fn();
      [this.part, this.mat, this.solid, this.sharp] = was;
    }
  }

  // wood: what fn lays is wood, its fibre running along axis (s: how strongly it shows, 1 by default)
  const wood = (m, axis, fn, s = 1) => { const was = m.grain; m.grain = unit(axis).map((x) => x * s); fn(); m.grain = was; };

  // A box with chamfered edges: centre c, unit axes e1..e3 with half sizes h1..h3, the edges cut by r
  // (r 0: a plain box). Every face, edge strip and corner, so it reads rounded in light.
  function rbox(m, c, e1, h1, e2, h2, e3, h3, r, k) {
    if (k === undefined && Array.isArray(r)) { k = r; r = 0; }
    r = Math.min(r, h1 * 0.9, h2 * 0.9, h3 * 0.9);
    if (m.full) m.prims.push({ part: m.part, h: [h1, h2, h3], r, sharp: m.sharp, mat: m.mat });
    const E = [e1, e2, e3], H = [h1, h2, h3];
    const P = (s) => add(add(add(c, e1, s[0]), e2, s[1]), e3, s[2]);
    for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) {
      const u = (ax + 1) % 3, v = (ax + 2) % 3, q = [0, 0, 0];
      q[ax] = sg * H[ax];
      const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const s = q.slice(); s[u] = a * (H[u] - r); s[v] = b * (H[v] - r); return P(s); });
      const f = ax === 2 ? (sg > 0 ? 1.04 : 0.8) : ax === 0 ? 0.94 : sg > 0 ? 1 : 0.9;
      m.quad(pts[0], pts[1], pts[2], pts[3], E[ax].map((x) => x * sg), m.full ? k : shade(k, f));
    }
    if (r <= 1e-4) return;
    for (let ax = 0; ax < 3; ax++) {
      const u = (ax + 1) % 3, v = (ax + 2) % 3;
      for (const su of [-1, 1]) for (const sv of [-1, 1]) {
        const s0 = [0, 0, 0], s1 = [0, 0, 0], s2 = [0, 0, 0], s3 = [0, 0, 0];
        s0[ax] = -(H[ax] - r); s1[ax] = H[ax] - r; s2[ax] = H[ax] - r; s3[ax] = -(H[ax] - r);
        s0[u] = s1[u] = su * H[u]; s0[v] = s1[v] = sv * (H[v] - r);
        s2[u] = s3[u] = su * (H[u] - r); s2[v] = s3[v] = sv * H[v];
        const n = unit(add(E[u].map((x) => x * su), E[v].map((x) => x * sv)));
        m.quad(P(s0), P(s1), P(s2), P(s3), n, m.full ? k : shade(k, 0.97));
      }
    }
    for (const a of [-1, 1]) for (const b of [-1, 1]) for (const d of [-1, 1]) {
      const n = unit(add(add(e1.map((x) => x * a), e2.map((x) => x * b)), e3.map((x) => x * d)));
      m.tri(P([a * H[0], b * (H[1] - r), d * (H[2] - r)]), P([a * (H[0] - r), b * H[1], d * (H[2] - r)]), P([a * (H[0] - r), b * (H[1] - r), d * H[2]]), n, m.full ? k : shade(k, 0.97));
    }
  }
  // two unit vectors square to axis ax
  function basis(ax) {
    const ref = Math.abs(ax[2]) < 0.9 ? UP : [1, 0, 0];
    const u = unit(cross(ax, ref)), v = cross(ax, u);
    return [u, v];
  }
  // A body of revolution about the axis from c along ax: prof = [[s, r], ...] (s along the axis);
  // smooth normals round it; capped at the first and last ring if they have a radius (caps: [start,
  // end]). a0..a1: only part of the way round (a hood). UVs: round the shape (meters at the radius)
  // and along it. The outside is on the left of the outline as it runs up the axis, so where it comes back down
  // inside (a pot, a bowl, a cup) the wall there faces in; an outline given from the top down is turned round.
  function revolve(m, c, ax, prof, n, k, caps = [true, true], a0 = 0, a1 = Math.PI * 2) {
    ax = unit(ax);
    const [u, v] = basis(ax), full = a1 - a0 > 6.28;
    const ring = (s, r, a) => add(add(c, ax, s), add(u.map((x) => x * Math.cos(a) * r), v.map((x) => x * Math.sin(a) * r)));
    const rad = (a) => add(u.map((x) => x * Math.cos(a)), v.map((x) => x * Math.sin(a)));
    let rm = 0;
    for (const p of prof) rm = Math.max(rm, p[1]);
    // (the lean of each length's face, and at each step between two the light runs across if they turn less than 50
    // degrees: the longer length has the say, so a small bevel rounds an edge and a wall stays straight)
    const lean = [], at = [[], []];
    let vol = 0;
    for (let j = 0; j + 1 < prof.length; j++) { const [s0, r0] = prof[j], [s1, r1] = prof[j + 1]; vol += (s1 - s0) * (r0 * r0 + r0 * r1 + r1 * r1); }
    const out = vol < -1e-12 ? -1 : 1;
    for (let j = 0; j + 1 < prof.length; j++) { const ds = prof[j + 1][0] - prof[j][0], dr = prof[j + 1][1] - prof[j][1], l = Math.hypot(ds, dr); lean.push(l < 1e-9 ? null : [(out * ds) / l, (-out * dr) / l, l]); }
    for (let j = 0; j < lean.length; j++) for (const e of [0, 1]) { const a = lean[j], b = lean[e ? j + 1 : j - 1]; if (!a || !b || a[0] * b[0] + a[1] * b[1] < 0.642) continue; const x = a[0] * a[2] + b[0] * b[2], y = a[1] * a[2] + b[1] * b[2], q = Math.hypot(x, y); if (q > 1e-9) at[e][j] = [x / q, y / q]; }
    let sAcc = 0;
    for (let j = 0; j + 1 < prof.length; j++) {
      const [sa, ra] = prof[j], [sb, rb] = prof[j + 1];
      const seg = Math.hypot(sb - sa, rb - ra), s0 = sAcc;
      sAcc += seg;
      if (ra < 1e-4 && rb < 1e-4) continue;
      if (!lean[j]) continue;
      const [lr, la] = lean[j];
      for (let i = 0; i < n; i++) {
        const t0 = a0 + ((a1 - a0) * i) / n, t1 = a0 + ((a1 - a0) * (i + 1)) / n;
        const n0 = add(rad(t0).map((x) => x * lr), ax.map((x) => x * la)), n1 = add(rad(t1).map((x) => x * lr), ax.map((x) => x * la)), nm = unit(add(n0, n1)), nv = (e, t, d) => (at[e][j] ? add(rad(t).map((x) => x * at[e][j][0]), ax.map((x) => x * at[e][j][1])) : d);
        const na = nv(0, t0, n0), nb = nv(0, t1, n1), nc = nv(1, t1, n1), nd = nv(1, t0, n0);
        const A = ring(sa, ra, t0), B = ring(sa, ra, t1), C = ring(sb, rb, t1), D = ring(sb, rb, t0);
        const UA = [t0 * rm, s0], UB = [t1 * rm, s0], UC = [t1 * rm, s0 + seg], UD = [t0 * rm, s0 + seg];
        m.triUV(A, B, C, nm, k, na, nb, nc, UA, UB, UC);
        m.triUV(A, C, D, nm, k, na, nc, nd, UA, UC, UD);
      }
    }
    if (!full) return; const e0 = prof[0], e1 = prof[prof.length - 1]; if (m.bore && Math.abs(e0[0] - e1[0]) < 1e-6 && Math.abs(e0[1] - e1[1]) < 1e-6) return; // (a ring: its outline ends where it began)
    const cap = (s, r, dir, fan) => {
      if (r < 1e-4) return;
      const o = add(c, ax, s), nn = ax.map((x) => x * dir * out);
      if (fan && n <= 12 && full) { // (caps: 'fan', for goods by the dozen: from its first corner, two triangles fewer than round a middle)
        const at = (i) => { const t = a0 + ((a1 - a0) * i) / n; return [ring(s, r, t), [Math.cos(t) * r, Math.sin(t) * r]]; }, [p0, u0] = at(0), kk = m.full ? k : shade(k, dir > 0 ? 1.05 : 0.85);
        for (let i = 1; i + 1 < n; i++) { const [p1, u1] = at(i), [p2, u2] = at(i + 1); m.triUV(p0, p1, p2, nn, kk, null, null, null, u0, u1, u2); }
        return;
      }
      for (let i = 0; i < n; i++) {
        const t0 = a0 + ((a1 - a0) * i) / n, t1 = a0 + ((a1 - a0) * (i + 1)) / n;
        m.triUV(o, ring(s, r, t0), ring(s, r, t1), nn, m.full ? k : shade(k, dir > 0 ? 1.05 : 0.85), null, null, null, [0, 0], [Math.cos(t0) * r, Math.sin(t0) * r], [Math.cos(t1) * r, Math.sin(t1) * r]);
      }
    };
    if (caps[0]) cap(prof[0][0], prof[0][1], -1, caps[0] === 'fan');
    if (caps[1]) cap(prof[prof.length - 1][0], prof[prof.length - 1][1], 1, caps[1] === 'fan');
  }
  // a round tube from a to b, radius r (rb at b), n sides, capped
  function tube(m, a, b, r, n, k, rb = r, caps = [true, true]) {
    const d = sub(b, a), L = Math.hypot(d[0], d[1], d[2]);
    if (L < 1e-5) return;
    revolve(m, a, d, [[0, r], [L, rb]], n, k, caps);
  }
  // a flat disc at c facing nrm
  function disc(m, c, nrm, r, n, k) {
    const [u, v] = basis(unit(nrm));
    for (let i = 0; i < n; i++) {
      const t0 = (i / n) * Math.PI * 2, t1 = ((i + 1) / n) * Math.PI * 2;
      m.tri(c, add(add(c, u, Math.cos(t0) * r), v, Math.sin(t0) * r), add(add(c, u, Math.cos(t1) * r), v, Math.sin(t1) * r), nrm, k);
    }
  }
  // a ring (a torus of n segments of a tube of radius th) round c in the plane square to nrm
  function ring(m, c, nrm, R, th, n, k) {
    const [u, v] = basis(unit(nrm));
    const P = (t) => add(add(c, u, Math.cos(t) * R), v, Math.sin(t) * R);
    for (let i = 0; i < n; i++) tube(m, P((i / n) * Math.PI * 2), P(((i + 1) / n) * Math.PI * 2), th, 5, k, th, [false, false]);
  }
  // A smooth closed torus (furniture: a footrest ring, a table's edge band): radius R round c in the
  // plane square to nrm, tube radius th; nR segments round, nT round the tube.
  // how many sides something round r needs: a small one looks as round with fewer (its shading is smooth; only its
  // outline shows them, and at 20 mm across nobody counts). Never more than asked for
  const sidesFor = (r, n) => Math.min(n, r < 0.006 ? 6 : r < 0.012 ? 7 : r < 0.02 ? 8 : r < 0.03 ? 10 : r < 0.045 ? 12 : r < 0.07 ? 16 : n);
  function torus(m, c, nrm, R, th, nR, nT, k) {
    const [u, v] = basis(unit(nrm)), N = unit(nrm);
    const P = (a, b) => {
      const ra = add(scl(u, Math.cos(a)), scl(v, Math.sin(a)));
      const nn = add(scl(ra, Math.cos(b)), scl(N, Math.sin(b)));
      return [add(add(c, ra, R), nn, th), nn];
    };
    for (let i = 0; i < nR; i++) for (let j = 0; j < nT; j++) {
      const a0 = (i / nR) * Math.PI * 2, a1 = ((i + 1) / nR) * Math.PI * 2, b0 = (j / nT) * Math.PI * 2, b1 = ((j + 1) / nT) * Math.PI * 2;
      const [A, nA] = P(a0, b0), [B, nB] = P(a1, b0), [C, nC] = P(a1, b1), [D, nD] = P(a0, b1);
      const UA = [a0 * R, b0 * th], UB = [a1 * R, b0 * th], UC = [a1 * R, b1 * th], UD = [a0 * R, b1 * th];
      m.triUV(A, B, C, unit(add(add(nA, nB), nC)), k, nA, nB, nC, UA, UB, UC);
      m.triUV(A, C, D, unit(add(add(nA, nC), nD)), k, nA, nC, nD, UA, UC, UD);
    }
  }
  // a triangle prism (an arrow head): corners in the plane of a frame, thickness along nrm
  function prism(m, pts, nrm, d, k) {
    const f = pts.map((p) => add(p, nrm, d)), b = pts;
    m.tri(f[0], f[1], f[2], nrm, k);
    m.tri(b[0], b[2], b[1], nrm.map((x) => -x), m.full ? k : shade(k, 0.7));
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3, e = sub(b[j], b[i]), n = unit(cross(e, nrm));
      const mid = add(b[i], e, 0.5), ctr = [(b[0][0] + b[1][0] + b[2][0]) / 3, (b[0][1] + b[1][1] + b[2][1]) / 3, (b[0][2] + b[1][2] + b[2][2]) / 3];
      const out = (n[0] * (mid[0] - ctr[0]) + n[1] * (mid[1] - ctr[1]) + n[2] * (mid[2] - ctr[2])) < 0 ? n.map((x) => -x) : n;
      m.quad(b[i], b[j], f[j], f[i], out, m.full ? k : shade(k, 0.9));
    }
  }
  // How to fill a flat outline ([[x, y], ...] counter-clockwise): { mid } a point that sees every side, for a fan
  // round it (the average of the corners when that does); { tris } corner triples, when a hollow in the outline
  // leaves no such point. (A fan round a point that does not see a side spills over the edge there.)
  function capOf(pts) {
    const L = pts.length, ar = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const mid = [pts.reduce((a, p) => a + p[0], 0) / L, pts.reduce((a, p) => a + p[1], 0) / L];
    let size = 0;
    for (const p of pts) size = Math.max(size, Math.abs(p[0] - mid[0]), Math.abs(p[1] - mid[1]));
    const eps = size * size * 1e-6, sees = (c) => pts.every((p, i) => ar(c, p, pts[(i + 1) % L]) > -eps);
    if (sees(mid)) return { mid };
    // what every side looks in on: a box round the outline cut by each side in turn
    let ker = [[-2, -2], [2, -2], [2, 2], [-2, 2]].map(([x, y]) => [mid[0] + x * size, mid[1] + y * size]);
    for (let i = 0; i < L && ker.length; i++) {
      const a = pts[i], b = pts[(i + 1) % L], cut = [];
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-9) continue;
      ker.forEach((p, j) => {
        const q = ker[(j + 1) % ker.length], dp = ar(a, b, p), dq = ar(a, b, q);
        if (dp >= 0) cut.push(p);
        if (dp >= 0 !== dq >= 0) { const t = dp / (dp - dq); cut.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
      });
      ker = cut;
    }
    if (ker.length > 2) {
      const c = [ker.reduce((a, p) => a + p[0], 0) / ker.length, ker.reduce((a, p) => a + p[1], 0) / ker.length];
      // (one squeezed against a side would leave slivers)
      if (pts.every((p, i) => { const q = pts[(i + 1) % L], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return l < 1e-9 || ar(c, p, q) / l > size * 0.03; })) return { mid: c };
    }
    // cut off a corner at a time, the best shaped first
    const idx = pts.map((_, i) => i), tris = [], same = (p, q) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) < 1e-9;
    while (idx.length > 3) {
      let best = -1, score = 0;
      for (let i = 0; i < idx.length; i++) {
        const a = pts[idx[(i + idx.length - 1) % idx.length]], b = pts[idx[i]], c = pts[idx[(i + 1) % idx.length]], q = ar(a, b, c);
        if (q <= eps * 1e-3) continue;
        const l2 = Math.max((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, (c[0] - b[0]) ** 2 + (c[1] - b[1]) ** 2, (a[0] - c[0]) ** 2 + (a[1] - c[1]) ** 2);
        if (q / l2 <= score) continue;
        if (idx.some((j) => { const p = pts[j]; return !same(p, a) && !same(p, b) && !same(p, c) && ar(a, b, p) >= 0 && ar(b, c, p) >= 0 && ar(c, a, p) >= 0; })) continue;
        score = q / l2; best = i;
      }
      if (best < 0) return { mid }; // (an outline that crosses itself: the fan, as ever)
      tris.push([idx[(best + idx.length - 1) % idx.length], idx[best], idx[(best + 1) % idx.length]]);
      idx.splice(best, 1);
    }
    tris.push(idx);
    return { tris };
  }
  // A closed profile swept along a path of points (a bent tube frame, a curved back rail, piping):
  // prof = [[x, y], ...] counter-clockwise, x along `side` (kept square to the path and carried
  // along it without twist), y along the path tangent x side. Options: closed (the path is a loop:
  // no caps, the last point joins the first), caps ([start, end], default both), smooth (normals round
  // the profile: round sections; default true), scale (per point, an array or fn(i, N): a taper).
  function sweepPath(m, path, prof, k, side, o = {}) {
    const closed = !!o.closed, smooth = o.smooth !== false, caps = closed ? [false, false] : o.caps || [true, true];
    const N = path.length;
    if (N < 2) return;
    const at = (i) => path[closed ? ((i % N) + N) % N : Math.max(0, Math.min(N - 1, i))];
    // (miter: tangents bisect each corner and the section widens across the bend by 1/cos, so a
    // bent bar keeps its width and a flat side stays flat through the corner)
    const T = path.map((p, i) => (o.miter && (closed || (i > 0 && i < N - 1)) ? unit(add(unit(sub(at(i + 1), p)), unit(sub(p, at(i - 1))))) : unit(sub(at(i + 1), at(i - 1)))));
    const MB2 = path.map((p, i) => {
      if (!o.miter || !(closed || (i > 0 && i < N - 1))) return null;
      const d0 = unit(sub(p, at(i - 1))), d1 = unit(sub(at(i + 1), p)), b = sub(d1, d0);
      if (Math.hypot(...b) < 1e-9) return null;
      return { b: unit(b), f: 1 / Math.max(0.3, dot(T[i], d0)) };
    });
    const S = (i) => (typeof o.scale === 'function' ? o.scale(i, N) : o.scale ? o.scale[i] : 1);
    let s = unit(sub(side, scl(T[0], dot(side, T[0]))));
    const F = [];
    for (let i = 0; i < N; i++) {
      s = unit(sub(s, scl(T[i], dot(s, T[i]))));
      F.push([s, cross(T[i], s)]);
    }
    const P = (i, q) => {
      const f = S(i);
      let v = add(scl(F[i][0], q[0] * f), scl(F[i][1], q[1] * f));
      if (MB2[i]) v = add(v, scl(MB2[i].b, dot(v, MB2[i].b) * (MB2[i].f - 1)));
      return add(path[i], v);
    };
    const L = prof.length;
    const per = prof.map((q, j) => Math.hypot(prof[(j + 1) % L][0] - q[0], prof[(j + 1) % L][1] - q[1]));
    const rn = (ii, q) => unit(add(scl(F[ii][0], q[0]), scl(F[ii][1], q[1])));
    let along = 0;
    const segs = closed ? N : N - 1;
    for (let i = 0; i < segs; i++) {
      const i1 = (i + 1) % N, seg = Math.hypot(...sub(path[i1], path[i]));
      let ac = 0;
      for (let j = 0; j < L; j++) {
        const q0 = prof[j], q1 = prof[(j + 1) % L];
        const A = P(i, q0), B = P(i, q1), C = P(i1, q1), D = P(i1, q0);
        let fn = cross(sub(B, A), sub(D, A));
        if (Math.hypot(...fn) < 1e-12) fn = cross(sub(C, B), sub(D, B));
        fn = unit(fn);
        const [nA, nB, nC, nD] = smooth ? [rn(i, q0), rn(i, q1), rn(i1, q1), rn(i1, q0)] : [fn, fn, fn, fn];
        const ua = [along, ac], ub = [along, ac + per[j]], uc = [along + seg, ac + per[j]], ud = [along + seg, ac];
        // face out the way the profile's corners point (the profile is counter-clockwise)
        const out = unit(add(add(nA, nB), add(nC, nD))), fo = dot(fn, out) >= 0 ? fn : scl(fn, -1), f2 = cross(sub(C, A), sub(D, A)), l2 = Math.hypot(...f2) * (dot(f2, out) >= 0 ? 1 : -1), g = (n, f = fo) => (dot(n, f) > 0.02 ? n : f), fd = smooth && Math.abs(l2) > 1e-12 ? scl(f2, 1 / l2) : fo; // (a corner inside a tight bend would light from behind: it takes its face's own)
        m.triUV(A, B, C, fo, k, g(nA), g(nB), g(nC), ua, ub, uc);
        m.triUV(A, C, D, smooth ? fd : fo, k, g(nA, fd), g(nC, fd), g(nD, fd), ua, uc, ud);
        ac += per[j];
      }
      along += seg;
    }
    if (!caps[0] && !caps[1]) return;
    const fill = capOf(prof);
    const cap = (i, dir) => {
      const nn = scl(T[i], dir);
      if (fill.tris) { for (const t of fill.tris) m.tri(P(i, prof[t[0]]), P(i, prof[t[1]]), P(i, prof[t[2]]), nn, k); return; }
      const o2 = P(i, fill.mid);
      for (let j = 0; j < L; j++) m.tri(o2, P(i, prof[j]), P(i, prof[(j + 1) % L]), nn, k);
    };
    if (caps[0]) cap(0, -1);
    if (caps[1]) cap(N - 1, 1);
  }
  // a round section of radius r with n sides (for sweepPath)
  const circle = (r, n) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r]);
  // a rounded rectangle section, half sizes hx, hy, corners of radius rr in nc steps (for sweepPath)
  function rrect(hx, hy, rr, nc = 3) {
    rr = Math.min(rr, hx * 0.95, hy * 0.95);
    const out = [];
    for (const [cx, cy, a0] of [[hx - rr, hy - rr, 0], [-hx + rr, hy - rr, Math.PI / 2], [-hx + rr, -hy + rr, Math.PI], [hx - rr, -hy + rr, Math.PI * 1.5]]) {
      // (nc 0: square corners)
      if (!nc) { out.push([cx + Math.sign(cx || 1) * rr, cy + Math.sign(cy || 1) * rr]); continue; }
      for (let i = 0; i <= nc; i++) { const a = a0 + (i / nc) * (Math.PI / 2); out.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
    }
    return out;
  }
  // a path round an arc: centre c, from angle a0 to a1 (radians, in the plane of axes u, v), n steps
  function arcPath(c, u, v, R, a0, a1, n) {
    return Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return add(add(c, u, Math.cos(a) * R), v, Math.sin(a) * R); });
  }
  // A frame on the map: origin o ([x, y, z]), t along (horizontal), n out (horizontal), z up.
  // P(u, d, z) a point; box(u, d, z, hu, hd, hz, r, k) a chamfered box square to the frame.
  function frame(o, t, n) {
    const T = [t[0], t[1], 0], N = [n[0], n[1], 0];
    const P = (u, d, z) => [o[0] + T[0] * u + N[0] * d, o[1] + T[1] * u + N[1] * d, o[2] + z];
    const box = (u, d, z, hu, hd, hz, r, k) => rbox(m0, P(u, d, z), T, hu, N, hd, UP, hz, r, k);
    let m0 = null;
    return { T, N, P, box, use(m) { m0 = m; return this; } };
  }

  // Japanese letters as strokes, for signs indoors and out (js/furnish-prints.js, close-props.js paintText, close-city.js):
  // katakana and a few simple characters, each on a grid 9 wide and high ("08 88 55": x y pairs). kana(ch) gives
  // { w, st: [[[x, y], ...], ...] } in a box 1 high, or null; the voiced and the small ones are made from the plain ones.
  const kana = (() => {
    const J = {}, G = {}; for (const e of 'ア=08 88 55;46 43 20|イ=89 45 03;50 56|ウ=49 47;14 17 87 85 30|エ=18 78;48 41;01 81|オ=06 86;59 50 40;55 11|カ=06 86 81 60;39 35 10|キ=06 87;03 84;38 50|ク=39 05;37 87 84 20|ケ=29 04;17 87;57 54 20|コ=08 78 70;01 71|サ=06 86;28 23;68 64 30|シ=18 37;05 24;10 52 87|ス=18 78 64 00;44 80|セ=05 87 74;39 31 40 80|ソ=08 16;88 84 20|タ=39 05;37 87 84 20;35 63|チ=28 79;04 84;58 54 10|ツ=08 16;38 46;88 84 20|テ=18 78;05 85;45 43 10|ト=29 20;26 73|ナ=06 86;49 45 10|ニ=17 77;01 81|ヌ=18 78 64 00;35 72|ネ=49 47;17 77 04;45 40;54 83|ノ=79 64 00|ハ=38 01;58 81|ヒ=18 11 20 80;14 75|フ=08 88 84 20|ヘ=03 36 81|ホ=06 86;49 40 30;24 11;64 71|マ=08 88 43;25 61|ミ=18 77;15 74;12 80|ム=49 11 72;64 80|メ=69 54 00;16 71|モ=18 78;05 85;38 31 40 80|ヤ=06 87 64;29 40|ユ=17 67 61;01 81|ヨ=18 78 70;14 74;10 70|ラ=18 78;05 85 82 20|リ=18 13;78 74 30|ル=38 34 00;58 50 84|レ=18 10 84|ロ=08 88 80 00 08|ワ=04 08 88 84 20|ヲ=08 88 84 20;05 85|ン=08 26;10 52 87|ー=04 84|日=18 78 70 10 18;14 74|本=07 87;49 40;46 01;46 81;22 62|入=28 48 44 80;44 00|口=17 77 71 11 17|出=49 40;18 15 75 78;04 00 80 84|円=10 18 78 70;48 44;14 74|止=49 40;45 75;16 10;00 80|火=49 45 00;45 80;07 14;87 74|水=49 40 30;07 37 02;87 54;54 80|氷=49 40 30;06 36 02;87 54;54 80;18 27|品=28 68 65 25 28;04 34 30 00 04;54 84 80 50 54|用=18 14 00;18 78 70;15 75;12 72;48 40|立=49 47;07 87;25 32;65 52;00 80|弁=49 26 66;58 75;04 84;34 20;64 60|当=49 46;18 27;78 67;05 75 70 00;02 72'.split('|')) J[e[0]] = e.slice(2);
    const st = (c, f) => J[c].split(';').map((p) => p.split(' ').map((a) => f(+a[0] / 9, +a[1] / 9))), low = (x, y) => [0.05 + x * 0.76, 0.04 + y * 0.82], W = 0.94;
    for (const k in J) G[k] = { w: W, st: st(k, (x, y) => [0.05 + x * (W - 0.1), 0.05 + y * 0.9]) };
    [...'ガギグゲゴザジズゼゾダヂヅデドバビブベボ'].forEach((c, i) => { G[c] = { w: W + 0.06, st: [...st('カキクケコサシスセソタチツテトハヒフヘホ'[i], low), [[0.75, 1.0], [0.82, 0.87]], [[0.9, 1.04], [0.97, 0.91]]] }; });
    const ring = [Array.from({ length: 7 }, (_, i) => [0.89 + 0.08 * Math.cos((i * Math.PI) / 3), 0.92 + 0.08 * Math.sin((i * Math.PI) / 3)])];
    [...'パピプペポ'].forEach((c, i) => { G[c] = { w: W + 0.06, st: st('ハヒフヘホ'[i], low), ring }; });
    [...'ッャュョァィゥェォ'].forEach((c, i) => { G[c] = { w: 0.72, st: st('ツヤユヨアイウエオ'[i], (x, y) => [0.05 + x * 0.62, 0.05 + y * 0.6]) }; });
    // (written down a sign the long mark stands upright)
    G['|'] = { w: W, st: [[[0.47, 0.92], [0.47, 0.08]]] };
    return (ch) => G[ch] || null;
  })();

  MB.meshkit = { kana, Mesh, lin, shade, hash, add, sub, scl, cross, dot, unit, UP, wood, rbox, basis, revolve, tube, disc, ring, torus, sidesFor, prism, sweepPath, capOf, circle, rrect, arcPath, frame, boxUV };
})();
