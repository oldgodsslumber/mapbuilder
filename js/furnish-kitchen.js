// Kitchen kit for the furniture catalog (BACK_ROOMS_PLAN.md, A4). One family, `kitchen`: the
// stainless worktable, the three-compartment sink, the hand sink, the range (burners over an oven,
// its backguard and shelf), the reach-in fridge, the sandwich prep table, the door-type dish machine
// and the front of a walk-in cooler. The griddle, fryer and hood stay in `equipment`. Added for
// INTERIORS_GUIDE.md section 6: the charbroiler, the pass (in its pass window), the soiled and clean
// dish tables either side of the dish machine, and the wall overshelf with its stock.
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
    charbroiler: { w: [0.6, 0.9], d: [0.76, 0.86], h: [1.1, 1.25] },
    pass: { w: [0.9, 2.4], d: [0.3, 0.45], h: [1.9, 2.15] },
    dishtable: { w: [0.6, 2.4], d: [0.7, 0.76], h: [1.0, 2.05] },
    overshelf: { w: [0.6, 2.4], d: [0.3, 0.46], h: [0.25, 0.7] },
    rackdolly: { w: [0.53, 0.56], d: [0.53, 0.56], h: [0.45, 1.45] },
  };
  // (the dish tables and the overshelf narrow their ranges by their slot)
  const SUB = { dishtable: { soiled: { w: [1.4, 2.4], h: [1.9, 2.05] }, clean: { w: [0.6, 2.1], h: [1.0, 1.1] } }, overshelf: { single: { h: [0.25, 0.32] }, double: { h: [0.6, 0.7] } } };
  const rangeOf = (s, k) => { const sub = s.kind === 'dishtable' ? SUB.dishtable[s.side] : s.kind === 'overshelf' ? SUB.overshelf[s.shelves] : null; return (sub && sub[k]) || KK[s.kind][k]; };
  // the pass window's wall: the partition between kitchen and floor (js/interiors.js WALL_T)
  const PASS_WALL = 0.12;
  const FOOD = [0xc83a2a, 0x4a8a3a, 0xe8d8a8, 0xf0c83a, 0x6a3a2a, 0xe8e4dc, 0x8a2a4a];

  F.family({
    id: 'kitchen', name: 'Kitchen kit', kind: 'equipment',
    budget: (s) => ({
      l0: { worktable: 15000, sink3: 9000, handsink: 4000, range: 16000, reachin: 12000, prepfridge: 9000, dishmachine: 7000, walkin: 12000, icemaker: 6000, mixer: 11000, stockpot: 8000, convection: 12000, panrack: 24000, wok: 12000, bins: 4500, charbroiler: 9000, pass: 4000, dishtable: 9000, overshelf: 26000, rackdolly: 9000 }[s.kind],
      l1: { worktable: 500, sink3: 800, handsink: 400, range: 1200, reachin: 800, prepfridge: 700, dishmachine: 400, walkin: 300, icemaker: 400, mixer: 600, stockpot: 600, convection: 900, panrack: 900, wok: 900, bins: 300, charbroiler: 800, pass: 600, dishtable: 900, overshelf: 900, rackdolly: 400 }[s.kind],
    }),
    slots: { kind: Object.keys(KK), splash: ['splash', 'none'], doors: ['full', 'half'], lid: ['closed', 'open'], base: ['stand', 'chef-base', 'floor'], side: ['soiled', 'clean'], flow: ['ltr', 'rtl'], shelves: ['single', 'double'] },
    dims: { w: (s) => rangeOf(s, 'w'), d: (s) => rangeOf(s, 'd'), h: (s) => rangeOf(s, 'h') },
    rules(s) {
      const out = [], def = (k) => s[k] !== undefined && s.kind !== undefined;
      if (def('splash') && s.kind !== 'worktable' && s.splash !== 'splash') out.push('only a worktable has a splash choice (splash as a placeholder)');
      if (def('doors') && s.kind !== 'reachin' && s.doors !== 'full') out.push('only a reach-in has half doors (full as a placeholder)');
      if (def('lid') && s.kind !== 'prepfridge' && s.lid !== 'closed') out.push('only a prep table has a lid (closed as a placeholder)');
      if (def('base') && s.kind !== 'charbroiler' && s.base !== 'stand') out.push('only a charbroiler has a base choice (stand as a placeholder)');
      if (def('side') && s.kind !== 'dishtable' && s.side !== 'soiled') out.push('only a dish table is soiled or clean (soiled as a placeholder)');
      if (def('flow') && s.kind !== 'dishtable' && s.flow !== 'ltr') out.push('only a dish table has a flow (ltr as a placeholder)');
      if (def('shelves') && s.kind !== 'overshelf' && s.shelves !== 'single') out.push('only an overshelf is single or double (single as a placeholder)');
      return out;
    },
    styles: {
      diner: { kind: ['worktable', 'sink3', 'handsink', 'range', 'reachin', 'prepfridge', 'dishmachine', 'walkin', 'icemaker', 'convection', 'panrack', 'charbroiler', 'pass', 'dishtable', 'overshelf', 'rackdolly'], splash: ['splash', 'none'], doors: ['full', 'half'], lid: ['closed', 'open'] },
      cafe: { kind: ['worktable', 'sink3', 'handsink', 'reachin', 'prepfridge', 'dishmachine', 'icemaker', 'convection', 'pass', 'dishtable', 'overshelf', 'rackdolly'], splash: ['splash', 'none'], doors: ['full', 'half'], lid: ['closed', 'open'] },
      konbini: { kind: ['handsink', 'reachin', 'walkin', 'worktable'], splash: ['none', 'splash'], doors: ['full'], lid: ['closed'] },
      bakery: { kind: ['worktable', 'sink3', 'handsink', 'reachin', 'mixer', 'panrack', 'bins', 'convection', 'walkin', 'overshelf'], splash: ['splash', 'none'], doors: ['full', 'half'], lid: ['closed'] },
      noodle: { kind: ['worktable', 'sink3', 'handsink', 'reachin', 'stockpot', 'icemaker', 'prepfridge', 'walkin', 'pass', 'overshelf'], splash: ['splash', 'none'], doors: ['full', 'half'], lid: ['closed', 'open'] },
      takeout: { kind: ['worktable', 'sink3', 'handsink', 'reachin', 'wok', 'stockpot', 'icemaker', 'prepfridge', 'bins', 'pass', 'overshelf'], splash: ['splash', 'none'], doors: ['full', 'half'], lid: ['closed', 'open'] },
      bar: { kind: ['handsink', 'sink3', 'icemaker', 'reachin', 'worktable', 'dishmachine', 'walkin', 'charbroiler', 'pass', 'dishtable', 'overshelf', 'rackdolly'], splash: ['splash', 'none'], doors: ['full', 'half'], lid: ['closed'] },
    },
    // (a slot only one kind has, set to its real option, means that kind: the checker forces one
    // slot at a time)
    fix(s) {
      const own = { splash: ['worktable', 'splash'], doors: ['reachin', 'full'], lid: ['prepfridge', 'closed'], base: ['charbroiler', 'stand'], side: ['dishtable', 'soiled'], flow: ['dishtable', 'ltr'], shelves: ['overshelf', 'single'] };
      for (const k in own) if (s[k] !== undefined && s[k] !== own[k][1] && s.kind !== own[k][0]) s.kind = own[k][0];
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
        charbroiler: ['body', 'panel', 'knob', 'trough', 'radiant', 'burner', 'grate', 'backguard', 'leg', s.base === 'chef-base' && 'drawer', s.base === 'chef-base' && 'caster', s.base === 'floor' && 'door'],
        pass: ['shelf', 'trim', 'liner', 'bracket', 'lamp', 'lamp.element', 'lamp.hanger', 'rail', 'rail.ticket'],
        dishtable: ['top', 'rim', 'splash', 'leg', 'foot', 'shelf', s.side === 'soiled' && 'bowl', s.side === 'soiled' && 'rinse', s.side === 'soiled' && 'rinse.spring', s.side === 'soiled' && 'rinse.head', s.side === 'soiled' && 'rack'],
        overshelf: ['standard', 'shelf', 'bracket', 'lip', 'stuff'],
        rackdolly: ['frame', 'caster', 'rack', 'rack.top'],
      })[s.kind];
    },
    build: (s, lod, m) => buildKitchen(s, lod, m),
  });

  // cooked food seen from above (up close): a low round heap in a pan, middle c [x, y], r wide, on z, h high in the
  // middle, its facets in the dish's colors ks; and an open pan or pot turned as one closed skin
  const kIron = lin(0x3a3c40);
  F.panfood = (m, name, c, r, z, h, ks, R) => {
    const n = 10, P = (i, f, zz) => [c[0] + r * f * Math.cos((i * 2 * Math.PI) / n), c[1] + r * f * Math.sin((i * 2 * Math.PI) / n), zz], z1 = Array.from({ length: n }, () => z + h * (0.5 + R() * 0.5)), k = (hex = ks[0], q = 0.8 + R() * 0.3) => lin(hex).map((v) => Math.min(1, v * q)), UP = [0, 0, 1];
    m.as(name, 'food', () => { for (let i = 0; i < n; i++) { const j = (i + 1) % n; m.tri([c[0], c[1], z + h], P(i, 0.55, z1[i]), P(j, 0.55, z1[j]), UP, k()); m.tri(P(i, 0.55, z1[i]), P(i, 1, z), P(j, 0.55, z1[j]), UP, k()); m.tri(P(j, 0.55, z1[j]), P(i, 1, z), P(j, 1, z), UP, k()); }
      if (r > 0.05) for (let q = 0; q < 20; q++) { // (chopped bits of the dish's other colors, each tipped its own way)
        const d = Math.sqrt(R()) * 0.8, t = R() * 6.28, x = c[0] + r * d * Math.cos(t), y = c[1] + r * d * Math.sin(t), zz = z + h * (d < 0.55 ? 1 : (1 - d) / 0.45) + 0.0018, e = 0.007 + R() * 0.006, w = e * (0.35 + R() * 0.5), a = R() * 6.28, C = Math.cos(a), S = Math.sin(a), g = (u, v, l) => [x + u * C - v * S, y + u * S + v * C, zz + l];
        m.quad(g(-e, -w, 0), g(e, -w, 0.003), g(e, w, 0.004), g(-e, w, 0.001), UP, k(ks[1 + (q % (ks.length - 1))]));
      } }, { solid: false, sharp: true, joint: true });
  };
  // ---- baked and fried food up close, drawn on a frame fr { o, u, v, w } (u along the case, v away from the guest,
  // w up): smooth low shapes whose crust darkens toward the edge. F.heap: rings [r, h, color] round c, closed at the top
  // (o: n sides, wob how uneven, sx sy stretch, tilt raised at the back); F.log: a bar along points [a, b, h] with radii
  const K = MB.meshkit;
  // a smooth triangle wound a, b, c outward on a right-handed frame (g -1: a left-handed one), its corner normals kept on the outer side
  const hand = (fr) => (K.dot(K.cross(fr.u, fr.v), fr.w) < 0 ? -1 : 1);
  const face = (m, g, a, b, c, ka, na, nb, nc, kb, kc) => { const f = K.unit(K.cross(K.sub(b, a), K.sub(c, a)).map((v) => v * g)), q = (n) => (K.dot(n, f) > 0.06 ? n : f); m.tri(a, b, c, f, ka, q(na), q(nb), q(nc), kb, kc); };
  F.heap = (m, name, mat, fr, c, prof, R, o = {}) => {
    const g9 = hand(fr), n = o.n || 9, sx = o.sx || 1, sy = o.sy || 1, wob = o.wob || 0, t0 = o.turn === undefined ? R() * 6.28 : o.turn, S = Math.sin(o.tilt || 0), C = Math.cos(o.tilt || 0);
    const at = (a, b, h) => { const q = c[1] + b * C - h * S, z = c[2] + b * S + h * C; return fr.o.map((v, i) => v + fr.u[i] * (c[0] + a) + fr.v[i] * q + fr.w[i] * z); }, dir = (a, b, h) => K.unit(fr.u.map((v, i) => v * a + fr.v[i] * (b * C - h * S) + fr.w[i] * (b * S + h * C)));
    const J = Array.from({ length: n }, (_, i) => (o.square ? 0.94 / Math.pow(Math.pow(Math.abs(Math.cos(t0 + (i * 2 * Math.PI) / n)), 4) + Math.pow(Math.abs(Math.sin(t0 + (i * 2 * Math.PI) / n)), 4), 0.25) : 1) + (R() - 0.5) * 2 * wob), H = Array.from({ length: n }, () => 1 + (R() - 0.5) * wob), Q = o.spin || 0;
    const co = Array.from({ length: n }, (_, i) => t0 + (i * 2 * Math.PI) / n), p = (j, i) => { const [r, h] = prof[j]; return at(Math.cos(co[i] + Q) * r * J[i] * sx, Math.sin(co[i] + Q) * r * J[i] * sy, h * (j ? H[i] : 1)); };
    const nr = (j, i) => { const a = prof[Math.max(0, j - 1)], b = prof[Math.min(prof.length - 1, j + 1)], dr = a[0] - b[0], dh = b[1] - a[1], l = Math.hypot(dr, dh) || 1; return dir((Math.cos(co[i] + Q) * dh) / l / sx, (Math.sin(co[i] + Q) * dh) / l / sy, dr / l + 0.001); }, last = prof.length - 1;
    const kk = (j, i) => prof[j][2].map((v) => Math.min(1, v * (1 + (((i * 7 + j * 3) % 5) - 2) * (o.mottle === undefined ? 0.035 : o.mottle))));
    m.as(name, mat, () => {
      for (let j = 0; j < last; j++) for (let i = 0; i < n; i++) { const e = (i + 1) % n, A = nr(j, i), B = nr(j, e), D = nr(j + 1, i), E = nr(j + 1, e); face(m, g9, p(j, i), p(j, e), p(j + 1, e), kk(j, i), A, B, E, kk(j, e), kk(j + 1, e)); face(m, g9, p(j, i), p(j + 1, e), p(j + 1, i), kk(j, i), A, E, D, kk(j + 1, e), kk(j + 1, i)); }
      const up = dir(0, 0, 1), top = at(0, 0, prof[last][1] * (o.dip || 1)); for (let i = 0; i < n; i++) { const e = (i + 1) % n; face(m, g9, p(last, i), p(last, e), top, kk(last, i), nr(last, i), nr(last, e), up, kk(last, e), prof[last][2]); }
    }, { solid: false, joint: true });
    return at;
  };
  F.log = (m, name, mat, fr, pts, rad, ks, n = 8, o = {}) => {
    const g9 = hand(fr), N = pts.length, W = (p) => fr.o.map((v, i) => v + fr.u[i] * p[0] + fr.v[i] * p[1] + fr.w[i] * p[2]), D = (p) => K.unit(fr.u.map((v, i) => v * p[0] + fr.v[i] * p[1] + fr.w[i] * p[2])), sq = o.flat || 1;
    const dirs = pts.map((_, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N - 1, i + 1)], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; });
    const P = (i, q) => { const t = ((q + 0.5) / n) * 2 * Math.PI, [x, y] = dirs[i], s = Math.cos(t) * rad[i], h = Math.sin(t) * rad[i] * sq; return [pts[i][0] - y * s, pts[i][1] + x * s, pts[i][2] + h]; }, NR = (i, q) => { const t = ((q + 0.5) / n) * 2 * Math.PI, [x, y] = dirs[i], g = ((rad[Math.max(0, i - 1)] - rad[Math.min(N - 1, i + 1)]) / (rad[i] * 6)) || 0; return D([-y * Math.cos(t) + x * g, x * Math.cos(t) + y * g, Math.sin(t)]); };
    const k = (i, q) => ks[i % ks.length].map((v) => v * (Math.sin(((q + 0.5) / n) * 2 * Math.PI) > 0.3 ? 1 : 0.86));
    m.as(name, mat, () => {
      for (let i = 0; i + 1 < N; i++) for (let q = 0; q < n; q++) { if (o.lie && Math.sin(((q + 1) / n) * 2 * Math.PI) < -0.9) continue; const e = (q + 1) % n, A = NR(i, q), B = NR(i, e), C = NR(i + 1, e), E = NR(i + 1, q), a = W(P(i, q)), b = W(P(i, e)), c = W(P(i + 1, e)), d = W(P(i + 1, q)); face(m, g9, a, b, c, k(i, q), A, B, C, k(i, e), k(i + 1, e)); face(m, g9, a, c, d, k(i, q), A, C, E, k(i + 1, e), k(i + 1, q)); }
      for (const [i, g] of [[0, -1], [N - 1, 1]]) { const f = D([dirs[i][0] * g, dirs[i][1] * g, 0]), c = W([pts[i][0] + dirs[i][0] * g * rad[i] * 0.5, pts[i][1] + dirs[i][1] * g * rad[i] * 0.5, pts[i][2]]); for (let q = 0; q < n; q++) m.tri(W(P(i, q)), W(P(i, (q + 1) % n)), c, f, k(i, q)); }
    }, { solid: false, joint: true });
  };
  // small bits lying on top of a heap: at(a, b, h) its frame, [a, b, h, size, long, turn] each; o.up: chunks standing up
  const bits = (m, name, mat, at, L, ks, up) => m.as(name, mat, () => L.forEach(([a, b, h, e, w, t], i) => {
    const C = Math.cos(t), S = Math.sin(t), g = (u, v, l) => at(a + u * C - v * S, b + u * S + v * C, h + l), k = ks[i % ks.length], c = [g(-e, -w, 0), g(e, -w, 0), g(e, w, 0), g(-e, w, 0)], o = at(0, 0, 0), z = K.unit(at(0, 0, 1).map((v, j) => v - o[j]));
    if (!up) { m.quad(...c, z, k); return; } const p = g(0, 0, up); for (let q = 0; q < 4; q++) { const x = c[q], y = c[(q + 1) % 4], mid = [0, 1, 2].map((j) => (x[j] + y[j]) / 2 - (c[0][j] + c[2][j]) / 2); m.tri(x, y, p, K.unit([0, 1, 2].map((j) => mid[j] + z[j] * e)), k); }
  }), { solid: false, sharp: true, joint: true });

  const COOKIES = [
    { name: 'CHOC CHIP', k: 0xd49a56, edge: 0xa8652e, chip: [0x3c2014, 0x4a281a] }, { name: 'DOUBLE CHOC', k: 0x5c3422, edge: 0x3e2216, chip: [0xf0e2c4, 0x2e1810] },
    { name: 'SUGAR', k: 0xeac88c, edge: 0xc8924e, ice: [0xf2a4bc, 0xa8d4e8, 0xf6eedc, 0xf4dc84] }, { name: 'JAM', k: 0xe2b26c, edge: 0xb87838, jam: [0xb01c30, 0xd87a1c, 0x6a2458] },
    { name: 'OATMEAL', k: 0xb98248, edge: 0x8c5a2c, chip: [0x4a2030, 0xe0c090, 0x7a4a26] }, { name: 'GINGER', k: 0xb06a34, edge: 0x7e4622, crack: 1 }, { name: 'CANDY', k: 0xdca860, edge: 0xb0702f, chip: [0xd0302c, 0x2f72c4, 0xeec02c, 0x3a9a48, 0xe87a24] },
  ];
  const mul = (k, f) => k.map((v) => Math.min(1, v * f));
  F.cookie = (m, name, fr, c, r, kind, R, o = {}) => {
    const q = COOKIES[kind % COOKIES.length], j = 0.92 + R() * 0.16, k = mul(lin(q.k), j), e = mul(lin(q.edge), j), h = 0.013, t = o.tilt || 0, ob = { n: 9, wob: 0.045, tilt: t };
    const at = F.heap(m, name, 'food', fr, [c[0], c[1], c[2] + r * Math.sin(t)], [[r * 0.93, 0, mul(e, 0.8)], [r, 0.005, e], [r * 0.84, h * 0.86, mul(k, 0.93)], [r * 0.45, h, mul(k, 1.06)]], R, ob), spot = (n, f0, f1) => Array.from({ length: n }, (_, i) => { const a = i * 2.4 + R() * 0.9, d = r * (f0 + (f1 - f0) * Math.sqrt((i + 0.4) / n)); return [Math.cos(a) * d, Math.sin(a) * d]; });
    if (q.chip) bits(m, name, 'food', at, spot(5, 0.08, 0.74).map(([a, b]) => [a, b, h * 0.9, r * (0.11 + R() * 0.05), r * (0.09 + R() * 0.05), R() * 3]), q.chip.map(lin), 0.0052);
    if (q.ice) { const ki = lin(q.ice[(o.tone || 0) % 4]); F.heap(m, name, 'gloss', fr, [c[0], c[1], c[2] + r * Math.sin(t)], [[r * 0.83, h * 0.86, ki], [r * 0.74, h + 0.003, ki]], R, { n: 9, wob: 0.03, tilt: t, mottle: 0 }); bits(m, name, 'gloss', at, spot(8, 0.1, 0.66).map(([a, b]) => [a, b, h + 0.0042, 0.0034, 0.0014, R() * 3]), [0xd8304a, 0x3a86d0, 0xf0c030, 0x48a858, 0xffffff].map(lin)); }
    if (q.jam) { const kj = lin(q.jam[(o.tone || 0) % 3]); F.heap(m, name, 'gloss', fr, [c[0], c[1], c[2] + r * Math.sin(t)], [[r * 0.46, h * 0.95, mul(kj, 0.8)], [r * 0.3, h + 0.0035, kj]], R, { n: 8, wob: 0.06, tilt: t, mottle: 0 }); }
    if (q.crack) bits(m, name, 'food', at, [0, 1, 2, 3, 4].map((i) => { const a = i * 1.26 + R() * 0.5, d = r * (0.28 + 0.24 * (i % 2)); return [Math.cos(a) * d, Math.sin(a) * d, h * 1.03, r * 0.26, 0.0012 + R() * 0.0008, a + 1.2 + R()]; }), [lin(0x5c3018), lin(0xe8d0a8)]);
  };
  // one piece of pastry on a tray: kind, k its crust, ki its icing
  const PASTRY = { cookie: [0.082, 0.06], croissant: [0.116, 0.094], donut: [0.092, 0.092], eclair: [0.058, 0.13], tart: [0.082, 0.082], roll: [0.09, 0.09], muffin: [0.082, 0.082] };
  const PNAMES = { croissant: ['CROISSANT', 'BUTTER'], donut: ['DONUTS', 'GLAZED'], eclair: ['ECLAIRS'], tart: ['TARTS', 'FRUIT TART'], roll: ['CINNAMON', 'ROLLS'], muffin: ['MUFFINS'] };
  F.pastry = (m, name, kind, fr, c, R, o = {}) => {
    const [x, y, z] = c, j = 0.92 + R() * 0.16, k = mul(o.k, j), dk = mul(k, 0.68), lt = mul(k, 1.22), ki = o.ki, turn = (R() - 0.5) * 0.35;
    if (kind === 'cookie') return F.cookie(m, name, fr, c, 0.0385, o.flavor, R, o);
    if (kind === 'croissant') { const pts = [], rad = [], ks = []; for (let i = -3; i <= 3; i++) for (const [e, g] of Math.abs(i) === 3 ? [[0, 1]] : [[0, 1], [0.92, 0.8]]) { const t = (i + e) / 3, a = t * 1.05 + turn, r = Math.max(0.0065, 0.0205 * (1 - 0.62 * t * t)) * g; pts.push([x + Math.sin(a) * 0.047, y + 0.018 - Math.cos(a) * 0.04 + 0.012, z + r * 0.78]); rad.push(r); ks.push(g === 1 ? dk : lt); } F.log(m, name, 'food', fr, pts, rad, ks, 7, { flat: 0.88, lie: 1 }); }
    else if (kind === 'donut') { const g9 = hand(fr), n = 10, q = 8, rr = 0.0245, tr = 0.0135, T = (i, g) => { const a = (i / n) * 6.2832, b = (g / q) * 6.2832; return { p: [x + Math.cos(a) * (rr + tr * Math.cos(b)), y + Math.sin(a) * (rr + tr * Math.cos(b)), z + 0.0128 + tr * 0.95 * Math.sin(b)], n: [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)] }; }, W = (p) => fr.o.map((v, i) => v + fr.u[i] * p[0] + fr.v[i] * p[1] + fr.w[i] * p[2]), D = (p) => K.unit(fr.u.map((v, i) => v * p[0] + fr.v[i] * p[1] + fr.w[i] * p[2]));
      for (const [mat, g0, g1, kk] of [['food', 4, 9, k], ['gloss', 1, 4, ki]]) m.as(name, mat, () => { for (let i = 0; i < n; i++) for (let g = g0; g < g1; g++) { if (g === 5 || g === 6) continue; const A = T(i, g), B = T(i + 1, g), C = T(i + 1, g + 1), E = T(i, g + 1), c1 = mat === 'food' && (g === 4 || g === 8) ? lt : kk; face(m, g9, W(A.p), W(B.p), W(C.p), c1, D(A.n), D(B.n), D(C.n), c1, c1); face(m, g9, W(A.p), W(C.p), W(E.p), c1, D(A.n), D(C.n), D(E.n), c1, c1); } }, { solid: false, joint: true });
      if (o.tone % 3 !== 1) bits(m, name, 'gloss', (a, b, h) => W([x + a, y + b, z + h]), Array.from({ length: 9 }, (_, i) => { const a = i * 0.7 + R() * 0.3, d = 0.0245 + (R() - 0.5) * 0.007; return [Math.cos(a) * d, Math.sin(a) * d, 0.0268, 0.0034, 0.0013, R() * 3]; }), (o.tone % 3 ? [0xf6eee0] : [0xd8304a, 0x3a86d0, 0xf0c030, 0xffffff, 0x48a858]).map(lin)); }
    else if (kind === 'eclair') { const L = [-0.05, -0.044, 0.044, 0.05]; F.log(m, name, 'food', fr, L.map((v) => [x, y + v, z + 0.013]), [0.011, 0.0185, 0.0185, 0.011], [k], 8, { flat: 0.78, lie: 1 }); F.log(m, name, 'gloss', fr, L.map((v) => [x, y + v * 0.93, z + 0.0225]), [0.0085, 0.0145, 0.0145, 0.0085], [ki], 7, { flat: 0.6, lie: 1 }); bits(m, name, 'gloss', (a, b, h) => fr.o.map((v, i) => v + fr.u[i] * (x + a) + fr.v[i] * (y + b) + fr.w[i] * (z + h)), Array.from({ length: 6 }, (_, i) => [0, -0.036 + i * 0.0144, 0.0316, 0.0075, 0.0011, i % 2 ? 0.6 : -0.6]), [lin(o.tone % 2 ? 0xf8f0e0 : 0xe8b45a)]); }
    else if (kind === 'tart') { F.heap(m, name, 'food', fr, c, [[0.024, 0, dk], [0.034, 0.018, k], [0.0315, 0.0195, lt], [0.028, 0.0155, k]], R, { n: 10, wob: 0.02 }); const f = [0xb8202e, 0xe8a824, 0x3a2458, 0xf2dc88][o.tone % 4], kf = lin(f); F.heap(m, name, 'gloss', fr, c, [[0.0285, 0.0152, mul(kf, 0.75)], [0.024, 0.018, mul(kf, 0.9)]], R, { n: 10, mottle: 0 }); if (o.tone % 4 === 3) F.heap(m, name, 'food', fr, [x, y, z + 0.0165], [[0.012, 0, lin(0xfaf4e6)], [0.009, 0.007, lin(0xfaf4e6)], [0.003, 0.013, lin(0xfaf4e6)]], R, { n: 7 }); else for (let i = 0; i < 4; i++) { const a = i * 1.57 + turn, d = i === 3 ? 0 : 0.014; F.heap(m, name, 'gloss', fr, [x + Math.cos(i * 2.09 + turn) * d, y + Math.sin(i * 2.09 + turn) * d, z + 0.0165], [[0.0088, 0, kf], [0.0068, 0.0065, mul(kf, 1.2)]], R, { n: 6 }); } }
    else if (kind === 'roll') { F.heap(m, name, 'food', fr, c, [[0.034, 0, dk], [0.0375, 0.011, k], [0.0345, 0.024, dk], [0.026, 0.0285, k]], R, { n: 10, wob: 0.03 }); const W = (a, b, h) => fr.o.map((v, i) => v + fr.u[i] * (x + a) + fr.v[i] * (y + b) + fr.w[i] * (z + h)), sp = (mat, r0, r1, w, h, kk) => m.as(name, mat, () => { const n = 17, p = (i, s) => { const t = i / n, a = turn * 6 + t * 13, r = r0 + (r1 - r0) * t + s * w; return W(Math.cos(a) * r, Math.sin(a) * r, h - 0.0042 * Math.max(0, (r - 0.024) / 0.01)); }; for (let i = 0; i < n; i++) m.quad(p(i, -1), p(i, 1), p(i + 1, 1), p(i + 1, -1), fr.w, kk); }, { solid: false, sharp: true, joint: true }); sp('food', 0.004, 0.03, 0.0017, 0.0302, lin(0x5c2c14)); if (o.tone % 3) sp('gloss', 0.007, 0.0265, 0.0021, 0.0306, lin(0xfaf4e8)); }
    else { const kc = lin([0xf0e6d0, 0x6a4a34, 0xe8d8e0][o.tone % 3]); F.heap(m, name, 'paper', fr, c, [[0.0225, 0, mul(kc, 0.75)], [0.0295, 0.028, kc]], R, { n: 12, mottle: 0.16 }); const at = F.heap(m, name, 'food', fr, [x, y, z + 0.0275], [[0.0295, 0, dk], [0.0355, 0.0065, k], [0.029, 0.0175, lt], [0.0145, 0.0235, k]], R, { n: 10, wob: 0.05 }); bits(m, name, 'food', at, Array.from({ length: 6 }, (_, i) => { const a = i * 2.4, d = 0.008 + 0.0024 * i; return [Math.cos(a) * d, Math.sin(a) * d, 0.0225 - d * 0.24, 0.0038, 0.0034, a]; }), [lin([0x3c2014, 0x2c2a5c, 0xc02838][o.tone % 3])], 0.0044); }
  };
  // a tray of one kind of pastry on fr, a0..a1 by b0..b1 (its floor at height z): sheet, rows of the kind, and a name card on
  // the guest's side. i which tray in the case: the kinds go round so that no two beside each other match
  const TRAY = ['cookie', 'croissant', 'donut', 'cookie', 'tart', 'eclair', 'cookie', 'roll', 'muffin'], CRUST = [0xc9823a, 0xd6954a, 0xb8722e], ICES = [0x4a2618, 0xf2a6ba, 0xf8f0e2, 0xe8b45a];
  F.pastryTray = (m, name, fr, a0, a1, b0, b1, z, i, R, o = {}) => {
    const T9 = o.food === 'donuts' ? ['donut', 'donut', 'cookie', 'donut', 'donut', 'roll', 'donut', 'muffin', 'donut'] : TRAY; let kind = T9[((i % 9) + 9) % 9]; if (o.top && o.top < 0.06 && kind === 'muffin') kind = 'cookie'; if (o.top && o.top < 0.045 && kind !== 'eclair' && kind !== 'tart') kind = 'cookie';
    const at = (a, b, h) => fr.o.map((v, q) => v + fr.u[q] * a + fr.v[q] * b + fr.w[q] * h), flavor = (i * 5 + Math.floor(R() * 2)) % COOKIES.length, tone = Math.floor(R() * 12), bk = b0 + 0.028, w = a1 - a0, d = b1 - bk;
    m.as(name + '.sheet', 'paper', () => m.quad(at(a0 + 0.008, bk - 0.004, z + 0.0009), at(a1 - 0.008, bk - 0.004, z + 0.0009), at(a1 - 0.008, b1 - 0.005, z + 0.0009), at(a0 + 0.008, b1 - 0.005, z + 0.0009), fr.w, lin([0xf2e8d2, 0xe0c8a0, 0xf6f4ee][tone % 3])), { solid: false, sharp: true, joint: true });
    const [pa, pb] = PASTRY[kind], na = Math.max(1, Math.floor((w - 0.012) / pa)), nb = Math.max(1, Math.floor((d - (kind === 'cookie' ? 0.03 : 0.006)) / pb)), k = lin(CRUST[tone % 3]), ki = lin(ICES[tone % 4]), sa = (w - 0.012) / na, sb = kind === 'cookie' ? Math.min(0.066, (d - 0.03) / nb) : (d - 0.006) / nb, gone = Math.floor(R() * na);
    for (let p = 0; p < na; p++) for (let q = 0; q < nb; q++) { if (p === gone && q === 0 && nb > 2 && tone % 2) continue; // (one sold)
      const c = [a0 + 0.006 + (p + 0.5) * sa + (R() - 0.5) * 0.003, bk + (kind === 'cookie' ? 0.039 + q * sb : 0.003 + (q + 0.5) * sb), z + 0.0008]; F.pastry(m, name, kind, fr, c, R, { k, ki, flavor, tone, tilt: kind === 'cookie' ? 0.24 : 0 }); }
    // (the card stands at the glass: a little tent, its name on the guest's side)
    const words = kind === 'cookie' ? COOKIES[flavor].name : PNAMES[kind][tone % PNAMES[kind].length], cw = Math.min(0.045, w / 2 - 0.012), ca = (a0 + a1) / 2, cb = b0 + 0.008, ch = 0.03;
    m.as(name + '.card', 'paper', () => { const p = (a, b, h) => at(ca + a, cb + b, z + h), k9 = lin(0xfaf6ea), n = K.unit(fr.v.map((v, q) => -v + fr.w[q] * 0.3)), n2 = K.unit(fr.v.map((v, q) => v + fr.w[q] * 0.3)); m.quad(p(-cw, 0, 0), p(cw, 0, 0), p(cw, 0.009, ch), p(-cw, 0.009, ch), n, k9); m.quad(p(-cw, 0.018, 0), p(cw, 0.018, 0), p(cw, 0.009, ch), p(-cw, 0.009, ch), n2, k9); }, { solid: false, sharp: true, joint: true });
    const v = K.unit(fr.w.map((x, q) => x * ch + fr.v[q] * 0.009)), n = K.unit(fr.v.map((x, q) => -x * ch + fr.w[q] * 0.009));
    F.flatWords(m, name + '.words', 'gloss', words, { o: at(ca, cb + 0.0045, z + ch / 2), u: fr.u.map((x) => x * hand(fr)), v, w: n }, 0.0125, lin(0x4a2010), { mid: 1, wide: 2 * cw - 0.01 });
  };
  // hot snacks: [name, price, pitch along, pitch back, draw]
  const crumb = (m, name, at, R, r, h, n = 7) => bits(m, name, 'food', at, Array.from({ length: n }, (_, i) => { const a = i * 2.4 + R(), d = r * Math.sqrt((i + 0.5) / n) * 0.72; return [Math.cos(a) * d, Math.sin(a) * d, h, 0.002 + R() * 0.0012, 0.0014 + R() * 0.0008, R() * 3]; }), [lin(0xe8a844), lin(0xb87024), lin(0xdc963a)]);
  const stick = (m, name, fr, x, y0, y1, z) => F.log(m, name, 'maple', fr, [[x, y0, z], [x, y1, z]], [0.0026, 0.0026], [lin(0xe2c48e)], 5);
  F.SNACKS = [
    ['FRIED CHICKEN', '2.40', 0.052, 0.05, (m, n, fr, c, R) => { const j = 0.88 + R() * 0.26, k = mul(lin(0xc97a26), j), at = F.heap(m, n, 'food', fr, c, [[0.018, 0, mul(k, 0.55)], [0.0245, 0.009, mul(k, 0.85)], [0.021, 0.021, mul(k, 1.15)], [0.01, 0.029, k]], R, { n: 9, wob: 0.17, sx: 1, sy: 0.86, mottle: 0.12 }); crumb(m, n, at, R, 0.014, 0.0275, 4); }],
    ['CROQUETTE', '1.20', 0.066, 0.052, (m, n, fr, c, R) => { const k = mul(lin(0xcc8630), 0.9 + R() * 0.2), at = F.heap(m, n, 'food', fr, c, [[0.021, 0, mul(k, 0.6)], [0.0245, 0.007, mul(k, 0.9)], [0.0225, 0.0165, k], [0.014, 0.0195, mul(k, 1.12)]], R, { n: 12, wob: 0.03, sx: 1.22, sy: 0.9, turn: 0, mottle: 0.08 }); crumb(m, n, at, R, 0.021, 0.0202, 8); }],
    ['CORN DOG', '1.80', 0.046, 0.15, (m, n, fr, c, R) => { const k = mul(lin(0xd08a34), 0.9 + R() * 0.2), y = c[1], r = 0.0165; F.log(m, n, 'food', fr, [-0.026, -0.018, 0.03, 0.046, 0.053].map((v) => [c[0], y + v, c[2] + r * 0.9]), [0.009, r * 0.95, r, r * 0.86, r * 0.45], [mul(k, 0.8), k, mul(k, 1.08), k, mul(k, 0.75)], 8, { lie: 1 }); stick(m, n + '.stick', fr, c[0], y - 0.066, y - 0.02, c[2] + r * 0.82); }],
    ['SAUSAGE', '1.50', 0.036, 0.15, (m, n, fr, c, R) => { const k = mul(lin(0xa84424), 0.9 + R() * 0.2), r = 0.0118, b = (R() - 0.5) * 0.004, L = [-0.052, -0.046, -0.02, 0.02, 0.046, 0.052]; F.log(m, n, 'gloss', fr, L.map((v) => [c[0] + b * (1 - (v / 0.05) ** 2), c[1] + 0.006 + v, c[2] + r * 0.9]), [0.006, r * 0.93, r, r, r * 0.93, 0.006], [mul(k, 0.7), k, mul(k, 1.12), mul(k, 1.12), k, mul(k, 0.7)], 8, { lie: 1 }); bits(m, n, 'food', (a, d, h) => fr.o.map((v, i) => v + fr.u[i] * (c[0] + a) + fr.v[i] * (c[1] + 0.006 + d) + fr.w[i] * (c[2] + h)), [0, 1, 2, 3].map((i) => [0, -0.03 + i * 0.02, r * 1.83 + 0.0006, 0.0052, 0.0011, 0.5]), [lin(0x4a1c10)]); }],
    ['YAKITORI', '1.60', 0.04, 0.15, (m, n, fr, c, R) => { const y = c[1], z = c[2]; stick(m, n + '.stick', fr, c[0], y - 0.068, y + 0.056, z + 0.011); for (let i = 0; i < 4; i++) { const g = i % 2 && R() < 0.75, k = mul(lin(g ? 0x8aa84a : 0xa45a26), 0.85 + R() * 0.3); F.heap(m, n, g ? 'food' : 'gloss', fr, [c[0], y - 0.026 + i * 0.0225, z], [[0.0125, 0, mul(k, 0.6)], [0.0148, 0.008, k], [0.0115, 0.019, mul(k, 1.15)]], R, { n: 7, wob: 0.12, sy: 0.72, mottle: 0.1 }); } }],
    ['HASH BROWN', '1.10', 0.062, 0.098, (m, n, fr, c, R) => { const k = mul(lin(0xdc9c3e), 0.9 + R() * 0.18), at = F.heap(m, n, 'food', fr, c, [[0.025, 0, mul(k, 0.65)], [0.0275, 0.005, mul(k, 0.92)], [0.0255, 0.0125, k], [0.018, 0.0145, mul(k, 1.08)]], R, { n: 12, wob: 0.025, sy: 1.6, turn: 0, mottle: 0.12, square: 1 }); crumb(m, n, at, R, 0.026, 0.0152, 9); }],
  ];
  F.openPan = (lathe, name, mat, c, r0, r1, h, k, n = 20) => lathe(name, mat, c, [0, 0, 1], [[0, r0], [h, r1], [h + 0.0002, r1 - 0.004], [0.006, r0 - 0.003]], n, k);
  const MEALS = [[0x6a3a22, 0x8a5230, 0xb07a48], [0xd8b050, 0x6a9a3a, 0xc8502a], [0xb07a3a, 0xc83a2a, 0x5a9a3a, 0xe8dcc0], [0xb04a22, 0xd8a050, 0x6a9a3a], [0x4a8034, 0x8ab84a, 0xc8a878]];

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
      case 'charbroiler':
      case 'pass':
      case 'dishtable':
      case 'overshelf':
        return buildLine(s, lod, m, { T, R, legs, legPts, kS, kSd, kDark, kWhite, N, hi });
      case 'worktable': {
        const zt = H, t = 0.04, ins = 0.05;
        box('top', 'stainless', x0, x1, yf + 0.02, yb, zt - t, zt, N(0.003, 0), kS);
        rod('top.edge', 'stainless', [x0 + 0.002, yf + 0.02, zt - 0.02], [x1 - 0.002, yf + 0.02, zt - 0.02], 0.02, kS, { n: N(12, 6) });
        if (s.splash === 'splash') box('splash', 'stainless', x0, x1, yb - 0.02, yb, zt, zt + 0.12, N(0.003, 0), kS, WALL);
        const pts = legPts(x0 + ins, x1 - ins, yf + ins + 0.02, yb - ins);
        legs(pts, zt - t + 0.004);
        // the undershelf on the legs, 0.25 up
        box('shelf', 'stainless', x0 + ins - 0.019, x1 - ins + 0.019, yf + ins + 0.001, yb - ins + 0.019, 0.24, 0.26, N(0.003, 0), kSd);
        // a cutting board on the top, sometimes (s.bare: never, whoever asked sets things on it; no signs over a sink either)
        const cut = R() < 0.6 && !s.bare; if (!hi && cut) box('top.board', 'food', x0 + 0.17, x0 + 0.33, yf + 0.2, yf + 0.38, zt, zt + 0.07, 0, lin([0xc83a2a, 0x7ab04a, 0xe8862a][Math.round(W * 100) % 3]), SHARP);
        if (hi && cut) box('top.board', 'plastic', x0 + 0.1, x0 + 0.1 + Math.min(0.6, W - 0.2), yf + 0.1, yf + 0.5, zt, zt + 0.015, 0.003, kWhite), hi && ((bx) => { // (what is being cut, the knife beside it, the board's juice groove)
          const y = yf + 0.3, z = zt + 0.0146, dk = (n, mt, a, b, c, d, e, k, r = 0) => box(n, mt, a, b, c, d, z, z + e, r, k, r ? undefined : SHARP); F.rim((a, b, c, d) => box('board.groove', 'plastic', a, b, c, d, z, z + 0.0032, 0, lin(0xc4c2b8), SHARP), x0 + 0.118, bx - 0.018, yf + 0.118, yf + 0.482, 0.007);
          const kV = lin([0xc83a2a, 0x7ab04a, 0xe8862a][Math.round(W * 100) % 3]); for (let i = 0; i < 7; i++) lathe('board.food', 'food', [x0 + 0.19 + i * 0.021, y + 0.06 + (i % 2) * 0.004, z + 0.026], [1, 0.12, 0], [[0, 0.024], [0.0045, 0.0262], [0.009, 0.024]], 14, kV); lathe('board.food', 'food', [x0 + 0.2, y - 0.07, z], [0, 0, 1], [[0, 0.012], [0.012, 0.03], [0.034, 0.033], [0.054, 0.02], [0.058, 0.005]], 16, kV);
          const kx = Math.min(bx - 0.1, x0 + 0.44); m.as('board.knife', 'stainless', () => F.slab(m, { o: [kx, y - 0.1, z], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, [[-0.02, 0], [0.018, 0], [0.018, 0.15], [0.013, 0.185], [0.002, 0.213], [-0.013, 0.23], [-0.02, 0.232]], 0.0011, 0.0046, 0, kS), { sharp: true }); m.as('board.knife.grip', 'plastic', () => F.slab(m, { o: [kx - 0.004, y - 0.098, z], u: [1, 0, 0], v: [0, -1, 0], w: [0, 0, 1] }, [[-0.015, 0], [0.014, 0], [0.0115, 0.04], [0.017, 0.085], [0.015, 0.112], [-0.011, 0.112]].reverse(), 0.0014, 0.018, 0.0035, kDark)); for (const q of [0.022, 0.05, 0.078]) lathe('board.knife.grip', 'chrome', [kx - 0.004, y - 0.098 - q, z + 0.0176], [0, 0, 1], [[0, 0.0034], [0.0009, 0.003]], 10, kS);
          // (an onion's halves and a heap of greens, chopped)
          const gx = kx + 0.07; if (bx - gx > 0.1) { const SD = F.foods(m); lathe('board.food', 'food', [gx + 0.02, y + 0.09, z], [0, 0, 1], [[0, 0.033], [0.008, 0.036], [0.022, 0.029], [0.032, 0.014], [0.036, 0.004]], 20, lin(0xe8dcc8)); void SD; for (let i = 0; i < 16; i++) { const t = i * 2.4, q = 0.006 + 0.0085 * Math.sqrt(i) , gxx = gx + 0.03 + Math.cos(t) * q, gy = y - 0.05 + Math.sin(t) * q; T.rod('board.food', 'food', [gxx - 0.006 * Math.cos(t * 3), gy - 0.006 * Math.sin(t * 3), z + 0.003 + (i % 4) * 0.002], [gxx + 0.006 * Math.cos(t * 3), gy + 0.006 * Math.sin(t * 3), z + 0.004 + (i % 3) * 0.002], 0.0032, lin([0x4a8a2a, 0x6aa83a, 0x8ac050][i % 3]), { n: 6 }); } }
        })(x0 + 0.1 + Math.min(0.6, W - 0.2));
        // (the undershelf: pans, tubs and bowls)
        if (hi && W >= 0.75) buildLine(s, lod, m, { T, R, legs, legPts, kS, kSd, kDark, kWhite, N, hi, stock: ['under', x0 + ins + 0.03, x1 - ins - 0.03, yf + ins + 0.05, yb - ins - 0.03, 0.26, 0.34] });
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
        { // what stands on the drainboards: dirty pans and the soap at the wash end, a pot and bowls drying upside down at the other
          const la = x0 + 0.03, lb = x0 + db, ra = x1 - db, rb = x1 - 0.03, kP = lin(0x9ea2a6), kDk = lin(0x4a4c50), lw = lb - la, yo = (yf + yb) / 2 - 0.02, rp = Math.min(0.15, lw * 0.3), sh = H - 0.022 - rim;
          const pot = (name, x, y, r, h, mat, k) => lathe(name, mat, [x, y, rim], [0, 0, 1], [[0, r + 0.006], [0.006, r + 0.006], [0.007, r], [h - 0.012, r * 0.985], [h, r * 0.93]], N(20, 8), k);
          pot('ware.pot', ra + (rb - ra) * 0.4, yo + 0.12, rp, Math.min(0.19, sh), 'stainless', kP);
          lathe('ware.bowl', 'stainless', [ra + (rb - ra) * 0.62, yo - 0.16, rim], [0, 0, 1], [[0, rp * 0.92], [0.05, rp * 0.78], [0.085, rp * 0.45], [0.09, rp * 0.3]], N(18, 8), kP);
          for (let q = 0; q < 3; q++) if (hi || !q) box('ware.tray.' + q, 'aluminum', la + 0.02 + q * 0.004, lb - 0.02 - q * 0.003, yo - 0.02 + q * 0.003, yo + 0.19 - q * 0.002, rim + q * 0.0165, rim + (hi ? q * 0.0165 + 0.016 : 0.049), N(0.004, 0), q % 2 ? kDk : kP);
          if (hi) {
            const zc = rim + 0.0494, kSp = lin(0xe8c840), xs = la + lw * 0.3, ys2 = yf + 0.12;
            lathe('ware.pan', 'iron', [la + lw * 0.5, yo + 0.085, zc], [0, 0, 1], [[0, 0.075], [0.03, 0.098], [0.0302, 0.09], [0.006, 0.07]], 18, kDk); rod('ware.pan.handle', 'iron', [la + lw * 0.5, yo - 0.005, zc + 0.022], [la + lw * 0.56, yo - 0.15, zc + 0.034], 0.007, kDk, { n: 6 });
            box('ware.sponge', 'plastic', xs - 0.05, xs + 0.05, ys2 - 0.032, ys2 + 0.032, rim, rim + 0.024, 0.004, kSp); box('ware.sponge', 'fabric', xs - 0.05, xs + 0.05, ys2 - 0.032, ys2 + 0.032, rim + 0.0236, rim + 0.032, 0, lin(0x3a7a4a), SHARP);
            if (lw > 0.27) { const bx = lb - 0.07, by = yf + 0.12, hb = Math.min(0.17, sh); lathe('ware.soap', 'plastic', [bx, by, rim], [0, 0, 1], [[0, 0.03], [0.006, 0.034], [hb * 0.66, 0.034], [hb * 0.8, 0.014], [hb * 0.82, 0.017], [hb, 0.015]], 12, lin(0x3a8ac0)); F.wrapLabel(m, 'ware.soap.label', 'paper', [bx, by], 0.0354, rim + hb * 0.14, rim + hb * 0.56, -1.1, 1.1, lin(0xf4f2ea), 5); F.wrapLabel(m, 'ware.soap.label', 'paper', [bx, by], 0.0366, rim + hb * 0.3, rim + hb * 0.44, -0.8, 0.8, lin(0xc83a2a), 4); }
            // the drainboards' grooves, suds on the wash water, the drains, a sign over each bowl
            const DEC = { solid: false, sharp: true, joint: true }, flat = (name, mat, pts, k) => m.as(name, mat, () => { for (let i = 1; i + 1 < pts.length; i++) m.tri(pts[0], pts[i], pts[i + 1], [0, 0, 1], k); }, DEC), kG = kS.map((v) => v * 0.45);
            for (const [a, b] of [[la + 0.03, lb - 0.02], [ra + 0.02, rb - 0.03]]) for (let q = 0; q < 6; q++) { const y = yf + 0.05 + q * ((D - 0.14) / 5); flat('drainboard.groove', 'stainless', [[a, y, rim + 0.001], [b, y, rim + 0.001], [b, y + 0.005, rim + 0.001], [a, y + 0.005, rim + 0.001]], kG); }
            const a0 = x0 + db, zw = rim - 0.14; for (let q = 0; q < 9; q++) { const r = 0.035 + ((q * 7) % 5) * 0.009, x = a0 + 0.06 + ((q * 0.37) % 1) * (bw - 0.12), y = bd0 + 0.06 + ((q * 0.61) % 1) * (bd1 - bd0 - 0.12); lathe('bowl.0.suds', 'plastic', [x, y, zw - 0.002], [0, 0, 1], [[0, r], [0.012, r * 0.8], [0.02, r * 0.35]], 9, lin(0xf2f6f8), { as: { solid: false, joint: true } }); }
            box('bowl.2.water', 'gloss', a0 + 2 * bw + 0.0085, x1 - db - 0.0085, bd0 + 0.0085, bd1 - 0.0085, bz + 0.004, rim - 0.17, 0, lin(0x86a4b4), SHARP);
            lathe('bowl.1.drain', 'chrome', [a0 + bw * 1.5, (bd0 + bd1) / 2, bz + 0.0036], [0, 0, 1], [[0, 0.045], [0.004, 0.042], [0.0042, 0.03], [0.001, 0.028]], 14, kS);
            ['WASH', 'RINSE', 'SANITIZE'].forEach((t, i) => { const x = a0 + bw * (i + 0.5), w = Math.min(0.2, bw - 0.21), y = yb - 0.02, e = rim + 0.075, f = Math.min(H - 0.03, e + 0.075), fr9 = { o: [x, y - 0.0044, (e + f) / 2], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }; if (w < 0.07 || s.bare) return; box('splash.sign', 'plastic', x - w / 2, x + w / 2, y - 0.0044, y + 0.0006, e, f, 0, lin([0xc0322a, 0x1f5fa8, 0x2a7a4a][i]), SHARP); F.flatWords(m, 'splash.sign.text', 'gloss', t, fr9, 0.04, lin(0xf6f4ec), { mid: 1, wide: w * 0.84 }); });
          }
        }
        probes.push({ name: 'rim', x: x0 + db / 2, y: yf + 0.03, range: [0.88, 0.92] });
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
        if (hi) { // (the next towel hanging, the window and key of its case; the soap's window and push bar; the sign everyone has to read)
          for (const [q, z] of [[0, 0], [1, 0.035]]) box('towels.sheet', 'paper', -0.088 + q * 0.004, 0.088 - q * 0.004, yb - 0.1068 + q * 0.0032, yb - 0.1012 + q * 0.0032, tz - 0.06 + z, tz + 0.026, 0, lin(q ? 0xd8c8a4 : 0xe6d8b6), { as: { sharp: true, joint: true } });
          box('towels.window', 'plastic', 0.03, 0.09, yb - 0.1028, yb - 0.0995, tz + 0.1, tz + 0.26, 0, lin(0x3a4048), SHARP); box('towels.roll', 'paper', 0.034, 0.086, yb - 0.1052, yb - 0.1022, tz + 0.104, tz + 0.19, 0, lin(0xe6d8b6), SHARP); lathe('towels.key', 'chrome', [0, yb - 0.0995, tz + 0.325], [0, -1, 0], [[0, 0.009], [0.004, 0.009], [0.0055, 0.006]], 12, kS);
          const sx = x1 + 0.1, sz = rim + 0.3, ys = yb - 0.1; box('soap.bar', 'plastic', sx - 0.046, sx + 0.046, ys - 0.016, ys + 0.004, sz + 0.012, sz + 0.055, 0.005, lin(0x5a6068)); box('soap.window', 'gloss', sx - 0.011, sx + 0.011, ys - 0.0028, ys + 0.0006, sz + 0.08, sz + 0.165, 0, lin(0xe89ab0), SHARP); lathe('soap.spout', 'plastic', [sx, ys + 0.02, sz + 0.002], [0, 0, -1], [[0, 0.011], [0.014, 0.008]], 10, kDark);
          const a = -0.128, b = -0.03, ye = yb - 0.1, zc = tz + 0.14; box('sign', 'gloss', a, b, ye - 0.0028, ye + 0.0006, zc, zc + 0.15, 0, kWhite, SHARP); box('sign.head', 'gloss', a + 0.003, b - 0.003, ye - 0.0056, ye - 0.0022, zc + 0.098, zc + 0.147, 0, lin(0x1f5fa8), SHARP); F.words(m, 'sign.text', 'gloss', 'WASH', (a + b) / 2, zc + 0.1225, 0.026, ye - 0.0086, ye - 0.0052, kWhite, { wide: 0.08, mid: 1 }); F.words(m, 'sign.text', 'gloss', 'HANDS', (a + b) / 2, zc + 0.074, 0.024, ye - 0.0058, ye - 0.0024, lin(0x1f5fa8), { wide: 0.08, mid: 1 }); for (let q = 0; q < 4; q++) box('sign.line', 'gloss', a + 0.01, b - 0.01 - (q % 2) * 0.02, ye - 0.0058, ye - 0.0024, zc + 0.012 + q * 0.012, zc + 0.0153 + q * 0.012, 0, lin(0x6a7078), SHARP);
        }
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
          for (const [cy, j] of [[gy0 + (gy1 - gy0) * 0.27, 0], [gy0 + (gy1 - gy0) * 0.73, 1]]) lathe('burner.' + i + '.' + j, 'iron', [(a + b) / 2, cy, zt - 0.03], [0, 0, 1], [[0, 0.06], [0.015, 0.055], [0.025, 0.035]], N(14, 6), kIron);
          // the grate: a frame of iron bars and three bars across (L1: one slab)
          if (!hi) { box('grate.' + i, 'iron', a, b, gy0, gy1, zt - 0.005, zt, 0, kIron, SHARP); continue; }
          box('grate.' + i, 'iron', a, b, gy0, gy0 + 0.015, zt - 0.03, zt, 0.002, kIron);
          box('grate.' + i, 'iron', a, b, gy1 - 0.015, gy1, zt - 0.03, zt, 0.002, kIron);
          box('grate.' + i, 'iron', a, a + 0.015, gy0 + 0.015, gy1 - 0.015, zt - 0.03, zt - 0.001, 0.002, kIron);
          box('grate.' + i, 'iron', b - 0.015, b, gy0 + 0.015, gy1 - 0.015, zt - 0.03, zt - 0.001, 0.002, kIron);
          for (const f of [0.35, 0.65]) { const x = a + (b - a) * f; box('grate.' + i, 'iron', x - 0.006, x + 0.006, gy0 + 0.015, gy1 - 0.015, zt - 0.012, zt - 0.002, 0, kIron, SHARP); }
        }
        if (hi) { // scorched trays under the grates, a mark over each knob, the oven's window and plate, a towel on its bar, pans on the fire
          const DEC = { solid: false, sharp: true, joint: true }, fl = (nm, mt, a, b, e, f, y, k) => m.as(nm, mt, () => m.quad([a, y, e], [b, y, e], [b, y, f], [a, y, f], [0, -1, 0], k), DEC), up = (nm, mt, a, b, c, d, z, k) => m.as(nm, mt, () => m.quad([a, c, z], [b, c, z], [b, d, z], [a, d, z], [0, 0, 1], k), DEC);
          const kSc = lin(0x55504a), kW = lin(0xece9e0), nk = nb * 2 + nO;
          for (let i = 0; i < nb; i++) { const a = x0 + i * bpw + 0.026, b = a + bpw - 0.052; up('top.tray', 'iron', a, b, gy0 + 0.016, gy1 - 0.016, zt - 0.0286, kSc); }
          for (let i = 0; i < nk; i++) { const x = x0 + (W * (i + 0.5)) / nk, ov = i >= nb * 2; fl('knob.mark', 'gloss', x - 0.002, x + 0.002, zt - 0.079, zt - 0.068, yf - 0.0014, kW); if (ov) fl('knob.mark', 'gloss', x - 0.012, x + 0.012, zt - 0.132, zt - 0.126, yf - 0.0014, lin(0xc83a2a)); }
          for (let i = 0; i < nO; i++) { const a = x0 + i * ow + 0.02, b = a + ow - 0.04, w = b - a, e = zl + 0.18, f = zt - 0.27, y = yf + 0.035; if (f - e > 0.12) { box('door.window', 'gloss', a + w * 0.22, b - w * 0.22, y - 0.003, y + 0.0006, e, f, 0, lin(0x2c2824), SHARP); F.rim((u, v, c, d) => box('door.window.frame', 'chrome', u, v, y - 0.0075, y + 0.0006, c, d, 0, kS, SHARP), a + w * 0.22 - 0.018, b - w * 0.22 + 0.018, e - 0.018, f + 0.018, 0.0176); }
            fl('door.kick.vent', 'iron', a + 0.08, b - 0.08, zl + 0.03, zl + 0.036, yf + 0.0486, kIron); fl('door.kick.vent', 'iron', a + 0.08, b - 0.08, zl + 0.046, zl + 0.052, yf + 0.0486, kIron); }
          { const tx = x0 + 0.02 + ow * 0.62, tw = Math.min(0.13, ow * 0.2), y = yf - 0.0335, zb9 = zt - 0.208, kT = lin([0xe6e2d6, 0x8ab0c8, 0xd8b0a0][Math.floor(R() * 3)]); // (a towel folded over the oven's bar)
            box('towel', 'fabric', tx - tw / 2, tx + tw / 2, y - 0.004, y + 0.0015, zb9 - 0.27, zb9 + 0.0004, 0, kT, SHARP); box('towel', 'fabric', tx - tw / 2, tx + tw / 2, y - 0.004, yf - 0.006, zb9, zb9 + 0.0055, 0, kT, SHARP); box('towel', 'fabric', tx - tw / 2, tx + tw / 2, yf - 0.0085, yf - 0.004, zb9 - 0.2, zb9 + 0.0004, 0, kT, SHARP); for (const z of [0.05, 0.065, 0.09]) fl('towel.stripe', 'fabric', tx - tw / 2 + 0.001, tx + tw / 2 - 0.001, zb9 - 0.27 + z, zb9 - 0.27 + z + (z > 0.08 ? 0.004 : 0.008), y - 0.0054, lin(0xb03a30)); }
          const at = (i, j) => [x0 + (i + 0.5) * bpw, gy0 + (gy1 - gy0) * (j ? 0.73 : 0.27)], rm = Math.min(0.135, bpw / 2 - 0.012), kPan = lin(0x9a9ea2), i0 = Math.floor(R() * nb), M = Math.floor(R() * 5), zp = zt - 0.0006;
          { const [x, y] = at(i0, 1), h = 0.15; F.openPan(lathe, 'pot', 'stainless', [x, y, zp], rm - 0.012, rm - 0.012, h, kPan, 22); F.panfood(m, 'pot.food', [x, y], rm - 0.017, zp + h * 0.72, 0.012, MEALS[(M + 3) % 5], R); for (const g of [-1, 1]) box('pot.ear', 'stainless', x + (g < 0 ? -rm - 0.012 : rm - 0.0135), x + (g < 0 ? -rm + 0.0135 : rm + 0.012), y - 0.03, y + 0.03, zp + h - 0.045, zp + h - 0.032, 0.003, kPan, { as: { joint: true } });
            rod('pot.ladle', 'stainless', [x + rm * 0.2, y - rm * 0.1, zp + h * 0.72], [x + rm * 0.62, y - rm * 0.5, zp + h + 0.13], 0.005, kS, { n: 6 }); }
          { const i = (i0 + 1 + Math.floor(R() * (nb - 1))) % nb, [x, y] = at(i, 0), r = rm - 0.004; F.openPan(lathe, 'skillet', 'iron', [x, y, zp], r * 0.78, r, 0.042, lin(0x4a4c50), 22); F.panfood(m, 'skillet.food', [x, y], r * 0.78, zp + 0.0068, 0.016, MEALS[M], R); rod('skillet.handle', 'iron', [x + (i * 2 < nb - 1 ? 1 : -1) * r * 0.93, y, zp + 0.034], [x + (i * 2 < nb - 1 ? 1 : -1) * (r + 0.15), y - 0.035, zp + 0.052], 0.009, lin(0x4a4c50), { n: 7 }); }
          if (nb > 2) { const i = [0, 1, 2, 3, 4].find((q) => q < nb && q !== i0), [x, y] = at(i, 1), r = rm * 0.76, h = 0.105; lathe('saucepan', 'stainless', [x, y, zp], [0, 0, 1], [[0, r], [h, r], [h + 0.001, r + 0.006], [h + 0.006, r + 0.006], [h + 0.018, r * 0.5], [h + 0.02, 0.012], [h + 0.028, 0.009], [h + 0.034, 0.018], [h + 0.044, 0.015]], 20, kPan); rod('saucepan.handle', 'stainless', [x + r * 0.67, y - r * 0.67, zp + h - 0.02], [x + r * 0.6 + 0.09, y - r * 0.6 - 0.1, zp + h], 0.007, kPan, { n: 6 }); }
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
          if (hi) { // (the door's folded rim, its gasket's dark line, a name plate; a date list taped to one)
            const kR = kS.map((v) => v * 0.78); F.rim((u, v, e, f) => box('door.' + id + '.rim', 'stainless', u, v, yf - 0.0036, yf + 0.0004, e, f, 0, kR, SHARP), a + 0.075, b - 0.075, c + 0.06, d - 0.06, 0.014);
            const xm = (a + b) / 2; if (!id) { box('door.plate', 'gloss', xm - 0.085, xm + 0.085, yf - 0.0036, yf + 0.0004, d - 0.15, d - 0.105, 0, kDark, SHARP); F.words(m, 'door.plate.text', 'gloss', 'KEEP COLD', xm, d - 0.139, 0.024, yf - 0.0078, yf - 0.0032, lin(0xe8ecee), { wide: 0.15 }); }
            if (id === (half ? 2 : nd - 1)) { const z = Math.min(d - 0.42, 1.36); if (z > c + 0.08) { box('door.list', 'paper', xm - 0.08, xm + 0.08, yf - 0.0036, yf + 0.0004, z, z + 0.21, 0, lin(0xf2efe6), SHARP); for (let q = 0; q < 6; q++) box('door.list.line', 'paper', xm - 0.065, xm + 0.06 - (q % 3) * 0.02, yf - 0.007, yf - 0.0032, z + 0.025 + q * 0.024, z + 0.031 + q * 0.024, 0, kDark, SHARP); F.words(m, 'door.list.text', 'gloss', 'USE FIRST', xm, z + 0.18, 0.018, yf - 0.0078, yf - 0.0032, lin(0xb8322a), { wide: 0.14 }); } }
          }
          for (const z of [c + 0.06, d - 0.1]) box('door.' + id + '.hinge', 'chrome', hgx - 0.015, hgx + 0.015, yf - 0.01, yf + 0.005, z, z + 0.05, N(0.003, 0), kS);
          id++;
        }
        if (hi) box('display', 'plastic', x1 - 0.2, x1 - 0.08, yf + 0.015, yf + 0.0245, zg + 0.04, zg + 0.08, 0, T.kDark || kDark, SHARP), F.words(m, 'display.text', 'gloss', '37', x1 - 0.14, zg + 0.048, 0.024, yf + 0.0108, yf + 0.0154, lin(0x7af0a0), {});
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
          if (hi && s.lid !== 'open') box('pan.' + i, 'food', a + 0.004, a + pw - 0.004, ry0 + 0.03, yb - 0.06, H - 0.07, H - 0.06 + 0.004, 0, lin(pick(FOOD, R)), SHARP);
        }
        if (hi && s.lid === 'open') {
          // two rows of steel pans, each heaped with its own thing: diced, sliced in rounds, or shredded
          const DEC = { solid: false, sharp: true, joint: true }, zt = H - 0.06, UP = [0, 0, 1], kR = kS.map((v) => v * 1.05), kGap = lin(0x3a3d40), g0 = ry0 + 0.028, g1 = yb - 0.062, pd = (g1 - g0) / 2, q4 = (name, mat, a, b, c, d, z, k) => m.as(name, mat, () => m.quad([a, c, z], [b, c, z], [b, d, z], [a, d, z], UP, k), DEC);
          const FILL = [[0xc83a2a, 1], [0x6aa03a, 2], [0xe8c84a, 2], [0xf0e6d0, 0], [0x3f7a30, 1], [0xd8906a, 0], [0x8a4a6a, 2], [0x2a2620, 1], [0xe07a2a, 2], [0xf4f0e4, 2], [0xa8c060, 1], [0xb85a44, 0]], f0 = Math.floor(R() * 12);
          for (let i = 0; i < np; i++) for (let j = 0; j < 2; j++) {
            const nm = 'pan.' + i, a = x0 + 0.03 + i * pw + 0.004, b = a + pw - 0.008, c = g0 + j * pd + 0.003, d = c + pd - 0.006, [hex, cut] = FILL[(f0 + i * 5 + j * 7) % 12], k = lin(hex), t = 0.009, ia = a + t, ib = b - t, ic = c + t, id = d - t, sh = (f) => k.map((v) => Math.min(1, v * f));
            q4(nm + '.gap', 'iron', ia, ib, ic, id, zt + 0.0012, kGap); for (const [p, q, e, f] of [[a, b, c, ic], [a, b, id, d], [a, ia, ic, id], [ib, b, ic, id]]) q4(nm + '.lip', 'stainless', p, q, e, f, zt + 0.0024, kR);
            // (the heap: a low sheet of bumps, higher in its middle)
            const n = 4, w = (ib - ia - 0.004) / n, l = (id - ic - 0.004) / n, h = Array.from({ length: (n + 1) ** 2 }, (_, e) => { const u = e % (n + 1), v = Math.floor(e / (n + 1)), edge = !u || !v || u === n || v === n; return zt + (edge ? 0.0016 : 0.007 + R() * 0.008); }), P = (u, v) => [ia + 0.002 + u * w, ic + 0.002 + v * l, h[v * (n + 1) + u]];
            m.as(nm, 'food', () => { for (let u = 0; u < n; u++) for (let v = 0; v < n; v++) m.quad(P(u, v), P(u + 1, v), P(u + 1, v + 1), P(u, v + 1), UP, sh(0.72 + R() * 0.45)); }, DEC);
            for (let q = 0; q < (cut === 0 ? 0 : 5); q++) { const x = ia + 0.022 + R() * (ib - ia - 0.044), y = ic + 0.022 + R() * (id - ic - 0.044), gu = (x - ia - 0.002) / w, gv = (y - ic - 0.002) / l, u0 = Math.min(n - 1, Math.floor(gu)), v0 = Math.min(n - 1, Math.floor(gv)), fu = gu - u0, fv = gv - v0, hh = (e, f) => P(u0 + e, v0 + f)[2], z = (hh(0, 0) * (1 - fu) + hh(1, 0) * fu) * (1 - fv) + (hh(0, 1) * (1 - fu) + hh(1, 1) * fu) * fv + 0.0019 + q * 0.0004, an = R() * 3, kq = sh(0.8 + R() * 0.5);
              if (cut === 1) { const r = 0.017, C = Array.from({ length: 8 }, (_, e) => [x + r * Math.cos(an + (e * Math.PI) / 4), y + r * Math.sin(an + (e * Math.PI) / 4), z + 0.003 * Math.cos((e * Math.PI) / 4)]); m.as(nm, 'food', () => { m.quad(C[0], C[1], C[2], C[3], UP, kq); m.quad(C[0], C[3], C[4], C[7], UP, kq); m.quad(C[4], C[5], C[6], C[7], UP, kq); }, DEC); }
              else { const u = [Math.cos(an) * 0.02, Math.sin(an) * 0.02], v = [-Math.sin(an) * 0.0032, Math.cos(an) * 0.0032]; m.as(nm, 'food', () => m.quad([x - u[0] - v[0], y - u[1] - v[1], z], [x + u[0] - v[0], y + u[1] - v[1], z + 0.006], [x + u[0] + v[0], y + u[1] + v[1], z + 0.006], [x - u[0] + v[0], y - u[1] + v[1], z], UP, kq), DEC); } }
          }
        }
        if (hi) { // on the board: a sandwich half made, the knife, squeeze bottles; a thermometer and a day label on the doors
          const z = zb + 0.013, ym = (yf + 0.02 + ry0) / 2, sg = R() < 0.5 ? -1 : 1, xs = sg * W * 0.16, kB = lin(0xd8a860), kC = lin(0xf0dcae), hb = Math.min(0.17, H - 0.07 - z);
          for (const e of [-1, 1]) { const x = xs + e * 0.075, y = ym - 0.02; box('order.bread', 'food', x - 0.058, x + 0.058, y - 0.055, y + 0.055, z, z + 0.014, 0.004, kB); m.as('order.bread.crumb', 'food', () => m.quad([x - 0.049, y - 0.046, z + 0.0152], [x + 0.049, y - 0.046, z + 0.0152], [x + 0.049, y + 0.046, z + 0.0152], [x - 0.049, y + 0.046, z + 0.0152], [0, 0, 1], kC), { solid: false, sharp: true, joint: true }); }
          { const x = xs + 0.075, y = ym - 0.02; lathe('order.lettuce', 'food', [x, y, z + 0.0136], [0, 0, 1], [[0, 0.045], [0.004, 0.056], [0.009, 0.03]], 9, lin(0x6aa840)); for (const [dx, dy] of [[-0.02, -0.014], [0.021, 0.016]]) lathe('order.tomato', 'food', [x + dx, y + dy, z + 0.0206], [0, 0, 1], [[0, 0.02], [0.0055, 0.02]], 10, lin(0xc83a2a)); }
          { const x = xs - (sg > 0 ? 0.31 : -0.25), y = ym - 0.03; box('knife', 'chrome', x - 0.09, x + 0.05, y, y + 0.03, z, z + 0.0034, 0, kS, SHARP); box('knife.handle', 'plastic', x + 0.048, x + 0.15, y + 0.004, y + 0.026, z, z + 0.018, 0.004, lin(0x2c2e32)); }
          [0xc83a2a, 0xe8b830, 0xf0ead8].forEach((c, q) => lathe('bottle.' + q, 'plastic', [sg * (W / 2 - 0.09 - q * 0.075), ry0 - 0.05, z], [0, 0, 1], [[0, 0.026], [0.004, 0.029], [hb * 0.7, 0.029], [hb * 0.76, 0.024], [hb * 0.78, 0.012], [hb, 0.004]], 12, lin(c)));
          { const a = x0 + dw * 0.5, y = yf + 0.005, e = zb - 0.28, mk = (p, q, u, v, k, l = 1) => m.as('door.label', 'paper', () => { const g = y - 0.0014 * l; m.quad([p, g, u], [q, g, u], [q, g, v], [p, g, v], [0, -1, 0], k); }, { solid: false, sharp: true, joint: true }), day = Math.floor(R() * 5); mk(a - 0.06, a + 0.06, e, e + 0.08, lin(0xf2f0e6)); mk(a - 0.06, a + 0.06, e + 0.05, e + 0.08, lin([0x2a5ab0, 0xc0322a, 0x2a7a4a, 0xc87a1a, 0x5a3a8a][day]), 2); F.flatWords(m, 'door.label.text', 'paper', ['MON', 'TUE', 'WED', 'THU', 'FRI'][day], { o: [a, y - 0.0028, e + 0.065], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, 0.02, lin(0xf6f4ec), { mid: 1 }); for (const [q, w9] of [[0.036, 0.09], [0.024, 0.075], [0.012, 0.05]]) mk(a - 0.05, a - 0.05 + w9, e + q - 0.0018, e + q + 0.0018, lin(0x5a5e66), 2); }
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
        if (hi) {
          // (the panel's readouts, keys and lamp; the wash and rinse dials; the hood's window and seam, the rails it slides on; the door below, the drain, the soap lines)
          const F9 = [0, -1, 0], yp = yf + 0.008, zp = zl + 0.56, kH = lin(0xb8bcc0), put = (n, mat, a, b, c, d, y, k, t = 0.004) => box(n, mat, a, b, y - t, y + 0.0005, c, d, 0, k, SHARP);
          put('panel.screen', 'screen', x0 + 0.11, x0 + 0.23, zp - 0.025, zp + 0.03, yp, lin(0x143a4a)); for (let i = 0; i < 3; i++) put('panel.digit', 'lamp', x0 + 0.128 + i * 0.03, x0 + 0.146 + i * 0.03, zp - 0.012, zp + 0.018, yp - 0.0035, lin(0x8ae0ff), 0.003);
          [0x3a9a4a, 0xc8ccd0, 0xb8322a].forEach((c, i) => lathe('panel.key', 'gloss', [x0 + 0.275 + i * 0.045, yp + 0.0005, zp], F9, [[0, 0.016], [0.006, 0.015], [0.009, 0.01]], 14, lin(c)));
          for (const g of [0, 1]) { const x = x1 - 0.18 + g * 0.065; lathe('dial', 'chrome', [x, yp + 0.0005, zp], F9, [[0, 0.028], [0.007, 0.028], [0.009, 0.024]], 18, kH); lathe('dial.face', 'paper', [x, yp - 0.008, zp], F9, [[0, 0.0225], [0.003, 0.022]], 16, lin(0xf4f2ea)); box('dial.hand', 'plastic', x - 0.0015, x + 0.0015, yp - 0.0145, yp - 0.0105, zp - 0.004, zp + 0.016, 0, lin(0xb8322a), SHARP); }
          box('hood.lip', 'stainless', x0 - 0.016, x1 + 0.016, yf - 0.006, yf + 0.016, zb + 0.004, zb + 0.03, 0.004, kSd); F.rim((a, b, c, d) => put('hood.seam', 'stainless', a, b, c, d, yf, kH, 0.005), x0 + 0.05, x1 - 0.05, zb + 0.09, zh - 0.1, 0.014);
          for (const g of [-1, 1]) { box('rail', 'stainless', g * (W / 2 - 0.05) - 0.018, g * (W / 2 - 0.05) + 0.018, yb - 0.049, yb - 0.012, zh - 0.004, H - 0.02, 0.004, kH); rod('rail.spring', 'chrome', [g * (W / 2 - 0.05), yb - 0.07, zh - 0.003], [g * (W / 2 - 0.05), yb - 0.07, H - 0.04], 0.009, kH, { n: 8 }); }
          for (let i = 0; i < 6; i++) box('motor.slot', 'iron', x0 + 0.13, x1 - 0.13, yf + 0.1465, yf + 0.1505, zh + 0.035 + i * 0.015, zh + 0.041 + i * 0.015, 0, kDark, SHARP);
          const yd = yf + 0.02, z0 = zl + 0.05, z1 = zl + 0.46; F.rim((a, b, c, d) => put('door', 'stainless', a, b, c, d, yd, kH), x0 + 0.05, x1 - 0.05, z0, z1, 0.012); box('door.pull', 'chrome', -0.07, 0.07, yd - 0.018, yd + 0.0005, z1 - 0.055, z1 - 0.04, 0.003, kH); put('plate', 'paper', x1 - 0.17, x1 - 0.08, z0 + 0.04, z0 + 0.1, yd, lin(0xf0f0ea), 0.003); put('plate', 'paper', x1 - 0.168, x1 - 0.082, z0 + 0.083, z0 + 0.098, yd, lin(0x2a5aa8), 0.0045);
          for (const [i, c] of [[0, 0x3a6ab0], [1, 0xb8322a]]) rod('hose', 'rubber', [x0 + 0.1 + i * 0.05, yb - 0.09, zl + 0.004], [x0 + 0.1 + i * 0.05, yb - 0.09, 0.0], 0.008, lin(c), { n: 8 }); rod('drain', 'chrome', [0, yb - 0.16, zl + 0.004], [0, yb - 0.16, 0], 0.022, kH, { n: 12 });
        }
        probes.push({ name: 'height', size: 'h', value: H, range: [1.5, 1.7] });
        meta = { mount: 'floor', clearance: { front: 0.9, back: 0, side: 0.6 } };
        break;
      }
      case 'rackdolly': {
        // a dish-rack dolly: a low square frame on four casters, a stack of 500 mm dish racks on it
        // (open grids, a rib across each), the top one holding clean glasses mouth down or plates
        // standing in its pegs
        const zF = 0.13, kF = lin(0x3a3c40), kRk = lin(pick([0x5a6066, 0x2a4a7a, 0x8a8e92, 0x3a5a8a], R));
        for (const [x, y, i] of corners(x0 + 0.05, x1 - 0.05, yf + 0.05, yb - 0.05)) {
          lathe('caster.' + i, 'rubber', [x, y, 0], [0, 0, 1], [[0, 0.03], [0.012, 0.036], [0.05, 0.036], [0.062, 0.03]], N(12, 6), kDark);
          box('caster.' + i + '.fork', 'chrome', x - 0.024, x + 0.024, y - 0.022, y + 0.022, 0.06, zF - 0.03 + 0.002, N(0.003, 0), kS);
        }
        // the frame: four rails round the edge, raised corners that hold the stack
        const ft = 0.04;
        box('frame.0', 'plastic', x0, x1, yf, yf + ft, zF - 0.03, zF, N(0.004, 0), kF);
        box('frame.1', 'plastic', x0, x1, yb - ft, yb, zF - 0.03, zF, N(0.004, 0), kF);
        box('frame.2', 'plastic', x0, x0 + ft, yf + ft, yb - ft, zF - 0.03, zF, N(0.004, 0), kF);
        box('frame.3', 'plastic', x1 - ft, x1, yf + ft, yb - ft, zF - 0.03, zF, N(0.004, 0), kF);
        // the racks, 0.1 high each, as many as leave 0.12-0.22 m over the top one for what it holds
        const rw = Math.min(0.5, W - 0.02), rd = Math.min(0.5, D - 0.02), rh = 0.1;
        const n = Math.max(1, Math.floor((H - zF - 0.12) / rh + 1e-6));
        for (let i = 0; i < n; i++) {
          const z = zF + i * rh, top = i === n - 1, nm = top ? 'rack.top' : 'rack.' + i;
          T.openBox(nm, 'plastic', -rw / 2, rw / 2, -rd / 2, rd / 2, z, z + rh, kRk, { t: 0.006, floorT: 0.008, over: true, sideDrop: 0.002 });
          if (hi) box(nm + '.rib', 'plastic', -0.002, 0.002, -rd / 2 + 0.006, rd / 2 - 0.006, z + 0.008, z + rh - 0.02, 0, kRk, SHARP);
        }
        // what the top rack holds, up to H: plates on edge when there is room for them, else glasses
        // mouth down; at L1 one block
        const zT = zF + (n - 1) * rh + 0.008, room = H - zT;
        if (!hi) box('rack.top.load', 'glass', -rw / 2 + 0.01, rw / 2 - 0.01, -rd / 2 + 0.01, rd / 2 - 0.01, zF + n * rh, H, 0, lin(0xdce8ea), SHARP);
        else if (room >= 0.2) {
          // plates on edge in two rows, a gap every 57 mm
          const pr = room / 2;
          for (const px of [-rw / 4, rw / 4]) for (let j = 0; j < 8; j++) {
            const py = -rd / 2 + 0.05 + j * ((rd - 0.1) / 7);
            lathe('rack.top.plate', 'china', [px, py - 0.006, zT + pr * Math.cos(Math.PI / 18) - 0.001], [0, 1, 0], [[0, pr * 0.6], [0.012, pr]], 18, kWhite, { as: { solid: false } });
          }
        } else {
          // glasses mouth down on a 120 mm grid, clear of the rib
          for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
            const gx = -rw / 2 + 0.006 + (i + 0.5) * ((rw - 0.012) / 4) + (i < 2 ? -0.004 : 0.004), gy = -rd / 2 + 0.006 + (j + 0.5) * ((rd - 0.012) / 4);
            lathe('rack.top.glass', 'glass', [gx, gy, zT], [0, 0, 1], [[0, 0.034], [room * 0.9, 0.029], [room, 0.027]], 10, lin(0xdce8ea), { as: { solid: false } });
          }
        }
        probes.push({ name: 'height', size: 'h', value: H, range: KK.rackdolly.h });
        meta = { mount: 'floor', clearance: { front: 0.6, back: 0, side: 0 } };
        break;
      }
      default: {
        // the walk-in's front: insulated panels with seams, the door, its hardware, a strip at the
        // floor, the temperature display over the door
        const kP = lin(s.colors.panel), dw = 0.91, dh = 2.0, dx0 = x1 - dw - 0.3 < x0 + 0.3 ? -dw / 2 : x1 - dw - 0.3, dx1 = dx0 + dw;
        const np = Math.max(2, Math.round(W / 1.15)), pw = W / np;
        // the panels round the door: left of it, right of it, over it
        const sd = s.colors.seed | 0, zp = [0, 0.9, 0.42, 0.9][sd % 4], dm = (dx0 + dx1) / 2, wl = dx0 - 0.05 - x0, xm = x0 + wl / 2, kPl = lin(0xf2f2ec), kR = lin(0xb42a26);
        box('panel.l', 'gloss', x0, dx0 - 0.05, yf, yb, 0, H, N(0.004, 0), kP);
        box('panel.r', 'gloss', dx1 + 0.05, x1, yf, yb, 0, H, N(0.004, 0), kP);
        box('panel.top', 'gloss', dx0 - 0.05, dx1 + 0.05, yf, yb, dh + 0.06, H, N(0.004, 0), kP);
        // the door frame (a heater strip), the door
        box('panel.frame', 'stainless', dx0 - 0.05, dx0, yf - 0.004, yb - 0.02, 0, dh + 0.06, N(0.003, 0), kS);
        box('panel.frame', 'stainless', dx1, dx1 + 0.05, yf - 0.004, yb - 0.02, 0, dh + 0.06, N(0.003, 0), kS);
        box('panel.frame', 'stainless', dx0 - 0.0499, dx1 + 0.0499, yf - 0.004, yb - 0.02, dh, dh + 0.06, N(0.003, 0), kS);
        box('door', 'gloss', dx0 - 0.002, dx1 + 0.002, yf - 0.03, yf + 0.02, 0.012, dh - 0.004, N(0.006, 0), kP);
        box('door.kick', sd % 3 ? 'treadplate' : 'stainless', dx0 + 0.01, dx1 - 0.01, yf - 0.034, yf - 0.026, 0.02, 0.32, N(0.002, 0), kS);
        const HG = [0.3, 1.0, 1.7].map((z) => [z, z + 0.14]), put = (n, mt, u0, u1, v0, v1, z0, z1, r, k, o) => box(n, mt, u0, u1, yf - v1, yf - v0, z0, z1, r, k, o), at = (u, v, z) => [u, yf - v, z], out = [0, -1, 0];
        for (const [z, zz] of HG) box('door.hinge', 'chrome', dx0 - 0.04, dx0 + 0.09, yf - 0.042, yf - 0.026, z, zz, N(0.004, 0), kS);
        F.coldwall(T, { put, at, out, hi, u0: x0, u1: x1, H, k: kP, plate: zp, gaps: [[dx0 - 0.05, dx1 + 0.05]], clear: wl > 0.5 ? [[xm - 0.17, xm + 0.17]] : [], rail: zp > 0.5 && wl > 0.6 ? 1.0 : 0 });
        F.coldDoor(T, { put, at, out, hi, a: dx0 - 0.002, b: dx1 + 0.002, v: 0.03, vf: 0.004, dh: dh - 0.003, k: kP, window: sd % 3 === 1, hinges: HG, vh: 0.042, vk: 0.034 });
        if (hi) {
          // what hangs by it: the keep-closed sign, the temperature log on its clipboard, the light
          // switch with its pilot lamp and pipe, the dial thermometer
          const fr = (z) => ({ o: [0, 0, z] }); void fr;
          if (wl > 0.3) {
            const w = Math.min(0.34, wl - 0.08), zs = 1.66;
            put('sign', 'gloss', xm - w / 2, xm + w / 2, -0.002, 0.004, zs, zs + 0.24, 0, kPl, SHARP);
            put('sign.band', 'gloss', xm - w / 2 + 0.008, xm + w / 2 - 0.008, 0.002, 0.0062, zs + 0.158, zs + 0.232, 0, sd % 2 ? kR : lin(0x2a5a94), SHARP);
            F.words(m, 'sign.word', 'gloss', ['NOTICE', 'KEEP COLD', 'WALK IN'][sd % 3], xm, zs + 0.176, 0.038, yf - 0.0086, yf - 0.005, kPl, { wide: w - 0.05 });
            F.words(m, 'sign.word', 'gloss', 'KEEP DOOR', xm, zs + 0.092, 0.038, yf - 0.0065, yf - 0.003, kDark, { wide: w - 0.04 });
            F.words(m, 'sign.word', 'gloss', 'CLOSED', xm, zs + 0.028, 0.045, yf - 0.0065, yf - 0.003, sd % 2 ? kR : kDark, { wide: w - 0.04 });
            const zc = 1.2;
            put('log', 'plyedge', xm - 0.115, xm + 0.115, -0.001, 0.006, zc, zc + 0.33, 0.002, lin(0x9a6a3c));
            put('log.sheet', 'paper', xm - 0.1, xm + 0.1, 0.004, 0.0085, zc + 0.012, zc + 0.29, 0, kPl, SHARP);
            put('log.clip', 'chrome', xm - 0.05, xm + 0.05, 0.005, 0.02, zc + 0.275, zc + 0.315, 0.004, kS);
            for (let i = 0; i < 7; i++) { const z = zc + 0.225 - i * 0.03; put('log.line', 'paper', xm - 0.085, xm - 0.025, 0.0065, 0.0105, z, z + 0.006, 0, kDark, SHARP); if (i < 4 + (sd % 3)) put('log.line', 'paper', xm + 0.0, xm + 0.03 + 0.008 * ((i * 5 + sd) % 5), 0.0065, 0.0105, z, z + 0.006, 0, lin(0x2a4a9a), SHARP); }
          }
          const xr = dx1 + 0.05 + Math.min(0.13, (x1 - dx1 - 0.05) / 2);
          put('switch', 'galvanized', xr - 0.036, xr + 0.036, -0.002, 0.034, 1.16, 1.28, 0.004, kS);
          put('switch.plate', 'stainless', xr - 0.042, xr + 0.042, 0.032, 0.037, 1.152, 1.288, 0.002, kS);
          put('switch.lever', 'plastic', xr - 0.007, xr + 0.007, 0.035, 0.05, 1.185, 1.212, 0.002, kDark);
          lathe('switch.lamp', 'plastic', [xr, yf - 0.036, 1.25], out, [[0, 0.013], [0.008, 0.012], [0.013, 0.006]], 12, kR);
          T.rod('switch.pipe', 'galvanized', [xr, yf - 0.016, 1.279], [xr, yf - 0.016, H - 0.01], 0.011, kS, { n: 10 });
          for (const z of [1.5, H - 0.16]) put('switch.strap', 'galvanized', xr - 0.024, xr + 0.024, -0.001, 0.0295, z, z + 0.018, 0.002, kS);
          lathe('dial', 'chrome', [dm + 0.24, yf + 0.002, dh + 0.16], out, [[0, 0.052], [0.014, 0.052], [0.018, 0.045]], 24, kS);
          lathe('dial.face', 'gloss', [dm + 0.24, yf - 0.0155, dh + 0.16], out, [[0, 0.042], [0.0045, 0.042]], 24, kPl);
          put('dial.needle', 'gloss', dm + 0.237, dm + 0.243, 0.0185, 0.0235, dh + 0.15, dh + 0.193, 0, kR, SHARP);
        }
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
        if (hi) { // (its name, a lamp, the scoop in its holder on the side, the lower panel's seam and screws)
          box('bin.plate', 'gloss', -0.09, 0.09, yf + 0.0168, yf + 0.0206, zh - 0.475, zh - 0.425, 0, lin(0x1f5fa8), SHARP); F.words(m, 'bin.text', 'gloss', ['GLACIER', 'COLD SNAP', 'ICECAP'][Math.round(H * 100) % 3], 0, zh - 0.45, 0.026, yf + 0.0138, yf + 0.0172, kWhite, { wide: 0.15, mid: 1 }); F.rim((a, b, c, d) => box('bin.seam', 'stainless', a, b, yf + 0.0168, yf + 0.0206, c, d, 0, kSd, SHARP), x0 + 0.03, x1 - 0.03, zl + 0.04, zh - 0.51, 0.006);
          for (const [i, k] of [[0, 0x5ae07a], [1, 0xe8a03a]]) box('head.lamp', 'lamp', x1 - 0.06 - i * 0.022, x1 - 0.048 - i * 0.022, yf + 0.0068, yf + 0.0106, zh + 0.022, zh + 0.034, 0, lin(k), SHARP);
        }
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
        if (hi) {
          // (the head's seam and its motor cover, a timer and a stop on its face, the gear lever, the wheel that lifts the bowl, feet)
          const yh = Math.min(cy - rb, yf + 0.12), kH = lin(0xc8ccd0), F9 = [0, -1, 0], kD9 = kM.map((v) => v * 0.7), zq = zh + 0.15;
          box('head', 'chrome', -hw - 0.003, hw + 0.003, yh + 0.035, yb - 0.055, zh + 0.055, zh + 0.067, 0.002, kH); box('head.plate', 'plastic', -hw * 0.62, hw * 0.62, yh - 0.004, yh + 0.0005, zq - 0.045, zq + 0.045, 0, kDark, SHARP);
          lathe('head.timer', 'chrome', [-hw * 0.34, yh - 0.0035, zq], F9, [[0, 0.034], [0.004, 0.034], [0.006, 0.026], [0.02, 0.022], [0.023, 0.016]], 18, kH); box('head.timer', 'plastic', -hw * 0.34 - 0.0025, -hw * 0.34 + 0.0025, yh - 0.0295, yh - 0.026, zq + 0.002, zq + 0.02, 0, kDark, SHARP);
          lathe('head.start', 'gloss', [hw * 0.12, yh - 0.0035, zq], F9, [[0, 0.015], [0.007, 0.014], [0.009, 0.009]], 14, lin(0x3a9a4a)); lathe('head.stop', 'gloss', [hw * 0.42, yh - 0.0035, zq], F9, [[0, 0.012], [0.012, 0.012], [0.013, 0.024], [0.02, 0.023], [0.024, 0.014]], 16, lin(0xb8241e));
          const gy = (yc + yb) / 2 - 0.05; lathe('lever', 'chrome', [hw - 0.0005, gy, zh + 0.2], [1, 0, 0], [[0, 0.026], [0.008, 0.024], [0.01, 0.014]], 16, kH); rod('lever', 'chrome', [hw + 0.006, gy, zh + 0.2], [hw + 0.02, gy - 0.05, zh + 0.25], 0.006, kH, { n: 8 }); lathe('lever.ball', 'gloss', [hw + 0.018, gy - 0.044, zh + 0.244], K.unit([0.014, -0.05, 0.05]), [[0, 0.008], [0.008, 0.015], [0.018, 0.016], [0.027, 0.009]], 14, kDark);
          const wx = cw + 0.032, wy = (yc + yb - 0.02) / 2, wz = Math.max(0.3, zb0 + 0.02); lathe('wheel.hub', 'chrome', [cw - 0.0005, wy, wz], [1, 0, 0], [[0, 0.024], [0.01, 0.024], [0.012, 0.014], [0.038, 0.014], [0.041, 0.009]], 14, kH); m.as('wheel', 'powder', () => K.torus(m, [wx, wy, wz], [1, 0, 0], 0.074, 0.0065, 26, 8, kD9), { joint: true }); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4; rod('wheel.spoke', 'powder', [wx, wy + Math.cos(a) * 0.01, wz + Math.sin(a) * 0.01], [wx, wy + Math.cos(a) * 0.073, wz + Math.sin(a) * 0.073], 0.0045, kD9, { n: 6 }); }
          for (const g of [-1, 1]) box('column.cover', 'powder', g * cw - 0.0035, g * cw + 0.0035, yc + 0.03, yb - 0.05, 0.14, 0.26, 0.0015, kD9); for (const g of [-1, 1]) for (const y of [yf + 0.05, yb - 0.05]) lathe('base.bolt', 'chrome', [g * (W / 2 - 0.045), y, 0.0996], [0, 0, 1], [[0, 0.015], [0.003, 0.015], [0.004, 0.01], [0.012, 0.01]], 6, kH);
        }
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
          if (hi) lathe('burner.' + i, 'iron', [cx, 0, zt - 0.03], [0, 0, 1], [[0, 0.11], [0.008, 0.1], [0.014, 0.06]], N(16, 6), kIron);
          if (hi) {
            box('grate.' + i, 'iron', a, b, ga, ga + 0.018, zt - 0.03, zt, 0.002, kIron);
            box('grate.' + i, 'iron', a, b, gb - 0.018, gb, zt - 0.03, zt, 0.002, kIron);
            box('grate.' + i, 'iron', a, a + 0.018, ga + 0.018, gb - 0.018, zt - 0.03, zt - 0.001, 0.002, kIron);
            box('grate.' + i, 'iron', b - 0.018, b, ga + 0.018, gb - 0.018, zt - 0.03, zt - 0.001, 0.002, kIron);
            for (const f of [0.33, 0.67]) { const x = a + (b - a) * f; box('grate.' + i, 'iron', x - 0.008, x + 0.008, ga + 0.018, gb - 0.018, zt - 0.012, zt, 0, kIron, SHARP); }
          } else box('grate.' + i, 'iron', a, b, ga, gb, zt - 0.03, zt, 0, kIron, SHARP); // (the burner hides under it at L1)
          vessel('pot.' + i, 'stainless', [cx, 0, zt], [[0, rp - 0.012], [0.012, rp], [ph, rp]], 0.004, N(28, 12), kS);
          if (hi) lathe('broth.' + i, 'gloss', [cx, 0, zt + 0.005], [0, 0, 1], [[0, rp - 0.017], [0.012, rp - 0.005], [ph - 0.06, rp - 0.005]], 24, lin(pick([0xc8a060, 0x8a5a2a, 0xe8dcc0], R)));
          if (hi) { // onions, scallions and fat on the broth, a ladle in it; the knob's plate, the panel under it
            const DEC = { solid: false, sharp: true, joint: true }, fl = (nm, mt, a, b, e, f, y, k) => m.as(nm, mt, () => m.quad([a, y, e], [b, y, e], [b, y, f], [a, y, f], [0, -1, 0], k), DEC), up = (nm, mt, a, b, c, d, z, k) => m.as(nm, mt, () => m.quad([a, c, z], [b, c, z], [b, d, z], [a, d, z], [0, 0, 1], k), DEC);
            const zb9 = zt + 0.005 + ph - 0.06, rb = rp - 0.03, disc = (x, y, r, k, l) => m.as('broth.top', 'food', () => { const C = Array.from({ length: 8 }, (_, e) => [x + r * Math.cos(((e + 0.5) * Math.PI) / 4), y + r * Math.sin(((e + 0.5) * Math.PI) / 4), zb9 + 0.0012 + l * 0.0003]); m.quad(C[0], C[1], C[2], C[3], [0, 0, 1], k); m.quad(C[0], C[3], C[4], C[7], [0, 0, 1], k); m.quad(C[4], C[5], C[6], C[7], [0, 0, 1], k); }, DEC);
            for (let q = 0; q < 13; q++) { const t = R() * 6.28, d = Math.sqrt(R()) * (rb - 0.03), x = cx + d * Math.cos(t), y = d * Math.sin(t); if (q < 4) { disc(x, y, 0.024 + R() * 0.012, lin(0xf0e2b8), q * 2); disc(x, y, 0.012, lin(0xd8c088), q * 2 + 1); } else disc(x, y, 0.006 + R() * 0.006, lin([0x5a9a3a, 0x8ac050, 0xe8b050][q % 3]), 8 + q); }
            rod('ladle.' + i, 'stainless', [cx + rp * 0.2, rp * 0.15, zb9 - 0.011], [cx + rp - 0.012, rp * 0.3, zt + ph + 0.004], 0.006, kS, { n: 7 }); // (it leans on the rim, its hook over the edge)
            const w9 = Math.min(0.15, cw / 2 - 0.05), e9 = 0.19, f9 = zt - 0.19; if (f9 - e9 > 0.06) { F.rim((u, v, c, d) => fl('frame.panel', 'iron', u, v, c, d, yf - 0.0014, lin(0x6a6e72)), cx - w9, cx + w9, e9, f9, 0.003); for (let q = 0; q < 4 && e9 + 0.034 + q * 0.016 < f9 - 0.01; q++) fl('frame.vent', 'iron', cx - w9 * 0.6, cx + w9 * 0.6, e9 + 0.02 + q * 0.016, e9 + 0.027 + q * 0.016, yf - 0.0014, kIron); }
            for (let q = 0; q < 5; q++) { const t = Math.PI * (0.15 + q * 0.175), x = cx + Math.cos(t) * 0.032, z = zt - 0.12 + Math.sin(t) * 0.032; fl('knob.mark', 'gloss', x - 0.0022, x + 0.0022, z - 0.0022, z + 0.0022, yf - 0.0014, q === 4 ? lin(0xc83a2a) : lin(0x2c2e32)); }
          }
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
            { // (a dark glass with the racks and the lamp's glow behind it, held in a steel frame)
              const wa = a + 0.05, wb = b - 0.05, w0 = z0 + 0.15, w1 = z1 - 0.15, y9 = (n, mat, u, v, c, d, t, k) => box(n, mat, u, v, yf - t, yf + (n === nm ? 0.002 : 0.0005), c, d, 0, k, SHARP), nm = 'oven.' + i + '.window.' + q;
              y9(nm, 'gloss', wa, wb, w0, w1, 0.003, lin(0x1c1512)); y9(nm, 'gloss', wa + 0.014, wb - 0.014, w0 + 0.014, w0 + 0.12, 0.0045, lin(0x4a2a14)); for (let r = 0; r < 4; r++) y9(nm, 'chrome', wa + 0.014, wb - 0.014, w0 + 0.055 + r * 0.075, w0 + 0.0585 + r * 0.075, 0.006, lin(0x8a8078)); F.rim((u, v, c, d) => y9('oven.' + i + '.frame.' + q, 'stainless', u, v, c, d, 0.008, kSd), wa - 0.012, wb + 0.012, w0 - 0.012, w1 + 0.012, 0.014);
              for (const zz of [z0 + 0.1, z1 - 0.1]) lathe('oven.' + i + '.hinge.' + q, 'chrome', [q ? b - 0.012 : a + 0.012, yf - 0.006, zz - 0.03], [0, 0, 1], [[0, 0.008], [0.06, 0.008]], 10, kS);
            }
            const hx = q ? a + 0.03 : b - 0.03;
            T.barPull('oven.' + i + '.handle.' + q, [hx, yf - 0.03, z0 + 0.2], [hx, yf - 0.03, z1 - 0.2], [0, 0.032, 0], 0.011, 0.008, kS);
          }
          { const px = x1 - pw / 2 - 0.005, yp = yf + 0.03, zt = z1 - 0.075; box('oven.' + i + '.clock', 'screen', px - 0.06, px + 0.06, yp - 0.004, yp + 0.0005, zt - 0.014, zt + 0.018, 0, lin(0x3a1010), SHARP); for (let g = 0; g < 4; g++) box('oven.' + i + '.digit', 'lamp', px - 0.043 + g * 0.024, px - 0.029 + g * 0.024, yp - 0.007, yp - 0.0035, zt - 0.007, zt + 0.011, 0, lin(0xff6a4a), SHARP); for (let j = 0; j < 3; j++) for (let g = 0; g < 7; g++) { const e = Math.PI * (1.25 - g * 0.25); box('oven.' + i + '.mark', 'gloss', px + Math.cos(e) * 0.037 - 0.002, px + Math.cos(e) * 0.037 + 0.002, yp - 0.003, yp + 0.0005, z1 - 0.14 - j * 0.15 + Math.sin(e) * 0.037 - 0.002, z1 - 0.14 - j * 0.15 + Math.sin(e) * 0.037 + 0.002, 0, lin(0xe8e8e4), SHARP); } for (const [g, c] of [[-1, 0x5ad07a], [1, 0xe8a03a]]) lathe('oven.' + i + '.lamp', 'lamp', [px + g * 0.03, yp + 0.0005, z0 + 0.085], [0, -1, 0], [[0, 0.007], [0.005, 0.006]], 10, lin(c)); }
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
        // (what the bakers wheel out: a kind or two of bread on most of its pans, or donuts, s.food)
        const FOODS = s.food === 'donuts' ? ['donut', 'donut'] : s.food === 'bread' ? F.pick([['loaf', 'roll'], ['baguette', 'croissant'], ['loaf', 'baguette'], ['roll', 'croissant']], R) : F.pick([['dough', 'roll'], ['dough', 'loaf'], ['donut', 'roll'], ['dough', 'croissant']], R), full = s.food ? 0.95 : 0.75, fr = { o: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] };
        const GLAZE = [0xf2dcb4, 0x4a2618, 0xf2a6ba, 0xf8f0e2];
        const onPan = (nm, f, pa, pb, ya, y1, z) => {
          const j = 0.9 + R() * 0.2, k = (hex, q = 1) => lin(hex).map((v) => Math.min(1, v * q * j)), grid = (nx, ny, fn) => { const sx = (pb - pa - 0.03) / nx, sy = (y1 - ya - 0.03) / ny; for (let i = 0; i < nx; i++) for (let q = 0; q < ny; q++) fn(pa + 0.015 + sx * (i + 0.5), ya + 0.015 + sy * (q + 0.5), sx, sy); };
          if (f === 'loaf') grid(3, 2, (x, y, sx, sy) => { const l = sy * 0.42, r = Math.min(0.056, sx * 0.44); F.log(m, nm, 'food', fr, [-1, -0.86, -0.3, 0.3, 0.86, 1].map((t) => [x, y + t * l, z + r * 0.6]), [r * 0.55, r * 0.92, r, r, r * 0.92, r * 0.55], [k(0xa8642c), k(0xbf7c38), k(0xcc8c46), k(0xcc8c46), k(0xbf7c38), k(0xa8642c)], 8, { flat: 0.7, lie: 1 }); m.as(nm, 'food', () => { for (const t of [-0.5, 0, 0.5]) m.quad([x - r * 0.5, y + t * l - 0.008, z + r * 1.26], [x + r * 0.5, y + t * l + 0.006, z + r * 1.26], [x + r * 0.5, y + t * l + 0.017, z + r * 1.26], [x - r * 0.5, y + t * l + 0.003, z + r * 1.26], [0, 0, 1], k(0xecd0a0)); }, { solid: false, sharp: true, joint: true }); });
          else if (f === 'baguette') grid(5, 1, (x, y, sx, sy) => { const l = sy * 0.47, r = Math.min(0.034, sx * 0.4); F.log(m, nm, 'food', fr, [-1, -0.9, 0, 0.9, 1].map((t) => [x, y + t * l, z + r * 0.7]), [r * 0.4, r * 0.85, r, r * 0.85, r * 0.4], [k(0xa05c26), k(0xc48038), k(0xd09448), k(0xc48038), k(0xa05c26)], 8, { flat: 0.8, lie: 1 }); m.as(nm, 'food', () => { for (let t = -2; t <= 2; t++) m.quad([x - r * 0.45, y + t * l * 0.34 - 0.02, z + r * 1.465], [x - r * 0.15, y + t * l * 0.34 - 0.024, z + r * 1.465], [x + r * 0.45, y + t * l * 0.34 + 0.02, z + r * 1.465], [x + r * 0.15, y + t * l * 0.34 + 0.024, z + r * 1.465], [0, 0, 1], k(0xf0d8a8)); }, { solid: false, sharp: true, joint: true }); });
          else if (f === 'croissant') grid(3, 5, (x, y) => F.pastry(m, nm, 'croissant', fr, [x, y - 0.006, z], R, { k: lin(0xc9823a) }));
          else if (f === 'donut') { const ki = lin(F.pick(GLAZE, R)); grid(4, 6, (x, y, sx, sy) => { const r = Math.min(sx, sy) * 0.43; F.heap(m, nm, 'food', fr, [x, y, z], [[r * 0.9, 0, k(0xb0702f)], [r, r * 0.3, k(0xd6964a)], [r * 0.62, r * 0.66, ki], [r * 0.26, r * 0.42, k(0x8a5424)]], R, { n: 9, wob: 0.02, dip: 0.3 }); }); }
          else { const raw = f === 'dough', c0 = raw ? 0xe4d2a8 : 0xa8642c, c1 = raw ? 0xeedfba : 0xc8863e, c2 = raw ? 0xf4e8c8 : 0xd89c54; grid(4, 5, (x, y, sx, sy) => { const r = Math.min(sx, sy) * 0.42; F.heap(m, nm, 'food', fr, [x, y, z], [[r * 0.88, 0, k(c0)], [r, r * 0.28, k(c1)], [r * 0.72, r * 0.68, k(c2)], [r * 0.3, r * 0.86, k(c2)]], R, { n: 9, wob: 0.04 }); }); }
        };
        let id = 0, fed = 0;
        for (let zr = zb + u + 0.06; zr + 0.06 < H - u; zr += 0.076) {
          for (const [a, b] of [[x0 + u, x0 + u + 0.015], [x1 - u - 0.015, x1 - u]]) box('runner.' + id, 'aluminum', a, b, yf + 0.004, yb - 0.004, zr, zr + 0.012, 0, kA, SHARP);
          if (R() < full) {
            const z = zr + 0.012, pa = x0 + u + 0.002, pb = x1 - u - 0.002, ya = yf + u + 0.005, ybb = yb - u - 0.005;
            T.openBox('pan.' + id, 'aluminum', pa, pb, ya, ybb, z, z + 0.025, kA, { t: 0.0035, floorT: 0.0035, over: true });
            if (R() < (s.food ? 0.95 : 0.6) && fed < 10 && id % 2 === (s.colors.seed & 1) && z + 0.07 < H - u) {
              fed++;
              onPan('pan.' + id + '.food', FOODS[fed % 2], pa, pb, ya, ybb, z + 0.0034);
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
          m.as('ring.' + i, 'iron', () => K.revolve(m, [cx, cy, zd], [0, 0, 1], [[0, ri + 0.05], [ringH, ri + 0.05], [ringH, ri], [0, ri - (hi ? 0 : 0)], [0, ri + 0.05]], N(24, 12), kIron, [false, false]), { joint: true });
          if (hi) vessel('wok.' + i, 'iron', [cx, cy, zw], wprof, 0.003, 28, lin(0x46484c));
          else lathe('wok.' + i, 'iron', [cx, cy, zd + ringH], [0, 0, 1], [[0, wr], [zw + wr * 0.42 - zd - ringH, wr]], 12, lin(0x46484c));
          rod('wok.' + i + '.handle', 'oak', [cx - wr * 0.64, cy - wr * 0.64, zw + wr * 0.42 - 0.01], [cx - wr * 0.7 - 0.13, cy - wr * 0.7 - 0.13, zw + wr * 0.42 + 0.05], 0.014, lin(0x8a5a2a), { n: N(10, 4) });
          if (hi) { // a dish in the wok with its ladle, sauce tins by the splash, the fire door's outline and the burner's marks on the front
            const DEC = { solid: false, sharp: true, joint: true }, fl = (nm, mt, a, b, e, f, y, k) => m.as(nm, mt, () => m.quad([a, y, e], [b, y, e], [b, y, f], [a, y, f], [0, -1, 0], k), DEC), up = (nm, mt, a, b, c, d, z, k) => m.as(nm, mt, () => m.quad([a, c, z], [b, c, z], [b, d, z], [a, d, z], [0, 0, 1], k), DEC);
            const zf = zw + wr * 0.12, rf = wr * 0.6 - 0.006, kA = lin(0xb8bcc0); F.panfood(m, 'wok.' + i + '.food', [cx, cy], rf, zf, 0.03, MEALS[(i * 2 + Math.abs(s.colors.seed | 0)) % 5], R);
            rod('ladle.' + i, 'stainless', [cx + wr * 0.1, cy, zf + 0.022], [cx + wr * 0.86, cy - wr * 0.62, zw + wr * 0.42 + 0.075], 0.006, kS, { n: 7 });
            const yt = yb - 0.12 - 0.05, rt = 0.036; if (cw / 2 > 0.3) [-1, 0].forEach((g, q) => { const x = cx - cw / 2 + 0.055 + q * 0.085; if (Math.hypot(x - cx, yt - cy) < ri + 0.05 + rt + 0.004) return; F.openPan(lathe, 'tin.' + i + '.' + q, 'stainless', [x, yt, zd], rt - 0.004, rt, 0.05, kA, 14); F.panfood(m, 'tin.' + i + '.' + q + '.sauce', [x, yt], rt - 0.0045, zd + 0.036, 0.002, [[0x5a2418, 0x6a2e1c], [0xb83a20, 0xc84a28], [0xe8dcc0, 0xf4ecd8]][(q + i) % 3], R); });
            const w9 = Math.min(0.24, cw / 2 - 0.08), y = yf + 0.0786; F.rim((u, v, c, d) => fl('body.panel', 'iron', u, v, c, d, y, lin(0x64686c)), cx - w9, cx + w9, 0.2, 0.66, 0.0032); for (let q = 0; q < 5; q++) fl('body.vent', 'iron', cx - w9 * 0.6, cx + w9 * 0.6, 0.25 + q * 0.022, 0.259 + q * 0.022, y, kIron); fl('lever.mark', 'gloss', cx - 0.06, cx + 0.06, 0.6, 0.63, y, lin(0xc8a030)); F.flatWords(m, 'lever.mark', 'gloss', 'FIRE', { o: [cx, y - 0.0014, 0.615], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, 0.02, lin(0x24262a), { mid: 1, d: 0 });
          }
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
        if (!hi) T.prism('body', 'plastic', [[yf, zb], [yb, zb], [yb, H - 0.02], [yf + 0.22, H - 0.02], [yf, H - 0.12]], x0, x1, 0.008, kB, { axis: 'x', step: 0.2 });
        else { // (hollow under the clear lid: what it holds heaped inside, a scoop in it; ribs along the sides, a grip, hinges)
          const g9 = R(), [word, kF] = g9 < 0.34 ? ['FLOUR', 0xf0e8d8] : g9 < 0.6 ? ['SUGAR', 0xfaf8f4] : g9 < 0.8 ? ['RICE', 0xeae2cc] : ['OATS', 0xc8a878], zi = (y) => H - 0.19 + (y - yf) * (0.1 / 0.22);
          T.prism('body', 'plastic', [[yf, zb], [yb, zb], [yb, H - 0.02], [yf + 0.22, H - 0.02], [yf + 0.216, zi(yf + 0.216)], [yf + 0.012, zi(yf + 0.012)], [yf + 0.01, H - 0.116], [yf, H - 0.12]], x0 + 0.01, x1 - 0.01, 0, kB, { axis: 'x', step: 0.2 });
          for (const g of [-1, 1]) { const a = g < 0 ? x0 : x1 - 0.011; T.prism('body', 'plastic', [[yf, zb], [yb, zb], [yb, H - 0.02], [yf + 0.22, H - 0.02], [yf, H - 0.12]], a, a + 0.011, 0.003, kB, { axis: 'x', step: 0.2 }); for (const z of [0.2, 0.34, 0.48]) { const e = g * W / 2; box('body.rib', 'plastic', Math.min(e - g * 0.001, e + g * 0.004), Math.max(e - g * 0.001, e + g * 0.004), yf + 0.05, yb - 0.05, z, z + 0.022, 0.0015, kB); } }
          T.prism('fill', 'food', [[yf + 0.0115, zi(yf + 0.0115) - 0.004], [yf + 0.216, zi(yf + 0.216) - 0.004], ...[[0.216, 0.02], [0.18, 0.034], [0.14, 0.024], [0.09, 0.036], [0.05, 0.02], [0.0115, 0.026]].map(([y, h]) => [yf + y, zi(yf + y) + h])], x0 + 0.0105, x1 - 0.0105, 0, lin(kF), { axis: 'x', step: 0.2 });
          const p = [-0.03 + R() * 0.05, yf + 0.1, zi(yf + 0.1) + 0.05], u = K.unit([0.35, 0.8, 0.45]); lathe('scoop', 'stainless', p, u, [[0, 0.027], [0.075, 0.027], [0.08, 0.02], [0.078, 0.002], [0.072, 0.002], [0.072, 0.024], [0, 0.024], [0, 0.027]], 14, kS, { caps: [false, false] }); rod('scoop', 'stainless', [0, 1, 2].map((c) => p[c] + u[c] * 0.077), [0, 1, 2].map((c) => p[c] + u[c] * 0.125), 0.007, kS, { n: 8 });
          for (const g of [-1, 1]) box('lid.hinge', 'plastic', g * 0.09 - 0.02, g * 0.09 + 0.02, yf + 0.212, yf + 0.235, H - 0.012, H + 0.0035, 0.003, kDark); box('body.grip', 'plastic', -0.07, 0.07, yf - 0.014, yf + 0.0005, H - 0.17, H - 0.145, 0.005, kDark);
          F.words(m, 'label.text', 'gloss', word, 0, 0.36, 0.045, yf - 0.006, yf - 0.003, kDark, { wide: 0.17 });
        }
        T.prism('lid', 'glass', [[yf, H - 0.12], [yf + 0.22, H - 0.02], [yf + 0.22, H - 0.011], [yf, H - 0.111]], x0 + 0.01, x1 - 0.01, 0, lin(0xd8e4e8), { axis: 'x', as: { sharp: true, solid: false } });
        box('lid.back', 'plastic', x0 + 0.005, x1 - 0.005, yf + 0.22, yb - 0.005, H - 0.02, H, N(0.005, 0), kB);
        box('label', 'paper', -0.1, 0.1, yf - 0.003, yf, 0.3, 0.42, 0, lin(pick([0xe8e0c8, 0xc8d8e8, 0xe8d0c8], R)), SHARP);
        return { mount: 'floor', clearance: { front: 0.6, back: 0, side: 0 }, probes };
      }
    }
  }
  // ---- the kinds added for INTERIORS_GUIDE.md section 6 (a pub's cook line and dish): the
  // charbroiler, the pass in its pass window, the dish tables either side of the dish machine, the
  // wall overshelf with its stock
  function buildLine(s, lod, m, c) {
    const { T, R, legs, kS, kSd, kDark, kWhite, N, hi } = c, { box, lathe, rod, knob, corners } = T, K = MB.meshkit;
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yf = -D / 2, yb = D / 2;
    const probes = [{ name: 'height', size: 'h', value: H, range: rangeOf(s, 'h') }];
    // a caster (a puck under a fork) at (x, y), the fork up to z; L1 one block
    const caster = (name, x, y, z) => {
      if (!hi) { box(name, 'rubber', x - 0.03, x + 0.03, y - 0.03, y + 0.03, 0, z, 0, T.kRub, SHARP); return; }
      lathe(name, 'rubber', [x, y, 0], [0, 0, 1], [[0, 0.024], [0.01, 0.03], [0.04, 0.03], [0.05, 0.024]], 12, T.kRub);
      box(name + '.fork', 'chrome', x - 0.024, x + 0.024, y - 0.02, y + 0.02, 0.049, z, 0.003, kS, { as: { joint: true } });
    };
    // a triangular gusset under a shelf, 8 mm thick at x: its back edge down the wall from (yw, zTop),
    // its top edge under the shelf out to yOut, gh tall
    // (its tip cut square, 25 mm tall, so no corner is a sliver; sheet metal, sharp)
    const gusset = (name, x, yw, yOut, zTop, gh, o) => {
      let pts = [[yw, zTop], [yOut, zTop], [yOut, zTop - 0.025], [yw, zTop - gh]];
      const ar = (pts[1][0] - pts[0][0]) * (pts[2][1] - pts[0][1]) - (pts[2][0] - pts[0][0]) * (pts[1][1] - pts[0][1]);
      if (ar < 0) pts.reverse();
      T.prism(name, 'stainless', pts, x - 0.004, x + 0.004, 0, kS, { axis: 'x', as: o });
    };
    if (c.stock) return stockShelf(...c.stock); // (just a shelf's stock, for a table's undershelf)
    switch (s.kind) {
      case 'charbroiler': {
        // the base (an open stand, a refrigerated chef base, or the floor model's cabinet), then the
        // broiler: the burner box, the front panel with a knob per burner and the grease trough on
        // it, the side walls, glowing burners under rows of radiants, the cast grates on two rails,
        // the backguard with its flue
        let zu;
        // the countertop unit's short legs, standing on a top at z
        const unitLegs = (z) => { for (const [x, y, i] of corners(x0 + 0.05, x1 - 0.05, yf + 0.1, yb - 0.06)) lathe('leg.unit.' + i, 'stainless', [x, y, z], [0, 0, 1], [[0, 0.016], [0.012, 0.02], [0.082, 0.02]], N(12, 6), kS); };
        if (s.base === 'chef-base') {
          const zs = 0.66, dw = W / 2;
          for (const [x, y, i] of corners(x0 + 0.06, x1 - 0.06, yf + 0.08, yb - 0.06)) caster('caster.' + i, x, y, 0.122);
          box('base', 'stainless', x0, x1, yf + 0.03, yb, 0.12, zs - 0.04, N(0.004, 0), kS);
          box('base.top', 'stainless', x0, x1, yf, yb, zs - 0.04, zs, N(0.004, 0), kS);
          for (let i = 0; i < 2; i++) {
            const a = x0 + i * dw + 0.008, b = a + dw - 0.016;
            box('drawer.' + i, 'stainless', a, b, yf + 0.005, yf + 0.03, 0.15, zs - 0.07, N(0.004, 0), kSd);
            T.barPull('drawer.' + i + '.handle', [a + 0.05, yf - 0.025, zs - 0.13], [b - 0.05, yf - 0.025, zs - 0.13], [0, 0.03, 0], 0.011, 0.008, kS);
          }
          unitLegs(zs);
          zu = zs + 0.08;
        } else if (s.base === 'stand') {
          const zs = 0.61, ins = 0.05;
          legs(corners(x0 + ins, x1 - ins, yf + 0.02 + ins, yb - ins).map(([x, y]) => [x, y]), zs - 0.035 + 0.004);
          box('stand', 'stainless', x0, x1, yf + 0.02, yb, zs - 0.035, zs, N(0.003, 0), kS);
          box('stand.shelf', 'stainless', x0 + ins - 0.019, x1 - ins + 0.019, yf + 0.02 + ins - 0.019, yb - ins + 0.019, 0.24, 0.26, N(0.003, 0), kSd);
          unitLegs(zs);
          zu = zs + 0.08;
        } else {
          const zl = 0.15;
          zu = 0.66;
          legs(corners(x0 + 0.06, x1 - 0.06, yf + 0.1, yb - 0.06).map(([x, y]) => [x, y]), zl + 0.004, 0.024);
          box('cabinet', 'stainless', x0, x1, yf + 0.04, yb, zl, zu, N(0.004, 0), kS);
          box('door', 'stainless', x0 + 0.03, x1 - 0.03, yf + 0.015, yf + 0.04, zl + 0.04, zu - 0.04, N(0.004, 0), kSd);
          T.barPull('door.handle', [x0 + 0.1, yf - 0.02, zu - 0.1], [x1 - 0.1, yf - 0.02, zu - 0.1], [0, 0.035, 0], 0.011, 0.008, kS);
        }
        const zg = zu + 0.25, zb = zg - 0.09, yp = yf + 0.07, ybk = yb - 0.06, sw = 0.025, nk = Math.max(2, Math.round(W / 0.3));
        box('body', 'stainless', x0, x1, yp, yb, zu, zb, N(0.004, 0), kS);
        box('panel', 'stainless', x0, x1, yf, yp, zu, zb, N(0.004, 0), kSd);
        for (let i = 0; i < nk; i++) { const x = x0 + (W * (i + 0.5)) / nk, z = (zu + zb) / 2; knob('knob.' + i, x, yf, z, kDark, 0.02); if (hi) for (let q = 0; q < 5; q++) { const t = Math.PI * (0.1 + q * 0.2), a = x + Math.cos(t) * 0.031, e = z + Math.sin(t) * 0.031, v = yf - 0.0014; m.as('knob.mark', 'gloss', () => m.quad([a - 0.0024, v, e - 0.0024], [a + 0.0024, v, e - 0.0024], [a + 0.0024, v, e + 0.0024], [a - 0.0024, v, e + 0.0024], [0, -1, 0], q === 4 ? lin(0xc83a2a) : lin(0x2c2e32)), { solid: false, sharp: true, joint: true }); } }
        T.openBox('trough', 'stainless', x0 + 0.002, x1 - 0.002, yf, yp, zb, zb + 0.045, kSd, { t: 0.004 });
        for (const [a, b, j] of [[x0, x0 + sw, 0], [x1 - sw, x1, 1]]) box('body.side.' + j, 'stainless', a, b, yp, ybk, zb, zg + 0.03, N(0.003, 0), kS);
        box('backguard', 'stainless', x0, x1, ybk, yb, zb, H, N(0.004, 0), kS);
        box('backguard.flue', 'iron', x0 + 0.06, x1 - 0.06, ybk - 0.004, ybk, H - 0.08, H - 0.03, 0, kDark, SHARP);
        // the burners glowing between rows of radiants (tents of steel, side to side), the grates on
        // their front and back rails
        const gx0 = x0 + sw, gx1 = x1 - sw, ga = yp + 0.01, gb = ybk - 0.01, nr = Math.max(4, Math.round((gb - ga) / 0.1)), pitch = (gb - ga) / nr, hw = Math.min(0.03, pitch * 0.32);
        for (let i = 0; i < nr; i++) {
          const yc = ga + pitch * (i + 0.5);
          T.prism('radiant.' + i, 'iron', [[yc - hw, zb], [yc + hw, zb], [yc, zb + 0.04]], gx0, gx1, 0.003, lin(0x3a2a24), { axis: 'x' });
          if (hi && i > 0) box('burner.' + i, 'lamp', gx0 + 0.02, gx1 - 0.02, ga + pitch * i - 0.007, ga + pitch * i + 0.007, zb, zb + 0.004, 0, lin(0xff6a24), SHARP);
        }
        if (!hi) box('burner', 'lamp', gx0 + 0.02, gx1 - 0.02, ga + pitch - 0.007, ga + pitch + 0.007, zb, zb + 0.004, 0, lin(0xff6a24), SHARP);
        for (const [a, b, j] of [[ga, ga + 0.02, 0], [gb - 0.02, gb, 1]]) box('grate.rail.' + j, 'iron', gx0, gx1, a, b, zg - 0.035, zg - 0.022, N(0.002, 0), kDark);
        const nbar = Math.floor((gx1 - gx0) / 0.028), sp = (gx1 - gx0) / nbar;
        if (hi) {
          for (let i = 0; i < nbar; i++) { const x = gx0 + sp * (i + 0.5); box('grate', 'iron', x - 0.007, x + 0.007, ga, gb, zg - 0.022, zg, 0.002, kDark); }
          // burgers on the grates, sometimes
          if (R() < 0.85) {
            const cols = Math.floor((gx1 - gx0 - 0.04) / 0.13), rows = Math.floor((gb - ga - 0.04) / 0.13);
            for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
              if (R() < 0.55) continue;
              const fx = gx0 + 0.02 + 0.13 * (i + 0.5), fy = ga + 0.02 + 0.13 * (j + 0.5);
              // (by the column: burgers, some with cheese; steaks; corn; sausages; peppers. The meat scorched by the bars)
              const nm = 'food.' + i + '.' + j, what = (i * 3 + Math.abs(s.colors.seed | 0)) % 5, L = (n, pr, c, k, z = zg) => lathe(n, 'food', [fx, fy, z], [0, 0, 1], pr, c, lin(k)), bars = (r) => { for (const e of [-0.026, 0, 0.026]) { const l = Math.sqrt(Math.max(0, r * r - e * e)) * 0.92; m.as(nm + '.bar', 'food', () => m.quad([fx + e - 0.004, fy - l, zg + 0.0174], [fx + e + 0.004, fy - l, zg + 0.0174], [fx + e + 0.004, fy + l, zg + 0.0174], [fx + e - 0.004, fy + l, zg + 0.0174], [0, 0, 1], lin(0x24140c)), { solid: false, sharp: true, joint: true }); } };
              if (what < 2) { L(nm, [[0, 0.05], [0.006, 0.055], [0.014, 0.05], [0.016, 0.044]], 14, [0x6a3a24, 0x7a4630, 0x54301e][(i + j) % 3]); if (j % 2) lathe(nm + '.cheese', 'food', [fx, fy, zg + 0.0156], [0, 0, 1], [[0, 0.05], [0.0036, 0.048]], 4, lin(0xf0b030)); else bars(0.044); }
              else if (what === 2) { T.prism(nm, 'food', [[-0.052, -0.02], [-0.03, -0.048], [0.02, -0.044], [0.05, -0.012], [0.044, 0.03], [0.01, 0.046], [-0.038, 0.036]].map(([a, b]) => [fx + a, fy + b]), zg, zg + 0.016, 0.003, lin(j % 2 ? 0x7a3a26 : 0x6a3020)); bars(0.036); }
              else if (what === 3) for (const e of [-0.022, 0.022]) lathe(nm, 'food', [fx + e, fy - 0.055, zg + 0.0138], [0, 1, 0], [[0, 0.008], [0.012, 0.0155], [0.095, 0.0155], [0.108, 0.008]], 9, lin(e < 0 ? 0xe8b830 : 0xd89a28));
              else for (const e of [-0.03, 0, 0.03]) lathe(nm, 'food', [fx + e, fy - 0.05, zg + 0.0102], [0, 1, 0], [[0, 0.005], [0.008, 0.0115], [0.09, 0.0115], [0.1, 0.005]], 8, lin([0x8a3a20, 0x9a4a28, 0x7a3018][Math.round((e + 0.03) / 0.03)]));
            }
          }
        } else box('grate', 'iron', gx0, gx1, ga, gb, zg - 0.022, zg, 0, kDark, SHARP);
        probes.push({ name: 'grate height', x: gx0 + sp / 2, y: ga + 0.01, range: [0.9, 1.0] });
        return { mount: 'floor', clearance: { front: 1.0, back: 0, side: 0.1 }, probes };
      }
      case 'pass': {
        // the pass in its window: the wall's mid-plane at y = 0 (the kitchen toward -y, the floor
        // toward +y), PASS_WALL thick. The shelf through the window on the sill, a gusset under each
        // overhang, a trim flange round the opening on each face, liners through the wall, the heat
        // lamp hung from the head, the ticket rail on the kitchen side
        const t = PASS_WALL, yk = -t / 2, yd = t / 2, fl = 0.012, tw = 0.05, st = 0.04, zs = 1.22, zh = H - tw, cx0 = x0 + tw, cx1 = x1 - tw;
        box('shelf', 'stainless', cx0, cx1, yf, yb, zs - st, zs, N(0.005, 0), kS);
        for (const [ya, yb2, q] of [[yk - fl, yk, 'k'], [yd, yd + fl, 'd']]) {
          box('trim.' + q + '.l', 'stainless', x0, cx0, ya, yb2, zs - st, H, N(0.003, 0), kS, WALL);
          box('trim.' + q + '.r', 'stainless', cx1, x1, ya, yb2, zs - st, H, N(0.003, 0), kS, WALL);
          box('trim.' + q + '.head', 'stainless', cx0, cx1, ya, yb2, zh, H, N(0.003, 0), kS, WALL);
        }
        box('liner.l', 'stainless', cx0 - 0.01, cx0, yk, yd, zs - st, zh + 0.01, N(0.002, 0), kSd);
        box('liner.r', 'stainless', cx1, cx1 + 0.01, yk, yd, zs - st, zh + 0.01, N(0.002, 0), kSd);
        box('liner.head', 'stainless', cx0, cx1, yk, yd, zh, zh + 0.01, N(0.002, 0), kSd);
        // the gussets under the shelf's overhangs, on the wall's two faces
        const gxs = W > 1.6 ? [cx0 + 0.1, 0, cx1 - 0.1] : [cx0 + 0.1, cx1 - 0.1];
        gxs.forEach((x, i) => {
          gusset('bracket.k.' + i, x, yk, yf + 0.03, zs - st, 0.15, { wall: true });
          gusset('bracket.d.' + i, x, yd, yb - 0.03, zs - st, 0.15, { wall: true });
        });
        // the heat lamp: a housing hung on two rods from the head, its element glowing under it
        const zl = zs + 0.41, lx0 = cx0 + 0.06, lx1 = cx1 - 0.06;
        box('lamp', 'stainless', lx0, lx1, -0.045, 0.045, zl, zl + 0.06, N(0.006, 0), kS);
        box('lamp.element', 'lamp', lx0 + 0.03, lx1 - 0.03, -0.022, 0.022, zl - 0.006, zl, 0, lin(0xff7a3a), SHARP);
        box('lamp.switch', 'plastic', lx1, lx1 + 0.025, -0.015, 0.015, zl + 0.015, zl + 0.045, N(0.003, 0), kDark);
        for (const [x, j] of [[lx0 + 0.1, 0], [lx1 - 0.1, 1]]) rod('lamp.hanger.' + j, 'chrome', [x, 0, zl + 0.06], [x, 0, zh], 0.006, kS, { n: N(8, 4) });
        // the ticket rail on the kitchen face of the head trim, tickets clipped in it
        const ry = yk - fl - 0.022;
        box('rail', 'aluminum', cx0 + 0.02, cx1 - 0.02, ry, yk - fl, zh + 0.004, H - 0.004, N(0.004, 0), lin(0xc4c8cc));
        const nt = 2 + Math.floor(R() * 5), tk = { as: { sharp: true, solid: false } };
        if (hi) box('rail.slot', 'iron', cx0 + 0.03, cx1 - 0.03, ry - 0.002, ry, zh + 0.018, zh + 0.03, 0, kDark, tk);
        // (every other ticket a hair further out and lower: neighbors that overlap never share a plane)
        if (hi) for (let i = 0; i < nt; i++) {
          const x = cx0 + 0.08 + ((cx1 - cx0 - 0.24) * (i + R() * 0.4)) / nt;
          box('rail.ticket.' + i, 'paper', x, x + 0.075, ry - 0.0035 - (i % 2) * 0.0008, ry - 0.0025 - (i % 2) * 0.0008, zh - 0.11 - R() * 0.04, zh + 0.03 - (i % 2) * 0.003, 0, lin(0xf4f0e4), tk);
          { const y = ry - 0.0035 - (i % 2) * 0.0008, z = zh - 0.012, ln = (a, b, e, f, k) => box('rail.print', 'paper', x + a, x + b, y - 0.0026, y + 0.0004, e, f, 0, lin(k), tk); F.words(m, 'rail.print', 'paper', String(11 + ((i * 17 + Math.round(W * 100)) % 80)), x + 0.0375, z - 0.008, 0.016, y - 0.0026, y + 0.0004, lin(0x2a2c30), { mid: 1 }); for (let q = 0; q < 5; q++) ln(0.007, 0.065 - ((q * 3 + i) % 4) * 0.009, z - 0.0295 - q * 0.0125, z - 0.0265 - q * 0.0125, q === 2 && i % 2 ? 0xb83028 : 0x6a6e78); }
        }
        // plates up under the lamp, sometimes
        if (hi) for (const px of [-W / 4, W / 4]) {
          if (R() < 0.4) continue;
          const py = (R() - 0.5) * Math.min(0.1, D - 0.3);
          lathe('plate.' + (px > 0 ? 1 : 0), 'china', [px, py, zs], [0, 0, 1], [[0, 0.07], [0.006, 0.08], [0.012, 0.12], [0.02, 0.13]], 24, kWhite);
          lathe('plate.' + (px > 0 ? 1 : 0) + '.food', 'food', [px, py, zs + 0.02], [0, 0, 1], [[0, 0.07], [0.03, 0.06], [0.05, 0.03]], 14, lin(pick(FOOD, R)));
        }
        probes.push({ name: 'shelf height', x: cx0 + 0.03, y: yf + 0.03, range: [1.2, 1.24] });
        // meta.window: the hole the room's wall needs (x from x0 to x1, z from z0 to z1, the wall t
        // thick with its mid-plane at y); clear: the opening the trim leaves
        return {
          wall: true, mount: 'wall', inWall: t, probes,
          window: { x0: +(cx0 - 0.01).toFixed(3), x1: +(cx1 + 0.01).toFixed(3), z0: +(zs - st).toFixed(3), z1: +(zh + 0.01).toFixed(3), y: 0, t, clear: [+cx0.toFixed(3), +cx1.toFixed(3), zs, +zh.toFixed(3)] },
          surfaces: [{ rect: [cx0 + 0.03, yf + 0.03, cx1 - 0.03, yb - 0.03], z: zs }],
          lights: [{ p: [0, 0, +(zl - 0.05).toFixed(3)], color: 0xff8a50, power: 1.2, range: 2.5, spot: { dir: [0, 0, -1], angle: 0.9 } }],
          clearance: { front: 0.9, back: 0.9, side: 0 },
        };
      }
      case 'dishtable': {
        // a dish table: u runs from its outer end (u = 0) to the machine end (u = W, open, no rim);
        // the machine is at +x for a soiled table in a left-to-right flow
        const soiled = s.side === 'soiled', sg = (soiled ? 1 : -1) * (s.flow === 'rtl' ? -1 : 1);
        const X = (u) => sg * (u - W / 2);
        const bu = (name, mat, u0, u1, y0, y1, z0, z1, r, k, o) => box(name, mat, Math.min(X(u0), X(u1)), Math.max(X(u0), X(u1)), y0, y1, z0, z1, r, k, o);
        const zt = 0.86, t = 0.04, ys = yb - 0.02, zsp = soiled ? zt + 0.2 : H;
        // a dish rack w x w at x, y (its near left corner) on z: slots through its sides, cups or plates in it
        const RK9 = [0x4a6a94, 0x7a828a, 0x8a4a3a, 0x4a7a5a], kR9 = lin(RK9[Math.floor(R() * 4)]), kW9 = lin(0xece9e0), kG9 = lin(0xd4e2e4), DEC = { solid: false, sharp: true, joint: true };
        const drack = (name, x, y, z, what, w = 0.48) => {
          T.openBox(name, 'plastic', x, x + w, y, y + w, z, z + 0.1, kR9, { t: 0.006, floorT: 0.008 });
          const xm = x + w / 2, ym = y + w / 2, pt = 0.11;
          if (hi) { const kS9 = kR9.map((v) => v * 0.28); m.as(name + '.slot', 'plastic', () => { for (let i = 0; i < 6; i++) for (const [e, f] of [[0.018, 0.042], [0.054, 0.078]]) { const a = 0.03 + (i * (w - 0.05)) / 6, b = a + 0.05, g = 0.0014; m.quad([x + a, y - g, z + e], [x + b, y - g, z + e], [x + b, y - g, z + f], [x + a, y - g, z + f], [0, -1, 0], kS9); for (const s9 of [-1, 1]) { const q = s9 < 0 ? x - g : x + w + g, p = s9 < 0 ? [b, a] : [a, b]; m.quad([q, y + p[0], z + e], [q, y + p[1], z + e], [q, y + p[1], z + f], [q, y + p[0], z + f], [s9, 0, 0], kS9); } } }, DEC); }
          if (!what) return;
          if (!hi) { box(name + '.ware', 'china', x + 0.012, x + w - 0.012, y + 0.012, y + w - 0.012, z + 0.0085, z + 0.118, 0, what === 'cups' ? kG9 : kW9); return; }
          if (what === 'cups') { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) lathe(name + '.cup', 'glass', [xm + (i - 1.5) * pt, ym + (j - 1.5) * pt, z + 0.0078], [0, 0, 1], [[0, 0.036], [0.1, 0.029], [0.11, 0.026]], 8, kG9, { as: { solid: false } }); }
          else for (let i = 0; i < 2; i++) for (let j = 0; j < 7; j++) lathe(name + '.plate', 'china', [xm + (i - 0.5) * 0.23, y + 0.05 + j * 0.06, z + 0.0078 + 0.0605], [0, 1, 0], [[0, 0.036], [0.01, 0.062]], 12, kW9, { as: { solid: false } });
        };
        // a stack of clean plates, each edge a line
        const stack = (name, x, y, z, r, n) => { if (!hi) { lathe(name, 'china', [x, y, z], [0, 0, 1], [[0, r * 0.66], [n * 0.011, r]], 8, kW9); return; } const p = [[0, r * 0.62]]; for (let i = 0; i < n; i++) p.push([i * 0.011 + 0.008, r], [i * 0.011 + 0.011, r * 0.95]); lathe(name, 'china', [x, y, z], [0, 0, 1], p, 14, kW9); };
        const xl = (u, w) => Math.min(X(u), X(u + w)); // (a thing w wide, from u on: its left edge)
        // the top (round the sink on a soiled table), the raised rim on the front and the outer end,
        // the splash with its top fold
        const ua = W - 0.7, ub = W - 0.2, by0 = yf + 0.1, by1 = ys - 0.08;
        if (soiled) {
          bu('top', 'stainless', 0, ua, yf, ys, zt - t, zt, N(0.003, 0), kS);
          bu('top.front', 'stainless', ua, ub, yf, by0, zt - t, zt, N(0.003, 0), kS);
          bu('top.back', 'stainless', ua, ub, by1, ys, zt - t, zt, N(0.003, 0), kS);
          bu('top.end', 'stainless', ub, W, yf, ys, zt - t, zt, N(0.003, 0), kS);
          T.openBox('bowl', 'stainless', Math.min(X(ua), X(ub)) + 0.0005, Math.max(X(ua), X(ub)) - 0.0005, by0 + 0.0005, by1 - 0.0005, zt - 0.24, zt - 0.002, kSd, { t: 0.004 });
          rod('bowl.drain', 'stainless', [X((ua + ub) / 2), (by0 + by1) / 2, zt - 0.238], [X((ua + ub) / 2), (by0 + by1) / 2, zt - 0.36], 0.02, kS, { n: N(10, 4) });
        } else bu('top', 'stainless', 0, W, yf, ys, zt - t, zt, N(0.003, 0), kS);
        bu('rim', 'stainless', 0, W, yf, yf + 0.03, zt, zt + 0.07, N(0.012, 0), kS);
        bu('rim.end', 'stainless', 0, 0.03, yf + 0.03, ys, zt, zt + 0.07, N(0.012, 0), kS);
        box('splash', 'stainless', x0, x1, ys, yb, zt - t, zsp, N(0.003, 0), kS, WALL);
        box('splash.top', 'stainless', x0 + 0.002, x1 - 0.002, yb - 0.05, ys - 0.0005, zsp - 0.02, zsp, N(0.003, 0), kS);
        const ins = 0.05;
        const pts = [];
        const nl = W > 1.9 ? 3 : 2;
        for (let i = 0; i < nl; i++) { const x = x0 + ins + ((W - 2 * ins) * i) / (nl - 1); pts.push([x, yf + ins], [x, ys - ins]); }
        legs(pts, zt - t + 0.004);
        box('shelf', 'stainless', x0 + ins - 0.019, x1 - ins + 0.019, yf + ins - 0.019, ys - ins + 0.019, 0.24, 0.26, N(0.003, 0), kSd);
        if (soiled) {
          // the pre-rinse: a mixing valve on the splash, the riser up to its wall bracket, the arm
          // forward, the spring hanging from it round the hose, the spray valve at its end
          const xc = X((ua + ub) / 2), yr = yb - 0.07, zv = zt + 0.12, ztop = H - 0.1, ya = yb - 0.25, zhd = ztop - 0.5;
          box('rinse.valve', 'chrome', xc - 0.1, xc + 0.1, yb - 0.09, ys, zv, zv + 0.06, N(0.008, 0), kS);
          for (const sx of [-1, 1]) knob('rinse.valve.handle.' + (sx > 0 ? 1 : 0), xc + sx * 0.065, yb - 0.09, zv + 0.03, kS, 0.018);
          rod('rinse', 'chrome', [xc, yr, zv + 0.06], [xc, yr, H - 0.03], 0.012, kS, { n: N(10, 4) });
          box('rinse.bracket', 'chrome', xc - 0.016, xc + 0.016, yr - 0.01, yb, H - 0.1, H - 0.06, N(0.004, 0), kS, WALL);
          rod('rinse.arm', 'chrome', [xc, yr, H - 0.04], [xc, ya, ztop], 0.01, kS, { n: N(10, 4) });
          lathe('rinse.collar', 'chrome', [xc, ya, ztop + 0.012], [0, 0, -1], [[0, 0.014], [0.012, 0.028], [0.04, 0.028]], N(14, 6), kS);
          rod('rinse.hose', 'rubber', [xc, ya, ztop - 0.02], [xc, ya, zhd + 0.1], 0.008, T.kRub, { n: N(8, 4) });
          if (hi) {
            const turns = 11, zs0 = ztop - 0.024, zs1 = zhd + 0.12, path = [];
            for (let i = 0; i <= turns * 10; i++) { const a = (i / 10) * Math.PI * 2; path.push([xc + Math.cos(a) * 0.022, ya + Math.sin(a) * 0.022, zs0 + ((zs1 - zs0) * i) / (turns * 10)]); }
            m.as('rinse.spring', 'chrome', () => K.sweepPath(m, path, K.circle(0.003, 6), kS, [0, 0, 1]), { joint: true });
          } else lathe('rinse.spring', 'chrome', [xc, ya, zhd + 0.12], [0, 0, 1], [[0, 0.025], [ztop - 0.024 - zhd - 0.12, 0.025]], 6, kS);
          lathe('rinse.head.collar', 'chrome', [xc, ya, zhd + 0.09], [0, 0, 1], [[0, 0.02], [0.04, 0.028]], N(14, 6), kS);
          lathe('rinse.head', 'chrome', [xc, ya, zhd], [0, 0, 1], [[0, 0.026], [0.03, 0.022], [0.07, 0.018], [0.0905, 0.018]], N(14, 6), kS);
          box('rinse.head.lever', 'chrome', xc - 0.012, xc + 0.012, ya - 0.05, ya - 0.016, zhd + 0.03, zhd + 0.08, N(0.004, 0), kS);
          // the rack shelf over the outer end, on two posts up from the top, with dish racks on it
          const ru0 = 0.05, ru1 = ua - 0.08, zr = zt + 0.52, rd = 0.53, nr = Math.max(1, Math.floor((ru1 - ru0) / 0.52));
          bu('rack.shelf', 'stainless', ru0, ru1, yb - rd, yb, zr - 0.03, zr, N(0.004, 0), kS);
          bu('rack.shelf.lip', 'stainless', ru0, ru1, yb - rd, yb - rd + 0.02, zr, zr + 0.03, N(0.003, 0), kS);
          for (const [u, j] of [[ru0 + 0.05, 0], [ru1 - 0.05, 1]]) rod('rack.post.' + j, 'stainless', [X(u), ys - 0.04, zt], [X(u), ys - 0.04, zr - 0.03], 0.016, kS, { n: N(10, 5) });
          for (let i = 0; i < nr; i++) {
            const u0 = ru0 + 0.01 + i * 0.52, ux = Math.min(X(u0), X(u0 + 0.5));
            drack('rack.' + i, ux + 0.01, yb - 0.49, zr, R() < 0.6 ? 'cups' : '');
          }
          // what came back from the room: a bus tub of cups and plates on the outer end, a scraped stack by
          // it, a gray bin for the silver; spare racks under
          const kT9 = lin(0x4a4e54), tw = 0.52, tx = xl(0.06, tw), ty = yf + 0.08;
          T.openBox('tub', 'plastic', tx, tx + tw, ty, ty + 0.38, zt, zt + 0.15, kT9, { t: 0.006, floorT: 0.008 });
          if (hi) {
            for (const [dx, dy, r, n] of [[0.12, 0.12, 0.085, 7], [0.14, 0.28, 0.07, 5]]) stack('tub.plates', tx + dx, ty + dy, zt + 0.0078, r, n);
            for (const [dx, dy, tl] of [[0.28, 0.09, 0], [0.29, 0.2, 0], [0.28, 0.31, 0], [0.38, 0.13, 0], [0.4, 0.26, 0]]) lathe('tub.cup', 'china', [tx + dx, ty + dy, zt + 0.0078], [0, 0, 1], [[0, 0.028], [0.09, 0.038], [0.0902, 0.033], [0.05, 0.03]], 10, lin(dy > 0.25 ? 0x8a4a3a : 0xe8e4d8));
            for (const [a, b] of [[0.03, 0.07], [0.3, 0.09]]) rod('tub.spoon', 'chrome', [tx + 0.44, ty + a, zt + 0.0118], [tx + tw - 0.0098, ty + b, zt + 0.146], 0.004, kS, { n: 5 });
          }
          if (ua > 0.06 + tw + 0.24) stack('scraped', X(0.06 + tw + 0.13), yf + 0.22, zt, 0.1, 8);
        } else {
          // out of the machine: a rack of clean cups at its end, stacks of plates cooling along the back
          const w9 = 0.48; if (W >= 0.6) drack('rack.out', xl(W - w9 - 0.02, w9), ys - w9 - 0.05, zt, 'cups');
          for (let u = W - w9 - 0.16, i = 0; u > 0.16 && i < 4; u -= 0.27, i++) { stack('plates.' + i, X(u), ys - 0.16, zt, 0.12, [11, 7, 9, 5][i]); if (i % 2 === 0) stack('plates.f' + i, X(u), yf + 0.17, zt, 0.08, [8, 6][i >> 1]); }
        }
        { // (spare racks on the undershelf, one on another)
          const n = Math.max(1, Math.floor((W - 0.3) / 0.62)); for (let i = 0; i < n; i++) { const xc = (i - (n - 1) / 2) * 0.62 + (nl > 2 && n % 2 ? 0.27 : 0), k9 = 1 + Math.floor(R() * 3); for (let q = 0; q < k9; q++) drack('spare.' + i + '.' + q, xc - 0.24, (yf + ys) / 2 - 0.24, 0.26 + q * 0.1005, ''); }
        }
        return { mount: 'floor', clearance: { front: 0.9, back: 0, side: 0 }, machine: { end: sg > 0 ? '+x' : '-x', x: sg * W / 2, z: zt }, probes };
      }
      default: {
        // the overshelf: wall standards (flat bars on the wall), a shelf on gussets at each per level,
        // an upturned lip at the back, stock on each shelf. z = 0 is its bottom edge; set it on the
        // wall over the kit (meta.atZ)
        const dbl = s.shelves === 'double', st = 0.035, tops = dbl ? [0.25, H] : [H], yw = yb - 0.012, nStd = W > 1.5 ? 3 : 2;
        const sx = Array.from({ length: nStd }, (_, i) => x0 + 0.08 + ((W - 0.16) * i) / (nStd - 1));
        sx.forEach((x, i) => box('standard.' + i, 'stainless', x - 0.02, x + 0.02, yw, yb, 0, H - 0.01, N(0.003, 0), kS, WALL));
        tops.forEach((zt, li) => {
          box('shelf.' + li, 'stainless', x0, x1, yf, yw, zt - st, zt, N(0.004, 0), kS);
          box('lip.' + li, 'stainless', x0, x1, yw - 0.02, yw, zt, zt + 0.04, N(0.003, 0), kS);
          // (an upper shelf's gussets short over a lower shelf's stock)
          const gh = dbl && li === 1 ? 0.1 : Math.min(0.2, zt - st - 0.001);
          if (hi) sx.forEach((x, i) => gusset('bracket.' + li + '.' + i, x, yw, yf + 0.04, zt - st, gh, { joint: true })); // (under the shelf: dropped at L1)
          const hMax = li === 0 && dbl ? tops[1] - st - 0.1 - zt - 0.012 : 0.3;
          stockShelf('stuff.' + li, x0 + 0.02, x1 - 0.02, yf + 0.012, yw - 0.022, zt, hMax);
        });
        return { wall: true, mount: 'wall', atZ: dbl ? 1.35 : 1.55, clearance: { front: 0, back: 0, side: 0 }, probes };
      }
    }
    // a shelf's stock from xa to xb, y from yF to yB, standing on z, at most hMax tall: stacks of
    // sheet pans and hotel pans, food boxes with colored lids, stacks of plates and bowls
    function stockShelf(name, xa, xb, yF, yB, z, hMax) {
      const dAv = yB - yF, kAl = lin(0xc4c8cc), LIDS = [0xc83a2a, 0x2a6ab0, 0x3a8a3a, 0xe8c83a, 0xf0f0ec];
      let x = xa + R() * 0.04, id = 0;
      while (id < 24) {
        const nm = name + '.' + id++, q = R();
        if (q < 0.12) { x += 0.06 + R() * 0.12; continue; }
        if (q < 0.34) {
          // sheet pans flat in a stack (half sheets if they fit, else quarter sheets)
          const big = dAv >= 0.335, w = big ? 0.46 : 0.33, d = big ? 0.33 : 0.23, n = 3 + Math.floor(R() * 5), ph = 0.022;
          if (x + w > xb || n * ph > hMax) continue;
          const y0 = yB - d;
          if (hi) { const a = w / 2, b = d / 2, rows = [[z, 0, 0], [z, a - 0.014, b - 0.014]]; for (let i = 0; i < n; i++) { const q = z + i * ph, e = i % 2 ? 0.0015 : 0; rows.push([q + 0.012, a - 0.007 - e, b - 0.007 - e], [q + 0.0165, a - 0.001 - e, b - 0.001 - e], [q + 0.0195, a - e, b - e], [q + 0.0218, a - 0.003 - e, b - 0.003 - e]); if (i + 1 < n) rows.push([q + 0.0222, a - 0.0095, b - 0.0095]); } const t = z + n * ph; rows.push([t - 0.003, a - 0.007, b - 0.007], [t - 0.019, a - 0.015, b - 0.015], [t - 0.0205, 0, 0]); MB.furnish.tub(m, nm, 'aluminum', x + a, yB - b, rows, 40, kAl, { e: 9 }); }
          else box(nm, 'aluminum', x, x + w, y0, yB, z, z + n * ph, 0, kAl);
          x += w + 0.03;
        } else if (q < 0.52) {
          // hotel pans nested: the stack under the top pan, open
          const w = 0.27, d = Math.min(0.32, dAv), k = 2 + Math.floor(R() * 4), sh = 0.018 * (k - 1), ph = 0.065;
          if (x + w > xb || sh + ph > hMax) continue;
          const y0 = yB - d;
          if (hi) { const a = w / 2, b = (yB - y0) / 2, rows = [[z, 0, 0], [z, a - 0.03, b - 0.03], [z + 0.004, a - 0.024, b - 0.024], [z + ph - 0.006, a - 0.016, b - 0.016]]; for (let i = 0; i < k; i++) { const q = z + ph - 0.005 + i * 0.018; rows.push([q, a - 0.002, b - 0.002], [q + 0.0012, a, b], [q + 0.004, a, b], [q + 0.005, a - 0.002, b - 0.002]); if (i + 1 < k) rows.push([q + 0.0055, a - 0.014, b - 0.014], [q + 0.0174, a - 0.0135, b - 0.0135]); } const t = z + sh + ph; rows.push([t, a - 0.016, b - 0.016], [t - 0.003, a - 0.0185, b - 0.0185], [t - ph + 0.008, a - 0.026, b - 0.026], [t - ph + 0.003, a - 0.032, b - 0.032], [t - ph + 0.003, 0, 0]); MB.furnish.tub(m, nm, 'stainless', x + a, yB - b, rows, 44, kS, { e: 7 }); x += w + 0.03; if (x > xb - 0.15) break; continue; }
          if (sh > 0) box(nm + '.stack', 'stainless', x + 0.008, x + w - 0.008, y0 + 0.008, yB - 0.008, z, z + sh, N(0.006, 0), kS);
          T.openBox(nm, 'stainless', x, x + w, y0, yB, z + sh, z + sh + ph, kS, { t: 0.004 });
          x += w + 0.03;
        } else if (q < 0.74) {
          // square food boxes with colored lids, one to three in a row
          const w = 0.2, d = Math.min(0.2, dAv), h = Math.min(hMax - 0.02, 0.16 + R() * 0.12), n = 1 + Math.floor(R() * 3);
          if (x + n * (w + 0.016) > xb || h < 0.1) continue;
          for (let i = 0; i < n; i++) {
            const a = x + i * (w + 0.016) + 0.004, y0 = yB - d + 0.004;
            box(nm + '.' + i, 'plastic', a, a + w - 0.008, y0, yB - 0.004, z, z + h, N(0.012, 0), lin(0xe4e8e6));
            box(nm + '.' + i + '.lid', 'plastic', a - 0.004, a + w - 0.004, y0 - 0.004, yB, z + h, z + h + 0.02, N(0.006, 0), lin(pick(LIDS, R)));
          }
          x += n * (w + 0.016) + 0.02;
        } else {
          // a stack of plates or of bowls
          const plates = R() < 0.6, r = Math.min(plates ? 0.13 : 0.09, dAv / 2 - 0.004), h0 = Math.min(hMax, plates ? 0.06 + R() * 0.12 : 0.1 + R() * 0.08), g = plates ? 0.009 : 0.021, n9 = Math.max(2, Math.floor((h0 - (plates ? 0.02 : 0.055)) / g)), h = (plates ? 0.014 : 0.05) + (n9 - 1) * g + 0.003; // (as tall as the whole plates or bowls in it, near and far)
          if (x + 2 * r > xb || h0 < 0.05) continue;
          const c = [x + r, yB - r, z];
          const prof = plates ? [[0, r * 0.6], [0.008, r * 0.66], [0.012, r * 0.97]] : [[0, r * 0.5], [0.03, r * 0.82], [0.05, r * 0.97]];
          if (hi) { // (each plate's rim over the last, each bowl sitting in the one under it; the top one open)
            const q = plates ? [[0, r * 0.56], [0.003, r * 0.58], [0.005, r * 0.6]] : [[0, r * 0.44], [0.005, r * 0.46], [0.006, r * 0.5], [0.022, r * 0.78], [0.042, r * 0.93]]; const up = plates ? 0.014 : 0.05; for (let i = 0; i < n9; i++) { const u = up + i * g; if (i || plates) q.push([u - g * 0.45, r * 0.9]); q.push([u, r * 0.99], [u + 0.0016, r], [u + 0.003, r * 0.985]); } const u = up + (n9 - 1) * g + 0.003; if (plates) q.push([u - 0.007, r * 0.7], [u - 0.0095, r * 0.6], [u - 0.0095, 0.004]); else q.push([u - 0.008, r * 0.9], [u - 0.028, r * 0.72], [u - 0.041, r * 0.42], [u - 0.044, 0.004]);
            lathe(nm, 'china', c, [0, 0, 1], q, 32, kWhite); x += 2 * r + 0.03; if (x > xb - 0.15) break; continue;
          }
          if (plates) for (let zz = 0.02; zz < h - 0.004; zz += 0.02) prof.push([zz - 0.004, r], [zz, r * 0.97]);
          prof.push([h - 0.004, r], [h, r * 0.9]);
          lathe(nm, 'china', c, [0, 0, 1], prof, N(24, 12), kWhite);
          x += 2 * r + 0.03;
        }
        if (x > xb - 0.15) break;
      }
    }
  }
})();
