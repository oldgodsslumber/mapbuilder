// What a bike shop has that no other shop does: bikes, plainly made, every one the same few parts.
// `bikerow`: a row of them in a rack, slanted. Looks (the rack): rail, trough, hoop, wheelwell.
// `bikewall`: hung up. Looks: arms, slat (level, two high), hooks, track (by a wheel).
// `bikestand`: one on show. Looks: plinth, crate, turntable, tilt.
// `repairstand`: one up to be worked on. Looks: tripod, post, column, hoist.
// `fitbike`: to be measured on. Looks: trainer, studio.
// kinds of bike: road, mountain, city, kids, electric, mixed (all but kids).
// Front toward -y, back at +y (against the wall). Loads after js/furnish-washpets.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB, F = MB.furnish, K = MB.meshkit, { lin, torus } = K, { pick } = F, PI = Math.PI, Z = [0, 0, 1], X = [1, 0, 0];
  const { SPECIES, palette, AL, UP, SJ, ctx, done } = F.shopKit, SW = { as: { sharp: true, wall: true, joint: true } }, AW = { grain: [1, 0, 0], as: { wall: true } }, JT = { joint: true }, JR = { as: { joint: true } };
  const DARK = 0x26272a, STEEL = 0xc0c4c8, WHITE = 0xf4f2ec;
  const WOODY = { finish: ['wood', 'painted'], species: Object.keys(SPECIES) }, WALL = { wall: true, clearance: { front: 0.8, back: 0, side: 0 } };
  const dim = (k, v) => k.map((q) => Math.min(1, q * v)), KINDS = ['road', 'mountain', 'city', 'kids', 'electric', 'mixed'];
  const PAINT = { road: [0xc0282a, 0x1e1e22, 0xe8e8e4, 0x2560a0, 0xe0b030], mountain: [0x3a6a3a, 0xe0701e, 0x1e1e22, 0x2a7a8a, 0x8a8e92], city: [0x7ab0a8, 0xe8dcc0, 0x8a2a30, 0x24405a, 0xd8a0a8], kids: [0xe0508a, 0x3a90d0, 0xe8c030, 0x4aa050, 0xd0402e], electric: [0x2a2c30, 0xe8e8e6, 0x3a5a70, 0x6a7a5a] };
  // half a bar's width, wheel, wheelbase, tire: by kind
  const SIZE = { road: [0.2, 0.335, 0.98, 0.014], mountain: [0.33, 0.35, 1.08, 0.028], city: [0.28, 0.335, 1.04, 0.019], kids: [0.21, 0.2, 0.66, 0.02], electric: [0.31, 0.34, 1.08, 0.025] };
  const kindOf = (s, R) => (s.kind === 'mixed' ? pick(['road', 'mountain', 'city', 'electric'], R) : s.kind);

  // one bike: o, where it stands midway between its wheels; u, the way it points; w, up; its left is w x u
  const bike = (c, m, nm, kind, o, u, w, kF) => {
    const { hi, N, rod } = c, v = K.cross(w, u), [hb, r, wb, tr] = SIZE[kind], P = (a, b, z) => [o[0] + u[0] * a + v[0] * b + w[0] * z, o[1] + u[1] * a + v[1] * b + w[1] * z, o[2] + u[2] * a + v[2] * b + w[2] * z], kT = lin(0x1c1c1e), kS = lin(STEEL), n = N(8, 4), kid = kind === 'kids', e = kid ? 0.66 : 1;
    const xr = -wb / 2, xf = wb / 2, bb = [-0.02 * e - 0.02, 0.27 * (kid ? 0.72 : 1)], st = [bb[0] - 0.17 * e, 0.27 * (kid ? 0.72 : 1) + (kind === 'city' ? 0.44 : 0.5) * e], fat = kind === 'electric' || kind === 'mountain', hd = [xf - (fat ? 0.23 : 0.19) * e, st[1] + (kid ? 0.0 : 0.03)], hl = [hd[0] + 0.045 * e, hd[1] - (fat ? 0.11 : 0.14) * e], t = (name, mat, a, b, q, k, sd = n) => rod(nm + name, mat, P(a[0], a[2] || 0, a[1]), P(b[0], b[2] || 0, b[1]), q, k, { n: sd });
    for (const x of [xr, xf]) {
      m.as(nm + 'tire', 'rubber', () => torus(m, P(x, 0, r), v, r - tr, tr, N(28, 12), N(7, 3), kT), JT);
      if (hi) { m.as(nm + 'rim', 'aluminum', () => torus(m, P(x, 0, r), v, r - tr * 2 - 0.004, 0.006, 24, 4, kS), JT); for (let i = 0; i < 9; i++) { const q = (i * 2 * PI) / 9; rod(nm + 'spoke', 'chrome', P(x, i % 2 ? 0.012 : -0.012, r), P(x + (r - tr * 2) * Math.cos(q), 0, r + (r - tr * 2) * Math.sin(q)), 0.0018, kS, { n: 3 }); } t('hub', 'aluminum', [x, r, -0.035], [x, r, 0.035], 0.018, kS); }
    }
    const f = kind === 'electric' ? 0.026 : kind === 'mountain' ? 0.02 : 0.016, low = kind === 'city' || kid;
    t('frame', 'gloss', bb, hl, kind === 'electric' ? 0.036 : f * 1.12, kF); t('frame', 'gloss', bb, st, f, kF); t('frame', 'gloss', low ? [bb[0] - 0.1 * e, bb[1] + 0.29 * e] : [st[0] + 0.012, st[1] - 0.03], low ? [hl[0] - 0.02, hl[1] + 0.02] : [hd[0], hd[1] - 0.025], f, kF); t('frame', 'gloss', hl, [hd[0], hd[1] + 0.02], f * 1.15, kF);
    for (const s of hi ? [-1, 1] : [0]) { t('frame', 'gloss', [bb[0], bb[1], s * 0.02], [xr, r, s * 0.045], hi ? 0.009 : 0.014, kF, N(6, 3)); t('frame', 'gloss', [st[0], st[1] - 0.05, s * 0.014], [xr, r, s * 0.045], hi ? 0.0075 : 0.013, kF, N(6, 3)); t('fork', kind === 'mountain' ? 'powder' : 'gloss', [hl[0], hl[1] - 0.005, s * 0.04], [xf, r, s * 0.045], hi ? (kind === 'mountain' ? 0.015 : 0.0105) : 0.016, kind === 'mountain' ? kT : kF, N(8, 3)); }
    if (hi) t('fork', 'gloss', [hl[0], hl[1] - 0.004, -0.05], [hl[0], hl[1] - 0.004, 0.05], 0.013, kF);
    // (the post, the saddle; the stem, the bars)
    const sz = st[1] + (kid ? 0.08 : kind === 'city' ? 0.12 : 0.15), sx = st[0] - 0.03; t('post', 'aluminum', st, [sx, sz], 0.0125, kS); const kL = kind === 'city' ? lin(0x7a4a2a) : kT; m.as(nm + 'saddle', 'leather', () => K.rbox(m, P(sx + 0.01, 0, sz + 0.02), u, 0.125 * (kid ? 0.8 : 1), v, kind === 'city' ? 0.075 : 0.045, w, 0.024, N(0.02, 0), kL), JT); if (hi) m.as(nm + 'saddle', 'leather', () => K.rbox(m, P(sx - 0.075 * e, 0, sz + 0.024), u, 0.05 * e, v, kind === 'city' ? 0.095 : 0.068, w, 0.0215, 0.018, kL), JT);
    const hz = hd[1] + (kind === 'city' ? 0.12 : kid ? 0.13 : 0.07), hx = hd[0] + (kind === 'city' ? -0.02 : 0.03); t('stem', 'aluminum', [hd[0], hd[1] + 0.018], [hx, hz], 0.0135, kS);
    if (kind === 'road') { t('bar', 'aluminum', [hx, hz, -hb], [hx, hz, hb], 0.0125, kT); for (const s of [-1, 1]) { t('grip', 'rubber', [hx, hz, s * hb], [hx + 0.09, hz - 0.015, s * hb], 0.0145, kT); if (hi) { t('grip', 'rubber', [hx + 0.09, hz - 0.015, s * hb], [hx + 0.1, hz - 0.08, s * hb], 0.0145, kT); t('grip', 'rubber', [hx + 0.1, hz - 0.08, s * hb], [hx + 0.01, hz - 0.13, s * hb], 0.0145, kT); } } }
    else { const bk = kind === 'city' ? 0.15 : 0.03; for (const s of [-1, 1]) { t('bar', 'aluminum', [hx, hz, 0], [hx - bk * 0.4, hz + 0.02, s * hb * 0.62], 0.0115, kind === 'mountain' || kind === 'electric' ? kT : kS); t('grip', 'rubber', [hx - bk * 0.4, hz + 0.02, s * hb * 0.62], [hx - bk, hz + 0.02, s * hb], 0.016, kind === 'city' ? lin(0x7a4a2a) : kT); } }
    if (hi) {
      m.as(nm + 'ring', 'chrome', () => torus(m, P(bb[0], 0.05, bb[1]), v, 0.082 * e, 0.005, 18, 4, kS), JT); t('crank', 'chrome', [bb[0], bb[1], -0.06], [bb[0], bb[1], 0.06], 0.014, kS); for (const s of [-1, 1]) { const q = [bb[0] + s * 0.14 * e, bb[1] - s * 0.05 * e]; t('crank', 'chrome', [bb[0], bb[1], s * 0.064], [q[0], q[1], s * 0.064], 0.0085, kS, 6); m.as(nm + 'pedal', 'rubber', () => K.rbox(m, P(q[0], s * 0.108, q[1]), u, 0.034, v, 0.042, w, 0.009, 0, kT), Object.assign({ sharp: true }, JT)); }
      for (const s of [-1, 1]) t('chain', 'iron', [bb[0], bb[1] + s * 0.08 * e, 0.05], [xr, r + s * 0.03, 0.05], 0.0035, lin(0x4a4a4c), 4);
      if (kind === 'city') { m.as(nm + 'basket', 'rattan', () => K.rbox(m, P(xf + 0.0, 0, hz - 0.06), u, 0.095, v, 0.15, w, 0.1, 0.02, lin(0xb08a56)), JT); m.as(nm + 'basket', 'felt', () => K.rbox(m, P(xf + 0.0, 0, hz + 0.0395), u, 0.08, v, 0.135, w, 0.0012, 0, lin(0x3a2c1c)), Object.assign({ sharp: true }, JT)); }
      if (kind === 'electric') m.as(nm + 'battery', 'plastic', () => { const a = P(bb[0], 0, bb[1]), b = P(hl[0], 0, hl[1]), l = K.unit(K.sub(b, a)), q = K.cross(v, l), mid = [0, 1, 2].map((i) => (a[i] + b[i]) / 2 - q[i] * 0.045); K.rbox(m, mid, l, 0.16, v, 0.034, q, 0.022, 0.006, kT); }, JT);
    } else if (kind === 'city') m.as(nm + 'basket', 'rattan', () => K.rbox(m, P(xf, 0, hz - 0.06), u, 0.095, v, 0.15, w, 0.1, 0, lin(0xb08a56)), JT);
    if (kind === 'city') t('basket', 'iron', [hx, hz], [xf - 0.075, hz], 0.008, kT);
    if (kid) for (const s of [-1, 1]) { t('trainer', 'chrome', [xr, r, s * (hi ? 0.045 : 0.0)], [xr - 0.02, 0.055, s * 0.14], 0.007, kS, N(6, 3)); m.as(nm + 'trainer', 'plastic', () => { const a = P(xr - 0.02, s * 0.14, 0.055), b = P(xr - 0.02, s * 0.165, 0.055); K.tube(m, a, b, 0.055, N(12, 5), dim(kF, 1.1)); }, JT); }
  };
  F.bikeOf = bike;
  // where arms from a wall hold one: up its seat tube, at its head
  const HOLD = (kind) => { const wb = SIZE[kind][2], fat = kind === 'electric' || kind === 'mountain', s = kind === 'city' ? 0.44 : 0.5, hx = wb / 2 - (fat ? 0.23 : 0.19); return [[-0.04 - 0.17 * 0.8, 0.27 + s * 0.8], [hx + 0.0225, 0.27 + s + 0.03 - (fat ? 0.055 : 0.07)]]; };

  // ---- rows -------------------------------------------------------------------------------------------------------
  F.family({
    id: 'bikerow', name: 'Rows of bikes', kind: 'display', budget: (s) => ({ l0: 9000 + Math.round((s.w || 4) * 13000), l1: 900 + Math.round((s.w || 4) * 700) }),
    slots: Object.assign({ kind: KINDS, look: ['rail', 'trough', 'hoop', 'wheelwell'], tags: ['yes', 'no'] }, WOODY),
    dims: { w: (s) => (s.kind === 'kids' ? [1.2, 3.4] : [1.7, 4.4]), d: (s) => (s.kind === 'kids' ? [1.0, 1.12] : [1.62, 1.72]), h: (s) => (s.kind === 'kids' ? [0.66, 0.72] : [1.0, 1.06]) },
    rules: () => [], styles: { bikes: { look: ['rail', 'trough', 'hoop', 'wheelwell'] } }, palette, details: () => ['bike', 'rack'],
    build(s, lod, m) {
      const c = ctx(s, lod, m), { hi, N, R, box, rod, x0, x1, y0, y1, W, bm, kB, up, al } = c, kid = s.kind === 'kids', a = (kid ? 24 : 28) * (PI / 180), u = [-Math.sin(a), Math.cos(a), 0], L = s.look, kM = lin(L === 'hoop' ? DARK : 0x8a9094), z0 = L === 'trough' ? 0.022 : 0;
      const long = kid ? 1.08 : 1.78, side = 0.34 * Math.cos(a) + (long / 2) * Math.sin(a) - (kid ? 0.08 : 0.12), pitch = kid ? 0.42 : 0.52, n = Math.max(1, Math.floor((W - 2 * side) / pitch + 1e-6) + 1), step = n > 1 ? (W - 2 * side) / (n - 1) : 0, yc = 0.0, wx = (y, x) => x - ((y - yc) / Math.cos(a)) * Math.sin(a), front = kid ? 0.33 : 0.52, yw = yc + front * Math.cos(a);
      let kind = kindOf(s, R); const K0 = PAINT;
      for (let i = 0; i < n; i++) { const x = x0 + side + i * step; if (s.kind === 'mixed' && i % 2 === 0) kind = kindOf(s, R); bike(c, m, `bike.${i}.`, kind, [x, yc, L === 'trough' ? z0 - 0.0005 : 0], u, Z, lin(K0[kind][(Math.floor(R() * 2) + i) % K0[kind].length]));
        if (hi && s.tags === 'yes') { const p = [x + 0.0, yc - 0.05]; void p; }
        const sz = SIZE[kind], px = wx(yw, x), r = sz[1];
        if (L === 'hoop') { for (const e of [-1, 1]) rod('rack.' + i, 'powder', [px + e * 0.045 * Math.cos(a), yw + e * 0.045 * Math.sin(a), 0.003], [px + e * 0.045 * Math.cos(a) - 0.0, yw + e * 0.045 * Math.sin(a), r * 1.25], 0.0085, kM, { n: N(7, 4) }); for (const e of [-1, 1]) rod('rack.foot.' + i, 'powder', [px + e * 0.045 * Math.cos(a) + u[0] * -0.2, yw + e * 0.045 * Math.sin(a) + u[1] * -0.2, 0.0085], [px + e * 0.045 * Math.cos(a) + u[0] * 0.2, yw + e * 0.045 * Math.sin(a) + u[1] * 0.2, 0.0085], 0.0085, kM, { n: N(8, 4) }); }
        else if (L !== 'trough') for (const e of [-1, 1]) rod('rack.' + i, 'powder', [px + e * (sz[3] + 0.007), yw - 0.02, 0.012], [px + e * (sz[3] + 0.007), yw - 0.02, L === 'rail' ? r * 1.5 : r * 0.9], 0.0075, kM, { n: N(7, 4) }); }
      if (L === 'rail' || L === 'wheelwell') { for (const z of L === 'rail' ? [0.0125, SIZE[kid ? 'kids' : 'road'][1] * 1.5] : [0.0125]) rod('rack.bar', 'powder', [x0 + 0.02, yw - 0.02, z], [x1 - 0.02, yw - 0.02, z], 0.0125, kM, { n: N(9, 4) }); for (const x of [x0 + 0.032, x1 - 0.032]) { rod('rack.end', 'powder', [x, yw - 0.02, 0.0125], [x, yw - 0.02, SIZE[kid ? 'kids' : 'road'][1] * (L === 'rail' ? 1.5 : 0.9)], 0.0125, kM, { n: N(9, 4) }); rod('rack.end', 'powder', [x, yw - 0.26, 0.0125], [x, Math.min(y1 - 0.02, yw + 0.2), 0.0125], 0.0125, kM, { n: N(9, 4) }); } }
      if (L === 'trough') { box('rack', bm, x0, x1, y0 + 0.02, y1 - 0.02, 0.0, z0, 0, kB, al); for (const y of [yw - 0.03]) { box('rack.block', bm, x0 + 0.002, x1 - 0.002, y - 0.014, y + 0.014, z0 - 0.0005, z0 + 0.018, 0, dim(kB, 0.9), Object.assign({}, al)); } }
      void up; void AL; void UP; void X; return done({ clearance: { front: 0.7, back: 0, side: 0 } });
    },
  });
  F.family({
    id: 'bikewall', name: 'Bikes on a wall', kind: 'display', budget: (s) => ({ l0: 16000 + Math.round((s.w || 2) * 12000), l1: 1200 + Math.round((s.w || 2) * 600) }),
    slots: Object.assign({ kind: ['road', 'mountain', 'city', 'electric', 'mixed'], look: ['arms', 'slat', 'hooks', 'track'] }, WOODY),
    dims: { w: (s) => (s.look === 'hooks' || s.look === 'track' ? [0.8, 2.4] : [1.84, 2.0]), d: (s) => (s.look === 'hooks' || s.look === 'track' ? [1.12, 1.18] : [0.66, 0.72]), h: () => [2.1, 2.25] },
    rules: () => [], styles: { bikes: { look: ['arms', 'slat', 'hooks', 'track'] } }, palette, details: () => ['bike', 'rack', 'board'],
    build(s, lod, m) {
      const c = ctx(s, lod, m), { hi, N, R, box, rod, x0, x1, y1, W, H, bm, kB, kW, al, up } = c, L = s.look, kM = lin(DARK), up2 = L === 'hooks' || L === 'track', yb = y1 - 0.024;
      if (up2) {
        // (hung by the front wheel, its back wheel against a plate)
        box('board', L === 'track' ? 'powder' : s.species, x0, x1, yb, y1 - 0.0005, H - 0.36, H - 0.02, 0, L === 'track' ? kM : kW, L === 'track' ? SW : AW); box('board.low', L === 'track' ? 'powder' : s.species, x0, x1, yb, y1 - 0.0005, 0.42, 0.52, 0, L === 'track' ? kM : kW, L === 'track' ? SW : AW); const n = Math.max(1, Math.floor((W - 0.72) / 0.44) + 1), st = n > 1 ? (W - 0.72) / (n - 1) : 0;
        for (let i = 0; i < n; i++) { const kind = kindOf(s, R), [, r, wb, tr] = SIZE[kind], x = n > 1 ? x0 + 0.36 + i * st : 0, lift = i % 2 ? 0.0 : 0.13, zt = H - 0.1 - lift, o = [x, yb - 0.006, zt - r - wb / 2]; bike(c, m, `bike.${i}.`, kind, o, Z, [0, -1, 0], lin(pick(PAINT[kind], R))); const zi = zt - r + Math.sqrt((r - 2 * tr) ** 2 - (r - 0.2) ** 2), zh = zi - 0.02, yh = o[1] - 0.2, kR = lin(0xc0302a), xs = x + tr + 0.016; box('rack.' + i, 'powder', xs - 0.022, xs + 0.022, yb - 0.008, yb + 0.0005, zh - 0.05, zh + 0.04, 0, kM, SJ); rod('rack.' + i, 'rubber', [xs, yb - 0.004, zh], [xs, yh - 0.02, zh], 0.008, kR, { n: N(7, 4) }); box('rack.' + i, 'rubber', x - 0.018, xs + 0.009, yh - 0.012, yh + 0.012, zh, zi + (hi ? 0.004 : 0.014), 0, kR, SJ); if (hi) rod('rack.' + i, 'rubber', [xs, yh - 0.018, zh], [xs, yh - 0.03, zh + 0.05], 0.008, kR, { n: 7 }); }
      } else {
        if (L === 'slat') { box('board', 'gloss', x0 + 0.002, x1 - 0.002, y1 - 0.012, y1 - 0.0005, 0.104, H - 0.002, 0, dim(kB, 0.5), SW); const n = N(18, 1), h = (H - 0.1) / n; for (let i = 0; i < n; i++) box('board.slat', bm, x0, x1, yb, y1 - 0.0115, 0.1 + i * h + (i ? 0.005 : 0), 0.1 + (i + 1) * h - (i < n - 1 ? 0.005 : 0), 0, kB, al); }
        else for (const x of [-0.27, 0.27]) box('board', 'powder', x - 0.03, x + 0.03, yb, y1 - 0.0005, 0.1, H, 0, kM, SW);
        for (let i = 0; i < 2; i++) { const kind = kindOf(s, R), [hb] = SIZE[kind], z = i ? 1.17 : 0.12, y = yb - hb - 0.02, e = i ? -1 : 1, ft = kind === 'electric' ? 0.026 : kind === 'mountain' ? 0.02 : 0.016, o = [0, Math.max(y, y1 - 0.38), z]; bike(c, m, `bike.${i}.`, kind, o, [e, 0, 0], Z, lin(pick(PAINT[kind], R))); for (const [a, h] of HOLD(kind)) { rod('rack.' + i, 'powder', [e * a, yb + 0.004, z + h], [e * a, o[1] + ft * 0.6, z + h], 0.011, kM, { n: N(8, 4) }); box('rack.' + i, 'rubber', e * a - 0.024, e * a + 0.024, o[1] + ft * 0.45, o[1] + ft + 0.012, z + h - 0.024, z + h + 0.024, 0, kM, SJ); box('rack.' + i, 'powder', L === 'slat' ? e * a - 0.035 : Math.min(e * a, Math.sign(e * a) * 0.27) - 0.035, L === 'slat' ? e * a + 0.035 : Math.max(e * a, Math.sign(e * a) * 0.27) + 0.035, yb - 0.006, yb + 0.0005, z + h - 0.05, z + h + 0.05, 0, kM, SJ); } }
      }
      void up; return done(WALL);
    },
  });
  F.family({
    id: 'bikestand', name: 'Bikes on show', kind: 'display', budget: { l0: 9000, l1: 800 },
    slots: Object.assign({ kind: ['road', 'mountain', 'city', 'electric', 'mixed'], look: ['plinth', 'crate', 'turntable', 'tilt'] }, WOODY),
    dims: { w: () => [1.86, 2.0], d: () => [0.7, 0.8], h: (s) => (s.look === 'tilt' ? [1.5, 1.6] : [1.22, 1.32]) },
    rules: () => [], styles: { bikes: { look: ['plinth', 'crate', 'turntable', 'tilt'] } }, palette, details: () => ['bike', 'base', 'rack'],
    build(s, lod, m) {
      const c = ctx(s, lod, m), { hi, N, R, box, rod, lathe, x0, x1, y0, y1, bm, kB, kW, al } = c, L = s.look, kind = kindOf(s, R), kF = lin(pick(PAINT[kind], R)), kM = lin(DARK), zt = L === 'turntable' ? 0.12 : 0.2; let u = X, w = Z, o = [0, 0, zt - 0.0005];
      if (L === 'plinth') { box('base', 'gloss', x0, x1, y0 + 0.06, y1 - 0.06, 0.03, zt, N(0.004, 0), lin(WHITE), JR); box('base.kick', 'powder', x0 + 0.03, x1 - 0.03, y0 + 0.09, y1 - 0.09, 0, 0.0305, 0, kM, SJ); if (hi) box('base.edge', 'gloss', x0 + 0.004, x1 - 0.004, y0 + 0.0575, y0 + 0.0605, zt - 0.05, zt - 0.03, 0, kF, SJ); }
      else if (L === 'crate') { const n = N(5, 1), h = (y1 - y0 - 0.1) / n; for (let i = 0; i < n; i++) box('base.top', s.species, x0, x1, y0 + 0.05 + i * h + (i ? 0.004 : 0), y0 + 0.05 + (i + 1) * h - (i < n - 1 ? 0.004 : 0), zt - 0.022, zt, 0, dim(kW, 0.9 + 0.06 * (i % 3)), al.uv ? al : AL); for (const x of [x0 + 0.02, -0.04, x1 - 0.1]) box('base.leg', bm, x, x + 0.08, y0 + 0.052, y1 - 0.052, 0, zt - 0.0215, 0, kB, al); if (hi) for (const y of [y0 + 0.0325, y1 - 0.053]) box('base.side', s.species, x0 + 0.002, x1 - 0.002, y, y + 0.0205, 0.06, 0.14, 0, kW, AL); }
      else if (L === 'turntable') { lathe('base', 'gloss', [0, 0, 0], Z, [[0, y1 - 0.03], [0.05, y1 - 0.02], [0.056, y1 - 0.06], [zt - 0.02, y1 - 0.06]], N(36, 18), lin(0x2a2b2e)); box('base.deck', 'powder', x0 + 0.02, x1 - 0.02, -0.09, 0.09, zt - 0.0205, zt, N(0.004, 0), lin(0xb8bcc0), JR); }
      else { const a = 0.24; u = [Math.cos(a), 0, Math.sin(a)]; w = [-Math.sin(a), 0, Math.cos(a)]; const zc = 0.3; o = [0.05, 0, zc - 0.0005]; m.as('base.deck', 'gloss', () => K.rbox(m, [0.05 - w[0] * 0.02, 0, zc - w[2] * 0.02], u, 0.9, [0, 1, 0], 0.13, w, 0.02, N(0.009, 0), lin(WHITE)), JT); box('base.foot', 'powder', -0.66, -0.58, -0.1, 0.1, 0, 0.1, 0, kM, SJ); box('base.foot', 'powder', 0.6, 0.68, -0.1, 0.1, 0, 0.406, 0, kM, SJ); box('base.plate', 'powder', -0.72, 0.8, -0.2, 0.2, 0, 0.02, 0, kM, SJ); }
      bike(c, m, 'bike.', kind, o, u, w, kF); const [, r, wb] = SIZE[kind], bx = -wb / 2, P = (a, b, z) => [o[0] + u[0] * a + w[0] * z, o[1] + b, o[2] + u[2] * a + w[2] * z];
      for (const e of [-1, 1]) rod('rack', 'powder', P(bx, e * 0.075, 0.0), P(bx, e * 0.055, r), 0.009, kM, { n: N(7, 4) }); rod('rack', 'powder', P(bx, -0.0555, r), P(bx, 0.0555, r), 0.0085, kM, { n: N(7, 4) });
      if (hi) { const [tx, ty, tz] = { tilt: [0.25, -0.185, 0.02], turntable: [0, -(y1 - 0.075), zt - 0.02] }[L] || [x1 - 0.12, y0 + 0.1, zt]; box('tag', 'paper', tx - 0.08, tx + 0.08, ty, ty + 0.0045, tz - 0.001, tz + 0.1, 0, lin(0xf8f6ee), SJ); }
      return done({ clearance: { front: 0.7, back: 0.5, side: 0.3 } });
    },
  });
  F.family({
    id: 'repairstand', name: 'Bike repair stands', kind: 'equipment', budget: { l0: 11000, l1: 900 },
    slots: { kind: ['road', 'mountain', 'city', 'electric', 'mixed'], look: ['tripod', 'post', 'column', 'hoist'] },
    dims: { w: () => [1.8, 1.92], d: () => [0.78, 0.88], h: (s) => (s.look === 'hoist' ? [2.0, 2.15] : [1.62, 1.72]) },
    rules: () => [], styles: { bikes: { look: ['tripod', 'post', 'column', 'hoist'] } }, palette, details: () => ['bike', 'stand', 'clamp'],
    build(s, lod, m) {
      const c = ctx(s, lod, m), { hi, N, R, box, rod, lathe, y0, y1, H } = c, L = s.look, kind = kindOf(s, R), kM = lin({ tripod: 0x2560a0, post: 0xb0302a, column: 0x8a9094, hoist: 0xe0b030 }[L]), kD = lin(DARK), z = 0.52, o = [0.12, -0.06, z], sx = o[0] - 0.04 - 0.17 - 0.012, sz = z + 0.27 + (kind === 'city' ? 0.44 : 0.5) + 0.06, yp = L === 'hoist' ? y1 - 0.08 : y1 - 0.22, top = L === 'hoist' ? H - 0.03 : sz + 0.12;
      bike(c, m, 'bike.', kind, o, X, Z, lin(pick(PAINT[kind], R)));
      if (L === 'tripod') { for (const [a, b] of [[-0.42, -0.06], [0.76, -0.06], [0.14, 0]]) rod('stand', 'powder', [sx, yp, 0.36], [sx + a, a !== 0.14 ? y0 + 0.06 : y1 - 0.02, 0.0138], 0.0155, kM, { n: N(8, 4) }); for (const [a, b] of [[-0.42, 0], [0.76, 0], [0.14, 1]]) box('stand.pad', 'rubber', sx + a - 0.035, sx + a + 0.035, b ? y1 - 0.055 : y0 + 0.025, b ? y1 - 0.0005 : y0 + 0.095, 0, 0.012, 0, kD, SJ); }
      else if (L === 'post') { box('stand.foot', 'powder', sx - 0.3, sx + 0.38, yp - 0.4, yp + 0.18, 0, 0.022, 0, kD, SJ); if (hi) for (const e of [-1, 1]) for (const q of [-1, 1]) lathe('stand.bolt', 'chrome', [sx + 0.04 + e * 0.29, yp - 0.11 + q * 0.24, 0.0215], Z, [[0, 0.014], [0.01, 0.012]], 6, lin(STEEL)); }
      else if (L === 'column') { lathe('stand.foot', 'iron', [sx + 0.16, yp - 0.1, 0], Z, [[0, 0.3], [0.022, 0.3], [0.03, 0.285]], N(28, 10), kD); if (hi) lathe('stand', 'powder', [sx, yp, 0.9], Z, [[0, 0.034], [0.06, 0.034]], 14, kD); }
      else { for (const e of [-1, 1]) box('stand.foot', 'powder', sx + e * 0.3 - 0.03, sx + e * 0.3 + 0.03, y0 + 0.02, y1 - 0.01, 0, 0.05, 0, kD, SJ); box('stand.foot', 'powder', sx - 0.27, sx + 0.27, yp - 0.03, yp + 0.03, 0.0005, 0.0495, 0, kD, SJ); }
      if (L === 'hoist') { box('stand', 'powder', sx - 0.045, sx + 0.045, yp - 0.03, yp + 0.03, 0.049, top, 0, kM, SJ); box('stand.motor', 'plastic', sx - 0.07, sx + 0.07, yp - 0.075, yp - 0.0295, top - 0.2, top - 0.02, N(0.01, 0), kD, JR); } else rod('stand', 'powder', [sx, yp, L === 'tripod' ? 0.3 : L === 'column' ? 0.014 : 0.02], [sx, yp, top], L === 'column' ? 0.03 : 0.021, kM, { n: N(12, 5) });
      rod('clamp', 'powder', [sx, yp - 0.013, sz], [sx, o[1] + 0.05, sz], 0.0165, kD, { n: N(10, 4) }); for (const e of [-1, 1]) box('clamp', 'rubber', sx + Math.min(e * 0.006, e * 0.036), sx + Math.max(e * 0.006, e * 0.036), o[1] - 0.035, o[1] + 0.055, sz - 0.045, sz + 0.045, N(0.006, 0), kD, JR); if (hi) rod('clamp.lever', 'chrome', [sx + 0.03, o[1] + 0.03, sz + 0.03], [sx + 0.12, o[1] + 0.06, sz + 0.07], 0.006, lin(STEEL), { n: 6 });
      // (a tray of tools on the post)
      const zk = 0.98; if (L !== 'hoist') { box('tray', 'powder', sx - 0.17, sx + 0.17, yp + 0.01, y1 - 0.02, zk, zk + 0.012, 0, kD, SJ); if (hi) { box('tray.lip', 'powder', sx - 0.17, sx + 0.17, y1 - 0.0205, y1 - 0.0125, zk + 0.0005, zk + 0.05, 0, kD, SJ); for (let i = 0; i < 4; i++) rod('tray.tool', 'chrome', [sx - 0.12 + i * 0.07, yp + 0.05, zk + 0.019], [sx - 0.1 + i * 0.07, y1 - 0.05, zk + 0.019], 0.0075, i % 2 ? kM : lin(STEEL), { n: 6 }); } }
      return done({ clearance: { front: 0.7, back: 0.1, side: 0.3 } });
    },
  });
  F.family({
    id: 'fitbike', name: 'Bike fitting stands', kind: 'equipment', budget: { l0: 11000, l1: 900 },
    slots: { look: ['trainer', 'studio'], kind: ['road'] },
    dims: { w: () => [1.86, 2.0], d: () => [0.86, 1.0], h: () => [1.3, 1.45] },
    rules: () => [], styles: { bikes: { look: ['trainer', 'studio'] } }, palette, details: () => ['bike', 'mat', 'trainer'],
    build(s, lod, m) {
      const c = ctx(s, lod, m), { hi, N, R, box, rod, lathe, x0, x1, y0, y1, H } = c, kD = lin(DARK), kC = lin(pick([0x2560a0, 0xc0302a, 0x3a3e44], R)), z = 0.075; box('mat', 'rubber', x0, x1, y0, y1, 0, 0.012, 0, lin(0x3a3c40), SJ);
      if (s.look === 'studio') { box('mat.deck', 'gloss', x0 + 0.06, x1 - 0.06, y0 + 0.08, y1 - 0.08, 0.0115, z - 0.001, N(0.006, 0), lin(WHITE), JR); if (hi) box('mat.edge', 'gloss', x0 + 0.063, x1 - 0.063, y0 + 0.077, y0 + 0.0805, 0.03, 0.05, 0, kC, SJ); } else box('mat.block', 'plastic', 0.38, 0.62, -0.08, 0.08, 0.0115, z + 0.001, 0, kD, SJ);
      bike(c, m, 'bike.', 'road', [0, 0, z], X, Z, kC); const [, r, wb] = SIZE.road, bx = -wb / 2, zf = s.look === 'studio' ? z + 0.012 : 0.0265, wl = K.unit([r + 0.03, 0, zf - z - 0.13]);
      for (const e of [-1, 1]) { rod('trainer', 'powder', [bx, e * 0.07, z + r], [bx - 0.02, e * 0.3, zf + 0.0035], 0.0145, kD, { n: N(8, 4) }); } rod('trainer', 'powder', [bx - 0.02, -0.34, zf], [bx - 0.02, 0.34, zf], 0.015, kD, { n: N(8, 4) }); rod('trainer', 'powder', [bx, -0.0705, z + r], [bx, 0.0705, z + r], 0.009, kD, { n: N(8, 4) }); lathe('trainer.wheel', 'plastic', [bx - r - 0.05, -0.05, z + 0.13], [0, 1, 0], [[0, 0.05], [0.1, 0.05]], N(16, 6), kD); rod('trainer', 'powder', [bx - r - 0.05 + wl[0] * 0.041, 0.0, z + 0.13 + wl[2] * 0.041], [bx - 0.02, 0.0, zf], 0.012, kD, { n: N(8, 4) });
      // (a screen to read it off)
      const xs = x1 - 0.14, ys = y1 - 0.1, zs = s.look === 'studio' ? z - 0.001 : 0.012; rod('screen.post', 'powder', [xs, ys, zs], [xs, ys, H - 0.18], 0.013, kD, { n: N(8, 4) }); lathe('screen.foot', 'powder', [xs, ys, zs - 0.0005], Z, [[0, 0.09], [0.016, 0.09]], N(16, 6), kD); box('screen.case', 'plastic', xs - 0.13, xs + 0.13, ys - 0.03, ys - 0.0125, H - 0.2, H, 0, kD, SJ); box('screen', 'screen', xs - 0.12, xs + 0.12, ys - 0.0325, ys - 0.0295, H - 0.19, H - 0.01, 0, lin(0x3a7a9a), SJ);
      return done({ clearance: { front: 0.6, back: 0.4, side: 0.4 } });
    },
  });
})();
