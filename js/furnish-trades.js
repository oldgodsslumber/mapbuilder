// Trade back rooms for the furniture catalog (BACK_ROOMS_AUDIT.md). Two families:
// `cellar` (a bar's kegs, tapped in a row with their couplers and lines up the wall or stacked two
// high with dust caps, and its CO2 cylinders chained or strapped to a wall bracket with the
// regulator on the lead one) and `pressing` (a dry cleaner's utility press, open, and its spotting
// board). Back toward the wall at +y, front toward -y. Loads after js/furnish-utility.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish;
  const K = MB.meshkit;
  const { lin } = K;
  const pick = F.pick;
  const SHARP = F.SHARP;
  const WALL = F.WALL;
  // a centre just off the checker's 0.1 mm weld grid (as kitTools' lathe does), for hand revolves
  const snap = (c) => c.map((v) => (Math.round(v * 1e4) + 0.3) / 1e4);

  const KEG = { half: { r: 0.203, h: 0.59 }, quarter: { r: 0.203, h: 0.35 }, sixtel: { r: 0.12, h: 0.59 } };
  const TANK = { small: { r: 0.09, h: 0.62 }, large: { r: 0.115, h: 1.25 } };
  const CHIME = 0.06;
  const kegPitch = (s) => 2 * KEG[s.keg].r + 0.03;
  const tankPitch = (s) => 2 * TANK[s.tank].r + 0.05;

  F.family({
    id: 'cellar', name: 'Cellar', kind: 'equipment',
    budget: (s) => ({ l0: { kegs: 14000, co2: 12000 }[s.kind], l1: { kegs: 700, co2: 500 }[s.kind] }),
    slots: {
      kind: ['kegs', 'co2'],
      keg: ['half', 'quarter', 'sixtel'],
      layout: ['tapped', 'stack'],
      tank: ['small', 'large'],
      hold: ['chain', 'strap'],
    },
    dims: {
      w: (s) => (s.kind === 'kegs' ? [2 * kegPitch(s) + 0.01, 4 * kegPitch(s)] : [tankPitch(s) + 0.02, 3 * tankPitch(s) + 0.02]),
      d: (s) => (s.kind === 'kegs' ? [2 * KEG[s.keg].r + 0.08, 2 * KEG[s.keg].r + 0.12] : [2 * TANK[s.tank].r + 0.06, 2 * TANK[s.tank].r + 0.08]),
      h: (s) => {
        if (s.kind === 'co2') return s.tank === 'large' ? [1.7, 2.1] : [1.3, 1.8];
        if (s.layout === 'stack') { const v = 2 * (KEG[s.keg].h + CHIME); return [v, v + 0.001]; }
        return [1.5, 1.9];
      },
    },
    rules(s) {
      const out = [], def = (k) => s[k] !== undefined && s.kind !== undefined;
      if (def('keg') && s.kind !== 'kegs' && s.keg !== 'half') out.push('only kegs have a size (half as a placeholder)');
      if (def('layout') && s.kind !== 'kegs' && s.layout !== 'tapped') out.push('only kegs are tapped or stacked (tapped as a placeholder)');
      if (def('tank') && s.kind !== 'co2' && s.tank !== 'small') out.push('only CO2 has a cylinder size (small as a placeholder)');
      if (def('hold') && s.kind !== 'co2' && s.hold !== 'chain') out.push('only CO2 is chained or strapped (chain as a placeholder)');
      return out;
    },
    styles: {
      bar: { kind: ['kegs', 'co2'] },
      izakaya: { kind: ['kegs', 'co2'] },
      karaoke: { kind: ['kegs', 'co2'] },
    },
    palette(s, r) {
      return {
        cap: pick([0xc83a2a, 0x2a5aa8, 0xe8b81a, 0x2a8a4a, 0xe8e4da], r),
        tank: pick([0xc8ccd0, 0x2e3032, 0x5a6a5a, 0xc8ccd0], r),
        strap: pick([0xe8b81a, 0x2e3032, 0xd86a1a], r),
        bracket: pick([0x2e3032, 0x8a8e92, 0xe8b81a], r),
        seed: Math.floor(r() * 1e9),
      };
    },
    details(s) {
      if (s.kind === 'kegs') return s.layout === 'tapped' ? ['keg', 'keg.0.chime', 'keg.0.valve', 'keg.0.coupler', 'line'] : ['keg', 'keg.0.chime', 'keg.0.cap'];
      return ['tank', 'tank.0.valve', 'regulator', 'regulator.gauge', 'bracket', 'line', s.hold === 'chain' ? 'chain' : 'strap'];
    },
    build: (s, lod, m) => buildCellar(s, lod, m),
  });

  function buildCellar(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod } = T, R = F.rng(s.colors.seed | 0);
    const W = s.w, D = s.d, H = s.h, yf = -D / 2, yb = D / 2;
    const kS = lin(F.STEEL), kC = lin(F.CHROME), kBr = lin(0xc9a14a);
    const onWall = (o) => Object.assign({}, o, { as: { wall: true } });
    if (s.kind === 'kegs') {
      // a Sankey keg: the body with its two rolling rings, the top chime (a hollow ring), the spear
      // valve; tapped: the coupler and its lever, the beer line and the gas line up the wall;
      // stacked: a dust cap on the valve. At L1 the body runs up through the chime.
      const { r, h: kh } = KEG[s.keg], p = kegPitch(s), n = Math.max(2, Math.floor((W - 0.005) / p)), cy = yf + r + 0.012;
      const tapped = s.layout === 'tapped', tiers = tapped ? 1 : 2, kCap = lin(s.colors.cap);
      const body = [[0, r - 0.008], [0.008, r], [kh * 0.28 - 0.012, r], [kh * 0.28, r + 0.008], [kh * 0.28 + 0.012, r], [kh * 0.72 - 0.012, r], [kh * 0.72, r + 0.008], [kh * 0.72 + 0.012, r], [kh - 0.008, r], [kh, r - 0.008]];
      let id = 0;
      for (let t = 0; t < tiers; t++) for (let i = 0; i < n; i++, id++) {
        const cx = -(n * p) / 2 + p * (i + 0.5), z0 = t * (kh + CHIME), nm = 'keg.' + id;
        if (!hi) lathe(nm, 'stainless', [cx, cy, z0], [0, 0, 1], [[0, r + 0.008], [kh + CHIME, r + 0.008]], 12, kS);
        else {
          lathe(nm, 'stainless', [cx, cy, z0], [0, 0, 1], body, 32, kS);
          m.as(nm + '.chime', 'stainless', () => K.revolve(m, snap([cx, cy, z0 + kh]), [0, 0, 1], [[0, r - 0.004], [CHIME, r - 0.004], [CHIME, r - 0.016], [0, r - 0.016], [0, r - 0.004]], 32, kS, [false, false]), { joint: true });
          lathe(nm + '.valve', 'stainless', [cx, cy, z0 + kh], [0, 0, 1], [[0, 0.032], [0.018, 0.032], [0.018, 0.026], [0.03, 0.026]], 16, kS);
          if (!tapped) lathe(nm + '.cap', 'plastic', [cx, cy, z0 + kh + 0.03], [0, 0, 1], [[0, 0.036], [0.022, 0.036], [0.028, 0.03]], 16, kCap);
        }
        if (!tapped) continue;
        // the coupler on the valve (sunk into the L1 body), its lever forward
        const zc = z0 + kh + N(0.03, 0.045), zTop = z0 + kh + 0.105;
        lathe(nm + '.coupler', 'chrome', [cx, cy, zc], [0, 0, 1], [[0, 0.034], [zTop - zc - 0.035, 0.034], [zTop - zc - 0.025, 0.02], [zTop - zc, 0.012]], N(16, 6), kC);
        if (hi) box(nm + '.coupler.lever', 'chrome', cx - 0.008, cx + 0.008, cy - 0.11, cy - 0.03, z0 + kh + 0.05, z0 + kh + 0.062, 0, kC, SHARP);
        // the beer line up off the coupler, back to the wall and up it; the gas line off its side
        const zl = z0 + kh + 0.25, yw = yb - 0.0075, kBeer = lin(0xd8dcd0), kGas = lin(0xc83a2a);
        rod('line.beer.' + i + '.0', 'plastic', [cx, cy, zTop - 0.004], [cx, cy, zl], 0.0065, kBeer, { n: N(8, 4) });
        rod('line.beer.' + i + '.1', 'plastic', [cx, cy, zl], [cx, yw, zl], 0.0065, kBeer, { n: N(8, 4) });
        rod('line.beer.' + i + '.wall', 'plastic', [cx, yw, zl], [cx, yw, H], 0.0065, kBeer, onWall({ n: N(8, 4) }));
        const gx = cx + 0.07, zg = z0 + kh + 0.075;
        rod('line.gas.' + i + '.0', 'rubber', [cx + 0.03, cy, zg], [gx, cy, zg], 0.005, kGas, { n: N(8, 4) });
        rod('line.gas.' + i + '.1', 'rubber', [gx, cy, zg], [gx, yw, zg], 0.005, kGas, { n: N(8, 4) });
        rod('line.gas.' + i + '.wall', 'rubber', [gx, yw, zg], [gx, yw, H], 0.005, kGas, onWall({ n: N(8, 4) }));
      }
      return { wall: tapped, mount: 'floor', clearance: { front: 0.7, back: 0, side: 0.05 }, probes: [] };
    }
    // ---- CO2: cylinders against the wall bracket, chained or strapped; the regulator on the lead one,
    // its gas line up the wall
    const { r, h: th } = TANK[s.tank], p = tankPitch(s), n = Math.max(1, Math.floor((W - 0.02) / p)), cy = yb - 0.03 - 0.012 - r, zc = th * 0.62;
    const silver = s.colors.tank === 0xc8ccd0, kT = lin(s.colors.tank), chain = s.hold === 'chain';
    box('bracket', 'powder', -(n * p) / 2, (n * p) / 2, yb - 0.03, yb, zc - 0.035, zc + 0.035, N(0.003, 0), lin(s.colors.bracket), WALL);
    for (let i = 0; i < n; i++) {
      const cx = -(n * p) / 2 + p * (i + 0.5), nm = 'tank.' + i;
      lathe(nm, silver ? 'aluminum' : 'powder', [cx, cy, 0], [0, 0, 1], [[0, r * 0.92], [0.015, r], [th - r * 0.75, r], [th - r * 0.3, r * 0.72], [th - 0.01, r * 0.3], [th, r * 0.25]], N(28, 12), kT);
      lathe(nm + '.valve', 'brass', [cx, cy, th - 0.004], [0, 0, 1], [[0, 0.022], [0.074, 0.022]], N(12, 4), kBr);
      if (hi) lathe(nm + '.valve.wheel', 'plastic', [cx, cy, th + 0.07], [0, 0, 1], [[0, 0.035], [0.012, 0.035]], 16, T.kDark);
      // the arms out of the bracket to either side of the cylinder (in clear of the strap)
      const ai = r + (chain ? 0.001 : 0.0055);
      for (const [sx, j] of [[-1, 0], [1, 1]]) {
        const xa = cx + sx * ai, xb = cx + sx * (ai + 0.012);
        box('bracket.arm.' + i + '.' + j, 'powder', Math.min(xa, xb), Math.max(xa, xb), cy, yb - 0.03, zc - 0.02, zc + 0.02, N(0.002, 0), lin(s.colors.bracket), WALL);
      }
      if (hi && chain) {
        // round links laid flat round the front half, each touching the cylinder
        const rc = r + 0.0031, nL = Math.floor((Math.PI * rc) / 0.023);
        for (let j = 0; j < nL; j++) {
          const a = Math.PI + (Math.PI * (j + 0.5)) / nL, nr = [Math.cos(a), Math.sin(a), 0];
          m.as('chain.' + i, 'galvanized', () => K.torus(m, snap([cx + nr[0] * rc, cy + nr[1] * rc, zc]), nr, 0.0075, 0.0025, 10, 6, lin(0xa8acae)), { joint: true });
        }
      } else if (hi) {
        // a webbing strap all round at the arms, its buckle at the front
        const kSt = lin(s.colors.strap);
        m.as('strap.' + i, 'fabric', () => K.revolve(m, snap([cx, cy, 0]), [0, 0, 1], [[zc - 0.02, r + 0.0052], [zc + 0.02, r + 0.0052], [zc + 0.02, r + 0.0012], [zc - 0.02, r + 0.0012], [zc - 0.02, r + 0.0052]], 28, kSt, [false, false]), { joint: true });
        box('strap.' + i + '.buckle', 'chrome', cx - 0.022, cx + 0.022, cy - r - 0.0052 - 0.008, cy - r - 0.0044, zc - 0.026, zc + 0.026, 0.002, kC);
      }
    }
    // the regulator on the lead cylinder: its body out along x, the two gauges, the line up the wall
    const cx = -(n * p) / 2 + p / 2, zr = th + 0.04, kG = lin(0xf2f0ea);
    lathe('regulator', 'brass', [cx + 0.018, cy, zr], [1, 0, 0], [[0, 0.018], [0.025, 0.018], [0.025, 0.032], [0.085, 0.032]], N(16, 6), kBr);
    if (hi) {
      lathe('regulator.gauge.0', 'chrome', [cx + 0.07, cy - 0.03, zr - 0.005], [0, -1, 0], [[0, 0.033], [0.022, 0.033]], 20, kC);
      lathe('regulator.gauge.0.face', 'paper', [cx + 0.07, cy - 0.052, zr - 0.005], [0, -1, 0], [[0, 0.028], [0.0035, 0.028]], 20, kG);
      lathe('regulator.gauge.1', 'chrome', [cx + 0.085, cy, zr + 0.03], [0, 0, 1], [[0, 0.03], [0.02, 0.03]], 20, kC);
      lathe('regulator.gauge.1.face', 'paper', [cx + 0.085, cy, zr + 0.05], [0, 0, 1], [[0, 0.025], [0.0035, 0.025]], 20, kG);
    }
    const yw = yb - 0.0065, lx = cx + 0.14, kGas = lin(0xc83a2a);
    rod('line.0', 'rubber', [cx + 0.1, cy, zr], [lx, cy, zr], 0.0055, kGas, { n: N(8, 4) });
    // (line.1 a hair fatter, so its L1 block's faces miss line.0's)
    rod('line.1', 'rubber', [lx, cy, zr], [lx, yw, zr], 0.006, kGas, { n: N(8, 4) });
    rod('line.wall', 'rubber', [lx, yw, zr], [lx, yw, H], 0.0055, kGas, onWall({ n: N(8, 4) }));
    return { wall: true, mount: 'floor', clearance: { front: 0.6, back: 0, side: 0.05 }, probes: [] };
  }

  // ---- pressing ----------------------------------------------------------------------------------
  const PK = {
    press: { w: [1.1, 1.3], d: [0.8, 0.95], h: [1.35, 1.5] },
    spotter: { w: [1.1, 1.35], d: [0.6, 0.72], h: [1.35, 1.55] },
  };
  F.family({
    id: 'pressing', name: 'Pressing room', kind: 'equipment',
    budget: (s) => ({ l0: { press: 8000, spotter: 9000 }[s.kind], l1: { press: 600, spotter: 600 }[s.kind] }),
    slots: { kind: Object.keys(PK) },
    dims: { w: (s) => PK[s.kind].w, d: (s) => PK[s.kind].d, h: (s) => PK[s.kind].h },
    styles: { cleaners: { kind: ['press', 'spotter'] } },
    palette(s, r) {
      return {
        body: pick([0x4a6a5a, 0x8a9aa8, 0x3a5a8a, 0xc8c2b0, 0x6a6e72], r),
        pad: pick([0xf2f0ea, 0xe8dcc0, 0xc8d8e8], r),
        seed: Math.floor(r() * 1e9),
      };
    },
    details(s) {
      return ({
        press: ['base', 'column', 'arm', 'buck', 'buck.pad', 'buck.post', 'head', 'head.handle', 'pedal', 'button', 'gauge'],
        spotter: ['cabinet', 'cabinet.door', 'board', 'board.grille', 'panel', 'shelf', 'bottle', 'gun', 'gun.0.nozzle', 'gun.0.hose', 'pedal'],
      })[s.kind];
    },
    build: (s, lod, m) => buildPressing(s, lod, m),
  });

  function buildPressing(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod, knob, prism } = T, R = F.rng(s.colors.seed | 0);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kB = lin(s.colors.body), kS = lin(F.STEEL), kC = lin(F.CHROME), kRub = T.kRub;
    if (s.kind === 'press') {
      // the base cabinet, the column at its back with the arm forward holding the head (raised, the
      // press open), the padded buck on its post, the two pedals and the two palm buttons
      const zt = 0.78, yb0 = yf + 0.2, by = yf + 0.24, bl = W - 0.04, zb = 0.9;
      box('base', 'powder', x0 + 0.15, x1 - 0.15, yb0, yb, 0, zt, N(0.006, 0), kB);
      box('column', 'powder', -0.12, 0.12, yb - 0.25, yb, zt, H, N(0.006, 0), kB);
      // the buck outline: a rounded nose at the left tapering out to the square-cornered right end
      const nose = 0.11, wide = 0.18, rc = 0.04, xl = -bl / 2 + nose, xr = bl / 2 - rc, out = [];
      const arc = (cx, cy, rr, a0, a1, k) => { for (let i = 0; i <= k; i++) { const a = a0 + ((a1 - a0) * i) / k; out.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); } };
      arc(xl, by, nose, Math.PI / 2, (Math.PI * 3) / 2, N(12, 6));
      arc(xr, by - wide + rc, rc, (Math.PI * 3) / 2, Math.PI * 2, N(4, 2));
      arc(xr, by + wide - rc, rc, 0, Math.PI / 2, N(4, 2));
      const hd = (x) => nose + ((wide - nose) * (x - xl)) / (xr - xl);
      box('buck.post', 'powder', -0.08, 0.08, yf + 0.21, yf + 0.34, zt, zb, N(0.004, 0), kB);
      prism('buck', 'stainless', out, zb, zb + 0.03, 0.004, kS);
      prism('buck.pad', 'fabric', out, zb + 0.03, zb + 0.075, 0.015, lin(s.colors.pad));
      const zh = H - 0.15;
      prism('head', 'stainless', out, zh, H - 0.08, 0.01, kS);
      box('arm', 'powder', -0.08, 0.08, by - 0.06, yb - 0.25, H - 0.08, H - 0.01, N(0.006, 0), kB);
      // the handle along the head's front, its two posts back into the head's tapered edge
      const ha = 0.05, hb = xr - 0.08, hy = by - hd(hb) - 0.035, hz = zh + 0.035;
      rod('head.handle', 'chrome', [ha - 0.02, hy, hz], [hb + 0.02, hy, hz], 0.011, kC, { n: N(10, 4) });
      if (hi) for (const x of [ha, hb]) rod('head.handle.post', 'chrome', [x, hy, hz], [x, by - hd(x) + 0.006, hz], 0.008, kC, { n: 8 });
      else box('head.handle.post', 'chrome', ha + 0.01, hb - 0.01, hy, by - hd(hb) + 0.006, hz - 0.006, hz + 0.006, 0, kC, SHARP);
      for (const [x, i] of [[-0.16, 0], [0.16, 1]]) {
        box('pedal.' + i, 'treadplate', x - 0.07, x + 0.07, yf, yb0, 0.05, 0.08, N(0.004, 0), lin(0x8a8e92));
        if (hi) knob('button.' + i, i ? x1 - 0.25 : x0 + 0.25, yb0, zt - 0.1, lin(i ? 0x2a8a4a : 0x2e3032), 0.025);
      }
      if (hi) {
        lathe('gauge', 'chrome', [0.06, yb - 0.25, H - 0.3], [0, -1, 0], [[0, 0.04], [0.025, 0.04]], 20, kC);
        lathe('gauge.face', 'paper', [0.06, yb - 0.275, H - 0.3], [0, -1, 0], [[0, 0.034], [0.0035, 0.034]], 20, lin(0xf2f0ea));
      }
      return { mount: 'floor', clearance: { front: 0.8, back: 0.1, side: 0.2 }, probes: [] };
    }
    // ---- the spotting board: the cabinet, the pointed board over it (its nose out past the cabinet's
    // left end), the vacuum grille, the back panel with the shelf of chemical bottles, the two guns on
    // their hoses, the vacuum pedal
    const cx0 = x0 + 0.2, zt = 0.82, zbt = zt + 0.04;
    box('cabinet', 'powder', cx0, x1, yf + 0.1, yb - 0.002, 0, zt, N(0.006, 0), kB);
    if (hi) for (const [a, b, q] of [[cx0 + 0.02, (cx0 + x1) / 2 - 0.004, 0], [(cx0 + x1) / 2 + 0.004, x1 - 0.02, 1]]) {
      box('cabinet.door.' + q, 'powder', a, b, yf + 0.09, yf + 0.1, 0.08, zt - 0.06, 0.003, kB);
      knob('cabinet.door.' + q + '.knob', q ? a + 0.05 : b - 0.05, yf + 0.09, zt - 0.16, kC, 0.016);
    }
    const yc = (yf + 0.08 + yb - 0.04) / 2;
    prism('board', 'stainless', [[x0, yc], [x0 + 0.4, yf + 0.08], [x1 - 0.002, yf + 0.08], [x1 - 0.002, yb - 0.04], [x0 + 0.4, yb - 0.04]], zt, zbt, 0.004, kS);
    if (hi) box('board.grille', 'screen', x0 + 0.45, x0 + 0.75, yf + 0.12, yb - 0.1, zbt, zbt + 0.0035, 0, lin(0x3a3c3e), SHARP);
    box('panel', 'powder', cx0 + 0.01, x1, yb - 0.04, yb, zt, H, N(0.004, 0), kB, WALL);
    const zs = H - 0.3;
    box('shelf', 'stainless', cx0 + 0.1, x1 - 0.05, yb - 0.2, yb - 0.04, zs, zs + 0.02, N(0.003, 0), kS);
    if (hi) {
      const COLORS = [0xe8e4da, 0xc83a2a, 0x2a5aa8, 0xe8b81a, 0x2a8a4a, 0xd86a1a, 0x8a4aa8];
      for (let x = cx0 + 0.16, i = 0; x + 0.04 < x1 - 0.05 && i < 8; x += 0.1, i++) {
        lathe('bottle.' + i, 'plastic', [x, yb - 0.12, zs + 0.02], [0, 0, 1], [[0, 0.033], [0.003, 0.035], [0.13, 0.035], [0.16, 0.014], [0.175, 0.012], [0.2, 0.004]], 16, lin(pick(COLORS, R)));
      }
      for (const [gx, i] of [[x1 - 0.12, 0], [x1 - 0.22, 1]]) {
        box('gun.' + i, 'plastic', gx - 0.02, gx + 0.02, yb - 0.2, yb - 0.08, zbt, zbt + 0.03, 0.004, T.kDark);
        rod('gun.' + i + '.nozzle', 'chrome', [gx, yb - 0.196, zbt + 0.015], [gx, yb - 0.3, zbt + 0.015], 0.005, kC, { n: 8 });
        rod('gun.' + i + '.hose', 'rubber', [gx, yb - 0.084, zbt + 0.015], [gx, yb - 0.039, zbt + 0.015], 0.006, kRub, { n: 8 });
      }
    }
    box('pedal', 'rubber', x0 + 0.3, x0 + 0.45, yf, yf + 0.1, 0, 0.05, N(0.004, 0), kRub);
    return { wall: true, mount: 'floor', clearance: { front: 0.8, back: 0, side: 0.1 }, probes: [] };
  }
})();
