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
  const pick = (a, r) => a[Math.floor(r() * a.length) % a.length];
  const SHARP = { as: { sharp: true } };
  const WALL = { as: { wall: true } };

  const KK = {
    worktable: { w: [0.76, 2.44], d: [0.61, 0.91], h: [0.86, 0.91] },
    sink3: { w: [1.5, 3.0], d: [0.6, 0.76], h: [1.1, 1.2] },
    handsink: { w: [0.3, 0.45], d: [0.3, 0.4], h: [0.84, 0.88] },
    range: { w: [0.6, 1.5], d: [0.76, 0.86], h: [1.4, 1.5] },
    reachin: { w: [0.7, 2.1], d: [0.76, 0.86], h: [2.0, 2.1] },
    prepfridge: { w: [1.2, 1.8], d: [0.76, 0.86], h: [0.98, 1.1] },
    dishmachine: { w: [0.64, 0.7], d: [0.7, 0.76], h: [1.5, 1.7] },
    walkin: { w: [1.8, 3.0], d: [0.1, 0.15], h: [2.2, 2.4] },
  };
  const FOOD = [0xc83a2a, 0x4a8a3a, 0xe8d8a8, 0xf0c83a, 0x6a3a2a, 0xe8e4dc, 0x8a2a4a];

  F.family({
    id: 'kitchen', name: 'Kitchen kit', kind: 'equipment',
    budget: (s) => ({ l0: { worktable: 6000, sink3: 9000, handsink: 4000, range: 16000, reachin: 6000, prepfridge: 9000, dishmachine: 5000, walkin: 3000 }[s.kind], l1: { worktable: 500, sink3: 800, handsink: 400, range: 1200, reachin: 800, prepfridge: 700, dishmachine: 400, walkin: 300 }[s.kind] }),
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
      diner: { kind: Object.keys(KK), splash: ['splash', 'none'], doors: ['full', 'half'], lid: ['closed', 'open'] },
      cafe: { kind: ['worktable', 'sink3', 'handsink', 'reachin', 'prepfridge', 'dishmachine'], splash: ['splash', 'none'], doors: ['full', 'half'], lid: ['closed', 'open'] },
      konbini: { kind: ['handsink', 'reachin', 'walkin', 'worktable'], splash: ['none', 'splash'], doors: ['full'], lid: ['closed'] },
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
      })[s.kind];
    },
    build: (s, lod, m) => buildKitchen(s, lod, m),
  });

  function buildKitchen(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod, corners, knob } = T, R = F.rng(s.colors.seed | 0);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kS = lin(0xd0d4d6), kSd = lin(0xb8bcc0), kDark = lin(0x1e1e20), kRub = lin(0x1a1a1a), kWhite = lin(0xf0f0ec);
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
    const tub = (name, a, b, c, d, e, f, t = 0.004) => {
      if (!hi) { box(name, 'stainless', a, b, c, d, e, f, 0, kSd, SHARP); return; }
      box(name, 'stainless', a + 0.001, b - 0.001, c + 0.001, d - 0.001, e, e + t, 0, kSd, SHARP);
      box(name, 'stainless', a, b, c, c + t, e, f, 0, kSd, SHARP);
      box(name, 'stainless', a, b, d - t, d, e, f, 0, kSd, SHARP);
      box(name, 'stainless', a + 0.0005, a + t, c + t, d - t, e + 0.0005, f - 0.001, 0, kSd, SHARP);
      box(name, 'stainless', b - t, b - 0.0005, c + t, d - t, e + 0.0005, f - 0.001, 0, kSd, SHARP);
    };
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
          rod('door.' + i + '.handle', 'chrome', [a + 0.06, yf - 0.02, zt - 0.22], [b - 0.06, yf - 0.02, zt - 0.22], 0.012, kS, { n: N(10, 4) });
          for (const x of [a + 0.06, b - 0.06]) rod('door.' + i + '.handle.post', 'chrome', [x, yf - 0.02, zt - 0.22], [x, yf + 0.037, zt - 0.22], 0.009, kS, { n: N(8, 4) });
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
          rod('door.' + id + '.handle', 'chrome', [hx, yf - 0.035, hz - 0.15], [hx, yf - 0.035, hz + 0.15], 0.012, kS, { n: N(10, 4) });
          for (const z of [hz - 0.15, hz + 0.15]) rod('door.' + id + '.handle.post', 'chrome', [hx, yf - 0.035, z], [hx, yf + 0.002, z], 0.009, kS, { n: N(8, 4) });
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
          rod('door.' + i + '.handle', 'chrome', [a + 0.06, yf - 0.025, zb - 0.1], [b - 0.06, yf - 0.025, zb - 0.1], 0.011, kS, { n: N(10, 4) });
          for (const x of [a + 0.06, b - 0.06]) rod('door.' + i + '.handle.post', 'chrome', [x, yf - 0.025, zb - 0.1], [x, yf + 0.007, zb - 0.1], 0.008, kS, { n: N(8, 4) });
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
          m.as('lid', 'stainless', () => F.slab(m, { o: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, hi ? F.densify([[x0, ry0], [x1, ry0], [x1, yb], [x0, yb]], 0.25) : [[x0, ry0], [x1, ry0], [x1, yb], [x0, yb]], H - 0.06, H, hi ? 0.01 : 0, kS, { nE: hi ? 2 : 1, nT: 1, top: (u, v) => 0 }), { joint: true });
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
})();
