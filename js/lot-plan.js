/* A building's lot laid out as areas (js/lot-rules.js, js/lot-carve.js) in the app: where the building stands on
 * it, and the pad js/furniture.js F.pad gives everything that draws or drives on it. Only a building made since
 * (b.lotPlan, js/buildings.js B.create) has one: it is kept in b.resolved.lot, so a saved map keeps its lots.
 *   lotPlan.takes(type)            a kind of place the rules cover
 *   lotPlan.of(b, lot, type, fp)   (fp: where it would stand otherwise) { fp: a footprint like B.computeFootprint's, lot: the plan }, or null (the old way)
 *   lotPlan.pad(b, base)           the pad, from b.resolved.lot
 */
(function () {
  const MB = window.MB, P = (MB.lotPlan = {}), Q = MB.lotRules, D = MB.doc;
  const r2 = (v) => Math.round(v * 100) / 100, memo = new Map();
  // (a bank, a pharmacy: always; the rest where they stand back from the street behind parking, not in a street's wall)
  const own = (kind) => kind === 'bank' || kind === 'pharmacy', back = (type) => !!type.hug || (((type.setbacks || {}).front || 0) >= 8 && !type.flush && !type.streetWall);
  const carved = (type, kind) => !!Q.KINDS[kind] && (own(kind) || (kind === 'office' ? Q.OFFICES.includes(type.id) : back(type)));
  P.takes = (type) => { if (!type) return false; const kind = MB.buildings.character(type); return carved(type, kind) || Q.PATHS.includes(kind) || MB.worksPlan.takes(type) || MB.fuelPlan.takes(type); }; // (a gas station: js/fuel-plan.js; a works and its yard: js/works-plan.js)
  // the biggest rectangle of the lot with its front on the street: [u0, u1, depth]
  const roomOf = (pl, len) => {
    const cross = (i, t) => { const o = []; for (let k = 0; k < pl.length; k++) { const p = pl[k], q = pl[(k + 1) % pl.length]; if ((p[i] <= t && q[i] > t) || (q[i] <= t && p[i] > t)) o.push(p[1 - i] + ((q[1 - i] - p[1 - i]) * (t - p[i])) / (q[i] - p[i])); } return o; };
    const V = Math.max(...pl.map((p) => p[1])); let best = null;
    for (const s of [1, 0.94, 0.88, 0.82, 0.76, 0.7]) {
      let lo = 0, hi = len, top = V * s;
      for (let v = 0.3; v < V * s - 0.05; v += 0.7) { const x = cross(1, v); if (x.length > 1) { lo = Math.max(lo, Math.min(...x)); hi = Math.min(hi, Math.max(...x)); } }
      for (let u = lo + 0.3; u < hi; u += 0.7) { const y = cross(0, u); if (y.length > 1) top = Math.min(top, Math.max(...y)); }
      if (hi - lo > 5 && (!best || (hi - lo) * top > (best[1] - best[0]) * best[2] * 1.02)) best = [lo, hi, top];
    }
    return best;
  };
  P.roomOf = roomOf;
  P.of = (b, lot, type, was) => {
    const B = MB.buildings, K = MB.interiorKinds, f = lot && B.frontFrame(lot); if (!f || !P.takes(type)) return null;
    const kind = B.character(type), left = MB.roads.driveSide() === 'left', drives = B.drives(b, kind), biome = B.biomeIdOf(b, lot), shaped = !own(kind) && !MB.worksPlan.takes(type) && !MB.fuelPlan.takes(type);
    // (an L, a wing, a corner cut off: such a building keeps its shape and its old sort of lot; so does Japan's)
    if (shaped && (!carved(type, kind) || left || !was || was.area < was.w * was.d * 0.97)) return null;
    const key = JSON.stringify([kind, type.id, b.seed, lot.polygon, lot.front, left, drives, biome, shaped && [was.w, was.d]]);
    let got = memo.get(key);
    if (got === undefined) { got = work(); if (memo.size > 400) memo.clear(); memo.set(key, got); }
    return got && { fp: Object.assign({}, got.fp, { frame: f }), lot: JSON.parse(JSON.stringify(got.lot)) };
    function work() {
      const room = roomOf(lot.polygon.map(f.local), f.len); if (!room) return null;
      if (MB.worksPlan.takes(type)) return MB.worksPlan.of(b, lot, type, room, f);
      if (MB.fuelPlan.takes(type)) return MB.fuelPlan.of(b, lot, type, room, f);
      const [lo, hi, deep] = room, W = hi - lo, sz = B.rng(b.seed, 'size'), dr = B.rng(b.seed | 0, 'drivelanes'), t = dr(), atm = dr() < 0.5;
      let d = type.minDepth + sz() * Math.max(0, type.maxDepth - type.minDepth), w = type.minWidth + sz() * Math.max(0, type.maxWidth - type.minWidth); if (shaped && !(d > 0)) d = was.d; if (shaped && !(w > 0)) w = was.w;
      const p = MB.lotCarve.carve({ W, D: deep, kind, w, d, least: shaped ? [Math.min(w, type.minWidth || 14), Math.min(d, type.minDepth || d)] : null, door: w / 2, back: w / 2, look: K.lookOf(biome, left ? 'jp' : 'us'), drive: drives ? { at: (dd, ww) => K.drivePlan(kind, dd, ww).at, lanes: t < 0.35 ? 1 : t < 0.8 ? 2 : 3 } : null }, { seed: b.seed | 0 });
      if (!p) return null;
      // (the plan is seen from above with the street below it: turned over where the lot's own frame runs the
      // other way, and once more where people drive on the left)
      const flip = f.u[0] * f.v[1] - f.u[1] * f.v[0] < 0 !== left, U = (u) => r2(flip ? hi - u : lo + u), R = (r) => { const a = U(r[0]), c = U(r[2]); return [Math.min(a, c), r2(r[1]), Math.max(a, c), r2(r[3])]; }, F = (v) => v && [flip ? -v[0] : v[0], v[1]];
      const bl = R(p.building), poly = [[bl[0], bl[1]], [bl[2], bl[1]], [bl[2], bl[3]], [bl[0], bl[3]]].map((q) => f.world(q[0], q[1])).map((q) => [r2(q[0]), r2(q[1])]), ww = bl[2] - bl[0], dd = bl[3] - bl[1];
      const lane = p.lane && { side: (p.lane.side === 'hi') !== flip ? 'hi' : 'lo', way: p.lane.dir, n: p.lane.n, atm: p.lane.n > 1 && atm, rect: R(p.lane.rect) };
      return {
        fp: { polygon: poly, area: ww * dd, w: ww, d: dd, ext: { u0: bl[0], u1: bl[2], v0: bl[1], v1: bl[3] }, irregular: false },
        lot: { layout: p.layout, room: [r2(lo), r2(hi), r2(deep)], building: bl, lane, areas: p.areas.filter((a) => a.kind !== 'building').map((a) => ({ kind: a.kind, rect: R(a.rect), ...(a.face ? { face: F(a.face) } : {}) })), cuts: p.cuts.map((c) => { const q = R([c.u0, 0, c.u1, 1]); return { u0: q[0], u1: q[2], way: c.way }; }), stalls: p.stalls.map((s) => ({ rect: R(s.rect), face: F(s.face), ...(s.accessible ? { accessible: true, stripe: R(s.stripe) } : {}) })) },
      };
    }
  };

  const over = (a, b, e = 0.02) => a[0] < b[2] - e && a[2] > b[0] + e && a[1] < b[3] - e && a[3] > b[1] + e;
  // the floor a list of rectangles covers, as rectangles that don't overlap (never nearer the street than v0)
  const tiles = (l, v0) => {
    const us = [...new Set(l.flatMap((r) => [r[0], r[2]]))].sort((a, b) => a - b), out = [];
    for (let i = 0; i + 1 < us.length; i++) {
      const a = us[i], c = us[i + 1]; if (c - a < 0.02) continue;
      const runs = [];
      for (const [p, q] of l.filter((r) => r[0] < c - 0.01 && r[2] > a + 0.01).map((r) => [Math.max(v0, r[1]), r[3]]).filter((r) => r[1] > r[0]).sort((x, y) => x[0] - y[0])) { const z = runs[runs.length - 1]; if (z && p < z[1] + 0.05) z[1] = Math.max(z[1], q); else runs.push([p, q]); }
      for (const [p, q] of runs) { const z = out.find((t) => Math.abs(t.u1 - a) < 0.03 && Math.abs(t.v0 - p) < 0.01 && Math.abs(t.v1 - q) < 0.01); if (z) z.u1 = c; else out.push({ u0: a, u1: c, v0: p, v1: q }); }
    }
    return out;
  };
  const CARS = ['#8d9399', '#2b2d30', '#f1f0ea', '#7a2a26', '#2f4566', '#b9b4a6', '#5a6a5a', '#c8c9cb'];
  P.pad = (b, frontage) => {
    const B = MB.buildings, L = b.resolved && b.resolved.lot, lot = D.get('lots', b.lot), f = L && lot && B.frontFrame(lot); if (!f) return null;
    const kind = B.character(B.type(b.buildingType)), bl = L.building, strip = Q.STRIP, rng = B.rng(b.seed | 0, 'lotpad'), of = (k) => L.areas.filter((a) => a.kind === k).map((a) => a.rect), box = (r) => ({ u0: r[0], u1: r[2], v0: r[1], v1: r[3] });
    const out = { world: f.world, local: f.local, kind, plan: L.layout, brand: B.brand(b), strip, loop: null, paved: [], walk: null, walks: [], marks: [], entries: [], stalls: [], lane: null, window: null, signs: [], lights: [], props: [], trees: [], wall: { v: bl[1], u0: bl[0], u1: bl[2], v1: bl[3] }, apron: 0, seg: null, s: 0, sU: 0, side: 1 };
    const prop = (t, u, v, along, len, w, h, color, more) => out.props.push(Object.assign({ t, u, v, along, len, w, h, color }, more));
    const geo = frontage(lot, f.world, f.len, out), drives = ['driveway', 'aisle', 'one-way drive', 'bypass', 'forecourt', 'garage apron'].flatMap(of), solid = drives.concat(of('drive-up lane')), stops = of('loading').concat(of('dumpsters'));
    // (a gas station's forecourt goes round the building: never through its floor)
    const round = (r) => (over(r, bl) ? [[r[0], r[1], r[2], bl[1]], [r[0], bl[1], bl[0], bl[3]], [bl[2], bl[1], r[2], bl[3]], [r[0], bl[3], r[2], r[3]]].filter((q) => q[2] - q[0] > 0.02 && q[3] - q[1] > 0.02) : [r]);
    out.paved = tiles((L.fuel ? solid.flatMap(round) : solid).concat(stops, of('parking'), of('accessible parking')), strip);
    for (const c of L.cuts) out.entries.push({ u0: c.u0, u1: c.u1, way: c.way });
    out.walk = box(of('front walk')[0]);
    // ---- walks: beside the building, and in from the street, painted across where cars go
    for (const r of of('side walk')) out.walks.push(box(r));
    for (const r of of('path')) {
      const x = solid.filter((q) => over(q, r)).map((q) => [Math.max(r[1], q[1]), Math.min(r[3], q[3])]).sort((p, q) => p[0] - q[0]); let v = r[1];
      for (const [a, c] of [...x, [r[3], r[3]]]) { if (a - v > 0.05) out.walks.push({ u0: r[0], u1: r[2], v0: v, v1: a }); if (c > Math.max(a, v)) out.marks.push({ t: 'zebra', u0: r[0], u1: r[2], v0: Math.max(a, v), v1: c }); v = Math.max(v, c); }
    }
    // ---- the lane and its window, where the room inside has it (interior-kinds.js K.drivePlan)
    if (L.lane) {
      const l = L.lane, r = l.rect, s = l.side === 'hi' ? 1 : -1;
      out.lane = { side: l.side, way: l.way, u: (r[0] + r[2]) / 2, v0: r[1], v1: r[3], back: (r[0] + r[2]) / 2, w: r[2] - r[0], n: l.n, atm: l.atm };
      out.window = { u: s > 0 ? bl[2] : bl[0], v: bl[1] + MB.interiorKinds.drivePlan(kind, bl[3] - bl[1], bl[2] - bl[0]).at, n: [s, 0] };
    }
    // ---- the stalls, about half of them taken; a shop's own trucks' floor hatched
    for (const s of L.stalls) {
      const r = s.rect, q = Object.assign(box(r), s.face[0] ? { across: true } : {}), c = [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2]; out.stalls.push(q);
      if (s.accessible) { q.accessible = true; if (s.stripe) out.marks.push(Object.assign({ t: 'hatch' }, box(s.stripe))); out.marks.push({ t: 'access', u: c[0], v: c[1], face: s.face }); }
      if (rng() < (s.accessible ? 0.2 : 0.5)) prop('car', c[0], c[1] + (s.face[0] ? 0 : (rng() - 0.5) * 0.3), !s.face[0], 4.6, 1.85, 1.5, CARS[Math.floor(rng() * CARS.length)], s.face[0] ? { face: -s.face[0] } : {});
    }
    for (const r of of('loading')) out.marks.push(Object.assign({ t: 'hatch', yellow: true }, box(r)));
    for (const a of L.areas) if (a.kind === 'dumpsters') { const r = a.rect; prop('enclosure', (r[0] + r[2]) / 2, (r[1] + r[3]) / 2, !!a.face[0], 3.2, 2.8, 1.9, '#9a948a', { open: a.face }); }
    // ---- the sign by the street, lights and trees in what is planted
    const clear = (u0, u1, v0, v1) => ![...solid, ...stops, ...L.stalls.map((s) => s.rect), ...of('accessible parking'), ...of('path'), ...of('front walk'), ...of('side walk'), bl].some((q) => over(q, [u0, v0, u1, v1])) && !L.cuts.some((c) => c.u0 < u1 && c.u1 > u0 && v0 < strip);
    const [lo, hi, deep] = L.room, spots = []; for (let u = lo + 2.2; u <= hi - 2.2; u += 0.5) if (clear(u - 1.7, u + 1.7, 0.3, 1.6)) spots.push(u);
    const parked = (u) => L.stalls.some((s) => s.rect[0] < u + 0.7 && s.rect[2] > u - 0.7 && s.rect[1] < 2.4), cu = L.cuts.length ? (L.cuts[0].u0 + L.cuts[0].u1) / 2 : lo; spots.sort((p, q) => parked(p) - parked(q) || Math.abs(p - cu) - Math.abs(q - cu)); // (never at a car's nose where there is another place)
    if (spots.length) out.signs.push(Object.assign({ u: spots[0], v: 0.95 }, own(kind) ? { t: 'monument', h: 1.6, panels: 1 } : MB.furniture.signFor(b, kind, B.rng(b.seed | 0, 'lotsign'))));
    const vill = bl[1] < 9, h = vill ? 5 : 7.5, sg = out.signs[0];
    const paved = [...solid, ...stops, ...L.stalls.map((q) => q.rect), ...of('accessible parking')], byPaving = (p) => paved.some((q) => Math.hypot(Math.max(q[0] - p[0], 0, p[0] - q[2]), Math.max(q[1] - p[1], 0, p[1] - q[3])) < 5); // (never alone on the grass behind)
    for (const [eu, ev] of [[lo + 0.4, strip + 0.5], [hi - 0.4, strip + 0.5], [lo + 0.4, deep - 0.4], [hi - 0.4, deep - 0.4]]) {
      let best = null; for (let i = 0; i < 40 && !best; i++) for (const p of [[eu, ev + (ev < deep / 2 ? i : -i) * 0.5], [eu + (eu < (lo + hi) / 2 ? i : -i) * 0.5, ev]]) if (!best && clear(p[0] - 0.25, p[0] + 0.25, p[1] - 0.25, p[1] + 0.25) && !(sg && Math.hypot(p[0] - sg.u, p[1] - sg.v) < 2.6) && Math.hypot(Math.max(bl[0] - p[0], 0, p[0] - bl[2]), Math.max(bl[1] - p[1], 0, p[1] - bl[3])) > 1) best = p;
      if (best && byPaving(best) && !out.lights.some((q) => Math.hypot(q.u - best[0], q.v - best[1]) < 7)) out.lights.push({ u: best[0], v: best[1], h });
    }
    for (const r of of('planting')) if (r[2] - r[0] > 4.4 && r[3] - r[1] > 4.4 && out.trees.length < 5) {
      const u = (r[0] + r[2]) / 2, v = (r[1] + r[3]) / 2; if (Math.hypot(Math.max(bl[0] - u, 0, u - bl[2]), Math.max(bl[1] - v, 0, v - bl[3])) > 4.4 && !out.lights.some((q) => Math.hypot(q.u - u, q.v - v) < 3)) out.trees.push({ u, v });
    }
    // ---- tables on the terrace beside a restaurant; what stands by a store's door
    for (const r of of('patio')) {
      const tw = r[2] - r[0], td = r[3] - r[1], dir = r[0] > (bl[0] + bl[2]) / 2 ? 1 : -1, wallU = dir > 0 ? r[0] : r[2], nu = Math.max(1, Math.floor((tw - 0.4) / 3.2)), nv = Math.max(1, Math.floor((td - 0.4) / 3.2));
      prop('terrace', (r[0] + r[2]) / 2, (r[1] + r[3]) / 2, false, tw, td, 0.9, '#b9b1a2', { away: dir });
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) prop('table', wallU + (dir * tw * (i + 0.5)) / nu, r[1] + (td * (j + 0.5)) / nv, false, 1, 1, 2.4, out.brand, { terrace: true, chairs: true });
    }
    if (kind === 'convenience') { const u = (bl[0] + bl[2]) / 2 + (bl[2] - bl[0]) * 0.3; prop('icebox', u, bl[1] - 0.5, false, 1.6, 0.8, 1.3, '#eef2f4'); prop('propane', u + 2, bl[1] - 0.5, false, 1.3, 0.8, 1.7, '#e8e8e4'); }
    // (posts along the walk where cars come up to it)
    const wk = out.walk; if (['pharmacy', 'convenience', 'fastfood', 'donut'].includes(kind)) for (let u = wk.u0 + 1; u < wk.u1 - 0.5; u += 2.4) if (out.paved.some((r) => u > r.u0 && u < r.u1 && Math.abs(r.v1 - wk.v0) < 0.3) && !of('path').some((r) => u > r[0] - 0.3 && u < r[2] + 0.3)) prop('bollard', u, wk.v0 + 0.15, false, 0.2, 0.2, 1.0, '#e3b21c');
    if (geo) {
      const m = (lo + hi) / 2, p = f.world(m, 0), p2 = f.world(m + 1, 0), st = MB.roads.stationAt(geo, p[0], p[1]);
      out.s = st.s; out.sU = m; out.dir = MB.roads.stationAt(geo, p2[0], p2[1]).s >= st.s ? 1 : -1; out.side = st.side;
    }
    return L.fuel ? MB.fuelPlan.pad(b, out) : out;
  };
})();
