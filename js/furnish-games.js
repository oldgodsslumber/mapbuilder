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
    budget: (s) => ({ l0: { pool: 44000, shuffleboard: 9000, airhockey: 9000, darts: 5000, edarts: 6000 }[s.kind], l1: { pool: 600, shuffleboard: 500, airhockey: 400, darts: 400, edarts: 500 }[s.kind] }),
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
        // the slate under its cloth, cut away at six pockets; a casting round each, wood rails between them with pearl
        // diamonds, cushions whose ends slant into the jaws; numbered balls, racked or as a game left them
        const rw = 0.13, zb = H - 0.035, ix = x1 - rw, iy = yb - rw, look = s.look || 'turned', kA = kW.map((v) => v * 0.85), sd = s.colors.seed | 0, way = look === 'coinop' ? 2 : ((sd % 3) + 3) % 3, Zz = [0, 0, 1];
        const PK = [[ix + 0.012, iy + 0.012, 0.062, 1], [-ix - 0.012, iy + 0.012, 0.062, 1], [ix + 0.012, -iy - 0.012, 0.062, 1], [-ix - 0.012, -iy - 0.012, 0.062, 1], [0, iy + 0.03, 0.058, 0], [0, -iy - 0.03, 0.058, 0]];
        const in9 = 0.022, legTop = look === 'coinop' ? H - 0.44 : look === 'modern' ? H - 0.22 : H - 0.3, BC = [0xf0c83a, 0x2a4ac8, 0xd82a2a, 0x6a2ab8, 0xf0782a, 0x1a7a3e, 0x8a2a1e, 0x141416], r = 0.028;
        const legX = look === 'turned' ? (W > 2.5 ? [x0 + 0.3, 0, x1 - 0.3] : [x0 + 0.3, x1 - 0.3]) : look === 'coinop' ? [x0 + 0.17, x1 - 0.17] : [x0 + 0.42, x1 - 0.42], bodyM = look === 'modern' ? 'powder' : 'oak', bodyK = look === 'modern' ? kDark : kA;
        if (!hi) {
          box('bed', 'felt', -ix, ix, -iy, iy, H - 0.08, zb, 0, kF); for (const g of [-1, 1]) { box('rail', 'oak', x0, x1, Math.min(g * iy, g * yb), Math.max(g * iy, g * yb), H - 0.12, H, 0, kW); box('rail', 'oak', Math.min(g * ix, g * x1), Math.max(g * ix, g * x1), -iy, iy, H - 0.12, H, 0, kW); box('cushion', 'felt', -ix, ix, Math.min(g * (iy + 0.004), g * (iy - 0.04)), Math.max(g * (iy + 0.004), g * (iy - 0.04)), zb - 0.004, H - 0.004, 0, kF); box('cushion', 'felt', Math.min(g * (ix + 0.004), g * (ix - 0.04)), Math.max(g * (ix + 0.004), g * (ix - 0.04)), -iy + 0.002, iy - 0.002, zb - 0.0045, H - 0.0045, 0, kF); }
          PK.forEach(([x, y, q]) => lathe('pocket', 'rubber', [x, y, H - 0.004], Zz, [[0, q], [0.0065, q]], 7, lin(0x050505))); box('apron', bodyM, x0 + in9, x1 - in9, yf + in9, yb - in9, legTop, H - 0.1195, 0, bodyK);
          for (const x of legX) { if (look === 'modern') { box('leg', 'powder', x - 0.04, x + 0.04, yf + 0.16, yb - 0.16, 0.02, legTop + 0.0005, 0, kDark); box('leg', 'powder', x - 0.09, x + 0.09, yf + 0.13, yb - 0.13, 0, 0.024, 0, kDark); } else for (const g of [-1, 1]) { const y = g * (yb - (look === 'turned' ? 0.24 : 0.17)); if (look === 'turned') lathe('leg', 'oak', [x, y, 0], Zz, [[0, 0.07], [0.3, 0.08], [legTop + 0.001, 0.07]], 7, kW); else box('leg', 'oak', x - 0.075, x + 0.075, y - 0.075, y + 0.075, 0, legTop + 0.0005, 0, kA); } } if (look === 'modern') box('stretcher', 'stainless', x0 + 0.45, x1 - 0.45, -0.03, 0.03, 0.2, 0.26, 0, kSteel);
          if (look === 'coinop') box('coin', 'stainless', -0.6, -0.34, yf + in9 - 0.095, yf + in9 + 0.002, H - 0.27, H - 0.245, 0, kSteel);
          box('ball', 'gloss', x1 * 0.5 - 0.03, x1 * 0.5 + 0.22, -0.13, 0.13, zb - 0.001, zb + 0.05, 0, lin(0xb0602a)); return { probes, surfaces: [], mount: 'floor', clearance: { front: 1.4, back: 1.4, side: 1.4 } };
        }
        const J = { as: { joint: true } }, Lt = (n, mt, q, ax, pr, k, g = 20) => lathe(n, mt, q, ax, pr, g, k, J), swp = (n, mt, pts, sec, k, up = Zz, o = {}) => m.as(n, mt, () => K.sweepPath(m, pts, sec, k, up, o), { joint: true }), flat = (n, mt, pts, z0, z1, q, k) => m.as(n, mt, () => F.slab(m, { o: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], w: Zz }, pts, z0, z1, q, k, { nE: 1, nT: 1 }), { joint: true });
        const mir = (pts, a, b) => { const L = pts.map(([x, y]) => [x * a, y * b]); return a * b < 0 ? L.reverse() : L; }, arc = (c, q, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [c[0] + q * Math.cos(a), c[1] + q * Math.sin(a)]; });
        const Pc = PK[0], Ps = PK[4], tc = Math.acos(-0.012 / Pc[2]), ts = Math.asin(0.03 / Ps[2]), b9 = 0.15, sc = 0.1, cc = 0.185;
        // the bed: a middle, four corners and two sides with the pockets bitten out of them, plain cloth between
        box('bed', 'felt', -ix, ix, -iy + b9, iy - b9, H - 0.08, zb, 0, kF, sharp); for (const b of [-1, 1]) { const Y = [b * iy, b * (iy - b9)].sort((p, q) => p - q); for (const a of [-1, 1]) { box('bed', 'felt', a < 0 ? -ix + b9 : b9, a < 0 ? -b9 : ix - b9, Y[0], Y[1], H - 0.08, zb, 0, kF, sharp); flat('bed', 'felt', mir([[ix - b9, iy - b9], [ix, iy - b9], ...arc(Pc, Pc[2], -tc + 2 * Math.PI, Math.PI / 2 + tc, 9), [ix - b9, iy]], a, b), H - 0.08, zb, 0, kF); }
          flat('bed', 'felt', mir([[-b9, iy - b9], [b9, iy - b9], [b9, iy], ...arc(Ps, Ps[2], -ts, -Math.PI + ts, 12), [-b9, iy]], 1, b), H - 0.08, zb, 0, kF); }
        // the castings, their lips, the cups under them (a ball or two gone down in a game)
        const CM = { turned: ['leather', lin(0x2c1a12), 'brass', lin(0xc8a050)], coinop: ['aluminum', lin(0xb8bcc0), 'rubber', kBlack], modern: ['plastic', kDark, 'chrome', kSteel] }[look], co = 0.045, R9 = 0.0025;
        for (const a of [-1, 1]) for (const b of [-1, 1]) { flat('pocket.cap', CM[0], mir([[x1 - cc, iy], [x1 - cc, yb + R9].map((v) => v), ...arc([x1 - co, yb - co], co + R9, Math.PI / 2, 0, 7), [x1 + R9, yb - cc], [ix, yb - cc], ...arc(Pc, Pc[2], -tc, Math.PI / 2 + tc, 22)].reverse(), a, b), H - 0.1205, H + 0.0025, 0.002, CM[1]); swp('pocket.lip', CM[2], arc(Pc, Pc[2] + 0.0035, -tc + 0.1, Math.PI / 2 + tc - 0.1, 22).map(([x, y]) => [a * x, b * y, H + 0.0025]), K.circle(0.0036, 7), CM[3]);
          for (const [u, v] of [[x1 - cc + 0.028, yb - 0.028], [x1 - 0.028, yb - cc + 0.028]]) Lt('pocket.screw', CM[2] === 'rubber' ? 'chrome' : CM[2], [a * u, b * v, H + 0.002], Zz, [[0, 0.0065], [0.0016, 0.0062], [0.003, 0.0035]], CM[2] === 'rubber' ? kSteel : CM[3], 12); }
        for (const b of [-1, 1]) { flat('pocket.cap', CM[0], mir([[sc, iy], [sc, yb + R9], [sc * 0.5, yb + R9], [0, yb + R9], [-sc * 0.5, yb + R9], [-sc, yb + R9], [-sc, iy], ...arc(Ps, Ps[2], Math.PI + ts, -ts, 18)], 1, b), H - 0.1205, H + 0.0025, 0.002, CM[1]); swp('pocket.lip', CM[2], arc(Ps, Ps[2] + 0.0035, Math.PI + ts - 0.1, -ts + 0.1, 18).map(([x, y]) => [x, b * y, H + 0.0025]), K.circle(0.0036, 7), CM[3]); for (const e of [-1, 1]) Lt('pocket.screw', CM[2] === 'rubber' ? 'chrome' : CM[2], [e * (sc - 0.02), b * (yb - 0.025), H + 0.002], Zz, [[0, 0.0065], [0.0016, 0.0062], [0.003, 0.0035]], CM[2] === 'rubber' ? kSteel : CM[3], 12); }
        PK.forEach(([x, y, q], i) => Lt('pocket.' + i, 'leather', [x, y, H - 0.2], Zz, [[0, q * 0.5], [0.004, q * 0.8], [0.02, q * 0.94], [0.13, q + 0.0025], [0.131, q - 0.0006], [0.022, q * 0.86], [0.009, q * 0.7], [0.007, 0.004]], lin(0x17100c), 22));
        // the rails: wood between the castings, a bead along the outer edge, diamonds let in
        const RL = []; for (const b of [-1, 1]) { for (const a of [-1, 1]) RL.push([a < 0 ? x0 + cc - 0.0005 : sc - 0.0005, a < 0 ? -sc + 0.0005 : x1 - cc + 0.0005, Math.min(b * iy, b * yb), Math.max(b * iy, b * yb), 0, b]); RL.push([Math.min(b * ix, b * x1), Math.max(b * ix, b * x1), -yb + cc - 0.0005, yb - cc + 0.0005, 1, b]); }
        RL.forEach(([a, b, c, d, v, g], i) => { box('rail.' + i, 'oak', a, b, c, d, H - 0.12, H, 0.007, kW); const o = v ? [g * (x1 + 0.0005), 0, 0] : [0, g * (yb + 0.0005), 0]; for (const [z, q] of [[H - 0.026, 0.004], [H - 0.104, 0.0055]]) { const A = v ? [o[0], c + 0.003, z] : [a + 0.003, o[1], z], B = v ? [o[0], d - 0.003, z] : [b - 0.003, o[1], z], n = Math.max(2, Math.ceil((v ? d - c : b - a) / 0.3)); swp('rail.bead', 'oak', Array.from({ length: n + 1 }, (_, t) => A.map((w, e) => w + ((B[e] - w) * t) / n)), K.circle(q, 7), kW.map((w) => w * 0.72)); } });
        const dia = (x, y, v) => flat('rail.sight', 'gloss', v ? [[x - 0.006, y], [x, y - 0.0125], [x + 0.006, y], [x, y + 0.0125]] : [[x - 0.0125, y], [x, y - 0.006], [x + 0.0125, y], [x, y + 0.006]], H - 0.0024, H + 0.0008, 0, lin(0xf2ecdc)); for (let i = 1; i < 8; i++) if (i !== 4) for (const g of [-1, 1]) dia(-ix + (2 * ix * i) / 8, g * (iy + rw * 0.56), 0); for (let i = 1; i < 4; i++) for (const g of [-1, 1]) dia(g * (ix + rw * 0.56), -iy + (2 * iy * i) / 4, 1);
        // the cushions: a strip of rubber under the cloth, its nose over the bed, its ends cut back to the pockets
        const PR = [[-0.002, zb - 0.002], [-0.002, H - 0.008], [0.0, H - 0.0035], [0.006, H - 0.003], [0.03, H - 0.0055], [0.04, H - 0.0075], [0.0445, H - 0.0105], [0.045, H - 0.014], [0.0425, H - 0.0175], [0.03, zb + 0.008], [0.021, zb - 0.0005], [0.019, zb - 0.002]], np = PR.length, kC = kF.map((v) => Math.min(1, v * 1.1));
        const cush = (a, b, ja, jb, at) => { const L = b - a, n = Math.max(3, Math.ceil(L / 0.16)), U = [0, 0.0001, ...Array.from({ length: n - 1 }, (_, i) => (i + 1) / n), 0.9999, 1], nu = U.length - 1, mid9 = [0.022, zb + 0.014]; F.skin(m, 'cushion', 'felt', nu, np, (u, v) => { const t = Math.min(nu - 1e-9, u * nu), i = Math.floor(t), f = t - i, q = v * np, e = Math.floor(q) % np, h = q - Math.floor(q), A = PR[e], B = PR[(e + 1) % np], pr = [A[0] + (B[0] - A[0]) * h, A[1] + (B[1] - A[1]) * h], pt = (w) => { const end = w === 0 || w === nu, c = end ? mid9 : pr, d = Math.max(0, c[0]) / 0.045, lo = a + ja * d, hh = b - jb * d; return [lo + (hh - lo) * U[w], c[0], c[1]]; }, P0 = pt(i), P1 = pt(i + 1); return at(P0[0] + (P1[0] - P0[0]) * f, P0[1] + (P1[1] - P0[1]) * f, P0[2] + (P1[2] - P0[2]) * f); }, kC, { wrap: true, flip: at.flip, as: { solid: false } }); };
        const ce = -ix + 0.05, se = 0.0515; for (const g of [-1, 1]) { for (const e of [-1, 1]) { const f = (l, d, z) => [e * l, g * (iy - d), z]; f.flip = e * g > 0; cush(se, -ce, 0.018, 0.04, f); } const f = (l, d, z) => [g * (ix - d), l, z]; f.flip = g < 0; cush(-iy + 0.05, iy - 0.05, 0.04, 0.04, f); }
        // on the cloth: the head string, two spots
        m.as('bed.line', 'paper', () => { const x = -ix / 2, h = iy - 0.05, n = 6; for (let i = 0; i < n; i++) { const p = -h + (2 * h * i) / n, q = -h + (2 * h * (i + 1)) / n; m.quad([x - 0.0011, p, zb + 0.0006], [x + 0.0011, p, zb + 0.0006], [x + 0.0011, q, zb + 0.0006], [x - 0.0011, q, zb + 0.0006], Zz, lin(0xd8d4c4)); } }, { solid: false, sharp: true, joint: true }); for (const x of [-ix / 2, ix / 2]) Lt('spot', 'paper', [x, 0, zb - 0.003], Zz, [[0, 0.009], [0.004, 0.009]], lin(0xe8e4d8), 14);
        // (chalk come off on the cloth where the shots are played from, and the scuffs of the break)
        { const Rc = F.rng((sd ^ 0x2c7) + 5); for (let i = 0; i < 26; i++) { const br = i < 12, x = br ? -ix * 0.52 + (Rc() - 0.5) * 0.34 : (Rc() - 0.5) * 1.5 * ix, y = (Rc() - 0.5) * (br ? 0.5 : 1.5) * iy, q = 0.003 + 0.004 * Rc(), f = 0.1 + 0.16 * Rc(), k = kF.map((v, e) => v + (lin(0x9ab8d4)[e] - v) * f); if (Math.abs(x + ix / 2) > 0.02 && Math.hypot(x - ix / 2, y) > 0.02 && Math.abs(Math.abs(y) - iy + b9) > 0.01 && Math.abs(Math.abs(x) - ix + b9) > 0.01 && Math.abs(Math.abs(x) - b9) > 0.01) Lt('bed.chalk', 'felt', [x, y, zb - 0.003], Zz, [[0, q], [0.0038 + i * 0.00001, q]], k, 9); } }
        // a numbered ball: a solid, or a white one with a band, its number in a white ring turned somewhere above
        const RB = F.rng((sd ^ 0x5b1) + 9), ball = (n, x, y, z, dir) => { const k = lin(n ? BC[(n - 1) % 8] : 0xf4f0e2), iv = lin(0xf2ecdc), t = RB() * 6.283, e = 0.12 + 0.5 * RB(), N9 = dir || unit([Math.cos(t) * e, Math.sin(t) * e, 1]), c = [x, y, z + r], h9 = Math.abs(N9[2]) > 0.9 ? [Math.cos(t + 1), Math.sin(t + 1), 0] : [0, 0, 1], U = unit(K.cross(h9, N9)), V = K.cross(N9, U), nm = 'ball.' + n, sph = (a0, a1, q, kk, o = {}) => Lt(nm, 'gloss', c, V, Array.from({ length: q + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / q; return [Math.sin(a) * r, Math.max(0.0012, Math.cos(a) * r)]; }), kk, 20);
          if (n > 8) { const w = 0.56; sph(-Math.PI / 2, -w, 4, iv); sph(-w, w, 4, k); sph(w, Math.PI / 2, 4, iv); } else sph(-Math.PI / 2, Math.PI / 2, 11, k); if (!n) { Lt(nm, 'gloss', add(c, scl(N9, r * 0.985)), N9, [[0, 0.0032], [0.0006, 0.0026]], lin(0xc83028), 10); return; }
          const q = 0.0098; Lt(nm, 'gloss', c, N9, [0, 0.35, 0.7, 0.94].map((f) => [Math.sqrt(r * r - Math.pow(q * (1 - f), 2)) + 0.0004, q * (1 - f)]), iv, 18); F.flatWords(m, nm, 'gloss', String(n), { o: add(c, scl(N9, r + 0.0005)), u: U, v: V, w: N9 }, n > 9 ? 0.0078 : 0.0092, lin(0x141416), { mid: true, d: 0.0003, wide: 0.0125 }); };
        const fx = ix / 2, ord = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15]; if (way < 2) { let n = 0; for (let row = 0; row < 5; row++) for (let q = 0; q <= row; q++) ball(ord[n++], fx + row * r * 1.738, (q - row / 2) * r * 2.006, zb - 0.0004); ball(0, -ix * 0.52, 0.06 - 0.12 * RB(), zb - 0.0004);
          if (way === 0) { const cx = fx + 4 * r * 1.738 * (2 / 3), C3 = [[fx, 0], [fx + 4 * r * 1.738, 2 * r * 2.006], [fx + 4 * r * 1.738, -2 * r * 2.006]], o9 = r + 0.0068, P9 = []; C3.forEach(([x, y], i) => { const a = Math.PI - (i * 2 * Math.PI) / 3; for (let e = 0; e <= 6; e++) { const t = a + Math.PI / 3 - (e / 6) * (2 * Math.PI) / 3; P9.push([x + Math.cos(t) * o9, y + Math.sin(t) * o9, zb + 0.0172]); } }); void cx; swp('rack', 'maple', densPath(P9, true, 0.1), [[-0.0065, -0.0175], [0.0065, -0.0175], [0.0065, 0.0125], [0.0045, 0.015], [-0.0045, 0.015], [-0.0065, 0.0125]], lin(0xc89a62), Zz, { closed: true }); } }
        else { const L = [[-0.62, 0.12], [-0.3, 0.52], [-0.12, -0.2], [0.1, 0.34], [0.24, -0.08], [0.36, 0.6], [0.47, 0.2], [0.58, -0.28], [0.68, 0.46], [0.79, 0.02]], sh = (sd >>> 3) % 15; mu = look === 'coinop' && sd & 2 ? -1 : 1; L.forEach(([u, v], i) => ball(i ? ((i * 4 + sh) % 15) + 1 : 0, (u + 0.05 * (RB() - 0.5)) * ix, mu * (v + 0.06 * (RB() - 0.5)) * iy, zb - 0.0004)); if (look !== 'coinop') [0, 4, 3].forEach((q, i) => ball(((40 + i * 4 + sh) % 15) + 1, PK[q][0], PK[q][1], H - 0.1935)); }
        // a cue left along the near side, chalk on the rails
        { const a = [-ix * 0.72, -iy + 0.14, zb + 0.0142], b = [a[0] + 1.42, a[1] + 0.1, zb + 0.0064], u = unit(sub(b, a)), L = 1.42, cue = (n, mat, z0, z1, r0, r1, k) => lathe('cue.' + n, mat, add(a, scl(u, z0)), u, [[0, r0], [(z1 - z0) / 2, (r0 + r1) / 2], [z1 - z0, r1]], 14, k), rAt = (z) => 0.0142 - 0.0078 * (z / L), kB = lin([0x5a1f1a, 0x1c2a4a, 0x20382a][((sd % 3) + 3) % 3]);
          cue('bumper', 'rubber', -0.014, 0.0006, 0.0125, 0.0135, kBlack); cue('butt', 'gloss', 0, 0.17, rAt(0), rAt(0.17), kB); cue('wrap', 'fabric', 0.1696, 0.44, rAt(0.17) + 0.0006, rAt(0.44) + 0.0006, lin(0xd8d4c8)); cue('fore', 'cherry', 0.4396, 0.7, rAt(0.44), rAt(0.7), kW); for (const z of [0.1655, 0.4365, 0.5]) cue('ring', 'brass', z, z + 0.006, rAt(z) + 0.0016, rAt(z) + 0.0016, lin(0xc8a050)); cue('joint', 'brass', 0.6996, 0.716, rAt(0.7) + 0.0005, rAt(0.716) + 0.0005, lin(0xc8a050)); cue('shaft', 'maple', 0.7156, 1.38, rAt(0.716), rAt(1.38), lin(0xe8cf9e)); cue('ferrule', 'plastic', 1.3796, 1.404, rAt(1.38), rAt(1.404), lin(0xf0ede4)); cue('tip', 'leather', 1.4036, 1.415, rAt(1.404), 0.005, lin(0x3a6a9a));
          for (const [x, y] of [[x0 + W * 0.31, -iy - rw * 0.3], [x1 - W * 0.19, iy + rw * 0.28]]) { box('chalk', 'paper', x - 0.011, x + 0.011, y - 0.011, y + 0.011, H - 0.0006, H + 0.019, 0.002, lin(0x2a5a94)); Lt('chalk', 'paper', [x, y, H + 0.0186], Zz, [[0, 0.0088], [0.0012, 0.0088], [-0.0016, 0.006], [-0.0024, 0.001]], lin(0x6aa0d4), 14); } }
        // the body: boards round the cups, closed in below on the two that are boxes
        const ya = yf + in9, yz = yb - in9, xa = x0 + in9, xz = x1 - in9, th = 0.026, zt = H - 0.1195, lr = look === 'turned' ? 0.004 : 0.008; for (const g of [-1, 1]) { box('apron', bodyM, xa, xz, g < 0 ? ya : yz - th, g < 0 ? ya + th : yz, legTop, zt, lr, bodyK); box('apron', bodyM, g < 0 ? xa + 0.0006 : xz - th, g < 0 ? xa + th : xz - 0.0006, ya + 0.004, yz - 0.004, legTop + 0.0006, zt, lr, bodyK); } for (const x of [-ix * 0.5, ix * 0.5]) box('apron.beam', 'pine', x - 0.03, x + 0.03, -iy - 0.008, iy + 0.008, H - 0.16, H - 0.0796, 0.003, lin(0xb8925e));
        const faces = (f) => { for (const g of [-1, 1]) { f((u, e, z) => [g * -u * 1, g * (yz + e), z], (xz - xa) / 2, 0, g); f((u, e, z) => [g * (xz + e), g * u, z], (yz - ya) / 2, 1, g); } }, strip = (n, mt, at, u0, u1, z0, z1, e, q, k) => { const A = at(u0, -0.0008, z0), B = at(u1, e, z1); box(n, mt, Math.min(A[0], B[0]), Math.max(A[0], B[0]), Math.min(A[1], B[1]), Math.max(A[1], B[1]), z0, z1, q, k); };
        if (look === 'turned') {
          // (moldings top and bottom, raised panels between, a brass plate; legs turned with reeds over a bun foot)
          faces((at, h, v) => { strip('apron.mold', 'oak', at, -h - 0.006, h + 0.006, legTop + 0.002, legTop + 0.022, 0.0115, 0.005, kW); strip('apron.mold', 'oak', at, -h - 0.004, h + 0.004, zt - 0.02, zt - 0.0006, 0.009, 0.004, kW); const n = v ? 1 : 2, w = (2 * h - 0.12) / n; for (let i = 0; i < n; i++) { const a = -h + 0.06 + i * w + 0.03, b = a + w - 0.06, z0 = legTop + 0.046, z1 = zt - 0.042; strip('apron.panel', 'oak', at, a, b, z0, z1, 0.0055, 0.003, kW.map((q) => q * 0.72)); strip('apron.panel', 'oak', at, a + 0.016, b - 0.016, z0 + 0.016, z1 - 0.016, 0.0105, 0.004, kW); } }); { const at = (u, e, z) => [u, ya - e, z]; strip('apron.plate', 'brass', at, -0.05, 0.05, (legTop + zt) / 2 - 0.016, (legTop + zt) / 2 + 0.016, 0.004, 0.0015, lin(0xc8a050)); F.flatWords(m, 'apron.plate', 'brass', 'NO. ' + (1 + (sd >>> 5) % 60), { o: [0, ya - 0.0045, (legTop + zt) / 2], u: [1, 0, 0], v: Zz, w: [0, -1, 0] }, 0.013, lin(0x2a1c0c), { mid: true, d: 0.0004, wide: 0.06 }); for (const e of [-1, 1]) Lt('apron.plate', 'brass', [e * 0.041, ya - 0.0038, (legTop + zt) / 2], [0, -1, 0], [[0, 0.0032], [0.002, 0.002]], lin(0xe0bc70), 8); }
          const O9 = (x, y) => swp('leg.ring', 'brass', Array.from({ length: 25 }, (_, i) => [x + Math.cos(i * 0.2618) * 0.0525, y + Math.sin(i * 0.2618) * 0.0525, 0.0805]), K.circle(0.0045, 8), lin(0xc8a050));
          for (const x of legX) for (const g of [-1, 1]) { const y = g * (yb - 0.24), c = [x, y, 0], zq = legTop - 0.022; box('leg.block', 'oak', x - 0.066, x + 0.066, y - 0.066, y + 0.066, zq, H - 0.0795, 0.006, kW); Lt('leg', 'oak', c, Zz, [[0, 0.03], [0.003, 0.046], [0.012, 0.062], [0.034, 0.073], [0.056, 0.0705], [0.074, 0.056], [0.08, 0.05], [0.086, 0.058], [0.095, 0.0605], [0.104, 0.058], [0.11, 0.048], [0.13, 0.0455], [0.155, 0.05], [0.19, 0.063], [0.235, 0.0745], [0.27, 0.0765], [0.295, 0.072], [0.303, 0.064], [0.309, 0.069], [0.318, 0.0715], [0.327, 0.069], [0.333, 0.058], [0.345, 0.055], [zq - 0.05, 0.062], [zq - 0.044, 0.071], [zq - 0.033, 0.0745], [zq - 0.022, 0.071], [zq - 0.016, 0.062], [zq + 0.001, 0.064]], kW, 28); for (let i = 0; i < 14; i++) { const t = (i / 14) * 6.2832, q0 = 0.0545, q1 = 0.0612; rod('leg.reed', 'oak', [x + Math.cos(t) * q0, y + Math.sin(t) * q0, 0.348], [x + Math.cos(t) * q1, y + Math.sin(t) * q1, zq - 0.0495], 0.0078, kW, { n: 8 }); } O9(x, y); }
        } else if (look === 'coinop') {
          // (the tavern's coin table: steel corners and foot rails, the coin slides, the trough the balls come back to)
          box('apron.floor', 'oak', xa + 0.002, xz - 0.002, ya + 0.002, yz - 0.002, legTop - 0.0005, legTop + 0.02, 0.003, kA); for (const [x, y, q] of T.corners(xa, xz, ya, yz)) { const a = Math.sign(x), b = Math.sign(y); box('corner.' + q, 'stainless', Math.min(x + a * 0.003, x - a * 0.05), Math.max(x + a * 0.003, x - a * 0.05), Math.min(y + b * 0.003, y - b * 0.01), Math.max(y + b * 0.003, y - b * 0.01), legTop + 0.004, zt - 0.004, 0.0015, kSteel, J); box('corner.' + q, 'stainless', Math.min(x + a * 0.003, x - a * 0.01), Math.max(x + a * 0.003, x - a * 0.01), Math.min(y + b * 0.003, y - b * 0.05), Math.max(y + b * 0.003, y - b * 0.05), legTop + 0.0045, zt - 0.0045, 0.0015, kSteel, J); for (let i = 0; i < 3; i++) { const z = legTop + 0.05 + (i * (zt - legTop - 0.1)) / 2; Lt('corner.' + q, 'chrome', [x - a * 0.032, y + b * 0.0025, z], [0, b, 0], [[0, 0.0062], [0.002, 0.0058], [0.0034, 0.003]], kSteel, 12); Lt('corner.' + q, 'chrome', [x + a * 0.0025, y - b * 0.032, z], [a, 0, 0], [[0, 0.0062], [0.002, 0.0058], [0.0034, 0.003]], kSteel, 12); } }
          for (const x of legX) for (const g of [-1, 1]) { const y = g * (yb - 0.17); box('leg', 'oak', x - 0.07, x + 0.07, y - 0.07, y + 0.07, 0.03, legTop + 0.0005, 0.01, kA); box('leg', 'stainless', x - 0.0725, x + 0.0725, y - 0.0725, y + 0.0725, 0.05, 0.12, 0.003, kSteel); box('leg', 'oak', x - 0.0735, x + 0.0735, y - 0.0735, y + 0.0735, legTop - 0.03, legTop - 0.0003, 0.004, kA); Lt('leg.foot', 'iron', [x, y, 0], Zz, [[0, 0.046], [0.006, 0.048], [0.014, 0.044], [0.016, 0.016], [0.0305, 0.016]], kDark, 18); }
          const y = ya, zm = (legTop + zt) / 2; box('coin', 'stainless', -0.62, -0.32, y - 0.007, y + 0.002, zm - 0.1, zm + 0.1, 0.003, kSteel); box('coin.head', 'chrome', -0.595, -0.345, y - 0.03, y - 0.006, zm - 0.005, zm + 0.065, 0.005, kSteel); for (let i = 0; i < 4; i++) { const x = -0.56 + i * 0.06; box('coin.slide', 'stainless', x - 0.021, x + 0.021, y - 0.085, y - 0.028, zm + 0.02, zm + 0.0265, 0.002, kSteel); Lt('coin.slide', 'chrome', [x, y - 0.058, zm + 0.0205], Zz, [[0, 0.013], [0.0068, 0.013]], lin(0x6a6c70), 16); box('coin.slide', 'rubber', x - 0.024, x + 0.024, y - 0.096, y - 0.084, zm + 0.014, zm + 0.032, 0.004, kBlack); } Lt('coin.lock', 'chrome', [-0.47, y - 0.0065, zm - 0.055], [0, -1, 0], [[0, 0.016], [0.004, 0.016], [0.006, 0.013]], kSteel, 20); box('coin.lock', 'plastic', -0.472, -0.468, y - 0.0145, y - 0.011, zm - 0.063, zm - 0.047, 0, kBlack, sharp);
          for (const x of [-0.606, -0.334]) for (const z of [zm - 0.086, zm + 0.086]) Lt('coin.lock', 'chrome', [x, y - 0.0065, z], [0, -1, 0], [[0, 0.005], [0.002, 0.003]], kSteel, 10);
          // (the trough: a dark mouth in a steel frame, a lip, numbered balls along it; the cue ball's own hole)
          const t0 = 0.08, t1 = 0.62, zl = zm - 0.05; box('window', 'plastic', t0, t1, y - 0.0035, y + 0.002, zl, zl + 0.1, 0, lin(0x0c0c0e), sharp); F.rim((u, v, e, f) => box('window.rim', 'stainless', u, v, y - 0.0085, y + 0.0005, e, f, 0.002, kSteel), t0 - 0.014, t1 + 0.014, zl - 0.014, zl + 0.114, 0.015); box('window.shelf', 'stainless', t0 - 0.004, t1 + 0.004, y - 0.07, y - 0.0024, zl - 0.004, zl + 0.0035, 0.002, kSteel); box('window.shelf', 'stainless', t0 - 0.004, t1 + 0.004, y - 0.07, y - 0.064, zl - 0.0035, zl + 0.024, 0.002, kSteel); for (const x of [t0 - 0.004, t1]) box('window.shelf', 'stainless', x, x + 0.004, y - 0.0695, y - 0.003, zl - 0.0035, zl + 0.024, 0.0015, kSteel); const have = [10, 11, 12, 13, 14, 15].map((i) => ((i * 4 + ((sd >>> 3) % 15)) % 15) + 1); have.forEach((q, i) => { const e = (RB() - 0.5) * 0.6; ball(q, t0 + 0.035 + i * r * 2.01, y - 0.0345, zl + 0.0032, unit([e, -1, 0.5 + 0.4 * RB()])); });
          Lt('window.hole', 'stainless', [0.82, y + 0.0005, zm], [0, -1, 0], [[0, 0.052], [0.006, 0.052], [0.008, 0.049], [0.008, 0.041], [0.0035, 0.04]], kSteel, 26); Lt('window.hole', 'plastic', [0.82, y + 0.0005, zm], [0, -1, 0], [[0, 0.0405], [0.0045, 0.0405]], lin(0x0c0c0e), 24);
          faces((at, h, v, g) => { if (!v && g < 0) return; const n = v ? 1 : 2, w = (2 * h - 0.16) / n; for (let i = 0; i < n; i++) { const a = -h + 0.08 + i * w + 0.02, b = a + w - 0.04; strip('apron.panel', 'oak', at, a, b, legTop + 0.05, zt - 0.05, 0.006, 0.003, kW.map((q) => q * 0.7)); strip('apron.panel', 'oak', at, a + 0.02, b - 0.02, legTop + 0.07, zt - 0.07, 0.0115, 0.005, kW); } });
        } else {
          // (the lounge's: a slim dark steel body with a bright line round it, on two open frames of flat steel, a bar between)
          box('apron.floor', 'powder', xa + 0.002, xz - 0.002, ya + 0.002, yz - 0.002, legTop - 0.0005, legTop + 0.016, 0.003, kDark); faces((at, h) => { strip('apron.trim', 'stainless', at, -h - 0.002, h + 0.002, legTop + 0.03, legTop + 0.042, 0.0045, 0.0015, kSteel); });
          for (const x of legX) { box('leg.foot', 'powder', x - 0.09, x + 0.09, yf + 0.13, yb - 0.13, 0.008, 0.026, 0.005, kDark); box('leg.top', 'powder', x - 0.07, x + 0.07, yf + 0.2, yb - 0.2, legTop - 0.02, legTop + 0.0002, 0.004, kDark); for (const g of [-1, 1]) { const y0 = g * (yb - 0.2), y1 = g * (yb - 0.34), z0 = 0.0255, z1 = legTop - 0.0195, w = 0.034; m.as('leg', 'powder', () => F.slab(m, { o: [x, 0, 0], u: [0, 1, 0], v: Zz, w: [1, 0, 0] }, [[y0 - w, z0], [y0 + w, z0], [(y0 + y1) / 2 + w, (z0 + z1) / 2], [y1 + w, z1], [y1 - w, z1], [(y0 + y1) / 2 - w, (z0 + z1) / 2]], -0.045, 0.045, 0.005, kDark, { nE: 2, nT: 3 }), { joint: true }); for (const e of [-1, 1]) { Lt('leg.bolt', 'chrome', [x + e * 0.068, g * (yb - 0.2), 0.0255], Zz, [[0, 0.011], [0.005, 0.011], [0.007, 0.0085]], kSteel, 6); Lt('leg.pad', 'rubber', [x + e * 0.065, g * (yb - 0.17), 0], Zz, [[0, 0.018], [0.0085, 0.02]], kBlack, 16); } } box('leg.tie', 'stainless', x - 0.012, x + 0.012, -(yb - 0.282), yb - 0.282, 0.212, 0.248, 0.004, kSteel); }
          box('stretcher', 'stainless', legX[0] + 0.006, legX[1] - 0.006, -0.03, 0.03, 0.2, 0.26, 0.006, kSteel);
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
