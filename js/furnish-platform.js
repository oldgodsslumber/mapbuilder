// Raised platforms and menu tags for the furniture catalog (FURNITURE_PACK_NEEDS_JP.md, "Izakaya and
// yokocho bars"). Two families.
// `platform`: a raised floor you place in a room, the zashiki of an izakaya (or a shop's raised
// selling floor): a wood body from the doma up 0.30-0.45 m, a tatami (or board) top, the
// agari-kamachi (a square wood step nosing, its top level with the floor) along its front and along
// any side that stands free of a wall, a stone step stone (kutsunugi-ishi) on the doma before the
// front, and horigotatsu pits (holes in the top, framed in wood, a board floor down at the doma, for
// legs under a table). W along its front, D deep, front toward -y, back to the wall at +y. Pits come
// from the spec's `pits` ([[x0, y0, x1, y1], ...] in its own frame) when an interior sets them, else
// one or more in a row from pitW, pitD; the step stone sits at `stepX` (0: the middle) when set.
// Pieces stand on it at z = h (meta.surfaces); a table in a pit stands on the pit's floor.
// `menutags`: a rail of paper (or wood) menu strips on a wall, an izakaya's o-shinagaki.
// Loads after js/furnish-equipment.js (F.kitTools) and js/furnish-shelving.js (F.boxer).
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish, K = MB.meshkit;
  const { lin } = K;
  const pick = F.pick;
  const WALL = F.WALL;

  // ---- the platform ------------------------------------------------------------------------------
  const NB = 0.11; // the kamachi's width and height
  const RIM = 0.045; // the wood frame round a pit, on the top
  const PIT_FLOOR = 0.012; // the pit's board floor, on the doma
  const TOP_T = { tatami: 0.05, 'wood-strip': 0.018 };
  const STAINS = { hinoki: [0xe8cf9e], pine: [0xc79a62, 0xb57d3e], oak: [0xb57d3e, 0x6b4428, 0x3a2618], walnut: [0x6b4428] };
  // rects less the holes in them (each [x0, y0, x1, y1]), as rects
  const minus = (rects, holes) => {
    let out = rects.map((q) => q.slice());
    for (const [a0, b0, a1, b1] of holes) {
      const next = [];
      for (const [x0, y0, x1, y1] of out) {
        if (a0 >= x1 || a1 <= x0 || b0 >= y1 || b1 <= y0) { next.push([x0, y0, x1, y1]); continue; }
        if (b0 > y0) next.push([x0, y0, x1, b0]);
        if (a0 > x0) next.push([x0, Math.max(y0, b0), a0, Math.min(y1, b1)]);
        if (a1 < x1) next.push([a1, Math.max(y0, b0), x1, Math.min(y1, b1)]);
        if (b1 < y1) next.push([x0, b1, x1, y1]);
      }
      out = next;
    }
    return out.filter(([x0, y0, x1, y1]) => x1 - x0 > 0.004 && y1 - y0 > 0.004);
  };
  // the platform's pits in its own frame: the spec's, else a row of pitW by pitD in the middle of the
  // top (as many as fit 0.5 m apart)
  const pitsOf = (s) => {
    if (s.pit !== 'horigotatsu') return [];
    if (Array.isArray(s.pits)) return s.pits;
    const eL = s.edges === 'left' || s.edges === 'both' ? NB : 0, eR = s.edges === 'right' || s.edges === 'both' ? NB : 0;
    const x0 = -s.W / 2 + eL + 0.3, x1 = s.W / 2 - eR - 0.3, n = Math.max(1, Math.floor((x1 - x0 + 0.5) / (s.pitW + 0.5)));
    const yc = (-s.D / 2 + NB + s.D / 2) / 2, span = n * s.pitW + (n - 1) * 0.5;
    return Array.from({ length: n }, (_, i) => { const a = -span / 2 + i * (s.pitW + 0.5) + (eL - eR) / 2; return [a, yc - s.pitD / 2, a + s.pitW, yc + s.pitD / 2]; });
  };
  F.platformPits = pitsOf;
  // a long rect cut in lengths no more than five times its width (a long flat bar's rounded ends
  // fan into slivers)
  const chunks = (q) => {
    const w = q[2] - q[0], d = q[3] - q[1], alongX = w >= d, L = alongX ? w : d, n = Math.max(1, Math.ceil(L / (5 * Math.max(0.05, alongX ? d : w))));
    return Array.from({ length: n }, (_, i) => (alongX ? [q[0] + (w * i) / n, q[1], q[0] + (w * (i + 1)) / n, q[3]] : [q[0], q[1] + (d * i) / n, q[2], q[1] + (d * (i + 1)) / n]));
  };
  F.PLATFORM_NOSE = NB;
  F.family({
    id: 'platform', name: 'Raised platforms', kind: 'floor',
    budget: (s) => ({ l0: Math.round(3000 + 900 * s.W * s.D + 1500 * pitsOf(s).length), l1: Math.round(300 + 60 * s.W * s.D + 200 * pitsOf(s).length) }),
    bad: [{ top: 'wood-strip', pit: 'horigotatsu' }],
    slots: {
      top: ['tatami', 'wood-strip'],
      edges: ['front', 'left', 'right', 'both'],
      stepstone: ['stone', 'none'],
      pit: ['none', 'horigotatsu'],
      species: ['hinoki', 'pine', 'oak', 'walnut'],
      // (its front under the edge beam: plain, slatted, or drawers for the cushions)
      face: ['plain', 'slats', 'drawers'],
    },
    late: ['face'],
    dims: {
      // (a pit's floor is down at the doma: the platform 0.41 m or more over it, so the pit is 0.40
      // deep at least)
      h: (s) => (s.pit === 'horigotatsu' ? [0.41, 0.45] : [0.3, 0.45]),
      W: (s) => (s.pit === 'horigotatsu' ? [1.8, 12] : [0.9, 12]),
      D: (s) => (s.pit === 'horigotatsu' ? [2.3, 3.6] : [0.9, 3.6]),
      pitW: [1.3, 2.1],
      pitD: [1.3, 1.7],
    },
    rules(s) {
      const out = [], def = (k) => s[k] !== undefined;
      if (def('pit') && def('top') && s.pit === 'horigotatsu' && s.top !== 'tatami') out.push('a horigotatsu is cut in a tatami floor');
      if (s.W !== undefined && s.pitW !== undefined && s.pit === 'horigotatsu' && s.pitW > s.W - 0.6 - 2 * NB) out.push('a pit is 0.3 m in from the ends');
      if (s.D !== undefined && s.pitD !== undefined && s.pit === 'horigotatsu' && s.pitD > s.D - NB - 0.6) out.push('a pit leaves room for the cushions');
      return out;
    },
    styles: {
      zashiki: { top: ['tatami'], stepstone: ['stone'], pit: ['none', 'horigotatsu'], species: ['hinoki', 'pine', 'oak'], face: ['plain'] },
      koagari: { top: ['tatami'], stepstone: ['stone'], pit: ['none', 'horigotatsu'], species: ['hinoki', 'pine', 'oak'] },
      shop: { top: ['wood-strip', 'tatami'], stepstone: ['none', 'stone'], pit: ['none'], edges: ['front', 'both'], face: ['plain'] },
    },
    palette(s, r) { return { wood: pick(STAINS[s.species] || STAINS.pine, r), body: pick([0x3a2618, 0x4a3020, 0x2a1c14], r), stone: pick([0x8a8884, 0x6e6c68, 0x9a968e], r), top: Math.floor(r() * 2) }; },
    details(s) { return ['body', 'kamachi', 'top', s.stepstone === 'stone' && 'stepstone', s.pit === 'horigotatsu' && 'pit', s.pit === 'horigotatsu' && 'rim']; },
    build: (s, lod, m) => buildPlatform(s, lod, m),
  });

  function buildPlatform(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const box = F.boxer(m, hi);
    const W = s.W, D = s.D, h = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const eL = s.edges === 'left' || s.edges === 'both', eR = s.edges === 'right' || s.edges === 'both';
    const kW = lin(s.colors.wood), kB = lin(s.colors.body), kT = lin(0xffffff), kRim = kW.map((v) => v * 0.85);
    const topT = TOP_T[s.top], topMat = s.top === 'tatami' ? `floor.tatami.${s.colors.top % 2}` : 'floor.wood-strip.0';
    const pits = pitsOf(s), grows = (p, d) => [p[0] - d, p[1] - d, p[2] + d, p[3] + d];
    const sharp = { as: { sharp: true } };
    // the body: below the kamachi from the doma (15 mm back under its nose), above it within them
    const low = minus([[x0 + (eL ? 0.015 : 0), yf + 0.015, x1 - (eR ? 0.015 : 0), yb]], pits).flatMap(chunks);
    const up = minus([[x0 + (eL ? NB : 0), yf + NB, x1 - (eR ? NB : 0), yb]], pits).flatMap(chunks);
    low.forEach((q, i) => box('body.' + i, s.species, q[0], q[2], q[1], q[3], 0, h - NB, N(0.003, 0), kB, { grain: [1, 0, 0] }));
    up.forEach((q, i) => box('body.up.' + i, s.species, q[0], q[2], q[1], q[3], h - NB, h - topT, 0, kB, Object.assign({ grain: [1, 0, 0] }, sharp)));
    // the front under it: slats a hand apart, or drawers with a pull
    const zF = h - NB, xA = x0 + (eL ? 0.03 : 0.015), xB = x1 - (eR ? 0.03 : 0.015);
    if (s.face === 'slats' && hi) { const n = Math.max(2, Math.round((xB - xA) / 0.13)); for (let i = 0; i <= n; i++) { const x = xA + 0.014 + ((xB - xA - 0.028) * i) / n; box('slat.' + i, s.species, x - 0.013, x + 0.013, yf + 0.003, yf + 0.017, 0.012, zF - 0.002, 0, kW, Object.assign({ grain: [0, 0, 1] }, sharp)); } }
    if (s.face === 'drawers') { const n = Math.max(1, Math.round((xB - xA) / 0.85)), w = (xB - xA) / n; for (let i = 0; i < n; i++) { const a = xA + w * i + 0.02, b = xA + w * (i + 1) - 0.02; box('drawer.' + i, s.species, a, b, yf + 0.004, yf + 0.017, 0.035, zF - 0.015, N(0.002, 0), kW, { grain: [1, 0, 0] }); if (hi) box('drawer.pull.' + i, 'powder', (a + b) / 2 - 0.05, (a + b) / 2 + 0.05, yf - 0.004, yf + 0.006, zF - 0.055, zF - 0.04, 0.002, lin(0x24211e)); } }
    // the kamachi: along the front, and down each free side (its top level with the floor)
    box('kamachi.front', s.species, x0, x1, yf, yf + NB, h - NB, h, N(0.004, 0), kW, { grain: [1, 0, 0] });
    if (eL) box('kamachi.left', s.species, x0, x0 + NB, yf + NB, yb, h - NB, h, N(0.004, 0), kW, { grain: [0, 1, 0] });
    if (eR) box('kamachi.right', s.species, x1 - NB, x1, yf + NB, yb, h - NB, h, N(0.004, 0), kW, { grain: [0, 1, 0] });
    // the top round the pits' rims; each rim a wood frame on the body; each pit's board floor
    const tops = minus([[x0 + (eL ? NB : 0), yf + NB, x1 - (eR ? NB : 0), yb]], pits.map((p) => grows(p, RIM)));
    tops.forEach((q, i) => box('top.' + i, topMat, q[0], q[2], q[1], q[3], h - topT, h, 0, kT, sharp));
    pits.forEach((p, i) => {
      minus([grows(p, RIM)], [p]).forEach((q, j) => box(`rim.${i}.${j}`, s.species, q[0], q[2], q[1], q[3], h - topT, h, N(0.002, 0), kRim, { grain: q[2] - q[0] > q[3] - q[1] ? [1, 0, 0] : [0, 1, 0] }));
      box('pit.' + i, s.species, p[0] + 0.001, p[2] - 0.001, p[1] + 0.001, p[3] - 0.001, 0, PIT_FLOOR, 0, kW.map((v) => v * 0.7), Object.assign({ grain: [1, 0, 0] }, sharp));
    });
    // the step stone on the doma before the front, about half the rise
    const sz = Math.max(0.15, Math.min(0.2, h * 0.5)), sx = Math.max(x0 + 0.3, Math.min(x1 - 0.3, s.stepX || 0)), sy = yf - 0.015 - 0.17;
    if (s.stepstone === 'stone') m.as('stepstone', 'granite', () => K.rbox(m, [sx, sy, sz / 2], [1, 0, 0], 0.26, [0, 1, 0], 0.155, [0, 0, 1], sz / 2, N(0.02, 0), lin(s.colors.stone)), { joint: true });
    const surfaces = tops.filter((q) => q[2] - q[0] > 0.2 && q[3] - q[1] > 0.2).map((q) => ({ rect: [q[0] + 0.03, q[1] + 0.03, q[2] - 0.03, q[3] - 0.03], z: h }));
    for (const p of pits) surfaces.push({ rect: [p[0] + 0.03, p[1] + 0.03, p[2] - 0.03, p[3] - 0.03], z: PIT_FLOOR, pit: true });
    if (s.stepstone === 'stone') surfaces.push({ rect: [sx - 0.2, sy - 0.1, sx + 0.2, sy + 0.1], z: sz, step: true });
    // collision: the body to its top round the pits, each pit's floor, the stone
    const collide = minus([[x0, yf, x1, yb]], pits).map((q) => ({ min: [q[0], q[1], 0], max: [q[2], q[3], h] }));
    for (const p of pits) collide.push({ min: [p[0], p[1], 0], max: [p[2], p[3], PIT_FLOOR] });
    if (s.stepstone === 'stone') collide.push({ min: [sx - 0.26, sy - 0.155, 0], max: [sx + 0.26, sy + 0.155, sz] });
    const big = tops.reduce((a, q) => ((q[2] - q[0]) * (q[3] - q[1]) > (a[2] - a[0]) * (a[3] - a[1]) ? q : a), tops[0]);
    return {
      surfaces, collide, hollow: true, mount: 'floor', clearance: { front: 0.9, back: 0, side: 0 },
      pits: pits.map((p) => p.slice()), step: s.stepstone === 'stone' ? { x: sx, y: sy, z: sz } : null, nose: NB,
      probes: [{ name: 'platform height', size: 'h', value: h, range: [0.3, 0.45] }, { name: 'top', x: (big[0] + big[2]) / 2, y: (big[1] + big[3]) / 2, range: [0.3, 0.451] }],
    };
  }

  // ---- menu tags -----------------------------------------------------------------------------------
  const PAPER = { white: 0xf4f0e6, cream: 0xe8dcb8, wood: 0xd8b886 };
  F.family({
    id: 'menutags', name: 'Menu tags', kind: 'walldecor',
    budget: (s) => ({ l0: Math.round(400 + 900 * s.w), l1: 120 }),
    slots: { paper: Object.keys(PAPER), ink: ['black', 'red'] },
    dims: { w: [0.5, 3.0], h: [0.3, 0.5], d: [0.02, 0.03] },
    rules() { return []; },
    styles: {
      izakaya: { paper: ['white', 'cream', 'wood'], ink: ['black', 'black', 'red'] },
    },
    palette(s, r) { return { rail: pick([0x3a2618, 0x2a1c14, 0x6b4428], r), seed: Math.floor(r() * 1e9) }; },
    details() { return ['rail', 'tag', 'ink']; },
    build: (s, lod, m) => buildTags(s, lod, m),
  });

  function buildTags(s, lod, m) {
    const hi = lod === 0, box = F.boxer(m, hi), R = F.rng(s.colors.seed | 0);
    const W = s.w, H = s.h, D = s.d, x0 = -W / 2, x1 = W / 2, yb = D / 2, rz = H - 0.035;
    const kP = lin(PAPER[s.paper]), kInk = lin(0x1e1c1a), kRed = lin(0xa8221c), sharp = { as: { sharp: true } };
    // the rail on the wall, the strips hung under it against the wall, the dish names in ink
    box('rail', 'oak', x0, x1, yb - D, yb, rz, H, 0, lin(s.colors.rail), { as: { wall: true, sharp: true }, grain: [1, 0, 0] });
    const n = Math.max(3, Math.floor((W - 0.03) / 0.085)), pitch = (W - 0.03) / n, tw = Math.min(0.07, pitch - 0.012), yt = yb - 0.006;
    const len = H - 0.035 - 0.01;
    if (!hi) {
      box('tag', s.paper === 'wood' ? 'oak' : 'paper', x0 + 0.015 + (pitch - tw) / 2, x1 - 0.015 - (pitch - tw) / 2, yt, yb, rz - len, rz, 0, kP, { as: { wall: true, sharp: true } });
      return { wall: true, mount: 'wall', clearance: { front: 0, back: 0, side: 0 }, probes: [{ name: 'height', size: 'h', value: H, range: [0.3, 0.5] }] };
    }
    for (let i = 0; i < n; i++) {
      const c = x0 + 0.015 + pitch * (i + 0.5), l = len * (0.86 + 0.14 * ((i * 7) % 3) / 2);
      box('tag.' + i, s.paper === 'wood' ? 'oak' : 'paper', c - tw / 2, c + tw / 2, yt, yb, rz - l, rz, 0, kP, { as: { wall: true, sharp: true } });
      // (a dish name: three to five characters down the strip; now and then a price in red)
      const nc = 3 + Math.floor(R() * 3), ch = Math.min(0.045, (l - 0.04) / (nc + 1));
      for (let k = 0; k < nc; k++) {
        const z1 = rz - 0.02 - k * ch * 1.15, red = s.ink === 'red' ? k === nc - 1 : false;
        box(`ink.${i}.${k}`, 'paper', c - tw * 0.28, c + tw * 0.28, yt - 0.0015, yt + 0.0005, z1 - ch * 0.85, z1, 0, red ? kRed : kInk, { as: { solid: false, sharp: true, wall: true } });
      }
    }
    return { wall: true, mount: 'wall', clearance: { front: 0, back: 0, side: 0 }, probes: [{ name: 'height', size: 'h', value: H, range: [0.3, 0.5] }] };
  }
})();
