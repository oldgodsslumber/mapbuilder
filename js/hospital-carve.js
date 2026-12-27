/* Lays out the grounds of a hospital on its lot, as areas (the rules: js/lot-rules.js Q.HOSPITAL): a lane before the front
 * doors to be set down in, the visitors' cars between it and the street, a road by the emergency end with a covered bay for
 * the ambulances, and behind it the loading dock, the staff's cars and a place for a helicopter to land; a garden where
 * there is ground left over at the other end.
 *   hospitalCarve.carve(o)  { areas: [{ kind, rect, .. }], stalls, fences, gate, problems }
 *   hospitalCarve.spot(o)   where on the lot the hospital leaves the most of all that: [du, dv], or null
 * o as js/station-carve.js's: main the hospital, bay the emergency wing at one end of it.
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Q = MB.lotRules, L = (MB.hospitalCarve = {}), r2 = (v) => Math.round(v * 100) / 100;
  const off = (a, b, x, y) => { const X = b[0] - a[0], Y = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * X + (y - a[1]) * Y) / (X * X + Y * Y || 1))); return Math.hypot(a[0] + X * t - x, a[1] + Y * t - y); };
  const inPoly = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };

  L.carve = (o0) => {
    // (worked out with the emergency wing on the right; turned over, and back again, where it is on the left)
    const flip = o0.bay[0] + o0.bay[2] < o0.main[0] + o0.main[2], fr = (r) => (flip ? [-r[2], r[1], -r[0], r[3]] : r), fp = (p) => (flip ? [-p[0], p[1]] : p), o = flip ? Object.assign({}, o0, { main: fr(o0.main), bay: fr(o0.bay), building: o0.building.map(fr), door: fp(o0.door), lot: o0.lot.map(fp), street: o0.street.map((l) => l.map(fp)) }) : o0;
    const K = Q.HOSPITAL, A = Q.STALL, [mu0, mv0, , mv1] = o.main, e1 = o.bay[2], door = o.door[0], er = o.bay[0] + 5, areas = [], problems = [], stalls = [], add = (kind, r, more) => { if (r[2] - r[0] > 0.2 && r[3] - r[1] > 0.2) areas.push(Object.assign({ kind, rect: r }, more)); return r; };
    const m = o.tight || 0, ok = (r, e = 0) => { const q = [r[0] - e - m, r[1] - e - m, r[2] + e + m, r[3] + e + m], nu = Math.ceil((q[2] - q[0]) / 3), nv = Math.ceil((q[3] - q[1]) / 3); for (let i = 0; i <= nu; i++) for (const v of [q[1], q[3]]) if (!inPoly(o.lot, q[0] + ((q[2] - q[0]) * i) / nu, v)) return false; for (let j = 0; j <= nv; j++) for (const u of [q[0], q[2]]) if (!inPoly(o.lot, u, q[1] + ((q[3] - q[1]) * j) / nv)) return false; return true; };
    const curb = (u, from) => { for (let v = from; v > from - 60; v -= 0.25) if (o.street.some((l) => l.some((a, i) => i + 1 < l.length && off(a, l[i + 1], u, v) < o.half))) return v; return null; };
    for (const r of o.building) add('building', r);
    // ---- the lane at the front doors, a walk between it and the hospital
    const l1 = mv0 - K.STOOP, l0 = l1 - K.DROP, u0 = mu0 + 0.5;
    // ---- the road by the emergency end, round to the back, the ambulances' bay between it and the wing
    let road = null; for (const b of K.BAY) for (const w of K.ROAD) if (!road && ok([e1 + b, l0, e1 + b + w, mv0 + 16], 0.2)) road = { a: e1 + b, b: e1 + b + w, bay: b }; const re = road && curb((road.a + road.b) / 2, l0); if (road && re == null) road = null;
    const right = road ? road.b : e1 - 0.5; if (!road) problems.push('no room for the ambulances’ road');
    if (!ok([u0, l0, right, l1])) problems.push('no room for a lane at the doors'); add('front walk', [u0, l1, e1 - 0.3, mv0 - 0.02]); add('bus loop', [u0, l0, right, l1]);
    if (road) { add('driveway', [road.a, re, road.b, l0], { emergency: true }); if (road.bay > 5) add('ambulance bay', [e1 + 0.3, mv0 + K.SHELTER[0], road.a, mv0 + K.SHELTER[1]]); }
    // ---- the visitors' cars between it and the street: two rows off an aisle of their own, or one off the lane
    let front = l0; while (front > l0 - 40 && ok([u0 + 0.3, front - 0.25, right - 0.3, front])) front -= 0.25; const room = l0 - front, inW = K.IN, i0 = u0, i1 = u0 + inW, ie = curb((i0 + i1) / 2, l0); let two = room >= K.ISLAND + 2 * A.d + A.aisle + 0.6, one = !two && room >= A.d + 0.5;
    if (ie == null) problems.push('no way in from the street'); else add('driveway', [i0, ie, i1, l0], { out: true });
    const from = i1 + 1.2, to = (road ? road.a : right) - 1.2, half = K.PATH / 2;
    const row = (v0, face, near) => { // (stalls each side of the way across to the front doors, those for whoever needs one nearest it)
      const cut = [door - half - 0.5, door + half + 0.5], sp = [[from, cut[0], -1], [cut[1], to, 1]]; for (const [a, b, s] of sp) { let n = Math.floor((b - a - (near ? Q.ACCESS.side * 2 : 0)) / A.w); if (n < 1) continue; let u = s < 0 ? b : a, first = u; for (let i = 0; i < n; i++) { const acc = near && i < K.ACCESSIBLE; if (acc) { const q = s < 0 ? [u - Q.ACCESS.side, u] : [u, u + Q.ACCESS.side]; u = s < 0 ? q[0] : q[1]; const r = s < 0 ? [u - A.w, u] : [u, u + A.w]; stalls.push({ rect: [r[0], v0, r[1], v0 + A.d], face: [0, face], accessible: true, stripe: [q[0], v0, q[1], v0 + A.d], visitor: true }); u = s < 0 ? r[0] : r[1]; } else { const r = s < 0 ? [u - A.w, u] : [u, u + A.w]; stalls.push({ rect: [r[0], v0, r[1], v0 + A.d], face: [0, face], visitor: true }); u = s < 0 ? r[0] : r[1]; } } add('parking', [Math.min(first, u), v0, Math.max(first, u), v0 + A.d]); }
    };
    let last = l0; if (two && ie != null) { const a1 = l0 - K.ISLAND - A.d, a0 = a1 - A.aisle; row(a1, 1, true); add('aisle', [i1, a0, road ? road.a : right, a1]); row(a0 - A.d, -1, false); last = a0 - A.d; add('crosswalk', [door - half, a0, door + half, a1]); add('path', [door - half, a1, door + half, l0]); add('path', [door - half, last, door + half, a0]); }
    else if (one && ie != null) { row(l0 - A.d, -1, true); last = l0 - A.d; add('path', [door - half, last, door + half, l0]); }
    add('crosswalk', [door - half, l0, door + half, l1]); const c = curb(door, last); if (c != null) add('path', [door - half, c, door + half, last]); else problems.push('no walk from the street to the door');
    if (last - front > 1.6) { add('lawn', [i1 + 0.6, front + 0.3, door - half - 0.3, last - 0.3]); add('lawn', [door + half + 0.3, front + 0.3, (road ? road.a : right) - 0.6, last - 0.3]); }
    if (last - front > 1.7) { const u = right - (road ? road.b - road.a : 0) - 4.5; add('sign', [u - 1.2, front + 0.6, u + 1.2, front + 1.4]); }
    // ---- behind: the road goes on round to the dock, the staff's cars and the helicopters
    const y0 = mv1 + K.BACK, y1 = y0 + A.aisle, w1 = road ? road.b : right; let rear = false, pad = null;
    if (road && ok([mu0 + 0.5, mv1, w1, y1], 0.2)) {
      rear = true; add('aisle', [road.a, l1, road.b, y0]); add('aisle', [mu0 + 0.5, y0, road.b, y1]); add('aisle', [mu0 + 0.6, mv1 + 0.05, mu0 + 9.5, y0], { dock: true }); add('side walk', [mu0 + 11, mv1 + 0.3, e1, mv1 + 0.3 + Q.WALK.path]);
      for (const s of K.HELI) for (const u of [road.b - s - 0.5, e1 - s, e1 - 20 - s]) if (!pad && ok([u, y1 + 1.6, u + s, y1 + 1.6 + s], 0.6)) pad = [u, y1 + 1.6, u + s, y1 + 1.6 + s];
      if (pad) { add('helipad', pad); add('path', [(pad[0] + pad[2]) / 2 - 1.2, y1, (pad[0] + pad[2]) / 2 + 1.2, pad[1]]); }
      const s0 = mu0 + 0.8, bins = [s0, y1, s0 + Q.BINS.w, y1 + Q.BINS.d]; if (ok(bins, 0.3)) add('dumpsters', bins, { face: [0, -1] });
      const a = bins[2] + 1.6, b = (pad ? pad[0] : w1) - 1.4, rows = [y1]; for (const v of rows) if (ok([a, v, b, v + A.d], 0.2)) { const n = Math.max(0, Math.min(K.STAFF, Math.floor((b - a) / A.w))); for (let i = 0; i < n; i++) stalls.push({ rect: [a + A.w * i, v, a + A.w * (i + 1), v + A.d], face: [0, 1] }); if (n) add('parking', [a, v, a + A.w * n, v + A.d]); }
    } else problems.push('no room behind for the dock’s road'); if (rear && !pad) problems.push('no room for a helicopter');
    // ---- a garden at the other end, a door of the hall to it
    let gd = null; for (const w of K.GARDEN) if (!gd && ok([mu0 - 1 - w, mv0 + 1, mu0 - 1, mv1 - 1], 0.5)) gd = [mu0 - 1 - w, mv0 + 1, mu0 - 1, mv1 - 1]; if (gd) add('garden', gd);
    { const u = i1 + 4.5, v = (l0 + l0 - K.ISLAND) / 2; void v; const q = last - front > 2.4 ? [u, (front + last) / 2] : null; if (q) add('flagpole', [q[0] - 0.5, q[1] - 0.5, q[0] + 0.5, q[1] + 0.5]); }
    const q2 = (r) => fr(r).map(r2); return { areas: areas.map((a) => Object.assign(a, { rect: q2(a.rect) })), stalls: stalls.map((s) => Object.assign(s, { rect: q2(s.rect) }, s.stripe ? { stripe: q2(s.stripe) } : {})), fences: [], gate: null, er: r2(flip ? -er : er), side: flip ? -1 : 1, problems };
  };
  L.spot = (o) => {
    const us = o.lot.map((p) => p[0]), all = o.building, b0 = Math.min(...all.map((r) => r[0])), b1 = Math.max(...all.map((r) => r[2])), v0 = o.main[1]; let best = null;
    for (const f of Q.HOSPITAL.FRONT) for (let u = Math.ceil(Math.min(...us)); u + b1 - b0 <= Math.max(...us); u += 1) {
      const du = u - b0, dv = f - v0, mv = (r) => [r[0] + du, r[1] + dv, r[2] + du, r[3] + dv]; if (!all.every((r) => { const q = mv(r); return [[q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]], [q[0], (q[1] + q[3]) / 2], [q[2], (q[1] + q[3]) / 2]].every(([x, y], i) => inPoly(o.lot, x + (i === 0 || i === 3 || i === 4 ? -0.7 : 0.7), y + (i < 2 ? -0.7 : i < 4 ? 0.7 : 0))); })) continue;
      const got = L.carve(Object.assign({}, o, { tight: 0.4, building: all.map(mv), main: mv(o.main), bay: mv(o.bay), door: [o.door[0] + du, o.door[1] + dv] })), has = (k) => got.areas.some((a) => a.kind === k), val = Math.min(90, got.stalls.length) * 1.2 + (has('helipad') ? 30 : 0) + (has('ambulance bay') ? 40 : 0) + (has('garden') ? 12 : 0) - got.problems.length * 60 - Math.abs(f - 13) * 0.1; if (!best || val > best.val) best = { val, at: [r2(du), r2(dv)] };
    }
    return best && best.at;
  };
})(typeof window !== 'undefined' ? window : globalThis);
