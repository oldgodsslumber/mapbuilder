// Kitchen kit for the furniture catalog (BACK_ROOMS_PLAN.md, A4). One family, `kitchen`: the
// stainless worktable, the three-compartment sink, the hand sink, the range (burners over an oven,
// its backguard and shelf), the reach-in fridge, the sandwich prep table, the door-type dish machine
// and the front of a walk-in cooler. The griddle, fryer and hood stay in `equipment`.
// Back toward the wall at +y, front toward -y. Loads after js/furnish-restroom.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish;
  const { lin } = MB.meshkit;
  const pick = F.pick;
  const SHARP = F.SHARP;
  const WALL = F.WALL;

  const KK = {
    worktable: { w: [0.76, 2.44], d: [0.61, 0.91], h: [0.86, 0.91] },
    sink3: { w: [1.5, 3.0], d: [0.6, 0.76], h: [1.1, 1.2] },
    handsink: { w: [0.3, 0.45], d: [0.3, 0.4], h: [0.84, 0.88] },
    range: { w: [0.6, 1.5], d: [0.76, 0.86], h: [1.4, 1.5] },
    reachin: { w: [0.7, 2.1], d: [0.76, 0.86], h: [2.0, 2.1] },
    prepfridge: { w: [1.2, 1.8], d: [0.76, 0.86], h: [0.98, 1.1] },
    dishmachine: { w: [0.64, 0.7], d: [0.7, 0.76], h: [1.5, 1.7] },
    walkin: { w: [1.8, 3.0], d: [0.1, 0.15], h: [2.2, 2.4] },
    icemaker: { w: [0.56, 0.76], d: [0.6, 0.8], h: [1.6, 2.0] },
    mixer: { w: [0.5, 0.7], d: [0.7, 0.95], h: [1.2, 1.5] },
    stockpot: { w: [0.46, 0.95], d: [0.5, 0.6], h: [0.8, 1.0] },
    convection: { w: [0.95, 1.02], d: [0.9, 1.05], h: [1.4, 1.8] },
    panrack: { w: [0.51, 0.56], d: [0.66, 0.71], h: [1.7, 1.78] },
    wok: { w: [0.9, 1.6], d: [0.8, 0.95], h: [1.1, 1.2] },
    bins: { w: [0.33, 0.4], d: [0.7, 0.76], h: [0.7, 0.74] },
  };
  const FOOD = [0xc83a2a, 0x4a8a3a, 0xe8d8a8, 0xf0c83a, 0x6a3a2a, 0xe8e4dc, 0x8a2a4a];

  F.family({
    id: 'kitchen', name: 'Kitchen kit', kind: 'equipment',
    budget: (s) => ({
      l0: { worktable: 6000, sink3: 9000, handsink: 4000, range: 16000, reachin: 6000, prepfridge: 9000, dishmachine: 5000, walkin: 3000, icemaker: 6000, mixer: 8000, stockpot: 8000, convection: 12000, panrack: 24000, wok: 12000, bins: 3000 }[s.kind],
      l1: { worktable: 500, sink3: 800, handsink: 400, range: 1200, reachin: 800, prepfridge: 700, dishmachine: 400, walkin: 300, icemaker: 400, mixer: 600, stockpot: 600, convection: 900, panrack: 900, wok: 900, bins: 300 }[s.kind],
    }),
    slots: { kind: Object.keys(KK), splash: ['splash', 'none'], doors: ['full', 'half'], lid: ['closed', 'open'] },
    dims: { w: (s) => KK[s.kind].w, d: (s) => KK[s.kind].d, h: (s) => KK[s.kind].h },
    rules(s) {
      const out = [], def = (k) => s[k] !== undefined && s.kind !== undefined;
      if (def('splash') && s.kind !== 'worktable' && s.splash !== 'splash') out.push('only a worktable has a splash choice (splash as a placeholder)');
      if (def('doors') && s.kind !== 'reachin' && s.doors !== 'full') out.push('only a reach-in has half doors (full as a placeholder)');
      if (def('lid') && s.kind !== 'prepfridge' && s.lid !== 'closed') out.push('only a prep table has a lid (closed as a placeholder)');
      return out;
    },
    styles: {
      diner: { kind: ['worktable', 'sink3', 'handsink', 'range', 'reachin', 'prepfridge', 'dishmachine', 'walkin', 'icemaker', 'convection', 'panrack'], splash: ['splash', 'none'], doors: ['full', 'half'], lid: ['closed', 'open'] },
      cafe: { kind: ['worktable', 'sink3', 'handsink', 'reachin', 'prepfridge', 'dishmachine', 'icemaker', 'convection'], splash: ['splash', 'none'], doors: ['full', 'half'], lid: ['closed', 'open'] },
      konbini: { kind: ['handsink', 'reachin', 'walkin', 'worktable'], splash: ['none', 'splash'], doors: ['full'], lid: ['closed'] },
      bakery: { kind: ['worktable', 'sink3', 'handsink', 'reachin', 'mixer', 'panrack', 'bins', 'convection', 'walkin'], splash: ['splash', 'none'], doors: ['full', 'half'], lid: ['closed'] },
      noodle: { kind: ['worktable', 'sink3', 'handsink', 'reachin', 'stockpot', 'icemaker', 'prepfridge', 'walkin'], splash: ['splash', 'none'], doors: ['full', 'half'], lid: ['closed', 'open'] },
      takeout: { kind: ['worktable', 'sink3', 'handsink', 'reachin', 'wok', 'stockpot', 'icemaker', 'prepfridge', 'bins'], splash: ['splash', 'none'], doors: ['full', 'half'], lid: ['closed', 'open'] },
      bar: { kind: ['handsink', 'sink3', 'icemaker', 'reachin', 'worktable', 'dishmachine', 'walkin'], splash: ['splash', 'none'], doors: ['full', 'half'], lid: ['closed'] },
    },
    palette(s, r) { return { panel: pick([0xf0f0ec, 0xc8ccd0, 0xe8e6e0], r), seed: Math.floor(r() * 1e9) }; },
    details(s) {
      return ({
        worktable: ['top', 'top.edge', 'leg', 'foot', 'shelf', s.splash === 'splash' && 'splash'],
        sink3: ['bowl', 'drainboard', 'splash', 'faucet', 'leg', 'foot'],
        handsink: ['bowl', 'splash', 'faucet', 'towels', 'soap'],
        range: ['body', 'door', 'door.0.handle', 'knob', 'grate', 'burner', 'backguard', 'shelf', 'leg'],
        reachin: ['body', 'door', 'door.0.handle', 'door.0.hinge', 'grille', 'leg'],
        prepfridge: ['body', 'door', 'board', 'rail', 'pan', 'lid', 'leg'],
        dishmachine: ['base', 'hood', 'hood.handle', 'panel', 'motor', 'leg'],
        walkin: ['panel', 'door', 'door.handle', 'door.hinge', 'door.kick', 'display'],
        icemaker: ['leg', 'bin', 'bin.door', 'bin.door.handle', 'head', 'head.grille'],
        mixer: ['base', 'column', 'head', 'bowl', 'yoke', 'hook', 'guard', 'dough', 'switch'],
        stockpot: ['leg', 'frame', 'knob', 'grate', 'burner', 'pot', 'pot.0.handle', 'broth'],
        convection: ['leg', 'oven', 'oven.0.door', 'oven.0.window', 'oven.0.handle', 'oven.0.panel', 'oven.0.knob'],
        panrack: ['upright', 'frame', 'runner', 'pan', 'caster'],
        wok: ['body', 'deck', 'trough', 'ring', 'wok', 'wok.0.handle', 'splash', 'faucet', 'lever', 'leg'],
        bins: ['body', 'lid', 'caster', 'label'],
      })[s.kind];
    },
    build: (s, lod, m) => buildKitchen(s, lod, m),
  });

  function buildKitchen(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod, corners, knob } = T, R = F.rng(s.colors.seed | 0);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kS = lin(F.STEEL), kSd = lin(0xb8bcc0), { kDark } = T, kWhite = lin(0xf0f0ec);
    const probes = [];
    // round legs on bullet feet, from the floor to z, at the given (x, y) points
    const legs = (pts, z, r = 0.019) => pts.forEach(([x, y], i) => {
      lathe('foot.' + i, 'stainless', [x, y, 0], [0, 0, 1], [[0, r * 0.6], [0.012, r + 0.004], [0.045, r + 0.004]], N(12, 6), kS);
      rod('leg.' + i, 'stainless', [x, y, 0.04], [x, y, z], r, kS, { n: N(12, 6) });
    });
    const legPts = (ax0, ax1, ay0, ay1) => {
      const n = ax1 - ax0 > 1.9 ? 3 : 2, out = [];
      for (let i = 0; i < n; i++) { const x = ax0 + ((ax1 - ax0) * i) / (n - 1); out.push([x, ay0], [x, ay1]); }
      return out;
    };
    // an open stainless tub (a sink bowl): floor and four walls, x a..b, y c..d, z e..f
    const tub = (name, a, b, c, d, e, f, t = 0.004) => T.openBox(name, 'stainless', a, b, c, d, e, f, kSd, { t });
    // a gooseneck faucet standing at (x, y, z): the body, the neck arching forward, two wrist levers
    const goose = (name, x, y, z, reach) => {
      lathe(name, 'chrome', [x, y, z], [0, 0, 1], [[0, 0.025], [0.06, 0.02], [0.08, 0.016]], N(12, 6), kS);
      const pts = [[x, y, z + 0.07], [x, y, z + 0.26], [x, y - reach * 0.35, z + 0.33], [x, y - reach * 0.8, z + 0.3], [x, y - reach, z + 0.2]];
      if (hi) m.as(name + '.neck', 'chrome', () => MB.meshkit.sweepPath(m, pts, MB.meshkit.circle(0.011, 10), kS, [1, 0, 0]), { joint: true });
      else { rod(name + '.neck', 'chrome', pts[0], pts[2], 0.011, kS); rod(name + '.neck', 'chrome', [pts[2][0], pts[2][1] - 0.006, pts[2][2]], pts[4], 0.011, kS); }
      for (const sx of [-1, 1]) rod(name + '.lever.' + (sx > 0 ? 1 : 0), 'chrome', [x + sx * 0.016, y, z + 0.05], [x + sx * 0.1, y - 0.03, z + 0.07], 0.006, kS, { n: N(8, 4) });
    };
    let meta = { mount: 'floor', clearance: { front: 0.9, back: 0, side: 0 } };
    switch (s.kind) {
      case 'icemaker':
      case 'mixer':
      case 'stockpot':
      case 'convection':
      case 'panrack':
      case 'wok':
      case 'bins':
        return buildMore(s, lod, m, { T, R, legs, legPts, kS, kSd, kDark, kWhite, N, hi });
      case 'worktable': {
        const zt = H, t = 0.04, ins = 0.05;
        box('top', 'stainless', x0, x1, yf + 0.02, yb, zt - t, zt, N(0.003, 0), kS);
        rod('top.edge', 'stainless', [x0 + 0.002, yf + 0.02, zt - 0.02], [x1 - 0.002, yf + 0.02, zt - 0.02], 0.02, kS, { n: N(12, 6) });
        if (s.splash === 'splash') box('splash', 'stainless', x0, x1, yb - 0.02, yb, zt, zt + 0.12, N(0.003, 0), kS, WALL);
        const pts = legPts(x0 + ins, x1 - ins, yf + ins + 0.02, yb - ins);
        legs(pts, zt - t + 0.004);
        // the undershelf on the legs, 0.25 up
        box('shelf', 'stainless', x0 + ins - 0.019, x1 - ins + 0.019, yf + ins + 0.001, yb - ins + 0.019, 0.24, 0.26, N(0.003, 0), kSd);
        // a cutting board on the top, sometimes
        if (hi && R() < 0.6) box('top.board', 'plastic', x0 + 0.1, x0 + 0.1 + Math.min(0.6, W - 0.2), yf + 0.1, yf + 0.5, zt, zt + 0.015, 0.003, kWhite);
        probes.push({ name: 'top height', x: x1 - 0.05, y: 0, range: [0.86, 0.91] });
        break;
      }
      case 'sink3': {
        // drainboards at both ends, three bowls between, the splash behind, faucets on the splash
        const rim = 0.9, db = Math.min(0.6, (W - 1.2) / 2), bw = (W - 2 * db) / 3, bd0 = yf + 0.06, bd1 = yb - 0.08, bz = rim - 0.3;
        for (const [a, b, q] of [[x0, x0 + db, 0], [x1 - db, x1, 1]]) {
          box('drainboard.' + q, 'stainless', a, b, yf, yb - 0.02, rim - 0.04, rim, N(0.003, 0), kS);
          // the raised edge round the drainboard's outer end
          box('drainboard.' + q + '.lip', 'stainless', q ? b - 0.03 : a, q ? b : a + 0.03, yf, yb - 0.02, rim, rim + 0.04, N(0.003, 0), kS);
        }
        for (let i = 0; i < 3; i++) {
          const a = x0 + db + i * bw, b = a + bw;
          tub('bowl.' + i, a + 0.004, b - 0.004, bd0, bd1, bz, rim, 0.004);
          if (hi && i === 0) box('bowl.0.water', 'gloss', a + 0.0085, b - 0.0085, bd0 + 0.0085, bd1 - 0.0085, bz + 0.004, rim - 0.14, 0, lin(0x7a8a8a), SHARP);
        }
        // the deck round the bowls: front and back strips, a divider top between bowls
        box('bowl.front', 'stainless', x0 + db, x1 - db, yf, bd0, rim - 0.04, rim, N(0.003, 0), kS);
        box('bowl.back', 'stainless', x0 + db, x1 - db, bd1, yb - 0.02, rim - 0.04, rim, N(0.003, 0), kS);
        box('splash', 'stainless', x0, x1, yb - 0.02, yb, rim - 0.04, H - 0.01, N(0.003, 0), kS, WALL);
        box('splash.top', 'stainless', x0 + 0.002, x1 - 0.002, yb - 0.05, yb - 0.003, H - 0.02, H, N(0.003, 0), kS);
        for (let i = 0; i < 2; i++) {
          const x = x0 + db + bw * (i * 2 + 1) / 2 + (i ? bw / 2 : bw / 2);
          lathe('faucet.' + i, 'chrome', [x, yb - 0.02, rim + 0.12], [0, -1, 0], [[0, 0.03], [0.06, 0.025]], N(12, 6), kS);
          rod('faucet.' + i + '.spout', 'chrome', [x, yb - 0.075, rim + 0.12], [x, yb - 0.3, rim + 0.16], 0.012, kS, { n: N(10, 4) });
          for (const sx of [-1, 1]) knob('faucet.' + i + '.handle.' + (sx > 0 ? 1 : 0), x + sx * 0.07, yb - 0.02, rim + 0.15, kS, 0.02);
        }
        legs(legPts(x0 + 0.06, x1 - 0.06, yf + 0.06, yb - 0.08), rim - 0.04 + 0.004);
        probes.push({ name: 'rim', x: x0 + db / 2, y: 0, range: [0.88, 0.92] });
        meta = { mount: 'floor', clearance: { front: 0.9, back: 0, side: 0.1 } };
        break;
      }
      case 'handsink': {
        // a small bowl hung on the wall, its splash, a gooseneck; the towel and soap dispensers above
        const rim = H, bz = rim - 0.16;
        tub('bowl', x0, x1, yf, yb - 0.02, bz, rim, 0.006);
        box('splash', 'stainless', x0, x1, yb - 0.02, yb, bz, rim + 0.25, N(0.003, 0), kS, WALL);
        goose('faucet', 0, yb - 0.045, rim + 0.04, 0.12);
        box('faucet.deck', 'stainless', x0 + 0.01, x1 - 0.01, yb - 0.08, yb - 0.02, rim + 0.0, rim + 0.04, N(0.003, 0), kS);
        rod('bowl.drain', 'stainless', [0, (yf + yb) / 2, bz + 0.002], [0, (yf + yb) / 2, bz - 0.15], 0.02, kS, { n: N(10, 4) });
        rod('bowl.drain.arm', 'stainless', [0, (yf + yb) / 2 + 0.01, bz - 0.14], [0, yb, bz - 0.14], 0.02, kS, { n: N(10, 4), as: { wall: true } });
        const tz = rim + 0.4;
        box('towels', 'stainless', -0.14, 0.14, yb - 0.1, yb, tz, tz + 0.37, N(0.01, 0), kS, WALL);
        if (hi) box('towels.slot', 'plastic', -0.1, 0.1, yb - 0.103, yb - 0.09, tz + 0.015, tz + 0.035, 0, kDark, SHARP);
        box('soap', 'plastic', x1 + 0.04, x1 + 0.16, yb - 0.1, yb, rim + 0.3, rim + 0.5, N(0.012, 0), kWhite, WALL);
        probes.push({ name: 'rim', size: 'h', value: H, range: [0.84, 0.88] });
        meta = { wall: true, mount: 'wall', clearance: { front: 0.6, back: 0, side: 0 } };
        break;
      }
      case 'range': {
        // legs, the body, oven doors, the knob rail, grates and burners, the backguard and shelf
        const zt = 0.91, zl = 0.15, nO = W > 1.05 ? 2 : 1, ow = W / nO, nb = Math.max(2, Math.round(W / 0.3)), bpw = W / nb;
        legs(corners(x0 + 0.06, x1 - 0.06, yf + 0.08, yb - 0.08).map(([x, y]) => [x, y]), zl + 0.004, 0.024);
        box('body', 'stainless', x0, x1, yf + 0.058, yb, zl, zt - 0.06, N(0.004, 0), kS);
        for (let i = 0; i < nO; i++) {
          const a = x0 + i * ow + 0.02, b = a + ow - 0.04;
          box('door.' + i, 'stainless', a, b, yf + 0.035, yf + 0.06, zl + 0.08, zt - 0.17, N(0.004, 0), kSd);
          T.barPull('door.' + i + '.handle', [a + 0.06, yf - 0.02, zt - 0.22], [b - 0.06, yf - 0.02, zt - 0.22], [0, 0.057, 0], 0.012, 0.009, kS);
          box('door.' + i + '.kick', 'stainless', a, b, yf + 0.05, yf + 0.06, zl, zl + 0.08, N(0.003, 0), kSd);
        }
        // the manifold rail with a knob per burner, and the oven knobs
        box('rail', 'stainless', x0, x1, yf, yf + 0.06, zt - 0.14, zt - 0.06, N(0.004, 0), kS);
        for (let i = 0; i < nb * 2 + nO; i++) knob('knob.' + i, x0 + (W * (i + 0.5)) / (nb * 2 + nO), yf, zt - 0.1, kDark, 0.018);
        // the top: a drip tray, grates over pairs of burners
        box('top', 'stainless', x0, x1, yf, yb - 0.1, zt - 0.06, zt - 0.03, N(0.003, 0), kSd);
        const gy0 = yf + 0.04, gy1 = yb - 0.12;
        for (let i = 0; i < nb; i++) {
          const a = x0 + i * bpw + 0.01, b = a + bpw - 0.02;
          for (const [cy, j] of [[gy0 + (gy1 - gy0) * 0.27, 0], [gy0 + (gy1 - gy0) * 0.73, 1]]) lathe('burner.' + i + '.' + j, 'iron', [(a + b) / 2, cy, zt - 0.03], [0, 0, 1], [[0, 0.06], [0.015, 0.055], [0.025, 0.035]], N(14, 6), kDark);
          // the grate: a frame of iron bars and three bars across (L1: one slab)
          if (!hi) { box('grate.' + i, 'iron', a, b, gy0, gy1, zt - 0.005, zt, 0, kDark, SHARP); continue; }
          box('grate.' + i, 'iron', a, b, gy0, gy0 + 0.015, zt - 0.03, zt, 0.002, kDark);
          box('grate.' + i, 'iron', a, b, gy1 - 0.015, gy1, zt - 0.03, zt, 0.002, kDark);
          box('grate.' + i, 'iron', a, a + 0.015, gy0 + 0.015, gy1 - 0.015, zt - 0.03, zt - 0.001, 0.002, kDark);
          box('grate.' + i, 'iron', b - 0.015, b, gy0 + 0.015, gy1 - 0.015, zt - 0.03, zt - 0.001, 0.002, kDark);
          for (const f of [0.35, 0.65]) { const x = a + (b - a) * f; box('grate.' + i, 'iron', x - 0.006, x + 0.006, gy0 + 0.015, gy1 - 0.015, zt - 0.012, zt - 0.002, 0, kDark, SHARP); }
        }
        // backguard to H with the overshelf
        box('backguard', 'stainless', x0, x1, yb - 0.1, yb, zt - 0.06, H - 0.3, N(0.004, 0), kS, WALL);
        box('backguard.riser', 'stainless', x0, x1, yb - 0.04, yb, H - 0.3, H, N(0.003, 0), kS, WALL);
        box('shelf', 'stainless', x0, x1, yb - 0.3, yb - 0.04, H - 0.04, H, N(0.003, 0), kS);
        probes.push({ name: 'cook top', x: x0 + 0.005, y: yf + 0.1, range: [0.85, 0.89] });
        meta = { mount: 'floor', clearance: { front: 1.0, back: 0, side: 0.15 } };
        break;
      }
      case 'reachin': {
        // the body on legs, one to three doors (or six halves), each with its handle and hinges
        const zl = 0.15, zg = H - 0.18, nd = W > 1.5 ? 3 : W > 1.0 ? 2 : 1, dw = W / nd, half = s.doors === 'half';
        legs(corners(x0 + 0.06, x1 - 0.06, yf + 0.08, yb - 0.06).map(([x, y]) => [x, y]), zl + 0.004, 0.024);
        box('body', 'stainless', x0, x1, yf + 0.04, yb, zl, H, N(0.004, 0), kS);
        box('grille', 'stainless', x0 + 0.01, x1 - 0.01, yf + 0.025, yf + 0.04, zg, H - 0.02, N(0.002, 0), kSd);
        if (hi) for (let z = zg + 0.03; z < H - 0.04; z += 0.03) box('grille.slot', 'iron', x0 + 0.05, x1 - 0.05, yf + 0.022, yf + 0.026, z, z + 0.012, 0, kDark, SHARP);
        const rows = half ? [[zl + 0.02, (zl + zg) / 2 - 0.005], [(zl + zg) / 2 + 0.005, zg - 0.02]] : [[zl + 0.02, zg - 0.02]];
        let id = 0;
        for (let i = 0; i < nd; i++) for (const [c, d] of rows) {
          const a = x0 + i * dw + 0.008, b = a + dw - 0.016, hx = i % 2 ? a + 0.05 : b - 0.05, hz = half ? (c + d) / 2 : 1.1;
          box('door.' + id, 'stainless', a, b, yf, yf + 0.04, c, d, N(0.004, 0), kS);
          T.barPull('door.' + id + '.handle', [hx, yf - 0.035, hz - 0.15], [hx, yf - 0.035, hz + 0.15], [0, 0.037, 0], 0.012, 0.009, kS);
          const hgx = i % 2 ? b - 0.02 : a + 0.02;
          for (const z of [c + 0.06, d - 0.1]) box('door.' + id + '.hinge', 'chrome', hgx - 0.015, hgx + 0.015, yf - 0.01, yf + 0.005, z, z + 0.05, N(0.003, 0), kS);
          id++;
        }
        if (hi) box('display', 'plastic', x1 - 0.2, x1 - 0.08, yf + 0.015, yf + 0.0245, zg + 0.04, zg + 0.08, 0, lin(0x2a6a3a), SHARP);
        probes.push({ name: 'height', size: 'h', value: H, range: [2.0, 2.1] });
        break;
      }
      case 'prepfridge': {
        // the base on legs, two or three doors, the cutting board, the cold rail with pans, the lid
        const zl = 0.15, zb = 0.86, nd = W > 1.5 ? 3 : 2, dw = W / nd, ry0 = yb - 0.34;
        legs(corners(x0 + 0.06, x1 - 0.06, yf + 0.08, yb - 0.06).map(([x, y]) => [x, y]), zl + 0.004, 0.024);
        box('body', 'stainless', x0, x1, yf + 0.04, yb, zl, zb, N(0.004, 0), kS);
        for (let i = 0; i < nd; i++) {
          const a = x0 + i * dw + 0.008, b = a + dw - 0.016;
          box('door.' + i, 'stainless', a, b, yf + 0.005, yf + 0.04, zl + 0.03, zb - 0.06, N(0.004, 0), kS);
          T.barPull('door.' + i + '.handle', [a + 0.06, yf - 0.025, zb - 0.1], [b - 0.06, yf - 0.025, zb - 0.1], [0, 0.032, 0], 0.011, 0.008, kS);
        }
        box('board', 'plastic', x0 + 0.01, x1 - 0.01, yf + 0.02, ry0, zb, zb + 0.013, N(0.003, 0), kWhite);
        box('rail', 'stainless', x0, x1, ry0, yb, zb, H - 0.06, N(0.004, 0), kS);
        // the pans in the rail: a row of 1/6 pans of food, tops a little below the rail's
        const np = Math.max(4, Math.floor((W - 0.06) / 0.17)), pw = (W - 0.06) / np;
        for (let i = 0; i < np; i++) {
          const a = x0 + 0.03 + i * pw;
          if (hi) box('pan.' + i, 'food', a + 0.004, a + pw - 0.004, ry0 + 0.03, yb - 0.06, H - 0.07, H - 0.06 + 0.004, 0, lin(pick(FOOD, R)), SHARP);
        }
        if (s.lid === 'open') {
          // the lid swung up and back against its stop
          T.tslab('lid', 'stainless', x0 + 0.004, x1 - 0.004, [0, yb - 0.03, H - 0.06], [0, yb - 0.015, H + 0.27], 0.03, kS);
        } else {
          T.prism('lid', 'stainless', [[x0, ry0], [x1, ry0], [x1, yb], [x0, yb]], H - 0.06, H, 0.01, kS, { slab: { top: () => 0 } });
        }
        probes.push({ name: 'board height', x: 0, y: yf + 0.1, range: [0.86, 0.885] });
        break;
      }
      case 'dishmachine': {
        // the base cabinet on legs, the hood (down) with its lifting handle, the panel, the motor box
        const zl = 0.15, zb = 0.86, zh = H - 0.15;
        legs(corners(x0 + 0.05, x1 - 0.05, yf + 0.05, yb - 0.05).map(([x, y]) => [x, y]), zl + 0.004, 0.022);
        box('base', 'stainless', x0, x1, yf + 0.02, yb, zl, zb, N(0.004, 0), kSd);
        box('hood', 'stainless', x0 - 0.01, x1 + 0.01, yf, yb, zb, zh, N(0.006, 0), kS);
        rod('hood.handle', 'chrome', [x0 - 0.03, yf - 0.04, zh - 0.05], [x1 + 0.03, yf - 0.04, zh - 0.05], 0.014, kS, { n: N(10, 4) });
        for (const sx of [-1, 1]) rod('hood.handle.arm', 'chrome', [sx * (W / 2 + 0.03), yf - 0.034, zh - 0.05], [sx * (W / 2 + 0.008), yf + 0.1, zh - 0.12], 0.012, kS, { n: N(8, 4) });
        box('panel', 'plastic', x0 + 0.08, x1 - 0.08, yf + 0.008, yf + 0.025, zl + 0.5, zl + 0.62, N(0.003, 0), kDark);
        box('motor', 'stainless', x0 + 0.08, x1 - 0.08, yf + 0.15, yb - 0.05, zh, H, N(0.004, 0), kSd);
        probes.push({ name: 'height', size: 'h', value: H, range: [1.5, 1.7] });
        meta = { mount: 'floor', clearance: { front: 0.9, back: 0, side: 0.6 } };
        break;
      }
      default: {
        // the walk-in's front: insulated panels with seams, the door, its hardware, a strip at the
        // floor, the temperature display over the door
        const kP = lin(s.colors.panel), dw = 0.91, dh = 2.0, dx0 = x1 - dw - 0.3 < x0 + 0.3 ? -dw / 2 : x1 - dw - 0.3, dx1 = dx0 + dw;
        const np = Math.max(2, Math.round(W / 1.15)), pw = W / np;
        // the panels round the door: left of it, right of it, over it
        box('panel.l', 'powder', x0, dx0 - 0.05, yf, yb, 0, H, N(0.004, 0), kP);
        box('panel.r', 'powder', dx1 + 0.05, x1, yf, yb, 0, H, N(0.004, 0), kP);
        box('panel.top', 'powder', dx0 - 0.05, dx1 + 0.05, yf, yb, dh + 0.06, H, N(0.004, 0), kP);
        // the door frame (a heater strip), the door
        box('panel.frame', 'stainless', dx0 - 0.05, dx0, yf - 0.004, yb - 0.02, 0, dh + 0.06, N(0.003, 0), kS);
        box('panel.frame', 'stainless', dx1, dx1 + 0.05, yf - 0.004, yb - 0.02, 0, dh + 0.06, N(0.003, 0), kS);
        box('panel.frame', 'stainless', dx0 - 0.0499, dx1 + 0.0499, yf - 0.004, yb - 0.02, dh, dh + 0.06, N(0.003, 0), kS);
        box('door', 'powder', dx0 - 0.002, dx1 + 0.002, yf - 0.03, yf + 0.02, 0.012, dh - 0.004, N(0.006, 0), kP);
        box('door.kick', 'stainless', dx0 + 0.01, dx1 - 0.01, yf - 0.034, yf - 0.026, 0.02, 0.32, N(0.002, 0), kS);
        for (const z of [0.3, 1.0, 1.7]) box('door.hinge', 'chrome', dx0 - 0.04, dx0 + 0.09, yf - 0.05, yf - 0.026, z, z + 0.14, N(0.006, 0), kS);
        box('door.handle', 'chrome', dx1 - 0.2, dx1 - 0.03, yf - 0.07, yf - 0.03, 1.0, 1.1, N(0.008, 0), kS);
        box('door.handle.lock', 'chrome', dx1 - 0.09, dx1 - 0.03, yf - 0.05, yf - 0.03, 0.92, 1.0, N(0.004, 0), kS);
        // the seams of the panel joints (a hair proud)
        if (hi) for (let i = 1; i < np; i++) { const x = x0 + i * pw; if (x > dx0 - 0.1 && x < dx1 + 0.1) continue; box('panel.seam', 'iron', x - 0.002, x + 0.002, yf - 0.0015, yf + 0.004, 0.005, H - 0.005, 0, kSd, SHARP); }
        box('display', 'plastic', (dx0 + dx1) / 2 - 0.08, (dx0 + dx1) / 2 + 0.08, yf - 0.02, yf + 0.002, dh + 0.12, dh + 0.2, N(0.003, 0), kDark);
        if (hi) box('display.face', 'plastic', (dx0 + dx1) / 2 - 0.05, (dx0 + dx1) / 2 + 0.01, yf - 0.023, yf - 0.019, dh + 0.14, dh + 0.18, 0, lin(0xc83a2a), SHARP);
        probes.push({ name: 'height', size: 'h', value: H, range: [2.2, 2.4] });
        meta = { mount: 'floor', clearance: { front: 1.2, back: 0, side: 0 }, door: { x: (dx0 + dx1) / 2, w: dw } };
      }
    }
    return Object.assign(meta, { probes });
  }

  // ---- the kinds added by BACK_ROOMS_AUDIT.md: ice machine, mixer, stock-pot range, convection
  // oven, sheet-pan rack, wok range, ingredient bins
  function buildMore(s, lod, m, c) {
    const { T, R, legs, kS, kSd, kDark, kWhite, N, hi } = c, { box, lathe, rod, knob, corners } = T, K = MB.meshkit;
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const probes = [{ name: 'height', size: 'h', value: H, range: KK[s.kind].h }];
    const PANE = { as: { sharp: true, solid: false } };
    // an open vessel (a bowl, a pot, a wok) at centre c: its outer profile [[s, r]] and a wall t
    // thick inside it, the rim a ring; a closed lathe at its widest at L1
    const vessel = (name, mat, ctr, prof, t, n, k) => {
      if (!hi) { lathe(name, mat, ctr, [0, 0, 1], prof, n, k); return; }
      const top = prof[prof.length - 1][0], inner = prof.slice().reverse().map(([sv, r]) => [Math.max(t, Math.min(sv, top)), Math.max(0.001, r - t)]);
      inner[inner.length - 1][0] = t;
      m.as(name, mat, () => K.revolve(m, ctr, [0, 0, 1], [...prof, ...inner], n, k, [true, true]), { joint: true });
    };
    // a caster (a puck under a fork) at (x, y), the fork up to z; L1 one block
    const caster = (name, x, y, z) => {
      if (!hi) { box(name, 'rubber', x - 0.03, x + 0.03, y - 0.03, y + 0.03, 0, z, 0, T.kRub, SHARP); return; }
      lathe(name, 'rubber', [x, y, 0], [0, 0, 1], [[0, 0.024], [0.01, 0.03], [0.04, 0.03], [0.05, 0.024]], 12, T.kRub);
      box(name + '.fork', 'chrome', x - 0.024, x + 0.024, y - 0.02, y + 0.02, 0.049, z, 0.003, kS, { as: { joint: true } });
    };
    switch (s.kind) {
      case 'icemaker': {
        // the bin on legs, its door hinged at the top; the cuber head on the bin, its grille
        const zl = 0.15, zh = H - 0.55;
        legs(corners(x0 + 0.05, x1 - 0.05, yf + 0.07, yb - 0.05).map(([x, y]) => [x, y]), zl + 0.004, 0.022);
        box('bin', 'stainless', x0, x1, yf + 0.02, yb, zl, zh, N(0.006, 0), kS);
        box('bin.door', 'stainless', x0 + 0.05, x1 - 0.05, yf, yf + 0.02, zh - 0.4, zh - 0.05, N(0.004, 0), kSd);
        T.barPull('bin.door.handle', [x0 + 0.12, yf - 0.03, zh - 0.1], [x1 - 0.12, yf - 0.03, zh - 0.1], [0, 0.032, 0], 0.011, 0.008, kS);
        box('head', 'stainless', x0, x1, yf + 0.01, yb, zh, H, N(0.006, 0), kS);
        box('head.grille', 'plastic', x0 + 0.03, x1 - 0.03, yf, yf + 0.01, zh + 0.05, H - 0.05, N(0.003, 0), lin(0x5a5e62));
        if (hi) for (let z = zh + 0.08; z < H - 0.08; z += 0.035) box('head.grille.slot', 'plastic', x0 + 0.06, x1 - 0.06, yf - 0.003, yf, z, z + 0.015, 0, kDark, SHARP);
        return { mount: 'floor', clearance: { front: 0.9, back: 0, side: 0 }, probes };
      }
      case 'mixer': {
        // a floor mixer: the base, the column at the back, the head over the bowl; the bowl lifted
        // on its yoke, dough in it, the hook down from the head, the guard ring under the head
        const kM = lin(pick([0xb8bcc0, 0xe8e6e0, 0x8a8e92], R)), rb = Math.min(0.2, W / 2 - 0.05, (D - 0.37) / 2), hb = rb * 1.9;
        const cw = Math.min(0.15, W / 2 - 0.06), hw = Math.min(W / 2, rb + 0.03), yc = yb - 0.32, cy = yc - rb - 0.04, zh = H - 0.3, zbt = zh - 0.12, zb0 = zbt - hb;
        box('base', 'powder', x0, x1, yf, yb, 0, 0.1, N(0.01, 0), kM);
        box('column', 'powder', -cw, cw, yc, yb - 0.02, 0.1, zh, N(0.02, 0), kM);
        box('head', 'powder', -hw, hw, Math.min(cy - rb, yf + 0.12), yb - 0.02, zh, H, N(0.03, 0), kM);
        knob('switch', hw, yb - 0.15, zh + 0.15, kDark, 0.022, [1, 0, 0]);
        if (hi) vessel('bowl', 'stainless', [0, cy, zb0], [[0, rb * 0.55], [hb * 0.25, rb * 0.95], [hb * 0.4, rb], [hb, rb]], 0.005, 24, kS);
        else lathe('bowl', 'stainless', [0, cy, zb0], [0, 0, 1], [[0, rb + 0.021], [hb + 0.036, rb + 0.021]], 12, kS);
        // the yoke: a bar across the column's front, arms forward to the bowl's sides
        const zy = zb0 + hb * 0.55;
        const yy = hi ? yc - 0.04 : yc - 0.018;
        box('yoke', 'powder', -(rb + 0.03), rb + 0.03, yy, yc, zy, zy + 0.05, N(0.006, 0), kM, { as: { joint: true } });
        const ai = hi ? rb - 0.006 : rb + 0.017;
        for (const sx of [-1, 1]) box('yoke.arm.' + (sx > 0 ? 1 : 0), 'powder', sx < 0 ? -(rb + 0.03) : ai, sx < 0 ? -ai : rb + 0.03, cy - 0.04, yy, zy, zy + 0.05, N(0.006, 0), kM, { as: { joint: true } });
        if (hi) {
          lathe('dough', 'food', [0, cy, zb0 + 0.005], [0, 0, 1], [[0, rb * 0.55 - 0.006], [hb * 0.25 - 0.005, rb * 0.95 - 0.006], [hb * 0.32, rb * 0.97 - 0.006], [hb * 0.36, rb * 0.6], [hb * 0.38, 0.02]], 20, lin(0xe8d8b0));
          m.as('hook', 'stainless', () => K.sweepPath(m, [[0, cy, zh + 0.004], [0, cy, zbt - 0.02], [0.04, cy, zb0 + hb * 0.55], [-0.03, cy + 0.02, zb0 + hb * 0.45], [0.0, cy - 0.03, zb0 + hb * 0.385]], K.circle(0.011, 10), kS, [1, 0, 0]), { joint: true });
          m.as('guard', 'chrome', () => K.torus(m, [0, cy, zbt + 0.03], [0, 0, 1], rb + 0.015, 0.006, 32, 6, kS), { joint: true });
          for (const sx of [-1, 1]) { const gx = sx * (rb + 0.015) * Math.SQRT1_2, gy = cy + (rb + 0.015) * Math.SQRT1_2; rod('guard.post.' + (sx > 0 ? 1 : 0), 'chrome', [gx, gy, zbt + 0.03], [gx, gy, zh + 0.004], 0.006, kS, { n: 6 }); }
        } else box('hook', 'stainless', -0.012, 0.012, cy - 0.012, cy + 0.012, zbt + 0.036, zh + 0.004, 0, kS, { as: { joint: true, sharp: true } });
        return { mount: 'floor', clearance: { front: 0.8, back: 0, side: 0.1 }, probes };
      }
      case 'stockpot': {
        // a low stock-pot range: legs, a frame with a knob per burner, an iron grate over each burner,
        // a big pot of broth on each
        const n = W > 0.75 ? 2 : 1, cw = W / n, rp = Math.min(0.2, cw / 2 - 0.035, D / 2 - 0.04), zt = Math.min(0.6, H - rp * 1.5), ph = H - zt;
        legs(corners(x0 + 0.05, x1 - 0.05, yf + 0.05, yb - 0.05).map(([x, y]) => [x, y]), 0.154, 0.022);
        box('frame', 'stainless', x0, x1, yf, yb, 0.15, zt - 0.03, N(0.006, 0), kS);
        for (let i = 0; i < n; i++) {
          // (the pot's center snapped to the millimeter, so no ring vertex sits on the checker's rounding edge)
          const cx = Math.round((x0 + cw * (i + 0.5)) * 1000) / 1000, a = cx - cw / 2 + 0.02, b = cx + cw / 2 - 0.02, ga = yf + 0.03, gb = yb - 0.03;
          knob('knob.' + i, cx, yf, zt - 0.12, kDark, 0.022);
          if (hi) lathe('burner.' + i, 'iron', [cx, 0, zt - 0.03], [0, 0, 1], [[0, 0.11], [0.008, 0.1], [0.014, 0.06]], N(16, 6), kDark);
          if (hi) {
            box('grate.' + i, 'iron', a, b, ga, ga + 0.018, zt - 0.03, zt, 0.002, kDark);
            box('grate.' + i, 'iron', a, b, gb - 0.018, gb, zt - 0.03, zt, 0.002, kDark);
            box('grate.' + i, 'iron', a, a + 0.018, ga + 0.018, gb - 0.018, zt - 0.03, zt - 0.001, 0.002, kDark);
            box('grate.' + i, 'iron', b - 0.018, b, ga + 0.018, gb - 0.018, zt - 0.03, zt - 0.001, 0.002, kDark);
            for (const f of [0.33, 0.67]) { const x = a + (b - a) * f; box('grate.' + i, 'iron', x - 0.008, x + 0.008, ga + 0.018, gb - 0.018, zt - 0.012, zt, 0, kDark, SHARP); }
          } else box('grate.' + i, 'iron', a, b, ga, gb, zt - 0.03, zt, 0, kDark, SHARP); // (the burner hides under it at L1)
          vessel('pot.' + i, 'stainless', [cx, 0, zt], [[0, rp - 0.012], [0.012, rp], [ph, rp]], 0.004, N(28, 12), kS);
          if (hi) lathe('broth.' + i, 'gloss', [cx, 0, zt + 0.005], [0, 0, 1], [[0, rp - 0.017], [0.012, rp - 0.005], [ph - 0.06, rp - 0.005]], 24, lin(pick([0xc8a060, 0x8a5a2a, 0xe8dcc0], R)));
          for (const sx of [-1, 1]) box('pot.' + i + '.handle.' + (sx > 0 ? 1 : 0), 'stainless', sx < 0 ? cx - rp - 0.025 : cx + rp - 0.004, sx < 0 ? cx - rp + 0.004 : cx + rp + 0.025, -0.04, 0.04, zt + ph - 0.08, zt + ph - 0.055, N(0.004, 0), kS, { as: { joint: true } });
        }
        return { mount: 'floor', clearance: { front: 0.9, back: 0, side: 0.1 }, probes };
      }
      case 'convection': {
        // one oven on a stand with its undershelf, or two stacked on short legs: each body, two doors
        // with windows meeting in the middle, their handles, the control panel at the right
        const nO = H > 1.62 ? 2 : 1, oh = 0.68, zs = H - nO * oh, pw = 0.22;
        legs(corners(x0 + 0.05, x1 - 0.05, yf + 0.08, yb - 0.05).map(([x, y]) => [x, y]), zs + 0.004, 0.025);
        if (zs > 0.6) box('leg.shelf', 'stainless', x0 + 0.03, x1 - 0.03, yf + 0.06, yb - 0.03, 0.22, 0.24, N(0.003, 0), kSd);
        for (let i = 0; i < nO; i++) {
          const z0 = zs + i * oh, z1 = z0 + oh, dx1 = x1 - pw - 0.01, mid = (x0 + dx1) / 2;
          box('oven.' + i, 'stainless', x0, x1, yf + 0.04, yb, z0, z1, N(0.006, 0), kS);
          if (!hi) {
            box('oven.' + i + '.door', 'stainless', x0 + 0.02, x1 - 0.01, yf, yf + 0.04, z0 + 0.06, z1 - 0.06, 0, kS);
            // the two handles as one bar standing on the doors
            box('oven.' + i + '.handle', 'stainless', mid - 0.04, mid + 0.04, yf - 0.041, yf, z0 + 0.2, z1 - 0.2, 0, kS);
            continue;
          }
          box('oven.' + i + '.panel', 'powder', x1 - pw, x1 - 0.01, yf + 0.03, yf + 0.04, z0 + 0.04, z1 - 0.04, N(0.003, 0), kDark);
          for (let j = 0; j < 3; j++) knob('oven.' + i + '.knob.' + j, x1 - pw / 2 - 0.005, yf + 0.03, z1 - 0.14 - j * 0.15, lin(0xd8dadc), 0.022);
          for (const [a, b, q] of [[x0 + 0.02, mid - 0.003, 0], [mid + 0.003, dx1, 1]]) {
            box('oven.' + i + '.door.' + q, 'stainless', a, b, yf, yf + 0.04, z0 + 0.06, z1 - 0.06, N(0.005, 0), kS);
            box('oven.' + i + '.window.' + q, 'glass', a + 0.05, b - 0.05, yf - 0.002, yf + 0.001, z0 + 0.16, z1 - 0.16, 0, lin(0x2a2420), PANE);
            const hx = q ? a + 0.03 : b - 0.03;
            T.barPull('oven.' + i + '.handle.' + q, [hx, yf - 0.03, z0 + 0.2], [hx, yf - 0.03, z1 - 0.2], [0, 0.032, 0], 0.011, 0.008, kS);
          }
          if (hi && i === nO - 1) box('oven.' + i + '.vent', 'stainless', x0 + 0.1, x0 + 0.25, yb - 0.2, yb - 0.08, z1, z1 + 0.015, N(0.004, 0), kSd);
        }
        return { mount: 'floor', clearance: { front: 1.0, back: 0, side: 0.1 }, probes };
      }
      case 'panrack': {
        // a sheet-pan rack: four uprights on casters, top and bottom frames, a runner each side every
        // 76 mm, sheet pans on some, rows of dough, rolls or donuts on a few
        const u = 0.025, zb = 0.1, kA = lin(0xc4c8cc);
        for (const [x, y, i] of corners(x0 + 0.04, x1 - 0.04, yf + 0.04, yb - 0.04)) caster('caster.' + i, x, y, zb + 0.002);
        for (const [x, y, i] of corners(x0 + u / 2, x1 - u / 2, yf + u / 2, yb - u / 2)) box('upright.' + i, 'aluminum', x - u / 2, x + u / 2, y - u / 2, y + u / 2, zb, H, N(0.003, 0), kA);
        for (const [z0, z1, q] of [[zb, zb + u, 'bottom'], [H - u, H, 'top']]) {
          box('frame.' + q, 'aluminum', x0 + u, x1 - u, yf, yf + u, z0, z1, N(0.003, 0), kA);
          box('frame.' + q, 'aluminum', x0 + u, x1 - u, yb - u, yb, z0, z1, N(0.003, 0), kA);
          box('frame.' + q + '.side', 'aluminum', x0, x0 + u, yf + u, yb - u, z0, z1, N(0.003, 0), kA);
          box('frame.' + q + '.side', 'aluminum', x1 - u, x1, yf + u, yb - u, z0, z1, N(0.003, 0), kA);
        }
        if (!hi) {
          box('runner', 'aluminum', x0 + u, x0 + u + 0.015, yf + u, yb - u, zb + u, H - u, 0, kA, SHARP);
          box('pan', 'aluminum', x0 + u + 0.015, x1 - u - 0.015, yf + u, yb - u, zb + u + 0.05, H - u - 0.05, 0, kA, SHARP);
          box('runner', 'aluminum', x1 - u - 0.015, x1 - u, yf + u, yb - u, zb + u, H - u, 0, kA, SHARP);
          return { mount: 'floor', clearance: { front: 0.7, back: 0, side: 0 }, probes };
        }
        const FOODS = [[0xe8d8b0, 'ball'], [0xc88a4a, 'roll'], [0xd8a060, 'donut']];
        let id = 0, fed = 0;
        for (let zr = zb + u + 0.06; zr + 0.06 < H - u; zr += 0.076) {
          for (const [a, b] of [[x0 + u, x0 + u + 0.015], [x1 - u - 0.015, x1 - u]]) box('runner.' + id, 'aluminum', a, b, yf + 0.004, yb - 0.004, zr, zr + 0.012, 0, kA, SHARP);
          if (R() < 0.55) {
            const z = zr + 0.012, pa = x0 + u + 0.002, pb = x1 - u - 0.002, ya = yf + u + 0.005, ybb = yb - u - 0.005;
            T.openBox('pan.' + id, 'aluminum', pa, pb, ya, ybb, z, z + 0.025, kA, { t: 0.0035, floorT: 0.0035, over: true });
            if (R() < 0.45 && fed < 4 && z + 0.07 < H - u) {
              fed++;
              const [hex, f] = pick(FOODS, R), nx = 4, ny = 6, sx = (pb - pa - 0.04) / nx, sy = (ybb - ya - 0.04) / ny, zf = z + 0.0035;
              for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
                const fx = pa + 0.02 + sx * (i + 0.5), fy = ya + 0.02 + sy * (j + 0.5), rr = Math.min(sx, sy) * 0.38;
                if (f === 'donut') m.as('pan.' + id + '.food', 'food', () => K.torus(m, [fx, fy, zf + rr * 0.32], [0, 0, 1], rr * 0.66, rr * 0.32, 12, 8, lin(hex)), { joint: true });
                else lathe('pan.' + id + '.food', 'food', [fx, fy, zf], [0, 0, 1], f === 'ball' ? [[0, rr * 0.85], [rr * 0.35, rr], [rr * 0.75, rr * 0.6], [rr * 0.85, 0.004]] : [[0, rr * 0.9], [rr * 0.4, rr], [rr * 0.9, rr * 0.55], [rr * 1.0, 0.004]], 8, lin(hex));
              }
            }
          }
          id++;
        }
        return { mount: 'floor', clearance: { front: 0.7, back: 0, side: 0 }, probes };
      }
      case 'wok': {
        // a wok range: the body on legs, the deck with a water trough along the front, a ring on the
        // deck with its wok in it at each hole, the splash at the back with a swing faucet per hole,
        // a knee lever per burner
        const n = W > 1.25 ? 2 : 1, cw = W / n, zd = 0.8, cy = Math.round((yf + 0.08 + yb - 0.12) / 2 * 1000) / 1000;
        legs(corners(x0 + 0.06, x1 - 0.06, yf + 0.1, yb - 0.06).map(([x, y]) => [x, y]), 0.154, 0.024);
        box('body', 'stainless', x0, x1, yf + 0.08, yb, 0.15, zd - 0.04, N(0.006, 0), kS);
        box('deck', 'stainless', x0, x1, yf + 0.08, yb - 0.12, zd - 0.04, zd, N(0.004, 0), kS);
        T.openBox('trough', 'stainless', x0, x1, yf, yf + 0.08, zd - 0.07, zd, kSd, { t: 0.004 });
        box('splash', 'stainless', x0, x1, yb - 0.12, yb, zd - 0.04, H, N(0.004, 0), kS, WALL);
        const wr = Math.min(0.24, cw / 2 - 0.06), wprof = [[0, wr * 0.3], [wr * 0.12, wr * 0.6], [wr * 0.27, wr * 0.85], [wr * 0.42, wr]];
        // the wok's radius at height s up its side (to seat the ring's inner edge on it)
        const wAt = (sv) => { for (let j = 0; j + 1 < wprof.length; j++) { const [a, ra] = wprof[j], [b, rb] = wprof[j + 1]; if (sv <= b) return ra + ((rb - ra) * (sv - a)) / (b - a); } return wr; };
        const zw = zd + 0.006, ringH = 0.07, ri = wAt(zd + ringH - zw);
        for (let i = 0; i < n; i++) {
          const cx = Math.round((x0 + cw * (i + 0.5)) * 1000) / 1000; // (snapped: see the stock pot)
          m.as('ring.' + i, 'iron', () => K.revolve(m, [cx, cy, zd], [0, 0, 1], [[0, ri + 0.05], [ringH, ri + 0.05], [ringH, ri], [0, ri - (hi ? 0 : 0)], [0, ri + 0.05]], N(24, 12), kDark, [false, false]), { joint: true });
          if (hi) vessel('wok.' + i, 'iron', [cx, cy, zw], wprof, 0.003, 28, lin(0x2a2a2c));
          else lathe('wok.' + i, 'iron', [cx, cy, zd + ringH], [0, 0, 1], [[0, wr], [zw + wr * 0.42 - zd - ringH, wr]], 12, lin(0x2a2a2c));
          rod('wok.' + i + '.handle', 'oak', [cx - wr * 0.64, cy - wr * 0.64, zw + wr * 0.42 - 0.01], [cx - wr * 0.7 - 0.13, cy - wr * 0.7 - 0.13, zw + wr * 0.42 + 0.05], 0.014, lin(0x8a5a2a), { n: N(10, 4) });
          // the faucet: out of the splash, over the wok
          const fz = H - 0.12;
          rod('faucet.' + i, 'chrome', [cx + wr * 0.6, yb - 0.12, fz], [cx + wr * 0.6, cy + 0.05, fz], 0.012, lin(F.CHROME), { n: N(10, 4) });
          rod('faucet.' + i + '.spout', 'chrome', [cx + wr * 0.6, cy + 0.05, fz + 0.006], [cx + wr * 0.6, cy + 0.05, fz - 0.12], 0.01, lin(F.CHROME), { n: N(10, 4) });
          box('lever.' + i, 'stainless', cx - 0.05, cx + 0.05, yf + 0.04, yf + 0.08, 0.5, 0.58, N(0.006, 0), kSd, { as: { joint: true } });
        }
        return { mount: 'floor', clearance: { front: 1.0, back: 0, side: 0.1 }, probes };
      }
      default: {
        // a rolling ingredient bin: the body sloping down to the front, a clear lid on the slope, the
        // flat lid behind it, the casters, a label on the front
        const zb = 0.07, kB = lin(0xf2f0ea);
        for (const [x, y, i] of corners(x0 + 0.05, x1 - 0.05, yf + 0.06, yb - 0.06)) caster('caster.' + i, x, y, zb + 0.002);
        T.prism('body', 'plastic', [[yf, zb], [yb, zb], [yb, H - 0.02], [yf + 0.22, H - 0.02], [yf, H - 0.12]], x0, x1, 0.008, kB, { axis: 'x', step: 0.2 });
        T.prism('lid', 'glass', [[yf, H - 0.12], [yf + 0.22, H - 0.02], [yf + 0.22, H - 0.011], [yf, H - 0.111]], x0 + 0.01, x1 - 0.01, 0, lin(0xd8e4e8), { axis: 'x', as: { sharp: true, solid: false } });
        box('lid.back', 'plastic', x0 + 0.005, x1 - 0.005, yf + 0.22, yb - 0.005, H - 0.02, H, N(0.005, 0), kB);
        box('label', 'paper', -0.1, 0.1, yf - 0.003, yf, 0.3, 0.42, 0, lin(pick([0xe8e0c8, 0xc8d8e8, 0xe8d0c8], R)), SHARP);
        return { mount: 'floor', clearance: { front: 0.6, back: 0, side: 0 }, probes };
      }
    }
  }
})();
