// Beds for the furniture catalog's homes (HOME_FURNITURE_LIST.md 2): `homebed`, eleven frames (one a water bed) with real
// bedding on them (a duvet, a quilt, a tucked blanket and a throw, a spread to the floor, or left unmade), and
// `kidbed`, the children's (bunk, loft over a desk, toddler, crib). Head toward +y (the wall), foot
// toward -y; the daybed lies along the wall. Loads after js/furnish-homekit.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB, F = MB.furnish, K = MB.meshkit, { lin } = K, { pick, SHARP } = F;

  const SIZE = { twin: [0.99, 1.91], full: [1.37, 1.91], queen: [1.52, 2.03], king: [1.93, 2.03] };
  const CLOTH = [0xe8e4dc, 0xd8dce4, 0x3a4a6a, 0x8a9a8a, 0xc8b8a8, 0x6a3a3a, 0x9ab0b8, 0xc89a5a, 0x4a5a4a, 0xb88a8a, 0x5a5e66];
  const PALE = [0xf6f4f0, 0xf0ece2, 0xe6ecf0, 0xf4eae6];
  const PAINT = [0xf0eee8, 0xe6e2d8, 0x8a9a8c, 0x2f3e52, 0xb8c4c4, 0x3a3c40];
  const WOOD = ['walnut', 'cherry', 'honey', 'espresso', 'whiteoak', 'natural'];
  const only = (s, slot, kinds, rest) => s[slot] !== undefined && s.kind !== undefined && !kinds.includes(s.kind) && s[slot] !== rest;
  // colors of bedding: a main one, a second to go with it
  const two = (r) => { const a = pick(CLOTH, r); let b = pick([...PALE, ...CLOTH], r); if (b === a) b = PALE[0]; return [a, b]; };
  // color(i, j, x, v) for a cloth: pattern over cells of about c metres
  const pattern = (kind, a, b, d, c = 0.14) => {
    const A = lin(a), B = lin(b), C = lin(d), g = (v) => Math.floor(v / c + 100);
    if (kind === 'stripe') return (i, j, x) => (g(x) % 2 ? B : A);
    if (kind === 'check') return (i, j, x, v) => { const p = g(x) % 2, q = g(v) % 2; return p && q ? B : p || q ? A.map((e, n) => (e + B[n]) / 2) : A; };
    if (kind === 'patch') return (i, j, x, v) => { const p = g(x), q = g(v), h = Math.abs(Math.sin(p * 12.9 + q * 78.2) * 43758.5) % 1; return (p + q) % 2 ? B : h < 0.4 ? A : h < 0.7 ? C : A.map((e, n) => (e + C[n]) / 2); };
    if (kind === 'border') return (i, j, x, v, W, L) => (Math.abs(x) > W || v > L ? B : A);
    return () => A;
  };

  const KIND = {
    panel: [1.05, 1.3], post: [1.9, 2.1], spindle: [1.05, 1.25], sleigh: [1.0, 1.15], iron: [1.1, 1.3], platform: [0.85, 1.05], tufted: [1.15, 1.35], bookcase: [0.95, 1.1], frame: [0.66, 0.74], daybed: [0.95, 1.05], water: [1.22, 1.4],
  };
  const WOODS = ['panel', 'post', 'spindle', 'sleigh', 'platform', 'bookcase', 'daybed', 'water'], FOOTED = ['panel', 'post', 'spindle', 'sleigh', 'iron'];
  const EDGE = 0.055; // (the rail and what hangs over it, each side of the mattress)
  const HEAD = { panel: 0.06, post: 0.09, spindle: 0.06, sleigh: 0.17, iron: 0.05, platform: 0.06, tufted: 0.1, bookcase: 0.24, frame: 0.02, water: 0.27 };
  const FOOT = { panel: 0.05, post: 0.09, spindle: 0.06, sleigh: 0.15, iron: 0.05, platform: 0.08, tufted: 0.09, bookcase: 0.08, frame: 0.05, water: 0.1 };
  F.family({
    id: 'homebed', name: 'Home beds', kind: 'bed',
    budget: { l0: 16000, l1: 1400 },
    slots: {
      kind: Object.keys(KIND), size: ['twin', 'full', 'queen', 'king'], finish: ['wood', 'painted'],
      bedding: ['duvet', 'quilt', 'blanket', 'spread', 'unmade'], cover: ['plain', 'stripe', 'check', 'patch', 'border'], pillows: ['flat', 'shams', 'stacked'],
    },
    dims: {
      w: (s) => { const w = s.kind === 'daybed' ? 2.05 : SIZE[s.size][0] + 2 * EDGE + (s.kind === 'post' ? 0.03 : 0); return [w, w]; },
      d: (s) => { const d = s.kind === 'daybed' ? 1.08 : SIZE[s.size][1] + HEAD[s.kind] + FOOT[s.kind]; return [d, d]; },
      h: (s) => KIND[s.kind],
    },
    rules(s) {
      const out = [];
      if (only(s, 'finish', WOODS, 'wood')) out.push('no painted wood in an iron, upholstered or bare-framed bed (wood as a placeholder)');
      if (s.kind === 'daybed' && s.size !== undefined && s.size !== 'twin') out.push('a daybed is a twin');
      if (s.size === 'king' && ['spindle', 'iron', 'bookcase', 'frame'].includes(s.kind)) out.push('a king has a panel, post, sleigh, platform or upholstered bed');
      if (s.kind === 'water' && s.size !== undefined && !['queen', 'king'].includes(s.size)) out.push('a water bed is a queen or a king'); if (s.kind === 'water' && s.bedding !== undefined && !['blanket', 'unmade'].includes(s.bedding)) out.push('a water bed is made up inside its rails: a blanket tucked in, or left unmade');
      if (s.bedding !== undefined && s.cover !== undefined && (s.cover === 'patch') !== (s.bedding === 'quilt')) out.push('a quilt is patchwork, and only a quilt');
      if (s.kind === 'daybed' && s.bedding !== undefined && !['quilt', 'spread'].includes(s.bedding)) out.push('a daybed is made up with a quilt or a spread');
      if (s.pillows === 'shams' && ['frame', 'iron', 'daybed'].includes(s.kind)) out.push('shams stand against a solid headboard');
      if (s.pillows !== undefined && s.pillows !== 'flat' && s.bedding === 'unmade') out.push('an unmade bed has its pillows lying anyhow (flat)');
      return out;
    },
    bad: [{ kind: 'iron', size: 'king' }, { kind: 'daybed', bedding: 'duvet' }],
    styles: {
      colonial: { kind: ['panel', 'post', 'spindle', 'sleigh', 'daybed', 'tufted'], bedding: ['duvet', 'quilt', 'spread', 'blanket'], cover: ['plain', 'stripe', 'patch', 'border'] },
      farmhouse: { kind: ['panel', 'spindle', 'iron', 'daybed'], bedding: ['duvet', 'quilt', 'quilt', 'blanket', 'unmade'], cover: ['plain', 'check', 'patch', 'stripe'] },
      midcentury: { kind: ['platform', 'bookcase', 'panel', 'frame'], finish: ['wood'], bedding: ['blanket', 'duvet', 'unmade'], cover: ['plain', 'stripe', 'border'] },
      modern: { kind: ['platform', 'tufted', 'bookcase', 'frame'], bedding: ['duvet', 'duvet', 'blanket', 'unmade'], cover: ['plain', 'plain', 'stripe', 'border'] },
      dated: { kind: ['panel', 'sleigh', 'bookcase', 'frame', 'water'], bedding: ['spread', 'duvet', 'blanket', 'unmade'], cover: ['plain', 'check', 'stripe', 'border'] },
    },
    palette(s, r) {
      const [a, b] = two(r);
      return { wood: s.finish === 'painted' ? pick(PAINT, r) : F.STAIN[pick(WOOD, r)], cover: a, cover2: b, cover3: pick(CLOTH, r), sheet: pick(PALE, r), throw: pick(CLOTH, r), uph: pick([0x8a8478, 0x5a6670, 0xc8bca8, 0x2f3e52, 0x5a6a5a, 0x9a8a80], r), iron: pick([0x1e1e20, 0x1e1e20, 0xe8e6e0, 0x4a4238], r), seed: Math.floor(r() * 1e9) };
    },
    details: (s) => ['mattress', 'cover', 'pillow', ...({
      panel: ['headboard', 'footboard', 'rail'], post: ['post', 'headboard', 'tester', 'rail'], spindle: ['headboard', 'spindle', 'rail'], sleigh: ['headboard', 'footboard', 'rail'], iron: ['headboard', 'footboard', 'knob', 'rail'],
      platform: ['headboard', 'base', 'plinth'], tufted: ['headboard', 'button', 'base', 'leg'], bookcase: ['headboard', 'book', 'base', 'leg'], frame: ['frame', 'leg', 'box'], daybed: ['back', 'end', 'rail'], water: ['headboard', 'mirror', 'base', 'pad', 'plinth'],
    }[s.kind]), s.bedding === 'blanket' && 'throw', s.bedding === 'unmade' && 'heap'],
    build: (s, lod, m) => (s.kind === 'daybed' ? buildDay(s, lod, m) : buildBed(s, lod, m)),
  });

  // the bedding on a mattress: hw its half width, y0 its head end, y1 its foot, z its top; open: nothing stands at
  // the foot; floor: how far down a spread may go; wide: outside of what the bedding hangs over
  function dress(s, T, o) {
    const { N, drape, pillow } = T, { hw, y0, y1, z, open, wide, foot } = o, rnd = F.rng(s.colors.seed | 0), c = s.colors, fab = 'fabric';
    const kS = lin(c.sheet), un = s.bedding === 'unmade', top = y0 - (s.pillows === 'shams' ? 0.79 : 0.5), ph = rnd() * 6;
    const base = pattern(s.cover, c.cover, c.cover2, c.cover3), kind = s.bedding;
    const puffy = (amp, f) => (x, y) => amp * (0.5 + 0.35 * Math.sin(x * f + ph) * Math.cos(y * f * 0.8) + 0.15 * Math.sin((x + y) * f * 1.7 + ph));
    const quilted = (x, y) => 0.004 * Math.abs(Math.sin((x * Math.PI) / 0.14) * Math.sin((y * Math.PI) / 0.14));
    // (the sheet turned back over the cover's head edge)
    const turn = (n) => (i, j, x, v) => (v < n ? kS : base(i, j, x, v, hw - 0.12, (kind === 'spread' ? y0 : top) - y1 - 0.16));
    const ins = o.inside, fall = (d) => (ins ? 0.08 : d), over = ins ? { hw: hw + 0.002, R: 0.03 } : { hw: wide + 0.004, R: 0.035 },  cells = (n) => Math.max(2, Math.round((2 * hw) / n));
    if (kind === 'duvet') drape('cover', fab, { ...over, y0: top, y1: open ? foot : y1 + 0.01, z: z - 0.002, t: 0.03, ds: 0.27, df: open ? 0.27 : 0, wave: 0.006, puff: puffy(0.022, 7), nx: s.cover === 'plain' ? 12 : cells(0.14), ny: 14, color: turn(0.16) });
    else if (kind === 'quilt') drape('cover', fab, { ...over, y0: top, y1: open ? foot : y1 + 0.01, z: z - 0.002, t: 0.014, ds: 0.3, df: open ? 0.3 : 0, wave: 0.005, puff: quilted, nx: cells(0.14), ny: 11, color: turn(0) });
    else if (kind === 'spread') drape('cover', fab, { ...over, y0: y0 - 0.03, y1: open ? foot : y1 + 0.01, z: z - 0.002, t: 0.008, ds: o.floor, df: open ? o.floor : 0, wave: 0.009, nd: 4, nx: s.cover === 'plain' ? 8 : cells(0.14), ny: 16, puff: (x, y) => (y > y0 - 0.46 ? 0.004 : 0), color: turn(0) });
    else if (kind === 'blanket') {
      drape('cover', fab, { hw: hw + 0.003, R: 0.03, y0: top, y1: y1 - 0.003, z: z - 0.002, t: 0.008, ds: o.tuck, df: o.tuck, nx: s.cover === 'plain' ? 8 : cells(0.14), ny: 14, nd: 1, puff: puffy(0.004, 5), color: turn(0.2) });
      const L = y0 - y1, a = y1 + L * 0.12, b = y1 + L * 0.36;
      drape('throw', fab, { ...over, hw: over.hw + (ins ? 0.0045 : 0), y0: b, y1: a, z: z + 0.007, t: 0.012, ds: fall(0.24), wave: 0.006, nx: 10, ny: 6, puff: puffy(0.008, 9), color: lin(c.throw) });
    } else {
      // (thrown back toward the foot in a heap, the sheet left showing)
      const mid = y0 - (y0 - y1) * (0.42 + rnd() * 0.12);
      drape('cover', fab, { ...over, y0: mid, y1: open ? foot : y1 + 0.01, z: z - 0.002, t: 0.03, ds: fall(0.27), df: open ? fall(0.27) : 0, wave: 0.012, puff: (x, y) => puffy(0.045, 8)(x, y) * Math.max(0, Math.min(1, (mid - 0.36 - y) / 0.2)), nx: 12, ny: 12, color: (i, j, x, v) => base(i, j, x, v, hw - 0.12, 9) });
      const sk = 0.1 + rnd() * 0.12, u = K.unit([1, sk, 0]);
      pillow('heap', fab, [hw * 0.05, mid - 0.16, z + 0.088], u, [-u[1], u[0], 0], hw * 0.93, 0.27, 0.075, (i, j) => (j > 4 ? kS : lin(c.cover)), { n: N(10, 2) });
    }
    // ---- the pillows: one or two sleeping pillows flat, shams standing behind them, or stacked two deep
    const n = hw < 0.6 ? 1 : 2, pw = Math.min(0.36, (hw * 2 - 0.06) / n / 2 - 0.01), P = (i) => (i - (n - 1) / 2) * (pw * 2 + 0.02), under = kind === 'spread' ? 0.012 : 0;
    const flat = (name, i, y, zz, k, tilt = 0) => { const u = K.unit([1, tilt, 0]); pillow(name, fab, [P(i), y, zz + 0.058], u, [-u[1], u[0], 0], pw, 0.225, 0.066, k); };
    const kP = kind === 'spread' && s.pillows === 'flat' ? lin(c.cover) : kS, yp = y0 - (un ? 0.36 : 0.26);
    for (let i = 0; i < n; i++) {
      if (s.pillows === 'shams') {
        const v = K.unit([0, 0.34, 0.94]), cz = z + under + 0.205;
        pillow('sham.' + i, fab, [P(i), y0 - 0.155, cz], [1, 0, 0], v, pw, 0.235, 0.07, lin(c.cover2));
        flat('pillow.' + i, i, y0 - 0.455, z + under, kS);
      } else { flat('pillow.' + i, i, yp, z + under, kP, un ? (rnd() - 0.5) * 0.42 : 0); if (s.pillows === 'stacked') flat('pillow.top.' + i, i, yp - 0.015, z + under + 0.115, lin(c.cover2), 0.03); }
    }
    if (s.pillows === 'shams' && hw > 0.6) pillow('pillow.small', fab, [0, y0 - 0.705, z + under + 0.11], [1, 0, 0], K.unit([0, 0.5, 0.866]), 0.2, 0.14, 0.05, lin(c.throw));
  }

  function buildBed(s, lod, m) {
    const hi = lod === 0, T = F.homeTools(m, hi), { box, lathe, rod, sheet, N, loft, lift } = T, kind = s.kind;
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2, [mw, ml] = SIZE[s.size], hw = mw / 2;
    const y0 = yb - HEAD[kind], y1 = y0 - ml, kW = lin(s.colors.wood), wm = s.finish === 'wood' ? 'oak' : 'gloss', AL = { grain: [1, 0, 0] }, UP = { grain: [0, 0, 1] }, FR = { grain: [0, 1, 0] };
    const low = kind === 'platform' || kind === 'bookcase', zM = { panel: 0.6, post: 0.66, spindle: 0.6, sleigh: 0.6, iron: 0.62, platform: 0.46, tufted: 0.58, bookcase: 0.5, frame: 0.6, water: 0.5 }[kind], zR = zM - 0.24, open = !FOOTED.includes(kind);
    const xr = hw + 0.012, wide = hw + 0.034, probes = [{ name: 'mattress top', x: 0, y: 0, range: [0.4, 0.86] }, { name: 'height', size: 'h', value: H, range: KIND[kind] }];
    if (kind !== 'water') box('mattress', 'fabric', -hw, hw, y1, y0, zM - 0.25, zM, N(0.035, 0), lin(s.colors.sheet));
    // side rails, and a slat deck's edge under the mattress
    const rails = (mat, k, za, zb, yA = y1, yB = y0) => { for (const e of [-1, 1]) box('rail.' + (e > 0 ? 1 : 0), mat, e > 0 ? xr : -wide, e > 0 ? wide : -xr, yA - 0.004, yB + 0.004, za, zb, N(0.004, 0), k, FR); box('deck', 'pine', -xr - 0.004, xr + 0.004, y1 + 0.02, y0 - 0.02, zM - 0.272, zM - 0.249, 0, lin(0xc8a878), SHARP); };
    const board = (name, ya, yb2, zt, z0, arch) => {
      // two posts, a rail over, a rail under and the panels between
      const px = 0.06, a = x0 + px, b = x1 - px, ym = (ya + yb2) / 2, np = s.size === 'twin' ? 2 : 3;
      for (const e of [-1, 1]) box(`${name}.post.${e > 0 ? 1 : 0}`, wm, e > 0 ? b : x0, e > 0 ? x1 : a, ya, yb2, 0, zt - 0.02, N(0.005, 0), kW, UP);
      if (hi) for (const e of [-1, 1]) lathe(`${name}.cap.${e > 0 ? 1 : 0}`, wm, [e * (W / 2 - px / 2), ym, zt - 0.021], [0, 0, 1], [[0, 0.024], [0.008, 0.026], [0.02, 0.014]], 14, kW);
      box(name + '.top', wm, a - 0.004, b + 0.004, ya + 0.004, yb2 - 0.004, zt - 0.13, zt - 0.035, N(0.008, 0), kW, AL); box(name + '.low', wm, a - 0.004, b + 0.004, ya + 0.006, yb2 - 0.006, z0, z0 + 0.12, N(0.004, 0), kW, AL);
      box(name, wm, a - 0.002, b + 0.002, ym - 0.008, ym + 0.008, z0 + 0.116, zt - 0.126, N(0.003, 0), kW, UP);
      if (hi) for (let i = 1; i < np; i++) { const x = a + ((b - a) * i) / np; box(`${name}.stile.${i}`, wm, x - 0.035, x + 0.035, ya + 0.007, yb2 - 0.007, z0 + 0.118, zt - 0.128, 0.004, kW, UP); }
      void arch;
    };
    if (kind === 'panel') { board('headboard', y0 + 0.004, yb, H, zR - 0.02); board('footboard', yf, y1 - 0.004, zM + 0.14, zR - 0.02); rails(wm, kW, zR - 0.03, zR + 0.14); }
    else if (kind === 'post' || kind === 'spindle') {
      const tall = kind === 'post', r = tall ? 0.038 : 0.026, py = [yb - r - 0.002, yf + r + 0.002], zh = tall ? 1.25 : H - 0.05, zf = tall ? zR + 0.2 : zM + 0.12, px = W / 2 - r - 0.002;
      const prof = (h) => (tall ? [[0, 0.024], [0.04, 0.034], [0.1, 0.028], [0.14, 0.038], [zR + 0.16, 0.038], [zR + 0.2, 0.026], [zR + 0.24, 0.036], [h * 0.62, 0.027], [h * 0.8, 0.021], [h - 0.09, 0.019], [h - 0.07, 0.026], [h - 0.045, 0.014], [h - 0.02, 0.022], [h, 0.008]] : [[0, 0.018], [0.05, 0.025], [zR + 0.14, 0.025], [zR + 0.18, 0.017], [zR + 0.22, 0.025], [h - 0.07, 0.021], [h - 0.05, 0.013], [h - 0.025, 0.025], [h - 0.004, 0.015], [h, 0.006]]);
      py.forEach((y, q) => { for (const e of [-1, 1]) lathe(`post.${q}.${e > 0 ? 1 : 0}`, wm, [e * px, y, 0], [0, 0, 1], prof(tall || !q ? H : zf + 0.06), N(16, 6), kW); });
      const bar = (nm, y, z, t = 0.022, dz = 0.035) => box(nm, wm, -px + (tall ? 0.022 : 0.01), px - (tall ? 0.022 : 0.01), y - t / 2, y + t / 2, z - dz, z + dz, N(0.008, 0), kW, AL);
      bar('headboard', py[0], zh - 0.09); bar('headboard.low', py[0], zR + 0.05, 0.024, 0.06); bar('footboard.low', py[1], zR + 0.05, 0.024, 0.06);
      if (tall) {
        // (a scrolled board at the head; the tester's rails round the top)
        const o = [[-px + 0.02, zR + 0.08], [px - 0.02, zR + 0.08], [px - 0.02, zh - 0.1], ...Array.from({ length: N(13, 5) }, (_, i) => { const u = 1 - (2 * (i + 1)) / N(14, 6); return [u * (px - 0.02), zh - 0.1 + 0.2 * Math.pow(Math.cos((u * Math.PI) / 2), 0.8)]; }), [-px + 0.02, zh - 0.1]];
        m.as('headboard.panel', wm, () => K.wood(m, [1, 0, 0], () => F.slab(m, { o: [0, py[0] + 0.0095, 0], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, hi ? F.densify(o, 0.12) : o, 0, 0.019, hi ? 0.004 : 0, kW, { nE: 1, nT: 1, inset: 0.05 })), { joint: true });
        for (const e of [-1, 1]) rod('tester.s' + (e > 0 ? 1 : 0), wm, [e * px, py[1] + N(0.012, 0.022), H - 0.115], [e * px, py[0] - N(0.012, 0.022), H - 0.115], 0.011, kW, { n: N(8, 4) });
        for (const q of [0, 1]) rod('tester.e' + q, wm, [-px + N(0.012, 0.022), py[q], H - 0.115], [px - N(0.012, 0.022), py[q], H - 0.115], 0.011, kW, { n: N(8, 4) });
      } else {
        const n = Math.round(px * 2 / 0.115); bar('footboard', py[1], zf);
        for (const [q, y, z] of [[0, py[0], zh - 0.12], [1, py[1], zf - 0.03]]) for (let i = 1; i < n; i += hi ? 1 : 2) { const x = -px + (2 * px * i) / n, a = zR + 0.1, L = z - a; lathe(`spindle.${q}.${i}`, wm, [x, y, a], [0, 0, 1], [[0, 0.008], [L * 0.25, 0.012], [L * 0.45, 0.007], [L * 0.55, 0.007], [L * 0.75, 0.012], [L, 0.008]], N(8, 4), kW); }
      }
      rails(wm, kW, zR - 0.02, zR + 0.12, py[1] + r - 0.008, py[0] - r + 0.008);
    } else if (kind === 'sleigh') {
      // boards curling away from the bed, solid from side to side, on their feet
      const curl = (h, out) => { const n = N(16, 5), p = []; for (let i = 0; i <= n; i++) { const f = i / n; p.push([Math.pow(f, 2.6) * out, 0.06 + (h - 0.06) * (f - 0.03 * Math.sin(f * Math.PI))]); } if (hi) for (let i = 1; i <= 7; i++) { const a = (i / 7) * Math.PI * 0.9; p.push([out + 0.028 * Math.sin(a) + 0.0, h - 0.028 * (1 - Math.cos(a))]); } else p.push([out + 0.026, h - 0.026]); return p; };
      const wd = (fn) => K.wood(m, [1, 0, 0], fn), t = 0.036;
      wd(() => sheet('headboard', wm, 'x', curl(H - 0.02, HEAD.sleigh - 0.068).map(([a, z]) => [y0 + 0.022 + a, z]), x0, x1, N(8, 2), t, kW));
      wd(() => sheet('footboard', wm, 'x', curl(zM + 0.2, FOOT.sleigh - 0.068).map(([a, z]) => [y1 - 0.022 - a, z]), x0, x1, N(8, 2), t, kW));
      for (const [q, y] of [[0, y0 + 0.024], [1, y1 - 0.024]]) for (const e of [-1, 1]) box(`foot.${q}.${e > 0 ? 1 : 0}`, wm, e > 0 ? x1 - 0.1 : x0 + 0.004, e > 0 ? x1 - 0.004 : x0 + 0.1, y - 0.03, y + 0.03, 0, 0.075, N(0.006, 0), kW, AL);
      rails(wm, kW, zR - 0.06, zR + 0.16, y1 - 0.012, y0 + 0.012);
    } else if (kind === 'iron') {
      const kI = lin(s.colors.iron), r = 0.014, px = W / 2 - 0.02, im = 'powder', brass = s.colors.iron === 0x1e1e20;
      const end = (nm, y, h, z0) => {
        for (const e of [-1, 1]) { rod(`${nm}.post.${e > 0 ? 1 : 0}`, im, [e * px, y, 0], [e * px, y, h - 0.1], 0.016, kI, { n: N(12, 4) }); lathe(`knob.${nm}.${e > 0 ? 1 : 0}`, brass ? 'brass' : im, [e * px, y, h - 0.102], [0, 0, 1], [[0, 0.012], [0.012, 0.024], [0.028, 0.028], [0.044, 0.02], [0.052, 0.005]], N(14, 4), brass ? lin(0xc9a14a) : kI); }
        // the arch over, its rail, the uprights and the ring in the middle
        const zt = (x) => h - 0.13 + 0.12 * (1 - (x / px) * (x / px)), n = N(12, 4);
        m.as(nm, im, () => K.sweepPath(m, Array.from({ length: n + 1 }, (_, i) => { const x = -px + (2 * px * i) / n; return [x, y, zt(x)]; }), K.circle(r * 0.8, N(10, 4)), kI, [0, 1, 0]), { joint: true });
        rod(nm + '.low', im, [-px, y, z0], [px, y, z0], 0.01, kI, { n: N(8, 4) }); rod(nm + '.mid', im, [-px, y, h - 0.2], [px, y, h - 0.2], 0.009, kI, { n: N(8, 4) });
        const c = Math.max(4, Math.round((px * 2) / 0.17)); for (let i = 1; i < c; i++) { const x = -px + (2 * px * i) / c; if (!hi && i % 2) continue; rod(`${nm}.bar.${i}`, im, [x, y, z0], [x, y, zt(x)], 0.0065, kI, { n: N(8, 4) }); if (hi) lathe(`${nm}.ball.${i}`, brass ? 'brass' : im, [x, y, h - 0.215], [0, 0, 1], [[0, 0.006], [0.015, 0.014], [0.03, 0.006]], 10, brass ? lin(0xc9a14a) : kI); }
      };
      end('headboard', yb - 0.03, H, zR + 0.02); end('footboard', yf + 0.03, zM + 0.3, zR + 0.02);
      rails(im, kI, zR - 0.045, zR + 0.005, yf + 0.03, yb - 0.03); if (hi) box('box', 'fabric', -hw + 0.004, hw - 0.004, y1 + 0.004, y0 - 0.004, zR - 0.2, zM - 0.27, 0.01, lin(s.colors.sheet));
      else box('box', 'fabric', -hw + 0.004, hw - 0.004, y1 + 0.004, y0 - 0.004, zR - 0.2, zM - 0.27, 0, lin(s.colors.sheet));
    } else if (kind === 'platform' || kind === 'bookcase' || kind === 'tufted') {
      const up = kind === 'tufted', bm = up ? 'fabric' : wm, kB = up ? lin(s.colors.uph) : kW, z0 = kind === 'platform' ? 0.1 : up ? 0.12 : 0.14, zb = zM - 0.17, ya = up ? y1 - 0.045 : y1 - 0.035;
      box('base', bm, -wide, wide, ya, y0 + 0.004, z0, zb - 0.075, N(up ? 0.015 : 0.004, 0), kB, up ? {} : FR);
      // (a lip round the mattress)
      for (const e of [-1, 1]) box('base.side.' + (e > 0 ? 1 : 0), bm, e > 0 ? xr : -wide, e > 0 ? wide : -xr, ya, y0 + 0.004, zb - 0.08, zb, N(up ? 0.008 : 0.003, 0), kB, up ? {} : FR);
      box('base.foot', bm, -xr - 0.002, xr + 0.002, ya, y1 - 0.004, zb - 0.08, zb, N(up ? 0.008 : 0.003, 0), kB, up ? {} : AL);
      if (kind === 'platform') box('plinth', 'gloss', -wide + 0.14, wide - 0.14, ya + 0.16, y0 - 0.02, 0, z0, 0, lin(0x1e1c1a), SHARP);
      else T.legs('leg', up ? 'oak' : wm, up ? 'block' : 'taper', -wide + 0.03, wide - 0.03, ya + 0.03, y0 - 0.03, z0, up ? lin(0x3a2618) : kW);
      if (kind === 'platform') {
        const a = 0.035; box('headboard', wm, x0, x1, y0 + 0.004, y0 + 0.004 + a, 0.12, H, N(0.006, 0), kW, AL);
        for (const e of [-1, 1]) box('headboard.leg.' + (e > 0 ? 1 : 0), wm, e * (W / 2 - 0.1) - 0.04, e * (W / 2 - 0.1) + 0.04, y0 + 0.004 + a, yb, 0, H * 0.8, N(0.003, 0), kW, UP);
        if (hi) for (const f of [0.35, 0.68]) box('headboard.groove.' + (f > 0.5 ? 1 : 0), 'gloss', x0 + 0.002, x1 - 0.002, y0 + 0.0025, y0 + 0.006, zM + (H - zM) * f - 0.004, zM + (H - zM) * f, 0, kW.map((v) => v * 0.3), SHARP);
      } else if (up) {
        box('headboard', 'fabric', x0, x1, y0 + 0.022, yb, 0, H, N(0.025, 0), kB);
        box('headboard.pad', 'fabric', x0 + 0.05, x1 - 0.05, y0 + 0.002, y0 + 0.03, zM - 0.1, H - 0.05, N(0.02, 0), kB);
        const nx = Math.round((W - 0.2) / 0.19), nz = 3;
        if (hi) for (let j = 0; j < nz; j++) for (let i = 0; i <= nx - (j % 2); i++) { const x = -((nx - (j % 2)) / 2 - i) * 0.19, z = H - 0.13 - j * 0.14; if (z > zM + 0.03) lathe(`button.${j}.${i}`, 'fabric', [x, y0 + 0.004, z], [0, -1, 0], [[0, 0.013], [0.004, 0.012], [0.008, 0.006]], 10, kB.map((v) => v * 0.6)); }
      } else {
        // a headboard of shelves: books, a clock
        const t = 0.02, a = y0 + 0.004, zs = zM + 0.06, rnd = F.rng(s.colors.seed | 0), xs = [x0, -W * 0.19, W * 0.19, x1], zt = H;
        box('headboard', wm, x0 + 0.002, x1 - 0.002, yb - 0.014, yb, 0, zt - 0.002, N(0.002, 0), kW, AL);
        box('headboard.top', wm, x0, x1, a, yb - 0.004, zt - t, zt, N(0.003, 0), kW, AL); box('headboard.shelf', wm, x0 + 0.004, x1 - 0.004, a + 0.002, yb - 0.004, zs - t, zs, N(0.003, 0), kW, AL);
        for (let i = 0; i < 4; i++) { const xx = i === 0 ? xs[0] : i === 3 ? xs[3] - t : xs[i] - t / 2; box('headboard.end.' + i, wm, xx + 0.001, xx + t - 0.001, a + 0.003, yb - 0.005, i % 3 ? zs - 0.002 : 0, zt - 0.004, N(0.002, 0), kW, UP); }
        box('headboard.low', wm, x0 + t - 0.002, x1 - t + 0.002, a + 0.004, a + 0.02, 0.1, zs - t + 0.002, 0, kW, SHARP);
        const room = zt - t - zs - 0.01; T.books('book.0', xs[0] + t + 0.004, xs[0] + W * 0.2, yb - 0.02, zs, room, rnd, 0.14); T.books('book.1', xs[3] - W * 0.16, xs[3] - t - 0.03, yb - 0.02, zs, room, rnd, 0.14);
        if (hi) { box('clock', 'plastic', -0.07, 0.05, a + 0.05, a + 0.12, zs, zs + 0.07, 0.008, lin(0x2a2c30)); box('clock.face', 'gloss', -0.06, 0.04, a + 0.048, a + 0.052, zs + 0.014, zs + 0.056, 0, lin(0x401a14), SHARP); }
      }
    } else if (kind === 'water') {
      // a water bed: a deep box of paneled wood on a kick, its rails padded, the vinyl bag of water in it with ripples on
      // it, shelves behind the head round an arched mirror, a lava lamp, the heater's control on the side
      const rnd = F.rng(s.colors.seed | 0), kV = lin(pick([0x3a7aa8, 0x2f6a98, 0x4a8ab0], rnd)), kU = lin(pick([0x5a3420, 0x2a2420, 0x7a5a3a, 0x6a2a24], rnd)), z0 = 0.13, zw = zM - 0.02, xw = hw + 0.046, yw = y1 - 0.09, a = y0 + 0.004, kl = kW.map((v) => Math.min(1, v * 1.12)), kd = kW.map((v) => v * 0.8), J = { as: { sharp: true, joint: true } };
      box('plinth', 'gloss', -xw + 0.09, xw - 0.09, yw + 0.09, y0 - 0.02, 0, z0 + 0.001, 0, lin(0x1e1c1a), SHARP); box('base.deck', 'pine', -xr - 0.003, xr + 0.003, y1 - 0.013, y0 + 0.002, z0 - 0.0008, zM - 0.249, 0, lin(0xc8a878), SHARP);
      for (const e of [-1, 1]) box('base.side.' + (e > 0 ? 1 : 0), wm, e > 0 ? xr : -xw, e > 0 ? xw : -xr, yw, y0 + 0.004, z0, zw, N(0.004, 0), kW, FR); box('base.foot', wm, -xr - 0.002, xr + 0.002, yw, y1 - 0.012, z0, zw, N(0.004, 0), kW, AL);
      box('mattress', 'vinyl', -hw, hw, y1, y0, zM - 0.25, zM - (hi ? 0.02 : 0), N(0.035, 0), kV);
      const pad = (nm, xa, xb, ya, yb2) => box(nm, 'vinyl', xa, xb, ya, yb2, zw - 0.006, zM + 0.045, N(0.021, 0), kU);
      const ns = N(4, 1), Ls = (y0 - yf) / ns; for (const e of [-1, 1]) for (let i = 0; i < ns; i++) pad('pad', e > 0 ? hw + 0.004 : x0, e > 0 ? x1 : -hw - 0.004, yf + i * Ls + (i ? 0.0015 : 0), yf + (i + 1) * Ls - 0.0015); const nf = N(3, 1), Lf = (2 * hw + 0.004) / nf; for (let i = 0; i < nf; i++) pad('pad', -hw - 0.002 + i * Lf + 0.0015, -hw - 0.002 + (i + 1) * Lf - 0.0015, yf, y1 - 0.004);
      // (the shelves behind the head)
      const t = 0.022, zs = zM + 0.12, zq = zs + (H - t - zs) * 0.52, xi = W * 0.23; box('headboard', wm, x0 + 0.002, x1 - 0.002, yb - 0.014, yb, 0, H - 0.002, N(0.002, 0), kW, AL); box('headboard.top', wm, x0, x1, a - 0.0, yb - 0.004, H - t, H, N(0.005, 0), kl, AL); box('headboard.shelf', wm, x0 + 0.004, x1 - 0.004, a + 0.002, yb - 0.004, zs - t, zs, N(0.004, 0), kW, AL);
      for (const [i, x] of [[0, x0], [1, x1 - t], [2, -xi - t / 2], [3, xi - t / 2]]) box('headboard.end.' + i, wm, x + 0.001, x + t - 0.001, a + 0.003, yb - 0.005, i > 1 ? zs - 0.002 : 0, H - 0.004, N(0.002, 0), kW, UP); box('headboard.low', wm, x0 + t - 0.002, x1 - t + 0.002, a + 0.004, a + 0.02, 0.1, zs - t + 0.002, 0, kW, SHARP);
      const mz = zs - 0.001, mt = H - t + 0.001, mr = xi - t / 2; box('mirror', 'mirror', -mr, mr, yb - 0.032, yb - 0.0135, mz, mt, 0, lin(0xe8ecee), SHARP);
      for (const [i, u, v] of [[0, x0 + t, -xi - t / 2], [1, xi + t / 2, x1 - t]]) box('headboard.mid.' + i, wm, u - 0.002, v + 0.002, a + 0.03, yb - 0.006, zq - 0.018, zq, N(0.003, 0), kW, AL);
      if (hi) {
        // (raised panels, brass tacks along the pads' foot, the arch over the mirror and smoked strips on it)
        const yS = yw + 0.02, yE = y0 - 0.02, np = 4, wp = (yE - yS) / np; for (const e of [-1, 1]) for (let i = 0; i < np; i++) { const p = yS + i * wp + 0.022, q = p + wp - 0.044, xx = (d) => (e > 0 ? [xw - 0.001, xw + d] : [-xw - d, -xw + 0.001]); box('base.panel', wm, ...xx(0.0055), p, q, z0 + 0.05, zw - 0.06, 0, kl, { ...FR, ...J }); box('base.panel', wm, ...xx(0.0085), p + 0.03, q - 0.03, z0 + 0.08, zw - 0.09, 0, kW, { ...FR, ...J }); }
        for (let i = 0; i < 3; i++) { const wq = (2 * xw - 0.04) / 3, p = -xw + 0.02 + i * wq + 0.022, q = p + wq - 0.044; box('base.panel', wm, p, q, yw - 0.0055, yw + 0.001, z0 + 0.05, zw - 0.06, 0, kl, { ...AL, ...J }); box('base.panel', wm, p + 0.03, q - 0.03, yw - 0.0085, yw + 0.001, z0 + 0.08, zw - 0.09, 0, kW, { ...AL, ...J }); }
        const nr = 12, P = [[-mr, mt], [-mr, mt - 0.16]]; for (let i = 1; i < nr; i++) { const q = Math.PI - (i * Math.PI) / nr; P.push([mr * Math.cos(q), mt - 0.16 + 0.12 * Math.sin(q)]); } P.push([mr, mt - 0.16], [mr, mt]); for (let i = 1; i + 2 < P.length; i++) { const [p, q] = [P[i], P[i + 1]]; m.as('headboard.arch', wm, () => F.slab(m, { o: [0, yb - 0.04, 0], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, [[p[0], p[1]], [q[0], q[1]], [q[0], mt], [p[0], mt]], -0.005, 0.012, 0, kl, { nE: 1, nT: 1 }), { joint: true, sharp: true }); }
        for (const e of [-1, 1]) for (let i = 0; i < 2; i++) { const x = e * (mr - 0.05 - i * 0.05); box('mirror.line', 'gloss', x - 0.003, x + 0.003, yb - 0.0355, yb - 0.0315, mz + 0.03, mt - 0.2, 0, lin(0xc8a860), J); }
        // (books and an old clock on the shelves; a lava lamp)
        const top = H - t - zq - 0.012, low = zq - 0.018 - zs - 0.012; T.books('book.0', x0 + t + 0.004, -xi - 0.05, yb - 0.02, zq, top, rnd, 0.14); T.books('book.1', xi + 0.1, x1 - t - 0.03, yb - 0.02, zs, low, rnd, 0.14); const cx = (x0 + t - xi) / 2; box('clock', 'oak', cx - 0.09, cx + 0.09, a + 0.05, a + 0.14, zs - 0.0005, zs + 0.085, 0.008, lin(0x5a3a22)); box('clock.face', 'gloss', cx - 0.075, cx + 0.075, a + 0.0465, a + 0.052, zs + 0.016, zs + 0.068, 0, lin(0x1a1412), SHARP); { const u0 = cx, v0 = zs + 0.026; for (const [p, q, e, f] of F.faceArt(m).figures('1145', u0, v0, 0.032)) box('clock.face', 'bulb', p, q, a + 0.0425, a + 0.0475, e, f, 0, lin(0xf04a28), J); }
        const lx = (xi + x1 - t) / 2, ly = (a + yb) / 2, LZ = [0, 0, 1], hl = Math.min(0.32, top - 0.01), f = hl / 0.32, lv = lin(pick([0xf0522a, 0xe8408a, 0x5ac84a, 0xf0902a], rnd)); lathe('lamp.lava', 'brass', [lx, ly, zq - 0.0005], LZ, [[0, 0.052], [0.05 * f, 0.03], [0.055 * f, 0.03], [0.085 * f, 0.044]], 20, lin(0xc8a24a)); lathe('lamp.lava', 'bulb', [lx, ly, zq + 0.0835 * f], LZ, [[0, 0.041], [0.03 * f, 0.041], [0.17 * f, 0.024], [0.172 * f, 0.02]], 20, lin(0x6a3aa0)); lathe('lamp.lava', 'brass', [lx, ly, zq + 0.254 * f], LZ, [[0, 0.0255], [0.05 * f, 0.018], [0.0645 * f, 0.012]], 18, lin(0xc8a24a)); for (const [u, v, r] of [[0.02, 0.03, 0.02], [-0.014, 0.07, 0.017], [0.01, 0.105, 0.013], [-0.004, 0.14, 0.01]]) T.lathe('lamp.lava', 'bulb', [lx + u, ly - 0.031 + 0.1 * v, zq + (0.0835 + v) * f - r], LZ, [[0, r * 0.35], [r * 0.4, r * 0.85], [r, r], [r * 1.6, r * 0.8], [r * 2, r * 0.3]], 10, lv);
        // (the water: rings going out over it from where somebody sat; its seam and its plug)
        const px = hw * 0.3, py = (y0 + y1) / 2 + 0.25, wv = (x, y) => { const q = Math.hypot(x - px, y - py), e = Math.min(1, Math.min(hw - 0.03 - Math.abs(x), y - y1 - 0.03, y0 - 0.03 - y) / 0.12); return zM - 0.026 + 0.019 * Math.sqrt(Math.max(0, e)) + 0.0075 * Math.max(0, e) * Math.sin(q * 19) * Math.exp(-q * 0.7); }; F.sheet(m, hi, 'mattress', 'vinyl', (u, v) => { const x = -hw + 0.03 + (2 * hw - 0.06) * u, y = y1 + 0.03 + (y0 - y1 - 0.06) * v; return [x, y, wv(x, y)]; }, kV.map((v) => Math.min(1, v * 1.12)), { nu: 26, nv: 34, t: 0.0044 });
        if (s.bedding === 'unmade') { const x = -hw * 0.72, y = y0 - 0.78; lathe('mattress', 'plastic', [x, y, wv(x, y) - 0.001], LZ, [[0, 0.034], [0.006, 0.032], [0.0065, 0.02], [0.013, 0.019]], 16, lin(0xe8ecee)); } else T.drape('sheet', 'fabric', { hw: hw + 0.001, R: 0.03, y0: y0 - 0.004, y1: y0 - 0.56, z: zM + 0.0005, t: 0.005, ds: 0.08, wave: 0.002, nx: 8, ny: 5, nd: 1, color: lin(s.colors.sheet) });
        // (the heater's control, a wire down from it)
        const hy = y0 - 0.34; box('heater', 'plastic', xw - 0.001, xw + 0.022, hy - 0.05, hy + 0.05, zw - 0.055, zw - 0.012, 0.003, lin(0x2a2a2c)); lathe('heater', 'gloss', [xw + 0.0215, hy - 0.02, zw - 0.034], [1, 0, 0], [[0, 0.013], [0.007, 0.011]], 12, lin(0xd8d4c8)); lathe('heater', 'bulb', [xw + 0.0215, hy + 0.025, zw - 0.034], [1, 0, 0], [[0, 0.005], [0.004, 0.003]], 8, lin(0xf03a20));
        for (const e of [-1, 1]) for (let i = 0; i < 12; i++) lathe('base.tack', 'brass', [e * (xw - 0.0005), yw + 0.06 + ((y0 - yw - 0.1) * i) / 11, zw - 0.0145], [e, 0, 0], [[0, 0.006], [0.004, 0.003]], 6, lin(0xc8a24a));
      }
    } else {
      // a bare steel frame, a box spring on it
      const kI = lin(0x2a2c30);
      for (const e of [-1, 1]) box('frame.' + (e > 0 ? 1 : 0), 'powder', e > 0 ? hw - 0.02 : -hw - 0.008, e > 0 ? hw + 0.008 : -hw + 0.02, y1 + 0.02, y0, 0.16, 0.18, 0, kI, SHARP);
      for (const y of [y1 + 0.25, (y0 + y1) / 2, y0 - 0.25]) { const q = y > y0 - 0.3 ? 2 : y > y1 + 0.3 ? 1 : 0; box('frame.cross.' + q, 'powder', -hw + 0.01, hw - 0.01, y - 0.015, y + 0.015, 0.142, 0.1605, 0, kI, SHARP); for (const e of [-1, 0, 1]) if (hi || e) { rod(`leg.${q}.${e + 1}`, 'powder', [e * (hw - 0.12), y, 0.03], [e * (hw - 0.12), y, 0.145], 0.012, kI, { n: N(8, 4) }); lathe(`leg.wheel.${q}.${e + 1}`, 'plastic', [e * (hw - 0.12) - 0.013, y, 0.0248], [1, 0, 0], [[0, 0.0245], [0.026, 0.0245]], N(16, 8), lin(0x1a1a1a)); } }
      box('box', 'fabric', -hw + 0.002, hw - 0.002, y1 + 0.002, y0 - 0.002, 0.18, zM - 0.245, N(0.014, 0), lin(0xd8d2c4));
    }
    dress(s, T, { hw, y0, y1: kind === 'water' ? y1 + 0.012 : y1, z: zM + (kind === 'water' ? 0.0055 : 0), open, wide: kind === 'frame' ? hw + 0.012 : kind === 'tufted' || low ? wide + 0.002 : wide + 0.002, tuck: kind === 'water' ? 0.08 : 0.12, inside: kind === 'water', floor: zM - 0.045, foot: kind === 'water' ? y1 + 0.011 : low || kind === 'tufted' ? y1 - (kind === 'tufted' ? 0.05 : 0.04) : y1 - 0.004 });
    return { probes, wall: true, mount: 'floor', clearance: { front: 0.6, back: 0, side: 0.6 } };
  }

  function buildDay(s, lod, m) {
    const hi = lod === 0, T = F.homeTools(m, hi), { box, rod, lathe, pillow, drape, N } = T, rnd = F.rng(s.colors.seed | 0);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2, kW = lin(s.colors.wood), wm = s.finish === 'wood' ? 'oak' : 'gloss', AL = { grain: [1, 0, 0] }, FR = { grain: [0, 1, 0] }, zM = 0.5, zR = 0.26, r = 0.026, c = s.colors;
    const px = W / 2 - r - 0.001, pb = yb - r - 0.001, pf = yf + 0.055, bar = (nm, a, b, ax, y, z, dz) => box(nm, wm, ...(ax ? [y - 0.011, y + 0.011, a, b] : [a, b, y - 0.011, y + 0.011]), z - dz, z + dz, N(0.006, 0), kW, ax ? FR : AL);
    for (const [q, y, h] of [[0, pb, H], [1, pf, H - 0.12]]) for (const e of [-1, 1]) lathe(`end.post.${q}.${e > 0 ? 1 : 0}`, wm, [e * px, y, 0], [0, 0, 1], [[0, 0.018], [0.05, 0.025], [zR + 0.1, 0.025], [zR + 0.14, 0.017], [zR + 0.18, 0.025], [h - 0.07, 0.021], [h - 0.05, 0.013], [h - 0.025, 0.025], [h - 0.003, 0.014], [h, 0.006]], N(16, 6), kW);
    bar('back', -px + 0.012, px - 0.012, 0, pb, H - 0.11, 0.03); bar('back.low', -px + 0.012, px - 0.012, 0, pb, zR + 0.04, 0.045); bar('rail.front', -px + 0.012, px - 0.012, 0, pf, zR + 0.04, 0.05);
    const zt = (y) => H - 0.11 - (0.12 * (pb - y)) / (pb - pf);
    for (const e of [-1, 1]) {
      const q = e > 0 ? 1 : 0; bar('rail.' + q, pf + 0.012, pb - 0.012, 1, e * px, zR + 0.04, 0.045);
      m.as('end.' + q, wm, () => K.sweepPath(m, [[e * px, pf + 0.012, zt(pf + 0.012)], [e * px, pb - 0.012, zt(pb - 0.012)]], [[-0.011, -0.026], [0.011, -0.026], [0.011, 0.026], [-0.011, 0.026]], kW, [1, 0, 0]), { joint: true });
      for (let i = 1; i < 8; i += hi ? 1 : 2) { const y = pf + ((pb - pf) * i) / 8; rod(`end.spindle.${q}.${i}`, wm, [e * px, y, zR + 0.07], [e * px, y, zt(y)], 0.0085, kW, { n: N(8, 4) }); }
    }
    for (let i = 1; i < 17; i += hi ? 1 : 2) { const x = -px + (2 * px * i) / 17; rod('back.spindle.' + i, wm, [x, pb, zR + 0.07], [x, pb, H - 0.12], 0.0085, kW, { n: N(8, 4) }); }
    const hw = px - 0.03, y0 = pb - 0.03, y1 = pf + 0.018;
    box('deck', 'pine', -px + 0.007, px - 0.007, pf + 0.008, pb - 0.008, zR + 0.0, zR + 0.02, 0, lin(0xc8a878), SHARP);
    box('mattress', 'fabric', -hw, hw, y1, y0, zR + 0.019, zM, N(0.035, 0), lin(c.sheet));
    const base = pattern(s.cover, c.cover, c.cover2, c.cover3), q = s.bedding === 'quilt';
    drape('cover', 'fabric', { hw: hw - 0.004, y0, y1: pf - 0.017, z: zM - 0.002, t: q ? 0.012 : 0.008, R: 0.03, df: q ? 0.26 : zM - 0.05, wave: 0.004, nd: 4, nx: 14, ny: 7, puff: q ? (x, y) => 0.004 * Math.abs(Math.sin((x * Math.PI) / 0.14) * Math.sin((y * Math.PI) / 0.14)) : undefined, color: (i, j, x, v) => base(i, j, x, v, hw - 0.12, 0.7) });
    const n = s.pillows === 'stacked' ? 4 : 3; for (let i = 0; i < n; i++) { const a = n > 3 ? 0.225 : i % 2 ? 0.24 : 0.29, x = -hw + 0.32 + (i * (2 * hw - 0.64)) / (n - 1); pillow('pillow.' + i, 'fabric', [x, y0 - 0.075 - (a - 0.24) * 0.3, zM + 0.006 + a * 0.84], [1, 0, 0], K.unit([0, 0.32, 0.95]), a, a * 0.95, 0.075, lin([c.cover2, c.throw, c.cover3][i % 3])); }
    void rnd;
    return { probes: [{ name: 'mattress top', x: 0, y: -0.1, range: [0.42, 0.62] }], wall: true, mount: 'floor', clearance: { front: 0.6, back: 0, side: 0 } };
  }

  // ---- the children's -----------------------------------------------------------------------------------------------
  const KB = { bunk: { w: [2.04, 2.1], d: [1.04, 1.1], h: [1.6, 1.72] }, loft: { w: [2.04, 2.1], d: [1.04, 1.1], h: [1.85, 1.95] }, toddler: { w: [1.42, 1.48], d: [0.76, 0.8], h: [0.6, 0.68] }, crib: { w: [1.34, 1.42], d: [0.74, 0.8], h: [0.95, 1.1] } };
  F.family({
    id: 'kidbed', name: "Children's beds", kind: 'bed',
    budget: { l0: 14000, l1: 1600 },
    slots: { kind: Object.keys(KB), finish: ['painted', 'wood', 'metal'], cover: ['plain', 'stripe', 'check'] },
    dims: { w: (s) => KB[s.kind].w, d: (s) => KB[s.kind].d, h: (s) => KB[s.kind].h },
    rules: (s) => (s.finish === 'metal' && s.kind !== undefined && !['bunk', 'loft'].includes(s.kind) ? ['only a bunk or a loft is of steel tube'] : []),
    bad: [{ kind: 'crib', finish: 'metal' }],
    styles: { colonial: { finish: ['painted', 'wood'] }, farmhouse: { finish: ['painted', 'wood'] }, midcentury: { finish: ['wood', 'painted'] }, modern: { finish: ['painted', 'metal'] }, dated: { finish: ['metal', 'wood'] } },
    palette(s, r) { const [a, b] = two(r); return { frame: s.finish === 'wood' ? F.STAIN[pick(['natural', 'honey', 'whiteoak', 'walnut'], r)] : s.finish === 'metal' ? pick([0x2a2c30, 0xc8ccd0, 0xb83a30, 0x2a4a8a], r) : pick([0xf4f2ec, 0xf4f2ec, 0xb8c4c4, 0x9cb8cc, 0xe8b8b0], r), cover: a, cover2: b, sheet: pick(PALE, r), toy: pick([0xb88a5a, 0x8a6a4a, 0xd8c8b0, 0x8a9ab0], r), seed: Math.floor(r() * 1e9) }; },
    details: (s) => ({ bunk: ['post', 'rail', 'guard', 'ladder', 'mattress', 'cover', 'pillow'], loft: ['post', 'rail', 'guard', 'ladder', 'mattress', 'cover', 'pillow', 'desk'], toddler: ['head', 'foot', 'side', 'mattress', 'cover', 'pillow'], crib: ['end', 'slat', 'rail', 'mattress', 'sheet'] })[s.kind],
    build: (s, lod, m) => buildKid(s, lod, m),
  });
  function buildKid(s, lod, m) {
    // (lying along the wall: the head at the left end, the way in at the front)
    const hi = lod === 0, T = F.homeTools(m, hi), { box, rod, lathe, pillow, drape, prism, N } = T, c = s.colors, rnd = F.rng(c.seed | 0);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2, kF = lin(c.frame), fm = s.finish === 'wood' ? 'oak' : s.finish === 'metal' ? 'powder' : 'gloss', AL = { grain: [1, 0, 0] }, FR = { grain: [0, 1, 0] }, UP = { grain: [0, 0, 1] };
    const base = pattern(s.cover, c.cover, c.cover2, c.cover2), metal = s.finish === 'metal', p = 0.05, probes = [{ name: 'height', size: 'h', value: H, range: KB[s.kind].h }], meta = { probes, wall: true, mount: 'floor', clearance: { front: 0.6, back: 0, side: 0 } };
    // a small mattress made up: its top at z, over x a..b, y c0..d0
    const made = (q, a, b, c0, d0, z, th) => {
      box('mattress.' + q, 'fabric', a, b, c0, d0, z - th, z, N(0.025, 0), lin(c.sheet));
      drape('cover.' + q, 'fabric', { xc: (a + 0.42 + b - 0.004) / 2, hw: (b - a - 0.424) / 2, y0: d0 - 0.004, y1: c0 + 0.004, z: z - 0.002, t: 0.016, nx: 12, ny: 7, puff: (x, y) => 0.012 * (0.5 + 0.5 * Math.sin(x * 9 + q) * Math.cos(y * 8)), color: (i, j, x, v) => base(i, j, x, v, 9, 9) });
      pillow('pillow.' + q, 'fabric', [a + 0.24, (c0 + d0) / 2, z + 0.05], [0, 1, 0], [-1, 0, 0], Math.min(0.3, (d0 - c0) / 2 - 0.03), 0.19, 0.057, lin(c.sheet));
    };
    if (s.kind === 'bunk' || s.kind === 'loft') {
      const bunk = s.kind === 'bunk', post = (i, x, y) => (metal ? rod('post.' + i, fm, [x, y, 0], [x, y, H], 0.022, kF, { n: N(12, 5) }) : box('post.' + i, fm, x - p / 2, x + p / 2, y - p / 2, y + p / 2, 0, H, N(0.005, 0), kF, UP));
      const X0 = x0 + p / 2, X1 = x1 - p / 2, Y0 = yf + p / 2, Y1 = yb - p / 2, decks = bunk ? [0.32, H - 0.42] : [H - 0.42];
      for (const [x, y, i] of T.corners(X0, X1, Y0, Y1)) post(i, x, y);
      const bar = (nm, ax, a, b, at, z, h, t = 0.022) => (metal ? rod(nm, fm, ax ? [at, a + 0.01, z + h / 2] : [a + 0.01, at, z + h / 2], ax ? [at, b - 0.01, z + h / 2] : [b - 0.01, at, z + h / 2], 0.012, kF, { n: N(8, 4) }) : box(nm, fm, ...(ax ? [at - t / 2, at + t / 2, a + 0.01, b - 0.01] : [a + 0.01, b - 0.01, at - t / 2, at + t / 2]), z, z + h, N(0.004, 0), kF, ax ? FR : AL));
      const lx = X1 - 0.42;
      decks.forEach((z, q) => {
        for (const [j, y] of [[0, Y0], [1, Y1]]) bar(`rail.${q}.${j}`, 0, X0, X1, y, z - 0.09, 0.12); for (const [j, x] of [[2, X0], [3, X1]]) bar(`rail.${q}.${j}`, 1, Y0, Y1, x, z - 0.09, 0.12);
        box('deck.' + q, 'pine', X0 + 0.00973, X1 - 0.00973, Y0 + 0.00973, Y1 - 0.00973, z - 0.035, z - 0.012, 0, lin(0xc8a878), SHARP);
        made(q, X0 + 0.032, X1 - 0.032, Y0 + 0.032, Y1 - 0.032, z + 0.12, 0.132);
        const up = z > 1;
        // the ends' bars, and the guard rails of a high bed (open where the ladder comes up)
        for (const [j, x] of [[0, X0], [1, X1]]) for (const dz of up ? [0.2, 0.34] : [0.22, 0.36]) bar(`guard.end.${q}.${j}.${dz}`, 1, Y0, Y1, x, z + dz, 0.055);
        if (up) { for (const dz of [0.2, 0.34]) { bar(`guard.back.${dz}`, 0, X0, X1, Y1, z + dz, 0.055); bar(`guard.front.${dz}`, 0, X0, lx - 0.02, Y0, z + dz, 0.055); } (metal ? rod('guard.post', fm, [lx - 0.02, Y0, z - 0.03], [lx - 0.02, Y0, z + 0.4], 0.012, kF, { n: N(8, 4) }) : box('guard.post', fm, lx - 0.042, lx - 0.002, Y0 - 0.0105, Y0 + 0.0115, z + 0.0, z + 0.4, N(0.003, 0), kF, UP)); }
      });
      const zt = decks[decks.length - 1] + 0.02, la = lx + 0.04, lb = X1 - 0.05, ly = yf + 0.0;
      for (const [j, x] of [[0, la], [1, lb]]) box('ladder.' + j, metal ? 'powder' : fm, x - 0.013, x + 0.013, ly - 0.012, ly + 0.0135, 0, zt + 0.02, N(0.003, 0), kF, UP);
      for (let i = 0, n = Math.floor(zt / 0.27); i < n; i++) { const z = 0.24 + i * 0.27; if (z < zt) box('ladder.rung.' + i, metal ? 'powder' : fm, la + 0.012, lb - 0.012, ly - 0.008, ly + 0.02, z - 0.011, z + 0.011, N(0.003, 0), kF, AL); }
      if (!bunk) {
        // the desk under it, against the back posts, a lamp and books on it
        const zd = 0.74, a = X0 + 0.02, b = X1 - 0.55; box('desk', fm, X0 + 0.008, b, Y1 - 0.52, Y1 - 0.007, zd - 0.025, zd, N(0.004, 0), kF, AL); box('desk.leg', fm, b - 0.03, b - 0.005, Y1 - 0.5, Y1 - 0.01, 0, zd - 0.025, N(0.003, 0), kF, UP); box('desk.leg.l', fm, X0 + 0.005, X0 + 0.028, Y1 - 0.5, Y1 - 0.03, 0, zd - 0.025, N(0.003, 0), kF, UP);
        T.books('book', a + 0.05, a + 0.4, Y1 - 0.06, zd, 0.24, rnd); if (hi) { box('laptop', 'plastic', -0.36, -0.02, Y1 - 0.42, Y1 - 0.19, zd, zd + 0.016, 0.004, lin(0x8a8e94)); T.tslab('laptop.lid', 'plastic', -0.36, -0.02, [0, Y1 - 0.19, zd + 0.016], [0, Y1 - 0.12, zd + 0.22], 0.008, lin(0x3a3c40)); }
      }
      return meta;
    }
    if (s.kind === 'toddler') {
      const zM = 0.32, t = 0.022, end = (nm, x, h) => { const o = [[yf, 0], [yf + 0.05, 0], [yf + 0.05, 0.08], [yb - 0.05, 0.08], [yb - 0.05, 0], [yb, 0]]; void o; const top = Array.from({ length: N(11, 4) }, (_, i) => { const u = 1 - (2 * i) / (N(11, 4) - 1); return [u * (D / 2), h - 0.1 * u * u]; }); prism(nm, fm, [[yf, 0.06], [yb, 0.06], ...top], x, x + t, 0.004, kF, { axis: 'x' }); for (const y of [yf + 0.03, yb - 0.03]) box(`${nm}.leg.${y > 0 ? 1 : 0}`, fm, x + 0.001, x + t - 0.001, y - 0.025, y + 0.025, 0, 0.065, N(0.003, 0), kF, UP); };
      end('head', x0, H); end('foot', x1 - t, H - 0.16);
      for (const [q, y] of [[0, yf + 0.012], [1, yb - 0.03]]) { box('side.' + q, fm, x0 + t - 0.003, x1 - t + 0.003, y, y + 0.018, 0.14, 0.27, N(0.003, 0), kF, AL); box('side.guard.' + q, fm, x0 + t - 0.003, x0 + W * 0.45, y + 0.001, y + 0.017, 0.27, zM + 0.14, N(0.006, 0), kF, AL); }
      box('deck', 'pine', x0 + t - 0.002, x1 - t + 0.002, yf + 0.028, yb - 0.028, 0.17, 0.192, 0, lin(0xc8a878), SHARP);
      made(0, x0 + t + 0.004, x1 - t - 0.004, yf + 0.034, yb - 0.034, zM, 0.13);
      return meta;
    }
    // ---- the crib: slatted sides all round, the mattress low inside
    const X0 = x0 + 0.02, X1 = x1 - 0.02, Y0 = yf + 0.02, Y1 = yb - 0.02, zt = H - 0.03, zl = 0.24;
    for (const [x, y, i] of T.corners(X0, X1, Y0, Y1)) box('end.post.' + i, fm, x - 0.02, x + 0.02, y - 0.02, y + 0.02, 0, H, N(0.005, 0), kF, UP);
    for (const [j, y] of [[0, Y0], [1, Y1]]) { box('rail.top.' + j, fm, X0 + 0.017, X1 - 0.017, y - 0.0125, y + 0.0125, zt - 0.045, zt, N(0.006, 0), kF, AL); box('rail.low.' + j, fm, X0 + 0.017, X1 - 0.017, y - 0.0115, y + 0.0115, zl, zl + 0.05, N(0.004, 0), kF, AL); const n = Math.round((X1 - X0) / 0.082); for (let i = 1; i < n; i += hi ? 1 : 3) rod(`slat.${j}.${i}`, fm, [X0 + ((X1 - X0) * i) / n, y, zl + 0.045], [X0 + ((X1 - X0) * i) / n, y, zt - 0.04], 0.0075, kF, { n: N(8, 4) }); }
    for (const [j, x] of [[0, X0], [1, X1]]) { box('end.' + j, fm, x - 0.0105, x + 0.0105, Y0 + 0.017, Y1 - 0.017, zt - 0.07, zt + 0.01, N(0.006, 0), kF, FR); box('end.low.' + j, fm, x - 0.0105, x + 0.0105, Y0 + 0.017, Y1 - 0.017, zl, zl + 0.06, N(0.004, 0), kF, FR); const n = 8; for (let i = 1; i < n; i += hi ? 1 : 3) rod(`slat.e${j}.${i}`, fm, [x, Y0 + ((Y1 - Y0) * i) / n, zl + 0.055], [x, Y0 + ((Y1 - Y0) * i) / n, zt - 0.065], 0.0075, kF, { n: N(8, 4) }); }
    box('deck', 'pine', X0 + 0.004, X1 - 0.004, Y0 + 0.004, Y1 - 0.004, zl + 0.012, zl + 0.03, 0, lin(0xc8a878), SHARP);
    box('mattress', 'fabric', X0 + 0.018, X1 - 0.018, Y0 + 0.018, Y1 - 0.018, zl + 0.03, zl + 0.14, N(0.02, 0), lin(c.sheet));
    drape('sheet', 'fabric', { xc: 0.18, hw: 0.4, y0: Y1 - 0.03, y1: Y0 + 0.03, z: zl + 0.138, t: 0.01, nx: 10, ny: 7, puff: (x, y) => 0.006 * (1 + Math.sin(x * 11) * Math.cos(y * 9)), color: (i, j, x, v) => base(i, j, x, v, 9, 9) });
    if (hi) {
      // (a bear at the head end)
      const kT = lin(c.toy), bx = X0 + 0.2, by = (Y0 + Y1) / 2, z = zl + 0.136, ball = (nm, x, y, zz, r, k = kT) => lathe(nm, 'felt', [x, y, zz - r], [0, 0, 1], [[0, r * 0.2], [r * 0.3, r * 0.72], [r, r], [r * 1.7, r * 0.72], [r * 2, r * 0.2]], 14, k);
      ball('bear.body', bx, by, z + 0.06, 0.062); ball('bear.head', bx, by, z + 0.155, 0.05); for (const e of [-1, 1]) { ball('bear.ear.' + (e > 0 ? 1 : 0), bx, by + e * 0.036, z + 0.196, 0.018); ball('bear.leg.' + (e > 0 ? 1 : 0), bx + 0.055, by + e * 0.045, z + 0.026, 0.027); ball('bear.arm.' + (e > 0 ? 1 : 0), bx + 0.03, by + e * 0.062, z + 0.085, 0.023); }
    }
    return meta;
  }
})();
