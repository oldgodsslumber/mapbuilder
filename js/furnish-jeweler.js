// A jeweler's own fixtures. `showcase`: a glass counter to stand either side of, jewelry in it, or a
// chocolate maker's trays, a baker's, tools, reels. Looks: panelled, legs, drawers, tower. `wallcase`: a lit case against the wall.
// Looks: cabinet, grid, columns, shutters. `ringdesk`: where rings are tried on, sitting. Looks: writing,
// pedestal, round, slab. `jewelsafe`: looks: antique, modern, tall, pair. F.jewels: what lies in them.
// Front toward -y, back at +y. No words: writing is lines. Loads after js/furnish-shopfit.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB, F = MB.furnish, K = MB.meshkit, { lin, torus } = K, { pick } = F, PI = Math.PI, Z = [0, 0, 1], X = [1, 0, 0], Y = [0, 1, 0], FW = [0, -1, 0];
  const { SPECIES, palette, BRASS, IRON, AL, SJ, ctx } = F.shopKit, JT = { joint: true }, PANE = { as: { sharp: true, joint: true } };
  const GOLD = [0xe0ac44, 0xe0e4e8, 0xd89878], STONE = [0xf4f8fc, 0x2a4ac0, 0xc02840, 0x1e8a58, 0xf0f4f8], PAD = [0x20263c, 0xf0ece4, 0x5a1e2a, 0x2a2a2c, 0x2e4a42];
  const done = (o) => Object.assign({ mount: 'floor', clearance: { front: 0.9, back: 0, side: 0 }, probes: [], surfaces: [] }, o);

  // jewelry on its stands, laid along a shelf: jewels(m, hi, R, T).row(name, kind, x0, x1, y, z, top, pad)
  F.jewels = (m, hi, R, T) => {
    const { box, lathe, rod } = T, met = () => lin(pick(GOLD, R)), stone = () => lin(pick(STONE, R)), R0 = R;
    const T1 = {
      rings: { w: 0.17, d: 0.11, h: 0.045, draw: (n, x, y, z, k) => { box(n, 'velvet', x - 0.08, x + 0.08, y - 0.05, y + 0.05, z, z + 0.022, 0, k, SJ); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const a = x - 0.057 + i * 0.038, b = y - 0.024 + j * 0.048; m.as(n, 'brass', () => torus(m, [a, b, z + 0.029], X, 0.0105, 0.0026, 10, 4, met()), JT); box(n, 'gloss', a - 0.0045, a + 0.0045, b - 0.0045, b + 0.0045, z + 0.0385, z + 0.0455, 0, stone(), SJ); } } },
      bust: { w: 0.15, d: 0.11, h: 0.2, draw: (n, x, y, z, k) => { lathe(n, 'velvet', [x, y + 0.01, z], Z, [[0, 0.05], [0.016, 0.052], [0.03, 0.046], [0.085, 0.062], [0.118, 0.05], [0.142, 0.022], [0.2, 0.019]], 12, k); const k2 = met(); m.as(n, 'brass', () => torus(m, [x, y - 0.012, z + 0.108], K.unit([0, -0.72, 0.7]), 0.05, 0.0034, 18, 4, k2), JT); lathe(n, 'gloss', [x, y - 0.05, z + 0.062], FW, [[0, 0.011], [0.012, 0.007]], 8, stone()); } },
      bangles: { w: 0.17, d: 0.09, h: 0.13, draw: (n, x, y, z, k) => { box(n, 'velvet', x - 0.06, x + 0.06, y - 0.04, y + 0.04, z, z + 0.014, 0, k, SJ); rod(n, 'velvet', [x, y, z + 0.0135], [x, y, z + 0.09], 0.009, k, { n: 6 }); rod(n, 'velvet', [x - 0.08, y, z + 0.095], [x + 0.08, y, z + 0.095], 0.0165, k, { n: 8 }); for (let i = 0; i < 4; i++) m.as(n, 'brass', () => torus(m, [x - 0.055 + i * 0.037, y, z + 0.0835], X, 0.03, 0.0038, 14, 4, met()), JT); } },
      drops: { w: 0.13, d: 0.07, h: 0.12, draw: (n, x, y, z, k) => { box(n, 'velvet', x - 0.055, x + 0.055, y - 0.005, y + 0.03, z, z + 0.118, 0, k, SJ); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const a = x - 0.034 + i * 0.034, b = z + (s > 0 ? 0.08 : 0.035); box(n, 'brass', a - 0.003, a + 0.003, y - 0.009, y - 0.0045, b - 0.012, b + 0.014, 0, met(), SJ); lathe(n, 'gloss', [a, y - 0.004, b - 0.014], FW, [[0, 0.007], [0.008, 0.005]], 7, stone()); } } },
      watch: { w: 0.105, d: 0.09, h: 0.085, draw: (n, x, y, z, k) => { const kb = lin(pick([0x3a2418, 0x1e1e20, 0xc8ccd0, 0xd8b060, 0x24405a], R)), u = K.unit([0, -0.55, 0.84]), c = [x, y, z + 0.04]; box(n, 'velvet', x - 0.04, x + 0.04, y - 0.035, y + 0.04, z, z + 0.014, 0, k, SJ); lathe(n, 'velvet', [x - 0.036, y, z + 0.04], X, [[0, 0.027], [0.072, 0.027]], 12, k); m.as(n, 'leather', () => { for (const e of [-0.0055, 0, 0.0055]) torus(m, [x + e, y, z + 0.04], X, 0.0285, 0.0032, 12, 3, kb); }, JT); const at = (q) => c.map((v, i) => v + u[i] * q); lathe(n, 'brass', at(0.027), u, [[0, 0.019], [0.0085, 0.018]], 14, met()); lathe(n, 'paper', at(0.035), u, [[0, 0.0145], [0.0016, 0.0145]], 12, lin(pick([0xf6f4ee, 0x1e2430, 0xf6f4ee], R))); } },
    };
    const SETS = { jewelry: ['rings', 'bust', 'rings', 'bangles', 'drops', 'rings', 'bust'], rings: ['rings'], watches: ['watch'] };
    const row = (n, kind, x0, x1, y, z, top, pad) => {
      const l = []; let x = x0, j = Math.floor(R0() * 7), miss = 0; const set = SETS[kind];
      while (miss < 7) { const t = T1[set[j++ % set.length]]; if (z + t.h > top || x + t.w > x1) { miss++; continue; } l.push([t, x + t.w / 2]); x += t.w + (kind === 'watches' ? 0.02 : 0.035); miss = 0; }
      if (!l.length) return; const over = (x1 - x + 0.035) / l.length; l.forEach(([t, c], i) => { const cx = c + over * (i + 0.5) - 0; if (hi) t.draw(n, cx, y, z - 0.0006, pad); else if (i % 2 === 0) box(n, 'velvet', cx - t.w * 0.45, cx + t.w * 0.45, y - 0.035, y + 0.035, z - 0.0006, z + t.h * 0.7, 0, pad, SJ); });
    };
    // cheeses on their boards: a wheel with a wedge out of it, wedges, small rounds in a stack, a little card
    const cheeses = (n, x0, x1, y0, y1, z) => {
      const nt = Math.max(2, Math.round((x1 - x0) / 0.27)), w = (x1 - x0) / nt, d = y1 - y0, j0 = Math.floor(R() * 4), sector = (p, r, a0, a1, h, k, z0) => { const q = Math.max(2, Math.ceil((a1 - a0) / 0.36)), P = [[0, 0]]; for (let i = 0; i <= q; i++) P.push([Math.cos(a0 + ((a1 - a0) * i) / q) * r, Math.sin(a0 + ((a1 - a0) * i) / q) * r]); m.as(n, 'gloss', () => F.slab(m, { o: [p[0], p[1], z0], u: X, v: Y, w: Z }, P, 0, h, 0, k, { nE: 1, nT: 1 }), Object.assign({ sharp: true }, JT)); };
      for (let i = 0; i < nt; i++) {
        const a = x0 + i * w + 0.008, b = a + w - 0.016, cx = (a + b) / 2, rind = lin(pick([0xe0b050, 0xa82a22, 0xf0e4c4, 0x3a3428, 0xd86a2a, 0xc88a3a], R)), paste = lin(pick([0xf4e0a0, 0xe8b850, 0xf6ecd0, 0xe89a3c], R)), kind = (i + j0) % 4, zb = z + 0.012, h = 0.055 + 0.02 * R(); box(n, 'maple', a, b, y0, y1, z - 0.0006, zb, 0, lin(i % 2 ? 0xb88a58 : 0x8a5a34), SJ);
        if (!hi) { box(n, 'gloss', a + 0.03, b - 0.03, y0 + 0.03, y1 - 0.03, zb - 0.0005, zb + h, 0, rind, SJ); continue; }
        for (const cy of d > 0.36 ? [y0 + d * 0.27, y0 + d * 0.75] : [y0 + d * 0.5]) { const r = Math.min((b - a) / 2 - 0.012, d > 0.36 ? d * 0.22 : d * 0.44, 0.115), zz = zb - 0.0005, t0 = -1.2 + (cy > 0 ? 0.6 : 0); if (kind === 0) { sector([cx, cy], r, t0 + 0.85, t0 + 3.4, h, rind, zz); sector([cx + 0.0011, cy + 0.0007], r, t0 + 3.4, t0 + 2 * PI, h - 0.0008, rind, zz); sector([cx, cy], r * 0.9, t0 + 0.86, t0 + 3.4, h + 0.0012, paste, zz); sector([cx + 0.0011, cy + 0.0007], r * 0.9, t0 + 3.4, t0 + 2 * PI - 0.01, h + 0.0004, paste, zz); } else if (kind === 1) for (let q = 0; q < 3; q++) { const px = cx - r * 0.75 + q * r * 0.62; sector([px, cy + r * 0.7], r * 1.4, -PI / 2 - 0.2, -PI / 2 + 0.2, h * 0.9 + q * 0.0009, q % 2 ? paste.map((v) => v * 0.9) : paste, zz); } else if (kind === 2) for (const [dx, dy, q] of [[-0.52, -0.3, 2], [0.52, -0.25, 1], [0, 0.55, 2]]) for (let u = 0; u < q; u++) lathe(n, 'gloss', [cx + dx * r, cy + dy * r, zz + u * 0.036], Z, [[0, r * 0.4], [0.006, r * 0.44], [0.03, r * 0.44], [0.0364, r * 0.4]], 14, u ? paste : rind); else { lathe(n, 'gloss', [cx, cy, zz], Z, [[0, r * 0.93], [h * 0.2, r], [h * 0.8, r], [h, r * 0.93]], 22, rind); lathe(n, 'paper', [cx, cy, zz + h - 0.0006], Z, [[0, r * 0.5], [0.0016, r * 0.5]], 14, lin(0xf6f0e0)); } }
        box(n, 'gloss', cx - 0.026, cx + 0.026, y0 + 0.006, y0 + 0.009, zb - 0.0005, zb + 0.04, 0, lin(0x2a2c30), SJ); box(n, 'paper', cx - 0.018, cx + 0.018, y0 + 0.0051, y0 + 0.0075, zb + 0.014, zb + 0.02, 0, lin(0xf6f2e6), SJ);
      }
    };
    // trays of pastry, one kind to a tray: croissants, iced rings, eclairs, tarts, cookies, buns
    const pastries = (n, x0, x1, y0, y1, z) => {
      const nt = Math.max(2, Math.round((x1 - x0) / 0.32)), w = (x1 - x0) / nt, d = y1 - y0, j0 = Math.floor(R() * 6), bake = () => lin(pick([0xc8843a, 0xb87430, 0xd89a4a], R)), ice = () => lin(pick([0x4a2618, 0xf0a8b8, 0xf6f0e4, 0x6a3a20], R));
      for (let i = 0; i < nt; i++) {
        const a = x0 + i * w + 0.007, b = a + w - 0.014, kind = (i + j0) % 6, zz = z + 0.0085, kb = bake(), ki = ice(), dark = i % 2; box(n, dark ? 'gloss' : 'maple', a, b, y0, y1, z - 0.0006, z + 0.009, 0, lin(dark ? 0x2a2c30 : 0xc8a070), SJ); if (!hi) { box(n, 'felt', a + 0.015, b - 0.015, y0 + 0.015, y1 - 0.015, zz, zz + 0.038, 0, kb, SJ); continue; }
        const px = [0.098, 0.082, 0.062, 0.076, 0.074, 0.08][kind], py = [0.088, 0.082, 0.135, 0.076, 0.074, 0.08][kind], nx = Math.max(1, Math.floor((b - a - 0.01) / px)), ny = Math.max(1, Math.floor((d - 0.008) / py)), sx = (b - a) / nx, sy = d / ny;
        for (let p = 0; p < nx; p++) for (let q = 0; q < ny; q++) {
          const u = a + (p + 0.5) * sx, v = y0 + (q + 0.5) * sy, k = kb.map((c) => c * (0.92 + 0.05 * ((p * 3 + q) % 4)));
          if (kind === 0) for (let g = -2; g <= 2; g++) { const t = -PI / 2 + g * 0.6, r = [0.021, 0.017, 0.0095][Math.abs(g)]; lathe(n, 'felt', [u + Math.cos(t) * 0.036, v + 0.026 + Math.sin(t) * 0.036, zz], K.unit([Math.sin(t) * 0.02, -Math.cos(t) * 0.02, 1]), [[0, r * 0.7], [r * 0.6, r], [r * 1.3, r * 0.86], [r * 1.9, r * 0.3]], 8, k); }
          else if (kind === 1) { m.as(n, 'felt', () => torus(m, [u, v, zz + 0.0125], Z, 0.0235, 0.0128, 14, 7, k), JT); m.as(n, 'gloss', () => torus(m, [u, v, zz + 0.0176], Z, 0.0235, 0.0108, 14, 6, ki), JT); }
          else if (kind === 2) { box(n, 'felt', u - 0.019, u + 0.019, v - 0.055, v + 0.055, zz, zz + 0.026, 0.009, k, { as: { joint: true } }); box(n, 'gloss', u - 0.0165, u + 0.0165, v - 0.051, v + 0.051, zz + 0.0225, zz + 0.0305, 0.0035, ki, { as: { joint: true } }); }
          else if (kind === 3) { lathe(n, 'felt', [u, v, zz], Z, [[0, 0.024], [0.018, 0.033]], 12, k); lathe(n, 'gloss', [u, v, zz + 0.0175], Z, [[0, 0.029], [0.005, 0.024]], 12, lin([0xc0283a, 0xe8b030, 0x4a2a5a, 0xf0dc80][(i + q) % 4])); }
          else if (kind === 4) { lathe(n, 'felt', [u, v, zz], Z, [[0, 0.031], [0.006, 0.0325], [0.012, 0.025]], 11, k); for (const [e, f] of [[-0.012, 0.006], [0.011, 0.011], [0.004, -0.014]]) lathe(n, 'gloss', [u + e, v + f, zz + 0.0105], Z, [[0, 0.0045], [0.0032, 0.003]], 6, lin(0x3a1e12)); }
          else { lathe(n, 'felt', [u, v, zz], Z, [[0, 0.03], [0.014, 0.035], [0.03, 0.024], [0.037, 0.008]], 12, k); m.as(n, 'gloss', () => torus(m, [u, v, zz + 0.0305], Z, 0.0135, 0.0045, 12, 5, lin(0xf6f0e4)), JT); }
        }
      }
    };
    // trays of chocolates, or fudge in blocks
    const trays = (n, kind, x0, x1, y0, y1, z) => {
      if (kind === 'cheese') { cheeses(n, x0, x1, y0, y1, z); return; } if (kind === 'pastry') { pastries(n, x0, x1, y0, y1, z); return; } const nt = Math.max(1, Math.round((x1 - x0) / 0.33)), w = (x1 - x0) / nt;
      for (let i = 0; i < nt; i++) { const a = x0 + i * w + 0.008, b = a + w - 0.016, base = lin(pick([0x3a2016, 0x5a3420, 0x2e1a12, 0xd8b890, 0x6a4028], R)), alt = lin(pick([0xf0e4d0, 0xd8a0a8, 0x8a5a34, 0xc89a5a], R)); box(n, 'aluminum', a, b, y0, y1, z - 0.0006, z + 0.009, 0, lin(0xd8dadc), SJ); if (!hi) { box(n, 'gloss', a + 0.01, b - 0.01, y0 + 0.01, y1 - 0.01, z + 0.0085, z + 0.03, 0, base, SJ); continue; }
        if (kind === 'fudge') { const nx = 3, ny = Math.max(2, Math.floor((y1 - y0) / 0.09)); for (let p = 0; p < nx; p++) for (let q = 0; q < ny; q++) { const cw = (b - a - 0.02) / nx, cd = (y1 - y0 - 0.02) / ny, u = a + 0.01 + p * cw, v = y0 + 0.01 + q * cd; box(n, 'gloss', u + 0.004, u + cw - 0.004, v + 0.004, v + cd - 0.004, z + 0.0085, z + 0.05, 0, base.map((c) => c * (1 + 0.06 * ((p + q) % 2))), SJ); box(n, 'gloss', u + 0.012, u + cw - 0.012, v + cd * 0.4, v + cd * 0.55, z + 0.0495, z + 0.0535, 0, alt, SJ); } continue; }
        const nx = Math.max(3, Math.floor((b - a - 0.01) / 0.05)), ny = Math.max(2, Math.floor((y1 - y0 - 0.01) / 0.05)), rnd = R() < 0.55; for (let p = 0; p < nx; p++) for (let q = 0; q < ny; q++) { const u = a + ((b - a) * (p + 0.5)) / nx, v = y0 + ((y1 - y0) * (q + 0.5)) / ny, k = (p + q) % 4 === 1 ? alt : base; if (rnd) lathe(n, 'gloss', [u, v, z + 0.0085], Z, [[0, 0.015], [0.012, 0.0145], [0.021, 0.006]], 7, k); else { box(n, 'gloss', u - 0.014, u + 0.014, v - 0.014, v + 0.014, z + 0.0085, z + 0.027, 0, k, SJ); } } }
    };
    return { row, trays };
  };
  const pad = (s, R) => lin(pick(PAD, R));

  // ---- the counter ------------------------------------------------------------------------------------------
  const CASES = ['panelled', 'legs', 'drawers', 'tower'];
  F.family({
    id: 'showcase', name: 'Glass showcases', kind: 'counter', budget: { l0: 60000, l1: 1200 },
    slots: { look: CASES, finish: ['wood', 'painted'], goods: ['jewelry', 'watches', 'rings', 'chocolate', 'fudge', 'cheese', 'pastry', 'cakes', 'tools', 'reels'], trim: ['brass', 'chrome', 'black'], species: Object.keys(SPECIES) },
    dims: { w: () => [1.0, 2.4], d: () => [0.5, 0.64], h: (s) => (s.look === 'tower' ? [1.3, 1.4] : [0.94, 1.04]) },
    rules: () => [], styles: { jeweler: { look: CASES, goods: ['jewelry', 'watches', 'rings'] }, candy: { look: CASES, goods: ['chocolate', 'fudge'] }, cheese: { look: CASES, goods: ['cheese'] }, bakery: { look: CASES, goods: ['pastry', 'cakes'] }, trade: { look: CASES, goods: ['tools', 'reels'] }, classic: { look: ['panelled', 'legs', 'drawers', 'tower'], finish: ['wood'], trim: ['brass'] }, modern: { look: ['tower', 'drawers', 'legs', 'panelled'], finish: ['painted'], trim: ['chrome', 'black', 'brass'] } },
    palette, details: (s) => ({ panelled: ['case', 'panel'], legs: ['leg', 'rail'], drawers: ['case', 'drawer'], tower: ['case', 'shelf'] })[s.look].concat(['deck', 'glass', 'post', 'goods']),
    build(s, lod, m) {
      const c = ctx(s, lod, m), { hi, N, R, box, lathe, rod, corners, knob, x0, x1, y0, y1, D, H, bm, kB, W, up, al } = c, kT = lin({ brass: BRASS, chrome: 0xd0d4d8, black: 0x26272a }[s.trim]), mt = { brass: 'brass', chrome: 'chrome', black: 'powder' }[s.trim], J = F.jewels(m, hi, R, c), kP = pad(s, R), sweet = s.goods === 'chocolate' || s.goods === 'fudge' || s.goods === 'cheese' || s.goods === 'pastry' || s.goods === 'cakes', kG = lin(0xe4f0f0), loose = { cakes: 'cakecase', tools: 'casetools', reels: 'reels' }[s.goods];
      const zd = { panelled: 0.56, legs: H - 0.3, drawers: 0.62, tower: 0.42 }[s.look];
      if (s.look === 'legs') {
        for (const [x, y, i] of corners(x0 + 0.045, x1 - 0.045, y0 + 0.045, y1 - 0.045)) lathe('leg.' + i, bm, [x, y, 0], Z, [[0, 0.014], [0.04, 0.018], [0.05, 0.013], [zd - 0.2, 0.026], [zd - 0.16, 0.032], [zd - 0.0705, 0.032]], N(12, 5), kB); box('rail', bm, x0 + 0.004, x1 - 0.004, y0 + 0.004, y1 - 0.004, zd - 0.071, zd - 0.0195, 0, kB, al); if (hi) for (const [i, y] of [[0, y0 + 0.045], [1, y1 - 0.045]]) rod('rail.low.' + i, bm, [x0 + 0.05, y, 0.16], [x1 - 0.05, y, 0.16], 0.0095, kB, { n: 7 });
      } else {
        box('case.kick', 'plastic', x0 + 0.04, x1 - 0.04, y0 + 0.05, y1 - 0.05, 0, 0.0705, 0, lin(0x242426), SJ); box('case', bm, x0 + 0.012, x1 - 0.012, y0 + 0.016, y1 - 0.016, 0.07, zd - 0.0195, 0, kB, up); const n = Math.max(2, Math.round(W / 0.5)), w = (W - 0.05) / n;
        if (hi && s.look === 'panelled') for (let i = 0; i < n; i++) { const a = x0 + 0.025 + i * w + 0.02, b = a + w - 0.04; for (const [p, q, e, f] of [[a, b, 0.1, 0.13], [a, b, zd - 0.08, zd - 0.05], [a, a + 0.03, 0.1295, zd - 0.0795], [b - 0.03, b, 0.1295, zd - 0.0795]]) box('panel.' + i, bm, p, q, y0 + 0.005, y0 + 0.0165, e, f, 0, kB, SJ); } else if (s.look === 'panelled') box('panel', bm, x0 + 0.05, x1 - 0.05, y0 + 0.005, y0 + 0.0165, 0.1, zd - 0.05, 0, kB, SJ);
        if (s.look === 'drawers') for (let i = 0; i < N(n, 1); i++) for (let j = 0; j < N(3, 1); j++) { const a = x0 + 0.025 + i * w + 0.005, b = hi ? a + w - 0.01 : x1 - 0.03, h = (zd - 0.115) / 3, z = 0.085 + j * h; box(`drawer.${i}.${j}`, bm, a, b, y0 + 0.002, y0 + 0.0165, z, hi ? z + h - 0.008 : zd - 0.035, N(0.002, 0), kB, c.g(AL)); if (hi) knob(`drawer.knob.${i}.${j}`, (a + b) / 2, y0 + 0.0025, z + h / 2, kT, 0.011); }
        if (hi) box('case.base', bm, x0 + 0.004, x1 - 0.004, y0 + 0.006, y1 - 0.008, 0.0695, 0.0885, 0, kB, SJ);
      }
      box('deck', bm, x0, x1, y0, y1, zd - 0.02, zd, N(0.003, 0), kB, c.g(AL)); box('deck.pad', sweet ? 'paper' : 'velvet', x0 + 0.02, x1 - 0.02, y0 + 0.02, y1 - 0.02, zd - 0.0005, zd + 0.0035, 0, sweet ? lin(0xf4f0e8) : kP, SJ);
      const zt = H - 0.012, p = 0.0065; for (const [x, y, i] of corners(x0 + p, x1 - p, y0 + p, y1 - p)) box('post.' + i, mt, x - 0.006, x + 0.006, y - 0.006, y + 0.006, zd - 0.0005, zt + 0.0005, 0, kT, SJ);
      box('glass.top', 'glass', x0, x1, y0, y1, zt, H, N(0.002, 0), kG); if (hi) { for (const [i, y] of [[0, y0 + p], [1, y1 - p]]) box('post.rail.' + i, mt, x0 + 0.0124, x1 - 0.0124, y - 0.005, y + 0.005, zt - 0.01, zt + 0.0004, 0, kT, SJ); box('glass.front', 'glass', x0 + 0.0125, x1 - 0.0125, y0 + 0.004, y0 + 0.009, zd - 0.0004, zt - 0.0098, 0, kG, PANE); for (const [i, x] of [[0, x0 + 0.004], [1, x1 - 0.009]]) box('glass.side.' + i, 'glass', x, x + 0.005, y0 + 0.0125, y1 - 0.0125, zd - 0.0004, zt + 0.0004, 0, kG, PANE); box('case.slide.0', bm, x0 + 0.0125, 0.02, y1 - 0.014, y1 - 0.008, zd - 0.0004, zt - 0.0098, 0, kB, SJ); box('case.slide.1', bm, -0.02, x1 - 0.0125, y1 - 0.0075, y1 - 0.0015, zd - 0.0003, zt - 0.0099, 0, kB, SJ); }
      const put = (i, z, top, a, b) => { if (loose) c.Q.lay('goods.' + i, loose, x0 + 0.03, x1 - 0.03, a, b, z, top); else if (sweet) J.trays('goods.' + i, s.goods, x0 + 0.03, x1 - 0.03, a, b, z); else for (const [j, y] of b - a > 0.3 ? [[0, a + 0.08], [1, b - 0.08]] : [[0, (a + b) / 2]]) J.row('goods.' + i + '.' + j, s.goods, x0 + 0.04, x1 - 0.04, y, z, top, kP); };
      const levels = s.look === 'tower' ? 3 : s.look === 'legs' ? 1 : 2, st = (zt - zd - 0.004) / levels; put(0, zd + 0.0036, zd + st - 0.01, y0 + 0.03, y1 - 0.04);
      for (let i = 1; i < levels; i++) { const z = zd + st * i; box('shelf.' + i, 'glass', x0 + 0.009, x1 - 0.009, y0 + 0.1, y1 - 0.0134, z, z + 0.008, 0, kG, SJ); put(i, z + 0.0081, z + st - 0.01, y0 + 0.12, y1 - 0.04); }
      return done({ clearance: { front: 0.9, back: 0.75, side: 0 } });
    },
  });

  // ---- cases on the wall --------------------------------------------------------------------------------------
  const WALLC = ['cabinet', 'grid', 'columns', 'shutters'];
  F.family({
    id: 'wallcase', name: 'Wall showcases', kind: 'shelving', budget: { l0: 60000, l1: 1800 },
    slots: { look: WALLC, finish: ['wood', 'painted'], goods: ['jewelry', 'watches', 'models', 'silver'], species: Object.keys(SPECIES) },
    dims: { w: () => [0.8, 1.9], d: () => [0.34, 0.44], h: () => [1.95, 2.3] }, rules: () => [],
    styles: { jeweler: { look: WALLC, goods: ['jewelry', 'watches', 'silver'] }, toys: { look: WALLC, goods: ['models'] }, classic: { look: ['cabinet', 'columns', 'shutters', 'grid'], finish: ['wood'] }, modern: { look: ['grid', 'cabinet', 'shutters', 'columns'], finish: ['painted'] } },
    palette, details: (s) => ({ cabinet: ['base', 'door'], grid: ['base', 'bar'], columns: ['base', 'column'], shutters: ['base', 'shutter'] })[s.look].concat(['side', 'back', 'cornice', 'shelf', 'glass', 'goods']),
    build(s, lod, m) {
      const c = ctx(s, lod, m), { hi, N, R, Q, box, lathe, knob, x0, x1, y0, y1, H, W, bm, kB, up, al } = c, J = F.jewels(m, hi, R, c), kP = pad(s, R), kG = lin(0xe4f0f0), sh = s.look === 'shutters', a = x0 + (sh ? Math.min(0.17, W * 0.16) : 0.012), b = -a, zb = { cabinet: 0.8, grid: 0.5, columns: 0.72, shutters: 0.86 }[s.look], zt = H - 0.07, t = 0.024, yf = y0 + 0.07;
      box('base.kick', 'plastic', x0 + 0.04, x1 - 0.04, y0 + 0.06, y1 - 0.02, 0, 0.0705, 0, lin(0x242426), SJ); box('base', bm, x0 + 0.01, x1 - 0.01, y0 + 0.018, y1, 0.07, zb - 0.0245, 0, kB, up); box('base.top', bm, x0, x1, y0, y1 - 0.0004, zb - 0.025, zb, N(0.003, 0), kB, c.g(AL));
      const n = Math.max(2, Math.round(W / 0.45)), w = (W - 0.04) / n; for (let i = 0; i < N(n, 1); i++) { const p = x0 + 0.02 + i * w + 0.004, q = hi ? p + w - 0.008 : x1 - 0.024; if (s.look === 'grid') { for (let j = 0; j < N(2, 1); j++) { const h = (zb - 0.115) / 2, z = 0.082 + j * h; box(`base.drawer.${i}.${j}`, bm, p, q, y0 + 0.004, y0 + 0.0185, z, hi ? z + h - 0.008 : zb - 0.04, N(0.002, 0), kB, c.g(AL)); if (hi) { const zt9 = z + h - 0.008, cx = (p + q) / 2, zm = z + h / 2; for (const [e, f, u, v] of [[p + 0.018, q - 0.018, z + 0.018, z + 0.03], [p + 0.018, q - 0.018, zt9 - 0.03, zt9 - 0.018], [p + 0.018, p + 0.03, z + 0.0295, zt9 - 0.0295], [q - 0.03, q - 0.018, z + 0.0295, zt9 - 0.0295]]) box(`base.drawer.${i}.${j}`, bm, e, f, y0 - 0.0005, y0 + 0.0045, u, v, 0, kB, SJ); for (const e of [-1, 1]) { const kx = cx + e * (q - p) * 0.27; knob(`base.knob.${i}.${j}`, kx, y0 + 0.0045, zm, lin(BRASS), 0.0105); lathe(`base.knob.${i}.${j}`, 'brass', [kx, y0 + 0.0045, zm], FW, [[0, 0.017], [0.0034, 0.0155]], 14, lin(BRASS)); } box('base.card', 'brass', cx - 0.034, cx + 0.034, y0 + 0.0005, y0 + 0.0045, zm - 0.017, zm + 0.019, 0, lin(BRASS), SJ); box('base.card', 'paper', cx - 0.028, cx + 0.028, y0 - 0.0015, y0 + 0.002, zm - 0.012, zm + 0.013, 0, lin(0xf4eede), SJ); } } continue; } box('door.' + i, bm, p, q, y0 + 0.004, y0 + 0.0185, 0.082, zb - 0.04, N(0.002, 0), kB, c.g({ grain: Z })); if (hi) { for (const [e, f, u, v] of [[p + 0.02, q - 0.02, 0.11, 0.135], [p + 0.02, q - 0.02, zb - 0.095, zb - 0.07], [p + 0.02, p + 0.045, 0.1345, zb - 0.0945], [q - 0.045, q - 0.02, 0.1345, zb - 0.0945]]) box('door.' + i, bm, e, f, y0 - 0.001 + 0.0005, y0 + 0.0045, u, v, 0, kB, SJ); knob('door.knob.' + i, i % 2 ? p + 0.032 : q - 0.032, y0 + 0.0005, zb - 0.16, lin(BRASS), 0.011); } }
      for (const [i, x] of [[0, a], [1, b - t]]) box('side.' + i, bm, x, x + t, yf, y1, zb - 0.0005, zt + 0.0005, 0, kB, up);
      const ia = a + t - 0.001, ib = b - t + 0.001; const soft = s.look === 'grid' && s.goods !== 'models'; box('back', soft ? bm : s.goods === 'models' ? 'gloss' : 'velvet', ia, ib, y1 - 0.012, y1 - 0.002, zb - 0.0004, zt, 0, soft || s.goods === 'models' ? kB.map((v) => v * 0.8) : kP, SJ);
      box('cornice', bm, x0, x1, y0 + 0.03, y1 - 0.0004, zt, H, N(0.008, 0), kB, c.g(AL)); if (hi) box('cornice.lamp', 'lamp', ia + 0.02, ib - 0.02, yf + 0.03, yf + 0.055, zt - 0.012, zt + 0.0003, 0, lin(0xfff4e0), SJ);
      const tall = s.goods === 'models' ? 0.27 : s.goods === 'silver' ? 0.34 : s.goods === 'watches' ? 0.2 : 0.26, ns = Math.max(2, Math.floor((zt - 0.02 - zb) / tall)), st = (zt - 0.02 - zb) / ns;
      for (let i = 0; i < ns; i++) { const z = zb + i * st, wood = s.look === 'grid' || s.look === 'columns'; if (i) box('shelf.' + i, wood ? bm : 'glass', ia, ib, yf + 0.03, y1 - 0.0115, z - 0.01, z, 0, wood ? kB : kG, wood ? al : SJ);
        if (s.look === 'grid') { const nc = Math.max(2, Math.round((ib - ia) / 0.4)), cw = (ib - ia) / nc; for (let j = 0; j < nc; j++) { if (j) box('bar.' + j, bm, ia + j * cw - 0.008, ia + j * cw + 0.008, yf + 0.031, y1 - 0.0116, z - 0.0004, z + st - 0.0096, 0, kB, SJ); const e = ia + j * cw + 0.03, f = ia + (j + 1) * cw - 0.03; if (soft && hi) { const a9 = ia + j * cw + 0.014, w9 = cw - 0.028, z9 = z + 0.008, h9 = st - 0.028; F.sheet(m, hi, 'back.pad', 'velvet', (u, v) => { const g = Math.pow(Math.sin(PI * (0.04 + 0.92 * u)) * Math.sin(PI * (0.04 + 0.92 * v)), 0.42); return [a9 + w9 * u, y1 - 0.0128 - 0.02 * Math.max(0, g - 0.18), z9 + h9 * (1 - v)]; }, kP, { nu: 8, nv: 6, t: 0.004 }); } if (s.goods === 'models' || s.goods === 'silver') Q.lay('goods.' + i, s.goods, e, f, yf + 0.05, y1 - 0.03, z, z + st - 0.03); else J.row('goods.' + i, s.goods, e, f, (yf + 0.03 + y1) / 2, z, z + st - 0.02, kP); } }
        else if (s.goods === 'models' || s.goods === 'silver') Q.lay('goods.' + i, s.goods, ia + 0.03, ib - 0.03, yf + 0.05, y1 - 0.03, z, z + st - 0.03); else J.row('goods.' + i, s.goods, ia + 0.03, ib - 0.03, (yf + 0.03 + y1) / 2, z, z + st - 0.02, kP); }
      if (s.look === 'columns') for (const [i, x] of [[0, a + 0.02], [1, b - 0.02]]) { lathe('column.' + i, bm, [x, y0 + 0.055, zb - 0.0011], Z, [[0, 0.03], [0.02, 0.03], [0.03, 0.021], [zt - zb - 0.03, 0.018], [zt - zb - 0.02, 0.028], [zt - zb + 0.001, 0.028]], N(14, 6), kB); }
      if (sh) for (const [i, x, e] of [[0, x0, a + 0.0005], [1, b - 0.0005, x1]]) { box('shutter.' + i, bm, x, e, yf + 0.004, yf + 0.024, zb - 0.0004, zt + 0.0004, 0, kB, up); if (hi) { const ns2 = Math.floor((zt - zb - 0.12) / 0.045); for (let j = 0; j < ns2; j++) box('shutter.slat.' + i, bm, x + 0.022, e - 0.022, yf - 0.003, yf + 0.0045, zb + 0.06 + j * 0.045, zb + 0.09 + j * 0.045, 0, kB.map((v) => v * 0.92), SJ); } }
      const nd = s.look === 'grid' ? 1 : W > 1.15 ? 2 : 1; if (hi) { box('glass', 'glass', ia, ib, yf + 0.006, yf + 0.011, zb - 0.0004, zt + 0.0004, 0, kG, PANE); for (let i = 0; i < nd; i++) { const e = ia + ((ib - ia) * i) / nd, f = ia + ((ib - ia) * (i + 1)) / nd, z0 = zb + 0.002, z1 = zt - 0.002; for (const [p, q, u, v] of [[e + 0.002, f - 0.002, z0, z0 + 0.03], [e + 0.002, f - 0.002, z1 - 0.03, z1], [e + 0.002, e + 0.03, z0 + 0.0295, z1 - 0.0295], [f - 0.03, f - 0.002, z0 + 0.0295, z1 - 0.0295]]) box('glass.frame.' + i, bm, p, q, yf - 0.004, yf + 0.0065, u, v, 0, kB, SJ); } } else box('glass', bm, ia, ib, yf - 0.004, yf + 0.011, zb - 0.0004, zb + 0.03, 0, kB, SJ);
      return done({ wall: true });
    },
  });

  // ---- trying a ring on ----------------------------------------------------------------------------------------
  F.family({
    id: 'ringdesk', name: 'Ring desks', kind: 'table', budget: { l0: 16000, l1: 700 },
    slots: { look: ['writing', 'pedestal', 'round', 'slab'], finish: ['wood', 'painted'], species: Object.keys(SPECIES) },
    dims: { w: (s) => (s.look === 'round' ? [0.9, 1.1] : [1.1, 1.5]), d: (s) => (s.look === 'round' && s.w ? [s.w, s.w] : [0.62, 0.74]), h: () => [0.74, 0.78] },
    rules: () => [], styles: { jeweler: { look: ['writing', 'pedestal', 'round', 'slab'] }, classic: { look: ['writing', 'pedestal', 'round'], finish: ['wood'] }, modern: { look: ['slab', 'round', 'writing'] } },
    palette, details: (s) => ({ writing: ['leg', 'apron'], pedestal: ['case', 'drawer'], round: ['column', 'foot'], slab: ['end'] })[s.look].concat(['top', 'mat', 'goods', 'mirror']),
    build(s, lod, m) {
      const c = ctx(s, lod, m), { hi, N, R, box, lathe, rod, corners, knob, x0, x1, y0, y1, D, H, W, bm, kB, kW, up, al } = c, J = F.jewels(m, hi, R, c), kP = pad(s, R), kT = lin(BRASS);
      if (s.look === 'round') { lathe('top', s.species, [0, 0, H - 0.028], Z, [[0, W / 2 - 0.006], [0.006, W / 2 - 0.0001], [0.028, W / 2 - 0.003]], N(36, 12), kW, { as: { sharp: true } }); lathe('column', bm, [0, 0, 0.055], Z, [[0, 0.09], [0.08, 0.05], [0.14, 0.066], [0.3, 0.036], [H - 0.17, 0.06], [H - 0.0825, 0.1]], N(18, 8), kB); lathe('foot', bm, [0, 0, 0], Z, [[0, W * 0.3], [0.025, W * 0.3], [0.0555, W * 0.2]], N(28, 10), kB); }
      else {
        box('top', s.species, x0, x1, y0, y1, H - 0.03, H, N(0.005, 0), kW, AL);
        if (s.look === 'writing') { for (const [x, y, i] of corners(x0 + 0.05, x1 - 0.05, y0 + 0.05, y1 - 0.05)) lathe('leg.' + i, bm, [x, y, 0], Z, [[0, 0.013], [0.05, 0.02], [0.07, 0.014], [H - 0.2, 0.027], [H - 0.15, 0.03], [H - 0.0295, 0.03]], N(12, 5), kB); box('apron', bm, x0 + 0.058, x1 - 0.058, y0 + 0.058, y1 - 0.058, H - 0.1, H - 0.0295, 0, kB, al); if (hi) for (const i of [0, 1]) { const a = i ? 0.02 : x0 + 0.09; box('apron.drawer.' + i, bm, a, a + W / 2 - 0.11, y0 + 0.049, y0 + 0.0585, H - 0.092, H - 0.04, 0, kB, SJ); knob('apron.knob.' + i, a + W / 4 - 0.055, y0 + 0.0495, H - 0.066, kT, 0.01); } }
        else if (s.look === 'pedestal') for (const [i, a] of [[0, x0 + 0.03], [1, x1 - 0.39]]) { box('case.' + i, bm, a, a + 0.36, y0 + 0.05, y1 - 0.03, 0.0, H - 0.0295, 0, kB, up); for (let j = 0; j < N(3, 1); j++) { const h = (H - 0.1) / 3, z = 0.055 + j * h; box(`drawer.${i}.${j}`, bm, a + 0.012, a + 0.348, y0 + 0.036, y0 + 0.0505, z, hi ? z + h - 0.01 : H - 0.05, N(0.002, 0), kB, c.g(AL)); if (hi) knob(`drawer.knob.${i}.${j}`, a + 0.18, y0 + 0.0365, z + h / 2, kT, 0.012); } }
        else { for (const [i, x] of [[0, x0 + 0.05], [1, x1 - 0.1]]) box('end.' + i, bm, x, x + 0.05, y0 + 0.05, y1 - 0.05, 0, H - 0.0295, N(0.003, 0), kB, c.g({ grain: Z })); box('end.rail', bm, x0 + 0.0995, x1 - 0.0995, -0.012, 0.012, H - 0.22, H - 0.0296, 0, kB, al); }
      }
      // (a velvet mat, a tray of rings, a mirror to look in, a lamp to see by)
      const e = s.look === 'round' ? W * 0.33 : x1 - 0.14; box('mat', 'velvet', -0.17, 0.17, -0.12, 0.12, H - 0.0005, H + 0.005, 0, kP, SJ); J.row('goods', 'rings', -0.09, 0.09, 0.0, H + 0.005, H + 0.2, kP.map((v) => v * 1.3 + 0.02));
      lathe('mirror', 'brass', [-e, 0.06, H - 0.0005], Z, [[0, 0.055], [0.014, 0.05]], N(16, 6), kT); rod('mirror', 'brass', [-e, 0.06, H + 0.013], [-e, 0.06, H + 0.17], 0.007, kT, { n: N(8, 4) }); const u = K.unit([0.25, -1, 0.18]); lathe('mirror', 'brass', [-e, 0.066, H + 0.25], u, [[0, 0.095], [0.012, 0.095]], N(24, 8), kT); if (hi) lathe('mirror', 'mirror', [-e + u[0] * 0.0118, 0.066 + u[1] * 0.0118, H + 0.25 + u[2] * 0.0118], u, [[0, 0.084], [0.0022, 0.084]], 24, lin(0xe8f0f2));
      if (hi) { lathe('lamp', 'brass', [e, 0.08, H - 0.0005], Z, [[0, 0.06], [0.016, 0.055]], 16, kT); rod('lamp', 'brass', [e, 0.08, H + 0.015], [e, 0.08, H + 0.27], 0.008, kT, { n: 8 }); } else box('lamp', 'brass', e - 0.03, e + 0.03, 0.05, 0.11, H - 0.0005, H + 0.27, 0, kT, SJ); lathe('lamp', 'fabric', [e, 0.08, H + 0.255], Z, [[0, 0.085], [0.12, 0.052]], N(18, 6), lin(0xf4e8cc));
      return done({ clearance: { front: 0.75, back: 0.75, side: 0.3 } });
    },
  });

  // ---- the safe --------------------------------------------------------------------------------------------------
  F.family({
    id: 'jewelsafe', name: 'Safes', kind: 'fixture', budget: { l0: 6000, l1: 300 },
    slots: { look: ['antique', 'modern', 'tall', 'pair'], tone: ['green', 'black', 'gray', 'navy'] },
    dims: { w: () => [0.66, 0.92], d: () => [0.6, 0.72], h: (s) => (s.look === 'tall' ? [1.5, 1.75] : [1.1, 1.4]) },
    rules: () => [], styles: { classic: { look: ['antique', 'pair', 'tall'], tone: ['green', 'black', 'navy'] }, modern: { look: ['modern', 'tall', 'pair'], tone: ['gray', 'black'] } },
    palette: (s, r) => ({ seed: Math.floor(r() * 1e9) }), details: () => ['body', 'door', 'hinge', 'dial', 'handle'],
    build(s, lod, m) {
      const hi = lod === 0, N = (a, b) => (hi ? a : b), T = F.kitTools(m, hi), { box, lathe, rod } = T, x1 = F.shopKit.half(s.w), x0 = -x1, y1 = s.d / 2, y0 = -y1 + 0.06, H = s.h, k = lin({ green: 0x24382e, black: 0x222326, gray: 0x7a8084, navy: 0x22304a }[s.tone]), old = s.look === 'antique', kT = lin(old ? BRASS : 0xc8ccd0), mt = old ? 'brass' : 'chrome';
      if (old) { for (const [x, y, i] of T.corners(x0 + 0.08, x1 - 0.08, y0 + 0.08, y1 - 0.08)) lathe('foot.' + i, 'iron', [x, y, 0], Z, [[0, 0.045], [0.02, 0.05], [0.0905, 0.03]], N(14, 6), lin(IRON)); } else box('foot', 'plastic', x0 + 0.03, x1 - 0.03, y0 + 0.03, y1 - 0.03, 0, 0.0905, 0, lin(0x1e1e20), SJ);
      box('body', 'powder', x0, x1, y0, y1, 0.09, H, N(0.012, 0), k); const doors = s.look === 'pair' ? [[0.13, H * 0.5], [H * 0.53, H - 0.04]] : [[0.14, H - 0.05]];
      doors.forEach(([a, b], i) => { const p = x0 + 0.045, q = x1 - 0.045, z = (a + b) / 2, f = y0 - 0.03; box('door.' + i, 'powder', p, q, f, y0 + 0.0005, a, b, N(0.006, 0), k.map((v) => v * 1.12)); for (const [j, h] of [[0, a + (b - a) * 0.18], [1, b - (b - a) * 0.18]]) rod(`hinge.${i}.${j}`, mt, [p - 0.012, f + 0.016, h - 0.05], [p - 0.012, f + 0.016, h + 0.05], 0.015, kT, { n: N(10, 4) });
        if (hi && old) for (const [u, v, g, h] of [[p + 0.04, q - 0.04, a + 0.04, a + 0.048], [p + 0.04, q - 0.04, b - 0.048, b - 0.04], [p + 0.04, p + 0.048, a + 0.0475, b - 0.0475], [q - 0.048, q - 0.04, a + 0.0475, b - 0.0475]]) box('line.' + i, 'brass', u, v, f - 0.001, f + 0.004, g, h, 0, kT, SJ);
        const pr = s.look === 'pair'; lathe('dial.' + i, mt, [pr ? -0.13 : 0.02, f + 0.0005, pr ? z : z + (b - a) * 0.14], FW, [[0, 0.046], [0.012, 0.046], [0.013, 0.026], [0.032, 0.024]], N(22, 8), kT); const hz = pr ? z : z - (b - a) * 0.1, hx = pr ? 0.09 : 0.02; lathe('handle.' + i, mt, [hx, f + 0.0005, hz], FW, [[0, 0.03], [0.03, 0.022]], N(14, 6), kT); if (hi) for (let j = 0; j < 5; j++) { const t = (j * 2 * PI) / 5 + 0.3; rod('handle.' + i, mt, [hx + Math.cos(t) * 0.013, f - 0.022, hz + Math.sin(t) * 0.013], [hx + Math.cos(t) * 0.1, f - 0.022, hz + Math.sin(t) * 0.1], 0.0075, kT, { n: 7 }); } });
      return done({});
    },
  });
})();
