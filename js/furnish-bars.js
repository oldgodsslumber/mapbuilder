// Bars for the furniture catalog (FURNITURE_GUIDE.md 6.5; section 14.1, family 7): the front bar, a run
// straight, L, horseshoe (U) or island, each side a die wall (the customer face: panelled, tufted,
// tile, corrugated metal or half logs), a bar top with knee room over the customers (wood, zinc or
// stone, a padded armrest or not), a foot rail, and on the staff side the underbar at 0.84 m (cooler
// doors, or stations of ice well, speed rail and sink), with a tap tower on the top. Customers toward
// -y on the main run. Loads after js/furnish-equipment.js (it borrows F.kitTools).
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish, K = MB.meshkit;
  const { lin, add, sub, scl, unit, rbox, tube, rrect, sweepPath, circle } = K;
  const pick = F.pick;
  const SPECIES_STAIN = { oak: ['natural', 'honey', 'espresso'], walnut: ['walnut'], maple: ['maple', 'honey'], cherry: ['cherry'], pine: ['natural', 'honey'], hinoki: ['hinoki'] };
  const HANDLE = [0x1e1e20, 0xb82a26, 0x2a5ab0, 0xc89a3a, 0x2a7a3a, 0xe8e2d4, 0x6a3a8a, 0x8a5a2a];
  // the run's length round the plan (for the budget)
  const runOf = (s) => s.length + ({ straight: 0, L: 1, U: 2, island: 2 }[s.plan] || 0) * s.side + (s.plan === 'island' ? s.length : 0);

  F.family({
    id: 'bar', name: 'Bars', kind: 'bar',
    budget: (s) => ({ l0: Math.round(8500 * runOf(s) + (s.taps === 'tower' ? 3000 : 0) + (s.well && s.well !== 'none' ? 1500 : 0) + 2000), l1: Math.round(350 * runOf(s) + 400 + (s.well && s.well !== 'none' ? 100 : 0)) }),
    slots: {
      plan: ['straight', 'L', 'U', 'island'],
      front: ['panelled', 'tufted', 'tile', 'corrugated', 'log', 'boards', 'slats'], // (boards: plain wide ones, edge to edge; slats: narrow uprights over a dark ground)
      top: ['wood', 'zinc', 'granite', 'marble'],
      armrest: ['none', 'padded'],
      rail: ['brass', 'steel', 'wood'],
      under: ['coolers', 'stations'],
      taps: ['none', 'tower'],
      species: ['oak', 'walnut', 'maple', 'cherry', 'pine', 'hinoki'],
      well: ['none', 'left', 'right'], // (a service well at that end of the main run: no rail or armrest, a rail gap, a mat)
    },
    dims: {
      length: (s) => (s.plan === 'island' ? [5.2, 6.4] : s.plan === 'U' ? [3.0, 4.8] : [s.well && s.well !== 'none' ? 2.4 : 1.8, 4.8]), // (a well leaves at least 1.2 m for stools) // the main run, outside to outside (a U keeps an aisle between its underbars; an island its liquor display too, with an aisle round it)
      side: (s) => (s.plan === 'straight' ? [1.2, 1.2] : s.plan === 'island' ? [4.4, 5.0] : s.plan === 'L' ? [1.6, 4.8] : [1.6, 2.8]), // each side run, outside to outside (an L's as long as its main run: one of them along the wall)
      topH: [1.04, 1.1],
      handles: (s) => (s.taps === 'tower' ? [2, 8.99] : [2, 2]),
      wellW: (s) => (s.well && s.well !== 'none' ? [0.9, 1.2] : [1.05, 1.05]), // (the service well's length along the run)
    },
    rules(s) {
      const out = [], def = (k) => s[k] !== undefined;
      if (def('front') && def('top')) {
        if (s.front === 'log' && s.top !== 'wood') out.push('a log front has a wood top');
        if (s.front === 'corrugated' && (s.top === 'marble' || s.top === 'granite')) out.push('a tin front has a wood or zinc top');
        if (s.front === 'tufted' && s.top === 'zinc') out.push('a tufted front has a wood or stone top');
      }
      if (def('armrest') && def('top') && s.armrest === 'padded' && s.top === 'zinc') out.push('a zinc top has a bare edge');
      if (def('well') && def('plan') && s.well !== 'none' && (s.plan === 'U' || s.plan === 'island')) out.push('a U or an island bar has no free end for a service well');
      if (def('well') && def('plan') && s.well === 'left' && s.plan === 'L') out.push("an L's service well is at its free (right) end");
            return out;
    },
    styles: {
      tavern: { front: ['panelled'], top: ['wood'], rail: ['brass'], taps: ['tower'], plan: ['straight', 'L'], species: ['oak', 'walnut', 'cherry'], well: ['none'] },
      pub: { front: ['panelled', 'tufted'], top: ['wood'], armrest: ['padded', 'none'], rail: ['brass'], taps: ['tower'], plan: ['straight', 'L', 'U'], species: ['oak', 'walnut'], well: ['none'] },
      dive: { front: ['corrugated', 'tile', 'panelled'], top: ['wood', 'zinc'], armrest: ['none'], rail: ['steel'], plan: ['straight', 'L'], species: ['pine', 'oak'], well: ['none'] },
      saloon: { front: ['log', 'panelled'], top: ['wood'], armrest: ['none'], rail: ['brass'], plan: ['straight', 'L'], species: ['pine', 'oak'], well: ['none'] },
      supperclub: { front: ['tufted', 'panelled'], top: ['wood', 'marble'], armrest: ['padded'], rail: ['brass'], plan: ['U', 'island'], species: ['walnut', 'cherry'], well: ['none'] },
      cantina: { species: ['oak', 'walnut', 'maple', 'cherry', 'pine'], front: ['tile'], top: ['wood', 'granite'], armrest: ['none'], rail: ['steel', 'brass'], plan: ['straight', 'L'], well: ['none'] },
      sports: { species: ['oak', 'walnut', 'maple', 'cherry', 'pine'], front: ['panelled', 'tile'], top: ['granite', 'wood'], rail: ['steel'], taps: ['tower'], plan: ['island', 'U', 'L'], well: ['none'] },
      // (a plain Japanese counter, pale or dark, with a wooden foot rail; a snack bar's padded one; a
      // modern bar in slats and stone)
      counter: { front: ['boards', 'slats'], top: ['wood'], armrest: ['none'], rail: ['wood', 'steel'], plan: ['straight', 'L'], species: ['hinoki', 'oak', 'walnut', 'maple'], taps: ['none', 'tower'], well: ['none'] },
      snack: { front: ['tufted', 'boards', 'slats'], top: ['wood', 'marble'], armrest: ['padded', 'none'], rail: ['brass'], plan: ['straight', 'L'], species: ['walnut', 'cherry', 'maple'], taps: ['none'], well: ['none'] },
      modern: { front: ['slats', 'boards', 'tile'], top: ['granite', 'marble', 'wood'], armrest: ['none'], rail: ['steel', 'brass'], plan: ['straight', 'L', 'U', 'island'], species: ['walnut', 'oak', 'maple'], well: ['none'] },
    },
    palette(s, r) {
      return {
        wood: F.STAIN[pick(SPECIES_STAIN[s.species] || ['natural'], r)],
        cover: pick(F.COVER.leather.concat([0x5e1e1c, 0x1e3a2a]), r),
        stone: s.top === 'marble' ? pick([0xf2f0ea, 0xe8e4dc, 0x2a2a2c], r) : pick([0x3a3836, 0x8a8580, 0x5a4a3e], r),
        tile: Math.floor(r() * 4),
        handles: Math.floor(r() * 1e9),
      };
    },
    details(s) {
      return ['top', 'die', 'kick', 'rail', 'rail.bracket', 'underbar', s.front === 'panelled' && 'panel', s.front === 'tufted' && 'button', s.front === 'log' && 'log', s.front === 'boards' && 'board', s.front === 'slats' && 'slat',
        s.front === 'corrugated' && 'rib', s.armrest === 'padded' && 'armrest', s.under === 'coolers' && 'cooler.door', s.under === 'stations' && 'well', s.under === 'stations' && 'sink',
        s.under === 'stations' && 'speedrail', s.taps === 'tower' && 'tap', s.taps === 'tower' && 'tap.handle', s.taps === 'tower' && 'drip', s.plan === 'island' && 'hatch', s.well !== 'none' && 'service.rail', s.well !== 'none' && 'service.mat'];
    },
    build: (s, lod, m) => buildBar(s, lod, m),
  });

  function buildBar(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { lathe, rod } = T, rnd = F.rng(s.colors.handles | 0);
    const H = s.topH, topT = s.top === 'wood' ? 0.045 : s.top === 'zinc' ? 0.04 : 0.03, under = H - topT;
    const kH = 0.1, kick = 0.07, dieD = 0.14, ov = 0.25, Dt = 0.32, D = 0.95, uz = 0.84; // die face at v = 0; the top from -ov to Dt; the underbar to D
    const kWood = lin(s.colors.wood), kSteel = lin(0xd8dadc), kDark = lin(0x1e1e20), kCover = lin(s.colors.cover);
    const wood = s.species, wd = (dir) => ({ grain: dir });
    const topMat = s.top === 'wood' ? wood : s.top === 'zinc' ? 'aluminum' : s.top;
    const kTop = s.top === 'wood' ? kWood : s.top === 'zinc' ? lin(0x8a9094) : lin(s.colors.stone);
    const frontMat = s.front === 'tile' ? `floor.tile.${s.colors.tile}` : s.front === 'corrugated' ? 'aluminum' : s.front === 'tufted' ? 'leather' : wood;
    const railMat = s.rail === 'brass' ? 'brass' : s.rail === 'wood' ? s.species : 'stainless', kRail = s.rail === 'brass' ? lin(0xc9a14a) : s.rail === 'wood' ? kWood : kSteel;
    const brMat = s.rail === 'wood' ? 'iron' : railMat, kBr = s.rail === 'wood' ? kDark : kRail; // (a wooden rail stands on iron brackets)
    const sharp = { as: { sharp: true } };
    const A = s.length, B = s.side, x0 = -A / 2, x1 = A / 2, y0 = -(s.plan === 'straight' ? D : B) / 2, y1 = s.plan === 'straight' ? D / 2 : B / 2;
    const L = s.plan !== 'straight', U = s.plan === 'U' || s.plan === 'island', I = s.plan === 'island';
    const collide = [], surfaces = [], probes = [];
    // the service well: at one end of the main run (u from 0 at x0), no rail or armrest along it
    const wl = s.well === 'left' || s.well === 'right' ? s.wellW : 0, wSg = s.well === 'right' ? 1 : s.well === 'left' ? -1 : 0;
    const wellU = wSg > 0 ? [A - wl, A] : wSg < 0 ? [0, wl] : null;
    // ---- segments on right-handed frames: u along the run, v from the die's face (0) to the staff
    // side, w up. Each: { o, u, v, len, cornerA, cornerB (an outside corner at u 0 / at len: the
    // die's end there takes the front's material), topA, topB (the top's run), backA, backB (the
    // underbar's run), hatch }
    const segs = [];
    let station = 0, bayNo = 0; const r9 = F.rng((s.colors.handles | 0) * 31 + Math.round(s.length * 1000)), coolLook = Math.floor(r9() * 3), topLook = Math.floor(r9() * 3); // (coolers: glass doors, steel ones, or by turns)
    const yEnd = I ? y1 - dieD : y1; // (where the side runs end: an island's back run closes them)
    // the main run along y0, customers -y
    segs.push({ o: [x0, y0, 0], u: [1, 0, 0], v: [0, 1, 0], len: A, cornerA: L, cornerB: U, topA: -(L ? ov : 0.03), topB: A + (U ? ov : 0.03), backA: L ? D : 0.02, backB: A - (U ? D : 0.02), freeA: !L, freeB: !U, name: '' });
    if (L) segs.push({ o: [x0, yEnd, 0], u: [0, -1, 0], v: [1, 0, 0], len: yEnd - (y0 + dieD), cornerA: I, cornerB: false, topA: I ? Dt - dieD : -0.03, topB: yEnd - (y0 + Dt), backA: I ? D - dieD : 0.02, backB: yEnd - (y0 + D), freeA: !I, freeB: false, name: 'side.0.' });
    if (U) segs.push({ o: [x1, y0 + dieD, 0], u: [0, 1, 0], v: [-1, 0, 0], len: yEnd - (y0 + dieD), cornerA: false, cornerB: I, topA: Dt - dieD, topB: yEnd - (y0 + dieD) + (I ? -(Dt - dieD) : 0.03), backA: D - dieD, backB: yEnd - (y0 + dieD) - (I ? D - dieD : 0.02), freeA: false, freeB: !I, hatch: I, name: 'side.1.' });
    if (I) segs.push({ o: [x1, y1, 0], u: [-1, 0, 0], v: [0, -1, 0], len: A, cornerA: true, cornerB: true, topA: -ov, topB: A + ov, backA: D, backB: A - D, freeA: false, freeB: false, name: 'back.' });

    function segment(g) {
      const v0 = m.pos.length;
      const P = (a, b, c) => add(add(add(g.o, scl(g.u, a)), scl(g.v, b)), [0, 0, c]);
      const W3 = [0, 0, 1], up9 = W3;
      // a box in the frame (long ones as bars, so they make no slivers)
      const cub = (name, mat, a0, a1, b0, b1, c0, c1, r, k, opts = {}) => m.as(name, mat, () => {
        const ha = (a1 - a0) / 2, hb = (b1 - b0) / 2, hc = (c1 - c0) / 2, C = P((a0 + a1) / 2, (b0 + b1) / 2, (c0 + c1) / 2);
        if (!hi) r = 0;
        const run = () => {
          if (Math.max(ha, hb, hc) * 2 > 0.25) {
            const E = [g.u, g.v, W3], Hh = [ha, hb, hc], ax = ha >= hb && ha >= hc ? 0 : hb >= hc ? 1 : 2;
            const side = ax === 2 ? 0 : 2, other = 3 - ax - side;
            const flat = Math.max(Hh[side], Hh[other]) > 8 * Math.min(Hh[side], Hh[other]);
            if (hi) F.bar(m, sub(C, scl(E[ax], Hh[ax])), add(C, scl(E[ax], Hh[ax])), E[side], Hh[side], Hh[other], flat ? 0 : r, k, hi);
            else { const n = Math.ceil((2 * Hh[ax]) / Math.min(2.4, Math.max(0.25, 300 * Math.min(Hh[side], Hh[other])))); if (n === 1) { rbox(m, C, g.u, ha, g.v, hb, W3, hc, 0, k); return; } sweepPath(m, Array.from({ length: n + 1 }, (_, i) => add(C, scl(E[ax], -Hh[ax] + (2 * Hh[ax] * i) / n))), rrect(Hh[side], Hh[other], 0, 0), k, E[side], { smooth: false }); }
          } else rbox(m, C, g.u, ha, g.v, hb, W3, hc, r, k);
        };
        if (opts.grain) K.wood(m, opts.grain, run); else run();
      }, Object.assign({ joint: true }, opts.as || {}));
      const nm = (x) => x + (g.name ? '.' + g.name.slice(0, -1) : ''), len = g.len, dEnd = g.hatch ? len - 0.7 : len; // (an island's hatch: the die stops short, the top goes on as a flap)
      const eA = g.freeA ? 0.02 : 0, eB = g.freeB && !g.hatch ? 0.02 : 0;
      // ---- the kick, the die, its finished ends
      cub(nm('kick'), 'vinyl', 0.003 + (g.cornerA ? kick : 0), dEnd - 0.003 - (g.cornerB ? kick : 0), kick, dieD - 0.003, 0, kH, 0, kDark, sharp);
      cub(nm('die'), wood, eA, dEnd - eB - (g.hatch ? 0.02 : 0), 0.02, dieD, kH, under + 0.001, 0, kWood, sharp);
      const t0 = m.count;
      cub(nm('die.face'), frontMat === 'leather' ? wood : frontMat, eA + (g.cornerA ? 0 : 0), dEnd - eB, 0, 0.02, kH, under, 0.002, frontMat === 'leather' ? kWood : hi && s.front === 'slats' ? kWood.map((v) => v * 0.3) : frontMat === wood ? kWood : frontMat === 'aluminum' ? lin(0xa8acb0) : lin(0xffffff), frontMat === wood ? wd([0, 0, 1]) : {});
      if (s.front === 'tile') for (let i = t0 * 6; i < m.uv.length; i++) m.uv[i] *= 3;
      for (const [free, a, j] of [[g.freeA, 0, 0], [g.freeB && !g.hatch, dEnd - 0.02, 1]]) if (free) cub(nm('die.end.' + j), wood, a, a + 0.02, 0, dieD, 0, under + 0.001, 0.002, kWood, wd([0, 0, 1]));
      if (g.hatch) cub(nm('die.end.1'), wood, dEnd - 0.02, dEnd, 0, D, 0, under + 0.001, 0.002, kWood, wd([0, 0, 1]));
      // ---- the front's treatment on the die face (from kH to the top's underside)
      const fa0 = eA + (g.cornerA ? 0.002 : 0), fa1 = dEnd - eB - (g.cornerB ? 0.002 : 0), fTop = under - 0.002;
      if (hi && s.front === 'panelled') {
        const bays = Math.max(1, Math.round((fa1 - fa0) / 0.6)), bw = (fa1 - fa0) / bays, fw = 0.07, pr = 0.016;
        const sx0 = (i) => (i === 0 ? fa0 : i === bays ? fa1 - fw : fa0 + i * bw - fw / 2), sx1 = (i) => sx0(i) + fw;
        for (let i = 0; i <= bays; i++) cub(nm('panel.stile.' + i), wood, sx0(i), sx1(i), -pr, 0, kH, fTop, 0.003, kWood, wd([0, 0, 1]));
        for (let i = 0; i < bays; i++) {
          const ra = sx1(i), rb = sx0(i + 1);
          cub(nm('panel.rail.' + i + '.0'), wood, ra, rb, -pr + 0.003, 0, kH + 0.002, kH + fw, 0.003, kWood, wd([1, 0, 0]));
          cub(nm('panel.rail.' + i + '.1'), wood, ra, rb, -pr + 0.003, 0, fTop - fw, fTop - 0.002, 0.003, kWood, wd([1, 0, 0]));
          const pa0 = ra + 0.012, pa1 = rb - 0.012, hv = (fTop - kH - 2 * fw) / 2 - 0.012;
          m.as(nm('panel.' + i), wood, () => K.wood(m, [0, 0, 1], () => F.slab(m, { o: P((pa0 + pa1) / 2, 0, (kH + fTop) / 2), u: g.u, v: W3, w: scl(g.v, -1) }, F.densify(rrect((pa1 - pa0) / 2, hv, 0, 0), 0.2), -0.002, 0.01, 0.004, kWood, { nE: 1, nT: 1, inset: 0.03 })), { joint: true });
        }
      } else if (s.front === 'tufted') {
        // a padded leather front between a wood base band and the top, buttoned in a diamond grid
        const z0 = kH + 0.08, hz = (fTop - 0.03 - z0) / 2, hu = (fa1 - fa0) / 2 - 0.004;
        cub(nm('die.band'), wood, fa0, fa1, -0.012, 0, kH, z0, 0.003, kWood, wd([1, 0, 0]));
        // (its middle nudged 0.03 mm off the checker's 0.1 mm weld grid: dims in half millimeters put
        // its corners on the grid's rounding line, where float noise splits one corner in two)
        m.as(nm('die.pad'), 'leather', () => F.slab(m, { o: P((fa0 + fa1) / 2 + 0.00003, 0, z0 + hz), u: g.u, v: W3, w: scl(g.v, -1) }, F.densify(rrect(hu, hz, 0.04, hi ? 3 : 1), hi ? 0.25 : 0.6), -0.002, 0.045, hi ? 0.02 : 0, kCover, { nE: hi ? 3 : 1, nT: 1, inset: hi ? 0.02 : 0 }), { joint: true });
        if (hi) {
          const nu = Math.max(2, Math.round((fa1 - fa0) / 0.16)), nv = Math.max(2, Math.round((2 * hz - 0.1) / 0.14));
          for (let r = 0; r < nv; r++) for (let q = 0; q < nu - (r % 2); q++) {
            const a = fa0 + ((fa1 - fa0) / nu) * (q + 0.5 + (r % 2) * 0.5), c = z0 + 0.07 + ((2 * hz - 0.14) * r) / Math.max(1, nv - 1);
            lathe(nm('button.' + r + '.' + q), 'leather', P(a, -0.04, c), scl(g.v, -1), [[0, 0.012], [0.007, 0.012], [0.01, 0.007]], 10, kCover.map((x) => x * 0.55));
          }
        }
      } else if (hi && s.front === 'corrugated') {
        // galvanized ribs, close-set, standing on the face
        const n = Math.floor((fa1 - fa0 - 0.02) / 0.036), st = (fa1 - fa0) / n;
        m.as(nm('rib'), 'aluminum', () => { for (let i = 0; i < n; i++) tube(m, P(fa0 + st * (i + 0.5), 0.004, kH + 0.005), P(fa0 + st * (i + 0.5), 0.004, fTop - 0.005), 0.012, 6, lin(0xa8acb0)); }, { joint: true });
      } else if (hi && (s.front === 'boards' || s.front === 'slats')) {
        const bd = s.front === 'boards', n = Math.max(2, Math.round((fa1 - fa0) / (bd ? 0.17 : 0.056))), st = (fa1 - fa0) / n, w = bd ? st - 0.003 : 0.03, out = bd ? 0.012 : 0.024; if (bd) g.joints = [fa0, st];
        for (let i = 0; i < n; i++) { const c = fa0 + st * (i + 0.5); cub(nm((bd ? 'board.' : 'slat.') + i), wood, c - w / 2, c + w / 2, -out, 0.001, kH + 0.002, fTop, bd ? 0.002 : 0, kWood, bd ? wd([0, 0, 1]) : { grain: [0, 0, 1], as: { sharp: true } }); }
      } else if (s.front === 'log') {
        // half-round logs laid along the face, seated into it
        const r = 0.065, n = Math.max(3, Math.floor((fTop - kH) / (2 * r - 0.006))), pitch = (fTop - kH - 2 * r) / (n - 1);
        // (L1: one block in the logs' outline; six-sided logs would meet flat on flat)
        if (!hi) cub(nm('log.0'), wood, fa0 + 0.01, fa1 - 0.01, -2 * r + 0.017, 0, kH, fTop, 0, kWood, wd(g.u));
        else for (let i = 0; i < n; i++) {
          const c = kH + r + pitch * i, sh = 1 + (rnd() - 0.5) * 0.1;
          K.wood(m, g.u, () => rod(nm('log.' + i), wood, P(fa0 + 0.01 + (i % 2) * 0.004, -r + 0.017, c), P(fa1 - 0.01 - (i % 2) * 0.004, -r + 0.017, c), r * Math.min(1, sh), kWood, { n: N(12, 6) }));
        }
      }
      // ---- the top
      const ta0 = g.topA, ta1 = g.hatch ? dEnd - 0.002 : g.topB;
      const topSlab = (name, qa0, qa1) => {
        // (L1: its long sides cut so its thin edge faces are no slivers. A top over 4.9 m is two
        // lengths with a seam: one slab's fan from its middle would make slivers at its ends)
        const er = s.top === 'wood' ? 0.008 : 0.004;
        const piece = (a0, a1) => {
          const out = F.densify([[a0, -ov], [a1, -ov], [a1, Dt], [a0, Dt]], hi ? 0.25 : Math.min(2.4, 150 * topT));
          const fn = () => F.slab(m, { o: g.o, u: g.u, v: g.v, w: W3 }, out, under, H, hi ? er : 0, kTop, { nE: hi ? 2 : 1, nT: 1 });
          if (s.top === 'wood') K.wood(m, g.u, fn); else fn();
        };
        // (the second length its own part: two closed slabs butted at the seam)
        if (qa1 - qa0 > 4.9) { const sm = qa0 + (qa1 - qa0) * 0.38; m.as(name, topMat, () => piece(qa0, sm), { joint: true }); m.as(name + '.seam', topMat, () => piece(sm, qa1), { joint: true }); }
        else m.as(name, topMat, () => piece(qa0, qa1), { joint: true });
      };
      topSlab(nm('top'), ta0, ta1);
      // (the customers' top: off the service well, which has its own)
      const sa = wellU && g === segs[0] && wSg < 0 ? wellU[1] : Math.max(ta0, 0), sb = wellU && g === segs[0] && wSg > 0 ? wellU[0] : Math.min(ta1, len);
      surfaces.push({ fr: g, rect: [sa + 0.06, -ov + 0.06, sb - 0.06, Dt - 0.06], z: H });
      if (g.hatch) {
        // the flap goes on over the gap: hinged to the run, brass hinges along the joint
        topSlab(nm('hatch.flap'), dEnd + 0.002, g.topB);
        if (hi) for (const b of [-ov + 0.08, Dt - 0.08]) cub(nm('hatch.hinge'), 'brass', dEnd - 0.02, dEnd + 0.022, b - 0.025, b + 0.025, H - 0.0005, H + 0.0035, 0.001, lin(0xc9a14a));
      }
      // ---- the underbar on the staff side: modules a bay, a work top at uz
      const b0 = g.backA, b1 = Math.min(g.backB, g.hatch ? dEnd - 0.02 : len), vb0 = dieD + 0.02;
      if (b1 - b0 > 0.4) {
        const bays = Math.max(1, Math.round((b1 - b0) / 0.6)), bw = (b1 - b0) / bays;
        cub(nm('underbar.kick'), 'vinyl', b0 + 0.003, b1 - 0.003, vb0 + 0.02, D - 0.06, 0, kH, 0, kDark, sharp);
        // (an end that shows: framed, a rail across it, slots, a towel on its bar)
        if (hi) for (const [free, u, e] of [[g.freeA, b0 + 0.002, -1], [g.freeB && !g.hatch, b1 - 0.002, 1]]) if (free) {
          const k = kSteel.map((v) => v * 0.8), S9 = (n, mt, d, p, q, c, f, kk) => cub(nm(n + (e < 0 ? '.0' : '.1')), mt, e < 0 ? u - d : u - 0.0012, e < 0 ? u + 0.0012 : u + d, p, q, c, f, 0, kk, sharp), p = vb0 + 0.02, q = D - 0.045, z0 = kH + 0.03, z1 = uz - 0.055, zm = 0.42;
          F.rim((a, b, c, f) => S9('end.frame', 'stainless', 0.0042, a, b, c, f, k), p, q, z0, z1, 0.03); S9('end.frame', 'stainless', 0.0042, p + 0.0295, q - 0.0295, zm, zm + 0.03, k); for (let j = 0; j < 7; j++) S9('end.vent', 'rubber', 0.0034, p + 0.12, q - 0.12, z0 + 0.07 + j * 0.022, z0 + 0.08 + j * 0.022, kDark);
          const o = u + e * 0.022, zb = z1 - 0.07, v0 = (p + q) / 2 - 0.17, v1 = (p + q) / 2 + 0.17; rod(nm('end.bar.' + e), 'chrome', P(o, v0, zb), P(o, v1, zb), 0.006, kSteel, { n: 8 }); for (const v of [v0 + 0.01, v1 - 0.01]) rod(nm('end.bar.' + e), 'chrome', P(u - e * 0.002, v, zb), P(o, v, zb), 0.005, kSteel, { n: 7 });
          const kT = lin([0xf0ece2, 0x8a2a2a, 0x2a4a6a][topLook]); for (let j = 0; j < 5; j++) { const v = v0 + 0.05 + j * 0.036, h = 0.17 + 0.012 * Math.sin(j * 1.7), d = 0.003 * (j % 2); cub(nm('end.towel.' + e), 'cloth.knit', Math.min(o + e * (0.0068 + d), o + e * (0.0125 + d)), Math.max(o + e * (0.0068 + d), o + e * (0.0125 + d)), v, v + 0.0365, zb - h, zb + 0.006, 0, kT, sharp); cub(nm('end.towel.' + e), 'cloth.knit', Math.min(o - e * (0.0068 + d), o - e * (0.0118 + d)), Math.max(o - e * (0.0068 + d), o - e * (0.0118 + d)), v, v + 0.0365, zb - h * 0.8, zb + 0.006, 0, kT, sharp); } cub(nm('end.towel.' + e), 'cloth.knit', o - 0.0158, o + 0.0158, v0 + 0.05, v0 + 0.05 + 0.1805, zb + 0.0056, zb + 0.0106, 0, kT, sharp);
        }
        // (a service panel on a steel front: its folded edge, screws, slots at the foot)
        const plate9 = (i, q0, q1, zt, f) => { const k = kSteel.map((v) => v * f), a = q0 + 0.03, b = q1 - 0.03, z0 = kH + 0.03; F.rim((u, w, c, d) => cub(nm('plate.' + i), 'stainless', u, w, D - 0.0212, D - 0.0164, c, d, 0, k, sharp), a, b, z0, zt, 0.016); for (const x of [a + 0.034, b - 0.034]) for (const z of [z0 + 0.034, zt - 0.034]) lathe(nm('plate.screw.' + i), 'chrome', P(x, D - 0.0205, z), g.v, [[0, 0.006], [0.0038, 0.0045]], 7, kSteel); { const c = (a + b) / 2, z1 = z0 + 0.175; cub(nm('plate.' + i), 'stainless', a + 0.0155, b - 0.0155, D - 0.0212, D - 0.0166, z1 - 0.014, z1, 0, k, sharp); cub(nm('plate.' + i), 'stainless', c - 0.007, c + 0.007, D - 0.0212, D - 0.0166, z1 - 0.0004, zt - 0.0155, 0, k, sharp); for (const e of [-1, 1]) cub(nm('plate.pull.' + i), 'chrome', c + e * 0.034 - 0.006, c + e * 0.034 + 0.006, D - 0.0206, D - 0.004, z1 + 0.05, z1 + 0.16, 0.002, kSteel); } for (let q = 0; q < 6; q++) cub(nm('plate.vent.' + i), 'rubber', a + 0.09, b - 0.09, D - 0.0206, D - 0.0172, z0 + 0.05 + q * 0.018, z0 + 0.058 + q * 0.018, 0, kDark, sharp); };
        for (let i = 0; i < bays; i++) {
          const q0 = b0 + i * bw + 0.002, q1 = b0 + (i + 1) * bw - 0.002, kind = s.under === 'coolers' ? 'cooler' : ['well', 'sink', 'cooler'][station++ % 3]; // (stations cycle along the whole bar)
          const ub = nm('underbar.' + i);
          if (hi && kind === 'cooler') {
            // (what stands on its work top: glasses upside down on a ribbed mat; a board, limes and a knife; tins, a napkin caddy, straws)
            const cx = (q0 + q1) / 2, e = Math.min(0.2, (q1 - q0) / 2 - 0.03), up = [0, 0, 1], see = { as: { sharp: true, solid: false } }, z = uz - 0.0006, what = (topLook + bayNo) % 4;
            if (what === 0) { cub(nm('mat.' + i), 'rubber', cx - e, cx + e, 0.5, 0.82, z, uz + 0.007, 0, lin(0x1c1d1f), sharp); for (let j = 0; j < 9; j++) cub(nm('mat.' + i), 'rubber', cx - e + 0.012, cx + e - 0.012, 0.52 + j * 0.034, 0.53 + j * 0.034, uz + 0.0065, uz + 0.011, 0, lin(0x2e3033), sharp); const n = Math.floor((2 * e - 0.02) / 0.095); for (let j = 0; j < n * 2; j++) lathe(nm('pint.' + i), 'glass', P(cx - e + 0.055 + (j % n) * 0.095, j < n ? 0.59 : 0.72, uz + 0.0105), up, [[0, 0.043], [0.002, 0.044], [0.143, 0.033], [0.146, 0.03]], 14, lin(0xe4eeee), see); }
            else if (what === 1) { cub(nm('board.' + i), 'maple', cx - e + 0.02, cx + e - 0.02, 0.54, 0.78, z, uz + 0.018, 0.004, lin(0xc89a5c), wd([1, 0, 0])); for (let j = 0; j < 5; j++) { const r = 0.024, a = cx - e + 0.065 + (j % 3) * 0.052, b = j < 3 ? 0.6 : 0.645; lathe(nm('lime.' + i), 'gloss', P(a + (j > 2 ? 0.025 : 0), b, uz + 0.0175), up, [[0, 0.008], [0.006, 0.018], [r * 0.95, r], [r * 1.7, 0.016], [r * 1.92, 0.004]], 12, lin(j === 1 ? 0xe8c83a : 0x6a9a3a)); } cub(nm('knife.' + i), 'stainless', cx + e - 0.17, cx + e - 0.05, 0.728, 0.746, uz + 0.0175, uz + 0.0212, 0, kSteel, sharp); cub(nm('knife.grip.' + i), 'plastic', cx + e - 0.26, cx + e - 0.169, 0.728, 0.744, uz + 0.0174, uz + 0.032, 0.003, kDark); }
            else if (what === 2) { for (const [a, b, h, r] of [[-0.13, 0.6, 0.18, 0.045], [-0.03, 0.56, 0.14, 0.041]]) lathe(nm('tin.' + i), 'stainless', P(cx + a, b, z), up, [[0, r * 0.7], [0.004, r * 0.74], [h - 0.006, r], [h, r + 0.002], [h - 0.012, r - 0.006]], 18, kSteel); lathe(nm('jigger.' + i), 'stainless', P(cx - 0.05, 0.69, z), up, [[0, 0.021], [0.04, 0.007], [0.046, 0.007], [0.1, 0.024]], 14, kSteel); const a = cx + 0.05, b = Math.min(cx + 0.18, q1 - 0.02); cub(nm('caddy.' + i), 'plastic', a, b, 0.55, 0.72, z, uz + 0.05, 0.003, kDark); cub(nm('napkins.' + i), 'paper', a + 0.012, b - 0.012, 0.56, 0.65, uz + 0.0495, uz + 0.085, 0, lin(0xf2f0ea), sharp); for (let j = 0; j < 8; j++) { const c = P(a + 0.02 + (j % 4) * 0.026, 0.675 + (j > 3 ? 0.022 : 0), uz + 0.049); rod(nm('straw.' + i), 'gloss', c, add(c, [0, 0, 0.1 + (j % 3) * 0.012]), 0.0032, lin(j % 2 ? 0x1e1e20 : 0xc83a34), { n: 5 }); } }
          }
          if (hi && kind === 'cooler' && (coolLook === 0 || (coolLook === 2 && bayNo % 2 === 0))) {
            // a glass-door cooler: a black case with a vented foot, a lit inside, two levels of bottles and cans behind two framed doors
            const kB = lin(0x202226), dT = kH + 0.065, zs = 0.478, bk = D - 0.2; bayNo++;
            cub(ub, 'powder', q0, q1, vb0, D - 0.02, kH, dT, 0, kB, sharp); cub(ub, 'stainless', q0, q1, vb0, D - 0.02, uz - 0.045, uz, 0.003, kSteel); for (const [a, b] of [[q0, q0 + 0.018], [q1 - 0.018, q1]]) cub(ub, 'powder', a, b, vb0, D - 0.0205, dT - 0.0005, uz - 0.0445, 0, kB, sharp); cub(nm('cooler.back.' + i), 'gloss', q0 + 0.0175, q1 - 0.0175, bk - 0.02, bk, dT - 0.0005, uz - 0.0445, 0, lin(0xb8bec4), sharp); cub(nm('cooler.shelf.' + i), 'galvanized', q0 + 0.0176, q1 - 0.0176, bk - 0.0005, D - 0.05, zs - 0.006, zs, 0, kSteel, sharp); cub(nm('cooler.light.' + i), 'lamp', q0 + 0.03, q1 - 0.03, D - 0.052, D - 0.036, uz - 0.056, uz - 0.0445, 0, lin(0xeaf4ff), sharp);
            for (let j = 0; j < 3; j++) cub(nm('cooler.vent.' + i), 'powder', q0 + 0.03, q1 - 0.03, D - 0.0205, D - 0.013, kH + 0.012 + j * 0.017, kH + 0.02 + j * 0.017, 0, lin(0x5a5e64), sharp);
            for (let j = 0; j < 2; j++) {
              const d0 = q0 + (j * (q1 - q0)) / 2 + 0.002, d1 = q0 + ((j + 1) * (q1 - q0)) / 2 - 0.002, z0 = dT + 0.004, z1 = uz - 0.048, a0 = Math.max(d0 + 0.03, q0 + 0.03), a1 = Math.min(d1 - 0.03, q1 - 0.03), n = Math.max(2, Math.floor((a1 - a0) / 0.066)), p = (a1 - a0) / n;
              F.rim((u, w, e, f) => cub(nm('cooler.door.' + i + '.' + j), 'powder', u, w, D - 0.0205, D - 0.003, e, f, 0, kB, sharp), d0, d1, z0, z1, 0.026); cub(nm('cooler.glass.' + i + '.' + j), 'glass', d0 + 0.0255, d1 - 0.0255, D - 0.014, D - 0.0095, z0 + 0.0255, z1 - 0.0255, 0, lin(0xd8e4e8), { as: { sharp: true, solid: false } }); const hx = j ? d0 + 0.013 : d1 - 0.013; cub(nm('cooler.handle.' + i + '.' + j), 'chrome', hx - 0.006, hx + 0.006, D - 0.0035, D + 0.014, 0.46, 0.66, 0.002, kSteel);
              for (const z of [dT - 0.0006, zs - 0.0006]) for (let q = 0; q < n; q++) { const w9 = Math.floor(r9() * 6), a = a0 + (q + 0.5) * p, kL = lin([0xe8dcb8, 0xc83a34, 0x2a5a8a, 0x3a7a4a, 0xe8b830, 0xf0f0ec][(w9 * 5 + q) % 6]); if (w9 < 4) { lathe(nm('beer.' + i), 'glass', P(a, D - 0.095, z), up9, [[0, 0.027], [0.003, 0.0295], [0.128, 0.0295], [0.163, 0.013], [0.208, 0.012], [0.21, 0.014], [0.221, 0.013]], 9, lin([0x5a3010, 0x4a260c, 0x1e4a28, 0xc8d4cc][w9]), { as: { sharp: false, solid: false } }); lathe(nm('beer.label.' + i), 'paper', P(a, D - 0.095, z + 0.045), up9, [[0, 0.0318], [0.05, 0.0318]], 9, kL); } else for (let c = 0; c < 2; c++) lathe(nm('can.' + i), 'gloss', P(a, D - 0.095, z + c * 0.1215), up9, [[0, 0.024], [0.008, 0.031], [0.112, 0.031], [0.122, 0.025]], 10, kL); }
            }
          } else if (kind === 'cooler') {
            bayNo++;
            cub(ub, 'stainless', q0, q1, vb0, D - 0.02, kH, uz, 0.003, kSteel);
            // two doors on the staff face with bar handles
            for (let j = 0; j < 2; j++) {
              const d0 = q0 + (j * (q1 - q0)) / 2 + 0.004, d1 = q0 + ((j + 1) * (q1 - q0)) / 2 - 0.004;
              cub(nm('cooler.door.' + i + '.' + j), 'stainless', d0, d1, D - 0.02, D - 0.004, kH + 0.02, uz - 0.04, 0.003, kSteel);
              cub(nm('cooler.handle.' + i + '.' + j), 'stainless', (d0 + d1) / 2 - 0.08, (d0 + d1) / 2 + 0.08, D - 0.004, D + 0.016, uz - 0.08, uz - 0.065, 0.003, kSteel);
              if (hi) { F.rim((u, w, e, f) => cub(nm('cooler.door.' + i + '.' + j), 'stainless', u, w, D - 0.0045, D - 0.0006, e, f, 0, kSteel.map((v) => v * 0.86), sharp), d0 + 0.004, d1 - 0.004, kH + 0.024, uz - 0.044, 0.016); for (let q = 0; q < 6; q++) cub(nm('cooler.vent.' + i), 'rubber', d0 + 0.05, d1 - 0.05, D - 0.0052, D - 0.0012, kH + 0.07 + q * 0.018, kH + 0.078 + q * 0.018, 0, kDark, sharp); lathe(nm('cooler.lock'), 'chrome', P(j ? d0 + 0.035 : d1 - 0.035, D - 0.005, uz - 0.1), g.v, [[0, 0.009], [0.005, 0.0075]], 10, kSteel); if (!j) { const a = (d0 + d1) / 2; cub(nm('cooler.badge'), 'plastic', a - 0.04, a + 0.04, D - 0.005, D + 0.0005, 0.56, 0.6, 0, kDark, sharp); cub(nm('cooler.temp'), 'screen', a - 0.026, a + 0.026, D + 0.0001, D + 0.0036, 0.568, 0.592, 0, lin(0x58c8e8), sharp); } }
            }
          } else if (kind === 'well') {
            // an ice well: a stainless bin open at the top, ice in it; the speed rail on the staff face
            cub(ub, 'stainless', q0, q1, vb0, D - 0.02, kH, uz - 0.12, 0.003, kSteel);
            for (const [a, b, c, d, j] of [[q0, q1, vb0, vb0 + 0.015, 0], [q0, q1, D - 0.035, D - 0.02, 1], [q0, q0 + 0.015, vb0 + 0.015, D - 0.035, 2], [q1 - 0.015, q1, vb0 + 0.015, D - 0.035, 3]]) cub(nm('well.' + i + '.wall.' + j), 'stainless', a, b, c, d, uz - 0.12, uz, 0.002, kSteel);
            if (hi) plate9(i, q0, q1, uz - 0.14, 0.86);
            cub(nm('well.' + i + '.ice'), 'food', q0 + 0.015, q1 - 0.015, vb0 + 0.015, D - 0.035, uz - 0.12, uz - 0.03, 0, lin(0xf0f4f6), sharp);
            // the speed rail: a shelf with a lip, bottles standing in it
            const zr = 0.52;
            cub(nm('speedrail.' + i), 'stainless', q0 + 0.1, q1 - 0.1, D - 0.02, D + 0.09, zr - 0.012, zr, 0.002, kSteel);
            cub(nm('speedrail.' + i + '.lip'), 'stainless', q0 + 0.1, q1 - 0.1, D + 0.085, D + 0.095, zr, zr + 0.06, 0.002, kSteel);
            const nb = Math.floor((q1 - q0 - 0.22) / 0.085);
            if (hi) for (let j = 0; j < nb; j++) {
              const a = q0 + 0.11 + 0.0425 + j * 0.085, kB = lin(pick([0x2a4a2a, 0x5a3a1a, 0xd8e0e0, 0x3a2a1a, 0x8a5a2a], rnd));
              lathe(nm('speedrail.' + i + '.bottle.' + j), 'glass', P(a, D + 0.045, zr), [0, 0, 1], [[0, 0.036], [0.19, 0.036], [0.23, 0.014], [0.3, 0.013], [0.31, 0.015]], 10, kB, { as: { sharp: true, solid: false } });
            }
            else cub(nm('speedrail.' + i + '.bottle'), 'glass', q0 + 0.11, q1 - 0.11, D + 0.01, D + 0.08, zr, zr + 0.31, 0, lin(0x5a4a3a), { as: { sharp: true, solid: false } });
          } else {
            // a bar sink: a cabinet, a stainless basin top, a gooseneck tap
            cub(ub, 'stainless', q0, q1, vb0, D - 0.02, kH, uz - 0.02, 0.003, kSteel);
            if (hi) plate9(i, q0, q1, uz - 0.05, 0.86);
            cub(nm('sink.' + i), 'stainless', q0, q1, vb0, D - 0.02, uz - 0.02, uz, 0.002, kSteel);
            if (hi) m.as(nm('sink.' + i + '.basin'), 'iron', () => rbox(m, P((q0 + q1) / 2, (vb0 + D - 0.02) / 2, uz), g.u, (q1 - q0) / 2 - 0.06, g.v, (D - 0.02 - vb0) / 2 - 0.05, W3, 0.002, 0, lin(0x6a6e72)), { joint: true, sharp: true });
            const tap = P((q0 + q1) / 2, vb0 + 0.03, uz);
            rod(nm('sink.' + i + '.tap'), 'chrome', tap, add(tap, [0, 0, 0.16]), 0.012, kSteel, { n: 8 });
            if (hi) rod(nm('sink.' + i + '.spout'), 'chrome', add(tap, [0, 0, 0.16]), add(add(tap, [0, 0, 0.16]), scl(g.v, 0.14)), 0.009, kSteel, { n: 8 });
          }
        }
      }
      const v1 = m.pos.length;
      const bbox = (a, b) => { if (b <= a) return null; const Bx = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] }; for (let i = a; i < b; i += 3) { const q = [m.pos[i], -m.pos[i + 2], m.pos[i + 1]]; for (let j = 0; j < 3; j++) { Bx.min[j] = Math.min(Bx.min[j], q[j]); Bx.max[j] = Math.max(Bx.max[j], q[j]); } } return Bx; };
      collide.push(bbox(v0, v1));
    }
    segs.forEach(segment);

    const vRail = m.pos.length;
    // ---- the foot rail and the armrest: each one sweep round the customer side, mitered at the corners
    // (the path at an offset `off` out from the die face, height z; from the first free end to the last)
    const ring = (off) => {
      const pts = [];
      if (s.plan === 'straight') pts.push([wSg < 0 ? x0 + wl : x0 + 0.12, y0 - off], [wSg > 0 ? x1 - wl : x1 - 0.12, y0 - off]);
      else if (s.plan === 'L') pts.push([x0 - off, y1 - 0.12], [x0 - off, y0 - off], [wSg > 0 ? x1 - wl : x1 - 0.12, y0 - off]);
      else if (s.plan === 'U') pts.push([x0 - off, y1 - 0.12], [x0 - off, y0 - off], [x1 + off, y0 - off], [x1 + off, y1 - 0.12]);
      else pts.push([x0 - off, y1 + off], [x0 - off, y0 - off], [x1 + off, y0 - off], [x1 + off, y1 + off]);
      // (cut every 0.25 m at L0, so the tube's sides are no slivers)
      if (I) pts.push(pts[0]);
      const out = [pts[0]];
      for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / (hi ? 0.25 : 1.2))); for (let j = 1; j <= n; j++) out.push([p[0] + ((q[0] - p[0]) * j) / n, p[1] + ((q[1] - p[1]) * j) / n]); }
      if (I) out.pop(); // (closed: the last point is the first)
      return out;
    };
    const closed = I;
    const rr = 0.025, rz = 0.2, roff = 0.18;
    const rp = ring(roff);
    m.as('rail', railMat, () => sweepPath(m, rp.map(([x, y]) => [x, y, rz]), circle(rr, N(16, 6)), kRail, [0, 0, 1], { miter: true, closed }), { joint: true });
    if (!closed && hi) for (const [p, q] of [[rp[0], rp[1]], [rp[rp.length - 1], rp[rp.length - 2]]]) m.as('rail.cap', railMat, () => K.revolve(m, [p[0], p[1], rz], unit(sub([p[0], p[1], 0], [q[0], q[1], 0])), [[0, rr], [0.012, 0.02], [0.019, 0.012], [0.023, 0.005]], 16, kRail, [true, true]), { joint: true });
    // brackets: from a plate on the die face down and out to the rail, about every 0.9 m
    segs.forEach((g) => {
      let fa = g.freeA ? 0.2 : g.cornerA ? 0.25 : 0.25, fb = (g.hatch ? g.len - 0.7 : g.len) - (g.freeB ? 0.2 : 0.25);
      // (none along the service well: the rail stops where it starts)
      if (wellU && g === segs[0]) { if (wSg > 0) fb = Math.min(fb, wellU[0] - 0.12); else fa = Math.max(fa, wellU[1] + 0.12); }
      if (fb - fa < 0.2) return;
      // (the plate from just proud of the front's surface into it: [out, in] along v)
      const plate = s.front === 'log' ? null : s.front === 'tufted' ? [-0.05, -0.03] : hi && s.front === 'panelled' ? [-0.019, -0.004] : hi && s.front === 'boards' ? [-0.016, -0.004] : hi && s.front === 'slats' ? [-0.028, -0.014] : hi && s.front === 'corrugated' ? [-0.011, 0.002] : [-0.006, 0.002];
      const t0 = plate ? (plate[0] + plate[1]) / 2 : -0.105, nb = Math.max(2, Math.ceil((fb - fa) / 0.9) + 1);
      for (let i = 0; i < nb; i++) {
        let a = fa + ((fb - fa) * i) / (nb - 1); const J = g.joints; // (never with a side of its plate just at a board's edge)
        if (J) for (const e of [-0.025, 0.025]) { const v = (a + e - J[0]) / J[1], off = (v - Math.round(v)) * J[1]; if (Math.abs(Math.abs(off) - 0.0015) < 0.001) { a += off < 0 ? -0.0025 : 0.0025; break; } }
        const P = (b, c) => add(add(add(g.o, scl(g.u, a)), scl(g.v, b)), [0, 0, c]), pz = rz + 0.09;
        m.as('rail.bracket' + (g.name ? '.' + g.name.slice(0, -1) : ''), brMat, () => tube(m, P(t0, pz), P(-roff + 0.01, rz + 0.012), 0.009, N(8, 4), kBr), { joint: true });
        if (plate) m.as('rail.bracket' + (g.name ? '.' + g.name.slice(0, -1) : ''), brMat, () => rbox(m, P(t0, pz), g.u, 0.025, g.v, (plate[1] - plate[0]) / 2, [0, 0, 1], 0.035, hi ? 0.002 : 0, kBr), { joint: true });
      }
    });
    const vTop = m.pos.length;
    if (s.armrest === 'padded') {
      const ar = 0.038, ap = ring(ov - ar);
      if (s.plan === 'straight') { if (wSg >= 0) ap[0][0] = x0 - 0.03 + 0.04; if (wSg <= 0) ap[ap.length - 1][0] = x1 + 0.03 - 0.04; }
      m.as('armrest', 'leather', () => sweepPath(m, ap.map(([x, y]) => [x, y, H + ar - 0.016]), circle(ar, N(14, 6)), kCover, [0, 0, 1], { miter: true, closed }), { joint: true });
    }
    // ---- the tap tower on the main run's top, near its staff edge, and its drip tray
    if (s.taps === 'tower') {
      const n = Math.max(2, Math.min(8, Math.floor(s.handles))), span = Math.max(0.24, (n - 1) * 0.085 + 0.1), cx = -wSg * wl / 2, cy = y0 + Dt - 0.2; // (off the service well) // (the faucets face the staff side)
      rod('tap', 'chrome', [cx, cy, H + 0.026], [cx, cy, H + 0.345], 0.035, kSteel, { n: N(14, 6) });
      rod('tap.bar', 'chrome', [cx - span / 2, cy, H + 0.36], [cx + span / 2, cy, H + 0.36], 0.03, kSteel, { n: N(14, 6) });
      lathe('tap.foot', 'chrome', [cx, cy, H], [0, 0, 1], [[0, 0.07], [0.012, 0.065], [0.03, 0.038]], N(16, 8), kSteel);
      for (let i = 0; i < n; i++) {
        const x = cx - ((n - 1) * 0.085) / 2 + i * 0.085, kh = lin(pick(HANDLE, rnd));
        // the faucet out toward the staff, its spout down; the handle up from the faucet
        rod('tap.faucet.' + i, 'chrome', [x, cy + 0.014, H + 0.36], [x, cy + 0.09, H + 0.36], 0.013, kSteel, { n: 8 });
        if (hi) rod('tap.spout.' + i, 'chrome', [x, cy + 0.08, H + 0.355], [x, cy + 0.08, H + 0.3], 0.007, kSteel, { n: 6 });
        lathe('tap.handle.' + i, 'plastic', [x, cy + 0.075, H + 0.37], [0, 0, 1], [[0, 0.011], [0.03, 0.012], [0.13, 0.02], [0.17, 0.019], [0.18, 0.012]], N(10, 4), kh);
      }
      m.as('drip', 'stainless', () => rbox(m, [cx, cy + 0.08, H + 0.0095], [1, 0, 0], span / 2 + 0.03, [0, 1, 0], 0.06, [0, 0, 1], 0.01, hi ? 0.003 : 0, kSteel), { joint: true });
    }
    // ---- the service well: two upright chrome rails across the top (the rail gap that marks the
    // pickup) and a ribbed rubber mat between them; the underbar behind it is the bar's own
    if (wellU) {
      const g = segs[0], P = (a, b, c) => add(add(add(g.o, scl(g.u, a)), scl(g.v, b)), [0, 0, c]);
      const hh = 0.22, rr2 = 0.0125, cr = 0.04, va = -ov + 0.06, vb = Dt - 0.06;
      for (const [u, j] of [[wellU[0] + 0.05, 0], [wellU[1] - 0.05, 1]]) {
        // an inverted U: up from the top, across, down, its two bends rounded
        const pts = [[va, H - 0.002], [va, H + hh - cr]];
        if (hi) for (let i = 1; i < 4; i++) { const t = (Math.PI / 2) * (i / 4); pts.push([va + cr - cr * Math.cos(t), H + hh - cr + cr * Math.sin(t)]); }
        pts.push([va + cr, H + hh], [vb - cr, H + hh]);
        if (hi) for (let i = 1; i < 4; i++) { const t = (Math.PI / 2) * (i / 4); pts.push([vb - cr + cr * Math.sin(t), H + hh - cr + cr * Math.cos(t)]); }
        pts.push([vb, H + hh - cr], [vb, H - 0.002]);
        // (straights cut every 0.25 m)
        const path = [pts[0]];
        for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i], nn = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / (hi ? 0.12 : 1))); for (let k = 1; k <= nn; k++) path.push([p[0] + ((q[0] - p[0]) * k) / nn, p[1] + ((q[1] - p[1]) * k) / nn]); }
        m.as('service.rail.' + j, 'chrome', () => sweepPath(m, path.map(([v, z]) => P(u, v, z)), circle(rr2, N(12, 6)), kSteel, g.u, { miter: true }), { joint: true });
        if (hi) for (const v of [va, vb]) lathe('service.rail.' + j + '.flange', 'chrome', P(u, v, H), [0, 0, 1], [[0, 0.026], [0.003, 0.024], [0.006, 0.016]], 14, kSteel);
      }
      // the mat: a rubber sheet with raised ribs across it
      const ma = wellU[0] + 0.09, mb = wellU[1] - 0.09, mv0 = -ov + 0.035, mv1 = Dt - 0.035, kMat = lin(0x1a1a1c);
      m.as('service.mat', 'rubber', () => F.slab(m, { o: g.o, u: g.u, v: g.v, w: [0, 0, 1] }, (hi ? (q) => F.densify(q, 0.25) : (q) => q)(rrect((mb - ma) / 2, (mv1 - mv0) / 2, 0.012, hi ? 2 : 1).map(([a, b]) => [a + (ma + mb) / 2, b + (mv0 + mv1) / 2])), H, H + 0.005, hi ? 0.002 : 0, kMat, { nE: 1, nT: 1, inset: hi ? 0.02 : 0 }), { joint: true });
      if (hi) { const nr = Math.floor((mb - ma - 0.04) / 0.035); for (let i = 0; i <= nr; i++) { const a = ma + 0.02 + ((mb - ma - 0.04) * i) / nr; m.as('service.mat.rib.' + i, 'rubber', () => rbox(m, P(a, (mv0 + mv1) / 2, H + 0.00675), g.u, 0.004, g.v, (mv1 - mv0) / 2 - 0.03, [0, 0, 1], 0.00175, 0, kMat), { joint: true, sharp: true }); } }
      surfaces.push({ fr: g, rect: [wellU[0] + 0.12, -ov + 0.08, wellU[1] - 0.12, Dt - 0.08], z: H + 0.005, well: true });
    }
    const box3 = (a, b) => { if (b <= a) return null; const Bx = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] }; for (let i = a; i < b; i += 3) { const q = [m.pos[i], -m.pos[i + 2], m.pos[i + 1]]; for (let j = 0; j < 3; j++) { Bx.min[j] = Math.min(Bx.min[j], q[j]); Bx.max[j] = Math.max(Bx.max[j], q[j]); } } return Bx; };
    // (the rail its own low box; the armrest and the tap tower one over the top; an L, a U or an
    // island keeps its runs' own boxes only, which hold its rail and top: one box round it all would
    // fill the bartenders' floor inside it)
    if (s.plan === 'straight') collide.push(box3(vRail, vTop), box3(vTop, m.pos.length));
    else {
      // (each corner of the rail, the armrest, the tower and the well's parts grows the box of the run
      // nearest it in plan, so the boxes hold them and the floor inside stays clear)
      const near = (B, x, y) => Math.hypot(Math.max(B.min[0] - x, 0, x - B.max[0]), Math.max(B.min[1] - y, 0, y - B.max[1]));
      const CB = collide.filter(Boolean);
      for (let i = vRail; i < m.pos.length; i += 3) {
        const q = [m.pos[i], -m.pos[i + 2], m.pos[i + 1]];
        let B = CB[0], d = Infinity;
        for (const c of CB) { const e = near(c, q[0], q[1]); if (e < d) { d = e; B = c; } }
        for (let j = 0; j < 3; j++) { B.min[j] = Math.min(B.min[j], q[j]); B.max[j] = Math.max(B.max[j], q[j]); }
      }
    }
    // (the probe over the customers' part of the run, off the well)
    probes.push({ name: 'bar top', x: (x0 + x1) / 2 - (wSg * wl) / 2 + 0.31, y: y0 - ov / 2, range: [1.04, 1.1] });
    const P2 = (g, a, b) => add(add(g.o, scl(g.u, a)), scl(g.v, b));
    return {
      surfaces: surfaces.map((sf) => { const q0 = P2(sf.fr, sf.rect[0], sf.rect[1]), q1 = P2(sf.fr, sf.rect[2], sf.rect[3]); return Object.assign({ rect: [Math.min(q0[0], q1[0]), Math.min(q0[1], q1[1]), Math.max(q0[0], q1[0]), Math.max(q0[1], q1[1])], z: sf.z }, sf.well ? { well: true } : {}); }),
      collide: collide.filter(Boolean), probes, clearance: { front: 1.0, back: 0.9, side: 0.3 }, hollow: s.plan !== 'straight',
      // (the service well along the main run's customer face, x from x0 to x1: no stools there)
      well: wellU ? { side: s.well, x0: x0 + wellU[0], x1: x0 + wellU[1] } : null,
    };
  }

  // ---- the back bar: against the wall behind the front bar, front toward -y. A base of cupboards
  // (or cooler doors) under a counter at 0.92 m; above it, by kind, a mirror wall with shelves, a
  // stepped liquor display, lit glass shelves, glass-door cabinets, the carved mirror (turned columns,
  // arched mirrors, a cornice), or a wall of taps with a liquor shelf over it. Bottles from the
  // shelving's stocker (liquor).
  const BB = { mirror: [2.1, 2.4], stepped: [1.6, 1.9], lit: [2.1, 2.4], cabinet: [2.1, 2.4], carved: [2.4, 3.2], taps: [2.0, 2.3] };
  F.family({
    id: 'backbar', name: 'Back bars', kind: 'backbar',
    budget: (s) => ({ l0: Math.round(12000 * s.length + (s.kind === 'carved' ? 8000 : 2000)), l1: Math.round(600 * s.length + 400) }),
    slots: {
      kind: Object.keys(BB),
      base: ['doors', 'coolers'],
      finish: ['wood', 'black'],
      counter: ['wood', 'granite', 'marble'],
      light: ['none', 'led'],
      species: ['oak', 'walnut', 'maple', 'cherry', 'pine', 'hinoki'],
      // the bottles' mix (F.bottleRun): a bar's liquor, or Japan's (shochu, 720 ml, some whisky)
      mix: ['bar', 'izakaya'],
    },
    dims: { length: [1.8, 4.8], height: (s) => BB[s.kind], depth: [0.5, 0.6] },
    rules(s) {
      const out = [], def = (k) => s[k] !== undefined;
      if (def('kind') && def('finish') && s.kind === 'carved' && s.finish !== 'wood') out.push('a carved back bar is wood');
      if (def('kind') && def('light') && s.kind === 'lit' && s.light !== 'led') out.push('lit shelves are lit');
      if (def('kind') && def('light') && (s.kind === 'carved' || s.kind === 'taps') && s.light !== 'none') out.push('no strip lights in a carved or tap back bar');
      if (def('mix') && s.mix === 'izakaya' && (s.kind === 'carved' || s.kind === 'taps')) out.push("Japan's bottles are on shelves, a mirror's or a cabinet's");
      return out;
    },
    styles: {
      tavern: { kind: ['mirror', 'carved', 'taps'], finish: ['wood'], counter: ['wood', 'marble'], species: ['oak', 'walnut', 'cherry'], mix: ['bar'] },
      saloon: { kind: ['carved', 'mirror'], finish: ['wood'], counter: ['wood', 'marble'], species: ['walnut', 'cherry', 'oak'], mix: ['bar'] },
      cocktail: { kind: ['lit', 'stepped', 'cabinet'], finish: ['black', 'wood'], counter: ['granite', 'marble'], light: ['led'], species: ['oak', 'walnut', 'maple', 'cherry', 'pine'], mix: ['bar'] },
      dive: { kind: ['mirror', 'stepped', 'taps'], finish: ['wood', 'black'], counter: ['wood'], light: ['none'], species: ['pine', 'oak'], mix: ['bar'] },
      sports: { kind: ['taps', 'lit', 'stepped'], base: ['coolers'], finish: ['black', 'wood'], counter: ['granite', 'wood'], species: ['oak', 'walnut', 'maple', 'cherry', 'pine'], mix: ['bar'] },
      hotel: { kind: ['cabinet', 'lit', 'mirror'], finish: ['wood', 'black'], counter: ['marble', 'granite'], species: ['walnut', 'cherry'], mix: ['bar'] },
      // Japan's small bars (a snack bar, a tachinomi): dark wood or black, plain shelves of whisky
      // and shochu, the counter wood
      snack: { kind: ['mirror', 'cabinet', 'stepped'], base: ['doors'], finish: ['black', 'wood'], counter: ['wood'], light: ['none'], species: ['walnut', 'oak'], mix: ['izakaya', 'bar'] },
      // (behind a plain Japanese counter: its own wood, pale or dark)
      counter: { kind: ['cabinet', 'stepped', 'mirror'], base: ['doors'], finish: ['wood'], counter: ['wood'], light: ['none'], species: ['hinoki', 'oak', 'walnut', 'maple'], mix: ['izakaya', 'bar'] },
    },
    palette(s, r) {
      return {
        wood: s.finish === 'black' ? 0x1e1c1a : F.STAIN[pick(SPECIES_STAIN[s.species] || ['natural'], r)],
        stone: s.counter === 'marble' ? pick([0xf2f0ea, 0xe8e4dc, 0x2a2a2c], r) : pick([0x3a3836, 0x8a8580, 0x5a4a3e], r),
        stock: Math.floor(r() * 1e9), handles: Math.floor(r() * 1e9),
      };
    },
    details(s) {
      const k = s.kind;
      return ['base', 'kick', 'counter', 'back', s.base === 'doors' ? 'door' : 'cooler', k !== 'cabinet' && 'shelf', 'goods',
        (k === 'mirror' || k === 'carved') && 'mirror', k === 'carved' && 'column', k === 'carved' && 'arch', (k === 'mirror' || k === 'carved' || k === 'cabinet') && 'crown',
        k === 'stepped' && 'step', k === 'cabinet' && 'cabinet', k === 'cabinet' && 'cabinet.glass', k === 'taps' && 'tap', k === 'taps' && 'trough', s.light === 'led' && 'light'];
    },
    build: (s, lod, m) => buildBackbar(s, lod, m),
  });

  function buildBackbar(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), { box, lathe, rod } = T, rnd = F.rng(s.colors.handles | 0);
    const st = F.stocker(m, hi, box, { seed: s.colors.stock, liquor: true });
    // bottles from the bottle library (js/furnish-alcohol.js) when it is loaded, else the stocker's
    const seedOf = (name) => { let h = (s.colors.stock | 0) ^ 0x9e3779b9; for (const ch of name) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
    const bottles = (name, a, b, yF, yB, z, hMax) => (F.bottleRun ? F.bottleRun(m, hi, name, a, b, yF, yB, z, hMax, -1, s.mix || 'bar', seedOf(name)) : st.stock(name, a, b, yF, yB, z, hMax, -1, 'drinks'));
    const W = s.length, H = s.height, Db = s.depth, x0 = -W / 2, x1 = W / 2, yb = Db / 2, yf = -Db / 2;
    const zc = 0.92, cT = s.counter === 'wood' ? 0.04 : 0.03, kH = 0.1;
    const mat = s.finish === 'black' ? 'powder' : s.species, kW = lin(s.colors.wood), g = (dir) => (s.finish === 'black' ? {} : { grain: dir });
    const kSteel = lin(0xd8dadc), kDark = lin(0x1e1e20), kGlass = lin(0xd8e8e8), kMirror = lin(0xe8ecee), kLight = lin(0xfff4e0);
    const cMat = s.counter === 'wood' ? s.species : s.counter, ownC = s.counter === 'wood' ? F.STAIN[pick(SPECIES_STAIN[s.species] || ['natural'], rnd)] : null, kC = s.counter === 'wood' ? lin(s.colors.top != null ? s.colors.top : ownC) : lin(s.colors.stone); // (colors.top: the counter's stain where a place sets it, its bar's own)
    const sharp = { as: { sharp: true } }, pane = { as: { sharp: true, solid: false } };
    const probes = [], shelves = [];
    const upD = 0.28, yu = yb - upD; // the upper part's front
    const bays = Math.max(2, Math.round(W / 0.9)), bw = (W - 0.06) / bays, bx = (i) => x0 + 0.03 + i * bw; // bay edges, inside the end stiles
    // ---- the base: kick, carcass, doors or cooler doors, the counter
    box('kick', 'vinyl', x0 + 0.003, x1 - 0.003, yf + 0.07, yb - 0.003, 0, kH, 0, kDark, sharp);
    // (one plain box: hidden behind its doors, and a densified slab here left a few unwelded edges)
    m.as('base', mat, () => K.rbox(m, [0, (yf + 0.02 + yb) / 2, (kH + zc - cT) / 2], [1, 0, 0], W / 2, [0, 1, 0], (yb - yf - 0.02) / 2, [0, 0, 1], (zc - cT - kH) / 2, 0, kW), Object.assign({ joint: true, sharp: true }, s.finish === 'black' ? {} : { grain: [1, 0, 0] }));
    const nd = Math.max(2, Math.round(W / 0.5)), dw = W / nd;
    for (let i = 0; i < nd; i++) {
      const a = x0 + i * dw + 0.003, b = x0 + (i + 1) * dw - 0.003;
      if (s.base === 'coolers') {
        box('cooler.' + i, 'stainless', a, b, yf, yf + 0.02, kH + 0.01, zc - cT - 0.02, 0.003, kSteel);
        box('cooler.' + i + '.handle', 'stainless', (a + b) / 2 - 0.08, (a + b) / 2 + 0.08, yf - 0.02, yf, zc - cT - 0.07, zc - cT - 0.055, 0.003, kSteel);
      } else {
        box('door.' + i, mat, a, b, yf, yf + 0.02, kH + 0.01, zc - cT - 0.02, 0.003, kW, g([0, 0, 1]));
        if (hi) {
          // a raised panel on the door, a knob
          m.as('door.' + i + '.panel', mat, () => (g([0, 0, 1]).grain ? K.wood : (mm, d, f) => f())(m, [0, 0, 1], () => F.slab(m, { o: [(a + b) / 2, yf, (kH + zc - cT) / 2], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, F.densify(rrect((b - a) / 2 - 0.06, (zc - cT - kH) / 2 - 0.08, 0, 0), 0.2), -0.002, 0.008, 0.004, kW, { nE: 1, nT: 1, inset: 0.025 })), { joint: true });
          lathe('door.' + i + '.knob', 'brass', [i % 2 ? a + 0.05 : b - 0.05, yf, zc - cT - 0.12], [0, -1, 0], [[0, 0.008], [0.014, 0.008], [0.024, 0.016], [0.03, 0.01]], 10, lin(0xc9a14a));
        }
      }
    }
    m.as('counter', cMat, () => (s.counter === 'wood' ? K.wood : (mm, d, f) => f())(m, [1, 0, 0], () => F.slab(m, { o: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, (hi ? (q) => F.densify(q, 0.25) : (q) => q)([[x0 - 0.02, yf - 0.03], [x1 + 0.02, yf - 0.03], [x1 + 0.02, yb], [x0 - 0.02, yb]]), zc - cT, zc, hi ? 0.004 : 0, kC, { nE: 1, nT: 1 })), { joint: true });
    probes.push({ name: 'counter', x: 0.013, y: yf + 0.05, range: [0.9, 0.95] });
    // ---- the back panel, the end stiles and the bay stiles (columns on a carved bar)
    const zTop = s.kind === 'stepped' ? H - 0.03 : H - (s.kind === 'taps' ? 0 : 0.14); // (the crown above)
    box('back', mat, x0, x1, yb - 0.02, yb, zc, zTop, 0, kW, Object.assign(g([0, 0, 1]), sharp));
    const carved = s.kind === 'carved';
    for (let i = 0; i <= bays; i++) {
      const a = i === 0 ? x0 : i === bays ? x1 - 0.03 : bx(i) - 0.015;
      const sd = s.kind === 'cabinet' || s.kind === 'taps' || s.kind === 'stepped' ? 0 : upD - 0.02;
      if (!sd) continue;
      if (carved && i > 0 && i < bays) {
        // a turned column on a plinth block, a capital under the cornice
        const cx = a + 0.015, cy = yu + 0.06;
        box('column.' + i + '.plinth', mat, cx - 0.05, cx + 0.05, yu, yb - 0.02, zc, zc + 0.12, 0.004, kW, g([0, 0, 1]));
        lathe('column.' + i, mat, [cx, cy, zc + 0.12], [0, 0, 1], [[0, 0.04], [0.03, 0.04], [0.05, 0.032], [0.3, 0.034], [(zTop - zc - 0.24) * 0.5, 0.03], [zTop - zc - 0.26, 0.026], [zTop - zc - 0.24, 0.042], [zTop - zc - 0.2, 0.045]], N(16, 8), kW);
        box('column.' + i + '.block', mat, cx - 0.05, cx + 0.05, yu, yb - 0.02, zc + 0.12 + zTop - zc - 0.2, zTop, 0.004, kW, g([0, 0, 1]));
      } else box('stile.' + i, mat, a, a + 0.03, yu, yb - 0.02, zc, zTop, 0.003, kW, g([0, 0, 1]));
    }
    // ---- the crown: a cornice across the top
    if (s.kind !== 'stepped' && s.kind !== 'taps') {
      box('crown', mat, x0 - 0.03, x1 + 0.03, yu - 0.04, yb, zTop, H - 0.04, 0.004, kW, g([1, 0, 0]));
      box('crown.cap', mat, x0 - 0.05, x1 + 0.05, yu - 0.06, yb, H - 0.04, H, 0.004, kW, g([1, 0, 0]));
      if (carved && hi) for (let i = 0; i < bays; i++) {
        // dentils under the cornice
        const nd2 = Math.floor((bw - 0.04) / 0.05);
        for (let j = 0; j < nd2; j++) { const a = bx(i) + 0.02 + j * ((bw - 0.04) / nd2); box('crown.dentil.' + i + '.' + j, mat, a + 0.008, a + (bw - 0.04) / nd2 - 0.008, yu - 0.07, yu - 0.04, H - 0.1, H - 0.06, 0.002, kW); }
      }
    }
    // ---- the upper part by kind
    const zU = zc + 0.02; // (shelves start a little over the counter)
    const shelfRun = (i, z, wd, glass) => {
      const cl = carved ? 0.05 : 0.015, a = bx(i) + cl, b = bx(i + 1) - cl;
      const a2 = i === 0 ? x0 + 0.03 : a, b2 = i === bays - 1 ? x1 - 0.03 : b;
      // (its back stops at the mirror's or the glow's face, carried by the stiles)
      box('shelf.' + i + '.' + Math.round(z * 100), glass ? 'glass' : mat, a2, b2, yb - 0.02 - wd, yb - 0.0265, z - (glass ? 0.01 : 0.022), z, glass ? 0 : 0.002, glass ? kGlass : kW, glass ? sharp : g([1, 0, 0]));
      if (s.light === 'led' && hi) box('light.' + i + '.' + Math.round(z * 100), 'screen', a2 + 0.02, b2 - 0.02, yb - 0.02 - wd + 0.01, yb - 0.02 - wd + 0.03, z - (glass ? 0.016 : 0.028), z - (glass ? 0.01 : 0.022), 0, kLight, sharp);
      shelves.push({ rect: [a2 + 0.02, yb - wd + 0.01, b2 - 0.02, yb - 0.04], z });
      return [a2, b2];
    };
    if (s.kind === 'mirror' || s.kind === 'lit' || carved) {
      const nl = Math.max(2, Math.floor((zTop - zU - 0.35) / 0.36)), pitch = (zTop - 0.25 - zU) / nl;
      for (let i = 0; i < bays; i++) {
        const a = bx(i) + 0.015, b = bx(i + 1) - 0.015, ma = i === 0 ? x0 + 0.03 : a, mb = i === bays - 1 ? x1 - 0.03 : b;
        if (s.kind === 'lit') box('back.glow.' + i, 'screen', ma + 0.002, mb - 0.002, yb - 0.026, yb - 0.02, zU + 0.002, zTop - 0.002, 0, lin(0xf0e4d0), sharp);
        else if (!carved) box('mirror.' + i, 'mirror', ma + 0.002, mb - 0.002, yb - 0.026, yb - 0.02, zU + 0.002, zTop - 0.02, 0, kMirror, sharp);
        else {
          // an arched mirror: a slab whose top is a half circle, a molding round it
          const hw = (mb - ma) / 2 - (i > 0 && i < bays - 1 ? 0.075 : 0.05), zs = zTop - 0.06 - hw, cx = (ma + mb) / 2, n = N(12, 4);
          const out = [[-hw, zU + 0.04], [hw, zU + 0.04]];
          for (let k = 0; k <= n; k++) { const t = (Math.PI * k) / n; out.push([hw * Math.cos(t), zs + hw * Math.sin(t)]); }
          out.splice(2, 1); // (the arc's first point is the side's top: no double)
          const outline = out.map(([u, v]) => [u, v]);
          m.as('mirror.' + i, 'mirror', () => F.slab(m, { o: [cx, yb - 0.02, 0], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, F.densify(outline, 0.25), 0, 0.006, 0, kMirror, { nE: 1, nT: 1, inset: 0.05 }), { joint: true, sharp: true });
          if (hi) {
            const path = [[cx - hw - 0.012, zU + 0.04]];
            for (let k = 0; k <= n; k++) { const t = Math.PI - (Math.PI * k) / n; path.push([cx + (hw + 0.012) * Math.cos(t), zs + (hw + 0.012) * Math.sin(t)]); }
            path.push([cx + hw + 0.012, zU + 0.04]);
            m.as('arch.' + i, mat, () => sweepPath(m, path.map(([x, z]) => [x, yb - 0.026, z]), rrect(0.012, 0.012, 0, 0), kW, [0, -1, 0], { miter: true, smooth: false }), { joint: true });
          } else box('arch.' + i, mat, cx - hw - 0.024, cx + hw + 0.024, yb - 0.04, yb - 0.021, zs + hw - 0.01, zs + hw + 0.024, 0, kW);
        }
        // shelves across the bay, stocked
        for (let k = 0; k < nl; k++) {
          // (the bottom row stands on the counter)
          const z = k === 0 ? zc : zU + 0.012 + k * pitch, glass = s.kind === 'lit';
          if (k > 0) shelfRun(i, z, upD - 0.06, glass);
          const cg = carved ? 0.04 : 0, ga = (i === 0 ? x0 + 0.03 : a + cg) + 0.006, gb = (i === bays - 1 ? x1 - 0.03 : b - cg) - 0.006;
          bottles('goods.' + i + '.' + k, ga, gb, yb - 0.02 - (upD - 0.07), yb - 0.03, z, Math.min(0.34, pitch - 0.04));
        }
      }
    } else if (s.kind === 'stepped') {
      // three steps rising to the back, bottles on each
      const sd = 0.11, sh = 0.12;
      for (let k = 0; k < 3; k++) {
        const y0s = yb - 0.02 - (3 - k) * sd, z1 = zc + sh * (k + 1);
        box('step.' + k, mat, x0 + 0.02, x1 - 0.02, y0s, yb - 0.02, zc + sh * k, z1, 0.003, kW, g([1, 0, 0]));
        if (s.light === 'led' && hi) box('light.' + k, 'screen', x0 + 0.04, x1 - 0.04, y0s - 0.004, y0s, z1 - 0.02, z1 - 0.008, 0, kLight, sharp);
        // (no taller than the room left under the top shelf: a low back bar's)
        bottles('goods.' + k, x0 + 0.03, x1 - 0.03, y0s + 0.004, y0s + sd - 0.004, z1, Math.min(0.34, H - 0.03 - z1 - 0.01));
        shelves.push({ rect: [x0 + 0.05, y0s + 0.01, x1 - 0.05, y0s + sd - 0.01], z: z1 });
      }
      box('shelf.top', mat, x0, x1, yb - 0.2, yb, H - 0.03, H, 0.003, kW, g([1, 0, 0]));
      box('back.post.0', mat, x0, x0 + 0.03, yb - 0.2, yb - 0.02, zc, H - 0.03, 0.003, kW, g([0, 0, 1]));
      box('back.post.1', mat, x1 - 0.03, x1, yb - 0.2, yb - 0.02, zc, H - 0.03, 0.003, kW, g([0, 0, 1]));
      bottles('goods.top', x0 + 0.03, x1 - 0.03, yb - 0.19, yb - 0.01, H, 0.34);
    } else if (s.kind === 'cabinet') {
      // glass-door cabinets on the counter: a carcass, a glass door a bay, shelves of bottles
      const z0 = zc + 0.25;
      box('cabinet', mat, x0, x1, yu, yb - 0.02, z0, z0 + 0.02, 0.002, kW, g([1, 0, 0]));
      for (const [a, j] of [[x0, 0], [x1 - 0.02, 1]]) box('cabinet.side.' + j, mat, a, a + 0.02, yu, yb - 0.02, z0 + 0.02, zTop, 0.002, kW, g([0, 0, 1]));
      for (let i = 0; i < bays; i++) {
        const a = Math.max(x0 + 0.02, bx(i)), b = Math.min(x1 - 0.02, bx(i + 1));
        if (i > 0) box('cabinet.div.' + i, mat, a - 0.01, a + 0.01, yu + 0.02, yb - 0.02, z0 + 0.02, zTop, 0.002, kW, g([0, 0, 1]));
        const da = i > 0 ? a + 0.012 : a + 0.002, db = i < bays - 1 ? b - 0.012 : b - 0.002;
        // the door: a frame and its pane
        box('cabinet.door.' + i + '.l', mat, da, da + 0.04, yu - 0.002, yu + 0.018, z0 + 0.021, zTop - 0.002, 0.002, kW, g([0, 0, 1]));
        box('cabinet.door.' + i + '.r', mat, db - 0.04, db, yu - 0.002, yu + 0.018, z0 + 0.021, zTop - 0.002, 0.002, kW, g([0, 0, 1]));
        box('cabinet.door.' + i + '.b', mat, da + 0.04, db - 0.04, yu - 0.002, yu + 0.018, z0 + 0.021, z0 + 0.07, 0.002, kW, g([1, 0, 0]));
        box('cabinet.door.' + i + '.t', mat, da + 0.04, db - 0.04, yu - 0.002, yu + 0.018, zTop - 0.05, zTop - 0.002, 0.002, kW, g([1, 0, 0]));
        box('cabinet.glass.' + i, 'glass', da + 0.041, db - 0.041, yu + 0.004, yu + 0.01, z0 + 0.071, zTop - 0.051, 0, kGlass, pane);
        const nl = Math.max(2, Math.floor((zTop - z0) / 0.36)), pitch = (zTop - z0 - 0.02) / nl;
        for (let k = 0; k < nl; k++) {
          const z = z0 + 0.02 + k * pitch;
          if (k > 0) box('shelf.' + i + '.' + k, 'glass', i > 0 ? a + 0.0105 : a + 0.0005, i < bays - 1 ? b - 0.0105 : b - 0.0005, yu + 0.022, yb - 0.0205, z - 0.008, z, 0, kGlass, sharp);
          bottles('goods.' + i + '.' + k, a + 0.016, b - 0.016, yu + 0.03, yb - 0.03, z, Math.min(0.34, pitch - 0.04));
        }
      }
      // (the space between the counter and the cabinet: a light strip or open back)
      if (s.light === 'led' && hi) box('light', 'screen', x0 + 0.04, x1 - 0.04, yu + 0.02, yu + 0.05, z0 - 0.006, z0, 0, kLight, sharp);
    } else {
      // a wall of taps: a stainless band with a row of faucets and handles, a drip trough under them
      const n = Math.max(4, Math.floor((W - 0.3) / 0.1)), zt = zc + 0.42, sp = (W - 0.3) / (n - 1);
      box('tap.band', 'stainless', x0 + 0.08, x1 - 0.08, yb - 0.05, yb - 0.02, zt - 0.06, zt + 0.06, 0.003, kSteel);
      for (let i = 0; i < n; i++) {
        const x = x0 + 0.15 + i * sp;
        rod('tap.' + i, 'chrome', [x, yb - 0.04, zt], [x, yb - 0.13, zt], 0.012, kSteel, { n: 8 });
        if (hi) rod('tap.' + i + '.spout', 'chrome', [x, yb - 0.12, zt - 0.005], [x, yb - 0.12, zt - 0.055], 0.006, kSteel, { n: 6 });
        lathe('tap.' + i + '.handle', 'plastic', [x, yb - 0.11, zt + 0.01], [0, 0, 1], [[0, 0.011], [0.03, 0.012], [0.13, 0.02], [0.17, 0.019], [0.18, 0.012]], N(10, 4), lin(pick(HANDLE, rnd)));
      }
      box('trough', 'stainless', x0 + 0.08, x1 - 0.08, yb - 0.2, yb - 0.02, zc, zc + 0.03, 0.003, kSteel);
      if (hi) box('trough.grate', 'iron', x0 + 0.1, x1 - 0.1, yb - 0.18, yb - 0.04, zc + 0.03, zc + 0.034, 0, lin(0x6a6e72), sharp);
      // a shelf of liquor over the taps (the bar's spirits, on show), and a board over that (the
      // beer list) where the height leaves room
      const zs = zt + 0.28, sw = 0.2;
      box('shelf.taps', mat, x0 + 0.03, x1 - 0.03, yb - 0.02 - sw, yb - 0.02, zs - 0.022, zs, 0.002, kW, g([1, 0, 0]));
      bottles('goods.taps', x0 + 0.06, x1 - 0.06, yb - 0.02 - sw + 0.01, yb - 0.03, zs, Math.min(0.34, H - 0.06 - zs));
      shelves.push({ rect: [x0 + 0.08, yb - sw + 0.01, x1 - 0.08, yb - 0.04], z: zs });
      if (H - 0.1 - (zs + 0.38) >= 0.15) box('back.board', 'powder', x0 + 0.1, x1 - 0.1, yb - 0.03, yb - 0.02, zs + 0.38, H - 0.1, 0, lin(0x1e2420), sharp);
    }
    probes.push({ name: 'height', x: x0 + 0.017, y: yb - 0.01, range: BB[s.kind] });
    return { probes, shelves, surfaces: [{ rect: [x0 + 0.05, yf, x1 - 0.05, yu - 0.03], z: zc }], clearance: { front: 0.9, back: 0, side: 0 } };
  }
})();
