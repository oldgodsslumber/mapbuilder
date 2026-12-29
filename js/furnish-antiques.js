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
    budget: (s) => ({ l0: 9000, l1: 600 }),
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
        quiltrack: ['end', 'rail', 'quilt'],
        wrapped: ['body', 'foot'],
      }[s.kind];
    },
    build: (s, lod, m) => buildCase(s, lod, m),
  });

  function buildCase(s, lod, m) {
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
          box('quilt.' + j, 'fabric', qa, qb, y - 0.03, y + 0.03, zt, zt + 0.012, N(0.004, 0), kq);
          box('quilt.' + j + '.front', 'fabric', qa, qb, y - 0.042, y - 0.03, zl, zt + 0.012, N(0.004, 0), kq);
          box('quilt.' + j + '.back', 'fabric', qa, qb, y + 0.03, y + 0.042, zl + 0.08, zt + 0.012, N(0.004, 0), kq);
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
    budget: (s) => ({ l0: 9000, l1: 900 }),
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
    if (s.kind === 'platerail') {
      const zs = 0.08, zt = zs + 0.02;
      box('shelf', 'walnut', x0, x1, yb - D, yb, zs, zt, N(0.004, 0), lin(s.colors.frame === 0xb8923a ? 0x6a4a2e : s.colors.frame), WL);
      for (const [i, x] of [[0, x0 + 0.12], [1, x1 - 0.12]]) box('bracket.' + i, 'walnut', x - 0.015, x + 0.015, yb - D + 0.03, yb, 0, zs, N(0.003, 0), lin(0x3a2418), WL);
      box('shelf.lip', 'walnut', x0, x1, yb - D, yb - D + 0.012, zt, zt + 0.03, 0, lin(0x3a2418));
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
        const kc = lin(pick([0x3a2418, 0x6a4a2e, 0xb8923a, 0x1e1e20, 0xe8dcc0], RS));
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
    budget: (s) => (s.kind === 'armor' ? { l0: 26000, l1: 2600 } : s.kind === 'figurehead' || s.kind === 'carousel' ? { l0: 12000, l1: 1200 } : { l0: 9000, l1: 700 }),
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
    switch (s.kind) {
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
