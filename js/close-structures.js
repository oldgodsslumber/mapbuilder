// Close-up detail (CLOSE_DETAIL_PLAN.md) for the Jackson Hole extras: aerial lines and antler
// arches, drawn only within the close radius, where the middle level's blocky versions give way
// by their anchors (view3d.js aerialLine, archLayer).
//   - a gondola tower: a tapered steel tube on a bolted base plate and footing, a ladder up it, a
//     crossarm with a catwalk and railing, and under each cable a sheave train of lined wheels
//     between side plates;
//   - a tram tower: a lattice of round tubes, X-braced in every panel, on four footings, a head
//     across both cables carrying curved saddles, and a railed catwalk round it;
//   - the cable: a smooth rope of its real thickness, sagging between supports;
//   - a gondola cabin: a rounded body with a tinted window band and corner posts, hung from a
//     curved arm on a grip; a tram car: a bigger rounded car under an A-frame and a wheeled carriage;
//   - an antler arch: real shed elk antlers (a curved, tapering main beam with its tines and a
//     burr at the base, brown at the burr to ivory at the tips) piled over the arch's core, in
//     six shapes, instanced.
// MB.closeStructures.build(THREE, host, x, y, R, fade) returns the meshes for everything within R.
(function () {
  const MB = window.MB;
  const CS = (MB.closeStructures = {});
  const lin = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255].map((v) => Math.pow(v, 2.2));
  const C = {
    steel: lin(0xa7adb2), steelDark: lin(0x6c7277), galv: lin(0x9ea4a6), concrete: lin(0xa9a69f), rubber: lin(0x1f2022),
    rope: lin(0x34363a), glass: lin(0x26323c), grate: lin(0x7d8286), yellow: lin(0xd9b22b), roof: lin(0x3a3d42),
    burr: lin(0x5e4a33), beam: lin(0xb5a283), tip: lin(0xf0e9d8),
  };
  const mixc = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  const w3 = (p) => [p[0], p[2], -p[1]]; // map [x, y, z] -> three

  // ---- a mesh builder: smooth tubes, flat boxes, rounded bodies ----------------------------------
  class Mb {
    constructor() {
      this.pos = []; this.nrm = []; this.col = []; this.idx = [];
    }
    get n() { return this.pos.length / 3; }
    vert(p, nn, k) {
      this.pos.push(p[0], p[1], p[2]);
      this.nrm.push(nn[0], nn[1], nn[2]);
      this.col.push(k[0], k[1], k[2]);
      return this.n - 1;
    }
    // a tube along map points pts ([x, y, z]), radius r(t) (t 0..1 along it), `sides` round, k(t)
    // its colour; ends capped. Frames by parallel transport, so it never twists.
    tube(pts, r, sides, k, caps = true) {
      if (pts.length < 2) return;
      const P = pts.map(w3), n = P.length, len = [0];
      for (let i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]));
      const L = len[n - 1] || 1, tan = [];
      for (let i = 0; i < n; i++) {
        const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1;
        tan.push([d[0] / l, d[1] / l, d[2] / l]);
      }
      const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      const norm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
      let u = Math.abs(tan[0][1]) < 0.9 ? norm(cross(tan[0], [0, 1, 0])) : norm(cross(tan[0], [1, 0, 0]));
      const base = this.n;
      for (let i = 0; i < n; i++) {
        if (i) {
          // carry u along: take out its part along the new tangent
          const t = tan[i], d = u[0] * t[0] + u[1] * t[1] + u[2] * t[2];
          u = norm([u[0] - t[0] * d, u[1] - t[1] * d, u[2] - t[2] * d]);
        }
        const v = cross(tan[i], u), f = len[i] / L, rr = r(f), kk = k(f);
        for (let j = 0; j < sides; j++) {
          const a = (j / sides) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), nn = [u[0] * c + v[0] * s, u[1] * c + v[1] * s, u[2] * c + v[2] * s];
          this.vert([P[i][0] + nn[0] * rr, P[i][1] + nn[1] * rr, P[i][2] + nn[2] * rr], nn, kk);
        }
      }
      for (let i = 0; i < n - 1; i++) for (let j = 0; j < sides; j++) {
        const a = base + i * sides + j, b = base + i * sides + ((j + 1) % sides), c2 = a + sides, d = b + sides;
        this.idx.push(a, c2, b, b, c2, d);
      }
      if (!caps) return;
      for (const [i, sg] of [[0, -1], [n - 1, 1]]) {
        const t = tan[i], kk = k(i ? 1 : 0), ctr = this.vert(P[i], [t[0] * sg, t[1] * sg, t[2] * sg], kk), rim = [];
        for (let j = 0; j < sides; j++) {
          const q = base + i * sides + j;
          rim.push(this.vert([this.pos[q * 3], this.pos[q * 3 + 1], this.pos[q * 3 + 2]], [t[0] * sg, t[1] * sg, t[2] * sg], kk));
        }
        for (let j = 0; j < sides; j++) sg > 0 ? this.idx.push(ctr, rim[j], rim[(j + 1) % sides]) : this.idx.push(ctr, rim[(j + 1) % sides], rim[j]);
      }
    }
    // a straight round bar between two map points
    rod(a, b, r, k, sides = 8) { this.tube([a, b], () => r, sides, () => k); }
    // a box: centre c (map), unit axes ax, ay (map, horizontal or not), az = up unless given; half sizes
    box(c, ax, ay, h, k, az) {
      az = az || [0, 0, 1];
      const corner = (i, j, l) => [c[0] + ax[0] * h[0] * i + ay[0] * h[1] * j + az[0] * h[2] * l, c[1] + ax[1] * h[0] * i + ay[1] * h[1] * j + az[1] * h[2] * l, c[2] + ax[2] * h[0] * i + ay[2] * h[1] * j + az[2] * h[2] * l];
      const faces = [[ax, [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]]], [ax.map((v) => -v), [[-1, 1, -1], [-1, -1, -1], [-1, -1, 1], [-1, 1, 1]]],
        [ay, [[1, 1, -1], [-1, 1, -1], [-1, 1, 1], [1, 1, 1]]], [ay.map((v) => -v), [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]],
        [az, [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]], [az.map((v) => -v), [[-1, 1, -1], [1, 1, -1], [1, -1, -1], [-1, -1, -1]]]];
      for (const [nm, q] of faces) {
        const nn = w3(nm), ids = q.map(([i, j, l]) => this.vert(w3(corner(i, j, l)), nn, k));
        this.idx.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]);
      }
    }
    // a rounded body (a superellipsoid): centre c, axes ax, ay (horizontal), half sizes h, squareness
    // e (1 a ball, towards 0 a box); k(lx, ly, lz) its colour at a point (each -1..1)
    body(c, ax, ay, h, e, k, rings = 22, segs = 32) {
      const sp = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p), base = this.n;
      // Angles that put vertices both round the rounded edges (even in angle) and along the flat
      // faces (even in position): a squarish body's faces would otherwise get almost none, and the
      // colours painted on them (window bands, posts) smear across the gaps.
      const spread = (n, lo, hi, inv) => {
        const out = [];
        for (let i = 0; i <= n; i++) out.push(lo + ((hi - lo) * i) / n);
        for (let i = 0; i <= n; i++) out.push(inv(-1 + (2 * i) / n));
        return [...new Set(out.map((v) => Math.round(v * 1e5) / 1e5))].filter((v) => v >= lo - 1e-9 && v <= hi + 1e-9).sort((a, b) => a - b);
      };
      // th from an even height: sin th = sign(z) |z|^(1/e)
      const ths = spread(rings, -Math.PI / 2, Math.PI / 2, (z) => Math.asin(Math.sign(z) * Math.pow(Math.abs(z), 1 / e)));
      // ph round the four faces: on each, even along it (tan ph = (y/x)^(1/e)-ish, by quadrant)
      const quarter = spread(Math.max(4, segs / 4), 0, Math.PI / 2, (y) => Math.atan(Math.pow((y + 1) / 2, 1 / e) / Math.max(1e-6, Math.pow(1 - (y + 1) / 2, 1 / e))));
      const phs = [];
      for (let q = 0; q < 4; q++) for (let i = 0; i < quarter.length - 1; i++) phs.push(quarter[i] + (q * Math.PI) / 2);
      rings = ths.length - 1;
      segs = phs.length;
      const L = (th, ph) => [sp(Math.cos(th), e) * sp(Math.cos(ph), e), sp(Math.cos(th), e) * sp(Math.sin(ph), e), sp(Math.sin(th), e)];
      const at = (l) => [c[0] + (ax[0] * l[0] * h[0] + ay[0] * l[1] * h[1]), c[1] + (ax[1] * l[0] * h[0] + ay[1] * l[1] * h[1]), c[2] + l[2] * h[2]];
      for (let i = 0; i <= rings; i++) {
        const th = ths[i];
        for (let j = 0; j < segs; j++) {
          const ph = phs[j], l = L(th, ph);
          // the normal of |x/a|^(2/e) + ... = 1: its gradient
          const g = (v, a) => (Math.sign(v) * Math.pow(Math.abs(v) + 1e-6, 2 / e - 1)) / a;
          const nl = [g(l[0], h[0]), g(l[1], h[1]), g(l[2], h[2])], nm = [ax[0] * nl[0] + ay[0] * nl[1], ax[1] * nl[0] + ay[1] * nl[1], nl[2]], nlen = Math.hypot(...nm) || 1;
          this.vert(w3(at(l)), w3([nm[0] / nlen, nm[1] / nlen, nm[2] / nlen]), k(l[0], l[1], l[2]));
        }
      }
      for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) {
        const a = base + i * segs + j, b = base + i * segs + ((j + 1) % segs), c2 = a + segs, d = b + segs;
        this.idx.push(a, b, c2, b, d, c2);
      }
    }
    build(THREE) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
      g.setIndex(this.idx);
      g.computeBoundingSphere();
      return g;
    }
  }
  CS.Mb = Mb;

  // ---- frames --------------------------------------------------------------------------------
  // a support's frame: t along the line, n across it (to the left), both map-horizontal
  const frame = (p) => ({ t: [p.tx, p.ty, 0], n: [-p.ty, p.tx, 0] });
  const off = (p, t, n, u, v, z) => [p[0] + t[0] * u + n[0] * v, p[1] + t[1] * u + n[1] * v, z];

  // ---- a gondola tower -------------------------------------------------------------------------
  function gondolaTower(m, tw) {
    const { t, n } = frame(tw), c = [tw.x, tw.y], g = tw.ground, top = tw.z, o = tw.o, H = top - g;
    // the footing and its bolted base plate
    m.box([c[0], c[1], g - 0.2], t, n, [1.3, 1.3, 0.55], C.concrete);
    m.tube([[c[0], c[1], g + 0.33], [c[0], c[1], g + 0.39]], () => 0.9, 16, () => C.steelDark);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.39, b = off(c, t, n, Math.cos(a) * 0.75, Math.sin(a) * 0.75, g + 0.39);
      m.rod(b, [b[0], b[1], b[2] + 0.08], 0.03, C.steelDark, 6);
    }
    // the tapered tube, and a flange halfway
    const t0 = g + 0.39, t1 = top - 1.15;
    m.tube([[c[0], c[1], t0], [c[0], c[1], (t0 + t1) / 2], [c[0], c[1], t1]], (f) => 0.52 - 0.16 * f, 20, () => C.steel);
    m.tube([[c[0], c[1], (t0 + t1) / 2 - 0.04], [c[0], c[1], (t0 + t1) / 2 + 0.04]], () => 0.5, 20, () => C.steelDark);
    // the ladder up the downhill side (the -t side), in a cage near the top
    const lad = (u, v, z) => off(c, t, n, u, v, z);
    for (const v of [-0.22, 0.22]) m.rod(lad(-0.62, v, g + 1.2), lad(-0.48, v, t1), 0.025, C.galv, 6);
    for (let z = g + 1.5; z < t1; z += 0.3) {
      const f = (z - g - 1.2) / (t1 - g - 1.2), u = -0.62 + 0.14 * f;
      m.rod(lad(u, -0.22, z), lad(u, 0.22, z), 0.016, C.galv, 5);
    }
    // the crossarm: a box beam across both cables, a cap on the tube
    const za = top - 0.95;
    m.box([c[0], c[1], za], t, n, [0.22, o + 0.9, 0.28], C.steel);
    m.box([c[0], c[1], za - 0.38], t, n, [0.5, 0.5, 0.12], C.steelDark);
    // the catwalk along the arm (the -t side), grating with a railing
    m.box(off(c, t, n, -0.62, 0, za - 0.22), t, n, [0.4, o + 0.9, 0.03], C.grate);
    for (let v = -(o + 0.9); v <= o + 0.95; v += (o + 0.9) / 3) m.rod(off(c, t, n, -1, v, za - 0.2), off(c, t, n, -1, v, za + 0.85), 0.022, C.yellow, 6);
    for (const dz of [0.45, 0.85]) m.rod(off(c, t, n, -1, -(o + 0.9), za + dz), off(c, t, n, -1, o + 0.9, za + dz), 0.022, C.yellow, 6);
    // the sheave trains: wheels under each cable, between side plates, hung off the arm
    for (const sg of [1, -1]) {
      const v = o * sg, wz = top - 0.26, R = 0.22;
      m.box(off(c, t, n, 0, v, za + 0.1), t, n, [0.1, 0.1, (wz - za) / 2 + 0.05], C.steelDark); // the hanger
      for (const pv of [-0.1, 0.1]) m.box(off(c, t, n, 0, v + pv, wz), t, n, [1.75, 0.012, 0.2], C.steel);
      for (let i = 0; i < 6; i++) {
        const u = -1.4 + i * 0.56;
        m.tube([off(c, t, n, u, v - 0.06, wz), off(c, t, n, u, v + 0.06, wz)], () => R, 14, () => C.rubber); // the lined rim
        m.tube([off(c, t, n, u, v - 0.075, wz), off(c, t, n, u, v + 0.075, wz)], () => R * 0.45, 10, () => C.steelDark); // the hub
      }
    }
  }

  // ---- a tram tower ----------------------------------------------------------------------------
  function tramTower(m, tw) {
    const { t, n } = frame(tw), c = [tw.x, tw.y], g = tw.ground, top = tw.z, o = tw.o, H = top - g;
    const bw = Math.max(3, H * 0.16), hw = 1.2, zt = top - 1.1, legs = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
    const at = (su, sv, f) => { const w = bw + (hw - bw) * f; return off(c, t, n, su * w, sv * w, g + (zt - g) * f); };
    for (const [su, sv] of legs) {
      m.box(off(c, t, n, su * bw, sv * bw, g - 0.1), t, n, [0.7, 0.7, 0.45], C.concrete); // a footing
      m.rod(at(su, sv, 0), at(su, sv, 1), 0.17, C.galv, 10);
    }
    // the bracing: in each panel a ring of horizontals and an X on every face
    const panels = Math.max(4, Math.round(H / 5));
    for (let i = 0; i <= panels; i++) {
      const f = i / panels;
      for (let k = 0; k < 4; k++) m.rod(at(...legs[k], f), at(...legs[(k + 1) % 4], f), 0.07, C.galv, 6);
      if (i === panels) break;
      const f2 = (i + 1) / panels;
      for (let k = 0; k < 4; k++) {
        m.rod(at(...legs[k], f), at(...legs[(k + 1) % 4], f2), 0.055, C.galv, 6);
        m.rod(at(...legs[(k + 1) % 4], f), at(...legs[k], f2), 0.055, C.galv, 6);
      }
    }
    // the head: a box girder across both cables, saddles curved along the line under them
    m.box([c[0], c[1], zt + 0.25], t, n, [hw + 0.2, o + 1.4, 0.35], C.steel);
    for (const sg of [1, -1]) {
      const v = o * sg, pts = [];
      for (let i = -6; i <= 6; i++) { const u = i * 0.3; pts.push(off(c, t, n, u, v, top - 0.2 - (u * u) / 14)); }
      for (const dv of [-0.12, 0.12]) m.tube(pts.map((p) => [p[0] + n[0] * dv, p[1] + n[1] * dv, p[2]]), () => 0.07, 6, () => C.steelDark);
      m.box(off(c, t, n, 0, v, zt + 0.75), t, n, [0.4, 0.2, 0.25], C.steelDark);
    }
    // the catwalk round the head, railed
    const cw = hw + 1.1, cv = o + 1.4, zc = zt - 0.15;
    m.box([c[0], c[1], zc], t, n, [cw, cv, 0.03], C.grate);
    const ring = [[cw, cv], [cw, -cv], [-cw, -cv], [-cw, cv]];
    for (let k = 0; k < 4; k++) {
      const [a, b] = [ring[k], ring[(k + 1) % 4]];
      for (const dz of [0.5, 1.0]) m.rod(off(c, t, n, a[0], a[1], zc + dz), off(c, t, n, b[0], b[1], zc + dz), 0.025, C.yellow, 6);
      m.rod(off(c, t, n, a[0], a[1], zc), off(c, t, n, a[0], a[1], zc + 1), 0.025, C.yellow, 6);
    }
  }

  // ---- cabins ----------------------------------------------------------------------------------
  function gondolaCabin(m, cb) {
    const t = [cb.tx, cb.ty, 0], nn = [cb.nx, cb.ny, 0], [cl, cw, ch] = cb.size, c = [cb.x, cb.y, cb.z];
    const body = cb.color, roofK = C.roof;
    // the grip on the cable, and the hanger arm: out from the line, down, and back over the roof
    m.box([c[0], c[1], c[2] - 0.05], t, nn, [0.35, 0.09, 0.12], C.steelDark);
    const zt = c[2] - cb.hang, arm = [[c[0], c[1], c[2] - 0.12]];
    for (let i = 1; i <= 8; i++) {
      const f = i / 8, out = Math.sin(f * Math.PI) * 0.55;
      arm.push([c[0] + nn[0] * out, c[1] + nn[1] * out, c[2] - 0.12 - (c[2] - 0.12 - (zt + 0.05)) * f]);
    }
    m.tube(arm, () => 0.045, 8, () => C.steelDark);
    // the roof cap and the body: a rounded box, windows all round its upper half, corner posts
    m.tube([[c[0], c[1], zt + 0.05], [c[0], c[1], zt - 0.08]], () => 0.32, 14, () => roofK);
    const zc = zt - 0.08 - ch / 2;
    m.body([c[0], c[1], zc], t, nn, [cl / 2, cw / 2, ch / 2], 0.32, (lx, ly, lz) => {
      if (lz > 0.78) return mixc(body, [1, 1, 1], 0.15);
      const corner = Math.abs(lx) > 0.82 && Math.abs(ly) > 0.82, door = Math.abs(lx) < 0.05 && ly > 0; // corner posts; the door's seam
      if (lz > -0.15 && lz < 0.7 && !corner && !door) return C.glass;
      return lz < -0.75 ? mixc(body, [0, 0, 0], 0.35) : body;
    });
  }
  function tramCar(m, cb) {
    const t = [cb.tx, cb.ty, 0], nn = [cb.nx, cb.ny, 0], [cl, cw, ch] = cb.size, c = [cb.x, cb.y, cb.z];
    // the carriage riding the cable: a frame with four wheels on top
    m.box([c[0], c[1], c[2] - 0.35], t, nn, [1.6, 0.18, 0.22], C.steelDark);
    for (const u of [-1.2, -0.4, 0.4, 1.2]) {
      const w = off(c, t, nn, u, 0, c[2] + 0.02);
      m.tube([[w[0] - nn[0] * 0.08, w[1] - nn[1] * 0.08, w[2] - 0.02], [w[0] + nn[0] * 0.08, w[1] + nn[1] * 0.08, w[2] - 0.02]], () => 0.2, 14, () => C.steel);
    }
    // the hanger: an A-frame down to the car's roof
    const zt = c[2] - cb.hang;
    for (const u of [-1.3, 1.3]) m.rod(off(c, t, nn, u * 0.5, 0, c[2] - 0.5), off(c, t, nn, u, 0, zt + 0.1), 0.07, C.steelDark, 8);
    m.rod(off(c, t, nn, -1.3, 0, zt + 0.1), off(c, t, nn, 1.3, 0, zt + 0.1), 0.08, C.steelDark, 8);
    // the car: rounded, a deep window band, a darker skirt and a pale roof
    const zc = zt - ch / 2;
    m.body([c[0], c[1], zc], t, nn, [cl / 2, cw / 2, ch / 2], 0.22, (lx, ly, lz) => {
      if (lz > 0.8) return C.steel;
      const post = Math.abs(lx) < 0.92 && Math.abs((lx * 5 + 5) % 1 - 0.5) > 0.44; // mullions along the sides
      if (lz > -0.1 && lz < 0.66 && !post) return C.glass;
      return lz < -0.7 ? mixc(cb.color, [0, 0, 0], 0.35) : cb.color;
    }, 26, 40);
  }

  // ---- antlers ---------------------------------------------------------------------------------
  // Six shed elk antlers, each built once in its own frame: the burr at the origin, the main beam
  // sweeping out along +x and up, the tines off its upper side. About a metre long.
  const antlerGeos = new Map();
  function antlerGeo(THREE, i) {
    if (antlerGeos.has(i)) return antlerGeos.get(i);
    let seed = 97 + i * 131;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const m = new Mb(), Lb = 0.85 + rnd() * 0.35, bend = 0.35 + rnd() * 0.25, twist = (rnd() - 0.5) * 0.4;
    const beamAt = (f) => { const a = f * bend * Math.PI; return [Math.sin(a) * Lb / (bend * Math.PI) * 1.0, Math.sin(f * 2.4) * twist * Lb * 0.3, (1 - Math.cos(a)) * Lb / (bend * Math.PI) * 0.8]; };
    const shade = (f) => (f < 0.04 ? C.burr : f < 0.5 ? mixc(C.burr, C.beam, (f - 0.04) / 0.46) : mixc(C.beam, C.tip, (f - 0.5) / 0.5));
    const pts = [];
    for (let k = 0; k <= 6; k++) pts.push(beamAt(k / 6));
    m.tube(pts, (f) => 0.036 - 0.024 * f, 5, shade);
    m.tube([[0, 0, -0.01], [0.015, 0, 0.004]], () => 0.05, 8, () => C.burr); // the burr
    // the tines: brow, bez, trez, the long royal, and the fork at the end
    for (const [f, len] of [[0.08, 0.32], [0.16, 0.26], [0.36, 0.28], [0.55, 0.38], [0.84, 0.22]]) {
      const b = beamAt(f), b2 = beamAt(Math.min(1, f + 0.02)), dx = b2[0] - b[0], dz = b2[2] - b[2], l = Math.hypot(dx, dz) || 1;
      // up off the beam (its normal in the x-z plane), leaning forward
      const nx = -dz / l, nz = dx / l, L = len * (0.85 + rnd() * 0.3), side = (rnd() - 0.5) * 0.25;
      const tp = [];
      for (let k = 0; k <= 2; k++) {
        const g = k / 2;
        tp.push([b[0] + (nx * 0.8 + (dx / l) * 0.5) * L * g, b[1] + side * L * g, b[2] + (nz * 0.8 + (dz / l) * 0.5) * L * g + 0.05 * L * g * g]);
      }
      m.tube(tp, (g) => (0.022 - 0.018 * g) * (1 - f * 0.3), 4, (g) => mixc(shade(f), C.tip, g));
    }
    const g = m.build(THREE);
    antlerGeos.set(i, g);
    return g;
  }
  // where the antlers go on one arch: a three matrix for each, into outBins by shape
  function archAntlers(THREE, a) {
    let seed = 0;
    for (let i = 0; i < a.id.length; i++) seed = (seed * 31 + a.id.charCodeAt(i)) % 2147483647;
    seed = seed || 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const { Ri, Ro, spring, W } = a, along = Math.PI * Ro + 2 * spring;
    const pt = (u, v, z) => [a.c[0] + a.u[0] * u + a.v[0] * v, a.c[1] + a.u[1] * u + a.v[1] * v, a.z0 + z];
    const per = Math.round(along * (2 * W + 2 * (Ro - Ri)) * 17); // about 17 to a square metre of the pile's skin: a tangle
    const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p3 = new THREE.Vector3();
    const basis = new THREE.Matrix4();
    for (let i = 0; i < per; i++) {
      const d = rnd() * along, rm = (Ri + Ro) / 2, half = (Ro - Ri) / 2;
      let u, z, nu, nz;
      if (d < spring) [u, z, nu, nz] = [rm, d, 1, 0];
      else if (d > along - spring) [u, z, nu, nz] = [-rm, along - d, -1, 0];
      else { const t = (d - spring) / Ro; [u, z, nu, nz] = [rm * Math.cos(t), spring + rm * Math.sin(t), Math.cos(t), Math.sin(t)]; }
      // a point on the skin: the outside, the underside or one of the two faces; the antler's outward
      // direction there
      const f = rnd();
      let v = (rnd() * 2 - 1) * (W - 0.1), ou = 0, ov = 0, oz = 0;
      if (f < 0.32) { u += nu * half * 0.85; z += nz * half * 0.85; ou = nu; oz = nz; }
      else if (f < 0.5) { u -= nu * half * 0.85; z -= nz * half * 0.85; ou = -nu; oz = -nz; }
      else { const sg = f < 0.75 ? 1 : -1; v = sg * (W - 0.15); ov = sg; const k = (rnd() - 0.5) * 1.7 * half; u += nu * k; z += nz * k; }
      if (z < 0.08) continue;
      // the antler lies along the skin (its beam tangent to the pile, any way round), tipped out a
      // little so the tines stand clear; the burr tucked into the pile
      const out = [a.u[0] * ou + a.v[0] * ov, a.u[1] * ou + a.v[1] * ov, oz];
      const tilt = 0.35 + rnd() * 0.8, spin = rnd() * Math.PI * 2;
      // a frame: x along the skin (spin about the outward normal), z out of it, tipped by `tilt`
      const N = new THREE.Vector3(out[0], out[2], -out[1]).normalize();
      const ref = Math.abs(N.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
      const T1 = new THREE.Vector3().crossVectors(ref, N).normalize(), T2 = new THREE.Vector3().crossVectors(N, T1);
      const X = T1.clone().multiplyScalar(Math.cos(spin)).addScaledVector(T2, Math.sin(spin));
      const Xt = X.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(N, Math.sin(tilt)).normalize();
      const Z = new THREE.Vector3().crossVectors(Xt, new THREE.Vector3().crossVectors(N, Xt)).normalize();
      if (Z.dot(N) < 0) Z.negate();
      const Y = new THREE.Vector3().crossVectors(Z, Xt);
      // the antler's own frame is map-style (x out, y across, z up) and turned into three space by w3
      // when built: map x -> three x, map y -> three -z, map z -> three y
      basis.makeBasis(Xt, Z, Y.negate());
      // (the burr pushed into the pile, the antler sunk a little: only its outer half and tines show)
      const P0 = pt(u, v, z), sc = 1.2 + rnd() * 0.6, sink = 0.12 + rnd() * 0.18;
      p3.set(P0[0] - Xt.x * 0.3 - N.x * sink, P0[2] - Xt.y * 0.3 - N.y * sink, -P0[1] - Xt.z * 0.3 - N.z * sink);
      q.setFromRotationMatrix(basis);
      s.set(sc, sc, sc);
      mtx.compose(p3, q, s);
      outBins[Math.floor(rnd() * 6)].push(mtx.clone());
    }
  }
  let outBins = [[], [], [], [], [], []];

  // ---- materials (drawn inside the close radius, dithered out across its edge band) ----------------
  const matCache = new Map();
  function closeMat(THREE, host, kind, instanced) {
    const key = kind + (instanced ? ':i' : '');
    if (matCache.has(key)) return matCache.get(key);
    const m = kind === 'depth' ? new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })
      : kind === 'bone' ? new THREE.MeshLambertMaterial({ vertexColors: true })
      : new THREE.MeshPhongMaterial({ vertexColors: true, shininess: kind === 'paint' ? 70 : 28, specular: new THREE.Color(kind === 'paint' ? 0x444444 : 0x2a2a2a) });
    const band = (MB.view3d && MB.view3d.CLOSE_BAND) || 10;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uClose = host.U3.uClose;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vCsW;').replace('#include <begin_vertex>', `#include <begin_vertex>
        {
          vec4 cw = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            cw = instanceMatrix * cw;
          #endif
          vCsW = (modelMatrix * cw).xz;
        }`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uClose; varying vec2 vCsW;\nfloat csDither() { return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); }')
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
          {
            float f = uClose.z > 0.0 ? smoothstep(uClose.z - ${band.toFixed(1)}, uClose.z, distance(vCsW, uClose.xy)) : 1.0;
            if (f > 0.0 && csDither() < f) discard;
          }`);
    };
    m.customProgramCacheKey = () => 'closeStruct:' + key;
    matCache.set(key, m);
    return m;
  }

  // ---- the meshes for everything within R of (x, y) ------------------------------------------------
  CS.build = function (THREE, host, x, y, R) {
    const meshes = [];
    const add = (mb, kind) => {
      if (!mb.idx.length) return;
      const mesh = new THREE.Mesh(mb.build(THREE), closeMat(THREE, host, kind));
      mesh.customDepthMaterial = closeMat(THREE, host, 'depth');
      mesh.castShadow = mesh.receiveShadow = true;
      meshes.push(mesh);
    };
    if (host.aerialNear) {
      const near = host.aerialNear(x, y, R), steel = new Mb(), paint = new Mb(), rope = new Mb();
      for (const tw of near.towers) (tw.kind === 'gondola' ? gondolaTower : tramTower)(steel, tw);
      for (const cb of near.cabins) (cb.kind === 'gondola' ? gondolaCabin : tramCar)(paint, cb);
      for (const cbl of near.cables) {
        const pts = cbl.pts.filter((q) => Math.hypot(q[0] - x, q[1] - y) < R + 20);
        // (a span's points near the camera, kept whole between: at least two to draw)
        if (pts.length >= 2) rope.tube(pts, () => (cbl.kind === 'gondola' ? 0.03 : 0.045), 6, () => C.rope, false);
      }
      add(steel, 'steel');
      add(paint, 'paint');
      add(rope, 'steel');
    }
    if (host.archesNear) {
      const arches = host.archesNear(x, y, R);
      if (arches.length) {
        outBins = [[], [], [], [], [], []];
        for (const a of arches) archAntlers(THREE, a);
        outBins.forEach((list, i) => {
          if (!list.length) return;
          const im = new THREE.InstancedMesh(antlerGeo(THREE, i), closeMat(THREE, host, 'bone', true), list.length);
          list.forEach((mx, j) => im.setMatrixAt(j, mx));
          im.instanceMatrix.needsUpdate = true;
          im.customDepthMaterial = closeMat(THREE, host, 'depth', true);
          im.castShadow = im.receiveShadow = true;
          im.computeBoundingSphere();
          meshes.push(im);
        });
      }
    }
    return meshes;
  };
})();
