// Seated booths for the furniture catalog (FURNITURE_GUIDE.md section 6.6; section 14.1, family 6): a
// bench against a wall, two back to back, a corner (L) or a U, each bench a kick, a seat platform, a
// padded cushion (or a wood seat), a back that leans, end panels where a bench ends free, and on top of
// the back a wood cap, a glass divider or a planter. The table is never built in: a recipe picks one
// from the tables (6.3). Front of the main bench toward -y. Loads after js/furnish-equipment.js (it
// borrows F.kitTools).
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish, K = MB.meshkit;
  const { lin, add, sub, scl, unit, cross, rrect } = K;
  const pick = (a, r) => a[Math.floor(r() * a.length) % a.length];
  const Z = [0, 0, 1];
  const WOODS = ['oak', 'walnut', 'maple', 'cherry', 'pine'];
  const SIDE = 2; // people on a corner's or a U's side bench
  // benches in a layout (for the budget)
  const benches = (s) => ({ single: 1, double: 2, corner: 2, u: 3 })[s.layout] || 1;

  F.family({
    id: 'booth', name: 'Seated booths', kind: 'booth',
    budget: (s) => ({ l0: 5000 * benches(s), l1: 500 * benches(s) }),
    slots: {
      layout: ['single', 'double', 'corner', 'u'],
      back: ['plain', 'channel', 'button', 'slat', 'high'],
      seat: ['cushion', 'wood'],
      kick: ['wood', 'chrome'],
      cap: ['plain', 'wood', 'glass', 'planter'],
      people: ['2', '3'],
      cover: ['vinyl', 'fabric', 'leather'],
      piping: ['yes', 'no'],
      species: ['oak', 'walnut', 'maple', 'cherry', 'pine'],
    },
    dims: {
      per: () => [0.55, 0.65], // bench length a person
      depth: () => [0.43, 0.5], // seat depth, front edge to the back at the seat
      seatH: () => [0.43, 0.47],
      h: (s) => (s.back === 'high' ? [1.15, 1.25] : [0.95, 1.1]),
    },
    rules(s) {
      const out = [], def = (k) => s[k] !== undefined;
      if (def('seat') && def('back') && s.seat === 'wood' && (s.back === 'channel' || s.back === 'button')) out.push('a tufted back goes with a padded seat');
      if (def('back') && def('layout') && s.back === 'slat' && (s.layout === 'corner' || s.layout === 'u')) out.push('slats run straight: a slat back is a single or double');
      if (def('cap') && def('layout') && (s.cap === 'glass' || s.cap === 'planter') && s.layout !== 'double') out.push('a divider or planter tops a back-to-back pair');
      if (def('cap') && def('back') && s.back === 'high' && (s.cap === 'glass' || s.cap === 'planter')) out.push('a high back needs no divider');
      if (def('piping') && def('seat') && s.seat === 'wood' && s.piping === 'yes') out.push('piping is on a cushion');
      if (def('piping') && def('cover') && s.cover === 'fabric' && s.piping === 'yes') out.push('piping is on vinyl or leather');
      return out;
    },
    styles: {
      diner: { layout: ['single', 'double', 'corner'], back: ['channel', 'plain'], seat: ['cushion'], kick: ['chrome'], cap: ['plain', 'wood', 'glass'], cover: ['vinyl'], piping: ['yes'] },
      fastfood: { layout: ['single', 'double'], back: ['plain'], seat: ['cushion'], kick: ['chrome', 'wood'], cap: ['plain', 'glass'], cover: ['vinyl'], piping: ['no'] },
      cafe: { layout: ['single', 'double', 'corner'], back: ['plain', 'button', 'channel'], seat: ['cushion'], kick: ['wood'], cap: ['wood', 'planter', 'plain'], cover: ['fabric', 'leather'] },
      pub: { layout: ['single', 'double', 'corner', 'u'], back: ['high', 'button', 'slat'], seat: ['cushion', 'wood'], kick: ['wood'], cap: ['wood'], cover: ['leather', 'fabric'], species: ['oak', 'walnut', 'cherry'] },
      steakhouse: { layout: ['u', 'corner', 'double'], back: ['button', 'high', 'channel'], seat: ['cushion'], kick: ['wood'], cap: ['wood', 'plain'], cover: ['leather'], species: ['walnut', 'cherry'] },
      izakaya: { layout: ['single', 'double'], back: ['slat', 'plain'], seat: ['wood', 'cushion'], kick: ['wood'], cap: ['wood', 'plain'], cover: ['fabric'], species: ['pine', 'oak'] },
      famires: { layout: ['double', 'single', 'corner'], back: ['plain', 'channel'], seat: ['cushion'], kick: ['wood', 'chrome'], cap: ['glass', 'planter', 'wood'], cover: ['vinyl', 'fabric'] },
    },
    palette(s, r) {
      const st = { oak: ['natural', 'honey', 'espresso'], walnut: ['walnut'], maple: ['maple', 'honey'], cherry: ['cherry'], pine: ['natural', 'honey'] }[s.species] || ['natural'];
      return { wood: F.STAIN[pick(st, r)], cover: pick(F.COVER[s.cover] || F.COVER.vinyl, r), leaf: pick([0x3a6a2e, 0x2e5a34, 0x4a7a3a], r) };
    },
    details(s) {
      return ['base', 'kick', 'seat', s.piping === 'yes' && 'piping', 'back', s.back === 'button' && 'button', s.back === 'high' && 'hook',
        s.layout !== 'u' && 'end', s.cap !== 'plain' && 'cap'];
    },
    build: (s, lod, m) => buildBooth(s, lod, m),
  });

  function buildBooth(s, lod, m) {
    const hi = lod === 0;
    const T = F.kitTools(m, hi), { box, lathe, rod } = T;
    const kWood = lin(s.colors.wood), kCover = lin(s.colors.cover), kBtn = kCover.map((v) => v * 0.55), kSteel = lin(0xd8dadc), kBrass = lin(0xc9a14a), kGlass = lin(0xd8e8e8);
    const wood = s.species, cover = s.cover, padSeat = s.seat === 'cushion', padBack = s.back !== 'slat' && padSeat;
    const sharp = { as: { sharp: true } };
    const Hb = s.h, sh = s.seatH, sdep = s.depth, per = s.per;
    const nMain = s.people === '3' ? 3 : 2;
    // ---- one bench's section (all benches share it)
    // v runs from the seat's front edge (0) back to the wall; the back's pad leans back at A from the
    // seat's top; its rear top edge meets the back panel's face at vb.
    const A = (10 * Math.PI) / 180, cA = Math.cos(A), sA = Math.sin(A);
    const cushT = padSeat ? 0.1 : 0.035, crown = 0, edgeTop = sh; // (a booth's cushion is taut and flat: its top is the sit height)
    const padT = padBack ? 0.07 : 0.03, kickH = 0.1, bt = 0.06, et = 0.03;
    const zPad0 = edgeTop - 0.003, zPad1 = Hb - 0.03, Lp = (zPad1 - zPad0) / cA; // the pad's front face, bottom and top
    const vF1 = sdep + Lp * sA, vb = vF1 + padT * cA + 0.0005, V = vb + bt, lean = vb - sdep;
    // ---- the layout: benches, each { O, U, Vd, ua, ub (seat run), pa, pb (back panel run), ends }
    let W, D;
    const B = [];
    const runMain = nMain * per;
    if (s.layout === 'single' || s.layout === 'double') {
      W = runMain + 2 * et; D = s.layout === 'double' ? 2 * V : V;
      const x0 = -W / 2, x1 = W / 2;
      B.push({ O: [0, -D / 2, 0], U: [1, 0, 0], Vd: [0, 1, 0], ua: x0 + et, ub: x1 - et, pa: x0 + et, pb: x1 - et, ends: [true, true], n: nMain, qa: x0 + et, qb: x1 - et });
      if (s.layout === 'double') B.push({ O: [0, D / 2, 0], U: [-1, 0, 0], Vd: [0, -1, 0], ua: x0 + et, ub: x1 - et, pa: x0 + et, pb: x1 - et, ends: [true, true], n: nMain, qa: x0 + et, qb: x1 - et });
    } else {
      // the main bench along the back wall; side benches along the end walls, their seats stopping at
      // the main seat's front. The main seat runs into the corner; a padded block fills the corner
      // between the two leaning backs.
      const u = s.layout === 'u';
      W = runMain + 2 * V * (u ? 1 : 0) + (u ? 0 : V + et); D = V + SIDE * per + et;
      const x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2, yMain = yb - V;
      // (main bench: u is x)
      B.push({ O: [0, yMain, 0], U: [1, 0, 0], Vd: [0, 1, 0], ua: x0 + bt, ub: u ? x1 - bt : x1 - et, pa: x0, pb: u ? x1 : x1 - et, ends: [false, !u], n: nMain, qa: x0 + bt + lean, qb: u ? x1 - bt - lean : x1 - et, main: true });
      // (left side: u is y, back at x0)
      B.push({ O: [x0 + V, 0, 0], U: [0, 1, 0], Vd: [-1, 0, 0], ua: yf + et, ub: yMain, pa: yf + et, pb: yb - bt, ends: [true, false], n: SIDE, qa: yf + et, qb: yb - bt - lean });
      // (right side, a U: u is -y, back at x1)
      if (u) B.push({ O: [x1 - V, 0, 0], U: [0, -1, 0], Vd: [1, 0, 0], ua: -yMain, ub: -yf - et, pa: -(yb - bt), pb: -yf - et, ends: [false, true], n: SIDE, qa: -(yb - bt - lean), qb: -yf - et });
    }
    const probes = [], seats = [];
    // a bench point (u along its run, v from its seat front, z) to the map
    const P = (b, u, v, z) => add(add(add(b.O, scl(b.U, u)), scl(b.Vd, v)), [0, 0, z]);
    // an axis-aligned box in a bench's frame
    const lbox = (b, name, mat, u0, u1, v0, v1, z0, z1, r, k, o) => {
      const a = P(b, u0, v0, z0), c = P(b, u1, v1, z1);
      if (WOODS.includes(mat)) o = Object.assign({ grain: b.U }, o || {});
      box(name, mat, Math.min(a[0], c[0]), Math.max(a[0], c[0]), Math.min(a[1], c[1]), Math.max(a[1], c[1]), z0, z1, r, k, o);
    };
    const slab = (name, mat, fr, outline, w0, w1, r, k, o = {}, g = {}) => m.as(name, mat, () => (g.grain ? K.wood(m, g.grain, () => F.slab(m, fr, outline, w0, w1, r, k, o)) : F.slab(m, fr, outline, w0, w1, r, k, o)), { joint: true });
    // a long panel along a bench's run (a bar at L0, a cut sweep at L1, so it makes no slivers)
    const longBar = (name, mat, a, b, side, hs, ho, r, k) => m.as(name, mat, () => {
      if (hi) F.bar(m, a, b, side, hs, ho, r, k, hi);
      else { const L = Math.hypot(...sub(b, a)), n = Math.max(1, Math.ceil(L / 0.6)); K.sweepPath(m, Array.from({ length: n + 1 }, (_, i) => add(a, scl(sub(b, a), i / n))), rrect(hs, ho, 0, 0), k, side, { smooth: false }); }
    }, { joint: true });
    const seatMat = padSeat ? cover : wood, kSeat = padSeat ? kCover : kWood, backMat = padBack ? cover : wood, kBack = padBack ? kCover : kWood;

    B.forEach((b, i) => {
      const tag = '.' + i, run = b.ub - b.ua, uc = (b.ua + b.ub) / 2;
      // ---- the kick and the seat platform (its front upholstered under a cushion, else wood)
      lbox(b, 'kick' + tag, s.kick === 'chrome' ? 'stainless' : wood, b.ua, b.ub, 0.05, vb, 0, kickH, 0.002, s.kick === 'chrome' ? kSteel : kWood);
      lbox(b, 'base' + tag, padSeat ? cover : wood, b.ua, b.ub, 0.02, vb, kickH, edgeTop - cushT, 0.004, padSeat ? kCover : kWood);
      // ---- the seat: a flat cushion with a rounded edge, or a board
      const hu = run / 2 - 0.002, hv = vb / 2, fr = { o: P(b, uc, hv, 0), u: b.U, v: b.Vd, w: Z };
      slab('seat' + tag, seatMat, fr, F.densify(rrect(hu, hv, padSeat ? 0.05 : 0.02, hi ? 3 : 1), hi ? 0.25 : 0.6), edgeTop - cushT, edgeTop, hi ? (padSeat ? 0.03 : 0.006) : 0, kSeat, { nE: hi && padSeat ? 3 : 1, nT: 1, inset: hi ? (padSeat ? 0.02 : 0.014) : 0 }, padSeat ? {} : { grain: b.U });
      if (hi && s.piping === 'yes') {
        // piping along the cushion's front top seam, half sunk in its round
        const rc = 0.03, zp = edgeTop - rc * (1 - Math.SQRT1_2), vp = rc * (1 - Math.SQRT1_2) + 0.0015;
        rod('piping' + tag, cover, P(b, b.ua + 0.03, vp, zp), P(b, b.ub - 0.03, vp, zp), 0.0045, kCover, { n: 6 });
      }
      // where people sit: half the cushion's depth back
      const pplRun = b.main ? [b.qa + 0.05, b.qb - 0.05] : [b.ua, b.ub];
      for (let j = 0; j < b.n; j++) {
        const u = pplRun[0] + ((j + 0.5) * (pplRun[1] - pplRun[0])) / b.n, p = P(b, u, hv, sh);
        seats.push({ p, facing: [-b.Vd[0], -b.Vd[1]], h: sh });
      }
      probes.push({ name: 'seat height', x: P(b, uc, hv, 0)[0], y: P(b, uc, hv, 0)[1], range: [0.43, 0.47] });
      // ---- the back panel, floor to the top
      lbox(b, 'back.panel' + tag, padBack ? cover : wood, b.pa, b.pb, vb, V, 0, Hb, s.cap === 'plain' ? 0.008 : 0.003, padBack ? kCover : kWood);
      // ---- the back's face, leaning: from its run's start (past the corner's lean) to its end
      const pa = b.qa, pb = b.qb, d = unit(add(scl(b.Vd, sA), scl(Z, cA))), w = cross(b.U, d);
      const F0 = P(b, (pa + pb) / 2, sdep, zPad0), hp = (pb - pa) / 2;
      const bfr = (uo, ho) => ({ o: add(F0, scl(b.U, uo)), u: b.U, v: d, w });
      if (s.back === 'slat') {
        // wood slats across, end panel to end panel (or to the bench's run ends), on the lean
        const n = Math.max(3, Math.round((Lp - 0.08) / 0.11)), sH = 0.07, t = 0.022;
        for (let k = 0; k < n; k++) {
          const along = 0.06 + ((Lp - 0.1) * k) / (n - 1), c = add(F0, add(scl(d, along), scl(w, -t / 2 - 0.0005)));
          // (the slats' rear face sits on the lean line, whose top meets the panel: posts behind carry them)
          longBar('back.slat.' + k + tag, wood, add(c, scl(b.U, -hp)), add(c, scl(b.U, hp)), d, sH / 2, t / 2, 0.003, kWood);
        }
        // two posts behind the slats, on the panel, at the run's thirds
        for (const f of [0.2, 0.8]) {
          const u = pa + (pb - pa) * f, top0 = add(F0, scl(b.U, u - (pa + pb) / 2));
          const bot = add(top0, scl(w, -0.023)), tp = add(top0, add(scl(d, Lp - 0.02), scl(w, -0.023)));
          // (it leans on the lean line: its foot on the seat, its top against the panel's face)
          m.as('back.post.' + (f < 0.5 ? 0 : 1) + tag, wood, () => K.wood(m, d, () => K.rbox(m, scl(add(bot, tp), 0.5), d, Math.hypot(...sub(tp, bot)) / 2, b.U, 0.02, w, 0.012, hi ? 0.003 : 0, kWood)), { joint: true });
        }
      } else if (s.back === 'channel' && hi) {
        // vertical channels, each its own crowned roll
        const nc = Math.max(3, Math.round((pb - pa) / 0.16)), cw = (pb - pa) / nc;
        for (let k = 0; k < nc; k++) {
          const uo = -hp + (k + 0.5) * cw, hcw = cw / 2;
          slab('back.pad.' + k + tag, backMat, bfr(uo), F.densify(rrect(hcw, Lp / 2, 0.035, 2).map(([x, y]) => [x, y + Lp / 2]), 0.25), -padT, 0, 0.022, kBack,
            { nE: 2, nT: 2, top: (u) => 0.012 * Math.max(0, 1 - (u * u) / (hcw * hcw)) });
        }
      } else {
        // one pad (plain, button, high; a channel back at L1); a wood seat's back is a board
        slab('back.pad' + tag, backMat, bfr(0), F.densify(rrect(hp, Lp / 2, padBack ? 0.045 : 0.012, hi ? 3 : 1).map(([x, y]) => [x, y + Lp / 2]), hi ? 0.25 : 0.6), -padT, 0, hi ? (padBack ? 0.025 : 0.004) : 0, kBack,
          { nE: hi && padBack ? 3 : 1, nT: 1, inset: hi ? (padBack ? 0.02 : 0.008) : 0 }, padBack ? {} : { grain: b.U });
        if (hi && s.back === 'button') {
          // buttons in a diamond grid, sunk into the pad's face
          const nu = Math.max(3, Math.round((pb - pa) / 0.16)), nv = Math.max(2, Math.round((Lp - 0.16) / 0.14));
          for (let r = 0; r < nv; r++) for (let q = 0; q < nu - (r % 2); q++) {
            const u = -hp + ((pb - pa) / nu) * (q + 0.5 + (r % 2) * 0.5), v = 0.1 + ((Lp - 0.2) * r) / Math.max(1, nv - 1);
            const bump = 0;
            lathe('button.' + r + '.' + q + tag, cover, add(add(F0, scl(b.U, u)), add(scl(d, v), scl(w, bump - 0.005))), w, [[0, 0.013], [0.007, 0.013], [0.01, 0.008]], 10, kBtn);
          }
        }
      }
      // ---- end panels where the bench ends free: a sloped front down to the seat
      const endOutline = [[0, 0], [V, 0], [V, Hb], [vb - lean * 0.6, Hb], [0, sh + 0.06]];
      for (const [e, u0] of [[0, b.ua - et], [1, b.ub]]) {
        if (!b.ends[e]) continue;
        // (w = Vd x Z is the bench's U in every layout: the panel spans u0..u0 + et)
        slab('end.' + e + tag, wood, { o: P(b, u0, 0, 0), u: b.Vd, v: Z, w: cross(b.Vd, Z) }, F.densify(endOutline, hi ? 0.25 : 0.6), 0, et, hi ? 0.004 : 0, kWood, { nE: 1, nT: 1 }, { grain: Z });
        if (s.back === 'high') {
          // a coat hook on the end panel's outer face, near the top
          const out = e === 0 ? -1 : 1, hc = P(b, e === 0 ? b.ua - et : b.ub + et, V - 0.12, Hb - 0.12);
          const dir = scl(b.U, out);
          rod('hook.' + e + tag, 'brass', add(hc, scl(dir, -0.004)), add(hc, scl(dir, 0.05)), 0.005, kBrass, { n: 8 });
          lathe('hook.' + e + '.ball' + tag, 'brass', add(hc, scl(dir, 0.05)), Z, [[-0.004, 0.006], [0.004, 0.008], [0.012, 0.004]], 8, kBrass);
        }
      }
    });
    // ---- the corner blocks between two leaning backs (corner and U)
    if (s.layout === 'corner' || s.layout === 'u') {
      const x0 = -W / 2, x1 = W / 2, yb = D / 2;
      box('back.corner.0', backMat, x0 + bt, x0 + bt + lean, yb - bt - lean, yb - bt, edgeTop - 0.003, zPad1, 0.004, kBack);
      if (s.layout === 'u') box('back.corner.1', backMat, x1 - bt - lean, x1 - bt, yb - bt - lean, yb - bt, edgeTop - 0.003, zPad1, 0.004, kBack);
    }
    // ---- on top of the back
    const x0 = -W / 2, x1 = W / 2, yb = D / 2;
    if (s.cap === 'wood') {
      if (s.layout === 'double') box('cap', wood, x0 + et, x1 - et, -V + vb - 0.015, V - vb + 0.015, Hb, Hb + 0.025, 0.004, kWood);
      else {
        box('cap', wood, s.layout === 'single' ? x0 + et : x0, s.layout === 'u' ? x1 : x1 - et, yb - bt - 0.015, yb, Hb, Hb + 0.025, 0.004, kWood);
        if (s.layout !== 'single') box('cap.side.0', wood, x0, x0 + bt + 0.015, -D / 2 + et, yb - bt, Hb, Hb + 0.025, 0.004, kWood);
        if (s.layout === 'u') box('cap.side.1', wood, x1 - bt - 0.015, x1, -D / 2 + et, yb - bt, Hb, Hb + 0.025, 0.004, kWood);
      }
    } else if (s.cap === 'glass') {
      // a channel on the two backs, a glass divider standing in it
      box('cap', 'aluminum', x0 + et, x1 - et, -0.02, 0.02, Hb, Hb + 0.03, 0.002, lin(0xc4c8cc));
      box('cap.glass', 'glass', x0 + et + 0.002, x1 - et - 0.002, -0.004, 0.004, Hb + 0.012, Hb + 0.4, 0, kGlass, { as: { sharp: true, solid: false } });
    } else if (s.cap === 'planter') {
      // a trough across the two backs, soil, and clipped faux shrubs in a row
      const tH = 0.16, ti = 0.015;
      box('cap', wood, x0 + et, x1 - et, -bt - 0.02, bt + 0.02, Hb, Hb + tH, 0.004, kWood);
      if (hi) box('cap.soil', 'felt', x0 + et + ti, x1 - et - ti, -bt - 0.02 + ti, bt + 0.02 - ti, Hb + tH - 0.002, Hb + tH + 0.001, 0, lin(0x3a2a1e), sharp);
      const n = Math.max(3, Math.round((W - 2 * et) / 0.22)), sp = (W - 2 * et) / n, rr = Math.min(sp * 0.55, 0.1);
      if (hi) for (let k = 0; k < n; k++) {
        const cx = x0 + et + (k + 0.5) * sp;
        lathe('cap.plant.' + k, 'fabric', [cx, 0, Hb + tH - 0.01], Z, [[0, rr * 0.5], [rr * 0.4, rr * 0.95], [rr * 0.9, rr], [rr * 1.4, rr * 0.8], [rr * 1.75, rr * 0.35]], 10, lin(s.colors.leaf));
      }
      else box('cap.plant', 'fabric', x0 + et + sp / 2 - rr, x1 - et - sp / 2 + rr, -rr, rr, Hb + tH - 0.01, Hb + tH - 0.01 + rr * 1.75, 0, lin(s.colors.leaf), sharp);
    }
    // the back's height, at its middle
    probes.push({ name: 'back height', x: (x0 + x1) / 2 + 0.013, y: s.layout === 'double' ? -V + vb + bt / 2 : yb - bt / 2, range: s.cap === 'plain' ? (s.back === 'high' ? [1.15, 1.25] : [0.95, 1.1]) : [0.95, 2] });
    return { probes, seats, surfaces: [], mount: 'floor', clearance: { front: 0.7, back: 0, side: 0 }, collideSplit: [sh + 0.02] };
  }
})();
