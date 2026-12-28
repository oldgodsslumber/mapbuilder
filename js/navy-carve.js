/* Lays out the grounds of a Navy harbor base on its lot, as areas (the rules: js/lot-rules.js Q.NAVYBASE): the gate and its
 * search bay, the roads, the parade ground, the cars, the courses, the hill over the old bunker, the quay along the water
 * with its pier, small-boat dock, boat lift and fuel, towers at the corners and a fence round all of it that runs out into
 * the water. The buildings stand where the design has them; everything else is measured from the headquarters.
 *   navyCarve.carve(o)  { areas: [{ kind, rect, .. }], stalls, fences, gate, wall, problems }
 *   navyCarve.spot(o)   where on the lot the base fits, its quay at the water: [du, dv], or null
 * o: { lot, building: [rect..], main: rect, bay: rect, door: [u, v], street: [[..]..], half, h(u, v) }
 *   h: the land's own height over the sea there (none: the lot is nowhere near water)
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Q = MB.lotRules, L = (MB.navyCarve = {}), r2 = (v) => Math.round(v * 100) / 100;
  const off = (a, b, x, y) => { const X = b[0] - a[0], Y = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * X + (y - a[1]) * Y) / (X * X + Y * Y || 1))); return Math.hypot(a[0] + X * t - x, a[1] + Y * t - y); };
  const inPoly = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  // how far the lot runs either way along u at v, from u
  const across = (P, u, v) => { let a = -1e9, b = 1e9; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; if ((p[1] > v) === (q[1] > v)) continue; const x = p[0] + ((q[0] - p[0]) * (v - p[1])) / (q[1] - p[1]); if (x <= u) a = Math.max(a, x); else b = Math.min(b, x); } return [a, b]; };
  // the first v from v0 on where it is this deep at u, up to v1; null: it never is
  const deep = (h, u, v0, v1, d) => { for (let v = v0; v <= v1; v += 1) if (h(u, v) < -d) return v; return null; };

  L.carve = (o) => {
    const K = Q.NAVYBASE, A = Q.STALL, X = o.main[0] - K.HQ[0], Y = o.main[1] - K.HQ[1], areas = [], stalls = [], problems = [], R = (a, b, c, d) => [r2(a + X), r2(b + Y), r2(c + X), r2(d + Y)];
    const fits = (r, e = 0) => [[r[0] - e, r[1] - e], [r[2] + e, r[1] - e], [r[2] + e, r[3] + e], [r[0] - e, r[3] + e]].every((p) => inPoly(o.lot, p[0], p[1])), add = (kind, r, more) => { areas.push(Object.assign({ kind, rect: r }, more)); return r; };
    const land = (kind, r, more) => { if (!fits(r, 0.3)) { problems.push('no room for the ' + kind); return null; } return add(kind, r, more); };
    for (const r of o.building) add('building', r);
    // ---- where the quay's edge goes: as far back as the lot lets it, to where the water begins or a little past it
    const mid = X + K.PIER.at, back = Math.max(...o.lot.map((p) => p[1])), least = Y + K.QUAY.least, most = Math.max(least, back - 0.3); let wall = null;
    if (o.h) { const w = deep(o.h, mid, Y + 60, most + K.QUAY.near, 0.05); if (w != null) wall = Math.max(least, Math.min(most, w + 1.5)); }
    const wet = wall != null, edge = wet ? wall : most, [x0, x1] = across(o.lot, mid, Math.min(edge, most) - 1), W0 = r2(x0 + 0.3), W1 = r2(x1 - 0.3); if (!wet) problems.push('not on the water: no quay or pier');
    // ---- the way in: up to the canopy over the gate, past the barriers, onto the base road
    const cu = (K.GATE[0] + K.GATE[1]) / 2 + X, curb = (u, from) => { for (let v = from; v > from - 40; v -= 0.25) if (o.street.some((l) => l.some((a, i) => i + 1 < l.length && off(a, l[i + 1], u, v) < o.half))) return r2(v); return null; }, c0 = curb(cu, Y + 6);
    if (c0 == null) problems.push('no way in from the street'); const G0 = K.GATE[0] + X, G1 = K.GATE[1] + X;
    add('driveway', [r2(G0), c0 == null ? r2(Y) : c0, r2(G1), r2(Y + K.LEVEL)]); add('aisle', [r2(G0), r2(Y + K.LEVEL), r2(G1), r2(Y + 36)], { gate: true });
    for (const a of K.AREAS) land(a.kind, R(...a.at), a.more);
    // (the base road all the way across, the roads down to the water either side of the headquarters)
    land('aisle', R(...K.ROAD)); for (const u of K.DOWN) add('aisle', [r2(u[0] + X), r2(K.ROAD[3] + Y), r2(u[1] + X), r2(K.QUAY.road + Y)]);
    // ---- cars, in rows
    for (const p of K.PARKING) {
      const [a0, b0, a1, b1] = R(...p.at); if (!fits([a0, b0, a1, b1], 0.3)) { problems.push('no room for the cars'); continue; }
      add('aisle', [a0, r2(b0 + A.d), a1, r2(b1 - A.d)], { cars: true }); const e = p.way[0] + X, f = p.way[1] + X; add('aisle', [r2(e), r2(b1 - A.d), r2(f), r2(K.ROAD[1] + Y)], { cars: true });
      const row = (v, face, acc) => { let u = a0 + 0.4, n = 0; const rows = []; while (u + A.w <= a1 - 0.3) { if (face < 0 && u + A.w > e && u < f) { u = f + 0.1; continue; } const q = acc && n < p.accessible; stalls.push(Object.assign({ rect: [r2(u), r2(v), r2(u + A.w), r2(v + A.d)], face: [0, face] }, q ? { accessible: true, stripe: [r2(u + A.w), r2(v), r2(u + A.w + Q.ACCESS.side), r2(v + A.d)] } : {})); const l = rows[rows.length - 1]; if (l && Math.abs(l[1] - u) < 0.01) l[1] = u + A.w + (q ? Q.ACCESS.side : 0); else rows.push([u, u + A.w + (q ? Q.ACCESS.side : 0)]); u += A.w + (q ? Q.ACCESS.side : 0); n++; } for (const l of rows) add('parking', [r2(l[0]), r2(v), r2(l[1]), r2(v + A.d)]); };
      row(b0, 1, true); row(b1 - A.d, -1, false);
    }
    // ---- walks: to every front door
    add('front walk', [r2(o.main[0]), r2(o.main[1] - K.WALK), r2(o.main[2]), r2(o.main[1] - 0.02)]);
    for (const w of K.WALKS) add('path', R(...w));
    // ---- along the water: the quay, its wall, the pier and the rest
    if (wet) {
      add('quay', [W0, r2(Y + K.QUAY.from), W1, r2(edge)]); const h = o.h, P = K.PIER, dv = edge;
      add('pier', [r2(mid - P.w / 2), r2(dv), r2(mid + P.w / 2), r2(dv + P.l)]); { const d = -h(mid, dv + P.l - 6); if (d < P.deep) problems.push('shallow water at the end of the pier'); areas[areas.length - 1].depth = r2(d); }
      const D = K.DOCK, a = X + D.at[0]; add('dock walk', [r2(a), r2(dv + D.gang), r2(a + D.w), r2(dv + D.l)]); for (const v of D.fingers) add('dock finger', [r2(a + D.w), r2(dv + v), r2(X + D.at[1]), r2(dv + v + D.f)]); add('gangway', [r2(a + D.w / 2 - 0.75), r2(dv - 0.2), r2(a + D.w / 2 + 0.75), r2(dv + D.gang + 1)]);
      const T = K.LIFT; for (const s of [0, 1]) add('lift pier', [r2(X + T.at[s]), r2(dv), r2(X + T.at[s] + T.w), r2(dv + T.l)]); add('boat lift', [r2(X + T.at[0]), r2(dv + T.gantry), r2(X + T.at[1] + T.w), r2(dv + T.gantry + T.deep)]);
      add('fuel point', [r2(X + K.FUEL.at[0]), r2(dv - K.FUEL.d), r2(X + K.FUEL.at[1]), r2(dv - 0.6)]);
      add('floating barrier', [W0, r2(dv), W1, r2(dv + K.BOOM)], { line: [[W0 + 1.5, r2(dv + 3)], [W0 + 3, r2(dv + K.BOOM - 8)], [r2(W0 + 14), r2(dv + K.BOOM)], [r2(W1 - 14), r2(dv + K.BOOM)], [W1 - 3, r2(dv + K.BOOM - 8)], [W1 - 1.5, r2(dv + 3)]], gap: [r2(mid - 44), r2(mid - 14)] });
    }
    // ---- a tower in every corner, the fence round the land and out past the quay's edge
    const F = K.FENCE, line = [], T = K.TOWER, front = (u) => { let v = Y - 6; while (v < Y + 20 && !inPoly(o.lot, u, v)) v += 0.1; return v; };
    const fl = r2(across(o.lot, mid, Y + 20)[0] + F.in), fr = r2(across(o.lot, mid, Y + 20)[1] - F.in), fv = r2(Math.max(front(fl), front(fr), front(cu)) + F.in), end = wet ? edge : back - F.in, g0 = r2(G0 - 0.4), g1 = r2(G1 + 0.4); void line;
    const l1 = r2(across(o.lot, mid, Math.min(edge, most) - 1)[0] + F.in), l2 = r2(across(o.lot, mid, Math.min(edge, most) - 1)[1] - F.in);
    const fences = wet ? [[[l1, r2(end)], [fl, fv], [g0, fv]], [[g1, fv], [fr, fv], [l2, r2(end)]]] : [[[g0, fv], [fl, fv], [l1, r2(end)], [l2, r2(end)], [fr, fv], [g1, fv]].reverse()];
    if (wet) for (const [u, s] of [[l1, -1], [l2, 1]]) add('fence end', [r2(u - 0.1), r2(end), r2(u + 0.1), r2(end + F.out)], { side: s });
    for (const [u, v] of [[fl + 0.9, fv + 1.9], [fr - 1.9 - T, fv + 1.9], [l1 + 0.9, end - 1.2 - T], [l2 - 1.9 - T, end - 1.2 - T]]) add('watch tower', [r2(u), r2(v), r2(u + T), r2(v + T)], { sea: v > Y + 60 });
    return { areas, stalls, fences, gate: { rect: [g0, fv, g1], leaf: r2((g1 - g0) / 2) }, wall: wet ? r2(edge) : null, problems };
  };

  L.spot = (o) => {
    const K = Q.NAVYBASE, us = o.lot.map((p) => p[0]), vs = o.lot.map((p) => p[1]), u0 = Math.min(...us), u1 = Math.max(...us), b0 = Math.min(...o.building.map((r) => r[0])), v0 = Math.min(...vs), mv = (r, a, b) => [r[0] + a, r[1] + b, r[2] + a, r[3] + b]; let best = null;
    const X0 = o.main[0] - K.HQ[0], Y0 = o.main[1] - K.HQ[1], mid = (u0 + u1) / 2 - K.WIDE / 2; void b0;
    for (let e = 0; e <= Math.max(0, (u1 - u0 - K.WIDE) / 2) + 1; e += 1) for (const s of e ? [1, -1] : [1]) for (const f of [0, 0.5, 1, 2, 3, 4, 6, 8]) {
      const du = mid + s * e - X0, dv = v0 + f - Y0; if (!o.building.every((r) => { const q = mv(r, du, dv); return [[q[0] - 1, q[1] - 1], [q[2] + 1, q[1] - 1], [q[2] + 1, q[3] + 1], [q[0] - 1, q[3] + 1]].every((p) => inPoly(o.lot, p[0], p[1])); })) continue;
      const got = L.carve(Object.assign({}, o, { building: o.building.map((r) => mv(r, du, dv)), main: mv(o.main, du, dv), bay: mv(o.bay, du, dv), door: [o.door[0] + du, o.door[1] + dv] })), val = got.areas.length + got.stalls.length * 0.2 + (got.wall != null ? 60 : 0) - got.problems.length * 30 - e * 0.05 - f * 0.4; if (!best || val > best.val) best = { val, at: [r2(du), r2(dv)] };
    }
    return best && best.at;
  };
})(typeof window !== 'undefined' ? window : globalThis);
