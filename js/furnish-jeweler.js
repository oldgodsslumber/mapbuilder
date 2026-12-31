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
    // trays of pastry, one kind to a tray (F.pastryTray)
    const pastries = (n, x0, x1, y0, y1, z) => {
      const nt = Math.max(2, Math.round((x1 - x0) / 0.32)), w = (x1 - x0) / nt, j0 = Math.floor(R() * 9), fr = { o: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] };
      for (let i = 0; i < nt; i++) {
        const a = x0 + i * w + 0.007, b = a + w - 0.014, dark = i % 2, kb = lin(pick([0xc8843a, 0xb87430, 0xd89a4a], R)); box(n, dark ? 'gloss' : 'maple', a, b, y0, y1, z - 0.0006, z + 0.009, 0, lin(dark ? 0x2a2c30 : 0xc8a070), SJ); if (!hi) { box(n, 'food', a + 0.015, b - 0.015, y0 + 0.015, y1 - 0.015, z + 0.0085, z + 0.0465, 0, kb, SJ); continue; }
        F.pastryTray(m, n, fr, a, b, y0, y1, z + 0.009, i + j0, R);
      }
    };
    // the sweet counter: each tray one kind, its name and price on a card. Fudge is a poured slab, its top
    // combed in swirls that run on from piece to piece, cut in squares; chocolates sit in fluted paper cups.
    //   [name, body, lower layer (0 none), swirl, topping, its color, price]
    const FUDGE = [['CHOCOLATE', 0x3c2015, 0, 0x6a4028, '', 0], ['VANILLA', 0xe6cf9e, 0, 0xf6ead0, '', 0], ['MAPLE WALNUT', 0xb47c44, 0, 0xcf9d62, 'walnut', 0x7a4a24], ['ROCKY ROAD', 0x452518, 0, 0x5e3624, 'marsh', 0xf8f2e8], ['PEANUT BUTTER', 0xc8924e, 0x3c2015, 0xe0b374, '', 0], ['MINT', 0xa6d0ac, 0x3c2015, 0xcfe8d0, '', 0], ['RASPBERRY', 0xf0dccb, 0x4a281a, 0xc03a58, '', 0], ['COOKIES CREAM', 0xefe7d8, 0, 0xfaf6ee, 'cookie', 0x2a1e1a], ['SEA SALT', 0x6a3a1c, 0x3c2015, 0x96602e, 'salt', 0xfaf8f2]];
    const CHOCS = [['TRUFFLES', 0x3a2016, 0x24140e, 'ball'], ['PRALINE', 0x6a3e24, 0xe8cfa0, 'square'], ['CARAMEL', 0x7a4a28, 0xc88a3c, 'dome'], ['MINT', 0x2e1a12, 0x8cc49a, 'square'], ['RASPBERRY', 0xf0e2cc, 0xc03a58, 'dome'], ['WALNUT', 0x4a2a1a, 0x9a6434, 'nut']];
    const ring = (a, b, c, d, z, r) => [[b - r, c], [b, c + r], [b, d - r], [b - r, d], [a + r, d], [a, d - r], [a, c + r], [a + r, c]].map(([x, y]) => [x, y, z]);
    const up1 = (k, s) => k.map((v) => Math.min(1, v * s)), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), hash = (v) => { const q = Math.sin(v * 12.9898) * 43758.5453; return q - Math.floor(q); };
    const dish = (n, L, a, b, c, d, z, kp) => { const k = lin(0xd4d8da), kd = lin(0xa8acb0); L.skin(n, 'aluminum', [ring(a + 0.004, b - 0.004, c + 0.004, d - 0.004, z - 0.0006, 0.01), ring(a, b, c, d, z + 0.015, 0.012), ring(a + 0.0035, b - 0.0035, c + 0.0035, d - 0.0035, z + 0.015, 0.011), ring(a + 0.007, b - 0.007, c + 0.007, d - 0.007, z + 0.005, 0.009)], (i) => (i === 3 ? kd : k), false, true); box(n + '.paper', 'paper', a + 0.012, b - 0.012, c + 0.012, d - 0.012, z + 0.0045, z + 0.0085, 0, lin(kp), { as: { joint: true, sharp: true } }); };
    const fudge = (n, L, a, b, c, d, z, f, seed, big) => {
      const [name, body, low, swirl, top, kt] = FUDGE[f], kb = lin(body), kl = lin(low || body), ks = lin(swirl), k9 = lin(kt || 0xffffff), c1 = c + 0.034, nx = 3, ny = Math.max(1, Math.round((d - 0.014 - c1) / 0.082)), cw = (b - a - 0.03) / nx, cd = (d - 0.012 - c1) / ny, z0 = z + 0.008, H0 = 0.044;
      // (how the paddle went: long S curves across the whole slab)
      const comb = (x, y) => Math.sin((y - c) * 118 + 1.7 * Math.sin((x - a) * 34 + seed) + seed * 2), high = (x, y) => 0.0029 + 0.0015 * comb(x, y), gone = hash(seed + 5) < 0.6 ? Math.floor(hash(seed + 9) * nx) : -1;
      for (let p = 0; p < nx; p++) for (let q = 0; q < ny; q++) {
        if (q === 0 && p === gone && ny > 1) { for (let i = 0; i < 5; i++) { const r = 0.0022 + 0.002 * hash(seed + i); lathe(n, 'gloss', [a + 0.015 + (p + 0.2 + 0.6 * hash(seed + i * 3)) * cw, c1 + (0.2 + 0.6 * hash(seed + i * 7)) * cd, z0], Z, [[0, r], [r * 1.2, r * 0.5]], 5, i % 2 ? kb : kl); } continue; }
        const e = 0.0016, s = p * 7 + q * 3 + seed, jx = 0.0014 * (hash(s) - 0.5), jy = 0.003 * (hash(s + 2) - 0.5), u0 = a + 0.015 + p * cw + e + jx, u1 = a + 0.015 + (p + 1) * cw - e + jx, v0 = c1 + q * cd + e + jy, v1 = c1 + (q + 1) * cd - e + jy, zt = z0 + H0, zl = z0 + H0 * 0.42, R4 = (zz, i = 0) => ring(u0 + i, u1 - i, v0 + i, v1 - i, zz, 0.0028), cut = up1(kb, 0.9), cl = up1(kl, 0.9);
        L.skin(n, 'gloss', low ? [R4(z0, 0.0006), R4(zl), R4(zl + 0.0005), R4(zt - 0.004), R4(zt, 0.0022)] : [R4(z0, 0.0006), R4(zt - 0.004), R4(zt, 0.0022)], low ? (i) => (i < 2 ? cl : i < 4 ? cut : kb) : (i) => (i < 2 ? cut : kb), false, true);
        const g = big ? 5 : 7, i0 = 0.0024, rows = Array.from({ length: g + 1 }, (_, i) => Array.from({ length: g + 1 }, (_, j) => { const x = u0 + i0 + ((u1 - u0 - 2 * i0) * j) / g, y = v0 + i0 + ((v1 - v0 - 2 * i0) * i) / g, rim = i === 0 || j === 0 || i === g || j === g; return [x, y, zt + (rim ? 0.0013 : high(x, y))]; }));
        L.sheet(n + '.top', 'gloss', rows, (i, j) => { const [x, y] = rows[i][j], t = comb(x, y); return mix(up1(kb, 0.94), ks, Math.max(0, Math.min(1, t * 0.9 + 0.35))); }, Z);
        if (!top) continue; const N = { walnut: 3, marsh: big ? 4 : 6, cookie: big ? 5 : 7, salt: big ? 5 : 9 }[top];
        for (let i = 0; i < N; i++) { const x = u0 + (0.16 + 0.68 * ((i * 0.618 + hash(s + 4)) % 1)) * (u1 - u0), y = v0 + (0.16 + (0.68 * (i + 0.5)) / N) * (v1 - v0), h = hash(s + i * 5), w = zt + high(x, y) - 0.0011, up = up1(k9, 0.85 + 0.3 * h), J9 = { caps: [false, true], as: { joint: true, solid: false } };
          if (top === 'walnut') for (const o of [-1, 1]) { const t = h * PI, r = 0.0062; lathe(n, 'food', [x + Math.cos(t) * o * 0.0052, y + Math.sin(t) * o * 0.0052, w], Z, [[0, r], [0.0042, r * 0.94], [0.0072, r * 0.5]], 7, o > 0 ? up : up1(up, 0.8), J9); }
          else if (top === 'marsh') { if (i % 3 === 2) lathe(n, 'food', [x, y, w], Z, [[0, 0.005], [0.004, 0.0046], [0.006, 0.0022]], 6, lin(0xb07a40), J9); else lathe(n, 'food', [x, y, w], K.unit([h - 0.5, 0.4 - h, 1]), [[-0.001, 0.0066], [0.0062, 0.007], [0.0082, 0.005]], 9, k9, J9); }
          else if (top === 'cookie') lathe(n, 'food', [x, y, w], K.unit([h - 0.5, 0.5 - hash(s + i), 1.4]), [[-0.001, 0.0045 + 0.003 * h], [0.0052, 0.004 + 0.002 * h]], 5, up1(k9, 0.8 + 0.7 * h), J9);
          else lathe(n, 'gloss', [x, y, w], Z, [[0, 0.0019], [0.0034, 0.0014]], 4, k9, J9); }
      }
      L.card(n, (a + b) / 2, c + 0.016, z + 0.0082, 0.085, name, F.JP ? 680 + (f % 4) * 100 + '円' : '$' + (6 + (f % 4)));
    };
    const chocs = (n, L, a, b, c, d, z, f, seed, big) => {
      const nx = Math.max(3, Math.floor((b - a - 0.03) / (big ? 0.054 : 0.047))), c1 = c + 0.034, ny = Math.max(1, Math.floor((d - 0.012 - c1) / (big ? 0.054 : 0.047))), cw = (b - a - 0.028) / nx, cd = (d - 0.012 - c1) / ny, z0 = z + 0.008, two = (f + 1 + Math.floor(hash(seed) * 4)) % CHOCS.length;
      for (let p = 0; p < nx; p++) for (let q = 0; q < ny; q++) {
        const s = p * 7 + q * 3 + seed; if (q === 0 && hash(s + 1) < 0.14) continue; // (some sold from the front)
        const [, body, alt, form] = CHOCS[f === two || p < nx - 2 ? f : two], kb = lin(body), ka = lin(alt), x = a + 0.014 + (p + 0.5) * cw, y = c1 + (q + 0.5) * cd, t = z0 + 0.0022, turn = hash(s) * PI;
        const kc = lin([0xd8b45a, 0xf6efe0, 0x7a4a30][Math.floor(seed) % 3]), kd = up1(kc, 0.72), rim = [[0.0128, z0 + 0.0006], [0.0222, z0 + 0.0088]].map(([r, zz]) => Array.from({ length: 13 }, (_, i) => { const g = turn - (i * PI) / 6, rr = r * (i % 2 ? 1 : 0.86); return [x + Math.cos(g) * rr, y + Math.sin(g) * rr, zz]; }));
        L.sheet(n + '.cup', 'paper', rim, (i, j) => (j % 2 ? kc : kd), [-Math.cos(turn - PI), -Math.sin(turn - PI), 0.6]);
        const line = (P, w, up) => { const V = P.map(([u, v, h], i) => { const q = P[Math.min(P.length - 1, i + 1)], o = P[Math.max(0, i - 1)], l = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1, e = [-(q[1] - o[1]) / l * w, (q[0] - o[0]) / l * w]; return [[u - e[0], v - e[1], h], [u + e[0], v + e[1], h]]; }); L.sheet(n + '.ice', 'gloss', V, () => ka, Z); }, OPEN = { caps: [false, true], as: { joint: true, solid: false } };
        if (form === 'square') { const w = 0.0122, R4 = (i, zz) => ring(x - w + i, x + w - i, y - w + i, y + w - i, zz, 0.0026 - i * 0.3); L.skin(n, 'gloss', [R4(0.0004, t), R4(0.0004, t + 0.0135), R4(0.0022, t + 0.0158)], () => kb, false, true); for (let i = 0; i < 3; i++) line([[x - 0.0088 + i * 0.006, y - 0.0086, t + 0.0163], [x - 0.0036 + i * 0.006, y + 0.0086, t + 0.0163]], 0.00155); }
        else { const nut = form === 'nut', ball = form === 'ball'; lathe(n, ball ? 'food' : 'gloss', [x, y, t], Z, ball ? [[0, 0.0098], [0.0085, 0.0135], [0.0165, 0.0106], [0.021, 0.0035]] : [[0, 0.0126], [0.0085, 0.0126], [0.0138, 0.0088], [0.0162, 0.003]], 9, ball ? up1(kb, 0.9 + 0.25 * hash(s + 3)) : kb, OPEN);
          if (nut) for (const o of [-1, 1]) lathe(n, 'food', [x + Math.cos(turn) * o * 0.0036, y + Math.sin(turn) * o * 0.0036, t + 0.0135], Z, [[0, 0.0052], [0.0056, 0.0026]], 6, o > 0 ? ka : up1(ka, 0.82), OPEN);
          else if (!ball) line(Array.from({ length: 7 }, (_, i) => { const g = turn + i * 1.1, r = 0.0086 - i * 0.0012; return [x + Math.cos(g) * r, y + Math.sin(g) * r, t + 0.0144 + i * 0.0004]; }), 0.0016); }
      }
      L.card(n, (a + b) / 2, c + 0.016, z + 0.0082, 0.085, CHOCS[f][0], F.JP ? 240 + (f % 3) * 40 + '円' : '$' + (2 + (f % 3)));
    };
    // trays of chocolates, or fudge in blocks
    const trays = (n, kind, x0, x1, y0, y1, z, big) => {
      if (kind === 'cheese') { cheeses(n, x0, x1, y0, y1, z); return; } if (kind === 'pastry') { pastries(n, x0, x1, y0, y1, z); return; } const nt = Math.max(1, Math.round((x1 - x0) / 0.33)), w = (x1 - x0) / nt, L9 = F.larder(m), at9 = Math.floor(R() * 60);
      for (let i = 0; i < nt; i++) { const a = x0 + i * w + 0.008, b = a + w - 0.016, base = lin(pick([0x3a2016, 0x5a3420, 0x2e1a12, 0xd8b890, 0x6a4028], R)), alt = lin(pick([0xf0e4d0, 0xd8a0a8, 0x8a5a34, 0xc89a5a], R)); if (hi) dish(n, L9, a, b, y0, y1, z, kind === 'fudge' ? 0xd9b27c : [0xf0c8c4, 0xe8d3a6, 0xbfd8d4][(at9 + i) % 3]); else {  box(n, 'aluminum', a, b, y0, y1, z - 0.0006, z + 0.009, 0, lin(0xd8dadc), SJ); box(n, 'gloss', a + 0.01, b - 0.01, y0 + 0.01, y1 - 0.01, z + 0.0085, z + 0.03, 0, base, SJ); continue; }
        // (no two trays side by side the same)
        const own = kind === 'fudge' ? FUDGE : CHOCS, f = (at9 + i * (kind === 'fudge' ? 4 : 5)) % own.length, seed = i * 3.7 + at9 + z * 9; (kind === 'fudge' ? fudge : chocs)(n, L9, a, b, y0, y1, z, f, seed, big); }
    };
    return { row, trays };
  };
  const pad = (s, R) => lin(pick(PAD, R));

  // ---- the counter ------------------------------------------------------------------------------------------
  const CASES = ['panelled', 'legs', 'drawers', 'tower'];
  F.family({
    id: 'showcase', name: 'Glass showcases', kind: 'counter', budget: { l0: 75000, l1: 1200 },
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
      box('glass.top', 'glass.case', x0, x1, y0, y1, zt, H, N(0.002, 0), kG); if (hi) { for (const [i, y] of [[0, y0 + p], [1, y1 - p]]) box('post.rail.' + i, mt, x0 + 0.0124, x1 - 0.0124, y - 0.005, y + 0.005, zt - 0.01, zt + 0.0004, 0, kT, SJ); box('glass.front', 'glass.case', x0 + 0.0125, x1 - 0.0125, y0 + 0.004, y0 + 0.009, zd - 0.0004, zt - 0.0098, 0, kG, PANE); for (const [i, x] of [[0, x0 + 0.004], [1, x1 - 0.009]]) box('glass.side.' + i, 'glass.case', x, x + 0.005, y0 + 0.0125, y1 - 0.0125, zd - 0.0004, zt + 0.0004, 0, kG, PANE); box('case.slide.0', bm, x0 + 0.0125, 0.02, y1 - 0.014, y1 - 0.008, zd - 0.0004, zt - 0.0098, 0, kB, SJ); box('case.slide.1', bm, -0.02, x1 - 0.0125, y1 - 0.0075, y1 - 0.0015, zd - 0.0003, zt - 0.0099, 0, kB, SJ); }
      const big = W * (s.look === 'tower' ? 3 : s.look === 'legs' ? 1 : 2) > 4; // (a long case of many shelves: its goods in fewer corners)
      const put = (i, z, top, a, b) => { if (loose) c.Q.lay('goods.' + i, loose, x0 + 0.03, x1 - 0.03, a, b, z, top, { few: big }); else if (sweet) J.trays('goods.' + i, s.goods, x0 + 0.03, x1 - 0.03, a, b, z, big); else for (const [j, y] of b - a > 0.3 ? [[0, a + 0.08], [1, b - 0.08]] : [[0, (a + b) / 2]]) J.row('goods.' + i + '.' + j, s.goods, x0 + 0.04, x1 - 0.04, y, z, top, kP); };
      const levels = s.look === 'tower' ? 3 : s.look === 'legs' ? 1 : 2, st = (zt - zd - 0.004) / levels; put(0, zd + 0.0036, zd + st - 0.01, y0 + 0.03, y1 - 0.04);
      for (let i = 1; i < levels; i++) { const z = zd + st * i; box('shelf.' + i, 'glass.case', x0 + 0.009, x1 - 0.009, y0 + 0.1, y1 - 0.0134, z, z + 0.008, 0, kG, SJ); put(i, z + 0.0081, z + st - 0.01, y0 + 0.12, y1 - 0.04); }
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
      for (let i = 0; i < ns; i++) { const z = zb + i * st, wood = s.look === 'grid' || s.look === 'columns'; if (i) box('shelf.' + i, wood ? bm : 'glass.case', ia, ib, yf + 0.03, y1 - 0.0115, z - 0.01, z, 0, wood ? kB : kG, wood ? al : SJ);
        if (s.look === 'grid') { const nc = Math.max(2, Math.round((ib - ia) / 0.4)), cw = (ib - ia) / nc; for (let j = 0; j < nc; j++) { if (j) box('bar.' + j, bm, ia + j * cw - 0.008, ia + j * cw + 0.008, yf + 0.031, y1 - 0.0116, z - 0.0004, z + st - 0.0096, 0, kB, SJ); const e = ia + j * cw + 0.03, f = ia + (j + 1) * cw - 0.03; if (soft && hi) { const a9 = ia + j * cw + 0.014, w9 = cw - 0.028, z9 = z + 0.008, h9 = st - 0.028; F.sheet(m, hi, 'back.pad', 'velvet', (u, v) => { const g = Math.pow(Math.sin(PI * (0.04 + 0.92 * u)) * Math.sin(PI * (0.04 + 0.92 * v)), 0.42); return [a9 + w9 * u, y1 - 0.0128 - 0.02 * Math.max(0, g - 0.18), z9 + h9 * (1 - v)]; }, kP, { nu: 8, nv: 6, t: 0.004 }); } if (s.goods === 'models' || s.goods === 'silver') Q.lay('goods.' + i, s.goods, e, f, yf + 0.05, y1 - 0.03, z, z + st - 0.03); else J.row('goods.' + i, s.goods, e, f, (yf + 0.03 + y1) / 2, z, z + st - 0.02, kP); } }
        else if (s.goods === 'models' || s.goods === 'silver') Q.lay('goods.' + i, s.goods, ia + 0.03, ib - 0.03, yf + 0.05, y1 - 0.03, z, z + st - 0.03); else J.row('goods.' + i, s.goods, ia + 0.03, ib - 0.03, (yf + 0.03 + y1) / 2, z, z + st - 0.02, kP); }
      if (s.look === 'columns') for (const [i, x] of [[0, a + 0.02], [1, b - 0.02]]) { lathe('column.' + i, bm, [x, y0 + 0.055, zb - 0.0011], Z, [[0, 0.03], [0.02, 0.03], [0.03, 0.021], [zt - zb - 0.03, 0.018], [zt - zb - 0.02, 0.028], [zt - zb + 0.001, 0.028]], N(14, 6), kB); }
      if (sh) for (const [i, x, e] of [[0, x0, a + 0.0005], [1, b - 0.0005, x1]]) { box('shutter.' + i, bm, x, e, yf + 0.004, yf + 0.024, zb - 0.0004, zt + 0.0004, 0, kB, up); if (hi) { const ns2 = Math.floor((zt - zb - 0.12) / 0.045); for (let j = 0; j < ns2; j++) box('shutter.slat.' + i, bm, x + 0.022, e - 0.022, yf - 0.003, yf + 0.0045, zb + 0.06 + j * 0.045, zb + 0.09 + j * 0.045, 0, kB.map((v) => v * 0.92), SJ); } }
      const nd = s.look === 'grid' ? 1 : W > 1.15 ? 2 : 1; if (hi) { box('glass', 'glass.case', ia, ib, yf + 0.006, yf + 0.011, zb - 0.0004, zt + 0.0004, 0, kG, PANE); for (let i = 0; i < nd; i++) { const e = ia + ((ib - ia) * i) / nd, f = ia + ((ib - ia) * (i + 1)) / nd, z0 = zb + 0.002, z1 = zt - 0.002; for (const [p, q, u, v] of [[e + 0.002, f - 0.002, z0, z0 + 0.03], [e + 0.002, f - 0.002, z1 - 0.03, z1], [e + 0.002, e + 0.03, z0 + 0.0295, z1 - 0.0295], [f - 0.03, f - 0.002, z0 + 0.0295, z1 - 0.0295]]) box('glass.frame.' + i, bm, p, q, yf - 0.004, yf + 0.0065, u, v, 0, kB, SJ); } } else box('glass', bm, ia, ib, yf - 0.004, yf + 0.011, zb - 0.0004, zb + 0.03, 0, kB, SJ);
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
