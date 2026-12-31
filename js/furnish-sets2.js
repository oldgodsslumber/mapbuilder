// Single-place sets for the furniture catalog (section 14.1, family 17, part two). Five families.
// `market`: a bulk-bin stand (sloped scoop bins with lids), a produce stand (tilted crates heaped with
// fruit), an iced fish display, an oyster bar's raw bar (a counter: the customers' ledge to the front,
// a sloped bed of ice heaped with shellfish behind it, the shuckers' steel work top at the back). `livetank`: a seafood tank on its stand (lobster, fish) and a stack of
// three tanks. `dimsum`: the steamer cart and the plate cart. `brewing`: a conical fermenter, a row of
// fermenters on a platform, the brewhouse (mash tun and kettle with their pipe). `bath`: the washing
// station (faucets, mirror, shower), the soaking tub, a stool with its bucket. Front toward -y.
// Loads after js/furnish-equipment.js (F.kitTools).
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish, K = MB.meshkit;
  const { lin } = K;
  const pick = F.pick;
  const kSteel = lin(0xd8dadc), kDark = lin(0x1a1a1c), kGlass = lin(0xd8e8ec);
  const sharp = { as: { sharp: true } }, pane = { as: { sharp: true, solid: false } };
  const dome = (r) => [[0, r * 0.3], [r * 0.25, r * 0.85], [r * 0.6, r], [r * 1.2, r * 0.8], [r * 1.5, r * 0.25]];

  // ---- market ------------------------------------------------------------------------------------
  const MK = { bulk: { w: [1.2, 2.0], d: [0.6, 0.75], h: [1.3, 1.5] }, produce: { w: [1.4, 2.4], d: [0.9, 1.1], h: [0.9, 1.0] }, fish: { w: [1.4, 2.4], d: [0.8, 1.0], h: [0.9, 1.0] }, rawbar: { w: [1.8, 3.6], d: [0.75, 0.95], h: [1.0, 1.1] } };
  // (a raw bar's other fronts: tiled under marble; weathered boards under wood, a rope along them; marble, a brass rail for the feet)
  const RAW = ['rawtile', 'rawboards', 'rawmarble'];
  for (const k of RAW) MK[k] = MK.rawbar;
  F.family({
    id: 'market', name: 'Market stands', kind: 'display',
    budget: (s) => ({ l0: { bulk: 30000, produce: 44000, fish: 32000, rawbar: 34000, rawtile: 40000, rawboards: 36000, rawmarble: 36000 }[s.kind], l1: { bulk: 500, produce: 500, fish: 400, rawbar: 700, rawtile: 760, rawboards: 760, rawmarble: 760 }[s.kind] }),
    slots: { kind: Object.keys(MK) },
    dims: { w: (s) => MK[s.kind].w, d: (s) => MK[s.kind].d, h: (s) => MK[s.kind].h },
    rules: () => [],
    styles: { grocer: { kind: ['bulk', 'produce'] }, fishmonger: { kind: ['fish'] }, market: { kind: ['produce', 'fish', 'bulk'] }, rawbar: { kind: ['rawbar'] }, rawtile: { kind: ['rawtile'] }, rawboards: { kind: ['rawboards'] }, rawmarble: { kind: ['rawmarble'] } },
    // (the raw bar's front and its ledge after the seed: the other stands roll as they did)
    palette(s, r) { return { wood: F.STAIN[pick(['honey', 'natural', 'walnut'], r)], seed: Math.floor(r() * 1e9), front: pick([0x2a3a4a, 0xe8e4dc, 0x6a4a32, 0x3a5a6a, 0x1e2a24], r), ledge: F.STAIN[pick(['walnut', 'honey', 'espresso'], r)] }; },
    details: (s) => ({ bulk: ['stand', 'bin', 'bin.0.lid', 'bin.0.goods'], produce: ['stand', 'crate', 'crate.0.fruit'], fish: ['stand', 'ice', 'fish'], rawbar: ['carcass', 'kick', 'front', 'ledge', 'well', 'ice', 'shell', 'work', 'board'] })[RAW.includes(s.kind) ? 'rawbar' : s.kind],
    build: (s, lod, m) => buildMarket(s, lod, m),
  });

  // what fills a crate, heaped a little to the middle: [label, colors, shape, radius, length]
  const CROP = [
    ['APPLES', [0xb8201e, 0xc83a22, 0xa81a20], 'apple', 0.037], ['ORANGES', [0xf08a1e, 0xe87c18], 'ball', 0.038], ['LEMONS', [0xf0d83a, 0xe8cc30], 'long', 0.026, 0.08], ['TOMATOES', [0xc82a1a, 0xd83a22], 'apple', 0.034],
    ['LIMES', [0x5a9a2a, 0x6aa838], 'long', 0.024, 0.062], ['BANANAS', [0xf0cc3a, 0xe4bc30], 'banana', 0.017, 0.19], ['CARROTS', [0xe8701e, 0xdc641a], 'root', 0.014, 0.17], ['POTATOES', [0xb08a58, 0xa47c4c, 0xba9666], 'long', 0.032, 0.095],
    ['EGGPLANT', [0x3a1a3e, 0x46204a], 'root', 0.033, 0.19], ['CUCUMBERS', [0x2a6a2a, 0x347a30], 'long', 0.02, 0.2], ['LETTUCE', [0x6ab040, 0x5aa038], 'head', 0.072], ['PEPPERS', [0xc8281e, 0xe8b820, 0x3a8a2a], 'apple', 0.038],
  ];
  function heap(T, nm, c, a, b, y0, y1, z, R) {
    const { lathe, rod, box } = T, [, KS, shape, r, L] = c, w = b - a, d = y1 - y0, cx = (a + b) / 2, cy = (y0 + y1) / 2, k0 = lin(KS[0]).map((v) => v * 0.45), GR = lin(0x4a7a2a);
    box(nm + '.fill', 'food', a, b, y0, y1, z, z + 0.088, 0, k0, sharp); box(nm + '.fill', 'food', a + w * 0.2, b - w * 0.2, y0 + d * 0.2, y1 - d * 0.2, z + 0.0876, z + 0.0985, 0, k0, sharp);
    const long = L || 2 * r, nx = Math.max(1, Math.floor(w / (2 * r * (shape === 'banana' ? 5.4 : 1)))), ny = Math.max(1, Math.floor(d / (long * 0.98))), sx = w / nx, sy = d / ny;
    for (let q = 0; q < ny; q++) for (let p = 0; p < nx; p++) {
      const off = shape === 'apple' || shape === 'ball' ? (q % 2 ? 0.2 : -0.2) * sx : 0, x = Math.min(b - r, Math.max(a + r, a + (p + 0.5) * sx + off + (R() - 0.5) * 0.004)), y = y0 + (q + 0.5) * sy, top = Math.abs(x - cx) < w * 0.3 && Math.abs(y - cy) < d * 0.3 ? 0.0985 : 0.088, zc = z + top + r * (shape === 'head' ? 0.72 : 0.77), k = lin(pick(KS, R)).map((v) => v * (0.9 + R() * 0.2));
      if (shape === 'ball') lathe(nm + '.fruit', 'food', [x, y, zc - r], [0, 0, 1], [[0, r * 0.3], [r * 0.45, r * 0.84], [r, r], [r * 1.55, r * 0.84], [r * 1.98, r * 0.2]], 9, k);
      else if (shape === 'apple') { lathe(nm + '.fruit', 'food', [x, y, zc - r], [(R() - 0.5) * 0.4, (R() - 0.5) * 0.4, 1], [[0, r * 0.45], [r * 0.6, r * 0.92], [r * 1.15, r], [r * 1.65, r * 0.7], [r * 1.72, r * 0.3], [r * 1.5, r * 0.1]], 9, k); lathe(nm + '.stem', 'food', [x, y, zc + r * 0.45], [0.2, 0.1, 1], [[0, 0.0024], [r * 0.5, 0.002]], 4, GR); }
      else if (shape === 'head') { lathe(nm + '.fruit', 'food', [x, y, zc - r * 0.75], [0, 0, 1], [[0, r * 0.7], [r * 0.4, r * 0.98], [r * 0.62, r * 0.8]], 11, k); lathe(nm + '.fruit', 'food', [x, y, zc - r * 0.5], [0.15, -0.1, 1], [[0, r * 0.6], [r * 0.5, r * 0.78], [r * 0.8, r * 0.55], [r * 0.92, r * 0.2]], 9, k.map((v) => v * 1.25)); }
      else if (shape === 'banana') for (let j = 0; j < 5; j++) { const u = x + (j - 2) * r * 1.72, at = (t) => [u + (j - 2) * 0.006 * t, y - long / 2 + 0.01 + (long - 0.02) * t, z + top + r * 0.45 + 0.034 * 4 * t * (1 - t)]; for (let i = 0; i < 5; i++) rod(nm + '.fruit', 'food', at(i / 5), at((i + 1.04) / 5.04), i === 0 || i === 4 ? r * 0.72 : r, i === 4 ? k.map((v) => v * 0.6) : k, { n: 6 }); }
      else { const tw = (R() - 0.5) * 0.12, ry = shape === 'root' ? [[0, r * 0.75], [L * 0.1, r], [L * 0.45, r * 0.85], [L * 0.8, r * 0.5], [L * 0.98, r * 0.12]] : [[0, r * 0.25], [L * 0.12, r * 0.72], [L * 0.35, r], [L * 0.65, r], [L * 0.88, r * 0.7], [L * 0.99, r * 0.2]]; lathe(nm + '.fruit', 'food', [x - tw * L * 0.5, y + L * 0.49, zc], [tw, -1, 0], ry, r < 0.018 ? 6 : 8, k); if (shape === 'root') lathe(nm + '.stem', 'food', [x - tw * L * 0.5, y + L * 0.485, zc], [0, 1, 0.3], [[0, r * 0.5], [0.012, r * 0.3]], 5, GR); }
    }
  }
  // chips of ice over a bed: at(x, t) a point on it, t 0..1 up its slope
  const chips = (m, n, x0, x1, at, R, ok) => m.as('ice', 'food', () => { for (let i = 0; i < n; i++) { const c = at(x0 + (x1 - x0) * R(), 0.03 + 0.94 * R()); if (ok && !ok(c)) continue; const a = R() * 6.28, e = 0.006 + R() * 0.007, b = 0.25 + R() * 0.4, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b); K.rbox(m, c, [ca * cb, sa * cb, sb], e, [-sa, ca, 0], e * 0.8, [-ca * sb, -sa * sb, cb], e * 0.7, 0, lin(pick([0xf4f8fc, 0xdce8f0, 0xe8f2f8], R))); } }, { joint: true, sharp: true });
  // a price card on the face y: its name, what it costs
  const price = (T, m, nm, x, y, z, w, text, cost, ink = 0x2a2c30) => { T.box(nm, 'paper', x - w / 2, x + w / 2, y - 0.0036, y + 0.0004, z, z + w * 0.52, 0, lin(0xf6f0dc), sharp); F.words(m, nm + '.text', 'paper', text, x, z + w * 0.3, w * 0.14, y - 0.0074, y - 0.0032, lin(ink), { wide: w * 0.86 }); F.words(m, nm + '.text', 'paper', cost, x, z + w * 0.07, w * 0.18, y - 0.0074, y - 0.0032, lin(0xb0261e), { wide: w * 0.7 }); };

  function buildMarket(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, tslab, rod } = T, R = F.rng((s.colors.seed | 0) + 11);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kW = lin(s.colors.wood);
    const probes = [{ name: 'height', size: 'h', value: H, range: MK[s.kind].h }];
    switch (s.kind) {
      case 'bulk': {
        // a stand with three tiers of sloped bins, a clear lid on each, the goods inside
        box('stand', 'oak', x0, x1, yf + 0.1, yb, 0, 0.5, N(0.008, 0), kW);
        box('stand.back', 'oak', x0, x1, yb - 0.1, yb, 0.496, H, N(0.008, 0), kW);
        const nc = Math.max(3, Math.floor(W / 0.3)), cw = (W - 0.02) / nc, BULK = [['OATS', 0xd8c090, 0.006], ['COFFEE', 0x3a2214, 0.007], ['RICE', 0xf0e8d0, 0.005], ['ALMONDS', 0xa86a34, 0.011], ['LENTILS', 0xa8622a, 0.005], ['PASTA', 0xe8c870, 0.014], ['BEANS', 0x7a2a22, 0.008], ['GRANOLA', 0xb8844a, 0.01], ['PEAS', 0x8aa04a, 0.006], ['WALNUTS', 0xb8906a, 0.014]];
        if (hi) { const kR = kW.map((v) => v * 0.7), y = yf + 0.1, nd = Math.max(2, Math.round(W / 0.5)); for (let i = 0; i < nd; i++) { const a = x0 + 0.02 + (i * (W - 0.04)) / nd + 0.012, b = x0 + 0.02 + ((i + 1) * (W - 0.04)) / nd - 0.012; F.rim((u, v, e, f) => box('stand.rim', 'oak', u, v, y - 0.006, y + 0.0005, e, f, 0, kR, sharp), a, b, 0.08, 0.45, 0.03); box('stand.pull', 'brass', (a + b) / 2 - 0.04, (a + b) / 2 + 0.04, y - 0.014, y + 0.0005, 0.385, 0.397, 0, lin(0xb08a48), sharp); } F.words(m, 'stand.text', 'oak', 'BULK FOODS', 0, H - 0.078, 0.056, yb - 0.1036, yb - 0.0996, lin(0xf4ecd8), { wide: W * 0.7 }); }
        for (let r = 0; r < 3; r++) {
          const z = 0.5 + r * ((H - 0.55) / 3), y0 = yf + 0.1 + r * ((D - 0.22) / 3);
          if (r) box('stand.shelf.' + r, 'oak', x0 + 0.004, x1 - 0.004, y0 + 0.012, yb - 0.0995, z - 0.026, z - 0.0035, 0, kW, sharp);
          for (let i = 0; i < nc; i++) {
            const a = x0 + 0.01 + i * cw + 0.004, b = a + cw - 0.008, id = 'bin.' + (r * nc + i);
            box(id, 'plastic', a, b, y0, yb - 0.096, z - 0.004, z + 0.16, N(0.006, 0), lin(0xe8e8e4));
            if (hi) {
              // (what it is on a card, a window in the front, the goods loose in it, a scoop in one of three)
              const [text, kh, gr] = BULK[(r * 5 + i * 3 + ((s.colors.seed | 0) & 7)) % BULK.length], k = lin(kh), ym = yb - 0.11; box(id + '.goods', 'food', a + 0.01, b - 0.01, y0 + 0.01, ym, z + 0.155, z + 0.164, 0, k.map((v) => v * 0.8), sharp);
              m.as(id + '.goods', 'food', () => { for (let j = 0; j < 34; j++) { const u = a + 0.022 + (b - a - 0.044) * R(), v = y0 + 0.03 + Math.min(0.2, ym - y0 - 0.06) * R(), t = R() * 6.28, e = gr * (0.85 + R() * 0.3), kk = k.map((q) => q * (0.85 + R() * 0.4)); K.rbox(m, [u, v, z + 0.163], [Math.cos(t), Math.sin(t), 0], e, [-Math.sin(t), Math.cos(t), 0], e * 0.6, [0, 0, 1], e * 0.45, 0, kk); } }, { joint: true, sharp: true });
              box(id + '.window', 'gloss', a + 0.02, b - 0.02, y0 - 0.0034, y0 + 0.0005, z + 0.085, z + 0.145, 0, k, sharp); price(T, m, id + '.card', (a + b) / 2, y0, z + 0.008, Math.min(0.13, b - a - 0.05), text, (1 + ((r * 7 + i * 5) % 8)) + '.' + ['49', '99', '25'][(r + i) % 3]);
              if ((i + r) % 3 === 0) { rod(id + '.scoop', 'chrome', [b - 0.05, y0 + 0.03, z + 0.172], [b - 0.05, y0 + 0.1, z + 0.17], 0.005, kSteel, { n: 6 }); lathe(id + '.scoop', 'chrome', [b - 0.05, y0 + 0.098, z + 0.171], [0, 1, 0], [[0, 0.012], [0.01, 0.0175], [0.05, 0.0165]], 9, kSteel); }
              tslab(id + '.lid', 'glass', a + 0.004, b - 0.004, [0, y0 - 0.01, z + 0.162], [0, y0 + 0.16, z + 0.2], 0.006, kGlass, { sharp: true, solid: false });
            }
          }
        }
        break;
      }
      case 'produce': {
        // a sloped stand, crates on it heaped with fruit (domes of color)
        box('stand', 'oak', x0, x1, yf + 0.04, yb, 0, H - 0.3, N(0.01, 0), kW);
        box('stand.step', 'oak', x0, x1, yf + 0.04 + (D - 0.06) / 2, yb, H - 0.304, H - 0.18, N(0.008, 0), kW);
        const crop = (s.colors.seed | 0) % 12; if (hi) { // (boards down its front, a kick, its name painted on)
          const y = yf + 0.04, q = Math.round(W / 0.16); for (let i = 1; i < q; i++) box('stand.gap', 'oak', x0 + (i * W) / q - 0.002, x0 + (i * W) / q + 0.002, y - 0.0012, y + 0.0024, 0.1, H - 0.32, 0, kW.map((v) => v * 0.45), sharp); box('stand.kick', 'powder', x0 + 0.01, x1 - 0.01, y - 0.004, y + 0.0005, 0.004, 0.09, 0, kDark, sharp); box('stand.trim', 'oak', x0 + 0.004, x1 - 0.004, y - 0.012, y + 0.0005, H - 0.345, H - 0.31, 0, kW.map((v) => v * 1.25), sharp);
          const zw = (H - 0.3) * 0.5 - 0.03, hw = W * 0.34; box('stand.sign', 'pine', -hw, hw, y - 0.012, y + 0.0005, zw - 0.045, zw + 0.165, 0, lin(0x2f5a3a), sharp); F.words(m, 'stand.text', 'gloss', ['FRESH PRODUCE', 'PICKED TODAY', 'FARM FRESH'][crop % 3], 0, zw, 0.12, y - 0.0164, y - 0.0116, lin(0xf4ecd4), { wide: hw * 1.86 });
        }
        const nc = Math.max(2, Math.floor(W / 0.5)), nr = 2, cw = (W - 0.04) / nc, rd = (D - 0.06) / nr;
        for (let r = 0; r < nr; r++) for (let i = 0; i < nc; i++) {
          const a = x0 + 0.02 + i * cw + 0.005, b = a + cw - 0.01, y0 = yf + 0.04 + r * rd + 0.005, y1 = y0 + rd - 0.01, z0 = H - 0.304 + r * 0.12 + (r ? 0.004 : 0), id = 'crate.' + (r * nc + i);
          if (hi) { // (a crate of slats on corner posts, heaped, its card in front)
            const kC = lin(0xc8a26a).map((v) => v * (0.9 + 0.2 * R())), t = 0.009; box(id, 'pine', a + 0.002, b - 0.002, y0 + 0.002, y1 - 0.002, z0, z0 + 0.012, 0, kC, sharp); for (const u of [a + t, b - t - 0.018]) for (const v of [y0 + t, y1 - t - 0.018]) box(id, 'pine', u, u + 0.018, v, v + 0.018, z0 + 0.0115, z0 + 0.136, 0, kC, sharp);
            for (const [e, f] of [[0.006, 0.066], [0.078, 0.138]]) { box(id, 'pine', a, b, y0, y0 + t + 0.0004, z0 + e, z0 + f, 0, kC, sharp); box(id, 'pine', a, b, y1 - t - 0.0004, y1, z0 + e, z0 + f, 0, kC, sharp); box(id, 'pine', a, a + t + 0.0004, y0 + t, y1 - t, z0 + e, z0 + f, 0, kC, sharp); box(id, 'pine', b - t - 0.0004, b, y0 + t, y1 - t, z0 + e, z0 + f, 0, kC, sharp); }
            const c = CROP[(crop + (r * nc + i) * 5) % CROP.length]; heap(T, id, c, a + 0.028, b - 0.028, y0 + 0.028, y1 - 0.028, z0 + 0.0115, R); price(T, m, id + '.card', (a + b) / 2, y0, z0 + 0.03, Math.min(0.17, b - a - 0.1), c[0], (1 + ((r * 5 + i * 3 + crop) % 5)) + '.' + ['49', '99', '79'][(r + i) % 3]); continue;
          }
          box(id, 'oak', a, b, y0, y1, z0, z0 + 0.14, N(0.006, 0), kW.map((v) => v * 1.1));
          const cr = CROP[(crop + (r * nc + i) * 5) % CROP.length]; box(id + '.fruit', 'food', a + 0.02, b - 0.02, y0 + 0.02, y1 - 0.02, z0 + 0.136, z0 + 0.11 + (cr[2] === 'banana' ? 0.056 : cr[2] === 'head' ? 0.076 : cr[3] * 1.72), 0, lin(cr[1][0]));
        }
        probes[0] = { name: 'height', x: 0, y: yb - 0.05, range: [MK.produce.h[0] - 0.2, MK.produce.h[1] + 0.05] };
        break;
      }
      case 'rawtile': case 'rawboards': case 'rawmarble':
      case 'rawbar': {
        // the raw bar: a counter (the kick, the carcass, its front panel to the customers), their
        // ledge along the front, the steel well behind it with its sloped bed of ice heaped with
        // shellfish in rows (oysters and clams on the half shell, shrimp, crab claws, lemons), the
        // shuckers' steel work top along the back with a board on it
        const zc = H - 0.04, yL = yf + 0.3, yW = yb - 0.22, kFront = lin(s.colors.front), kLedge = lin(s.colors.ledge);
        box('kick', 'powder', x0 + 0.04, x1 - 0.04, yf + 0.1, yb - 0.04, 0, 0.1, 0, kDark, sharp);
        box('carcass', 'powder', x0, x1, yf + 0.06, yb, 0.1, zc, N(0.004, 0), lin(0x2a2a2c));
        const look = s.kind, stone = look === 'rawtile' || look === 'rawmarble', a0 = x0 + 0.005, a1 = x1 - 0.005, y0 = yf + 0.04, y1 = yf + 0.06, z0 = 0.1, z1 = zc - 0.01;
        if (look === 'rawbar') box('front', 'oak', a0, a1, y0, y1, z0, z1, N(0.004, 0), kFront);
        else if (look === 'rawmarble') {
          // (slabs side by side, a brass rail for the feet on its brackets)
          const n = Math.max(1, Math.round(W / 0.9)), kB = lin(0xc09a50);
          for (let i = 0; i < (hi ? n : 1); i++) box('front.' + i, 'marble', a0 + ((a1 - a0) * i) / (hi ? n : 1) + 0.001, a0 + ((a1 - a0) * (i + 1)) / (hi ? n : 1) - 0.001, y0, y1, z0, z1, N(0.002, 0), lin(0xe4e0d8));
          rod('rail', 'brass', [x0 + 0.05, yf - 0.03, 0.2], [x1 - 0.05, yf - 0.03, 0.2], 0.019, kB, { n: N(12, 5) });
          for (let i = 0; i <= n; i++) box('rail.arm.' + i, 'brass', x0 + 0.08 + ((W - 0.16) * i) / n - 0.008, x0 + 0.08 + ((W - 0.16) * i) / n + 0.008, yf - 0.03, y0 + 0.002, 0.193, 0.207, 0, kB, sharp);
        } else if (look === 'rawboards') {
          // (upright boards, no two the same gray or blue; a rope swagged between posts)
          const n = hi ? Math.max(8, Math.round(W / 0.14)) : 1, base = kFront;
          for (let i = 0; i < n; i++) { const k = hi ? 0.82 + 0.34 * R() : 1; box('front.' + i, 'pine', a0 + ((a1 - a0) * i) / n + (hi ? 0.002 : 0), a0 + ((a1 - a0) * (i + 1)) / n - (hi ? 0.002 : 0), y0, y1, z0, z1, N(0.003, 0), base.map((v) => Math.min(1, v * k))); }
          const p = Math.max(2, Math.round(W / 0.9)); if (hi) for (let i = 0; i <= p; i++) { const u = x0 + 0.06 + ((W - 0.12) * i) / p; rod('peg.' + i, 'brass', [u, y0 + 0.006, zc - 0.09], [u, y0 - 0.032, zc - 0.09], 0.009, lin(0xb08a48), { n: 8 }); }
          if (hi) for (let i = 0; i < p; i++) { const u0 = x0 + 0.06 + ((W - 0.12) * i) / p, u1 = x0 + 0.06 + ((W - 0.12) * (i + 1)) / p, at = (t) => [u0 + (u1 - u0) * t, y0 - 0.014, zc - 0.09 - 0.12 * (1 - Math.pow(2 * t - 1, 2))]; for (let j = 0; j < 8; j++) rod(`rope.${i}.${j}`, 'fabric', at(j / 8), at((j + 1) / 8), 0.011, lin(0xc8b48a), { n: 8 }); }
        } else {
          // (glazed tile, half a tile over each row, on a board of grout)
          box('front', 'paper', a0, a1, y0 + 0.006, y1, z0, z1, 0, lin(0xd8d4cc), sharp);
          if (hi) { const th = (z1 - z0) / Math.round((z1 - z0) / 0.1), nr = Math.round((z1 - z0) / th), nw = Math.max(1, Math.round((a1 - a0) / 0.2)), tw = (a1 - a0) / nw; for (let r = 0; r < nr; r++) for (let i = 0; i <= nw; i++) { const u0 = Math.max(a0, a0 + (i - (r % 2) / 2) * tw), u1 = Math.min(a1, a0 + (i + 1 - (r % 2) / 2) * tw); if (u1 - u0 < 0.03) continue; const k = 0.88 + 0.2 * R(); box(`tile.${r}.${i}`, 'gloss', u0 + 0.0015, u1 - 0.0015, y0, y0 + 0.0065, z0 + r * th + 0.0015, z0 + (r + 1) * th - 0.0015, 0, kFront.map((v) => Math.min(1, v * k)), sharp); } }
          else box('tile', 'gloss', a0, a1, y0, y0 + 0.006, z0, z1, 0, kFront, sharp);
        }
        box('ledge', stone ? 'marble' : 'walnut', x0, x1, yf, yL, zc, H, N(0.006, 0), stone ? lin(0xeeeae2) : kLedge);
        box('well', 'stainless', x0 + 0.02, x1 - 0.02, yL, yW, zc, H, N(0.004, 0), kSteel);
        if (hi) box('well.lip', 'stainless', x0 + 0.02, x1 - 0.02, yL, yL + 0.02, H, H + 0.06, 0.004, kSteel);
        // (the ice rises toward the shuckers, so the customers see the bed)
        const iz = (y) => H + 0.072 + 0.05 * ((y - yL - 0.02) / (yW - yL - 0.03));
        T.tslab('ice', 'food', x0 + 0.04, x1 - 0.04, [0, yL + 0.02, H + 0.036], [0, yW - 0.01, H + 0.086], 0.08, lin(0xf0f4f8));
        box('work', 'stainless', x0, x1, yW, yb, zc, H - 0.01, N(0.004, 0), kSteel);
        box('board', 'plastic', x0 + 0.2, x0 + 0.65, yW + 0.03, yb - 0.03, H - 0.01, H + 0.008, N(0.003, 0), lin(0xf2f0ea));
        if (!hi) { T.tslab('shell', 'gloss', x0 + 0.08, x1 - 0.08, [0, yL + 0.05, H + 0.082], [0, yW - 0.04, H + 0.122], 0.02, lin(0x9a9488), { sharp: true }); break; }
        if (look !== 'rawtile') F.words(m, 'front.text', look === 'rawmarble' ? 'brass' : 'gloss', ['RAW BAR', 'OYSTERS', 'OYSTER BAR'][(s.colors.seed | 0) % 3], 0, zc - (look === 'rawboards' ? 0.42 : 0.36), 0.16, y0 - (look === 'rawboards' ? 0.0044 : 0.0036), y0 + 0.0004, lin(look === 'rawmarble' ? 0xb8904a : kFront[0] + kFront[1] + kFront[2] > 1.4 ? 0x1e2a3a : 0xf0ead8), { wide: W * 0.6 });
        if (look === 'rawbar') { const q = Math.max(2, Math.round(W / 0.7)); for (let i = 0; i < q; i++) F.rim((a, b, e, f) => box('front.rim', 'oak', a, b, y0 - 0.007, y0 + 0.0005, e, f, 0, kFront.map((v) => v * 1.5 + 0.01), sharp), a0 + 0.02 + (i * (a1 - a0 - 0.04)) / q + 0.02, a0 + 0.02 + ((i + 1) * (a1 - a0 - 0.04)) / q - 0.02, z0 + 0.06, zc - 0.44, 0.018); }
        const nr = Math.max(2, Math.floor((yW - yL - 0.03) / 0.082)), n = Math.max(6, Math.floor((W - 0.12) / 0.086)), KIND = ['oyster', 'clam', 'shrimp', 'oyster', 'claw', 'clam'], k0 = (s.colors.seed | 0) % 6, near = (v, k) => Math.abs(v * k - Math.floor(v * k) - 0.5) / k;
        chips(m, Math.round(W * 260), x0 + 0.055, x1 - 0.055, (x, t) => { const y = yL + 0.03 + (yW - yL - 0.05) * t; return [x, y, iz(y) + 0.003]; }, R, (c) => { const u = (c[0] - x0 - 0.06) / (W - 0.12), v = (c[1] - yL - 0.035) / (yW - yL - 0.06); return u > 0 && u < 1 && v > 0 && v < 1 && Math.hypot(near(u, n) * (W - 0.12), near(v, nr) * (yW - yL - 0.06)) > 0.05; }); // (only in the gaps)
        for (let r = 0; r < nr; r++) for (let i = 0; i < n; i++) {
          const y = yL + 0.035 + (yW - yL - 0.06) * ((r + 0.5) / nr), x = x0 + 0.06 + (W - 0.12) * ((i + 0.5) / n), z = iz(y), nm = 'shell.' + r + '.' + i;
          const what = i % 6 === 5 ? (r % 2 ? 'green' : 'lemon') : KIND[(k0 + Math.floor(i / 6)) % 6]; // (each kind its own stretch of the ice, lemons and parsley between)
          if (what === 'oyster' || what === 'clam') {
            const rr = what === 'oyster' ? 0.04 : 0.03;
            const tl = [(R() - 0.5) * 0.24, (R() - 0.5) * 0.24, 1]; lathe(nm, 'gloss', [x, y, z - 0.004], tl, [[0, rr * 0.5], [0.012, rr], [0.0165, rr * 0.97]], what === 'oyster' ? 7 : 10, lin(what === 'oyster' ? pick([0x5a564e, 0x6a665c, 0x4e4a44], R) : 0xb09a80));
            lathe(nm, 'gloss', [x, y, z + 0.0095], tl, [[0, rr * 0.88], [0.005, rr * 0.84]], what === 'oyster' ? 7 : 10, lin(0xf0ece2)); lathe(nm + '.meat', 'food', [x + 0.003, y, z + 0.0135], tl, [[0, rr * 0.6], [0.005, rr * 0.52], [0.008, rr * 0.2]], 8, lin(what === 'oyster' ? 0xb8ae98 : 0xe0a878));
          } else if (what === 'lemon') lathe(nm, 'food', [x, y, z - 0.004], [0.12, 0.06, 1], [[0, 0.028], [0.016, 0.028], [0.026, 0.012]], 10, lin(0xf0d040));
          else if (what === 'green') for (let j = 0; j < 4; j++) { const t = j * 1.57 + R(), u = x + 0.018 * Math.cos(t), v = y + 0.018 * Math.sin(t); lathe(nm, 'food', [u, v, z - 0.002], [Math.cos(t) * 0.5, Math.sin(t) * 0.5, 1], [[0, 0.004], [0.012, 0.014], [0.022, 0.009], [0.028, 0.002]], 6, lin(j % 2 ? 0x3a7a2a : 0x2c641f)); }
          else if (what === 'claw') { const a = 0.5 + (R() - 0.5) * 0.5, d = [Math.cos(a), Math.sin(a), 0.05], k = lin(0xc83c1c); lathe(nm, 'gloss', [x - d[0] * 0.035, y - d[1] * 0.035, z + 0.007], d, [[0, 0.006], [0.016, 0.0145], [0.036, 0.014], [0.058, 0.006], [0.07, 0.002]], 8, k); lathe(nm + '.tip', 'gloss', [x + d[0] * 0.02, y + d[1] * 0.02, z + 0.0085], d, [[0, 0.0075], [0.014, 0.003]], 6, kDark); }
          else { const a = R() * 6.28, k = lin(0xf08a6a), at = (t) => [x + 0.021 * Math.cos(a + t), y + 0.021 * Math.sin(a + t), z + 0.007]; for (let j = 0; j < 5; j++) rod(nm, 'food', at(j * 0.75), at((j + 1) * 0.75 + 0.06), 0.0095 - j * 0.0012, j % 2 ? k.map((v) => v * 1.12) : k, { n: 6 }); }
        }
        probes[0] = { name: 'height', x: 0, y: yf + 0.1, range: MK.rawbar.h };
        return { probes, mount: 'floor', surfaces: [{ rect: [x0 + 0.02, yf + 0.02, x1 - 0.02, yL - 0.02], z: H }], clearance: { front: 0.9, back: 0.9, side: 0 } };
      }
      default: {
        // a stainless stand with a sloped bed of ice, fish laid on it in rows, a front lip
        box('stand', 'stainless', x0, x1, yf, yb, 0, H - 0.2, N(0.008, 0), kSteel);
        tslab('ice', 'food', x0 + 0.03, x1 - 0.03, [0, yf + 0.04, H - 0.164], [0, yb - 0.04, H - 0.06], 0.08, lin(0xf0f4f8));
        // (the bed's ends and back, so it stands on something)
        for (const [x, j] of [[x0, 0], [x1 - 0.026, 1]]) m.as('stand.end.' + j, 'stainless', () => F.slab(m, { o: [x, 0, 0], u: [0, 1, 0], v: [0, 0, 1], w: [1, 0, 0] }, [[yf, H - 0.2005], [yb, H - 0.2005], [yb, H - 0.012], [yf, H - 0.116]], 0, 0.026, 0, kSteel, { nE: 1, nT: 1 }), { joint: true, sharp: true });
        box('stand.back', 'stainless', x0 + 0.0255, x1 - 0.0255, yb - 0.036, yb, H - 0.2005, H - 0.014, 0, kSteel, sharp);
        if (hi) {
          box('stand.lip', 'stainless', x0 + 0.0255, x1 - 0.0255, yf, yf + 0.03, H - 0.204, H - 0.12, 0.004, kSteel); const kB = lin(0x1f4f78); box('stand.band', 'gloss', x0 + 0.05, x1 - 0.05, yf - 0.004, yf + 0.0005, 0.34, 0.62, 0, kB, sharp); F.words(m, 'stand.text', 'gloss', ['FRESH FISH', 'FISH MARKET', 'CATCH OF THE DAY'][(s.colors.seed | 0) % 3], 0, 0.41, 0.14, yf - 0.0084, yf - 0.0036, lin(0xf4f2ea), { wide: W * 0.78 }); box('stand.kick', 'powder', x0 + 0.02, x1 - 0.02, yf - 0.0036, yf + 0.0005, 0.004, 0.1, 0, kDark, sharp);
          const len = Math.hypot(D - 0.08, 0.104), vy = (D - 0.08) / len, vz = 0.104 / len, P = (x, t, h) => [x, yf + 0.04 + (D - 0.08) * t - vz * h, H - 0.164 + 0.104 * t + 0.0405 / vy + vy * h], nn = [0, -vz, vy];
          const SP = [['SALMON', 0x8a9aa4, 0.05, 0.4], ['SNAPPER', 0xc8483a, 0.045, 0.32], ['SHRIMP', 0xe88a68, 0], ['MACKEREL', 0x3a6a86, 0.034, 0.32], ['COD', 0xa89a78, 0.046, 0.36], ['CLAMS', 0xc0a888, 0]];
          chips(m, Math.round(W * 90), x0 + 0.04, x1 - 0.04, (x, t) => P(x, 0.05 + 0.88 * t, -0.001), R, (c) => { const ns = Math.max(3, Math.round(W / 0.42)); return SP[(((s.colors.seed | 0) % 6) + Math.min(ns - 1, Math.max(0, Math.floor(((c[0] - x0 - 0.05) * ns) / (W - 0.1))))) % 6][2]; }); // (none under the shrimp and clams: they cover it)
          const ns = Math.max(3, Math.round(W / 0.42)), w = (W - 0.1) / ns, f0 = (s.colors.seed | 0) % 6;
          for (let q = 0; q < ns; q++) {
            const a = x0 + 0.05 + q * w, [text, kh, r, L] = SP[(f0 + q) % 6], nm = 'fish.' + q; price(T, m, nm + '.card', a + w / 2, yf, H - 0.196, Math.min(0.14, w * 0.5), text, (6 + ((q * 5 + f0) % 14)) + '.99', 0x1f4f78);
            if (q) for (let j = 0; j < 7; j++) lathe('green', 'food', P(a, 0.1 + j * 0.13, -0.003), [R() - 0.5, R() - 0.5, 1], [[0, 0.006], [0.014, 0.019], [0.026, 0.012], [0.032, 0.003]], 6, lin(j % 2 ? 0x3a7a2a : 0x2c641f));
            if (r) { const nc = Math.max(2, Math.floor((w - 0.04) / (r * 2.15))), nr = Math.max(1, Math.floor((len * 0.92) / (L + 0.02))); for (let e = 0; e < nr; e++) for (let i = 0; i < nc; i++) {
              const x = a + 0.02 + ((i + 0.5) * (w - 0.04)) / nc, t = (e + 0.5) / nr, b = 0.12 * (R() - 0.3), d = [b, -vy, -vz], k = lin(kh).map((v) => v * (0.88 + R() * 0.24)), k2 = k.map((v) => v * 0.6), c = P(x, t, r * 0.86), up = (u) => [c[0] + d[0] * u, c[1] + d[1] * u, c[2] + d[2] * u], fr = { o: up(0), u: d, v: [vy, b, 0], w: nn };
              lathe(nm, 'gloss', up(-L * 0.36), d, [[0, r * 0.2], [L * 0.16, r * 0.62], [L * 0.38, r], [L * 0.6, r * 0.96], [L * 0.76, r * 0.62], [L * 0.84, r * 0.14]], 10, k);
              F.motif(m, nm + '.fin', 'gloss', fr, [[[[-L * 0.33, 0], [-L * 0.5, r * 0.95], [-L * 0.45, 0]], 0], [[[-L * 0.33, 0], [-L * 0.45, 0], [-L * 0.5, -r * 0.95]], 0], [[[-L * 0.02, r * 0.8], [L * 0.2, r * 0.8], [L * 0.02, r * 1.3]], 0]], 1, k2, k2, -0.0019, 0.0019); lathe(nm + '.eye', 'gloss', [up(L * 0.37)[0], up(L * 0.37)[1] + nn[1] * r * 0.56, up(L * 0.37)[2] + nn[2] * r * 0.56], nn, [[0, 0.007], [0.005, 0.005]], 8, kDark);
            } } else { const clam = text === 'CLAMS', p = clam ? 0.058 : 0.05, nx = Math.floor((w - 0.05) / p), ny = Math.floor((len * 0.88) / p); for (let e = 0; e < ny; e++) for (let i = 0; i < nx; i++) { const x = a + 0.025 + ((i + 0.5 + (e % 2 ? 0.18 : -0.18)) * (w - 0.05)) / nx, t = 0.07 + (0.86 * (e + 0.5)) / ny, o = P(x, t, 0.004), g = R() * 6.28, k = lin(kh).map((v) => v * (0.85 + R() * 0.3)); if (clam) lathe(nm, 'gloss', P(x, t, -0.012), [R() * 0.5 - 0.25, R() * 0.5 - 0.25, 1], [[0, 0.012], [0.018, 0.029], [0.028, 0.02], [0.034, 0.006]], 9, k); else { const at = (u) => [o[0] + 0.02 * Math.cos(g + u), o[1] + 0.02 * Math.sin(g + u), o[2] + 0.004]; for (let j = 0; j < 4; j++) rod(nm, 'food', at(j * 0.95), at((j + 1) * 0.95 + 0.06), 0.0095 - j * 0.0014, j % 2 ? k.map((v) => v * 1.12) : k, { n: 5 }); } } }
          }
          break;
        }
        const nr = 3, n = Math.max(3, Math.floor((W - 0.1) / 0.16));
        for (let r = 0; r < nr; r++) for (let i = 0; i < n; i++) {
          if (!hi && i) continue;
          const t = (r + 0.5) / nr, y = yf + 0.04 + (D - 0.08) * t, z = H - 0.164 + 0.104 * t + 0.065, cx = x0 + 0.05 + (W - 0.1) * ((i + 0.5) / n), kF = lin(pick([0x8a9aa8, 0xc8a8a0, 0x6a7a8a, 0xd8c8b8], R));
          if (hi) lathe('fish.' + r + '.' + i, 'gloss', [cx, y - 0.13, z - 0.013], [0, 1, 0.12], [[0, 0.01], [0.05, 0.035], [0.14, 0.04], [0.22, 0.02], [0.26, 0.008]], 8, kF);
          else box('fish.' + r, 'gloss', x0 + 0.06, x1 - 0.06, y - 0.12, y + 0.12, z - 0.015, z + (Math.hypot(D - 0.08, 0.104) * 0.92 >= 0.68 ? 0.046 : 0.026), 0, kF);
        }
        break;
      }
    }
    return { probes, mount: 'floor', clearance: { front: 0.8, back: 0, side: 0 } };
  }

  // ---- live tanks --------------------------------------------------------------------------------
  const TK = { lobster: { w: [1.0, 1.6], d: [0.6, 0.75], h: [1.3, 1.5] }, fish: { w: [1.0, 1.6], d: [0.5, 0.6], h: [1.6, 1.9] }, stack: { w: [1.2, 1.8], d: [0.6, 0.7], h: [1.9, 2.1] } };
  F.family({
    id: 'livetank', name: 'Live tanks', kind: 'display',
    budget: (s) => ({ l0: 16000, l1: 400 }),
    slots: { kind: Object.keys(TK) },
    dims: { w: (s) => TK[s.kind].w, d: (s) => TK[s.kind].d, h: (s) => TK[s.kind].h },
    rules: () => [],
    styles: { seafood: { kind: ['lobster', 'stack', 'fish'] } },
    palette(s, r) { return { stand: pick([0x1a1a1c, 0xd8dadc, 0x3a3c40], r), seed: Math.floor(r() * 1e9) }; },
    details: () => ['stand', 'tank', 'water', 'sand', 'lid', 'animal'],
    build: (s, lod, m) => buildTank(s, lod, m),
  });

  // a lobster on the sand z, its head along a: the shell, five rings of tail and the fan, two claws
  // with their bands, legs, feelers
  function crawl(T, m, nm, cx, cy, z, a, k, kBand) {
    const { lathe, rod } = T, ca = Math.cos(a), sa = Math.sin(a), P = (u, v, h) => [cx + u * ca - v * sa, cy + u * sa + v * ca, z + h], d = [ca, sa, 0], k2 = k.map((v) => v * 1.5), rel = (v) => [ca * v[0] - sa * v[1], sa * v[0] + ca * v[1], 0];
    lathe(nm, 'gloss', P(-0.02, 0, 0.03), d, [[0, 0.02], [0.02, 0.0255], [0.055, 0.024], [0.085, 0.013], [0.1, 0.003]], 10, k);
    for (let i = 0; i < 5; i++) lathe(nm + '.tail', 'gloss', P(-0.034 - i * 0.017, 0, 0.026 - i * 0.003), d, [[0, 0.0205 - i * 0.002], [0.018, 0.0165 - i * 0.002]], 8, i % 2 ? k : k2);
    const fan = [-0.8, -0.4, 0, 0.4, 0.8].map((q) => { const c = Math.cos(q), t = Math.sin(q), e = (u, v) => [-(u * c - v * t), u * t + v * c]; return [[e(0, -0.004), e(0.036, -0.011), e(0.044, 0), e(0.036, 0.011), e(0, 0.004)], Math.round(q * 2.5) % 2 ? 1 : 0]; });
    F.motif(m, nm + '.fan', 'gloss', { o: P(-0.1, 0, 0.011), u: d, v: rel([0, 1]), w: [0, 0, 1] }, fan, 1, k, k2, -0.002, 0.002);
    for (const g of [-1, 1]) {
      const n = nm + '.claw.' + (g > 0 ? 1 : 0), w = P(0.09, g * 0.052, 0.02), dir = rel([Math.cos(g * 0.12), -Math.sin(g * 0.12)]);
      rod(n, 'gloss', P(0.045, g * 0.014, 0.024), P(0.062, g * 0.05, 0.021), 0.0055, k, { n: 6 }); rod(n, 'gloss', P(0.06, g * 0.05, 0.021), w, 0.007, k, { n: 6 });
      lathe(n, 'gloss', P(0.082, g * 0.052, 0.021), dir, [[0, 0.007], [0.018, 0.0175], [0.04, 0.0165], [0.066, 0.007], [0.074, 0.002]], 8, k2); lathe(n + '.band', 'rubber', P(0.123, g * 0.0475, 0.021), dir, [[0, 0.0182], [0.01, 0.016]], 8, kBand);
      for (let i = 0; i < 4; i++) { const u = 0.035 - i * 0.015, q = (1.5 - i) * 0.012; rod(nm + '.leg', 'gloss', P(u, g * 0.016, 0.022), P(u + q, g * 0.045, 0.026), 0.0022, k2, { n: 4 }); rod(nm + '.leg', 'gloss', P(u + q, g * 0.045, 0.026), P(u + q * 1.8, g * 0.062, 0.0015), 0.002, k, { n: 4 }); }
      rod(nm + '.feeler', 'gloss', P(0.07, g * 0.006, 0.035), P(0.15, g * 0.02, 0.075), 0.0018, k2, { n: 4 });
    }
  }

  // a fish hanging in the water, its nose toward g: the body, the tail, the fins, an eye each side
  function swim(T, m, nm, cx, cy, z, g, k) {
    const { lathe } = T, d = [g, 0, 0], k2 = k.map((v) => v * 0.6), fr = { o: [cx, cy, z], u: d, v: [0, 0, 1], w: [0, -g, 0] };
    lathe(nm, 'gloss', [cx - g * 0.09, cy, z], d, [[0, 0.01], [0.04, 0.026], [0.09, 0.036], [0.14, 0.031], [0.17, 0.018], [0.182, 0.005]], 10, k);
    F.motif(m, nm + '.fin', 'gloss', fr, [[[[-0.078, 0], [-0.13, 0.045], [-0.118, 0]], 0], [[[-0.078, 0], [-0.118, 0], [-0.13, -0.045]], 0], [[[-0.05, 0.02], [-0.045, 0.045], [0.02, 0.054], [0.05, 0.03]], 0], [[[-0.03, -0.022], [-0.03, -0.046], [0.02, -0.03]], 0]], 1, k2, k2, -0.002, 0.002);
    for (const e of [-1, 1]) lathe(nm + '.eye', 'gloss', [cx + g * 0.065, cy + e * 0.02, z + 0.008], [0, e, 0], [[0, 0.006], [0.007, 0.004]], 8, kDark);
  }

  function buildTank(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod } = T, R = F.rng((s.colors.seed | 0) + 19);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kS = lin(s.colors.stand), kWater = lin(0x8ac8d8);
    const tiers = s.kind === 'stack' ? 3 : 1, zs = s.kind === 'stack' ? 0.3 : 0.75, th = (H - zs - 0.05 * tiers) / tiers;
    box('stand', 'powder', x0, x1, yf, yb, 0, zs, N(0.008, 0), kS);
    if (hi) { // (the stand dressed: two framed panels with their catches, louvers for the chiller, what is alive on a board)
      const kP = lin(s.kind === 'fish' ? 0x1f5a78 : 0x9a2a22), tall = zs > 0.5, put = (n, mat, a, b, e, f, k, d = 0.004) => box(n, mat, a, b, yf - d, yf + 0.0005, e, f, 0, k, sharp), kL = kS.map((v) => v * 0.6 + 0.05);
      const wz = tall ? zs - 0.2 : 0.09, wh = tall ? 0.15 : 0.14; put('stand.board', 'gloss', x0 + 0.06, x1 - (tall ? 0.06 : 0.36), wz, wz + wh, kP); F.words(m, 'stand.text', 'gloss', s.kind === 'fish' ? 'LIVE FISH' : 'LIVE LOBSTER', tall ? 0 : -0.15, wz + wh * 0.24, wh * 0.52, yf - 0.0084, yf - 0.0036, lin(0xf6ecd0), { wide: W - (tall ? 0.24 : 0.52) });
      if (tall) for (const [a, b, q] of [[x0 + 0.06, -0.01, 0], [0.01, x1 - 0.06, 1]]) { F.rim((u, v, e, f) => put('stand.rim', 'powder', u, v, e, f, kL), a, b, 0.08, zs - 0.24, 0.018); put('stand.catch', 'chrome', q ? a + 0.035 : b - 0.05, q ? a + 0.05 : b - 0.035, 0.26, 0.38, kSteel, 0.012); }
      for (let i = 0; i < 6; i++) put('stand.louver', 'iron', tall ? 0.09 : x1 - 0.3, x1 - (tall ? 0.12 : 0.06), (tall ? 0.12 : 0.09) + i * 0.022, (tall ? 0.13 : 0.1) + i * 0.022, kL);
    }
    for (let t = 0; t < tiers; t++) {
      const z0 = zs + t * (th + 0.05), z1 = z0 + th, tg = tiers > 1 ? '.' + t : '';
      // the glass box (its own open shell), the water inside to 3 cm below the rim, sand on the floor
      box('tank' + tg, 'glass', x0 + 0.01, x1 - 0.01, yf + 0.01, yb - 0.01, z0 - 0.004, z1, 0, kGlass, pane);
      box('water' + tg, 'glass', x0 + 0.02, x1 - 0.02, yf + 0.02, yb - 0.02, z0 + 0.03, z1 - 0.03, 0, kWater, pane);
      box('sand' + tg, 'terrazzo', x0 + 0.02, x1 - 0.02, yf + 0.02, yb - 0.02, z0 - 0.002, z0 + 0.03, 0, lin(0xd8c8a0), sharp);
      box('lid' + tg, 'powder', x0, x1, yf, yb, z1, z1 + 0.05, N(0.006, 0), kS);
      if (t < tiers - 1) for (const [x, y, j] of [[x0 + 0.035, yf + 0.035, 0], [x1, yf + 0.035, 1], [x1, yb, 2], [x0 + 0.035, yb, 3]]) box('stand.post' + tg + '.' + j, 'powder', x - 0.035, x - 0.005, y - 0.035, y - 0.005, z0 - 0.004, z1 + 0.004, 0, kS, sharp);
      // the animals: lobsters on the sand, or fish in the water
      const n = N(s.kind === 'fish' ? 5 : 4, 1);
      for (let i = 0; i < n; i++) {
        const cx = x0 + 0.15 + (W - 0.3) * ((i + 0.5) / n), cy = yf + 0.15 + (D - 0.3) * (i % 2 ? 0.85 : 0.15) + R() * 0.02;
        if (hi) { const nm = 'animal' + tg + '.' + i; if (s.kind === 'fish') { const zf = z0 + 0.09 + (th - 0.22) * ((i * 0.37 + 0.1 + R() * 0.15) % 1), kW = lin([0x4a8a42, 0x6a9a3c][i % 2]); swim(T, m, nm, cx, cy, zf, i % 2 ? 1 : -1, lin(pick([0xd8a03a, 0x8a9aa8, 0xc84a3a, 0xa8b0a0], R))); /* (the weed it hides in: blades that wave up from one root in the sand and on past it) */ const zr = z0 + 0.028, zt = z1 - 0.05, g = i % 2 ? 1 : -1; m.as('weed' + tg + '.' + i, 'felt', () => { for (const [u, h, b, y] of [[0, 0.09, 0.012, 0.0365], [-0.05, 0.03, -0.018, 0.046], [0.045, 0.14, 0.02, 0.05], [0.085, -0.04, 0.022, 0.041]]) { const e = Math.min(zt, Math.max(zr + 0.08, zf + h)), at = (q, x) => [cx + g * x, cy + y, zr + (e - zr) * q], t = Math.min(0.9, (zf - zr) / (e - zr)); K.sweepPath(m, [at(0, u * 0.2), at(t * 0.35, u * 0.5 + b), at(t * 0.7, u * 0.8 - b), at(t, u), at((1 + t) / 2, u + b), at(1, u + b * 2.6)], [[-0.0075, -0.0018], [0.0075, -0.0018], [0.0075, 0.0018], [-0.0075, 0.0018]], kW, [1, 0, 0], { smooth: false }); } }, { joint: true }); } else crawl(T, m, nm, cx, cy, z0 + 0.03, (i % 2 ? 1 : -1) * (0.1 + R() * 0.4) + (R() < 0.5 ? Math.PI : 0), lin(pick([0x5a2a1a, 0x4a3218, 0x6e2e18, 0x3c3a26, 0x2c3a4c], R)), lin(pick([0xe8b820, 0x2a6ac0, 0xd04a30], R))); }
        else if (s.kind === 'fish') lathe('animal' + tg + '.' + i, 'gloss', [cx - 0.12, cy, z0 + 0.072], [1, 0, 0], [[0, 0.01], [0.04, 0.04], [0.14, 0.05], [0.22, 0.02], [0.24, 0.005]], 8, lin(pick([0xd8a03a, 0x8a9aa8, 0xc84a3a], R)));
        else {
          const kL = lin(0x3a2a1e);
          lathe('animal' + tg + '.' + i, 'gloss', [cx - 0.1, cy, z0 + 0.055], [1, 0.1, 0], [[0, 0.012], [0.05, 0.03], [0.14, 0.035], [0.2, 0.02]], N(8, 4), kL);
        }
      }
      if (hi) { // (the air stone in a back corner and its bubbles going up, the pipe that brings the cold water)
        const bx = x1 - 0.09, by = yb - 0.08, top = z1 - 0.05; lathe('air' + tg, 'stone', [bx, by, z0 + 0.029], [0, 0, 1], [[0, 0.018], [0.02, 0.016]], 10, lin(0x5a6a78)); for (let i = 0, z = z0 + 0.075; z < top; z += 0.034 + R() * 0.02, i++) { const r = 0.0036 + R() * 0.004; lathe('air' + tg, 'glass', [bx + (R() - 0.5) * 0.03, by + (R() - 0.5) * 0.03, z - r], [0, 0, 1], [[0, r * 0.4], [r, r], [r * 2, r * 0.4]], 6, lin(0xf0fafc)); }
        rod('pipe' + tg, 'plastic', [x0 + 0.06, yb - 0.05, z0 + 0.06], [x0 + 0.06, yb - 0.05, z1 + 0.004], 0.009, lin(0xe8e8e4), { n: 8 });
      }
    }
    return { probes: [{ name: 'height', size: 'h', value: H, range: TK[s.kind].h }], mount: 'floor', clearance: { front: 0.8, back: 0, side: 0 } };
  }

  // ---- dim sum carts -----------------------------------------------------------------------------
  const DK = { steamer: { w: [0.9, 1.1], d: [0.55, 0.65], h: [0.95, 1.05] }, plates: { w: [0.9, 1.1], d: [0.55, 0.65], h: [0.95, 1.05] } };
  F.family({
    id: 'dimsum', name: 'Dim sum carts', kind: 'cart',
    budget: (s) => ({ l0: 9000, l1: 400 }),
    slots: { kind: Object.keys(DK) },
    dims: { w: (s) => DK[s.kind].w, d: (s) => DK[s.kind].d, h: (s) => DK[s.kind].h },
    rules: () => [],
    styles: { dimsum: { kind: ['steamer', 'plates'] } },
    palette(s, r) { return { seed: Math.floor(r() * 1e9) }; },
    details: (s) => ['body', 'handle', 'wheel', s.kind === 'steamer' ? 'steamer' : 'plate'],
    build: (s, lod, m) => buildCart(s, lod, m),
  });

  function buildCart(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod } = T, R = F.rng((s.colors.seed | 0) + 23);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const zt = H - 0.2, wr = 0.05;
    // casters at the corners, the stainless body, a push handle at the +x end
    for (const [x, y, j] of [[x0 + 0.08, yf + 0.08, 0], [x1 - 0.16, yf + 0.08, 1], [x1 - 0.16, yb - 0.08, 2], [x0 + 0.08, yb - 0.08, 3]]) {
      if (hi) lathe('wheel.' + j, 'rubber', [x - 0.02, y, wr], [1, 0, 0], [[0, wr], [0.04, wr]], 12, kDark);
      else box('wheel.' + j, 'rubber', x - 0.02, x + 0.02, y - wr, y + wr, 0, 2 * wr, 0, kDark);
      box('wheel.' + j + '.fork', 'stainless', x - 0.028, x + 0.028, y - 0.02, y + 0.02, hi ? wr - 0.004 : 2 * wr - 0.004, 0.16, 0, kSteel, sharp);
    }
    box('body', 'stainless', x0, x1 - 0.08, yf, yb, 0.155, zt, N(0.01, 0), kSteel);
    if (hi) { // (two sliding doors a side with their grips and vents, a guard rail round the top, its name on a red plate, the burner's knob)
      const kR = kSteel.map((v) => v * 0.72), xe = x1 - 0.08, xm = (x0 + xe) / 2, zd = zt - 0.17, w = xe - x0;
      for (const g of [-1, 1]) { const y = g < 0 ? yf : yb, put = (n, mat, a, b, e, f, k, d = 0.004) => box(n, mat, a, b, g < 0 ? y - d : y - 0.0005, g < 0 ? y + 0.0005 : y + d, e, f, 0, k, sharp);
        for (const [a, b, q] of [[x0 + 0.03, xm - 0.006, 0], [xm + 0.006, xe - 0.03, 1]]) { F.rim((u, v, e, f) => put('door.rim', 'stainless', u, v, e, f, kR), a, b, 0.2, zd, 0.016); put('door.grip', 'chrome', q ? a + 0.03 : b - 0.044, q ? a + 0.044 : b - 0.03, 0.3 + (zd - 0.3) * 0.35, 0.3 + (zd - 0.3) * 0.75, kSteel, 0.012); for (let i = 0; i < 4; i++) put('door.vent', 'iron', a + 0.05, b - 0.08, 0.23 + i * 0.02, 0.238 + i * 0.02, kDark); }
        put('plate.name', 'gloss', xm - w * 0.24, xm + w * 0.24, zt - 0.14, zt - 0.05, lin(0xb0261e)); F.words(m, 'plate.text', 'gloss', 'DIM SUM', xm, zt - 0.123, 0.056, g < 0 ? y - 0.0084 : y + 0.0036, g < 0 ? y - 0.0036 : y + 0.0084, lin(0xf4d880), { wide: w * 0.42, back: g > 0 }); }
      for (const y of [yf + 0.012, yb - 0.012]) { rod('rail', 'chrome', [x0 + 0.012, y, zt + 0.05], [xe - 0.012, y, zt + 0.05], 0.006, kSteel, { n: 8 }); for (const x of [x0 + 0.012, xm, xe - 0.012]) rod('rail', 'chrome', [x, y, zt - 0.002], [x, y, zt + 0.05], 0.005, kSteel, { n: 6 }); }
      rod('rail', 'chrome', [x0 + 0.012, yf + 0.012, zt + 0.05], [x0 + 0.012, yb - 0.012, zt + 0.05], 0.006, kSteel, { n: 8 }); lathe('knob', 'plastic', [xe - 0.07, yf + 0.0005, zt - 0.095], [0, -1, 0], [[0, 0.022], [0.016, 0.018]], 12, kDark);
    }
    for (const [y, j] of [[yf + 0.08, 0], [yb - 0.08, 1]]) rod('handle.' + j, 'chrome', [x1 - 0.084, y, zt - 0.1], [x1 - 0.01, y, zt + 0.12], 0.012, kSteel, { n: N(8, 4) });
    rod('handle', 'chrome', [x1 - 0.01, yf + 0.06, zt + 0.12], [x1 - 0.01, yb - 0.06, zt + 0.12], 0.014, kSteel, { n: N(8, 4) });
    if (s.kind === 'steamer') {
      // stacks of bamboo steamers on the top, each a few baskets and a lid
      const nx = Math.max(3, Math.floor((W - 0.12) / 0.2)), ny = 2;
      const ns = Array.from({ length: nx * ny }, () => 1 + Math.floor(R() * 3)), top = Math.max(...ns) * 0.05 + 0.03;
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        if (!hi && (i || j)) continue;
        const cx = x0 + 0.05 + (W - 0.18) * ((i + 0.5) / nx), cy = yf + 0.04 + (D - 0.08) * ((j + 0.5) / ny), n = ns[i * ny + j];
        const r = hi ? 0.085 : 0;
        if (hi) lathe('steamer.' + i + '.' + j, 'rattan', [cx, cy, zt - 0.002], [0, 0, 1], [[0, r], [n * 0.05, r], [n * 0.05 + 0.02, r * 0.85], [n * 0.05 + 0.03, 0.02]], 14, lin(0xd8b880));
        else box('steamer', 'rattan', x0 + 0.04, x1 - 0.12, yf + 0.04, yb - 0.04, zt - 0.002, zt + top - 0.002, 0, lin(0xd8b880));
      }
    } else {
      // plates of food on the top
      const nx = Math.max(3, Math.floor((W - 0.12) / 0.22));
      for (let i = 0; i < nx; i++) for (let j = 0; j < 2; j++) {
        if (!hi && (i || j)) continue;
        const cx = x0 + 0.05 + (W - 0.18) * ((i + 0.5) / nx), cy = yf + 0.04 + (D - 0.08) * ((j + 0.5) / 2);
        if (hi) { lathe('plate.' + i + '.' + j, 'gloss', [cx, cy, zt - 0.002], [0, 0, 1], [[0, 0.06], [0.01, 0.09], [0.018, 0.095]], 14, lin(0xf4f2ea)); lathe('plate.' + i + '.' + j + '.food', 'food', [cx, cy, zt + 0.008], [0, 0, 1], dome(0.04), 8, lin(pick([0xe8c890, 0xd87a3a, 0xf0e8d0, 0x8ab83a], R))); }
        else box('plate', 'gloss', x0 + 0.04, x1 - 0.12, yf + 0.04, yb - 0.04, zt - 0.002, zt + 0.04, 0, lin(0xf4f2ea));
      }
    }
    return { probes: [{ name: 'height', size: 'h', value: H, range: DK[s.kind].h }], mount: 'floor', clearance: { front: 0.4, back: 0, side: 0.6 } };
  }

  // ---- brewing -----------------------------------------------------------------------------------
  const BK = { fermenter: { w: [0.9, 1.3], d: [0.9, 1.3], h: [2.4, 3.2] }, row: { w: [3.0, 5.0], d: [1.2, 1.4], h: [2.6, 3.2] }, brewhouse: { w: [2.6, 3.6], d: [1.3, 1.6], h: [2.2, 2.8] } };
  F.family({
    id: 'brewing', name: 'Brewing tanks', kind: 'equipment',
    budget: (s) => ({ l0: { fermenter: 11000, row: 44000, brewhouse: 16000 }[s.kind], l1: { fermenter: 300, row: 900, brewhouse: 600 }[s.kind] }),
    slots: { kind: Object.keys(BK) },
    dims: { w: (s) => BK[s.kind].w, d: (s) => (s.kind === 'fermenter' ? [s.w, s.w] : BK[s.kind].d), h: (s) => BK[s.kind].h },
    rules: () => [],
    styles: { brewpub: { kind: ['fermenter', 'row', 'brewhouse'] } },
    palette(s, r) { return { seed: Math.floor(r() * 1e9) }; },
    details: (s) => (s.kind === 'brewhouse' ? ['platform', 'vessel', 'vessel.leg', 'pipe'] : ['vessel', 'vessel.leg', 'vessel.valve']),
    build: (s, lod, m) => buildBrew(s, lod, m),
  });

  function buildBrew(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod } = T;
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    // what a tank's side has: bands round it, a dial, a gauge glass up its side, a plate with its number
    const PI2 = Math.PI * 2, kDk = lin(0x26282c), fit = (id, cx, cy, r, z0, z1, zm, plain) => {
      const on = (a, d) => [cx + Math.sin(a) * (r + d), cy - Math.cos(a) * (r + d)], dir = (a) => [Math.sin(a), -Math.cos(a), 0];
      for (const f of [0.03, 0.5, 0.97]) { const z = f < 0.1 ? z0 + 0.19 : z0 + (z1 - z0) * f; if (f < 0.9 && Math.abs(z - zm) < 0.24) continue; /* (the low one clear of the legs' tops) */ lathe(id, 'stainless', [cx, cy, z - 0.014], [0, 0, 1], [[0, r + 0.001], [0.004, r + 0.0055], [0.024, r + 0.0055], [0.028, r + 0.001]], 48, kSteel); }
      { const a = 0.62, [x, y] = on(a, -0.008), z = Math.min(z1 - 0.12, zm + 0.12), p = (d) => on(a, d); lathe(id + '.dial', 'chrome', [x, y, z], dir(a), [[0, 0.013], [0.04, 0.013], [0.041, 0.05], [0.062, 0.05]], 20, kSteel); lathe(id + '.dial', 'paper', [...p(0.05), z], dir(a), [[0, 0.043], [0.0065, 0.043]], 18, lin(0xf4f2ea)); const q = p(0.0588), t = [Math.cos(a), Math.sin(a)]; rod(id + '.dial', 'powder', [q[0] - t[0] * 0.006, q[1] - t[1] * 0.006, z - 0.006], [q[0] + t[0] * 0.024, q[1] + t[1] * 0.024, z + 0.024], 0.0024, lin(0xc0281e), { n: 5 }); }
      if (!plain) { const a = -0.66, za = z0 + (z1 - z0) * 0.16, zb2 = z0 + (z1 - z0) * 0.86, g = on(a, 0.045), n = on(a, -0.008); for (const z of [za, zb2]) { rod(id + '.sight', 'chrome', [...n, z], [...on(a, 0.06), z], 0.011, kSteel, { n: 8 }); lathe(id + '.sight', 'chrome', [...g, z - 0.018], [0, 0, 1], [[0, 0.016], [0.036, 0.016]], 10, kSteel); } rod(id + '.sight', 'gloss', [...g, za + 0.016], [...g, za + (zb2 - za) * 0.62], 0.0085, lin(0xb8742a), { n: 8 }); rod(id + '.sight', 'gloss', [...g, za + (zb2 - za) * 0.62], [...g, zb2 - 0.016], 0.0085, lin(0xe4ecec), { n: 8 }); }
    };
    // a conical fermenter: legs, the cone, the cylinder, a domed top, a manway and a valve
    const tank = (id, cx, cy, r, zb, top, cone) => {
      const zc = zb + cone;
      for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; const lr = hi ? r + 0.012 : r * 0.8; rod(id + '.leg.' + i, 'stainless', [cx + Math.cos(a) * lr, cy + Math.sin(a) * lr, hi ? 0.012 : 0], [cx + Math.cos(a) * lr, cy + Math.sin(a) * lr, hi ? zc + 0.15 : zb + 0.004], 0.03, kSteel, { n: N(12, 6) }); }
      lathe(id, 'stainless', [cx, cy, zb], [0, 0, 1], [[0, 0.05], [cone * 0.5, r * 0.52], [cone, r], [cone + 0.04, r], [top - zb - r * 0.3, r], [top - zb - r * 0.2, r * 0.97], [top - zb - r * 0.12, r * 0.88], [top - zb - r * 0.05, r * 0.6], [top - zb, 0.08]], N(48, 16), kSteel);
      lathe(id + '.manway', 'stainless', [cx, cy - r + 0.01, zc + 0.35], [0, -1, 0], hi ? [[0, 0.16], [0.05, 0.16], [0.06, 0.12]] : [[0, 0.16], [0.05, 0.16], [0.095, 0.07]], N(16, 8), kSteel);
      if (hi) {
        rod(id + '.valve', 'stainless', [cx, cy, zb + 0.004], [cx, cy, zb - 0.12], 0.03, kSteel, { n: 8 });
        lathe(id + '.valve.handle', 'plastic', [cx, cy - 0.03, zb - 0.1], [0, -1, 0], [[0, 0.02], [0.08, 0.02]], 8, lin(0xd82a2a));
        fit(id, cx, cy, r, zc, top - r * 0.3, zc + 0.35, true);
        // (its number and what is in it; the box that keeps it cold; the pipe its gas leaves by, down into a bucket of water)
        const j = +(id.split('.')[1] || 0), sd = ((s.colors.seed | 0) >>> 0) + j, zp = zc + (top - r * 0.3 - zc) * 0.8, fy = cy - r - 0.02, dk = kDk, at = (a, R, z) => [cx + Math.sin(a) * R, cy - Math.cos(a) * R, z];
        box(id + '.plate', 'powder', cx - 0.17, cx + 0.17, fy, cy - r + 0.004, zp - 0.12, zp + 0.12, 0.003, dk); F.words(m, id + '.plate', 'paper', String(j + 1), cx, zp - 0.005, 0.1, fy - 0.0042, fy + 0.0004, lin(0xf4f2ea));
        F.words(m, id + '.plate', 'paper', ['PALE ALE', 'STOUT', 'PILSNER', 'WHEAT', 'AMBER', 'LAGER'][sd % 6], cx, zp - 0.085, 0.05, fy - 0.0042, fy + 0.0004, lin(0xf0c860), { wide: 0.3 });
        { const x = cx + r * 0.33, yk = cy - Math.sqrt(r * r - (r * 0.33 - 0.07) ** 2) + 0.012, y = yk - 0.03, z = zc + (top - r * 0.3 - zc) * 0.5 + 0.02; box(id + '.control', 'plastic', x - 0.07, x + 0.07, y - 0.05, yk, z, z + 0.17, 0.006, lin(0xd8dadc)); box(id + '.control', 'lamp', x - 0.052, x + 0.052, y - 0.0535, y - 0.0495, z + 0.095, z + 0.15, 0, lin(0x2a0c0c), sharp); F.words(m, id + '.control', 'lamp', String(34 + (sd * 7) % 33), x, z + 0.105, 0.034, y - 0.0572, y - 0.0525, lin(0xff5a3a)); for (let i = 0; i < 3; i++) lathe(id + '.control', 'plastic', [x - 0.036 + i * 0.036, y - 0.0495, z + 0.045], [0, -1, 0], [[0, 0.012], [0.008, 0.011]], 10, lin([0x2f9a4a, 0x3a3e44, 0xc8302a][i])); }
        { const a = -0.55, R = r + 0.036, P = [at(a, r * 0.52, top - 0.021), at(a, r * 0.72, top - 0.016), at(a, r * 0.88, top - 0.022), at(a, r + 0.012, top - 0.055), at(a, R, top - 0.13), at(a, R, zc - 0.02), at(a, R, zc - 0.2), at(-0.4, r * 0.62, 0.46), at(-0.4, r * 0.62, 0.12)]; T.m2 = 0; m.as(id + '.gas', 'stainless', () => K.sweepPath(m, P, Array.from({ length: 8 }, (_, i) => [Math.cos(i * PI2 / 8) * 0.014, Math.sin(i * PI2 / 8) * 0.014]), kSteel, [Math.cos(a), Math.sin(a), 0]), { joint: true });
          for (const f of [0.2, 0.85]) { const z = zc + (top - r * 0.3 - zc) * f; rod(id + '.gas.clip', 'chrome', at(a, r - 0.006, z), at(a, R + 0.017, z), 0.009, kSteel, { n: 8 }); lathe(id + '.gas.clip', 'chrome', at(a, R, z - 0.012), [0, 0, 1], [[0, 0.02], [0.024, 0.02]], 12, kSteel); }
          const [bx, by] = at(-0.4, r * 0.62, 0); lathe(id + '.bucket', 'plastic', [bx, by, 0], [0, 0, 1], [[0, 0.085], [0.006, 0.09], [0.235, 0.105], [0.24, 0.112], [0.258, 0.112], [0.258, 0.1], [0.2, 0.098]], 22, lin([0xf0f0ec, 0x3a6ab0, 0xe0b430][sd % 3]), { as: { solid: false } }); lathe(id + '.bucket.water', 'gloss', [bx, by, 0.18], [0, 0, 1], [[0, 0.099], [0.012, 0.099]], 20, lin(0x9ab4bc), { as: { solid: false } }); }
        // (the cold line in and out, each with its tap; a small tap to taste from; feet)
        for (const [q, z] of [[0, zc + 0.24], [1, zc + (top - r * 0.3 - zc) * 0.9]]) { rod(id + '.cold', 'rubber', at(1.0, r - 0.006, z), at(1.0, r + 0.05, z), 0.019, dk, { n: 10 }); lathe(id + '.cold.tap', 'plastic', at(1.0, r + 0.049, z), [Math.sin(1.0), -Math.cos(1.0), 0], [[0, 0.026], [0.014, 0.026]], 12, lin(q ? 0xc8382c : 0x2f6aa8)); }
        { const z = zc + 0.62, p = at(-0.24, r - 0.006, z), q = at(-0.24, r + 0.055, z); rod(id + '.tap', 'chrome', p, q, 0.01, kSteel, { n: 10 }); rod(id + '.tap', 'chrome', [q[0], q[1] + 0.008, z + 0.002], [q[0], q[1] + 0.008, z - 0.05], 0.008, kSteel, { n: 8 }); box(id + '.tap', 'plastic', q[0] - 0.007, q[0] + 0.007, q[1] + 0.002, q[1] + 0.014, z + 0.006, z + 0.06, 0.002, lin(0x26282c)); }
        for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; lathe(id + '.foot', 'stainless', [cx + Math.cos(a) * (r + 0.012), cy + Math.sin(a) * (r + 0.012), 0], [0, 0, 1], [[0, 0.046], [0.008, 0.046], [0.0125, 0.038]], 14, kSteel); }
        lathe(id + '.manway', 'chrome', [cx, cy - r - 0.049, zc + 0.35], [0, -1, 0], [[0, 0.018], [0.045, 0.018], [0.05, 0.012]], 10, kSteel); for (let i = 0; i < 4; i++) { const a = i * PI2 / 4 + 0.4; rod(id + '.manway', 'chrome', [cx, cy - r - 0.085, zc + 0.35], [cx + Math.cos(a) * 0.075, cy - r - 0.085, zc + 0.35 + Math.sin(a) * 0.075], 0.006, kSteel, { n: 6 }); }
      } else rod(id + '.valve', 'stainless', [cx, cy, zb + 0.004], [cx, cy, zb - 0.12], 0.03, kSteel, { n: 4 });
    };
    if (s.kind === 'fermenter') tank('vessel', 0, 0, W / 2 - 0.02, 0.45, H, 0.5);
    else if (s.kind === 'row') {
      const n = Math.max(2, Math.floor(W / 1.1)), r = Math.min(0.5, W / n / 2 - 0.05, D / 2 - 0.05);
      for (let i = 0; i < n; i++) tank(i ? 'vessel.' + i : 'vessel', x0 + W * ((i + 0.5) / n), 0, r, 0.45, H, 0.5);
      // (the cold water goes along the back of them all, out and home again)
      const xe = W * (0.5 - 0.5 / n) + 0.12; for (const [i, z] of [[0, 1.5], [1, 1.62]]) { rod('coldline.' + i, 'rubber', [-xe, r + N(0.024, 0.012), z], [xe, r + N(0.024, 0.012), z], 0.02, kDk, { n: N(10, 4) }); for (let j = 0; j < n; j++) { const x = x0 + W * ((j + 0.5) / n); if (hi) lathe('coldline.' + i, 'stainless', [x - 0.02, r + 0.024, z], [1, 0, 0], [[0, 0.0235], [0.04, 0.0235]], 10, kSteel); } }
    } else {
      // the brewhouse: a platform with two vessels on it and the pipe between them
      const pz = 0.4;
      box('platform', 'stainless', x0, x1, yf, yb, 0, pz, N(0.01, 0), lin(0x8a8c90));
      const r = Math.min(0.6, W / 4 - 0.05, D / 2 - 0.12); // (room in front for the pump, on the platform)
      for (const [cx, j] of [[x0 + W / 4, 0], [x1 - W / 4, 1]]) {
        const id = j ? 'vessel.1' : 'vessel';
        for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; const lr = hi ? r + 0.012 : r * 0.7; rod(id + '.leg.' + i, 'stainless', [cx + Math.cos(a) * lr, Math.sin(a) * lr, pz - 0.004], [cx + Math.cos(a) * lr, Math.sin(a) * lr, hi ? pz + 0.35 : pz + 0.204], 0.03, kSteel, { n: N(12, 6) }); }
        lathe(id, 'stainless', [cx, 0, pz + 0.2], [0, 0, 1], [[0, r * 0.8], [0.05, r * 0.96], [0.1, r], [H - pz - 0.2 - r * 0.4, r], [H - pz - 0.2 - r * 0.3, r * 0.94], [H - pz - 0.2 - r * 0.15, r * 0.75], [H - pz - 0.25, r * 0.5], [H - pz - 0.2, 0.1]], N(48, 16), j ? lin(0xc89a5a) : kSteel);
      }
      if (hi) {
        const cz = pz + 0.2, zt = H - r * 0.4, zm = cz + (zt - cz) * 0.62, xs = [x0 + W / 4, x1 - W / 4];
        xs.forEach((cx, j) => { const id = j ? 'vessel.1' : 'vessel', kV = j ? lin(0xc89a5a) : kSteel; fit(id, cx, 0, r, cz + 0.1, zt, zm);
          // (its door: a rim, a lid, a wheel to screw it down, a hinge; an outlet and its valve low in front)
          lathe(id, 'stainless', [cx, -r + 0.03, zm], [0, -1, 0], [[0, 0.17], [0.05, 0.17], [0.0505, 0.185], [0.064, 0.185], [0.066, 0.165], [0.078, 0.12], [0.082, 0.02]], 28, kSteel); lathe(id, 'chrome', [cx, -r - 0.05, zm], [0, -1, 0], [[0, 0.016], [0.03, 0.016]], 10, kSteel); for (let i = 0; i < 4; i++) { const a = (i * PI2) / 4 + 0.5; rod(id, 'chrome', [cx, -r - 0.072, zm], [cx + Math.cos(a) * 0.09, -r - 0.072, zm + Math.sin(a) * 0.09], 0.007, kSteel, { n: 6 }); } box(id, 'stainless', cx - 0.225, cx - 0.17, -r - 0.034, -r + 0.075, zm - 0.03, zm + 0.03, 0.004, kSteel);
          rod(id, 'stainless', [cx, -r + 0.05, cz + 0.12], [cx, -r - 0.06, cz + 0.12], 0.026, kSteel, { n: 12 }); rod(id, 'stainless', [cx, -r - 0.045, cz + 0.13], [cx, -r - 0.045, pz + 0.062], 0.022, kSteel, { n: 12 }); box(id + '.valve.handle', 'plastic', cx + 0.02, cx + 0.12, -r - 0.055, -r - 0.035, cz + 0.112, cz + 0.128, 0.004, lin(j ? 0x2f6aa8 : 0xc8382c)); void kV; });
        // (the pipe the two outlets drain to, a pump in the middle of it, a board of switches over it)
        const yp = -r - 0.045; for (const [a, b] of [[xs[0], -0.112], [0.072, xs[1]]]) rod('pipe', 'stainless', [a, yp, pz + 0.052], [b, yp, pz + 0.052], 0.024, kSteel, { n: 12 }); lathe('pipe.pump', 'powder', [-0.12, yp, pz + 0.075], [1, 0, 0], [[0, 0.055], [0.01, 0.07], [0.15, 0.07], [0.16, 0.05], [0.2, 0.05]], 18, lin(0x2f5f9a)); box('pipe.pump', 'powder', -0.1, 0.05, yp - 0.05, yp + 0.05, pz - 0.0005, pz + 0.02, 0.003, kDk);
        const yb2 = -r * 0.85, bw = Math.min(0.17, (xs[1] - xs[0]) / 2 - r * 0.62 - 0.015); /* (in front, where the round tanks leave room) */ if (bw > 0.07) { rod('panel.post', 'stainless', [0, yb2, pz - 0.003], [0, yb2, pz + 0.96], 0.022, kSteel, { n: 10 }); const f = yb2 - 0.07; box('panel', 'stainless', -bw, bw, f, yb2 + 0.02, pz + 0.95, pz + 1.36, 0.006, kSteel); box('panel', 'lamp', -bw * 0.72, bw * 0.72, f - 0.004, f + 0.001, pz + 1.19, pz + 1.32, 0, lin(0x24506a)); for (const [i, q] of [0.4, 0.7, 0.55].entries()) box('panel', 'lamp', -bw * 0.62, -bw * 0.62 + bw * 1.2 * q, f - 0.0072, f - 0.0035, pz + 1.215 + i * 0.032, pz + 1.227 + i * 0.032, 0, lin([0x7ae0a0, 0xf0c860, 0xe8f0f2][i])); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) lathe('panel', 'plastic', [bw * (-0.5 + i * 0.5), f + 0.001, pz + 1.02 + j * 0.075], [0, -1, 0], [[0, 0.017], [0.012, 0.016]], 12, lin([[0x2f9a4a, 0xc8302a, 0xe8c040], [0x26282c, 0x2f9a4a, 0xc8302a]][j][i])); }
        // (the platform's plates and a yellow line along its edge)
        for (let i = 1, n = Math.round(W / 0.8); i < n; i++) box('platform.seam', 'powder', x0 + (W * i) / n - 0.004, x0 + (W * i) / n + 0.004, yf - 0.0022, yf + 0.002, 0.052, pz - 0.05, 0, lin(0x5a5e62)); box('platform.edge', 'powder', x0 + 0.012, x1 - 0.012, yf - 0.003, yf + 0.002, pz - 0.045, pz - 0.014, 0, lin(0xe0b430)); box('platform.kick', 'powder', x0 + 0.012, x1 - 0.012, yf - 0.003, yf + 0.002, 0.001, 0.05, 0, kDk);
      }
      else for (const [cx, j] of [[x0 + W / 4, 0], [x1 - W / 4, 1]]) { const cz = pz + 0.2; lathe(j ? 'vessel.1' : 'vessel', 'stainless', [cx, -r + 0.03, cz + (H - r * 0.4 - cz) * 0.62], [0, -1, 0], [[0, 0.17], [0.05, 0.17], [0.108, 0.09]], 8, kSteel); }
      rod('pipe', 'stainless', [x0 + W / 4 + r - 0.016, 0, pz + 0.8], [x1 - W / 4 - r + 0.016, 0, pz + 0.8], 0.04, kSteel, { n: N(10, 6) });
    }
    return { probes: [{ name: 'height', size: 'h', value: H, range: BK[s.kind].h }], mount: 'floor', clearance: { front: 0.9, back: 0, side: 0.3 } };
  }

  // ---- bathhouse ---------------------------------------------------------------------------------
  const AK = { wash: { w: [1.6, 3.2], d: [0.45, 0.55], h: [1.7, 1.9] }, tub: { w: [1.8, 3.2], d: [1.5, 2.4], h: [0.5, 0.6] }, stool: { w: [0.6, 0.7], d: [0.3, 0.35], h: [0.22, 0.26] } };
  F.family({
    id: 'bath', name: 'Bathhouse', kind: 'fixture',
    budget: (s) => ({ l0: { wash: 5000 + Math.round(s.w * 6500), tub: 3000, stool: 3000 }[s.kind], l1: { wash: 400, tub: 300, stool: 200 }[s.kind] }),
    slots: { kind: Object.keys(AK), tile: ['white', 'blue', 'stone'] },
    dims: { w: (s) => AK[s.kind].w, d: (s) => AK[s.kind].d, h: (s) => AK[s.kind].h },
    rules: () => [],
    styles: { sento: { kind: ['wash', 'tub', 'stool'], tile: ['white', 'blue', 'stone'] } },
    palette(s, r) { return { tile: { white: 0xf0f0ec, blue: 0x8ab0d0, stone: 0x8a8478 }[s.tile], seed: Math.floor(r() * 1e9) }; },
    details: (s) => ({ wash: ['counter', 'wall', 'mirror', 'faucet', 'shower', 'shelf', 'bottle', 'basin'], tub: ['tub', 'rim', 'water', 'step'], stool: ['stool', 'bucket'] })[s.kind],
    build: (s, lod, m) => buildBath(s, lod, m),
  });

  function buildBath(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod } = T;
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kT = lin(s.colors.tile), tMat = s.tile === 'stone' ? 'granite' : 'gloss';
    const probes = [{ name: 'height', size: 'h', value: H, range: AK[s.kind].h }];
    switch (s.kind) {
      case 'wash': {
        // a low tiled counter along a tiled wall, at each place a mirror, two taps and a shower
        const cz = 0.3, n = Math.max(2, Math.floor(W / 0.8)), pw = W / n;
        const tW = s.tile === 'stone' ? 'granite' : 'walltile.square', kC = kT.map((v) => v * 0.6), yw = yb - 0.1;
        box('wall', tW, x0, x1, yw, yb, 0, H - 0.04, N(0.004, 0), kT, { as: { wall: true } });
        box('wall.cap', tMat, x0, x1, yw - 0.012, yb, H - 0.042, H, N(0.006, 0), kC);
        box('counter', tW, x0, x1, yf + 0.012, yw + 0.004, 0, cz - 0.03, N(0.004, 0), kT);
        box('counter.top', tMat, x0, x1, yf, yw + 0.004, cz - 0.032, cz, N(0.01, 0), kC);
        if (hi) box('wall.band', tMat, x0, x1, yw - 0.006, yw + 0.002, 1.45, 1.52, 0.002, kC);
        for (let i = 0; i < n; i++) {
          const cx = x0 + pw * (i + 0.5);
          box('mirror.' + i, 'mirror', cx - 0.2, cx + 0.2, yb - 0.106, yb - 0.098, 0.75, 1.3, 0, lin(0xe8eef0), sharp);
          if (hi) {
            F.rim((a, b, c, d) => box('mirror.frame', 'stainless', a, b, yw - 0.013, yw + 0.002, c, d, 0, kSteel, sharp), cx - 0.212, cx + 0.212, 0.738, 1.312, 0.018);
            // the ledge under the mirror with its pump bottles
            box('shelf', tMat, cx - 0.24, cx + 0.2, yw - 0.1, yw + 0.002, 0.66, 0.69, 0.006, kC);
            const kB = [0xe89a3a, 0x3a8a6a, 0xf0eee8, 0xc85a7a, 0x3a6ab0], i0 = (s.colors.seed | 0) >>> 0;
            for (let j = 0; j < 3; j++) { const bx = cx - 0.18 + j * 0.085, k = lin(kB[(j + i0) % 5]); lathe('bottle', 'plastic', [bx, yw - 0.055, 0.689], [0, 0, 1], [[0, 0.03], [0.004, 0.032], [0.11, 0.032], [0.13, 0.014], [0.142, 0.014]], 14, k); box('bottle.label', 'paper', bx - 0.018, bx + 0.018, yw - 0.0885, yw - 0.08, 0.715, 0.775, 0, lin(0xfaf8f0), sharp); lathe('bottle.pump', 'plastic', [bx, yw - 0.055, 0.83], [0, 0, 1], [[0, 0.012], [0.016, 0.012], [0.017, 0.005], [0.036, 0.005]], 8, lin(0xf4f4f2)); box('bottle.spout', 'plastic', bx - 0.008, bx + 0.008, yw - 0.092, yw - 0.045, 0.864, 0.876, 0.003, lin(0xf4f4f2)); }
            // the mixer: a bar with a knob at each end, the spout over the basin
            rod('faucet.bar', 'chrome', [cx - 0.12, yw - 0.05, cz + 0.2], [cx + 0.12, yw - 0.05, cz + 0.2], 0.02, kSteel, { n: 12 });
            for (const d of [-0.07, 0.07]) rod('faucet.pipe', 'chrome', [cx + d, yw + 0.002, cz + 0.2], [cx + d, yw - 0.045, cz + 0.2], 0.013, kSteel, { n: 10 });
            for (const [d, k] of [[-1, 0xc83a3a], [1, 0x3a6ac8]]) { lathe('faucet.knob', 'chrome', [cx + d * 0.118, yw - 0.05, cz + 0.2], [d, 0, 0], [[0, 0.024], [0.004, 0.027], [0.03, 0.027], [0.034, 0.022]], 12, kSteel); lathe('faucet.dot', 'plastic', [cx + d * 0.15, yw - 0.05, cz + 0.2], [d, 0, 0], [[0, 0.012], [0.005, 0.012]], 10, lin(k)); }
            // the basin and the stool's little towel wait on the counter
            const kY = lin([0xf0c83a, 0xe8cf9e, 0x8ac0d8][i0 % 3]); lathe('basin.' + i, 'plastic', [cx - 0.02, (yf + yw) / 2 - 0.03, cz - 0.001], [0, 0, 1], [[0, 0.085], [0.075, 0.115], [0.08, 0.121], [0.085, 0.118], [0.082, 0.109], [0.012, 0.08]], 24, kY);
          }
          for (const [dx, q] of hi ? [[0, 0]] : [[-0.1, 0], [0.1, 1]]) rod('faucet.' + i + '.' + q, 'chrome', [dx + cx, yb - (hi ? 0.15 : 0.098), cz + (hi ? 0.19 : 0.2)], [dx + cx, yb - (hi ? 0.24 : 0.17), cz + (hi ? 0.16 : 0.18)], 0.012, kSteel, { n: N(8, 4) });
          if (hi) { for (const z of [0.93, 1.4]) rod('shower.hold', 'chrome', [cx + 0.25, yw + 0.002, z], [cx + 0.25, yw - 0.03, z], 0.0125, kSteel, { n: 8 }); const P = [[0.1, -0.05, cz + 0.22], [0.14, -0.075, cz + 0.13], [0.24, -0.08, cz + 0.16], [0.3, -0.075, 0.7], [0.29, -0.065, 1.1], [0.262, -0.055, 1.4], [0.252, -0.05, 1.46]]; for (let j = 1; j < P.length; j++) rod('shower.hose', 'chrome', [cx + P[j - 1][0], yw + P[j - 1][1], P[j - 1][2]], [cx + P[j][0], yw + P[j][1], P[j][2]], 0.007, kSteel, { n: 8 }); }
          rod('shower.' + i, 'chrome', [cx + 0.25, yb - (hi ? 0.128 : 0.098), 0.9], [cx + 0.25, yb - (hi ? 0.128 : 0.098), 1.5], 0.012, kSteel, { n: N(8, 4) });
          if (hi) lathe('shower.' + i + '.head', 'chrome', [cx + 0.25, yb - 0.13, 1.485], [0, -1, -0.6], [[0, 0.016], [0.05, 0.018], [0.07, 0.042], [0.085, 0.044], [0.09, 0.036]], 16, kSteel);
        }
        return { probes, surfaces: Array.from({ length: n - 1 }, (_, i) => ({ rect: [x0 + pw * (i + 0.5) + 0.13, yf + 0.05, x0 + pw * (i + 1.5) - 0.17, yb - 0.25], z: cz })), mount: 'floor', clearance: { front: 0.9, back: 0, side: 0 } };
      }
      case 'tub': {
        // tiled walls round the water, a wood rim, a step inside at the front
        const tT = s.tile === 'stone' ? 'granite' : 'walltile.square', wt = 0.12, wz = H - 0.04;
        box('tub', tT, x0, x1, yf, yf + wt, 0, H - 0.04, N(0.01, 0), kT);
        box('tub.b', tT, x0, x1, yb - wt, yb, 0, H - 0.04, N(0.01, 0), kT);
        box('tub.l', tT, x0, x0 + wt, yf + wt - 0.004, yb - wt + 0.004, 0, H - 0.041, N(0.01, 0), kT);
        box('tub.r', tT, x1 - wt, x1, yf + wt - 0.004, yb - wt + 0.004, 0, H - 0.041, N(0.01, 0), kT);
        const kR = lin(0xe8cf9e);
        box('rim', 'hinoki', x0 - 0.01, x1 + 0.01, yf - 0.01, yf + wt + 0.01, H - 0.044, H, N(0.008, 0), kR);
        box('rim.b', 'hinoki', x0 - 0.01, x1 + 0.01, yb - wt - 0.01, yb + 0.01, H - 0.044, H, N(0.008, 0), kR);
        box('rim.l', 'hinoki', x0 - 0.01, x0 + wt + 0.01, yf + wt + 0.01, yb - wt - 0.01, H - 0.044, H - 0.001, N(0.008, 0), kR);
        box('rim.r', 'hinoki', x1 - wt - 0.01, x1 + 0.01, yf + wt + 0.01, yb - wt - 0.01, H - 0.044, H - 0.001, N(0.008, 0), kR);
        box('tub.floor', tT, x0 + wt - 0.004, x1 - wt + 0.004, yf + wt - 0.004, yb - wt + 0.004, 0, 0.03, N(0.004, 0), kT.map((v) => v * 0.9));
        box('step', tT, x0 + wt - 0.004, x1 - wt + 0.004, yf + wt - 0.004, yf + wt + 0.3, 0.026, 0.25, N(0.008, 0), kT.map((v) => v * 0.95));
        box('water', 'glass', x0 + wt - 0.002, x1 - wt + 0.002, yf + wt - 0.002, yb - wt + 0.002, 0.03, wz - 0.06, 0, lin(0x9ad0e0), pane);
        return { probes: [{ name: 'height', x: 0, y: yf + 0.05, range: AK.tub.h }], mount: 'floor', clearance: { front: 0.8, back: 0, side: 0 } };
      }
      default: {
        // a low wash stool and its bucket beside it
        const kP = lin(0xe8dcc8);
        if (hi) { // (a seat with the slot it is carried by, a rail between its legs)
          box('stool', 'plastic', x0, x0 + 0.32, yf, -0.018, H - 0.04, H, 0.01, kP); box('stool', 'plastic', x0, x0 + 0.32, 0.018, yb, H - 0.04, H, 0.01, kP);
          for (const [a, b] of [[x0, x0 + 0.1], [x0 + 0.22, x0 + 0.32]]) box('stool', 'plastic', a, b, -0.03, 0.03, H - 0.039, H - 0.001, 0, kP, sharp);
          box('stool.rail', 'plastic', x0 + 0.05, x0 + 0.27, -0.016, 0.016, H * 0.42, H * 0.42 + 0.04, 0.006, kP);
        } else box('stool', 'plastic', x0, x0 + 0.32, yf, yb, H - 0.04, H, 0, kP);
        for (const [a, b, j] of [[x0 + 0.02, x0 + 0.06, 0], [x0 + 0.26, x0 + 0.3, 1]]) box('stool.leg.' + j, 'plastic', a, b, yf + 0.03, yb - 0.03, 0, H - 0.036, N(0.006, 0), kP);
        lathe('bucket', 'hinoki', [x1 - 0.14, 0, 0], [0, 0, 1], hi ? [[0, 0.1], [0.15, 0.12], [0.16, 0.12], [0.16, 0.107], [0.025, 0.09]] : [[0, 0.1], [0.15, 0.12], [0.16, 0.118]], N(24, 6), lin(0xe8cf9e));
        if (hi) { const n = 12, kS = lin(0xb89a62); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), X = x1 - 0.14; rod('bucket.stave', 'hinoki', [X + 0.1032 * c, 0.1032 * q, 0.05], [X + 0.1145 * c, 0.1145 * q, 0.134], 0.0022, kS, { n: 4 }); } }
        if (hi) for (const [z, j] of [[0.03, 0], [0.12, 1]]) lathe('bucket.hoop.' + j, 'brass', [x1 - 0.14, 0, z], [0, 0, 1], [[0, 0.1 + z * 0.133 - 0.002], [0, 0.1 + z * 0.133 + 0.004], [0.015, 0.1 + (z + 0.015) * 0.133 + 0.004], [0.015, 0.1 + (z + 0.015) * 0.133 - 0.002], [0, 0.1 + z * 0.133 - 0.002]], 24, lin(0xb08a3a), { caps: [false, false] });
        return { probes: [{ name: 'seat', x: x0 + 0.16, y: 0.06, range: AK.stool.h }], seats: [{ p: [x0 + 0.16, 0.06, H], facing: [0, 1], h: H }], mount: 'floor', clearance: { front: 0.3, back: 0, side: 0 } };
      }
    }
  }
})();
