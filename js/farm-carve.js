/* Lays a farm's lot out as areas (the rules: js/farm-rules.js): the front (house and its yard, the stand and its
 * parking), the barnyard and what stands round it, the animals, the fields, all of them on one farm lane.
 *   farmCarve.carve({ W, D, farm }, { seed, plan, back, near: [sigs] })
 * W x D the lot (u along the road, v back from it); farm: a key of Q.FARMS. Returns { farm, plan, back, flipped,
 *   areas: [{ kind, rect, .. }] (crop: what a field grows; in: it stands inside that kind of area; face: its open side),
 *   gates: [{ u, v, w, along, foot }], sig, left (the share that is nothing in particular), problems: [] }.
 * Worked out with the house on the low side of the lane, turned over at the end for half of them.
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Q = MB.farmRules, L = (MB.farmCarve = {});
  const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const r2 = (v) => Math.round(v * 100) / 100, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wide = (r) => r[2] - r[0], deep = (r) => r[3] - r[1], mid = (r) => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2];
  const over = (a, b, e = 0.05) => a[0] < b[2] - e && a[2] > b[0] + e && a[1] < b[3] - e && a[3] > b[1] + e, gap = (a, b) => Math.hypot(Math.max(a[0] - b[2], b[0] - a[2], 0), Math.max(a[1] - b[3], b[1] - a[3], 0));
  const pick = (l, x) => { let t = x * l.reduce((a, q) => a + q[1], 0); for (const q of l) if ((t -= q[1]) < 0) return q[0]; return l[l.length - 1][0]; };
  const DRIVEN = ['lane', 'track', 'court', 'apron'], INSIDE = new Set(['pond', 'bees', 'tank', 'shelter', 'henhouse', 'firepit', 'storehouse', 'drive', 'house', 'path in', 'cabin', 'green']);

  L.carve = (o, opt = {}) => {
    const rnd = rng((opt.seed | 0) * 7919 + 53), T = Q.FARMS[o.farm]; if (!T) return null;
    const plan0 = opt.plan || pick(Q.PLANS, rnd()), back0 = opt.back || pick(Q.BACKS, rnd()), flip = rnd() < 0.5; let best = null;
    for (let i = 0; i < 40; i++) {
      const plan = i < 20 ? plan0 : pick(Q.PLANS, rnd()), back = i < 20 ? back0 : pick(Q.BACKS, rnd()), p = one(o, T, plan, back, rnd); if (!p) continue;
      p.problems = L.check(o, p, T); p.score = -p.problems.length * 100 - Math.max(0, p.left - Q.LEFT) * 300 + p.areas.length * 0.3 + rnd() * 3 - ((opt.near || []).includes(p.sig) ? 8 : 0); if (!best || p.score > best.score) best = p;
    }
    if (!best) return null; best.farm = o.farm; best.flipped = flip;
    if (flip) { for (const a of best.areas) { a.rect = [r2(o.W - a.rect[2]), a.rect[1], r2(o.W - a.rect[0]), a.rect[3]]; if (a.face) a.face = [-a.face[0] || 0, a.face[1]]; } for (const q of best.gates) q.u = r2(o.W - q.u); }
    return best;
  };

  function one(o, T, plan, back, rnd) {
    const { W, D } = o, E = Q.EDGE, areas = [], gates = [], jit = (a, b) => a + rnd() * (b - a), odd = (k) => rnd() < (T.extra[k] || 0);
    const add = (kind, rect, more) => { if (rect[2] - rect[0] < 0.4 || rect[3] - rect[1] < 0.4) return null; const a = Object.assign({ kind, rect: rect.map(r2) }, more); areas.push(a); return a; };
    const wind = D > 95 ? 5 : 0, vEnd = D - E - wind, crop = (l) => pick(l || T.fields, rnd()), one1 = (l) => l[Math.floor(rnd() * l.length)];
    if (wind) add('windbreak', [E, vEnd, W - E, D - E]);
    // ---- the lane: up from the road, the house's side of it a little narrower than the shop's
    const cars = T.shop.cars, n = Math.round(jit(cars[0], cars[1]) / 2) * 2, lh = Q.LANE / 2, x = clamp(E + (W - 2 * E) * jit(0.36, 0.5), E + 36 + lh, W - E - 40 - lh), A = [E, x - lh], B = [x + lh, W - E]; if (A[1] - A[0] < 30 || B[1] - B[0] < 36) return null;
    // ---- the front, on the shop's side
    const field = (c, r, more) => { const G = Q.AREAS[c]; if (c === 'stack') return add('stack', r, { rows: true }); if (G && (G.fence || c === 'arena')) return animals(c, r); return G ? add(c, r, more) : add('field', r, Object.assign({ crop: c }, more)); };
    const animals = (k, r) => { // (more than a tractor cares to go round: two of them)
      const w = wide(r), d = deep(r); if (Math.min(w, d) < 5) return null; const M = k === 'pasture' ? 72 : 48, two = k !== 'arena' && (w > M || d > M + 14); const l = two ? (w > M ? [[r[0], r[1], r[0] + w * 0.5, r[3]], [r[0] + w * 0.5, r[1], r[2], r[3]]] : [[r[0], r[1], r[2], r[1] + d / 2], [r[0], r[1] + d / 2, r[2], r[3]]]) : [r];
      l.forEach((q, i) => { const kind = i && k === 'arena' ? 'paddock' : k; add(kind, q); if (Math.min(wide(q), deep(q)) > 12 && !['arena', 'corral'].includes(k)) { const s = rnd() < 0.5, c = [s ? q[0] + 1.2 : q[2] - 8.2, q[3] - 5.4]; if (rnd() < 0.7) add('shelter', [c[0], c[1], c[0] + 7, c[1] + 4.2], { in: kind, face: [0, -1] }); } }); return l; };
    const [S1, S2, SA] = Q.STALL, [sw, sd] = T.shop.size, bw0 = B[1] - B[0]; let f, frontTo;
    if (n) {
      const len = Math.min(bw0, Math.max(Math.ceil(n / 2) * S1, 14)), pd = 2 * S2 + SA, v = 4.5; f = v + pd + 2.6 + sd + 2.4;
      add('parking', [B[0], v, B[0] + len, v + pd], { cars: Math.floor(len / S1) * 2 }); const way = add('path', [B[0], v + pd, B[0] + len, v + pd + 2.6]);
      const row = v + pd + 2.6; let u = B[0] + 1; if (odd('wagonstop')) { add('wagonstop', [u, row, u + 9, row + 4.4]); u += 11; } add('stand', [u, row, u + sw, row + sd], { face: [0, -1], label: T.shop.label }); u += sw + 2;
      frontTo = Math.max(B[0] + len, u) + 1.5; if (T.nursery) { add('display', [u, row, Math.min(B[1], B[0] + Math.max(len, sw + 12)), row + sd]); } else if (u + 8 < B[1] && odd('picnic')) { add('picnic', [u, row, Math.min(B[1], u + 12), row + sd]); frontTo = Math.max(frontTo, Math.min(B[1], u + 12) + 1.5); }
      way.rect[2] = r2(Math.min(B[1], frontTo - 1.5)); add('farm sign', [B[0] + 1.4, 1.6, B[0] + 4, 2.2]);
    } else { f = Math.max(34, 11 + sd + 6); add('apron', [B[0], 5, B[0] + 15, f]); add('stand', [B[0] + 15, 11, B[0] + 15 + sw, 11 + sd], { face: [-1, 0], label: T.shop.label }); add('farm sign', [B[0] + 1.4, 1.6, B[0] + 4, 2.2]); frontTo = B[0] + 15 + sw + 2; const s = f - 13 - sd; if (s > 4) add('stack', [B[0] + 16, 12.5 + sd, B[0] + 15 + sw, 12.5 + sd + Math.min(5, s)]); }
    f = Math.max(f, T.guests ? 42 : 37);
    // ---- the front, on the house's: its yard by the lane, and beyond it an orchard or a field
    const [hw, hd] = T.big || [jit(10, 13), jit(8, 9.6)], aw = A[1] - A[0], yw = aw > 52 ? jit(34, 40) : aw, Y = add('house yard', [A[1] - yw, 1.4, A[1], f], { hedge: T.compound || undefined }).rect, hu = Y[0] + (T.compound ? 5 : 4) + rnd() * Math.max(0, yw - hw - 16), hv = clamp(jit(11, 16), 0, f - hd - 6);
    const H = add('house', [hu, hv, hu + hw, hv + hd], { in: 'house yard', label: T.house, face: [0, -1] }).rect; add('path in', [hu + hw / 2 - 0.6, 1.4, hu + hw / 2 + 0.6, hv], { in: 'house yard' }); add('drive', [H[2] + 1.6, H[1] + 1, Y[2], H[1] + 4.4], { in: 'house yard' });
    if (T.compound) add('storehouse', [Y[0] + 2.4, f - 7.4, Y[0] + 7.4, f - 2.8], { in: 'house yard', face: [1, 0] });
    if (Y[0] - A[0] > 8) field(T.compound || rnd() < 0.5 ? one1(T.front.concat(T.fields.map((q) => q[0])).filter((k) => !Q.AREAS[k])) : 'homeorchard', [A[0], 1.4, Y[0] - 1, f]);
    const small = (r) => { // (what the house wants near: off a path along the back of its yard)
      add('path', [r[0], r[1], r[2], r[1] + Q.PATH]); let u = r[2]; const v0 = r[1] + Q.PATH, l = T.small.filter((k, i) => !i || rnd() < 0.85), W0 = { garden: [13, 18], hens: [10, 14], homeorchard: [15, 24], herbs: [8, 12], woodpile: [6, 7] };
      for (const [i, k] of l.entries()) { let w = Math.min(jit(...W0[k]), u - r[0]); if (w < 6) break; if (u - w - r[0] < 7 || (i === l.length - 1 && u - w - r[0] < 16)) w = u - r[0]; if (w > W0[k][1] * 1.5 && k !== 'homeorchard') w = W0[k][1]; const a = add(k, [u - w, v0, u, r[3]]); if (k === 'hens') add('henhouse', [u - w + 1, r[3] - 3.6, u - w + 4, r[3] - 1], { in: 'hens', face: [0, -1] }); u -= w; }
      if (u - r[0] > 5) field(T.compound ? 'vegetables' : rnd() < 0.5 && T.animals.length ? pick(T.animals.filter((q) => q[0] !== 'arena').concat([['paddock', 1]]), rnd()) : 'homeorchard', [r[0], v0, u, r[3]]);
    };
    // ---- the barnyard: a gravel court, its buildings round it, their doors on it. ways: the sides the lane is on
    const court = (R, through) => {
      add('court', R); const items = T.yard.filter((q) => !Array.isArray(q) || rnd() < q[1]).map((q) => (Array.isArray(q) ? q[0] : q)); const M = 1.2, musts = T.yard.filter((q) => ['bins', 'shed', 'potting', 'bays'].includes(q)), up = rnd() < 0.5;
      for (let s = 0; s < 3; s++) {
        const use = { outer: R[1] + M, back: 0, front: 0, near: R[1] + M }, put = []; let od = 0, nd = 0, bd = 0, fd = 0, fail = false;
        const size = (k) => { const z = Q.YARD[k].size; return z[Math.min(s, z.length - 1)]; }, by = (at) => items.filter((k) => Q.YARD[k].at === at);
        for (const [i, k] of by('outer').entries()) { const [a, d] = size(k); const near = through && i > 0 ? 'near' : 'outer'; if (use[near] + a > R[3] - M) { fail = fail || k === 'barn' || k === 'dairybarn'; continue; } put.push({ k, near, v: use[near], a, d }); use[near] += a + 2.4; if (near === 'outer') od = Math.max(od, d); else nd = Math.max(nd, d); }
        for (const [at, sg] of [['back', 1], ['front', -1]]) { let u = R[2] - M - od - (od ? 2 : 0); const u1 = through ? through[1] + 1 : R[0] + 5; const l = by(at); for (const k of l) { const [a, d] = size(k); if (u - a < u1) { fail = fail || musts.includes(k); continue; } put.push({ k, at, u: u - a, a, d }); u -= a + 2; if (sg > 0) bd = Math.max(bd, d); else fd = Math.max(fd, d); } }
        if (through && (R[2] - M - od < through[1] + 5 || R[0] + M + nd > through[0] - 1)) fail = true; const cw = wide(R) - od - nd, cd = deep(R) - bd - fd; if ((cw < Q.TURN + 2 || cd < Q.TURN || fail) && s < 2) continue; if (cw < Q.TURN || cd < Q.TURN - 1) return false;
        for (const p of put) { const as = Q.YARD[p.k].as || p.k; if (p.near === 'outer') add(as, [R[2] - M - p.d, p.v, R[2] - M, p.v + p.a], { on: 'court', face: [-1, 0], sort: p.k }); else if (p.near) add(as, [R[0] + M, p.v, R[0] + M + p.d, p.v + p.a], { on: 'court', face: [1, 0], sort: p.k }); else if (p.at === 'back') add(as, [p.u, R[3] - M - p.d, p.u + p.a, R[3] - M], { on: 'court', face: [0, -1], sort: p.k }); else add(as, [p.u, R[1] + M, p.u + p.a, R[1] + M + p.d], { on: 'court', face: [0, 1], sort: p.k }); }
        // (the outer side the other way up; what is still bare along the back and the outer side: plows and wagons
        // in a row, bales; and in a wide yard a big old tree on a round of grass)
        const mine = areas.filter((a) => a.on && over(a.rect, R)), outer = mine.filter((a) => a.rect[2] > R[2] - M - 0.1 && a.face[0]);
        const clear = (r) => !mine.some((a) => over(a.rect, [r[0] - 1, r[1] - 1, r[2] + 1, r[3] + 1])) && !(through && over(r, [through[0] - 1, R[1], through[1] + 1, R[3]])), put1 = (k, r, face) => mine.push(add(k, r, { on: 'court', face }));
        if (up && outer.length && !mine.some((a) => a.face[1] < 0 && a.rect[2] > R[2] - M - od)) for (const a of outer) [a.rect[1], a.rect[3]] = [r2(R[1] + R[3] - a.rect[3]), r2(R[1] + R[3] - a.rect[1])];
        for (const w of [20, 15, 10]) { let done = false; for (let u = R[2] - M - w; u > R[0] + 5 && !done; u -= 1) { const r = [u, R[3] - M - 4, u + w, R[3] - M]; if (clear(r)) { put1('implements', r, [0, -1]); done = true; } } if (done) break; }
        for (let v = R[1] + M; v + 8 < R[3]; v += 1) { const r = [R[2] - M - 4, v, R[2] - M, v + 8]; if (clear(r)) { put1(T.west || rnd() < 0.6 ? 'stack' : 'woodpile', r, [-1, 0]); break; } }
        if (!through) { const c = [R[0] + (wide(R) - od) * 0.52, (R[1] + fd + R[3] - bd) / 2], r = [c[0] - 3, c[1] - 3, c[0] + 3, c[1] + 3]; if (cw > 24 && cd > 24 && mine.every((a) => gap(a.rect, r) > 6)) add('tree', r, { on: 'court', round: true }); }
        return true;
      }
      return false;
    };
    const beast = () => (T.animals.length ? pick(T.animals, rnd()) : T.fields[0][0]), guests = (r) => { // (cabins round a green, a fire in its middle)
      const a = add('green', r), w = wide(r), d = deep(r); if (w < 24 || d < 18) return a; const k = Math.floor((w - 2) / 11); for (let i = 0; i < k; i++) add('cabin', [r[0] + 2 + i * 11, r[3] - 8, r[0] + 7.6 + i * 11, r[3] - 1.4], { in: 'green', face: [0, -1] }); if (d > 32) for (let v = r[1] + 2; v + 6 < r[3] - 11; v += 10) add('cabin', [r[0] + 1.4, v, r[0] + 8, v + 5.6], { in: 'green', face: [1, 0] }); add('firepit', [r[0] + w / 2 - 2.5 + 3, r[1] + d * 0.38 - 2.5, r[0] + w / 2 + 5.5, r[1] + d * 0.38 + 2.5], { in: 'green' }); return a; };
    // ---- the middle, by where the barnyard is
    const jp = !!T.compound, md = Math.min(jit(jp ? 25 : 40, jp ? 31 : 50), Math.max(30, D * 0.32)), sm = jit(13, 17), TR = Q.TRACK; let m1, bigB = false;
    const frontField = (v1, only) => { if (frontTo < B[1] - 8) field(one1((only ? T.front.concat(T.fields.map((q) => q[0])) : T.front).filter((k) => k !== 'stack' && !(only && Q.AREAS[k] && k !== 'display'))), [frontTo, 1.4, B[1], v1]); else frontTo = B[1]; };
    if (plan === 'across') {
      m1 = f + TR + Math.max(md, sm + 18); frontField(f); add('track', [B[0], f, B[1], f + TR]);
      let cw = Math.min(B[1] - B[0], jit(jp ? 34 : 52, jp ? 42 : 60)); if (B[1] - B[0] - cw < 14) cw = B[1] - B[0]; if (!court([B[0], f + TR, B[0] + cw, m1])) return null; if (cw < B[1] - B[0] - 1) field(beast(), [B[0] + cw + 0.5, f + TR, B[1], m1]);
      small([A[0], f, A[1], f + sm]); if (T.guests) guests([A[0], f + sm + 0.5, A[1], m1]); else field(beast(), [A[0], f + sm + 0.5, A[1], m1]);
    } else if (plan === 'behind the house') {
      m1 = f + sm + md; small([A[0], f, A[1], f + sm]); const cw = Math.min(A[1] - A[0], jit(jp ? 32 : 50, jp ? 42 : 60)); if (A[1] - A[0] < (jp ? 30 : 44)) return null; let cu = A[1] - A[0] - cw < 14 ? A[0] : A[1] - cw;
      // (the court's outer side is the one off the lane: worked out turned round, then set right)
      const at = areas.length; if (!court([x + lh, f + sm, x + lh + (A[1] - cu), m1])) return null; for (const a of areas.slice(at)) { a.rect = [r2(2 * x - a.rect[2]), a.rect[1], r2(2 * x - a.rect[0]), a.rect[3]]; if (a.face) a.face = [-a.face[0] || 0, a.face[1]]; } if (cu > A[0]) field(beast(), [A[0], f + sm, cu - 0.5, m1]);
      frontField(f); add('track', [B[0], f, B[1], f + TR]); const r = [B[0], f + TR, B[1], m1]; if (T.guests) guests(r); else if (wide(r) > 62 && T.animals.length) { const u = r[0] + wide(r) * jit(0.42, 0.55); field(one1(T.first), [r[0], r[1], u - 0.5, r[3]]); field(beast(), [u + 0.5, r[1], r[2], r[3]]); } else field(rnd() < 0.55 || !T.animals.length ? one1(T.first) : beast(), r);
    } else {
      m1 = f + sm + md; frontField(f, true); small([A[0], f, A[1], f + sm]); add('track', [B[0], f, B[1], f + TR]); const g0 = [B[0], f + TR, B[1], f + sm]; field(T.nursery ? 'beds' : one1(T.first.concat(T.fields.map((q) => q[0])).filter((k) => !Q.AREAS[k])), g0);
      const cw = Math.min(W - 2 * E, jit(jp ? 42 : 60, jp ? 50 : 70)); let c0 = clamp(x - cw * jit(0.4, 0.5), E, W - E - cw); if (c0 - E < 13) c0 = E; let c1 = c0 + cw; if (W - E - c1 < 13) c1 = W - E; if (!court([c0, f + sm, c1, m1], [x - lh, x + lh])) return null;
      const sides = [[E, c0 - 0.5], [c1 + 0.5, W - E]].filter((q) => q[1] - q[0] > 6); sides.forEach(([a, b], i) => { const r = [a, f + sm, b, m1]; if (T.guests && !i) guests(r); else field(beast(), r); });
    }
    if (m1 > vEnd - 18) { if (m1 > vEnd - 4) return null; bigB = true; }
    // ---- the fields, off a track across the back of all that
    const v0 = m1 + TR; add('track', [E, m1, W - E, v0]); add('lane', [x - lh, 0, x + lh, m1]); const all = [E, v0, W - E, vEnd], bw = W - 2 * E, bd = vEnd - v0, G = 0.8;
    const crops = (() => { const l = [one1(T.first)]; return (i) => (l[i] = l[i] || (() => { let c = crop(); for (let t = 0; t < 3 && c === l[i - 1]; t++) c = crop(); return c; })()); })(); let ci = 0;
    const hoops = (r) => { const w = 6.6, k = Math.floor((wide(r) + 2) / (w + 2.4)); add('hoops', r, { houses: k }); }, put = (r) => { if (T.nursery && !ci++) return hoops(r); field(crops(ci++), r); };
    const how = bigB || bd < 40 ? 'side by side' : back;
    if (how === 'side by side') { const k = clamp(Math.round(bw / jit(42, 60)), 2, 5); if (bd > 92) { const c = v0 + bd * jit(0.45, 0.55); for (const [a, b] of [[v0, c - TR / 2], [c + TR / 2, vEnd]]) for (let i = 0; i < k; i++) put([E + (bw * i) / k + (i ? G : 0), a, E + (bw * (i + 1)) / k - (i < k - 1 ? G : 0), b]); add('track', [E, c - TR / 2, W - E, c + TR / 2]); /* (reached by a track up one side) */ const s = [E, v0, E + TR, c - TR / 2]; for (const a of areas) if (a !== areas[areas.length - 1] && over(a.rect, s) && a.rect[1] >= v0 - 0.1) a.rect[0] = r2(E + TR); add('track', s); } else for (let i = 0; i < k; i++) put([E + (bw * i) / k + (i ? G : 0), v0, E + (bw * (i + 1)) / k - (i < k - 1 ? G : 0), vEnd]); }
    else if (how === 'down the lane') { const k = Math.max(1, Math.round(bd / jit(30, 46))), k2 = Math.max(1, k + (rnd() < 0.5 ? 1 : 0)); add('track', [x - TR / 2, v0, x + TR / 2, vEnd]); for (const [a, b, q] of [[E, x - TR / 2, k], [x + TR / 2, W - E, bd / k2 > 24 ? k2 : k]]) for (let i = 0; i < q; i++) put([a, v0 + (bd * i) / q + (i ? G : 0), b, v0 + (bd * (i + 1)) / q - (i < q - 1 ? G : 0)]); }
    else if (how === 'a ring') { add('track', [E, v0, E + TR, vEnd]); add('track', [W - E - TR, v0, W - E, vEnd]); add('track', [E + TR, vEnd - TR, W - E - TR, vEnd]); const a = E + TR, b = W - E - TR, c = vEnd - TR, k = bw > 120 ? 2 : 1, u = a + (b - a) * jit(0.42, 0.58), v = v0 + (c - v0) * jit(0.45, 0.55); if (k === 2) for (const [p, q] of [[a, u - G], [u + G, b]]) { put([p, v0, q, v - G]); put([p, v + G, q, c]); } else { put([a, v0, b, v - G]); put([a, v + G, b, c]); } }
    else { const c = v0 + bd * jit(0.42, 0.58), u = clamp(x + jit(-14, 14), E + 40, W - E - 40); add('track', [u - TR / 2, v0, u + TR / 2, vEnd]); for (const [a, b] of [[E, u - TR / 2], [u + TR / 2, W - E]]) { add('track', [a, c - TR / 2, b, c + TR / 2]); put([a, v0, b, c - TR / 2]); if (b - a > 74) { const m = (a + b) / 2; put([a, c + TR / 2, m - G, vEnd]); put([m + G, c + TR / 2, b, vEnd]); } else put([a, c + TR / 2, b, vEnd]); } }
    // ---- a pond, the bees: in the corner of something far enough off
    const inside = (kinds, w, d, off, kind, more) => { const l = areas.filter((a) => kinds(a) && wide(a.rect) > w * 1.5 && deep(a.rect) > d * 1.4 && !areas.some((q) => q.in && q.of === a)); let best1 = null; for (const a of l) for (const [i, j] of [[0, 1], [1, 1], [0, 0], [1, 0]]) { const u = i ? a.rect[2] - w - 1.6 : a.rect[0] + 1.6, v = j ? a.rect[3] - d - 1.6 : a.rect[1] + 1.6, r = [u, v, u + w, v + d]; if (areas.some((q) => q.in && over(q.rect, r, -2)) || off(r) == null) continue; const s = off(r) + rnd() * 6; if (!best1 || s > best1.s) best1 = { r, s, a }; } if (best1) { const q = add(kind, best1.r, Object.assign({ in: best1.a.kind }, more)); q.of = best1.a; } };
    const people = [H, ...areas.filter((a) => ['stand', 'parking', 'picnic', 'cabin'].includes(a.kind)).map((a) => a.rect)];
    if (odd('pond')) inside((a) => ['pasture', 'paddock', 'goats', 'field'].includes(a.kind) && !['rice', 'maze'].includes(a.crop), jit(16, 22), jit(12, 16), (r) => -Math.abs(gap(r, H) - 70) * 0.2, 'pond', { round: true });
    if (odd('bees')) inside((a) => a.kind === 'field' && !['maze', 'corn'].includes(a.crop) && a.rect[1] > f, 7, 2.4, (r) => (people.some((q) => gap(q, r) < Q.OFF.bees) ? null : -Math.abs(gap(r, H) - 60) * 0.1), 'bees');
    if (odd('firepit') && !T.guests) inside((a) => a.kind === 'house yard' , 4.4, 4.4, (r) => (gap(r, H) < 5 || areas.some((q) => q.in && over(q.rect, r)) ? null : 1), 'firepit', { round: true });
    for (const a of areas) { delete a.of; if (['paddock', 'pasture', 'goats', 'corral'].includes(a.kind)) a.water = true; }
    // ---- gates: in every fence, wherever a way in runs along it
    const ways = areas.filter((a) => DRIVEN.includes(a.kind)), feet = areas.filter((a) => a.kind === 'path' || DRIVEN.includes(a.kind));
    for (const a of areas) {
      const F = Q.AREAS[a.kind]; if (!F || !F.fence) continue; const foot = F.by === 'foot', w = foot ? Q.WICKET : Q.GATE, r = a.rect, got = [];
      for (const q of (foot ? feet : ways)) { const s = q.rect; for (const [k, d] of [[0, r[0] - s[2]], [0, s[0] - r[2]], [1, r[1] - s[3]], [1, s[1] - r[3]]]) { if (d < -0.1 || d > 1.2) continue; const j = 1 - k, lo = Math.max(r[j], s[j]) + 0.6, hi = Math.min(r[j + 2], s[j + 2]) - 0.6; if (hi - lo < w) continue; const edge = k ? (Math.abs(r[1] - s[3]) < 1.3 && r[1] >= s[3] - 0.1 ? r[1] : r[3]) : r[0] >= s[2] - 0.1 && r[0] - s[2] < 1.3 ? r[0] : r[2], m = lo + w / 2 + (hi - lo - w) * (foot ? 0.5 : rnd() < 0.5 ? 0.12 : 0.88); got.push({ u: r2(k ? m : edge), v: r2(k ? edge : m), w, along: k ? 'u' : 'v', foot, len: hi - lo, kind: q.kind }); } }
      got.sort((p, q) => q.len - p.len); const two = got.find((q) => q.along !== (got[0] || {}).along); for (const q of [got[0], !foot && Math.min(wide(r), deep(r)) > 22 ? two : null]) if (q) { gates.push(q); a.gated = true; }
    }
    const sig = [plan, how, areas.filter((a) => ['corral', 'arena', 'paddock', 'pasture', 'goats', 'pond'].includes(a.kind)).length].join('|');
    // (how much is nothing in particular)
    const st = 1, nx = Math.floor(W / st), ny = Math.floor(D / st), m = new Uint8Array(nx * ny); for (const { rect: r } of areas) for (let j = Math.max(0, Math.round(r[1])); j < Math.min(ny, Math.round(r[3])); j++) m.fill(1, j * nx + Math.max(0, Math.round(r[0])), j * nx + Math.min(nx, Math.round(r[2]))); let un = 0, tot = 0; for (let j = 2; j < ny - 2; j++) for (let i = 2; i < nx - 2; i++) { tot++; if (!m[j * nx + i]) un++; }
    return { plan, back: how, areas, gates, sig, left: r2(un / tot) };
  }

  // What has to hold of any farm.
  L.check = (o, p, T = Q.FARMS[p.farm]) => {
    const out = [], A = p.areas, of = (k) => A.filter((a) => a.kind === k), name = (a) => a.crop || a.kind, free = A.filter((a) => !a.in && !a.on);
    for (const a of A) if (a.rect[0] < -0.01 || a.rect[1] < -0.01 || a.rect[2] > o.W + 0.01 || a.rect[3] > o.D + 0.01) out.push(`${name(a)} off the lot`);
    for (let i = 0; i < free.length; i++) for (let j = i + 1; j < free.length; j++) if (over(free[i].rect, free[j].rect, 0.12) && !(['court', 'lane'].includes(free[i].kind) && ['court', 'lane'].includes(free[j].kind))) out.push(`${name(free[i])} over ${name(free[j])}`);
    const on = A.filter((a) => a.on); for (let i = 0; i < on.length; i++) { for (let j = i + 1; j < on.length; j++) if (over(on[i].rect, on[j].rect)) out.push(`${on[i].kind} over ${on[j].kind}`); if (of('lane').some((l) => over(l.rect, on[i].rect))) out.push(`${on[i].kind} on the lane`); }
    // (every way joins the lane, and the lane the road)
    const ways = A.filter((a) => DRIVEN.includes(a.kind)), seen = new Set(of('lane')), q = [...seen]; const touch = (a, b, w) => { const u = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), v = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); return (u > w && v > -1.3) || (v > w && u > -1.3); };
    while (q.length) { const c = q.pop(); for (const w of ways) if (!seen.has(w) && touch(c.rect, w.rect, 3)) { seen.add(w); q.push(w); } }
    if (seen.size < ways.length) out.push('a track that leads nowhere'); if (!of('lane').some((l) => l.rect[1] < 0.1)) out.push('no way in from the road');
    for (const a of A) { const F = Q.AREAS[a.kind] || {}; if (F.fence && !a.gated) out.push(`no gate into the ${a.kind}`); if (['field', 'hoops', 'beds'].includes(a.kind) && a.kind !== 'homeorchard' && !ways.some((w) => touch(a.rect, w.rect, 4)) && !(a.kind !== 'hoops' && of('path').some((w) => touch(a.rect, w.rect, 1)))) out.push(`no tractor gets to the ${name(a)}`); }
    for (const a of of('parking')) if (!of('lane').some((l) => touch(a.rect, l.rect, 7))) out.push('parking off the lane');
    const H = of('house')[0].rect, near = (k, d, from, w) => { for (const a of of(k)) if (from && gap(a.rect, from) > d) out.push(w); }, barn = (of('barn')[0] || of('shed')[0] || {}).rect;
    near('hens', Q.NEAR.hens, H, 'hens far from the house'); near('garden', Q.NEAR.garden, H, 'garden far from the house'); near('compost', Q.NEAR.compost, barn, 'compost far from the barn');
    for (const a of of('barn')) if (gap(a.rect, H) < Q.OFF.barn) out.push('barn on top of the house'); for (const k of ['corral', 'pasture', 'paddock', 'goats']) for (const a of of(k)) if (gap(a.rect, H) < Q.OFF.animals - 5) out.push('animals at the door');
    for (const k of ['shed', 'bins', 'potting']) if (T.yard.includes(k) && !of(k).length) out.push('no ' + k); if (T.yard.includes('barn') && !of('barn').length || T.yard.includes('dairybarn') && !of('barn').length) out.push('no barn'); return [...new Set(out)];
  };
})(typeof window !== 'undefined' ? window : globalThis);
