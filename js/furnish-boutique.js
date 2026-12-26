// A clothing shop's own fixtures. `hangrack`: clothes on a rail standing free on the floor. Looks: pipe,
// brass, aframe, round, cross, double. `hangwall`: clothes along a wall. Looks: alcove, piperail, brassrail,
// pegs, double. `fittingstall`: a booth to try things on in, its back to the wall. Looks: curtain, louver,
// barn, frame. The clothes have sleeves, collars and hems, and hang from hooks on the rail; `goods` says
// what they are (womens, mens, tees, rain).
// Front toward -y, back at +y. Loads after js/furnish-shopfit.js (whose shoes and folded things it uses).
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB, F = MB.furnish, K = MB.meshkit, { lin, torus } = K, { pick } = F, PI = Math.PI, Z = [0, 0, 1], X = [1, 0, 0], Y = [0, 1, 0];
  const AL = { grain: [1, 0, 0] }, UP = { grain: [0, 0, 1] }, SJ = { as: { sharp: true, joint: true } }, JT = { as: { joint: true } }, WJ = { as: { sharp: true, joint: true, wall: true } };
  const SPECIES = { oak: ['natural', 'whiteoak', 'honey'], walnut: ['walnut', 'espresso'], maple: ['maple'], pine: ['natural', 'honey'] };
  const stain = (s, r) => F.STAIN[pick(SPECIES[s.species] || ['natural'], r)];
  const PAINT = [0xf2eee4, 0x9ab4bc, 0x7d9187, 0xe4d8c4, 0x3a5060, 0xd8b8a8], IRON = 0x26272a, BRASS = 0xc09a4a;
  const half = (w) => (Math.round(w * 5e3) + 0.3) / 1e4;
  const LINE = {
    womens: { k: [0xf0e8dc, 0xd8a898, 0x8aa8b4, 0x2e3e58, 0xc86a58, 0x9aa88a, 0xe0c080, 0x2a2a2e, 0xb8a8c4], of: ['dress', 'dress', 'blouse', 'cardigan', 'skirt', 'blouse'] },
    mens: { k: [0x2e3e58, 0xe8e4da, 0x5a6a54, 0x7a5a40, 0x3a3a3e, 0x8aa0b4, 0x8a3a34, 0xc0ae90], of: ['shirt', 'jacket', 'trousers', 'shirt', 'sweater'] },
    tees: { k: [0xf0ece4, 0x2e4a66, 0xc85a4a, 0x7fb0bc, 0xe0b850, 0x4a5a50, 0x3a3a3e], of: ['stripe', 'tee', 'sweater', 'stripe', 'tee'] },
    rain: { k: [0xe8b818, 0x24405a, 0x2e5a4a, 0xe8b818, 0xb83a34, 0x6a7a80], of: ['slicker', 'slicker', 'jacket', 'slicker'] },
    dance: { k: [0xe8b0bc, 0x1e1e22, 0xf0ece4, 0x8a6aa8, 0x5a8ab0, 0xb03a52, 0xe8b0bc], of: ['tutu', 'leotard', 'leotard', 'tutu', 'leotard', 'skirt'] },
    gi: { k: [0xf4f2ec, 0xf4f2ec, 0x1e2a4a, 0xf4f2ec, 0x1e1e22], of: ['gi', 'gi', 'trousers', 'gi'] },
  };
  const CUT = { // length, hem half width, sleeve: s short, l long, n none
    dress: [0.98, 0.25, 'n'], blouse: [0.62, 0.19, 'l'], cardigan: [0.66, 0.2, 'l'], skirt: [0.6, 0.2, 'x'], shirt: [0.74, 0.19, 'l'], jacket: [0.76, 0.205, 'l'], trousers: [0.62, 0.11, 'x'], sweater: [0.62, 0.19, 'l'], stripe: [0.64, 0.19, 'l'], tee: [0.64, 0.185, 's'], slicker: [0.86, 0.22, 'l'], leotard: [0.6, 0.1, 'n'], tutu: [0.6, 0.27, 'n'], gi: [0.8, 0.22, 'l'],
  };
  // one garment on its hanger, hanging from the middle of a rail of radius rr at `at`: u across the body,
  // n the way it faces
  const garment = (m, name, at, u, n, cut, k, k2, rr, e = 1) => {
    const [L0, hw, sl] = CUT[cut], L = L0 * e, sharp = { joint: true, sharp: true }, P = (a, b, c) => [at[0] + u[0] * a + n[0] * c, at[1] + u[1] * a + n[1] * c, at[2] + b];
    const plate = (mat, pts, t0, t1, kk) => m.as(name, mat, () => F.slab(m, { o: at, u, v: Z, w: n }, pts, t0, t1, 0, kk, { nE: 1, nT: 1 }), sharp);
    const kH = lin(0xb0885a), dark = k.map((v) => v * 0.72);
    m.as(name, 'chrome', () => torus(m, [at[0], at[1], at[2] - 0.0062], n, rr + 0.0075, 0.0034, 12, 4, lin(0xb4b8bc)), sharp);
    m.as(name, 'chrome', () => K.tube(m, P(0, -rr - 0.0125, 0), P(0, -0.07, 0), 0.0028, 5, lin(0xb4b8bc)), sharp);
    if (sl === 'x') {
      plate('beech', [[-0.17, -0.068], [0.17, -0.068], [0.17, -0.056], [-0.17, -0.056]], -0.006, 0.006, kH);
      const w = cut === 'trousers' ? 0.105 : 0.14; plate('fabric', [[-w, -0.066], [-hw, -L], [hw, -L], [w, -0.066]], -0.017, 0.017, k); plate('fabric', [[-w - 0.002, -0.092], [w + 0.002, -0.092], [w, -0.064], [-w, -0.064]], -0.0185, 0.0185, dark);
      if (cut === 'trousers') plate('fabric', [[-0.004, -L + 0.004], [0.004, -L + 0.004], [0.004, -0.12], [-0.004, -0.12]], -0.018, 0.018, dark); return;
    }
    // (a dancer's: a close body cut high at the leg, straps to the hanger; a tutu's skirt stands out round it)
    if (cut === 'leotard' || cut === 'tutu') {
      const e2 = e; for (const s of [-1, 1]) { const q = [[0.075, -0.17], [0.105, -0.17], [0.09, -0.055], [0.07, -0.055]].map(([a, b]) => [a * s, b]); plate('fabric', s > 0 ? q : q.reverse(), -0.006, 0.006, dark); }
      plate('beech', [[-0.17, -0.068], [0.17, -0.068], [0.17, -0.056], [-0.17, -0.056]], -0.0075, 0.0075, kH);
      plate('fabric', [[-0.125, -0.165], [-0.095, -0.36 * e2], [-0.12, -0.46 * e2], [0.12, -0.46 * e2], [0.095, -0.36 * e2], [0.125, -0.165]], -0.014, 0.014, k); plate('fabric', [[-0.1195, -0.4595 * e2], [-0.03, -L], [0.03, -L], [0.1195, -0.4595 * e2]], -0.0135, 0.0135, k);
      if (cut === 'tutu') { const lt = k.map((v) => Math.min(1, v * 1.25 + 0.05)); plate('voile', [[-0.11, -0.38 * e2], [-0.265, -0.45 * e2], [-0.27, -0.485 * e2], [0.27, -0.485 * e2], [0.265, -0.45 * e2], [0.11, -0.38 * e2]], -0.0195, 0.0195, lt); plate('voile', [[-0.24, -0.486 * e2], [-0.225, -0.525 * e2], [0.225, -0.525 * e2], [0.24, -0.486 * e2]], -0.0175, 0.0175, k); } return;
    }
    const t = cut === 'jacket' || cut === 'slicker' || cut === 'sweater' ? 0.024 : 0.017, mat = cut === 'slicker' ? 'vinyl' : 'fabric', sw = 0.195;
    plate(mat, [[-0.055, -0.06], [-sw, -0.105], [-hw, -L], [hw, -L], [sw, -0.105], [0.055, -0.06]], -t, t, k);
    if (sl !== 'n') for (const s of [-1, 1]) { const q = (sl === 'l' ? [[0.15, -0.092], [0.182, -0.56 * e], [0.238, -0.55 * e], [0.198, -0.106]] : [[0.15, -0.092], [0.165, -0.24], [0.255, -0.225], [0.198, -0.106]]).map(([a, b]) => [a * s, b]); plate(mat, s > 0 ? q : q.reverse(), -t * 0.62, t * 0.62, k.map((v) => v * 0.88)); }
    // (the neck: a dark opening, and what the cut has: collar, hood, buttons, stripes)
    plate('fabric', cut === 'dress' ? [[-0.05, -0.062], [0, -0.13], [0.05, -0.062]] : [[-0.045, -0.061], [-0.03, -0.092], [0.03, -0.092], [0.045, -0.061]], -t - 0.0006, t + 0.0006, k.map((v) => v * 0.4));
    if (cut === 'shirt' || cut === 'jacket' || cut === 'blouse') for (const s of [-1, 1]) { const q = [[0.004, -0.13], [0.062, -0.096], [0.052, -0.056], [0.034, -0.056]].map(([a, b]) => [a * s, b]); plate(mat, s > 0 ? q : q.reverse(), -t - 0.004, t + 0.004, k2 && cut !== 'jacket' ? k.map((v) => Math.min(1, v * 1.15)) : dark); }
    // (a training jacket: crossed at the front, a belt round it)
    if (cut === 'gi') { const dk = k.map((v) => v * 0.8); for (const s of [-1, 1]) { const q = [[0.05 * s, -0.058], [0.085 * s, -0.062], [-0.06 * s, -0.44], [-0.095 * s, -0.43]]; plate(mat, s > 0 ? q.reverse() : q, -t - 0.002 - (s > 0 ? 0.0014 : 0), -t + 0.003, dk); } plate(mat, [[-0.2125, -0.5], [0.2125, -0.5], [0.2115, -0.455], [-0.2115, -0.455]], -t - 0.0048, t + 0.0035, k2); }
    if (cut === 'slicker') plate(mat, [[-0.1, -0.1], [-0.07, -0.21], [0.07, -0.21], [0.1, -0.1], [0.06, -0.052], [-0.06, -0.052]], -t - 0.014, -t + 0.004, k.map((v) => v * 0.88));
    if (cut === 'stripe') for (let i = 0; i < 6; i++) { const b = -0.17 - i * 0.075, w = sw + ((hw - sw) * (-b - 0.105)) / (L - 0.105) + 0.0007; plate('fabric', [[-w, b - 0.022], [w, b - 0.022], [w, b], [-w, b]], -t - 0.0008, t + 0.0008, k2); }
    if (cut === 'dress') plate('fabric', [[-0.2215, -0.45], [0.2215, -0.45], [0.2185, -0.42], [-0.2185, -0.42]], -t - 0.0012, t + 0.0012, k2);
    if (cut === 'shirt' || cut === 'jacket' || cut === 'cardigan' || cut === 'slicker') { plate(mat, [[-0.007, -L + 0.003], [0.007, -L + 0.003], [0.007, -0.12], [-0.007, -0.12]], t - 0.007, t + 0.0012, dark); for (let i = 0; i < 4; i++) m.as(name, 'gloss', () => K.rbox(m, P(0.0, -0.2 - i * 0.13 * e, t + 0.001), u, 0.007, n, 0.0025, Z, 0.007, 0, cut === 'slicker' ? lin(0x2a2018) : k2), sharp); }
  };
  // clothes along a rail from a to b (both on the rail's middle, level), as groups of a size run each;
  // drop: the longest that may hang there
  const hung = (m, hi, R, name, goods, a, b, rr, drop, o = {}) => {
    const T = F.kitTools(m, hi), S = LINE[goods], d = K.sub(b, a), L = Math.hypot(...d), n = d.map((v) => v / L), u = K.cross(Z, n), list = S.of.filter((c) => CUT[c][0] <= drop); let x = 0.02 + 0.03 * R(), g = 0;
    while (x < L - 0.05) {
      const cut = pick(list, R), k = lin(pick(S.k, R)), k2 = lin(pick([0x2e3e58, 0xf4f0e8, 0xc85a4a, 0x2a2a2e], R)), st = cut === 'jacket' || cut === 'slicker' ? 0.062 : 0.046, q = Math.min(3 + Math.floor(R() * 4), Math.floor((L - 0.03 - x) / st)), e = 0.96 + 0.04 * R(), J = Array.from({ length: 8 }, () => R()); if (q < 1) break;
      if (hi) for (let i = 0; i < q; i++) { const w = x + i * st + 0.02; const j = (J[i] - 0.5) * 0.09, uu = K.unit(K.add(u, n.map((v) => v * j))), nn = K.cross(uu, Z); garment(m, `${name}.${g}`, [a[0] + n[0] * w, a[1] + n[1] * w, a[2]], uu, nn.map((v) => -v), cut, i % 3 === 2 ? k.map((v) => v * 0.88) : k, k2, rr, e); }
      else { const ln = CUT[cut][0] * e, w = x + (q * st) / 2, h = (cut === 'tutu' ? 0.262 : CUT[cut][2] === 'x' || cut === 'leotard' ? 0.17 : 0.236); m.as(`${name}.${g}`, 'fabric', () => K.rbox(m, [a[0] + n[0] * w, a[1] + n[1] * w, a[2] - (ln - rr + 0.001) / 2 - rr + 0.001], n, Math.max(0.012, (q * st) / 2 - 0.004), u, h, Z, (ln - rr + 0.001) / 2, 0, k), { joint: true, sharp: true }); }
      x += q * st + 0.045 + 0.05 * R(); g++;
    }
    void o; void T;
  };
  const palette = (s, r) => ({ wood: stain(s, r), body: pick(PAINT, r), cloth: pick([0xe8e0d0, 0x5a6a78, 0xb87a68, 0x7d8a74, 0x3a3e4a, 0xd8c4a8], r), stock: Math.floor(r() * 1e9), seed: Math.floor(r() * 1e9) });
  const rngOf = (s) => F.rng((s.colors.stock ?? s.colors.seed) | 0);
  const GOODS = Object.keys(LINE);

  // ---- rails standing on the floor ---------------------------------------------------------------------------
  const RACKS = ['pipe', 'brass', 'aframe', 'round', 'cross', 'double'], ALL = (s) => s.look === 'round' || s.look === 'cross';
  F.family({
    id: 'hangrack', name: 'Clothes rails', kind: 'shelving', budget: { l0: 40000, l1: 2200 },
    slots: { look: RACKS, goods: GOODS, metal: ['black', 'brass', 'white'], species: Object.keys(SPECIES) },
    dims: { w: (s) => (s.look === 'round' ? [1.1, 1.25] : s.look === 'cross' ? [1.05, 1.2] : [1.0, 1.6]), d: (s) => (ALL(s) ? (s.w ? [s.w, s.w] : [1.0, 1.15]) : [0.54, 0.6]), h: (s) => (s.look === 'double' ? [1.75, 1.9] : [1.4, 1.55]) },
    rules: () => [], styles: { shop: { look: RACKS }, coastal: { look: ['aframe', 'pipe', 'round'], metal: ['white', 'black'] }, modern: { look: ['pipe', 'brass', 'cross', 'double'], metal: ['black', 'brass'] } },
    palette, details: (s) => ({ pipe: ['post', 'rail', 'shelf'], brass: ['post', 'rail', 'foot'], aframe: ['leg', 'rail', 'shelf'], round: ['base', 'post', 'rail'], cross: ['base', 'post', 'rail'], double: ['post', 'rail', 'foot'] })[s.look].concat('clothes'),
    build(s, lod, m) {
      const hi = lod === 0, N = (a, b) => (hi ? a : b), R = rngOf(s), Q = F.shopGoods(m, hi, R), { box, lathe, rod } = Q.T, x1 = half(s.w), x0 = -x1, D = s.d, H = s.h, mm = { black: 'iron', brass: 'brass', white: 'powder' }[s.metal], kM = lin({ black: IRON, brass: BRASS, white: 0xf0eee8 }[s.metal]), kW = lin(s.colors.wood), rr = 0.0125, dim = 0.62;
      if (s.look === 'pipe') {
        const zr = H - 0.02; for (const [i, x] of [[0, x0 + 0.05], [1, x1 - 0.05]]) { for (const [j, y] of [[0, -D / 2 + 0.05], [1, D / 2 - 0.05]]) { rod(`post.${i}.${j}`, mm, [x, y, 0], [x, y, zr], rr, kM, { n: N(10, 4) }); if (hi) lathe(`post.${i}.${j}`, mm, [x, y, 0], Z, [[0, 0.032], [0.008, 0.032], [0.011, 0.02], [0.024, 0.02]], 14, kM); } rod('rail.end.' + i, mm, [x, -D / 2 + 0.037, zr], [x, D / 2 - 0.037, zr], rr + 0.002, kM, { n: N(10, 4) }); }
        rod('rail', mm, [x0 + 0.05, 0, zr], [x1 - 0.05, 0, zr], rr, kM, { n: N(10, 4) }); box('shelf', s.species, x0, x1, -D / 2 + 0.02, D / 2 - 0.02, 0.16, 0.19, N(0.004, 0), kW, AL);
        hung(m, hi, R, 'clothes', s.goods, [x0 + 0.08, 0, zr], [x1 - 0.08, 0, zr], rr, H - 0.55); Q.lay('goods', 'shoes', x0 + 0.1, x1 - 0.1, -D / 2 + 0.04, -D / 2 + 0.3, 0.19, 0.32);
      } else if (s.look === 'brass') {
        for (const [i, x] of [[0, x0 + 0.04], [1, x1 - 0.04]]) { rod('post.' + i, mm, [x, 0, 0.0195], [x, 0, hi ? H - 0.034 : H], 0.0145, kM, { n: N(12, 4) }); if (hi) lathe('post.' + i, mm, [x, 0, H - 0.038], Z, [[0, 0.02], [0.012, 0.024], [0.03, 0.016], [0.038, 0.004]], 12, kM); box('foot.' + i, mm, x - 0.018, x + 0.018, -D / 2, D / 2, 0, 0.02, N(0.004, 0), kM); }
        const zr = H - 0.06; rod('rail', mm, [x0 + 0.04, 0, zr], [x1 - 0.04, 0, zr], rr, kM, { n: N(10, 4) }); rod('rail.low', mm, [x0 + 0.04, 0, 0.12], [x1 - 0.04, 0, 0.12], 0.01, kM, { n: N(8, 4) }); hung(m, hi, R, 'clothes', s.goods, [x0 + 0.08, 0, zr], [x1 - 0.08, 0, zr], rr, H - 0.24);
      } else if (s.look === 'aframe') {
        const zr = H - 0.1, beam = (nm, a, b) => { const d = K.sub(b, a), L = Math.hypot(...d), u = d.map((v) => v / L); m.as(nm, s.species, () => K.wood(m, u, () => K.rbox(m, K.scl(K.add(a, b), 0.5), u, L / 2, X, 0.0155, K.unit(K.cross(u, X)), 0.021, 0, kW)), { joint: true, sharp: true }); };
        for (const [i, x] of [[0, x0 + 0.05], [1, x1 - 0.05]]) for (const sg of [-1, 1]) { beam(`leg.${i}`, [x + sg * 0.0162, sg * (D / 2 - 0.04), 0.012], [x + sg * 0.0162, -sg * 0.045, H - 0.012]); box(`leg.${i}`, s.species, x + sg * 0.0162 - 0.017, x + sg * 0.0162 + 0.017, sg * (D / 2 - 0.04) - 0.0305, sg * (D / 2 - 0.04) + 0.0305, 0, 0.018, 0, kW, SJ); }
        rod('rail', s.species, [x0 + 0.02, 0, zr], [x1 - 0.02, 0, zr], 0.0155, kW, { n: N(10, 4) }); box('shelf', s.species, x0 + 0.04, x1 - 0.04, -D * 0.33, D * 0.33, 0.22, 0.242, N(0.003, 0), kW, AL);
        hung(m, hi, R, 'clothes', s.goods, [x0 + 0.1, 0, zr], [x1 - 0.1, 0, zr], 0.0155, H - 0.62); Q.lay('goods', 'shoes', x0 + 0.11, x1 - 0.11, -D * 0.32, D * 0.1, 0.242, 0.38);
      } else if (s.look === 'double') {
        for (const [i, x] of [[0, x0 + 0.03], [1, x1 - 0.03]]) { box('post.' + i, s.species, x - 0.022, x + 0.022, -0.03, 0.03, 0.0245, H, N(0.004, 0), kW, UP); box('foot.' + i, s.species, x - 0.025, x + 0.025, -D / 2, D / 2, 0, 0.025, N(0.004, 0), kW, { grain: Y }); }
        for (const [i, z] of [[0, H - 0.05], [1, H * 0.5 - 0.02]]) { rod('rail.' + i, mm, [x0 + 0.044, 0, z], [x1 - 0.044, 0, z], rr, kM, { n: N(10, 4) }); hung(m, hi, R, 'clothes.' + i, s.goods, [x0 + 0.08, 0, z], [x1 - 0.08, 0, z], rr, H * 0.5 - 0.09); }
      } else {
        const rd = s.look === 'round', W = s.w / 2, rg = W - 0.265 * 0.96; lathe('base', mm, [0, 0, 0], Z, [[0, 0.24], [0.018, 0.24], [0.03, 0.1], [0.04, 0.03]], N(26, 10), kM); rod('post', mm, [0, 0, 0.0395], [0, 0, H - 0.02], 0.02, kM, { n: N(12, 5) }); lathe('post.cap', mm, [0, 0, H - 0.0205], Z, [[0, 0.026], [0.0205, 0.018]], N(12, 5), kM);
        if (rd) {
          const zr = H - 0.06, ne = 30, L = LINE[s.goods]; m.as('rail', mm, () => torus(m, [0, 0, zr], Z, rg, rr, N(40, 12), N(8, 4), kM), JT.as); for (let i = 0; i < 4; i++) { const t = i * PI / 2 + 0.1; rod('rail.arm.' + i, mm, [Math.cos(t) * 0.012, Math.sin(t) * 0.012, zr], [Math.cos(t) * (rg - 0.002), Math.sin(t) * (rg - 0.002), zr], 0.009, kM, { n: N(8, 4) }); }
          const wide = []; let i = 0, g = 0; while (i < ne) { const q = Math.min(ne - i, 4 + Math.floor(R() * 4)), cut = pick(L.of.filter((c) => CUT[c][0] < H - 0.35 && CUT[c][2] !== 'x' && c !== 'tutu'), R), k = lin(pick(L.k, R)), k2 = lin(pick([0x2e3e58, 0xf4f0e8, 0xc85a4a], R)), e = 0.96 + 0.04 * R(); for (let j = 0; j < q; j++, i++) { const t = ((i + 0.5) / ne) * 2 * PI, u = [Math.cos(t), Math.sin(t), 0], at = [u[0] * rg, u[1] * rg, zr]; wide[i] = cut === 'tutu' ? 0.262 : cut === 'leotard' ? 0.17 : 0.236; if (hi) garment(m, 'clothes', at, u, [-u[1], u[0], 0], cut, j % 3 === 2 ? k.map((v) => v * 0.88) : k, k2, rr, e); else if (j === 0 || i === ne - 1) { const ln = CUT[cut][0] * e, h = (cut === 'tutu' ? 0.262 : CUT[cut][2] === 'x' || cut === 'leotard' ? 0.17 : 0.236); m.as('clothes', 'fabric', () => K.rbox(m, [at[0], at[1], zr - ln / 2], u, h, [-u[1], u[0], 0], 0.09, Z, ln / 2, 0, k), { joint: true, sharp: true }); } } g++; }
          if (!hi) for (let q = 0; q < 4; q++) { const t = q * PI / 2, u = [Math.cos(t), Math.sin(t), 0]; m.as('clothes', 'fabric', () => K.rbox(m, [u[0] * rg, u[1] * rg, zr - 0.3], u, Math.max(wide[Math.floor(q * 7.5) % ne], wide[(Math.ceil(q * 7.5) + ne - 1) % ne]), [-u[1], u[0], 0], 0.05, Z, 0.301, 0, lin(L.k[q])), { joint: true, sharp: true }); }
        } else for (let i = 0; i < 4; i++) { const t = i * PI / 2, u = [Math.cos(t), Math.sin(t), 0], zr = H - 0.08 - (i % 2) * 0.2; rod('rail.' + i, mm, [u[0] * 0.017, u[1] * 0.017, zr], [u[0] * (W - 0.012), u[1] * (W - 0.012), zr], 0.011, kM, { n: N(8, 4) }); if (hi) Q.ball('rail.' + i, mm, u[0] * (W - 0.0162), u[1] * (W - 0.0162), zr, 0.016, kM, 8); hung(m, hi, R, 'clothes.' + i, s.goods, [u[0] * 0.31, u[1] * 0.31, zr], [u[0] * (W - 0.03), u[1] * (W - 0.03), zr], 0.011, zr - 0.2); }
      }
      void dim; return { mount: 'floor', clearance: { front: 0.8, back: 0.8, side: 0.5 }, probes: [], surfaces: [] };
    },
  });

  // ---- rails along a wall --------------------------------------------------------------------------------------
  const HANGS = ['alcove', 'piperail', 'brassrail', 'pegs', 'double'];
  F.family({
    id: 'hangwall', name: 'Walls of clothes', kind: 'shelving', budget: { l0: 60000, l1: 3400 },
    slots: { look: HANGS, goods: GOODS, finish: ['wood', 'painted'], species: Object.keys(SPECIES) },
    dims: { w: () => [0.9, 2.2], d: () => [0.54, 0.6], h: () => [2.05, 2.35] },
    rules: () => [], styles: { shop: { look: HANGS }, coastal: { look: ['alcove', 'pegs', 'piperail', 'double'], finish: ['painted'] }, modern: { look: ['brassrail', 'alcove', 'double', 'piperail'] } },
    palette, details: (s) => ({ alcove: ['side', 'back', 'rail', 'shelf'], piperail: ['pipe', 'rail', 'shelf'], brassrail: ['panel', 'rail', 'shelf'], pegs: ['board', 'peg', 'bench'], double: ['side', 'rail', 'back'] })[s.look].concat('clothes'),
    build(s, lod, m) {
      const hi = lod === 0, N = (a, b) => (hi ? a : b), R = rngOf(s), Q = F.shopGoods(m, hi, R), { box, lathe, rod } = Q.T, x1 = half(s.w), x0 = -x1, D = s.d, H = s.h, y1 = D / 2, y0 = -D / 2, pt = s.finish === 'painted', bm = pt ? 'gloss' : s.species, kB = lin(pt ? s.colors.body : s.colors.wood), kW = lin(s.colors.wood), g = (o) => (pt ? {} : o), yr = y1 - 0.29, rr = 0.0125, kI = lin(IRON), kG = lin(BRASS);
      const boards = (nm, a, b, z0, z1, w) => { const n = N(Math.max(2, Math.round((b - a) / w)), 1); for (let i = 0; i < n; i++) box(nm, bm, a + ((b - a) * i) / n + (i ? 0.0015 : 0), a + ((b - a) * (i + 1)) / n - (i < n - 1 ? 0.0015 : 0), y1 - 0.02, y1, z0, z1, 0, i % 3 === 1 ? kB.map((v) => v * 0.93) : kB, Object.assign({}, WJ, g(UP))); };
      if (s.look === 'alcove' || s.look === 'double') {
        const nb = Math.max(1, Math.round((x1 - x0) / 1.15)), t = 0.03, bw = (x1 - x0 - t) / nb, two = s.look === 'double'; boards('back', x0 + 0.003, x1 - 0.003, 0.08, H - 0.004, 0.14);
        for (let i = 0; i <= nb; i++) box('side.' + i, bm, x0 + i * bw, x0 + i * bw + t, y0 + (two ? 0.05 : 0), y1 - 0.019, 0, H, N(0.003, 0), kB, g(UP));
        for (let i = 0; i < nb; i++) { const a = x0 + i * bw + t - 0.001, b = x0 + (i + 1) * bw + 0.001; box('shelf.kick.' + i, bm, a, b, y0 + 0.08, y1 - 0.0205, 0.0004, 0.0805, 0, kB, SJ); box('shelf.low.' + i, s.species, a, b, y0 + 0.06, y1 - 0.0195, 0.08, 0.105, N(0.002, 0), kW, AL); box('shelf.top.' + i, bm, a, b, y0 + 0.055, y1 - 0.0195, H - 0.03, H - 0.001, 0, kB, SJ);
          if (two) for (const [j, z] of [[0, H - 0.09], [1, H * 0.5 + 0.02]]) { rod(`rail.${i}.${j}`, 'chrome', [a - 0.002, yr, z], [b + 0.002, yr, z], rr, lin(0xb8bcc0), { n: N(10, 4) }); hung(m, hi, R, `clothes.${i}.${j}`, s.goods, [a + 0.03, yr, z], [b - 0.03, yr, z], rr, H * 0.5 - 0.13); }
          else { const zs = H - 0.38; box('shelf.' + i, s.species, a, b, y0 + 0.05, y1 - 0.0195, zs, zs + 0.026, N(0.003, 0), kW, AL); Q.lay('goods.' + i, 'folded', a + 0.04, b - 0.04, y0 + 0.14, y1 - 0.03, zs + 0.026, H - 0.05); rod('rail.' + i, 'brass', [a - 0.002, yr, zs - 0.07], [b + 0.002, yr, zs - 0.07], rr, kG, { n: N(10, 4) }); hung(m, hi, R, 'clothes.' + i, s.goods, [a + 0.03, yr, zs - 0.07], [b - 0.03, yr, zs - 0.07], rr, zs - 0.35); Q.lay('shoes.' + i, 'shoes', a + 0.04, b - 0.04, y0 + 0.08, y0 + 0.33, 0.105, 0.24); } }
      } else if (s.look === 'piperail') {
        const nb = Math.max(1, Math.round((x1 - x0 - 0.2) / 1.1)), zr = H - 0.33, sp = (x1 - x0 - 0.16) / nb; for (let i = 0; i <= nb; i++) { const x = x0 + 0.08 + i * sp; rod('pipe.' + i, 'iron', [x, yr, 0], [x, yr, H - 0.1], 0.0135, kI, { n: N(10, 4) }); if (hi) { lathe('pipe.' + i, 'iron', [x, yr, 0], Z, [[0, 0.036], [0.008, 0.036], [0.011, 0.022], [0.026, 0.022]], 14, kI); lathe('pipe.wall.' + i, 'iron', [x, y1, H - 0.115], [0, -1, 0], [[0, 0.036], [0.008, 0.036], [0.011, 0.02], [0.03, 0.02]], 14, kI, { as: { wall: true } }); } rod('pipe.wall.' + i, 'iron', [x, y1, H - 0.115], [x, y0 + 0.09, H - 0.115], 0.0135, kI, { n: N(10, 4), as: { wall: true } }); }
        box('shelf', s.species, x0, x1, y0 + 0.05, y1 - 0.002, H - 0.1015, H - 0.066, N(0.004, 0), kW, AL); Q.lay('goods', 'folded', x0 + 0.05, x1 - 0.05, y0 + 0.16, y1 - 0.03, H - 0.066, H + 0.16);
        for (let i = 0; i < nb; i++) { const a = x0 + 0.08 + i * sp, b = a + sp; rod('rail.' + i, 'iron', [a, yr, zr], [b, yr, zr], rr, kI, { n: N(10, 4) }); hung(m, hi, R, 'clothes.' + i, s.goods, [a + 0.04, yr, zr], [b - 0.04, yr, zr], rr, zr - 0.35); }
        box('shelf.low', s.species, x0, x1, y0 + 0.08, y1 - 0.02, 0.16, 0.192, N(0.004, 0), kW, AL); for (let i = 0; i < nb; i++) Q.lay('shoes.' + i, 'shoes', x0 + 0.08 + i * sp + 0.04, x0 + 0.08 + (i + 1) * sp - 0.04, y0 + 0.09, y0 + 0.345, 0.192, 0.33);
      } else if (s.look === 'brassrail') {
        // (a panel of half-round ribs, a brass rail out from it, a thin shelf over)
        box('panel', bm, x0, x1, y1 - 0.022, y1, 0, H, 0, kB, Object.assign({}, WJ, g(UP))); if (hi) { const n = Math.floor((x1 - x0 - 0.02) / 0.052), p = (x1 - x0 - 0.02) / n; for (let i = 0; i < n; i++) m.as('panel', bm, () => K.tube(m, [x0 + 0.01 + p * (i + 0.5), y1 - 0.024, 0.002 + i * 1e-5], [x0 + 0.01 + p * (i + 0.5), y1 - 0.024, H - 0.002], p * 0.46, 8, kB), { joint: true }); }
        const zr = H - 0.42, yf = y1 - 0.0455, nb = Math.max(2, Math.round((x1 - x0) / 0.9) + 1); for (let i = 0; i < nb; i++) { const x = x0 + 0.12 + ((x1 - x0 - 0.24) * i) / (nb - 1); rod('rail.arm.' + i, 'brass', [x, y1 - 0.0212, zr], [x, yr - 0.004, zr], 0.0105, kG, { n: N(10, 4) }); if (hi) lathe('rail.arm.' + i, 'brass', [x, yf + 0.006, zr], [0, -1, 0], [[0, 0.03], [0.014, 0.03], [0.018, 0.014]], 14, kG); }
        rod('rail', 'brass', [x0 + 0.05, yr, zr], [x1 - 0.05, yr, zr], rr, kG, { n: N(10, 4) }); if (hi) for (const x of [x0 + 0.05, x1 - 0.05]) Q.ball('rail', 'brass', x, yr, zr, 0.021, kG, 10); hung(m, hi, R, 'clothes', s.goods, [x0 + 0.09, yr, zr], [x1 - 0.09, yr, zr], rr, zr - 0.35);
        box('shelf', 'marble', x0 + 0.02, x1 - 0.02, y1 - 0.31, hi ? yf + 0.0085 : y1 - 0.021, H - 0.2, H - 0.175, N(0.003, 0), lin(0xf0ece6)); Q.lay('goods', 'gifts', x0 + 0.08, x1 - 0.08, y1 - 0.29, y1 - 0.09, H - 0.175, H + 0.1);
        box('shelf.low', s.species, x0 + 0.02, x1 - 0.02, y0 + 0.08, yf + 0.0085, 0, 0.14, N(0.004, 0), kW, AL); Q.lay('shoes', 'shoes', x0 + 0.07, x1 - 0.07, y0 + 0.1, y0 + 0.35, 0.14, 0.28);
      } else {
        // (a boarded wall with pegs, things hung face out; a bench below with boots or shoes under it)
        boards('board', x0, x1, 0, H - 0.1, 0.13); box('board.cap', bm, x0 - 0.0, x1, y1 - 0.13, y1 - 0.0005, H - 0.1005, H - 0.075, N(0.003, 0), kB, g(AL)); Q.lay('goods', s.goods === 'rain' ? 'local' : 'candles', x0 + 0.05, x1 - 0.05, y1 - 0.125, y1 - 0.01, H - 0.075, H + 0.14);
        const zp = H - 0.27, np = Math.max(1, Math.floor((x1 - x0) / 0.49)), p = (x1 - x0) / np; box('board.rail', s.species, x0 + 0.002, x1 - 0.002, y1 - 0.04, y1 - 0.0195, zp - 0.05, zp + 0.05, N(0.003, 0), kW, AL);
        const L = LINE[s.goods], fits = L.of.filter((c) => CUT[c][0] < zp - 0.56); for (let i = 0; i < np; i++) { const x = x0 + p * (i + 0.5), nq = 1 + Math.floor(R() * 3); rod('peg.' + i, s.species, [x, y1 - 0.042, zp], [x, y1 - 0.25, zp + 0.012], 0.0125, kW, { n: N(10, 4) }); if (hi) Q.ball('peg.' + i, s.species, x, y1 - 0.25, zp + 0.012, 0.02, kW, 10); const cut = pick(fits, R), k = lin(pick(L.k, R)), k2 = lin(pick([0x2e3e58, 0xf4f0e8, 0xc85a4a], R)), e = 0.97; for (let q = 0; q < nq; q++) { const y = y1 - 0.1 - q * 0.062, z = zp + ((y1 - 0.042 - y) / 0.208) * 0.012; if (hi) garment(m, 'clothes.' + i, [x, y, z], X, [0, -1, 0], cut, q ? k.map((v) => v * (1 - 0.1 * q)) : k, k2, rr, e); else if (!q) { const ln = CUT[cut][0] * e; box('clothes.' + i, 'fabric', x - 0.2, x + 0.2, y1 - 0.13 - (nq - 1) * 0.062, y1 - 0.075, z - ln, z - 0.0115, 0, k, SJ); } } }
        const zb = 0.44; box('bench', s.species, x0 + 0.01, x1 - 0.01, y0 + 0.1, y1 - 0.0195, zb - 0.036, zb, N(0.004, 0), kW, AL); const nl = Math.max(2, Math.round((x1 - x0) / 0.9) + 1); for (let i = 0; i < nl; i++) { const x = x0 + 0.03 + ((x1 - x0 - 0.1) * i) / (nl - 1); box('bench.leg.' + i, bm, x, x + 0.04, y0 + 0.13, y1 - 0.0195, 0, zb - 0.0355, 0, kB, SJ); } for (let i = 0; i < nl - 1; i++) { const w = (x1 - x0 - 0.1) / (nl - 1), a = x0 + 0.07 + i * w; Q.lay('shoes.' + i, s.goods === 'rain' ? 'boots' : 'shoes', a + 0.03, a + w - 0.07, y0 + 0.13, y0 + 0.4, 0, zb - 0.045); }
      }
      return { wall: true, mount: 'floor', clearance: { front: 0.9, back: 0, side: 0 }, probes: [], surfaces: [] };
    },
  });

  // ---- booths to try things on in ---------------------------------------------------------------------------------
  F.family({
    id: 'fittingstall', name: 'Fitting rooms', kind: 'partition', budget: { l0: 26000, l1: 900 },
    slots: { look: ['curtain', 'louver', 'barn', 'frame'], finish: ['wood', 'painted'], species: Object.keys(SPECIES) },
    dims: { w: () => [1.0, 1.25], d: () => [1.1, 1.3], h: () => [2.1, 2.3] },
    rules: () => [], styles: { shop: { look: ['curtain', 'louver', 'barn', 'frame'] }, coastal: { look: ['louver', 'curtain', 'barn'], finish: ['painted'] }, modern: { look: ['frame', 'curtain'] } },
    palette, details: (s) => ['side', 'stool', 'mirror', 'hook', { curtain: 'curtain', louver: 'door', barn: 'door', frame: 'door' }[s.look]],
    build(s, lod, m) {
      const hi = lod === 0, N = (a, b) => (hi ? a : b), Q = F.shopGoods(m, hi, rngOf(s)), { box, lathe, rod } = Q.T, x1 = half(s.w), x0 = -x1, y0 = -s.d / 2, y1 = s.d / 2, H = s.h, pt = s.finish === 'painted', fr = s.look === 'frame', bm = fr ? 'powder' : pt ? 'gloss' : s.species, kB = lin(fr ? 0x2a2b2e : pt ? s.colors.body : s.colors.wood), kW = lin(s.colors.wood), g = (o) => (pt || fr ? {} : o), t = 0.04, kC = lin(s.colors.cloth), kI = lin(IRON), kG = lin(BRASS), ya = y0 + 0.06;
      for (const [i, x] of [[0, x0], [1, x1 - t]]) {
        if (fr) { box('side.' + i, bm, x, x + t, ya, ya + 0.04, 0, H, 0, kB, SJ); box('side.' + i, bm, x + 0.0003, x + t - 0.0003, y1 - 0.0405, y1 - 0.0005, 0, H - 0.0003, 0, kB, WJ); for (const z of [0.1, H - 0.04]) box('side.' + i, bm, x + 0.0006, x + t - 0.0006, ya + 0.0395, y1 - 0.04, z, z + 0.0393, 0, kB, SJ); box('side.panel.' + i, 'fabric', x + 0.012, x + t - 0.012, ya + 0.038, y1 - 0.039, 0.138, H - 0.0395, 0, kC, SJ); }
        else { box('side.' + i, bm, x, x + t, ya, y1, 0, H, N(0.003, 0), kB, Object.assign({ as: { wall: true } }, g(UP))); if (hi) for (const sg of [-1, 1]) { const c = sg < 0 ? x + 0.0005 : x + t - 0.0005; for (const [p, q, z0, z1] of [[ya + 0.02, y1 - 0.02, 0.0004, 0.13], [ya + 0.02, y1 - 0.02, 0.98, 1.04], [ya + 0.02, y1 - 0.02, H - 0.09, H - 0.0006]]) box('side.' + i, bm, c - 0.009, c + 0.009, p, q, z0, z1, 0, kB.map((v) => v * 0.95), Object.assign({ as: { sharp: true, joint: true } }, g(Object.assign({ grain: Y })))); } }
      }
      // (inside: a glass on the back, two hooks, a stool)
      const mx = -0.02; box('mirror.frame', s.species, mx - 0.24, mx + 0.24, y1 - 0.024, y1, 0.32, 1.82, N(0.004, 0), kW, Object.assign({ as: { wall: true } }, UP)); box('mirror', 'mirror', mx - 0.205, mx + 0.205, y1 - 0.0265, y1 - 0.01, 0.355, 1.785, 0, lin(0xdde4e6), SJ);
      for (let i = 0; i < 2; i++) { const y = y1 - 0.32 - i * 0.2, x = x1 - t; rod('hook.' + i, 'brass', [x + (fr ? 0.015 : 0.002), y, 1.72], [x - 0.055, y, 1.735], 0.007, kG, { n: N(8, 4) }); if (hi) Q.ball('hook.' + i, 'brass', x - 0.055, y, 1.735, 0.013, kG, 8); }
      const sx = x0 + t + 0.21, sy = y1 - 0.24; lathe('stool', s.species, [sx, sy, 0.415], Z, [[0, 0.155], [0.008, 0.165], [0.026, 0.165], [0.034, 0.155]], N(22, 8), kW); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; rod('stool.leg.' + i, s.species, [sx + Math.cos(a) * 0.14, sy + Math.sin(a) * 0.14, 0], [sx + Math.cos(a) * 0.085, sy + Math.sin(a) * 0.085, 0.4155], 0.0135, kW, { n: N(8, 4) }); }
      const a = x0 + t, b = x1 - t;
      if (s.look === 'curtain') {
        box('head', bm, a - 0.001, b + 0.001, ya + 0.002, ya + 0.028, H - 0.16, H - 0.002, 0, kB, Object.assign({}, SJ, g(AL))); const zr = H - 0.21; rod('rail', 'brass', [a - 0.003, ya + 0.075, zr], [b + 0.003, ya + 0.075, zr], 0.0125, kG, { n: N(10, 4) });
        const n = Math.round((b - a) * 0.62 / 0.052); for (let i = 0; i < n; i++) { const x = a + 0.03 + i * 0.052, k = i % 2 ? kC : kC.map((v) => v * 0.93); if (hi) { m.as('curtain', 'fabric', () => K.revolve(m, [x, ya + 0.075 + (i % 2 ? 0.012 : -0.012), 0.08], Z, [[0, 0.036], [1.0, 0.031], [zr - 0.125, 0.027]], 9, k), { joint: true, sharp: true }); m.as('curtain', 'brass', () => torus(m, [x, ya + 0.075, zr - 0.012], X, 0.028, 0.003, 12, 4, kG), { joint: true }); } } if (!hi) box('curtain', 'fabric', a + 0.002, a + 0.03 + n * 0.052 - 0.02, ya + 0.045, ya + 0.105, 0.08, zr - 0.01, 0, kC, SJ);
      } else if (s.look === 'louver') {
        box('head', bm, a - 0.001, b + 0.001, ya + 0.002, ya + 0.038, H - 0.12, H - 0.002, 0, kB, Object.assign({}, SJ, g(AL)));
        const w = (b - a - 0.014) / 2, z0 = 0.32, z1 = 1.82; for (const sg of [-1, 1]) { const p = sg < 0 ? a + 0.004 : b - 0.004 - w, q = p + w, nm = 'door.' + (sg + 1), yd = ya + 0.004, ye = ya + 0.034; for (const [i, x] of [[0, p], [1, q - 0.055]]) box(nm, bm, x, x + 0.055, yd, ye, z0, z1, 0, kB, Object.assign({}, SJ, g(UP))); for (const [i, z] of [[0, z0], [1, (z0 + z1) / 2 - 0.03], [2, z1 - 0.06]]) box(nm, bm, p + 0.0545, q - 0.0545, yd + 0.0005, ye - 0.0005, z + 0.0004, z + 0.0596, 0, kB, Object.assign({}, SJ, g(AL))); if (hi) for (let z = z0 + 0.075; z < z1 - 0.07; z += 0.031) { if (Math.abs(z - (z0 + z1) / 2) < 0.045) continue; m.as(nm, bm, () => K.rbox(m, [(p + q) / 2, (yd + ye) / 2, z], X, (q - p) / 2 - 0.054, K.unit([0, 1, 0.9]), 0.017, K.unit([0, -0.9, 1]), 0.0035, 0, kB.map((v) => v * 0.95)), { joint: true, sharp: true }); } else box(nm, bm, p + 0.05, q - 0.05, yd + 0.01, ye - 0.01, z0 + 0.03, z1 - 0.03, 0, kB, SJ); for (const z of [z0 + 0.15, z1 - 0.15]) box(nm + '.hinge', 'brass', sg < 0 ? a - 0.003 : b - 0.005, sg < 0 ? a + 0.005 : b + 0.003, yd + 0.006, ye - 0.006, z, z + 0.08, 0, kG, SJ); }
      } else if (s.look === 'barn') {
        const zr = H - 0.08; box('head', bm, a - 0.001, b + 0.001, ya + 0.002, ya + 0.034, zr - 0.09, H - 0.002, 0, kB, Object.assign({}, SJ, g(AL))); box('rail', 'iron', x0 + 0.01, x1 - 0.01, y0 + 0.028, y0 + 0.036, zr - 0.02, zr + 0.02, 0, kI, SJ); if (hi) for (const x of [x0 + 0.07, 0, x1 - 0.07]) rod('rail', 'iron', [x, y0 + 0.0305, zr], [x, ya + 0.004, zr], 0.011, kI, { n: 8 }); else box('rail', 'iron', x0 + 0.05, x0 + 0.08, y0 + 0.0355, ya + 0.004, zr - 0.01, zr + 0.01, 0, kI, SJ);
        const w = (x1 - x0) * 0.68, p = x0 + 0.02, q = p + w, zt = zr - 0.06, np = N(Math.round(w / 0.13), 1), kD = pt ? lin(s.colors.wood) : kB, dm = s.species; for (let i = 0; i < np; i++) box('door', dm, p + (w * i) / np + 0.001, p + (w * (i + 1)) / np - 0.001, y0 + 0.022, y0 + 0.044, 0.03, zt, 0, i % 2 ? kD : kD.map((v) => v * 0.92), Object.assign({}, SJ, UP)); if (hi) for (const z of [0.12, zt - 0.22]) box('door', dm, p + 0.002, q - 0.002, y0 + 0.004, y0 + 0.0225, z, z + 0.12, 0, kD, Object.assign({}, SJ, AL));
        for (const x of [p + 0.09, q - 0.12]) { box('door', 'iron', x, x + 0.03, y0 + 0.0005, y0 + 0.0065, zt - 0.24, zr + 0.03, 0, kI, SJ); lathe('door', 'iron', [x + 0.015, y0 + 0.006, zr + (hi ? 0.052 : 0.046)], Y, [[0, 0.033], [0.028, 0.033]], N(16, 6), kI); } if (hi) { rod('door', 'iron', [q - 0.05, y0 + 0.0075, 0.92], [q - 0.05, y0 + 0.0075, 1.18], 0.0075, kI, { n: 8 }); }
      } else {
        for (const [z, h] of [[H - 0.04, 0.0394]]) box('head', bm, a - 0.001, b + 0.001, ya + 0.0006, ya + 0.0394, z, z + h, 0, kB, SJ); const p = a + 0.004, q = b - 0.004; for (const x of [p, q - 0.035]) box('door', bm, x, x + 0.035, ya + 0.004, ya + 0.036, 0.1, H - 0.046, 0, kB, SJ); for (const z of [0.1, 0.98, H - 0.081]) box('door', bm, p + 0.0345, q - 0.0345, ya + 0.0045, ya + 0.0355, z + 0.0003, z + 0.0347, 0, kB, SJ); box('door.panel', 'fabric', p + 0.033, q - 0.033, ya + 0.013, ya + 0.027, 0.134, H - 0.08, 0, kC, SJ); rod('door.pull', 'brass', [q - 0.018, ya - 0.03, 0.95], [q - 0.018, ya - 0.03, 1.25], 0.009, kG, { n: N(10, 4) }); for (const z of [0.99, 1.21]) rod('door.pull', 'brass', [q - 0.018, ya - 0.0302, z], [q - 0.018, ya + 0.006, z], 0.006, kG, { n: N(8, 4) }); for (const z of [0.3, H - 0.4]) box('door.hinge', 'powder', a - 0.004, p + 0.004, ya + 0.008, ya + 0.032, z, z + 0.08, 0, kB, SJ);
      }
      return { wall: true, mount: 'floor', clearance: { front: 0.9, back: 0, side: 0 }, probes: [], surfaces: [] };
    },
  });
})();
