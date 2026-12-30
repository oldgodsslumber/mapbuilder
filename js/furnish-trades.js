// Trade rooms for the furniture catalog (BACK_ROOMS_AUDIT.md). Three families:
// `cellar` (a bar's kegs, tapped in a row with their couplers and lines up the wall or stacked two
// high with dust caps, and its CO2 cylinders chained or strapped to a wall bracket with the
// regulator on the lead one) and `pressing` (a dry cleaner's utility press, open, and its spotting
// board), and `bank` (the banking hall's teller line, open, behind glass or behind a brass grille,
// the check-writing stand and the queue's stanchions). Back toward the wall at +y (a teller line's
// back is the tellers' side), front toward -y. Loads after js/furnish-utility.js.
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
  // the keg box (a direct-draw cooler under its tower) and the keg walk-in (its w takes in the CO2
  // bay at its right side, CB.bay)
  const CB = { kegbox: { w: [0.9, 1.85], d: [0.68, 0.74], h: [1.38, 1.52] }, cooler: { w: [2.09, 2.69], d: [1.8, 2.4], h: [2.2, 2.45] }, bay: 0.29 };
  const tankPitch = (s) => 2 * TANK[s.tank].r + 0.05;

  F.family({
    id: 'cellar', name: 'Cellar', kind: 'equipment',
    budget: (s) => ({ l0: { kegs: 14000, co2: 12000, kegbox: 12000, cooler: 24000 }[s.kind], l1: { kegs: 700, co2: 500, kegbox: 1200, cooler: 2400 }[s.kind] }),
    slots: {
      kind: ['kegs', 'co2', 'kegbox', 'cooler'],
      keg: ['half', 'quarter', 'sixtel'],
      layout: ['tapped', 'stack'],
      tank: ['small', 'large'],
      hold: ['chain', 'strap'],
      door: ['shut', 'open'],
    },
    dims: {
      w: (s) => (s.kind === 'kegbox' ? CB.kegbox.w : s.kind === 'cooler' ? CB.cooler.w : s.kind === 'kegs' ? [2 * kegPitch(s) + 0.01, 4 * kegPitch(s)] : [tankPitch(s) + 0.02, 3 * tankPitch(s) + 0.02]),
      d: (s) => (s.kind === 'kegbox' ? CB.kegbox.d : s.kind === 'cooler' ? CB.cooler.d : s.kind === 'kegs' ? [2 * KEG[s.keg].r + 0.08, 2 * KEG[s.keg].r + 0.12] : [2 * TANK[s.tank].r + 0.06, 2 * TANK[s.tank].r + 0.08]),
      h: (s) => {
        if (s.kind === 'kegbox' || s.kind === 'cooler') return CB[s.kind].h;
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
      if (def('door') && s.kind !== 'cooler' && s.door !== 'shut') out.push('only the walk-in has a door to open (shut as a placeholder)');
      return out;
    },
    styles: {
      bar: { kind: ['kegs', 'co2', 'kegbox', 'cooler'] },
      izakaya: { kind: ['kegs', 'co2', 'kegbox'] },
      karaoke: { kind: ['kegs', 'co2', 'kegbox'] },
    },
    palette(s, r) {
      return {
        cap: pick([0xc83a2a, 0x2a5aa8, 0xe8b81a, 0x2a8a4a, 0xe8e4da], r),
        tank: pick([0xc8ccd0, 0x2e3032, 0x5a6a5a, 0xc8ccd0], r),
        strap: pick([0xe8b81a, 0x2e3032, 0xd86a1a], r),
        bracket: pick([0x2e3032, 0x8a8e92, 0xe8b81a], r),
        seed: Math.floor(r() * 1e9),
        // (added after seed, so the older kinds' rolls are unchanged)
        box: pick([0xc8ccd0, 0x1e1e20, 0xc8ccd0], r),
        panel: pick([0xe8e8e4, 0xc8ccd0, 0xd8d8d2], r),
        handles: pick([0x2a2a2c, 0xc83a2a, 0x2a5aa8, 0xe8b81a, 0x6a4a32], r),
      };
    },
    details(s) {
      if (s.kind === 'kegbox') return ['foot', 'cabinet', 'top', 'grille', 'door', 'door.0.pull', 'door.0.hinge', 'tower', 'tower.bar', 'faucet', 'faucet.0.handle', 'drip', 'drip.grate'];
      if (s.kind === 'cooler') return ['wall', 'ceiling', 'door', 'door.hinge', 'door.handle', 'door.kick', 'strip', 'strip.bar', 'evaporator', 'thermo', 'tank', 'tank.0.valve', 'regulator', 'bracket', 'strap', 'line'].concat(s.door === 'open' ? ['keg', 'keg.0.coupler'] : []);
      if (s.kind === 'kegs') return s.layout === 'tapped' ? ['keg', 'keg.0.chime', 'keg.0.valve', 'keg.0.coupler', 'line'] : ['keg', 'keg.0.chime', 'keg.0.cap'];
      return ['tank', 'tank.0.valve', 'regulator', 'regulator.gauge', 'bracket', 'line', s.hold === 'chain' ? 'chain' : 'strap'];
    },
    build: (s, lod, m) => (s.kind === 'kegbox' ? buildKegbox(s, lod, m) : s.kind === 'cooler' ? buildCooler(s, lod, m) : buildCellar(s, lod, m)),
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

  // the keg box: a direct-draw cooler (stainless or black) on leveling feet, one to three doors
  // with pulls and hinges, the condenser grille under them, a stainless top; on it a chrome T tower
  // with two to six faucets and their tap handles, the drip tray under the spouts
  function buildKegbox(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod, foot, barPull } = T, R = F.rng(s.colors.seed | 0);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const steel = s.colors.box !== 0x1e1e20, bMat = steel ? 'stainless' : 'powder', kBx = lin(s.colors.box), kS = lin(F.STEEL), kC = lin(F.CHROME);
    const zt = 0.91, zf = 0.06, nd = W < 1.25 ? 1 : W < 1.6 ? 2 : 3;
    const COL = [0x2a2a2c, 0xc83a2a, 0x2a5aa8, 0xe8b81a, 0x6a4a32, 0x2a8a4a, 0xe8e4da];    const fx = nd === 3 ? [x0 + 0.06, 0, x1 - 0.06] : [x0 + 0.06, x1 - 0.06];
    let fi = 0;
    for (const x of fx) for (const y of [yf + 0.08, yb - 0.06]) foot('foot.' + fi++, x, y, zf, 0.022, 'stainless', kS);
    box('cabinet', bMat, x0, x1, yf + 0.02, yb, zf, zt - 0.03, N(0.008, 0), kBx);
    box('top', 'stainless', x0, x1, yf, yb, zt - 0.03, zt, N(0.006, 0), kS);
    box('grille', 'iron', x0 + 0.03, x1 - 0.03, yf + 0.014, yf + 0.02, zf + 0.015, zf + 0.095, 0, T.kDark, SHARP);
    if (hi) for (let z = zf + 0.03; z < zf + 0.09; z += 0.02) box('grille.slat', 'iron', x0 + 0.035, x1 - 0.035, yf + 0.008, yf + 0.014, z, z + 0.006, 0, T.kDark, SHARP);
    // the doors, hinged at the outside ends, their pulls toward the middle
    const dw = (W - 0.06 - (nd - 1) * 0.006) / nd, dz0 = zf + 0.12, dz1 = zt - 0.05;
    for (let i = 0; i < nd; i++) {
      const xa = x0 + 0.03 + i * (dw + 0.006), xb = xa + dw, left = nd === 1 || i < nd / 2;
      box('door.' + i, bMat, xa, xb, yf, yf + 0.02, dz0, dz1, N(0.004, 0), kBx.map((v) => v * 0.96));
      const px = left ? xb - 0.05 : xa + 0.05;
      if (hi) barPull('door.' + i + '.pull', [px, yf - 0.03, dz1 - 0.08], [px, yf - 0.03, dz1 - 0.34], [0, 0.032, 0], 0.009, 0.006, kC);
      else box('door.' + i + '.pull', 'chrome', px - 0.01, px + 0.01, yf - 0.04, yf, dz1 - 0.35, dz1 - 0.07, 0, kC, SHARP);
      const hx = left ? xa : xb;
      if (hi) { // (the door's folded rim, a name plate, how cold it is)
        const e = 0.03, kR = kBx.map((v) => v * (steel ? 0.82 : 1.7)), xm = (xa + xb) / 2, fr = (a, b, z0, z1) => box('door.' + i + '.rim', bMat, a, b, yf - 0.0034, yf + 0.0004, z0, z1, 0, kR, SHARP);
        fr(xa + 0.012, xa + e, dz0 + 0.012, dz1 - 0.012); fr(xb - e, xb - 0.012, dz0 + 0.012, dz1 - 0.012); fr(xa + e, xb - e, dz0 + 0.012, dz0 + e); fr(xa + e, xb - e, dz1 - e, dz1 - 0.012);
        const pw = Math.min(0.15, dw / 2 - 0.09), zp = (dz0 + dz1) / 2 + 0.06, t = ['LAGER', 'ALE', 'STOUT', 'CIDER', 'PILSNER'][((s.colors.seed | 0) + i * 2) % 5];
        box('door.' + i + '.plate', 'gloss', xm - pw, xm + pw, yf - 0.0045, yf + 0.0004, zp - 0.06, zp + 0.06, 0, lin(COL[((s.colors.seed | 0) + i) % 3]), SHARP); F.words(m, 'door.' + i + '.text', 'gloss', t, xm, zp - 0.024, 0.048, yf - 0.0086, yf - 0.0041, lin(0xf4efe0), { wide: pw * 1.7 });
        if (!i) { box('gauge', 'plastic', xm - 0.045, xm + 0.045, yf - 0.0045, yf + 0.0004, dz1 - 0.09, dz1 - 0.045, 0, T.kDark, SHARP); F.words(m, 'gauge.text', 'gloss', '36', xm, dz1 - 0.08, 0.025, yf - 0.0086, yf - 0.0041, lin(0x6ae0f0), {}); }
      }
      if (hi) for (const [z, j] of [[dz1 - 0.08, 0], [dz0 + 0.08, 1]]) box('door.' + i + '.hinge.' + j, 'chrome', hx - 0.009, hx + 0.009, yf - 0.008, yf + 0.004, z - 0.03, z + 0.03, 0.002, kC);
    }
    // the T tower on its flange, the faucets on the bar's front with their tap handles
    const nf = Math.min(6, 2 + Math.floor(R() * [0, 2, 3, 5][nd])), sp = 0.09, bl = (nf - 1) * sp + 0.14, zT = H - 0.185, ty = -0.02, kH = lin(s.colors.handles);
    lathe('tower.base', 'chrome', [0, ty, zt], [0, 0, 1], [[0, 0.06], [0.012, 0.05], [0.02, 0.04]], N(24, 8), kC);
    lathe('tower', 'chrome', [0, ty, zt + 0.01], [0, 0, 1], [[0, 0.032], [zT - zt - 0.025, 0.032]], N(20, 8), kC);
    lathe('tower.bar', 'chrome', [-bl / 2, ty, zT], [1, 0, 0], [[0, 0.02], [0.012, 0.033], [0.02, 0.035], [bl - 0.02, 0.035], [bl - 0.012, 0.033], [bl, 0.02]], N(20, 8), kC);
    for (let i = 0; i < nf; i++) {
      const x = -bl / 2 + 0.07 + i * sp, yF = ty - 0.09, hl = H - zT - 0.055, kHi = i === 0 ? kH : lin(pick(COL, R));
      if (!hi) continue;
      rod('faucet.' + i + '.shank', 'chrome', [x, ty - 0.025, zT], [x, yF + 0.012, zT], 0.011, kC, { n: 10 });
      lathe('faucet.' + i, 'chrome', [x, yF, zT - 0.065], [0, 0, 1], [[0, 0.008], [0.02, 0.011], [0.035, 0.016], [0.075, 0.016], [0.09, 0.011]], 14, kC);
      rod('faucet.' + i + '.lever', 'chrome', [x, yF, zT + 0.02], [x, yF, zT + 0.062], 0.006, kC, { n: 8 });
      lathe('faucet.' + i + '.handle', 'plastic', [x, yF, zT + 0.055], [0, 0, 1], [[0, 0.011], [0.02, 0.016], [hl - 0.012, 0.018], [hl, 0.012]], 12, kHi);
      box('faucet.' + i + '.badge', 'paper', x - 0.009, x + 0.009, yF - 0.0195, yF - 0.0145, zT + 0.055 + hl * 0.4, zT + 0.055 + hl * 0.7, 0, lin(i % 2 ? 0xf0d890 : 0xf4efe0), SHARP);    }
    if (!hi) {
      const xa = -bl / 2 + 0.07 - 0.018, xb = -bl / 2 + 0.07 + (nf - 1) * sp + 0.018;
      box('faucet', 'chrome', xa, xb, ty - 0.108, ty - 0.03, zT - 0.065, zT + 0.05, 0, kC, SHARP);
      box('faucet.handle', 'plastic', xa, xb, ty - 0.108, ty - 0.072, zT + 0.05, H, 0, kH, SHARP);
    }
    box('drip', 'stainless', -bl / 2 + 0.02, bl / 2 - 0.02, ty - 0.17, ty - 0.065, zt, zt + 0.025, N(0.003, 0), kS);
    box('drip.grate', 'iron', -bl / 2 + 0.03, bl / 2 - 0.03, ty - 0.16, ty - 0.075, zt + 0.025, zt + 0.029, 0, T.kDark, SHARP);
    return {
      mount: 'floor', clearance: { front: 0.8, back: 0.05, side: 0.05 },
      probes: [{ name: 'top', x: x1 - 0.1, y: yb - 0.08, range: [0.88, 0.95] }, { name: 'height', size: 'h', value: H, range: CB.kegbox.h }],
      surfaces: [{ rect: [x0 + 0.05, ty + 0.07, x1 - 0.05, yb - 0.04], z: zt }],
    };
  }

  // the keg walk-in: insulated panels round a box on the room's floor (no floor panel), the door
  // opening near its left end with a strip curtain across it; the solid door on its hinges, shut or
  // swung open 90 degrees (then the tapped kegs along the back wall show through the strips), the
  // evaporator under the ceiling, the thermometer by the door; in the bay at its right side (CB.bay
  // of its w) two 50 lb CO2 cylinders strapped to a bracket on its side wall, the regulator's line
  // into the wall
  function buildCooler(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod } = T, kDark = T.kDark;
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const xb = x1 - CB.bay, Tw = 0.1, open = s.door === 'open', zi = H - Tw;
    const steel = s.colors.panel === 0xc8ccd0, pMat = steel ? 'stainless' : 'gloss', kP = lin(s.colors.panel), kS = lin(F.STEEL), kC = lin(F.CHROME), rr = N(0.008, 0);
    const dw = 0.86, xd0 = x0 + 0.28, xd1 = xd0 + dw, dh = 2.0;
    box('wall.back', pMat, x0, xb, yb - Tw, yb, 0, zi, rr, kP);
    box('wall.left', pMat, x0, x0 + Tw, yf + Tw, yb - Tw, 0, zi, rr, kP);
    box('wall.right', pMat, xb - Tw, xb, yf + Tw, yb - Tw, 0, zi, rr, kP);
    box('wall.front.0', pMat, x0, xd0, yf, yf + Tw, 0, zi, rr, kP);
    box('wall.front.1', pMat, xd1, xb, yf, yf + Tw, 0, zi, rr, kP);
    box('wall.front.2', pMat, xd0, xd1, yf, yf + Tw, dh, zi, rr, kP);
    box('ceiling', pMat, x0, xb, yf, yb, zi, H, rr, kP);
    // the door: u along it from the hinge, v out from its back face; shut it lies over the opening,
    // open it stands out from the wall along -y
    const hx = xd0 - 0.03, dW = dw + 0.06, t = 0.1;
    const dbox = (name, mat, u0, u1, v0, v1, z0, z1, r, k, o) => (open ? box(name, mat, hx - v1, hx - v0, yf - u1, yf - u0, z0, z1, r, k, o) : box(name, mat, hx + u0, hx + u1, yf - v1, yf - v0, z0, z1, r, k, o));
    const dpt = (u, v, z) => (open ? [hx - v, yf - u, z] : [hx + u, yf - v, z]);
    dbox('door', pMat, 0, dW, 0, t, 0.012, dh + 0.03, rr, kP);
    dbox('door.kick', 'stainless', 0.03, dW - 0.03, t, t + 0.004, 0.04, 0.34, 0, kS, SHARP);
    for (const [z, j] of [[0.42, 0], [1.2, 1], [1.8, 2]]) dbox('door.hinge.' + j, 'chrome', 0.006, 0.12, t, t + 0.008, z - 0.05, z + 0.05, N(0.002, 0), kC);
    // the door's hardware, the panels' joints and the plate along their feet
    const seed = s.colors.seed | 0, zp = [0, 0.42, 0.9][seed % 3];
    F.coldDoor(T, { put: (n, mt, u0, u1, v0, v1, z0, z1, r, k, o) => dbox(n, mt, u0, u1, v0, v1, z0, z1, r, k, o), at: dpt, out: open ? [-1, 0, 0] : [0, -1, 0], hi, a: 0, b: dW, v: t, vf: open ? t - 0.02 : 0, dh: dh + 0.03, k: kP, window: seed % 2 === 1, hinges: [0.42, 1.2, 1.8].map((z) => [z - 0.05, z + 0.05]), vh: t + 0.008, vk: t + 0.004, kick: 0.34, leaf: true });
    const side = (x, e) => ({ put: (n, mt, u0, u1, v0, v1, z0, z1, r, k, o) => box(n, mt, Math.min(x + e * v0, x + e * v1), Math.max(x + e * v0, x + e * v1), u0, u1, z0, z1, r, k, o), at: (u, v, z) => [x + e * v, u, z], out: [e, 0, 0] });
    const W2 = { hi, name: 'wall', H, k: kP, plate: zp };
    F.coldwall(T, Object.assign(side(x0, -1), W2, { u0: yf, u1: yb, corners: [yf + 0.012] }));
    F.coldwall(T, Object.assign(side(xb, 1), W2, { u0: yf, u1: yb, corners: [yf + 0.012] }));
    F.coldwall(T, Object.assign({ put: (n, mt, u0, u1, v0, v1, z0, z1, r, k, o) => box(n, mt, u0, u1, yf - v1, yf - v0, z0, z1, r, k, o), at: (u, v, z) => [u, yf - v, z], out: [0, -1, 0] }, W2, { u0: x0, u1: xb, gaps: [[xd0 - 0.05, xd1 + 0.05]], clear: [[xd1 + 0.14, xd1 + 0.3]] }));
    // the strip curtain on its bar under the header, strips lapped front and back
    const ys = yf + Tw / 2, film = { as: { sharp: true, solid: false } }, kStrip = lin(0xc8dcd8);
    box('strip.bar', 'stainless', xd0, xd1, ys - 0.015, ys + 0.015, dh - 0.06, dh, N(0.003, 0), kS);
    if (hi) {
      const k = Math.ceil((dw - 0.05) / 0.15);
      for (let i = 0; i < k; i++) {
        const a = xd0 + 0.01 + i * 0.15, b = Math.min(xd1 - 0.01, a + 0.2), y0 = ys + (i % 2 ? 0.002 : -0.005);
        box('strip.' + i, 'glass', a, b, y0, y0 + 0.003, 0.015, dh - 0.04, 0, kStrip, film);
      }
    } else box('strip', 'glass', xd0 + 0.01, xd1 - 0.01, ys - 0.004, ys + 0.004, 0.015, dh - 0.04, 0, kStrip, film);
    // the evaporator under the ceiling at the back, its two fans
    const xm = (x0 + xb) / 2;
    box('evaporator', 'powder', xm - 0.4, xm + 0.4, yb - Tw - 0.32, yb - Tw, zi - 0.32, zi, N(0.006, 0), lin(0xe8e8e4));
    if (hi) for (const [x, j] of [[xm - 0.19, 0], [xm + 0.19, 1]]) lathe('evaporator.fan.' + j, 'iron', [x, yb - Tw - 0.32, zi - 0.16], [0, -1, 0], [[0, 0.12], [0.006, 0.11]], 20, kDark);
    // the thermometer by the door
    box('thermo', 'plastic', xd1 + 0.16, xd1 + 0.28, yf - 0.025, yf, 1.5, 1.6, N(0.003, 0), kDark);
    if (hi) box('thermo.read', 'screen', xd1 + 0.175, xd1 + 0.265, yf - 0.028, yf - 0.025, 1.53, 1.58, 0, lin(0x6a1a1a), { as: { sharp: true, solid: false } });
    // (door open) the tapped half barrels along the back wall, their beer lines up the wall
    if (open) {
      const r = KEG.half.r, kh = KEG.half.h, span = xb - x0 - 2 * Tw - 0.1, nk = Math.max(1, Math.min(4, Math.floor(span / 0.44))), cy = yb - Tw - 0.025 - r, yw = yb - Tw - 0.0075;
      for (let i = 0; i < nk; i++) {
        const cx = x0 + Tw + 0.05 + 0.44 * (i + 0.5), nm = 'keg.' + i;
        if (!hi) lathe(nm, 'stainless', [cx, cy, 0], [0, 0, 1], [[0, r + 0.008], [kh + CHIME, r + 0.008]], 12, kS);
        else {
          lathe(nm, 'stainless', [cx, cy, 0], [0, 0, 1], [[0, r - 0.008], [0.008, r], [kh * 0.28 - 0.012, r], [kh * 0.28, r + 0.008], [kh * 0.28 + 0.012, r], [kh * 0.72 - 0.012, r], [kh * 0.72, r + 0.008], [kh * 0.72 + 0.012, r], [kh - 0.008, r], [kh, r - 0.008]], 32, kS);
          m.as(nm + '.chime', 'stainless', () => K.revolve(m, snap([cx, cy, kh]), [0, 0, 1], [[0, r - 0.004], [CHIME, r - 0.004], [CHIME, r - 0.016], [0, r - 0.016], [0, r - 0.004]], 32, kS, [false, false]), { joint: true });
        }
        const zc = kh + N(0.03, 0.045), zTop = kh + 0.105, zl = kh + 0.25;
        lathe(nm + '.coupler', 'chrome', [cx, cy, zc], [0, 0, 1], [[0, 0.034], [zTop - zc - 0.035, 0.034], [zTop - zc - 0.025, 0.02], [zTop - zc, 0.012]], N(16, 6), kC);
        const kBeer = lin(0xd8dcd0);
        rod('line.' + i + '.0', 'plastic', [cx, cy, zTop - 0.004], [cx, cy, zl], 0.0065, kBeer, { n: N(8, 4) });
        rod('line.' + i + '.1', 'plastic', [cx, cy, zl], [cx, yw, zl], 0.0065, kBeer, { n: N(8, 4) });
        rod('line.' + i + '.2', 'plastic', [cx, yw, zl], [cx, yw, Math.abs(cx - (x0 + xb) / 2) < 0.41 ? zi - 0.32 : zi], 0.0065, kBeer, { n: N(8, 4) });
      }
    }
    // the CO2 bay: the bracket on the side wall, two 50 lb cylinders strapped to its arms, the
    // regulator on the lead one and its line into the wall
    const { r, h: th } = TANK.large, txc = xb + 0.03 + 0.012 + r, zc = th * 0.62, tys = [yf + 0.35, yf + 0.62];
    const kT = lin(s.colors.tank), silver = s.colors.tank === 0xc8ccd0, kBr = lin(0xc9a14a), kBk = lin(s.colors.bracket);
    box('bracket', 'powder', xb, xb + 0.03, tys[0] - 0.16, tys[1] + 0.16, zc - 0.035, zc + 0.035, N(0.003, 0), kBk);
    tys.forEach((ty, i) => {
      const nm = 'tank.' + i;
      lathe(nm, silver ? 'aluminum' : 'powder', [txc, ty, 0], [0, 0, 1], [[0, r * 0.92], [0.015, r], [th - r * 0.75, r], [th - r * 0.3, r * 0.72], [th - 0.01, r * 0.3], [th, r * 0.25]], N(28, 12), kT);
      lathe(nm + '.valve', 'brass', [txc, ty, th - 0.004], [0, 0, 1], [[0, 0.022], [0.074, 0.022]], N(12, 4), kBr);
      if (hi) lathe(nm + '.valve.wheel', 'plastic', [txc, ty, th + 0.07], [0, 0, 1], [[0, 0.035], [0.012, 0.035]], 16, kDark);
      for (const [sy, j] of [[-1, 0], [1, 1]]) {
        const ya = ty + sy * (r + 0.0055), yb2 = ty + sy * (r + 0.0175);
        box('bracket.arm.' + i + '.' + j, 'powder', xb + 0.03, txc, Math.min(ya, yb2), Math.max(ya, yb2), zc - 0.02, zc + 0.02, N(0.002, 0), kBk);
      }
      if (hi) {
        m.as('strap.' + i, 'fabric', () => K.revolve(m, snap([txc, ty, 0]), [0, 0, 1], [[zc - 0.02, r + 0.0052], [zc + 0.02, r + 0.0052], [zc + 0.02, r + 0.0012], [zc - 0.02, r + 0.0012], [zc - 0.02, r + 0.0052]], 28, lin(s.colors.strap), [false, false]), { joint: true });
        box('strap.' + i + '.buckle', 'chrome', txc + r + 0.0044, txc + r + 0.0132, ty - 0.022, ty + 0.022, zc - 0.026, zc + 0.026, 0.002, kC);
      }
    });
    const zr = th + 0.04, ty0 = tys[0];
    lathe('regulator', 'brass', [txc - 0.018, ty0, zr], [-1, 0, 0], [[0, 0.018], [0.025, 0.018], [0.025, 0.032], [0.07, 0.032]], N(16, 6), kBr);
    if (hi) {
      lathe('regulator.gauge', 'chrome', [txc - 0.06, ty0 - 0.03, zr - 0.005], [0, -1, 0], [[0, 0.033], [0.022, 0.033]], 20, kC);
      lathe('regulator.gauge.face', 'paper', [txc - 0.06, ty0 - 0.052, zr - 0.005], [0, -1, 0], [[0, 0.028], [0.0035, 0.028]], 20, lin(0xf2f0ea));
    }
    rod('line', 'rubber', [txc - 0.085, ty0, zr], [xb - 0.004, ty0, zr], 0.0055, lin(0xc83a2a), { n: N(8, 4) });
    // collision: the box (and the shut door before it), the open door, the bay
    const collide = [{ min: [x0, open ? yf - 0.03 : yf - t - 0.05, 0], max: [xb, yb, H] }, { min: [xb, tys[0] - r - 0.02, 0], max: [txc + r + N(0.014, 0.001), tys[1] + r + 0.02, th + 0.09] }];
    if (open) collide.push({ min: [hx - t - 0.05, yf - dW - 0.005, 0], max: [hx + 0.015, yf, dh + 0.04] });
    return { mount: 'floor', clearance: { front: open ? 0.4 : 1.1, back: 0, side: 0.05 }, probes: [{ name: 'height', size: 'h', value: H, range: CB.cooler.h }], collide };
  }

  // ---- pressing ----------------------------------------------------------------------------------
  const PK = {
    press: { w: [1.1, 1.3], d: [0.8, 0.95], h: [1.35, 1.5] },
    spotter: { w: [1.1, 1.35], d: [0.6, 0.72], h: [1.35, 1.55] },
    form: { w: [0.56, 0.7], d: [0.6, 0.75], h: (s) => ({ shirt: [1.72, 1.9], jacket: [1.78, 1.95], pants: [1.5, 1.68] })[s.form] },
    bagger: { w: [0.9, 1.3], d: [0.6, 0.8], h: [2.05, 2.2] },
    // the finished-order rack (two rails of bagged orders, numbered slot tags on the upper one) and
    // the tag station (a counter-height desk: the tag printer, the tag gun, a roll of tags, the
    // soiled-order bins under it)
    orders: { w: [0.6, 3.2], d: [0.55, 0.65], h: [2.0, 2.3] },
    tagger: { w: [0.8, 1.3], d: [0.5, 0.65], h: [0.88, 0.95] },
  };
  const TICKET = [0xe8a0b0, 0xf0d060, 0x8ac0e0, 0x9ad0a0, 0xf0a860];
  const BAG = [0xe8eef0, 0xd8e2e8, 0xf2f0ea, 0xdce6ec];
  const CLOTH = [0x2a3a5a, 0x3a3c40, 0x6a2a2a, 0x8a7a5a, 0xe8e2d4, 0x4a5a3a, 0x5a4a6a, 0xf2f0ea];
  F.family({
    id: 'pressing', name: 'Pressing room', kind: 'equipment',
    budget: (s) => ({ l0: { press: 14000, spotter: 9000, form: 6000, bagger: 9000, orders: 6000 + Math.round(s.w * 12500), tagger: 6000 }[s.kind], l1: { press: 600, spotter: 600, form: 800, bagger: 900, orders: 300 + Math.round(s.w * 100), tagger: 500 }[s.kind] }),
    slots: { kind: Object.keys(PK), form: ['shirt', 'jacket', 'pants'] },
    dims: { w: (s) => PK[s.kind].w, d: (s) => PK[s.kind].d, h: (s) => (typeof PK[s.kind].h === 'function' ? PK[s.kind].h(s) : PK[s.kind].h) },
    rules(s) {
      const out = [];
      if (s.form !== undefined && s.kind !== undefined && s.kind !== 'form' && s.form !== 'shirt') out.push('only a finishing form has a shape (shirt as a placeholder)');
      return out;
    },
    styles: { cleaners: { kind: ['press', 'spotter', 'form', 'bagger', 'orders', 'tagger'] } },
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
        form: ['base', 'base.kick', 'column', 'form', 'panel', 'panel.button', 'pedal', 'clamp'].concat(s.form === 'pants' ? ['clamp.leg'] : s.form === 'jacket' ? ['collar'] : ['clamp.tail']),
        bagger: ['foot', 'upright', 'rail', 'head', 'head.button', 'roll', 'roll.core', 'roll.bracket', 'roll.film', 'chute', 'bag', 'bar', 'pedal'],
        orders: ['foot', 'post', 'rail', 'garment'],
        tagger: ['cabinet', 'top', 'shelf', 'bin', 'printer', 'gun', 'roll'],
      })[s.kind];
    },
    build: (s, lod, m) => buildPressing(s, lod, m),
  });

  function buildPressing(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod, knob, prism } = T, R = F.rng(s.colors.seed | 0);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kB = lin(s.colors.body), kS = lin(F.STEEL), kC = lin(F.CHROME), kRub = T.kRub;
    if (s.kind === 'form') return buildForm(s, hi, m, T);
    if (s.kind === 'bagger') return buildBagger(s, hi, m, T);
    if (s.kind === 'orders') return buildOrders(s, hi, m, T);
    if (s.kind === 'tagger') return buildTagger(s, hi, m, T);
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
        box('gauge.hand', 'gloss', 0.058, 0.062, yb - 0.282, yb - 0.278, H - 0.302, H - 0.276, 0, T.kDark, SHARP);
        // (the base's service door: its rim, louvers, latch and warning; the steam pipe up the column, its valve; a bar over the pads)
        const a = x0 + 0.19, b = x1 - 0.19, kR = kB.map((v) => v * 1.5), at = (n, mat, u, v, e, f, k, d = 0.004) => box(n, mat, u, v, yb0 - d, yb0 + 0.0005, e, f, 0, k, SHARP);
        F.rim((u, v, e, f) => at('base.rim', 'powder', u, v, e, f, kR), a, b, 0.12, zt - 0.16, 0.018); for (let i = 0; i < 6; i++) at('base.vent', 'iron', a + 0.06, b - 0.06, 0.16 + i * 0.028, 0.172 + i * 0.028, T.kDark); at('base.latch', 'chrome', b - 0.05, b - 0.03, 0.4, 0.47, kC, 0.012);
        const xm = (a + b) / 2 - 0.02; at('base.note', 'paper', xm - 0.12, xm + 0.12, 0.42, 0.54, lin(0xf0c428)); F.words(m, 'base.text', 'gloss', 'HOT STEAM', xm, 0.485, 0.034, yb0 - 0.0082, yb0 - 0.0036, T.kDark, { wide: 0.21 }); F.words(m, 'base.text', 'gloss', 'MIND YOUR HANDS', xm, 0.443, 0.02, yb0 - 0.0082, yb0 - 0.0036, T.kDark, { wide: 0.21 });
        rod('pipe', 'brass', [-0.07, yb - 0.262, zt - 0.001], [-0.07, yb - 0.262, H - 0.16], 0.012, lin(0xb8924a), { n: 8 }); for (const z of [zt + 0.08, H - 0.2]) box('pipe.clip', 'chrome', -0.09, -0.05, yb - 0.278, yb - 0.2495, z, z + 0.018, 0, kC, SHARP); lathe('pipe.valve', 'gloss', [-0.07, yb - 0.272, zt + 0.2], [0, -1, 0], [[0, 0.01], [0.03, 0.01], [0.031, 0.032], [0.04, 0.032]], 14, lin(0xb8322a));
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

  // a loft of level ellipses ([z, ax, ay] each, about (cx, cy)), capped at both ends unless o.caps
  // is false (then an open sleeve, not solid): a finishing form's bag, a collar
  function loft(m, name, mat, cx, cy, rings, n, k, o = {}) {
    const caps = o.caps !== false;
    [cx, cy] = snap([cx, cy]);
    m.as(name, mat, () => {
      const P = rings.map(([z, ax, ay]) => Array.from({ length: n }, (_, i) => { const t = (2 * Math.PI * i) / n; return [cx + ax * Math.cos(t), cy + ay * Math.sin(t), z]; }));
      const nr = (j, i) => {
        const [, ax, ay] = rings[j], t = (2 * Math.PI * i) / n, tt = [-ax * Math.sin(t), ay * Math.cos(t), 0];
        return K.unit(K.cross(tt, K.sub(P[Math.min(rings.length - 1, j + 1)][i], P[Math.max(0, j - 1)][i])));
      };
      for (let j = 0; j + 1 < rings.length; j++) for (let i = 0; i < n; i++) {
        const i2 = (i + 1) % n, A = P[j][i], B = P[j][i2], C = P[j + 1][i2], Dd = P[j + 1][i];
        const na = nr(j, i), nb = nr(j, i2), nc = nr(j + 1, i2), nd = nr(j + 1, i);
        m.tri(A, B, C, K.unit(K.add(K.add(na, nb), nc)), k, na, nb, nc);
        m.tri(A, C, Dd, K.unit(K.add(K.add(na, nc), nd)), k, na, nc, nd);
      }
      if (!caps) return;
      for (const [j, dz] of [[0, -1], [rings.length - 1, 1]]) {
        const o2 = [cx, cy, rings[j][0]], nn = [0, 0, dz];
        for (let i = 0; i < n; i++) m.tri(o2, P[j][i], P[j][(i + 1) % n], nn, k);
      }
    }, { joint: true, solid: caps });
  }
  // the bag outlines of the finishing forms: [height share, half width, half depth]; L, the height
  const FORMS = {
    shirt: { L: 0.72, rings: [[0, 0.17, 0.1], [0.05, 0.19, 0.11], [0.3, 0.2, 0.115], [0.55, 0.222, 0.128], [0.72, 0.232, 0.13], [0.8, 0.224, 0.12], [0.86, 0.19, 0.104], [0.9, 0.12, 0.08], [0.925, 0.07, 0.06], [1, 0.064, 0.055]] },
    jacket: { L: 0.78, rings: [[0, 0.18, 0.11], [0.3, 0.2, 0.12], [0.55, 0.232, 0.134], [0.74, 0.252, 0.138], [0.8, 0.266, 0.13], [0.855, 0.25, 0.118], [0.895, 0.15, 0.09], [0.92, 0.075, 0.062], [1, 0.066, 0.056]] },
    pants: { L: 0.46, rings: [[0, 0.19, 0.13], [0.04, 0.215, 0.145], [0.3, 0.232, 0.15], [0.6, 0.21, 0.138], [0.85, 0.178, 0.115], [1, 0.165, 0.105]] },
  };

  // the finishing form: the steam cabinet on its kick, the control box and pedal, the column up to
  // the bag (a shirt or jacket torso with its clamps, or the pants topper with its leg clamps)
  function buildForm(s, hi, m, T) {
    const N = (a, b) => (hi ? a : b), { box, rod, knob } = T, kDark = T.kDark;
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kB = lin(s.colors.body), kS = lin(F.STEEL), kC = lin(F.CHROME), kPad = lin(s.colors.pad);
    const zc = 0.78, yc0 = yf + 0.14, cy = (yc0 + yb) / 2, F0 = FORMS[s.form], L = F0.L, zb = H - L;
    const ayAt = (f) => { const r = F0.rings; for (let i = 0; i + 1 < r.length; i++) if (f <= r[i + 1][0]) return r[i][2] + ((r[i + 1][2] - r[i][2]) * (f - r[i][0])) / (r[i + 1][0] - r[i][0]); return r[r.length - 1][2]; };
    box('base.kick', 'powder', x0 + 0.03, x1 - 0.03, yc0 + 0.03, yb - 0.03, 0, 0.05, N(0.004, 0), kDark);
    box('base', 'powder', x0, x1, yc0, yb, 0.05, zc, N(0.01, 0), kB);
    if (hi) box('base.vent', 'iron', x0 + 0.08, x1 - 0.08, yc0 - 0.004, yc0, 0.12, 0.26, 0, kDark, SHARP);
    box('panel', 'powder', x0 + 0.03, x0 + 0.2, yc0, yc0 + 0.12, zc, zc + 0.09, N(0.006, 0), kB.map((v) => v * 0.8));
    if (hi) for (const [x, c, i] of [[x0 + 0.08, 0x2a8a4a, 0], [x0 + 0.15, 0xc83a2a, 1]]) knob('panel.button.' + i, x, yc0, zc + 0.045, lin(c), 0.014);
    else box('panel.button', 'plastic', x0 + 0.065, x0 + 0.165, yc0 - 0.02, yc0, zc + 0.03, zc + 0.06, 0, kDark, SHARP);
    box('pedal', 'treadplate', -0.11, 0.11, yf, yc0, 0, 0.05, N(0.004, 0), lin(0x8a8e92));
    rod('column', 'chrome', [0, cy, zc], [0, cy, zb + 0.012], 0.035, kC, { n: N(16, 8) });
    loft(m, 'form', 'fabric', 0, cy, F0.rings.map(([f, ax, ay]) => [zb + f * L, ax, ay]), N(28, 8), kPad);
    if (s.form === 'pants') {
      // the waistband clamp at the front, and two leg clamps hanging on rods under the topper
      box('clamp', 'stainless', -0.1, 0.1, cy - ayAt(0.93) - 0.02, cy - ayAt(0.93) + 0.006, zb + 0.86 * L, zb + 0.97 * L, N(0.004, 0), kS);
      const zl = Math.max(zc + 0.12, zb - 0.42);
      for (const [x, j] of [[-0.11, 0], [0.11, 1]]) {
        rod('clamp.leg.' + j, 'chrome', [x, cy, zb + 0.01], [x, cy, zl + 0.04], 0.008, kC, { n: N(8, 4) });
        box('clamp.leg.' + j + '.jaw', 'stainless', x - 0.07, x + 0.07, cy - 0.02, cy + 0.02, zl, zl + 0.05, N(0.004, 0), kS);
      }
    } else {
      // the front clamp down the placket, and (shirts) the tail clamp across the hem
      rod('clamp', 'stainless', [0, cy - ayAt(0.12) - 0.006, zb + 0.12 * L], [0, cy - ayAt(0.55) - 0.006, zb + 0.55 * L], 0.008, kS, { n: N(8, 4) });
      if (s.form === 'shirt') rod('clamp.tail', 'stainless', [-0.12, cy - ayAt(0.03) - 0.008, zb + 0.03 * L], [0.12, cy - ayAt(0.03) - 0.008, zb + 0.03 * L], 0.01, kS, { n: N(8, 4) });
      else loft(m, 'collar', 'fabric', 0, cy, [[zb + 0.905 * L, 0.11, 0.082], [zb + 0.96 * L, 0.085, 0.07], [zb + L - 0.005, 0.076, 0.065]], N(24, 8), kPad.map((v) => v * 0.9), { caps: false });
    }
    return { mount: 'floor', clearance: { front: 0.9, back: 0.2, side: 0.3 }, probes: [{ name: 'height', size: 'h', value: H, range: PK.form.h(s) }] };
  }

  // the finished-order rack (the assembly rack): square posts on foot rails across the rack's depth
  // (one every metre and a half), two rails along it, the orders hanging bagged from both (a few
  // gaps where orders went out), numbered slot tags along the upper rail's front (blank cards, one
  // every 0.3 m)
  function buildOrders(s, hi, m, T) {
    const N = (a, b) => (hi ? a : b), { box, rod } = T, R = F.rng(s.colors.seed | 0);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kC = lin(F.CHROME), kF = lin(0x3a3c40), rr = 0.013, np = Math.max(2, Math.ceil(W / 1.5) + 1);
    const zU = H - 0.05, zL = Math.max(0.95, zU - 1.14), xs = (i) => x0 + 0.02 + ((W - 0.04) * i) / (np - 1);
    for (let i = 0; i < np; i++) {
      const x = xs(i);
      box('foot.' + i, 'powder', x - 0.02, x + 0.02, yf + 0.02, yb - 0.02, 0, 0.03, N(0.004, 0), kF);
      box('post.' + i, 'powder', x - 0.015, x + 0.015, -0.015, 0.015, 0.03, H, N(0.003, 0), kF);
    }
    const tiers = [[zU, Math.min(1.05, zU - zL - 0.1)], [zL, Math.min(0.8, zL - 0.15)]];
    tiers.forEach(([zr, gl], j) => {
      const nm = 'rail.' + j;
      // (a rail a length between each pair of posts, its ends into their faces; on the upper one the
      // slot tags, cards standing in clips on its top, over the hangers, one part with it)
      for (let i = 0; i + 1 < np; i++) rod(nm, 'chrome', [xs(i) + 0.014, 0, zr], [xs(i + 1) - 0.014, 0, zr], rr, kC, { n: N(10, 5) });
      if (j === 0 && hi) for (let x = x0 + 0.2; x < x1 - 0.15; x += 0.3) if (!Array.from({ length: np }, (_, i) => xs(i)).some((xp) => Math.abs(xp - x) < 0.06)) box(nm, 'paper', x - 0.03, x + 0.03, -0.002, 0.002, zr + rr - 0.003, zr + rr + 0.035, 0, lin(0xf4f2ea), SHARP);
      const gt = zr - rr + 0.004;
      for (let i = 0, k = 0; i + 1 < np; i++) {
        const a = xs(i) + 0.03, b = xs(i + 1) - 0.03;
        if (!hi) { box('garment.' + j, 'fabric', a + 0.01, b - 0.01, -0.22, 0.22, gt - gl, gt, 0, lin(BAG[0]), SHARP); continue; }
        const n = Math.max(2, Math.floor((b - a - 0.02) / 0.055)), pitch = (b - a - 0.02) / n;
        // (order by order: two to four things together, the first with the ticket; one day's tickets one color)
        let left = 0, kt = null, cape = null;
        for (let q = 0; q < n; q++) {
          if (!left) { if (R() < 0.3) continue; left = 2 + Math.floor(R() * 3); kt = lin(pick(TICKET, R)); cape = R() < 0.55 ? lin(pick([0x2a5aa0, 0xb0342c, 0x2a7a5a], R)) : null; } // (a gap: an order gone out)
          const first = kt; kt = null; left--;
          const x = a + 0.01 + pitch * (q + 0.5), bag = R() < 0.88, len = gl * (0.75 + 0.25 * R());
          const kg = lin(pick(CLOTH, R)); F.garments.hang(m, 'garment.' + j + '.' + k++, [x, 0, zr], [0, 1, 0], ['shirt', 'suit', 'shirt', 'dress', 'trousers', 'coat', 'blouse'][Math.floor(kg[0] * 97 + (q >> 1)) % 7], kg, { rr, len, hw: 0.22, t: 0.021, seed: q + i * 31, bag, cape, ticket: first, near: q === 0 || q === n - 1 });
        }
      }
    });
    return { mount: 'floor', clearance: { front: 0.9, back: 0, side: 0 }, probes: [{ name: 'height', size: 'h', value: H, range: PK.orders.h }] };
  }

  // the tag station: a laminate-topped cabinet (an open shelf of bins for the soiled orders under its
  // top), the tag printer on the top with a tag out of its slot, the tag gun, a roll of tags
  function buildTagger(s, hi, m, T) {
    const N = (a, b) => (hi ? a : b), { box, openBox, lathe } = T, kDark = T.kDark, R = F.rng(s.colors.seed | 0);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kB = lin(s.colors.body), kTop = lin(0xe8e4da), zt = H - 0.03, zs = 0.42;
    box('cabinet', 'powder', x0, x1, yf + 0.02, yb, 0, zs, N(0.006, 0), kB);
    for (const [a, b, i] of [[x0, x0 + 0.02, 0], [x1 - 0.02, x1, 1]]) box('cabinet.side.' + i, 'powder', a, b, yf + 0.02, yb, zs, zt, N(0.003, 0), kB);
    box('cabinet.back', 'powder', x0 + 0.02, x1 - 0.02, yb - 0.015, yb, zs, zt, 0, kB, SHARP);
    box('top', 'plastic', x0 - 0.01, x1 + 0.01, yf, yb, zt, H, N(0.004, 0), kTop);
    box('shelf', 'powder', x0 + 0.02, x1 - 0.02, yf + 0.04, yb - 0.015, zs, zs + 0.02, 0, kB, SHARP);
    // the bins on the shelf (open tubs of a few colors, the dark inside showing)
    const nb = Math.max(1, Math.floor((W - 0.06) / 0.36)), bw = (W - 0.04 - (nb + 1) * 0.02) / nb, zbt = Math.min(zt - 0.06, zs + 0.3);
    // (L1: one block for the row)
    const kBin = [0, 1, 2, 3].map(() => lin(pick([0x2a5aa8, 0x2a8a4a, 0xc83a2a, 0xe8b81a], R)));
    if (!hi) box('bin', 'plastic', x0 + 0.04, x1 - 0.04, yf + 0.08, yb - 0.04, zs + 0.02, zbt, 0, kBin[0]);
    else for (let i = 0; i < nb; i++) {
      const a = x0 + 0.04 + i * (bw + 0.02);
      openBox('bin.' + i, 'plastic', a, a + bw, yf + 0.08, yb - 0.04, zs + 0.02, zbt - 0.05, kBin[i % 4], { t: 0.005, floorT: 0.005, r: 0.0015 });
      // (what came in: folded shirts and trousers, one on another, the top ones over the rim)
      const y9 = yf + 0.095, y8 = yb - 0.055, nf = 5, hf = (zbt - zs - 0.026) / nf;
      for (let q = 0; q < nf; q++) { const e = 0.012 + 0.014 * F.rng(s.colors.seed + i * 7 + q)(), k = lin([0xf2f0ea, 0x9ab4d0, 0x2a3550, 0xc87a6a, 0x8a8c84, 0xe0d2b0, 0x4a6a5a][(q * 3 + i * 2 + (s.colors.seed | 0)) % 7]); box('bin.' + i + '.fold', 'fabric', a + 0.008 + e, a + bw - 0.008 - (0.026 - e), y9 + (q % 2) * 0.008, y8 - ((q + 1) % 2) * 0.01, zs + 0.0245 + q * hf, zs + 0.0245 + (q + 1) * hf - 0.0006, Math.min(0.012, hf * 0.42), k); }
      { const t = ['WASH', 'PRESS', 'DRY CLEAN', 'REPAIR'][i % 4]; box('bin.' + i + '.card', 'paper', a + bw * 0.18, a + bw * 0.82, yf + 0.0765, yf + 0.0803, zs + 0.06, zs + 0.13, 0, lin(0xf4f2ea), SHARP); F.words(m, 'bin.' + i + '.card', 'gloss', t, a + bw / 2, zs + 0.081, 0.03, yf + 0.0731, yf + 0.0768, kDark, { wide: bw * 0.54 }); }
    }
    // two doors under the shelf, their pulls
    if (hi) for (const e of [-1, 1]) { const a = e < 0 ? x0 + 0.02 : 0.002, b = e < 0 ? -0.002 : x1 - 0.02; box('cabinet.door', 'powder', a, b, yf + 0.006, yf + 0.0205, 0.08, zs - 0.02, 0.003, kB); box('cabinet.pull', 'chrome', -e * -0.03 - 0.006, -e * -0.03 + 0.006, yf - 0.004, yf + 0.0065, zs - 0.16, zs - 0.05, 0.002, lin(F.CHROME)); }
    if (hi) box('cabinet.kick', 'plastic', x0 + 0.004, x1 - 0.004, yf + 0.014, yf + 0.0205, 0, 0.07, 0, kDark, SHARP);
    // the printer, its tag out of the front slot; the gun; the roll of tags
    const px = x0 + 0.22, pw = 0.2;
    box('printer', 'plastic', px - pw / 2, px + pw / 2, yb - 0.3, yb - 0.08, H, H + 0.12, N(0.01, 0), lin(0xd8dadc));
    // (the tag one part with the printer: a stub lying on the top before its slot)
    if (hi) box('printer', 'paper', px - 0.03, px + 0.03, yb - 0.42, yb - 0.3, H, H + 0.004, 0, lin(pick([0xf0c020, 0xf090b0, 0xf4f2ea, 0x7ac0e8], R)), SHARP);
    const gx = Math.min(x1 - 0.2, px + 0.26);
    box('gun', 'plastic', gx - 0.02, gx + 0.02, yf + 0.12, yf + 0.27, H, H + 0.04, N(0.006, 0), kDark);
    lathe('roll', 'paper', [gx + 0.11, yf + 0.2, H], [0, 0, 1], [[0, 0.045], [0.05, 0.045]], N(16, 6), lin(0xf4f2ea));
    return { mount: 'floor', clearance: { front: 0.8, back: 0, side: 0 }, probes: [{ name: 'height', size: 'h', value: H, range: PK.tagger.h }] };
  }

  // the bagger: two uprights on foot rails, the head across their tops cantilevered forward, the poly
  // roll on brackets over it with its film running down into the head, the chute under the head and
  // the bag hanging from it, the hanging bar (a bagged garment on it, mostly), the sealer pedal
  function buildBagger(s, hi, m, T) {
    const N = (a, b) => (hi ? a : b), { box, rod, lathe, knob } = T, kDark = T.kDark, R = F.rng(s.colors.seed | 0);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kB = lin(s.colors.body), kS = lin(F.STEEL), kC = lin(F.CHROME), kFrame = lin(0x3a3c40), kFilm = lin(0xdce8ea);
    const xu = W / 2 - 0.03, yU = yb - 0.08, zh0 = H - 0.45, zh1 = H - 0.21, yH0 = yU - 0.42, yC = yH0 + 0.2;
    const film = { as: { sharp: true, solid: false } };
    for (const [x, j] of [[-xu, 0], [xu, 1]]) {
      box('foot.' + j, 'powder', x - 0.03, x + 0.03, yf + 0.02, yb, 0, 0.04, N(0.004, 0), kFrame);
      box('upright.' + j, 'powder', x - 0.025, x + 0.025, yU - 0.025, yU + 0.025, 0.04, zh0, N(0.004, 0), kFrame);
    }
    box('rail', 'powder', -xu + 0.025, xu - 0.025, yU - 0.02, yU + 0.02, 0.14, 0.18, N(0.004, 0), kFrame);
    box('head', 'powder', x0, x1, yH0, yU + 0.03, zh0, zh1, N(0.01, 0), kB);
    if (hi) for (const [x, c, i] of [[x0 + 0.1, 0x2a8a4a, 0], [x0 + 0.17, 0xc83a2a, 1]]) knob('head.button.' + i, x, yH0, (zh0 + zh1) / 2, lin(c), 0.014);
    else box('head.button', 'plastic', x0 + 0.08, x0 + 0.19, yH0 - 0.02, yH0, (zh0 + zh1) / 2 - 0.015, (zh0 + zh1) / 2 + 0.015, 0, kDark, SHARP);
    if (hi) box('head.seal', 'iron', -0.3, 0.3, yH0 - 0.003, yH0, zh0 + 0.03, zh0 + 0.06, 0, kDark, SHARP);
    // the roll of film on its core between two brackets, the film down off its front into the head
    const rl = Math.min(0.7, W - 0.2), rr = 0.095, yR = (yH0 + yU) / 2, zr = H - rr;
    for (const [sx, j] of [[-1, 0], [1, 1]]) {
      const a = sx * (rl / 2 + 0.005), b = sx * (rl / 2 + 0.03);
      box('roll.bracket.' + j, 'powder', Math.min(a, b), Math.max(a, b), yR - 0.03, yR + 0.03, zh1, zr + 0.03, N(0.003, 0), kFrame);
    }
    // (the roll a thick tube round its core; at L1 one cylinder out to the brackets)
    if (hi) {
      lathe('roll.core', 'carton', [-rl / 2 - 0.02, yR, zr], [1, 0, 0], [[0, 0.04], [rl + 0.04, 0.04]], 16, lin(0xb8956a));
      lathe('roll', 'plastic', [-rl / 2, yR, zr], [1, 0, 0], [[0, 0.041], [0, rr - 0.004], [0.004, rr], [rl - 0.004, rr], [rl, rr - 0.004], [rl, 0.041], [0, 0.041]], 32, kFilm, { caps: [false, false] });
    } else lathe('roll', 'plastic', [-rl / 2 - 0.006, yR, zr], [1, 0, 0], [[0, rr], [rl + 0.012, rr]], 8, kFilm);
    box('roll.film', 'glass', -rl / 2 + 0.03, rl / 2 - 0.03, yR - rr + 0.0005, yR - rr + 0.0035, zh1, zr, 0, kFilm, film);
    // the chute: four plates round the bag's mouth under the head
    const cw = 0.3, cd = 0.08, zc0 = zh0 - 0.14, t = 0.004;
    if (!hi) box('chute', 'stainless', -cw, cw, yC - cd, yC + cd, zc0, zh0, 0, kS, film);
    else {
      box('chute.0', 'stainless', -cw, cw, yC - cd, yC - cd + t, zc0, zh0, 0, kS, SHARP);
      box('chute.1', 'stainless', -cw, cw, yC + cd - t, yC + cd, zc0, zh0, 0, kS, SHARP);
      box('chute.2', 'stainless', -cw, -cw + t, yC - cd + t, yC + cd - t, zc0, zh0, 0, kS, SHARP);
      box('chute.3', 'stainless', cw - t, cw, yC - cd + t, yC + cd - t, zc0, zh0, 0, kS, SHARP);
    }
    // the hanging bar from a drop bracket under the head, through the chute and out the front
    const zbar = zh0 - 0.035;
    box('bar.bracket', 'powder', -0.015, 0.015, yC + 0.1, yC + 0.13, zbar - 0.02, zh0, N(0.003, 0), kFrame);
    rod('bar', 'chrome', [0, yC + 0.115, zbar], [0, yC - 0.25, zbar], 0.011, kC, { n: N(10, 4) });
    lathe('bar.end', 'plastic', [0, yC - 0.25, zbar], [0, -1, 0], [[0, 0.016], [0.02, 0.016]], N(12, 6), kDark);
    // a bagged garment on the bar, or an empty bag
    const dressed = R() < 0.75, zg0 = Math.max(0.85, zbar - 1.05), zbag = dressed ? zg0 - 0.05 : zh0 - 0.6;
    if (dressed) {
      const kG = lin(pick([0x2a2c30, 0x3a4a6a, 0xd8d4cc, 0x6a2a2a, 0x2a4a3a, 0xc8b89a], R));
      if (hi) rod('bar.hook', 'chrome', [0, yC, zbar + 0.011], [0, yC, zbar - 0.07], 0.004, kC, { n: N(6, 4) });
      if (hi) F.garments.hang(m, 'bar.garment', [0, yC, zbar], [1, 0, 0], ['suit', 'shirt', 'dress', 'coat'][Math.floor(R() * 4)], kG, { rr: 0.011, len: zbar - zg0, hw: 0.23, t: 0.018 }); else box('bar.garment', 'fabric', -0.23, 0.23, yC - 0.015, yC + 0.015, zg0, zbar - 0.068, 0, kG);
    }
    const bi = cd - t - 0.0005, bx = cw - t - 0.0005;
    if (!hi) box('bag', 'glass', -bx, bx, yC - bi, yC + bi, zbag, zc0 + 0.03, 0, kFilm, film);
    else {
      box('bag.0', 'glass', -bx + 0.003, bx - 0.003, yC - bi, yC - bi + 0.003, zbag, zc0 + 0.03, 0, kFilm, film);
      box('bag.1', 'glass', -bx + 0.003, bx - 0.003, yC + bi - 0.003, yC + bi, zbag, zc0 + 0.03, 0, kFilm, film);
      box('bag.2', 'glass', -bx, -bx + 0.003, yC - bi, yC + bi, zbag, zc0 + 0.03, 0, kFilm, film);
      box('bag.3', 'glass', bx - 0.003, bx, yC - bi, yC + bi, zbag, zc0 + 0.03, 0, kFilm, film);
    }
    box('pedal', 'treadplate', -0.12, 0.12, yf + 0.03, yf + 0.25, 0, 0.05, N(0.004, 0), lin(0x8a8e92));
    return { mount: 'floor', clearance: { front: 1.0, back: 0.1, side: 0.2 }, probes: [{ name: 'height', size: 'h', value: H, range: PK.bagger.h }] };
  }

  // ---- the banking hall ----------------------------------------------------------------------------
  const BK = {
    teller: { w: [1.6, 7.5], d: [0.75, 0.9], h: (s) => (s.screen === 'none' ? [1.06, 1.08] : [1.8, 1.95]) },
    checkdesk: { w: [1.2, 1.8], d: [0.6, 0.75], h: [1.05, 1.1] },
    stanchion: { w: [1.2, 3.0], d: [0.34, 0.36], h: [0.95, 1.0] },
    pod: { w: [1.2, 1.8], d: [0.6, 0.75], h: [1.5, 1.65] },
    coin: { w: [0.45, 0.6], d: [0.55, 0.7], h: [1.05, 1.2] },
    // (the drive-up teller's pneumatic tube terminal: its tube runs up into the ceiling, so h is the
    // ceiling's; never rolled by a style, only asked for by its kind: js/interiors.js RECIPES.bank)
    tube: { w: [0.5, 0.65], d: [0.5, 0.6], h: [2.3, 4.5] },
  };
  const TOP = 1.07;
  F.family({
    id: 'bank', name: 'Banking hall', kind: 'equipment',
    budget: (s) => ({ l0: { teller: 40000, checkdesk: 10000, stanchion: 5000, pod: 9000, coin: 5000, tube: 9000 }[s.kind], l1: { teller: 3600, checkdesk: 400, stanchion: 300, pod: 900, coin: 500, tube: 400 }[s.kind] }),
    slots: { kind: Object.keys(BK), screen: ['none', 'glass', 'grille'], line: ['belt', 'rope'], metal: ['chrome', 'brass'] },
    dims: { w: (s) => BK[s.kind].w, d: (s) => BK[s.kind].d, h: (s) => (typeof BK[s.kind].h === 'function' ? BK[s.kind].h(s) : BK[s.kind].h) },
    rules(s) {
      const out = [];
      if (s.screen === 'grille' && s.metal && s.metal !== 'brass') out.push('a teller grille is brass');
      if (s.line === 'rope' && s.metal && s.metal !== 'brass') out.push('a velvet rope hangs on brass posts');
      return out;
    },
    styles: { bank: { kind: ['teller', 'checkdesk', 'stanchion', 'pod', 'coin'] }, classic: { kind: ['teller', 'checkdesk', 'stanchion', 'coin'], screen: ['grille'], line: ['rope'], metal: ['brass'] }, modern: { kind: ['teller', 'checkdesk', 'stanchion', 'pod', 'coin'], screen: ['none', 'glass'], line: ['belt'], metal: ['chrome'] } },
    palette(s, r) {
      return {
        wood: pick([0x6a4a32, 0x4a3426, 0x8a6a4a, 0xc8b8a0], r),
        stone: pick([0x5a5a5c, 0x2e2e30, 0xd8d0c4, 0x6a5a4e], r),
        belt: pick([0x1e2a4a, 0x8a1e22, 0x1a1a1c], r),
        seed: Math.floor(r() * 1e9),
        // (added after seed, so the older kinds' rolls are unchanged)
        kiosk: pick([0x2a5a9a, 0x2a7a4a, 0xc8ccd0, 0x3a3c40], r),
      };
    },
    details(s) {
      if (s.kind === 'pod') return ['base', 'body', 'body.door', 'top', 'top.low', 'fin', 'monitor', 'monitor.arm', 'monitor.screen', 'tablet', 'tablet.screen'];
      if (s.kind === 'coin') return ['base', 'cabinet', 'tray', 'hopper', 'tower', 'screen', 'sign', 'cup', 'slot'];
      if (s.kind === 'tube') return ['base', 'cabinet', 'top', 'housing', 'door', 'carrier', 'panel', 'tube'];
      return ({
        teller: ['base', 'body', 'panel', 'top', 'desk', 'drawer', 'monitor', 'tray'].concat(Math.round(s.w / 1.5) >= 2 ? ['top.low'] : []).concat(s.screen === 'glass' ? ['screen.post', 'screen.pane', 'screen.rail'] : s.screen === 'grille' ? ['screen.post', 'screen.bar', 'screen.rail'] : []),
        checkdesk: ['foot', 'column', 'top', 'rack', 'pen'],
        stanchion: ['post', 'post.0.base', 'post.0.cap'].concat(s.line === 'belt' ? ['belt'] : ['rope']),
      })[s.kind];
    },
    build: (s, lod, m) => buildBank(s, lod, m),
  });

  // What a teller works with, on the desk behind the window (the teller's side is +y): a keyboard, a receipt printer
  // with its slip, and by the station a bill counter, a check scanner with its stamp and pad, or a till of sorted cash
  // with rolls of coin. x, y: the station's middle, the desk's far edge; z: the desk's top
  function tellerKit(T, nm, cx, y0, z, kP, seed, i) {
    const { box } = T, kD = lin(0x24262a), kG = lin(0x8f959b), kPa = lin(0xf4f2ea), kB = lin(0x8fa88a), kBand = [lin(0xc9a14a), lin(0x3a6a9a), lin(0xa8443a)], z0 = z - 0.0005, SQ = { as: { sharp: true } }, r2 = F.rng(((seed >>> 0) * 7 + i * 131 + 17) >>> 0);
    const b = (n, mat, a, c, d, e, f, g, r, k, o) => box(nm + '.' + n, mat, cx + a, cx + c, y0 + d, y0 + e, z0 + f, z0 + g, r, k, o);
    b('keys', 'plastic', -0.2, 0.2, 0.34, 0.46, 0, 0.018, 0.004, kD); for (let q = 0; q < 4; q++) b('keys.row', 'plastic', -0.188, 0.188, 0.351 + q * 0.026, 0.372 + q * 0.026, 0.0175, 0.0225, 0, kG, SQ);
    b('mouse', 'plastic', 0.235, 0.29, 0.355, 0.445, 0, 0.026, 0.01, kD);
    // (the printer: its body, the lid over the roll, the slot, the slip standing out of it, its light)
    b('printer', 'plastic', 0.32, 0.48, 0.09, 0.29, 0, 0.1, 0.008, kP); b('printer.lid', 'plastic', 0.33, 0.47, 0.1, 0.225, 0.0995, 0.118, 0.006, kP.map((v) => v * 0.82)); b('printer.slot', 'plastic', 0.35, 0.45, 0.232, 0.246, 0.0995, 0.1035, 0, kD, SQ);
    b('printer.slip', 'paper', 0.36, 0.44, 0.237, 0.2405, 0.103, 0.172, 0, kPa, SQ); for (let q = 0; q < 4; q++) b('printer.print', 'paper', 0.368, q === 3 ? 0.4 : 0.43, 0.24, 0.2435, 0.118 + q * 0.013, 0.122 + q * 0.013, 0, kD, SQ); b('printer.light', 'plastic', 0.455, 0.464, 0.2895, 0.2935, 0.07, 0.079, 0, lin(0x3fae5a), SQ);
    const what = (Math.floor(r2() * 3) + i) % 3;
    if (what === 0) { // the bill counter: a stack going in on top, a stack come out below, its count
      const k = lin(pick([0xd8d8d2, 0xb9c0c6, 0x3a3f46], r2)); b('counter', 'plastic', -0.64, -0.38, 0.08, 0.31, 0, 0.055, 0.008, k); b('counter.tower', 'plastic', -0.64, -0.38, 0.08, 0.2, 0.0545, 0.21, 0.01, k);
      for (const x of [-0.624, -0.412]) b('counter.guide', 'plastic', x, x + 0.016, 0.1, 0.18, 0.2095, 0.265, 0.003, kD); b('counter.in', 'paper', -0.592, -0.428, 0.106, 0.174, 0.2095, 0.242, 0, kB, SQ); b('counter.out', 'paper', -0.592, -0.428, 0.222, 0.29, 0.0545, 0.082, 0, kB, SQ);
      b('counter.face', 'plastic', -0.625, -0.395, 0.1995, 0.2045, 0.13, 0.195, 0, kD, SQ); b('counter.count', 'screen', -0.612, -0.52, 0.204, 0.208, 0.145, 0.182, 0, lin(0x6fe08a), SQ); for (let q = 0; q < 6; q++) b('counter.key', 'plastic', -0.504 + (q % 3) * 0.034, -0.48 + (q % 3) * 0.034, 0.204, 0.2085, 0.142 + (q > 2 ? 0.024 : 0), 0.158 + (q > 2 ? 0.024 : 0), 0, kG, SQ);
    } else if (what === 1) { // the check scanner, a check standing in its track; the stamp on its pad
      b('scanner', 'plastic', -0.6, -0.46, 0.08, 0.31, 0, 0.05, 0.008, kD); b('scanner.side', 'plastic', -0.6, -0.538, 0.08, 0.31, 0.0495, 0.125, 0.008, kD); b('scanner.side', 'plastic', -0.522, -0.46, 0.1, 0.29, 0.0495, 0.115, 0.008, kG); b('scanner.check', 'paper', -0.532, -0.528, 0.12, 0.275, 0.0495, 0.14, 0, lin(0xcfe0e6), SQ);
      b('pad', 'plastic', -0.42, -0.34, 0.1, 0.2, 0, 0.014, 0.003, kD); b('pad.ink', 'plastic', -0.412, -0.348, 0.108, 0.192, 0.0135, 0.017, 0, lin(0x2a3a7a), SQ); b('stamp', 'plastic', -0.402, -0.358, 0.125, 0.175, 0.0165, 0.036, 0.003, kD); T.lathe(nm + '.stamp.grip', 'walnut', [cx - 0.38, y0 + 0.15, z0 + 0.0355], [0, 0, 1], [[0, 0.007], [0.02, 0.007], [0.032, 0.015], [0.046, 0.013], [0.052, 0.004]], 12, lin(0x7a4a2a));
      b('slips', 'paper', -0.44, -0.33, 0.25, 0.4, 0, 0.022, 0, kPa, SQ);
    } else { // the till: bills by kind in their slots, coins before them; rolls of coin by it
      const a = -0.68, c = -0.32, d = 0.09, e = 0.33, h = 0.05, k = kD; b('till', 'plastic', a + 0.002, c - 0.002, d + 0.002, e - 0.002, 0, 0.008, 0, k, SQ); for (const [p, q, u, v] of [[a, c, d, d + 0.006], [a, c, e - 0.006, e], [a, a + 0.006, d + 0.0055, e - 0.0055], [c - 0.006, c, d + 0.0055, e - 0.0055]]) b('till.wall', 'plastic', p, q, u, v, 0.0075, h, 0, k, SQ);
      b('till.bar', 'plastic', a + 0.0055, c - 0.0055, e - 0.076, e - 0.071, 0.0075, h - 0.006, 0, k, SQ); const w = (c - a - 0.012) / 4;
      for (let q = 0; q < 4; q++) { const x = a + 0.006 + q * w; if (q) b('till.wall', 'plastic', x - 0.0025, x + 0.0025, d + 0.0055, e - 0.0755, 0.0075, h - 0.004, 0, k, SQ); const t = 0.014 + r2() * 0.022; b('till.bills', 'paper', x + 0.011, x + w - 0.011, d + 0.014, e - 0.086, 0.0075, t, 0, q % 2 ? kB : kB.map((v) => v * 0.86), SQ); b('till.band', 'paper', x + 0.009, x + w - 0.009, d + 0.066, d + 0.084, 0.0055, t + 0.0035, 0, kBand[q % 3], SQ); b('till.coins', q % 2 ? 'chrome' : 'brass', x + 0.012, x + w - 0.012, e - 0.062, e - 0.016, 0.0075, 0.013 + r2() * 0.012, 0.003, q % 2 ? lin(F.CHROME) : lin(0xb98a4a)); }
      for (let q = 0; q < 3; q++) T.lathe(nm + '.roll', 'paper', [cx - 0.66 + q * 0.03, y0 + 0.36, z0 + 0.012], [0, 1, 0], [[0, 0.0125], [0.062, 0.0125]], 10, kBand[q]);
    }
  }

  function buildBank(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod } = T, kDark = T.kDark;
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kW = lin(s.colors.wood), kSt = lin(s.colors.stone), mMat = s.metal === 'brass' ? 'brass' : 'chrome', kM = s.metal === 'brass' ? lin(0xc9a14a) : lin(F.CHROME);
    const wMat = 'walnut', sMat = 'granite';
    if (s.kind === 'pod') return buildPod(s, hi, m, T, kW, kSt, kM, mMat);
    if (s.kind === 'coin') return buildCoin(s, hi, m, T);
    if (s.kind === 'tube') return buildTube(s, hi, m, T);
    if (s.kind === 'teller') {
      // the teller line: a run of stations (about 1.5 m each), the customers' side panelled under a
      // stone top; on the tellers' side (+y) a work desk a step lower with a cash drawer and a monitor
      // at each station; a deal tray at each window; glass or a brass grille between posts above
      // (two stations or more: the last one lowered to 0.86 m, the window a wheelchair user reaches:
      // INTERIORS_GUIDE.md 4, one section at 0.91 m or lower)
      const n = Math.max(1, Math.round(W / 1.5)), sw = W / n, zt = TOP, yDesk = yb - 0.5, zl = 0.86, xL = n >= 2 ? x1 - sw : x1;
      const zAt = (x) => (x > xL - 0.001 ? zl : zt);
      box('base', 'powder', x0 + 0.02, x1 - 0.02, yf + 0.06, yDesk, 0, 0.1, N(0.004, 0), kDark);
      box('body', wMat, x0, xL, yf + 0.03, yDesk, 0.1, zt - 0.04, N(0.008, 0), kW);
      box('top', sMat, x0, xL, yf, yDesk + 0.02, zt - 0.04, zt, N(0.008, 0), kSt);
      if (n >= 2) {
        box('body.low', wMat, xL, x1, yf + 0.03, yDesk, 0.1, zl - 0.04, N(0.008, 0), kW);
        box('top.low', sMat, xL, x1, yf, yDesk + 0.02, zl - 0.04, zl, N(0.008, 0), kSt);
      }
      // the tellers' desk and its legs (a knee space under, the drawers hung from it)
      const zd = 0.9;
      box('desk', 'plyedge', x0, x1, yDesk + 0.02, yb, zd - 0.035, zd, N(0.004, 0), lin(0xd8d0c0));
      box('desk.back', wMat, x0, xL, yDesk - 0.0, yDesk + 0.02, 0.1, zd - 0.035, N(0.004, 0), kW);
      if (n >= 2) box('desk.back.low', wMat, xL, x1, yDesk - 0.0, yDesk + 0.02, 0.1, zl - 0.04, N(0.004, 0), kW);
      for (let i = 0; i <= n; i++) {
        const x = Math.min(x1 - 0.04, Math.max(x0, x0 + i * sw - 0.02));
        box('desk.leg.' + i, 'powder', x, x + 0.04, yb - 0.06, yb - 0.02, 0, zd - 0.035, N(0.004, 0), kDark);
      }
      for (let i = 0; i < n; i++) {
        const cx = x0 + sw * (i + 0.5);
        // two raised panels a station on the customers' face
        const zs = zAt(cx);
        for (const [a, b, j] of [[cx - sw / 2 + 0.08, cx - 0.04, 0], [cx + 0.04, cx + sw / 2 - 0.08, 1]]) box('panel.' + i + '.' + j, wMat, a, b, yf + 0.018, yf + 0.03, 0.2, zs - 0.14, N(0.006, 0), kW);
        // the cash drawer under the desk (its front toward the teller), and the monitor on the desk
        box('drawer.' + i, 'powder', cx - 0.22, cx + 0.22, yDesk + 0.06, yb - 0.08, zd - 0.17, zd - 0.035, N(0.004, 0), lin(0x3a3c40));
        box('drawer.' + i + '.pull', 'chrome', cx - 0.06, cx + 0.06, yb - 0.08, yb - 0.065, zd - 0.11, zd - 0.095, 0, lin(F.CHROME), SHARP);
        box('monitor.' + i + '.foot', 'plastic', cx - 0.11, cx + 0.11, yDesk + 0.12, yDesk + 0.3, zd, zd + 0.012, N(0.003, 0), kDark);
        box('monitor.' + i + '.neck', 'plastic', cx - 0.025, cx + 0.025, yDesk + 0.2, yDesk + 0.23, zd + 0.012, zd + 0.17, N(0.004, 0), kDark);
        box('monitor.' + i, 'plastic', cx - 0.27, cx + 0.27, yDesk + 0.17, yDesk + 0.2, zd + 0.1, zd + 0.42, N(0.004, 0), kDark);
        box('monitor.' + i + '.screen', 'screen', cx - 0.25, cx + 0.25, yDesk + 0.2, yDesk + 0.203, zd + 0.12, zd + 0.4, 0, lin(0x2a4a6a), { as: { sharp: true, solid: false } });
        // the deal tray: a brass dish let into the top at the window
        box('tray.' + i, 'brass', cx - 0.15, cx + 0.15, yf + 0.13, yf + 0.27, zs, zs + 0.008, N(0.002, 0), lin(0xc9a14a));
        // each station's own few things (its teller's: colors.stock, else the line's seed): a
        // receipt printer, a nameplate at the window, a pen cup, now and then a "next window" tent
        if (hi) {
          const rr = F.rng((((s.colors.stock ?? s.colors.seed) | 0) + i * 7919) >>> 0);
          tellerKit(T, 'item.' + i, cx, yDesk, zd, lin(pick([0x2a2a2c, 0xd8d8d4], rr)), (s.colors.stock ?? s.colors.seed) | 0, i);
          if (rr() < 0.7) box('item.' + i + '.name', 'brass', cx - 0.4, cx - 0.22, yf + 0.04, yf + 0.06, zs, zs + 0.05, 0.002, lin(pick([0xc9a14a, 0x2a2420, 0xd8d8d4], rr)));
          if (rr() < 0.5) lathe('item.' + i + '.cup', 'plastic', [cx + 0.62, yDesk + 0.16, zd], [0, 0, 1], [[0, 0.035], [0.1, 0.035]], N(8, 6), lin(pick([0x2a2a2c, 0x2a4a8a, 0xc83a32], rr)));
          if (rr() < 0.2) { box('item.' + i + '.tent', 'paper', cx + 0.17, cx + 0.37, yf + 0.06, yf + 0.1, zs, zs + 0.11, 0, lin(0xf2f0ea), SHARP); box('item.' + i + '.tent.band', 'paper', cx + 0.17, cx + 0.37, yf + 0.057, yf + 0.06, zs + 0.06, zs + 0.09, 0, lin(0xc83a32), SHARP); }
        }
      }
      if (s.screen !== 'none') {
        // posts at each station's ends from the top up, a rail over them; glass panes between (a
        // slot under each for the deal tray), or a grille of brass bars with a window at each station
        const ys = yf + 0.2, zr = H - 0.03;
        for (let i = 0; i <= n; i++) {
          const x = Math.min(x1 - 0.025, Math.max(x0 + 0.025, x0 + i * sw));
          rod('screen.post.' + i, mMat, [x, ys, zAt(x - 0.002)], [x, ys, zr], 0.02, kM, { n: N(12, 6) });
        }
        box('screen.rail', mMat, x0, x1, ys - 0.03, ys + 0.03, zr, H, N(0.008, 0), kM);
        for (let i = 0; i < n; i++) {
          // (each pane or grille between its posts' middles, into them)
          const a = Math.max(x0 + 0.025, x0 + i * sw) + 0.01, b = Math.min(x1 - 0.025, x0 + (i + 1) * sw) - 0.01, cx = (a + b) / 2, zt = zAt(cx);
          if (s.screen === 'glass') box('screen.pane.' + i, 'glass', a, b, ys - 0.004, ys + 0.004, zt + 0.1, zr - 0.02, 0, lin(0xd8e8e8), { as: { sharp: true, solid: false } });
          else {
            // the station's window: a frame round a clear opening 0.5 wide, bars either side and over it
            const wa = cx - 0.25, wb = cx + 0.25, wz = zt + 0.42;
            box('screen.rail.' + i + '.sill', mMat, a, b, ys - 0.015, ys + 0.015, zt + 0.02, zt + 0.05, N(0.004, 0), kM);
            box('screen.rail.' + i + '.head', mMat, wa - 0.02, wb + 0.02, ys - 0.015, ys + 0.015, wz, wz + 0.03, N(0.004, 0), kM);
            const bars = [];
            for (let x = a + 0.05; x < b - 0.02; x += 0.07) bars.push(x);
            bars.forEach((x, j) => { const inWin = x > wa - 0.01 && x < wb + 0.01; rod('screen.bar.' + i + '.' + j, mMat, [x, ys, inWin ? wz + 0.03 : zt + 0.05], [x, ys, zr], 0.006, kM, { n: N(8, 4) }); });
          }
        }
      }
      return { mount: 'floor', clearance: { front: 1.2, back: 0.9, side: 0 }, probes: [{ name: 'top', size: 'h', value: zt, range: [1.0, 1.1] }, ...(n >= 2 ? [{ name: 'low window', x: (xL + x1) / 2, y: yf + 0.08, range: [0.8, 0.91] }] : [])], surfaces: [{ rect: [x0 + 0.05, yf + 0.03, xL - 0.05, yf + 0.12], z: zt }, ...(n >= 2 ? [{ rect: [xL + 0.05, yf + 0.03, x1 - 0.05, yf + 0.12], z: zl }] : [])] };
    }
    if (s.kind === 'checkdesk') {
      // the check-writing stand: a stone top on a panelled column over a plinth, a slip rack down its
      // middle, a pen on its chain at each end of each side
      const zt = H;
      box('foot', 'powder', x0 + 0.12, x1 - 0.12, yf + 0.12, yb - 0.12, 0, 0.08, N(0.004, 0), kDark);
      box('column', wMat, x0 + 0.18, x1 - 0.18, yf + 0.16, yb - 0.16, 0.08, zt - 0.04, N(0.008, 0), kW);
      box('top', sMat, x0, x1, yf, yb, zt - 0.04, zt, N(0.008, 0), kSt);
      box('rack', wMat, x0 + 0.15, x1 - 0.15, -0.06, 0.06, zt, zt + 0.12, N(0.006, 0), kW);
      if (hi) {
        // the slips in their slots, on both faces of the rack
        const ns = Math.max(3, Math.floor((W - 0.4) / 0.18));
        for (let i = 0; i < ns; i++) for (const [y0, y1, j] of [[-0.064, -0.06, 0], [0.06, 0.064, 1]]) {
          const cx = x0 + 0.2 + ((W - 0.4) * (i + 0.5)) / ns;
          box('rack.slip.' + i + '.' + j, 'paper', cx - 0.07, cx + 0.07, y0 - (j ? 0 : 0.0), y1, zt + 0.02, zt + 0.135, 0, lin(0xf0ece0), { as: { sharp: true, solid: false } });
          { const t = ['DEPOSIT', 'CASH', 'TRANSFER'][i % 3], y = j ? 0.064 : -0.064, g = j ? 1 : -1, Y9 = (p, q) => (j ? [y + p, y + q] : [y - q, y - p]), k = lin([0x2a5aa0, 0x2f8a4a, 0xa8402e][i % 3]); F.words(m, 'rack.slip.' + i + '.' + j, 'gloss', t, cx, zt + 0.106, 0.018, ...Y9(-0.0006, 0.003), k, { wide: 0.11, back: !!j }); for (let q = 0; q < 3; q++) box('rack.slip.' + i + '.' + j, 'paper', cx - 0.055, cx + 0.055 - (q % 2) * 0.03, ...Y9(-0.0006, 0.003), zt + 0.036 + q * 0.02, zt + 0.039 + q * 0.02, 0, k, SHARP); void g; }
        }
      }
      const pens = [[x0 + 0.25, yf + 0.12], [x1 - 0.25, yf + 0.12], [x0 + 0.25, yb - 0.12], [x1 - 0.25, yb - 0.12]];
      pens.forEach(([x, y], i) => {
        lathe('pen.' + i + '.base', 'chrome', [x, y, zt], [0, 0, 1], [[0, 0.03], [0.012, 0.026], [0.018, 0.012]], N(14, 6), lin(F.CHROME));
        rod('pen.' + i, 'plastic', [x + 0.02, y, zt + 0.006], [x + 0.15, y + (y < 0 ? 0.03 : -0.03), zt + 0.006], 0.005, kDark, { n: N(8, 4) });
      });
      return { mount: 'floor', clearance: { front: 0.7, back: 0.7, side: 0.3 }, probes: [{ name: 'top', size: 'h', value: zt, range: BK.checkdesk.h }], surfaces: [{ rect: [x0 + 0.42, yf + 0.03, x1 - 0.42, -0.09], z: zt }, { rect: [x0 + 0.42, 0.09, x1 - 0.42, yb - 0.03], z: zt }] };
    }
    // the stanchions: two posts on weighted bases, the belt (or a velvet rope on hooks, sagging)
    // between them at the top
    const r0 = Math.min(0.17, D / 2 - 0.002), zc = H - 0.04, px = [x0 + r0, x1 - r0];
    px.forEach((x, i) => {
      if (!hi) {
        // (the far view: a square base, a square post, the cap)
        box('post.' + i + '.base', mMat, x - r0, x + r0, -r0, r0, 0, 0.03, 0, kM, SHARP);
        box('post.' + i, mMat, x - 0.03, x + 0.03, -0.03, 0.03, 0.03, zc, 0, kM, SHARP);
        box('post.' + i + '.cap', mMat, x - 0.04, x + 0.04, -0.04, 0.04, zc, zc + 0.04, 0, kM, SHARP);
        return;
      }
      lathe('post.' + i + '.base', mMat, [x, 0, 0], [0, 0, 1], [[0, r0], [0.012, r0], [0.03, r0 * 0.55], [0.04, 0.04]], N(28, 10), kM);
      rod('post.' + i, mMat, [x, 0, 0.04], [x, 0, zc], 0.03, kM, { n: N(16, 8) });
      lathe('post.' + i + '.cap', mMat, [x, 0, zc], [0, 0, 1], [[0, 0.036], [0.02, 0.04], [0.04, 0.03]], N(16, 8), kM);
    });
    if (s.line === 'belt') {
      box('belt', 'vinyl', px[0] + 0.03, px[1] - 0.03, -0.002, 0.002, zc - 0.07, zc - 0.02, 0, lin(s.colors.belt), { as: { sharp: true, solid: false } });
      box('belt.head', mMat, px[0] + 0.02, px[0] + 0.05, -0.02, 0.02, zc - 0.08, zc - 0.01, N(0.004, 0), kM);
    } else {
      // the rope: a sag of rod lengths between the posts' hooks
      const nS = N(10, 1), sag = 0.12, rr = 0.016, xa = px[0] + 0.04, xb = px[1] - 0.04, za = zc - 0.02;
      const pt = (t) => [xa + (xb - xa) * t, 0, za - sag * 4 * t * (1 - t)];
      if (!hi) box('rope', 'velvet', xa, xb, -rr, rr, za - sag - rr, za + rr, 0, lin(s.colors.belt), SHARP);
      else for (let i = 0; i < nS; i++) rod('rope.' + i, 'velvet', pt(i / nS), pt((i + 1) / nS), rr, lin(s.colors.belt), { n: 8 });
      for (const [x, j] of [[px[0] + 0.038, 0], [px[1] - 0.038, 1]]) box('rope.end.' + j, 'brass', x - 0.012, x + 0.012, -0.012, 0.012, za - 0.03, za + 0.015, N(0.004, 0), kM);
    }
    return { mount: 'floor', clearance: { front: 0.5, back: 0.5, side: 0 }, probes: [{ name: 'height', size: 'h', value: H, range: BK.stanchion.h }] };
  }

  // the universal banker's standing pod: a stone top at teller height (straight, or its customer
  // face bowed out) over a wood body on a dark plinth, a lowered 0.86 m section at its right end; on
  // the high top a monitor on an arm facing the banker (+y), a small tablet on a stand facing the
  // customer (-y) and a privacy fin standing at the left end; cupboard doors on the banker's side
  function buildPod(s, hi, m, T, kW, kSt, kM, mMat) {
    const N = (a, b) => (hi ? a : b), { box, lathe, rod, tslab, prism } = T, kDark = T.kDark, R = F.rng(s.colors.seed | 0);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const curved = R() < 0.55, bulge = curved ? 0.09 : 0, zl = 0.86, xL = snap([x1 - Math.min(0.6, Math.max(0.5, W * 0.33))])[0];
    const yF = (x) => yf + bulge * (x / (W / 2)) ** 2, yE = yf + bulge;
    // the outline between xa and xb, its front e behind the front edge, its back eb in from the back
    const outline = (xa, xb, e, eb = e) => {
      const n = curved ? N(10, 4) : 1, pts = [];
      for (let i = 0; i <= n; i++) { const x = i === n ? xb : xa + ((xb - xa) * i) / n; pts.push([x, yF(x) + e]); }
      return pts.concat([[xb, yb - eb], [xa, yb - eb]]);
    };
    box('base', 'powder', x0 + 0.06, x1 - 0.06, yE + 0.05, yb - 0.07, 0, 0.1, N(0.004, 0), kDark);
    prism('body', 'walnut', outline(x0 + 0.02, xL, 0.03), 0.1, TOP - 0.04, N(0.006, 0), kW);
    prism('body.low', 'walnut', outline(xL, x1 - 0.02, 0.03), 0.1, zl - 0.04, N(0.006, 0), kW);
    prism('top', 'granite', outline(x0, xL, 0), TOP - 0.04, TOP, N(0.006, 0), kSt);
    prism('top.low', 'granite', outline(xL, x1, 0), zl - 0.04, zl, N(0.006, 0), kSt);
    // the banker's cupboard under the high top, two doors with pulls
    if (hi) {
      const xm = (x0 + 0.06 + xL - 0.04) / 2;
      // (the right half the banker's cash recycler: a steel safe front, its screen and note slot;
      // the pod hands out cash, so a branch of pods needs no teller line)
      box('recycler', 'stainless', xm + 0.003, xL - 0.04, yb - 0.03, yb - 0.01, 0.14, TOP - 0.1, 0.003, lin(0x8a8e92));
      box('recycler.screen', 'screen', xm + 0.05, xm + 0.2, yb - 0.01, yb - 0.006, TOP - 0.3, TOP - 0.18, 0, lin(0x2a4a6a), SHARP);
      box('recycler.slot', 'plastic', xm + 0.05, xL - 0.09, yb - 0.01, yb - 0.004, TOP - 0.42, TOP - 0.38, 0, kDark, SHARP);
      for (const [a, b, j] of [[x0 + 0.06, xm - 0.003, 0]]) {
        box('body.door.' + j, 'walnut', a, b, yb - 0.03, yb - 0.014, 0.16, TOP - 0.12, 0.003, kW);
        box('body.door.' + j + '.pull', mMat, j ? a + 0.03 : b - 0.042, j ? a + 0.042 : b - 0.03, yb - 0.014, yb - 0.004, TOP - 0.34, TOP - 0.2, 0.002, kM);
      }
    } else box('body.door', 'walnut', x0 + 0.06, xL - 0.04, yb - 0.03, yb - 0.014, 0.16, TOP - 0.12, 0, kW, SHARP);
    // the privacy fin at the left end: frosted glass (wood with brass), its front edge raked
    const fy0 = yE + 0.05, fy1 = yb - 0.02, glassFin = s.metal !== 'brass';
    prism('fin', glassFin ? 'glass' : 'walnut', [[fy0, TOP], [fy1, TOP], [fy1, H], [fy1 - 0.14, H], [fy0, TOP + 0.26]], x0 + 0.015, x0 + 0.035, 0.004,
      glassFin ? lin(0xdce8e8) : kW, { axis: 'x', as: glassFin ? { sharp: true, solid: false } : {} });
    // the banker's monitor on an arm from a post clamped at the customer side of it
    const hx0 = x0 + 0.04, hW = xL - hx0, mx = hx0 + hW * 0.6, yc = (yE + yb) / 2 + 0.1, yP = yc - 0.11, zA = TOP + 0.26;
    box('monitor.arm.clamp', 'aluminum', mx - 0.035, mx + 0.035, yP - 0.035, yP + 0.035, TOP, TOP + 0.015, N(0.003, 0), lin(0xb8bcc0));
    rod('monitor.arm.post', 'aluminum', [mx, yP, TOP + 0.01], [mx, yP, zA + 0.03], 0.016, lin(0xb8bcc0), { n: N(12, 6) });
    rod('monitor.arm', 'aluminum', [mx, yP, zA], [mx, yc - 0.024, zA], 0.012, lin(0xb8bcc0), { n: N(10, 4) });
    box('monitor.arm.plate', 'plastic', mx - 0.05, mx + 0.05, yc - 0.03, yc - 0.015, zA - 0.05, zA + 0.05, N(0.003, 0), kDark);
    box('monitor', 'plastic', mx - 0.26, mx + 0.26, yc - 0.015, yc + 0.015, TOP + 0.1, TOP + 0.42, N(0.004, 0), kDark);
    if (hi) box('monitor.screen', 'screen', mx - 0.245, mx + 0.245, yc + 0.015, yc + 0.018, TOP + 0.115, TOP + 0.405, 0, lin(0x2a4a6a), { as: { sharp: true, solid: false } });
    // the customer's tablet on a stand, leaning back, its screen toward the customer
    const tx = hx0 + Math.max(0.15, hW * 0.24), ty = yF(tx) + 0.17, A = [tx, ty - 0.03, TOP + 0.13], B = [tx, ty + 0.03, TOP + 0.3];
    // (what the banker works with: the keyboard before the screen, on the low top a receipt printer and a tray of slips)
    if (hi) {
      const r2 = F.rng((((s.colors.stock ?? s.colors.seed) | 0) + 77) >>> 0), kP = lin(pick([0x2a2a2c, 0xd8d8d4], r2)), kPa = lin(0xf4f2ea), kG = lin(0x8f959b), px = (xL + x1) / 2, py = yb - 0.2, z = zl - 0.0005, zt = TOP - 0.0005;
      const kw = Math.min(0.17, hW * 0.3), ky = yb - 0.135; box('keys', 'plastic', mx - kw, mx + kw, ky, ky + 0.115, zt, zt + 0.018, 0.004, kDark); for (let q = 0; q < 4; q++) box('keys.row', 'plastic', mx - kw + 0.012, mx + kw - 0.012, ky + 0.01 + q * 0.025, ky + 0.031 + q * 0.025, zt + 0.0175, zt + 0.0225, 0, kG, SHARP);
      box('printer', 'plastic', px - 0.08, px + 0.08, py - 0.1, py + 0.1, z, z + 0.1, 0.008, kP); box('printer.lid', 'plastic', px - 0.07, px + 0.07, py - 0.09, py + 0.03, z + 0.0995, z + 0.118, 0.006, kP.map((v) => v * 0.82)); box('printer.slot', 'plastic', px - 0.05, px + 0.05, py + 0.042, py + 0.056, z + 0.0995, z + 0.1035, 0, kDark, SHARP); box('printer.slip', 'paper', px - 0.04, px + 0.04, py + 0.047, py + 0.0505, z + 0.103, z + 0.165, 0, kPa, SHARP);
      for (const [q, k] of [[0, kPa], [1, lin(pick([0x9fb8d0, 0xd8b8a0, 0xa8c8a8], r2))]]) box('slips', 'paper', px - 0.09, px + 0.09, py - 0.27 - q * 0.004, py - 0.17 - q * 0.004, z + q * 0.0135, z + 0.014 + q * 0.012, 0, k, SHARP);
    }
    const v = K.unit(K.sub(B, A)), w = K.cross([1, 0, 0], v), Cm = K.scl(K.add(A, B), 0.5);
    lathe('tablet.stand', 'aluminum', [tx, ty + 0.01, TOP], [0, 0, 1], [[0, 0.06], [0.006, 0.058], [0.01, 0.05]], N(20, 8), lin(0xb8bcc0));
    rod('tablet.stand.neck', 'aluminum', [tx, ty + 0.01, TOP + 0.008], K.sub(Cm, K.scl(w, 0.004)), 0.011, lin(0xb8bcc0), { n: N(10, 4) });
    tslab('tablet', 'plastic', tx - 0.11, tx + 0.11, A, B, 0.012, kDark);
    if (hi) {
      const off = K.scl(w, 0.0065), A2 = K.add(K.add(A, off), K.scl(v, 0.012)), B2 = K.add(K.sub(B, K.scl(v, 0.012)), off);
      tslab('tablet.screen', 'screen', tx - 0.098, tx + 0.098, A2, B2, 0.002, lin(0x3a6a8a), { sharp: true, solid: false });
    }
    return {
      mount: 'floor', clearance: { front: 1.2, back: 0.9, side: 0.1 },
      probes: [{ name: 'top', size: 'h', value: TOP, range: [1.0, 1.1] }, { name: 'low', x: (xL + x1) / 2, y: yb - 0.06, range: [0.84, 0.88] }],
      surfaces: [], // (both tops hold what the banker works with)
    };
  }

  // the coin counter: a floor kiosk, its cabinet on a dark plinth, the stainless tray on top (coins
  // tipped into it run back through the hopper's grate), the tower behind with its screen and lit
  // sign, the coin-return cup and the voucher slot on the front
  // The drive-up teller's pneumatic tube terminal (INTERIORS_GUIDE.md 1.9, Bank): a cabinet at desk
  // height, the station on its back half: a housing with a clear door the carrier drops in behind,
  // the carrier lying in its cradle, a send panel with its buttons and a little display; the tube from
  // the housing's top straight up into the ceiling (h: the ceiling's height).
  function buildTube(s, hi, m, T) {
    const N = (a, b) => (hi ? a : b), { box, rod } = T, kDark = T.kDark;
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kC = lin(0xd8d4cc), kS = lin(F.STEEL), kG = lin(0xd8e8ec), zt = 0.9, yh = yb - 0.34, zh = 1.62, tx = (x0 + x1) / 2 + W * 0.12;
    const clear = { as: { sharp: true, solid: false } };
    box('base', 'powder', x0 + 0.03, x1 - 0.03, yf + 0.05, yb - 0.02, 0, 0.08, N(0.004, 0), kDark);
    box('cabinet', 'plastic', x0, x1, yf + 0.02, yb, 0.08, zt - 0.03, N(0.008, 0), kC);
    box('top', 'stainless', x0, x1, yf, yb, zt - 0.03, zt, N(0.005, 0), kS);
    if (hi) { // (the cabinet's door in its frame with a lock and a kick plate, the lane it serves)
      const y = yf + 0.02, put = (n, mat, a, b, e, f, k, d = 0.004) => box(n, mat, a, b, y - d, y + 0.0005, e, f, 0, k, SHARP); F.rim((a, b, e, f) => put('cabinet.rim', 'plastic', a, b, e, f, lin(0x9a968e)), x0 + 0.03, x1 - 0.03, 0.2, zt - 0.06, 0.018); put('cabinet.kick', 'stainless', x0 + 0.02, x1 - 0.02, 0.095, 0.18, kS); put('cabinet.pull', 'chrome', x1 - 0.085, x1 - 0.07, 0.48, 0.66, lin(F.CHROME), 0.014); put('cabinet.vent', 'plastic', x0 + 0.1, x1 - 0.14, 0.28, 0.284, lin(0x55524c)); put('cabinet.vent', 'plastic', x0 + 0.1, x1 - 0.14, 0.31, 0.314, lin(0x55524c));
      const u = -0.03, w = W - 0.24; put('cabinet.plate', 'gloss', u - w / 2, u + w / 2, 0.56, 0.78, lin(0x1f4a7a)); F.words(m, 'cabinet.text', 'gloss', 'LANE', u, 0.71, 0.045, y - 0.0084, y - 0.0036, lin(0xf4f2ea), { wide: w * 0.7 }); F.words(m, 'cabinet.text', 'gloss', String(1 + (Math.floor(W * 1000) % 3)), u, 0.58, 0.11, y - 0.0084, y - 0.0036, lin(0xf4f2ea));
    }
    // the station: a steel housing on the top's back half, its clear door on the front
    // (a hollow box: its back, sides, roof and floor round the cavity the carrier lies in)
    const kH = lin(0x8a8e94), ht = 0.02;
    box('housing', 'powder', x0 + 0.04, x1 - 0.04, yb - 0.01 - ht, yb - 0.01, zt, zh, N(0.004, 0), kH);
    box('housing.roof', 'powder', x0 + 0.04, x1 - 0.04, yh, yb - 0.01 - ht, zh - ht, zh, N(0.004, 0), kH);
    box('housing.floor', 'powder', x0 + 0.04, x1 - 0.04, yh, yb - 0.01 - ht, zt, zt + ht, 0, kH);
    for (const e of [0, 1]) box('housing.side.' + e, 'powder', e ? x1 - 0.04 - ht : x0 + 0.04, e ? x1 - 0.04 : x0 + 0.04 + ht, yh, yb - 0.01 - ht, zt + ht, zh - ht, N(0.003, 0), kH);
    box('door', 'glass', x0 + 0.04, x1 - 0.14, yh - 0.012, yh, zt + ht, zh - ht, 0, kG, clear);
    if (hi) box('door.handle', 'chrome', x0 + 0.08, x0 + 0.1, yh - 0.035, yh - 0.012, zt + 0.3, zt + 0.5, 0, lin(F.CHROME), SHARP);
    // (the carrier in the cradle behind the door: a clear shell, colored end caps)
    const cz = zt + ht + 0.05, cl = Math.min(0.36, W - 0.3), cx0 = (x0 + x1) / 2 - 0.05 - cl / 2;
    if (hi) rod('carrier', 'plastic', [cx0 + 0.05, yh + 0.12, cz], [cx0 + cl - 0.05, yh + 0.12, cz], 0.05, kG, { n: N(14, 6) });
    if (hi) for (const e of [0, 1]) rod('carrier.cap.' + e, 'plastic', [cx0 + (e ? cl - 0.05 : 0), yh + 0.12, cz], [cx0 + (e ? cl : 0.05), yh + 0.12, cz], 0.053, lin(e ? 0x2a6ab8 : 0xc83a2a), { n: N(14, 6) });
    // the send panel beside the door: a little display, the buttons under it
    box('panel', 'plastic', x1 - 0.14, x1 - 0.05, yh - 0.01, yh, zt + 0.12, zh - 0.12, N(0.003, 0), kDark);
    if (hi) {
      box('panel.display', 'screen', x1 - 0.13, x1 - 0.06, yh - 0.013, yh - 0.01, zh - 0.3, zh - 0.18, 0, lin(0x3aa86a), clear);
      for (let i = 0; i < 3; i++) box('panel.button.' + i, 'plastic', x1 - 0.115, x1 - 0.075, yh - 0.02, yh - 0.01, zh - 0.42 - i * 0.07, zh - 0.38 - i * 0.07, 0.003, lin([0x2a8a4a, 0xe8b81a, 0xc83a2a][i]));
    }
    // the tube: from the housing's top up into the ceiling, a collar where it leaves the housing
    rod('tube', 'plastic', [tx, (yh + yb) / 2, zh + (hi ? 0.06 : 0)], [tx, (yh + yb) / 2, H], 0.056, lin(0xe8e8e4), { n: N(16, 6) });
    if (hi) rod('tube.collar', 'chrome', [tx, (yh + yb) / 2, zh], [tx, (yh + yb) / 2, zh + 0.06], 0.066, lin(F.CHROME), { n: 16 });
    return {
      mount: 'floor', clearance: { front: 0.8, back: 0, side: 0 },
      probes: [{ name: 'top', size: 'h', value: zt, range: [0.85, 0.95] }],
      surfaces: [{ rect: [x0 + 0.03, yf + 0.03, x1 - 0.03, yh - 0.05], z: zt }],
    };
  }

  function buildCoin(s, hi, m, T) {
    const N = (a, b) => (hi ? a : b), { box, openBox, knob } = T, kDark = T.kDark;
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kK = lin(s.colors.kiosk), kS = lin(F.STEEL), zt = Math.min(0.88, H - 0.26), yt = yb - 0.24;
    box('base', 'powder', x0 + 0.03, x1 - 0.03, yf + 0.05, yb - 0.03, 0, 0.08, N(0.004, 0), kDark);
    box('cabinet', 'powder', x0, x1, yf + 0.02, yb, 0.08, zt, N(0.01, 0), kK);
    box('tower', 'powder', x0, x1, yt, yb, zt, H, N(0.01, 0), kK);
    openBox('tray', 'stainless', x0 + 0.03, x1 - 0.03, yf + 0.04, yt - 0.012, zt, zt + 0.06, kS, { t: 0.004, floorT: 0.004, r: 0.0015 });
    if (hi) box('tray.lip', 'stainless', x0 + 0.03, x1 - 0.03, yf + 0.028, yf + 0.04, zt + 0.045, zt + 0.06, 0.002, kS);
    box('hopper', 'iron', x0 + 0.08, x1 - 0.08, yt - 0.1, yt - 0.03, zt + 0.004, zt + 0.008, 0, kDark, SHARP);
    // the tower's face: the screen, the lit sign over it, buttons under it
    box('screen', 'screen', x0 + 0.07, x1 - 0.07, yt - 0.003, yt, zt + 0.08, H - 0.09, 0, lin(0x2a5a7a), { as: { sharp: true, solid: false } });
    box('sign', 'lamp', x0 + 0.04, x1 - 0.04, yt - 0.006, yt, H - 0.07, H - 0.02, N(0.002, 0), lin(0xf4e8b0));
    if (hi) { F.words(m, 'sign', 'gloss', 'COINS TO CASH', 0, H - 0.0575, 0.025, yt - 0.0096, yt - 0.0057, kDark, { wide: W - 0.12 }); if (H - zt > 0.24) F.words(m, 'screen', 'lamp', 'POUR THEM IN', 0, (zt + H) / 2 - 0.018, 0.026, yt - 0.0068, yt - 0.0027, lin(0xf2f6fa), { wide: W - 0.2 }); F.words(m, 'cabinet', 'gloss', 'COINS', 0, 0.57, 0.1, yf + 0.0162, yf + 0.0203, lin(0xf2f0ea), { wide: W - 0.3 }); }
    if (hi) for (let i = 0; i < 3; i++) knob('screen.button.' + i, -0.08 + i * 0.08, yt, zt + 0.05, lin([0x2a8a4a, 0xe8b81a, 0xc83a2a][i]), 0.012);
    // the coin-return cup and the voucher slot on the front
    openBox('cup', 'stainless', -0.08, 0.08, yf - 0.05, yf + 0.025, 0.42, 0.5, kS, { t: 0.004, floorT: 0.004, r: 0.0015 });
    box('slot', 'plastic', x1 - 0.2, x1 - 0.06, yf + 0.008, yf + 0.02, zt - 0.14, zt - 0.08, N(0.003, 0), kDark);
    if (hi) box('slot.paper', 'paper', x1 - 0.17, x1 - 0.09, yf - 0.004, yf + 0.008, zt - 0.115, zt - 0.11, 0, lin(0xf0ece0), { as: { sharp: true, solid: false } });
    if (hi) box('cabinet.kick', 'stainless', x0 + 0.01, x1 - 0.01, yf + 0.014, yf + 0.02, 0.09, 0.2, 0, kS, SHARP);
    return {
      mount: 'floor', clearance: { front: 0.9, back: 0, side: 0.05 },
      probes: [{ name: 'height', size: 'h', value: H, range: BK.coin.h }, { name: 'tray', size: 'h', value: zt + 0.004, range: [0.78, 0.9] }],
    };
  }
})();
