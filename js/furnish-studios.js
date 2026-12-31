// What a dance studio and a martial arts studio have that no shop does.
// `mirrorwall`: mirrors to dance before. Looks: sheet, framed, strip, arch.
// `barre`: on a wall or standing free. Looks: single, double, posts, iron.
// `cubbywall`: shoes and bags left by the door. Looks: grid, bench, pegs, baskets.
// `sitbench`: a bench to change on. Looks: slat, plank, pad, steel.
// `matfloor`: a floor of mats, one piece, walked on. Looks: tiles, border, ring, tatami.
// `heavybag`: bags to hit, hung. Looks: gallows, bracket, beam, long.
// `standbag`: ones that stand. Looks: column, torso, ball. `speedbag`: on a wall. Looks: board, frame.
// `dojowall`: weapons, belts, pads or gear on a wall. Looks: board, slats, frame, cabinet.
// `dojobanner`: hung on a wall, no writing on them. Looks: scroll, pennants, flags, crest.
// `dumbbells`: a rack of them. Looks: tiers, saddle, tower, low. `weightbench`: flat, incline, press.
// `kettlebells`: on a rack or a mat. `fightring`: Looks: ropes, floor, cage, corner.
// Front toward -y, back at +y (against the wall). Loads after js/furnish-drugstore.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB, F = MB.furnish, K = MB.meshkit, { lin, torus } = K, { pick } = F, PI = Math.PI, Z = [0, 0, 1], X = [1, 0, 0], Y = [0, 1, 0], FW = [0, -1, 0];
  const { SPECIES, palette, AL, UP, SJ, ctx, done } = F.shopKit, JT = { joint: true }, JR = { as: { joint: true } };
  const DARK = 0x26272a, STEEL = 0xc0c4c8, WHITE = 0xf4f2ec, RED = 0xb02a26, BLUE = 0x24508a;
  const WOODY = { finish: ['wood', 'painted'], species: Object.keys(SPECIES) }, WJ = { as: { sharp: true, joint: true, wall: true } }, WALL = { wall: true, clearance: { front: 0.7, back: 0, side: 0 } };
  const dim = (k, v) => k.map((q) => Math.min(1, q * v));
  const BELTS = [0xf4f2ec, 0xe8c830, 0xe07a26, 0x3a8a4a, 0x2a5aa0, 0x6a3a8a, 0x6a4028, 0xb02a26, 0x1c1c1e];
  // the shapes both files of them share
  const kit = (c, m) => {
    const { hi, N, R, Q, box, rod, lathe } = c;
    // a gym bag, its middle at x, y, standing on z
    const bag = (n, x, y, z, w, k) => { box(n, 'fabric', x - w / 2, x + w / 2, y - 0.08, y + 0.08, z - 0.0005, z + 0.19, N(0.035, 0), k, JR); if (hi) { m.as(n, 'fabric', () => torus(m, [x, y - 0.03, z + 0.185], Y, 0.055, 0.007, 12, 5, dim(k, 0.6)), JT); box(n, 'fabric', x - w / 2 + 0.05, x + w / 2 - 0.05, y - 0.0835, y - 0.0785, z + 0.04, z + 0.12, 0, dim(k, 0.75), SJ); } };
    // a boxer's bag round x, y from z0 up to z1
    const sack = (n, x, y, z0, z1, r, k, k2) => { const h = z1 - z0; lathe(n, 'leather', [x, y, z0], Z, [[0, r * 0.7], [r * 0.12, r * 0.93], [r * 0.3, r], [h * 0.5, r], [h - r * 0.2, r], [h - r * 0.05, r * 0.95], [h, r * 0.8]], N(24, 10), k); if (hi) for (const v of [0.2, 0.78]) lathe(n, 'leather', [x, y, z0 + h * v], Z, [[0, r + 0.0015], [0.05, r + 0.0015]], 24, k2); };
    // and what it hangs by, up to z
    const chains = (n, x, y, z0, z, r) => { const kS = lin(STEEL), zr = Math.min(z - 0.03, z0 + 0.22); for (let i = 0; i < N(4, 1); i++) { const t = PI / 4 + (i * PI) / 2; rod(n, 'chrome', hi ? [x + Math.cos(t) * r * 0.7, y + Math.sin(t) * r * 0.7, z0 - 0.012] : [x, y, z0 - 0.012], [x, y, zr], hi ? 0.0065 : 0.02, kS, { n: 6 }); } rod(n, 'chrome', [x, y, zr - 0.012], [x, y, z], 0.011, kS, { n: N(8, 4) }); };
    const dumbbell = (n, x, y, z, e, k) => { const r = 0.05 * e, l = 0.052 * e; for (const s of [-1, 1]) lathe(n, 'rubber', [x, y + s * (0.062 + l / 2) - l / 2, z + r * 0.866], Y, [[0, r * 0.86], [0.008, r], [l - 0.008, r], [l, r * 0.86]], 6, k); if (hi) rod(n, 'chrome', [x, y - 0.07, z + r * 0.866], [x, y + 0.07, z + r * 0.866], 0.014, lin(STEEL), { n: 8 }); };
    void R; void Q;
    return { bag, sack, chains, dumbbell };
  };

  // ---- dancing ----------------------------------------------------------------------------------------------------
  F.family({
    id: 'mirrorwall', name: 'Mirror walls', kind: 'decor', budget: { l0: 6000, l1: 900 },
    slots: Object.assign({ look: ['sheet', 'framed', 'strip', 'arch'] }, WOODY),
    dims: { w: () => [0.8, 2.5], d: () => [0.04, 0.06], h: () => [2.0, 2.4] },
    rules: () => [], styles: { studio: { look: ['sheet', 'framed', 'strip', 'arch'] } }, palette,
    details: (s) => ['back', 'mirror', { sheet: 'rail', framed: 'frame', strip: 'light', arch: 'mirror.top' }[s.look]],
    build(s, lod, m) {
      const c = ctx(s, lod, m), { hi, N, Q, box, x0, x1, y0, y1, W, H, bm, kB, up, al } = c, kM = lin(0xe4ecf0), n = Math.max(1 + (hi && s.look !== 'arch'), Math.round(W / (s.look === 'arch' ? 1 : 1.2))), w = W / n, zb = 0.1, yb = y1 - 0.012;
      const wood = s.look === 'framed' || s.look === 'arch';
      box('back', wood ? bm : 'powder', x0, x1, yb, y1 - 0.0005, zb, H, 0, wood ? kB : lin(0x9aa0a4), Object.assign({}, wood ? al : {}, WJ));
      if (!hi && s.look !== 'arch') { const f = s.look === 'framed' ? 0.05 : 0.01; box('mirror.0', 'mirror', x0 + f, x1 - f, yb - 0.006, yb + 0.0005, zb + f + 0.012, H - (s.look === 'strip' ? 0.13 : f + 0.01), 0, kM, SJ); if (s.look === 'framed') for (const [i, z] of [[0, zb + 0.001], [1, H - 0.061]]) box('frame.' + i, bm, x0 + 0.0004, x1 - 0.0004, y0 + 0.004, yb + 0.0004, z, z + 0.06, 0, kB, SJ); }
      else for (let i = 0; i < n; i++) {
        const a = x0 + i * w, b = a + w;
        if (s.look === 'arch') {
          const r = w / 2 - 0.09, zs = H - 0.07 - r, q = N(Math.max(8, Math.min(24, Math.round(r * 40))), 3), mx = (a + b) / 2, half = (e) => Array.from({ length: q + 1 }, (_, j) => [e * Math.cos((PI * j) / q), e * Math.sin((PI * j) / q)]);
          if (hi) { box('trim.' + i, bm, mx - r - 0.022, mx + r + 0.022, yb - 0.012, yb + 0.0003, 0.178, zs, 0, dim(kB, 0.86), up); Q.poly('trim.top.' + i, bm, [mx, yb - 0.00585, zs - 0.0004], X, Z, half(r + 0.022), 0.0123, dim(kB, 0.86)); }
          box('mirror.' + i, 'mirror', mx - r, mx + r, yb - (hi ? 0.0156 : 0.012), yb - (hi ? 0.0076 : -0.0003), 0.2, hi ? zs + 0.0006 : zs + r * 0.72, 0, kM, SJ); if (hi) Q.poly('mirror.top.' + i, 'mirror', [mx, yb - 0.0116, zs - 0.0013], X, Z, half(r), 0.008, kM);
        } else {
          const f = s.look === 'framed' ? 0.045 : s.look === 'strip' ? 0.02 : 0.0015, t1 = H - (s.look === 'strip' ? 0.13 : s.look === 'framed' ? 0.06 : 0.016), z0 = zb + (s.look === 'framed' ? 0.06 : 0.016);
          box('mirror.' + i, 'mirror', a + f, b - f, yb - 0.006, yb + 0.0005, z0, t1, 0, kM, SJ);
          if (s.look === 'framed') { for (const [p, q] of [[a + 0.0004, a + f + 0.004], [b - f - 0.004, b - 0.0004]]) box('frame.' + i, bm, p, q, y0 + 0.004, yb + 0.0004, zb + 0.0005, H - 0.0005, 0, kB, up); for (const [p, q] of [[zb + 0.001, z0 + 0.004], [t1 - 0.004, H - 0.001]]) box('frame.' + i, bm, a + f + 0.0035, b - f - 0.0035, y0 + 0.006, yb + 0.0003, p, q, 0, dim(kB, 0.95), al); }
        }
      }
      if (s.look === 'sheet') for (const [p, q] of [[zb - 0.004, zb + 0.022], [H - 0.022, H + 0.0]]) box('rail', 'aluminum', x0 + 0.0005, x1 - 0.0005, yb - 0.013, yb + 0.0003, p, q - 0.0003, 0, lin(0xd0d4d8), SJ);
      if (s.look === 'strip') { box('light.case', 'powder', x0 + 0.0005, x1 - 0.0005, y0, yb + 0.0003, H - 0.1, H - 0.0005, 0, lin(0xe8eaec), SJ); box('light', 'screen', x0 + 0.02, x1 - 0.02, y0 + 0.004, yb - 0.008, H - 0.106, H - 0.0995, 0, lin(0xfaf6ea), SJ); if (hi) for (let i = 1; i < n; i++) box('back.seam', 'powder', x0 + i * w - 0.004, x0 + i * w + 0.004, yb - 0.004, yb + 0.0004, zb + 0.02, H - 0.13, 0, lin(0x6a7074), SJ); }
      return done(WALL);
    },
  });
  F.family({
    id: 'barre', name: 'Dance barres', kind: 'fixture', budget: { l0: 4000, l1: 600 },
    slots: { kind: ['wall', 'free'], look: ['single', 'double', 'posts', 'iron'], species: Object.keys(SPECIES) },
    dims: { w: () => [1.0, 3.2], d: (s) => (s.kind === 'free' ? [0.5, 0.6] : [0.2, 0.26]), h: () => [1.0, 1.12] },
    rules: () => [], styles: { studio: { kind: ['wall', 'free'], look: ['single', 'double', 'posts', 'iron'] } }, palette, details: () => ['bar', 'bracket'],
    build(s, lod, m) {
      const c = ctx(s, lod, m), { hi, N, R, box, rod, lathe, x0, x1, y0, y1, W, H, kW } = c, free = s.kind === 'free', L = s.look, r = 0.021, yb = free ? 0 : y0 + r + 0.002, ztop = H - r - 0.001, two = L === 'double' || (free && L === 'iron'), iron = L === 'iron', mt = iron ? 'iron' : L === 'posts' ? 'powder' : 'chrome', kM = lin(iron ? DARK : L === 'posts' ? WHITE : STEEL), zs = two ? [ztop, ztop - 0.26] : [ztop];
      for (const z of zs) { rod('bar', free && iron ? 'chrome' : s.species, [x0, yb, z], [x1, yb, z], r, free && iron ? lin(STEEL) : kW, { n: N(14, 5) }); }
      const n = free ? 2 : Math.max(2, Math.round(W / 1.3) + 1), e = free ? 0.05 : 0.16;
      for (let i = 0; i < n; i++) {
        const x = x0 + e + ((W - 2 * e) * i) / (n - 1), nm = 'bracket.' + i;
        if (free) {
          rod(nm, mt, [x, yb, 0.02], [x, yb, ztop - 0.004], 0.019, kM, { n: N(12, 4) });
          if (L === 'posts') { lathe(nm, 'iron', [x, 0, 0], Z, [[0, 0.24], [0.018, 0.24], [0.03, 0.05]], N(24, 10), lin(DARK)); if (!hi) box(nm, 'iron', x - 0.02, x + 0.02, y0, y1, 0, 0.02, 0, lin(DARK), SJ); else box(nm, 'rubber', x - 0.02, x + 0.02, y0, y1, 0, 0.012, 0, lin(DARK), SJ); }
          else { box(nm, mt === 'chrome' ? 'powder' : mt, x - 0.022, x + 0.022, y0, y1, 0.0, 0.034, N(0.006, 0), mt === 'chrome' ? lin(0x8a9094) : kM, JR); }
        } else if (L === 'posts') { rod(nm, mt, [x, yb, 0.004], [x, yb, ztop - 0.004], 0.018, kM, { n: N(12, 4) }); lathe(nm, mt, [x, yb, 0], Z, [[0, 0.05], [0.008, 0.05], [0.012, 0.03]], N(16, 5), kM); rod(nm, mt, [x, yb, ztop - 0.3], [x, y1 - 0.001, ztop - 0.3], 0.011, kM, { n: N(8, 4) }); }
        else if (!hi) box(nm, mt, x - 0.02, x + 0.02, yb, y1 - 0.0005, zs[zs.length - 1] - 0.13, ztop + 0.012, 0, kM, WJ);
        else { const z1 = zs[zs.length - 1]; box(nm, mt, x - 0.024, x + 0.024, y1 - 0.009, y1 - 0.0005, z1 - 0.13, ztop + 0.012, 0, kM, WJ); for (const z of zs) { lathe('bar', mt, [x - 0.02, yb, z], X, [[0, r + 0.0022], [0.006, r + 0.004], [0.034, r + 0.004], [0.04, r + 0.0022]], 18, kM); rod(nm, mt, [x, y1 - 0.005, z - (iron ? 0.0 : 0.05)], [x, yb, z - 0.012], iron ? 0.009 : 0.012, kM, { n: N(10, 4) }); if (iron && hi) { rod(nm, mt, [x, y1 - 0.005, z - 0.11], [x, yb + 0.01, z - 0.02], 0.007, kM, { n: 6 }); m.as(nm, mt, () => torus(m, [x, y1 - 0.055, z - 0.05], X, 0.02, 0.0045, 12, 5, kM), JT); } } }
      }
      void R; return done(free ? { clearance: { front: 0.7, back: 0.7, side: 0 } } : WALL);
    },
  });

  // ---- by the door ------------------------------------------------------------------------------------------------
  F.family({
    id: 'cubbywall', name: 'Cubbies', kind: 'shelving', budget: { l0: 60000, l1: 2600 },
    slots: Object.assign({ look: ['grid', 'bench', 'pegs', 'baskets'] }, WOODY),
    dims: { w: () => [0.7, 2.3], d: () => [0.36, 0.44], h: (s) => ({ grid: [1.1, 1.75], bench: [1.75, 2.0], pegs: [1.6, 1.85], baskets: [1.1, 1.45] })[s.look] },
    rules: () => [], styles: { studio: { look: ['grid', 'bench', 'pegs', 'baskets'] } }, palette, details: (s) => ['side', 'shelf', ...({ bench: ['peg', 'seat'], pegs: ['peg', 'seat'], baskets: ['basket'], grid: ['divider'] })[s.look], ...(s.look === 'baskets' ? [] : ['goods'])],
    build(s, lod, m) {
      const c = ctx(s, lod, m), T = kit(c, m), { hi, N, R, Q, box, rod, x0, x1, y0, y1, W, H, bm, kB, kW, up, al } = c, bags = [0x24508a, 0xb0405a, 0x3a3a40, 0x5a8a6a, 0x8a5a9a, 0xd8a040], t = 0.02, yi = y1 - 0.013;
      // open cells from z0 to z1: rows by cells across; what is in each: shoes, a bag, nothing
      let shown = 0; const cells = (z0, z1, rows, fill) => {
        const n = Math.max(2, Math.round(W / 0.33)), w = (W - t) / n, h = (z1 - z0 - t) / rows;
        box('side.back', bm, x0 + 0.004, x1 - 0.004, yi - 0.0005, y1 - 0.001, z0 + 0.002, z1 - 0.002, 0, dim(kB, 0.82), up);
        for (const [i, p] of [[0, x0], [1, x1 - t]]) box('side.' + i, bm, p, p + t, y0, y1, z0, z1, 0, kB, up);
        for (let j = 0; j <= rows; j++) box('shelf.' + j, bm, x0 + t - 0.0005, x1 - t + 0.0005, y0 + 0.003, yi, z0 + j * h + (j ? 0 : 0.0005), z0 + j * h + t - (j === rows ? 0.0005 : 0), 0, kB, al);
        for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
          const a = x0 + i * w + t, b = x0 + (i + 1) * w, z = z0 + j * h + t, v = R();
          if (i && hi) box(`divider.${i}`, bm, a - t, a - 0.001, y0 + 0.006, yi, z - 0.0005, z + h - t + 0.0005, 0, dim(kB, 0.94), up);
          if (fill === 'basket') { const k = lin(0xb08a56); box(`basket.${i}.${j}`, 'rattan', a + 0.012, b - 0.012, y0 + 0.012, yi - 0.02, z - 0.0005, z + h * 0.62, N(0.012, 0), dim(k, 0.85 + 0.25 * R()), JR); if (hi) { box(`basket.${i}.${j}`, 'rattan', a + 0.008, b - 0.008, y0 + 0.008, yi - 0.016, z + h * 0.6, z + h * 0.66, 0.006, dim(k, 0.7), JR); box(`basket.${i}.${j}`, 'felt', (a + b) / 2 - 0.05, (a + b) / 2 + 0.05, y0 + 0.0105, y0 + 0.0135, z + h * 0.3, z + h * 0.44, 0, lin(DARK), SJ); } if (v < 0.5) box(`basket.${i}.${j}`, 'fabric', a + 0.05, b - 0.05, y0 + 0.06, yi - 0.06, z + h * 0.61, z + h * 0.74, N(0.02, 0), lin(pick(bags, R)), JR); }
          else if (v < 0.58 || !shown++) Q.lay('goods', 'shoes', a + 0.012, b - 0.012, y0 + 0.03, yi - 0.03, z, z + h - t - 0.03);
          else if (v < 0.8 && h > 0.26) T.bag('goods', (a + b) / 2, (y0 + yi) / 2, z, Math.min(0.24, b - a - 0.03), lin(pick(bags, R)));
        }
      };
      if (s.look === 'grid' || s.look === 'baskets') { box('side.kick', 'powder', x0 + 0.01, x1 - 0.01, y0 + 0.04, y1 - 0.02, 0, 0.0605, 0, lin(DARK), SJ); cells(0.06, H, Math.max(2, Math.round((H - 0.08) / 0.32)), s.look === 'baskets' ? 'basket' : ''); }
      else {
        const zs = 0.45, top = s.look === 'bench' ? H - 0.34 : H; box('side.kick', 'powder', x0 + 0.01, x1 - 0.01, y0 + 0.04, y1 - 0.02, 0, 0.0605, 0, lin(DARK), SJ); cells(0.06, zs - 0.03, 1, ''); box('seat', s.species, x0 - 0.0, x1, y0 - 0.0, y1 - 0.0205, zs - 0.0305, zs, N(0.005, 0), kW, AL);
        // (a boarded back, a rail of pegs, what hangs from them)
        const nb = N(Math.round(W / 0.12), 1); for (let i = 0; i < nb; i++) box('side.board', bm, x0 + (W * i) / nb + (i ? 0.0015 : 0), x0 + (W * (i + 1)) / nb - (i < nb - 1 ? 0.0015 : 0), y1 - 0.02, y1 - 0.0005, zs - 0.03, top - (s.look === 'pegs' ? 0 : 0.0005), 0, dim(kB, i % 2 ? 0.94 : 1), up);
        const zp = Math.min(1.5, top - 0.12), np = Math.max(2, Math.round(W / 0.2)); box('peg.rail', s.species, x0 + 0.01, x1 - 0.01, y1 - 0.036, y1 - 0.0195, zp - 0.045, zp + 0.045, 0, kW, al);
        for (let i = 0; i < np; i++) { const x = x0 + (W * (i + 0.5)) / np, v = R(); if (hi) { rod('peg', s.species, [x, y1 - 0.03, zp], [x, y1 - 0.11, zp + 0.012], 0.011, kW, { n: 8 }); } if (v < 0.42) { const k = lin(pick(bags, R)), l = 0.4 + 0.25 * R(); box('goods', 'fabric', x - 0.075, x + 0.075, y1 - 0.105, y1 - 0.0355, zp - l, zp + 0.004, N(0.02, 0), k, JR); } }
        if (s.look === 'bench') cells(top, H, 1, '');
      }
      return done(WALL);
    },
  });
  F.family({
    id: 'sitbench', name: 'Changing benches', kind: 'seating', budget: { l0: 3000, l1: 300 },
    slots: Object.assign({ look: ['slat', 'plank', 'pad', 'steel'] }, WOODY),
    dims: { w: () => [0.9, 1.9], d: () => [0.34, 0.42], h: () => [0.43, 0.47] },
    rules: () => [], styles: { studio: { look: ['slat', 'plank', 'pad', 'steel'] } }, palette, details: () => ['seat', 'leg'],
    build(s, lod, m) {
      const c = ctx(s, lod, m), { hi, N, box, rod, x0, x1, y0, y1, H, kW } = c, L = s.look, kD = lin(L === 'steel' ? STEEL : DARK), mt = L === 'steel' ? 'chrome' : 'powder', D = y1 - y0, t = L === 'pad' ? 0.08 : 0.035;
      if (L === 'plank') { box('seat', s.species, x0, x1, y0, y1, H - 0.05, H, N(0.008, 0), kW, AL); for (const [i, x] of [[0, x0 + 0.1], [1, x1 - 0.16]]) box('leg.' + i, s.species, x, x + 0.06, y0 + 0.03, y1 - 0.03, 0, H - 0.0495, N(0.004, 0), dim(kW, 0.9), UP); box('leg.rail', s.species, x0 + 0.159, x1 - 0.159, -0.018, 0.018, 0.16, 0.24, 0, dim(kW, 0.9), Object.assign({}, SJ, AL)); return done({ clearance: { front: 0.5, back: 0, side: 0 }, topH: H }); }
      if (L === 'slat') { const n = N(4, 1), w = D / n; for (let i = 0; i < n; i++) box('seat.' + i, s.species, x0, x1, y0 + i * w + (i ? 0.004 : 0), y0 + (i + 1) * w - (i < n - 1 ? 0.004 : 0), H - t, H, N(0.004, 0), dim(kW, 0.92 + 0.05 * (i % 3)), AL); }
      else if (L === 'pad') { box('seat', 'vinyl', x0, x1, y0, y1, H - 0.06, H, N(0.018, 0), lin(s.colors.cloth != null ? s.colors.cloth : 0x3a4a5a), JR); box('seat.board', 'powder', x0 + 0.02, x1 - 0.02, y0 + 0.02, y1 - 0.02, H - t, H - 0.0595, 0, kD, SJ); }
      else box('seat', 'stainless', x0, x1, y0, y1, H - t, H, N(0.006, 0), lin(0xb4babe));
      for (const [i, x] of [[0, x0 + 0.12], [1, x1 - 0.12]]) { for (const y of [y0 + 0.05, y1 - 0.05]) rod('leg.' + i, mt, [x, y, 0], [x, y, H - t + 0.001], 0.017, kD, { n: N(10, 4) }); if (hi) rod('leg.' + i, mt, [x, y0 + 0.05, H - t - 0.0155], [x, y1 - 0.05, H - t - 0.0155], 0.0165, kD, { n: N(10, 4) }); }
      return done({ clearance: { front: 0.5, back: 0, side: 0 }, topH: H });
    },
  });

  // ---- mats -------------------------------------------------------------------------------------------------------
  // (field, border)
  const MATS = [[0x2a5aa0, 0xb02a26], [0x3a3e44, 0xb02a26], [0x2a5aa0, 0xe0b83a], [0x8a9298, 0x24508a], [0x2e6a4a, 0xb02a26], [0x24272c, 0x8a9298], [0xb02a26, 0x24272c]];
  F.family({
    id: 'matfloor', name: 'Training mats', kind: 'floor', budget: { l0: 9500, l1: 400 },
    slots: { look: ['tiles', 'border', 'ring', 'tatami'], pair: MATS.map((_, i) => 'm' + i) },
    dims: { w: () => [2.4, 18], d: () => [2.4, 18], h: () => [0.03, 0.036] },
    rules: () => [], styles: { dojo: { look: ['tiles', 'border', 'ring', 'tatami'] } }, palette: (s, r) => ({ seed: Math.floor(r() * 1e9) }), details: () => ['mat'],
    build(s, lod, m) {
      const hi = lod === 0, { box } = F.kitTools(m, hi), X1 = s.w / 2, Y1 = s.d / 2, H = s.h, [kf, kb] = MATS[+s.pair.slice(1)], A = lin(s.look === 'tatami' ? 0xb8b078 : kf), B = lin(s.look === 'tatami' ? 0xa8a068 : kb), mat = s.look === 'tatami' ? 'tatami' : 'vinyl';
      const brick = (n, mt, a, b, c, d, z0, z1, k) => m.as(n, mt, () => { const V = (e, f, g) => [e ? b : a, f ? d : c, g ? z1 : z0]; for (const [q, nn] of [[[V(0, 0, 1), V(1, 0, 1), V(1, 1, 1), V(0, 1, 1)], [0, 0, 1]], [[V(0, 1, 0), V(1, 1, 0), V(1, 0, 0), V(0, 0, 0)], [0, 0, -1]], [[V(0, 0, 0), V(1, 0, 0), V(1, 0, 1), V(0, 0, 1)], [0, -1, 0]], [[V(1, 1, 0), V(0, 1, 0), V(0, 1, 1), V(1, 1, 1)], [0, 1, 0]], [[V(0, 1, 0), V(0, 0, 0), V(0, 0, 1), V(0, 1, 1)], [-1, 0, 0]], [[V(1, 0, 0), V(1, 1, 0), V(1, 1, 1), V(1, 0, 1)], [1, 0, 0]]]) m.quad(...q, nn, k); }, SJ), tile = s.look === 'tatami' ? [0.95, 1.9] : s.w * s.d < 36 ? [0.61, 0.61] : [1, 1], nx = Math.max(1, Math.round(s.w / tile[0])), ny = Math.max(1, Math.round(s.d / tile[1])), w = s.w / nx, d = s.d / ny;
      if (!hi) { const e = s.look === 'border' || s.look === 'ring' ? 1 : 0, ix = X1 - w * e, iy = Y1 - d * e; box('mat', mat, -X1, X1, -Y1, Y1, 0, H - (e ? 0.001 : 0), 0, e ? B : A, SJ); if (e && ix > 0.3 && iy > 0.3) box('mat.field', mat, -ix, ix, -iy, iy, 0.004, H, 0, A, SJ); }
      else for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const edge = i === 0 || j === 0 || i === nx - 1 || j === ny - 1, odd = (i + j) % 2, k = s.look === 'tiles' ? (odd ? A : B) : s.look === 'tatami' ? (odd ? A : B) : edge && nx > 2 && ny > 2 ? B : A, a = -X1 + i * w, b = -Y1 + j * d, g = 0.0015;
        brick('mat', mat, a + (i ? g : 0), a + w - (i < nx - 1 ? g : 0), b + (j ? g : 0), b + d - (j < ny - 1 ? g : 0), 0, H, k);
        if (s.look === 'tatami') for (const q of [a + g + 0.0005, a + w - 0.03 - g]) brick('mat', 'fabric', q, q + 0.0295, b + g + 0.0005, b + d - g - 0.0005, 0.002, H + 0.0008, lin(kf));
      }
      // (a ring to spar in laid into it, or two: a line of the border's color)
      if (hi && s.look === 'ring') { const two = Math.max(s.w, s.d) > 1.75 * Math.min(s.w, s.d), long = s.w > s.d, r = Math.min((two ? Math.max(s.w, s.d) / 2 : Math.max(s.w, s.d)) / 2, Math.min(s.w, s.d) / 2) - 1.2; if (r > 0.7) for (const e of two ? [-1, 1] : [0]) { const o = (e * Math.max(s.w, s.d)) / 4; m.as('mat.ring', 'vinyl', () => { const n = Math.max(40, Math.ceil(r * 10)), V = []; for (let i = 0; i < n; i++) V.push((i * 2 * PI) / n); for (let i = 0; i < n; i++) { const p = V[i], q = V[(i + 1) % n], P = (t, u) => [(long ? o : 0) + Math.cos(t) * u, (long ? 0 : o) + Math.sin(t) * u]; const z0 = H - 0.004, z1 = H + 0.0012, at = (t, u, z) => [...P(t, u), z], c = Math.cos((p + (q || 2 * PI)) / 2), g = Math.sin((p + (q || 2 * PI)) / 2), kr = lin(WHITE); m.quad(at(p, r - 0.05, z1), at(p, r, z1), at(q, r, z1), at(q, r - 0.05, z1), [0, 0, 1], kr); m.quad(at(q, r - 0.05, z0), at(q, r, z0), at(p, r, z0), at(p, r - 0.05, z0), [0, 0, -1], kr); m.quad(at(p, r, z0), at(q, r, z0), at(q, r, z1), at(p, r, z1), [c, g, 0], kr); m.quad(at(q, r - 0.05, z0), at(p, r - 0.05, z0), at(p, r - 0.05, z1), at(q, r - 0.05, z1), [-c, -g, 0], kr); } }, { joint: true, sharp: true }); } }
      return done({ floor: true, clearance: { front: 0, back: 0, side: 0 } });
    },
  });

  // ---- bags -------------------------------------------------------------------------------------------------------
  const HIDE = [[0x1e1e20, 0xb02a26], [0xb02a26, 0x1e1e20], [0x6a4028, 0x3a2418], [0x24508a, 0xf0f0ec], [0x1e1e20, 0xe0b83a]];
  const hide = (s, r) => ({ bag: Math.floor(r() * HIDE.length), seed: Math.floor(r() * 1e9) });
  F.family({
    id: 'heavybag', name: 'Heavy bags', kind: 'equipment', budget: { l0: 6000, l1: 600 },
    slots: { look: ['gallows', 'bracket', 'beam', 'long'], frame: ['black', 'red', 'gray'] },
    dims: { w: (s) => ({ gallows: [0.9, 1.05], bracket: [0.5, 0.7], beam: [1.7, 2.3], long: [0.8, 0.95] })[s.look], d: (s) => ({ gallows: [0.95, 1.1], bracket: [0.75, 0.9], beam: [0.9, 1.05], long: [0.95, 1.1] })[s.look], h: () => [2.05, 2.25] },
    rules: () => [], styles: { dojo: { look: ['gallows', 'bracket', 'beam', 'long'] } }, palette: hide, details: () => ['bag', 'chain', 'frame'],
    build(s, lod, m) {
      const c = ctx(s, lod, m), T = kit(c, m), { hi, N, box, rod, x0, x1, y0, y1, H } = c, [a, b] = HIDE[s.colors.bag].map(lin), kF = lin({ black: DARK, red: 0xa02a24, gray: 0x8a9094 }[s.frame]), P = 0.032, L = s.look, tube = (n, p, q, e = P) => rod(n, 'powder', p, q, e, kF, { n: N(12, 5) });
      const hang = (x, y, long) => { const zc = H - (L === 'beam' ? 0.07 : 0.085), z1 = H - 0.36, z0 = long ? 0.22 : z1 - 1.05; T.sack('bag', x, y, z0, z1, long ? 0.15 : 0.17, a, b); T.chains('chain', x, y, z1, zc, long ? 0.15 : 0.17); };
      if (L === 'bracket') { box('frame', 'powder', -0.06, 0.06, y1 - 0.013, y1 - 0.0005, H - 0.62, H, 0, kF, WJ); for (const e of [x0 + 0.03, x1 - 0.03]) box('frame', 'powder', e - 0.03, e + 0.03, y1 - 0.013, y1 - 0.0005, H - 0.13, H - 0.01, 0, kF, WJ); const yb = y0 + 0.2; box('frame', 'powder', -0.028, 0.028, y0 + 0.0, y1 - 0.0125, H - 0.1, H - 0.045, 0, kF, SJ); rod('frame', 'powder', [0, y1 - 0.02, H - 0.57], [0, yb + 0.12, H - 0.08], 0.018, kF, { n: N(10, 4) }); for (const e of [-1, 1]) rod('frame', 'powder', [e * (x1 - 0.03), y1 - 0.02, H - 0.07], [e * 0.015, yb + 0.1, H - 0.072], 0.014, kF, { n: N(8, 4) }); hang(0, yb, false); return done(Object.assign({}, WALL, { clearance: { front: 0.9, back: 0, side: 0.2 } })); }
      if (L === 'beam') { for (const [i, x] of [[0, x0 + 0.05], [1, x1 - 0.05]]) { for (const y of [y0 + 0.05, y1 - 0.05]) tube(`frame.leg.${i}.${y > 0 ? 1 : 0}`, [x, y, 0.024], [x, y * 0.09, H - 0.064]); box('frame.foot.' + i, 'powder', x - 0.05, x + 0.05, y0, y1, 0, 0.03, 0, kF, SJ); } tube('frame', [x0, 0, H - 0.05], [x1, 0, H - 0.05], 0.04); const W = x1 - x0; for (const e of [-1, 1]) hang(e * W * 0.22, 0, false); return done({ clearance: { front: 0.8, back: 0.5, side: 0.2 } }); }
      const yp = y1 - 0.09, yb = 0; box('frame', 'powder', x0, x1, yp - 0.04, y1, 0, 0.06, 0, kF, SJ); for (const [i, x] of [[0, x0 + 0.04], [1, x1 - 0.04]]) box('frame.foot.' + i, 'powder', x - 0.035, x + 0.035, y0, yp - 0.0395, 0, 0.055, 0, kF, SJ);
      box('frame', 'powder', -0.04, 0.04, yp - 0.035, yp + 0.035, 0.0595, H, 0, kF, SJ); box('frame', 'powder', -0.035, 0.035, yb - 0.09, yp - 0.0345, H - 0.1, H - 0.03, 0, kF, SJ); rod('frame', 'powder', [0, yp - 0.02, H - 0.5], [0, yb + 0.14, H - 0.075], 0.02, kF, { n: N(10, 4) });
      if (hi) for (const e of [-1, 1]) for (let i = 0; i < 2; i++) c.lathe('frame', 'iron', [e * (x1 - 0.16), yp, 0.0595 + i * 0.041], Z, [[0, 0.085], [0.04, 0.085]], 20, lin(0x1e1e20));
      hang(0, yb, L === 'long'); return done({ clearance: { front: 0.9, back: 0, side: 0.3 } });
    },
  });
  F.family({
    id: 'standbag', name: 'Standing bags', kind: 'equipment', budget: { l0: 5000, l1: 600 },
    slots: { look: ['column', 'torso', 'ball'], base: ['black', 'gray'] },
    dims: { w: () => [0.56, 0.66], d: (s) => (s.w ? [s.w, s.w] : [0.56, 0.66]), h: (s) => (s.look === 'ball' ? [1.45, 1.6] : [1.65, 1.8]) },
    rules: () => [], styles: { dojo: { look: ['column', 'torso', 'ball'] } }, palette: hide, details: () => ['bag', 'base'],
    build(s, lod, m) {
      const c = ctx(s, lod, m), T = kit(c, m), { N, hi, Q, lathe, rod, box, H } = c, r = s.w / 2 - 0.001, [a, b] = HIDE[s.colors.bag].map(lin), kB = lin(s.base === 'black' ? 0x1c1c1e : 0x7a8084), n = N(26, 12);
      lathe('base', 'plastic', [0, 0, 0], Z, [[0, r * 0.96], [0.03, r], [0.16, r * 0.96], [0.24, r * 0.7], [0.3, r * 0.34]], n, kB); if (hi) lathe('base', 'plastic', [r * 0.62, 0, 0.225], Z, [[0, 0.03], [0.035, 0.03]], 12, lin(0xb02a26));
      if (s.look === 'column') { rod('base', 'plastic', [0, 0, 0.29], [0, 0, 0.455], 0.08, kB, { n: N(16, 8) }); T.sack('bag', 0, 0, 0.44, H, 0.18, a, b); }
      else if (s.look === 'ball') { rod('base', 'chrome', [0, 0, 0.29], [0, 0, H - 0.328], 0.022, lin(STEEL), { n: N(12, 5) }); if (hi) lathe('base', 'iron', [0, 0, 0.6], Z, Array.from({ length: 13 }, (_, i) => [i * 0.012, i % 2 ? 0.036 : 0.028]), 14, lin(DARK)); lathe('bag', 'leather', [0, 0, H - 0.34], Z, [[0, 0.05], [0.05, 0.1], [0.12, 0.132], [0.2, 0.137], [0.27, 0.115], [0.32, 0.066], [0.34, 0.02]], N(22, 10), a); if (hi) lathe('bag', 'leather', [0, 0, H - 0.18], Z, [[0, 0.1392], [0.02, 0.139]], 22, b); }
      else { const k = lin(0xc89a78); rod('base', 'plastic', [0, 0, 0.29], [0, 0, 0.9 * (H / 1.75) + 0.014], 0.06, kB, { n: N(14, 6) }); const P = [[0.9, 0.155, 0.1], [1.05, 0.15, 0.1], [1.18, 0.17, 0.115], [1.32, 0.205, 0.125], [1.42, 0.2, 0.11], [1.47, 0.12, 0.08], [1.545, 0.062, 0.062]].map(([z, x, y]) => [z * (H / 1.75), x, y]), q = N(20, 8), use = hi ? P : [P[0], P[3], P[4], P[6]], L2 = use.length - 1;
        // (oval all the way up: rings joined, closed at both ends)
        m.as('bag', 'vinyl', () => { const at = ([z, x, y], j) => { const t = (j * 2 * PI) / q; return [Math.cos(t) * x, Math.sin(t) * y, z]; }, nn = ([, x, y], j) => { const t = (j * 2 * PI) / q; return K.unit([Math.cos(t) / x, Math.sin(t) / y, 0]); }; for (let i = 0; i < L2; i++) for (let j = 0; j < q; j++) { const A = at(use[i], j), B = at(use[i], j + 1), C = at(use[i + 1], j + 1), D = at(use[i + 1], j), n0 = nn(use[i], j), n1 = nn(use[i], j + 1), mm = K.unit(K.cross(K.sub(B, A), K.sub(D, A))), u0 = j * 0.05, u1 = u0 + 0.05; m.triUV(A, B, C, mm, k, n0, n1, n1, [u0, A[2]], [u1, B[2]], [u1, C[2]]); m.triUV(A, C, D, mm, k, n0, n1, n0, [u0, A[2]], [u1, C[2]], [u0, D[2]]); } for (const [r0, up1] of [[use[0], -1], [use[L2], 1]]) for (let j = 0; j < q; j++) { const A = at(r0, j), B = at(r0, j + 1); m.triUV([0, 0, r0[0]], up1 > 0 ? A : B, up1 > 0 ? B : A, [0, 0, up1], k, null, null, null, [0, 0], A.slice(0, 2), B.slice(0, 2)); } }, { joint: true }); Q.ball('bag', 'vinyl', 0, 0, H - 0.115, 0.1149, k, N(16, 8)); }
      return done({ clearance: { front: 0.7, back: 0.3, side: 0.3 } });
    },
  });
  F.family({
    id: 'speedbag', name: 'Speed bags', kind: 'equipment', budget: { l0: 3500, l1: 400 },
    slots: { look: ['board', 'frame'], species: ['maple', 'oak'] },
    dims: { w: () => [0.6, 0.7], d: () => [0.68, 0.78], h: () => [2.0, 2.15] },
    rules: () => [], styles: { dojo: { look: ['board', 'frame'] } }, palette: (s, r) => Object.assign(palette(s, r), hide(s, r)), details: () => ['bag', 'board', 'frame'],
    build(s, lod, m) {
      const c = ctx(s, lod, m), { N, hi, box, rod, lathe, x0, x1, y0, y1, H, kW } = c, [a] = HIDE[s.colors.bag].map(lin), kF = lin(DARK), r = s.w / 2 - 0.001, yc = y0 + r + 0.001, zp = H - 0.05;
      lathe('board', s.species, [0, yc, zp], Z, [[0, r - 0.004], [0.004, r], [0.031, r], [0.035, r - 0.004]], N(34, 8), kW);
      if (s.look === 'board') { box('frame.back', s.species, x0 + 0.05, x1 - 0.05, y1 - 0.03, y1 - 0.0005, H - 0.6, H, 0, dim(kW, 0.85), Object.assign({}, WJ, UP)); for (const e of [-1, 1]) { rod('frame', 'powder', [e * 0.2, y1 - 0.02, H - 0.5], [e * 0.2, yc + 0.02, zp + 0.004], 0.014, kF, { n: N(8, 4) }); box('frame', 'powder', e * 0.2 - 0.02, e * 0.2 + 0.02, yc - 0.02, y1 - 0.029, zp + 0.0345, H - 0.003, 0, kF, SJ); } }
      else { for (const e of [-1, 1]) { box('frame', 'powder', e * 0.2 - 0.025, e * 0.2 + 0.025, y1 - 0.02, y1 - 0.0005, H - 0.55, H, 0, kF, WJ); box('frame', 'powder', e * 0.2 - 0.02, e * 0.2 + 0.02, yc - 0.05, y1 - 0.0195, zp + 0.0345, H - 0.003, 0, kF, SJ); rod('frame', 'powder', [e * 0.2, y1 - 0.015, H - 0.5], [e * 0.2, yc + 0.02, zp + 0.004], 0.012, kF, { n: N(8, 4) }); } }
      if (hi) lathe('frame.swivel', 'chrome', [0, yc, zp - 0.04], Z, [[0, 0.012], [0.02, 0.018], [0.0405, 0.03]], 12, lin(STEEL));
      lathe('bag', 'leather', [0, yc, zp - (hi ? 0.31 : 0.31)], Z, [[0, 0.03], [0.02, 0.066], [0.06, 0.09], [0.11, 0.094], [0.17, 0.072], [0.23, 0.036], [0.272, 0.014]], N(20, 6), a); if (!hi) rod('frame.swivel', 'powder', [0, yc, zp - 0.05], [0, yc, zp + 0.001], 0.02, kF, { n: 4 });
      return done(Object.assign({}, WALL, { clearance: { front: 0.6, back: 0, side: 0.1 } }));
    },
  });

  // ---- on the walls of a dojo -------------------------------------------------------------------------------------
  F.family({
    id: 'dojowall', name: 'Martial arts wall racks', kind: 'shelving', budget: { l0: 72000, l1: 2200 },
    slots: Object.assign({ kind: ['weapons', 'belts', 'pads', 'gear'], look: ['board', 'slats', 'frame', 'cabinet'] }, WOODY),
    dims: { w: () => [0.8, 2.2], d: () => [0.28, 0.36], h: () => [1.75, 2.1] },
    rules: () => [], styles: { dojo: { look: ['board', 'slats', 'frame', 'cabinet'] } }, palette,
    details: (s) => [{ board: 'board', slats: 'slat', frame: 'post', cabinet: 'case' }[s.look], { weapons: 'staff', belts: 'belt', pads: 'pad', gear: 'shelf' }[s.kind]],
    build(s, lod, m) {
      const c = ctx(s, lod, m), { hi, N, R, Q, box, rod, lathe, x0, x1, y0, y1, W, H, bm, kB, kW, up, al } = c, sp = s.species, cab = s.look === 'cabinet', zl = cab ? 0.62 : 0.5, zh = H - (cab ? 0.05 : 0.04), yb = y1 - 0.03, kD = lin(DARK), M = cab ? 0.05 : 0.04, a = x0 + M, b = x1 - M;
      if (s.look === 'board') { box('board', bm, x0, x1, y1 - 0.0295, y1 - 0.0005, zl - 0.03, H, 0, kB, Object.assign({}, up, WJ)); if (hi) for (const [p, q] of [[zl - 0.0295, zl + 0.012], [H - 0.042, H - 0.0005]]) box('board.trim', sp, x0 + 0.0005, x1 - 0.0005, y1 - 0.0447, y1 - 0.0286, p, q, 0, dim(kW, 0.8), al); }
      else if (s.look === 'slats') { const n = N(Math.round((H - zl) / 0.1), 1), h = (H - zl + 0.03) / n; for (let i = 0; i < n; i++) box('slat.' + i, sp, x0, x1, y1 - 0.0295, y1 - 0.012, zl - 0.03 + i * h + (i ? 0.007 : 0), zl - 0.03 + (i + 1) * h - (i < n - 1 ? 0.007 : 0), 0, dim(kW, 0.9 + 0.05 * (i % 3)), al); for (const x of [x0 + 0.08, x1 - 0.12]) box('slat.rail', sp, x, x + 0.04, y1 - 0.0125, y1 - 0.0005, zl - 0.02, H - 0.01, 0, dim(kW, 0.7), Object.assign({}, up, WJ)); }
      else if (s.look === 'frame') { for (const [i, x] of [[0, x0], [1, x1 - 0.045]]) { box('post.' + i, sp, x, x + 0.045, yb - 0.015, y1 - 0.0005, 0, H, N(0.004, 0), kW, UP); box('post.foot.' + i, sp, x + 0.002, x + 0.043, y0, yb - 0.0145, 0, 0.05, N(0.004, 0), kW); } const n = 5; for (let i = 0; i < n; i++) box('post.rail.' + i, sp, x0 + 0.0445, x1 - 0.0445, yb, y1 - 0.006, zl + 0.02 + ((zh - zl - 0.09) * i) / (n - 1), zl + 0.075 + ((zh - zl - 0.09) * i) / (n - 1), 0, dim(kW, 0.92), al); }
      else { for (const [i, x] of [[0, x0], [1, x1 - 0.03]]) box('case.side.' + i, bm, x, x + 0.03, y0, y1 - 0.0005, 0, H - 0.0295, 0, kB, up); box('case.top', bm, x0, x1, y0, y1 - 0.0005, H - 0.03, H, 0, kB, al); box('case.back', bm, x0 + 0.0295, x1 - 0.0295, y1 - 0.0295, y1 - 0.001, 0.0705, H - 0.0295, 0, dim(kB, 0.85), up); box('case.base', bm, x0 + 0.0295, x1 - 0.0295, y0 + 0.02, y1 - 0.029, 0.07, 0.56, 0, kB, al); box('case.kick', 'powder', x0 + 0.03, x1 - 0.03, y0 + 0.05, y1 - 0.03, 0, 0.0705, 0, kD, SJ); const n = Math.max(1, Math.round(W / 0.6)), w = (W - 0.07) / n; if (hi) for (let i = 0; i < n; i++) for (const z of [0.08, 0.32]) { const p = x0 + 0.035 + i * w + 0.004; box('case.drawer', bm, p, p + w - 0.008, y0 + 0.006, y0 + 0.0205, z, z + 0.23, 0, dim(kB, 1.06), SJ); rod('case.pull', 'iron', [p + w / 2 - 0.05, y0 - 0.0, z + 0.16], [p + w / 2 + 0.05, y0 - 0.0, z + 0.16], 0.006, kD, { n: 6 }); if (hi) for (const e of [-0.04, 0.04]) rod('case.pull', 'iron', [p + w / 2 + e, y0 - 0.0, z + 0.16], [p + w / 2 + e, y0 + 0.007, z + 0.16], 0.004, kD, { n: 5 }); } }
      const pegs = (z, xs, out = 0.075) => { if (hi) for (const x of xs) rod('peg', sp, [x, yb + 0.012, z - 0.026], [x, yb - out, z - 0.02], 0.009, dim(kW, 0.75), { n: 7 }); }, L = b - a - 0.02, mid = (a + b) / 2;
      if (s.kind === 'weapons') {
        // (staffs and wooden swords laid across pegs, the shorter things between)
        const fr = s.look === 'frame', rows = fr ? 5 : Math.max(4, Math.floor((zh - zl) / 0.2)), KW = [0xd8b080, 0x7a4a2a, 0x2a2420, 0xb07840], off = Math.floor(R() * 4);
        if (!hi) for (const u of [-L * 0.22, L * 0.22]) box('peg', sp, mid + u - 0.025, mid + u + 0.025, yb - 0.05, yb + 0.012, zl + 0.05, H - 0.004, 0, dim(kW, 0.75), SJ);
        for (let i = 0; i < rows; i++) {
          const z = fr ? zl + 0.0735 + ((zh - zl - 0.09) * i) / (rows - 1) : zl + 0.1 + ((zh - zl - 0.2) * i) / (rows - 1), y = yb - 0.045, what = ['staff', 'sword', 'sticks', 'sword', 'chain'][(i + off) % 5], k = lin(KW[(i + off) % 4]);
          if (i === 0 || what === 'staff') { rod('staff.' + i, 'maple', [mid - L / 2, y, z], [mid + L / 2, y, z], 0.0145, k, { n: N(10, 4) }); pegs(z, [mid - L * 0.3, mid + L * 0.3]); }
          else if (what === 'sword') { const l = Math.min(1.02, L), g = l * 0.27, n = N(5, 1), at = (t) => 0.05 * 4 * (t - 0.5) * (t - 0.5) * (l / 1.02); for (let j = 0; j < n; j++) { const p = j / n, q = (j + 1) / n, u = (t) => -l / 2 + t * l; Q.poly(`sword.${i}.${j}`, 'maple', [mid, y, z - 0.012], X, Z, [[u(p), at(p) - 0.014], [u(q), at(q) - 0.014], [u(q), at(q) + 0.014 - (j === n - 1 ? 0.01 : 0)], [u(p), at(p) + 0.014]], 0.022, p < 0.25 ? dim(k, 0.7) : k); } if (hi) lathe(`sword.${i}.1`, 'leather', [mid - l / 2 + g, y, z - 0.012 + at(0.27)], X, [[0, 0.034], [0.007, 0.034]], 14, kD); pegs(z, [mid - l * 0.26, mid + l * 0.26]); }
          else if (what === 'sticks') { for (const e of [-1, 1]) { const l = Math.min(0.6, L / 2 - 0.04); rod('staff.' + i, 'maple', [mid + e * (l / 2 + 0.03) - l / 2, y, z], [mid + e * (l / 2 + 0.03) + l / 2, y, z], 0.013, k, { n: N(10, 4) }); pegs(z, [mid + e * (l / 2 + 0.03) - l * 0.28, mid + e * (l / 2 + 0.03) + l * 0.28]); } }
          else for (const e of [-1, 1]) { const x = mid + e * L * 0.22, l = 0.15, dz = fr ? 0.045 : 0; for (const f of [-1, 1]) rod('staff.' + i, 'maple', [x + f * 0.035, y, z - l - 0.02 - dz], [x + f * 0.035, y, z + 0.06 - dz], 0.014, k, { n: N(8, 4) }); rod('staff.cord.' + i, 'iron', [x - 0.036, y + 0.0011, z + 0.037 - dz], [x + 0.036, y + 0.0011, z + 0.037 - dz], 0.0052, kD, { n: 5 }); pegs(z + 0.045 - dz, [x], 0.06); }
        }
      } else if (s.kind === 'belts') {
        // (the ranks in their order, white to black)
        const rows = zh - zl > 1.15 ? 2 : 1, h = (zh - zl) / rows, n = Math.max(4, Math.floor(L / 0.12));
        for (let j = 0; j < rows; j++) { const z = zh - 0.07 - j * h, y = yb - 0.06; rod('belt.rail.' + j, sp, [a, y, z], [b, y, z], 0.0125, dim(kW, 0.8), { n: N(22, 3) }); for (const x of [a + 0.05, b - 0.05]) box('belt.arm', sp, x - 0.012, x + 0.012, y - 0.004, s.look === 'slats' ? y1 - 0.0293 : yb + 0.002, z - 0.018, z + 0.018, 0, dim(kW, 0.8), SJ); for (let i = 0; i < n; i++) { const x = a + 0.1 + ((b - a - 0.2) * i) / (n - 1), kk = lin(BELTS[Math.min(8, Math.floor((i / n) * 9))]), l = Math.min(h - 0.14, 0.42 + 0.1 * R()); box('belt.' + (j * n + i), 'fabric', x - 0.021, x + 0.021, y - 0.018, y + 0.018, z - 0.06, z + 0.0175, N(0.007, 0), kk, JR); box('belt.' + (j * n + i), 'fabric', x - 0.02, x + 0.02, y - 0.0175, y - 0.0095, z - l, z - 0.05, 0, kk, SJ); if (hi) box('belt.' + (j * n + i), 'fabric', x - 0.02, x + 0.02, y + 0.0095, y + 0.0175, z - l * 0.88, z - 0.05, 0, dim(kk, 0.88), SJ); } }
      } else if (s.kind === 'pads') {
        const zt = zh - 0.06, zp = zt - 0.62, n = Math.max(2, Math.floor(L / 0.46)), w = L / n, pq = Math.min(1, (w - 0.01) / 0.43), kk = [RED, BLUE, 0x1e1e20];
        const SM = F.small(m), LJ = (nm, mt, p9, ax, prof, q9, k9) => lathe(nm, mt, p9, ax, prof, q9, k9, { as: { joint: true } }), tube9 = (nm, mt, pts, r9, k9, up9 = Y) => m.as(nm, mt, () => K.sweepPath(m, pts, K.circle(r9, 6), k9, up9, {}), { joint: true }), loop9 = (nm, y9, cx, cz, hw, hh, e9, r9, k9) => m.as(nm, 'fabric', () => { const q9 = 32, pt = (j) => { const t = (j / q9) * PI * 2, sg = (v) => Math.sign(v) * Math.pow(Math.abs(v), e9); return [cx + hw * sg(Math.cos(t)), y9, cz + hh * sg(Math.sin(t))]; }; K.sweepPath(m, Array.from({ length: q9 }, (_, j) => pt(j)), K.circle(r9, 5), k9, Y, { closed: true }); }, { joint: true });
        // (kick shields: thick pads gone round at the edges, piped seams, a sewn target, carrying straps, hung by a loop)
        const V9 = [0, 0.006, 0.02, 0.045, 0.08, 0.13, 0.25, 0.5, 0.75, 0.87, 0.92, 0.955, 0.98, 0.994, 1]; if (hi) for (let i = 0; i < n; i++) { const x = a + 0.01 + w * (i + 0.5), k = lin(kk[(i + s.colors.seed) % 3]), yc = yb - 0.072, h9 = zt - zp - 0.02, nm = 'pad.' + i, zc = (zp + zt) / 2 - 0.01, face9 = (i + s.colors.seed) % 2; SM.puff(nm, 'vinyl', x, yc, zp, 0.36 * pq, 0.135, h9, k, { sq: 0.36, bulge: 0.05, r: 0.13, crown: 0.012, q: 36, v: V9 }); SM.puff(nm, 'vinyl', x, yc - 0.012, zp + 0.075, 0.262 * pq, 0.122, h9 - 0.15, lin(WHITE), { sq: 0.4, bulge: 0.05, r: 0.2, crown: 0.004, q: 32, v: V9 });
          const fy = yc - 0.012 - 0.061 * 1.05 - 0.0005; for (const [r0, k9, e] of [[0.092, k, 0], [0.06, lin(WHITE), 1]]) LJ(nm, 'vinyl', [x, fy + 0.004 - e * 0.0006, zc], FW, [[0, r0], [0.0036, r0 - 0.0004], [0.0044, r0 - 0.0018]], 26, k9); if (face9) for (const g of [-1, 1]) LJ(nm, 'vinyl', [x, fy + 0.0045, zc + g * 0.155], FW, [[0, 0.018], [0.0028, 0.018], [0.0036, 0.0165]], 14, k); else for (const g of [-1, 1]) box(nm, 'vinyl', x - 0.07, x + 0.07, fy + 0.0006, fy + 0.012, zc + g * 0.15 - 0.011, zc + g * 0.15 + 0.011, 0.003, k, JR);
          loop9(nm, yc - 0.041, x, zc, 0.171 * pq, h9 / 2 - 0.022, 0.42, 0.0042, dim(k, 0.6)); loop9(nm, yc + 0.03, x, zc, 0.177 * pq, h9 / 2 - 0.014, 0.42, 0.0042, dim(k, 0.6)); for (const g of [-1, 1]) for (const v of [-0.13, 0.13]) tube9(nm, 'fabric', [[x + g * 0.176 * pq, yc + 0.012, zc + v - 0.075], [x + g * 0.2 * pq, yc + 0.006, zc + v - 0.05], [x + g * 0.206 * pq, yc + 0.004, zc + v], [x + g * 0.2 * pq, yc + 0.006, zc + v + 0.05], [x + g * 0.176 * pq, yc + 0.012, zc + v + 0.075]], 0.0075, lin(0x1c1c1e), X); tube9(nm, 'fabric', [[x - 0.03, yb - 0.04, zp + h9 - 0.004], [x - 0.022, yb - 0.03, zt + 0.016], [x, yb - 0.026, zt + 0.026], [x + 0.022, yb - 0.03, zt + 0.016], [x + 0.03, yb - 0.04, zp + h9 - 0.004]], 0.006, lin(0x1c1c1e)); rod('peg', 'iron', [x, yb + 0.004, zt + 0.016], [x, yb - 0.05, zt + 0.02], 0.0055, kD, { n: 8 }); }
        // (kicking paddles under them where the rack goes on down: two leather leaves on a wrapped grip, hung by their cords)
        const z4 = zp - 0.565; if (z4 - 0.18 > zl - 0.03) { const q4 = Math.max(3, Math.floor(L / 0.3)); if (s.look === 'frame') box('post.rail.p', sp, x0 + 0.0438, x1 - 0.0438, yb + 0.0006, y1 - 0.0066, z4 + 0.17, z4 + 0.23, 0, dim(kW, 0.92), al); for (let i = 0; i < q4; i++) { const x = a + 0.01 + (L * (i + 0.5)) / q4, k = lin([RED, 0x1e1e20, BLUE, 0xd8a02c][(i + s.colors.seed) % 4]), nm = 'pad.paddle.' + i; if (!hi) { box(nm, 'leather', x - 0.075, x + 0.075, yb - 0.05, yb + 0.001, z4 - 0.18, z4 + 0.2, 0, k, SJ); continue; } for (const [y9, k9, dz] of [[yb - 0.014, dim(k, 0.8), 0], [yb - 0.037, k, -0.006]]) SM.puff(nm, 'leather', x, y9, z4 - 0.17 + dz, 0.15, 0.021, 0.23, k9, { sq: 0.8, bulge: 0.04, r: 0.36, taper: 0.22, q: 26, v: [0, 0.01, 0.035, 0.08, 0.15, 0.24, 0.36, 0.5, 0.7, 0.86, 0.95, 1] }); loop9(nm, yb - 0.0482, x, z4 - 0.06, 0.054, 0.082, 0.95, 0.0018, dim(k, 0.55)); LJ(nm, 'leather', [x, yb - 0.0465, z4 - 0.066], FW, [[0, 0.02], [0.003, 0.0197], [0.0038, 0.0186]], 18, lin(WHITE)); LJ(nm, 'fabric', [x, yb - 0.025, z4 + 0.04], Z, [[0, 0.02], [0.012, 0.0215], [0.02, 0.0165], [0.1, 0.0155], [0.108, 0.019], [0.118, 0.018], [0.121, 0.012]], 14, lin(0x1c1c1e)); for (let e = 0; e < 5; e++) m.as(nm, 'fabric', () => K.torus(m, [x, yb - 0.025, z4 + 0.07 + e * 0.015], Z, 0.0155, 0.0016, 12, 4, lin(0x3a3a3e)), { joint: true }); tube9(nm, 'fabric', [[x - 0.006, yb - 0.025, z4 + 0.157], [x - 0.013, yb - 0.022, z4 + 0.18], [x, yb - 0.02, z4 + 0.206], [x + 0.013, yb - 0.022, z4 + 0.18], [x + 0.006, yb - 0.025, z4 + 0.157]], 0.0028, lin(0x1c1c1e)); rod('peg', 'iron', [x, yb + 0.004, z4 + 0.196], [x, yb - 0.04, z4 + 0.2], 0.005, kD, { n: 8 }); } }
        if (!hi) for (let i = 0; i < n; i++) { const x = a + 0.01 + w * (i + 0.5), k = lin(kk[(i + s.colors.seed) % 3]), y = yb - 0.075; box('pad.' + i, 'vinyl', x - 0.18 * pq, x + 0.18 * pq, y - 0.065, yb + 0.001, zp, zt, N(0.03, 0), k, JR); if (hi) { box('pad.' + i, 'vinyl', x - 0.12, x + 0.12, y - 0.0685, y - 0.063, zp + 0.1, zt - 0.1, 0, lin(WHITE), SJ); lathe('pad.' + i, 'vinyl', [x, y - 0.068, (zp + zt) / 2], FW, [[0, 0.075], [0.003, 0.075]], 18, k); } }
        const q = Math.max(3, Math.floor(L / 0.27)), z = zp - 0.22; if (s.look === 'frame') box('post.rail.m', sp, x0 + 0.0438, x1 - 0.0438, yb + 0.0006, y1 - 0.0066, z - 0.03, z + 0.03, 0, dim(kW, 0.92), al); for (let i = 0; i < q; i++) { const x = a + 0.01 + (L * (i + 0.5)) / q, k = lin([0x1e1e20, 0xb02a26, 0x244a8a][((i >> 1) + s.colors.seed) % 3]);
          // (focus mitts hung in pairs: a round padded face leaning in at the wrist, stitched creases, a dot to hit, the cuff and its strap)
          if (hi) { const nm = 'pad.mitt.' + i, yc = yb - 0.034, e = i % 2 ? 1 : -1, z0 = z - 0.115, dk = dim(k, 0.55); SM.puff(nm, 'leather', x, yc, z0 + 0.035, 0.158, 0.066, 0.17, k, { sq: 0.72, bulge: 0.08, r: 0.34, taper: -0.16, crown: 0.004, q: 26 }); SM.puff(nm, 'leather', x, yc + 0.004, z0, 0.092, 0.056, 0.06, dim(k, 0.86), { sq: 0.6, bulge: 0.03, r: 0.16, crown: 0.002, q: 20 }); const fy = yc - 0.0365; LJ(nm, 'leather', [x, fy + 0.0045, z + 0.012], FW, [[0, 0.026], [0.003, 0.0258], [0.004, 0.0246]], 20, lin(WHITE)); m.as(nm, 'leather', () => K.torus(m, [x, fy + 0.004, z + 0.012], Y, 0.041, 0.0017, 24, 5, dk), { joint: true }); loop9(nm, yc - 0.0285, x, z + 0.008, 0.0735, 0.0725, 0.86, 0.0022, dk); box(nm, 'fabric', x - 0.0485, x + 0.0485, yc - 0.0275, yc + 0.02, z0 + 0.016, z0 + 0.04, 0.004, lin(0x1c1c1e), JR); box(nm, 'fabric', x + e * 0.02 - 0.013, x + e * 0.02 + 0.013, yc - 0.0305, yc - 0.02, z0 + 0.018, z0 + 0.038, 0.002, lin(0xd8d4cc), JR); tube9(nm, 'leather', [[x + e * 0.062, yc + 0.004, z - 0.03], [x + e * 0.092, yc - 0.002, z - 0.012], [x + e * 0.096, yc - 0.002, z + 0.014], [x + e * 0.084, yc + 0.002, z + 0.034]], 0.013, dim(k, 0.9), Y); tube9(nm, 'fabric', [[x - 0.012, yb - 0.02, z + 0.075], [x, yb - 0.014, z + 0.112], [x + 0.012, yb - 0.02, z + 0.075]], 0.004, lin(0x1c1c1e)); rod('peg', 'iron', [x, yb + 0.004, z + 0.104], [x, yb - 0.04, z + 0.108], 0.005, kD, { n: 8 }); continue; }
          lathe('pad.mitt.' + i, 'leather', [x, yb + 0.001, z], FW, [[0, 0.095], [0.05, 0.1], [0.07, 0.085], [0.075, 0.05]], N(16, 7), k); if (hi) lathe('pad.mitt.' + i, 'leather', [x, yb - 0.072, z], FW, [[0, 0.03], [0.004, 0.03]], 12, lin(WHITE)); }
      } else {
        const rows = Math.max(3, Math.round((zh - zl) / 0.4)), h = (zh - zl) / rows, y2 = yb + 0.001, y3 = y0 + 0.03;
        for (let j = 0; j < rows; j++) {
          const z = zl + 0.02 + j * h; box('shelf.' + j, sp, a - 0.005, b + 0.005, y3, y2, z - 0.022, z, 0, kW, al); if (hi && !cab) for (const x of [a + 0.08, b - 0.08]) box('shelf.arm', 'powder', x - 0.008, x + 0.008, y3 + 0.05, y2 - 0.0008, z - 0.05, z - 0.0215, 0, kD, SJ);
          const what = (j + s.colors.seed) % 3, st = [0.21, 0.27, 0.2][what], n = Math.max(1, Math.floor((b - a) / st)), y = (y3 + y2) / 2 - 0.02;
          for (let i = 0; i < n; i++) { const x = a + ((b - a) * (i + 0.5)) / n, k = lin([RED, BLUE, 0x1e1e20, 0xe8e6e0][(i >> 1) % 4 ? (i >> 1) % 4 : j % 4]); const G9 = (nm, mt, o9, ax, prof, q, kk) => lathe(nm, mt, o9, ax, prof, q, kk, { as: { joint: true } }), kl = (i >> 1) % 4 === 3 || (!((i >> 1) % 4) && j % 4 === 3) ? lin(0xb02a26) : lin(WHITE);
            // (boxing gloves standing on their cuffs, thumbs in, a strap round the wrist)
            if (what === 0) { for (const e of [-1, 1]) { const u = x + e * 0.05, y9 = y; if (!hi) { box('goods', 'leather', u - 0.045, u + 0.045, y9 - 0.05, y9 + 0.05, z - 0.0005, z + 0.2, 0, k, SJ); continue; } G9('goods', 'leather', [u, y9, z - 0.0005], Z, [[0, 0.036], [0.004, 0.041], [0.06, 0.038], [0.072, 0.036], [0.082, 0.039], [0.105, 0.0465], [0.14, 0.049], [0.172, 0.0465], [0.193, 0.034], [0.202, 0.012]], 16, k); G9('goods', 'fabric', [u, y9, z + 0.018], Z, [[0, 0.041], [0.002, 0.0432], [0.036, 0.0415], [0.038, 0.0392]], 16, kl); box('goods', 'fabric', u - 0.011, u + 0.011, y9 - 0.0475, y9 - 0.038, z + 0.025, z + 0.05, 0.003, dim(kl, 0.8), JR); G9('goods', 'leather', [u - e * 0.031, y9 - 0.026, z + 0.076], K.unit([-e * 0.12, -0.2, 1]), [[0, 0.013], [0.012, 0.0185], [0.045, 0.0195], [0.063, 0.0135], [0.068, 0.004]], 10, dim(k, 0.93)); m.as('goods', 'leather', () => K.torus(m, [u, y9, z + 0.158], [0, 0.28, 1], 0.0486, 0.0016, 18, 4, dim(k, 0.6)), { joint: true }); } }
            // (a headguard: a shell open at the face, a brow, cheeks, a cup for the chin, its strap; dark inside)
            else if (what === 1) { if (!hi) { box('goods', 'vinyl', x - 0.09, x + 0.09, y - 0.09, y + 0.09, z - 0.0005, z + 0.215, 0, k, SJ); } else { const c9 = [x, y, z + 0.108]; Q.ball('goods', 'felt', x, y + 0.006, z + 0.112, 0.084, lin(0x141416), 12); F.sheet(m, hi, 'goods', 'vinyl', (u, v) => { const a9 = -PI / 2 + 0.95 + u * (2 * PI - 1.9), t = -1.15 + v * 1.85; return [c9[0] + Math.cos(a9) * Math.cos(t) * 0.1, c9[1] + Math.sin(a9) * Math.cos(t) * 0.106, c9[2] + Math.sin(t) * 0.1]; }, k, { nu: 20, nv: 7, t: 0.014 }); G9('goods', 'vinyl', [x, y, z + 0.158], Z, [[0, 0.09], [0.004, 0.096], [0.018, 0.092], [0.034, 0.076], [0.046, 0.05], [0.052, 0.022]], 20, k); G9('goods', 'vinyl', [x, y, z + 0.146], Z, [[0, 0.094], [0.004, 0.1015], [0.012, 0.103], [0.02, 0.1015], [0.024, 0.094]], 20, kl); for (const e of [-1, 1]) { G9('goods', 'vinyl', [x + e * 0.066, y - 0.064, z + 0.03], Z, [[0, 0.01], [0.006, 0.0185], [0.02, 0.0245], [0.06, 0.0265], [0.1, 0.024], [0.128, 0.018]], 14, k); G9('goods', 'vinyl', [x + e * 0.094, y + 0.012, z + 0.1], [e, 0, 0], [[0, 0.026], [0.014, 0.026], [0.018, 0.02]], 12, dim(k, 0.86)); rod('goods', 'fabric', [x + e * 0.05, y - 0.066, z + 0.052], [x + e * 0.012, y - 0.072, z + 0.017], 0.006, lin(0x1c1c1e), { n: 6 }); } G9('goods', 'vinyl', [x - 0.052, y - 0.066, z + 0.0215], X, [[0, 0.01], [0.006, 0.0175], [0.02, 0.0215], [0.084, 0.0215], [0.098, 0.0175], [0.104, 0.01]], 14, dim(k, 0.92)); } }
            // (shin guards: a curved shell with ribs, its foot flap, two straps round the back)
            else for (const e of [-1, 1]) { const u = x + e * 0.046, h9 = Math.min(0.29, h - 0.07); if (!hi) { box('goods', 'vinyl', u - 0.038, u + 0.038, y - 0.045, y + 0.03, z - 0.0005, z + h9, 0, k, SJ); continue; } F.sheet(m, hi, 'goods', 'vinyl', (a9, v) => { const t = (a9 - 0.5) * 2.7, r9 = 0.034 + 0.007 * v; return [u + Math.sin(t) * r9, y - Math.cos(t) * r9 * 1.15 - 0.004 * Math.sin(v * PI), z + 0.034 + v * (h9 - 0.036)]; }, k, { nu: 10, nv: 6, t: 0.011 }); for (const g of [-0.45, 0, 0.45]) m.as('goods', 'vinyl', () => K.sweepPath(m, [0.1, 0.35, 0.65, 0.92].map((v) => { const r9 = 0.034 + 0.007 * v + 0.0035; return [u + Math.sin(g) * r9, y - Math.cos(g) * r9 * 1.15 - 0.004 * Math.sin(v * PI) - 0.003, z + 0.034 + v * (h9 - 0.036)]; }), K.circle(0.0062, 7), kl, [1, 0, 0]), { joint: true }); G9('goods', 'vinyl', [u, y - 0.036, z - 0.0005], Z, [[0, 0.031], [0.004, 0.0345], [0.016, 0.034], [0.028, 0.027], [0.036, 0.016], [0.0385, 0.005]], 14, dim(k, 0.94)); for (const v of [0.3, 0.74]) m.as('goods', 'fabric', () => K.torus(m, [u, y + 0.002, z + h9 * v], [0, 0, 1], 0.0345 + 0.007 * v, 0.0055, 16, 5, lin(0x1c1c1e)), { joint: true }); } }
        }
      }
      void knobless; return done(WALL);
    },
  });
  const knobless = 0;
  F.family({
    id: 'dojobanner', name: 'Dojo banners', kind: 'decor', budget: { l0: 5000, l1: 400 },
    slots: { look: ['scroll', 'pennants', 'flags', 'crest'], tone: ['red', 'blue', 'black', 'green'] },
    dims: { w: (s) => ({ scroll: [0.42, 0.55], pennants: [1.4, 2.2], flags: [1.2, 1.8], crest: [0.7, 0.95] })[s.look], d: () => [0.04, 0.05], h: (s) => ({ scroll: [1.0, 1.25], pennants: [0.45, 0.55], flags: [0.8, 1.0], crest: s.w ? [s.w, s.w] : [0.7, 0.95] })[s.look] },
    rules: () => [], styles: { dojo: { look: ['scroll', 'pennants', 'flags', 'crest'] } }, palette: (s, r) => ({ seed: Math.floor(r() * 1e9) }), details: (s) => [{ scroll: 'paper', pennants: 'cloth', flags: 'cloth', crest: 'disc' }[s.look]],
    build(s, lod, m) {
      const c = ctx(s, lod, m), { hi, N, R, Q, box, rod, lathe, x0, x1, y0, y1, W, H } = c, k = lin({ red: RED, blue: BLUE, black: 0x1e1e20, green: 0x2e6a4a }[s.tone]), kw = lin(WHITE), wd = lin(0x4a2a1a), yc = (y0 + y1) / 2;
      // an ink stroke from p to q, thick then thin
      const ink = (y, p, q, t, kk) => { const d = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(...d), n = [-d[1] / l, d[0] / l], P = (e, f) => [p[0] + d[0] * e + n[0] * t * f, p[1] + d[1] * e + n[1] * t * f]; Q.poly('paper.ink', 'felt', [0, y, 0], X, Z, [P(0, -0.6), P(0.25, -1), P(1, -0.35), P(1, 0.35), P(0.3, 0.9), P(0.02, 0.5)], 0.003, kk); };
      if (s.look === 'scroll') { box('paper.cloth', 'fabric', x0 + 0.03, x1 - 0.03, yc - 0.002, yc + 0.0025, 0.02, H - 0.012, 0, k, WJ); box('paper', 'paper', x0 + 0.07, x1 - 0.07, yc - 0.0055, yc - 0.0015, 0.16, H - 0.15, 0, lin(0xf0e8d4), SJ); for (const z of [0.0185, H - 0.0145]) rod('rod', 'walnut', [x0, yc, z], [x1, yc, z], z < 0.1 ? 0.018 : 0.014, wd, { n: N(10, 4) }); if (hi) { const e = (W - 0.2) / 2; for (const f of [0.3, 0.55, 0.78]) { const z = H * f, v = R(); ink(yc - 0.0065, [-e, z + 0.05], [e, z + 0.065], 0.013, lin(0x1a1816)); ink(yc - 0.0078, [0.02 - 0.04 * v, z + 0.11], [-e * 0.8, z - 0.06], 0.012, lin(0x1c1a18)); ink(yc - 0.0091, [e * 0.1, z + 0.035], [e * 0.9, z - 0.065], 0.014, lin(0x181614)); } box('paper.seal', 'felt', e - 0.035, e, yc - 0.0084, yc - 0.005, 0.185, 0.22, 0, lin(RED), SJ); } }
      else if (s.look === 'pennants') { rod('rod', 'iron', [x0, yc, H - 0.012], [x1, yc, H - 0.012], 0.0095, lin(DARK), { n: N(8, 4), as: { wall: true } }); const n = Math.max(4, Math.round(W / 0.26)), w = W / n; for (let i = 0; i < n; i++) { const a = x0 + i * w + 0.008, b = a + w - 0.016; Q.poly('cloth.' + i, 'fabric', [0, yc, 0], X, Z, [[(a + b) / 2, 0.001], [b, H - 0.02], [a, H - 0.02]], 0.004, i % 2 ? kw : k); if (hi) lathe('cloth.' + i, 'felt', [(a + b) / 2, yc - 0.0015, H * 0.68], FW, [[0, w * 0.17], [0.0025, w * 0.17]], 14, i % 2 ? k : kw); } }
      else if (s.look === 'flags') { const n = 3, w = W / n; rod('rod', 'walnut', [x0, yc, H - 0.013], [x1, yc, H - 0.013], 0.012, wd, { n: N(10, 4), as: { wall: true } }); for (let i = 0; i < n; i++) { const a = x0 + i * w + 0.025, b = a + w - 0.05, kk = i === 1 ? kw : k;  box('cloth.' + i, 'fabric', a, b, yc - 0.002, yc + 0.002, 0, H - 0.01, 0, kk, SJ); if (hi) { const x = (a + b) / 2, z = H * 0.55, r = w * 0.27, k2 = i === 1 ? k : kw; if (i === 1) { lathe('cloth.' + i, 'felt', [x, yc - 0.0015, z], FW, [[0, r], [0.0025, r]], 26, k2); lathe('cloth.' + i, 'felt', [x, yc - 0.0038, z], FW, [[0, r * 0.62], [0.0022, r * 0.62]], 22, kk); } else for (const e of [-1, 0, 1]) box('cloth.' + i, 'felt', x - r, x + r, yc - 0.004, yc - 0.0015, z + e * r * 0.75 - 0.022, z + e * r * 0.75 + 0.022, 0, k2, SJ); box('cloth.hem', 'felt', a + 0.0005, b - 0.0005, yc - 0.0035, yc + 0.0032, 0.0305, 0.055, 0, k2, SJ); } } }
      else { const r = W / 2 - 0.002, z = H / 2; lathe('disc', 'walnut', [0, y1 - 0.001, z], FW, [[0, r], [0.02, r], [0.026, r - 0.01]], N(36, 14), wd, { as: { wall: true } }); lathe('disc.face', 'gloss', [0, y1 - 0.0265, z], FW, [[0, r * 0.86], [0.005, r * 0.86]], N(34, 12), kw); if (hi) { const q = (i) => (i * 2 * PI) / 5 + PI / 2, yy = y1 - 0.0325; lathe('disc.ring', 'gloss', [0, y1 - 0.031, z], FW, [[0, r * 0.62], [0.0035, r * 0.62]], 30, k); lathe('disc.heart', 'gloss', [0, y1 - 0.0342, z], FW, [[0, r * 0.2], [0.004, r * 0.2]], 20, kw); for (let i = 0; i < 5; i++) lathe('disc.petal', 'gloss', [Math.cos(q(i)) * r * 0.39, yy - 0.0015, z + Math.sin(q(i)) * r * 0.39], FW, [[0, r * 0.135], [0.0032, r * 0.135]], 16, kw); } }
      return done({ wall: true, clearance: { front: 0, back: 0, side: 0 } });
    },
  });

  // ---- weights ----------------------------------------------------------------------------------------------------
  F.family({
    id: 'dumbbells', name: 'Dumbbell racks', kind: 'equipment', budget: { l0: 16000, l1: 2600 },
    slots: { look: ['tiers', 'saddle', 'tower', 'low'], frame: ['black', 'gray', 'red'] },
    dims: { w: (s) => (s.look === 'tower' ? [0.6, 0.72] : [1.0, 2.0]), d: (s) => (s.look === 'low' ? [0.42, 0.48] : [0.52, 0.6]), h: (s) => ({ tiers: [1.05, 1.15], saddle: [0.95, 1.05], tower: [1.25, 1.4], low: [0.66, 0.74] })[s.look] },
    rules: () => [], styles: { dojo: { look: ['tiers', 'saddle', 'tower', 'low'] } }, palette: (s, r) => ({ seed: Math.floor(r() * 1e9) }), details: () => ['frame', 'shelf', 'dumbbell'],
    build(s, lod, m) {
      const c = ctx(s, lod, m), T = kit(c, m), { hi, N, box, rod, x0, x1, y0, y1, W, H } = c, kF = lin({ black: DARK, gray: 0x8a9094, red: 0xa02a24 }[s.frame]), kR = lin(0x1c1c1e), rows = s.look === 'low' ? 2 : s.look === 'tower' ? 5 : 3, D = y1 - y0, up = s.look === 'tower' ? 0.0 : D - 0.34;
      for (const [i, x] of [[0, x0 + 0.03], [1, x1 - 0.03]]) { box('frame.foot.' + i, 'powder', x - 0.03, x + 0.03, y0, y1, 0, 0.05, 0, kF, SJ); if (s.look === 'tower') box('frame.post.' + i, 'powder', x - 0.025, x + 0.025, -0.03, 0.03, 0.0495, H, 0, kF, SJ); else m.as('frame.post.' + i, 'powder', () => F.slab(m, { o: [0, 0, 0], u: Y, v: Z, w: X }, [[y0 + 0.12, 0.0495], [y0 + 0.19, 0.0495], [y1 - 0.005, H], [y1 - 0.075, H]], x - 0.025, x + 0.025, 0, kF, { nE: 1, nT: 1 }), { joint: true, sharp: true }); }
      for (let j = 0; j < rows; j++) {
        const f = j / (rows - 1), z = 0.2 + (H - 0.32) * f, yc = s.look === 'tower' ? 0 : y0 + 0.17 + up * f * 0.98, e = 1.35 - 0.45 * f, st = 0.125 * e + 0.012, n = Math.max(2, Math.floor((W - 0.12) / st));
        if (s.look === 'saddle') for (const q of [-1, 1]) box('shelf.' + j, 'powder', x0 + 0.054, x1 - 0.054, yc + q * 0.075 - 0.02, yc + q * 0.075 + 0.02, z - 0.03, z, 0, kF, SJ);
        else { box('shelf.' + j, 'powder', x0 + 0.054, x1 - 0.054, yc - 0.13, yc + 0.13, z - 0.025, z, 0, kF, SJ); if (hi) box('shelf.lip.' + j, 'powder', x0 + 0.0545, x1 - 0.0545, yc - 0.142, yc - 0.1295, z - 0.0245, z + 0.022, 0, kF, SJ); }
        if (hi) for (let i = 0; i < n; i++) T.dumbbell('dumbbell.' + j, x0 + 0.06 + ((W - 0.12) * (i + 0.5)) / n, yc, z - 0.0005, e, kR); else box('dumbbell.' + j, 'rubber', x0 + 0.07, x1 - 0.07, yc - 0.1, yc + 0.1, z - 0.0005, z + 0.085 * e, 0, kR, SJ);
      }
      void N; void rod; return done({ clearance: { front: 0.9, back: 0, side: 0 } });
    },
  });
  F.family({
    id: 'weightbench', name: 'Weight benches', kind: 'equipment', budget: { l0: 6000, l1: 700 },
    slots: { look: ['flat', 'incline', 'press'], frame: ['black', 'gray', 'red'] },
    dims: { w: (s) => (s.look === 'press' ? [1.35, 1.5] : [0.52, 0.6]), d: () => [1.25, 1.4], h: (s) => ({ flat: [0.44, 0.48], incline: [0.95, 1.1], press: [1.05, 1.15] })[s.look] },
    rules: () => [], styles: { dojo: { look: ['flat', 'incline', 'press'] } }, palette: (s, r) => ({ pad: pick([0x1e1e20, 0x8a2420, 0x24508a], r), seed: Math.floor(r() * 1e9) }), details: (s) => ['pad', 'frame'].concat(s.look === 'press' ? ['bar'] : []),
    build(s, lod, m) {
      const c = ctx(s, lod, m), { hi, N, box, rod, lathe, x0, x1, y0, y1, H } = c, kF = lin({ black: DARK, gray: 0x8a9094, red: 0xa02a24 }[s.frame]), kP = lin(s.colors.pad), zt = s.look === 'flat' ? H : 0.45, zp = zt - 0.07, split = s.look === 'incline' ? y0 + 0.42 : y1 - (s.look === 'press' ? 0.1 : 0);
      box('frame', 'powder', -0.03, 0.03, y0 + 0.12, y1 - 0.12, zp - 0.0595, zp + 0.0005, N(0.004, 0), kF, hi ? JR : SJ); for (const [i, y] of [[0, y0 + 0.14], [1, y1 - 0.18]]) { box('frame', 'powder', -0.028, 0.028, y - 0.028, y + 0.028, 0.0395, zp - 0.059, N(0.004, 0), kF, hi ? JR : SJ); box('frame', 'powder', -0.26, 0.26, y - 0.03, y + 0.03, 0, 0.04, N(0.004, 0), kF, hi ? JR : SJ); }
      box('pad', 'vinyl', -0.15, 0.15, y0, split - 0.004, zp, zt, N(0.018, 0), kP, JR);
      if (s.look === 'incline') { const A = [split + 0.03, zp + 0.03], t = Math.atan2(H - 0.06 - A[1], y1 - 0.02 - A[0]), l = Math.min((H - 0.045 - A[1]) / Math.sin(t), (y1 - 0.02 - A[0]) / Math.cos(t)); m.as('pad.back', 'vinyl', () => F.slab(m, { o: [0, A[0], A[1]], u: [0, Math.cos(t), Math.sin(t)], v: [0, -Math.sin(t), Math.cos(t)], w: X }, [[0, 0], [l, 0], [l, 0.065], [0, 0.065]], -0.15, 0.15, 0, kP, { nE: 1, nT: 1 }), { joint: true, sharp: true }); for (const e of [-0.09, 0.09]) rod('frame', 'powder', [e, y1 - 0.18, 0.03], [e, A[0] + Math.cos(t) * l * 0.62, A[1] + Math.sin(t) * l * 0.62 + 0.004], 0.016, kF, { n: N(12, 4) }); if (!hi) box('frame', 'powder', -0.02, 0.02, y1 - 0.08, y1, 0, 0.03, N(0.004, 0), kF, hi ? JR : SJ); else box('frame', 'powder', -0.02, 0.02, y1 - 0.2, y1, 0.0005, 0.03, N(0.004, 0), kF, hi ? JR : SJ); }
      if (s.look === 'press') { const yb = y1 - 0.2, zb = H - 0.06 - 0.17; for (const e of [-1, 1]) { box('frame', 'powder', e * 0.5 - 0.03, e * 0.5 + 0.03, yb + 0.015, yb + 0.075, 0.0395, zb + 0.09, N(0.004, 0), kF, hi ? JR : SJ); box('frame', 'powder', e * 0.5 - 0.035, e * 0.5 + 0.035, yb - 0.17, y1, 0, 0.04, N(0.004, 0), kF, hi ? JR : SJ); box('frame', 'powder', e * 0.5 - 0.02, e * 0.5 + 0.02, yb - 0.025, yb + 0.0155, zb - 0.03, zb - 0.0125, N(0.004, 0), kF, hi ? JR : SJ); } box('frame', 'powder', -0.4695, 0.4695, yb + 0.02, yb + 0.07, 0.12, 0.18, N(0.004, 0), kF, hi ? JR : SJ); rod('bar', 'chrome', [x0, yb, zb], [x1, yb, zb], 0.0135, lin(STEEL), { n: N(14, 4) }); for (const e of [-1, 1]) for (const [i, r] of [[0, 0.225], [1, 0.16]]) lathe('bar.plate', 'rubber', [e * (0.565 + i * 0.045) - 0.018, yb, zb], X, [[0, r - 0.006], [0.006, r], [0.03, r], [0.036, r - 0.006]], N(26, 10), lin(i ? 0xa02a24 : 0x1c1c1e)); }
      void y1; return done({ clearance: { front: 0.5, back: 0.4, side: 0.4 } });
    },
  });
  F.family({
    id: 'kettlebells', name: 'Kettlebells', kind: 'equipment', budget: { l0: 9000, l1: 900 },
    slots: { look: ['mat', 'rack'], tone: ['black', 'bands'] },
    dims: { w: () => [0.9, 1.4], d: () => [0.36, 0.44], h: (s) => (s.look === 'rack' ? [0.72, 0.8] : [0.29, 0.31]) },
    rules: () => [], styles: { dojo: { look: ['mat', 'rack'] } }, palette: (s, r) => ({ seed: Math.floor(r() * 1e9) }), details: (s) => ['bell', s.look === 'rack' ? 'frame' : 'mat'],
    build(s, lod, m) {
      const c = ctx(s, lod, m), { hi, N, Q, box, x0, x1, y0, y1, W, H, lathe } = c, kI = lin(0x222326), n = Math.max(3, Math.floor((W - 0.06) / 0.235)), tone = [0xe0b83a, 0x2a5aa0, 0xb02a26, 0x3a8a4a, 0x6a3a8a, 0xe07a26];
      const bell = (x, y, z, e, i, top) => { const r = 0.092 * e; lathe('bell.' + i, 'iron', [x, y, z], Z, [[0, r * 0.62], [r * 0.18, r * 0.85], [r * 0.9, r], [r * 1.5, r * 0.8], [r * 1.85, r * 0.42]], N(18, 8), kI); const zt = z + r * 1.7; if (hi) { m.as('bell.' + i, 'iron', () => torus(m, [x, y, zt + 0.035 * e], Y, 0.05 * e, 0.0135 * e, 16, 7, kI), JT); if (s.tone === 'bands') lathe('bell.' + i, 'rubber', [x, y, z + r * 0.62], Z, [[0, r * 0.985], [0.02, r * 1.02], [0.036, r * 1.0]], 18, lin(tone[i % 6])); } else box('bell.' + i, 'iron', x - 0.05 * e, x + 0.05 * e, y - 0.013, y + 0.013, z + r, Math.max(top || 0, zt + 0.098 * e), 0, kI, SJ); };
      if (s.look === 'mat') { box('mat', 'rubber', x0, x1, y0, y1, 0, 0.02, 0, lin(0x2a2c30), SJ); for (let i = 0; i < n; i++) { const e = i === n - 1 ? (H - 0.02) / 0.2543 : 0.8 + 0.2 * (i / n); bell(x0 + 0.03 + ((W - 0.06) * (i + 0.5)) / n, 0, 0.0195, Math.min(1.14, e), i, i === n - 1 ? H : 0); } }
      else { const kF = lin(DARK), z2 = H - 0.255; for (const [i, x] of [[0, x0], [1, x1 - 0.05]]) box('frame.' + i, 'powder', x, x + 0.05, y0, y1, 0, z2 + 0.03, 0, kF, SJ); for (const z of [0.12, z2]) box('frame.shelf', 'powder', x0 + 0.0495, x1 - 0.0495, y0 + 0.01, y1 - 0.01, z - 0.02, z, 0, kF, SJ); const w = W - 0.14, q = Math.max(3, Math.floor(w / 0.235)); for (const [j, z] of [[0, 0.12], [1, z2]]) for (let i = 0; i < q; i++) bell(x0 + 0.07 + (w * (i + 0.5)) / q, 0, z - 0.0005, j ? 0.9 : 1.1, j * q + i, j && !i ? H : 0); if (hi) box('frame.back', 'powder', x0 + 0.02, x0 + 0.03, y1 - 0.03, y1 - 0.02, z2 + 0.029, H, 0, kF, SJ); }
      void Q; return done({ clearance: { front: 0.7, back: 0, side: 0 } });
    },
  });

  // ---- a ring -----------------------------------------------------------------------------------------------------
  F.family({
    id: 'fightring', name: 'Sparring rings', kind: 'equipment', budget: { l0: 34000, l1: 1400 },
    slots: { look: ['ropes', 'floor', 'cage', 'corner'], pair: ['redblue', 'black', 'blue', 'red'] },
    dims: { w: () => [3.2, 5.4], d: (s) => (s.w ? [s.w, s.w] : [3.2, 5.4]), h: (s) => ({ ropes: [1.72, 1.85], floor: [1.4, 1.5], cage: [1.95, 2.1], corner: [1.55, 1.7] })[s.look] },
    rules: () => [], styles: { dojo: { look: ['ropes', 'floor', 'cage', 'corner'] } }, palette: (s, r) => ({ seed: Math.floor(r() * 1e9) }), details: (s) => ['deck', 'post', s.look === 'cage' ? 'rail' : 'rope'],
    build(s, lod, m) {
      const c = ctx(s, lod, m), { hi, N, box, rod, lathe, x1, y1, H, corners } = c, L = s.look, zd = { ropes: 0.36, floor: 0.05, cage: 0.2, corner: 0.24 }[L], [k1, k2, kd] = { redblue: [RED, BLUE, 0xd8d8d4], black: [0x1e1e20, 0x1e1e20, 0x9aa0a4], blue: [BLUE, BLUE, 0xc8d0d8], red: [RED, 0x1e1e20, 0xd8d4cc] }[s.pair].map(lin), e = x1 - (L === 'cage' ? 0.06 : 0.16), kS = lin(STEEL);
      // (the floor of it, its skirt, a padded edge)
      if (L === 'floor') { box('deck', 'vinyl', -x1, x1, -y1, y1, 0, zd - 0.001, 0, k2, SJ); box('deck', 'vinyl', -e + 0.12, e - 0.12, -e + 0.12, e - 0.12, 0.01, zd, 0, kd, SJ); }
      else { box('deck.skirt', hi ? 'powder' : 'fabric', -x1 + N(0.036, 0.013), x1 - N(0.036, 0.013), -y1 + N(0.036, 0.013), y1 - N(0.036, 0.013), 0, zd - 0.0595, 0, k2, SJ); box('deck', 'vinyl', -x1, x1, -y1, y1, zd - 0.06, zd, N(0.012, 0), kd, JR); if (hi) lathe('deck.mark', 'vinyl', [0, 0, zd - 0.0036], Z, [[0, 0.5], [0.008, 0.5]], 36, k1); }
      if (hi) {
        // the canvas: its strips laced edge to edge, the gym's name round the mark in the middle, tape
        // at the corners; the skirt hung in folds from under the lip, its stripe
        const lo = zd - 0.002, up = zd + 0.0022, dk = dim(kd, 0.78), a = L === 'floor' ? e - 0.13 : x1 - 0.02, flatOn = (n2, pts, kk, d = 0) => m.as(n2, 'vinyl', () => F.slab(m, { o: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], w: Z }, pts, lo - d / 2, up + d, 0, kk, { nE: 1, nT: 1 }), { joint: true, sharp: true });
        const strips = Math.max(3, Math.round((2 * a) / 0.95)), kk = Math.max(3, Math.ceil((2 * a) / 0.75)); for (let i = 1; i < strips; i++) { const x = -a + (2 * a * i) / strips; for (let j = 0; j < kk; j++) flatOn('deck.seam', [[x - 0.006, -a + (2 * a * j) / kk + 0.003], [x + 0.006, -a + (2 * a * j) / kk + 0.003], [x + 0.006, -a + (2 * a * (j + 1)) / kk - 0.003], [x - 0.006, -a + (2 * a * (j + 1)) / kk - 0.003]], dk); }
        const arc = (r0, r1, k9, n9) => { for (let i = 0; i < n9; i++) { const p = (i / n9) * 2 * PI, q = ((i + 1) / n9) * 2 * PI - 0.004; flatOn('deck.ring', [[r1 * Math.cos(p), r1 * Math.sin(p)], [r1 * Math.cos(q), r1 * Math.sin(q)], [r0 * Math.cos(q), r0 * Math.sin(q)], [r0 * Math.cos(p), r0 * Math.sin(p)]], k9, 0.0022); } };
        arc(0.96, 1.0, k1, 40); arc(0.56, 0.585, k2, 32); const sd = s.colors.seed | 0, txt = ['IRON HARBOR GYM', 'NORTH SIDE BOXING', 'OLD MILL FIGHT CLUB', 'EAST END ATHLETIC'][sd % 4] + '  ', G = [...(F.sayHere(txt.trim()) + '  ').repeat(2)].map((q) => F.letter(q) || { w: 0.4, p: [] }), hh = 0.22, tot = G.reduce((t, g) => t + g.w + 0.2, 0); let t0 = 0;
        for (const g of G) { const th = PI - ((t0 + g.w / 2) / tot) * 2 * PI, u = [Math.sin(th), -Math.cos(th), 0], v = [Math.cos(th), Math.sin(th), 0], sc = Math.min(1, (2 * PI * 0.72) / (tot * hh)); if (g.p.length) m.as('deck.name', 'vinyl', () => { for (const p of g.p) F.slab(m, { o: [v[0] * 0.66, v[1] * 0.66, 0], u, v, w: Z }, p.map(([x, y]) => [(x - g.w / 2) * hh * sc, y * hh]), lo - 0.0011, up + 0.0022, 0, k1, { nE: 1, nT: 1 }); }, { joint: true, sharp: true }); t0 += g.w + 0.2; }
        if (L === 'floor') lathe('deck.mark', 'vinyl', [0, 0, zd - 0.004], Z, [[0, 0.5], [0.0084, 0.5]], 36, k1);
        flatOn('deck.star', Array.from({ length: 4 }, (_, i) => { const p = (i / 4) * 2 * PI + PI / 4; return [0.3 * Math.cos(p), 0.3 * Math.sin(p)]; }), kd, 0.0046); flatOn('deck.star', Array.from({ length: 4 }, (_, i) => { const p = (i / 4) * 2 * PI + PI / 4; return [0.2 * Math.cos(p), 0.2 * Math.sin(p)]; }), k2, 0.007);
        const b = e - 0.34; for (const [u, v, q] of [[-1, -1, 0], [1, -1, 1], [1, 1, 2], [-1, 1, 3]]) { const T = [[u * b, v * (b - 0.55)], [u * b, v * b], [u * (b - 0.55), v * b]]; flatOn('deck.corner', u * v > 0 ? T : T.reverse(), q % 2 ? k2 : k1, 0.0022); }
        for (let i = 0; i < 4; i++) { const p = 1.0 + i * 1.7 + (sd % 7) * 0.2, x = Math.cos(p) * Math.max(1.18, a * 0.68), y = Math.sin(p) * Math.max(1.18, a * 0.68), c9 = Math.cos(p * 3), s9 = Math.sin(p * 3); flatOn('deck.tape', [[-0.11, -0.024], [0.11, -0.024], [0.11, 0.024], [-0.11, 0.024]].map(([f, g]) => [x + f * c9 - g * s9, y + f * s9 + g * c9]), lin(0x8a8e92), 0.0042); }
      }
      if (hi && L !== 'floor') { const y = x1 - 0.022, zt9 = zd - 0.0585; for (const g of [-1, 1]) { F.pleats(m, hi, 'deck.drape', 'fabric', -y + 0.02, y - 0.02, g * y, 0.003, zt9, k2, { fold: 0.3, amp: 0.009, t: 0.004, per: 5, seed: g + 2 }); F.pleats(m, hi, 'deck.drape', 'fabric', -y + 0.02, y - 0.02, g * 0, 0.003, zt9, k2, { fold: 0.3, amp: 0.009, t: 0.004, per: 5, seed: g + 5, turn: g * y }); } }
      const P = corners(-e, e, -e, e), r = L === 'cage' ? 0.045 : 0.05, zt = L === 'cage' ? H : H - 0.02;
      P.forEach(([x, y, i]) => { const k = i % 2 ? k2 : k1, u = -Math.sign(x), v = -Math.sign(y); lathe('post.' + i, L === 'cage' ? 'vinyl' : 'powder', [x, y, zd - 0.004], Z, [[0, r], [zt - (zd - 0.004), r]], N(16, 8), L === 'cage' ? k : lin(DARK)); if (L !== 'cage') { lathe('post.cap.' + i, 'gloss', [x, y, zt - 0.001], Z, [[0, r * 1.1], [0.021, r * 0.8]], N(16, 8), k); const px = x + u * 0.13, py = y + v * 0.13; m.as('pad.' + i, 'vinyl', () => F.slab(m, { o: [px, py, 0], u: K.unit([1, -u * v, 0]), v: K.unit([u * v, 1, 0]), w: Z }, [[-0.125, -0.045], [0.125, -0.045], [0.125, 0.045], [-0.125, 0.045]], zd + 0.28, zt - 0.06, 0, k, { nE: 1, nT: 1 }), { joint: true, sharp: true }); } });
      const n = L === 'corner' ? 4 : 3, zr = (j) => zd + 0.42 + ((zt - 0.12 - zd - 0.42) * j) / (n - 1), q = L === 'cage' ? 0.05 : 0.14;
      for (let i = 0; i < 4; i++) {
        const [ax, ay] = P[i], [bx, by] = P[(i + 1) % 4], d = [Math.sign(bx - ax), Math.sign(by - ay)], a = [ax + d[0] * 0.03, ay + d[1] * 0.03], b = [bx - d[0] * 0.03, by - d[1] * 0.03];
        if (L === 'cage') { for (const [z, t] of [[zd + 0.08, 0.05], [zt - 0.05, 0.05]]) rod('rail.' + i, 'vinyl', [...a, z], [...b, z], t, i % 2 ? k2 : k1, { n: N(12, 5) }); const nv = N(Math.round((2 * e) / 0.16), 2), kM = lin(0x3a3e42); for (let j = 1; j < nv; j++) { const f = j / nv, x = ax + (bx - ax) * f, y = ay + (by - ay) * f; rod('rail.' + i, 'powder', [x, y, zd + 0.08], [x, y, zt - 0.05], hi ? 0.0045 : 0.012, kM, { n: 4 }); } if (hi) for (let j = 1; j < 8; j++) { const z = zd + 0.08 + ((zt - 0.13 - zd) * j) / 8; rod('rail.' + i, 'powder', [...a, z], [...b, z], 0.0045, kM, { n: 4 }); } continue; }
        for (let j = 0; j < n; j++) rod('rope.' + i, 'vinyl', [...a, zr(j)], [...b, zr(j)], 0.019, lin([RED, WHITE, BLUE, 0x1e1e20][s.pair === 'redblue' ? j % 3 : j % 2 ? 1 : s.pair === 'blue' ? 2 : s.pair === 'red' ? 0 : 3]), { n: N(10, 4) });
        if (hi) for (let j = 0; j < n; j++) for (const [p, g] of [[a, 1], [b, -1]]) { rod('rope.turnbuckle', 'chrome', [p[0] + g * d[0] * 0.02, p[1] + g * d[1] * 0.02, zr(j)], [p[0] + g * d[0] * 0.12, p[1] + g * d[1] * 0.12, zr(j)], 0.0225, kS, { n: 8 }); }
        if (hi) for (const f of [0.34, 0.66]) { const x = ax + (bx - ax) * f, y = ay + (by - ay) * f; rod('rope.tie.' + i, 'fabric', [x, y, zr(0) - 0.02], [x, y, zr(n - 1) + 0.02], 0.008, lin(DARK), { n: 6 }); }
      }
      // the stool and the bucket in two corners, a towel over the stool
      if (hi && L !== 'cage') for (const [g, k9] of [[-1, k1], [1, k2]]) { const x = g * (e - 0.48), y = g * (e - 0.4); for (let i = 0; i < 4; i++) { const p = (i / 4) * 2 * PI + PI / 4; rod('stool.leg', 'chrome', [x + 0.15 * Math.cos(p), y + 0.15 * Math.sin(p), zd + 0.0005], [x + 0.1 * Math.cos(p), y + 0.1 * Math.sin(p), zd + 0.42], 0.011, kS, { n: 8 }); } lathe('stool.seat', 'vinyl', [x, y, zd + 0.415], Z, [[0, 0.15], [0.01, 0.165], [0.04, 0.165], [0.052, 0.14], [0.055, 0.02]], 22, k9); lathe('bucket', 'plastic', [x - g * 0.34, y + g * 0.08, zd + 0.001], Z, [[0, 0.1], [0.23, 0.135], [0.24, 0.142], [0.25, 0.142], [0.249, 0.128], [0.2, 0.124], [0.199, 0.01]], 20, lin(0xe8e6de)); }
      void q; void kS; return done({ clearance: { front: 0.6, back: 0, side: 0 } });
    },
  });
})();
