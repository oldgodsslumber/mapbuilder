/* Lays out a country airport's grounds on its lot, as areas (the rules: js/lot-rules.js Q.AIRPORT): the way in and the cars,
 * the walks, a green to watch the planes from, the pavement before every hangar, the taxiway and the runway behind it all, and
 * a fence round the airfield that the terminal and the hangars stand in. The buildings stand where the design has them;
 * everything else is measured from the terminal.
 *   airportCarve.carve(o)  { areas: [{ kind, rect, .. }], stalls, fences, gate, problems }
 *   airportCarve.spot(o)   where on the lot the airport fits: [du, dv], or null
 * o: { lot, building: [rect..], main: rect, door: [u, v], street: [[..]..], half }
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Q = MB.lotRules, L = (MB.airportCarve = {}), r2 = (v) => Math.round(v * 100) / 100;
  const off = (a, b, x, y) => { const X = b[0] - a[0], Y = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * X + (y - a[1]) * Y) / (X * X + Y * Y || 1))); return Math.hypot(a[0] + X * t - x, a[1] + Y * t - y); };
  const inPoly = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const holds = (P, r, e) => [[r[0] - e, r[1] - e], [r[2] + e, r[1] - e], [r[2] + e, r[3] + e], [r[0] - e, r[3] + e]].every((p) => inPoly(P, p[0], p[1]));

  L.carve = (o) => {
    const K = Q.AIRPORT, A = Q.STALL, X = o.main[0] - K.MAIN[0], Y = o.main[1] - K.MAIN[1], areas = [], stalls = [], problems = [], R = (r) => [r2(r[0] + X), r2(r[1] + Y), r2(r[2] + X), r2(r[3] + Y)];
    const add = (kind, r, more) => { areas.push(Object.assign({ kind, rect: r }, more)); return r; }, land = (kind, r, more) => { if (!holds(o.lot, r, 0.1)) { problems.push('no room for the ' + kind); return null; } return add(kind, r, more); };
    for (const r of o.building) add('building', r);
    // ---- the way in from the street
    const [d0, d1] = K.WAY, cu = (d0 + d1) / 2 + X, curb = (u, from) => { for (let v = from; v > from - 40; v -= 0.25) if (o.street.some((l) => l.some((a, i) => i + 1 < l.length && off(a, l[i + 1], u, v) < o.half))) return r2(v); return null; }, c0 = curb(cu, Y + 6);
    if (c0 == null) problems.push('no way in from the street'); add('driveway', [r2(d0 + X), c0 == null ? r2(Y) : c0, r2(d1 + X), r2(Y + K.LEVEL)]); add('aisle', R([d0, K.LEVEL, d1, K.ROAD[1]]));
    for (const a of K.AREAS) for (const at of a.at) land(a.kind, R(at), a.more);
    land('aisle', R(K.ROAD), { road: true });
    // ---- cars: a row each side of an aisle; the gaps in the row by the road are the way out to it, and the walk to the door
    for (const p of K.PARKING) {
      const [a0, b0, a1, b1] = R(p.at); if (!holds(o.lot, [a0, b0, a1, b1], 0.1)) { problems.push('no room for the cars'); continue; }
      const gaps = p.gaps.map(([a, b]) => [r2(a + X), r2(b + X)]); add('aisle', [a0, r2(b0 + A.d), a1, r2(b1 - A.d)], { cars: true }); add('aisle', [gaps[0][0], r2(b1 - A.d), gaps[0][1], r2(b1)], { cars: true });
      const row = (v, face, by) => {
        const runs = []; let s = a0 + 0.3; for (const q of (face < 0 ? gaps : []).slice().sort((a, b) => a[0] - b[0])) { runs.push([s, q[0] - 0.1]); s = q[1] + 0.1; } runs.push([s, a1 - 0.3]); let left = by == null ? 0 : p.accessible;
        for (const [s0, s1] of runs) {
          let u = s0, n = 0; const near = by != null && Math.abs(s0 - by) < 2; // (the stalls for whoever needs one: next to the walk to the door)
          while (u + A.w <= s1 + 0.01) { const q = near && left > 0 && u + A.w + Q.ACCESS.side <= s1 + 0.01; stalls.push(Object.assign({ rect: [r2(u), r2(v), r2(u + A.w), r2(v + A.d)], face: [0, face] }, q ? { accessible: true, stripe: [r2(u + A.w), r2(v), r2(u + A.w + Q.ACCESS.side), r2(v + A.d)] } : p.crew ? { crew: true } : {})); u += A.w + (q ? Q.ACCESS.side : 0); if (q) left--; n++; }
          if (n) add('parking', [r2(s0 - 0.1), r2(v), r2(s1 + 0.1), r2(v + A.d)]); // (paved to the end of the run, whatever is left over)
        }
      };
      row(b0, 1, null); row(b1 - A.d, -1, p.accessible ? gaps[1][1] + 0.1 : null);
    }
    add('front walk', R(K.FRONT)); for (const w of K.WALKS) add('path', R(w)); for (const w of K.CROSS) add('crosswalk', R(w));
    // ---- the fence: from wall to wall, and round the back of it all
    const fences = K.FENCE.map((l) => l.map(([u, v]) => [r2(u + X), r2(v + Y)])); if (!fences.every((l) => l.every((p) => inPoly(o.lot, p[0], p[1])))) problems.push('the fence runs off the lot');
    return { areas, stalls, fences, gate: { rect: [r2(K.GATE[0] + X), r2(K.GATE[1] + Y), r2(K.GATE[2] + X)] }, problems };
  };

  L.spot = (o) => {
    const K = Q.AIRPORT, us = o.lot.map((p) => p[0]), vs = o.lot.map((p) => p[1]), u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs), mv = (r, a, b) => [r[0] + a, r[1] + b, r[2] + a, r[3] + b], X0 = o.main[0] - K.MAIN[0], Y0 = o.main[1] - K.MAIN[1]; let best = null;
    const spare = Math.max(0, v1 - v0 - K.DEEP);
    for (let e = 0; e <= Math.max(0, (u1 - u0 - K.WIDE) / 2) + 1; e += 2) for (const s of e ? [1, -1] : [1]) for (const f of [0, 0.5, 1, 2, 4, 7].filter((f) => f <= spare + 1)) {
      const du = (u0 + u1 - K.WIDE) / 2 + s * e - X0, dv = v0 + f - Y0; if (!o.building.every((r) => holds(o.lot, mv(r, du, dv), 1))) continue;
      const got = L.carve(Object.assign({}, o, { building: o.building.map((r) => mv(r, du, dv)), main: mv(o.main, du, dv), door: [o.door[0] + du, o.door[1] + dv] })), val = got.areas.length + got.stalls.length * 0.2 - got.problems.length * 30 - e * 0.05 - f * 0.4; if (!best || val > best.val) best = { val, at: [r2(du), r2(dv)] };
    }
    return best && best.at;
  };
})(typeof window !== 'undefined' ? window : globalThis);
