// Close-up props (CLOSE_DETAIL_PLAN.md, the second close pass): whole models drawn near the camera in
// place of the middle level's boxes. The middle level draws these pieces into geometries whose
// corners carry each piece's anchor (view3d.js foldGeo, the rail build's anchored geometry), so they
// fold away inside the close radius and these take their place, dithering in across the edge band
// (js/closeup.js) the way the trees do:
//   - vending machines: a cabinet with rounded edges, the door's seam and lock, a lit display of cans
//     and bottles on three shelves with price strips and buttons, the header sign, coin and note
//     slots, the card reader, the small display, the return lever and cup, the drop with its flap,
//     side ad panels, vents, feet; the can bin beside them with its ribs, lid and hole;
//   - outdoor air conditioners: the casing, the round fan grille with the fan behind it, the
//     condenser fins down the side, the valve cover and the insulated pipes to the wall, the feet;
//   - level crossings (Japanese and American): round posts with the striped foot on a footing,
//     clamp bands, the X boards with their borders, lamp heads with hoods and ringed lenses back to
//     back, the direction arrows, the bell, the cabinet; the gate machine with its shaft, the striped
//     tapering arm, the counterweight and tip lamp; the advance sign with its symbol and U-bolts.
// MB.closeProps.build(THREE, host, x, y, R) returns one BufferGeometry (vertex colours) or null;
// MB.closeProps.stats says what the last build drew.
(function () {
  const MB = window.MB;
  const CP = (MB.closeProps = {});
  const lin = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255].map((v) => Math.pow(v, 2.2));
  const shade = (k, f) => [Math.min(1, k[0] * f), Math.min(1, k[1] * f), Math.min(1, k[2] * f)];
  const hash = (a, b, s) => {
    const v = Math.sin(a * 12.9898 + b * 78.233 + s * 37.719) * 43758.5453;
    return v - Math.floor(v);
  };
  const add = (a, b, f = 1) => [a[0] + b[0] * f, a[1] + b[1] * f, a[2] + b[2] * f];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const UP = [0, 0, 1];

  // ---- a mesh: triangles with a normal and a colour per corner, in map space ([x, y, z up]) -----
  class Mesh {
    // grain: while set, [x, y, z] the way the wood's fibre runs times how strongly it shows (map
    // axes); every triangle laid meanwhile carries it, and closeup.js draws the fibre (wood())
    constructor() { this.pos = []; this.nrm = []; this.col = []; this.grn = []; this.grain = null; }
    // one triangle, wound to face along n; na, nb, nc: optional normals per corner (smooth shapes)
    // (kb, kc: optional colours for the other two corners, k being the first's)
    tri(a, b, c, n, k, na, nb, nc, kb = k, kc = k) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      if ((uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] < 0) { [b, c] = [c, b]; [nb, nc] = [nc, nb]; [kb, kc] = [kc, kb]; }
      for (const p of [a, b, c]) this.pos.push(p[0], p[2], -p[1]);
      for (const q of [na || n, nb || n, nc || n]) this.nrm.push(q[0], q[2], -q[1]);
      for (const q of [k, kb, kc]) this.col.push(q[0], q[1], q[2]);
      const gr = this.grain;
      for (let i = 0; i < 3; i++) if (gr) this.grn.push(gr[0], gr[2], -gr[1]); else this.grn.push(0, 0, 0);
    }
    quad(a, b, c, d, n, k) { this.tri(a, b, c, n, k); this.tri(a, c, d, n, k); }
    get count() { return this.pos.length / 9; }
  }

  // wood: what fn lays is wood, its fibre running along axis (s: how strongly it shows, 1 by default)
  const wood = (m, axis, fn, s = 1) => { const was = m.grain; m.grain = unit(axis).map((x) => x * s); fn(); m.grain = was; };
  // ---- shapes ------------------------------------------------------------------------------------
  // A box with chamfered edges: centre c, unit axes e1..e3 with half sizes h1..h3, the edges cut by r
  // (r 0: a plain box). Every face, edge strip and corner, so it reads rounded in light.
  function rbox(m, c, e1, h1, e2, h2, e3, h3, r, k) {
    if (k === undefined && Array.isArray(r)) { k = r; r = 0; }
    r = Math.min(r, h1 * 0.9, h2 * 0.9, h3 * 0.9);
    const E = [e1, e2, e3], H = [h1, h2, h3];
    const P = (s) => add(add(add(c, e1, s[0]), e2, s[1]), e3, s[2]);
    // the main faces, inset by r on their other two axes
    for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) {
      const u = (ax + 1) % 3, v = (ax + 2) % 3, q = [0, 0, 0];
      q[ax] = sg * H[ax];
      const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const s = q.slice(); s[u] = a * (H[u] - r); s[v] = b * (H[v] - r); return P(s); });
      const f = ax === 2 ? (sg > 0 ? 1.04 : 0.8) : ax === 0 ? 0.94 : sg > 0 ? 1 : 0.9;
      m.quad(pts[0], pts[1], pts[2], pts[3], E[ax].map((x) => x * sg), shade(k, f));
    }
    if (r <= 1e-4) return;
    // the edge strips: along axis ax, at the corner of the two others
    for (let ax = 0; ax < 3; ax++) {
      const u = (ax + 1) % 3, v = (ax + 2) % 3;
      for (const su of [-1, 1]) for (const sv of [-1, 1]) {
        const s0 = [0, 0, 0], s1 = [0, 0, 0], s2 = [0, 0, 0], s3 = [0, 0, 0];
        s0[ax] = -(H[ax] - r); s1[ax] = H[ax] - r; s2[ax] = H[ax] - r; s3[ax] = -(H[ax] - r);
        s0[u] = s1[u] = su * H[u]; s0[v] = s1[v] = sv * (H[v] - r);
        s2[u] = s3[u] = su * (H[u] - r); s2[v] = s3[v] = sv * H[v];
        const n = unit(add(E[u].map((x) => x * su), E[v].map((x) => x * sv)));
        m.quad(P(s0), P(s1), P(s2), P(s3), n, shade(k, 0.97));
      }
    }
    // the corners
    for (const a of [-1, 1]) for (const b of [-1, 1]) for (const d of [-1, 1]) {
      const n = unit(add(add(e1.map((x) => x * a), e2.map((x) => x * b)), e3.map((x) => x * d)));
      m.tri(P([a * H[0], b * (H[1] - r), d * (H[2] - r)]), P([a * (H[0] - r), b * H[1], d * (H[2] - r)]), P([a * (H[0] - r), b * (H[1] - r), d * H[2]]), n, shade(k, 0.97));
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
  // end]). a0..a1: only part of the way round (a hood).
  function revolve(m, c, ax, prof, n, k, caps = [true, true], a0 = 0, a1 = Math.PI * 2) {
    ax = unit(ax);
    const [u, v] = basis(ax), full = a1 - a0 > 6.28;
    const ring = (s, r, a) => add(add(c, ax, s), add(u.map((x) => x * Math.cos(a) * r), v.map((x) => x * Math.sin(a) * r)));
    const rad = (a) => add(u.map((x) => x * Math.cos(a)), v.map((x) => x * Math.sin(a)));
    for (let j = 0; j + 1 < prof.length; j++) {
      const [sa, ra] = prof[j], [sb, rb] = prof[j + 1];
      if (ra < 1e-4 && rb < 1e-4) continue;
      const sl = (ra - rb) / Math.max(1e-5, Math.hypot(sb - sa, ra - rb));
      for (let i = 0; i < n; i++) {
        const t0 = a0 + ((a1 - a0) * i) / n, t1 = a0 + ((a1 - a0) * (i + 1)) / n;
        const n0 = unit(add(rad(t0), ax.map((x) => x * sl))), n1 = unit(add(rad(t1), ax.map((x) => x * sl))), nm = unit(add(n0, n1));
        const A = ring(sa, ra, t0), B = ring(sa, ra, t1), C = ring(sb, rb, t1), D = ring(sb, rb, t0);
        m.tri(A, B, C, nm, k, n0, n1, n1);
        m.tri(A, C, D, nm, k, n0, n1, n0);
      }
    }
    if (!full) return;
    const cap = (s, r, dir) => {
      if (r < 1e-4) return;
      const o = add(c, ax, s), nn = ax.map((x) => x * dir);
      for (let i = 0; i < n; i++) m.tri(o, ring(s, r, a0 + ((a1 - a0) * i) / n), ring(s, r, a0 + ((a1 - a0) * (i + 1)) / n), nn, shade(k, dir > 0 ? 1.05 : 0.85));
    };
    if (caps[0]) cap(prof[0][0], prof[0][1], -1);
    if (caps[1]) cap(prof[prof.length - 1][0], prof[prof.length - 1][1], 1);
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
  // a triangle prism (an arrow head): corners in the plane of a frame, thickness along nrm
  function prism(m, pts, nrm, d, k) {
    const f = pts.map((p) => add(p, nrm, d)), b = pts;
    m.tri(f[0], f[1], f[2], nrm, k);
    m.tri(b[0], b[2], b[1], nrm.map((x) => -x), shade(k, 0.7));
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3, e = sub(b[j], b[i]), n = unit(cross(e, nrm));
      const mid = add(b[i], e, 0.5), ctr = [(b[0][0] + b[1][0] + b[2][0]) / 3, (b[0][1] + b[1][1] + b[2][1]) / 3, (b[0][2] + b[1][2] + b[2][2]) / 3];
      const out = (n[0] * (mid[0] - ctr[0]) + n[1] * (mid[1] - ctr[1]) + n[2] * (mid[2] - ctr[2])) < 0 ? n.map((x) => -x) : n;
      m.quad(b[i], b[j], f[j], f[i], out, shade(k, 0.9));
    }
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

  // ---- vending machines ---------------------------------------------------------------------------
  // o: {x, y (the front face's middle), z (the ground), t, n, col, i}; the cabinet runs back 0.76 m
  // into the wall side, 1.0 m wide, 1.83 m high (view3d vendingMachines)
  const DRINK = [0xc83a32, 0x2f5fa8, 0xe3a91c, 0xf0eee8, 0x3a8a4a, 0x2a2c30, 0xe8742a, 0x8a5ad8, 0x6ab0d8, 0xb83a6a].map(lin);
  const ALU = lin(0xb8bcc0), DARK = lin(0x1a1b1d), STEEL = lin(0x8a8e92), WHITE = lin(0xf4f2ea);
  function vending(m, o) {
    const F = frame([o.x, o.y, o.z], o.t, o.n).use(m), { P, T, N, box } = F, body = o.col, s = (o.i || 0) * 7.3 + o.x * 0.37;
    const pale = shade(body, 1.12), trim = shade(body, 0.72);
    // the cabinet behind the display, and the door's shell round the display's opening in front
    box(0, -0.46, 0.93, 0.5, 0.3, 0.88, 0.03, body);
    const z0 = 0.98, z1 = 1.62, ul = -0.44, ur = 0.3;
    box(0, -0.074, 0.52, 0.5, 0.086, 0.43, 0.012, pale); // under the display
    box(0, -0.074, 1.72, 0.5, 0.086, 0.09, 0.012, pale); // over it
    box((ul - 0.5) / 2, -0.074, (z0 + z1) / 2 + 0.005, (ul + 0.5) / 2, 0.086, (z1 - z0) / 2 + 0.035, 0.006, pale); // the hinge stile
    box((ur + 0.5) / 2, -0.074, (z0 + z1) / 2 + 0.005, (0.5 - ur) / 2, 0.086, (z1 - z0) / 2 + 0.035, 0.006, pale); // the money stile
    box(0, -0.39, 0.045, 0.47, 0.34, 0.045, 0.01, DARK); // the plinth, set in
    for (const a of [-0.42, 0.42]) for (const b of [-0.12, -0.68]) tube(m, P(a, b, 0), P(a, b, 0.05), 0.025, 8, STEEL); // the feet
    box(0, -0.4, 1.83, 0.51, 0.37, 0.025, 0.012, trim); // the cap over the top
    for (let j = 0; j < 7; j++) box(-0.3 + j * 0.1, -0.4, 1.86, 0.035, 0.3, 0.006, 0.003, DARK); // vent slots on top
    for (const sd of [-1, 1]) box(sd * 0.5, 0.008, 0.98, 0.004, 0.006, 0.8, 0, shade(body, 0.6)); // the door's seams up its edges
    box(0, 0.006, 0.155, 0.48, 0.006, 0.004, 0, DARK); // and under it
    tube(m, P(0.46, 0.012, 1.1), P(0.46, 0.035, 1.1), 0.022, 10, STEEL); // the lock
    disc(m, P(0.46, 0.036, 1.1), N, 0.012, 8, DARK);
    for (const z of [0.35, 1.55]) box(-0.505, 0.0, z, 0.008, 0.014, 0.05, 0.004, STEEL); // hinges
    // the header: a lit sign band over the display, the maker's colour stripe under it
    box(0, 0.016, 1.72, 0.45, 0.008, 0.07, 0.01, WHITE);
    box(0, 0.02, 1.665, 0.45, 0.006, 0.012, 0, body);
    for (let j = 0; j < 4; j++) box(-0.3 + j * 0.2, 0.022, 1.725, 0.06, 0.004, 0.025, 0, DRINK[(j + Math.floor(Math.abs(s))) % DRINK.length]); // the sign's lettering
    // the display: a dark bezel round a lit, recessed back panel
    box((ul + ur) / 2, 0.016, z1 + 0.012, (ur - ul) / 2 + 0.02, 0.012, 0.012, 0.005, DARK);
    box((ul + ur) / 2, 0.016, z0 - 0.012, (ur - ul) / 2 + 0.02, 0.012, 0.012, 0.005, DARK);
    for (const u of [ul - 0.01, ur + 0.01]) box(u, 0.016, (z0 + z1) / 2, 0.012, 0.012, (z1 - z0) / 2, 0.005, DARK);
    box((ul + ur) / 2, -0.15, (z0 + z1) / 2, (ur - ul) / 2, 0.006, (z1 - z0) / 2, 0, lin(0xf6f4e8)); // the lit back panel
    box((ul + ur) / 2, -0.08, z1 - 0.01, (ur - ul) / 2, 0.07, 0.01, 0, lin(0xfffbe8)); // the lamp along its top
    const per = 8, cw = (ur - ul) / per;
    for (let row = 0; row < 3; row++) {
      const zs = z0 + 0.02 + row * 0.205;
      box((ul + ur) / 2, -0.075, zs, (ur - ul) / 2, 0.075, 0.006, 0.002, lin(0xe8e8e4)); // the shelf
      box((ul + ur) / 2, 0.008, zs - 0.018, (ur - ul) / 2, 0.004, 0.016, 0, WHITE); // its price strip
      for (let j = 0; j < per; j++) {
        const u = ul + (j + 0.5) * cw, h = hash(s + j, row, 3), kk = DRINK[Math.floor(hash(s, row * 9 + j, 1) * DRINK.length)];
        const c = P(u, -0.07, zs + 0.006);
        if (h < 0.55) {
          // a can: a coloured band between the silver ends, the lid's rim
          revolve(m, c, UP, [[0, 0.026], [0.008, 0.03], [0.012, 0.031], [0.108, 0.031], [0.116, 0.027], [0.12, 0.026]], 10, ALU, [false, true]);
          revolve(m, add(c, UP, 0.016), UP, [[0, 0.0315], [0.088, 0.0315]], 10, kk, [false, false]);
        } else {
          // a bottle: the body with its label, the shoulder, the neck and the cap
          const clear = h < 0.8 ? lin(0xc8d8e0) : shade(kk, 1.1);
          revolve(m, c, UP, [[0, 0.028], [0.006, 0.033], [0.11, 0.033], [0.135, 0.022], [0.15, 0.012], [0.165, 0.012]], 10, clear, [false, false]);
          revolve(m, add(c, UP, 0.035), UP, [[0, 0.0335], [0.05, 0.0335]], 10, kk, [false, false]);
          revolve(m, add(c, UP, 0.165), UP, [[0, 0.0135], [0.02, 0.0135]], 8, j % 2 ? WHITE : kk, [false, true]);
        }
        box(u, 0.012, zs - 0.026, 0.012, 0.004, 0.004, 0, lin(0xd04030)); // its price in red figures
        box(u, 0.012, zs - 0.009, 0.016, 0.006, 0.006, 0.003, (j + row) % 4 ? lin(0x3a8ad8) : lin(0xf0d040)); // its button
      }
    }
    // the money side: the small display, coin and note slots, the card pad, the return lever and cup
    const um = 0.39;
    box(um, 0.016, 1.42, 0.07, 0.01, 0.035, 0.005, lin(0x1e2a24)); // the display
    box(um, 0.022, 1.42, 0.05, 0.004, 0.012, 0, lin(0x6af08a)); // its figures
    box(um, 0.016, 1.27, 0.06, 0.014, 0.05, 0.01, STEEL); // the coin bezel
    box(um, 0.031, 1.285, 0.004, 0.004, 0.022, 0, DARK); // the coin slot
    box(um, 0.016, 1.14, 0.07, 0.014, 0.04, 0.01, STEEL); // the note bezel
    box(um, 0.031, 1.15, 0.045, 0.004, 0.003, 0, DARK); // the note slot
    box(um + 0.055, 0.031, 1.15, 0.006, 0.004, 0.006, 0, lin(0x40d060)); // its lamp
    box(um, 0.016, 1.0, 0.065, 0.01, 0.055, 0.008, lin(0x3a3c40)); // the card pad
    ring(m, P(um, 0.028, 1.0), N, 0.03, 0.004, 10, lin(0xe8e8e4)); // its symbol
    tube(m, P(um, 0.02, 0.86), P(um, 0.07, 0.86), 0.022, 10, lin(0xc8ccd0)); // the return lever
    box(um, 0.016, 0.7, 0.06, 0.012, 0.045, 0.01, STEEL); // the change cup's surround
    box(um, 0.02, 0.7, 0.045, 0.012, 0.032, 0.006, DARK); // the cup
    // the drop: a dark mouth with its flap, a bezel round it, the handle bar over it
    box(-0.06, 0.016, 0.33, 0.36, 0.016, 0.13, 0.015, lin(0x3a3c40));
    box(-0.06, 0.02, 0.33, 0.33, 0.016, 0.105, 0.01, DARK);
    rbox(m, P(-0.06, 0.03, 0.34), T, 0.32, unit([N[0], N[1], 0.25]), 0.006, unit([-N[0] * 0.25, -N[1] * 0.25, 1]), 0.095, 0.004, lin(0x4a4e54)); // the flap, leaning in
    tube(m, P(-0.36, 0.05, 0.49), P(0.24, 0.05, 0.49), 0.012, 8, STEEL); // the handle bar
    for (const u of [-0.36, 0.24]) tube(m, P(u, 0.015, 0.49), P(u, 0.05, 0.49), 0.01, 6, STEEL);
    // a kick plate, and the side panels' printed band and the vents near the floor
    box(0, 0.012, 0.11, 0.47, 0.006, 0.04, 0.004, STEEL);
    for (const sd of [-1, 1]) {
      box(sd * 0.506, -0.4, 1.05, 0.006, 0.3, 0.55, 0.004, shade(body, 0.92)); // the side's printed panel
      box(sd * 0.51, -0.4, 1.3, 0.004, 0.3, 0.06, 0, DRINK[Math.floor(hash(s, sd, 5) * DRINK.length)]); // its band
      for (let j = 0; j < 6; j++) box(sd * 0.506, -0.55 + j * 0.06, 0.3, 0.004, 0.018, 0.09, 0, DARK); // vents
    }
  }
  // the can bin beside the machines (view3d: a 0.22 m drum, 0.8 m high): ribs, a domed lid with its
  // hole and rim, a printed label
  function canBin(m, o) {
    const blue = lin(0x2f5fa8), grey = lin(0x6a6e72), c = [o.x, o.y, o.z], n = [o.n[0], o.n[1], 0];
    revolve(m, c, UP, [[0, 0.19], [0.03, 0.2], [0.05, 0.205], [0.62, 0.22], [0.64, 0.225]], 14, blue, [false, false]); // the body
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2, r = [Math.cos(a), Math.sin(a), 0];
      tube(m, add(c, add(r.map((x) => x * 0.205), UP.map((x) => x * 0.06))), add(c, add(r.map((x) => x * 0.222), UP.map((x) => x * 0.6))), 0.012, 4, shade(blue, 0.85));
    }
    revolve(m, add(c, UP, 0.62), UP, [[0, 0.235], [0.03, 0.235], [0.04, 0.22], [0.12, 0.16], [0.17, 0.08], [0.18, 0.001]], 14, grey, [true, false]); // the lid
    disc(m, add(c, UP, 0.745), unit([n[0] * 0.6, n[1] * 0.6, 1]), 0.065, 12, DARK); // its can hole
    ring(m, add(c, UP, 0.745), unit([n[0] * 0.6, n[1] * 0.6, 1]), 0.07, 0.008, 12, shade(grey, 1.2));
    rbox(m, add(add(c, n, 0.215), UP, 0.36), [-n[1], n[0], 0], 0.1, n, 0.008, UP, 0.12, 0.004, WHITE); // the label
    rbox(m, add(add(c, n, 0.222), UP, 0.4), [-n[1], n[0], 0], 0.07, n, 0.004, UP, 0.03, blue); // its can sign
  }

  // ---- outdoor air conditioners ------------------------------------------------------------------
  // o: {x, y (the unit's middle, 0.15 m out from the wall), z (its base), t, n, col}: 0.8 x 0.3 x 0.6
  function ac(m, o) {
    const F = frame([o.x, o.y, o.z], o.t, o.n).use(m), { P, T, N, box } = F, k = o.col, dark = lin(0x2a2c2e), grey = lin(0x6a6e72);
    box(0, 0, 0.3, 0.4, 0.15, 0.3, 0.018, k); // the casing
    box(0, -0.02, 0.012, 0.36, 0.12, 0.012, 0.004, grey); // the base pan
    for (const u of [-0.3, 0.3]) box(u, 0, -0.01, 0.03, 0.16, 0.012, 0.004, dark); // the feet
    // the fan grille: a dark mouth, the fan's hub and blades, rings and spokes over it
    const fc = P(-0.08, 0.15, 0.3);
    disc(m, add(fc, N, -0.03), N, 0.215, 20, lin(0x1c1d1f));
    revolve(m, add(fc, N, -0.03), N, [[0, 0.215], [0.03, 0.225]], 20, shade(k, 0.85), [false, false]); // the bell mouth
    tube(m, add(fc, N, -0.03), add(fc, N, -0.005), 0.04, 10, grey); // the hub
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + (o.s || 0), r = add(T.map((x) => x * Math.cos(a)), UP.map((x) => x * Math.sin(a))), q = cross(N, r);
      rbox(m, add(add(fc, N, -0.018), r, 0.12), r, 0.08, unit(add(q, N.map((x) => x * 0.5))), 0.05, unit(cross(r, add(q, N.map((x) => x * 0.5)))), 0.004, 0.002, lin(0x8a8e92)); // a blade
    }
    for (const R of [0.06, 0.1, 0.14, 0.18, 0.21]) ring(m, add(fc, N, 0.004), N, R, 0.004, 20, shade(k, 0.7));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4, r = add(T.map((x) => x * Math.cos(a)), UP.map((x) => x * Math.sin(a)));
      tube(m, add(add(fc, N, 0.004), r, 0.03), add(add(fc, N, 0.004), r, 0.215), 0.004, 4, shade(k, 0.7));
    }
    box(0.27, 0.152, 0.52, 0.06, 0.003, 0.018, 0.002, lin(0xc8ccd0)); // the maker's plate
    // the condenser fins down the left end, the valve cover and the pipes out of the right end
    for (let j = 0; j < 14; j++) box(-0.402, -0.12 + j * 0.018, 0.3, 0.004, 0.003, 0.26, 0, lin(0x8a8e8e));
    box(0.405, -0.02, 0.22, 0.008, 0.09, 0.12, 0.004, shade(k, 0.95)); // the valve cover
    for (let j = 0; j < 5; j++) box(0.405, 0.08, 0.38 + j * 0.04, 0.006, 0.05, 0.006, 0, dark); // louvres over it
    const p0 = P(0.42, -0.05, 0.16), p1 = P(0.52, -0.05, 0.16), p2 = P(0.52, -0.12, 0.16), p3 = P(0.52, -0.12, 0.6);
    for (const [a, b] of [[p0, p1], [p1, p2], [p2, p3]]) tube(m, a, b, 0.035, 8, lin(0xe8e4d8)); // the taped pipes
    for (const z of [0.3, 0.45]) ring(m, P(0.52, -0.12, z), UP, 0.038, 0.004, 8, lin(0xd0ccc0)); // the tape's wraps
  }

  // ---- level crossings ----------------------------------------------------------------------------
  // rail.js crossingLayout: posts {x, y, face}, arms {x, y, dir, length}, signs {x, y, face}. The
  // Japanese post: a grey pipe on a footing, its foot banded yellow and black, a cabinet, the
  // direction arrows, two lamp heads each way under hoods, the X, the bell; the American one white
  // with the crossbuck, a crossarm of lamps and a bell on top.
  function lampHead(m, c, f, k, hoodK) {
    // a lamp head facing f: the housing, the lens with its rings, the hood over its top half
    revolve(m, c, f, [[-0.12, 0.11], [-0.03, 0.125], [0, 0.125]], 14, hoodK, [true, false]);
    disc(m, add(c, f, 0.002), f, 0.105, 16, k);
    for (const R of [0.03, 0.06, 0.088]) ring(m, add(c, f, 0.004), f, R, 0.004, 14, shade(k, R === 0.03 ? 1.4 : 0.75));
    ring(m, add(c, f, 0.004), f, 0.11, 0.008, 16, hoodK); // the rim
    revolve(m, add(c, f, 0.0), f, [[0, 0.135], [0.2, 0.135]], 10, hoodK, [false, false], Math.PI, Math.PI * 2); // the hood (the upper half: the basis's v points down)
  }
  function crossingPost(m, pt, g, jp) {
    const f = [pt.face[0], pt.face[1], 0], hx = [-pt.face[1], pt.face[0], 0];
    const P = (u, o, z) => [pt.x + hx[0] * u + f[0] * o, pt.y + hx[1] * u + f[1] * o, g + z];
    const blk = lin(0x1b1c1e), yel = lin(0xe5bd1c), red = lin(0xd42a1f), wht = lin(0xf0efea), grey = lin(0x8e9296), conc = lin(0xa8a8a2);
    const top = jp ? 3.6 : 3.7, pole = jp ? grey : wht;
    rbox(m, P(0, 0, 0.06), hx, 0.22, f, 0.22, UP, 0.08, 0.02, conc); // the footing
    revolve(m, P(0, 0, 0.12), UP, [[0, 0.1], [0.04, 0.1], [0.06, 0.075]], 12, shade(grey, 0.8), [false, true]); // the base flange
    tube(m, P(0, 0, 0.12), P(0, 0, top), 0.07, 14, pole);
    revolve(m, P(0, 0, top), UP, [[0, 0.075], [0.03, 0.075], [0.05, 0.04], [0.06, 0.001]], 12, pole, [false, false]); // the cap
    if (jp) for (let k = 0; k < 6; k++) tube(m, P(0, 0, 0.14 + k * 0.2), P(0, 0, 0.14 + (k + 1) * 0.2), 0.076, 14, k % 2 ? blk : yel, 0.076, [false, false]); // the striped foot
    else for (let k = 0; k < 4; k++) tube(m, P(0, 0, 0.14 + k * 0.2), P(0, 0, 0.34 + k * 0.2), 0.074, 14, k % 2 ? wht : lin(0x2a2c2e), 0.074, [false, false]);
    // the cabinet on the post, its door and hinges, the conduit down to the footing
    rbox(m, P(0, -0.14, 1.75), hx, 0.16, f, 0.07, UP, 0.24, 0.015, jp ? lin(0x9aa0a4) : lin(0xb8bcc0));
    rbox(m, P(0, -0.215, 1.75), hx, 0.13, f, 0.006, UP, 0.2, 0.004, jp ? lin(0x8a9094) : lin(0xa8acb0));
    tube(m, P(0.1, -0.226, 1.72), P(0.1, -0.226, 1.78), 0.008, 6, blk); // its latch
    tube(m, P(0, -0.1, 1.5), P(0, -0.1, 0.14), 0.02, 8, lin(0x6a6e72)); // the conduit
    for (const z of [0.5, 1.0, 1.45, 2.3, 2.95]) ring(m, P(0, 0, z), UP, 0.074, 0.008, 12, shade(pole, 0.75)); // clamp bands
    // the lamp heads back to back on their board
    const lz = jp ? 2.55 : 2.45, lu = jp ? 0.3 : 0.39;
    for (const s of [1, -1]) {
      const fn = f.map((x) => x * s);
      rbox(m, P(0, s * 0.06, lz), hx, jp ? 0.5 : 0.62, f, 0.02, UP, 0.2, 0.012, blk); // the board
      for (const u of [-lu, lu]) lampHead(m, P(u, s * 0.2, lz), fn, red, blk);
      if (!jp) tube(m, P(-0.62, s * 0.04, lz), P(0.62, s * 0.04, lz), 0.03, 8, wht); // the crossarm
    }
    if (jp) {
      // the direction arrows' box, both ways
      rbox(m, P(0, 0, 2.05), hx, 0.3, f, 0.1, UP, 0.12, 0.015, blk);
      for (const s of [1, -1]) {
        const o = s * 0.102, fn = f.map((x) => x * s);
        for (const sd of [-1, 1]) prism(m, [P(sd * 0.24, o, 2.05), P(sd * 0.1, o, 2.13), P(sd * 0.1, o, 1.97)], fn, 0.006, yel);
        rbox(m, P(0, o, 2.05), hx, 0.06, f, 0.004, UP, 0.03, yel);
      }
    }
    // the X: two boards crossed, each a black border round the face, bolted at the middle
    const xz = jp ? 3.15 : 3.3, xr = jp ? 0.52 : 0.62, xw = jp ? 0.11 : 0.12;
    for (const sg of [1, -1]) {
      const ax = unit([hx[0], hx[1], sg]), up2 = cross(f, ax);
      rbox(m, P(0, 0.12, xz), ax, xr, f, 0.018, up2, xw, 0.012, blk);
      rbox(m, P(0, 0.14, xz), ax, xr - 0.035, f, 0.006, up2, xw - 0.03, 0.004, jp ? yel : wht);
      rbox(m, P(0, 0.12 - 0.03, xz), ax, xr - 0.02, f, 0.012, up2, xw - 0.01, 0.006, lin(0x6a6e72)); // its back, grey
      if (!jp) for (let j = -3; j <= 3; j++) if (j) rbox(m, add(P(0, 0.148, xz), ax, j * 0.13), ax, 0.035, f, 0.003, up2, 0.03, 0.002, blk); // its lettering
    }
    tube(m, P(0, 0.15, xz), P(0, 0.17, xz), 0.04, 10, shade(blk, 1.6)); // the centre bolt plate
    tube(m, P(0, 0.06, xz), P(0, 0.15, xz), 0.03, 8, grey); // its arm back to the post
    // the bell (jp: an electronic bell's dome; us: a gong bell on top)
    if (jp) {
      revolve(m, P(0, 0, top + 0.07), UP, [[0, 0.06], [0.05, 0.12], [0.11, 0.12], [0.17, 0.08], [0.2, 0.001]], 14, blk, [true, false]);
      for (let j = 0; j < 4; j++) box3(m, P(0, 0, top + 0.18), j);
    } else {
      revolve(m, P(0, 0, top + 0.05), UP, [[0, 0.04], [0.06, 0.04]], 8, lin(0x2a2c2e), [false, false]);
      revolve(m, P(0, 0, top + 0.11), UP, [[0, 0.17], [0.05, 0.16], [0.13, 0.08], [0.16, 0.001]], 16, lin(0x2a2c2e), [true, false]);
    }
  }
  // the bell's grille slots (four round it)
  function box3(m, c, j) {
    const a = (j / 4) * Math.PI * 2, r = [Math.cos(a), Math.sin(a), 0];
    rbox(m, add(c, r, 0.118), [-r[1], r[0], 0], 0.04, r, 0.004, UP, 0.008, 0, lin(0x3a3c3e));
  }
  function crossingArm(m, a, g, jp) {
    const d = [a.dir[0], a.dir[1], 0], s = [-a.dir[1], a.dir[0], 0], blk = lin(0x1b1c1e), yel = lin(0xe5bd1c), red = lin(0xd42a1f), wht = lin(0xf0efea);
    const P = (u, o, z) => [a.x + s[0] * u + d[0] * o, a.y + s[1] * u + d[1] * o, g + z];
    const body = jp ? blk : lin(0x9aa0a4);
    rbox(m, P(0, 0, 0.06), s, 0.3, d, 0.36, UP, 0.07, 0.02, lin(0xa8a8a2)); // the footing
    rbox(m, P(0, 0, 0.56), s, 0.22, d, 0.28, UP, 0.46, 0.03, body); // the machine housing
    revolve(m, P(0, 0, 1.02), UP, [[0, 0.24], [0.04, 0.2], [0.08, 0.001]], 4, body, [false, false]); // its lid
    if (jp) for (const z of [0.68, 0.76]) rbox(m, P(0, 0, z), s, 0.224, d, 0.284, UP, 0.03, 0.01, z < 0.7 ? yel : blk);
    rbox(m, P(-0.224, 0, 0.45), s, 0.004, d, 0.2, UP, 0.28, 0.004, shade(body, 0.85)); // its door
    tube(m, P(-0.23, 0.15, 0.45), P(-0.23, 0.15, 0.5), 0.008, 6, lin(0x8a8e92)); // the door's lock
    // the shaft out of the side, the hub, the counterweight arm and weight
    tube(m, P(0.2, 0, 1.1), P(0.36, 0, 1.1), 0.05, 12, lin(0x5a5e62));
    rbox(m, P(0.38, 0, 1.1), s, 0.03, d, 0.12, UP, 0.12, 0.01, lin(0x3a3c3e));
    tube(m, P(0.38, 0, 1.1), P(0.38, -0.45, 0.95), 0.03, 8, lin(0x3a3c3e));
    rbox(m, P(0.38, -0.5, 0.92), s, 0.06, d, 0.12, UP, 0.12, 0.02, jp ? yel : lin(0x5a5e62));
    // the arm, standing up from the hub: tapering, banded, a lamp on top
    const L = a.length, n = Math.max(3, Math.round(L / 0.45));
    for (let k = 0; k < n; k++) {
      const z0 = 1.1 + (L * k) / n, z1 = 1.1 + (L * (k + 1)) / n, r0 = 0.06 - 0.025 * (k / n), r1 = 0.06 - 0.025 * ((k + 1) / n);
      tube(m, P(0.38, 0.0, z0), P(0.38, 0.0, z1), r0, 10, k % 2 ? (jp ? blk : red) : jp ? yel : wht, r1, [k === 0, false]);
    }
    for (const fz of [0.3, 0.6, 0.9]) rbox(m, P(0.38 + 0.045, 0, 1.1 + L * fz), s, 0.006, d, 0.03, UP, 0.03, 0.004, red); // reflectors
    revolve(m, P(0.38, 0, 1.1 + L), UP, [[0, 0.035], [0.05, 0.04], [0.09, 0.03], [0.1, 0.001]], 10, red, [true, false]); // the tip lamp
  }
  function crossingSign(m, sg, g, jp) {
    const f = [sg.face[0], sg.face[1], 0], hx = [-sg.face[1], sg.face[0], 0], grey = lin(0x8e9296), blk = lin(0x1b1c1e), yel = lin(0xe5bd1c);
    const P = (u, o, z) => [sg.x + hx[0] * u + f[0] * o, sg.y + hx[1] * u + f[1] * o, g + z];
    tube(m, P(0, 0, 0), P(0, 0, 2.62), 0.03, 10, grey);
    revolve(m, P(0, 0, 2.62), UP, [[0, 0.032], [0.02, 0.025], [0.03, 0.001]], 8, grey, [false, false]);
    for (const z of [2.12, 2.48]) ring(m, P(0, 0, z), UP, 0.034, 0.006, 10, lin(0x6a6e72)); // its U-bolts
    if (jp) {
      const d1 = unit([hx[0], hx[1], 1]), d2 = cross(f, d1);
      rbox(m, P(0, 0.05, 2.3), d1, 0.24, f, 0.008, d2, 0.24, 0.02, blk);
      rbox(m, P(0, 0.06, 2.3), d1, 0.21, f, 0.004, d2, 0.21, 0.015, yel);
      rbox(m, P(0, 0.035, 2.3), d1, 0.23, f, 0.004, d2, 0.23, 0.01, lin(0x9aa0a4)); // its back
      // the symbol: a locomotive in black
      rbox(m, P(0.02, 0.066, 2.27), hx, 0.1, f, 0.003, UP, 0.045, 0.01, blk);
      rbox(m, P(-0.06, 0.066, 2.34), hx, 0.02, f, 0.003, UP, 0.035, 0.005, blk);
      rbox(m, P(0.08, 0.066, 2.33), hx, 0.04, f, 0.003, UP, 0.025, 0.005, blk);
      for (const u of [-0.05, 0.03, 0.09]) disc(m, P(u, 0.07, 2.21), f, 0.022, 8, blk);
    } else {
      disc(m, P(0, 0.055, 2.3), f, 0.3, 24, blk);
      disc(m, P(0, 0.058, 2.3), f, 0.28, 24, yel);
      disc(m, P(0, 0.035, 2.3), f.map((x) => -x), 0.3, 24, lin(0x9aa0a4));
      for (const sgn of [1, -1]) rbox(m, P(0, 0.06, 2.3), unit([hx[0], hx[1], sgn]), 0.22, f, 0.003, cross(f, unit([hx[0], hx[1], sgn])), 0.02, 0.004, blk);
      for (const u of [-0.13, 0.13]) rbox(m, P(u, 0.06, 2.3), hx, 0.035, f, 0.003, UP, 0.05, 0.005, blk);
    }
  }
  function crossing(m, L, ground) {
    const jp = L.style === 'jp';
    for (const pt of L.posts) crossingPost(m, pt, ground(pt.x, pt.y), jp);
    for (const a of L.arms) crossingArm(m, a, ground(a.x, a.y), jp);
    for (const sg of L.signs) crossingSign(m, sg, ground(sg.x, sg.y), jp);
    return L.posts.length + L.arms.length + L.signs.length;
  }


  // ---- passenger rail cars -------------------------------------------------------------------------
  // o (view3d railCar): {x, y, z0 (the rail top), t, L, W (half width), H, body, roof, stripe, trim,
  // sash, doors, clerestory, pole, joint, panto, cabA (a cab at the -t end), cabB (at the +t end)}
  // An extruded body section: profile [[d, z], ...] across from one side's foot over the roof to the
  // other's; quads along t from u0 to u1, normals from the profile; the ends closed.
  function extrude(m, F, prof, u0, u1, k, ends = true) {
    const n = prof.length, nrm = [];
    for (let i = 0; i < n - 1; i++) {
      const [d0, z0] = prof[i], [d1, z1] = prof[i + 1], ed = d1 - d0, ez = z1 - z0, l = Math.hypot(ed, ez) || 1;
      nrm.push([ez / l, -ed / l]); // (the profile runs over the top from +d to -d: outward is to its right)
    }
    const N3 = ([nd, nz]) => unit(add(F.N.map((x) => x * nd), UP.map((x) => x * nz)));
    for (let i = 0; i < n - 1; i++) {
      const na = N3(i ? [(nrm[i - 1][0] + nrm[i][0]) / 2, (nrm[i - 1][1] + nrm[i][1]) / 2] : nrm[i]), nb = N3(i < n - 2 ? [(nrm[i][0] + nrm[i + 1][0]) / 2, (nrm[i][1] + nrm[i + 1][1]) / 2] : nrm[i]);
      const A = F.P(u0, prof[i][0], prof[i][1]), B = F.P(u1, prof[i][0], prof[i][1]), C = F.P(u1, prof[i + 1][0], prof[i + 1][1]), D = F.P(u0, prof[i + 1][0], prof[i + 1][1]);
      const fn = N3(nrm[i]), kk = Array.isArray(k[0]) ? k[i] : k;
      m.tri(A, B, C, fn, kk, na, na, nb);
      m.tri(A, C, D, fn, kk, na, nb, nb);
    }
    if (!ends) return;
    const cz = prof.reduce((a, p) => a + p[1], 0) / n, kk = Array.isArray(k[0]) ? k[0] : k;
    for (const [u, sg] of [[u0, -1], [u1, 1]]) {
      const c = F.P(u, 0, cz), nn = F.T.map((x) => x * sg);
      for (let i = 0; i < n; i++) m.tri(c, F.P(u, prof[i][0], prof[i][1]), F.P(u, prof[(i + 1) % n][0], prof[(i + 1) % n][1]), nn, shade(kk, 0.92));
    }
  }
  function wheelset(m, F, u, g, k, steel) {
    for (const s of [-1, 1]) {
      const c = F.P(u, s * 0.56, 0.43);
      revolve(m, F.P(u, s * 0.5, 0.43), F.N.map((x) => x * s), [[0, 0.43], [0.02, 0.46], [0.04, 0.46], [0.05, 0.43], [0.12, 0.42], [0.13, 0.12], [0.13, 0.001]], 18, steel, [true, false]); // the wheel and its flange
      disc(m, add(c, F.N, s * 0.075), F.N.map((x) => x * s), 0.12, 10, shade(k, 1.2)); // the hub
    }
    tube(m, F.P(u, -0.75, 0.43), F.P(u, 0.75, 0.43), 0.07, 8, steel); // the axle
    for (const s of [-1, 1]) rbox(m, F.P(u, s * 0.85, 0.43), F.T, 0.16, F.N, 0.1, UP, 0.13, 0.02, k); // the axle box
  }
  function bogie(m, F, u, dark, steel) {
    for (const a of [-1.05, 1.05]) wheelset(m, F, u + a, 0, dark, steel);
    for (const s of [-1, 1]) {
      rbox(m, F.P(u, s * 0.88, 0.62), F.T, 1.4, F.N, 0.09, UP, 0.12, 0.03, dark); // the side frame
      for (const a of [-1.05, 1.05]) for (let j = 0; j < 4; j++) ring(m, F.P(u + a, s * 0.88, 0.47 + j * 0.035), UP, 0.07, 0.012, 8, steel); // the axle spring
      revolve(m, F.P(u, s * 0.9, 0.74), UP, [[0, 0.2], [0.06, 0.22], [0.16, 0.22], [0.2, 0.18]], 12, lin(0x2a2a2a)); // the air spring
      tube(m, F.P(u + 0.55, s * 0.98, 0.6), F.P(u + 0.85, s * 0.98, 0.6), 0.06, 8, shade(dark, 1.3)); // the brake cylinder
    }
    rbox(m, F.P(u, 0, 0.72), F.T, 0.3, F.N, 0.9, UP, 0.1, 0.02, dark); // the bolster
  }
  function pantograph(m, F, H, dark) {
    const ins = lin(0xc8c4b8), steel = lin(0x4a4e52), wire = 5.6;
    for (const a of [-0.7, 0.7]) for (const d of [-0.45, 0.45]) revolve(m, F.P(a, d, H - 0.12), UP, [[0, 0.06], [0.04, 0.08], [0.07, 0.05], [0.1, 0.08], [0.13, 0.05], [0.16, 0.08], [0.2, 0.04]], 8, ins); // the insulators
    rbox(m, F.P(0, 0, H + 0.12), F.T, 0.8, F.N, 0.52, UP, 0.05, 0.02, steel); // the base frame
    tube(m, F.P(-0.6, 0, H + 0.18), F.P(-0.15, 0, H + 0.18), 0.08, 8, steel); // the spring drum
    const hinge = F.P(-0.6, 0, H + 0.2), knee = F.P(0.85, 0, (H + wire) / 2 + 0.2), head = F.P(-0.15, 0, wire - 0.14);
    for (const d of [-0.22, 0.22]) tube(m, add(hinge, F.N, d), add(knee, F.N, d * 0.3), 0.035, 6, steel); // the lower arm
    tube(m, knee, head, 0.03, 6, steel); // the upper arm
    tube(m, F.P(-0.4, 0, H + 0.2), F.P(0.7, 0, (H + wire) / 2 + 0.15), 0.012, 4, steel); // its push rod
    for (const a of [-0.12, 0.12]) {
      const c = add(head, F.T, a);
      tube(m, add(c, F.N, -0.62), add(c, F.N, 0.62), 0.025, 6, dark); // the collector strips
      for (const s of [-1, 1]) tube(m, add(c, F.N, s * 0.62), add(add(c, F.N, s * 0.85), UP, -0.12), 0.018, 5, dark); // their horns
    }
    for (const s of [-1, 1]) tube(m, add(head, F.N, s * 0.3), add(add(head, F.N, s * 0.3), UP, -0.08), 0.02, 5, steel); // the head's springs
  }
  function car(m, o) {
    const F = frame([o.x, o.y, o.z0], o.t, [-o.t[1], o.t[0]]), { P, T, N } = F, L = o.L, W = o.W, H = o.H, hl = L / 2;
    const dark = lin(0x26282c), steel = lin(0x4a4c50), glass = lin(0x1e2a32), rubber = lin(0x18191b), body = o.body, roof = o.roof;
    // the body: a section with a slight tumblehome, round shoulders, a low crown
    const half = [[W - 0.08, 1.05], [W - 0.01, 1.3], [W, 1.55], [W, H - 0.8], [W - 0.04, H - 0.52], [W - 0.18, H - 0.32], [W - 0.45, H - 0.2], [W * 0.4, H - 0.13], [0, H - 0.11]];
    const prof = half.concat(half.slice(0, -1).reverse().map(([d, z]) => [-d, z]));
    const segK = [];
    for (let i = 0; i + 1 < prof.length; i++) segK.push(prof[i][1] > H - 0.36 && prof[i + 1][1] > H - 0.36 ? roof : body);
    extrude(m, F, prof, -hl, hl, segK);
    if (o.mono) {
      // a straddle monorail car (o.mono): no bogies or underframe, a skirt down both sides of the beam
      // to 0.55 m under it, rounded along its foot, access panels in it; the body's lower half in its trim
      for (const s of [-1, 1]) {
        rbox(m, P(0, s * (W - 0.12), 0.25), T, hl - 0.3, N, 0.06, UP, 0.8, 0.04, lin(0x2a2c30));
        for (let u = -hl + 1.5; u < hl - 1.4; u += 2.4) rbox(m, P(u, s * (W - 0.055), 0.3), T, 0.8, N, 0.004, UP, 0.42, 0.01, lin(0x34373b)); // a panel
        rbox(m, P(0, s * (W - 0.32), -0.52), T, hl - 0.35, N, 0.2, UP, 0.04, 0.02, lin(0x2a2c30)); // its foot, turned in under the beam's edge
      }
      rbox(m, P(0, 0, 1.5), T, hl - 0.02, N, W + 0.008, UP, 0.42, 0.03, o.trim || o.stripe);
    }
    // the floor's edge, the underframe and its equipment boxes, the bogies
    if (!o.mono) rbox(m, P(0, 0, 0.98), T, hl - 0.3, N, W - 0.15, UP, 0.1, 0.02, dark);
    if (o.diesel) {
      // a diesel railcar (view3d TRANSIT_CARS 'jp-dmu'): the engine block between the bogies, its
      // sump and the cooling pipes along it, the fuel tank with its filler and gauge, no boxes of gear
      rbox(m, P(-1.5, 0, 0.62), T, 2.4, N, W * 0.62, UP, 0.32, 0.06, dark);
      for (let j = -3; j <= 3; j++) rbox(m, P(-1.5 + j * 0.62, W * 0.62 + 0.01, 0.66), T, 0.04, N, 0.012, UP, 0.24, 0.01, shade(dark, 1.4)); // its cooling fins
      rbox(m, P(-1.5, 0, 0.24), T, 1.4, N, W * 0.4, UP, 0.08, 0.04, shade(dark, 0.8)); // the sump
      for (const s of [-1, 1]) tube(m, P(-3.9, s * W * 0.5, 0.82), P(0.9, s * W * 0.5, 0.82), 0.04, 6, steel); // pipes
      rbox(m, P(2.6, 0.3, 0.66), T, 1.1, N, W * 0.5, UP, 0.28, 0.12, shade(dark, 1.4)); // the fuel tank
      revolve(m, P(2.0, 0.3 + W * 0.5, 0.86), N, [[0, 0.07], [0.06, 0.07], [0.06, 0.001]], 10, steel); // its filler cap
      disc(m, add(P(3.0, 0.3, 0.7), N, W * 0.5 + 0.005), N, 0.06, 10, lin(0xe8e6e0)); // its gauge
    }
    if (!o.mono && !o.diesel) for (const s of [-1, 1]) for (let u = -hl + 5.0; u < hl - 5.2; u += 2.3) {
      const h = 0.18 + hash(o.x + u, s, 4) * 0.2, w = 0.7 + hash(u, o.y, 5) * 0.6;
      rbox(m, P(u + w / 2, s * (W - 0.55), 0.88 - h), T, w / 2, N, 0.32, UP, h, 0.03, shade(dark, 0.9 + hash(u, s, 6) * 0.3));
      for (let j = 0; j < 4; j++) rbox(m, P(u + w / 2, s * (W - 0.22), 0.88 - h * 0.5 + (j - 1.5) * h * 0.35), T, w / 2 - 0.08, N, 0.004, UP, h * 0.05, 0, rubber); // its louvres
    }
    if (o.joint) rbox(m, P(0, 0, 1.05 + (H - 1.3) / 2), T, 0.35, N, W + 0.04, UP, (H - 1.3) / 2 - 0.05, 0.04, dark);
    if (!o.mono) for (const u of [-hl + 2.6, hl - 2.6]) bogie(m, F, u, dark, steel);
    // the windows: framed glass between the doors, a black rubber round each, the stripe under them
    const wz0 = 1.95, wz1 = Math.min(2.85, H - 0.55), D = o.doors || 0, dw = 0.65;
    const doorsAt = [];
    for (let d = 0; d < D; d++) doorsAt.push(-hl + (L * (d + 0.5)) / D);
    const runs = [];
    let from = -hl + (o.cabA ? 2.4 : 0.9);
    for (const u of doorsAt) { runs.push([from, u - dw - 0.35]); from = u + dw + 0.35; }
    runs.push([from, hl - (o.cabB ? 2.4 : 0.9)]);
    for (const s of [-1, 1]) {
      const dS = s * (W + 0.005), nf = N.map((x) => x * s);
      for (const [a, b] of runs) {
        if (b - a < 0.5) continue;
        const panes = Math.max(1, Math.round((b - a) / 1.6)), pw = (b - a) / panes;
        for (let j = 0; j < panes; j++) {
          const u = a + (j + 0.5) * pw;
          rbox(m, P(u, dS, (wz0 + wz1) / 2), T, pw / 2 - 0.03, N, 0.006, UP, (wz1 - wz0) / 2, 0.02, rubber);
          rbox(m, P(u, dS + s * 0.004, (wz0 + wz1) / 2), T, pw / 2 - 0.07, N, 0.004, UP, (wz1 - wz0) / 2 - 0.04, 0.01, o.sash ? shade(o.sash, 0.4) : glass);
          if (pw > 1.2) rbox(m, P(u, dS + s * 0.008, (wz0 + wz1) / 2 + 0.12), T, 0.02, N, 0.004, UP, (wz1 - wz0) / 2 - 0.16, 0, lin(0x8a8e92)); // the mullion
        }
      }
      rbox(m, P(0, dS, wz0 - 0.2), T, hl - 0.05, N, 0.008, UP, 0.07, 0.004, o.stripe); // the stripe
      if (o.trim) rbox(m, P(0, dS, 1.25), T, hl - 0.05, N, 0.008, UP, 0.05, 0.004, o.trim);
      rbox(m, P(0, s * (W - 0.02), H - 0.78), T, hl - 0.1, N, 0.04, UP, 0.025, 0.01, shade(body, 0.85)); // the rain gutter
      // the doors: two leaves meeting in the middle, a window in each, the frame's seams, the step
      for (const u of doorsAt) {
        const dz0 = 1.1, dz1 = Math.min(H - 0.62, 3.0);
        rbox(m, P(u, dS, (dz0 + dz1) / 2), T, dw + 0.04, N, 0.006, UP, (dz1 - dz0) / 2 + 0.03, 0.01, rubber); // the frame's seam
        for (const sd of [-1, 1]) {
          const lu = u + (sd * dw) / 2;
          rbox(m, P(lu, dS + s * 0.004, (dz0 + dz1) / 2), T, dw / 2 - 0.012, N, 0.006, UP, (dz1 - dz0) / 2, 0.01, shade(body, 0.95));
          rbox(m, P(lu, dS + s * 0.01, 2.35), T, dw / 2 - 0.12, N, 0.004, UP, 0.42, 0.03, rubber);
          rbox(m, P(lu, dS + s * 0.013, 2.35), T, dw / 2 - 0.15, N, 0.004, UP, 0.39, 0.02, glass);
        }
        rbox(m, P(u, s * (W + 0.02), 1.06), T, dw + 0.05, N, 0.06, UP, 0.03, 0.01, lin(0x9a9ea2)); // the step plate
        rbox(m, P(u + dw + 0.15, dS + s * 0.006, 2.95), T, 0.06, N, 0.006, UP, 0.03, 0, lin(0xf08030)); // the door lamp
      }
    }
    // the ends: a cab with its windscreen, lights and destination sign, or the gangway and coupler
    for (const [u, sg, cab] of [[-hl, -1, o.cabA], [hl, 1, o.cabB]]) {
      const tf = T.map((x) => x * sg);
      if (cab) {
        rbox(m, P(u + sg * 0.012, 0, (wz0 + wz1) / 2 + 0.05), N, W - 0.18, T, 0.012, UP, (wz1 - wz0) / 2 + 0.1, 0.03, rubber);
        rbox(m, P(u + sg * 0.022, 0, (wz0 + wz1) / 2 + 0.05), N, W - 0.24, T, 0.006, UP, (wz1 - wz0) / 2 + 0.05, 0.02, glass); // the windscreen
        rbox(m, P(u + sg * 0.028, 0, wz1 + 0.32), N, W * 0.45, T, 0.006, UP, 0.12, 0.01, lin(0x101214)); // the destination sign
        rbox(m, P(u + sg * 0.034, 0, wz1 + 0.32), N, W * 0.35, T, 0.003, UP, 0.05, 0, lin(0xf0a030)); // its lettering
        for (const d of [-1, 1]) {
          disc(m, P(u + sg * 0.03, d * (W - 0.4), 1.6), tf, 0.11, 12, lin(0xf8f4e0)); // a headlight
          ring(m, P(u + sg * 0.03, d * (W - 0.4), 1.6), tf, 0.12, 0.012, 12, lin(0x9a9ea2));
          disc(m, P(u + sg * 0.03, d * (W - 0.72), 1.6), tf, 0.07, 10, lin(0x8a1a14)); // a tail light
          tube(m, P(u + sg * 0.03, d * 0.4, wz0 + 0.08), P(u + sg * 0.03, d * 0.4 + 0.25, wz0 + 0.62), 0.012, 4, rubber); // a wiper
        }
        if (o.mono) {
          // the monorail's rounded nose: a cap round the end, the skirt's end closed round the beam's sides
          rbox(m, P(u + sg * 0.1, 0, 1.5), N, W - 0.02, T, 0.12, UP, 0.42, 0.12, o.trim || o.stripe);
          for (const d of [-1, 1]) rbox(m, P(u - sg * 0.25, d * (W - 0.3), 0.25), N, 0.25, T, 0.06, UP, 0.8, 0.04, lin(0x2a2c30));
        } else {
          rbox(m, P(u - sg * 0.2, 0, 0.75), N, W - 0.3, T, 0.25, UP, 0.12, 0.03, dark); // the skirt
          rbox(m, P(u + sg * 0.04, 0, 0.6), N, W - 0.4, T, 0.05, UP, 0.15, 0.02, lin(0x3a3c40)); // the cowcatcher
        }
      } else {
        rbox(m, P(u + sg * 0.25, 0, 1.05 + (H - 1.4) / 2), N, 0.62, T, 0.25, UP, (H - 1.4) / 2, 0.04, rubber); // the gangway's bellows
        for (let j = 0; j < 5; j++) rbox(m, P(u + sg * (0.06 + j * 0.09), 0, 1.05 + (H - 1.4) / 2), N, 0.64, T, 0.015, UP, (H - 1.4) / 2 + 0.02, 0.01, shade(rubber, 1.6)); // its folds
        rbox(m, P(u + sg * 0.012, 0, 2.3), N, 0.4, T, 0.008, UP, 0.5, 0.02, glass); // the end door's window
      }
      rbox(m, P(u + sg * 0.3, 0, 0.88), T, 0.3, N, 0.12, UP, 0.1, 0.03, steel); // the coupler
    }
    // the roof: air conditioners with their grilles, a walkway, the pantograph, a trolley pole
    if (o.diesel) {
      // the diesel's roof: the exhaust stack near the -t end (a pipe with a flared cap, soot round its
      // foot), the radiator housing near the +t end with two fans under round grilles
      const sx = -hl + 3.2;
      tube(m, P(sx, 0.5, H - 0.2), P(sx, 0.5, H + 0.52), 0.13, 12, dark);
      revolve(m, P(sx, 0.5, H + 0.52), UP, [[0, 0.13], [0.06, 0.17], [0.07, 0.001]], 12, shade(dark, 0.7)); // the cap
      rbox(m, P(sx + 0.5, 0.5, H - 0.1), T, 0.9, N, 0.4, UP, 0.02, 0.01, lin(0x2e2a26)); // soot
      const rx = hl - 4.2;
      rbox(m, P(rx, 0, H + 0.02), T, 0.92, N, W * 0.56, UP, 0.25, 0.05, shade(roof, 0.8));
      for (const b of [-0.45, 0.45]) {
        disc(m, P(rx + b, 0, H + 0.28), UP, 0.34, 16, lin(0x1e2022));
        for (const R of [0.12, 0.22, 0.32]) ring(m, P(rx + b, 0, H + 0.285), UP, R, 0.01, 16, lin(0x8a8e92));
        for (let j = 0; j < 4; j++) { const t = (j / 4) * Math.PI; tube(m, add(P(rx + b, 0, H + 0.29), add(T.map((x) => x * Math.cos(t)), N.map((x) => x * Math.sin(t))), -0.33), add(P(rx + b, 0, H + 0.29), add(T.map((x) => x * Math.cos(t)), N.map((x) => x * Math.sin(t))), 0.33), 0.008, 4, lin(0x8a8e92)); }
      }
      rbox(m, P(0, 0, H - 0.0), T, 1.4, N, Math.min(0.85, W - 0.4), UP, 0.17, 0.06, lin(0xd0d2d4)); // one air conditioner in the middle
    }
    if (!o.clerestory && !o.diesel) for (const a of [-L * 0.27, L * 0.27]) {
      if (o.panto && Math.abs(a) < 2) continue;
      rbox(m, P(a, 0, H - 0.0), T, Math.min(1.6, L * 0.1), N, Math.min(0.85, W - 0.4), UP, 0.17, 0.06, lin(0xd0d2d4));
      for (const b of [-0.7, 0.7]) if (Math.min(1.6, L * 0.1) > 0.9) {
        disc(m, P(a + b, 0, H + 0.175), UP, 0.3, 14, lin(0x2a2c2e));
        for (const R of [0.1, 0.2, 0.29]) ring(m, P(a + b, 0, H + 0.18), UP, R, 0.008, 14, lin(0x9a9ea2));
      }
    }
    if (o.clerestory) {
      rbox(m, P(0, 0, H + 0.02), T, hl - 1.6, N, W * 0.45, UP, 0.18, 0.04, roof);
      for (const s of [-1, 1]) for (let u = -hl + 2; u < hl - 2; u += 0.9) rbox(m, P(u, s * (W * 0.45 + 0.002), H + 0.02), T, 0.3, N, 0.003, UP, 0.08, 0, o.sash || glass);
    }
    if (o.panto) pantograph(m, F, H, dark);
    if (o.pole) {
      tube(m, P(-hl + 2.2, 0, H + 0.25), P(-hl + 6.4, 0, 5.5), 0.035, 6, dark);
      revolve(m, P(-hl + 2.2, 0, H - 0.1), UP, [[0, 0.2], [0.35, 0.15]], 10, steel);
    }
    for (const s of [-1, 1]) for (const a of [-hl + 1, hl - 1]) tube(m, P(a, s * 0.3, H - 0.08), P(a, s * 0.3, H + 0.05), 0.03, 6, steel); // vents
  }


  // ---- railway signals --------------------------------------------------------------------------------
  // o (view3d, Rail.stationSignals): {x, y, g (the bed), face (toward the trains coming), style, lamps,
  // lit, side (+1/-1: the track is on that hand of the mast, seen from the trains)}. A steel mast on a
  // footing, a conduit up it, a ladder to a working platform with its rail, the head on a bracket over
  // the platform: a black backboard, each lamp under a hood with a ringed lens (the lit one bright),
  // the signal's number plate under it.
  function signal(m, o) {
    const f = [o.face[0], o.face[1], 0], hx = [-o.face[1], o.face[0], 0], jp = o.style === 'jp';
    const P = (u, d, z) => [o.x + hx[0] * u + f[0] * d, o.y + hx[1] * u + f[1] * d, o.g + z];
    const grey = lin(0x8a8e92), steel = lin(0x5a5e62), blk = lin(0x18191b), conc = lin(0xa8a8a2);
    const K = jp ? [0xe8b020, 0x30c060, 0xe8b020, 0xe03020] : [0x30c060, 0xe8b020, 0xe03020];
    rbox(m, P(0, 0, 0.12), hx, 0.35, f, 0.35, UP, 0.16, 0.03, conc); // the footing
    for (const a of [-0.22, 0.22]) for (const b of [-0.22, 0.22]) tube(m, P(a, b, 0.28), P(a, b, 0.34), 0.02, 6, steel); // its bolts
    revolve(m, P(0, 0, 0.28), UP, [[0, 0.2], [0.03, 0.2], [0.05, 0.11]], 12, grey, [false, true]); // the base flange
    tube(m, P(0, 0, 0.28), P(0, 0, 5.3), 0.09, 14, grey, 0.075); // the mast
    revolve(m, P(0, 0, 5.3), UP, [[0, 0.08], [0.04, 0.08], [0.07, 0.001]], 10, grey, [false, false]);
    tube(m, P(0.1, -0.06, 0.3), P(0.1, -0.06, 4.5), 0.025, 6, lin(0x3a3c3e)); // the cable conduit
    // the ladder up the back of the mast to the platform
    const ladB = -0.32;
    for (const u of [-0.2, 0.2]) tube(m, P(u, ladB, 1.0), P(u, ladB, 4.25), 0.018, 6, steel);
    for (let z = 1.15; z < 4.2; z += 0.3) tube(m, P(-0.2, ladB, z), P(0.2, ladB, z), 0.012, 5, steel);
    for (const z of [1.3, 2.5, 3.6]) tube(m, P(0, -0.08, z), P(0, ladB, z), 0.014, 5, steel); // its stays
    // the platform: grating on brackets, a rail round three sides
    rbox(m, P(0, 0.05, 4.0), hx, 0.55, f, 0.42, UP, 0.03, 0.01, lin(0x6a6e72));
    for (let j = -4; j <= 4; j++) rbox(m, P(j * 0.12, 0.05, 4.035), hx, 0.008, f, 0.4, UP, 0.004, 0, lin(0x3a3e42)); // its grating bars
    for (const u of [-0.5, 0.5]) tube(m, P(u, -0.05, 3.98), P(0, -0.05, 3.5), 0.02, 5, steel); // brackets
    const rz = 4.95;
    for (const [a, b] of [[[-0.55, 0.47], [0.55, 0.47]], [[-0.55, 0.47], [-0.55, -0.37]], [[0.55, 0.47], [0.55, -0.37]]]) {
      tube(m, P(a[0], a[1], rz), P(b[0], b[1], rz), 0.018, 6, steel);
      tube(m, P(a[0], a[1], 4.5), P(b[0], b[1], 4.5), 0.012, 5, steel);
    }
    for (const [u, d] of [[-0.55, 0.47], [0.55, 0.47], [-0.55, -0.37], [0.55, -0.37]]) tube(m, P(u, d, 4.03), P(u, d, rz), 0.018, 6, steel);
    // the head: on a bracket from the mast, over the track's side
    const hu = o.side * 0.0, hd = 0.2, n = o.lamps, pitch = jp ? 0.3 : 0.34, hh = (n * pitch) / 2 + 0.08, hz = 4.95 + hh + 0.1;
    tube(m, P(0, 0, hz - hh - 0.05), P(hu, hd - 0.05, hz - hh - 0.05), 0.04, 8, steel);
    rbox(m, P(hu, hd - 0.12, hz), hx, 0.2, f, 0.07, UP, hh, 0.04, blk); // the lamp case
    if (jp) rbox(m, P(hu, hd, hz), hx, 0.34, f, 0.012, UP, hh + 0.08, 0.12, blk); // the backboard
    else revolve(m, P(hu, hd, hz), f, [[0, 0.001], [0, 0.45], [0.02, 0.45], [0.02, 0.001]], 24, blk); // the round target
    for (let j = 0; j < n; j++) {
      const zz = hz + ((n - 1) * pitch) / 2 - j * pitch, c = P(hu, hd + 0.015, zz), on = j === o.lit, k = lin(K[j]);
      disc(m, c, f, 0.11, 16, on ? shade(k, 1.25) : shade(k, 0.22));
      for (const R of [0.035, 0.07]) ring(m, add(c, f, 0.003), f, R, 0.004, 14, on ? shade(k, 0.95) : shade(k, 0.16));
      ring(m, add(c, f, 0.004), f, 0.115, 0.012, 16, lin(0x2a2c2e));
      revolve(m, c, f, [[0, 0.135], [0.24, 0.135]], 12, blk, [false, false], Math.PI * 1.1, Math.PI * 1.9); // the hood
    }
    rbox(m, P(hu, hd + 0.01, hz - hh - 0.25), hx, 0.12, f, 0.006, UP, 0.07, 0.01, lin(0xf2f2ee)); // the number plate
    for (let j = 0; j < 3; j++) rbox(m, P(hu - 0.06 + j * 0.06, hd + 0.018, hz - hh - 0.25), hx, 0.018, f, 0.002, UP, 0.035, 0, blk); // its figures
  }


  // ---- shop blade signs and AC pipe ducts --------------------------------------------------------------
  // o (view3d shop fronts, feature 'blade-sign'): {x, y (the board's middle), wx, wy (the wall under the
  // arm), z (the arm), t (along the wall: the board's face), n (out), board, letter}. The wall plate and
  // its bolts, the iron arm with a scroll under it and a ball at its tip, the rings, the board edged and
  // lettered on both faces.
  function blade(m, o) {
    const t = [o.t[0], o.t[1], 0], n = [o.n[0], o.n[1], 0], iron = lin(0x1c1d1f);
    const P = (out, z, a = 0) => [o.wx + n[0] * out + t[0] * a, o.wy + n[1] * out + t[1] * a, z];
    rbox(m, P(0.03, o.z - 0.12), n, 0.025, t, 0.06, UP, 0.2, 0.01, iron); // the wall plate
    for (const z of [o.z + 0.03, o.z - 0.27]) tube(m, P(0.055, z), P(0.075, z), 0.014, 6, lin(0x5a5e62)); // its bolts
    tube(m, P(0.05, o.z), P(1.24, o.z), 0.018, 6, iron); // the arm
    revolve(m, P(1.24, o.z), n, [[0, 0.024], [0.03, 0.032], [0.06, 0.001]], 8, iron, [true, false]); // its ball
    // the scroll under it: from the plate's foot out along a curve to the arm, a curl at its end
    const pts = [];
    for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI * 0.5; pts.push(P(0.06 + Math.sin(a) * 0.55, o.z - 0.3 + (1 - Math.cos(a)) * 0.3)); }
    for (let i = 0; i < pts.length - 1; i++) tube(m, pts[i], pts[i + 1], 0.011, 5, iron, 0.011, [false, false]);
    const cc = P(0.42, o.z - 0.1);
    for (let i = 0; i < 9; i++) {
      const a0 = (i / 9) * Math.PI * 1.6, a1 = ((i + 1) / 9) * Math.PI * 1.6, r0 = 0.07 - i * 0.005, r1 = 0.07 - (i + 1) * 0.005;
      tube(m, add(add(cc, n, Math.cos(a0) * r0), UP, Math.sin(a0) * r0), add(add(cc, n, Math.cos(a1) * r1), UP, Math.sin(a1) * r1), 0.009, 5, iron, 0.009, [false, false]);
    }
    // the rings, the board
    const ph = 0.33, pw = 0.42, zc = o.z - 0.09 - ph, oc = 0.72;
    for (const sd of [-1, 1]) {
      const h = P(oc + sd * (pw - 0.07), 0);
      ring(m, [h[0], h[1], o.z - 0.025], t, 0.025, 0.006, 8, iron);
      ring(m, [h[0], h[1], o.z - 0.07], n, 0.022, 0.006, 8, iron);
    }
    rbox(m, P(oc, zc), t, 0.03, n, pw, UP, ph, 0.012, o.letter); // the edge
    for (const sd of [-1, 1]) {
      rbox(m, add(P(oc, zc), t, sd * 0.024), t, 0.012, n, pw - 0.045, UP, ph - 0.045, 0.01, o.board); // each face's panel
      if (o.name) {
        // its name, painted: the words over two lines where it is long
        const out = t.map((v) => v * sd), right = cross(out.map((v) => -v), UP), ws = o.name.split(' ');
        const lines = ws.length > 1 && o.name.length > 9 ? [ws.slice(0, Math.ceil(ws.length / 2)).join(' '), ws.slice(Math.ceil(ws.length / 2)).join(' ')] : [o.name];
        lines.forEach((ln, i) => paintText(m, add(P(oc, zc + (lines.length > 1 ? (i ? -0.1 : 0.1) : 0)), t, sd * 0.037), right, UP, out, ln, lines.length > 1 ? 0.12 : 0.17, o.letter, pw * 2 - 0.16));
        continue;
      }
      // its lettering: two lines of characters, raised
      const rows = [[zc + 0.08, 4, 0.055], [zc - 0.1, 3, 0.04]];
      for (const [zz, nch, hh] of rows) for (let j = 0; j < nch; j++) {
        const a = (j - (nch - 1) / 2) * (hh * 2.2);
        rbox(m, add(P(oc + a, zz), t, sd * 0.038), t, 0.004, n, hh * 0.85, UP, hh, 0.003, o.letter);
      }
    }
  }
  // an AC unit's pipe duct up the wall (view3d wallAc): a square cover with its joints, the saddles
  // holding it, an elbow at the foot to the unit and a cap where it turns into the wall at the top
  function duct(m, o) {
    const t = [o.t[0], o.t[1], 0], n = [o.n[0], o.n[1], 0], k = o.col, P = (a, d, z) => [o.x + t[0] * a + n[0] * d, o.y + t[1] * a + n[1] * d, z];
    const L = o.z1 - o.z0;
    if (L < 0.2) return;
    rbox(m, P(0, 0, (o.z0 + o.z1) / 2), t, 0.05, n, 0.05, UP, L / 2, 0.012, k);
    for (let z = o.z0 + 0.6; z < o.z1 - 0.1; z += 0.9) rbox(m, P(0, 0, z), t, 0.056, n, 0.056, UP, 0.025, 0.008, shade(k, 0.93)); // a joint
    for (let z = o.z0 + 0.35; z < o.z1; z += 0.9) for (const sd of [-1, 1]) rbox(m, P(sd * 0.075, -0.045, z), t, 0.025, n, 0.01, UP, 0.02, 0.004, shade(k, 0.85)); // a saddle's ears
    rbox(m, P(0, 0, o.z1 + 0.04), t, 0.058, n, 0.058, UP, 0.04, 0.012, shade(k, 0.95)); // the cap at the top
    rbox(m, P(-0.15, 0.04, o.z0 + 0.0), t, 0.16, n, 0.05, UP, 0.05, 0.015, k); // the elbow at the foot, toward the unit
  }

  // ---- the build ------------------------------------------------------------------------------------
  // ---- track: rails and sleepers -------------------------------------------------------------------
  // T (view3d railTracks): {pts [{x, y, z, nx, ny, t (tunnel)}], tracks (offsets), gh (half gauge), dz
  // (the rail top over the frame), sleepers, xings [{s, half}], slab, bed, steel}. The middle level
  // draws each rail as its 7 cm head and each sleeper as a flat slab; here, laid exactly over them,
  // the rail's real section (head, web, foot) on a pad, and each concrete sleeper as a block with its
  // shoulders and the spring clips holding the foot down (near the camera; further out a plain block).
  const RAIL_PROF = [[0.065, 0.188], [0.065, 0.196], [0.02, 0.206], [0.009, 0.214], [0.009, 0.247], [0.034, 0.255], [0.037, 0.28], [0.03, 0.286], [-0.03, 0.286], [-0.037, 0.28], [-0.034, 0.255], [-0.009, 0.247], [-0.009, 0.214], [-0.02, 0.206], [-0.065, 0.196], [-0.065, 0.188]];
  const BALLAST = lin(0x7a766e), TIE = lin(0x4e3f31), hash1 = (v) => { const s = Math.sin(v * 12.9898) * 43758.5453; return s - Math.floor(s); };
  const RUST = lin(0x5a4436), RUST2 = lin(0x4a3a30), HEAD = lin(0xa4a3a0), PAD = lin(0x1e1f21), CLIP = lin(0x3c3f42), SHOULDER = lin(0x55585a);
  const RAIL_K = RAIL_PROF.slice(0, -1).map((p, i) => (i === 6 || i === 7 || i === 8 ? HEAD : i < 5 || i > 10 ? RUST2 : RUST));
  // a rail's section swept from one cross-section to the next: s = {c: [x, y, z], n: [nx, ny]} (the
  // section's across direction, which turns on a curve), prof [[d, z]] as RAIL_PROF
  function sweep(m, s0, s1, prof, ks) {
    const P = (s, p) => [s.c[0] + s.n[0] * p[0], s.c[1] + s.n[1] * p[0], s.c[2] + p[1]];
    for (let i = 0; i < prof.length - 1; i++) {
      const a = prof[i], b = prof[i + 1], ed = b[0] - a[0], ez = b[1] - a[1], l = Math.hypot(ed, ez) || 1;
      const nd = ez / l, nz = -ed / l, n0 = unit([s0.n[0] * nd, s0.n[1] * nd, nz]), n1 = unit([s1.n[0] * nd, s1.n[1] * nd, nz]);
      const A = P(s0, a), B = P(s1, a), C = P(s1, b), D = P(s0, b);
      m.tri(A, B, C, n0, ks[i], n0, n1, n1);
      m.tri(A, C, D, n0, ks[i], n0, n1, n0);
    }
  }
  function track(m, T, x, y, R) {
    const pts = T.pts, gh = T.gh, hw = gh + 0.45;
    let s0 = 0, n = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], L = Math.hypot(b.x - a.x, b.y - a.y);
      s0 += L;
      if (a.t || b.t || L < 1e-3) continue;
      const tx = (b.x - a.x) / L, ty = (b.y - a.y) / L, px = x - a.x, py = y - a.y, along = px * tx + py * ty, h2 = R * R - (px * px + py * py - along * along);
      if (h2 <= 0) continue;
      const h = Math.sqrt(h2), ua = Math.max(0, along - h), ub = Math.min(L, along + h);
      if (ub <= ua) continue;
      const at = (d) => { const f = d / L, nx = a.nx + (b.nx - a.nx) * f, ny = a.ny + (b.ny - a.ny) * f; return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f, nx, ny }; };
      // the sleepers, where the middle level puts its slabs (view3d sleepers: every 0.6 m from 0.3);
      // on a line drawn without them (spec.sleepers off), timber ties at the same spacing
      for (let d = 0.3; d < L; d += 0.6) {
        if (d < ua || d > ub) continue;
        if (T.xings.some((q) => Math.abs(q.s - (s0 - L + d)) < q.half)) continue;
        const f = at(d), near = Math.hypot(f.x - x, f.y - y) < 20, N = [f.nx, f.ny, 0], Tt = [tx, ty, 0];
        for (const c of T.tracks) {
          const C = [f.x + f.nx * c, f.y + f.ny * c, f.z];
          rbox(m, add(C, UP, 0.144), Tt, T.sleepers ? 0.125 : 0.115, N, hw + (T.sleepers ? 0.005 : 0.15), UP, 0.034, near ? (T.sleepers ? 0.012 : 0.006) : 0, T.sleepers ? T.slab : shade(TIE, 0.9 + 0.2 * hash1(f.x * 3.1 + f.y * 1.7 + c)));
          n++;
          if (!near) continue;
          if (!T.sleepers) {
            // a tie plate under each rail, four spikes through it
            for (const sg of [-1, 1]) {
              const rc = add(C, N, sg * gh);
              rbox(m, add(rc, UP, 0.183), Tt, 0.09, N, 0.17, UP, 0.005, CLIP);
              for (const e of [-1, 1]) for (const u of [-0.04, 0.04]) rbox(m, add(add(add(rc, N, e * 0.08), Tt, u * e), UP, 0.195), Tt, 0.008, N, 0.012, UP, 0.008, 0.002, SHOULDER);
            }
            continue;
          }
          for (const sg of [-1, 1]) {
            const rc = add(C, N, sg * gh);
            rbox(m, add(rc, UP, 0.183), Tt, 0.09, N, 0.07, UP, 0.005, PAD); // the pad
            for (const e of [-1, 1]) {
              const sc = add(rc, N, e * 0.095);
              rbox(m, add(sc, UP, 0.193), Tt, 0.045, N, 0.022, UP, 0.016, SHOULDER); // the shoulder cast in
              // the clip: a bar from the shoulder over the foot's edge, bent down at its toe
              const c0 = add(sc, UP, 0.212), c1 = add(add(rc, N, e * 0.06), UP, 0.204);
              tube(m, c0, c1, 0.009, 4, CLIP, 0.009, [false, false]);
              tube(m, c1, add(c1, UP, -0.01), 0.009, 4, CLIP, 0.009, [false, false]);
            }
          }
        }
      }
      // the ballast: a bed nearly to the sleepers' tops, shoulders falling to the middle level's
      // ballast at its edges, mottled stone by stone (vertex colours from the ground position)
      for (const c of T.tracks) {
        const W = hw + 0.35, cols = [-W, -hw - 0.05], zs = [0.1, 0.165];
        for (let q = -hw + 0.2; q < hw - 0.1; q += 0.3) { cols.push(q); zs.push(0.165); }
        cols.push(hw + 0.05, W); zs.push(0.165, 0.1);
        let prev = null;
        for (let d = ua; ; ) {
          const f = at(d), near = Math.hypot(f.x - x, f.y - y) < 30;
          const row = cols.map((q, k) => { const px = f.x + f.nx * (c + q), py = f.y + f.ny * (c + q); return { p: [px, py, f.z + zs[k]], k: shade(BALLAST, 0.62 + 0.6 * hash1(Math.round(px * 7) * 0.37 + Math.round(py * 7) * 1.91)) }; });
          if (prev) for (let k = 0; k < cols.length - 1; k++) {
            const A = prev[k], B = row[k], C = row[k + 1], D = prev[k + 1];
            const nn = unit([0, 0, 1]);
            m.tri(A.p, B.p, C.p, nn, A.k, nn, nn, nn, B.k, C.k);
            m.tri(A.p, C.p, D.p, nn, A.k, nn, nn, nn, C.k, D.k);
          }
          prev = row;
          if (d >= ub) break;
          d = Math.min(ub, d + (near ? 0.25 : 1));
        }
      }
      // the rails, in lengths of up to 4 m (each section square to the line where it is)
      const steps = Math.max(1, Math.ceil((ub - ua) / 4));
      for (const c of T.tracks) for (const o of [c - gh, c + gh]) {
        let prev = null;
        for (let j = 0; j <= steps; j++) {
          const f = at(ua + ((ub - ua) * j) / steps), s = { c: [f.x + f.nx * o, f.y + f.ny * o, f.z + T.dz - 0.28], n: [f.nx, f.ny] };
          if (prev) sweep(m, prev, s, RAIL_PROF, RAIL_K);
          prev = s;
        }
      }
    }
    return n;
  }

  // ---- an overhead portal (view3d overheadLine) ---------------------------------------------------------
  // o: {x, y, z (the rail bed), n (across the line), mo (the masts' offset), tracks, zc (contact wire),
  // zm (messenger), zb (the beam), zt (the feeder on the mast tops)}: two steel pipe masts on concrete
  // footings, a truss beam clamped across them, at each track a hanger pipe with its insulator, the
  // messenger clamp and the registration arm out to the contact wire; a feeder insulator on each mast.
  const PORCELAIN = lin(0x6e3a24), GALV = lin(0x8e9496), CONC = lin(0xa9a8a2);
  function insulator(m, c, ax, len, r) {
    const prof = [[0, r * 0.35]], sheds = Math.max(2, Math.round(len / 0.06));
    for (let i = 0; i < sheds; i++) { const s = ((i + 0.5) / sheds) * len; prof.push([s - 0.012, r * 0.35], [s - 0.004, r], [s + 0.004, r], [s + 0.012, r * 0.35]); }
    prof.push([len, r * 0.35]);
    revolve(m, c, ax, prof, 10, PORCELAIN);
  }
  function portal(m, o) {
    const N = [o.n[0], o.n[1], 0], Tt = [-o.n[1], o.n[0], 0], at = (d, z) => [o.x + o.n[0] * d, o.y + o.n[1] * d, o.z + z], steel = lin(0x5d6266);
    for (const sg of [-1, 1]) {
      const d = o.mo * sg;
      rbox(m, at(d, 0.05), Tt, 0.32, N, 0.32, UP, 0.25, 0.03, CONC); // the footing
      rbox(m, at(d, 0.31), Tt, 0.2, N, 0.2, UP, 0.012, 0.004, steel); // the base plate
      revolve(m, at(d, 0), UP, [[0.32, 0.145], [o.zt - 0.52, 0.12], [o.zt - 0.51, 0.135], [o.zt - 0.46, 0.135], [o.zt - 0.45, 0.12], [o.zt + 0.1, 0.12], [o.zt + 0.11, 0]], 12, steel, [false, true]);
      // the beam's clamp on the mast
      rbox(m, at(d, o.zb), Tt, 0.17, N, 0.17, UP, 0.28, 0.02, shade(steel, 0.9));
      // the feeder's insulator on an arm out from the mast top
      const fa = at(d, o.zt - 0.2);
      tube(m, fa, add(fa, N, sg * 0.35), 0.03, 6, steel);
      insulator(m, add(fa, N, sg * 0.35), UP, 0.24, 0.06);
    }
    // the truss: four chords, verticals and diagonals in its two faces
    const L = o.mo, zb = o.zb;
    for (const e of [-0.11, 0.11]) for (const v of [-0.2, 0.2]) tube(m, add(at(-L, zb + v), Tt, e), add(at(L, zb + v), Tt, e), 0.032, 6, steel);
    const bays = Math.max(2, Math.round((2 * L) / 0.6));
    for (let i = 0; i <= bays; i++) {
      const d = -L + (2 * L * i) / bays;
      for (const e of [-0.11, 0.11]) {
        tube(m, add(at(d, zb - 0.2), Tt, e), add(at(d, zb + 0.2), Tt, e), 0.014, 5, steel);
        if (i < bays) tube(m, add(at(d, i % 2 ? zb + 0.2 : zb - 0.2), Tt, e), add(at(d + (2 * L) / bays, i % 2 ? zb - 0.2 : zb + 0.2), Tt, e), 0.012, 5, steel);
      }
    }
    // at each track: the hanger, its insulator, the messenger clamp, the registration arm to the contact wire
    for (const c of o.tracks) {
      tube(m, at(c, zb - 0.2), at(c, o.zm + 0.42), 0.03, 8, GALV);
      insulator(m, at(c, o.zm + 0.42), [0, 0, -1], 0.3, 0.075);
      rbox(m, at(c, o.zm + 0.06), Tt, 0.05, N, 0.03, UP, 0.05, 0.008, GALV);
      tube(m, at(c, o.zm + 0.06), at(c, o.zc + 0.18), 0.018, 6, GALV); // a dropper to the arm
      tube(m, at(c - 0.3, o.zc + 0.2), at(c + 0.25, o.zc + 0.03), 0.016, 6, GALV); // the registration arm
      rbox(m, at(c + 0.25, o.zc + 0.02), Tt, 0.04, N, 0.02, UP, 0.025, 0.006, shade(GALV, 0.8)); // its clamp on the wire
    }
  }

  // ---- a rolling typhoon shutter (view3d rollingShutters) -------------------------------------------
  // o: {x, y (the window's middle), z (its centre height), t, n, w, h, down (how far the curtain is
  // drawn, 0..1), col}: the housing over the window with its end caps, a channel rail down each side,
  // and the curtain's slats, each a little ridge, ending in a heavier bottom bar with its lock.
  // (beyond 20 m from the middle of the close level, dist: the housing, the rails and the curtain as
  // four plain blocks; there are hundreds in an Okinawan town)
  function shutterRoll(m, o, dist) {
    const F = frame([o.x, o.y, 0], o.t, o.n).use(m), { box } = F, k = o.col, hw = o.w / 2 + 0.05, top = o.z + o.h / 2, bot = o.z - o.h / 2;
    const hk = shade(k, 1.04), sk = shade(k, 0.9);
    if (dist > 20) {
      box(0, 0.125, top + 0.13, hw + 0.04, 0.12, 0.13, 0, hk);
      for (const sg of [-1, 1]) box(sg * hw, 0.065, (top + bot - 0.02) / 2, 0.032, 0.065, (top - bot + 0.02) / 2, 0, sk);
      if (o.down > 0) box(0, 0.11, top - (o.h * o.down) / 2, hw - 0.01, 0.012, (o.h * o.down) / 2, 0, k);
      return;
    }
    box(0, 0.125, top + 0.13, hw + 0.03, 0.12, 0.13, 0.045, hk); // the housing
    for (const sg of [-1, 1]) box(sg * (hw + 0.04), 0.125, top + 0.13, 0.012, 0.125, 0.135, 0.01, shade(k, 0.92)); // its end caps
    box(0, 0.24, top + 0.02, hw + 0.02, 0.008, 0.01, 0.003, shade(k, 0.8)); // the slot the curtain comes out of
    for (const sg of [-1, 1]) {
      const u = sg * hw, zc = (top + bot - 0.02) / 2, hz = (top - bot + 0.02) / 2;
      box(u, 0.012, zc, 0.032, 0.012, hz, 0, sk); // the rail's back
      for (const e of [-1, 1]) box(u + e * 0.026, 0.07, zc, 0.006, 0.065, hz, 0, sk); // its flanges
    }
    if (o.down > 0) {
      const h = o.h * o.down, z1 = top, z0 = top - h;
      box(0, 0.11, (z0 + 0.06 + z1) / 2, hw - 0.01, 0.008, (z1 - z0 - 0.06) / 2, 0, k);
      for (let z = z1 - 0.03; z > z0 + 0.05; z -= 0.06) box(0, 0.12, z + 0.012, hw - 0.012, 0.004, 0.006, 0, shade(k, 1.1)); // each slat's ridge
      box(0, 0.112, z0 + 0.03, hw - 0.01, 0.018, 0.03, 0.008, shade(k, 0.82)); // the bottom bar
      box(0, 0.132, z0 + 0.03, 0.03, 0.004, 0.018, 0.003, ALU); // its lock
      box(0, 0.135, z0 + 0.03, 0.004, 0.002, 0.008, 0, DARK);
    }
  }

  // ---- a shop's fabric awning (view3d shopAwning) ----------------------------------------------------
  // o: {a (the wall end at its start), t (along the wall), n (out from it), L (its length), D (its
  // reach), zA (its top at the wall), zL (its front edge), drop (the valance), col}: a steel frame (a
  // bar on the wall on its brackets, the front bar, arms out from the wall), the canvas over it
  // sagging a little between the arms, both sides of it; closed side flaps; the valance hanging from
  // the front bar with the shop's name in pale letters and a hem.
  function awning(m, o, dist) {
    const F = frame([o.a[0], o.a[1], 0], o.t, o.n).use(m), { P, box } = F, k = o.col, L = o.L, D = o.D, zA = o.zA, zL = o.zL;
    const under = shade(k, 0.62), steel = lin(0x3a3d40), pale = lin(0xf2efe6), near = dist < 40;
    const arms = Math.max(1, Math.ceil(L / 1.6)), cols = near ? Math.max(arms * 4, Math.ceil(L / 0.25)) : arms, rows = near ? 4 : 1;
    // the canvas: rows down the slope, columns along the wall; a sag between the arms
    const S = (u, f) => { const ph = (u / L) * arms, sag = near ? 0.035 * Math.sin(Math.PI * (ph - Math.floor(ph))) * Math.sin(Math.PI * f) : 0; return P(u, D * f, zA + (zL - zA) * f - sag); };
    const slope = unit([0, 0, 0].map((_, i) => (i === 2 ? D : 0) + F.N[i] * (zA - zL))), down = slope.map((v) => -v);
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const u0 = (L * i) / cols, u1 = (L * (i + 1)) / cols, f0 = j / rows, f1 = (j + 1) / rows;
      const A = S(u0, f0), B = S(u1, f0), C = S(u1, f1), Dd = S(u0, f1);
      m.quad(A, B, C, Dd, slope, k);
      m.quad(add(A, UP, -0.004), add(B, UP, -0.004), add(C, UP, -0.004), add(Dd, UP, -0.004), down, under);
    }
    // the side flaps (both faces), from the wall to the valance's foot
    for (const [u, sg] of [[0, -1], [L, 1]]) {
      const pts = [P(u, 0, zA), P(u, D, zL), P(u, D, zL - o.drop), P(u, 0, zA - Math.min(0.45, o.drop * 1.8))];
      m.quad(pts[0], pts[1], pts[2], pts[3], F.T.map((v) => v * sg), shade(k, 0.9));
      m.quad(pts[0], pts[1], pts[2], pts[3], F.T.map((v) => -v * sg), under);
    }
    // the frame
    tube(m, P(0, 0.03, zA - 0.03), P(L, 0.03, zA - 0.03), 0.02, 6, steel);
    tube(m, P(0, D - 0.02, zL - 0.02), P(L, D - 0.02, zL - 0.02), 0.022, 6, steel);
    for (let i = 0; i <= arms; i++) {
      const u = (L * i) / arms;
      tube(m, P(u, 0.03, zA - 0.06), P(u, D - 0.03, zL - 0.05), 0.016, 6, steel);
      box(u, 0.02, zA - 0.03, 0.04, 0.02, 0.07, 0.006, steel); // a bracket on the wall
    }
    // the valance, its hem and the shop's name
    box(L / 2, D + 0.004, zL - o.drop / 2, L / 2, 0.006, o.drop / 2, 0.003, shade(k, 0.95));
    box(L / 2, D + 0.012, zL - o.drop + 0.025, L / 2 - 0.02, 0.002, 0.012, 0, pale);
    if (near && o.name) {
      // an American shop's name across it
      paintText(m, P(L / 2, D + 0.012, zL - o.drop * 0.47), cross(F.N.map((v) => -v), UP), UP, F.N, o.name, Math.min(0.15, o.drop * 0.55), pale, L - 0.3);
    } else if (near) {
      // each letter a few brush strokes (a kanji's look, not a word), from the awning's own hash
      const n = Math.min(7, Math.max(2, Math.floor(L / 0.5))), lw = Math.min(0.12, o.drop * 0.5), zc = zL - o.drop * 0.45;
      for (let i = 0; i < n; i++) {
        const uc = L / 2 + (i - (n - 1) / 2) * lw * 1.6, hs = (q) => hash1(o.x * 1.3 + o.y * 0.7 + i * 5.1 + q);
        box(uc, D + 0.012, zc + lw * (0.3 - 0.6 * hs(1)), lw * 0.5, 0.002, 0.008, 0, pale); // a stroke across
        box(uc + lw * (0.3 - 0.6 * hs(2)), D + 0.012, zc, 0.008, 0.002, lw * 0.5, 0, pale); // one down
        if (hs(3) > 0.4) box(uc + lw * (hs(4) - 0.5) * 0.5, D + 0.012, zc + lw * (hs(5) - 0.5) * 0.7, lw * 0.3, 0.002, 0.007, 0, pale);
        if (hs(6) > 0.5) box(uc - lw * 0.25, D + 0.012, zc - lw * 0.2, 0.007, 0.002, lw * 0.28, 0, pale);
      }
    }
  }

  // ---- a station platform (view3d: closeHost().platformsNear()) --------------------------------------
  // o: {x, y (its middle), z (its top), t (along it), n (toward its track), pl (half its length), ch
  // (half the canopy's), posts (the canopy posts, along t from the middle), line (the line's colour),
  // jp}. The middle level's slab, canopy and tactile strip stay; laid over them, within R: the edge's
  // coping and the shadowed face under it; on a Japanese platform the yellow warning blocks (their
  // dots near the camera) and the inner guide line; rows of moulded seats; the station's name boards;
  // the canopy's round posts (the middle level's fold away) with their beams and the lights under it.
  function platform(m, o, x, y, R) {
    const F = frame([o.x, o.y, o.z], o.t, o.n).use(m), { box } = F;
    const along = (o.x - x) * o.t[0] + (o.y - y) * o.t[1], perp = (o.x - x) * o.n[0] + (o.y - y) * o.n[1], h2 = R * R - perp * perp;
    if (h2 <= 0) return false;
    const h = Math.sqrt(h2), u0 = Math.max(-o.pl, -along - h), u1 = Math.min(o.pl, -along + h);
    if (u1 <= u0) return false;
    const um = (u0 + u1) / 2, uh = (u1 - u0) / 2, camU = -along, camD = -perp;
    const coping = lin(0xd9d7d0), yel = lin(0xe2b81f), steel = lin(0x6a6e72), seatK = shade(o.line, 1.1), white = lin(0xf6f6f2), dark = lin(0x1e2022);
    box(um, 1.8 - 0.17, 0.012, uh, 0.2, 0.012, 0, coping); // the coping along the edge, over the track
    box(um, 1.81, -0.03, uh, 0.012, 0.05, 0, shade(coping, 0.85)); // its lip
    box(um, 1.806, -0.5, uh, 0.004, 0.42, 0, dark); // the shadowed face under it
    if (o.jp) {
      // the warning blocks (30 cm tiles, a joint between), their dots near the camera; the guide line inside
      for (let u = Math.ceil(u0 / 0.3) * 0.3; u < u1; u += 0.3) {
        box(u + 0.15, 1.15, 0.014, 0.145, 0.145, 0.006, 0, yel);
        if (Math.hypot(u - camU, 1.15 - camD) < 10) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) box(u + 0.05 + a * 0.1, 1.05 + b * 0.1, 0.023, 0.018, 0.018, 0.004, 0, shade(yel, 1.05));
      }
      box(um, 0.95, 0.02, uh, 0.015, 0.006, 0, yel);
    }
    // seats: a row of four moulded seats on a rail every 18 m, facing the track (a rural halt's: a
    // wooden bench, two planks on a pair of timber legs, every 12 m)
    if (o.rural) for (let u = -o.pl + 6; u < o.pl - 4; u += 12) {
      if (u < u0 + 1 || u > u1 - 1) continue;
      const wd = lin(0x8a6a48), leg = lin(0x5a4430);
      for (const e of [-0.75, 0.75]) box(u + e, -0.7, 0.21, 0.04, 0.17, 0.21, 0.008, leg);
      for (const pv of [-0.6, -0.8]) box(u, pv, 0.44, 0.95, 0.085, 0.022, 0.006, wd);
    }
    if (!o.rural) for (let u = -o.pl + 9; u < o.pl - 5; u += 18) {
      if (u < u0 + 1 || u > u1 - 1) continue;
      for (const e of [-0.8, 0.8]) box(u + e, -0.7, 0.22, 0.03, 0.03, 0.22, 0.008, steel);
      box(u, -0.7, 0.42, 1.0, 0.025, 0.025, 0.008, steel);
      for (let i = 0; i < 4; i++) {
        const su = u - 0.72 + i * 0.48;
        box(su, -0.68, 0.46, 0.21, 0.2, 0.025, 0.02, seatK); // the seat
        box(su, -0.86, 0.72, 0.21, 0.025, 0.22, 0.02, seatK); // its back
      }
    }
    // the station's name boards, facing the track: two posts, the white board, the line's band, the name
    for (const s of [-0.42, 0.42]) {
      const u = o.pl * s;
      if (u < u0 + 1 || u > u1 - 1) continue;
      for (const e of [-0.75, 0.75]) tube(m, F.P(u + e, -1.0, 0), F.P(u + e, -1.0, 2.55), 0.035, 8, steel);
      box(u, -0.98, 2.15, 0.85, 0.03, 0.36, 0.01, white);
      box(u, -0.945, 1.88, 0.83, 0.004, 0.06, 0, o.line);
      const n = Math.max(2, Math.min(5, (o.name || 'AB').length));
      for (let i = 0; i < n; i++) {
        const gu = u + (i - (n - 1) / 2) * 0.26, hs = (q) => hash1(o.x + i * 3.7 + q);
        box(gu, -0.945, 2.26 + 0.06 * (hs(1) - 0.5), 0.1, 0.004, 0.012, 0, dark);
        box(gu + 0.08 * (hs(2) - 0.5), -0.945, 2.24, 0.012, 0.004, 0.1, 0, dark);
        if (hs(3) > 0.4) box(gu, -0.945, 2.18, 0.07, 0.004, 0.01, 0, dark);
      }
      for (const e of [-0.5, 0.5]) box(u + e, -0.945, 2.02, 0.18, 0.004, 0.025, 0, shade(dark, 2.5)); // the next stations' names
    }
    // the canopy: its round posts, a beam across on each, a light under it every 4 m
    for (const k of o.posts) {
      if (k < u0 || k > u1) continue;
      revolve(m, F.P(k, 0, 0), UP, [[0, 0.16], [0.05, 0.16], [0.06, 0.11], [2.4, 0.11], [2.48, 0.0]], 10, steel, [false, false]);
      box(k, 0, 2.48, 0.08, 1.9, 0.06, 0.01, shade(steel, 0.9));
      box(k, 1.2, 2.3, 0.04, 0.04, 0.18, 0.01, steel);
      box(k, -1.2, 2.3, 0.04, 0.04, 0.18, 0.01, steel);
      // (a rural platform's: a knee brace from the post up to the beam either side)
      if (o.rural) for (const s of [-1, 1]) tube(m, F.P(k, s * 0.1, 1.85), F.P(k, s * 0.75, 2.42), 0.03, 6, steel);
    }
    for (let u = -o.ch + 2; u < o.ch - 1; u += 4) {
      if (u < u0 || u > u1) continue;
      box(u, 0.2, 2.42, 0.62, 0.06, 0.03, 0.01, lin(0xd0d2d4));
      box(u, 0.2, 2.385, 0.58, 0.035, 0.008, 0, lin(0xfffff4));
    }
    return true;
  }

  // ---- washing on a balcony (view3d jpBalconies) -----------------------------------------------------
  // o: {a, t, n (the wall's frame), d (the pole out from the wall), zp (its height), ua..ub (its
  // reach), items [{u, w, h, k}] (each piece of washing as the middle level hangs it), rail}: the
  // pole on two arms from the wall, each piece on a wire hanger, by its hash a shirt with sleeves, a
  // towel folded over the pole or trousers on a bar hanger; on some a round pinch hanger of socks.
  function laundry(m, o) {
    const F = frame([o.a[0], o.a[1], 0], o.t, o.n).use(m), { P, box } = F, silver = lin(0xb4b8bc), wire = lin(0x8a8e92), d = o.d, zp = o.zp;
    tube(m, P(o.ua - 0.12, d, zp), P(o.ub + 0.12, d, zp), 0.014, 8, silver); // the pole
    if (o.stand != null) {
      // (a rooftop drying deck's poles: each on two stands, a foot plate and a cup at the top)
      for (const u of [o.ua, o.ub]) {
        tube(m, P(u, d, o.stand), P(u, d, zp + 0.05), 0.018, 8, o.rail);
        box(u, d, o.stand + 0.01, 0.12, 0.12, 0.01, 0, o.rail);
        tube(m, P(u, d, zp + 0.05), P(u, d, zp - 0.03), 0.026, 8, o.rail);
      }
    } else for (const u of [o.ua - 0.05, o.ub + 0.05]) {
      tube(m, P(u, 0.02, zp + 0.28), P(u, d, zp + 0.02), 0.011, 6, o.rail); // an arm from the wall
      box(u, 0.01, zp + 0.28, 0.035, 0.01, 0.06, 0.004, o.rail); // its plate
      tube(m, P(u, d, zp + 0.035), P(u, d, zp - 0.02), 0.022, 8, o.rail); // the cup the pole sits in
    }
    o.items.forEach((it, i) => {
      const hs = (q) => hash1(o.x * 1.7 + o.y * 0.3 + i * 4.1 + q), kind = hs(1), k = it.k, k2 = shade(k, 0.9), lean = (hs(2) - 0.5) * 0.04;
      const top = zp - 0.05, dd = d + lean;
      if (kind < 0.45) {
        // a shirt on a wire hanger: the hook, the hanger's shoulders, the body and the sleeves
        tube(m, P(it.u, d, zp + 0.015), P(it.u, d, zp - 0.045), 0.003, 4, wire);
        tube(m, P(it.u - it.w, dd, top - 0.07), P(it.u, d, zp - 0.045), 0.003, 4, wire);
        tube(m, P(it.u + it.w, dd, top - 0.07), P(it.u, d, zp - 0.045), 0.003, 4, wire);
        const hb = Math.min(it.h, 0.7);
        box(it.u, dd, top - 0.07 - hb / 2, it.w * 0.92, 0.008, hb / 2, 0, k);
        box(it.u, dd + 0.009, top - 0.1, 0.05, 0.002, 0.025, 0, k2); // the collar
        for (const s of [-1, 1]) {
          const c = P(it.u + s * (it.w * 0.92 + 0.07), dd, top - 0.07 - 0.13);
          rbox(m, c, unit(add(F.T.map((v) => v * s), UP, -0.9)), 0.13, F.N, 0.008, unit(add(UP, F.T.map((v) => v * s), 0.9)), 0.08, 0, k);
        }
      } else if (kind < 0.8) {
        // a towel over the pole: the two halves hanging either side of it, their hems
        const hb = Math.min(it.h * 0.7, 0.55);
        for (const s of [-1, 1]) {
          box(it.u, d + s * 0.022, zp - hb / 2, it.w, 0.005, hb / 2, 0, s > 0 ? k : k2);
          box(it.u, d + s * 0.025, zp - hb + 0.02, it.w, 0.002, 0.012, 0, shade(k, 0.8));
        }
        box(it.u, d, zp + 0.016, it.w, 0.024, 0.004, 0, k); // over the top
      } else {
        // trousers on a bar hanger: the hook, the bar, the waistband, the two legs
        tube(m, P(it.u, d, zp + 0.015), P(it.u, d, zp - 0.06), 0.003, 4, wire);
        tube(m, P(it.u - it.w, dd, zp - 0.06), P(it.u + it.w, dd, zp - 0.06), 0.004, 4, wire);
        const hb = Math.max(0.6, Math.min(it.h * 1.3, 0.95));
        box(it.u, dd, zp - 0.1, it.w * 0.9, 0.01, 0.04, 0, k2);
        for (const s of [-1, 1]) box(it.u + s * it.w * 0.45, dd, zp - 0.14 - hb / 2, it.w * 0.42, 0.009, hb / 2, 0, k);
      }
    });
    if (hash1(o.x + o.y) < 0.35 && o.ub - o.ua > 1.4) {
      // a round pinch hanger at the pole's far end: its hook, the ring, the pegs and socks and cloths
      const u = o.ub - 0.15, c = P(u, d, zp - 0.3);
      tube(m, P(u, d, zp + 0.015), c, 0.003, 4, wire);
      ring(m, c, UP, 0.17, 0.006, 16, lin(0xe8e4dc));
      for (let j = 0; j < 8; j++) {
        const a = (j / 8) * Math.PI * 2, px = Math.cos(a) * 0.17, py = Math.sin(a) * 0.17, kk = lin([0xf2f0ea, 0x3a3c40, 0x8fb0d0, 0xe8b0b8][j % 4]);
        const q = add(add(c, F.T, px), F.N, py);
        rbox(m, add(q, UP, -0.012), F.T, 0.008, F.N, 0.008, UP, 0.012, 0, lin(0xd84a4a)); // a peg
        rbox(m, add(q, UP, -0.1), F.T, 0.035, F.N, 0.004, UP, 0.08, 0, kk); // a sock or a cloth
      }
    }
  }

  // ---- American street furniture (furniture.js streetPropsOn) ----------------------------------------
  // o: {x, y, z (the ground), nx, ny (to the road), tx, ty (along it), ...}
  const sFrame = (m, o) => frame([o.x, o.y, o.z], [o.tx, o.ty], [o.nx, o.ny]).use(m);
  // a fire hydrant: the flange and its bolts, the barrel with a ring top and bottom, the bonnet with
  // the pentagon operating nut, two hose nozzles at the sides and the big pumper nozzle to the road,
  // each with its cap, nut and chain
  function hydrant(m, o) {
    const F = sFrame(m, o), { P, T, N } = F, k = lin(o.body), kc = lin(o.cap), iron = lin(0x3a3c3e);
    revolve(m, P(0, 0, 0), UP, [[0, 0.17], [0.05, 0.17], [0.05, 0.13], [0.07, 0.12]], 28, shade(k, 0.85), [false, true]); // the flange
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; tube(m, P(Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0.05), P(Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0.07), 0.012, 8, iron); }
    revolve(m, P(0, 0, 0.07), UP, [[0, 0.115], [0.04, 0.115], [0.045, 0.105], [0.4, 0.1], [0.405, 0.12], [0.44, 0.12]], 28, k, [false, false]); // the barrel
    revolve(m, P(0, 0, 0.51), UP, [[0, 0.125], [0.03, 0.125], [0.06, 0.11], [0.1, 0.075], [0.13, 0.03], [0.135, 0.001]], 28, kc, [true, false]); // the bonnet
    tube(m, P(0, 0, 0.62), P(0, 0, 0.68), 0.03, 5, kc); // the operating nut (a pentagon)
    const nozzle = (dir, r, len, z) => {
      const a = add(P(0, 0, z), dir, 0.08), b = add(a, dir, len);
      tube(m, a, b, r, 20, k, r, [false, false]);
      tube(m, b, add(b, dir, 0.012), r + 0.012, 20, shade(k, 0.9)); // its collar
      revolve(m, add(b, dir, 0.012), dir, [[0, r + 0.008], [0.05, r + 0.008], [0.055, r - 0.01]], 20, kc, [false, true]); // the cap
      tube(m, add(b, dir, 0.065), add(b, dir, 0.085), r * 0.5, 5, kc); // its nut
      // the chain hanging from the cap to the barrel
      const c0 = add(add(b, dir, 0.02), UP, -r), c1 = add(add(P(0, 0, z - 0.1), dir, 0.1), UP, 0);
      for (let j = 0; j < 4; j++) { const q = add(add(c0, sub(c1, c0), j / 4), UP, -0.03 * Math.sin((j / 4) * Math.PI)); ring(m, q, unit(cross(dir, UP)), 0.01, 0.0025, 8, iron); }
    };
    nozzle(T, 0.04, 0.06, 0.38);
    nozzle(T.map((x) => -x), 0.04, 0.06, 0.38);
    nozzle(N, 0.06, 0.05, 0.34);
    // snow country (o.flag): a fibreglass marker rod clamped to the barrel, a red reflective band
    // and a flag at the top, so the plough and the firemen find it under the snow
    if (o.flag) {
      const rod = lin(0xd8402a), refl = lin(0xf0eee4), base = add(P(0, 0, 0.2), T, 0.13);
      tube(m, base, add(base, UP, 1.55), 0.009, 8, rod);
      for (const z of [0.25, 0.48]) tube(m, add(P(0, 0, z), T, 0.12), add(P(0, 0, z), T, 0.135), 0.03, 8, iron); // the clamps
      tube(m, add(base, UP, 1.2), add(base, UP, 1.32), 0.012, 8, refl);
      const top = add(base, UP, 1.55), fN = unit(cross(UP, N));
      m.quad(top, add(top, UP, -0.14), add(add(top, UP, -0.14), N, 0.2), add(top, N, 0.2), fN, lin(0xff5a1a));
      m.quad(add(top, N, 0.2), add(add(top, UP, -0.14), N, 0.2), add(top, UP, -0.14), top, fN.map((x) => -x), lin(0xff5a1a));
    }
  }
  // a bear-proof can (Jackson, o.bear): a steel bin clad in vertical timber slats, a steel hood with
  // a recessed latch over the opening (a paw can't work it), on a concrete pad
  function bearCan(m, o) {
    const F = sFrame(m, o), { box } = F, woodK = lin(0x6a4a32), steel = lin(0x3a3c3e), dk = lin(0x1c1d1e), conc = lin(0xa8a39a);
    box(0, 0, 0.04, 0.5, 0.42, 0.04, 0.01, conc); // the pad
    box(0, 0, 0.58, 0.4, 0.32, 0.5, 0.01, dk); // the bin
    wood(m, UP, () => {
    for (let i = 0; i < 9; i++) box(-0.36 + i * 0.09, -0.335, 0.58, 0.04, 0.012, 0.5, 0.004, shade(woodK, 0.9 + ((i * 7) % 5) * 0.05)); // the slats along the front
    for (let i = 0; i < 9; i++) box(-0.36 + i * 0.09, 0.335, 0.58, 0.04, 0.012, 0.5, 0.004, shade(woodK, 0.9 + ((i * 3) % 5) * 0.05));
    for (let i = 0; i < 7; i++) for (const u of [-0.415, 0.415]) box(u, -0.27 + i * 0.09, 0.58, 0.012, 0.04, 0.5, 0.004, shade(woodK, 0.92 + ((i * 5) % 4) * 0.05));
    }); // (the slats' grain runs up them)
    for (const z of [0.2, 0.96]) box(0, 0, z, 0.43, 0.35, 0.02, 0.004, steel); // the bands
    box(0, 0.02, 1.13, 0.44, 0.36, 0.05, 0.02, steel); // the hood
    box(0, -0.2, 1.06, 0.38, 0.16, 0.035, 0.01, steel); // its front lip over the opening
    box(0, -0.37, 1.05, 0.12, 0.012, 0.03, 0.005, dk); // the recessed latch
    box(0, -0.36, 1.05, 0.08, 0.008, 0.012, 0.003, lin(0x8a8e92)); // its bar
  }
  // a city litter can: a domed lid with its slot, a ring of steel slats round a dark liner, hoops
  function trash(m, o) {
    if (o.bear) return bearCan(m, o);
    const F = sFrame(m, o), { P, N } = F, k = lin(0x2a4232), dk = lin(0x141816);
    revolve(m, P(0, 0, 0), UP, [[0, 0.24], [0.06, 0.25], [0.84, 0.25]], 24, dk, [false, false]); // the liner
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2, r = [Math.cos(a), Math.sin(a), 0], t = [-Math.sin(a), Math.cos(a), 0];
      rbox(m, add(P(0, 0, 0.45), r, 0.275), t, 0.022, r, 0.006, UP, 0.4, 0.002, k); // a slat
    }
    for (const z of [0.06, 0.45, 0.84]) revolve(m, P(0, 0, z - 0.02), UP, [[0, 0.29], [0.04, 0.29]], 28, shade(k, 1.1), [false, false]); // the hoops
    revolve(m, P(0, 0, 0.86), UP, [[0, 0.3], [0.03, 0.3], [0.1, 0.25], [0.16, 0.14], [0.19, 0.001]], 28, k, [true, false]); // the lid
    rbox(m, add(P(0, 0, 0.93), N, -0.22), [-N[1], N[0], 0], 0.12, unit([-N[0], -N[1], 0.9]), 0.004, unit(cross([-N[1], N[0], 0], [-N[0], -N[1], 0.9])), 0.045, 0.01, dk); // the slot
    tube(m, P(0, 0, 1.05), P(0, 0, 1.08), 0.03, 12, shade(k, 1.1)); // the knob
  }
  // newspaper and free-paper boxes side by side, fronts to the sidewalk: each on its pedestal, a
  // sloped top, a window with the paper behind it, the coin box, the handle, a coloured header
  const NEWSK = [0xc23a2c, 0x2f5fa8, 0xe8e4d8, 0x3a8a4a, 0xe0b62a, 0x2a2c30, 0xd8742a].map(lin);
  function newsbox(m, o) {
    const F = sFrame(m, o), { box } = F, steel = lin(0x6a6e72), paper = lin(0xe8e4da), glass = lin(0x1e2a30);
    for (let j = 0; j < o.n; j++) {
      const u = (j - (o.n - 1) / 2) * 0.52, k = NEWSK[(o.seed + j * 3) % NEWSK.length], tall = (o.seed + j) % 3 === 0;
      const h = tall ? 0.62 : 0.48, zb = 0.34;
      box(u, 0, zb + h / 2, 0.23, 0.2, h / 2, 0.012, k); // the body
      box(u, 0.03, zb + h + 0.03, 0.235, 0.17, 0.03, 0.01, shade(k, 0.85)); // the sloped top (stepped)
      box(u, -0.2, zb + h - 0.06, 0.2, 0.006, 0.045, 0.003, shade(k, 0.7)); // the header band
      box(u, -0.202, zb + h * 0.48, 0.18, 0.004, h * 0.26, 0.004, glass); // the window
      box(u - 0.02, -0.198, zb + h * 0.46, 0.13, 0.003, h * 0.2, 0, paper); // the paper behind it
      for (let l = 0; l < 4; l++) box(u - 0.02, -0.2, zb + h * 0.56 - l * 0.035, 0.1, 0.002, 0.006, 0, lin(0x6a6a6a)); // its headline
      box(u + 0.15, -0.205, zb + h - 0.13, 0.05, 0.012, 0.05, 0.006, steel); // the coin box
      box(u, -0.215, zb + 0.06, 0.08, 0.012, 0.012, 0.006, steel); // the pull handle
      box(u, 0, zb - 0.015, 0.2, 0.17, 0.015, 0.004, steel); // the plate under it
      tube(m, F.P(u, 0, 0), F.P(u, 0, zb - 0.03), 0.035, 8, steel); // the pedestal
      box(u, 0, 0.012, 0.13, 0.13, 0.012, 0.004, steel); // its foot
    }
  }
  // a blue collection box: four legs, the box with its rounded top, the pull-down chute, a placard
  function mailbox(m, o) {
    const F = sFrame(m, o), { P, T, N, box } = F, k = lin(0x23438a), dk = lin(0x1c2024), white = lin(0xe8e6e0);
    for (const u of [-0.21, 0.21]) for (const d of [-0.19, 0.19]) box(u, d, 0.1, 0.03, 0.03, 0.1, 0.006, dk); // the legs
    box(0, 0, 0.6, 0.26, 0.24, 0.4, 0.015, k); // the box
    revolve(m, P(-0.26, 0, 1.0), T, [[0, 0.24], [0.52, 0.24]], 12, k, [false, false], Math.PI, Math.PI * 2); // the rounded top (basis(T)'s v points down)
    for (const s of [-1, 1]) for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI, b = ((i + 1) / 12) * Math.PI;
      m.tri(P(s * 0.26, 0, 1.0), P(s * 0.26, Math.cos(a) * 0.24, 1.0 + Math.sin(a) * 0.24), P(s * 0.26, Math.cos(b) * 0.24, 1.0 + Math.sin(b) * 0.24), T.map((x) => x * s), shade(k, 0.94)); // its end
    }
    box(0, -0.245, 0.95, 0.18, 0.02, 0.08, 0.01, shade(k, 0.85)); // the chute's pull-down door
    box(0, -0.27, 0.98, 0.06, 0.012, 0.012, 0.006, dk); // its handle
    box(0, -0.245, 0.62, 0.14, 0.004, 0.09, 0.004, white); // the placard
    for (let l = 0; l < 3; l++) box(0, -0.25, 0.66 - l * 0.035, 0.1, 0.002, 0.006, 0, lin(0x606468));
    box(0, -0.245, 0.3, 0.2, 0.004, 0.12, 0.006, shade(k, 0.8)); // the collection door
    tube(m, add(P(0.12, -0.25, 0.3), N, 0), add(P(0.12, -0.27, 0.3), N, 0), 0.018, 8, lin(0xb8bcc0)); // its lock
  }
  // a house's own mailbox at the kerb (furniture.js 'postbox'): a 4x4 post (painted timber, or a
  // black steel post with a scrolled brace), a support arm, the arched tunnel box with its door to
  // the road, a pull, the red flag on its side, the house number on the post
  // a sidewalk bench (furniture.js streetProps 'bench'), its back to the kerb (+N), facing the
  // walk: three seat slats and three back slats of hardwood on two cast-iron end frames, each a
  // pair of legs on feet, a curved arm on top, bolted to the walk
  function bench(m, o) {
    const F = sFrame(m, o), { P, box } = F, wd = lin(0x7a5236), iron = lin(0x24262a);
    for (let i = 0; i < 3; i++) box(0, -0.12 + i * 0.12, 0.44, 0.9, 0.05, 0.018, 0.008, i % 2 ? shade(wd, 0.92) : wd);
    for (let i = 0; i < 3; i++) box(0, 0.2 + i * 0.012, 0.56 + i * 0.13, 0.9, 0.016, 0.05, 0.008, i % 2 ? shade(wd, 0.92) : wd);
    for (const u of [-0.78, 0.78]) {
      box(u, -0.15, 0.21, 0.025, 0.025, 0.21, 0.01, iron); // the front leg
      box(u, 0.18, 0.4, 0.025, 0.025, 0.4, 0.01, iron); // the back leg, up to carry the back
      box(u, 0.02, 0.41, 0.025, 0.18, 0.02, 0.01, iron); // the seat rail
      box(u, -0.15, 0.015, 0.05, 0.06, 0.015, 0.008, iron); box(u, 0.18, 0.015, 0.05, 0.06, 0.015, 0.008, iron); // the feet
      tube(m, P(u, -0.2, 0.62), P(u, 0.16, 0.66), 0.018, 10, iron, 0.018); // the arm
      tube(m, P(u, -0.17, 0.42), P(u, -0.2, 0.62), 0.016, 10, iron, 0.016); // its support
      for (const d of [-0.15, 0.18]) revolve(m, P(u + 0.03, d, 0.03), UP, [[0, 0.01], [0.012, 0.008], [0.014, 0.001]], 6, shade(iron, 1.3), [false, false]); // the bolts
    }
  }
  // a bus stop (furniture.js streetProps 'busstop'): the stop's flag on a round pole, a blue plate
  // with a bus and the route number, a timetable case below; where the walk is wide, a shelter: a
  // steel frame of round posts, a flat roof with a fascia, glass back and end panels in frames, a
  // perch bench along the back, open to the kerb (+N)
  function busstop(m, o) {
    const F = sFrame(m, o), { P, T, N, box } = F, steel = lin(0x3a3d42), pole = lin(0x8a8d90), blue = lin(0x1f5fa8), white = lin(0xf4f2ec), glass = lin(0x9ab0b8);
    const pu = o.shelter ? 2.05 : 0, pd = o.shelter ? 0.55 : 0;
    tube(m, P(pu, pd, 0), P(pu, pd, 2.95), 0.035, 12, pole, 0.03);
    disc(m, P(pu, pd, 2.95), UP, 0.03, 12, pole);
    box(pu, pd, 2.6, 0.012, 0.3, 0.25, 0.01, blue); // the plate
    for (const sd of [-1, 1]) {
      box(pu + sd * 0.014, pd, 2.7, 0.002, 0.12, 0.07, 0.01, white); // the bus symbol's panel (the plate faces along the street)
      box(pu + sd * 0.017, pd, 2.72, 0.002, 0.09, 0.025, 0.004, blue); // the bus: its window band
      for (const dd of [-0.06, 0.06]) box(pu + sd * 0.017, pd + dd, 2.655, 0.002, 0.018, 0.018, 0.008, blue); // its wheels
      { const out = T.map((x) => x * sd); paintText(m, P(pu + sd * 0.016, pd, 2.48), cross(out.map((v) => -v), UP), UP, out, String(o.route || 1), 0.11, white, 0.2); }
    }
    box(pu, pd, 1.5, 0.03, 0.12, 0.2, 0.01, steel); // the timetable case
    if (!o.shelter) return;
    for (const u of [-1.5, 1.5]) for (const d of [-0.55, 0.55]) tube(m, P(u, d, 0), P(u, d, 2.4), 0.04, 12, steel, 0.04);
    box(0, 0, 2.44, 1.64, 0.74, 0.04, 0.01, steel); // the roof
    box(0, 0.74, 2.38, 1.64, 0.02, 0.08, 0.005, white); // its fascia at the kerb
    box(0, -0.55, 1.3, 1.46, 0.006, 0.95, 0, glass); // the glass back
    for (const u of [-1.5, 1.5]) box(u, -0.05, 1.3, 0.006, 0.48, 0.95, 0, glass); // the ends
    for (const z of [0.35, 2.25]) box(0, -0.55, z, 1.46, 0.02, 0.02, 0.005, steel); // the back's rails
    for (let i = 0; i < 3; i++) box(0, -0.42 + i * 0.09, 0.46, 1.2, 0.04, 0.012, 0.005, lin(0x6a6d70)); // the bench slats
    for (const u of [-1.0, 1.0]) box(u, -0.33, 0.22, 0.02, 0.14, 0.22, 0.005, steel); // its legs
  }
  function postbox(m, o) {
    const F = sFrame(m, o), { P, T, N, box } = F, r1 = hash1(o.seed + 1), lamp = o.style === 'lamp', steel = o.style === 'steel' || lamp, rural = o.style === 'rural';
    const postK = steel ? lin(0x1e2022) : rural ? lin(0x7a6248) : lin(r1 < 0.6 ? 0xece8de : 0x6a5a48);
    const boxK = rural ? lin(0xb8bcc0) : lin([0x1e2022, 0x1e2022, 0xe8e6e0, 0x2e4a34, 0x6a2a24][Math.floor(hash1(o.seed + 2) * 5)]);
    if (lamp) {
      // a lamp post at the end of the walk, the box on an arm off it: a fluted base, the round post,
      // a coach lantern on top (four corner posts round its frosted glass, a hipped cap, a finial)
      revolve(m, P(0, 0, 0), UP, [[0, 0.09], [0.03, 0.085], [0.06, 0.06], [0.22, 0.05], [0.26, 0.04]], 12, postK, [false, true]);
      tube(m, P(0, 0, 0.2), P(0, 0, 1.92), 0.038, 12, postK);
      revolve(m, P(0, 0, 1.9), UP, [[0, 0.04], [0.03, 0.07], [0.05, 0.1], [0.06, 0.001]], 4, postK, [false, true], Math.PI / 4, Math.PI / 4 + Math.PI * 2); // the lantern's seat
      box(0, 0, 2.11, 0.085, 0.085, 0.15, 0.001, lin(0xf0e4bc)); // its frosted glass
      for (const a of [-1, 1]) for (const b2 of [-1, 1]) box(a * 0.088, b2 * 0.088, 2.11, 0.012, 0.012, 0.16, 0.003, postK); // the corner posts
      revolve(m, P(0, 0, 2.26), UP, [[0, 0.14], [0.02, 0.14], [0.12, 0.03], [0.14, 0.001]], 4, postK, [true, false], Math.PI / 4, Math.PI / 4 + Math.PI * 2); // the cap
      revolve(m, P(0, 0, 2.39), UP, [[0, 0.02], [0.03, 0.025], [0.06, 0.001]], 8, postK, [true, false]); // the finial
    } else if (steel) { tube(m, P(0, 0, 0), P(0, 0, 1.02), 0.04, 12, postK); revolve(m, P(0, 0, 1.0), UP, [[0, 0.05], [0.04, 0.05], [0.04, 0.001]], 12, postK, [false, true]); }
    else {
      box(0, 0, 0.51, 0.045, 0.045, 0.51, 0.006, postK); // the post
      revolve(m, P(0, 0, 1.02), UP, [[0, 0.06], [0.02, 0.06], [0.05, 0.03], [0.06, 0.001]], 4, postK, [true, false], Math.PI / 4, Math.PI / 4 + Math.PI * 2); // its cap
    }
    box(0, 0.12, 0.99, 0.035, 0.17, 0.02, 0.004, postK); // the arm under the box
    if (steel && !lamp) for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 0.5, b2 = ((i + 1) / 6) * Math.PI * 0.5; tube(m, P(0, 0.04 + (1 - Math.cos(a)) * 0.18, 0.79 + Math.sin(a) * 0.18), P(0, 0.04 + (1 - Math.cos(b2)) * 0.18, 0.79 + Math.sin(b2) * 0.18), 0.009, 6, postK); } // the curved brace from the post up under the arm
    // the box: a flat floor, straight sides and an arched top, 48 cm long, its door at the road end
    const L = 0.48, W = 0.085, zb = 1.01, c0 = P(0, -0.12, zb + 0.1);
    const nb = N.map((x) => -x);
    revolve(m, add(c0, UP, 0), N, [[0, W], [L, W]], 14, boxK, [false, false], Math.PI, Math.PI * 2); // the arched top (basis' v points down)
    for (const s of [-1, 1]) box(s * W, -0.12 + L / 2, zb + 0.05, 0.003, L / 2, 0.05, 0.002, boxK); // the straight sides
    box(0, -0.12 + L / 2, zb + 0.002, W, L / 2, 0.003, 0.001, shade(boxK, 0.8)); // the floor
    // the back, and the door at the road end, each an arch over a square
    const end = (y, k, d) => { box(0, y, zb + 0.05, W, 0.005, 0.05, 0.002, k); for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI, b2 = ((i + 1) / 14) * Math.PI, cc = P(0, y, zb + 0.1); m.tri(cc, P(Math.cos(a) * W, y, zb + 0.1 + Math.sin(a) * W), P(Math.cos(b2) * W, y, zb + 0.1 + Math.sin(b2) * W), d, k); m.tri(cc, P(Math.cos(b2) * W, y, zb + 0.1 + Math.sin(b2) * W), P(Math.cos(a) * W, y, zb + 0.1 + Math.sin(a) * W), d.map((x) => -x), k); } };
    end(-0.12, boxK, nb); end(-0.12 + L + 0.006, shade(boxK, 0.92), N);
    box(0, -0.12 + L + 0.016, zb + 0.15, 0.022, 0.008, 0.008, 0.003, lin(0xb8bcc0)); // the door's pull
    // the red flag, down, on the side away from the drive
    const fs = hash1(o.seed + 3) < 0.5 ? 1 : -1, up = hash1(o.seed + 4) < 0.25;
    box(fs * (W + 0.008), 0.0, zb + 0.1, 0.004, 0.01, 0.01, 0.002, lin(0x3a3c3e)); // its pivot
    if (up) { box(fs * (W + 0.012), 0.0, zb + 0.22, 0.003, 0.012, 0.11, 0.001, lin(0xc8282a)); box(fs * (W + 0.012), 0.035, zb + 0.3, 0.003, 0.04, 0.03, 0.001, lin(0xc8282a)); }
    else { box(fs * (W + 0.012), 0.11, zb + 0.1, 0.003, 0.11, 0.012, 0.001, lin(0xc8282a)); box(fs * (W + 0.012), 0.19, zb + 0.135, 0.003, 0.03, 0.04, 0.001, lin(0xc8282a)); }
    // the house number down the post's road face, in reflective digits
    if (!steel) paintText(m, add(P(0, 0.047, 0.72), UP, 0), T.map((x) => -x), UP, N, String(100 + (o.seed % 8900)), 0.03, lin(rural ? 0xf0e8d0 : 0x1e2022), 0.08);
  }
  // New York's kerbside rubbish: a heap of tied bags, black and clear (paper showing through), each a
  // lumpy round sack with its knotted neck, the later ones lying on the first
  function bags(m, o) {
    const F = sFrame(m, o), { P } = F, h1 = (i, q) => { const v = Math.sin((o.seed % 9973) * 0.13 + i * 7.31 + q * 3.7) * 43758.5; return v - Math.floor(v); };
    for (let j = 0; j < o.n; j++) {
      const a = (o.seed * 0.37 + j * 2.4) % 6.283, rr = 0.12 + ((o.seed >> j) % 5) * 0.06, top = j > 3;
      const c = P(Math.cos(a) * rr, Math.sin(a) * rr * 0.7, top ? 0.42 : 0), clear = j % 3 === 2;
      const k = clear ? lin(0xb8bcbc) : lin(0x18191b), s = 0.82 + h1(j, 1) * 0.4, tilt = unit([(h1(j, 2) - 0.5) * 0.6, (h1(j, 3) - 0.5) * 0.6, 1]);
      revolve(m, c, tilt, [[0, 0.04 * s], [0.06, 0.2 * s], [0.18, 0.25 * s], [0.32, 0.22 * s], [0.42, 0.12 * s], [0.47, 0.03], [0.53, 0.035], [0.56, 0.001]], 9, k, [true, false], h1(j, 4) * 6, h1(j, 4) * 6 + Math.PI * 2);
      if (clear) revolve(m, add(c, tilt, 0.08), tilt, [[0, 0.17 * s], [0.2, 0.2 * s]], 7, lin(0xe8e0c8), [false, true]); // what shows through it
    }
  }
  // a parking meter: the post, the head's housing with its domed windows both ways, coin slot,
  // card slot and the little display
  function meter(m, o) {
    const F = sFrame(m, o), { P, N, box } = F, grey = lin(0x5a5e62), head = lin(0x6e747c), glass = lin(0x2a3640);
    tube(m, P(0, 0, 0), P(0, 0, 1.02), 0.032, 18, grey);
    revolve(m, P(0, 0, 0), UP, [[0, 0.07], [0.03, 0.06], [0.05, 0.035]], 18, grey, [false, true]); // its foot
    box(0, 0, 1.06, 0.06, 0.06, 0.04, 0.01, grey); // the collar
    box(0, 0, 1.24, 0.1, 0.075, 0.15, 0.03, head); // the housing
    revolve(m, P(0, 0, 1.38), UP, [[0, 0.09], [0.04, 0.07], [0.06, 0.001]], 20, head, [false, false]); // the cap
    for (const s of [-1, 1]) {
      const c = add(P(0, 0, 1.3), N, s * 0.078);
      revolve(m, c, N.map((x) => x * s), [[0, 0.06], [0.015, 0.055], [0.025, 0.03], [0.028, 0.001]], 20, glass, [false, false]); // a domed window
      box(0.04, s * 0.078, 1.17, 0.025, 0.006, 0.012, 0.002, lin(0x1a1c1e)); // the coin slot
      box(-0.035, s * 0.078, 1.17, 0.03, 0.006, 0.008, 0.002, lin(0x1a1c1e)); // the card slot
      box(0, s * 0.077, 1.12, 0.045, 0.004, 0.02, 0, lin(0x8ab88a)); // the display
    }
    if (o.i % 4 === 1) box(0, -0.085, 1.3, 0.05, 0.002, 0.04, 0, lin(0xd83a2a)); // an expired flag
  }

  // ---- American fronts (view3d.js usFront, windowAcs, roofUnits) ------------------------------------
  // a sidewalk A-frame: two framed boards leaning together, hinged at the top, their faces to the
  // passers-by (along the wall), a chalkboard or a white board with lines of lettering on each
  function aframe(m, o) {
    const F = frame([o.x, o.y, o.z], o.t, o.n).use(m), { P, T, N } = F, r = (j) => hash1(o.seed + j * 7.13);
    const wood = lin(r(1) < 0.6 ? 0x6a4a30 : 0x1e2022), chalk = r(2) < 0.7, slate = chalk ? lin(0x1e2824) : lin(0xf0eee8); // (a chalkboard, or a white board in marker)
    const CH = [0xf2f0e8, 0xf2d24a, 0xf28a8a, 0x8ad0f2, 0xa8e08a].map(lin), H = 0.92, spread = 0.2;
    for (const s of [-1, 1]) {
      const top = P(0, 0, H), foot = P(s * spread, 0, 0), up = unit(sub(top, foot)), nrm = unit(cross(N, up)), out = nrm[0] * T[0] * s + nrm[1] * T[1] * s < 0 ? nrm.map((x) => -x) : nrm;
      const C = add(foot, sub(top, foot), 0.5), L = Math.hypot(...sub(top, foot)) / 2;
      // the frame: two stiles and the rails
      for (const e of [-1, 1]) rbox(m, add(C, N, e * 0.27), N, 0.025, up, L, out, 0.014, 0.004, wood);
      for (const e of [-1, 1]) rbox(m, add(C, up, e * (L - 0.03)), N, 0.25, up, 0.03, out, 0.014, 0.004, wood);
      const face = add(C, out, 0.006);
      rbox(m, add(face, up, 0.02), N, 0.245, up, L - 0.07, out, 0.004, 0, slate); // the board
      // the lettering: a header line, then lines of smaller words, a price or a doodle
      const lines = 3 + Math.floor(r(3 + s) * 3);
      for (let l = 0; l < lines; l++) {
        const k = l === 0 ? (chalk ? CH[1 + Math.floor(r(4 + s) * 4)] : lin(0xc83a32)) : chalk ? CH[0] : lin(0x2a2c30), w = l === 0 ? 0.18 : 0.08 + r(5 + l + s) * 0.1;
        rbox(m, add(add(face, out, 0.006), up, L - 0.16 - l * 0.1), N, w, up, l === 0 ? 0.022 : 0.011, out, 0.002, 0, k);
      }
      if (r(9 + s) < 0.5) ring(m, add(add(add(face, out, 0.006), up, -L + 0.2), N, 0.12), out, 0.05, 0.006, 10, CH[2]); // a doodle
    }
    tube(m, P(0, -0.27, H), P(0, 0.27, H), 0.012, 6, lin(0x6a6e72)); // the hinge
    for (const e of [-1, 1]) tube(m, P(-spread * 0.45, e * 0.27, 0.42), P(spread * 0.45, e * 0.27, 0.42), 0.004, 4, lin(0x8a8e92)); // the stays
  }
  // a cafe's bistro table and its two chairs: a round top on a pedestal and foot, cane-coloured seats
  // on bent legs, the backs a hoop with slats; a cup, a little vase or a menu card on some tables
  function cafe(m, o) {
    const F = frame([o.x, o.y, o.z], o.t, o.n).use(m), { P, T, N } = F, r = (j) => hash1(o.seed + j * 5.71);
    const metal = lin(r(1) < 0.5 ? 0x1e2022 : 0x3a4a3a), top = lin(r(2) < 0.5 ? 0xece8e0 : 0x8a8e92), cane = lin(r(3) < 0.5 ? 0xb88a58 : 0x8a5a3a);
    revolve(m, P(0, 0, 0), UP, [[0, 0.22], [0.02, 0.2], [0.05, 0.05], [0.7, 0.03], [0.72, 0.06]], 14, metal, [false, false]); // the foot and pedestal
    revolve(m, P(0, 0, 0.72), UP, [[0, 0.3], [0.03, 0.3]], 20, top, [true, true]); // the top
    if (r(4) < 0.4) { revolve(m, P(0.06, 0.05, 0.75), UP, [[0, 0.03], [0.07, 0.04]], 10, lin(0xf4f2ea), [true, false]); revolve(m, P(0.06, 0.05, 0.75), UP, [[0, 0.06], [0.006, 0.06]], 12, lin(0xf4f2ea), [true, true]); } // a cup and saucer
    else if (r(4) < 0.7) { revolve(m, P(-0.05, 0, 0.75), UP, [[0, 0.025], [0.08, 0.03], [0.12, 0.012], [0.14, 0.015]], 8, lin(0x8ab0c8), [true, false]); tube(m, P(-0.05, 0, 0.85), P(-0.04, 0.01, 0.95), 0.004, 4, lin(0x3a6a2a)); disc(m, P(-0.04, 0.01, 0.95), UP, 0.02, 6, lin(0xd84a4a)); } // a little vase
    for (const s of [-1, 1]) {
      const c = P(s * 0.55, 0, 0), cu = (u, d, z) => add(add(add(c, T, u * s), N, d), UP, z);
      revolve(m, cu(0, 0, 0.44), UP, [[0, 0.2], [0.035, 0.2]], 16, cane, [true, true]); // the seat
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4, ca = Math.cos(a), sa = Math.sin(a);
        tube(m, cu(ca * 0.15, sa * 0.15, 0.44), cu(ca * 0.2, sa * 0.2, 0), 0.012, 5, metal); // a leg
      }
      ring(m, cu(0, 0, 0.18), UP, 0.17, 0.007, 12, metal); // the leg ring
      // the back: a hoop behind the seat, three slats down to it
      for (let i = 0; i <= 8; i++) {
        const a0 = Math.PI * (0.2 + (0.6 * i) / 8), a1 = Math.PI * (0.2 + (0.6 * (i + 1)) / 8);
        if (i < 8) tube(m, cu(Math.sin(a0) * 0.2, Math.cos(a0) * 0.2, 0.84), cu(Math.sin(a1) * 0.2, Math.cos(a1) * 0.2, 0.84), 0.012, 5, metal);
      }
      for (const a of [0.2, 0.8]) tube(m, cu(Math.sin(Math.PI * a) * 0.2, Math.cos(Math.PI * a) * 0.2, 0.84), cu(Math.sin(Math.PI * a) * 0.19, Math.cos(Math.PI * a) * 0.19, 0.44), 0.012, 5, metal);
      for (const a of [0.38, 0.5, 0.62]) rbox(m, cu(Math.sin(Math.PI * a) * 0.2, Math.cos(Math.PI * a) * 0.2, 0.64), unit(add(T.map((x) => x * Math.cos(Math.PI * a) * -s), N.map((x) => x * Math.sin(Math.PI * a)))), 0.025, unit(add(T.map((x) => x * Math.sin(Math.PI * a) * s), N.map((x) => x * Math.cos(Math.PI * a)))), 0.006, UP, 0.18, 0.003, cane);
    }
  }
  // a window air conditioner from the street: its back half out over the sill, the condenser fins
  // in a frame, louvred sides, the ribbed top; the pleated side panels filling the sash either side,
  // the sash pulled down on it, the bracket under it; a drip stain down the wall below on some
  function winac(m, o) {
    const F = frame([o.x, o.y, o.z], o.t, o.n).use(m), { box } = F, k = o.col, dark = lin(0x3a3c3e), fin = lin(0x7a7e80);
    box(0, 0.09, 0.21, 0.31, 0.29, 0.2, 0.012, k); // the case
    box(0, 0.382, 0.21, 0.27, 0.004, 0.16, 0.003, dark); // the coil's well
    for (let j = 0; j < 22; j++) box(-0.26 + j * 0.0248, 0.386, 0.21, 0.004, 0.004, 0.155, 0, fin); // the fins
    for (let j = 0; j < 3; j++) box(0, 0.388, 0.1 + j * 0.11, 0.27, 0.004, 0.004, 0, shade(k, 0.85)); // the guard bars
    for (const s of [-1, 1]) for (let j = 0; j < 6; j++) box(s * 0.312, 0.08 + j * 0.05, 0.27, 0.004, 0.018, 0.006, 0, shade(k, 0.7)); // side louvres
    for (let j = 0; j < 4; j++) box(0, 0.08 + j * 0.07, 0.412, 0.29, 0.012, 0.003, 0, shade(k, 1.05)); // the ribs on top
    // the pleated panels out to the window's jambs, the sash rail resting on top
    const half = Math.max(0.33, (o.ww || 0.8) / 2 - 0.02);
    if (half > 0.34) for (const s of [-1, 1]) {
      const u0 = s * 0.31, u1 = s * half, n = Math.max(2, Math.round(Math.abs(u1 - u0) / 0.035));
      for (let j = 0; j < n; j++) box(u0 + ((u1 - u0) * (j + 0.5)) / n, -0.02 + (j % 2) * 0.008, 0.2, Math.abs(u1 - u0) / n / 2, 0.006, 0.19, 0, lin(j % 2 ? 0xe8e6e0 : 0xd0cec8));
    }
    box(0, -0.03, 0.43, half, 0.025, 0.025, 0.004, lin(0xe8e4dc)); // the sash's bottom rail
    for (const s of [-1, 1]) {
      // the bracket: a strut from the wall up under the case's outer edge, a rail along under it
      const a = F.P(s * 0.24, 0.0, -0.32), b = F.P(s * 0.24, 0.32, -0.005);
      tube(m, a, b, 0.012, 4, dark);
      box(s * 0.24, 0.17, -0.01, 0.015, 0.17, 0.008, 0, dark);
    }
    if (o.s % 3 === 0) box(0.2, 0.002, -0.5, 0.05, 0.002, 0.45, 0, shade(lin(0x6a6050), 0.8)); // a drip stain
  }
  // a rooftop unit: on its curb; a packaged unit has the condenser coil down one long side behind a
  // guard, two fans on top at that end, service panels with handles, the fresh-air hood at the other
  // end, the conduit and the yellow gas pipe down to the roof; a condensing unit is a cube of coils
  // with one big fan on top
  // a swamp cooler (view3d.js coolerOn): the sheet-metal box drawn again, its top band, and on each
  // side a recessed pad behind horizontal louvre blades
  function cooler(m, o) {
    const F = frame([o.x, o.y, o.z], o.t, o.n).use(m), { P, T, N, box } = F, k = o.col, pad = lin(0x7a7466);
    box(0, 0, 0.42, 0.52, 0.52, 0.42, 0.012, k);
    box(0, 0, 0.88, 0.55, 0.55, 0.04, 0.01, shade(k, 0.86));
    for (const [a, b] of [[T, N], [N, T]]) for (const sd of [-1, 1]) {
      const c = add(P(0, 0, 0.42), b, sd * 0.522);
      rbox(m, c, a, 0.42, b, 0.004, UP, 0.32, 0, pad);
      for (let j = 0; j < 10; j++) rbox(m, add(add(c, b, sd * 0.012), UP, -0.29 + j * 0.064), a, 0.42, b, 0.012, UP, 0.01, 0, shade(k, 0.96));
      for (const e of [-1, 1]) rbox(m, add(add(c, b, sd * 0.008), a, e * 0.45), a, 0.03, b, 0.008, UP, 0.34, 0, shade(k, 0.9)); // (the frame either side)
    }
  }
  function rtu(m, o) {
    const F = frame([o.x, o.y, o.z], o.t, o.n).use(m), { P, T, N, box } = F, k = o.col, dark = lin(0x2a2c2e), fin = lin(0x6a6e70);
    const fan = (u, d, z, R) => {
      const c = P(u, d, z);
      disc(m, add(c, UP, 0.004), UP, R, 18, lin(0x161718));
      for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + (o.s || 0), rr = add(T.map((x) => x * Math.cos(a)), N.map((x) => x * Math.sin(a))); rbox(m, add(add(c, UP, 0.03), rr, R * 0.5), rr, R * 0.4, unit(cross(UP, rr)), R * 0.18, UP, 0.004, 0, lin(0x8a8e92)); }
      for (const f of [0.35, 0.6, 0.85, 1]) ring(m, add(c, UP, 0.05), UP, R * f, 0.005, 18, shade(k, 0.6));
      for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4, rr = add(T.map((x) => x * Math.cos(a)), N.map((x) => x * Math.sin(a))); tube(m, add(add(c, UP, 0.05), rr, 0.04), add(add(c, UP, 0.05), rr, R), 0.005, 4, shade(k, 0.6)); }
      revolve(m, c, UP, [[0, R + 0.02], [0.05, R + 0.02]], 18, shade(k, 0.9), [false, false]); // its shroud
    };
    if (o.kind === 'cond') {
      box(0, 0, 0.08, 0.66, 0.66, 0.08, 0.01, dark); // the curb
      box(0, 0, 0.62, 0.6, 0.6, 0.46, 0.02, k);
      for (const [a, b] of [[T, N], [N, T]]) for (const s of [-1, 1]) {
        const c = add(P(0, 0, 0.6), b, s * 0.602);
        rbox(m, c, a, 0.5, b, 0.004, UP, 0.36, 0, dark);
        for (let j = 0; j < 26; j++) rbox(m, add(add(c, b, s * 0.004), a, -0.48 + j * 0.0384), a, 0.004, b, 0.003, UP, 0.35, 0, fin);
      }
      fan(0, 0, 1.08, 0.42);
      return;
    }
    box(0, 0, 0.08, 0.95, 0.68, 0.08, 0.01, dark); // the curb
    box(0, 0, 0.61, 0.85, 0.6, 0.45, 0.02, k); // the cabinet
    box(0, 0, 1.075, 0.86, 0.61, 0.015, 0.006, shade(k, 1.05)); // the top's lip
    // the coil down the long side at the condenser end, behind a wire guard
    box(0.35, 0.602, 0.6, 0.45, 0.004, 0.36, 0, dark);
    for (let j = 0; j < 30; j++) box(-0.08 + j * 0.029, 0.606, 0.6, 0.004, 0.003, 0.35, 0, fin);
    for (let j = 0; j < 5; j++) box(0.35, 0.612, 0.3 + j * 0.15, 0.45, 0.003, 0.003, 0, shade(k, 0.7));
    fan(0.42, 0.26, 1.09, 0.28);
    fan(0.42, -0.3, 1.09, 0.28);
    // the service panels with their handles, on the other long side and the end
    for (const u of [-0.6, -0.15, 0.3]) { box(u, -0.602, 0.6, 0.2, 0.004, 0.38, 0.003, shade(k, 0.95)); box(u + 0.14, -0.612, 0.6, 0.012, 0.01, 0.05, 0.004, lin(0x8a8e92)); }
    // the fresh-air hood at the far end: a slanted cover with louvres
    const h0 = P(-0.87, 0, 0.75);
    rbox(m, add(h0, T, -0.1), T, 0.1, N, 0.4, UP, 0.18, 0.01, shade(k, 0.9));
    for (let j = 0; j < 4; j++) rbox(m, add(add(h0, T, -0.205), UP, -0.12 + j * 0.08), T, 0.004, N, 0.36, UP, 0.012, 0, dark);
    // the conduit and the gas pipe: down the cabinet's side, across the roof on blocks
    tube(m, P(-0.5, -0.61, 0.85), P(-0.5, -0.61, 0.16), 0.014, 6, lin(0x8a8e92));
    const g0 = P(-0.3, -0.63, 0.5), g1 = P(-0.3, -0.63, 0.06), g2 = P(-0.3, -1.6, 0.06);
    tube(m, g0, g1, 0.02, 6, lin(0xe0b62a));
    tube(m, g1, g2, 0.02, 6, lin(0xe0b62a));
    for (const d of [-1.0, -1.5]) box(-0.3, d, 0.02, 0.06, 0.08, 0.02, 0.006, lin(0x3a3a3a)); // its blocks
  }

  // ---- mid-century roadside signs (furniture.js pad signs t 'googie', view3d.js googieGeo) -----------
  // neon tube lettering: each letter strokes on a 0.6 x 1 grid
  const STROKES = {
    A: [[[0, 0], [0.3, 1], [0.6, 0]], [[0.12, 0.4], [0.48, 0.4]]],
    C: [[[0.6, 0.85], [0.45, 1], [0.15, 1], [0, 0.8], [0, 0.2], [0.15, 0], [0.45, 0], [0.6, 0.15]]],
    D: [[[0, 0], [0, 1], [0.35, 1], [0.6, 0.75], [0.6, 0.25], [0.35, 0], [0, 0]]],
    E: [[[0.6, 1], [0, 1], [0, 0], [0.6, 0]], [[0, 0.5], [0.45, 0.5]]],
    I: [[[0.3, 0], [0.3, 1]]],
    L: [[[0, 1], [0, 0], [0.6, 0]]],
    M: [[[0, 0], [0, 1], [0.3, 0.5], [0.6, 1], [0.6, 0]]],
    N: [[[0, 0], [0, 1], [0.6, 0], [0.6, 1]]],
    O: [[[0.15, 0], [0.45, 0], [0.6, 0.2], [0.6, 0.8], [0.45, 1], [0.15, 1], [0, 0.8], [0, 0.2], [0.15, 0]]],
    P: [[[0, 0], [0, 1], [0.45, 1], [0.6, 0.85], [0.6, 0.65], [0.45, 0.5], [0, 0.5]]],
    R: [[[0, 0], [0, 1], [0.45, 1], [0.6, 0.85], [0.6, 0.65], [0.45, 0.5], [0, 0.5]], [[0.3, 0.5], [0.6, 0]]],
    S: [[[0.6, 0.85], [0.45, 1], [0.15, 1], [0, 0.85], [0, 0.65], [0.15, 0.5], [0.45, 0.5], [0.6, 0.35], [0.6, 0.15], [0.45, 0], [0.15, 0], [0, 0.15]]],
    T: [[[0, 1], [0.6, 1]], [[0.3, 1], [0.3, 0]]],
    U: [[[0, 1], [0, 0.2], [0.15, 0], [0.45, 0], [0.6, 0.2], [0.6, 1]]],
    V: [[[0, 1], [0.3, 0], [0.6, 1]]],
    Y: [[[0, 1], [0.3, 0.5], [0.6, 1]], [[0.3, 0.5], [0.3, 0]]],
  };
  // a word in tubes on a face: centred at u = uc, base z0, letter height h, facing out along `out`
  // (d: how far out from the frame's middle plane); reads left to right for a viewer facing it
  function neonWord(m, F, word, uc, z0, h, d, out, k, r = 0.03) {
    const right = cross(out.map((x) => -x), UP), dir = right[0] * F.T[0] + right[1] * F.T[1] >= 0 ? 1 : -1;
    const adv = 0.82 * h, w = word.length * adv - 0.22 * h;
    const at = (u, z) => add(add(F.P(u, 0, z), F.N, 0), out, d);
    let x = -w / 2;
    for (const ch of word) {
      for (const st of FONT[ch] || []) for (let i = 0; i + 1 < st.length; i++) { // (the whole sign font: FONT, below)
        const a = st[i], b = st[i + 1];
        tube(m, at(uc + dir * (x + a[0] * h), z0 + a[1] * h), at(uc + dir * (x + b[0] * h), z0 + b[1] * h), r, 5, k);
      }
      x += adv;
    }
  }
  const GK = [0x3ab0a8, 0xe85a8a, 0xf0a030, 0x4a8ad8, 0xe8e4d8].map(lin), NEON = [0xff4a6a, 0x5ad8ff, 0xfff0a0, 0x8aff8a, 0xff8a3a].map(lin), BULB = lin(0xfff2c8);
  // o: {x, y, z, T (along the board: into the lot), N (the faces), h, style, hotel, word, seed}
  function googie(m, o) {
    const F = frame([o.x, o.y, o.z], o.T, o.N).use(m), { P, T, N, box } = F;
    const r = (j) => { const x = Math.sin((o.seed + j * 13.7) * 91.7) * 43758.5453; return x - Math.floor(x); };
    const post = GK[Math.floor(r(1) * GK.length)], board = GK[Math.floor(r(2) * GK.length)], z0 = o.h * 0.52, z1 = o.h * 0.84, neon = NEON[Math.floor(r(3) * NEON.length)];
    const steel = lin(0x8a8e92), dark = lin(0x22262a);
    // the pylon: a flat slab on its footing to the board, a slimmer mast on up past it
    box(1.0, 0, 0.15, 0.55, 0.4, 0.15, 0.02, lin(0x9a968e));
    box(1.0, 0, z0 / 2, 0.35, 0.22, z0 / 2, 0.06, post);
    box(1.0, 0, (z0 + o.h) / 2, 0.22, 0.16, (o.h - z0) / 2, 0.05, post);
    for (let j = 0; j < 4; j++) box(1.0, 0, 0.8 + j * (z0 - 1.4) / 3, 0.36, 0.23, 0.04, 0.01, shade(post, 0.8)); // the slab's bands
    // the board, its lip, bulbs round the edge on both faces, the word in tubes
    const bh = (z1 - z0) / 2, bc = (z0 + z1) / 2;
    box(1.2, 0, bc, 2.1, 0.2, bh, 0.12, board);
    for (const s of [-1, 1]) {
      const out = N.map((x) => x * s);
      box(1.2, s * 0.21, bc, 2.0, 0.012, bh - 0.12, 0.004, shade(board, 0.78)); // the face's panel
      const per = [];
      for (let u = -0.85; u <= 3.25; u += 0.26) per.push([u, z0 + 0.1], [u, z1 - 0.1]);
      for (let z = z0 + 0.36; z < z1 - 0.2; z += 0.26) per.push([-0.85, z], [3.25, z]);
      per.forEach(([u, z], i) => revolve(m, add(P(u, s * 0.2, z), out, 0.0), out, [[0, 0.035], [0.03, 0.04], [0.06, 0.001]], 6, i % 3 ? BULB : lin(0xffd27a), [false, false]));
      const word = o.word, lh = Math.min((z1 - z0) * 0.5, 3.7 / (word.length * 0.82));
      neonWord(m, F, word, 1.2, bc - lh / 2, lh, 0.23, out, neon, 0.035);
    }
    if (o.style === 'star') {
      // an atomic starburst on the mast: rays of two lengths, a ball, bulbs at the tips; rings below
      const c = P(1.0, 0, o.h + 0.7);
      revolve(m, c, UP, [[-0.18, 0.001], [-0.15, 0.1], [0, 0.18], [0.15, 0.1], [0.18, 0.001]], 10, lin(0xf2e070), [false, false]);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2, L = i % 2 ? 0.55 : 0.95, d = add(T.map((x) => x * Math.cos(a)), UP.map((x) => x * Math.sin(a)));
        tube(m, c, add(c, d, L), 0.05, 5, lin(0xf2e070), 0.012);
        revolve(m, add(c, d, L), d, [[0, 0.05], [0.05, 0.001]], 6, BULB, [true, false]);
      }
      for (const [z, R] of [[z1 + 0.5, 0.5], [z1 + 0.9, 0.38]]) ring(m, P(1.0, 0, z), UP, R, 0.03, 16, neon);
    } else if (o.style === 'arrow') {
      // a bent arrow out along under the board and down to the drive, bulbs along it, a red tube round it
      const yk = lin(0xf2e070), za = z0 - 0.55;
      box(1.0, 0, za, 2.0, 0.12, 0.22, 0.05, yk);
      box(-0.8, 0, za - 0.65, 0.22, 0.12, 0.7, 0.05, yk);
      const tip = [P(-1.3, 0, za - 1.25), P(-0.3, 0, za - 1.25), P(-0.8, 0, za - 2.0)];
      prism(m, tip.map((p) => add(p, N, -0.12)), N, 0.24, yk);
      for (const s of [-1, 1]) for (let u = 2.8; u > -0.6; u -= 0.28) revolve(m, P(u, s * 0.13, za), N.map((x) => x * s), [[0, 0.035], [0.03, 0.04], [0.06, 0.001]], 6, BULB, [false, false]);
      for (const s of [-1, 1]) { tube(m, P(3.0, s * 0.13, za + 0.24), P(-1.02, s * 0.13, za + 0.24), 0.025, 5, lin(0xff4a4a)); tube(m, P(-1.02, s * 0.13, za + 0.24), P(-1.02, s * 0.13, za - 1.25), 0.025, 5, lin(0xff4a4a)); }
    } else {
      // a cloud panel over the board with a second word
      const cz = z1 + 0.75;
      box(1.4, 0, cz, 1.3, 0.16, 0.5, 0.42, lin(0xf2eee2));
      for (const s of [-1, 1]) neonWord(m, F, o.hotel ? 'TV POOL' : 'OPEN', 1.4, cz - 0.22, 0.44, 0.18, N.map((x) => x * s), lin(0xff4a6a), 0.025);
    }
    if (o.hotel) {
      // the vacancy box under the board on its own brackets
      const vz = z0 - 1.6;
      box(1.6, 0, vz, 1.05, 0.16, 0.36, 0.03, dark);
      for (const u of [1.0, 2.2]) tube(m, P(u, 0, vz + 0.36), P(u, 0, z0), 0.025, 5, steel);
      for (const s of [-1, 1]) neonWord(m, F, 'VACANCY', 1.6, vz - 0.17, 0.32, 0.17, N.map((x) => x * s), lin(0x8aff8a), 0.022);
    }
    // the conduit up the slab's back edge
    tube(m, P(1.36, 0, 0.3), P(1.36, 0, z0), 0.025, 5, steel);
  }
  // ---- a Las Vegas casino's pylon (furniture.js pad signs t 'casino', view3d.js casinoGeo) ---------
  // o: {x, y, z, T (along the board: into the lot), N (the faces), h, w, name, show, seed}: two clad
  // legs on footings, gold bands and chaser bulbs up them; the video screen between them showing a
  // sunset and the line of the day; a band of bulbs over it; the name cabinet, bulbs round both
  // faces, the name in neon; a stepped gold crown, a spire and a ball of bulbs on top
  // a wedding chapel's steeple (view3d.js): slanted louvres down the belfry's four openings
  function steeple(m, o) {
    const F = frame([o.x, o.y, o.z], o.t, o.n).use(m), { box } = F, s = o.s, k = lin(0xe8e4dc), w = s * 0.82 - 0.04;
    for (let z = 0.4; z < o.h - 0.3; z += 0.2) for (const sd of [-1, 1]) {
      box(sd * w, 0, z, 0.035, s * 0.47, 0.022, 0.005, k);
      box(0, sd * w, z, s * 0.47, 0.035, 0.022, 0.005, k);
    }
  }
  // ---- a Las Vegas wedding chapel's sign (furniture.js pad signs t 'heart', view3d.js heartGeo) ----
  // o: {x, y, z, T (into the lot), N (along the street), h, name, seed}: a red heart on two posts,
  // a pink neon tube round it and the chapel's name across it; under it a white board, bulbs round
  // its edge, WEDDINGS and OPEN 24 HRS; both faces, the front to the street
  function heartSign(m, o) {
    const F = frame([o.x, o.y, o.z], o.N, o.T.map((x) => -x)).use(m), { P, T, N, box } = F;
    const h = o.h, hs = 1.3, zh = h - hs * 2, red = lin(0xc8284e), white = lin(0xf6f2ea), ink = lin(0x8a1a3a), steel = lin(0x2a2c30), pink = lin(0xff6aa8);
    for (const u of [-0.9, 0.9]) { box(u, 0, zh / 2, 0.07, 0.07, zh / 2, 0.02, steel); box(u, 0, 0.12, 0.2, 0.2, 0.12, 0.02, lin(0xa8a39a)); }
    // the heart: the classic curve, filled by a fan from its middle, 0.16 thick
    const pts = [];
    for (let i = 0; i < 48; i++) { const t = (i / 48) * Math.PI * 2, x = 16 * Math.sin(t) ** 3, z = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t); pts.push([x / 17 * hs, (z + 17) / 30 * hs * 2]); }
    const at = (p, d) => P(p[0], d, zh + p[1]), ctr = [0, hs * 1.05];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      for (const s of [-1, 1]) m.tri(at(ctr, s * 0.08), at(a, s * 0.08), at(b, s * 0.08), N.map((x) => x * s), red);
      const e = [b[0] - a[0], b[1] - a[1]], on = unit(add(T.map((x) => -x * e[1]), UP.map((x) => x * e[0])));
      m.quad(at(a, -0.08), at(b, -0.08), at(b, 0.08), at(a, 0.08), on, shade(red, 0.8));
    }
    const lh = Math.min(0.36, (hs * 1.5) / (o.name.length * 0.82));
    for (const s of [-1, 1]) {
      const out = N.map((x) => x * s);
      for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], ia = [a[0] * 0.9, hs + (a[1] - hs) * 0.9], ib = [b[0] * 0.9, hs + (b[1] - hs) * 0.9]; tube(m, at(ia, s * 0.11), at(ib, s * 0.11), 0.03, 5, pink); }
      neonWord(m, F, o.name.split(' ').length > 1 && o.name.length > 9 ? o.name.split(' ')[0] : o.name, 0, zh + hs * 1.15, lh, 0.11, out, white, 0.022);
      if (o.name.split(' ').length > 1 && o.name.length > 9) neonWord(m, F, o.name.split(' ').slice(1).join(' '), 0, zh + hs * 1.15 - lh * 1.3, lh, 0.11, out, white, 0.022);
    }
    // the board under it
    const bz = zh - 0.75;
    box(0, 0, bz, 1.3, 0.1, 0.5, 0.03, white);
    for (const s of [-1, 1]) {
      const out = N.map((x) => x * s), right = cross(out.map((x) => -x), UP);
      paintText(m, add(P(0, s * 0.1, bz + 0.14), out, 0.006), right, UP, out, 'WEDDINGS', 0.32, ink, 2.2);
      paintText(m, add(P(0, s * 0.1, bz - 0.24), out, 0.006), right, UP, out, 'OPEN 24 HRS', 0.18, red, 2.0);
      for (let u = -1.22; u <= 1.23; u += 0.22) for (const z of [bz - 0.44, bz + 0.44]) revolve(m, P(u, s * 0.1, z), out, [[0, 0.03], [0.025, 0.035], [0.05, 0.001]], 6, BULB, [false, false]);
    }
  }
  // Jackson's routed wooden sign (furniture.js routedSigns): two peeled log posts on a river-rock
  // planter, a dark-stained board between them hung on iron straps, the name routed in and painted
  // cream on both faces with the trade under it, a shingled gable cap on the posts
  function routedSign(m, o) {
    const F = frame([o.x, o.y, o.z], o.T, o.N).use(m), { P, N, box } = F;
    const bw = o.w / 2, h = o.h, logK = lin(0x7a5a3c), board = lin(0x5c3f28), cream = lin(0xeadcb8), rock = lin(0x7f7a70), roof = lin(0x5a5148), iron = lin(0x26282a);
    // the planter: rounded stones round a bed of grass
    box(0, 0, 0.2, bw + 0.35, 0.45, 0.2, 0.08, rock);
    for (let i = 0; i < 14; i++) { const u = -bw - 0.3 + ((bw + 0.3) * 2 * i) / 13, sd = i % 2 ? -1 : 1; revolve(m, P(u, sd * 0.42, 0.06), UP, [[0, 0.1], [0.08, 0.12], [0.18, 0.09], [0.24, 0.001]], 7, shade(rock, 0.85 + (i % 3) * 0.1), [false, false]); }
    box(0, 0, 0.41, bw + 0.25, 0.36, 0.02, 0, lin(0x5a6a3a));
    for (const sd of [-1, 1]) {
      const u = sd * (bw + 0.15);
      wood(m, UP, () => tube(m, P(u, 0, 0.4), P(u, 0, h + 0.6), 0.13, 10, logK, 0.12)); // a post, up under the ridge
      for (let j = 0; j < 4; j++) ring(m, P(u, 0, 0.7 + j * (h - 0.6) / 4), UP, 0.131, 0.004, 10, shade(logK, 0.8)); // its checks
    }
    const zb = h - 0.45;
    wood(m, F.T, () => {
    box(0, 0, zb, bw, 0.05, 0.42, 0.02, board); // the board
    box(0, 0, zb + 0.44, bw + 0.02, 0.06, 0.025, 0.01, shade(board, 0.8)); // its top rail
    });
    for (const u of [-bw + 0.25, bw - 0.25]) { box(u, 0, zb + 0.5, 0.025, 0.065, 0.06, 0.004, iron); } // the straps
    wood(m, F.T, () => box(0, 0, h + 0.15, bw + 0.15, 0.05, 0.04, 0.01, logK)); // the beam over the board
    // the gable cap on the posts
    // (solid: each slope four courses of cedar shingles, each its own slab, the one above lapping
    // over it so every course's butt shows as a step; a log ridge along the top)
    const zr = h + 0.38, rw = bw + 0.45, rh = 0.34, R0 = P(0, 0, zr + rh);
    for (const sd of [-1, 1]) {
      const dv = sub(P(0, sd * 0.46, zr - 0.06), R0), L = Math.hypot(dv[0], dv[1], dv[2]), dir = dv.map((x) => x / L);
      let nrm = unit(cross(dir, F.T));
      if (nrm[2] < 0) nrm = nrm.map((x) => -x);
      for (let j = 0; j < 4; j++) {
        const t0 = j / 4, t1 = Math.min(1, (j + 1) / 4 + 0.07);
        const c = add(add(R0, dv, (t0 + t1) / 2), nrm, 0.02 + 0.014 * (3 - j));
        wood(m, dir, () => rbox(m, c, F.T, rw + j * 0.01, dir, (L * (t1 - t0)) / 2, nrm, 0.02, 0.006, shade(roof, 0.86 + ((j * 7 + (sd > 0 ? 3 : 0)) % 4) * 0.06)));
      }
    }
    wood(m, F.T, () => tube(m, add(add(R0, UP, 0.06), F.T, -rw - 0.06), add(add(R0, UP, 0.06), F.T, rw + 0.06), 0.075, 10, logK, 0.075)); // the ridge log
    // the lettering, routed and painted, on both faces
    for (const sd of [-1, 1]) {
      const out = N.map((x) => x * sd), right = cross(out.map((x) => -x), UP);
      paintText(m, add(P(0, sd * 0.052, zb + 0.1), out, 0.002), right, UP, out, o.name, 0.3, cream, bw * 1.8);
      paintText(m, add(P(0, sd * 0.052, zb - 0.27), out, 0.002), right, UP, out, o.line, 0.14, cream, bw * 1.6);
      box(0, sd * 0.052, zb - 0.135, bw - 0.4, 0.002, 0.008, 0, cream); // a routed rule between
    }
  }
  // a ranch's entry gate (garden.js biome.ranchGate): two peeled log posts on fieldstone collars, a
  // log beam across the top on knee braces, the ranch's name routed in a board hung on chains under
  // it. o: x, y, z the middle of the gateway on the ground, T across it, N through it, w the posts'
  // spacing, h the beam's height
  function ranchGate(m, o) {
    const F = frame([o.x, o.y, o.z], o.T, o.N).use(m), { P, N, box } = F;
    const hw = o.w / 2, h = o.h, logK = lin(0x7a5a3c), end = lin(0xb08a5e), board = lin(0x5c3f28), cream = lin(0xeadcb8), rock = lin(0x7f7a70), iron = lin(0x2a2b2c);
    for (const sd of [-1, 1]) {
      const u = sd * hw;
      for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; revolve(m, P(u + Math.cos(a) * 0.3, Math.sin(a) * 0.3, -0.05), UP, [[0, 0.13], [0.1, 0.15], [0.22, 0.1], [0.3, 0.001]], 7, shade(rock, 0.82 + (i % 3) * 0.1), [false, false]); } // its collar of stones
      wood(m, UP, () => tube(m, P(u, 0, -0.2), P(u, 0, h + 0.15), 0.18, 12, logK, 0.16)); // the post
      wood(m, F.T, () => disc(m, P(u, 0, h + 0.15), UP, 0.16, 12, end), 0.6); // its cut top
      for (let j = 0; j < 5; j++) ring(m, P(u, 0, 0.5 + j * (h - 0.8) / 5), UP, 0.172 - j * 0.003, 0.005, 12, shade(logK, 0.78)); // its checks
      wood(m, sub(P(u - sd * 0.85, 0, h - 0.3), P(u, 0, h - 1.15)), () => tube(m, P(u, 0, h - 1.15), P(u - sd * 0.85, 0, h - 0.3), 0.07, 8, logK)); // a knee brace
    }
    // the beam, running on past both posts, its ends showing their grain
    const bL = hw + 0.75, zb = h - 0.12;
    wood(m, F.T, () => tube(m, P(-bL, 0, zb), P(bL, 0, zb), 0.17, 12, logK, 0.17, [false, false]));
    wood(m, UP, () => { for (const sd of [-1, 1]) disc(m, P(sd * bL, 0, zb), F.T.map((x) => x * sd), 0.17, 12, end); }, 0.6);
    // the board on its chains
    const bw = Math.min(1.7, hw - 0.5), zc = h - 1.1;
    wood(m, F.T, () => box(0, 0, zc, bw, 0.035, 0.32, 0.015, board));
    for (const u of [-bw + 0.2, bw - 0.2]) {
      for (let j = 0; j < 6; j++) { const z0 = zc + 0.32 + j * (zb - 0.17 - zc - 0.32) / 6; ring(m, P(u, 0, z0 + 0.05), j % 2 ? N : F.T, 0.035, 0.007, 6, iron); } // a chain
      box(u, 0, zc + 0.3, 0.03, 0.04, 0.03, 0.005, iron); // its eye
    }
    for (const sd of [-1, 1]) {
      const out = N.map((x) => x * sd), right = cross(out.map((x) => -x), UP);
      paintText(m, add(P(0, sd * 0.037, zc + 0.08), out, 0.002), right, UP, out, o.name, 0.24, cream, bw * 1.8);
      paintText(m, add(P(0, sd * 0.037, zc - 0.19), out, 0.002), right, UP, out, o.line, 0.1, cream, bw * 1.4);
    }
  }
  // a hitching rail at the kerb (biome.hitchRails, Jackson's town square): a peeled log rail on two
  // posts at a horse's chest height, an iron tie ring or two hung on it
  function hitch(m, o) {
    const F = sFrame(m, o), { P } = F, logK = lin(0x7a5a3c), end = lin(0xb08a5e), iron = lin(0x2a2b2c);
    for (const sd of [-1, 1]) {
      wood(m, UP, () => tube(m, P(sd * 1.25, 0, -0.1), P(sd * 1.25, 0, 1.02), 0.09, 10, logK, 0.085));
      wood(m, F.T, () => disc(m, P(sd * 1.25, 0, 1.02), UP, 0.085, 10, end), 0.6);
    }
    wood(m, F.T, () => tube(m, P(-1.45, 0, 1.08), P(1.45, 0, 1.08), 0.065, 10, logK, 0.06, [false, false]));
    wood(m, UP, () => { for (const sd of [-1, 1]) disc(m, P(sd * 1.45, 0, 1.08), F.T.map((x) => x * sd), 0.063, 10, end); }, 0.6);
    for (const u of [-0.55, 0.6]) ring(m, P(u, 0, 0.97), F.T, 0.05, 0.007, 10, iron);
  }
  // a bike rack on the walk (furniture.js 'bikerack'): n inverted-U staples of galvanised steel
  // tube, square to the kerb, each set in the walk on a small flange; now and then a bicycle
  // locked to one (a frame of thin tubes on two spoked wheels), kept plain
  function bikerack(m, o) {
    const F = sFrame(m, o), { P, T, N } = F, steel = lin(0x8a8e92), dk = lin(0x1c1d1f);
    const h = (i) => { const v = Math.sin((o.seed % 9973) * 0.11 + i * 3.3) * 43758.5; return v - Math.floor(v); };
    for (let j = 0; j < o.n; j++) {
      const u = (j - (o.n - 1) / 2) * 0.8, R = 0.15, top = 0.86;
      for (const sd of [-1, 1]) { tube(m, P(u, sd * 0.38, 0), P(u, sd * 0.38, top - R), 0.024, 10, steel); disc(m, P(u, sd * 0.38, 0.004), UP, 0.045, 10, shade(steel, 0.8)); }
      for (let i = 0; i < 6; i++) { // the bend over the top, and the straight between the bends
        const a = (i / 6) * Math.PI / 2, b2 = ((i + 1) / 6) * Math.PI / 2;
        for (const sd of [-1, 1]) tube(m, P(u, sd * (0.38 - R + Math.cos(a) * R), top - R + Math.sin(a) * R), P(u, sd * (0.38 - R + Math.cos(b2) * R), top - R + Math.sin(b2) * R), 0.024, 10, steel);
      }
      tube(m, P(u, -0.38 + R, top), P(u, 0.38 - R, top), 0.024, 10, steel);
      if (h(j) < 0.3) {
        // a bicycle locked along this staple: two wheels, the frame's triangle, bars and seat
        const bu = u + 0.12, K = [0x2a4a8a, 0xc8302a, 0x2a2b2c, 0x3a7a4a][Math.floor(h(j + 5) * 4)], fk = lin(K);
        const wheel = (d) => { for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, b2 = ((i + 1) / 16) * Math.PI * 2; tube(m, P(bu, d + Math.cos(a) * 0.33, 0.34 + Math.sin(a) * 0.33), P(bu, d + Math.cos(b2) * 0.33, 0.34 + Math.sin(b2) * 0.33), 0.016, 5, dk); } tube(m, P(bu - 0.03, d, 0.34), P(bu + 0.03, d, 0.34), 0.03, 6, steel); };
        wheel(-0.52); wheel(0.52);
        const crank = P(bu, 0, 0.3), seat = P(bu, -0.12, 0.85), head = P(bu, 0.42, 0.82);
        for (const [a, b2] of [[P(bu, -0.52, 0.34), crank], [crank, seat], [seat, head], [crank, head], [P(bu, -0.52, 0.34), seat], [head, P(bu, 0.52, 0.34)]]) tube(m, a, b2, 0.018, 6, fk);
        tube(m, P(bu - 0.24, 0.4, 0.95), P(bu + 0.24, 0.4, 0.95), 0.014, 6, dk); // the bars
        tube(m, head, P(bu, 0.4, 0.95), 0.016, 6, fk);
        rbox(m, P(bu, -0.14, 0.9), T, 0.05, N, 0.12, UP, 0.03, 0.01, dk); // the seat
        tube(m, P(bu, -0.12, 0.85), P(bu, -0.14, 0.88), 0.012, 6, steel);
      }
    }
  }
  // a planter on the downtown walk (furniture.js 'planter'): o.style 'trough' (the generic
  // downtown's precast concrete box, a chamfered lip, a clipped shrub row with flowers at the ends),
  // 'security' (DC's federal fronts: a taller, heavier granite-faced box, a low hedge), 'bowl' (DC's
  // avenues: a round cast-stone bowl on a plinth, one clipped shrub ball). Soil shows round the
  // plants; nothing hangs past the box but the leaves' own clumps
  function planter(m, o) {
    const F = sFrame(m, o), { P, T, N, box } = F;
    const h = (i) => { const v = Math.sin((o.seed % 9973) * 0.13 + i * 2.7) * 43758.5; return v - Math.floor(v); };
    const soil = lin(0x3a2c22), leaf = lin(0x3f6230), leaf2 = lin(0x557a3a), FLOW = [0xd8402a, 0xe8c23a, 0xf0eee8, 0xc85a9a].map(lin);
    const clump = (u, d, z, r, k) => rbox(m, P(u, d, z), T, r, N, r * 0.9, UP, r * 0.8, r * 0.6, k);
    if (o.style === 'bowl') {
      const st = lin(0xc9c2b2);
      revolve(m, P(0, 0, 0), UP, [[0, 0.34], [0.12, 0.34], [0.14, 0.3], [0.2, 0.22], [0.3, 0.26], [0.5, 0.42], [0.58, 0.5], [0.62, 0.5], [0.64, 0.46]], 28, st, [false, false]);
      disc(m, P(0, 0, 0.6), UP, 0.46, 28, soil);
      for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 0.06 + h(i) * 0.24, zz = 0.66 + h(i + 20) * 0.2 + (0.3 - r) * 0.5; clump(Math.cos(a) * r, Math.sin(a) * r, zz, 0.15 + h(i + 40) * 0.05, i % 3 ? leaf : leaf2); }
      return;
    }
    const sec = o.style === 'security', H = sec ? 0.8 : 0.62, hu = 0.9, hd = sec ? 0.4 : 0.42, k = lin(sec ? 0xb8b2a4 : 0xa8a49a);
    box(0, 0, H / 2 - 0.02, hu - 0.03, hd - 0.03, H / 2 - 0.02, 0.02, k); // the body, set back a hair under the lip
    for (const sd of [-1, 1]) { box(0, sd * (hd - 0.04), H - 0.03, hu, 0.04, 0.03, 0.01, shade(k, 1.06)); box(sd * (hu - 0.04), 0, H - 0.03, 0.04, hd, 0.03, 0.01, shade(k, 1.06)); } // the lip
    if (sec) for (const sd of [-1, 1]) box(0, sd * (hd - 0.025), 0.05, hu - 0.02, 0.02, 0.05, 0.005, shade(k, 0.8)); // the plinth line
    box(0, 0, H - 0.05, hu - 0.08, hd - 0.08, 0.01, 0, soil);
    const n = sec ? 7 : 5;
    for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * ((hu * 2 - 0.4) / (n - 1)); for (let j = 0; j < 4; j++) { const r = (sec ? 0.13 : 0.16) + h(i * 4 + j + 70) * 0.03; clump(u + (h(i * 4 + j) - 0.5) * 0.12, (j % 2 ? 1 : -1) * (hd - 0.22) * 0.5 + (h(i * 4 + j + 30) - 0.5) * 0.06, H - 0.06 + r * 0.8 + h(i + j + 60) * 0.06, r, (i + j) % 3 ? leaf : leaf2); } } // (two rows, each clump's foot down in the soil)
    if (!sec) for (const sd of [-1, 1]) { const fk = FLOW[Math.floor(h(sd + 80) * 4)]; for (let j = 0; j < 6; j++) clump(sd * (hu - 0.14) + (h(j + 90) - 0.5) * 0.1, (h(j + 100) - 0.5) * (hd - 0.16) * 2, H + 0.0 + h(j + 110) * 0.05, 0.065, fk); }
  }
  // a ski rack on the village walk (furniture.js 'skirack'): two A-frame ends of sawn timber on
  // feet, a ridge rail and a slotted foot rail each side; pairs of skis leaned on the ridge from
  // both sides, tips up, in the colours of the season's skis, a gap here and there
  const SKI_K = [0xb8202a, 0x1f4f9a, 0xf0f0ec, 0x1c1d1f, 0xe8a020, 0x2a8a5a, 0x7a2a8a].map(lin);
  function skirack(m, o) {
    const F = sFrame(m, o), { P, T, N, box } = F, woodK = lin(0x7a5a3c);
    for (const u of [-1.1, 1.1]) {
      for (const sd of [-1, 1]) wood(m, UP, () => rbox(m, P(u, sd * 0.21, 0.61), T, 0.04, unit(add(N.map((x) => x * sd), UP, 0.344)), 0.045, unit(add(UP, N, -sd * 0.344)), 0.645, 0.006, woodK)); // the legs
      box(u, 0, 0.04, 0.05, 0.5, 0.04, 0.006, shade(woodK, 0.85)); // the foot
    }
    wood(m, T, () => box(0, 0, 1.22, 1.2, 0.05, 0.045, 0.008, woodK)); // the ridge rail
    for (const sd of [-1, 1]) wood(m, T, () => box(0, sd * 0.42, 0.16, 1.15, 0.06, 0.04, 0.006, shade(woodK, 0.92))); // the foot rails
    // the skis: a foot in the foot rail's slot, leaned to touch the ridge, the tip past it
    const h = (i) => { const v = Math.sin((o.seed % 9973) * 0.17 + i * 4.1) * 43758.5; return v - Math.floor(v); };
    for (const sd of [-1, 1]) for (let j = 0; j < 6; j++) {
      if (h(j + sd * 10) < 0.2) continue; // (a pair taken out on the hill)
      const u = -0.9 + j * 0.34 + (sd > 0 ? 0 : 0.17), k = SKI_K[Math.floor(h(j * 3 + sd) * SKI_K.length)];
      const foot = P(u, sd * 0.44, 0.03), touch = P(u, sd * 0.065, 1.22 + 0.05), dir = unit(add(touch, foot, -1)), L = 1.62;
      const thick = unit(cross(dir, T));
      for (const pu of [-0.045, 0.045]) {
        const c = add(add(foot, dir, L / 2), T, pu);
        rbox(m, c, dir, L / 2, T, 0.036, thick, 0.007, 0.003, k);
      }
      rbox(m, add(foot, dir, 0.75), dir, 0.03, T, 0.07, thick, 0.02, 0.005, lin(0x2a2b2c)); // the bindings, strapped together
    }
  }
  const CASINO_K = [0xc9a24a, 0xb8202a, 0x5a2a7a, 0x1f6f78, 0xd84a8a].map(lin), SUNSET = [0x2a1a5a, 0x7a2a8a, 0xd84a6a, 0xf08a3a, 0xf8d070].map(lin);
  function casinoSign(m, o) {
    const F = frame([o.x, o.y, o.z], o.T, o.N).use(m), { P, N, box } = F;
    const r = (j) => { const x = Math.sin((o.seed + j * 13.7) * 91.7) * 43758.5453; return x - Math.floor(x); };
    const h = o.h, w = o.w, vc = 0.6 + w / 2, z0 = h * 0.3, z1 = h * 0.56, z2 = h * 0.6, z3 = h * 0.84;
    const clad = CASINO_K[Math.floor(r(1) * CASINO_K.length)], board = CASINO_K[Math.floor(r(2) * CASINO_K.length)], neon = NEON[Math.floor(r(3) * NEON.length)];
    const gold = lin(0xc9a24a), dark = lin(0x16181c), white = lin(0xf6f2e8);
    const bulb = (p, out) => revolve(m, p, out, [[0, 0.04], [0.035, 0.045], [0.07, 0.001]], 6, BULB, [false, false]);
    for (const lv of [0.6, 0.6 + w]) {
      box(lv, 0, 0.2, 0.75, 0.75, 0.2, 0.03, lin(0xa8a39a)); // the footing
      box(lv, 0, z3 / 2, 0.42, 0.42, z3 / 2, 0.05, clad); // the leg
      for (let z = 1.4; z < z0 - 0.4; z += 1.8) box(lv, 0, z, 0.44, 0.44, 0.06, 0.01, gold); // its gold bands
      for (const s of [-1, 1]) for (let z = 0.9; z < z0 - 0.25; z += 0.32) bulb(P(lv, s * 0.43, z), N.map((x) => x * s)); // the chasers
    }
    // the screen: dark, its picture a sunset in bands and the day's line over it
    box(vc, 0, (z0 + z1) / 2, w / 2 - 0.42, 0.3, (z1 - z0) / 2, 0.02, dark);
    const sh = z1 - z0 - 0.3, bh = sh / SUNSET.length;
    for (const s of [-1, 1]) {
      const out = N.map((x) => x * s), right = cross(out.map((x) => -x), UP);
      SUNSET.forEach((k, i) => rbox(m, add(P(vc, s * 0.3, z0 + 0.15 + bh * (i + 0.5)), out, 0.006), F.T, w / 2 - 0.58, out, 0.004, UP, bh / 2, 0, k));
      // the sun half up over the horizon, the old dark stripes across it
      const zh = z0 + 0.15 + bh * 2, R = Math.min(1.1, w / 4, sh * 0.3), sc = add(P(vc, s * 0.3, zh), out, 0.014);
      for (let i = 0; i < 14; i++) { const a0 = (i / 14) * Math.PI, a1 = ((i + 1) / 14) * Math.PI; m.tri(sc, add(add(sc, F.T, Math.cos(a0) * R), UP, Math.sin(a0) * R), add(add(sc, F.T, Math.cos(a1) * R), UP, Math.sin(a1) * R), out, lin(0xfff0b0)); }
      for (const f of [0.18, 0.4]) { const z = zh + R * f, hw = Math.sqrt(1 - f * f) * R; rbox(m, add(P(vc, s * 0.3, z), out, 0.017), F.T, hw, out, 0.002, UP, R * 0.05, 0, SUNSET[2]); }
      paintText(m, add(P(vc, s * 0.3, z0 + 0.15 + sh * 0.72), out, 0.016), right, UP, out, o.show, Math.min(0.7, sh * 0.18), white, w - 1.3, 0.17);
    }
    // the band over the screen, a row of bulbs on each face
    box(vc, 0, (z1 + z2) / 2, w / 2 + 0.3, 0.36, (z2 - z1) / 2, 0.03, clad);
    for (const s of [-1, 1]) for (let v = vc - w / 2 - 0.1; v <= vc + w / 2 + 0.1; v += 0.28) bulb(P(v, s * 0.36, (z1 + z2) / 2), N.map((x) => x * s));
    // the name cabinet: a panel on each face, bulbs round it, the name in neon on one line or two
    const ch = z3 - z2, cw = w / 2 + 1.0;
    box(vc, 0, (z2 + z3) / 2, cw, 0.5, ch / 2, 0.08, board);
    const words = o.name.length > 9 && o.name.includes(' ') ? o.name.split(' ') : [o.name], n = words.length;
    const lh = Math.min((ch * 0.62) / n, (cw * 2 - 1.0) / (Math.max(...words.map((x) => x.length)) * 0.82));
    for (const s of [-1, 1]) {
      const out = N.map((x) => x * s);
      box(vc, s * 0.5, (z2 + z3) / 2, cw - 0.16, 0.012, ch / 2 - 0.16, 0.004, shade(board, 0.55));
      for (let v = vc - cw + 0.1; v <= vc + cw - 0.09; v += 0.26) for (const z of [z2 + 0.1, z3 - 0.1]) bulb(P(v, s * 0.5, z), out);
      for (let z = z2 + 0.36; z < z3 - 0.2; z += 0.26) for (const v of [vc - cw + 0.1, vc + cw - 0.1]) bulb(P(v, s * 0.5, z), out);
      const gap = (ch - n * lh) / (n + 1);
      words.forEach((wd, i) => neonWord(m, F, wd, vc, z3 - gap * (i + 1) - lh * (i + 1), lh, 0.53, out, neon, 0.045));
    }
    // the crown: two gold steps, the spire, a ball of bulbs on its tip
    box(vc, 0, z3 + 0.35, w / 2 + 0.4, 0.42, 0.35, 0.04, gold);
    box(vc, 0, z3 + 1.0, w / 4 + 0.2, 0.32, 0.3, 0.04, gold);
    for (const s of [-1, 1]) for (let v = vc - w / 2 - 0.25; v <= vc + w / 2 + 0.25; v += 0.3) bulb(P(v, s * 0.42, z3 + 0.35), N.map((x) => x * s));
    tube(m, P(vc, 0, z3 + 1.3), P(vc, 0, h - 0.3), 0.1, 8, lin(0xd8b860), 0.05);
    const top = P(vc, 0, h);
    revolve(m, add(top, UP, -0.35), UP, [[0, 0.001], [0.1, 0.25], [0.35, 0.35], [0.6, 0.25], [0.7, 0.001]], 10, gold, [false, false]);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, d = add(F.T.map((x) => x * Math.cos(a)), N.map((x) => x * Math.sin(a))); bulb(add(top, d, 0.36), d); }
  }
  // ---- a New York stoop's wrought-iron handrail (view3d.js areaways) -------------------------------
  // o: {A, B (the landing, deck top), C (the foot, the ground), steps: [[x, y, tread z]], col}: a
  // moulded rail along the landing and down the flight, collared balusters on every step and along
  // the landing, the newel post at the foot with its urn and ball, the rail's end curled into it
  function stoopRail(m, o) {
    const k = shade(o.col, 1.15), A = o.A, B = o.B, C = o.C;
    const rA = [A[0], A[1], A[2] + 0.9], rB = [B[0], B[1], B[2] + 0.9], rC = [C[0], C[1], C[2] + 0.95];
    for (const [a, b] of [[rA, rB], [rB, rC]]) { tube(m, a, b, 0.026, 8, k); tube(m, add(a, UP, -0.045), add(b, UP, -0.045), 0.009, 5, k); } // the rail, the bar under it
    const bal = (x, y, z0, z1) => {
      const b0 = [x, y, z0], b1 = [x, y, z1];
      tube(m, b0, b1, 0.011, 6, k);
      for (const f of [0.18, 0.55]) revolve(m, add(b0, UP, (z1 - z0) * f), UP, [[0, 0.012], [0.02, 0.022], [0.04, 0.012]], 6, k, [false, false]); // its collars
      revolve(m, b0, UP, [[0, 0.03], [0.02, 0.025], [0.04, 0.012]], 6, k, [false, false]); // its foot
    };
    // along the landing
    const lL = Math.hypot(B[0] - A[0], B[1] - A[1]), nl = Math.max(1, Math.round(lL / 0.14));
    for (let i = 0; i <= nl; i++) { const f = i / nl; bal(A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, A[2], A[2] + 0.86); }
    // down the flight: one on each step up to the slope of the rail
    const run = Math.hypot(C[0] - B[0], C[1] - B[1]) || 1;
    for (const [x, y, z] of o.steps) {
      const f = Math.min(1, Math.hypot(x - B[0], y - B[1]) / run), zr = rB[2] + (rC[2] - rB[2]) * f - 0.05;
      bal(x, y, z, zr);
    }
    // the newel: a square-ish base, a turned shaft, an urn and a ball
    revolve(m, [C[0], C[1], C[2]], UP, [[0, 0.09], [0.05, 0.09], [0.07, 0.06], [0.75, 0.045], [0.8, 0.07], [0.88, 0.09], [0.96, 0.06], [1.0, 0.03], [1.04, 0.05], [1.1, 0.05], [1.14, 0.001]], 10, k, [true, false]);
    // the rail's end: a volute curling round over the newel
    const dir = unit([C[0] - B[0], C[1] - B[1], 0]), side = unit(cross(dir, UP));
    const c0 = add([C[0], C[1], C[2] + 0.95], dir, -0.06);
    for (let i = 0; i < 10; i++) {
      const a0 = (i / 10) * Math.PI * 1.6, a1 = ((i + 1) / 10) * Math.PI * 1.6, r0 = 0.09 - i * 0.006, r1 = 0.09 - (i + 1) * 0.006;
      const p0 = add(add(c0, side, Math.cos(a0) * r0 - 0.09), dir, Math.sin(a0) * r0), p1 = add(add(c0, side, Math.cos(a1) * r1 - 0.09), dir, Math.sin(a1) * r1);
      tube(m, add(p0, side, 0.09), add(p1, side, 0.09), 0.018, 6, k);
    }
  }
  // ---- a Victorian stoop's wooden balustrade, turned (G4: view3d.js victorianStair) ------------------
  // o: {X, Y (the flight's top, at the landing edge), nx, ny (down the flight), hw, top, rise, n, tr,
  // col, cap}: a moulded handrail down each side and a short level run back to the landing post,
  // turned balusters (vase and ring) every 16 cm, a turned newel at the foot with a cap and a ball
  function vicStair(m, o) {
    const { X, Y, nx, ny, hw, top, rise, n, tr } = o, tx = -ny, ty = nx, L = tr * n, k = o.col, kc = o.cap;
    const zAt = (s) => top - (rise * s) / (n + 1);
    const BAL = [[0, 0.026], [0.05, 0.026], [0.06, 0.02], [0.09, 0.017], [0.16, 0.03], [0.28, 0.034], [0.4, 0.02], [0.46, 0.014], [0.5, 0.022], [0.54, 0.014]];
    const NEW = [[0, 0.085], [0.18, 0.085], [0.2, 0.07], [0.24, 0.065], [0.3, 0.05], [0.55, 0.06], [0.72, 0.045], [0.8, 0.07], [0.86, 0.07], [0.9, 0.06], [0.95, 0.09], [1.02, 0.09], [1.02, 0.03], [1.06, 0.04], [1.1, 0.048], [1.15, 0.035], [1.18, 0.001]];
    for (const sd of [-1, 1]) {
      const lat = sd * (hw - 0.07), at = (d, z) => [X + tx * lat + nx * d, Y + ty * lat + ny * d, z];
      const zr0 = top + 0.9, zr1 = zAt(n) + 0.9, A = at(0.06, zr0), B = at(L - 0.12, zr1);
      const lp = [X + tx * sd * (hw + 0.14) - nx * 0.06, Y + ty * sd * (hw + 0.14) - ny * 0.06, zr0];
      for (const [a, b] of [[lp, A], [A, B]]) {
        tube(m, a, b, 0.034, 10, k); // the handrail, round-topped
        tube(m, add(a, UP, -0.035), add(b, UP, -0.035), 0.026, 6, shade(k, 0.9)); // its shoe rail under
      }
      for (let d = 0.2; d < L - 0.2; d += 0.16) {
        const s = Math.min(n, Math.max(1, Math.ceil(d / tr))), zt = zAt(s), zr = zr0 + ((zr1 - zr0) * (d - 0.06)) / (L - 0.18) - 0.06, h = zr - zt;
        revolve(m, at(d, zt), UP, BAL.map(([z, r]) => [z * h / 0.54, r]), 8, k, [false, false]);
      }
      const F = at(L - 0.12, zAt(n));
      revolve(m, F, UP, NEW, 12, k, [false, false]);
      revolve(m, add(F, UP, 1.02), UP, [[0, 0.1], [0.03, 0.1], [0.03, 0.001]], 12, kc, [true, true]); // its cap
    }
  }
  const PAD_WORD = { hotel: 'MOTEL', fastfood: 'DRIVE IN', donut: 'DONUTS', shack: 'EAT' };

  // ---- painted lettering (US_PACK_DETAIL_AUDIT.md, shared 2) ----------------------------------------
  // A block font for flat signs: each character strokes on a 0.6 x 1 grid (the neon font's letters,
  // the rest of the alphabet, the digits and a little punctuation), drawn as thin raised bars.
  const FONT = Object.assign({}, STROKES, {
    B: [[[0, 0], [0, 1], [0.42, 1], [0.56, 0.88], [0.56, 0.62], [0.42, 0.5], [0, 0.5]], [[0.42, 0.5], [0.6, 0.38], [0.6, 0.12], [0.45, 0], [0, 0]]],
    F: [[[0.6, 1], [0, 1], [0, 0]], [[0, 0.5], [0.45, 0.5]]],
    G: [[[0.6, 0.85], [0.45, 1], [0.15, 1], [0, 0.8], [0, 0.2], [0.15, 0], [0.45, 0], [0.6, 0.15], [0.6, 0.45], [0.32, 0.45]]],
    H: [[[0, 0], [0, 1]], [[0.6, 0], [0.6, 1]], [[0, 0.5], [0.6, 0.5]]],
    J: [[[0.6, 1], [0.6, 0.2], [0.45, 0], [0.15, 0], [0, 0.2]]],
    K: [[[0, 0], [0, 1]], [[0.6, 1], [0, 0.42]], [[0.18, 0.58], [0.6, 0]]],
    Q: [[[0.15, 0], [0.45, 0], [0.6, 0.2], [0.6, 0.8], [0.45, 1], [0.15, 1], [0, 0.8], [0, 0.2], [0.15, 0]], [[0.36, 0.25], [0.62, -0.05]]],
    W: [[[0, 1], [0.12, 0], [0.3, 0.55], [0.48, 0], [0.6, 1]]],
    X: [[[0, 0], [0.6, 1]], [[0, 1], [0.6, 0]]],
    Z: [[[0, 1], [0.6, 1], [0, 0], [0.6, 0]]],
    0: [[[0.15, 0], [0.45, 0], [0.6, 0.2], [0.6, 0.8], [0.45, 1], [0.15, 1], [0, 0.8], [0, 0.2], [0.15, 0]]],
    1: [[[0.12, 0.8], [0.32, 1], [0.32, 0]], [[0.1, 0], [0.54, 0]]],
    2: [[[0, 0.8], [0.15, 1], [0.45, 1], [0.6, 0.8], [0.6, 0.6], [0, 0], [0.6, 0]]],
    3: [[[0, 0.85], [0.15, 1], [0.45, 1], [0.6, 0.85], [0.6, 0.62], [0.45, 0.5], [0.2, 0.5]], [[0.45, 0.5], [0.6, 0.38], [0.6, 0.15], [0.45, 0], [0.15, 0], [0, 0.15]]],
    4: [[[0.45, 0], [0.45, 1], [0, 0.32], [0.6, 0.32]]],
    5: [[[0.6, 1], [0.05, 1], [0, 0.55], [0.42, 0.6], [0.6, 0.42], [0.6, 0.15], [0.45, 0], [0.15, 0], [0, 0.12]]],
    6: [[[0.55, 0.95], [0.3, 1], [0.1, 0.85], [0, 0.55], [0, 0.18], [0.15, 0], [0.45, 0], [0.6, 0.18], [0.6, 0.38], [0.45, 0.55], [0.15, 0.55], [0, 0.4]]],
    7: [[[0, 1], [0.6, 1], [0.22, 0]]],
    8: [[[0.3, 0.5], [0.08, 0.62], [0.08, 0.88], [0.22, 1], [0.38, 1], [0.52, 0.88], [0.52, 0.62], [0.3, 0.5], [0.04, 0.36], [0.04, 0.12], [0.18, 0], [0.42, 0], [0.56, 0.12], [0.56, 0.36], [0.3, 0.5]]],
    9: [[[0.6, 0.45], [0.45, 0.45], [0.15, 0.45], [0, 0.62], [0, 0.85], [0.15, 1], [0.45, 1], [0.6, 0.82], [0.6, 0.4], [0.5, 0.12], [0.3, 0], [0.05, 0.05]]],
    '&': [[[0.6, 0], [0.12, 0.62], [0.12, 0.88], [0.26, 1], [0.4, 0.88], [0.4, 0.7], [0, 0.32], [0, 0.12], [0.14, 0], [0.38, 0], [0.6, 0.3]]],
    "'": [[[0.3, 1], [0.24, 0.72]]],
    '.': [[[0.26, 0], [0.34, 0], [0.34, 0.08], [0.26, 0.08], [0.26, 0]]],
    '-': [[[0.1, 0.48], [0.5, 0.48]]],
  });
  // a line of text painted on a face: centred at c, reading along `right`, `up` the letters' up,
  // `out` the face's normal; cap height h (shrunk to fit maxW); bars `wt` of the height thick
  function paintText(m, c, right, up, out, text, h, k, maxW = 1e9, wt = 0.15) {
    const adv = (ch) => (ch === ' ' ? 0.5 : ch === 'I' || ch === '1' || ch === "'" || ch === '.' ? 0.5 : 0.82);
    let w = 0;
    for (const ch of text) w += adv(ch);
    w -= 0.22;
    if (w * h > maxW) h = maxW / w;
    const t = h * wt, base = add(c, up, -h / 2);
    let x = (-w * h) / 2;
    for (const ch of text) {
      const nar = adv(ch) === 0.5 && ch !== ' ', dx = nar ? -0.14 * h : 0;
      for (const st of FONT[ch] || []) for (let i = 0; i + 1 < st.length; i++) {
        const a = st[i], b = st[i + 1];
        const pa = add(add(base, right, x + dx + a[0] * h), up, a[1] * h), pb = add(add(base, right, x + dx + b[0] * h), up, b[1] * h);
        const d = sub(pb, pa), l = Math.hypot(d[0], d[1], d[2]);
        if (l < 1e-6) continue;
        const ax = [d[0] / l, d[1] / l, d[2] / l], side = unit(cross(out, ax));
        rbox(m, add(add(pa, d, 0.5), out, 0.002), ax, l / 2, side, t / 2, out, 0.002, 0, k);
      }
      // round joins and ends (a router's round bit): no square corner left poking out where two
      // strokes meet at a slant, so a letter's outline reads smooth instead of stair-stepped
      for (const st of FONT[ch] || []) for (const a of st) disc(m, add(add(add(base, right, x + dx + a[0] * h), up, a[1] * h), out, 0.004), out, t / 2, 10, k);
      x += adv(ch) * h;
    }
  }

  // ---- street corners (furniture.js cornerProps) -----------------------------------------------------
  // a signal head: the housing with a visor over each lens (red, amber, green; one of them lit), a
  // black backplate with a yellow edge in the West; c its middle, f the way it faces
  function sigHead(m, c, f, k, lit, plate) {
    const s = unit(cross(UP, f)), lens = [lin(0xff3a2a), lin(0xffb028), lin(0x3aff9a)], dim = (q) => shade(q, 0.12);
    rbox(m, c, f, 0.15, s, 0.165, UP, 0.48, 0.03, k); // the housing
    if (plate) { rbox(m, add(c, f, -0.17), f, 0.012, s, 0.3, UP, 0.62, 0.02, lin(0x1a1b1d)); rbox(m, add(c, f, -0.175), f, 0.006, s, 0.32, UP, 0.64, 0.02, lin(0xe0b62a)); }
    for (let i = 0; i < 3; i++) {
      const z = 0.31 - i * 0.31, lc = add(add(c, f, 0.152), UP, z);
      disc(m, lc, f, 0.1, 14, i === lit ? lens[i] : dim(lens[i])); // the lens
      revolve(m, add(lc, f, 0.002), f, [[0, 0.115], [0.02, 0.12], [0.2, 0.12]], 12, k, [false, false], Math.PI, Math.PI * 2); // its visor (the top half: basis(f)'s v points down)
    }
  }
  // a walk signal: the box, its hand or walker
  function walkSig(m, c, f, k) {
    const s = unit(cross(UP, f));
    rbox(m, c, f, 0.12, s, 0.17, UP, 0.17, 0.02, k);
    rbox(m, add(c, f, 0.122), f, 0.004, s, 0.13, UP, 0.13, 0, lin(0x101112));
    rbox(m, add(add(c, f, 0.125), s, -0.05), f, 0.003, s, 0.04, UP, 0.06, 0.01, lin(0xf08a2a)); // the hand, lit
  }
  // a street-name blade: a rounded board with the name both faces (h its cap height), an end cap
  // grid: Chicago's blades carry the street's place on the city grid at one end, small ('1600 N')
  function nameBlade(m, c, ax, name, k, ink, len, grid) {
    const nrm = unit(cross(UP, ax));
    if (grid) { len += 0.34; if (CP.stats) CP.stats.gridblade = (CP.stats.gridblade || 0) + 1; }
    rbox(m, c, ax, len / 2, nrm, 0.012, UP, 0.11, 0.02, k);
    rbox(m, c, ax, len / 2 - 0.02, nrm, 0.014, UP, 0.09, 0.01, ink); // the reflective border
    rbox(m, c, ax, len / 2 - 0.035, nrm, 0.016, UP, 0.075, 0.01, k);
    for (const sd of [1, -1]) {
      const out = nrm.map((v) => v * sd), right = cross(out.map((v) => -v), UP);
      if (!grid) { paintText(m, add(c, nrm, sd * 0.017), right, UP, out, name, 0.1, ink, len - 0.14); continue; }
      paintText(m, add(add(c, nrm, sd * 0.017), right, -0.15), right, UP, out, name, 0.1, ink, len - 0.5);
      const g = add(add(c, nrm, sd * 0.017), right, len / 2 - 0.2), [num, dir] = grid.split(' ');
      paintText(m, add(g, UP, 0.03), right, UP, out, num, 0.05, ink, 0.3); // the grid number over its direction
      paintText(m, add(g, UP, -0.035), right, UP, out, dir, 0.05, ink, 0.3);
    }
  }
  // A city's address grid on its blades, out from the map's origin taken as the grid's centre (Chicago:
  // State and Madison, 800 numbers to the mile; Los Angeles: Main and First, its hundred-blocks about
  // 1000 to the mile); a street running east-west is numbered by how far north or south it lies, one
  // running north-south by how far east or west. Null outside those cities.
  const GRIDS = [[/^chi-/, 800], [/^la-/, 1000]];
  function chiGrid(o, ax) {
    const pk = o.seg && MB.zones && MB.zones.streetPack ? MB.zones.streetPack(o.seg) : MB.buildings && MB.buildings.biomeAt ? MB.buildings.biomeAt(o.x, o.y) : '';
    const g = GRIDS.find(([re]) => re.test(pk || ''));
    if (!g) return null;
    const ew = Math.abs(ax[0]) >= Math.abs(ax[1]), d = ew ? o.y : o.x, n = Math.round((Math.abs(d) * g[1]) / 1609 / 100) * 100;
    return n === 0 ? (ew ? '0 N/S' : '0 E/W') : n + ' ' + (ew ? (d > 0 ? 'N' : 'S') : d > 0 ? 'E' : 'W');
  }
  function tsig(m, o) {
    const T = unit([o.tx, o.ty, 0]), Nr = unit([o.nx, o.ny, 0]), P = (a, b, z) => [o.x + T[0] * a + Nr[0] * b, o.y + T[1] * a + Nr[1] * b, o.z + z];
    const pole = lin(o.pole), head = lin(o.head), h = o.style === 'mast' ? 6.6 : o.style === 'nyc' ? 5.6 : 4.4, lit = (o.node ? o.node.length : 0) % 3 === 1 ? 1 : (o.node || '').length % 2 ? 0 : 2;
    if (o.style === 'nyc') {
      // the city's octagonal steel pole on a fluted base
      revolve(m, P(0, 0, 0), UP, [[0, 0.22], [0.08, 0.22], [0.12, 0.18], [0.75, 0.15], [0.8, 0.13], [h, 0.1]], 8, pole, [false, true]);
    } else {
      revolve(m, P(0, 0, 0), UP, [[0, 0.24], [0.02, 0.24], [0.04, 0.2], [0.06, 0.2]], 12, lin(0x8a8a86), [false, true]); // the base plate
      tube(m, P(0, 0, 0.05), P(0, 0, h), o.style === 'post' ? 0.075 : 0.13, 12, pole, o.style === 'post' ? 0.065 : 0.1);
      tube(m, P(0, 0, h), P(0, 0, h + 0.06), o.style === 'post' ? 0.08 : 0.12, 12, shade(pole, 0.9)); // the cap
    }
    if (o.arm) {
      const zA = h - 0.35;
      tube(m, P(0, 0.1, zA), P(0, o.arm, zA - 0.2), 0.07, 10, pole, 0.045); // the mast arm, tapering
      tube(m, P(0, 0.1, zA - 0.9), P(0, Math.min(1.6, o.arm * 0.4), zA - 0.08), 0.03, 6, pole); // its strut
      for (const u of o.heads) {
        const zc = zA - 0.2 * (u / o.arm) - 0.75;
        tube(m, P(0, u, zA - 0.2 * (u / o.arm)), P(0, u, zc + 0.48), 0.025, 6, pole); // the hanger
        sigHead(m, P(0.05, u, zc), T, head, lit, o.style === 'mast');
      }
      if (o.style === 'mast' && o.name) {
        const u = Math.min(o.arm - 0.6, o.arm * 0.55), c = P(0, u, zA - 0.2 * (u / o.arm) + 0.32);
        const len = Math.min(2.2, 0.32 + o.name.length * 0.15);
        rbox(m, c, Nr, len / 2, T, 0.02, UP, 0.2, 0.02, lin(o.blade));
        rbox(m, add(c, T, 0.022), Nr, len / 2 - 0.03, T, 0.002, UP, 0.17, 0, lin(o.letter));
        rbox(m, add(c, T, 0.024), Nr, len / 2 - 0.05, T, 0.002, UP, 0.15, 0, lin(o.blade));
        paintText(m, add(c, T, 0.027), cross(T.map((v) => -v), UP), UP, T, o.name, 0.17, lin(o.letter), len - 0.2);
        tube(m, P(0, u - len / 2 + 0.1, zA - 0.18), P(0, u - len / 2 + 0.1, zA + 0.12), 0.012, 5, pole); // its clamps
        tube(m, P(0, u + len / 2 - 0.1, zA - 0.18), P(0, u + len / 2 - 0.1, zA + 0.12), 0.012, 5, pole);
      }
    }
    if (o.style !== 'mast') {
      // a head on the pole itself, on a bracket, at the traffic
      tube(m, P(0, 0, h - 1.0), P(0.2, 0, h - 1.0), 0.03, 6, pole);
      sigHead(m, P(0.36, 0, h - 1.0), T, head, lit, false);
    }
    // the walk signals, one across each street the corner faces
    tube(m, P(0, 0, 2.7), P(0, 0.12, 2.7), 0.025, 6, pole);
    walkSig(m, P(0, 0.24, 2.7), Nr, head);
    tube(m, P(0, 0, 2.4), P(-0.12, 0, 2.4), 0.025, 6, pole);
    walkSig(m, P(-0.24, 0, 2.4), T.map((v) => -v), head);
    // the push button
    rbox(m, P(0.08, 0.1, 1.05), T, 0.03, Nr, 0.05, UP, 0.08, 0.01, lin(0xe0b62a));
    if (o.topNames && o.topNames.length === 2) {
      nameBlade(m, P(0, 0, h + 0.25), Nr, o.topNames[0], lin(o.blade), lin(o.letter), Math.min(1.6, 0.3 + o.topNames[0].length * 0.085), chiGrid(o, Nr));
      nameBlade(m, P(0, 0, h + 0.5), T, o.topNames[1], lin(o.blade), lin(o.letter), Math.min(1.6, 0.3 + o.topNames[1].length * 0.085), chiGrid(o, T));
      tube(m, P(0, 0, h), P(0, 0, h + 0.62), 0.03, 6, pole);
    }
  }
  function tspanPole(m, o) {
    const pole = lin(o.pole || 0x5a4a3a);
    tube(m, [o.x, o.y, o.z], [o.x, o.y, o.z + 7.8], 0.15, 9, pole, 0.12);
    tube(m, [o.x, o.y, o.z + 6.7], [o.x, o.y, o.z + 6.8], 0.17, 9, lin(0x5a5c5e)); // the span clamp
  }
  // a flashing beacon (furniture.js tspan .beacon): a square housing hung by its top, a yellow
  // lens with a visor on each of its four faces, the one now lit
  function beaconHead(m, c, f, k) {
    const s = unit(cross(UP, f)), amber = lin(0xf0b020), dim = lin(0x6a4a10), blk = lin(0x1c1d20);
    rbox(m, c, f, 0.2, s, 0.2, UP, 0.2, 0.02, k);
    rbox(m, add(c, UP, 0.23), f, 0.06, s, 0.06, UP, 0.04, 0.01, blk); // the hanger's clamp
    [f, s, f.map((x) => -x), s.map((x) => -x)].forEach((d, i) => {
      const e = unit(cross(UP, d)), lc = add(c, d, 0.205);
      disc(m, lc, d, 0.13, 16, blk); // the lens's back plate
      disc(m, add(lc, d, 0.006), d, 0.105, 16, i % 2 ? amber : dim); // the lens (two lit, two between flashes)
      for (let j = 0; j < 8; j++) { const a0 = (j / 8) * Math.PI, a1 = ((j + 1) / 8) * Math.PI; rbox(m, add(add(add(lc, d, 0.09), e, Math.cos((a0 + a1) / 2) * 0.13), UP, Math.sin((a0 + a1) / 2) * 0.13), d, 0.09, unit(add(e.map((x) => -x * Math.sin((a0 + a1) / 2)), UP, Math.cos((a0 + a1) / 2))), 0.03, unit(add(e.map((x) => x * Math.cos((a0 + a1) / 2)), UP, Math.sin((a0 + a1) / 2))), 0.006, 0.002, blk); } // its visor
    });
  }
  function tspan(m, o) {
    tspanPole(m, o);
    const [ax, ay] = o.a, [bx, by] = o.b, wire = lin(0x1c1d20), head = lin(o.head || 0xd8b02a), z0 = o.z;
    const wz = (f) => z0 + 6.75 - Math.sin(f * Math.PI) * 0.45; // the wire's sag
    const n = 16;
    for (let i = 0; i < n; i++) tube(m, [ax + (bx - ax) * (i / n), ay + (by - ay) * (i / n), wz(i / n)], [ax + (bx - ax) * ((i + 1) / n), ay + (by - ay) * ((i + 1) / n), wz((i + 1) / n)], 0.01, 4, wire);
    const L = Math.hypot(bx - ax, by - ay) || 1;
    for (const hd of o.heads) {
      const f = Math.min(1, Math.max(0, ((hd.x - ax) * (bx - ax) + (hd.y - ay) * (by - ay)) / (L * L))), zw = wz(f);
      tube(m, [hd.x, hd.y, zw], [hd.x, hd.y, zw - 0.35], 0.02, 5, wire);
      if (o.beacon) { beaconHead(m, [hd.x, hd.y, zw - 0.35 - 0.22], unit([hd.fx, hd.fy, 0]), head); continue; }
      sigHead(m, [hd.x, hd.y, zw - 0.35 - 0.5], unit([hd.fx, hd.fy, 0]), head, (hd.x * 7) % 3 < 1 ? 0 : 2, false);
    }
  }
  // a stop sign: the octagon (white border, red face, STOP both readable from the front; the back
  // plain galvanised), "ALL WAY" under it at an all-way stop, the name blades on top of one
  function stop(m, o) {
    const T = unit([o.tx, o.ty, 0]), S = unit(cross(UP, T)), base = [o.x, o.y, o.z], wood = o.post === 'wood';
    const postK = wood ? lin(0x6a5640) : lin(0x8a8e92);
    if (wood) rbox(m, add(base, UP, 1.3), T, 0.05, S, 0.05, UP, 1.3, 0.01, postK);
    else { rbox(m, add(base, UP, 1.3), T, 0.025, S, 0.025, UP, 1.3, 0.004, postK); for (let i = 1; i < 26; i++) rbox(m, add(add(base, UP, i * 0.1), T, 0.026), T, 0.001, S, 0.006, UP, 0.01, 0, lin(0x3a3c3e)); } // (the holes up the channel post)
    const c = add(add(base, UP, 2.15), T, 0.05), oct = (r) => Array.from({ length: 8 }, (_, i) => { const a = Math.PI / 8 + (i * Math.PI) / 4; return add(add(c, S, Math.cos(a) * r), UP, Math.sin(a) * r); });
    const face = (r, k, dz) => { const p = oct(r).map((q) => add(q, T, dz)), cc = add(c, T, dz); for (let i = 0; i < 8; i++) m.tri(cc, p[i], p[(i + 1) % 8], T, k); };
    face(0.38, lin(0xf4f2ea), 0.004); face(0.35, lin(0xc8282a), 0.007);
    const back = oct(0.38); for (let i = 0; i < 8; i++) m.tri(c, back[(i + 1) % 8], back[i], T.map((v) => -v), lin(0x9a9ea2));
    paintText(m, add(c, T, 0.008), S, UP, T, 'STOP', 0.21, lin(0xf4f2ea), 0.56, 0.17);
    if (o.allway) {
      const pc = add(add(base, UP, 1.66), T, 0.05);
      rbox(m, pc, S, 0.23, T, 0.006, UP, 0.07, 0.01, lin(0xc8282a));
      paintText(m, add(pc, T, 0.008), S, UP, T, 'ALL WAY', 0.07, lin(0xf4f2ea), 0.4);
    }
    if (o.names && o.names.length === 2) {
      rbox(m, add(base, UP, 2.7), T, 0.02, S, 0.02, UP, 0.2, 0.004, postK);
      nameBlade(m, add(base, UP, 2.66), S, o.names[0], lin(o.blade), lin(o.letter), Math.min(1.6, 0.3 + o.names[0].length * 0.085), chiGrid(o, S));
      nameBlade(m, add(base, UP, 2.88), T, o.names[1], lin(o.blade), lin(o.letter), Math.min(1.6, 0.3 + o.names[1].length * 0.085), chiGrid(o, T));
    }
  }
  // a Manhattan newsstand: a green steel kiosk with a raised roof, the front propped open over a
  // counter, papers stacked on it and magazines clipped up the racks in rows, its name over the
  // opening and the candy-and-soda board on its ends; a ribbed back to the kerb
  function newsstand(m, o) {
    const T = unit([o.tx, o.ty, 0]), N = unit([o.nx, o.ny, 0]), c = [o.x, o.y, o.z];
    const green = lin(0x2e5a3a), dk = lin(0x1e3a26), cream = lin(0xe8e0c8), at = (a, b, z) => add(add(add(c, T, a), N, b), UP, z);
    rbox(m, at(0, -0.1, 1.2), T, 1.3, N, 0.52, UP, 1.2, 0.02, green); // the body
    rbox(m, at(0, 0.5, 0.5), T, 1.3, N, 0.12, UP, 0.5, 0.01, green); // the counter's front
    rbox(m, at(0, 0.5, 1.02), T, 1.34, N, 0.16, UP, 0.025, 0.01, dk); // the counter top
    rbox(m, at(0, 0.0, 2.47), T, 1.44, N, 0.78, UP, 0.07, 0.02, dk); // the roof
    rbox(m, at(0, 0.0, 2.56), T, 1.2, N, 0.55, UP, 0.03, 0.01, dk);
    for (const sd of [-1, 1]) rbox(m, at(sd * 1.28, 0.5, 1.75), T, 0.03, N, 0.12, UP, 0.7, 0.008, green); // the opening's jambs
    // the propped flap over the opening
    const hinge = at(0, 0.62, 2.38), tip = add(add(hinge, N, 0.5), UP, 0.12);
    rbox(m, add(add(hinge, N, 0.25), UP, 0.06), T, 1.26, unit(sub(tip, hinge)), 0.26, unit(cross(T, unit(sub(tip, hinge)))), 0.012, 0.005, green);
    for (const sd of [-1, 1]) tube(m, at(sd * 1.15, 0.6, 1.8), add(tip, T, sd * 1.15), 0.008, 4, dk);
    // the magazines up the racks inside the opening, the papers on the counter
    const mags = [0xc83a2a, 0xe8c040, 0x3a6ac8, 0xe8e4dc, 0x2a2a2a, 0xd86a9a, 0x6ab84a, 0xe88a2a];
    let h = (o.x * 7 + o.y * 13) | 0;
    for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) {
      h = (h * 1103515245 + 12345) & 0x7fffffff;
      rbox(m, at(-1.08 + i * 0.27, 0.44 - r * 0.02, 1.25 + r * 0.27), T, 0.1, N, 0.008, UP, 0.12, 0, lin(mags[h % mags.length]));
    }
    for (let i = 0; i < 5; i++) rbox(m, at(-0.9 + i * 0.45, 0.52, 1.075 + (i % 2) * 0.02), T, 0.17, N, 0.13, UP, 0.03 + (i % 2) * 0.02, 0.004, lin(0xd8d4c8)); // the papers
    // the name over the opening, the boards on the ends, ribs down the back
    rbox(m, at(0, 0.63, 2.25), T, 1.2, N, 0.006, UP, 0.09, 0, cream);
    paintText(m, at(0, 0.64, 2.25), cross(N.map((v) => -v), UP), UP, N, 'NEWS  CANDY  SODA', 0.11, dk, 2.3);
    for (const sd of [-1, 1]) {
      const out = T.map((v) => v * sd);
      rbox(m, at(sd * 1.31, -0.1, 1.7), N, 0.4, out, 0.006, UP, 0.3, 0, cream);
      paintText(m, at(sd * 1.318, -0.1, 1.82), cross(out.map((v) => -v), UP), UP, out, 'LOTTO', 0.12, lin(0xc8282a), 0.7);
      paintText(m, at(sd * 1.318, -0.1, 1.58), cross(out.map((v) => -v), UP), UP, out, 'MAGAZINES', 0.08, dk, 0.75);
    }
    for (let i = 0; i < 12; i++) rbox(m, at(-1.2 + i * 0.218, -0.63, 1.2), T, 0.02, N, 0.01, UP, 1.1, 0, shade(green, 1.15)); // the back's ribs
  }
  // a New England fingerpost (furniture.js 'finger'): a square white post on a granite foot, a
  // moulded cap and a ball finial; under it a board to each street, one above the next, each
  // pointed at its far end, the town's name and its miles in black on both faces
  function finger(m, o) {
    const c = [o.x, o.y, o.z], white = lin(0xf2f0ea), ink = lin(0x1c1d1f), granite = lin(0x9a9894);
    const T = unit([o.tx, o.ty, 0]), N = unit([o.nx, o.ny, 0]), at = (z) => add(c, UP, z);
    rbox(m, at(0.12), T, 0.12, N, 0.12, UP, 0.14, 0.01, granite); // the granite foot
    rbox(m, at(1.62), T, 0.055, N, 0.055, UP, 1.36, 0.006, white); // the post
    rbox(m, at(3.0), T, 0.075, N, 0.075, UP, 0.025, 0.006, white); // its cap
    revolve(m, at(3.025), UP, [[0, 0.03], [0.03, 0.05], [0.07, 0.055], [0.11, 0.035], [0.12, 0.001]], 10, white, [false, false]); // the ball
    o.boards.forEach((bd, i) => {
      const D = unit([bd.dx, bd.dy, 0]), S = unit(cross(UP, D)), z = 2.75 - i * 0.26, L = 1.1, h = 0.085;
      const base = add(at(z), D, 0.06), mid = add(base, D, (L - 0.12) / 2);
      rbox(m, mid, D, (L - 0.12) / 2, S, 0.016, UP, h, 0.004, white); // the board
      const tip = add(base, D, L), b0 = add(base, D, L - 0.12);
      for (const sd of [-1, 1]) {
        const o2 = S.map((x) => x * sd * 0.016);
        m.tri(add(add(b0, UP, h), o2), add(tip, o2), add(add(b0, UP, -h), o2), S.map((x) => x * sd), white); // its point
      }
      m.tri(add(add(b0, UP, h), S, 0.016), add(add(b0, UP, h), S, -0.016), add(tip, S, -0.016), unit(add(UP, D, 0.7)), white);
      m.tri(add(add(b0, UP, h), S, 0.016), add(tip, S, -0.016), add(tip, S, 0.016), unit(add(UP, D, 0.7)), white);
      m.tri(add(add(b0, UP, -h), S, -0.016), add(add(b0, UP, -h), S, 0.016), add(tip, S, 0.016), unit(add(UP, D, -0.7)), shade(white, 0.85));
      m.tri(add(add(b0, UP, -h), S, -0.016), add(tip, S, 0.016), add(tip, S, -0.016), unit(add(UP, D, -0.7)), shade(white, 0.85));
      const text = bd.name + ' ' + bd.mi;
      for (const sd of [-1, 1]) {
        const out = S.map((x) => x * sd);
        paintText(m, add(add(base, D, 0.5), out, 0.017), cross(out.map((v) => -v), UP), UP, out, text, 0.065, ink, 0.86);
      }
    });
  }
  const CORNER = { tsig, tspan, 'tspan-pole': tspanPole, stop, newsstand, finger };
  // a cellar's steel doors flush in the sidewalk (New York): two leaves of diamond plate in an angle
  // frame, their hinges and the lifting rings
  function hatch(m, o) {
    const t = [o.t[0], o.t[1], 0], n = [o.n[0], o.n[1], 0], c = [o.x, o.y, o.z], steel = lin(0x6a6e70), dk = lin(0x3a3c3e);
    rbox(m, c, t, 0.62, n, 0.52, UP, 0.006, 0.004, dk); // the angle frame
    for (const sd of [-1, 1]) {
      const lc = add(c, t, sd * 0.3);
      rbox(m, add(lc, UP, 0.004), t, 0.285, n, 0.48, UP, 0.004, 0.003, steel); // a leaf
      for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) { const d1 = unit((i + j) % 2 ? add(t, n, 1) : sub(t, n)); rbox(m, add(add(add(lc, t, -0.24 + i * 0.096), n, -0.42 + j * 0.105), UP, 0.009), d1, 0.026, unit(cross(UP, d1)), 0.009, UP, 0.002, 0, shade(steel, 1.12)); } // the treads, crossed in turn
      for (const d of [-0.3, 0.3]) rbox(m, add(add(c, t, sd * 0.585), n, d), t, 0.025, n, 0.06, UP, 0.01, 0.004, dk); // its hinges
      ring(m, add(add(lc, t, -sd * 0.2), UP, 0.012), UP, 0.035, 0.006, 8, dk); // its lifting ring
    }
  }
  // a fire-department connection: the brass Y on its wall plate, two capped inlets on chains
  function siamese(m, o) {
    const t = [o.t[0], o.t[1], 0], n = [o.n[0], o.n[1], 0], c = [o.x, o.y, o.z], brass = lin(o.red ? 0xb83a2a : 0xb8923a), dk = lin(0x6a5228);
    disc(m, add(c, n, 0.005), n, 0.12, 12, shade(brass, 0.8)); // the plate
    tube(m, add(c, n, 0.005), add(c, n, 0.14), 0.05, 10, brass); // the stem
    for (const sd of [-1, 1]) {
      const a = add(c, n, 0.14), b = add(add(c, n, 0.26), t, sd * 0.11);
      tube(m, a, b, 0.04, 10, brass);
      const cd = unit(sub(b, a));
      revolve(m, b, cd, [[0, 0.055], [0.05, 0.055], [0.055, 0.04]], 10, shade(brass, 1.1), [false, true]); // the cap
      const cl = add(add(b, cd, 0.03), UP, -0.06);
      for (let j = 0; j < 4; j++) ring(m, add(add(cl, UP, -j * 0.025), n, -j * 0.02), t, 0.01, 0.003, 6, dk); // its chain
    }
    paintText(m, add(add(c, n, 0.007), UP, 0.08), cross(n.map((v) => -v), UP), UP, n, 'STANDPIPE', 0.018, dk, 0.2);
  }
  // a diner's roof sign: a steel box on two legs, a white border round a dark blue face, DINER in
  // red neon on it (both faces), a chrome cap along its top
  function dinersign(m, o) {
    const F = frame([o.x, o.y, o.z], o.t, o.n).use(m), { box, N } = F, w = o.w, steel = lin(0x8a8e92);
    for (const sd of [-1, 1]) { box(sd * w * 0.35, 0, 0.3, 0.05, 0.05, 0.3, 0.01, steel); box(sd * w * 0.35, 0, 0.01, 0.12, 0.12, 0.01, 0, steel); }
    box(0, 0, 1.1, w / 2, 0.08, 0.5, 0.02, lin(0xf0eee6)); // the border
    for (const sd of [-1, 1]) {
      box(0, sd * 0.081, 1.1, w / 2 - 0.08, 0.002, 0.42, 0, lin(0x1e2e4e)); // the face
      neonWord(m, F, 'DINER', 0, 0.82, 0.56, 0.11, N.map((v) => v * sd), lin(0xff4a3a), 0.022);
    }
    box(0, 0, 1.63, w / 2 + 0.04, 0.1, 0.03, 0.01, lin(0xd8dce0)); // the cap
  }
  // a Las Vegas pawn shop's roof sign (view3d.js pawnFront): PAWN in red neon over its yellow face,
  // the line under it painted, bulbs round the red border; the three gold balls on their chains
  function pawnsign(m, o) {
    const F = frame([o.x, o.y, o.z], o.t, o.n).use(m), { box, N, P } = F, w = o.w, gold = lin(0xd8a830), steel = lin(0x3a3c40);
    for (const sd of [-1, 1]) { box(sd * w * 0.35, 0, 0.7, 0.06, 0.06, 0.7, 0.01, steel); box(sd * w * 0.35, 0, 0.01, 0.14, 0.14, 0.01, 0, steel); } // the legs, their plates
    box(0, 0, 2.1, w / 2, 0.1, 0.7, 0.03, lin(0xb82020)); // the board's red border
    box(w / 2 + 0.3, 0, 2.85, 0.4, 0.04, 0.04, 0.01, steel); // the balls' bracket
    for (const s of [-1, 1]) {
      const out = N.map((v) => v * s), right = cross(out.map((x) => -x), UP);
      box(0, s * 0.1, 2.1, w / 2 - 0.12, 0.004, 0.58, 0, lin(0xf0c020)); // the face
      neonWord(m, F, 'PAWN', 0, 1.98, 0.64, 0.125, out, lin(0xff3a2a), 0.045);
      paintText(m, add(P(0, s * 0.105, 1.78), out, 0.002), right, UP, out, o.line, 0.24, lin(0x1a1a1a), w - 0.6, 0.17);
      for (let u = -w / 2 + 0.06; u <= w / 2 - 0.05; u += 0.25) for (const z of [1.46, 2.74]) revolve(m, P(u, s * 0.1, z), out, [[0, 0.035], [0.03, 0.04], [0.06, 0.001]], 6, BULB, [false, false]);
    }
    for (let i = 0; i < 3; i++) {
      const u = w / 2 + 0.55 + (i === 1 ? 0 : (i - 1) * 0.3), z = 2.55 - (i === 1 ? 0.5 : 0);
      revolve(m, P(u, 0, z), UP, [[-0.2, 0.001], [-0.17, 0.11], [-0.08, 0.19], [0, 0.2], [0.08, 0.19], [0.17, 0.11], [0.2, 0.001]], 12, gold, [false, false]);
      tube(m, P(u, 0, z + 0.2), P(Math.min(u, w / 2 + 0.7), 0, 2.81), 0.008, 4, steel);
    }
  }
  // a hotel's sign along the front of its roof (view3d.js): its name in channel letters on the lit face
  function roofsign(m, o) {
    const F = frame([o.x, o.y, o.z], o.t, o.n).use(m), lh = Math.min(0.72, (o.w - 0.4) / (o.name.length * 0.82));
    neonWord(m, F, o.name, 0, -lh / 2, lh, 0.24, F.N, shade(o.ink, 0.8), 0.05);
  }
  // a corner store's window signs (view3d shop bays 'winsign'): a neon word hung inside the glass on
  // its dark backing (COLD BEER, OPEN, LOTTO), and a printed ATM card stuck on the pane
  function winsign(m, o) {
    const F = frame([o.x, o.y, o.z], o.t, o.n).use(m), { box, N } = F;
    const NEON_K = [0xff4a3a, 0x3ab0ff, 0xffd040, 0x5aff7a].map(lin);
    o.words.forEach((wd, i) => {
      const u = o.us[i], h = wd.length > 5 ? 0.11 : 0.14, wdt = wd.length * 0.82 * h + 0.12;
      box(u, 0.082, 0.08, wdt / 2, 0.004, h / 2 + 0.06, 0.002, lin(0x15161a)); // its backing (on the glass, 0.07 out: the room behind is painted)
      neonWord(m, F, wd, u, 0.08 - h / 2, h, 0.096, N, NEON_K[(o.s + i) % NEON_K.length], 0.008);
    });
    if (o.atm != null) {
      box(o.atm, 0.074, -0.25, 0.09, 0.002, 0.06, 0, lin(0xf0f0ec));
      paintText(m, F.P(o.atm, 0.077, -0.25), cross(N.map((v) => -v), UP), UP, N, 'ATM', 0.07, lin(0x1a4aa8), 0.16);
    }
  }
  // a doorman's canopy (Manhattan): a fabric barrel on a frame from the door to the kerb, a valance
  // with the address on its front and sides, two brass poles with their bases, a carpet under it
  function canopy(m, o) {
    const t = [o.t[0], o.t[1], 0], n = [o.n[0], o.n[1], 0], c = [o.x, o.y, o.z], w = o.w, dp = o.depth, k = o.awn, brass = lin(0xc8a24a), dk = shade(k, 0.6);
    const at = (a, b, z) => add(add(add(c, t, a), n, b), UP, z), cream = lin(0xf0e8d0);
    for (let i = 0; i < 8; i++) { // the barrel top, a strip at a time
      const a0 = (Math.PI * i) / 8, a1 = (Math.PI * (i + 1)) / 8, p = (a) => [Math.cos(a) * w, 2.72 + Math.sin(a) * 0.32];
      const [u0, z0] = p(a0), [u1, z1] = p(a1), nr = unit(add(t.map((v) => v * (Math.cos((a0 + a1) / 2))), UP, Math.sin((a0 + a1) / 2)));
      m.quad(at(u0, 0, z0), at(u1, 0, z1), at(u1, dp, z1), at(u0, dp, z0), nr, k);
      m.quad(at(u0, 0, z0 - 0.01), at(u0, dp, z0 - 0.01), at(u1, dp, z1 - 0.01), at(u1, 0, z1 - 0.01), nr.map((v) => -v), dk);
      m.quad(at(u0, dp, z0), at(u1, dp, z1), at(u1, dp, 2.72), at(u0, dp, 2.72), n, k); // its end
    }
    rbox(m, at(0, dp, 2.6), t, w + 0.01, n, 0.012, UP, 0.13, 0.004, k); // the valance across the end
    for (const sd of [-1, 1]) rbox(m, at(sd * (w + 0.005), dp / 2, 2.6), t, 0.012, n, dp / 2, UP, 0.13, 0.004, k);
    paintText(m, at(0, dp + 0.014, 2.6), cross(n.map((v) => -v), UP), UP, n, o.num, 0.16, cream, w * 1.6);
    for (const sd of [-1, 1]) { const out = t.map((v) => v * sd); paintText(m, at(sd * (w + 0.018), dp / 2, 2.6), cross(out.map((v) => -v), UP), UP, out, o.num, 0.15, cream, dp * 0.8); }
    for (let j = 0.6; j < dp; j += 0.9) { const ring0 = []; for (let i = 0; i <= 8; i++) { const a = (Math.PI * i) / 8; ring0.push(at(Math.cos(a) * (w - 0.02), j, 2.72 + Math.sin(a) * 0.3)); } for (let i = 0; i < 8; i++) tube(m, ring0[i], ring0[i + 1], 0.008, 4, brass); } // the frame's hoops under it
    for (const sd of [-1, 1]) {
      const b0 = at(sd * (w - 0.05), dp - 0.05, 0);
      tube(m, b0, add(b0, UP, 2.72), 0.028, 10, brass); // a pole
      revolve(m, b0, UP, [[0, 0.09], [0.05, 0.09], [0.1, 0.05], [0.16, 0.035]], 12, brass, [false, true]); // its base
      revolve(m, add(b0, UP, 2.72), UP, [[0, 0.04], [0.06, 0.03]], 10, brass, [true, true]); // its cap
      tube(m, at(sd * (w - 0.05), 0, 2.45), add(b0, UP, 2.45), 0.012, 6, brass); // a rail along the side
    }
    rbox(m, at(0, dp / 2, 0.006), t, w - 0.2, n, dp / 2, UP, 0.006, 0.002, shade(k, 0.8)); // the carpet
  }
  // a hotel's flagpole: angled up off the wall over the door, the flag hanging from it
  function flagpole(m, o) {
    const t = [o.t[0], o.t[1], 0], n = [o.n[0], o.n[1], 0], c = [o.x, o.y, o.z];
    const dir = unit(add(n.map((v) => v * Math.cos(0.6)), UP, Math.sin(0.6))), tip = add(c, dir, 1.9);
    rbox(m, c, t, 0.06, n, 0.02, UP, 0.1, 0.01, lin(0x8a8e92)); // the bracket
    tube(m, c, tip, 0.022, 8, lin(0xe0e0d8));
    revolve(m, tip, dir, [[0, 0.035], [0.04, 0.03], [0.06, 0]], 8, lin(0xc8a24a), [false, false]); // the ball
    const k = lin(o.c), a0 = add(c, dir, 0.5), a1 = add(c, dir, 1.75), dn = 1.1;
    const wave = (p, f) => add(p, t, Math.sin(f * 5) * 0.06);
    for (let i = 0; i < 6; i++) { // the flag, hanging in folds
      const f0 = i / 6, f1 = (i + 1) / 6, p0 = add(a0, sub(a1, a0), f0), p1 = add(a0, sub(a1, a0), f1);
      const q0 = wave(p0, f0), q1 = wave(p1, f1), r0 = add(q0, UP, -dn), r1 = add(q1, UP, -dn);
      m.quad(q0, q1, r1, r0, t, k); m.quad(q0, r0, r1, q1, t.map((v) => -v), shade(k, 0.85));
    }
  }
  // a sidewalk shed: steel posts painted green on the outer edge, a beam over them, the plywood
  // deck and its parapet (POST NO BILLS stencilled on it), lights under the deck
  function shed(m, o) {
    const t = [o.t[0], o.t[1], 0], n = [o.n[0], o.n[1], 0], c = [o.x, o.y, o.z], dp = o.depth, L = o.len, H = o.hd || 3.05;
    const green = lin(0x2e5a3a), dk = lin(0x1e3a26), at = (a, b, z) => add(add(add(c, t, a), n, b), UP, z);
    rbox(m, at(L / 2, dp / 2, H), t, L / 2 - 0.1, n, dp / 2, UP, 0.06, 0.01, green); // the deck
    rbox(m, at(L / 2, dp - 0.08, H - 0.15), t, L / 2 - 0.1, n, 0.08, UP, 0.09, 0.01, dk); // the beam
    rbox(m, at(L / 2, 0.08, H - 0.15), t, L / 2 - 0.1, n, 0.06, UP, 0.09, 0.01, dk); // its ledger on the wall
    for (let j = 0.5; j < L - 0.3; j += 1.2) rbox(m, at(j, dp / 2, H - 0.11), t, 0.04, n, dp / 2 - 0.1, UP, 0.05, 0.005, dk); // the joists
    rbox(m, at(L / 2, dp - 0.02, H + 0.55), t, L / 2 - 0.1, n, 0.02, UP, 0.45, 0.005, green); // the parapet
    const out = n, right = cross(out.map((v) => -v), UP);
    for (let j = 2; j < L - 1.5; j += 4.8) paintText(m, at(j, dp + 0.002, H + 0.55), right, UP, out, 'POST NO BILLS', 0.1, lin(0xe8e4dc), 2.2);
    for (const u of o.posts) {
      const p = at(u, dp - 0.08, 0);
      rbox(m, add(p, UP, H / 2 - 0.05), t, 0.05, n, 0.05, UP, H / 2 - 0.05, 0.006, green);
      rbox(m, add(p, UP, 0.01), t, 0.1, n, 0.1, UP, 0.01, 0.002, dk); // its base plate
      rbox(m, add(p, UP, H - 0.29), unit(add(t, UP, 1)), 0.25, n, 0.02, unit(sub(UP, t)), 0.02, 0, green); // a knee brace
    }
    for (let j = 1.2; j < L - 0.5; j += 2.4) { rbox(m, at(j, dp / 2, H - 0.22), t, 0.3, n, 0.04, UP, 0.015, 0.004, lin(0xfff4d8)); } // the lights
  }
  // a shop's name painted on its board (view3d.js shop bays): o at the board's face, t along it, n out
  function shopname(m, o) {
    const n = [o.n[0], o.n[1], 0], t = [o.t[0], o.t[1], 0], c = [o.x, o.y, o.z];
    paintText(m, add(c, n, 0.004), cross(n.map((v) => -v), UP), UP, n, o.name, Math.min(0.42, o.h * 0.5), o.letter, o.w * 0.84);
    void t;
  }

  // two galvanized cans in a brownstone's areaway (view3d.js areaways): ribbed bodies, domed lids with
  // a bail handle, side handles, a chain through both handles to the railing so nobody walks off with them
  function areacans(m, o) {
    const zinc = lin(0x9aa0a4), dk = lin(0x6c7176), chainK = lin(0x55595d), t = [o.t[0], o.t[1], 0], n = [o.n[0], o.n[1], 0];
    const holds = [];
    o.cans.forEach((p, i) => {
      const c = [p.x, p.y, o.z], k = shade(zinc, 0.92 + 0.12 * (((o.s >> i) & 3) / 3));
      revolve(m, c, UP, [[0, 0.22], [0.02, 0.23], [0.14, 0.235], [0.15, 0.25], [0.17, 0.235], [0.36, 0.24], [0.37, 0.255], [0.39, 0.24], [0.58, 0.245], [0.59, 0.26], [0.61, 0.245], [0.74, 0.25], [0.76, 0.255]], 16, k, [false, false]); // the body and its ribs
      const lz = 0.76 + (i && o.s % 3 === 0 ? 0.03 : 0); // (one lid left sitting a little high)
      revolve(m, add(c, UP, lz), UP, [[0, 0.275], [0.04, 0.275], [0.05, 0.25], [0.1, 0.17], [0.12, 0.001]], 16, shade(k, 1.06), [true, false]); // the lid
      const ha = add(add(c, UP, lz + 0.12), t, -0.07), hb = add(add(c, UP, lz + 0.12), t, 0.07);
      tube(m, add(ha, UP, -0.01), add(ha, UP, 0.04), 0.008, 5, dk);
      tube(m, add(hb, UP, -0.01), add(hb, UP, 0.04), 0.008, 5, dk);
      tube(m, add(ha, UP, 0.04), add(hb, UP, 0.04), 0.01, 6, dk); // its bail handle
      for (const sd of [-1, 1]) {
        const h0 = add(add(c, UP, 0.62), t, sd * 0.25), h1 = add(h0, t, sd * 0.04);
        tube(m, add(h0, UP, 0.04), add(h1, UP, 0.04), 0.008, 5, dk);
        tube(m, add(h0, UP, -0.04), add(h1, UP, -0.04), 0.008, 5, dk);
        tube(m, add(h1, UP, -0.04), add(h1, UP, 0.04), 0.01, 6, dk); // a side handle
        if (sd > 0) holds.push(h1);
      }
    });
    // the chain: through the first can's handle, the second's, then up to the railing, sagging between
    const pts = [holds[0], holds[1], o.rail];
    for (let j = 0; j + 1 < pts.length; j++) {
      const a = pts[j], b = pts[j + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), nl = Math.max(3, Math.round(L / 0.035));
      for (let i = 0; i < nl; i++) {
        const u = (i + 0.5) / nl, q = add(add(a, sub(b, a), u), UP, -Math.sin(Math.PI * u) * L * 0.12);
        const dir = unit(sub(b, a)), side = i % 2 ? UP : unit(cross(dir, UP));
        ring(m, q, side, 0.014, 0.0035, 6, chainK); // a link, turned a quarter to the last
      }
    }
    rbox(m, add(add(o.rail, n, -0.03), UP, -0.04), t, 0.02, n, 0.009, UP, 0.025, 0.003, lin(0xb08a3a)); // the padlock at the railing
    ring(m, add(add(o.rail, n, -0.03), UP, -0.005), t, 0.014, 0.003, 6, lin(0x8c9196)); // its shackle
  }
  // a back porch's pulley clotheslines (view3d.js clotheslines): for each line a pulley on a bracket at
  // the porch post and one on the pole, the loop of line between them (the lower run sagging more),
  // and the washing pegged along the upper run: sheets, shirts with their sleeves, towels, trousers
  function clothesline(m, o) {
    const lineK = lin(0xe8e6e0), steel = lin(0x6a6e72), pegK = lin(0xc8b48a);
    for (const ln of o.lines) {
      const A = ln.a, Bp = ln.b, d = sub(Bp, A), L = Math.hypot(d[0], d[1], d[2]), u = unit([d[0], d[1], 0]), side = unit(cross(u, UP));
      const on = (f, dz, sag) => add(add(A, d, f), UP, dz - Math.sin(Math.PI * f) * L * sag);
      for (const [end, dir] of [[A, 1], [Bp, -1]]) {
        ring(m, add(end, UP, -0.06), side, 0.05, 0.008, 8, steel); // the pulley wheel
        tube(m, add(end, UP, 0.0), add(add(end, UP, 0.06), u, -dir * 0.12), 0.01, 5, steel); // its bracket
      }
      for (const [dz, sag] of [[0, 0.025], [-0.12, 0.04]]) {
        const n = 10;
        for (let i = 0; i < n; i++) tube(m, on(i / n, dz, sag), on((i + 1) / n, dz, sag), 0.0035, 4, lineK, 0.0035, [false, false]); // a run of the line
      }
      for (const it of ln.items) {
        const c = on(it.f, 0, 0.025), k = it.k, k2 = shade(k, 0.88), hw = it.w;
        const P = (a, z, s = 0) => add(add(add(c, u, a), UP, z), side, s);
        if (it.kind === 'sheet' || it.kind === 'towel') {
          rbox(m, P(0, -it.h / 2), u, hw, side, 0.004, UP, it.h / 2, 0, k); // hanging straight down from the line
          if (it.kind === 'towel') rbox(m, P(0, -it.h + 0.03, 0.005), u, hw, side, 0.002, UP, 0.02, 0, k2); // its hem band
        } else if (it.kind === 'shirt') {
          rbox(m, P(0, -0.04 - it.h / 2), u, hw, side, 0.006, UP, it.h / 2, 0, k); // upside down by its tail
          for (const s of [-1, 1]) rbox(m, P(s * (hw + 0.05), -0.04 - it.h + 0.16, 0.004), u, 0.05, side, 0.005, UP, 0.15, 0, k2); // its sleeves hanging
        } else {
          for (const s of [-1, 1]) rbox(m, P(s * hw * 0.5, -it.h / 2), u, hw * 0.48, side, 0.006, UP, it.h / 2, 0, s > 0 ? k : k2); // the legs, pegged by the cuffs
        }
        for (const s of [-1, 1]) rbox(m, P(s * (hw - 0.03), -0.01), u, 0.006, side, 0.008, UP, 0.03, 0, pegK); // the pegs
      }
    }
  }
  // a window box (view3d.js windowBoxes): the painted box with a raised panel on its front, an iron
  // bracket under each end, dark soil, a mound of leaves with flowers in two colours, ivy trailing
  // down over the front
  const BLOOMS = [0xd8303a, 0xf2f0ea, 0xe0457b, 0xf2c230, 0xb34fd1, 0xe8692c, 0x6f7fe0];
  function winbox(m, o) {
    const F = frame([o.x, o.y, o.z], o.t, o.n).use(m), { box, P } = F, k = o.col, hw = o.hw, leaf = lin(0x3d6a35), leaf2 = lin(0x557f3e), soil = lin(0x3a2c22), iron = lin(0x1e2022);
    box(0, 0, 0.09, hw, 0.1, 0.09, 0.006, k); // the box
    box(0, 0.101, 0.09, hw - 0.05, 0.004, 0.05, 0.003, shade(k, 1.08)); // its front panel
    box(0, 0, 0.175, hw - 0.02, 0.085, 0.006, 0, soil);
    for (const e of [-hw + 0.08, hw - 0.08]) { box(e, -0.04, -0.03, 0.012, 0.06, 0.03, 0, iron); box(e, 0.02, -0.06, 0.012, 0.012, 0.012, 0, iron); } // the brackets
    const h1 = (q) => hash1(o.s * 0.37 + q * 1.31), c1 = lin(BLOOMS[o.s % BLOOMS.length]), c2 = lin(BLOOMS[(o.s >> 3) % BLOOMS.length]);
    const n = Math.max(6, Math.round(hw * 16));
    for (let i = 0; i < n; i++) {
      const u = -hw + 0.05 + ((2 * hw - 0.1) * (i + 0.5)) / n, d = (h1(i) - 0.5) * 0.12, ht = 0.08 + h1(i + 40) * 0.12;
      box(u, d, 0.17 + ht / 2, 0.055, 0.05, ht / 2, 0.025, i % 3 ? leaf : leaf2); // a clump of leaves
      box(u + 0.03, d - 0.03, 0.17 + ht * 0.4, 0.04, 0.04, ht * 0.4, 0.02, i % 2 ? leaf2 : leaf); // and one beside it
      for (let j = 0; j < 2; j++) if (h1(i * 3 + j + 80) < 0.75) box(u + (h1(i + 9 + j) - 0.5) * 0.08, d + (h1(i + 19 + j) - 0.5) * 0.06 + 0.02, 0.18 + ht * (0.8 + j * 0.25), 0.026, 0.026, 0.02, 0.012, h1(i + 120 + j) < 0.6 ? c1 : c2); // its flowers
    }
    for (let i = 0; i < 4; i++) {
      const u0 = -hw + 0.08 + h1(i + 200) * (2 * hw - 0.16), l = 0.14 + h1(i + 210) * 0.24, nl = Math.round(l / 0.04);
      for (let j = 0; j < nl; j++) box(u0 + (j % 2 ? 0.018 : -0.018), 0.108 + (j % 2) * 0.004, 0.17 - j * 0.04, 0.022, 0.006, 0.02, 0.008, j % 3 ? leaf2 : leaf); // ivy trailing down the front, leaf by leaf
    }
  }
  // a New Orleans gallery's life (view3d.js galleryLife), in the gallery's frame (u along the front,
  // d out from the wall): Boston ferns in wire baskets hung on three chains from the deck or roof
  // above, fronds arching out and down; clay and glazed pots by the railing with a leafy plant or a
  // spiky one; and bunting in purple, green and gold swagged off the railing, or a banner hung down it
  const FESTIVE = [0x6a2a8a, 0x2a7a3a, 0xe0b02a];
  function gallerylife(m, o) {
    const F = frame([o.a[0], o.a[1], 0], o.t, o.n).use(m), { box, P } = F, D = o.D;
    const fern = lin(0x4f8a3a), fern2 = lin(0x3c7030), wire = lin(0x2a2c2e), moss = lin(0x5a4a32);
    const h1 = (s, q) => hash1(s * 0.731 + q * 1.37);
    o.hangs.forEach((hg, hi) => {
      const top = P(hg.u, D - 0.45, hg.z), bz = hg.z - 0.62, c = P(hg.u, D - 0.45, bz);
      revolve(m, c, UP, [[-0.14, 0.001], [-0.12, 0.12], [-0.05, 0.19], [0.04, 0.21]], 10, moss, [false, false]); // the moss-lined wire basket
      ring(m, add(c, UP, 0.04), UP, 0.21, 0.006, 12, wire); // its rim
      for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; tube(m, add(add(add(c, UP, 0.04), F.T, Math.cos(a) * 0.2), F.N, Math.sin(a) * 0.2), top, 0.004, 4, wire); } // its three chains
      tube(m, add(top, UP, -0.01), add(top, UP, 0.02), 0.012, 5, wire); // the hook
      revolve(m, add(c, UP, 0.03), UP, [[0, 0.2], [0.08, 0.2], [0.16, 0.14], [0.2, 0.001]], 10, fern2, [false, false]); // the crown
      const nf = 26;
      for (let i = 0; i < nf; i++) { // fronds out from the crown, arching and drooping: flat blades, leaflets either side
        const a = (i / nf) * Math.PI * 2 + h1(hi, i), L = 0.4 + h1(hi, i + 30) * 0.35, dir = add(F.T.map((x) => x * Math.cos(a)), F.N.map((x) => x * Math.sin(a)));
        const sd = unit(cross(dir, UP)), up0 = 0.12 + (i % 3) * 0.04, k = (i + hi) % 3 ? fern : fern2;
        let p = add(c, UP, up0);
        for (let j = 0; j < 5; j++) {
          const q = add(add(p, dir, L / 5), UP, 0.07 - j * 0.1 * (1 + h1(hi, i + 60))), w = 0.06 - j * 0.01, mdl = add(add(p, sub(q, p), 0.5), UP, 0);
          const nrm = unit(cross(sub(q, p), sd));
          m.quad(add(p, sd, -w), add(p, sd, w), add(q, sd, w * 0.8), add(q, sd, -w * 0.8), nrm, k);
          m.quad(add(p, sd, w), add(p, sd, -w), add(q, sd, -w * 0.8), add(q, sd, w * 0.8), nrm.map((x) => -x), shade(k, 0.8));
          void mdl;
          p = q;
        }
      }
    });
    for (const pt of o.pots) {
      const c = P(pt.u, D - 0.35, pt.z), k = pt.k;
      revolve(m, c, UP, [[0, 0.11], [0.26, 0.15], [0.28, 0.17], [0.32, 0.17], [0.32, 0.001]], 10, k, [true, false]); // the pot and its lip
      if (pt.s % 3) {
        for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.04 + h1(pt.s, i) * 0.08; rbox(m, add(add(add(c, UP, 0.42 + h1(pt.s, i + 9) * 0.18), F.T, Math.cos(a) * r), F.N, Math.sin(a) * r), F.T, 0.08, F.N, 0.07, UP, 0.07, 0.03, i % 2 ? fern : fern2); } // a leafy plant
      } else {
        for (let i = 0; i < 9; i++) { const a = i * 2.4; tube(m, add(c, UP, 0.3), add(add(add(c, UP, 0.62 + h1(pt.s, i) * 0.2), F.T, Math.cos(a) * 0.18), F.N, Math.sin(a) * 0.18), 0.02, 3, fern2, 0.004); } // a spiky one
      }
    }
    for (const fl of o.flags) {
      if (fl.kind === 'bunting') { // three half-round swags in the three colours, a rosette where they meet
        for (let i = 0; i < 3; i++) {
          const u0 = fl.u - 0.75 + i * 0.5, k = lin(FESTIVE[(i + fl.s) % 3]), n = 6;
          for (let j = 0; j < n; j++) {
            const a0 = (j / n) * Math.PI, a1 = ((j + 1) / n) * Math.PI;
            const A = P(u0 + 0.25 - Math.cos(a0) * 0.25, D + 0.03, fl.z + 1.0 - Math.sin(a0) * 0.28), Bq = P(u0 + 0.25 - Math.cos(a1) * 0.25, D + 0.03, fl.z + 1.0 - Math.sin(a1) * 0.28);
            m.quad(add(A, UP, 0.02), add(Bq, UP, 0.02), add(P(u0 + 0.25 - Math.cos(a1) * 0.2, D + 0.03, fl.z + 1.0), UP, 0), add(P(u0 + 0.25 - Math.cos(a0) * 0.2, D + 0.03, fl.z + 1.0), UP, 0), F.N, k);
          }
          ring(m, P(u0, D + 0.04, fl.z + 0.98), F.N, 0.05, 0.02, 8, lin(FESTIVE[(i + fl.s + 2) % 3]));
        }
      } else { // a banner in three bands tied to the top rail
        for (let i = 0; i < 3; i++) box(fl.u, D + 0.03, fl.z + 0.98 - 0.16 - i * 0.3, 0.3, 0.004, 0.15, 0, lin(FESTIVE[(i + fl.s) % 3]));
        for (const s of [-1, 1]) tube(m, P(fl.u + s * 0.27, D + 0.03, fl.z + 0.98), P(fl.u + s * 0.27, D - 0.08, fl.z + 1.0), 0.006, 4, lin(0xe8e4da)); // its ties
      }
    }
  }
  // a Quarter gas lantern (view3d.js quarterLanterns), z at its foot: a copper body of four glass
  // sides between corner posts, a flared cap with a smoke bell and a ring on top, a bottom pan, the
  // gas flame lit inside, and the scrolled iron bracket back to the wall
  function gaslantern(m, o) {
    // (o.iron: a Spanish Revival house's black iron lantern, amber glass, an electric lamp)
    const F = frame([o.x, o.y, o.z], o.t, o.n).use(m), { box, P } = F, cu = o.iron ? lin(0x1c1d1f) : lin(0x3f6a5a), cu2 = o.iron ? lin(0x141516) : lin(0x2f5446), iron = lin(0x1e2022), glass = o.iron ? lin(0xe0a850) : lin(0xe8dcb8), flame = lin(0xffc860);
    box(0, 0, -0.08, 0.1, 0.1, 0.03, 0.01, cu2); // the bottom pan
    revolve(m, P(0, 0, -0.11), UP, [[0, 0.001], [0.03, 0.06], [0.04, 0.001]], 8, cu2, [false, false]); // its finial
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(a * 0.115, b * 0.115, 0.13, 0.012, 0.012, 0.19, 0, cu); // the corner posts
    for (const [du, dd, hu, hd] of [[0, -0.115, 0.1, 0.003], [0, 0.115, 0.1, 0.003], [-0.115, 0, 0.003, 0.1], [0.115, 0, 0.003, 0.1]]) box(du, dd, 0.13, hu, hd, 0.18, 0, glass); // the glass
    box(0, 0, -0.04, 0.12, 0.12, 0.012, 0, cu); box(0, 0, 0.31, 0.12, 0.12, 0.012, 0, cu); // the frame's rails
    revolve(m, P(0, 0, 0.32), UP, [[0, 0.17], [0.02, 0.17], [0.1, 0.07], [0.16, 0.05], [0.2, 0.06], [0.23, 0.001]], 4, cu, [true, false], Math.PI / 4, Math.PI / 4 + Math.PI * 2); // the flared cap and smoke bell
    ring(m, P(0, 0, 0.6), F.T, 0.04, 0.008, 8, cu2); // the ring
    tube(m, P(0, 0, 0.02), P(0, 0, 0.1), 0.012, 6, iron); // the burner
    for (const s of [-1, 1]) revolve(m, P(s * 0.025, 0, 0.1), UP, [[0, 0.001], [0.04, 0.022], [0.09, 0.001]], 6, flame, [false, false]); // its two flames
    tube(m, P(0, 0, 0.42), P(0, -0.4, 0.42), 0.014, 6, iron); // the bracket arm
    tube(m, P(0, -0.4, 0.12), P(0, -0.4, 0.5), 0.014, 6, iron); // its plate post on the wall
    for (let i = 0; i < 8; i++) { const a0 = (i / 8) * Math.PI * 1.6, a1 = ((i + 1) / 8) * Math.PI * 1.6, r0 = 0.11 - i * 0.008, r1 = 0.11 - (i + 1) * 0.008; tube(m, P(0, -0.3 + Math.cos(a0) * r0 * 0.9, 0.3 + Math.sin(a0) * r0), P(0, -0.3 + Math.cos(a1) * r1 * 0.9, 0.3 + Math.sin(a1) * r1), 0.008, 4, iron); } // the scroll under the arm
  }
  // a shotgun's front overhang close up (view3d.js frontOverhang): in each bracket a sawn scroll
  // filling the angle between the arm and the brace (a big C-scroll, a spiral, two roundels and a
  // teardrop), a turned drop under the arm's end; and a spindle frieze under the eave, top and
  // bottom rails with turned spindles between, stopping short of the brackets
  function gingerbread(m, o) {
    const F = frame([o.a[0], o.a[1], 0], o.t, o.n).use(m), { box, P } = F, k = o.col, D = o.D, zw = o.zw, ze = o.ze, len = o.len;
    const zArm = zw - 0.06 - (zw - ze) * 0.82 - 0.07, dE = D * 0.82;
    const armZ = (d) => zw - 0.14 + ((zArm - (zw - 0.14)) * (d - 0.04)) / (dE - 0.04), braceZ = (d) => zw - 1.05 + ((zArm - 0.05 - (zw - 1.05)) * (d - 0.04)) / (dE - 0.04);
    const curve = (u, pts, r) => { for (let i = 0; i + 1 < pts.length; i++) tube(m, P(u, pts[i][0], pts[i][1]), P(u, pts[i + 1][0], pts[i + 1][1]), r, 4, k); };
    for (let j = 0; j <= o.m; j++) {
      const u = 0.25 + ((len - 0.5) * j) / o.m;
      // the C-scroll, from low on the wall out and up under the arm
      const cs = []; for (let i = 0; i <= 10; i++) { const a = Math.PI * 1.1 + (i / 10) * Math.PI * 1.2; cs.push([0.42 + Math.cos(a) * 0.3, armZ(0.42) - 0.42 + Math.sin(a) * 0.3]); }
      curve(u, cs, 0.032);
      // a spiral out at the arm's end, winding in
      const sp = [], c0 = [dE - 0.28, (armZ(dE - 0.28) + braceZ(dE - 0.28)) / 2 + 0.02]; for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI * 3, r = 0.13 * (1 - i / 19); sp.push([c0[0] + Math.cos(a) * r, c0[1] + Math.sin(a) * r]); }
      curve(u, sp, 0.026);
      for (const [d, z, r] of [[0.2, armZ(0.2) - 0.16, 0.07], [0.66, armZ(0.66) - 0.13, 0.05]]) ring(m, P(u, d, z), F.T, r, 0.022, 10, k); // roundels
      revolve(m, P(u, 0.14, braceZ(0.14) + 0.18), F.T, [[-0.02, 0.001], [-0.01, 0.06], [0.01, 0.05], [0.02, 0.001]], 8, k); // a teardrop boss
      revolve(m, P(u, dE, zArm - 0.62), UP, [[0, 0.001], [0.05, 0.05], [0.12, 0.035], [0.2, 0.055], [0.3, 0.04], [0.3, 0.001]], 8, k, [false, false]); // the turned drop's pendant
    }
    // the spindle frieze between the brackets
    const zt = ze - 0.24, zb = zt - 0.3, d = D - 0.07;
    for (let j = 0; j < o.m; j++) {
      const a0 = 0.25 + ((len - 0.5) * j) / o.m + 0.12, a1 = 0.25 + ((len - 0.5) * (j + 1)) / o.m - 0.12;
      if (a1 - a0 < 0.4) continue;
      box((a0 + a1) / 2, d, zt, (a1 - a0) / 2, 0.025, 0.03, 0, k); box((a0 + a1) / 2, d, zb, (a1 - a0) / 2, 0.025, 0.03, 0, k); // the rails
      const n = Math.max(2, Math.round((a1 - a0) / 0.12));
      for (let i = 1; i < n; i++) revolve(m, P(a0 + ((a1 - a0) * i) / n, d, zb + 0.03), UP, [[0, 0.012], [0.06, 0.012], [0.09, 0.024], [0.12, 0.012], [0.21, 0.012], [0.24, 0.001]], 6, k, [false, false]); // a turned spindle
    }
  }
  // Honolulu's slippers by the door (view3d doorSlippers): pairs of rubber slippers, each a flat
  // foot-shaped sole with a thong (a toe post and two straps back to the sides), toes to the door,
  // a little askew, in the bright colours they come in
  const SLIP_K = [0x1f4f9a, 0xd83a2a, 0x2a2b2c, 0xe8c020, 0x2a8a6a, 0xe86a9a, 0xf0f0ec].map(lin);
  // a feed store's front (view3d feedFront): o.pallets pallets of feed sacks beside the door (from
  // o.pu0 along the wall, o.side), each a timber pallet with sacks in five courses, three a course,
  // laid crosswise course by course; a printed band on each sack. At o.su: a platform scale, its
  // steel deck on a low frame, the column up the back, the beam with its sliding poise, the weight
  // hanger with two slotted weights, a sack waiting on the deck.
  // a misting line under a desert shop canopy (view3d shop-canopy, MIST_RE): a copper pipe of
  // o.L along the canopy's outer edge, clipped up to its underside, a brass nozzle every 0.6 m
  // pointing down and out; at one end the line drops down the wall to a pump box with a gauge
  function misting(m, o) {
    const T = unit([o.t[0], o.t[1], 0]), N = unit([o.n[0], o.n[1], 0]), cu = lin(0xb87a4a), brass = lin(0xc8a24a), dk = lin(0x2a2c2e);
    const P = (u, d, z) => [o.x + T[0] * u + N[0] * d, o.y + T[1] * u + N[1] * d, o.z + z];
    tube(m, P(-o.L / 2, 0, 0), P(o.L / 2, 0, 0), 0.008, 6, cu);
    for (let u = -o.L / 2 + 0.3; u < o.L / 2 - 0.2; u += 0.6) {
      tube(m, P(u, 0, -0.004), P(u, 0.02, -0.035), 0.006, 6, brass); // the nozzle
      if (Math.round((u + o.L) / 0.6) % 4 === 0) rbox(m, P(u, 0, 0.06), T, 0.012, N, 0.012, UP, 0.06, 0.003, dk); // a clip up to the slab
    }
    // down the wall to the pump: the line back along the canopy's end, then down the wall to a pump
    // box 1.1 m up it (o.g: the floor's height)
    const wd = (o.wall[0] - o.x) * N[0] + (o.wall[1] - o.y) * N[1], e = -o.L / 2 - 0.1, rise = o.g + 1.3 - o.z; // (e: over the corner pilaster, clear of the glass)
    tube(m, P(e, 0, 0), P(e, wd + 0.17, 0), 0.008, 6, cu);
    tube(m, P(e, wd + 0.17, 0), P(e, wd + 0.17, rise), 0.008, 6, cu);
    rbox(m, P(e, wd + 0.22, rise - 0.2), T, 0.13, N, 0.07, UP, 0.16, 0.02, lin(0xd8d6ce)); // the pump box, on the pilaster's face
    disc(m, P(e, wd + 0.291, rise - 0.14), N, 0.035, 12, lin(0xf0eee8)); // its gauge
  }
  const FEED_K = [0xe6e0cc, 0xd8cfb4, 0xc9d2b8, 0xe8dcc0].map(lin), FEED_BAND = [0x2a6a3a, 0xb8402a, 0x2a4a8a, 0xc8a02a].map(lin);
  function feedfront(m, o) {
    const T = unit([o.t[0], o.t[1], 0]), N = unit([o.n[0], o.n[1], 0]);
    const P = (u, d, z) => [o.x + T[0] * u + N[0] * d, o.y + T[1] * u + N[1] * d, o.z + z];
    const h = (i) => { const v = Math.sin((o.s % 9973) * 0.17 + i * 4.1) * 43758.5; return v - Math.floor(v); };
    const wood = lin(0x9a7a52), dk = lin(0x6a5238);
    const sack = (u, d, z, along, k, band) => {
      const A = along ? T : N, Bv = along ? N : T;
      rbox(m, P(u, d, z), A, 0.29, Bv, 0.19, UP, 0.065, 0.05, k);
      rbox(m, P(u, d, z + 0.004), A, 0.08, Bv, 0.192, UP, 0.062, 0.02, band); // (the printed band)
    };
    for (let p = 0; p < o.pallets; p++) {
      const pu = o.pu0 + o.side * p * 1.35, pd = 0.85;
      for (const du of [-0.5, 0, 0.5]) rbox(m, P(pu + du, pd, 0.05), N, 0.5, T, 0.05, UP, 0.05, 0.005, dk); // the stringers
      for (let i = 0; i < 7; i++) rbox(m, P(pu - 0.51 + i * 0.17, pd, 0.12), T, 0.06, N, 0.5, UP, 0.012, 0.003, wood); // the deck boards
      const k = FEED_K[Math.floor(h(p) * FEED_K.length)], band = FEED_BAND[Math.floor(h(p + 4) * FEED_BAND.length)], courses = 3 + Math.floor(h(p + 8) * 3);
      for (let c = 0; c < courses; c++) {
        const z = 0.2 + c * 0.13, cross = c % 2;
        for (let j = 0; j < 3; j++) {
          const jit = (h(p * 31 + c * 7 + j) - 0.5) * 0.04;
          if (cross) sack(pu + (j - 1) * 0.39 + jit, pd, z, false, k, band);
          else sack(pu + jit, pd + (j - 1) * 0.39 * 0.82, z, true, k, band);
        }
      }
    }
    // the scale
    if (o.su == null) return;
    const su = o.su, sd = 0.7, steel = lin(0x5a6a5a), dark = lin(0x2a2c2e), brass = lin(0xb8962e);
    rbox(m, P(su, sd, 0.06), T, 0.5, N, 0.4, UP, 0.06, 0.01, dark);
    rbox(m, P(su, sd, 0.13), T, 0.48, N, 0.38, UP, 0.012, 0.004, steel); // the deck
    tube(m, P(su, sd - 0.32, 0.14), P(su, sd - 0.32, 1.25), 0.035, 10, steel); // the column, at the deck's back
    rbox(m, P(su, sd - 0.32, 1.27), T, 0.07, N, 0.06, UP, 0.04, 0.01, steel);
    rbox(m, P(su + 0.25, sd - 0.32, 1.3), T, 0.34, N, 0.012, UP, 0.02, 0.004, steel); // the beam
    rbox(m, P(su + 0.05 + h(20) * 0.4, sd - 0.32, 1.3), T, 0.03, N, 0.03, UP, 0.035, 0.006, brass); // its poise
    tube(m, P(su + 0.58, sd - 0.32, 1.28), P(su + 0.58, sd - 0.32, 1.0), 0.006, 6, dark); // the weight hanger
    for (let i = 0; i < 2; i++) disc(m, P(su + 0.58, sd - 0.32, 1.0 + i * 0.03), UP, 0.06, 12, i ? brass : dark);
    sack(su + 0.05, sd + 0.05, 0.2, true, FEED_K[Math.floor(h(30) * FEED_K.length)], FEED_BAND[Math.floor(h(31) * FEED_BAND.length)]);
  }
  function slippers(m, o) {
    const T = unit([o.t[0], o.t[1], 0]), N = unit([o.n[0], o.n[1], 0]), c = [o.x, o.y, o.z];
    const h = (i) => { const v = Math.sin((o.s % 9973) * 0.13 + i * 5.7) * 43758.5; return v - Math.floor(v); };
    const side = h(0) < 0.5 ? 1 : -1;
    for (let p = 0; p < o.pairs; p++) {
      const k = SLIP_K[Math.floor(h(p + 1) * SLIP_K.length)], strap = h(p + 9) < 0.5 ? k : lin(0xf0f0ec);
      const pu = side * (0.2 + p * 0.22), pd = (h(p + 3) - 0.5) * 0.1, tw = (h(p + 5) - 0.5) * 0.5;
      for (const f of [-1, 1]) {
        const a = tw + f * 0.08 + (h(p * 2 + f + 20) - 0.5) * 0.2, D = unit(add(N.map((x) => -x * Math.cos(a)), T, Math.sin(a))), S = unit(cross(UP, D));
        const ctr = add(add(add(c, T, pu + f * 0.055), N, pd), UP, 0.006);
        rbox(m, ctr, D, 0.125, S, 0.04, UP, 0.006, 0.004, k); // the sole (toe toward the door, -N)
        rbox(m, add(ctr, D, 0.07), D, 0.05, S, 0.045, UP, 0.0055, 0.004, k); // its broader ball
        const post = add(add(ctr, D, 0.075), UP, 0.006);
        for (const sd of [-1, 1]) tube(m, add(post, UP, 0.018), add(add(add(ctr, D, -0.01), S, sd * 0.042), UP, 0.008), 0.005, 4, strap); // the straps
        tube(m, post, add(post, UP, 0.02), 0.004, 4, strap); // the toe post
      }
    }
  }
  // the lattice skirt between a raised house's piers (view3d.js piers): slats crossed at 45 degrees
  // in a diamond grid, laid in two layers, round every wall of the footprint
  function lattice(m, o) {
    const k = o.col, k2 = shade(k, 0.85), zb = o.zb, zt = o.zt, H = zt - zb;
    if (H < 0.15) return;
    for (const r of o.runs) {
      const dx = r.b[0] - r.a[0], dy = r.b[1] - r.a[1], L = Math.hypot(dx, dy), t = [dx / L, dy / L, 0], n = [dy / L, -dx / L, 0];
      const at = (u, z, off) => [r.a[0] + t[0] * u + n[0] * off, r.a[1] + t[1] * u + n[1] * off, z];
      const sp = 0.17;
      for (const [dir, off, kk] of [[1, 0.012, k], [-1, 0.022, k2]]) {
        for (let c = -H; c < L; c += sp) { // slat on u = c + dir... : u - dir*(z-zb) = c
          let u0 = c, z0 = 0, u1 = c + H, z1 = H;
          if (dir < 0) { u0 = c + H; u1 = c; }
          // clip to 0..L along u
          const clip = (ua, za, ub, zb2) => { if (ua < 0) { za += ((0 - ua) * (zb2 - za)) / (ub - ua); ua = 0; } if (ua > L) { za += ((L - ua) * (zb2 - za)) / (ub - ua); ua = L; } return [ua, za]; };
          [u0, z0] = clip(u0, z0, u1, z1); [u1, z1] = clip(u1, z1, u0, z0);
          if (Math.hypot(u1 - u0, z1 - z0) < 0.05) continue;
          const w = 0.022, A = at(u0, zb + z0, off), Bq = at(u1, zb + z1, off), sdir = unit(sub(Bq, A)), side = cross(sdir, n);
          m.quad(add(A, side, -w), add(Bq, side, -w), add(Bq, side, w), add(A, side, w), n, kk);
        }
      }
      for (const z of [zb + 0.02, zt - 0.03]) { const A = at(0, z, 0.03), Bq = at(L, z, 0.03); rbox(m, add(add(A, sub(Bq, A), 0.5), UP, 0), t, L / 2, n, 0.012, UP, 0.03, k); } // the frame rails
    }
  }
  // a Quarter carriageway's gates close up (view3d.js carriageGate), x/y on the gates' face: the
  // seams between the planks, a rail across each leaf top, middle and foot, rows of iron studs, long
  // strap hinges from the outer edges, a ring pull on each leaf, and on some a wicket door cut into
  // one leaf with its own frame, hinges and latch
  function carriagegate(m, o) {
    const F = frame([o.x, o.y, 0], o.t, o.n).use(m), { box, P } = F, k = o.col, dk = shade(k, 0.7), iron = lin(0x1c1d1f), hw = o.hw, z0 = o.z0, top = o.zs - 0.09, H = top - z0;
    for (const sd of [-1, 1]) {
      const c = sd * hw / 2, w = hw / 2 - 0.015;
      for (let i = 1; i < 6; i++) box(c - w + (2 * w * i) / 6, 0.002, z0 + H / 2, 0.006, 0.002, H / 2 - 0.02, 0, dk); // the seams
      for (const f of [0.08, 0.5, 0.92]) box(c, 0.012, z0 + H * f, w - 0.04, 0.012, 0.08, 0.005, shade(k, 1.06)); // the rails
      for (const f of [0.08, 0.5, 0.92]) for (let i = 0; i < 6; i++) revolve(m, P(c - w + 0.08 + ((2 * w - 0.16) * i) / 5, 0.026, z0 + H * f), F.N, [[0, 0.014], [0.008, 0.01], [0.012, 0.001]], 6, iron, [true, false]); // studs along them
      for (const f of [0.16, 0.5, 0.84]) { box(sd * (hw - 0.02) - sd * 0.32, 0.03, z0 + H * f, 0.32, 0.004, 0.025, 0.003, iron); revolve(m, P(sd * (hw - 0.02) - sd * 0.64, 0.03, z0 + H * f), F.N, [[0, 0.03], [0.006, 0.001]], 8, iron, [true, false]); } // strap hinges with their spear ends
      ring(m, P(sd * 0.12, 0.05, z0 + 1.15), F.N, 0.06, 0.009, 12, iron); revolve(m, P(sd * 0.12, 0.03, z0 + 1.21), F.N, [[0, 0.03], [0.02, 0.02], [0.025, 0.001]], 8, iron, [true, false]); // a ring pull on its boss
    }
    if (o.wicket) { // the wicket door, in one leaf
      const c = o.wicket * hw / 2, ww = 0.42, wh = 1.95;
      for (const [du, dz, hu, hz] of [[-ww, wh / 2, 0.025, wh / 2], [ww, wh / 2, 0.025, wh / 2], [0, wh, ww + 0.025, 0.025]]) box(c + du, 0.02, z0 + 0.06 + dz, hu, 0.02, hz, 0.004, shade(k, 0.82));
      for (const f of [0.2, 0.8]) box(c - ww + 0.12, 0.03, z0 + 0.06 + wh * f, 0.12, 0.004, 0.02, 0.003, iron);
      box(c + ww - 0.08, 0.03, z0 + 1.0, 0.03, 0.006, 0.06, 0.004, lin(0xb08a3a)); // its latch
    }
  }
  // a Chicago gangway gate (view3d.js gangwayGate draws its posts, rails and bars): a spear on every
  // bar, ball caps on the posts, strap hinges on the wall post, a latch and a padlock on the other;
  // a frame house's chain-link gate gets the dome caps, the tension bar and the fork latch instead
  function gangwaygate(m, o) {
    const F = frame([o.a[0], o.a[1], 0], o.t, o.n).use(m), { box, P } = F, z0 = o.z, H = o.H, W = o.W;
    const k = o.frame ? lin(0x9aa0a4) : lin(0x1c1d1f), brass = lin(0xb08a3a);
    for (const u of [0.04, W - 0.04]) revolve(m, P(u, 0, z0 + H + 0.1), UP, o.frame ? [[0, 0.05], [0.04, 0.035], [0.055, 0.0]] : [[0, 0.02], [0.015, 0.04], [0.045, 0.048], [0.075, 0.04], [0.095, 0.0]], 10, k, [true, true]);
    if (o.frame) {
      box(W - 0.12, 0, z0 + H / 2, 0.012, 0.012, H / 2 - 0.12, 0, k); // the tension bar
      box(W - 0.08, 0, z0 + 1.1, 0.05, 0.03, 0.012, 0, k); // the fork latch
      for (const z of [0.3, H - 0.3]) box(0.08, 0, z0 + z, 0.05, 0.035, 0.03, 0, k); // the hinge collars
      return;
    }
    for (let u = 0.16; u < W - 0.12; u += 0.13) revolve(m, P(u, 0, z0 + H - 0.04), UP, [[0, 0.012], [0.025, 0.012], [0.04, 0.024], [0.11, 0.0]], 4, k, [true, true]); // the spears
    for (let u = 0.16; u < W - 0.25; u += 0.26) ring(m, P(u + 0.065, 0, z0 + H - 0.25), F.N, 0.055, 0.008, 10, k); // the rings between the rails
    for (const z of [0.3, H - 0.3]) box(0.16, 0.02, z0 + z, 0.14, 0.004, 0.022, 0.003, k); // strap hinges
    box(W - 0.14, 0.03, z0 + 1.1, 0.06, 0.015, 0.025, 0.003, k); // the latch
    box(W - 0.14, 0.06, z0 + 1.02, 0.025, 0.012, 0.03, 0.004, brass); // a padlock on it
  }
  // a garden window's well (view3d.js gardenWells draws the half ring): the steel's corrugations
  // running round it, a rolled rim along the top, the two flanges bolted back to the stone
  function windowwell(m, o) {
    const T = [o.t[0], o.t[1], 0], N = [o.n[0], o.n[1], 0], k = lin(0xa6abae), dk = lin(0x7e8386), R = o.R, n = 14;
    const P = (a, rad, z) => [o.x + T[0] * Math.cos(a) * rad + N[0] * (0.04 + Math.sin(a) * rad), o.y + T[1] * Math.cos(a) * rad + N[1] * (0.04 + Math.sin(a) * rad), o.z + z];
    for (let j = 0; j < n; j++) {
      const a0 = (Math.PI * j) / n, a1 = (Math.PI * (j + 1)) / n;
      for (let z = 0.03; z < o.H - 0.04; z += 0.055) tube(m, P(a0, R + 0.004, z), P(a1, R + 0.004, z), 0.009, 4, dk); // the corrugations
      tube(m, P(a0, R - 0.01, o.H), P(a1, R - 0.01, o.H), 0.016, 6, k); // the rolled rim
    }
    for (const a of [0, Math.PI]) {
      const c = P(a, R - 0.01, o.H / 2), sd = a ? -1 : 1;
      rbox(m, add(add(c, T, sd * 0.04), N, 0.002), T, 0.05, N, 0.004, UP, o.H / 2, 0.003, k); // the flange against the wall
      for (const z of [0.08, o.H - 0.1]) revolve(m, add(add([c[0], c[1], o.z + z], T, sd * 0.05), N, 0.006), N, [[0, 0.012], [0.008, 0.008], [0.01, 0.001]], 6, dk, [true, false]); // its bolts
    }
  }
  // a Loop revolving door and its marquee (view3d.js draws the drum, the glass, the wings and the
  // marquee's slab): a push bar across each wing, the crown's flutes and a bead round its foot, the
  // address in raised bronze letters on the marquee's fascia, a row of lamps under it
  function revolver(m, o) {
    const T = [o.t[0], o.t[1], 0], N = [o.n[0], o.n[1], 0], c = [o.x, o.y, o.z], k = lin(0x8a6436), dk = lin(0x4a3220), R = o.R;
    const ang0 = Math.atan2(o.n[1], o.n[0]), at = (a, rad, z) => [o.x + Math.cos(a) * rad, o.y + Math.sin(a) * rad, o.z + z];
    for (let i = 0; i < 4; i++) {
      const a = ang0 + Math.PI / 4 + 0.2 + (i * Math.PI) / 2, d = [Math.cos(a), Math.sin(a), 0], nn = [-Math.sin(a), Math.cos(a), 0];
      for (const sd of [-1, 1]) {
        const p0 = add(add(c, d, 0.18), nn, sd * 0.06), p1 = add(add(c, d, R - 0.12), nn, sd * 0.06);
        tube(m, add(p0, UP, 1.05), add(p1, UP, 1.05), 0.018, 8, k); // the push bar
        for (const p of [p0, p1]) tube(m, add(add(p, UP, 1.05), nn, -sd * 0.045), add(p, UP, 1.05), 0.01, 6, k); // its standoffs
      }
    }
    for (let j = 0; j < 40; j++) { const a = (j / 40) * Math.PI * 2; tube(m, at(a, R + 0.045, 2.4), at(a, R + 0.045, 2.65), 0.012, 4, dk); } // the crown's flutes
    ring(m, add(c, UP, 2.36), UP, R + 0.06, 0.02, 32, k); // a bead round its foot
    ring(m, add(c, UP, 2.69), UP, R + 0.06, 0.02, 32, k); // and its top
    // the marquee: its fascia's letters, both ends' returns, the lamps under it
    const F = frame([o.x, o.y, 0], o.t, o.n).use(m), fz = o.z + 3.3, txt = o.num + (o.hotel ? '  HOTEL' : '');
    paintText(m, F.P(0, o.depth + 0.004, fz - 0.03), T, UP, N, txt, 0.17, lin(0xd8b868), o.cw * 1.6);
    for (const u of [-o.cw + 0.08, o.cw - 0.08]) F.box(u, o.depth / 2, fz, 0.012, o.depth / 2, 0.165, 0.004, dk); // the end returns
    for (let u = -o.cw + 0.3; u <= o.cw - 0.29; u += 0.4) for (const d of [0.4, o.depth - 0.35]) revolve(m, F.P(u, d, fz - 0.17), [0, 0, -1], [[0, 0.05], [0.03, 0.04], [0.05, 0.0]], 8, lin(0xfff0c8), [true, false]); // the lamps
    for (const sd of [-1, 1]) tube(m, F.P(sd * (o.cw - 0.3), 0.02, fz + 1.4), F.P(sd * (o.cw - 0.3), o.depth - 0.1, fz + 0.16), 0.015, 6, dk); // tie rods back to the wall
  }
  // a movie palace's marquee, blade and ticket booth (view3d.js draws their plain shapes): chaser bulbs
  // along the top and bottom of the marquee's three faces, a white letter board on each with the
  // titles in black, the blade's name stacked down both faces between rows of bulbs, the booth's
  // glass, sill and little dome
  function marquee(m, o) {
    const F = frame([o.x, o.y, 0], o.t, o.n).use(m), { P, T, N, box } = F, ink = lin(0x16181a), board = lin(0xf4f0e2), trim = o.trim;
    const bulb = (p, out) => revolve(m, p, out, [[0, 0.035], [0.025, 0.04], [0.05, 0.001]], 6, BULB, [false, false]);
    const zb = o.zb, H = o.H, mw = o.mw, dp = o.depth;
    // the faces: front (out N) across mw, the two ends (out +-T) across the depth
    const faces = [{ c: P(0, dp + 0.005, 0), out: N, right: T, half: mw }, { c: P(mw + 0.005, dp / 2, 0), out: T, right: N.map((x) => -x), half: dp / 2 }, { c: P(-mw - 0.005, dp / 2, 0), out: T.map((x) => -x), right: N, half: dp / 2 }];
    faces.forEach((f, fi) => {
      rbox(m, add(add(f.c, UP, zb + H / 2), f.out, 0.004), f.right, f.half - 0.12, f.out, 0.004, UP, H / 2 - 0.2, 0, board); // the letter board
      for (let u = -f.half + 0.1; u <= f.half - 0.09; u += 0.2) for (const z of [zb + 0.1, zb + H - 0.1]) bulb(add(add(add(f.c, f.right, u), UP, z), f.out, 0.01), f.out);
      const lines = fi === 0 ? [o.shows[0], o.shows[1]] : [o.shows[2]];
      lines.forEach((ln, li) => paintText(m, add(add(f.c, UP, zb + H / 2 + (lines.length === 2 ? (li ? -0.32 : 0.12) : -0.1)), f.out, 0.01), f.right, UP, f.out, ln, 0.22, ink, f.half * 2 - 0.4));
    });
    if (o.blade) {
      const [z0, z1, bw] = o.blade, n = Math.min(o.name.length, Math.floor((z1 - z0 - 0.4) / 0.75)), lh = Math.min(0.62, (z1 - z0 - 0.6) / n - 0.12);
      for (const s of [-1, 1]) {
        const out = T.map((x) => x * s), right = N.map((x) => x * -s), c = add(P(0, bw / 2 + 0.15, 0), out, 0.225);
        rbox(m, add(c, UP, (z0 + z1) / 2), right, bw / 2 - 0.14, out, 0.004, UP, (z1 - z0) / 2 - 0.14, 0, board);
        for (let i = 0; i < n; i++) paintText(m, add(c, UP, z1 - 0.35 - (i + 1) * (lh + 0.12) + 0.06), right, UP, out, o.name[i], lh, trim, bw - 0.4);
        for (let z = z0 + 0.1; z <= z1 - 0.09; z += 0.22) for (const d of [-bw / 2 + 0.07, bw / 2 - 0.07]) bulb(add(add(add(c, right, d), UP, z), out, 0.006), out);
      }
    }
    if (o.booth != null) {
      const c = [...F.P(o.booth, 1.0, 0).slice(0, 2), o.z], brass = lin(0xb08a3a), glass = lin(0x3a4a52);
      revolve(m, c, UP, [[0, 0.72], [0.95, 0.72], [1.0, 0.75], [1.05, 0.001]], 8, brass, [false, false]); // the base and its sill
      revolve(m, add(c, UP, 1.05), UP, [[0, 0.68], [1.15, 0.68]], 8, glass, [false, false]); // the glass
      revolve(m, add(c, UP, 2.2), UP, [[0, 0.76], [0.2, 0.76], [0.45, 0.4], [0.62, 0.05], [0.7, 0.001]], 8, brass, [true, false]); // the dome
      paintText(m, add(add(c, N, 0.69), UP, 1.7), T, UP, N, 'TICKETS', 0.1, lin(0xf4e8c0), 0.9);
    }
  }
  // an LA dingbat's front (view3d.js dingbatFront): the building's name in raised tubes across the
  // fascia over the carport, and the starburst on the wall: rays of two lengths in gold, a ball on
  // the end of each, round a hub
  function dingbat(m, o) {
    const F = frame([o.x, o.y, 0], o.t, o.n).use(m), N = F.N, ink = lin(o.ink);
    const fh = o.fz[1] - o.fz[0], lh = Math.min(fh * 0.62, (o.w * 0.8) / (o.name.length * 0.82));
    neonWord(m, F, o.name, 0, o.z - lh / 2, lh, 0.1, N, ink, 0.022);
    if (o.star) {
      const c = add(o.star, N, 0.05), gold = lin(0xd8b040), T = F.T;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + 0.13, L = i % 2 ? 0.38 : 0.7, d = add(T.map((x) => x * Math.cos(a)), UP.map((x) => x * Math.sin(a)));
        tube(m, c, add(c, d, L), 0.018, 5, gold, 0.006);
        revolve(m, add(c, d, L), d, [[-0.03, 0.001], [-0.02, 0.025], [0.01, 0.03], [0.035, 0.001]], 6, gold, [false, false]);
      }
      revolve(m, c, N, [[0, 0.11], [0.04, 0.1], [0.07, 0.001]], 10, gold, [false, false]);
    }
  }
  // a Spanish Revival window grille (view3d.js spanishFront draws its bars and rails): a collar on
  // each bar at the middle rail, an S-scroll in each bay along the top (no finials: the window's
  // head trim is just over it)
  function grille(m, o) {
    const F = frame([o.x, o.y, 0], o.t, o.n).use(m), { P } = F, k = lin(0x1c1d1f), n = o.bars;
    for (let i = 0; i < n; i++) {
      const u = -o.w / 2 + ((i + 0.5) * o.w) / n;
      ring(m, P(u, 0.09, o.z), UP, 0.016, 0.006, 6, k); // the collar
      if (i + 1 < n) { // the scroll in the bay
        const u1 = u + o.w / n / 2, zc = o.z + o.h / 2 - 0.12;
        for (const sd of [-1, 1]) ring(m, P(u1 + sd * 0.03, 0.09, zc + sd * 0.03), F.N, 0.03, 0.005, 10, k);
      }
    }
  }
  // the three clay pipes let into a gable as its attic vents, in a triangle, their ends standing proud
  function claypipes(m, o) {
    const F = frame([o.x, o.y, o.z], o.t, o.n).use(m), clay = lin(0xb0603a), dk = lin(0x2a1a12);
    for (const [u, z] of [[0, 0.16], [-0.17, -0.1], [0.17, -0.1]]) {
      revolve(m, F.P(u, -0.02, z), F.N, [[0, 0.075], [0.07, 0.075], [0.07, 0.055], [0.0, 0.055]], 10, clay, [false, false]); // the pipe's rim
      revolve(m, F.P(u, 0.065, z), F.N, [[0, 0.056], [0.002, 0.001]], 10, dk, [true, false]); // its dark mouth
    }
  }
  // a steel street-light pole with a cobra head (view3d.js lampPost 'cobra', whose plain version folds
  // away here; its lit lens stays): a cast base with its bolt covers, a round shaft tapering up,
  // a handhole, the arm curving up out of the shaft and levelling off over the road, the cobra
  // head (a rounded shell over the lens, a neck back on to the arm) and a photocell on its top
  function cobraPole(m, p, z) {
    const N = unit([p.nx, p.ny, 0]), T = unit(cross(UP, N)), c = [p.x, p.y, z], steel = lin(0x8b8e94), dk = lin(0x6a6d72), head = lin(0xcfd2d6), hgt = 8.6, reach = 2.4;
    revolve(m, c, UP, [[0, 0.21], [0.05, 0.21], [0.08, 0.18], [0.42, 0.165], [0.5, 0.115]], 16, steel, [false, true]); // the base
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) revolve(m, add(add(c, T, a * 0.15), N, b * 0.15), UP, [[0, 0.035], [0.05, 0.03], [0.065, 0.001]], 6, dk, [false, false]); // the bolt covers
    revolve(m, add(c, UP, 0.5), UP, [[0, 0.11], [hgt - 0.5, 0.07]], 16, steel, [false, true]); // the shaft
    rbox(m, add(add(c, UP, 0.95), N, -0.1), N, 0.012, T, 0.05, UP, 0.12, 0.01, dk); // the handhole
    // the arm: from the shaft 0.6 m under its top, rising out and levelling off over the road
    const L = reach - 0.35, za = hgt - 0.62, ap = (f) => add(add(c, N, 0.05 + f * L), UP, za + 0.5 * (1 - (1 - f) * (1 - f)));
    for (let i = 0; i < 10; i++) tube(m, ap(i / 10), ap((i + 1) / 10), 0.05 - i * 0.0015, 10, steel);
    revolve(m, add(c, UP, za - 0.08), UP, [[0, 0.08], [0.2, 0.08]], 12, steel, [true, true]); // its clamp on the shaft
    // the head: a neck on the arm's end, the shell over the lens
    const hc = add(add(c, N, reach + 0.02), UP, hgt - 0.12);
    revolve(m, ap(1), N, [[0, 0.045], [0.12, 0.06], [0.22, 0.09]], 10, head, [false, false]); // the neck
    rbox(m, hc, N, 0.36, T, 0.18, UP, 0.085, 0.07, head); // the shell
    rbox(m, add(hc, UP, -0.07), N, 0.3, T, 0.14, UP, 0.025, 0.02, shade(head, 0.85)); // the lens's rim
    revolve(m, add(add(hc, N, -0.12), UP, 0.08), UP, [[0, 0.04], [0.04, 0.035], [0.06, 0.001]], 8, dk, [true, false]); // the photocell
  }
  // a paved lot's light pole (view3d.js lotPole, whose plain version folds away here; its lit lenses
  // stay): the cobra pole's cast base and bolt covers, a round shaft tapering up, a handhole, a short
  // arm to a flat LED shoebox head (a rounded housing, a lens rim, cooling fins on top), or two back
  // to back on an island's pole
  function lotPole(m, p, z) {
    const c = [p.x, p.y, z], steel = lin(0x8b8e94), dk = lin(0x6a6d72), head = lin(0xcfd2d6), hgt = p.h, reach = 0.75;
    const N0 = unit([p.nx, p.ny, 0]), T = unit(cross(UP, N0));
    revolve(m, c, UP, [[0, 0.2], [0.05, 0.2], [0.08, 0.17], [0.42, 0.155], [0.5, 0.105]], 16, steel, [false, true]); // the base
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) revolve(m, add(add(c, T, a * 0.14), N0, b * 0.14), UP, [[0, 0.035], [0.05, 0.03], [0.065, 0.001]], 6, dk, [false, false]); // the bolt covers
    revolve(m, add(c, UP, 0.5), UP, [[0, 0.1], [hgt - 0.5, 0.065]], 16, steel, [false, true]); // the shaft
    revolve(m, add(c, UP, hgt), UP, [[0, 0.07], [0.04, 0.001]], 10, steel, [false, false]); // its cap
    rbox(m, add(add(c, UP, 0.95), N0, -0.095), N0, 0.012, T, 0.05, UP, 0.12, 0.01, dk); // the handhole
    for (const sd of p.twin ? [1, -1] : [1]) {
      const N = [N0[0] * sd, N0[1] * sd, 0];
      tube(m, add(add(c, UP, hgt - 0.1), N, 0.05), add(add(c, UP, hgt - 0.1), N, reach + 0.05), 0.04, 10, steel); // the arm
      const hc = add(add(c, N, reach + 0.3), UP, hgt - 0.1);
      rbox(m, hc, N, 0.32, T, 0.22, UP, 0.055, 0.04, head); // the housing
      rbox(m, add(hc, UP, -0.055), N, 0.29, T, 0.19, UP, 0.012, 0.01, shade(head, 0.85)); // the lens rim
      for (let i = -3; i <= 3; i++) rbox(m, add(add(hc, UP, 0.065), N, i * 0.08), N, 0.012, T, 0.17, UP, 0.018, 0.004, dk); // cooling fins
    }
  }
  // a net rack in a fishing port's yard (furniture.js 'netrack', view3d.js draws the posts, rail and
  // the two sloping sheets): close up, the mesh as a diamond lattice over each sheet, its round
  // floats on a rope along the foot, the head rope over the rail and lashings at the posts
  function netrack(m, o) {
    const hl = o.len / 2, hw = o.w / 2, rope = lin(0xd8cfa8), floatK = lin(0xe86a2a), mesh = o.col.map((v) => v * 0.55);
    const P = (a, b, z) => [o.c[0] + o.tu[0] * a + o.tv[0] * b, o.c[1] + o.tu[1] * a + o.tv[1] * b, o.z + z];
    tube(m, P(-hl + 0.12, 0, o.h + 0.01), P(hl - 0.12, 0, o.h + 0.01), 0.018, 6, rope); // the head rope
    for (const e of [-1, 1]) for (const sd of [-1, 1]) { const q = P(e * hl, sd * hw * 0.6, o.h - 0.15); tube(m, add(q, UP, -0.06), add(q, UP, 0.06), 0.052, 6, rope); } // lashings
    for (const sd of [-1, 1]) {
      const A = P(-hl + 0.12, 0, o.h - 0.02), D = P(-hl + 0.12, sd * hw, 0.45);
      const down = sub(D, A), along = [o.tu[0], o.tu[1], 0], nrm = unit(cross(along, down)), out = dot(nrm, [o.tv[0] * sd, o.tv[1] * sd, 0]) > 0 || nrm[2] > 0.5 ? nrm : nrm.map((v) => -v);
      const W = 2 * hl - 0.24, Hs = Math.hypot(down[0], down[1], down[2]), cell = 0.22;
      const S = (a, b) => add(add(add(A, along, a), down, b / Hs), out, 0.012);
      for (let k = -Math.ceil(Hs / cell); k * cell < W; k++) { // the diamonds: lines both ways across the sheet
        for (const dir of [1, -1]) {
          let a0 = k * cell, b0 = 0, a1 = a0 + Hs * dir, b1 = Hs;
          if (dir < 0) { a0 = k * cell + Hs; a1 = k * cell; }
          const clip = (a, b, a2, b2) => { // (to the sheet's width)
            const ta = a2 === a ? [0, 1] : [(0 - a) / (a2 - a), (W - a) / (a2 - a)].sort((x, y) => x - y);
            const t0 = Math.max(0, ta[0]), t1 = Math.min(1, ta[1]);
            return t1 - t0 < 0.02 ? null : [[a + (a2 - a) * t0, b + (b2 - b) * t0], [a + (a2 - a) * t1, b + (b2 - b) * t1]];
          };
          const seg = clip(a0, b0, a1, b1);
          if (seg) tube(m, S(seg[0][0], seg[0][1]), S(seg[1][0], seg[1][1]), 0.005, 3, mesh, 0.005, [false, false]);
        }
      }
      tube(m, add(P(-hl + 0.12, sd * hw, 0.45), out, 0.02), add(P(hl - 0.12, sd * hw, 0.45), out, 0.02), 0.012, 5, rope); // the float line
      for (let a = -hl + 0.3; a < hl - 0.2; a += 0.45) revolve(m, P(a, sd * hw, 0.45), along, [[-0.11, 0.001], [-0.085, 0.06], [-0.04, 0.088], [0, 0.092], [0.04, 0.088], [0.085, 0.06], [0.11, 0.001]], 10, floatK); // a float (over the middle level's block)
    }
  }
  // a row of rice hills in a paddy (view3d.js 'ricerow', whose ridge of boxes folds away here; o at
  // its middle, d along it): within 10 m of the camera each hill is a tuft of blades fanning up and
  // out from its foot every 30 cm down the row (ripe gold ones bowing, a head on each); farther off,
  // the row's ridge again, a stretch at a time
  // a kura in a yard (garden.js prop 'kura', view3d.js draws its walls, band, door, windows and
  // roof; these go over them): the namako tiling on its dark footing, white plaster battens in a
  // diagonal lattice; the door's stepped plaster surround and its thick fire doors standing open;
  // iron bars over the upper windows; a demon tile at each end of the ridge. K: the kura's middle,
  // its frame (tu along its front, tv in from it), sizes and ground.
  function kura(m, K) {
    const P = (u, v, z) => [K.c[0] + K.tu[0] * u + K.tv[0] * v, K.c[1] + K.tu[1] * u + K.tv[1] * v, z];
    const tu = [K.tu[0], K.tu[1], 0], tv = [K.tv[0], K.tv[1], 0], hw = K.w / 2, hd = K.d / 2, z0 = K.z0;
    const plaster = lin(0xf2eee4), iron = lin(0x2a2826), tileK = lin(0x3a3e42);
    // a wall face: from corner (u, v) along e for W, out n; the lattice over [x0, x1] of it
    const lattice = (o, e, n, x0, x1) => {
      const H = 0.92, s = 0.34, strip = (xa, za, xb, zb) => {
        const a = add(add(o, e, xa), UP, za), b = add(add(o, e, xb), UP, zb), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 + z0 + 0.05], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        if (L < 0.06) return;
        const ax = unit(sub(b, a));
        rbox(m, add(mid, n, 0.012), ax, L / 2, n, 0.012, unit(cross(n, ax)), 0.018, 0, plaster);
      };
      for (let c = x0 - H; c < x1; c += s) { const za = Math.max(0, x0 - c), zb = Math.min(H, x1 - c); if (zb > za) strip(c + za, za, c + zb, zb); }
      for (let c = x0; c < x1 + H; c += s) { const za = Math.max(0, c - x1), zb = Math.min(H, c - x0); if (zb > za) strip(c - za, za, c - zb, zb); }
    };
    const nF = tv.map((x) => -x), nB = tv, nL = tu.map((x) => -x), nR = tu;
    lattice(P(-hw, -hd - 0.0, 0), tu, nF, 0, hw - 0.85);
    lattice(P(-hw, -hd, 0), tu, nF, hw + 0.85, K.w);
    lattice(P(-hw, hd, 0), tu, nB, 0, K.w);
    lattice(P(-hw, -hd, 0), tv, nL, 0, K.d);
    lattice(P(hw, -hd, 0), tv, nR, 0, K.d);
    // the door's surround, stepped out in two, and the fire doors folded back against it
    for (const [i, ex] of [[0, 0.82], [1, 0.9]]) {
      const dz = 0.1 + i * 0.06, zt = 2.35 + 0.08 * (i + 1);
      for (const sd of [-1, 1]) rbox(m, P(sd * ex, -hd - dz / 2, z0 + zt / 2), tu, 0.04, nF, dz / 2, UP, zt / 2, 0.01, plaster);
      rbox(m, P(0, -hd - dz / 2, z0 + zt), tu, ex + 0.04, nF, dz / 2, UP, 0.05, 0.01, plaster);
    }
    for (const sd of [-1, 1]) rbox(m, P(sd * 0.98, -hd - 0.36, z0 + 1.12), tu, 0.07, nF, 0.3, UP, 1.06, 0.02, plaster); // a door leaf, open
    // iron bars across the upper windows
    for (const su of [-0.9, 0.9]) for (const bu of [-0.18, 0, 0.18]) rbox(m, P(su + bu, -hd - 0.07, z0 + K.h * 0.62 + 0.275), tu, 0.012, nF, 0.012, UP, 0.27, 0, iron);
    // the demon tiles at the ridge's ends
    const eu = hw + 0.45, zr = z0 + K.h + 1.5 + 0.12;
    for (const sd of [-1, 1]) rbox(m, P(sd * (eu + 0.08), 0, zr + 0.12), tu, 0.06, tv, 0.22, UP, 0.26, 0.03, tileK);
  }
  let camXY = [0, 0];
  function rice(m, o) {
    const dl = Math.hypot(o.d[0], o.d[1]) || 1, d = [o.d[0] / dl, o.d[1] / dl, 0], a = [-d[1], d[0], 0], k = o.col, kl = shade(k, 1.15), kd = shade(k, 0.8);
    const NEAR = 10, L2 = o.len / 2;
    // the stretch of the row within NEAR of the camera: [ta, tb] along it (none: ta > tb)
    const rx = o.x - camXY[0], ry = o.y - camXY[1], pb = rx * d[0] + ry * d[1], pc = rx * rx + ry * ry - NEAR * NEAR, disc = pb * pb - pc;
    let ta = 1, tb = 0;
    if (disc > 0) { ta = Math.max(-L2, -pb - Math.sqrt(disc)); tb = Math.min(L2, -pb + Math.sqrt(disc)); }
    const ridge = (t0, t1) => {
      if (t1 - t0 < 0.05) return;
      const tm = (t0 + t1) / 2, cx = o.x + d[0] * tm, cy = o.y + d[1] * tm;
      rbox(m, [cx, cy, o.z + o.h * 0.42], d, (t1 - t0) / 2, a, o.w / 2, UP, o.h * 0.42, 0, k);
      rbox(m, [cx, cy, o.z + o.h * 0.9], d, (t1 - t0) / 2, a, o.w * 0.375, UP, o.h * 0.1, 0, kl);
    };
    if (ta >= tb) return ridge(-L2, L2);
    // (hills on the 30 cm grid down the row, so they stay put as the stretch moves with the camera)
    const h0 = Math.ceil((ta + L2 - 0.15) / 0.3), h1 = Math.floor((tb + L2 - 0.15) / 0.3);
    ridge(-L2, -L2 + 0.15 + h0 * 0.3 - 0.15);
    ridge(-L2 + 0.15 + h1 * 0.3 + 0.15, L2);
    for (let hi = h0; hi <= h1; hi++) {
      const t = -L2 + 0.15 + hi * 0.3, rnd = MB.util.mulberry32((o.seed | 0) * 997 + hi);
      const px = o.x + d[0] * t + a[0] * (rnd() - 0.5) * 0.06, py = o.y + d[1] * t + a[1] * (rnd() - 0.5) * 0.06, nb = o.h < 0.3 ? 5 : 10;
      for (let b = 0; b < nb; b++) {
        const ang = (b / nb) * Math.PI * 2 + rnd() * 0.8, ca = Math.cos(ang), sa = Math.sin(ang), lean = (o.gold ? 0.36 : 0.26) * (0.6 + rnd() * 0.6), hh = o.h * (0.8 + rnd() * 0.25);
        const out = [d[0] * ca + a[0] * sa, d[1] * ca + a[1] * sa, 0], side = [-out[1], out[0], 0];
        const f = [px + out[0] * 0.02, py + out[1] * 0.02, o.z], tip = [px + out[0] * hh * lean, py + out[1] * hh * lean, o.z + hh * (o.gold ? 0.82 : 1)];
        const w = o.h < 0.3 ? 0.014 : 0.032, f0 = [f[0] - side[0] * w, f[1] - side[1] * w, f[2]], f1 = [f[0] + side[0] * w, f[1] + side[1] * w, f[2]];
        const n = unit([out[0] * 0.3, out[1] * 0.3, 1]), kk = b % 2 ? k : kd;
        m.tri(f0, f1, tip, n, kk, null, null, null, kk, kl);
        const nbk = [-n[0], -n[1], n[2]]; // (the back face: wound the other way, lit from above all the same)
        m.tri(f0, f1, tip, [-n[0], -n[1], -n[2]], kk, nbk, nbk, nbk, kk, kl);
        if (o.gold && b % 2 === 0) { // (a bowed head of grain hanging from the tip)
          const hd = [tip[0] + out[0] * 0.07, tip[1] + out[1] * 0.07, tip[2] - 0.13], kh = shade(k, 1.05), hn = unit([out[0], out[1], 0.4]);
          m.tri([tip[0] - side[0] * 0.025, tip[1] - side[1] * 0.025, tip[2]], [tip[0] + side[0] * 0.025, tip[1] + side[1] * 0.025, tip[2]], hd, hn, kh);
          m.tri([tip[0] - side[0] * 0.025, tip[1] - side[1] * 0.025, tip[2]], [tip[0] + side[0] * 0.025, tip[1] + side[1] * 0.025, tip[2]], hd, [-hn[0], -hn[1], -hn[2]], kh);
        }
      }
    }
  }

  const DRAW = { slippers, feedfront, misting, shopname, carriagegate, gangwaygate, windowwell, revolver, marquee, dingbat, grille, claypipes, gaslantern, gingerbread, lattice, hatch, siamese, areacans, clothesline, winbox, gallerylife, doorcanopy: canopy, flagpole, shed, dinersign, winsign, vending, 'can-bin': canBin, ac, car, signal, blade, duct, portal, 'shutter-roll': shutterRoll, awning, laundry, aframe, cafe, winac, rtu, cooler, steeple, pawnsign, roofsign, 'stoop-rail': stoopRail, 'vic-stair': vicStair };
  const STREET = { hydrant, trash, newsbox, mailbox, meter, bags, hitch, postbox, bench, busstop, skirack, bikerack, planter };
  // a tree pit's guard (New York's packs): a post at each corner, a top rail round the four sides
  // with a row of hoops under it, open on the kerb side on some
  const GUARD_RE = /^nyc-(brownstone|manhattan)/;
  function treeGuard(m, c, t, half, openKerb) {
    const n = unit(cross(UP, t)), k = lin(0x1c1e1f), h = 0.46, e = half - 0.04;
    const corner = (a, b) => add(add(c, t, a), n, b);
    const sides = [[[-e, -e], [e, -e]], [[e, -e], [e, e]], [[e, e], [-e, e]], [[-e, e], [-e, -e]]];
    for (const [a, b] of sides.map((sd) => sd[0])) { const p = corner(a, b); tube(m, p, add(p, UP, h + 0.02), 0.018, 6, k); }
    sides.forEach(([[a0, b0], [a1, b1]], si) => {
      if (openKerb && si === 0) return; // (one side left open on some)
      const p0 = corner(a0, b0), p1 = corner(a1, b1);
      tube(m, add(p0, UP, h), add(p1, UP, h), 0.012, 5, k);
      tube(m, add(p0, UP, 0.12), add(p1, UP, 0.12), 0.008, 4, k);
      const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), nh = Math.max(2, Math.round(len / 0.16)), dir = unit(sub(p1, p0)), nrm = unit(cross(UP, dir));
      for (let j = 0; j < nh; j++) { const q = add(add(p0, dir, (j + 0.5) * (len / nh)), UP, h - 0.1); ring(m, q, nrm, 0.07, 0.006, 6, k); } // the hoops
    });
  }
  const geometry = (THREE, m) => {
    if (!m.count) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(m.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(m.nrm, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(m.col, 3));
    g.setAttribute('grain', new THREE.Float32BufferAttribute(m.grn, 3));
    g.computeBoundingSphere();
    return g;
  };
  CP.build = function (THREE, H, x, y, R) {
    camXY = [x, y];
    const m = new Mesh(), st = (CP.stats = { tris: 0 });
    CP.nameTiles = []; // (where the New Orleans name tiles went, with the way their text faces)
    const walk = H.standAt || H.meshGroundAt; // (the sidewalk's raised top)
    const count = (k) => (st[k] = (st[k] || 0) + 1);
    // (the whole radius: the middle level's own have folded away all the way out to it)
    if (H.cityNear) for (const o of H.cityNear(x, y, R)) {
      const f = DRAW[o.k];
      if (!f || Math.hypot(o.x - x, o.y - y) > R) continue;
      f(m, o, Math.hypot(o.x - x, o.y - y));
      count(o.k);
    }
    // an American street's hydrants, cans, news boxes, mailboxes and meters
    const Fu = MB.furniture, Rd = MB.roads;
    if (Fu && Fu.streetPropsOn && Rd && MB.doc) for (const seg of MB.doc.list(Rd.SEGS || 'roads.segments')) {
      const bb = Rd.geo(seg).bbox;
      if (!bb || bb[0] > x + R + 8 || bb[2] < x - R - 8 || bb[1] > y + R + 8 || bb[3] < y - R - 8) continue;
      for (const o of Fu.streetPropsOn(seg)) {
        if (Math.hypot(o.x - x, o.y - y) > R) continue;
        STREET[o.k](m, Object.assign({ z: walk(o.x, o.y) }, o));
        count(o.k);
      }
      if (Fu.polesOn) for (const p of Fu.polesOn(seg)) {
        if (p.post !== 'cobra' || Math.hypot(p.x - x, p.y - y) > R) continue;
        cobraPole(m, p, H.meshGroundAt(p.x, p.y));
        count('cobra');
      }
    }
    // New York's street trees: a low iron guard round each pit (its posts, a top rail with hoops)
    const TG = MB.treegen;
    if (TG && TG.forSeg && Rd && MB.zones && MB.buildings && MB.doc) for (const seg of MB.doc.list(Rd.SEGS || 'roads.segments')) {
      const bb = Rd.geo(seg).bbox;
      if (!bb || bb[0] > x + R + 8 || bb[2] < x - R - 8 || bb[1] > y + R + 8 || bb[3] < y - R - 8) continue;
      const pk = MB.buildings.biome(MB.zones.streetPack(seg.id)) || {};
      if (!GUARD_RE.test(pk.id || '')) continue;
      const pw = TG.pit ? TG.pit(Rd.dims(seg), seg).w : 0; // (the pit's own size: treegen TG.pit)
      if (!pw) continue;
      const half = pw / 2, g = Rd.geo(seg);
      for (const tr of TG.forSeg(seg)) {
        if (Math.hypot(tr.x - x, tr.y - y) > R) continue;
        const q = MB.geom.nearestOnPoly(g.poly, tr.x, tr.y), i = Math.min(g.poly.length - 2, q.i), a = g.poly[i], b2 = g.poly[i + 1], l = Math.hypot(b2[0] - a[0], b2[1] - a[1]) || 1;
        treeGuard(m, [tr.x, tr.y, walk(tr.x, tr.y)], [(b2[0] - a[0]) / l, (b2[1] - a[1]) / l, 0], half, (tr.x * 3 + tr.y) % 2 < 1);
        count('tree-guard');
      }
    }
    // the Gulf's live oaks and cypresses close up: Spanish moss hanging in grey-green beards from
    // the underside of the crown; and in New Orleans Carnival beads thrown up from the parades,
    // looped over the low limbs in purple, green and gold (and the odd red and silver strand)
    if (H.treesNear && MB.buildings && MB.buildings.biomeAt) {
      const mossK = [lin(0xa4aa98), lin(0x949c88), lin(0xb4b8a8)], BEAD = [0x7a2a9a, 0x2a8a3a, 0xe0b020, 0x7a2a9a, 0x2a8a3a, 0xe0b020, 0xc82a2a, 0xc8ccd0].map(lin);
      for (const t of H.treesNear(x, y, R)) {
        if (t.species !== 'live-oak' && t.species !== 'bald-cypress') continue;
        const pid = MB.buildings.biomeAt(t.x, t.y) || '';
        if (!/^(nola-|southern-gulf)/.test(pid)) continue;
        const rw = t.crownW / 2, zc = t.z + t.trunkH, h = (q) => hash(t.x + q * 0.37, t.y - q * 0.71, 17);
        const n = Math.round(rw * (t.species === 'live-oak' ? 6 : 3));
        for (let i = 0; i < n; i++) {
          // a beard: hung from up inside the leaves (the kit crown is clumpy, so only well in from its
          // edge and high in it, where its top is lost among them), a cluster of thin pale strands of
          // different lengths draping below the canopy, each tapering and swaying a little as it falls
          const a = h(i) * Math.PI * 2, r = rw * (0.15 + 0.32 * Math.sqrt(h(i + 50))), z = zc + t.crownH * (0.32 + 0.16 * h(i + 90));
          const top = [t.x + Math.cos(a) * r, t.y + Math.sin(a) * r, z], L = 1.6 + h(i + 130) * 1.8, ns = 6 + Math.floor(h(i + 140) * 5);
          for (let s2 = 0; s2 < ns; s2++) {
            const hs = (q) => h(i * 31 + s2 * 7 + q), ba = hs(1) * Math.PI * 2, spread = 0.04 + hs(2) * 0.16, Ls = L * (0.55 + 0.45 * hs(3)), k = mossK[Math.floor(hs(4) * 3)];
            const seg = 6, side = [Math.cos(ba + 1.57), Math.sin(ba + 1.57), 0], out = [Math.cos(ba), Math.sin(ba), 0];
            let p = add(top, out, spread * 0.3);
            for (let j = 0; j < seg; j++) {
              const f = (j + 1) / seg, sway = Math.sin(f * 5 + hs(5) * 6) * 0.05 * f;
              const q = add(add(add(top, out, spread * (0.3 + 0.7 * Math.sqrt(f))), side, sway), UP, -Ls * f);
              const w0 = 0.022 * (1 - j / seg) + 0.004, w1 = 0.022 * (1 - f) + 0.004;
              const nr = unit(cross(side, sub(q, p)));
              m.quad(add(p, side, -w0), add(p, side, w0), add(q, side, w1), add(q, side, -w1), nr, k);
              m.quad(add(p, side, w0), add(p, side, -w0), add(q, side, -w1), add(q, side, w1), nr.map((v) => -v), shade(k, 0.85));
              p = q;
            }
          }
          count('moss');
        }
        if (/^nola-/.test(pid) && t.species === 'live-oak' && h(400) < 0.6) {
          const nb = 4 + Math.floor(h(401) * 6);
          for (let i = 0; i < nb; i++) {
            const a = h(i + 410) * Math.PI * 2, r = rw * (0.3 + 0.45 * h(i + 420)), z = zc + 0.1 + t.crownH * 0.12 * h(i + 430), sp = 0.25 + h(i + 440) * 0.3, drop = 0.4 + h(i + 450) * 0.7;
            const c = [t.x + Math.cos(a) * r, t.y + Math.sin(a) * r, z], tg = [-Math.sin(a), Math.cos(a), 0], k = BEAD[Math.floor(h(i + 460) * BEAD.length)];
            const nbd = Math.round((sp * 2 + drop * 2) / 0.045);
            for (let j = 0; j <= nbd; j++) {
              const u = j / nbd, q = add(add(c, tg, (u - 0.5) * 2 * sp), UP, -Math.sin(Math.PI * u) * drop);
              rbox(m, q, tg, 0.014, [Math.cos(a), Math.sin(a), 0], 0.014, UP, 0.014, 0.008, k); // a bead
            }
            count('beads');
          }
        }
      }
    }
    // and beads caught on New Orleans' wrought-iron front fences: a few strands slung over the top
    // rail here and there, hanging down both faces
    if (MB.furniture && MB.furniture.yardFences && MB.buildings && MB.buildings.biomeAt) {
      const BEADF = [0x7a2a9a, 0x2a8a3a, 0xe0b020, 0xc82a2a, 0xc8ccd0].map(lin);
      for (const f of MB.furniture.yardFences()) {
        if (f.style !== 'wrought-iron' || !f.points || f.points.length < 2) continue;
        const p0 = f.points[0];
        if (Math.abs(p0[0] - x) > R + 30 || Math.abs(p0[1] - y) > R + 30 || !/^nola-/.test(MB.buildings.biomeAt(p0[0], p0[1]) || '')) continue;
        const fh = f.height && f.height < 2 ? f.height : 1.4;
        for (let i = 0; i + 1 < f.points.length; i++) {
          const a = f.points[i], b2 = f.points[i + 1], L = Math.hypot(b2[0] - a[0], b2[1] - a[1]);
          if (L < 0.6) continue;
          const tg = [(b2[0] - a[0]) / L, (b2[1] - a[1]) / L, 0], nn = [tg[1], -tg[0], 0];
          for (let s0 = 0.3; s0 < L - 0.3; s0 += 1.1) {
            const hb = hash(a[0] + s0 * tg[0], a[1] + s0 * tg[1], 23);
            if (hb > 0.3) continue;
            const px = a[0] + tg[0] * s0, py = a[1] + tg[1] * s0;
            if (Math.hypot(px - x, py - y) > R) continue;
            const top = [px, py, H.meshGroundAt(px, py) + fh + 0.02], ns = 1 + Math.floor(hb * 10);
            for (let k = 0; k < ns; k++) {
              const kk = BEADF[Math.floor(hash(px, py + k, 29) * BEADF.length)], off = (k - (ns - 1) / 2) * 0.05;
              for (const side of [1, -1]) { // down each face, a loop swinging out a little
                const drop = 0.25 + hash(px + side, py + k, 31) * 0.35, nb = Math.round(drop * 2 / 0.045);
                for (let j = 0; j <= nb; j++) {
                  const u = j / nb, q = add(add(add(top, tg, off + (u - 0.5) * 0.18), nn, side * (0.03 + Math.sin(Math.PI * u) * 0.04)), UP, -Math.sin(Math.PI * u) * drop);
                  rbox(m, q, tg, 0.013, nn, 0.013, UP, 0.013, 0.007, kk);
                }
              }
              count('fencebeads');
            }
          }
        }
      }
    }
    // an American sidewalk close up: its scored joints across the walk every metre and a half, and
    // at every corner a curb ramp's yellow warning pad (rows of truncated domes) facing each
    // crossing (US_PACK_DETAIL_AUDIT.md shared 5)
    // (flat on the walk's drawn top: view3d draws it 0.17 over the road, standAt stands things 0.15)
    const Vw = MB.view, Gm = MB.geom, FLAT = H.standAt ? 0.024 : 0.004;
    // (the street furniture on the walks near by, for the New Orleans name tiles to keep clear of: gathered once)
    let tilePropsL = null;
    const tileProps = () => tilePropsL || (tilePropsL = [...(Fu && Fu.streetPropsOn && Rd ? MB.doc.list(Rd.SEGS || 'roads.segments').filter((q) => { const bb = Rd.geo(q).bbox; return bb && !(bb[0] > x + R + 8 || bb[2] < x - R - 8 || bb[1] > y + R + 8 || bb[3] < y - R - 8); }).flatMap((q) => Fu.streetPropsOn(q)) : [])]);
    const SLATE = [0x5e6874, 0x6e7680, 0x7a8086, 0x8a8c8e, 0x7c7266, 0x666a70];
    const GRANITE = [0x9a9a96, 0x8e8f8c, 0xa6a39c, 0x8a8682, 0x9e9c98], GRANITE_RE = /^(bos-|nyc-|northeast-)/; // (kerbs cut from New England granite)
    if (Rd && Vw && Vw.roadTrim && MB.zones && MB.buildings && MB.doc) for (const seg of MB.doc.list(Rd.SEGS || 'roads.segments')) {
      const g = Rd.geo(seg), bb = g.bbox;
      if (!bb || bb[0] > x + R + 8 || bb[2] < x - R - 8 || bb[1] > y + R + 8 || bb[3] < y - R - 8) continue;
      const dm = Rd.dims(seg);
      if (!(dm.sidewalk > 0.9) || dm.verge > 0) continue;
      const pk = MB.buildings.biome(MB.zones.streetPack(seg.id)) || {};
      if (MB.buildings.leftHandPack && MB.buildings.leftHandPack(pk)) continue;
      const t0 = Vw.roadTrim(seg, seg.from, g.len), t1 = g.len - Vw.roadTrim(seg, seg.to, g.len), e0 = dm.roadway / 2 + 0.18, e1 = dm.roadway / 2 + dm.sidewalk - 0.05;
      const jk = lin(pk.sidewalks === 'slate' ? 0x4a4e52 : 0x8a8a86), yk = lin(0xd8b02a), yd = lin(0xe8c440), slate = pk.sidewalks === 'slate';
      // (slate flags: irregular lengths, a joint down the middle of a wide walk, each flag a shade
      // of its own; brick and pavers keep their own pattern)
      const sStep = (st) => (slate ? 0.9 + hash(st, seg.id.length, 3) * 0.8 : 1.5);
      const pits = slate && MB.treegen && MB.treegen.forSeg ? MB.treegen.forSeg(seg) : [];
      if (pk.sidewalks !== 'brick' && pk.sidewalks !== 'pavers') for (let st = t0 + 0.8; st < t1 - 0.8; st += sStep(st)) {
        if (slate) {
          const p = Gm.polyAt(g.poly, g.cum, st), nn = [p.ty, -p.tx, 0], l = sStep(st);
          if (Math.hypot(p.x - x, p.y - y) <= R) for (const sd of [1, -1]) {
            const em = (e0 + e1) / 2, half = dm.sidewalk > 2 ? [[e0, em - 0.01], [em + 0.01, e1]] : [[e0, e1]];
            half.forEach(([a, b2], hi) => {
              const f = 0.88 + hash(st + hi, sd, 7) * 0.24, k = lin(SLATE[Math.floor(hash(st + hi, sd, 9) * SLATE.length)]).map((v) => v * f); // (bluestone runs blue-grey to rust)
              const q = (e, s2) => { const pp = Gm.polyAt(g.poly, g.cum, Math.min(t1 - 0.8, s2)); return [pp.x + pp.ty * sd * e, pp.y - pp.tx * sd * e]; };
              const A = q(a, st + 0.01), Bq = q(b2, st + 0.01), C = q(b2, st + l - 0.01), Dq = q(a, st + l - 0.01), zz = walk(A[0], A[1]) + FLAT - 0.002;
              const cx = (A[0] + C[0]) / 2, cy = (A[1] + C[1]) / 2;
              if (pits.some((t) => Math.abs((t.x - cx) * p.tx + (t.y - cy) * p.ty) < l / 2 + 0.75 && Math.abs((t.x - cx) * nn[0] + (t.y - cy) * nn[1]) < (b2 - a) / 2 + 0.75)) return; // (not over a tree's pit)
              m.quad([A[0], A[1], zz], [Bq[0], Bq[1], zz], [C[0], C[1], zz], [Dq[0], Dq[1], zz], UP, k); // a flag
            });
          }
        }

        const p = Gm.polyAt(g.poly, g.cum, st), nn = [p.ty, -p.tx, 0];
        if (Math.hypot(p.x - x, p.y - y) > R) continue;
        for (const sd of [1, -1]) {
          const a0 = [p.x + nn[0] * sd * e0, p.y + nn[1] * sd * e0], a1 = [p.x + nn[0] * sd * e1, p.y + nn[1] * sd * e1];
          const z0 = walk(a0[0], a0[1]) + FLAT, z1 = walk(a1[0], a1[1]) + FLAT, T = [p.tx * 0.01, p.ty * 0.01, 0];
          m.quad([a0[0] - T[0], a0[1] - T[1], z0], [a0[0] + T[0], a0[1] + T[1], z0], [a1[0] + T[0], a1[1] + T[1], z1], [a1[0] - T[0], a1[1] - T[1], z1], UP, jk);
        }
        count('joint');
      }
      // New England's and New York's granite kerbs: long stones laid end to end, each its own grey,
      // the joints between them showing on the top and down the face to the road
      if (GRANITE_RE.test(pk.id || '')) for (let st = t0 + 0.3; st < t1 - 0.3; ) {
        const l = Math.min(t1 - 0.3 - st, 1.4 + hash(st, seg.id.length, 11) * 0.9);
        if (l < 0.3) break;
        const pm = Gm.polyAt(g.poly, g.cum, st + l / 2);
        if (Math.hypot(pm.x - x, pm.y - y) <= R) for (const sd of [1, -1]) {
          const k = lin(GRANITE[Math.floor(hash(st, sd, 13) * GRANITE.length)]).map((v) => v * (0.94 + hash(st, sd, 15) * 0.12));
          const q = (e, s2) => { const pp = Gm.polyAt(g.poly, g.cum, s2); return [pp.x + pp.ty * sd * e, pp.y - pp.tx * sd * e]; };
          const ef = dm.roadway / 2 - 0.004, eb = dm.roadway / 2 + 0.165, sa = st + 0.006, sb = st + l - 0.006;
          const A = q(ef, sa), Bq = q(eb, sa), C = q(eb, sb), Dq = q(ef, sb), za = walk(A[0], A[1]) + FLAT - 0.001, zd = walk(Dq[0], Dq[1]) + FLAT - 0.001;
          m.quad([A[0], A[1], za], [Bq[0], Bq[1], za], [C[0], C[1], zd], [Dq[0], Dq[1], zd], UP, k); // its top
          const out = [pm.ty * sd, -pm.tx * sd, 0];
          m.quad([A[0], A[1], za - 0.185], [A[0], A[1], za], [Dq[0], Dq[1], zd], [Dq[0], Dq[1], zd - 0.185], out, shade(k, 0.9)); // its face
        }
        st += l;
        count('kerbstone');
      }
      // the ramps: at each end that meets a junction, both kerbs, just back from where its paving ends
      for (const [end, nodeId] of [[0, seg.from], [1, seg.to]]) {
        if (!Rd.junction || Rd.junction(nodeId).length < 3) continue;
        const st = end ? t1 - 1.0 : t0 + 1.0;
        if (st < 0.5 || st > g.len - 0.5) continue;
        const p = Gm.polyAt(g.poly, g.cum, st), tt = [p.tx, p.ty, 0], nn = [p.ty, -p.tx, 0];
        if (Math.hypot(p.x - x, p.y - y) > R) continue;
        const cps = Fu && Fu.cornerPropsOn ? Fu.cornerPropsOn(seg.id) : [];
        for (const sd of [1, -1]) {
          const out = nn.map((v) => v * sd);
          let c0 = [p.x + out[0] * (dm.roadway / 2 + 0.42), p.y + out[1] * (dm.roadway / 2 + 0.42)];
          // (clear of a signal or sign post there: on along the kerb, away from the crossing)
          let rs = 0; // (how far the ramp moved along)
          if (cps.some((o) => Math.hypot(o.x - c0[0], o.y - c0[1]) < (o.r || 0.3) + 0.7)) { const sh = (end ? -1 : 1) * 1.5; rs = sh; c0 = [c0[0] + tt[0] * sh, c0[1] + tt[1] * sh]; }
          const c = [c0[0], c0[1], walk(c0[0], c0[1]) + FLAT + 0.002];
          rbox(m, c, tt, 0.6, out, 0.3, UP, 0.004, 0, yk); // the pad
          for (let i = 0; i < 20; i++) for (let j = 0; j < 9; j++) rbox(m, add(add(add(c, tt, -0.56 + i * 0.059 + (j % 2) * 0.029), out, -0.26 + j * 0.065), UP, 0.007), tt, 0.011, out, 0.011, UP, 0.004, 0.003, yd); // its domes
          count('ramp');
          // New Orleans: the street's name set into the walk in tile past the ramp, blue letters on
          // white in a blue border, read from the walk facing the street
          if (/^nola-/.test(pk.id || '') && Fu && Fu.signName && dm.sidewalk > 1.4) {
            const e = dm.roadway / 2 + Math.min(0.85, dm.sidewalk / 2), name0 = String(Fu.signName(seg) || ''), hl0 = Math.min(0.95, 0.3 + name0.length * 0.065);
            let s2 = st + rs + (end ? -1 : 1) * (0.6 + hl0 + 0.35); // (past the ramp's pad, away from the crossing)
            for (let tries = 0; tries < 4; tries++) { // (clear of the signal, sign and lamp posts there)
              const pp = Gm.polyAt(g.poly, g.cum, s2), q0 = [pp.x + out[0] * e, pp.y + out[1] * e];
              if (!cps.some((o) => Math.hypot(o.x - q0[0], o.y - q0[1]) < (o.r || 0.3) + 1.2) && !tileProps().some((o) => Math.hypot(o.x - q0[0], o.y - q0[1]) < hl0 + 0.45)) break;
              s2 += end ? -1.0 : 1.0;
            }
            const p2 = Gm.polyAt(g.poly, g.cum, s2), tc = [p2.x + out[0] * e, p2.y + out[1] * e], c2 = [tc[0], tc[1], walk(tc[0], tc[1]) + FLAT + 0.001], name = String(Fu.signName(seg) || '').toUpperCase();
            if (name && s2 > t0 && s2 < t1) {
              const hl = Math.min(0.95, 0.3 + name.length * 0.065), bl = lin(0x2a4f9a), wh = lin(0xeeeae0);
              rbox(m, c2, tt, hl + 0.06, out, 0.22, UP, 0.002, 0, bl); // the border
              rbox(m, add(c2, UP, 0.0015), tt, hl, out, 0.16, UP, 0.002, 0, wh); // the white field
              for (let i = -Math.floor(hl / 0.08); i <= Math.floor(hl / 0.08); i++) rbox(m, add(add(c2, tt, i * 0.08), UP, 0.0034), tt, 0.002, out, 0.16, UP, 0.0002, 0, lin(0xc8c4b8)); // the grout between the tiles
              const fwd = out.map((v) => -v), right = [fwd[1], -fwd[0], 0];
              paintText(m, add(c2, UP, 0.004), right, fwd, UP, name, 0.17, bl, 2 * hl - 0.1);
              CP.nameTiles.push({ x: c2[0], y: c2[1], fwd: [fwd[0], fwd[1]], name });
              count('nametile');
            }
          }
        }
      }
    }
    // the paddies' rows of rice hills (furniture.js farmyard rows, view3d.js 'ricerow' folded away), and the net sheds' racks
    if (Fu && Fu.yard && MB.doc) for (const b of MB.doc.list('buildings')) {
      if (b.buildingType !== 'rjs-paddy-farm' && !/paddy|net-shed/.test(b.buildingType || '')) continue; // (and the port's net sheds' racks)
      const fp = b.resolved && b.resolved.footprint;
      if (!fp || Math.abs(fp[0][0] - x) > R + 200 || Math.abs(fp[0][1] - y) > R + 200) continue;
      const yd = Fu.yard(b);
      if (!yd || !yd.props) continue;
      for (const o of yd.props) {
        if (o.t === 'netrack') {
          const c = yd.world(o.u, o.v);
          if (Math.hypot(c[0] - x, c[1] - y) > Math.min(R, 40)) continue;
          const pu = yd.world(o.u + 1, o.v), pv = yd.world(o.u, o.v + 1);
          netrack(m, { c, tu: [pu[0] - c[0], pu[1] - c[1]], tv: [pv[0] - c[0], pv[1] - c[1]], len: o.len, w: o.w, h: o.h, z: H.meshGroundAt(c[0], c[1]), col: lin(parseInt(String(o.color || '#2f5a46').slice(1), 16)) });
          count('netrack');
          continue;
        }
        if (o.t !== 'ricerow') continue;
        const c = yd.world(o.u, o.v);
        if (Math.hypot(c[0] - x, c[1] - y) > R) continue;
        const p1 = yd.world(o.u, o.v + 1);
        rice(m, { x: c[0], y: c[1], z: o.z != null ? o.z : H.meshGroundAt(c[0], c[1]), d: [p1[0] - c[0], p1[1] - c[1]], len: o.along ? o.len : o.w, w: o.along ? o.w : o.len, h: o.h, col: lin(parseInt(String(o.color || '#6f9a3c').slice(1), 16)), gold: o.h > 0.75, seed: Math.round(o.u * 31 + o.v * 7) });
        count('rice');
      }
    }
    // the kura in the yards near the camera (garden.js 'kura')
    if (MB.garden && MB.garden.of && MB.doc) for (const b of MB.doc.list('buildings')) {
      const fp = b.resolved && b.resolved.footprint;
      if (!fp || Math.abs(fp[0][0] - x) > R + 60 || Math.abs(fp[0][1] - y) > R + 60) continue;
      const G = MB.garden.of(b);
      if (!G || !G.props) continue;
      for (const p of G.props) {
        if (p.t !== 'kura') continue;
        const c = G.world(p.u, p.v);
        if (Math.hypot(c[0] - x, c[1] - y) > R) continue;
        const pu = G.world(p.u + 1, p.v), pv = G.world(p.u, p.v + 1), r = Math.max(p.w, p.d) / 2;
        const tu = [pu[0] - c[0], pu[1] - c[1]], tv = [pv[0] - c[0], pv[1] - c[1]];
        const z0 = Math.min(...[[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].map(([a, d]) => H.meshGroundAt(c[0] + tu[0] * a + tv[0] * d, c[1] + tu[1] * a + tv[1] * d))) - 0.05;
        kura(m, { c, tu, tv, w: p.w, d: p.d, h: p.h, z0 });
        count('kura');
      }
    }
    // the signals, stop signs and name blades at the street corners
    if (Fu && Fu.cornerProps) for (const o of Fu.cornerProps().all) {
      if (Math.hypot(o.x - x, o.y - y) > R || !CORNER[o.k]) continue;
      CORNER[o.k](m, Object.assign({}, o, { z: walk(o.x, o.y) }));
      count(o.k);
    }
    // the mid-century roadside signs by the business lots near the camera
    if (Fu && Fu.pad && MB.doc) for (const b of MB.doc.list('buildings')) {
      const fp = b.resolved && b.resolved.footprint;
      if (!fp || Math.abs(fp[0][0] - x) > R + 80 || Math.abs(fp[0][1] - y) > R + 80) continue;
      const pd = Fu.pad(b);
      if (!pd) continue;
      // its light poles
      for (const Lp of Fu.padLights(b, pd)) {
        if (Math.hypot(Lp.x - x, Lp.y - y) > R) continue;
        lotPole(m, Lp, H.meshGroundAt(Lp.x, Lp.y));
        count('lotpole');
      }
      for (const sg of pd.signs) {
        if (sg.t !== 'googie' && sg.t !== 'casino' && sg.t !== 'heart' && sg.t !== 'routed') continue;
        const p = pd.world(sg.u, sg.v);
        if (Math.hypot(p[0] - x, p[1] - y) > R) continue;
        const e0 = pd.world(0, 0), eu = pd.world(1, 0), ev = pd.world(0, 1);
        const T = unit([ev[0] - e0[0], ev[1] - e0[1], 0]), N = unit([eu[0] - e0[0], eu[1] - e0[1], 0]);
        if (sg.t === 'routed') { routedSign(m, Object.assign({ x: p[0], y: p[1], z: H.meshGroundAt(p[0], p[1]), T: N, N: T.map((x) => -x) }, sg)); count('routed'); continue; }
        if (sg.t === 'heart') { heartSign(m, Object.assign({ x: p[0], y: p[1], z: H.meshGroundAt(p[0], p[1]), T, N }, sg)); count('heart'); continue; }
        if (sg.t === 'casino') { casinoSign(m, Object.assign({ x: p[0], y: p[1], z: H.meshGroundAt(p[0], p[1]), T, N }, sg)); count('casino'); continue; }
        googie(m, Object.assign({ x: p[0], y: p[1], z: H.meshGroundAt(p[0], p[1]), T, N, word: PAD_WORD[pd.kind] || 'EAT' }, sg));
        count('googie');
      }
    }
    // ranch gates over the driveways of the valley lots near the camera (garden.js biome.ranchGate)
    if (MB.garden && MB.doc) for (const b of MB.doc.list('buildings')) {
      const fp = b.resolved && b.resolved.footprint;
      if (!fp || !(MB.buildings.biome(b.resolved.biome) || {}).ranchGate || Math.abs(fp[0][0] - x) > R + 60 || Math.abs(fp[0][1] - y) > R + 60) continue;
      const g = MB.garden.of(b);
      if (!g) continue;
      for (const p of g.props) {
        if (p.t !== 'ranchgate') continue;
        const a0 = g.world(p.u0, p.v), a1 = g.world(p.u1, p.v), c = [(a0[0] + a1[0]) / 2, (a0[1] + a1[1]) / 2];
        if (Math.hypot(c[0] - x, c[1] - y) > R) continue;
        const w = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]), T = [(a1[0] - a0[0]) / w, (a1[1] - a0[1]) / w, 0], N = [-T[1], T[0], 0];
        ranchGate(m, { x: c[0], y: c[1], z: Math.min(H.meshGroundAt(a0[0], a0[1]), H.meshGroundAt(a1[0], a1[1])), T, N, w, h: p.h, name: p.name, line: p.line });
        count('ranchgate');
      }
    }
    if (H.platformsNear) for (const o of H.platformsNear()) if (platform(m, o, x, y, R)) count('platform');
    if (H.tracksNear) for (const T of H.tracksNear()) { const n = track(m, T, x, y, R); if (n) st.sleepers = (st.sleepers || 0) + n; }
    const Rl = MB.rail;
    if (Rl && Rl.crossings && Rl.crossingLayout) {
      const ground = (px, py) => (MB.surfaces && MB.surfaces.standAt ? MB.surfaces.standAt(px, py) : H.meshGroundAt(px, py));
      for (const c of Rl.crossings()) {
        if (c.kind !== 'level') continue;
        const L = Rl.crossingLayout(c);
        if (!L || Math.hypot(L.x - x, L.y - y) > R) continue;
        if (crossing(m, L, ground)) count('crossing-' + L.style);
      }
    }
    st.tris = m.count;
    return geometry(THREE, m);
  };
  CP.stats = null;
  CP.FONT = FONT; // (the middle level letters far things with it too: view3d waterTowerGeo)
  CP._test = { routedSign, ranchGate, hitch, bearCan, paintText, tsig, tspan, stop, FONT, googie, casinoSign, heartSign, neonWord, hydrant, trash, newsbox, mailbox, meter, Mesh, rbox, revolve, tube, disc, ring, prism, vending, canBin, ac, crossing, car, signal, blade, duct, track, portal };
})();
