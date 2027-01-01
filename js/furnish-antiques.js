// Antiques for the furniture catalog (VENUE_FIXTURES_PLAN.md 3): two families.
// `casegoods` is old case furniture, each piece with a stock slot on top (colors.stock: what stands on it,
// its own per copy): a dresser under its mirror, a hutch with its plates, a washstand with its bowl and
// pitcher, a trunk, a tall-case clock, a wardrobe, a rolltop desk. `curio` is the odd big things an
// antiques shop collects: a ship's anchor on its block, a carved ship model on a pedestal, a ship's
// figurehead on its wall bracket, a suit of armor on its stand, a carousel horse on its pole.
// Front toward -y, the floor z = 0 (the figurehead's back the wall, y = d/2). Loads after
// js/furnish-platform.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish;
  const K = MB.meshkit, lin = K.lin, pick = F.pick, SHARP = F.SHARP;

  // what stands on a top: a lamp, a vase, a box, books, a candlestick, a bowl (each its own colors)
  const CHINA = [0xf2f0ea, 0x2a4a8a, 0x6a8a7a, 0xc8b88a, 0x8a3a2a, 0xe8e0cc];
  const BOOK = [0x5a1e1c, 0x1e3a2a, 0x2a3550, 0x6a4a2e, 0x3a2a22, 0x8a6a3a];
  // (L0 only, inside x0..x1, y0..y1 and under hMax above z: a piece that doesn't fit is passed over)
  function topStock(T, RS, hi, x0, x1, y0, y1, z, hMax, tag = 'stock') {
    const { box, lathe } = T;
    if (!hi) return;
    const yc = (y0 + y1) / 2, hd = (y1 - y0) / 2 - 0.01;
    let x = x0 + 0.03;
    for (let i = 0; i < 8 && x < x1 - 0.08; i++) {
      const t = pick(['vase', 'box', 'books', 'candle', 'bowl', 'lamp', 'none'], RS), nm = tag + '.' + i;
      // its footprint across (w), half its depth (r) and its height (h)
      const S = { vase: [0.1, 0.05, 0.16 + 0.12 * RS()], box: [0.12 + 0.1 * RS(), 0.06, 0.06 + 0.04 * RS()], books: [0.2, 0.075, 0.035 * (2 + Math.floor(RS() * 3))], candle: [0.08, 0.04, 0.22], bowl: [0.18, 0.09, 0.07], lamp: [0.26, 0.13, 0.44], none: [0.06, 0, 0] }[t];
      const [w, r, h] = S;
      if (t === 'none' || x + w > x1 || r > hd || h > hMax) { x += 0.06; continue; }
      const xc = x + w / 2, k = lin(pick(t === 'books' ? BOOK : CHINA, RS));
      if (t === 'vase') lathe(nm, 'china', [xc, yc, z], [0, 0, 1], [[0, 0.03], [h * 0.4, 0.05], [h * 0.85, 0.022], [h, 0.03]], 12, k);
      else if (t === 'box') box(nm, 'walnut', x, x + w, yc - r, yc + r, z, z + h, 0.004, lin(pick([0x3a2418, 0x6a4a2e, 0x2a2a2c, 0x8a3a2a], RS)));
      else if (t === 'books') { const n = Math.round(h / 0.035); for (let j = 0; j < n; j++) { const d = 0.01 * (RS() - 0.5); box(nm + '.' + j, 'paper', x + d, x + w + d - 0.01 * j, yc - r, yc + r - 0.01 * j, z + j * 0.035, z + (j + 1) * 0.035, 0.002, lin(pick(BOOK, RS))); } }
      else if (t === 'candle') lathe(nm, 'brass', [xc, yc, z], [0, 0, 1], [[0, 0.04], [0.02, 0.04], [0.03, 0.012], [0.2, 0.012], [0.22, 0.02]], 10, lin(0xc9a14a));
      else if (t === 'bowl') lathe(nm, 'china', [xc, yc, z], [0, 0, 1], [[0, 0.04], [0.02, 0.06], [0.07, 0.09]], 14, k);
      else if (t === 'lamp') { lathe(nm, 'china', [xc, yc, z], [0, 0, 1], [[0, 0.06], [0.05, 0.07], [0.2, 0.05], [0.26, 0.015]], 12, k); lathe(nm + '.shade', 'fabric', [xc, yc, z + 0.26], [0, 0, 1], [[0, 0.13], [0.18, 0.08]], 14, lin(pick([0xf2ece0, 0xe8d8b8, 0x8a3a2a], RS))); }
      x += w + 0.04;
    }
  }

  // ---- casegoods ----------------------------------------------------------------------------------
  const CK = {
    dresser: { w: [0.9, 1.3], d: [0.45, 0.55], h: [1.7, 1.95] },
    hutch: { w: [1.0, 1.6], d: [0.45, 0.55], h: [1.9, 2.2] },
    washstand: { w: [0.7, 0.9], d: [0.4, 0.48], h: [0.75, 0.82] },
    trunk: { w: [0.8, 1.1], d: [0.45, 0.6], h: [0.5, 0.65] },
    clock: { w: [0.45, 0.55], d: [0.25, 0.32], h: [1.9, 2.2] },
    wardrobe: { w: [1.0, 1.4], d: [0.5, 0.6], h: [1.9, 2.2] },
    rolltop: { w: [1.2, 1.5], d: [0.7, 0.8], h: [1.1, 1.25] },
    quiltrack: { w: [0.8, 1.0], d: [0.35, 0.45], h: [0.8, 1.0] },
    // (a piece under a moving blanket, strapped: the back room's, waiting its turn)
    wrapped: { w: [0.8, 1.4], d: [0.5, 0.7], h: [0.8, 1.6] },
  };
  const SHOWN = Object.keys(CK).filter((k) => k !== 'wrapped');
  const PAINT = [0x6a8a7a, 0x8a2e24, 0xe0d8c0, 0x2a3a4a, 0x3a4a2e];
  F.family({
    id: 'casegoods', name: 'Antique case goods', kind: 'storage',
    budget: (s) => ({ l0: 46000, l1: 600 }),
    slots: { kind: Object.keys(CK), finish: ['stain', 'painted'] },
    dims: { w: (s) => CK[s.kind].w, d: (s) => CK[s.kind].d, h: (s) => CK[s.kind].h },
    rules: (s) => (s.finish === 'painted' && ['clock', 'rolltop'].includes(s.kind) ? ['a tall clock and a rolltop are never painted'] : []),
    styles: {
      antiques: { kind: SHOWN, finish: ['stain', 'stain', 'painted'] },
      // (a farmhouse look: painted more often, no rolltop)
      farm: { kind: ['dresser', 'hutch', 'washstand', 'trunk', 'wardrobe'], finish: ['painted', 'stain'] },
    },
    palette(s, r) {
      return { wood: s.finish === 'painted' ? pick(PAINT, r) : F.STAIN[pick(['walnut', 'cherry', 'espresso', 'honey'], r)], top: pick([0xe8e4dc, 0xd8d0c4, 0x3a3836], r), seed: Math.floor(r() * 1e9) };
    },
    details(s) {
      return {
        dresser: ['case', 'top', 'drawer', 'mirror'],
        hutch: ['case', 'counter', 'upper', 'shelf', 'plate'],
        washstand: ['case', 'top', 'bowl'],
        trunk: ['body', 'lid', 'strap'],
        clock: ['plinth', 'waist', 'hood', 'dial'],
        wardrobe: ['case', 'door', 'crown'],
        rolltop: ['pedestal', 'top', 'roll'],
        quiltrack: ['end', 'rail', 'patchwork'],
        wrapped: ['body', 'foot'],
      }[s.kind];
    },
    build: (s, lod, m) => buildCase(s, lod, m),
  });

  // ---- the same pieces seen close ---------------------------------------------------------------------
  // (moldings run round the front and both ends, doors are framed and paneled, drawers beaded with bail pulls and
  // keyholes, backs boarded; china is turned and banded. All inside the plain piece's outline)
  const PI = Math.PI, X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], FW = [0, -1, 0], JR = { as: { joint: true } }, dimmed = (k, f) => k.map((v) => Math.min(1, v * f));
  // a smooth line through a turned piece's points [radius, height]
  const turnedLine = (p, q = 3) => { const at = (i) => p[Math.max(0, Math.min(p.length - 1, i))], o = []; for (let i = 0; i + 1 < p.length; i++) for (let j = 0; j < q; j++) { const t = j / q, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; o.push([0, 1].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t * t * t))); } o.push(p[p.length - 1]); return o.map(([r, z]) => [Math.max(0.0012, r), z]); };
  // turned about the vertical at c; k a color or k(height 0 to 1, angle 0 to 1)
  const spun = (m, nm, mt, c, line, k, n = 26) => { const L = line.length - 1, zs = line.map((p) => p[1]), lo = Math.min(...zs), hi = Math.max(...zs); F.skin(m, nm, mt, L, n, (u, v) => { const t = Math.min(L - 1e-9, u * L), i = Math.floor(t), f = t - i, r = line[i][0] + (line[i + 1][0] - line[i][0]) * f, z = line[i][1] + (line[i + 1][1] - line[i][1]) * f, a = v * 2 * PI; return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, c[2] + z]; }, typeof k === 'function' ? (u, v) => { const t = Math.min(L - 1e-9, u * L), i = Math.floor(t), z = (line[i][1] + line[i + 1][1]) / 2; return k((z - lo) / (hi - lo || 1), v, i / L); } : k, { wrap: true, flip: true, as: { solid: false } }); };
  // china's paint: a ground with bands, a row of dabs between them
  const CHINAS = [[0xf2f0ea, 0x2a4a8a, 0xc9a14a], [0xf4f0e4, 0x8a3a2a, 0x3a6a4a], [0xe8ece8, 0x3a6a5a, 0x2a4a5a], [0x2a4a8a, 0xf2f0ea, 0xc9a14a], [0xe0c890, 0x6a3a2a, 0x3a4a2e], [0x6a8a7a, 0xf0ead8, 0x2a3a32], [0xf2ece0, 0xb85a6a, 0x5a8a5a]];
  const glaze = (c, how) => { const [g, a, b] = c.map(lin); return (h, v) => { if (how === 0) return h > 0.9 || h < 0.05 ? a : g; if (how === 1) return h > 0.9 || (h > 0.3 && h < 0.36) || (h > 0.62 && h < 0.68) ? a : h > 0.36 && h < 0.62 && Math.floor(v * 13) % 2 ? b : g; return h > 0.94 || h < 0.05 || (h > 0.2 && h < 0.24) || (h > 0.74 && h < 0.79) ? a : h > 0.44 && h < 0.52 ? (Math.floor(v * 16) % 2 ? b : g) : g; }; };

  const ITEMS = {
    vase(t, x, y, z, h, r) { const { m, RS, kc, how } = t, S = [[[0.5, 0], [0.56, 0.02], [0.8, 0.2], [1, 0.48], [0.82, 0.72], [0.42, 0.86], [0.46, 0.96], [0.56, 1], [0.48, 0.985], [0.34, 0.86]], [[0.62, 0], [0.64, 0.03], [0.5, 0.08], [0.8, 0.26], [1, 0.55], [0.96, 0.75], [0.66, 0.9], [0.6, 0.95], [0.72, 1], [0.6, 0.98], [0.5, 0.88]], [[0.6, 0], [0.66, 0.03], [0.92, 0.16], [0.9, 0.3], [0.44, 0.55], [0.32, 0.78], [0.5, 0.97], [0.56, 1], [0.46, 0.975], [0.26, 0.8]]][Math.floor(RS() * 3)]; spun(m, t.nm, 'china', [x, y, z], turnedLine(S.map(([a, b]) => [a * r, b * h])), glaze(kc, how)); },
    box(t, x, y, z, h, r, w) { const { box, lathe, nm, RS } = t, k = lin(pick([0x3a2418, 0x6a4a2e, 0x8a5a34, 0x5a2a20], RS)), zl = z + h * 0.66; for (const a of [-1, 1]) for (const b of [-1, 1]) lathe(nm, 'brass', [x + a * (w / 2 - 0.014), y + b * (r - 0.014), z - 0.0004], Z, [[0, 0.005], [0.003, 0.007], [0.0065, 0.006]], 10, lin(0xc9a14a)); box(nm, 'walnut', x - w / 2, x + w / 2, y - r, y + r, z + 0.006, zl - 0.0008, 0.003, k, JR); box(nm, 'walnut', x - w / 2 - 0.0015, x + w / 2 + 0.0015, y - r - 0.0015, y + r + 0.0015, zl + 0.0004, z + h, 0.005, k, JR); box(nm + '.inlay', 'maple', x - w * 0.3, x + w * 0.3, y - r * 0.5, y + r * 0.5, z + h - 0.002, z + h + 0.0012, 0, lin(0xd8b070), SHARP); box(nm + '.inlay', 'walnut', x - w * 0.24, x + w * 0.24, y - r * 0.34, y + r * 0.34, z + h - 0.0015, z + h + 0.0021, 0, dimmed(k, 0.7), SHARP); box(nm + '.clasp', 'brass', x - 0.009, x + 0.009, y - r - 0.0042, y - r + 0.0005, zl - 0.014, zl + 0.008, 0.0015, lin(0xc9a14a), JR); },
    books(t, x, y, z, h, r, w) { const { box, nm, RS } = t, n = Math.round(h / 0.035); for (let j = 0; j < n; j++) { const d = 0.014 * (RS() - 0.5), e = 0.008 * j, k = lin(pick(BOOK, RS)), a = x - w / 2 + d, b = x + w / 2 + d - e, c = y - r, f = y + r - e, za = z + j * 0.035, zb = za + 0.0346, kg = lin(0xc9a14a); box(nm, 'leather', a, b, c, f, za, za + 0.0036, 0.0012, k, JR); box(nm, 'leather', a, b, c, f, zb - 0.0036, zb, 0.0012, k, JR); box(nm, 'leather', a, b, c, c + 0.004, za + 0.0003, zb - 0.0003, 0.0015, k, JR); box(nm + '.pages', 'paper', a + 0.004, b - 0.004, c + 0.003, f - 0.004, za + 0.003, zb - 0.003, 0.0016, lin(0xe8dcc0), JR); for (const q of [0.14, 0.3, 0.7, 0.86]) box(nm + '.band', 'leather', a + (b - a) * q - 0.002, a + (b - a) * q + 0.002, c - 0.0016, c + 0.002, za + 0.001, zb - 0.001, 0, dimmed(k, 1.25), SHARP); box(nm + '.title', 'gloss', a + (b - a) * 0.38, a + (b - a) * 0.62, c - 0.0012, c + 0.002, za + 0.012, za + 0.0165, 0, kg, SHARP); box(nm + '.title', 'gloss', a + (b - a) * 0.43, a + (b - a) * 0.57, c - 0.0012, c + 0.002, za + 0.02, za + 0.0232, 0, kg, SHARP); } },
    candle(t, x, y, z, h) { const { m, nm, rod, lathe } = t, g = lin(0xc9a14a), s = h / 0.3; spun(m, nm, 'brass', [x, y, z], turnedLine([[0.04, 0], [0.041, 0.004], [0.034, 0.01], [0.016, 0.02], [0.01, 0.032], [0.018, 0.046], [0.011, 0.06], [0.008, 0.1], [0.012, 0.128], [0.009, 0.142], [0.02, 0.152], [0.021, 0.156], [0.011, 0.158]].map(([a, b]) => [a, b * s]), 2), g, 20); lathe(nm + '.wax', 'plastic', [x, y, z + 0.155 * s], Z, [[0, 0.0098], [0.13 * s, 0.0088], [0.134 * s, 0.006]], 14, lin(0xf0e6cc)); lathe(nm + '.wax', 'plastic', [x + 0.0085, y, z + 0.2 * s], Z, [[0, 0.0016], [0.008, 0.003], [0.05 * s, 0.0016]], 7, lin(0xf4ecd8)); rod(nm + '.wick', 'fabric', [x, y, z + 0.287 * s], [x + 0.001, y, z + h], 0.0021, lin(0x1c1a18), { n: 6 }); },
    bowl(t, x, y, z, h, r) { const { m, nm, kc } = t, [g, a, b] = kc.map(lin); spun(m, nm, 'china', [x, y, z], turnedLine([[0.42, 0], [0.44, 0.08], [0.38, 0.12], [0.72, 0.42], [0.95, 0.86], [1, 1], [0.97, 1], [0.9, 0.86], [0.68, 0.48], [0.34, 0.31], [0.02, 0.29]].map(([p, q]) => [p * r, q * h])), (v, q, u) => (v > 0.9 ? a : u > 0.55 && v > 0.55 && v < 0.75 && Math.floor(q * 26) % 2 ? b : g)); },
    lamp(t, x, y, z, h) { const { m, nm, rod, lathe, kc, how, RS } = t, g = lin(0xc9a14a), zb = h * 0.56, ks = lin(pick([0xf2ece0, 0xe8d8b8, 0x8a3a2a, 0x3a5a4a], RS)); lathe(nm + '.foot', 'walnut', [x, y, z - 0.0004], Z, [[0, 0.058], [0.006, 0.06], [0.0095, 0.054]], 24, lin(0x3a2418)); spun(m, nm, 'china', [x, y, z + 0.0085], turnedLine([[0.04, 0], [0.046, 0.01], [0.07, 0.07], [0.072, 0.11], [0.05, 0.17], [0.026, 0.195], [0.03, 0.205]].map(([a, b]) => [a, (b * (zb - 0.03)) / 0.205])), glaze(kc, how)); lathe(nm + '.cap', 'brass', [x, y, z + zb - 0.0245], Z, [[0, 0.032], [0.006, 0.03], [0.014, 0.012], [0.05, 0.011]], 16, g); F.skin(m, nm + '.shade', 'fabric', 3, 48, (u, v) => { const a = v * 2 * PI, R0 = 0.13 - 0.052 * u + (Math.round(v * 48) % 2 ? 0.0022 : -0.0022); return [x + Math.cos(a) * R0, y + Math.sin(a) * R0, z + zb + u * (h - zb - 0.03)]; }, ks, { wrap: true, flip: true, as: { solid: false } }); F.skin(m, nm + '.shade', 'fabric', 3, 24, (u, v) => { const a = v * 2 * PI, R0 = 0.1265 - 0.052 * u; return [x + Math.cos(a) * R0, y + Math.sin(a) * R0, z + zb + u * (h - zb - 0.03)]; }, dimmed(ks, 0.9), { wrap: true, as: { solid: false } }); for (const [e, f] of [[0.1285, zb], [0.0765, h - 0.0345]]) m.as(nm + '.trim', 'fabric', () => K.torus(m, [x, y, z + f + 0.002], Z, e, 0.0032, 32, 6, dimmed(ks, 0.6)), { joint: true }); for (let i = 0; i < 3; i++) { const a = (i * 2 * PI) / 3; rod(nm + '.cap', 'brass', [x, y, z + h - 0.034], [x + Math.cos(a) * 0.0765, y + Math.sin(a) * 0.0765, z + h - 0.034], 0.0018, g, { n: 5 }); } rod(nm + '.cap', 'brass', [x, y, z + zb], [x, y, z + h - 0.02], 0.0045, g, { n: 8 }); lathe(nm + '.cap', 'brass', [x, y, z + h - 0.03], Z, [[0, 0.007], [0.006, 0.004], [0.014, 0.008], [0.024, 0.005], [0.03, 0.0015]], 12, g); },
    teapot(t, x, y, z, h) { const { m, nm, kc, how } = t, s = h / 0.15, kn = glaze(kc, how); spun(m, nm, 'china', [x, y, z], turnedLine([[0.034, 0], [0.036, 0.005], [0.03, 0.01], [0.052, 0.032], [0.063, 0.06], [0.056, 0.09], [0.035, 0.107], [0.033, 0.11]].map(([a, b]) => [a * s, b * s])), kn); spun(m, nm, 'china', [x, y, z + 0.108 * s], turnedLine([[0.037, 0], [0.036, 0.004], [0.022, 0.014], [0.007, 0.02], [0.006, 0.025], [0.012, 0.032], [0.009, 0.041], [0.002, 0.042]].map(([a, b]) => [a * s, b * s]), 2), lin(kc[1]), 20); const ring = K.circle(0.0055 * s, 8); m.as(nm, 'china', () => K.sweepPath(m, turnedLine([[0.052, 0.09], [0.078, 0.098], [0.094, 0.08], [0.09, 0.052], [0.074, 0.036], [0.054, 0.04]]).map(([a, b]) => [x + a * s, y, z + b * s]), ring, lin(kc[1]), Y, { smooth: true }), JR.as); for (const [p, q, r0, r1] of [[[-0.05, 0.045], [-0.078, 0.062], 0.013, 0.01], [[-0.078, 0.062], [-0.088, 0.086], 0.01, 0.008], [[-0.088, 0.086], [-0.102, 0.104], 0.008, 0.0065]]) { const d = [q[0] - p[0], 0, q[1] - p[1]], l = Math.hypot(...d); t.lathe(nm, 'china', [x + p[0] * s, y, z + p[1] * s], d.map((v) => v / l), [[0, r0 * s], [(l + 0.003) * s, r1 * s]], 12, lin(kc[0])); } },
    mantel(t, x, y, z, h, r, w) { const { box, lathe, nm, m, RS } = t, k = lin(pick([0x3a2418, 0x5a2a20, 0x26221e], RS)), g = lin(0xc9a14a), zc = z + h * 0.52, R0 = Math.min(w * 0.27, h * 0.33), pts = [[-w / 2 + 0.01, 0.012]]; for (let i = 0; i <= 14; i++) { const q = -1 + i / 7, b = Math.cos((q * PI) / 2) ** 1.5; pts.push([q * (w / 2 - 0.01), 0.03 + (h - 0.032) * b * 0.95 + (h * 0.05) * (1 - Math.abs(q))]); } pts.push([w / 2 - 0.01, 0.012]); m.as(nm, 'walnut', () => F.slab(m, { o: [x, y, z], u: X, v: Z, w: FW }, pts.slice().reverse().reverse(), -r + 0.012, r - 0.012, 0.003, k, { nE: 2, nT: 1 }), JR.as); box(nm, 'walnut', x - w / 2, x + w / 2, y - r, y + r, z, z + 0.024, 0.004, k, JR); m.as(nm + '.rim', 'brass', () => K.torus(m, [x, y - r + 0.0085, zc], FW, R0 + 0.0025, 0.0038, 32, 7, g), { joint: true }); dialFace(m, nm + '.dial', x, y - r + 0.0095, zc, R0, RS() * 12, 0); },
    frame(t, x, y, z, h, r, w) { const { m, nm, RS } = t, g = lin(pick([0xc9a14a, 0xb8bcc0, 0x3a2418], RS)), a = 0.2, U = [0, Math.sin(a), Math.cos(a)], V = [0, -Math.cos(a), Math.sin(a)], o = [x, y - 0.01, z], sl = (n, mt, p, q, e, f, u, v, rr, k, as = JR.as) => m.as(n, mt, () => F.slab(m, { o, u: X, v: U, w: V }, [[p, e], [q, e], [q, f], [p, f]], u, v, rr, k, { nE: 2, nT: 1 }), as), hh = h - 0.004; F.rim((p, q, e, f) => sl(nm, 'brass', p, q, e, f, -0.004, 0.006, 0.0025, g), -w / 2, w / 2, 0, hh, 0.016); sl(nm + '.card', 'paper', -w / 2 + 0.01, w / 2 - 0.01, 0.01, hh - 0.01, -0.0035, 0.0015, 0, lin(0xe8dcc0), { joint: true, sharp: true }); const kp = [0x8a7a5a, 0x5a4a34, 0xc8b48a].map(lin), cz = hh * 0.56; const pl = (pts, d, k) => m.as(nm + '.photo', 'paper', () => F.slab(m, { o, u: X, v: U, w: V }, pts, 0.0008, d, 0, k, { nE: 1, nT: 1 }), { joint: true, sharp: true }); pl([[-w * 0.3, 0.032], [w * 0.3, 0.032], [w * 0.3, hh - 0.032], [-w * 0.3, hh - 0.032]], 0.0024, kp[0]); pl(Array.from({ length: 12 }, (_, i) => { const e = (i * PI) / 6; return [Math.cos(e) * w * 0.1, cz + Math.sin(e) * w * 0.125]; }), 0.0036, kp[2]); pl([[-w * 0.2, 0.0325], [w * 0.2, 0.0325], [w * 0.16, cz - w * 0.2], [w * 0.06, cz - w * 0.13], [-w * 0.06, cz - w * 0.13], [-w * 0.16, cz - w * 0.2]], 0.0032, kp[1]); m.as(nm + '.strut', 'felt', () => F.slab(m, { o: [x, y - 0.01, z], u: [0, 1, 0], v: Z, w: X }, [[hh * 0.14 + 0.003, hh * 0.7], [hh * 0.125 + 0.003, hh * 0.62], [r * 0.95 + 0.002, 0], [r * 0.95 + 0.008, 0], [hh * 0.14 + 0.009, hh * 0.7]], -0.014, 0.014, 0, lin(0x2a2420), { nE: 1, nT: 1 }), { joint: true, sharp: true }); },
  };
  // a dial's face at y, looking toward -y: the minutes, the hours (figures, or strokes), two hands at the time t
  function dialFace(m, nm, x, y, z, R0, t, figures) {
    const ki = lin(0x1c1a18), fr = (a) => ({ o: [x, y - 0.004, z], u: [Math.cos(a), 0, Math.sin(a)], v: [-Math.sin(a), 0, Math.cos(a)], w: FW }), put = (n, mt, a, pts, d0, d1, k) => { const f = fr(a); m.as(n, mt, () => F.slab(m, { o: f.o, u: f.u, v: f.v, w: FW }, pts, d0, d1, 0, k, { nE: 1, nT: 1 }), { joint: true, sharp: true }); };
    const { lathe } = F.kitTools(m, true); lathe(nm, 'china', [x, y, z], FW, [[0, R0 + 0.002], [0.004, R0 + 0.002]], 36, lin(0xf2ecdc));
    for (let i = 0; i < 60; i++) { const big = i % 5 === 0; if (big || R0 > 0.1) put(nm + '.mark', 'gloss', (i * PI) / 30, [[R0 * (big ? 0.88 : 0.91), big ? -0.0024 : -0.0011], [R0 * 0.955, big ? -0.0024 : -0.0011], [R0 * 0.955, big ? 0.0024 : 0.0011], [R0 * (big ? 0.88 : 0.91), big ? 0.0024 : 0.0011]], -0.0026, 0.0008, ki); }
    for (let i = 1; i <= 12; i++) { const a = PI / 2 - (i * PI) / 6; if (figures) F.flatWords(m, nm + '.figure', 'gloss', String(i), { o: [x + Math.cos(a) * R0 * 0.74, y - 0.004, z + Math.sin(a) * R0 * 0.74], u: X, v: Z, w: FW }, R0 * 0.19, ki, { mid: 1, d: 0.0011 }); else put(nm + '.figure', 'gloss', a, [[R0 * 0.62, -R0 * 0.022], [R0 * 0.84, -R0 * 0.04], [R0 * 0.84, R0 * 0.04], [R0 * 0.62, R0 * 0.022]], -0.0022, 0.0009, ki); }
    const hand = (a, l, w9, d) => put(nm + '.hand', 'gloss', a, [[-l * 0.16, -w9 * 0.5], [l * 0.55, -w9], [l * 0.72, -w9 * 0.5], [l, 0], [l * 0.72, w9 * 0.5], [l * 0.55, w9], [-l * 0.16, w9 * 0.5]], d, d + 0.0032, lin(0x14161a)); hand(PI / 2 - (t * PI) / 6, R0 * 0.56, Math.max(0.0022, R0 * 0.045), 0.002); hand(PI / 2 - (t % 1) * 2 * PI, R0 * 0.84, Math.max(0.0018, R0 * 0.03), 0.0056);
    lathe(nm + '.hand', 'brass', [x, y - 0.0035, z], FW, [[0, R0 * 0.05], [0.0095, R0 * 0.05], [0.012, R0 * 0.025]], 14, lin(0xc9a14a));
  }
  // what stands on a top, close: the same kind of things, each turned and painted
  function fineStock(T, m, RS, x0, x1, y0, y1, z, hMax, tag = 'stock') {
    const yc = (y0 + y1) / 2, hd = (y1 - y0) / 2 - 0.006, SZ = { vase: () => [0.11, 0.052, 0.17 + 0.12 * RS()], box: () => [0.14 + 0.08 * RS(), 0.055, 0.07 + 0.03 * RS()], books: () => [0.2, 0.072, 0.035 * (2 + Math.floor(RS() * 3))], candle: () => [0.085, 0.042, 0.27 + 0.05 * RS()], bowl: () => [0.18, 0.088, 0.075], lamp: () => [0.265, 0.131, 0.46], teapot: () => [0.22, 0.066, 0.15], mantel: () => [0.3, 0.06, 0.2], frame: () => [0.13, 0.06, 0.17 + 0.04 * RS()] };
    let x = x0 + 0.015, had = {}; for (let i = 0; i < 18 && x < x1 - 0.08; i++) { const t = pick(Object.keys(SZ), RS), [w, r, h] = SZ[t](), kc = pick(CHINAS, RS), how = Math.floor(RS() * 3), gap = 0.02 + 0.05 * RS(); if (had[t] || x + w > x1 || r > hd || h > hMax) continue; had[t] = 1; ITEMS[t](Object.assign({ m, RS, kc, how, nm: tag + '.' + i }, T), x + w / 2, yc + (hd - r) * (RS() - 0.5), z - 0.0004, h, r, w); x += w + gap; }
  }

  function fineCase(s, m) {
    const T = F.kitTools(m, true), { box, lathe, rod } = T, W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2, pt = s.finish === 'painted', mat = pt ? 'gloss' : 'walnut', kW = lin(s.colors.wood), kB = lin(0xc9a14a), ki = lin(0x141210), seed = (s.colors.stock ?? s.colors.seed) | 0, RS = F.rng(seed), R2 = F.rng(seed + 77), surfaces = [], AL = pt ? {} : { grain: X }, UP = pt ? {} : { grain: Z };
    let clr = { front: 0.6, back: 0, side: 0 };
    const B = (n, a, b, c, d, e, f, r = 0.003, k = kW, g = AL) => box(n, mat, a, b, c, d, e, f, r, k, Object.assign({}, r ? JR : { as: { joint: true, sharp: true } }, g)), S9 = { as: { joint: true, sharp: true } };
    // a molding round the front and both ends of xa..xb, its front at ya, its line [out, up] from z
    const mould = (n, xa, xb, ya, z, line, k = kW) => m.as(n, mat, () => { const P = [[xa, yb, -1, 0], [xa, ya, -1, -1], [xb, ya, 1, -1], [xb, yb, 1, 0]], at = (p, q) => [p[0] + p[2] * q[0], p[1] + p[3] * q[0], z + q[1]], Nn = [[-1, 0], [0, -1], [1, 0]]; for (let j = 0; j + 1 < line.length; j++) { const [a, b] = [line[j], line[j + 1]], dO = b[0] - a[0], dZ = b[1] - a[1], l = Math.hypot(dO, dZ); for (let i = 0; i < 3; i++) { const A = at(P[i], a), B9 = at(P[i + 1], a), C = at(P[i + 1], b), E = at(P[i], b), q9 = Math.max(1, Math.ceil(Math.hypot(A[0] - B9[0], A[1] - B9[1]) / 0.2)), mid = (u, v, t) => u.map((e, g) => e + (v[g] - e) * t); for (let g = 0; g < q9; g++) m.quad(mid(A, B9, g / q9), mid(A, B9, (g + 1) / q9), mid(E, C, (g + 1) / q9), mid(E, C, g / q9), [(Nn[i][0] * dZ) / l, (Nn[i][1] * dZ) / l, -dO / l], k); } } for (const e of [0, 3]) { const q = P[e], A = line.map((l) => at(q, l)), c = [q[0], yb, z + (line[0][1] + line[line.length - 1][1]) / 2]; for (let j = 0; j + 1 < A.length; j++) { const u = e ? [c, A[j + 1], A[j]] : [c, A[j], A[j + 1]], ar = Math.abs((u[1][0] - c[0]) * (u[2][2] - c[2]) - (u[2][0] - c[0]) * (u[1][2] - c[2])); if (ar > 4e-6) m.tri(u[0], u[1], u[2], Y, k); } } }, { joint: true, solid: false, sharp: true });
    const OGEE = [[0, 0], [0.004, 0.0015], [0.008, 0.006], [0.0105, 0.011], [0.0155, 0.0145], [0.018, 0.0175], [0.018, 0.0265], [0.0145, 0.03], [0, 0.03]], COVE = (o, h) => [[0, 0], [0.006, 0.001], [0.007, h * 0.14], [0.01, h * 0.2], [0.011, h * 0.36], [o * 0.5, h * 0.6], [o * 0.86, h * 0.74], [o * 0.9, h * 0.8], [o, h * 0.84], [o, h * 0.97], [o - 0.003, h], [0, h]], BEAD = [[0, 0], [0.005, 0.002], [0.008, 0.007], [0.008, 0.011], [0.005, 0.016], [0, 0.018]];
    const top = (n, z, h = 0.03) => { B(n, x0 + 0.018, x1 - 0.018, yf + 0.018, yb, z, z + h, 0); mould(n, x0 + 0.018, x1 - 0.018, yf + 0.018, z, OGEE.map(([a, b]) => [a, (b * h) / 0.03])); };
    // brass: a shaped plate with a swinging bail; a keyhole; a turned knob
    const bail = (n, x, z, y, w = 0.036) => { m.as(n, 'brass', () => F.slab(m, { o: [x, y, z], u: X, v: Z, w: FW }, Array.from({ length: 24 }, (_, i) => { const t = (i * PI) / 12, e = 1 + 0.1 * Math.cos(t * 4); return [Math.cos(t) * w * 0.94 * e, Math.sin(t) * 0.0135 * e]; }), -0.0008, 0.0024, 0, kB, { nE: 1, nT: 1 }), { joint: true, sharp: true }); for (const e of [-1, 1]) lathe(n, 'brass', [x + e * w * 0.68, y - 0.0015, z + 0.002], FW, [[0, 0.0055], [0.004, 0.004], [0.01, 0.0052], [0.014, 0.003]], 12, kB); m.as(n, 'brass', () => K.sweepPath(m, Array.from({ length: 9 }, (_, i) => { const t = (i * PI) / 8; return [x - Math.cos(t) * w * 0.68, y - 0.0112 - 0.003 * Math.sin(t), z + 0.002 - Math.sin(t) ** 0.7 * 0.022]; }), K.circle(0.0025, 8), kB, X, { smooth: true }), { joint: true }); };
    const key = (n, x, z, y) => { lathe(n, 'brass', [x, y + 0.0006, z], FW, [[0, 0.0095], [0.0022, 0.0092], [0.0034, 0.007]], 18, kB); lathe(n + '.hole', 'powder', [x, y - 0.0005, z + 0.002], FW, [[0, 0.0026], [0.0035, 0.0026]], 10, ki); box(n + '.hole', 'powder', x - 0.0016, x + 0.0016, y - 0.0038, y - 0.0005, z - 0.0055, z + 0.001, 0, ki, S9); };
    const knob = (n, x, z, y, wood) => lathe(n, wood ? mat : 'brass', [x, y + 0.0006, z], FW, [[0, 0.0105], [0.002, 0.0105], [0.004, 0.006], [0.01, 0.0052], [0.014, 0.0105], [0.019, 0.0125], [0.024, 0.0105], [0.027, 0.004]].map(([a, b]) => [a * 0.72, b]), 16, wood ? dimmed(kW, 0.8) : kB);
    const style = Math.floor(R2() * 3);
    const drawer = (n, a, b, za, zb, y, pulls = 2) => { B(n, a + 0.002, b - 0.002, y + 0.004, y + 0.0205, za + 0.002, zb - 0.002, 0.002, dimmed(kW, 1.05)); F.rim((u, v, e, f) => B(n + '.bead', u, v, y + 0.0012, y + 0.0185, e, f, 0.0018, dimmed(kW, 0.82)), a, b, za, zb, 0.007); const zc = (za + zb) / 2; for (const q of pulls === 1 ? [0.5] : [0.22, 0.78]) { const x = a + (b - a) * q; if (style === 2) knob(n + '.k', x, zc, y + 0.004, true); else bail(n + '.k', x, zc + 0.004, y + 0.004, Math.min(0.038, (b - a) * 0.16)); } if (pulls === 2 && zb - za > 0.1) key(n + '.key', (a + b) / 2, zc + 0.012, y + 0.004); };
    // a framed door: two stiles, rails, a raised field in each opening (fills: panel, mirror or glass by opening)
    const door = (n, a, b, za, zb, y, cuts = [], fills = [], sw = 0.052) => { const k2 = dimmed(kW, 1.06); for (const [u, v] of [[a, a + sw], [b - sw, b]]) B(n, u, v, y, y + 0.0205, za, zb, 0.0028, kW, UP); const zz = [za + sw, ...cuts.flatMap((c) => [c - sw / 2, c + sw / 2]), zb - sw]; for (const [e, f] of [[za, za + sw], [zb - sw, zb], ...cuts.map((c) => [c - sw / 2, c + sw / 2])]) B(n, a + sw - 0.0006, b - sw + 0.0006, y, y + 0.0205, e, f, 0.0028); for (let i = 0; i < zz.length; i += 2) { const e = zz[i], f = zz[i + 1], p = a + sw, q = b - sw, fl = fills[i / 2]; if (fl === 'mirror') { box(n + '.glass', 'mirror', p - 0.001, q + 0.001, y + 0.008, y + 0.0185, e - 0.001, f + 0.001, 0, lin(0xc8d0d4), SHARP); F.rim((u, v, g, h) => box(n + '.gilt', 'brass', u, v, y + 0.003, y + 0.0095, g, h, 0.0015, kB, JR), p, q, e, f, 0.006); } else { B(n + '.field', p - 0.001, q + 0.001, y + 0.013, y + 0.0185, e - 0.001, f + 0.001, 0, dimmed(kW, 0.86), UP); B(n + '.field', p + 0.016, q - 0.016, y + 0.0035, y + 0.0135, e + 0.016, f - 0.016, 0.0065, k2, UP); } } };
    const feet = (z, r = 1) => { for (const [x, y, i] of T.corners(x0 + 0.05, x1 - 0.05, yf + 0.07, yb - 0.05)) spun(m, 'case.foot.' + i, mat, [x, y, 0], turnedLine([[0.017, 0], [0.02, z * 0.06], [0.03, z * 0.3], [0.033, z * 0.46], [0.02, z * 0.68], [0.018, z * 0.74], [0.029, z * 0.82], [0.03, z + 0.001]].map(([a, b]) => [a * r, b]), 2), dimmed(kW, 0.9), 20); };
    // boards up the back; frames on the ends
    const back = (n, xa, xb, za, zb, y = yb) => { const q = Math.max(3, Math.round((xb - xa) / 0.13)), w = (xb - xa) / q; for (let i = 0; i < q; i++) B(n, xa + i * w + 0.0012, xa + (i + 1) * w - 0.0012, y - 0.009, y, za, zb, 0.0018, dimmed(kW, [0.72, 0.64, 0.78, 0.68][(i * 3) % 4]), UP); };
    const ends = (n, x9, ya, yc, za, zb, cuts = []) => { for (const g of [-1, 1]) { const f = (u, v) => (g < 0 ? [-x9 - v, -x9 - u] : [x9 + u, x9 + v]), sw = 0.05; for (const [p, q] of [[ya, ya + sw], [yc - sw, yc]]) B(n, ...f(-0.001, 0.0075), p, q, za, zb, 0.0022, kW, UP); const zz = [za + sw, ...cuts.flatMap((c) => [c - sw / 2, c + sw / 2]), zb - sw]; for (const [e, h] of [[za, za + sw], [zb - sw, zb], ...cuts.map((c) => [c - sw / 2, c + sw / 2])]) B(n, ...f(-0.001, 0.0075), ya + sw - 0.0005, yc - sw + 0.0005, e, h, 0.0022, kW, pt ? {} : { grain: Y }); for (let i = 0; i < zz.length; i += 2) if (yc - ya > 0.2) B(n + '.field', ...f(-0.001, 0.0048), ya + sw + 0.014, yc - sw - 0.014, zz[i] + 0.014, zz[i + 1] - 0.014, 0.0035, dimmed(kW, 1.05), UP); } };
    const valance = (n, xa, xb, y0, y1, zt, h, k = kW) => { const N9 = 24, pts = [[xb, zt], [xa, zt]]; for (let i = 0; i <= N9; i++) { const q = i / N9, e = Math.abs(q * 2 - 1); pts.push([xa + (xb - xa) * q, zt - h * (0.42 + 0.58 * (e > 0.8 ? 1 : 0.5 + 0.5 * Math.cos((e / 0.8) * 3 * PI + PI)) * (e > 0.8 ? 1 : 0.75))]); } for (let i = 2; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]]; m.as(n, mat, () => F.slab(m, { o: [0, y0, 0], u: X, v: Z, w: Y }, [[a[0], a[1]], [a[0], zt], [b[0], zt], [b[0], b[1]]], 0, y1 - y0, 0, k, { nE: 1, nT: 1 }), { joint: true, sharp: true }); } };
    const plate = (n, x, y, z, r, kc, how) => { const a = 0.17, [g, p, q] = kc.map(lin), U = [0, Math.sin(a), Math.cos(a)], V = [0, -Math.cos(a), Math.sin(a)], C = [x, y - r * Math.sin(a), z + r * Math.cos(a) - 0.0042], ln = [[0, 0.0045], [0.2, 0.0045], [0.4, 0.0045], [0.56, 0.005], [0.66, 0.0095], [0.78, 0.013], [0.9, 0.0155], [0.97, 0.0165], [1, 0.0155], [0.985, 0.0125], [0.66, 0.003], [0.5, 0], [0, 0]], L = ln.length - 1; F.skin(m, n, 'plastic', L, 30, (u, v) => { const [e, d] = ln[Math.round(u * L)], t = v * 2 * PI, X9 = Math.cos(t) * r * e, Z9 = Math.sin(t) * r * e; return [C[0] + X9, C[1] + U[1] * Z9 + V[1] * d, C[2] + U[2] * Z9 + V[2] * d]; }, (u, v) => { const i = Math.floor(u * L); if (i >= 6 && i <= 8) return p; if (i > 8) return g; if (how === 0) return i === 3 ? q : i === 5 && Math.floor(v * 30) % 3 === 0 ? p : g; if (how === 1) return i === 0 || (i === 1 && Math.floor(v * 30) % 5 < 3) ? p : i === 2 && Math.floor(v * 30) % 5 === 1 ? q : i === 5 ? p : g; return i === 4 || i === 5 ? (Math.floor(v * 30 + i) % 2 ? p : g) : i < 2 ? q : g; }, { wrap: true, as: { solid: false } }); };
    switch (s.kind) {
      case 'dresser': {
        const zc = 0.12, zt = 0.82; feet(zc); B('case', x0 + 0.0175, x1 - 0.0175, yf + 0.02, yb - 0.008, zc, zt, 0.003, kW); ends('case.end', -x0 - 0.0175, yf + 0.022, yb - 0.01, zc + 0.03, zt - 0.003); back('case.back', x0 + 0.02, x1 - 0.02, zc + 0.01, zt - 0.004); mould('case.base', x0 + 0.0175, x1 - 0.0175, yf + 0.02, zc, BEAD); valance('case.apron', x0 + 0.08, x1 - 0.08, yf + 0.026, yf + 0.042, zc + 0.001, 0.05); top('top', zt);
        [[zc + 0.03, zc + 0.235, 1], [zc + 0.245, zc + 0.45, 1], [zc + 0.46, zt - 0.014, 2]].forEach(([a, b, n], j) => { const gw = (W - 0.06 - 0.01 * (n - 1)) / n; for (let i = 0; i < n; i++) { const xa = x0 + 0.03 + i * (gw + 0.01); drawer('drawer.' + j + '.' + i, xa, xa + gw, a, b, yf, n === 1 ? 2 : 1); } });
        // (the glass swings between two turned posts, a shaped crest over it)
        const zm = zt + 0.03, mw = Math.min(0.8, W - 0.28), my0 = yb - 0.06, my1 = yb - 0.03, yc = (my0 + my1) / 2, ph = H - 0.1 - zm; for (const g of [-1, 1]) { const x = g * (mw / 2 + 0.02); B('mirror.post', x - 0.019, x + 0.019, yc - 0.019, yc + 0.019, zm - 0.0004, zm + 0.06, 0.003, kW, UP); spun(m, 'mirror.post', mat, [x, yc, zm + 0.0595], turnedLine([[0.012, 0], [0.018, 0.012], [0.011, 0.026], [0.016, 0.1], [0.0155, 0.2], [0.0115, 0.3], [0.018, 0.32], [0.0125, 0.34], [0.015, 0.42], [0.011, 0.5], [0.018, 0.52], [0.009, 0.545], [0.017, 0.575], [0.014, 0.6], [0.002, 0.615]].map(([a, b]) => [a, (b * (ph - 0.06)) / 0.615]), 2), kW, 16); lathe('mirror.pin', 'brass', [x - g * 0.008, yc, zm + 0.36], [-g, 0, 0], [[0, 0.006], [0.024, 0.006]], 10, kB); lathe('mirror.pin', 'brass', [x + g * 0.01, yc, zm + 0.36], [g, 0, 0], [[0, 0.005], [0.006, 0.0095], [0.011, 0.0095], [0.014, 0.005]], 12, kB); }
        const zA = zm + 0.1, zB = H - 0.05; F.rim((a, b, e, f) => B('mirror.frame', a, b, my0, my1, e, f, 0.006, kW, b - a > f - e ? AL : UP), -mw / 2 + 0.002, mw / 2 - 0.002, zA, zB, 0.05); F.rim((a, b, e, f) => box('mirror.gilt', 'brass', a, b, my0 - 0.003, my0 + 0.004, e, f, 0.0016, kB, JR), -mw / 2 + 0.048, mw / 2 - 0.048, zA + 0.046, zB - 0.046, 0.007); box('mirror', 'mirror', -mw / 2 + 0.05, mw / 2 - 0.05, my0 + 0.0035, my0 + 0.0095, zA + 0.048, zB - 0.048, 0, lin(0xc8d0d4), SHARP); back('mirror.back', -mw / 2 + 0.045, mw / 2 - 0.045, zA + 0.045, zB - 0.045, my1 - 0.004);
        { const n = 18, hw = mw * 0.3; for (let i = 0; i < n; i++) { const q = (e) => [-hw + (2 * hw * e) / n, zB - 0.002 + 0.052 * Math.cos((((2 * e) / n - 1) * PI) / 2) ** 1.4], a = q(i), b = q(i + 1); m.as('mirror.crest', mat, () => F.slab(m, { o: [0, my1 - 0.004, 0], u: X, v: Z, w: FW }, [[a[0], zB - 0.004], [b[0], zB - 0.004], b, a], 0, my1 - my0 - 0.008, 0, kW, { nE: 1, nT: 1 }), { joint: true, sharp: true }); } for (let i = 0; i < 7; i++) { const a = PI * (0.12 + (0.76 * i) / 6), l = 0.03 - 0.004 * Math.abs(i - 3); m.as('mirror.shell', mat, () => F.slab(m, { o: [0, my0 + 0.0045, zB + 0.006], u: [Math.cos(a), 0, Math.sin(a)], v: [-Math.sin(a), 0, Math.cos(a)], w: FW }, [[0.006, -0.0016], [l * 0.7, -0.0048], [l, -0.002], [l, 0.002], [l * 0.7, 0.0048], [0.006, 0.0016]], -0.001, 0.004, 0, dimmed(kW, 1.18), { nE: 1, nT: 1 }), { joint: true, sharp: true }); } }
        fineStock(T, m, R2, x0 + 0.03, x1 - 0.03, yf + 0.03, my0 - 0.02, zt + 0.03, H - zt - 0.04); surfaces.push({ rect: [x0 + 0.03, yf + 0.03, x1 - 0.03, my0 - 0.02], z: zt + 0.03 }); break;
      }
      case 'hutch': {
        const zc = 0.08, zt = 0.86, du = Math.min(0.32, D - 0.12), zu = H - 0.09, nd = W > 1.3 ? 3 : 2, gw = (W - 0.06 - 0.01 * (nd - 1)) / nd, zd = zt - 0.15; B('case.plinth', x0 + 0.024, x1 - 0.024, yf + 0.04, yb, 0, zc + 0.001, 0.003, dimmed(kW, 0.8)); B('case', x0 + 0.0175, x1 - 0.0175, yf + 0.02, yb - 0.008, zc, zt, 0.003); mould('case.base', x0 + 0.0175, x1 - 0.0175, yf + 0.02, zc, BEAD); ends('case.end', -x0 - 0.0175, yf + 0.022, yb - 0.01, zc + 0.022, zt - 0.003); back('case.back', x0 + 0.02, x1 - 0.02, zc + 0.01, zt - 0.004); top('counter', zt);
        for (let i = 0; i < nd; i++) { const xa = x0 + 0.03 + i * (gw + 0.01); drawer('case.drawer.' + i, xa, xa + gw, zd, zt - 0.014, yf, 1); door('case.door.' + i, xa, xa + gw, zc + 0.026, zd - 0.01, yf); const kx = i % 2 ? xa + 0.026 : xa + gw - 0.026; knob('case.door.' + i + '.k', kx, zd - 0.14, yf, style === 2); key('case.door.key', kx, zd - 0.19, yf); for (const z of [zc + 0.1, zd - 0.09]) { const h = i % 2 ? xa + gw + 0.002 : xa - 0.002; rod('case.hinge', 'brass', [h, yf + 0.003, z - 0.022], [h, yf + 0.003, z + 0.022], 0.0042, kB, { n: 10 }); } }
        const zb = zt + 0.03, ya = yb - du, sh = [zb + (zu - zb) * 0.36, zb + (zu - zb) * 0.7]; back('upper.back', x0 + 0.02, x1 - 0.02, zb - 0.001, zu - 0.0015, yb - 0.008); for (const g of [-1, 1]) { const q = (u, v) => (g < 0 ? [x0 + u, x0 + v] : [x1 - v, x1 - u]); B('upper.side', ...q(0.012, 0.031), ya, yb, zb - 0.0005, zu, 0.0025, kW, UP); B('upper.stile', ...q(0.008, 0.045), ya - 0.008, ya + 0.0085, zb - 0.0015, zu + 0.001, 0.0025, kW, UP); for (const e of [0.019, 0.0265, 0.034]) rod('upper.reed', mat, [g < 0 ? x0 + e : x1 - e, ya - 0.0075, zb + 0.05], [g < 0 ? x0 + e : x1 - e, ya - 0.0075, zu - 0.06], 0.003, dimmed(kW, 1.1), { n: 7 }); }
        B('upper.crown', x0 + 0.01, x1 - 0.01, ya - 0.008, yb, zu - 0.002, H - 0.0005, 0, kW); mould('upper.crown', x0 + 0.01, x1 - 0.01, ya - 0.008, zu - 0.002, COVE(0.022, 0.0915)); valance('upper.valance', x0 + 0.045, x1 - 0.045, ya - 0.004, ya + 0.008, zu, 0.065);
        sh.forEach((z, j) => { B('shelf.' + j, x0 + 0.03, x1 - 0.03, ya + 0.008, yb - 0.012, z - 0.02, z, 0.0035); B('shelf.' + j + '.rail', x0 + 0.03, x1 - 0.03, yb - 0.083, yb - 0.076, z - 0.0005, z + 0.007, 0.0015, dimmed(kW, 0.85)); });
        fineStock(T, m, R2, x0 + 0.04, x1 - 0.04, yf + 0.03, ya - 0.005, zb, sh[0] - zb - 0.11); const kc = pick(CHINAS, R2);
        [sh[0], sh[1]].forEach((z, j) => { const r = Math.min(0.09 + 0.03 * RS(), ((j ? zu - 0.07 : sh[1] - 0.02) - z) / 2 - 0.008), n = Math.floor((W - 0.1) / (2 * r + 0.022)), pc = (W - 0.1) / n; for (let i = 0; i < n; i++) plate('plate.' + j, x0 + 0.05 + (i + 0.5) * pc, yb - 0.026, z, r * ((i + j) % 2 ? 0.88 : 1), j ? pick(CHINAS, RS) : kc, j ? Math.floor(RS() * 3) : 0);
          // (cups hung from brass hooks under the shelf)
          const nc = Math.floor((W - 0.16) / 0.15); if (j === 0) for (let i = 0; i < nc; i++) { const x = x0 + 0.08 + ((i + 0.5) * (W - 0.16)) / nc, y = ya + 0.055, zh = z - 0.02; m.as('cup.hook', 'brass', () => K.sweepPath(m, [[x, y, zh + 0.002], [x, y, zh - 0.008], [x, y - 0.007, zh - 0.015], [x, y - 0.011, zh - 0.0205], [x, y - 0.004, zh - 0.0255], [x, y + 0.004, zh - 0.022]], K.circle(0.0016, 6), kB, X, { smooth: true }), { joint: true }); const cz = zh - 0.0555, cw = [x + 0.041, y]; m.as('cup', 'china', () => K.sweepPath(m, Array.from({ length: 9 }, (_, q) => { const t = (q / 8) * PI * 1.5 - PI * 0.75; return [cw[0] - 0.022 - Math.cos(t) * 0.02 - 0.002, y - 0.002, cz + 0.014 + Math.sin(t) * 0.02]; }), K.circle(0.0032, 7), lin(kc[1]), Y, { smooth: true }), { joint: true }); F.skin(m, 'cup', 'china', 10, 22, (u, v) => { const ln = [[0.016, 0], [0.018, 0.003], [0.016, 0.007], [0.028, 0.02], [0.034, 0.042], [0.036, 0.056], [0.034, 0.056], [0.031, 0.042], [0.024, 0.02], [0.012, 0.011], [0.001, 0.01]], [r9, h9] = ln[Math.round(u * 10)], t = v * 2 * PI, e = 0.45, a9 = h9 - 0.03, b9 = Math.cos(t) * r9; return [cw[0] + 0.02 + b9 * Math.cos(e) + a9 * Math.sin(e), y + Math.sin(t) * r9, cz + 0.008 + a9 * Math.cos(e) - b9 * Math.sin(e)]; }, (u, v) => { const i = Math.floor(u * 10); return i >= 4 && i < 6 ? lin(kc[1]) : i === 3 && Math.floor(v * 22) % 2 ? lin(kc[2]) : lin(kc[0]); }, { wrap: true, flip: true, as: { solid: false } }); } });
        surfaces.push({ rect: [x0 + 0.04, yf + 0.03, x1 - 0.04, ya - 0.04], z: zb }); break;
      }
      case 'washstand': {
        const zc = 0.12, zd = H - 0.2; feet(zc); B('case', x0 + 0.0175, x1 - 0.0175, yf + 0.02, yb - 0.008, zc, H - 0.025, 0.003); mould('case.base', x0 + 0.0175, x1 - 0.0175, yf + 0.02, zc, BEAD); ends('case.end', -x0 - 0.0175, yf + 0.022, yb - 0.01, zc + 0.022, H - 0.03); back('case.back', x0 + 0.02, x1 - 0.02, zc + 0.01, H - 0.03); valance('case.apron', x0 + 0.08, x1 - 0.08, yf + 0.026, yf + 0.042, zc + 0.001, 0.045);
        drawer('case.drawer', x0 + 0.03, x1 - 0.03, zd, H - 0.038, yf, 2); for (const i of [0, 1]) { const a = i ? 0.003 : x0 + 0.03, b = i ? x1 - 0.03 : -0.003; door('case.door', a, b, zc + 0.026, zd - 0.01, yf, [], [], 0.045); knob('case.door.k', i ? a + 0.023 : b - 0.023, zd - 0.13, yf, style === 2); }
        const km = lin(s.colors.top); box('top', 'marble', x0, x1, yf, yb, H - 0.025, H, 0.006, km, JR); box('top.splash', 'marble', x0 + 0.02, x1 - 0.02, yb - 0.018, yb, H - 0.0005, H + 0.05, 0.004, km, JR);
        const br = Math.min(0.17, D / 2 - 0.05), kc = pick(CHINAS, RS), how = 1 + (seed & 1), bx = -0.1, kn = kc.map(lin), yo = -0.012;
        spun(m, 'bowl', 'china', [bx, yo, H - 0.0004], turnedLine([[0.44, 0], [0.47, 0.006], [0.43, 0.012], [0.66, 0.034], [0.88, 0.07], [0.97, 0.098], [1.04, 0.104], [1.03, 0.108], [0.93, 0.1], [0.82, 0.07], [0.58, 0.032], [0.3, 0.02], [0.02, 0.018]].map(([a, b]) => [a * br, b])), (h, v, u) => (h > 0.9 ? kn[1] : u > 0.55 && h > 0.52 && h < 0.72 && Math.floor(v * 36) % 3 ? kn[2] : h > 0.4 && h < 0.48 ? kn[1] : kn[0]), 36);
        const px = bx + br + 0.115, ln = turnedLine([[0.046, 0], [0.05, 0.005], [0.042, 0.014], [0.07, 0.05], [0.082, 0.09], [0.07, 0.14], [0.044, 0.185], [0.04, 0.205], [0.052, 0.245], [0.058, 0.26], [0.053, 0.258], [0.038, 0.225], [0.034, 0.2]]), gl = glaze(kc, how), L = ln.length - 1; F.skin(m, 'bowl.pitcher', 'china', L, 32, (u, v) => { const [r, z] = ln[Math.round(u * L)], t = v * 2 * PI, sp = z > 0.2 ? ((z - 0.2) / 0.06) * 0.03 * Math.max(0, Math.cos(t - PI)) ** 6 : 0; return [px + Math.cos(t) * (r + sp), yo + Math.sin(t) * (r + sp * 0.4), H - 0.0004 + z + sp * 0.35]; }, (u, v) => gl(ln[Math.min(L, Math.round(u * L))][1] / 0.262, v), { wrap: true, flip: true, as: { solid: false } }); m.as('bowl.pitcher', 'china', () => K.sweepPath(m, turnedLine([[0.05, 0.236], [0.078, 0.25], [0.1, 0.232], [0.104, 0.19], [0.096, 0.14], [0.074, 0.112]]).map(([a, b]) => [px + a * 0.94, yo, H + b]), K.circle(0.0062, 9), kn[1], Y, { smooth: true }), { joint: true });
        if (px + 0.1 + 0.02 < x1) { const sx = x0 + 0.075; if (bx - br * 1.04 - sx > 0.055) { spun(m, 'soap', 'china', [sx, yf + 0.09, H - 0.0004], turnedLine([[0.03, 0], [0.032, 0.004], [0.046, 0.018], [0.047, 0.021], [0.043, 0.02], [0.02, 0.009], [0.002, 0.009]]), (h) => (h > 0.8 ? kn[1] : kn[0]), 24); box('soap.bar', 'plastic', sx - 0.026, sx + 0.026, yf + 0.074, yf + 0.106, H + 0.008, H + 0.026, 0.007, lin(0xe8c8b8), JR); } }
        break;
      }
      case 'trunk': {
        const zl = H - 0.09, skin = mat === 'gloss' ? 'gloss' : 'leather', kL = pt ? kW : lin(pick([0x5a3a22, 0x3a2a1e, 0x2a3a2a, 0x6a2a22], RS)), kT = pt ? dimmed(kW, 1.05) : dimmed(kL, 1.12), kO = lin(0x9a6e3a), kI = pt ? lin(0x2a2826) : kB, mI = pt ? 'iron' : 'brass', nail = (x, y, z, ax) => lathe('strap.nail', mI, [x, y, z], ax, [[0, 0.0052], [0.0016, 0.0046], [0.003, 0.002]], 8, kI), slat = (...a) => box('strap', 'oak', ...a, 0.0025, kO, JR);
        box('body', skin, x0 + 0.01, x1 - 0.01, yf + 0.01, yb - 0.01, 0.012, zl, 0.004, kL, JR); box('lid', skin, x0 + 0.004, x1 - 0.004, yf + 0.004, yb - 0.004, zl + 0.0015, H - 0.007, 0.008, kT, JR); for (const [x, y, i] of T.corners(x0 + 0.06, x1 - 0.06, yf + 0.06, yb - 0.06)) lathe('foot.' + i, 'iron', [x, y, 0], Z, [[0, 0.014], [0.0125, 0.016]], 12, ki);
        // (ash slats over the lid and down the front and back, nailed; bands of tin along every edge)
        const xs = [x0 + W * 0.2, 0, x1 - W * 0.2]; for (const [i, x] of xs.entries()) { const mid = i === 1; slat(x - 0.024, x + 0.024, yf + 0.006, yb - 0.006, H - 0.0075, H - 0.0005); for (const [y, g] of [[yf, -1], [yb, 1]]) { const q = (u, v) => (g < 0 ? [y + u, y + v] : [y - v, y - u]); if (!mid || g > 0) { slat(x - 0.024, x + 0.024, ...q(0.002, 0.0105), 0.05, zl - 0.03); for (const z of [0.066, zl * 0.5, zl - 0.046]) nail(x, g < 0 ? y + 0.0025 : y - 0.0025, z, [0, g, 0]); } slat(x - 0.024, x + 0.024, ...q(-0.001, 0.005), zl + 0.018, H - 0.016); nail(x, g < 0 ? y - 0.0005 : y + 0.0005, zl + 0.044, [0, g, 0]); } for (const y of [-D * 0.3, 0, D * 0.3]) nail(x, y, H - 0.001, Z); }
        for (const y of [yf + D * 0.27, yb - D * 0.27]) for (let i = 0; i < 4; i++) { const a = i ? xs[i - 1] + 0.0245 : x0 + 0.03, b = i < 3 ? xs[i] - 0.0245 : x1 - 0.03; slat(a, b, y - 0.02, y + 0.02, H - 0.0075, H - 0.0012); }
        for (const [z0, z1, o] of [[0.014, 0.05, 0.006], [zl - 0.03, zl - 0.002, 0.006], [zl + 0.003, zl + 0.02, 0.0005], [H - 0.02, H - 0.0085, 0.0005]]) { for (const g of [-1, 1]) { const y = g * (D / 2 - o), x = g * (W / 2 - o); box('strap.band', mI, x0 + o, x1 - o, g < 0 ? y : y - 0.005, g < 0 ? y + 0.005 : y, z0, z1, 0, kI, S9); box('strap.band', mI, g < 0 ? x : x - 0.005, g < 0 ? x + 0.005 : x, yf + o + 0.0045, yb - o - 0.0045, z0, z1, 0, kI, S9); } }
        for (const gx of [-1, 1]) for (const gy of [-1, 1]) for (const [z0, z1] of [[0.012, 0.068], [zl - 0.056, zl - 0.0008], [zl + 0.0022, H - 0.0006]]) { const lidp = z0 > zl, o = lidp ? 0.001 : 0.0045, cx = gx * (W / 2 - o), cy = gy * (D / 2 - o), q = (c, g, l) => (g < 0 ? [c - 0.0025, c + l] : [c - l, c + 0.0025]); const th = (c, g, d) => (g < 0 ? [c - 0.0025, c + d] : [c - d, c + 0.0025]); box('strap.corner', mI, ...q(cx, gx, 0.05), ...th(cy, gy, 0.0035), z0, z1, 0.0022, kI, JR); box('strap.corner', mI, ...th(cx, gx, 0.0035), ...q(cy, gy, 0.05), z0, z1, 0.0022, kI, JR); if (lidp) box('strap.corner', mI, ...q(cx, gx, 0.05), ...q(cy, gy, 0.05), H - 0.0085, H - 0.0006, 0.0025, kI, JR); nail(cx - gx * 0.035, cy + gy * 0.002, (z0 + z1) / 2, [0, gy, 0]); nail(cx + gx * 0.002, cy - gy * 0.035, (z0 + z1) / 2, [gx, 0, 0]); }
        // (the lock and its hasp, a catch each side; a leather handle on each end; labels from its voyages)
        box('strap.lock', mI, -0.045, 0.045, yf - 0.0012, yf + 0.0102, zl - 0.085, zl - 0.005, 0.003, kI, JR); box('strap.hasp', mI, -0.022, 0.022, yf - 0.0085, yf + 0.002, zl - 0.05, zl + 0.05, 0.003, dimmed(kI, 1.15), JR); key('strap.key', 0, zl - 0.066, yf - 0.0012); for (const [x, z] of [[-0.036, zl - 0.014], [0.036, zl - 0.014], [-0.036, zl - 0.076], [0.036, zl - 0.076]]) nail(x, yf - 0.0008, z, FW); for (const x of [x0 + W * 0.1, x1 - W * 0.1]) { box('strap.catch', mI, x - 0.014, x + 0.014, yf - 0.004, yf + 0.0065, zl - 0.045, zl + 0.03, 0.0025, kI, JR); lathe('strap.catch', mI, [x - 0.018, yf - 0.002, zl - 0.02], X, [[0, 0.005], [0.036, 0.005]], 10, kI); }
        for (const g of [-1, 1]) { const x = g * (W / 2 - 0.009), zh = zl * 0.56; for (const e of [-1, 1]) { box('handle.cap', mI, ...(g < 0 ? [x - 0.007, x + 0.002] : [x - 0.002, x + 0.007]), e * 0.085 - 0.018, e * 0.085 + 0.018, zh - 0.017, zh + 0.017, 0.003, kI, JR); } m.as('handle', 'leather', () => K.sweepPath(m, Array.from({ length: 9 }, (_, i) => { const t = -1 + i / 4; return [x + g * (0.006 + 0.016 * (1 - t ** 4)), t * 0.08, zh - 0.012 * (1 - t * t)]; }), [[-0.011, -0.003], [0.011, -0.003], [0.011, 0.003], [-0.011, 0.003]], lin(0x4a2c18), Z, {}), { joint: true }); }
        ['LISBON', 'HAVANA', 'BOSTON'].slice(0, 1 + (seed % 3)).forEach((t, i) => { const x = [-W * 0.15, W * 0.15, -W * 0.4][i], z = zl * [0.45, 0.58, 0.4][i], k = lin([0xc8503a, 0x3a6a7a, 0xd8a83a][(i + seed) % 3]), w = Math.min(0.058, W * 0.06); box('label', 'paper', x - w, x + w, yf + 0.0068, yf + 0.0102, z - 0.036, z + 0.036, 0, lin(0xe8dcc0), SHARP); box('label.ink', 'paper', x - w + 0.005, x + w - 0.005, yf + 0.0056, yf + 0.0095, z - 0.031, z + 0.031, 0, k, SHARP); F.flatWords(m, 'label.words', 'paper', t, { o: [x, yf + 0.0056, z - 0.012], u: X, v: Z, w: FW }, 0.02, lin(0xf4ecd8), { mid: 1, wide: w * 1.6, d: 0.0011 }); m.as('label.sun', 'paper', () => F.slab(m, { o: [x, yf + 0.0056, z + 0.006], u: X, v: Z, w: FW }, Array.from({ length: 9 }, (_, q) => [Math.cos((q * PI) / 8) * 0.018, Math.sin((q * PI) / 8) * 0.018]), -0.002, 0.0011, 0, lin(0xf0c860), { nE: 1, nT: 1 }), { joint: true, sharp: true }); });
        surfaces.push({ rect: [x0 + 0.05, yf + 0.05, x1 - 0.05, yb - 0.05], z: H }); break;
      }
      case 'clock': {
        const zp = 0.32, zh = H - 0.62, ww = W - 0.08, zr = H - 0.15, ya = yf + 0.03, yc = yb - 0.01; B('plinth', x0 + 0.01, x1 - 0.01, yf + 0.01, yb, 0.03, zp - 0.02, 0.003); mould('plinth.base', x0 + 0.008, x1 - 0.008, yf + 0.008, 0, [[0, 0], [0.008, 0], [0.008, 0.034], [0.005, 0.04], [0.0055, 0.046], [0, 0.052]]); B('plinth', x0 + 0.008, x1 - 0.008, yf + 0.008, yb, 0, 0.034, 0); F.rim((a, b, e, f) => B('plinth.frame', a, b, yf + 0.004, yf + 0.0115, e, f, 0.002, dimmed(kW, 0.85)), x0 + 0.05, x1 - 0.05, 0.085, zp - 0.05, 0.01); B('plinth.field', x0 + 0.075, x1 - 0.075, yf + 0.0035, yf + 0.0115, 0.11, zp - 0.075, 0.006, dimmed(kW, 1.1)); B('plinth', -ww / 2 - 0.004, ww / 2 + 0.004, ya - 0.004, yb, zp - 0.021, zp + 0.012, 0); mould('plinth.cap', -ww / 2 - 0.004, ww / 2 + 0.004, ya - 0.004, zp - 0.02, [[0.036, 0], [0.036, 0.008], [0.03, 0.012], [0.016, 0.018], [0.006, 0.026], [0.002, 0.032], [0, 0.032]]);
        // (the waist is a hollow case: behind the door's long glass the weights on their chains and the swinging bob)
        const dk = dimmed(kW, 0.42), dw = ww / 2 - 0.045, zd0 = zp + 0.07, zd1 = zh - 0.06; for (const g of [-1, 1]) { B('waist', g < 0 ? -ww / 2 : ww / 2 - 0.018, g < 0 ? -ww / 2 + 0.018 : ww / 2, ya, yc, zp + 0.01, zh + 0.002, 0.0025, kW, UP); B('waist', g < 0 ? -ww / 2 + 0.0175 : dw - 0.001, g < 0 ? -dw + 0.001 : ww / 2 - 0.0175, ya + 0.002, ya + 0.02, zp + 0.01, zh + 0.002, 0, kW, UP); const x = g * (ww / 2 - 0.022); rod('waist.column', mat, [x, ya + 0.002, zd0], [x, ya + 0.002, zd1], 0.0105, dimmed(kW, 1.06), { n: 16 }); for (let i = 0; i < 5; i++) { const t = PI * (1.15 + 0.175 * i); rod('waist.column', mat, [x + Math.cos(t) * 0.0105, ya + 0.002 + Math.sin(t) * 0.0105, zd0 + 0.02], [x + Math.cos(t) * 0.0105, ya + 0.002 + Math.sin(t) * 0.0105, zd1 - 0.02], 0.0019, kW, { n: 5 }); } for (const [z, d] of [[zd0, 1], [zd1, -1]]) lathe('waist.cap', 'brass', [x, ya + 0.002, z], [0, 0, d], [[-0.0014, 0.0145], [0.005, 0.0145], [0.008, 0.012], [0.014, 0.0125], [0.017, 0.0108]], 16, kB); }
        for (const [e, f] of [[zp + 0.01, zd0 + 0.001], [zd1 - 0.001, zh + 0.002]]) B('waist', -dw, dw, ya + 0.002, ya + 0.02, e, f, 0); back('waist.back', -ww / 2 + 0.004, ww / 2 - 0.004, zp + 0.01, zh, yb - 0.001); box('waist.inside', 'felt', -ww / 2 + 0.017, ww / 2 - 0.017, yc - 0.012, yc - 0.0055, zp + 0.01, zh, 0, dk, SHARP);
        F.rim((a, b, e, f) => B('waist.door', a, b, ya - 0.0125, ya + 0.0035, e, f, 0.003, dimmed(kW, 1.05), b - a > f - e ? AL : UP), -dw - 0.006, dw + 0.006, zd0 - 0.006, zd1 + 0.006, 0.03); F.rim((a, b, e, f) => box('waist.bead', 'brass', a, b, ya - 0.015, ya - 0.0075, e, f, 0.0015, kB, JR), -dw + 0.022, dw - 0.022, zd0 + 0.022, zd1 - 0.022, 0.005); box('waist.glass', 'glass.case', -dw + 0.02, dw - 0.02, ya - 0.006, ya - 0.002, zd0 + 0.02, zd1 - 0.02, 0, lin(0xe4f0ec), SHARP); key('waist.key', dw - 0.008, (zd0 + zd1) / 2, ya - 0.0125);
        const yw = (ya + yc) / 2, zbob = zd0 + 0.16, sw = 0.012 * Math.sin(seed % 7), rb = Math.min(0.062, dw * 0.52); rod('pendulum', 'brass', [0, yw + 0.02, zh + 0.002], [sw, yw + 0.02, zbob], 0.0032, kB, { n: 8 }); lathe('pendulum', 'brass', [sw, yw + 0.027, zbob], FW, [[0, rb * 0.5], [0.004, rb * 0.92], [0.008, rb], [0.011, rb * 0.92], [0.0145, rb * 0.5], [0.0155, rb * 0.15]], 30, lin(0xd8b050)); lathe('pendulum', 'brass', [sw, yw + 0.02, zbob - rb - 0.022], Z, [[0, 0.002], [0.006, 0.005], [0.024, 0.0035]], 8, kB); for (const [g, zz] of [[-1, 0.42], [1, 0.6]]) { const x = g * dw * 0.55, zw = zd0 + (zd1 - zd0) * zz; for (const e of [-0.005, 0.005]) rod('weight.chain', 'brass', [x + e, yw - 0.012, zw + (e < 0 ? 0.13 : 0.14)], [x + e, yw - 0.012, zh + 0.002], 0.002, kB, { n: 6 }); lathe('weight', 'brass', [x, yw - 0.012, zw], Z, [[0, 0.006], [0.006, 0.019], [0.012, 0.0215], [0.116, 0.0215], [0.122, 0.019], [0.13, 0.008], [0.145, 0.0068]], 20, kB); }
        // (the hood: turned columns at its corners, a glazed door over the dial, brass in its four corners; a broken pediment and finials)
        mould('hood.foot', -ww / 2 - 0.002, ww / 2 + 0.002, ya - 0.002, zh - 0.0303, [[0, 0], [0.004, 0.003], [0.012, 0.012], [0.026, 0.02], [0.036, 0.024], [0.0385, 0.03], [0.0385, 0.04], [0, 0.04]]); B('hood', -ww / 2 - 0.001, ww / 2 + 0.001, ya - 0.001, yb - 0.002, zh + 0.0008, zh + 0.0117, 0); B('hood', x0 + 0.002, x1 - 0.002, yf + 0.002, yb, zh + 0.0095, zh + 0.022, 0.002); B('hood', x0 + 0.014, x1 - 0.014, yf + 0.03, yb, zh + 0.021, zr, 0.0025, kW, UP); for (const g of [-1, 1]) { const x = g * (W / 2 - 0.017), hh = zr - zh - 0.02; spun(m, 'hood.column', mat, [x, yf + 0.016, zh + 0.0215], turnedLine([[0.013, 0], [0.013, 0.012], [0.0095, 0.02], [0.011, 0.05], [0.0115, 0.2], [0.0098, 0.38], [0.013, 0.4], [0.009, 0.408], [0.013, 0.42], [0.013, 0.432]].map(([a, b]) => [a, (b * hh) / 0.432]), 2), dimmed(kW, 1.06), 16); for (const z of [0.012, hh - 0.02]) lathe('hood.cap', 'brass', [x, yf + 0.016, zh + 0.0215 + z], Z, [[0, 0.0135], [0.006, 0.0135]], 14, kB); }
        const hz = (zh + 0.02 + zr) / 2, dr = Math.min(W / 2 - 0.085, (zr - zh - 0.02) / 2 - 0.045, 0.19), q9 = dr + 0.03, yd = yf + 0.03; box('dial.plate', 'brass', -q9, q9, yd - 0.006, yd + 0.001, hz - q9, hz + q9, 0, lin(0xb8923e), SHARP); dialFace(m, 'dial', 0, yd - 0.0055, hz, dr, RS() * 12, 1); m.as('dial.ring', 'brass', () => K.torus(m, [0, yd - 0.0075, hz], FW, dr + 0.005, 0.0052, 44, 8, kB), { joint: true }); for (const a of [-1, 1]) for (const b of [-1, 1]) { const cx = a * (q9 - 0.022), cz = hz + b * (q9 - 0.022); for (const [e, f, r] of [[0, 0, 0.0105], [-a * 0.018, 0.003 * b, 0.007], [0.003 * a, -b * 0.018, 0.007]]) lathe('dial.boss', 'brass', [cx + e, yd - 0.0055, cz + f], FW, [[0, r], [0.002, r * 0.95], [0.0042, r * 0.5]], 12, lin(0xe0bc5a)); } F.rim((a, b, e, f) => B('hood.door', a, b, yd - 0.016, yd + 0.001, e, f, 0.003, dimmed(kW, 1.05), b - a > f - e ? AL : UP), -q9 - 0.022, q9 + 0.022, hz - q9 - 0.022, hz + q9 + 0.022, 0.0235); box('hood.glass', 'glass', -q9 + 0.0005, q9 - 0.0005, yd - 0.0145, yd - 0.0115 + 0.0002, hz - q9 + 0.0005, hz + q9 - 0.0005, 0, lin(0xe8f2f0), SHARP);
        mould('hood.cornice', x0 + 0.012, x1 - 0.012, yf + 0.012, zr - 0.0005, COVE(0.02, 0.045)); B('hood', x0 + 0.012, x1 - 0.012, yf + 0.012, yb, zr - 0.0005, zr + 0.0445, 0); const zs = zr + 0.0435, hs = H - zs - 0.018; for (const g of [-1, 1]) { const q = (e) => { const t = e / 14; return [g * (W / 2 - 0.03 - t * (W / 2 - 0.075)), zs + 0.012 + (hs - 0.012) * (0.5 - 0.5 * Math.cos(t * PI)) ]; }; for (let i = 0; i < 14; i++) { const a = q(i), b = q(i + 1), p = [[a[0], zs - 0.002], [b[0], zs - 0.002], b, a]; m.as('hood.crest', mat, () => F.slab(m, { o: [0, yf + 0.045, 0], u: X, v: Z, w: FW }, g < 0 ? p : p.slice().reverse(), 0, 0.02, 0, kW, { nE: 1, nT: 1 }), { joint: true, sharp: true }); } m.as('hood.crest', mat, () => K.sweepPath(m, Array.from({ length: 15 }, (_, i) => { const p = q(i); return [p[0], yf + 0.0265, p[1] + 0.001]; }), K.circle(0.0055, 8), dimmed(kW, 1.1), Y, { smooth: true }), { joint: true }); const e = q(14); lathe('hood.rose', 'brass', [e[0], yf + 0.046, e[1] - 0.004], FW, [[0, 0.013], [0.022, 0.013], [0.026, 0.009], [0.028, 0.004]], 18, kB); }
        for (const [x, h] of [[-W / 2 + 0.022, 0.07], [0, H - zs - 0.0], [W / 2 - 0.022, 0.07]]) spun(m, 'hood.finial', 'brass', [x, yf + 0.032, zs], turnedLine([[0.011, 0], [0.011, 0.01], [0.005, 0.02], [0.008, 0.03], [0.0165, 0.05], [0.015, 0.064], [0.006, 0.076], [0.007, 0.082], [0.0015, 0.105]].map(([a, b]) => [a, (b * h) / 0.105]), 2), kB, 16);
        clr = { front: 0.5, back: 0, side: 0 }; break;
      }
      case 'wardrobe': {
        const zc = 0.1, zt = H - 0.1, zm = (zc + zt) / 2, gw = (W - 0.07) / 2, mir = seed % 3; feet(zc * 0.72, 1.15); B('case.plinth', x0 + 0.0175, x1 - 0.0175, yf + 0.02, yb - 0.008, zc * 0.72 - 0.001, zc + 0.002, 0.003); mould('case.base', x0 + 0.0175, x1 - 0.0175, yf + 0.02, zc * 0.72, [[0, 0], [0.01, 0], [0.011, 0.018], [0.007, 0.024], [0.004, 0.032], [0, 0.036]]); B('case', x0 + 0.0175, x1 - 0.0175, yf + 0.02, yb - 0.008, zc, zt, 0.003, kW, UP); ends('case.end', -x0 - 0.0175, yf + 0.022, yb - 0.01, zc + 0.02, zt - 0.006, [zm]); back('case.back', x0 + 0.02, x1 - 0.02, zc, zt - 0.004);
        for (let i = 0; i < 2; i++) { const a = x0 + 0.033 + i * (gw + 0.004), b = a + gw; if (mir === 0) door('door.' + i, a, b, zc + 0.03, zt - 0.018, yf, [zc + 0.42], ['panel', 'mirror'], 0.062); else door('door.' + i, a, b, zc + 0.03, zt - 0.018, yf, mir === 1 ? [zm - 0.1] : [zc + 0.45, zt - 0.42], [], 0.062); const kx = i ? a + 0.031 : b - 0.031; knob('door.' + i + '.k', kx, zm + 0.02, yf, style === 2); key('door.key', kx, zm - 0.03, yf); for (const z of [zc + 0.14, zm, zt - 0.14]) { const h = i ? b + 0.003 : a - 0.003; rod('door.hinge', 'brass', [h, yf + 0.003, z - 0.03], [h, yf + 0.003, z + 0.03], 0.0048, kB, { n: 10 }); for (const e of [-0.033, 0.033]) lathe('door.hinge', 'brass', [h, yf + 0.003, z + e - Math.sign(e) * 0.004], [0, 0, Math.sign(e)], [[0, 0.005], [0.004, 0.0058], [0.009, 0.002]], 10, kB); } }
        // (the key left in one lock, its tassel; a cove over the top, a carved fan at its middle)
        { const x = x0 + 0.033 + gw - 0.031, z = zm - 0.0295; rod('key', 'iron', [x, yf + 0.004, z], [x, yf - 0.022, z], 0.0024, lin(0x6a6460), { n: 8 }); m.as('key', 'iron', () => K.torus(m, [x, yf - 0.0215, z - 0.0095], X, 0.0085, 0.002, 16, 6, lin(0x6a6460)), { joint: true }); const kt = lin(0x8a2a2e); rod('key.tassel', 'fabric', [x, yf - 0.0215, z - 0.0165], [x, yf - 0.0215, z - 0.045], 0.0016, kt, { n: 5 }); lathe('key.tassel', 'fabric', [x, yf - 0.0215, z - 0.094], Z, [[0, 0.009], [0.03, 0.0065], [0.036, 0.0035], [0.044, 0.006], [0.05, 0.002]], 12, kt); }
        B('crown', x0 + 0.0175, x1 - 0.0175, yf + 0.018, yb, zt - 0.001, H - 0.0006, 0); mould('crown', x0 + 0.0175, x1 - 0.0175, yf + 0.018, zt - 0.001, COVE(0.042, 0.101)); for (let i = 0; i < 9; i++) { const a = PI * (0.08 + (0.84 * i) / 8), l = 0.05 - 0.003 * Math.abs(i - 4); m.as('crown.fan', mat, () => F.slab(m, { o: [0, yf + 0.008, zt + 0.004], u: [Math.cos(a), 0, Math.sin(a)], v: [-Math.sin(a), 0, Math.cos(a)], w: FW }, [[0.008, -0.0022], [l * 0.75, -0.0075], [l, -0.0035], [l, 0.0035], [l * 0.75, 0.0075], [0.008, 0.0022]], -0.006, 0.0075, 0, dimmed(kW, 1.2), { nE: 1, nT: 1 }), { joint: true, sharp: true }); } lathe('crown.fan', mat, [0, yf + 0.008, zt + 0.006], FW, [[0, 0.013], [0.01, 0.012], [0.014, 0.006]], 16, dimmed(kW, 1.1));
        surfaces.push({ rect: [x0 + 0.02, yf, x1 - 0.02, yb - 0.02], z: H }); break;
      }
      case 'rolltop': {
        const zt = 0.74, pw = Math.min(0.42, W * 0.3); for (const [i, a, b] of [[0, x0, x0 + pw], [1, x1 - pw, x1]]) { const oa = a + (i ? 0 : 0.016), ob = b - (i ? 0.016 : 0); B('pedestal.' + i, oa, ob, yf + 0.03, yb - 0.008, 0.06, zt, 0.003, kW, UP); B('pedestal.base', oa - (i ? 0.002 : 0.008), ob + (i ? 0.008 : 0.002), yf + 0.022, yb - 0.004, 0, 0.062, 0.004, dimmed(kW, 0.85)); const zs = [0.075, 0.33, 0.47, 0.6, zt - 0.006]; for (let j = 0; j < 4; j++) drawer(`pedestal.${i}.drawer.${j}`, oa + 0.014, ob - 0.014, zs[j], zs[j + 1] - 0.008, yf + 0.01, j ? 1 : 2); back('pedestal.back', oa + 0.003, ob - 0.003, 0.065, zt - 0.003); }
        for (const g of [-1, 1]) { const f = (u, v) => (g < 0 ? [x0 + 0.016 - v, x0 + 0.016 - u] : [x1 - 0.016 + u, x1 - 0.016 + v]); F.rim((p, q, e, h) => B('pedestal.end', ...f(-0.001, 0.007), p, q, e, h, 0.0022, kW, q - p > h - e ? (pt ? {} : { grain: Y }) : UP), yf + 0.033, yb - 0.012, 0.064, zt - 0.003, 0.055); B('pedestal.field', ...f(-0.001, 0.0045), yf + 0.105, yb - 0.084, 0.135, zt - 0.074, 0.0035, dimmed(kW, 1.05), UP); }
        drawer('pedestal.middle', x0 + pw + 0.004, x1 - pw - 0.004, zt - 0.09, zt - 0.006, yf + 0.01, 2); B('pedestal.middle', x0 + pw - 0.001, x1 - pw + 0.001, yf + 0.03, yf + 0.3, zt - 0.088, zt, 0); back('pedestal.modesty', x0 + pw - 0.001, x1 - pw + 0.001, 0.3, zt, yb - 0.004); B('pedestal.modesty', x0 + pw - 0.001, x1 - pw + 0.001, yb - 0.03, yb - 0.0125, 0.3, zt, 0.003, kW, UP); top('top', zt);
        // (the roll: slats on canvas down a quarter round, a lift rail with two pulls and its lock; the ends cut to the curve)
        const zr = zt + 0.03, dr = Math.min(0.42, D - 0.25), hz = H - 0.028 - zr, at = (t, o = 0) => [yb - dr + dr * 0.5 * (1 - Math.cos((t * PI) / 2)) - o * Math.cos((t * PI) / 2), zr + hz * Math.sin((t * PI) / 2) + o * Math.sin((t * PI) / 2)], nS = 15, kS = dimmed(kW, 1.04);
        for (let i = 0; i < nS; i++) { const a = at((i + 1.4) / (nS + 1.4)), b = at((i + 2.4) / (nS + 1.4)), y = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, l = Math.hypot(b[0] - a[0], b[1] - a[1]), v = [0, (b[0] - a[0]) / l, (b[1] - a[1]) / l], w = [0, -v[2], v[1]]; m.as('roll.slat', mat, () => K.sweepPath(m, [0, 0.25, 0.5, 0.75, 1].map((e) => [x0 + 0.03 + (W - 0.06) * e, y, z]), Array.from({ length: 12 }, (_, q) => { const t = (q * PI) / 6; return [Math.cos(t) * l * 0.505, Math.sin(t) * l * 0.42]; }), dimmed(kS, [1, 0.95, 1.03][i % 3]), v, {}), { joint: true }); }
        { const a = at(0), b = at(1.4 / (nS + 1.4)); B('roll.rail', x0 + 0.0325, x1 - 0.0325, a[0] - 0.006, a[0] + 0.016, zr - 0.0005, b[1] + 0.002, 0.003, kW); for (const g of [-1, 1]) bail('roll.pull', g * W * 0.24, (zr + b[1]) / 2 + 0.002, a[0] - 0.006, 0.034); key('roll.key', 0, (zr + b[1]) / 2, a[0] - 0.006); }
        for (const g of [-1, 1]) { const n = 9, xa = g < 0 ? x0 + 0.012 : x1 - 0.034; for (let i = 0; i < n; i++) { const a = at(i / n, 0.014), b = at((i + 1) / n, 0.014); m.as('roll.end', mat, () => F.slab(m, { o: [xa, 0, 0], u: Y, v: Z, w: X }, [[a[0], i ? a[1] : zr - 0.0005], [yb - 0.004, i ? a[1] : zr - 0.0005], [yb - 0.004, b[1]], [b[0], b[1]]], 0, 0.022, 0, kW, { nE: 1, nT: 1 }), { joint: true, sharp: true }); } }
        back('roll.back', x0 + 0.03, x1 - 0.03, zr - 0.0005, H - 0.026); const ty = yb - dr * 0.5 - 0.012; B('roll.top', x0 + 0.018, x1 - 0.018, ty + 0.01, yb, H - 0.0285, H - 0.0005, 0); mould('roll.top', x0 + 0.018, x1 - 0.018, ty + 0.01, H - 0.0285, OGEE.map(([a, b]) => [a * 0.9, (b * 0.028) / 0.03]));
        fineStock(T, m, R2, x0 + 0.05, x0 + W * 0.32, yf + 0.03, yb - dr - 0.02, zr, H - zt - 0.05); fineStock(T, m, R2, x1 - W * 0.3, x1 - 0.05, yf + 0.03, yb - dr - 0.02, zr, H - zt - 0.05, 'stock.r'); { const bw = W * 0.15, ya = yf + 0.035, yB = yb - dr - 0.03; if (yB - ya > 0.12) { box('blotter', 'leather', -bw, bw, ya, yB, zr - 0.0004, zr + 0.0042, 0.0015, lin(0x3a2418), JR); box('blotter.felt', 'felt', -bw + 0.02, bw - 0.02, ya + 0.004, yB - 0.004, zr + 0.002, zr + 0.0056, 0, lin(0x2a4a3a), SHARP); const a = -bw * 0.5, b = bw * 0.35; box('letter', 'paper', a, b, ya + 0.02, yB - 0.02, zr + 0.0045, zr + 0.0082, 0, lin(0xf0e6cc), SHARP); for (let i = 0; i < 5; i++) box('letter.ink', 'paper', a + 0.012, b - 0.014 - 0.02 * ((i * 2) % 3), yB - 0.036 - i * 0.014, yB - 0.0325 - i * 0.014, zr + 0.0058, zr + 0.0092, 0, lin(0x2a2a4a), SHARP); } }
        surfaces.push({ rect: [x0 + 0.05, yf + 0.03, x1 - 0.05, yb - dr - 0.04], z: zr }); clr = { front: 0.9, back: 0, side: 0 }; break;
      }
      case 'quiltrack': {
        // (turned uprights on arched feet; each quilt pieced in its own pattern, bound at the edge, hanging in soft folds)
        const t = 0.035, rails = [[-D / 2 + 0.1, H * 0.62], [D / 2 - 0.1, H - 0.04]]; for (const a of [x0, x1 - t]) { const x = a + t / 2; for (let i = 0; i < 12; i++) { const q = (e) => { const u = -1 + e / 6; return [u * (D / 2), 0.026 + 0.028 * (1 - u * u), Math.max(0, 0.022 * (1 - (u * 1.25) ** 2))]; }, b = q(i), c = q(i + 1); m.as('end', mat, () => F.slab(m, { o: [a, 0, 0], u: Y, v: Z, w: X }, [[b[0], b[2]], [c[0], c[2]], [c[0], c[1]], [b[0], b[1]]], 0, t, 0, kW, { nE: 1, nT: 1 }), { joint: true, sharp: true }); } rails.forEach(([y, z]) => { const zq = 0.03, h = z + 0.03 - zq; spun(m, 'end.post', mat, [x, y, zq], turnedLine([[0.016, 0], [0.0165, 0.06], [0.011, 0.09], [0.017, 0.12], [0.012, 0.15], [0.0155, 0.4], [0.0125, 0.64], [0.0175, 0.68], [0.0125, 0.71], [0.0165, 0.75], [0.0165, 0.9], [0.01, 0.92], [0.015, 0.96], [0.002, 1]].map(([r, e]) => [r, e * h]), 2), kW, 16); }); rod('end.brace', mat, [x, rails[0][0], rails[0][1] * 0.45], [x, rails[1][0], rails[0][1] * 0.45], 0.008, kW, { n: 10 }); }
        const SETS = [[0x8a2e24, 0xf0e6cc, 0x2a4a7a, 0xc89a3a], [0x2a4a8a, 0xf0ece0, 0x8ab0c8, 0xc8503a], [0x3a6a4a, 0xf0e6cc, 0xc8503a, 0xd8b050], [0x6a3a5a, 0xf0dcd0, 0xc87a8a, 0x3a5a5a], [0xc8783a, 0xf0e6cc, 0x6a4a2e, 0x8a9a5a]]; rails.forEach(([y, z], j) => { rod('rail.' + j, mat, [x0 + t - 0.01, y, z], [x1 - t + 0.01, y, z], 0.0125, kW, { n: 14 }); const S = pick(SETS, RS).map(lin), pat = Math.floor(RS() * 4), qa = x0 + t + 0.025, qb = x1 - t - 0.025, zl = Math.max(0.12, z - 0.5), nb = Math.round((qb - qa) / 0.14), nu = nb * 6, c9 = (qb - qa) / nu, Lf = z - zl, arc = PI * 0.0165, Lb = z - zl - 0.08, tot = Lf + arc + Lb, nv = Math.round(tot / c9), ph = RS() * 6, cf = Math.round(Lf / c9), ca = 7, cb = Math.round(Lb / c9), nV = cf + ca + cb, dist = (v) => { const e = v * nV; return e <= cf ? (e / cf) * Lf : e <= cf + ca ? Lf + ((e - cf) / ca) * arc : Lf + arc + ((e - cf - ca) / cb) * Lb; };
          const P = (o) => (u, v) => { const x = qa + u * (qb - qa), d = dist(v), r = 0.0165 - o, hang = d < Lf ? (Lf - d) / Lf : d > Lf + arc ? (d - Lf - arc) / Lb : 0, fold = hang * (0.011 * Math.sin(x * 21 + ph) + 0.005 * Math.sin(x * 43 + ph * 2)); if (d < Lf) return [x, y - r - 0.004 * hang + fold, zl + d]; if (d < Lf + arc) { const a = ((d - Lf) / arc) * PI; return [x, y - Math.cos(a) * r, z + Math.sin(a) * r]; } return [x, y + r + 0.004 * hang + fold * 0.8, z - (d - Lf - arc)]; };
          const kf = (u, v) => { const a = Math.min(nu - 1, Math.floor(u * nu)), b = Math.min(nv - 1, Math.floor((dist(v) / tot) * nv)); if (a < 1 || a > nu - 2 || b < 1 || b > nv - 2) return S[0]; const p = a % 6, q = b % 6, A = Math.floor(a / 6), C = Math.floor(b / 6), e = Math.min(p, 5 - p, q, 5 - q), al = (A + C) % 2; if (pat === 0) return (Math.floor(p / 2) + Math.floor(q / 2)) % 2 ? S[1] : al ? S[0] : S[2]; if (pat === 1) return e === 2 ? S[3] : e === 1 ? (p + q < 6 ? S[1] : S[2]) : p + q < 6 ? S[0] : S[1]; if (pat === 2) return p === q || p + q === 5 ? S[0] : e === 0 ? S[1] : al ? S[2] : S[1]; return al ? ((p > 1 && p < 4) || (q > 1 && q < 4) ? (p > 1 && p < 4 && q > 1 && q < 4 ? S[3] : S[0]) : S[1]) : e === 0 ? S[2] : S[1]; };
          F.skin(m, 'patchwork.' + j, 'fabric', nu, nV, P(0), kf, { as: { solid: false } }); F.skin(m, 'patchwork.' + j, 'fabric', Math.round(nu / 2), nV, P(0.0032), S[1], { flip: true, as: { solid: false } }); });
        clr = { front: 0.6, back: 0.3, side: 0 }; break;
      }
    }
    return { mount: 'floor', clearance: clr, surfaces, probes: [{ name: 'height', size: 'h', value: H, range: CK[s.kind].h }] };
  }

  function buildCase(s, lod, m) {
    if (lod === 0 && s.kind !== 'wrapped') return fineCase(s, m);
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod } = T, kDark = T.kDark;
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const painted = s.finish === 'painted', mat = painted ? 'gloss' : 'walnut', kW = lin(s.colors.wood), kB = lin(0xc9a14a);
    const RS = F.rng((s.colors.stock ?? s.colors.seed) | 0);
    const surfaces = [];
    let clr = { front: 0.6, back: 0, side: 0 };
    // a pull: a brass knob on a front at (x, z)
    const knob = (nm, x, z, y = yf) => { if (hi) box(nm, 'brass', x - 0.015, x + 0.015, y - 0.014, y, z - 0.008, z + 0.008, 0.003, kB); };
    // a case from z0 to z1 on short turned feet (feet) or a plinth, its front panel faces from yf
    const feet = (z) => { for (const [x, y, i] of T.corners(x0 + 0.05, x1 - 0.05, yf + 0.07, yb - 0.05)) lathe('case.foot.' + i, mat, [x, y, 0], [0, 0, 1], [[0, 0.02], [z * 0.5, 0.032], [z, 0.028]], N(10, 6), kW); };
    switch (s.kind) {
      case 'dresser': {
        const zc = 0.12, zt = 0.82;
        feet(zc);
        box('case', mat, x0 + 0.01, x1 - 0.01, yf + 0.02, yb, zc, zt, N(0.004, 0), kW);
        box('top', mat, x0, x1, yf, yb, zt, zt + 0.03, N(0.006, 0), kW);
        // three rows of drawers, two small over two wide
        const rows = [[zc + 0.02, zc + 0.22, 1], [zc + 0.24, zc + 0.44, 1], [zc + 0.46, zt - 0.02, 2]];
        rows.forEach(([a, b, n], j) => {
          const gw = (W - 0.02 - 0.012 * (n + 1)) / n;
          for (let i = 0; i < n; i++) {
            const xa = x0 + 0.01 + 0.012 + i * (gw + 0.012);
            box('drawer.' + j + '.' + i, mat, xa, xa + gw, yf, yf + 0.02, a, b, N(0.004, 0), kW);
            if (n === 1) { knob('drawer.' + j + '.k0', xa + gw * 0.25, (a + b) / 2); knob('drawer.' + j + '.k1', xa + gw * 0.75, (a + b) / 2); } else knob('drawer.' + j + '.' + i + '.k', xa + gw / 2, (a + b) / 2);
          }
        });
        // the mirror between two posts standing on the top's back
        const zm = zt + 0.03, mw = Math.min(0.8, W - 0.28), my0 = yb - 0.06, my1 = yb - 0.03;
        for (const sg of [-1, 1]) box('mirror.post.' + (sg > 0 ? 1 : 0), mat, sg > 0 ? mw / 2 : -mw / 2 - 0.04, sg > 0 ? mw / 2 + 0.04 : -mw / 2, my0, my1, zm, H - 0.1, N(0.004, 0), kW);
        box('mirror.frame', mat, -mw / 2, mw / 2, my0, my1, zm + 0.1, H, N(0.006, 0), kW);
        box('mirror', 'mirror', -mw / 2 + 0.05, mw / 2 - 0.05, my0 - 0.003, my0, zm + 0.15, H - 0.05, 0, lin(0xc8d0d4), SHARP);
        topStock(T, RS, hi, x0 + 0.03, x1 - 0.03, yf + 0.03, my0 - 0.02, zt + 0.03, H - zt - 0.04);
        surfaces.push({ rect: [x0 + 0.03, yf + 0.03, x1 - 0.03, my0 - 0.02], z: zt + 0.03 });
        break;
      }
      case 'hutch': {
        const zc = 0.08, zt = 0.86, du = Math.min(0.32, D - 0.12), zu = H - 0.09;
        box('case.plinth', mat, x0 + 0.02, x1 - 0.02, yf + 0.04, yb, 0, zc, N(0.004, 0), kW);
        box('case', mat, x0 + 0.01, x1 - 0.01, yf + 0.02, yb, zc, zt, N(0.004, 0), kW);
        const nd = W > 1.3 ? 3 : 2, gw = (W - 0.02 - 0.012 * (nd + 1)) / nd;
        for (let i = 0; i < nd; i++) { const xa = x0 + 0.022 + i * (gw + 0.012); box('case.door.' + i, mat, xa, xa + gw, yf, yf + 0.02, zc + 0.02, zt - 0.02, N(0.004, 0), kW); knob('case.door.' + i + '.k', i % 2 ? xa + 0.04 : xa + gw - 0.04, zt - 0.12); }
        box('counter', mat, x0, x1, yf, yb, zt, zt + 0.03, N(0.006, 0), kW);
        // the open upper: its back, two sides, the crown; two shelves of plates on edge
        const zb = zt + 0.03, ya = yb - du;
        box('upper.back', mat, x0 + 0.02, x1 - 0.02, yb - 0.02, yb, zb, zu, N(0.003, 0), kW);
        box('upper.side.0', mat, x0 + 0.01, x0 + 0.03, ya, yb, zb, zu, N(0.003, 0), kW);
        box('upper.side.1', mat, x1 - 0.03, x1 - 0.01, ya, yb, zb, zu, N(0.003, 0), kW);
        box('upper.crown', mat, x0 - 0.01, x1 + 0.01, ya - 0.03, yb, zu, H, N(0.006, 0), kW);
        const sh = [zb + (zu - zb) * 0.36, zb + (zu - zb) * 0.7];
        sh.forEach((z, j) => box('shelf.' + j, mat, x0 + 0.03, x1 - 0.03, ya, yb - 0.02, z - 0.02, z, N(0.003, 0), kW));
        for (const [j, z] of [[0, zb], [1, sh[0]], [2, sh[1]]]) {
          if (j === 0) { topStock(T, RS, hi, x0 + 0.04, x1 - 0.04, yf + 0.03, ya - 0.04, z, zu - zb - 0.03); continue; }
          const r = 0.09 + 0.03 * RS(), n = Math.floor((W - 0.1) / (2 * r + 0.03));
          for (let i = 0; i < n; i++) {
            const x = x0 + 0.05 + r + i * (2 * r + 0.03), k = lin(pick(CHINA, RS));
            lathe('plate.' + j + '.' + i, 'china', [x, yb - 0.04, z + r], [0, -1, 0], [[0, r], [0.012, r]], N(16, 6), k);
          }
          // (a plate rail before them: a strip they lean on)
          box('shelf.' + j + '.rail', mat, x0 + 0.03, x1 - 0.03, yb - 0.055, yb - 0.052, z, z + 0.04, 0, kW);
        }
        surfaces.push({ rect: [x0 + 0.04, yf + 0.03, x1 - 0.04, ya - 0.04], z: zb });
        break;
      }
      case 'washstand': {
        const zc = 0.12;
        feet(zc);
        box('case', mat, x0 + 0.01, x1 - 0.01, yf + 0.02, yb, zc, H - 0.025, N(0.004, 0), kW);
        box('case.drawer', mat, x0 + 0.03, x1 - 0.03, yf, yf + 0.02, H - 0.2, H - 0.045, N(0.004, 0), kW);
        knob('case.drawer.k', 0, H - 0.12);
        box('case.door', mat, x0 + 0.03, x1 - 0.03, yf, yf + 0.02, zc + 0.03, H - 0.22, N(0.004, 0), kW);
        knob('case.door.k', x1 - 0.08, H - 0.32);
        box('top', 'granite', x0, x1, yf, yb, H - 0.025, H, N(0.004, 0), lin(s.colors.top));
        // the bowl and its pitcher beside it
        const br = Math.min(0.17, D / 2 - 0.04), kc = lin(pick(CHINA, RS)), bx = -0.1;
        lathe('bowl', 'china', [bx, 0, H], [0, 0, 1], [[0, br * 0.45], [0.03, br * 0.7], [0.1, br]], N(16, 8), kc);
        lathe('bowl.pitcher', 'china', [bx + br + 0.1, 0, H], [0, 0, 1], [[0, 0.06], [0.08, 0.08], [0.2, 0.05], [0.26, 0.065]], N(14, 6), kc);
        break;
      }
      case 'trunk': {
        const zl = H - 0.09;
        box('body', mat === 'gloss' ? 'gloss' : 'leather', x0 + 0.01, x1 - 0.01, yf + 0.01, yb - 0.01, 0, zl, N(0.004, 0), painted ? kW : lin(pick([0x5a3a22, 0x3a2a1e, 0x2a3a2a, 0x6a2a22], RS)));
        box('lid', mat === 'gloss' ? 'gloss' : 'leather', x0, x1, yf, yb, zl, H, N(0.01, 0), painted ? kW : lin(pick([0x5a3a22, 0x3a2a1e], RS)));
        // wood straps round it, brass corners and the lock plate
        for (const [i, x] of [[0, x0 + W * 0.25], [1, x1 - W * 0.25]]) {
          box('strap.' + i, 'oak', x - 0.03, x + 0.03, yf - 0.004, yf + 0.01, 0.02, zl - 0.01, 0.002, lin(0x8a6a3a));
          box('strap.' + i + '.lid', 'oak', x - 0.03, x + 0.03, yf - 0.012, yf, zl + 0.01, H - 0.01, 0.002, lin(0x8a6a3a));
        }
        if (hi) box('strap.lock', 'brass', -0.04, 0.04, yf - 0.01, yf, zl - 0.07, zl + 0.03, 0.003, kB);
        for (const [x, y, i] of T.corners(x0 + 0.02, x1 - 0.02, yf + 0.02, yb - 0.02)) if (hi) box('strap.corner.' + i, 'brass', x - 0.025, x + 0.025, y - 0.025, y + 0.025, H - 0.004, H, 0, kB, SHARP);
        surfaces.push({ rect: [x0 + 0.05, yf + 0.05, x1 - 0.05, yb - 0.05], z: H });
        break;
      }
      case 'clock': {
        // a plinth, the narrower waist with its door, the hood with the dial behind glass, a crest
        const zp = 0.32, zh = H - 0.62, ww = W - 0.08;
        box('plinth', mat, x0, x1, yf, yb, 0, zp, N(0.006, 0), kW);
        box('waist', mat, -ww / 2, ww / 2, yf + 0.03, yb - 0.01, zp, zh, N(0.004, 0), kW);
        box('waist.door', mat, -ww / 2 + 0.05, ww / 2 - 0.05, yf + 0.01, yf + 0.03, zp + 0.1, zh - 0.08, N(0.004, 0), kW);
        box('hood', mat, x0, x1, yf, yb, zh, H - 0.08, N(0.006, 0), kW);
        box('hood.crest', mat, x0 + 0.04, x1 - 0.04, yf + 0.02, yb - 0.02, H - 0.08, H, N(0.006, 0), kW);
        const dr = Math.min(W / 2 - 0.07, 0.2), dz = (zh + H - 0.08) / 2;
        lathe('dial', 'china', [0, yf, dz], [0, -1, 0], [[0, dr], [0.006, dr]], N(24, 10), lin(0xf2ece0));
        if (hi) {
          lathe('dial.ring', 'brass', [0, yf + 0.001, dz], [0, -1, 0], [[0, dr + 0.012], [0.004, dr + 0.012]], N(24, 10), kB);
          const a = RS() * Math.PI * 2;
          box('dial.hand.0', 'powder', -0.006, 0.006, yf - 0.01, yf - 0.006, dz, dz + dr * 0.6, 0, kDark, SHARP);
          rod('dial.hand.1', 'powder', [0, yf - 0.0095, dz], [Math.cos(a) * dr * 0.85, yf - 0.0095, dz + Math.sin(a) * dr * 0.85], 0.004, kDark, { n: 6 });
        }
        clr = { front: 0.5, back: 0, side: 0 };
        break;
      }
      case 'wardrobe': {
        const zc = 0.1, zt = H - 0.1;
        box('case.plinth', mat, x0 + 0.01, x1 - 0.01, yf + 0.02, yb, 0, zc, N(0.004, 0), kW);
        box('case', mat, x0 + 0.01, x1 - 0.01, yf + 0.02, yb, zc, zt, N(0.004, 0), kW);
        const gw = (W - 0.02 - 0.036) / 2;
        for (let i = 0; i < 2; i++) {
          const xa = x0 + 0.022 + i * (gw + 0.012);
          box('door.' + i, mat, xa, xa + gw, yf, yf + 0.02, zc + 0.02, zt - 0.02, N(0.004, 0), kW);
          // two raised panels a door
          if (hi) for (const [a, b, j] of [[zc + 0.12, (zc + zt) / 2 - 0.05, 0], [(zc + zt) / 2 + 0.05, zt - 0.12, 1]]) box('door.' + i + '.panel.' + j, mat, xa + 0.08, xa + gw - 0.08, yf - 0.01, yf, a, b, 0.004, kW);
          knob('door.' + i + '.k', i ? xa + 0.04 : xa + gw - 0.04, (zc + zt) / 2);
        }
        box('crown', mat, x0 - 0.02, x1 + 0.02, yf - 0.03, yb, zt, H, N(0.008, 0), kW);
        surfaces.push({ rect: [x0 + 0.02, yf, x1 - 0.02, yb - 0.02], z: H });
        break;
      }
      case 'rolltop': {
        const zt = 0.74, pw = Math.min(0.42, W * 0.3);
        for (const [i, a, b] of [[0, x0, x0 + pw], [1, x1 - pw, x1]]) {
          box('pedestal.' + i, mat, a, b, yf + 0.03, yb, 0, zt, N(0.004, 0), kW);
          for (let j = 0; j < 3; j++) { const za = 0.06 + j * (zt - 0.08) / 3, zb = za + (zt - 0.08) / 3 - 0.012; box('pedestal.' + i + '.drawer.' + j, mat, a + 0.015, b - 0.015, yf + 0.01, yf + 0.03, za, zb, N(0.003, 0), kW); knob('pedestal.' + i + '.k.' + j, (a + b) / 2, (za + zb) / 2, yf + 0.01); }
        }
        box('pedestal.modesty', mat, x0 + pw, x1 - pw, yb - 0.03, yb, 0.3, zt, N(0.003, 0), kW);
        box('top', mat, x0, x1, yf, yb, zt, zt + 0.03, N(0.006, 0), kW);
        // the roll: its sides and the curved tambour, in steps, closed over the pigeonholes
        const zr = zt + 0.03, dr = Math.min(0.42, D - 0.25);
        const steps = [[dr, (H - zr) * 0.4], [dr * 0.78, (H - zr) * 0.7], [dr * 0.5, H - zr]];
        let za = zr;
        steps.forEach(([d, z], j) => { box('roll.' + j, mat, x0 + 0.01, x1 - 0.01, yb - d, yb, za, zr + z, N(0.004, 0), kW); za = zr + z; });
        topStock(T, RS, hi, x0 + 0.05, x1 - 0.05, yf + 0.03, yb - dr - 0.04, zt + 0.03, H - zt - 0.05);
        surfaces.push({ rect: [x0 + 0.05, yf + 0.03, x1 - 0.05, yb - dr - 0.04], z: zt + 0.03 });
        clr = { front: 0.9, back: 0, side: 0 };
        break;
      }
      case 'quiltrack': {
        // two end boards, two rails (the front one lower), a quilt over each, hanging both sides
        // (each end a foot runner and two posts, the front one lower: the rails between their tops)
        const t = 0.035, rails = [[-D / 2 + 0.1, H * 0.62], [D / 2 - 0.1, H - 0.04]];
        for (const [i, a] of [[0, x0], [1, x1 - t]]) {
          box('end.' + i, mat, a, a + t, yf, yb, 0, 0.04, N(0.006, 0), kW);
          rails.forEach(([y, z], j) => box('end.' + i + '.post.' + j, mat, a, a + t, y - t / 2, y + t / 2, 0.04, z + 0.03, N(0.005, 0), kW));
        }
        rails.forEach(([y, z], j) => {
          rod('rail.' + j, mat, [x0 + t - 0.01, y, z], [x1 - t + 0.01, y, z], 0.015, kW, { n: N(12, 6) });
          const kq = lin(pick([0x8a2e24, 0x2a4a8a, 0xe8dcc0, 0x3a6a4a, 0xc89a3a, 0x6a3a5a], RS)), qa = x0 + t + 0.03, qb = x1 - t - 0.03, zt = z + 0.015, zl = Math.max(0.12, z - 0.5);
          box('patchwork.' + j, 'fabric', qa, qb, y - 0.03, y + 0.03, zt, zt + 0.012, N(0.004, 0), kq);
          box('patchwork.' + j + '.front', 'fabric', qa, qb, y - 0.042, y - 0.03, zl, zt + 0.012, N(0.004, 0), kq);
          box('patchwork.' + j + '.back', 'fabric', qa, qb, y + 0.03, y + 0.042, zl + 0.08, zt + 0.012, N(0.004, 0), kq);
        });
        clr = { front: 0.6, back: 0.3, side: 0 };
        break;
      }
      case 'wrapped': {
        // a moving blanket over whatever it is, two straps round it
        const kb = lin(pick([0x3a4a6a, 0x5a5e66, 0x2a3a5a, 0x6a5a4a], F.rng(s.colors.seed | 0)));
        // (its feet show under the hem; a second blanket over the top half; both bound at the hem and stitched in zigzags)
        const zh = 0.1, zs = H * 0.52, kb2 = lin([0x8a4a3a, 0x4a6a5a, 0x7a7e86, 0x8a7a4a][Math.floor(kb[2] * 97) % 4]), kS = lin(0xd8782a);
        for (const [x, y, i] of T.corners(x0 + 0.07, x1 - 0.07, yf + 0.07, yb - 0.07)) box('foot.' + i, 'walnut', x - 0.03, x + 0.03, y - 0.03, y + 0.03, 0, zh + 0.012, N(0.004, 0), kW);
        box('body', 'fabric', x0 + 0.012, x1 - 0.012, yf + 0.012, yb - 0.012, zh, zs + 0.07, N(0.02, 0), kb);
        box('body', 'fabric', x0 + 0.005, x1 - 0.005, yf + 0.005, yb - 0.005, zs, H - 0.004, N(0.02, 0), kb2);
        if (hi) {
          const zig = (o, u, v, w, L, h, k) => m.as('body.stitch', 'fabric', () => { const n = Math.max(2, Math.round(L / 0.13)), p = L / n, q = Math.max(2, Math.round(h / 0.08)), g = h / q, A = Math.min(0.055, p * 0.45), t = 0.008; for (let i = 0; i < n; i++) for (let j = 0; j < q; j++) { const a = (i + 0.5) * p - A / 2 - t / 2 + (j % 2 ? A : 0), b = (i + 0.5) * p - A / 2 - t / 2 + (j % 2 ? 0 : A); F.slab(m, { o, u, v, w }, [[a, j * g], [a + t, j * g], [b + t, (j + 1) * g], [b, (j + 1) * g]], -0.001, 0.0028, 0, k, { nE: 1, nT: 1 }); } }, { joint: true, sharp: true });
          const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], lay = (e, za, zb, k) => { zig([x0 + 0.03, yf + e, za], X, Z, [0, -1, 0], W - 0.06, zb - za, k); zig([x0 + e, yb - 0.03, za], [0, -1, 0], Z, [-1, 0, 0], D - 0.06, zb - za, k); zig([x1 - e, yf + 0.03, za], Y, Z, X, D - 0.06, zb - za, k); };
          lay(0.012, zh + 0.045, zs - 0.004, kb.map((v) => v * 0.55)); lay(0.005, zs + 0.04, H - 0.03, kb2.map((v) => v * 0.55)); zig([x0 + 0.03, yf + 0.03, H - 0.004], X, Y, Z, W - 0.06, D - 0.06, kb2.map((v) => v * 0.55));
          for (const [e, z, k] of [[0.012, zh, kb], [0.005, zs, kb2]]) { const kh = k.map((v) => v * 0.4), n = 'body.hem'; box(n, 'fabric', x0 + e + 0.02, x1 - e - 0.02, yf + e - 0.003, yf + e + 0.001, z + 0.003, z + 0.032, 0, kh); for (const [p, q] of [[x0 + e - 0.003, x0 + e + 0.001], [x1 - e - 0.001, x1 - e + 0.003]]) box(n, 'fabric', p, q, yf + e + 0.02, yb - e - 0.02, z + 0.003, z + 0.032, 0, kh); }
          // (two straps, each with its buckle and a loose end; the mover's tag, packing tape over the lap)
          // (a strap's edge never level with a turn of the stitching)
          const clear = (z, za, zb) => { const g = (zb - za) / Math.max(2, Math.round((zb - za) / 0.08)); let q = z; for (let t = 0; t < 12; t++) { if ([0, 0.001, 0.034, 0.035].every((e) => { const f = (q + e - za) / g; return Math.abs(f - Math.round(f)) * g > 0.0012; })) break; q += 0.0017; } return q; };
          [[clear(H * 0.3, zh + 0.045, zs - 0.004), 0.016], [clear(H * 0.76, zs + 0.04, H - 0.03), 0.009]].forEach(([z, e], i) => {
            const nm = 'strap'; box(nm, 'plastic', x0 + 0.012, x1 - 0.012, yf, yf + e, z, z + 0.035, 0, kS); box(nm, 'plastic', x0 + 0.012, x1 - 0.012, yb - e, yb, z, z + 0.035, 0, kS); box(nm, 'plastic', x0, x0 + e, yf + 0.012, yb - 0.012, z + 0.001, z + 0.034, 0, kS); box(nm, 'plastic', x1 - e, x1, yf + 0.012, yb - 0.012, z + 0.001, z + 0.034, 0, kS);
            const bx = W * (i ? 0.2 : -0.22); box('strap.buckle', 'chrome', bx - 0.035, bx + 0.035, yf - 0.012, yf + 0.0004, z - 0.006, z + 0.041, 0.003, lin(0xb8bcc0)); box('strap.end', 'plastic', bx + 0.036, bx + 0.066, yf - 0.0035, yf + 0.0004, z - 0.16, z + 0.03, 0, kS);
          });
          const tx = W * (kb[0] > 0.05 ? 0.16 : -0.16), tz = H * 0.6, y = yf + 0.0025; box('tag', 'paper', tx - 0.09, tx + 0.09, y - 0.004, y, tz, tz + 0.12, 0, lin(0xf4f0e4)); F.words(m, 'tag.word', 'gloss', ['FRAGILE', 'HOLD', 'SOLD', 'THIS SIDE UP'][Math.floor(kb[1] * 131 + W * 50) % 4], tx, tz + 0.055, 0.045, y - 0.0074, y - 0.0036, lin(0xb8302a), { wide: 0.15 }); box('tag.line', 'paper', tx - 0.07, tx + 0.07, y - 0.0072, y - 0.0036, tz + 0.025, tz + 0.03, 0, lin(0x3a3a3e));
        }
        clr = { front: 0.3, back: 0, side: 0 };
        break;
      }
    }
    return { mount: 'floor', clearance: clr, surfaces, probes: [{ name: 'height', size: 'h', value: H, range: CK[s.kind].h }] };
  }

  // ---- the wall groups seen close ---------------------------------------------------------------------
  // a dinner plate leaning at y, z its foot: a well, a rim, a gilt edge, three ways of painting
  function plateAt(m, n, x, y, z, r, kc, how, a = 0.17) {
    const [g, p, q] = kc.map(lin), U = [0, Math.sin(a), Math.cos(a)], V = [0, -Math.cos(a), Math.sin(a)], C = [x, y - r * Math.sin(a), z + r * Math.cos(a) - 0.0042], ln = [[0, 0.0045], [0.2, 0.0045], [0.4, 0.0045], [0.56, 0.005], [0.66, 0.0095], [0.78, 0.013], [0.9, 0.0155], [0.97, 0.0165], [1, 0.0155], [0.985, 0.0125], [0.66, 0.003], [0.5, 0], [0, 0]], L = ln.length - 1;
    F.skin(m, n, 'plastic', L, 48, (u, v) => { const [e, d] = ln[Math.round(u * L)], t = v * 2 * PI, c = Math.cos(t) * r * e, f = Math.sin(t) * r * e; return [C[0] + c, C[1] + U[1] * f + V[1] * d, C[2] + U[2] * f + V[2] * d]; }, (u, v) => { const i = Math.floor(u * L), s = Math.floor(v * 48); if (i >= 6 && i <= 8) return p; if (i > 8) return g; if (how === 0) return i === 3 ? q : i === 5 && s % 3 === 0 ? p : g; if (how === 1) return i === 0 || (i === 1 && s % 5 < 3) ? p : i === 2 && s % 5 === 1 ? q : i === 5 ? p : g; return i === 4 || i === 5 ? ((s + i) % 2 ? p : g) : i < 2 ? q : g; }, { wrap: true, as: { solid: false } });
  }
  // tools both groups use: a slab facing the room at y, a bent bar, a turned thing looking out of the wall
  function wallKit(m) {
    const T = F.kitTools(m, true), { box, lathe, rod } = T;
    return { box, lathe, rod, B: (n, mt, a, b, y0, y1, z0, z1, k, r = 0.002, g) => box(n, mt, a, b, y0, y1, z0, z1, r, k, Object.assign({}, r ? JR : { as: { joint: true, sharp: true } }, g)),
      face: (n, mt, x, y, z, pts, d0, d1, k, r = 0, dn = 0.05) => m.as(n, mt, () => F.slab(m, { o: [x, y, z], u: X, v: Z, w: FW }, F.densify(pts, r ? Math.min(dn, 130 * r) : dn), d0, d1, r, k, { nE: 1, nT: 1 }), { joint: true, sharp: !r }),
      bar: (n, mt, P, r, k, side = Y, sd = 8, scale) => m.as(n, mt, () => K.sweepPath(m, P, Array.isArray(r) ? r : K.circle(r, sd), k, side, Object.assign({ smooth: !Array.isArray(r) }, scale ? { scale } : {})), { joint: true }),
      ring: (n, mt, c, ax, R0, r, k, a = 28, b = 7) => m.as(n, mt, () => K.torus(m, c, ax, R0, r, a, b, k), { joint: true }) };
  }
  // one clock in a square 2r wide and high, its back on the wall at yb, d deep
  // (black and ebonized wood stays dark but never so dark its moldings vanish)
  const lift = (k, q = 0.07) => { const h = Math.max(...k); return h >= q ? k : k.map((v) => v * 0.5 + (q - h * 0.5) * (h > 0 ? 0.4 + 0.6 * (v / h) : 1)); };
  function fineClock(m, t, k, cx, cz, r, d, yb, round, kc, RS, full) {
    const { box, lathe, rod, B, face, bar, ring } = t, nm = 'case.' + k, kB = ((kc = lift(kc)), lin(0xc9a14a)), kI = lin(0x1c1a18), time = 1 + RS() * 11, k2 = dimmed(kc, 1.25), fig = r > 0.13 && RS() < 0.5, dial = (x, y, z, R0, f = fig) => { dialFace(m, 'hand.' + k, x, y, z, R0, time, f); lathe('face.' + k, 'paper', [x, y + 0.0004, z], FW, [[0, R0 + 0.0026], [0.0036, R0 + 0.0026]], 30, lin(0xeae2cc)); };
    const q9 = Math.floor(RS() * 3), kind = !round && full ? 2 : q9; lathe(nm, 'walnut', [cx, yb, cz + (kind === 0 && !round ? r * 0.34 : 0)], FW, [[0, r * 0.22], [d * 0.36, r * 0.22]], 12, kc, { as: { wall: true } }); // (three sorts of each)
    if (round && kind === 1) { // (a sunburst: gilt rays long and short round a small dial)
      const n = 32, R0 = r * 0.4; for (let i = 0; i < n; i++) { const a = (i * 2 * PI) / n, l = i % 2 ? r * 0.8 : r * 0.998, c = Math.cos(a), s = Math.sin(a), w9 = r * (i % 2 ? 0.026 : 0.034), b = R0 * 0.94; m.as(nm + '.ray', 'brass', () => F.slab(m, { o: [cx, yb - d * (i % 2 ? 0.3 : 0.42), cz], u: [c, 0, s], v: [-s, 0, c], w: FW }, [[b, -w9], [b + (l - b) * 0.55, -w9 * 0.72], [l, 0], [b + (l - b) * 0.55, w9 * 0.72], [b, w9]], -0.0035, 0.0035, 0, dimmed(kB, i % 2 ? 0.86 : 1), { nE: 1, nT: 1 }), { joint: true, sharp: true }); }
      lathe(nm, 'brass', [cx, yb, cz], FW, [[0, R0 * 0.9], [d * 0.5, R0 * 0.98], [d * 0.62, R0 * 1.04], [d * 0.78, R0 * 1.06], [d * 0.9, R0 * 1.0], [d * 0.94, R0 * 0.93], [d * 0.86, R0 * 0.9]], 36, kB); dial(cx, yb - d * 0.84, cz, R0 * 0.84, false); ring(nm + '.bead', 'brass', [cx, yb - d * 0.93, cz], Y, R0 * 0.945, Math.max(0.0018, r * 0.012), dimmed(kB, 1.15), 36, 6); return;
    }
    if (round) { // (a turned case, a brass bezel; the other sort in iron, a station's, with a cap at the top)
      const iron = kind === 2, mt = iron ? 'gloss' : 'walnut', kk = iron ? lin(0x24282a) : kc; lathe(nm, mt, [cx, yb, cz], FW, [[0, r * 0.93], [d * 0.12, r * 0.985], [d * 0.24, r], [d * 0.38, r * 0.99], [d * 0.44, r * 0.95], [d * 0.5, r * 0.95], [d * 0.58, r * 0.965], [d * 0.72, r * 0.945], [d * 0.84, r * 0.88], [d * 0.88, r * 0.84], [d * 0.8, r * 0.82]], 44, kk);
      ring('face.' + k, 'brass', [cx, yb - d * 0.872, cz], Y, r * 0.826, r * 0.022, kB, 40, 8); dial(cx, yb - d * 0.78, cz, r * 0.79); if (!iron) for (let i = 0; i < 4; i++) { const a = PI / 4 + (i * PI) / 2; lathe(nm + '.peg', 'brass', [cx + Math.cos(a) * r * 0.945, yb - d * 0.45, cz + Math.sin(a) * r * 0.945], FW, [[0, r * 0.022], [0.004, r * 0.02], [0.006, r * 0.01]], 10, kB); } else for (let i = 0; i < 12; i++) { const a = (i * PI) / 6; lathe(nm + '.peg', 'chrome', [cx + Math.cos(a) * r * 0.95, yb - d * 0.45, cz + Math.sin(a) * r * 0.95], FW, [[0, r * 0.018], [0.003, r * 0.016], [0.0045, r * 0.008]], 8, lin(0x9aa0a4)); } return;
    }
    if (kind === 0) { // (a schoolhouse clock: an eight-sided head, a drop with its pendulum behind glass)
      const R0 = r * 0.66, zc = cz + r - R0, oc = (q) => Array.from({ length: 8 }, (_, i) => { const a = PI / 8 + (i * PI) / 4; return [Math.cos(a) * q, Math.sin(a) * q]; }), ok = 1 / Math.cos(PI / 8); face(nm, 'walnut', cx, yb, zc, oc(R0 * ok * 0.97), 0, d * 0.7, kc, 0.003); for (let i = 0; i < 8; i++) { const [a, b] = [i, (i + 1) % 8], P = (q, j) => oc(q)[j], O = R0 * ok, I = R0 * ok * 0.84; m.as(nm + '.rim', 'walnut', () => F.slab(m, { o: [cx, yb - d * 0.69, zc], u: X, v: Z, w: FW }, [P(I, a), P(O, a), P(O, b), P(I, b)], 0, d * 0.2, 0.0022, i % 2 ? k2 : dimmed(k2, 0.92), { nE: 1, nT: 1 }), { joint: true }); }
      ring('face.' + k, 'brass', [cx, yb - d * 0.78, zc], Y, R0 * 0.8, r * 0.018, kB, 36, 7); dial(cx, yb - d * 0.69, zc, R0 * 0.77, true);
      const zt = zc - R0 * 0.9, zb = cz - r, w = r * 0.34, h = zt - zb; face(nm, 'walnut', cx, yb, 0, [[-w, zt], [-w, zb + h * 0.3], [-w * 0.55, zb + 0.001], [w * 0.55, zb + 0.001], [w, zb + h * 0.3], [w, zt]].reverse().map((p) => p), 0, d * 0.56, kc, 0.003); for (const g of [-1, 1]) { const q = [[w, zt], [w * 1.5, zt], [w * 1.46, zt - h * 0.2], [w * 1.26, zt - h * 0.32], [w * 1.15, zt - h * 0.47], [w, zt - h * 0.56]].map(([a, b]) => [g * a, b]); face(nm + '.ear', 'walnut', cx, yb, 0, g > 0 ? q.reverse() : q, 0, d * 0.4, k2, 0.002); }
      const gl = r * 0.2, zg = zb + h * 0.5; box(nm + '.rim', 'gloss', cx - gl, cx + gl, yb - d * 0.575, yb - d * 0.55, zg - gl * 0.9, zg + gl * 0.9, 0, lin(0x171310), SHARP); F.rim((a, b, e, f) => B(nm + '.rim', 'brass', a, b, yb - d * 0.66, yb - d * 0.555, e, f, kB, 0.0012), cx - gl - 0.005, cx + gl + 0.005, zg - gl * 0.9 - 0.005, zg + gl * 0.9 + 0.005, 0.0065); B('hand.' + k + '.bob', 'brass', cx - 0.0016, cx + 0.0016, yb - d * 0.6, yb - d * 0.57, zg, zg + gl * 0.86, kB, 0); lathe('hand.' + k + '.bob', 'brass', [cx, yb - d * 0.572, zg - gl * 0.1], FW, [[0, gl * 0.44], [0.0025, gl * 0.46], [0.005, gl * 0.34], [0.006, gl * 0.1]], 20, kB); return;
    }
    if (kind === 1) { // (a cuckoo clock: a steep roof with carved leaves, the bird's door, weights on chains)
      const w = r * 0.62, zr = cz + r, ze = cz + r * 0.28, zb = cz - r * 0.34, kd = dimmed(kc, 0.72), kL = dimmed(lin(0x4a5a2e), 1); face(nm, 'walnut', cx, yb, 0, [[-w, zb], [w, zb], [w, ze], [0, zr - r * 0.12], [-w, ze]], 0, d * 0.66, kc, 0.002);
      for (const g of [-1, 1]) { const A = [g * (w + r * 0.2), ze - r * 0.14], E = [0, zr - 0.001], t9 = r * 0.085, l = Math.hypot(E[0] - A[0], E[1] - A[1]), nx = (-(E[1] - A[1]) / l) * g, nz = ((E[0] - A[0]) / l) * g, s = nz < 0 ? -1 : 1, q = [A, E, [0, E[1] - t9 * 1.25], [A[0] - 0, A[1] - t9 * 1.25]]; void nx; void s; face(nm, 'walnut', cx, yb, 0, g < 0 ? q.slice().reverse() : q, 0, d * 0.96, kd, 0.0018); for (let i = 1; i < 6; i++) { const u = i / 6, x = A[0] + (E[0] - A[0]) * u, z = A[1] + (E[1] - A[1]) * u; face(nm, 'walnut', cx, yb, 0, [[x - 0.002, z - t9 * 1.1], [x + 0.002, z - t9 * 1.1], [x + 0.002, z - 0.004], [x - 0.002, z - 0.004]], d * 0.958, d * 0.975, dimmed(kd, 0.6)); } }
      const leaf = (x, z, a, l, kk) => { const c = Math.cos(a), s = Math.sin(a); F.skin(m, nm + '.leaf', 'walnut', 7, 4, (u, v) => { const wd = l * 0.34 * Math.sin(PI * Math.pow(u, 0.8)) * (1 + 0.22 * Math.cos(u * 19)), b = (v - 0.5) * 2 * wd, h = 0.0045 * (1 - Math.abs(v - 0.5) * 1.6) + 0.002 * Math.sin(u * PI); return [cx + x + c * u * l - s * b, yb - d * 0.66 - 0.0004 - h, z + s * u * l + c * b]; }, kk, { as: { solid: false } }); }; for (const g of [-1, 1]) { leaf(g * w * 0.62, zb + 0.012, PI / 2 - g * 0.15, r * 0.34, kL); leaf(g * w * 0.72, zb + r * 0.24, PI / 2 + g * 0.35, r * 0.3, dimmed(kL, 1.3)); leaf(g * w * 0.3, zb + 0.008, PI / 2 + g * 1.15, r * 0.3, dimmed(kL, 1.15)); }
      const zd = ze - r * 0.14; dial(cx, yb - d * 0.66, zb + (ze - zb) * 0.46, r * 0.235, false); ring('face.' + k, 'walnut', [cx, yb - d * 0.685, zb + (ze - zb) * 0.46], Y, r * 0.261, r * 0.019, kd, 28, 6); void zd;
      { const dz = ze + r * 0.14, dw = r * 0.1; face('face.' + k + '.hole', 'gloss', cx, yb - d * 0.659, dz, [[-dw, 0], [dw, 0], [dw, dw * 1.3], [0, dw * 2], [-dw, dw * 1.3]], -0.003, 0.0012, lin(0x120e0a)); B(nm + '.door', 'walnut', cx - dw - dw * 1.5, cx - dw, yb - d * 0.655 - Math.max(0.0032, d * 0.045), yb - d * 0.655, dz + 0.001, dz + dw * 1.4, k2, 0.0012); const bq = [cx, yb - d * 0.78, dz + dw * 0.72]; rod(nm + '.bird', 'walnut', [cx, yb - d * 0.655, dz + 0.004], [cx, yb - d * 0.84, dz + 0.004], 0.0022, k2, { n: 6 }); lathe(nm + '.bird', 'gloss', [bq[0], bq[1] + dw * 0.5, bq[2] - dw * 0.1], [0, -1, 0.25], [[0, dw * 0.1], [dw * 0.3, dw * 0.34], [dw * 0.62, dw * 0.4], [dw * 0.95, dw * 0.24], [dw * 1.15, dw * 0.27], [dw * 1.4, dw * 0.1], [dw * 1.62, dw * 0.02]], lin(0x7a4a2a), 10); }
      const kk = lin(0x8a6a3a), zc9 = cz - r; for (const g of [-1, 1]) { const x = cx + g * r * 0.17, zl = zc9 + r * (g > 0 ? 0.0 : 0.13), yh = yb - d * 0.32, hl = r * 0.24; rod(nm + '.chain', 'brass', [x, yh, zl + hl - 0.002], [x, yh, zb + 0.004], 0.0016, kk, { n: 5 }); for (let z = zl + hl + 0.006, i = 0; z < zb - 0.004; z += 0.0105, i++) ring(nm + '.chain', 'brass', [x, yh, z], i % 2 ? X : Y, 0.004, 0.0013, kk, 8, 4); const P = []; for (let i = 0; i <= 12; i++) { const u = i / 12; P.push([hl * u, (i % 2 ? 1 : 0.86) * r * 0.062 * Math.sin(PI * Math.min(1, u * 0.86 + 0.08)) ** 0.7 + 0.0008]); } lathe(nm + '.weight', 'iron', [x, yh, zl], Z, P, 12, lin(0x3a2a1c)); }
      { const x = cx, yh = yb - d * 0.18, zl = zc9 + r * 0.26; rod('hand.' + k + '.bob', 'walnut', [x, yh, zl], [x, yh, zb + 0.003], 0.0022, k2, { n: 6 }); leaf(0, zl - r * 0.07, PI / 2, 0.001, kL); lathe('hand.' + k + '.bob', 'walnut', [x, yh - 0.0035, zl], Y, [[0, r * 0.05], [0.002, r * 0.06], [0.006, r * 0.06], [0.008, r * 0.05]], 18, k2); } return;
    }
    // (a square case, molded and stepped, brass in its corners)
    F.rim((a, b, e, f) => B(nm, 'walnut', a, b, yb - d * 0.62, yb, e, f, kc, 0.004, { grain: b - a > f - e ? X : Z }), cx - r, cx + r, cz - r, cz + r, r * 0.16); F.rim((a, b, e, f) => B(nm + '.rim', 'walnut', a, b, yb - d * 0.86, yb - d * 0.4, e, f, k2, 0.0035, { grain: b - a > f - e ? X : Z }), cx - r * 0.9, cx + r * 0.9, cz - r * 0.9, cz + r * 0.9, r * 0.085); F.rim((a, b, e, f) => B(nm + '.gilt', 'brass', a, b, yb - d * 0.68, yb - d * 0.5, e, f, kB, 0.0012), cx - r * 0.825, cx + r * 0.825, cz - r * 0.825, cz + r * 0.825, r * 0.028); B(nm, 'walnut', cx - r * 0.81, cx + r * 0.81, yb - d * 0.56, yb - 0.001, cz - r * 0.81, cz + r * 0.81, dimmed(kc, 0.7), 0);
    dial(cx, yb - d * 0.56, cz, r * 0.7, true); ring('face.' + k, 'brass', [cx, yb - d * 0.575, cz], Y, r * 0.725, r * 0.016, kB, 36, 6); for (const a of [-1, 1]) for (const b of [-1, 1]) { const o = [cx + a * r * 0.68, yb - d * 0.56, cz + b * r * 0.68]; lathe(nm + '.corner', 'brass', o, FW, [[0, r * 0.045], [0.003, r * 0.042], [0.006, r * 0.02]], 12, kB); for (const [u, v] of [[-a, 0], [0, -b]]) { const c = [u, 0, v], q = [-v, 0, u]; m.as(nm + '.corner', 'brass', () => F.slab(m, { o, u: c, v: q, w: FW }, [[r * 0.03, -r * 0.022], [r * 0.1, -r * 0.034], [r * 0.2, 0], [r * 0.1, r * 0.034], [r * 0.03, r * 0.022]], 0, 0.003, 0, kB, { nE: 1, nT: 1 }), { joint: true, sharp: true }); } }
    lathe(nm, 'brass', [cx, yb - d * 0.3, cz + r - 0.0016], Z, [[0, 0.004], [0.0012, 0.004]], 8, kB);
  }
  // one mirror, w half wide (round: r), h half high
  function fineMirror(m, t, k, cx, cz, r, w, h, d, yb, round, kf, RS) {
    const { box, lathe, B, face, ring } = t, nm = 'frame.' + k, kg = lin(0xc8d0d4), kd = dimmed((kf = lift(kf)), 0.7), kh = dimmed(kf, 1.25), sort = Math.floor(RS() * 3), drop = (x, z, a, l, q = 0.3) => { const c = Math.cos(a), s = Math.sin(a); F.skin(m, nm + '.leaf', 'brass', 7, 4, (u, v) => { const wd = l * q * Math.sin(PI * Math.pow(u, 0.75)) * (1 + 0.14 * Math.cos(u * 21)), b = (v - 0.5) * 2 * wd, e = 0.0015 + 0.006 * Math.sin(PI * u) * (1 - Math.abs(v - 0.5) * 1.7); return [x + c * u * l - s * b, yb - d * (round ? 0.86 : 0.7) - e, z + s * u * l + c * b]; }, kh, { as: { solid: false } }); };
    lathe(nm, 'brass', [cx, yb, cz], FW, [[0, r * 0.2], [d * 0.34, r * 0.2]], 12, kf, { as: { wall: true } });
    if (round) {
      const I = r * (sort === 1 ? 0.72 : 0.8), g = r - I; lathe(nm, 'brass', [cx, yb, cz], FW, [[0, r * 0.97], [d * 0.3, r], [d * 0.5, r - g * 0.06], [d * 0.62, r - g * 0.22], [d * 0.56, r - g * 0.34], [d * 0.7, r - g * 0.5], [d * 0.9, r - g * 0.66], [d * 0.96, r - g * 0.78], [d * 0.86, r - g * 0.9], [d * 0.5, I + 0.0006], [d * 0.48, I - 0.004]], 52, kf);
      lathe('glass.' + k, 'mirror', [cx, yb - d * 0.5, cz], FW, [[0, I - 0.001], [0.003, I - 0.001], [0.0045, I - 0.016]], 44, kg); const n = Math.round((2 * PI * (r - g * 0.34)) / (sort === 1 ? 0.03 : 0.018)); if (sort !== 2) for (let i = 0; i < n; i++) { const a = (i * 2 * PI) / n; if (sort === 1) drop(cx + Math.cos(a) * (r - g * 0.9), cz + Math.sin(a) * (r - g * 0.9), a + 0.5, g * 0.85, 0.36); else lathe(nm + '.bead', 'brass', [cx + Math.cos(a) * (r - g * 0.3), yb - d * 0.57, cz + Math.sin(a) * (r - g * 0.3)], FW, [[0, 0.0062], [0.003, 0.0058], [0.0055, 0.0025]], 7, kh); }
      else for (const q of [0.14, 0.5]) ring(nm + '.ring', 'walnut', [cx, yb - d * (q > 0.3 ? 0.72 : 0.5), cz], Y, r - g * q, 0.0035, kd, 52, 6); return;
    }
    const fw = Math.min(0.062, w * 0.24), G = (a, b, e, f) => ({ grain: b - a > f - e ? X : Z }), a0 = cx - w, b0 = cx + w, e0 = cz - h, f0 = cz + h, mt = sort === 2 ? 'walnut' : 'brass'; const step = (n, i, t9, ya, yc, kk, rr = 0.003, mm = mt) => F.rim((a, b, e, f) => B(nm + n, mm, a, b, yb - ya, yb - yc, e, f, kk, rr, mm === 'walnut' ? G(a, b, e, f) : {}), a0 + i, b0 - i, e0 + i, f0 - i, t9);
    step('', 0, fw * 0.5, d * 0.62, 0, kf, 0.004); step('.cove', fw * 0.44, fw * 0.3, d * 0.46, 0.001, kd, 0.002); step('.lip', fw * 0.68, fw * 0.32, d * 0.72, d * 0.2, kh, 0.0025, 'brass'); box('glass.' + k, 'mirror', a0 + fw * 0.9, b0 - fw * 0.9, yb - d * 0.36 - Math.max(0.0032, d * 0.09), yb - d * 0.36, e0 + fw * 0.9, f0 - fw * 0.9, 0, kg, SHARP);
    for (const [a, b, e, f] of [[a0 + fw, b0 - fw, e0 + fw, e0 + fw + 0.012], [a0 + fw, b0 - fw, f0 - fw - 0.012, f0 - fw]]) void [a, b, e, f];
    if (sort !== 2) { const n = (l) => Math.max(4, Math.round(l / 0.019)), yB = yb - d * 0.455; for (const z of [e0 + fw * 0.59, f0 - fw * 0.59]) { const q = n(2 * w - 2 * fw); for (let i = 0; i < q; i++) lathe(nm + '.bead', 'brass', [a0 + fw + ((2 * w - 2 * fw) * (i + 0.5)) / q, yB, z], FW, [[0, 0.0058], [0.003, 0.0054], [0.005, 0.002]], 7, kh); } for (const x of [a0 + fw * 0.59, b0 - fw * 0.59]) { const q = n(2 * h - 2 * fw); for (let i = 0; i < q; i++) lathe(nm + '.bead', 'brass', [x, yB, e0 + fw + ((2 * h - 2 * fw) * (i + 0.5)) / q], FW, [[0, 0.0058], [0.003, 0.0054], [0.005, 0.002]], 7, kh); } }
    for (const g of [-1, 1]) for (const v of [-1, 1]) { const o = [cx + g * (w - fw * 0.5), cz + v * (h - fw * 0.5)]; lathe(nm + '.corner', sort === 2 ? 'walnut' : 'brass', [o[0], yb - d * 0.6, o[1]], FW, [[0, fw * 0.48], [d * 0.14, fw * 0.48], [d * 0.18, fw * 0.4], [d * 0.18, fw * 0.3], [d * 0.28, fw * 0.24], [d * 0.34, fw * 0.1]], 18, sort === 2 ? dimmed(kf, 1.15) : kh); if (sort === 1) { drop(o[0] - g * fw * 0.42, o[1], g > 0 ? PI : 0, fw * 1.4); drop(o[0], o[1] - v * fw * 0.42, v > 0 ? -PI / 2 : PI / 2, fw * 1.4); } }
    if (sort === 1) for (const g of [-1, 1]) { drop(cx, f0 - fw * 0.4, g > 0 ? 0.35 : PI - 0.35, fw * 1.5); drop(cx, f0 - fw * 0.42, g > 0 ? -0.25 : PI + 0.25, fw * 1.2); } void face;
  }
  // the plate rail: a molded shelf on scrolled brackets, a groove the plates stand in, cups on hooks under it
  function finePlateRail(s, m, t, RS, R2) {
    const { box, lathe, rod, B, bar } = t, W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yb = D / 2, yf = -D / 2, zs = 0.08, zt = zs + 0.02, kS = lift(lin(s.colors.frame === 0xb8923a ? 0x6a4a2e : s.colors.frame), 0.1), kB = lin(0xc9a14a), G = { grain: X };
    B('shelf', 'walnut', x0, x1, yf, yb, zt - 0.011, zt, kS, 0.003, G); B('shelf', 'walnut', x0 + 0.008, x1 - 0.008, yf + 0.008, yb, zs - 0.004, zt - 0.0106, dimmed(kS, 0.9), 0.003, G); B('shelf', 'walnut', x0 + 0.02, x1 - 0.02, yf + 0.022, yb, zs - 0.012, zs - 0.0036, dimmed(kS, 0.8), 0.002, G); B('shelf', 'walnut', x0 + 0.03, x1 - 0.03, yb - 0.014, yb, 0.012, zs - 0.0116, kS, 0.003, Object.assign({ as: { joint: true, wall: true } }, G)); for (const y of [yf + 0.03, yf + 0.046]) B('shelf', 'walnut', x0 + 0.01, x1 - 0.01, y, y + 0.006, zt - 0.0006, zt + 0.0045, dimmed(kS, 1.15), 0.0016, G);
    const rl = zt + 0.026, nb = Math.round(W / 0.09); rod('shelf', 'walnut', [x0 + 0.01, yf + 0.011, rl], [x1 - 0.01, yf + 0.011, rl], 0.0045, dimmed(kS, 1.15), { n: 8 }); for (let i = 0; i <= nb; i++) { const x = x0 + 0.012 + ((W - 0.024) * i) / nb; lathe('shelf', 'walnut', [x, yf + 0.011, zt - 0.0005], Z, [[0, 0.0042], [0.004, 0.0052], [0.008, 0.003], [0.013, 0.0052], [0.018, 0.003], [0.024, 0.0042]], 8, kS); }
    const nB = W > 1.8 ? 3 : 2; for (let i = 0; i < nB; i++) { const x = x0 + 0.12 + ((W - 0.24) * i) / (nB - 1), p = [[yb - 0.0016, 0], [yb - 0.0016, zs - 0.0078], [yf + 0.032, zs - 0.0078], [yf + 0.032, zs - 0.022], [yf + 0.042, zs - 0.032], [yf + 0.056, zs - 0.03], [yb - 0.034, zs - 0.045], [yb - 0.026, 0.016], [yb - 0.016, 0.004]].reverse(); m.as('bracket.' + i, 'walnut', () => F.slab(m, { o: [x, 0, 0], u: Y, v: Z, w: X }, p, -0.013, 0.013, 0.0025, dimmed(kS, 0.85), { nE: 1, nT: 1 }), { joint: true }); for (const g of [-1, 1]) lathe('bracket.' + i, 'walnut', [x + g * 0.0126, yf + 0.046, zs - 0.0245], [g, 0, 0], [[0, 0.0085], [0.002, 0.0085], [0.004, 0.004]], 12, dimmed(kS, 1.1)); }
    // (the plates: the first its full size, as the plain one; cups on hooks between the brackets)
    const rMax = (H - zt) / 2 - 0.004; let x = x0 + 0.04, i = 0; while (x < x1 - 0.1) { const r = i === 0 ? rMax : rMax * (0.65 + 0.35 * RS()); if (x + 2 * r > x1 - 0.02) break; RS(); plateAt(m, 'plate.' + i, x + r, yb - 0.001, zt + 0.0005, r, pick(CHINAS, R2), Math.floor(R2() * 3), Math.min(0.17, Math.asin(Math.min(0.9, (D - 0.066) / (2 * r))))); x += 2 * r + 0.02; i++; }
    const nc = Math.floor((W - 0.3) / 0.115), kc = pick(CHINAS, R2); for (let j = 0; j < nc; j++) { const c = x0 + 0.15 + ((W - 0.3) * (j + 0.5)) / nc; if (Array.from({ length: nB }, (_, q) => x0 + 0.12 + ((W - 0.24) * q) / (nB - 1)).some((q) => Math.abs(q - c) < 0.056)) continue; const yh = yf + 0.062, zh = zs - 0.0118; bar('hook', 'brass', [[c, yh, zh + 0.002], [c, yh, zh - 0.006], [c + 0.0055, yh, zh - 0.0115], [c + 0.0035, yh, zh - 0.0185], [c - 0.003, yh, zh - 0.0195], [c - 0.0062, yh, zh - 0.0145]], 0.0017, kB, Y, 6);
      const a = 0.9 + 0.3 * R2(), ax = [Math.cos(a) * 0.6, -Math.sin(a) * 0.15, -0.8], al = Math.hypot(...ax), A = ax.map((v) => v / al), o = [c - 0.012 * 1, yh, zh - 0.0335 + 0.0], [g, p9] = kc.map(lin); void A; void o; lathe('cup.' + j, 'plastic', [c + 0.0395, yh, zh - 0.0415], [-0.25, 0, -1].map((v) => v / Math.hypot(0.25, 1)), [[-0.021, 0.014], [-0.019, 0.0155], [-0.016, 0.0125], [-0.01, 0.021], [0.004, 0.0295], [0.02, 0.0335], [0.0235, 0.035], [0.0235, 0.033], [0.006, 0.028], [-0.01, 0.018], [-0.0145, 0.004]], 20, g); K.torus && m.as('cup.' + j, 'plastic', () => K.torus(m, [c + 0.0395, yh, zh - 0.0415].map((v, q) => v + [-0.25, 0, -1][q] * 0.0165 / Math.hypot(0.25, 1)), [-0.25, 0, -1].map((v) => v / Math.hypot(0.25, 1)), 0.0333, 0.0012, 24, 5, p9), { joint: true }); bar('cup.' + j, 'plastic', [[c + 0.0125, yh, zh - 0.0575], [c + 0.0005, yh, zh - 0.0535], [c - 0.0075, yh, zh - 0.041], [c - 0.006, yh, zh - 0.027], [c + 0.004, yh, zh - 0.0222], [c + 0.0155, yh, zh - 0.0275], [c + 0.0195, yh, zh - 0.034]], 0.0026, g, Y, 7); }
  }

  // the anchor seen close: a forged shank, arms in one sweep to their palms, a hooped stock, the ring with its chain let down
  function fineAnchor(s, m) {
    const t = wallKit(m), { box, lathe, rod, B, bar, ring } = t, W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2, zb = 0.14, zs = H - 0.18, kW = lin(s.colors.wood), kR = lin(0x4a3428), kI = lin(0x4e4842), kd = dimmed(kI, 0.75), kS = lin(0x7a5c3c), kB = lin(0xc9a14a), RS = F.rng((s.colors.seed | 0) + 9), a0 = x0 + 0.08, b0 = x1 - 0.08;
    // (two balks on bearers, strapped; a brass plate on the front)
    for (const x of [a0 + 0.07, b0 - 0.15]) B('block', 'oak', x, x + 0.08, yf + 0.012, yb - 0.012, 0, 0.05, dimmed(kW, 0.7), 0.006, { grain: Y }); const n = 3, bw = D / n; for (let i = 0; i < n; i++) B('block', 'oak', a0 + 0.006 * ((i * 2) % 3), b0 - 0.006 * ((i + 1) % 3), yf + i * bw + 0.0012, yf + (i + 1) * bw - 0.0012, 0.0495, zb, dimmed(kW, 0.92 + 0.08 * (i % 2)), 0.009, { grain: X });
    for (const x of [a0 + 0.11, b0 - 0.11]) { B('block.bolt', 'iron', x - 0.022, x + 0.022, yf - 0.004 + 0.004, yb, zb - 0.001, zb + 0.005, kd, 0.0015); B('block.bolt', 'iron', x - 0.022, x + 0.022, yf - 0.0038, yf + 0.0006, 0.06, zb + 0.005, kd, 0.0015); for (const y of [yf + 0.05, yb - 0.05]) lathe('block.bolt', 'iron', [x, y, zb + 0.0044], Z, [[0, 0.013], [0.006, 0.012], [0.01, 0.007]], 6, dimmed(kI, 1.5)); }
    B('block', 'brass', -0.08, 0.08, yf - 0.0028, yf + 0.0014, 0.072, 0.122, kB, 0); for (let i = 0; i < 3; i++) B('block', 'gloss', -0.062 + 0.008 * i, 0.062 - 0.012 * i, yf - 0.0038, yf - 0.0022, 0.107 - i * 0.013, 0.1115 - i * 0.013, lin(0x2a2016), 0); for (const g of [-1, 1]) lathe('block', 'brass', [g * 0.072, yf - 0.0025, 0.097], FW, [[0, 0.0035], [0.0015, 0.003]], 8, dimmed(kB, 0.7));
    // (an iron saddle holds the crown)
    for (const g of [-1, 1]) B('shank', 'iron', -0.05, 0.05, g > 0 ? 0.04 : -0.052, g > 0 ? 0.052 : -0.04, zb - 0.001, zb + 0.075, kd, 0.003); rod('shank', 'iron', [0, -0.064, zb + 0.055], [0, 0.064, zb + 0.055], 0.009, dimmed(kI, 1.5), { n: 10 });
    const sec = (a, b) => K.rrect(a, b, Math.min(a, b) * 0.55, 2), zc = zb + 0.045; bar('shank', 'iron', [[0, 0, zc - 0.03], [0, 0, zc + 0.1], [0, 0, zc + (zs - zc) * 0.5], [0, 0, zs - 0.06], [0, 0, zs - 0.032]], sec(0.036, 0.03), kI, X, 8, [1.15, 1.1, 0.92, 0.8, 0.78]); for (const z of [zc + 0.12, zs - 0.075]) bar('shank', 'iron', [[0, 0, z - 0.009], [0, 0, z + 0.009]], sec(z < zs - 0.2 ? 0.0415 : 0.0325, z < zs - 0.2 ? 0.035 : 0.0275), dimmed(kR, 1.1), X);
    // (the arms: one curve through the crown, thinning to the bills; a palm on each, its point past it)
    const tx = W / 2 - 0.045, tz = zc + Math.min(0.42, W * 0.42), P = [], Sc = [], q = 28; for (let i = 0; i <= q; i++) { const u = -1 + (2 * i) / q, e = Math.abs(u); P.push([Math.sin((u * PI) / 2 * 0.98) * tx, 0, zc + (tz - zc) * (1 - Math.cos((e * PI) / 2)) * 1.0]); Sc.push(1.15 - 0.72 * e); } bar('shank', 'iron', P, sec(0.03, 0.036), kI, Y, 8, Sc); lathe('shank', 'iron', [0, 0, zc - 0.052], Z, [[0, 0.008], [0.014, 0.03], [0.034, 0.042], [0.05, 0.04]], 16, kI);
    for (const g of [-1, 1]) { const j = g > 0 ? q - 5 : 5, c = P[j], e = P[j + g * 3], dx = e[0] - c[0], dz = e[2] - c[2], l = Math.hypot(dx, dz), v = [dx / l, 0, dz / l], w = [-v[2] * g, 0, v[0] * g], hw = Math.min(0.11, D * 0.27); const o = [0, 1, 2].map((a) => c[a] + w[a] * 0.0335 + v[a] * 0.032); m.as('arm', 'iron', () => F.slab(m, g > 0 ? { o, u: [0, -1, 0].map((z) => z * -1), v, w: [v[2] * -1 * -1, 0, 0].length ? K.cross([0, 1, 0], v) : w } : { o, u: [0, -1, 0], v, w: K.cross([0, -1, 0], v) }, [[-hw * 0.45, -0.085], [hw * 0.45, -0.085], [hw * 0.95, -0.03], [hw, 0.012], [hw * 0.62, 0.06], [0, 0.1], [-hw * 0.62, 0.06], [-hw, 0.012], [-hw * 0.95, -0.03]], -0.007, 0.007, 0.003, dimmed(kR, 1.05), { nE: 2, nT: 2, top: (a, b) => 0.006 * Math.max(0, 1 - (a / hw) ** 2 - (b / 0.1) ** 2) }), { joint: true }); }
    // (the stock: two halves of timber tapering to the ends, hooped and bolted round the shank)
    const sx = W / 2 - 0.06, f9 = (u) => 0.045 * (1 - 0.34 * u * u); for (const g of [-1, 1]) F.skin(m, 'stock', 'oak', 16, 4 * 4, (u, v) => { const x = -sx + 2 * sx * u, h = f9(u * 2 - 1), a = v * 2 * PI - PI / 2, c = Math.cos(a), z = Math.sin(a), e = Math.max(Math.abs(c), Math.abs(z)), rr = 0.86 + 0.14 * (1 / e - 1) * 0 , p = [c / e, z / e].map((d) => d * rr), cr = Math.hypot(...p) > 1.1 ? 1.13 / Math.hypot(...p) : 1; return [x, g * (0.0008 + h * 0.5) + p[0] * cr * h * 0.55, zs + p[1] * cr * h * 1.08]; }, g < 0 ? kS : dimmed(kS, 0.92), { wrap: true, as: { solid: false } });
    for (const g of [-1, 1]) for (const y9 of [-1, 1]) { const h = f9(1); m.as('stock', 'oak', () => F.slab(m, { o: [g * (sx - 0.006), y9 * (0.0008 + h * 0.5), zs], u: [0, g, 0], v: Z, w: [g, 0, 0] }, [[-h * 0.46, -h * 0.9], [h * 0.46, -h * 0.9], [h * 0.46, h * 0.9], [-h * 0.46, h * 0.9]], 0, 0.0062, 0.0016, dimmed(kS, 0.8), { nE: 1, nT: 1 }), { joint: true }); }
    for (const u of [-0.86, -0.45, -0.14, 0.14, 0.45, 0.86]) { const h = f9(u), x = u * sx; bar('stock', 'iron', [[x - 0.012, 0, zs], [x + 0.012, 0, zs]], K.rrect(h * 1.02 + 0.0025, h * 0.98 + 0.0025, h * 0.16, 2), dimmed(kR, 0.95), Y); } for (const u of [-0.3, -0.07, 0.07, 0.3]) for (const z of [-1, 1]) lathe('stock', 'iron', [u * sx, -f9(u) * 1.0, zs + (Math.abs(u) < 0.1 ? z * 0.022 : 0.0)], FW, [[0, 0.0095], [0.005, 0.009], [0.0085, 0.005]], 8, kd);
    B('stock', 'iron', -0.034, 0.034, -0.026, 0.026, zs + 0.042, zs + 0.0535, kd, 0.003);
    // (the shackle and the ring; the chain runs down behind and lies in a heap on the block)
    for (const g of [-1, 1]) B('stock.shackle', 'iron', g * 0.026 - 0.006, g * 0.026 + 0.006, -0.02, 0.02, zs + 0.045, zs + 0.098, kI, 0.003); rod('stock.shackle', 'iron', [-0.04, 0, zs + 0.084], [0.04, 0, zs + 0.084], 0.008, dimmed(kI, 1.4), { n: 10 }); ring('stock.ring', 'iron', [0, 0, H - 0.0535], FW, 0.0445, 0.009, kI, 30, 9);
    const link = (p, d, v, k) => { const Q9 = [], c = d, e = v; for (let i = 0; i < 16; i++) { const a = (i * 2 * PI) / 16, x = Math.cos(a) * 0.0115, y = Math.sin(a) * 0.0115 + Math.sign(Math.sin(a)) * 0.0085; Q9.push([0, 1, 2].map((z) => p[z] + e[z] * x + c[z] * y)); } m.as('chain', 'iron', () => K.sweepPath(m, Q9, K.circle(0.0046, 6), k, K.cross(c, e), { closed: true, smooth: true }), { joint: true }); }, line = [[0.03, 0.006, H - 0.09], [0.055, 0.03, H - 0.13], [0.062, 0.06, zs - 0.02], [0.064, 0.062, zs - 0.25], [0.07, 0.066, zb + 0.34], [0.08, 0.07, zb + 0.12], [0.085, 0.085, zb + 0.03], [0.1, 0.11, zb + 0.02], [0.14, 0.12, zb + 0.02], [0.17, 0.09, zb + 0.022], [0.15, 0.06, zb + 0.024], [0.11, 0.075, zb + 0.032]];
    { const L9 = [0]; for (let i = 1; i < line.length; i++) L9.push(L9[i - 1] + Math.hypot(...K.sub(line[i], line[i - 1]))); const at = (d) => { let i = 1; while (i < line.length - 1 && L9[i] < d) i++; const u = (d - L9[i - 1]) / (L9[i] - L9[i - 1]); return line[i - 1].map((v, z) => v + (line[i][z] - v) * u); }, nl = Math.floor(L9.at(-1) / 0.0305); for (let i = 0; i <= nl; i++) { const p = at(i * 0.0305), d = K.unit(K.sub(at(i * 0.0305 + 0.012), at(Math.max(0, i * 0.0305 - 0.012)))), b = K.unit(K.cross(d, Math.abs(d[2]) > 0.8 ? [0, 1, 0] : Z)), c = K.cross(d, b); link(p, d, i % 2 ? b : c, dimmed(kI, 1 + 0.25 * RS())); } }
  }
  // the ship seen close: a planked hull with its wales, rail, gunports and carved stern, three masts rigged, her sails full
  function fineShip(s, m) {
    const t = wallKit(m), { box, lathe, rod, B, bar, ring } = t, W = s.w, D = s.d, H = s.h, kW = lin(s.colors.wood), kP = lin(s.colors.paint), kB = lin(0xc9a14a), kD = lin(0x1e1a17), kO = lin(0x8a6a42), kSp = lin(0x6a5038), kSail = lin(0xeee4cc), kRope = lin(0x3a3026), zp = 0.82, hl = W - 0.08, zh = zp + 0.085, hd = Math.min(0.14, D / 2 - 0.02), zd = zh + 0.15, RS = F.rng((s.colors.seed | 0) + 21);
    // (the stand: a turned column on three feet, a molded board, a cradle cut to her, a brass plate)
    spun(m, 'pedestal', 'walnut', [0, 0, 0], turnedLine([[0.17, 0], [0.18, 0.008], [0.178, 0.028], [0.15, 0.036], [0.138, 0.048], [0.08, 0.062], [0.056, 0.09], [0.07, 0.125], [0.083, 0.17], [0.07, 0.24], [0.044, 0.3], [0.056, 0.318], [0.058, 0.332], [0.042, 0.35], [0.05, 0.45], [0.061, 0.56], [0.052, 0.65], [0.044, 0.7], [0.062, 0.716], [0.064, 0.73], [0.052, 0.744], [0.08, 0.768], [0.118, 0.786], [0.12, 0.82]], 2), (h) => dimmed(kW, h > 0.37 && h < 0.42 ? 0.7 : h > 0.86 && h < 0.91 ? 0.72 : 1), 36);
    B('pedestal.board', 'walnut', -hl / 2, hl / 2, -0.08, 0.08, zp - 0.0005, zp + 0.016, kW, 0.005, { grain: X }); B('pedestal.board', 'walnut', -hl / 2 + 0.012, hl / 2 - 0.012, -0.068, 0.068, zp + 0.0155, zp + 0.025, dimmed(kW, 1.15), 0.003, { grain: X }); B('pedestal.plate', 'brass', -0.055, 0.055, -0.0824, -0.0794, zp + 0.003, zp + 0.0135, kB, 0); for (let i = 0; i < 2; i++) B('pedestal.plate', 'gloss', -0.042 + i * 0.008, 0.042 - i * 0.008, -0.0832, -0.0818, zp + 0.0096 - i * 0.0042, zp + 0.0114 - i * 0.0042, kD, 0);
    // (her lines: u from stern to stem, v from one rail under the keel to the other)
    const beam = (u) => hd * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u < 0.45 ? (0.45 - u) / 0.72 : (u - 0.45) / 0.55), u < 0.45 ? 2.6 : 2.5)), 0.62), rail = (u) => zd + 0.052 * Math.pow(Math.abs(u - 0.45) / 0.55, 2.2) * (u < 0.45 ? 1.3 : 0.85), keel = (u) => zh + (u > 0.84 ? 0.1 * ((u - 0.84) / 0.16) ** 2 : 0) + (u < 0.1 ? 0.02 * ((0.1 - u) / 0.1) ** 2 : 0), xa = -hl / 2 + 0.012, xl = hl - 0.03, X9 = (u) => xa + xl * u;
    const hull = (u, v, o = 0) => { const a = v * PI, c = Math.cos(a), q = Math.sin(a), b = beam(u) * (Math.sign(c) * Math.pow(Math.abs(c), 0.62 + 0.5 * Math.abs(u - 0.45))) * (1 - 0.1 * Math.max(0, 1 - q * 2.2)), z = rail(u) - (rail(u) - keel(u)) * Math.pow(q, 0.8); return [X9(u) + (u > 0.9 ? (1 - q) * 0.016 * ((u - 0.9) / 0.1) : 0), -(b + Math.sign(c) * o), z]; };
    F.skin(m, 'hull', 'walnut', 34, 26, (u, v) => hull(u, v), (u, v) => { const h = Math.abs(v - 0.5) * 2; return h > 0.92 ? dimmed(kO, 0.55) : h > 0.84 ? kB : h > 0.64 ? kP : h > 0.58 ? kD : h > 0.36 ? dimmed(kO, 0.8 + 0.12 * (Math.floor(v * 26) % 2)) : h > 0.31 ? kD : lin(0xc8b898); }, { as: { solid: false } });
    F.skin(m, 'hull.deck', 'pine', 30, 8, (u, v) => [X9(0.012 + u * 0.95), (v - 0.5) * 2 * beam(0.012 + u * 0.95) * 0.93, rail(0.012 + u * 0.95) - 0.014], (u, v) => dimmed(lin(0xb89a68), 0.9 + 0.1 * (Math.floor(v * 8) % 2)), { as: { solid: false } });
    for (const g of [0, 1]) { const P = [], Q9 = []; for (let i = 0; i <= 26; i++) { const u = 0.004 + (i / 26) * 0.985, p = hull(u, g ? 0.9995 : 0.0005); P.push([p[0], p[1], p[2] + 0.001]); if (i % 2 === 0) Q9.push(hull(u, g ? 0.79 : 0.21, 0.0016)); } bar('hull.rail', 'walnut', P, 0.0036, dimmed(kO, 0.6), Z, 7); bar('hull.wale', 'walnut', Q9, 0.0028, kB, Z, 6);
      for (let i = 0; i < 9; i++) { const u = 0.16 + i * 0.078, p = hull(u, g ? 0.865 : 0.135, 0), s9 = g ? 1 : -1; if (Math.abs(p[1]) < 0.02) continue; B('hull', 'gloss', p[0] - 0.0085, p[0] + 0.0085, p[1] + (s9 > 0 ? -0.006 : -0.0024), p[1] + (s9 > 0 ? 0.0024 : 0.006), p[2] - 0.0075, p[2] + 0.0075, kD, 0); B('hull', 'walnut', p[0] - 0.0085, p[0] + 0.0085, p[1] + (s9 > 0 ? 0.001 : -0.013), p[1] + (s9 > 0 ? 0.013 : -0.001), p[2] + 0.0072, p[2] + 0.0102, lin(0x8a2e24), 0); lathe('hull.gun', 'iron', [p[0], p[1] - s9 * 0.004, p[2] - 0.001], [0, s9, 0], [[0, 0.0034], [0.014, 0.0028], [0.0145, 0.0036], [0.0165, 0.0034]], 8, lin(0x2a2c2e)); } }
    const ks = (n, pts, y0, y1, k) => m.as(n, 'walnut', () => F.slab(m, { o: [0, 0, 0], u: X, v: Z, w: FW }, pts, -y1, -y0, 0.0012, k, { nE: 1, nT: 1 }), { joint: true }); // (keel, stem with its beak, rudder)
    B('hull.keel', 'walnut', X9(0.06), X9(0.87), -0.0042, 0.0042, zh - 0.0006, zh + 0.01, dimmed(kO, 0.5), 0.0014, { grain: X }); ks('hull.stem', [[X9(0.85), zh + 0.001], [X9(0.9), zh + 0.012], [X9(0.985), zd - 0.02], [X9(1) + 0.016, zd + 0.04], [X9(1) + 0.004, zd + 0.046], [X9(0.96), zd], [X9(0.875), zh + 0.034]], -0.0042, 0.0042, dimmed(kO, 0.5)); ks('hull.rudder', [[X9(0) - 0.012, zh + 0.012], [X9(0.03), zh + 0.004], [X9(0.03), zd + 0.01], [X9(0), zd + 0.01]], -0.0035, 0.0035, dimmed(kO, 0.55)); lathe('hull.figure', 'brass', [X9(1) + 0.009, 0, zd + 0.041], [0.5, 0, 1], [[0, 0.006], [0.01, 0.0075], [0.018, 0.0045], [0.022, 0.006], [0.028, 0.0045], [0.032, 0.001]], 10, kB);
    for (const x of [-hl / 4, hl / 4]) { const u = (x - xa) / xl, q = Array.from({ length: 9 }, (_, i) => { const p = hull(u, 0.24 + 0.52 * (i / 8), 0.001); return [p[1], p[2] - 0.0012]; }).sort((a, b) => a[0] - b[0]), o = [[-0.056, zp + 0.0245], [0.056, zp + 0.0245], [q[8][0] + 0.008, q[8][1]], ...q.slice().reverse(), [q[0][0] - 0.008, q[0][1]]]; m.as('pedestal.cradle', 'walnut', () => F.slab(m, { o: [x, 0, 0], u: Y, v: Z, w: X }, o, -0.008, 0.008, 0.002, kW, { nE: 1, nT: 1 }), { joint: true }); }
    // (the stern: a flat gallery with its windows, the castle over it, a lantern; a foredeck)
    { const bs = Math.max(0.03, beam(0.02)), zr = rail(0), x = X9(0); const g9 = [[-bs * 0.7, zd - 0.045], [bs * 0.7, zd - 0.045], [bs * 1.02, zd], [bs * 0.86, zr + 0.03], [bs * 0.4, zr + 0.042], [-bs * 0.4, zr + 0.042], [-bs * 0.86, zr + 0.03], [-bs * 1.02, zd]]; m.as('hull.castle', 'walnut', () => F.slab(m, { o: [x + 0.004, 0, 0], u: [0, -1, 0], v: Z, w: [-1, 0, 0] }, g9, 0, 0.0095, 0.0022, kP, { nE: 1, nT: 1 }), { joint: true }); for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) { const y = (i - 2) * bs * 0.31, z = zd - 0.018 + j * 0.034; box('hull.window', 'brass', x - 0.0078, x - 0.0048, y - bs * 0.12, y + bs * 0.12, z - 0.0112, z + 0.0112, 0, kB, SHARP); box('hull.window', 'gloss', x - 0.0088, x - 0.0068, y - bs * 0.085, y + bs * 0.085, z - 0.0085, z + 0.0085, 0, lin(0x2a3a4a), SHARP); }
      for (const z of [zd - 0.0355, zd - 0.002, zd + 0.0335]) rod('hull.trim', 'brass', [x - 0.0062, -bs * 0.72, z], [x - 0.0062, bs * 0.72, z], 0.0018, kB, { n: 6 }); for (const y of [-bs * 0.5, 0, bs * 0.5]) { rod('hull.lantern', 'brass', [x, y, zr + 0.02], [x - 0.006, y, zr + 0.052], 0.0016, kB, { n: 6 }); lathe('hull.lantern', 'brass', [x - 0.006, y, zr + 0.051], Z, [[0, 0.003], [0.002, 0.0058], [0.012, 0.0066], [0.014, 0.0045], [0.019, 0.001]], 8, kB); }
      const u1 = 0.24, za = rail(0.06) - 0.016; F.skin(m, 'hull.poop', 'pine', 8, 4, (u, v) => [X9(0.005 + u * u1), (v - 0.5) * 2 * beam(0.005 + u * u1) * 0.95, za + 0.018], lin(0xb89a68), { as: { solid: false } }); const ub = 0.005 + u1, yb9 = beam(ub) * 0.93; B('hull.bulkhead', 'walnut', X9(ub) - 0.003, X9(ub), -yb9, yb9, rail(ub) - 0.016, za + 0.0185, dimmed(kO, 0.7), 0); for (const y of [-0.5, 0.5]) B('hull.bulkhead', 'walnut', X9(ub) - 0.001, X9(ub) + 0.0016, y * yb9 - 0.008, y * yb9 + 0.008, rail(ub) - 0.0135, za + 0.012, dimmed(kP, 0.8), 0); for (let i = 0; i <= 8; i++) { const y = -yb9 + (2 * yb9 * i) / 8; rod('hull.rail', 'walnut', [X9(ub) - 0.002, y, za + 0.018], [X9(ub) - 0.002, y, za + 0.03], 0.0012, dimmed(kO, 0.7), { n: 5 }); } rod('hull.rail', 'walnut', [X9(ub) - 0.002, -yb9, za + 0.0305], [X9(ub) - 0.002, yb9, za + 0.0305], 0.0018, dimmed(kO, 0.6), { n: 6 }); }
    // (on deck: a grating, a boat on its chocks, the capstan, casks)
    { const dz = (u) => rail(u) - 0.0142, x = X9(0.56); B('hull.hatch', 'walnut', X9(0.36) - 0.013, X9(0.36) + 0.013, -0.014, 0.014, dz(0.36), dz(0.36) + 0.006, dimmed(kO, 0.5), 0); for (let i = 0; i < 4; i++) B('hull.hatch', 'walnut', X9(0.36) - 0.011, X9(0.36) + 0.011, -0.0115 + i * 0.0065, -0.0083 + i * 0.0065, dz(0.36) + 0.0055, dz(0.36) + 0.0072, lin(0xa88a5a), 0); F.skin(m, 'hull.boat', 'walnut', 10, 8, (u, v) => { const a = v * PI, b = 0.0135 * Math.pow(Math.sin(PI * Math.min(0.999, 0.06 + u * 0.94)), 0.6); return [x - 0.034 + u * 0.068, -Math.cos(a) * b, dz(0.56) + 0.0155 - Math.sin(a) * 0.0125 * Math.pow(Math.sin(PI * Math.min(0.99, 0.1 + u * 0.88)), 0.4) + 0.004 * (u * 2 - 1) ** 2]; }, lin(0xe8e0cc), { as: { solid: false } }); F.skin(m, 'hull.boat', 'pine', 10, 4, (u, v) => { const b = 0.012 * Math.pow(Math.sin(PI * Math.min(0.999, 0.06 + u * 0.94)), 0.6); return [x - 0.033 + u * 0.066, (v - 0.5) * 2 * b, dz(0.56) + 0.011 + 0.004 * (u * 2 - 1) ** 2]; }, dimmed(kO, 0.7), { as: { solid: false } }); lathe('hull.capstan', 'walnut', [X9(0.8), 0, dz(0.8)], Z, [[0, 0.007], [0.003, 0.005], [0.01, 0.0045], [0.0115, 0.0085], [0.015, 0.0085]], 12, dimmed(kO, 0.55)); }
    // (masts in three lengths with their tops, yards, sails full of wind, shrouds with ratlines down to the rail)
    const sprit = [[hl / 2 - 0.05, 0, zd + 0.012], [hl / 2 + 0.035, 0, zd + 0.075]]; rod('mast.sprit', 'oak', sprit[0], sprit[1], 0.005, kSp, { n: 9 }); const tops = []; const line = (a, b, r = 0.0009, k = kRope) => rod('rigging', 'fabric', a, b, r, k, { n: 4 });
    [[-hl * 0.27, 0.8, 0.86], [0.01, 1, 1], [hl * 0.27, 0.87, 0.94]].forEach(([x, f, wd], i) => {
      const u = (x - xa) / xl, z0 = rail(u) - 0.015, top = zd + (H - zd) * f - (i === 1 ? 0.0 : 0), h = top - z0, bw = beam(u); lathe('mast.' + i, 'oak', [x, 0, z0], Z, [[0, 0.0075], [h * 0.36, 0.0068], [h * 0.3601, 0.0055], [h * 0.68, 0.0046], [h * 0.6801, 0.0036], [h * 0.985, 0.0022], [h * 0.9851, 0.0042], [h, 0.0036]], 10, kSp); for (const q of [0.345, 0.67]) { lathe('mast.top', 'oak', [x, 0, z0 + h * q], Z, [[0, 0.007], [0.004, 0.0165 * (q < 0.5 ? 1.25 : 0.8)], [0.0068, 0.0165 * (q < 0.5 ? 1.25 : 0.8)]], 14, dimmed(kSp, 0.8)); } const zp = rail(0.06) + 0.002, clear = (z) => (z > zp - 0.006 && z < zp + 0.003 ? zp + 0.0035 : z); for (const q of [0.06, 0.1, 0.14]) lathe('mast.band', 'iron', [x, 0, clear(z0 + h * q)], Z, [[0, 0.0086], [0.004, 0.0086]], 10, kD); tops.push([x, z0, h, top]);
      [[0.17, 0.355, 1, 0.86], [0.4, 0.655, 0.84, 0.6], [0.7, 0.9, 0.56, 0.42]].forEach(([a, b, wa, wb], j) => { const wy = Math.min(hd * 1.18, 0.168) * wd, za = z0 + h * a, zb = z0 + h * b, xs = x + 0.0095, bl = 0.03 * (1 - j * 0.2); rod('mast.yard', 'oak', [xs, -wy * wb - 0.01, zb + 0.002], [xs, wy * wb + 0.01, zb + 0.002], 0.003 - j * 0.0005, kSp, { n: 7 }); const P = (o) => (p, q) => { const w9 = wy * (wb + (wa - wb) * (1 - q)), y = (p - 0.5) * 2 * w9 * (1 - 0.07 * Math.sin(PI * q)), e = Math.sin(PI * (0.08 + 0.86 * q)) * (1 - Math.pow(Math.abs(p - 0.5) * 2, 2.4) * 0.72); return [xs + 0.004 + bl * e + o, y, za + (zb - za) * q + 0.012 * (1 - q) * (1 - Math.pow((p - 0.5) * 2, 2))]; }, col = (p, q) => { const c = Math.floor(p * 12) % 3 === 0 ? 0.94 : 1; return dimmed(kSail, (q > 0.72 && q < 0.8 ? 0.88 : 1) * c); }; F.skin(m, 'sail.' + i + '.' + j, 'fabric', 12, 9, P(0), col, { as: { solid: false } }); F.skin(m, 'sail.' + i + '.' + j, 'fabric', 12, 9, P(-0.0012), (p, q) => dimmed(col(p, q), 0.9), { flip: true, as: { solid: false } }); if (j === 1 && i === 1) { const o = P(0.0008), C = [0.5, 0.48]; for (const [dx, dz] of [[1, 0], [0, 1]]) F.skin(m, 'sail.cross', 'fabric', 6, 2, (p, q) => o(C[0] + (p - 0.5) * (dx ? 0.44 : 0.09), C[1] + (q - 0.5) * (dz ? 0.6 : 0.13)), kP, { as: { solid: false } }); } for (const g of [-1, 1]) { line([xs, g * (wy * wb + 0.008), zb + 0.003], [x, 0, Math.min(top - 0.01, zb + h * 0.07)]); line([xs + 0.004, g * wy * wa * 1.0, za + 0.0005], [x - 0.02, g * bw * 0.96, rail(Math.max(0.02, u - 0.02)) - 0.0005], 0.0008); } });
      for (const g of [-1, 1]) { const zq = z0 + h * 0.345, ft = (e) => { const ux = Math.min(0.97, Math.max(0.03, u - 0.055 + e * 0.022)); return [X9(ux), g * (beam(ux) * 0.985), rail(ux) - 0.002]; }, hdp = (e) => [x - 0.006 + e * 0.002, g * 0.0135, zq]; for (let e = 0; e < 5; e++) line(ft(e), hdp(e), 0.0009); for (let r9 = 1; r9 < 12; r9++) { const q = r9 / 13, mix = (e) => ft(e).map((v, z) => v + (hdp(e)[z] - v) * q); line(mix(0), mix(4), 0.0006); } for (let e = 0; e < 3; e++) line([x - 0.004 + e * 0.004, g * 0.018, zq + 0.005], [x - 0.002 + e * 0.002, g * 0.008, z0 + h * 0.67], 0.0007); }
      { const zf = top - 0.004, n9 = 7; F.skin(m, 'flag.' + i, 'fabric', n9, 3, (p, q) => [x - 0.002 - p * 0.06, 0.007 * Math.sin(p * 6) * p, zf - 0.022 + q * 0.02 * (1 - p * 0.35) + p * 0.004], (p, q) => (i === 1 ? kP : q > 0.33 && q < 0.66 ? kB : kP), { as: { solid: false } }); F.skin(m, 'flag.' + i, 'fabric', n9, 3, (p, q) => [x - 0.002 - p * 0.06, 0.007 * Math.sin(p * 6) * p + 0.0009, zf - 0.022 + q * 0.02 * (1 - p * 0.35) + p * 0.004], kP, { flip: true, as: { solid: false } }); }
    });
    // (stays fore and aft, two jibs on them)
    const E = (i, f) => [tops[i][0], 0, tops[i][1] + tops[i][2] * f]; line(E(2, 0.66), sprit[1]); line(E(2, 0.95), sprit[1]); line(E(1, 0.67), [tops[2][0], 0, tops[2][1] + 0.01]); line(E(1, 0.96), E(2, 0.68)); line(E(0, 0.67), [tops[1][0], 0, tops[1][1] + 0.01]); line(E(0, 0.95), E(1, 0.36)); for (const g of [-1, 1]) line(E(0, 0.66), [X9(0.01), g * beam(0.02) * 0.9, rail(0.01)]); line(sprit[1], [X9(0.965), 0, zd - 0.03]);
    for (const [f, e] of [[0.9, 1], [0.6, 0.62]]) { const A = E(2, f).map((v, z) => v + (sprit[1][z] - v) * 0.1), C = A.map((v, z) => v + (sprit[0][z] + (sprit[1][z] - sprit[0][z]) * e - v) * 0.93), G = [tops[2][0] + 0.03, 0.022, tops[2][1] + 0.075]; const P = (o) => (p, q) => { const a = A.map((v, z) => v + (C[z] - v) * q), b = A.map((v, z) => v + (G[z] - v) * q); return a.map((v, z) => v + (b[z] - v) * p + (z === 1 ? 0.02 * Math.sin(PI * p) * q + o : 0)); }; F.skin(m, 'sail.jib', 'fabric', 7, 8, P(0), kSail, { as: { solid: false } }); F.skin(m, 'sail.jib', 'fabric', 7, 8, P(0.0011), dimmed(kSail, 0.9), { flip: true, as: { solid: false } }); }
    void ring; void RS;
  }

  // ---- antwall: what hangs on an antiques shop's walls in a crowd -------------------------------------
  // `clocks`: three to six wall clocks of their own sizes, round and square; `mirrors`: gilt mirrors,
  // round and oblong; `platerail`: a shelf on brackets with plates standing on it. The back against the
  // wall (y = d/2), the bottom z = 0.
  const AK = {
    clocks: { w: [0.9, 1.4], d: [0.08, 0.12], h: [0.8, 1.1] },
    mirrors: { w: [1.0, 1.6], d: [0.05, 0.07], h: [0.9, 1.3] },
    platerail: { w: [1.2, 2.4], d: [0.12, 0.15], h: [0.32, 0.4] },
  };
  F.family({
    id: 'antwall', name: 'Antiques wall groups', kind: 'walldecor',
    budget: (s) => ({ l0: 40000, l1: 900 }),
    slots: { kind: Object.keys(AK) },
    dims: { w: (s) => AK[s.kind].w, d: (s) => AK[s.kind].d, h: (s) => AK[s.kind].h },
    rules: () => [],
    styles: { antiques: { kind: Object.keys(AK) } },
    palette(s, r) { return { frame: pick([0xb8923a, 0x3a2418, 0x6a4a2e, 0x1e1e20], r), seed: Math.floor(r() * 1e9) }; },
    details(s) { return { clocks: ['case', 'face', 'hand'], mirrors: ['frame', 'glass'], platerail: ['shelf', 'bracket', 'plate'] }[s.kind]; },
    build: (s, lod, m) => buildAntWall(s, lod, m),
  });

  function buildAntWall(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe } = T, kDark = T.kDark, WL = F.WALL;
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yb = D / 2;
    const RS = F.rng((s.colors.stock ?? s.colors.seed) | 0), kGilt = lin(0xc9a14a);
    // (cells of a loose grid, each piece inside its own cell, so no two touch; at least three)
    const cells = (nx, nz) => {
      const out = [], cw = W / nx, ch = H / nz;
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) out.push({ i, j, x: x0 + cw * (i + 0.5), z: ch * (j + 0.5), cw, ch });
      // (the first cell's piece fills its cell to the edges, so the group is its full size at both levels)
      return out;
    };
    const R2 = F.rng(((s.colors.stock ?? s.colors.seed) | 0) + 31), meta = { wall: true, mount: 'wall', probes: [{ name: 'height', size: 'h', value: H, range: AK[s.kind].h }], clearance: { front: 0, back: 0, side: 0 } };
    if (hi && s.kind === 'platerail') { finePlateRail(s, m, wallKit(m), RS, R2); return meta; }
    if (s.kind === 'platerail') {
      const zs = 0.08, zt = zs + 0.02;
      box('shelf', 'walnut', x0, x1, yb - D, yb, zs, zt, N(0.004, 0), lin(s.colors.frame === 0xb8923a ? 0x6a4a2e : s.colors.frame), WL);
      for (const [i, x] of [[0, x0 + 0.12], [1, x1 - 0.12]]) box('bracket.' + i, 'walnut', x - 0.015, x + 0.015, yb - D + 0.03, yb, 0, zs, N(0.003, 0), lin(0x3a2418), WL);
      box('shelf', 'walnut', x0, x1, yb - D, yb - D + 0.012, zt, zt + 0.03, 0, lin(0x3a2418));
      const rMax = (H - zt) / 2 - 0.004;
      let x = x0 + 0.04, i = 0;
      while (x < x1 - 0.1) {
        const r = i === 0 ? rMax : rMax * (0.65 + 0.35 * RS());
        if (x + 2 * r > x1 - 0.02) break;
        lathe('plate.' + i, 'china', [x + r, yb - 0.004, zt + r - 0.003], [0, -1, 0], [[0, r * 0.97], [0.004, r], [0.01, r * 0.9]], N(40, 8), lin(pick(CHINA, RS)), WL);
        x += 2 * r + 0.02; i++;
      }
      return { wall: true, mount: 'wall', probes: [{ name: 'height', size: 'h', value: H, range: AK[s.kind].h }], clearance: { front: 0, back: 0, side: 0 } };
    }
    const nx = W > 1.2 ? 3 : 2, list = cells(nx, 2).filter((c, k) => k === 0 || k === nx * 2 - 1 || RS() > 0.25);
    list.forEach((c, k) => {
      // (the first and last fill their cells' outer edges: the group spans its full size)
      const full = k === 0 || k === list.length - 1, sz = full ? Math.min(c.cw, c.ch) : Math.min(c.cw, c.ch) * (0.6 + 0.35 * RS());
      const nm = (s.kind === 'clocks' ? 'case.' : 'frame.') + k, round = k === 0 || RS() < 0.55;
      const cx = full ? (c.i === 0 ? x0 + sz / 2 : c.i === nx - 1 ? x1 - sz / 2 : c.x) : c.x, cz = full ? (c.j === 0 ? sz / 2 : H - sz / 2) : c.z;
      const d = full ? D : D * (0.6 + 0.4 * RS()), r = sz / 2;
      if (s.kind === 'clocks') {
        const kc = lin(pick([0x3a2418, 0x6a4a2e, 0x8a5c34, 0x1e1e20, 0x5a2a20], RS));
        if (hi) { fineClock(m, wallKit(m), k, cx, cz, r, d, yb, round, kc, R2, full); return; }
        if (round) lathe(nm, 'walnut', [cx, yb, cz], [0, -1, 0], [[0, r], [d * 0.7, r], [d, r * 0.9]], N(40, 10), kc, WL);
        else box(nm, 'walnut', cx - r, cx + r, yb - d, yb, cz - r, cz + r, N(0.006, 0), kc, WL);
        if (hi) lathe('face.' + k, 'paper', [cx, yb - d, cz], [0, -1, 0], [[0, r * 0.78], [0.004, r * 0.78]], 32, lin(0xf2ece0));
        if (hi) {
          const a = RS() * Math.PI * 2;
          box('hand.' + k + '.0', 'powder', cx - 0.004, cx + 0.004, yb - d - 0.007, yb - d - 0.004, cz, cz + r * 0.45, 0, kDark, F.SHARP);
          T.rod('hand.' + k + '.1', 'powder', [cx, yb - d - 0.0102, cz], [cx + Math.cos(a) * r * 0.65, yb - d - 0.0102, cz + Math.sin(a) * r * 0.65], 0.003, kDark, { n: 6 });
        }
      } else {
        const kf = k % 2 ? kGilt : lin(s.colors.frame), w = round ? r : r * (0.7 + 0.25 * RS()), hgt = r;
        if (hi) { fineMirror(m, wallKit(m), k, cx, cz, r, w, hgt, d, yb, round, kf, R2); return; }
        if (round) lathe(nm, 'brass', [cx, yb, cz], [0, -1, 0], [[0, r], [d * 0.6, r], [d, r * 0.9]], N(40, 10), kf, WL);
        else box(nm, 'brass', cx - w, cx + w, yb - d, yb, cz - hgt, cz + hgt, N(0.006, 0), kf, WL);
        if (round) { if (hi) lathe('glass.' + k, 'mirror', [cx, yb - d, cz], [0, -1, 0], [[0, r * 0.78], [0.004, r * 0.78]], 32, lin(0xc8d0d4)); }
        else if (hi) box('glass.' + k, 'mirror', cx - w + 0.05, cx + w - 0.05, yb - d - 0.004, yb - d, cz - hgt + 0.05, cz + hgt - 0.05, 0, lin(0xc8d0d4), F.SHARP);
      }
    });
    return { wall: true, mount: 'wall', probes: [{ name: 'height', size: 'h', value: H, range: AK[s.kind].h }], clearance: { front: 0, back: 0, side: 0 } };
  }

  // ---- curios -------------------------------------------------------------------------------------
  const QK = {
    anchor: { w: [0.7, 1.1], d: [0.35, 0.45], h: [1.1, 1.6] },
    ship: { w: [0.7, 1.0], d: [0.3, 0.4], h: [1.5, 1.8] },
    figurehead: { w: [0.4, 0.55], d: [0.4, 0.55], h: [0.9, 1.2] },
    armor: { w: [0.6, 0.7], d: [0.45, 0.55], h: [1.75, 1.9] },
    carousel: { w: [1.1, 1.4], d: [0.35, 0.45], h: [1.9, 2.2] },
  };
  F.family({
    id: 'curio', name: 'Curios', kind: 'decor',
    budget: (s) => (s.kind === 'armor' ? { l0: 26000, l1: 2600 } : s.kind === 'figurehead' || s.kind === 'carousel' ? { l0: 12000, l1: 1200 } : { l0: s.kind === 'ship' ? 40000 : 24000, l1: 700 }),
    slots: { kind: Object.keys(QK) },
    dims: { w: (s) => QK[s.kind].w, d: (s) => QK[s.kind].d, h: (s) => QK[s.kind].h },
    rules: () => [],
    styles: { antiques: { kind: Object.keys(QK) }, nautical: { kind: ['anchor', 'ship', 'figurehead'] } },
    palette(s, r) { return { paint: pick([0x8a2e24, 0x2a4a8a, 0xe0d8c0, 0x3a6a4a, 0xc8a040], r), wood: F.STAIN[pick(['walnut', 'honey', 'espresso'], r)], seed: Math.floor(r() * 1e9) }; },
    details(s) { return { anchor: ['block', 'shank', 'arm', 'stock'], ship: ['pedestal', 'hull', 'mast', 'sail'], figurehead: ['bracket', 'carving'], armor: ['base', 'suit'], carousel: ['base', 'pole', 'carving'] }[s.kind]; },
    build: (s, lod, m) => buildCurio(s, lod, m),
  });

  function buildCurio(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod } = T, kDark = T.kDark;
    const PI = Math.PI;
    // carved and beaten shapes: rings [z, x, y, half width, half depth, swell(angle)] into one skin; a tapered limb
    // along a path; a turned piece; a hoop round an oval
    const HT = F.homeTools(m, hi), stack = (nm, mat, rows, k, n, lo) => { const R = (!hi && lo ? lo.map((i) => rows[i]) : rows).map(([z, x, y, a, b, f]) => Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * PI, g = f(t); return [x + a * g * Math.cos(t), y + b * g * Math.sin(t), z]; })); HT.loft(nm, mat, R, k); };
    const wave = (nm, mat, p, r, sc, k, prof) => { const c = (q, i) => q[Math.max(0, Math.min(q.length - 1, i))], P = [], S = [], ns = hi ? 4 : 1; for (let i = 0; i + 1 < p.length; i++) for (let j = 0; j < ns; j++) { const t = j / ns, h = (a, b, e, d) => b + 0.5 * t * (e - a + t * (2 * a - 5 * b + 4 * e - d + t * (3 * (b - e) + d - a))); P.push([0, 1, 2].map((v) => h(c(p, i - 1)[v], c(p, i)[v], c(p, i + 1)[v], c(p, i + 2)[v]))); S.push(sc[i] + (sc[i + 1] - sc[i]) * t); } P.push(p.at(-1)); S.push(sc.at(-1)); m.as(nm, mat, () => K.sweepPath(m, P, prof || K.circle(r, hi ? 12 : 4), k, [1, 0, 0.001], { scale: S, smooth: !prof }), { joint: true }); };
    const turn = (nm, mat, at, ax, prof, n, k) => m.as(nm, mat, () => K.revolve(m, at, ax, prof, n, k), { joint: true });
    const ring = (nm, mat, [x, y, z], a, b, r, k) => m.as(nm, mat, () => K.sweepPath(m, Array.from({ length: 32 }, (_, i) => [x + a * Math.cos((i / 32) * 2 * PI), y + b * Math.sin((i / 32) * 2 * PI), z]), K.circle(r, 7), k, [0, 0, 1], { closed: true }), { joint: true });
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kW = lin(s.colors.wood), kP = lin(s.colors.paint), kI = lin(0x2e2a26), kSt = lin(0xb8bcc0), kB = lin(0xc9a14a);
    let mount = 'floor', wall = false;
    switch (hi && s.kind === 'anchor' ? 'anchor.close' : hi && s.kind === 'ship' ? 'ship.close' : s.kind) {
      case 'anchor.close': fineAnchor(s, m); break;
      case 'ship.close': fineShip(s, m); break;
      case 'anchor': {
        // an old iron anchor upright on a timber block: its shank, the two arms curving up from its
        // crown to the flukes, the wooden stock across its top, the ring
        const zb = 0.14, zc = zb + 0.06, zs = H - 0.18;
        box('block', 'oak', x0 + 0.08, x1 - 0.08, yf, yb, 0, zb, N(0.01, 0), kW);
        rod('shank', 'iron', [0, 0, zb], [0, 0, zs - 0.03], 0.035, kI, { n: N(20, 6) });
        for (const sg of [-1, 1]) {
          const mid = [sg * (W / 2 - 0.2), 0, zc + 0.08], tip = [sg * (W / 2 - 0.1), 0, zc + 0.32];
          rod('arm.' + (sg > 0 ? 1 : 0), 'iron', [sg * 0.035, 0, zc], mid, 0.03, kI, { n: N(20, 6) });
          const f = (tip[2] - 0.125 - mid[2]) / (tip[2] - mid[2]); // (the arm ends just inside the fluke's foot)
          rod('arm.' + (sg > 0 ? 1 : 0) + '.up', 'iron', mid, [mid[0] + (tip[0] - mid[0]) * f, 0, tip[2] - 0.125], 0.028, kI, { n: N(20, 6) });
          box('arm.' + (sg > 0 ? 1 : 0) + '.fluke', 'iron', tip[0] - 0.07, tip[0] + 0.07, -0.012, 0.012, tip[2] - 0.14, tip[2] - 0.014, N(0.004, 0), kI);
        }
        box('stock', 'oak', -W / 2 + 0.06, W / 2 - 0.06, -0.045, 0.045, zs - 0.045, zs + 0.045, N(0.01, 0), lin(0x6a5038));
        lathe('stock.ring', 'iron', [0, 0, zs + 0.045], [0, 0, 1], [[0, 0.018], [0.135, 0.018]], N(16, 4), kI);
        break;
      }
      case 'ship': {
        // a carved ship model on a turned pedestal: the hull in three tapering courses on its
        // cradle, three masts with their yards and sails
        const zp = 0.82, hl = W - 0.08;
        lathe('pedestal', 'walnut', [0, 0, 0], [0, 0, 1], [[0, 0.18], [0.04, 0.18], [0.07, 0.06], [0.2, 0.07], [0.35, 0.05], [zp - 0.2, 0.06], [zp - 0.05, 0.05], [zp - 0.02, 0.12], [zp, 0.12]], N(40, 8), kW);
        box('pedestal.board', 'walnut', -hl / 2, hl / 2, -0.08, 0.08, zp, zp + 0.025, N(0.004, 0), kW);
        const zh = zp + 0.025 + 0.06;
        box('pedestal.cradle.0', 'walnut', -hl / 4 - 0.02, -hl / 4 + 0.02, -0.06, 0.06, zp + 0.025, zh, 0.003, kW);
        box('pedestal.cradle.1', 'walnut', hl / 4 - 0.02, hl / 4 + 0.02, -0.06, 0.06, zp + 0.025, zh, 0.003, kW);
        const hd = Math.min(0.14, D / 2 - 0.02);
        [[hl * 0.7, hd * 0.6, 0.05], [hl * 0.9, hd * 0.85, 0.05], [hl, hd, 0.06]].reduce((z, [l, d, t], j) => { box('hull.' + j, 'walnut', -l / 2, l / 2, -d, d, z, z + t, N(0.008, 0), j === 1 ? kP : lin(j ? 0x5a3a22 : 0x2a1a12)); return z + t; }, zh);
        const zd = zh + 0.16;
        box('hull.castle', 'walnut', -hl / 2 + 0.01, -hl * 0.36, -hd * 0.85, hd * 0.85, zd, zd + 0.06, N(0.006, 0), lin(0x5a3a22));
        rod('mast.sprit', 'oak', [hl / 2 - 0.03, 0, zd - 0.01], [hl / 2 + 0.035, 0, zd + 0.07], 0.006, lin(0x6a5038), { n: N(8, 4) });
        for (const [i, x, f] of [[0, -hl * 0.3, 0.8], [1, 0, 1], [2, hl * 0.3, 0.85]]) {
          const top = zd + (H - zd) * f;
          rod('mast.' + i, 'oak', [x, 0, zd], [x, 0, top], 0.008, lin(0x6a5038), { n: N(8, 4) });
          for (let k = 0; k < 2; k++) {
            const za = zd + 0.05 + (top - zd - 0.08) * k / 2, zb = za + (top - zd - 0.08) / 2 - 0.02, sw = 0.12 + 0.05 * (1 - k);
            box('sail.' + i + '.' + k, 'fabric', x - sw / 2, x + sw / 2, 0.009, 0.013, za, zb, 0, lin(0xe8dcc0));
          }
        }
        break;
      }
      case 'figurehead': {
        // a ship's figurehead off its wall bracket: she leans out over the water, her gown blown back in flutes to
        // the scroll under her, hair streaming behind, one hand at her breast
        mount = 'wall'; wall = true;
        box('bracket', 'oak', -0.12, 0.12, yb - 0.056, yb, 0, H * 0.45, N(0.008, 0), kW, { as: { wall: true } });
        const q = Math.min(1, (W - 0.06) / 0.38, (D - 0.02) / 0.42), kS = lin(0xd8b890), kG = lin(0xc8a040), kH = lin(pick([0x5a3418, 0xb8863a, 0x2a1c14], F.rng((s.colors.seed | 0) + 5))), Y = (d) => yb - d * q, hy = 0.29;
        // (rings up the body: height, how far out, half width, half depth, how deep the flutes)
        const body = [[0.004, 0.085, 0.03, 0.03, 0], [0.03, 0.1, 0.062, 0.058, 0.02], [0.12, 0.125, 0.088, 0.078, 0.06], [0.24, 0.155, 0.112, 0.092, 0.075], [0.35, 0.185, 0.125, 0.1, 0.06], [0.43, 0.205, 0.112, 0.092, 0.035], [0.495, 0.225, 0.086, 0.074, 0.01], [0.56, 0.25, 0.1, 0.088, 0], [0.62, 0.268, 0.122, 0.108, 0], [0.665, 0.272, 0.136, 0.1, 0], [0.705, 0.268, 0.15, 0.076, 0], [0.735, 0.266, 0.118, 0.06, 0], [0.757, 0.27, 0.058, 0.047, 0], [0.8, 0.278, 0.041, 0.04, 0]];
        stack('carving', 'gloss', body.map(([z, o, a, b, f]) => [z * H, 0, Y(o), a * q, b * q, (t) => 1 + f * Math.cos(t * 11)]), (i) => (i >= N(9, 6) ? kS : kP), N(44, 10), N(0, [0, 3, 6, 8, 10, 11, 13]));
        // (her head: chin, cheeks and brow, the nose a ridge down the front)
        const h0 = 0.785 * H, hh = H * 0.985 - h0, face = (z) => (t) => { const a = Math.atan2(Math.sin(t + PI / 2), Math.cos(t + PI / 2)); return 1 + (z > 0.3 && z < 0.62 ? 0.17 * (1 - Math.abs(z - 0.4) * 2.6) : 0) * Math.exp(-a * a * 38) - (z > 0.5 && z < 0.62 ? 0.07 * Math.exp(-Math.pow(Math.abs(a) - 0.42, 2) * 40) : 0) + (z > 0.18 && z < 0.27 ? 0.06 * Math.exp(-a * a * 16) : 0); };
        stack('carving', 'gloss', [[0, 0.26, 0.022, 0.03], [0.08, 0.3, 0.04, 0.05], [0.17, 0.3, 0.052, 0.062], [0.24, 0.296, 0.06, 0.068], [0.31, 0.29, 0.065, 0.073], [0.4, 0.286, 0.07, 0.078], [0.5, 0.284, 0.072, 0.08], [0.58, 0.284, 0.073, 0.08], [0.7, 0.28, 0.072, 0.08], [0.85, 0.275, 0.055, 0.064], [0.96, 0.272, 0.025, 0.03]].map(([z, o, a, b]) => [h0 + z * hh, 0, Y(o), a * q, b * q, face(z)]), kS, N(40, 8), N(0, [0, 2, 5, 8, 10]));
        // (hair over the crown and round the back of her head, a gilt band across it, locks blown back)
        stack('carving', 'gloss', [[0.1, 0.225, 0.05, 0.04], [0.3, 0.235, 0.075, 0.062], [0.52, 0.246, 0.086, 0.073], [0.68, 0.262, 0.088, 0.086], [0.8, 0.27, 0.08, 0.086], [0.92, 0.27, 0.058, 0.062], [1.05, 0.268, 0.02, 0.022]].map(([z, o, a, b], j) => [h0 + z * hh, 0, Y(o), a * q, b * q, (t) => 1 + 0.028 * Math.cos(t * 13 + j)]), kH, N(40, 8), N(0, [0, 2, 4, 6]));
        if (hi) {
          stack('carving', 'brass', [[0.7, 0.263, 0.0905, 0.0885], [0.715, 0.264, 0.093, 0.091], [0.75, 0.267, 0.0905, 0.0915], [0.765, 0.267, 0.088, 0.0895]].map(([z, o, a, b]) => [h0 + z * hh, 0, Y(o), a * q, b * q, () => 1]), kG, 40);
          for (const sg of [-1, 1]) {
            for (const [v, a] of [[0, 0.05], [1, 0.022]]) wave('carving', 'gloss', [[sg * a * q, Y(0.21), h0 + (0.42 + v * 0.2) * hh], [sg * (a + 0.022) * q, Y(0.165), h0 + 0.12 * hh], [sg * (a + 0.012) * q, Y(0.14), h0 - 0.16 * hh], [sg * (a + 0.036) * q, Y(0.105), h0 - 0.44 * hh], [sg * (a + 0.026) * q, Y(0.075), h0 - 0.68 * hh]], 0.027 * q, [0.7, 1.1, 1, 0.8, 0.2], kH);
            for (const e of [0.5]) turn('carving', 'gloss', [sg * 0.0275 * q, Y(0.351), h0 + (e + 0.045) * hh], [sg * 0.3, -1, 0], [[-0.004, 0.0085], [0.002, 0.0075], [0.0045, 0.003]], 10, lin(0x2a3a4a));
          }
          turn('carving', 'gloss', [0, Y(0.3585), h0 + 0.275 * hh], [0, -1, 0], [[-0.012, 0.0125], [0, 0.0105], [0.004, 0.004]], 12, lin(0xa8483a));
          // (gilt at her waist and neckline, a locket)
          ring('carving', 'brass', [0, Y(0.225), 0.495 * H], 0.0865 * q, 0.0745 * q, 0.0085, kG); ring('carving', 'brass', [0, Y(0.2705), 0.6655 * H], 0.1355 * q, 0.1 * q, 0.007, kG);
          turn('carving', 'brass', [0, Y(0.3405), 0.71 * H], [0, -1, 0.35], [[-0.008, 0.016], [0.004, 0.015], [0.009, 0.006]], 14, kG);
        }
        // (arms: the right bent to her breast, the left swept back along her hip)
        for (const [i, l] of [[0, [[-0.128, 0.262, 0.702], [-0.158, 0.262, 0.63], [-0.145, 0.292, 0.562], [-0.088, 0.338, 0.578], [-0.03, 0.367, 0.622]]], [1, [[0.128, 0.262, 0.702], [0.162, 0.238, 0.62], [0.166, 0.195, 0.53], [0.15, 0.16, 0.43], [0.128, 0.14, 0.36]]]]) wave('carving', 'gloss', l.map(([x, o, z]) => [x * q, Y(o), z * H]), 0.032 * q, [1.05, 1, 0.8, 0.78, 0.5], kS);
        // (the scroll she stands on)
        for (const sg of [-1, 1]) turn('carving', 'gloss', [0, Y(0.115), H * 0.052], [sg, 0, 0], [[0, 0.05], [0.082 * q, 0.05], [0.09 * q, 0.042], [0.0905 * q, 0.024], [0.1 * q, 0.02], [0.104 * q, 0.008]], N(22, 7), kG);
        void hy;
        break;
      }
      case 'armor': {
        // a suit of armor on its wooden stand, both gauntlets on the pommel of a sword: plate over plate at the feet,
        // knees, hips, shoulders and elbows, a ridged breastplate, a pointed visor, a plume
        const zb = 0.08, u = (H - 0.12 - zb) / 1.7, z = (v) => zb + v * u, w = Math.min(1, (W - 0.06) / 0.58), kD = lin(0x5e666d), kR = lin(s.colors.paint), MT = 'gloss', kSt = lin(0x868e95), X = [1, 0, 0];
        box('base', 'oak', x0 + 0.03, x1 - 0.03, yf, yb, 0, zb, N(0.008, 0), kW);
        const plate = (nm, l, k = kSt, n = 26) => stack('suit', MT, l.map(([v, x, y, a, b, f]) => [z(v), x, y, a, b, f || (() => 1)]), k, N(n, 7), N(0, l.length > 5 ? [0, Math.floor(l.length / 2), l.length - 1] : [0, l.length - 1])), keel = (g) => (t) => { const a = Math.atan2(Math.sin(t + PI / 2), Math.cos(t + PI / 2)); return 1 + g * Math.exp(-a * a * 14); };
        for (const sg of [-1, 1]) {
          const x = sg * 0.105 * w;
          // (the foot's lames, narrowing to a point; the greave; the knee; the thigh)
          plate('suit', [[-0.0005 / u, x, -0.045, 0.046, 0.115], [0.025, x, -0.045, 0.049, 0.118], [0.05, x, -0.03, 0.045, 0.098], [0.078, x, 0.0, 0.043, 0.06], [0.1, x, 0.012, 0.044, 0.047]].map((r) => [...r, (t) => 1 - 0.14 * Math.pow(Math.abs(Math.cos(t)), 6) * (Math.sin(t) < 0 ? 1 : 0)]));
          if (hi) for (let j = 0; j < 3; j++) wave('suit', MT, [[-1, 0], [-0.55, 1], [0.55, 1], [1, 0]].map(([a, b]) => [x + a * (0.047 - j * 0.004), -0.105 + j * 0.032, z(0.012 + b * (0.032 + j * 0.014))]), 0.0045, [1, 1, 1, 1], kD);
          plate('suit', [[0.085, x, 0.012, 0.049, 0.05], [0.12, x, 0.014, 0.043, 0.045], [0.24, x, 0.018, 0.055, 0.06], [0.33, x, 0.014, 0.057, 0.062], [0.42, x, 0.006, 0.05, 0.052], [0.5, x, 0.002, 0.056, 0.058], [0.6, x, 0.004, 0.068, 0.072], [0.74, x, 0.006, 0.08, 0.086], [0.82, x, 0.006, 0.078, 0.086]].map((r) => [...r, keel(0.06)]));
          plate('suit', [[0.395, x, -0.004, 0.05, 0.052], [0.415, x, -0.006, 0.06, 0.068], [0.452, x, -0.008, 0.064, 0.08], [0.49, x, -0.006, 0.062, 0.07], [0.512, x, -0.002, 0.054, 0.056]].map((r) => [...r, keel(0.1)]), kSt);
          if (hi) { turn('suit', MT, [x + sg * 0.058, 0.012, z(0.452)], [sg, 0, 0], [[0, 0.043], [0.007, 0.04], [0.013, 0.012]], 16, kD); for (const v of [0.13, 0.36]) ring('suit', 'leather', [x, 0.014, z(v)], v > 0.2 ? 0.0565 : 0.0445, v > 0.2 ? 0.061 : 0.047, 0.005, lin(0x4a2e1c)); }
          // (tassets: the two plates over the thighs)
          plate('suit', [[0.7, x + sg * 0.012, -0.022, 0.068, 0.088], [0.712, x + sg * 0.012, -0.022, 0.078, 0.098], [0.78, x + sg * 0.004, -0.014, 0.084, 0.1], [0.87, x - sg * 0.012, -0.004, 0.08, 0.1]].map((r) => [...r, keel(0.08)]), kD);
        }
        // (hips in three hoops, the waist, the chest with its ridge, the collar)
        plate('suit', [[0.79, 0, 0, 0.186 * w, 0.126], [0.798, 0, 0, 0.194 * w, 0.134], [0.838, 0, 0, 0.183 * w, 0.124], [0.84, 0, 0, 0.19 * w, 0.13], [0.882, 0, 0, 0.176 * w, 0.118], [0.884, 0, 0, 0.183 * w, 0.124], [0.93, 0, 0, 0.158 * w, 0.106]], kSt, 36);
        plate('suit', [[0.915, 0, 0, 0.152 * w, 0.1], [0.94, 0, 0, 0.142 * w, 0.096], [1.0, 0, -0.004, 0.158 * w, 0.112], [1.08, 0, -0.008, 0.182 * w, 0.132], [1.16, 0, -0.008, 0.196 * w, 0.138], [1.24, 0, -0.004, 0.2 * w, 0.126], [1.3, 0, 0.004, 0.186 * w, 0.102], [1.352, 0, 0.008, 0.12 * w, 0.082]].map((r) => [...r, keel(0.09)]), kSt, 44);
        plate('suit', [[1.318, 0, 0.006, 0.112 * w, 0.082], [1.34, 0, 0.006, 0.098, 0.082], [1.375, 0, 0.006, 0.076, 0.076], [1.43, 0, 0.004, 0.071, 0.076]], kD);
        if (hi) { ring('suit', 'leather', [0, 0, z(0.936)], 0.1435 * w, 0.0975, 0.011, lin(0x4a2e1c)); box('suit', 'brass', -0.02, 0.02, -0.116, -0.1, z(0.936) - 0.018, z(0.936) + 0.018, 0.003, kB); }
        for (const sg of [-1, 1]) {
          const sx = sg * 0.208 * w, el = [sg * 0.258 * w, -0.045, z(0.985)], hand = [sg * 0.022, -0.182, z(0.905) + (sg > 0 ? 0.035 : 0)], mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
          wave('suit', MT, [[sx, 0, z(1.25)], [sg * 0.236 * w, -0.006, z(1.13)], el], 0.047, [1, 0.98, 0.84], kSt);
          wave('suit', MT, [el, mix(el, hand, 0.3), mix(el, hand, 0.82)], 0.043, [0.9, 1.05, 0.76], kSt);
          turn('suit', MT, [el[0] + sg * 0.0, el[1] + 0.052, el[2] - 0.014], [sg * 0.25, -1, 0.25], [[0, 0.014], [0.012, 0.038], [0.04, 0.055], [0.066, 0.053], [0.08, 0.046]], N(20, 7), kD);
          // (the shoulder: a cap over three lames)
          turn('suit', MT, [sx - sg * 0.012, 0, z(1.35)], [sg * 0.42, 0, -1], [[0, 0.018], [0.012, 0.05], [0.04, 0.08], [0.075, 0.093], [0.077, 0.087], [0.108, 0.092], [0.11, 0.084], [0.14, 0.084], [0.146, 0.056]].filter((_, j) => hi || j % 2 === 0), N(26, 8), kSt);
          if (hi) turn('suit', 'brass', [sx + sg * 0.026, -0.082, z(1.265)], [sg * 0.35, -1, 0.1], [[-0.01, 0.01], [0.006, 0.0095], [0.01, 0.004]], 10, kB);
          // (the gauntlet: its flared cuff, the fist round the grip)
          const c = mix(el, hand, 0.66), d = K.unit(K.sub(hand, el)); turn('suit', MT, c, d, [[-0.022, 0.05], [-0.018, 0.053], [0.045, 0.038], [0.06, 0.034]], N(20, 7), kD);
          wave('suit', MT, [mix(el, hand, 0.8), [hand[0] + sg * 0.018, hand[1] + 0.006, hand[2] + 0.002], [hand[0] - sg * 0.022, hand[1] - 0.022, hand[2] - 0.012]], 0.036, [0.85, 1.08, 0.62], kSt);
          if (hi) for (let j = 0; j < 4; j++) wave('suit', MT, [[hand[0] + sg * 0.028, hand[1] - 0.012, hand[2] + 0.018 - j * 0.0145], [hand[0] + sg * 0.004, hand[1] - 0.039, hand[2] + 0.014 - j * 0.0145], [hand[0] - sg * 0.026, hand[1] - 0.03, hand[2] + 0.01 - j * 0.0145]], 0.0085, [1, 1.05, 0.8], kD);
        }
        // (the sword, point down on the stand)
        const ys = -0.2, zg = z(0.83); wave('suit', 'gloss', [[0, ys, zb - 0.002], [0, ys, zb + 0.07], [0, ys, zg]], 1, [0.3, 0.86, 1], lin(0xc8ccd0), [[-0.024, 0], [0, -0.0045], [0.024, 0], [0, 0.0045]]);
        wave('suit', 'brass', [[-0.105, ys, zg + 0.012], [-0.05, ys, zg], [0, ys, zg - 0.002], [0.05, ys, zg], [0.105, ys, zg + 0.012]], 0.011, [1.25, 0.8, 1, 0.8, 1.25], kB); rod('suit', 'leather', [0, ys, zg], [0, ys, z(0.965)], 0.0135, lin(0x3a1e16), { n: N(12, 5) }); turn('suit', 'brass', [0, ys, z(0.96)], [0, 0, 1], [[0, 0.012], [0.008, 0.024], [0.024, 0.027], [0.04, 0.022], [0.048, 0.008]], N(18, 6), kB);
        // (the helm: skull and comb, the visor to a point, slits, the plume)
        plate('suit', [[1.4, 0, 0.004, 0.078, 0.086], [1.42, 0, 0.002, 0.09, 0.1], [1.47, 0, 0.0, 0.094, 0.108], [1.55, 0, 0.004, 0.101, 0.118], [1.62, 0, 0.008, 0.098, 0.116], [1.68, 0, 0.012, 0.074, 0.092], [1.715, 0, 0.014, 0.038, 0.052], [1.728, 0, 0.014, 0.012, 0.02]], kSt, 36);
        const beak = (g) => (t) => { const a = Math.atan2(Math.sin(t + PI / 2), Math.cos(t + PI / 2)); return 1 + g * Math.exp(-a * a * 5); };
        plate('suit', [[1.435, 0, -0.006, 0.09, 0.1, beak(0.08)], [1.47, 0, -0.006, 0.1, 0.108, beak(0.3)], [1.51, 0, -0.004, 0.106, 0.114, beak(0.42)], [1.55, 0, -0.002, 0.108, 0.116, beak(0.2)], [1.575, 0, 0, 0.108, 0.119, beak(0.06)], [1.605, 0, 0, 0.1, 0.112]], kD, 44);
        if (hi) { for (const sg of [-1, 1]) { wave('suit', 'powder', [[sg * 0.014, -0.135, z(1.56)], [sg * 0.045, -0.118, z(1.562)], [sg * 0.077, -0.0885, z(1.563)]], 0.0062, [1, 1, 0.8], kDark); turn('suit', 'brass', [sg * 0.103, 0.012, z(1.56)], X.map((v) => v * sg), [[0, 0.02], [0.009, 0.018], [0.014, 0.007]], 14, kB); for (let j = 0; j < 4; j++) turn('suit', 'powder', [sg * (0.034 + (j % 2) * 0.018), -0.137 + (j % 2) * 0.024, z(1.478 + (j >> 1) * 0.024)], [sg * 0.75, -0.7, 0], [[-0.014, 0.0052], [0.0015, 0.0052]], 8, kDark); } }
        wave('suit', MT, [[0, -0.092, z(1.64)], [0, -0.05, z(1.712)], [0, 0.014, z(1.742)], [0, 0.076, z(1.71)], [0, 0.118, z(1.62)]], 1, [0.6, 1, 1.1, 1, 0.6], kD, [[-0.0065, -0.02], [0.0065, -0.02], [0.003, 0.02], [-0.003, 0.02]]);
        for (let j = 0; j < N(5, 1); j++) { const a = (j - N(2, 0)) * 0.018; wave('suit', 'fabric', [[a * 0.3, 0.03, z(1.71)], [a, 0.075, H - 0.045 - Math.abs(a) * 0.8], [a * 1.6, 0.13, H - 0.045 - Math.abs(a)], [a * 2.1, 0.175, z(1.68) - Math.abs(a)], [a * 1.9, 0.192, z(1.57) + j * 0.006]], N(0.0185, 0.02), [0.7, 0.95, 1.1, 1, 0.5], kR); }
        break;
      }
      case 'carousel': {
        // a carousel horse on its brass pole: the same carving a curio shop shows off (js/furnish-curios.js)
        F.carvedHorse({ m, hi, T, W, D, H, coat: s.colors.paint, mane: pick([0xe8dcc0, 0xc8a45a, 0x3a2a20], F.rng((s.colors.seed | 0) + 3)), trim: pick([0x8a2a22, 0x2a3a6a, 0x2a4a2a, 0x6a2a5a], F.rng(s.colors.seed | 0)), wood: s.colors.wood });
        break;
      }
    }
    return Object.assign({ mount, clearance: { front: 0.5, back: 0, side: 0 }, probes: [{ name: 'height', size: 'h', value: H, range: QK[s.kind].h }] }, wall ? { wall: true } : {});
  }
})();
