// Trade gear for the furniture catalog: what makes a specialty shop read as its trade (INTERIORS_PLAN.md
// 4.4). One family, `gearwall`, its kinds by shop:
//   marine supply:
//     ropes: a reel rack against the wall, three or four shelves of rope reels lying on their sides
//       (two flanges and the coiled rope between them);
//     anchors: a pegboard on its frame with anchors hung on its hooks (a shank, the stock across its
//       top, the crown's arms and their flukes) over a row of fenders hung on lines;
//     rods: a fishing rod rack, the rods standing in a row in its base, leaning back to its top
//       rail, each with its cork handle and reel;
//     outboard: an outboard motor clamped on its display stand (the cowl, the leg, the lower unit
//       and the propeller);
//     parts: a parts board, propellers hung on its hooks over a shelf of boxed engine parts;
//   phone shop:
//     headphones: a pegboard of headphones hung on hooks;
//   card and party shop:
//     spinner: a four-sided card tower on its post, tiers of greeting cards face out on each side;
//     balloons: a weighted stand of helium balloons on their strings, the tank beside it.
// Front toward -y (the room), back toward +y (the wall). Loads after js/furnish-equipment.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish;
  const K = MB.meshkit;
  const { lin } = K;
  const pick = F.pick;

  const GK = {
    ropes: { w: [0.9, 2.4], d: [0.4, 0.55], h: [1.75, 1.95] },
    anchors: { w: [1.2, 2.4], d: [0.3, 0.36], h: [1.8, 2.0] },
    rods: { w: [0.9, 2.4], d: [0.4, 0.5], h: [2.0, 2.2] },
    outboard: { w: [0.6, 0.7], d: [0.9, 1.0], h: [1.5, 1.7] },
    parts: { w: [0.9, 2.4], d: [0.4, 0.5], h: [1.8, 2.0] },
    headphones: { w: [1.0, 1.8], d: [0.3, 0.36], h: [1.8, 2.0] },
    spinner: { w: [0.5, 0.6], d: [0.5, 0.6], h: [1.6, 1.8] },
    balloons: { w: [0.85, 0.95], d: [0.7, 0.8], h: [2.0, 2.3] },
  };
  const ROPE = [0xf2efe6, 0x2a4a8a, 0xc83a32, 0xe3a91c, 0x3a8a4a, 0x2a2a2c, 0xd8c8a0, 0xe8742a];
  const FENDER = [0xf2f2ee, 0x2a4a8a, 0x2a2a2c, 0xc83a32];
  const BRIGHT = [0xc83a32, 0x2f5fa8, 0xe3a91c, 0x3a8a4a, 0xf2f0ea, 0x8a5aa8, 0xe8742a, 0x2a8a8a, 0xe86aa0, 0xd8c050];
  const BOARD = { ropes: 0, anchors: 1, rods: 0, parts: 1, headphones: 1 };

  F.family({
    id: 'gearwall', name: 'Trade gear', kind: 'shelving',
    budget: (s) => ({
      l0: { ropes: 26000, anchors: 18000, rods: 16000, outboard: 9000, parts: 16000, headphones: 17000, spinner: 9000, balloons: 12000 }[s.kind],
      l1: { ropes: 2400, anchors: 1800, rods: 1600, outboard: 900, parts: 1600, headphones: 1600, spinner: 900, balloons: 1200 }[s.kind],
    }),
    slots: {
      kind: Object.keys(GK),
      frame: ['galvanized', 'black', 'wood'],
    },
    dims: { w: (s) => GK[s.kind].w, d: (s) => GK[s.kind].d, h: (s) => GK[s.kind].h },
    styles: {
      marine: { kind: ['ropes', 'anchors', 'rods', 'outboard', 'parts'] },
      phones: { kind: ['headphones'], frame: ['black', 'galvanized'] },
      party: { kind: ['spinner', 'balloons'], frame: ['black', 'galvanized'] },
    },
    palette(s, r) { return { seed: Math.floor(r() * 1e9) }; },
    details(s) {
      return {
        ropes: ['post', 'shelf', 'reel', 'rope'],
        anchors: ['post', 'board', 'hook', 'anchor', 'fender'],
        rods: ['post', 'base', 'rail', 'rod'],
        outboard: ['stand', 'motor'],
        parts: ['post', 'board', 'hook', 'prop', 'shelf', 'box'],
        headphones: ['post', 'board', 'hook', 'phones'],
        spinner: ['foot', 'post', 'tier', 'card'],
        balloons: ['weight', 'string', 'balloon', 'tank'],
      }[s.kind];
    },
    build: (s, lod, m) => buildGear(s, lod, m),
  });

  function buildGear(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, rod, lathe } = T;
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const R = F.rng(s.colors.seed || 1);
    const wood = s.frame === 'wood', fm = wood ? 'oak' : s.frame === 'black' ? 'powder' : 'galvanized';
    const kF = lin(wood ? F.STAIN.honey : s.frame === 'black' ? 0x26272a : 0xa8acae);
    const pw = 0.04, out = { probes: [], surfaces: [], mount: 'floor', clearance: { front: 0.9, back: 0, side: 0 } };
    // (the framed kinds: four posts at the corners)
    if (BOARD[s.kind] !== undefined) for (const [x, y, i] of T.corners(x0, x1 - pw, yf, yb - pw)) box('post.' + i, fm, x, x + pw, y, y + pw, 0, H, N(0.004, 0), kF);
    // (the board kinds: a pegboard across the back on the posts, its face at yH)
    const bz0 = 0.3, bt = 0.015, yH = yb - pw - bt;
    if (BOARD[s.kind] === 1) box('board', 'plyedge', x0 + pw - 0.01, x1 - pw + 0.01, yH, yb - pw + 0.01, bz0, H - 0.05, N(0.003, 0), lin(0xd8cfb8));
    const hook = (name, cx, z, len = 0.07) => { rod(name, 'chrome', [cx, yH + 0.002, z], [cx, yH - len, z], 0.006, lin(0xd8dadc), { n: N(6, 4) }); return yH - len; };
    // a propeller, its hub along y at c, four blades (r long) round it
    const prop = (name, c, r, k) => {
      lathe(name + '.hub', 'galvanized', [c[0], c[1] - 0.04, c[2]], [0, 1, 0], hi ? [[0, 0.008], [0.006, 0.018], [0.016, 0.025], [0.032, 0.03], [0.078, 0.03]] : [[0, 0.02], [0.03, 0.035], [0.08, 0.035]], N(12, 6), k);
      if (!hi) return;
      // (three swept blades, broad past the middle, pitched to bite)
      for (let i = 0; i < 3; i++) {
        const a = Math.PI / 2 + (i * 2 * Math.PI) / 3, d = [Math.cos(a), Math.sin(a)], t = [-d[1], d[0]];
        m.as(name + '.blade.' + i, 'galvanized', () => K.sweepPath(m, [[0.18, 0], [0.4, 0.05], [0.62, 0.05], [0.82, 0], [0.95, -0.08], [1, -0.12]].map(([f, q]) => [c[0] + (d[0] * f + t[0] * q) * r, c[1] - 0.004, c[2] + (d[1] * f + t[1] * q) * r]), K.circle(1, 10).map(([p, q]) => [p * r * 0.3, q * 0.004]), k, [t[0] * 0.88, 0.47, t[1] * 0.88], { scale: [0.6, 0.95, 1.12, 1.02, 0.6, 0.12] }), { joint: true });
      }
    };
    switch (s.kind) {
      case 'ropes': {
        // the shelves, the reels on them (their axes along x, sitting on the shelf on their flanges)
        const nS = H >= 1.85 ? 4 : 3, gap = (H - 0.12) / nS;
        for (let j = 0; j < nS; j++) {
          const z = 0.1 + j * gap;
          box('shelf.' + j, fm, x0 + pw - 0.001, x1 - pw + 0.001, yf, yb, z, z + 0.025, N(0.004, 0), kF);
          const fr = Math.min(0.17, (gap - 0.06) / 2, D / 2 - 0.03), rw = 0.16 + 0.04 * R(), n = Math.floor((W - 2 * pw - 0.04) / (rw + 0.04));
          const used = n * rw + (n - 1) * 0.04, a0 = -used / 2;
          for (let i = 0; i < n; i++) {
            const cx = a0 + i * (rw + 0.04), cz = z + 0.025 + fr, k = j * 20 + i, kR = lin(pick(ROPE, R)), coil = fr * (0.72 + 0.2 * R());
            // (far off, one drum for the reel and its rope)
            if (!hi) { lathe('rope.' + k, 'fabric', [cx, 0, cz], [1, 0, 0], [[0, fr], [rw, fr]], 8, kR); continue; }
            for (const [a, f] of [[0, 0], [rw - 0.012, 1]]) lathe('reel.' + k + '.' + f, 'plastic', [cx + a, 0, cz], [1, 0, 0], [[0, fr], [0.012, fr]], N(24, 8), lin(0x3a3c40));
            lathe('rope.' + k, 'fabric', [cx + 0.012, 0, cz], [1, 0, 0], [[0, coil], [rw - 0.024, coil]], N(24, 8), kR);
          }
        }
        return out;
      }
      case 'anchors': {
        // anchors hung on the board's hooks; a rail lower down with fenders hung on their lines
        const ah = 0.42, aw = 0.3, n = Math.max(1, Math.floor((W - 2 * pw) / (aw + 0.12)));
        for (let i = 0; i < n; i++) {
          const cx = x0 + pw + ((W - 2 * pw) * (i + 0.5)) / n, zt = H - 0.18, kA = lin(pick([0x5a5c60, 0x9aa0a6, 0x2a2a2c, 0xc8ccce], R)), s0 = 0.012;
          const ty = hook('hook.' + i, cx, zt + 0.02);
          // (the shank down from the hook; the stock across it; the arms out from its foot, each
          // ending in a fluke)
          rod('anchor.' + i + '.shank', 'galvanized', [cx, ty, zt + 0.02], [cx, ty, zt - ah], s0, kA, { n: N(8, 4) });
          rod('anchor.' + i + '.stock', 'galvanized', [cx - aw * 0.45, ty, zt - 0.06], [cx + aw * 0.45, ty, zt - 0.06], s0 * 0.8, kA, { n: N(8, 4) });
          // (the arms, one curve through the crown; a spade at each end; the ring its line ties to)
          if (hi) {
            m.as('anchor.' + i + '.shank', 'galvanized', () => K.sweepPath(m, Array.from({ length: 11 }, (_, q) => { const t = (q / 5 - 1) * 1.12; return [cx + Math.sin(t) * aw * 0.52, ty, zt - ah + 0.008 + (1 - Math.cos(t)) * 0.19]; }), K.circle(1, 8).map(([p, q]) => [p * s0 * 0.9, q * s0 * 1.25]), kA, [0, 1, 0], { scale: (q) => 0.62 + 0.55 * Math.cos((q / 5 - 1) * 1.2) }), { joint: true });
            for (const sx of [-1, 1]) { const b = [cx + sx * aw * 0.44, ty, zt - ah + 0.085], d = K.unit([sx * 0.42, 0, 0.9]); m.as('anchor.' + i + '.fluke.' + (sx < 0 ? 0 : 1), 'galvanized', () => K.sweepPath(m, [-0.012, 0.004, 0.028, 0.055, 0.085, 0.1].map((t) => K.add(b, K.scl(d, t))), K.circle(1, 8).map(([p, q]) => [p * 0.034, q * 0.0065]), kA, [d[2], 0, -d[0]], { scale: [0.35, 0.9, 1.1, 0.95, 0.45, 0.1] }), { joint: true }); }
            m.as('anchor.' + i + '.shank', 'galvanized', () => K.torus(m, [cx, ty, zt + 0.012], [1, 0, 0], 0.017, 0.0035, 16, 6, kA), { joint: true });
          } else for (const sx of [-1, 1]) {
            const tip = [cx + (sx * aw) / 2, ty, zt - ah + 0.14];
            rod('anchor.' + i + '.arm.' + (sx < 0 ? 0 : 1), 'galvanized', [cx, ty, zt - ah], tip, s0, kA, { n: 4 });
          }
        }
        const zr = bz0 + 0.52, nf = Math.max(1, Math.floor((W - 2 * pw) / 0.26)), yR = yH - 0.011;
        rod('post.rail', fm, [x0 + pw + 0.02, yR, zr], [x1 - pw - 0.02, yR, zr], 0.012, kF, { n: N(8, 4) });
        for (let i = 0; i < nf; i++) {
          const cx = x0 + pw + ((W - 2 * pw) * (i + 0.5)) / nf, fr = 0.07 + 0.02 * R(), kFe = lin(pick(FENDER, R)), cy = yR - 0.012 - fr - 0.005;
          rod('fender.' + i + '.line', 'fabric', [cx, yR - 0.01, zr], [cx, cy, zr - 0.08], 0.004, lin(0xf2efe6), { n: N(6, 4) });
          lathe('fender.' + i, 'rubber', [cx, cy, zr - 0.38], [0, 0, 1], hi ? [[0, fr * 0.3], [0.006, fr * 0.42], [0.022, fr * 0.72], [0.045, fr * 0.93], [0.07, fr], [0.23, fr], [0.255, fr * 0.93], [0.278, fr * 0.72], [0.294, fr * 0.42], [0.3, fr * 0.3]] : [[0, fr * 0.5], [0.04, fr], [0.26, fr], [0.3, fr * 0.5]], N(20, 8), kFe);
        }
        return out;
      }
      case 'rods': {
        // the base box along the front, the rail across the back posts' tops; the rods stand in the
        // base and lean back to the rail, a cork handle low on each, its reel below the blank
        const bh = 0.1, zr = H - 0.12, yR = yb - pw / 2;
        box('base', fm, x0 + pw - 0.001, x1 - pw + 0.001, yf, yf + 0.16, 0, bh, N(0.004, 0), kF);
        box('rail', fm, x0 + pw - 0.001, x1 - pw + 0.001, yR - 0.02, yR + 0.02, zr - 0.02, zr + 0.02, N(0.004, 0), kF);
        const n = Math.max(2, Math.floor((W - 2 * pw - 0.04) / 0.07));
        for (let i = 0; i < n; i++) {
          const x = x0 + pw + 0.02 + ((W - 2 * pw - 0.04) * (i + 0.5)) / n, A = [x, yf + 0.08, bh], B = [x, yR - 0.028, zr], kB = lin(pick([0x2a2a2c, 0x2a4a8a, 0x5a3420, 0x3a8a4a, 0x8a1a1a, 0xd8d4c8], R));
          const t = 0.38 / Math.hypot(B[1] - A[1], B[2] - A[2]), Hd = [x, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t];
          rod('rod.' + i + '.handle', 'cork', A, Hd, 0.014, lin(0xb88a5a), { n: N(8, 4) });
          rod('rod.' + i, 'gloss', Hd, B, 0.006, kB, { n: N(6, 4) });
          if (hi && i % 2 === 0) {
            const t2 = 0.22 / Math.hypot(B[1] - A[1], B[2] - A[2]), c = [x, A[1] + (B[1] - A[1]) * t2 - 0.03, A[2] + (B[2] - A[2]) * t2];
            lathe('rod.' + i + '.reel', 'plastic', [x - 0.025, c[1] + 0.008, c[2]], [1, 0, 0], [[0, 0.028], [0.05, 0.028]], 12, lin(0x3a3c40));
          }
        }
        return out;
      }
      case 'outboard': {
        // the stand: two side frames and the board across at 1.0 m the motor clamps on; the motor's
        // cowl above it, its leg down to the lower unit and the propeller behind
        const zb = 1.0, sw = 0.05;
        for (const [a, i] of [[x0, 0], [x1 - sw, 1]]) {
          box('stand.leg.' + i, 'powder', a, a + sw, yf + 0.1, yf + 0.15, 0.04, zb, N(0.004, 0), lin(0x26272a));
          box('stand.foot.' + i, 'powder', a, a + sw, yf, yb, 0, 0.04, N(0.004, 0), lin(0x26272a));
        }
        box('stand.board', 'oak', x0, x1, yf + 0.06, yf + 0.19, zb, zb + 0.04, N(0.004, 0), lin(F.STAIN.honey));
        const kM = lin(pick([0x2a2a2c, 0xe8e6e0, 0x6a6c70, 0x8a1a1a], R)), cw = Math.min(0.36, W - 0.16);
        box('motor.clamp', 'galvanized', -0.06, 0.06, yf + 0.04, yf + N(0.245, 0.21), zb + 0.04, zb + 0.08, N(0.004, 0), lin(0x9aa0a6));
        box('motor.clamp.screw', 'galvanized', -0.06, 0.06, yf + 0.04, yf + 0.06, zb - 0.06, zb + 0.041, N(0.004, 0), lin(0x9aa0a6));
        if (!hi) {
          box('motor.cowl', 'gloss', -cw / 2, cw / 2, yf + 0.2, yf + 0.66, zb + 0.08, Math.min(H, zb + 0.5), 0, kM);
          box('motor.leg', 'gloss', -0.05, 0.05, yf + 0.21, yf + 0.35, 0.3, zb + 0.081, 0, kM); box('motor.lower', 'gloss', -0.06, 0.06, yf + 0.18, yf + 0.52, 0.12, 0.3, 0, kM); box('motor.skeg', 'gloss', -0.012, 0.012, yf + 0.36, yf + 0.5, 0.045, 0.121, 0, kM);
        } else {
          // (the cowl: a molded shell, narrower at its foot, swept back over the top, a seam round it and two stripes;
          // the leg fairing down to the plate over the propeller; the bullet below it, its fin; the tiller to the front)
          const z0 = zb + 0.08, ch = Math.min(H, zb + 0.5) - z0, yc = yf + 0.43, kT = lin(0x1c1d20), kA = lin(pick([0xc83a32, 0x2a6ac8, 0xd8a82a, 0xc8ccd0], R));
          F.tub(m, 'motor.cowl', 'gloss', 0, yc, [[z0, 0, 0], [z0, cw * 0.33, 0.16], [z0 + 0.012, cw * 0.38, 0.185], [z0 + ch * 0.2, cw * 0.44, 0.21], [z0 + ch * 0.205, cw * 0.425, 0.203], [z0 + ch * 0.23, cw * 0.425, 0.203], [z0 + ch * 0.235, cw * 0.45, 0.215], [z0 + ch * 0.45, cw * 0.49, 0.228], [z0 + ch * 0.5, cw * 0.495, 0.229], [z0 + ch * 0.53, cw * 0.495, 0.229], [z0 + ch * 0.56, cw * 0.495, 0.229], [z0 + ch * 0.66, cw * 0.485, 0.224, 0, 0.002], [z0 + ch * 0.8, cw * 0.455, 0.208, 0, 0.006], [z0 + ch * 0.9, cw * 0.4, 0.182, 0, 0.01], [z0 + ch * 0.96, cw * 0.32, 0.145, 0, 0.014], [z0 + ch, cw * 0.19, 0.085, 0, 0.016], [z0 + ch, 0, 0, 0, 0.016]], 28, (u) => { const r = Math.floor(u * 16); return r === 4 || r === 3 ? kT : r === 8 || r === 10 ? kA : r < 4 ? kT : kM; }, { e: 3.4 });
          F.tub(m, 'motor.leg', 'gloss', 0, yf + 0.3, [[0.2, 0, 0], [0.2, 0.026, 0.075], [0.3, 0.03, 0.085], [0.6, 0.036, 0.09], [0.85, 0.05, 0.1], [zb + 0.0, 0.07, 0.11, 0, 0.03], [zb + 0.083, 0.09, 0.13, 0, 0.07], [zb + 0.083, 0, 0, 0, 0.07]], 18, kM, { e: 2.4 });
          m.as('motor.leg', 'gloss', () => K.rbox(m, [0, yf + 0.36, 0.352], [1, 0, 0], 0.075, [0, 1, 0], 0.15, [0, 0, 1], 0.005, 0.004, kM), { joint: true });
          lathe('motor.leg', 'gloss', [0, yf + 0.17, 0.21], [0, 1, 0], [[0, 0.006], [0.012, 0.022], [0.04, 0.041], [0.09, 0.053], [0.16, 0.056], [0.26, 0.05], [0.345, 0.04]], 18, kM);
          m.as('motor.leg', 'gloss', () => K.sweepPath(m, [[0, yf + 0.36, 0.17], [0, yf + 0.385, 0.12], [0, yf + 0.42, 0.07], [0, yf + 0.44, 0.045]], K.circle(1, 10).map(([a, b]) => [a * 0.009, b * 0.075]), kM, [1, 0, 0], { scale: [1.15, 0.95, 0.7, 0.45] }), { joint: true });
          m.as('motor.tiller', 'rubber', () => K.sweepPath(m, [[0.03, yc - 0.19, z0 + 0.05], [0.03, yf + 0.13, z0 + 0.06], [0.03, yf + 0.03, z0 + 0.075], [0.03, yf + 0.012, z0 + 0.078]], K.circle(0.018, 12), kT, [1, 0, 0], { scale: [0.8, 0.85, 1.1, 0.8] }), { joint: true });
        }
        prop('motor.prop', [0, yf + 0.555, 0.21], Math.min(0.13, 0.21 - 0.05), lin(0x9aa0a6));
        out.clearance = { front: 0.9, back: 0.3, side: 0.3 };
        return out;
      }
      case 'parts': {
        // propellers on the board's hooks; a shelf low across the posts of boxed parts
        const n = Math.max(1, Math.floor((W - 2 * pw) / 0.36));
        for (let i = 0; i < n; i++) {
          const cx = x0 + pw + ((W - 2 * pw) * (i + 0.5)) / n, z = H - 0.32;
          const ty = hook('hook.' + i, cx, z + 0.11, 0.04);
          prop('prop.' + i, [cx, ty, z], 0.13, lin(pick([0x9aa0a6, 0x2a2a2c, 0xc8ccce], R)));
          const ty2 = hook('hook.' + i + '.b', cx, z - 0.45, 0.04);
          prop('prop.' + i + '.b', [cx, ty2, z - 0.54], 0.11, lin(pick([0x9aa0a6, 0x2a2a2c, 0xc8ccce], R)));
        }
        const zs = 0.4;
        box('shelf', fm, x0 + pw - 0.001, x1 - pw + 0.001, yf, yH, zs, zs + 0.025, N(0.004, 0), kF);
        let x = x0 + pw + 0.03, k = 0;
        while (x < x1 - pw - 0.2) {
          const bw = 0.12 + 0.12 * R(), bh = 0.08 + 0.14 * R(), bd = Math.min(D - pw - bt - 0.06, 0.18 + 0.12 * R());
          if (x + bw > x1 - pw - 0.03) break;
          box('box.' + k++, 'carton', x, x + bw, yf + 0.03, yf + 0.03 + bd, zs + 0.025, zs + 0.025 + bh, N(0.003, 0), lin(pick([0xe8742a, 0x2f5fa8, 0xd8d4c8, 0xc83a32, 0x2a2a2c], R)));
          x += bw + 0.02;
        }
        return out;
      }
      case 'headphones': {
        // a grid of hooks, a pair of headphones on each: the band over the hook, the cups below
        const nx = Math.max(1, Math.floor((W - 2 * pw) / 0.26)), rows = [H - 0.3, H - 0.72, H - 1.14].filter((z) => z - 0.24 > bz0 + 0.05);
        rows.forEach((z, j) => {
          for (let i = 0; i < nx; i++) {
            const cx = x0 + pw + ((W - 2 * pw) * (i + 0.5)) / nx, k = j * 20 + i, kP = lin(pick([0x2a2a2c, 0xe8e6e0, 0x2f5fa8, 0xc83a32, 0x8a8c90], R)), hw = 0.08;
            // (far off, one block for the pair, flat to the board)
            if (!hi) { box('phones.' + k, 'plastic', cx - hw - 0.015, cx + hw + 0.015, yH - 0.09, yH + 0.001, z - 0.2, z + 0.025, 0, kP); continue; }
            const ty = hook('hook.' + k, cx, z, 0.08), y = ty + 0.012;
            // (a sprung band over the hook, its pad, a yoke to each cup; the cup's shell, its ring and its soft pad)
            const nm = 'phones.' + k, zc = z + 0.006 - 0.082, kL = lin(0x222226), kS = lin(pick([0xb8bcc0, 0x3a3c40, 0xc8a878], R)), arc = (r, a0, a1, n) => Array.from({ length: n + 1 }, (_, q) => { const a = a0 + ((a1 - a0) * q) / n; return [cx + Math.cos(a) * r, y, zc + Math.sin(a) * r * 1.05]; });
            m.as(nm, 'plastic', () => K.sweepPath(m, [[cx + hw + 0.001, y, zc - 0.055], ...arc(hw + 0.001, 0, Math.PI, 11), [cx - hw - 0.001, y, zc - 0.055]], K.circle(1, 6).map(([a, b]) => [a * 0.0036, b * 0.012]), kP, [1, 0, 0]), { joint: true });
            m.as(nm, 'leather', () => K.sweepPath(m, arc(hw + 0.007, 0.75, Math.PI - 0.75, 6), K.circle(1, 6).map(([a, b]) => [a * 0.0055, b * 0.015]), kL, [1, 0, 0], { scale: (q, n) => (q === 0 || q === n - 1 ? 0.55 : 1) }), { joint: true });
            for (const sx of [-1, 1]) {
              const o = [cx + sx * (hw + 0.012), y, z - 0.158], ax = [-sx, 0, 0.1];
              lathe(nm, 'gloss', o, ax, [[0, 0.016], [0.002, 0.026], [0.008, 0.036], [0.02, 0.0415]], 14, kP); lathe(nm, 'gloss', K.add(o, [sx * 0.0012, 0, 0]), ax, [[0, 0.017], [0.003, 0.018]], 10, kS);
              lathe(nm, 'leather', K.add(o, K.scl(K.unit(ax), 0.0215)), ax, [[0, 0.038], [0.006, 0.0455], [0.015, 0.043], [0.018, 0.034], [0.01, 0.024]], 14, kL);
            }
          }
        });
        return out;
      }
      case 'spinner': {
        // the cross foot, the post, five square tiers; a row of cards face out on each tier's four sides
        const kD = lin(0x26272a), hw = Math.min(W, D) / 2 - 0.02;
        box('foot.x', 'powder', x0, x1, -0.03, 0.03, 0, 0.04, N(0.004, 0), kD);
        box('foot.y', 'powder', -0.03, 0.03, yf, yb, 0.003, 0.037, N(0.004, 0), kD);
        const nT = 5, z0 = 0.35, gap = (H - 0.02 - z0) / (nT - 1);
        // (far off, the post only up to the first tier: the cards fill the tiers above as blocks)
        rod('post', 'chrome', [0, 0, 0.04], [0, 0, hi ? H - 0.02 : z0 + 0.001], 0.018, lin(0xd8dadc), { n: N(10, 6) });
        for (let t = 0; t < nT; t++) {
          const z = z0 + t * gap;
          box('tier.' + t, 'powder', -hw, hw, -hw, hw, z, z + 0.02, N(0.003, 0), kD);
          if (t === nT - 1) break;
          if (!hi) { box('card.' + t, 'paper', -hw + 0.005, hw - 0.005, -hw + 0.005, hw - 0.005, z + 0.02, z + gap + 0.001, 0, lin(pick(BRIGHT, R))); continue; }
          // (the cards stand on the tier, leaning on the next one's rim: 0.15 m tall, four a side)
          for (let f = 0; f < 4; f++) for (let c = 0; c < 3; c++) {
            const u = -hw + 0.04 + ((2 * hw - 0.08) * (c + 0.5)) / 3, cw = 0.11, ch = Math.min(0.17, gap - 0.04), kC = lin(pick(BRIGHT, R)), nm = 'card.' + t + '.' + f + '.' + c;
            const r = [[u - cw / 2, u + cw / 2, -hw + 0.005, -hw + 0.015], [u - cw / 2, u + cw / 2, hw - 0.015, hw - 0.005], [-hw + 0.005, -hw + 0.015, u - cw / 2, u + cw / 2], [hw - 0.015, hw - 0.005, u - cw / 2, u + cw / 2]][f];
            box(nm, 'paper', r[0], r[1], r[2], r[3], z + 0.02, z + 0.02 + ch, 0, kC);
            // (what's on it: a picture on a pale panel, a stripe under it)
            const o = [[u, -hw + 0.005], [u, hw - 0.005], [-hw + 0.005, u], [hw - 0.005, u]][f], ux = [[1, 0, 0], [-1, 0, 0], [0, -1, 0], [0, 1, 0]][f], id = (t * 5 + f * 3 + c * 2) % 7, pale = (t + c + f) % 2, fr = (dz) => ({ o: [o[0], o[1], z + 0.02 + dz], u: ux, v: [0, 0, 1], w: MB.meshkit.cross(ux, [0, 0, 1]) }), rc = (a, b, y0, y1, k) => m.as(nm + '.print', 'paper', () => F.slab(m, fr(0), [[a, y0], [b, y0], [b, y1], [a, y1]], -0.0028, 0.0012, 0, k, { nE: 1, nT: 1 }), { joint: true, sharp: true }), ink = lin([0xc83a4a, 0x2f6db3, 0x7a3a8a, 0x2f7f4a, 0xe07a1e][(t + f * 2 + c) % 5]);
            if (pale) rc(-cw / 2 + 0.008, cw / 2 - 0.008, ch * 0.3, ch - 0.008, lin(0xfaf6ea));
            rc(-cw * 0.32, cw * 0.32, ch * 0.13, ch * 0.18, lin(0xfaf6ea));
            F.motif(m, nm + '.art', 'gloss', fr(ch * 0.63), id, Math.min(cw * 0.36, ch * 0.28), pale ? ink : lin(0xfaf6ea), pale ? lin(0xe8b030) : ink, -0.0005, 0.0038);
          }
        }
        out.clearance = { front: 0.9, back: 0.9, side: 0.9 };
        return out;
      }
      default: {
        // balloons: a weight on the floor, the strings from it up to a cluster of balloons; the
        // helium tank standing beside it
        const kW = lin(0x2a2a2c), wx = x0 + 0.3, top = H - 0.32, rr = Math.min(0.2, W / 2 - 0.22, D / 2 - 0.16);
        box('weight', 'powder', wx - 0.08, wx + 0.08, -0.08, 0.08, 0, 0.1, N(0.01, 0), kW);
        // (one in the middle, highest; six round it, high and low in turn, 0.3 m apart or more)
        const pts = [[wx, 0, top], ...Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return [wx + Math.cos(a) * rr, Math.sin(a) * rr, top - 0.22 - (i % 2) * 0.24]; })];
        pts.forEach(([bx, by, bz], i) => {
          const kB = lin(pick(BRIGHT, R));
          if (hi) rod('string.' + i, 'fabric', [wx + (bx - wx) * 0.02, by * 0.02, 0.1], [bx, by, bz], 0.002, lin(0xf2efe6), { n: 4 });
          if (hi) lathe('balloon.' + i, 'gloss', [bx, by, bz], [0, 0, 1], [[0, 0.013], [0.007, 0.01], [0.014, 0.012], [0.03, 0.034], [0.06, 0.075], [0.1, 0.112], [0.145, 0.135], [0.19, 0.14], [0.23, 0.128], [0.265, 0.1], [0.288, 0.06], [0.3, 0.014]], 22, kB);
        });
        // (far off, the strings as one cord of short lengths up to the bunch, one drum as wide)
        const zb0 = top - 0.46;
        if (!hi) {
          for (let z = 0.1, k = 0; z < zb0 - 0.001; z += 0.2, k++) box('string.' + k, 'fabric', wx - 0.02, wx + 0.02, -0.02, 0.02, z, Math.min(zb0 + 0.001, z + 0.2), 0, lin(0xf2efe6));
          box('balloon', 'gloss', wx - rr - 0.14, wx + rr + 0.14, -0.866 * rr - 0.14, 0.866 * rr + 0.14, zb0, top + 0.3, 0, lin(pick(BRIGHT, R)));
        }
        lathe('tank', 'gloss', [x1 - 0.13, 0, 0], [0, 0, 1], hi ? [[0, 0.1], [0.012, 0.11], [1.08, 0.11], [1.13, 0.103], [1.17, 0.086], [1.2, 0.06], [1.215, 0.035], [1.23, 0.028], [1.255, 0.028]] : [[0, 0.11], [1.1, 0.11], [1.22, 0.06], [1.3, 0.02]], N(24, 8), lin(pick([0x2a6a3a, 0x9aa0a6, 0x2f5fa8], R)));
        if (hi) { const tx = x1 - 0.13, kV = lin(0xc8a048); lathe('tank', 'gloss', [tx, 0, 1.25], [0, 0, 1], [[0, 0.014], [0.05, 0.014]], 12, kV); lathe('tank', 'gloss', [tx, 0, 1.225 + 0.05], [0, -1, 0], [[0, 0.009], [0.05, 0.009], [0.052, 0.013], [0.07, 0.013]], 10, kV); lathe('tank', 'gloss', [tx, 0, 1.285], [0, 0, 1], [[0, 0.03], [0.004, 0.034], [0.011, 0.034], [0.015, 0.03]], 14, lin(0xb82a22)); lathe('tank', 'paper', [tx, 0, 0.72], [0, 0, 1], [[0, 0.1108], [0.2, 0.1108]], 24, lin(0xf2f0ea)); }
        out.clearance = { front: 0.6, back: 0, side: 0.3 };
        return out;
      }
    }
  }
})();
