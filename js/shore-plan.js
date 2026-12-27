/* A waterfront building's grounds (js/lot-rules.js Q.WATERSIDE, js/shore-carve.js) in the app: worked out when the
 * building is placed and kept in b.resolved.shore, so a saved map keeps them. What lies flat (parking, the boat yard,
 * walks) is a pad like any lot's (js/furniture.js F.pad); what stands up or goes out over the water is js/shore-3d.js.
 *   shorePlan.of(b, lot, type, r)   { o, u, v: the frame, sea, half, curb, street, areas, stalls }, or null
 *   shorePlan.pad(b)                the pad
 */
(function () {
  const MB = window.MB, S = (MB.shorePlan = {}), Q = MB.lotRules, D = MB.doc, r2 = (v) => Math.round(v * 100) / 100, r4 = (v) => Math.round(v * 1e4) / 1e4, memo = new Map();
  // a part's outline in the frame as rectangles (its box, where it doesn't run square with the frame)
  const rects = (poly) => {
    const us = [...new Set(poly.map((p) => r2(p[0])))].sort((a, b) => a - b).filter((u, i, l) => !i || u - l[i - 1] > 0.05), vs = poly.map((p) => p[1]), square = poly.every((p, i) => { const q = poly[(i + 1) % poly.length]; return Math.min(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1])) < 0.06; });
    if (!square) return [[us[0], Math.min(...vs), us[us.length - 1], Math.max(...vs)].map(r2)];
    const out = []; for (let i = 0; i + 1 < us.length; i++) { const m = (us[i] + us[i + 1]) / 2, x = []; for (let k = 0; k < poly.length; k++) { const p = poly[k], q = poly[(k + 1) % poly.length]; if ((p[0] <= m && q[0] > m) || (q[0] <= m && p[0] > m)) x.push(p[1] + ((q[1] - p[1]) * (m - p[0])) / (q[0] - p[0])); } x.sort((a, b) => a - b); for (let k = 0; k + 1 < x.length; k += 2) out.push([us[i], x[k], us[i + 1], x[k + 1]].map(r2)); }
    return out;
  };
  // The ground as it will be with the building on it, whether or not it stands there yet: the map's own, the roads
  // pressed in, level under the building and sloping off round it (js/terrain.js does the same). Meters over the water.
  const smooth = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  const groundOf = (arg, r, lot, { o, u, v, sea }) => {
    const Tn = MB.terrain, G = MB.geom, W = (a, c) => [o[0] + u[0] * a + v[0] * c, o[1] + u[1] * a + v[1] * c], ps = Tn.padPolys(Object.assign({}, r, { shore: { level: arg.level && arg.level.map((p) => W(p[0], p[1])) } })), M = 8, fr = lot.front, us = arg.lot.map((p) => p[0]), vs = arg.lot.map((p) => p[1]);
    let zp = 0; for (const p of r.footprint) zp += Tn.heightAt(p[0], p[1]) / r.footprint.length; if (fr) zp = Math.max(zp, Tn.groundAt((fr[0][0] + fr[1][0]) / 2, (fr[0][1] + fr[1][1]) / 2) + 0.1); zp = Math.max(zp, sea + 0.6) - 0.05;
    const [su, sv, tv] = arg.room ? [arg.room, Math.min(25, arg.room), arg.room] : [20, 25, 85], U0 = Math.floor(Math.min(...us)) - su, V0 = Math.floor(Math.min(...vs)) - sv, nu = Math.ceil(Math.max(...us)) + su + 1 - U0, nv = Math.ceil(Math.max(...vs)) + tv + 1 - V0, g = new Float32Array(nu * nv);
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = U0 + i, c = V0 + j, [x, y] = W(a, c); let z = Tn.heightAt(x, y), wr = 0, d = 1e9, q = null;
      for (const l of arg.street) for (let k = 0; k + 1 < l.length; k++) { const A = l[k], B = l[k + 1], X = B[0] - A[0], Y = B[1] - A[1], t = Math.max(0, Math.min(1, ((a - A[0]) * X + (c - A[1]) * Y) / (X * X + Y * Y || 1))), e = Math.hypot(A[0] + X * t - a, A[1] + Y * t - c); if (e < d) (d = e), (q = [A[0] + X * t, A[1] + Y * t]); }
      if (q && d < arg.half + 10) { const w = W(q[0], q[1]); wr = 1 - smooth((d - arg.half - 4) / 6); z += (Tn.groundAt(w[0], w[1]) - z) * wr; }
      let wp = 0; for (const fp of ps) wp = Math.max(wp, G.pointInPoly(fp, x, y) ? 1 : 1 - smooth(MB.ref.ringDist(fp, x, y) / M)); if (wp > 0) z += (zp - z) * (wp >= 1 ? 1 : wp * (1 - wr)); g[j * nu + i] = z - sea;
    }
    return (a, c) => { const x = Math.max(0, Math.min(nu - 1.001, a - U0)), y = Math.max(0, Math.min(nv - 1.001, c - V0)), i = Math.floor(x), j = Math.floor(y), s = x - i, t = y - j, k = j * nu + i; return (g[k] * (1 - s) + g[k + 1] * s) * (1 - t) + (g[k + nu] * (1 - s) + g[k + nu + 1] * s) * t; };
  };
  S.groundOf = groundOf; // (a home's lot too: js/home-plan.js)
  const near = (a, b, p) => { const x = b[0] - a[0], y = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1))); return Math.hypot(a[0] + x * t - p[0], a[1] + y * t - p[1]); };
  S.of = (b, lot, type, r) => {
    const B = MB.buildings, Tn = MB.terrain, R = MB.roads, kind = B.character(type), fd = r.frontDir; if (!Q.WATERSIDE[kind] || !lot || !fd || !Tn.exists() || !r.footprint || r.footprint.length < 3) return null;
    const v = [-fd[0], -fd[1]], u = [v[1], -v[0]], o = MB.poly.centroid(r.footprint).map(r2), loc = (p) => [r2((p[0] - o[0]) * u[0] + (p[1] - o[1]) * u[1]), r2((p[0] - o[0]) * v[0] + (p[1] - o[1]) * v[1])], sea = Tn.seaLevel();
    const parts = [{ footprint: r.footprint, facades: r.facades, structure: r.structure }, ...(r.sections || []).filter((s) => !(s.z > 0))], solid = parts.filter((s) => !s.structure), porches = parts.filter((s) => s.structure === 'porch'); if (!solid.length) return null;
    // the front door: on the side facing the front, a stoop's depth out from it; the foot of the porch's steps
    let door = null, steps = null; const side = (p, i, t, d) => { const a = loc(p.footprint[i]), c = loc(p.footprint[(i + 1) % p.footprint.length]), l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, n = [(c[1] - a[1]) / l, -(c[0] - a[0]) / l]; return { at: [a[0] + (c[0] - a[0]) * t + n[0] * d, a[1] + (c[1] - a[1]) * t + n[1] * d], n, l }; };
    for (const p of solid) (p.facades || []).forEach((f, i) => { const q = f && f.door != null && side(p, i, 0, 0); if (q && q.n[1] < -0.7 && !door) { const bays = Math.max(1, Math.floor(q.l / (f.spacing || 3))); door = side(p, i, (Math.min(bays - 1, Math.floor(f.door * bays)) + 0.5) / bays, 3).at; } });
    const all = solid.flatMap((p) => rects(p.footprint.map(loc))); if (!door) { const w = all.slice().sort((a, c) => a[1] - c[1])[0]; door = [(w[0] + w[2]) / 2, w[1] - 3]; }
    for (const p of porches) for (const [i, t] of p.stepsAt || []) { const n = p.footprint.length, m = Math.max(1, Math.round(side(p, i % n, 0, 0).l / 2.6)); steps = steps || side(p, i % n, (Math.min(m - 1, Math.floor(t * m)) + 0.5) / m, 5.5).at; }
    const street = [], C = o; let half = 0, curb = 0; for (const s of D.list('roads.segments')) { const g = R.geo(s); if (!g || !g.poly || !g.poly.some((p, i) => i && near(g.poly[i - 1], p, C) < 170)) continue; const d = R.dims(s); street.push(g.poly.map(loc)); half = Math.max(half, d.total / 2); curb = Math.max(curb, d.roadway / 2); }
    // (the front yard is level too, from the door's part out to the street: nobody walks down a bank to the front door)
    let level = null; { const w = all.filter((q) => q[0] < door[0] && q[2] > door[0]).sort((a, c) => a[1] - c[1])[0]; let e = null; if (w) for (const l of street) for (let k = 0; k + 1 < l.length; k++) for (const c of [w[0], door[0], w[2]]) { const A = l[k], B1 = l[k + 1]; if ((A[0] - c) * (B1[0] - c) > 0 || A[0] === B1[0]) continue; const y = A[1] + ((B1[1] - A[1]) * (c - A[0])) / (B1[0] - A[0]); if (y < w[1] && (e == null || y > e)) e = y; } if (e != null && w[1] - e - half - 3 > 1 && w[1] - e < 60) level = [[w[0], e + half + 3], [w[2], e + half + 3], [w[2], w[1] + 0.5], [w[0], w[1] + 0.5]].map((p) => p.map(r2)); }
    const arg = { level, kind, lot: lot.polygon.map(loc), building: all, porch: porches.flatMap((p) => rects(p.footprint.map(loc))), door: door.map(r2), steps: steps && steps.map(r2), street, half: r2(half || 4.5) }, key = JSON.stringify([arg, o, u, b.seed | 0, Tn.version, sea]);
    let got = memo.get(key); if (got === undefined) { const p = MB.shoreCarve.carve(Object.assign({ h: groundOf(arg, r, lot, { o, u, v, sea }) }, arg), { seed: b.seed | 0 }); got = p && { level: level && level.map((q) => [r2(o[0] + u[0] * q[0] + v[0] * q[1]), r2(o[1] + u[1] * q[0] + v[1] * q[1])]), o, u: u.map(r4), v: v.map(r4), sea: r2(sea), half: arg.half, curb: r2(curb || 3.4), street: street.map((l) => l.filter((q, i) => i % 2 === 0 || l.length < 8)), areas: p.areas, stalls: p.stalls, notes: p.problems }; if (memo.size > 40) memo.clear(); memo.set(key, got); }
    return got && JSON.parse(JSON.stringify(got));
  };

  const over = (a, b, e = 0.02) => a[0] < b[2] - e && a[2] > b[0] + e && a[1] < b[3] - e && a[3] > b[1] + e;
  const CARS = ['#8d9399', '#2b2d30', '#f1f0ea', '#7a2a26', '#2f4566', '#b9b4a6', '#5a6a5a', '#c8c9cb'];
  S.world = (L) => (a, c) => [L.o[0] + L.u[0] * a + L.v[0] * c, L.o[1] + L.u[1] * a + L.v[1] * c];
  S.pad = (b) => {
    const L = b.resolved && b.resolved.shore, B = MB.buildings; if (!L) return null;
    const world = S.world(L), local = (p) => [(p[0] - L.o[0]) * L.u[0] + (p[1] - L.o[1]) * L.u[1], (p[0] - L.o[0]) * L.v[0] + (p[1] - L.o[1]) * L.v[1]], of = (k) => L.areas.filter((a) => a.kind === k), box = (r) => ({ u0: r[0], u1: r[2], v0: r[1], v1: r[3] }), rng = B.rng(b.seed | 0, 'shorepad'), bl = of('building').map((a) => a.rect);
    const B0 = [Math.min(...bl.map((r) => r[0])), Math.min(...bl.map((r) => r[1])), Math.max(...bl.map((r) => r[2])), Math.max(...bl.map((r) => r[3]))], fw = of('front walk')[0];
    const out = { world, local, kind: B.character(B.type(b.buildingType)), plan: 'waterfront', brand: B.brand(b), strip: 0, loop: null, paved: [], walk: box(fw ? fw.rect : [B0[0], B0[1] - 1.9, B0[2], B0[1]]), walks: [], marks: [], entries: [], stalls: [], lane: null, window: null, signs: [], lights: [], props: [], trees: [], wall: { v: B0[1], u0: B0[0], u1: B0[2], v1: B0[3] }, apron: 0, seg: null, s: 0, sU: 0, side: 1, dir: 1 };
    const prop = (t, u, v, along, len, w, h, color, more) => out.props.push(Object.assign({ t, u, v, along, len, w, h, color }, more));
    // (paving that doesn't lie twice over itself)
    const paved = []; for (const r of [...of('boat yard'), ...of('aisle'), ...of('parking')].map((a) => a.rect.slice())) { let l = [r]; for (const q of paved) l = l.flatMap((p) => { if (!over(p, q, 0.001)) return [p]; const o = []; if (p[0] < q[0]) o.push([p[0], p[1], q[0], p[3]]); if (p[2] > q[2]) o.push([q[2], p[1], p[2], p[3]]); const a = Math.max(p[0], q[0]), c = Math.min(p[2], q[2]); if (p[1] < q[1]) o.push([a, p[1], c, q[1]]); if (p[3] > q[3]) o.push([a, q[3], c, p[3]]); return o; }); paved.push(...l); }
    out.paved = paved.map(box); for (const k of ['side walk', 'path', 'harbor walk']) for (const a of of(k)) out.walks.push(box(a.rect));
    for (const s of L.stalls) {
      const r = s.rect, c = [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2], q = box(r); out.stalls.push(q); if (s.accessible) { q.accessible = true; out.marks.push(Object.assign({ t: 'hatch' }, box(s.stripe)), { t: 'access', u: c[0], v: c[1], face: s.face }); }
      if (rng() < (s.accessible ? 0.2 : 0.6)) prop('car', c[0], c[1] + (rng() - 0.5) * 0.3, true, 4.6, 1.85, 1.5, CARS[Math.floor(rng() * CARS.length)]);
    }
    for (const a of of('dumpsters')) { const r = a.rect; prop('enclosure', (r[0] + r[2]) / 2, (r[1] + r[3]) / 2, !!a.face[0], 3.2, 2.8, 1.9, '#9a948a', { open: a.face }); }
    const hard = L.areas.map((a) => a.rect).concat(L.stalls.map((s) => s.rect)), clear = (u, v, e) => !hard.some((q) => over(q, [u - e, v - e, u + e, v + e]));
    // lamps at the corners of the parking and along the harbor walk; the club's sign by the top of the steps
    for (const a of of('parking')) for (const u of [a.rect[0] - 0.7, a.rect[2] + 0.7]) { const v = a.rect[1] < of('aisle')[0].rect[1] ? a.rect[1] - 0.7 : a.rect[3] + 0.7; if (clear(u, v, 0.25) && !out.lights.some((q) => Math.hypot(q.u - u, q.v - v) < 12)) out.lights.push({ u, v, h: 5 }); }
    const st = of('steps')[0]; if (st) for (const d of [3.4, -3.4, 4.6, -4.6]) { const u = (st.rect[0] + st.rect[2]) / 2 + d, v = st.rect[1] - 0.6; if (!out.signs.length && clear(u, v, 1.6)) out.signs.push({ t: 'monument', u, v, h: 1.6, panels: 1 }); }
    return out;
  };
})();
