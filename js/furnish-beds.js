// Beds for the furniture catalog: one family, `bed`. The showroom mattress (a quilted mattress on its
// fabric-covered foundation, on a low steel frame, a pair of pillows at the head and a price card on
// a stand at the foot) for a mattress store (room 39), and the made bed (a headboard, a frame, the
// mattress, a duvet turned down over it and pillows) for homes. US sizes: twin, full, queen, king.
// Head toward +y (the wall), foot toward -y. Loads after js/furnish-equipment.js (F.kitTools).
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish;
  const K = MB.meshkit;
  const { lin } = K;
  const pick = F.pick;
  const SHARP = F.SHARP;

  // the mattress's width and length by size (m), the top of the mattress (h)
  const SIZE = { twin: [0.99, 1.91], full: [1.37, 1.91], queen: [1.52, 2.03], king: [1.93, 2.03] };
  const BK = { mattress: { h: [0.55, 0.7] }, bed: { h: [0.55, 0.65] } };
  const TICK = [0xf4f2ec, 0xeceae4, 0xf2eee6, 0xe4e6ea]; // (mattress ticking)
  const BASE = [0x3a3c40, 0x2a3550, 0xd8d4cc, 0x5a5650, 0xf0eee8];
  const DUVET = [0xe8e4dc, 0x3a4a6a, 0x8a9a8a, 0xc8b8a8, 0x6a3a3a, 0xd8dce4, 0x2e3436];
  const UPH = [0x6a6c70, 0x2a3550, 0xc8bca8, 0x3a4a3a, 0x8a7a68];

  F.family({
    id: 'bed', name: 'Beds and mattresses', kind: 'bed',
    budget: (s) => ({ l0: { mattress: 5800, bed: 8400 }[s.kind], l1: { mattress: 400, bed: 500 }[s.kind] }),
    slots: {
      kind: Object.keys(BK),
      size: Object.keys(SIZE),
      head: ['none', 'wood', 'upholstered'],
    },
    dims: { w: (s) => [SIZE[s.size][0] + 0.06, SIZE[s.size][0] + 0.06], d: (s) => [SIZE[s.size][1] + (s.kind === 'bed' ? 0.12 : 0.1), SIZE[s.size][1] + (s.kind === 'bed' ? 0.12 : 0.1)], h: (s) => BK[s.kind].h },
    rules(s) {
      const out = [], def = (k) => s[k] !== undefined && s.kind !== undefined;
      if (def('head') && s.kind === 'mattress' && s.head !== 'none') out.push('a showroom mattress has no headboard');
      if (def('head') && s.kind === 'bed' && s.head === 'none') out.push('a made bed has a headboard');
      return out;
    },
    bad: [{ kind: 'mattress', head: 'wood' }, { kind: 'bed', head: 'none' }],
    styles: {
      showroom: { kind: ['mattress'], head: ['none'] },
      home: { kind: ['bed'], head: ['wood', 'upholstered'] },
    },
    palette(s, r) {
      return { tick: pick(TICK, r), base: pick(BASE, r), duvet: pick(DUVET, r), uph: pick(UPH, r), wood: F.STAIN[pick(['natural', 'honey', 'walnut', 'whiteoak', 'espresso'], r)] };
    },
    details(s) {
      return s.kind === 'mattress' ? ['mattress', 'foundation', 'frame', 'pillow', 'tag'] : ['headboard', 'frame', 'mattress', 'duvet', 'pillow'];
    },
    build: (s, lod, m) => buildBed(s, lod, m),
  });

  function buildBed(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, rod, foot } = T;
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const [mw] = SIZE[s.size], kTick = lin(s.colors.tick), kWhite = lin(0xf6f4f0), probes = [];
    const pillows = (z, yHead) => {
      // two pillows side by side at the head (one, a twin's)
      const n = mw < 1.2 ? 1 : 2, pw = Math.min(0.66, (mw - 0.12) / n - 0.04);
      for (let i = 0; i < n; i++) {
        const cx = (i - (n - 1) / 2) * (pw + 0.04);
        if (!hi) { box('pillow.' + i, 'fabric', cx - pw / 2, cx + pw / 2, yHead - 0.46, yHead - 0.06, z, z + 0.12, 0, kWhite); continue; }
        // (a pillow: fat in the middle, thin at its seam, the corners drawn out, a dent where a head was)
        const sq = (a) => { const c = Math.cos(a), q = Math.sin(a), r = 1 / Math.pow(Math.pow(Math.abs(c), 5) + Math.pow(Math.abs(q), 5), 0.2); return [c * r, q * r]; };
        F.skin(m, 'pillow.' + i, 'fabric', 14, 28, (u, v) => { const [a, b] = sq(v * 2 * Math.PI), t = u < 0.5 ? u * 2 : 2 - u * 2, r = Math.sin(t * Math.PI / 2), h = Math.pow(Math.max(0, 1 - Math.pow(r, 3.2)), 0.55), x = a * r, y = b * r, dent = u > 0.5 ? 0.02 * Math.exp(-(x * x * 5 + (y + 0.1) * (y + 0.1) * 6)) - 0.004 * Math.sin(x * 9 + i * 2) * Math.sin(y * 7) * h : 0; return [cx + (x * pw) / 2, yHead - 0.26 + y * 0.2, u < 0.5 ? z + 0.035 * (1 - h) : z + 0.035 + 0.085 * h - dent]; }, kWhite, { wrap: true, flip: true });
      }
    };
    if (s.kind === 'mattress') {
      // the steel frame on its feet, the foundation, the mattress (a pillow top, its quilting a
      // band of tufts at L0), the pillows, the price card on its stand at the foot
      const zF = 0.16, zB = H - 0.3, mx0 = -mw / 2, mx1 = mw / 2, my0 = yf + 0.1, my1 = yb;
      box('frame', 'powder', mx0 + 0.04, mx1 - 0.04, my0 + 0.04, my1 - 0.04, zF - 0.03, zF, 0, lin(0x1e1e20), SHARP);
      for (const [x, y, j] of [[mx0 + 0.08, my0 + 0.08, 0], [mx1 - 0.08, my0 + 0.08, 1], [mx1 - 0.08, my1 - 0.08, 2], [mx0 + 0.08, my1 - 0.08, 3]]) foot('frame.foot.' + j, x, y, zF - 0.03, 0.022);
      box('foundation', 'fabric', mx0, mx1, my0, my1, zF, zB, N(0.012, 0), lin(s.colors.base));
      box('mattress', 'fabric', mx0, mx1, my0, my1, zB, H - 0.05, N(0.03, 0), kTick);
      box('mattress.top', 'fabric', mx0 + 0.01, mx1 - 0.01, my0 + 0.01, my1 - 0.01, H - 0.05, H, N(0.04, 0), kTick);
      if (hi) {
        // the quilting: a row of buttons down the top's length, two or three across
        const nx = mw < 1.2 ? 2 : 3, ny = 6;
        for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
          const x = mx0 + (mw * (i + 0.5)) / nx, y = my0 + 0.25 + ((my1 - my0 - 0.5) * (j + 0.5)) / ny;
          box('mattress.tuft.' + i + '.' + j, 'fabric', x - 0.015, x + 0.015, y - 0.015, y + 0.015, H - 0.004, H + 0.002, 0.006, lin(0xd8d4cc));
        }
      }
      pillows(H, my1);
      // (the price card: a little stand on the floor before the foot)
      const tx = mx1 - 0.18;
      box('tag.base', 'powder', tx - 0.08, tx + 0.08, yf, yf + 0.08, 0, 0.012, 0, lin(0x1e1e20), SHARP);
      rod('tag.post', 'chrome', [tx, yf + 0.04, 0.012], [tx, yf + 0.04, H - 0.06], 0.008, lin(0xd8dadc), { n: N(8, 4) });
      box('tag', 'paper', tx - 0.12, tx + 0.12, yf + 0.03, yf + 0.04, H - 0.06, H + 0.12, 0, lin(0xf8f6f0), SHARP);
      // (its size and price on it, both sides)
      if (hi) { const pr = { twin: 299, full: 399, queen: 499, king: 699 }[s.size] + 100 * (Math.round(s.w * 1e3 + s.h * 1e3) % 5), say = F.JP ? pr * 100 + '円' : String(pr); for (const sg of [-1, 1]) for (const [t, z, h, k] of [[s.size.toUpperCase(), H + 0.083, 0.03, 0x2a3a5a], [say, H + 0.012, 0.066, 0xb8282a]]) F.flatWords(m, 'tag.words', 'paper', t, { o: [tx, yf + (sg < 0 ? 0.03 : 0.04), z], u: [-sg, 0, 0], v: [0, 0, 1], w: [0, sg, 0] }, h, lin(k), { mid: 1, wide: 0.2, d: 0.001 }); }
    } else {
      // the made bed: a headboard against the wall, side rails and a foot rail on the floor, the
      // mattress in them, the duvet over it (turned down short of the pillows, hanging at the sides
      // and the foot), the pillows
      const hb = 0.06, mx0 = x0 + 0.03, mx1 = x1 - 0.03, my0 = yf + 0.03, my1 = yb - hb, zR = 0.32;
      const wood = s.head === 'wood', kH = wood ? lin(s.colors.wood) : lin(s.colors.uph), mH = wood ? 'oak' : 'fabric', hH = Math.min(1.25, H + 0.55);
      box('headboard', mH, x0, x1, yb - hb, yb, 0, hH, N(wood ? 0.01 : 0.03, 0), kH);
      box('frame.left', 'oak', x0, x0 + 0.03, yf, yb - hb, 0.08, zR, N(0.005, 0), lin(s.colors.wood));
      box('frame.right', 'oak', x1 - 0.03, x1, yf, yb - hb, 0.08, zR, N(0.005, 0), lin(s.colors.wood));
      box('frame.foot', 'oak', x0 + 0.032, x1 - 0.032, yf + 0.002, yf + 0.03, 0.09, zR - 0.015, N(0.005, 0), lin(s.colors.wood));
      for (const [x, y, j] of [[x0 + 0.035, yf + 0.035, 0], [x1 - 0.035, yf + 0.035, 1]]) box('frame.leg.' + j, 'oak', x - 0.027, x + 0.027, y - 0.027, y + 0.027, 0, 0.085, N(0.004, 0), lin(s.colors.wood));
      box('mattress', 'fabric', mx0, mx1, my0, my1, zR - 0.08, H, N(0.03, 0), kTick);
      // (the duvet: one soft cover over the top, puffed between its folds, its sides and foot hanging in loose waves,
      // turned back short of the pillows to show its lining)
      const kD = lin(s.colors.duvet), yT = my1 - 0.55, zLow = zR + 0.02, ww = mx1 - mx0, dl = yT - my0, sd = (s.w * 977 + s.d * 1381) % 7;
      if (!hi) {
        box('duvet', 'fabric', mx0 - 0.02, mx1 + 0.02, my0 - 0.02, yT, H, H + 0.05, 0, kD);
        box('duvet.side.l', 'fabric', mx0 - 0.03, mx0 - 0.005, my0 - 0.02, yT, zLow, H + 0.04, 0, kD); box('duvet.side.r', 'fabric', mx1 + 0.005, mx1 + 0.03, my0 - 0.02, yT, zLow, H + 0.04, 0, kD);
        box('duvet.foot', 'fabric', mx0 - 0.03, mx1 + 0.03, my0 - 0.03, my0 - 0.005, zLow, H + 0.04, 0, kD); box('duvet.fold', 'fabric', mx0 - 0.02, mx1 + 0.02, yT - 0.2, yT, H + 0.05, H + 0.08, 0, kWhite);
      } else {
        // how far past the mattress's edge a point of the cover lies, along the cloth, bent over the edge into the hang
        const hang = H + 0.01 - zLow, bend = 0.05, over = (e) => { if (e <= 0) return [0, 0]; const q = bend * Math.PI / 2; if (e < q) { const a = e / bend; return [bend * Math.sin(a), bend * (1 - Math.cos(a))]; } return [bend, bend + (e - q)]; };
        const P = (u, v) => {
          const xs = -(ww / 2 - 0.02) - hang + u * (ww - 0.04 + 2 * hang), ys = my0 + 0.02 - hang + v * (yT - 0.05 - my0 - 0.02 + hang), ex = Math.abs(xs) - (ww / 2 - 0.02), ey = my0 + 0.02 - ys, sx = Math.sign(xs), [ox, dx] = over(ex), [oy, dy] = over(ey);
          const e = Math.min(1, Math.max(ex, ey, 0) / hang), top = Math.max(0, 1 - Math.max(ex, ey, -0.09) / -0.09 > 0 ? 0 : 1), puff = 0.018 * Math.sin(xs * 5.1 + sd) * Math.sin(ys * 4.3 + sd * 2) + 0.012 * Math.sin(xs * 11 + ys * 3 + sd) * Math.sin(ys * 9.7 - xs * 2);
          const wv = 0.011 * e * (Math.sin((ex > ey ? ys : xs) * 19 + sd * 3) + 0.6 * Math.sin((ex > ey ? ys : xs) * 33 + sd)), cx = (mx0 + mx1) / 2, both = ex > 0 && ey > 0, down = both ? Math.min(hang, Math.hypot(dx, dy)) : Math.max(dx, dy);
          const pull = both ? 0.75 : 1, ed2 = Math.max(0, Math.min(1, -Math.max(ex, ey) / 0.12));
          return [cx + sx * Math.min(Math.abs(xs), ww / 2 - 0.02) + sx * (ox * pull + (ex > 0 ? Math.max(0, wv) : 0)), Math.max(ys, my0 + 0.02) - (oy * pull + (ey > 0 ? Math.max(0, wv) : 0)), Math.max(zLow, H + 0.038 + puff * ed2 - down)];
        };
        box('duvet', 'fabric', mx0 + 0.12, mx1 - 0.12, my0 + 0.12, yT - 0.12, H - 0.004, H + 0.014, 0, kD);
        F.skin(m, 'duvet', 'fabric', 44, 40, P, kD, { uv: 3 });
        // (the fold back: a soft roll across, its lining over the top)
        const fz = (x) => H + 0.058 + 0.006 * Math.sin(x * 7 + sd), oval = K.circle(1, 14).map(([a, b]) => [a * 0.105, b * 0.026]), nx = 14, half = ww / 2 + 0.012;
        m.as('duvet', 'fabric', () => K.sweepPath(m, Array.from({ length: nx + 1 }, (_, q) => { const x = -half + (2 * half * q) / nx; return [(mx0 + mx1) / 2 + x, yT - 0.1 + 0.008 * Math.sin(x * 5 + sd), fz(x)]; }), oval, kWhite, [0, 1, 0], { scale: (q, n) => (q === 0 || q === n - 1 ? 0.82 : 1) }), { joint: true });
        for (const sx of [-1, 1]) m.as('duvet', 'fabric', () => K.sweepPath(m, [[sx * (ww / 2 - 0.02), yT - 0.1, H + 0.055], [sx * (ww / 2 + 0.012), yT - 0.1, H + 0.04], [sx * (ww / 2 + 0.024), yT - 0.1, H - 0.02], [sx * (ww / 2 + 0.026), yT - 0.1, zLow + 0.02]], oval.map(([a, b]) => [a, b * 0.45]), kWhite, [0, 1, 0]), { joint: true });
      }
      pillows(H, my1);
    }
    probes.push({ name: 'height', size: 'h', value: H, range: BK[s.kind].h });
    return { probes, surfaces: [], mount: 'floor', clearance: { front: 0.6, back: 0, side: 0.6 } };
  }
})();
