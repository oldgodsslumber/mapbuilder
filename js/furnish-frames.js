// Side-chair frames for the furniture catalog (section 14.1, family 12, the frames row): chairs whose
// frame is the whole design, so they are their own family, `frames`, not options of `chair`. Kinds:
// `bistro` (wrought iron: a round seat on splayed rod legs with a ring, a hoop back with bars and
// scrolls), `rattan` (bentwood: the rear legs bend up into the back hoop, a cane seat on a rattan
// ring), `log` (pine logs: legs, rails, split-log seat, back rails between the tall rear legs),
// `equipal` (the Mexican cedar drum chair, its leather back taller than the lounge one) and `captain`
// (a saddle seat on turned splayed legs with an H stretcher, spindles carrying a low horseshoe arm
// rail). Every chair carries a seat anchor (meta.seats). Front toward -y. Loads after
// js/furnish-equipment.js (F.kitTools) and furnish.js (F.STAIN).
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish, K = MB.meshkit;
  const { lin, add, sub, scl, unit } = K;
  const pick = F.pick;
  const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

  const FK = {
    bistro: { w: [0.42, 0.46], d: [0.46, 0.5], h: [0.84, 0.92], sh: [0.44, 0.47] },
    rattan: { w: [0.44, 0.48], d: [0.5, 0.55], h: [0.86, 0.94], sh: [0.45, 0.47] },
    log: { w: [0.48, 0.54], d: [0.5, 0.56], h: [0.95, 1.05], sh: [0.45, 0.48] },
    equipal: { w: [0.56, 0.62], d: [0.56, 0.62], h: [0.84, 0.9], sh: [0.42, 0.45] },
    captain: { w: [0.56, 0.62], d: [0.5, 0.56], h: [0.72, 0.78], sh: [0.44, 0.47] },
  };
  F.family({
    id: 'frames', name: 'Side-chair frames', kind: 'seat',
    budget: (s) => ({ l0: { bistro: 4200, rattan: 3600, log: 3600, equipal: 9000, captain: 5200 }[s.kind], l1: { bistro: 400, rattan: 400, log: 500, equipal: 300, captain: 600 }[s.kind] }),
    slots: { kind: Object.keys(FK), finish: ['black', 'white', 'green'], species: ['oak', 'maple', 'cherry', 'walnut'] },
    dims: { w: (s) => FK[s.kind].w, d: (s) => FK[s.kind].d, h: (s) => FK[s.kind].h, sh: (s) => FK[s.kind].sh },
    rules(s) {
      const out = [], def = (k) => s[k] !== undefined;
      if (def('finish') && def('kind') && s.finish !== 'black' && s.kind !== 'bistro') out.push('only wrought iron is painted');
      if (def('species') && def('kind') && s.species !== 'oak' && s.kind !== 'captain') out.push('only the captain\'s chair takes a species (oak as a placeholder)');
      return out;
    },
    styles: {
      patio: { kind: ['bistro'], finish: ['black', 'white', 'green'] },
      cafe: { kind: ['bistro', 'rattan'], finish: ['black'] },
      lodge: { kind: ['log', 'captain'], finish: ['black'], species: ['oak', 'maple'] },
      cantina: { kind: ['equipal'], finish: ['black'] },
      tavern: { kind: ['captain'], finish: ['black'], species: ['oak', 'maple', 'cherry', 'walnut'] },
    },
    palette(s, r) {
      return {
        iron: { black: 0x1e1e20, white: 0xe8e6e0, green: 0x2a4a32 }[s.finish] || 0x1e1e20,
        wood: F.STAIN[pick({ oak: ['natural', 'honey', 'espresso'], maple: ['maple', 'honey'], cherry: ['cherry'], walnut: ['walnut'] }[s.species] || ['natural'], r)],
        seed: Math.floor(r() * 1e9),
      };
    },
    details(s) {
      return ({
        bistro: ['seat', 'leg', 'ring', 'back', 'back.bar', 'back.scroll'],
        rattan: ['seat', 'seat.frame', 'leg', 'back', 'back.rail'],
        log: ['leg', 'rail', 'seat', 'back.rail'],
        equipal: ['base', 'seat', 'back'],
        captain: ['seat', 'leg', 'stretcher', 'spindle', 'rail'],
      })[s.kind];
    },
    build: (s, lod, m) => buildFrame(s, lod, m),
  });

  function buildFrame(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod } = T;
    const W = s.w, D = s.d, H = s.h, SH = s.sh, yf = -D / 2, yb = D / 2;
    const kI = lin(s.colors.iron), kW = lin(s.colors.wood), kRat = lin(0xc8a46a), kCane = lin(0xd8bc84);
    const seats = [], probes = [{ name: 'seat', size: 'sh', value: SH, range: FK[s.kind].sh }];
    // a tube along a path (closed or not), a round section
    const tube = (name, mat, path, r, k, o = {}) => m.as(name, mat, () => K.sweepPath(m, path, K.circle(r, hi ? 8 : 4), k, o.side || [0, 0, 1], { closed: !!o.closed }), { joint: true });
    // a point on the segment a-b at height z
    const atZ = (a, b, z) => lerp(a, b, (z - a[2]) / (b[2] - a[2]));
    switch (s.kind) {
      case 'bistro': {
        // the round seat, its legs on the diagonals splaying out to the floor, a ring low down
        const r = Math.min(W, D) / 2 - 0.02, ys = -0.01, lr = 0.011;
        lathe('seat', 'iron', [0, ys, SH - 0.02], [0, 0, 1], [[0, r - 0.006], [0.014, r], [0.02, r - 0.008]], N(32, 8), kI);
        const legs = [0, 1, 2, 3].map((i) => { const a = Math.PI / 4 + (i * Math.PI) / 2, c = Math.cos(a), sn = Math.sin(a); return [[c * (r + 0.03), ys + sn * (r + 0.03), 0.004], [c * r * 0.7, ys + sn * r * 0.7, SH - 0.014]]; });
        legs.forEach(([a, b], i) => {
          rod('leg.' + i, 'iron', a, b, lr, kI, { n: N(8, 4) });
          lathe('leg.' + i + '.foot', 'iron', [a[0], a[1], 0], [0, 0, 1], [[0, 0.016], [0.008, 0.016], [0.014, 0.01]], N(10, 4), kI);
        });
        // the ring: through the legs at 0.2 m, its tube sitting on their outsides
        const p = atZ(legs[0][0], legs[0][1], 0.2), rr = Math.hypot(p[0], p[1] - ys) + 0.008, n = N(28, 8);
        tube('ring', 'iron', Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [Math.cos(a) * rr, ys + Math.sin(a) * rr, 0.2]; }), 0.006, kI, { closed: true });
        // the back: a hoop rising from the seat's rear, leaning back, with bars and scrolls in it
        const hw = r * 0.84, yr = ys + r * 0.5, hb = H - SH, lean = 0.14, nh = N(18, 6);
        const hp = (x, z) => [x, yr + lean * (z - SH), z];
        const hoop = Array.from({ length: nh + 1 }, (_, i) => { const t = (Math.PI * i) / nh; return hp(hw * Math.cos(t), SH - 0.006 + (hb - 0.004) * Math.sin(t)); });
        tube('back', 'iron', hoop, 0.008, kI, { side: [0, 1, 0] });
        const zAt = (x) => SH - 0.006 + (hb - 0.004) * Math.sqrt(Math.max(0, 1 - (x / hw) ** 2));
        const bars = [-hw * 0.45, 0, hw * 0.45];
        bars.forEach((x, i) => rod('back.bar.' + i, 'iron', hp(x, SH - 0.004), hp(x, zAt(x) - 0.002), 0.006, kI, { n: N(6, 4) }));
        if (hi) {
          // two scrolls: rings between the bars, each touching both
          const rs = (hw * 0.45) / 2, zc = SH + hb * 0.5;
          for (const [x, j] of [[-rs, 0], [rs, 1]]) {
            const c = hp(x, zc);
            tube('back.scroll.' + j, 'iron', Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return add(c, [Math.cos(a) * rs, Math.sin(a) * rs * lean, Math.sin(a) * rs]); }), 0.005, kI, { closed: true, side: [0, 1, 0] });
          }
        }
        seats.push({ p: [0, ys - 0.03, SH], facing: [0, -1], h: SH });
        break;
      }
      case 'rattan': {
        // a ring of rattan pole under the cane seat; front legs straight down; the rear legs bend
        // up into the back hoop as one pole; a back rail across low in the hoop
        const sw = W - 0.04, sd = D - 0.08, ys = -0.02, pr = 0.014, fz = SH - 0.03, cr = 0.06;
        const rx = sw / 2 - pr, ry0 = ys - sd / 2 + pr, ry1 = ys + sd / 2 - pr, nc = N(4, 1);
        const ringPath = [];
        for (const [cx, cy, a0] of [[rx - cr, ry0 + cr, -Math.PI / 2], [rx - cr, ry1 - cr, 0], [-rx + cr, ry1 - cr, Math.PI / 2], [-rx + cr, ry0 + cr, Math.PI]]) for (let i = 0; i <= nc; i++) { const a = a0 + (Math.PI / 2) * (i / nc); ringPath.push([cx + cr * Math.cos(a), cy + cr * Math.sin(a), fz]); }
        tube('seat.frame', 'beech', ringPath, pr, kRat, { closed: true });
        box('seat', 'rattan', -rx + 0.004, rx - 0.004, ry0 + 0.004, ry1 - 0.004, fz + 0.004, SH, N(0.008, 0), kCane);
        // front legs: under the ring's front corners
        for (const [sx, j] of [[-1, 0], [1, 1]]) rod('leg.' + j, 'beech', [sx * (rx - 0.03), ry0 + 0.02, 0], [sx * (rx - 0.03), ry0 + 0.02, fz + 0.004], pr, kRat, { n: N(10, 4) });
        // the rear legs and back: one pole, floor (splayed back) to the ring's rear, up and over
        const yr = ry1 - 0.005, lean = 0.12, bw = rx - 0.02, top = H - pr, nb = N(12, 4);
        const pole = [[-bw, yr + 0.05, 0.0018], [-bw, yr, fz], [-bw, yr + lean * (top - 0.12 - fz), top - 0.12]];
        for (let i = 1; i < nb; i++) { const t = Math.PI - (Math.PI * i) / nb; pole.push([bw * Math.cos(t), yr + lean * (top - 0.12 + 0.12 * Math.sin(t) - fz), top - 0.12 + 0.12 * Math.sin(t)]); }
        pole.push([bw, yr + lean * (top - 0.12 - fz), top - 0.12], [bw, yr, fz], [bw, yr + 0.05, 0.0018]);
        // (a corner where the leg meets the ring is rounded off by an extra point either side)
        tube('back', 'beech', pole, pr, kRat, { side: [1, 0, 0] });
        const bz = fz + 0.18, by = yr + lean * (bz - fz);
        rod('back.rail', 'beech', [-bw + 0.006, by, bz], [bw - 0.006, by, bz], 0.011, kRat, { n: N(8, 4) });
        if (hi) rod('back.rail.b', 'beech', [-bw + 0.006, by + lean * 0.14, bz + 0.14], [bw - 0.006, by + lean * 0.14, bz + 0.14], 0.011, kRat, { n: 8 });
        seats.push({ p: [0, ys - 0.03, SH], facing: [0, -1], h: SH });
        break;
      }
      case 'log': {
        // pine logs: four legs (the rear two run up into the back), side rails under the seat,
        // a split-log seat across them, low stretchers, two back rails
        const rl = 0.032, rr = 0.022, sink = 0.014, lx = W / 2 - rl, fy = yf + rl + 0.01, by = yb - rl - 0.01, kL = lin(0xc89a62), kS = lin(0xd8ac72);
        const lrod = (nm, a, b, r) => {
          if (hi) return rod(nm, 'pine', a, b, r, kL, { n: 12 });
          box(nm, 'pine', Math.min(a[0], b[0]) - (a[0] === b[0] ? r : 0), Math.max(a[0], b[0]) + (a[0] === b[0] ? r : 0), Math.min(a[1], b[1]) - (a[1] === b[1] ? r : 0), Math.max(a[1], b[1]) + (a[1] === b[1] ? r : 0), Math.min(a[2], b[2]) - (a[2] === b[2] ? r : 0), Math.max(a[2], b[2]) + (a[2] === b[2] ? r : 0), 0, kL);
        };
        const sz = SH - 0.045 - rr;
        for (const [sx, j] of [[-1, 0], [1, 1]]) { lrod('leg.f.' + j, [sx * lx, fy, 0], [sx * lx, fy, SH - 0.05], rl); lrod('leg.b.' + j, [sx * lx, by, 0], [sx * lx, by, H], rl); }
        // rails: along y on each side under the seat, and stretchers low down (ends in the legs)
        const e = rl - sink;
        for (const [sx, j] of [[-1, 0], [1, 1]]) {
          lrod('rail.' + j, [sx * lx, fy + e, sz], [sx * lx, by - e, sz], rr);
          lrod('rail.low.' + j, [sx * lx, fy + e, 0.16], [sx * lx, by - e, 0.16], rr * 0.85);
        }
        lrod('rail.front', [-lx + e, fy, 0.22], [lx - e, fy, 0.22], rr * 0.85);
        // the seat: split logs across x lying on the side rails (5 mm into them)
        const ns = N(5, 1), sy0 = fy - rl + 0.005, sy1 = by - rl - 0.002, pw = (sy1 - sy0) / ns;
        for (let i = 0; i < ns; i++) box('seat' + (ns > 1 ? '.' + i : ''), 'pine', -lx - rl + 0.006, lx + rl - 0.006, sy0 + i * pw + N(0.002, 0), sy0 + (i + 1) * pw - N(0.002, 0), sz + rr - 0.005, SH, N(0.012, 0), kS);
        // the back rails between the rear legs
        for (const [z, j] of [[H - 0.09, 0], [SH + 0.2, 1]]) lrod('back.rail.' + j, [-lx + e, by, z], [lx - e, by, z], rr);
        seats.push({ p: [0, (sy0 + sy1) / 2, SH], facing: [0, -1], h: SH });
        break;
      }
      case 'equipal': {
        // a drum of cedar slats, a leather seat, a tall curved leather back round the rear
        const kCedar = lin(0xb8844a), kLeather = lin(0xb87a3e), rD = Math.min(W, D) / 2 - 0.02;
        if (hi) { // (split cedar crossed in Xs between hoops, rawhide tied at each crossing; pigskin stretched over the seat and round the back, tacked and laced)
          const R9 = (z) => { const pr = [[0, 0.93], [0.05, 0.88], [SH * 0.5, 0.8], [SH - 0.06, 0.92], [SH, 1]]; let i = 0; while (i < 3 && z > pr[i + 1][0]) i++; const [z0, r0] = pr[i], [z1, r1] = pr[i + 1], t = (z - z0) / (z1 - z0); return rD * (r0 + (r1 - r0) * t) - 0.012; }, nx = 13, zA = 0.018, zB = SH - 0.045, kd = kCedar.map((v) => v * 0.62), kr = lin(0xe0c898), kl2 = kLeather.map((v) => v * 0.74), at = (an, z, e) => [Math.cos(an) * (R9(z) + e), Math.sin(an) * (R9(z) + e), z];
          for (const g of [-1, 1]) for (let i = 0; i < nx; i++) { const t0 = (i * 2 * Math.PI) / nx, sw = 0.52, pts = Array.from({ length: 6 }, (_, j) => at(t0 + g * sw * (j / 5 - 0.5), zA + ((zB - zA) * j) / 5, g > 0 ? 0.0045 : -0.0025)); m.as('base', 'oak', () => K.sweepPath(m, pts, [[-0.0035, -0.012], [0.0035, -0.012], [0.0035, 0.012], [-0.0035, 0.012]], g > 0 ? kCedar : kCedar.map((v) => v * 0.86), [Math.cos(t0), Math.sin(t0), 0], { smooth: false }), { joint: true, sharp: true }); }
          for (let i = 0; i < nx; i++) { const a9 = (i * 2 * Math.PI) / nx, p = at(a9, (zA + zB) / 2, 0.007); lathe('base', 'leather', p, [Math.cos(a9), Math.sin(a9), 0], [[0, 0.011], [0.004, 0.01], [0.006, 0.004]], 8, kr); }
          const hoop = (n, mat, z, r, rr, k, nn = 32) => m.as(n, mat, () => K.torus(m, [0, 0, z], [0, 0, 1], r, rr, nn, 7, k), { joint: true }); hoop('base', 'oak', 0.0135, R9(0.013) + 0.002, 0.0135, kd); hoop('base', 'oak', SH * 0.5 - 0.014, R9(SH * 0.5) - 0.012, 0.007, kd); hoop('base', 'oak', SH - 0.045, R9(SH - 0.045) - 0.0, 0.0135, kd); lathe('base', 'oak', [0, 0, SH - 0.05], [0, 0, 1], [[0, rD - 0.03], [0.022, rD - 0.02]], 32, kd);
          lathe('seat', 'leather', [0, 0, SH - 0.044], [0, 0, 1], [[0, rD - 0.004], [0.006, rD], [0.028, rD], [0.036, rD - 0.006], [0.041, rD - 0.03], [0.0405, rD * 0.8], [0.0375, rD * 0.62]], 32, kLeather); hoop('seat', 'leather', SH - 0.012, rD - 0.0035, 0.006, kl2); for (let i = 0; i < 22; i++) { const a9 = (i * 2 * Math.PI) / 22; lathe('seat', 'brass', [Math.cos(a9) * (rD - 0.0005), Math.sin(a9) * (rD - 0.0005), SH - 0.028], [Math.cos(a9), Math.sin(a9), 0], [[0, 0.0055], [0.0035, 0.003]], 6, lin(0x9a7434)); }
          const b0 = Math.PI * 0.05, b1 = Math.PI * 0.95, rb = rD * 0.96, zb = SH - 0.012, bh = H - zb - 0.009, arc = (t, z, e) => { const a9 = b0 + (b1 - b0) * t, r = rb + e; return [r * Math.cos(a9), r * Math.sin(a9), z]; }, belly = (u, v) => 0.009 * Math.sin(Math.PI * v) * (0.4 + 0.6 * Math.abs(Math.sin(u * Math.PI * 4))); F.sheet(m, hi, 'back', 'leather', (u, v) => arc(u, zb + bh * v, belly(u, v)), kLeather, { nu: 28, nv: 5, t: 0.011 });
          const tb = (z, r9, k, e = 0) => m.as('back', 'leather', () => K.sweepPath(m, Array.from({ length: 25 }, (_, i) => arc(i / 24, z, e)), K.circle(r9, 8), k, [0, 0, 1]), { joint: true }); tb(zb + bh, 0.0095, kl2); tb(zb + 0.02, 0.007, kl2, 0.004); for (const t of [0, 1]) m.as('back', 'leather', () => K.sweepPath(m, [arc(t, zb + 0.004, 0), arc(t, zb + bh * 0.5, 0), arc(t, zb + bh, 0)], K.circle(0.0095, 8), kl2, [1, 0, 0]), { joint: true });
          for (let i = 0; i <= 8; i++) { const t = 0.03 + (0.94 * i) / 8, p = arc(t, zb - 0.02, 0.0125), q = arc(t, zb + bh * 0.93, 0.0125); if (i > 0 && i < 8) m.as('back', 'oak', () => K.sweepPath(m, [p, q], [[-0.003, -0.011], [0.003, -0.011], [0.003, 0.011], [-0.003, 0.011]], kCedar, [Math.cos(b0 + (b1 - b0) * t), Math.sin(b0 + (b1 - b0) * t), 0], { smooth: false }), { joint: true, sharp: true }); for (const z of [0.86, 0.12]) { const o = arc(t, zb + bh * z, 0.0135), a9 = b0 + (b1 - b0) * t; if (i > 0 && i < 8) lathe('back', 'brass', o, [Math.cos(a9), Math.sin(a9), 0], [[0, 0.006], [0.0045, 0.0035]], 6, lin(0x9a7434)); } }
          seats.push({ p: [0, -0.04, SH], facing: [0, -1], h: SH }); break; }
        lathe('base', 'oak', [0, 0, 0], [0, 0, 1], [[0, rD * 0.92], [0.04, rD * 0.84], [0.08, rD * 0.78], [SH * 0.5, rD * 0.8], [SH - 0.1, rD * 0.86], [SH - 0.03, rD]], N(32, 8), kCedar);
        lathe('seat', 'leather', [0, 0, SH - 0.03], [0, 0, 1], [[0, rD], [0.022, rD - 0.01], [0.03, rD - 0.05]], N(32, 8), kLeather);
        const n = N(24, 4), a0 = Math.PI * 1.05, a1 = Math.PI * 1.95, bh = H - SH + 0.012;
        const path = Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [rD * 0.96 * Math.cos(a), -rD * 0.96 * Math.sin(a), SH - 0.012]; });
        m.as('back', 'leather', () => K.sweepPath(m, path, [[0, -0.014], [bh, -0.014], [bh, 0.014], [0, 0.014]], kLeather, [0, 0, 1], { smooth: false }), { joint: true });
        seats.push({ p: [0, -0.04, SH], facing: [0, -1], h: SH });
        break;
      }
      default: {
        // captain's chair: a saddle seat, turned legs splayed out to the floor, an H stretcher,
        // spindles round the back carrying the horseshoe arm rail
        const st = 0.04, ys = -0.01, sw = W - 0.04, sd = D - 0.04, wMat = s.species || 'oak';
        box('seat', wMat, -sw / 2, sw / 2, ys - sd / 2, ys + sd / 2, SH - st, SH, N(0.014, 0), kW);
        const lx = sw / 2 - 0.07, ly = sd / 2 - 0.07, splay = 0.045;
        const legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => [[sx * (lx + splay), ys + sy * (ly + splay), 0.0015], [sx * lx, ys + sy * ly, SH - st + 0.01]]);
        legs.forEach(([a, b], i) => {
          const L = Math.hypot(...sub(b, a));
          lathe('leg.' + i, wMat, a, sub(b, a), [[0, 0.016], [0.12 * L, 0.019], [0.36 * L, 0.023], [0.42 * L, 0.017], [0.48 * L, 0.023], [0.86 * L, 0.018], [L, 0.015]], N(12, 4), kW);
        });
        // the H stretcher: front to back on each side, a cross piece between their middles
        const zS = 0.17, sr = 0.012, rL = 0.02;
        const side = [[0, 3], [1, 2]].map(([f, b], j) => {
          const pa = atZ(legs[f][0], legs[f][1], zS), pb = atZ(legs[b][0], legs[b][1], zS), d = unit(sub(pb, pa)), e = rL - 0.01;
          rod('stretcher.' + j, wMat, add(pa, scl(d, e)), sub(pb, scl(d, e)), sr, kW, { n: N(8, 4) });
          return scl(add(pa, pb), 0.5);
        });
        const dx = unit(sub(side[1], side[0]));
        rod('stretcher.mid', wMat, add(side[0], scl(dx, sr - 0.006)), sub(side[1], scl(dx, sr - 0.006)), 0.011, kW, { n: N(8, 4) });
        // the arm rail: a flat horseshoe round the back, its ends over the front of the seat
        const rz = H - 0.012, rx = sw / 2 - 0.035, ry = sd / 2 - 0.04, a0 = -0.2 * Math.PI, a1 = 1.2 * Math.PI, nr = N(28, 8);
        const at = (a, z) => [rx * Math.cos(a), ys + 0.02 + ry * Math.sin(a), z];
        const rail = Array.from({ length: nr + 1 }, (_, i) => at(a0 + ((a1 - a0) * i) / nr, rz));
        m.as('rail', wMat, () => K.sweepPath(m, rail, hi ? K.rrect(0.026, 0.012, 0.008, 2) : [[-0.026, -0.012], [0.026, -0.012], [0.026, 0.012], [-0.026, 0.012]], kW, [0, 0, 1], { smooth: hi }), { joint: true });
        // spindles from the seat into the rail
        const ns = N(11, 5);
        for (let i = 0; i < ns; i++) {
          const a = a0 + 0.08 + ((a1 - a0 - 0.16) * i) / (ns - 1);
          rod('spindle.' + i, wMat, at(a, SH - 0.008), at(a, rz), i === 0 || i === ns - 1 ? 0.012 : 0.009, kW, { n: N(8, 4) });
        }
        seats.push({ p: [0, ys - 0.04, SH], facing: [0, -1], h: SH });
      }
    }
    return { probes, seats, surfaces: [], mount: 'floor', clearance: { front: 0.5, back: 0.1, side: 0 }, collideSplit: [SH + 0.02] };
  }
})();
