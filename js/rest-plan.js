/* The grounds of rest areas and truck stops (js/rest-carve.js) in the app: worked out when one is placed and kept in
 * b.resolved.shore (campus: true, rest: its kind), so a saved map keeps them and the land is graded to them (js/terrain.js).
 * For a design marked grounds: 'rest' (js/rest-designs.js) on the lot made for it (js/civic-tool.js).
 *   restPlan.size(kind)               { w, d } its lot, meters
 *   restPlan.spot(lot, f, design)      where the middle of its building goes: [x, y], or null
 *   restPlan.of(b, lot, r, design)    { o, u, v: the frame, base, paving, areas, stalls, trucks, levels, flats .. }, or null
 *   restPlan.pad(b, frontage)         its pad (js/furniture.js F.pad): paving as outlines (.polys), painted lines (.lines)
 *   restPlan.pieces(b)                what stands out there: [{ spec, u, v, a, z }] (js/works-live.js draws it)
 */
(function () {
  const MB = window.MB, RP = (MB.restPlan = {}), D = MB.doc, C = MB.restCarve, P = MB.poly, r2 = (v) => Math.round(v * 100) / 100, r4 = (v) => Math.round(v * 1e4) / 1e4, memo = new Map();
  const side = () => (MB.roads.driveSide() === 'left' ? 1 : -1), IN = 5, RAMP = 26, LONG = 20, FLAT = 7;
  // how high the ramp lies where it ends at p, or null where none does
  const endZ = (p) => { const n = MB.roads.hitNode(p[0], p[1], 1.5), s = n && MB.roads.segsAt(n.id)[0]; if (!s) return null; const l = MB.terrain.roadProfile(s), a = l[0], b = l[l.length - 1]; return (Math.hypot(a.x - p[0], a.y - p[1]) < Math.hypot(b.x - p[0], b.y - p[1]) ? a : b).z; };
  const carve = (kind, seed, s, turn = false) => { const k = [kind, seed, s, turn].join(); if (!memo.has(k)) memo.set(k, C.carve(kind, { seed, side: s, turn, check: false })); return memo.get(k); };
  // (which way round its rooms are, and which of its layouts: by the lot, so both stay as they are)
  const turnOf = (design, s) => C.RULES.KINDS[design.rest].on === 'highway' && !!design.turned !== s < 0, seedOf = (lot) => MB.buildings.hash('rest|' + lot.id) % 1000;
  RP.size = (kind) => { const g = carve(kind, 1, side()); return { w: g.W, d: g.D, vc: g.vc, on: g.on, cars: g.stalls.length, trucks: g.trucks.length }; };
  RP.picture = (kind, seed = 1) => carve(kind, seed, side());
  const ASPHALT = /^(truck road|truck aisle|truck parking|truck bays|truck entrance|drive|parking|driveway)$/, CONC = /^(forecourt|diesel lanes|shop apron|truck scale)$/;
  const box = (q, m = 0) => [[q[0] - m, q[1] - m], [q[2] + m, q[1] - m], [q[2] + m, q[3] + m], [q[0] - m, q[3] + m]], S = (polygon) => ({ polygon, holes: [] }), bb = (l) => MB.geom.bbox(l), out = (l) => l.map((s) => ({ polygon: P.round(s.polygon), holes: (s.holes || []).map(P.round) }));
  const frame = (lot, fd) => {
    const v = [-fd[0], -fd[1]], u = [v[1], -v[0]], us = lot.polygon.map((p) => p[0] * u[0] + p[1] * u[1]), vs = lot.polygon.map((p) => p[0] * v[0] + p[1] * v[1]), a = Math.min(...us), c = Math.min(...vs);
    return { u, v, o: [u[0] * a + v[0] * c, u[1] * a + v[1] * c], W: Math.max(...us) - a, D: Math.max(...vs) - c };
  };
  const holds = (F, g) => !g.fail && F.W >= g.W - 0.5 && F.D >= g.D - 0.5;
  RP.spot = (lot, f, design) => {
    const s = side(), g = carve(design.rest, seedOf(lot), s, turnOf(design, s)), F = frame(lot, [-f.v[0], -f.v[1]]); if (!holds(F, g)) return null;
    const q = g.building, a = (q[0] + q[2]) / 2 + (F.W - g.W) / 2, c = (q[1] + q[3]) / 2; return [F.o[0] + F.u[0] * a + F.v[0] * c, F.o[1] + F.u[1] * a + F.v[1] * c];
  };
  RP.of = (b, lot, r, design) => {
    const fd = r.frontDir, Tn = MB.terrain, kind = design.rest; if (!lot || !fd || !kind) return null; const s = side(), g = carve(kind, seedOf(lot), s, turnOf(design, s)), F = frame(lot, fd); if (!holds(F, g)) return null;
    const o = [F.o[0] + (F.u[0] * (F.W - g.W)) / 2, F.o[1] + (F.u[1] * (F.W - g.W)) / 2].map(r2), W = (a, c) => [r2(o[0] + F.u[0] * a + F.v[0] * c), r2(o[1] + F.u[1] * a + F.v[1] * c)], street = g.on === 'street', q = g.building;
    // (moved or turned by hand: no grounds that fit it)
    const mid = MB.poly.centroid(r.footprint), at = W((q[0] + q[2]) / 2, (q[1] + q[3]) / 2); if (Math.hypot(mid[0] - at[0], mid[1] - at[1]) > 1.5) return null;
    const site = [S([[0, street ? IN : 0], [g.W, street ? IN : 0], [g.W, g.D], [0, g.D]])], some = (re) => g.areas.filter((a) => re.test(a.kind)).map((a) => S(a.poly)), solid = [S(box(q)), ...(g.shop ? [S(box(g.shop))] : [])];
    const conc0 = P.intersect(P.union(some(CONC)), site), walks = g.areas.filter((a) => a.kind === 'walk').map((a) => bb(a.poly).map(r2)), foot = walks.map((w) => S(box(w)));
    // (narrowed where it meets a ramp, to the ramp's own width)
    const neck = street ? [] : [0, 1].flatMap((e) => [-1, 1].map((y) => S([[0, 3.05], [18, 7], [-1, 7], [-1, 3.05]].map(([a, c]) => [e ? g.W - a : a, g.vc + y * c]))));
    const black = P.diff(P.intersect(P.union(some(ASPHALT)), site), [...conc0, ...foot, ...solid, ...neck]), conc = P.diff(conc0, [...foot, ...solid]);
    // ---- its ways in and out: across the sidewalk of a street, or where the ramps to and from the highway end
    const mouth = street ? P.intersect(P.union(some(ASPHALT)), [S([[0, 0], [g.W, 0], [g.W, 3], [0, 3]])]).map((k) => bb(k.polygon)).map((k) => [r2(k[0]), r2(k[2])]) : [], black0 = P.union(some(ASPHALT)), way = (c) => { const k = g.cuts.find((q) => q[0] < c[1] && q[1] > c[0]), far = k && /^trucks/.test(k[2]); if (!far) return [c[0], 0, c[1], IN]; const l = P.intersect(black0, [S([[0, 0], [g.W, 0], [g.W, LONG], [0, LONG]])]).map((q) => bb(q.polygon)).find((q) => q[0] < c[1] && q[2] > c[0]); return [l[0], 0, l[2], LONG]; };
    // (a truck's way in from a street climbs over a longer way than a car's; beside a highway all of an end slopes with its ramp)
    const ways = street ? mouth.map((c) => ({ r: way(c), zs: Tn.groundAt(...W((c[0] + c[1]) / 2, -0.5)) })) : [0, 1].map((e) => { const p = W(e ? g.W : 0, g.vc), z = endZ(p), v1 = Math.min(g.D, g.vc + 26); return { r: e ? [g.W - RAMP, g.vc - 4.6, g.W, v1] : [0, g.vc - 4.6, RAMP, v1], e, zs: z == null ? Tn.groundAt(...W(e ? g.W + 0.5 : -0.5, g.vc)) : z }; });
    let z = 0, lo = -1e9, hi = 1e9; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) z += Tn.heightAt(...W((g.W * (i + 0.5)) / 8, (g.D * (j + 0.5)) / 8)) / 64; for (const m of [(w) => w.r[3] - w.r[1], () => 0]) { let a = -1e9, c = 1e9; for (const w of ways) { const by = street ? (w.r[3] > IN ? 1.5 : 0.42) : (RAMP - FLAT) * 0.06; if (m(w) > IN) continue; a = Math.max(a, w.zs - by); c = Math.min(c, w.zs + by); } if (a > c) a = c = (a + c) / 2; [a, c] = [Math.min(Math.max(a, lo), hi), Math.max(Math.min(c, hi), lo)]; lo = a; hi = c; }
    const base = r2(Math.max(Tn.exists() ? Tn.seaLevel() + 0.6 : -1e9, lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, z))));
    const hard = P.offset(P.union([...black, ...conc, ...foot, ...solid, ...some(/^(picnic table|dog run|dumpsters|tank covers|tall sign)$/)]), 1.2), flat = P.diff(hard, ways.map((w) => S(box(w.r))), 4), toW = (l) => l.map((p) => W(...p));
    // (level for the first of it: the ramp's own bed reaches that far in)
    const flats = ways.flatMap((w) => (street ? [w] : w.e ? [{ ...w, r: [g.W - FLAT, w.r[1], g.W, w.r[3]], level: true }, { ...w, r: [w.r[0], w.r[1], g.W - FLAT, w.r[3]] }] : [{ ...w, r: [0, w.r[1], FLAT, w.r[3]], level: true }, { ...w, r: [FLAT, w.r[1], w.r[2], w.r[3]] }])).map((w) => { const k = w.r, l = street ? [[k[0], 0], [k[2], 0], [k[2], k[3]], [k[0], k[3]]] : w.e ? [[k[2], k[1]], [k[2], k[3]], [k[0], k[3]], [k[0], k[1]]] : [[k[0], k[1]], [k[0], k[3]], [k[2], k[3]], [k[2], k[1]]]; return { poly: toW(l), at: k.map(r2), z: r2(w.zs), z1: w.level ? r2(w.zs) : base, m: 2.4, over: true }; });
    return {
      campus: true, rest: kind, turned: !!design.turned, look: design.insideStyle, side: s, o, u: F.u.map(r4), v: F.v.map(r4), W: g.W, D: g.D, vc: g.vc || 0, base, field: base, building: q, shop: g.shop || null,
      asphalt: out(black), concrete: out(conc), walks, cuts: mouth, areas: g.areas.filter((a) => /^(picnic table|dog run|dumpsters|tank covers|tall sign|truck scale|canopy|pump island)$/.test(a.kind)).map((a) => ({ kind: a.kind, rect: bb(a.poly).map(r2) })),
      stalls: g.stalls, trucks: g.trucks.map((t) => t.poly), pumps: g.pumps, routes: arrows(g), levels: flat.map((k) => toW(k.polygon)), flats,
    };
  };
  // arrows along the ways the trucks are driven, on the straights, not two on one spot
  const arrows = (g) => { const l = []; for (const r of g.routes) { const p = r.path; let run = 9; for (let i = 1; i < p.length; i++) { const x = p[i][0] - p[i - 1][0], y = p[i][1] - p[i - 1][1], n = Math.hypot(x, y); if (n < 12) { run += n; continue; } const m = [(p[i][0] + p[i - 1][0]) / 2, (p[i][1] + p[i - 1][1]) / 2]; if (Math.min(Math.abs(x), Math.abs(y)) < 0.3 && m[0] > 4 && m[0] < g.W - 4 && m[1] > 4 && m[1] < g.D - 4 && !l.some((q) => Math.hypot(q[0] - m[0], q[1] - m[1]) < 14) && !g.areas.some((a) => /parking|bays|canopy|lanes/.test(a.kind) && MB.geom.pointInPoly(a.poly, ...m))) l.push([r2(m[0]), r2(m[1]), r2(x / n), r2(y / n)]); } } return l; };

  const GAS = { gasred: ['#c4281f', '#f0c030', '#faf6ec', '#eeece6'], gasblue: ['#1f4f9a', '#e8453a', '#f6f8fa', '#eceff2'], gasgreen: ['#1f7a48', '#f2d23c', '#f6f8ee', '#eef0ea'], gasorange: ['#e0701c', '#26457a', '#fcf6ee', '#f0ede8'] }, REST = { parkway: '#2f5a3c', interstate: '#23508a', prairie: '#8a3428', mesa: '#2f7f84' }, CARS = ['#8d9399', '#2b2d30', '#f1f0ea', '#7a2a26', '#2f4566', '#b9b4a6', '#5a6a5a', '#c8c9cb'];
  RP.colors = (L) => { const q = GAS[L.look]; return q ? { a: q[0], b: q[1], ink: q[2], wash: q[3] } : { a: REST[L.look] || '#2f5a3c', b: '#e8e4d8', ink: '#f4f1e8', wash: '#e8e4d8' }; };
  const isle = (L) => L.areas.filter((a) => a.kind === 'pump island').map((a) => a.rect), alongU = (q) => q[2] - q[0] > q[3] - q[1], mids = (q) => [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2], inside = (q, p, m = 0) => p[0] > q[0] - m && p[0] < q[2] + m && p[1] > q[1] - m && p[1] < q[3] + m;
  RP.pad = (b, frontage) => {
    const L = b.resolved.shore, B = MB.buildings, world = MB.shorePlan.world(L), local = (p) => [(p[0] - L.o[0]) * L.u[0] + (p[1] - L.o[1]) * L.u[1], (p[0] - L.o[0]) * L.v[0] + (p[1] - L.o[1]) * L.v[1]], rng = B.rng(b.seed | 0, 'rest'), cols = RP.colors(L), of = (k) => L.areas.filter((a) => a.kind === k).map((a) => a.rect), bl = L.building, bx = (r) => ({ u0: r[0], u1: r[2], v0: r[1], v1: r[3] });
    const front = L.walks.filter((w) => w[1] < bl[1]).sort((x, y) => y[2] - y[0] - x[2] + x[0])[0] || L.walks[0], street = L.cuts.length > 0;
    const o = { world, local, kind: B.character(B.type(b.buildingType)), plan: 'campus', rest: L.rest, brand: cols.a, strip: street ? IN : 0, loop: null, paved: [], walk: bx(front), walks: L.walks.filter((w) => w !== front).map(bx), marks: [], entries: street ? L.cuts.map(([u0, u1]) => ({ u0, u1 })) : [], stalls: [], lane: null, window: null, signs: [], lights: [], props: [], trees: [], wall: { v: bl[1], u0: bl[0], u1: bl[2], v1: bl[3] }, apron: 0, seg: null, s: 0, sU: 0, side: 1 };
    const lot = D.get('lots', b.lot); if (street && lot && frontage) frontage(lot, world, L.W, o);
    // how high its paving lies: level, but for the ways in
    o.height = (u, v) => { for (const f of L.flats) { const k = f.at; if (u > k[0] - 0.01 && u < k[2] + 0.01 && v > k[1] - 0.01 && v < k[3] + 0.01) { const t = street ? v / k[3] : k[0] < L.W / 2 ? (u - k[0]) / (k[2] - k[0]) : (k[2] - u) / (k[2] - k[0]); return f.z + (f.z1 - f.z) * Math.max(0, Math.min(1, t)); } } return L.base; };
    o.polys = []; const strips = L.flats.map((f) => S(box(f.at))); for (const [k, l] of [['asphalt', L.asphalt], ['concrete', L.concrete]]) if (l.length) { o.polys.push(...(strips.length ? P.diff(l, strips) : l).map((s) => ({ k, polygon: s.polygon, holes: s.holes }))); if (strips.length) for (const t of strips) o.polys.push(...P.intersect(l, [t]).map((s) => ({ k, polygon: s.polygon, holes: s.holes }))); }
    // ---- painted: the sides of each space, the accessible ones' striped floor and sign, the trucks' bays, arrows
    o.lines = []; o.arrows = L.routes; const line = (a, c, w = 0.1, k = 'line') => o.lines.push({ a, b: c, w, k });
    for (const s of L.stalls) { const p = s.poly; line(p[0], p[3]); line(p[1], p[2]); if (s.accessible) { const f = [Math.cos(s.a), Math.sin(s.a)]; o.marks.push({ t: 'access', u: s.mid[0], v: s.mid[1], face: [-f[0], -f[1]] }); const q = s.stripe; if (q) { for (let i = 0; i < 4; i++) line(q[i], q[(i + 1) % 4], 0.1, 'blue'); const n = 5; for (let i = 0; i < n; i++) { const m = (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]; line(m(q[0], q[3], i / n), m(q[1], q[2], (i + 1) / n), 0.12, 'blue'); } } } }
    for (const p of L.trucks) { line(p[0], p[3], 0.12); line(p[1], p[2], 0.12); }
    for (const s of L.stalls) if (rng() < (s.accessible ? 0.3 : 0.55)) o.props.push({ t: 'car', u: s.mid[0], v: s.mid[1], along: true, turn: r4(s.a - Math.PI / 2), len: 4.6, w: 1.85, h: 1.5, color: CARS[Math.floor(rng() * CARS.length)] });
    for (const q of of('dumpsters')) { const m = mids(q); o.props.push({ t: 'enclosure', u: m[0], v: m[1], along: false, len: q[2] - q[0] - 0.4, w: q[3] - q[1] - 0.2, h: 1.9, color: '#9a8f80', open: [0, 1] }); }
    // ---- its pumps, a canopy at a time; the trucks' stands higher
    o.fuels = of('canopy').map((c) => { const islands = isle(L).filter((q) => inside(c, mids(q), 1)), big = !alongU(islands[0] || [0, 0, 1, 2]); return { canopy: c, colors: cols, high: big ? 5.7 : 4.6, islands, pumps: islands.flatMap((q) => (big ? [{ at: mids(q), along: false }] : L.pumps.filter((p) => inside(q, p.at)).map((p) => ({ at: p.at, along: true })))) }; });
    for (const q of of('tall sign')) o.signs.push({ t: 'fuel', u: mids(q)[0], v: mids(q)[1], h: L.rest === 'truckstop' ? 11 : 15, w: 2.1, board: 2.9, tall: true, across: true, panels: 1, colors: cols });
    if (!street) { const u = L.side < 0 ? L.W - RAMP - 6 : RAMP + 6; o.signs.push({ t: 'monument', u, v: L.vc + 8, h: 1.7, panels: 1 }); }
    // ---- lamps along the parking and between the trucks, trees on the grass: clear of all that is paved or built
    const hard = [...L.asphalt, ...L.concrete], paved = (u, v, m) => { for (let i = 0; i < 9; i++) { const a = (i * Math.PI) / 4, x = i < 8 ? u + Math.cos(a) * m : u, y = i < 8 ? v + Math.sin(a) * m : v; if (hard.some((s) => MB.geom.pointInPoly(s.polygon, x, y) && !(s.holes || []).some((h) => MB.geom.pointInPoly(h, x, y)))) return true; } return false; };
    const boxes = [bl, ...(L.shop ? [L.shop] : []), ...L.walks, ...L.areas.map((a) => a.rect)], clear = (u, v, m) => u > m && v > (street ? 3 : 1) && u < L.W - m && v < L.D - m && !paved(u, v, m) && !boxes.some((q) => inside(q, [u, v], m));
    const lamp = (u, v, h) => { if (clear(u, v, 0.45) && !o.lights.some((q) => Math.hypot(q.u - u, q.v - v) < 15)) o.lights.push({ u: r2(u), v: r2(v), h }); }; for (const s of hard) { const p = s.polygon; for (let i = 0; i < p.length; i++) { const a = p[i], c = p[(i + 1) % p.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(l / 17)); if (l < 7) continue; for (let j = 0; j < n; j++) { const t = (j + 0.5) / n, x = (c[1] - a[1]) / l, y = -(c[0] - a[0]) / l; for (const e of [1, -1]) lamp(a[0] + (c[0] - a[0]) * t + x * 0.95 * e, a[1] + (c[1] - a[1]) * t + y * 0.95 * e, 8); } } }
    const most = Math.min(46, Math.round((L.W * L.D) / 330)); for (let k = 0; k < 900 && o.trees.length < most; k++) { const u = rng() * L.W, v = rng() * L.D; if (!clear(u, v, 3.4) || o.trees.some((t) => Math.hypot(t.u - u, t.v - v) < 6.5) || o.signs.some((s) => Math.hypot(s.u - u, s.v - v) < 6)) continue; o.trees.push({ u: r2(u), v: r2(v) }); }
    o.lights = o.lights.filter((l) => !o.trees.some((t) => Math.hypot(t.u - l.u, t.v - l.v) < 2.5));
    return o;
  };

  const kept = new WeakMap();
  RP.pieces = (b) => {
    const L = b.resolved && b.resolved.shore, F = MB.furnish; if (!L || !L.rest || !F || !F.families.restyard) return []; if (kept.has(L)) return kept.get(L);
    const l = [], B = MB.buildings, rng = B.rng(b.seed | 0, 'restyard'), gas = !!GAS[L.look], first = {}; let n = 0; const H = Math.PI / 2;
    const put = (fam, kind, dims, u, v, a, z) => { const s = Object.assign({}, F.roll(fam, B.hash(`${b.seed}|rest|${fam}|${kind}|${kind === 'picnic' || kind === 'pump' || kind === 'diesel' || kind === 'satellite' ? 0 : n++}`), { kind: [kind], look: [L.look] }), dims); l.push({ spec: s, u: r2(u), v: r2(v), a, ...(z ? { z } : {}), kind: 'rest area' }); return s; };
    const W = L.building, dog = L.areas.find((a) => a.kind === 'dog run');
    // picnic tables, some under a roof of their own; a grill to every two
    const tables = L.areas.filter((a) => a.kind === 'picnic table').map((a) => a.rect), from = Math.floor(rng() * 3); tables.forEach((q, i) => { const m = mids(q); if ((i + from) % 3 === 0) put('restyard', 'shelter', { w: 4.6, d: 4 }, m[0], m[1], 0); else { put('restyard', 'picnic', null, m[0], m[1], rng() < 0.25 ? 0.12 : 0, 0.02); } if (i % 2 === 0) put('restyard', 'grill', null, m[0] + 3, m[1] + 1.2, 0); });
    if (dog) { const q = dog.rect, m = mids(q); put('restyard', 'dogrun', { w: r2(Math.min(16, q[2] - q[0])), d: r2(Math.min(12.5, q[3] - q[1])) }, m[0], m[1], 0); put('restyard', 'wastepost', null, q[0] + 1.2, q[1] - 0.6, 0); }
    // on the walk by its front: litter bins each side of the doors, a board with a map
    const w = L.walks.filter((k) => k[3] > W[1] - 0.2 && k[1] < W[1])[0] || L.walks[0], doors = MB.restDesigns.doors(L.rest, L.turned); { const v = W[1] - 0.62, us = [w[0] + 1.1, w[2] - 1.1]; us.forEach((u) => { if (!doors.some((d) => Math.abs(d - (u - W[0])) < 1.5)) put('restyard', 'bins', null, u, v, 0, 0.13); }); }
    if (!gas && L.walks.length > 1) { const k = L.walks.slice().sort((x, y) => y[2] - y[0] - x[2] + x[0])[0]; put('restyard', 'kiosk', { w: 2.2, d: 1.1 }, k[0] + 2.4, k[3] + 0.9, 0); }
    // the pumps: cars' as at any gas station; the trucks' own pump by the driver's door, the other tank's hose across the lane
    for (const c of L.areas.filter((a) => a.kind === 'canopy')) {
      const all = L.areas.filter((a) => a.kind === 'pump island' && inside(c.rect, mids(a.rect), 1)).map((a) => a.rect).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
      for (const q of all) {
        const m = mids(q); if (alongU(q)) { put('forecourt', 'island', { w: r2(q[2] - q[0]), d: 1.2, h: 0.95 }, m[0], m[1], 0); for (const p of L.pumps.filter((k) => inside(q, k.at))) { first.p = put('forecourt', 'pump', first.p ? { w: first.p.w, d: first.p.d, h: first.p.h } : { w: 1, d: 0.6, h: 2.2 }, p.at[0], p.at[1], 0, 0.16); if (p.at[0] + 1.6 < q[2]) put('forecourt', 'wiper', null, p.at[0] + 0.82, p.at[1], 0, 0.16); } continue; }
        put('forecourt', 'island', { w: r2(q[3] - q[1]), d: r2(q[2] - q[0]), h: 0.95 }, m[0], m[1], H);
        const s = -L.side, lane = (e) => all.some((k) => (e > 0 ? k[0] > q[2] && k[0] < q[2] + 6 : k[2] < q[0] && k[2] > q[0] - 6)), alone = all.length < 3; // (s: the way the driver's side looks into the lane)
        if (lane(s) || alone) put('restyard', 'diesel', null, m[0] + s * 0.12, m[1], s * H, 0.16); if (lane(-s) || alone) put('restyard', 'satellite', null, m[0] - s * 0.2, m[1] + 1.4, -s * H, 0.16); put('forecourt', 'wiper', null, m[0], m[1] + 3, H, 0.16);
      }
    }
    for (const a of L.areas) { const q = a.rect, m = mids(q); if (a.kind === 'truck scale') put('restyard', 'scale', { w: 4.4, d: 21 }, m[0], m[1], 0); if (a.kind === 'tank covers') put('forecourt', 'covers', { w: r2(Math.min(4.2, q[2] - q[0] - 0.2)), d: r2(q[3] - q[1] - 0.2) }, m[0], m[1], 0, 0.02); if (a.kind === 'tall sign') put('forecourt', 'prices', { w: 2.4, d: 0.36, h: 2.9 }, m[0], m[1], 0, 3.1); }
    kept.set(L, l); return l;
  };
})();
