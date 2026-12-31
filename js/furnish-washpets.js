// What a laundromat and a pet shop have that no other shop does.
// `coinwash`: kind washer, big, dryer (one over another). Looks: steel, white, retro, color.
// `foldtable`: to fold on, from both sides. Looks: laminate, steel, butcher, bins.
// `boilertank`: water heaters. Looks: tank, pair.
// `pettank`: glass with fish, reptiles or small pets in it. Looks: steel, black, oak, tower.
// `birdcage`: Looks: dome, flight, pagoda, stack. `cattree`: Looks: post, tower, shelf, nest.
// `petcrates`: to wait in, or cats to adopt. Looks: steel, wire, shell, wood.
// `groomtable`: Looks: hydraulic, folding, electric, cabinet. `dogtub`: Looks: steel, ramp, tiled, shell.
// `petdryer`: Looks: stand, box.
// `laundrysign`: on the wall over the machines. Kinds: word, steps, prices.
// Front toward -y, back at +y (against the wall). Loads after js/furnish-ink.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB, F = MB.furnish, K = MB.meshkit, { lin, torus } = K, { pick } = F, PI = Math.PI, Z = [0, 0, 1], X = [1, 0, 0], Y = [0, 1, 0], FW = [0, -1, 0];
  const { SPECIES, palette, AL, UP, SJ, ctx, done } = F.shopKit, JT = { joint: true }, JR = { as: { joint: true } };
  const DARK = 0x26272a, STEEL = 0xc0c4c8, WHITE = 0xf4f2ec, GLASS = 0xe4f0f0;
  const WOODY = { finish: ['wood', 'painted'], species: Object.keys(SPECIES) }, WALL = { wall: true, clearance: { front: 0.8, back: 0, side: 0 } };
  const dim = (k, v) => k.map((q) => Math.min(1, q * v)), seeded = (s, r) => ({ seed: Math.floor(r() * 1e9) });
  const LAUNDRY = [0x2a3a5a, 0xc85a4a, 0xe8e2d4, 0x6a8a70, 0xd8b060, 0x8aa8c0, 0x5a4a6a];

  // ---- on the laundry's walls, over the machines ------------------------------------------------------------------
  // word: what a wall is for, big. Looks: letters (cut, between two stripes), band (a painted board with suds), lit (a
  // light box). steps: how it is done, in four cards. prices: what each machine takes
  F.family({
    id: 'laundrysign', name: 'Laundry wall signs', kind: 'walldecor', budget: { l0: 9000, l1: 300 },
    slots: { kind: ['word', 'steps', 'prices'], look: ['letters', 'band', 'lit'], say: ['WASH', 'DRY', 'FOLD', 'LAUNDRY'] },
    dims: { w: (s) => ({ word: [1.2, 3.2], steps: [1.6, 2.2], prices: [0.8, 1.05] }[s.kind]), d: (s) => (s.look === 'lit' ? [0.08, 0.1] : [0.03, 0.04]), h: (s) => (s.kind === 'word' ? [0.36, 0.56] : [0.5, 0.6]) },
    rules: () => [], styles: { coin: { kind: ['word', 'steps', 'prices'] } },
    palette: (s, r) => ({ seed: Math.floor(r() * 1e9), main: pick([0x1f5fa0, 0x14807c, 0xc8402e, 0xd87a1e, 0x3a4a78], r), pale: pick([0xe8f0f4, 0xf6f2e4, 0xe2efe8], r) }), details: () => ['sign'],
    build(s, lod, m) {
      const c = ctx(s, lod, m), { hi, N, R, box, lathe, x0, x1, y0, y1, W, H } = c, L = s.look, kM = lin(s.colors.main), kP = lin(s.colors.pale), kI = dim(kM, 0.62), kW = lin(WHITE), yf = y0 + 0.008;
      const disc = (x, z, r, y, k, q = 20) => lathe('sign', 'gloss', [x, y + 0.0004, z], FW, [[0, r], [0.0022, r], [0.003, r * (r < 0.05 ? 0.84 : 0.96)]], q, k);
      const ring = (x, z, r, y, k) => { disc(x, z, r, y, k, 22); disc(x, z, r * 0.8, y - 0.003, kP, 20); };
      if (!hi) { box('sign', 'gloss', x0, x1, L === 'letters' && s.kind === 'word' ? y1 - 0.02 : yf, y1, 0, H, 0, L === 'letters' ? kM : s.kind === 'word' ? kM : kP, SJ); return done(WALL); }
      if (s.kind === 'word' && L === 'letters') {
        for (const [a, b] of [[0, 0.03], [0.042, 0.054], [H - 0.03, H]]) for (let i = 0, n = Math.ceil(W / 0.5); i < n; i++) box('sign', 'gloss', x0 + (i * W) / n, x0 + ((i + 1) * W) / n, y1 - 0.012, y1, a, b, 0, a === 0.042 ? kI : kM, SJ);
        F.words(m, 'sign', 'gloss', s.say, 0, (0.054 + H - 0.03) / 2, H - 0.15, y0 + 0.004, y1, kM, { mid: true, wide: W - 0.12 });
      } else {
        const lit = L === 'lit', f = 0.022; box('sign', lit ? 'powder' : 'gloss', x0, x1, yf, y1, 0, H, 0.004, lit ? lin(0x3a3d42) : s.kind === 'word' ? kM : kP); let y = yf;
        if (lit) { box('sign', 'screen', x0 + f, x1 - f, yf - 0.004, yf + 0.005, f, H - f, 0, s.kind === 'word' ? dim(kP, 0.92) : kP, SJ); y = yf - 0.004; }
        const kT = lit ? kM : kW;
        if (s.kind === 'word') {
          const w = F.words(m, 'sign', 'gloss', s.say, 0, H / 2, H - 0.17, y - 0.004, y + 0.0005, kT, { mid: true, wide: W - 0.5 }).w;
          // (suds, bigger toward the ends)
          for (const g of [-1, 1]) { const a = w / 2 + 0.09, b = W / 2 - 0.05; let q = 0; for (let x = a + 0.03; x < b - 0.03 && q < 7; q++) { const r = 0.018 + 0.03 * R(), z = 0.07 + r + (H - 0.14 - 2 * r) * ((q * 0.62 + 0.2) % 1); if (x + r > b) break; disc(g * (x + r * 0.5), z, r, y, q % 3 === 1 ? dim(kT, 0.8) : kT, 14); x += r * 1.7 + 0.03; } }
        } else if (s.kind === 'prices') {
          box('sign', 'gloss', x0 + f, x1 - f, y - 0.002, y + 0.0005, H - 0.13, H - f, 0, kM, SJ); F.words(m, 'sign', 'gloss', 'PRICES', 0, H - 0.076, 0.06, y - 0.005, y - 0.0015, kW, { mid: true, wide: W - 0.2 });
          const add = Math.floor(R() * 4), P = [['SMALL WASH', 2.75, 400], ['LARGE WASH', 4.5, 700], ['BIG LOAD', 7.25, 1000], ['DRY 8 MIN', 0.25, 100]], st = (H - 0.17) / P.length;
          P.forEach(([t, usd, yen], i) => { const z = H - 0.145 - (i + 0.5) * st, n = F.JP ? yen + (i < 3 ? 100 * (add % 3) : 0) + '円' : (usd + (i < 3 ? add * 0.25 : 0)).toFixed(2); F.flatWords(m, 'sign', 'gloss', t, { o: [x0 + 0.05 + W * 0.27, y, z], u: X, v: Z, w: FW }, 0.038, kI, { mid: true, wide: W * 0.5 }); F.flatWords(m, 'sign', 'gloss', n, { o: [x1 - 0.05 - W * 0.12, y, z], u: X, v: Z, w: FW }, 0.05, kM, { mid: true, wide: W * 0.24 }); if (i) for (let q = 0; q < 3; q++) box('sign', 'gloss', x0 + 0.05 + (q * (W - 0.1)) / 3, x0 + 0.05 + ((q + 1) * (W - 0.1)) / 3, y - 0.0015, y + 0.0005, z + st / 2 - 0.002, z + st / 2 + 0.002, 0, dim(kP, 0.78), SJ); });
        } else {
          // (load it, soap, pay, press start: a card each, its number, its picture, its word)
          const w = (W - 2 * f - 0.05) / 4, T = ['LOAD', 'SOAP', 'PAY', 'START'];
          T.forEach((t, i) => {
            const a = x0 + f + 0.01 + i * (w + 0.01), xm = a + w / 2, yc = y - 0.002, zc = H * 0.54, r = Math.min(w * 0.3, H * 0.2); box('sign', 'gloss', a, a + w, yc, y + 0.0005, f + 0.01, H - f - 0.01, 0, i % 2 ? dim(kP, 0.9) : dim(kP, 0.97), SJ);
            disc(a + 0.055, H - f - 0.058, 0.034, yc, kM); F.flatWords(m, 'sign', 'gloss', String(i + 1), { o: [a + 0.055, yc - 0.003, H - f - 0.058], u: X, v: Z, w: FW }, 0.036, kW, { mid: true }); F.flatWords(m, 'sign', 'gloss', t, { o: [xm, yc, f + 0.055], u: X, v: Z, w: FW }, 0.05, kI, { mid: true, wide: w - 0.05 });
            const bit = (p, q, e, g, k, l = 1) => box('sign', 'gloss', xm + p * r, xm + q * r, yc - 0.0016 * l, yc + 0.0005, zc + e * r, zc + g * r, 0, k, SJ);
            if (i === 0) { bit(-0.95, 0.95, -1, 1, kM); ring(xm, zc - r * 0.12, r * 0.66, yc - 0.0014, kW); bit(-0.75, 0, 0.72, 0.88, kW, 2); }
            else if (i === 1) { bit(-0.55, 0.55, -1, 0.5, kM); bit(-0.25, 0.25, 0.45, 0.72, kI, 1.6); bit(-0.38, 0.38, 0.7, 0.98, kI, 1.2); disc(xm, zc - r * 0.3, r * 0.34, yc - 0.0014, kW); }
            else if (i === 2) { ring(xm - r * 0.25, zc + r * 0.1, r * 0.7, yc, kM); disc(xm + r * 0.55, zc - r * 0.42, r * 0.44, yc - 0.004, kI); }
            else { disc(xm, zc, r * 0.95, yc, lin(0x2f9a58), 26); m.as('sign', 'gloss', () => { const P = [[-0.3, -0.5], [0.55, 0], [-0.3, 0.5]].map(([p, q]) => [xm + p * r, yc - 0.0042, zc + q * r]); m.tri(P[0], P[1], P[2], FW, kW); }, { solid: false, joint: true, sharp: true }); }
          });
        }
      }
      return done(WALL);
    },
  });

  // ---- washers and dryers -----------------------------------------------------------------------------------------
  F.family({
    id: 'coinwash', name: 'Coin washers and dryers', kind: 'laundry', budget: { l0: 9000, l1: 700 },
    slots: { kind: ['washer', 'big', 'dryer'], look: ['steel', 'white', 'retro', 'color'], tone: ['blue', 'orange', 'teal', 'red', 'yellow'] },
    dims: { w: (s) => ({ washer: [0.68, 0.76], big: [0.86, 1.0], dryer: [0.78, 0.86] })[s.kind], d: (s) => ({ washer: [0.76, 0.84], big: [0.96, 1.08], dryer: [0.92, 1.02] })[s.kind], h: (s) => ({ washer: [1.06, 1.14], big: [1.38, 1.5], dryer: [1.94, 2.04] })[s.kind] },
    rules: () => [], styles: { coin: { look: ['steel', 'white', 'retro', 'color'] } }, palette: seeded, details: () => ['body', 'door', 'panel'],
    build(s, lod, m) {
      const c = ctx(s, lod, m), { hi, N, R, box, rod, lathe, x0, x1, y0, y1, W, H } = c, L = s.look, kT = lin({ blue: 0x2560a0, orange: 0xe07a26, teal: 0x2a8a8a, red: 0xc0302a, yellow: 0xe0b030 }[s.tone]), kS = lin(0xbcc1c5), kD = lin(DARK), kB = L === 'steel' ? kS : L === 'color' ? kT : L === 'retro' ? lin(0xe8dcc0) : lin(0xf0f1f0), mb = L === 'steel' ? 'stainless' : 'gloss', yf = y0 + 0.06, dry = s.kind === 'dryer';
      box('body', mb, x0, x1, yf, y1 - 0.02, 0.05, H, N(0.008, 0), kB, JR); box('body.kick', 'powder', x0 + 0.01, x1 - 0.01, yf + 0.03, y1 - 0.04, 0, 0.0505, 0, kD, SJ);
      const one = (z0, z1, r, i) => {
        const zp = z1 - (dry ? 0.16 : s.kind === 'big' ? 0.24 : 0.2), zc = (z0 + zp) / 2, kP = L === 'steel' || L === 'color' ? kD : L === 'retro' ? kT : lin(0xd8dcde);
        // (the controls over the door: a screen or knobs, the slot and its button)
        box('panel.' + i, L === 'steel' || L === 'color' ? 'plastic' : 'gloss', x0 + 0.012, x1 - 0.012, yf - 0.012, yf + 0.0005, zp, z1 - 0.012, N(0.003, 0), kP);
        const zm = (zp + z1 - 0.012) / 2, yp = yf - 0.0117; if (hi) { if (L === 'retro') { for (const e of [-0.2, -0.05]) lathe('panel.knob', 'chrome', [x0 + W / 2 + e * W, yp, zm], FW, [[0, 0.03], [0.008, 0.03], [0.01, 0.018], [0.028, 0.016]], 14, lin(STEEL)); } else { box('panel.' + i, 'screen', x0 + W * 0.2, x0 + W * 0.48, yp - 0.002, yp + 0.0005, zm - 0.03, zm + 0.035, 0, lin(0x123848), SJ); F.words(m, 'panel.lit', 'screen', dry ? '8 MIN' : ['28 MIN', 'COLD', '4.50', 'HOT'][(i + Math.floor(H * 1000) + (s.colors.seed | 0)) % 4], x0 + W * 0.34, zm - 0.016, 0.036, yp - 0.0054, yp - 0.0014, lin(0x8af0e0), { wide: W * 0.24 }); for (let b = 0; b < 4; b++) lathe('panel.button', 'gloss', [x0 + W * 0.54 + b * 0.036, yp, zm], FW, [[0, 0.012], [0.004, 0.011]], 10, lin(b === 3 ? 0x3aa050 : WHITE)); } box('panel.coin', 'stainless', x1 - 0.13, x1 - 0.035, yf - 0.026, yf - 0.0115, zp + 0.012, z1 - 0.024, 0.002, kS, JR); box('panel.' + i, 'powder', x1 - 0.089, x1 - 0.083, yf - 0.0275, yf - 0.0255, zm, zm + 0.035, 0, kD, SJ); F.words(m, 'panel.text', 'plastic', dry ? 'DRYER' : s.kind === 'big' ? '60 LB' : '20 LB', x0 + W * 0.6, zm - 0.05, 0.026, yp - 0.0034, yp + 0.0006, lin(L === 'steel' || L === 'color' ? WHITE : 0x2a3a4a), { wide: W * 0.16 }); if (!dry) { F.words(m, 'panel.soap.text', 'plastic', 'SOAP', x0 + 0.014 + W * 0.085, zm + 0.008, 0.02, yf - 0.0194, yf - 0.0154, lin(0x3a6aa0), { wide: W * 0.1 }); box('panel.soap', 'plastic', x0 + 0.028, x0 + W * 0.17, yf - 0.016, yf - 0.0115, zm - 0.035, zm + 0.04, 0, lin(0xe8eaea), SJ); } }
        // (the door: a ring of steel, dark glass, washing against it)
        const q = N(30, 10), y = yf + 0.0005; lathe('door.' + i, L === 'white' && !dry ? 'plastic' : 'chrome', [0, y, zc], FW, hi ? [[0, r], [0.02, r], [0.034, r * 0.93], [0.034, r * 0.76], [0.016, r * 0.72]] : [[0, r], [0.034, r * 0.94]], q, L === 'white' && !dry ? lin(0xc8cdd0) : lin(STEEL));
        lathe('door.glass.' + i, 'gloss', [0, y - (hi ? 0.0155 : 0.0335), zc], FW, [[0, r * 0.74], [0.006, r * 0.68], [0.012, r * 0.4]], q, lin(0x1c2428));
        if (hi) { rod('door.handle.' + i, 'chrome', [r * 0.86, y - 0.05, zc - 0.07], [r * 0.86, y - 0.05, zc + 0.07], 0.01, lin(STEEL), { n: 8 }); for (const e of [-0.06, 0.06]) rod('door.handle.' + i, 'chrome', [r * 0.86, y - 0.05, zc + e], [r * 0.86, y - 0.031, zc + e], 0.007, lin(STEEL), { n: 6 }); box('door.hinge.' + i, 'chrome', -r * 0.99, -r * 0.86, y - 0.042, y - 0.0005, zc - 0.05, zc + 0.05, 0.003, lin(STEEL), JR); const n = 3; if (R() < 0.45) for (let j = 0; j < n; j++) { const t = PI * (1.15 + 0.28 * j), a = r * 0.36; lathe('door.wash.' + i, 'fabric', [a * Math.cos(t), y - 0.021, zc + a * Math.sin(t)], FW, [[0, r * 0.26], [0.0045, r * 0.23], [0.0096 + j * 0.0006, r * 0.1]], 10, dim(lin(pick(LAUNDRY, R)), 0.6)); } }
        if (hi && L === 'color') box('body.band.' + i, 'gloss', x0 + 0.02, x1 - 0.02, yf - 0.003, yf + 0.0005, z0 + 0.008, z0 + 0.03, 0, lin(WHITE), SJ);
      };
      if (dry) { const h = (H - 0.06) / 2; one(0.06, 0.06 + h, Math.min(W * 0.38, 0.29), 0); one(0.06 + h, H, Math.min(W * 0.38, 0.29), 1); if (hi) box('body', 'powder', x0 + 0.004, x1 - 0.004, yf - 0.002, yf + 0.0004, 0.057 + h, 0.063 + h, 0, kD, SJ); } else one(0.06, H, s.kind === 'big' ? Math.min(0.36, W * 0.38) : 0.255, 0);
      // (its duct, its hoses: seen past the end of a row)
      if (hi) { if (dry) lathe('duct', 'galvanized', [0, y1 - 0.0205, H - 0.3], Y, [[0, 0.08], [0.02, 0.08]], 14, lin(0xa8acb0)); else for (const [x, k] of [[-0.12, 0xb03028], [0.12, 0x2f6db3]]) lathe('duct', 'rubber', [x, y1 - 0.0205, H - 0.16], Y, [[0, 0.016], [0.0195, 0.016]], 8, lin(k)); }
      return done(dry ? WALL : { topH: H, clearance: { front: 0.9, back: 0, side: 0 } });
    },
  });
  F.family({
    id: 'foldtable', name: 'Laundry folding tables', kind: 'table', budget: { l0: 14000, l1: 900 },
    slots: Object.assign({ look: ['laminate', 'steel', 'butcher', 'bins'] }, WOODY),
    dims: { w: () => [1.3, 2.6], d: () => [0.76, 1.0], h: () => [0.88, 0.94] },
    rules: () => [], styles: { coin: { look: ['laminate', 'steel', 'butcher', 'bins'] } }, palette, details: () => ['top', 'leg', 'goods'],
    build(s, lod, m) {
      const c = ctx(s, lod, m), { hi, N, R, Q, box, rod, lathe, x0, x1, y0, y1, W, H, bm, kB, kW, up, al } = c, L = s.look, kS = lin(0xb8bdc1), kC = lin(pick([0x2a8a8a, 0x2560a0, 0xe07a26, 0x7ab0c8], R));
      if (L === 'laminate') { box('top', 'gloss', x0, x1, y0 + 0.003, y1, H - 0.045, H, N(0.012, 0), lin(0xf0f0ea), JR); if (hi) box('top.edge', 'plastic', x0 + 0.013, x1 - 0.013, y0, y0 + 0.004, H - 0.032, H - 0.013, 0, kC, SJ); box('leg.case', 'gloss', x0 + 0.25, x1 - 0.25, y0 + 0.16, y1 - 0.16, 0.08, H - 0.0445, 0, kC, SJ); box('leg.kick', 'powder', x0 + 0.3, x1 - 0.3, y0 + 0.2, y1 - 0.2, 0, 0.0805, 0, lin(DARK), SJ); if (hi) { /* (doors both sides, a word for the last person, a power point on each end; the top's trim) */ const a = x0 + 0.25, b = x1 - 0.25, kF = kC.map((v) => v * 0.62), z1 = H - 0.075, n = Math.max(2, Math.round((b - a) / 0.5)), p = (b - a - 0.04) / n; for (const e of [-1, 1]) { const y = e < 0 ? y0 + 0.16 : y1 - 0.16, put = (nm, mt, u, v, f, g, d, k, d0 = -0.0006) => box(nm, mt, u, v, e < 0 ? y - d : y + d0, e < 0 ? y - d0 : y + d, f, g, 0, k, SJ); put('leg.plate', 'stainless', a + 0.004, b - 0.004, 0.084, 0.17, 0.0045, kS); for (let i = 0; i < n; i++) { const u = a + 0.02 + i * p + 0.005, v = a + 0.02 + (i + 1) * p - 0.005; F.rim((q, r, f, g) => put('leg.door', 'gloss', q, r, f, g, 0.0062, kF), u, v, 0.185, z1, 0.03); const h = i % 2 ? u + 0.01 : v - 0.022; put('leg.pull', 'chrome', h, h + 0.012, z1 - 0.22, z1 - 0.08, 0.02, kS, 0.0052); } F.words(m, 'leg.word', 'gloss', 'PLEASE FOLD AND GO', (a + b) / 2, H - 0.036, 0.018, e < 0 ? y0 - 0.0036 : y1 - 0.0004, e < 0 ? y0 + 0.0004 : y1 + 0.0036, lin(0x2a2c30), { back: e > 0, wide: (b - a) * 0.6 }); } for (const e of [-1, 1]) { const x = e < 0 ? a : b, side = (nm, mt, u, v, f, g, d, k, d0 = -0.0006) => box(nm, mt, e < 0 ? x - d : x + d0, e < 0 ? x - d0 : x + d, u, v, f, g, 0, k, SJ); F.rim((q, r, f, g) => side('leg.end', 'gloss', q, r, f, g, 0.0055, kF), y0 + 0.18, y1 - 0.18, 0.11, z1, 0.03); side('leg.outlet', 'plastic', -0.038, 0.038, 0.42, 0.54, 0.006, lin(0xe8e6e0)); for (const z of [0.455, 0.505]) side('leg.outlet', 'plastic', -0.012, 0.012, z - 0.012, z + 0.012, 0.0095, lin(0x3a3c42), 0.0052); } for (const y of [y0 + 0.05, y1 - 0.054]) box('top.line', 'plastic', x0 + 0.03, x1 - 0.03, y, y + 0.004, H - 0.003, H + 0.0006, 0, kC, SJ); for (let i = 1; i < 3; i++) box('top.line', 'plastic', x0 + (W * i) / 3 - 0.002, x0 + (W * i) / 3 + 0.002, y0 + 0.0545, y1 - 0.0545, H - 0.003, H + 0.0006, 0, kC, SJ); } }
      else if (L === 'steel') { box('top', 'stainless', x0, x1, y0, y1, H - 0.04, H, N(0.005, 0), kS); for (const x of [x0 + 0.06, x1 - 0.06]) for (const y of [y0 + 0.07, y1 - 0.07]) rod('leg', 'stainless', [x, y, 0], [x, y, H - 0.0395], 0.022, kS, { n: N(12, 4) }); box('leg.shelf', 'stainless', x0 + 0.04, x1 - 0.04, y0 + 0.05, y1 - 0.05, 0.24, 0.265, 0, kS, SJ); if (hi) { /* (a raised lip all round, the sheets' welded seams, a rail to hang things, feet that level, collars where the shelf is clamped) */ const kD2 = kS.map((v) => v * 0.6), n = Math.max(2, Math.round(W / 0.6)); F.rim((a, b, c, d) => box('top.lip', 'stainless', a, b, c, d, H - 0.003, H + 0.0022, 0, kD2, SJ), x0 + 0.012, x1 - 0.012, y0 + 0.012, y1 - 0.012, 0.007); for (let i = 1; i < n; i++) { const x = x0 + (W * i) / n; box('top.seam', 'stainless', x - 0.0025, x + 0.0025, y0 + 0.0195, y1 - 0.0195, H - 0.003, H + 0.0006, 0, kD2, SJ); } for (const x of [x0 + 0.06, x1 - 0.06]) for (const y of [y0 + 0.07, y1 - 0.07]) { lathe('leg', 'chrome', [x, y, 0.226], [0, 0, 1], [[0, 0.029], [0.0145, 0.029]], 14, kS); lathe('leg', 'rubber', [x, y, 0], [0, 0, 1], [[0, 0.03], [0.012, 0.03], [0.024, 0.0235]], 14, lin(DARK)); } for (const y of [y0 + 0.07, y1 - 0.07]) rod('leg.rail', 'chrome', [x0 + 0.075, y, H - 0.13], [x1 - 0.075, y, H - 0.13], 0.008, kS, { n: 8 }); } }
      else if (L === 'butcher') { const n = N(5, 1), w = (y1 - y0) / n; for (let i = 0; i < n; i++) box('top', s.species, x0, x1, y0 + i * w + (i ? 0.0006 : 0), y0 + (i + 1) * w - (i < n - 1 ? 0.0006 : 0), H - 0.05, H, 0, dim(kW, 0.94 + 0.05 * (i % 3)), Object.assign({}, SJ, AL)); for (const x of [x0 + 0.04, x1 - 0.12]) for (const y of [y0 + 0.04, y1 - 0.12]) box('leg', bm, x, x + 0.08, y, y + 0.08, 0, H - 0.0495, 0, kB, up); box('leg.rail', bm, x0 + 0.1195, x1 - 0.1195, y0 + 0.06, y0 + 0.085, H - 0.15, H - 0.0495, 0, kB, al); box('leg.rail', bm, x0 + 0.1195, x1 - 0.1195, y1 - 0.085, y1 - 0.06, H - 0.15, H - 0.0495, 0, kB, al); box('leg.shelf', bm, x0 + 0.05, x1 - 0.05, y0 + 0.1195, y1 - 0.1195, 0.2, 0.23, 0, kB, al); }
      else { box('top', s.species, x0, x1, y0, y1, H - 0.035, H, N(0.005, 0), kW, AL); const n = Math.max(2, Math.round(W / 0.65)), w = (W - 0.06) / n; for (let i = 0; i <= n; i++) { const x = x0 + 0.03 + i * w; box('leg.side', bm, x - 0.012, x + 0.012, y0 + 0.05, y1 - 0.05, 0.08, H - 0.0345, 0, kB, up); } box('leg.shelf', bm, x0 + 0.018, x1 - 0.018, y0 + 0.05, y1 - 0.05, 0.05, 0.0805, 0, kB, al); box('leg.mid', bm, x0 + 0.0415, x1 - 0.0415, -0.01, 0.01, 0.0793, H - 0.0338, 0, dim(kB, 0.9), al); box('leg.kick', 'powder', x0 + 0.05, x1 - 0.05, y0 + 0.1, y1 - 0.1, 0, 0.0505, 0, lin(DARK), SJ); for (let i = 0; i < n; i++) for (const e of [-1, 1]) if (R() < 0.75) { const x = x0 + 0.03 + (i + 0.5) * w; box('basket.' + i, 'plastic', x - 0.2, x + 0.2, e < 0 ? y0 + 0.07 : 0.03, e < 0 ? -0.03 : y1 - 0.07, 0.08, 0.34, N(0.02, 0), lin(pick([0xf0f0ea, 0x7ab0c8, 0xd88a9a], R)), JR); } }
      // (what has been folded, what is still to do)
      let x = x0 + 0.1 + 0.2 * R(); Q.lay('goods', 'folded', x, Math.min(x1 - 0.06, x + 0.7), y0 + 0.08, y0 + 0.36, H, H + 0.3); if (W > 1.7) { const bx = x1 - 0.42; box('goods.basket', 'plastic', bx, bx + 0.34, y1 - 0.36, y1 - 0.1, H - 0.0005, H + 0.2, N(0.02, 0), lin(0xe8eaea), JR); for (let i = 0; i < N(4, 1); i++) Q.ball('goods.wash', 'fabric', bx + 0.08 + 0.06 * i, y1 - 0.23 + 0.03 * (i % 2 ? 1 : -1), H + 0.244 + 0.004 * (i % 3), 0.06, lin(pick(LAUNDRY, R)), N(10, 6)); }
      return done({ topH: H, clearance: { front: 0.9, back: 0.9, side: 0.6 } });
    },
  });
  F.family({
    id: 'boilertank', name: 'Water heaters', kind: 'equipment', budget: { l0: 8000, l1: 600 },
    slots: { look: ['tank', 'pair'], tone: ['white', 'gray', 'blue'] },
    dims: { w: (s) => (s.look === 'pair' ? [1.3, 1.5] : [0.62, 0.72]), d: () => [0.7, 0.8], h: () => [1.85, 2.05] },
    rules: () => [], styles: { coin: { look: ['tank', 'pair'] } }, palette: seeded, details: () => ['tank', 'pipe', 'flue'],
    build(s, lod, m) {
      const c = ctx(s, lod, m), { hi, N, box, rod, lathe, x0, x1, y0, y1, W, H } = c, n = s.look === 'pair' ? 2 : 1, w = W / n, r = Math.min(w / 2 - 0.02, 0.3), zt = H - 0.32, kT = lin({ white: 0xe8e8e4, gray: 0xa8adb0, blue: 0x5a7a9a }[s.tone]), kC = lin(0xb8703e), kG = lin(0xa8acb0);
      for (let i = 0; i < n; i++) {
        const x = x0 + (i + 0.5) * w; lathe('tank.' + i, 'gloss', [x, 0, 0.1], Z, [[0, r - 0.01], [0.02, r], [zt - 0.14, r], [zt - 0.1, r * 0.86]], N(26, 10), kT); for (let q = 0; q < N(3, 1); q++) { const t = (q * 2 * PI) / 3; if (hi) rod('tank.foot', 'iron', [x + r * 0.7 * Math.cos(t), r * 0.7 * Math.sin(t), 0], [x + r * 0.7 * Math.cos(t), r * 0.7 * Math.sin(t), 0.101], 0.018, lin(DARK), { n: 8 }); else lathe('tank.foot', 'iron', [x, 0, 0], Z, [[0, r * 0.6], [0.101, r * 0.6]], 6, lin(DARK)); }
        rod('flue.' + i, 'galvanized', [x, 0, zt - 0.001], [x, 0, H], 0.06, kG, { n: N(14, 6) }); if (hi) lathe('flue.' + i, 'galvanized', [x, 0, zt + 0.02], Z, [[0, 0.1], [0.07, 0.061]], 16, kG);
        for (const [e, k] of [[-1, kC], [1, kC]]) { const px = x + e * r * 0.55; rod('pipe.' + i, 'brass', [px, 0.02, zt - 0.012], [px, 0.02, H - 0.08], 0.013, k, { n: N(8, 4) }); rod('pipe.' + i, 'brass', [px, 0.02, H - 0.08], [px, y1 - 0.0005, H - 0.08], 0.0125, k, { n: N(8, 4) }); if (hi) lathe('pipe.valve', 'gloss', [px, 0.02, zt + 0.1], FW, [[0.012, 0.03], [0.02, 0.03]], 10, lin(e < 0 ? 0xc0302a : 0x2f6db3)); }
        box('tank.box', 'plastic', x - 0.07, x + 0.07, -r - 0.045, -r + 0.018, 0.2, 0.34, N(0.004, 0), lin(DARK), JR); if (hi) { lathe('tank.dial', 'gloss', [x, -r - 0.0445, 0.27], FW, [[0, 0.03], [0.018, 0.026]], 14, lin(0xc0302a)); box('tank.label', 'paper', x - 0.08, x + 0.08, -r - 0.002, -r + 0.013, 0.8, 1.04, 0, lin(0xf0e8c0), SJ); }
      }
      void y0; return done({ clearance: { front: 0.5, back: 0, side: 0 } });
    },
  });

  // ---- glass with something living in it ----------------------------------------------------------------------------
  const FISH = [0xe87a26, 0xe0b030, 0x3a80c0, 0xd0402e, 0xd8dce0, 0x8a5ab0], PLANT = [0x3a7a3a, 0x5a9a4a, 0x2e6a4a];
  const tuft = (Q, n, x, y, z, h, k, q) => { for (let i = 0; i < q; i++) { const t = i * 2.4, r = 0.012 + 0.004 * i; Q.poly(n, 'gloss', [x + r * Math.cos(t), y + r * Math.sin(t), z], [Math.cos(t), Math.sin(t), 0], Z, [[-0.007, 0], [0.007, 0], [0.014 + h * 0.12, h * 0.6], [h * 0.22, h * (0.8 + 0.05 * (i % 4))], [0.0, h * 0.62]], 0.0025, dim(k, 0.85 + 0.1 * (i % 3))); } };
  F.family({
    id: 'pettank', name: 'Pet shop tanks', kind: 'shelving', budget: { l0: 46000, l1: 2400 },
    slots: Object.assign({ of: ['fish', 'reptiles', 'small'], look: ['steel', 'black', 'oak', 'tower'] }, WOODY),
    dims: { w: () => [0.8, 2.3], d: () => [0.46, 0.56], h: (s) => (s.look === 'tower' ? [1.9, 2.05] : [1.6, 1.85]) },
    rules: () => [], styles: { pets: { look: ['steel', 'black', 'oak', 'tower'] } }, palette, details: () => ['frame', 'glass', 'floor', 'pet'],
    build(s, lod, m) {
      const c = ctx(s, lod, m), { hi, N, R, Q, box, rod, lathe, x0, x1, y0, y1, W, H, bm, kB, kW, up, al } = c, L = s.look, wood = L === 'oak' || L === 'tower', fm = wood ? bm : 'powder', kF = wood ? kB : lin(L === 'steel' ? 0x9aa0a4 : 0x1c1c1f), fo = wood ? up : SJ, rows = L === 'tower' ? 3 : 2, zb = wood ? 0.5 : 0.36, ft = 0.03, n = Math.max(1, Math.round(W / (s.of === 'fish' ? 0.72 : 0.62))), cw = (W - ft) / n, ch = (H - zb - (wood ? 0.05 : 0.02)) / rows, wet = s.of === 'fish';
      for (const [i, x] of [[0, x0], [1, x1 - ft]]) for (const y of [y0, y1 - ft]) box('frame.post.' + i, fm, x, x + ft, y, y + ft, 0, H - (wood ? 0.0295 : 0.001), 0, kF, fo);
      if (wood) { box('frame.case', bm, x0 + ft - 0.0005, x1 - ft + 0.0005, y0 + 0.012, y1 - 0.004, 0.07, zb - 0.0195, 0, kB, up); box('frame.kick', 'powder', x0 + 0.05, x1 - 0.05, y0 + 0.05, y1 - 0.03, 0, 0.0705, 0, lin(DARK), SJ); if (hi) { const q = Math.max(2, Math.round(W / 0.45)), w = (W - 2 * ft) / q; for (let i = 0; i < q; i++) { const a = x0 + ft + i * w; box('frame.door', bm, a + 0.004, a + w - 0.004, y0 + 0.0, y0 + 0.0125, 0.085, zb - 0.03, 0.002, dim(kB, 1.06), up); Q.T.knob('frame.knob', i % 2 ? a + 0.04 : a + w - 0.04, y0 + 0.0005, zb - 0.1, lin(0xb8bcc0), 0.011); } } box('frame.top', s.species, x0, x1, y0, y1, H - 0.03, H, N(0.004, 0), kW, AL); }
      else { box('frame.low', fm, x0 + ft - 0.0005, x1 - ft + 0.0005, y0 + 0.004, y1 - 0.004, 0.1, 0.125, 0, kF, SJ); for (let i = 0, x = x0 + 0.06; x + 0.3 < x1 - 0.04; i++, x += 0.34) box('stock.' + i, i % 2 ? 'plastic' : 'carton', x, x + 0.3, y0 + 0.06, y1 - 0.06, 0.1245, 0.27, 0, lin(pick([0x7ab0c8, 0xb08a5a, 0xe8e6e0], R)), SJ); }
      for (let j = 0; j < rows; j++) {
        const z = zb + j * ch; box('frame.shelf.' + j, fm, x0 + ft - 0.0005, x1 - ft + 0.0005, y0 + 0.002, y1 - 0.002, z - 0.02, z, 0, kF, wood ? al : SJ);
        // (a hood over each row, its lamp under it)
        const zt = z + ch - 0.0195, hh = 0.09; box('hood.' + j, fm, x0 + ft - 0.003, x1 - ft + 0.003, y0 + 0.003, y1 - 0.003, zt - hh, zt + 0.0003, 0, dim(kF, 0.92), wood ? al : SJ); box('light.' + j, 'screen', x0 + 0.06, x1 - 0.06, y0 + 0.1, y0 + 0.16, zt - hh - 0.008, zt - hh + 0.0005, 0, lin(wet ? 0xdcecff : 0xfff0d0), SJ);
        const top = zt - hh - 0.03; box('back.' + j, 'gloss', x0 + ft + 0.0005, x1 - ft - 0.0005, y1 - 0.02, y1 - 0.0045, z - 0.0005, zt - hh + 0.0005, 0, lin(wet ? 0x1e4a78 : s.of === 'reptiles' ? 0x6a5236 : 0xc8d8c0), SJ);
        for (let i = 0; i < N(n, 1); i++) {
          const a = x0 + ft / 2 + i * cw + (i ? 0.008 : ft / 2 + 0.002), b = hi ? x0 + ft / 2 + (i + 1) * cw - (i < n - 1 ? 0.008 : ft / 2 + 0.002) : x1 - ft - 0.002, ya = y0 + 0.02, yb = y1 - 0.0205, kFl = lin(wet ? pick([0xc8b890, 0x3a4048, 0x5a80a0], R) : s.of === 'reptiles' ? pick([0xc8a068, 0x8a6a44], R) : 0xd8c090);
          box('glass.' + j, 'glass.case', a, b, ya - 0.004, ya, z - 0.0002, top, 0, lin(GLASS), SJ); if (hi) { for (const x of [a, b - 0.003]) box('glass.side.' + j, 'glass.case', x, x + 0.003, ya + 0.0005, yb - 0.0005, z - 0.0002, top - 0.0005, 0, lin(GLASS), SJ); }
          box('floor.' + j, 'felt', a + 0.004, b - 0.004, ya + 0.001, yb - 0.001, z - 0.0004, z + 0.035, 0, kFl, SJ);
          if (!hi) { box('pet.' + j, 'felt', a + (b - a) * 0.2, b - (b - a) * 0.2, 0.0, 0.1, z + 0.034, z + 0.14, 0, lin(wet ? 0x3a7a4a : 0x8a6a4a), SJ); continue; }
          const xm = (a + b) / 2, w = b - a, zf = z + 0.0345;
          if (wet) { for (let q = 0; q < 3; q++) tuft(Q, 'plant', a + w * (0.18 + 0.32 * q), yb - 0.08 + 0.02 * (q % 2), zf - 0.002, 0.12 + 0.08 * R(), lin(pick(PLANT, R)), 5); Q.ball('rock', 'stone', a + w * (0.35 + 0.3 * R()), yb - 0.17, zf + 0.021, 0.036, lin(0x6a6a68), 9); const nf = 5 + Math.floor(R() * 4), k = lin(pick(FISH, R)), k2 = lin(pick(FISH, R)); for (let q = 0; q < nf; q++) { const e = 0.8 + 0.5 * R(), x = a + 0.06 + (w - 0.12) * ((q + 0.5) / nf), y = ya + 0.05 + 0.09 * R(), zz = zf + 0.07 + (top - zf - 0.12) * R(), d = R() < 0.5 ? 1 : -1, kk = q % 3 ? k : k2; lathe('pet', 'gloss', [x - d * 0.024 * e, y, zz], [d, 0, 0], [[0, 0.003], [0.012 * e, 0.0105 * e], [0.03 * e, 0.0115 * e], [0.046 * e, 0.003]], 7, kk, { as: { wall: true } }); /* (swimming) */ Q.poly('pet.tail', 'gloss', [x - d * 0.022 * e, y, zz], [d, 0, 0], Z, [[0.002, -0.0025], [0.002, 0.0025], [-0.017 * e, 0.013 * e], [-0.017 * e, -0.013 * e]], 0.0022, dim(kk, 0.85)); } }
          else if (s.of === 'reptiles') { rod('branch', 'pine', [a + 0.05, 0.05, zf - 0.004], [b - 0.07, 0.09, zf + (top - z) * 0.5], 0.013, lin(0x6a4a2c), { n: 8 }); Q.ball('rock', 'stone', b - 0.1, -0.06, zf + 0.028, 0.045, lin(0x8a7a64), 9); tuft(Q, 'plant', a + 0.09, yb - 0.06, zf - 0.002, 0.16, lin(pick(PLANT, R)), 6); const k = lin(pick([0x5a9a3a, 0xc8a040, 0x8a6a3a, 0x4a7a5a], R)), y = -0.09, z1 = zf + 0.013, x = xm - 0.06; if (R() < 0.35) { m.as('pet', 'leather', () => torus(m, [xm, y, zf + 0.012], Z, 0.05, 0.0125, 18, 6, k), JT); m.as('pet', 'leather', () => torus(m, [xm, y, zf + 0.03], Z, 0.032, 0.0105, 16, 6, dim(k, 0.85)), JT); } else { lathe('pet', 'leather', [x - 0.09, y, z1], X, [[0, 0.002], [0.07, 0.007], [0.1, 0.0145], [0.15, 0.015], [0.168, 0.0095], [0.18, 0.0125], [0.205, 0.0045]], 8, k); for (const e of [0.015, 0.055]) for (const q of [-1, 1]) rod('pet.leg', 'leather', [x + e, y + q * 0.008, z1], [x + e + 0.008, y + q * 0.032, zf - 0.001], 0.0042, dim(k, 0.9), { n: 5 }); } }
          else { const hx = b - 0.12; box('house', 'pine', hx - 0.065, hx + 0.065, 0.03, 0.15, zf - 0.0005, zf + 0.09, 0, lin(0xc8a070), SJ); Q.poly('house', 'pine', [hx, 0.09, zf + 0.0895], X, Z, [[-0.08, 0], [0.08, 0], [0, 0.05]], 0.14, lin(0xa8784a)); lathe('house', 'felt', [hx, 0.0305, zf + 0.035], FW, [[0, 0.026], [0.0012, 0.026]], 12, lin(0x2a2018)); m.as('wheel', 'plastic', () => torus(m, [a + 0.12, 0.09, zf + 0.075], Y, 0.07, 0.006, 18, 6, lin(pick(FISH, R))), JT); for (let q = 0; q < 3; q++) { const t = (q * PI) / 3; rod('wheel', 'plastic', [a + 0.12 - 0.07 * Math.cos(t), 0.09, zf + 0.075 - 0.07 * Math.sin(t)], [a + 0.12 + 0.07 * Math.cos(t), 0.09, zf + 0.075 + 0.07 * Math.sin(t)], 0.003, lin(WHITE), { n: 5 }); } for (let q = 0; q < 2 + Math.floor(R() * 2); q++) { const k = lin(pick([0xc89a60, 0xe8e0d0, 0x5a4634, 0x9a9088], R)), x = xm - 0.09 + q * 0.085, y = -0.1 + 0.05 * (q % 2); Q.ball('pet', 'felt', x, y, zf + 0.026, 0.028, k, 10); Q.ball('pet.head', 'felt', x + 0.026, y - 0.008, zf + 0.033, 0.017, dim(k, 1.05), 8); for (const e of [-1, 1]) lathe('pet.ear', 'felt', [x + 0.022, y - 0.008 + e * 0.011, zf + 0.045], Z, [[0, 0.005], [0.009, 0.004]], 6, dim(k, 0.8)); } }
        }
      }
      void rod; return done(WALL);
    },
  });
  F.family({
    id: 'birdcage', name: 'Bird cages', kind: 'shelving', budget: { l0: 26000, l1: 1100 },
    slots: { look: ['dome', 'flight', 'pagoda', 'stack'], tone: ['black', 'white', 'brass', 'green'] },
    dims: { w: (s) => ({ dome: [0.62, 0.72], flight: [1.0, 1.3], pagoda: [0.68, 0.8], stack: [0.8, 0.95] })[s.look], d: () => [0.52, 0.62], h: () => [1.65, 1.85] },
    rules: () => [], styles: { pets: { look: ['dome', 'flight', 'pagoda', 'stack'] } }, palette: seeded, details: () => ['stand', 'bars', 'tray', 'pet', 'perch'],
    build(s, lod, m) {
      const c = ctx(s, lod, m), { hi, N, R, Q, box, rod, lathe, x0, x1, y0, y1, W, H } = c, L = s.look, mt = s.tone === 'brass' ? 'brass' : 'powder', k = lin({ black: 0x222226, white: 0xe8e8e4, brass: 0xc09a4a, green: 0x3a5a48 }[s.tone]), ya = y0 + 0.02, yb = y1 - 0.02, xa = x0 + 0.02, xb = x1 - 0.02;
      for (const x of [x0 + 0.03, x1 - 0.03]) for (const y of [y0 + 0.03, y1 - 0.03]) rod('stand', mt, [x, y, 0.0], [x, y, 0.62], 0.013, k, { n: N(8, 4) }); box('stand.shelf', mt, x0 + 0.02, x1 - 0.02, y0 + 0.02, y1 - 0.02, 0.2, 0.216, 0, k, SJ); box('stock', 'gloss', -0.14, 0.12, -0.1, 0.1, 0.2155, 0.46, N(0.02, 0), lin(pick([0xe0b030, 0x3a80c0, 0x5a9a4a], R)), JR);
      const bird = (x, y, z, kk, e) => { lathe('pet', 'felt', [x - 0.035 * e, y, z + 0.004], K.unit([e, 0, 0.75]), [[0, 0.005], [0.02, 0.015], [0.045, 0.018], [0.062, 0.012]], N(9, 5), kk); Q.ball('pet.head', 'felt', x + 0.016 * e, y, z + 0.049, 0.0145, dim(kk, 1.1), N(8, 5)); if (hi) { lathe('pet.beak', 'gloss', [x + 0.028 * e, y, z + 0.047], [e, 0, 0], [[0, 0.004], [0.009, 0.0008]], 5, lin(0xe0a030)); Q.poly('pet.tail', 'felt', [x - 0.034 * e, y, z + 0.008], K.unit([-e, 0, -0.6]), Y, [[0, -0.006], [0.05, -0.008], [0.05, 0.008], [0, 0.006]], 0.003, dim(kk, 0.7)); } };
      const cage = (z0, z1, i) => {
        box('tray.' + i, 'plastic', x0 + 0.0, x1 - 0.0, y0 + 0.0, y1 - 0.0, z0 - 0.055, z0, N(0.008, 0), dim(k, 0.8), JR); const ix = N(Math.round((xb - xa) / 0.034), 5), iy = N(Math.round((yb - ya) / 0.034), 4), b = (x, y) => rod('bars.' + i, mt, [x, y, z0 - 0.002], [x, y, z1], hi ? 0.0022 : 0.005, k, { n: 4 });
        for (let q = 0; q <= ix; q++) { const x = xa + ((xb - xa) * q) / ix; b(x, ya); b(x, yb); } for (let q = 1; q < iy; q++) { const y = ya + ((yb - ya) * q) / iy; b(xa, y); b(xb, y); }
        for (const z of [z0 + 0.001, (z0 + z1) / 2, z1]) { for (const y of [ya, yb]) rod('bars.rim.' + i, mt, [xa, y, z], [xb, y, z], 0.0048, k, { n: N(6, 4) }); for (const x of [xa, xb]) rod('bars.rim.' + i, mt, [x, ya, z], [x, yb, z], 0.0046, k, { n: N(6, 4) }); }
        const zp = z0 + (z1 - z0) * 0.42, yp = hi ? 0.03 : 0; rod('perch.' + i, 'pine', [xa, yp, zp], [xb, yp, zp], 0.007, lin(0xb08a5a), { n: N(8, 4) }); if (hi) { rod('perch.' + i, 'pine', [xa, -0.08, zp + 0.16], [xb, -0.08, zp + 0.16], 0.006, lin(0xb08a5a), { n: 8 }); for (const e of [-1, 1]) box('perch.cup', 'plastic', e * (xb - 0.05) - 0.03, e * (xb - 0.05) + 0.03, ya - 0.002, ya + 0.05, z0 + 0.12, z0 + 0.17, 0.006, lin(0xe8f0f0), JR); }
        const nb = 2 + Math.floor(R() * 2), l = [0x4a9a3a, 0xe8c030, 0x3a80c0, 0xe8e8e4, 0xd8603a]; for (let q = 0; q < nb; q++) bird(xa + (xb - xa) * ((q + 0.6) / (nb + 0.3)), yp, zp + 0.006, lin(l[Math.floor(R() * 5)]), q % 2 ? -1 : 1);
      };
      if (L === 'stack') { const h = (H - 0.68) / 2; cage(0.675, 0.675 + h - 0.07, 0); cage(0.675 + h, H - 0.012, 1); for (const x of [x0 + 0.03, x1 - 0.03]) for (const y of [y0 + 0.006, y1 - 0.006]) rod('stand', mt, [x, y, 0.61], [x, y, 0.62 + h], 0.0055, k, { n: N(6, 4) }); }
      else {
        const zr = L === 'flight' ? H - 0.006 : H - 0.24; cage(0.675, zr, 0);
        if (L !== 'flight') { const top = [0, 0, H - 0.02], P = []; const ix = N(8, 3), iy = N(6, 2); for (let q = 0; q <= ix; q++) for (const y of [ya, yb]) P.push([xa + ((xb - xa) * q) / ix, y]); for (let q = 1; q < iy; q++) for (const x of [xa, xb]) P.push([x, ya + ((yb - ya) * q) / iy]); for (const [x, y] of P) if (L === 'pagoda' || !hi) rod('bars.roof', mt, [x, y, zr], top, hi ? 0.0024 : 0.005, k, { n: 4 }); else { let a = [x, y, zr]; for (const t of [0.3, 0.6, 1]) { const g = t * PI / 2, q = [x * Math.cos(g), y * Math.cos(g), zr + (top[2] - zr) * Math.sin(g)]; rod('bars.roof', mt, a, q, 0.0024, k, { n: 4 }); a = q; } } Q.ball('bars.knob', mt, 0, 0, H - 0.0205, 0.02, k, N(10, 5)); }
      }
      return done({ clearance: { front: 0.7, back: 0, side: 0 } });
    },
  });
  F.family({
    id: 'cattree', name: 'Cat trees', kind: 'decor', budget: { l0: 9000, l1: 600 },
    slots: { look: ['post', 'tower', 'shelf', 'nest'], tone: ['cream', 'gray', 'brown', 'green'] },
    dims: { w: () => [0.5, 0.64], d: () => [0.46, 0.56], h: (s) => ({ post: [1.0, 1.2], tower: [1.55, 1.75], shelf: [1.3, 1.5], nest: [1.15, 1.35] })[s.look] },
    rules: () => [], styles: { pets: { look: ['post', 'tower', 'shelf', 'nest'] } }, palette: seeded, details: () => ['base', 'post', 'deck'],
    build(s, lod, m) {
      const c = ctx(s, lod, m), { hi, N, box, lathe, x0, x1, y0, y1, W, D, H } = c, L = s.look, k = lin({ cream: 0xd8ccb4, gray: 0x8a8e92, brown: 0x7a5a40, green: 0x6a7a5a }[s.tone]), kR = lin(0xc8a878), post = (x, y, a, b) => lathe('post', 'rattan', [x, y, a], Z, [[0, 0.045], [b - a, 0.045]], N(22, 5), kR), deck = (a, b, p, q, z) => box('deck', 'velvet', a, b, p, q, z, z + 0.05, N(0.014, 0), k, JR);
      box('base', 'velvet', x0, x1, y0, y1, 0, 0.05, N(0.014, 0), k, JR); const xl = x0 + 0.1, xr = x1 - 0.1, yb = y1 - 0.1, yf = y0 + 0.1;
      const den = (z, h) => { box('deck.den', 'velvet', x0 + 0.06, x1 - 0.06, y0 + 0.06, y1 - 0.02, z, z + h, N(0.012, 0), dim(k, 0.94), JR); lathe('deck.den', 'felt', [0, y0 + 0.0605, z + h * 0.48], FW, [[0, h * 0.34], [0.0015, h * 0.34]], N(20, 8), lin(0x1e1a18)); };
      if (L === 'post') { post(0, 0.04, 0.0495, H - 0.1); deck(-0.2, 0.2, -0.14, 0.2, H - 0.1005); deck(x0 + 0.02, -0.0465, -0.1, 0.12, H * 0.5); lathe('deck.rim', 'velvet', [0, 0.03, H - 0.0505], Z, [[0, 0.16], [0.05, 0.165]], N(18, 7), dim(k, 0.88)); }
      else if (L === 'tower') { post(xl, yb, 0.0495, H * 0.4); post(xr, yf, 0.0495, H * 0.4); deck(x0 + 0.01, x1 - 0.01, y0 + 0.01, y1 - 0.01, H * 0.4 - 0.0005); den(H * 0.4 + 0.049, 0.3); post(xl, yb, H * 0.4 + 0.3485, H - 0.09); deck(x0, xl + 0.2, yb - 0.24, y1, H - 0.0905); lathe('deck.rim', 'velvet', [xl + 0.04, yb - 0.08, H - 0.041], Z, [[0, 0.13], [0.041, 0.135]], N(16, 7), dim(k, 0.88)); }
      else if (L === 'shelf') { post(xl, yb, 0.0495, H - 0.05); post(xr, yf, 0.0495, H * 0.55); deck(xl + 0.046, x1, y0 + 0.02, 0.1, H * 0.55 - 0.0005); deck(x0, xl + 0.24, yb - 0.14, y1, H - 0.0505); deck(x0, 0.02, -0.06, yb - 0.046, H * 0.3); }
      else { den(0.0495, 0.32); post(0, 0.06, 0.369, H - 0.16); lathe('deck.bowl', 'velvet', [0, 0.02, H - 0.1605], Z, [[0, 0.1], [0.05, 0.2], [0.14, 0.215], [0.16, 0.2]], N(22, 8), k); lathe('deck.bowl', 'fabric', [0, 0.02, H - 0.002], Z, [[0, 0.17], [0.0035, 0.165]], N(18, 5), dim(k, 1.15)); }
      if (hi) { const [x, y, zz] = { nest: [0.05, 0, H - 0.1605], tower: [0.03, y0 + 0.09, H * 0.4], post: [0.12, -0.11, H - 0.1], shelf: [0.06, y0 + 0.09, H * 0.55] }[L]; { c.rod('toy', 'fabric', [x, y, zz + 0.004], [x, y, zz - 0.14], 0.002, lin(DARK), { n: 4 }); c.Q.ball('toy', 'felt', x, y, zz - 0.156, 0.02, lin(0xc0503a), 9); } }
      void W; void D; return done({ clearance: { front: 0.4, back: 0, side: 0 } });
    },
  });

  // ---- grooming ---------------------------------------------------------------------------------------------------
  F.family({
    id: 'petcrates', name: 'Pet crates', kind: 'shelving', budget: { l0: 22000, l1: 1200 },
    slots: Object.assign({ look: ['steel', 'wire', 'shell', 'wood'], pet: ['cats', 'dogs', 'none'] }, WOODY),
    dims: { w: () => [0.8, 2.2], d: () => [0.6, 0.7], h: () => [1.6, 1.85] },
    rules: () => [], styles: { pets: { look: ['steel', 'wire', 'shell', 'wood'] } }, palette, details: () => ['case', 'door', 'bed'],
    build(s, lod, m) {
      const c = ctx(s, lod, m), { hi, N, R, Q, box, rod, lathe, x0, x1, y0, y1, W, H, bm, kB, up, al } = c, L = s.look, mt = L === 'steel' ? 'stainless' : L === 'wood' ? bm : L === 'shell' ? 'fiberglass' : 'powder', k = L === 'steel' ? lin(0xb8bdc1) : L === 'wood' ? kB : L === 'shell' ? lin(pick([0xd8e0dc, 0xb8cce0, 0xe0d8c8], R)) : lin(0x2a2b2e), o = L === 'wood' ? up : SJ, rows = s.pet === 'cats' ? 3 : 2, z0 = 0.1, n = Math.max(1, Math.round(W / 0.7)), t = 0.022, cw = (W - t) / n, ch = (H - z0 - t) / rows, yi = y1 - 0.016;
      box('case.kick', 'powder', x0 + 0.02, x1 - 0.02, y0 + 0.05, y1 - 0.02, 0, z0 + 0.0005, 0, lin(DARK), SJ); box('case.back', mt, x0 + 0.004, x1 - 0.004, yi - 0.0005, y1 - 0.0005, z0 + 0.002, H - 0.002, 0, dim(k, 0.85), o);
      for (let i = 0; i <= n; i++) box('case.side.' + i, mt, x0 + i * cw, x0 + i * cw + t, y0 + 0.011, yi, z0, H, 0, k, o); for (let j = 0; j <= rows; j++) for (let i = 0; i < N(n, 1); i++) box('case.shelf.' + j, mt, x0 + i * cw + t - 0.0005, hi ? x0 + (i + 1) * cw + 0.0005 : x1 - t + 0.0005, y0 + 0.015, yi + 0.001, z0 + j * ch + 0.0003, z0 + j * ch + t - 0.0003, 0, dim(k, 0.95), L === 'wood' ? al : SJ);
      for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
        const a = x0 + i * cw + t, b = x0 + (i + 1) * cw, z = z0 + j * ch + t, zt = z0 + (j + 1) * ch, kM = lin(L === 'wire' ? 0x2a2b2e : STEEL), y = y0 + 0.007; if (hi) { for (const [p, q] of [[z + 0.012, z + 0.022], [zt - 0.022, zt - 0.012]]) rod('door.frame', 'chrome', [a - 0.006, y, (p + q) / 2], [b + 0.006, y, (p + q) / 2], 0.0055, kM, { n: 6 }); const q = Math.round((b - a) / 0.036); for (let v = 0; v <= q; v++) rod('door.bar', 'chrome', [a + 0.01 + ((b - a - 0.02) * v) / q, y, z + 0.017], [a + 0.01 + ((b - a - 0.02) * v) / q, y, zt - 0.017], v % q ? 0.0024 : 0.005, kM, { n: 4 }); box('door.latch', 'chrome', b - 0.05, b - 0.012, y0, y0 + 0.012, (z + zt) / 2 - 0.02, (z + zt) / 2 + 0.02, 0, kM, SJ); }
        else box('door.' + j, 'chrome', a - 0.006, b + 0.006, y0 + 0.004, y0 + 0.0155, zt - 0.03, zt - 0.012, 0, kM, SJ);
        box('bed.' + j, 'fabric', a + 0.03, b - 0.03, y0 + 0.08, yi - 0.03, z - 0.0005, z + 0.05, N(0.018, 0), lin(pick([0x8aa0b8, 0xc89a7a, 0x7a8a70, 0xa8a0b0], R)), JR);
        if (s.pet !== 'none' && R() < 0.6) { const kk = lin(pick([0x3a3432, 0xc88a4a, 0xe8e0d4, 0x8a7a68, 0x9a9a98], R)), e = s.pet === 'cats' ? 0.8 : 1.15, x = (a + b) / 2, yy = 0.02; lathe('pet', 'felt', [x - 0.13 * e, yy, z + 0.049 + 0.055 * e], X, [[0, 0.02 * e], [0.05 * e, 0.062 * e], [0.16 * e, 0.06 * e], [0.21 * e, 0.035 * e]], N(12, 6), kk); if (hi) { Q.ball('pet', 'felt', x + 0.1 * e, yy - 0.04, z + 0.055 + 0.085 * e, 0.046 * e, dim(kk, 1.06), 12); for (const q of [-1, 1]) lathe('pet.ear', 'felt', [x + 0.1 * e, yy - 0.04 + q * 0.026 * e, z + 0.055 + 0.118 * e], Z, [[0, 0.015 * e], [0.03 * e, 0.003]], 6, dim(kk, 0.85)); for (const q of [-1, 1]) rod('pet', 'felt', [x + 0.02 * e, yy - 0.03 + q * 0.02, z + 0.064], [x + 0.15 * e, yy - 0.05 + q * 0.022, z + 0.062], 0.0135 * e, kk, { n: 7 }); } }
      }
      return done(WALL);
    },
  });
  F.family({
    id: 'groomtable', name: 'Grooming tables', kind: 'equipment', budget: { l0: 8000, l1: 600 },
    slots: Object.assign({ look: ['hydraulic', 'folding', 'electric', 'cabinet'] }, WOODY),
    dims: { w: () => [0.9, 1.15], d: () => [0.56, 0.64], h: () => [1.6, 1.75] },
    rules: () => [], styles: { pets: { look: ['hydraulic', 'folding', 'electric', 'cabinet'] } }, palette, details: () => ['top', 'base', 'arm'],
    build(s, lod, m) {
      const c = ctx(s, lod, m), { hi, N, R, box, rod, x0, x1, y0, y1, H, bm, kB, up, lathe } = c, L = s.look, zt = 0.82, kM = lin(STEEL), kD = lin(DARK), kT = lin(pick([0x24272a, 0x2a4a6a, 0x6a2a3a, 0x3a5a4a], R));
      box('top', 'rubber', x0 + 0.004, x1 - 0.004, y0 + 0.004, y1 - 0.004, zt - 0.012, zt, 0, kT, SJ); box('top.edge', 'aluminum', x0, x1, y0, y1, zt - 0.045, zt - 0.0115, N(0.004, 0), kM);
      if (L === 'hydraulic') { lathe('base', 'powder', [0, 0, 0], Z, [[0, 0.27], [0.025, 0.27], [0.05, 0.1]], N(26, 10), kD); rod('base.post', 'chrome', [0, 0, 0.049], [0, 0, zt - 0.0445], 0.05, kM, { n: N(16, 6) }); if (hi) rod('base.pedal', 'powder', [0.04, -0.03, 0.1], [0.2, -0.24, 0.08], 0.012, kD, { n: 7 }); }
      else if (L === 'folding') { for (const y of [y0 + 0.06, y1 - 0.06]) for (const e of [-1, 1]) rod('base.leg', 'chrome', [e * (x1 - 0.2), y, zt - 0.05], [e * (x1 - 0.06), y, 0.0023], 0.0125, kM, { n: N(8, 4) }); for (const e of [-1, 1]) { rod('base.leg', 'chrome', [e * (x1 - 0.118), y0 + 0.06, 0.32], [e * (x1 - 0.118), y1 - 0.06, 0.32], 0.0105, kM, { n: N(8, 4) }); } if (hi) box('base.tray', 'powder', x0 + 0.2, x1 - 0.2, y0 + 0.06, y1 - 0.06, zt - 0.06, zt - 0.0445, 0, kD, SJ); else box('base.tray', 'powder', x0 + 0.15, x1 - 0.15, y0 + 0.05, y1 - 0.05, zt - 0.06, zt - 0.0445, 0, kD, SJ); }
      else if (L === 'electric') { box('base', 'powder', x0 + 0.06, x1 - 0.06, y0 + 0.04, y1 - 0.04, 0, 0.09, N(0.008, 0), kD, JR); for (const y of [y0 + 0.1, y1 - 0.1]) for (const e of [-1, 1]) rod('base.arm', 'powder', [e * 0.34, y + (e > 0 ? 0.0 : 0.032), 0.085], [-e * 0.34, y + (e > 0 ? 0.0 : 0.032), zt - 0.05], 0.015, lin(0x5a6066), { n: N(8, 4) }); }
      else { box('base.case', bm, x0 + 0.04, x1 - 0.04, y0 + 0.04, y1 - 0.03, 0.08, zt - 0.0445, 0, kB, up); box('base.kick', 'powder', x0 + 0.07, x1 - 0.07, y0 + 0.08, y1 - 0.05, 0, 0.0805, 0, kD, SJ); if (hi) for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { const w = (x1 - x0 - 0.09) / 2, a = x0 + 0.045 + i * w, h = (zt - 0.14) / 3; box('base.drawer', bm, a + 0.004, a + w - 0.004, y0 + 0.027, y0 + 0.0405, 0.088 + j * h, 0.08 + (j + 1) * h, 0, dim(kB, 1.06), al(c)); rod('base.pull', 'chrome', [a + w / 2 - 0.05, y0 + 0.0235, 0.084 + (j + 0.6) * h], [a + w / 2 + 0.05, y0 + 0.0235, 0.084 + (j + 0.6) * h], 0.005, kM, { n: 6 }); } }
      // (the arm over it, a loop to hold a dog; clippers and a brush)
      const xa = x1 - 0.03; rod('arm', 'chrome', [xa, y1 - 0.03, zt - 0.04], [xa, y1 - 0.03, H - 0.01], 0.0115, kM, { n: N(8, 4) }); rod('arm', 'chrome', [xa, y1 - 0.03, H - 0.0115], [xa - 0.38, 0, H - 0.0115], 0.0112, kM, { n: N(8, 4) }); if (hi) { rod('arm.strap', 'fabric', [xa - 0.36, 0.0015, H - 0.02], [xa - 0.36, 0.0015, H - 0.34], 0.004, lin(0xc0503a), { n: 5 }); m.as('arm.loop', 'fabric', () => torus(m, [xa - 0.36, 0.0015, H - 0.42], Y, 0.08, 0.005, 18, 5, lin(0xc0503a)), JT); rod('clipper', 'plastic', [x0 + 0.1, y1 - 0.12, zt + 0.021], [x0 + 0.25, y1 - 0.1, zt + 0.021], 0.0215, kD, { n: 10 }); box('brush', 'pine', x0 + 0.08, x0 + 0.2, y0 + 0.08, y0 + 0.13, zt + 0.0195, zt + 0.032, 0.003, lin(0xb08a5a), JR); box('brush', 'felt', x0 + 0.085, x0 + 0.155, y0 + 0.085, y0 + 0.125, zt - 0.0005, zt + 0.02, 0, lin(DARK), SJ); }
      return done({ topH: zt, clearance: { front: 0.6, back: 0.5, side: 0.4 } });
    },
  });
  const al = (c) => c.al;
  F.family({
    id: 'dogtub', name: 'Dog tubs', kind: 'equipment', budget: { l0: 12000, l1: 800 },
    slots: Object.assign({ look: ['steel', 'ramp', 'tiled', 'shell'] }, WOODY),
    dims: { w: () => [1.25, 1.5], d: () => [0.68, 0.78], h: () => [1.45, 1.6] },
    rules: () => [], styles: { pets: { look: ['steel', 'ramp', 'tiled', 'shell'] } }, palette, details: () => ['tub', 'back', 'tap', 'hose'],
    build(s, lod, m) {
      const c = ctx(s, lod, m), { hi, N, R, box, rod, lathe, x0, x1, y0, y1, W, H, tslab } = c, L = s.look, ramp = L === 'ramp', kS = lin(0xb8bdc1), kD = lin(DARK), kC = lin(pick([0x4a90a8, 0x5a9a7a, 0x3a6aa0, 0xc87a5a], R)), xa = ramp ? x0 + 0.3 : x0, zb = 0.52, zr = 0.88, mt = L === 'shell' ? 'fiberglass' : L === 'tiled' ? 'gloss' : 'stainless', k = L === 'shell' ? lin(0xe4ecec) : L === 'tiled' ? lin(WHITE) : kS, t = 0.045;
      box('tub.floor', mt, xa + t - 0.012, x1 - t + 0.012, y0 + t - 0.012, y1 - 0.018, zb - 0.05, zb, 0, k, SJ); box('tub.front', mt, xa + t - 0.0005, x1 - t + 0.0005, y0, y0 + t, zb - 0.0505, L === 'shell' ? zr - 0.06 : zr - 0.1, N(0.01, 0), k, JR); for (const x of [xa, x1 - t]) box('tub.side', mt, x, x + t, y0 + 0.0005, y1 - 0.03, zb - 0.0503, zr, N(0.01, 0), k, JR);
      box('back', L === 'tiled' ? 'gloss' : mt, xa, x1, y1 - 0.0305, y1 - 0.0005, zb - 0.05, H, 0, dim(k, 0.96), SJ);
      if (L === 'tiled') { box('tub.base', 'gloss', xa + 0.01, x1 - 0.01, y0 + 0.012, y1 - 0.004, 0, zb - 0.0495, 0, dim(kC, 0.7), SJ); if (hi) { const n = Math.round((x1 - xa) / 0.12), w = (x1 - xa - 0.02) / n; for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) box('tub.tile', 'gloss', xa + 0.01 + i * w + 0.002, xa + 0.01 + (i + 1) * w - 0.002, y0 + 0.006, y0 + 0.0125, 0.01 + j * 0.113, 0.119 + j * 0.113, 0, (i + j) % 2 ? kC : lin(WHITE), SJ); for (let j = 0; j < 4; j++) box('back.tile', 'gloss', xa + 0.05, x1 - 0.05, y1 - 0.0337, y1 - 0.0302, zr + 0.0407 + j * 0.13, zr + 0.1407 + j * 0.13, 0, j % 2 ? kC : dim(kC, 1.2), SJ); } }
      else { for (const x of [xa + 0.06, x1 - 0.06]) for (const y of [y0 + 0.07, y1 - 0.07]) rod('tub.leg', 'stainless', [x, y, 0], [x, y, zb - 0.0495], 0.022, kS, { n: N(10, 4) }); if (hi) rod('tub.brace', 'stainless', [xa + 0.07, y1 - 0.07, 0.2], [x1 - 0.07, y1 - 0.07, 0.2], 0.014, kS, { n: 8 }); if (L === 'shell') box('tub.apron', 'gloss', xa + 0.02, x1 - 0.02, y0 + 0.0135, y0 + 0.03, 0.14, zb - 0.0495, 0, kC, SJ); }
      if (ramp) { tslab('ramp', 'aluminum', x0 + 0.02, xa - 0.0, [0, y0 + 0.05, 0.02], [0, y1 - 0.12, zb - 0.02], 0.03, kS); if (hi) for (let i = 1; i < 6; i++) { const u = i / 6, y = y0 + 0.05 + (y1 - y0 - 0.17) * u; box('ramp.tread', 'rubber', x0 + 0.03, xa - 0.01, y - 0.012, y + 0.012, 0.02 + (zb - 0.04) * u + 0.01, 0.02 + (zb - 0.04) * u + 0.0265, 0, kD, SJ); } }
      // (a tap, its hose in a loop, a tether bar, bottles on a ledge)
      const xt = (xa + x1) / 2 + 0.12; box('tap', 'chrome', xt - 0.09, xt + 0.09, y1 - 0.07, y1 - 0.03, zr + 0.13, zr + 0.165, N(0.006, 0), kS, JR); for (const e of [-1, 1]) lathe('tap.knob', 'gloss', [xt + e * 0.07, y1 - 0.0695, zr + 0.147], FW, [[0, 0.02], [0.026, 0.017]], N(10, 5), lin(e < 0 ? 0xc0302a : 0x2f6db3)); if (hi) m.as('hose', 'rubber', () => torus(m, [xt + 0.0, y1 - 0.048, zr + 0.02], Y, 0.115, 0.0085, 24, 6, kD), JT); else rod('hose', 'rubber', [xt - 0.115, y1 - 0.052, zr + 0.01], [xt, y1 - 0.048, zr + 0.137], 0.012, kD, { n: 4 }); rod('hose.head', 'chrome', [xt - 0.115, y1 - 0.055, zr + 0.02], [xt - 0.16, y1 - 0.09, zr + 0.12], 0.016, kS, { n: N(8, 4) });
      box('back.ledge', mt === 'gloss' ? 'stainless' : mt, xa + 0.062, xa + 0.42, y1 - 0.13, y1 - 0.028, H - 0.3, H - 0.284, 0, kS, SJ); for (let i = 0; i < N(4, 1); i++) lathe('bottle', 'gloss', [xa + 0.1 + i * 0.085, y1 - 0.08, H - 0.2845], Z, [[0, 0.032], [0.13, 0.032], [0.15, 0.013], [0.18, 0.012]], N(12, 5), lin([0x7ab0d8, 0xe0a0b8, 0xb0c868, 0xe0b860][i]));
      void W; return done({ topH: zr, clearance: { front: 0.8, back: 0, side: 0 } });
    },
  });
  F.family({
    id: 'petdryer', name: 'Pet dryers', kind: 'equipment', budget: { l0: 5000, l1: 400 },
    slots: { look: ['stand', 'box'], tone: ['blue', 'pink', 'gray', 'white'] },
    dims: { w: () => [0.46, 0.54], d: () => [0.46, 0.54], h: () => [1.15, 1.35] },
    rules: () => [], styles: { pets: { look: ['stand', 'box'] } }, palette: seeded, details: () => ['base', 'post', 'head'],
    build(s, lod, m) {
      const c = ctx(s, lod, m), { hi, N, box, rod, lathe, x1, y0, H } = c, k = lin({ blue: 0x3a7ab0, pink: 0xd87a9a, gray: 0x7a8086, white: 0xeceeee }[s.tone]), kS = lin(STEEL), kD = lin(DARK), r = x1 - 0.03, zh = H - 0.13;
      for (let i = 0; i < 5; i++) { const t = PI / 2 + (i * 2 * PI) / 5, p = [r * Math.cos(t), r * Math.sin(t)]; rod('base', 'chrome', [0, 0, 0.09], [p[0], p[1], 0.066], 0.013, kS, { n: N(10, 3) }); if (hi) lathe('base.wheel', 'rubber', [p[0] - 0.012, p[1], 0.028 * Math.cos(PI / 10)], X, [[0, 0.028], [0.024, 0.028]], 10, kD); else rod('base.wheel', 'rubber', [p[0], p[1], 0], [p[0], p[1], 0.066], 0.02, kD, { n: 3 }); }
      if (hi) for (let i = 0; i < 5; i++) { const t = PI / 2 + (i * 2 * PI) / 5; rod('base.pin', 'chrome', [r * Math.cos(t), r * Math.sin(t), 0.05], [r * Math.cos(t), r * Math.sin(t), 0.07], 0.008, kS, { n: 6 }); }
      rod('post', 'chrome', [0, 0, 0.08], [0, 0, zh - (s.look === 'stand' ? 0.098 : 0.106)], 0.0165, kS, { n: N(16, 4) });
      if (s.look === 'stand') { lathe('head', 'gloss', [0, 0.17, zh], FW, [[0, 0.07], [0.03, 0.115], [0.2, 0.115], [0.25, 0.07], [0.36, 0.055]], N(26, 6), k); lathe('head.nozzle', 'plastic', [0, -0.186, zh], FW, [[0, 0.056], [0.05, 0.05]], N(20, 5), kD); }
      else { box('head', 'gloss', -0.17, 0.17, -0.14, 0.16, zh - 0.12, zh + 0.12, N(0.03, 0), k, JR); lathe('head.nozzle', 'plastic', [0, -0.1395, zh], FW, [[0, 0.07], [0.06, 0.055]], N(24, 5), kD); }
      return done({ clearance: { front: 0.4, back: 0, side: 0 } });
    },
  });
  void Y; void UP; void GLASS;
})();
