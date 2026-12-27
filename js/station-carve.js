/* Lays out the grounds of a police station on its lot, as areas (the rules: js/lot-rules.js Q.STATION): visitors' parking
 * and the flag before it, one drive in from the street that runs on through a gate to the closed bay's doors, and the
 * cruisers' own yard behind it all, a fence round it.
 *   stationCarve.carve(o)  { areas: [{ kind, rect, .. }], stalls, fences: [[[u, v]..]..], gate, problems }
 *   stationCarve.spot(o)   where on the lot the station leaves the most of all that: [du, dv], or null
 * o as js/campus-carve.js's, and: main [u0, v0, u1, v1] the station itself; bay the closed bay beside it, its doors to
 * the front.
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Q = MB.lotRules, L = (MB.stationCarve = {}), r2 = (v) => Math.round(v * 100) / 100;
  const off = (a, b, x, y) => { const X = b[0] - a[0], Y = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * X + (y - a[1]) * Y) / (X * X + Y * Y || 1))); return Math.hypot(a[0] + X * t - x, a[1] + Y * t - y); };
  const inPoly = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };

  L.carve = (o0) => {
    // (worked out with the bay on the right; turned over, and back again, where it is on the left)
    const left = o0.bay[0] + o0.bay[2] < o0.main[0] + o0.main[2], fr = (r) => (left ? [-r[2], r[1], -r[0], r[3]] : r), fp = (p) => (left ? [-p[0], p[1]] : p), o = left ? Object.assign({}, o0, { main: fr(o0.main), bay: fr(o0.bay), building: o0.building.map(fr), door: fp(o0.door), lot: o0.lot.map(fp), street: o0.street.map((l) => l.map(fp)) }) : o0;
    const K = Q.STATION, A = Q.STALL, [mu0, mv0, mu1, mv1] = o.main, bay = o.bay, door = o.door[0], areas = [], problems = [], stalls = [], fences = [], add = (kind, r, more) => { if (r[2] - r[0] > 0.2 && r[3] - r[1] > 0.2) areas.push(Object.assign({ kind, rect: r }, more)); return r; };
    const m = o.tight || 0, ok = (r, e = 0) => { const q = [r[0] - e - m, r[1] - e - m, r[2] + e + m, r[3] + e + m], nu = Math.ceil((q[2] - q[0]) / 3), nv = Math.ceil((q[3] - q[1]) / 3); for (let i = 0; i <= nu; i++) for (const v of [q[1], q[3]]) if (!inPoly(o.lot, q[0] + ((q[2] - q[0]) * i) / nu, v)) return false; for (let j = 0; j <= nv; j++) for (const u of [q[0], q[2]]) if (!inPoly(o.lot, u, q[1] + ((q[3] - q[1]) * j) / nv)) return false; return true; };
    const curb = (u, from) => { for (let v = from; v > from - 40; v -= 0.25) if (o.street.some((l) => l.some((a, i) => i + 1 < l.length && off(a, l[i + 1], u, v) < o.half))) return v; return null; };
    for (const r of o.building) add('building', r);
    // ---- before it: a lawn, the walk along the cars, the visitors' cars, the aisle they back into
    const mid = (bay[0] + bay[2]) / 2, d0 = mid - A.aisle / 2, d1 = mid + A.aisle / 2, gv = mv0 + K.GATE, w1 = mv0 - K.LAWN, w0 = w1 - Q.WALK.path, s0 = w0 - A.d, a0 = s0 - A.aisle, half = K.PATH / 2;
    let u0 = mu0; while (u0 < door - half - 4 && !ok([u0, a0, d1, w1], 0.4)) u0 += 1; const front = ok([u0, a0, d1, w1], 0.4) && u0 < door - half, lane = front ? a0 : gv, e = curb(mid, lane);
    if (e == null) problems.push('no way in from the street to the bay'); else add('driveway', [d0, e, d1, lane]);
    if (front) {
      add('aisle', [d0, a0, d1, gv]); const row = (s) => { // (out from the walk to the door, the one nearest it for those who need it)
        let u = door + s * half, n = 0; const end = s > 0 ? d0 - 1 : u0, put = (w, f) => { const r = s > 0 ? [u, s0, u + w, w0] : [u - w, s0, u, w0]; if (s > 0 ? r[2] > end : r[0] < end) return false; f(r); u += s * w; n++; return true; }, from = u; let stripe = null; put(Q.ACCESS.side, (r) => (stripe = r));
        put(A.w, (r) => stalls.push({ rect: r, face: [0, 1], accessible: true, stripe })); while (n < K.VISIT + 2 && put(A.w, (r) => stalls.push({ rect: r, face: [0, 1] }))); add('parking', s > 0 ? [from, s0, u, w0] : [u, s0, from, w0]); return u; };
      const x0 = row(-1); row(1); add('aisle', [Math.max(u0, x0 - 0.8), a0, d0, s0]); add('front walk', [Math.max(u0, x0 - 0.8), w0, d0 - 0.8, w1]); add('lawn', [Math.max(u0, x0 - 0.8), w1, mu1, mv0]);
      add('path', [door - half, w1, door + half, mv0 - K.STOOP]); add('path', [door - half, s0, door + half, w0]); add('crosswalk', [door - half, a0, door + half, s0]); const c = curb(door, a0); if (c != null) add('path', [door - half, c, door + half, a0]);
    } else { problems.push('no room for visitors to park'); add('front walk', [mu0, mv0 - Q.WALK.front, mu1, mv0]); const c = curb(door, mv0); if (c != null) add('path', [door - half, c, door + half, mv0 - Q.WALK.front]); }
    // ---- through the gate: the ground before the bay, a lane by its far side, the yard behind
    let r1 = null; for (const w of [5.6, 4.2]) if (r1 == null && ok([bay[2], gv, bay[2] + 0.8 + w, mv1], 1)) r1 = bay[2] + 0.8 + w; const l0 = bay[2] + 0.8, R = r1 == null ? bay[2] + 0.3 : r1; add('gate court', [mu1 + 0.3, gv, R, bay[1]]);
    let yard = null; const y0 = mv1 + K.BACK; if (r1 != null) for (const two of [true, false]) for (const n of [14, 12, 10, 8, 6]) {
      if (yard) break; const x = Math.min(l0 - 0.6 - n * A.w, mu0 + (mu1 - mu0) * 0.24), a = y0 + (two ? A.d : 0), q = [x, y0, R, a + A.aisle + A.d]; if (!ok(q, 1.1)) continue; yard = { q, a, n, two };
    }
    if (yard) {
      const { q, a, two } = yard, b = a + A.aisle; add('gate court', [l0, bay[1], R, a]); add('cruiser yard', q); add('side walk', [q[0] + 0.4, mv1 + 0.3, bay[2], mv1 + 0.3 + Q.WALK.path]);
      let u = l0 - 0.6; const back = [], near = []; while (u - A.w >= q[0] + 0.2) { back.push([u - A.w, b, u, b + A.d]); u -= A.w; } u = bay[2]; if (two) while (near.length < K.NEAR && u - A.w > q[0] + 6) { near.push([u - A.w, y0, u, y0 + A.d]); u -= A.w; }
      for (const r of back) stalls.push({ rect: r, face: [0, 1], own: true }); for (const r of near) stalls.push({ rect: r, face: [0, -1], own: true });
      const bin = [(l0 + R - Q.BINS.w) / 2, b + A.d - Q.BINS.d, (l0 + R + Q.BINS.w) / 2, b + A.d]; add('dumpsters', bin, { face: [0, -1] });
      const f0 = q[0] - 0.7, f1 = R + 0.7, f2 = q[3] + 0.7; fences.push(f0 >= mu0 ? [[f0, mv1], [f0, f2], [f1, f2], [f1, gv], [d1 + 0.2, gv]] : [[mu0, mv1 - 0.6], [f0, mv1 - 0.6], [f0, f2], [f1, f2], [f1, gv], [d1 + 0.2, gv]]);
    } else { problems.push('no room behind for a yard for the cruisers'); fences.push([[bay[2], bay[1] + 0.3], [R + 0.4, bay[1] + 0.3], [R + 0.4, gv], [d1 + 0.2, gv]]); }
    fences.push([[d0 - 0.2, gv], [mu1, gv]]); const gate = [d0 - 0.2, gv, d1 + 0.2, gv];
    // ---- the flag off the front corner, clear of the windows; the station's sign by the way in
    const pole = [[mu0 - 3, mv0 - 1.6], [u0 + 1, w1 + 1]].find((p) => ok([p[0] - 0.7, p[1] - 0.7, p[0] + 0.7, p[1] + 0.7])); if (pole) add('flagpole', [pole[0] - 0.5, pole[1] - 0.5, pole[0] + 0.5, pole[1] + 0.5]);
    if (front) { const u = d0 - 5, c = curb(u, a0), v = c == null ? null : Math.max(c + 1, (c + a0) / 2); if (v != null && a0 - v > 0.7) add('sign', [u - 0.6, v - 0.6, u + 0.6, v + 0.6]); }
    const q2 = (r) => fr(r).map(r2); return { areas: areas.map((a) => Object.assign(a, { rect: q2(a.rect) })), stalls: stalls.map((s) => Object.assign(s, { rect: q2(s.rect) }, s.stripe ? { stripe: q2(s.stripe) } : {})), fences: fences.map((l) => l.map((p) => fp(p).map(r2))), gate: { rect: q2(gate), open: left ? -1 : 1 }, problems };
  };
  L.spot = (o) => {
    const us = o.lot.map((p) => p[0]), all = o.building, b0 = Math.min(...all.map((r) => r[0])), b1 = Math.max(...all.map((r) => r[2])), v0 = o.main[1]; let best = null;
    for (const f of Q.STATION.FRONT) for (let u = Math.ceil(Math.min(...us)); u + b1 - b0 <= Math.max(...us); u += 1) {
      const du = u - b0, dv = f - v0, mv = (r) => [r[0] + du, r[1] + dv, r[2] + du, r[3] + dv]; if (!all.every((r) => { const q = mv(r); return [[q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]], [q[0], (q[1] + q[3]) / 2], [q[2], (q[1] + q[3]) / 2]].every(([x, y], i) => inPoly(o.lot, x + (i === 0 || i === 3 || i === 4 ? -0.7 : 0.7), y + (i < 2 ? -0.7 : i < 4 ? 0.7 : 0))); })) continue;
      const got = L.carve(Object.assign({}, o, { tight: 0.5, building: all.map(mv), main: mv(o.main), bay: mv(o.bay), door: [o.door[0] + du, o.door[1] + dv] })), val = got.stalls.length * 3 - got.problems.length * 40 - f * 0.4 - Math.abs(u - (Math.min(...us) + Math.max(...us) - b1 + b0) / 2) * 0.05; if (!best || val > best.val) best = { val, at: [r2(du), r2(dv)] };
    }
    return best && best.at;
  };
})(typeof window !== 'undefined' ? window : globalThis);
