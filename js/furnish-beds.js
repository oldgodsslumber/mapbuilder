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
    budget: (s) => ({ l0: { mattress: 4000, bed: 5000 }[s.kind], l1: { mattress: 400, bed: 500 }[s.kind] }),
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
        box('pillow.' + i, 'fabric', cx - pw / 2, cx + pw / 2, yHead - 0.46, yHead - 0.06, z, z + 0.12, N(0.05, 0), kWhite);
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
      // (the duvet: a slab over the top from the foot to short of the pillows, its sides hanging)
      const kD = lin(s.colors.duvet), yT = my1 - 0.55;
      box('duvet', 'fabric', mx0 - 0.02, mx1 + 0.02, my0 - 0.02, yT, H, H + 0.05, N(0.025, 0), kD);
      box('duvet.side.l', 'fabric', mx0 - 0.03, mx0 - 0.005, my0 - 0.02, yT, zR + 0.02, H + 0.04, N(0.01, 0), kD);
      box('duvet.side.r', 'fabric', mx1 + 0.005, mx1 + 0.03, my0 - 0.02, yT, zR + 0.02, H + 0.04, N(0.01, 0), kD);
      box('duvet.foot', 'fabric', mx0 - 0.03, mx1 + 0.03, my0 - 0.03, my0 - 0.005, zR + 0.02, H + 0.04, N(0.01, 0), kD);
      box('duvet.fold', 'fabric', mx0 - 0.02, mx1 + 0.02, yT - 0.2, yT, H + 0.05, H + 0.08, N(0.02, 0), kWhite);
      pillows(H, my1);
    }
    probes.push({ name: 'height', size: 'h', value: H, range: BK[s.kind].h });
    return { probes, surfaces: [], mount: 'floor', clearance: { front: 0.6, back: 0, side: 0.6 } };
  }
})();
