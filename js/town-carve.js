/* Lays out the grounds of a town hall on its lot, as areas (the rules: js/lot-rules.js Q.TOWNHALL): a walk straight up
 * from the street to its porch, a lawn each side of that with the flag on one and a memorial on the other, and where the lot
 * is large enough a drive by one side to parking behind it.
 *   townCarve.carve(o)  { areas: [{ kind, rect, .. }], stalls, problems }
 *   townCarve.spot(o)   where on the lot the hall leaves the most of all that: [du, dv], or null
 * o as js/campus-carve.js's: the hall's outline as rectangles, its door to the front.
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Q = MB.lotRules, L = (MB.townCarve = {}), r2 = (v) => Math.round(v * 100) / 100;
  const off = (a, b, x, y) => { const X = b[0] - a[0], Y = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * X + (y - a[1]) * Y) / (X * X + Y * Y || 1))); return Math.hypot(a[0] + X * t - x, a[1] + Y * t - y); };
  const inPoly = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const bounds = (l) => [Math.min(...l.map((r) => r[0])), Math.min(...l.map((r) => r[1])), Math.max(...l.map((r) => r[2])), Math.max(...l.map((r) => r[3]))];

  // (worked out with the drive on the right; the other way over where that leaves more room to park)
  const one = (o0, flip) => {
    const fr = (r) => (flip ? [-r[2], r[1], -r[0], r[3]] : r), fp = (p) => (flip ? [-p[0], p[1]] : p), o = { lot: o0.lot.map(fp), building: o0.building.map(fr), door: fp(o0.door), street: o0.street.map((l) => l.map(fp)), half: o0.half, tight: o0.tight };
    const K = Q.TOWNHALL, A = Q.STALL, [mu0, mv0, mu1, mv1] = bounds(o.building), porch = K.PORCH(mu1 - mu0), door = o.door[0], areas = [], problems = [], stalls = [], add = (kind, r, more) => { if (r[2] - r[0] > 0.2 && r[3] - r[1] > 0.2) areas.push(Object.assign({ kind, rect: r }, more)); return r; };
    const m = o.tight || 0, ok = (r, e = 0) => { const q = [r[0] - e - m, r[1] - e - m, r[2] + e + m, r[3] + e + m], nu = Math.ceil((q[2] - q[0]) / 3), nv = Math.ceil((q[3] - q[1]) / 3); for (let i = 0; i <= nu; i++) for (const v of [q[1], q[3]]) if (!inPoly(o.lot, q[0] + ((q[2] - q[0]) * i) / nu, v)) return false; for (let j = 0; j <= nv; j++) for (const u of [q[0], q[2]]) if (!inPoly(o.lot, u, q[1] + ((q[3] - q[1]) * j) / nv)) return false; return true; };
    const curb = (u, from) => { for (let v = from; v > from - 60; v -= 0.25) if (o.street.some((l) => l.some((a, i) => i + 1 < l.length && off(a, l[i + 1], u, v) < o.half))) return v; return null; };
    for (const r of o.building) add('building', r);
    // ---- before it: the paving the porch stands on, the walk to the street, the lawns
    const half = K.PATH / 2, w0 = mv0 - K.STOOP; add('front walk', [door - porch, w0, door + porch, mv0 - 0.02]); const c = curb(door, w0); if (c != null && w0 - c > 0.3) add('path', [door - half, c, door + half, w0]); else if (c == null) problems.push('no walk from the street to the door');
    let v0 = Math.max(...[mu0 + 1, mu1 - 1].map((u) => curb(u, mv0)).map((v) => (v == null ? mv0 - 6 : v))) + 2.6; while (v0 < mv0 - 1 && !ok([mu0 + 0.4, v0, mu1 - 0.4, v0 + 0.5])) v0 += 0.25;
    const lawns = [[mu0, v0, door - porch - 0.1, mv0 - 0.1], [door + porch + 0.1, v0, mu1, mv0 - 0.1]].filter((r) => r[2] - r[0] > 2 && r[3] - r[1] > 2); for (const r of lawns) add('lawn', r);
    const mid = Math.min(w0 + 0.6, (v0 + mv0 - 1.6) / 2 + 0.4), spots = lawns.map((r) => (r[0] < door ? [Math.max(r[0] + 1.6, door - porch - 2.6), mid] : [Math.min(r[2] - 1.6, door + porch + 2.6), mid]));
    spots.forEach(([u, v], i) => { const e = i ? 0.7 : 0.5; if (v - e > v0 - 0.4 && v + e < mv0 - 1.7) add(i ? 'memorial' : 'flagpole', [u - e * (i ? 1.6 : 1), v - e, u + e * (i ? 1.6 : 1), v + e]); });
    // ---- a drive by its side to the cars behind it
    const y0 = mv1 + K.BACK, rows = y0 + A.aisle + A.d; let lane = null; for (const w of K.LANE) if (!lane && ok([mu1 + K.SIDE, mv0, mu1 + K.SIDE + w, rows], 0.2)) lane = [mu1 + K.SIDE, mu1 + K.SIDE + w]; const e = lane && curb((lane[0] + lane[1]) / 2, mv0); if (e == null) lane = null;
    if (lane) {
      let u0 = mu0; while (u0 < lane[0] - 8 && !ok([u0, y0, lane[1], rows], 0.2)) u0 += 0.5; while (u0 > mu0 - 8 && ok([u0 - 0.5, y0, lane[1], rows], 0.7)) u0 -= 0.5; const s0 = y0 + A.aisle, bins = [lane[1] - 0.3 - Q.BINS.w, s0 + A.d - Q.BINS.d, lane[1] - 0.3, s0 + A.d], from = bins[0] - 0.5, n = Math.max(0, Math.min(K.CARS, Math.floor((from - u0 - 0.3 - Q.ACCESS.side) / A.w))), side = from - n * A.w - Q.ACCESS.side;
      if (n >= 4) {
        add('driveway', [lane[0], e, lane[1], mv0]); add('aisle', [lane[0], mv0, lane[1], y0]); add('aisle', [side - 0.3, y0, lane[1], s0]); add('dumpsters', bins, { face: [0, -1] }); add('side walk', [mu0 + 1, mv1 + 0.3, mu1, mv1 + 0.3 + Q.WALK.path]);
        for (let i = 0; i < n; i++) stalls.push(Object.assign({ rect: [from - A.w * (i + 1), s0, from - A.w * i, rows], face: [0, 1] }, i === n - 1 ? { accessible: true, stripe: [side, s0, side + Q.ACCESS.side, rows] } : {})); add('parking', [side, s0, from, rows]);
      }
    }
    const q2 = (r) => fr(r).map(r2); return { areas: areas.map((a) => Object.assign(a, { rect: q2(a.rect) })), stalls: stalls.map((s) => Object.assign(s, { rect: q2(s.rect) }, s.stripe ? { stripe: q2(s.stripe) } : {})), problems };
  };
  L.carve = (o) => { const a = one(o, false), b = one(o, true); return b.stalls.length > a.stalls.length ? b : a; };
  L.spot = (o) => {
    const us = o.lot.map((p) => p[0]), all = o.building, [b0, v0, b1] = bounds(all), a = Math.min(...us), z = Math.max(...us); let best = null;
    for (const f of Q.TOWNHALL.FRONT) for (let u = Math.ceil(a * 2) / 2; u + b1 - b0 <= z; u += 0.5) {
      const du = u - b0, dv = f - v0, mv = (r) => [r[0] + du, r[1] + dv, r[2] + du, r[3] + dv]; if (!all.every((r) => { const q = mv(r); return [[q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]], [q[0], (q[1] + q[3]) / 2], [q[2], (q[1] + q[3]) / 2]].every(([x, y], i) => inPoly(o.lot, x + (i === 0 || i === 3 || i === 4 ? -0.7 : 0.7), y + (i < 2 ? -0.7 : i < 4 ? 0.7 : 0))); })) continue;
      const got = L.carve(Object.assign({}, o, { tight: 0.3, building: all.map(mv), door: [o.door[0] + du, o.door[1] + dv] })), val = got.stalls.length * 2 - got.problems.length * 40 - Math.abs(f - 11) * 0.6 - Math.abs(u - (a + z - b1 + b0) / 2) * 0.12; if (!best || val > best.val) best = { val, at: [r2(du), r2(dv)] };
    }
    return best && best.at;
  };
})(typeof window !== 'undefined' ? window : globalThis);
