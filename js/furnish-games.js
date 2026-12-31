// Games for the furniture catalog (section 14.1, family 16, after js/furnish-arcade.js). Three
// families. `bargame`: the pool table, the shuffleboard, air hockey, the dart cabinet on a wall and
// the electronic dart machine. `pachinko`: the island row of machines (and one machine on its own
// stand), the island's lit end cap, crates of balls, the parlor's pedestal chair and the prize
// counter. `casino`: the slot machine, a bank of slots under a lit sign, the blackjack table, the
// roulette table and the craps table. Art is shapes and glow colors, never a real title or brand.
// The player stands at -y. Loads after js/furnish-equipment.js (F.kitTools).
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish, K = MB.meshkit;
  const { lin, add, sub, scl, unit } = K;
  const pick = F.pick;
  const GLOW = [0xff4a6a, 0x4ad8ff, 0xffd84a, 0x7aff5a, 0xd86aff, 0xff9a3a];
  const FELT = [0x1e6a3a, 0x1e4a8a, 0x8a1e2a, 0x3a2a5a];
  const kSteel = lin(0xd8dadc), kDark = lin(0x1a1a1c), kBlack = lin(0x0e0e10), kGlass = lin(0xd8e8ec), kScreen = lin(0x1a2a3a);
  const sharp = { as: { sharp: true } }, pane = { as: { sharp: true, solid: false } };
  // a ball: a body of revolution about z resting on z (radius r)
  // a path with its long straight runs cut into lengths of at most d (so a sweep has no slivers)
  const densPath = (pts, closed, d = 0.12) => {
    const out = [];
    pts.forEach((p, i) => {
      if (!closed && i === pts.length - 1) { out.push(p); return; }
      const q = pts[(i + 1) % pts.length], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) / d));
      for (let j = 0; j < n; j++) out.push([p[0] + ((q[0] - p[0]) * j) / n, p[1] + ((q[1] - p[1]) * j) / n, p[2] + ((q[2] - p[2]) * j) / n]);
    });
    return out;
  };
  const ballProf = (r) => [[0, r * 0.25], [r * 0.3, r * 0.72], [r, r], [r * 1.7, r * 0.72], [r * 1.97, r * 0.2]];

  // ---- bar games ---------------------------------------------------------------------------------
  const BK = {
    pool: { w: [2.3, 2.75], d: [1.3, 1.55], h: [0.78, 0.8] },
    shuffleboard: { w: [4.2, 6.6], d: [0.55, 0.65], h: [0.78, 0.8] },
    airhockey: { w: [2.0, 2.3], d: [1.05, 1.2], h: [0.78, 0.82] },
    darts: { w: [0.6, 0.7], d: [0.1, 0.12], h: [0.72, 0.8] },
    edarts: { w: [0.65, 0.75], d: [0.6, 0.7], h: [2.25, 2.4] },
  };
  const LOOKS = { pool: ['turned', 'coinop', 'modern'], darts: ['cabinet', 'ring'], edarts: ['league', 'slim'] };
  F.family({
    id: 'bargame', name: 'Bar games', kind: 'game',
    budget: (s) => ({ l0: { pool: 11000, shuffleboard: 9000, airhockey: 9000, darts: 5000, edarts: 6000 }[s.kind], l1: { pool: 600, shuffleboard: 500, airhockey: 400, darts: 400, edarts: 500 }[s.kind] }),
    // look: the whole design, by kind (late: every piece placed before it was added rolls as it did)
    slots: { kind: Object.keys(BK), look: ['plain', 'turned', 'coinop', 'modern', 'cabinet', 'ring', 'league', 'slim'] },
    late: ['look'],
    dims: { w: (s) => BK[s.kind].w, d: (s) => BK[s.kind].d, h: (s) => BK[s.kind].h },
    rules(s) { return s.look !== undefined && s.kind !== undefined && !(LOOKS[s.kind] || ['plain']).includes(s.look) ? ['a design belongs to its kind of game'] : []; },
    styles: { bar: { kind: ['pool', 'shuffleboard', 'darts', 'edarts'] }, arcade: { kind: ['airhockey', 'edarts'] }, rec: { kind: ['pool', 'airhockey', 'darts'] } },
    palette(s, r) { return { felt: pick(FELT, r), wood: F.STAIN[pick(['walnut', 'cherry', 'espresso', 'honey'], r)], glow: pick(GLOW, r), seed: Math.floor(r() * 1e9) }; },
    details(s) {
      return ({
        pool: ['bed', 'rail', 'cushion', 'pocket', 'apron', 'leg', 'ball'],
        shuffleboard: ['bed', 'gutter', 'rail', 'cabinet', 'leg', 'puck', 'line'],
        airhockey: ['body', 'rink', 'rail', 'goal', 'leg', 'mallet', 'puck'],
        // (no look: a piece saved before there were designs, with the parts it had)
        darts: !s.look ? ['cabinet', 'door', 'board', 'board.ring'] : s.look === 'ring' ? ['surround', 'light', 'board', 'face.wedge', 'face.number', 'dart'] : ['cabinet', 'door', 'board', 'face.wedge', 'face.number', 'dart'],
        edarts: !s.look ? ['body', 'board', 'screen', 'marquee', 'panel'] : s.look === 'slim' ? ['foot', 'body', 'surround', 'light', 'board', 'face.wedge', 'screen', 'reader'] : ['body', 'surround', 'board', 'face.wedge', 'screen', 'marquee', 'panel', 'door'],
      })[s.kind];
    },
    build: (s, lod, m) => buildBar(s, lod, m),
  });

  function buildBar(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod, tslab } = T, R = F.rng((s.colors.seed | 0) + 5);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kF = lin(s.colors.felt), kW = lin(s.colors.wood), kG = lin(s.colors.glow);
    const probes = [{ name: 'height', size: 'h', value: H, range: BK[s.kind].h }];
    // (a piece saved before there were designs has none: it is drawn as it was)
    if (s.kind === 'darts' && s.look) return wallBoard();
    if (s.kind === 'edarts' && s.look) return dartMachine();
    // three darts standing in a board whose face is at y: brass barrels, colored flights
    function darts(cx, cz, R2, y) {
      if (!hi) { box('dart.0', 'plastic', cx + 0.16 * R2 - 0.005, cx + 0.16 * R2 + 0.005, y - 0.145, y + 0.004, cz + 0.5 * R2 - 0.005, cz + 0.5 * R2 + 0.005, 0, lin(0xd8382a), { as: { sharp: true, joint: true } }); return; }
      [[0.16, 0.5], [-0.12, 0.3], [0.3, -0.2]].forEach(([u, v], i) => {
        const x = cx + u * R2, z = cz + v * R2, k = lin(i % 2 ? 0x2a5ab0 : 0xd8382a);
        lathe('dart.' + i, 'brass', [x, y + 0.006, z], [0, -1, 0.06], [[0, 0.0016], [0.03, 0.0035], [0.075, 0.0035], [0.08, 0.002], [0.14, 0.002]], 8, lin(0xc9a14a));
        m.as('dart.' + i + '.flight', 'plastic', () => { for (const [e, n] of [[[1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0]]]) for (const sg of [1, -1]) { const p = [x, y - 0.11, z + 0.0069], q = [x, y - 0.145, z + 0.009]; m.quad(add(p, scl(e, -0.003)), add(p, scl(e, 0.003)), add(q, scl(e, 0.018)), add(q, scl(e, -0.018)), scl(n, sg), k); } }, { solid: false, sharp: true, joint: true });
      });
    }
    // a bristle board on the wall: in its cabinet, the doors open, their insides chalked with scores;
    // or bare in a thick round surround with a lit ring
    function wallBoard() {
      const art = F.faceArt(m), bz = H / 2;
      if (s.look === 'ring') {
        const r = W / 2, br = r * 0.72, y1 = yb - 0.05, kS = lin([0x1c1c1e, 0x8a1e22, 0x1e3a6a, 0x26262a][Math.floor(R() * 4)]);
        lathe('surround', 'rubber', [0, yb, bz], [0, -1, 0], [[0, r], [0.034, r], [0.046, r - 0.012]], N(40, 12), kS, { as: { wall: true } });
        if (hi) m.as('light', 'bulb', () => K.torus(m, [0, yb - 0.046, bz], [0, -1, 0], br + 0.022, 0.006, 40, 6, lin(0xfff2d8)), { joint: true });
        lathe('board', 'felt', [0, y1 + 0.006, bz], [0, -1, 0], [[0, br], [0.024, br]], N(40, 12), kBlack);
        art.dartboard('face', 0, bz, br, art.front(y1 - 0.019), { hi });
        darts(0, bz, br, y1 - 0.018);
      } else {
        const cw = Math.min(W, H) * 0.92 - 0.04, cx0 = -cw / 2, cx1 = cw / 2, br = cw / 2 - 0.035, z0 = (H - cw) / 2, z1 = (H + cw) / 2, yc = yb - 0.06, kIn = kW.map((v) => v * 0.55);
        // the cabinet: a back and four sides standing round the board
        box('cabinet', 'oak', cx0, cx1, yb - 0.02, yb, z0, z1, N(0.002, 0), kIn, { as: { wall: true } });
        if (hi) for (const [a, b, c, d, j] of [[cx0, cx0 + 0.02, z0, z1, 0], [cx1 - 0.02, cx1, z0, z1, 1], [cx0 + 0.02, cx1 - 0.02, z0, z0 + 0.02, 2], [cx0 + 0.02, cx1 - 0.02, z1 - 0.02, z1, 3]]) box('cabinet.side.' + j, 'oak', a, b, yb - 0.1, yb - 0.019, c, d, 0.003, kW, { as: { joint: true } });
        // the doors, open flat at the sides: a frame round a slate chalked with a match
        [[cx0 - cw / 2, cx0, 0], [cx1, cx1 + cw / 2, 1]].forEach(([a, b, j]) => {
          box('door.' + j, 'oak', a, b, yb - 0.025, yb, z0, z1, N(0.004, 0), kW, { as: { wall: true, joint: true } });
          if (!hi) return;
          const p = 0.035, y = yb - 0.025, u0 = a + p, u1 = b - p, v0 = z0 + p, v1 = z1 - p, um = (u0 + u1) / 2;
          box('door.' + j + '.slate', 'paper', u0, u1, y - 0.004, y + 0.002, v0, v1, 0, lin(0x20262a), sharp);
          const fr = art.front(y - 0.005), rows = [];
          rows.push([um - 0.002, um + 0.002, v0 + 0.03, v1 - 0.05], [u0 + 0.015, u1 - 0.015, v1 - 0.052, v1 - 0.047]);
          let l = 501, q = 501;
          for (let i = 0; i < 5; i++) { const v = v1 - 0.1 - i * 0.058; rows.push(...art.figures(String(l), (u0 + um) / 2, v, 0.026), ...art.figures(String(q), (u1 + um) / 2, v, 0.026)); l -= 20 + Math.floor(R() * 90); q -= 20 + Math.floor(R() * 90); }
          art.flat('door.' + j + '.chalk', 'paper', lin(0xd8d8d0), rows, fr);
        });
        lathe('board', 'felt', [0, yb - 0.018, bz], [0, -1, 0], [[0, br], [0.042, br]], N(40, 12), kBlack);
        art.dartboard('face', 0, bz, br, art.front(yc - 0.001), { hi });
        darts(0, bz, br, yc);
      }
      return { wall: true, mount: 'wall', probes, clearance: { front: 2.4, back: 0, side: 0 } };
    }
    // the electronic machines, the bull at 1.73 m. league: the American coin-op, a deep dark cabinet
    // with a score screen, a sloped button panel, a coin door and a lit sign. slim: the Japanese one, a
    // shallow glossy tower on a foot, a ring of light round the board, light strips up both edges, a
    // tall screen and a card reader
    function dartMachine() {
      const art = F.faceArt(m), bz = 1.73, slim = s.look === 'slim', acc = [0x2a7ae8, 0xe83a3a, 0x18b878, 0xf0a020][Math.floor(R() * 4)], kAcc = lin(acc), kInk = lin(0x0c1420), kPale = lin(0xe8f4ff);
      if (slim) {
        const white = R() < 0.4, kB = lin(white ? 0xe8e8ea : 0x141416), yF = yb - 0.34, zt = H - 0.05;
        box('foot', 'gloss', x0 + 0.04, x1 - 0.04, yf, yb, 0, 0.045, N(0.012, 0), kBlack);
        box('body', 'gloss', x0, x1, yF, yb, 0.04, H, N(0.02, 0), kB);
        for (const [a, b, j] of [[x0 + 0.024, x0 + 0.044, 0], [x1 - 0.044, x1 - 0.024, 1]]) box('light.strip.' + j, 'bulb', a, b, yF - 0.006, yF + 0.004, 0.12, zt - 0.03, N(0.004, 0), kAcc);
        lathe('surround', 'plastic', [0, yF + 0.004, bz], [0, -1, 0], [[0, 0.272], [0.026, 0.272], [0.036, 0.262]], N(40, 12), kBlack);
        if (hi) for (let i = 0; i < 20; i++) { const a = Math.PI / 2 - (i * Math.PI) / 10, w = 0.034; m.as('light.' + i, 'bulb', () => K.rbox(m, [Math.cos(a) * 0.25, yF - 0.033, bz + Math.sin(a) * 0.25], [-Math.sin(a), 0, Math.cos(a)], w, [Math.cos(a), 0, Math.sin(a)], 0.0055, [0, -1, 0], 0.004, 0, i % 2 ? kAcc : kPale), { joint: true, sharp: true }); }
        lathe('board', 'plastic', [0, yF - 0.028, bz], [0, -1, 0], [[0, 0.236], [0.012, 0.236]], N(40, 12), lin(0x26282c));
        art.dartboard('face', 0, bz, 0.232, art.front(yF - 0.041), { hi, mat: 'plastic', light: 0xf0f0ee, a: 0xe03a3a, b: 0x2a6ad8 });
        // the screen: a match on it
        const sx = W / 2 - 0.07, s0 = 0.86, s1 = 1.42;
        box('screen', 'screen', -sx, sx, yF - 0.008, yF + 0.004, s0, s1, 0, kInk, sharp);
        if (hi) {
          const f1 = art.front(yF - 0.009), f2 = art.front(yF - 0.01);
          art.flat('screen.band', 'screen', kAcc.map((v) => v * 0.55), [[-sx + 0.01, sx - 0.01, s1 - 0.09, s1 - 0.01], [-sx + 0.01, -0.006, s0 + 0.02, s0 + 0.13], [0.006, sx - 0.01, s0 + 0.02, s0 + 0.13]], f1);
          art.flat('screen.score', 'screen', kPale, [...art.figures(String(120 + Math.floor(R() * 380)), 0, s0 + 0.2, 0.2), ...art.figures('501', -sx / 2, s0 + 0.045, 0.055), ...art.figures(String(40 + Math.floor(R() * 400)), sx / 2, s0 + 0.045, 0.055), ...[0, 1, 2].map((i) => [-0.09 + i * 0.065, -0.045 + i * 0.065, s1 - 0.065, s1 - 0.035])], f2);
          // the card reader and its glow, the slats of the speaker
          box('reader', 'plastic', -0.075, 0.075, yF - 0.03, yF + 0.004, 0.66, 0.76, 0.006, lin(0x2a2c30));
          art.flat('reader.glow', 'bulb', kAcc, [[-0.05, 0.05, 0.725, 0.735], [-0.03, 0.03, 0.68, 0.71]], art.front(yF - 0.031));
          for (let i = 0; i < 6; i++) box('speaker.' + i, 'plastic', -0.16, 0.16, yF - 0.002, yF + 0.006, 0.2 + i * 0.03, 0.212 + i * 0.03, 0, kDark, sharp);
          art.flat('crest', 'bulb', kAcc, [[-0.12, 0.12, H - 0.095, H - 0.08], [-0.07, 0.07, H - 0.122, H - 0.107]], art.front(yF - 0.001));
        }
        return { probes, mount: 'floor', clearance: { front: 2.4, back: 0, side: 0 } };
      }
      const yF = yf + 0.1, zM = H - 0.25, kC = lin([0x1c1c20, 0x2a1e18, 0x1a2436][Math.floor(R() * 3)]);
      box('body', 'plastic', x0, x1, yF, yb, 0, zM, N(0.012, 0), kC);
      if (hi) for (const [a, b, j] of [[x0 + 0.012, x0 + 0.03, 0], [x1 - 0.03, x1 - 0.012, 1]]) box('trim.' + j, 'aluminum', a, b, yF - 0.006, yF + 0.004, 0.06, zM - 0.02, 0.002, kSteel);
      // the sign: lit, a small target between two sets of bars
      box('marquee', 'screen', x0, x1, yf + 0.06, yb, zM - 0.004, H, N(0.012, 0), kAcc.map((v) => v * 0.8 + 0.03));
      if (hi) {
        const y = yf + 0.06, zc = (zM + H) / 2, f1 = art.front(y - 0.001);
        art.flat('marquee.bars', 'screen', lin(0xffe8a0), [-1, 1].flatMap((sg) => [0, 1, 2].map((i) => { const a = sg * 0.12, b = sg * (W / 2 - 0.04 - i * 0.045), c = zc - 0.055 + i * 0.045; return [Math.min(a, b), Math.max(a, b), c, c + 0.022]; })), f1);
        lathe('marquee.target', 'screen', [0, y + 0.002, zc], [0, -1, 0], [[0, 0.092], [0.006, 0.092]], 24, kPale);
        lathe('marquee.target.ring', 'screen', [0, y - 0.003, zc], [0, -1, 0], [[0, 0.066], [0.004, 0.066]], 20, lin(0xc8282a));
        lathe('marquee.target.mid', 'screen', [0, y - 0.006, zc], [0, -1, 0], [[0, 0.04], [0.004, 0.04]], 16, kPale);
        lathe('marquee.target.bull', 'screen', [0, y - 0.009, zc], [0, -1, 0], [[0, 0.016], [0.004, 0.016]], 12, lin(0xc8282a));
      }
      // the board in its round surround
      lathe('surround', 'plastic', [0, yF + 0.004, bz], [0, -1, 0], [[0, 0.262], [0.03, 0.262], [0.042, 0.246]], N(40, 12), kAcc.map((v) => v * 0.5));
      lathe('board', 'plastic', [0, yF - 0.034, bz], [0, -1, 0], [[0, 0.232], [0.012, 0.232]], N(40, 12), kDark);
      art.dartboard('face', 0, bz, 0.228, art.front(yF - 0.047), { hi, mat: 'plastic', light: 0xe8dcb8, a: 0xd82a2a, b: 0x2456c8 });
      // the score screen, two players' numbers
      const sx = W / 2 - 0.06;
      box('screen', 'screen', -sx, sx, yF - 0.008, yF + 0.004, 1.13, 1.42, 0, kInk, sharp);
      if (hi) {
        const f1 = art.front(yF - 0.009);
        art.flat('screen.rule', 'screen', kAcc, [[-0.003, 0.003, 1.15, 1.4], [-sx + 0.02, sx - 0.02, 1.2, 1.206]], f1);
        art.flat('screen.score', 'screen', lin(0xff5a3a), [...art.figures(String(100 + Math.floor(R() * 200)), -sx / 2, 1.25, 0.11), ...art.figures('301', sx / 2, 1.25, 0.11)], f1);
        art.flat('screen.round', 'screen', lin(0xffd050), [-1, 1].flatMap((sg) => [0, 1, 2].map((i) => [sg * sx / 2 - 0.06 + i * 0.045, sg * sx / 2 - 0.03 + i * 0.045, 1.155, 1.18])), f1);
      }
      // the sloped panel and its lit buttons
      T.prism('panel', 'plastic', [[yf, 0.93], [yF + 0.004, 0.88], [yF + 0.004, 1.09], [yf, 1.0]], x0 + 0.03, x1 - 0.03, N(0.006, 0), kDark, { axis: 'x' });
      if (hi) {
        const nP = unit([0, -0.09, 0.104]);
        for (let i = 0; i < 6; i++) lathe('panel.button.' + i, 'bulb', add([x0 + 0.13 + (i * (W - 0.26)) / 5, yf + 0.052, 1.045], scl(nP, -0.004)), nP, [[0, 0.017], [0.012, 0.017], [0.016, 0.013]], 12, i === 0 || i === 5 ? lin(0xff4a3a) : lin(0xffd860));
      }
      // the coin door: a steel frame, two lit slots, a lock, the cash door under it
      box('door', 'stainless', -0.15, 0.15, yF - 0.012, yF + 0.004, 0.42, 0.72, N(0.004, 0), lin(0x5a5e64));
      if (hi) {
        for (const [x, j] of [[-0.07, 0], [0.07, 1]]) {
          box('door.slot.' + j, 'bulb', x - 0.028, x + 0.028, yF - 0.02, yF - 0.01, 0.58, 0.67, 0.003, lin(0xff4a2a));
          box('door.return.' + j, 'plastic', x - 0.028, x + 0.028, yF - 0.018, yF - 0.01, 0.46, 0.53, 0.003, kBlack);
        }
        lathe('door.lock', 'chrome', [0, yF - 0.01, 0.62], [0, -1, 0], [[0, 0.012], [0.008, 0.012]], 12, kSteel);
        box('door.cash', 'stainless', -0.15, 0.15, yF - 0.01, yF + 0.004, 0.12, 0.38, 0.004, lin(0x4a4e54));
      }
      return { probes, mount: 'floor', clearance: { front: 2.4, back: 0, side: 0 } };
    }
    switch (s.kind) {
      case 'pool': {
        // the slate bed under its cloth, wood rails round it with felt cushions, pocket mouths on
        // the rails and pockets hanging under them, the apron and turned legs, a rack of balls
        const rw = 0.1, cw = 0.04, zb = H - 0.035, ix = x1 - rw, iy = yb - rw;
        box('bed', 'felt', -(ix - 0.02), ix - 0.02, -(iy - 0.02), iy - 0.02, H - 0.08, zb, N(0.002, 0), kF);
        box('rail.0', 'oak', x0, x1, yf, yf + rw, H - 0.12, H, N(0.01, 0), kW);
        box('rail.1', 'oak', x0, x1, yb - rw, yb, H - 0.12, H, N(0.01, 0), kW);
        box('rail.2', 'oak', x0, x0 + rw, yf + rw - 0.004, yb - rw + 0.004, H - 0.12, H - 0.001, N(0.01, 0), kW);
        box('rail.3', 'oak', x1 - rw, x1, yf + rw - 0.004, yb - rw + 0.004, H - 0.12, H - 0.001, N(0.01, 0), kW);
        box('cushion.0', 'felt', -ix + 0.004, ix - 0.004, -iy - 0.002, -iy + cw, zb - 0.004, H - 0.012, N(0.008, 0), kF);
        box('cushion.1', 'felt', -ix + 0.004, ix - 0.004, iy - cw, iy + 0.002, zb - 0.004, H - 0.012, N(0.008, 0), kF);
        box('cushion.2', 'felt', -ix - 0.002, -ix + cw, -iy + cw - 0.003, iy - cw + 0.003, zb - 0.0045, H - 0.0125, N(0.008, 0), kF);
        box('cushion.3', 'felt', ix - cw, ix + 0.002, -iy + cw - 0.003, iy - cw + 0.003, zb - 0.0045, H - 0.0125, N(0.008, 0), kF);
        // pockets: a mouth on the rail, a leather cup under it
        [[x0 + 0.06, yf + 0.06], [0, yf + 0.05], [x1 - 0.06, yf + 0.06], [x0 + 0.06, yb - 0.06], [0, yb - 0.05], [x1 - 0.06, yb - 0.06]].forEach(([x, y], i) => {
          lathe('pocket.' + i, 'rubber', [x, y, H - 0.003], [0, 0, 1], [[0, hi ? 0.046 : 0.05], [hi ? 0.0045 : 0.006, hi ? 0.046 : 0.05]], N(20, 6), lin(0x050505));
          if (hi) {
            // (the mouth: a leather collar round the drop)
            m.as('pocket.ring.' + i, 'leather', () => K.torus(m, [x, y, H + 0.0012], [0, 0, 1], 0.05, 0.0065, 24, 7, lin(0x2c1d14)), { joint: true });
          }
        });
        if (hi) for (let i = 1; i < 8; i++) if (i !== 4) for (const y of [yf + rw / 2, yb - rw / 2]) lathe('rail.sight.' + i + (y > 0 ? 'b' : 'f'), 'brass', [x0 + (W * i) / 8, y, H - 0.001], [0, 0, 1], [[0, 0.007], [0.003, 0.007]], 6, lin(0xe8e0c8));
        if (hi) {
          // (the spots on the cloth, a cue left lying along the near side, its chalk on the rail)
          for (const x of [-ix / 2, ix / 2]) lathe('spot', 'paper', [x, 0, zb - 0.003], [0, 0, 1], [[0, 0.009], [0.0036, 0.009]], 12, lin(0xe8e4d8));
          const a = [-ix * 0.72, -iy + cw + 0.075, zb + 0.0142], b = [a[0] + 1.42, a[1] + 0.13, zb + 0.0064], u = unit(sub(b, a)), L = 1.42, cue = (n, mat, z0, z1, r0, r1, k) => lathe('cue.' + n, mat, add(a, scl(u, z0)), u, [[0, r0], [z1 - z0, r1]], 12, k), rAt = (z) => 0.0142 - 0.0078 * (z / L);
          cue('bumper', 'rubber', -0.014, 0.0006, 0.0125, 0.0135, kBlack); cue('butt', 'gloss', 0, 0.17, rAt(0), rAt(0.17), lin([0x5a1f1a, 0x1c2a4a, 0x20382a][(s.colors.seed | 0) % 3])); cue('wrap', 'fabric', 0.1696, 0.44, rAt(0.17) + 0.0006, rAt(0.44) + 0.0006, lin(0xd8d4c8)); cue('fore', 'cherry', 0.4396, 0.7, rAt(0.44), rAt(0.7), kW); cue('joint', 'brass', 0.6996, 0.716, rAt(0.7) + 0.0005, rAt(0.716) + 0.0005, lin(0xc8a050)); cue('shaft', 'maple', 0.7156, 1.38, rAt(0.716), rAt(1.38), lin(0xe8cf9e)); cue('ferrule', 'plastic', 1.3796, 1.404, rAt(1.38), rAt(1.404), lin(0xf0ede4)); cue('tip', 'leather', 1.4036, 1.415, rAt(1.404), 0.005, lin(0x3a6a9a));
          for (const [x, y] of [[x0 + W * 0.31, yf + rw * 0.42], [x1 - W * 0.19, yb - rw * 0.45]]) { box('chalk', 'paper', x - 0.011, x + 0.011, y - 0.011, y + 0.011, H - 0.0006, H + 0.019, 0.002, lin(0x2a5a94)); lathe('chalk.top', 'paper', [x, y, H + 0.016], [0, 0, 1], [[0, 0.0085], [0.004, 0.0085]], 12, lin(0x6aa0d4)); }
        }
        const look = s.look || 'turned', kA = kW.map((v) => v * 0.85);
        if (look === 'coinop') {
          // the tavern's coin table: a deep square body on four heavy square legs, steel corners, the
          // coin slides and the ball window in its near side
          box('apron', 'oak', x0 + 0.05, x1 - 0.05, yf + 0.05, yb - 0.05, H - 0.44, H - 0.116, N(0.01, 0), kA);
          for (const [x, y, j] of T.corners(x0 + 0.17, x1 - 0.17, yf + 0.17, yb - 0.17)) { box('leg.' + j, 'oak', x - 0.075, x + 0.075, y - 0.075, y + 0.075, 0.03, H - 0.436, N(0.01, 0), kA); lathe('leg.' + j + '.foot', 'iron', [x, y, 0], [0, 0, 1], [[0, 0.045], [0.034, 0.04]], N(14, 6), kDark); }
          if (hi) {
            for (const [x, y, j] of T.corners(x0 + 0.05, x1 - 0.05, yf + 0.05, yb - 0.05)) box('corner.' + j, 'stainless', x - (x > 0 ? 0.018 : 0.006), x + (x > 0 ? 0.006 : 0.018), y - (y > 0 ? 0.018 : 0.006), y + (y > 0 ? 0.006 : 0.018), H - 0.4, H - 0.13, 0.003, kSteel, { as: { joint: true } });
            const y = yf + 0.05;
            box('coin', 'stainless', -0.62, -0.32, y - 0.012, y + 0.004, H - 0.4, H - 0.2, 0.003, kSteel);
            for (let i = 0; i < 4; i++) box('coin.slot.' + i, 'chrome', -0.58 + i * 0.06, -0.55 + i * 0.06, y - 0.05, y - 0.01, H - 0.33, H - 0.27, 0.003, kSteel);
            box('window', 'glass', 0.1, 0.62, y - 0.006, y + 0.002, H - 0.36, H - 0.26, 0, lin(0x2a3034), sharp);
            for (let i = 0; i < 7; i++) lathe('window.ball.' + i, 'gloss', [0.15 + i * 0.068, y - 0.004, H - 0.31], [0, -1, 0], [[0, 0.028], [0.008, 0.024], [0.014, 0.012]], 12, lin([0xf0c83a, 0x2a4ac8, 0xd82a2a, 0x6a2ab8, 0xf0782a, 0x2a8a4a, 0x8a2a1e][i]));
          }
        } else if (look === 'modern') {
          // the lounge's: a slim dark steel body on two broad flat legs, a steel bar between them
          box('apron', 'powder', x0 + 0.075, x1 - 0.075, yf + 0.075, yb - 0.075, H - 0.22, H - 0.116, N(0.006, 0), kDark);
          for (const [x, j] of [[x0 + 0.42, 0], [x1 - 0.42, 1]]) {
            box('leg.' + j, 'powder', x - 0.035, x + 0.035, yf + 0.16, yb - 0.16, 0.02, H - 0.216, N(0.004, 0), kDark);
            box('leg.' + j + '.foot', 'powder', x - 0.09, x + 0.09, yf + 0.13, yb - 0.13, 0, 0.024, N(0.004, 0), kDark);
          }
          box('stretcher', 'stainless', x0 + 0.45, x1 - 0.45, -0.03, 0.03, 0.2, 0.26, N(0.004, 0), kSteel);
        } else box('apron', 'oak', x0 + 0.06, x1 - 0.06, yf + 0.06, yb - 0.06, H - 0.3, H - 0.116, N(0.01, 0), kA);
        const nl = look !== 'turned' ? 0 : W > 2.5 ? 3 : 2;
        for (let i = 0; i < nl; i++) for (const [y, q] of [[yf + 0.22, 0], [yb - 0.22, 1]]) {
          const x = nl === 3 ? [x0 + 0.3, 0, x1 - 0.3][i] : [x0 + 0.3, x1 - 0.3][i];
          lathe('leg.' + i + '.' + q, 'oak', [x, y, 0], [0, 0, 1], [[0, 0.07], [0.06, 0.08], [0.12, 0.06], [0.3, 0.085], [0.42, 0.065], [H - 0.296, 0.07]], N(16, 6), kW);
        }
        // balls: a racked triangle at the foot, the cue ball at the head
        const BC = [0xf0c83a, 0x2a4ac8, 0xd82a2a, 0x6a2ab8, 0xf0782a, 0x2a8a4a, 0x8a2a1e, 0x1a1a1a], r = 0.028;
        if (hi) {
          let n = 0;
          for (let row = 0; row < 5; row++) for (let j = 0; j <= row; j++) {
            const bx = x1 * 0.5 + row * r * 1.75, by = (j - row / 2) * r * 2.02;
            lathe('ball.' + n, 'gloss', [bx, by, zb - 0.001], [0, 0, 1], ballProf(r), 10, lin(BC[n % 8]));
            n++;
          }
          lathe('ball.cue', 'gloss', [x0 * 0.5, 0, zb - 0.001], [0, 0, 1], ballProf(r), 10, lin(0xf4f2ea));
        }
        return { probes, surfaces: [], mount: 'floor', clearance: { front: 1.4, back: 1.4, side: 1.4 } };
      }
      case 'shuffleboard': {
        // a long cabinet on legs, the playfield between two gutters and side rails, scoring lines
        // at each end, the pucks resting at one end
        const gw = 0.07, rw = 0.04, zb = H - 0.05, kBed = lin(0xe0c08a);
        box('cabinet', 'oak', x0 + 0.04, x1 - 0.04, yf + 0.03, yb - 0.03, H - 0.3, H - 0.1, N(0.01, 0), kW);
        const nl = Math.max(3, Math.round(W / 1.4));
        for (let i = 0; i < nl; i++) for (const [y, q] of [[yf + 0.08, 0], [yb - 0.08, 1]]) { const x = x0 + 0.2 + ((W - 0.4) * i) / (nl - 1); box('leg.' + i + '.' + q, 'oak', x - 0.04, x + 0.04, y - 0.04, y + 0.04, 0, H - 0.296, N(0.008, 0), kW); }
        box('bed', 'maple', x0 + 0.06, x1 - 0.06, yf + rw + gw - 0.004, yb - rw - gw + 0.004, H - 0.1 - 0.004, zb, N(0.004, 0), kBed);
        for (const [a, b, j] of [[yf + rw - 0.004, yf + rw + gw, 0], [yb - rw - gw, yb - rw + 0.004, 1]]) box('gutter.' + j, 'powder', x0 + 0.03, x1 - 0.03, a, b, H - 0.1 - 0.002, H - 0.09, 0, kDark, sharp);
        for (const [a, b, j] of [[yf, yf + rw, 0], [yb - rw, yb, 1]]) box('rail.' + j, 'oak', x0, x1, a, b, H - 0.1 - 0.004, H, N(0.008, 0), kW);
        for (const [a, b, j] of [[x0, x0 + 0.06, 2], [x1 - 0.06, x1, 3]]) box('rail.' + j, 'oak', a, b, yf + rw - 0.004, yb - rw + 0.004, H - 0.1 - 0.004, H - 0.001, N(0.008, 0), kW);
        if (hi) for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) { const x = sx * (W / 2 - 0.25 - i * 0.15); box('line.' + (sx > 0 ? 'r' : 'l') + i, 'paper', x - 0.005, x + 0.005, yf + rw + gw + 0.01, yb - rw - gw - 0.01, zb - 0.002, zb + 0.002, 0, kBlack, sharp); if (i) F.wordsOn(m, 'line.words', 'paper', String(i === 1 ? 2 : 1), { o: [x + sx * 0.112, 0, zb], u: [0, sx, 0], v: [-sx, 0, 0], w: [0, 0, 1] }, 0.075, -0.002, 0.0018, kBlack); else F.wordsOn(m, 'line.words', 'paper', '3', { o: [x + sx * 0.14, 0, zb], u: [0, sx, 0], v: [-sx, 0, 0], w: [0, 0, 1] }, 0.09, -0.002, 0.0018, lin(0xb8242a)); }
        const PC = [lin(0xd82a2a), lin(0x2a4ac8)];
        for (let i = 0; i < N(8, 1); i++) lathe('puck.' + i, 'chrome', [x0 + 0.2 + (i % 4) * 0.08, i < 4 ? -0.07 : 0.07, zb - 0.002], [0, 0, 1], [[0, 0.025], [0.004, 0.028], [0.022, 0.028], [0.028, 0.02]], N(12, 6), PC[i < 4 ? 0 : 1]);
        return { probes, mount: 'floor', clearance: { front: 0.8, back: 0.8, side: 1.0 } };
      }
      case 'airhockey': {
        // a body on four legs, the white rink inside its rails, a goal slot at each end, two mallets
        // and the puck
        const rw = 0.07, zr = H - 0.03;
        box('body', 'plastic', x0 + 0.02, x1 - 0.02, yf + 0.02, yb - 0.02, H - 0.3, zr, N(0.012, 0), kG.map((v) => v * 0.6));
        for (const [x, y, j] of [[x0 + 0.15, yf + 0.15, 0], [x1 - 0.15, yf + 0.15, 1], [x1 - 0.15, yb - 0.15, 2], [x0 + 0.15, yb - 0.15, 3]]) box('leg.' + j, 'powder', x - 0.05, x + 0.05, y - 0.05, y + 0.05, 0, H - 0.296, N(0.008, 0), kDark);
        box('rink', 'gloss', x0 + rw - 0.004, x1 - rw + 0.004, yf + rw - 0.004, yb - rw + 0.004, zr - 0.006, zr + 0.002, N(0.002, 0), lin(0xf4f4f0));
        box('rail.0', 'plastic', x0, x1, yf, yf + rw, zr - 0.01, H, N(0.01, 0), kDark);
        box('rail.1', 'plastic', x0, x1, yb - rw, yb, zr - 0.01, H, N(0.01, 0), kDark);
        for (const [a, b, j] of [[x0, x0 + rw, 2], [x1 - rw, x1, 3]]) box('rail.' + j, 'plastic', a, b, yf + rw - 0.004, yb - rw + 0.004, zr - 0.01, H - 0.001, N(0.01, 0), kDark);
        for (const [a, b, j] of [[x0 - 0.004, x0 + 0.03, 0], [x1 - 0.03, x1 + 0.004, 1]]) box('goal.' + j, 'plastic', a, b, -0.12, 0.12, zr - 0.06, zr - 0.015, 0, kBlack, sharp);
        for (const [x, j] of [[x0 + 0.3, 0], [x1 - 0.3, 1]]) lathe('mallet.' + j, 'plastic', [x, 0, zr + 0.001], [0, 0, 1], [[0, 0.045], [0.02, 0.045], [0.03, 0.02], [0.07, 0.018], [0.08, 0.008]], N(14, 6), j ? lin(0xd82a2a) : lin(0x2a4ac8));
        if (hi) {
          lathe('puck', 'plastic', [0.1, -0.1, zr + 0.001], [0, 0, 1], [[0, 0.03], [0.006, 0.03]], 16, lin(0xf0c83a));
          // the rink's painted lines and circles, its air holes, stripes and a name down both sides
          const kR = lin(0xd83a3a), kBl = lin(0x2a5ad0), fz = zr - 0.0012, ft = zr + 0.0034, ya = yf + rw + 0.006, yz = yb - rw - 0.006, lineX = (x, w, k) => box('line', 'gloss', x - w, x + w, ya, yz, fz, ft, 0, k, sharp), ring = (x, r, k) => lathe('line.ring', 'gloss', [x, 0, fz + 0.0006], [0, 0, 1], [[0, r - 0.01], [0, r], [0.0046, r], [0.0046, r - 0.01], [0, r - 0.01]], 36, k, { caps: [false, false] });
          lineX(0, 0.008, kR); for (const d of [-1, 1]) { lineX(d * W * 0.2, 0.006, kBl); ring(d * (W / 2 - rw - 0.2), 0.13, d < 0 ? kBl : kR); } ring(0, 0.17, kR);
          for (let i = 0; i < 13; i++) for (let j = 0; j < 6; j++) { const x = (i - 6) * ((W - 0.3) / 13) + 0.045, y = (j - 2.5) * ((D - 0.3) / 6); lathe('rink.hole', 'plastic', [x, y, zr - 0.0016], [0, 0, 1], [[0, 0.0032], [0.0044, 0.0032]], 5, lin(0x9aa2a8)); }
          for (const [y, sg] of [[yf + 0.02, -1], [yb - 0.02, 1]]) { const p = sg < 0 ? [y - 0.003, y + 0.001] : [y - 0.001, y + 0.003]; for (const [z, k] of [[H - 0.27, kG], [H - 0.115, kG]]) box('body.stripe', 'plastic', x0 + 0.05, x1 - 0.05, p[0], p[1], z, z + 0.018, 0, k, sharp); F.words(m, 'body.words', 'plastic', ['GLACIER', 'FACE OFF', 'COLD SNAP', 'SLAP SHOT'][((s.colors.seed | 0) >>> 0) % 4], 0, H - 0.225, 0.085, p[0], p[1], lin(0xf8f6ee), { back: sg > 0 }); }
        }
        return { probes, mount: 'floor', clearance: { front: 0.9, back: 0.9, side: 1.0 } };
      }
      case 'darts': {
        // a wall cabinet with its doors swung open flat to the sides, the board inside: rings of
        // black, red and green, the cream field and the bull
        const cw = Math.min(W, H) * 0.92 - 0.04, cx0 = -cw / 2, cx1 = cw / 2, kC = kW, br = cw / 2 - 0.05, bz = H / 2;
        box('cabinet', 'oak', cx0, cx1, yb - 0.09, yb, (H - cw) / 2, (H + cw) / 2, N(0.006, 0), kC, { as: { wall: true } });
        // the doors hang open on hinges at the cabinet's sides, lying flat against the wall
        for (const [a, b, j] of [[cx0 - cw / 2, cx0 + 0.002, 0], [cx1 - 0.002, cx1 + cw / 2, 1]]) box('door.' + j, 'oak', a, b, yb - 0.022, yb, (H - cw) / 2, (H + cw) / 2, N(0.004, 0), kC.map((v) => v * 0.9), { as: { wall: true } });
        if (hi) for (const [a, b, j] of [[cx0 - cw / 2 + 0.04, cx0 - 0.04, 0], [cx1 + 0.04, cx1 + cw / 2 - 0.04, 1]]) box('door.' + j + '.board', 'paper', a, b, yb - 0.026, yb - 0.021, (H - cw) / 2 + 0.06, (H + cw) / 2 - 0.06, 0, lin(0x1a1a1a), sharp);
        const by = yb - 0.09;
        lathe('board', 'felt', [0, by + 0.002, bz], [0, -1, 0], [[0, br], [0.035, br]], N(32, 10), kBlack);
        if (hi) [[0.98, 0.9, 0xc82a2a], [0.9, 0.6, 0xe8dcb8], [0.6, 0.54, 0x2a8a3a], [0.54, 0.1, 0xe8dcb8], [0.1, 0.04, 0x2a8a3a], [0.04, 0, 0xc82a2a]].forEach(([a, b, c], i) => lathe('board.ring.' + i, 'felt', [0, by - 0.032, bz], [0, -1, 0], b > 0 ? [[0, br * a - 0.0006], [0.004, br * a - 0.0006], [0.004, br * b + 0.0006], [0, br * b + 0.0006], [0, br * a - 0.0006]] : [[0, br * a - 0.0006], [0.004, br * a - 0.0006]], 32, lin(c), b > 0 ? { caps: [false, false] } : {}));
        return { wall: true, mount: 'wall', probes, clearance: { front: 2.4, back: 0, side: 0 } };
      }
      default: {
        // the electronic dart machine: a tall cabinet, the board in its surround at 1.73 m to the
        // bull, a screen under it, a coin panel, a lit marquee and a catch ring
        box('body', 'plastic', x0, x1, yf + 0.1, yb, 0, H - 0.25, N(0.012, 0), kDark);
        box('marquee', 'screen', x0, x1, yf + 0.08, yb, H - 0.254, H, N(0.012, 0), kG);
        box('panel', 'plastic', x0 + 0.04, x1 - 0.04, yf, yf + 0.104, 0.95, 1.05, N(0.01, 0), kG.map((v) => v * 0.5));
        lathe('board', 'plastic', [0, yf + 0.1, 1.73], [0, -1, 0], [[0, 0.26], [0.04, 0.25], [0.05, 0.19]], N(28, 10), kG);
        if (hi) lathe('board.face', 'plastic', [0, yf + 0.052, 1.73], [0, -1, 0], [[0, 0.17], [0.004, 0.17]], 24, lin(0xe8dcb8));
        box('screen', 'screen', x0 + 0.12, x1 - 0.12, yf + 0.094, yf + 0.102, 1.12, 1.36, 0, kScreen, sharp);
        return { probes, mount: 'floor', clearance: { front: 2.4, back: 0, side: 0 } };
      }
    }
  }

  // ---- pachinko ----------------------------------------------------------------------------------
  const PK = {
    island: { w: [1.6, 3.2], d: [0.45, 0.5], h: [1.95, 2.1] },
    machine: { w: [0.54, 0.56], d: [0.45, 0.5], h: [1.95, 2.1] },
    endcap: { w: [0.85, 1.0], d: [0.2, 0.26], h: [1.95, 2.1] },
    ballbox: { w: [0.36, 0.4], d: [0.26, 0.3], h: [0.3, 1.2] },
    chair: { w: [0.42, 0.46], d: [0.46, 0.52], h: [0.85, 0.95] },
    prize: { w: [1.6, 3.0], d: [0.6, 0.7], h: [0.95, 1.0] },
  };
  F.family({
    id: 'pachinko', name: 'Pachinko', kind: 'game',
    budget: (s) => ({ l0: { island: 3400 + Math.round(s.w * 4000), machine: 4600, endcap: 7000, ballbox: 10000, chair: 2400, prize: 22000 }[s.kind], l1: { island: 312 + Math.round(s.w * 120), machine: 300, endcap: 200, ballbox: 200, chair: 300, prize: 400 }[s.kind] }),
    slots: { kind: Object.keys(PK) },
    dims: { w: (s) => PK[s.kind].w, d: (s) => PK[s.kind].d, h: (s) => PK[s.kind].h },
    rules: () => [],
    styles: { parlor: { kind: ['island', 'endcap', 'ballbox', 'chair', 'prize'] }, corner: { kind: ['machine', 'chair'] } },
    palette(s, r) { return { glow: pick(GLOW, r), glow2: pick(GLOW, r), body: pick([0xd8d4cc, 0x2a2c30, 0x8a1e2a, 0x1e3a6a], r), seed: Math.floor(r() * 1e9) }; },
    details(s) {
      return ({
        island: ['counter', 'machine.0', 'machine.0.glass', 'machine.0.field', 'machine.0.tray', 'lamp', 'band'],
        machine: ['counter', 'machine.0', 'machine.0.glass', 'machine.0.field', 'machine.0.tray', 'lamp', 'band'],
        endcap: ['panel', 'sign', 'base'],
        ballbox: ['crate', 'balls'],
        chair: ['base', 'post', 'seat', 'back'],
        prize: ['counter', 'case', 'goods'],
      })[s.kind];
    },
    build: (s, lod, m) => buildPachinko(s, lod, m),
  });

  function buildPachinko(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod, tslab } = T, R = F.rng((s.colors.seed | 0) + 9);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kG = lin(s.colors.glow), kG2 = lin(s.colors.glow2), kB = lin(s.colors.body), kBall = lin(0xe0e2e6);
    const probes = [{ name: 'height', size: 'h', value: H, range: PK[s.kind].h }];
    switch (s.kind) {
      case 'island': case 'machine': {
        // the counter with its ball shelf, a bay of machines on the island face above, the data
        // lamp over each machine, a lit band along the top
        const zc = 0.82, zm1 = zc + 0.84, bw = 0.54, n = Math.max(1, Math.floor((W + 0.01) / bw)), mw = W / n, fr = yf + 0.12;
        box('counter', 'plastic', x0, x1, yf + 0.04, yb, 0, zc, N(0.008, 0), kB.map((v) => v * 0.7));
        box('counter.shelf', 'stainless', x0, x1, yf, yf + 0.055, zc - 0.05, zc, N(0.006, 0), lin(0xc8ccd0));
        box('band', 'plastic', x0, x1, fr, yb, zc - 0.004, H - 0.12, N(0.008, 0), kB);
        if (hi) { const y = yf + 0.04; box('counter.kick', 'stainless', x0 + 0.01, x1 - 0.01, y - 0.004, y + 0.0005, 0.004, 0.11, 0, lin(0xa8acb0), sharp); for (let i = 0; i < n; i++) F.rim((a, b, e, f) => box('counter.rim', 'plastic', a, b, y - 0.004, y + 0.0005, e, f, 0, kB.map((v) => v * 1.5 + 0.01), sharp), x0 + i * mw + 0.03, x0 + (i + 1) * mw - 0.03, 0.16, zc - 0.09, 0.014); }
        box('band.top', 'screen', x0, x1, fr - 0.03, yb, H - 0.124, H, N(0.01, 0), kG2); const g0 = (s.colors.seed | 0) >>> 0; for (let i = 0, q = Math.max(1, Math.round(W / 0.6)); i < q; i++) F.screens.put(m, 'band.top', 'sign', [9, 11, 9, 5][(i + g0) % 4], x0 + 0.015 + ((W - 0.03) * i) / q, x0 + 0.015 + ((W - 0.03) * (i + 1)) / q, H - 0.112, H - 0.012, fr - 0.03, -1, { fit: true });
        for (let i = 0; i < n; i++) {
          const a = x0 + i * mw + 0.01, b = a + mw - 0.02, cx = (a + b) / 2, id = 'machine.' + i;
          box(id, 'plastic', a, b, fr - 0.06, fr + 0.004, zc + 0.02, zm1, N(0.008, 0), lin(0xe8e6e0));
          const gz = zc + 0.46, gr = Math.min(0.22, (b - a) / 2 - 0.04);
          lathe(id + '.field', 'screen', [cx, fr - 0.06, gz], [0, -1, 0], [[0, gr + 0.02], [0.004, gr + 0.02]], N(28, 8), kG); { const gi = g0 % 10 + (i % 3 === 2 ? 3 : 0), q = gr + 0.024; F.screens.put(m, id + '.field', 'pin', gi, cx - q, cx + q, gz - q, gz + q, fr - 0.0632, -1, {}); F.screens.put(m, id, 'sign', [9, 4, 7, 5][gi % 4], a + 0.03, b - 0.03, gz + q + 0.006, zm1 - 0.02, fr - 0.06, -1, { fit: true }); }
          lathe(id + '.glass', 'glass', [cx, fr - 0.064, gz], [0, -1, 0], [[0, gr + 0.025], [0.012, gr], [0.02, gr * 0.85]], N(28, 8), kGlass, { as: { solid: false } });
          // the trays: upper and lower, and the firing handle at the lower right
          box(id + '.tray', 'plastic', a + 0.02, b - 0.02, fr - 0.16, fr - 0.055, zc + 0.17, zc + 0.23, N(0.012, 0), lin(0xc8ccd0));
          if (hi) {
            box(id + '.tray.low', 'plastic', a + 0.06, b - 0.12, fr - 0.13, fr - 0.055, zc + 0.05, zc + 0.11, 0.01, lin(0xb8bcc0));
            lathe(id + '.handle', 'plastic', [b - 0.07, fr - 0.06, zc + 0.08], [0, -1, 0], [[0, 0.035], [0.05, 0.03], [0.06, 0.02]], 12, kDark);
          }
          box('lamp.' + i, 'screen', cx - 0.08, cx + 0.08, fr - 0.05, fr + 0.004, zm1 + 0.03, zm1 + 0.15, N(0.008, 0), i % 2 ? kG : kG2);
        }
        return { probes, mount: 'floor', clearance: { front: 0.8, back: 0, side: 0 } };
      }
      case 'endcap': {
        box('base', 'plastic', x0, x1, yf + 0.02, yb, 0, 0.82, N(0.01, 0), kB.map((v) => v * 0.7));
        box('panel', 'plastic', x0 + 0.02, x1 - 0.02, yf + 0.04, yb, 0.816, H, N(0.01, 0), kB);
        box('sign', 'screen', x0 + 0.08, x1 - 0.08, yf + 0.03, yf + 0.044, 1.0, H - 0.12, N(0.006, 0), kG);
        if (hi) { // (a picture lit from behind in a chrome frame, the game's name over it; the skirt with its kick and its stripe)
          const g = (s.colors.seed | 0) >>> 0, yp = yf + 0.03, yb0 = yf + 0.02, c = (v) => v; F.screens.put(m, 'sign', 'tall', (g % 5) * 2, x0 + 0.09, 0, 1.01, H - 0.24, yp, -1, {}); F.screens.put(m, 'sign', 'tall', (g % 5) * 2 + 1, 0, x1 - 0.09, 1.01, H - 0.24, yp, -1, {}); void c;
          F.rim((a, b, e, f) => box('sign.frame', 'chrome', a, b, yf + 0.018, yf + 0.0415, e, f, 0, kSteel, sharp), x0 + 0.062, x1 - 0.062, 0.982, H - 0.102, 0.019); F.words(m, 'sign.text', 'gloss', 'PACHINKO', 0, H - 0.212, 0.075, yp - 0.0044, yp + 0.0004, lin(0xd8201e), { wide: W - 0.24 });
          box('base.kick', 'stainless', x0 + 0.01, x1 - 0.01, yb0 - 0.004, yb0 + 0.0005, 0.004, 0.11, 0, lin(0xa8acb0), sharp); for (let i = 0; i < 3; i++) box('base.stripe', 'gloss', x0 + 0.012, x1 - 0.012, yb0 - 0.0038, yb0 + 0.0005, 0.62 + i * 0.045, 0.645 + i * 0.045, 0, [kG, kG2, kG][i], sharp); F.words(m, 'base.text', 'gloss', String(1 + (g % 12)), 0, 0.24, 0.26, yb0 - 0.0036, yb0 + 0.0004, kG);
        }
        return { probes, mount: 'floor', clearance: { front: 0.6, back: 0, side: 0 } };
      }
      case 'ballbox': {
        // crates stacked, the top one full of balls (a silver field under a few bumps)
        const ch = 0.15, n = Math.max(1, Math.floor(H / ch)), kC = kG.map((v) => v * 0.8);
        for (let i = 0; i < n; i++) box('crate.' + i, 'plastic', x0 + (i % 2) * 0.004, x1 - (i % 2) * 0.004, yf, yb, i * ch - (i ? 0.004 : 0), (i + 1) * ch, N(0.008, 0), kC);
        const zt = n * ch;
        box('balls', 'chrome', x0 + 0.02, x1 - 0.02, yf + 0.02, yb - 0.02, zt - 0.015, zt + 0.006, 0, kBall, sharp);
        if (hi) { // (balls packed across it; each crate's rim, its hand holes, its number)
          const r = 0.0105, nx = Math.floor((W - 0.05) / (r * 2.02)), ny = Math.floor((D - 0.05) / (r * 1.76)); m.as('balls', 'chrome', () => { for (let q = 0; q < ny; q++) for (let p = 0; p < nx - (q % 2); p++) { const u = x0 + 0.025 + r + (p + (q % 2) / 2) * ((W - 0.05 - 2 * r) / (nx - 1)), v = yf + 0.025 + r + q * ((D - 0.05 - 2 * r) / (ny - 1)); K.revolve(m, [u, v, zt + 0.0005 + 0.003 * R()], [0, 0, 1], [[0, r * 0.9], [r * 0.85, r * 0.86], [r * 1.6, r * 0.2]], 5, kBall); } }, { joint: true });
          for (const [a, b, e, f] of [[x0, x1, yf, yf + 0.0195], [x0, x1, yb - 0.0195, yb], [x0, x0 + 0.0195, yf + 0.019, yb - 0.019], [x1 - 0.0195, x1, yf + 0.019, yb - 0.019]]) box('crate.' + (n - 1), 'plastic', a, b, e, f, zt - 0.006, zt + 0.02, 0, kC, sharp);
          for (let i = 0; i < n; i++) { const z = i * ch, kD = kC.map((v) => v * 0.55); for (const [y, g] of [[yf, -1], [yb, 1]]) { const put = (nm, a, b, e, f, k) => box(nm, 'plastic', a, b, g < 0 ? y - 0.0036 : y - 0.0005, g < 0 ? y + 0.0005 : y + 0.0036, e, f, 0, k, sharp); put('crate.rib', x0 + 0.012, x1 - 0.012, z + 0.012, z + 0.022, kD); put('crate.rib', x0 + 0.012, x1 - 0.012, z + 0.122, z + 0.132, kD); put('crate.hole', -0.05, 0.05, z + 0.088, z + 0.11, lin(0x1a1a1c)); if (g < 0) { put('crate.tag', -0.045, 0.045, z + 0.035, z + 0.075, lin(0xf4f2ea)); F.words(m, 'crate.text', 'plastic', String(101 + ((s.colors.seed + i * 37) % 890)), 0, z + 0.042, 0.026, y - 0.0074, y - 0.0032, lin(0xb0261e)); } } }
        }
        probes[0] = { name: 'height', x: 0, y: 0, range: [0.14, 1.21] };
        return { probes, mount: 'floor', clearance: { front: 0, back: 0, side: 0 } };
      }
      case 'chair': {
        // a pedestal chair fixed to the floor: a disc base, a post, a round padded seat, a back
        const SH = 0.62, kSeat = kG.map((v) => v * 0.6);
        lathe('base', 'chrome', [0, 0, 0], [0, 0, 1], [[0, 0.2], [0.02, 0.2], [0.03, 0.08]], N(24, 8), kSteel);
        rod('post', 'chrome', [0, 0, 0.028], [0, 0, SH - 0.06], 0.035, kSteel, { n: N(12, 6) });
        lathe('seat', 'vinyl', [0, 0, SH - 0.065], [0, 0, 1], [[0, 0.17], [0.02, 0.2], [0.055, 0.2], [0.065, 0.17]], N(24, 8), kSeat);
        rod('back.post', 'chrome', [0, 0.19, SH - 0.02], [0, 0.205, SH + 0.075], 0.015, kSteel, { n: N(8, 4) });
        tslab('back', 'vinyl', -0.18, 0.18, [0, 0.2, SH + 0.06], [0, 0.23, H - 0.01], 0.06, kSeat);
        return { probes: [{ name: 'seat', x: 0, y: -0.05, range: [0.6, 0.64] }], seats: [{ p: [0, -0.04, SH], facing: [0, -1], h: SH }], mount: 'floor', clearance: { front: 0.4, back: 0, side: 0 } };
      }
      default: {
        // the prize counter: a counter with a glass case on top, prize boxes in it; a back shelf
        const zc = 0.82;
        box('counter', 'plastic', x0, x1, yf + 0.02, yb, 0, zc, N(0.01, 0), kB);
        box('case', 'glass.case', x0 + 0.03, x1 - 0.03, yf + 0.04, yb - 0.04, zc - 0.004, H, 0, kGlass, pane);
        const GC = [0xf0a8c8, 0xf0e05a, 0x8ad8f0, 0xd82a2a, 0x3a7ad8, 0xa8e88a];
        if (!hi) box('goods', 'carton', x0 + 0.06, x1 - 0.06, yf + 0.08, yb - 0.08, zc - 0.002, zc + 0.08, 0, lin(0xf0e05a));
        else {
          const nx = Math.max(3, Math.floor((W - 0.12) / 0.16));
          for (let i = 0; i < nx; i++) for (let j = 0; j < 2; j++) {
            // (a tin, a box with its picture, a soft toy, gold cards in a stand, cans)
            const cx = x0 + 0.06 + ((W - 0.12) * (i + 0.5)) / nx, cy = j ? 0.1 : -0.1, w = 0.05 + R() * 0.012, hm = H - zc - 0.025, h = Math.min(hm, 0.07 + R() * 0.05), nm = 'goods.' + i + '.' + j, k = lin(pick(GC, R)), z = zc - 0.002, q = (i * 2 + j * 3 + (s.colors.seed | 0)) % 5, k2 = lin(0xf6f2e8);
            if (q === 0) { lathe(nm, 'gloss', [cx, cy, z], [0, 0, 1], [[0, w], [h * 0.45, w], [h * 0.46, w * 1.05], [h * 0.62, w * 1.05]], 16, k); lathe(nm + '.lid', 'gloss', [cx, cy, z + h * 0.61], [0, 0, 1], [[0, w * 0.7], [0.0045, w * 0.66]], 14, k2); }
            else if (q === 1) { const e = 0.02; lathe(nm, 'fabric', [cx, cy, z], [0, 0, 1], [[0, 0.028], [0.02, 0.036], [0.045, 0.026], [0.05, 0.012]], 9, k); lathe(nm, 'fabric', [cx, cy, z + 0.044], [0, 0, 1], [[0, 0.018], [0.014, 0.03], [0.034, 0.028], [0.05, 0.01]], 9, k); for (const g of [-1, 1]) { lathe(nm, 'fabric', [cx + g * e, cy, z + 0.08], [g * 0.4, 0, 1], [[0, 0.01], [0.014, 0.011], [0.024, 0.004]], 7, k.map((v) => v * 0.8)); lathe(nm + '.eye', 'gloss', [cx + g * 0.0105, cy - 0.0255, z + 0.068], [0, -1, 0], [[0, 0.0042], [0.004, 0.003]], 6, kDark); } }
            else if (q === 2) for (let t = 0; t < 3; t++) { box(nm, 'gloss', cx - 0.036, cx + 0.036, cy + 0.03 - t * 0.03, cy + 0.036 - t * 0.03, z, z + 0.085 - t * 0.012, 0, lin(0xd8a838), sharp); box(nm + '.mark', 'gloss', cx - 0.022, cx + 0.022, cy + 0.0266 - t * 0.03, cy + 0.0304 - t * 0.03, z + 0.03, z + 0.058 - t * 0.006, 0, k, sharp); }
            else if (q === 3) for (const g of [-1, 1]) for (const v of [-0.032, 0.032]) { lathe(nm, 'gloss', [cx + g * 0.032, cy + v, z], [0, 0, 1], [[0, 0.025], [0.004, 0.028], [0.086, 0.028], [0.092, 0.023]], 10, v < 0 ? k : k.map((x) => x * 0.6)); lathe(nm + '.lid', 'chrome', [cx + g * 0.032, cy + v, z + 0.0915], [0, 0, 1], [[0, 0.021], [0.0036, 0.021]], 10, kSteel); }
            else { box(nm, 'paper', cx - w, cx + w, cy - 0.04, cy + 0.04, z, z + h, 0.003, k); box(nm + '.band', 'paper', cx - w + 0.003, cx + w - 0.003, cy - 0.0436, cy - 0.0395, z + 0.008, z + h * 0.32, 0, k2, sharp); F.motif(m, nm + '.pic', 'paper', { o: [cx, cy - 0.04, z + h * 0.66], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, (i + j) % 7, h * 0.24, k2, lin(0xd82a2a)); }
          }
          // (the front: a kick, panels between lit strips, what it is)
          const y = yf + 0.02, kP = kB.map((v) => v * 1.6 + 0.012), np = Math.max(2, Math.round(W / 0.7)); box('counter.kick', 'stainless', x0 + 0.012, x1 - 0.012, y - 0.004, y + 0.0005, 0.004, 0.11, 0, lin(0xa8acb0), sharp); for (let i = 0; i < np; i++) F.rim((a, b, e, f) => box('counter.rim', 'plastic', a, b, y - 0.004, y + 0.0005, e, f, 0, kP, sharp), x0 + 0.02 + (i * (W - 0.04)) / np + 0.012, x0 + 0.02 + ((i + 1) * (W - 0.04)) / np - 0.012, 0.15, 0.44, 0.014);
          box('counter.light', 'screen', x0 + 0.02, x1 - 0.02, y - 0.004, y + 0.0005, zc - 0.06, zc - 0.035, 0, kG, sharp); F.words(m, 'counter.text', 'gloss', ['PRIZES', 'PRIZE EXCHANGE', 'PRIZE COUNTER'][(s.colors.seed | 0) % 3], 0, 0.54, 0.13, y - 0.0044, y + 0.0004, kG2, { wide: W * 0.75 });

        }
        return { probes, surfaces: [], mount: 'floor', clearance: { front: 1.0, back: 0.8, side: 0 } };
      }
    }
  }

  // ---- casino ------------------------------------------------------------------------------------
  const CK = {
    slot: { w: [0.6, 0.66], d: [0.7, 0.8], h: [1.95, 2.1] },
    bank: { w: [1.8, 3.6], d: [0.7, 0.8], h: [2.3, 2.5] },
    blackjack: { w: [2.0, 2.3], d: [1.0, 1.1], h: [0.78, 0.8] },
    roulette: { w: [2.6, 3.0], d: [1.2, 1.35], h: [0.78, 0.8] },
    craps: { w: [3.0, 3.6], d: [1.4, 1.55], h: [0.85, 0.92] },
  };
  F.family({
    id: 'casino', name: 'Casino', kind: 'game',
    budget: (s) => ({ l0: { slot: 3000, bank: 1500 + Math.round(s.w * 4000), blackjack: 16000, roulette: 22000, craps: 20000 }[s.kind], l1: { slot: 260, bank: 200 + Math.round(s.w * 260), blackjack: 700, roulette: 700, craps: 700 }[s.kind] }),
    slots: { kind: Object.keys(CK), cabinet: ['classic', 'curve'] },
    dims: { w: (s) => CK[s.kind].w, d: (s) => CK[s.kind].d, h: (s) => CK[s.kind].h },
    rules: (s) => (s.cabinet === 'curve' && s.kind !== undefined && !['slot', 'bank'].includes(s.kind) ? ['a curved screen is on a slot cabinet'] : []),
    styles: { floor: { kind: ['slot', 'bank', 'blackjack', 'roulette', 'craps'], cabinet: ['classic', 'curve'] }, slots: { kind: ['slot', 'bank'], cabinet: ['curve', 'classic'] }, tables: { kind: ['blackjack', 'roulette', 'craps'], cabinet: ['classic'] } },
    palette(s, r) { return { felt: pick(FELT, r), glow: pick(GLOW, r), glow2: pick(GLOW, r), wood: F.STAIN[pick(['walnut', 'cherry', 'espresso'], r)], seed: Math.floor(r() * 1e9) }; },
    details(s) {
      return ({
        slot: ['base', 'cabinet', 'cabinet.screen', 'cabinet.deck', s.cabinet !== 'curve' && 'topper'],
        bank: ['base', 'cabinet.0', 'cabinet.0.screen', 'cabinet.0.deck', 'sign'],
        blackjack: ['pedestal', 'top', 'felt', 'rail', 'tray', 'chips', 'spot', 'words', 'card', 'shoe'],
        roulette: ['pedestal', 'top', 'felt', 'rail', 'wheel', 'wheel.cone', 'wheel.pocket', 'cell', 'number', 'line', 'chips'],
        craps: ['base', 'bed', 'wall', 'rail', 'line', 'words', 'dice', 'chips'],
      })[s.kind];
    },
    build: (s, lod, m) => buildCasino(s, lod, m),
  });

  function buildCasino(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod, tslab } = T, R = F.rng((s.colors.seed | 0) + 13);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kF = lin(s.colors.felt), kG = lin(s.colors.glow), kG2 = lin(s.colors.glow2), kW = lin(s.colors.wood), kRail = lin(0x2a1a14);
    const probes = [{ name: 'height', size: 'h', value: H, range: CK[s.kind].h }];
    // what lies on the felt of a gaming table: printed lines and words, chips, cards
    const CC = [0xd82a2a, 0x2a8a3a, 0x1a1a1a, 0x3a5ad8, 0x8a3ab0], kInk = lin(0xf2e6b8), kPaper = lin(0xf6f4ee), kRed = lin(0xc01c22), flat = (x, y, z, a = 0) => ({ o: [x, y, z], u: [Math.cos(a), Math.sin(a), 0], v: [-Math.sin(a), Math.cos(a), 0], w: [0, 0, 1] });
    const chipStack = (name, x, y, z, n, k) => { const h = 0.0036; for (let q = 0; q < 2; q++) { const n0 = q ? Math.ceil(n / 2) : 0, n1 = q ? n : Math.ceil(n / 2); if (n1 > n0) lathe(name, 'plastic', [x + (q ? 0.002 : 0), y, z + n0 * h - (q ? 0.0002 : 0.001)], [0, 0, 1], [[0, 0.0195], [(n1 - n0) * h, 0.0195]], 12, lin(k)); } lathe(name + '.face', 'plastic', [x + (n > 1 ? 0.002 : 0), y, z + n * h - 0.0032], [0, 0, 1], [[0, 0.012], [0.0044, 0.012]], 10, kPaper); };
    const card = (name, x, y, z, a, id, lift = 0) => { const c = Math.cos(a), n = Math.sin(a), red = id % 2 === 0, k = red ? kRed : lin(0x16161a); F.motif(m, name, 'paper', flat(x, y, z, a), [[[[-0.032, -0.044], [0.032, -0.044], [0.032, 0.044], [-0.032, 0.044]], 0]], 1, kPaper, kPaper, -0.002 + lift, 0.0018 + lift);
      const pip = id % 4 === 0 ? [[[[0, -1], [0.7, 0], [0, 1], [-0.7, 0]], 0]] : id % 4 === 1 ? [[[[-0.8, -0.35], [0.8, -0.35], [0, 1]], 0], [[[-0.25, -1], [0.25, -1], [0.1, -0.35], [-0.1, -0.35]], 0]] : id % 4 === 2 ? 0 : [[[[-0.85, -0.3], [-0.1, -0.3], [-0.1, 0.3], [-0.85, 0.3]], 0], [[[0.1, -0.3], [0.85, -0.3], [0.85, 0.3], [0.1, 0.3]], 0], [[[-0.1, -1], [0.1, -1], [0.1, 0.9], [-0.1, 0.9]], 0], [[[-0.4, 0.3], [-0.1, 0.3], [-0.1, 0.9], [-0.4, 0.9]], 0], [[[0.1, 0.3], [0.4, 0.3], [0.4, 0.9], [0.1, 0.9]], 0]];
      F.motif(m, name + '.pip', 'paper', flat(x + 0.004 * n, y - 0.004 * c, z, a), pip, 0.015, k, k, -0.001 + lift, 0.003 + lift); F.wordsOn(m, name + '.rank', 'paper', 'AK7Q9J58'[id % 8], flat(x - 0.021 * c - 0.022 * n, y - 0.021 * n + 0.022 * c, z, a), 0.018, -0.001 + lift, 0.003 + lift, k); };
    // an oblong of the layout: four printed lines, and its word
    const lay = (name, a, b, y0, y1, z, text, h, o = {}) => { F.rim((p, q, r, t) => box('line', 'paper', p, q, r, t, z - 0.002, z + 0.0016, 0, kInk, sharp), a, b, y0, y1, 0.006); if (text) { const hh = Math.min(h, (y1 - y0) * 0.6), hw = F.wordsWide(text, 1), H1 = Math.min(hh, (b - a - 0.04) / hw); F.wordsOn(m, name, 'paper', text, flat((a + b) / 2, (y0 + y1) / 2 - H1 / 2, z), H1, -0.002, 0.0018, o.k || kInk); } };
    // raised panels on a wooden box's four sides
    const panels = (name, a, b, y0, y1, z0, z1, n, k) => { const put = (yy, sg) => { for (let i = 0; i < n; i++) { const p = a + ((b - a) * i) / n + 0.04, q = a + ((b - a) * (i + 1)) / n - 0.04; F.rim((u, v, r, t) => box(name + '.trim', 'oak', u, v, sg < 0 ? yy - 0.012 : yy - 0.002, sg < 0 ? yy + 0.002 : yy + 0.012, r, t, 0, k, sharp), p, q, z0 + 0.04, z1 - 0.04, 0.022); } }; put(y0, -1); put(y1, 1);
      for (const [xx, sg] of [[a, -1], [b, 1]]) F.rim((u, v, r, t) => box(name + '.trim', 'oak', sg < 0 ? xx - 0.012 : xx - 0.002, sg < 0 ? xx + 0.002 : xx + 0.012, u, v, r, t, 0, k, sharp), y0 + 0.04, y1 - 0.04, z0 + 0.04, z1 - 0.04, 0.022); };
    // one slot cabinet from a to b on the base (top at zb): body, screens, button deck, a candle
    const g0 = (s.colors.seed | 0) >>> 0, game = (a) => (g0 + Math.round((a - x0) * 7.3)) % 16, art = (a, b, zb) => F.screens.put(m, 'base', 'side', (g0 >> 3) % 10, a + 0.02, b - 0.02, 0.07, zb - 0.03, yf + 0.12, -1, { fit: true }); // (its game, the panel under it)
    const slot = (id, a, b, zb, topZ, glowK) => {
      if (s.cabinet === 'curve') return curve(id, a, b, zb, topZ, glowK);
      const cx = (a + b) / 2;
      box(id, 'plastic', a, b, yf + 0.18, yb, zb - 0.004, topZ, N(0.01, 0), kDark);
      tslab(id + '.screen', 'screen', a + 0.06, b - 0.06, [0, yf + 0.178, zb + 0.32], [0, yf + 0.178, topZ - 0.1], 0.006, kScreen, { sharp: true }); F.screens.put(m, id + '.screen', 'reel', game(a), a + 0.066, b - 0.066, zb + 0.326, topZ - 0.106, yf + 0.172, -1, { fit: true }); art(a, b, zb);
      box(id + '.deck', 'plastic', a + 0.02, b - 0.02, yf + 0.02, yf + 0.19, zb + 0.12, zb + 0.22, N(0.01, 0), glowK.map((v) => v * 0.5));
      if (hi) for (let i = 0; i < 4; i++) lathe(id + '.button.' + i, 'plastic', [a + 0.12 + i * ((b - a - 0.24) / 3), yf + 0.08, zb + 0.218], [0, 0, 1], [[0, 0.016], [0.008, 0.016], [0.012, 0.012]], 10, i % 2 ? kG : kG2);
      if (hi) box(id + '.band', 'screen', a + 0.02, b - 0.02, yf + 0.168, yf + 0.18, topZ - 0.08, topZ - 0.02, 0, glowK, sharp);
      return cx;
    };
    // the curved cabinet: a tall portrait screen whose housing bows back in the middle (concave to
    // the player), on a button deck, a cabinet behind it and a light bar along its top
    function curve(id, a, b, zb, topZ, glowK) {
      const hw = (b - a) / 2 - 0.01, cx = (a + b) / 2, dep = 0.16, zd = zb + 0.12, zA = zd + 0.08, zB = topZ - 0.12, L = zB - zA, th = 0.5;
      const Rr = L / (2 * Math.sin(th)), sag = Rr * (1 - Math.cos(th)), ys = yf + 0.2, ysm = ys + sag, Cy = ysm - Rr, zm = (zA + zB) / 2, n = N(16, 6);
      const arc = Array.from({ length: n + 1 }, (_, i) => { const t = -th + (2 * th * i) / n; return [cx, Cy + Rr * Math.cos(t), zm + Rr * Math.sin(t)]; });
      // (straight ends, so the housing's end faces are level: its foot sits on the deck)
      const path = [[cx, ys, zd - 0.01], ...arc, [cx, ys, zB + 0.07]];
      box(id + '.deck', 'plastic', a + 0.01, b - 0.01, yf + 0.02, ys + dep + 0.02, zb - 0.004, zd, N(0.01, 0), glowK.map((v) => v * 0.5));
      if (hi) for (let i = 0; i < 4; i++) lathe(id + '.deck.button.' + i, 'plastic', [a + 0.1 + i * ((b - a - 0.2) / 3), yf + 0.08, zd - 0.002], [0, 0, 1], [[0, 0.016], [0.008, 0.016], [0.012, 0.012]], 10, i % 2 ? kG : kG2);
      m.as(id, 'plastic', () => K.sweepPath(m, path, [[-hw, 0], [hw, 0], [hw, dep], [-hw, dep]], kDark, [1, 0, 0], { smooth: false }), { joint: true });
      m.as(id + '.screen', 'screen', () => K.sweepPath(m, arc.slice(1, -1), [[-hw + 0.02, -0.005], [hw - 0.02, -0.005], [hw - 0.02, 0.002], [-hw + 0.02, 0.002]], kScreen, [1, 0, 0], { smooth: false }), { joint: true, sharp: true });
      { const hh = arc[n - 1][2] - zm - 0.004; F.screens.lay(m, id + '.screen', 'reel', game(a), [cx, ysm - 0.005, zm], [1, 0, 0], hw - 0.026, [0, 0, 1], hh, { fit: true, nx: N(14, 4), lift: 0.0016, bend: (_, q) => Rr - Math.sqrt(Rr * Rr - q * q * hh * hh) }); art(a, b, zb); }
      box(id + '.back', 'plastic', a + 0.02, b - 0.02, ysm + dep - 0.015, yb, zd - 0.004, zB + 0.07, N(0.01, 0), kDark);
      box(id + '.light', 'screen', a + 0.01, b - 0.01, ys - 0.004, yb, zB + 0.066, topZ, N(0.008, 0), glowK); if (topZ - zB - 0.066 > 0.04) F.screens.put(m, id + '.light', 'sign', [9, 15, 4, 7][game(a) % 4], a + 0.02, b - 0.02, zB + 0.072, topZ - 0.006, ys - 0.004, -1, { fit: true });
      return cx;
    }
    switch (s.kind) {
      case 'slot': {
        const zb = 0.72;
        box('base', 'plastic', x0, x1, yf + 0.12, yb, 0, zb, N(0.01, 0), kW);
        slot('cabinet', x0, x1, zb, s.cabinet === 'curve' ? H : H - 0.25, kG);
        if (s.cabinet === 'curve') return { probes, mount: 'floor', clearance: { front: 0.9, back: 0, side: 0 } };
        // the candle on top: a lit two-tier light on a short stem
        lathe('topper', 'screen', [0, 0.1, H - 0.254], [0, 0, 1], [[0, 0.03], [0.06, 0.03], [0.1, 0.05], [0.18, 0.05], [0.2, 0.04], [0.25, 0.02]], N(16, 6), kG2);
        return { probes, mount: 'floor', clearance: { front: 0.9, back: 0, side: 0 } };
      }
      case 'bank': {
        // slots side by side on one base, an arched sign over them on two posts
        const zb = 0.72, n = Math.max(3, Math.floor(W / 0.6)), sw = W / n, topZ = s.cabinet === 'curve' ? H - 0.24 : H - 0.55;
        box('base', 'plastic', x0, x1, yf + 0.12, yb, 0, zb, N(0.01, 0), kW);
        for (let i = 0; i < n; i++) slot('cabinet.' + i, x0 + i * sw + 0.005, x0 + (i + 1) * sw - 0.005, zb, topZ, i % 2 ? kG : kG2);
        for (const [x, j] of [[x0 + 0.05, 0], [x1 - 0.05, 1]]) box('sign.post.' + j, 'chrome', x - 0.03, x + 0.03, yb - 0.1, yb - 0.04, topZ - 0.004, H - 0.2, N(0.006, 0), kSteel);
        box('sign', 'screen', x0, x1, yb - 0.14, yb, H - 0.204, H, N(0.012, 0), kG2); for (let i = 0; i < n; i++) F.screens.put(m, 'sign.face', 'sign', [15, 4, 9, 7][(i + g0) % 4], x0 + 0.02 + ((W - 0.04) * i) / n, x0 + 0.02 + ((W - 0.04) * (i + 1)) / n, H - 0.19, H - 0.014, yb - 0.14, -1, { fit: true });
        return { probes, mount: 'floor', clearance: { front: 0.9, back: 0, side: 0 } };
      }
      case 'blackjack': case 'roulette': {
        // a table top: the straight dealer's edge at +y, the players' arc at -y (a half ellipse for
        // blackjack; a long rectangle with rounded ends for roulette), a padded rail round the arc,
        // felt inside; a pedestal under it
        const t = 0.05, zt = H - 0.004, bj = s.kind === 'blackjack', na = N(18, 8);
        let out;
        if (bj) { out = [[x1, yb]]; for (let i = 0; i <= na; i++) { const a = (Math.PI * i) / na; out.push([x1 * Math.cos(a) * 0.999 + (i === 0 || i === na ? 0 : 0), yb - (D) * Math.sin(a)]); } out.splice(1, 1); out.push([x0, yb]); out.pop(); out = out.reverse(); }
        else out = [[x0, yf], [x1, yf], [x1, yb], [x0, yb]];
        // (counter-clockwise for the slab)
        const area = out.reduce((acc, p, i) => acc + p[0] * out[(i + 1) % out.length][1] - out[(i + 1) % out.length][0] * p[1], 0);
        if (area < 0) out.reverse();
        m.as('top', 'oak', () => F.slab(m, { o: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, hi ? F.densify(out, 0.25) : out, zt - t, zt, 0, hi ? kW : kF, { nE: 1, nT: 1 }), { joint: true });
        // the felt: the outline pulled in toward its middle by the rail's width
        const cy = bj ? yb - D * 0.35 : 0, inset = (p, d) => { const v = [p[0], p[1] - cy], l = Math.hypot(v[0] / W, v[1] / D) || 1; return [p[0] - (d * v[0]) / (l * W), p[1] - (d * v[1]) / (l * D)]; };
        const inner = out.map((p) => inset(p, 0.1));
        if (hi) m.as('felt', 'felt', () => F.slab(m, { o: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, hi ? F.densify(inner, 0.25) : inner, zt - 0.004, zt + 0.004, 0, kF, { nE: 1, nT: 1 }), { joint: true, sharp: true });
        // the rail: a padded sweep round the players' side
        const rail = bj ? out.filter((p) => p[1] < yb - 0.001).map((p) => inset(p, 0.035)) : [[x0 + 0.035, yb - 0.035], [x0 + 0.035, yf + 0.035], [x1 - 0.035, yf + 0.035], [x1 - 0.035, yb - 0.035]];
        if (bj) rail.sort((p, q) => p[0] - q[0]);
        m.as('rail', 'leather', () => K.sweepPath(m, hi ? densPath(rail.map(([x, y]) => [x, y, zt + 0.02]), false) : rail.map(([x, y]) => [x, y, zt + 0.02]), hi ? K.circle(0.035, 10).map(([a, b]) => [a, b * 0.6]) : [[-0.035, -0.021], [0.035, -0.021], [0.035, 0.021], [-0.035, 0.021]], kRail, [0, 0, 1], { miter: !hi }), { joint: true });
        const kP = kW.map((v) => v * 0.7), kP2 = kW.map((v) => v * 0.85), zf = zt + 0.004;
        if (bj) {
          const a = yb - D * 0.6, b = yb - 0.15;
          box('pedestal', 'oak', -0.3, 0.3, a, b, 0.076, zt - t + 0.004, N(0.008, 0), kP);
          box('pedestal.foot', 'oak', -0.34, 0.34, a - 0.04, b + 0.04, 0, 0.09, N(0.014, 0), kP2);
          if (hi) { F.rim((p, q, u, v) => box('pedestal.cap', 'oak', p, q, u, v, zt - t - 0.045, zt - t + 0.003, 0, kP2, sharp), -0.33, 0.33, a - 0.03, b + 0.03, 0.033); panels('pedestal', -0.3, 0.3, a, b, 0.08, zt - t - 0.04, 1, kP2); }
        } else {
          // two turned drums joined by a stretcher, an apron under the top
          box('apron', 'oak', x0 + 0.12, x1 - 0.12, yf + 0.12, yb - 0.12, zt - t - 0.09, zt - t + 0.004, N(0.008, 0), kP2);
          for (const [x, j] of [[x0 + 0.55, 0], [x1 - 0.55, 1]]) lathe('pedestal.' + j, 'oak', [x, 0, 0], [0, 0, 1], hi ? [[0, 0.27], [0.05, 0.27], [0.07, 0.24], [0.11, 0.22], [0.14, 0.15], [0.3, 0.13], [0.44, 0.16], [0.54, 0.2], [0.58, 0.24], [zt - t - 0.086, 0.24]] : [[0, 0.27], [0.12, 0.2], [zt - t - 0.086, 0.2]], N(28, 8), kP);
          box('pedestal.bar', 'oak', x0 + N(0.68, 0.804), x1 - N(0.68, 0.804), -0.05, 0.05, 0.16, 0.26, N(0.01, 0), kP);
        }
        if (bj) {
          box('tray', 'plastic', -0.3, 0.3, yb - 0.17, yb - 0.04, zt - 0.003, zt + 0.03, N(0.006, 0), kDark);
          if (hi) {
            // the bank's chips lie on edge in rows, white ones among them
            for (let i = 0; i < 11; i++) { const cx = -0.255 + i * 0.051, L = 0.05 + R() * 0.055, k = lin(CC[Math.floor(i / 2.2) % 5]); lathe('chips.row', 'plastic', [cx, yb - 0.156, zt + 0.04], [0, 1, 0], [[0, 0.0195], [L * 0.6, 0.0195]], 12, k); lathe('chips.white', 'plastic', [cx, yb - 0.157 + L * 0.6, zt + 0.04], [0, 1, 0], [[0, 0.0201], [0.006, 0.0201]], 12, kPaper); lathe('chips.row', 'plastic', [cx, yb - 0.152 + L * 0.6, zt + 0.04], [0, 1, 0], [[0, 0.0195], [L * 0.4, 0.0195]], 12, k); }
            // the layout: the house's rule bent round the dealer, a betting ring at every seat, cards out
            const rr = Math.min(W / 2, D), o0 = flat(0, yb, zf), ring = (p, r) => lathe('spot', 'paper', [p[0], p[1], zf - 0.002], [0, 0, 1], [[0, r - 0.007], [0, r], [0.0036, r], [0.0036, r - 0.007], [0, r - 0.007]], 28, kInk, { caps: [false, false] });
            F.wordsOn(m, 'words', 'paper', 'BLACKJACK PAYS 3 TO 2', o0, 0.058, -0.002, 0.0018, kInk, { arc: { r: rr * 0.555 } });
            F.wordsOn(m, 'words', 'paper', g0 % 2 ? 'DEALER STANDS ON ALL 17S' : 'INSURANCE PAYS 2 TO 1', o0, 0.034, -0.002, 0.0018, kInk, { arc: { r: rr * 0.455 } });
            for (let i = 0; i < 7; i++) { const a = -1.2 + i * 0.4, at = (r) => [r * Math.sin(a), yb - r * Math.cos(a)], p = at(rr * 0.8); ring(p, 0.055);
              if (R() < 0.6) { chipStack('chips.' + i, p[0], p[1], zf, 2 + Math.floor(R() * 7), CC[Math.floor(R() * 5)]); const q = at(rr * 0.665), id = Math.floor(R() * 8), c = Math.cos(a), n = Math.sin(a); card('card.' + i, q[0] - 0.013 * c, q[1] - 0.013 * n, zf, a, id); card('card.' + i + '.b', q[0] + 0.016 * c + 0.012 * n, q[1] + 0.016 * n - 0.012 * c, zf, a, id + 3, 0.0034); } }
            card('card.deal', -0.04, yb - 0.27, zf, 0, g0 % 8); F.motif(m, 'card.down', 'paper', flat(0.04, yb - 0.27, zf), [[[[-0.032, -0.044], [0.032, -0.044], [0.032, 0.044], [-0.032, 0.044]], 0], [[[-0.024, -0.036], [0.024, -0.036], [0.024, 0.036], [-0.024, 0.036]], 1]], 1, kPaper, kRed, -0.002, 0.0018);
            // the shoe the cards come from, the rack the used ones go in
            m.as('shoe', 'plastic', () => F.slab(m, { o: [0.45, yb - 0.1, zf], u: [0, 1, 0], v: [0, 0, 1], w: [1, 0, 0] }, [[-0.13, -0.002], [0.08, -0.002], [0.08, 0.1], [0.02, 0.1], [-0.13, 0.03]], -0.05, 0.05, 0.004, kDark), { joint: true });
            F.motif(m, 'shoe.card', 'paper', flat(0.45, yb - 0.25, zf, 0), [[[[-0.032, -0.044], [0.032, -0.044], [0.032, 0.024], [-0.032, 0.024]], 0]], 1, kPaper, kPaper, -0.002, 0.0018);
            box('discard', 'plastic', -0.5, -0.4, yb - 0.17, yb - 0.05, zf - 0.002, zf + 0.012, 0.003, kRed); box('discard.cards', 'paper', -0.482, -0.418, yb - 0.155, yb - 0.067, zf + 0.011, zf + 0.034, 0, kPaper, sharp); box('discard.back', 'plastic', -0.5, -0.4, yb - 0.062, yb - 0.05, zf + 0.008, zf + 0.07, 0.003, kRed);
          } else box('shoe', 'plastic', 0.4, 0.5, yb - 0.08, yb - 0.02, zt - 0.002, zf + 0.098, 0, kDark);
        } else {
          // the wheel at the +x end: a bowl, its rotor and the turret
          const wx = x1 - 0.45, wr = 0.38;
          lathe('wheel', 'oak', [wx, 0, zt - 0.003], [0, 0, 1], [[0, wr], [0.12, wr], [0.13, wr - 0.04], [0.05, wr - 0.1]], N(32, 10), kW.map((v) => v * 0.6));
          lathe('wheel.cone', hi ? 'oak' : 'chrome', [wx, 0, zt + 0.044], [0, 0, 1], [[0, hi ? 0.2 : wr - 0.11], [0.03, 0.17], [0.05, 0.06], [0.12, 0.02]], N(28, 8), hi ? kW : lin(0xc8a24a));
          if (hi) {
            const kB = lin(0xc8a24a), n = 38, ps = (r, a) => [wx + r * Math.cos(a), r * Math.sin(a)], w = (Math.PI * 2) / n;
            for (let i = 0; i < n; i++) { const a = i * w, k = i % 19 === 0 ? lin(0x1c8a3c) : i % 2 ? kRed : kBlack; F.motif(m, 'wheel.pocket', 'plastic', flat(0, 0, zt + 0.047), [[[ps(0.19, a), ps(0.272, a), ps(0.272, a + w), ps(0.19, a + w)], 0]], 1, k, k, -0.001, 0.004); }
            for (let i = 0; i < n; i++) { const a = i * w; F.motif(m, 'wheel.fret', 'brass', flat(wx, 0, zt + 0.047, a), [[[[0.196, -0.0018], [0.268, -0.0018], [0.268, 0.0018], [0.196, 0.0018]], 0]], 1, kB, kB, 0, 0.011); }
            for (let i = 0; i < 8; i++) { const a = (i + 0.5) * Math.PI / 4, c = Math.cos(a), q = Math.sin(a); rod('wheel.stop', 'brass', [wx + 0.302 * c, 0.302 * q, zt + 0.077], [wx + 0.322 * c, 0.322 * q, zt + 0.103], 0.006, kB, { n: 6 }); }
            { const a = (0.5 + (g0 % n)) * w; lathe('wheel.ball', 'gloss', [wx + 0.235 * Math.cos(a), 0.235 * Math.sin(a), zt + 0.05], [0, 0, 1], ballProf(0.0085), 10, kPaper); }
            // the layout: noughts at the wheel, twelve rows of three, the columns, the dozens, the even bets
            const X1 = wx - wr - 0.07, X0 = x0 + 0.13, cw = (X1 - X0) / 14, Y = yf + 0.13, h1 = Math.min(0.12, (D - 0.52) / 6), yG = Y + h1 * 2, RED = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36], g = 0.0075;
            const cell = (a, b, c, d, k, t, h) => { box('cell', 'felt', a + g, b - g, c + g, d - g, zf - 0.002, zf + 0.0016, 0, k, sharp); if (t) { const H1 = Math.min(h, (b - a - 0.035) / F.wordsWide(t, 1)); F.wordsOn(m, 'number', 'paper', t, flat((a + b) / 2, (c + d) / 2 - H1 / 2, zf), H1, 0, 0.0036, kPaper); } };
            const kGr = lin(0x1c8a3c), XN = X1 - cw, XE = X0 + cw;
            cell(XN, X1, yG, yG + h1 * 1.5, kGr, '0', 0.06); cell(XN, X1, yG + h1 * 1.5, yG + h1 * 3, kGr, '00', 0.06);
            for (let c = 0; c < 12; c++) for (let r = 0; r < 3; r++) { const v = c * 3 + r + 1, b = XN - c * cw; cell(b - cw, b, yG + r * h1, yG + (r + 1) * h1, RED.includes(v) ? kRed : kBlack, String(v), 0.055); }
            const kD = kF.map((v) => v * 0.6), six = (XN - XE) / 6;
            for (let r = 0; r < 3; r++) cell(X0, XE, yG + r * h1, yG + (r + 1) * h1, kD, '2 TO 1', 0.05);
            for (let i = 0; i < 3; i++) cell(XN - (i + 1) * six * 2, XN - i * six * 2, Y + h1, yG, kD, ['1ST 12', '2ND 12', '3RD 12'][i], 0.05);
            for (let i = 0; i < 6; i++) cell(XN - (i + 1) * six, XN - i * six, Y, Y + h1, i === 2 ? kRed : i === 3 ? kBlack : kD, ['LOW', 'EVEN', 'RED', 'BLACK', 'ODD', 'HIGH'][i], 0.045);
            // (the printed lines in the gaps between them)
            const ln = (a, b, c, d) => box('line', 'paper', a, b, c, d, zf - 0.002, zf + 0.0018, 0, kInk, sharp), q = 0.0025;
            for (const y of [Y, Y + h1, yG, yG + h1 * 3]) ln(y < yG - 0.001 ? XE : X0, y < yG - 0.001 ? XN : X1, y - q, y + q);
            ln(X0 - q, X0 + q, yG + q, yG + h1 * 3 - q); ln(X1 - q, X1 + q, yG + q, yG + h1 * 3 - q); ln(XE - q, XE + q, Y + q, Y + h1 - q); ln(XN - q, XN + q, Y + q, Y + h1 - q);
            // chips out on the numbers, and the bank's stacks by the wheel at the dealer's side
            const used = {}; for (let i = 0; i < 9; i++) { const c = Math.floor(R() * 12), r = Math.floor(R() * 3), u = c + '.' + r; if (used[u]) continue; used[u] = 1; chipStack('chips.' + i, XN - (c + 0.8) * cw, yG + (r + 0.78) * h1, zf + 0.0036, 1 + Math.floor(R() * 5), CC[Math.floor(R() * 5)]); }
            const yS = yG + h1 * 3 + 0.05; for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) if (yS + j * 0.045 < yb - 0.1) chipStack('chips.bank', X1 - 0.05 - i * 0.046, yS + j * 0.045, zf, 8 + Math.floor(R() * 12), CC[Math.floor(i / 2) % 5]);
          }
          if (hi) for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; rod('wheel.turret.' + i, 'chrome', [wx, 0, zt + 0.16], [wx + Math.cos(a) * 0.08, Math.sin(a) * 0.08, zt + 0.15], 0.006, lin(0xc8a24a), { n: 6 }); }
        }
        return { probes: [{ name: 'height', x: 0, y: bj ? yb - 0.3 : 0, range: CK[s.kind].h }], surfaces: [], mount: 'floor', clearance: { front: 0.9, back: 0.9, side: 0 } };
      }
      default: {
        // craps: a tub on a base: walls, the felt bed sunk inside, the padded rail on top
        const zb = 0.72, wt = 0.12, kP2 = kW.map((v) => v * 0.85);
        box('base', 'oak', x0 + 0.15, x1 - 0.15, yf + 0.15, yb - 0.15, 0.076, zb - 0.1, N(0.012, 0), kW.map((v) => v * 0.7));
        box('base.foot', 'oak', x0 + 0.11, x1 - 0.11, yf + 0.11, yb - 0.11, 0, 0.09, N(0.014, 0), kP2);
        if (hi) panels('base', x0 + 0.15, x1 - 0.15, yf + 0.15, yb - 0.15, 0.08, zb - 0.1, 4, kP2);
        box('bed', 'felt', x0 + wt - 0.004, x1 - wt + 0.004, yf + wt - 0.004, yb - wt + 0.004, zb - 0.104, zb, 0, kF, sharp);
        box('wall.0', 'oak', x0, x1, yf, yf + wt, zb - 0.104, H - 0.04, N(0.01, 0), kW);
        box('wall.1', 'oak', x0, x1, yb - wt, yb, zb - 0.104, H - 0.04, N(0.01, 0), kW);
        box('wall.2', 'oak', x0, x0 + wt, yf + wt - 0.004, yb - wt + 0.004, zb - 0.104, H - 0.041, N(0.01, 0), kW);
        box('wall.3', 'oak', x1 - wt, x1, yf + wt - 0.004, yb - wt + 0.004, zb - 0.104, H - 0.041, N(0.01, 0), kW);
        const rp = [[x0 + wt / 2, yf + wt / 2], [x1 - wt / 2, yf + wt / 2], [x1 - wt / 2, yb - wt / 2], [x0 + wt / 2, yb - wt / 2]];
        m.as('rail', 'leather', () => K.sweepPath(m, hi ? densPath(rp.map(([x, y]) => [x, y, H - 0.02]), true) : rp.map(([x, y]) => [x, y, H - 0.02]), hi ? K.circle(0.055, 10).map(([a, b]) => [a * 0.45, b]) : [[-0.025, -0.055], [0.025, -0.055], [0.025, 0.055], [-0.025, 0.055]], kRail, [0, 0, 1], { closed: true, miter: true, smooth: false }), { joint: true });
        if (hi) {
          // the ribbed rubber round the inside the dice bounce off
          const kL = kF.map((v) => v * 0.55), xa = x0 + wt, xb = x1 - wt, ya = yf + wt, yc = yb - wt, z1 = H - 0.05, L = 0.012;
          box('wall.pad', 'rubber', xa - 0.002, xb + 0.002, ya - 0.002, ya + L, zb - 0.002, z1, 0, kL, sharp); box('wall.pad', 'rubber', xa - 0.002, xb + 0.002, yc - L, yc + 0.002, zb - 0.002, z1, 0, kL, sharp);
          box('wall.pad', 'rubber', xa - 0.002, xa + L, ya + L, yc - L, zb - 0.002, z1, 0, kL, sharp); box('wall.pad', 'rubber', xb - L, xb + 0.002, ya + L, yc - L, zb - 0.002, z1, 0, kL, sharp);
          const nx = Math.round((xb - xa) / 0.05), ny = Math.round((yc - ya) / 0.05), kL2 = kL.map((v) => v * 1.5);
          for (let i = 1; i < nx; i++) { const x = xa + ((xb - xa) * i) / nx; box('wall.rib', 'rubber', x - 0.008, x + 0.008, ya + L - 0.002, ya + L + 0.007, zb + 0.012, z1 - 0.008, 0, kL2, sharp); box('wall.rib', 'rubber', x - 0.008, x + 0.008, yc - L - 0.007, yc - L + 0.002, zb + 0.012, z1 - 0.008, 0, kL2, sharp); }
          for (let i = 1; i < ny; i++) { const y = ya + ((yc - ya) * i) / ny; box('wall.rib', 'rubber', xa + L - 0.002, xa + L + 0.007, y - 0.008, y + 0.008, zb + 0.012, z1 - 0.008, 0, kL2, sharp); box('wall.rib', 'rubber', xb - L - 0.007, xb - L + 0.002, y - 0.008, y + 0.008, zb + 0.012, z1 - 0.008, 0, kL2, sharp); }
          // the layout, the same at both ends, the long shots in the middle
          const mw = 0.27, X = xb - 0.07, Yb = ya + 0.07, Yt = yc - 0.07, hh = Yt - Yb, y1 = Yb + hh * 0.17, y2 = Yb + hh * 0.42, y3 = Yb + hh * 0.7, g = 0.006;
          for (const sg of [-1, 1]) {
            const a = sg < 0 ? -X : mw + 0.03, b = sg < 0 ? -mw - 0.03 : X;
            lay('words', a, b, Yb, y1 - g, zb, 'PASS LINE', 0.09); lay('words', a, b, y1, y2 - g, zb, 'FIELD 2 3 4 9 10 11 12', 0.075, { k: kInk }); lay('words', a, b, y2, y3 - g, zb, 'COME', 0.13, { k: lin(0xe8a03a) });
            for (let i = 0; i < 6; i++) lay('words', a + ((b - a) * i) / 6 + (i ? g / 2 : 0), a + ((b - a) * (i + 1)) / 6 - (i < 5 ? g / 2 : 0), y3, Yt, zb, ['4', '5', 'SIX', '8', 'NINE', '10'][i], 0.1);
          }
          ['CRAPS', 'YO 11', 'HARD 8', 'HARD 6', 'ANY 7'].forEach((t, i) => lay('words', -mw, mw, Yb + (hh * i) / 5 + (i ? g : 0), Yb + (hh * (i + 1)) / 5, zb, t, 0.075, { k: i === 4 ? lin(0xe8a03a) : kInk }));
          // two red dice, the puck, chips on the line
          const kDi = lin(0xc8141c), dx = (g0 % 2 ? 1 : -1) * (mw + 0.3), dy = y2 + 0.05; for (const [x, y, v] of [[dx, dy, [[0, 0]]], [dx + 0.07, dy + 0.035, [[-0.005, -0.005], [0.005, 0.005]]]]) { box('dice', 'gloss', x - 0.0095, x + 0.0095, y - 0.0095, y + 0.0095, zb - 0.0005, zb + 0.0185, 0.002, kDi); for (const [p, q] of v) lathe('dice.pip', 'gloss', [x + p, y + q, zb + 0.0165], [0, 0, 1], [[0, 0.0022], [0.0036, 0.0022]], 6, kPaper); }
          lathe('puck', 'plastic', [X - (X - mw) * 0.42, Yt - 0.045, zb], [0, 0, 1], [[-0.001, 0.034], [0.012, 0.034]], 20, kPaper); F.wordsOn(m, 'puck.word', 'plastic', 'ON', flat(X - (X - mw) * 0.42, Yt - 0.056, zb + 0.012), 0.022, -0.002, 0.0018, kDark);
          for (let i = 0; i < 12; i++) { const sg = i % 2 ? 1 : -1, u = 0.06 + 0.075 * i + R() * 0.05; chipStack('chips.' + i, sg * (mw + 0.03 + u * ((X - mw) / 1.05)), i % 3 === 2 ? y1 + 0.03 : Yb + 0.03, zb + 0.0016, 1 + Math.floor(R() * 8), CC[Math.floor(R() * 5)]); }
        }
        return { probes, surfaces: [], mount: 'floor', clearance: { front: 0.9, back: 0.9, side: 0.6 } };
      }
    }
  }
})();
