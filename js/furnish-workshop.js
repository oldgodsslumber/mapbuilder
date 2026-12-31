// What a workshop has, whatever it makes or mends: first the four pieces every trade shares.
// `plantable`: plans to read, standing. Looks: drafting, chest, trestle, steel.
// `oildrums`: looks: row (standing, a hand pump in one), rack (lying, with taps), pallet (over a spill tray), totes.
// `tablesaw`: looks: cabinet, contractor, slider, timber (old cast iron, a wooden table round it).
// `dustcollector`: looks: bag, cyclone, wall, twin.
// Front toward -y, back at +y (against the wall). No writing: lines. Loads after js/furnish-bikes.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB, F = MB.furnish, K = MB.meshkit, { lin, torus } = K, { pick } = F, PI = Math.PI, Z = [0, 0, 1], X = [1, 0, 0], Y = [0, 1, 0], FW = [0, -1, 0];
  const { SPECIES, palette, AL, UP, SJ, ctx, done } = F.shopKit, JT = { joint: true }, JR = { as: { joint: true } };
  const DARK = 0x26272a, STEEL = 0xb8bdc1, CAST = 0x8f9598, PAPER = 0xf0eee2, BLUEPRINT = 0x3a6a9a;
  const WOODY = { finish: ['wood', 'painted'], species: Object.keys(SPECIES) }, WALL = { wall: true, clearance: { front: 0.8, back: 0, side: 0 } };
  const dim = (k, v) => k.map((q) => Math.min(1, q * v)), seeded = (s, r) => ({ seed: Math.floor(r() * 1e9) });
  // a make's paint, on machines
  const TONE = { green: 0x3f6b4e, gray: 0x8a9298, blue: 0x2c5a8c, cream: 0xd8d2bc, red: 0xa8322a, yellow: 0xe0b030 }, tones = (l) => l || Object.keys(TONE);

  // sheets of plans on a top at height z, tilted by t (radians, rising to the back); round (x, y)
  const plans = (c, x, y, z, w, d, t = 0, blue = false) => {
    const { m, hi, Q } = c, DC = { joint: true, sharp: true, decal: true }, cs = Math.cos(t), sn = Math.sin(t), v = [0, cs, sn], n = [0, -sn, cs], at = (a, b, h) => [x + a, y + b * cs - h * sn, z + b * sn + h * cs], k = lin(blue ? BLUEPRINT : PAPER), li = lin(blue ? 0xd8e4f0 : 0x5a6a80); void m; void n;
    void DC; Q.poly('plan', 'paper', at(0, 0, 0.001), X, v, [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]], 0.006, k); if (!hi) return;
    // (a hull's lines or a house's walls: lines, never words)
    const line = (a0, a1, b0, b1) => { const na = Math.ceil((a1 - a0) / 0.42), nb = Math.ceil((b1 - b0) / 0.42); for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) { const p = a0 + ((a1 - a0) * i) / na, q = a0 + ((a1 - a0) * (i + 1)) / na, r = b0 + ((b1 - b0) * j) / nb, w1 = b0 + ((b1 - b0) * (j + 1)) / nb; Q.poly('plan.line', 'paper', at(0, 0, 0.0032), X, v, [[p, r], [q, r], [q, w1], [p, w1]], 0.0052, li); } }, e = 0.0055;
    for (const b of [-0.36, 0.36]) line(-w * 0.44, w * 0.44, b * d, b * d + e); for (const a of [-0.44, 0.44]) line(a * w - (a > 0 ? e : 0), a * w + (a > 0 ? 0 : e), -d * 0.36 + e, d * 0.36);
    for (let i = 0; i < 4; i++) line(-w * 0.36, -w * 0.36 + w * (0.34 + 0.09 * (i % 3)), d * (0.2 - i * 0.13), d * (0.2 - i * 0.13) + e); line(w * 0.16, w * 0.36, -d * 0.26, -d * 0.26 + d * 0.13);
  };
  // a pipe or hose through points, its corners rounded R
  const pipe = (c, n, mat, pts, r, k, R = 3 * r) => {
    if (typeof k === 'number') k = lin(k); // (a plain color code is as good)
    const { m, hi, rod } = c; if (!hi) { for (let i = 1; i < pts.length; i++) rod(n, mat, pts[i - 1], pts[i], r, k, { n: r < 0.02 ? 4 : 6 }); return; }
    const out = [pts[0]]; for (let i = 1; i < pts.length - 1; i++) { const p = pts[i], a = K.sub(pts[i - 1], p), b = K.sub(pts[i + 1], p), la = Math.hypot(...a), lb = Math.hypot(...b), q = Math.min(R, la * 0.45, lb * 0.45), u = K.scl(a, q / la), v = K.scl(b, q / lb); for (let j = 0; j <= 6; j++) { const t = j / 6; out.push(K.add(p, K.add(K.scl(u, (1 - t) * (1 - t)), K.scl(v, t * t)))); } } out.push(pts[pts.length - 1]);
    // (long straights cut, so its sides are no slivers)
    const cut = [out[0]]; for (let i = 1; i < out.length; i++) { const l = Math.hypot(...K.sub(out[i], out[i - 1])), q = Math.ceil(l / (45 * r)); for (let j = 1; j <= q; j++) cut.push(K.add(K.scl(out[i - 1], 1 - j / q), K.scl(out[i], j / q))); }
    for (let i = cut.length - 2; i > 0; i--) if (Math.hypot(...K.sub(cut[i], cut[i + 1])) < r * 0.35 || Math.hypot(...K.sub(cut[i], cut[i - 1])) < r * 0.35) cut.splice(i, 1);
    const d = K.unit(K.sub(cut[1], cut[0])); m.as(n, mat, () => K.sweepPath(m, cut, K.circle(r, r > 0.03 ? 12 : 8), k, Math.abs(d[0]) > 0.9 ? Y : X), { joint: true });
  };
  // a caster, h high under what it carries
  const caster = (c, n, x, y, h) => { if (c.hi) { const r = h * 0.42; c.lathe(n, 'rubber', [x - 0.012, y, r], X, [[0, r], [0.024, r]], 12, lin(DARK)); c.box(n, 'galvanized', x - 0.02, x + 0.02, y - r * 0.6, y + r * 0.6, r * 1.2, h + 0.0005, 0, lin(0x8a9094), SJ); } else c.box(n, 'rubber', x - 0.018, x + 0.018, y - 0.025, y + 0.025, 0, h + 0.0005, 0, lin(DARK), SJ); };
  F.workKit = { pipe, caster, DARK, STEEL, CAST, WOODY, WALL, dim, seeded, TONE, tones, plans, JT, JR };

  // ---- plans ----------------------------------------------------------------------------------------------------
  F.family({
    id: 'plantable', name: 'Plan tables', kind: 'table', budget: { l0: 14000, l1: 900 },
    slots: Object.assign({ look: ['drafting', 'chest', 'trestle', 'steel'], paper: ['white', 'blue'] }, WOODY),
    dims: { w: () => [1.1, 2.4], d: () => [0.72, 1.0], h: () => [0.9, 1.02] },
    rules: () => [], styles: { shop: { look: ['drafting', 'chest', 'trestle', 'steel'] } }, palette, details: () => ['top', 'leg', 'plan', 'roll'],
    build(s, lod, m) {
      const c = Object.assign(ctx(s, lod, m), { m }), { hi, N, R, box, rod, lathe, x0, x1, y0, y1, W, D, H, bm, kB, kW, up, al } = c, L = s.look, kS = lin(0x5a6066), t = L === 'drafting' ? 0.16 : 0, blue = s.paper === 'blue';
      const zt = L === 'drafting' ? H - 0.09 : H;
      if (L === 'drafting') {
        const hd = D / 2, a = [0, -hd * Math.cos(t), zt - hd * Math.sin(t)], b = [0, hd * Math.cos(t), zt + hd * Math.sin(t)];
        c.tslab('top', s.species, x0, x1, a, b, 0.032, kW, { sharp: true }); box('top.edge', s.species, x0 - 0.003, x1 + 0.003, a[1] - 0.014, a[1] + 0.006, a[2] - 0.05, a[2] + 0.034, 0, dim(kW, 0.8), Object.assign({}, SJ, AL));
        for (const x of [x0 + 0.08, x1 - 0.14]) { for (const [y, z] of [[-D * 0.36, zt - D * 0.36 * t - 0.012], [D * 0.36 - 0.06, zt + (D * 0.36 - 0.06) * t - 0.012]]) box('leg', bm, x, x + 0.06, y, y + 0.06, 0, z, 0, kB, up); box('leg.rail', bm, x + 0.008, x + 0.052, -D * 0.36 + 0.0595, D * 0.36 - 0.0595, 0.16, 0.23, 0, kB, Object.assign({}, SJ)); }
        box('leg.stretcher', bm, x0 + 0.1395, x1 - 0.1395, D * 0.36 - 0.045, D * 0.36 - 0.015, 0.16, 0.24, 0, kB, al); box('leg.apron', bm, x0 + 0.1395, x1 - 0.1395, D * 0.36 - 0.045, D * 0.36 - 0.015, zt - 0.12, zt - 0.02, 0, kB, al);
      } else if (L === 'chest') {
        box('top', s.species, x0, x1, y0, y1, H - 0.035, H, N(0.004, 0), kW, AL); box('leg.case', bm, x0 + 0.03, x1 - 0.03, y0 + 0.035, y1 - 0.02, 0.09, H - 0.0345, 0, dim(kB, 0.82), al); box('leg.kick', 'powder', x0 + 0.07, x1 - 0.07, y0 + 0.09, y1 - 0.05, 0, 0.0905, 0, lin(DARK), SJ);
        const n = N(7, 1), z0 = 0.11, h = (H - 0.055 - z0) / n; for (let i = 0; i < n; i++) { box('drawer', bm, x0 + 0.045, x1 - 0.045, y0 + 0.018, y0 + 0.0355, z0 + i * h, z0 + (i + 1) * h - (hi ? 0.009 : 0), 0, kB, al); if (hi) for (const e of [-0.28, 0.28]) { box('pull', 'brass', e * W - 0.05, e * W + 0.05, y0 + 0.004, y0 + 0.0185, z0 + (i + 0.5) * h - 0.012, z0 + (i + 0.5) * h + 0.008, 0, lin(0xa88a4a), SJ); } }
      } else if (L === 'trestle') {
        box('top', s.species, x0, x1, y0, y1, H - 0.042, H, N(0.003, 0), kW, AL);
        for (const x of [x0 + 0.24, x1 - 0.24]) { box('leg.beam', bm, x - 0.045, x + 0.045, y0 + 0.05, y1 - 0.05, H - 0.13, H - 0.0415, 0, kB, SJ); for (const y of [y0 + 0.12, y1 - 0.12]) for (const e of [-1, 1]) rod('leg', bm, [x + e * 0.16, y + (y > 0 ? 0.05 : -0.05), 0.0046], [x + e * 0.02, y, H - 0.1295], 0.024, dim(kB, 0.93), { n: N(8, 4) }); if (hi) for (const e of [-1, 1]) box('leg.brace', bm, x + e * 0.1 - 0.011, x + e * 0.1 + 0.011, y0 + 0.07, y1 - 0.07, 0.34, 0.41, 0, kB, SJ); }
      } else {
        box('top', 'gloss', x0, x1, y0, y1, H - 0.03, H, N(0.004, 0), lin(0xc8ccca), JR); if (hi) box('top.edge', 'rubber', x0 + 0.004, x1 - 0.004, y0 - 0.003, y0 + 0.004, H - 0.026, H - 0.004, 0, lin(DARK), SJ);
        for (const x of [x0 + 0.05, x1 - 0.09]) for (const y of [y0 + 0.05, y1 - 0.09]) box('leg', 'powder', x, x + 0.04, y, y + 0.04, 0, H - 0.0295, 0, kS, SJ);
        box('leg.shelf', 'powder', x0 + 0.055, x1 - 0.055, y0 + 0.055, y1 - 0.055, 0.2, 0.225, 0, kS, SJ); for (const y of [y0 + 0.055, y1 - 0.085]) box('leg.rail', 'powder', x0 + 0.0895, x1 - 0.0895, y, y + 0.03, H - 0.09, H - 0.0295, 0, kS, SJ);
      }
      // (what is being built, and the rest of the job rolled up)
      const pw = Math.min(0.92, W * 0.56), pd = Math.min(0.62, D * 0.74), px = -W * 0.12, lift = L === 'drafting' ? 0.016 / Math.cos(t) : 0; plans(c, px, 0, zt + lift, pw, pd, t, blue);
      const zr = (x, y) => zt + (L === 'drafting' ? y * Math.tan(t) + 0.016 / Math.cos(t) : 0) + 0; const rx = x1 - 0.11, nR = L === 'drafting' ? 1 : 2;
      if (L === 'drafting') lathe('roll.0', 'paper', [px + pw / 2 + 0.05, -D * 0.4 * Math.cos(t) - 0.0275 * Math.sin(t), zt + lift - D * 0.4 * Math.sin(t) + 0.0275 * Math.cos(t)], X, [[0, 0.028], [Math.max(0.12, x1 - px - pw / 2 - 0.1), 0.028]], N(12, 6), lin(0xf4f1e4));
      else for (let i = 0; i < nR; i++) lathe('roll.' + i, 'paper', [rx - i * 0.068, y0 + 0.06 + 0.04 * i, zr() + 0.0285], Y, [[0, 0.029], [Math.min(0.6, D - 0.2), 0.029]], N(12, 6), lin(i ? 0xe0e8f0 : 0xf4f1e4));
      if (hi && L !== 'drafting') { box('ruler', 'aluminum', px - pw * 0.3, px + pw * 0.24, -pd * 0.42 - 0.03, -pd * 0.42, H + 0.0035, H + 0.0072, 0, lin(0xd0d4d6), SJ); lathe('weight', 'iron', [px + pw * 0.4, pd * 0.3, H + 0.0035], Z, [[0, 0.03], [0.03, 0.03], [0.036, 0.012], [0.05, 0.012]], 12, lin(DARK)); lathe('weight', 'iron', [px - pw * 0.4, pd * 0.3, H + 0.0035], Z, [[0, 0.03], [0.03, 0.03], [0.036, 0.012], [0.05, 0.012]], 12, lin(DARK)); }
      if (L === 'steel' || L === 'trestle') { const z = L === 'steel' ? 0.2245 : null; if (z != null) for (let i = 0; i < N(4, 2); i++) box('stock.' + i, 'carton', x0 + 0.12 + i * 0.27, x0 + 0.34 + i * 0.27 > x1 - 0.1 ? x1 - 0.1 : x0 + 0.34 + i * 0.27, y0 + 0.12, y1 - 0.14, z, z + 0.16 + 0.05 * (i % 3), 0, lin(pick([0xb8986a, 0xa8885a, 0xd8d0c0], R)), SJ); }
      return done({ topH: L === 'drafting' ? undefined : H, wall: true, clearance: { front: 0.8, back: 0, side: 0 } });
    },
  });

  // ---- oil, in drums --------------------------------------------------------------------------------------------
  const DRUM = [0x2c5a8c, 0x2a2c30, 0xa8322a, 0x3f6b4e, 0xd8a028, 0xc8ccca];
  // a drum standing (or lying along ax) from p, r round, h long
  const drum = (c, n, p, ax, r, h, k) => {
    const { hi, N, lathe } = c, rib = (z) => [[z - h * 0.016, r], [z, r * 1.022], [z + h * 0.016, r]];
    lathe(n, 'gloss', p, ax, hi ? [[0, r * 1.012], [h * 0.02, r * 1.012], [h * 0.024, r], ...rib(h / 3), ...rib((2 * h) / 3), [h * 0.976, r], [h * 0.98, r * 1.012], [h, r * 1.012]] : [[0, r], [h, r]], N(24, 12), k);
  };
  const bung = (c, n, p, ax, k = STEEL) => { if (c.hi) c.lathe(n, 'galvanized', p, ax, [[0, 0.032], [0.012, 0.032]], 10, lin(k)); };
  Object.assign(F.workKit, { drum, bung, DRUM });
  F.family({
    id: 'oildrums', name: 'Oil drums', kind: 'equipment', budget: { l0: 22000, l1: 1300 },
    slots: { look: ['row', 'rack', 'pallet', 'totes'], tone: ['blue', 'black', 'red', 'mixed'] },
    dims: { w: () => [1.25, 2.2], d: (s) => (s.look === 'rack' ? [0.96, 1.06] : s.look === 'totes' ? [0.56, 0.66] : [0.7, 0.82]), h: (s) => ({ row: [1.25, 1.35], rack: [1.5, 1.62], pallet: [1.12, 1.2], totes: [1.35, 1.5] })[s.look] },
    rules: () => [], styles: { shop: { look: ['row', 'rack', 'pallet', 'totes'] } }, palette: seeded, details: () => ['drum', 'pump'],
    build(s, lod, m) {
      const c = Object.assign(ctx(s, lod, m), { m }), { hi, N, R, box, rod, lathe, x0, x1, y0, y1, W, D, H } = c, L = s.look, base = lin({ blue: 0x2c5a8c, black: 0x2a2c30, red: 0xa8322a, mixed: 0x2c5a8c }[s.tone]), kD = (i) => (s.tone === 'mixed' ? lin(DRUM[(i + Math.floor(R() * 2)) % DRUM.length]) : i % 3 === 2 ? lin(0xc8ccca) : base), kS = lin(0x4a4e52), r = 0.286;
      // a pump screwed into a drum's lid: its pipe, its crank, its spout over the front
      const pump = (x, y, z) => { rod('pump', 'iron', [x, y, z - 0.001], [x, y, z + 0.24], 0.018, lin(DARK), { n: N(8, 4) }); lathe('pump', 'iron', [x - 0.032, y, z + 0.27], X, [[0, 0.052], [0.064, 0.052]], N(14, 6), lin(0xa8322a)); rod('pump.spout', 'iron', [x, y - 0.04, z + 0.27], [x, y - 0.16, z + 0.23], 0.013, lin(DARK), { n: N(8, 4) }); { rod('pump.crank', 'chrome', [x + 0.0315, y, z + 0.27], [x + 0.075, y, z + 0.27], 0.007, lin(STEEL), { n: 6 }); rod('pump.crank', 'chrome', [x + 0.069, y, z + 0.27], [x + 0.069, y + 0.05, z + 0.34], 0.006, lin(STEEL), { n: 6 }); } };
      if (L === 'row' || L === 'pallet') {
        const n = Math.max(2, Math.floor((W - 0.02) / 0.605)), p = W / n, zb = L === 'pallet' ? 0.15 : 0, h = 0.87;
        if (L === 'pallet') { box('tray', 'plastic', x0, x1, y0, y1, 0, 0.15, N(0.012, 0), lin(0xe0b030), JR); if (hi) for (let i = 0; i < Math.floor((W - 0.1) / 0.12); i++) box('tray.slot', 'plastic', x0 + 0.07 + i * 0.12, x0 + 0.12 + i * 0.12, y0 + 0.03, y1 - 0.03, 0.1475, 0.1512, 0, lin(DARK), SJ); }
        const zd = zb + (hi && L === 'pallet' ? 0.0007 : 0); for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * p, y = L === 'row' ? (y1 - r - 0.02) - 0.04 * (i % 2) : 0; drum(c, 'drum.' + i, [x, y, zd], Z, r, h, kD(i)); if (i === (n > 2 ? 1 : 0)) pump(x + 0.0, y - 0.12, zd + h); else bung(c, 'drum.bung', [x + 0.16, y - 0.1, zd + h - 0.0005], Z); bung(c, 'drum.bung', [x - 0.16, y + 0.1, zd + h - 0.0005], Z); if (hi) box('drum.label', 'paper', x - 0.1, x + 0.1, y - r - 0.004, y - r + 0.02, zd + 0.37, zd + 0.52, 0, lin(0xe8e4d4), SJ); }
        if (L === 'row') { lathe('can', 'galvanized', [x0 + 0.095, y0 + 0.094, 0], Z, [[0, 0.09], [0.22, 0.09], [0.27, 0.03], [0.3, 0.03]], 14, lin(0xa8adb0)); }
      } else if (L === 'rack') {
        // (two rows lying in cradles, their taps over a drip tray)
        const n = Math.max(2, Math.floor((W - 0.08) / 0.63)), p = (W - 0.08) / n, z = [0.44, 1.1]; for (const x of [x0, x1 - 0.05]) for (const y of [y0 + 0.2, y1 - 0.05]) box('frame.post', 'powder', x, x + 0.05, y, y + 0.05, 0, H - 0.12, 0, kS, SJ);
        for (const [j, zz] of z.entries()) { for (const y of [y0 + 0.2, y1 - 0.05]) box('frame.beam', 'powder', x0 + 0.0495, x1 - 0.0495, y + 0.005, y + 0.045, zz - 0.28 - 0.045, zz - 0.262, 0, kS, SJ); for (const x of [x0 + 0.005, x1 - 0.045]) box('frame.side', 'powder', x, x + 0.04, y0 + 0.2495, y1 - 0.0495, zz - 0.32, zz - 0.285, 0, kS, SJ);
          for (let i = 0; i < n; i++) { const x = x0 + 0.04 + (i + 0.5) * p; drum(c, 'drum.' + j + i, [x, y0 + 0.14, zz], Y, 0.28, D - 0.17, kD(i + j)); if (hi) { rod('pump.tap', 'brass', [x, y0 + 0.1405, zz - 0.2], [x, y0 + 0.06, zz - 0.2], 0.014, lin(0xb8903e), { n: 8 }); rod('pump.tap', 'brass', [x, y0 + 0.075, zz - 0.19], [x, y0 + 0.075, zz - 0.26], 0.011, lin(0xb8903e), { n: 8 }); box('pump.tap', 'gloss', x - 0.03, x + 0.03, y0 + 0.07, y0 + 0.08, zz - 0.187, zz - 0.172, 0, lin(0xa8322a), SJ); for (const e of [-1, 1]) box('frame.chock', 'pine', x + e * 0.15 - 0.03, x + e * 0.15 + 0.03, y0 + 0.21, y0 + 0.24, zz - 0.2625, zz - 0.232, 0, lin(0xb08a5a), SJ); } else if (!j) box('pump', 'brass', x - 0.014, x + 0.014, y0 + 0.06, y0 + 0.1405, zz - 0.214, zz - 0.186, 0, lin(0xb8903e), SJ); } }
        box('tray', 'galvanized', x0 + 0.06, x1 - 0.06, y0, y0 + 0.19, 0, 0.06, 0, lin(0x9aa0a4), SJ);
      } else {
        // (square tanks two high, each with its own tap and gauge)
        const n = Math.max(2, Math.floor(W / 0.62)), p = W / n, h = (H - 0.1) / 2; box('frame', 'powder', x0, x1, y0 + 0.06, y1, 0, 0.1, 0, kS, SJ);
        for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { const a = x0 + i * p + 0.008, z = 0.0995 + j * h, k = j ? lin(0xe8ecec) : kD(i); box('drum.' + j + i, 'plastic', a, a + p - 0.016, y0 + 0.07, y1 - 0.005, z, z + h - (j ? 0 : 0.0), N(0.03, 0), k, JR); const x = a + p / 2 - 0.008; if (hi) { rod('pump.tap', 'brass', [x, y0 + 0.071, z + 0.07], [x, y0 + 0.014, z + 0.07], 0.014, lin(0xb8903e), { n: 8 }); box('pump.tap', 'gloss', x - 0.032, x + 0.032, y0 + 0.018, y0 + 0.028, z + 0.083, z + 0.098, 0, lin(0xa8322a), SJ); box('drum.gauge', 'gloss', a + p - 0.09, a + p - 0.066, y0 + 0.0655, y0 + 0.0705, z + 0.08, z + h - 0.1, 0, lin(0xb07a2a), SJ); box('drum.label', 'paper', a + 0.07, a + p * 0.55, y0 + 0.066, y0 + 0.0705, z + h * 0.45, z + h * 0.72, 0, lin(0xe8e4d4), SJ); } else box('pump', 'brass', x - 0.014, x + 0.014, y0 + 0.014, y0 + 0.0705, z + 0.056, z + 0.084, 0, lin(0xb8903e), SJ); if (!hi || j) continue; }
      }
      return done(WALL);
    },
  });

  // ---- the table saw --------------------------------------------------------------------------------------------
  // a hand wheel in a frame at p facing ax
  const wheel = (c, n, p, ax, r, k = DARK) => { const { m, N, rod, lathe } = c, u = K.unit(K.cross(ax, Math.abs(ax[2]) > 0.9 ? X : Z)), v = K.cross(ax, u); m.as(n, 'iron', () => torus(m, p, ax, r, 0.009, N(20, 8), N(6, 4), lin(k)), JT); lathe(n, 'iron', K.add(p, K.scl(ax, -0.02)), ax, [[0, 0.02], [0.03, 0.02]], N(10, 6), lin(k)); if (c.hi) for (const w of [u, v]) rod(n, 'iron', K.add(p, K.scl(w, -r)), K.add(p, K.scl(w, r)), 0.006, lin(k), { n: 6 }); };
  F.workKit.wheel = wheel;
  F.family({
    id: 'tablesaw', name: 'Table saws', kind: 'equipment', budget: { l0: 15000, l1: 700 },
    slots: { look: ['cabinet', 'contractor', 'slider', 'timber'], tone: tones(['green', 'gray', 'cream', 'yellow']) },
    dims: { w: (s) => ({ cabinet: [1.9, 2.2], contractor: [1.3, 1.6], slider: [2.3, 2.8], timber: [2.0, 2.4] })[s.look], d: (s) => ({ cabinet: [1.5, 1.8], contractor: [0.78, 0.9], slider: [1.7, 2.0], timber: [1.3, 1.6] })[s.look], h: () => [1.1, 1.18] },
    rules: () => [], styles: { shop: { look: ['cabinet', 'contractor', 'slider', 'timber'] } }, palette: seeded, details: () => ['top', 'base', 'blade', 'fence', 'switch'],
    build(s, lod, m) {
      const c = Object.assign(ctx(s, lod, m), { m }), { hi, N, box, rod, lathe, x0, x1, y0, y1, W, D } = c, L = s.look, T = 0.87, kC = lin(TONE[s.tone]), kT = lin(CAST), kP = lin(0xb89868), bx = L === 'contractor' ? 0 : x0 + 0.62, tw = L === 'contractor' ? W * 0.27 : 0.36, yf = y0 + 0.07, yb = L === 'contractor' ? y1 - 0.06 : yf + 0.74;
      // the iron table, its slot and seams; wooden tables beside and behind it
      box('top', 'iron', bx - tw, bx + tw, yf, yb, T - 0.045, T, N(0.004, 0), kT);
      if (L === 'contractor') { for (const e of [-1, 1]) box('top.wing', 'iron', e < 0 ? x0 : bx + tw + 0.001, e < 0 ? bx - tw - 0.001 : x1, yf + 0.01, yb - 0.01, T - 0.04, T - 0.002, 0, dim(kT, 0.92), SJ); }
      else {
        box('top.wing', 'pine', bx + tw + 0.001, x1, yf, yb, T - 0.035, T - 0.001, 0, kP, Object.assign({}, SJ, AL)); box('top.wing', 'iron', x0, bx - tw - 0.001, yf, yb, T - 0.04, T - 0.001, 0, dim(kT, 0.92), SJ);
        box('outfeed', 'pine', x0 + 0.1, x1 - 0.05, yb + 0.001, y1, T - 0.032, T - 0.003, 0, dim(kP, 0.94), Object.assign({}, SJ, AL)); for (const x of [x0 + 0.14, x1 - 0.15]) box('outfeed.leg', 'pine', x, x + 0.06, y1 - 0.12, y1 - 0.06, 0, T - 0.0315, 0, dim(kP, 0.8), Object.assign({}, SJ, UP)); box('outfeed.leg', 'pine', x0 + 0.1995, x1 - 0.1495, y1 - 0.105, y1 - 0.075, T - 0.12, T - 0.0315, 0, dim(kP, 0.85), Object.assign({}, SJ, AL)); if (hi) for (const y of [yf + 0.06, yb - 0.12]) box('outfeed.leg', 'powder', x1 - 0.1, x1 - 0.05, y, y + 0.05, 0, T - 0.0345, 0, lin(DARK), SJ);
      }
      if (hi) for (const e of [-0.13, 0.15]) box('top.slot', 'iron', bx + e - 0.009, bx + e + 0.009, yf + 0.004, yb - 0.004, T - 0.003, T + 0.0006, 0, lin(0x3a3e42), SJ);
      box('top.insert', 'gloss', bx - 0.045, bx + 0.045, yf + 0.18, yf + 0.56, T - 0.003, T + 0.0009, 0, lin(0xa8322a), SJ);
      // the case under it
      if (L === 'contractor') { box('base.case', 'powder', bx - 0.25, bx + 0.25, yf + 0.06, yb - 0.05, 0.46, T - 0.0445, 0, kC, SJ); for (const a of [-1, 1]) for (const b of [-1, 1]) { const ym = (yf + yb) / 2; rod('base.leg', 'powder', [bx + a * 0.22, ym + b * 0.24, 0.47], [bx + a * 0.33, ym + b * 0.3, 0.0047], 0.02, lin(DARK), { n: N(8, 4) }); } box('base.motor', 'powder', bx - 0.12, bx + 0.12, yb - 0.051, y1, 0.5, 0.72, hi ? 0.012 : 0, lin(DARK), hi ? JR : SJ); }
      else if (L === 'timber') { box('base.case', 'iron', bx - 0.27, bx + 0.27, yf + 0.08, yb - 0.08, 0.0, T - 0.0445, 0, kC, SJ); if (hi) { for (const e of [-1, 1]) box('base.web', 'iron', bx + e * 0.285 - 0.016, bx + e * 0.285 + 0.016, yf + 0.16, yb - 0.16, 0.0, T - 0.2, 0, dim(kC, 0.8), SJ); lathe('base.pulley', 'iron', [bx + 0.3, (yf + yb) / 2, 0.36], X, [[0, 0.17], [0.06, 0.17]], 24, lin(DARK)); } }
      else { box('base.case', 'powder', bx - 0.3, bx + 0.3, yf + 0.06, yb - 0.05, 0.06, T - 0.0445, 0, kC, SJ); box('base.kick', 'powder', bx - 0.27, bx + 0.27, yf + 0.1, yb - 0.09, 0, 0.0605, 0, lin(DARK), SJ); if (hi) { box('base.door', 'powder', bx + 0.2995, bx + 0.306, yf + 0.14, yb - 0.13, 0.16, 0.7, 0, dim(kC, 0.9), SJ); } }
      const yw = L === 'contractor' ? yf + 0.06 : L === 'timber' ? yf + 0.08 : yf + 0.06; if (hi) wheel(c, 'base.wheel', [bx, yw - 0.021, 0.62], FW, 0.085, STEEL);
      // the blade, its guard, the fence on its rail, the switch
      const zb = T + 0.0008, yc = yf + 0.37, r = 0.13; c.Q.poly('blade', 'chrome', [bx, yc, T - 0.03], Y, Z, Array.from({ length: N(17, 7) }, (_, i, l) => { const n = N(16, 6), t = (i / n) * PI; return [r * Math.cos(t), 0.012 + r * Math.sin(t)]; }), 0.004, lin(0xd0d4d6)); void zb;
      if (L !== 'timber') { box('blade.guard', 'glass', bx - 0.022, bx + 0.022, yc - 0.16, yc + 0.17, T + 0.115, T + 0.15, 0, lin(0xe0a040), SJ); box('blade.knife', 'chrome', bx - 0.003, bx + 0.003, yc + 0.145, yc + 0.185, T - 0.02, T + 0.1155, 0, lin(STEEL), SJ); }
      const fx = bx + Math.min(tw - 0.06, 0.24); box('fence.rail', 'powder', L === 'contractor' ? x0 : bx - tw, x1, y0 + 0.03, yf - 0.0005, T - 0.055, T - 0.012, 0, lin(DARK), SJ); box('fence', L === 'timber' ? 'maple' : 'aluminum', fx, fx + 0.05, yf + 0.01, yb - 0.004, T + 0.002, T + 0.085, 0, lin(L === 'timber' ? 0xc89a62 : 0xc8ccd0), L === 'timber' ? SJ : SJ); box('fence.head', 'powder', fx - 0.05, fx + 0.1, y0 + 0.012, yf + 0.0105, T - 0.011, T + 0.05, hi ? 0.006 : 0, lin(L === 'timber' ? DARK : 0xa8322a), hi ? JR : SJ); if (hi) rod('fence.lever', 'chrome', [fx + 0.025, y0 + 0.02, T + 0.02], [fx + 0.025, y0 + 0.0, T - 0.09], 0.008, lin(STEEL), { n: 8 });
      box('switch', 'plastic', bx - tw + 0.02, bx - tw + 0.11, yf - 0.05, yf + 0.0005, T - 0.18, T - 0.056, hi ? 0.006 : 0, lin(DARK), hi ? JR : SJ); box('switch.arm', 'powder', bx - tw + 0.05, bx - tw + 0.08, yf - 0.01, yf + 0.02, T - 0.057, T - 0.044, 0, lin(DARK), SJ); if (hi) for (const [z, k] of [[T - 0.09, 0x3aa050], [T - 0.14, 0xc0302a]]) lathe('switch.button', 'gloss', [bx - tw + 0.065, yf - 0.0495, z], FW, [[0, 0.016], [0.01, 0.014]], 12, lin(k));
      // (a slider's carriage, out at the left; the timber saw's roller; a push stick)
      if (L === 'slider') { box('carriage', 'aluminum', x0 + 0.004, x0 + 0.2, yf + 0.02, y1 - 0.1, T + 0.0, T + 0.026, 0, lin(0xc8ccd0), SJ); box('carriage.stop', 'aluminum', x0 + 0.01, bx - 0.1, yf + 0.1, yf + 0.14, T + 0.0255, T + 0.085, 0, lin(0xd8dcde), SJ); box('carriage.arm', 'powder', x0 + 0.05, x0 + 0.1, yf + 0.1, y1 - 0.2, T - 0.12, T - 0.0395, 0, lin(DARK), SJ); }
      if (hi) { box('stick', 'maple', x1 - 0.32, x1 - 0.06, yf + 0.2, yf + 0.235, T - 0.0025, T + 0.02, 0, lin(0xd8a860), Object.assign({}, SJ, AL)); if (L !== 'contractor') { box('board', 'pine', x0 + 0.4, x1 - 0.5, y1 - 0.4, y1 - 0.22, T - 0.0034, T + 0.022, 0, lin(0xd0a468), Object.assign({}, SJ, AL)); } }
      if (hi && L !== 'contractor') {
        // (the wooden tables' boards and their edging; a sheet half laid out, its pencil line, the pencil and the tape; dust round the cut)
        const wa9 = bx + tw + 0.001, kE = dim(kP, 0.5); for (let i = 1; i < 4; i++) { const y = yf + ((yb - yf) * i) / 4; box('top.joint', 'pine', wa9 + 0.004, x1 - 0.004, y - 0.002, y + 0.002, T - 0.005, T - 0.0002, 0, kE, SJ); } const ny = Math.max(2, Math.round((y1 - yb) / 0.2)); for (let i = 1; i < ny; i++) { const y = yb + ((y1 - yb) * i) / ny; box('outfeed.joint', 'pine', x0 + 0.104, x1 - 0.054, y - 0.002, y + 0.002, T - 0.007, T - 0.0022, 0, kE, SJ); }
        const pa = fx + 0.2, pb = x1 - 0.38, pc = yf + 0.1, pd = yb - 0.1; if (pb - pa > 0.3) { box('sheet', 'maple', pa, pb, pc, pd, T - 0.0014, T + 0.0165, 0, lin(0xd8b888), Object.assign({}, SJ, AL)); const xl = pa + (pb - pa) * 0.62; box('sheet.line', 'paper', xl - 0.0018, xl + 0.0018, pc + 0.004, pd - 0.004, T + 0.0135, T + 0.0172, 0, lin(0x3a3a3c), SJ); rod('pencil', 'gloss', [xl + 0.03, pc + 0.12, T + 0.0204], [xl + 0.05, pc + 0.29, T + 0.0204], 0.0042, lin(0xe8b020), { n: 6 }); const tx = pa + 0.07, ty = pd - 0.13, tb = Math.min(xl - 0.02, tx + 0.3); box('tape', 'plastic', tx, tx + 0.075, ty, ty + 0.036, T + 0.0161, T + 0.082, 0.012, lin(0xe8b820), { as: { joint: true } }); box('tape', 'plastic', tx + 0.012, tx + 0.063, ty - 0.003, ty + 0.039, T + 0.03, T + 0.07, 0.008, lin(DARK), { as: { joint: true } }); box('tape.blade', 'gloss', tx + 0.0745, tb, ty + 0.008, ty + 0.028, T + 0.0161, T + 0.0195, 0, lin(0xf0dc50), SJ); }
        const dust = (x, y, z, r, q) => c.Q.poly('dust', 'pine', [x, y, z], X, Y, Array.from({ length: 11 }, (_, i) => { const t = (i * 2 * PI) / 11, e = r * (0.72 + 0.28 * Math.sin(i * 2.6 + q)); return [e * Math.cos(t), e * 0.8 * Math.sin(t)]; }), 0.004, lin(0xe4c890)); dust(bx + 0.02, yb + 0.13, T - 0.0025, 0.09, 1); dust(bx - 0.09, yb + 0.22, T - 0.0025, 0.045, 3); dust(bx + 0.12, yb + 0.06, T - 0.0025, 0.035, 5);
        if (L !== 'timber') { // (the case's vents, a yellow warning, the maker's plate; the hose that takes the dust; feet)
          const f = yf + 0.06; for (let i = 0; i < 6; i++) box('base.vent', 'powder', bx - 0.24, bx - 0.04, f - 0.003, f + 0.0005, 0.16 + i * 0.026, 0.172 + i * 0.026, 0, lin(0x1c1e20), SJ); box('base.plate', 'gloss', bx + 0.05, bx + 0.23, f - 0.003, f + 0.0005, 0.2, 0.28, 0, lin(0xa8322a), SJ); F.words(m, 'base.plate', 'gloss', '250', bx + 0.14, 0.22, 0.04, f - 0.0072, f - 0.0026, lin(0xf0eee8)); box('base.warn', 'paper', bx + 0.13, bx + 0.25, f - 0.003, f + 0.0005, 0.6, 0.76, 0, lin(0xf0c820), SJ); for (const [a, b] of [[0.62, 0.628], [0.64, 0.648], [0.66, 0.668]]) box('base.warn', 'paper', bx + 0.145, bx + 0.235, f - 0.0062, f - 0.0026, a, b, 0, lin(DARK), SJ); c.Q.poly('base.warn', 'paper', [bx + 0.19, f - 0.0042, 0.715], X, Z, [[-0.032, -0.026], [0.032, -0.026], [0, 0.03]], 0.0036, lin(DARK));
          const hx = bx - 0.3, hy = (yf + yb) / 2; lathe('base.port', 'powder', [hx + 0.0005, hy, 0.24], [-1, 0, 0], [[0, 0.075], [0.008, 0.075], [0.009, 0.056], [0.05, 0.056]], 20, lin(DARK)); pipe(c, 'hose', 'rubber', [[hx - 0.045, hy, 0.24], [hx - 0.15, hy, 0.24], [hx - 0.15, hy + 0.16, 0.06], [hx - 0.15, y1 - 0.24, 0.06]], 0.05, lin(0x4a4e52), 0.09); for (let i = 0; i < 9; i++) { const y = hy + 0.24 + ((y1 - 0.3 - hy - 0.24) * i) / 8; m.as('hose.rib', 'rubber', () => torus(m, [hx - 0.15, y, 0.06], Y, 0.05, 0.005, 16, 5, lin(0x2c2f32)), { joint: true }); } box('hose.boot', 'galvanized', hx - 0.21, hx - 0.09, y1 - 0.25, y1 - 0.14, 0, 0.125, 0.006, lin(0xa8adb0), { as: { joint: true } }); }
        { const ys = [y0 + 0.0275, y0 + 0.0305], a = bx - tw + 0.13, b = x1 - 0.04; box('fence.scale', 'paper', fx + 0.12, b, ys[0], ys[1], T - 0.047, T - 0.02, 0, lin(0xf0e070), SJ); void a; for (let x = fx + 0.14, i = 0; x < b - 0.01; x += 0.05, i++) box('fence.tick', 'paper', x - 0.002, x + 0.002, ys[0] - 0.0032, ys[0] + 0.0004, i % 4 ? T - 0.034 : T - 0.042, T - 0.022, 0, lin(DARK), SJ); }
        if (L === 'slider') { // (the carriage's slots, the stop's scale and its little red flip stop, a clamp, a handle)
          const kA9 = lin(0x4a4e52); for (const x of [x0 + 0.06, x0 + 0.15]) box('carriage.slot', 'powder', x - 0.007, x + 0.007, yf + 0.145, y1 - 0.104, T + 0.0225, T + 0.0264, 0, kA9, SJ); const sy = yf + 0.1; box('carriage.scale', 'paper', x0 + 0.02, bx - 0.11, sy + 0.004, sy + 0.022, T + 0.0845, T + 0.0884, 0, lin(0xf0e070), SJ); for (let i = 0; i < 9; i++) { const x = x0 + 0.04 + ((bx - 0.15 - x0) * i) / 8; box('carriage.tick', 'paper', x - 0.002, x + 0.002, sy + 0.005, sy + (i % 2 ? 0.013 : 0.02), T + 0.088, T + 0.0915, 0, lin(DARK), SJ); }
          const qx = x0 + 0.24; box('carriage.flip', 'gloss', qx, qx + 0.05, sy - 0.012, sy + 0.046, T + 0.0875, T + 0.106, 0.004, lin(0xc0302a), { as: { joint: true } }); box('carriage.flip', 'gloss', qx + 0.01, qx + 0.04, sy - 0.0125, sy - 0.0045, T + 0.03, T + 0.0995, 0, lin(0xc0302a), SJ); const cx = x0 + 0.105, cy = yf + 0.34; lathe('carriage.clamp', 'chrome', [cx, cy, T + 0.0255], Z, [[0, 0.03], [0.014, 0.03], [0.015, 0.012], [0.135, 0.012]], 14, lin(STEEL)); box('carriage.clamp', 'powder', cx - 0.018, cx + 0.018, cy - 0.16, cy + 0.02, T + 0.1, T + 0.128, 0.004, lin(DARK), { as: { joint: true } }); rod('carriage.clamp', 'chrome', [cx, cy - 0.14, T + 0.05], [cx, cy - 0.14, T + 0.15], 0.007, lin(STEEL), { n: 8 }); lathe('carriage.clamp', 'rubber', [cx, cy - 0.14, T + 0.0365], Z, [[0, 0.02], [0.014, 0.018]], 12, lin(DARK)); lathe('carriage.clamp', 'plastic', [cx, cy - 0.14, T + 0.138], Z, [[0, 0.016], [0.02, 0.018], [0.026, 0.012]], 12, lin(0xc0302a)); }
      }
      void Y; return done({ clearance: { front: 1.0, back: 0.6, side: 0.6 } });
    },
  });

  // ---- the dust it makes ----------------------------------------------------------------------------------------
  F.family({
    id: 'dustcollector', name: 'Dust collectors', kind: 'equipment', budget: { l0: 14000, l1: 900 },
    slots: { look: ['bag', 'cyclone', 'wall', 'twin'], tone: tones(['green', 'gray', 'blue', 'cream']) },
    dims: { w: (s) => ({ bag: [0.95, 1.1], cyclone: [0.8, 0.95], wall: [0.8, 0.95], twin: [1.5, 1.8] })[s.look], d: (s) => (s.look === 'wall' ? [0.56, 0.64] : [0.62, 0.74]), h: (s) => (s.look === 'wall' ? [2.0, 2.2] : s.look === 'cyclone' ? [2.2, 2.45] : [1.95, 2.2]) },
    rules: () => [], styles: { shop: { look: ['bag', 'cyclone', 'wall', 'twin'] } }, palette: seeded, details: () => ['fan', 'bag'],
    build(s, lod, m) {
      const c = Object.assign(ctx(s, lod, m), { m }), { hi, N, box, rod, lathe, x0, x1, y0, y1, W, D, H } = c, L = s.look, kC = lin(TONE[s.tone]), kG = lin(0xa8adb0), kF = lin(0xe8e4d8), kP = lin(0xb8c8c8), kK = lin(DARK);
      const fan = (x, y, z, r) => { lathe('fan', 'powder', [x, y - 0.08, z], Y, [[0, r], [0.16, r]], N(26, 8), kC); lathe('fan', 'powder', [x, y - 0.0805, z], FW, [[0, r * 0.52], [0.13, r * 0.52], [0.15, r * 0.4]], N(18, 6), kK); };
      const hose = (pts, r) => pipe(c, 'fan', 'rubber', pts, r, kK);
      if (L === 'bag' || L === 'twin') {
        // (a base on casters; the fan at one end; cloth bags over the ring, clear ones under it)
        const n = L === 'twin' ? 2 : 1, r = Math.min(0.24, D / 2 - 0.05), bx = (i) => x1 - 0.05 - r - i * (2 * r + 0.09), zr = H * 0.42; box('base', 'powder', x0, x1, y0 + 0.06, y1 - 0.06, 0.07, 0.11, 0, kC, SJ); for (const x of [x0 + 0.07, x1 - 0.07]) for (const y of [y0 + 0.11, y1 - 0.11]) caster(c, 'base.caster', x, y, 0.071);
        for (let i = 0; i < n; i++) { const x = bx(i); lathe('fan', 'powder', [x, 0, zr], Z, [[0, r], [0.11, r]], N(26, 8), kC); lathe('bag.' + i, 'fabric', [x, 0, zr + 0.1095], Z, hi ? [[0, r * 0.97], [0.05, r * 1.03], [(H - zr) * 0.5, r * 1.06], [H - zr - 0.23, r * 1.0], [H - zr - 0.15, r * 0.8], [H - zr - 0.1095, r * 0.3]] : [[0, r], [H - zr - 0.1095, r]], N(22, 8), kF); lathe('bag.low.' + i, 'plastic', [x, 0, 0.1095], Z, hi ? [[0, r * 0.75], [0.05, r * 0.98], [zr * 0.5, r * 1.02], [zr - 0.1095, r * 0.97]] : [[0, r], [zr - 0.1095, r]], N(22, 8), lin(0xd8c8a0)); if (hi) for (const [q, z] of [['bag.', zr + 0.12], ['bag.low.', zr - 0.03]]) lathe(q + i, 'powder', [x, 0, z], Z, [[0, r * 1.03], [0.02, r * 1.03]], 26, kK); }
        const fx = x0 + 0.17; fan(fx, 0, 0.42, 0.165); box('fan', 'powder', fx - 0.05, fx + 0.05, -0.05, 0.05, 0.1095, 0.28, 0, kC, SJ); box('fan', 'powder', fx + 0.02, bx(n - 1) - r * 0.86, -0.06, 0.06, zr + 0.012, zr + 0.098, 0, kC, SJ); box('fan', 'powder', fx + 0.02, fx + 0.12, -0.055, 0.055, 0.5, zr + 0.0125, 0, kC, SJ); if (n > 1) box('fan', 'powder', bx(1) + r * 0.9, bx(0) - r * 0.9, -0.06, 0.06, zr + 0.012, zr + 0.098, 0, kC, SJ);
        hose([[fx, 0.079, 0.42], [fx, y1 - 0.075, 0.42], [fx, y1 - 0.075, H]], 0.042); box('fan', 'galvanized', fx - 0.07, fx + 0.07, y1 - 0.08, y1, H * 0.8, H * 0.8 + 0.03, 0, kG, SJ);
      } else if (L === 'cyclone') {
        const r = Math.min(0.24, D / 2 - 0.05), x = x0 + r + 0.05, z0 = 0.62, z1 = H - 0.42; for (const e of [-1, 1]) for (const y of [y0 + 0.03, y1 - 0.07]) box('fan', 'powder', x + e * (r + 0.02) - 0.02, x + e * (r + 0.02) + 0.02, y, y + 0.04, 0, z1, 0, kC, SJ); for (const y of [y0 + 0.03, y1 - 0.07]) box('fan', 'powder', x - r - 0.0005, x + r + 0.0005, y + 0.005, y + 0.035, z1 - 0.1, z1 - 0.06, 0, kC, SJ);
        lathe('fan', 'galvanized', [x, 0, z0], Z, hi ? [[0, 0.08], [z1 - z0 - 0.34, r], [z1 - z0, r]] : [[0, r], [z1 - z0, r]], N(26, 8), kG); lathe('fan', 'powder', [x, 0, z1 - 0.0005], Z, [[0, r * 1.02], [0.15, r * 1.02]], N(26, 8), kC); lathe('fan', 'powder', [x, 0, z1 + 0.149], Z, [[0, 0.12], [0.2, 0.12], [0.24, 0.09], [H - z1 - 0.149, 0.09]], N(18, 6), kK);
        lathe('drum', 'gloss', [x, 0, 0], Z, [[0, r * 0.96], [0.52, r * 0.96]], N(26, 8), kC); lathe('drum.lid', 'galvanized', [x, 0, 0.5195], Z, [[0, r], [0.03, r], [0.05, 0.085], [z0 - 0.5195 + 0.001, 0.085]], N(26, 8), kG);
        const fx = x1 - 0.13; lathe('bag', 'paper', [fx, 0, H * 0.36], Z, [[0, 0.125], [H * 0.4, 0.125]], N(24, 6), kF); for (const z of [0, 0.4]) lathe('bag', 'powder', [fx, 0, H * (0.36 + z) - (z ? 0.0005 : 0.025)], Z, [[0, 0.13], [0.026, 0.13]], N(24, 6), kC); box('fan', 'powder', x + r * 0.9, fx + 0.05, -0.05, 0.05, z1 + 0.03, z1 + 0.12, 0, kC, SJ); box('fan', 'powder', fx - 0.05, fx + 0.05, -0.0495, 0.0495, H * 0.76 + 0.018, z1 + 0.0305, 0, kC, SJ);
        hose([[x, y1 - 0.055, z1 - 0.24], [x, y1 - 0.055, H]], 0.05); box('fan', 'galvanized', x - 0.06, x + 0.06, r * 0.8, y1 - 0.04, z1 - 0.23, z1 - 0.1, 0, kG, SJ);
      } else {
        // (on a bracket on the wall: fan, a long bag down to a can on the floor)
        const r = Math.min(0.22, D / 2 - 0.07), x = x1 - r - 0.04, zf = H - 0.24, yc = 0.02; box('bracket', 'powder', x0, x1, y1 - 0.03, y1, zf - 0.22, zf + 0.12, 0, lin(0x4a4e52), SJ); const fx = x0 + 0.2; box('fan', 'powder', fx - 0.1, fx + 0.1, yc - 0.12, y1 - 0.0295, zf - 0.21, zf - 0.17, 0, lin(0x4a4e52), SJ); fan(fx, yc, zf, 0.17);
        lathe('fan', 'powder', [x, yc, zf - 0.06], Z, [[0, r], [0.12, r]], N(26, 8), kC); box('fan', 'powder', x - 0.05, x + 0.05, yc + r * 0.9, y1 - 0.0295, zf - 0.04, zf + 0.02, 0, kC, SJ); box('fan', 'powder', fx + 0.05, x - r * 0.9, yc - 0.055, yc + 0.055, zf - 0.045, zf + 0.045, 0, kC, SJ); lathe('bag', 'fabric', [x, yc, 0.62], Z, hi ? [[0, r * 0.95], [0.1, r * 1.02], [(zf - 0.68) * 0.6, r * 1.05], [zf - 0.6795, r * 0.97]] : [[0, r], [zf - 0.6795, r]], N(22, 8), kF); lathe('fan', 'fabric', [x, yc, zf + 0.0595], Z, [[0, r * 0.95], [0.08, r * 0.85], [H - zf - 0.0595, r * 0.3]], N(22, 8), kF);
        lathe('drum', 'galvanized', [x, yc, 0], Z, [[0, r * 0.9], [0.55, r], [0.56, r * 1.04], [0.6205, r * 1.04]], N(24, 10), kG); hose([[fx, yc - 0.09, zf - 0.1], [fx, yc - 0.12, zf - 0.4], [fx, yc - 0.12, 0.9], [fx, yc - 0.12, 0.03]].map((p, i) => (i ? p : [fx, yc - 0.04, zf - 0.12])), 0.05);
      }
      void D; return done(WALL);
    },
  });
})();
