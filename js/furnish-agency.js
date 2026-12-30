// An agency's own furniture (a real estate office, any office the public calls on). Four families.
// `reception`: the desk by the door. A front to the public with a ledge over it, the worktop behind,
// drawers under one end. Looks: panelled, boards, reeded, slab (ends and ledge of one thick stone).
// `meeting`: a table to meet round. Looks: round, racetrack, boat, legs.
// `copier`: the office's copier. Looks: tower (drawers of paper), cabinet (on a stand with doors),
// finisher (a sorter with its trays at one side).
// `homecards`: homes for sale. Window: cards hung inside the front window, printed on both sides, so
// they are read from the street and from the room. Looks: cables (cards on steel cables), lit (panels
// that glow round their edges), rail (wood frames on cords from a brass rail), board (small cards on a
// framed board). Screen: a thin screen on a wall, a home on it. No words: names and prices are strips.
// Front toward -y (the public, the street), back at +y. Loads after js/furnish-equipment.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB, F = MB.furnish, K = MB.meshkit, { lin, rbox } = K, { pick } = F, PI = Math.PI;
  const AL = { grain: [1, 0, 0] }, UP = { grain: [0, 0, 1] }, FR = { grain: [0, 1, 0] }, SH = { as: { sharp: true } }, WS = { as: { wall: true, sharp: true } };
  const PAINT = [0xf0ece0, 0x3f5a56, 0x2e4258, 0x56687a, 0x6a7a68, 0xe4e2da];
  const SPECIES = { oak: ['natural', 'honey', 'whiteoak'], walnut: ['walnut', 'espresso'], maple: ['maple'], cherry: ['cherry'], pine: ['natural', 'honey'] };
  const stain = (s, r) => F.STAIN[pick(SPECIES[s.species] || ['natural'], r)];

  // ---- the desk by the door --------------------------------------------------------------------------
  F.family({
    id: 'reception', name: 'Reception desks', kind: 'counter', budget: { l0: 15000, l1: 700 },
    slots: { look: ['panelled', 'boards', 'reeded', 'slab'], finish: ['wood', 'painted'], top: ['wood', 'stone'], species: Object.keys(SPECIES) },
    dims: { length: () => [1.3, 2.8], depth: () => [0.7, 0.8], height: () => [1.04, 1.12] },
    rules(s) { const o = []; if (s.look === 'slab' && s.top !== undefined && s.top !== 'stone') o.push('the slab desk is stone'); if (s.look === 'reeded' && s.finish !== undefined && s.finish !== 'wood') o.push('reeds are wood'); return o; },
    styles: { colonial: { look: ['panelled'], top: ['wood', 'stone'] }, harbor: { look: ['boards'], top: ['wood'] }, modern: { look: ['reeded', 'slab'], finish: ['wood'], top: ['stone', 'wood'] }, plain: { look: ['panelled', 'boards'] } },
    palette: (s, r) => ({ wood: stain(s, r), body: pick(PAINT, r), stone: pick([0xe8e4dc, 0x3a3c3e, 0xd0ccc4, 0xb8b2a6], r), seed: Math.floor(r() * 1e9) }),
    details: (s) => ['front', 'end', 'ledge', 'worktop', 'drawer', s.look === 'panelled' && 'panel', s.look === 'boards' && 'board', s.look === 'reeded' && 'reed', 'kick'],
    build(s, lod, m) {
      const hi = lod === 0, T = F.kitTools(m, hi), { box } = T, W = s.length, D = s.depth, H = s.height, x0 = -(Math.round(W * 5e3) + 0.3) / 1e4, x1 = -x0, y0 = -D / 2, y1 = D / 2, zw = 0.74;
      const sn = (v) => (Math.round(v * 1e4) + 0.3) / 1e4, slab = s.look === 'slab', painted = s.finish === 'painted' && !slab, bm = painted ? 'gloss' : s.species, kB = lin(painted ? s.colors.body : s.colors.wood), kW = lin(s.colors.wood), kS = lin(s.colors.stone), kK = lin(0x26262a), tm = s.top === 'stone' ? 'marble' : s.species, kT = s.top === 'stone' ? kS : kW;
      const g = (o) => (painted ? {} : o), t = slab ? 0.05 : 0.035, lt = slab ? 0.05 : 0.036, a = x0 + t, b = x1 - t, yF = y0 + 0.045; // (the ledge stands 45 mm proud of the front)
      // the ends: full height at the front, down to the worktop behind it
      for (const [i, p] of [[0, x0], [1, x1 - t]]) {
        const em = slab ? 'marble' : bm, ke = slab ? kS : kB, yL = y0 + 0.3;
        box('end.' + i, em, p, p + t, slab ? y0 : yF, yL, 0, H - (slab ? 0.05 : 0.036), hi ? 0.003 : 0, ke, slab ? {} : g(UP));
        box('end.back.' + i, em, p + 0.0006, p + t - 0.0006, yL - 0.001, y1, 0, zw + 0.012, hi ? 0.003 : 0, ke, slab ? {} : g(UP));
      }
      // the front between them, a dark kick under it
      box('front', bm, a - 0.001, b + 0.001, yF + 0.012, yF + 0.032, 0.0865, H - lt + 0.001, 0, hi && (s.look === 'boards' || slab) ? kB.map((v) => v * 0.5) : kB, g(AL));
      box('kick', 'plastic', a - 0.001, b + 0.001, yF + 0.05, yF + 0.065, 0, 0.0895, 0, kK, SH);
      const zA = 0.09, zB = H - lt - 0.002, n = Math.max(2, Math.round((b - a) / 0.55)), cw = (b - a) / n;
      if (s.look === 'panelled') {
        // stiles and rails standing off the front, a raised field in each
        const st = 0.07, face = (nm, p, q, c, d, o) => box(nm, bm, p, q, yF, yF + 0.013, c, d, hi ? 0.003 : 0, kB, g(o));
        face('front.rail.b', a, b, zA, zA + 0.1, AL); face('front.rail.t', a, b, zB - 0.08, zB, AL);
        for (let i = 0; i <= n; i++) { const c = a + i * cw, p = Math.max(a, c - st / 2), q = Math.min(b, c + st / 2); face('front.stile.' + i, i ? p : a, i < n ? q : b, zA + 0.0995, zB - 0.0795, UP); }
        for (let i = 0; i < n; i++) { const p = a + i * cw + st / 2 + (i ? 0 : 0) + 0.022, q = a + (i + 1) * cw - st / 2 - 0.022; if (hi) box('panel.' + i, bm, p, q, yF + 0.003, yF + 0.013, zA + 0.125, zB - 0.105, 0.004, kB, g(UP)); if (hi) { const u = zA + 0.1, v = zB - 0.08, p0 = p - 0.022, q0 = q + 0.022, kd = kB.map((z) => z * 0.84); for (const [c0, c1, d0, d1] of [[p0, q0, u, u + 0.011], [p0, q0, v - 0.011, v], [p0, p0 + 0.011, u + 0.0105, v - 0.0105], [q0 - 0.011, q0, u + 0.0105, v - 0.0105]]) box('panel.' + i, bm, c0, c1, yF - 0.0045, yF + 0.0125, d0, d1, 0.002, kd, g(d1 - d0 > c1 - c0 ? UP : AL)); } else if (!i) box('panel.' + i, bm, p, b - st / 2 - 0.022, yF + 0.008, yF + 0.013, zA + 0.125, zB - 0.105, 0, kB, g(UP)); }
      } else if (s.look === 'boards') {
        if (!hi) box('board.0', bm, a, b, yF, yF + 0.013, zA, zB, 0, kB, g(AL));
        else { // (boards with a groove between them, posts over, nailed; a plinth, a molding under the ledge, a brass rail to rest a foot on)
          const kp = kB.map((v) => Math.min(1, v * 1.12)), kd = kB.map((v) => v * 0.86), pz0 = zA + 0.1, pz1 = zB - 0.045, k = 6, h = (pz1 - pz0) / k, np = Math.max(1, Math.round((b - a) / 0.85)), pw2 = (b - a - 0.07) / np, br = lin(0xb8924a);
          for (let i = 0; i < k; i++) box('board.' + i, bm, a + 0.003, b - 0.003, yF + 0.002, yF + 0.0168, pz0 + i * h + (i ? 0.003 : -0.004), pz0 + (i + 1) * h - (i < k - 1 ? 0.003 : -0.004), 0.004, i % 2 ? kB : kB.map((v) => v * 0.95), g(AL));
          for (let i = 0; i <= np; i++) { const p = a + i * pw2; box('front.post.' + i, bm, p, p + 0.07, yF - 0.012, yF + 0.013, zA + 0.0995, zB - 0.0445, 0.004, kp, g(UP)); box('front.post.' + i, bm, p + 0.02, p + 0.05, yF - 0.0155, yF - 0.011, zA + 0.15, zB - 0.095, 0, kd, g(UP)); for (const z of [zA + 0.127, zB - 0.071]) T.lathe('front.nail', 'brass', [p + 0.035, yF - 0.0115, z], [0, -1, 0], [[0, 0.0085], [0.003, 0.0075], [0.005, 0.004]], 8, br); if (i < np) for (let j = 0; j < k; j++) for (const x of [p + 0.086, p + pw2 - 0.016]) T.lathe('front.nail', 'iron', [x, yF + 0.0025, pz0 + (j + 0.55) * h], [0, -1, 0], [[0, 0.0045], [0.005, 0.004]], 6, kK); }
          box('front.plinth', bm, a, b, yF - 0.016, yF + 0.013, zA, zA + 0.1, 0.003, kp, g(AL)); m.as('front.plinth', bm, () => K.sweepPath(m, Array.from({ length: 11 }, (_, i) => [a + 0.0005 + ((b - a - 0.001) * i) / 10, yF - 0.011, zA + 0.1]), K.circle(0.008, 8), kd, [0, 0, 1]), { joint: true });
          for (let q = 0; q < 3; q++) m.as('front.mold', bm, () => K.wood(m, [1, 0, 0], () => F.slab(m, { o: [0, 0, 0], u: [0, 1, 0], v: [0, 0, 1], w: [1, 0, 0] }, [[yF + 0.013, zB - 0.045], [yF + 0.013, zB], [yF - 0.036, zB], [yF - 0.034, zB - 0.012], [yF - 0.02, zB - 0.022], [yF - 0.014, zB - 0.045]].reverse(), a + ((b - a) * q) / 3, a + ((b - a) * (q + 1)) / 3, 0, kp, { nE: 1, nT: 1 })), { joint: true, sharp: true });
          for (let i = 0; i <= np; i++) { const x = Math.min(b - 0.035, a + 0.035 + i * pw2); T.lathe('front.rail', 'brass', [x, yF - 0.0155, 0.142], [0, -1, 0], [[0, 0.017], [0.004, 0.015], [0.006, 0.006], [0.012, 0.006]], 12, br); if (i < np) T.rod('front.rail', 'brass', [x - (i ? 0 : 0.03), y0 + 0.0135, 0.142], [Math.min(b - 0.004, x + pw2 + (i === np - 1 ? 0.03 : 0)), y0 + 0.0135, 0.142], 0.0095, br, { n: 10 }); }
          // (its ends: a frame with boards in it)
          for (const e of [-1, 1]) { const xo = e < 0 ? x0 : x1, xx = (d) => [Math.min(xo + e * d, xo - e * 0.0005), Math.max(xo + e * d, xo - e * 0.0005)], yb = y0 + 0.297, nm = 'end.' + (e < 0 ? 0 : 1); for (const [p, q, c, d] of [[yF + 0.003, yF + 0.053, 0.003, zB - 0.002], [yb - 0.05, yb, 0.003, zB - 0.002], [yF + 0.0525, yb - 0.0495, 0.003, 0.1], [yF + 0.0525, yb - 0.0495, zB - 0.075, zB - 0.002]]) box(nm, bm, ...xx(0.0075), p, q, c, d, 0.002, kp, g(d - c > 0.2 ? UP : FR)); for (let j = 1; j < 6; j++) { const z = 0.1 + ((zB - 0.175) * j) / 6; box(nm, bm, ...xx(0.0036), yF + 0.0525, yb - 0.0495, z - 0.004, z + 0.004, 0, kB.map((v) => v * 0.6), g(FR)); }
            const n2 = 'end.back.' + (e < 0 ? 0 : 1); for (const [p, q, c, d] of [[y1 - 0.06, y1 - 0.003, 0.003, zw + 0.009], [yb + 0.0065, yb + 0.055, 0.003, zw + 0.009], [yb + 0.0545, y1 - 0.0595, 0.003, 0.1], [yb + 0.0545, y1 - 0.0595, zw - 0.06, zw + 0.009]]) box(n2, bm, ...xx(0.0065), p, q, c, d, 0.002, kp, g(d - c > 0.2 ? UP : FR)); }
        }
      } else if (s.look === 'reeded') {
        const k = hi ? Math.round((b - a) / 0.045) : 1, w = (b - a) / k;
        if (!hi) box('reed.0', bm, a, b, yF, yF + 0.013, zA, zB, 0, kB, UP);
        else for (let i = 0; i < k; i++) { const c = a + (i + 0.5) * w, r = w / 2 - 0.0012; m.as('reed.' + i, bm, () => K.wood(m, [0, 0, 1], () => F.slab(m, { o: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, [...Array.from({ length: 7 }, (_, j) => { const q = PI + (j / 6) * PI; return [c + r * Math.cos(q), yF + 0.013 + 0.013 * Math.sin(q)]; })], zA, zB, 0, kB, { nE: 1, nT: 1 })), { joint: true }); }
      } else {
        // (one plain sheet of wood set back between the stone ends, a brass line across it)
        if (!hi) box('front.sheet', bm, a, b, yF + 0.002, yF + 0.013, zA, zB, 0, kB, UP); else for (let i = 0, k = Math.round((b - a) / 0.075), w = (b - a) / k; i < k; i++) box('front.sheet', bm, a + i * w + 0.004, a + (i + 1) * w - 0.004, yF + 0.002, yF + 0.0165, zA, zB, 0.002, kB.map((v) => v * (0.94 + 0.04 * ((i * 5) % 4))), UP); // (slats, dark between them)
        box('front.line', 'brass', a, b, yF - 0.002, yF + 0.0025, 0.3, 0.312, 0, lin(0xb8924a), SH);
      }
      // the ledge the public leans on, the worktop behind it
      box('ledge', slab ? 'marble' : tm, slab ? x0 : x0 - 0.012, slab ? x1 : x1 + 0.012, y0, y0 + 0.31, H - (slab ? 0.05 : 0.036), H, hi ? 0.005 : 0, slab ? kS : kT, tm === 'marble' || slab ? {} : AL);
      box('worktop', s.species, a - 0.001, b + 0.001, yF + 0.031, y1 - 0.004, zw - 0.026, zw, hi ? 0.003 : 0, kW, AL);
      if (hi) { // (pigeonholes under the ledge: papers, envelopes, a book of keys; a hole for the wires)
        const Rh = F.rng((s.colors.seed | 0) + 5), nh = Math.max(3, Math.round((b - a) / 0.32)), hw = (b - a) / nh, ya = yF + 0.0315, yb = y0 + 0.285, zt = H - lt + 0.0005, zs = zw + (zt - zw) * 0.52, kh = kB.map((v) => v * 0.9); box('cubby', bm, a, b, ya, yb, zs, zs + 0.012, 0, kh, g(AL)); for (let i = 1; i < nh; i++) box('cubby', bm, a + i * hw - 0.006, a + i * hw + 0.006, ya, yb - 0.002, zw - 0.0005, zt, 0, kh, g(UP));
        for (let i = 0; i < nh; i++) for (const z of [zw, zs + 0.012]) { const t = Rh(), p = a + i * hw + 0.02, w = hw - 0.04; if (t < 0.4) for (let j = 0, l = 2 + Math.floor(Rh() * 4); j < l; j++) box('papers', 'paper', p + 0.01 * Rh(), p + Math.min(w, 0.22) - 0.01 * Rh(), ya + 0.02, yb - 0.012 - 0.02 * Rh(), z - (j ? 0 : 0.0004) + j * 0.0055, z + j * 0.0055 + 0.0055, 0, lin([0xf4f0e4, 0xe8dcc0, 0xd4dce0, 0xe8d0c8][Math.floor(Rh() * 4)]), SH); else if (t < 0.8) { let x = p; while (x < p + w - 0.03) { const q = 0.014 + 0.02 * Rh(), hh = Math.min(0.105, zt - z - 0.02) * (0.8 + 0.2 * Rh()), kk = lin([0x7a2a2a, 0x2e4258, 0x3a5a44, 0xc8b890, 0x5a4a3a][Math.floor(Rh() * 5)]); box('papers', 'paper', x, x + q, ya + 0.03, yb - 0.014, z - 0.0004, z + hh, 0.002, kk, SH); box('papers', 'paper', x + 0.003, x + q - 0.003, yb - 0.0145, yb - 0.0105, z + hh * 0.55, z + hh * 0.8, 0, lin(0xf4f0e4), SH); x += q + 0.0025; if (Rh() < 0.12) break; } } }
        T.lathe('grommet', 'plastic', [a + 0.18, y1 - 0.09, zw - 0.0005], [0, 0, 1], [[0, 0.034], [0.0045, 0.032]], 16, kK);
      }
      // drawers under one end of it
      const pw = 0.4, pa = b - pw;
      box('drawer.case', bm, pa, b - 0.0005, yF + 0.09, y1 - 0.05, 0.06, zw - 0.0255, 0, kB, g(UP));
      box('drawer.case.kick', 'plastic', pa + 0.02, b - 0.0205, yF + 0.11, y1 - 0.08, 0, 0.0605, 0, kK, SH);
      for (const [i, c, d] of [[0, 0.075, 0.35], [1, 0.36, 0.52], [2, 0.53, 0.7]]) if (hi || !i) { box('drawer.' + i, bm, pa + 0.008, b - 0.0085, y1 - 0.0505, y1 - 0.032, hi ? c : 0.075, hi ? d : 0.7, hi ? 0.003 : 0, kB, g(AL)); if (hi) T.barPull(`drawer.${i}.pull`, [pa + 0.14, y1 - 0.01, d - 0.045], [b - 0.14, y1 - 0.01, d - 0.045], [0, -0.023, 0], 0.005, 0.004, lin(0x9a9690)); }
      return { mount: 'floor', clearance: { front: 1.0, back: 0.9, side: 0 }, probes: [{ name: 'height', size: 'height', value: H, range: [1.04, 1.12] }], surfaces: [{ z: H, rect: [x0 + 0.04, y0 + 0.03, x1 - 0.04, y0 + 0.28] }, { z: zw, rect: [a + 0.02, y0 + 0.32, b - 0.02, y1 - 0.03] }] };
    },
  });
  F.RECEPTION_TOP = 0.74;

  // ---- a table to meet round --------------------------------------------------------------------------
  F.family({
    id: 'meeting', name: 'Meeting tables', kind: 'table', budget: { l0: 8000, l1: 900 },
    slots: { look: ['round', 'racetrack', 'boat', 'legs'], top: ['wood', 'laminate'], base: ['wood', 'black', 'chrome'], species: Object.keys(SPECIES) },
    dims: { w: (s) => (s.look === 'round' ? [1.0, 1.4] : [1.5, 3.2]), d: (s) => (s.look === 'round' ? [s.w || 1.2, s.w || 1.2] : [0.9, 1.2]), h: () => [0.73, 0.76] },
    rules(s) { return s.look === 'boat' && s.base === 'chrome' ? ['the boat table is on panels of wood or black'] : []; },
    styles: { colonial: { look: ['round', 'legs'], top: ['wood'], base: ['wood'] }, office: { look: ['racetrack', 'boat'], top: ['wood', 'laminate'], base: ['wood', 'black'] }, modern: { look: ['round', 'racetrack', 'legs'], base: ['black', 'chrome'] } },
    palette: (s, r) => ({ wood: stain(s, r), top: pick([0xf2f0ea, 0xd8d4cc, 0x4a4c50], r), seed: Math.floor(r() * 1e9) }),
    details: (s) => ['top', s.look === 'legs' ? 'leg' : 'base'],
    build(s, lod, m) {
      const hi = lod === 0, N = (a, b) => (hi ? a : b), T = F.kitTools(m, hi), { box, lathe } = T, W = s.w, D = s.d, H = s.h, zt = H - 0.032, wt = s.top === 'wood', mt = wt ? s.species  : 'gloss', kT = lin(wt ? s.colors.wood : s.colors.top);
      const [mb, kb] = { wood: [s.species, lin(s.colors.wood)], black: ['powder', lin(0x222428)], chrome: ['chrome', lin(F.CHROME)] }[s.base], wb = s.base === 'wood' ? UP : {};
      const top = (P) => m.as('top', mt, () => { const f = () => F.slab(m, { o: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, P, zt, H, hi ? 0.005 : 0, kT, { nE: 1, nT: 1 }); if (wt) K.wood(m, [1, 0, 0], f); else f(); }, { joint: true });
      // a line let into the top all round, following its edge, and a flap in the middle over the sockets
      const inlay = (P) => { if (!hi) return; const k = wt ? (s.base === 'black' ? lin(0x222428) : kT.map((v) => v * 0.42)) : lin(0xa8a498), at = ([x, y], d) => [x * (1 - (2 * d) / W), y * (1 - (2 * d) / D)]; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.006) return; m.as('top.line', mt === 'gloss' ? 'gloss' : 'powder', () => F.slab(m, { o: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, [at(p, 0.075), at(q, 0.075), at(q, 0.086), at(p, 0.086)], H - 0.0015, H + 0.0022, 0, k, { nE: 1, nT: 1 }), { joint: true }); }); };
      const flap = () => { if (!hi) return; const w = Math.min(0.17, W * 0.08); box('port', 'aluminum', -w, w, -0.055, 0.055, H - 0.002, H + 0.0035, 0.0015, lin(0xb4b8bc)); for (const e of [-1, 1]) box('port', 'aluminum', Math.min(e * 0.004, e * (w - 0.012)), Math.max(e * 0.004, e * (w - 0.012)), -0.042, 0.03, H + 0.003, H + 0.0068, 0.0015, lin(0xd2d5d8)); box('port', 'rubber', -w + 0.012, w - 0.012, 0.036, 0.047, H + 0.003, H + 0.0062, 0, lin(0x1c1c1e)); };
      const arc = (cx, cy, r, p, q, n) => Array.from({ length: n + 1 }, (_, i) => { const t = p + ((q - p) * i) / n; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; });
      if (s.look === 'round') {
        top(arc(0, 0, W / 2, 0, 2 * PI, N(40, 12)).slice(0, -1));
        const r = W * 0.27;
        lathe('base.disc', mb, [0, 0, 0], [0, 0, 1], [[0, r], [0.014, r], [0.03, r * 0.9]], N(32, 10), kb);
        lathe('base.post', mb, [0, 0, 0.0295], [0, 0, 1], [[0, 0.075], [0.05, 0.052], [zt - 0.0895, 0.052], [zt - 0.0495, 0.09]], N(24, 6), kb);
        lathe('base.plate', 'powder', [0, 0, zt - 0.0205], [0, 0, 1], [[0, 0.19], [0.021, 0.19]], N(20, 8), lin(0x222428));
      } else if (s.look === 'legs') {
        top([[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2]].flatMap(([x, y], i, l) => { const q = l[(i + 1) % 4], k = Math.max(1, N(Math.ceil(Math.hypot(q[0] - x, q[1] - y) / 0.5), 1)); return Array.from({ length: k }, (_, j) => [x + ((q[0] - x) * j) / k, y + ((q[1] - y) * j) / k]); }));
        // (the line let into it, the flap over the sockets, a tray of cables slung under, feet to level it)
        inlay(F.densify([[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2]], 0.4)); flap();
        const L = 0.07, e = 0.05;
        if (hi) { const SHP = { as: { sharp: true, joint: true } }, tw = Math.min(0.5, W * 0.22), kt = lin(0x2a2c30); box('tray', 'powder', -tw, tw, -0.07, 0.07, zt - 0.1, zt - 0.094, 0, kt, SHP); for (const g of [-1, 1]) { box('tray', 'powder', -tw, tw, Math.min(g * 0.0695, g * 0.075), Math.max(g * 0.0695, g * 0.075), zt - 0.1, zt - 0.06, 0, kt, SHP); box('tray', 'powder', g * tw * 0.8 - 0.012, g * tw * 0.8 + 0.012, -0.06, 0.06, zt - 0.0945, zt + 0.0006, 0, kt, SHP); }
          for (const [x, y, i] of T.corners(-W / 2 + e, W / 2 - e - L, -D / 2 + e, D / 2 - e - L)) { box('leg.' + i, 'chrome', x - 0.0022, x + L + 0.0022, y - 0.0022, y + L + 0.0022, 0.012, 0.062, 0, lin(0xb8bcc0), SHP); box('leg.' + i, 'rubber', x + 0.008, x + L - 0.008, y + 0.008, y + L - 0.008, 0, 0.0125, 0, lin(0x1c1c1e), SHP); } }
        for (const [x, y, i] of T.corners(-W / 2 + e, W / 2 - e - L, -D / 2 + e, D / 2 - e - L)) box('leg.' + i, mb, x, x + L, y, y + L, N(0.0085, 0), zt + 0.001, N(0.004, 0), kb, wb);
        for (const [i, y] of [[0, -D / 2 + e + 0.014], [1, D / 2 - e - 0.034]]) box('apron.' + i, mb, -W / 2 + e + L - 0.001, W / 2 - e - L + 0.001, y, y + 0.02, zt - 0.09, zt + 0.001, 0, kb, s.base === 'wood' ? AL : {});
        for (const [i, x] of [[2, -W / 2 + e + 0.014], [3, W / 2 - e - 0.034]]) box('apron.' + i, mb, x, x + 0.02, -D / 2 + e + L - 0.001, D / 2 - e - L + 0.001, zt - 0.09, zt + 0.001, 0, kb, s.base === 'wood' ? FR : {});
      } else {
        if (s.look === 'racetrack') { const r = D / 2, x = W / 2 - r, k = N(12, 4), P = [...arc(x, 0, r, -PI / 2, PI / 2, k), ...arc(-x, 0, r, PI / 2, 1.5 * PI, k)]; top(hi ? F.densify(P, 0.25) : P); inlay(F.densify(P, 0.28)); }
        // (the boat: its long sides bowed out, its ends square)
        else { const k = N(12, 4), side = (q) => Array.from({ length: k + 1 }, (_, i) => { const u = (i / k) * 2 - 1; return [(q * W * u) / 2, -q * (D / 2 - 0.13 * u * u)]; }); const P = [...side(1), ...side(-1)]; top(hi ? F.densify(P, 0.25) : P); inlay(F.densify(P, 0.28)); }
        flap(); const bx = W * 0.27, bw = Math.min(0.42, W * 0.2), bd = D * 0.52;
        for (const [i, x] of [[0, -bx], [1, bx]]) {
          if (s.look === 'racetrack') { lathe('base.' + i, mb, [x, 0, 0.02], [0, 0, 1], [[0, bw * 0.55], [zt - 0.0195, bw * 0.55]], N(28, 8), kb); if (hi) lathe('base.kick.' + i, 'powder', [x, 0, 0], [0, 0, 1], [[0, bw * 0.5], [0.021, bw * 0.5]], 24, lin(0x1c1c1e)); else box('base.kick.' + i, 'powder', x - 0.1, x + 0.1, -0.1, 0.1, 0, 0.021, 0, lin(0x1c1c1e)); }
          else if (!hi) { box('base.' + i, mb, x - 0.03, x + 0.03, -bd / 2, bd / 2, 0.03, zt + 0.001, 0, kb, wb); box('base.foot.' + i, mb, x - 0.07, x + 0.07, -bd / 2 - 0.04, bd / 2 + 0.04, 0, 0.031, 0, kb, {}); }
          else { // (a panel drawn in toward the top, a frame round a sunk field on both faces; a foot stepped up to it, on glides)
            const o = x < 0 ? -1 : 1, kf = kb.map((v) => v * (s.base === 'wood' ? 0.82 : 1.5)), fr = { o: [x, 0, 0], u: [0, 1, 0], v: [0, 0, 1], w: [1, 0, 0] }, wst = (z) => bd / 2 - 0.045 * (z - 0.058) / zt, n = 1, zs = Array.from({ length: n + 1 }, (_, j) => 0.058 + ((zt + 0.0005 - 0.058) * j) / n);
            for (let j = 0; j < n; j++) m.as('base.' + i, mb, () => { const f = () => F.slab(m, fr, [[-wst(zs[j]), zs[j]], [wst(zs[j]), zs[j]], [wst(zs[j + 1]), zs[j + 1]], [-wst(zs[j + 1]), zs[j + 1]]], -0.022, 0.022, 0, kb, { nE: 1, nT: 1 }); if (s.base === 'wood') K.wood(m, [0, 0, 1], f); else f(); }, { joint: true });
            const g = bd / 2 - 0.05; for (const e of [-1, 1]) { const X2 = (p, q) => [Math.min(x + e * p, x + e * q), Math.max(x + e * p, x + e * q)], rl = (y0, y1, z0, z1, k2, d) => box('base.' + i, mb, ...X2(0.0215, d), y0, y1, z0, z1, 0.002, k2, s.base !== 'wood' ? {} : z1 - z0 > y1 - y0 ? UP : FR); rl(-g, -g + 0.055, 0.08, zt - 0.03, kb, 0.031); rl(g - 0.055, g, 0.08, zt - 0.03, kb, 0.031); rl(-g + 0.0545, g - 0.0545, 0.08, 0.15, kb, 0.031); rl(-g + 0.0545, g - 0.0545, zt - 0.09, zt - 0.03, kb, 0.031); if (e === o || s.look !== 'boat') rl(-g + 0.07, g - 0.07, 0.17, zt - 0.11, kf, 0.027); }
            box('base.foot.' + i, mb, x - 0.05, x + 0.05, -bd / 2 - 0.012, bd / 2 + 0.012, 0.0335, 0.0585, 0.006, kb, s.base === 'wood' ? FR : {}); box('base.foot.' + i, mb, x - 0.07, x + 0.07, -bd / 2 - 0.04, bd / 2 + 0.04, 0.008, 0.034, 0.006, kb, s.base === 'wood' ? FR : {}); for (const y of [-bd / 2, bd / 2]) lathe('base.glide.' + i, 'rubber', [x, y, 0], [0, 0, 1], [[0, 0.022], [0.0085, 0.022]], 14, lin(0x1c1c1e)); box('base.cleat.' + i, mb, x - 0.055, x + 0.055, -bd / 2 - 0.03, bd / 2 + 0.03, zt - 0.017, zt + 0.001, 0.004, kb, s.base === 'wood' ? FR : {});
          }
        }
        if (s.look === 'boat') { box('base.beam', mb, -bx + (hi ? 0.021 : 0.029), bx - (hi ? 0.021 : 0.029), -0.017, 0.017, 0.24, 0.35, N(0.004, 0), kb, s.base === 'wood' ? AL : {}); if (hi) { box('base.beam', mb, -bx + 0.09, bx - 0.09, -0.03, 0.03, 0.3495, 0.368, 0.004, kb, s.base === 'wood' ? AL : {}); box('base.wire', 'plastic', -0.045, 0.045, -0.03, 0.03, 0.3675, zt + 0.001, 0.008, lin(0x26282c)); } }
      }
      return { mount: 'floor', clearance: { front: 0.9, back: 0.9, side: 0.9 }, probes: [{ name: 'height', size: 'h', value: H, range: [0.73, 0.76] }], surfaces: [{ z: H, rect: [-W * 0.3, -D * 0.3, W * 0.3, D * 0.3] }] };
    },
  });

  // ---- the copier ------------------------------------------------------------------------------------
  F.family({
    id: 'copier', name: 'Office copiers', kind: 'equipment', budget: { l0: 6000, l1: 700 },
    slots: { look: ['tower', 'cabinet', 'finisher'], shade: ['white', 'gray', 'dark'] },
    dims: { w: (s) => (s.look === 'finisher' ? [1.0, 1.12] : [0.6, 0.66]), d: () => [0.66, 0.74], h: () => [1.12, 1.2] },
    rules: () => [], styles: { office: {} },
    palette: (s, r) => ({ body: { white: 0xe8e8e4, gray: 0xb8bcc0, dark: 0x4a4e54 }[s.shade], trim: s.shade === 'dark' ? 0x2a2c30 : 0x5a6068, hue: pick([0x2f6fae, 0x3a8a5a, 0xb84a3a], r), seed: Math.floor(r() * 1e9) }),
    details: (s) => ['base', 'drawer', 'output', 'scanner', 'feeder', 'panel', s.look === 'finisher' && 'sorter', s.look === 'finisher' && 'tray'],
    build(s, lod, m) {
      const hi = lod === 0, r = (v) => (hi ? v : 0), T = F.kitTools(m, hi), { box } = T, W = s.w, D = s.d, H = s.h, fin = s.look === 'finisher', x1 = W / 2 - (fin ? 0 : 0.0), xa = fin ? -W / 2 + 0.4 : -W / 2, y0 = -D / 2, yb = D / 2, yf = y0 + 0.09, kB = lin(s.colors.body), kT = lin(s.colors.trim), kK = lin(0x222428), kP = lin(0xf6f4ee);
      const zA = 0.6, zO = 0.74, zS = 0.9, w = x1 - xa;
      // the paper drawers, or a stand with two doors
      box('base', 'plastic', xa, x1, yf + 0.016, yb, 0.03, zA, r(0.006), kB);
      box('base.kick', 'plastic', xa + 0.03, x1 - 0.03, yf + 0.05, yb - 0.03, 0, 0.031, 0, kK, SH);
      if (s.look === 'cabinet') { box('drawer.0', 'plastic', xa + 0.006, x1 - 0.006, yf, yf + 0.017, 0.44, zA - 0.008, r(0.004), kB); for (const i of hi ? [0, 1] : [0]) { const a = xa + 0.006 + i * (w / 2 - 0.004), b = hi ? a + w / 2 - 0.008 : x1 - 0.006; box('drawer.door.' + i, 'plastic', a, b, yf, yf + 0.017, 0.04, 0.43, r(0.004), kT); if (hi) box('drawer.door.pull.' + i, 'chrome', i ? a + 0.03 : b - 0.042, i ? a + 0.042 : b - 0.03, yf - 0.018, yf + 0.0005, 0.26, 0.38, 0.003, lin(F.CHROME)); } }
      else for (let i = 0; i < (hi ? 4 : 1); i++) { const h = (zA - 0.046) / 4, z = 0.04 + i * h; box('drawer.' + i, 'plastic', xa + 0.006, x1 - 0.006, yf, yf + 0.017, z, hi ? z + h - 0.007 : zA - 0.008, r(0.004), kB); if (hi) box(`drawer.${i}.pull`, 'plastic', xa + w * 0.3, x1 - w * 0.3, yf - 0.007, yf + 0.0005, z + h - 0.04, z + h - 0.02, 0.003, kT); }
      // the engine, then the gap where the copies come out, open at the front; the glass and feeder over it
      box('base.engine', 'plastic', xa + 0.001, x1 - 0.001, yf + 0.006, yb - 0.001, zA + 0.004, zO, r(0.006), kB);
      box('base.seam', 'plastic', xa + 0.01, x1 - 0.01, yf + 0.022, yb - 0.01, zA - 0.001, zA + 0.005, 0, kK, SH);
      box('output.back', 'plastic', xa + 0.002, x1 - 0.002, yb - 0.2, yb - 0.002, zO - 0.001, zS + 0.001, 0, kT, SH);
      box('output.side', 'plastic', xa + 0.002, xa + 0.09, yf + 0.03, yb - 0.199, zO - 0.001, zS + 0.001, 0, kT, SH);
      if (hi) box('output.paper', 'paper', xa + 0.14, xa + 0.44, yf + 0.06, yb - 0.21, zO, zO + 0.008, 0, kP, SH);
      box('scanner', 'plastic', xa, x1, yf + 0.012, yb, zS, zS + 0.075, r(0.008), kB);
      box('feeder', 'plastic', xa + 0.012, x1 - 0.03, yf + 0.05, yb - 0.012, zS + 0.076, H - 0.055, r(0.012), kB);
      box('feeder.head', 'plastic', xa + 0.02, xa + w * 0.42, yf + 0.06, yb - 0.022, H - 0.056, H, r(0.012), kT);
      box('scanner.seam', 'plastic', xa + 0.02, x1 - 0.04, yf + 0.058, yb - 0.02, zS + 0.0735, zS + 0.0775, 0, kK, SH);
      if (hi) { T.tslab('feeder.tray', 'plastic', xa + w * 0.44, x1 - 0.06, [0, yf + 0.09, H - 0.046], [0, yb - 0.05, H - 0.046], 0.006, kT); box('feeder.paper', 'paper', xa + w * 0.41, x1 - 0.09, yf + 0.13, yb - 0.09, H - 0.0432, H - 0.036, 0, kP, SH); }
      // its panel, tilted at the front
      const px = x1 - 0.32, q = 0.55, c = [px + 0.14, yf - 0.02, zS + 0.075], v = [0, Math.cos(q), Math.sin(q)], n = [0, -Math.sin(q), Math.cos(q)], X = [1, 0, 0];
      const plate = (nm, mat, off, hw, hd, ht, k, o) => m.as(nm, mat, () => rbox(m, [c[0] + (o || 0), c[1] + n[1] * off, c[2] + n[2] * off], X, hw, v, hd, n, ht, 0, k), { joint: true, sharp: true });
      plate('panel', 'plastic', 0, 0.14, 0.075, 0.012, kT); plate('panel.screen', 'screen', 0.0128, hi ? 0.085 : 0.13, 0.058, 0.0012, lin(0x9ab8cc), hi ? -0.035 : 0);
      if (hi) { plate('panel.bar', 'screen', 0.0145, 0.08, 0.009, 0.0008, lin(s.colors.hue), -0.035); for (let i = 0; i < 3; i++) m.as('panel.key.' + i, 'plastic', () => { const e = (i - 1) * 0.036; rbox(m, [c[0] + 0.095, c[1] + n[1] * 0.0135 + v[1] * e, c[2] + n[2] * 0.0135 + v[2] * e], X, 0.018, v, 0.012, n, 0.0022, 0, lin(i === 0 ? 0x3aa060 : 0xd8dade)); }, { joint: true, sharp: true }); }
      if (fin) {
        // the sorter: a slim tower at its left, the trays standing out of it
        const a = -W / 2, b = xa - 0.004; box('sorter', 'plastic', a + 0.24, b, yf + 0.03, yb - 0.02, 0, 0.98, r(0.008), kB);
        if (hi) box('sorter.link', 'plastic', b - 0.001, xa + 0.001, yf + 0.1, yb - 0.1, 0.62, 0.72, 0, kK, SH);
        for (const [i, z] of [[0, 0.5], [1, 0.72], [2, 0.9]]) { box('tray.' + i, 'plastic', a, a + 0.2405, yf + 0.09, yb - 0.09, z, z + 0.014, r(0.003), kT); if (hi && i < 2) box('tray.paper.' + i, 'paper', a + 0.02, a + 0.235, yf + 0.13, yb - 0.17, z + 0.014, z + 0.02 + i * 0.012, 0, kP, SH); }
      }
      return { mount: 'floor', clearance: { front: 0.75, back: 0, side: 0.02 }, probes: [{ name: 'height', size: 'h', value: H, range: [1.12, 1.2] }], surfaces: [] };
    },
  });

  // ---- homes for sale ---------------------------------------------------------------------------------
  const HK = { window: { w: [0.4, 3.4], d: [0.03, 0.03], h: [0.42, 1.8] }, screen: { w: [0.9, 1.3], d: [0.05, 0.05], h: (s) => { const v = (s.w || 1.1) * 0.58; return [v, v]; } } };
  // a card's size by look: [w, h], the gaps between them [across, up]
  const CARD = { cables: { portrait: [0.3, 0.41, 0.1, 0.07], landscape: [0.42, 0.33, 0.1, 0.07] }, lit: { portrait: [0.32, 0.43, 0.09, 0.08], landscape: [0.44, 0.34, 0.09, 0.08] }, rail: { portrait: [0.32, 0.42, 0.12, 0.09], landscape: [0.44, 0.35, 0.12, 0.09] }, board: { portrait: [0.19, 0.25, 0.035, 0.035], landscape: [0.25, 0.2, 0.035, 0.035] } };
  F.HOMECARDS = (look, card) => CARD[look][card];
  F.family({
    id: 'homecards', name: 'Homes for sale, in a window or on a screen', kind: 'walldecor',
    budget: (s) => ({ l0: s.kind === 'screen' ? 600 : 30000, l1: s.kind === 'screen' ? 120 : 1800 }),
    slots: { kind: ['window', 'screen'], look: ['cables', 'lit', 'rail', 'board'], card: ['portrait', 'landscape'] },
    dims: { w: (s) => HK[s.kind].w, d: (s) => HK[s.kind].d, h: (s) => (typeof HK[s.kind].h === 'function' ? HK[s.kind].h(s) : HK[s.kind].h) },
    rules(s) { const o = []; if (s.kind === 'screen') { if (s.look !== undefined && s.look !== 'cables') o.push('only a window’s cards have a look (cables as a placeholder)'); if (s.card !== undefined && s.card !== 'landscape') o.push('a screen is landscape'); } return o; },
    styles: { colonial: { look: ['rail', 'board', 'cables'] }, harbor: { look: ['rail', 'cables', 'board'] }, modern: { look: ['lit', 'cables'] }, main: {} },
    palette: (s, r) => ({ brand: pick([0x1f3050, 0x9e2620, 0x2f4a3a, 0x2a6a7a, 0x3a3a3e], r), wood: F.STAIN[pick(['walnut', 'honey', 'natural', 'espresso'], r)], seed: Math.floor(r() * 1e9) }),
    details: (s) => (s.kind === 'screen' ? ['frame', 'screen', 'photo'] : ['card', 'photo', ...({ cables: ['cable'], lit: ['glow'], rail: ['rail', 'cord', 'frame'], board: ['frame', 'panel', 'cord'] })[s.look]]),
    build(s, lod, m) {
      const hi = lod === 0, T = F.kitTools(m, hi), { box } = T, R = F.rng((s.colors.stock ?? s.colors.seed) | 0), W = s.w, D = s.d, H = s.h, kBrand = lin(s.colors.brand), scr = s.kind === 'screen';
      const meta = { wall: true, mount: 'wall', probes: [{ name: 'height', size: 'h', value: H, range: scr ? HK.screen.h(s) : HK.window.h }], clearance: { front: 0, back: 0, side: 0 } };
      // print on a face at y looking sg along y: flat shapes, each `up` off it, convex, seen from there only
      const pen = (y, sg, mat, dim = 1) => {
        const poly = (name, up, pts, k0) => { const k = dim === 1 ? k0 : k0.map((v) => v * dim); let ar = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; ar += p[0] * q[1] - q[0] * p[1]; }); const P = (ar < 0 === sg < 0 ? pts.slice().reverse() : pts).map(([x, z]) => [x, y + sg * up, z]); m.as(name, mat, () => { for (let i = 1; i < P.length - 1; i++) m.tri(P[0], P[i], P[i + 1], [0, sg, 0], k); }, { joint: true, sharp: true, solid: false }); };
        return { poly, flat: (name, up, a, b, c, d, k) => poly(name, up, [[a, c], [b, c], [b, d], [a, d]], k) };
      };
      // a home in its yard, in the box [a, b] x [c, d] of a face: one plan for both faces (h)
      const home = (r) => ({ k: Math.floor(r() * 5), wall: pick([0xf0ebe0, 0xc8d4dc, 0xd8c8a0, 0xa8503c, 0xb8c4a8, 0xf4f2ec, 0x7a8e9a, 0x5a6a5c], r), roof: pick([0x4a4640, 0x6a3a2a, 0x5a6068, 0x3a3a3c], r), door: pick([0x9e2620, 0x24405a, 0x3a5a3a, 0xd8b04a], r), sky: pick([0x8cb8dc, 0xaccce0, 0xf0c8a0, 0x7aa8d0], r), lawn: pick([0x6a9a4a, 0x7aa454, 0x88a060], r), tree: pick([0x3e6a34, 0x5a8040, 0xb86a30], r), side: r() < 0.5, sea: r() < 0.3 });
      const scene = (p, pre, h, a, b, c, d, more) => {
        const w = b - a, H0 = d - c, X = (u) => a + (h.side ? 1 - u : u) * w, Z = (v) => c + v * H0, L = (v) => lin(v);
        const B = (n, up, u0, u1, v0, v1, k) => p.flat(pre + n, up, Math.min(X(u0), X(u1)), Math.max(X(u0), X(u1)), Z(v0), Z(v1), L(k)), P = (n, up, pts, k) => p.poly(pre + n, up, pts.map(([u, v]) => [X(u), Z(v)]), L(k));
        B('sky', 0.0005, 0, 1, 0.3, 1, h.sky); B('lawn', 0.0005, 0, 1, 0, 0.3, h.lawn);
        if (more && h.sea) B('sea', 0.0009, 0, 1, 0.3, 0.38, 0x3f7590);
        const trim = 0xf6f4ee, wins = [], put = (u, v, ww = 0.075, hh = 0.13) => wins.push([u, v, ww, hh]); let dx = 0.5;
        if (h.k === 0) { B('house', 0.0013, 0.24, 0.78, 0.22, 0.66, h.wall); P('roof', 0.0013, [[0.2, 0.66], [0.82, 0.66], [0.72, 0.88], [0.3, 0.88]], h.roof); B('chimney', 0.0017, 0.47, 0.53, 0.84, 0.95, 0x9a5040); for (const u of [0.28, 0.375, 0.575, 0.67]) { put(u, 0.49); put(u, 0.29); } dx = 0.51; }
        else if (h.k === 1) { B('house', 0.0013, 0.14, 0.6, 0.22, 0.5, h.wall); B('house.up', 0.0013, 0.38, 0.88, 0.5, 0.76, 0xf4f2ee); B('roof', 0.0013, 0.35, 0.91, 0.76, 0.8, h.roof); B('roof.low', 0.0013, 0.11, 0.38, 0.5, 0.54, h.roof); B('house.garage', 0.0017, 0.62, 0.84, 0.22, 0.46, 0xc8c4bc); put(0.18, 0.3, 0.2, 0.13); put(0.44, 0.57, 0.16, 0.12); put(0.66, 0.57, 0.16, 0.12); dx = 0.5; }
        else if (h.k === 2) { B('house', 0.0013, 0.14, 0.86, 0.22, 0.48, h.wall); P('roof', 0.0013, [[0.08, 0.48], [0.92, 0.48], [0.74, 0.72], [0.26, 0.72]], h.roof); P('dormer', 0.0017, [[0.42, 0.54], [0.58, 0.54], [0.58, 0.64], [0.5, 0.72], [0.42, 0.64]], h.wall); put(0.2, 0.3, 0.1); put(0.33, 0.3, 0.1); put(0.6, 0.3, 0.1); put(0.72, 0.3, 0.1); }
        else if (h.k === 3) { B('house', 0.0013, 0.1, 0.366, 0.22, 0.8, h.wall); B('house.mid', 0.0013, 0.366, 0.633, 0.22, 0.84, 0xa8503c); B('house.far', 0.0013, 0.633, 0.9, 0.22, 0.8, 0xd8c8a0); B('roof', 0.0013, 0.08, 0.366, 0.8, 0.85, h.roof); B('roof.mid', 0.0013, 0.366, 0.633, 0.84, 0.89, h.roof); B('roof.far', 0.0013, 0.633, 0.92, 0.8, 0.85, h.roof); for (const u of [0.14, 0.25, 0.41, 0.52, 0.68, 0.79]) { put(u, 0.62); put(u, 0.44, 0.075, 0.12); } dx = 0.5; }
        else { B('house', 0.0013, 0.2, 0.56, 0.22, 0.52, h.wall); P('roof', 0.0013, [[0.15, 0.52], [0.61, 0.52], [0.38, 0.86]], h.roof); B('house.wing', 0.0013, 0.56, 0.84, 0.22, 0.46, h.wall); P('roof.wing', 0.0017, [[0.6, 0.46], [0.87, 0.46], [0.82, 0.6], [0.555, 0.6]], h.roof); put(0.25, 0.32); put(0.62, 0.29, 0.09); put(0.74, 0.29, 0.09); dx = 0.45; }
        if (!more) return;
        for (const [i, [u, v, ww, hh]] of wins.entries()) { B('trim.' + i, 0.0017, u - 0.008, u + ww + 0.008, v - 0.012, v + hh + 0.012, trim); B('window.' + i, 0.0021, u, u + ww, v, v + hh, 0x41586c); }
        B('door.trim', 0.0017, dx - 0.045, dx + 0.045, 0.22, 0.424, trim); B('door', 0.0021, dx - 0.034, dx + 0.034, 0.22, 0.415, h.door);
        P('path', 0.0009, [[dx - 0.04, 0.22], [dx + 0.04, 0.22], [dx + 0.12, 0], [dx - 0.04, 0]], 0xd6cec2);
        for (const [i, u, q] of [[0, 0.055, 0.075], [1, 0.945, 0.06]]) { B(`trunk.${i}`, 0.0013, u - 0.01, u + 0.01, 0.22, 0.44, 0x5a4030); P(`tree.${i}`, 0.0021, Array.from({ length: 10 }, (_, j) => { const t = (j / 10) * PI * 2; return [Math.max(0.0021, Math.min(0.998, u + q * Math.cos(t))), 0.55 + 0.17 * Math.sin(t)]; }), h.tree); }
      };
      if (scr) {
        const y = D / 2, t = 0.014; box('frame', 'plastic', -W / 2, W / 2, -D / 2 + 0.002, y, 0, H, hi ? 0.004 : 0, lin(0x18191c), { as: { wall: true } });
        const p = pen(-D / 2 + 0.002, -1, 'screen'), h = home(R); p.flat('screen', 0.0006, -W / 2 + t, W / 2 - t, t, H - t, lin(0xf2f0ea));
        const p2 = pen(-D / 2 + 0.0011, -1, 'screen'), xs = W / 2 - t - (W - 2 * t) * 0.3; scene(p2, 'photo.', h, -W / 2 + t, xs, t, H - t, hi);
        p2.flat('band', 0.0005, xs + 0.02, W / 2 - t - 0.02, H - t - 0.09, H - t - 0.03, kBrand);
        if (hi) for (let i = 0; i < 5; i++) p2.flat('line.' + i, 0.0005, xs + 0.02, W / 2 - t - 0.02 - (i % 3) * 0.05, H - t - 0.16 - i * 0.045, H - t - 0.145 - i * 0.045, lin(0x8a8e92));
        return meta;
      }
      // ---- in the window: the cards, both faces of each printed
      const [cw, ch, gx, gz] = CARD[s.look][s.card], board = s.look === 'board', rail = s.look === 'rail', lit = s.look === 'lit', head = board ? 0.1 : rail ? 0.1 : 0.05, edge = board ? 0.055 : lit ? 0.014 : rail ? 0.026 : 0.004, foot = board ? 0.05 : rail || lit ? edge : 0.05;
      const nx = Math.max(1, Math.floor((W - 2 * edge + gx) / (cw + gx) + 1e-3)), nz = Math.max(1, Math.floor((H - head - foot + gz) / (ch + gz) + 1e-3));
      const y0 = -0.003, y1 = 0.003, DIM = 0.62, kPaper = lin(0xfaf8f2).map((v) => v * DIM), xa = -(nx * (cw + gx) - gx) / 2, zTop = H - head;
      const steel = lin(0x9a9ea2), kWood = lin(s.colors.wood);
      // (from afar: a sheet's two faces)
      const leaf = (nm, mat, a, b, c, d, k) => m.as(nm, mat, () => { m.quad([a, y0, c], [b, y0, c], [b, y0, d], [a, y0, d], [0, -1, 0], k); m.quad([a, y1, d], [b, y1, d], [b, y1, c], [a, y1, c], [0, 1, 0], k); }, { wall: true, sharp: true, solid: false });
      const card = (id, a, c) => {
        const b = a + cw, d = c + ch, h = home(R), nl = 2 + Math.floor(R() * 2), sold = R() < 0.12;
        if (hi) box('card.' + id, lit ? 'lamp' : 'screen', a, b, y0, y1, c, d, 0, lit ? lin(0xfff8ea) : kPaper, WS); else { const e = lit ? 0.012 : rail ? 0.022 : 0; leaf(lit || !e ? (lit ? 'glow.' : 'card.') + id : 'frame.' + id, lit ? 'lamp' : rail ? 'oak' : 'screen', a - e, b + e, c - e, d + e, lit ? lin(0xfff2d8) : rail ? kWood : kPaper); }
        for (const sg of hi || !board ? [-1, 1] : [-1]) {
          const p = pen(sg < 0 ? y0 : y1, sg, 'screen', lit ? 1 : DIM), f = sg < 0 ? '' : '.b', q = Math.min(cw, ch) * 0.05, zp = c + ch * (s.card === 'portrait' ? 0.42 : 0.36);
          if (!hi) { if (rail && sg < 0) p.flat(`card.${id}${f}`, 0.0004, a, b, c, d, lin(0xfaf8f2)); p.flat(`photo.${id}${f}`, 0.0009, a + q, b - q, zp, d - q, lin([16, 8, 0].reduce((v, k) => v | (Math.round((((h.sky >> k) & 255) + ((h.wall >> k) & 255) + ((h.lawn >> k) & 255)) / 3) << k), 0))); continue; }
          scene(p, `photo.${id}${f}.`, h, a + q, b - q, zp, d - q, !board);
          if (sold) p.poly(`sold.${id}${f}`, 0.0017, [[a + q, d - q - ch * 0.2], [a + q + ch * 0.2, d - q], [a + q + ch * 0.1, d - q], [a + q, d - q - ch * 0.1]], lin(0xb8261e));
          // (its price in the agency's color, the lines about it)
          p.flat(`band.${id}${f}`, 0.0006, a + q, a + q + cw * 0.5, zp - ch * 0.12, zp - ch * 0.05, kBrand);
          for (let i = 0; i < (board ? 1 : nl); i++) p.flat(`line.${id}${f}.${i}`, 0.0006, a + q, b - q - cw * [0.06, 0.2, 0.34][i], zp - ch * (0.18 + i * 0.065), zp - ch * (0.16 + i * 0.065), lin(0x8a8c8e));
          if (!board) p.flat(`mark.${id}${f}`, 0.0006, b - q - cw * 0.16, b - q, zp - ch * 0.12, zp - ch * 0.05, lin(0xc8a24a));
        }
      };
      const bar = (nm, mat, x, z0, z1, r, k) => (hi ? box : (_, ...q) => leaf(nm, mat, q[1], q[2], q[5], q[6], k))(nm, mat, x - r, x + r, -r, r, z0, z1, 0, k, WS);
      for (let i = 0; i < nx; i++) {
        const a = xa + i * (cw + gx), b = a + cw;
        for (let j = 0; j < nz; j++) {
          const d = zTop - j * (ch + gz), c = d - ch, id = i + '.' + j; card(id, a, c);
          if (rail) { const f = 0.022, o = { as: { wall: true, sharp: true } }; for (const [q, p] of [['b', [a - f, b + f, c - f, c + 0.001]], ['t', [a - f, b + f, d - 0.001, d + f]], ['l', [a - f, a + 0.001, c + 0.001, d - 0.001]], ['r', [b - 0.001, b + f, c + 0.001, d - 0.001]]]) if (hi) box(`frame.${id}.${q}`, 'oak', p[0], p[1], -0.0105, 0.0105, p[2], p[3], 0, kWood, o); }
          if (lit && hi) for (const [q, p] of [['b', [a - 0.012, b + 0.012, c - 0.012, c]], ['t', [a - 0.012, b + 0.012, d, d + 0.012]], ['l', [a - 0.012, a, c, d]], ['r', [b, b + 0.012, c, d]]]) box(`glow.${id}.${q}`, 'lamp', p[0], p[1], -0.0055, 0.0055, p[2], p[3], 0, lin(0xfff2d8), WS);
          // (each hangs from the one over it, the first from the top)
          const e = rail ? 0.022 : lit ? 0.012 : 0, up = j ? d + gz - e : rail ? H - 0.012 : H;
          if (!board && (hi || !j)) for (const [q, x] of [a + cw * 0.16, b - cw * 0.16].entries()) if (hi || !q) bar(`${rail ? 'cord' : 'cable'}.${id}.${q}`, rail ? 'fabric' : 'iron', x, d + e - 0.001, up + (j || rail ? 0.001 : 0), rail ? 0.002 : 0.0016, rail ? lin(0x6a5a44) : steel);
        }
        // (the cables run on to the sill)
        if (s.look === 'cables') { const c = zTop - nz * (ch + gz) + gz; for (const [q, x] of [a + cw * 0.16, b - cw * 0.16].entries()) if (hi || !q) bar(`cable.${i}.foot.${q}`, 'iron', x, Math.max(0, c - 0.05), c + 0.001, 0.0016, steel); }
      }
      const xe = -xa;
      if (rail) { T.rod('rail', 'brass', [xa - 0.03, 0, H - 0.0125], [xe + 0.03, 0, H - 0.0125], 0.0125, lin(0xb8924a), { as: { wall: true }, n: 10 }); }
      if (board) {
        const a = xa - 0.02, b = xe + 0.02, d = zTop + 0.02, c = zTop - nz * (ch + gz) + gz - 0.02, f = 0.03;
        if (hi) box('panel', 'fabric', a - 0.001, b + 0.001, -0.0022, 0.0022, c - 0.001, d + 0.001, 0, lin(0xcfc4ae), WS);
        if (!hi) { box('frame', 'oak', a - f, b + f, -0.0018, 0.0018, c - f, d + f, 0, kWood, WS); pen(-0.0018, -1, 'fabric').flat('panel', 0.0006, a, b, c, d, lin(0xcfc4ae)); }
        else for (const [q, p] of [['b', [a - f, b + f, c - f, c]], ['t', [a - f, b + f, d, d + f]], ['l', [a - f, a, c, d]], ['r', [b, b + f, c, d]]]) box('frame.' + q, 'oak', p[0], p[1], -0.0125, 0.0125, p[2], p[3], 0, kWood, WS);
        for (const [q, x] of [a + 0.05, b - 0.05].entries()) bar('cord.' + q, 'iron', x, d + f - 0.001, H, 0.002, steel);
      }
      return meta;
    },
  });
  void SH; void UP;
})();
