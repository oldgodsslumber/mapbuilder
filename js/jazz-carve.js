/* Lays out the grounds of Jazz Age (js/jazz-design.js) on its lot, as areas (the rules: js/lot-rules.js Q.JAZZ): the house
 * on the sidewalk with only its own paving under the galleries before it, a courtyard in its side, parking beside it and
 * behind it, a yard for the dock. On a tighter lot the parking beside it goes, a row at a time, then the parking behind.
 *   jazzCarve.carve(o)  { areas: [{ kind, rect, .. }], stalls, problems }
 *   jazzCarve.spot(o)   where on the lot the house leaves the most of all that: [du, dv], or null
 * o as js/campus-carve.js's: the house's outline as rectangles, its door to the front. u across, v back from the street.
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Q = MB.lotRules, J = (MB.jazzCarve = {}), r2 = (v) => Math.round(v * 100) / 100;
  const off = (a, b, x, y) => { const X = b[0] - a[0], Y = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * X + (y - a[1]) * Y) / (X * X + Y * Y || 1))); return Math.hypot(a[0] + X * t - x, a[1] + Y * t - y); };
  const inPoly = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const bounds = (l) => [Math.min(...l.map((r) => r[0])), Math.min(...l.map((r) => r[1])), Math.max(...l.map((r) => r[2])), Math.max(...l.map((r) => r[3]))];

  J.carve = (o) => {
    const K = Q.JAZZ, A = Q.STALL, X = Q.ACCESS, t = o.tight || 0, [mu0, mv0, mu1, mv1] = bounds(o.building), areas = [], stalls = [], problems = [];
    const add = (kind, r, more) => { if (r[2] - r[0] > 0.2 && r[3] - r[1] > 0.2) areas.push(Object.assign({ kind, rect: r }, more)); };
    const ok = (r, e = 0) => { const q = [r[0] - e - t, r[1] - e - t, r[2] + e + t, r[3] + e + t], nu = Math.ceil((q[2] - q[0]) / 4), nv = Math.ceil((q[3] - q[1]) / 4); for (let i = 0; i <= nu; i++) for (const v of [q[1], q[3]]) if (!inPoly(o.lot, q[0] + ((q[2] - q[0]) * i) / nu, v)) return false; for (let j = 0; j <= nv; j++) for (const u of [q[0], q[2]]) if (!inPoly(o.lot, u, q[1] + ((q[3] - q[1]) * j) / nv)) return false; return true; };
    const curb = (u, from) => { for (let v = from; v > from - 60; v -= 0.25) if (o.street.some((l) => l.some((a, i) => i + 1 < l.length && off(a, l[i + 1], u, v) < o.half))) return v; return null; };
    for (const r of o.building) add('building', r);
    // ---- the paving under the galleries and the marquee, wall to wall
    const f0 = mv0 - K.BANQUETTE; add('front walk', [mu0, f0, mu1, mv0 - 0.02]);
    // ---- the courtyard: a fountain in the middle, a tree at each back corner, tables, a gate in its wall
    const C = [mu0 + K.COURT[0], mv0 + K.COURT[1], mu0 + K.COURT[2], mv0 + K.COURT[3]], cu = (C[0] + C[2]) / 2, cv = (C[1] + C[3]) / 2; add('courtyard', [C[0] + 0.02, C[1] + 0.02, C[2], C[3] - 0.02]);
    add('court fountain', [cu - 1.5, cv - 1.5, cu + 1.5, cv + 1.5]);
    // ---- beside the house: a walk along it, then a way back from the street with stalls on one side of it, both or neither
    const w0 = mu1 + 0.02, a0 = mu1 + K.WALK, back = mv1 + K.BACK, YARD = [A.aisle + A.d, A.aisle, 5.6]; let S = null;
    for (const [rows, u0, u1, end] of [[2, a0 + A.d, a0 + A.d + A.aisle, a0 + 2 * A.d + A.aisle], [1, a0, a0 + A.aisle, a0 + A.aisle + A.d], [0, a0, a0 + K.LANE, a0 + K.LANE], [0, a0 - 0.6, a0 - 0.6 + K.TIGHT, a0 - 0.6 + K.TIGHT]]) { if (S) break; const y = YARD.find((h) => ok([mu0 + 1, back, end, back + h], 0.25)), c = curb((u0 + u1) / 2, mv0); if (y == null || c == null || !ok([w0, f0 + 0.3, end, back], 0.25)) continue; S = { rows, u0, u1, end, c, y, staff: y === YARD[0] }; }
    const left = ok([mu0 - K.SIDE, f0, mu0, mv1 + 0.3], 0.1); if (left) add('side walk', [mu0 - K.SIDE, f0, mu0 - 0.02, mv1 + 0.3]);
    if (!S) problems.push('no way round to the dock');
    else {
      const end = back + (S.staff ? A.aisle : S.y), wall = S.rows || S.u0 >= a0 ? a0 : S.u0, m = X.side / 2; add('side walk', [w0, f0, wall, back]); add('driveway', [S.u0, S.c, S.u1, mv0]); add('aisle', [S.u0, mv0, S.u1, back]);
      // (the guests' stalls: by the wall two for whoever needs one, next to the hotel's own door)
      const row = (u0, u1, f, gap) => {
        const lo = f0 + 1.2, hi = mv1 - 1, got = [], put = (v, wide, dir, more) => { const r = dir > 0 ? [u0, v, u1, v + wide] : [u0, v - wide, u1, v]; if (r[1] < lo || r[3] > hi) return null; got.push(r); stalls.push(Object.assign({ rect: r, face: [f, 0] }, more)); return dir > 0 ? r[3] : r[1]; };
        if (gap == null) { const n = Math.floor((hi - lo) / A.w); for (let i = 0, v = lo + ((hi - lo) % A.w) / 2; i < n; i++) v = put(v, A.w, 1); } else for (const dir of [1, -1]) { let v = put(gap + dir * m, X.w, dir, { accessible: true, stripe: dir > 0 ? [u0, gap, u1, gap + m] : [u0, gap - m, u1, gap] }), n = 1; while (v != null) { if (n === 6) { const r = dir > 0 ? [u0, v, u1, v + 1.5] : [u0, v - 1.5, u1, v]; if (r[1] < lo + A.w || r[3] > hi - A.w) break; add('planter', r); v += dir * 1.5; n = 0; } v = put(v, A.w, dir); n++; } }
        if (got.length) add('parking', bounds(got));
      }, gap = mv0 + K.DOOR;
      if (S.rows > 1) { row(a0, a0 + A.d, 1, gap); row(S.u1, S.end, -1, null); } else if (S.rows) row(S.u1, S.end, -1, gap);
      for (const [u0, u1] of S.rows > 1 ? [[a0, a0 + A.d], [S.u1, S.end]] : S.rows ? [[S.u1, S.end]] : []) add('planter', [u0, f0, u1, f0 + 1.15], { low: true });
      // ---- the yard behind: the dock, the bins, the staff's cars, a lamp or two
      let l = mu0 + 1; while (l > mu0 - 5 && ok([l - 0.5, back, S.end, back + S.y], 0.25)) l -= 0.5;
      const d = mu0 + K.DOCK, bins = [l + 0.3, end + (S.staff ? 0 : -Q.BINS.d), l + 0.3 + Q.BINS.w, end + (S.staff ? Q.BINS.d : 0)];
      add('aisle', [S.staff ? l : bins[2] + 0.4, back, S.end, end]); add('loading', [d - 2.2, mv1 + 0.02, d + 2.2, back], { face: [0, -1] }); add('side walk', [left ? mu0 - K.SIDE : mu0, mv1 + 0.3, d - 2.3, back]); add('side walk', [d + 2.3, mv1 + 0.02, w0 - 0.02, back]);
      add('dumpsters', bins, { face: S.staff ? [0, -1] : [1, 0] }); const from = bins[2] + 1;
      if (S.staff) { const n = Math.floor((S.end - 0.4 - from) / A.w); for (let i = 0; i < n; i++) stalls.push({ rect: [from + i * A.w, end, from + (i + 1) * A.w, end + A.d], face: [0, 1], staff: true }); if (n > 0) add('parking', [from, end, from + n * A.w, end + A.d]); }
      for (let i = 0; i < 3; i++) { let u = from + ((i + 0.5) * (S.end - 1 - from)) / 3; if (S.staff) u = from + Math.round((u - from) / A.w) * A.w; const v = S.staff ? end + A.d + 0.16 : end + 0.13; if (ok([u - 0.13, v - 0.13, u + 0.13, v + 0.13])) add('yard lamp', [u - 0.13, v - 0.13, u + 0.13, v + 0.13], { face: [0, -1] }); }
    }
    return { areas: areas.map((a) => Object.assign(a, { rect: a.rect.map(r2) })), stalls: stalls.map((s) => Object.assign(s, { rect: s.rect.map(r2) }, s.stripe ? { stripe: s.stripe.map(r2) } : {})), problems, rows: S ? S.rows : -1 };
  };
  const worth = (x) => x.stalls.length + x.areas.filter((a) => a.kind === 'side walk').length * 0.2 - x.problems.length * 60;
  J.spot = (o) => {
    const [b0, v0, b1, v1] = bounds(o.building), us = o.lot.map((p) => p[0]), a = Math.min(...us), z = Math.max(...us); let best = null;
    for (const f of Q.JAZZ.FRONT) for (let u = Math.ceil(a * 2) / 2; u <= z - b1 + b0; u += 0.5) {
      const du = u - b0, dv = f - v0, box = [u, f - Q.JAZZ.BANQUETTE, u + b1 - b0, f + v1 - v0], in2 = (x, y) => inPoly(o.lot, x, y); if (![[box[0] - 0.4, box[1] - 0.1], [box[2] + 0.4, box[1] - 0.1], [box[2] + 0.4, box[3] + 0.4], [box[0] - 0.4, box[3] + 0.4]].every((p) => in2(...p))) continue;
      const got = J.carve(Object.assign({}, o, { tight: 0.1, building: o.building.map((r) => [r[0] + du, r[1] + dv, r[2] + du, r[3] + dv]), door: [o.door[0] + du, o.door[1] + dv] })), val = worth(got) - (u - a) * 0.02 - f * 0.4; if (!best || val > best.val) best = { val, at: [r2(du), r2(dv)] };
    }
    return best && best.at;
  };
})(typeof window !== 'undefined' ? window : globalThis);
