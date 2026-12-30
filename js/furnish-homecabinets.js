// A home's kitchen cabinets (HOME_FURNITURE_LIST.md 4): `kitcab`, run by run: base (doors under a drawer), a drawer
// stack, the sink base (four sinks), the L-shaped corner, a pantry, wall cabinets (solid, glass doors, corner, over the
// fridge), open shelves, a rounded end shelf, an island, a block on legs and a rolling cart. One face, finish, top and
// pull for a whole kitchen. Counters 0.91 m high and 0.635 deep; wall cabinets hang from 1.37 to 2.13 m.
// F.counterTop and F.dishes are for the other kitchen files too. Loads after js/furnish-homeliving.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB, F = MB.furnish, K = MB.meshkit, { lin } = K, { pick, SHARP } = F;
  const AL = { grain: [1, 0, 0] }, UP = { grain: [0, 0, 1] }, FR = { grain: [0, 1, 0] };
  const CH = 0.91, TT = 0.038; // the counter's height and thickness
  F.KTOP = { quartz: ['marble', [0xf2f0ea, 0xe4e0d8]], granite: ['granite', [0x4a4440, 0x8a8278, 0x6a6258]], marble: ['marble', [0xf0eeea]], butcher: ['maple', [0xc8985c, 0xb98a52]], laminate: ['plastic', [0xe0d8c4, 0xc8b898, 0x9ab0a8, 0xd8d8d4]], tile: ['walltile.square', [0xf0ece0, 0xd8c8a8, 0x9cb8cc]] };
  F.KPAINT = [0xf2f0ea, 0xf2f0ea, 0xe8e0cc, 0x8a9a7e, 0x2a3550, 0x9a9c98, 0x5a7470];
  const PULL = [0xd8dadc, 0x2a2a2a, 0xc9a14a, 0xb8b2a6];
  // the counter over x a..b, y c..d, its top at z; hole: [x0, x1, y0, y1] cut for a sink
  F.counterTop = (e, top, k, a, b, c, d, z = CH, o = {}) => {
    const { N, box, loft, lift, rrect, mesh } = e, mt = F.KTOP[top][0], t = o.t || TT, r = N(0.004, 0), nm = o.name || 'top';
    const c1 = top === 'tile' ? c + 0.018 : c; if (top === 'tile') box(nm + '.edge', 'oak', a, b, c, c + 0.0195, z - t - 0.004, z + 0.001, N(0.004, 0), lin(0xb98a52), AL);
    if (!o.hole) box(nm, mt, a, b, c1, d, z - t, z, top === 'laminate' ? N(0.009, 0) : r, k, AL);
    else { const q = { nc: N(3, 1), sx: N(6, 1), sy: N(4, 1) }, R = (h, g, zz) => lift(h ? rrect(o.hole[0] + g, o.hole[1] - g, o.hole[2] + g, o.hole[3] - g, 0.045, q) : rrect(a + g, b - g, c1 + g, d - g, 0.004, q), zz); K.wood(mesh, [1, 0, 0], () => loft(nm, mt, [R(0, 0, z - t), R(0, 0, z - r), R(0, r, z), R(1, 0, z), R(1, 0, z - t)], k, { loop: true, crease: [0, 1, 2, 3, 4] })); }
    if (top === 'laminate' && !o.nosplash) box(nm + '.splash', mt, a + 0.0005, b - 0.0005, d - 0.02, d - 0.0005, z - 0.002, z + 0.1, N(0.005, 0), k, AL);
  };
  // dishes on a shelf: plates and bowls stacked, glasses, mugs. bay { a, b, z, room }, its back at yb, dep deep
  F.dishes = (e, nm, bay, yb, dep, rnd, kD) => {
    const { hi, box, lathe } = e, { a, b, z, room } = bay, y = yb - dep / 2; if (room < 0.1) return;
    if (!hi) { box(nm, 'china', a + 0.02, b - 0.03, y - dep * 0.3, y + dep * 0.3, z, z + Math.min(0.105, room - 0.02), 0, lin(kD)); return; }
    let x = a + 0.012, i = 0; const R = Math.min(0.115, dep / 2 - 0.012), k = lin(kD);
    while (x < b - 0.08 && i < 9) {
      const t = Math.floor(rnd() * 4), q = `${nm}.${i++}`, left = b - x - 0.01;
      if (t === 0 && left > 2 * R) { const n = 4 + Math.floor(rnd() * 4), p = []; for (let j = 0; j < n; j++) p.push([j * 0.011 + 0.0005, R * 0.62], [j * 0.011 + 0.0095, R]); lathe(q, 'china', [x + R, y, z], [0, 0, 1], p, 24, k); x += 2 * R + 0.014; }
      else if (t === 1 && left > 0.15) { const n = 2 + Math.floor(rnd() * 3), p = [[0, 0.034]]; for (let j = 0; j < n; j++) p.push([j * 0.024 + 0.012, 0.052], [j * 0.024 + 0.034 - (j < n - 1 ? 0.011 : 0), 0.071]); if (room > n * 0.024 + 0.03) lathe(q, 'china', [x + 0.073, y, z], [0, 0, 1], p, 22, k); x += 0.156; }
      else if (t === 2) { for (let j = 0; j < 2; j++) for (let l = 0; l < 2 && x + 0.036 + l * 0.078 < b - 0.04; l++) lathe(`${q}.${j}${l}`, 'glass', [x + 0.037 + l * 0.078, y - 0.04 + j * 0.08, z], [0, 0, 1], [[0, 0.028], [0.004, 0.0285], [Math.min(0.12, room - 0.03), 0.035]], 14, lin(0xe4ecee), { as: { solid: false } }); x += 0.164; }
      else { const kk = lin(pick([kD, 0x3a5a6a, 0xc87a4a, 0x8a9a8c], rnd)); lathe(q, 'china', [x + 0.043, y, z], [0, 0, 1], [[0, 0.036], [0.004, 0.04], [0.09, 0.04]], 18, kk); box(q + '.ear', 'china', x + 0.039, x + 0.047, y - 0.072, y - 0.037, z + 0.022, z + 0.074, 0.003, kk); x += 0.096; }
    }
  };
  // a sink's bowl let into a counter at z: x a..b, y c..d; deep, its rim lying on the counter
  const bowl = (e, nm, a, b, c, d, z, deep, mat, k, o = {}) => {
    const { N, loft, lift, rrect, lathe, hi } = e, q = { nc: N(4, 1), sx: N(3, 1), sy: N(3, 1) }, rim = o.rim == null ? 0.013 : o.rim, zb = z - deep, R = (g, zz, r = 0.055) => lift(rrect(a - g, b + g, c - g, d + g, r + g, q), zz);
    loft(nm, mat, [R(-0.035, zb), R(-0.006, zb + 0.03), R(-0.0005, z - 0.03), R(0, z + 0.001), R(rim, z + 0.001), R(rim, z + 0.0045), R(-0.003, z + 0.0045), R(-0.006, z - 0.012), R(-0.012, zb + 0.045), R(-0.042, zb + 0.006)], k, { crease: [3, 4, 5], lo: [0, 3, 4, 5, 6, 9] });
    if (hi) lathe(nm + '.drain', 'chrome', [(a + b) / 2, (c + d) / 2 + (o.dy || 0), zb + 0.0045], [0, 0, 1], [[0, 0.043], [0.004, 0.043], [0.0045, 0.034]], 20, lin(0xb8bcc0));
  };

  const KC = {
    base: { w: [0.38, 0.92], d: [0.635, 0.635], h: [CH, CH] }, drawers: { w: [0.38, 0.62], d: [0.635, 0.635], h: [CH, CH] }, sink: { w: [0.76, 0.92], d: [0.635, 0.635], h: [CH, CH] }, corner: { w: [0.92, 0.92], d: [0.92, 0.92], h: [CH, CH] }, end: { w: [0.28, 0.34], d: [0.635, 0.635], h: [CH, CH] },
    pantry: { w: [0.45, 0.78], d: [0.6, 0.6], h: [2.13, 2.13] }, upper: { w: [0.38, 0.92], d: [0.33, 0.33], h: [2.13, 2.13] }, uppercorner: { w: [0.62, 0.62], d: [0.62, 0.62], h: [2.13, 2.13] }, overfridge: { w: [0.62, 0.95], d: [0.6, 0.6], h: [2.13, 2.13] }, shelves: { w: [0.6, 1.1], d: [0.25, 0.28], h: [2.08, 2.16] },
    island: { w: [1.2, 1.8], d: [0.94, 1.02], h: [CH, CH] }, block: { w: [0.75, 1.1], d: [0.55, 0.65], h: [0.88, 0.92] }, cart: { w: [0.66, 0.85], d: [0.42, 0.48], h: [0.88, 0.92] },
  };
  const WALLK = ['upper', 'uppercorner', 'overfridge', 'shelves'], TOPPED = ['base', 'drawers', 'sink', 'corner', 'end', 'island'], FACED = ['base', 'drawers', 'sink', 'corner', 'pantry', 'upper', 'uppercorner', 'overfridge', 'island'];
  const only = (s, slot, kinds, rest) => s[slot] !== undefined && s.kind !== undefined && !kinds.includes(s.kind) && s[slot] !== rest;
  F.family({
    spare: true, id: 'kitcab', name: 'Home kitchen cabinets', kind: 'equipment',
    budget: { l0: 16000, l1: 900 },
    slots: { kind: Object.keys(KC), face: ['shaker', 'lip', 'flat', 'bead', 'arch'], finish: ['painted', 'wood'], top: Object.keys(F.KTOP), pull: ['bar', 'knob', 'cup', 'bail', 'wood'], sink: ['single', 'double', 'apron', 'drainboard'], doors: ['solid', 'glass'] },
    dims: { w: (s) => KC[s.kind].w, d: (s) => (s.kind === 'corner' || s.kind === 'uppercorner' ? [s.w, s.w] : KC[s.kind].d), h: (s) => KC[s.kind].h },
    rules(s) {
      const out = [];
      if (only(s, 'face', FACED, 'shaker')) out.push('it has no doors (shaker as a placeholder)'); if (only(s, 'pull', FACED, 'bar')) out.push('it has nothing to pull (bar as a placeholder)'); if (only(s, 'top', TOPPED, 'quartz')) out.push('it has no counter to choose (quartz as a placeholder)');
      if (only(s, 'sink', ['sink'], 'single')) out.push('only a sink base has a sink (single as a placeholder)'); if (only(s, 'doors', ['upper'], 'solid')) out.push('only wall cabinets have glass doors (solid as a placeholder)');
      if (s.face === 'arch' && s.finish === 'painted') out.push('arched panels are oak'); if (s.face === 'bead' && s.finish === 'wood') out.push('beadboard is painted'); if (s.sink === 'drainboard' && s.top !== undefined && s.top !== 'quartz') out.push('a drainboard sink is its own counter (quartz as a placeholder)');
      return out;
    },
    bad: [{ kind: 'shelves', face: 'arch' }, { kind: 'base', sink: 'apron' }, { face: 'arch', finish: 'painted' }],
    styles: {
      colonial: { face: ['lip', 'shaker'], pull: ['knob', 'bail'], top: ['marble', 'granite', 'butcher', 'quartz'], sink: ['double', 'drainboard', 'single'] }, farmhouse: { face: ['shaker', 'bead'], pull: ['cup', 'knob'], top: ['butcher', 'quartz', 'marble', 'tile'], sink: ['apron', 'drainboard', 'single'] },
      midcentury: { face: ['flat'], finish: ['wood', 'painted'], pull: ['wood', 'bar'], top: ['laminate', 'tile', 'quartz'], sink: ['single', 'double'], doors: ['solid'] }, modern: { face: ['flat', 'shaker'], pull: ['bar'], top: ['quartz', 'granite', 'marble'], sink: ['single', 'apron'], doors: ['solid'] },
      dated: { face: ['arch', 'lip'], finish: ['wood'], pull: ['bail', 'knob'], top: ['laminate', 'tile', 'quartz'], sink: ['double', 'single'], doors: ['solid'] },
    },
    palette: (s, r) => ({ wood: s.finish === 'painted' ? pick(F.KPAINT, r) : s.face === 'arch' ? pick([0xb57d3e, 0xa8703c], r) : F.homeWood(s, r), top: pick(F.KTOP[s.top][1], r), pull: pick(PULL, r), dish: pick([0xf4f2ec, 0xe8e0d0, 0x9ab0b8, 0xd8c8b0], r), seed: Math.floor(r() * 1e9) }),
    details: (s) => ({ base: ['case', 'kick', 'top', 'door', 'drawer'], drawers: ['case', 'kick', 'top', 'drawer'], sink: ['case', 'kick', 'bowl', 'faucet', 'door'], corner: ['case', 'kick', 'top', 'door'], end: ['shelf', 'top', 'back'], pantry: ['case', 'door'], upper: ['case', 'door'], uppercorner: ['case', 'door'], overfridge: ['case', 'door'], shelves: ['shelf', 'bracket', 'dish'], island: ['case', 'top', 'door', 'drawer'], block: ['top', 'leg', 'shelf'], cart: ['top', 'leg', 'shelf', 'wheel', 'bar'] })[s.kind],
    build(s, lod, m) {
      const e = Object.assign(F.homeSet(s, lod, m), { mesh: m }), { hi, T, kW, wm, W, D, H, x0, x1, yf, yb, N, box, rod, lathe, prism, loft, lift, rrect, rnd } = e, kT = lin(s.colors.top), kP = lin(s.colors.pull), kD = kW.map((v) => v * 0.5), kI = s.finish === 'wood' ? kW : lin(0xe8e4da), S = { as: { sharp: true } };
      const pull = s.pull, tools = (turn) => T.caseTools({ mat: wm, k: kW, face: s.face, pull, kP, turn }), C = tools(false), wall = WALLK.includes(s.kind), mw = wall ? { as: { wall: true } } : {};
      const yc = yf + 0.035, zk = 0.1, zt = CH - TT, g = 0.0015, a = x0, b = x1;
      const meta = { probes: [{ name: 'height', size: 'h', value: H, range: KC[s.kind].h }], mount: wall ? 'wall' : 'floor', clearance: { front: wall ? 0 : 0.9, back: 0, side: 0 } }; if (wall) meta.wall = true;
      if (TOPPED.includes(s.kind) && s.kind !== 'sink') meta.surfaces = [{ z: H, rect: [x0 + 0.04, yf + 0.08, x1 - 0.04, yb - 0.05] }];
      const kick = () => box('kick', wm, a + 0.001, b - 0.001, yc + 0.06, yb - 0.004, 0, zk + 0.003, 0, kD, S), body = () => box('case', wm, a, b, yc, yb - 0.002, zk, zt + 0.001, N(0.002, 0), kW, UP), counter = (o) => F.counterTop(e, s.top, kT, a, b, yf, yb, CH, o);
      const pair = (nm, p, q, c, d, y, hz, o = {}) => { if (!hi) box('pull', 'chrome', q - 0.045, q - 0.025, y - 0.04, y - 0.018, hz - 0.03, hz + 0.03, 0, kP); if (q - p > 0.5) { C.front(nm + '.0', p, (p + q) / 2 - g, c, d, y, { hx: q, hz, ...o }); C.front(nm + '.1', (p + q) / 2 + g, q, c, d, y, { hx: p, hz, ...o }); } else C.front(nm + '.0', p, q, c, d, y, { hx: q, hz, ...o }); };
      // (for wall cabinets: q along the wall from a to b with its face at y; the end's frame on x or y)
      const framedEnd = (ax, at, sg, p, q, c, d) => { if (!hi || s.face === 'flat') return; const o = [Math.min(at - sg * 0.001, at + sg * 0.0035), Math.max(at - sg * 0.001, at + sg * 0.0035)], r = 0.048, kl = kW.map((v) => Math.min(1, v * 1.05)); for (const [u, v, f, h] of [[p, p + r, c, d], [q - r, q, c, d], [p + r - 0.0005, q - r + 0.0005, c, c + r], [p + r - 0.0005, q - r + 0.0005, d - r, d]]) box('case.end', wm, ...(ax ? [u, v, ...o] : [...o, u, v]), f, h, 0, kl, { grain: h - f > 0.1 ? [0, 0, 1] : ax ? [1, 0, 0] : [0, 1, 0], as: { sharp: true, joint: true } }); };
      const puck = (x, y, z) => { if (hi) { lathe('case.light', 'chrome', [x, y, z + 0.001], [0, 0, -1], [[0, 0.034], [0.008, 0.032]], 18, lin(0xc8ccd0)); lathe('case.light', 'lamp', [x, y, z - 0.0065], [0, 0, -1], [[0, 0.026], [0.0035, 0.025]], 16, lin(0xfff2d8)); } };
      switch (s.kind) {
        case 'base': { kick(); body(); counter(); const zd = zt - 0.165; if (W > 0.62) C.drawers('drawer', a + g, b - g, zd, zt - 0.008, yc, [[2, 1]]); else C.drawers('drawer', a + g, b - g, zd, zt - 0.008, yc, [[1, 1]]); pair('door', a + g, b - g, zk + 0.005, zd - 0.004, yc, zd - 0.12); break; }
        case 'drawers': { kick(); body(); counter(); C.drawers('drawer', a + g, b - g, zk + 0.005, zt - 0.008, yc, pick([[[1, 0.55], [1, 1], [1, 1]], [[1, 1], [1, 1], [1, 1], [1, 1]]], rnd)); break; }
        case 'sink': {
          const kS = lin(0xc8ccce), kC = lin(0xf6f5f0), big = s.sink === 'apron' || s.sink === 'drainboard', zd = s.sink === 'apron' ? CH - 0.27 : s.sink === 'drainboard' ? CH - 0.17 : zt; kick(); e.openCase('case', a, b, zk, zt + (s.sink === 'drainboard' ? -0.012 : 0.0178), yc, yb - 0.002, { top: false, t: 0.018 });
          if (s.sink === 'apron') {
            const p = a + 0.06, q = b - 0.06, yB = yb - 0.13; for (const [i, u, v] of [[0, a, p + 0.0005], [1, q - 0.0005, b]]) box('top.' + i, F.KTOP[s.top][0], u, v, yf, yb, zt, CH, N(0.004, 0), kT, AL); box('top.2', F.KTOP[s.top][0], p, q, yB - 0.0005, yb - 0.0005, zt + 0.0005, CH - 0.0005, 0, kT, { ...AL, ...S }); if (s.top === 'laminate') box('top.splash', 'plastic', a + 0.001, b - 0.001, yb - 0.02, yb - 0.001, CH - 0.002, CH + 0.1, N(0.005, 0), kT, AL);
            const R = (u, zz, r) => lift(rrect(p + 0.0005 + u, q - 0.0005 - u, yf - 0.012 + u, yB - 0.0005 - u, r, { nc: N(4, 1), sx: N(3, 1), sy: N(3, 1) }), zz); loft('bowl', 'china', [R(0.006, CH - 0.255, 0.012), R(0, CH - 0.248, 0.018), R(0, CH - 0.006, 0.018), R(0.006, CH + 0.002, 0.018), R(0.02, CH + 0.002, 0.03), R(0.026, CH - 0.006, 0.035), R(0.036, CH - 0.19, 0.05), R(0.07, CH - 0.222, 0.05)], kC, { crease: [], lo: [0, 2, 4, 7] }); if (hi) lathe('bowl.drain', 'chrome', [0, (yf + yB) / 2, CH - 0.2235], [0, 0, 1], [[0, 0.043], [0.004, 0.043], [0.0045, 0.034]], 20, lin(0xb8bcc0));
            T.faucet('faucet', 'goose', 0, yb - 0.07, CH - 0.001, 0.2, kP[0] < 0.1 ? 'powder' : 'chrome', kP);
          } else if (s.sink === 'drainboard') {
            // cast iron in one piece: a bowl and a ribbed drainboard, a deep front and a back for the taps
            const bx = rnd() < 0.5 ? 1 : -1, bw = W * 0.5, p = bx > 0 ? b - bw - 0.05 : a + 0.05, q = p + bw, r2 = { nc: N(4, 1), sx: N(5, 1), sy: N(4, 1) }, O = (u, zz) => lift(rrect(a + u, b - u, yf + u, yb - 0.03 - u * 0.0, 0.03, r2), zz), I = (u, zz) => lift(rrect(p + u, q - u, yf + 0.06 + u, yb - 0.14 - u, 0.05, r2), zz);
            loft('bowl', 'china', [O(0.02, CH - 0.15), O(0.004, CH - 0.145), O(0, CH - 0.01), O(0.008, CH), I(0, CH), I(0.008, CH - 0.012), I(0.018, CH - 0.115), I(0.05, CH - 0.136)], kC, { crease: [], lo: [0, 2, 4, 7] }); box('bowl.back', 'china', a + 0.001, b - 0.001, yb - 0.031, yb, CH - 0.14, CH + 0.2, N(0.009, 0), kC);
            if (hi) { const u0 = bx > 0 ? a + 0.05 : q + 0.05, u1 = bx > 0 ? p - 0.05 : b - 0.05; for (let x = u0; x < u1; x += 0.034) box('bowl.rib', 'china', x, x + 0.012, yf + 0.07, yb - 0.1, CH - 0.002, CH + 0.0045, 0.002, kC); lathe('bowl.drain', 'chrome', [(p + q) / 2, (yf + yb) / 2 - 0.04, CH - 0.1375], [0, 0, 1], [[0, 0.04], [0.004, 0.04], [0.0045, 0.03]], 20, lin(0xb8bcc0)); }
            const fx = (p + q) / 2, mk = kP[0] < 0.1 ? lin(0xd8dadc) : kP, mm = 'chrome'; for (const d of [-0.1, 0.1]) { rod('faucet.pipe.' + (d > 0 ? 1 : 0), mm, [fx + d, yb - 0.029, CH + 0.1], [fx + d, yb - 0.075, CH + 0.1], 0.011, mk, { n: N(12, 4) }); if (hi) for (const v of [0, 1]) rod(`faucet.handle.${d > 0 ? 1 : 0}.${v}`, mm, v ? [fx + d, yb - 0.076, CH + 0.075] : [fx + d - 0.025, yb - 0.076, CH + 0.1], v ? [fx + d, yb - 0.076, CH + 0.125] : [fx + d + 0.025, yb - 0.076, CH + 0.1], 0.006, mk, { n: 8 }); }
            rod('faucet.bar', mm, [fx - 0.1, yb - 0.062, CH + 0.1], [fx + 0.1, yb - 0.062, CH + 0.1], 0.01, mk, { n: N(12, 4) }); m.as('faucet', mm, () => K.sweepPath(m, [[fx, yb - 0.062, CH + 0.1], [fx, yb - 0.11, CH + 0.125], [fx, yb - 0.17, CH + 0.125], [fx, yb - 0.215, CH + 0.1], [fx, yb - 0.22, CH + 0.075]], K.circle(0.0105, N(12, 5)), mk, [1, 0, 0]), { joint: true });
          } else {
            const p = a + 0.07, q = b - 0.07, c = yf + 0.085, d = yb - 0.13, dbl = s.sink === 'double'; counter({ hole: [p - 0.004, q + 0.004, c - 0.004, d + 0.004] }); if (dbl) { const mid = p + (q - p) * 0.5; bowl(e, 'bowl.0', p, mid - 0.0135, c, d, CH, 0.19, 'stainless', kS); bowl(e, 'bowl.1', mid + 0.0135, q, c, d, CH, 0.19, 'stainless', kS); } else bowl(e, 'bowl', p, q, c, d, CH, 0.21, 'stainless', kS);
            T.faucet('faucet', s.face === 'flat' || s.face === 'shaker' ? 'goose' : 'cross', 0, yb - 0.065, CH - 0.001, 0.2, kP[0] < 0.1 ? 'powder' : 'chrome', kP);
          }
          if (!big && hi) box('apron', wm, a + g, b - g, yc - 0.019, yc + 0.001, zt - 0.15, zt - 0.008, 0.002, kW, AL); else if (!big) box('apron', wm, a + g, b - g, yc - 0.019, yc + 0.001, zt - 0.15, zt - 0.008, 0, kW, AL); const z1 = big ? zd - 0.004 : zt - 0.154; pair('door', a + g, b - g, zk + 0.005, z1, yc, z1 - 0.12); break;
        }
        case 'corner': case 'uppercorner': {
          // an L across the corner at (x1, yb): one door faces the room each way
          const up = s.kind === 'uppercorner', d = up ? 0.31 : 0.6, z0 = up ? 1.37 : zk, z1 = up ? H : zt + 0.001, L = (q, o = 0) => { const xa = x1 - q, ya = yb - q; return [[x0 + o, ya], [xa, ya], [xa, yf + o], [x1 - o * 0, yf + o], [x1, yb], [x0 + o, yb]]; }, xa = x1 - d, ya = yb - d;
          box('case', wm, x0, x1, ya, yb - (up ? 0 : 0.002), z0, z1, N(0.002, 0), kW, { ...UP, ...mw }); box('case.wing', wm, xa, x1 - 0.0002, yf, ya + 0.003, z0 + 0.0002, z1 - 0.0002, N(0.002, 0), kW, UP); if (!up) { box('kick', wm, x0 + 0.001, x1 - 0.06, ya + 0.06, yb - 0.06, 0, zk + 0.003, 0, kD, S); box('kick.wing', wm, xa + 0.06, x1 - 0.061, yf + 0.001, ya + 0.0603, 0, zk + 0.003, 0, kD, S); prism('top', F.KTOP[s.top][0], L(0.635), zt, CH, N(0.004, 0), kT, {}); if (s.top === 'laminate') { box('top.splash.0', 'plastic', x0 + 0.001, x1 - 0.0205, yb - 0.02, yb - 0.001, CH - 0.002, CH + 0.1, N(0.005, 0), kT, AL); box('top.splash.1', 'plastic', x1 - 0.02, x1 - 0.001, yf + 0.001, yb - 0.0015, CH - 0.002, CH + 0.1, N(0.005, 0), kT, AL); } }
          const hz = up ? z0 + 0.1 : z1 - 0.14; const zf = zt - 0.165, zu = up || !hi ? z1 - 0.008 : zf - 0.004, Cw = tools(true); C.front('door.0', x0 + g, xa - 0.0275, z0 + (up ? g : 0.005), zu, ya, { hx: x0, hz: up || !hi ? hz : zf - 0.12 }); Cw.front('door.1', -(ya - 0.0275), -(yf + g), z0 + (up ? g : 0.005), zu, xa, { hx: x1, hz, nopull: true });
          // (a counter's: a drawer front each way in line with the drawers beside it, a post in the angle, the two doors hinged as one)
          if (!up && hi) { C.front('drawer.0', x0 + g, xa - 0.0275, zf, zt - 0.008, ya, { drawer: true, hx: x0, hz: zt - 0.09, nopull: true }); Cw.front('drawer.1', -(ya - 0.0275), -(yf + g), zf, zt - 0.008, xa, { drawer: true, hx: x1, hz: zt - 0.09, nopull: true }); box('case.post', wm, xa - 0.0235, xa + 0.0005, ya - 0.0235, ya + 0.0005, zf + 0.001, zt - 0.009, 0.002, kW, UP); for (const z of [zk + 0.1, (zk + zf) / 2, zf - 0.09]) { rod('case.hinge', 'chrome', [xa - 0.0075, ya - 0.0085, z - 0.024], [xa - 0.0075, ya - 0.0085, z + 0.024], 0.0052, kP, { n: 8 }); rod('case.hinge', 'chrome', [xa - 0.0075, ya - 0.0085, z], [xa - 0.0145, ya + 0.0025, z], 0.004, kP, { n: 6 }); } }
          if (up && hi) { const zr = z0 - 0.017; box('case.rail', wm, x0 + 0.002, xa + 0.014, ya + 0.002, ya + 0.014, zr, z0 + 0.0005, 0.003, kW, AL); box('case.rail', wm, xa + 0.002, xa + 0.014, yf + 0.002, ya + 0.0025, zr, z0 + 0.0005, 0.003, kW, FR); framedEnd(false, x0, -1, ya + 0.004, yb - 0.006, z0 + 0.004, z1 - 0.004); framedEnd(true, yf, -1, xa + 0.004, x1 - 0.006, z0 + 0.004, z1 - 0.004); puck(x0 + 0.17, (ya + yb) / 2, z0); puck((xa + x1) / 2, yf + 0.17, z0); puck((xa + x1) / 2, (ya + yb) / 2, z0); for (const z of [z0 + 0.09, z1 - 0.1]) { rod('case.hinge', 'chrome', [xa - 0.0075, ya - 0.0085, z - 0.024], [xa - 0.0075, ya - 0.0085, z + 0.024], 0.0052, kP, { n: 8 }); rod('case.hinge', 'chrome', [xa - 0.0075, ya - 0.0085, z], [xa - 0.0145, ya + 0.0025, z], 0.004, kP, { n: 6 }); } } meta.corner = true; if (!up) meta.surfaces = [{ z: H, rect: [x1 - 0.5, yb - 0.5, x1 - 0.06, yb - 0.06] }]; break;
        }
        case 'end': {
          // open shelves, rounded where the run ends (toward -x)
          const Q = (r, y) => { const n = N(9, 3), c = [x1 - 0.002, yb - 0.02], p = [[x1 - 0.002, yb - 0.02]]; void c; for (let i = 0; i <= n; i++) { const t = Math.PI + (i / n) * (Math.PI / 2); p.push([x1 - 0.002 + Math.cos(t) * (W - 0.004 - r), yb - 0.02 + Math.sin(t) * (y - r)]); } return p; };
          box('back', wm, x0 + 0.002, x1 - 0.0205, yb - 0.021, yb - 0.002, 0.004, zt + 0.001, N(0.002, 0), kW, UP); box('back.side', wm, x1 - 0.02, x1, yc, yb - 0.0025, 0.004, zt + 0.001, N(0.002, 0), kW, UP); [0.1, 0.36, 0.62].forEach((z, i) => { prism('shelf.' + i, wm, Q(0.025, D - 0.04), z - 0.02, z, N(0.003, 0), kW); if (i || !hi) F.dishes(e, 'dish.' + i, { a: x0 + 0.1, b: x1 - 0.03, z, room: 0.23 }, yb - 0.03, 0.24, rnd, s.colors.dish); }); box('kick', wm, x0 + 0.06, x1 - 0.002, yb - 0.4, yb - 0.0215, 0, 0.083, 0, kD, S);
          { const n = N(9, 3), p = [[x1, yb], [x0, yb], [x0, yb - 0.2]]; for (let i = 1; i <= n; i++) { const t = Math.PI + (i / n) * (Math.PI / 2); p.push([x1 - 0.06 + Math.cos(t) * (W - 0.06), yb - 0.2 + Math.sin(t) * (D - 0.2)]); } p.push([x1, yf]); prism('top', F.KTOP[s.top][0], p, zt, CH, N(0.004, 0), kT, {}); } meta.surfaces[0].rect = [x0 + 0.06, yb - 0.25, x1 - 0.04, yb - 0.06]; break;
        }
        case 'pantry': { const y = yf + 0.026; box('case', wm, a, b, y, yb - 0.002, zk, H, N(0.002, 0), kW, UP); box('kick', wm, a + 0.001, b - 0.001, y + 0.05, yb - 0.004, 0, zk + 0.003, 0, kD, S); pair('door.low', a + g, b - g, zk + 0.005, 1.36, y, 1.1); pair('door.up', a + g, b - g, 1.364, H - 0.004, y, 1.5); break; }
        case 'upper': case 'overfridge': {
          const z0 = s.kind === 'upper' ? 1.37 : 1.83, y = yf + 0.026, glass = s.doors === 'glass'; if (glass) { const zs = [z0 + 0.27, z0 + 0.52]; box('case.cleat', wm, a + 0.02, b - 0.02, yb - 0.004, yb, z0 + 0.03, H - 0.03, 0, kI, { as: { sharp: true, wall: true } }); e.openCase('case', a, b, z0, H, y, yb, { zs, ov: 0, t: 0.018 }).forEach((o, i) => F.dishes(e, 'dish.' + i, o, yb - 0.016, 0.26, rnd, s.colors.dish)); } else box('case', wm, a, b, y, yb, z0, H, N(0.002, 0), kW, { ...UP, ...mw }); pair('door', a + g, b - g, z0 + g, H - 0.004, y, z0 + 0.1, { glass }); if (hi) { framedEnd(false, a, -1, y + 0.004, yb - 0.006, z0 + 0.004, H - 0.004); framedEnd(false, b, 1, y + 0.004, yb - 0.006, z0 + 0.004, H - 0.004); if (s.kind === 'upper') { box('case.rail', wm, a + 0.002, b - 0.002, y + 0.002, y + 0.014, z0 - 0.017, z0 + 0.0005, 0.003, kW, AL); for (const x of b - a > 0.6 ? [a + (b - a) * 0.27, b - (b - a) * 0.27] : [(a + b) / 2]) puck(x, (y + yb) / 2, z0); } } break;
        }
        case 'shelves': { const th = 0.035; [1.45, 1.8].forEach((z, i) => { box('shelf.' + i, 'oak', a, b, yf, yb, z - th, z, N(0.004, 0), s.finish === 'wood' ? kW : lin(0xb98a52), { ...AL, as: { wall: true } }); for (const u of [-1, 1]) { const x = u * (W / 2 - 0.12); box(`bracket.${i}.${u + 1}`, 'powder', x - 0.012, x + 0.012, yb - 0.006, yb, z - th - 0.13, z - th + 0.001, 0, lin(0x2a2a2c), { as: { sharp: true, wall: true } }); if (hi) rod(`bracket.arm.${i}.${u + 1}`, 'powder', [x, yb - 0.003, z - th - 0.115], [x, yf + 0.05, z - th - 0.002], 0.006, lin(0x2a2a2c), { n: 8 }); } F.dishes(e, 'dish.' + i, { a: a + 0.02, b: b - 0.02, z, room: 0.3 }, yb - 0.01, D - 0.03, rnd, s.colors.dish); }); break; }
        case 'island': {
          // its doors toward -y; the counter overhangs at the back for stools
          const y1 = yb - 0.3, n = Math.round((b - a) / 0.6), q = (b - a - 0.05) / n; box('case', wm, a + 0.025, b - 0.025, yc, y1, zk, zt + 0.001, N(0.002, 0), kW, UP); box('kick', wm, a + 0.03, b - 0.03, yc + 0.06, y1 - 0.01, 0, zk + 0.003, 0, kD, S); F.counterTop(e, s.top, kT, a, b, yf, yb, CH, { nosplash: true });
          for (let i = 0; i < n; i++) { const p = a + 0.025 + i * q + g, v = p + q - 2 * g; C.drawers('drawer.' + i, p, v, zt - 0.17, zt - 0.008, yc, [[1, 1]]); if (hi || i === 0) pair('door.' + i, p, hi ? v : b - 0.027, zk + 0.005, zt - 0.174, yc, zt - 0.3); if (hi) box('case.panel.' + i, wm, p + 0.05, v - 0.05, y1 - 0.004, y1 + 0.007, zk + 0.1, zt - 0.08, 0.003, kW, UP); }
          if (hi) for (const u of [-1, 1]) prismY('case.corbel.' + (u + 1), u * (W / 2 - 0.09), y1, zt); meta.clearance.back = 0.6; break;
        }
        case 'block': { T.legs('leg', 'maple', s.finish === 'painted' ? 'turned' : 'block', a + 0.02, b - 0.02, yf + 0.02, yb - 0.02, H - 0.1, kW); box('frame', 'maple', a + 0.056, b - 0.056, yf + 0.056, yb - 0.056, H - 0.16, H - 0.07, N(0.003, 0), kW, AL); if (hi) { const n = Math.round(W / 0.045); for (let i = 0; i < n; i++) box('top.' + i, 'maple', a + (i * W) / n, a + ((i + 1) * W) / n, yf, yb, H - 0.075, H, 0.0025, ((f) => lin(0xc8985c).map((v) => v * f))(0.82 + rnd() * 0.32), FR); } else box('top', 'maple', a, b, yf, yb, H - 0.075, H, 0, lin(0xc8985c), FR); box('shelf', 'maple', a + 0.024, b - 0.024, yf + 0.024, yb - 0.024, 0.2, 0.222, N(0.003, 0), kW, AL); F.dishes(e, 'dish', { a: a + 0.12, b: b - 0.12, z: 0.222, room: 0.3 }, yb - 0.12, 0.28, rnd, s.colors.dish); top(H); meta.surfaces[0].rect[0] += 0.05; break; }
        default: { // a rolling cart
          const kM = lin(0xc8ccce), q = 0.035, y0 = yf + 0.02, y1 = yb - 0.02; for (const [x, y, i] of T.corners(a + 0.045, b - 0.02, y0, y1)) { const sx = x < 0 ? 1 : -1, sy = y < 0 ? 1 : -1; box('leg.' + i, wm, Math.min(x, x + sx * q), Math.max(x, x + sx * q), Math.min(y, y + sy * q), Math.max(y, y + sy * q), 0.06, H - 0.035, N(0.003, 0), kW, UP); lathe('wheel.' + i, 'rubber', [x + sx * q / 2 - 0.011, y + sy * q / 2, 0.0285], [1, 0, 0], [[0, 0.0255], [0.004, 0.0285], [0.018, 0.0285], [0.022, 0.0255]], N(16, 6), lin(0x1a1a1c)); box('wheel.fork.' + i, 'stainless', x + sx * q / 2 - 0.0135, x + sx * q / 2 + 0.0135, y + sy * q / 2 - 0.009, y + sy * q / 2 + 0.009, 0.045, 0.0625, N(0.002, 0), kM); }
          box('top', 'maple', a + 0.03, b, yf, yb, H - 0.036, H, N(0.005, 0), lin(0xc8985c), AL); box('drawer.box', wm, a + 0.077, b - 0.052, y0 + 0.008, y1 - 0.004, H - 0.16, H - 0.0355, N(0.002, 0), kW, AL); if (hi) { box('drawer', wm, a + 0.085, b - 0.06, y0 - 0.004, y0 + 0.01, H - 0.15, H - 0.045, 0.003, kW, AL); lathe('drawer.knob', 'chrome', [0.01, y0 - 0.003, H - 0.098], [0, -1, 0], [[0, 0.007], [0.009, 0.0065], [0.015, 0.014], [0.021, 0.01]], 14, kP); }
          for (const [i, z] of [[0, 0.2], [1, 0.48]]) { if (hi && i) for (let j = 0; j < 7; j++) { const y = y0 + 0.012 + (j * (D - 0.064 - 0.035)) / 6; box('shelf.' + i, wm, a + 0.05, b - 0.025, y, y + 0.035, z - 0.018, z, 0.003, kW, AL); } else box('shelf.' + i, wm, a + 0.05, b - 0.025, y0 + 0.01, y1 - 0.01, z - 0.018, z, 0, kW, AL); } F.dishes(e, 'dish', { a: a + 0.1, b: b - 0.08, z: 0.48, room: 0.22 }, y1 - 0.03, 0.26, rnd, s.colors.dish); if (hi) F.fillShelf(e, 'goods', { a: a + 0.1, b: b - 0.08, z: 0.2, room: 0.24 }, y1 - 0.04, 0.26, 'mixed', rnd);
          rod('bar', 'stainless', [a + 0.009, y0 + 0.02, H - 0.09], [a + 0.009, y1 - 0.02, H - 0.09], 0.008, kM, { n: N(12, 4) }); for (const y of [y0 + 0.03, y1 - 0.03]) rod('bar.post.' + (y > 0 ? 1 : 0), 'stainless', [a + 0.009, y, H - 0.09], [a + 0.052, y, H - 0.09], 0.006, kM, { n: N(8, 4) }); top(H, 0.06);
        }
      }
      function top(z, q = 0.04) { meta.surfaces = [{ z, rect: [x0 + q, yf + q, x1 - q, yb - q] }]; }
      function prismY(nm, x, y, z) { e.side(nm, wm, [[y - 0.002, z - 0.24], [y + 0.03, z - 0.235], [y + 0.07, z - 0.13], [y + 0.21, z - 0.045], [y + 0.21, z + 0.001], [y - 0.002, z + 0.001]], x - 0.03, x + 0.03, 0.004, kW, { grain: [0, 0, 1], nE: 1 }); }
      return meta;
    },
  });
})();
