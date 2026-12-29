// Back office and break room for the furniture catalog (BACK_ROOMS_AUDIT.md). One family, `office`:
// the desk, the task chair, the filing cabinet, the safe, the kitchenette (base and wall cabinets
// with a sink), the microwave, the mini fridge, the coffee brewer, the time clock with its card
// racks, and the notice board. Back toward the wall at +y, front toward -y. Loads after
// js/furnish-kitchen.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish;
  const K = MB.meshkit;
  const { lin, rbox, unit, cross } = K;
  const pick = F.pick;
  const SHARP = F.SHARP;
  const WALL = F.WALL;
  const WALLSHARP = { as: { wall: true, sharp: true } };

  // filing cabinets: drawers, and whether it is the wide lateral kind
  const FILER = { two: { n: 2, lat: false }, three: { n: 3, lat: false }, four: { n: 4, lat: false }, lateral2: { n: 2, lat: true }, lateral3: { n: 3, lat: true } };
  const KK = {
    desk: { w: [1.2, 1.8], d: [0.6, 0.76], h: [0.73, 0.76] },
    taskchair: { w: [0.6, 0.68], d: [0.6, 0.68], h: [0.88, 1.05] },
    filer: {
      w: (s) => (FILER[s.drawers].lat ? [0.76, 0.91] : [0.38, 0.46]), d: (s) => (FILER[s.drawers].lat ? [0.46, 0.51] : [0.62, 0.71]),
      h: (s) => ({ two: [0.7, 0.74], three: [1.0, 1.04], four: [1.31, 1.35], lateral2: [0.7, 0.74], lateral3: [1.0, 1.04] })[s.drawers],
    },
    safe: { w: (s) => (s.safe === 'drop' ? [0.36, 0.5] : [0.45, 0.65]), d: (s) => (s.safe === 'drop' ? [0.36, 0.45] : [0.45, 0.6]), h: (s) => (s.safe === 'drop' ? [0.5, 0.75] : [0.6, 1.0]) },
    kitchenette: { w: [1.2, 2.4], d: [0.6, 0.64], h: [2.1, 2.2] },
    microwave: { w: [0.45, 0.56], d: [0.33, 0.42], h: [0.26, 0.32] },
    minifridge: { w: [0.45, 0.5], d: [0.45, 0.55], h: [0.8, 0.86] },
    coffee: { w: [0.4, 0.55], d: [0.4, 0.5], h: [0.46, 0.6] },
    timeclock: { w: [0.7, 0.9], d: [0.1, 0.14], h: [0.45, 0.6] },
    board: { w: [0.6, 1.2], d: [0.02, 0.035], h: [0.45, 0.9] },
  };
  const dim = (k) => (s) => { const v = KK[s.kind][k]; return typeof v === 'function' ? v(s) : v; };
  const PAPER = [0xf4f2ea, 0xf0e6a8, 0xd8e8f0, 0xf0d0d8, 0xe0f0d0];

  // ---- a bank's own signs --------------------------------------------------------------------------------------------
  // rates: a lit board of what it pays and charges. poster: what it wants to sell you, a picture, two words and a
  // number, in a frame. stand: the same poster on a post and a round foot
  const LOANS = [['HOME LOANS', 6.25, 1.35, 'house'], ['AUTO LOANS', 5.49, 2.4, 'car'], ['SAVE MORE', 4.1, 0.3, 'coins'], ['MOBILE BANKING', 0, 0, 'phone'], ['COLLEGE FUND', 3.75, 0.4, 'cap']];
  F.family({
    id: 'banksign', name: "A bank's signs", kind: 'walldecor', budget: { l0: 6000, l1: 300 },
    slots: { kind: ['rates', 'poster', 'stand'], ad: [0, 1, 2, 3, 4] },
    dims: { w: (s) => ({ rates: [0.95, 1.2], poster: [0.62, 0.72], stand: [0.5, 0.56] }[s.kind]), d: (s) => ({ rates: [0.05, 0.06], poster: [0.024, 0.03], stand: [0.34, 0.38] }[s.kind]), h: (s) => ({ rates: [0.6, 0.68], poster: [0.9, 1.02], stand: [1.45, 1.6] }[s.kind]) },
    rules: () => [], styles: { lobby: { kind: ['rates', 'poster', 'stand'] } },
    palette: (s, r) => ({ seed: Math.floor(r() * 1e9), main: pick([0x1f4f8a, 0x1f6a58, 0x8a2a34, 0x3a3f78, 0x2a6a8a], r), second: pick([0xe8a83a, 0xe87a4a, 0x7ac0d8, 0x9ac870], r) }), details: () => ['sign'],
    build(s, lod, m) {
      const hi = lod === 0, T = F.kitTools(m, hi), { box, lathe, rod } = T, W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2, FW = [0, -1, 0], Z9 = [0, 0, 1], X9 = [1, 0, 0], stand = s.kind === 'stand', on = stand ? undefined : WALLSHARP, kM = lin(s.colors.main), k2 = lin(s.colors.second), white = lin(0xf6f5f0), dk = lin(0x33363c), R = F.rng(s.colors.seed | 0);
      const out = () => ({ probes: [], wall: !stand, mount: stand ? 'floor' : 'wall', clearance: { front: stand ? 0.5 : 0, back: 0, side: 0 } });
      const say = (t, x, z, h, y, k, wide) => F.flatWords(m, 'sign', 'gloss', t, { o: [x, y, z], u: X9, v: Z9, w: FW }, h, k, { mid: true, wide, d: 0.0016 });
      // (a number with its percent sign, which the letters lack: two rings' dots and a stroke)
      const pct = (v, x, z, h, y, k, wide) => { const q = say(v.toFixed(2), x - h * 0.45, z, h, y, k, wide - h * 0.9), a = x - h * 0.45 + q.w / 2 + h * 0.18, e = q.h, d = y - 0.0016, tri = (P) => m.as('sign', 'gloss', () => { for (let i = 1; i + 1 < P.length; i++) m.tri([P[0][0], d, P[0][1]], [P[i][0], d, P[i][1]], [P[i + 1][0], d, P[i + 1][1]], FW, k); }, { solid: false, joint: true, sharp: true }), dot = (cx, cz) => tri(Array.from({ length: 8 }, (_, i) => [cx + e * 0.14 * Math.cos(i * 0.7854), cz + e * 0.17 * Math.sin(i * 0.7854)])); dot(a + e * 0.12, z + e * 0.3); dot(a + e * 0.6, z - e * 0.3); tri([[a + e * 0.06, z - e * 0.48], [a + e * 0.2, z - e * 0.48], [a + e * 0.66, z + e * 0.48], [a + e * 0.52, z + e * 0.48]]); };
      if (s.kind === 'rates') {
        box('sign', 'powder', x0, x1, yf + 0.004, yb, 0, H, hi ? 0.006 : 0, dk, WALL); box('sign', 'screen', x0 + 0.02, x1 - 0.02, yf, yf + 0.012, 0.02, H - 0.02, 0, white, WALLSHARP); if (!hi) return out();
        box('sign', 'screen', x0 + 0.02, x1 - 0.02, yf - 0.002, yf + 0.001, H - 0.13, H - 0.02, 0, kM, WALLSHARP); say('RATES', 0, H - 0.075, 0.055, yf - 0.002, white, W - 0.3);
        const jp = F.JP, add = Math.floor(R() * 5) * (jp ? 0.02 : 0.05), L = [['SAVINGS', 0.45, 0.1], ['1 YEAR', 3.9, 0.25], ['5 YEARS', 4.2, 0.4], ['HOME LOANS', 6.25, 1.35]], st = (H - 0.17) / 4;
        L.forEach(([t, us, ja], i) => { const z = H - 0.14 - (i + 0.5) * st; if (i % 2) box('sign', 'screen', x0 + 0.03, x1 - 0.03, yf - 0.0016, yf + 0.001, z - st / 2, z + st / 2, 0, lin(0xe2e8ee), WALLSHARP); say(t, x0 + W * 0.32, z, 0.042, yf - 0.0018, dk, W * 0.5); pct((jp ? ja : us) + add, x1 - W * 0.2, z, 0.05, yf - 0.0018, kM, W * 0.3); });
        return out();
      }
      // (the sheet in its frame: on the wall, or on its post)
      const z0 = stand ? H - W * 1.42 : 0, y1 = stand ? 0.012 : yb, y0 = stand ? -0.012 : yf, f = 0.018, ys = y0 + 0.004;
      if (stand) { lathe('sign.foot', 'iron', [0, 0, 0], Z9, [[0, D / 2 - 0.004], [0.012, D / 2], [0.02, D / 2 - 0.01], [0.026, 0.03]], hi ? 28 : 8, dk); rod('sign.post', 'aluminum', [0, 0, 0.02], [0, 0, z0 + 0.01], 0.014, lin(0xc8ccd0), { n: hi ? 12 : 5 }); }
      box('sign', 'aluminum', x0, x1, y0, y1, z0, H, 0, lin(0x9a9ea4), on || SHARP); box('sign', 'paper', x0 + f, x1 - f, y0 - 0.0014, ys, z0 + f, H - f, 0, white, on || SHARP);
      if (!hi) { box('sign', 'paper', x0 + f, x1 - f, y0 - 0.004, ys, z0 + (H - z0) * 0.42, H - f, 0, kM, on || SHARP); return out(); }
      const y = y0 - 0.0014, hS = H - z0, zp = z0 + hS * 0.4, B = (a, b, c, d, k, l = 1) => m.as('sign', 'paper', () => { const e = y - 0.0016 * l; m.quad([a, e, c], [b, e, c], [b, e, d], [a, e, d], FW, k); }, { solid: false, joint: true, sharp: true }), disc = (x, z, r, l, k, q = 22) => lathe('sign', 'paper', [x, y + 0.0004, z], FW, [[0, r], [0.0004 + 0.0016 * l, r]], q, k), poly = (P, l, k) => m.as('sign', 'paper', () => { const Q = P.map(([a, b]) => [a, y - 0.0016 * l, b]); for (let i = 1; i + 1 < Q.length; i++) m.tri(Q[0], Q[i], Q[i + 1], FW, k); }, { solid: false, joint: true, sharp: true });
      const [t, us, ja, art] = LOANS[s.ad], w = W - 2 * f, u = w / 2, zc = (zp + H - f) / 2, r = Math.min(u, (H - f - zp) / 2), k3 = kM.map((v) => v * 0.55);
      B(x0 + f, x1 - f, zp, H - f, kM); disc(-u * 0.25, zc + r * 0.1, r * 0.78, 2, k2, 30); B(x0 + f, x1 - f, zp, zp + r * 0.3, k3, 3);
      if (art === 'house') { const b = zp + r * 0.3; B(-0.5 * r, 0.5 * r, b, b + 0.75 * r, white, 4); poly([[-0.66 * r, b + 0.74 * r], [0.66 * r, b + 0.74 * r], [0, b + 1.25 * r]], 5, k3); B(-0.12 * r, 0.12 * r, b, b + 0.42 * r, kM, 5); for (const g of [-1, 1]) B(g * 0.33 * r - 0.1 * r, g * 0.33 * r + 0.1 * r, b + 0.3 * r, b + 0.52 * r, k2, 5); }
      else if (art === 'car') { const b = zp + r * 0.2; B(-0.75 * r, 0.75 * r, b + 0.12 * r, b + 0.42 * r, white, 4); poly([[-0.48 * r, b + 0.41 * r], [0.5 * r, b + 0.41 * r], [0.28 * r, b + 0.74 * r], [-0.3 * r, b + 0.74 * r]], 4, white); poly([[-0.36 * r, b + 0.43 * r], [-0.03 * r, b + 0.43 * r], [-0.03 * r, b + 0.67 * r], [-0.24 * r, b + 0.67 * r]], 5, k3); poly([[0.03 * r, b + 0.43 * r], [0.38 * r, b + 0.43 * r], [0.24 * r, b + 0.67 * r], [0.03 * r, b + 0.67 * r]], 5, k3); for (const g of [-1, 1]) { disc(g * 0.42 * r, b + 0.13 * r, 0.16 * r, 6, dk); disc(g * 0.42 * r, b + 0.13 * r, 0.07 * r, 7, white, 14); } }
      else if (art === 'coins') { for (let i = 0; i < 4; i++) for (let j = 0; j <= i; j++) { const a = -0.62 * r + i * 0.42 * r, z = zp + r * 0.3 + j * 0.15 * r; B(a - 0.17 * r, a + 0.17 * r, z, z + 0.13 * r, white, 4); B(a - 0.17 * r, a + 0.17 * r, z + 0.05 * r, z + 0.075 * r, kM, 5); } poly([[0.5 * r, zp + 0.98 * r], [0.82 * r, zp + 0.98 * r], [0.66 * r, zp + 1.3 * r]], 5, white); }
      else if (art === 'phone') { const b = zp + r * 0.14; B(-0.36 * r, 0.36 * r, b, b + 1.35 * r, dk, 4); B(-0.31 * r, 0.31 * r, b + 0.1 * r, b + 1.27 * r, white, 5); B(-0.31 * r, 0.31 * r, b + 0.95 * r, b + 1.27 * r, kM, 6); for (let i = 0; i < 4; i++) { B(-0.24 * r, 0.02 * r + 0.05 * r * (i % 3), b + (0.2 + i * 0.18) * r, b + (0.25 + i * 0.18) * r, lin(0x8a929c), 6); B(0.16 * r, 0.25 * r, b + (0.2 + i * 0.18) * r, b + (0.25 + i * 0.18) * r, k2, 6); } }
      else { const b = zp + r * 0.75; poly([[-0.72 * r, b], [0, b - 0.3 * r], [0.72 * r, b], [0, b + 0.3 * r]], 5, white); B(-0.34 * r, 0.34 * r, b - 0.42 * r, b - 0.1 * r, white.map((v) => v * 0.7), 4); B(0.5 * r, 0.54 * r, b - 0.42 * r, b - 0.02 * r, white, 6); disc(0.52 * r, b - 0.45 * r, 0.06 * r, 6, white, 12); }
      say(t, 0, z0 + hS * 0.32, hS * 0.07, y, kM, w - 0.06); if (us) pct(F.JP ? ja : us, 0, z0 + hS * 0.2, hS * 0.1, y, dk, w - 0.1); else for (let i = 0; i < 2; i++) B(-w * 0.32, w * (0.32 - i * 0.12), z0 + hS * (0.22 - i * 0.04), z0 + hS * (0.232 - i * 0.04), lin(0x8a929c));
      B(-w * 0.36, w * 0.36, z0 + hS * 0.08, z0 + hS * 0.086, k2); B(-w * 0.3, w * 0.26, z0 + hS * 0.055, z0 + hS * 0.062, lin(0xa8aeb4));
      return out();
    },
  });

  // ---- what a meeting leaves on its table: at each place along the two long sides a pad, a laptop, a chart or
  // nothing, a mug or a bottle by it; in the middle the speakerphone (call), a jug and glasses (water) or a roll of
  // plans spread out (plans). Stands on a table, w along it
  F.family({
    id: 'meetset', name: 'Meeting table things', kind: 'dressing', budget: { l0: 12000, l1: 500 },
    slots: { mid: ['call', 'water', 'plans'], places: ['two', 'three'] },
    dims: { w: (s) => (s.places === 'three' ? [1.8, 2.3] : [1.4, 1.7]), d: () => [0.7, 0.8], h: () => [0.24, 0.26] },
    rules: () => [], styles: { office: { mid: ['call', 'water', 'plans'] } }, palette: (s, r) => ({ seed: Math.floor(r() * 1e9) }), details: () => ['place', 'middle'],
    build(s, lod, m) {
      const hi = lod === 0, T = F.kitTools(m, hi), { box, lathe, rod } = T, W = s.w, D = s.d, n = s.places === 'three' ? 3 : 2, kInk = lin(0x5a606c), kDk = lin(0x34363c), white = lin(0xf6f4ee), X9 = [1, 0, 0], Z9 = [0, 0, 1];
      let R = F.rng(s.colors.seed | 0);
      const mug = (x, y) => { const k = lin(pick([0xf2f0ea, 0x2a4a8a, 0xc83a32, 0x4a4c52, 0x3a7a6a], R)); lathe('place.mug', 'china', [x, y, 0], Z9, [[0, 0.034], [0.004, 0.038], [0.092, 0.04], [0.095, 0.0385], [0.092, 0.036], [0.01, 0.034]], hi ? 18 : 6, k); if (hi) lathe('place.coffee', 'gloss', [x, y, 0.0095], Z9, [[0, 0.0335], [0.062, 0.0352]], 16, lin(0x4a2e1c)); };
      const bottle = (x, y) => { lathe('place.bottle', 'glass', [x, y, 0], Z9, [[0, 0.028], [0.006, 0.032], [0.13, 0.032], [0.165, 0.014], [0.19, 0.013]], hi ? 16 : 6, lin(0xd8ecf4)); lathe('place.cap', 'plastic', [x, y, 0.1895], Z9, [[0, 0.0145], [0.018, 0.0145]], hi ? 14 : 6, lin(0x2a6ab0)); if (hi) lathe('place.label', 'paper', [x, y, 0.06], Z9, [[0, 0.0328], [0.045, 0.0328]], 16, lin(pick([0x2a6ab0, 0x3a9a6a, 0xe8e6e0], R)), { caps: [false, false], as: { solid: false } }); };
      // (a place's own frame: g its side, a across it to the right, b from the table's edge to the middle)
      for (const g of [-1, 1]) for (let i = 0; i < n; i++) {
        const cx = -W / 2 + ((i + 0.5) * W) / n, P = (a, b) => [cx + g * -a, g * (D / 2 - b)], B = (nm, mt, a0, a1, b0, b1, z0, z1, k, r = 0) => { const p = P(a0, b0), q = P(a1, b1); box(nm, mt, Math.min(p[0], q[0]), Math.max(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[1], q[1]), z0, z1, hi ? r : 0, k, r ? undefined : SHARP); };
        // (its own dice, the same near and far; the middle place keeps its laptop off what stands in the middle)
        const R0 = F.rng((s.colors.seed ^ ((i * 2 + (g > 0 ? 1 : 0) + 1) * 40503)) | 0), t0 = R0(), a = -0.06 + 0.04 * R0(), d0 = R0(), d1 = R0(), d2 = R0(), t = Math.abs(cx) < 0.3 && t0 >= 0.36 && t0 < 0.66 ? 0.2 : t0; R = F.rng(Math.floor(R0() * 1e9));
        if (t < 0.36) { const k = pick([0xf2e6a0, 0xf4f2ec, 0xcfe0ee], R); B('place.pad', 'paper', a - 0.105, a + 0.105, 0.03, 0.262, 0, 0.012, lin(k), 0.001); if (hi) { B('place.pad', 'paper', a - 0.105, a + 0.105, 0.242, 0.2615, 0.0115, 0.0135, lin(0x8a3a34)); for (let j = 0; j < 6; j++) B('place.pad', 'paper', a - 0.085, a + 0.02 + 0.02 * ((j * 3) % 4), 0.215 - j * 0.022, 0.219 - j * 0.022, 0.0115, 0.0136, kInk); const p = P(a + 0.06, 0.05), q = P(a + 0.1, 0.18); rod('place.pen', 'plastic', [p[0], p[1], 0.0158], [q[0], q[1], 0.0158], 0.0042, lin(pick([0x24408a, 0x2a2c30, 0xa82a2a], R)), { n: 8 }); } }
        else if (t < 0.66) { // (a laptop, open to its place)
          const k = lin(pick([0xb8bcc0, 0x3a3d42, 0xc8c4bc], R)), lean = 0.32, h = P(a, 0.25), v = [0, -g * Math.sin(lean), Math.cos(lean)], w = [0, g * Math.cos(lean), Math.sin(lean)], S = (nm, mt, x0, x1, z0, z1, c0, c1, kk) => m.as(nm, mt, () => rbox(m, [0, 1, 2].map((q) => [h[0], h[1], 0.013][q] + X9[q] * -g * (x0 + x1) / 2 + v[q] * (z0 + z1) / 2 + w[q] * (c0 + c1) / 2), X9, (x1 - x0) / 2, w, (c1 - c0) / 2, v, (z1 - z0) / 2, 0, kk), { joint: true, sharp: true });
          B('place.laptop', 'aluminum', a - 0.16, a + 0.16, 0.03, 0.25, 0, 0.016, k, 0.003); S('place.laptop', 'aluminum', -0.16, 0.16, 0, 0.21, -0.004, 0.004, k);
          if (hi) { B('place.keys', 'plastic', a - 0.14, a + 0.14, 0.11, 0.225, 0.014, 0.0178, lin(0x2a2c30)); S('place.screen', 'screen', -0.15, 0.15, 0.012, 0.2, 0.0025, 0.0056, lin(pick([0x3a5a7a, 0x3a6a66, 0x5a4a72], R))); S('place.view', 'screen', -0.13, 0.05, 0.03, 0.185, 0.0045, 0.0076, lin(0xe8ecf0)); for (let j = 0; j < 5; j++) S('place.view', 'screen', -0.12, -0.03 + 0.012 * ((j * 3) % 5), 0.05 + j * 0.025, 0.055 + j * 0.025, 0.007, 0.0096, lin(0x7a8698)); S('place.view', 'screen', 0.065, 0.13, 0.03, 0.185, 0.0045, 0.0076, lin(0x24384e)); } }
        else if (t < 0.88) { // (a handout: a chart on the top sheet)
          B('place.sheet', 'paper', a - 0.105, a + 0.105, 0.02, 0.27, 0, 0.0065, white); if (hi) { const kc = pick([0x2a6ab0, 0x3a8a5a, 0xc8602a], R); B('place.sheet', 'paper', a - 0.085, a + 0.04, 0.248, 0.258, 0.006, 0.0082, lin(kc)); for (let j = 0; j < 5; j++) B('place.sheet', 'paper', a - 0.08 + j * 0.033, a - 0.057 + j * 0.033, 0.14, 0.152 + 0.016 * (1 + ((j * 3 + i) % 5)), 0.006, 0.0082, lin(j % 2 ? kc : 0xe0a040)); for (let j = 0; j < 5; j++) B('place.sheet', 'paper', a - 0.085, a + 0.05 + 0.012 * ((j * 2) % 3), 0.125 - j * 0.02, 0.129 - j * 0.02, 0.006, 0.0082, kInk); } }
        if (d0 < 0.62) { const p = P(0.19, 0.12 + 0.05 * d1); (d2 < 0.6 ? mug : bottle)(p[0], p[1]); }
      }
      const nm = 'middle';
      if (s.mid === 'call') { lathe(nm, 'plastic', [0, 0, 0], Z9, [[0, 0.085], [0.012, 0.09], [0.03, 0.07], [0.042, 0.05], [0.046, 0.03]], hi ? 28 : 8, kDk); if (hi) { box(nm + '.keys', 'screen', -0.018, 0.018, -0.016, 0.016, 0.045, 0.0485, 0, lin(0x9ab8c8), SHARP); for (let i = 0; i < 3; i++) { const t = i * 2.094 + 0.5; lathe(nm + '.lamp', 'lamp', [0.062 * Math.cos(t), 0.062 * Math.sin(t), 0.033], Z9, [[0, 0.006], [0.004, 0.004]], 8, lin(0x5ad07a)); } } rod(nm + '.cable', 'rubber', [0.085, 0, 0.0045], [W / 2 - 0.24, 0.012, 0.0045], 0.004, kDk, { n: hi ? 6 : 3 }); }
      else if (s.mid === 'water') { box(nm, 'plastic', -0.16, 0.16, -0.075, 0.075, 0, 0.012, hi ? 0.004 : 0, lin(0x4a4e56)); lathe(nm + '.jug', 'glass', [-0.08, 0, 0.0115], Z9, [[0, 0.045], [0.006, 0.05], [0.13, 0.044], [0.19, 0.05]], hi ? 22 : 8, lin(0xdcecf2), { as: { solid: false } }); if (hi) { lathe(nm + '.water', 'gloss', [-0.08, 0, 0.0108], Z9, [[0, 0.0445], [0.1, 0.0415]], 20, lin(0xb8d8e4)); for (const [x, y] of [[0.03, -0.034], [0.03, 0.036], [0.105, 0]]) lathe(nm + '.glass', 'glass', [x, y, 0.0115], Z9, [[0, 0.026], [0.005, 0.029], [0.09, 0.031]], 14, lin(0xe4f0f4), { as: { solid: false } }); } }
      else { // (a floor plan spread out, its corners held down)
        const a = Math.min(0.34, n === 2 ? 0.2 : 0.34), b = 0.085; box(nm, 'paper', -a, a, -b, b, 0, 0.004, 0, lin(0xe8eef4), SHARP); if (hi) { const kB = lin(0x2a5a9a), L = (x0, x1, y0, y1) => box(nm + '.plan', 'paper', x0, x1, y0, y1, 0.003, 0.0062, 0, kB, SHARP), q = 0.0022; for (const y of [-b + 0.015, b - 0.017]) for (const h of [-1, 1]) L(h < 0 ? -a + 0.02 : 0, h < 0 ? 0 : a - 0.02, y, y + q); for (const x of [-a + 0.02, -a * 0.4, a * 0.15, a * 0.6, a - 0.022]) L(x, x + q, -b + 0.0172, b - 0.017); L(-a * 0.4 + q, a * 0.15, 0.004, 0.004 + q); L(a * 0.15 + q, a * 0.6, -0.02, -0.02 + q); for (const h of [-1, 1]) lathe(nm + '.weight', 'chrome', [h * (a - 0.03), h * 0.045, 0.0035], Z9, [[0, 0.018], [0.016, 0.018], [0.019, 0.015]], 14, lin(0xc8ccd0)); }
      }
      return { probes: [], mount: 'surface', clearance: { front: 0, back: 0, side: 0 } };
    },
  });

  // a desk's computer: by whose desk it is (its own stock, else its seed). Two screens need the width
  const rigOf = (s) => { const v = (((s.colors.stock != null ? s.colors.stock : s.colors.seed) >>> 3) * 2654435761 >>> 0) % 100; return v < 22 && s.w >= 1.35 && s.pedestals !== 'two' ? 'two' : v < 40 ? 'wide' : v < 58 ? 'laptop' : 'one'; };
  F.family({
    id: 'office', name: 'Back office', kind: 'equipment',
    budget: (s) => ({
      l0: { desk: 9000, taskchair: 9000, filer: 4000, safe: 4000, kitchenette: 12000, microwave: 2500, minifridge: 2800, coffee: 4000, timeclock: 9000, board: 5400 }[s.kind],
      l1: { desk: 700, taskchair: 500, filer: 300, safe: 300, kitchenette: 900, microwave: 200, minifridge: 200, coffee: 400, timeclock: 300, board: 200 }[s.kind],
    }),
    slots: {
      kind: Object.keys(KK),
      desk: ['steel', 'laminate'],
      pedestals: ['one', 'two'],
      gear: ['none', 'monitor', 'papers'],
      arms: ['arms', 'none'],
      drawers: Object.keys(FILER),
      safe: ['dial', 'drop'],
      clock: ['digital', 'dial'],
      board: ['cork', 'white'],
    },
    dims: { w: dim('w'), d: dim('d'), h: dim('h') },
    rules(s) {
      const out = [], def = (k) => s[k] !== undefined && s.kind !== undefined;
      const only = (slot, kind, first, what) => { if (def(slot) && s.kind !== kind && s[slot] !== first) out.push(`only ${what} (${first} as a placeholder)`); };
      only('desk', 'desk', 'steel', 'a desk is steel or laminate');
      only('pedestals', 'desk', 'one', 'a desk has pedestals');
      only('gear', 'desk', 'none', 'a desk carries gear');
      only('arms', 'taskchair', 'arms', 'a task chair has arms');
      only('drawers', 'filer', 'two', 'a filing cabinet has drawers');
      only('safe', 'safe', 'dial', 'a safe is a dial or a drop safe');
      only('clock', 'timeclock', 'digital', 'a time clock has a face');
      only('board', 'board', 'cork', 'a notice board is cork or white');
      return out;
    },
    styles: {
      office: { kind: ['desk', 'taskchair', 'filer', 'safe', 'board', 'kitchenette', 'microwave', 'minifridge', 'coffee'] },
      store: { kind: ['desk', 'taskchair', 'safe', 'filer', 'timeclock', 'board', 'microwave', 'minifridge'], desk: ['steel'], gear: ['monitor', 'papers', 'none'] },
      breakroom: { kind: ['kitchenette', 'microwave', 'minifridge', 'coffee', 'board', 'timeclock'] },
      konbini: { kind: ['desk', 'taskchair', 'safe', 'timeclock', 'board', 'filer', 'microwave'], desk: ['steel'], gear: ['monitor', 'none'], safe: ['drop', 'dial'] },
    },
    palette(s, r) {
      return {
        body: pick([0x8a8e90, 0xc8c2b0, 0x2e3032, 0xe6e4dc, 0x6a7a72], r),
        top: pick([0x9a9690, 0xc8b89a, 0x6b4428, 0xd2b48a, 0x3a3a3c], r),
        cover: pick([0x2a2c30, 0x2a3550, 0x6a6c70, 0x5a2a2a, 0x2f5a3a], r),
        safe: pick([0x4a4d50, 0x6a6e70, 0xb8b0a0, 0x3a4460], r),
        cab: pick([0xe8e4da, 0xb89a6e, 0x6a7a8a, 0xf2f0ea, 0x5a4232], r),
        appliance: pick([0xf0f0ec, 0x36383c, 0xc8ccd0], r),
        seed: Math.floor(r() * 1e9),
      };
    },
    details(s) {
      return ({
        desk: ['top', 'pedestal', 'drawer', 'drawer.0.pull', 'modesty', s.gear === 'monitor' && 'monitor', s.gear === 'monitor' && 'keyboard', s.gear === 'papers' && 'papers'],
        taskchair: ['base', 'leg', 'caster', 'column', 'seat', 'back', s.arms === 'arms' && 'arm'],
        filer: ['body', 'drawer', 'drawer.0.pull', 'drawer.0.label', 'lock'],
        safe: ['body', 'door', s.safe === 'dial' ? 'dial' : 'keypad', 'handle', s.safe === 'dial' ? 'hinge' : 'hopper'],
        kitchenette: ['kick', 'base', 'door', 'door.0.pull', 'counter', 'sink', 'faucet', 'upper', 'upper.door'],
        microwave: ['body', 'door', 'door.window', 'panel', 'foot'],
        minifridge: ['body', 'door', 'door.handle', 'grille', 'foot'],
        coffee: ['base', 'tower', 'head', 'basket', 'warmer', 'pot'],
        timeclock: ['clock', 'clock.slot', 'rack', 'rack.pocket', 'card'],
        board: ['frame', 'panel', s.board === 'cork' ? 'sheet' : 'tray', s.board === 'cork' ? 'pin' : 'marker'],
      })[s.kind];
    },
    build: (s, lod, m) => buildOffice(s, lod, m),
  });

  function buildOffice(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod, knob, corners, kDark, kRub } = T, R = F.rng(s.colors.seed | 0);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kS = lin(F.STEEL), kC = lin(F.CHROME), kBody = lin(s.colors.body), kTop = lin(s.colors.top), kWhite = lin(0xf2f0ea);
    const probes = [];
    // an oriented rounded box (a chair leg): centre c, axes e1..e3 (unit), half sizes h1..h3
    const obox = (name, mat, c, e1, h1, e2, h2, e3, h3, r, k, o = {}) => m.as(name, mat, () => rbox(m, c, e1, h1, e2, h2, e3, h3, hi ? r : 0, k), Object.assign({ joint: true }, o));
    // a small pull: a bar on two posts standing off the face at y (the face's y), centred (x, z)
    const pull = (name, x, y, z, w, mat = 'chrome', k = kC) => T.barPull(name, [x - w / 2, y - 0.024, z], [x + w / 2, y - 0.024, z], [0, 0.026, 0], 0.0055, 0.004, k, mat);
    let meta = { mount: 'floor', clearance: { front: 0.6, back: 0, side: 0 } };
    switch (s.kind) {
      case 'desk': {
        // the top on a pedestal (or two) and an end panel, a modesty panel behind the knees, a
        // pencil drawer under the top; a monitor and keyboard, or papers, on the top
        const steel = s.desk === 'steel', zt = H - 0.03, nP = s.pedestals === 'two' && W >= 1.45 ? 2 : 1, pw = 0.4;
        const bodyMat = steel ? 'powder' : 'maple', kB = steel ? kBody : kTop, topMat = steel ? 'gloss' : 'maple';
        box('top', topMat, x0, x1, yf, yb, zt, H, N(0.004, 0), steel ? lin(0x9a9690) : kTop);
        if (steel) box('top.band', 'aluminum', x0 + 0.003, x1 - 0.003, yf - 0.004, yf, zt + 0.004, H - 0.004, 0, kS, SHARP);
        const peds = nP === 2 ? [[x0 + 0.01, x0 + 0.01 + pw], [x1 - 0.01 - pw, x1 - 0.01]] : [[x1 - 0.01 - pw, x1 - 0.01]];
        let id = 0;
        peds.forEach(([a, b], j) => {
          box('pedestal.' + j, bodyMat, a, b, yf + 0.03, yb - 0.01, 0.07, zt, N(0.004, 0), kB);
          box('pedestal.' + j + '.kick', bodyMat, a + 0.02, b - 0.02, yf + 0.07, yb - 0.03, 0, 0.07, N(0.003, 0), kDark);
          // a box drawer, a box drawer, a file drawer
          const zs = [[zt - 0.17, zt - 0.015], [zt - 0.33, zt - 0.185], [0.085, zt - 0.345]];
          for (const [c, d] of zs) {
            if (!hi) break;
            box('drawer.' + id, bodyMat, a + 0.008, b - 0.008, yf + 0.012, yf + 0.03, c, d, N(0.003, 0), kB);
            pull('drawer.' + id + '.pull', (a + b) / 2, yf + 0.012, d - 0.04, 0.12, steel ? 'chrome' : 'aluminum', kC);
            id++;
          }
        });
        // the other end: a panel to the floor (when one pedestal)
        if (nP === 1) box('end', bodyMat, x0 + 0.01, x0 + 0.035, yf + 0.03, yb - 0.01, 0, zt, N(0.004, 0), kB);
        const ka = nP === 1 ? x0 + 0.035 : peds[0][1], kb = peds[peds.length - 1][0];
        box('modesty', bodyMat, ka, kb, yb - 0.08, yb - 0.06, 0.25, zt, N(0.003, 0), kB);
        // the pencil drawer, across the knee space
        box('drawer.' + id, bodyMat, ka + 0.01, kb - 0.01, yf + 0.03, yf + 0.06, zt - 0.075, zt, N(0.003, 0), kB);
        if (hi) pull('drawer.' + id + '.pull', (ka + kb) / 2, yf + 0.03, zt - 0.04, 0.16, steel ? 'chrome' : 'aluminum', kC);
        // (small things as they are up close: a sheet with its lines, a leaf, a print on a flat top)
        const flat = (n, mt, a, b, c, d, z, k, t = 0.0015) => box(n, mt, a, b, c, d, z - 0.001, z + t, 0, k, SHARP), lines = (n, a, b, c, d, z, q, k = lin(0x8a8e98)) => { for (let i = 0; i < q; i++) { const y = d - 0.03 - (i / q) * (d - c - 0.05); box(n, 'paper', a + 0.02, b - 0.02 - (i % 3 === 2 ? (b - a) * 0.3 : 0), y - 0.0016, y + 0.0016, z - 0.0006, z + 0.0026, 0, k, SHARP); } };
        if (s.gear === 'monitor') {
          // the computer, each desk its own (colors.stock, else its seed): one screen, two, a wide one, a laptop; a
          // different job open on each; the tower under the desk, a phone, a pad to write on
          const id9 = (s.colors.stock != null ? s.colors.stock : s.colors.seed) | 0, RG = F.rng(id9 ^ 0x3c1d), rig = rigOf(s), mx = x1 - 0.45, my = yb - 0.2, pale = RG() < 0.3, kM = pale ? lin(0xc8ccd0) : kDark, kK = lin(pale ? 0xe4e6e8 : 0x4a4a4e), kGy = lin(0xb8bcc2);
          // (what is on a screen half wide hw, from z0 to z1 at y: on(a, b, c, d) in shares of it)
          const view = (cx, sy, z0, z1, hw, job, fr) => {
            const on = (a, b, c, d, k, t = 0.003) => (fr || ((n, mt, a9, b9, t9, c9, d9, k9) => box(n, mt, a9, b9, sy - t9, sy + 0.0005, c9, d9, 0, k9, SHARP)))('monitor.view', 'screen', cx + a * hw, cx + b * hw, t, z0 + c * (z1 - z0), z0 + d * (z1 - z0), lin(k)), bar = pick([0x2a5a9a, 0x2f7d5a, 0x8a3a5a, 0x4a4a8a], RG);
            if (job === 0) { on(-0.92, 0.36, 0.07, 0.95, 0xe8ecf0); on(-0.92, 0.36, 0.88, 0.95, bar, 0.0055); for (let i = 0; i < 8; i++) on(-0.86, 0.08 + ((i * 37) % 5) * 0.045, 0.14 + i * 0.085, 0.162 + i * 0.085, 0x7a8698, 0.0055); on(0.44, 0.92, 0.07, 0.95, 0x24384e); for (let i = 0; i < 5; i++) on(0.5, 0.87, 0.14 + i * 0.15, 0.23 + i * 0.15, i === 3 ? 0x5a9ad0 : 0x3e5670, 0.0055); }
            else if (job === 1) { on(-0.95, 0.95, 0.05, 0.96, 0xf0f3f2); on(-0.95, 0.95, 0.87, 0.96, 0x2f7d5a, 0.0055); on(-0.95, 0.95, 0.79, 0.85, 0xc4d4cc, 0.0055); for (let i = 1; i < 5; i++) on(-0.95 + i * 0.38 - 0.006, -0.95 + i * 0.38 + 0.006, 0.05, 0.785, 0xb4bcc0, 0.0055); for (let r = 0; r < 7; r++) for (let q = 0; q < 5; q++) if ((r * 5 + q * 3 + (id9 & 7)) % 4) on(-0.91 + q * 0.38, -0.91 + q * 0.38 + 0.12 + 0.05 * ((r + q) % 3), 0.1 + r * 0.1, 0.125 + r * 0.1, (r + q) % 6 ? 0x5a666e : 0xb8402e, 0.0055); }
            else if (job === 2) { on(-0.95, 0.95, 0.05, 0.96, 0xf4f4f0); on(-0.9, 0.9, 0.86, 0.92, bar, 0.0055); on(-0.88, 0.1, 0.14, 0.155, 0x6a7078, 0.0055); for (let i = 0; i < 6; i++) on(-0.84 + i * 0.155, -0.74 + i * 0.155, 0.155, 0.3 + 0.45 * ((((id9 >> i) & 3) + i) / 9), i % 2 ? bar : 0xe0a040, 0.0055); for (let i = 0; i < 6; i++) on(0.24, 0.6 + 0.08 * ((i * 2) % 4), 0.2 + i * 0.1, 0.23 + i * 0.1, 0x8a929a, 0.0055); }
            else { on(-0.95, -0.36, 0.05, 0.95, 0x2c3440); on(-0.32, 0.95, 0.05, 0.95, 0xf0f2f4); for (let i = 0; i < 6; i++) { on(-0.88, -0.52 + 0.05 * (i % 3), 0.16 + i * 0.125, 0.19 + i * 0.125, i === 4 ? 0xf0f2f4 : 0x7a8898, 0.0055); on(-0.26, 0.3 + 0.12 * ((i * 2 + id9) % 4 & 3), 0.16 + i * 0.125, 0.19 + i * 0.125, 0x5a6470, 0.0055); on(0.74, 0.88, 0.16 + i * 0.125, 0.19 + i * 0.125, i % 3 ? 0xb0b8c0 : bar, 0.0055); } }
          };
          const screen = (cx, hw, z1, job) => {
            box('monitor.base', 'plastic', cx - 0.11, cx + 0.11, my - 0.09, my + 0.09, H, H + 0.015, N(0.006, 0), kM);
            box('monitor.neck', 'plastic', cx - 0.03, cx + 0.03, my + 0.02, my + 0.05, H + 0.015, H + 0.22, N(0.006, 0), kM);
            box('monitor', 'plastic', cx - hw, cx + hw, my - 0.03, my + 0.02, H + 0.12, H + z1, N(0.006, 0), kDark);
            if (!hi) return; const z = H + 0.138, y = my - 0.0335; box('monitor.screen', 'screen', cx - hw + 0.013, cx + hw - 0.013, y, my - 0.0295, z, H + z1 - 0.013, 0, lin([0x3a5a7a, 0x3a6a66, 0x5a4a72, 0x2c3a52][job]), SHARP); view(cx, y, z, H + z1 - 0.013, hw - 0.013, job);
            box('monitor.lamp', 'lamp', cx + hw - 0.035, cx + hw - 0.027, my - 0.033, my - 0.0295, H + 0.127, H + 0.131, 0, lin(0x6ae08a), SHARP); for (const [q, w] of [[0.2, 0.1], [0.26, 0.13], [0.32, 0.1]]) box('monitor.vent', 'plastic', cx - w, cx + w, my + 0.0195, my + 0.0235, H + q, H + q + 0.006, 0, lin(0x3a3a3c), SHARP);
          };
          const job = Math.floor(RG() * 4);
          if (rig === 'laptop') {
            // (open at a slant: its lid leans back from the hinge, the screen on it)
            const kL = lin(pick([0xb8bcc0, 0x3a3d42, 0xc8c4bc], RG)), yh = yf + 0.36, lean = 0.3, u = [1, 0, 0], v = [0, Math.sin(lean), Math.cos(lean)], w = [0, -Math.cos(lean), Math.sin(lean)], P = (a, b, c) => [mx + a, yh + v[1] * b + w[1] * c, H + 0.014 + v[2] * b + w[2] * c];
            const slab = (n, mt, a, b, c0, c1, d0, d1, k, r = 0) => m.as(n, mt, () => K.rbox(m, P((a + b) / 2, (d0 + d1) / 2, (c0 + c1) / 2), u, (b - a) / 2, w, (c1 - c0) / 2, v, (d1 - d0) / 2, r, k), { joint: true, sharp: !r });
            box('keyboard', 'aluminum', mx - 0.17, mx + 0.17, yf + 0.13, yh, H, H + 0.017, N(0.004, 0), kL); slab('monitor', 'aluminum', -0.17, 0.17, -0.004, 0.004, 0, 0.225, kL, N(0.002, 0));
            if (hi) { slab('monitor.screen', 'screen', -0.16, 0.16, 0.0035, 0.0055, 0.014, 0.215, lin([0x3a5a7a, 0x3a6a66, 0x5a4a72, 0x2c3a52][job])); view(0, 0, 0.014, 0.215, 0.16, job, (n, mt, a, b, t9, c, d, k) => slab(n, mt, a, b, 0.0045, 0.0055 + t9 * 0.65, c, d, k));
              for (let r = 0; r < 4; r++) for (let i = 0; i < 11; i++) box('keyboard.keys', 'plastic', mx - 0.148 + i * 0.027, mx - 0.125 + i * 0.027, yh - 0.036 - r * 0.027 - 0.022, yh - 0.036 - r * 0.027, H + 0.0165, H + 0.0195, 0, lin(0x2a2c30), SHARP); box('keyboard.pad', 'plastic', mx - 0.045, mx + 0.045, yf + 0.14, yf + 0.198, H + 0.0145, H + 0.0182, 0, kL.map((q) => q * 0.8), SHARP); }
          } else {
            const two = rig === 'two', wide = rig === 'wide'; screen(two ? mx + 0.02 : mx, two ? 0.23 : wide ? 0.355 : 0.27, two ? 0.43 : wide ? 0.47 : 0.46, job); if (two) screen(mx - 0.45, 0.23, 0.43, (job + 1 + (id9 & 1)) % 4);
            box('keyboard', 'plastic', mx - 0.22, mx + 0.22, yf + 0.12, yf + 0.27, H, H + 0.025, N(0.006, 0), kM);
            if (hi) for (let r = 0; r < 4; r++) { const q = r ? 12 : 5, w = 0.4 / q; for (let i = 0; i < q; i++) box('keyboard.keys', 'plastic', mx - 0.2 + i * w + 0.0025, mx - 0.2 + (i + 1) * w - 0.0025, yf + 0.133 + r * 0.032, yf + 0.16 + r * 0.032, H + 0.0245, H + 0.0295, 0, r === 3 && i === 11 ? lin(0x8a3a32) : kK, SHARP); }
            // (its tower on the floor by the end panel, a lamp and a slot in its front)
            const tx = ka + 0.03; if (kb - ka > 0.62) { box('tower', 'powder', tx, tx + 0.17, yb - 0.5, yb - 0.1, 0, 0.38, N(0.005, 0), kDark); if (hi) { const f = yb - 0.5; box('tower.face', 'gloss', tx + 0.015, tx + 0.155, f - 0.003, f + 0.0005, 0.24, 0.365, 0, lin(0x3a3d44), SHARP); box('tower.lamp', 'lamp', tx + 0.13, tx + 0.142, f - 0.0055, f - 0.0025, 0.335, 0.347, 0, lin(0x5ab0ff), SHARP); box('tower.face', 'gloss', tx + 0.025, tx + 0.115, f - 0.0055, f - 0.0025, 0.3, 0.306, 0, lin(0x8a8e94), SHARP); for (let i = 0; i < 6; i++) box('tower.vent', 'iron', tx + 0.025, tx + 0.145, f - 0.003, f + 0.0005, 0.05 + i * 0.025, 0.06 + i * 0.025, 0, lin(0x4a4e55), SHARP); } }
          }
          box('mouse', 'plastic', mx + 0.3, mx + 0.36, yf + 0.16, yf + 0.26, H, H + 0.032, N(0.012, 0), kM); if (hi) box('mouse.wheel', 'plastic', mx + 0.327, mx + 0.333, yf + 0.215, yf + 0.235, H + 0.0315, H + 0.0345, 0, lin(0x6a6a6e), SHARP);
          // (a phone at the near left, its handset on it; or a pad with a pen)
          const px = x0 + 0.1, py = yf + 0.06; if (hi && W >= 1.35 && s.colors.stock != null) { if (RG() < 0.6) { box('phone', 'plastic', px, px + 0.19, py, py + 0.17, H, H + 0.03, 0.006, kDark); box('phone.handset', 'plastic', px + 0.008, px + 0.054, py - 0.004, py + 0.174, H + 0.0295, H + 0.058, 0.01, lin(0x3a3a3e)); box('phone.screen', 'screen', px + 0.075, px + 0.175, py + 0.12, py + 0.155, H + 0.0275, H + 0.0317, 0, lin(0x9ab8a8), SHARP); for (let r = 0; r < 4; r++) for (let q = 0; q < 3; q++) box('phone.keys', 'plastic', px + 0.075 + q * 0.035, px + 0.1 + q * 0.035, py + 0.018 + r * 0.025, py + 0.034 + r * 0.025, H + 0.0295, H + 0.033, 0, kGy, SHARP); }
            else { box('pad', 'paper', px, px + 0.15, py, py + 0.21, H, H + 0.012, 0.001, lin(0xf2e6a0)); lines('pad.text', px, px + 0.15, py + 0.04, py + 0.21, H + 0.012, 6); rod('pad.pen', 'plastic', [px + 0.03, py + 0.02, H + 0.0158], [px + 0.13, py + 0.03, H + 0.0158], 0.0042, lin(0x24408a), { n: 8 }); } }
        } else if (s.gear === 'papers') {
          // stacks of paper and a binder or two
          const n = 2 + Math.floor(R() * 3);
          for (let i = 0; i < n; i++) {
            const x = x0 + 0.45 + i * 0.27, hgt = 0.01 + R() * 0.05;
            if (x + 0.22 > x1 - 0.4) break;
            const kP = lin(pick(PAPER, R)); box('papers.' + i, 'paper', x, x + 0.22, yf + 0.12, yf + 0.4, H, H + hgt, N(0.002, 0), kP);
            if (hi) { flat('papers.' + i, 'paper', x + 0.006, x + 0.213, yf + 0.125, yf + 0.392, H + hgt, lin(0xf6f4ee), 0.0022); lines('papers.text', x + 0.006, x + 0.213, yf + 0.125, yf + 0.392, H + hgt + 0.0022, 12); if (i === 0) { rod('papers.pen', 'plastic', [x + 0.05, yf + 0.17, H + hgt + 0.0085], [x + 0.16, yf + 0.225, H + hgt + 0.0085], 0.0042, lin(0x24408a), { n: 8 }); rod('papers.pen', 'chrome', [x + 0.155, yf + 0.2225, H + hgt + 0.0085], [x + 0.172, yf + 0.231, H + hgt + 0.0085], 0.0028, kC, { n: 8 }); } }
          }
          const kBi = lin(pick([0x2a3a6a, 0x8a2a2a, 0x1e1e20], R));
          if (!hi) box('papers.binder', 'plastic', x1 - 0.35, x1 - 0.05, yb - 0.3, yb - 0.04, H, H + 0.05, 0, kBi);
          else { const a = x1 - 0.35, b = x1 - 0.05, c = yb - 0.3, d = yb - 0.04; box('papers.binder', 'plastic', a, b, c, d, H, H + 0.004, 0.0015, kBi); box('papers.binder', 'plastic', a, b, c, d, H + 0.046, H + 0.05, 0.0015, kBi); box('papers.binder', 'plastic', a, a + 0.005, c, d, H + 0.003, H + 0.047, 0.0015, kBi); box('papers.leaves', 'paper', a + 0.02, b - 0.008, c + 0.006, d - 0.006, H + 0.0035, H + 0.034, 0, kWhite, SHARP); flat('papers.label', 'paper', a + 0.09, b - 0.09, c + 0.08, d - 0.09, H + 0.05, kWhite, 0.0022); lines('papers.text', a + 0.09, b - 0.09, c + 0.06, d - 0.09, H + 0.0522, 3); for (const y of [c + 0.05, (c + d) / 2, d - 0.05]) box('papers.ring', 'chrome', a + 0.004, a + 0.03, y - 0.0025, y + 0.0025, H + 0.0335, H + 0.038, 0, kC, SHARP); }
        }
        // (a desk of its own, colors.stock: its user's things at the left end, a photo, a nameplate, a
        // mug, a stack of files, a plant: each desk its own few, the desk itself the room's one model)
        if (hi && s.colors.stock != null && W >= 1.1) {
          const RS = F.rng(s.colors.stock | 0), xa = x0 + 0.08;
          const two = s.gear === 'monitor' && rigOf(s) === 'two', gear = s.gear === 'monitor' && W >= 1.35, things = ['photo', 'nameplate', 'mug', 'files', 'plant', 'tray'].filter(() => RS() < 0.55).filter((t) => !(two && t !== 'photo' && t !== 'nameplate' && t !== 'mug') && !(gear && (t === 'files' || t === 'tray')));
          let y = yb - 0.1;
          for (const t of things.slice(0, 3)) {
            if (t === 'photo') { // (a frame on its strut: two people under a sky)
              const kF = lin(pick([0x2a2420, 0xc8b8a0, 0x8a6a4a, 0x1e1e20], RS)), kS9 = lin(pick([0x8aa0b8, 0xb8a080, 0x7a9a6a], RS)), yo = y - 0.026, pt = (n, a, b, c, d, t2, k) => box(n, 'paper', xa + a, xa + b, yo - t2, yo + 0.0005, H + c, H + d, 0, k, SHARP); box('own.photo', 'walnut', xa, xa + 0.13, yo, y - 0.014, H, H + 0.18, 0.002, kF); F.rim((a, b, c, d) => box('own.photo.edge', 'walnut', a, b, yo - 0.007, yo + 0.001, c, d, 0, kF, SHARP), xa + 0.001, xa + 0.129, H + 0.001, H + 0.179, 0.014);
              pt('own.photo.pic', 0.014, 0.116, 0.014, 0.166, 0.001, kS9); pt('own.photo.pic', 0.0145, 0.1155, 0.0145, 0.06, 0.0025, kS9.map((v) => v * 0.5)); for (const [x, h, k] of [[0.047, 0.09, 0x2a3a5a], [0.081, 0.078, 0xb04a3a]]) { pt('own.photo.who', x - 0.015, x + 0.015, 0.03, h, 0.004, lin(k)); lathe('own.photo.who', 'paper', [xa + x, yo - 0.0005, H + h + 0.011], [0, -1, 0], [[0, 0.0115], [0.004, 0.011]], 12, lin(0xd8a888)); }
              rod('own.photo.strut', 'walnut', [xa + 0.065, y - 0.0155, H + 0.11], [xa + 0.065, y + 0.03, H + 0.004], 0.004, kF, { n: 6 }); y -= 0.1; }
            else if (t === 'nameplate') { // (it faces whoever comes to the desk)
              const kW9 = lin(pick([0x2a2420, 0x4a3426], RS)), p0 = yb - 0.075, p1 = yb - 0.035; box('own.nameplate', 'walnut', -0.12, 0.12, p0, p1, H, H + 0.05, 0.003, kW9); box('own.nameplate.plate', 'brass', -0.105, 0.105, p1 - 0.0005, p1 + 0.0025, H + 0.01, H + 0.041, 0, lin(0xc9a14a), SHARP); for (const [a, b, z] of [[-0.07, -0.02, 0.029], [-0.01, 0.07, 0.029], [-0.045, 0.045, 0.018]]) box('own.nameplate.name', 'gloss', a, b, p1 + 0.002, p1 + 0.005, H + z - (z > 0.02 ? 0.0035 : 0.002), H + z + (z > 0.02 ? 0.0035 : 0.002), 0, lin(0x3a2a14), SHARP); }
            else if (t === 'mug') { const kM = lin(pick([0xf2f0ea, 0x2a4a8a, 0xc83a32, 0x3a3a3c], RS)), mx = xa + 0.3, my = yf + 0.2; lathe('own.mug', 'china', [mx, my, H], [0, 0, 1], [[0, 0.034], [0.004, 0.038], [0.092, 0.04], [0.095, 0.0385], [0.092, 0.036], [0.01, 0.034]], 20, kM); lathe('own.coffee', 'gloss', [mx, my, H + 0.0095], [0, 0, 1], [[0, 0.0335], [0.066, 0.0352]], 18, lin(0x3a2214)); m.as('own.mug', 'china', () => K.sweepPath(m, [[0.037, 0.078], [0.058, 0.076], [0.066, 0.056], [0.058, 0.033], [0.036, 0.026]].map(([a, z]) => [mx + a * 0.8, my - a * 0.6, H + z]), K.circle(0.0052, 8), kM, [0.6, 0.8, 0]), { joint: true }); }
            else if (t === 'files') { const n = 1 + Math.floor(RS() * 3); for (let i = 0; i < n; i++) { const kF = lin(pick([0xe8c040, 0xf2f0ea, 0x8ab0d8, 0xe8a0a0], RS)), z = H + i * 0.02, o = ((i * 7) % 3 - 1) * 0.006; box('own.files.' + i, 'paper', xa + o + 0.0005, xa + o + 0.24, y - 0.32, y - 0.008, z, z + 0.003, 0, kF, SHARP); box('own.files.' + i, 'paper', xa + o + 0.0045, xa + o + 0.234, y - 0.312, y - 0.012, z + 0.0025, z + 0.015, 0, lin(0xf4f2ec), SHARP); box('own.files.' + i, 'paper', xa + o + 0.0005, xa + o + 0.24, y - 0.32, y - 0.014, z + 0.0145, z + 0.0202, 0, kF, SHARP); box('own.files.' + i, 'paper', xa + o + 0.02 + i * 0.07, xa + o + 0.085 + i * 0.07, y - 0.009, y + 0.006, z + 0.0002, z + 0.0028, 0, kF, SHARP); if (i === n - 1) { flat('own.files.label', 'paper', xa + o + 0.07, xa + o + 0.17, y - 0.2, y - 0.13, z + 0.0202, lin(0xfaf8f2), 0.0022); lines('own.files.text', xa + o + 0.06, xa + o + 0.18, y - 0.215, y - 0.12, z + 0.0224, 2); } } y -= 0.34; }
            else if (t === 'plant') { // (a pot with its saucer and soil, a rosette of leaves bent outward)
              const kP = lin(pick([0xf2f0ea, 0xa85a3a, 0x3a3a3c], RS)), px = xa + 0.07, py = y - 0.07; lathe('own.saucer', 'china', [px, py, H], [0, 0, 1], [[0, 0.052], [0.004, 0.062], [0.01, 0.064], [0.0095, 0.058], [0.005, 0.05]], 18, kP); lathe('own.pot', 'china', [px, py, H + 0.0045], [0, 0, 1], [[0, 0.04], [0.074, 0.052], [0.075, 0.057], [0.093, 0.0585], [0.094, 0.054], [0.08, 0.05]], 18, kP); lathe('own.soil', 'food', [px, py, H + 0.075], [0, 0, 1], [[0, 0.048], [0.012, 0.05], [0.016, 0.03]], 14, lin(0x3a281c));
              const snake = RS() < 0.4; for (let i = 0; i < 13; i++) { const a = i * 2.4, c = Math.cos(a), d = Math.sin(a), q = i / 13, r0 = 0.024 * (1 - q), L = snake ? 0.1 + q * 0.09 : 0.085 + 0.02 * ((i * 5) % 3), out = snake ? 0.014 * (1 - q) : 0.062 * (1 - q * 0.75), kL = lin([0x3f7434, 0x4f8a3e, 0x5f9a4a][i % 3]); m.as('own.plant', 'fabric', () => K.sweepPath(m, [0, 0.35, 0.7, 1].map((g) => [px + c * (r0 + out * g * (0.5 + g * 0.5)), py + d * (r0 + out * g * (0.5 + g * 0.5)), H + 0.084 + L * (snake ? g : Math.sin(g * 1.9) * 0.8) + q * 0.012]), [[-0.013, 0], [0, -0.0022], [0.013, 0], [0, 0.003]], kL, [-d, c, 0], { scale: [0.55, 1, 0.85, 0.16] }), { joint: true, solid: false }); } y -= 0.16; }
            else { // (a letter tray in two tiers, post in both)
              const kT = lin(0x2a2a2c), a = xa, b = xa + 0.26, c = y - 0.34; for (const z of [0, 0.062]) { box('own.tray', 'plastic', a, b, c, y, H + z, H + z + 0.004, 0, kT, SHARP); for (const [e, f] of [[a, a + 0.004], [b - 0.004, b]]) box('own.tray', 'plastic', e, f, c, y, H + z + 0.0035, H + z + 0.028, 0, kT, SHARP); box('own.tray', 'plastic', a, b, y - 0.004, y, H + z + 0.0035, H + z + 0.028, 0, kT, SHARP); const h = 0.006 + RS() * 0.014; box('own.mail', 'paper', a + 0.014, b - 0.016, c + 0.006, y - 0.02, H + z + 0.0035, H + z + 0.0035 + h, 0, lin(0xf4f2ea), SHARP); if (z) { flat('own.mail', 'paper', a + 0.02, b - 0.06, c + 0.03, c + 0.15, H + z + 0.0035 + h, lin(0xd8c49a), 0.0022); lines('own.mail.text', a + 0.03, b - 0.09, c + 0.03, c + 0.13, H + z + 0.0057 + h, 3); } } for (const x of [a + 0.0065, b - 0.0065]) for (const yy of [c + 0.03, y - 0.03]) rod('own.tray', 'plastic', [x, yy, H + 0.003], [x, yy, H + 0.0625], 0.004, kT, { n: 6 }); y -= 0.36; }
            if (y < yf + 0.3) break;
          }
        }
        probes.push({ name: 'top height', x: (ka + kb) / 2, y: yf + 0.08, range: [0.72, 0.77] });
        meta = { mount: 'floor', clearance: { front: 1.0, back: 0, side: 0 }, surfaces: [{ rect: [x0 + 0.05, yf + 0.05, x0 + 0.4, yb - 0.3], z: H }] };
        break;
      }
      case 'taskchair': {
        // five legs out from a hub on casters, the gas column, the mechanism, the seat, the back on
        // its spine, and arms on posts
        const SH = 0.46 + (H - 0.88) * 0.3, sw = 0.25, Rb = Math.min(W, D) / 2 - 0.03, kCv = lin(s.colors.cover);
        lathe('base', 'plastic', [0, 0, 0.07], [0, 0, 1], [[0, 0.045], [0.05, 0.04], [0.07, 0.03]], N(16, 6), kDark);
        const way = Math.abs((s.colors.cover | 0) + (s.colors.seed | 0)) % 3;
        if (hi) for (let i = 0; i < 5; i++) { // (a leg arching down to its caster: a stem, a hood, two wheels)
          const a = (i / 5) * Math.PI * 2 + Math.PI / 2, c = Math.cos(a), d = Math.sin(a), cx = c * Rb, cy = d * Rb;
          m.as('leg.' + i, 'plastic', () => K.sweepPath(m, [[c * 0.03, d * 0.03, 0.115], [c * 0.11, d * 0.11, 0.112], [c * 0.2, d * 0.2, 0.097], [cx + c * 0.012, cy + d * 0.012, 0.079]], K.rrect(0.024, 0.0165, 0.009, 2), kDark, [-d, c, 0], { scale: [1.15, 1, 0.8, 0.62] }), { joint: true });
          rod('caster.' + i + '.stem', 'chrome', [cx, cy, 0.044], [cx, cy, 0.076], 0.006, kC, { n: 8 });
          m.as('caster.' + i + '.fork', 'plastic', () => F.slab(m, { o: [cx, cy, 0], u: [c, d, 0], v: [0, 0, 1], w: [d, -c, 0] }, [[-0.026, 0.024], [0.026, 0.024], [0.024, 0.041], [0.012, 0.05], [-0.012, 0.05], [-0.024, 0.041]], -0.006, 0.006, 0, kDark, { nE: 1, nT: 1 }), { joint: true });
          for (const g of [-1, 1]) lathe('caster.' + i, 'rubber', [cx - d * g * 0.0055, cy + c * g * 0.0055, 0.026], [-d * g, c * g, 0], [[0, 0.026], [0.013, 0.026], [0.017, 0.022], [0.018, 0.01]], 14, kRub);
        }
        else for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2 + Math.PI / 2, u = [Math.cos(a), Math.sin(a), 0], e2 = [-Math.sin(a), Math.cos(a), 0];
          const r0 = 0.045, r1 = Rb, zc0 = 0.1, zc1 = 0.085, mid = [((r0 + r1) / 2) * u[0], ((r0 + r1) / 2) * u[1], (zc0 + zc1) / 2];
          const d = unit([(r1 - r0) * u[0], (r1 - r0) * u[1], zc1 - zc0]), e3 = cross(d, e2);
          obox('leg.' + i, 'plastic', mid, d, Math.hypot(r1 - r0, zc1 - zc0) / 2 + 0.012, e2, 0.022, e3, 0.017, 0.006, kDark);
          const cx = r1 * u[0], cy = r1 * u[1];
          box('caster.' + i + '.fork', 'plastic', cx - 0.02, cx + 0.02, cy - 0.02, cy + 0.02, 0.045, 0.072, N(0.004, 0), kDark, { as: { joint: true } });
          lathe('caster.' + i, 'rubber', [cx, cy, 0], [0, 0, 1], [[0, 0.024], [0.01, 0.028], [0.038, 0.028], [0.047, 0.024]], N(12, 6), kRub);
        }
        lathe('column', 'plastic', [0, 0, 0.13], [0, 0, 1], [[0, 0.03], [0.16, 0.03], [0.16, 0.022]], N(14, 6), kDark);
        lathe('column.rod', 'chrome', [0, 0, 0.29], [0, 0, 1], [[0, 0.02], [SH - 0.1 - 0.29 + 0.005, 0.02]], N(14, 6), kC);
        box('mechanism', 'powder', -0.1, 0.1, -0.12, 0.12, SH - 0.1, SH - 0.07, N(0.006, 0), kDark, { as: { joint: true } });
        if (hi) rod('mechanism.lever', 'plastic', [0.1, 0.02, SH - 0.085], [0.2, -0.02, SH - 0.09], 0.006, kDark, { n: 6 });
        if (hi) {
          // the seat rolled over at the front on its shell; the back on a bent bar behind it: padded, padded in rows, or a mesh in a frame
          const plump = (name, mat, hw, pts, t, k, o) => F.plump(m, name, mat, hw, pts, t, k, o), leather = way === 1, mt = leather ? 'leather' : 'fabric';
          box('seat.shell', 'plastic', -sw + 0.035, sw - 0.035, -0.195, 0.19, SH - 0.078, SH - 0.06, 0.007, kDark);
          plump('seat', mt, sw, [[-0.236, SH - 0.052], [-0.13, SH - 0.0365], [0.215, SH - 0.0335]], 0.062, kCv, { r: 0.028, rc: 0.075, crown: 0.003, rows: leather ? 3 : 0, deep: 0.006 });
          const bz = SH + 0.08, bh = H - 0.004 - bz, bk = (f) => [0.292 - 0.03 * Math.sin(f * Math.PI * 0.9) * (1 - f * 0.4) + 0.012 * f, bz + bh * f];
          m.as('back.spine', 'powder', () => K.sweepPath(m, [[0, 0.08, SH - 0.085], [0, 0.23, SH - 0.085], [0, 0.29, SH - 0.07], [0, 0.318, SH - 0.02], [0, 0.322, SH + 0.1], [0, 0.312, SH + 0.12 + bh * 0.35]], K.rrect(0.03, 0.0065, 0.006, 2), kDark, [1, 0, 0]), { joint: true });
          if (way === 2) {
            const hw = sw - 0.04, r = 0.07, P = []; for (const [x, z, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let q = 0; q < 4; q++) { const a = (a0 + q / 3) * Math.PI / 2; P.push([x * (hw - r) + Math.cos(a) * r, z * (bh / 2 - r) + Math.sin(a) * r]); }
            const E = []; P.forEach((p, q) => { const n = P[(q + 1) % P.length], c = Math.max(1, Math.round(Math.hypot(n[0] - p[0], n[1] - p[1]) / 0.08)); for (let g = 0; g < c; g++) E.push([p[0] + (n[0] - p[0]) * g / c, p[1] + (n[1] - p[1]) * g / c]); });
            m.as('back.frame', 'plastic', () => K.sweepPath(m, E.map(([x, z]) => { const [y, zz] = bk((z + bh / 2) / bh); return [x, y - 0.018 * (x / hw) ** 2 + 0.008, zz]; }), K.circle(0.0105, 8), kDark, [0, 1, 0], { closed: true }), { joint: true });
            plump('back', 'fabric', hw - 0.004, [0.02, 0.35, 0.7, 0.98].map((f) => { const p = bk(f); return [p[0] + 0.008, p[1]]; }), 0.009, kCv.map((v) => v * 0.8), { r: 0.004, rc: 0.065, crown: 0, wrap: 0.018 }); box('back.lumbar', 'plastic', -hw * 0.75, hw * 0.75, 0.292, 0.314, SH + 0.15, SH + 0.2, 0.007, kDark);
          } else { plump('back', mt, sw - 0.03, [bk(0), bk(0.33), bk(0.68), bk(1)], 0.052, kCv, { r: 0.024, rc: 0.08, crown: 0.005, wrap: 0.02, rows: leather ? 4 : 0, deep: 0.007 }); box('back.plate', 'plastic', -0.07, 0.07, 0.296, 0.318, SH + 0.13, SH + 0.13 + bh * 0.3, 0.007, kDark); }
        } else {
          box('seat', 'fabric', -sw, sw, -0.24, 0.22, SH - 0.07, SH, 0, kCv); box('back', 'fabric', -sw + 0.03, sw - 0.03, 0.25, 0.3, SH + 0.07, H, 0, kCv);
          box('back.spine', 'powder', -0.03, 0.03, 0.1, 0.325, SH - 0.1, SH - 0.068, 0, kDark, { as: { joint: true } }); box('back.upright', 'powder', -0.03, 0.03, 0.299, 0.325, SH - 0.07, SH + 0.24, 0, kDark, { as: { joint: true } });
        }
        if (s.arms === 'arms') for (const sx of [-1, 1]) {
          const ax = sx * (sw + 0.03), id = 'arm.' + (sx > 0 ? 1 : 0);
          if (hi) { m.as(id + '.post', 'plastic', () => K.sweepPath(m, [[sx * 0.09, 0.01, SH - 0.0855], [ax - sx * 0.05, 0.01, SH - 0.0855], [ax - sx * 0.012, 0.01, SH - 0.07], [ax, 0.01, SH - 0.03], [ax, 0.01, SH + 0.206]], K.rrect(0.03, 0.0075, 0.006, 2), kDark, [0, 1, 0]), { joint: true }); box(id + '.sleeve', 'plastic', ax - 0.0125, ax + 0.0125, -0.028, 0.048, SH + 0.05, SH + 0.202, 0.005, kDark); F.plump(m, id, 'rubber', 0.038, [[-0.155, SH + 0.208], [-0.08, SH + 0.216], [0.1, SH + 0.216]], 0.026, kDark, { cx: ax, r: 0.0115, rc: 0.032, crown: 0.002 }); continue; }
          box(id + '.bracket', 'powder', Math.min(sx * 0.1, ax), Math.max(sx * 0.1, ax), -0.02, 0.04, SH - 0.1, SH - 0.075, 0, kDark, { as: { joint: true } });
          box(id + '.post', 'powder', ax - 0.015, ax + 0.015, -0.03, 0.05, SH - 0.1, SH + 0.2, 0, kDark, { as: { joint: true } });
          box(id, 'plastic', ax - 0.035, ax + 0.035, -0.16, 0.1, SH + 0.2, SH + 0.23, 0, kDark);
        }
        probes.push({ name: 'seat height', x: 0, y: -0.06, range: [0.43, 0.53] });
        meta = { mount: 'floor', seats: [{ p: [0, -0.06, SH], facing: [0, -1], h: SH }], clearance: { front: 0.5, back: 0.3, side: 0 }, collideSplit: [SH + 0.01] };
        break;
      }
      case 'filer': {
        // the body, the drawer fronts with pulls and label holders, the lock at the top
        const f = FILER[s.drawers], g = 0.004, zb = 0.02;
        box('body', 'powder', x0, x1, yf + 0.014, yb, 0, H, N(0.004, 0), kBody);
        if (!hi) { box('drawer', 'powder', x0 + 0.004, x1 - 0.004, yf - 0.01, yf + 0.014, zb, H - 0.02, 0, kBody); }
        const dh = (H - zb - 0.03 - g * (f.n - 1)) / f.n, FT = ['A - F', 'F - L', 'L - T', 'T - Z', 'TAX', 'PAY', 'MAIL'];
        for (let i = 0; i < f.n && hi; i++) {
          const c = zb + i * (dh + g), d = c + dh, top = i === f.n - 1;
          box('drawer.' + i, 'powder', x0 + 0.006, x1 - 0.006, yf, yf + 0.014, c, d, 0.003, kBody);
          pull('drawer.' + i + '.pull', 0, yf, d - 0.11, f.lat ? 0.22 : 0.14, 'chrome', kC);
          box('drawer.' + i + '.label', 'chrome', -0.045, 0.045, yf - 0.004, yf, d - 0.07, d - 0.035, 0.001, kC);
          if (hi) box('drawer.' + i + '.label.card', 'paper', -0.04, 0.04, yf - 0.0045, yf - 0.001, d - 0.066, d - 0.039, 0, kWhite, SHARP);
          F.words(m, 'drawer.text', 'paper', FT[(i + Math.abs(s.colors.seed | 0)) % FT.length], 0, d - 0.0525, 0.0155, yf - 0.0072, yf - 0.0042, lin(0x2a3a5a), { wide: 0.072, mid: 1 }); box('drawer.latch', 'chrome', (f.lat ? 0.13 : 0.09), (f.lat ? 0.155 : 0.115), yf - 0.007, yf + 0.0005, d - 0.118, d - 0.102, 0.002, kC);
          if (top) lathe('lock', 'chrome', [x1 - 0.05, yf, d - 0.05], [0, -1, 0], [[0, 0.012], [0.01, 0.012], [0.012, 0.009]], 12, kC);
        }
        if (!hi) lathe('lock', 'chrome', [x1 - 0.05, yf - 0.01, H - 0.08], [0, -1, 0], [[0, 0.012], [0.005, 0.012]], 4, kC);
        probes.push({ name: 'height', size: 'h', value: H, range: KK.filer.h(s) });
        meta = { mount: 'floor', clearance: { front: f.lat ? 0.6 : 0.8, back: 0, side: 0 } };
        break;
      }
      case 'safe': {
        // a heavy body on a plinth, the door inset in its front; a dial safe has its dial, a
        // three-spoke handle and two barrel hinges; a drop safe its hopper drawer and keypad
        const kSf = lin(s.colors.safe), drop = s.safe === 'drop';
        box('body.plinth', 'powder', x0 + 0.02, x1 - 0.02, yf + 0.04, yb - 0.02, 0, 0.04, N(0.004, 0), kDark);
        box('body', 'powder', x0, x1, yf + 0.03, yb, 0.04, H, N(0.012, 0), kSf);
        const dx0 = x0 + 0.05, dx1 = x1 - 0.05, dz0 = 0.1, dz1 = drop ? H - 0.18 : H - 0.06;
        box('door', 'powder', dx0, dx1, yf + 0.008, yf + 0.03, dz0, dz1, N(0.006, 0), kSf);
        const cx = (dx0 + dx1) / 2;
        if (hi) { // (the seam round the door, the maker's plate, a wear plate at the foot)
          F.rim((a, b, c, d) => box('door.seam', 'powder', a, b, yf + 0.0275, yf + 0.031, c, d, 0, kSf.map((v) => v * 0.35), SHARP), dx0 - 0.01, dx1 + 0.01, dz0 - 0.01, dz1 + 0.01, 0.0095); const zp = drop ? dz0 + 0.045 : dz1 - 0.055, pw = Math.min(0.17, (dx1 - dx0) * 0.5);
          box('plate', 'brass', cx - pw / 2, cx + pw / 2, yf + 0.0045, yf + 0.0085, zp - 0.016, zp + 0.016, 0.001, lin(0xc9a14a)); F.words(m, 'plate.text', 'gloss', ['IRONSIDE', 'STRONGHOLD', 'OAKES & SON'][Math.abs(s.colors.seed | 0) % 3], cx, zp, 0.015, yf + 0.0015, yf + 0.0048, lin(0xf4ecd4), { wide: pw - 0.03, mid: 1 });
          if (drop) { for (const z of [dz0 + 0.07, dz1 - 0.07]) lathe('hinge', 'chrome', [dx0 - 0.002, yf + 0.016, z - 0.035], [0, 0, 1], [[0, 0.011], [0.07, 0.011]], 12, kC, { as: { joint: true } }); box('hopper.lip', 'chrome', x0 + 0.05, x1 - 0.05, yf - 0.0095, yf - 0.0055, H - 0.146, H - 0.136, 0, kS, SHARP); for (const [i, k] of [[0, 0x4ae06a], [1, 0xe04a3a]]) box('keypad.lamp', 'lamp', cx - 0.03 + i * 0.045, cx - 0.018 + i * 0.045, yf - 0.0055, yf - 0.0015, dz1 - 0.062, dz1 - 0.052, 0, lin(k), SHARP); }
        }
        if (!drop) {
          if (hi) for (let i = 0; i < 20; i++) { const t = (i / 20) * Math.PI * 2, u = [Math.sin(t), 0, Math.cos(t)], q = i % 5 ? 0.004 : 0.007; m.as('dial.tick', 'gloss', () => rbox(m, [cx + u[0] * 0.065, yf + 0.0032, dz1 - 0.16 + u[2] * 0.065], u, q, [0, 1, 0], 0.0016, [-u[2], 0, u[0]], 0.0016, 0, lin(0x1e1e20)), { sharp: true, joint: true }); }
          lathe('dial', 'chrome', [cx, hi ? yf + 0.004 : yf + 0.008, dz1 - 0.16], [0, -1, 0], [[0, 0.055], [0.012, 0.055], [0.016, 0.045], [0.03, 0.035], [0.034, 0.02]], N(24, 8), kC);
          if (hi) lathe('dial.ring', 'chrome', [cx, yf + 0.008, dz1 - 0.16], [0, -1, 0], [[0, 0.075], [0.004, 0.075]], 24, kS);
          lathe('handle', 'chrome', [cx, yf + 0.008, dz1 - 0.34], [0, -1, 0], [[0, 0.03], [0.04, 0.025]], N(16, 6), kC);
          for (let i = 0; i < 3; i++) {
            const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
            rod('handle.spoke.' + i, 'chrome', [cx + Math.cos(a) * 0.022, yf - 0.025, dz1 - 0.34 + Math.sin(a) * 0.022], [cx + Math.cos(a) * 0.11, yf - 0.025, dz1 - 0.34 + Math.sin(a) * 0.11], 0.009, kC, { n: N(10, 4) });
          }
          for (const z of [dz0 + 0.08, dz1 - 0.12]) lathe('hinge.' + (z > 0.5 ? 1 : 0), 'chrome', [dx0 - 0.004, yf + 0.016, z], [0, 0, 1], [[0, 0.014], [0.09, 0.014]], N(12, 4), kC, { as: { joint: true } });
        } else {
          // the hopper: a drawer across the top that tips the bag in
          box('hopper', 'powder', x0 + 0.04, x1 - 0.04, yf - 0.006, yf + 0.03, H - 0.15, H - 0.05, N(0.006, 0), kSf);
          T.barPull('hopper.pull', [cx - 0.08, yf - 0.03, H - 0.1], [cx + 0.08, yf - 0.03, H - 0.1], [0, 0.026, 0], 0.008, 0.006, kC);
          box('keypad', 'plastic', cx - 0.06, cx + 0.06, yf - 0.002, yf + 0.008, dz1 - 0.2, dz1 - 0.04, N(0.004, 0), kDark);
          if (hi) for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) box('keypad.key', 'plastic', cx - 0.04 + c * 0.03 - 0.009, cx - 0.04 + c * 0.03 + 0.009, yf - 0.006, yf - 0.002, dz1 - 0.18 + r * 0.03, dz1 - 0.165 + r * 0.03, 0, lin(0xb8bcc0), SHARP);
          rod('handle', 'chrome', [cx + 0.11, yf - 0.03, dz1 - 0.12], [cx + 0.11, yf - 0.03, dz1 - 0.3], 0.01, kC, { n: N(10, 4) });
          for (const z of [dz1 - 0.12, dz1 - 0.3]) rod('handle.post', 'chrome', [cx + 0.11, yf - 0.03, z], [cx + 0.11, yf + 0.012, z], 0.007, kC, { n: N(8, 4) });
        }
        probes.push({ name: 'height', size: 'h', value: H, range: KK.safe.h(s) });
        meta = { mount: 'floor', clearance: { front: 0.7, back: 0, side: 0 } };
        break;
      }
      case 'kitchenette': {
        // base cabinets on a toe kick (the middle one under the sink), the counter around the sink
        // bowl, the faucet; wall cabinets over it on the wall
        const kCab = lin(s.colors.cab), zk = 0.1, zc = 0.87, zt = 0.9, nb = Math.max(2, Math.round(W / 0.6)), bw = W / nb, sb = Math.floor((nb - 1) / 2);
        const sx0 = x0 + sb * bw, sx1 = sx0 + bw, sy0 = yf + 0.1, sy1 = yb - 0.12, bx0 = sx0 + 0.07, bx1 = sx1 - 0.07, bz = zt - 0.18;
        box('kick', 'powder', x0 + 0.01, x1 - 0.01, yf + 0.07, yb - 0.01, 0, zk, N(0.003, 0), kDark);
        for (let i = 0; i < nb; i++) {
          const a = x0 + i * bw, b = a + bw, sink = i === sb;
          box('base.' + i, 'gloss', a, b, yf + 0.02, yb, zk, sink ? bz - 0.004 : zc, N(0.003, 0), kCab);
          if (sink) box('base.' + i + '.rail', 'gloss', a, b, yf + 0.02, yf + 0.04, bz - 0.004, zc, N(0.003, 0), kCab);
          box('door.' + i, 'gloss', a + 0.004, b - 0.004, yf, yf + 0.02, zk + 0.01, zc - 0.17, N(0.003, 0), kCab);
          pull('door.' + i + '.pull', (a + b) / 2, yf, zc - 0.22, 0.1, 'aluminum', kS);
          if (!sink) {
            box('drawer.' + i, 'gloss', a + 0.004, b - 0.004, yf, yf + 0.02, zc - 0.16, zc - 0.01, N(0.003, 0), kCab);
            pull('drawer.' + i + '.pull', (a + b) / 2, yf, zc - 0.085, 0.1, 'aluminum', kS);
          } else box('drawer.' + i, 'gloss', a + 0.004, b - 0.004, yf, yf + 0.02, zc - 0.16, zc - 0.01, N(0.003, 0), kCab);
        }
        // the counter in four pieces round the bowl
        const kCt = lin(s.colors.top);
        box('counter', 'gloss', x0, bx0, yf - 0.02, yb, zc, zt, N(0.004, 0), kCt);
        box('counter', 'gloss', bx1, x1, yf - 0.02, yb, zc, zt, N(0.004, 0), kCt);
        box('counter.front', 'gloss', bx0, bx1, yf - 0.02, sy0, zc, zt, N(0.004, 0), kCt);
        box('counter.back', 'gloss', bx0, bx1, sy1, yb, zc, zt, N(0.004, 0), kCt);
        T.openBox('sink', 'stainless', bx0, bx1, sy0, sy1, bz, zt, kS, { t: 0.004 });
        T.lathe('sink.drain', 'stainless', [(bx0 + bx1) / 2, (sy0 + sy1) / 2, bz + 0.004], [0, 0, 1], [[0, 0.04], [0.003, 0.04]], N(16, 4), kS);
        // a faucet on the back strip: the body, a spout arching over the bowl, a lever
        const fx = (bx0 + bx1) / 2, fy = (sy1 + yb) / 2 - 0.01;
        lathe('faucet', 'chrome', [fx, fy, zt], [0, 0, 1], [[0, 0.028], [0.08, 0.022], [0.1, 0.018]], N(14, 6), kC);
if (!hi) rod('faucet.spout', 'chrome', [fx, fy, zt + 0.09], [fx, fy - 0.2, zt + 0.2], 0.011, kC, { n: 4 });
        else { // (a gooseneck and its tip; a splash strip along the wall; the overflow and a sponge at the sink)
          m.as('faucet.spout', 'chrome', () => K.sweepPath(m, [[0, 0.09], [0, 0.17], [0.012, 0.215], [0.045, 0.245], [0.09, 0.25], [0.13, 0.228], [0.148, 0.19], [0.15, 0.16]].map(([a, h]) => [fx, fy - a, zt + h]), K.circle(0.0105, 10), kC, [1, 0, 0]), { joint: true }); lathe('faucet.tip', 'chrome', [fx, fy - 0.15, zt + 0.163], [0, 0, -1], [[0, 0.0125], [0.016, 0.0135], [0.018, 0.011]], 14, kC);
          box('splash', 'gloss', x0 + 0.001, x1 - 0.001, yb - 0.018, yb - 0.0005, zt - 0.001, zt + 0.09, 0.003, kCt); box('sponge', 'fabric', bx1 + 0.012, bx1 + 0.05, sy1 - 0.12, sy1 - 0.04, zt - 0.0005, zt + 0.024, 0.004, lin(0xe8c83a)); box('sponge.pad', 'fabric', bx1 + 0.0125, bx1 + 0.0495, sy1 - 0.1195, sy1 - 0.0405, zt + 0.0235, zt + 0.029, 0.001, lin(0x3a8a4a));
          lathe('soap', 'plastic', [bx0 - 0.045, fy, zt - 0.0005], [0, 0, 1], [[0, 0.028], [0.09, 0.028], [0.105, 0.02], [0.115, 0.011], [0.135, 0.011]], 16, lin(0x4aa0b8)); lathe('soap.pump', 'plastic', [bx0 - 0.045, fy, zt + 0.134], [0, 0, 1], [[0, 0.004], [0.02, 0.004], [0.021, 0.012], [0.029, 0.012]], 10, kWhite); rod('soap.pump', 'plastic', [bx0 - 0.045, fy, zt + 0.159], [bx0 - 0.045, fy - 0.035, zt + 0.156], 0.0035, kWhite, { n: 6 });
        }
        rod('faucet.lever', 'chrome', [fx, fy + 0.01, zt + 0.1], [fx + 0.1, fy + 0.04, zt + 0.12], 0.006, kC, { n: N(8, 4) });
        // the wall cabinets, 1.4 m up to H
        const uz0 = 1.42, ud = 0.33;
        box('upper', 'gloss', x0, x1, yb - ud, yb, uz0, H, N(0.003, 0), kCab, WALL);
        const nu = Math.max(2, Math.round(W / 0.45)), uw = W / nu;
        for (let i = 0; i < nu; i++) {
          const a = x0 + i * uw;
          box('upper.door.' + i, 'gloss', a + 0.004, a + uw - 0.004, yb - ud - 0.02, yb - ud, uz0 + 0.01, H - 0.01, N(0.003, 0), kCab);
          const px = i % 2 ? a + 0.05 : a + uw - 0.05, py = yb - ud - 0.02;
          T.barPull('upper.door.' + i + '.pull', [px, py - 0.028, uz0 + 0.06], [px, py - 0.028, uz0 + 0.16], [0, 0.03, 0], 0.0055, 0.004, kS, 'aluminum');
        }
        probes.push({ name: 'counter', x: x0 + 0.05, y: yf + 0.05, range: [0.88, 0.92] });
        meta = { wall: true, mount: 'floor', clearance: { front: 0.9, back: 0, side: 0 }, surfaces: [{ rect: [x0 + 0.05, yf + 0.05, bx0 - 0.03, yb - 0.36], z: zt }] };
        break;
      }
      case 'microwave': {
        // the cabinet on four feet, the door with its dark window and handle, the keypad beside
        const kA = lin(s.colors.appliance), zf = 0.012, pw = Math.min(0.14, W * 0.27);
        for (const [x, y, i] of corners(x0 + 0.04, x1 - 0.04, yf + 0.05, yb - 0.04)) T.foot('foot.' + i, x, y, zf, 0.012);
        const kPn = lin(0x2c2e32); box('body', 'powder', x0, x1, yf + 0.012, yb, zf, H, N(0.01, 0), kA);
        if (hi) { // (the frame and mesh of its window, the oven's plate behind it, vents, its name, a big start and stop)
          const a = x0 + 0.04, b = x1 - pw - 0.07, c = zf + 0.05, d = H - 0.05; F.rim((p, q, u, v) => box('door.frame', 'chrome', p, q, yf - 0.0045, yf + 0.001, u, v, 0, lin(0x9a9ea2), SHARP), a - 0.006, b + 0.006, c - 0.006, d + 0.006, 0.0065);
          const nx = 13, nz = 7; for (let i = 1; i < nx; i++) box('door.mesh', 'plastic', a + ((b - a) * i) / nx - 0.0016, a + ((b - a) * i) / nx + 0.0016, yf - 0.0052, yf - 0.002, c + 0.004, d - 0.004, 0, lin(0x4a4e54), SHARP); for (let i = 1; i < nz; i++) box('door.mesh', 'plastic', a + 0.004, b - 0.004, yf - 0.0046, yf - 0.0014, c + ((d - c) * i) / nz - 0.0016, c + ((d - c) * i) / nz + 0.0016, 0, lin(0x565a60), SHARP);
          F.words(m, 'door.text', 'gloss', ['WAVEMATE', 'QUICKHEAT', 'NOONTIDE'][Math.abs(s.colors.seed | 0) % 3], (a + b) / 2, zf + 0.027, 0.013, yf - 0.003, yf + 0.0005, s.colors.appliance === 0x36383c ? lin(0xc8ccd0) : lin(0x3a3e44), { wide: 0.09, mid: 1 });
          for (const e of [-1, 1]) for (let i = 0; i < 7; i++) { const y = yb - 0.05 - i * 0.016, p = e < 0 ? x0 : x1; box('body.vent', 'plastic', p - 0.0012, p + 0.0012, y - 0.004, y + 0.004, zf + 0.06, H - 0.07, 0, kDark, SHARP); }
          for (const [i, k] of [[0, 0xc83a2a], [1, 0x3a9a4a]]) { const w = (pw - 0.048) / 2; box('panel.go', 'plastic', x1 - pw + 0.02 + i * w, x1 - pw + 0.02 + (i + 1) * w - 0.006, yf + 0.0005, yf + 0.0045, zf + 0.022, zf + 0.04, 0, lin(k), SHARP); }
        }
        box('door', 'gloss', x0 + 0.008, x1 - pw - 0.004, yf, yf + 0.012, zf + 0.01, H - 0.01, N(0.004, 0), kA);
        box('door.window', 'glass', x0 + 0.04, x1 - pw - 0.07, yf - 0.0025, yf + 0.0005, zf + 0.05, H - 0.05, 0, lin(0x22262a), { as: { sharp: true, solid: false } });
        box('door.handle', 'plastic', x1 - pw - 0.045, x1 - pw - 0.02, yf - 0.02, yf, zf + 0.04, H - 0.04, N(0.006, 0), kDark);
        box('panel', 'gloss', x1 - pw, x1 - 0.008, yf + 0.004, yf + 0.012, zf + 0.01, H - 0.01, N(0.003, 0), kPn);
        if (hi) {
          box('panel.display', 'screen', x1 - pw + 0.02, x1 - 0.028, yf + 0.0015, yf + 0.0045, H - 0.06, H - 0.035, 0, lin(0x3ad06a), SHARP);
          for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) box('panel.key', 'plastic', x1 - pw + 0.02 + c * (pw - 0.048) / 3, x1 - pw + 0.02 + (c + 1) * (pw - 0.048) / 3 - 0.006, yf + 0.0015, yf + 0.0045, H - 0.1 - r * 0.03, H - 0.08 - r * 0.03, 0, lin(0x6a6e72), SHARP);
        }
        probes.push({ name: 'height', size: 'h', value: H, range: KK.microwave.h });
        meta = { mount: 'counter', clearance: { front: 0.5, back: 0, side: 0 } };
        break;
      }
      case 'minifridge': {
        // the cabinet on leveling feet, the door with its recessed handle, the grille at the foot
        const kA = lin(s.colors.appliance), zf = 0.02;
        for (const [x, y, i] of corners(x0 + 0.04, x1 - 0.04, yf + 0.05, yb - 0.04)) T.foot('foot.' + i, x, y, zf, 0.014);
        box('body', 'powder', x0, x1, yf + 0.03, yb, zf, H, N(0.01, 0), kA);
        box('grille', 'powder', x0 + 0.02, x1 - 0.02, yf + 0.025, yf + 0.03, zf + 0.01, zf + 0.07, N(0.002, 0), kDark);
        box('door', 'powder', x0 + 0.004, x1 - 0.004, yf, yf + 0.026, zf + 0.08, H - 0.004, N(0.008, 0), kA);
        box('door.handle', 'plastic', x1 - 0.05, x1 - 0.025, yf - 0.02, yf, H - 0.32, H - 0.06, N(0.006, 0), lin(0x8a8e92));
        box('door.gasket', 'rubber', x0 + 0.01, x1 - 0.01, yf + 0.026, yf + 0.03, zf + 0.086, H - 0.01, 0, kRub, SHARP);
        if (hi) { // (hinge caps, its name, the slats of its grille, the coil on its back, a note and magnets somebody left)
          const Q = Math.abs(s.colors.seed | 0), kL = s.colors.appliance === 0x36383c ? lin(0xc8ccd0) : lin(0x4a4e54); for (const z of [H - 0.004, zf + 0.073]) box('door.hinge', 'plastic', x0 + 0.015, x0 + 0.06, yf + 0.005, yf + 0.032, z - 0.001, z + 0.0065, 0.001, lin(0x6a6e72));
          for (let i = 0; i < 4; i++) box('grille.slat', 'plastic', x0 + 0.05, x1 - 0.05, yf + 0.0215, yf + 0.0255, zf + 0.018 + i * 0.012, zf + 0.0225 + i * 0.012, 0, lin(0x5a5e62), SHARP);
          F.words(m, 'door.text', 'gloss', ['FROSTLINE', 'POLARETTE', 'COLDWELL'][Q % 3], x0 + 0.085, H - 0.045, 0.016, yf - 0.0028, yf + 0.0005, kL, { wide: 0.1, mid: 1 });
          const nx = x0 + 0.13 + (Q % 5) * 0.016, nz = H - 0.27 - (Q % 4) * 0.03; box('note', 'paper', nx - 0.05, nx + 0.05, yf - 0.0028, yf + 0.0005, nz - 0.065, nz + 0.065, 0, lin(PAPER[Q % 5]), SHARP); [['LABEL', 'YOUR', 'LUNCH'], ['CLEAN', 'OUT ON', 'FRIDAY'], ['NOT', 'YOUR', 'YOGURT']][Q % 3].forEach((t, i) => F.words(m, 'note.text', 'paper', t, nx, nz + 0.024 - i * 0.03, 0.019, yf - 0.0056, yf - 0.0025, lin(0x2a3a6a), { wide: 0.08, mid: 1 }));
          [[nx, nz + 0.058, 0xc83a2a], [x0 + 0.1, H * 0.42, 0xe8c83a], [x0 + 0.17, H * 0.46, 0x2a6ac8]].forEach(([x, z, k]) => lathe('magnet', 'plastic', [x, yf - (z > nz ? 0.0025 : -0.0005), z], [0, -1, 0], [[0, 0.011], [0.005, 0.011], [0.0075, 0.008]], 14, lin(k)));
        }
        probes.push({ name: 'height', size: 'h', value: H, range: KK.minifridge.h });
        meta = { mount: 'floor', clearance: { front: 0.6, back: 0, side: 0 }, surfaces: [{ rect: [x0 + 0.04, yf + 0.06, x1 - 0.04, yb - 0.04], z: H }] };
        break;
      }
      case 'coffee': {
        // a pour-over brewer: the base with warmers, the tower at the back, the head over the brew
        // station, the funnel, glass carafes on the warmers
        const zb = 0.06, nw = W > 0.48 ? 3 : 2, ww = W / nw, ty = yb - 0.17, kB = lin(s.colors.appliance === 0xf0f0ec ? 0x1e1e20 : s.colors.appliance);
        box('base', 'powder', x0, x1, yf, yb, 0, zb, N(0.006, 0), kB);
        box('tower', 'stainless', x0, x1, ty, yb, zb, H, N(0.006, 0), kS);
        box('head', 'stainless', x0, x0 + ww, yf + 0.05, ty, H - 0.1, H, N(0.006, 0), kS);
        if (hi) box('head.switch', 'plastic', x0 + ww + 0.02, x0 + ww + 0.06, ty - 0.004, ty, H - 0.09, H - 0.06, 0, lin(0xc83a2a), SHARP);
        const cy = (yf + 0.05 + ty) / 2, bx = x0 + ww / 2;
        if (hi) { // (its name on the head, a lamp and switch for each warmer, a water lid on top, a brewed-at card)
          F.words(m, 'head.text', 'gloss', ['MORNING BELL', 'BREWMASTER', 'DAYBREAK'][Math.abs(s.colors.seed | 0) % 3], bx, H - 0.05, 0.02, yf + 0.0465, yf + 0.0505, lin(0x8a2a20), { wide: ww - 0.05, mid: 1 });
          for (let i = 0; i < nw; i++) { const x = x0 + (i + 0.5) * ww; box('base.switch', 'plastic', x - 0.02, x + 0.008, yf - 0.0035, yf + 0.001, 0.02, 0.036, 0, lin(0x5a5e62), SHARP); box('base.lamp', 'lamp', x + 0.02, x + 0.03, yf - 0.0035, yf + 0.001, 0.023, 0.033, 0, lin(0xff8a3a), SHARP); }
          box('tower.lid', 'plastic', x1 - ww + 0.02, x1 - 0.03, ty + 0.03, yb - 0.03, H - 0.002, H + 0.005, 0.0015, kDark);
        }
        lathe('basket', 'plastic', [bx, cy, H - 0.18], [0, 0, 1], [[0, 0.035], [0.05, 0.07], [0.072, 0.08], [0.076, 0.08]], N(18, 8), kDark);
        box('basket.handle', 'plastic', bx - 0.015, bx + 0.015, yf + 0.0, cy - 0.06, H - 0.14, H - 0.11, N(0.005, 0), kDark, { as: { joint: true } });
        box('basket.rail', 'stainless', x0 + 0.01, x0 + ww - 0.01, cy - 0.01, cy + 0.01, H - 0.104, H - 0.1, 0, kS, { as: { joint: true, sharp: true } });
        rod('basket.hanger', 'stainless', [bx, cy + 0.07, H - 0.105], [bx, cy + 0.07, H - 0.17], 0.006, kS, { n: N(8, 4) });
        for (let i = 0; i < nw; i++) {
          const x = x0 + (i + 0.5) * ww;
          lathe('warmer.' + i, 'iron', [x, cy, zb], [0, 0, 1], [[0, 0.075], [0.006, 0.075]], N(18, 6), kDark);
          // a carafe on every warmer but the last (left off on the counter elsewhere)
          if (i === nw - 1 && R() < 0.4) continue;
          const z = zb + 0.006, kLid = lin(i === nw - 1 ? 0xd06a1a : 0x1e1e20);
          lathe('pot.' + i, 'glass', [x, cy, z], [0, 0, 1], hi ? [[0.06, 0.075], [0.08, 0.075], [0.13, 0.05], [0.165, 0.045]] : [[0, 0.055], [0.02, 0.075], [0.08, 0.075], [0.13, 0.05], [0.165, 0.045]], N(18, 8), lin(0xd8e8e8), { as: { solid: false, sharp: true } });
          if (hi) lathe('pot.' + i + '.coffee', 'food', [x, cy, z], [0, 0, 1], [[0, 0.055], [0.02, 0.0742], [0.0602, 0.0742]], 18, lin(0x3a2012));
          lathe('pot.' + i + '.lid', 'plastic', [x, cy, z + 0.165], [0, 0, 1], [[0, 0.048], [0.025, 0.045], [0.03, 0.02]], N(16, 6), kLid);
          if (!hi) box('pot.' + i + '.handle', 'plastic', x - 0.012, x + 0.012, cy - 0.11, cy - 0.075, z + 0.06, z + 0.16, 0, kLid, { as: { joint: true } });
          else { m.as('pot.' + i + '.handle', 'plastic', () => K.sweepPath(m, [[0.046, 0.158], [0.082, 0.16], [0.102, 0.142], [0.104, 0.1], [0.094, 0.062], [0.078, 0.052]].map(([a, h]) => [x, cy - a, z + h]), K.rrect(0.02, 0.009, 0.003, 2), kLid, [1, 0, 0]), { joint: true }); lathe('pot.' + i + '.band', 'chrome', [x, cy, z + 0.128], [0, 0, 1], [[0, 0.0518], [0.0005, 0.0535], [0.011, 0.0505], [0.0115, 0.0485]], 18, kC); }
        }
        probes.push({ name: 'height', size: 'h', value: H, range: KK.coffee.h });
        meta = { mount: 'counter', clearance: { front: 0.5, back: 0, side: 0 } };
        break;
      }
      case 'timeclock': {
        // the clock in the middle, a card rack on the wall each side: a back plate, rows of
        // pockets, cards standing in them
        const z0 = 1.0, cw = 0.22, rw = (W - cw) / 2 - 0.02, kCl = lin(pick([0xe8e4da, 0x2e3032, 0xc8c2b0], R)), kR = lin(s.colors.body);
        const cz0 = z0 + H * 0.3, cz1 = cz0 + 0.27;
        box('clock', 'plastic', -cw / 2, cw / 2, yb - D, yb, cz0, cz1, N(0.012, 0), kCl, WALL);
        if (hi) { // (its hours round the dial, a panel with the slot's arrow, IN and OUT over the racks, a name line on each card below)
          if (s.clock !== 'digital') for (let q = 0; q < 12; q++) { const t = (q * Math.PI) / 6, big = q % 3 === 0, r0 = big ? 0.05 : 0.057, u = [Math.cos(t), 0, Math.sin(t)], c0 = [((r0 + 0.067) / 2) * u[0], yb - D - 0.0045, cz1 - 0.1 + ((r0 + 0.067) / 2) * u[2]]; m.as('clock.face.tick', 'plastic', () => rbox(m, c0, u, (0.067 - r0) / 2, [0, 1, 0], 0.0017, [-u[2], 0, u[0]], big ? 0.0022 : 0.0018, 0, kDark), { sharp: true, joint: true }); }
          F.words(m, 'clock.text', 'plastic', 'PUNCH HERE', 0, cz0 + 0.028, 0.02, yb - D - 0.0036, yb - D + 0.0004, lin(0xb03028), { wide: 0.15 });
        }
        if (hi) box('clock.slot', 'plastic', -0.05, 0.05, yb - D + 0.025, yb - D + 0.045, cz1, cz1 + 0.004, 0, kDark, SHARP);
        if (s.clock === 'digital') {
          box('clock.face', 'screen', -0.07, 0.07, yb - D - 0.003, yb - D, cz1 - 0.1, cz1 - 0.04, 0, lin(0xd04a2a), SHARP);
        } else {
          lathe('clock.face', 'gloss', [0, yb - D, cz1 - 0.1], [0, -1, 0], [[0, 0.075], [0.004, 0.075]], N(24, 8), kWhite);
          if (hi) for (const [a, l, j] of [[0.8, 0.05, 0], [2.2, 0.065, 1]]) m.as('clock.face.hand.' + j, 'plastic', () => rbox(m, [(Math.cos(a) * l) / 2, yb - D - 0.006 - j * 0.004, cz1 - 0.1 + (Math.sin(a) * l) / 2], [Math.cos(a), 0, Math.sin(a)], l / 2, [0, 1, 0], 0.002, [-Math.sin(a), 0, Math.cos(a)], 0.0017, 0, kDark), { sharp: true, joint: true });
        }
        const rows = Math.max(2, Math.floor((H - 0.06) / 0.17)), rh = (H - 0.04) / rows, rd = 0.045;
        for (const [a, b, q] of [[x0 + 0.01, x0 + 0.01 + rw, 0], [x1 - 0.01 - rw, x1 - 0.01, 1]]) {
          box('rack.' + q, 'powder', a, b, yb - 0.008, yb, z0, z0 + H, N(0.003, 0), kR, WALL);
          if (hi) F.words(m, 'rack.text.' + q, 'plastic', q ? 'OUT' : 'IN', (a + b) / 2, z0 + 0.02 + 0.018, 0.036, yb - rd - 0.0036, yb - rd + 0.0004, lin(0xf0ece0), { wide: (b - a) * 0.8 });
          if (!hi) { box('rack.pocket.' + q, 'powder', a, b, yb - rd, yb - 0.008, z0 + 0.02, z0 + H - 0.02, 0, kR, SHARP); continue; }
          for (let r = 0; r < rows; r++) {
            const zr = z0 + 0.02 + r * rh;
            box('rack.pocket.' + q + '.' + r, 'powder', a, b, yb - rd, yb - 0.008, zr, zr + 0.004, 0, kR, SHARP);
            box('rack.pocket.' + q + '.' + r + '.lip', 'powder', a, b, yb - rd, yb - rd + 0.004, zr + 0.004, zr + 0.07, 0, kR, SHARP);
            // cards: one in most slots, standing on the pocket's floor against the back plate
            const nc = Math.max(1, Math.floor((b - a) / 0.095));
            for (let c = 0; c < nc; c++) {
              if (hi ? R() < 0.25 : c % nc !== 0) continue;
              const cx0 = a + 0.008 + c * ((b - a - 0.016) / nc), cx1 = cx0 + (b - a - 0.016) / nc - 0.012;
              if (hi) box('card', 'paper', cx0, cx1, yb - 0.012, yb - 0.0085, zr + 0.004, zr + 0.18 - (hi ? (c + r) % 3 * 0.006 : 0), 0, kWhite, SHARP);
              if (hi && Math.min(rh, 0.18) > 0.12) for (const [e, f, g] of [[Math.min(rh, 0.176) - 0.016, 0.008, 1], [Math.min(rh, 0.176) - 0.034, 0.0036, 0], [Math.min(rh, 0.176) - 0.046, 0.0036, 0], [Math.min(rh, 0.176) - 0.058, 0.0036, 0]]) box('card.line', 'paper', cx0 + 0.008, g ? cx1 - 0.008 : cx1 - 0.012 - ((c * 7 + r * 3) % 4) * 0.006, yb - 0.0135, yb - 0.0099, zr + e - f, zr + e, 0, lin(g ? 0xb03028 : 0x4a5a78), SHARP);
              else box('card', 'paper', a + 0.008, b - 0.008, yb - 0.012, yb - 0.0085, zr + 0.004, zr + 0.18, 0, kWhite, SHARP);
            }
          }
        }
        probes.push({ name: 'height', size: 'h', value: H, range: KK.timeclock.h });
        meta = { wall: true, mount: 'wall', clearance: { front: 0.7, back: 0, side: 0 } };
        break;
      }
      default: {
        // a notice board: the frame, cork with pinned sheets, or a whiteboard with its tray and markers
        const z0 = 1.0, z1 = z0 + H, fw = 0.025, cork = s.board === 'cork', kF = lin(cork ? 0xb57d3e : 0xc4c8cc), fMat = cork ? 'oak' : 'aluminum';
        if (!hi) {
          // (far off: the board as one slab, and the tray)
          box('panel', cork ? 'cork' : 'gloss', x0, x1, yb - D, yb, z0, z1, 0, cork ? lin(0xc89a6a) : kWhite, WALLSHARP);
          if (!cork) box('tray', 'aluminum', x0 + 0.1, x1 - 0.1, yb - D - 0.045, yb, z0 - 0.025, z0, 0, kS, WALL);
          probes.push({ name: 'height', size: 'h', value: H, range: KK.board.h });
          meta = { wall: true, mount: 'wall', clearance: { front: 0.5, back: 0, side: 0 } };
          break;
        }
        box('panel', cork ? 'cork' : 'gloss', x0 + fw, x1 - fw, yb - 0.012, yb, z0 + fw, z1 - fw, 0, cork ? lin(0xc89a6a) : kWhite, WALLSHARP);
        box('frame.top', fMat, x0, x1, yb - D, yb, z1 - fw, z1, N(0.004, 0), kF, WALL);
        box('frame.bottom', fMat, x0, x1, yb - D, yb, z0, z0 + fw, N(0.004, 0), kF, WALL);
        box('frame.l', fMat, x0, x0 + fw, yb - D, yb, z0 + fw, z1 - fw, N(0.004, 0), kF, WALL);
        box('frame.r', fMat, x1 - fw, x1, yb - D, yb, z0 + fw, z1 - fw, N(0.004, 0), kF, WALL);
        if (cork) {
          // sheets pinned on, each with a pin at its top
          const n = Math.max(1, Math.floor((W - 2 * fw - 0.04) / 0.26)), slot = (W - 2 * fw - 0.04) / n;
          for (let i = 0; i < n; i++) {
            const sw = Math.min(slot - 0.03, 0.18 + R() * 0.06), sh = Math.min(H - 2 * fw - 0.06, 0.2 + R() * 0.08), cx = x0 + fw + 0.02 + slot * (i + 0.5), cz = z0 + fw + 0.03 + sh / 2 + R() * Math.max(0, H - 2 * fw - 0.06 - sh);
            if (!hi) break;
            const ax = hi ? cx - sw / 2 : x0 + fw + 0.02, bx = hi ? cx + sw / 2 : x1 - fw - 0.02, az = hi ? cz - sh / 2 : z0 + fw + 0.02, bz = hi ? cz + sh / 2 : z1 - fw - 0.02;
            box('sheet.' + i, 'paper', ax, bx, yb - 0.0152, yb - 0.012, az, bz, 0, lin(pick(PAPER, R)), SHARP);
            { // (what it says: a heading, then a table, a list or a picture with its tear-off tabs)
              const Q = Math.abs((s.colors.seed | 0) + i * 5), w = bx - ax, HD = ['SCHEDULE', 'NOTICE', 'WASH HANDS', 'FOR SALE', 'STAFF PICNIC', 'SAFETY FIRST', 'LOST CAT', 'PAY DAYS'][Q % 8], y1 = yb - 0.0149, y0 = yb - 0.0182, kH = lin([0xb03028, 0x24508a, 0x2a2a2c][Q % 3]), put = (n, a, b, c, d, k) => box(n, 'paper', a, b, y0, y1, c, d, 0, k, SHARP), kI = lin(0x6a707a), zt2 = bz - 0.058;
              F.words(m, 'sheet.text', 'paper', HD, cx, zt2, 0.022, y0, y1, kH, { wide: w - 0.035 });
              if (Q % 8 === 3 || Q % 8 === 6) { put('sheet.pic', ax + 0.03, bx - 0.03, az + 0.06, zt2 - 0.025, lin(Q % 8 === 6 ? 0xc89a5a : 0x7aa0c0)); { // (the cat, ears up; or the sofa somebody is selling)
                const pz = (az + 0.06 + zt2 - 0.025) / 2, g = Math.min(1, (zt2 - 0.085 - az) / 0.075), y2 = y0 - 0.0028, bit = (a, b, c, d, k, t = 0) => box('sheet.what', 'paper', cx + a * g, cx + b * g, y2 - t, y0 + 0.0006, pz + c * g, pz + d * g, 0, lin(k), SHARP);
                if (Q % 8 === 6) { lathe('sheet.what', 'paper', [cx, y0 + 0.0006, pz - 0.004 * g], [0, -1, 0], [[0, 0.024 * g], [0.0034, 0.0235 * g]], 16, lin(0x3a3634)); for (const e of [-1, 1]) { m.as('sheet.what', 'paper', () => rbox(m, [cx + e * 0.0145 * g, y0 - 0.0012, pz + 0.0165 * g], [0.8, 0, e * 0.6], 0.0075 * g, [0, 1, 0], 0.0018, [-e * 0.6, 0, 0.8], 0.0075 * g, 0, lin(0x3a3634)), { sharp: true, joint: true }); bit(e * 0.009 - 0.0035, e * 0.009 + 0.0035, -0.002, 0.004, 0xd8e070, 0.0028); } bit(-0.0025, 0.0025, -0.012, -0.0085, 0xe0a0a0, 0.0028); }
                else { bit(-0.034, 0.034, -0.012, 0.0, 0x8a3a34); bit(-0.029, 0.029, 0.0004, 0.018, 0xa04a40); for (const e of [-1, 1]) { bit(e * 0.0385 - 0.004, e * 0.0385 + 0.004, -0.012, 0.009, 0x8a3a34); bit(e * 0.03 - 0.002, e * 0.03 + 0.002, -0.018, -0.0125, 0x2a2420); } }
              }
              for (let q = 1; q < 6; q++) put('sheet.line', ax + (w * q) / 6 - 0.0014, ax + (w * q) / 6 + 0.0014, az + 0.003, az + 0.036, kI); put('sheet.line', ax + 0.03, bx - 0.03, az + 0.045, az + 0.049, kI); }
              else if (Q % 8 === 0 || Q % 8 === 7) { const c = az + 0.02, d = zt2 - 0.022, a = ax + 0.018, b = bx - 0.018; for (let q = 0; q < 6; q++) put('sheet.line', a, b, c + ((d - c) * q) / 5 - 0.0014, c + ((d - c) * q) / 5 + 0.0014, kI); for (let q = 0; q < 4; q++) box('sheet.rule', 'paper', a + ((b - a) * q) / 3 - 0.0014, a + ((b - a) * q) / 3 + 0.0014, y0 - 0.0006, y1 - 0.0004, c, d, 0, kI, SHARP); for (let q = 0; q < 5; q++) { const x = a + ((b - a) * ((q * 2) % 3 + 0.5)) / 3, z = c + ((d - c) * (q + 0.5)) / 5; put('sheet.mark', x - 0.014, x + 0.014, z - 0.003, z + 0.003, kH); } }
              else { const d = zt2 - 0.028, n9 = Math.floor((d - az - 0.015) / 0.017); for (let q = 0; q < n9; q++) put('sheet.line', ax + 0.02, bx - 0.02 - (q % 4 === 3 ? w * 0.35 : (q * 7 % 3) * 0.006), d - q * 0.017 - 0.0016, d - q * 0.017 + 0.0016, kI); }
            }
            if (hi) lathe('pin.' + i, 'plastic', [cx, yb - 0.0152, cz + sh / 2 - 0.02], [0, -1, 0], [[0, 0.006], [0.006, 0.006], [0.01, 0.004]], 8, lin(pick([0xc83a2a, 0x2a6ac8, 0xe8c83a, 0x2a9a4a], R)));
          }

        } else {
          box('tray', 'aluminum', x0 + 0.1, x1 - 0.1, yb - D - 0.045, yb, z0 - 0.025, z0, N(0.003, 0), kS, WALL);
          if (hi) { // what somebody wrote on it: a heading, its line, a list
            const T9 = [['TO DO', 'ORDER PAPER', 'FIX THE BACK DOOR', 'CALL THE PLUMBER', 'INVENTORY FRIDAY'], ['THIS WEEK', 'MON DELIVERY 8.00', 'WED STAFF MEETING', 'THU WINDOWS', 'SAT EARLY CLOSE'], ['REMINDERS', 'LOCK THE SAFE', 'LIGHTS OFF LAST', 'NO DRINKS HERE', 'SMILE'], ['SCHEDULE', 'ANA 8 TO 4', 'BEN 10 TO 6', 'CARLA 12 TO 8', 'DEV OFF']][(s.colors.seed | 0) % 4], top = z1 - fw - 0.05, hh = Math.min(0.07, H * 0.11), wm = W - 2 * fw - 0.14, xa = x0 + fw + 0.06, KW = [0x1e3a8a, 0x1e1e20, 0x1e1e20, 0xb82a22, 0x1e1e20];
            T9.forEach((t, i) => { const h = i ? hh * 0.72 : hh, wd = Math.min(wm, F.wordsWide(t, h)), z = top - hh - (i ? i * hh * 1.35 + 0.02 : 0); if (z > z0 + fw + 0.03) F.words(m, 'writing', 'gloss', t, xa + wd / 2, z, h, yb - 0.0154, yb - 0.0116, lin(KW[(i + (s.colors.seed | 0)) % 5]), { wide: wd }); });
            box('writing', 'gloss', xa, xa + Math.min(wm, F.wordsWide(T9[0], hh)), yb - 0.0154, yb - 0.0116, top - hh - 0.02, top - hh - 0.014, 0, lin(0xb82a22), SHARP);
          }
          for (let i = 0; i < 2; i++) {
            const mx = x0 + 0.2 + i * 0.16;
            rod('marker.' + i, 'plastic', [mx, yb - D - 0.022, z0 + 0.009], [mx + 0.13, yb - D - 0.022, z0 + 0.009], 0.009, lin(pick([0x1e1e20, 0x2a4ac8, 0xc83a2a, 0x2a9a4a], R)), { n: N(10, 4) });
          }
        }
        probes.push({ name: 'height', size: 'h', value: H, range: KK.board.h });
        meta = { wall: true, mount: 'wall', clearance: { front: 0.5, back: 0, side: 0 } };
      }
    }
    return Object.assign(meta, { probes });
  }
})();
