// Stairs and hatches for the furniture catalog (INTERIORS_GUIDE.md section 6, family `stair`): the
// pieces a room recipe drops in to say "there is another floor".
// - `down`: a straight stair from the room's floor (z = 0) down into a basement. The entry (the top
//   nosing) is the front edge of the floor opening (toward -y); the flight runs down toward +y. The
//   treads are drawn as far as the opening reaches (headroom: 2.03 m under the floor's edge), the
//   first seven in full light, the rest fading into the dark, the far end a black void under the
//   floor's header. Round the opening: a guard (`enclosure: rail`, 1.07 m, open at the entry) or a
//   partition box with a cased door opening and a landing at the top (`walls`).
// - `hatch`: a pub cellar hatch, two leaves (steel diamond plate or wood boards) in a steel frame,
//   flush with the floor when closed (meta.floor: walked over); open, the leaves stand up at the
//   sides, a fold-up safety rail closes the sides and the far end, and a steep ladder stair goes
//   down from the entry end (-y) to the cellar floor.
// - `up`: the bottom of a stair up to the floor above, the whole flight to the upper floor's level
//   (z = fh), with a sloped balustrade or walls each side; the room's ceiling is cut where the
//   flight passes through it (meta.opening, up: true).
// Pieces set into the floor carry meta.wall (the checker's exemption from standing on the floor:
// they reach below it) and meta.opening {rect, z, depth}: the floor (or ceiling) hole the room must
// cut. meta.entry: the edge a walker comes in by. Loads after js/furnish-equipment.js (F.kitTools).
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish, K = MB.meshkit;
  const { lin } = K;
  const pick = F.pick, SHARP = F.SHARP;
  const CONC = 'floor.sealed-concrete.0';
  const GUARD = 1.07, HEAD = 2.03, FLOOR_T = 0.25, SHOWN = 7;
  // the steepest riser each pitch allows: the US codes' 196 mm less a margin; Japan's general
  // buildings 220 mm (going at least 210)
  const RMAX = { code: 0.185, steep: 0.22 };
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  // a convex outline [[y, z], ...] cut by the half-plane a*y + b*z <= c (orientation kept)
  function clip(P, a, b, c) {
    const out = [], f = (p) => a * p[0] + b * p[1] - c;
    for (let i = 0; i < P.length; i++) {
      const p = P[i], q = P[(i + 1) % P.length], fp = f(p), fq = f(q);
      if (fp <= 1e-9) out.push(p);
      if ((fp < -1e-9 && fq > 1e-9) || (fp > 1e-9 && fq < -1e-9)) { const t = fp / (fp - fq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    }
    // (drop corners closer than a millimeter: slab() needs distinct corners)
    return out.filter((p, i) => { const q = out[(i + 1) % out.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.001; });
  }

  // a long convex outline (y, z) drawn as a prism across x from xa to xb in pieces at most 0.7 m long
  // (cut square to its longer extent), each its own part name.i: one long slab fans into slivers
  function longPrism(prism, name, mat, P, xa, xb, k, o) {
    const ys = P.map((p) => p[0]), zs = P.map((p) => p[1]);
    const ax = Math.max(...ys) - Math.min(...ys) >= Math.max(...zs) - Math.min(...zs) ? 0 : 1, lo = Math.min(...(ax ? zs : ys)), hi = Math.max(...(ax ? zs : ys));
    const n = Math.max(1, Math.ceil((hi - lo) / 0.7));
    // (each cut kept 4 cm clear of the outline's corners: a cut beside one leaves a sliver)
    const cs = P.map((p) => p[ax]);
    const cuts = [lo];
    for (let i = 1; i < n; i++) { let c = lo + ((hi - lo) * i) / n; for (let t = 0; t < 4 && cs.some((q) => Math.abs(q - c) < 0.04); t++) c += 0.04; if (c > cuts[cuts.length - 1] + 0.1 && c < hi - 0.1) cuts.push(c); }
    cuts.push(hi);
    for (let i = 0; i < cuts.length - 1; i++) {
      const a = cuts[i], b = cuts[i + 1];
      // (corners snapped just off the checker's 0.1 mm weld grid, so float noise never splits one)
      let Q = clip(clip(P, ax ? 0 : -1, ax ? -1 : 0, -a), ax ? 0 : 1, ax ? 1 : 0, b);
      if (Q.length < 3) continue;
      if (o.hi !== false) Q = F.densify(Q, 0.25);
      Q = Q.map((p) => p.map((v) => (Math.round(v * 1e4) + 0.3) / 1e4));
      prism(name + '.' + i, mat, Q, xa, xb, 0, k, Object.assign({ step: 100 }, o));
    }
  }

  F.family({
    id: 'stair', name: 'Stairs and hatches', kind: 'stair',
    budget: (s) => (s.kind === 'hatch' ? { l0: 9000, l1: 1200 } : { l0: 16000, l1: 2400 }),
    slots: {
      kind: ['down', 'hatch', 'up'],
      make: ['painted', 'wood', 'steel'],
      pitch: ['code', 'steep'],
      enclosure: ['rail', 'walls'],
      leaf: ['plate', 'wood'],
      state: ['closed', 'open'],
    },
    dims: {
      // clear width between the stringers' outer faces (a hatch: the opening across its two leaves)
      w: (s) => (s.kind === 'hatch' ? [0.9, 1.2] : s.pitch === 'steep' ? [0.76, 0.9] : [0.9, 1.1]),
      going: (s) => (s.pitch === 'steep' ? [0.21, 0.24] : [0.26, 0.29]),
      // floor to floor: the basement's depth, the cellar's, or the height to the floor above
      fh: (s) => (s.kind === 'hatch' ? [2.0, 2.5] : s.kind === 'up' ? [2.7, 3.3] : [2.6, 3.0]),
      // the hatch's length along y (the ladder's way)
      l: [1.0, 1.5],
      // the enclosure's partition height
      wallH: [2.13, 2.4],
    },
    rules(s) {
      const out = [], def = (k) => s[k] !== undefined && s.kind !== undefined;
      if (def('pitch') && s.pitch === 'steep' && s.make !== 'wood') out.push('a steep stair is wood');
      if (def('pitch') && s.kind === 'hatch' && s.pitch !== 'code') out.push('a hatch has its own ladder');
      if (def('enclosure') && s.kind === 'hatch' && s.enclosure !== 'rail') out.push('a hatch has a fold-up rail, not walls');
      if (def('leaf') && s.kind !== 'hatch' && s.leaf !== 'plate') out.push('only a hatch has leaves');
      if (def('state') && s.kind !== 'hatch' && s.state !== 'closed') out.push('only a hatch opens');
      return out;
    },
    bad: [{ kind: 'down', make: 'steel', pitch: 'steep' }, { kind: 'hatch', enclosure: 'walls' }, { kind: 'down', state: 'open' }],
    styles: {
      basement: { kind: ['down', 'up'], make: ['painted', 'steel'], pitch: ['code'] },
      pub: { kind: ['hatch', 'down'], make: ['wood'], pitch: ['code'], leaf: ['plate', 'wood'] },
      shop: { kind: ['down', 'hatch', 'up'], make: ['steel'], pitch: ['code'], leaf: ['plate'] },
      jp: { kind: ['down', 'up'], make: ['wood'], pitch: ['steep'], enclosure: ['walls', 'rail'] },
    },
    palette(s, r) {
      const paint = [0x6f7275, 0x7a3a2a, 0x4a5a48, 0x8a8478], white = [0xeeeae0, 0xe4e0d4, 0xd8d4c8];
      const stain = [F.STAIN.natural, F.STAIN.honey, F.STAIN.walnut, F.STAIN.espresso];
      const p = {};
      if (s.make === 'painted') Object.assign(p, { tread: pick(paint, r), riser: pick(white, r), string: pick(white, r), rail: pick([0x26272a, 0x2f5a3a, 0x6f7275], r) });
      else if (s.make === 'wood') {
        const st = s.pitch === 'steep' ? pick([F.STAIN.hinoki, F.STAIN.natural, F.STAIN.honey], r) : pick(stain, r);
        Object.assign(p, { tread: st, riser: r() < 0.5 ? st : pick(white, r), string: st, rail: st });
      } else Object.assign(p, { tread: pick([0xb8bcbe, 0xa8acae], r), riser: pick([0x6f7275, 0x26272a], r), string: pick([0x6f7275, 0x26272a, 0x2f5a3a], r), rail: pick([0xd8a520, 0x26272a, 0x6f7275], r) });
      p.wall = pick(s.pitch === 'steep' ? [0xe8e0cc, 0xd8ccb0] : [0xe8e6e0, 0xd8d8d2, 0xc8c4b8], r);
      p.lining = pick([0x7a7670, 0x8a8682, 0x6a6864], r);
      p.leaf = s.leaf === 'wood' ? pick([F.STAIN.walnut, F.STAIN.espresso, F.STAIN.honey], r) : pick([0xb0b4b6, 0x9aa0a4], r);
      p.seed = Math.floor(r() * 1e9);
      return p;
    },
    details(s) {
      if (s.kind === 'hatch') return ['frame', 'leaf', 'handle', ...(s.state === 'open' ? ['rail', 'hinge', 'stay', 'ladder', 'collar', 'cellar'] : [])];
      const d = ['tread', 'stringer', 'handrail'];
      if (s.kind === 'down' || s.enclosure === 'walls') d.push('bracket');
      if (s.pitch !== 'steep') d.push('riser');
      if (s.kind === 'down') d.push('nosing', 'lining', 'header', 'void');
      else d.push('landing');
      if (s.enclosure === 'walls') d.push('wall', s.kind === 'down' ? 'casing' : 'wall');
      else d.push(s.kind === 'down' ? 'post' : 'newel', s.kind === 'down' ? 'guardrail' : 'baluster');
      return d;
    },
    build: (s, lod, m) => (s.kind === 'hatch' ? buildHatch(s, lod, m) : buildFlight(s, lod, m)),
  });

  // ---- a flight, down or up ----------------------------------------------------------------------
  function buildFlight(s, lod, m) {
    const hi = lod === 0;
    const T = F.kitTools(m, hi), { box, lathe, rod, prism } = T;
    const down = s.kind === 'down', steep = s.pitch === 'steep', steel = s.make === 'steel', walls = s.enclosure === 'walls';
    const W = s.w, g = s.going, n = Math.ceil(s.fh / RMAX[s.pitch] - 1e-9), rise = s.fh / n;
    const nose = steel ? 0.02 : steep ? 0.015 : 0.025, rt = steel ? 0.006 : 0.019, tt = steel ? 0.04 : steep ? 0.036 : 0.032;
    const st = steel ? 0.016 : 0.038, LT = 0.02, WT = 0.1, D = steel ? 0.25 : 0.28;
    const C = s.colors, kT = lin(C.tread), kR = lin(C.riser), kS = lin(C.string), kRail = lin(C.rail), kWall = lin(C.wall), kLin = lin(C.lining), kDark = lin(0x0c0c0d);
    const treadMat = steel ? 'treadplate' : s.make === 'painted' ? 'plastic' : steep && C.tread === F.STAIN.hinoki ? 'hinoki' : s.make === 'painted' ? 'plastic' : 'oak';
    const riserMat = steel ? 'powder' : C.riser === C.tread && s.make === 'wood' ? treadMat : 'plastic';
    const strMat = steel ? 'powder' : s.make === 'painted' ? 'plastic' : treadMat;
    const railMat = steel ? 'powder' : s.make === 'painted' ? 'powder' : treadMat;
    const xi = W / 2 - st; // (the treads run between the stringers' inner faces)
    const collide = [], probes = [];
    const meta = { wall: true, clearance: { front: 0.9, back: 0, side: 0 }, collide, probes };
    probes.push({ name: 'riser', size: true, value: rise, range: steep ? [0.15, 0.22] : [0.15, 0.196] });
    probes.push({ name: 'going', size: true, value: g, range: steep ? [0.21, 0.25] : [0.254, 0.3] });
    probes.push({ name: 'width', size: true, value: W, range: steep ? [0.75, 0.95] : [0.9, 1.2] });
    const grain = (fn) => (steel || s.make === 'painted' ? fn() : K.wood(m, [1, 0, 0], fn, 0.8));

    if (down) {
      // treads in the opening: headroom 2.03 m under the floor's edge at its far end
      const k = Math.min(n - 1, Math.ceil((HEAD + FLOOR_T) / rise));
      const Lo = k * g + nose, ya = +(-Lo / 2).toFixed(4), yE = +(ya + Lo).toFixed(4);
      const fade = (j) => (j <= SHOWN ? 0 : Math.min(0.88, (0.92 * (j - SHOWN)) / (k - SHOWN + 1)));
      // the nosing line: tread j's nosing at (ya + j g + nose, -j rise)
      const zN = (y) => (-rise * (y - ya - nose)) / g;
      meta.opening = { rect: [-W / 2, ya, W / 2, yE], z: 0, depth: s.fh };
      meta.entry = { side: 'front', y: ya, x0: -W / 2, x1: W / 2 };
      meta.sunk = s.fh;
      meta.flight = { risers: n, rise: +rise.toFixed(4), going: g, drawn: k };
      // the landing nosing at the floor's edge, 2 mm proud
      grain(() => box('nosing', steel ? 'aluminum' : treadMat, -W / 2, W / 2, ya - 0.04, ya + nose, -0.02, 0.002, 0.003, steel ? lin(0xc8ccce) : kT));
      collide.push({ min: [-W / 2, ya - 0.04, -0.02], max: [W / 2, ya + nose, 0.002] });
      for (let j = 1; j <= k; j++) {
        const f = fade(j), y0 = ya + (j - 1) * g - rt, y1 = ya + j * g + nose, z = -j * rise;
        grain(() => box('tread.' + j, treadMat, -xi, xi, y0, y1, z - tt, z, hi ? 0.004 : 0, mix(kT, kDark, f)));
        if (!steep && hi) box('riser.' + j, riserMat, -xi, xi, y0, y0 + rt, z, j === 1 ? -0.02 : z + rise - tt, hi && rt > 0.01 ? 0.002 : 0, mix(kR, kDark, f), rt > 0.01 ? undefined : SHARP);
        collide.push({ min: [-W / 2, y0, zN(y1) + 0.05 - D - 0.01], max: [W / 2, y1, Math.min(0, zN(y0) + 0.06)] });
      }
      // the stringers, cut plumb at both ends and under the nosing at the top
      const sOut = clip(clip(clip([[ya - 1, zN(ya - 1) + 0.05 - D], [yE + 1, zN(yE + 1) + 0.05 - D], [yE + 1, zN(yE + 1) + 0.05], [ya - 1, zN(ya - 1) + 0.05]], 0, 1, -0.02), -1, 0, -ya), 1, 0, yE);
      for (const sx of [-1, 1]) longPrism(prism, 'stringer.' + (sx > 0 ? 1 : 0), strMat, sOut, sx > 0 ? xi : -W / 2, sx > 0 ? W / 2 : -xi, mix(kS, kDark, 0.25), { axis: 'x', as: { joint: true }, hi });
      // the shaft's lining (concrete), lighter above, dark below; its top 2 mm under the floor
      const lOut = clip(clip(clip([[ya, zN(ya) + 0.05 - D], [yE, zN(yE) + 0.05 - D], [yE, -0.002], [ya, -0.002]], 0, 1, 0), -1, 0, -ya), 1, 0, yE);
      const zCut = -1.25, up = clip(lOut, 0, -1, -zCut), lo = clip(lOut, 0, 1, zCut);
      for (const sx of [-1, 1]) {
        const xa = sx > 0 ? W / 2 : -W / 2 - LT, xb = sx > 0 ? W / 2 + LT : -W / 2, i = sx > 0 ? 1 : 0;
        longPrism(prism, 'lining.' + i, CONC, up, xa, xb, kLin, { axis: 'x', hi });
        if (lo.length > 2) longPrism(prism, 'lining.' + i + '.low', CONC, lo, xa, xb, mix(kLin, kDark, 0.7), { axis: 'x', hi });
        collide.push({ min: [xa, ya, zN(yE) + 0.05 - D], max: [xb, yE, 0] });
      }
      // the header (the floor's edge at the far end) and the black void under it
      box('header', CONC, -W / 2 - LT, W / 2 + LT, yE, yE + LT, -FLOOR_T, -0.002, hi ? 0.003 : 0, mix(kLin, kDark, 0.3));
      { const z0 = -k * rise - tt, z1 = -FLOOR_T; m.as('void', 'felt', () => K.rbox(m, [0, yE + 0.006, (z0 + z1) / 2], [1, 0, 0], W / 2, [0, 1, 0], 0.006, [0, 0, 1], (z1 - z0) / 2, 0, kDark), { sharp: true }); }
      collide.push({ min: [-W / 2 - LT, yE, -k * rise - tt], max: [W / 2 + LT, yE + LT, 0] });
      // the handrail on the +x side: 0.9 m over the nosings, on brackets from the lining (and the
      // enclosure's wall); its top end returns to the entry post or runs on level 0.3 m to the wall
      const zH = (y) => zN(y) + 0.9, xr = W / 2 - 0.065, rr = 0.021;
      const yH0 = walls ? ya : ya + 0.035, yH1 = yE - 0.04;
      handrail(T, hi, railMat, kRail, xr, yH0, yH1, zH, rr, collide, '', W / 2);
      const bys = [];
      for (let y = yH1 - 0.15; y > yH0 + 0.1; y -= 1.1) bys.push(y);
      bys.forEach((y, i) => { if (walls || zH(y) - 0.075 < -0.03) bracket(T, hi, 'bracket.' + i, W / 2, xr, y, zH(y), rr, kRail); });
      if (walls) {
        // level run at the top: 0.3 m back over the landing, then into the wall
        const zt = zH(ya);
        rod('handrail.top', railMat, [xr, ya - 0.3, zt], [xr, ya + 0.002, zt], rr, kRail, { n: hi ? 12 : 6 });
        rod('handrail.ret', railMat, [W / 2, ya - 0.3, zt], [xr, ya - 0.3, zt], rr * 0.85, kRail, { n: hi ? 12 : 6 });
        bracket(T, hi, 'bracket.top', W / 2, xr, ya - 0.12, zt, rr, kRail);
        collide.push({ min: [xr - rr - 0.01, ya - 0.3 - rr, zt - 0.1], max: [W / 2, ya + 0.05, zt + rr] });
      } else {
        rod('handrail.ret', railMat, [xr, yH0, zH(yH0)], [W / 2 + 0.002, yH0, zH(yH0)], rr * 0.85, kRail, { n: hi ? 12 : 6 });
      }
      probes.push({ name: 'handrail', size: true, value: 0.9, range: [0.864, 0.965] });
      if (walls) enclosureDown(); else guardDown();

      function guardDown() {
        // posts on the opening's edge (over the lining), rails at 1.07, open at the entry
        const ph = steel ? 0.024 : s.make === 'painted' ? 0.045 : 0.04, xp = W / 2 + ph;
        const ys = [ya + ph, yE + ph], span = yE - ya, nMid = Math.max(0, Math.ceil(span / 1.5) - 1);
        const sideY = [ys[0]]; for (let i = 1; i <= nMid; i++) sideY.push(ya + ph + ((yE - ya) * i) / (nMid + 1)); sideY.push(ys[1]);
        guardRun(sideY, xp, ph);
        probes.push({ name: 'guard', x: xp, y: (sideY[0] + sideY[1]) / 2, range: [1.06, 1.1] });
        // (a steel post's foot plate reaches 4.5 cm round it)
        const fo = steel ? 0.022 : 0;
        for (const sx of [-1, 1]) collide.push({ min: [sx > 0 ? W / 2 - fo : -W / 2 - 2 * ph - fo, ya - fo, -0.002], max: [sx > 0 ? W / 2 + 2 * ph + fo : -W / 2 + fo, yE + 2 * ph + fo, GUARD] });
        collide.push({ min: [-W / 2, yE - fo, -0.002], max: [W / 2, yE + 2 * ph + fo, GUARD] });
      }
      function guardRun(sideY, xp, ph) {
        const yF = sideY[sideY.length - 1], zT = GUARD - 0.024;
        const posts = [];
        for (const sx of [-1, 1]) for (const y of sideY) posts.push([sx * xp, y]);
        posts.forEach(([x, y], i) => {
          if (steel) {
            lathe('post.' + i + '.foot', 'powder', [x, y, -0.002], [0, 0, 1], [[0, 0.045], [0.008, 0.045], [0.008, 0.03], [0.02, ph]], hi ? 16 : 6, kRail);
            rod('post.' + i, 'powder', [x, y, 0.018], [x, y, zT - 0.012], ph, kRail, { n: hi ? 12 : 6 });
          } else {
            grain(() => box('post.' + i, railMat, x - ph, x + ph, y - ph, y + ph, -0.002, GUARD - 0.04, hi ? 0.005 : 0, kRail));
          }
        });
        // the rails: top rails the sides' whole length and across the far end between them; the
        // lower rails, toe boards and balusters in each bay between two posts
        const bays = [];
        for (const sx of [-1, 1]) for (let i = 0; i < sideY.length - 1; i++) bays.push(['s' + (sx > 0 ? 1 : 0) + '.' + i, [sx * xp, sideY[i]], [sx * xp, sideY[i + 1]], true]);
        bays.push(['f', [-xp, yF], [xp, yF], false]);
        const hw = s.make === 'painted' ? 0.045 : 0.04;
        if (steel) {
          for (const sx of [-1, 1]) rod('guardrail.s' + (sx > 0 ? 1 : 0) + '.top', 'powder', [sx * xp, sideY[0], zT], [sx * xp, yF, zT], 0.021, kRail, { n: hi ? 12 : 6 });
          rod('guardrail.f.top', 'powder', [-xp + 0.019, yF, zT], [xp - 0.019, yF, zT], 0.021, kRail, { n: hi ? 12 : 6 });
        } else {
          for (const sx of [-1, 1]) grain(() => box('guardrail.s' + (sx > 0 ? 1 : 0) + '.top', railMat, sx * xp - hw, sx * xp + hw, sideY[0] - ph, yF + ph, GUARD - 0.04, GUARD, hi ? 0.004 : 0, kRail));
          grain(() => box('guardrail.f.top', railMat, -xp + hw, xp - hw, yF - hw, yF + hw, GUARD - 0.04, GUARD, hi ? 0.004 : 0, kRail));
        }
        for (const [nm, a, b, alongY] of bays) {
          // (the bay between the posts' faces, u0..u1 along its run)
          const u0 = (alongY ? a[1] : a[0]) + ph, u1 = (alongY ? b[1] : b[0]) - ph, c = alongY ? a[0] : a[1];
          const B = (name, mat, ua, ub, h, z0, z1, r, k, o) => (alongY ? box(name, mat, c - h, c + h, ua, ub, z0, z1, r, k, o) : box(name, mat, ua, ub, c - h, c + h, z0, z1, r, k, o));
          if (steel) {
            const P = (u, z) => (alongY ? [c, u, z] : [u, c, z]);
            rod('guardrail.' + nm + '.mid', 'powder', P(u0, 0.53), P(u1, 0.53), 0.017, kRail, { n: hi ? 10 : 5 });
            B('guardrail.' + nm + '.toe', 'powder', u0, u1, 0.003, 0.004, 0.1, 0, kRail, SHARP);
          } else if (s.make === 'painted') {
            grain(() => B('guardrail.' + nm + '.mid', railMat, u0, u1, 0.019, 0.5, 0.59, hi ? 0.004 : 0, kRail));
            grain(() => B('guardrail.' + nm + '.shoe', railMat, u0, u1, 0.019, 0.06, 0.15, hi ? 0.004 : 0, kRail));
          } else {
            grain(() => B('guardrail.' + nm + '.shoe', railMat, u0, u1, 0.03, 0.06, 0.1, hi ? 0.004 : 0, kRail));
            // balusters 0.12 apart: a 4 inch sphere never passes
            const L = u1 - u0, nb = Math.ceil(L / 0.12) - 1, bw = 0.016;
            if (hi) for (let i = 1; i <= nb; i++) { const u = u0 + (L * i) / (nb + 1); B('baluster.' + nm + '.' + i, railMat, u - bw, u + bw, bw, 0.1, GUARD - 0.04, 0.003, kRail); }
          }
        }
      }
      function enclosureDown() {
        // the partition box: two side walls, the far wall, the front wall with its door opening
        // and casing, a lid; a landing (the stair's width, at least 0.9) inside the door
        const H = s.wallH, land = Math.max(0.9, W), yF = ya - land - WT, dw = Math.min(0.91, Math.max(0.76, W - 0.14)), DH = 2.03;
        for (const sx of [-1, 1]) {
          const xa = sx > 0 ? W / 2 : -W / 2 - WT, xb = sx > 0 ? W / 2 + WT : -W / 2;
          box('wall.' + (sx > 0 ? 1 : 0), 'plastic', xa, xb, yF, yE + WT, 0, H, hi ? 0.004 : 0, kWall);
          collide.push({ min: [xa, yF, 0], max: [xb, yE + WT, H] });
        }
        box('wall.far', 'plastic', -W / 2, W / 2, yE, yE + WT, 0, H, hi ? 0.004 : 0, kWall);
        for (const sx of [-1, 1]) box('wall.jamb' + (sx > 0 ? 1 : 0), 'plastic', sx > 0 ? dw / 2 : -W / 2, sx > 0 ? W / 2 : -dw / 2, yF, yF + WT, 0, H, hi ? 0.004 : 0, kWall);
        box('wall.head', 'plastic', -dw / 2, dw / 2, yF, yF + WT, DH, H, hi ? 0.004 : 0, kWall);
        box('wall.lid', 'plastic', -W / 2 - WT, W / 2 + WT, yF, yE + WT, H, H + 0.016, hi ? 0.003 : 0, kWall);
        // the casing round the door, on the room's face
        const cw = 0.07, ct = 0.016, kc = s.make === 'wood' ? kT : lin(0xf0eee8), cm = s.make === 'wood' ? treadMat : 'plastic';
        for (const sx of [-1, 1]) box('casing.' + (sx > 0 ? 1 : 0), cm, sx > 0 ? dw / 2 : -dw / 2 - cw, sx > 0 ? dw / 2 + cw : -dw / 2, yF - ct, yF, 0, DH + cw, hi ? 0.003 : 0, kc);
        box('casing.head', cm, -dw / 2 - cw - 0.01, dw / 2 + cw + 0.01, yF - ct, yF, DH + cw, DH + cw + 0.02, hi ? 0.003 : 0, kc);
        collide.push({ min: [-W / 2, yE, 0], max: [W / 2, yE + WT, H] });
        for (const sx of [-1, 1]) collide.push({ min: [sx > 0 ? dw / 2 - 0.0 : -W / 2, yF - ct, 0], max: [sx > 0 ? W / 2 : -dw / 2, yF + WT, H] });
        collide.push({ min: [-dw / 2 - cw - 0.01, yF - ct, DH], max: [dw / 2 + cw + 0.01, yF + WT, H] });
        collide.push({ min: [-W / 2 - WT, yF, H - 0.01], max: [W / 2 + WT, yE + WT, H + 0.016] });
        meta.entry = { side: 'front', y: yF - ct, x0: -dw / 2, x1: dw / 2, door: dw };
        meta.clearance.front = 0.9;
      }
      return meta;
    }

    // ---- up: the whole flight to the floor above -------------------------------------------------
    const yb = +(-((n - 1) * g + 0.3) / 2).toFixed(4); // (the bottom riser's face)
    const yT = yb + (n - 1) * g, yEnd = yT + 0.3; // (the top riser; the landing's edge piece ends 0.3 past it)
    // the nosing line: tread j's nosing at (yb + (j-1) g - nose, j rise)
    const zN = (y) => rise * ((y - yb + nose) / g + 1);
    meta.opening = { rect: [-W / 2, yb + Math.max(0, (s.fh - FLOOR_T - HEAD) / rise - 1) * g, W / 2, yEnd], z: s.fh, depth: FLOOR_T, up: true };
    meta.entry = { side: 'front', y: yb - nose, x0: -W / 2, x1: W / 2 };
    meta.flight = { risers: n, rise: +rise.toFixed(4), going: g, drawn: n - 1 };
    for (let j = 1; j <= n - 1; j++) {
      const y0 = yb + (j - 1) * g - nose, y1 = yb + j * g + rt, z = j * rise;
      grain(() => box('tread.' + j, treadMat, -xi, xi, y0, y1, z - tt, z, hi ? 0.004 : 0, kT));
      collide.push({ min: [-W / 2, y0, Math.max(0, zN(y0) + 0.05 - D - 0.01)], max: [W / 2, y1, Math.min(s.fh, zN(y1) + 0.06)] });
    }
    if (!steep) for (let j = 1; j <= n; j++) {
      const y0 = yb + (j - 1) * g;
      box('riser.' + j, riserMat, -xi, xi, y0, y0 + rt, (j - 1) * rise, j * rise - tt, hi && rt > 0.01 ? 0.002 : 0, kR, rt > 0.01 ? undefined : SHARP);
    }
    // the upper floor's edge: a landing nosing 0.3 deep at z = fh
    grain(() => box('landing', steel ? 'aluminum' : treadMat, -W / 2, W / 2, yT - nose, yEnd, s.fh - tt, s.fh, hi ? 0.004 : 0, steel ? lin(0xc8ccce) : kT));
    collide.push({ min: [-W / 2, yT - nose, zN(yT) - D], max: [W / 2, yEnd, s.fh] });
    collide.push({ min: [-W / 2, yb - nose - 0.01, 0], max: [W / 2, yb + rt, rise + 0.06] });
    const sOut = clip(clip(clip(clip([[yb - 2, zN(yb - 2) + 0.05 - D], [yEnd + 2, zN(yEnd + 2) + 0.05 - D], [yEnd + 2, zN(yEnd + 2) + 0.05], [yb - 2, zN(yb - 2) + 0.05]], 0, -1, 0), 0, 1, s.fh - tt), 1, 0, yEnd), -1, 0, -(yb - nose - 0.01));
    for (const sx of [-1, 1]) longPrism(prism, 'stringer.' + (sx > 0 ? 1 : 0), strMat, sOut, sx > 0 ? xi : -W / 2, sx > 0 ? W / 2 : -xi, kS, { axis: 'x', as: { joint: true }, hi });
    const zH = (y) => zN(y) + 0.9, rr = 0.021;
    if (walls) {
      // side walls the flight's length, to the upper floor; a handrail on each, on brackets
      for (const sx of [-1, 1]) {
        const xa = sx > 0 ? W / 2 : -W / 2 - WT, xb = sx > 0 ? W / 2 + WT : -W / 2;
        box('wall.' + (sx > 0 ? 1 : 0), 'plastic', xa, xb, yb - nose - 0.01, yEnd, 0, s.fh, hi ? 0.004 : 0, kWall);
        collide.push({ min: [xa, yb - nose - 0.01, 0], max: [xb, yEnd, s.fh] });
        // (the rail stops where it meets the walls' top, the upper floor's level: above it the stairwell
        // goes on through the ceiling)
        const xr = sx * (W / 2 - 0.065), y0 = yb - nose + 0.02, y1 = Math.min(yT - 0.05, yb - nose + ((s.fh - 0.12 - 0.9) / rise - 1) * g);
        handrail(T, hi, railMat, kRail, xr, y0, y1, zH, rr, collide, sx > 0 ? '' : '.l', sx > 0 ? W / 2 : -W / 2);
        for (let y = y0 + 0.15, i = 0; y < y1; y += 1.1, i++) bracket(T, hi, 'bracket.' + (sx > 0 ? '' : 'l') + i, sx * W / 2, xr, y, zH(y), rr, kRail);
      }
      probes.push({ name: 'handrail', size: true, value: 0.9, range: [0.864, 0.965] });
    } else {
      // a balustrade on each side: a newel at the foot, balusters from the stringer's top to the
      // rail 0.9 m over the nosings, the rail into the landing's edge at the top
      const ph = steel ? 0.024 : 0.045;
      for (const sx of [-1, 1]) {
        const i = sx > 0 ? 1 : 0, xp = sx * (W / 2 - st / 2), yN = yb - nose - ph - 0.01, hN = zH(yN + ph) + 0.06;
        if (steel) rod('newel.' + i, 'powder', [xp, yN, 0], [xp, yN, hN], ph, kRail, { n: hi ? 12 : 6 });
        else grain(() => box('newel.' + i, railMat, xp - ph, xp + ph, yN - ph, yN + ph, 0, hN, hi ? 0.005 : 0, kRail));
        collide.push({ min: [xp - ph, yN - ph, 0], max: [xp + ph, yN + ph, hN] });
        const y0 = yN + ph, y1 = yT - nose - 0.002, xr = xp;
        handrail(T, hi, railMat, kRail, xr, y0, y1, zH, rr, collide, '.' + i);
        // (the balusters between the stringer and the rail)
        for (let q = 0; q < 4; q++) { const a = y0 + ((y1 - y0) * q) / 4, b = y0 + ((y1 - y0) * (q + 1)) / 4; collide.push({ min: [xp - 0.03, a - 0.02, zN(a) + 0.03], max: [xp + 0.03, b + 0.02, zH(b) - rr] }); }
        // the rail's top end runs on into the landing's edge (its face at yT - nose)
        if (hi) {
          const nb = Math.floor((y1 - yN - 0.1) / 0.11);
          for (let b = 1; b <= nb; b++) {
            const y = yN + ph + 0.02 + b * 0.11 - 0.055;
            if (y > y1 - 0.06) break;
            const z0 = zN(y) + 0.05 - 0.004, z1 = zH(y) - rr + 0.004;
            if (steel) rod('baluster.' + i + '.' + b, 'powder', [xp, y, z0], [xp, y, z1], 0.007, kRail, { n: 8 });
            else box('baluster.' + i + '.' + b, railMat, xp - 0.014, xp + 0.014, y - 0.014, y + 0.014, z0, z1, 0.003, kRail, { as: { joint: true } });
          }
        }
      }
      probes.push({ name: 'guard', size: true, value: 0.9, range: [0.86, 0.965] });
    }
    return meta;
  }

  // a round handrail along the line z = zH(y) from y0 to y1 at x, in lengths; collision boxes in
  // four runs
  function handrail(T, hi, mat, k, x, y0, y1, zH, rr, collide, suffix = '', xWall = null) {
    T.rod('handrail' + suffix, mat, [x, y0, zH(y0)], [x, y1, zH(y1)], rr, k, { n: hi ? 12 : 6 });
    for (let i = 0; i < 4; i++) {
      const a = y0 + ((y1 - y0) * i) / 4, b = y0 + ((y1 - y0) * (i + 1)) / 4, za = zH(a), zb = zH(b), e = rr * Math.hypot(1, (zb - za) / (b - a));
      const xs = xWall == null ? [x - rr, x + rr] : [Math.min(x - rr, xWall), Math.max(x + rr, xWall)];
      collide.push({ min: [xs[0], a - rr, Math.min(za, zb) - e - 0.08], max: [xs[1], b + rr, Math.max(za, zb) + e] });
    }
  }
  // a handrail bracket: an arm out of the wall at xw to under the rail at xr, a post up to it
  function bracket(T, hi, name, xw, xr, y, zr, rr, k) {
    const zb = zr - 0.075, sx = Math.sign(xr - xw);
    T.lathe(name, 'powder', [xw, y, zb], [sx, 0, 0], [[0, 0.028], [0.006, 0.028], [0.006, 0.008], [0.004 + Math.abs(xw - xr), 0.008]], hi ? 12 : 6, k);
    T.rod(name + '.arm', 'powder', [xr, y, zb - 0.006], [xr, y, zr - rr + 0.004], 0.007, k, { n: hi ? 8 : 4 });
  }

  // ---- the cellar hatch --------------------------------------------------------------------------
  function buildHatch(s, lod, m) {
    const hi = lod === 0;
    const T = F.kitTools(m, hi), { box, lathe, rod, prism } = T;
    const W = s.w, L = s.l, x1 = W / 2, y0 = -L / 2, y1 = L / 2, open = s.state === 'open', wood = s.leaf === 'wood';
    const C = s.colors, kLeaf = lin(C.leaf), kFrame = lin(0x8a8e90), kRail = lin(0xd8a520), kLin = lin(C.lining), kDark = lin(0x0c0c0d);
    const lt = wood ? 0.032 : 0.006, top = 0.002, fw = 0.05, gap = 0.003;
    const collide = [], probes = [];
    const meta = { collide, probes, clearance: { front: open ? 0.9 : 0, back: 0, side: 0 } };
    meta.opening = { rect: [-x1, y0, x1, y1], z: 0, depth: s.fh };
    meta.entry = { side: 'front', y: y0, x0: -x1, x1 };
    // (collision round a hole a0..a1 by b0..b1, t thick, z0 to z1: four boxes, the hole left open)
    const ring = (a0, b0, a1, b1, t, z0, z1) => {
      collide.push({ min: [a0 - t, b0 - t, z0], max: [a0, b1 + t, z1] }, { min: [a1, b0 - t, z0], max: [a1 + t, b1 + t, z1] });
      collide.push({ min: [a0, b0 - t, z0], max: [a1, b0, z1] }, { min: [a0, b1, z0], max: [a1, b1 + t, z1] });
    };
    // the frame: an angle round the opening (flange flush with the leaves, leg down) and a lip the
    // leaves rest on; a center bar under the seam
    const zl = top - lt, legD = Math.max(0.07, lt + 0.04);
    if (!hi && !open) {
      // (far away, closed: one plate in the frame's outline)
      box('frame', wood ? 'oak' : 'treadplate', -x1 - fw, x1 + fw, y0 - fw, y1 + fw, top - legD, top, 0, kLeaf);
      collide.push({ min: [-x1 - fw, y0 - fw, top - legD], max: [x1 + fw, y1 + fw, top] });
      meta.floor = true;
      return meta;
    }
    for (const sx of [-1, 1]) {
      const i = sx > 0 ? 1 : 0, xa = sx > 0 ? x1 : -x1 - fw, xb = sx > 0 ? x1 + fw : -x1;
      box('frame.' + i, 'galvanized', xa, xb, y0 - fw, y1 + fw, top - 0.006, top, hi ? 0.0015 : 0, kFrame, SHARP);
      box('frame.' + i, 'galvanized', sx > 0 ? x1 : -x1 - 0.006, sx > 0 ? x1 + 0.006 : -x1, y0 - 0.0005, y1 + 0.0005, top - legD, top - 0.0055, 0, kFrame, SHARP);
      if (hi) box('frame.' + i, 'galvanized', sx > 0 ? x1 - 0.03 : -x1 + 0.0005, sx > 0 ? x1 - 0.0005 : -x1 + 0.03, y0 + 0.001, y1 - 0.001, zl - 0.008, zl, 0, kFrame, SHARP);
    }
    for (const sy of [-1, 1]) {
      const i = sy > 0 ? 3 : 2, ya = sy > 0 ? y1 : y0 - fw, yb2 = sy > 0 ? y1 + fw : y0;
      box('frame.' + i, 'galvanized', -x1, x1, ya, yb2, top - 0.006, top, 0, kFrame, SHARP);
      box('frame.' + i, 'galvanized', -x1 + 0.0005, x1 - 0.0005, sy > 0 ? y1 - 0.006 : y0, sy > 0 ? y1 : y0 + 0.006, top - legD, top - 0.0055, 0, kFrame, SHARP);
      if (hi) box('frame.' + i, 'galvanized', -x1 + 0.031, x1 - 0.031, sy > 0 ? y1 - 0.03 : y0 + 0.0065, sy > 0 ? y1 - 0.0065 : y0 + 0.03, zl - 0.008, zl, 0, kFrame, SHARP);
    }
    if (!open) box('frame.seam', 'galvanized', -0.02, 0.02, y0 + 0.031, y1 - 0.031, zl - 0.008, zl, 0, kFrame, SHARP);
    // (shut, one plate walked over; open, the frame's ring round the hole, nothing over it)
    if (!open) collide.push({ min: [-x1 - fw, y0 - fw, top - legD], max: [x1 + fw, y1 + fw, top] });
    else ring(-x1 + 0.03, y0 + 0.03, x1 - 0.03, y1 - 0.03, fw + 0.03, top - legD, top);
    // a leaf: closed, flush in the frame on the lip; open, stood up on its hinge at the outer edge
    // (its top face toward the opening)
    const lw = x1 - gap - gap / 2;
    const leaf = (sx) => {
      const i = sx > 0 ? 1 : 0;
      // (in the leaf's own frame: u across from the hinge inward 0..lw, v along y, w its thickness
      // 0..lt down from its top face)
      const P = (u, w) => (open ? [sx * (x1 + lt - w), top + u] : [sx * (x1 - gap - u), top - w]);
      const B = (name, mat, u0, u1, v0, v1, w0, w1, r, k, o) => {
        const a = P(u0, w0), b = P(u1, w1);
        const xa = Math.min(a[0], b[0]), xb = Math.max(a[0], b[0]), za = Math.min(a[1], b[1]), zb = Math.max(a[1], b[1]);
        box(name, mat, xa, xb, v0, v1, za, zb, r, k, o);
      };
      if (wood && hi) {
        // boards along y, 3 mm apart, on two battens underneath
        const nb = Math.max(3, Math.round(lw / 0.14)), bw = (lw - (nb - 1) * 0.003) / nb;
        for (let b = 0; b < nb; b++) K.wood(m, [0, 1, 0], () => B('leaf.' + i, 'oak', b * (bw + 0.003), b * (bw + 0.003) + bw, y0 + gap, y1 - gap, 0, lt, hi ? 0.002 : 0, mix(kLeaf, [1, 1, 1], ((b * 37) % 5) * 0.02)));
      } else B('leaf.' + i, wood ? 'oak' : 'treadplate', 0, lw, y0 + gap, y1 - gap, 0, lt, hi ? 0.0015 : 0, kLeaf, SHARP);
      if (!hi) return;
      // stiffeners under the leaf
      for (const v of [y0 + 0.12, y1 - 0.12]) B('leaf.' + i + '.rib', 'galvanized', 0.04, lw - 0.04, v - 0.02, v + 0.02, lt, lt + (wood ? 0.02 : 0.03), 0, kFrame, SHARP);
      // the recessed lift handle near the seam
      const hu = lw - 0.07;
      B('handle.' + i, 'iron', hu - 0.025, hu + 0.025, -0.06, 0.06, -0.0005, 0.0045, 0, lin(0x3a3c3e), SHARP);
      B('handle.' + i + '.grip', 'iron', hu - 0.006, hu + 0.006, -0.045, 0.045, -0.0012, 0.0025, 0, lin(0x101010), SHARP);
      return { P, B };
    };
    leaf(-1); leaf(1);
    if (!open) {
      meta.floor = true;
      probes.push({ name: 'flush', x: x1 - gap - 0.03, y: y0 + 0.25, range: [0, 0.004] });
      return meta;
    }
    meta.wall = true;
    meta.sunk = s.fh;
    // open: the leaves up the sides (their hinge knuckles at the frame), a stay each, the fold-up
    // safety rail round the sides and the far end, the collar (the floor's thickness), the ladder
    // stair from the entry end down to the cellar floor
    for (const sx of [-1, 1]) {
      const i = sx > 0 ? 1 : 0;
      for (const v of [y0 + 0.1, y1 - 0.1]) lathe('hinge.' + i + (v < 0 ? 'a' : 'b'), 'iron', [sx * (x1 + lt + 0.009), v - 0.05, top + 0.009], [0, 1, 0], [[0, 0.009], [0.1, 0.009]], hi ? 12 : 6, kFrame);
      rod('stay.' + i, 'iron', [sx * (x1 + lt), 0, top + 0.34], [sx * (x1 + fw - 0.012), 0.1, top + 0.004], 0.007, kFrame, { n: hi ? 8 : 4 });
      collide.push({ min: [sx > 0 ? x1 - 0.04 : -x1 - fw - 0.05, y0 - fw, 0], max: [sx > 0 ? x1 + fw + 0.05 : -x1 + 0.04, y1 + fw + 0.05, GUARD] });
    }
    // the rail: posts in sockets beside the frame, top rail 1.07 and a mid rail
    const pr = 0.019, xp = x1 + fw + 0.03, yq = y1 + fw + 0.03, posts = [[-xp, y0], [xp, y0], [-xp, yq], [xp, yq]];
    posts.forEach(([x, y], i) => {
      lathe('rail.socket.' + i, 'galvanized', [x, y, 0], [0, 0, 1], [[0, 0.035], [0.006, 0.035], [0.006, 0.026], [0.05, 0.026]], hi ? 16 : 6, kFrame);
      rod('rail.post.' + i, 'powder', [x, y, 0.05], [x, y, GUARD - pr], pr, kRail, { n: hi ? 12 : 6 });
    });
    for (const [nm, a, b] of [['s0', posts[0], posts[2]], ['s1', posts[1], posts[3]], ['f', posts[2], posts[3]]]) {
      rod('rail.' + nm + '.top', 'powder', [a[0], a[1], GUARD - pr], [b[0], b[1], GUARD - pr], pr, kRail, { n: hi ? 12 : 6 });
      rod('rail.' + nm + '.mid', 'powder', [a[0], a[1], 0.55], [b[0], b[1], 0.55], 0.016, kRail, { n: hi ? 10 : 5 });
    }
    collide.push({ min: [-xp - 0.04, y1, 0], max: [xp + 0.04, yq + 0.04, GUARD] });
    for (const sx of [-1, 1]) collide.push({ min: [sx > 0 ? x1 : -xp - 0.04, y0 - 0.04, 0], max: [sx > 0 ? xp + 0.04 : -x1, yq + 0.04, GUARD] });
    probes.push({ name: 'guard', x: xp, y: 0, range: [GUARD - 0.003, GUARD + 0.03] });
    // the collar: the floor's thickness round the opening, below the frame's leg
    const zc = top - legD;
    for (const sx of [-1, 1]) box('collar.' + (sx > 0 ? 1 : 0), CONC, sx > 0 ? x1 + 0.006 : -x1 - 0.006 - 0.02, sx > 0 ? x1 + 0.026 : -x1 - 0.006, y0 - 0.026, y1 + 0.026, -FLOOR_T, zc + 0.004, hi ? 0.003 : 0, kLin);
    for (const sy of [-1, 1]) box('collar.' + (sy > 0 ? 3 : 2), CONC, -x1 - 0.006, x1 + 0.006, sy > 0 ? y1 + 0.006 : y0 - 0.026, sy > 0 ? y1 + 0.026 : y0 - 0.006, -FLOOR_T, zc + 0.004, hi ? 0.003 : 0, kLin);
    ring(-x1, y0, x1, y1, 0.026, -FLOOR_T, 0);
    // the cellar floor under the opening
    const yLad = y0 + 0.02, run = s.fh / Math.tan((66 * Math.PI) / 180), yFoot = yLad + run;
    const yCel = Math.max(y1 + 0.026, yFoot + 0.2);
    box('cellar', CONC, -x1 - 0.026, x1 + 0.026, y0 - 0.026, yCel, -s.fh - 0.05, -s.fh, hi ? 0.004 : 0, mix(kLin, kDark, 0.75));
    collide.push({ min: [-x1 - 0.026, y0 - 0.026, -s.fh - 0.05], max: [x1 + 0.026, yCel, -s.fh] });
    // the dark cellar round the ladder: its walls from under the collar to the floor
    const kC = mix(kLin, kDark, 0.65), xw = x1 + 0.026;
    for (const sx of [-1, 1]) box('cellar.wall' + (sx > 0 ? 1 : 0), CONC, sx > 0 ? xw - 0.02 : -xw, sx > 0 ? xw : -xw + 0.02, y0 - 0.026, yCel, -s.fh, -FLOOR_T, hi ? 0.003 : 0, kC);
    box('cellar.wall2', CONC, -xw + 0.02, xw - 0.02, y0 - 0.026, y0 - 0.006, -s.fh, -FLOOR_T, hi ? 0.003 : 0, kC);
    box('cellar.wall3', CONC, -xw + 0.02, xw - 0.02, yCel - 0.02, yCel, -s.fh, -FLOOR_T, hi ? 0.003 : 0, kC);
    if (yCel > y1 + 0.1) box('cellar.soffit', CONC, -xw + 0.02, xw - 0.02, y1 + 0.026, yCel - 0.02, -FLOOR_T - 0.02, -FLOOR_T, hi ? 0.003 : 0, kC);
    ring(-xw + 0.02, y0 - 0.006, xw - 0.02, yCel - 0.02, 0.02, -s.fh, -FLOOR_T);
    if (yCel > y1 + 0.1) collide.push({ min: [-xw + 0.02, y1 + 0.026, -FLOOR_T - 0.02], max: [xw - 0.02, yCel - 0.02, -FLOOR_T] });
    // the ladder stair: two stringers from the collar at the entry end down to the floor, open
    // treads (rise about 0.23)
    const lwid = Math.min(0.7, W - 0.12), nl = Math.ceil(s.fh / 0.235), rl = s.fh / nl, gl = run / nl;
    // (the treads' tops on the line z = zS(y); the stringers' top edge 6 cm over it, 0.42 deep)
    const zS = (y) => -((y - yLad) / run) * s.fh;
    const lad = (y) => zS(y) + 0.06;
    const sOut = clip(clip(clip([[yLad - 1, lad(yLad - 1) - 0.42], [yFoot + 1, lad(yFoot + 1) - 0.42], [yFoot + 1, lad(yFoot + 1)], [yLad - 1, lad(yLad - 1)]], 0, 1, zc), 0, -1, s.fh), -1, 0, -(y0 - 0.006));
    const kLad = wood ? lin(F.STAIN.natural) : lin(0xc8ccce), ladMat = wood ? 'pine' : 'aluminum';
    for (const sx of [-1, 1]) longPrism(prism, 'ladder.' + (sx > 0 ? 1 : 0), ladMat, sOut, sx > 0 ? lwid / 2 - 0.035 : -lwid / 2, sx > 0 ? lwid / 2 : -lwid / 2 + 0.035, kLad, { axis: 'x', as: { joint: true }, hi });
    for (let j = 1; j < nl; j++) {
      const zt = -j * rl, yc = yLad + ((j * rl) / s.fh) * run;
      box('ladder.tread.' + j, ladMat, -lwid / 2 + 0.035, lwid / 2 - 0.035, yc - 0.07, yc + 0.07, zt - 0.03, zt, hi ? 0.003 : 0, kLad, { as: { joint: true } });
    }
    // (in steps, a box a tread: from the stringers' top edge at the step's high end down to their
    // underside at its low end, so a walker steps down them)
    for (let j = 0; j < nl; j++) {
      const ya = Math.max(y0 - 0.006, yLad + (j - 0.5) * gl - 0.07), yb = Math.min(yCel, yLad + (j + 0.5) * gl + 0.07);
      collide.push({ min: [-lwid / 2, ya, Math.max(-s.fh, lad(yb) - 0.42)], max: [lwid / 2, yb, Math.min(zc, lad(ya))] });
    }
    return meta;
  }
})();
