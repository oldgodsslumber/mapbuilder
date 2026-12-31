// A home's bath for the furniture catalog (HOME_FURNITURE_LIST.md 1). Four families:
// `hometub`: the tub or shower: a built-in tub in its tiled surround with a shower curtain or a glass
//   panel, a clawfoot tub under its ring curtain, a corner shower stall, a walk-in tiled shower.
// `homewc`: the toilet: two-piece (round or long), one-piece skirted, a high tank with a pull chain.
// `homesink`: the sink: pedestal, vanity (doors or drawers; one or two basins), wall-hung, console on
//   metal legs, a vessel bowl on a shelf.
// `bathgoods`: medicine cabinets, storage, towels, mats, the small things, hampers.
// Back on the wall at +y, front toward -y, at real height off the floor. A tub's fittings are at its right
// end (+x) or its left (`side`). Loads after js/furnish-homekit.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB, F = MB.furnish, K = MB.meshkit, { lin } = K, { pick, SHARP, WALL } = F;

  const METAL = { chrome: [F.CHROME, 'chrome'], brass: [0xc9a14a, 'brass'], black: [0x2a2c30, 'powder'], nickel: [0xb8b2a6, 'chrome'] };
  const CHINA = { white: 0xf6f6f2, almond: 0xe6d6b8, pink: 0xe4b4aa, green: 0xa9c6ae, blue: 0x9cb8cc };
  const TILE = { subway: 'walltile.subway', square: 'walltile.square', large: 'walltile.large', panel: 'gloss' };
  const TILEK = [0xf4f3ee, 0xf4f3ee, 0xe6e2d6, 0xc4d2cc, 0xa8bcc4, 0x8a9a8c, 0xd8c8b0];
  const CLOTH = [0xf2efe8, 0xe4ddd0, 0x9ab0b8, 0x6a8290, 0xb8c4ae, 0xd8b8a8, 0x3a4a62, 0x8a8f94, 0xc89a5a, 0x7a3a3a];
  const PAINT = [0xf0eee8, 0xe6e2d8, 0x8a9a8c, 0x2f3e52, 0x5a6670, 0xb8c4c4, 0x2a2c2e];
  const only = (s, slot, kinds, rest) => s[slot] !== undefined && s.kind !== undefined && !kinds.includes(s.kind) && s[slot] !== rest;
  const cloth2 = (r) => { const a = pick(CLOTH, r); let b = pick(CLOTH, r); if (b === a) b = CLOTH[(CLOTH.indexOf(a) + 3) % CLOTH.length]; return [a, b]; };
  // a curtain's or towel's pattern: color(i, j) over cells
  const pattern = (kind, a, b, period = 12) => {
    const A = lin(a), B = lin(b);
    if (kind === 'stripe') return (i) => (Math.floor(i / period) % 2 ? B : A);
    if (kind === 'bands') return (i, j) => (j % 2 ? B : A);
    if (kind === 'check') return (i, j) => ((Math.floor(i / period) + j) % 2 ? B : A);
    if (kind === 'hem') return (i, j) => (j === 0 ? B : A);
    return () => A;
  };

  // ---- the tub or shower ------------------------------------------------------------------------------------
  const TUB = {
    alcove: { w: [1.5, 1.7], d: [0.74, 0.82], h: [2.05, 2.2] },
    glass: { w: [1.5, 1.7], d: [0.74, 0.82], h: [2.05, 2.2] },
    claw: { w: [1.45, 1.7], d: [0.8, 0.88], h: [2.0, 2.1] },
    stall: { w: [0.82, 0.95], d: [0.82, 0.95], h: [2.0, 2.1] },
    walkin: { w: [1.2, 1.6], d: [0.85, 0.95], h: [2.1, 2.25] },
  };
  const CURTAINED = ['alcove', 'claw'], TILED = ['alcove', 'glass', 'stall', 'walkin'];
  F.family({
    id: 'hometub', name: 'Home tub and shower', kind: 'fixture',
    budget: (s) => ({ l0: s.kind === 'alcove' || s.kind === 'claw' ? 13500 : 12000, l1: s.kind === 'alcove' || s.kind === 'claw' ? 900 : 760 }),
    slots: {
      kind: Object.keys(TUB), side: ['right', 'left'], china: Object.keys(CHINA), metal: Object.keys(METAL),
      tile: Object.keys(TILE), curtain: ['plain', 'stripe', 'check', 'hem', 'liner'], drawn: ['open', 'half', 'closed'],
    },
    dims: { w: (s) => TUB[s.kind].w, d: (s) => TUB[s.kind].d, h: (s) => TUB[s.kind].h },
    rules(s) {
      const out = [];
      if (only(s, 'curtain', CURTAINED, 'plain')) out.push('only an alcove or clawfoot tub has a curtain (plain as a placeholder)');
      if (only(s, 'drawn', CURTAINED, 'open')) out.push('only a curtain is drawn (open as a placeholder)');
      if (only(s, 'tile', TILED, 'subway')) out.push('a clawfoot tub has no surround (subway as a placeholder)');
      if (s.tile === 'panel' && s.kind === 'walkin') out.push('a walk-in shower is tiled');
      if (s.china !== undefined && ['pink', 'green', 'blue', 'almond'].includes(s.china) && s.kind !== 'alcove') out.push('a colored tub is a built-in one');
      if (s.metal === 'black' && s.china !== undefined && s.china !== 'white') out.push('no black fittings on an old colored tub');
      return out;
    },
    bad: [{ kind: 'glass', drawn: 'closed' }, { kind: 'claw', china: 'pink' }],
    styles: {
      colonial: { kind: ['claw', 'alcove'], china: ['white'], metal: ['brass', 'nickel', 'chrome'], tile: ['subway', 'square'], curtain: ['plain', 'hem', 'liner'] },
      farmhouse: { kind: ['claw', 'alcove'], china: ['white'], metal: ['black', 'nickel', 'chrome'], tile: ['subway'], curtain: ['plain', 'stripe', 'check', 'hem'] },
      midcentury: { kind: ['alcove', 'glass'], china: ['white', 'blue', 'green'], metal: ['chrome'], tile: ['square'], curtain: ['plain', 'stripe', 'hem'] },
      modern: { kind: ['glass', 'walkin', 'alcove', 'stall'], china: ['white'], metal: ['black', 'chrome', 'nickel'], tile: ['large', 'subway'], curtain: ['plain', 'liner'] },
      dated: { kind: ['alcove', 'stall'], china: ['pink', 'green', 'almond', 'blue', 'white'], metal: ['chrome', 'brass'], tile: ['square', 'panel'], curtain: ['check', 'stripe', 'plain', 'liner'] },
    },
    palette(s, r) {
      const [a, b] = cloth2(r), old = s.china !== undefined && s.china !== 'white';
      return { china: CHINA[s.china], metal: METAL[s.metal][0], tile: old ? CHINA[s.china] : s.tile === 'panel' ? 0xf0eee8 : pick(TILEK, r), cloth: s.curtain === 'liner' ? 0xf4f6f6 : a, cloth2: b, seed: Math.floor(r() * 1e9) };
    },
    details(s) {
      return { alcove: ['tub', 'tub.drain', 'surround', 'spout', 'valve', 'shower', 'rod', 'curtain', 'curtain.ring'], glass: ['tub', 'tub.drain', 'surround', 'spout', 'valve', 'shower', 'screen'], claw: ['tub', 'tub.drain', 'foot', 'riser', 'shower', 'rod', 'curtain', 'curtain.ring'], stall: ['pan', 'pan.drain', 'surround', 'valve', 'shower', 'door', 'door.handle', 'screen', 'frame'], walkin: ['pan', 'pan.drain', 'surround', 'valve', 'shower', 'screen', 'shelf'] }[s.kind];
    },
    build: (s, lod, m) => buildTub(s, lod, m),
  });

  // a tub's skin: outline o(inset at the ends, inset at the sides, r) through its levels; rim at zr
  const tubRings = (T, x0, x1, y0, y1, zr, o) => {
    const R = (ex0, ex1, ey, z, r) => T.lift(T.rrect(x0 + ex0, x1 - ex1, y0 + ey, y1 - ey, r), z);
    return o(R, zr);
  };

  function buildTub(s, lod, m) {
    const hi = lod === 0, T = F.homeTools(m, hi), { box, lathe, rod, corners, loft, lift, rrect, curtain, N } = T;
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2, sd = s.side === 'left' ? -1 : 1;
    const kC = lin(s.colors.china), kM = lin(s.colors.metal), mM = METAL[s.metal][1], kT = lin(s.colors.tile), tM = TILE[s.tile], kGl = lin(0xdcebe8);
    const probes = [{ name: 'height', size: 'h', value: H, range: TUB[s.kind].h }];
    const cloth = pattern(s.curtain, s.colors.cloth, s.colors.cloth2, 6), PT = 0.014;
    const pane = (name, a, b, c, d, z0, z1) => box(name, 'glass', a, b, c, d, z0, z1, 0, kGl, SHARP);
    // the valve's plate and lever, the spout and the shower head, out from the end wall at xw
    const fittings = (xw, yc, zs, zv, zh, rain) => {
      const X = (d) => xw - sd * d, dir = [-sd, 0, 0];
      if (zs) { lathe('spout', mM, [X(0), yc, zs], dir, [[0, 0.032], [0.01, 0.03], [0.02, 0.024], [0.13, 0.021]], N(16, 6), kM); lathe('spout.tip', mM, [X(0.112), yc, zs - 0.008], [0, 0, -1], [[0, 0.016], [0.028, 0.016]], N(12, 4), kM); }
      lathe('valve', mM, [X(0), yc, zv], dir, [[0, 0.085], [0.006, 0.083], [0.012, 0.03], [0.045, 0.026]], N(24, 8), kM);
      if (s.metal === 'black' || s.kind === 'walkin' || s.kind === 'glass') rod('valve.lever', mM, [X(0.036), yc, zv], [X(0.036), yc - 0.09, zv - 0.02], 0.008, kM, { n: N(8, 4) });
      else if (hi) for (const a of [0, 1]) rod('valve.cross.' + a, mM, [X(0.04), yc - (a ? 0 : 0.04), zv - (a ? 0.04 : 0)], [X(0.04), yc + (a ? 0 : 0.04), zv + (a ? 0.04 : 0)], 0.007, kM, { n: 8 });
      if (rain) {
        lathe('shower.flange', mM, [X(0), yc, zh], dir, [[0, 0.03], [0.008, 0.028]], N(14, 6), kM);
        rod('shower.arm', mM, [X(0.002), yc, zh], [X(0.36), yc, zh], 0.011, kM, { n: N(10, 4) });
        rod('shower.drop', mM, [X(0.35), yc, zh + 0.004], [X(0.35), yc, zh - 0.05], 0.011, kM, { n: N(10, 4) });
        lathe('shower', mM, [X(0.35), yc, zh - 0.045], [0, 0, -1], [[0, 0.02], [0.012, 0.1], [0.022, 0.102]], N(28, 8), kM);
      } else {
        lathe('shower.flange', mM, [X(0), yc, zh], dir, [[0, 0.028], [0.007, 0.025]], N(14, 6), kM);
        m.as('shower.arm', mM, () => K.sweepPath(m, [[X(0.002), yc, zh], [X(0.07), yc, zh + 0.006], [X(0.12), yc, zh - 0.02], [X(0.155), yc, zh - 0.06]], K.circle(0.0095, N(10, 4)), kM, [0, 1, 0]), { joint: true });
        lathe('shower', mM, [X(0.148), yc, zh - 0.05], [-sd * 0.5, 0, -0.86], [[0, 0.014], [0.02, 0.018], [0.045, 0.042], [0.06, 0.043]], N(20, 6), kM);
      }
    };
    // the surround: the wall behind, and the walls at the ends named
    const surround = (z0, z1, ends, k = kT) => {
      box('surround', tM, x0, x1, yb - PT, yb, z0, z1, N(0.002, 0), k, WALL);
      for (const e of ends) box('surround.' + (e > 0 ? 1 : 0), tM, e > 0 ? x1 - PT : x0, e > 0 ? x1 : x0 + PT, yf, yb - PT, z0, z1, N(0.002, 0), k);
      if (!hi) return;
      // (a metal edge where the wall stops; a molded wall has its squares pressed into it)
      for (const e of ends) { const f = e * (W / 2 - PT); box('surround.trim', mM, Math.min(f - e * 0.003, f + e * 0.002), Math.max(f - e * 0.003, f + e * 0.002), yf + 0.003, yf + 0.014, z0 + 0.003, z1 - 0.003, 0, kM, SHARP); }
      if (s.tile !== 'panel') return;
      const kL = k.map((v) => v * 0.86), J = { as: { sharp: true, joint: true } }, nz = Math.round((z1 - z0) / 0.3), dz = (z1 - z0) / nz, g = 0.0035;
      const grid = (nm, a, b, put) => { const nu = Math.max(2, Math.round((b - a) / 0.3)); for (let i = 1; i < nz; i++) put(nm, a, b, z0 + i * dz - g, z0 + i * dz + g); for (let i = 0; i < nz; i++) for (let j = 1; j < nu; j++) { const u = a + ((b - a) * j) / nu; put(nm, u - g, u + g, z0 + i * dz + (i ? g : 0.002), z0 + (i + 1) * dz - (i < nz - 1 ? g : 0.003)); } };
      grid('surround.line', x0 + PT + 0.001, x1 - PT - 0.001, (n, a, b, c, d) => box(n, tM, a, b, yb - PT - 0.0032, yb - PT + 0.001, c, d, 0, kL, J));
      for (const e of ends) { const f = e * (W / 2 - PT); grid('surround.line', yf + 0.018, yb - PT - 0.0036, (n, a, b, c, d) => box(n, tM, Math.min(f - e * 0.0032, f + e * 0.001), Math.max(f - e * 0.0032, f + e * 0.001), a, b, c, d, 0, kL, J)); }
    };

    if (s.kind === 'alcove' || s.kind === 'glass') {
      const zr = 0.46, a = 0.08;
      const rings = tubRings(T, x0, x1, yf, yb, zr, (R) => [
        R(0.004, 0.004, 0.03, 0, 0.02), R(0.004, 0.004, 0.03, 0.035, 0.02), R(0.002, 0.002, 0.008, 0.05, 0.02), R(0, 0, 0.004, zr - 0.04, 0.02), R(0, 0, 0, zr - 0.03, 0.02), R(0, 0, 0, zr - 0.006, 0.02), R(0.006, 0.006, 0.006, zr, 0.02),
        R(a - 0.012, a - 0.012, a - 0.02, zr, 0.13), R(a, a, a - 0.008, zr - 0.012, 0.13), R(a + 0.015, a + 0.015, a + 0.004, zr - 0.1, 0.13), R(a + 0.05, a + 0.05, a + 0.02, 0.17, 0.13), R(a + 0.09, a + 0.09, a + 0.05, 0.11, 0.12), R(a + 0.17, a + 0.17, a + 0.13, 0.095, 0.1)]);
      loft('tub', 'china', rings, kC, { crease: [1], lo: [0, 3, 6, 8, 11, 12] });
      const xd = sd * (W / 2 - 0.3), fy = (yf + yb) / 2;
      lathe('tub.drain', mM, [xd, fy, 0.094], [0, 0, 1], [[0, 0.03], [0.004, 0.028]], N(16, 6), kM);
      if (hi) {
        // (a panel pressed in the apron; the overflow plate and the stopper)
        const kA = kC.map((v) => v * 0.95); box('tub.apron', 'china', x0 + 0.1, x1 - 0.1, yf + 0.0008, yf + 0.02, 0.1, 0.36, 0.005, kC); box('tub.apron.in', 'china', x0 + 0.135, x1 - 0.135, yf - 0.003, yf + 0.01, 0.135, 0.325, 0.003, kA);
        lathe('tub.overflow', mM, [sd * (W / 2 - 0.09), fy, 0.35], [-sd, 0, 0], [[0, 0.036], [0.014, 0.035], [0.018, 0.028]], 18, kM); rod('tub.overflow', mM, [sd * (W / 2 - 0.107), fy, 0.35], [sd * (W / 2 - 0.125), fy, 0.368], 0.005, kM, { n: 8 }); lathe('tub.drain.plug', mM, [xd, fy, 0.0976], [0, 0, 1], [[0, 0.02], [0.006, 0.021], [0.009, 0.012]], 14, kM);
      }
      surround(zr - 0.001, H, [-1, 1]);
      const xw = sd * (W / 2 - PT);
      fittings(xw, fy, zr + 0.13, zr + 0.42, H - 0.13, false);
      if (hi) { box('ledge', 'china', -sd * (W / 2 - PT) - (sd > 0 ? 0 : 0.12), -sd * (W / 2 - PT) + (sd > 0 ? 0.12 : 0), yb - PT - 0.1, yb - PT, 1.12, 1.135, 0.004, kC); [[0.035, 0xf0f0ec, 0.17, 0.024], [0.087, 0x6a8290, 0.2, 0.023]].forEach(([d, c, h, q], i) => lathe('ledge.bottle.' + i, 'plastic', [-sd * (W / 2 - PT - d), yb - PT - 0.045, 1.1346], [0, 0, 1], [[0, q], [h * 0.72, q + 0.001], [h * 0.8, 0.012], [h, 0.012]], 14, lin(c))); }
      if (s.kind === 'glass') {
        // a hinged pane at the fittings' end, on the rim
        const pw = Math.min(0.85, W * 0.55), a0 = sd > 0 ? xw - pw : xw, a1 = sd > 0 ? xw : xw + pw, yg = yf + 0.035;
        pane('screen', a0 + (sd > 0 ? 0 : 0.004), a1 - (sd > 0 ? 0.004 : 0), yg - 0.004, yg + 0.004, zr + 0.001, H - 0.153);
        box('screen.rail', mM, sd > 0 ? xw - 0.02 : xw, sd > 0 ? xw : xw + 0.02, yg - 0.012, yg + 0.012, zr, H - 0.15, N(0.003, 0), kM);
        if (hi) {
          // (its two hinges, the seal along the foot, a towel bar through the glass)
          const u = (d) => xw - sd * d, bx = (n, mt, p, q, a, b, c, d, r, k) => box(n, mt, Math.min(u(p), u(q)), Math.max(u(p), u(q)), a, b, c, d, r, k); for (const z of [zr + 0.16, H - 0.4]) { bx('screen.hinge', mM, 0.012, 0.075, yg - 0.016, yg + 0.016, z, z + 0.08, 0.003, kM); for (const v of [0.02, 0.06]) lathe('screen.screw', mM, [u(0.055), yg - 0.0156, z + v], [0, -1, 0], [[0, 0.007], [0.0034, 0.005]], 10, kM); }
          bx('screen.seal', 'plastic', 0.022, pw - 0.006, yg - 0.0072, yg + 0.0072, zr - 0.0005, zr + 0.014, 0, lin(0xd8dcdc)); bx('screen.edge', mM, pw - 0.011, pw - 0.001, yg - 0.0075, yg + 0.0075, zr + 0.016, H - 0.154, 0.001, kM); const b0 = 0.2, b1 = pw - 0.12, zq = 1.25; rod('screen.bar', mM, [u(b0 - 0.03), yg - 0.032, zq], [u(b1 + 0.03), yg - 0.032, zq], 0.008, kM, { n: 10 }); for (const b of [b0, b1]) { rod('screen.bar', mM, [u(b), yg - 0.032, zq], [u(b), yg + 0.012, zq], 0.007, kM, { n: 8 }); lathe('screen.knob', mM, [u(b), yg + 0.0036, zq], [0, 1, 0], [[0, 0.016], [0.014, 0.015], [0.018, 0.009]], 14, kM); }
        }
      } else {
        const yr = yf + 0.15, zq = H - 0.1, e0 = x0 + PT, e1 = x1 - PT;
        rod('rod', mM, [e0 + N(0.003, 0), yr, zq], [e1 - N(0.003, 0), yr, zq], 0.0125, kM, { n: N(12, 4) });
        if (hi) for (const [x, d] of [[e0, 1], [e1, -1]]) lathe('rod.flange.' + (d > 0 ? 0 : 1), mM, [x, yr, zq], [d, 0, 0], [[0, 0.028], [0.012, 0.024]], 16, kM);
        const span = e1 - e0 - 0.06, part = { open: 0.24, half: 0.55, closed: 0.98 }[s.drawn] * span, far = -sd, c0 = far > 0 ? e1 - 0.03 - part : e0 + 0.03;
        const zt = zq - N(0.0165, 0.004);
        curtain('curtain', s.curtain === 'liner' ? 'plastic' : 'fabric', (u) => [c0 + part * u, yr, 0, 1], part, zr + 0.012, zt, { open: 0.028, half: 0.026, closed: 0.02 }[s.drawn], { open: 0.05, half: 0.09, closed: 0.14 }[s.drawn], cloth);
        const nr = 10;
        if (hi) for (let i = 0; i < nr; i++) m.as('curtain.ring.' + i, mM, () => K.torus(m, [c0 + 0.012 + ((part - 0.024) * i) / (nr - 1), yr, zq - 0.003], [1, 0, 0], 0.0145, 0.0025, 14, 6, kM), { joint: true });
      }
      probes.push({ name: 'rim', x: 0, y: yb - PT - 0.02, range: [0.38, 0.55] });
      return { probes, wall: true, mount: 'floor', clearance: { front: 0.6, back: 0, side: 0 } };
    }

    if (s.kind === 'claw') {
      const zr = 0.6, ty1 = yb - 0.09, ty0 = yf + 0.02, tw = ty1 - ty0, r = tw / 2 - 0.001, X0 = x0 + 0.02, X1 = x1 - 0.02, cy = (ty0 + ty1) / 2;
      const R = (e, z) => lift(rrect(X0 + e, X1 - e, ty0 + e, ty1 - e, r - e, { nc: N(9, 2), sx: N(6, 1), sy: 1 }), z);
      loft('tub', 'china', [R(0.2, 0.13), R(0.13, 0.145), R(0.075, 0.2), R(0.045, 0.32), R(0.03, zr - 0.05), R(0.012, zr - 0.035), R(0, zr - 0.02), R(0.002, zr - 0.006), R(0.016, zr), R(0.034, zr - 0.006), R(0.044, zr - 0.03), R(0.058, 0.36), R(0.09, 0.22), R(0.15, 0.165), R(0.22, 0.155)], kC, { lo: [0, 1, 2, 4, 6, 9, 11, 14] });
      const kF = s.metal === 'black' ? lin(0x2a2c30) : kM;
      for (const [x, y, i] of corners(X0 + 0.3, X1 - 0.3, ty0 + 0.17, ty1 - 0.17)) {
        const ox = Math.sign(x) * 0.05, oy = Math.sign(y - cy) * 0.05;
        lathe('foot.' + i, mM, [x + ox, y + oy, 0], [0, 0, 1], [[0, 0.02], [0.012, 0.03], [0.035, 0.034], [0.055, 0.022]], N(14, 6), kF);
        rod('foot.' + i + '.leg', mM, [x + ox, y + oy, 0.05], [x + ox * 0.55, y + oy * 0.55, 0.17], 0.02, kF, { n: N(10, 4) });
      }
      lathe('tub.drain', mM, [sd * 0.3, cy, 0.154], [0, 0, 1], [[0, 0.028], [0.004, 0.026]], N(16, 6), kM);
      // the supplies up behind the tub, the bridge faucet over its rim, the riser to the ring
      const yR = yb - 0.045, xR = 0, zRing = H - 0.06;
      for (const e of [-1, 1]) { rod('riser.supply.' + (e > 0 ? 1 : 0), mM, [xR + e * 0.09, yR, N(0.003, 0)], [xR + e * 0.09, yR, zr + 0.12], 0.011, kM, { n: N(10, 4) }); if (hi) { lathe('riser.handle.' + (e > 0 ? 1 : 0), mM, [xR + e * 0.09, yR, zr + 0.115], [0, 0, 1], [[0, 0.018], [0.02, 0.016], [0.03, 0.03], [0.042, 0.028]], 12, kM); lathe('riser.flange.' + (e > 0 ? 1 : 0), mM, [xR + e * 0.09, yR, 0], [0, 0, 1], [[0, 0.03], [0.008, 0.026]], 14, kM); } }
      rod('riser.bridge', mM, [xR - 0.1, yR, zr + 0.08], [xR + 0.1, yR, zr + 0.08], 0.013, kM, { n: N(10, 4) });
      rod('riser.spout', mM, [xR, yR, zr + 0.08], [xR, yR - 0.17, zr + 0.06], 0.013, kM, { n: N(10, 4) });
      rod('riser', mM, [xR, yR, zr + 0.075], [xR, yR, zRing + 0.004], 0.011, kM, { n: N(10, 4) });
      rod('shower.arm', mM, [xR, yR, zRing - 0.08], [xR, cy + 0.05, zRing - 0.03], 0.0095, kM, { n: N(10, 4) });
      lathe('shower', mM, [xR, cy + 0.055, zRing - 0.03], [0, -0.35, -0.94], [[0, 0.014], [0.02, 0.024], [0.04, 0.075], [0.05, 0.076]], N(24, 6), kM);
      // the ring: a long oval over the rim, tied to the riser and stayed to the wall
      const rx0 = X0 + 0.14, rx1 = X1 - 0.14, ry0 = ty0 + 0.1, ry1 = yR - 0.012, rr = (ry1 - ry0) / 2 - 0.001, ring = rrect(rx0, rx1, ry0, ry1, rr, { nc: N(9, 2), sx: N(4, 1), sy: 1 });
      m.as('rod', mM, () => K.sweepPath(m, ring.map((p) => [p[0], p[1], zRing]), K.circle(0.0115, N(8, 4)), kM, [0, 0, 1], { closed: true }), { joint: true });
      for (const e of [-1, 1]) rod('rod.stay.' + (e > 0 ? 1 : 0), mM, [e * 0.35, ry1, zRing], [e * 0.35, yb, zRing], 0.008, kM, { n: N(8, 4), as: { wall: true } });
      // the curtain along the ring: u 0..1 of the way round from the back, both ways
      const per = [], M2 = ring.length; let tot = 0;
      for (let i = 0; i <= M2; i++) { const p = ring[i % M2], q = ring[(i + M2 - 1) % M2]; if (i) tot += Math.hypot(p[0] - q[0], p[1] - q[1]); per.push(tot); }
      const at = (d) => { d = ((d % tot) + tot) % tot; let i = 1; while (i < M2 && per[i] < d) i++; const a = ring[i - 1], b = ring[i % M2], f = (d - per[i - 1]) / Math.max(1e-6, per[i] - per[i - 1]), P = (j) => ring[((j % M2) + M2) % M2], tan = (j) => K.unit([P(j + 1)[0] - P(j - 1)[0], P(j + 1)[1] - P(j - 1)[1], 0]), ta = tan(i - 1), tb = tan(i), t = K.unit([ta[0] + (tb[0] - ta[0]) * f, ta[1] + (tb[1] - ta[1]) * f, 0]); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, t[1], -t[0]]; };
      const len = { open: 0.36, half: 0.95, closed: 1.5 }[s.drawn], amp = { open: 0.027, half: 0.024, closed: 0.018 }[s.drawn], fold = { open: 0.055, half: 0.1, closed: 0.14 }[s.drawn];
      const half = tot / 2; // (one curtain at each end of the oval: ring[] starts at its right end)
      [0, half].forEach((c, q) => {
        // the oval's end: at angle 0 (q 0) and 180 degrees (q 1)
        curtain('curtain.' + q, s.curtain === 'liner' ? 'plastic' : 'fabric', (u) => at(c + (u - 0.5) * len), len, 0.66, zRing - N(0.0155, 0.002), amp, fold, cloth);
        if (hi) for (let i = 0; i < 5; i++) { const p = at(c + ((i + 0.5) / 5 - 0.5) * len); m.as(`curtain.ring.${q}.${i}`, mM, () => K.torus(m, [p[0], p[1], zRing - 0.003], [-p[3], p[2], 0], 0.0135, 0.0025, 14, 6, kM), { joint: true }); }
      });
      return { probes, wall: true, mount: 'floor', clearance: { front: 0.6, back: 0, side: 0.1 } };
    }

    // ---- a stall in the corner, or a walk-in: a pan, walls behind and at the fittings' end -----------------------
    const stall = s.kind === 'stall', zc = stall ? 0.1 : 0.07, e = 0.05;
    const Rr = (q, z, r) => lift(rrect(x0 + q, x1 - q, yf + q, yb - q, r), z);
    loft('pan', stall ? 'china' : 'floor.hex.0', [Rr(0, 0, 0.012), Rr(0, zc - 0.008, 0.012), Rr(0.008, zc, 0.012), Rr(e, zc, 0.03), Rr(e + 0.008, zc - 0.01, 0.03), Rr(e + 0.015, 0.035, 0.03), Rr(e + 0.06, 0.028, 0.03)], stall ? kC : lin(0xf0eee8));
    if (stall) lathe('pan.drain', mM, [0, 0, 0.0275], [0, 0, 1], [[0, 0.045], [0.004, 0.043]], N(18, 6), kM);
    else box('pan.drain', mM, -0.3, 0.3, yb - 0.2, yb - 0.14, 0.026, 0.0325, 0.002, kM, SHARP);
    surround(zc - 0.001, H, [sd]);
    const xw = sd * (W / 2 - PT);
    fittings(xw, stall ? 0.02 : 0.05, 0, 1.1, H - (stall ? 0.12 : 0.1), !stall);
    const z1 = Math.min(H, 1.98);
    if (stall) {
      // the glass: a fixed side, the door across the front, a metal frame round both
      const fx = -sd * (W / 2 - 0.02), t = 0.012, P = (name, xc, yc, a = zc, b = z1) => box(name, mM, xc - t, xc + t, yc - t, yc + t, a, b, N(0.003, 0), kM), yF = yf + 0.02, bx = xw - sd * 0.012;
      P('frame.corner', fx, yF); P('frame.back', fx, yb - PT - t); P('frame.end', bx, yF);
      for (const [q, z] of [['bottom', zc + 0.008], ['top', z1 - 0.012]]) {
        box('frame.side.' + q, mM, fx - 0.009, fx + 0.009, yF + t, yb - PT - 2 * t, z - 0.009, z + 0.009, N(0.002, 0), kM);
        box('frame.front.' + q, mM, Math.min(fx, bx) + t, Math.max(fx, bx) - t, yF - 0.009, yF + 0.009, z - 0.009, z + 0.009, N(0.002, 0), kM);
      }
      pane('screen', fx - 0.00302, fx + 0.00302, yF + t - 0.00202, yb - PT - 2 * t + 0.00202, zc + 0.01402, z1 - 0.01802);
      const da = Math.min(fx, bx) + t + 0.002, db = Math.max(fx, bx) - t - 0.002;
      pane('door', da, db, yF - 0.003, yF + 0.003, zc + 0.016, z1 - 0.02);
      const hx = sd > 0 ? db - 0.07 : da + 0.07;
      rod('door.handle', mM, [hx, yF - 0.03, 0.95], [hx, yF - 0.03, 1.2], 0.007, kM, { n: N(8, 4) });
      if (hi) {
        // (hinges, a sweep along the door's foot, two shelves in the corner with what stands on them)
        const hg = sd > 0 ? da : db, g = sd > 0 ? 1 : -1; for (const z of [zc + 0.18, 1, z1 - 0.26]) { box('door.hinge', mM, Math.min(hg, hg + g * 0.045), Math.max(hg, hg + g * 0.045), yF - 0.011, yF + 0.011, z, z + 0.06, 0.002, kM); lathe('door.screw', mM, [hg + g * 0.028, yF - 0.0106, z + 0.03], [0, -1, 0], [[0, 0.007], [0.0034, 0.005]], 10, kM); }
        box('door.sweep', 'rubber', da + 0.003, db - 0.003, yF - 0.0062, yF + 0.0062, zc + 0.0168, zc + 0.032, 0, lin(0x9aa0a2), SHARP);
        const xc = sd * (W / 2 - PT), yc = yb - PT; const nq = Math.round((H - zc + 0.001) / 0.3), dq = (H - zc + 0.001) / nq; for (const z of [2.5, 3.5].map((v) => zc + dq * v)) { m.as('caddy', mM, () => F.slab(m, { o: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, sd > 0 ? [[xc + 0.001, yc + 0.001], [xc - 0.2, yc + 0.001], [xc - 0.17, yc - 0.06], [xc - 0.06, yc - 0.17], [xc + 0.001, yc - 0.2]] : [[xc - 0.001, yc + 0.001], [xc - 0.001, yc - 0.2], [xc + 0.06, yc - 0.17], [xc + 0.17, yc - 0.06], [xc + 0.2, yc + 0.001]], z, z + 0.008, 0, kM), { sharp: true }); [[0.045, 0.045, 0xf0f0ec, 0.17], [0.115, 0.04, 0x6a8290, 0.2], [0.045, 0.115, 0xc89a5a, 0.13]].slice(z > 1 ? 0 : 1).forEach(([p, q, c, h], i) => lathe('caddy.bottle', 'plastic', [xc - sd * p, yc - q, z + 0.0076], [0, 0, 1], [[0, 0.024], [h * 0.74, 0.025], [h * 0.82, 0.011], [h, 0.011]], 12, lin(c))); }
        for (let i = 0; i < 6; i++) { const a = i * 1.047; lathe('pan.hole', 'rubber', [Math.cos(a) * 0.026, Math.sin(a) * 0.026, 0.0312], [0, 0, 1], [[0, 0.007], [0.0032, 0.0068]], 7, lin(0x303234)); }
      }
      for (const z of [0.97, 1.18]) rod('door.handle.post.' + (z > 1 ? 1 : 0), mM, [hx, yF - 0.03, z], [hx, yF - 0.002, z], 0.006, kM, { n: N(8, 4) });
    } else {
      // one fixed pane from the fittings' wall, the way in past its end; a shelf on the wall behind
      const pw = W * 0.58, a0 = sd > 0 ? xw - pw : xw, a1 = sd > 0 ? xw : xw + pw, yg = yf + 0.025;
      pane('screen', a0, a1, yg - 0.005, yg + 0.005, zc + 0.001, z1);
      box('screen.rail', mM, a0, a1, yg - 0.009, yg + 0.009, zc - 0.001, zc + 0.016, N(0.002, 0), kM);
      rod('screen.stay', mM, [sd > 0 ? a0 + 0.03 : a1 - 0.03, yg, z1 - 0.02], [sd > 0 ? a0 + 0.03 : a1 - 0.03, yb - PT, z1 - 0.02], 0.008, kM, { n: N(8, 4) });
      if (hi) {
        // (clamps on the pane, the stay's ends, slots in the drain; a hand shower on its bar, its hose hanging)
        const u = (d) => xw - sd * d, lp = sd > 0 ? a0 + 0.03 : a1 - 0.03; for (const z of [0.4, z1 - 0.32]) { box('screen.clamp', mM, Math.min(u(-0.001), u(0.05)), Math.max(u(-0.001), u(0.05)), yg - 0.016, yg + 0.016, z, z + 0.05, 0.003, kM); lathe('screen.screw', mM, [u(0.028), yg - 0.0156, z + 0.025], [0, -1, 0], [[0, 0.008], [0.0036, 0.006]], 10, kM); }
        lathe('screen.stay.end', mM, [lp, yb - PT + 0.003, z1 - 0.02], [0, -1, 0], [[0, 0.024], [0.008, 0.022], [0.011, 0.012]], 14, kM); box('screen.stay.end', mM, lp - 0.014, lp + 0.014, yg - 0.013, yg + 0.02, z1 - 0.036, z1 - 0.004, 0.003, kM); for (let i = 0; i < 9; i++) box('pan.slot', 'rubber', -0.27 + i * 0.062, -0.27 + i * 0.062 + 0.044, yb - 0.174, yb - 0.166, 0.031, 0.0358, 0, lin(0x2a2c2e), SHARP);
        const yh = 0.05 + Math.min(0.2, D * 0.2); rod('hand.bar', mM, [u(0.045), yh, 1.0], [u(0.045), yh, 1.66], 0.009, kM, { n: 10 }); for (const z of [1.04, 1.62]) rod('hand.bar', mM, [u(0), yh, z], [u(0.045), yh, z], 0.01, kM, { n: 8 }); rod('hand', mM, [u(0.05), yh, 1.4], [u(0.13), yh, 1.52], 0.011, kM, { n: 10 }); lathe('hand', mM, [u(0.125), yh, 1.53], [-sd * 0.7, 0, -0.71], [[0, 0.02], [0.012, 0.046], [0.02, 0.046]], 20, kM);
        m.as('hand.hose', mM, () => K.sweepPath(m, [[u(0.055), yh, 1.4], [u(0.07), yh - 0.02, 1.1], [u(0.06), yh - 0.05, 0.78], [u(0.045), yh - 0.08, 0.7], [u(0.025), yh - 0.11, 0.8], [u(-0.001), yh - 0.12, 0.88]], K.circle(0.006, 7), kM, [0, 1, 0]), { joint: true }); lathe('hand.elbow', mM, [u(0), yh - 0.12, 0.88], [-sd, 0, 0], [[0, 0.022], [0.007, 0.02], [0.01, 0.01]], 14, kM);
      }
      const sx = -sd * W * 0.12;
      box('shelf', 'marble', sx - 0.2, sx + 0.2, yb - PT - 0.1, yb - PT, 1.1, 1.12, N(0.003, 0), lin(0xf0eee8));
      if (hi) [[-0.13, 0xf0f0ec, 0.17], [-0.05, 0x6a8290, 0.2], [0.05, 0xc89a5a, 0.14]].forEach(([dx, c, h], i) => { lathe('shelf.bottle.' + i, 'plastic', [sx + dx, yb - PT - 0.05, 1.12], [0, 0, 1], [[0, 0.026], [h * 0.75, 0.027], [h * 0.82, 0.012], [h, 0.012]], 14, lin(c)); });
    }
    return { probes, wall: true, corner: sd > 0, mount: 'floor', clearance: { front: 0.6, back: 0, side: 0 } };
  }

  // ---- the toilet ----------------------------------------------------------------------------------------------
  const WC = {
    round: { w: [0.42, 0.48], d: [0.66, 0.7], h: [0.72, 0.8] }, long: { w: [0.42, 0.48], d: [0.72, 0.77], h: [0.74, 0.82] },
    skirted: { w: [0.38, 0.42], d: [0.68, 0.74], h: [0.68, 0.74] }, hightank: { w: [0.44, 0.5], d: [0.68, 0.74], h: [2.0, 2.15] },
  };
  F.family({
    id: 'homewc', name: 'Home toilet', kind: 'fixture',
    budget: { l0: 9000, l1: 700 },
    slots: { kind: Object.keys(WC), china: Object.keys(CHINA), metal: Object.keys(METAL), seat: ['china', 'wood', 'cover'], lid: ['down', 'up'] },
    dims: { w: (s) => WC[s.kind].w, d: (s) => WC[s.kind].d, h: (s) => WC[s.kind].h },
    rules(s) {
      const out = [];
      if (s.china !== undefined && s.china !== 'white' && !['round', 'long'].includes(s.kind)) out.push('a colored toilet is a two-piece one');
      if (s.seat === 'cover' && (s.kind === 'skirted' || s.lid === 'up')) out.push('a cloth cover is on a closed two-piece lid');
      if (s.seat === 'wood' && s.kind === 'skirted') out.push('no wood seat on a one-piece');
      return out;
    },
    bad: [{ kind: 'skirted', china: 'pink' }],
    styles: {
      colonial: { kind: ['round', 'long', 'hightank'], china: ['white'], metal: ['brass', 'nickel', 'chrome'], seat: ['china', 'wood'], lid: ['down', 'down', 'down', 'up'] },
      farmhouse: { kind: ['round', 'long'], china: ['white'], metal: ['chrome', 'nickel'], seat: ['china', 'wood'], lid: ['down', 'down', 'down', 'up'] },
      midcentury: { kind: ['round', 'skirted'], china: ['white', 'blue', 'green'], metal: ['chrome'], seat: ['china'], lid: ['down', 'down', 'down', 'up'] },
      modern: { kind: ['skirted', 'long'], china: ['white'], metal: ['chrome', 'black'], seat: ['china'], lid: ['down', 'down', 'down', 'up'] },
      dated: { kind: ['round', 'long'], china: ['pink', 'green', 'almond', 'blue', 'white'], metal: ['chrome'], seat: ['china', 'cover', 'wood'], lid: ['down', 'down', 'down', 'up'] },
    },
    palette(s, r) { return { china: CHINA[s.china], metal: METAL[s.metal][0], wood: F.STAIN[pick(['honey', 'cherry', 'walnut'], r)], cloth: pick(CLOTH, r) }; },
    details: (s) => ['bowl', 'seat', 'lid', 'water', ...(s.kind === 'hightank' ? ['tank', 'tank.bracket', 'pipe', 'chain', 'chain.pull'] : ['tank', 'tank.lid', s.kind === 'skirted' ? 'tank.button' : 'tank.lever']), s.kind !== 'skirted' && 'supply', s.seat === 'cover' && 'cover'],
    build: (s, lod, m) => buildWc(s, lod, m),
  });

  function buildWc(s, lod, m) {
    const hi = lod === 0, T = F.homeTools(m, hi), { box, lathe, rod, loft, lift, rrect, egg, prism, N } = T;
    const W = s.w, D = s.d, H = s.h, yf = -D / 2, yb = D / 2, kC = lin(s.colors.china), kM = lin(s.colors.metal), mM = METAL[s.metal][1], kW = lin(s.colors.wood);
    const zr = 0.395, skirt = s.kind === 'skirted', high = s.kind === 'hightank', hw = 0.182, n = N(36, 8);
    const tankD = high ? 0.17 : 0.19, yT = yb - 0.015 - tankD, by1 = high ? yb - 0.14 : yT + 0.012, back = yb - 0.024 - by1; // (the tank's front; the bowl's back)
    const R = (f, b, w, z) => lift(egg(yf + f, by1 - b, w, n), z);
    // the skin: the foot, the waist, the bowl, over the rim, down inside to the water
    const outer = skirt ? [R(0.1, -back, 0.12, 0), R(0.095, -back, 0.124, 0.01), R(0.075, -back, 0.132, 0.14), R(0.035, -back, 0.155, 0.27), R(0.008, -back, hw - 0.006, 0.345), R(0.002, -back + 0.004, hw - 0.002, 0.362)]
      : [R(0.17, 0.03, 0.122, 0), R(0.165, 0.025, 0.125, 0.012), R(0.185, 0.045, 0.1, 0.05), R(0.2, 0.05, 0.092, 0.13), R(0.17, 0.04, 0.112, 0.2), R(0.09, 0.02, 0.15, 0.27), R(0.025, 0.004, 0.176, 0.335)];
    loft('bowl', 'china', [...outer, R(0, 0, hw, zr - 0.02), R(0.002, 0.002, hw - 0.002, zr - 0.006), R(0.01, 0.01, hw - 0.01, zr), R(0.04, 0.07, hw - 0.042, zr), R(0.047, 0.077, hw - 0.05, zr - 0.008), R(0.055, 0.09, hw - 0.06, zr - 0.05), R(0.12, 0.125, hw - 0.09, zr - 0.115), R(0.21, 0.15, 0.06, zr - 0.165)], kC, { lo: skirt ? [0, 3, 5, 6, 8, 9, -2, -1] : [0, 3, 6, 7, 9, 10, -2, -1] });
    prism('water', 'gloss', egg(yf + 0.168, by1 - 0.139, 0.075, N(20, 6)), zr - 0.15, zr - 0.14, 0, lin(0xb8d0d8), { as: { sharp: true } });
    // the deck the tank (or the pipe) stands on
    const zd = zr - 0.002;
    if (skirt) { /* (its body runs back under the tank) */ } else if (!high) box('bowl.deck', 'china', -0.115, 0.115, yT - 0.003, yb - 0.03, zr - 0.075, zd, N(0.018, 0), kC);
    else lathe('bowl.horn', 'china', [0, by1 - 0.006, zr - 0.07], [0, 1, 0.25], [[0, 0.045], [0.05, 0.035]], N(16, 6), kC);
    if (!skirt && hi) for (const e of [-1, 1]) lathe('bowl.cap.' + (e > 0 ? 1 : 0), 'china', [e * 0.108, by1 - 0.13, 0.011], [e * 0.3, 0, 1], [[0, 0.013], [0.012, 0.011], [0.018, 0.005]], 10, kC);

    // ---- the seat, a ring; its lid down on it or up against the tank
    const zs = zr, sB = high ? 0.03 : 0.055, sm = s.seat === 'wood' ? 'oak' : 'gloss', kS = s.seat === 'wood' ? kW : s.colors.china === CHINA.white ? lin(0xf4f4f0) : kC;
    const S = (e, z) => lift(egg(yf + 0.002 + e, by1 - sB - e, hw + 0.002 - e, n), z), I = (e, z) => lift(egg(yf + 0.055 - e, by1 - sB - 0.075 + e, hw - 0.062 + e, n), z);
    loft('seat', sm, [I(0, zs + 0.003), S(0.008, zs - 0.0005), S(0, zs + 0.008), S(0.002, zs + 0.016), S(0.012, zs + 0.021), I(0.01, zs + 0.021), I(0, zs + 0.013)], kS, { loop: true });
    const zl = zs + 0.0215, lo = egg(yf + 0.004, by1 - sB - 0.002, hw - 0.002, n);
    if (s.lid === 'down') {
      prism('lid', sm, lo, zl, zl + 0.016, 0.007, kS);
      if (s.seat === 'cover') prism('cover', 'felt', egg(yf - 0 + 0.001, by1 - sB, hw + 0.001, n), zl + 0.006, zl + 0.03, 0.012, lin(s.colors.cloth));
    } else {
      // (tipped back a little past upright, resting on the tank)
      const y0 = by1 - sB - 0.012, L = by1 - sB - yf - 0.01, lean = Math.min(0.2, Math.max(0.02, (yT - y0 - 0.016) / L)), v = K.unit([0, lean, 1]), u = [1, 0, 0], w = K.cross(u, v), mid = (yf + by1 - sB) / 2;
      const flip = egg(yf + 0.004, by1 - sB - 0.002, hw - 0.002, n).map((p) => [p[0], mid - p[1]]).reverse();
      m.as('lid', sm, () => F.slab(m, { o: [0, y0 + v[1] * (L / 2 - 0.004), zl + v[2] * (L / 2 - 0.004)], u, v, w }, flip, 0, 0.015, hi ? 0.006 : 0, kS, { nE: hi ? 2 : 1, nT: 1 }), { joint: true });
    }
    if (hi) for (const e of [-1, 1]) lathe('seat.hinge.' + (e > 0 ? 1 : 0), s.seat === 'wood' ? mM : 'gloss', [e * 0.075 - 0.02, by1 - sB - 0.004, zs + 0.016], [1, 0, 0], [[0, 0.013], [0.04, 0.013]], 12, s.seat === 'wood' ? kM : kS);

    // ---- the tank
    if (high) {
      const z0 = H - 0.36, tw = W / 2 - 0.01;
      box('tank', 'oak', -tw, tw, yb - tankD, yb - 0.004, z0, H - 0.025, N(0.006, 0), kW, { grain: [1, 0, 0], as: { wall: true } });
      box('tank.lid', 'oak', -tw - 0.01, tw + 0.01, yb - tankD - 0.012, yb, H - 0.025, H, N(0.006, 0), kW, { grain: [1, 0, 0], as: { wall: true } });
      if (hi) for (const [q, a, b] of [['0', -tw + 0.03, -0.012], ['1', 0.012, tw - 0.03]]) box('tank.panel.' + q, 'oak', a, b, yb - tankD - 0.006, yb - tankD + 0.002, z0 + 0.04, H - 0.06, 0.003, kW.map((v) => v * 0.92), { grain: [1, 0, 0] });
      for (const e of [-1, 1]) { box('tank.bracket.' + (e > 0 ? 1 : 0), 'iron', e * (tw - 0.07) - 0.012, e * (tw - 0.07) + 0.012, yb - tankD, yb, z0 - 0.014, z0, N(0.003, 0), lin(0x2a2a2a), WALL); rod('tank.bracket.' + (e > 0 ? 1 : 0) + '.arm', 'iron', [e * (tw - 0.07), yb - tankD + 0.03, z0 - 0.008], [e * (tw - 0.07), yb - 0.008, z0 - 0.17], 0.008, lin(0x2a2a2a), { n: N(8, 4), as: { wall: true } }); }
      const yp = by1 + 0.062;
      rod('pipe', mM, [0, yp, zr - 0.075], [0, yp, z0 + 0.004], 0.021, kM, { n: N(14, 5) });
      if (hi) for (const z of [0.62, 1.3]) { m.as('pipe.clip.' + (z > 1 ? 1 : 0), mM, () => K.torus(m, [0, yp, z], [0, 0, 1], 0.024, 0.005, 16, 6, kM), { joint: true }); rod('pipe.clip.' + (z > 1 ? 1 : 0) + '.arm', mM, [0, yp + 0.02, z], [0, yb, z], 0.006, kM, { n: 8, as: { wall: true } }); }
      const cx = tw - 0.04, yc = yb - tankD - 0.03;
      rod('chain.arm', mM, [cx, yb - tankD + 0.01, H - 0.12], [cx, yc, H - 0.1], 0.006, kM, { n: N(8, 4) });
      rod('chain', mM, [cx, yc, H - 0.098], [cx, yc, 1.2], 0.003, kM, { n: N(6, 4) });
      lathe('chain.pull', 'oak', [cx, yc, 1.205], [0, 0, -1], [[0, 0.008], [0.02, 0.016], [0.06, 0.018], [0.08, 0.008]], N(12, 5), kW);
    } else {
      const tw = skirt ? W / 2 - 0.012 : W / 2 - 0.01, Rt = (e, z, r = 0.035) => lift(rrect(-tw + e, tw - e, yT + e * 0.4, yb - 0.012, r, { nc: N(4, 1), sx: N(3, 1), sy: 1 }), z), zt = H - 0.03;
      loft('tank', 'china', skirt ? [Rt(0.014, 0.362), Rt(0.01, zd), Rt(0.003, zd + 0.06), Rt(0, zd + 0.12), Rt(0, zt)] : [Rt(0.04, zd - 0.001), Rt(0.022, zd + 0.008), Rt(0.012, zd + 0.09), Rt(0, zt)], kC, { crease: skirt ? [] : [1], lo: [0, 2, -1] });
      prism('tank.lid', 'china', rrect(-tw - 0.01, tw + 0.01, yT - 0.01, yb - 0.004, 0.035, { nc: N(4, 1), sx: 1, sy: 1 }), zt, H, 0.01, kC);
      if (skirt) lathe('tank.button', mM, [0, (yT + yb) / 2, H - 0.001], [0, 0, 1], [[0, 0.024], [0.005, 0.022]], N(18, 6), kM);
      else { lathe('tank.lever.post', mM, [-tw + 0.05, yT + 0.008, zt - 0.05], [0, -1, 0], [[0, 0.013], [0.018, 0.011]], N(12, 5), kM); rod('tank.lever', mM, [-tw + 0.045, yT - 0.012, zt - 0.05], [-tw + 0.13, yT - 0.014, zt - 0.06], 0.006, kM, { n: N(8, 4) }); }
    }
    // the stop valve on the wall and its hose
    if (!skirt) {
      const sx = high ? -0.16 : -0.15, zu = high ? 0.2 : zd + 0.006;
      lathe('supply', mM, [sx, yb, 0.16], [0, -1, 0], [[0, 0.024], [0.006, 0.022], [0.008, 0.01], [0.05, 0.01]], N(12, 5), kM, { as: { wall: true } });
      if (!high) m.as('supply.hose', 'stainless', () => K.sweepPath(m, hi ? [[sx, yb - 0.045, 0.16], [sx, yb - 0.05, 0.22], [sx - 0.02, yb - 0.075, 0.3], [sx + 0.01, yb - 0.09, zu]] : [[sx, yb - 0.045, 0.16], [sx + 0.01, yb - 0.09, zu]], K.circle(0.006, N(8, 4)), lin(0xc8ccce), [1, 0, 0]), { joint: true });
      if (hi) lathe('supply.knob', 'chrome', [sx, yb - 0.048, 0.16], [0, -1, 0], [[0, 0.006], [0.008, 0.018], [0.018, 0.018]], 12, lin(F.CHROME));
    }
    return { probes: [{ name: 'height', size: 'h', value: H, range: WC[s.kind].h }, { name: 'seat height', x: hw - 0.02, y: (yf + by1) / 2 - 0.02, range: [0.38, 0.45] }], wall: true, mount: 'floor', clearance: { front: 0.55, back: 0, side: 0.16 } };
  }

  // ---- the sink ------------------------------------------------------------------------------------------------
  const SK = {
    pedestal: { w: [0.52, 0.66], d: [0.44, 0.52], h: [0.82, 0.88] }, doors: { w: [0.6, 1.2], d: [0.5, 0.56], h: [0.82, 0.9] }, drawers: { w: [0.6, 1.2], d: [0.5, 0.56], h: [0.82, 0.9] },
    double: { w: [1.4, 1.8], d: [0.53, 0.58], h: [0.84, 0.9] }, wall: { w: [0.45, 0.6], d: [0.4, 0.48], h: [0.82, 0.88] }, console: { w: [0.6, 0.9], d: [0.46, 0.54], h: [0.84, 0.9] }, vessel: { w: [0.7, 1.2], d: [0.46, 0.54], h: [0.86, 0.92] },
  };
  const CABS = ['doors', 'drawers', 'double'], TOPS = { marble: [0xf0eeea, 'marble'], granite: [0x5a5450, 'granite'], quartz: [0xe8e6e0, 'gloss'], laminate: [0xd8ccb0, 'plastic'], wood: [0xb57d3e, 'oak'] };
  F.family({
    id: 'homesink', name: 'Home bath sink', kind: 'fixture', spare: true,
    budget: (s) => ({ l0: s.kind === 'double' ? 11000 : 7000, l1: s.kind === 'double' ? 1200 : 700 }),
    slots: { kind: Object.keys(SK), china: Object.keys(CHINA), metal: Object.keys(METAL), tap: ['low', 'goose', 'cross'], finish: ['painted', 'wood'], face: ['shaker', 'slab'], top: Object.keys(TOPS) },
    dims: { w: (s) => SK[s.kind].w, d: (s) => SK[s.kind].d, h: (s) => SK[s.kind].h },
    rules(s) {
      const out = [];
      if (only(s, 'finish', [...CABS, 'vessel'], 'painted')) out.push('only a vanity or a shelf has a finish (painted as a placeholder)');
      if (only(s, 'face', CABS, 'shaker')) out.push('only a vanity has a face (shaker as a placeholder)');
      if (only(s, 'top', [...CABS, 'vessel'], 'marble')) out.push('only a vanity or a shelf has a top (marble as a placeholder)');
      if (s.top === 'wood' && s.kind !== 'vessel') out.push('a wood top is under a vessel bowl');
      if (s.china !== undefined && s.china !== 'white' && !['pedestal', 'wall', 'doors'].includes(s.kind)) out.push('a colored basin is a pedestal, wall-hung or in a plain vanity');
      return out;
    },
    bad: [{ kind: 'pedestal', top: 'granite' }],
    styles: {
      colonial: { kind: ['pedestal', 'doors', 'console'], china: ['white'], metal: ['brass', 'nickel', 'chrome'], tap: ['cross', 'low'], finish: ['wood', 'painted'], face: ['shaker'], top: ['marble', 'granite'] },
      farmhouse: { kind: ['pedestal', 'doors', 'double'], china: ['white'], metal: ['black', 'nickel'], tap: ['cross', 'goose'], finish: ['painted'], face: ['shaker'], top: ['marble', 'quartz'] },
      midcentury: { kind: ['drawers', 'wall'], china: ['white', 'blue', 'green'], metal: ['chrome'], tap: ['low', 'cross'], finish: ['wood'], face: ['slab'], top: ['laminate', 'quartz', 'marble'] },
      modern: { kind: ['drawers', 'vessel', 'console', 'double', 'wall'], china: ['white'], metal: ['black', 'chrome', 'nickel'], tap: ['low', 'goose'], finish: ['painted', 'wood'], face: ['slab'], top: ['quartz', 'marble', 'wood'] },
      dated: { kind: ['doors', 'pedestal', 'wall'], china: ['almond', 'pink', 'green', 'blue', 'white'], metal: ['chrome', 'brass'], tap: ['low', 'cross'], finish: ['wood', 'painted'], face: ['shaker', 'slab'], top: ['laminate', 'granite', 'marble'] },
    },
    palette(s, r) { return { china: CHINA[s.china], metal: METAL[s.metal][0], cab: s.finish === 'wood' ? F.STAIN[pick(['walnut', 'honey', 'whiteoak', 'cherry', 'espresso'], r)] : pick(PAINT, r), top: TOPS[s.top][0], pull: pick([0xd8dadc, 0xc9a14a, 0x2a2a2a], r) }; },
    details: (s) => ['basin', 'drain', 'faucet', ...({ pedestal: ['pedestal'], wall: ['trap'], console: ['leg', 'rail', 'trap'], vessel: ['shelf', 'trap', 'lower'], doors: ['cabinet', 'top', 'door', 'pull'], drawers: ['cabinet', 'top', 'drawer', 'pull'], double: ['cabinet', 'top', 'door', 'drawer', 'pull'] }[s.kind])],
    build: (s, lod, m) => buildSink(s, lod, m),
  });

  function buildSink(s, lod, m) {
    const hi = lod === 0, T = F.homeTools(m, hi), { box, lathe, rod, loft, lift, rrect, ellipse, rayRect, faucet, barPull, N } = T;
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2, kC = lin(s.colors.china), kM = lin(s.colors.metal), mM = METAL[s.metal][1];
    const probes = [{ name: 'rim height', size: 'h', value: H, range: SK[s.kind].h }], reach = s.tap === 'goose' ? 0.14 : 0.12, cab = CABS.includes(s.kind);
    const drain = (q, x, y, z) => lathe('drain' + q, mM, [x, y, z], [0, 0, 1], [[0, 0.021], [0.004, 0.019]], N(14, 6), kM);
    const trap = (x, y, z) => { rod('trap', mM, [x, y, z], [x, y, z - 0.144], 0.017, kM, { n: N(10, 4) }); lathe('trap.cup', mM, [x, y, z - 0.13], [0, 0, -1], [[0, 0.02], [0.01, 0.03], [0.07, 0.03], [0.085, 0.018]], N(14, 5), kM); rod('trap.arm', mM, [x, y + 0.01, z - 0.15], [x, yb - 0.002, z - 0.15], 0.016, kM, { n: N(10, 4), as: { wall: true } }); };

    if (s.kind === 'pedestal' || s.kind === 'wall' || s.kind === 'console') {
      // one skin: the underside, the slab's edge, the deck, down into an oval bowl set forward of the taps
      const con = s.kind === 'console', bx = Math.min(W * 0.36, 0.22), by = D * 0.29, cy = yf + 0.055 + by, zb = H - (con ? 0.15 : 0.17), n = N(40, 8), rc = con ? 0.03 : 0.1;
      const ang = Array.from({ length: n }, (_, i) => (i / n) * Math.PI * 2);
      // the slab's outline from the bowl's middle, its front corners rounded
      const out = (e) => rayRect(0, cy, x0 + e, x1 - e, yf + e, yb - Math.min(e, 0.002), ang).map(([x, y]) => { const r = rc - e * 0.5, cx = x1 - e - r, fy = yf + e + r; if (y < fy && Math.abs(x) > cx) { const a = Math.atan2(y - cy, x), ox = Math.sign(x) * cx, dx = Math.cos(a), dy = Math.sin(a), px = -ox, py = cy - fy, b = px * dx + py * dy, c = px * px + py * py - r * r, q = Math.max(0, b * b - c), t = -b + Math.sqrt(q); return [dx * t, cy + dy * t]; } return [x, y]; });
      const el = (f, z) => lift(ellipse(0, cy, bx * f, by * f, n), z), edge = con ? 0.045 : 0.07, mix = (a, b, f) => a.map((p, i) => [p[0] + (b[i][0] - p[0]) * f, p[1] + (b[i][1] - p[1]) * f]);
      const under = ellipse(0, cy + 0.01, bx * 0.55, by * 0.6, n), o1 = out(0.012);
      loft('basin', 'china', [lift(under, zb), lift(mix(under, o1, 0.55), zb + 0.035), lift(mix(under, o1, 0.93), H - edge - 0.012), lift(out(0.004), H - edge), lift(out(0), H - edge + 0.01), lift(out(0), H - 0.01), lift(out(0.01), H), lift(mix(ellipse(0, cy, bx, by, n), out(0.01), 0.1), H), el(0.99, H - 0.006), el(0.94, H - 0.03), el(0.8, H - 0.08), el(0.5, H - 0.115), el(0.2, H - 0.122)], kC);
      drain('', 0, cy, H - 0.123);
      faucet('faucet', s.tap, 0, yb - 0.055, H - 0.001, Math.min(reach, yb - 0.055 - cy + 0.02), mM, kM);
      if (s.kind === 'pedestal') {
        const py = cy + 0.015, el2 = (a, b, z) => lift(ellipse(0, py, a, b, N(24, 8)), z);
        loft('pedestal', 'china', [el2(0.125, 0.115, 0), el2(0.127, 0.117, 0.02), el2(0.11, 0.1, 0.045), el2(0.085, 0.078, 0.09), el2(0.07, 0.066, 0.3), el2(0.074, 0.07, 0.5), el2(0.1, 0.088, zb - 0.01), el2(Math.min(0.118, bx * 0.6), 0.095, zb + 0.012)], kC, { crease: [1] });
      } else trap(0, cy, zb + 0.006);
      if (con) {
        // metal legs at the front, a towel rail round them, stays to the wall
        for (const e of [-1, 1]) {
          const q = e > 0 ? 1 : 0, lx = e * (W / 2 - 0.04), ly = yf + 0.045;
          lathe('leg.' + q, mM, [lx, ly, 0], [0, 0, 1], [[0, 0.022], [0.012, 0.022], [0.02, 0.0125], [0.4, 0.0125], [H - 0.052, 0.0125]], N(12, 4), kM);
          rod('rail.' + q, mM, [lx, ly, H - 0.18], [lx, yb, H - 0.18], 0.009, kM, { n: N(8, 4), as: { wall: true } });
        }
        rod('rail', mM, [-(W / 2 - 0.04), yf + 0.045, H - 0.18], [W / 2 - 0.04, yf + 0.045, H - 0.18], 0.009, kM, { n: N(8, 4) });
      }
      return { probes, wall: true, mount: s.kind === 'wall' ? 'wall' : 'floor', clearance: { front: 0.55, back: 0, side: 0.05 } };
    }

    // ---- a counter: the vanities' (a bowl set in it) and the vessel's (a bowl on it)
    const [, tm] = TOPS[s.top], kT = lin(s.colors.top), kB = lin(s.colors.cab), bm = s.finish === 'wood' ? 'oak' : 'gloss', tt = 0.032;
    if (s.kind === 'vessel') {
      const zs = H - 0.13, z0 = zs - 0.05, r = Math.min(0.2, D / 2 - 0.05), vy = yf + 0.03 + r, n = N(36, 8), bxv = W > 0.95 ? -W * 0.12 : 0;
      box('shelf', tm, x0, x1, yf, yb, z0, zs, N(0.004, 0), kT, { grain: [1, 0, 0], as: { wall: true } });
      // (steel legs under it and an open shelf low down)
      for (const [x, y, i] of T.corners(x0 + 0.03, x1 - 0.03, yf + 0.03, yb - 0.03)) box('lower.leg.' + i, 'powder', x - 0.0125, x + 0.0125, y - 0.0125, y + 0.0125, 0, z0, N(0.002, 0), lin(0x2a2c30));
      box('lower', bm, x0 + 0.018, x1 - 0.018, yf + 0.018, yb - 0.018, 0.2, 0.225, N(0.003, 0), kB, { grain: [1, 0, 0] });
      if (hi) for (let i = 0; i < 3; i++) box('lower.towel.' + i, 'fabric', x0 + 0.08, x0 + 0.4, yf + 0.08, yb - 0.08, 0.225 + i * 0.05, 0.274 + i * 0.05, 0.016, lin([0xf2efe8, 0x9ab0b8, 0xf2efe8][i]));
      const e = (f, z) => lift(ellipse(bxv, vy, r * f, r * f, n), z);
      loft('basin', 'china', [e(0.5, zs - 0.001), e(0.56, zs + 0.004), e(0.8, zs + 0.05), e(0.98, H - 0.008), e(1, H - 0.002), e(0.985, H), e(0.95, H - 0.004), e(0.9, H - 0.03), e(0.7, zs + 0.045), e(0.4, zs + 0.025), e(0.15, zs + 0.022)], kC, { crease: [1] });
      drain('', bxv, vy, zs + 0.021);
      // a tall tap beside the bowl, over its rim
      const fy = Math.min(yb - 0.035, vy + r + 0.025), hT = 0.16;
      lathe('faucet.body', mM, [bxv, fy, zs], [0, 0, 1], [[0, 0.026], [0.008, 0.024], [0.012, 0.017], [hT, 0.016]], N(14, 6), kM);
      faucet('faucet', s.tap === 'cross' ? 'low' : s.tap, bxv, fy, zs + hT - 0.002, fy - vy + 0.03, mM, kM);
      trap(bxv, vy, z0 + 0.004);
      return { probes, wall: true, surfaces: W > 0.95 ? [{ rect: [bxv + r + 0.06, yf + 0.03, x1 - 0.03, yb - 0.03], z: zs }] : [], mount: 'floor', clearance: { front: 0.55, back: 0, side: 0 } };
    }
    const zt = H - tt, cf = yf + 0.032, KICK = 0.09, nb = s.kind === 'double' ? 2 : 1;
    // the cabinet: its box open at the top (the bowl hangs in it), the kick, the feet of old ones
    box('cabinet.kick', bm, x0 + 0.02, x1 - 0.02, cf + 0.06, yb - 0.01, 0, KICK, 0, kB.map((v) => v * 0.5), SHARP);
    box('cabinet', bm, x0 + 0.01, x1 - 0.01, cf, yb - 0.004, KICK, zt - 0.17, N(0.003, 0), kB, { grain: [0, 0, 1], as: { wall: true } });
    for (const [q, a, b, c, d] of [['l', x0 + 0.01, x0 + 0.028, cf + 0.018, yb - 0.004], ['r', x1 - 0.028, x1 - 0.01, cf + 0.018, yb - 0.004], ['f', x0 + 0.01, x1 - 0.01, cf, cf + 0.018]]) box('cabinet.' + q, bm, a, b, c, d, zt - 0.17, zt, N(0.002, 0), kB, { grain: [0, 0, 1] });
    if (nb === 2) box('cabinet.m', bm, -0.009, 0.009, cf + 0.018, yb - 0.004, zt - 0.17, zt, 0, kB, SHARP);
    const kP = lin(s.colors.pull), fr = (name, a, b, c, d, drawer, hx) => {
      const t = 0.019, y = cf;
      box(name, bm, a, b, y - t, y, c, d, N(0.0025, 0), kB, { grain: drawer ? [1, 0, 0] : [0, 0, 1] });
      const f = 0.05;
      if (s.face === 'shaker' && hi && b - a > 0.17 && d - c > 0.13) for (const [q, a2, b2, c2, d2] of [['t', a + 0.003, b - 0.003, d - f, d - 0.003], ['b', a + 0.003, b - 0.003, c + 0.003, c + f], ['l', a + 0.003, a + f, c + f, d - f], ['r', b - f, b - 0.003, c + f, d - f]]) box(name + '.frame.' + q, bm, a2, b2, y - t - 0.006, y - t, c2, d2, 0.002, kB, { grain: q === 't' || q === 'b' ? [1, 0, 0] : [0, 0, 1] });
      const yy = y - t - (s.face === 'shaker' && !drawer && hi && b - a > 0.17 && d - c > 0.13 ? 0.006 : 0);
      if (!hi) return;
      if (s.face === 'slab') { const L = 0.06; if (drawer) barPull('pull.' + name, [(a + b) / 2 - L, yy - 0.028, (c + d) / 2], [(a + b) / 2 + L, yy - 0.028, (c + d) / 2], [0, 0.029, 0], 0.005, 0.004, kP); else barPull('pull.' + name, [hx, yy - 0.028, d - 0.19], [hx, yy - 0.028, d - 0.07], [0, 0.029, 0], 0.005, 0.004, kP); } else {
        lathe('pull.' + name, 'brass', drawer ? [(a + b) / 2, yy + 0.001, (c + d) / 2] : [hx, yy + 0.001, d - 0.1], [0, -1, 0], [[0, 0.007], [0.012, 0.006], [0.018, 0.015], [0.026, 0.013]], 14, kP);
      }
    };
    const g = 0.004, za = KICK + 0.008, zz = zt - 0.008, pair = (nm, a, b, c, d) => { const md = (a + b) / 2; if (b - a > 0.42) { fr(nm + '.0', a, md - g / 2, c, d, false, md - 0.03); fr(nm + '.1', md + g / 2, b, c, d, false, md + 0.03); } else fr(nm + '.0', a, b, c, d, false, b - 0.03); };
    const stack = (nm, a, b, c, d, k) => { for (let i = 0; i < k; i++) { const h = (d - c - g * (k - 1)) / k; fr(nm + '.' + i, a, b, c + i * (h + g), c + i * (h + g) + h, true); } };
    const L0 = x0 + 0.014, R0 = x1 - 0.014;
    if (s.kind === 'doors') { if (W > 0.95) { pair('door', L0, R0 - 0.34, za, zz); stack('drawer', R0 - 0.34 + g, R0, za, zz, 3); } else pair('door', L0, R0, za, zz); }
    else if (s.kind === 'drawers') { if (W > 0.95) { stack('drawer.a', L0, -g / 2, za, zz, 2); stack('drawer.b', g / 2, R0, za, zz, 2); } else stack('drawer', L0, R0, za, zz, 2); }
    else { pair('door.a', L0, -0.18 - g, za, zz); stack('drawer', -0.18, 0.18, za, zz, 4); pair('door.b', 0.18 + g, R0, za, zz); }
    // the top, a hole for each bowl: a piece round each, and the bowls dropped in, their lips on it
    for (let i = 0; i < nb; i++) {
      const a = nb === 2 && i ? 0 : x0, b = nb === 2 && !i ? 0 : x1, q = nb === 2 ? '.' + i : '', cx = nb === 2 ? (a + b) / 2 : W > 0.95 && s.kind === 'doors' ? x0 + (W - 0.34) / 2 : 0, cy = (yf + yb) / 2 - 0.025, bx = Math.min(0.215, (b - a) / 2 - 0.06), by = Math.min(0.165, D / 2 - 0.09), n = N(40, 8);
      const cs = [[b, yb], [a, yb], [a, yf], [b, yf]].map(([x, y]) => Math.atan2(y - cy, x - cx)), ang = [...Array.from({ length: n }, (_, j) => (j / n) * Math.PI * 2 - Math.PI), ...cs].sort((p, z) => p - z).filter((v, j, A) => cs.includes(v) || !cs.some((c) => Math.abs(c - v) < 0.05));
      const O = (e, z) => rayRect(cx, cy, a ? a + e : a, b ? b - e : b, yf + e, yb - e, ang).map((p) => [p[0], p[1], z]), E2 = (f, z) => ang.map((t) => [cx + Math.cos(t) * bx * f, cy + Math.sin(t) * by * f, z]);
      loft('top' + q, tm, [E2(0.97, zt), O(0, zt), O(0, H - 0.004), O(0.004, H), E2(0.97, H)], kT, { loop: true, crease: [0, 1, 4], as: { wall: true } });
      const el = (f, z) => lift(ellipse(cx, cy, bx * f, by * f, n), z);
      loft('basin' + q, 'china', [el(0.3, H - 0.142), el(0.62, H - 0.135), el(0.86, H - 0.085), el(0.95, H - 0.03), el(0.955, H + 0.001), el(1.07, H + 0.001), el(1.075, H + 0.005), el(1.03, H + 0.009), el(0.95, H + 0.004), el(0.91, H - 0.03), el(0.81, H - 0.08), el(0.55, H - 0.122), el(0.2, H - 0.128)], kC);
      drain(q, cx, cy, H - 0.129);
      faucet('faucet' + q, s.tap, cx, yb - 0.05, H - 0.001, Math.min(reach, yb - 0.05 - cy - 0.02), mM, kM);
    }
    box('top.splash', tm, x0, x1, yb - 0.018, yb, H, H + 0.09, N(0.003, 0), kT, WALL);
    return { probes, wall: true, surfaces: [], mount: 'floor', clearance: { front: 0.55, back: 0, side: 0 } };
  }

  // ---- the rest of the bath ---------------------------------------------------------------------------------------
  // [w, d, h] ranges; wall: hung (h is its top off the floor); on: stands on a top; flat: a mat
  const BG = {
    medicine: { w: [0.4, 0.6], d: [0.11, 0.14], h: [1.75, 1.95], wall: 1 }, medlights: { w: [0.6, 0.8], d: [0.12, 0.15], h: [1.75, 1.95], wall: 1 },
    overtoilet: { w: [0.6, 0.7], d: [0.22, 0.26], h: [1.6, 1.8] }, tallcab: { w: [0.35, 0.5], d: [0.3, 0.38], h: [1.6, 1.9] }, wallcab: { w: [0.5, 0.65], d: [0.18, 0.22], h: [1.95, 2.1], wall: 1 },
    ladder: { w: [0.45, 0.6], d: [0.36, 0.44], h: [1.6, 1.85] }, baskets: { w: [0.36, 0.44], d: [0.28, 0.34], h: [0.75, 0.95] },
    towelbar: { w: [0.5, 0.7], d: [0.09, 0.12], h: [1.2, 1.35], wall: 1 }, towelring: { w: [0.2, 0.26], d: [0.08, 0.1], h: [1.25, 1.4], wall: 1 }, towelhooks: { w: [0.45, 0.7], d: [0.09, 0.12], h: [1.65, 1.75], wall: 1 }, towelrack: { w: [0.45, 0.55], d: [0.3, 0.36], h: [1.6, 1.8] }, towels: { w: [0.3, 0.36], d: [0.22, 0.26], h: [0.12, 0.25], on: 1 },
    matplain: { w: [0.75, 0.9], d: [0.5, 0.58], h: [0.018, 0.022], flat: 1 }, matround: { w: [0.7, 0.9], d: (s) => [s.w, s.w], h: [0.018, 0.022], flat: 1 }, matslat: { w: [0.6, 0.8], d: [0.4, 0.5], h: [0.03, 0.036], flat: 1 }, matcontour: { w: [0.52, 0.6], d: [0.5, 0.56], h: [0.018, 0.022], flat: 1 },
    paper: { w: [0.15, 0.18], d: [0.1, 0.13], h: [0.66, 0.74], wall: 1 }, paperstand: { w: [0.17, 0.2], d: [0.17, 0.2], h: [0.6, 0.72] }, cup: { w: [0.24, 0.3], d: [0.09, 0.11], h: [0.19, 0.22], on: 1 }, tissue: { w: [0.12, 0.13], d: [0.12, 0.13], h: [0.17, 0.19], on: 1 }, bottles: { w: [0.26, 0.34], d: [0.08, 0.1], h: [0.2, 0.24], on: 1 },
    brush: { w: [0.28, 0.34], d: [0.13, 0.15], h: [0.48, 0.56] }, basket: { w: [0.22, 0.26], d: (s) => [s.w, s.w], h: [0.26, 0.32] }, scale: { w: [0.28, 0.32], d: [0.28, 0.32], h: [0.05, 0.06], flat: 1 },
    wicker: { w: [0.42, 0.52], d: [0.3, 0.36], h: [0.55, 0.66] }, clothbin: { w: [0.4, 0.5], d: [0.36, 0.42], h: [0.6, 0.7] }, plasticbin: { w: [0.5, 0.6], d: [0.36, 0.42], h: [0.28, 0.36] },
  };
  const WOODY = ['medicine', 'medlights', 'overtoilet', 'tallcab', 'wallcab', 'ladder', 'towelhooks', 'towelrack', 'matslat'], METALLY = ['medlights', 'overtoilet', 'towelbar', 'towelring', 'towelhooks', 'towelrack', 'paper', 'paperstand', 'basket', 'medicine'], CLOTHS = ['towelbar', 'towelring', 'towelhooks', 'towelrack', 'towels', 'matplain', 'matround', 'ladder'];
  F.family({
    id: 'bathgoods', name: 'Home bath goods', kind: 'decor', spare: true,
    budget: (s) => ({ l0: s.kind === 'medicine' || s.kind === 'tallcab' ? 9000 : 6000, l1: 500 }),
    slots: { kind: Object.keys(BG), finish: ['painted', 'wood'], metal: Object.keys(METAL), weave: ['plain', 'bands', 'hem'] },
    dims: { w: (s) => BG[s.kind].w, d: (s) => (typeof BG[s.kind].d === 'function' ? BG[s.kind].d(s) : BG[s.kind].d), h: (s) => BG[s.kind].h },
    rules(s) {
      const out = [];
      if (only(s, 'finish', WOODY, 'painted')) out.push('no wood in it (painted as a placeholder)');
      if (only(s, 'metal', METALLY, 'chrome')) out.push('no metal in it (chrome as a placeholder)');
      if (only(s, 'weave', CLOTHS, 'plain')) out.push('no towel or mat in it (plain as a placeholder)');
      return out;
    },
    bad: [{ kind: 'wicker', metal: 'black' }],
    styles: {
      colonial: { kind: ['medicine', 'wallcab', 'tallcab', 'baskets', 'towelbar', 'towelring', 'towels', 'matplain', 'paper', 'cup', 'tissue', 'brush', 'basket', 'wicker', 'bottles'], metal: ['brass', 'nickel', 'chrome'], weave: ['plain', 'hem'] },
      farmhouse: { kind: ['medicine', 'wallcab', 'overtoilet', 'tallcab', 'ladder', 'baskets', 'towelbar', 'towelhooks', 'towelrack', 'towels', 'matplain', 'matround', 'paper', 'paperstand', 'cup', 'brush', 'basket', 'wicker', 'bottles'], metal: ['black', 'nickel'] },
      midcentury: { kind: ['medicine', 'tallcab', 'towelbar', 'towelring', 'towels', 'matround', 'matslat', 'paper', 'cup', 'tissue', 'brush', 'basket', 'scale', 'clothbin', 'bottles'], metal: ['chrome'], finish: ['wood', 'painted'] },
      modern: { kind: ['tallcab', 'ladder', 'towelbar', 'towelhooks', 'towelrack', 'towels', 'matplain', 'matslat', 'paper', 'paperstand', 'cup', 'brush', 'basket', 'scale', 'clothbin', 'bottles'], metal: ['black', 'chrome', 'nickel'], weave: ['plain'] },
      dated: { kind: ['medicine', 'medlights', 'overtoilet', 'wallcab', 'towelbar', 'towelring', 'towels', 'matplain', 'matcontour', 'paper', 'cup', 'tissue', 'brush', 'basket', 'scale', 'wicker', 'plasticbin', 'bottles'], metal: ['chrome', 'brass'], weave: ['bands', 'plain', 'hem'] },
    },
    palette(s, r) { const [a, b] = cloth2(r); return { wood: s.finish === 'wood' ? F.STAIN[pick(['walnut', 'honey', 'whiteoak', 'natural'], r)] : pick([0xf0eee8, 0xf0eee8, 0xb8c4c4, 0x8a9a8c, 0x2f3e52], r), metal: METAL[s.metal][0], cloth: a, cloth2: b, ware: pick([0xf4f2ec, 0xb8c8c4, 0x3a4450, 0xd8b8a8, 0x8a9a7a], r), seed: Math.floor(r() * 1e9) }; },
    details: (s) => ({
      medicine: ['box', 'door', 'glass', 'knob'], medlights: ['box', 'door', 'glass', 'light', 'bulb'], overtoilet: ['leg', 'shelf', 'goods'], tallcab: ['box', 'door', 'knob'], wallcab: ['box', 'door', 'knob', 'rail'], ladder: ['side', 'shelf', 'goods'], baskets: ['basket', 'towel'],
      towelbar: ['bar', 'post', 'towel'], towelring: ['ring', 'post', 'towel'], towelhooks: ['board', 'hook', 'towel'], towelrack: ['side', 'rung', 'towel'], towels: ['towel'], matplain: ['mat'], matround: ['mat'], matslat: ['slat', 'runner'], matcontour: ['mat'],
      paper: ['plate', 'roll', 'bar'], paperstand: ['base', 'post', 'roll'], cup: ['cup', 'brush', 'soap'], tissue: ['box', 'tissue'], bottles: ['bottle'], brush: ['plunger', 'plunger.stick', 'holder', 'handle'], basket: ['bin'], scale: ['deck', 'dial', 'foot'],
      wicker: ['bin', 'lid', 'band'], clothbin: ['frame', 'bag'], plasticbin: ['bin', 'wash'],
    })[s.kind],
    build: (s, lod, m) => buildGoods(s, lod, m),
  });

  function buildGoods(s, lod, m) {
    const hi = lod === 0, T = F.homeTools(m, hi), { box, lathe, rod, corners, loft, lift, rrect, ellipse, sheet, prism, N } = T, B = BG[s.kind], rnd = F.rng(s.colors.seed | 0);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2, kM = lin(s.colors.metal), mM = METAL[s.metal][1], kW = lin(s.colors.wood), wm = s.finish === 'wood' ? 'oak' : 'gloss';
    const kA = lin(s.colors.cloth), kB = lin(s.colors.cloth2), kV = lin(s.colors.ware), UPG = { grain: [0, 0, 1] }, ALG = { grain: [1, 0, 0] }, kGlass = lin(0xe8ecee), kWick = lin(0xb08a52), kWhite = lin(0xf4f2ec);
    const meta = { probes: [{ name: 'height', size: 'h', value: H, range: B.h }], mount: B.wall ? 'wall' : B.on ? 'surface' : 'floor', clearance: { front: B.flat || B.on ? 0 : B.wall ? 0.3 : 0.4, back: 0, side: 0 } };
    if (B.wall) meta.wall = true;
    // a towel over a bar along x at (y, z), its front and back falls fl, bl; from a to b
    const hang = (name, a, b, y, z, r, fl, bl, k = 0) => {
      const p = [], q = N(6, 2), t = 0.007, R = r + t / 2 + 0.0004; // (counter-clockwise in y, z: up the front, over, down the back)
      const nf = N(6, 1), nb2 = N(4, 1);
      for (let i = 0; i < nf; i++) p.push([y - R - 0.004 * Math.sin((i / nf) * 3), z - fl + (fl * i) / nf]);
      for (let i = 0; i <= q; i++) { const an = Math.PI - (i / q) * Math.PI; p.push([y + R * Math.cos(an), z + R * Math.sin(an)]); }
      for (let i = 1; i <= nb2; i++) p.push([y + R, z - (bl * i) / nb2]);
      sheet(name, 'fabric', 'x', p, a, b, N(6, 1), t, (i) => (hi && ((s.weave === 'bands' && i % 2) || (s.weave === 'hem' && (i === 1 || i === p.length - 3))) ? kB : k ? kB : kA));
    };
    // (folded cloth: its fold to the front, round; its edges softer behind)
    const fold = (name, a, b, c, d, z0, z1, k) => { if (!hi) return box(name, 'fabric', a, b, c, d, z0, z1, 0, k); const h = z1 - z0, R = h * 0.46, r2 = h * 0.25, arc = (y, z, q, a0) => Array.from({ length: q === R ? 5 : 3 }, (_, i) => { const t = a0 + (i / (q === R ? 4 : 2)) * Math.PI / 2; return [y + q * Math.cos(t), z + q * Math.sin(t)]; }); return prism(name, 'fabric', [...arc(c + R, z0 + R, R, Math.PI), ...arc(d - r2, z0 + r2, r2, Math.PI * 1.5), ...arc(d - r2, z1 - r2, r2, 0), ...arc(c + R, z1 - R, R, Math.PI / 2)], a, b, Math.min(0.006, h * 0.15), k, { axis: 'x', step: 1 }); };
    const bottle = (name, x, y, z, h, r, k) => lathe(name, 'plastic', [x, y, z], [0, 0, 1], [[0, r * 0.94], [0.006, r], [h * 0.72, r], [h * 0.82, r * 0.42], [h * 0.98, r * 0.42], [h, r * 0.36]], N(16, 5), k);
    // small things on a shelf over x a..b
    const shelfThings = (name, a, b, y, z, room) => {
      let x = a + 0.05, i = 0;
      while (x < b - 0.05 && i < 8) {
        const t = rnd();
        if (t < 0.42) { bottle(`${name}.${i}`, x, y, z, Math.min(room, 0.12 + rnd() * 0.08), 0.022 + rnd() * 0.008, lin(pick([0xf4f2ec, 0x6a8290, 0xc89a5a, 0xb8c4ae, 0x3a4450], rnd))); x += 0.07; }
        else if (t < 0.75 && b - x > 0.24) { const w = 0.2; for (let j = 0; j < 2; j++) fold(`${name}.${i}.${j}`, x - 0.03, x - 0.03 + w, y - 0.08, y + 0.08, z + j * 0.045, z + 0.0445 + j * 0.045, j % 2 ? kB : kA); x += w + 0.05; }
        else if (t > 0.88 && b - x > 0.17) { box(`${name}.${i}`, 'rattan', x - 0.02, x + 0.1, y - 0.055, y + 0.055, z, z + 0.09, 0.006, kWick); x += 0.17; }
        else { lathe(`${name}.${i}`, 'china', [x + 0.01, y, z], [0, 0, 1], [[0, 0.03], [0.05, 0.036], [0.08, 0.034]], N(16, 6), kV); x += 0.1; }
        i++;
      }
    };
    // (up: its knob at the top, for a door near the floor; slats: a louvered one)
    const cabDoor = (name, a, b, y, c, d, hx, glass, o = {}) => {
      const t = 0.018, f = o.f || 0.045;
      if (glass) {
        for (const [q, a2, b2, c2, d2] of [['t', a, b, d - f, d], ['b', a, b, c, c + f], ['l', a, a + f, c + f, d - f], ['r', b - f, b, c + f, d - f]]) box(name + '.' + q, wm, a2, b2, y - t, y, c2, d2, N(0.003, 0), kW, q === 't' || q === 'b' ? ALG : UPG);
        box('glass', 'mirror', a + f - 0.002, b - f + 0.002, y - t + 0.005, y - 0.002, c + f - 0.002, d - f + 0.002, 0, kGlass, SHARP);
        if (hi) F.rim((p, q, r, u) => box('glass.bead', s.metal === 'chrome' ? 'chrome' : mM, p, q, y - t + 0.0012, y - t + 0.0055, r, u, 0, kM, SHARP), a + f - 0.0005, b - f + 0.0005, c + f - 0.0005, d - f + 0.0005, 0.005);
      } else {
        if (hi && o.slats) for (let n = Math.floor((d - c - 2 * f) / 0.028), i = 0; i < n; i++) { const z = c + f + ((d - c - 2 * f) * (i + 0.5)) / n; box(name + '.slat', wm, a + f - 0.001, b - f + 0.001, y - t - 0.0042, y - t + 0.0005, z - 0.009, z + 0.009, 0, kW, { grain: [1, 0, 0], as: { sharp: true } }); }
        box(name, wm, a, b, y - t, y, c, d, N(0.003, 0), kW, UPG);
        if (hi) for (const [q, a2, b2, c2, d2] of [['t', a + 0.002, b - 0.002, d - f, d - 0.002], ['b', a + 0.002, b - 0.002, c + 0.002, c + f], ['l', a + 0.002, a + f, c + f, d - f], ['r', b - f, b - 0.002, c + f, d - f]]) box(name + '.' + q, wm, a2, b2, y - t - 0.006, y - t, c2, d2, 0.002, kW, q === 't' || q === 'b' ? ALG : UPG);
      }
      if (hi && !B.sw) for (const z of [c + (d - c) * 0.16, d - (d - c) * 0.16]) { const x = Math.abs(hx - a) < Math.abs(hx - b) ? b - 0.004 : a + 0.004; rod('hinge.' + name, s.metal === 'chrome' ? 'chrome' : mM, [x, y - t, z - 0.022], [x, y - t, z + 0.022], 0.0052, kM, { n: 8 }); }
      lathe('knob.' + name, s.metal === 'chrome' ? 'chrome' : mM, [hx, y - t - (glass || !hi ? 0 : 0.006) + 0.001, (c + d) / 2 - (d - c > 1 ? 0 : (d - c) * (o.up ? -0.34 : 0.3))], [0, -1, 0], [[0, 0.006], [0.012, 0.005], [0.018, 0.013], [0.025, 0.011]], N(12, 4), kM);
    };

    switch (s.kind) {
      case 'medicine': case 'medlights': {
        const z0 = H - (s.kind === 'medicine' ? 0.62 : 0.56), lw = s.kind === 'medlights' ? 0.085 : 0, a = x0 + lw, b = x1 - lw;
        // (three ways: one mirror; a pair of them under a molded top; one over a shelf for the cup and the bottles)
        const way = lw ? 0 : (s.colors.seed >>> 0) % 3, zc = way === 2 ? z0 + 0.15 : z0, zh = way === 1 ? H - 0.034 : H, e = way === 1 ? 0.007 : 0, yc = yf + 0.018 + e;
        box('box', wm, a + e, b - e, yc, yb, zc, zh, N(0.003, 0), kW, { as: { wall: true } });
        if (way === 1) { cabDoor('door', a + 0.009, -0.001, yc, zc + 0.002, zh - 0.003, -0.018, true, { f: 0.034 }); cabDoor('door.1', 0.001, b - 0.009, yc, zc + 0.002, zh - 0.003, 0.018, true, { f: 0.034 }); box('box.top', wm, a, b, yf + 0.004, yb, H - 0.0345, H - 0.014, N(0.005, 0), kW, { grain: [1, 0, 0], as: { wall: true } }); box('box.top', wm, a + 0.004, b - 0.004, yf + 0.008, yb - 0.001, H - 0.0145, H, N(0.004, 0), kW, { grain: [1, 0, 0], as: { wall: true } }); }
        else cabDoor('door', a + 0.002, b - 0.002, yc, zc + 0.002, H - 0.002, b - 0.022, true);
        if (way === 2) {
          for (const g of [0, 1]) box('shelf.end.' + g, wm, g ? b - 0.017 : a + 0.001, g ? b - 0.001 : a + 0.017, yf + 0.022, yb - 0.001, z0, zc + 0.0005, N(0.003, 0), kW, { grain: [0, 0, 1], as: { wall: true } });
          box('shelf', wm, a + 0.0165, b - 0.0165, yf + 0.024, yb - 0.001, z0 + 0.012, z0 + 0.026, N(0.002, 0), kW, { grain: [1, 0, 0], as: { wall: true } }); rod('shelf.rail', s.metal === 'chrome' ? 'chrome' : mM, [a + 0.016, yf + 0.032, z0 + 0.06], [b - 0.016, yf + 0.032, z0 + 0.06], 0.004, kM, { n: N(8, 4) });
          if (hi) { const y = yf + 0.071, z = z0 + 0.0255, L = b - a; bottle('goods.0', a + L * 0.17, y, z, 0.105, 0.024, lin(pick([0x6a8290, 0xc89a5a, 0x8aa890], rnd))); bottle('goods.1', a + L * 0.32, y, z, 0.08, 0.02, lin(pick([0xf4f2ec, 0x3a4450, 0xd8a0a0], rnd))); lathe('goods.2', 'china', [a + L * 0.56, y, z], [0, 0, 1], [[0, 0.024], [0.004, 0.027], [0.074, 0.03], [0.074, 0.026], [0.012, 0.022]], 18, kV, { as: { solid: false } }); for (const [i, k] of [[-1, 0x3a8ac0], [1, 0xd85a6a]]) rod('goods.2.brush', 'plastic', [a + L * 0.56 + i * 0.008, y, z + 0.006], [a + L * 0.56 + i * 0.02, y - 0.004, z + 0.112], 0.0035, lin(k), { n: 6 }); lathe('goods.3', 'china', [a + L * 0.8, y, z], [0, 0, 1], [[0, 0.026], [0.03, 0.033], [0.034, 0.034], [0.04, 0.03], [0.046, 0.008], [0.054, 0.009], [0.058, 0.004]], 18, kWhite); }
        }
        if (lw) for (const e of [-1, 1]) {
          const q = e > 0 ? 1 : 0, cx = e * (W / 2 - lw / 2);
          box('light.' + q, mM, cx - lw / 2 + 0.004, cx + lw / 2 - 0.0005, yb - 0.03, yb, z0 + 0.03, H - 0.03, N(0.004, 0), kM, WALL);
          for (let i = 0; i < 3; i++) { const z = z0 + 0.1 + (i * (H - z0 - 0.2)) / 2; if (hi) lathe(`light.${q}.cup.${i}`, mM, [cx, yb - 0.03, z], [0, -1, 0], [[0, 0.024], [0.012, 0.02]], 14, kM); lathe(`bulb.${q}.${i}`, 'bulb', [cx, yb - N(0.04, 0.03), z], [0, -1, 0], [[0, 0.013], [0.012, 0.022], [0.03, 0.031], [0.048, 0.026], [0.06, 0.008]], N(16, 5), lin(0xfff2dc)); }
        }
        break;
      }
      case 'overtoilet': {
        // four legs round the toilet, three shelves over it
        const metal = s.finish === 'painted' && s.metal !== 'chrome', lm = metal ? mM : wm, kL = metal ? kM : kW, zs = [H - 0.72, H - 0.4, H - 0.06];
        for (const [x, y, i] of corners(x0 + 0.014, x1 - 0.014, yf + 0.014, yb - 0.014)) box('leg.' + i, lm, x - 0.012, x + 0.012, y - 0.012, y + 0.012, 0, H, N(0.003, 0), kL, UPG);
        zs.forEach((z, j) => { box('shelf.' + j, wm, x0 + 0.004, x1 - 0.004, yf + 0.004, yb - 0.004, z, z + 0.016, N(0.002, 0), kW, ALG); if (hi && j < 2) { rod('shelf.rail.' + j, lm, [x0 + 0.02, yb - 0.014, z + 0.075], [x1 - 0.02, yb - 0.014, z + 0.075], 0.005, kL, { n: 8 }); shelfThings('goods.' + j, x0 + 0.04, x1 - 0.04, 0, z + 0.016, 0.24); } });
        rod('leg.stay', lm, [x0 + 0.02, yb - 0.014, 0.12], [x1 - 0.02, yb - 0.014, 0.12], 0.007, kL, { n: N(8, 4) });
        break;
      }
      case 'tallcab': case 'wallcab': {
        const wc = s.kind === 'wallcab', z0 = wc ? H - 0.62 : 0, zk = wc ? z0 + 0.09 : 0.08, cf = yf + 0.026;
        if (!wc) box('box.kick', wm, x0 + 0.01, x1 - 0.01, cf + 0.03, yb - 0.004, 0, zk, 0, kW.map((v) => v * 0.6), SHARP);
        // (three ways for the tall one: an open shelf of towels in its middle; a drawer over a louvered door; a mirror in its upper door)
        const way = wc ? 3 : (s.colors.seed >>> 0) % 3, zn = H * 0.5, zo = zn + 0.27, UW = { grain: [0, 0, 1], as: { wall: true } }, ba = x0 + 0.004, bb = x1 - 0.004;
        if (way === 0 && hi) { box('box', wm, ba, bb, cf, yb, zk, zn, 0.003, kW, UW); box('box.1', wm, ba, bb, cf, yb, zo, H - 0.018, 0.003, kW, UW); for (const [i, p, q] of [[0, ba, ba + 0.018], [1, bb - 0.018, bb]]) box('box.side.' + i, wm, p, q, cf + 0.0005, yb, zn - 0.0005, zo + 0.0005, 0, kW, UW); box('box.back', wm, ba + 0.0175, bb - 0.0175, yb - 0.012, yb - 0.001, zn - 0.0005, zo + 0.0005, 0, kW.map((v) => v * 0.8), UW); }
        else box('box', wm, ba, bb, cf, yb, zk, H - 0.018, N(0.003, 0), kW, UW);
        box('box.top', wm, x0, x1, yf + 0.004, yb, H - 0.018, H, N(0.004, 0), kW, { grain: [1, 0, 0], as: { wall: true } });
        const a = x0 + 0.007, b = x1 - 0.007, zt = H - 0.021;
        if (wc) { cabDoor('door.0', a, -0.0015, cf, zk + 0.003, zt, -0.022); cabDoor('door.1', 0.0015, b, cf, zk + 0.003, zt, 0.022); for (const e of [-1, 1]) box('box.ear.' + (e > 0 ? 1 : 0), wm, e > 0 ? x1 - 0.024 : x0 + 0.004, e > 0 ? x1 - 0.004 : x0 + 0.024, cf + 0.02, yb, z0, zk, N(0.004, 0), kW, { grain: [0, 0, 1], as: { wall: true } }); rod('rail', wm, [x0 + 0.02, yf + 0.09, z0 + 0.03], [x1 - 0.02, yf + 0.09, z0 + 0.03], 0.009, kW, { n: N(10, 4) }); }
        else if (way === 0) {
          cabDoor('door.0', a, b, cf, zk + 0.003, zn - 0.003, b - 0.022, false, { up: true }); cabDoor('door.1', a, b, cf, zo + 0.003, zt, b - 0.022);
          if (!hi) box('box.shelf', 'fabric', a + 0.02, b - 0.02, cf - 0.004, cf + 0.001, zn + 0.004, zn + 0.17, 0, kA, SHARP);
          else { const l = W * 0.52, h = 0.042; for (let i = 0; i < 4; i++) fold('goods.towel.' + i, a + 0.02 + (i % 2) * 0.004, a + 0.02 + l - (i % 3) * 0.004, cf + 0.03, Math.min(yb - 0.02, cf + 0.25), zn + i * h, zn + (i + 1) * h - 0.0005, i % 2 ? kB : kA); const x = a + 0.02 + l + (b - 0.02 - a - 0.02 - l) / 2; bottle('goods.bottle', x, cf + 0.07, zn - 0.0004, 0.17, 0.027, lin(pick([0x6a8290, 0xc89a5a, 0xb8c4ae], rnd))); bottle('goods.bottle.1', x, cf + 0.15, zn - 0.0004, 0.13, 0.026, kWhite); }
        } else {
          const zm = H * 0.52, dr = way === 1 ? 0.17 : 0; cabDoor('door.0', a, b, cf, zk + 0.003, zm - dr - 0.002, b - 0.022, false, { up: true, slats: way === 1 }); cabDoor('door.1', a, b, cf, zm + 0.002, zt, b - 0.022, way === 2);
          if (dr) { const c = zm - dr + 0.002, d = zm - 0.002; box('drawer', wm, a, b, cf - 0.018, cf, c, d, N(0.003, 0), kW, ALG); if (hi) F.rim((p, q, r, u) => box('drawer', wm, p, q, cf - 0.0235, cf - 0.0175, r, u, 0.0015, kW, ALG), a + 0.002, b - 0.002, c + 0.002, d - 0.002, 0.028); lathe('knob.drawer', s.metal === 'chrome' ? 'chrome' : mM, [(a + b) / 2, cf - 0.0172, (c + d) / 2], [0, -1, 0], [[0, 0.006], [0.012, 0.005], [0.018, 0.013], [0.025, 0.011]], N(12, 4), kM); }
        }
        break;
      }
      case 'ladder': {
        // a leaning shelf: two rails back to the wall, shelves deeper toward the floor
        const top = [yb - 0.02, H], bot = [yf + 0.02, 0], yAt = (z) => bot[0] + ((top[0] - bot[0]) * z) / H, n = 4;
        for (const e of [-1, 1]) { const xc = e * (W / 2 - 0.012); const v = [0, top[0] - bot[0], H], lz = 0.018 * v[1] / Math.hypot(v[1], H); m.as('side.' + (e > 0 ? 1 : 0), wm, () => K.wood(m, v, () => K.sweepPath(m, (hi ? [0, 0.25, 0.5, 0.75, 1] : [0, 1]).map((f) => [xc, bot[0] + v[1] * f, lz + (H - 2 * lz) * f]), hi ? [[-0.011, -0.015], [-0.008, -0.018], [0.008, -0.018], [0.011, -0.015], [0.011, 0.015], [0.008, 0.018], [-0.008, 0.018], [-0.011, 0.015]] : [[-0.011, -0.018], [0.011, -0.018], [0.011, 0.018], [-0.011, 0.018]], kW, [1, 0, 0])), { joint: true, wall: true }); }
        for (let i = 0; i < n; i++) { const z = 0.3 + (i * (H - 0.5)) / (n - 1), ya = yAt(z) - 0.02; box('shelf.' + i, wm, x0 + 0.022, x1 - 0.022, ya, yb - 0.004, z, z + 0.018, N(0.003, 0), kW, ALG); if (hi) shelfThings('goods.' + i, x0 + 0.05, x1 - 0.05, Math.max(ya + 0.085, (ya + yb) / 2) > yb - 0.09 ? yb - 0.09 : Math.max(ya + 0.085, (ya + yb) / 2), z + 0.018, 0.2); }
        meta.wall = true;
        break;
      }
      case 'baskets': {
        const n = 3, h = (H - 0.1) / n;
        for (let i = 0; i < n; i++) { const z = i * h, R = (e, zz, r) => lift(rrect(x0 + e, x1 - e, yf + e, yb - e, r, { nc: N(4, 1), sx: N(3, 1), sy: N(2, 1) }), zz); loft('basket.' + i, 'rattan', [R(0.012, z, 0.04), R(0.01, z + 0.02, 0.04), R(0.004, z + h - 0.03, 0.045), R(0, z + h - 0.02, 0.045), R(0, z + h - 0.006, 0.045), R(0.006, z + h, 0.045), R(0.018, z + h, 0.04), R(0.024, z + h - 0.01, 0.04), R(0.03, z + 0.03, 0.035), R(0.05, z + 0.02, 0.03)], kWick, { lo: [0, 4, 6, 9] }); }
        const zt = (n - 1) * h + 0.02;
        for (let j = 0; j < 3; j++) fold('towel.' + j, x0 + 0.055, x1 - 0.055, yf + 0.055, yb - 0.055, zt + j * (h + 0.06) / 3, zt + (j + 1) * (h + 0.06) / 3 - 0.0005, j % 2 ? kB : kA);
        break;
      }
      case 'towelbar': {
        const y = yb - D + 0.02, z = H - 0.03;
        rod('bar', mM, [x0 + 0.012, y, z], [x1 - 0.012, y, z], 0.009, kM, { n: N(12, 4) });
        for (const e of [-1, 1]) { const x = e * (W / 2 - 0.022), q = e > 0 ? 1 : 0; lathe('post.' + q, mM, [x, yb, z], [0, -1, 0], [[0, 0.026], [0.008, 0.025], [0.014, 0.012], [D - 0.012, 0.012]], N(16, 5), kM, { as: { wall: true } }); if (hi) lathe('post.ball.' + q, mM, [x + e * 0.004, y, z], [e, 0, 0], [[0, 0.012], [0.008, 0.015], [0.016, 0.009]], 14, kM); }
        const two = W > 0.6, a = x0 + 0.05;
        hang('towel.0', a, two ? 0.0 : x1 - 0.05, y, z, 0.009, 0.5, 0.42);
        if (two) hang('towel.1', 0.025, x1 - 0.05, y, z, 0.009, 0.32, 0.28, 1);
        break;
      }
      case 'towelring': {
        const y = yb - D + 0.025, r = W / 2 - 0.012, zc = H - 0.03 - r;
        lathe('post', mM, [0, yb, H - 0.028], [0, -1, 0], [[0, 0.028], [0.008, 0.027], [0.014, 0.012], [D - 0.02, 0.013]], N(16, 5), kM, { as: { wall: true } });
        m.as('ring', mM, () => K.torus(m, [0, y, zc], [0, 1, 0], r, 0.0055, N(36, 8), N(8, 4), kM), { joint: true });
        hang('towel', -r * 0.62, r * 0.62, y, zc - r + 0.001, 0.0055, 0.38, 0.33);
        break;
      }
      case 'towelhooks': {
        const z = H - 0.05, n = W > 0.58 ? 4 : 3;
        box('board', wm, x0, x1, yb - 0.02, yb, H - 0.1, H, N(0.004, 0), kW, { grain: [1, 0, 0], as: { wall: true } });
        for (let i = 0; i < n; i++) {
          const x = x0 + (W * (i + 0.5)) / n;
          lathe('hook.' + i, mM, [x, yb - 0.02, z], [0, -0.96, 0.28], [[0, 0.009], [0.045, 0.007], [0.05, 0.011], [0.06, 0.009]], N(10, 4), kM);
          if (i % 2 === 0) {
            // (gathered on its hook, spreading as it falls)
            const w0 = 0.05, w1 = Math.min(0.17, W / n * 1.05), yy = yb - 0.048;
            if (hi) sheet('towel.' + i, 'fabric', 'z', (v) => { const f = Math.pow(1 - v, 0.55), w = w0 + (w1 - w0) * f, c = 18; return Array.from({ length: c + 1 }, (_, j) => { const u = j / c; return [x + (u - 0.5) * w, yy + Math.sin(u * Math.PI * 5) * (0.016 - 0.006 * f)]; }); }, z - 0.86, z + 0.008, 10, 0.007, (a, j) => ((s.weave === 'bands' && j % 2) || (s.weave === 'hem' && j === 1) ? kB : i ? kB : kA));
            else sheet('towel.' + i, 'fabric', 'z', [[x - w1 / 2, yy], [x + w1 / 2, yy]], z - 0.86, z + 0.008, 1, 0.03, i ? kB : kA);
          }
        }
        break;
      }
      case 'towelrack': {
        const metal = s.finish === 'painted', sm = metal ? mM : wm, kS = metal ? kM : kW, dy = D - 0.04;
        const yAt = (z) => yf + 0.02 + (dy * z) / H;
        for (const e of [-1, 1]) rod('side.' + (e > 0 ? 1 : 0), sm, [e * (W / 2 - 0.014), yAt(0), 0], [e * (W / 2 - 0.014), yb - 0.013, H], 0.013, kS, { n: N(12, 4), as: { wall: true } });
        for (let i = 0; i < 5; i++) { const z = 0.32 + (i * (H - 0.45)) / 4, y = yAt(z); rod('rung.' + i, sm, [x0 + 0.012, y, z], [x1 - 0.012, y, z], 0.009, kS, { n: N(10, 4) }); if (i === 4 || i === 2) hang('towel.' + i, x0 + 0.05, x1 - (i === 4 ? 0.05 : 0.12), y, z, 0.009, i === 4 ? 0.42 : 0.3, 0.24, i === 4 ? 0 : 1); }
        meta.wall = true;
        break;
      }
      case 'towels': { const n = Math.max(2, Math.round(H / 0.055)); for (let i = 0; i < n; i++) { const z = (H * i) / n, o = (rnd() - 0.5) * 0.01; fold('towel.' + i, x0 + 0.006 + o, x1 - 0.006 + o, yf, yb, z, (H * (i + 1)) / n - 0.0004, i % 2 ? kB : kA); } break; }
      case 'matplain': case 'matround': {
        const round = s.kind === 'matround', o = (e) => (round ? ellipse(0, 0, W / 2 - e, D / 2 - e, N(40, 12)) : rrect(x0 + e, x1 - e, yf + e, yb - e, 0.03, { nc: N(4, 1), sx: 1, sy: 1 }));
        prism('mat', 'felt', o(0), 0, H * 0.8, H * 0.35, kA);
        if (hi && s.weave !== 'plain') for (const [e, k] of s.weave === 'bands' ? [[0.05, kB], [0.1, kA], [0.15, kB]] : [[0.06, kB]]) { const z = H * 0.8 + 0.0006 * (e / 0.05); prism('mat.field.' + e, 'felt', o(e), H * (0.5 - e), z + 0.002, 0, k, { as: { sharp: true } }); }
        break;
      }
      case 'matcontour': {
        // the set round a toilet's foot: a rug with a bite out of its back
        const b = 0.15, yn = yb - 0.08, cs = [Math.atan2(yf - yn, x0) + 2 * Math.PI, Math.atan2(yf - yn, x1) + 2 * Math.PI], na = N(18, 3);
        const ang = [...Array.from({ length: na + 1 }, (_, i) => Math.PI + (i / na) * Math.PI), ...cs].sort((p, q) => p - q).filter((v, i, A) => cs.includes(v) || !cs.some((c) => Math.abs(c - v) < 0.06));
        const I = [[-b, yb], ...ang.map((t) => [b * Math.cos(t), yn + b * Math.sin(t)]), [b, yb]], O = [[x0, yb], ...T.rayRect(0, yn, x0, x1, yf, yb, ang), [x1, yb]], e = N(0.006, 0);
        const In = I.map(([x, y], i) => (i === 0 || i === I.length - 1 ? [x + Math.sign(x) * e, y - e] : [x * (1 + e / b), yn + (y - yn) * (1 + e / b)])), On = O.map(([x, y]) => [x - Math.sign(x) * Math.min(e, Math.abs(x)), Math.min(yb - e, Math.max(yf + e, y))]);
        m.as('mat', 'felt', () => {
          const n = I.length, at = (P, z) => P.map((p) => [p[0], p[1], z]), quad = (a, b2, c, d) => { for (const t of [[a, b2, c], [a, c, d]]) { const f = K.cross(K.sub(t[1], t[0]), K.sub(t[2], t[0])); if (Math.hypot(...f) > 2e-8) m.tri(...t, K.unit(f), kA); } };
          const o0 = at(O, 0), i0 = at(I, 0), zs = hi ? H - e : H, o1 = at(O, zs), i1 = at(I, zs), o2 = hi ? at(On, H) : o1, i2 = hi ? at(In, H) : i1;
          for (let i = 0; i + 1 < n; i++) { quad(o0[i], o0[i + 1], o1[i + 1], o1[i]); quad(i0[i + 1], i0[i], i1[i], i1[i + 1]); quad(o0[i + 1], o0[i], i0[i], i0[i + 1]); quad(o2[i], o2[i + 1], i2[i + 1], i2[i]); if (hi) { quad(o1[i], o1[i + 1], o2[i + 1], o2[i]); quad(i1[i + 1], i1[i], i2[i], i2[i + 1]); } }
          for (const [i, q] of [[0, 1], [n - 1, 0]]) { const F4 = (a, b2, c, d) => (q ? quad(a, b2, c, d) : quad(b2, a, d, c)); F4(i0[i], o0[i], o1[i], i1[i]); if (hi) F4(i1[i], o1[i], o2[i], i2[i]); }
        });
        break;
      }
      case 'matslat': {
        const n = 7, w = (D - 0.012 * (n - 1)) / n;
        for (let i = 0; i < n; i++) box('slat.' + i, wm, x0, x1, yf + i * (w + 0.012), yf + i * (w + 0.012) + w, H - 0.016, H, N(0.003, 0), kW, ALG);
        for (const e of [-1, 0, 1]) box('runner.' + (e + 1), wm, e * (W / 2 - 0.05) - 0.015, e * (W / 2 - 0.05) + 0.015, yf + 0.01, yb - 0.01, 0, H - 0.016, N(0.002, 0), kW, { grain: [0, 1, 0] });
        break;
      }
      case 'paper': {
        const z = H - 0.055, y = yf + 0.055, r = Math.min(0.052, D / 2 - 0.003);
        lathe('plate', mM, [x1 - 0.016, yb, z], [0, -1, 0], [[0, 0.024], [0.008, 0.022], [0.012, 0.0095], [yb - y, 0.009]], N(14, 5), kM, { as: { wall: true } });
        rod('bar', mM, [x1 - 0.01, y, z], [x0 + 0.104, y, z], 0.0075, kM, { n: N(10, 4) }); lathe('bar.end', mM, [x0 + 0.026, y, z], [-1, 0, 0], [[0, 0.0075], [0.016, 0.0075], [0.018, 0.012], [0.026, 0.01]], N(12, 4), kM);
        lathe('roll', 'paper', [x0 + 0.012, y, z], [1, 0, 0], [[0, r], [0.105, r]], N(24, 6), kWhite);
        box('roll.tail', 'paper', x0 + 0.014, x0 + 0.115, y - r - 0.0015, y - r + 0.002, z - 0.1, z + 0.01, 0, kWhite, SHARP);
        break;
      }
      case 'paperstand': {
        lathe('base', mM, [0, 0, 0], [0, 0, 1], [[0, W / 2], [0.012, W / 2 - 0.002], [0.016, W / 2 - 0.012]], N(28, 12), kM);
        const n = Math.floor((H - 0.05) / 0.112); rod('post', mM, [0, 0, 0.0165 + n * 0.112 - 0.014], [0, 0, H], 0.009, kM, { n: N(10, 4) });
         for (let i = 0; i < n; i++) lathe('roll.' + i, 'paper', [0, 0, 0.0165 + i * 0.112], [0, 0, 1], [[0, 0.056], [0.111, 0.056]], N(24, 6), kWhite);
        break;
      }
      case 'cup': {
        const cx = x0 + 0.04, R = (r, z) => lift(ellipse(cx, 0, r, r, N(20, 6)), z);
        loft('cup', 'china', [R(0.032, 0), R(0.034, 0.004), R(0.037, 0.098), R(0.036, 0.1), R(0.033, 0.098), R(0.03, 0.01), R(0.01, 0.008)], kV);
        [[0.012, 0.01, 0x6a8290], [-0.012, 0.006, 0xc85a5a]].forEach(([dx, dy, c], i) => { const t = [cx + dx * 2.4, dy * 1.6, H - (i ? 0.012 : 0)], b = [cx - dx * 0.7, -dy, 0.0095]; rod('brush.' + i, 'plastic', b, t, 0.004, lin(c), { n: N(8, 4) }); if (hi) box('brush.head.' + i, 'plastic', t[0] - 0.005, t[0] + 0.005, t[1] - 0.012, t[1] + 0.002, t[2] - 0.03, t[2] - 0.004, 0.002, kWhite); });
        const bx = cx + 0.09; lathe('soap', 'china', [bx, 0, 0], [0, 0, 1], [[0, 0.031], [0.005, 0.033], [0.1, 0.033], [0.118, 0.014], [0.13, 0.013]], N(20, 6), kV);
        rod('soap.stem', mM, [bx, 0, 0.128], [bx, 0, 0.155], 0.005, kM, { n: N(8, 4) }); box('soap.pump', mM, bx - 0.008, bx + 0.008, -0.038, 0.01, 0.152, 0.162, N(0.003, 0), kM);
        const dx0 = bx + 0.045; if (x1 - dx0 > 0.05) { box('dish', 'china', dx0, x1, -0.035, 0.035, 0, 0.014, N(0.005, 0), kV); box('dish.bar', 'plastic', dx0 + 0.01, x1 - 0.01, -0.022, 0.022, 0.014, 0.034, N(0.008, 0), lin(0xe8dcc0)); }
        break;
      }
      case 'tissue': {
        box('box', 'gloss', x0, x1, yf, yb, 0, 0.13, N(0.003, 0), kV); if (hi) box('box.label', 'gloss', x0 + 0.02, x1 - 0.02, yf - 0.0006, yf + 0.003, 0.035, 0.095, 0, kB, SHARP);
        const R = (f, z, tw) => Array.from({ length: N(20, 4) }, (_, i) => { const a = (i / N(20, 4)) * Math.PI * 2 + tw, q = f * (1 + 0.35 * Math.sin(a * 2)); return [Math.cos(a) * q, Math.sin(a) * q * 0.7, z]; });
        loft('tissue', 'paper', [R(0.03, 0.128, 0), R(0.02, 0.14, 0.3), R(0.026, H - 0.015, 0.5), R(0.012, H, 0.7)], kWhite);
        break;
      }
      case 'bottles': { let x = x0 + 0.035, i = 0; const ks = [0xf4f2ec, 0x6a8290, 0xb8c4ae, 0xc89a5a, 0x7a4a6a]; while (x < x1 - 0.028) { const r = 0.026 + rnd() * 0.007, h = i === 0 ? H : H * (0.6 + rnd() * 0.35); bottle('bottle.' + i, x, (rnd() - 0.5) * 0.02, 0, h, r, lin(ks[(i + Math.floor(rnd() * 5)) % 5])); x += 0.075; i++; } break; }
      case 'brush': {
        const a = x0 + 0.075, b = x1 - 0.06;
        lathe('plunger', 'rubber', [a, 0, 0], [0, 0, 1], [[0, 0.062], [0.012, 0.066], [0.05, 0.06], [0.08, 0.036], [0.1, 0.022]], N(20, 6), lin(0x8a2a22)); rod('plunger.stick', 'maple', [a, 0, 0.09], [a, 0, H], 0.0115, lin(0xd2b48a), { n: N(10, 4) });
        const R = (r, z) => lift(ellipse(b, 0, r, r, N(20, 6)), z); loft('holder', 'plastic', [R(0.05, 0), R(0.052, 0.006), R(0.046, 0.13), R(0.044, 0.132), R(0.041, 0.13), R(0.044, 0.015), R(0.02, 0.012)], kWhite);
        lathe('handle.head', 'plastic', [b, 0, 0.013], [0, 0, 1], [[0, 0.03], [0.06, 0.034], [0.08, 0.012]], N(14, 5), kWhite); rod('handle', 'plastic', [b, 0, 0.09], [b, 0, H * 0.78], 0.0085, kWhite, { n: N(10, 4) });
        break;
      }
      case 'basket': { const r = W / 2, R = (q, z) => lift(ellipse(0, 0, q, q, N(28, 8)), z); loft('bin', s.metal === 'chrome' ? 'plastic' : mM, [R(r * 0.76, 0), R(r * 0.78, 0.005), R(r * 0.96, H - 0.012), R(r, H - 0.008), R(r, H - 0.002), R(r - 0.004, H), R(r - 0.009, H - 0.004), R(r * 0.76, 0.012), R(r * 0.4, 0.01)], s.metal === 'chrome' ? kV : kM, { lo: [0, 4, 6, 7] }); break; }
      case 'scale': {
        prism('deck', 'gloss', rrect(x0, x1, yf, yb, 0.04, { nc: N(5, 1), sx: 1, sy: 1 }), 0.012, H - 0.004, 0.008, kV);
        box('dial.pad', 'rubber', x0 + 0.02, x1 - 0.02, yf + 0.02, yb - 0.09, H - 0.006, H - 0.0015, 0, lin(0x3a3c40), SHARP);
        box('dial', 'glass', -0.05, 0.05, yb - 0.07, yb - 0.02, H - 0.005, H, N(0.002, 0), lin(0x202428));
        for (const [x, y, i] of corners(x0 + 0.045, x1 - 0.045, yf + 0.045, yb - 0.045)) T.foot('foot.' + i, x, y, 0.0135, 0.016);
        break;
      }
      case 'wicker': {
        const R = (e, z) => lift(rrect(x0 + e, x1 - e, yf + e, yb - e, 0.05, { nc: N(5, 1), sx: N(3, 1), sy: N(2, 1) }), z);
        loft('bin', 'rattan', [R(0.03, 0), R(0.024, 0.008), R(0.012, H - 0.06), R(0.02, H - 0.05)], kWick, { crease: [1] });
        for (const [z, e, i] of [[0.012, 0.018, 0], [H * 0.5, 0.012, 1]]) if (hi) m.as('band.' + i, 'rattan', () => K.sweepPath(m, R(e, z).map((p) => [p[0], p[1], p[2] + 0.006]), K.circle(0.007, 6), kWick.map((v) => v * 0.8), [0, 0, 1], { closed: true }), { joint: true });
        loft('lid', 'rattan', [R(0.006, H - 0.052), R(0, H - 0.045), R(0.002, H - 0.02), R(0.02, H - 0.006), R(0.09, H)], kWick, { crease: [0] });
        break;
      }
      case 'clothbin': {
        // a wood X at each end, the rails across, a cloth bag slung between them
        const kL = lin(0xb57d3e), zt = H - 0.02, lo = 0.0105 * (D - 0.035) / Math.hypot(D - 0.035, zt);
        for (const e of [-1, 1]) { const x = e * (W / 2 - 0.012), q = e > 0 ? 1 : 0; rod('frame.a' + q, 'beech', [x, yf + 0.015, lo], [x, yb - 0.02, zt], 0.0105, kL, { n: N(8, 4) }); rod('frame.b' + q, 'beech', [x - e * 0.017, yb - 0.015, lo], [x - e * 0.017, yf + 0.02, zt], 0.0105, kL, { n: N(8, 4) }); }
        for (const [y, q] of [[yf + 0.02, 0], [yb - 0.02, 1]]) rod('frame.rail' + q, 'beech', [x0 + 0.004, y, zt], [x1 - 0.004, y, zt], 0.0115, kL, { n: N(8, 4) });
        const R = (e, f, z) => lift(rrect(x0 + 0.045 + e, x1 - 0.045 - e, yf + 0.018 + f, yb - 0.018 - f, 0.03, { nc: N(3, 1), sx: N(4, 1), sy: N(3, 1) }), z);
        loft('bag', 'fabric', [R(0.05, 0.08, 0.1), R(0.03, 0.06, 0.11), R(0.012, 0.035, 0.25), R(0.004, 0.02, H * 0.6), R(0, 0, zt - 0.002), R(0, 0, zt + 0.0105), R(0.008, 0.008, zt + 0.0105), R(0.016, 0.03, H * 0.6), R(0.05, 0.06, H * 0.55)], kA, { lo: [0, 3, 5, 6, 8] });
        break;
      }
      case 'plasticbin': {
        const R = (e, z) => lift(rrect(x0 + e, x1 - e, yf + e, yb - e, 0.06, { nc: N(5, 1), sx: N(3, 1), sy: N(2, 1) }), z), hb = H * 0.8;
        loft('bin', 'plastic', [R(0.05, 0), R(0.045, 0.006), R(0.016, hb - 0.014), R(0, hb - 0.012), R(0, hb - 0.003), R(0.004, hb), R(0.02, hb), R(0.024, hb - 0.008), R(0.054, 0.012), R(0.09, 0.01)], kV, { lo: [0, 4, 6, 8] });
        const L = (e, z, q = 0.004) => lift(rrect(x0 + 0.05 + e, x1 - 0.05 - e, yf + 0.05 + e * 0.7, yb - 0.05 - e * 0.7, 0.08 - e * 0.45, { nc: N(5, 1), sx: N(3, 1), sy: N(2, 1) }).map((p, i) => [p[0] + Math.sin(i * 2.1) * q, p[1] + Math.cos(i * 1.7) * q]), z);
        loft('wash', 'fabric', [L(0.02, 0.011), L(0.012, hb * 0.5), L(0, hb - 0.03), L(0.02, hb + 0.02), L(0.08, H - 0.034), L(0.13, H - 0.022, 0)], kA, { lo: [0, 2, 5] });
        fold('wash.shirt', x0 + 0.13, x0 + 0.32, -0.09, 0.07, H - 0.038, H, kB);
      }
    }
    if (s.kind === 'overtoilet' || s.kind === 'tallcab' || s.kind === 'baskets') { if (s.kind !== 'tallcab') return meta; meta.wall = true; }
    return meta;
  }
})();
