// Salon and laundry for the furniture catalog (section 14.1, family 13). Two families. `salon`: the
// barber chair (hydraulic base, headrest, footrest), the styling chair, the shampoo unit (a basin
// on its cabinet and a reclined chair), the manicure table, the pedicure throne (a chair on a raised
// base over its foot basin), the styling station (counter and mirror) and the massage chair.
// `laundry`: washers (front and top loading; a coin box in a laundromat), the dryer, a washer with a
// dryer stacked on it, the folding table and the dry cleaner's garment conveyor. Unnamed brands only.
// Front toward -y. Loads after js/furnish-equipment.js (F.kitTools) and furnish.js (F.COVER).
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish, K = MB.meshkit;
  const { lin, add, sub, scl, unit, cross } = K;
  const pick = F.pick;

  // ---- salon -------------------------------------------------------------------------------------
  const SK = {
    barber: { w: [0.62, 0.7], d: [0.85, 0.95], h: [1.1, 1.25], sh: [0.52, 0.58] },
    styling: { w: [0.56, 0.64], d: [0.6, 0.68], h: [0.9, 1.0], sh: [0.5, 0.56] },
    shampoo: { w: [0.62, 0.7], d: [1.2, 1.4], h: [0.95, 1.05], sh: [0.46, 0.5] },
    manicure: { w: [1.0, 1.2], d: [0.45, 0.52], h: [0.74, 0.78], sh: [0.74, 0.78] },
    pedicure: { w: [0.82, 0.95], d: [1.35, 1.55], h: [1.2, 1.35], sh: [0.72, 0.8] },
    station: { w: [0.7, 0.9], d: [0.42, 0.5], h: [1.85, 2.0], sh: [0.8, 0.86] },
    massage: { w: [0.8, 0.9], d: [1.2, 1.35], h: [1.1, 1.2], sh: [0.48, 0.52] },
    // (the hood dryer: a chair with the hood on its post over the sitter's head; the color bar: a
    // cabinet with a small mixing sink, open shelves of color tubes on its backing above)
    hooddryer: { w: [0.62, 0.7], d: [0.8, 0.9], h: [1.5, 1.6], sh: [0.44, 0.48] },
    colorbar: { w: [1.2, 1.8], d: [0.5, 0.6], h: [1.9, 2.1], sh: [0.88, 0.92] },
  };
  F.family({
    id: 'salon', name: 'Salon', kind: 'salon',
    budget: (s) => ({ l0: { barber: 6000, styling: 4000, shampoo: 5000, manicure: 3000, pedicure: 6000, station: 3000, massage: 5000, hooddryer: 6000, colorbar: 14000 }[s.kind], l1: { barber: 700, styling: 500, shampoo: 600, manicure: 400, pedicure: 700, station: 300, massage: 600 , hooddryer: 700, colorbar: 700 }[s.kind] }),
    slots: { kind: Object.keys(SK), cover: ['vinyl', 'leather'], metal: ['chrome', 'black'] },
    dims: { w: (s) => SK[s.kind].w, d: (s) => SK[s.kind].d, h: (s) => SK[s.kind].h, sh: (s) => SK[s.kind].sh },
    rules: () => [],
    styles: {
      barber: { kind: ['barber', 'station'], cover: ['leather', 'vinyl'], metal: ['chrome'] },
      salon: { kind: ['styling', 'shampoo', 'station', 'hooddryer', 'colorbar'], cover: ['vinyl', 'leather'], metal: ['chrome', 'black'] },
      nails: { kind: ['manicure', 'pedicure'], cover: ['vinyl', 'leather'] },
      relax: { kind: ['massage'], cover: ['leather', 'vinyl'] },
    },
    palette(s, r) { return { cover: pick(F.COVER[s.cover] || F.COVER.vinyl, r), body: pick([0xf0eee8, 0x1e1e20, 0x6a4a2a, 0xd8d4cc], r), seed: Math.floor(r() * 1e9) }; },
    details(s) {
      return ({
        barber: ['base', 'column', 'seat', 'back', 'headrest', 'arm', 'footrest'],
        styling: ['base', 'column', 'seat', 'back', 'arm', 'footrest'],
        shampoo: ['cabinet', 'bowl', 'faucet', 'seat', 'back', 'frame'],
        manicure: ['top', 'leg', 'lamp', 'drawer'],
        pedicure: ['base', 'basin', 'seat', 'back', 'arm', 'step'],
        station: ['counter', 'mirror', 'frame', 'drawer'],
        massage: ['base', 'seat', 'back', 'arm', 'legrest'],
        hooddryer: ['frame', 'seat', 'back', 'arm', 'post', 'hood'],
        colorbar: ['cabinet', 'top', 'sink', 'faucet', 'panel', 'shelf', 'tube'],
      })[s.kind];
    },
    build: (s, lod, m) => buildSalon(s, lod, m),
  });

  function buildSalon(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod, tslab } = T;
    const W = s.w, D = s.d, H = s.h, SH = s.sh, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const sharp = { as: { sharp: true } };
    const kC = lin(s.colors.cover), kB = lin(s.colors.body), kM = s.metal === 'black' ? lin(0x1e1e20) : lin(0xd8dadc), mMat = s.metal === 'black' ? 'powder' : 'chrome';
    const cMat = s.cover === 'leather' ? 'leather' : 'vinyl', kDark = lin(0x1e1e20), kWhite = lin(0xf4f2ea);
    const seats = [], probes = [{ name: 'height', size: 'h', value: H, range: SK[s.kind].h }];
    // a padded slab across x (cx +- hw), its mid-plane from A to B, t thick (rounded at L0)
    function pad(name, cx, hw, A, B, t, k = kC, mat = cMat) {
      const v = unit(sub(B, A)), u = [1, 0, 0], w = cross(u, v), hl = Math.hypot(...sub(B, A)) / 2, o = [cx, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2];
      const r = hi ? Math.min(0.025, t * 0.45) : 0;
      const out = hi ? F.densify(K.rrect(hw, hl, Math.max(r + 0.015, 0.04), 3), 0.25) : [[-hw, -hl], [hw, -hl], [hw, hl], [-hw, hl]];
      m.as(name, mat, () => F.slab(m, { o, u, v, w }, out, -t / 2, t / 2, r, k, { nE: hi ? 3 : 1, nT: 1, inset: hi ? 0.05 : undefined }), { joint: true });
    }
    // a hydraulic chair (barber or styling): disc base, column, seat, back, arms, footrest
    function hydraulic(barber) {
      const bz = 0.06, cz = SH - 0.1, sd = 0.48, sw = Math.min(0.5, W - 0.14), ys = -0.02;
      lathe('base', mMat, [0, ys, 0], [0, 0, 1], [[0, 0.3], [0.02, 0.3], [bz - 0.01, 0.24], [bz, 0.1]], N(28, 10), kM);
      lathe('column', mMat, [0, ys, bz - 0.004], [0, 0, 1], [[0, 0.07], [0.04, 0.06], [cz - bz - 0.04, 0.06], [cz - bz + 0.004, 0.09]], N(20, 8), kM);
      // the seat frame and its cushion
      box('seat.pan', mMat, -sw / 2, sw / 2, ys - sd / 2, ys + sd / 2, cz, cz + 0.03, N(0.01, 0), kM);
      pad('seat', 0, sw / 2 - 0.01, [0, ys - sd / 2 + 0.01, SH - 0.035], [0, ys + sd / 2 - 0.02, SH - 0.035], 0.07);
      // the back: leaning back 12 degrees from the seat's rear
      const tilt = (12 * Math.PI) / 180, bt = 0.08, bTop = barber ? H - 0.2 : H - 0.02;
      const A = [0, ys + sd / 2 - bt / 2 + 0.022, SH - 0.02], B = [0, A[1] + Math.tan(tilt) * (bTop - A[2]), bTop];
      pad('back', 0, sw / 2 - 0.02, A, B, bt);
      if (barber) {
        // the headrest on a post above the back
        rod('headrest.post', mMat, add(B, [0, 0.03, -0.015]), add(B, [0, 0.035, 0.085]), 0.012, kM, { n: N(8, 4) });
        pad('headrest', 0, 0.13, add(B, [0, 0.025, 0.07]), add(B, [0, 0.045, 0.19]), 0.07);
      }
      // the arms: chrome uprights from the seat pan, padded rests on them
      const az = SH + 0.2;
      for (const [sx, j] of [[-1, 0], [1, 1]]) {
        const x = sx * (sw / 2 + 0.035);
        box('arm.post.' + j, mMat, x - 0.015, x + 0.015, ys - 0.117, ys - 0.093, cz, az, N(0.004, 0), kM);
        box('arm.post.' + j + '.b', mMat, x - 0.015, x + 0.015, ys + 0.123, ys + 0.147, cz, az, N(0.004, 0), kM);
        box('arm.' + j, cMat, x - 0.035, x + 0.035, ys - sd / 2 + 0.02, ys + sd / 2 - 0.04, az, az + 0.05, N(0.015, 0), kC);
        box('arm.bar.' + j, mMat, x - 0.012, x + 0.012, ys - 0.12, ys + 0.15, cz + 0.03, cz + 0.05, N(0.004, 0), kM);
      }
      // the seat pan reaches the arm posts
      box('seat.rail', mMat, -sw / 2 - 0.044, sw / 2 + 0.044, ys - 0.12, ys - 0.09, cz - 0.01, cz + 0.02, N(0.004, 0), kM);
      box('seat.rail.b', mMat, -sw / 2 - 0.044, sw / 2 + 0.044, ys + 0.12, ys + 0.15, cz - 0.01, cz + 0.02, N(0.004, 0), kM);
      // the footrest: a plate on two struts in front (barber) or a ring round the column (styling)
      if (barber) {
        const fz = 0.2, fy = yf + 0.06;
        for (const [sx, j] of [[-1, 0], [1, 1]]) rod('footrest.strut.' + j, mMat, [sx * 0.12, ys - sd / 2 + 0.02, cz + 0.01], [sx * 0.12, fy + 0.02, fz + 0.01], 0.012, kM, { n: N(8, 4) });
        box('footrest', mMat, -0.18, 0.18, fy - 0.04, fy + 0.06, fz, fz + 0.02, N(0.005, 0), kM);
      } else {
        const fz = 0.24;
        m.as('footrest', mMat, () => K.sweepPath(m, Array.from({ length: N(24, 8) }, (_, i) => { const a = (i / N(24, 8)) * Math.PI * 2; return [Math.cos(a) * 0.22, ys + Math.sin(a) * 0.22, fz]; }), K.circle(0.01, N(8, 4)), kM, [0, 0, 1], { closed: true }), { joint: true });
        for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5; rod('footrest.spoke.' + i, mMat, [Math.cos(a) * N(0.055, 0.075), ys + Math.sin(a) * N(0.055, 0.075), fz], [Math.cos(a) * 0.215, ys + Math.sin(a) * 0.215, fz], 0.008, kM, { n: N(6, 4) }); }
      }
      seats.push({ p: [0, ys - 0.06, SH], facing: [0, -1], h: SH });
    }
    switch (s.kind) {
      case 'barber': hydraulic(true); break;
      case 'styling': hydraulic(false); break;
      case 'shampoo': {
        // the cabinet at the back with its basin (tilted toward the chair, a neck notch), a faucet
        // with its sprayer; in front, the reclined chair on its frame
        const cd = 0.48, cy0 = yb - cd, ch = H - 0.12;
        box('cabinet', 'powder', x0 + 0.02, x1 - 0.02, cy0, yb, 0, ch, N(0.01, 0), kB);
        lathe('bowl', 'gloss', [0, cy0 + 0.22, ch - 0.006], [0, 0, 1], hi ? [[0, 0.2], [0.06, 0.24], [0.115, 0.25], [0.126, 0.249], [0.13, 0.243], [0.128, 0.234], [0.11, 0.228], [0.06, 0.212], [0.03, 0.17], [0.022, 0.06]] : [[0, 0.2], [0.06, 0.24], [0.13, 0.25], [0.128, 0.234], [0.03, 0.17]], N(28, 10), kDark); if (hi) lathe('bowl.drain', 'chrome', [0, cy0 + 0.22, ch + 0.0155], [0, 0, 1], [[0, 0.026], [0.004, 0.026], [0.0055, 0.02]], 14, lin(0xd8dadc));
        if (hi) {
          box('bowl.neck', 'rubber', -0.07, 0.07, cy0 - 0.04, cy0, ch + 0.115, ch + 0.16, 0.01, kDark);
        }
        rod('faucet', 'chrome', [0, yb - 0.024, ch + 0.118], [0, yb - 0.024, ch + 0.22], 0.012, lin(0xd8dadc), { n: N(8, 4) });
        rod('faucet.spout', 'chrome', [0, yb - 0.024, ch + 0.22], [0, yb - 0.16, ch + 0.2], 0.01, lin(0xd8dadc), { n: N(8, 4) });
        // the chair: a frame box on the floor, seat, back reclining onto the basin's rim
        const fy0 = yf + 0.05, fy1 = cy0 - 0.02, sw = W - 0.1;
        box('frame', 'powder', -sw / 2, sw / 2, fy0, fy1, 0, SH - 0.07, N(0.01, 0), kB);
        pad('seat', 0, sw / 2, [0, fy0 + 0.01, SH - 0.035], [0, fy1, SH - 0.035], 0.07);
        const A = [0, fy1 - 0.04, SH - 0.01], B = [0, cy0 - 0.08, ch + 0.02];
        pad('back', 0, sw / 2 - 0.03, A, B, 0.08);
        box('frame.wing', 'powder', -sw / 2 - 0.02, -sw / 2, fy0, cy0, 0, SH + 0.15, N(0.005, 0), kB);
        box('frame.wing.r', 'powder', sw / 2, sw / 2 + 0.02, fy0, cy0, 0, SH + 0.15, N(0.005, 0), kB);
        seats.push({ p: [0, fy0 + (fy1 - fy0) * 0.35, SH], facing: [0, -1], h: SH });
        probes.push({ name: 'seat', size: 'sh', value: SH, range: SK.shampoo.sh });
        break;
      }
      case 'manicure': {
        // a table with a lamp on an arm, a drawer box, a hand rest; the client sits at the front
        const t = 0.03, kT = lin(pick([0xf0eee8, 0x1e1e20, 0xe8d8c8], F.rng(7))), lx = W / 2 - 0.04, ly = D / 2 - 0.04;
        box('top', 'gloss', x0, x1, yf, yb, H - t, H, N(0.006, 0), kT);
        for (const [x, y, j] of [[-lx, -ly, 0], [lx, -ly, 1], [lx, ly, 2], [-lx, ly, 3]]) box('leg.' + j, 'chrome', x - 0.015, x + 0.015, y - 0.015, y + 0.015, 0, H - t, N(0.004, 0), lin(0xd8dadc));
        box('drawer', 'gloss', x1 - 0.42, x1 - 0.04, yf + 0.04, yb - 0.04, H - t - 0.14, H - t, N(0.006, 0), kT);
        if (hi) box('drawer.pull', 'chrome', x1 - 0.27, x1 - 0.19, yf + 0.03, yf + 0.04, H - t - 0.08, H - t - 0.065, 0.002, lin(0xd8dadc));
        // the lamp: a clamp at the back, an arm up and over, a shade
        const lxp = x0 + 0.12, lyp = yb - 0.06;
        box('lamp.clamp', 'powder', lxp - 0.03, lxp + 0.03, lyp - 0.03, lyp + 0.03, H, H + 0.04, N(0.004, 0), kDark);
        rod('lamp', 'powder', [lxp, lyp, H + 0.035], [lxp, lyp - 0.05, H + 0.42], 0.01, kDark, { n: N(8, 4) });
        rod('lamp.arm', 'powder', [lxp, lyp - 0.05, H + 0.42], [lxp + 0.18, lyp - 0.22, H + 0.38], 0.009, kDark, { n: N(8, 4) });
        lathe('lamp.shade', 'powder', [lxp + 0.18, lyp - 0.22, H + 0.25], [0, 0, 1], [[0, 0.08], [0.1, 0.035], [0.13, 0.02]], N(16, 6), kDark);
        if (hi) pad('top.rest', -0.1, 0.09, [0, yf + 0.06, H + 0.03], [0, yf + 0.2, H + 0.03], 0.06, kDark, 'vinyl');
        probes[0] = { name: 'top', x: 0, y: 0, range: SK.manicure.h };
        return { probes, seats, surfaces: [{ rect: [x0 + 0.05, yf + 0.25, x1 - 0.45, yb - 0.08], z: H }], mount: 'floor', clearance: { front: 0.7, back: 0.6, side: 0 } };
      }
      case 'pedicure': {
        // a raised base with a step, the basin sunk in its front, an armchair on top
        const bz = SH - 0.12, bd = D - 0.55, by0 = yb - bd, kBase = kB;
        box('base', 'powder', x0, x1, by0, yb, 0, bz, N(0.012, 0), kBase);
        box('step', 'powder', x0 + 0.06, x1 - 0.06, yf, by0, 0, 0.3, N(0.012, 0), kBase);
        // the basin: a round bowl set in the step's top
        lathe('basin', 'gloss', [0, yf + (by0 - yf) / 2, 0.3 - 0.002], [0, 0, 1], hi ? [[0, 0.2], [0.04, 0.23], [0.082, 0.24], [0.09, 0.237], [0.092, 0.23], [0.087, 0.222], [0.04, 0.208], [0.018, 0.17], [0.012, 0.06]] : [[0, 0.2], [0.09, 0.24], [0.088, 0.225], [0.018, 0.17]], N(28, 10), kWhite); if (hi) { lathe('basin.drain', 'chrome', [0, yf + (by0 - yf) / 2 + 0.1, 0.3 + 0.0145], [0, 0, 1], [[0, 0.02], [0.004, 0.02], [0.005, 0.015]], 12, lin(0xd8dadc)); box('basin.footrest', 'rubber', -0.05, 0.05, yf + (by0 - yf) / 2 - 0.09, yf + (by0 - yf) / 2 + 0.02, 0.31, 0.352, 0.012, kDark); }
        if (hi) rod('basin.spout', 'chrome', [0.2, by0 - 0.02, 0.3 + 0.085], [0.12, by0 - 0.08, 0.3 + 0.085], 0.01, lin(0xd8dadc), { n: 8 });
        // the chair: seat, back, two padded arm blocks
        const sw = W - 0.24, aw = 0.12;
        pad('seat', 0, sw / 2, [0, by0 + 0.02, SH - 0.06], [0, yb - 0.12, SH - 0.06], 0.12);
        const A = [0, yb - 0.1, SH - 0.02], B = [0, yb - 0.04, H - 0.02];
        pad('back', 0, W / 2 - 0.115, A, B, 0.1);
        for (const [a, b, j] of [[x0, x0 + aw, 0], [x1 - aw, x1, 1]]) box('arm.' + j, cMat, a, b, by0 + 0.02, yb - 0.1, bz, SH + 0.2, N(0.03, 0), kC);
        if (hi) box('step.lip', 'chrome', x0 + 0.06, x1 - 0.06, yf - 0.006, yf, 0.27, 0.29, 0, lin(0xd8dadc), sharp);
        seats.push({ p: [0, by0 + (yb - 0.12 - by0) * 0.35, SH], facing: [0, -1], h: SH });
        probes.push({ name: 'seat', size: 'sh', value: SH, range: SK.pedicure.sh });
        break;
      }
      case 'station': {
        // a counter cabinet with drawers, a mirror on a backing panel above it
        const ch = SH, kT = kB;
        box('counter', 'powder', x0, x1, yf, yb, 0, ch - 0.03, N(0.008, 0), kT);
        box('counter.top', 'gloss', x0 - 0.01, x1 + 0.01, yf - 0.01, yb, ch - 0.03, ch, N(0.005, 0), lin(0x2a2c30));
        for (let i = 0; i < 3; i++) {
          const z1 = ch - 0.06 - i * 0.22, z0 = z1 - 0.2;
          box('drawer.' + i, 'powder', x0 + 0.02, x1 - 0.02, yf - 0.006, yf, z0, z1, 0, kT.map((v) => v * 0.94), sharp);
          if (hi) box('drawer.' + i + '.pull', 'chrome', -0.06, 0.06, yf - 0.016, yf - 0.006, z1 - 0.05, z1 - 0.035, 0.002, lin(0xd8dadc));
        }
        box('frame', 'powder', x0, x1, yb - 0.04, yb, ch, H, N(0.008, 0), kT);
        box('mirror', 'mirror', x0 + 0.05, x1 - 0.05, yb - 0.046, yb - 0.04, ch + 0.08, H - 0.08, 0, lin(0xe8eef0), sharp);
        probes.push({ name: 'counter', x: 0, y: 0, range: SK.station.sh });
        return { probes, seats, surfaces: [{ rect: [x0 + 0.04, yf + 0.04, x1 - 0.04, yb - 0.1], z: ch }], mount: 'floor', clearance: { front: 1.0, back: 0, side: 0 } };
      }
      case 'hooddryer': {
        // the chair on its frame (seat, back, padded arms), a post rising behind it and an arm forward
        // from its top holding the hood, its rim at the sitter's ears (about 1.1 m)
        const sw = W - 0.16, fy0 = yf + 0.04, fy1 = yb - 0.16, aw = 0.07;
        box('frame', 'powder', -sw / 2, sw / 2, fy0, fy1, 0, SH - 0.07, N(0.01, 0), kB);
        pad('seat', 0, sw / 2, [0, fy0 + 0.01, SH - 0.035], [0, fy1, SH - 0.035], 0.07);
        const A = [0, fy1 - 0.02, SH - 0.01], B = [0, fy1 + 0.06, SH + 0.5];
        pad('back', 0, sw / 2 - 0.02, A, B, 0.08);
        for (const [a, b, j] of [[x0, x0 + aw, 0], [x1 - aw, x1, 1]]) box('arm.' + j, cMat, a, b, fy0 + 0.04, fy1, 0, SH + 0.2, N(0.02, 0), kC);
        const py = yb - 0.04, hz0 = 1.1, hr = Math.min(0.2, W / 2 - 0.06), hy = fy1 - 0.14;
        lathe('post.foot', mMat, [0, py, 0], [0, 0, 1], [[0, 0.12], [0.03, 0.12], [0.04, 0.03]], N(20, 8), kM);
        rod('post', mMat, [0, py, 0.03], [0, py, H - 0.04], 0.022, kM, { n: N(10, 6) });
        rod('post.arm', mMat, [0, py, H - 0.04], [0, hy + N(hr * 0.38, hr - 0.015), H - 0.04], 0.018, kM, { n: N(10, 6) });
        lathe('hood', 'gloss', [0, hy, hz0], [0, 0, 1], [[0, hr], [0.12, hr * 0.97], [0.24, hr * 0.8], [H - 0.02 - hz0, hr * 0.35]], N(28, 10), kB);
        seats.push({ p: [0, fy0 + (fy1 - fy0) * 0.35, SH], facing: [0, -1], h: SH });
        probes.push({ name: 'seat', size: 'sh', value: SH, range: SK.hooddryer.sh });
        break;
      }
      case 'colorbar': {
        // the base cabinet and its top, a small square sink with its faucet at one end, a backing
        // panel up the wall and two open shelves of color tubes on it
        const ch = SH, kT = kB, kTop = lin(0x2a2c30), pt = 0.03, sd = 0.18;
        box('cabinet', 'powder', x0, x1, yf, yb, 0, ch - 0.03, N(0.008, 0), kT);
        box('top', 'gloss', x0 - 0.01, x1 + 0.01, yf - 0.01, yb, ch - 0.03, ch, N(0.005, 0), kTop);
        const sx = x1 - 0.3;
        if (!hi) box('sink', 'stainless', sx - 0.17, sx + 0.17, yf + 0.08, yf + 0.38, ch, ch + 0.09, 0, lin(0xc8cacc));
        else { // (a steel basin standing on the top, open, its drain; the cabinet's doors; the shades on a board, brushes on a rail)
          const kSt = lin(0xc8cacc), a = sx - 0.17, b = sx + 0.17, c = yf + 0.08, d = yf + 0.38, w = 0.012; box('sink', 'stainless', a + 0.006, b - 0.006, c + 0.006, d - 0.006, ch, ch + 0.014, 0, kSt, { as: { sharp: true } }); for (const [e, f, g, h] of [[a, b, c, c + w], [a, b, d - w, d], [a, a + w, c + w - 0.0005, d - w + 0.0005], [b - w, b, c + w - 0.0005, d - w + 0.0005]]) box('sink', 'stainless', e, f, g, h, ch, ch + 0.09, 0, kSt, { as: { sharp: true } }); lathe('sink.drain', 'chrome', [sx, (c + d) / 2, ch + 0.0136], [0, 0, 1], [[0, 0.024], [0.004, 0.02]], 14, lin(0x8a8e92));
          const put = (n, mat, e, f, g, h, k, t = 0.004) => box(n, mat, e, f, yf - t, yf + 0.0005, g, h, 0, k, { as: { sharp: true } }), nd = W > 1.5 ? 3 : 2, dw = W / nd, kR = kT.map((v) => v * 0.7); for (let i = 0; i < nd; i++) { const e = x0 + i * dw + 0.012, f = x0 + (i + 1) * dw - 0.012; F.rim((u, v, g, h) => put('cabinet.rim', 'powder', u, v, g, h, kR), e, f, 0.11, ch - 0.045, 0.022); put('cabinet.pull', 'chrome', i % 2 ? e + 0.04 : f - 0.052, i % 2 ? e + 0.052 : f - 0.04, ch - 0.28, ch - 0.12, lin(0xd8dadc), 0.0095); } put('cabinet.kick', 'powder', x0 + 0.006, x1 - 0.006, 0.002, 0.09, kDark);
          const yp = yb - pt, wall = (n, mat, e, f, g, h, k, t = 0.004) => box(n, mat, e, f, yp - t, yp + 0.0005, g, h, 0, k, { as: { sharp: true } }), xl = x0 + 0.08, xr = sx - 0.3, SW = [0x2a1c18, 0x4a2a1c, 0x7a4424, 0xa8683a, 0xd0a060, 0xe8d0a0, 0xb83a2a, 0x7a2a5a, 0x3a4a9a, 0x2a8a7a], q = Math.min(10, Math.floor((xr - xl) / 0.055)), sw = (xr - xl) / q; F.words(m, 'panel.text', 'gloss', 'COLOR BAR', (xl + xr) / 2, ch + 0.3, 0.09, yp - 0.0036, yp + 0.0004, kDark, { wide: xr - xl }); for (let i = 0; i < q; i++) wall('panel.shade', 'gloss', xl + i * sw + 0.004, xl + (i + 1) * sw - 0.004, ch + 0.15, ch + 0.25, lin(SW[i]));
          const bx = sx - 0.22; rod('rail', 'chrome', [bx, yp - 0.03, ch + 0.34], [x1 - 0.06, yp - 0.03, ch + 0.34], 0.005, lin(0xd8dadc), { n: 6 }); for (const u of [bx + 0.01, x1 - 0.07]) rod('rail', 'chrome', [u, yp - 0.03, ch + 0.34], [u, yp + 0.0005, ch + 0.34], 0.004, lin(0xd8dadc), { n: 6 }); for (let i = 0; i < 4; i++) { const u = bx + 0.05 + i * 0.045; rod('brush', 'plastic', [u, yp - 0.03, ch + 0.337], [u, yp - 0.03, ch + 0.22], 0.0045, kDark, { n: 6 }); box('brush.head', 'fabric', u - 0.014, u + 0.014, yp - 0.034, yp - 0.026, ch + 0.17, ch + 0.222, 0, lin([0xd8c8a8, 0xc83a32, 0x2a2420, 0x8a3a8a][i]), { as: { sharp: true } }); }
        }
        rod('faucet', 'chrome', [sx, yb - pt - 0.04, ch], [sx, yb - pt - 0.04, ch + 0.3], 0.012, lin(0xd8dadc), { n: N(8, 4) });
        rod('faucet.spout', 'chrome', [sx, yb - pt - 0.04, ch + 0.3], [sx, yf + 0.26, ch + 0.26], 0.01, lin(0xd8dadc), { n: N(8, 4) });
        box('panel', 'powder', x0, x1, yb - pt, yb, ch, H, N(0.006, 0), kT);
        const R = F.rng(s.colors.seed || 1), TUBE = [0xc83a32, 0x8a3a8a, 0xe3a91c, 0x5a3420, 0x2a2420, 0xd8c8a8, 0xa86a3a, 0x3a5aa8];
        for (const [z, j] of [[ch + 0.45, 0], [ch + 0.8, 1]]) {
          box('shelf.' + j, 'powder', x0 + 0.02, x1 - 0.02, yb - pt - sd, yb - pt, z, z + 0.02, N(0.004, 0), kT);
          const n = Math.floor((W - 0.08) / 0.05);
          for (let i = 0; i < n; i++) {
            const tx = x0 + 0.04 + 0.05 * i + 0.025, th = 0.14 + 0.04 * R();
            if (hi) { const nm = 'tube.' + j + '.' + i, k = lin(pick(TUBE, R)), ya = yb - pt - 0.15, z9 = z + 0.02; if ((i >> 2) % 3 === 2) { box(nm, 'gloss', tx - 0.016, tx + 0.016, ya, ya + 0.03, z9 + 0.022, z9 + th, 0.006, k); box(nm, 'plastic', tx - 0.011, tx + 0.011, ya + 0.004, ya + 0.026, z9, z9 + 0.0224, 0, lin(0xf0eee8), { as: { sharp: true } }); } else { box(nm, 'paper', tx - 0.02, tx + 0.02, ya, ya + 0.05, z9, z9 + 0.15, 0, lin((i >> 2) % 2 ? 0xf0ece4 : 0x2a2c34), { as: { sharp: true } }); box(nm, 'paper', tx - 0.0204, tx + 0.0204, ya - 0.0036, ya + 0.0005, z9 + 0.012, z9 + 0.07, 0, k, { as: { sharp: true } }); box(nm, 'paper', tx - 0.013, tx + 0.013, ya - 0.0036, ya + 0.0005, z9 + 0.105, z9 + 0.115, 0, k, { as: { sharp: true } }); } }
          }
          if (!hi) box('tube.' + j, 'gloss', x0 + 0.04, x0 + 0.04 + 0.05 * n, yb - pt - 0.15, yb - pt - 0.11, z + 0.02, z + 0.16, 0, lin(pick(TUBE, R)));
        }
        probes.push({ name: 'counter', x: 0, y: yf + 0.1, range: SK.colorbar.sh });
        return { probes, seats, surfaces: [{ rect: [x0 + 0.04, yf + 0.04, sx - 0.25, yb - pt - 0.02], z: ch }], mount: 'floor', clearance: { front: 0.9, back: 0, side: 0 } };
      }
      default: {
        // massage chair: a plinth, a deep seat between arm enclosures, a tall reclined back with a
        // head pillow, a leg rest sloping down in front
        const bz = SH - 0.12, sw = W - 0.28, aw = 0.14, sy0 = yf + 0.42, sy1 = yb - 0.25;
        box('base', 'powder', x0 + aw - 0.01, x1 - aw + 0.01, sy0, yb - 0.1, 0, bz, N(0.02, 0), kDark);
        pad('seat', 0, sw / 2, [0, sy0 + 0.01, SH - 0.06], [0, sy1, SH - 0.06], 0.12);
        const A = [0, sy1 + 0.01, SH - 0.02], B = [0, yb - 0.08, H - 0.02];
        pad('back', 0, sw / 2 + 0.005, A, B, 0.14);
        for (const [a, b, j] of [[x0, x0 + aw, 0], [x1 - aw, x1, 1]]) box('arm.' + j, cMat, a, b, sy0, yb - 0.12, 0, SH + 0.22, N(0.04, 0), kC);
        // the leg rest: from the seat's front edge down and forward
        const L0 = [0, sy0 - 0.02, SH - 0.08], L1 = [0, yf + 0.06, 0.12];
        pad('legrest', 0, sw / 2 - 0.02, L0, L1, 0.12);
        seats.push({ p: [0, sy0 + (sy1 - sy0) * 0.4, SH], facing: [0, -1], h: SH });
        probes.push({ name: 'seat', size: 'sh', value: SH, range: SK.massage.sh });
      }
    }
    return { probes, seats, surfaces: [], mount: 'floor', clearance: { front: 0.6, back: 0, side: 0 }, collideSplit: [SH + 0.02] };
  }

  // ---- laundry -----------------------------------------------------------------------------------
  const LK = {
    front: { w: [0.66, 0.72], d: [0.7, 0.8], h: [0.95, 1.05] },
    top: { w: [0.66, 0.72], d: [0.68, 0.74], h: [1.05, 1.12] },
    dryer: { w: [0.75, 0.82], d: [0.75, 0.85], h: [1.75, 1.9] },
    stack: { w: [0.66, 0.72], d: [0.7, 0.8], h: [1.85, 1.95] },
    folding: { w: [1.5, 2.4], d: [0.7, 0.8], h: [0.88, 0.92] },
    conveyor: { w: [2.4, 4.8], d: [0.8, 1.0], h: [2.0, 2.2] },
    drycleaner: { w: [1.6, 2.2], d: [1.2, 1.6], h: [1.9, 2.2] },
    cart: { w: [0.6, 0.95], d: [0.45, 0.65], h: (s) => (s.shelf === 'yes' ? [1.6, 1.85] : [0.85, 1.0]) },
    bulkhead: { w: [1.4, 7.2], d: [2.2, 2.5], h: [1.4, 1.65] },
  };
  F.family({
    id: 'laundry', name: 'Laundry', kind: 'laundry',
    budget: (s) => ({ l0: { front: 3500, top: 2600, dryer: 4000, stack: 6000, folding: 14000, conveyor: 6000 + Math.round(s.w * 9000), drycleaner: 9000, cart: 8000, bulkhead: 5000 + Math.round(s.w * 3400) }[s.kind], l1: { front: 300, top: 260, dryer: 360, stack: 500, folding: 300, conveyor: 300 + Math.round(s.w * 150), drycleaner: 900, cart: 600, bulkhead: 400 + Math.round(s.w * 70) }[s.kind] }),
    slots: { kind: Object.keys(LK), coin: ['yes', 'no'], shelf: ['yes', 'no'] },
    dims: { w: (s) => LK[s.kind].w, d: (s) => LK[s.kind].d, h: (s) => (typeof LK[s.kind].h === 'function' ? LK[s.kind].h(s) : LK[s.kind].h) },
    rules(s) {
      const out = [];
      if (s.coin === 'yes' && s.kind !== undefined && !['front', 'top', 'dryer', 'stack'].includes(s.kind)) out.push('a coin box is on a machine');
      return out;
    },
    styles: {
      laundromat: { kind: ['front', 'top', 'dryer', 'stack', 'folding'], coin: ['yes'], shelf: ['yes', 'no'] },
      home: { kind: ['front', 'top', 'stack'], coin: ['no'] },
      cleaners: { kind: ['conveyor', 'folding', 'drycleaner', 'cart'], coin: ['no'], shelf: ['no', 'yes'] },
      // (the laundromat's floor kit: the laundromat style's coin boxes don't fit these)
      island: { kind: ['bulkhead', 'cart'], coin: ['no'] },
    },
    // (accent and chase added after seed, so the older kinds' rolls are unchanged)
    palette(s, r) { return { body: pick([0xf2f2ee, 0xe8e8e4, 0xc8ccd0, 0x9aa0a6], r), seed: Math.floor(r() * 1e9), accent: pick([0x2a5aa8, 0x2a7a6a, 0x8a2a2a, 0x3a3c40], r), canvas: pick([0xd8cfb8, 0x6a7a5a, 0x3a4a6a, 0xe8e4da], r), chase: pick([0xc8ccd0, 0xe8e4dc, 0xd8d0c0], r) }; },
    details(s) {
      const m = ['front', 'top', 'dryer', 'stack'].includes(s.kind);
      if (m) return ['cabinet', 'panel', s.kind !== 'top' && 'door', s.kind === 'top' && 'lid', s.kind !== 'top' && 'glass', 'knob', s.coin === 'yes' && 'coin'];
      if (s.kind === 'drycleaner') return ['plinth', 'cabinet', 'door', 'door.glass', 'door.handle', 'door.hinge', 'panel', 'panel.screen', 'panel.stop', 'trap', 'vent', 'tank', 'tank.gauge', 'still', 'filter', 'pipe'];
      if (s.kind === 'cart') return ['caster', 'caster.0.fork', 'frame', 'basket', s.shelf === 'yes' && 'rack', s.shelf === 'yes' && 'rack.hanger'];
      if (s.kind === 'bulkhead') return ['plinth', 'nosing', 'chase', 'chase.cap', 'panel', 'panel.0.screw'];
      return s.kind === 'folding' ? ['top', 'leg', s.shelf === 'yes' && 'shelf'] : ['rail', 'post', 'garment', 'hook'];
    },
    build: (s, lod, m) => buildLaundry(s, lod, m),
  });

  function buildLaundry(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod } = T, R = F.rng(s.colors.seed | 0);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const sharp = { as: { sharp: true } };
    const kB = lin(s.colors.body), kDark = lin(0x1e1e20), kSteel = lin(0xd8dadc), kGlass = lin(0xd8e8e8);
    const probes = [{ name: 'height', size: 'h', value: H, range: typeof LK[s.kind].h === 'function' ? LK[s.kind].h(s) : LK[s.kind].h }];
    // a front-loading machine from z0 to z1: cabinet, panel band, round door with its glass, knobs
    function machine(tag, z0, z1, dryer) {
      const fr = yf + 0.02, ph = 0.14;
      box('cabinet' + tag, 'powder', x0, x1, fr, yb, z0 + 0.03, z1, N(0.01, 0), kB);
      box('cabinet' + tag + '.toe', 'rubber', x0 + 0.03, x1 - 0.03, fr + 0.03, yb - 0.03, z0, z0 + 0.03, 0, kDark, sharp);
      box('panel' + tag, 'plastic', x0 + 0.02, x1 - 0.02, fr - 0.012, fr, z1 - ph, z1 - 0.02, N(0.004, 0), dryer ? lin(0x3a3c40) : lin(0x2a2c30));
      lathe('knob' + tag, 'plastic', [x1 - 0.14, fr - 0.012, z1 - ph / 2 - 0.01], [0, -1, 0], [[0, 0.03], [0.02, 0.028], [0.026, 0.018]], N(14, 6), kSteel);
      if (hi) box('panel' + tag + '.screen', 'screen', x0 + 0.06, x0 + 0.24, fr - 0.016, fr - 0.012, z1 - ph + 0.04, z1 - 0.06, 0, lin(0x1a3a2a), sharp);
      // the door: a ring bezel with its glass porthole, a hinge side, a handle
      const dr = Math.min((x1 - x0) / 2 - 0.08, (z1 - z0 - ph) / 2 - 0.08), dz = z0 + 0.03 + (z1 - ph - z0 - 0.03) / 2;
      lathe('door' + tag, 'powder', [0, fr, dz], [0, -1, 0], [[0, dr], [0.025, dr - 0.005], [0.04, dr - 0.04], [0.045, dr * 0.68]], N(28, 10), dryer ? kB.map((v) => v * 0.9) : lin(0xc8ccd0));
      lathe('glass' + tag, 'glass', [0, fr - 0.044, dz], [0, -1, 0], [[0, dr * 0.69], [0.012, dr * 0.66], [0.018, dr * 0.55]], N(24, 8), kGlass, { as: { solid: false } });
      if (hi) box('door' + tag + '.handle', 'plastic', dr * 0.55, dr * 0.78, fr - 0.05, fr - 0.035, dz - 0.05, dz + 0.05, 0.005, kDark);
      if (s.coin === 'yes') {
        // the coin box on the panel's left: slot, push plate, readout
        box('coin' + tag, 'stainless', x0 + 0.26, x0 + 0.4, fr - 0.03, fr - 0.012, z1 - ph + 0.01, z1 - 0.03, N(0.004, 0), kSteel);
        if (hi) {
          box('coin' + tag + '.slot', 'iron', x0 + 0.29, x0 + 0.37, fr - 0.034, fr - 0.03, z1 - 0.06, z1 - 0.055, 0, kDark, sharp);
          box('coin' + tag + '.read', 'screen', x0 + 0.29, x0 + 0.37, fr - 0.034, fr - 0.03, z1 - ph + 0.03, z1 - ph + 0.055, 0, lin(0x6a1a1a), sharp);
        }
      }
    }
    switch (s.kind) {
      case 'front': machine('', 0, H, false); break;
      case 'dryer': machine('', 0, H, true); break;
      case 'stack': { const zs = 0.96; machine('', 0, zs, false); machine('.up', zs, H, true); break; }
      case 'drycleaner': return buildDrycleaner(s, hi, m, T, probes);
      case 'cart': return buildCart(s, hi, m, T, probes);
      case 'bulkhead': return buildBulkhead(s, hi, m, T, probes);
      case 'top': {
        // a top loader: cabinet, lid on top with its seam, the console at the back
        const fr = yf + 0.02, cz = H - 0.16;
        box('cabinet', 'powder', x0, x1, fr, yb, 0.03, cz, N(0.01, 0), kB);
        box('cabinet.toe', 'rubber', x0 + 0.03, x1 - 0.03, fr + 0.03, yb - 0.03, 0, 0.03, 0, kDark, sharp);
        box('lid', 'powder', x0 + 0.03, x1 - 0.03, fr + 0.03, yb - 0.2, cz, cz + 0.012, N(0.004, 0), kB.map((v) => v * 0.97));
        if (hi) box('lid.handle', 'plastic', -0.1, 0.1, fr + 0.02, fr + 0.05, cz + 0.012, cz + 0.022, 0.003, kDark);
        box('panel', 'powder', x0, x1, yb - 0.16, yb, cz, H, N(0.01, 0), kB);
        for (let i = 0; i < (s.coin === 'yes' ? 2 : 3); i++) lathe('knob.' + i, 'plastic', [x0 + 0.14 + i * 0.2, yb - 0.16, H - 0.08], [0, -1, 0], [[0, 0.03], [0.02, 0.028], [0.026, 0.018]], N(14, 6), kSteel);
        if (s.coin === 'yes') {
          box('coin', 'stainless', x1 - 0.2, x1 - 0.05, yb - 0.18, yb - 0.16, H - 0.14, H - 0.02, N(0.004, 0), kSteel);
          if (hi) box('coin.slot', 'iron', x1 - 0.16, x1 - 0.09, yb - 0.184, yb - 0.18, H - 0.05, H - 0.045, 0, kDark, sharp);
        }
        break;
      }
      case 'folding': {
        // a laminate top on four square steel legs, a wire shelf below with baskets on it
        const t = 0.03, kT = lin(pick([0xe8e4dc, 0xd8dce0, 0xc8b89a], R)), lx = W / 2 - 0.05, ly = D / 2 - 0.05;
        box('top', 'gloss', x0, x1, yf, yb, H - t, H, N(0.006, 0), kT);
        for (const [x, y, j] of [[-lx, -ly, 0], [lx, -ly, 1], [lx, ly, 2], [-lx, ly, 3]]) box('leg.' + j, 'powder', x - 0.02, x + 0.02, y - 0.02, y + 0.02, 0, H - t, N(0.004, 0), lin(0x3a3c40));
        if (s.shelf === 'yes') {
          box('shelf', 'powder', -lx + 0.02, lx - 0.02, -ly - 0.02, ly + 0.02, 0.2, 0.22, 0, lin(0x3a3c40), sharp);
          if (hi) {
            const nb = Math.max(1, Math.floor((2 * lx - 0.1) / 0.6));
            for (let i = 0; i < nb; i++) {
              const cx = -lx + 0.05 + (i + 0.5) * ((2 * lx - 0.1) / nb), kBk = lin(pick([0x3a7ac8, 0xd84a3a, 0xf0eee8, 0x3a8a4a], R));
              box('shelf.basket.' + i, 'plastic', cx - 0.22, cx + 0.22, -0.16, 0.16, 0.22, 0.24, 0, kBk, sharp);
              // (a laundry basket: a rolled rim, rows of slots in its sides, the wash heaped in it)
              const kIn = kBk.map((v) => v * 0.35), nm = 'shelf.basket.' + i; for (const [a, b, c, d2] of [[cx - 0.232, cx + 0.232, -0.172, -0.158], [cx - 0.232, cx + 0.232, 0.158, 0.172], [cx - 0.232, cx - 0.218, -0.16, 0.16], [cx + 0.218, cx + 0.232, -0.16, 0.16]]) box(nm + '.rim', 'plastic', a, b, c, d2, 0.466, 0.486, 0.004, kBk);
              for (let r = 0; r < 3; r++) { for (let q = 0; q < 8; q++) for (const g of [-1, 1]) box(nm + '.slot', 'plastic', cx - 0.196 + q * 0.05, cx - 0.154 + q * 0.05, g < 0 ? -0.1636 : 0.1596, g < 0 ? -0.1596 : 0.1636, 0.275 + r * 0.062, 0.315 + r * 0.062, 0, kIn, sharp); for (let q = 0; q < 5; q++) for (const g of [-1, 1]) box(nm + '.slot', 'plastic', cx + (g < 0 ? -0.2236 : 0.2196), cx + (g < 0 ? -0.2196 : 0.2236), -0.121 + q * 0.05, -0.079 + q * 0.05, 0.275 + r * 0.062, 0.315 + r * 0.062, 0, kIn, sharp); }
              for (let q = 0; q < 3; q++) { const u = cx - 0.135 + q * 0.135, n = 3 + Math.floor(R() * 3); box(nm + '.wash', 'fabric', u - 0.062, u + 0.062, -0.135, 0.135, 0.2396, 0.4, 0.01, lin(0xd8d4cc)); for (let j = 0, z = 0.3996; j < n; j++) { const t = 0.022 + R() * 0.012, e = R() * 0.012, k = lin(pick([0xe8e4dc, 0x5a7aa8, 0xb85a4a, 0x7a9a7a, 0xd8b860, 0x3a4458, 0xc8a0b0], R)); box(nm + '.wash', 'fabric', u - 0.062 + e, u + 0.062 - e, -0.14 + R() * 0.012, 0.128 + R() * 0.012, z, z + t, Math.min(0.01, t * 0.45), k); z += t - 0.0006; } }
              for (const [a, b, c, d2, k2] of [[cx - 0.22, cx + 0.22, -0.16, -0.15, 0], [cx - 0.22, cx + 0.22, 0.15, 0.16, 1], [cx - 0.22, cx - 0.21, -0.15, 0.15, 2], [cx + 0.21, cx + 0.22, -0.15, 0.15, 3]]) box('shelf.basket.' + i + '.w' + k2, 'plastic', a, b, c, d2, 0.24, 0.48, 0, kBk, sharp);
            }
          }
        } else for (const [x, j] of [[-lx, 0], [lx, 1]]) box('leg.rail.' + j, 'powder', x - 0.012, x + 0.012, -ly + 0.01, ly - 0.01, 0.15, 0.18, 0, lin(0x3a3c40), sharp);
        probes[0] = { name: 'top', x: 0, y: 0, range: LK.folding.h };
        return { probes, surfaces: [{ rect: [x0 + 0.05, yf + 0.05, x1 - 0.05, yb - 0.05], z: H }], mount: 'floor', clearance: { front: 0.8, back: 0.8, side: 0 } };
      }
      default: {
        // the garment conveyor: an oval rail on posts at the ends, garments in bags on hangers
        const rz = H - 0.04, ry = D / 2 - 0.1, L = W / 2 - ry - 0.04, kRail = lin(0xc8ccd0), n = N(8, 4);
        const loop = [];
        const ns = hi ? Math.max(1, Math.ceil((2 * L) / 0.15)) : 1;
        for (const [cx, a0] of [[L, -Math.PI / 2], [-L, Math.PI / 2]]) {
          for (let i = 0; i <= n; i++) { const a = a0 + (Math.PI * i) / n; loop.push([cx + ry * Math.cos(a), ry * Math.sin(a), rz]); }
          // the straight run to the other end, split so its triangles are not slivers
          for (let i = 1; i < ns; i++) loop.push([cx - Math.sign(cx) * (2 * L * i) / ns, Math.sign(cx) * ry, rz]);
        }
        m.as('rail', 'chrome', () => K.sweepPath(m, loop, hi ? K.circle(0.02, 8) : [[-0.02, -0.02], [0.02, -0.02], [0.02, 0.02], [-0.02, 0.02]], kRail, [0, 0, 1], { closed: true, miter: !hi, smooth: hi }), { joint: true });
        // posts at the loop's two ends (under the rail), each on a foot
        for (const [x, j] of [[L + ry, 0], [-L - ry, 1]]) {
          rod('post.' + j, 'powder', [x, 0, 0.01], [x, 0, rz - 0.015], 0.03, lin(0x3a3c40), { n: N(10, 6) });
          box('post.' + j + '.foot', 'powder', x - 0.15, x + 0.15, -0.15, 0.15, 0, 0.015, N(0.004, 0), lin(0x3a3c40));
        }
        // the garments along both straight runs: a hook over the rail, the bag hanging under it
        const pitch = 0.09, nG = Math.max(2, Math.floor((2 * L - 0.2) / pitch));
        for (const [y, side] of [[-ry, 0], [ry, 1]]) for (let i = 0; i < nG; i++) {
          if (!hi || R() < 0.15) continue;
          const x = -L + 0.1 + i * pitch, gl = 0.75 + R() * 0.45, kG = lin(pick([0x2a2c30, 0x3a4a6a, 0xd8d4cc, 0x6a2a2a, 0x2a4a3a, 0xc8b89a], R));
          rod('hook.' + side + '.' + i, 'chrome', [x, y, rz + 0.018], [x, y, rz - 0.05], 0.003, kRail, { n: 4 });
          F.garments.hang(m, 'garment.' + side + '.' + i, [x, y, rz], [0, 1, 0], ['shirt', 'suit', 'dress', 'shirt', 'coat', 'trousers'][(i * 5 + side * 2) % 6], kG, { rr: 0.018, len: gl + 0.09, hw: 0.232, t: 0.024, seed: i + side * 50, bag: i % 4 !== 1, near: i === 0 || i === nG - 1 });
        }
        if (!hi) for (const [y, side] of [[-ry, 0], [ry, 1]]) box('garment.' + side, 'fabric', -L + 0.08, L - 0.08, y - 0.25, y + 0.25, rz - 1.1, rz - 0.012, 0, lin(0x3a4a6a));
      }
    }
    return { probes, mount: 'floor', clearance: { front: 0.9, back: 0, side: 0 } };
  }

  // the dry-cleaning machine: an enclosed cabinet on a dark skid, the round loading door (bezel,
  // window, hinge block, latch) low on its left, the control panel (screen, buttons, emergency
  // stop) high on its right, the button trap below it, a louvered vent and an accent band; behind
  // it on the skid the solvent tank (its sight gauges on the back), the still standing on the tank
  // at the right, the filter canister at the left, and the pipes back into the cabinet
  function buildDrycleaner(s, hi, m, T, probes) {
    const N = (a, b) => (hi ? a : b), { box, lathe, rod, knob } = T, kDark = T.kDark;
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kB = lin(s.colors.body), kS = lin(0xd0d4d6), kA = lin(s.colors.accent), sharp = { as: { sharp: true } };
    const cd = D - 0.5, yk = yf + cd, zc = H - 0.16, zk = 0.8;
    box('plinth', 'powder', x0 + 0.02, x1 - 0.02, yf + 0.03, yb - 0.02, 0, 0.06, N(0.004, 0), kDark);
    box('cabinet', 'powder', x0, x1, yf, yk, 0.06, zc, N(0.012, 0), kB);
    box('cabinet.band', 'powder', x0 + 0.012, x1 - 0.012, yf - 0.003, yf, zc - 0.11, zc - 0.06, 0, kA, sharp);
    box('vent', 'iron', x0 + 0.1, x0 + 0.7, yf - 0.004, yf, zc - 0.36, zc - 0.18, 0, kDark, sharp);
    if (hi) for (let z = zc - 0.34; z < zc - 0.2; z += 0.035) box('vent.slat', 'powder', x0 + 0.11, x0 + 0.69, yf - 0.01, yf - 0.004, z, z + 0.012, 0, kB, sharp);
    // the loading door
    const dr = 0.34, dx = x0 + 0.58, dz = 0.92;
    lathe('door', 'stainless', [dx, yf, dz], [0, -1, 0], [[0, dr], [0.03, dr - 0.006], [0.05, dr - 0.05], [0.056, dr * 0.72]], N(40, 12), kS);
    lathe('door.glass', 'glass', [dx, yf - 0.054, dz], [0, -1, 0], [[0, dr * 0.73], [0.012, dr * 0.7], [0.02, dr * 0.6]], N(32, 10), lin(0xd8e8e8), { as: { solid: false } });
    box('door.hinge', 'stainless', dx - dr - 0.06, dx - dr + 0.012, yf - 0.035, yf, dz - 0.1, dz + 0.1, N(0.006, 0), kS);
    box('door.handle', 'stainless', dx + dr - 0.015, dx + dr + 0.04, yf - 0.06, yf - 0.03, dz - 0.05, dz + 0.05, N(0.006, 0), kS);
    if (hi) box('door.handle.grip', 'rubber', dx + dr, dx + dr + 0.06, yf - 0.08, yf - 0.06, dz - 0.04, dz + 0.04, 0.006, kDark);
    // the control panel, the emergency stop, the button trap
    const px0 = x1 - 0.6, px1 = x1 - 0.08;
    box('panel', 'plastic', px0, px1, yf - 0.03, yf, 1.1, 1.55, N(0.006, 0), lin(0x2a2c30));
    box('panel.screen', 'screen', px0 + 0.06, px0 + 0.32, yf - 0.033, yf - 0.03, 1.3, 1.5, 0, lin(0x2a5a7a), sharp);
    if (hi) for (let i = 0; i < 6; i++) knob('panel.button.' + i, px0 + 0.38 + (i % 2) * 0.05, yf - 0.03, 1.48 - Math.floor(i / 2) * 0.06, lin([0xe8e4da, 0x2a8a4a, 0xe8b81a][i % 3]), 0.012);
    lathe('panel.stop', 'plastic', [px1 - 0.08, yf - 0.03, 1.2], [0, -1, 0], [[0, 0.022], [0.02, 0.022], [0.024, 0.034], [0.042, 0.03]], N(16, 6), lin(0xc82a2a));
    lathe('trap', 'stainless', [x1 - 0.36, yf, 0.42], [0, -1, 0], [[0, 0.13], [0.03, 0.125], [0.04, 0.11]], N(28, 8), kS);
    if (hi) box('trap.handle', 'iron', x1 - 0.44, x1 - 0.28, yf - 0.06, yf - 0.035, 0.41, 0.43, 0.004, kDark);
    // behind: the tank, its sight gauges, the still, the filter and the pipes
    box('tank', 'stainless', x0 + 0.05, x1 - 0.05, yk, yb - 0.03, 0.06, zk, N(0.008, 0), kS);
    for (const [x, j] of [[x0 + 0.35, 0], [x0 + 0.55, 1]]) {
      rod('tank.gauge.' + j, 'glass', [x, yb - 0.021, 0.16], [x, yb - 0.021, 0.68], 0.008, lin(0xc8e0d8), { n: N(10, 4) });
      if (hi) for (const [z, q] of [[0.16, 0], [0.68, 1]]) lathe('tank.gauge.' + j + '.fit.' + q, 'brass', [x, yb - 0.032, z], [0, 1, 0], [[0, 0.014], [0.022, 0.014]], 10, lin(0xc9a14a));
    }
    const yS = (yk + yb) / 2, rS = Math.min(0.2, (yb - yk) / 2 - 0.03), xs = x1 - 0.32, hs = H - zk;
    lathe('still', 'stainless', [xs, yS, zk], [0, 0, 1], [[0, rS], [hs - 0.12, rS], [hs - 0.04, rS * 0.75], [hs, rS * 0.35]], N(32, 10), kS);
    if (hi) m.as('still.flange', 'stainless', () => K.revolve(m, [xs + 0.00003, yS + 0.00003, zk + 0.45], [0, 0, 1], [[0, rS + 0.012], [0.035, rS + 0.012], [0.035, rS - 0.004], [0, rS - 0.004], [0, rS + 0.012]], 32, kS, [false, false]), { joint: true });
    const xF = x0 + 0.3, rF = Math.min(0.14, rS);
    lathe('filter', 'powder', [xF, yS, zk], [0, 0, 1], [[0, rF], [0.62, rF], [0.7, rF * 0.7], [0.74, rF * 0.3]], N(24, 8), kA);
    rod('pipe.0', 'stainless', [xs, yS - rS + 0.01, zc - 0.3], [xs, yk - 0.01, zc - 0.3], 0.03, kS, { n: N(12, 6) });
    rod('pipe.1', 'stainless', [xF, yS - rF + 0.01, 1.3], [xF, yk - 0.01, 1.3], 0.025, kS, { n: N(12, 6) });
    rod('pipe.2', 'stainless', [xF + rF - 0.01, yS, 1.0], [xs - rS + 0.01, yS, 1.0], 0.025, kS, { n: N(12, 6) });
    return { probes, mount: 'floor', clearance: { front: 0.9, back: 0.9, side: 0.3 } };
  }

  // the laundry cart: a chrome frame on four casters, its basket either chrome wire (a grid floor,
  // wires up the sides between the rims) or canvas hung in the frame; laundry in it, often; with a
  // rack (shelf yes) two uprights from the end rims carry a hanging rail with empty wire hangers
  function buildCart(s, hi, m, T, probes) {
    const N = (a, b) => (hi ? a : b), { box, lathe, rod } = T, R = F.rng(s.colors.seed | 0);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const kC = lin(0xd8dadc), kRub = T.kRub, rack = s.shelf === 'yes', canvas = R() < (s.style === 'cleaners' ? 0.6 : 0.3);
    const zt = rack ? 0.88 : H, zf = 0.11, zb = 0.14, ax = [x0 + 0.02, x1 - 0.02], ay = [yf + 0.02, yb - 0.02];
    // the casters and the frame (an outline of tube, two cross members over the casters)
    const cy = [yf + 0.06, yb - 0.06];
    let ci = 0;
    for (const x of [x0 + 0.07, x1 - 0.07]) for (const y of cy) {
      if (!hi) box('caster.' + ci, 'rubber', x - 0.035, x + 0.035, y - 0.035, y + 0.035, 0, zf + 0.002, 0, kRub, { as: { sharp: true } });
      else {
        lathe('caster.' + ci, 'rubber', [x, y, 0], [0, 0, 1], [[0, 0.03], [0.012, 0.038], [0.06, 0.038], [0.075, 0.03]], 12, kRub);
        box('caster.' + ci + '.fork', 'chrome', x - 0.03, x + 0.03, y - 0.025, y + 0.025, 0.074, zf + 0.002, 0.004, kC);
      }
      ci++;
    }
    for (const y of cy) box('frame.cross.' + (y < 0 ? 0 : 1), 'chrome', ax[0], ax[1], y - 0.012, y + 0.012, zf, zf + 0.024, N(0.004, 0), kC);
    for (const [y, j] of [[ay[0], 0], [ay[1], 1]]) rod('frame.side.' + j, 'chrome', [ax[0], y, zb], [ax[1], y, zb], 0.006, kC, { n: N(8, 4) });
    for (const [x, j] of [[ax[0], 0], [ax[1], 1]]) rod('frame.end.' + j, 'chrome', [x, ay[0], zb], [x, ay[1], zb], 0.006, kC, { n: N(8, 4) });
    let pi = 0;
    for (const x of ax) for (const y of ay) rod('frame.post.' + pi++, 'chrome', [x, y, zf + 0.012], [x, y, zt - 0.012], 0.011, kC, { n: N(10, 6) });
    const zr = zt - 0.012;
    rod('frame.rim.0', 'chrome', [ax[0], ay[0], zr], [ax[1], ay[0], zr], 0.012, kC, { n: N(10, 6) });
    rod('frame.rim.1', 'chrome', [ax[0], ay[1], zr], [ax[1], ay[1], zr], 0.012, kC, { n: N(10, 6) });
    rod('frame.rim.2', 'chrome', [ax[0], ay[0], zr], [ax[0], ay[1], zr], 0.012, kC, { n: N(10, 6) });
    rod('frame.rim.3', 'chrome', [ax[1], ay[0], zr], [ax[1], ay[1], zr], 0.012, kC, { n: N(10, 6) });
    // the basket
    let zFloor = zb + 0.006;
    if (!hi) box('basket', canvas ? 'fabric' : 'chrome', ax[0], ax[1], ay[0], ay[1], zb, zr, 0, canvas ? lin(s.colors.canvas) : kC, { as: { sharp: true, solid: false } });
    else if (canvas) {
      T.openBox('basket', 'fabric', ax[0] + 0.012, ax[1] - 0.012, ay[0] + 0.012, ay[1] - 0.012, zb - 0.006, zr, lin(s.colors.canvas), { t: 0.006, floorT: 0.006, r: 0.002 });
      zFloor = zb;
    } else {
      const wr = 0.0025, step = 0.06;
      // the floor grid along x, then wires up all four sides, then a middle band
      for (let y = ay[0] + 0.05, i = 0; y < ay[1] - 0.02; y += 0.05, i++) rod('basket.floor.' + i, 'chrome', [ax[0], y, zb + 0.0035], [ax[1], y, zb + 0.0035], wr, kC, { n: 6 });
      let k = 0;
      for (const y of ay) for (let x = ax[0] + step; x < ax[1] - 0.02; x += step) rod('basket.w.' + k++, 'chrome', [x, y, zb], [x, y, zr], wr, kC, { n: 6 });
      for (const x of ax) for (let y = ay[0] + step; y < ay[1] - 0.02; y += step) rod('basket.w.' + k++, 'chrome', [x, y, zb], [x, y, zr], wr, kC, { n: 6 });
      const zm = (zb + zr) / 2;
      for (const [a, b, j] of [[[ax[0], ay[0], zm], [ax[1], ay[0], zm], 0], [[ax[0], ay[1], zm], [ax[1], ay[1], zm], 1], [[ax[0], ay[0], zm], [ax[0], ay[1], zm], 2], [[ax[1], ay[0], zm], [ax[1], ay[1], zm], 3]]) rod('basket.band.' + j, 'chrome', a, b, 0.004, kC, { n: 6 });
      zFloor = zb + 0.006;
    }
    // laundry in it, often
    if (hi && R() < 0.6) {
      const COL = [0xe8e4da, 0x3a5a8a, 0xc83a2a, 0x6a8a5a, 0xd8b84a, 0x8a8a8e];
      const lw = (ax[1] - ax[0]) * 0.8, ld = (ay[1] - ay[0]) * 0.75, lh = Math.min(0.22, (zr - zFloor) * 0.4);
      box('load.0', 'fabric', -lw / 2, lw / 2, -ld / 2, ld / 2, zFloor, zFloor + lh, 0.04, lin(pick(COL, R)));
      box('load.1', 'fabric', -lw * 0.35, lw * 0.15, -ld * 0.3, ld * 0.35, zFloor + lh, zFloor + lh + 0.1, 0.035, lin(pick(COL, R)));
    }
    // the rack: uprights off the end rims, the rail, empty hangers
    if (rack) {
      const zR = H - 0.012;
      for (const [x, j] of [[ax[0], 0], [ax[1], 1]]) rod('rack.' + j, 'chrome', [x, 0, zr], [x, 0, zR], 0.012, kC, { n: N(10, 6) });
      rod('rack.rail', 'chrome', [ax[0], 0, zR], [ax[1], 0, zR], 0.012, kC, { n: N(10, 6) });
      if (hi) {
        const nh = 3 + Math.floor(R() * 3), hw = Math.min(0.2, D / 2 - 0.03);
        for (let i = 0; i < nh; i++) {
          const x = ax[0] + 0.08 + ((ax[1] - ax[0] - 0.16) * (i + 0.5)) / nh, nm = 'rack.hanger.' + i, zs = H - 0.06, zbar = H - 0.15;
          rod(nm, 'chrome', [x, 0, H - 0.003], [x, 0, zs], 0.0025, kC, { n: 6 });
          rod(nm + '.l', 'chrome', [x, 0, zs], [x, -hw, zbar], 0.0025, kC, { n: 6 });
          rod(nm + '.r', 'chrome', [x, 0, zs], [x, hw, zbar], 0.0025, kC, { n: 6 });
          rod(nm + '.bar', 'chrome', [x, -hw, zbar], [x, hw, zbar], 0.0025, kC, { n: 6 });
        }
      }
    }
    probes[0] = { name: 'height', size: 'h', value: H, range: LK.cart.h(s) };
    return { probes, mount: 'floor', clearance: { front: 0.4, back: 0.4, side: 0.2 } };
  }

  // the washer island's bulkhead: a plinth (tiled, a stainless nosing along its long top edges, or
  // all stainless) the two rows of washers stand on, the chase down its middle between the rows
  // with its cap, screwed access panels along the top of both long faces and on both ends
  function buildBulkhead(s, hi, m, T, probes) {
    const N = (a, b) => (hi ? a : b), { box, lathe } = T, R = F.rng(s.colors.seed | 0);
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const ph = [0.2, 0.25, 0.3][Math.floor(R() * 3)], tile = R() < 0.55, cw = D - 1.6, kS = lin(0xd0d4d6);
    const kT = tile ? lin(pick([0x8a4a3a, 0x9aa0a6, 0xe8e4dc, 0x3a3c40], R)) : kS, cMat = s.colors.chase === 0xc8ccd0 ? 'stainless' : 'gloss', kCh = lin(s.colors.chase);
    box('plinth', tile ? 'walltile.square' : 'stainless', x0, x1, yf, yb, 0, ph, N(0.006, 0), kT);
    for (const [a, b, j] of [[yf - 0.004, yf, 0], [yb, yb + 0.004, 1]]) box('nosing.' + j, 'stainless', x0 + 0.004, x1 - 0.004, a, b, ph - 0.04, ph - 0.001, 0, kS, { as: { sharp: true } });
    box('chase', cMat, x0, x1, -cw / 2, cw / 2, ph, H - 0.02, N(0.006, 0), kCh);
    box('chase.cap', 'stainless', x0, x1, -cw / 2 - 0.012, cw / 2 + 0.012, H - 0.02, H, N(0.004, 0), kS);
    // the access panels: along both long faces above the washers, and on the ends
    const n = Math.max(1, Math.round(W / 1.2)), pw = W / n, kPn = kCh.map((v) => v * 0.93), sharp = { as: { sharp: true } };
    const screw = (nm, p, dir) => lathe(nm, 'stainless', p, dir, [[0, 0.007], [0.004, 0.0055]], 8, kS);
    let k = 0;
    for (const [y0, y1, dir] of [[-cw / 2 - 0.004, -cw / 2, -1], [cw / 2, cw / 2 + 0.004, 1]]) for (let i = 0; i < n; i++, k++) {
      const a = x0 + i * pw + 0.02, b = x0 + (i + 1) * pw - 0.02, za = H - 0.27, zb = H - 0.05, nm = 'panel.' + k;
      box(nm, cMat, a, b, y0, y1, za, zb, 0, kPn, sharp);
      if (hi) { let q = 0; for (const x of [a + 0.03, b - 0.03]) for (const z of [za + 0.03, zb - 0.03]) screw(nm + '.screw.' + q++, [x, dir < 0 ? y0 : y1, z], [0, dir, 0]); }
    }
    for (const [x0e, x1e, dir] of [[x0 - 0.004, x0, -1], [x1, x1 + 0.004, 1]]) {
      const ya = -cw / 2 + 0.04, yb2 = cw / 2 - 0.04, za = ph + 0.06, zb = H - 0.08, nm = 'panel.' + k++;
      box(nm, cMat, x0e, x1e, ya, yb2, za, zb, 0, kPn, sharp);
      if (hi) { let q = 0; for (const y of [ya + 0.03, yb2 - 0.03]) for (const z of [za + 0.03, zb - 0.03]) screw(nm + '.screw.' + q++, [dir < 0 ? x0e : x1e, y, z], [dir, 0, 0]); }
    }
    if (hi) {
      // below them on both faces: the lower covers in their battens, the louvers that let the heat of
      // the pipes out, a hot, a cold and a drain stub to each washer, the outlet it plugs into
      const kD = lin(0x26282b), dk = kCh.map((v) => v * 0.62), kH = lin(0xb42a26), kB = lin(0x2a5a9a), kW = lin(0xf0f0ea), kC = lin(0xdfe3e5);
      const zl = ph + 0.035, zu = H - 0.31, zm = (zl + zu) / 2;
      for (const e of [-1, 1]) {
        const y = (e * cw) / 2, on = (nm, mt, a, b, v0, v1, z0, z1, kk, r = 0) => box(nm, mt, a, b, Math.min(y + e * v0, y + e * v1), Math.max(y + e * v0, y + e * v1), z0, z1, r, kk, r ? undefined : sharp);
        on('chase.rail', 'stainless', x0 + 0.004, x1 - 0.004, -0.002, 0.007, zu + 0.006, zu + 0.026, kS);
        for (let i = 0; i < n; i++) {
          const a = x0 + i * pw, b = a + pw, half = pw / 2;
          if (i) on('chase.batten', 'stainless', a - 0.014, a + 0.014, -0.0035, 0.0088, zl, H - 0.022, kS);
          on('chase.joint', 'iron', a + half - 0.004, a + half + 0.004, -0.004, 0.0022, zl, zu, dk);
          for (const q of [0.25, 0.75]) {
            const u = a + pw * q, hot = q < 0.5 ? -1 : 1; void hot;
            [[-0.13, kH], [-0.05, kB]].forEach(([d, kk]) => { lathe('valve', 'chrome', [u + d, y - e * 0.002, zu - 0.09], [0, e, 0], [[0, 0.026], [0.006, 0.026], [0.009, 0.016], [0.02, 0.016]], 14, kC); lathe('valve.ring', 'gloss', [u + d, y + e * 0.017, zu - 0.09], [0, e, 0], [[0, 0.012], [0.006, 0.011]], 12, kk); });
            lathe('drain', 'rubber', [u + 0.05, y - e * 0.002, zu - 0.1], [0, e, 0], [[0, 0.036], [0.008, 0.036], [0.012, 0.028], [0.022, 0.028]], 16, kD);
            on('outlet', 'plastic', u + 0.115, u + 0.185, -0.002, 0.007, zu - 0.15, zu - 0.04, kW, 0.002);
            for (const z of [zu - 0.128, zu - 0.083]) on('outlet.hole', 'plastic', u + 0.135, u + 0.165, 0.005, 0.0095, z, z + 0.022, kD);
            for (let j = 0; j < 5; j++) on('louver', cMat, u - 0.16, u + 0.16, -0.002, 0.009, zl + 0.1 + j * 0.034, zl + 0.112 + j * 0.034, dk);
            for (const [p, z] of [[u - 0.24, zl + 0.05], [u + 0.24, zl + 0.05]]) screw('chase.screw', [p, y - e * 0.0005, z], [0, e, 0]);
          }
        }
      }
      void zm;
      // on each end: the shutoffs behind their little door, a hose bib with its coil
      for (const e of [-1, 1]) {
        const x = e < 0 ? x0 - 0.004 : x1 + 0.004, on = (nm, mt, a, b, v0, v1, z0, z1, kk, r = 0) => box(nm, mt, Math.min(x + e * v0, x + e * v1), Math.max(x + e * v0, x + e * v1), a, b, z0, z1, r, kk, r ? undefined : sharp);
        const w = Math.min(0.17, cw / 2 - 0.09), z1 = H - 0.13;
        for (const [a, b, z, t] of [[-w, w, z1 - 0.3, 0.012], [-w, w, z1 - 0.012, 0.012]]) on('hatch', 'stainless', a, b, -0.002, 0.006, z, z + t, kS);
        for (const u of [-w, w - 0.012]) on('hatch', 'stainless', u, u + 0.012, -0.002, 0.006, z1 - 0.2881, z1 - 0.0119, kS);
        lathe('hatch.lock', 'chrome', [x - e * 0.001, w - 0.05, z1 - 0.15], [e, 0, 0], [[0, 0.014], [0.01, 0.012]], 12, kC);
        on('hatch.tag', 'gloss', -w + 0.03, 0.02, -0.002, 0.004, z1 - 0.12, z1 - 0.05, lin(0xe0b020)); on('hatch.tag', 'gloss', -w + 0.045, 0.005, 0.002, 0.0065, z1 - 0.095, z1 - 0.082, kD); on('hatch.tag', 'gloss', -w + 0.045, -0.02, 0.002, 0.0065, z1 - 0.074, z1 - 0.066, kD);
        for (let j = 0; j < 7; j++) on('louver', cMat, -w, w, -0.002, 0.009, ph + 0.13 + j * 0.036, ph + 0.142 + j * 0.036, dk);
      }
    }
    probes.push({ name: 'deck', x: 0, y: yf + 0.3, range: [0.2, 0.3] });
    return {
      probes, mount: 'floor', clearance: { front: 1.5, back: 1.5, side: 0.3 },
      surfaces: [{ rect: [x0 + 0.03, yf + 0.03, x1 - 0.03, -cw / 2 - 0.03], z: ph }, { rect: [x0 + 0.03, cw / 2 + 0.03, x1 - 0.03, yb - 0.03], z: ph }],
    };
  }
})();
