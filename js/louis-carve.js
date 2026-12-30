/* Lays out the grounds of Louis' (js/louis-design.js) on its lot, as areas (the rules: js/lot-rules.js Q.PALACE): gates
 * on the street, a drive up the middle to a court with a fountain before the doors, a garden of clipped hedges each side
 * of that, parking down one side of the palace and a yard behind it for the dock and the staff. On a tighter lot the
 * garden and the fountain are smaller, then the parking goes, a row at a time.
 *   louisCarve.carve(o)  { areas: [{ kind, rect, .. }], stalls, problems }
 *   louisCarve.spot(o)   where on the lot the palace leaves the most of all that: [du, dv], or null
 * o as js/campus-carve.js's: the palace's outline as rectangles, its door to the front.
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Q = MB.lotRules, L = (MB.louisCarve = {}), r2 = (v) => Math.round(v * 100) / 100;
  const off = (a, b, x, y) => { const X = b[0] - a[0], Y = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * X + (y - a[1]) * Y) / (X * X + Y * Y || 1))); return Math.hypot(a[0] + X * t - x, a[1] + Y * t - y); };
  const inPoly = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const bounds = (l) => [Math.min(...l.map((r) => r[0])), Math.min(...l.map((r) => r[1])), Math.max(...l.map((r) => r[2])), Math.max(...l.map((r) => r[3]))];

  // (worked out with the parking on the right; the other way over where that leaves more room)
  const one = (o0, flip) => {
    const fr = (r) => (flip ? [-r[2], r[1], -r[0], r[3]] : r), fp = (p) => (flip ? [-p[0], p[1]] : p), o = { lot: o0.lot.map(fp), building: o0.building.map(fr), door: fp(o0.door), street: o0.street.map((l) => l.map(fp)), half: o0.half, tight: o0.tight || 0 };
    const K = Q.PALACE, A = Q.STALL, X = Q.ACCESS, [mu0, mv0, mu1, mv1] = bounds(o.building), wing = Math.max(...o.building.map((r) => r[1])), d = o.door[0], areas = [], problems = [], stalls = [];
    const add = (kind, r, more) => { if (r[2] - r[0] > 0.2 && r[3] - r[1] > 0.2) areas.push(Object.assign({ kind, rect: r }, more)); return r; };
    const ok = (r, e = 0) => { const q = [r[0] - e - o.tight, r[1] - e - o.tight, r[2] + e + o.tight, r[3] + e + o.tight], nu = Math.ceil((q[2] - q[0]) / 4), nv = Math.ceil((q[3] - q[1]) / 4); for (let i = 0; i <= nu; i++) for (const v of [q[1], q[3]]) if (!inPoly(o.lot, q[0] + ((q[2] - q[0]) * i) / nu, v)) return false; for (let j = 0; j <= nv; j++) for (const u of [q[0], q[2]]) if (!inPoly(o.lot, u, q[1] + ((q[3] - q[1]) * j) / nv)) return false; return true; };
    // (down from v to the street's edge, and to the front of the lot)
    const curb = (u, from) => { for (let v = from; v > from - 110; v -= 0.25) if (o.street.some((l) => l.some((a, i) => i + 1 < l.length && off(a, l[i + 1], u, v) < o.half))) return v; return null; };
    const edge = (u, from) => { let v = from; if (!inPoly(o.lot, u, v)) return null; while (inPoly(o.lot, u, v - 0.25)) v -= 0.25; return v; };
    for (const r of o.building) add('building', r);
    // ---- the court before the doors, the drive up to it from the gates
    const w0 = mv0 - K.STOOP, us = [-7, 0, 7].map((x) => edge(d + x, w0)); if (us.some((v) => v == null)) return { areas, stalls, problems: ['no room before the doors'] };
    const f0 = Math.max(...us) + o.tight, room = w0 - f0 - K.GATE - K.RUN, R = K.ROUND.find((r) => 2 * (r + K.LANE) <= room) || 0, deep = R ? 2 * (R + K.LANE) : Math.min(K.PLAIN[1], w0 - f0 - K.GATE - K.RUN), cw = R ? R + K.LANE + 1 : 11, c0 = w0 - deep;
    if (deep < K.PLAIN[0]) problems.push('no room for a court');
    const half = K.DRIVE / 2, p0 = half + 0.9, p1 = p0 + K.WALK, side = cw + K.WALK, porch = Math.max(K.PORCH, side), e = curb(d, c0); if (e == null) problems.push('no way in from the street');
    add('front walk', [d - porch, w0, d + porch, mv0 - 0.02]); add('court', [d - cw, c0, d + cw, w0]); if (R) add('fountain', [d - R, (c0 + w0) / 2 - R, d + R, (c0 + w0) / 2 + R]); if (e != null) add('driveway', [d - half, e, d + half, c0]);
    const gv = f0 + K.GATE;
    for (const s of [-1, 1]) {
      const at = (a, v0, b, v1) => (s > 0 ? [d + a, v0, d + b, v1] : [d - b, v0, d - a, v1]);
      add('side walk', at(cw, c0 - K.WALK, side, w0)); add('side walk', at(p0, c0 - K.WALK, cw, c0)); if (e != null) add('path', at(p0, e, p1, c0 - K.WALK));
      for (const u of [half + 0.45, p1 + 0.45]) add('gate pier', at(u - 0.4, gv - 0.4, u + 0.4, gv + 0.4), { inner: u < p0 });
      for (const u of [porch - 0.8]) for (const v of [w0 + K.WALK + 0.75, mv0 - 0.9]) add('orange tub', at(u - 0.55, v - 0.55, u + 0.55, v + 0.55));
      // (a lamp, a statue, a lamp and so on up the drive, and beside the court)
      const n = Math.floor((c0 - K.WALK - gv - 3) / 4.6); for (let i = 0; i < n; i++) { const v = gv + 2.6 + (i + 0.5) * ((c0 - K.WALK - gv - 3) / n), st = i % 2 === 1, m = st ? 0.75 : 0.3; add(st ? 'statue' : 'lamp', at(p1 + 1.1 - m, v - m, p1 + 1.1 + m, v + m), { face: [s > 0 ? -1 : 1, 0] }); }
      const w = side + 1.1, vm = (c0 + w0) / 2; if (deep > 10) { for (const v of [c0 + 1, w0 - 1.6]) add('lamp', at(w - 0.3, v - 0.3, w + 0.3, v + 0.3), { face: [s > 0 ? -1 : 1, 0] }); add('statue', at(w - 0.75, vm - 0.75, w + 0.75, vm + 0.75), { face: [s > 0 ? -1 : 1, 0] }); }
    }
    // ---- a walk along the front and down the far side, beds under the windows
    const far = [mu0 - K.OFF - K.WALK, mu0 - K.OFF], left = ok([far[0], w0, far[1], mv1 + 1.9], 0.2); add('side walk', [left ? far[0] : mu0, w0, d - porch, w0 + K.WALK]); if (left) add('side walk', [far[0], w0 + K.WALK, far[1], mv1 + 0.3]);
    add('hedge bed', [mu0 + 0.2, wing - 1.7, d - porch - 0.3, wing - 0.15]); add('hedge bed', [d + porch + 0.3, wing - 1.7, mu1 - 0.2, wing - 0.15]);
    // ---- parking down the near side, off a drive of its own
    const w1 = mu1 + K.OFF, a0 = w1 + K.WALK + 0.4, back = mv1 + K.BACK; let S = null;
    for (const [rows, u0, u1, end] of [[2, a0 + A.d, a0 + A.d + A.aisle, a0 + 2 * A.d + A.aisle], [1, a0 + A.d, a0 + A.d + A.aisle, a0 + A.d + A.aisle], [0, a0, a0 + K.LANE, a0 + K.LANE]]) {
      if (S || !ok([w1, w0, end, back + 6], 0.4)) continue; const c = curb((u0 + u1) / 2, w0), l = edge((u0 + u1) / 2, w0); if (c != null && l != null && ok([u0, l + 0.6, u1, w0], 0)) S = { rows, u0, u1, end, curb: c };
    }
    add('side walk', [d + porch, w0, S || ok([w1, w0, w1 + K.WALK, mv1], 0.2) ? w1 + K.WALK : mu1, w0 + K.WALK]);
    if (S || ok([w1, w0, w1 + K.WALK, mv1], 0.2)) add('side walk', [w1, w0 + K.WALK, w1 + K.WALK, mv1 + 0.3]);
    if (S) {
      add('driveway', [S.u0, S.curb, S.u1, w0]); let Y = K.YARD.find((y) => ok([mu0 + 1, back, S.end, back + y + A.d], 0.4)), staff = !!Y; if (!Y) Y = K.YARD.find((y) => ok([mu0 + 1, back, S.end, back + y], 0.4)); const end = back + (Y || 0);
      add('aisle', [S.u0, w0, S.u1, back]); if (!Y) problems.push('no way round to the dock');
      // (the guests' stalls run both ways from a gap by the side door, the two next to it for whoever needs one)
      const gap = wing + (flip ? K.CAFE : K.LIFTS), rows = S.rows > 1 ? [[a0, a0 + A.d, 1], [S.u1, S.end, -1]] : S.rows ? [[a0, a0 + A.d, 1]] : [];
      rows.forEach(([u0, u1, f], i) => {
        const lo = w0 + 2.4, hi = mv1 - 1.5, got = [], put = (v, w, dir, more) => { const r = dir > 0 ? [u0, v, u1, v + w] : [u0, v - w, u1, v]; if (r[1] < lo || r[3] > hi) return null; got.push(r); stalls.push(Object.assign({ rect: r, face: [f, 0] }, more)); return dir > 0 ? r[3] : r[1]; };
        for (const dir of [1, -1]) { const m = X.side / 2; let v = gap + dir * m, n = 0; if (!i) { const x = put(v, X.w, dir, { accessible: true, stripe: dir > 0 ? [u0, gap, u1, gap + m] : [u0, gap - m, u1, gap] }); if (x == null) continue; v = x; n = 1; } else v = gap; for (;;) { if (n === 6) { const r = dir > 0 ? [u0, v, u1, v + 1.7] : [u0, v - 1.7, u1, v]; if (r[1] < lo + A.w || r[3] > hi - A.w) break; add('planter', r); v += dir * 1.7; n = 0; } const x = put(v, A.w, dir); if (x == null) break; v = x; n++; } }
        if (got.length) { const b = bounds(got); add('parking', b); }
      });
      if (Y) {
        const dock = flip ? mu1 - K.DOCK : mu0 + K.DOCK; let l = mu0; while (l > mu0 - 6 && ok([l - 0.5, back, S.end, end + (staff ? A.d : 0)], 0.6)) l -= 0.5; add('aisle', [staff ? l : l + Q.BINS.w + 0.6, back, S.end, end]); add('loading', [dock - 2.6, mv1 + 0.02, dock + 2.6, back], { face: [0, -1] });
        add('side walk', [mu0, mv1 + 0.3, dock - 2.7, mv1 + 0.3 + 1.6]); add('side walk', [dock + 2.7, mv1 + 0.3, w1 + K.WALK, mv1 + 0.3 + 1.6]);
        const bins = [l + 0.3, end + (staff ? 0 : -Q.BINS.d), l + 0.3 + Q.BINS.w, end + (staff ? Q.BINS.d : 0)]; add('dumpsters', bins, { face: staff ? [0, -1] : [1, 0] });
        if (staff) { const from = bins[2] + 1, n = Math.min(K.STAFF, Math.floor((S.end - 0.4 - from) / A.w)); for (let i = 0; i < n; i++) stalls.push({ rect: [from + i * A.w, end, from + (i + 1) * A.w, end + A.d], face: [0, 1], staff: true }); if (n) add('parking', [from, end, from + n * A.w, end + A.d]); }
        // (a lamp on a pole every five places or so, at the head of the stalls, or along the edge of a yard without any)
        { const from = staff ? bins[2] + 1 : l + 2, to = S.end - 1.2, k = Math.max(2, Math.round((to - from) / (5 * A.w))), last = staff ? from + Math.min(K.STAFF, Math.floor((S.end - 0.4 - from) / A.w)) * A.w : from; for (let i = 0; i < k; i++) { let u = from + ((i + 0.5) * (to - from)) / k; if (staff) u = from + Math.round((u - from) / A.w) * A.w; const v = u < last + 0.1 && staff ? end + A.d + 0.16 : end + 0.16; add('yard lamp', [u - 0.13, v - 0.13, u + 0.13, v + 0.13], { face: [0, -1] }); } }
      }
    }
    // ---- the garden: a bed each side of the drive and one each side of the court, of clipped hedges in a pattern
    const cut = S ? S.u0 - 1.2 : 1e9, beds = [[gv + 1.3, c0 - K.WALK - 0.7, p1 + 2.4], [c0 - K.WALK + 0.3, w0 - 0.7, side + 2.3]];
    for (const s of [-1, 1]) for (const [v0, v1, in0] of beds) {
      if (v1 - v0 < 3.4) continue; const fit = (v, lo) => { let u = lo, m = lo; while (u < 60) { u += 0.5; const x = d + s * u; if ((s > 0 && x > Math.min(cut, mu1 + 6)) || (s < 0 && x < mu0 - 6) || !ok(s > 0 ? [d + in0, v, x, v1] : [x, v, d - in0, v1], 0.9)) break; m = u; } return m; };
      const out = fit(v0, in0); if (out - in0 < 5) continue; const n = out - in0 > 22 ? 2 : 1, wide = (out - in0 - (n - 1) * 2) / n; for (let i = 0; i < n; i++) { const a = in0 + i * (wide + 2); add('parterre', s > 0 ? [d + a, v0, d + a + wide, v1] : [d - a - wide, v0, d - a, v1]); }
    }
    // ---- the railing along the street, a pier each side of every way through it
    let l0 = d, l1 = d; while (ok([l0 - 0.5, gv - 0.2, l0, gv + 0.2], 0.4) && l0 > d - 95) l0 -= 0.5; while (ok([l1, gv - 0.2, l1 + 0.5, gv + 0.2], 0.4) && l1 < d + 95) l1 += 0.5;
    const holes = [[d - p1 - 0.85, d + p1 + 0.85], ...(S ? [[S.u0 - 0.9, S.u1 + 0.9]] : [])]; let u = l0; for (const [a, b] of [...holes, [l1, l1]]) { const to = Math.min(a, l1); if (to - u > 1.5) add('railing', [u, gv - 0.12, to, gv + 0.12]); u = Math.max(u, b); }
    if (S && ok([S.u0 - 0.9, gv - 0.4, S.u1 + 0.9, gv + 0.4], 0)) for (const x of [S.u0 - 0.45, S.u1 + 0.45]) add('gate pier', [x - 0.4, gv - 0.4, x + 0.4, gv + 0.4], { plain: true });
    const q2 = (r) => fr(r).map(r2), face = (f) => (flip ? [f[0] ? -f[0] : 0, f[1]] : f);
    return { areas: areas.map((a) => Object.assign(a, { rect: q2(a.rect) }, a.face ? { face: face(a.face) } : {})), stalls: stalls.map((s) => Object.assign(s, { rect: q2(s.rect), face: face(s.face) }, s.stripe ? { stripe: q2(s.stripe) } : {})), problems, round: R };
  };
  const worth = (x) => x.stalls.length + (x.round || 0) * 4 + x.areas.filter((a) => a.kind === 'parterre').length * 3 - x.problems.length * 40;
  // (the dock's own side first: the glass door by the elevators opens on the parking)
  L.carve = (o) => { const a = one(o, false), b = one(o, true); return worth(b) > worth(a) + 6 ? b : a; };
  L.spot = (o) => {
    const us = o.lot.map((p) => p[0]), all = o.building, [b0, v0, b1] = bounds(all), a = Math.min(...us), z = Math.max(...us); let best = null;
    // (every fourth meter across first, then each one about the best of those)
    const tried = new Set(), look = (f, u) => {
      const k = f + '|' + u; if (tried.has(k)) return; tried.add(k); const du = u - b0, dv = f - v0, mv = (r) => [r[0] + du, r[1] + dv, r[2] + du, r[3] + dv]; if (!all.every((r) => { const q = mv(r); return [[q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]], [q[0], (q[1] + q[3]) / 2], [q[2], (q[1] + q[3]) / 2]].every(([x, y], i) => inPoly(o.lot, x + (i === 0 || i === 3 || i === 4 ? -0.7 : 0.7), y + (i < 2 ? -0.7 : i < 4 ? 0.7 : 0))); })) return;
      const got = L.carve(Object.assign({}, o, { tight: 0.3, building: all.map(mv), door: [o.door[0] + du, o.door[1] + dv] })), val = worth(got) - Math.abs(u - (a + z - b1 + b0) / 2) * 0.05; if (!best || val > best.val) best = { val, f, u, at: [r2(du), r2(dv)] };
    }, first = Math.ceil(a), last = Math.floor(z - b1 + b0);
    for (const f of Q.PALACE.FRONT) { for (let u = first; u <= last; u += last - first < 9 ? 1 : 4) look(f, u); look(f, last); }
    if (best) { const { f, u } = best; for (let i = -3; i <= 3; i++) if (u + i >= first && u + i <= last) look(f, u + i); }
    return best && best.at;
  };
})(typeof window !== 'undefined' ? window : globalThis);
