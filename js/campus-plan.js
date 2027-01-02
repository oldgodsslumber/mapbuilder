/* A school's grounds (js/campus-carve.js), a police station's (js/station-carve.js) a fire station's (js/fire-carve.js), a hospital's (js/hospital-carve.js) or a Navy base's (js/navy-carve.js), in the app: worked out when the building is placed and kept in
 * b.resolved.shore (campus: true), so a saved map keeps them, the ground graded to them (js/terrain.js). What lies flat
 * is a pad like any lot's (js/furniture.js F.pad); the field, the court and what stands up is js/campus-3d.js. For a
 * design marked grounds: 'campus', 'station', 'firehouse', 'hospital', 'navybase' 'townhall' (js/town-carve.js) 'palace' (js/louis-carve.js) or 'jazz' (js/jazz-carve.js).
 *   campusPlan.of(b, lot, type, r)         { o, u, v: the frame, base, areas, stalls, levels, flats .. }, or null
 *   campusPlan.spot(lot, f, pts, door, wings, how)   where placeDesign puts the design's turned outline pts: [x, y], or null
 *   campusPlan.pad(b)                      the pad
 */
(function () {
  const MB = window.MB, S = (MB.campusPlan = {}), Q = MB.lotRules, D = MB.doc, r2 = (v) => Math.round(v * 100) / 100, r4 = (v) => Math.round(v * 1e4) / 1e4, memo = new Map(), keep = (k, f) => { if (!memo.has(k)) { memo.set(k, f()); if (memo.size > 60) memo.delete(memo.keys().next().value); } return memo.get(k); };
  // an outline in slices as wide as from one corner to the next, each its own box
  const slices = (poly) => {
    const us = [...new Set(poly.map((p) => r2(p[0])))].sort((a, b) => a - b).filter((u, i, l) => !i || u - l[i - 1] > 0.05), out = [];
    for (let i = 0; i + 1 < us.length; i++) { let lo = 1e9, hi = -1e9; for (let k = 0; k < poly.length; k++) { const p = poly[k], q = poly[(k + 1) % poly.length], a = Math.max(us[i], Math.min(p[0], q[0])), c = Math.min(us[i + 1], Math.max(p[0], q[0])); if (c - a < 0.03) continue; for (const u of [a, c]) { const v = p[1] + ((q[1] - p[1]) * (u - p[0])) / (q[0] - p[0]); lo = Math.min(lo, v); hi = Math.max(hi, v); } } const l = out[out.length - 1]; if (l && Math.abs(l[1] - lo) < 0.05 && Math.abs(l[3] - hi) < 0.05) l[2] = us[i + 1]; else if (hi > lo) out.push([us[i], r2(lo), us[i + 1], r2(hi)]); }
    return out;
  };
  const near = (a, b, p) => { const x = b[0] - a[0], y = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1))); return Math.hypot(a[0] + x * t - p[0], a[1] + y * t - p[1]); };
  const streets = (C, loc, far = 90) => { const street = []; let half = 0; for (const s of D.list('roads.segments')) { const g = MB.roads.geo(s); if (!g || !g.poly || !g.poly.some((p, i) => i && near(g.poly[i - 1], p, C) < far)) continue; half = Math.max(half, MB.roads.dims(s).total / 2); street.push(g.poly.map(loc)); } return { street, half: r2(half || 4.5) }; };
  const middle = (poly) => { const n = poly.length; return poly.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]); };

  const boxOf = (l) => [Math.min(...l.map((p) => p[0])), Math.min(...l.map((p) => p[1])), Math.max(...l.map((p) => p[0])), Math.max(...l.map((p) => p[1]))], carver = (how) => (how === 'station' ? MB.stationCarve : how === 'firehouse' ? MB.fireCarve : how === 'hospital' ? MB.hospitalCarve : how === 'navybase' ? MB.navyCarve : how === 'airport' ? MB.airportCarve : how === 'townhall' ? MB.townCarve : how === 'palace' ? MB.louisCarve : how === 'jazz' ? MB.jazzCarve : MB.campusCarve), crews = (how) => how === 'station' || how === 'firehouse' || how === 'hospital' || how === 'navybase' || how === 'airport';
  // (a base on the water: how high the land stands over the sea, as the map has it)
  const sea = (how, W) => (how === 'navybase' && MB.terrain.exists() ? { h: (a, c) => MB.terrain.heightAt(...W(a, c)) - MB.terrain.seaLevel() } : {}), when = (how, ...at) => (how === 'navybase' ? JSON.stringify([MB.terrain.version, MB.terrain.exists() && MB.terrain.seaLevel(), at]) : '');
  S.KINDS = ['campus', 'station', 'firehouse', 'hospital', 'navybase', 'airport', 'townhall', 'palace', 'jazz'];
  S.spot = (lot, f, pts, door, wings = [], how = 'campus') => {
    if (!lot || !lot.polygon) return null; const v = f.v, u = [v[1], -v[0]], loc = (p) => [r2((p[0] - f.a[0]) * u[0] + (p[1] - f.a[1]) * u[1]), r2((p[0] - f.a[0]) * v[0] + (p[1] - f.a[1]) * v[1])], own = (p) => [r2(p[0] * u[0] + p[1] * u[1]), r2(p[0] * v[0] + p[1] * v[1])], fp = pts.map(own);
    const arg = Object.assign({ lot: lot.polygon.map(loc), footprint: fp, building: [fp, ...(crews(how) ? wings.map((w) => w.map(own)) : [])].flatMap(slices), door: own(door) }, crews(how) ? { main: boxOf(fp), bay: boxOf(wings[0].map(own)) } : {}, streets(middle(lot.polygon), loc, how === 'navybase' || how === 'airport' ? 170 : how === 'palace' ? 135 : 90)), at = keep('s' + how + JSON.stringify(arg) + when(how, f.a, u), () => carver(how).spot(Object.assign({}, arg, sea(how, (a, c) => [f.a[0] + u[0] * a + v[0] * c, f.a[1] + u[1] * a + v[1] * c]))));
    return at && [f.a[0] + u[0] * at[0] + v[0] * at[1], f.a[1] + u[1] * at[0] + v[1] * at[1]];
  };
  // the middle of the front door's stoop, from the wall it is in
  S.doorOf = (poly, fs, facade) => { const a = poly[fs], b = poly[(fs + 1) % poly.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, op = facade && (facade.openings || []).find((q) => q.kind === 'door'), t = op ? op.x / l : facade && facade.door != null ? facade.door : 0.5, n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; return [a[0] + (b[0] - a[0]) * t + n[0] * 0.5, a[1] + (b[1] - a[1]) * t + n[1] * 0.5]; };

  const o9 = (K, arg, far) => [arg.main[0] - K.MAIN[0] + (far ? K.WIDE : 0), arg.main[1] - K.MAIN[1] + (far ? K.DEEP : 0)]; // (an airport's own corners)
  S.of = (b, lot, type, r, how = 'campus') => {
    const Tn = MB.terrain, K = Q.CAMPUS, fd = r.frontDir; if (!lot || !fd || !r.footprint || r.footprint.length < 3) return null;
    const v = [-fd[0], -fd[1]], u = [v[1], -v[0]], o = MB.poly.centroid(r.footprint).map(r2), loc = (p) => [r2((p[0] - o[0]) * u[0] + (p[1] - o[1]) * u[1]), r2((p[0] - o[0]) * v[0] + (p[1] - o[1]) * v[1])], W = (a, c) => [r2(o[0] + u[0] * a + v[0] * c), r2(o[1] + u[1] * a + v[1] * c)], fp = r.footprint.map(loc);
    let door = null; (r.facades || []).forEach((f, i) => { if (door || !f) return; const p = r.footprint[i], q = r.footprint[(i + 1) % r.footprint.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; if (((q[1] - p[1]) * fd[0] - (q[0] - p[0]) * fd[1]) / l < 0.95) return; if (f.door != null || (f.openings || []).some((g) => g.kind === 'door')) door = loc(S.doorOf(r.footprint, i, f)); });
    const parts = [fp, ...(r.sections || []).filter((s) => !(s.z > 0) && !s.structure && !s.buried).map((s) => s.footprint.map(loc))], arg = Object.assign({ lot: lot.polygon.map(loc), building: parts.flatMap(slices), door: door || [0, Math.min(...fp.map((p) => p[1])) - 0.5] }, crews(how) ? { main: boxOf(fp), bay: boxOf(parts[1] || fp) } : {}, streets(o, loc, how === 'navybase' || how === 'airport' ? 170 : how === 'palace' ? 135 : 90)); if (crews(how) && !parts[1]) return null;
    const got = JSON.parse(JSON.stringify(keep('c' + how + JSON.stringify(arg) + when(how, o, u), () => carver(how).carve(Object.assign({}, arg, sea(how, W)))))), of = (k) => got.areas.filter((a) => a.kind === k), one = (k) => of(k)[0], poly = (q, m = 0) => [W(q[0] - m, q[1] - m), W(q[2] + m, q[1] - m), W(q[2] + m, q[3] + m), W(q[0] - m, q[3] + m)];
    // ---- how high it all stands: the school as high as the land it is on, unless a drive up from the street would be
    // too steep; the field on its own terrace over that where the land behind is higher
    const mean = (q) => { let z = 0; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) z += Tn.heightAt(...W(q[0] + ((q[2] - q[0]) * i) / 4, q[1] + ((q[3] - q[1]) * j) / 4)) / 25; return z; }, B = arg.building.reduce((a, q) => [Math.min(a[0], q[0]), Math.min(a[1], q[1]), Math.max(a[2], q[2]), Math.max(a[3], q[3])], [1e9, 1e9, -1e9, -1e9]);
    let lo = -1e9, hi = 1e9; const grade = how === 'jazz' ? Q.JAZZ.GRADE : K.GRADE, cuts = of('driveway').map((a) => { const zs = Tn.groundAt(...W((a.rect[0] + a.rect[2]) / 2, a.rect[1] - 0.5)), run = a.rect[3] - a.rect[1]; lo = Math.max(lo, zs - run * grade); hi = Math.min(hi, zs + run * grade); return { a, zs }; });
    // (a house on the sidewalk stands as high as the sidewalk before it where that is highest: steps down to the rest, no door under it)
    const curbTop = () => { const q = one('front walk').rect; let z = -1e9; for (let i = 0; i <= 8; i++) z = Math.max(z, Tn.groundAt(...W(q[0] + ((q[2] - q[0]) * i) / 8, q[1] - 1.2))); return z; };
    const base = r2(Math.max(Tn.exists() ? Tn.seaLevel() + (got.wall != null ? Q.NAVYBASE.OVER : 0.6) : -1e9, Math.max(lo, Math.min(hi, how === 'jazz' ? curbTop() : mean(B))))), navy = how === 'navybase', F = one('playing field'), fz = F ? r2(Math.max(base, Math.min(mean(F.rect), base + Math.max(0, F.rect[1] - B[3] - 3) * 0.6))) : base, up = fz - base > K.TOP ? fz : base;
    const flat = ['front walk', 'bus loop', 'aisle', 'parking', 'side walk', 'basketball court', 'dumpsters', 'gate court', 'cruiser yard', 'apron', 'training yard', 'ambulance bay', 'helipad', 'garden', ...(crews(how) || how === 'townhall' ? ['lawn'] : []), ...(how === 'palace' ? ['court', 'parterre', 'loading', 'hedge bed'] : []), ...(how === 'jazz' ? ['courtyard', 'loading'] : [])], levels = got.areas.filter((a) => flat.includes(a.kind)).map((a) => poly(a.rect, a.kind === 'basketball court' ? 2.4 : 0.6)), flats = [];
    // (a base is one level piece of ground from its drive to its quay, which stands on its own wall)
    if (navy) { const l = arg.lot, a = Math.min(...l.map((p) => p[0])) - 0.5, c = Math.max(...l.map((p) => p[0])) + 0.5, y = one('aisle').rect[1] - 1, q = one('quay'); levels.length = 0; levels.push(poly([a, y, c, q ? q.rect[1] + 1 : Math.max(...l.map((p) => p[1]))])); }
    // (an airfield is one level piece of ground, from the end of its drive to the back of its fence)
    if (how === 'airport') { const m = Q.AIRPORT, a = o9(m, arg, 0), c = o9(m, arg, 1); levels.length = 0; levels.push(poly([a[0], a[1] + m.LEVEL - 0.5, c[0], c[1]])); }
    if (F) flats.push({ poly: poly(F.rect, 1.8), z: up, m: 2.4 }); for (const a of of('stands')) flats.push({ poly: poly(a.rect, 1.6), z: a.rect[1] > F.rect[1] ? up : base, m: 2.5 });
    for (const { a, zs } of cuts) flats.push({ poly: poly([a.rect[0], a.rect[1], a.rect[2], a.rect[3] + 0.4], 0.5), z: r2(zs), z1: base, m: 2 });
    return { campus: true, o, u: u.map(r4), v: v.map(r4), base, field: up, door: arg.door, half: arg.half, areas: got.areas, stalls: got.stalls, notes: got.problems, levels, flats, ...(how === 'townhall' ? { townhall: true } : {}), ...(how === 'palace' ? { palace: true } : {}), ...(how === 'jazz' ? { jazz: true } : {}), ...(crews(how) ? { [how]: true, ...(got.side ? { side: got.side } : {}), ...(navy ? { wall: got.wall } : {}), gate: got.gate, fences: got.fences.map((l) => l.map((p) => W(...p))) } : {}) };
  };

  const CARS = ['#8d9399', '#2b2d30', '#f1f0ea', '#7a2a26', '#2f4566', '#b9b4a6', '#5a6a5a', '#c8c9cb'];
  S.pad = (b) => {
    const L = b.resolved && b.resolved.shore, B = MB.buildings; if (!L) return null;
    const world = MB.shorePlan.world(L), local = (p) => [(p[0] - L.o[0]) * L.u[0] + (p[1] - L.o[1]) * L.u[1], (p[0] - L.o[0]) * L.v[0] + (p[1] - L.o[1]) * L.v[1]], of = (k) => L.areas.filter((a) => a.kind === k), box = (r) => ({ u0: r[0], u1: r[2], v0: r[1], v1: r[3] }), rng = B.rng(b.seed | 0, 'campus'), bl = of('building').map((a) => a.rect);
    const B0 = [Math.min(...bl.map((r) => r[0])), Math.min(...bl.map((r) => r[1])), Math.max(...bl.map((r) => r[2])), Math.max(...bl.map((r) => r[3]))];
    const out = { world, local, kind: B.character(B.type(b.buildingType)), plan: 'campus', brand: L.station ? '#24385f' : L.firehouse ? '#a3201f' : L.hospital ? '#1d5fa6' : L.navybase ? '#1f3350' : L.airport ? '#2c5470' : L.townhall ? '#24385f' : L.palace ? '#c99a3c' : L.jazz ? '#a3262a' : B.brand(b), strip: 0, loop: null, paved: [], walk: box(of('front walk')[0].rect), walks: [], marks: [], entries: [], stalls: [], lane: null, window: null, signs: [], lights: [], props: [], trees: [], wall: { v: B0[1], u0: B0[0], u1: B0[2], v1: B0[3] }, apron: 0, seg: null, s: 0, sU: 0, side: 1 };
    for (const k of ['bus loop', 'driveway', 'aisle', 'parking', 'gate court', 'cruiser yard', 'apron', 'training yard', 'ambulance bay', 'helipad', 'court', 'loading', 'ramp', 'taxiway', 'runway']) for (const a of of(k)) out.paved.push(box(a.rect));
    for (const a of of('side walk')) out.walks.push(box(a.rect)); for (const a of of('path')) if (!a.climbs) out.walks.push(box(a.rect)); for (const a of of('crosswalk')) out.marks.push(Object.assign({ t: 'zebra' }, box(a.rect)));
    for (const s of L.stalls) {
      const r = s.rect, c = [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2], q = Object.assign(box(r), (L.palace || L.jazz) && s.face[0] ? { across: true } : {}); out.stalls.push(q); if (s.accessible) { q.accessible = true; out.marks.push(Object.assign({ t: 'hatch' }, box(s.stripe)), { t: 'access', u: c[0], v: c[1], face: s.face }); }
      if (L.palace || L.jazz) continue; // (no cars: they come from a pack)
      // (a station's own yard: cruisers mostly, and what the officers came to work in)
      if (s.own) { if (rng() < 0.7) out.props.push(Object.assign({ t: 'car', u: c[0], v: c[1] + (rng() - 0.5) * 0.3, along: true, face: s.face[1], len: 4.6, w: 1.85, h: 1.5, color: CARS[Math.floor(rng() * CARS.length)] }, rng() < 0.68 ? { shape: 'police' } : {})); continue; }
      if (rng() < (s.accessible ? 0.3 : 0.62)) out.props.push({ t: 'car', u: c[0], v: c[1] + (rng() - 0.5) * 0.3, along: true, len: 4.6, w: 1.85, h: 1.5, color: CARS[Math.floor(rng() * CARS.length)] });
    }
    for (const a of of('dumpsters')) { const r = a.rect; out.props.push({ t: 'enclosure', u: (r[0] + r[2]) / 2, v: (r[1] + r[3]) / 2, along: false, len: 3.2, w: 2.8, h: 1.9, color: '#9a5a48', open: a.face }); }
    if (!L.airport) for (const a of of('sign')) out.signs.push({ t: 'monument', u: (a.rect[0] + a.rect[2]) / 2, v: (a.rect[1] + a.rect[3]) / 2, h: 1.7, panels: 1 });
    // lamps between the rows of parking and along the front walk
    const hard = L.areas.filter((a) => !/lawn|sign|flag/.test(a.kind)).map((a) => a.rect), clear = (u, v) => !hard.some((q) => u > q[0] - 0.3 && u < q[2] + 0.3 && v > q[1] - 0.3 && v < q[3] + 0.3);
    if (!L.palace) for (const a of of('parking')) for (const u of [a.rect[0] - 0.8, a.rect[2] + 0.9]) { const v = (a.rect[1] + a.rect[3]) / 2; if (clear(u, v) && !out.lights.some((q) => Math.hypot(q.u - u, q.v - v) < 10)) out.lights.push({ u, v, h: 5.5 }); }
    const lp = of('bus loop')[0]; if (lp) for (let u = lp.rect[0] + 14; u < lp.rect[2] - 10; u += 13) if (clear(u, lp.rect[1] - 0.8)) out.lights.push({ u, v: lp.rect[1] - 0.8, h: 4.5 });
    // trees about the lawn, clear of the games, the cars and the walls
    const lot = D.get('lots', b.lot), P = lot && lot.polygon.map(local), G = MB.geom; if (P) for (let k = 0; k < (L.navybase ? 700 : L.airport ? 2400 : 260) && out.trees.length < (L.navybase ? 30 : L.airport ? 34 : 16); k++) { const us = P.map((p) => p[0]), vs = P.map((p) => p[1]), u = Math.min(...us) + rng() * (Math.max(...us) - Math.min(...us)), v = Math.min(...vs) + rng() * (Math.max(...vs) - Math.min(...vs)); if (!G.pointInPoly(P, u, v) || (L.airport && v > B0[1] - 5) || P.some((p, i) => near(p, P[(i + 1) % P.length], [u, v]) < 3) || hard.some((q) => u > q[0] - 4.2 && u < q[2] + 4.2 && v > q[1] - 4.2 && v < q[3] + 4.2) || out.trees.some((t) => Math.hypot(t.u - u, t.v - v) < 7.5)) continue; out.trees.push({ u: r2(u), v: r2(v) }); }
    return out;
  };
  // (a base's own ground, in the color each is seen from over it)
  const AIR = { 'wind circle': '#a9b58a', 'helicopter spot': '#c3c6c4', 'loading pad': '#b9b3a4', 'weather station': '#a9b58a', beacon: '#b9b6ad', propeller: '#b9b6ad' };
  const NAVY = { quay: '#b9b6ad', pier: '#c3c0b7', 'dock walk': '#a98f6a', 'dock finger': '#a98f6a', gangway: '#8d949a', 'lift pier': '#c3c0b7', 'boat lift': '#3f6fa0', 'fuel point': '#d8d4c8', 'parade ground': '#cbc6b8', 'obstacle course': '#c9b382', 'search bay': '#8f9ba3', 'gate canopy': '#e9e6dc', 'road barriers': '#c9a23a', 'bunker hill': '#6f8f52', 'trailer park': '#aaa79f', picnic: '#b9b3a4', 'watch tower': '#7d868c' };
  // the playing field, its stands and the basketball court as outlines for the map: [{kind: 'field', color, polygon}]
  S.games = (b) => {
    const L = b.resolved.shore, world = MB.shorePlan.world(L), out = [], add = (color, u0, v0, u1, v1) => out.push({ kind: 'field', color, polygon: [world(u0, v0), world(u1, v0), world(u1, v1), world(u0, v1)] });
    // (a rectangle's outline, w wide)
    const line = (color, u0, v0, u1, v1, w) => { add(color, u0, v0, u1, v0 + w); add(color, u0, v1 - w, u1, v1); add(color, u0, v0, u0 + w, v1); add(color, u1 - w, v0, u1, v1); };
    for (const a of L.areas) {
      const [u0, v0, u1, v1] = a.rect, along = u1 - u0 > v1 - v0, mu = (u0 + u1) / 2, mv = (v0 + v1) / 2, W = '#dfe6d8';
      if (a.kind === 'playing field') {
        add('#4f7f45', u0, v0, u1, v1); line(W, u0 + 1, v0 + 1, u1 - 1, v1 - 1, 0.3);
        if (along) { add(W, mu - 0.15, v0 + 1, mu + 0.15, v1 - 1); const h = (v1 - v0) * 0.25; line(W, u0 + 1, mv - h, u0 + 8, mv + h, 0.3); line(W, u1 - 8, mv - h, u1 - 1, mv + h, 0.3); }
        else { add(W, u0 + 1, mv - 0.15, u1 - 1, mv + 0.15); const h = (u1 - u0) * 0.25; line(W, mu - h, v0 + 1, mu + h, v0 + 8, 0.3); line(W, mu - h, v1 - 8, mu + h, v1 - 1, 0.3); }
      } else if (a.kind === 'basketball court') {
        add('#a5644a', u0, v0, u1, v1); line(W, u0 + 0.5, v0 + 0.5, u1 - 0.5, v1 - 0.5, 0.15);
        if (along) { line(W, u0 + 0.5, mv - 2.4, u0 + 6.3, mv + 2.4, 0.15); line(W, u1 - 6.3, mv - 2.4, u1 - 0.5, mv + 2.4, 0.15); add(W, mu - 0.08, v0 + 0.5, mu + 0.08, v1 - 0.5); }
        else { line(W, mu - 2.4, v0 + 0.5, mu + 2.4, v0 + 6.3, 0.15); line(W, mu - 2.4, v1 - 6.3, mu + 2.4, v1 - 0.5, 0.15); add(W, u0 + 0.5, mv - 0.08, u1 - 0.5, mv + 0.08); }
      } else if (a.kind === 'stands') add('#b9bfc5', u0, v0, u1, v1);
      else if (L.airport && a.kind === 'runway') { const n = Math.floor((u1 - u0 - 70) / 30); line(W, u0, v0 + 0.5, u1, v1 - 0.5, 0.35); for (let i = 0; i < n; i++) { const c = mu + (i - (n - 1) / 2) * 30; add(W, c - 9, mv - 0.25, c + 9, mv + 0.25); } for (const s of [u0 + 3, u1 - 17]) for (const t of [-6.6, -2.9, 1.2, 4.9]) add(W, s, mv + t, s + 14, mv + t + 1.75); }
      else if (L.airport && a.kind === 'taxiway') { if (along) add('#d8b23a', u0 + 5, mv - 0.15, u1 - 5, mv + 0.15); else add('#d8b23a', mu - 0.15, v0 - 4, mu + 0.15, v1); }
      else if (L.airport && AIR[a.kind]) add(AIR[a.kind], u0, v0, u1, v1);
      else if (NAVY[a.kind]) { add(NAVY[a.kind], u0, v0, u1, v1); if (a.kind === 'parade ground') line(W, u0 + 1.5, v0 + 1.5, u1 - 1.5, v1 - 1.5, 0.3); }
    }
    return out;
  };
})();
