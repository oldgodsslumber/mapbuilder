// What a chain drugstore has that no other shop does.
// `makeupwall`: lit bays of testers, drawers under them. Looks: arch, tower, strip, mirror.
// `photodesk`: where prints are ordered and picked up. Looks: panel, slat, lit, frames.
// `examtable`: in its clinic. Looks: flat, backed, chair, steel.
// Front toward -y (the customer's side), back at +y (against the wall; the clerk's side of a desk). No
// words: writing is lines. Loads after js/furnish-townshops.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB, F = MB.furnish, K = MB.meshkit, { lin, torus } = K, { pick } = F, PI = Math.PI, Z = [0, 0, 1], X = [1, 0, 0], Y = [0, 1, 0], FW = [0, -1, 0];
  const { SPECIES, palette, AL, UP, SJ, ctx, monitor, done } = F.shopKit, JT = { joint: true };
  const DARK = 0x26272a, STEEL = 0xc0c4c8, LIT = 0xf6f8fa, WHITE = 0xf6f5f0;
  const BLUSH = [0xc83a5a, 0xa82a3a, 0xe88a9a, 0x8a2a4a, 0xd8786a, 0x6a2430], SKIN = [0xf0d8c0, 0xe0b898, 0xc89670, 0x9a6a48, 0x6a4430];
  const WOODY = { finish: ['wood', 'painted'], species: Object.keys(SPECIES) };

  // ---- makeup -----------------------------------------------------------------------------------------------------
  F.family({
    id: 'makeupwall', name: 'Makeup displays', kind: 'shelving', budget: { l0: 105000, l1: 1600 },
    slots: Object.assign({ look: ['arch', 'tower', 'strip', 'mirror'] }, WOODY),
    dims: { w: () => [0.9, 2.4], d: () => [0.38, 0.46], h: () => [1.95, 2.25] },
    rules: () => [], styles: { chain: { look: ['arch', 'tower', 'strip', 'mirror'], finish: ['painted'] }, any: { look: ['arch', 'tower', 'strip', 'mirror'] } }, palette,
    details: (s) => ['base', 'drawer', 'tray', 'tester', 'back', 'light', 'goods'].concat(s.look === 'mirror' || s.look === 'arch' ? ['mirror'] : [], s.look === 'strip' ? ['picture'] : [], s.look === 'tower' ? ['post'] : []),
    build(s, lod, m) {
      const c = ctx(s, lod, m), { hi, N, R, Q, box, lathe, rod, x0, x1, y0, y1, W, H, bm, kB, al, up } = c, kD = lin(DARK), kL = lin(LIT), kW = lin(WHITE), nb = Math.max(1, Math.round(W / 0.92)), bw = W / nb, dark = s.look === 'tower', kC = dark ? kD : kB, mc = dark ? 'gloss' : bm, zb = 0.7, zc = 0.98, yb = y1 - 0.03;
      box('base', mc, x0 + 0.004, x1 - 0.004, y0 + 0.05, y1 - 0.001, 0.0795, zb, 0, kC, dark ? SJ : al); box('base.kick', 'powder', x0 + 0.02, x1 - 0.02, y0 + 0.09, y1 - 0.01, 0, 0.08, 0, kD, SJ);
      box('back', mc, x0 + 0.004, x1 - 0.004, yb, y1 - 0.0005, zb - 0.0005, H - 0.0005, 0, kC, Object.assign({}, dark ? {} : up, { as: { sharp: true, joint: true, wall: true } }));
      // (the trays of testers lean to whoever stands at them)
      const slope = (y) => zb + 0.06 + ((y - y0) / 0.24) * (zc - zb - 0.06);
      // (a drawer's face: reeded from end to end on the dark towers, a raised frame on the others; a bar on two posts)
      const front = (nm, np, a, b, z0, z1, mid) => {
        const yf = y0 + 0.0365, kf = dark ? kC.map((v) => v * 1.5) : kC, brass = s.look !== 'strip', kp = lin(brass ? 0xc8a25a : STEEL), mp = brass ? 'brass' : 'chrome';
        if (dark) { const n = Math.round((b - a - 0.02) / 0.024), g = (b - a - 0.02) / n; for (const [p, q] of [[z0 + 0.0005, z0 + 0.012], [z1 - 0.012, z1 - 0.0005]]) box(nm, mc, a + 0.0005, b - 0.0005, yf - 0.007, yf + 0.0005, p, q, 0.002, kf, SJ); F.skin(m, nm, mc, n * 4, 1, (u, v) => { const t = u * n * PI; return [a + 0.01 + u * n * g, yf + 0.0002 - 0.0068 * Math.pow(Math.abs(Math.sin(t)), 0.6), z0 + 0.0115 + v * (z1 - z0 - 0.023)]; }, kf, { as: { solid: false } }); }
        else { const e = 0.032; for (const [p, q, u, v] of [[a + 0.0005, b - 0.0005, z0 + 0.0005, z0 + e], [a + 0.0005, b - 0.0005, z1 - e, z1 - 0.0005], [a + 0.0005, a + e, z0 + e - 0.0005, z1 - e + 0.0005], [b - e, b - 0.0005, z0 + e - 0.0005, z1 - e + 0.0005]]) box(nm, mc, p, q, yf - 0.007, yf + 0.0005, u, v, 0.002, kf, SJ); }
        const zp = dark ? z1 - 0.045 : (z0 + z1) / 2, w = Math.min(0.17, (b - a) * 0.22), yp = yf - (dark ? 0.0205 : 0.0185); for (const t of [-1, 1]) { rod(np, mp, [mid + t * (w - 0.022), yf + (dark ? 0 : 0.002), zp], [mid + t * (w - 0.022), yp, zp], 0.0042, kp, { n: 10 }); lathe(np, mp, [mid + t * w, yp, zp], [t, 0, 0], [[-0.002, 0.0052], [0, 0.0066], [0.004, 0.0066], [0.006, 0.004]], 12, kp); } rod(np, mp, [mid - w, yp, zp], [mid + w, yp, zp], 0.0052, kp, { n: 12 });
      };
      for (let i = 0; i < nb; i++) {
        const a = x0 + i * bw + 0.006, b = a + bw - 0.012, mid = (a + b) / 2;
        for (let j = 0; j < N(3, 1); j++) { const h = hi ? 0.19 : 0.59, z = 0.095 + j * 0.2; box(`drawer.${i}.${j}`, mc, a + 0.004, b - 0.004, y0 + 0.036, y0 + 0.0505, z, z + h, 0, dark ? kC.map((v) => v * 1.5) : kC, SJ); if (hi) front(`drawer.${i}.${j}`, `drawer.pull.${i}.${j}`, a + 0.004, b - 0.004, z, z + h, mid); }
        m.as('tray.' + i, 'gloss', () => F.slab(m, { o: [0, 0, 0], u: Y, v: Z, w: X }, [[y0, zb - 0.0004], [yb + 0.0005, zb - 0.0004], [yb + 0.0005, zc], [y0 + 0.24, zc], [y0, zb + 0.06]], a, b, 0, kW, { nE: 1, nT: 1 }), { joint: true, sharp: true });
        if (hi) {
          const nt = Math.floor((b - a - 0.05) / 0.038), k1 = Math.floor(R() * 6);
          for (let r = 0; r < 5; r++) { const y = y0 + 0.028 + r * 0.046, z = slope(y); for (let q = 0; q < nt; q++) { const x = a + 0.025 + (q + 0.5) * ((b - a - 0.05) / nt), kk = lin((r % 2 ? SKIN : BLUSH)[(Math.floor(q / 3) + r + k1) % (r % 2 ? 5 : 6)]); if (r % 2) { lathe('tester', 'gloss', [x, y, z - 0.008], Z, [[0, 0.0155], [0.0135, 0.0165], [0.0158, 0.0158]], 16, kD); lathe('tester', 'velvet', [x, y, z + 0.0055], Z, [[0, 0.0128], [0.0034, 0.0128], [0.0046, 0.0112]], 16, kk); } else { lathe('tester', 'gloss', [x, y, z - 0.01], Z, [[0, 0.0095], [0.0275, 0.0095], [0.0285, 0.0088]], 12, kD); lathe('tester', 'brass', [x, y, z + 0.018], Z, [[0, 0.0076], [0.0095, 0.0076], [0.0102, 0.007]], 12, lin(0xc8a25a)); F.skin(m, 'tester', 'gloss', 4, 10, (u, v) => { const t = v * 2 * PI, q = u < 0.45 ? 0.0062 : u < 0.7 ? 0.0061 : u < 0.95 ? 0.0044 : 0.0001; return [x + Math.cos(t) * q, y + Math.sin(t) * q, z + 0.0275 + (u < 0.45 ? 0 : (u < 0.7 ? 0.0135 : u < 0.95 ? 0.0165 : 0.0168) - Math.sin(t) * q * 0.75)]; }, kk, { wrap: true, as: { solid: false } }); } } }
        } else m.as('tester.' + i, 'carton', () => F.slab(m, { o: [0, 0, 0], u: Y, v: Z, w: X }, [[y0 + 0.03, slope(y0 + 0.03) - 0.006], [y0 + 0.21, slope(y0 + 0.21) - 0.006], [y0 + 0.21, slope(y0 + 0.21) + 0.03], [y0 + 0.03, slope(y0 + 0.03) + 0.03]], a + 0.04, b - 0.04, 0, lin(BLUSH[i % 3]), { nE: 1, nT: 1 }), { joint: true, sharp: true });
        const shelf = (z, top, p = a, q = b, d = 0.17) => { box('shelf', 'gloss', p + 0.002, q - 0.002, yb - d, yb + 0.0005, z - 0.012, z, 0, kW, SJ); Q.lay('goods.' + i, 'beauty', p + 0.02, q - 0.02, yb - d + 0.012, yb - 0.01, z, top); };
        const glow = (p, q, z0, z1) => box('light.' + i, 'screen', p, q, yb - 0.0045, yb + 0.0006, z0, z1, 0, kL, SJ);
        if (s.look === 'arch') {
          // (an arched niche lit from its edge, a mirror over the middle of it)
          const r = (b - a) / 2 - 0.05, zs = H - 0.07 - r, n = N(16, 6), P = [[-r, 0], [r, 0]]; for (let j = 0; j <= n; j++) P.push([r * Math.cos((PI * j) / n), zs - 1.0 + r * Math.sin((PI * j) / n)]);
          Q.poly('light.' + i, 'screen', [mid, yb - 0.003, 1.0], X, Z, P, 0.008, kL); if (hi) { const E = [[r + 0.008, 0], ...P.slice(2).map(([u, v]) => [u * (1 + 0.008 / r), v + 0.004]), [-r - 0.008, 0]].map(([u, v]) => [mid + u, yb - 0.004, 1.0 + v]); m.as('light.edge.' + i, 'gloss', () => { for (let j = 1; j < E.length; j++) K.tube(m, E[j - 1].map((v, q) => v + (E[j][q] - v) * 0.02), E[j], 0.011, 6, lin(BLUSH[2])); }, JT); }
          const zm = zs + r * 0.4; shelf(1.17, Math.min(1.43, zm - r * 0.5), mid - r + 0.01, mid + r - 0.01); { lathe('mirror.' + i, 'chrome', [mid, yb - 0.0045, zm], FW, [[0, r * 0.48], [0.012, r * 0.48]], N(26, 10), lin(0xb8c4cc)); if (hi) lathe('mirror.' + i, 'mirror', [mid, yb - 0.016, zm], FW, [[0, r * 0.43], [0.0018, r * 0.43]], 26, lin(0xe4ecf0)); }
        } else if (s.look === 'tower') {
          // (each make its own tower: black, a line of light down both edges, a name in light over it)
          for (const [j, p] of [[0, a], [1, b - 0.03]]) { box(`post.${i}.${j}`, 'gloss', p, p + 0.03, yb - 0.17, yb + 0.0005, zc - 0.0004, H - 0.001, 0, kD, SJ); if (hi) box('light.post.' + i, 'screen', p + 0.01, p + 0.02, yb - 0.1735, yb - 0.1695, zc + 0.02, H - 0.03, 0, kL, SJ); }
          box('light.head.' + i, 'screen', a + 0.029, b - 0.029, yb - 0.16, yb + 0.0005, H - 0.2, H - 0.02, 0, lin(pick([0xf6d8e0, 0xf4f7fa, 0xf0e4d0], R)), SJ); if (hi) F.words(m, 'light.name.' + i, 'gloss', ['ROSELLE', 'VELOUR', 'MIRABEL', 'ODETTE'][(i + (s.colors.seed | 0)) & 3], mid, H - 0.145, 0.07, yb - 0.1636, yb - 0.1596, kD, { wide: b - a - 0.14 });
          const top = H - 0.21; for (const z of [1.16, 1.42, 1.67]) if (z + 0.2 < top) shelf(z, Math.min(z + 0.225, top), a + 0.03, b - 0.03, 0.16);
        } else if (s.look === 'strip') {
          // (rows of it all the way along, one long lit picture over them)
          for (const z of [1.17, 1.43]) shelf(z, z + 0.23); glow(a - 0.0058, b + 0.0058, 1.68, H - 0.03);
          if (hi) { const k = Math.floor(R() * 5), zz = 1.68, h = H - 0.03 - zz; for (let q = 0; q < 4; q++) { const w = (b - a) / 4, p = a + q * w; box('picture.' + i, 'paper', p + w * 0.08, p + w * 0.92, yb - 0.0075, yb - 0.004, zz + h * (q % 2 ? 0.1 : 0.34), zz + h * (q % 2 ? 0.62 : 0.9), 0, lin((q % 2 ? BLUSH : SKIN)[(k + q + i) % 5]), SJ); } }
        } else {
          // (a round mirror with light all round it, shelves to both sides)
          const r = Math.min(0.24, (b - a) * 0.27), zz = zc + 0.1 + r + 0.05; lathe('light.' + i, 'screen', [mid, yb + 0.0005, zz], FW, [[0, r + 0.04], [0.008, r + 0.04]], N(28, 10), kL); lathe('mirror.' + i, 'chrome', [mid, yb - 0.007, zz], FW, [[0, r], [0.012, r]], N(28, 10), lin(0xb8c4cc)); if (hi) lathe('mirror.' + i, 'mirror', [mid, yb - 0.0185, zz], FW, [[0, r - 0.012], [0.0016, r - 0.012]], 28, lin(0xe4ecf0));
          const z2 = zz + r + 0.11; if (z2 + 0.2 < H) shelf(z2, H - 0.03); if ((b - a) / 2 - r - 0.05 > 0.11) for (const z of [1.17, 1.42]) for (const [p, q] of [[a, mid - r - 0.05], [mid + r + 0.05, b]]) shelf(z, z + 0.22, p, q);
        }
      }
      return done({ wall: true });
    },
  });

  // ---- photos -----------------------------------------------------------------------------------------------------
  F.family({
    id: 'photodesk', name: 'Photo desks', kind: 'counter', budget: { l0: 16000, l1: 900 },
    slots: Object.assign({ look: ['panel', 'slat', 'lit', 'frames'] }, WOODY),
    dims: { w: () => [1.3, 2.6], d: () => [0.68, 0.8], h: () => [1.36, 1.46] },
    rules: () => [], styles: { chain: { look: ['panel', 'slat', 'lit', 'frames'], finish: ['painted'] }, any: { look: ['panel', 'slat', 'lit', 'frames'] } }, palette,
    details: (s) => ['case', 'top', 'front', 'monitor', 'printer', 'prints', s.look === 'lit' && 'light'].filter(Boolean),
    build(s, lod, m) {
      const c = ctx(s, lod, m), { hi, N, R, box, x0, x1, y0, y1, W, H, bm, kB, kW: kO, al } = c, kD = lin(DARK), kG = lin(0xe8eaec), zt = H - 0.38, yf = y0 + 0.04, SHOTS = [15, 1, 16, 0, 11, 17, 3, 5, 13, 2], ph = [0x6a9ac0, 0xe0a868, 0x7aa87a, 0xc87a7a, 0xd8c8a0, 0x5a6a8a];
      box('case.kick', 'powder', x0 + 0.03, x1 - 0.03, y0 + 0.09, y1 - 0.06, 0, 0.0805, 0, kD, SJ); box('case', bm, x0 + 0.006, x1 - 0.006, yf, y1 - 0.02, 0.08, zt - 0.0345, 0, kB, al);
      box('top', 'gloss', x0, x1, y0, y1, zt - 0.035, zt, N(0.006, 0), lin(0xeceae4));
      if (hi) { const n = Math.max(1, Math.round(W / 0.6)), w = (W - 0.03) / n; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const a = x0 + 0.015 + i * w + 0.004, z = 0.1 + j * 0.27; box(`case.drawer.${i}.${j}`, bm, a, a + w - 0.008, y1 - 0.0205, y1 - 0.006, z, z + 0.26, 0, kB, SJ); box(`case.pull.${i}.${j}`, 'chrome', a + w / 2 - 0.06, a + w / 2 + 0.06, y1 - 0.0065, y1 + 0.0, z + 0.222, z + 0.234, 0, lin(STEEL), SJ); } }
      const f0 = 0.13, f1 = zt - 0.08;
      if (s.look === 'panel') { box('front', 'gloss', x0 + 0.02, x1 - 0.02, yf - 0.014, yf + 0.0005, f0, f1, 0, lin(0xf4f4f0), SJ); for (let i = 0; i < 3; i++) box('front.stripe.' + i, 'gloss', x0 + 0.0206, x1 - 0.0206, yf - 0.0175, yf - 0.0135, f0 + 0.24 + i * 0.075, f0 + 0.29 + i * 0.075, 0, lin([0xe0a030, 0xc8453a, 0x2f7fb0][i]), SJ); if (hi) F.words(m, 'front.words', 'gloss', ['PHOTOS', 'PRINTS WHILE YOU WAIT', 'PHOTO CENTER'][s.colors.seed % 3], 0, f0 + 0.52, 0.12, yf - 0.018, yf - 0.0135, lin(0x2a3a4a), { wide: W * 0.8 }); }
      else if (s.look === 'slat') { const n = N(Math.round(W / 0.055), 1), w = (W - 0.04) / n; for (let i = 0; i < n; i++) box('front.' + i, s.species, x0 + 0.02 + i * w + (hi ? 0.009 : 0), x0 + 0.02 + (i + 1) * w - (hi ? 0.009 : 0), yf - 0.02, yf + 0.0005, f0, f1, 0, kO.map((v) => v * (0.9 + 0.12 * ((i * 7) % 5) / 4)), Object.assign({}, SJ, UP)); }
      else if (s.look === 'lit') { box('front', 'powder', x0 + 0.0213, x1 - 0.0213, yf - 0.02, yf + 0.0005, f0, f1, 0, kD, SJ); const n = Math.max(2, Math.round(W / 0.6)), w = (W - 0.06) / n; for (let i = 0; i < n; i++) { const a = x0 + 0.03 + i * w + 0.01, b = a + w - 0.02; box('light.' + i, 'screen', a, b, yf - 0.0235, yf - 0.0195, f0 + 0.03, f1 - 0.03, 0, lin([0xf4dcc0, 0xc8e0ec, 0xe4ecc8, 0xf0ccd0][i % 4]), SJ); if (hi) { F.screens.put(m, 'light.show.' + i, 'tv', [2, 14, 10, 6][(i + s.colors.seed) % 4], a + 0.0006, b - 0.0006, f0 + 0.0306, f1 - 0.0306, yf - 0.0235, -1, { fit: true }); } } }
      else { const n = Math.max(2, Math.floor((W - 0.06) / 0.27)), w = (W - 0.06) / n; box('front', 'felt', x0 + 0.02, x1 - 0.02, yf - 0.008, yf + 0.0005, f0, f1, 0, lin(0x5a666e), SJ); for (let i = 0; i < n; i++) for (let j = 0; j < N(2, 1); j++) { const x = x0 + 0.03 + (i + 0.5) * w, z = f0 + 0.05 + j * 0.34, hw = (i + j) % 2 ? 0.1 : 0.115, hh = (i + j) % 2 ? 0.28 : 0.2, k = lin(pick([0x1e1e20, 0xb89060, 0xf0ece4], R)); box('front.frame', 'gloss', x - hw, x + hw, yf - 0.024, yf - 0.0075, z, z + hh, 0, k, SJ); if (hi) { box('front.mat', 'paper', x - hw + 0.014, x + hw - 0.014, yf - 0.0252, yf - 0.02, z + 0.014, z + hh - 0.014, 0, lin(WHITE), SJ); box('front.photo', 'gloss', x - hw + 0.032, x + hw - 0.032, yf - 0.0264, yf - 0.021, z + 0.032, z + hh - 0.032, 0, lin(pick(ph, R)), SJ); F.screens.put(m, 'front.show', 'art', SHOTS[(i * 3 + j * 4 + s.colors.seed) % SHOTS.length], x - hw + 0.0325, x + hw - 0.0325, z + 0.0325, z + hh - 0.0325, yf - 0.0264, -1, { fit: true }); } } }
      // (the clerk's screen and the printer; for the customer a stand of prints and the envelopes)
      monitor(c, 'monitor', x0 + 0.36, y1 - 0.2, zt); const px = x1 - 0.34; box('printer', 'gloss', px - 0.22, px + 0.22, y1 - 0.42, y1 - 0.04, zt - 0.0005, zt + 0.24, N(0.01, 0), kG); if (hi) { box('printer.lid', 'gloss', px - 0.2, px + 0.2, y1 - 0.4, y1 - 0.06, zt + 0.2395, zt + 0.262, 0.006, kD); box('printer.slot', 'gloss', px - 0.15, px + 0.15, y1 - 0.0405, y1 - 0.0365, zt + 0.06, zt + 0.12, 0, kD, SJ); box('printer.panel', 'screen', px + 0.08, px + 0.18, y1 - 0.0405, y1 - 0.0364, zt + 0.16, zt + 0.21, 0, lin(0x8ac8e8), SJ); }
      const e = Math.max(x0 + 0.62, x0 + W * 0.42), rm = px - 0.24 - e; if (rm > 0.02 || !hi) box('prints', 'gloss', Math.min(e, px - 0.4), Math.min(e, px - 0.4) + 0.16, y0 + 0.06, y0 + 0.13, zt - 0.0005, zt + 0.016, 0, kD, SJ); const u = Math.min(e, px - 0.4); if (!(rm > 0.02 || !hi)) box('prints', 'gloss', u, u + 0.16, y0 + 0.06, y0 + 0.13, zt - 0.0005, zt + 0.016, 0, kD, SJ);
      box('prints.photo', 'gloss', u + 0.006, u + 0.154, y0 + 0.085, y0 + 0.095, zt + 0.0155, zt + 0.12, 0, lin(WHITE), SJ); if (hi) { box('prints.picture', 'gloss', u + 0.014, u + 0.146, y0 + 0.0838, y0 + 0.09, zt + 0.026, zt + 0.112, 0, lin(pick(ph, R)), SJ); for (let i = 0; i < 3; i++) box('prints.envelope', 'paper', x0 + 0.05 + i * 0.004, x0 + 0.21 + i * 0.004, y0 + 0.07 + i * 0.003, y0 + 0.19 + i * 0.003, zt - 0.0005 + i * 0.009, zt + 0.0085 + i * 0.009, 0, lin(i % 2 ? 0xe0b030 : 0xf0ece0), SJ); F.screens.put(m, 'prints.show', 'art', SHOTS[(s.colors.seed + 2) % SHOTS.length], u + 0.0145, u + 0.1455, zt + 0.0265, zt + 0.1115, y0 + 0.0838, -1, { fit: true }); }
      return done({ topH: zt, clearance: { front: 0.9, back: 0.75, side: 0 } });
    },
  });

  // ---- the clinic -------------------------------------------------------------------------------------------------
  F.family({
    id: 'examtable', name: 'Exam tables', kind: 'equipment', budget: { l0: 9000, l1: 700 },
    slots: { look: ['flat', 'backed', 'chair', 'steel'], body: ['white', 'gray', 'wood'] },
    dims: { w: () => [1.76, 1.94], d: () => [0.66, 0.74], h: (s) => ({ flat: [0.88, 0.94], backed: [1.16, 1.28], chair: [1.2, 1.32], steel: [0.88, 0.94] })[s.look] },
    rules: (s) => (s.body === 'wood' && (s.look === 'chair' || s.look === 'steel') ? ['only a cabinet under it is wood'] : []), styles: { clinic: { look: ['flat', 'backed', 'chair', 'steel'] } },
    palette: (s, r) => ({ pad: pick([0x4a6a80, 0x3a7a78, 0x6a7a8a, 0x7a6a5a, 0x5a5a78], r), stock: Math.floor(r() * 1e9), seed: Math.floor(r() * 1e9) }),
    details: (s) => ({ flat: ['case', 'drawer'], backed: ['case', 'drawer'], chair: ['column', 'foot'], steel: ['leg', 'shelf'] })[s.look].concat(['pad', 'paper', 'step']),
    build(s, lod, m) {
      const hi = lod === 0, N = (a, b) => (hi ? a : b), T = F.kitTools(m, hi), { box, rod, lathe } = T, x0 = -s.w / 2, x1 = s.w / 2, y0 = -s.d / 2, y1 = s.d / 2, H = s.h, kP = lin(s.colors.pad), kS = lin(STEEL), kD = lin(DARK), wood = s.body === 'wood', mb = wood ? 'maple' : 'gloss', kB = lin(wood ? 0xc8a070 : s.body === 'white' ? 0xf0f0ec : 0xb8bcc0), paper = lin(0xf8f9fa), up = s.look === 'backed' || s.look === 'chair', zp = up ? 0.82 : H - 0.03, t = 0.075, xh = x0 + s.w * 0.36;
      // (a slab along the table from p to q, both [x, z] of its underside, thick th, ya to yb)
      const lean = (n, mat, p, q, th, ya, yb, k, o = 0, r = 0) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / L, 0, (q[1] - p[1]) / L], w = [0, 1, 0], v = K.cross(w, u); m.as(n, mat, () => F.slab(m, { o: [p[0], 0, p[1]], u, v, w }, [[o ? 0.004 : 0, o], [L - (o ? 0.004 : 0), o], [L - (o ? 0.004 : 0), o + th], [o ? 0.004 : 0, o + th]], ya, yb, r, k, { nE: 1, nT: 1 }), { joint: true, sharp: !r }); };
      const zu = zp - t, stepAt = x1 - 0.45;
      if (s.look === 'steel') { for (const [i, x] of [[0, x0 + 0.1], [1, x1 - 0.1]]) { for (const [j, y] of [[0, y0 + 0.06], [1, y1 - 0.06]]) rod(`leg.${i}.${j}`, 'chrome', [x, y, 0], [x, y, zu + 0.0005], 0.018, kS, { n: N(10, 5) }); rod('leg.rail.' + i, 'chrome', [x, y0 + 0.06, 0.14], [x, y1 - 0.06, 0.14], 0.012, kS, { n: N(8, 4) }); } box('shelf', 'stainless', x0 + 0.105, x1 - 0.105, y0 + 0.08, y1 - 0.08, 0.3, 0.322, 0, kS, SJ); for (const x of [x0 + 0.1, x1 - 0.1]) rod('leg.rail', 'chrome', [x, y0 + 0.06, 0.311], [x, y1 - 0.06, 0.311], 0.012, kS, { n: N(8, 4) }); if (hi) { box('shelf.box', 'gloss', x0 + 0.3, x0 + 0.62, y0 + 0.14, y1 - 0.16, 0.3215, 0.46, 0.006, lin(0xf0f0ec), { as: JT }); box('shelf.box.lid', 'gloss', x0 + 0.29, x0 + 0.63, y0 + 0.13, y1 - 0.15, 0.4595, 0.48, 0.004, kP, { as: JT }); } box('leg.frame', 'stainless', x0 + 0.085, x1 - 0.085, y0 + 0.03, y1 - 0.03, zu - 0.03, zu + 0.0005, 0, kS, SJ); }
      else if (s.look === 'chair') { box('foot', 'gloss', -0.42, 0.42, y0 + 0.1, y1 - 0.1, 0, 0.07, N(0.012, 0), kB); box('column', 'gloss', -0.2, 0.24, y0 + 0.17, y1 - 0.17, 0.0695, 0.5, N(0.02, 0), kB); box('column.upper', 'powder', -0.15, 0.19, y0 + 0.2, y1 - 0.2, 0.4995, zu - 0.05, 0, kD, SJ); box('column.frame', 'gloss', x0 + 0.3, x1 - 0.085, y0 + 0.08, y1 - 0.08, zu - 0.0505, zu + 0.0005, 0, kB, SJ); }
      else { box('case.kick', 'powder', x0 + 0.12, x1 - 0.1, y0 + 0.1, y1 - 0.06, 0, 0.0905, 0, kD, SJ); box('case', mb, x0 + 0.085, x1 - 0.085, y0 + 0.05, y1 - 0.03, 0.09, zu + 0.0005, 0, kB, wood ? AL : SJ); const n = 3, w = (s.w - 0.62) / n; for (let i = 0; i < N(n, 1); i++) for (let j = 0; j < N(2, 1); j++) { const a = x0 + 0.095 + i * w, b = hi ? a + w - 0.01 : a + n * w - 0.01, z = 0.11 + j * 0.31, h = hi ? 0.3 : 0.6; box(`drawer.${i}.${j}`, mb, a, b, y0 + 0.034, y0 + 0.0505, z, z + h, 0, kB, SJ); if (hi) box(`drawer.pull.${i}.${j}`, 'chrome', (a + b) / 2 - 0.06, (a + b) / 2 + 0.06, y0 + 0.024, y0 + 0.0345, z + h - 0.05, z + h - 0.036, 0, kS, SJ); } }
      // (its pad, the head of it raised or not, clean paper down the middle)
      const r = N(0.018, 0); if (up) { box('pad', 'leather', xh, x1, y0, y1, zu, zp, r, kP, { as: JT }); const top = H - 0.065, run = Math.min(xh - x0 - 0.09, (top - zu) / 1.1); lean('pad.head', 'leather', [xh - 0.034, zu + 0.014], [xh - run, top], t - 0.012, y0 + 0.004, y1 - 0.004, kP); lean('paper.head', 'paper', [xh - 0.034, zu + 0.014], [xh - run, top], 0.009, y0 + 0.09, y1 - 0.09, paper, t - 0.0175); const mx = xh - 0.034 + (0.034 - run) * 0.55, mz = zu + 0.014 + (top - zu - 0.014) * 0.55; if (hi) for (const y of [y0 + 0.16, y1 - 0.16]) rod('pad.stay', 'chrome', [mx, y, mz], [xh - 0.07, y, zu + 0.012], 0.011, kS, { n: N(8, 4) }); if (s.look === 'backed') box('case.top', mb, x0 + 0.075, xh + 0.05, y0 + 0.04, y1 - 0.02, zu - 0.0001, zu + 0.012, 0, kB, SJ); } else box('pad', 'leather', x0, x1, y0, y1, zu, zp, r, kP, { as: JT });
      box('paper', 'paper', up ? xh + 0.03 : x0 + 0.05, x1 - 0.004, y0 + 0.09, y1 - 0.09, zp - 0.001, zp + 0.0025, 0, paper, SJ); if (!up) { box('pad.pillow', 'fabric', x0 + 0.06, x0 + 0.36, y0 + 0.13, y1 - 0.13, zp + 0.001, H, N(0.0135, 0), paper, { as: JT }); }
      if (hi) lathe('paper.roll', 'paper', [up ? x1 - 0.045 : x0 + 0.045, y0 + 0.12, zu - 0.045], Y, [[0, 0.036], [s.d - 0.24, 0.036]], 14, paper); if (hi) for (const y of [y0 + 0.108, y1 - 0.121]) box('paper.holder', 'chrome', (up ? x1 - 0.045 : x0 + 0.045) - 0.008, (up ? x1 - 0.045 : x0 + 0.045) + 0.008, y, y + 0.013, zu - 0.055, zu + 0.001, 0, kS, SJ);
      // (a step up to it)
      if (s.look === 'steel' || s.look === 'chair') { if (hi) box('step', 'powder', stepAt, stepAt + 0.32, y0 + 0.002, y0 + 0.3, 0.17, 0.195, 0, kD, SJ); if (hi) for (const x of [stepAt + 0.02, stepAt + 0.28]) box('step.leg', 'chrome', x, x + 0.02, y0 + 0.012, y0 + 0.29, 0, 0.1705, 0, kS, SJ); }
      else { box('step', 'gloss', stepAt, stepAt + 0.355, y0 + 0.002, y0 + 0.0505, 0.1, 0.27, 0, kS, SJ); box('step.tread', 'rubber', stepAt + 0.01, stepAt + 0.35, y0 + 0.006, y0 + 0.0495, 0.2695, 0.276, 0, kD, SJ); }
      return done({ wall: true, clearance: { front: 0.8, back: 0, side: 0 } });
    },
  });
  void torus;
})();
