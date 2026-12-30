// Single-place sets for the furniture catalog (section 14.1, family 17, part one). Three families.
// `stage`: a low bandstand with its instruments: a jazz set (upright piano, drum kit, upright bass on
// its stand, mic stands) for New Orleans, a min'yo set (sanshin on stands, a shime-daiko, floor
// cushions, a mic) for Okinawa. `hearth`: a fireplace on a wall (stone or brick, a log mantel, the
// firebox with a grate, logs and their glow, a raised hearth). `gearrack`: a ski rack with skis, a
// surfboard rack, a saddle rack with saddles, a dive-tank rack with tanks. Front toward -y.
// Loads after js/furnish-equipment.js (F.kitTools).
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish, K = MB.meshkit;
  const { lin, add, sub, scl, unit } = K;
  const pick = F.pick;
  const kSteel = lin(0xd8dadc), kDark = lin(0x1a1a1c), kBlack = lin(0x0e0e10);
  const sharp = { as: { sharp: true } };

  // ---- stage -------------------------------------------------------------------------------------
  const SK = { jazz: { w: [3.6, 4.4], d: [2.0, 2.6], h: [0.3, 0.45] }, minyo: { w: [2.6, 3.4], d: [1.6, 2.0], h: [0.2, 0.35] } };
  F.family({
    id: 'stage', name: 'Bandstand', kind: 'stage',
    budget: (s) => ({ l0: { jazz: 34000, minyo: 22000 }[s.kind], l1: { jazz: 1500, minyo: 1100 }[s.kind] }),
    slots: { kind: Object.keys(SK), deck: ['wood', 'carpet'] },
    dims: { w: (s) => SK[s.kind].w, d: (s) => SK[s.kind].d, h: (s) => SK[s.kind].h },
    rules: (s) => (s.kind === 'minyo' && s.deck === 'carpet' ? ['a min\'yo stage is wood'] : []),
    styles: { neworleans: { kind: ['jazz'], deck: ['wood', 'carpet'] }, okinawa: { kind: ['minyo'], deck: ['wood'] } },
    palette(s, r) { return { wood: F.STAIN[pick(['walnut', 'espresso', 'honey', 'natural'], r)], carpet: pick([0x6a1e2a, 0x1e2a4a, 0x2a2a2c], r), seed: Math.floor(r() * 1e9) }; },
    details(s) {
      return s.kind === 'jazz' ? ['deck', 'skirt', 'piano', 'piano.keys', 'drum', 'drum.cymbal', 'bass', 'mic'] : ['deck', 'skirt', 'sanshin', 'sanshin.stand', 'taiko', 'cushion', 'screen', 'mic'];
    },
    build: (s, lod, m) => buildStage(s, lod, m),
  });

  function buildStage(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod, tslab } = T;
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kW = lin(s.colors.wood), kDeck = s.deck === 'carpet' ? lin(s.colors.carpet) : kW;
    const probes = [{ name: 'deck', x: x0 + 0.3, y: yf + 0.08, range: [SK[s.kind].h[0], SK[s.kind].h[1] + 0.004] }]; // (the floorboards lie 3 mm over it)
    // the platform: a skirt round a frame, the deck on top
    box('skirt', 'fabric', x0, x1, yf, yb, 0, H - 0.03, N(0.006, 0), kBlack);
    box('deck', s.deck === 'carpet' ? 'fabric' : 'oak', x0 - 0.01, x1 + 0.01, yf - 0.01, yb, H - 0.034, H, N(0.008, 0), kDeck);
    // a mic stand: a tripod foot (a disc), the pole, the boom and the mic
    const mic = (id, x, y, hgt) => {
      lathe(id, 'iron', [x, y, H - (hi ? -0.0022 : 0.001)], [0, 0, 1], [[0, 0.13], [0.012, 0.13], [0.02, 0.02]], N(16, 6), kDark);
      rod(id + '.pole', 'chrome', [x, y, H + 0.015], [x, y, H + hgt], 0.01, kSteel, { n: N(8, 4) });
      rod(id + '.boom', 'chrome', [x, y, H + hgt - 0.01], [x, y - 0.18, H + hgt + 0.06], 0.007, kSteel, { n: 6 }); { lathe(id + '.head', 'iron', [x, y - 0.17, H + hgt + 0.055], [0, -1, 0.35], [[0, 0.014], [0.05, 0.02], [0.08, 0.024], [0.1, 0.012]], 10, kDark); }
    };
    if (s.kind === 'jazz') {
      const J = { as: { sharp: true, joint: true } }, X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], kG = lin(0xc8a24a), bx9 = (n, mt, a, b, p, q, c, d, k, r = 0) => box(n, mt, a, b, p, q, c, d, hi ? r : 0, k, r ? {} : J), rnd = F.rng(s.colors.seed | 0);
      if (hi) { // (a gathered skirt round it, a metal nosing, floorboards laid along it; tape where people stand)
        const face = (o, u, n, L) => F.sheet(m, hi, 'skirt', 'fabric', (a, v) => { const q = 0.0065 * Math.sin(a * L * 48), d = 0.0035 + q + 0.004 * v; return [o[0] + u[0] * a * L + n[0] * d, o[1] + u[1] * a * L + n[1] * d, (H - 0.036) * (1 - v) + 0.003 * v]; }, lin(0x1c1618), { nu: Math.round(L * 24), nv: 1, t: 0.0036 }); face([x0 + 0.012, yf + 0.0], X, [0, -1, 0], W - 0.024); face([x0, yb - 0.004], [0, -1, 0], [-1, 0, 0], D - 0.01); face([x1, yf + 0.006], Y, X, D - 0.01);
        for (const [a, b, c, d] of [[x0 - 0.0135, x1 + 0.0135, yf - 0.0135, yf + 0.03], [x0 - 0.0135, x0 + 0.02, yf + 0.0295, yb - 0.003], [x1 - 0.02, x1 + 0.0135, yf + 0.0295, yb - 0.003]]) bx9('deck.nosing', 'brass', a, b, c, d, H - 0.028, H + 0.0035, lin(0x9a7a3a));
        if (s.deck !== 'carpet') { const n = Math.round((D - 0.03) / 0.13), w = (D - 0.032) / n; for (let i = 0; i < n; i++) { const y = yf + 0.031 + i * w, c = x0 + W * (0.25 + 0.5 * rnd()), f = 0.86 + 0.26 * rnd(); for (const [a, b, g] of [[x0 + 0.021, c - 0.0015, f], [c + 0.0015, x1 - 0.021, 0.86 + 0.26 * rnd()]]) box('deck', 'oak', a, b, y + 0.0015, y + w - 0.0015, H - 0.002, H + 0.0028, 0, kDeck.map((v) => v * g), { grain: X, as: J.as }); } }
      }
      const f0 = H + (hi && s.deck !== 'carpet' ? 0.0024 : -0.0004);
      // an upright piano at the back left: its lid, two framed panels, a desk with music on it, the keys, the pedals
      const px0 = x0 + 0.1, px1 = px0 + Math.min(1.4, W - 2.245), py1 = yb - 0.05, py0 = py1 - 0.6, kP = lin(0x14100e), kP2 = lin(0x241c18), yk = py0 + 0.2;
      bx9('piano', 'gloss', px0, px1, yk + 0.02, py1, f0, H + 1.22, kP, 0.008); bx9('piano.lid', 'gloss', px0 - 0.018, px1 + 0.018, yk - 0.005, py1 + 0.005, H + 1.2195, H + 1.25, kP2, 0.008); bx9('piano.bed', 'gloss', px0, px1, py0, yk + 0.024, H + 0.62, H + 0.715, kP, 0.006);
      bx9('piano.keys', 'plastic', px0 + 0.09, px1 - 0.09, py0 + 0.03, yk + 0.021, H + 0.7145, H + 0.738, lin(0xf4f0e4));
      for (const [x, j] of [[px0 + 0.04, 0], [px1 - 0.04, 1]]) { bx9('piano.leg.' + j, 'gloss', x - 0.032, x + 0.032, py0 + 0.02, py0 + 0.084, f0, H + 0.6205, kP, 0.006); bx9('piano.cheek.' + j, 'gloss', x - 0.04, x + 0.0405, py0 + 0.004, yk + 0.021, H + 0.7145, H + 0.8, kP, 0.01); }
      bx9('piano.bench', 'vinyl', px0 + 0.4, px1 - 0.4, py0 - 0.45, py0 - 0.12, H + 0.44, H + 0.5, lin(0x1e1a18), 0.018); for (const [x, y, j] of [[px0 + 0.43, py0 - 0.42, 0], [px1 - 0.43, py0 - 0.42, 1], [px1 - 0.43, py0 - 0.15, 2], [px0 + 0.43, py0 - 0.15, 3]]) bx9('piano.bench.leg.' + j, 'gloss', x - 0.02, x + 0.02, y - 0.02, y + 0.02, f0, H + 0.444, kP, 0.004);
      if (hi) {
        const ks0 = px0 + 0.09, kw = (px1 - px0 - 0.18) / 52; for (let i = 1; i < 52; i++) bx9('piano.keys', 'plastic', ks0 + i * kw - 0.0017, ks0 + i * kw + 0.0017, py0 + 0.0285, yk + 0.02, H + 0.7215, H + 0.7395, lin(0x8a8678)); for (let i = 1; i < 52; i++) if (![1, 4].includes((i + 5) % 7)) bx9('piano.keys', 'gloss', ks0 + i * kw - 0.0058, ks0 + i * kw + 0.0058, py0 + 0.088, yk + 0.02, H + 0.737, H + 0.75, kP);
        const xm = (px0 + px1) / 2; bx9('piano.fall', 'gloss', px0 + 0.081, px1 - 0.081, yk + 0.004, yk + 0.0215, H + 0.7375, H + 0.86, kP2); bx9('piano.fall', 'brass', xm - 0.13, xm + 0.13, yk + 0.0004, yk + 0.005, H + 0.8, H + 0.806, kG);
        for (const [a, b, c, d] of [[px0 + 0.05, xm - 0.02, H + 0.9, H + 1.17], [xm + 0.02, px1 - 0.05, H + 0.9, H + 1.17], [px0 + 0.09, px1 - 0.09, H + 0.14, H + 0.55]]) { for (const [p, q, u, v] of [[a, b, c, c + 0.022], [a, b, d - 0.022, d], [a, a + 0.022, c + 0.0215, d - 0.0215], [b - 0.022, b, c + 0.0215, d - 0.0215]]) bx9('piano.panel', 'gloss', p, q, yk + 0.0125, yk + 0.0205, u, v, lin(0x3a2c24)); }
        bx9('piano.desk', 'gloss', xm - 0.32, xm + 0.32, yk - 0.02, yk + 0.021, H + 0.88, H + 0.892, kP2); for (const [x, a] of [[xm - 0.115, -1], [xm + 0.115, 1]]) { bx9('piano.music', 'paper', x - 0.108, x + 0.108, yk - 0.002, yk + 0.004, H + 0.8915, H + 1.17, lin(a < 0 ? 0xf4eedc : 0xfaf6ea)); for (let g = 0; g < 5; g++) { for (let l = 0; l < 3; l++) bx9('piano.music', 'paper', x - 0.09, x + 0.09, yk - 0.0052, yk - 0.0012, H + 0.92 + g * 0.048 + l * 0.009, H + 0.9232 + g * 0.048 + l * 0.009, lin(0x5a5650)); for (let q = 0; q < 4; q++) bx9('piano.music', 'paper', x - 0.075 + q * 0.043, x - 0.065 + q * 0.043, yk - 0.0068, yk - 0.0048, H + 0.918 + g * 0.048 + 0.006 * ((q * 3 + g) % 4), H + 0.926 + g * 0.048 + 0.006 * ((q * 3 + g) % 4), kP); } }
        for (const x of [-0.07, 0, 0.07]) bx9('piano.pedal', 'brass', xm + x - 0.014, xm + x + 0.014, yk - 0.075, yk + 0.022, H + 0.05, H + 0.063, kG, 0.004); bx9('piano.kick', 'gloss', px0 + 0.02, px1 - 0.02, yk + 0.008, yk + 0.0215, f0, H + 0.11, kP2);
        const lx = px0 + 0.18, ly = py1 - 0.16, zt = H + 1.2496; lathe('piano.lamp', 'brass', [lx, ly, zt], Z, [[0, 0.06], [0.012, 0.055], [0.02, 0.01], [0.15, 0.008]], 16, kG); lathe('piano.lamp', 'bulb', [lx, ly, zt + 0.12], Z, [[0, 0.075], [0.004, 0.077], [0.05, 0.05], [0.065, 0.02]], 16, lin(0x2f8a5a));
      }
      // the drums, the player at the back facing the room: a bass drum with the band's name on it, toms over it, a
      // snare, a floor tom, a hi-hat, two cymbals, a stool; hoops, lugs and three-legged stands to all of them
      const dx = x1 - 0.82, dy = yb - 0.42, kShell = lin(pick([0xa82a2a, 0x1a1a1c, 0x2a4a8a, 0xd8d4cc], F.rng(s.colors.seed | 0))), kHd = lin(0xf2eee2);
      const drum = (n, o, ax, r, d, lugs = 8) => { const a = unit(ax), e = Math.abs(a[2]) > 0.7 ? X : Z, u = unit(K.cross(e, a)), v = K.cross(a, u), at = (t, q, w) => add(add(o, scl(a, w)), add(scl(u, Math.cos(t) * q), scl(v, Math.sin(t) * q))); lathe(n, 'gloss', o, a, [[0, r], [d, r]], N(28, 10), kShell); if (!hi) return; lathe(n, 'paper', sub(o, scl(a, 0.0036)), a, [[0, r - 0.01], [d + 0.0072, r - 0.01]], 28, kHd); for (const w of [0.006, d - 0.006]) m.as(n, 'chrome', () => K.torus(m, add(o, scl(a, w)), a, r + 0.003, 0.0085, 28, 6, kSteel), { joint: true }); for (let i = 0; i < lugs; i++) { const t = ((i + 0.5) * 2 * Math.PI) / lugs; rod(n, 'chrome', at(t, r + 0.0085, 0.008), at(t, r + 0.0085, d - 0.008), 0.0032, kSteel, { n: 5 }); lathe(n, 'chrome', at(t, r + 0.006, d / 2 - 0.018), a, [[0, 0.006], [0.006, 0.0105], [0.03, 0.0105], [0.036, 0.006]], 6, kSteel); } };
      const stand = (id, x, y, top, r = 0.21, t0 = 0) => { if (!hi) { lathe(id + '.foot', 'iron', [x, y, H - 0.002], Z, [[0, 0.16], [0.02, 0.02]], 6, kDark); rod(id + '.pole', 'chrome', [x, y, H + 0.015], [x, y, H + top], 0.009, kSteel, { n: 4 }); return; } rod(id + '.pole', 'chrome', [x, y, H + 0.05], [x, y, H + top], 0.009, kSteel, { n: 8 }); lathe(id + '.pole', 'chrome', [x, y, H + top * 0.55], Z, [[0, 0.013], [0.03, 0.013]], 8, kSteel); const h2 = Math.min(0.3, top * 0.6); lathe(id + '.pole', 'chrome', [x, y, H + h2 - 0.015], Z, [[0, 0.0145], [0.03, 0.0145]], 8, kSteel); for (let i = 0; i < 3; i++) { const t = t0 + (i * 2 * Math.PI) / 3, c = Math.cos(t), q = Math.sin(t); rod(id + '.foot', 'chrome', [x + c * 0.008, y + q * 0.008, H + h2], [x + c * r, y + q * r, f0 + 0.0135], 0.0065, kSteel, { n: 6 }); rod(id + '.foot', 'chrome', [x + c * 0.008, y + q * 0.008, H + 0.07], [x + c * r * 0.62, y + q * r * 0.62, H + h2 * 0.41], 0.0045, kSteel, { n: 5 }); lathe(id + '.foot', 'rubber', [x + c * r, y + q * r, f0], Z, [[0, 0.013], [0.024, 0.011]], 8, kDark); } };
      const cym = (id, x, y, z, r, ax = Z) => { const a = unit(ax), o = [x, y, H + z]; lathe(id, 'brass', o, a, hi ? [[-0.004, r], [0.0, r], [0.012, r * 0.55], [0.017, r * 0.24], [0.034, r * 0.13], [0.037, 0.012]] : [[-0.004, r], [0.02, 0.03]], N(32, 8), lin(0xc8a24a)); if (hi) { for (const [q, w] of [[0.9, 0.0033], [0.72, 0.0084]]) m.as(id, 'brass', () => K.torus(m, add(o, scl(a, w)), a, r * q, 0.0016, 28, 4, lin(0xa8843a)), { joint: true }); lathe(id, 'felt', add(o, scl(a, 0.036)), a, [[0, 0.013], [0.01, 0.013]], 10, lin(0x6a2a24)); lathe(id, 'chrome', add(o, scl(a, 0.045)), a, [[0, 0.006], [0.018, 0.006]], 8, kSteel); } };
      const kr = 0.27, kz = H + kr + 0.03, ky = dy - 0.42; drum('drum', [dx, ky, kz], [0, -1, 0], kr, 0.38, 10); if (hi) { F.words(m, 'drum.name', 'gloss', 'THE', dx, kz + 0.075, 0.04, ky - 0.3875, ky - 0.383, kP, { wide: 0.2 }); F.words(m, 'drum.name', 'gloss', ['LAMPLIGHTERS', 'NIGHT OWLS', 'RIVER FOUR', 'HARBOR SIX'][Math.floor(rnd() * 4)], dx, kz - 0.02, 0.06, ky - 0.3875, ky - 0.383, kShell.map((v) => v * 0.8), { wide: 0.42 }); for (const z of [kz + 0.055, kz - 0.045]) bx9('drum.name', 'gloss', dx - 0.16, dx + 0.16, ky - 0.3875, ky - 0.383, z - 0.002, z + 0.002, kG); }
      for (const e of [-1, 1]) { rod('drum.spur.' + (e > 0 ? 1 : 0), 'chrome', [dx + e * (kr - 0.03), ky - 0.3, H + 0.2], [dx + e * (kr + 0.09), ky - 0.38, f0 + 0.0045], 0.0075, kSteel, { n: N(7, 4) }); }
      if (hi) { bx9('drum.pedal', 'chrome', dx - 0.045, dx + 0.045, ky + 0.01, ky + 0.28, f0, H + 0.014, kSteel); m.as('drum.pedal', 'chrome', () => F.slab(m, { o: [dx, 0, 0], u: Y, v: Z, w: X }, [[ky + 0.05, H + 0.075], [ky + 0.27, H + 0.012], [ky + 0.27, H + 0.02], [ky + 0.05, H + 0.084]], -0.035, 0.035, 0, lin(0x9a9ea2), { nE: 1, nT: 1 }), { joint: true, sharp: true }); for (const e of [-1, 1]) rod('drum.pedal', 'chrome', [dx + e * 0.042, ky + 0.045, H + 0.01], [dx + e * 0.042, ky + 0.045, H + 0.2], 0.006, kSteel, { n: 6 }); rod('drum.pedal', 'chrome', [dx - 0.042, ky + 0.045, H + 0.195], [dx + 0.042, ky + 0.045, H + 0.195], 0.005, kSteel, { n: 6 }); rod('drum.pedal', 'chrome', [dx, ky + 0.045, H + 0.195], [dx, ky + 0.02, H + 0.33], 0.004, kSteel, { n: 5 }); lathe('drum.pedal', 'felt', [dx, ky + 0.006, H + 0.335], Y, [[0, 0.02], [0.03, 0.02]], 10, kHd); }
      rod('drum.post', 'chrome', [dx, ky - 0.18, kz + kr - 0.02], [dx, ky - 0.18, H + 0.8], 0.011, kSteel, { n: N(8, 4) }); for (const e of [-1, 1]) { const o = [dx + e * 0.185, ky - 0.2, H + 0.635]; drum('drum.tom.' + (e > 0 ? 1 : 0), o, [-e * 0.12, 0.3, 1], e > 0 ? 0.135 : 0.15, 0.18, 6); rod('drum.post', 'chrome', [dx, ky - 0.18, H + 0.74], [dx + e * 0.046, ky - 0.18, H + 0.74], 0.008, kSteel, { n: N(7, 4) }); }
      stand('drum.snare', dx + 0.3, dy - 0.1, 0.5, 0.19, 0.4); drum('drum.snare', [dx + 0.3, dy - 0.1, H + 0.498], Z, 0.17, 0.13, 8); if (hi) { for (const [a, b] of [[[-0.1, -0.08], [0.16, 0.06]], [[-0.08, 0.05], [0.17, -0.02]]]) rod('drum.stick', 'maple', [dx + 0.3 + a[0], dy - 0.1 + a[1], H + 0.6382], [dx + 0.3 + b[0], dy - 0.1 + b[1], H + 0.6382], 0.007, lin(0xd8b888), { n: 7 }); }
      { const fx = dx - 0.4, fy = dy - 0.12; drum('drum.floortom', [fx, fy, H + 0.2], Z, 0.19, 0.34, 8); for (let i = 0; i < 3; i++) { const t = 0.5 + (i * 2 * Math.PI) / 3, c = Math.cos(t) * N(0.2, 0.187), q = Math.sin(t) * N(0.2, 0.187); rod('drum.floortom.leg', 'chrome', [fx + c, fy + q, f0], [fx + c, fy + q, H + 0.4], 0.0065, kSteel, { n: N(6, 4) }); } }
      stand('drum.hat', dx + 0.62, dy - 0.25, 0.98, 0.18, 0.9); { const o = [dx + 0.62, dy - 0.25]; cym('drum.hat', o[0], o[1], 0.86, 0.17); if (hi) { cym('drum.hat', o[0], o[1], 0.842, 0.17, [0, 0, -1]); bx9('drum.hat', 'chrome', o[0] - 0.04, o[0] + 0.04, o[1] + 0.0, o[1] + 0.24, f0, H + 0.022, kSteel, 0.004); } }
      for (const [x, y, z, r, a, j] of [[dx - 0.52, ky - 0.18, 1.02, 0.25, [0.2, 0.15, 1], 0], [dx + 0.5, ky - 0.26, 1.18, 0.21, [-0.2, 0.2, 1], 1]]) { stand('drum.cymbal.' + j, x, y, z + 0.002, 0.23, j * 0.8); cym('drum.cymbal.' + j, x, y, z, r, a); }
      stand('drum.stool', dx + 0.02, dy + 0.13, 0.46, 0.18, 0.2); lathe('drum.stool', 'vinyl', [dx + 0.02, dy + 0.13, H + 0.455], Z, [[0, 0.15], [0.012, 0.16], [0.05, 0.16], [0.066, 0.148], [0.072, 0.11]], N(24, 6), kBlack);
      // a double bass leaning back in its stand
      const bx = px1 + 0.37, by = yb - 0.46, kB = lin(0x9a5424), LN = 0.1, bz = H + 0.14, T2 = F.homeTools(m, hi), dep = 0.09, B9 = [[0, 0.06], [0.02, 0.17], [0.07, 0.265], [0.16, 0.32], [0.27, 0.325], [0.37, 0.28], [0.44, 0.225], [0.5, 0.2], [0.57, 0.198], [0.63, 0.222], [0.7, 0.25], [0.78, 0.254], [0.87, 0.225], [0.96, 0.16], [1.03, 0.085], [1.07, 0.045]].filter((_, i) => hi || i % 3 === 0 || i === 15);
      T2.loft('bass', 'oak', B9.map(([z, w]) => T2.rrect(bx - w, bx + w, by + z * LN - dep, by + z * LN + dep, 0.022).map((q) => [q[0], q[1], bz + z])), kB, {}); const yF = (z) => by + (z - bz) * LN - dep;
      const nk = (z, o = 0) => [bx, yF(z) + dep - 0.075 + o, z]; rod('bass', 'oak', nk(bz + 1.04), nk(bz + (hi ? 1.6 : 1.772)), 0.024, kB, { n: N(9, 4) }); rod('bass.peg', 'iron', [bx, by, f0], [bx, by + 0.001, bz + 0.012], 0.007, kDark, { n: N(7, 4) });
      if (hi) {
        const fr = { o: [bx, 0, 0], u: X, v: unit([0, LN, 1]), w: unit([0, -1, LN]) }, slab = (n, mt, z, pts, a, b, k) => m.as(n, mt, () => F.slab(m, Object.assign({}, fr, { o: [bx, yF(z), z] }), pts, a, b, 0, k, { nE: 1, nT: 1 }), { joint: true, sharp: true });
        slab('bass.board', 'gloss', bz + 0.62, [[-0.042, 0], [0.042, 0], [0.024, 0.98], [-0.024, 0.98]], 0.022, 0.034, kP); slab('bass.board', 'gloss', bz + 0.62, [[-0.02, 0.42], [0.02, 0.42], [0.018, 0.97], [-0.018, 0.97]], -0.006, 0.0225, kB); slab('bass.tail', 'gloss', bz + 0.05, [[-0.022, 0], [0.022, 0], [0.045, 0.26], [-0.045, 0.26]], 0.016, 0.026, kP); slab('bass.tail', 'gloss', bz + 0.05, [[-0.015, 0], [0.015, 0], [0.015, 0.03], [-0.015, 0.03]], -0.01, 0.0165, kP); slab('bass.bridge', 'maple', bz + 0.44, [[-0.07, 0], [0.07, 0], [0.05, 0.012], [-0.05, 0.012]], -0.004, 0.05, lin(0xd8b888)); for (const e of [-1.5, -0.5, 0.5, 1.5]) { const g = (z, w, o) => { const q = yF(z); return [bx + e * w, q - o, z]; }; rod('bass.string', 'chrome', g(bz + 0.29, 0.02, 0.026), g(bz + 0.446, 0.024, 0.053), 0.0022, kSteel, { n: 5 }); for (let i = 0; i < 3; i++) { const a = i / 3, b = (i + 1) / 3, z = (t) => bz + 0.446 + t * 1.14, w = (t) => 0.024 - 0.013 * t, o = (t) => 0.053 - 0.015 * t; rod('bass.string', 'chrome', g(z(a), w(a), o(a)), g(z(b), w(b), o(b)), 0.0022, kSteel, { n: 5 }); } }
        for (const e of [-1, 1]) { const z = bz + 0.34, S = [[0.028, 0.0], [0.04, 0.012], [0.03, 0.05], [0.014, 0.1], [0.012, 0.15], [0.02, 0.178], [0.034, 0.168]].map(([u, v]) => { const q = z + v; return [bx + e * (0.09 + (0.05 - u)), yF(q) - 0.0008, q]; }); m.as('bass.hole', 'gloss', () => K.sweepPath(m, S, K.circle(0.0052, 6), kBlack, [0, -1, 0]), { joint: true }); }
        const top = nk(bz + 1.6); m.as('bass.scroll', 'oak', () => K.sweepPath(m, [0, 0.8, 1.6, 2.4, 3.2, 4.0, 4.8, 5.6, 6.4].map((t) => { const r = 0.05 - 0.0055 * t; return [bx, top[1] + 0.03 - Math.cos(t) * r + 0.012, top[2] + 0.12 + Math.sin(t) * r]; }), K.circle(0.018, 8), kB, X), { joint: true }); rod('bass.scroll', 'oak', [bx, top[1], top[2] - 0.004], [bx, top[1] - 0.006, top[2] + 0.125], 0.022, kB, { n: 9 }); for (let i = 0; i < 4; i++) { const e = i % 2 ? 1 : -1, z = top[2] + 0.02 + Math.floor(i / 2) * 0.05 + (i % 2) * 0.02; rod('bass.key', 'brass', [bx + e * 0.012, top[1], z], [bx + e * 0.06, top[1], z], 0.005, kG, { n: 6 }); lathe('bass.key', 'brass', [bx + e * 0.058, top[1], z], [e, 0, 0], [[0, 0.007], [0.006, 0.016], [0.018, 0.017], [0.024, 0.008]], 8, kG); }
        // (its stand: two feet, a cradle under the lower bouts)
        for (const e of [-1, 1]) { rod('bass.stand', 'iron', [bx + e * 0.03, by + 0.05, H + 0.12], [bx + e * 0.26, by - 0.18, f0 + 0.01], 0.009, kDark, { n: 7 }); rod('bass.stand', 'iron', [bx + e * 0.03, by + 0.05, H + 0.12], [bx + e * 0.2, by + 0.24, f0 + 0.01], 0.009, kDark, { n: 7 }); rod('bass.stand', 'iron', [bx + e * 0.02, by + 0.05, H + 0.118], [bx + e * 0.16, by - 0.02, H + 0.165], 0.012, kDark, { n: 7 }); }
      } else lathe('bass.stand', 'iron', [bx, by, H - 0.002], Z, [[0, 0.16], [0.02, 0.03]], 6, kDark);
      // two microphones, a wire off each; a speaker on the floor for the players
      const voice = (id, x, y, hgt) => { lathe(id, 'iron', [x, y, f0], Z, [[0, 0.13], [0.012, 0.13], [0.02, 0.1], [0.024, 0.02]], N(24, 6), kDark); rod(id + '.pole', 'chrome', [x, y, H + 0.015], [x, y, H + hgt], 0.0095, kSteel, { n: N(8, 4) }); const e = [x, y - 0.18, H + hgt + 0.06]; rod(id + '.boom', 'chrome', [x, y + 0.03, H + hgt - 0.02], e, 0.007, kSteel, { n: 6 }); const a = unit([0, -1, 0.35]); if (hi) { lathe(id + '.pole', 'chrome', [x, y, H + hgt * 0.6], Z, [[0, 0.014], [0.05, 0.014]], 10, kDark); lathe(id + '.head', 'iron', sub(e, scl(a, 0.06)), a, [[0, 0.009], [0.09, 0.0135], [0.13, 0.017]], 12, kDark); lathe(id + '.head', 'chrome', add(e, scl(a, 0.068)), a, [[0, 0.018], [0.008, 0.026], [0.03, 0.027], [0.048, 0.02], [0.056, 0.008]], 14, kSteel); m.as(id + '.wire', 'rubber', () => K.sweepPath(m, [sub(e, scl(a, 0.058)), [x + 0.012, y - 0.05, H + hgt - 0.08], [x + 0.014, y + 0.004, H + hgt * 0.75], [x + 0.014, y + 0.006, H + hgt * 0.4], [x + 0.014, y + 0.01, H + 0.1], [x + 0.03, y + 0.06, f0 + 0.012], [x + 0.1, y + 0.2, f0 + 0.0045], [x + 0.02, y + 0.42, f0 + 0.0045], [x + 0.12, y + 0.62, f0 + 0.0045]], K.circle(0.0045, 5), kDark, X), { joint: true }); } else lathe(id + '.head', 'iron', e, a, [[0, 0.014], [0.1, 0.02]], 6, kDark); };
      voice('mic.0', -0.35, yf + 0.42, 1.45); voice('mic.1', 0.2, yf + 0.36, 1.4);
      { const a = x0 + 0.42, b = a + 0.5, y = yf + 0.16; m.as('monitor', 'powder', () => F.slab(m, { o: [0, 0, f0], u: Y, v: Z, w: X }, [[y, 0], [y + 0.34, 0], [y + 0.2, 0.3], [y, 0.22]], a, b, 0, kDark, { nE: 1, nT: 1 }), { joint: true, sharp: true }); if (hi) { const n = unit([0, 0.3, 0.14]), o = (u, t) => [a + u, y + 0.34 - t * 0.14, f0 + t * 0.3]; for (const [u, t, r] of [[0.17, 0.5, 0.125], [0.39, 0.5, 0.06]]) { lathe('monitor', 'chrome', o(u, t), n, [[0, r], [0.0045, r]], 22, lin(0x55585c)); lathe('monitor', 'perforated', o(u, t), n, [[0, r - 0.01], [0.0085, r - 0.012]], 22, lin(0x2a2c2e)); } } }
    } else {
      // min'yo: floor cushions in a row, a sanshin on a stand by each, a shime-daiko on its frame,
      // a low mic at the front
      const Wr = W - 0.55, n = Math.max(2, Math.min(4, Math.floor(Wr / 0.8))), kC = lin(pick([0x6a2a3a, 0x2a3a5a, 0x8a6a3a], F.rng((s.colors.seed | 0) + 1)));
      const J = { as: { sharp: true, joint: true } }, X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], rnd = F.rng((s.colors.seed | 0) + 5), slab = (nm, mt, fr, pts, a, b, k) => m.as(nm, mt, () => F.slab(m, fr, pts, a, b, 0, k, { nE: 1, nT: 1 }), { joint: true, sharp: true }), ring = (r, q, x = 0, y = 0) => Array.from({ length: q }, (_, i) => { const t = ((i + 0.5) * 2 * Math.PI) / q; return [x + r * Math.cos(t), y + r * Math.sin(t)]; });
      if (hi) { // (red and white cloth round the foot, floorboards with a light edge)
        const strip = (L, put) => { const q = Math.round(L / 0.16), w = L / q; for (let i = 0; i < q; i++) put(i * w, (i + 1) * w, lin(i % 2 ? 0xf2ece0 : 0xb0201e)); };
        strip(W - 0.012, (a, b, k) => box('skirt', 'fabric', x0 + 0.006 + a, x0 + 0.006 + b, yf - 0.0036, yf + 0.004, 0.004, H - 0.0344, 0, k, J)); for (const g of [-1, 1]) strip(D - 0.02, (a, b, k) => box('skirt', 'fabric', Math.min(g * (W / 2 - 0.004), g * (W / 2 + 0.0036)), Math.max(g * (W / 2 - 0.004), g * (W / 2 + 0.0036)), yf + 0.01 + a, yf + 0.01 + b, 0.004, H - 0.0344, 0, k, J));
        for (const [a, b, c, d] of [[x0 - 0.0135, x1 + 0.0135, yf - 0.0135, yf + 0.03], [x0 - 0.0135, x0 + 0.02, yf + 0.0295, yb - 0.003], [x1 - 0.02, x1 + 0.0135, yf + 0.0295, yb - 0.003]]) box('deck.nosing', 'oak', a, b, c, d, H - 0.028, H + 0.0035, 0, lin(0xc89a5a), { as: J.as, grain: b - a > d - c ? X : Y });
        const q = Math.round((D - 0.03) / 0.13), w = (D - 0.032) / q; for (let i = 0; i < q; i++) { const y = yf + 0.031 + i * w, c = x0 + W * (0.25 + 0.5 * rnd()); for (const [a, b] of [[x0 + 0.021, c - 0.0015], [c + 0.0015, x1 - 0.021]]) { const g = 0.86 + 0.26 * rnd(); box('deck', 'oak', a, b, y + 0.0015, y + w - 0.0015, H - 0.002, H + 0.0028, 0, kDeck.map((v) => v * g), { grain: X, as: J.as }); } }
      }
      const f0 = H + (hi ? 0.0024 : -0.0004), kR = lin(0xb0201e), kI = lin(0x1e3a6a), kCr = lin(0xf2ece0);
      // a folding screen across the back: six gold leaves in dark frames, waves along the foot, a red sun, hibiscus
      { const q = 6, L = W - 0.3, w = L / q, dy = 0.075, h = 1.15, len = Math.hypot(w, dy) - 0.012, kGo = lin(0xc79a3c);
        for (let i = 0; i < q; i++) { const up = i % 2 ? -1 : 1, u = unit([w, up * dy, 0]), fr = { o: [-L / 2 + i * w + u[0] * 0.006, yb - (up > 0 ? 0.105 : 0.03) + u[1] * 0.006, f0], u, v: Z, w: [u[1], -u[0], 0] }, sq = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]];
          slab('screen', 'gloss', fr, sq(0, len, 0, h), -0.008, 0.008, kDark); for (const [c, d] of [[0.05, h / 2], [h / 2, h - 0.022]]) slab('screen.leaf', 'paper', fr, sq(0.022, len - 0.022, c, d), 0.0066, 0.0112, kGo.map((v) => v * (i % 2 ? 0.9 : 1)));
          if (!hi) continue; const a = 0.022, W2 = len - 0.044;
          for (const [z, k, r, d] of [[0.3, lin(0x7ab0c8), 3, 0.0142], [0.2, kI, 4, 0.0172], [0.11, kCr, 3, 0.0202]]) { const hw = W2 / r; for (let e = 0; e < r; e++) { const xm = a + (e + 0.5) * hw, l = xm - hw / 2 + (e ? 0 : 0.002), g = xm + hw / 2 - (e < r - 1 ? 0 : 0.002), b0 = 0.052 + (d - 0.0142) * 0.5; slab('screen.wave', 'paper', fr, [[l, b0], [g, b0], [g, z - 0.03], [xm + hw * 0.36, z + 0.012], [xm + hw * 0.14, z + 0.034], [xm - hw * 0.14, z + 0.034], [xm - hw * 0.36, z + 0.012], [l, z - 0.03]], d - 0.0034, d, k); } }
          if (i === 3) slab('screen.sun', 'paper', fr, ring(W2 * 0.36, 22, len / 2, h * 0.7), 0.0108, 0.0142, kR); else for (const [x, z, e] of [[0.34, 0.8, 0.075], [0.68, 0.6, 0.055], [0.5, 0.42, 0.04]].slice(0, 2 + (i % 2))) F.motif(m, 'screen.flower', 'paper', Object.assign({}, fr, { o: add(add(fr.o, scl(u, a + W2 * (i % 2 ? 1 - x : x))), [0, 0, h * z]) }), 2, e * 1.25, i % 3 ? kR : kCr, i % 3 ? lin(0xf0c040) : kR, 0.0108, 0.0142); } }
      for (let i = 0; i < n; i++) {
        const cx = x0 + (Wr * (i + 0.5)) / n, cy = 0.05;
        box('cushion.' + i, 'fabric', cx - 0.28, cx + 0.28, cy - 0.3, cy + 0.3, f0 - 0.0004, H + 0.07, N(0.03, 0), kC);
        if (hi) { const q = 'cushion.' + i; for (const [a, b] of [[-0.05, 0.05]]) for (const [u, v] of [[0.7071, 0.7071], [-0.7071, 0.7071]]) slab(q, 'fabric', { o: [cx, cy, H + 0.0696], u: [u, v, 0], v: [-v, u, 0], w: Z }, [[a, -0.004], [b, -0.004], [b, 0.004], [a, 0.004]], -0.001, 0.003, kCr); for (const e of [-1, 1]) for (const g of [-1, 1]) for (let t = 0; t < 3; t++) rod(q, 'fabric', [cx + e * 0.262, cy + g * 0.282, H + 0.036], [cx + e * (0.3 + 0.012 * t), cy + g * (0.334 - 0.012 * t), H + 0.012], 0.004, kCr, { n: 5 });
          box(q, 'fabric', cx - 0.2, cx + 0.2, cy + 0.2, cy + 0.206, H + 0.069, H + 0.0725, 0, kCr, J); box(q, 'fabric', cx - 0.2, cx + 0.2, cy - 0.206, cy - 0.2, H + 0.069, H + 0.0725, 0, kCr, J); }
        // the sanshin: snakeskin over a small rounded box, a long black neck, three strings to three pegs; it leans back on its stand
        const sx = cx + 0.4, sy = cy + 0.14, kS = lin(0x1a1a1c), nm = 'sanshin.' + i, ax = unit([0, 0.25, 1]), fw = unit([0, -1, 0.25]), base = [sx, sy, f0 + 0.0275], at = (u, v, d) => add(add(base, [u, 0, 0]), add(scl(ax, v), scl(fw, d))), fr = { o: base, u: X, v: ax, w: fw };
        box('sanshin.stand.' + i, 'oak', sx - 0.085, sx + 0.085, sy - 0.07, sy + 0.17, f0 - 0.0004, f0 + 0.02, N(0.004, 0), kDark); for (const e of [-1, 1]) rod('sanshin.stand.' + i, 'oak', [sx + e * 0.05, sy + 0.14, f0 + 0.01], [sx + e * 0.03, sy + 0.14, f0 + 0.42], 0.009, kDark, { n: N(8, 4) }); rod('sanshin.stand.' + i, 'oak', [sx - 0.045, sy + 0.14, f0 + 0.42], [sx + 0.045, sy + 0.14, f0 + 0.42], 0.009, kDark, { n: N(8, 4) });
        const O = [[-0.06, 0], [0.06, 0], [0.09, 0.035], [0.09, 0.145], [0.06, 0.18], [-0.06, 0.18], [-0.09, 0.145], [-0.09, 0.035]], sk = lin(0xd8c088);
        slab(nm, 'gloss', fr, O, -0.036, 0.036, kR); slab(nm + '.neck', 'gloss', fr, [[-0.013, 0.17], [0.013, 0.17], [0.011, 0.68], [-0.011, 0.68]], -0.004, 0.022, kS); slab(nm + '.neck', 'gloss', { o: at(0, 0.67, 0.009), u: X, v: unit(add(ax, scl(fw, -0.45))), w: unit(add(fw, scl(ax, 0.45))) }, [[-0.011, 0], [0.011, 0], [0.02, 0.12], [-0.02, 0.12]], -0.011, 0.011, kS);
        if (hi) {
          slab(nm, 'leather', fr, O.map(([a, b]) => [a * 0.95, 0.09 + (b - 0.09) * 0.95]), 0.0352, 0.039, sk);
          for (let r = 0; r < 5; r++) for (let q = 0; q < (r % 2 ? 3 : 4); q++) { const u = (q - (r % 2 ? 1 : 1.5)) * 0.038, v = 0.032 + r * 0.029; slab(nm, 'leather', fr, [[u - 0.014, v], [u, v - 0.011], [u + 0.014, v], [u, v + 0.011]], 0.0386, 0.042, lin(r % 2 ? 0x5a4424 : 0x3a2c1a)); }
          for (const e of [-1, 0, 1]) { rod(nm + '.string', 'plastic', at(e * 0.007, 0.012, 0.047), at(e * 0.006, 0.665, 0.0265), 0.0016, kCr, { n: 4 }); const p = [[-1, 0.7], [1, 0.73], [-1, 0.76]][e + 1], o = at(0, p[1], 0.009 - (p[1] - 0.67) * 0.45); rod(nm + '.peg', 'gloss', add(o, [p[0] * 0.01, 0, 0]), add(o, [p[0] * 0.065, 0, 0]), 0.0055, kS, { n: 7 }); }
          box('sanshin.stand.' + i, 'fabric', sx - 0.05, sx + 0.05, sy + 0.1296, sy + 0.1345, f0 + 0.405, f0 + 0.435, 0, kR, J);
        }
      }
      // the drum on its frame: red shell, two hoops, white skins, the cords between them, its sticks on top
      const tx = x1 - 0.3, ty = yb - 0.4, zd = H + 0.52;
      for (const [dx, dy, j] of [[-0.18, -0.18, 0], [0.18, -0.18, 1], [0.18, 0.18, 2], [-0.18, 0.18, 3]]) rod('taiko.leg.' + j, 'oak', [tx + dx * 0.8, ty + dy * 0.8, f0 + 0.0012], [tx + dx * 0.6, ty + dy * 0.6, zd + 0.015], 0.015, kW, { n: N(8, 4) });
      lathe('taiko', 'gloss', [tx, ty, zd], Z, [[0, 0.2], [0.02, 0.2], [0.04, 0.17], [0.14, 0.17], [0.16, 0.2], [0.18, 0.2]], N(28, 8), lin(0x8a2a1e));
      if (hi) { lathe('taiko', 'leather', [tx, ty, zd + 0.1796], Z, [[0, 0.196], [0.0036, 0.194]], 28, lin(0xeee4cc)); lathe('taiko', 'leather', [tx, ty, zd + 0.1828], Z, [[0, 0.06], [0.0034, 0.058]], 18, lin(0x2a2420)); for (let i = 0; i < 24; i++) { const a = (i * Math.PI) / 12, b = a + (i % 2 ? 1 : -1) * 0.13; rod('taiko.cord', 'fabric', [tx + Math.cos(a) * 0.198, ty + Math.sin(a) * 0.198, zd + 0.016], [tx + Math.cos(b) * 0.198, ty + Math.sin(b) * 0.198, zd + 0.164], 0.0045, lin(0xe0902a), { n: 5 }); } for (const [e, t] of [[-0.05, 0.3], [0.06, -0.2]]) rod('taiko.stick', 'maple', [tx + e - t * 0.15, ty - 0.15, zd + 0.193], [tx + e + t * 0.15, ty + 0.15, zd + 0.193], 0.0085, lin(0xe0c08a), { n: 8 }); }
      mic('mic.0', 0, yf + 0.3, 0.9);
    }
    return { probes, surfaces: [{ rect: [x0 + 0.2, yf + 0.03, x1 - 0.2, yf + 0.14], z: H }], mount: 'floor', clearance: { front: 1.0, back: 0, side: 0 } };
  }

  // ---- hearth ------------------------------------------------------------------------------------
  const HK = { stone: { w: [1.6, 2.4], d: [0.55, 0.7], h: [2.2, 2.6] }, brick: { w: [1.4, 2.0], d: [0.5, 0.6], h: [1.2, 1.5] } };
  F.family({
    id: 'hearth', name: 'Hearth', kind: 'hearth',
    budget: (s) => ({ l0: 6000, l1: 300 }),
    slots: { kind: Object.keys(HK), mantel: ['log', 'beam'] },
    dims: { w: (s) => HK[s.kind].w, d: (s) => HK[s.kind].d, h: (s) => HK[s.kind].h },
    rules: () => [],
    styles: { lodge: { kind: ['stone'], mantel: ['log', 'beam'] }, tavern: { kind: ['brick', 'stone'], mantel: ['beam'] } },
    palette(s, r) { return { stone: pick(s.kind === 'brick' ? [0x8a3a2a, 0x9a5a3a, 0x7a2e22] : [0x8a8478, 0x6a645a, 0x9a8a72], r), wood: F.STAIN[pick(['walnut', 'honey', 'espresso'], r)], seed: Math.floor(r() * 1e9) }; },
    details: () => ['chimney', 'firebox', 'hearth', 'mantel', 'grate', 'log', 'glow'],
    build: (s, lod, m) => buildHearth(s, lod, m),
  });

  function buildHearth(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod } = T, R = F.rng((s.colors.seed | 0) + 3);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kS = lin(s.colors.stone), kW = lin(s.colors.wood), mat = 'granite';
    const fw = Math.min(0.9, W * 0.5), fh = 0.75, hz = 0.2, fy = yf + 0.16, wall = { as: { wall: true } };
    // the chimney breast in three pieces round the firebox opening, the firebox's dark back
    box('chimney.l', mat, x0, -fw / 2, fy, yb, 0, H, N(0.02, 0), kS, wall);
    box('chimney.r', mat, fw / 2, x1, fy, yb, 0, H, N(0.02, 0), kS, wall);
    box('chimney.top', mat, -fw / 2 - 0.004, fw / 2 + 0.004, fy, yb, hz + fh, H, N(0.02, 0), kS, wall);
    box('firebox', 'iron', -fw / 2 - 0.002, fw / 2 + 0.002, yb - 0.08, yb, 0, hz + fh + 0.002, 0, kBlack, { as: { wall: true, sharp: true } });
    box('firebox.floor', 'iron', -fw / 2 - 0.002, fw / 2 + 0.002, fy + 0.01, yb - 0.076, 0, hz, 0, kDark, sharp);
    // the raised hearth slab in front, the mantel over the opening
    box('hearth', mat, x0 - 0.05, x1 + 0.05, yf, fy + 0.015, 0, hz, N(0.015, 0), kS.map((v) => v * 0.85));
    const mz = hz + fh + 0.18;
    if (s.mantel === 'log') {
      rod('mantel', 'pine', [x0 + 0.04, fy - 0.075, mz], [x1 - 0.04, fy - 0.075, mz], 0.09, lin(0xb8844a), { n: N(14, 6) });
    } else box('mantel', 'oak', x0 + 0.02, x1 - 0.02, fy - 0.18, fy + 0.015, mz - 0.1, mz + 0.06, N(0.01, 0), kW);
    // the grate, the logs on it, the glow under them
    const gy = (fy + yb - 0.08) / 2;
    box('grate', 'iron', -fw / 2 + 0.12, fw / 2 - 0.12, gy - 0.12, gy + 0.12, hz - 0.002, hz + 0.06, N(0.004, 0), kDark);
    box('glow', 'screen', -fw / 2 + 0.16, fw / 2 - 0.16, gy - 0.09, gy + 0.09, hz + 0.058, hz + 0.075, 0, lin(0xff7a2a), sharp);
    for (let i = 0; i < N(3, 1); i++) rod('log.' + i, 'pine', [-fw / 2 + 0.14, gy - 0.06 + i * 0.06, hz + 0.1 + (i === 1 ? 0.05 : 0)], [fw / 2 - 0.14, gy - 0.04 + i * 0.05, hz + 0.1 + (i === 1 ? 0.05 : 0)], 0.04, lin(0x5a3a22), { n: N(8, 6) });
    return { wall: true, mount: 'wall', probes: [{ name: 'height', size: 'h', value: H, range: HK[s.kind].h }], surfaces: [s.mantel === 'log' ? { rect: [x0 + 0.1, fy - 0.085, x1 - 0.1, fy - 0.065], z: mz + 0.087 } : { rect: [x0 + 0.1, fy - 0.15, x1 - 0.1, fy - 0.02], z: mz + 0.06 }], clearance: { front: 0.9, back: 0, side: 0 } };
  }

  // ---- gear racks --------------------------------------------------------------------------------
  const GK = { ski: { w: [1.2, 2.4], d: [0.3, 0.4], h: [1.8, 2.0] }, surf: { w: [1.0, 1.6], d: [0.6, 0.7], h: [1.6, 1.9] }, saddle: { w: [1.0, 1.8], d: [0.7, 0.8], h: [1.2, 1.4] }, dive: { w: [1.0, 1.8], d: [0.35, 0.45], h: [0.9, 1.1] } };
  F.family({
    id: 'gearrack', name: 'Gear racks', kind: 'storage',
    budget: (s) => ({ l0: { ski: 9000, surf: 6000, saddle: 22000, dive: 6000 }[s.kind], l1: { ski: 500, surf: 400, saddle: 500, dive: 400 }[s.kind] }),
    slots: { kind: Object.keys(GK) },
    dims: { w: (s) => GK[s.kind].w, d: (s) => GK[s.kind].d, h: (s) => GK[s.kind].h },
    rules: () => [],
    styles: { mountain: { kind: ['ski'] }, beach: { kind: ['surf', 'dive'] }, western: { kind: ['saddle'] } },
    palette(s, r) { return { wood: F.STAIN[pick(['honey', 'walnut', 'natural', 'espresso'], r)], seed: Math.floor(r() * 1e9) }; },
    details: (s) => ({ ski: ['frame', 'rail', 'ski'], surf: ['frame', 'arm', 'board'], saddle: ['frame', 'arm', 'saddle'], dive: ['frame', 'rail', 'tank'] })[s.kind],
    build: (s, lod, m) => buildGear(s, lod, m),
  });

  function buildGear(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod, tslab } = T, R = F.rng((s.colors.seed | 0) + 7);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kW = lin(s.colors.wood);
    const probes = [{ name: 'height', size: 'h', value: H, range: GK[s.kind].h }];
    const BRIGHT = [0xd82a2a, 0x2a6ad8, 0xf0c83a, 0x2aa86a, 0xf08a2a, 0xe8e8e8, 0x1a1a1a, 0xb84ad8];
    // the frame: two end posts on feet, rails between them
    const posts = (pw = 0.06) => { for (const [x, j] of [[x0 + pw / 2, 0], [x1 - pw / 2, 1]]) { box('frame.' + j, 'oak', x - pw / 2, x + pw / 2, -0.03, 0.03, 0.03, H, N(0.006, 0), kW); box('frame.' + j + '.foot', 'oak', x - 0.05, x + 0.05, yf, yb, 0, 0.034, N(0.006, 0), kW); } };
    switch (s.kind) {
      case 'ski': {
        // skis standing in pairs, tips up, leaning back on a top rail; a bottom rail at their tails
        posts();
        box('rail.top', 'oak', x0 + 0.056, x1 - 0.056, 0.03, 0.08, H - 0.12, H - 0.06, N(0.006, 0), kW);
        box('rail.bottom', 'oak', x0 + 0.056, x1 - 0.056, yf + 0.03, yf + 0.08, 0.03, 0.1, N(0.006, 0), kW);
        const n = Math.max(2, Math.floor((W - 0.2) / 0.2));
        for (let i = 0; i < n; i++) {
          const cx = x0 + 0.1 + ((W - 0.2) * (i + 0.5)) / n, k = lin(pick(BRIGHT, R)), len = Math.min(H - 0.06, 1.55 + R() * 0.25);
          for (const [dx, q] of [[-0.045, 0], [0.045, 1]]) {
            if (!hi && q) continue;
            const A = [cx + dx, yf + 0.09, 0.034], B = [cx + dx, 0.03 - 0.012, 0.034 + len];
            tslab('ski.' + i + '.' + q, 'plastic', cx + dx - (hi ? 0.04 : 0.085), cx + dx + 0.04, A, B, 0.02, k);
          }
        }
        break;
      }
      case 'surf': {
        // boards on edge between pairs of padded arms off the frame's back rail
        posts();
        box('frame.rail', 'oak', x0 + 0.056, x1 - 0.056, -0.03, 0.03, H - 0.08, H - 0.02, N(0.006, 0), kW);
        const n = Math.max(2, Math.floor((W - 0.14) / 0.16)), len = Math.min(H - 0.08, 1.8) ;
        for (let i = 0; i < n; i++) {
          const cx = x0 + 0.07 + ((W - 0.14) * (i + 0.5)) / n, k = lin(pick(BRIGHT, R));
          box('arm.' + i, 'oak', cx - 0.02, cx + 0.02, -0.03, 0.03, H - 0.25, H - 0.08 + 0.004, N(0.004, 0), kW);
          // the board: a long rounded plate standing on its rail on the feet's level
          m.as('board.' + i, 'gloss', () => F.slab(m, { o: [cx + 0.045, 0, 0], u: [0, 1, 0], v: [0, 0, 1], w: [1, 0, 0] }, hi ? F.densify(K.rrect(Math.min(0.27, D / 2 - 0.02), len / 2 - 0.02, 0.2, 4).map(([u, v]) => [u, v + len / 2]), 0.25) : [[-D / 2 + 0.03, 0.034], [D / 2 - 0.03, 0.034], [D / 2 - 0.03, len], [-D / 2 + 0.03, len]], -0.03, 0.03, hi ? 0.012 : 0, k, { nE: hi ? 2 : 1, nT: 1 }), { joint: true });
          if (hi) { // (a stringer down both faces, a band across, a fin at the tail)
            const bx = cx + 0.045, k2 = lin([0xf4f2ea, 0x1e2a3a, 0xf0c83a][(i + s.colors.seed) % 3]), hw = Math.min(0.27, D / 2 - 0.02), dk = (a, b, p, q, t, kk) => box('board.' + i, 'gloss', bx - 0.03 - t, bx + 0.03 + t, a, b, p, q, 0, kk, { as: { sharp: true, joint: true } });
            dk(-0.007, 0.007, 0.26, len - 0.1, 0.0016, k2); if ((i + s.colors.seed) % 2) { dk(-hw + 0.014, hw - 0.014, len * 0.62, len * 0.67, 0.0024, k2); dk(-hw + 0.014, hw - 0.014, len * 0.69, len * 0.705, 0.0024, k2); } else for (const e of [-1, 1]) dk(Math.min(e * hw * 0.55, e * hw * 0.8), Math.max(e * hw * 0.55, e * hw * 0.8), 0.24, len - 0.24, 0.0024, k2);
            m.as('board.' + i + '.fin', 'plastic', () => F.slab(m, { o: [bx - 0.029, 0, 0.1], u: [-1, 0, 0], v: [0, 0, 1], w: [0, 1, 0] }, [[0, 0.02], [0.05, -0.02], [0.058, 0], [0.034, 0.08], [0, 0.13]], -0.004, 0.004, 0, lin(0x2a2c30), { nE: 1, nT: 1 }), { joint: true, sharp: true });
          }
          if (i === n - 1) continue;
        }
        break;
      }
      case 'saddle': {
        // saddles on arms out of a wall-like back frame, two rows; blankets under them
        posts(0.08);
        box('frame.rail', 'oak', x0 + 0.076, x1 - 0.076, yb - 0.1, yb - 0.04, 0.03, H, N(0.006, 0), kW);
        const n = Math.max(1, Math.floor((W - 0.16) / 0.62)), rows = [0.55, 1.05].filter((z) => z < H - 0.1);
        rows.forEach((z, r) => {
          for (let i = 0; i < n; i++) {
            const cx = x0 + 0.08 + ((W - 0.16) * (i + 0.5)) / n, id = r + '.' + i, kL = lin(pick([0x8a4a22, 0x6a3a1e, 0xa86a32, 0x3a2418], R));
            if (hi) box('arm.' + id, 'oak', cx - 0.03, cx + 0.03, yf + 0.108, yb - 0.096, z - 0.05, z, N(0.006, 0), kW);
            const kB = lin(pick([0x8a1e1e, 0x1e3a6a, 0xd8a83a], R)), nm = 'saddle.' + id, y0 = yf + 0.1, y1 = yb - 0.13;
            if (!hi) { box(nm, 'leather', cx - 0.235, cx + 0.235, y0, yb - 0.098, z - 0.2, z + 0.195, 0, kL); continue; }
            // (a stock saddle over a folded blanket: the blanket and the skirts bent down both sides of the arm, the seat
            // dipping between the swell with its horn and the cantle, a fender and a stirrup hung each side)
            const arch = (a) => z - 0.002 - 0.2 * Math.pow(Math.abs(a), 2.1), pad = (n2, mat, k, ya, yz, hw, lift, th, nu, wave) => F.skin(m, n2, mat, nu, 28, (u, v) => { const t = v * 2, up = t < 1, a = up ? -1 + 2 * t : 3 - 2 * t, e = Math.min(1, u * nu, (1 - u) * nu) * Math.min(1, (1 - Math.abs(a)) * 14 + 0.35), q = Math.max(0, Math.min(1, (u - 1 / nu) / (1 - 2 / nu))); return [cx + a * hw, ya + (yz - ya) * q + (wave || 0) * a * a * (0.5 - q) * 2, arch(a * hw / 0.24) + lift + (up ? th * (0.5 + 0.5 * e) : th * (0.5 - 0.5 * e))]; }, k, { wrap: true, flip: true, as: { solid: false } });
            pad(nm, 'fabric', (u) => { const b = Math.floor(u * 12); return b === 1 || b === 10 ? lin(0xece4d0) : b === 3 || b === 8 ? lin(0x2a2622) : kB; }, y0, y1, 0.235, 0, 0.012, 12);
            pad(nm, 'leather', kL, y0 + 0.04, y1 - 0.02, 0.2, 0.013, 0.012, 8, 0.035);
            const ya = y0 + 0.07, yl = y1 - 0.05 - ya, gs = (t, c, w) => Math.exp(-((t - c) / w) * ((t - c) / w)), top = (t) => 0.05 + 0.085 * gs(t, 0.1, 0.11) + 0.1 * gs(t, 0.93, 0.13), hw = (t) => 0.085 + 0.06 * Math.min(1, Math.max(0, t - 0.15) / 0.5) - 0.035 * gs(t, 0.32, 0.12);
            F.skin(m, nm, 'leather', 18, 20, (u, v) => { const t = Math.max(0, Math.min(1, (u - 1 / 18) / (16 / 18))), e = Math.min(1, u * 18, (1 - u) * 18), a = v * 2 * Math.PI, x = Math.cos(a), q = Math.sin(a), w = hw(t) * (0.86 + 0.14 * e), b = arch(x * w / 0.24) + 0.018; return [cx + x * w, ya + yl * t + (t > 0.8 ? 0.03 * (t - 0.8) * 5 * (1 - x * x) : 0), b + (q > 0 ? (0.004 + (top(t) - 0.004) * e) * Math.pow(q, 0.55) : 0)]; }, (u) => (u > 0.3 && u < 0.8 ? kL.map((c) => c * 0.72) : kL), { wrap: true, as: { solid: false } });
            lathe(nm, 'leather', [cx, ya + yl * 0.1, z + 0.13], K.unit([0, -0.2, 1]), [[0, 0.024], [0.03, 0.016], [0.06, 0.0135], [0.064, 0.028], [0.07, 0.031], [0.077, 0.028], [0.079, 0.012]], 16, kL);
            for (const sx of [-1, 1]) {
              const ys = ya + yl * 0.42, f = [[0.13, 0.0, 0.6], [0.19, 0.0, 1], [0.225, -0.012, 1.25], [0.243, -0.016, 1.1], [0.247, -0.016, 0.5]], zt = (x) => arch(x / 0.24) + 0.032;
              m.as(nm, 'leather', () => K.sweepPath(m, f.map(([x]) => [cx + sx * x, ys, zt(x)]), K.circle(1, 8).map(([a, b]) => [a * 0.045, b * 0.004]), kL.map((c) => c * 0.85), [0, 1, 0], { scale: f.map((q) => q[2]) }), { joint: true });
              const xs = cx + sx * 0.247, zs = zt(0.247) + 0.004; m.as(nm, 'oak', () => K.sweepPath(m, [[-0.012, 0], [-0.045, -0.035], [-0.055, -0.085], [-0.045, -0.1], [0.045, -0.1], [0.055, -0.085], [0.045, -0.035], [0.012, 0]].map(([a, b]) => [xs, ys + a, zs + b]), K.circle(1, 8).map(([a, b]) => [a * 0.016, b * 0.0055]), lin(0xa8763e), [1, 0, 0], { closed: true }), { joint: true });
            }
          }
        });
        break;
      }
      default: {
        // dive tanks standing in a row behind a strap rail, valves on top
        posts();
        box('rail', 'oak', x0 + 0.056, x1 - 0.056, -0.03, 0.03, H - 0.3, H - 0.24, N(0.006, 0), kW);
        const n = Math.max(2, Math.floor((W - 0.14) / 0.2));
        for (let i = 0; i < n; i++) {
          const cx = x0 + 0.07 + ((W - 0.14) * (i + 0.5)) / n, k = lin(pick([0xf0c83a, 0xd8dadc, 0x2a6ad8, 0xf0eee8], R)), th = Math.min(H - 0.12, 0.66);
          lathe('tank.' + i, 'gloss', [cx, 0.11, 0.0], [0, 0, 1], [[0, 0.06], [0.02, 0.085], [th - 0.06, 0.085], [th, 0.03]], N(16, 6), k);
          if (hi) { rod('tank.' + i + '.valve', 'chrome', [cx, 0.11, th - 0.004], [cx, 0.11, th + 0.06], 0.014, kSteel, { n: 8 }); lathe('tank.' + i + '.knob', 'plastic', [cx, 0.11, th + 0.055], [0, 0, 1], [[0, 0.022], [0.02, 0.022]], 8, kDark); }
        }
        break;
      }
    }
    return { probes, mount: 'floor', clearance: { front: 0.8, back: 0, side: 0 } };
  }
})();
