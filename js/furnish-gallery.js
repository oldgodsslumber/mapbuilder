// An art gallery's own pieces. `artpanel`: a wall standing free, paintings on both faces. Looks: slab,
// posts, timber, rail. `sculpture`: a work on its plinth. Looks: ring, stones, heron, vessel, twist, sail,
// fluke, knot. `easel`: a painting being shown or worked on. Looks: tripod, studio, aframe, display.
// `frameboard`: corners of frame to choose from, on a board. Looks: grid, bars, boxes, slope.
// The paintings are the homes' own (F.homePictures, js/furnish-homewalls.js). No words.
// Front toward -y, back at +y. Loads after js/furnish-shopfit.js (the paintings are looked up when drawn).
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB, F = MB.furnish, K = MB.meshkit, { lin, torus } = K, { pick } = F, PI = Math.PI, Z = [0, 0, 1], X = [1, 0, 0], Y = [0, 1, 0];
  const AL = { grain: [1, 0, 0] }, UP = { grain: [0, 0, 1] }, SJ = { as: { sharp: true, joint: true } }, JT = { joint: true };
  const SPECIES = { oak: ['natural', 'whiteoak'], walnut: ['walnut'], maple: ['maple'], pine: ['natural'] };
  const stain = (s, r) => F.STAIN[pick(SPECIES[s.species] || ['natural'], r)];
  const half = (w) => (Math.round(w * 5e3) + 0.3) / 1e4;
  const ART = { coast: ['sea', 'ship', 'landscape', 'sea'], country: ['landscape', 'still', 'botanical', 'landscape'], modern: ['abstract', 'lines', 'abstract', 'poster'], photo: ['photo'] };
  const FRAMES = { gilt: [0xb8923e, 'brass', 0.05], black: [0x1c1d1f, 'gloss', 0.02], white: [0xf0efea, 'gloss', 0.024], natural: [0xc49a64, 'oak', 0.024], bare: [0xe8e4da, 'fabric', 0] };
  const TALL = ['botanical', 'lines', 'poster', 'portrait'];
  // a painting in its frame on the plane yb, facing -y (sg 1) or, turned about, +y (sg -1): a..b, c..d
  const painting = (m, hi, R, nm, a, b, c, d, yb, frame, kind, sg = 1) => {
    const at = (p) => [p[0] * sg, p[1] * sg, p[2]], M = { full: m.full, as: (_, q, f, o) => m.as(nm + '.art', q, f, o), tri: (p, q, r, n, k, na, nb, nc, kb, kc) => m.tri(at(p), at(q), at(r), at(n), k, na && at(na), nb && at(nb), nc && at(nc), kb, kc) };
    const bx = (name, mat, x0, x1, y0, y1, z0, z1, k) => m.as(name, mat, () => K.rbox(m, at([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]), X, (x1 - x0) / 2, Y, (y1 - y0) / 2, Z, (z1 - z0) / 2, hi && Math.max(z1 - z0, x1 - x0) / 190 < Math.min(z1 - z0, x1 - x0, y1 - y0) / 3 ? Math.max(0.003, Math.max(z1 - z0, x1 - x0) / 190) : 0, k), { joint: true, sharp: true });
    const [kF, mt, f] = FRAMES[frame], t = f ? 0.03 : 0.036, { Pic, PAINT } = F.homePictures, mat = f && ['photo', 'lines', 'botanical', 'abstract'].includes(kind) && Math.min(b - a, d - c) > 0.3 ? 0.055 : 0;
    if (!f || !hi) { bx(nm, mt, a, b, yb - t, yb, c, d, lin(kF)); PAINT[kind](Pic({ hi, rnd: R }, M, nm + '.art', a + f + 0.0005, b - f - 0.0005, c + f + 0.0005, d - f - 0.0005, yb - t - 0.0011), R); return; }
    for (const [x0, x1, z0, z1] of [[a, b, d - f, d], [a, b, c, c + f], [a + 0.0004, a + f, c + f + 0.0004, d - f - 0.0004], [b - f, b - 0.0004, c + f + 0.0004, d - f - 0.0004]]) bx(nm, mt, x0, x1, yb - t, yb, z0, z1, lin(kF));
    bx(nm, 'paper', a + f - 0.004, b - f + 0.004, yb - 0.01, yb - 0.0012, c + f - 0.004, d - f + 0.004, lin(0xf6f4ec)); const e = f + mat; PAINT[kind](Pic({ hi, rnd: R }, M, nm + '.art', a + e, b - e, c + e, d - e, yb - 0.0111), R);
  };
  const rngOf = (s) => F.rng((s.colors.stock ?? s.colors.seed) | 0);
  const palette = (s, r) => ({ wood: stain(s, r), wall: pick([0xf4f2ec, 0xf4f2ec, 0x3a4048, 0x5a6a70, 0xe4ddd0], r), stock: Math.floor(r() * 1e9), seed: Math.floor(r() * 1e9) });

  F.family({
    id: 'artpanel', name: 'Standing walls of art', kind: 'partition', budget: { l0: 26000, l1: 1800 },
    slots: { look: ['slab', 'posts', 'timber', 'rail'], art: Object.keys(ART), frame: Object.keys(FRAMES), species: Object.keys(SPECIES) },
    dims: { w: () => [1.6, 2.8], d: (s) => (s.look === 'slab' ? [0.24, 0.34] : [0.44, 0.56]), h: () => [2.1, 2.45] },
    rules: (s) => (s.art && s.frame === 'gilt' && ['modern', 'photo'].includes(s.art) ? ['modern work has no gilt frame'] : []),
    styles: { gallery: { look: ['slab', 'posts', 'timber', 'rail'] }, coastal: { look: ['slab', 'timber', 'posts'], art: ['coast', 'country'], frame: ['natural', 'white', 'gilt'] }, modern: { look: ['slab', 'posts', 'rail'], art: ['modern', 'photo'], frame: ['black', 'white', 'bare', 'natural'] } },
    palette, details: (s) => ({ slab: ['wall', 'plinth'], posts: ['post', 'wall', 'foot'], timber: ['post', 'wall', 'foot'], rail: ['post', 'rail', 'foot'] })[s.look].concat('picture'),
    build(s, lod, m) {
      const hi = lod === 0, N = (a, b) => (hi ? a : b), R = rngOf(s), T = F.kitTools(m, hi), { box, rod } = T, x1 = half(s.w), x0 = -x1, D = s.d, H = s.h, kP = lin(s.colors.wall), kI = lin(0x232427), kW = lin(s.colors.wood); let t, a = x0, b = x1, zc = 0.9;
      if (s.look === 'slab') { t = D; box('wall', 'paper', x0, x1, -D / 2, D / 2, 0.09, H, 0, kP, SJ); box('plinth', 'plastic', x0 + 0.02, x1 - 0.02, -D / 2 + 0.02, D / 2 - 0.02, 0, 0.0905, 0, lin(0x2a2a2c), SJ); }
      else if (s.look === 'posts') { t = 0.09; for (const [i, x] of [[0, x0 + 0.02], [1, x1 - 0.02]]) { box('post.' + i, 'powder', x - 0.02, x + 0.02, -0.02, 0.02, 0.0115, H, 0, kI, SJ); box('foot.' + i, 'powder', x - 0.02, x + 0.02, -D / 2, D / 2, 0, 0.012, 0, kI, SJ); } a = x0 + 0.039; b = x1 - 0.039; box('wall', 'paper', a, b, -t / 2, t / 2, 0.32, H - 0.03, 0, kP, SJ); }
      else if (s.look === 'timber') { t = 0.07; for (const [i, x] of [[0, x0 + 0.04], [1, x1 - 0.04]]) { box('post.' + i, s.species, x - 0.04, x + 0.04, -0.045, 0.045, 0.0595, H, N(0.004, 0), kW, UP); box('foot.' + i, s.species, x - 0.045 + (i ? 0 : 0.005), x + 0.045 - (i ? 0.005 : 0), -D / 2, D / 2, 0, 0.06, N(0.004, 0), kW, { grain: Y }); } a = x0 + 0.079; b = x1 - 0.079; const n = N(Math.round((H - 0.5) / 0.2), 1), h = (H - 0.5) / n; for (let i = 0; i < n; i++) box('wall', 'gloss', a, b, -t / 2, t / 2, 0.42 + i * h + (i ? 0.002 : 0), 0.42 + (i + 1) * h, 0, i % 2 ? kP : kP.map((v) => v * 0.96), SJ); }
      else { t = 0.03; for (const [i, x] of [[0, x0 + 0.02], [1, x1 - 0.02]]) { rod('post.' + i, 'brass', [x, 0, 0.0195], [x, 0, H], 0.017, lin(0xb8923e), { n: N(12, 4) }); box('foot.' + i, 'powder', x - 0.02, x + 0.02, -D / 2, D / 2, 0, 0.02, 0, kI, SJ); } for (const [i, z] of [[0, H - 0.03], [1, 0.62]]) box('rail.' + i, 'brass', x0 + 0.02, x1 - 0.02, -0.0152, 0.0152, z - 0.012, z + 0.012, 0, lin(0xb8923e), SJ); zc = 0.7; }
      const W = b - a, two = W > 1.9; for (const sg of [1, -1]) {
        const kinds = ART[s.art], n = two && R() < 0.65 ? 2 : 1, gap = 0.2, cw = (W - 0.24 - (n - 1) * gap) / n; for (let i = 0; i < n; i++) { const kd = pick(kinds, R), tall = TALL.includes(kd), top = H - (s.look === 'rail' ? 0.12 : 0.2), low = s.look === 'rail' ? 0.72 : 0.72, hh = top - low; let h = Math.min(hh, tall ? 1.15 : 0.9), w = Math.min(cw, tall ? h * 0.76 : h * 1.42); if (!tall) h = Math.min(h, w * 0.72 + 0.1); const c = a + 0.12 + cw / 2 + i * (cw + gap), mid = s.look === 'rail' ? (H - 0.03 + 0.62) / 2 : Math.min(1.52, top - h / 2); painting(m, hi, R, `picture.${sg + 1}.${i}`, c - w / 2, c + w / 2, mid - h / 2, mid + h / 2, -t / 2 + 0.0004, s.frame, kd, sg); if (s.look === 'rail') for (const u of [-0.3, 0.3]) { const x = sg * (c + u * w), y = sg * -0.0172; rod(`picture.${sg + 1}.${i}`, 'chrome', [x, y, mid + h / 2 - 0.006], [x, y, H - 0.0305], 0.0032, lin(0xa8acb0), { n: N(5, 4) }); } } }
      void zc; return { mount: 'floor', clearance: { front: 1.0, back: 1.0, side: 0.6 }, probes: [], surfaces: [] };
    },
  });

  // ---- works on plinths ------------------------------------------------------------------------------------------------
  const WORKS = ['ring', 'stones', 'heron', 'vessel', 'twist', 'sail', 'fluke', 'knot'], TALLW = { ring: 0.46, stones: 0.52, heron: 0.72, vessel: 0.5, twist: 0.66, sail: 0.7, fluke: 0.52, knot: 0.35 };
  F.family({
    id: 'sculpture', name: 'Works on plinths', kind: 'decor', budget: { l0: 9000, l1: 420 },
    slots: { look: WORKS, plinth: ['white', 'black', 'wood', 'stone'], stuff: ['bronze', 'steel', 'stone', 'glaze', 'wood'], species: Object.keys(SPECIES) },
    dims: { w: () => [0.4, 0.5], d: (s) => (s.w ? [s.w, s.w] : [0.4, 0.5]), h: (s) => { const t = TALLW[s.look] || 0.5; return [t + 0.72, t + 0.98]; } },
    rules(s) { const out = [], f = (l, k) => { if (l.includes(s.look) && s.stuff && !k.includes(s.stuff)) out.push('not made of that'); }; f(['stones'], ['stone', 'glaze']); f(['vessel'], ['glaze', 'wood', 'stone']); f(['heron', 'fluke'], ['bronze', 'steel', 'wood']); f(['sail'], ['steel', 'glaze', 'bronze', 'stone']); return out; },
    styles: { gallery: { look: WORKS, plinth: ['white', 'white', 'black', 'wood', 'stone'] }, coastal: { look: ['heron', 'fluke', 'sail', 'stones', 'vessel'], plinth: ['white', 'wood'] }, modern: { look: ['ring', 'twist', 'knot', 'sail', 'vessel', 'stones'], plinth: ['white', 'black', 'stone'] } },
    palette: (s, r) => ({ wood: stain(s, r), glaze: pick([0x2e5a6a, 0xe8e2d4, 0xb8593a, 0x7d9187, 0x24343e], r), stock: Math.floor(r() * 1e9), seed: Math.floor(r() * 1e9) }),
    details: () => ['plinth', 'work'],
    build(s, lod, m) {
      const hi = lod === 0, N = (a, b) => (hi ? a : b), R = rngOf(s), Q = F.shopGoods(m, hi, R), { box, lathe, rod } = Q.T, h = TALLW[s.look], zp = s.h - h, a = half(s.w), k = lin({ bronze: 0x6a4a2a, steel: 0xc8ccd0, stone: 0xb8b0a4, glaze: s.colors.glaze, wood: s.colors.wood }[s.stuff]), mt = { bronze: 'brass', steel: 'stainless', stone: 'terrazzo', glaze: 'china', wood: s.species }[s.stuff], z = zp - 0.0005, q = (n) => n.map((v) => v), W = (f, o = JT) => m.as('work', mt, () => K.wood(m, Z, f), o);
      const pm = { white: ['paper', 0xf6f4ee], black: ['gloss', 0x1e1f22], wood: [s.species, s.colors.wood], stone: ['terrazzo', 0xc8c2b6] }[s.plinth]; const wd = s.plinth === 'wood'; box('plinth', pm[0], -a, a, -a, a, 0, wd ? zp - 0.018 : zp, 0, lin(pm[1]), wd ? Object.assign({}, SJ, UP) : SJ); if (wd) box('plinth', pm[0], -a - 0.0004, a + 0.0004, -a - 0.0004, a + 0.0004, zp - 0.0184, zp, 0, lin(pm[1]), Object.assign({}, SJ, AL));
      const foot = (r2, h2 = 0.02) => lathe('work', 'iron', [0, 0, z], Z, [[0, r2], [h2 - 0.003, r2], [h2, r2 - 0.004]], N(20, 6), lin(0x232427));
      if (!hi) { const w = { ring: 0.4, stones: 0.2, heron: 0.2, vessel: 0.3, twist: 0.16, sail: 0.24, fluke: 0.44, knot: 0.3 }[s.look] / 2; box('work', mt, -w, w, -0.06, 0.06, z, s.h, 0, k, SJ); return { mount: 'floor', clearance: { front: 0.6, back: 0.6, side: 0.6 }, probes: [], surfaces: [] }; }
      if (s.look === 'ring') { foot(0.09, 0.03); W(() => torus(m, [0, 0, z + 0.245], Y, 0.17, 0.045, 40, 14, k)); W(() => torus(m, [0.035, 0, z + 0.2], Y, 0.085, 0.026, 28, 10, k.map((v) => v * 0.8))); }
      else if (s.look === 'stones') { let y = z; const n = 5; for (let i = 0; i < n; i++) { const r = 0.125 - i * 0.019, hh = i === n - 1 ? s.h - y : 0.115 - i * 0.004, dx = (R() - 0.5) * 0.025, dy = (R() - 0.5) * 0.025; lathe('work', mt, [dx, dy, y], Z, Array.from({ length: 9 }, (_, j) => { const t = 0.3 + (j / 8) * (PI - 0.6), c0 = Math.cos(0.3); return [((1 - Math.cos(t) / c0) / 2) * hh, r * Math.sin(t)]; }), 18, k.map((v) => v * (0.7 + 0.45 * R()))); y += hh - 0.0012; } }
      else if (s.look === 'heron') { foot(0.11, 0.02); const zb = z + 0.36; for (const x of [-0.022, 0.022]) rod('work', mt, [x, 0.06, z + 0.018], [x * 0.7, 0.05, zb], 0.0055, k, { n: 8 }); const u = K.unit([0, 0.85, -0.42]); lathe('work', mt, [0, -0.05, zb + 0.075], u, [[0, 0.012], [0.03, 0.045], [0.08, 0.062], [0.14, 0.055], [0.2, 0.034], [0.27, 0.006]], 18, k); W(() => K.sweepPath(m, [[0, -0.03, zb + 0.06], [0, -0.075, zb + 0.12], [0, -0.065, zb + 0.18], [0, -0.025, zb + 0.23], [0, -0.02, zb + 0.28], [0, -0.05, zb + 0.32]], K.circle(0.0165, 10), k, X, { smooth: false })); Q.ball('work', mt, 0, -0.057, s.h - 0.0285, 0.028, k, 12); lathe('work', mt, [0, -0.075, s.h - 0.03], K.unit([0, -1, -0.12]), [[0, 0.0125], [0.1, 0.002]], 8, k.map((v) => v * 0.75)); }
      else if (s.look === 'vessel') { const P = [[0, 0.07], [0.1, 0.13], [0.2, 0.158], [0.3, 0.146], [0.38, 0.092], [0.44, 0.058], [0.5005, 0.08]], cr = (a0, b0, c0, d0, t) => 0.5 * (2 * b0 + (c0 - a0) * t + (2 * a0 - 5 * b0 + 4 * c0 - d0) * t * t + (3 * b0 - a0 - 3 * c0 + d0) * t * t * t), L = []; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const p = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(6, i + 2)]], t = j / 4; L.push([P[i][0] + (P[i + 1][0] - P[i][0]) * t, cr(...p.map((v) => v[1]), t)]); } L.push(P[6]); lathe('work', mt, [0, 0, z], Z, L, 32, k); }
      else if (s.look === 'twist') { const n = 22, hh = h / n; for (let i = 0; i < n; i++) { const t = i * 0.12, c = Math.cos(t), e = Math.sin(t), r = 0.075 + 0.022 * Math.sin((i / n) * PI); W(() => K.rbox(m, [0, 0, z + hh * (i + 0.5) + (i ? 0 : 0)], [c, e, 0], r, [-e, c, 0], r, Z, hh / 2 + 0.0003, 0, i % 2 ? k : k.map((v) => v * 0.9)), { joint: true, sharp: true }); } }
      else if (s.look === 'sail') { foot(0.12, 0.024); for (const [dy, e, t] of [[-0.035, 1, 0.25], [0.035, 0.8, -0.2]]) W(() => { const c = Math.cos(t), g = Math.sin(t); F.slab(m, { o: [0, dy, z + 0.022], u: [c, g, 0], v: Z, w: [g, -c, 0] }, [[-0.05 * e, 0], [0.06 * e, 0], [0.13 * e, 0.16 * e], [0.12 * e, 0.32 * e], [0.05 * e, 0.52 * e], [-0.045 * e, (h - 0.0235) * e], [-0.075 * e, 0.3 * e]], -0.009, 0.009, 0.004, k, { nE: 1, nT: 1 }); }); }
      else if (s.look === 'fluke') { foot(0.1, 0.026); lathe('work', mt, [0, 0, z + 0.024], Z, [[0, 0.082], [0.05, 0.068], [0.16, 0.036], [0.27, 0.024], [0.31, 0.02]], 18, k); for (const sg of [-1, 1]) W(() => { const p = [[-0.012, 0.29], [0.06, 0.32], [0.2, 0.44], [0.222, h], [0.15, 0.485], [0.03, 0.42], [-0.012, 0.385]].map(([x, v]) => [x * sg, v]); F.slab(m, { o: [0, 0, z], u: X, v: Z, w: [0, -1, 0] }, sg > 0 ? p : p.reverse(), -0.014, 0.014, 0.006, k, { nE: 1, nT: 1 }); }); }
      else { foot(0.1, 0.024); W(() => { const P = Array.from({ length: 72 }, (_, i) => { const t = (i / 72) * 2 * PI; return [(Math.sin(t) + 2 * Math.sin(2 * t)) * 0.053, -Math.sin(3 * t) * 0.045, z + 0.215 + (Math.cos(t) - 2 * Math.cos(2 * t)) * 0.053]; }); K.sweepPath(m, P, K.circle(0.026, 10), k, Y, { closed: true, smooth: false }); }); rod('work', 'iron', [0, 0, z + 0.02], [0, 0, z + 0.14], 0.009, lin(0x232427), { n: 8 }); }
      void q; return { mount: 'floor', clearance: { front: 0.6, back: 0.6, side: 0.6 }, probes: [], surfaces: [] };
    },
  });

  // ---- easels --------------------------------------------------------------------------------------------------------------
  F.family({
    id: 'easel', name: 'Easels', kind: 'decor', budget: { l0: 9000, l1: 900 },
    slots: { look: ['tripod', 'studio', 'aframe', 'display'], art: Object.keys(ART), species: Object.keys(SPECIES), frame: Object.keys(FRAMES) },
    dims: { w: () => [0.62, 0.82], d: () => [0.6, 0.72], h: () => [1.6, 1.85] },
    rules: (s) => (s.art && s.frame === 'gilt' && ['modern', 'photo'].includes(s.art) ? ['modern work has no gilt frame'] : []), styles: { gallery: { look: ['tripod', 'studio', 'aframe', 'display'] } },
    palette, details: () => ['leg', 'ledge', 'picture'],
    build(s, lod, m) {
      const hi = lod === 0, R = rngOf(s), T = F.kitTools(m, hi), { box, rod } = T, x1 = half(s.w), D = s.d, H = s.h, y0 = -D / 2, y1 = D / 2, bl = s.look === 'display', bm = bl ? 'powder' : s.species, k = lin(bl ? 0x232427 : s.colors.wood);
      // (the whole face leans back a little: straight legs in front, the picture upright on its ledge)
      const beam = (nm, a, b, hw, ht) => { const d = K.sub(b, a), L = Math.hypot(...d), u = d.map((v) => v / L), e = K.unit(K.cross([0, 1, 0], u)); m.as(nm, bm, () => K.wood(m, u, () => K.rbox(m, K.scl(K.add(a, b), 0.5), u, L / 2, e, hw, K.cross(u, e), ht, hi ? Math.max(0.003, L / 230) : 0, k)), { joint: true, sharp: true }); }, foot = (x, y, f = 0.022) => box('leg.foot', bm, x - 0.024, x + 0.024, y - f, y + 0.022, 0, 0.02, hi ? 0.003 : 0, k, SJ);
      const yf = y0 + 0.12, zl = s.look === 'studio' ? 0.62 : 0.72;
      if (s.look === 'studio') { for (const [i, x] of [[0, -x1 * 0.72], [1, x1 * 0.72]]) { box('leg.' + i, bm, x - 0.025, x + 0.025, y0, y1, 0, 0.05, hi ? 0.003 : 0, k, SJ); box('leg.up.' + i, bm, x - 0.022, x + 0.022, yf, yf + 0.04, 0.0495, 1.12, hi ? 0.005 : 0, k, Object.assign({}, SJ, UP)); beam('leg.brace.' + i, [x, y1 - 0.06, 0.045], [x, yf + 0.03, 0.95], 0.018, 0.016); } for (const z of hi ? [0.3, 1.02] : [1.02]) box('leg.bar', bm, -x1 * 0.72 + 0.021, x1 * 0.72 - 0.021, yf + 0.004, yf + 0.036, z, z + 0.05, hi ? 0.003 : 0, k, Object.assign({}, SJ, AL)); box('leg.mast', bm, -0.028, 0.028, yf + 0.002, yf + 0.038, 0.32, H, hi ? 0.007 : 0, k, Object.assign({}, SJ, UP)); }
      else { const sp = s.look === 'aframe' ? 0.9 : 0.8; for (const sg of [-1, 1]) { beam('leg.' + (sg + 1), [sg * (x1 * sp - 0.024), yf + 0.02, 0.012], [sg * 0.03, yf + 0.02, H - 0.05], 0.019, 0.017); foot(sg * (x1 * sp - 0.024), yf + 0.02, 0.085); } box('leg.head', bm, -0.055, 0.055, yf + 0.003, yf + 0.041, H - 0.11, H, hi ? 0.003 : 0, k, SJ); if (s.look === 'aframe') { for (const sg of [-1, 1]) { beam('leg.b' + (sg + 1), [sg * (x1 * 0.7), y1 - 0.024, 0.012], [sg * 0.03, yf + 0.045, H - 0.09], 0.019, 0.017); foot(sg * x1 * 0.7, y1 - 0.024); } } else { beam('leg.b', [0, y1 - 0.024, 0.012], [0, yf + 0.042, H - 0.09], 0.019, 0.017); foot(0, y1 - 0.024); } const w = (z) => (x1 * sp - 0.024) * (1 - z / (H - 0.05)) + 0.03; if (hi) box('leg.bar', bm, -w(0.42), w(0.42), yf + 0.009, yf + 0.031, 0.4, 0.44, hi ? 0.003 : 0, k, Object.assign({}, SJ, AL)); }
      box('ledge', bm, -x1, x1, yf - 0.075, yf + 0.006, zl - 0.03, zl, hi ? 0.003 : 0, k, Object.assign({}, SJ, AL)); box('ledge', bm, -x1 + 0.001, x1 - 0.001, yf - 0.0745, yf - 0.064, zl - 0.0005, zl + 0.016, hi ? 0.003 : 0, k, SJ);
      const kd = pick(ART[s.art], R), tall = TALL.includes(kd), h = Math.min(H - zl - 0.16, tall ? 0.8 : 0.56), w = Math.min(2 * x1 - 0.04, tall ? h * 0.76 : h * 1.38); painting(m, hi, R, 'picture', -w / 2, w / 2, zl - 0.0005, zl + h, yf + 0.0084, s.frame, kd); void rod; void y1;
      return { mount: 'floor', clearance: { front: 0.8, back: 0.2, side: 0.3 }, probes: [], surfaces: [] };
    },
  });

  // ---- corners of frame -----------------------------------------------------------------------------------------------------
  F.family({
    id: 'frameboard', name: 'Frame samples', kind: 'walldecor', budget: { l0: 12000, l1: 1400 },
    slots: { look: ['grid', 'bars', 'boxes', 'slope'], cloth: ['felt', 'cork', 'wood'], species: Object.keys(SPECIES) },
    dims: { w: () => [1.0, 2.0], d: (s) => (s.look === 'slope' ? [0.1, 0.13] : [0.05, 0.06]), h: () => [1.95, 2.2] },
    rules: () => [], styles: { gallery: { look: ['grid', 'bars', 'boxes', 'slope'] } }, palette,
    details: (s) => ['board', 'corner'].concat(s.look === 'bars' || s.look === 'slope' ? ['bar'] : []),
    build(s, lod, m) {
      const hi = lod === 0, R = rngOf(s), T = F.kitTools(m, hi), { box } = T, x1 = half(s.w), x0 = -x1, y1 = s.d / 2, H = s.h, z0 = H - 1.2, W = { as: { sharp: true, joint: true, wall: true } }, kW = lin(s.colors.wood), mt = { felt: 'felt', cork: 'cork', wood: s.species }[s.cloth], kB = lin({ felt: 0x4a5a5e, cork: 0xc09a68, wood: s.colors.wood }[s.cloth]), ch = [0xb8923e, 0x1c1d1f, 0xf0efea, 0xc49a64, 0x5a2e1c, 0xa8a49a, 0x2e4a5a, 0x8a6a3a, 0x7a2a26];
      box('board', mt, x0 + 0.02, x1 - 0.02, y1 - 0.014, y1, z0 + 0.02, H - 0.02, 0, kB, W); for (const [i, q] of [[0, [x0, x1, H - 0.04, H]], [1, [x0, x1, z0, z0 + 0.04]], [2, [x0 + 0.0003, x0 + 0.04, z0 + 0.0395, H - 0.0395]], [3, [x1 - 0.04, x1 - 0.0003, z0 + 0.0395, H - 0.0395]]]) box('board.edge.' + i, s.species, q[0], q[1], y1 - (s.look === 'slope' ? 0.03 : s.d), y1 - 0.0008, q[2], q[3], 0, kW, Object.assign({}, W, i < 2 ? AL : UP));
      const rows = 5, st = (H - z0 - 0.11) / rows, cols = Math.max(4, Math.floor((x1 - x0 - 0.1) / 0.185)), sp = (x1 - x0 - 0.1) / cols, yb = y1 - 0.0138; 
      for (let j = 0; j < rows; j++) { const z = z0 + 0.06 + j * st; if (s.look === 'bars' || s.look === 'slope') box('bar.' + j, s.species, x0 + 0.04, x1 - 0.04, y1 - (s.look === 'slope' ? s.d : 0.047), yb, z - 0.004, z + 0.012, 0, kW, Object.assign({}, W, AL));
        for (let i = 0; i < cols; i++) { const c = x0 + 0.05 + sp * (i + 0.5), k = lin(pick(ch, R)), f = 0.022 + 0.022 * R(), l = 0.12 + 0.02 * R(), t = 0.016 + 0.014 * R(), a = c - l / 2, zz = z + 0.0115, metal = R() < 0.25 ? 'brass' : 'gloss', y = s.look === 'boxes' ? yb - 0.02 : yb; if (!hi) { if (i % 2 === 0) box('corner.' + j, 'gloss', a + 0.0033, Math.min(x1 - 0.0446, a + l + sp * 0.4), yb - 0.0213, yb + 0.0005, zz, zz + l * 0.7, 0, k, W); continue; }
          if (s.look === 'boxes') box('corner.' + j, 'carton', a - 0.008, a + l + 0.008, y - 0.0005, yb + 0.0005, zz - 0.004, zz + l + 0.008, 0, lin(0xe8e0d0), W); box('corner.' + j, metal, a, a + l, y - t, y + 0.0005, zz + l - f, zz + l, 0, k, W); box('corner.' + j, metal, a + 0.0004, a + f, y - t, y + 0.0004, zz, zz + l - f + 0.0005, 0, k, W); if (R() < 0.6) { const k2 = lin(pick(ch, R)); box('corner.' + j, 'gloss', a + f - 0.0005, a + l - 0.0006, y - t * 0.6, y, zz + l - f - 0.007, zz + l - f + 0.0007, 0, k2, W); } } }
      return { mount: 'wall', wall: true, clearance: { front: 0.6, back: 0, side: 0 }, probes: [], surfaces: [] };
    },
  });
})();
