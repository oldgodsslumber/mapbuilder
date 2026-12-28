// What a tattoo parlor has that no other shop does.
// `inkchair`: to be tattooed in, its foot to the front. Looks: recliner, table, barber, split.
// `inkstation`: the artist's own bench: inks, lamp, machine. Looks: cabinet, chest, desk, steel.
// `flashboard`: drawings to choose from, on a wall, no writing. Looks: frames, sheets, wings, ledges.
// `drawdesk`: Looks: tilt, light, trestle, drawers. `cleanbench`: where tools are sterilized. Looks: steel, cabinet.
// `inkscreen`: between two chairs. Looks: fold, low, curtain, slats.
// Front toward -y, back at +y (against the wall). Loads after js/furnish-sweets.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB, F = MB.furnish, K = MB.meshkit, { lin, torus } = K, { pick } = F, PI = Math.PI, Z = [0, 0, 1], X = [1, 0, 0], Y = [0, 1, 0], FW = [0, -1, 0];
  const { SPECIES, palette, AL, UP, SJ, ctx, done } = F.shopKit, JT = { joint: true }, JR = { as: { joint: true } };
  const DARK = 0x26272a, STEEL = 0xc0c4c8, WHITE = 0xf4f2ec, RED = 0xb02a26, SKIN = 0xf2e6cc;
  const WS = { as: { sharp: true, joint: true, wall: true } }, WOODY = { finish: ['wood', 'painted'], species: Object.keys(SPECIES) }, WALL = { wall: true, clearance: { front: 0.7, back: 0, side: 0 } };
  const dim = (k, v) => k.map((q) => Math.min(1, q * v));
  const INKS = [0x1a1a1c, 0xb02a26, 0x2f6a3a, 0xe0b030, 0x24508a, 0x6a3a8a, 0xe07a26, 0x5ab0b8, 0xf0ece4, 0xc84a7a];

  // the drawings: each in a square of side 1 round its middle: [color, outline]; a disc: [color, x, z, r]
  const BK = 0x1e1e22, GN = 0x3a6a42, YL = 0xe0b040, BL = 0x2e5a86;
  const FLASH = [
    [[RED, [[0, -0.4], [0.36, -0.02], [0.38, 0.2], [0.24, 0.34], [0.08, 0.3], [0, 0.18], [-0.08, 0.3], [-0.24, 0.34], [-0.38, 0.2], [-0.36, -0.02]]], [YL, [[-0.46, -0.1], [0.46, 0.06], [0.44, 0.18], [-0.48, 0.02]]]],
    [[BK, [[-0.05, -0.36], [0.05, -0.36], [0.05, 0.26], [-0.05, 0.26]]], [BK, [[-0.24, 0.12], [0.24, 0.12], [0.24, 0.2], [-0.24, 0.2]]], [BK, [[0, -0.42], [0.26, -0.28], [0.38, -0.04], [0.28, -0.06], [0.2, -0.2], [0, -0.3], [-0.2, -0.2], [-0.28, -0.06], [-0.38, -0.04], [-0.26, -0.28]]], [BK, 0, 0.35, 0.09], [SKIN, 0, 0.35, 0.045]],
    [[BL, [[0.44, 0.3], [0.1, 0.12], [0.02, 0.44], [-0.1, 0.1], [-0.44, 0.14], [-0.16, -0.06], [-0.3, -0.38], [-0.06, -0.16], [0.08, -0.4], [0.1, -0.08], [0.3, 0.06]]], [RED, 0.16, 0.03, 0.07]],
    [[STEEL, [[0, -0.46], [0.08, -0.3], [0.08, 0.16], [-0.08, 0.16], [-0.08, -0.3]]], [YL, [[-0.22, 0.16], [0.22, 0.16], [0.22, 0.24], [-0.22, 0.24]]], [BK, [[-0.05, 0.24], [0.05, 0.24], [0.05, 0.44], [-0.05, 0.44]]], [RED, 0.16, -0.14, 0.09]],
    [[GN, [[-0.03, -0.46], [0.03, -0.46], [0.04, 0.02], [-0.04, 0.02]]], [GN, [[0.02, -0.3], [0.2, -0.24], [0.3, -0.08], [0.1, -0.12]]], [GN, [[-0.02, -0.22], [-0.3, -0.02], [-0.2, -0.2]]], [RED, 0, 0.18, 0.24], [0xd85a4a, 0.03, 0.2, 0.15], [RED, 0.0, 0.18, 0.07]],
    [[YL, Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 0.17 : 0.42, t = PI / 2 + (i * PI) / 5; return [r * Math.cos(t), r * Math.sin(t)]; })], [RED, 0, 0, 0.09]],
    [[BK, [[-0.42, -0.14], [-0.03, -0.139], [0.36, -0.14], [0.26, -0.32], [-0.3, -0.32]]], [WHITE, [[-0.02, -0.08], [0.3, -0.08], [-0.02, 0.4]]], [WHITE, [[-0.06, -0.08], [-0.34, -0.08], [-0.06, 0.3]]], [BL, [[-0.46, -0.4], [0, -0.401], [0.46, -0.4], [0.46, -0.34], [0, -0.339], [-0.46, -0.34]]]],
    [[WHITE, [[-0.12, -0.4], [0.12, -0.4], [0.07, 0.16], [-0.07, 0.16]]], [RED, [[-0.105, -0.2], [0.105, -0.2], [0.09, -0.04], [-0.09, -0.04]]], [BK, [[-0.1, 0.16], [0.1, 0.16], [0.1, 0.2], [-0.1, 0.2]]], [YL, 0, 0.27, 0.07], [BK, [[-0.09, 0.34], [0.09, 0.34], [0, 0.44]]]],
    [[YL, 0, 0, 0.3], [SKIN, 0.13, 0.08, 0.24], [BL, -0.3, -0.34, 0.05], [RED, 0.34, 0.3, 0.05]],
  ];
  F.flash = (Q, m, hi, name, i, x, y, z, s) => {
    FLASH[i % FLASH.length].forEach((q, j) => { const e = 0.002 + 0.0011 * j; if (q.length === 4) Q.T.lathe(name, 'paper', [x + q[1] * s, y, z + q[2] * s], FW, [[0, q[3] * s], [e, q[3] * s]], 12, lin(q[0])); else Q.poly(name, 'paper', [x, y - e / 2, z], X, Z, q[1].map(([a, b]) => [a * s, b * s]), e, lin(q[0])); });
  };

  // ---- the chair --------------------------------------------------------------------------------------------------
  F.family({
    id: 'inkchair', name: 'Tattoo chairs', kind: 'seating', budget: { l0: 9000, l1: 900 },
    slots: { look: ['recliner', 'table', 'barber', 'split'], tone: ['black', 'red', 'cream', 'green'] },
    dims: { w: () => [0.66, 0.76], d: (s) => (s.look === 'barber' ? [1.4, 1.55] : [1.75, 1.95]), h: (s) => ({ recliner: [1.1, 1.2], table: [0.74, 0.8], barber: [1.12, 1.22], split: [1.02, 1.12] })[s.look] },
    rules: () => [], styles: { ink: { look: ['recliner', 'table', 'barber', 'split'] } }, palette: (s, r) => ({ seed: Math.floor(r() * 1e9) }), details: () => ['base', 'seat', 'back'],
    build(s, lod, m) {
      const c = ctx(s, lod, m), { hi, N, box, rod, lathe, x0, x1, y0, y1, W, H, tslab } = c, L = s.look, kV = lin({ black: 0x1e1e20, red: 0x8a1e1e, cream: 0xe0d6be, green: 0x2e4a3a }[s.tone]), kM = lin(STEEL), kD = lin(DARK), pad = (n, w, ya, za, yb, zb, t, x = 0) => { tslab(n, 'vinyl', x - w / 2, x + w / 2, [0, ya, za], [0, yb, zb], t, kV); for (const [y, z] of [[ya, za], [yb, zb]]) rod(n, 'vinyl', [x - w / 2 + 0.001, y, z], [x + w / 2 - 0.001, y, z], t / 2, kV, { n: N(34, 4) }); };
      const w = W - (L === 'table' ? 0.02 : 0.2), sh = L === 'barber' ? 0.6 : 0.62, xs = [x0 + 0.05, x1 - 0.05];
      if (L === 'table') {
        // (a flat table over a cabinet, a face rest at the head)
        box('base', 'gloss', x0 + 0.09, x1 - 0.09, y0 + 0.25, y1 - 0.45, 0.06, H - 0.115, 0, lin(0xe6e4de), SJ); box('base.kick', 'powder', x0 + 0.13, x1 - 0.13, y0 + 0.29, y1 - 0.49, 0, 0.0605, 0, kD, SJ);
        if (hi) { const n = 3, z0 = 0.09, h = (H - 0.235) / n; for (let i = 0; i < n; i++) { box('base.drawer', 'gloss', x0 + 0.1, x1 - 0.1, y0 + 0.236, y0 + 0.2505, z0 + i * h, z0 + (i + 1) * h - 0.008, 0, lin(0xf2f0ea), SJ); rod('base.pull', 'chrome', [-0.07, y0 + 0.2315, z0 + (i + 0.8) * h], [0.07, y0 + 0.2315, z0 + (i + 0.8) * h], 0.006, kM, { n: 6 }); } }
        box('base.frame', 'powder', x0 + 0.03, x1 - 0.03, y0 + 0.03, y1 - 0.3, H - 0.1155, H - 0.0745, 0, kD, SJ); box('seat', 'vinyl', x0, x1, y0, -0.02, H - 0.075, H, N(0.02, 0), kV, JR); box('back', 'vinyl', x0, x1, -0.01, y1 - 0.29, H - 0.0748, H - 0.0004, N(0.02, 0), kV, JR);
        for (const e of [-0.08, 0.08]) rod('back.arm', 'chrome', [e, y1 - 0.31, H - 0.092], [e, y1 - 0.243, H - 0.055], 0.009, kM, { n: N(8, 4) });
        if (hi) m.as('back.head', 'vinyl', () => torus(m, [0, y1 - 0.14, H - 0.035], Z, 0.1, 0.034, 20, 8, kV), JT); else box('back.head', 'vinyl', -0.13, 0.13, y1 - 0.26, y1 - 0.006, H - 0.069, H - 0.001, 0, kV, SJ);
      } else {
        const ys = L === 'barber' ? -0.02 : 0.1, yk = ys - 0.42, yb = L === 'barber' ? y1 - 0.06 : y1 - 0.12, zb = H - 0.12, yf = y0 + (L === 'barber' ? 0.1 : 0.05);
        lathe('base', L === 'barber' ? 'chrome' : 'powder', [0, ys - 0.16, 0], Z, [[0, 0.3], [0.02, 0.3], [0.045, L === 'barber' ? 0.2 : 0.27], [0.07, 0.09]], N(28, 10), L === 'barber' ? kM : kD); rod('base.post', 'chrome', [0, ys - 0.16, 0.065], [0, ys - 0.16, sh - 0.12], 0.06, kM, { n: N(16, 6) }); box('base.frame', 'powder', -w / 2 + 0.05, w / 2 - 0.05, yk + 0.04, ys - 0.02, sh - 0.125, sh - 0.0845, 0, kD, SJ);
        box('seat', 'vinyl', -w / 2, w / 2, yk, ys + 0.03, sh - 0.085, sh + 0.02, N(0.03, 0), kV, JR);
        pad('back', w, ys + 0.09, sh + 0.02, yb, zb - 0.02, 0.09);
        // (what holds the back, the head's own cushion)
        const dy = yb - ys - 0.09, dz = zb - sh - 0.04, l = Math.hypot(dy, dz); rod('back.brace', 'chrome', [0, ys - 0.03, sh - 0.108], [0, (ys + 0.09 + yb) / 2 + (dz / l) * 0.0565, (sh + zb) / 2 - (dy / l) * 0.0565], 0.014, kM, { n: N(8, 4) }); pad('back.head', 0.26, yb + (dy / l) * 0.066, zb - 0.02 + (dz / l) * 0.066, y1 - 0.045, H - 0.045, 0.07);
        if (L === 'split') for (const e of [-1, 1]) pad('seat.leg', w / 2 - 0.03, yk - 0.05, sh - 0.045, yf, sh - (e > 0 ? 0.05 : 0.2), 0.07, e * (w / 4 + 0.005)); else pad('seat.leg', w - 0.06, yk - 0.05, sh - 0.05, yf, L === 'barber' ? 0.24 : sh - 0.12, 0.08);
        if (L === 'barber') { rod('base.step', 'chrome', [-0.17, yf - 0.05, 0.14], [0.17, yf - 0.05, 0.14], 0.016, kM, { n: N(10, 4) }); for (const e of [-0.12, 0.12]) rod('base.step', 'chrome', [e, yf - 0.05, 0.14], [e, yk + 0.05, sh - 0.118], 0.011, kM, { n: N(8, 4) }); }
        else for (const e of L === 'split' ? [-0.12, 0.12] : [0]) rod('seat.brace', 'chrome', [e, yk + 0.05, sh - 0.11], [e, (yk - 0.05 + yf) / 2, L === 'split' ? sh - (e > 0 ? 0.0475 : 0.1225) - 0.042 : sh - 0.085 - 0.046], 0.013, kM, { n: N(8, 4) });
        // (arms: a pad on a bent bar each side, one swung flat for working on)
        for (const [i, x] of xs.entries()) { const z = sh + 0.19, e = i ? -1 : 1; box('arm.' + i, 'vinyl', x - 0.05, x + 0.05, yk + 0.04, ys + 0.04, z - 0.03, z + 0.02, N(0.015, 0), kV, JR); rod('arm.bar.' + i, 'chrome', [x, ys - 0.06, z - 0.0295], [x, ys - 0.06, sh - 0.105], 0.013, kM, { n: N(8, 4) }); rod('arm.bar.' + i, 'chrome', [x - 0.0 * e, ys - 0.06, sh - 0.105], [e * -(w / 2 - 0.062), ys - 0.06, sh - 0.105], 0.012, kM, { n: N(8, 4) }); }
        if (hi && L === 'barber') { const u = [0, dy / l, dz / l], nn = [0, -dz / l, dy / l]; for (let i = 0; i < 9; i++) { const a = ((i % 3) - 1) * w * 0.3, t = 0.16 + 0.22 * Math.floor(i / 3); lathe('back.button', 'chrome', [a, ys + 0.09 + u[1] * l * t + nn[1] * 0.0445, sh + 0.02 + u[2] * l * t + nn[2] * 0.0445], nn, [[0, 0.011], [0.004, 0.008]], 8, kM); } }
      }
      void y1; return done({ clearance: { front: 0.4, back: 0.3, side: 0.5 } });
    },
  });

  // ---- the artist's bench -----------------------------------------------------------------------------------------
  F.family({
    id: 'inkstation', name: 'Artist stations', kind: 'table', budget: { l0: 24000, l1: 1500 },
    slots: Object.assign({ look: ['cabinet', 'chest', 'desk', 'steel'] }, WOODY),
    dims: { w: () => [0.85, 1.5], d: () => [0.44, 0.54], h: () => [1.7, 1.95] },
    rules: () => [], styles: { ink: { look: ['cabinet', 'chest', 'desk', 'steel'] } }, palette, details: (s) => ['top', 'ink', 'lamp', 'machine', { cabinet: 'case', chest: 'case', desk: 'leg', steel: 'leg' }[s.look], 'mirror'],
    build(s, lod, m) {
      const c = ctx(s, lod, m), { hi, N, R, box, rod, lathe, x0, x1, y0, y1, W, H, bm, kB, kW, up, al } = c, L = s.look, zt = 0.86, kM = lin(STEEL), kD = lin(DARK), st = L === 'steel', kC = L === 'chest' ? lin(pick([0xa82420, 0x1e1e20, 0x24508a], R)) : kB, cm = L === 'chest' ? 'gloss' : bm;
      box('top', st || L === 'chest' ? 'stainless' : s.species, x0, x1, y0, y1, zt - 0.035, zt, N(0.004, 0), st || L === 'chest' ? kM : kW, st || L === 'chest' ? SJ : AL);
      const drawers = (a, b, z0, z1, n, f = y0 + 0.012) => { for (let i = 0; i < n; i++) { const h = (z1 - z0) / n; box('case.drawer', cm, a, b, f, f + 0.0135, z0 + i * h + 0.003, z0 + (i + 1) * h - 0.003, N(0.002, 0), dim(kC, 1.05), L === 'chest' ? SJ : al); rod('case.pull', 'chrome', [a + (b - a) * 0.3, f - 0.003, z0 + (i + 0.72) * h], [b - (b - a) * 0.3, f - 0.003, z0 + (i + 0.72) * h], 0.0045, kM, { n: 6 }); } };
      if (L === 'cabinet' || L === 'chest') {
        box('case', cm, x0 + 0.008, x1 - 0.008, y0 + 0.025, y1 - 0.004, L === 'chest' ? 0.13 : 0.08, zt - 0.0345, 0, kC, L === 'chest' ? SJ : up);
        if (L === 'chest') for (const x of [x0 + 0.08, x1 - 0.08]) for (const y of [y0 + 0.09, y1 - 0.08]) { rod('case.wheel', 'rubber', [x - 0.018, y, 0.045 * Math.cos(PI / N(14, 6))], [x + 0.018, y, 0.045 * Math.cos(PI / N(14, 6))], 0.045, kD, { n: N(14, 6) }); box('case.wheel', 'powder', x - 0.024, x + 0.024, y - 0.02, y + 0.02, 0.06, 0.1305, 0, kD, SJ); } else box('case.kick', 'powder', x0 + 0.02, x1 - 0.02, y0 + 0.06, y1 - 0.02, 0, 0.0805, 0, kD, SJ);
        if (hi) { const n = Math.max(1, Math.round(W / 0.55)), w = (W - 0.03) / n; for (let i = 0; i < n; i++) drawers(x0 + 0.015 + i * w + 0.004, x0 + 0.015 + (i + 1) * w - 0.004, L === 'chest' ? 0.14 : 0.09, zt - 0.045, L === 'chest' ? 6 : 3); }
      } else {
        for (const x of [x0 + 0.03, x1 - 0.08]) for (const y of [y0 + 0.03, y1 - 0.08]) box('leg', st ? 'stainless' : bm, x, x + 0.05, y, y + 0.05, 0, zt - 0.0345, 0, st ? kM : kB, st ? SJ : up);
        box('leg.shelf', st ? 'stainless' : bm, x0 + 0.0795, x1 - 0.0795, y0 + 0.04, y1 - 0.04, 0.22, 0.245, 0, st ? kM : kB, st ? SJ : al); if (!st && hi) { box('leg.apron', bm, x0 + 0.0795, x1 - 0.0795, y0 + 0.036, y0 + 0.056, zt - 0.13, zt - 0.0345, 0, kB, al); drawers(-0.17, 0.17, zt - 0.125, zt - 0.045, 1, y0 + 0.0232); }
        // (boxes of paper and gloves under it)
        for (let i = 0, x = x0 + 0.12; i < 4 && x + 0.2 < x1 - 0.1; i++, x += 0.23) box('stock.' + i, 'carton', x, x + 0.2, y0 + 0.08, y1 - 0.1, 0.2445, 0.36 + 0.08 * (i % 2), 0, lin(pick([0x7ab0c8, 0xe8e4da, 0xb08a5a, 0x5a8a6a], R)), SJ);
      }
      // a board behind it, a mirror on that, a rack of inks
      const zm = 1.2, yb = y1 - 0.02; box('back', st ? 'stainless' : bm, x0 + 0.002, x1 - 0.002, yb, y1 - 0.0005, zt - 0.0005, H, 0, st ? kM : dim(kB, 0.85), st ? SJ : up);
      const mr = Math.min(0.62, W * 0.46), left = R() < 0.5, xm = left ? x0 + 0.05 : x1 - 0.05 - mr; if (hi) box('mirror.frame', 'powder', xm - 0.012, xm + mr + 0.012, yb - 0.01, yb + 0.0005, zm - 0.012, H - 0.038, 0, kD, SJ); box('mirror', 'mirror', xm, xm + mr, yb - (hi ? 0.0125 : 0.01), yb - (hi ? 0.0095 : -0.0005), zm, H - 0.05, 0, lin(0xe4ecf0), SJ);
      const ia = left ? xm + mr + 0.04 : x0 + 0.03, ib = left ? x1 - 0.03 : xm - 0.04, rows = 3;
      for (let j = 0; j < rows; j++) { const z = 1.12 + j * 0.17; box('ink.shelf.' + j, s.species, ia, ib, yb - 0.075, yb + 0.0005, z - 0.016, z, 0, kW, Object.assign({}, SJ, AL)); const n = Math.floor((ib - ia - 0.02) / 0.047); if (!hi) { box('ink.' + j, 'gloss', ia + 0.012, ib - 0.012, yb - 0.06, yb - 0.022, z - 0.0005, z + 0.115, 0, lin(INKS[(j * 3 + 1) % 10]), SJ); continue; } for (let i = 0; i < n; i++) { if (R() < 0.08) continue; const x = ia + 0.03 + i * 0.047; lathe('ink', 'gloss', [x, yb - 0.041, z - 0.0005], Z, [[0, 0.018], [0.07, 0.018], [0.082, 0.009], [0.096, 0.008], [0.115, 0.004]], 9, lin(INKS[(i + j * 3) % INKS.length])); } }
      // on the top: the machine on its cloth, a roll of towel, a box of gloves, bottles, caps; the lamp over it
      const e = left ? 1 : -1; box('cloth', 'fabric', -0.2 * e - 0.15, -0.2 * e + 0.15, y0 + 0.05, y0 + 0.3, zt - 0.0005, zt + 0.004, 0, lin(0x9ac0d0), SJ);
      const mx = -0.2 * e; rod('machine', 'chrome', [mx - 0.07, y0 + 0.18, zt + 0.018], [mx + 0.05, y0 + 0.13, zt + 0.018], 0.0145, kM, { n: N(10, 5) }); box('machine', 'brass', mx + 0.03, mx + 0.09, y0 + 0.1, y0 + 0.155, zt + 0.0035, zt + 0.058, N(0.006, 0), lin(0xb08a4a), JR);
      if (hi) { m.as('machine.cord', 'rubber', () => torus(m, [mx + 0.02, y0 + 0.24, zt + 0.0095], Z, 0.035, 0.0055, 18, 6, kD), JT); for (let i = 0; i < 5; i++) lathe('ink.cap', 'gloss', [mx - 0.1 + i * 0.024, y0 + 0.085, zt + 0.0035], Z, [[0, 0.008], [0.013, 0.009]], 8, lin(INKS[i])); }
      const px = e * (W / 2 - 0.13); lathe('towel', 'paper', [px, y1 - 0.15, zt - 0.0005], Z, [[0, 0.062], [0.22, 0.062]], N(18, 7), lin(WHITE)); box('gloves', 'carton', px - e * 0.26 - 0.06, px - e * 0.26 + 0.06, y1 - 0.18, y1 - 0.09, zt - 0.0005, zt + 0.1, 0, lin(0x3a3a6a), SJ);
      if (hi) { box('gloves', 'vinyl', px - e * 0.26 - 0.025, px - e * 0.26 + 0.025, y1 - 0.15, y1 - 0.12, zt + 0.099, zt + 0.118, 0.006, lin(0x1c1c1e), JR); lathe('bottle', 'gloss', [px - e * 0.1, y0 + 0.12, zt - 0.0005], Z, [[0, 0.03], [0.12, 0.03], [0.14, 0.012], [0.17, 0.011]], 12, lin(0xb8dcc0)); }
      const lx = -e * (W / 2 - 0.05); rod('lamp', 'powder', [lx, y1 - 0.07, zt - 0.0005], [lx, y1 - 0.07, zt + 0.32], 0.009, kD, { n: N(8, 4) }); rod('lamp', 'powder', [lx, y1 - 0.07, zt + 0.32], [lx + e * 0.16, y0 + 0.14, zt + 0.4], 0.008, kD, { n: N(8, 4) }); lathe('lamp', 'powder', [lx + e * 0.16, y0 + 0.14, zt + 0.345], Z, [[0, 0.07], [0.03, 0.066], [0.06, 0.03]], N(18, 7), kD); if (hi) lathe('lamp.bulb', 'lamp', [lx + e * 0.16, y0 + 0.14, zt + 0.338], Z, [[0, 0.05], [0.0075, 0.05]], 14, lin(0xfff4dc));
      return done({ topH: zt, clearance: { front: 0.7, back: 0, side: 0 } });
    },
  });

  // ---- flash ------------------------------------------------------------------------------------------------------
  F.family({
    id: 'flashboard', name: 'Flash walls', kind: 'decor', budget: { l0: 40000, l1: 1600 },
    slots: Object.assign({ look: ['frames', 'sheets', 'wings', 'ledges'] }, WOODY),
    dims: { w: () => [0.8, 2.4], d: (s) => (s.look === 'wings' ? [0.28, 0.34] : s.look === 'ledges' ? [0.08, 0.1] : [0.04, 0.06]), h: () => [2.0, 2.25] },
    rules: () => [], styles: { ink: { look: ['frames', 'sheets', 'wings', 'ledges'] } }, palette, details: (s) => ['paper', { frames: 'frame', sheets: 'board', wings: 'wing', ledges: 'ledge' }[s.look]],
    build(s, lod, m) {
      const c = ctx(s, lod, m), { hi, N, R, Q, box, rod, x0, x1, y0, y1, W, H, bm, kB, kW, al } = c, L = s.look, z0 = 0.72, yb = y1 - 0.012, kP = lin(SKIN); let ph = Math.floor(R() * 9);
      const sheet = (n, x, z, w, h, y) => { box('paper.' + n, 'paper', x - w / 2, x + w / 2, y - 0.003, y + 0.0005, z - h / 2, z + h / 2, 0, dim(kP, 0.94 + 0.08 * R()), SJ); if (!hi) { box('paper.' + n, 'paper', x - w * 0.3, x + w * 0.3, y - 0.006, y - 0.0025, z - h * 0.3, z + h * 0.3, 0, lin([0x7a4a40, 0x5a6a70, 0x8a6a4a][ph++ % 3]), SJ); return; } const many = h > 0.4 && w > 0.3, l = many ? [[-0.25, 0.27], [0.25, 0.27], [-0.25, -0.24], [0.25, -0.24]] : [[0, 0]]; for (const [a, b] of l) F.flash(Q, m, hi, 'paper.' + n, ph++, x + a * w, y - 0.0028, z + b * h, many ? Math.min(w * 0.42, h * 0.4) : Math.min(w, h) * 0.78); };
      if (L === 'wings') {
        // (pages of it on a post, turned like a book)
        const n = Math.max(2, Math.round(W / 0.62)), w = W / n; box('wing.rail', 'powder', x0 + 0.01, x1 - 0.01, y1 - 0.03, y1 - 0.0005, H - 0.05, H, 0, lin(DARK), WS); box('wing.rail', 'powder', x0 + 0.01, x1 - 0.01, y1 - 0.03, y1 - 0.0005, z0 - 0.05, z0, 0, lin(DARK), WS);
        for (let i = 0; i < n; i++) { const xc = x0 + (i + 0.5) * w; box('board.' + i, bm, xc - w / 2 + 0.012, xc + w / 2 - 0.012, y1 - 0.026, y1 - 0.006, z0 - 0.0005, H - 0.0495, 0, kB, al); sheet(i, xc, (z0 + H) / 2 - 0.02, w - 0.1, H - z0 - 0.16, y1 - 0.0255); const px = xc - w / 2 + 0.03; box('wing.' + i, 'powder', px, px + 0.018, y0, y1 - 0.0305, z0 + 0.03, H - 0.08, 0, lin(DARK), SJ); if (hi) { for (const e of [0, 1]) box('wing.page.' + i, 'paper', e ? px + 0.0175 : px - 0.0025, e ? px + 0.0205 : px + 0.0005, y0 + 0.018, y1 - 0.045, z0 + 0.05, H - 0.1, 0, kP, SJ); } for (const z of [z0 - 0.02, H - 0.03]) rod('wing.pin.' + i, 'chrome', [px + 0.009, y1 - 0.045, z0 < z && z > 1 ? H - 0.085 : z0 + 0.035], [px + 0.009, y1 - 0.02, z], 0.006, lin(STEEL), { n: N(6, 4) }); }
      } else if (L === 'ledges') {
        const n = 3, st = (H - z0) / n; for (let j = 0; j < n; j++) { const z = z0 + j * st; box('ledge.' + j, s.species, x0, x1, y0, y1 - 0.0005, z, z + 0.022, N(0.003, 0), kW, Object.assign({}, WS, AL)); box('ledge.lip.' + j, s.species, x0 + 0.0005, x1 - 0.0005, y0 + 0.0006, y0 + 0.012, z + 0.0215, z + 0.045, 0, kW, Object.assign({}, SJ, AL)); let x = x0 + 0.04, i = 0; while (x + 0.24 < x1) { const w = 0.24 + 0.16 * R(), h = Math.min(st - 0.06, w * (1.15 + 0.2 * R())); if (x + w > x1 - 0.02) break; const nm = j + '.' + i++; box('frame.' + nm, 'powder', x, x + w, yb - 0.012, yb + 0.002, z + 0.0215, z + 0.0215 + h, 0, lin(DARK), SJ); sheet(nm, x + w / 2, z + 0.0215 + h / 2, w - 0.036, h - 0.036, yb - 0.0118); x += w + 0.03 + 0.05 * R(); } }
      } else {
        if (L === 'sheets') { box('board', 'cork', x0 + 0.024, x1 - 0.024, yb - 0.004, y1 - 0.001, z0 + 0.024, H - 0.024, 0, lin(0xb8905a), WS); for (const [a, b, p, q] of [[x0, x1, z0, z0 + 0.025], [x0, x1, H - 0.025, H]]) box('board.edge', bm, a, b, y0 + 0.01, y1 - 0.0005, p, q, 0, kB, al); for (const x of [x0, x1 - 0.025]) box('board.edge', bm, x, x + 0.025, y0 + 0.012, y1 - 0.0008, z0 + 0.0245, H - 0.0245, 0, kB, c.up); }
        const g = L === 'sheets' ? 0.03 : 0, nx = Math.max(2, Math.round((W - 2 * g) / 0.44)), w = (W - 2 * g) / nx; let k = 0;
        for (let i = 0; i < nx; i++) { const x = x0 + g + (i + 0.5) * w, cut = i % 2 ? [0.42, 0.58] : [0.58, 0.42]; let z = z0 + g; for (const q of (H - z0 > 1.1 ? cut : [1])) { const h = (H - z0 - 2 * g) * q, nm = k++; if (L === 'frames') { box('frame.' + nm, i % 3 === 1 ? 'gloss' : s.species, x - w / 2 + 0.014, x + w / 2 - 0.014, y0 + 0.012, y1 - 0.0005, z + 0.014, z + h - 0.014, N(0.004, 0), i % 3 === 1 ? lin(DARK) : kW, i % 3 === 1 ? { as: { joint: true, wall: true } } : Object.assign({ as: { joint: true, wall: true } }, AL)); sheet(nm, x, z + h / 2, w - 0.09, h - 0.09, y0 + 0.0123); } else { sheet(nm, x, z + h / 2, w - 0.03, h - 0.03, yb - 0.0037); if (hi) for (const e of [-1, 1]) Q.T.lathe('pin', 'gloss', [x + e * (w / 2 - 0.03), yb - 0.0064, z + h - 0.03], FW, [[0, 0.005], [0.007, 0.006]], 7, lin(RED)); } z += h; } }
      }
      void rod; return done(WALL);
    },
  });

  // ---- drawing, cleaning, screens ---------------------------------------------------------------------------------
  F.family({
    id: 'drawdesk', name: 'Drawing desks', kind: 'table', budget: { l0: 16000, l1: 900 },
    slots: Object.assign({ look: ['tilt', 'light', 'trestle', 'drawers'] }, WOODY),
    dims: { w: () => [1.05, 1.5], d: () => [0.64, 0.76], h: () => [1.02, 1.14] },
    rules: () => [], styles: { ink: { look: ['tilt', 'light', 'trestle', 'drawers'] } }, palette, details: () => ['top', 'leg', 'paper', 'lamp'],
    build(s, lod, m) {
      const c = ctx(s, lod, m), { hi, N, R, Q, box, rod, lathe, x0, x1, y0, y1, W, H, bm, kB, kW, up, al, tslab } = c, L = s.look, kM = lin(STEEL), kD = lin(DARK), zt = 0.76, sl = L === 'tilt' || L === 'trestle';
      if (sl) {
        const zf = zt - 0.02, zk = zt + 0.16; tslab('top', s.species, x0, x1, [0, y0 + 0.012, zf], [0, y1 - 0.03, zk], 0.026, kW); const at = (y) => zf + ((y - y0 - 0.012) / (y1 - 0.03 - y0 - 0.012)) * (zk - zf);
        for (const x of [x0 + 0.07, x1 - 0.12]) { box('leg.foot', L === 'tilt' ? 'powder' : bm, x, x + 0.05, y0 + 0.02, y1 - 0.02, 0, 0.045, 0, L === 'tilt' ? kD : kB, L === 'tilt' ? SJ : al); if (L === 'tilt') rod('leg', 'powder', [x + 0.025, 0.02, 0.04], [x + 0.025, 0.02, at(0.02) - 0.012], 0.024, kD, { n: N(12, 5) }); else for (const y of [y0 + 0.08, y1 - 0.1]) box('leg', bm, x + 0.003, x + 0.047, y, y + 0.045, 0.0445, at(y) - 0.012, 0, kB, up); }
        box('leg.rail', L === 'tilt' ? 'powder' : bm, x0 + 0.115, x1 - 0.115, L === 'tilt' ? -0.002 : y1 - 0.092, L === 'tilt' ? 0.03 : y1 - 0.062, 0.2, 0.25, 0, L === 'tilt' ? kD : kB, L === 'tilt' ? SJ : al);
        const u = [0, y1 - 0.03 - y0 - 0.012, zk - zf], l = Math.hypot(u[1], u[2]), U = [0, u[1] / l, u[2] / l], put = (x, t, w, h, i) => { const o = [x, y0 + 0.012 + U[1] * t - U[2] * 0.0135, zf + U[2] * t + U[1] * 0.0135]; Q.poly('paper', 'paper', o, X, U, [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], 0.0042, lin(SKIN)); if (hi) FLASHON(o, U, i, Math.min(w, h) * 0.8); };
        const FLASHON = (o, V, i, z) => FLASH[i % 9].forEach((q, j) => { if (q.length === 4) return; const e = 0.0021 + 0.0011 * j, nn = [0, -V[2], V[1]]; Q.poly('paper', 'paper', [o[0], o[1] + nn[1] * e, o[2] + nn[2] * e], X, V, q[1].map(([a, b]) => [a * z, b * z]), 0.0028, lin(q[0])); });
        put(-W * 0.16, l * 0.46, 0.4, 0.5, Math.floor(R() * 9)); put(W * 0.26, l * 0.5, 0.28, 0.36, Math.floor(R() * 9)); box('top.lip', s.species, x0 + 0.03, x1 - 0.03, y0, y0 + 0.0135, zf - 0.012, zf + 0.03, 0, kW, Object.assign({}, SJ, AL));
      } else {
        box('top', s.species, x0, x1, y0, y1, zt - 0.03, zt, N(0.004, 0), kW, AL);
        if (L === 'drawers') { for (const [a, b] of [[x0 + 0.02, x0 + 0.4], [x1 - 0.4, x1 - 0.02]]) { box('leg.case', bm, a, b, y0 + 0.05, y1 - 0.02, 0.05, zt - 0.0295, 0, kB, up); box('leg.kick', 'powder', a + 0.02, b - 0.02, y0 + 0.08, y1 - 0.04, 0, 0.0505, 0, kD, SJ); if (hi) for (let i = 0; i < 5; i++) { const h = (zt - 0.1) / 5; box('leg.drawer', bm, a + 0.006, b - 0.006, y0 + 0.036, y0 + 0.0505, 0.06 + i * h, 0.054 + (i + 1) * h, 0, dim(kB, 1.06), al); rod('leg.pull', 'chrome', [(a + b) / 2 - 0.05, y0 + 0.0325, 0.06 + (i + 0.5) * h], [(a + b) / 2 + 0.05, y0 + 0.0325, 0.06 + (i + 0.5) * h], 0.005, kM, { n: 6 }); } } }
        else { for (const x of [x0 + 0.03, x1 - 0.075]) for (const y of [y0 + 0.03, y1 - 0.075]) box('leg', bm, x, x + 0.045, y, y + 0.045, 0, zt - 0.0295, N(0.004, 0), kB, UP); box('leg.back', bm, x0 + 0.0745, x1 - 0.0745, y1 - 0.06, y1 - 0.04, 0.4, zt - 0.0295, 0, kB, al); }
        // (a glowing panel to trace on)
        const w = 0.5; box('panel', 'powder', -w / 2 - 0.1, w / 2 - 0.1, y0 + 0.08, y0 + 0.46, zt - 0.0005, zt + 0.018, 0, kD, SJ); box('panel.light', 'screen', -w / 2 - 0.085, w / 2 - 0.115, y0 + 0.095, y0 + 0.445, zt + 0.0165, zt + 0.02, 0, lin(0xf6f8fa), SJ); Q.poly('paper', 'paper', [-0.1, y0 + 0.27, zt + 0.0213], X, Y, [[-0.15, -0.16], [0.14, -0.15], [0.15, 0.16], [-0.14, 0.15]], 0.0032, lin(SKIN)); if (hi) FLASH[Math.floor(R() * 9)].forEach((q, j) => { if (q.length !== 4) Q.poly('paper', 'paper', [-0.1, y0 + 0.27, zt + 0.0228 + 0.0011 * j], X, Y, q[1].map(([a, b]) => [a * 0.26, b * 0.26]), 0.002, lin(q[0])); });
        lathe('pens', 'gloss', [W * 0.32, y1 - 0.14, zt - 0.0005], Z, [[0, 0.036], [0.1, 0.038]], N(14, 6), lin(pick(INKS, R))); if (hi) for (let i = 0; i < 6; i++) { const t = i * 1.05; rod('pens', 'gloss', [W * 0.32 + 0.014 * Math.cos(t), y1 - 0.14 + 0.014 * Math.sin(t), zt + 0.05], [W * 0.32 + 0.03 * Math.cos(t), y1 - 0.14 + 0.03 * Math.sin(t), zt + 0.17], 0.004, lin(INKS[i]), { n: 6 }); }
      }
      const lx = x1 - 0.06, zl = sl ? zt + 0.12 : zt - 0.0005; rod('lamp', 'powder', [lx, y1 - 0.06, zl], [lx, y1 - 0.06, H - 0.04], 0.009, kD, { n: N(12, 3) }); rod('lamp', 'powder', [lx, y1 - 0.06, H - 0.04], [lx - 0.3, 0.02, H - 0.03], 0.008, kD, { n: N(12, 3) }); lathe('lamp', 'powder', [lx - 0.3, 0.02, H - 0.08], Z, hi ? [[0, 0.075], [0.035, 0.07], [0.079, 0.024]] : [[0, 0.075], [0.079, 0.03]], N(24, 6), kD); if (hi) lathe('lamp.bulb', 'lamp', [lx - 0.3, 0.02, H - 0.087], Z, [[0, 0.055], [0.0075, 0.055]], 14, lin(0xfff4dc));
      return done({ topH: zt, clearance: { front: 0.8, back: 0, side: 0 } });
    },
  });
  F.family({
    id: 'cleanbench', name: 'Sterilizing benches', kind: 'equipment', budget: { l0: 12000, l1: 900 },
    slots: Object.assign({ look: ['steel', 'cabinet'] }, WOODY),
    dims: { w: () => [1.2, 1.6], d: () => [0.56, 0.66], h: () => [1.26, 1.32] },
    rules: () => [], styles: { ink: { look: ['steel', 'cabinet'] } }, palette, details: () => ['top', 'autoclave', 'tray'],
    build(s, lod, m) {
      const c = ctx(s, lod, m), { hi, N, box, rod, lathe, x0, x1, y0, y1, W, H, bm, kB, up, al } = c, zt = 0.9, kS = lin(0xc4c9cc), kD = lin(DARK), st = s.look === 'steel';
      box('top', 'stainless', x0, x1, y0, y1, zt - 0.035, zt, N(0.004, 0), kS); box('top.back', 'stainless', x0 + 0.0005, x1 - 0.0005, y1 - 0.016, y1 - 0.0005, zt - 0.0005, zt + 0.1, 0, kS, SJ);
      if (st) { for (const x of [x0 + 0.05, x1 - 0.05]) for (const y of [y0 + 0.05, y1 - 0.05]) rod('leg', 'stainless', [x, y, 0], [x, y, zt - 0.0345], 0.02, kS, { n: N(10, 4) }); box('leg.shelf', 'stainless', x0 + 0.03, x1 - 0.03, y0 + 0.03, y1 - 0.03, 0.25, 0.275, 0, kS, SJ); for (let i = 0, x = x0 + 0.1; x + 0.26 < x1 - 0.06; i++, x += 0.3) box('stock.' + i, 'plastic', x, x + 0.26, y0 + 0.08, y1 - 0.12, 0.2745, 0.45, 0, lin([0x7ab0c8, 0xe8e6e0, 0x5a8a9a][i % 3]), SJ); }
      else { box('base', bm, x0 + 0.006, x1 - 0.006, y0 + 0.025, y1 - 0.004, 0.09, zt - 0.0345, 0, kB, up); box('base.kick', 'powder', x0 + 0.02, x1 - 0.02, y0 + 0.07, y1 - 0.02, 0, 0.0905, 0, kD, SJ); if (hi) { const n = Math.max(2, Math.round(W / 0.45)), w = (W - 0.024) / n; for (let i = 0; i < n; i++) { const a = x0 + 0.012 + i * w; box('base.door', bm, a + 0.003, a + w - 0.003, y0 + 0.01, y0 + 0.0255, 0.1, zt - 0.045, 0.002, dim(kB, 1.05), al); rod('base.pull', 'chrome', [i % 2 ? a + 0.04 : a + w - 0.04, y0 + 0.0065, zt - 0.2], [i % 2 ? a + 0.04 : a + w - 0.04, y0 + 0.0065, zt - 0.08], 0.005, lin(STEEL), { n: 6 }); } } }
      // the autoclave, its round door; a covered bath; trays
      const a = x0 + 0.06, b = a + 0.44, zc = zt + 0.19; box('autoclave', 'gloss', a, b, y0 + 0.1, y1 - 0.05, zt + 0.02, H, N(0.02, 0), lin(0xeceef0), JR); if (hi) for (const x of [a + 0.05, b - 0.05]) for (const y of [y0 + 0.15, y1 - 0.1]) lathe('autoclave.foot', 'rubber', [x, y, zt - 0.0005], Z, [[0, 0.016], [0.022, 0.016]], 8, kD); else box('autoclave.foot', 'rubber', a + 0.04, b - 0.04, y0 + 0.14, y1 - 0.09, zt - 0.0005, zt + 0.0205, 0, kD, SJ);
      lathe('autoclave.door', 'stainless', [a + 0.17, y0 + 0.1005, zc], FW, [[0, 0.13], [0.03, 0.13], [0.045, 0.1]], N(30, 8), kS); if (hi) { rod('autoclave.handle', 'plastic', [a + 0.06, y0 + 0.044, zc], [a + 0.28, y0 + 0.044, zc], 0.011, kD, { n: 8 }); box('autoclave.screen', 'screen', b - 0.11, b - 0.03, y0 + 0.0975, y0 + 0.1005, zc + 0.03, zc + 0.1, 0, lin(0x3a7a9a), SJ); }
      let x = b + 0.05; if (x + 0.26 < x1) { box('bath', 'stainless', x, x + 0.24, y0 + 0.16, y1 - 0.08, zt - 0.0005, zt + 0.17, N(0.01, 0), kS, JR); box('bath.lid', 'stainless', x - 0.004, x + 0.244, y0 + 0.156, y1 - 0.076, zt + 0.1695, zt + 0.188, 0, dim(kS, 0.9), SJ); if (hi) box('bath.knob', 'plastic', x + 0.1, x + 0.14, y0 + 0.24, y0 + 0.28, zt + 0.1875, zt + 0.215, 0.005, kD, JR); x += 0.29; }
      const tw = Math.min(0.32, x1 - 0.03 - x); if (tw > 0.12) for (let i = 0; i < N(3, 1); i++) box('tray', 'stainless', x + i * 0.004, x + tw - i * 0.004, y0 + 0.12 + i * 0.004, y0 + 0.36, zt - 0.0005 + i * 0.0295, hi ? zt + 0.026 + i * 0.0295 : zt + 0.085, 0, dim(kS, 1 - 0.06 * i), SJ);
      return done({ topH: zt, clearance: { front: 0.8, back: 0, side: 0 } });
    },
  });
  F.family({
    id: 'inkscreen', name: 'Station screens', kind: 'divider', budget: { l0: 16000, l1: 700 },
    slots: Object.assign({ look: ['fold', 'low', 'curtain', 'slats'] }, WOODY),
    dims: { w: () => [1.1, 1.9], d: (s) => (s.look === 'fold' ? [0.3, 0.36] : s.look === 'low' ? [0.12, 0.14] : [0.34, 0.4]), h: (s) => ({ fold: [1.65, 1.8], low: [1.15, 1.3], curtain: [1.8, 1.95], slats: [1.6, 1.8] })[s.look] },
    rules: () => [], styles: { ink: { look: ['fold', 'low', 'curtain', 'slats'] } }, palette, details: (s) => [{ fold: 'panel', low: 'panel', curtain: 'cloth', slats: 'slat' }[s.look]],
    build(s, lod, m) {
      const c = ctx(s, lod, m), { hi, N, R, box, rod, x0, x1, y0, y1, W, H, bm, kB, kW, up, al } = c, L = s.look, kD = lin(DARK);
      if (L === 'fold') { const n = 3, w = W / n; for (let i = 0; i < n; i++) { const a = [x0 + i * w + 0.004, i % 2 ? y1 - 0.02 : y0 + 0.02], b = [x0 + (i + 1) * w - 0.004, i % 2 ? y0 + 0.02 : y1 - 0.02], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), u = [dx / l, dy / l, 0], v = [-dy / l, dx / l, 0], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; const P = (nm, mat, s0, s1, z0, z1, t, k) => m.as(nm, mat, () => K.rbox(m, [mid[0] + u[0] * (s0 + s1) / 2, mid[1] + u[1] * (s0 + s1) / 2, (z0 + z1) / 2 + (i % 2 ? 0.0012 : 0)], u, (s1 - s0) / 2, v, t / 2, Z, (z1 - z0) / 2, 0, k), { joint: true, sharp: true }); if (!hi) { P('panel.' + i, 'fabric', -l / 2, l / 2, 0, H, 0.024, lin([0x7a1e22, 0xe8dcc0, 0x24303a][Math.floor(s.colors.seed % 3)])); continue; } P('frame.' + i, bm, -l / 2, -l / 2 + 0.04, 0, H, 0.026, kB); P('frame.' + i, bm, l / 2 - 0.04, l / 2, 0, H, 0.026, kB); P('frame.' + i, bm, -l / 2 + 0.0395, l / 2 - 0.0395, 0.1, 0.14, 0.024, kB); P('frame.' + i, bm, -l / 2 + 0.0395, l / 2 - 0.0395, H - 0.05, H - 0.004, 0.024, kB); 
        // (cloth gathered on a rod at its top and its foot, hinges between the leaves, brass feet)
        const kc = lin([0x7a1e22, 0xe8dcc0, 0x24303a][Math.floor(s.colors.seed % 3)]), sw = l - 0.079, nf = Math.max(6, Math.round(sw / 0.048)), z0 = 0.139, z1 = H - 0.0495, on = (q, o2, z) => [mid[0] + u[0] * q + v[0] * o2, mid[1] + u[1] * q + v[1] * o2, z];
        F.sheet(m, hi, 'panel.' + i, 'fabric', (p, q) => on(-sw / 2 + p * sw, 0.0068 * (0.8 * Math.sin(p * nf * 2 * PI) + 0.2 * Math.sin(p * nf * 0.7 * PI + q * 3 + i)), z1 + (z0 - z1) * q), kc, { nu: nf * 5, nv: 3, t: 0.004 });
        for (const [q, z] of [[-1, 0.062 + 0.01 * (i % 2)], [1, 0.062 + 0.01 * (i % 2)]]) { const [x, y] = on(q * (l / 2 - 0.02), 0, 0); c.lathe('foot.' + i, 'brass', [x, y, 0.0035 + 0.003 * (i % 2)], Z, [[0, 0.0195], [z * 0.6, 0.0215], [z * 0.62, 0.0205]], 14, lin(0xb08a3a)); }
        for (const o2 of [-0.0125, 0.0125]) for (const z of [0.12, H - 0.027]) for (const q of [-1, 1]) { const p = on(q * (l / 2 - 0.0195), o2, z), d2 = [v[0] * Math.sign(o2), v[1] * Math.sign(o2), 0]; c.lathe('frame.peg', 'brass', p, d2, [[0, 0.007], [0.0035, 0.005]], 8, lin(0xb08a3a)); }
        if (i < n - 1) for (const z of [0.32, H / 2, H - 0.3]) { const p = [b[0] + 0.004, b[1], z]; c.lathe('hinge.' + i, 'brass', p, Z, [[0, 0.005], [0.003, 0.009], [0.067, 0.009], [0.07, 0.005]], 10, lin(0xb08a3a)); } } }
      else if (L === 'low') { box('panel', bm, x0 + 0.004, x1 - 0.004, y0 + 0.02, y1 - 0.02, 0.0, H - 0.0295, 0, kB, up); box('panel.cap', s.species, x0, x1, y0, y1, H - 0.03, H, N(0.005, 0), kW, AL); if (hi) for (const y of [y0 + 0.0085, y1 - 0.0205]) { box('panel.base', bm, x0 + 0.002, x1 - 0.002, y, y + 0.012, 0.0005, 0.11, 0, dim(kB, 0.8), al); const n = Math.round(W / 0.5), w = (W - 0.02) / n; for (let i = 0; i < n; i++) box('panel.field', bm, x0 + 0.01 + i * w + 0.04, x0 + 0.01 + (i + 1) * w - 0.04, y, y + 0.012, 0.17, H - 0.1, 0.003, dim(kB, 1.08), up); } }
      else {
        for (const [i, x] of [[0, x0 + 0.02], [1, x1 - 0.02]]) { rod('post.' + i, 'powder', [x, 0, 0.02], [x, 0, H - (L === 'slats' ? 0.0 : 0.012)], 0.016, kD, { n: N(10, 4) }); box('post.foot.' + i, 'powder', x - 0.02, x + 0.02, y0, y1, 0, 0.0255, 0, kD, SJ); }
        if (L === 'curtain') { rod('post.bar', 'powder', [x0 + 0.02, 0, H - 0.014], [x1 - 0.02, 0, H - 0.014], 0.0135, kD, { n: N(10, 4) }); const n = N(Math.round(W / 0.075), 1), a = x0 + 0.045, w = (W - 0.09) / n, k = lin(pick([0x6a1a1e, 0x1e1e22, 0x3a4a3e, 0xc8b890], R)); F.pleats(m, hi, 'cloth', 'velvet', a, x1 - 0.045, 0, 0.06, H - 0.0285, k, { fold: 0.15, amp: 0.027, t: 0.007, seed: s.seed || 0 }); if (hi) for (let i = 0; i < n; i += 2) m.as('cloth.ring', 'chrome', () => torus(m, [a + (i + 0.5) * w, 0, H - 0.0185], X, 0.018, 0.0022, 12, 5, lin(STEEL)), JT); }
        else { const n = N(Math.round((H - 0.16) / 0.11), 5), h = (H - 0.14) / n; for (let i = 0; i < n; i++) box('slat.' + i, s.species, x0, x1, -0.034, -0.0145, 0.12 + i * h, 0.12 + (i + 1) * h - 0.02, N(0.003, 0), dim(kW, 0.92 + 0.06 * (i % 3)), AL); }
      }
      return done({ clearance: { front: 0, back: 0, side: 0 } });
    },
  });
})();
