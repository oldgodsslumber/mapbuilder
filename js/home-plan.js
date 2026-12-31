/* A home's lot laid out as areas (js/home-rules.js, js/home-carve.js) in the app. Only a home made since (b.homePlan,
 * js/buildings.js B.create) has one: it is kept in b.resolved.home, so a saved map keeps its yards, and it is carved again
 * only when the house, its lot or the yard's own choices change. The driveway and walk (furniture.js F.dress), the
 * detached garage (r.garage), the yard's trees (treegen.js) and the garden (garden.js, js/home-yard.js) all read it.
 *   homePlan.takes(type)                    a kind of house the rules cover
 *   homePlan.finish(b, lot, design, type, r)   r with its plan (and its garage) in it
 *   homePlan.deeper(lot, type, seed)        how much further back than its type an estate stands, on a lot with the depth
 *   homePlan.dress(b, out)                  the driveway and the front walk, as F.dress has them
 */
(function () {
  const MB = window.MB, P = (MB.homePlan = {}), Q = MB.homeRules, D = MB.doc, G = MB.geom, memo = new Map(), r2 = (v) => Math.round(v * 100) / 100;
  P.takes = (type) => !!type && !MB.buildings.character(type) && !!Q.HOUSES[type.id];

  const SEA = (x, y) => MB.terrain.groundAt(x, y) - MB.terrain.seaLevel(), painted = (x, y) => !!(MB.areas && MB.areas.hit('water', x, y));
  // is there water on the lot or this near it?
  const atWater = (poly) => poly.some((p, i) => { const q = poly[(i + 1) % poly.length], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 12)); for (let k = 0; k < n; k++) for (const d of [0, 10, 20, 30]) for (let a = 0; a < (d ? 8 : 1); a++) { const x = p[0] + ((q[0] - p[0]) * k) / n + Math.cos((a * Math.PI) / 4) * d, y = p[1] + ((q[1] - p[1]) * k) / n + Math.sin((a * Math.PI) / 4) * d; if (SEA(x, y) < 0 || painted(x, y)) return true; } return false; });

  P.deeper = (lot, type) => {
    const T = Q.HOUSES[type.id], f = lot && MB.buildings.frontFrame(lot), X = Q.DEEPER; if (!T || !T.estate || !f) return 0;
    const e = f.ext(lot.polygon), sea = MB.terrain.exists() ? MB.terrain.seaLevel() : null, runs = [0.3, 0.5, 0.7].map((t) => { const u = f.len * t; let v = 0.5; while (v < e.v1) { const p = f.world(u, v); if (v > 1 && (!G.pointInPoly(lot.polygon, p[0], p[1]) || (sea != null && MB.terrain.groundAt(p[0], p[1]) < sea + Q.SHORE.dry))) break; v += 1; } return v; });
    const spare = Math.min(...runs) - ((type.setbacks || {}).front || 0) - (type.maxDepth || 14) - X.back; return spare > 0 ? r2(Math.min(X.most, spare * X.share)) : 0;
  };

  // what js/home-carve.js needs to know about the house as it stands
  function input(b, lot, type, r) {
    const B = MB.buildings, Y = MB.yard, f = B.frontFrame(lot), v = Object.assign({}, b, { resolved: Object.assign({}, r) }), loc = (p) => f.local(p).map(r2), dir = (x, y) => [r2(x * f.u[0] + y * f.u[1]), r2(x * f.v[0] + y * f.v[1])];
    const ex = Y.extras(v), porches = (ex ? ex.porchAreas : []).map((pa) => { const at = (s, o) => loc([pa.a[0] + pa.tx * s + pa.nx * o, pa.a[1] + pa.ty * s + pa.ny * o]); return { front: !!pa.front, style: pa.style, poly: [at(pa.c - pa.W / 2, 0), at(pa.c + pa.W / 2, 0), at(pa.c + pa.W / 2, pa.dp), at(pa.c - pa.W / 2, pa.dp)] }; });
    const steps = Y.stepZones(v).filter((z) => !(r.garage && r.garage.kind === 'detached' && G.nearestOnPoly([...r.garage.polygon, r.garage.polygon[0]], z.x, z.y).d < 0.3)).map((z) => ({ at: loc([z.x, z.y]), n: dir(z.nx, z.ny), hw: r2(z.hw), reach: r2(z.reach) }));
    // (a row house with its garage under it, yard.js Y.garageUnder: the strip behind the door stands in for a garage built
    // on, so its apron is the driveway and nothing is fenced or planted across it)
    const cf = type.garageUnder ? Y.ccw(r.footprint) : null, gu = cf ? Y.garageUnder(v, cf) : null; let under = null;
    if (gu) { const p = cf[gu.i], q = cf[(gu.i + 1) % cf.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, us = [gu.s0, gu.s1].map((s) => loc([p[0] + ((q[0] - p[0]) * s) / l, p[1] + ((q[1] - p[1]) * s) / l])), u0 = Math.min(us[0][0], us[1][0]) - 0.35, u1 = Math.max(us[0][0], us[1][0]) + 0.35, v0 = Math.min(us[0][1], us[1][1]); under = [[u0, v0], [u1, v0], [u1, v0 + 0.5], [u0, v0 + 0.5]]; }
    return { type: type.id, lot: lot.polygon.map(loc), house: r.footprint.map(loc), garage: r.garage && r.garage.kind === 'attached' ? r.garage.polygon.map(loc) : under, alley: r.garage && r.garage.kind === 'alley' ? r.garage.polygon.map(loc) : null, porches, steps };
  }
  // the ground the yard will have, the house on it (js/shore-plan.js), in meters over the water
  function groundOf(lot, r, f, o, shore) {
    const Tn = MB.terrain, R = MB.roads, sea = Tn.exists() ? Tn.seaLevel() : 0; if (!Tn.exists()) return () => 5;
    const org = f.world(0, 0), c = MB.poly.centroid(lot.polygon), street = []; let half = 4.5;
    for (const s of D.list('roads.segments')) { const g = R.geo(s); if (!g || !g.poly || !g.poly.some((p, i) => { if (!i) return false; const a = g.poly[i - 1], x = p[0] - a[0], y = p[1] - a[1], t = Math.max(0, Math.min(1, ((c[0] - a[0]) * x + (c[1] - a[1]) * y) / (x * x + y * y || 1))); return Math.hypot(a[0] + x * t - c[0], a[1] + y * t - c[1]) < 90; })) continue; street.push(g.poly.map(f.local)); half = Math.max(half, R.dims(s).total / 2); }
    const h = MB.shorePlan.groundOf({ lot: o.lot, street, half, room: shore ? 62 : 3 }, { footprint: r.footprint }, lot, { o: org, u: f.u, v: f.v, sea }), pw = shore && lot.polygon.some((p) => [0, 12, 24].some((d) => [0, 1, 2, 3, 4, 5, 6, 7].some((a) => painted(p[0] + Math.cos((a * Math.PI) / 4) * d, p[1] + Math.sin((a * Math.PI) / 4) * d))));
    return pw ? (u, v) => { const p = f.world(u, v); return painted(p[0], p[1]) ? -0.3 : h(u, v); } : h; // (a painted pond: water, never deep enough for a dock)
  }

  const ORDINARY = ['drive', 'driveWidth', 'garage', 'carport', 'garden', 'porch', 'backPorch', 'doors'];
  P.finish = (b, lot, design, type, r) => {
    const B = MB.buildings, f = lot && B.frontFrame(lot), y = b.yard || {}; if (!f || !r.footprint || r.footprint.length < 3 || !MB.yard || !MB.view3d) return r;
    const base = r, keyOf = (q) => B.hash(JSON.stringify([q.footprint, q.garage && q.garage.kind === 'attached' ? q.garage.polygon : null, q.floors, lot.polygon, lot.front, b.seed, type.id, ORDINARY.map((k) => y[k] ?? null), ...(type.garageUnder ? ['under'] : [])])) >>> 0, key = keyOf(r);
    const withGarage = (gar) => B.resolveWith(Object.assign({}, b, { homeInner: true, homeGarage: gar }), lot, design);
    const was = b.resolved && b.resolved.home && b.resolved.home.key === key ? b.resolved.home : memo.get(b.id + key);
    if (was) { const q = was.garage ? withGarage(was.garage) : r; q.home = was; return q; }
    const shore = MB.terrain.exists() && atWater(lot.polygon), reroll = typeof y.garden === 'number' ? y.garden : 0, left = f.u[0] * f.v[1] - f.u[1] * f.v[0] > 0; // (seen from the street, is low u on the left?)
    const opt = { seed: (b.seed | 0) + reroll * 7717, near: [], beside: [] }; if (y.garage === 'none' || y.carport || (r.garage && r.garage.kind === 'alley')) opt.cars = 0; else if (y.garage === 'detached') opt.garage = true;
    if (y.drive === 'none' || lot.lane) opt.drive = 'none'; else if (y.drive === 'left' || y.drive === 'right') opt.drive = (y.drive === 'left') === left ? 'lo' : 'hi'; if (y.driveWidth) opt.driveWidth = +y.driveWidth;
    const c = MB.poly.centroid(lot.polygon), others = [], docks = [];
    for (const o of D.list('buildings')) { const h = o.id !== b.id && o.resolved && o.resolved.home; if (!h) continue; const l = D.get('lots', o.lot), p = l && l.polygon && l.polygon[0], d = p ? Math.hypot(p[0] - c[0], p[1] - c[1]) : 1e9; if (d > 500) continue; /* (the whole town is gone through for every house: the far ones cost nothing) */ const g = B.frontFrame(l); if (!g) continue; if (d < 60) opt.near.push(h.sig); const c2 = MB.poly.centroid(l.polygon); if (Math.hypot(c2[0] - c[0], c2[1] - c[1]) < (f.ext(lot.polygon).u1 - f.ext(lot.polygon).u0) * 1.6) opt.beside.push(o.buildingType + h.who + h.sig); if (shore && d < 220) for (const a of h.areas) if (['dock', 'gangway', 'float', 'boathouse'].includes(a.kind)) for (let u = a.rect[0]; u <= a.rect[2]; u += 1) for (let v = a.rect[1]; v <= a.rect[3]; v += 1) docks.push(f.local(g.world(u, v))); }
    if (shore) for (const l of D.list('lots')) if (l.id !== lot.id && l.polygon && Math.hypot(l.polygon[0][0] - c[0], l.polygon[0][1] - c[1]) < 220) others.push(l.polygon.map(f.local));
    // (a garage it stands apart from is a piece of the house's own massing: carved, built, and carved again if the house
    // came out any different for it)
    let gar = null, plan = null, q = r, h = null;
    for (let i = 0; i < 3; i++) {
      const o = input(b, lot, type, q); h = h || groundOf(lot, r, f, o, shore); const at = Object.assign(o, { shore, h, others, docks });
      plan = MB.homeCarve.carve(at, i < 2 ? opt : Object.assign({}, opt, { cars: 0, garage: false })); if (!plan) return base;
      const a = plan.areas.find((x) => x.kind === 'garage' && !x.alley), next = a ? { kind: 'detached', bays: a.cars, rect: a.rect } : null;
      if (JSON.stringify(next) === JSON.stringify(gar)) break;
      gar = next; q = gar ? withGarage(gar) : base;
    }
    const home = { key, who: plan.who, sig: plan.sig, garage: gar, areas: plan.areas, paths: plan.paths, edges: plan.edges, trees: plan.trees, lawn: plan.lawn && plan.lawn.map(r2), lines: plan.lines, ...(plan.shoreline ? { shoreline: plan.shoreline } : {}), ...(plan.problems.length ? { notes: plan.problems } : {}) };
    const din = plan.areas.find((x) => x.kind === 'dining' && x.terraced); if (din) home.level = [[din.rect[0], din.rect[1]], [din.rect[2], din.rect[1]], [din.rect[2], din.rect[3]], [din.rect[0], din.rect[3]]].map((p) => f.world(p[0], p[1]).map(r2)); // (the ground under it level with the house: js/terrain.js)
    // (what lies level on a slope is cut into it on the high side and built up on the low)
    if (MB.terrain.exists()) { const LV = ['pool', 'roundpool', 'hottub', 'trampoline', 'overlook', 'firepit', 'tennis', 'forecourt', 'shed', 'poolhouse', 'gazebo', 'greenhouse', 'play', 'vegetables', 'flowers', 'sitting', 'boat', 'bins', 'woodpile'], sea = MB.terrain.seaLevel(), fl = []; for (const x of plan.areas) { if (!LV.includes(x.kind) || (x.kind === 'shed' && !x.rect)) continue; const c4 = [[x.rect[0], x.rect[1]], [x.rect[2], x.rect[1]], [x.rect[2], x.rect[3]], [x.rect[0], x.rect[3]]], z = c4.map((p) => h(p[0], p[1])), lo = Math.min(...z), hi = Math.max(...z); if (hi - lo > 0.18 && lo > 0) { const e = 2, zf = r2(sea + lo + (hi - lo) * 0.65 + 0.05); /* (the ground is drawn from points 4 m apart: leveled past its edges, more built up than cut) */ x.top = zf; fl.push({ poly: [[x.rect[0] - e, x.rect[1] - e], [x.rect[2] + e, x.rect[1] - e], [x.rect[2] + e, x.rect[3] + e], [x.rect[0] - e, x.rect[3] + e]].map((p) => f.world(p[0], p[1]).map(r2)), z: zf, m: 2 }); } } if (fl.length) home.flats = fl; }
    if (memo.size > 60) memo.clear(); memo.set(b.id + key, home); q.home = home; return q;
  };
  // (the garage as js/buildings.js computeFootprint would have built it, for resolveWith)
  P.addGarage = (fp, gar, lot) => {
    const f = MB.buildings.frontFrame(lot), r = gar.rect, poly = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]].map((p) => f.world(p[0], p[1]).map(r2)), pg = MB.poly.area(poly) < 0 ? poly.reverse() : poly, e = f.ext(fp.polygon);
    const out = Object.assign({}, fp), parts = fp.parts || { main: fp.polygon, low: [] }; out.parts = Object.assign({}, parts, { low: parts.low.concat([{ poly: pg, floors: 1, garage: { bays: gar.bays, attached: false, alley: false } }]) });
    out.garage = { kind: 'detached', bays: gar.bays, polygon: pg, drive: (r[0] + r[2]) / 2 < (e.u0 + e.u1) / 2 ? 'low' : 'high' }; return out;
  };

  P.dress = (b, out) => {
    const H = b.resolved.home, dr = H.areas.find((a) => a.kind === 'driveway' && !a.turn), w = H.areas.find((a) => a.kind === 'front walk');
    if (dr) out.drive = { u0: dr.rect[0], u1: dr.rect[2], v0: 0, v1: dr.rect[3], ...(MB.buildings.type(b.buildingType).garageUnder ? { under: true } : {}) };
    if (w && w.to === 'street' && !(b.yard && b.yard.walk === 'none')) out.walk = { u0: w.rect[0], u1: w.rect[2], v0: 0, v1: w.rect[3] };
  };
})();
