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
  const pick = (a, r) => a[Math.floor(r() * a.length) % a.length];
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
  F.family({
    id: 'bargame', name: 'Bar games', kind: 'game',
    budget: (s) => ({ l0: { pool: 9000, shuffleboard: 6000, airhockey: 5000, darts: 4000, edarts: 4000 }[s.kind], l1: { pool: 600, shuffleboard: 500, airhockey: 400, darts: 300, edarts: 300 }[s.kind] }),
    slots: { kind: Object.keys(BK) },
    dims: { w: (s) => BK[s.kind].w, d: (s) => BK[s.kind].d, h: (s) => BK[s.kind].h },
    rules: () => [],
    styles: { bar: { kind: ['pool', 'shuffleboard', 'darts', 'edarts'] }, arcade: { kind: ['airhockey', 'edarts'] }, rec: { kind: ['pool', 'airhockey', 'darts'] } },
    palette(s, r) { return { felt: pick(FELT, r), wood: F.STAIN[pick(['walnut', 'cherry', 'espresso', 'honey'], r)], glow: pick(GLOW, r), seed: Math.floor(r() * 1e9) }; },
    details(s) {
      return ({
        pool: ['bed', 'rail', 'cushion', 'pocket', 'apron', 'leg', 'ball'],
        shuffleboard: ['bed', 'gutter', 'rail', 'cabinet', 'leg', 'puck', 'line'],
        airhockey: ['body', 'rink', 'rail', 'goal', 'leg', 'mallet', 'puck'],
        darts: ['cabinet', 'door', 'board', 'board.ring'],
        edarts: ['body', 'board', 'screen', 'marquee', 'panel'],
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
          lathe('pocket.' + i, 'leather', [x, y, H - 0.003], [0, 0, 1], [[0, 0.05], [0.006, 0.05]], N(16, 6), kBlack);
        });
        if (hi) for (let i = 1; i < 8; i++) if (i !== 4) for (const y of [yf + rw / 2, yb - rw / 2]) lathe('rail.sight.' + i + (y > 0 ? 'b' : 'f'), 'brass', [x0 + (W * i) / 8, y, H - 0.001], [0, 0, 1], [[0, 0.007], [0.003, 0.007]], 6, lin(0xe8e0c8));
        box('apron', 'oak', x0 + 0.06, x1 - 0.06, yf + 0.06, yb - 0.06, H - 0.3, H - 0.116, N(0.01, 0), kW.map((v) => v * 0.85));
        const nl = W > 2.5 ? 3 : 2;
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
        if (hi) for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) { const x = sx * (W / 2 - 0.25 - i * 0.15); box('line.' + (sx > 0 ? 'r' : 'l') + i, 'paper', x - 0.005, x + 0.005, yf + rw + gw + 0.01, yb - rw - gw - 0.01, zb - 0.002, zb + 0.002, 0, kBlack, sharp); }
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
        if (hi) lathe('puck', 'plastic', [0.1, -0.1, zr + 0.001], [0, 0, 1], [[0, 0.03], [0.006, 0.03]], 12, lin(0xf0c83a));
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
    budget: (s) => ({ l0: { island: 3000 + Math.round(s.w * 3500), machine: 4000, endcap: 1600, ballbox: 2400, chair: 2400, prize: 9000 }[s.kind], l1: { island: 300 + Math.round(s.w * 120), machine: 300, endcap: 200, ballbox: 200, chair: 300, prize: 400 }[s.kind] }),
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
        box('band.top', 'screen', x0, x1, fr - 0.03, yb, H - 0.124, H, N(0.01, 0), kG2);
        for (let i = 0; i < n; i++) {
          const a = x0 + i * mw + 0.01, b = a + mw - 0.02, cx = (a + b) / 2, id = 'machine.' + i;
          box(id, 'plastic', a, b, fr - 0.06, fr + 0.004, zc + 0.02, zm1, N(0.008, 0), lin(0xe8e6e0));
          const gz = zc + 0.46, gr = Math.min(0.22, (b - a) / 2 - 0.04);
          lathe(id + '.field', 'screen', [cx, fr - 0.06, gz], [0, -1, 0], [[0, gr + 0.02], [0.004, gr + 0.02]], N(28, 8), kG);
          lathe(id + '.glass', 'glass', [cx, fr - 0.064, gz], [0, -1, 0], [[0, gr + 0.025], [0.012, gr], [0.02, gr * 0.85]], N(28, 8), kGlass, { as: { solid: false } });
          if (hi) box(id + '.lcd', 'screen', cx - 0.08, cx + 0.08, fr - 0.066, fr - 0.062, gz - 0.06, gz + 0.06, 0, kScreen, sharp);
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
        if (hi) box('sign.band', 'screen', x0 + 0.08, x1 - 0.08, yf + 0.026, yf + 0.034, 1.25, 1.4, 0, kG2, sharp);
        return { probes, mount: 'floor', clearance: { front: 0.6, back: 0, side: 0 } };
      }
      case 'ballbox': {
        // crates stacked, the top one full of balls (a silver field under a few bumps)
        const ch = 0.15, n = Math.max(1, Math.floor(H / ch)), kC = kG.map((v) => v * 0.8);
        for (let i = 0; i < n; i++) box('crate.' + i, 'plastic', x0 + (i % 2) * 0.004, x1 - (i % 2) * 0.004, yf, yb, i * ch - (i ? 0.004 : 0), (i + 1) * ch, N(0.008, 0), kC);
        const zt = n * ch;
        box('balls', 'chrome', x0 + 0.02, x1 - 0.02, yf + 0.02, yb - 0.02, zt - 0.015, zt + 0.006, 0, kBall, sharp);
        if (hi) for (let i = 0; i < 12; i++) lathe('balls.' + i, 'chrome', [x0 + 0.05 + ((i % 4) + 0.2 + R() * 0.6) * ((W - 0.1) / 4), yf + 0.05 + (Math.floor(i / 4) + 0.2 + R() * 0.6) * ((D - 0.1) / 3), zt + 0.004], [0, 0, 1], ballProf(0.0055), 6, kBall);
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
        box('case', 'glass', x0 + 0.03, x1 - 0.03, yf + 0.04, yb - 0.04, zc - 0.004, H, 0, kGlass, pane);
        const GC = [0xf0a8c8, 0xf0e05a, 0x8ad8f0, 0xd82a2a, 0x3a7ad8, 0xa8e88a];
        if (!hi) box('goods', 'carton', x0 + 0.06, x1 - 0.06, yf + 0.08, yb - 0.08, zc - 0.002, zc + 0.08, 0, lin(0xf0e05a));
        else {
          const nx = Math.max(3, Math.floor((W - 0.12) / 0.16));
          for (let i = 0; i < nx; i++) for (let j = 0; j < 2; j++) {
            const cx = x0 + 0.06 + ((W - 0.12) * (i + 0.5)) / nx, cy = j ? 0.1 : -0.1, w = 0.05 + R() * 0.02, h = 0.04 + R() * 0.08;
            box('goods.' + i + '.' + j, 'carton', cx - w, cx + w, cy - 0.06, cy + 0.06, zc - 0.002, zc + h, 0.004, lin(pick(GC, R)));
          }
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
    budget: (s) => ({ l0: { slot: 3000, bank: 1500 + Math.round(s.w * 4000), blackjack: 6000, roulette: 7000, craps: 5000 }[s.kind], l1: { slot: 260, bank: 200 + Math.round(s.w * 260), blackjack: 500, roulette: 500, craps: 500 }[s.kind] }),
    slots: { kind: Object.keys(CK), cabinet: ['classic', 'curve'] },
    dims: { w: (s) => CK[s.kind].w, d: (s) => CK[s.kind].d, h: (s) => CK[s.kind].h },
    rules: (s) => (s.cabinet === 'curve' && s.kind !== undefined && !['slot', 'bank'].includes(s.kind) ? ['a curved screen is on a slot cabinet'] : []),
    styles: { floor: { kind: ['slot', 'bank', 'blackjack', 'roulette', 'craps'], cabinet: ['classic', 'curve'] }, slots: { kind: ['slot', 'bank'], cabinet: ['curve', 'classic'] }, tables: { kind: ['blackjack', 'roulette', 'craps'], cabinet: ['classic'] } },
    palette(s, r) { return { felt: pick(FELT, r), glow: pick(GLOW, r), glow2: pick(GLOW, r), wood: F.STAIN[pick(['walnut', 'cherry', 'espresso'], r)], seed: Math.floor(r() * 1e9) }; },
    details(s) {
      return ({
        slot: ['base', 'cabinet', 'cabinet.screen', 'cabinet.deck', s.cabinet !== 'curve' && 'topper'],
        bank: ['base', 'cabinet.0', 'cabinet.0.screen', 'cabinet.0.deck', 'sign'],
        blackjack: ['pedestal', 'top', 'felt', 'rail', 'tray', 'chips'],
        roulette: ['pedestal', 'top', 'felt', 'rail', 'wheel', 'wheel.cone'],
        craps: ['base', 'bed', 'wall', 'rail'],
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
    // one slot cabinet from a to b on the base (top at zb): body, screens, button deck, a candle
    const slot = (id, a, b, zb, topZ, glowK) => {
      if (s.cabinet === 'curve') return curve(id, a, b, zb, topZ, glowK);
      const cx = (a + b) / 2;
      box(id, 'plastic', a, b, yf + 0.18, yb, zb - 0.004, topZ, N(0.01, 0), kDark);
      tslab(id + '.screen', 'screen', a + 0.06, b - 0.06, [0, yf + 0.178, zb + 0.32], [0, yf + 0.178, topZ - 0.1], 0.006, kScreen, { sharp: true });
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
      box(id + '.back', 'plastic', a + 0.02, b - 0.02, ysm + dep - 0.015, yb, zd - 0.004, zB + 0.07, N(0.01, 0), kDark);
      box(id + '.light', 'screen', a + 0.01, b - 0.01, ys - 0.004, yb, zB + 0.066, topZ, N(0.008, 0), glowK);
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
        box('sign', 'screen', x0, x1, yb - 0.14, yb, H - 0.204, H, N(0.012, 0), kG2);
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
        box('pedestal', 'oak', -0.3, 0.3, yb - D * 0.6, yb - 0.15, 0, zt - t + 0.004, N(0.012, 0), kW.map((v) => v * 0.7));
        if (bj) {
          box('tray', 'plastic', -0.3, 0.3, yb - 0.17, yb - 0.04, zt - 0.003, zt + 0.03, N(0.006, 0), kDark);
          if (hi) { const CC = [0xd82a2a, 0x2a8a3a, 0x1a1a1a, 0x3a5ad8, 0xf0eee8]; for (let i = 0; i < 10; i++) { const cx = -0.27 + i * 0.06, n = 3 + Math.floor(R() * 8); lathe('chips.' + i, 'plastic', [cx, yb - 0.105, zt + 0.029], [0, 0, 1], [[0, 0.019], [n * 0.0034, 0.019]], 10, lin(CC[i % 5])); } }
        } else {
          // the wheel at the +x end: a bowl, its rotor and the turret
          const wx = x1 - 0.45, wr = 0.38;
          lathe('wheel', 'oak', [wx, 0, zt - 0.003], [0, 0, 1], [[0, wr], [0.12, wr], [0.13, wr - 0.04], [0.05, wr - 0.1]], N(32, 10), kW.map((v) => v * 0.6));
          lathe('wheel.cone', 'chrome', [wx, 0, zt + 0.044], [0, 0, 1], [[0, wr - 0.11], [0.02, 0.1], [0.12, 0.02]], N(24, 8), lin(0xc8a24a));
          if (hi) for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; rod('wheel.turret.' + i, 'chrome', [wx, 0, zt + 0.16], [wx + Math.cos(a) * 0.08, Math.sin(a) * 0.08, zt + 0.15], 0.006, lin(0xc8a24a), { n: 6 }); }
        }
        return { probes: [{ name: 'height', x: 0, y: bj ? yb - 0.3 : 0, range: CK[s.kind].h }], surfaces: [], mount: 'floor', clearance: { front: 0.9, back: 0.9, side: 0 } };
      }
      default: {
        // craps: a tub on a base: walls, the felt bed sunk inside, the padded rail on top
        const zb = 0.72, wt = 0.12;
        box('base', 'oak', x0 + 0.15, x1 - 0.15, yf + 0.15, yb - 0.15, 0, zb - 0.1, N(0.012, 0), kW.map((v) => v * 0.7));
        box('bed', 'felt', x0 + wt - 0.004, x1 - wt + 0.004, yf + wt - 0.004, yb - wt + 0.004, zb - 0.104, zb, 0, kF, sharp);
        box('wall.0', 'oak', x0, x1, yf, yf + wt, zb - 0.104, H - 0.04, N(0.01, 0), kW);
        box('wall.1', 'oak', x0, x1, yb - wt, yb, zb - 0.104, H - 0.04, N(0.01, 0), kW);
        box('wall.2', 'oak', x0, x0 + wt, yf + wt - 0.004, yb - wt + 0.004, zb - 0.104, H - 0.041, N(0.01, 0), kW);
        box('wall.3', 'oak', x1 - wt, x1, yf + wt - 0.004, yb - wt + 0.004, zb - 0.104, H - 0.041, N(0.01, 0), kW);
        const rp = [[x0 + wt / 2, yf + wt / 2], [x1 - wt / 2, yf + wt / 2], [x1 - wt / 2, yb - wt / 2], [x0 + wt / 2, yb - wt / 2]];
        m.as('rail', 'leather', () => K.sweepPath(m, hi ? densPath(rp.map(([x, y]) => [x, y, H - 0.02]), true) : rp.map(([x, y]) => [x, y, H - 0.02]), hi ? K.circle(0.055, 10).map(([a, b]) => [a * 0.45, b]) : [[-0.025, -0.055], [0.025, -0.055], [0.025, 0.055], [-0.025, 0.055]], kRail, [0, 0, 1], { closed: true, miter: true, smooth: false }), { joint: true });
        if (hi) for (const [x, j] of [[x0 + 0.5, 0], [x1 - 0.5, 1]]) box('bed.mark.' + j, 'paper', x - 0.25, x + 0.25, -0.3, 0.3, zb - 0.002, zb + 0.002, 0, lin(0xf0eee8), sharp);
        return { probes, surfaces: [], mount: 'floor', clearance: { front: 0.9, back: 0.9, side: 0.6 } };
      }
    }
  }
})();
