/* Lays out the grounds of a school on its lot, as areas (the rules: js/lot-rules.js Q.CAMPUS): the bus loop along the
 * front, parking beside it, a playing field, a basketball court, and the walks between them.
 *   campusCarve.carve(o, { seed })  { areas: [{ kind, rect, .. }], stalls, problems: [] }
 *   campusCarve.spot(o)             where on the lot the school leaves the most of all that: [du, dv], or null
 * o, in the building's own frame (u along it, v from its front to its back): lot [[u, v]..]; building [[u0, v0, u1,
 *   v1]..] its parts; door [u, v] the front door; street [[[u, v]..]..] the middle lines of the roads by the lot;
 *   half: half a road's width, sidewalks and all.
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Q = MB.lotRules, L = (MB.campusCarve = {}), r2 = (v) => Math.round(v * 100) / 100;
  const over = (a, b, e = 0.01) => a[0] < b[2] - e && a[2] > b[0] + e && a[1] < b[3] - e && a[3] > b[1] + e, grow = (r, m) => [r[0] - m, r[1] - m, r[2] + m, r[3] + m];
  const off = (a, b, x, y) => { const X = b[0] - a[0], Y = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * X + (y - a[1]) * Y) / (X * X + Y * Y || 1))); return Math.hypot(a[0] + X * t - x, a[1] + Y * t - y); };
  const inPoly = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const box = (l) => [Math.min(...l.map((r) => r[0])), Math.min(...l.map((r) => r[1])), Math.max(...l.map((r) => r[2])), Math.max(...l.map((r) => r[3]))];

  const lands = new WeakMap(), land = (o, U0, V0, W, D, E) => { // (its own land, half meter by half meter; tight: with that much to spare)
    const m = o.tight || 0; let g = lands.get(o.lot); if (g && g.m === m) return g.l; const l = new Uint8Array(W * D); for (let i = 0; i < W; i++) for (let j = 0; j < D; j++) { const u = U0 + (i + 0.5) * E, v = V0 + (j + 0.5) * E; l[i * D + j] = inPoly(o.lot, u, v) && (!m || (inPoly(o.lot, u - m, v) && inPoly(o.lot, u + m, v) && inPoly(o.lot, u, v - m) && inPoly(o.lot, u, v + m))) ? 1 : 0; } lands.set(o.lot, { m, l }); return l;
  };
  const curbs = new WeakMap();
  L.carve = (o) => {
    const K = Q.CAMPUS, A = Q.STALL, B = box(o.building), areas = [], problems = [], add = (kind, rect, more) => { const a = Object.assign({ kind, rect: rect.map(r2) }, more); areas.push(a); return a; };
    for (const r of o.building) add('building', r);
    // each half meter of the lot: its own land and clear of the building (0), or not (1), counted up
    const us = o.lot.map((p) => p[0]), vs = o.lot.map((p) => p[1]), E = 0.5, U0 = Math.floor(Math.min(...us)), V0 = Math.floor(Math.min(...vs)), W = Math.ceil((Math.max(...us) - U0) / E), D = Math.ceil((Math.max(...vs) - V0) / E), sum = Array.from({ length: W + 1 }, () => new Int32Array(D + 1)), own = land(o, U0, V0, W, D, E);
    for (let i = 0; i < W; i++) for (let j = 0; j < D; j++) { const u = U0 + (i + 0.5) * E, v = V0 + (j + 0.5) * E, no = !own[i * D + j] || o.building.some((r) => u > r[0] - 0.3 && u < r[2] + 0.3 && v > r[1] - 0.3 && v < r[3] + 0.3); sum[i + 1][j + 1] = (no ? 1 : 0) + sum[i][j + 1] + sum[i + 1][j] - sum[i][j]; }
    const bad = (r) => { const a = Math.floor((r[0] - U0) / E + 0.01), b = Math.floor((r[1] - V0) / E + 0.01), c = Math.ceil((r[2] - U0) / E - 0.01), d = Math.ceil((r[3] - V0) / E - 0.01); if (a < 0 || b < 0 || c > W || d > D) return 1e6; return sum[c][d] - sum[a][d] - sum[c][b] + sum[a][b]; };
    const ok = (r, l = []) => bad(r) === 0 && !l.some((q) => q && over(r, q));
    // the road's edge in front of u, from v toward the street
    let seen = curbs.get(o.street); if (!seen) curbs.set(o.street, (seen = new Map())); const curb = (u, from) => { const k = r2(u) + '|' + r2(from); if (!seen.has(k)) seen.set(k, edge(u, from)); return seen.get(k); }, edge = (u, from) => { for (let v = from; v > from - 40; v -= 0.25) if (o.street.some((l) => l.some((a, i) => i + 1 < l.length && off(a, l[i + 1], u, v) < o.half))) return v; return null; };
    const LP = K.LOOP, v1 = B[1] - K.WALK, v0 = v1 - LP.w, taken = [];
    // ---- the bus loop: in at its right end and out at its left, the school on a bus's door side; two ways at the right
    let loop = null; { const at = []; for (let u = Math.min(...us); u < Math.max(...us); u += 0.5) { const w = LP.cut, e = curb(u + w / 2, v0); if (e == null || !ok([u, v0, u + w, v1]) || Math.abs(u + w / 2 - o.door[0]) < w / 2 + 3) continue; let clear = true, own = true; for (let v = v0; v > e; v -= 0.5) { const y = inPoly(o.lot, u, v) && inPoly(o.lot, u + w, v); if (y && !own) clear = false; if (!y) own = false; if (!y && v - e > LP.verge) clear = false; } if (clear) at.push({ u, e }); }
      const lo = at.find((p) => p.u >= B[0] - 2) || at[0], hi = at.filter((p) => p.u <= B[2] + 2 - LP.cut).pop();
      if (lo && hi && lo.u < o.door[0] && hi.u > o.door[0] && hi.u - lo.u >= LP.least && ok([lo.u, v0, hi.u + LP.cut, v1])) { loop = { lo, hi }; for (const [q, out] of [[hi, false], [lo, true]]) add('driveway', [q.u, q.e, q.u + LP.cut, v0], { out }); add('bus loop', [lo.u, v0, hi.u + LP.cut, v1]); taken.push([lo.u, v0, hi.u + LP.cut, v1], ...[hi, lo].map((q) => [q.u, q.e, q.u + LP.cut, v0])); } else problems.push('no room before the school for a bus loop'); }
    const lane = loop && areas.find((a) => a.kind === 'bus loop').rect;
    const front = [Math.max(B[0], lane ? lane[0] : B[0]), v1, Math.max(B[2], lane ? lane[2] : B[2]), B[1]]; if (bad(front) === 0) add('front walk', front); else add('front walk', [B[0], v1, B[2], B[1]]);
    // ---- the field, the biggest that fits, as far back as it goes
    const place = (sizes, m, cost, l) => { for (const [a, b] of sizes) { let best = null; for (const [w, d] of a === b ? [[a, b]] : [[a, b], [b, a]]) for (let u = U0; u + w <= U0 + W * E; u += 1) for (let v = V0; v + d <= V0 + D * E; v += 1) { const r = [u, v, u + w, v + d]; if (bad(grow(r, m)) || l.some((q) => over(grow(r, m), q))) continue; const c = cost(r); if (!best || c < best.c - 1e-6) best = { c, r }; } if (best) return best.r; } return null; };
    const by = (r, p) => Math.hypot((r[0] + r[2]) / 2 - p[0], (r[1] + r[3]) / 2 - p[1]), solid = o.building.map((r) => grow(r, K.APART)), mid = [(B[0] + B[2]) / 2, B[3] + 20];
    const field = place(K.FIELD, 1, (r) => -r[1] + by(r, mid) * 0.05, [...taken, ...solid, [B[0] - 3, v0, B[2] + 3, B[3]]]); if (field) { add('playing field', field); taken.push(field); } else problems.push('no room for a playing field');
    // ---- the parking: rows off aisles, a way up the side of the school joining them to the loop
    const apart = (l) => l.map((r) => (r === field ? grow(r, 4) : r)), stalls = []; let best = null;
    if (lane) for (const side of [1, -1]) for (let gap = 2.6; gap <= 6.6; gap += 1) for (let s = 0; s <= 16; s += 1) {
      const x0 = side > 0 ? Math.max(B[2] + gap, lane[2]) : Math.min(B[0] - gap, lane[0]) - A.aisle, way = (top) => [x0, v0, x0 + A.aisle, top], got = [], ais = []; const link = side > 0 ? [lane[2], v0, x0, v1] : [x0 + A.aisle, v0, lane[0], v1]; if (link && link[2] - link[0] > 0.1 && !ok(link, taken)) continue;
      const cell = (i, v, d) => (side > 0 ? [x0 + A.aisle + i * A.w, v, x0 + A.aisle + (i + 1) * A.w, v + d] : [x0 - (i + 1) * A.w, v, x0 - i * A.w, v + d]); let v = v0 + s, top = v1;
      for (let m = 0; m < 3 && got.length < K.STALLS[1]; m++) { const av = v + A.d, row = []; if (!ok(way(av + A.aisle), taken)) break; let far = 0;
        for (const [rv, f] of [[v, 1], [av + A.aisle, -1]]) for (let i = 0; i < 26 && got.length + row.length < K.STALLS[1]; i++) { const c = cell(i, rv, A.d); if (!ok(c, taken) || !ok(side > 0 ? [x0, av, c[2] + 0.6, av + A.aisle] : [c[0] - 0.6, av, x0 + A.aisle, av + A.aisle], taken)) { if (row.some((q) => q.f === f)) break; continue; } if (link && f > 0 && over(c, lane)) continue; row.push({ r: c, f }); far = Math.max(far, i + 1); }
        if (row.length < 4) break; got.push(...row); const end = cell(far - 1, av, A.aisle); ais.push(side > 0 ? [x0 + A.aisle, av, end[2] + 0.6, av + A.aisle] : [end[0] - 0.6, av, x0, av + A.aisle]); top = av + A.aisle; v = av + A.aisle + A.d; }
      if (!got.length || (best && got.length + 13 - gap * 0.3 - s * 0.05 <= best.val)) continue; const all = [way(top), ...ais, ...got.map((q) => q.r), ...(link && link[2] - link[0] > 0.1 ? [link] : [])], court = place(K.COURT, 1.2, (r) => by(r, [B[2], B[3]]), [...apart(taken), ...all.map((r) => grow(r, 1)), ...solid]), val = got.length + (court ? (court[2] - court[0]) * (court[3] - court[1]) / 30 : 0) - gap * 0.3 - s * 0.05; if (!best || val > best.val) best = { val, got, ais, way: way(top), link, court, side, x0 };
    }
    if (best) {
      if (best.link && best.link[2] - best.link[0] > 0.1) add('aisle', best.link); add('aisle', best.way); for (const r of best.ais) add('aisle', r);
      const near = best.got.slice().sort((a, b) => by(a.r, o.door) - by(b.r, o.door)); let row = null; const n = best.got.length, want = n > 25 ? 2 : 1, tag = new Set(), gone = new Set();
      // (the ones nearest the door take the striped floor beside them from the next stall over)
      for (const q of near) { if (tag.size >= want) break; if (gone.has(q) || tag.has(q)) continue; const nx = best.got.find((p) => p.f === q.f && !tag.has(p) && !gone.has(p) && Math.abs(p.r[1] - q.r[1]) < 0.01 && Math.abs(p.r[0] - q.r[2]) < 0.01); if (nx) { tag.add(q); gone.add(nx); q.stripe = nx.r; } } void row;
      for (const q of best.got) if (!gone.has(q)) stalls.push(Object.assign({ rect: q.r.map(r2), face: [0, q.f] }, tag.has(q) ? { accessible: true, stripe: q.stripe.map(r2) } : {})); const rows = [...new Set(best.got.map((q) => q.r[1]))]; for (const v of rows) add('parking', box(best.got.filter((q) => q.r[1] === v).map((q) => q.r)));
      taken.push(best.way, ...best.ais, ...best.got.map((q) => q.r), ...(best.link ? [best.link] : [])); if (stalls.length < K.STALLS[0]) problems.push('only ' + stalls.length + ' parking spaces fit');
    } else problems.push('no room for parking');
    const court = best ? best.court : place(K.COURT, 1.2, (r) => by(r, [B[2], B[3]]), [...apart(taken), ...solid]); if (court) { add('basketball court', court); taken.push(court); } else problems.push('no room for a basketball court');
    // ---- the walks: from the street to the door over the loop, round both ends of the school, to the field and court
    const w = Q.WALK.path, lay = (kind, r) => { if (r[2] - r[0] > 0.3 && r[3] - r[1] > 0.3 && bad(grow(r, -0.35)) === 0) { add(kind, r); return true; } return false; }, dv = curb(o.door[0], v0);
    if (dv != null) add('path', [o.door[0] - 1.2, dv, o.door[0] + 1.2, loop ? v0 : v1]); if (loop) add('crosswalk', [o.door[0] - 1.5, v0, o.door[0] + 1.5, v1]);
    const ring = [B[3] + 0.9, B[3] + 0.9 + w]; for (const s of [1, -1]) { const a = s > 0 ? B[2] + 0.7 : B[0] - 0.7 - w; lay('side walk', [a, B[1], a + w, ring[1]]) || lay('side walk', [a, B[1] + 6, a + w, ring[1]]); } lay('side walk', [B[0] - 0.7, ring[0], B[2] + 0.7, ring[1]]);
    if (field) { const u = Math.max(field[0] + 2, Math.min(field[2] - 2, best && best.side < 0 ? B[0] + 8 : B[2] - 8)); if (field[1] > ring[1]) { add('path', [u - w / 2, ring[1], u + w / 2, field[1]], { climbs: true }); } }
    if (court) { const y = Math.max(court[1] + 1, ring[0]), s = court[0] > B[2] + 0.7 + w ? 1 : court[2] < B[0] - 0.7 - w ? -1 : 0; if (s && y + w < court[3]) { const x = s > 0 ? B[2] + 0.7 : B[0] - 0.7 - w, r = s > 0 ? [x + w, y, court[0], y + w] : [court[2], y, x, y + w]; if (!taken.some((q) => over(r, q))) { add('path', r); if (y > ring[0] + 0.1) lay('side walk', [x, ring[1], x + w, y + w]); } } }
    // ---- bins at the head of the way up the side, where the truck drives straight at them
    if (best) { const x = best.way, r = [(x[0] + x[2] - Q.BINS.w) / 2, x[3], (x[0] + x[2] + Q.BINS.w) / 2, x[3] + Q.BINS.d]; if (ok(r, taken)) { add('dumpsters', r, { face: [0, -1] }); taken.push(r); } }
    // ---- stands along the field, on the side nearest the school
    if (field && field[2] - field[0] > field[3] - field[1]) for (const v of [field[3] + 0.9, field[1] - 3.4]) { const m = (field[0] + field[2]) / 2, r = [m - 7, v, m + 7, v + 2.5]; if (ok(r, [...taken, ...areas.filter((a) => /walk|path/.test(a.kind)).map((a) => a.rect)])) { add('stands', r, { face: [0, v < field[1] ? 1 : -1] }); break; } }
    if (loop) { const isl = (u) => { const e = curb(u, v0); return e == null ? null : [u, (Math.max(e + 1.2, V0) + v0) / 2, v0 - e]; }, p = isl(o.door[0] + 5), q = isl(o.door[0] - 4); if (p && p[2] > 3) add('sign', grow([p[0], p[1], p[0], p[1]], 0.6)); if (q && q[2] > 2.5) add('flagpole', grow([q[0], q[1], q[0], q[1]], 0.5)); }
    return { areas, stalls, problems, side: best ? best.side : 0 };
  };
  // Where on the lot it goes: with the loop's depth before it, tried all along the front. o.footprint: its outline,
  // its front along v = 0 (o.building, o.door the same); lot and street in the lot's own frame, v back from the front.
  L.spot = (o) => {
    const K = Q.CAMPUS, B = box(o.building), us = o.lot.map((p) => p[0]), fronts = K.FRONT.map((f) => r2(f - B[1])); let best = null;
    for (const dv of fronts) for (let u = Math.ceil(Math.min(...us)); u + B[2] - B[0] <= Math.max(...us); u += 1) {
      const du = u - B[0], mv = (p) => [p[0] + du, p[1] + dv]; if (!o.footprint.every((p, i, l) => { const q = l[(i + 1) % l.length], a = mv(p), b = mv(q); return [0, 0.5].every((t) => { const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; return inPoly(o.lot, x - 0.7, y - 0.7) && inPoly(o.lot, x + 0.7, y + 0.7); }); })) continue;
      const got = L.carve(Object.assign({}, o, { tight: 0.6, building: o.building.map((r) => [r[0] + du, r[1] + dv, r[2] + du, r[3] + dv]), door: mv(o.door) })), of = (k) => got.areas.filter((a) => a.kind === k).reduce((s, a) => s + (a.rect[2] - a.rect[0]) * (a.rect[3] - a.rect[1]), 0), val = got.stalls.length * 30 + of('playing field') + of('basketball court') * 1.5 + Math.min(270, of('bus loop')) * 5 - Math.abs(du) * 0.01;
      if (!best || val > best.val) best = { val, at: [r2(du), dv] };
    }
    return best && best.at;
  };
})(typeof window !== 'undefined' ? window : globalThis);
