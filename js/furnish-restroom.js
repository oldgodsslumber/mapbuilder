// Restroom fixtures for the furniture catalog (BACK_ROOMS_PLAN.md, A3). One family, `restroom`:
// the toilet (a close-coupled tank or a commercial flush valve; a washlet seat in Japan), the
// wall-hung urinal with its flush valve, the lavatory (wall-hung, pedestal, or a vanity with one to
// three basins), the mirror, the dispensers (paper towels or a hand dryer, and soap), the grab bars
// and paper holder, the toilet stall, the fold-down baby changer and the mop sink.
// Every piece is built at its real height off the floor (z 0 is the floor) with its back on the
// wall at +y; wall-hung ones are marked `wall`. Front toward -y. Loads after js/furnish-backroom.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish;
  const { lin } = MB.meshkit;
  const pick = F.pick;
  const SHARP = F.SHARP, K = MB.meshkit;
  const WALL = F.WALL;

  const RR = {
    toilet: { w: [0.36, 0.5], d: [0.68, 0.76], h: (s) => (s.flush === 'valve' ? [1.0, 1.1] : [0.74, 0.8]) },
    urinal: { w: [0.36, 0.46], d: [0.3, 0.36], h: [0.43, 0.61] },
    // (a corner basin: a quarter round w on each wall, so d is w)
    lavatory: { w: (s) => (s.basin === 'vanity' ? [0.6, 2.4] : s.basin === 'corner' ? [0.3, 0.4] : [0.45, 0.6]), d: (s) => (s.basin === 'vanity' ? [0.53, 0.6] : s.basin === 'corner' ? [s.w || 0.35, s.w || 0.35] : [0.43, 0.56]), h: [0.78, 0.86] },
    mirror: { w: [0.45, 1.8], d: [0.02, 0.03], h: [1.8, 2.0] },
    dispensers: { w: [0.5, 0.9], d: [0.1, 0.2], h: [1.3, 1.6] },
    grabbars: { w: [1.1, 1.4], d: [0.08, 0.1], h: [0.84, 0.91] },
    stall: { w: [0.86, 1.52], d: [1.45, 1.6], h: [1.75, 1.85] },
    changer: { w: [0.86, 0.9], d: [0.1, 0.12], h: [1.35, 1.4] },
    mopsink: { w: [0.6, 0.9], d: [0.6, 0.9], h: [0.25, 0.3] },
  };
  const rng = (k, s) => (typeof RR[s.kind][k] === 'function' ? RR[s.kind][k](s) : RR[s.kind][k]);
  const CHINA = { white: 0xf4f4f0, almond: 0xe8dcc4 };
  const METALS = { chrome: [F.CHROME, 'chrome'], stainless: [F.STEEL, 'stainless'], black: [0x2a2c30, 'powder'] };
  const PANEL = [0xd8d4c8, 0x8a8e92, 0x3a5a8a, 0x8a2a2a, 0xe8e4d8, 0x5a6a5a, 0x2a2c30];

  F.family({
    id: 'restroom', name: 'Restroom fixtures', kind: 'fixture',
    budget: (s) => ({ l0: { toilet: 9000, urinal: 5000, lavatory: 9000, mirror: 600, dispensers: 3000, grabbars: 2400, stall: 9000, changer: 1200, mopsink: 3000 }[s.kind], l1: { toilet: 600, urinal: 400, lavatory: 860, mirror: 100, dispensers: 300, grabbars: 300, stall: 300, changer: 120, mopsink: 300 }[s.kind] }),
    slots: {
      kind: Object.keys(RR),
      finish: ['white', 'almond'],
      metal: ['chrome', 'stainless', 'black'],
      flush: ['tank', 'valve'],
      seat: ['plain', 'washlet'],
      basin: ['wall', 'pedestal', 'vanity', 'corner'],
      dry: ['towels', 'dryer'],
      frame: ['framed', 'plain'],
    },
    dims: { w: (s) => rng('w', s), d: (s) => rng('d', s), h: (s) => rng('h', s) },
    rules(s) {
      const out = [], def = (k) => s[k] !== undefined && s.kind !== undefined;
      if (def('flush') && s.kind !== 'toilet' && s.flush !== 'tank') out.push('only toilets have a flush choice (tank as a placeholder)');
      if (def('seat') && s.seat === 'washlet' && !(s.kind === 'toilet' && s.flush === 'tank')) out.push('a washlet goes on a tank toilet');
      if (def('basin') && s.kind !== 'lavatory' && s.basin !== 'wall') out.push('only lavatories have a basin choice (wall as a placeholder)');
      if (def('dry') && s.kind !== 'dispensers' && s.dry !== 'towels') out.push('only dispensers dry hands (towels as a placeholder)');
      if (def('frame') && s.kind !== 'mirror' && s.frame !== 'framed') out.push('only mirrors are framed or plain (framed as a placeholder)');
      if (def('finish') && s.kind === 'mopsink' && s.finish !== 'white') out.push('a mop sink is molded stone (white as a placeholder)');
      return out;
    },
    styles: {
      diner: { kind: Object.keys(RR), finish: ['white'], metal: ['chrome', 'stainless'], flush: ['tank', 'valve'], seat: ['plain'], basin: ['wall', 'pedestal', 'vanity'], dry: ['towels', 'dryer'], frame: ['framed', 'plain'] },
      cafe: { kind: ['toilet', 'lavatory', 'mirror', 'dispensers', 'grabbars', 'changer'], finish: ['white'], metal: ['chrome', 'black'], flush: ['tank'], seat: ['plain'], basin: ['pedestal', 'vanity', 'wall'], dry: ['towels', 'dryer'], frame: ['framed', 'plain'] },
      konbini: { kind: ['toilet', 'lavatory', 'mirror', 'dispensers', 'grabbars', 'changer', 'mopsink'], finish: ['white'], metal: ['chrome', 'stainless'], flush: ['tank'], seat: ['washlet', 'plain'], basin: ['wall', 'vanity', 'corner'], dry: ['dryer', 'towels'], frame: ['plain', 'framed'] },
      staff: { kind: ['toilet', 'lavatory', 'mirror', 'dispensers', 'mopsink'], finish: ['white', 'almond'], metal: ['chrome', 'stainless'], flush: ['tank'], seat: ['plain'], basin: ['wall'], dry: ['towels'], frame: ['plain', 'framed'] },
      home: { kind: ['toilet', 'lavatory', 'mirror'], finish: ['white'], metal: ['chrome', 'black'], flush: ['tank'], seat: ['plain'], basin: ['wall', 'pedestal', 'vanity'], dry: ['towels'], frame: ['framed'] },
    },
    palette(s, r) {
      return { china: CHINA[s.finish], metal: METALS[s.metal][0], panel: pick(PANEL, r), top: pick([0xe8e4dc, 0x3a3a3c, 0xc8bca8, 0x8a8478], r), cab: pick([0x6a4a2a, 0xe8e4d8, 0x3a3c40, 0xb89a6a], r), seed: Math.floor(r() * 1e9) };
    },
    details(s) {
      return ({
        toilet: ['bowl', 'water', 'seat', s.flush !== 'valve' && 'lid', s.flush === 'valve' ? 'valve' : 'tank', s.flush === 'valve' ? 'valve.handle' : 'tank.lever', s.seat === 'washlet' && 'washlet'],
        urinal: ['bowl', 'drain', 'valve'],
        lavatory: [s.basin === 'vanity' ? 'cabinet' : 'basin', s.basin === 'vanity' && 'top', s.basin === 'vanity' && 'bowl', 'drain', 'faucet', s.basin === 'pedestal' && 'pedestal'],
        mirror: ['glass', s.frame === 'framed' && 'frame'],
        dispensers: [s.dry === 'dryer' ? 'dryer' : 'towels', 'soap'],
        grabbars: ['bar', 'flange', 'holder'],
        stall: ['pilaster', 'panel', 'door', 'door.latch', 'rail', 'panel.0.bracket'],
        changer: ['body', 'handle'],
        mopsink: ['basin', 'drain', 'faucet', 'hose'],
      })[s.kind];
    },
    build: (s, lod, m) => buildRestroom(s, lod, m),
  });

  // ---- cast china, for any piece with a toilet or a urinal in it (HT: F.homeTools; at x, front to back; z up) ----
  F.china = {
    // a floor toilet's bowl, open, water in it: hw half its width, zr its rim
    wc(HT, m, name, x, by0, by1, brx, zr, k) {
      const { loft, lathe, egg, N, hi } = Object.assign({ hi: HT.N(1, 0) === 1 }, HT), n = N(36, 8), R = (e, b, w, z) => egg(by0 + e, by1 - b, brx * w, n).map((p) => [x + p[0], p[1], z]);
      loft(name, 'china', [R(0.15, 0.03, 0.67, 0), R(0.145, 0.025, 0.69, 0.012), R(0.17, 0.045, 0.56, 0.05), R(0.18, 0.05, 0.52, 0.13), R(0.15, 0.04, 0.63, 0.2), R(0.08, 0.02, 0.83, 0.265), R(0.022, 0.004, 0.97, zr - 0.06), R(0, 0, 1, zr - 0.02), R(0.002, 0.002, 0.99, zr - 0.006), R(0.01, 0.01, 0.945, zr), R(0.04, 0.085, 0.77, zr), R(0.047, 0.092, 0.73, zr - 0.008), R(0.055, 0.105, 0.67, zr - 0.05), R(0.11, 0.14, 0.5, zr - 0.115), R(0.19, 0.17, 0.33, zr - 0.165)], k, { lo: [0, 3, 6, 7, 9, 10, -2, -1] });
      m.as('water', 'gloss', () => F.slab(m, { o: [x, 0, 0], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, egg(by0 + 0.155, by1 - 0.157, brx * 0.41, N(20, 6)), zr - 0.15, zr - 0.14, 0, lin(0xb8d0d8), { nE: 1, nT: 1 }), { sharp: true, joint: true });
      if (hi) for (const e of [-1, 1]) lathe(name + '.cap.' + (e > 0 ? 1 : 0), 'china', [x + e * brx * 0.6, by1 - 0.13, 0.011], [e * 0.3, 0, 1], [[0, 0.013], [0.012, 0.011], [0.018, 0.005]], 10, k);
    },
    // its public seat: a ring open at the front, about z
    openSeat(HT, m, name, x, y0, y1, hw, z, k) {
      const { egg, N } = HT, hi = N(1, 0) === 1, P = egg(y0, y1, hw, N(48, 16)), L = P.length, at = Math.round(L * 0.75), g = N(3, 1), path = Array.from({ length: L - 2 * g + 1 }, (_, i) => { const p = P[(at + g + i) % L]; return [x + p[0], p[1], z]; });
      m.as(name, 'plastic', () => K.sweepPath(m, path, K.rrect(0.0285, 0.0115, 0.0095, N(3, 1)), k, [1, 0, 0], { smooth: hi, scale: (i, q) => (hi && (i === 0 || i === q - 1) ? 0.82 : 1) }), { joint: true });
    },
    // one length of a counter (the i-th of n between x0 and x1) with an oval bowl hung under a hole in it; gives the
    // height of the stone's underside at the bowl (its floor is 0.123 below)
    counter(HT, { top, bowl, mat, x0, x1, y0, y1, i, n: nb, cx, cy, bx, by, z0, z1, kTop, k }) {
      const { loft, lift, ellipse, N } = HT;
      const a = x0 + ((x1 - x0) * i) / nb, b = x0 + ((x1 - x0) * (i + 1)) / nb, n = N(36, 8);
      // (its length of the top with the hole in it, the bowl hung under, its edge just inside the stone)
      const cs = [[b, y1], [a, y1], [a, y0], [b, y0]].map(([x, y]) => Math.atan2(y - cy, x - cx)), ang = [...Array.from({ length: n }, (_, j) => (j / n) * Math.PI * 2 - Math.PI), ...cs].sort((p, z) => p - z).filter((v, j, A) => cs.includes(v) || !cs.some((c) => Math.abs(c - v) < 0.05));
      const O = (e, z) => HT.rayRect(cx, cy, i ? a : a + e, i < nb - 1 ? b : b - e, y0 + e, y1, ang).map((p) => [p[0], p[1], z]), E = (q, z) => ang.map((t) => { const c = Math.cos(t), d = Math.sin(t), r = q / Math.hypot(c / bx, d / by); return [cx + c * r, cy + d * r, z]; });
      loft(top, mat, [E(1, z0), O(0, z0), O(0, z1 - 0.004), O(0.004, z1), E(1.02, z1), E(1, z1 - 0.004)], kTop, { loop: true, crease: [0, 1, 2, 3, 4], lo: [0, 1, 3, 4], as: { wall: true } });
      const el = (q, z) => lift(ellipse(cx, cy, bx * q, by * q, n), z), zu = z0 + 0.0004;
      loft(bowl, 'china', [el(0.3, zu - 0.135), el(0.66, zu - 0.127), el(0.92, zu - 0.075), el(1.015, zu - 0.014), el(1.07, zu - 0.012), el(1.07, zu), el(1.012, zu), el(0.985, zu - 0.012), el(0.88, zu - 0.07), el(0.62, zu - 0.115), el(0.2, zu - 0.123)], k, { lo: [0, 2, 5, 8, -1] });
      return zu;
    },
    // a wall urinal: a bowl standing out from the wall, its rim low in front and climbing both sides to the deck
    urinal(HT, name, x, yf, yb, hw, rim, high, k) {
      const { loft, egg, N } = HT;
      const n = N(44, 14), D = yb - yf, zb = rim - 0.2, up = (y) => { const t = Math.max(0, Math.min(1, ((y - yf) / D - 0.3) / 0.52)); return high * t * t * (3 - 2 * t); };
      const U = (e, b, w, z, climb) => { const P = egg(yf + 0.001 + e, yb - b, hw - w, n, 7), Q = egg(yf + 0.001, yb, hw, n, 7); return P.map((p, i) => [x + p[0], p[1], z + (climb ? up(Q[i][1]) : 0)]); };
      loft(name, 'china', [U(D * 0.42, 0, hw * 0.52, zb), U(D * 0.36, 0, hw * 0.4, zb + 0.012), U(D * 0.16, 0, hw * 0.14, zb + 0.07), U(D * 0.03, 0, hw * 0.02, rim - 0.07), U(0, 0, 0, rim - 0.03), U(0, 0, 0, rim - 0.012, 1), U(0.004, 0.003, 0.004, rim - 0.003, 1), U(0.013, 0.01, 0.012, rim, 1), U(0.026, 0.07, 0.024, rim, 1), U(0.034, 0.079, 0.032, rim - 0.008, 1), U(0.037, 0.082, 0.035, rim - 0.03), U(0.05, 0.088, 0.05, rim - 0.08), U(0.1, 0.115, 0.085, rim - 0.12), U(D * 0.44, D * 0.32, hw * 0.72, rim - 0.135)], k, { lo: [0, 2, 4, 5, 7, 8, 10, -1], as: { wall: true } });
    },
  };

  function buildRestroom(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod, corners } = T;
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kC = lin(s.colors.china), kM = lin(s.colors.metal), mM = METALS[s.metal][1], { kDark } = T, kWhite = lin(0xf0f0ec);
    // an upright prism: a convex outline in x, y (counter-clockwise) from z0 to z1, edges rounded r
    // a flush valve's head: its body across x at (y, z), r round, its handle reaching to x = -reach
    const valveHead = (y, z, r, rh, reach) => {
      lathe('valve.body', mM, [-0.06, y, z], [1, 0, 0], [[0, r], [0.12, r]], N(14, 6), kM);
      rod('valve.handle', mM, [-0.06, y, z], [-reach, y - 0.03, z], rh, kM, { n: N(8, 4) });
    };
    const prism = (name, mat, outline, z0, z1, r, k, as = {}) => T.prism(name, mat, outline, z0, z1, r, k, { step: 0.08, nE: 3, as });
    // an ellipse (cx, cy, rx, ry), or the half of it toward -y (back on the line y = cy)
    const ell = (cx, cy, rx, ry, n = N(36, 8)) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
    const half = (cx, cy, rx, ry, n = N(16, 6)) => { const p = Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI + (i / n) * Math.PI; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; }); return p; };
    // a faucet on a deck at (x, y, z): the body, a spout reaching forward, one lever
    const faucet = (name, x, y, z, reach = 0.12) => {
      lathe(name, mM, [x, y, z], [0, 0, 1], [[0, 0.028], [0.012, 0.024], [0.1, 0.018], [0.13, 0.016]], N(14, 6), kM);
      rod(name + '.spout', mM, [x, y - 0.004, z + 0.115], [x, y - reach, z + 0.1], 0.011, kM, { n: N(10, 4) });
      lathe(name + '.spout.tip', mM, [x, y - reach, z + 0.1], [0, 0, -1], [[0, 0.013], [0.02, 0.012]], N(10, 4), kM);
      rod(name + '.lever', mM, [x, y + 0.01, z + 0.13], [x, y + 0.075, z + 0.15], 0.006, kM, { n: N(8, 4) });
    };
    const HT = F.homeTools(m, hi), { loft, lift, egg } = HT; // (js/furnish-homekit.js)
    // a basin cast in one piece: its outline (counter-clockwise) from zb to zt drawn in at the foot by `foot` (but
    // not off a wall it stands against), an oval bowl let into its top `deep` deep
    const dish = (name, outline, cx, cy, rx, ry, zb, zt, foot, deep, k, corner) => {
      const Q = hi ? F.densify(outline, 0.045) : outline, dir = Q.map(([x, y]) => { const l = Math.hypot(x - cx, y - cy); return [(x - cx) / l, (y - cy) / l]; });
      const O = (e, z) => Q.map(([x, y], i) => [corner && x > x1 - 1e-4 ? x : x - dir[i][0] * e, y > yb - 1e-4 ? y : y - dir[i][1] * e, z]);
      const E = (q, z) => dir.map(([c, d]) => { const r = q / Math.hypot(c / rx, d / ry); return [cx + c * r, cy + d * r, z]; }), h = zt - zb;
      loft(name, 'china', [O(foot, zb), O(foot * 0.72, zb + h * 0.1), O(foot * 0.25, zb + h * 0.42), O(0.003, zb + h * 0.75), O(0, zt - 0.012), O(0.003, zt - 0.0035), O(0.011, zt), E(1.03, zt), E(1, zt - 0.003), E(0.965, zt - 0.014), E(0.9, zt - deep * 0.5), E(0.72, zt - deep * 0.86), E(0.45, zt - deep * 0.98), E(0.16, zt - deep)], k, { lo: [0, 2, 4, 6, 7, 10, -1], crease: [6], as: { wall: true } });
    };
    const strain = (name, x, y, z, r) => { lathe(name, 'chrome', [x, y, z - 0.001], [0, 0, 1], [[0, r], [0.0035, r], [0.005, r * 0.86]], N(16, 4), kM); if (hi) lathe(name, 'iron', [x, y, z + 0.0039], [0, 0, 1], [[0, r * 0.5], [0.0035, r * 0.5]], 10, kDark); };
    const probes = [];
    let meta = { mount: 'floor', clearance: { front: 0.6, back: 0, side: 0 } };
    switch (s.kind) {
      case 'toilet': {
        // the foot, the elongated bowl, the seat and lid (down), then the tank or the flush valve
        const seat = 0.43, valve = s.flush === 'valve', yT = valve ? yb - 0.03 : yb - 0.2, by0 = yf + 0.01, by1 = valve ? yb - 0.04 : yT + 0.04;
        const bcy = (by0 + by1) / 2, bry = (by1 - by0) / 2, brx = W / 2 - 0.01;
        const zr = seat - 0.045, n = N(36, 8), wl = s.seat === 'washlet', wy0 = (valve ? by1 : yT) - 0.15;
        // (one casting: the foot, the waist, out to the rim, over it and down inside to the water)
        F.china.wc(HT, m, 'bowl', 0, by0, by1, brx, zr, kC);
        if (!valve) box('bowl.deck', 'china', -0.115, 0.115, yT + 0.024, yb - 0.03, zr - 0.08, seat - 0.0585, N(0.018, 0), kC);
        // the seat: a public one is open at the front and has no lid; the others are a ring with the lid down on it
        const sy1 = wl ? wy0 - 0.004 : by1 - (valve ? 0.062 : 0.05), kSeat = valve && s.colors.seed % 3 === 0 ? kDark : kWhite;
        if (valve) {
          F.china.openSeat(HT, m, 'seat', 0, by0 + 0.026, sy1 - 0.026, brx - 0.028, zr + 0.0118, kSeat);
        } else {
          const S = (e, z) => lift(egg(by0 + 0.002 + e, sy1 - e, brx - 0.002 - e, n), z), I = (e, z) => lift(egg(by0 + 0.055 - e, sy1 - 0.07 + e, brx - 0.062 + e, n), z), zs = zr - 0.0003;
          loft('seat', 'plastic', [I(0.004, zs), S(0.005, zs), S(0, zs + 0.006), S(0, zs + 0.014), S(0.007, zs + 0.0205), I(0.007, zs + 0.0205), I(0, zs + 0.014), I(0, zs + 0.006)], kSeat, { loop: true, crease: [0, 1] });
          const V = (e, z) => lift(egg(by0 + 0.004 + e, sy1 - e, brx - 0.004 - e, n), z), zl = zr + 0.0212;
          loft('lid', 'plastic', [V(0.006, zl), V(0, zl + 0.004), V(0, zl + 0.011), V(0.006, zl + 0.017), V(0.03, zl + 0.0205), V(0.09, seat)], kSeat, { lo: [0, 2, -1] });
        }
        if (!wl && hi) for (const e of [-1, 1]) lathe('seat.hinge.' + (e > 0 ? 1 : 0), valve ? 'chrome' : 'plastic', [e * 0.07 - 0.016, sy1 + 0.004, zr + 0.0125], [1, 0, 0], [[0, 0.0115], [0.032, 0.0115]], 12, valve ? kM : kSeat);
        if (wl) {
          // the seat unit at the back of the bowl and its arm panel on the right
          box('washlet', 'plastic', -brx + 0.004, brx - 0.004, wy0, yT - 0.002, seat - 0.046, seat + 0.07, N(0.02, 0), kWhite);
          box('washlet.panel', 'plastic', brx - 0.008, brx + 0.045, wy0 - 0.2, wy0 + 0.06, seat - 0.03, seat + 0.05, N(0.01, 0), kWhite);
          if (hi) for (let i = 0; i < 3; i++) box('washlet.panel.button', 'plastic', brx + 0.005, brx + 0.03, wy0 - 0.17 + i * 0.05, wy0 - 0.14 + i * 0.05, seat + 0.048, seat + 0.054, 0, lin([0x3a6ac8, 0xc82a2a, 0x8a8e92][i]), SHARP);
        }
        if (!valve) {
          // the close-coupled tank, its lid, the trip lever on the left front
          const tw = Math.min(W / 2 - 0.005, 0.24);
          box('tank', 'china', -tw, tw, yT, yb - 0.012, seat - 0.06, H - 0.025, N(0.02, 0), kC);
          box('tank.lid', 'china', -tw - 0.008, tw + 0.008, yT - 0.008, yb - 0.004, H - 0.025, H, N(0.01, 0), kC);
          box('tank.lever', mM, -tw + 0.03, -tw + 0.07, yT - 0.012, yT + 0.002, H - 0.09, H - 0.07, N(0.004, 0), kM);
          probes.push({ name: 'tank top', x: 0, y: (yT + yb) / 2, range: [0.74, 0.8] });
        } else {
          // the flushometer: spud into the bowl's back, the valve body, the handle, the supply up to H
          const vy = yb - 0.07, vz = H - 0.26;
          rod('valve', mM, [0, vy, seat - 0.06], [0, vy, vz + 0.004], 0.016, kM, { n: N(12, 6) });
          valveHead(vy, vz + 0.03, 0.03, 0.008, 0.15);
          rod('valve.supply', mM, [0.05, vy, vz + 0.055], [0.05, vy, H - 0.02], 0.014, kM, { n: N(10, 6) });
          box('valve.flange', mM, 0.01, 0.09, yb - 0.01, yb, H - 0.08, H, N(0.003, 0), kM, WALL);
          rod('valve.arm', mM, [0.05, vy, H - 0.04], [0.05, yb - 0.008, H - 0.04], 0.012, kM, { n: N(10, 6) });
          probes.push({ name: 'valve top', size: 'h', value: H, range: [1.0, 1.1] });
        }
        probes.push({ name: 'seat height', x: brx - 0.03, y: bcy, range: [0.38, 0.48] });
        meta = { mount: 'floor', clearance: { front: 0.6, back: 0, side: 0.2 } };
        break;
      }
      case 'urinal': {
        // the back plate on the wall, the trough below the rim, wings up the sides, a drain, the valve
        const rim = H, zb = rim - 0.2, zt = rim + 0.5;
        F.china.urinal(HT, 'bowl', 0, yf, yb, W / 2 - 0.002, rim, zt - rim, kC);
        strain('drain', 0, (yf + D * 0.44 + yb - D * 0.32) / 2, rim - 0.135, Math.min(0.034, D * 0.1));
        const vz = zt + 0.12;
        rod('valve', mM, [0, yb - 0.042, zt - 0.015], [0, yb - 0.042, vz - 0.024], 0.014, kM, { n: N(12, 6) });
        valveHead(yb - 0.042, vz, 0.028, 0.007, 0.14);
        rod('valve.arm', mM, [0.05, yb - 0.028, vz], [0.05, yb - 0.004, vz], 0.013, kM, { n: N(10, 6), as: { wall: true } });
        probes.push({ name: 'rim height', size: 'h', value: rim, range: [0.43, 0.61] });
        meta = { wall: true, mount: 'wall', clearance: { front: 0.75, back: 0, side: 0.15 } };
        break;
      }
      case 'lavatory': {
        const rim = H;
        if (s.basin === 'vanity') {
          // the cabinet on a toe kick, a stone top with a splash, one to three basins
          const top = 0.03, kCab = lin(s.colors.cab), kTop = lin(s.colors.top);
          box('cabinet.kick', 'plastic', x0 + 0.04, x1 - 0.04, yf + 0.07, yb - 0.01, 0, 0.1, 0, kDark, SHARP);
          // (hollow, for the bowls: two sides, a front, a floor)
          { const g = { grain: [0, 0, 1] }; for (const [a, b] of [[x0 + 0.01, x0 + 0.028], [x1 - 0.028, x1 - 0.01]]) box('cabinet', 'maple', a, b, yf + 0.03, yb - 0.005, 0.1, rim - top, N(0.003, 0), kCab, g); box('cabinet', 'maple', x0 + 0.0275, x1 - 0.0275, yf + 0.0312, yf + 0.049, 0.1, rim - top, 0, kCab, Object.assign({}, g, SHARP)); box('cabinet', 'maple', x0 + 0.0275, x1 - 0.0275, yf + 0.0485, yb - 0.006, 0.1, 0.118, 0, kCab, SHARP); }
          const nd = Math.max(1, Math.round((W - 0.02) / 0.5)), dw = (W - 0.02) / nd;
          if (hi) for (let i = 0; i < nd; i++) {
            const a = x0 + 0.01 + i * dw;
            box('cabinet.door', 'maple', a + 0.004, a + dw - 0.004, yf + 0.018, yf + 0.032, 0.11, rim - top - 0.01, 0.003, kCab.map((v) => v * 0.94), { grain: [0, 0, 1] });
            box('cabinet.pull', mM, a + dw / 2 - 0.05, a + dw / 2 + 0.05, yf + 0.006, yf + 0.0185, rim - top - 0.08, rim - top - 0.068, 0.003, kM);
          }
          box('top.splash', 'granite', x0, x1, yb - 0.02, yb, rim, rim + 0.1, N(0.003, 0), kTop, WALL);
          const nb = W > 1.6 ? 3 : W > 1.1 ? 2 : 1;
          for (let i = 0; i < nb; i++) {
            const cx = x0 + (W * (i + 0.5)) / nb, cy = (yf + yb) / 2 - 0.02;
            const zu = F.china.counter(HT, { top: 'top.' + i, bowl: 'bowl.' + i, mat: 'granite', x0, x1, y0: yf, y1: yb, i, n: nb, cx, cy, bx: Math.min(0.21, W / nb / 2 - 0.06), by: 0.16, z0: rim - top, z1: rim, kTop, k: kC });
            strain('drain.' + i, cx, cy, zu - 0.123, 0.022);
            faucet('faucet.' + i, cx, yb - 0.06, rim, 0.13);
          }
        } else if (s.basin === 'corner') {
          // a small hand basin in the corner of the back wall (+y) and the right wall (+x): a quarter
          // round W on each wall, a small round bowl in it, a small faucet in the corner aiming out
          // along the diagonal, the trap under the bowl into the back wall. (Round it a quarter turn
          // to put it in the left corner: it is the same either way round.)
          const bz = rim - 0.13, cx = x1, cy = yb, n = N(12, 4), dg = [-Math.SQRT1_2, -Math.SQRT1_2, 0];
          // (counter-clockwise from the corner: along the back wall to -x, round the arc to the right wall)
          const outline = [[cx, cy], ...Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI + (i / n) * (Math.PI / 2); return [cx + W * Math.cos(a), cy + W * Math.sin(a)]; })];
          const bo = W * 0.44, br = W * 0.27, bcx = cx - bo, bcy = cy - bo;
          dish('basin', outline, bcx, bcy, br, br, bz, rim, W * 0.2, 0.09, kC, true);
          strain('drain', bcx, bcy, rim - 0.09, 0.016);
          // the faucet: a short body, a spout out over the bowl, a lever back toward the corner
          const fo = 0.05, fx = cx - fo, fy = cy - fo, reach = Math.max(0.05, bo - fo - 0.01);
          lathe('faucet', mM, [fx, fy, rim], [0, 0, 1], [[0, 0.02], [0.01, 0.017], [0.075, 0.013], [0.095, 0.012]], N(12, 6), kM);
          rod('faucet.spout', mM, [fx - 0.003, fy - 0.003, 0.085 + rim], [fx + dg[0] * reach, fy + dg[1] * reach, rim + 0.075], 0.008, kM, { n: N(8, 4) });
          lathe('faucet.spout.tip', mM, [fx + dg[0] * reach, fy + dg[1] * reach, rim + 0.075], [0, 0, -1], [[0, 0.0095], [0.014, 0.009]], N(8, 4), kM);
          rod('faucet.lever', mM, [fx, fy, rim + 0.093], [fx + 0.022, fy + 0.022, rim + 0.11], 0.005, kM, { n: N(6, 4) });
          // the trap: down from the drain, back into the wall
          rod('trap', mM, [bcx, bcy, bz + 0.004], [bcx, bcy, bz - 0.16], 0.014, kM, { n: N(10, 4) });
          rod('trap.arm', mM, [bcx, bcy - 0.01, bz - 0.15], [bcx, yb - 0.003, bz - 0.15], 0.012, kM, { n: N(10, 4), as: { wall: true } });
        } else {
          // a rounded basin, the bowl let into its top, the faucet at the back
          const bz = rim - 0.17;
          dish('basin', half(0, yb, W / 2, D), 0, yb - D * 0.56, W * 0.35, D * 0.3, bz, rim, 0.085, 0.125, kC);
          strain('drain', 0, yb - D * 0.56, rim - 0.125, 0.02);
          faucet('faucet', 0, yb - 0.07, rim, 0.12);
          if (s.basin === 'pedestal') lathe('pedestal', 'china', [0, yb - D * 0.45, 0], [0, 0, 1], [[0, 0.13], [0.04, 0.1], [bz * 0.6, 0.085], [bz + 0.012, 0.12]], N(20, 8), kC);
          else {
            // the trap under a wall-hung basin
            rod('trap', mM, [0, yb - D * 0.55, bz + 0.004], [0, yb - D * 0.55, bz - 0.2], 0.016, kM, { n: N(10, 4) });
            rod('trap.arm', mM, [0, yb - D * 0.55 - 0.012, bz - 0.19], [0, yb - 0.003, bz - 0.19], 0.016, kM, { n: N(10, 4), as: { wall: true } });
          }
        }
        probes.push({ name: 'rim height', size: 'h', value: rim, range: [0.78, 0.86] });
        meta = s.basin === 'vanity' || s.basin === 'pedestal' ? { mount: 'floor', clearance: { front: 0.75, back: 0, side: 0 } } : { wall: true, mount: 'wall', clearance: { front: 0.75, back: 0, side: 0 } };
        if (s.basin === 'pedestal') meta.wall = true;
        // (in the corner of the back wall and the right wall: both are walls)
        if (s.basin === 'corner') Object.assign(meta, { corner: true, clearance: { front: 0.5, back: 0, side: 0 } });
        break;
      }
      case 'mirror': {
        // over a basin: bottom at 0.97, the top at H
        const z0 = 0.97, fr = s.frame === 'framed' ? 0.03 : 0;
        box('glass', 'mirror', x0 + fr, x1 - fr, yb - 0.006, yb, z0 + fr, H - fr, N(0.0025, 0), lin(0xe8ecee), WALL);
        // a plain mirror hangs on four clips
        if (!fr && hi) for (const [x, z] of [[x0 + 0.12, z0], [x1 - 0.12, z0], [x0 + 0.12, H], [x1 - 0.12, H]]) box('glass.clip', mM, x - 0.02, x + 0.02, yb - 0.011, yb, z - 0.012, z + 0.012, 0.003, kM, WALL);
        if (fr) {
          box('frame.b', mM, x0, x1, yf, yb, z0, z0 + fr, N(0.003, 0), kM, WALL);
          box('frame.t', mM, x0, x1, yf, yb, H - fr, H, N(0.003, 0), kM, WALL);
          box('frame.l', mM, x0, x0 + fr, yf, yb, z0 + fr, H - fr, N(0.003, 0), kM, WALL);
          box('frame.r', mM, x1 - fr, x1, yf, yb, z0 + fr, H - fr, N(0.003, 0), kM, WALL);
        }
        probes.push({ name: 'top', size: 'h', value: H, range: [1.8, 2.0] }, { name: 'width', size: 'w', value: W, range: [0.45, 1.8] });
        meta = { wall: true, mount: 'wall', clearance: { front: 0, back: 0, side: 0 } };
        break;
      }
      case 'dispensers': {
        // the towel dispenser (or the hand dryer) at the +x end, the soap at the -x end
        const kBody = lin(s.metal === 'black' ? 0x2a2c30 : F.STEEL), bm = s.metal === 'black' ? 'powder' : 'stainless';
        if (s.dry === 'dryer') {
          const dx = x1 - 0.14, z0 = 1.02;
          box('dryer', bm, dx - 0.13, dx + 0.13, yb - Math.min(D, 0.17), yb, z0, z0 + 0.26, N(0.04, 0), kBody, WALL);
          lathe('dryer.nozzle', bm, [dx, yb - 0.1, z0 + 0.005], [0, 0, -1], [[0, 0.035], [0.05, 0.028]], N(14, 6), kBody);
        } else {
          const dx = x1 - 0.15, z0 = H - 0.38;
          box('towels', bm, dx - 0.14, dx + 0.14, yb - Math.min(D, 0.1), yb, z0, z0 + 0.37, N(0.01, 0), kBody, WALL);
          if (hi) box('towels.slot', 'plastic', dx - 0.1, dx + 0.1, yb - Math.min(D, 0.1) - 0.003, yb - Math.min(D, 0.1) + 0.01, z0 + 0.015, z0 + 0.035, 0, kDark, SHARP);
          if (hi) box('towels.window', 'plastic', dx - 0.03, dx + 0.03, yb - Math.min(D, 0.1) - 0.003, yb - Math.min(D, 0.1) + 0.01, z0 + 0.08, z0 + 0.28, 0, kDark, SHARP);
        }
        const sx = x0 + 0.08, sz = 1.02;
        box('soap', 'plastic', sx - 0.06, sx + 0.06, yb - 0.1, yb, sz, sz + 0.2, N(0.012, 0), kWhite, WALL);
        if (hi) box('soap.push', 'plastic', sx - 0.035, sx + 0.035, yb - 0.11, yb - 0.095, sz + 0.03, sz + 0.09, N(0.004, 0), lin(s.metal === 'black' ? 0x2a2c30 : 0x8a8e92));
        probes.push({ name: 'top', size: 'h', value: H, range: [1.3, 1.6] });
        meta = { wall: true, mount: 'wall', clearance: { front: 0.5, back: 0, side: 0 } };
        break;
      }
      case 'grabbars': {
        // the side bar 1.07 long at H, a paper holder below it at 0.65
        const bz = H, by = yb - 0.045, bx0 = x0 + 0.03, bx1 = Math.min(x1 - 0.03, bx0 + 1.07);
        rod('bar', mM, [bx0 - 0.01, by, bz], [bx1 + 0.01, by, bz], 0.019, kM, { n: N(14, 6) });
        for (const [x, q] of [[bx0, 0], [bx1, 1]]) {
          rod('flange.' + q + '.arm', mM, [x, by, bz], [x, yb - 0.004, bz], 0.019, kM, { n: N(14, 6), as: { wall: true } });
          if (hi) lathe('flange.' + q, mM, [x, yb, bz], [0, -1, 0], [[0, 0.038], [0.008, 0.034]], N(16, 6), kM, WALL);
        }
        const hx = (bx0 + bx1) / 2 + 0.15, hz = 0.65;
        box('holder', mM, hx - 0.13, hx + 0.13, yb - 0.09, yb, hz - 0.01, hz + 0.08, N(0.012, 0), kM, WALL);
        // the paper rolls in it, showing under the hood
        lathe('holder.roll', 'paper', [hx - 0.12, yb - 0.055, hz - 0.045], [1, 0, 0], [[0, 0.05], [0.24, 0.05]], N(16, 8), kWhite);
        probes.push({ name: 'bar height', size: 'h', value: H, range: [0.84, 0.91] });
        meta = { wall: true, mount: 'wall', clearance: { front: 0, back: 0, side: 0 } };
        break;
      }
      case 'stall': {
        // pilasters at the front corners floor to H on shoes, side panels 0.3 off the floor to the
        // back wall (on brackets), the door between the pilasters, closed, its headrail above
        const kP = lin(s.colors.panel), pt = 0.025, pw = 0.1, z0 = 0.3, zt = H;
        for (const [x, q] of [[x0, 0], [x1 - pt, 1]]) {
          box('pilaster.' + q, 'gloss', x, x + pt, yf, yf + pw, 0.1, zt, N(0.004, 0), kP);
          box('pilaster.' + q + '.shoe', mM, x - 0.006, x + pt + 0.006, yf - 0.006, yf + pw + 0.006, 0, 0.1, N(0.003, 0), kM);
          box('panel.' + q, 'gloss', x, x + pt, yf + pw + 0.004, yb - 0.02, z0, zt - 0.05, N(0.004, 0), kP);
          box('panel.' + q + '.bracket', mM, q ? x - 0.03 : x + pt, q ? x : x + pt + 0.03, yb - 0.02, yb, z0 + 0.4, z0 + 0.45, 0, kM, { as: { wall: true, sharp: true } });
          box('panel.' + q + '.bracket.top', mM, q ? x - 0.03 : x + pt, q ? x : x + pt + 0.03, yb - 0.02, yb, zt - 0.3, zt - 0.25, 0, kM, { as: { wall: true, sharp: true } });
          box('panel.' + q + '.clip', mM, x - 0.003, x + pt + 0.003, yf + pw - 0.003, yf + pw + 0.03, z0 + 0.3, z0 + 0.36, 0, kM, SHARP);
        }
        const dx0 = x0 + pt + 0.008, dx1 = x1 - pt - 0.008;
        box('door', 'gloss', dx0, dx1, yf + 0.03, yf + 0.03 + pt, z0, zt - 0.05, N(0.004, 0), kP);
        for (const z of [z0 + 0.2, zt - 0.3]) box('door.hinge', mM, dx0 - 0.0085, dx0 + 0.05, yf + 0.025, yf + 0.06, z, z + 0.12, 0, kM, SHARP);
        box('door.latch', mM, dx1 - 0.07, dx1 - 0.01, yf + 0.015, yf + 0.03, z0 + 0.72, z0 + 0.82, 0.002, kM);
        box('door.hook', mM, dx1 - 0.2, dx1 - 0.18, yf + 0.0555, yf + 0.08, zt - 0.4, zt - 0.36, 0.002, kM);
        if (hi) {
          // the boards bound in metal, pressed fields in them; bolts, a pull, the lock's red or green, a bin on one side
          const kE = lin(0xb8bcc0), kF = kP.map((v) => v * 0.8), y0 = yf + pw + 0.004, y1 = yb - 0.02, zb = zt - 0.05, J = { as: { sharp: true, joint: true } };
          for (const [x, q] of [[x0, 0], [x1 - pt, 1]]) {
            const e = (a, b, c, d, u = 0.0025) => box('panel.' + q + '.edge', 'aluminum', x - u, x + pt + u, a, b, c, d, 0, kE, J), ym = (y0 + y1) / 2, zm = (z0 + zb) / 2;
            e(y0 + 0.0004, y1 - 0.0004, z0 + 0.0004, z0 + 0.016); e(y0 + 0.0004, y1 - 0.0004, zb - 0.016, zb - 0.0004); e(y0 + 0.0004, y0 + 0.014, z0 + 0.0156, zb - 0.0156);
            for (const [a, b] of [[y0 + 0.09, ym - 0.035], [ym + 0.035, y1 - 0.09]]) for (const [c, d] of [[z0 + 0.09, zm - 0.035], [zm + 0.035, zb - 0.09]]) box('panel.' + q + '.field', 'gloss', x - 0.0042, x + pt + 0.0042, a, b, c, d, 0, kF, J);
            for (const z of [z0 + 0.425, zt - 0.275]) lathe('panel.' + q + '.bolt', mM, [q ? x - 0.016 : x + pt + 0.016, yb - 0.0196, z], [0, -1, 0], [[0, 0.008], [0.004, 0.007], [0.0055, 0.003]], 8, kM);
            for (const z of [0.03, 0.07]) lathe('pilaster.' + q + '.screw', mM, [x + pt / 2, yf - 0.0056, z], [0, -1, 0], [[0, 0.005], [0.0032, 0.0035]], 7, kM);
          }
          const yd = yf + 0.03, dz = zt - 0.05, de = (a, b, c, d) => box('door.edge', 'aluminum', a, b, yd - 0.0025, yd + pt + 0.0025, c, d, 0, kE, J), fd = (c, d, k = kF, mt = 'gloss', n = 'door.field') => box(n, mt, dx0 + 0.075, dx1 - 0.075, yd - 0.0042, yd + pt + 0.0042, c, d, 0, k, J);
          de(dx0 + 0.0004, dx0 + 0.013, z0 + 0.0004, dz - 0.0004); de(dx1 - 0.013, dx1 - 0.0004, z0 + 0.0004, dz - 0.0004); de(dx0 + 0.0126, dx1 - 0.0126, z0 + 0.0004, z0 + 0.013); de(dx0 + 0.0126, dx1 - 0.0126, dz - 0.013, dz - 0.0004);
          fd(z0 + 0.03, z0 + 0.25, kM, mM, 'door.kick'); fd(z0 + 0.32, z0 + 0.66); fd(z0 + 0.88, dz - 0.085);
          for (const z of [z0 + 0.2, zt - 0.3]) { rod('door.hinge', mM, [dx0 - 0.001, yf + 0.023, z - 0.004], [dx0 - 0.001, yf + 0.023, z + 0.124], 0.0065, kM, { n: 10 }); for (const v of [0.03, 0.09]) lathe('door.hinge.screw', mM, [dx0 + 0.032, yf + 0.0254, z + v], [0, -1, 0], [[0, 0.0055], [0.0034, 0.004]], 8, kM); }
          const xl = dx1 - 0.04, zl = z0 + 0.77; lathe('door.tell', 'gloss', [xl, yf + 0.0154, zl + 0.016], [0, -1, 0], [[0, 0.015], [0.0034, 0.014]], 14, lin(0x2f8a4a)); lathe('door.knob', mM, [xl, yd + pt - 0.0004, zl], [0, 1, 0], [[0, 0.028], [0.005, 0.026], [0.007, 0.01], [0.022, 0.012], [0.026, 0.009]], 14, kM);
          rod('door.pull', mM, [xl - 0.07, yd - 0.03, zl - 0.08], [xl - 0.07, yd - 0.03, zl + 0.08], 0.0065, kM, { n: 9 }); for (const g of [-1, 1]) rod('door.pull', mM, [xl - 0.07, yd + 0.001, zl + g * 0.07], [xl - 0.07, yd - 0.03, zl + g * 0.07], 0.0055, kM, { n: 8 });
          rod('door.hook', mM, [dx1 - 0.19, yf + 0.078, zt - 0.375], [dx1 - 0.19, yf + 0.115, zt - 0.35], 0.0055, kM, { n: 8 }); lathe('door.hook.tip', 'rubber', [dx1 - 0.19, yf + 0.113, zt - 0.352], [0, 0.83, 0.56], [[0, 0.008], [0.008, 0.009], [0.013, 0.005]], 9, lin(0x2a2a2c));
          box('bin', mM, x0 + pt - 0.001, x0 + pt + 0.1, yb - 0.98, yb - 0.74, 0.46, 0.72, 0.006, kM); box('bin.lid', mM, x0 + pt - 0.0005, x0 + pt + 0.106, yb - 0.985, yb - 0.735, 0.706, 0.73, 0.005, kM.map((v) => v * 0.9)); box('bin.plate', 'plastic', x0 + pt + 0.0985, x0 + pt + 0.103, yb - 0.91, yb - 0.81, 0.56, 0.62, 0, kWhite, SHARP);
          for (const x of [x0 + 0.004, x1 - 0.004]) { const g = x < 0 ? 1 : -1; box('rail.cap', 'plastic', x - 0.003, x + 0.003, yf + pw / 2 - 0.019, yf + pw / 2 + 0.019, zt + 0.001, zt + 0.039, 0.0, lin(0x3a3c40), SHARP); void g; }
        }
        rod('rail', 'aluminum', [x0 + 0.004, yf + pw / 2, zt + 0.02], [x1 - 0.004, yf + pw / 2, zt + 0.02], 0.02, lin(0xc8ccd0), { n: N(4, 4) });
        probes.push({ name: 'top', size: 'h', value: H, range: [1.75, 1.85] });
        meta = { wall: true, mount: 'floor', clearance: { front: 0.9, back: 0, side: 0 } };
        break;
      }
      case 'changer': {
        // folded up: a shallow body on the wall, its handle at the top, a pictogram plate
        const z0 = 0.8;
        box('body', 'plastic', x0, x1, yb - D, yb, z0, H, N(0.025, 0), lin(0xe8e6e0), WALL);
        box('body.recess', 'plastic', x0 + 0.06, x1 - 0.06, yb - D - 0.004, yb - D + 0.01, z0 + 0.12, H - 0.12, N(0.003, 0), lin(0xd0cec8));
        box('handle', 'plastic', -0.12, 0.12, yb - D - 0.025, yb - D + 0.01, H - 0.07, H - 0.035, N(0.006, 0), lin(0x8a8e92));
        probes.push({ name: 'top', size: 'h', value: H, range: [1.35, 1.4] });
        meta = { wall: true, mount: 'wall', clearance: { front: 0.9, back: 0, side: 0 } };
        break;
      }
      default: {
        // a molded stone floor basin, the drain, a service faucet on the wall, its hose into the basin
        const t = 0.05, kS = lin(0xe4e0d8), zb = 0.04;
        box('basin', 'terrazzo', x0 + t - 0.01, x1 - t + 0.01, yf + t - 0.01, yb - t + 0.01, 0, zb, N(0.006, 0), kS);
        box('basin.f', 'terrazzo', x0, x1, yf, yf + t, 0, H, N(0.01, 0), kS);
        box('basin.b', 'terrazzo', x0, x1, yb - t, yb, 0, H, N(0.01, 0), kS);
        box('basin.l', 'terrazzo', x0 + 0.0005, x0 + t, yf + t, yb - t, 0.0005, H - 0.004, N(0.01, 0), kS);
        box('basin.r', 'terrazzo', x1 - t, x1 - 0.0005, yf + t, yb - t, 0.0005, H - 0.004, N(0.01, 0), kS);
        if (hi) lathe('drain', 'iron', [0, 0, zb], [0, 0, 1], [[0, 0.05], [0.004, 0.05]], N(16, 6), lin(0x6a6e72));
        const fz = 0.9;
        box('faucet.flange', mM, -0.12, 0.12, yb - 0.012, yb, fz - 0.03, fz + 0.03, N(0.004, 0), kM, WALL);
        lathe('faucet', mM, [0, yb - 0.012, fz], [0, -1, 0], [[0, 0.02], [0.08, 0.02], [0.1, 0.016]], N(12, 6), kM);
        if (hi) for (const sx of [-1, 1]) lathe('faucet.handle.' + (sx > 0 ? 1 : 0), mM, [sx * 0.09, yb - 0.012, fz], [0, -1, 0], [[0, 0.016], [0.05, 0.016], [0.055, 0.03], [0.07, 0.03]], N(10, 6), kM);
        const hx = 0, hy = yb - 0.1, hz0 = fz - 0.055;
        m.as('hose', 'rubber', () => MB.meshkit.sweepPath(m, hi ? [[hx, hy, hz0], [hx, hy - 0.04, fz - 0.18], [hx + 0.05, hy - 0.08, 0.45], [hx + 0.08, hy - 0.12, zb + 0.13], [hx + 0.12, hy - 0.2, zb + 0.012]] : [[hx, hy, hz0], [hx + 0.08, hy - 0.12, zb + 0.13], [hx + 0.12, hy - 0.2, zb + 0.012]], MB.meshkit.circle(0.016, N(8, 4)), lin(0x3a6a4a), [1, 0, 0]), { joint: true });
        for (const sx of [-1, 1]) rod('faucet.riser.' + (sx > 0 ? 1 : 0), mM, [sx * 0.1, yb - 0.02, fz], [sx * 0.1, yb - 0.02, H - 0.01], 0.011, kM, { n: N(8, 4) });
        rod('faucet.spout', mM, [0, yb - 0.106, fz - 0.008], [hx, hy, fz - 0.06], 0.012, kM, { n: N(8, 4) });
        probes.push({ name: 'curb height', size: 'h', value: H, range: [0.25, 0.3] });
        meta = { mount: 'floor', clearance: { front: 0.6, back: 0, side: 0 } };
      }
    }
    return Object.assign(meta, { probes });
  }
})();
