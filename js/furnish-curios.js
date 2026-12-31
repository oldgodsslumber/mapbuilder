// More for a shop of old things (antiques; galleries, gift and nautical shops may take these too), beside
// js/furnish-antiques.js. Seven families.
// `relic`: things off old ships, each on the floor on its own stand. Kinds: binnacle (a compass in its
// brass hood on a turned post), helmet (a diver's copper helmet on a crate), telescope (brass, on a
// tripod), helm (a ship's wheel on a post).
// `showpiece`: what a shop is known by. Kinds: horse, shipmodel, globe, weathervane.
// `printrack`: old maps, prints and postcards to leaf through. Looks: trough (a slatted bin on crossed
// legs), chest (bins over a cupboard), tiers (three steps of small bins), spinner (a turning rack).
// `mapchest`: wide shallow drawers for maps, one laid out on top. Looks: oak, painted, stand, steel.
// `printwall`: framed prints hung close. Looks: maps, ships, plants, mixed.
// `stallwall`: the half wall between two dealers. Looks: beadboard, planks, lattice, pegboard.
// `repairbench`: where the old things are mended. Looks: trestle, cabinet, drawers, steel.
// Front toward -y, back at +y. No words: writing is lines. Loads after js/furnish-antiques.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB, F = MB.furnish, K = MB.meshkit, { lin, torus } = K, { pick } = F, PI = Math.PI;
  const AL = { grain: [1, 0, 0] }, UP = { grain: [0, 0, 1] }, FR = { grain: [0, 1, 0] }, SH = { as: { sharp: true } }, WS = { as: { wall: true, sharp: true } };
  const PAINT = [0xe8e2d0, 0x5f7a70, 0x3a4c60, 0x7a8a78, 0x8a3a2e, 0xb8a878];
  const SPECIES = { oak: ['natural', 'honey', 'whiteoak'], walnut: ['walnut', 'espresso'], maple: ['maple'], cherry: ['cherry'], pine: ['natural', 'honey'] };
  const stain = (s, r) => F.STAIN[pick(SPECIES[s.species] || ['natural'], r)];
  const BRASS = 0xc09a4a, COPPER = 0xb0683c, IRON = 0x2a2a2c, PAPER = [0xf0e6cc, 0xe8dcbc, 0xf4eedc, 0xe2d4b0];

  // ---- an old print, flat on a face at y, seen from -y: in the box [a, b] x [c, d] ------------------------
  const penAt = (m, y, mat = 'paper', sg = -1) => {
    const poly = (name, up, pts, k) => { let ar = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; ar += p[0] * q[1] - q[0] * p[1]; }); const P = (ar < 0 === sg < 0 ? pts.slice().reverse() : pts).map(([x, z]) => [x, y + sg * up, z]); m.as(name, mat, () => { for (let i = 1; i < P.length - 1; i++) m.tri(P[0], P[i], P[i + 1], [0, sg, 0], k); }, { joint: true, sharp: true, solid: false }); };
    return { poly, flat: (name, up, a, b, c, d, k) => poly(name, up, [[a, c], [b, c], [b, d], [a, d]], k) };
  };
  const ART = ['map', 'ship', 'plant', 'house', 'bird'];
  const print = (p, pre, kind, a, b, c, d, R, more = true) => {
    const w = b - a, h = d - c, X = (u) => a + u * w, Z = (v) => c + v * h, L = lin, paper = pick(PAPER, R), ink = pick([0x4a3a2a, 0x3a3a3c, 0x5a4634], R);
    const flat = (n, up, u0, u1, v0, v1, k) => p.flat(pre + n, up, X(u0), X(u1), Z(v0), Z(v1), L(k)), poly = (n, up, pts, k) => p.poly(pre + n, up, pts.map(([u, v]) => [X(u), Z(v)]), L(k));
    const blob = (n, up, u, v, ru, rv, q, k, j = 0.25) => poly(n, up, Array.from({ length: q }, (_, i) => { const t = (i / q) * 2 * PI, e = 1 - j * R(); return [u + ru * e * Math.cos(t), v + rv * e * Math.sin(t)]; }), k);
    flat('sheet', 0.0005, 0, 1, 0, 1, paper);
    if (kind === 'map') {
      flat('sea', 0.0009, 0.07, 0.93, 0.09, 0.91, pick([0xb8ccc4, 0xd8d0ac, 0xa8c0c4], R));
      if (!more) { flat('land', 0.0013, 0.1, 0.55, 0.12, 0.88, 0xd0b880); return; }
      const e = Array.from({ length: 7 }, (_, i) => 0.42 + 0.2 * R() + (i % 2) * 0.08); // (the coast, a strip of land west of it, each band convex)
      for (let i = 0; i < 6; i++) { const v0 = 0.1 + i * 0.133, v1 = v0 + 0.1335; poly('land.' + i, 0.0013, [[0.08, v0], [e[i], v0], [e[i + 1], v1], [0.08, v1]], 0xd0b880); }
      blob('isle.0', 0.0013, 0.8, 0.62, 0.06, 0.05, 7, 0xd0b880); blob('isle.1', 0.0013, 0.76, 0.4, 0.035, 0.03, 6, 0xc8a870);
      for (let i = 0; i < 3; i++) flat('road.' + i, 0.0017, 0.1, 0.34 + 0.05 * i, 0.24 + i * 0.22, 0.25 + i * 0.22, ink);
      poly('rose.0', 0.0017, [[0.8, 0.13], [0.815, 0.2], [0.8, 0.27], [0.785, 0.2]], ink); poly('rose.1', 0.0021, [[0.73, 0.2], [0.8, 0.187], [0.87, 0.2], [0.8, 0.213]], 0x8a3a2a);
      flat('label', 0.0017, 0.62, 0.9, 0.78, 0.87, paper); flat('label.line', 0.0021, 0.65, 0.87, 0.818, 0.832, ink);
    } else if (kind === 'ship') {
      flat('sky', 0.0009, 0.08, 0.92, 0.32, 0.92, pick([0xc8d0c8, 0xd8c8a0, 0xa8bcc8], R)); flat('sea', 0.0009, 0.08, 0.92, 0.1, 0.32, pick([0x4a6a70, 0x5a7a74, 0x3e5a68], R));
      poly('hull', 0.0013, [[0.28, 0.27], [0.72, 0.27], [0.8, 0.4], [0.2, 0.4]], 0x3a2a20);
      if (!more) { poly('sails', 0.0013, [[0.25, 0.42], [0.76, 0.42], [0.6, 0.84], [0.36, 0.84]], 0xf0e8d0); return; }
      for (const [i, u, t] of [[0, 0.33, 0.76], [1, 0.5, 0.86], [2, 0.67, 0.74]]) { flat('mast.' + i, 0.0013, u - 0.007, u + 0.007, 0.4, t, 0x4a3424); const q = (t - 0.44) / 2; for (let j = 0; j < 2; j++) { const v = 0.44 + j * q, r = 0.075 - 0.018 * j; poly(`sail.${i}.${j}`, 0.0017, [[u - r, v], [u + r, v], [u + r * 0.8, v + q - 0.02], [u - r * 0.8, v + q - 0.02]], 0xf4ecd4); } }
      poly('jib', 0.0017, [[0.745, 0.42], [0.88, 0.45], [0.745, 0.66]], 0xf4ecd4); flat('wave', 0.0017, 0.12, 0.5, 0.17, 0.185, 0xd8e0d8);
    } else if (kind === 'plant') {
      const leaf = pick([0x4a6a3a, 0x5f7a44, 0x3e5c44], R), bloom = pick([0xb8443a, 0xd08a9a, 0xd8a838, 0x6a5a9a], R);
      flat('stem', 0.0009, 0.49, 0.51, 0.16, 0.66, leaf);
      if (!more) { blob('bloom', 0.0013, 0.5, 0.7, 0.2, 0.15, 8, bloom); return; }
      for (const [i, v, s] of [[0, 0.24, 1], [1, 0.34, -1], [2, 0.45, 1], [3, 0.54, -1]]) poly('leaf.' + i, 0.0013, [[0.5, v], [0.5 + s * 0.15, v + 0.03], [0.5 + s * 0.27, v + 0.12], [0.5 + s * 0.1, v + 0.09]], leaf);
      for (let i = 0; i < 5; i++) { const t = (i / 5) * 2 * PI + 0.3; blob('petal.' + i, 0.0013 + i * 0.0004, 0.5 + 0.09 * Math.cos(t), 0.73 + 0.075 * Math.sin(t), 0.09, 0.075, 8, bloom, 0.1); }
      blob('heart', 0.0034, 0.5, 0.73, 0.04, 0.03, 7, 0xe8c860, 0); flat('line', 0.0009, 0.3, 0.7, 0.08, 0.092, ink);
    } else if (kind === 'house') {
      flat('sky', 0.0009, 0.08, 0.92, 0.3, 0.92, 0xd4d4bc); flat('lawn', 0.0009, 0.08, 0.92, 0.1, 0.3, 0x8a9a68);
      flat('house', 0.0013, 0.26, 0.74, 0.24, 0.6, pick([0xe8e0cc, 0xb0563c, 0xc8b070], R)); poly('roof', 0.0013, [[0.22, 0.6], [0.78, 0.6], [0.66, 0.78], [0.34, 0.78]], 0x4a4038);
      if (!more) return;
      for (const [i, u] of [0.3, 0.42, 0.54, 0.66].entries()) { flat('window.' + i, 0.0017, u, u + 0.045, 0.47, 0.55, 0x3a3e42); if (i !== 1) flat('window.low.' + i, 0.0017, u, u + 0.045, 0.31, 0.4, 0x3a3e42); }
      flat('door', 0.0017, 0.425, 0.475, 0.24, 0.39, 0x5a2a20); blob('tree', 0.0021, 0.86, 0.5, 0.055, 0.16, 9, 0x4a6040, 0);
    } else {
      flat('branch', 0.0009, 0.12, 0.88, 0.3, 0.325, 0x5a4430);
      const k = pick([0x3a5a78, 0x9a4a34, 0x5a5a50, 0xa88a40], R);
      blob('bird', 0.0013, 0.5, 0.5, 0.17, 0.15, 10, k, 0.05); if (!more) return;
      blob('head', 0.0017, 0.64, 0.66, 0.08, 0.075, 9, k, 0); poly('tail', 0.0009, [[0.37, 0.44], [0.38, 0.54], [0.14, 0.36], [0.17, 0.33]], 0x2e2a28); poly('beak', 0.0013, [[0.71, 0.68], [0.71, 0.64], [0.8, 0.655]], 0xc89a40);
      blob('wing', 0.0017, 0.45, 0.5, 0.11, 0.075, 8, 0x3a342e, 0.1); blob('eye', 0.0021, 0.66, 0.68, 0.014, 0.014, 6, 0x101010, 0);
      for (const [i, u] of [0.22, 0.78].entries()) blob('leaf.' + i, 0.0013, u, 0.36, 0.06, 0.05, 7, 0x6a8048);
    }
  };

  // ---- things off old ships -------------------------------------------------------------------------------
  const RK = { binnacle: { w: [0.66, 0.76], d: [0.42, 0.5], h: [1.2, 1.35] }, helmet: { w: [0.52, 0.6], d: [0.5, 0.56], h: [1.0, 1.15] }, telescope: { w: [0.9, 1.05], d: [0.8, 0.9], h: [1.45, 1.6] }, helm: { w: [0.95, 1.2], d: [0.4, 0.5], h: [1.35, 1.6] } };
  F.family({
    id: 'relic', name: 'Relics of old ships', kind: 'decor', budget: { l0: 9000, l1: 700 },
    slots: { kind: Object.keys(RK), finish: ['bright', 'aged'] },
    dims: { w: (s) => RK[s.kind].w, d: (s) => RK[s.kind].d, h: (s) => RK[s.kind].h },
    rules: () => [], styles: { nautical: { kind: Object.keys(RK) }, antiques: { kind: Object.keys(RK), finish: ['aged'] } },
    palette: (s, r) => ({ metal: s.finish === 'aged' ? pick([0x8a7040, 0x7a6a48], r) : BRASS, copper: s.finish === 'aged' ? pick([0x8a5a3c, 0x6a6a54], r) : COPPER, wood: F.STAIN[pick(['walnut', 'honey', 'cherry'], r)], seed: Math.floor(r() * 1e9) }),
    details: (s) => ({ binnacle: ['base', 'post', 'bowl', 'hood', 'ball'], helmet: ['crate', 'collar', 'helmet', 'port'], telescope: ['leg', 'mount', 'tube', 'lens'], helm: ['base', 'post', 'rim', 'spoke', 'hub'] })[s.kind],
    build(s, lod, m) {
      const hi = lod === 0, N = (a, b) => (hi ? a : b), T = F.kitTools(m, hi), { box, lathe, rod } = T, W = s.w, D = s.d, H = s.h, kM = lin(s.colors.metal), kC = lin(s.colors.copper), kW = lin(s.colors.wood), Z = [0, 0, 1], G0 = lin(0x1e2a2c);
      if (s.kind === 'binnacle') {
        lathe('base', 'walnut', [0, 0, 0], Z, [[0, D / 2], [0.05, D / 2], [0.09, D * 0.4]], N(8, 8), kW, { as: { sharp: true } });
        lathe('post', 'walnut', [0, 0, 0.0895], Z, [[0, 0.13], [0.1, 0.11], [H * 0.28, 0.095], [H * 0.55, 0.12], [H * 0.62 - 0.0895, 0.15]], N(8, 6), kW, { as: { sharp: true } });
        const z = H * 0.62; lathe('bowl', 'brass', [0, 0, z - 0.0005], Z, [[0, 0.15], [0.02, 0.165], [0.1, 0.165], [0.12, 0.15]], N(28, 10), kM);
        const zh = z + 0.119, hh = H - zh; lathe('hood', 'brass', [0, 0, zh], Z, [[0, 0.14], [hh * 0.45, 0.135], [hh * 0.72, 0.1], [hh * 0.88, 0.05], [hh * 0.9, 0.028], [hh, 0.028]], N(28, 10), kM);
        if (hi) { box('hood.glass', 'gloss', -0.05, 0.05, -0.147, -0.126, zh + 0.03, zh + 0.16, 0.004, G0); box('hood.frame', 'brass', -0.062, 0.062, -0.1435, -0.1255, zh + 0.018, zh + 0.172, 0.004, kM); }
        for (const [i, q] of [[0, -1], [1, 1]]) { rod('ball.arm.' + i, 'brass', [q * 0.15, 0, z + 0.06], [q * (W / 2 - 0.132), 0, z + 0.06], 0.012, kM); const r = 0.07; lathe('ball.' + i, 'iron', [q * (W / 2 - r), 0, z + 0.06 - r], Z, Array.from({ length: N(9, 5) }, (_, j, n = N(8, 4)) => { const t = 0.12 + (j / n) * (PI - 0.24); return [r - r * Math.cos(t), r * Math.sin(t)]; }), N(18, 8), lin(i ? 0x2a5a3a : 0x8a2a22)); }
      } else if (s.kind === 'helmet') {
        // (a shipping crate, the helmet on it)
        const zc = H - 0.5, a = W / 2, b = D / 2, n = 4, h = zc / n;
        for (let i = 0; i < n; i++) box('crate.' + i, 'pine', -a + (i % 2) * 0.004, a - (i % 2) * 0.004, -b + (i % 2) * 0.004, b - (i % 2) * 0.004, i * h + (i ? N(0.003, -0.001) : 0), (i + 1) * h, N(0.003, 0), kW, AL);
        if (hi) for (const [i, x] of [[0, -a - 0.0005], [1, a - 0.0595]]) box('crate.post.' + i, 'pine', x + 0.001, x + 0.059, -b - 0.009, -b + 0.006, 0.01, zc - 0.01, 0.002, kW, UP);
        lathe('collar', 'gloss', [0, 0, zc - 0.0005], Z, [[0, 0.215], [0.02, 0.22], [0.09, 0.19], [0.13, 0.135], [0.15, 0.135]], N(32, 10), kC);
        const z = zc + 0.149, r = 0.165, hh = H - z; lathe('helmet', 'gloss', [0, 0, z], Z, [[0, 0.13], [0.03, 0.15], [hh * 0.35, r], [hh * 0.6, r * 0.97], [hh * 0.82, r * 0.72], [hh * 0.95, r * 0.36], [hh, 0.03]], N(32, 12), kC);
        const port = (nm, dir, up) => { const c = [dir[0] * 0.148, dir[1] * 0.148, z + up]; lathe(nm, 'brass', c, dir, [[0, 0.068], [0.045, 0.068], [0.05, 0.06]], N(22, 8), kM); if (hi) lathe(nm + '.glass', 'gloss', [c[0] + dir[0] * 0.0495, c[1] + dir[1] * 0.0495, c[2]], dir, [[0, 0.05], [0.004, 0.05]], 20, G0); };
        port('port.0', [0, -1, 0], hh * 0.42); if (hi) { port('port.1', [-1, 0, 0], hh * 0.42); port('port.2', [1, 0, 0], hh * 0.42); for (let i = 0; i < 8; i++) { const t = (i / 8) * 2 * PI + 0.39; lathe('collar.bolt.' + i, 'brass', [0.2 * Math.cos(t), 0.2 * Math.sin(t), zc + 0.05], Z, [[0, 0.011], [0.026, 0.011]], 8, kM); } }
      } else if (s.kind === 'telescope') {
        const zt = H - 0.16, q = 0.24, R0 = Math.min(W / 2, D / 2) - 0.03;
        for (const [i, t] of [PI / 2, PI / 2 + (2 * PI) / 3, PI / 2 + (4 * PI) / 3].entries()) { const f = [Math.cos(t) * (i ? W / 2 - 0.02 : D / 2 - 0.02) * (i ? 1 / Math.abs(Math.cos(t)) : 1), i ? Math.sin(t) * R0 : D / 2 - 0.02, 0], g = [Math.cos(t) * 0.05, Math.sin(t) * 0.05, zt - 0.062]; const run = Math.hypot(f[0] - g[0], f[1] - g[1]); f[2] = (0.0205 * run) / Math.hypot(run, g[2]); rod('leg.' + i, 'walnut', f, g, 0.0205, kW, { n: N(8, 4) }); if (hi) rod('leg.ring.' + i, 'brass', [f[0] + (g[0] - f[0]) * 0.55, f[1] + (g[1] - f[1]) * 0.55, f[2] + (g[2] - f[2]) * 0.55], [f[0] + (g[0] - f[0]) * 0.58, f[1] + (g[1] - f[1]) * 0.58, f[2] + (g[2] - f[2]) * 0.58], 0.025, kM, { n: 10 }); }
        lathe('mount', 'brass', [0, 0, zt - 0.08], Z, [[0, 0.055], [0.05, 0.055], [0.06, 0.025], [0.067, 0.025]], N(18, 8), kM);
        // (its tube, tipped up toward the front, in three lengths)
        const dir = [0, -Math.cos(q), Math.sin(q)], at = (v) => [0, dir[1] * v, zt + 0.02 + dir[2] * v], L = Math.min(0.42, D / 2 / Math.cos(q) - 0.005);
        lathe('tube', 'brass', at(-L), dir, [[0, 0.022], [0.012, 0.03], [0.03, 0.022], [L * 0.8, 0.022], [L * 0.8 + 0.002, 0.029], [L * 0.901, 0.029]], N(24, 8), kM);
        lathe('tube.wrap', 'walnut', at(-L * 0.1), dir, [[0, 0.0385], [L * 0.7, 0.0385]], N(24, 8), kW);
        lathe('tube.front', 'brass', at(L * 0.599), dir, [[0, 0.036], [L * 0.401 - 0.09, 0.036], [L * 0.401 - 0.085, 0.043], [L * 0.401, 0.043]], N(24, 8), kM);
        lathe('lens', 'gloss', at(L - 0.001), dir, [[0, 0.036], [0.004, 0.036]], N(20, 6), G0);
      } else {
        const r = W / 2, zc = H - r, y = -0.06, rr = r * 0.72;
        box('base', 'walnut', -0.27, 0.27, -D / 2, D / 2, 0, 0.06, N(0.006, 0), kW, AL);
        box('post', 'walnut', -0.075, 0.075, -0.012, 0.1, 0.0595, zc + 0.09, N(0.008, 0), kW, UP);
        m.as('rim', 'walnut', () => torus(m, [0, y, zc], [0, 1, 0], rr, 0.024, N(40, 12), N(10, 4), kW), { joint: true });
        for (let i = 0; i < N(8, 4); i++) { const t = (i / N(8, 4)) * 2 * PI + (hi ? 0 : 0), u = [Math.cos(t), 0, Math.sin(t)], P = (v) => [u[0] * v, y, u[2] * v + zc]; if (hi) { rod('spoke.' + i, 'walnut', P(0.05), P(rr - 0.01), 0.0125, kW, { n: 10 }); lathe('spoke.grip.' + i, 'walnut', P(rr + 0.015), u, [[0, 0.011], [(r - rr) * 0.4, 0.017], [r - rr - 0.03, 0.013], [r - rr - 0.015, 0.008]], 10, kW); } else rod('spoke.' + i, 'walnut', P(0.05), P(r), 0.014, kW); }
        lathe('hub', 'brass', [0, y - 0.035, zc], [0, 1, 0], [[0, 0.045], [0.012, 0.062], [0.05, 0.062]], N(24, 8), kM); lathe('hub.axle', 'brass', [0, y + 0.014, zc], [0, 1, 0], [[0, 0.03], [0.04, 0.03]], N(16, 6), kM);
      }
      return { mount: 'floor', clearance: { front: 0.7, back: 0, side: 0.05 }, probes: [{ name: 'height', size: 'h', value: H, range: RK[s.kind].h }], surfaces: [] };
    },
  });

  // ---- what a shop is known by ---------------------------------------------------------------------------
  // horse (a carved carousel horse on its pole), shipmodel (a schooner in a glass case on a stand), globe
  // (a floor globe in its cradle), weathervane (copper, on a post: a whale, a cod or a running horse)
  const WK = { horse: { w: [1.25, 1.42], d: [0.5, 0.56], h: [1.8, 2.0] }, shipmodel: { w: [1.0, 1.2], d: [0.42, 0.48], h: [1.55, 1.7] }, globe: { w: [0.68, 0.78], d: [0.68, 0.78], h: [1.0, 1.12] }, weathervane: { w: [0.9, 1.05], d: [0.56, 0.66], h: [1.5, 1.7] } };
  const oval = (a, b, n) => Array.from({ length: n }, (_, i) => [a * Math.cos((i / n) * 2 * PI), b * Math.sin((i / n) * 2 * PI)]);
  // one carved horse on its pole: { m, hi, T, W, D, H, coat, mane, trim, wood }
  F.carvedHorse = ({ m, hi, T, W, D, H, coat, mane, trim, wood }) => {
    const c = { coat, mane, trim }, N = (a, b) => (hi ? a : b), { lathe } = T, kB = lin(BRASS), kW = lin(wood), Z = [0, 0, 1], J = { joint: true };
    const sweep = (path, prof, k, scale, o = {}) => K.sweepPath(m, path, prof, k, [0, 1, 0], Object.assign({ scale }, o)), turn = (c0, ax, prof, n, k) => K.revolve(m, c0, ax, prof, n, k), round = (nm, mat, ...a) => m.as(nm, mat, () => turn(...a), J);
    const q = W / 1.3, X = (x) => (x - 0.02) * q, zc = 0.98 + (H - 1.9) * 0.5, P = (l, y = 0) => l.map(([x, z]) => [X(x), y, zc + z * q]), kC = lin(c.coat), kM = lin(c.mane), kT = lin(c.trim), kG = lin(0xc8a040), n = N(22, 7), leg = N(12, 4);
    lathe('base', 'walnut', [0, 0, 0], Z, [[0, D * 0.46], [0.03, D * 0.46], [0.045, D * 0.42], [0.06, D * 0.42]], N(36, 12), kW);
    const zu = zc - 0.165 * q, zo = zc + 0.2 * q; round('pole', 'brass', [0, 0, 0.0595], Z, [[0, 0.04], [0.03, 0.04], [0.045, 0.021], [zu - 0.0595 + 0.012, 0.021]], N(12, 6), kB);
    round('pole.top', 'brass', [0, 0, zo - 0.007], Z, [[0, 0.021], [H - zo + 0.007 - 0.09, 0.021], [H - zo + 0.007 - 0.085, 0.034], [H - zo + 0.007 - 0.045, 0.04], [H - zo + 0.007 - 0.01, 0.022], [H - zo + 0.007, 0.012]], N(12, 6), kB);
    m.as('carving', 'gloss', () => {
    // (the barrel of it from the rump to the chest)
    sweep(P([[0.455, -0.03], [0.44, -0.02], [0.4, 0], [0.32, 0.015], [0.2, 0.01], [0.06, -0.015], [-0.08, -0.01], [-0.2, 0.015], [-0.3, 0.03], [-0.36, 0.035], [-0.39, 0.035]]), oval(0.145 * q, 0.165 * q, n), kC, [0.22, 0.55, 0.85, 1.02, 1.0, 0.95, 0.97, 1.02, 0.86, 0.55, 0.2]);
    // (its neck, arched; its head, held in)
    sweep(P([[-0.2, 0.05], [-0.285, 0.16], [-0.35, 0.28], [-0.395, 0.38], [-0.43, 0.44], [-0.465, 0.462]]), oval(0.085 * q, 0.125 * q, n), kC, [1.12, 1.0, 0.86, 0.74, 0.6, 0.3]);
    sweep(P([[-0.4, 0.47], [-0.43, 0.445], [-0.48, 0.39], [-0.53, 0.32], [-0.575, 0.255], [-0.6, 0.215], [-0.612, 0.195]]), oval(0.055 * q, 0.07 * q, n), kC, [0.5, 1.0, 1.08, 0.86, 0.66, 0.6, 0.3]);
    if (hi) for (const e of [-1, 1]) {
      const i = e > 0 ? 1 : 0; turn([X(-0.415), e * 0.036 * q, zc + 0.5 * q], [0.12, e * 0.2, 1], [[0, 0.02], [0.03, 0.017], [0.075, 0.004]], 8, kC);
      turn([X(-0.482), e * 0.049 * q, zc + 0.41 * q], [0, e, 0], [[0, 0.014], [0.007, 0.012], [0.011, 0.005]], 10, lin(0x1a1412));
    }
    // (legs: the front pair thrown forward and folded, the back pair driving)
    for (const e of [-1, 1]) {
      const i = e > 0 ? 1 : 0, y = e * 0.078 * q, f = e > 0 ? 0 : 0.05, fr = [[-0.24, -0.06], [-0.32, -0.12 + f], [-0.44, -0.16 + f], [-0.5, -0.19 + f], [-0.47, -0.27 + f], [-0.415, -0.35 + f]], bk = [[0.34, -0.03], [0.375, -0.15], [0.35 + f, -0.27], [0.4 + f, -0.35], [0.47 + f, -0.44], [0.5 + f, -0.5]];
      for (const [nm, l, sc] of [['front', fr, [1.3, 1.0, 0.66, 0.6, 0.44, 0.44]], ['back', bk, [1.6, 1.25, 0.72, 0.6, 0.44, 0.44]]]) {
        sweep(P(l, y), oval(0.05 * q, 0.06 * q, leg), kC, sc);
        const a = l[4], b = l[5], d = [b[0] - a[0], 0, b[1] - a[1]]; turn([X(b[0]) - d[0] * 0.1, y, zc + b[1] * q - d[2] * 0.1], d, [[0, 0.029], [0.055, 0.042]], N(10, 5), kM);
      }
    }
    // (mane down the back of the neck in locks, a full tail)
    for (let i = 0; i < N(7, 2); i++) { const t = i / N(6, 1), x = -0.4 + 0.24 * t, z = 0.5 - 0.3 * t; sweep(P([[x - 0.03, z + 0.015], [x + 0.02, z + 0.02], [x + 0.065, z - 0.02], [x + 0.085, z - 0.075], [x + 0.08, z - 0.12]]), oval(0.034 * q, 0.034 * q, N(9, 5)), kM, [0.45, 1, 1.05, 0.75, 0.2]); }
    sweep(P([[0.43, 0.04], [0.5, 0.05], [0.56, 0.0], [0.585, -0.1], [0.57, -0.22], [0.59, -0.33], [0.62, -0.38]]), oval(0.045 * q, 0.05 * q, N(12, 6)), kM, [0.6, 0.85, 1.05, 1.2, 1.1, 0.7, 0.15]);
    // (its blanket, girth and saddle, gold at the edges)
    const band = (a, b, r, k) => sweep(P([[a, 0.003], [b, -0.012]]), oval(0.145 * q * r, 0.165 * q * r, n), k, null);
    band(0.17, -0.13, 1.045, kT); if (hi) { band(0.185, 0.155, 1.07, kG); band(-0.115, -0.145, 1.07, kG); }
    sweep(P([[0.155, 0.235], [0.125, 0.205], [0.07, 0.18], [-0.02, 0.175], [-0.075, 0.195], [-0.1, 0.245]]), oval(0.1 * q, 0.028 * q, N(12, 6)), lin(0x5a3018), [0.75, 1.05, 1.1, 0.95, 0.8, 0.5]);
    if (hi) { sweep(P([[-0.548, 0.294], [-0.562, 0.274]]), oval(0.055 * q, 0.07 * q, n), kT, [0.84, 0.8]); sweep(P([[-0.448, 0.427], [-0.463, 0.409]]), oval(0.055 * q, 0.07 * q, n), kT, [1.13, 1.15]); for (let i = 0; i < 5; i++) for (const e of [-1, 1]) turn([X(0.13 - i * 0.055), e * 0.1475 * q, zc - 0.03 * q], [0, e, 0], [[0, 0.021], [0.01, 0.019], [0.015, 0.008]], 9, i % 2 ? kG : kM); }
    }, J);
  };
  F.family({
    id: 'showpiece', name: 'Showpieces', kind: 'decor', budget: { l0: 12000, l1: 1200 },
    slots: { kind: Object.keys(WK), tone: ['light', 'dark'] },
    dims: { w: (s) => WK[s.kind].w, d: (s) => WK[s.kind].d, h: (s) => WK[s.kind].h },
    rules: () => [], styles: { antiques: { kind: Object.keys(WK) }, nautical: { kind: ['shipmodel', 'globe', 'weathervane'] } },
    palette: (s, r) => ({ coat: s.tone === 'light' ? pick([0xf0e8d6, 0xe2dccc, 0xd8c4a0], r) : pick([0x4a3428, 0x2e2a2a, 0x6a4a34], r), mane: s.tone === 'light' ? pick([0xc8a45a, 0x8a6a4a, 0xf4f0e4], r) : pick([0xe8dcc0, 0xc8a45a], r), trim: pick([0x8a2e2a, 0x2e4a66, 0x3a5a48], r), wood: F.STAIN[pick(['walnut', 'honey', 'cherry'], r)], metal: s.tone === 'light' ? 0x7aa08e : 0x9a6440, look: Math.floor(r() * 3), seed: Math.floor(r() * 1e9) }),
    details: (s) => ({ horse: ['base', 'pole', 'carving'], shipmodel: ['stand', 'case', 'hull', 'mast', 'sail'], globe: ['leg', 'ring', 'sphere'], weathervane: ['base', 'post', 'arm', 'vane'] })[s.kind],
    build(s, lod, m) {
      const hi = lod === 0, N = (a, b) => (hi ? a : b), T = F.kitTools(m, hi), { box, lathe, rod } = T, W = s.w, D = s.d, H = s.h, c = s.colors, kB = lin(BRASS), kW = lin(c.wood), Z = [0, 0, 1], J = { joint: true };
      // (one carving: all that is cut from it is one part)
      const sweep = (path, prof, k, scale, o = {}) => K.sweepPath(m, path, prof, k, [0, 1, 0], Object.assign({ scale }, o)), turn = (c0, ax, prof, n, k) => K.revolve(m, c0, ax, prof, n, k), round = (nm, mat, ...a) => m.as(nm, mat, () => turn(...a), J);
      if (s.kind === 'horse') {
        F.carvedHorse({ m, hi, T, W, D, H, coat: c.coat, mane: c.mane, trim: c.trim, wood: c.wood });
      } else if (s.kind === 'shipmodel') {
        // (a table on four legs, the case on it, the schooner in the case)
        const zt = 0.78, x1 = W / 2, y1 = D / 2, kG = lin(0xd8e4e4), t = 0.018;
        box('stand.top', 'walnut', -x1, x1, -y1, y1, zt - 0.03, zt, N(0.004, 0), kW, AL); box('stand.apron', 'walnut', -x1 + 0.03, x1 - 0.03, -y1 + 0.03, y1 - 0.03, zt - 0.11, zt - 0.0295, N(0.003, 0), kW, AL);
        for (const [i, [a, b]] of [[-1, -1], [1, -1], [1, 1], [-1, 1]].entries()) lathe('stand.leg.' + i, 'walnut', [a * (x1 - 0.06), b * (y1 - 0.06), 0], Z, [[0, 0.012], [0.05, 0.02], [0.3, 0.016], [0.55, 0.024], [zt - 0.1095, 0.026]], N(12, 5), kW);
        const x2 = x1 - 0.03, y2 = y1 - 0.03, z0 = zt - 0.0005, z1 = H;
        box('case.base', 'walnut', -x2, x2, -y2, y2, z0, z0 + 0.03, N(0.003, 0), kW, AL);
        for (const [i, [a, b]] of [[-1, -1], [1, -1], [1, 1], [-1, 1]].entries()) box('case.post.' + i, 'brass', a > 0 ? x2 - t : -x2, a > 0 ? x2 : -x2 + t, b > 0 ? y2 - t : -y2, b > 0 ? y2 : -y2 + t, z0 + 0.0295, z1 - 0.0195, 0, kB, SH);
        box('case.top', 'brass', -x2, x2, -y2, y2, z1 - 0.02, z1, 0, kB, SH);
        if (hi) for (const [nm, a, b, d, e] of [['front', -x2 + t, x2 - t, -y2 + 0.006, -y2 + 0.011], ['back', -x2 + t, x2 - t, y2 - 0.011, y2 - 0.006], ['left', -x2 + 0.006, -x2 + 0.011, -y2 + t, y2 - t], ['right', x2 - 0.011, x2 - 0.006, -y2 + t, y2 - t]]) box('case.glass.' + nm, 'glass.case', a, b, d, e, z0 + 0.0305, z1 - 0.0205, 0, kG, SH);
        const L = (x2 - 0.09) * 2 * 0.72, zh = z0 + 0.03, zk = zh + 0.035, hy = Math.min(0.07, y2 - 0.07), kS = lin(0xf0e6cc), kD = lin(0xb89058), kH = lin(c.trim), dk = zk + 0.1;
        for (const [i, x] of [[0, -L * 0.22], [1, L * 0.22]]) box('case.cradle.' + i, 'walnut', x - 0.01, x + 0.01, -0.045, 0.045, zh - 0.0005, zk + 0.02, N(0.002, 0), kW);
        // (her hull, a deep V drawn out fine at each end; the deck on it)
        const st = [[-0.5, 0.12], [-0.42, 0.62], [-0.28, 0.95], [-0.05, 1], [0.2, 0.95], [0.38, 0.75], [0.47, 0.5]], sec = [[-1, 0.5], [-0.86, 0.05], [-0.45, -0.36], [0, -0.5], [0.45, -0.36], [0.86, 0.05], [1, 0.5]];
        const R = st.map(([u, f]) => sec.map(([a, b]) => [u * L, a * f * hy, zk + 0.05 + (b < 0.5 ? b * (0.4 + 0.6 * f) : 0.5) * 0.1]));
        m.as('hull', 'gloss', () => { const o = (p) => K.unit([0, p[1] || 1e-4, (p[2] - zk - 0.075) * 0.6]), quad = (A, B, C, E, nn) => { m.tri(A, B, C, nn, kH); m.tri(A, C, E, nn, kH); }; for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j + 1 < sec.length; j++) { const A = R[i][j], B = R[i + 1][j], C = R[i + 1][j + 1], E = R[i][j + 1]; let n = K.unit(K.cross(K.sub(C, A), K.sub(E, B))); if (K.dot(n, o([0, (A[1] + E[1]) / 2, (A[2] + E[2]) / 2])) < 0) n = n.map((v) => -v); quad(A, B, C, E, n); } for (let i = 0; i + 1 < R.length; i++) quad(R[i][0], R[i][6], R[i + 1][6], R[i + 1][0], [0, 0, 1]); for (const [i, n] of [[0, [-1, 0, 0]], [R.length - 1, [1, 0, 0]]]) for (let j = 1; j + 1 < 7; j++) m.tri(R[i][0], R[i][j], R[i][j + 1], n, kH); }, J);
        box('hull.deck', 'pine', -L * 0.4, L * 0.34, -hy * 0.6, hy * 0.6, dk - 0.0005, dk + 0.004, 0, kD, SH); if (hi) { box('hull.house', 'gloss', L * 0.12, L * 0.24, -0.02, 0.02, dk + 0.0035, dk + 0.022, 0.002, kS); box('hull.hatch', 'walnut', -L * 0.06, L * 0.02, -0.015, 0.015, dk + 0.0035, dk + 0.012, 0.0015, kW); }
        rod('mast.sprit', 'pine', [-L * 0.44, 0, dk - 0.004], [-L * 0.68, 0, dk + 0.045], 0.004, kD, { n: N(8, 4) });
        const top = H - 0.05 - dk, sail = (nm, pts, y) => { const f = pts.map(([x, z]) => [x * L, y, dk + z * top]), b = f.map(([x, , z]) => [x, y + 0.0035, z]); m.as(nm, 'fabric', () => { const w = pts.reduce((a, p, i) => { const q = pts[(i + 1) % pts.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) > 0; const F1 = w ? f : f.slice().reverse(), B1 = w ? b : b.slice().reverse(); for (let i = 1; i + 1 < F1.length; i++) { m.tri(F1[0], F1[i], F1[i + 1], [0, -1, 0], kS); m.tri(B1[0], B1[i + 1], B1[i], [0, 1, 0], kS); } F1.forEach((p, i) => { const j = (i + 1) % F1.length, d = K.sub(F1[j], p), n = K.unit([d[2], 0, -d[0]]); m.tri(p, B1[i], B1[j], n, kS); m.tri(p, B1[j], F1[j], n, kS); }); }, J); };
        for (const [i, x, h] of [[0, -0.16, 0.95], [1, 0.12, 1]]) {
          rod('mast.' + i, 'pine', [x * L, 0, dk + 0.003], [x * L, 0, dk + h * top], 0.0045, kD, { n: N(8, 4), rb: 0.003 }); const b = i ? 0.4 : 0.09;
          rod('mast.boom.' + i, 'pine', [x * L, 0, dk + 0.09 * top], [b * L, 0, dk + 0.11 * top], 0.003, kD, { n: N(6, 4) }); if (hi) rod('mast.gaff.' + i, 'pine', [x * L, 0, dk + 0.62 * top], [(b - 0.05) * L, 0, dk + 0.76 * top], 0.003, kD, { n: 6 });
          sail('sail.' + i, [[x + 0.004, 0.12], [b - 0.01, 0.135], [b - 0.055, 0.735], [x + 0.012, 0.615]], -0.003);
        }
        sail('sail.jib', [[-0.62, 0.066], [-0.2, 0.16], [-0.164, 0.82]], -0.001); if (hi) sail('sail.staysail', [[-0.45, 0.0], [-0.24, 0.1], [-0.164, 0.58]], -0.0025);
      } else if (s.kind === 'globe') {
        const r = W / 2 - 0.075, zs = H - r - 0.0125, kO = lin(s.tone === 'light' ? 0xd8c89c : 0x4a6a72), kL = lin(s.tone === 'light' ? 0x9a7a4a : 0xc8b070), zr = zs;
        for (let i = 0; i < 4; i++) { const a = (i / 4) * 2 * PI + PI / 4, R1 = r + 0.03, x = Math.cos(a) * R1, y = Math.sin(a) * R1; lathe('leg.' + i, 'walnut', [x, y, 0], Z, [[0, 0.014], [0.04, 0.024], [0.12, 0.018], [zr * 0.55, 0.026], [zr * 0.8, 0.018], [zr - 0.0195, 0.022]], N(12, 6), kW); rod('leg.stretcher.' + i, 'walnut', [x * 0.96, y * 0.96, 0.14], [x * 0.11, y * 0.11, 0.14], 0.01, kW, { n: N(8, 4) }); }
        lathe('leg.boss', 'walnut', [0, 0, 0.115], Z, [[0, 0.03], [0.025, 0.045], [0.05, 0.03]], N(14, 6), kW);
        // (the horizon ring it hangs in, flat; the brass meridian round it)
        m.as('ring', 'walnut', () => { const n = N(48, 16), a0 = hi ? r + 0.012 : r * 0.97, a1 = W / 2 - 0.002, z0 = zr - 0.02, z1 = zr, P = (R1, t, z) => [R1 * Math.cos(t), R1 * Math.sin(t), z]; for (let i = 0; i < n; i++) { const t = (i / n) * 2 * PI, u = ((i + 1) / n) * 2 * PI, h = (t + u) / 2, o = [Math.cos(h), Math.sin(h), 0]; m.quad(P(a0, t, z1), P(a1, t, z1), P(a1, u, z1), P(a0, u, z1), [0, 0, 1], kW); m.quad(P(a0, u, z0), P(a1, u, z0), P(a1, t, z0), P(a0, t, z0), [0, 0, -1], kW); m.quad(P(a1, t, z0), P(a1, u, z0), P(a1, u, z1), P(a1, t, z1), o, kW); m.quad(P(a0, u, z0), P(a0, t, z0), P(a0, t, z1), P(a0, u, z1), [-o[0], -o[1], 0], kW); } }, J);
        if (hi) m.as('ring.meridian', 'brass', () => torus(m, [0, 0, zs], [0, 1, 0], r + 0.0065, 0.0055, N(48, 16), N(8, 4), kB), J);
        const tilt = 0.41, ax = [Math.sin(tilt), 0, Math.cos(tilt)], q = N(20, 8);
        round('sphere', 'gloss', [-ax[0] * r, 0, zs - ax[2] * r], ax, Array.from({ length: q + 1 }, (_, i) => { const t = (i / q) * PI; return [r - r * Math.cos(t), Math.max(0.004, r * Math.sin(t))]; }), N(40, 14), kO);
        // (its lands, each a patch laid on the curve)
        const RS = F.rng(c.seed | 0), nr = N(5, 2); for (let k = 0; k < N(7, 0); k++) { const la = (RS() - 0.4) * 1.5, lo = k * 0.898 + RS() * 0.1, v = [Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)], [a, b] = K.basis(v), e = Array.from({ length: 12 }, () => 0.22 + 0.15 * RS()), pt = (i, j) => { const t = (j / 12) * 2 * PI, w = (e[j % 12] * i) / nr, o = K.unit([0, 1, 2].map((d) => v[d] * Math.cos(w) + (a[d] * Math.cos(t) + b[d] * Math.sin(t)) * Math.sin(w))); return [o.map((x, d) => x * (r + 0.0019) + [0, 0, zs][d]), o]; }; m.as('sphere.land.' + k, 'gloss', () => { for (let i = 0; i < nr; i++) for (let j = 0; j < 12; j++) { const A = pt(i, j), B = pt(i + 1, j), C = pt(i + 1, j + 1), E = pt(i, j + 1); m.tri(A[0], B[0], C[0], B[1], kL, A[1], B[1], C[1]); if (i) m.tri(A[0], C[0], E[0], A[1], kL, A[1], C[1], E[1]); } }, { joint: true, solid: false }); }
      } else {
        const kM = lin(c.metal), zv = H - 0.2, kI = lin(IRON);
        lathe('base', 'walnut', [0, 0, 0], Z, [[0, D * 0.36], [0.05, D * 0.36], [0.07, D * 0.3]], N(8, 8), kW, { as: { sharp: true } }); 
        // (north, south, east and west, an end to each; a ball above and below)
        const za = zv - 0.27; for (const [i, d] of [[1, 0], [0, 1], [-1, 0], [0, -1]].entries()) { const l = D / 2 - N(0.045, 0.002); rod('arm.' + i, 'iron', [d[0] * 0.008, d[1] * 0.008, za], [d[0] * l, d[1] * l, za], 0.007, kI, { n: N(8, 4) }); if (hi) lathe('arm.end.' + i, 'gloss', [d[0] * (l - 0.005), d[1] * (l - 0.005), za], [d[0], d[1], 0], [[0, 0.012], [0.014, 0.024], [0.028, 0.02], [0.05, 0.004]], 10, kM); }
        const bead = (z, r) => Array.from({ length: N(7, 3) }, (_, j, n = N(6, 2)) => { const t = 0.35 + (j / n) * (PI - 0.7); return [z - r * Math.cos(t) - 0.0695, r * Math.sin(t)]; }), zb = zv - [0.115, 0.095, 0.08][c.look] * (W / 2 - 0.01);
        round('post', 'gloss', [0, 0, 0.0695], Z, [[0, 0.05], [0.03, 0.05], [0.05, 0.016], ...bead(za - 0.075, 0.045), ...bead(za + 0.075, 0.032), [zb - 0.0695 - 0.012, 0.011]], N(16, 6), kM);
        // (the vane, beaten copper, swelling at its middle)
        const w = W / 2 - 0.01, P = (l) => l.map(([x, z]) => [x * w, 0, zv + z * w]), n = N(22, 5), look = c.look; m.as('vane', 'gloss', () => {
        if (look === 0) { sweep(P([[-0.98, 0.0], [-0.94, 0.0], [-0.8, 0.01], [-0.5, 0.01], [-0.15, 0], [0.2, -0.01], [0.5, 0.02], [0.72, 0.08], [0.88, 0.17]]), oval(0.03, 0.115, n), kM, [0.35, 0.8, 1.05, 1.1, 0.95, 0.7, 0.4, 0.22, 0.15]); for (const e of [-1, 1]) sweep(P([[0.85, 0.155 + e * 0.004], [0.92, 0.2 + e * 0.035], [0.965, 0.22 + e * 0.1], [0.975, 0.22 + e * 0.17]]), oval(0.01, 0.02, N(12, 3)), kM, [0.9, 1.2, 1, 0.4]); sweep(P([[-0.45, -0.14], [-0.38, -0.24], [-0.27, -0.31]]), oval(0.01, 0.028, N(12, 3)), kM, [1.2, 1, 0.3]); }
        else if (look === 1) { sweep(P([[-0.98, 0.0], [-0.92, 0.01], [-0.75, 0.02], [-0.45, 0.03], [-0.1, 0.02], [0.25, 0.01], [0.55, 0], [0.76, 0]]), oval(0.026, 0.095, n), kM, [0.3, 0.6, 0.95, 1.15, 1, 0.72, 0.42, 0.25]); for (const e of [-1, 1]) sweep(P([[0.72, e * 0.006], [0.85, e * 0.08], [0.97, e * 0.19]]), oval(0.009, 0.03, N(12, 3)), kM, [0.8, 1.2, 0.9]); for (const [i, x, z, d] of [[0, -0.42, 0.21, 1], [1, 0.02, 0.17, 1], [2, 0.36, 0.1, 1], [3, 0.1, -0.13, -1]]) sweep(P([[x, z], [x + 0.08, z + d * 0.09], [x + 0.2, z + d * 0.08]]), oval(0.008, 0.026, N(12, 3)), kM, [1.6, 1.2, 0.3]); }
        else { sweep(P([[0.56, 0.0], [0.5, 0.03], [0.35, 0.05], [0.1, 0.03], [-0.12, 0.03], [-0.32, 0.06], [-0.42, 0.06]]), oval(0.028, 0.075, n), kM, [0.3, 0.9, 1.1, 0.95, 1, 1, 0.4]); sweep(P([[-0.3, 0.08], [-0.48, 0.2], [-0.62, 0.33], [-0.68, 0.37]]), oval(0.02, 0.05, n), kM, [1.2, 0.95, 0.7, 0.4]); sweep(P([[-0.58, 0.39], [-0.66, 0.36], [-0.78, 0.28], [-0.88, 0.21]]), oval(0.016, 0.036, n), kM, [0.6, 1.05, 0.75, 0.5]); for (const [i, l] of [[0, [[-0.3, 0], [-0.52, -0.08], [-0.72, -0.02], [-0.86, -0.08]]], [1, [[-0.26, 0], [-0.42, -0.15], [-0.6, -0.2], [-0.62, -0.32]]], [2, [[0.46, 0.02], [0.62, -0.12], [0.72, -0.12], [0.9, -0.24]]], [3, [[0.42, 0], [0.5, -0.17], [0.64, -0.22], [0.76, -0.34]]]]) sweep(P(l), oval(0.013, 0.024, N(12, 3)), kM, [1.7, 1.1, 0.75, 0.6]); sweep(P([[0.52, 0.06], [0.7, 0.13], [0.85, 0.1], [0.97, 0.04]]), oval(0.012, 0.03, N(12, 3)), kM, [0.8, 1.2, 1, 0.3]); }
        }, J);
      }
      return { mount: 'floor', clearance: { front: 0.8, back: 0, side: 0.05 }, probes: [{ name: 'height', size: 'h', value: H, range: WK[s.kind].h }], surfaces: [] };
    },
  });

  // ---- prints to leaf through ------------------------------------------------------------------------------
  const PK = { trough: { w: [0.9, 1.3], d: [0.55, 0.62], h: [0.98, 1.1] }, chest: { w: [1.0, 1.5], d: [0.55, 0.62], h: [1.08, 1.18] }, tiers: { w: [0.9, 1.3], d: [0.62, 0.72], h: [1.2, 1.35] }, spinner: { w: [0.52, 0.6], d: [0, 0], h: [1.55, 1.7] } };
  F.family({
    id: 'printrack', name: 'Print bins', kind: 'display', budget: { l0: 15000, l1: 1100 },
    slots: { look: Object.keys(PK), finish: ['wood', 'painted'], species: Object.keys(SPECIES) },
    dims: { w: (s) => PK[s.look].w, d: (s) => (s.look === 'spinner' ? [s.w || 0.56, s.w || 0.56] : PK[s.look].d), h: (s) => PK[s.look].h },
    rules: (s) => (s.look === 'spinner' && s.finish !== undefined && s.finish !== 'wood' ? ['the spinner is iron and wood'] : []),
    styles: { antiques: { look: Object.keys(PK) }, colonial: { look: ['chest', 'trough', 'tiers'] }, harbor: { look: ['trough', 'tiers', 'spinner'], finish: ['painted', 'wood'] } },
    palette: (s, r) => ({ wood: stain(s, r), body: pick(PAINT, r), stock: Math.floor(r() * 1e9), seed: Math.floor(r() * 1e9) }),
    details: (s) => ({ trough: ['leg', 'slat', 'end', 'print'], chest: ['door', 'top', 'bin', 'print'], tiers: ['side', 'step', 'bin', 'print'], spinner: ['base', 'pole', 'pocket', 'print'] })[s.look],
    build(s, lod, m) {
      const hi = lod === 0, N = (a, b) => (hi ? a : b), T = F.kitTools(m, hi), { box, lathe, rod, tslab } = T, R = F.rng((s.colors.stock ?? s.colors.seed) | 0), W = s.w, D = s.d, H = s.h, painted = s.finish === 'painted', bm = painted ? 'gloss' : s.species, kB = lin(painted ? s.colors.body : s.colors.wood), g = (o) => (painted ? {} : o), x0 = -(Math.round(W * 5e3) + 0.3) / 1e4, x1 = -x0;
      // sheets standing in a bin, x a..b, from its front y back, feet at z, up to zt: the first shows its print
      const sheets = (id, a, b, y, dep, z, zt) => {
        const n = hi ? Math.max(2, Math.floor(dep / 0.022)) : 1;
        if (!hi) { box('print.' + id, 'paper', a + 0.012, b - 0.012, y, y + dep - 0.004, z, zt - 0.02, 0, lin(pick(PAPER, R)), SH); print(penAt(m, y), `print.${id}.`, pick(ART, R), a + 0.02, b - 0.02, zt - 0.02 - Math.min(0.24, (zt - z) * 0.8), zt - 0.026, R, false); return; }
        for (let i = 0; i < n; i++) { const yy = y + (i * (dep - 0.004)) / n, h = i ? zt - 0.03 * R() : zt - 0.02, w = (b - a) * (i ? 0.86 + 0.1 * R() : 0.94), c = (a + b) / 2 + ((b - a) * 0.97 - w) * (R() - 0.5); box(`print.${id}.${i}`, 'paper', c - w / 2, c + w / 2, yy, yy + 0.004, z, h, 0, lin(pick([...PAPER, 0x8a7a5a, 0x3e4a44], R)), SH); if (!i) print(penAt(m, yy), `print.${id}.art.`, pick(ART, R), c - w / 2 + 0.008, c + w / 2 - 0.008, z + 0.008, h - 0.008, R); }
      };
      // a row of bins across x, dividers between: its box's floor at z, its front rail to zr
      const bins = (id, a, b, y0, y1, z, zr, zt, n) => {
        const cw = (b - a) / n; box(`bin.${id}.floor`, bm, a, b, y0, y1, z, z + 0.015, 0, kB, g(AL)); box(`bin.${id}.front`, bm, a, b, y0, y0 + 0.016, z + 0.0145, zr, N(0.003, 0), kB, g(AL)); box(`bin.${id}.back`, bm, a, b, y1 - 0.016, y1, z + 0.0145, zr + 0.05, N(0.003, 0), kB, g(AL));
        for (let i = hi ? 0 : n; i <= n; i++) if (hi) { const c = i === 0 ? a : i === n ? b - 0.014 : a + i * cw - 0.007; box(`bin.${id}.side.${i}`, bm, c, c + 0.014, y0 + 0.0155, y1 - 0.0155, z + 0.0145, zr - 0.004, 0, kB, g(FR)); }
        for (let i = 0; i < n; i++) sheets(`${id}.${i}`, a + i * cw + 0.018, a + (i + 1) * cw - 0.018, y0 + 0.024, y1 - y0 - 0.05, z + 0.015, zt);
      };
      if (s.look === 'trough') {
        const z = H - 0.46, a = x0 + 0.04, b = x1 - 0.04, y = D / 2 - 0.02;
        // (two crossed legs at each end, a rail between the crossings)
        for (const [i, x] of [[0, x0], [1, x1 - 0.036]]) { for (const [j, q] of [[0, -1], [1, 1]]) tslab(`leg.${i}.${j}`, s.species, x + (j ? 0.019 : 0), x + (j ? 0.036 : 0.017), [0, -q * y, 0.024], [0, q * y, z + 0.06], 0.045, lin(s.colors.wood)); for (const [j, q] of [[0, -1], [1, 1]]) box(`leg.foot.${i}.${j}`, s.species, x - 0.002, x + 0.038, q * y - 0.03, q * y + 0.03, 0, 0.03, N(0.004, 0), lin(s.colors.wood), FR); }
        rod('leg.rail', s.species, [x0 + 0.018, 0, (z + 0.06) / 2], [x1 - 0.018, 0, (z + 0.06) / 2], 0.0205, lin(s.colors.wood), { n: N(10, 4) });
        const n = Math.max(2, Math.round((b - a) / 0.4)); bins('0', a, b, -D / 2 + 0.01, D / 2 - 0.01, z, z + 0.2, H, n);
        if (hi) for (const [i, zz] of [[0, z + 0.035], [1, z + 0.125]]) box('slat.' + i, bm, a - 0.002, b + 0.002, -D / 2, -D / 2 + 0.0105, zz, zz + 0.055, 0.003, kB, g(AL)); else box('slat.0', bm, a - 0.002, b + 0.002, -D / 2, -D / 2 + 0.0105, z + 0.035, z + 0.18, 0, kB, g(AL));
        for (const [i, x] of [[0, a - 0.0145], [1, b + 0.0005]]) box('end.' + i, bm, x, x + 0.014, -D / 2 + 0.004, D / 2 - 0.004, z - 0.005, z + 0.27, N(0.003, 0), kB, g(FR));
      } else if (s.look === 'chest') {
        const z = 0.72; box('case', bm, x0 + 0.012, x1 - 0.012, -D / 2 + 0.024, D / 2 - 0.004, 0.08, z - 0.0245, 0, kB, g(UP)); box('kick', 'plastic', x0 + 0.03, x1 - 0.03, -D / 2 + 0.06, D / 2 - 0.02, 0, 0.081, 0, lin(0x232326), SH);
        box('top', s.species, x0, x1, -D / 2, D / 2, z - 0.025, z, N(0.004, 0), lin(s.colors.wood), AL);
        const n = Math.max(2, Math.round(W / 0.5)), cw = (W - 0.03) / n; for (let i = 0; i < N(n, 1); i++) { const a = x0 + 0.018 + i * cw, b = hi ? a + cw - 0.008 : x1 - 0.018; box('door.' + i, bm, a, b, -D / 2 + 0.008, -D / 2 + 0.0245, 0.095, z - 0.035, N(0.003, 0), kB, g(UP)); if (hi) { box(`door.${i}.panel`, bm, a + 0.06, b - 0.06, -D / 2 + 0.002, -D / 2 + 0.0085, 0.16, z - 0.1, 0.0025, kB, g(UP)); T.knob(`door.${i}.knob`, i % 2 ? a + 0.03 : b - 0.03, -D / 2 + 0.008, 0.46, lin(BRASS), 0.013); } }
        bins('0', x0 + 0.03, x1 - 0.03, -D / 2 + 0.03, D / 2 - 0.03, z - 0.0005, z + 0.16, H, Math.max(2, Math.round(W / 0.42)));
      } else if (s.look === 'tiers') {
        // (three steps, each a row of small bins, between two sloping sides)
        const n = 3, dd = (D - 0.02) / n, top = H - 0.24, zs = (i) => 0.42 + ((top - 0.42) * i) / (n - 1);
        for (const [i, x] of [[0, x0], [1, x1 - 0.022]]) { const y0 = -D / 2, y1 = D / 2; m.as('side.' + i, bm, () => { const f = () => F.slab(m, { o: [0, 0, 0], u: [0, 1, 0], v: [0, 0, 1], w: [1, 0, 0] }, hi ? F.densify([[y0, 0], [y1, 0], [y1, top + 0.17], [y1 - dd, top + 0.17], [y0, 0.59]], 0.3) : [[y0, 0], [y1, 0], [y1, top + 0.17], [y1 - dd, top + 0.17], [y0, 0.59]], x, x + 0.022, 0, kB, { nE: 1, nT: 1 }); if (painted) f(); else K.wood(m, [0, 0, 1], f); }, { joint: true }); }
        for (let i = 0; i < n; i++) { const y = -D / 2 + 0.01 + i * dd, z = zs(i); if (hi || !i) box('step.' + i, bm, x0 + 0.0215, x1 - 0.0215, y + 0.002, y + 0.017, i ? zs(i - 1) + 0.05 : 0.04, z + 0.001, 0, kB, g(AL)); bins(String(i), x0 + 0.0215, x1 - 0.0215, y, y + dd - 0.002, z, z + 0.09, z + 0.235, Math.max(2, Math.round(W / 0.3))); }
        box('back', bm, x0 + 0.0215, x1 - 0.0215, D / 2 - 0.012, D / 2 - 0.0005, 0.04, top + 0.02, 0, kB, g(UP));
      } else {
        const kI = lin(IRON), r = W / 2; lathe('base', 'iron', [0, 0, 0], [0, 0, 1], [[0, r * 0.86], [0.016, r * 0.86], [0.035, 0.05]], N(28, 10), kI); rod('pole', 'iron', [0, 0, 0.034], [0, 0, H - 0.02], 0.021, kI, { n: N(12, 5) }); lathe('pole.cap', s.species, [0, 0, H - 0.03], [0, 0, 1], [[0, 0.03], [0.012, 0.036], [0.03, 0.02]], N(16, 6), lin(s.colors.wood));
        const nz = 6, hz = (H - 0.36) / nz, a = r * 0.62, pd = 0.045, pw = 0.17;
        for (const [q, dx, dy] of [[0, 0, -1], [1, 1, 0], [2, 0, 1], [3, -1, 0]]) for (let i = 0; i < N(nz, 1); i++) {
          const z = 0.3 + i * hz, zt = hi ? z + hz - 0.02 : H - 0.08, bx = (nm, mat, u0, u1, v0, v1, c, d, k) => (dx ? box(nm, mat, Math.min(dx * v0, dx * v1), Math.max(dx * v0, dx * v1), u0, u1, c, d, 0, k, SH) : box(nm, mat, u0, u1, Math.min(dy * v0, dy * v1), Math.max(dy * v0, dy * v1), c, d, 0, k, SH)), id = q + '.' + i;
          bx('pocket.' + id, 'iron', -pw / 2, pw / 2, a, a + pd, z, z + (hi ? 0.05 : 0.035), kI); bx('pocket.arm.' + id, 'iron', -0.012, 0.012, 0.0125, a + 0.001, z + 0.012, z + 0.03, kI);
          bx('print.' + id, 'paper', -pw / 2 + 0.008, pw / 2 - 0.008, a + 0.006, a + pd - 0.008, z + 0.009, zt, lin(pick(PAPER, R)));
          if (hi && !dx) print(penAt(m, dy * (a + pd - 0.008), 'paper', dy), `print.${id}.art.`, pick(ART, R), -pw / 2 + 0.014, pw / 2 - 0.014, z + 0.055, zt - 0.006, R);
          else if (hi) box(`print.${id}.face`, 'paper', Math.min(dx * (a + pd - 0.0085), dx * (a + pd - 0.0045)), Math.max(dx * (a + pd - 0.0085), dx * (a + pd - 0.0045)), -pw / 2 + 0.02, pw / 2 - 0.02, z + 0.06, zt - 0.012, 0, lin(pick([0x6a8a94, 0xb89a60, 0x8a5a44, 0x7a8a5a], R)), SH);
        }
      }
      return { mount: 'floor', clearance: { front: 0.8, back: 0, side: 0 }, probes: [{ name: 'height', size: 'h', value: H, range: PK[s.look].h }], surfaces: [] };
    },
  });

  // ---- maps, flat in their drawers --------------------------------------------------------------------------
  F.family({
    id: 'mapchest', name: 'Map chests', kind: 'storage', budget: { l0: 9000, l1: 700 },
    slots: { look: ['oak', 'painted', 'stand', 'steel'], species: Object.keys(SPECIES) },
    dims: { w: () => [0.95, 1.3], d: () => [0.7, 0.85], h: () => [0.86, 0.96] },
    rules: () => [], styles: { antiques: { look: ['oak', 'painted', 'stand', 'steel'] }, colonial: { look: ['oak', 'stand'] }, harbor: { look: ['painted', 'stand'] } },
    palette: (s, r) => ({ wood: stain(s, r), body: s.look === 'steel' ? pick([0x5a6460, 0x4a4e50, 0x8a8a7a], r) : pick(PAINT, r), stock: Math.floor(r() * 1e9), seed: Math.floor(r() * 1e9) }),
    details: () => ['top', 'drawer', 'pull', 'map'],
    build(s, lod, m) {
      const hi = lod === 0, N = (a, b) => (hi ? a : b), T = F.kitTools(m, hi), { box } = T, R = F.rng((s.colors.stock ?? s.colors.seed) | 0), x1 = (Math.round(s.w * 5e3) + 0.3) / 1e4, x0 = -x1, D = s.d, H = s.h, st = s.look === 'steel', pt = st || s.look === 'painted', bm = st ? 'powder' : pt ? 'gloss' : s.species, kB = lin(pt ? s.colors.body : s.colors.wood), g = (o) => (pt ? {} : o), y0 = -D / 2, y1 = D / 2, zb = s.look === 'stand' ? 0.34 : 0.09, zt = H - 0.026;
      if (s.look === 'stand') { for (const [x, y, i] of T.corners(x0 + 0.02, x1 - 0.075, y0 + 0.03, y1 - 0.075)) box('leg.' + i, bm, x, x + 0.055, y, y + 0.055, 0, zb + 0.001, N(0.004, 0), kB, UP); if (hi) for (const [i, y] of [[0, y0 + 0.045], [1, y1 - 0.065]]) box('leg.rail.' + i, bm, x0 + 0.074, x1 - 0.074, y, y + 0.022, 0.1, 0.14, 0.003, kB, AL); }
      else box('kick', 'plastic', x0 + 0.025, x1 - 0.025, y0 + 0.05, y1 - 0.02, 0, zb + 0.001, 0, lin(0x242426), SH);
      box('case', bm, x0 + 0.008, x1 - 0.008, y0 + 0.026, y1 - 0.004, zb, zt + 0.0005, 0, kB, g(UP));
      box('top', st ? 'powder' : s.species, x0, x1, y0, y1, zt, H, N(0.004, 0), st ? kB : lin(s.colors.wood), st ? {} : AL);
      const n = Math.round((zt - zb) / 0.088), h = (zt - zb - 0.012) / n;
      for (let i = 0; i < N(n, 1); i++) { const c = zb + 0.006 + i * h, d = hi ? c + h - 0.006 : zt - 0.012; box('drawer.' + i, bm, x0 + 0.016, x1 - 0.016, y0 + 0.01, y0 + 0.0265, c, d, N(0.003, 0), kB, g(AL)); for (const [j, x] of (hi ? [[0, x0 * 0.55], [1, x1 * 0.55]] : [])) { box(`pull.${i}.${j}`, 'brass', x - 0.04, x + 0.04, y0 - 0.006, y0 + 0.0105, c + h * 0.34, c + h * 0.6, 0.003, lin(st ? 0x9a9a94 : BRASS)); } if (hi) box(`drawer.${i}.label`, 'paper', -0.04, 0.04, y0 + 0.0065, y0 + 0.0105, c + h * 0.3, c + h * 0.68, 0, lin(0xf0e8d0), SH); }
      if (!hi) box('pull.0', 'brass', x0 * 0.55 - 0.04, x0 * 0.55 + 0.04, y0 - 0.006, y0 + 0.0105, zb + 0.3, zb + 0.33, 0, lin(BRASS));
      // a chart laid out on it, weighted, others rolled beside it
      const mw = s.w * 0.6, md = D * 0.68, mx = x0 + 0.07, my = y0 + 0.09, art = { as: (nm, mat, fn, o) => m.as(nm, mat, fn, o), tri: (a, b, c, nn, k) => m.tri([a[0], my + a[2], H + 0.0035 - a[1]], [b[0], my + b[2], H + 0.0035 - b[1]], [c[0], my + c[2], H + 0.0035 - c[1]], [0, 0, 1], k) };
      box('map', 'paper', mx, mx + mw, my, my + md, H - 0.0005, H + 0.0035, 0, lin(0xe8dcbc), SH);
      print(penAt(art, 0), 'map.art.', 'map', mx + 0.004, mx + mw - 0.004, 0.004, md - 0.004, R, hi);
      const n2 = N(3, 1); for (let i = 0; i < n2; i++) T.rod('map.roll.' + i, 'paper', [mx + mw + 0.075 + i * 0.062, y0 + 0.1, H + 0.026], [mx + mw + 0.075 + i * 0.062, y1 - 0.12 - 0.05 * R(), H + 0.026], 0.0265, lin(pick(PAPER, R)), { n: N(12, 5) });
      return { mount: 'floor', clearance: { front: 0.8, back: 0, side: 0 }, probes: [{ name: 'height', size: 'h', value: H, range: [0.86, 0.96] }], surfaces: [] };
    },
  });

  // ---- framed prints, close on a wall ------------------------------------------------------------------------
  const HANG = { maps: ['map'], ships: ['ship', 'ship', 'map'], plants: ['plant', 'bird'], mixed: ART };
  F.family({
    id: 'printwall', name: 'Framed prints on a wall', kind: 'walldecor', budget: { l0: 14000, l1: 1000 },
    slots: { look: Object.keys(HANG) }, dims: { w: () => [0.8, 2.6], d: () => [0.03, 0.03], h: () => [0.8, 1.4] },
    rules: () => [], styles: { antiques: { look: Object.keys(HANG) }, colonial: { look: ['maps', 'plants', 'mixed'] }, harbor: { look: ['ships', 'maps'] } },
    palette: (s, r) => ({ frame: pick([0xb08a3e, 0x3a2418, 0x6a4a2e, 0x1e1e20], r), stock: Math.floor(r() * 1e9), seed: Math.floor(r() * 1e9) }),
    details: () => ['frame', 'mat', 'art'],
    build(s, lod, m) {
      const hi = lod === 0, { box } = F.kitTools(m, hi), R = F.rng((s.colors.stock ?? s.colors.seed) | 0), W = s.w, H = s.h, yb = s.d / 2, yf = -yb;
      // (columns, each split in one to three; the frames fill their cells, a hand's gap between)
      const nx = Math.max(2, Math.round(W / 0.46)), ws = Array.from({ length: nx }, () => 0.8 + 0.5 * R()), sum = ws.reduce((a, b) => a + b, 0), gap = 0.05; let x = -W / 2, k = 0;
      ws.forEach((q, i) => {
        const w = (q / sum) * (W + gap) - gap, a = x, b = x + w; x = b + gap;
        const nz = Math.max(1, Math.round((H / w) * (0.75 + 0.3 * R()))), hs = Array.from({ length: Math.min(3, nz) }, () => 0.8 + 0.5 * R()), hs2 = hs.reduce((p, r) => p + r, 0); let z = 0;
        hs.forEach((e, j) => {
          const h = (e / hs2) * (H + gap) - gap, c = z, d = z + h, id = i + '.' + j; z = d + gap;
          const kF = lin(pick([s.colors.frame, s.colors.frame, 0xb08a3e, 0x2e2018], R)), t = 0.024, mt = Math.min(w, h) * 0.13;
          if (hi) { for (const [n, p] of [['b', [a, b, c, c + t]], ['t', [a, b, d - t, d]], ['l', [a, a + t, c + t - 0.0005, d - t + 0.0005]], ['r', [b - t, b, c + t - 0.0005, d - t + 0.0005]]]) box(`frame.${id}.${n}`, 'gloss', p[0], p[1], yf, yb, p[2], p[3], 0.003, kF, { as: { wall: true } }); box('mat.' + id, 'paper', a + t - 0.001, b - t + 0.001, yf + 0.012, yb - 0.001, c + t - 0.001, d - t + 0.001, 0, lin(0xf2ecdc), WS); }
          else { box('frame.' + id, 'gloss', a, b, yf + 0.004, yb, c, d, 0, kF, WS); penAt(m, yf + 0.004).flat('mat.' + id, 0.0004, a + t, b - t, c + t, d - t, lin(0xf2ecdc)); }
          print(penAt(m, hi ? yf + 0.012 : yf + 0.0035), `art.${id}.`, HANG[s.look][(k++ + Math.floor(R() * 2)) % HANG[s.look].length], a + t + mt, b - t - mt, c + t + mt, d - t - mt, R, hi);
        });
      });
      return { wall: true, mount: 'wall', clearance: { front: 0, back: 0, side: 0 }, probes: [{ name: 'height', size: 'h', value: H, range: [0.8, 1.4] }] };
    },
  });

  // ---- the half wall between dealers ---------------------------------------------------------------------------
  F.family({
    id: 'stallwall', name: 'Walls between stalls', kind: 'partition', budget: { l0: 9000, l1: 500 },
    slots: { look: ['beadboard', 'planks', 'lattice', 'pegboard'], finish: ['wood', 'painted'], species: Object.keys(SPECIES) },
    dims: { length: () => [0.9, 3.6], d: () => [0.07, 0.07], h: () => [1.5, 2.2] },
    rules: () => [], styles: { antiques: { look: ['beadboard', 'planks', 'lattice', 'pegboard'] }, colonial: { look: ['beadboard', 'planks'] }, harbor: { look: ['beadboard', 'planks', 'lattice'], finish: ['painted'] } },
    palette: (s, r) => ({ wood: stain(s, r), body: pick([0xf0ece0, 0xd8d8c8, 0x8a9a8a, 0x5a6a74], r), seed: Math.floor(r() * 1e9) }),
    details: (s) => ['post', 'cap', 'rail', { beadboard: 'bead', planks: 'plank', lattice: 'lattice', pegboard: 'peg' }[s.look]],
    build(s, lod, m) {
      const hi = lod === 0, T = F.kitTools(m, hi), { box } = T, x1 = (Math.round(s.length * 5e3) + 0.3) / 1e4, x0 = -x1, H = s.h, pt = s.finish === 'painted', bm = pt ? 'gloss' : s.species, k = lin(pt ? s.colors.body : s.colors.wood), g = (o) => (pt ? {} : o), t = 0.07, a = x0 + t, b = x1 - t, z0 = 0.1, z1 = H - 0.075, r = hi ? 0.004 : 0;
      for (const [i, x] of [[0, x0], [1, b]]) box('post.' + i, bm, x, x + t, -0.028, 0.028, 0, H - 0.0295, r, k, g(UP));
      box('cap', bm, x0, x1, -0.035, 0.035, H - 0.03, H, r, k, g(AL)); box('rail.0', bm, a - 0.001, b + 0.001, -0.022, 0.022, 0, z0 + 0.001, r, k, g(AL)); box('rail.1', bm, a - 0.001, b + 0.001, -0.022, 0.022, z1 - 0.001, H - 0.0295, 0, k, g(AL));
      if (s.look === 'lattice') {
        const step = 0.13, lw = 0.028; const nx = Math.round((b - a) / step), nz = Math.round((z1 - z0) / step);
        if (!hi) { for (const [i, x] of Array.from({ length: Math.max(2, Math.round(nx / 3)) }, (_, i, n = Math.max(2, Math.round(nx / 3))) => [i, a + ((b - a) * (i + 0.5)) / n])) box('lattice.v.' + i, bm, x - 0.03, x + 0.03, -0.008, 0.008, z0, z1, 0, k, g(UP)); for (let i = 1; i < 5; i++) { const z = z0 + ((z1 - z0) * i) / 5; box('lattice.h.' + i, bm, a, b, -0.0065, 0.0065, z - 0.03, z + 0.03, 0, k, g(AL)); } }
        else { for (let i = 1; i < nx; i++) { const x = a + ((b - a) * i) / nx; box('lattice.v.' + i, bm, x - lw / 2, x + lw / 2, -0.012, -0.0005, z0, z1, 0, k, g(UP)); } for (let i = 1; i < nz; i++) { const z = z0 + ((z1 - z0) * i) / nz; box('lattice.h.' + i, bm, a, b, 0.0005, 0.012, z - lw / 2, z + lw / 2, 0, k, g(AL)); } }
      } else if (s.look === 'pegboard') {
        box('peg.sheet', 'gloss', a - 0.001, b + 0.001, -0.008, 0.008, z0, z1, 0, lin(pt ? s.colors.body : 0xb08a5c), SH);
        if (hi) { const st = 0.1, nx = Math.floor((b - a - 0.06) / st), nz = Math.floor((z1 - z0 - 0.06) / st), ax = (a + b) / 2 - (nx * st) / 2, az = (z0 + z1) / 2 - (nz * st) / 2; for (const sg of [-1, 1]) m.as('peg.hole.' + (sg < 0 ? 0 : 1), 'plastic', () => { const kH = lin(0x3a2e24), q = 0.0045; for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const x = ax + i * st, z = az + j * st, y = sg * 0.0084; const P = [[x - q, y, z - q], [x + q, y, z - q], [x + q, y, z + q], [x - q, y, z + q]]; m.quad(...(sg < 0 ? P : P.reverse()), [0, sg, 0], kH); } }, { joint: true, sharp: true, solid: false }); }
      } else {
        const wd = s.look === 'planks' ? 0.14 : 0.09, n = hi ? Math.round((b - a) / wd) : 1, w = (b - a) / n, nm = s.look === 'planks' ? 'plank.' : 'bead.';
        for (let i = 0; i < n; i++) { const p = a + i * w; box(nm + i, bm, p + (i ? 0.0015 : -0.001), p + w - (i < n - 1 ? 0.0015 : -0.001), -0.011, 0.011, z0, z1, 0, k, g(UP)); if (hi && s.look === 'beadboard' && i) box(nm + 'joint.' + i, bm, p - 0.0045, p + 0.0045, -0.014, 0.014, z0 - 0.002, z1 + 0.002, 0, k, g(UP)); }
      }
      return { mount: 'floor', clearance: { front: 0, back: 0, side: 0 }, probes: [{ name: 'height', size: 'h', value: H, range: [1.5, 2.2] }], surfaces: [] };
    },
  });

  // ---- the bench old things are mended on -----------------------------------------------------------------------
  F.family({
    id: 'repairbench', name: 'Repair benches', kind: 'table', budget: { l0: 14000, l1: 900 },
    slots: { look: ['trestle', 'cabinet', 'drawers', 'steel'], species: ['oak', 'maple', 'pine'] },
    dims: { w: () => [1.3, 2.2], d: () => [0.65, 0.78], h: () => [0.86, 0.94] },
    rules: () => [], styles: { antiques: { look: ['trestle', 'cabinet', 'drawers', 'steel'] } },
    palette: (s, r) => ({ wood: stain(s, r), body: pick([0x5f7a70, 0x4a5a64, 0x8a8a78, 0x7a3a2e], r), seed: Math.floor(r() * 1e9) }),
    details: () => ['top', 'leg', 'vise', 'tool', 'pot'],
    build(s, lod, m) {
      const hi = lod === 0, N = (a, b) => (hi ? a : b), T = F.kitTools(m, hi), { box, lathe, rod } = T, R = F.rng(s.colors.seed | 0), x1 = (Math.round(s.w * 5e3) + 0.3) / 1e4, x0 = -x1, D = s.d, H = s.h, y0 = -D / 2 + 0.06, y1 = D / 2, zt = H - 0.055, st = s.look === 'steel', bm = st ? 'powder' : s.species, kB = lin(st ? 0x3a3e42 : s.colors.wood), g = (o) => (st ? {} : o), kW = lin(s.colors.wood), kI = lin(0x4a4c50), Z = [0, 0, 1];
      box('top', s.species, x0, x1, y0, y1, zt, H, N(0.005, 0), kW, AL);
      for (const [x, y, i] of T.corners(x0 + 0.05, x1 - 0.12, y0 + 0.04, y1 - 0.11)) box('leg.' + i, bm, x, x + 0.07, y, y + 0.07, 0, zt + 0.001, N(0.004, 0), kB, g(UP));
      const a = x0 + 0.12, b = x1 - 0.12;
      for (const [i, y] of [[0, y0 + 0.055], [1, y1 - 0.085]]) { if (hi) box('leg.rail.' + i, bm, a - 0.001, b + 0.001, y, y + 0.03, zt - 0.09, zt + 0.0005, 0, kB, g(AL)); }
      box('shelf', s.species, a - 0.012, b + 0.012, y0 + 0.056, y1 - 0.056, 0.16, 0.185, 0, kW, AL);
      if (s.look === 'cabinet' || s.look === 'drawers') { const w = s.look === 'cabinet' ? (b - a) * 0.98 : 0.46, p = b - w; box('case', 'gloss', p, b - 0.002, y0 + 0.062, y1 - 0.062, 0.1845, zt - 0.0895, 0, lin(s.colors.body), SH); if (hi) { if (s.look === 'drawers') for (let i = 0; i < 4; i++) { const h = (zt - 0.29) / 4, c = 0.19 + i * h; box('drawer.' + i, 'gloss', p + 0.008, b - 0.01, y0 + 0.046, y0 + 0.0625, c, c + h - 0.008, 0.003, lin(s.colors.body)); T.knob(`drawer.${i}.knob`, (p + b) / 2, y0 + 0.046, c + h / 2, lin(IRON), 0.013); } else { const n = Math.max(2, Math.round(w / 0.5)); for (let i = 0; i < n; i++) { const u = p + (i * w) / n; box('door.' + i, 'gloss', u + 0.006, u + w / n - 0.008, y0 + 0.046, y0 + 0.0625, 0.195, zt - 0.1, 0.003, lin(s.colors.body)); T.knob(`door.${i}.knob`, i % 2 ? u + 0.04 : u + w / n - 0.04, y0 + 0.046, zt - 0.2, lin(IRON), 0.013); } } } }
      else for (let i = 0; i < N(3, 1); i++) { const w = 0.26, c = a + 0.06 + i * 0.36; if (c + w > b) break; box('tool.crate.' + i, 'pine', c, c + w, y0 + 0.12, y1 - 0.12, 0.1845, 0.36 + 0.05 * R(), N(0.004, 0), lin(pick([0xa88858, 0x8a6a44, 0x6a5a48], R)), AL); }
      // the vise at one end, its jaws out past the edge
      const v = x0 + 0.24; box('vise', 'iron', v - 0.06, v + 0.06, y0 - 0.0005, y0 + 0.14, H - 0.0005, H + 0.09, N(0.006, 0), lin(0x3a5a6a)); box('vise.jaw', 'iron', v - 0.075, v + 0.075, y0 - 0.045, y0 - 0.015, H - 0.03, H + 0.105, N(0.005, 0), lin(0x3a5a6a)); rod('vise.screw', 'iron', [v, y0 - 0.0445, H + 0.03], [v, y0 + 0.002, H + 0.03], 0.0205, kI, { n: N(10, 4) }); if (hi) rod('vise.bar', 'chrome', [v - 0.08, y0 - 0.052, H + 0.03], [v + 0.08, y0 - 0.052, H + 0.03], 0.006, lin(0xb0b2b4), { n: 8 });
      // glue pots and varnish, brushes in a jar, a chair back in for mending, a lamp
      for (let i = 0; i < N(4, 1); i++) { const h = 0.09 + 0.07 * R(), x = x1 - 0.12 - i * 0.12; lathe('pot.' + i, i % 2 ? 'gloss' : 'powder', [x, y1 - 0.1, H - 0.0005], Z, [[0, 0.04], [h * 0.8, 0.04], [h, 0.034]], N(16, 6), lin(pick([0x8a3a2a, 0xc8a860, 0x4a5a4a, 0xe0d8c4, 0x3a4a5a], R))); }
      if (!hi) lathe('tool.jar', 'china', [x1 - 0.14, y0 + 0.2, H - 0.0005], Z, [[0, 0.045], [0.24, 0.045]], 6, lin(0xd8d0bc));
      if (hi) {
        const j = x1 - 0.14, y = y0 + 0.2; lathe('tool.jar', 'china', [j, y, H - 0.0005], Z, [[0, 0.04], [0.11, 0.045]], 16, lin(0xd8d0bc)); for (let i = 0; i < 4; i++) { const t = i * 1.6 + 0.4, c = Math.cos(t), q = Math.sin(t); rod('tool.brush.' + i, 'pine', [j + c * 0.012, y + q * 0.012, H + 0.098], [j + c * 0.05, y + q * 0.05, H + 0.24], 0.0055, lin(pick([0xb88a50, 0x8a3a2a, 0x3a5a4a], R)), { n: 6 }); }
        box('tool.hammer.head', 'iron', x0 + 0.42, x0 + 0.52, y0 + 0.12, y0 + 0.146, H - 0.0005, H + 0.026, 0.003, kI); box('tool.hammer', 'oak', x0 + 0.46, x0 + 0.48, y0 + 0.1455, y0 + 0.4, H - 0.0005, H + 0.018, 0.004, lin(0xb88a50), FR);
        // (a small drawer of some chest, out for its new joints)
        const da = -0.02, db = da + 0.34, dy = y0 + 0.13, de = dy + 0.28; box('work.floor', 'pine', da + 0.004, db - 0.004, dy + 0.004, de - 0.004, H + 0.002, H + 0.012, 0, lin(0xc8a070), AL); for (const [i, q] of [[0, [da, db, dy, dy + 0.018]], [1, [da, db, de - 0.014, de]], [2, [da, da + 0.012, dy + 0.0175, de - 0.0135]], [3, [db - 0.012, db, dy + 0.0175, de - 0.0135]]]) box('work.side.' + i, i ? 'pine' : 'walnut', q[0], q[1], q[2], q[3], H + 0.0005, H + (i ? 0.1 : 0.115), 0, lin(i ? 0xc8a070 : 0x5a3420), i < 2 ? AL : FR);
      }
      return { mount: 'floor', clearance: { front: 0.9, back: 0, side: 0 }, probes: [], surfaces: [] };
    },
  });
})();
