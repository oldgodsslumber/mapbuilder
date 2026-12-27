/* Lays out the grounds of a fire station on its lot, as areas (the rules: js/lot-rules.js Q.FIREHOUSE): the engines' apron
 * straight out to the street, a lawn and the flag before the crew's house, a drive by its far side to the crew's cars
 * behind it, and the training yard behind the engine bays, a fence round it.
 *   fireCarve.carve(o)  { areas: [{ kind, rect, .. }], stalls, fences: [[[u, v]..]..], gate, drill, problems }
 *   fireCarve.spot(o)   where on the lot the station leaves the most of all that: [du, dv], or null
 * o as js/station-carve.js's: main the crew's house, bay the engine bays beside it, their doors to the front.
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Q = MB.lotRules, L = (MB.fireCarve = {}), r2 = (v) => Math.round(v * 100) / 100;
  const off = (a, b, x, y) => { const X = b[0] - a[0], Y = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * X + (y - a[1]) * Y) / (X * X + Y * Y || 1))); return Math.hypot(a[0] + X * t - x, a[1] + Y * t - y); };
  const inPoly = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };

  L.carve = (o0) => {
    // (worked out with the engine bays on the left; turned over, and back again, where they are on the right)
    const flip = o0.bay[0] + o0.bay[2] > o0.main[0] + o0.main[2], fr = (r) => (flip ? [-r[2], r[1], -r[0], r[3]] : r), fp = (p) => (flip ? [-p[0], p[1]] : p), o = flip ? Object.assign({}, o0, { main: fr(o0.main), bay: fr(o0.bay), building: o0.building.map(fr), door: fp(o0.door), lot: o0.lot.map(fp), street: o0.street.map((l) => l.map(fp)) }) : o0;
    const K = Q.FIREHOUSE, A = Q.STALL, [mu0, mv0, mu1, mv1] = o.main, bay = o.bay, door = o.door[0], b0 = Math.min(...o.building.map((r) => r[0])), areas = [], problems = [], stalls = [], fences = [], add = (kind, r, more) => { if (r[2] - r[0] > 0.2 && r[3] - r[1] > 0.2) areas.push(Object.assign({ kind, rect: r }, more)); return r; };
    const m = o.tight || 0, ok = (r, e = 0) => { const q = [r[0] - e - m, r[1] - e - m, r[2] + e + m, r[3] + e + m], nu = Math.ceil((q[2] - q[0]) / 3), nv = Math.ceil((q[3] - q[1]) / 3); for (let i = 0; i <= nu; i++) for (const v of [q[1], q[3]]) if (!inPoly(o.lot, q[0] + ((q[2] - q[0]) * i) / nu, v)) return false; for (let j = 0; j <= nv; j++) for (const u of [q[0], q[2]]) if (!inPoly(o.lot, u, q[1] + ((q[3] - q[1]) * j) / nv)) return false; return true; };
    const curb = (u, from) => { for (let v = from; v > from - 40; v -= 0.25) if (o.street.some((l) => l.some((a, i) => i + 1 < l.length && off(a, l[i + 1], u, v) < o.half))) return v; return null; };
    for (const r of o.building) add('building', r);
    // ---- the apron: level where an engine is washed and checked over, then down to the street as wide as the three doors
    const ae = curb((bay[0] + bay[2]) / 2, mv0), deep = ae == null ? 0 : mv0 - ae, flat = Math.min(K.LEVEL, deep * 0.5), a0 = bay[0] + 0.2, a1 = bay[2] - 0.2; if (ae == null) problems.push('no way out to the street for the engines');
    else { if (deep < K.APRON) problems.push('an engine on the apron would stand in the street'); add('apron', [a0, mv0 - flat, a1, mv0]); add('driveway', [a0, ae, a1, mv0 - flat], { apron: true }); }
    // ---- before the crew's house
    const half = K.PATH / 2, w1 = mv0 - 0.02, w0 = mv0 - K.STOOP, fw = [door - 4.2, w0, door + 4.2, w1]; add('front walk', fw); const c = curb(door, w0); if (c != null) add('path', [door - half, c, door + half, w0]); else problems.push('no walk from the street to the door');
    let lawnV = Math.max(...[mu0 + 2, mu1 - 2].map((u) => curb(u, mv0)).map((v) => (v == null ? mv0 - 6 : v))) + 3.2; while (lawnV < w0 && !ok([mu0 + 0.8, lawnV, mu1 - 0.2, lawnV + 0.5])) lawnV += 0.25; if (mv0 - lawnV > 2) { add('lawn', [mu0 + 0.6, lawnV, door - half - 0.3, w0 - 0.1]); add('lawn', [door + half + 0.3, lawnV, mu1, w0 - 0.1]); }
    // ---- a drive by the far side of the house to the cars behind it
    const y0 = mv1 + K.BACK, rows = y0 + A.aisle + A.d; let lane = null; for (const w of K.LANE) if (!lane && ok([mu1 + K.SIDE, mv0, mu1 + K.SIDE + w, rows], 0.2)) lane = [mu1 + K.SIDE, mu1 + K.SIDE + w]; let e = lane && curb((lane[0] + lane[1]) / 2, mv0); if (e == null) lane = null;
    const cut = bay[2] + K.SPLIT; let u0 = cut; // (the training yard's side of the split, and the cars')
    if (lane) {
      add('driveway', [lane[0], e, lane[1], mv0]); add('aisle', [lane[0], mv0, lane[1], y0]); add('aisle', [u0, y0, lane[1], y0 + A.aisle]); add('side walk', [mu0 + 1, mv1 + 0.3, mu1, mv1 + 0.3 + Q.WALK.path]);
      let u = lane[1] - 0.3; const v0 = y0 + A.aisle, bins = [u - Q.BINS.w, v0 + A.d - Q.BINS.d, u, v0 + A.d]; add('dumpsters', bins, { face: [0, -1] }); u = bins[0] - 0.5; const from = u;
      // (the one for those who need it at the end by the back door)
      const n = Math.max(0, Math.min(K.CARS, Math.floor((u - u0 - 0.3 - Q.ACCESS.side) / A.w))), side = from - n * A.w - Q.ACCESS.side; for (let i = 0; i < n; i++) stalls.push(Object.assign({ rect: [u - A.w * (i + 1), v0, u - A.w * i, v0 + A.d], face: [0, 1] }, i === n - 1 ? { accessible: true, stripe: [side, v0, side + Q.ACCESS.side, v0 + A.d] } : {})); if (n) add('parking', [side, v0, from, v0 + A.d]);
    } else problems.push('no room for a drive to the crew’s cars');
    // ---- the training yard behind the engines, its gate to the cars' aisle
    let yard = null; const yl = [b0, bay[0]]; for (const d of K.YARD) for (const l of yl) { if (yard) break; const q = [l + 0.5, mv1 + 1.4, bay[2] - 0.4, mv1 + 1.4 + d]; if (ok(q, 0.7)) yard = q; }
    let gate = null; if (yard) {
      const [x0, v0, x1, v1] = yard; add('training yard', yard); const g0 = y0 + 0.5, g1 = Math.min(v1 - 0.6, y0 + 0.5 + K.GATE); if (lane && x1 < u0) add('aisle', [x1, g0, u0, g1]);
      const ring = [[x1, g0], [x1, v0 - 0.0], [x0, v0], [x0, v1], [x1, v1], [x1, g1]]; fences.push(ring.map((p) => p.slice())); gate = { rect: [x1, g0, x1, g1] };
    } else problems.push('no room behind for a training yard');
    const pole = [[mu0 + 6.6, (lawnV + w0) / 2], [mu1 - 3, (lawnV + w0) / 2], [door + 6, w0 - 1.4]].find((p) => p[1] - 0.8 > lawnV - 1 && ok([p[0] - 0.7, p[1] - 0.7, p[0] + 0.7, p[1] + 0.7])); if (pole) add('flagpole', [pole[0] - 0.5, pole[1] - 0.5, pole[0] + 0.5, pole[1] + 0.5]);
    { const u = mu1 - 5, v = lawnV + 0.9; if (w0 - v > 1.6 && ok([u - 1.5, v - 0.5, u + 1.5, v + 0.5])) add('sign', [u - 0.6, v - 0.6, u + 0.6, v + 0.6]); }
    const q2 = (r) => fr(r).map(r2); return { areas: areas.map((a) => Object.assign(a, { rect: q2(a.rect) })), stalls: stalls.map((s) => Object.assign(s, { rect: q2(s.rect) }, s.stripe ? { stripe: q2(s.stripe) } : {})), fences: fences.map((l) => l.map((p) => fp(p).map(r2))), gate: gate && { rect: q2(gate.rect), open: flip ? -1 : 1 }, problems };
  };
  L.spot = (o) => {
    const us = o.lot.map((p) => p[0]), all = o.building, b0 = Math.min(...all.map((r) => r[0])), b1 = Math.max(...all.map((r) => r[2])), v0 = o.main[1]; let best = null;
    for (const f of Q.FIREHOUSE.FRONT) for (let u = Math.ceil(Math.min(...us)); u + b1 - b0 <= Math.max(...us); u += 1) {
      const du = u - b0, dv = f - v0, mv = (r) => [r[0] + du, r[1] + dv, r[2] + du, r[3] + dv]; if (!all.every((r) => { const q = mv(r); return [[q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]], [q[0], (q[1] + q[3]) / 2], [q[2], (q[1] + q[3]) / 2]].every(([x, y], i) => inPoly(o.lot, x + (i === 0 || i === 3 || i === 4 ? -0.7 : 0.7), y + (i < 2 ? -0.7 : i < 4 ? 0.7 : 0))); })) continue;
      const got = L.carve(Object.assign({}, o, { tight: 0.4, building: all.map(mv), main: mv(o.main), bay: mv(o.bay), door: [o.door[0] + du, o.door[1] + dv] })), y = got.areas.find((a) => a.kind === 'training yard'), val = got.stalls.length * 2 + (y ? (y.rect[3] - y.rect[1]) * 1.5 : 0) - got.problems.length * 40 - Math.abs(f - 14) * 0.4 - Math.abs(u - (Math.min(...us) + Math.max(...us) - b1 + b0) / 2) * 0.05; if (!best || val > best.val) best = { val, at: [r2(du), r2(dv)] };
    }
    return best && best.at;
  };
})(typeof window !== 'undefined' ? window : globalThis);
