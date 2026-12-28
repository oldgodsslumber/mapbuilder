/* A gas station on its lot in the app (the rules: js/lot-rules.js Q.FUEL, the layout: js/fuel-carve.js): the store, the
 * garage beside it under the same roof on the larger ones, the pumps, their canopy and all that stands out there. Only
 * a building made since (b.lotPlan, js/lot-plan.js): kept in b.resolved.lot ({ fuel: 1, .. }), so a saved map keeps its
 * stations, and so does a lot nothing here fits (js/view3d.js gasCanopy). Japan's: js/lot-rules.js Q.FUELJP, js/fuel-carve-jp.js.
 *   fuelPlan.takes(type)              a type of station these rules cover (a set of ids: no migration)
 *   fuelPlan.min(typeId)              the smallest lot one is built on [across, deep], or null
 *   fuelPlan.of(b, lot, type, room, f)  { fp, lot } like lotPlan.of's; room: [u0, u1, depth] of the lot; or null
 *   fuelPlan.row(b, r)                resolved.shops and .spans of one: the store, and the garage beside it, two
 *                                     units of the one building, each its own room (js/interiors.js I.fromBuilding)
 *   fuelPlan.pad(b, out)              what its lot has beyond any other's (js/lot-plan.js P.pad): price sign, cars at the pumps
 *   fuelPlan.pieces(b)                the furniture out there: [{ spec, u, v, a, z }] (js/works-live.js draws it)
 *   fuelPlan.colors(b)                its company's colors { a, b, ink, wash } as '#rrggbb', the same inside and out, or null
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), FP = (MB.fuelPlan = {}), Q = MB.lotRules, r2 = (v) => Math.round(v * 100) / 100;
  // (rural: the most its store and its garage come to)
  const KINDS = { 'gas-station': {}, 'ne-last-stop': { small: true }, 'jhv-gas-feed': { small: true }, 'jp-roadside-gas': { jp: true }, 'jp-town-gas': { jp: true, small: true } };
  // the sizes they come in, the smallest first: store across, deep, garage bays, pumps, canopy, the least lot across, deep
  FP.SIZES = [
    [6, 5, 0, 1, 0, 20, 25], [7.6, 6.2, 0, 1, 1, 21, 26], [9, 7, 0, 2, 0, 27, 30], [7.5, 8.4, 1, 1, 0, 27, 32], [11, 8, 0, 2, 1, 31, 34], [9, 8.4, 2, 2, 1, 36, 36],
    [14, 9, 0, 4, 1, 36, 38], [11, 9.8, 2, 3, 1, 40, 39], [11, 9.8, 3, 3, 1, 43, 40], [18, 11, 0, 4, 1, 43, 40], [15, 11, 2, 4, 1, 45, 43], [20, 12, 0, 6, 1, 47, 46], [20.2, 13, 3, 8, 1, 58, 49],
  ];
  // (Japan's: store across, deep, pits, pumps, hanging from the canopy, car washes, spaces, the least lot across, deep)
  FP.JAPAN = [[5.8, 4.5, 0, 1, 1, 0, 0, 13.4, 16], [6.4, 5, 0, 2, 1, 0, 1, 16.6, 18.6], [6, 6.8, 1, 2, 0, 0, 2, 20.6, 23.2], [8, 7, 1, 2, 0, 1, 2, 26.6, 26.2], [9, 7.6, 2, 4, 0, 1, 4, 30.6, 28.6], [12.6, 8.4, 3, 6, 0, 2, 6, 41.6, 33.6]];
  const LOOKS = { gasred: ['#c4281f', '#f0c030', '#faf6ec', '#eeece6'], gasblue: ['#1f4f9a', '#e8453a', '#f6f8fa', '#eceff2'], gasgreen: ['#1f7a48', '#f2d23c', '#f6f8ee', '#eef0ea'], gasorange: ['#e0701c', '#26457a', '#fcf6ee', '#f0ede8'] };
  FP.takes = (type) => !!(type && KINDS[type.id]);
  FP.min = (id) => (KINDS[id] ? (KINDS[id].jp ? FP.JAPAN[0].slice(7) : FP.SIZES[0].slice(5)) : null);
  // a garage of n bays joined to a store d deep: the door for people next to the store, then the bays
  FP.garage = (n, d) => ({ w: r2(4.6 * n + 2.6), d, n, door: 1, doors: Array.from({ length: n }, (_, i) => r2(1.9 + 4.6 * (i + 0.5))) });
  // (Japan's: the bays narrower, one small car on a lift in each)
  FP.pits = (n, d) => ({ w: r2(3.9 * n + 2.8), d, n, door: 0.8, doors: Array.from({ length: n }, (_, i) => r2(2.4 + 3.9 * (i + 0.5))) });
  FP.venue = (b) => { const L = lotOf(b); return L ? (L.jp ? 'place:jp-gas-room' : 'place:gas-mart') : null; };
  const lotOf = (b) => { const L = b && b.resolved && b.resolved.lot; return L && L.fuel ? L : null; };
  FP.colors = (b) => { const L = lotOf(b), q = L && LOOKS[L.look]; return q ? { a: q[0], b: q[1], ink: q[2], wash: q[3] } : null; };

  FP.of = (b, lot, type, room, f) => {
    const [lo, hi, deep] = room, W = hi - lo, D = Math.min(deep, 54), B = MB.buildings, roll = B.rng(b.seed | 0, 'station'), small = KINDS[type.id].small, jp = !!KINDS[type.id].jp, K = Q.FUEL;
    const fits = jp ? FP.JAPAN.filter((s) => W >= s[7] - 0.1 && D >= s[8] - 0.1 && !(small && s[2] > 1)) : FP.SIZES.filter((s) => W >= s[5] - 0.3 && D >= s[6] - 0.3 && !(small && (s[0] > 12 || s[3] > 3 || s[2] > 2))); if (!fits.length) return null;
    // (mostly near the largest its lot takes, now and then a small old one on a big corner; then the others, larger first)
    const at = Math.max(0, fits.length - 1 - Math.floor(Math.pow(roll(), 1.7) * Math.min(5, fits.length))), order = [at]; for (let i = 1; i < fits.length; i++) for (const j of [at - i, at + i]) if (fits[j]) order.push(j);
    for (const i of order.slice(0, 5)) {
      // (a lot larger than the station needs keeps its far end in grass: not a sea of pavement)
      const z = fits[i], [sw0, sd0, n, pumps] = z, roof = jp || z[4], [mw, md] = z.slice(jp ? 7 : 5), k = jp ? 0.96 + 0.04 * roll() : 0.96 + 0.08 * roll(), sw = r2(Math.min(20.2, sw0 * k)), sd = r2(sd0 * (jp ? 0.98 + 0.02 * roll() : 0.97 + 0.06 * roll())), gr = n ? (jp ? FP.pits : FP.garage)(n, sd) : null, w = Math.min(W, mw * 1.22 + 3), d = Math.min(D, md * 1.18 + 3);
      const own = r2(sw * (0.3 + 0.4 * roll())), S = { W: w, D: d, store: [sw, sd], garage: gr, door: own, pumps, canopy: !!roof }, p = jp ? MB.fuelCarve.japan(Object.assign(S, { hang: !!z[4], wash: z[5], park: z[6], oil: w > 18 }), { seed: (b.seed | 0) + i }) : MB.fuelCarve.carve(S, { seed: (b.seed | 0) + i }); if (p.fail) continue;
      const u0 = lo + (W - w) / 2, flip = f.u[0] * f.v[1] - f.u[1] * f.v[0] < 0, U = (u) => r2(flip ? u0 + w - u : u0 + u), R = (r) => { const a = U(r[0]), c = U(r[2]); return [Math.min(a, c), r2(r[1]), Math.max(a, c), r2(r[3])]; }, F = (v) => [flip ? -v[0] : v[0], v[1]];
      const st = R(p.store), ga = p.garage && R(p.garage), bl = ga ? [Math.min(st[0], ga[0]), Math.min(st[1], ga[1]), Math.max(st[2], ga[2]), Math.max(st[3], ga[3])] : st;
      const poly = [[bl[0], bl[1]], [bl[2], bl[1]], [bl[2], bl[3]], [bl[0], bl[3]]].map((q) => f.world(q[0], q[1])).map((q) => [r2(q[0]), r2(q[1])]), ww = bl[2] - bl[0], dd = bl[3] - bl[1];
      const areas = p.areas.map((a) => ({ kind: a.kind, rect: R(a.rect), ...(a.kind === 'dumpsters' ? { face: [0, -1] } : {}) }));
      // (the ends of a wide lot, and what is behind a deep one: grass)
      for (const r of [[lo, 0, u0, d], [u0 + w, 0, hi, d], [lo, d, hi, deep]]) if (r[2] - r[0] > 0.2 && r[3] - r[1] > 0.2) areas.push({ kind: 'planting', rect: r.map(r2) });
      return {
        fp: { polygon: poly, area: ww * dd, w: ww, d: dd, ext: { u0: bl[0], u1: bl[2], v0: bl[1], v1: bl[3] }, irregular: false },
        lot: {
          fuel: 1, ...(jp ? { jp: 1, hang: p.hang ? 1 : 0, walls: p.walls.map(R) } : {}), layout: p.layout, look: Object.keys(LOOKS)[Math.floor(roll() * 4)], room: [r2(lo), r2(hi), r2(deep)], building: bl, store: st, garage: ga, lane: null, areas, door: U(p.door[0]), doorAt: f.world(U(p.door[0]), bl[1]).map(r2),
          ...(ga ? { bays: p.doors.map(U).sort((x, y) => x - y), man: ga[0] > st[0] ? r2(ga[0] + gr.door) : r2(ga[2] - gr.door) } : {}),
          cuts: p.cuts.map((c) => { const q = R([c.u0, 0, c.u1, 1]); return { u0: q[0], u1: q[2], ...(c.way ? { way: c.way } : {}) }; }), stalls: p.stalls.map((s) => ({ rect: R(s.rect), face: F(s.face), ...(s.accessible ? { accessible: true, ...(s.stripe ? { stripe: R(s.stripe) } : {}) } : {}) })),
          islands: p.islands.map(R), pumps: p.pumps.map((q) => ({ at: [U(q.at[0]), r2(q.at[1])], along: q.along })), spots: p.spots.map(R), canopy: p.canopy ? R(p.canopy) : null, tall: K && roll() < (small ? 0.25 : 0.65),
        },
      };
    }
    return null;
  };

  // The store and the garage as the building's two units, in order along its front as js/view3d.js walks it (the way
  // out of the wall turned a quarter to the left): spans in meters from that end, at: a door's middle from there.
  FP.row = (b, r) => {
    const L = r && r.lot; if (!L || !L.fuel ) return null;
    const lot = MB.doc.get('lots', b.lot), f = lot && MB.buildings.frontFrame(lot); if (!f) return null;
    const t = [f.v[1], -f.v[0]], up = f.u[0] * t[0] + f.u[1] * t[1] > 0, bl = L.building, len = bl[2] - bl[0], X = (u) => r2(up ? u - bl[0] : bl[2] - u), S = (q) => [X(q[0]), X(q[2])].sort((x, y) => x - y);
    const units = [{ q: L.store, s: { trade: '', recipe: 'shop', venue: FP.venue(b) || 'place:gas-mart', at: X(L.door), dw: L.jp ? (L.store[2] - L.store[0] > 7.3 ? 1.7 : 0.95) : 1.8 } }, L.garage && { q: L.garage, s: { trade: 'garage', recipe: 'works', venue: L.jp ? 'place:jp-gas-pit' : 'place:station-garage', at: X(L.man), dw: L.jp ? 0.9 : 0.95, bays: L.bays.map(X).sort((x, y) => x - y) } }].filter(Boolean).map((q) => ({ span: S(q.q), s: Object.assign({ door: 'left', awning: false, sign: false }, q.s) })).sort((x, y) => x.span[0] - y.span[0]);
    units[0].span[0] = 0; units[units.length - 1].span[1] = r2(len); return { shops: units.map((q) => q.s), spans: units.map((q) => q.span) };
  };

  // A way in on foot (Japan's stations are open to the sidewalk): from the street to the store's walk, off the driveways,
  // the pumps, whoever fills up there and the parking: the shortest, with few turns. Its legs, [u0, v0, u1, v1] each, no
  // two over one another, the first from the street; null where there is none.
  const FOOT = 1.5, routes = new WeakMap();
  FP.wayIn = (L) => { if (!routes.has(L)) routes.set(L, route(L)); return routes.get(L); };
  const route = (L) => {
    const of = (k) => L.areas.filter((a) => a.kind === k).map((a) => a.rect), wk = of('front walk')[0], lot = of('forecourt')[0]; if (!wk || !lot) return null; const r = FOOT / 2, G = 0.25, strip = lot[1];
    const no = [L.store, ...(L.garage ? [L.garage] : []), ...L.cuts.map((c) => [c.u0 - 0.3, 0, c.u1 + 0.3, strip]), ...L.spots, ...L.islands, ...L.stalls.flatMap((s) => [s.rect, ...(s.stripe ? [s.stripe] : [])]), ...of('dumpsters'), ...of('air and water'), ...of('price sign').map((q) => [q[0] - 0.8, 0, q[2] + 0.8, q[3] + 0.3])];
    const nu = Math.floor((lot[2] - lot[0] - FOOT) / G) + 1, nv = Math.floor(wk[3] / G) + 1, U = (i) => lot[0] + r + i * G, V = (j) => j * G, shut = new Uint8Array(nu * nv);
    for (const q of no) for (let j = Math.max(0, Math.ceil((q[1] - r + 0.02) / G)); j < nv && V(j) < q[3] + r - 0.02; j++) for (let i = Math.max(0, Math.ceil((q[0] - r + 0.02 - U(0)) / G)); i < nu && U(i) < q[2] + r - 0.02; i++) shut[j * nu + i] = 1;
    // (dir 0 up from the street, 1 and 2 across; heaps of one cost each, in quarter meters: a turn is worth four)
    const N = nu * nv, best = new Int32Array(N * 3).fill(1e9), from = new Int32Array(N * 3).fill(-1), heaps = [], push = (k, c, p) => { if (c < best[k]) { best[k] = c; from[k] = p; (heaps[c] = heaps[c] || []).push(k); } };
    for (let i = 0; i < nu; i++) if (!shut[i]) push(i, 0, -1); let end = -1;
    for (let c = 0; c < heaps.length && end < 0; c++) for (const k of heaps[c] || []) {
      const d = Math.floor(k / N), n = k - d * N, i = n % nu, j = (n - i) / nu; if (best[k] !== c) continue; if (U(i) > wk[0] + 0.1 && U(i) < wk[2] - 0.1 && V(j) > wk[1] + 0.05 && (d || (U(i) >= wk[0] + r - 0.02 && U(i) <= wk[2] - r + 0.02))) { end = k; break; }
      for (const e of [0, 1, 2]) { if ((d === 1 && e === 2) || (d === 2 && e === 1) || (e && V(j) < strip + r)) continue; const x = i + (e === 1 ? 1 : e === 2 ? -1 : 0), y = j + (e ? 0 : 1); if (x < 0 || x >= nu || y >= nv || shut[y * nu + x]) continue; push(e * N + y * nu + x, c + 1 + (e !== d ? 16 : 0), k); }
    }
    if (end < 0) return null; const pts = []; for (let k = end; k >= 0; k = from[k]) { const d = Math.floor(k / N), n = k - d * N; pts.unshift([U(n % nu), V(Math.floor(n / nu)), d]); }
    const runs = []; for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i], w = runs[runs.length - 1]; if (w && w.d === q[2]) { w.b = q; } else runs.push({ d: q[2], a: p, b: q }); }
    const legs = runs.map((w, i) => {
      if (w.d) { const q = [Math.min(w.a[0], w.b[0]) - r, w.a[1] - r, Math.max(w.a[0], w.b[0]) + r, w.a[1] + r]; if (q[1] > wk[1] - 0.7 && i === runs.length - 1) { if (w.d === 1) q[2] = wk[0]; else q[0] = wk[2]; } return q; }
      return [w.a[0] - r, i ? w.a[1] + r : 0, w.a[0] + r, i === runs.length - 1 ? wk[1] : w.b[1] - r];
    }).filter((q) => q[2] - q[0] > 0.05 && q[3] - q[1] > 0.05).map((q) => q.map(r2));
    return { legs, strip: r2(strip) };
  };
  const CARS = ['#8d9399', '#2b2d30', '#f1f0ea', '#7a2a26', '#2f4566', '#b9b4a6', '#5a6a5a', '#c8c9cb'];
  FP.pad = (b, out) => {
    const L = lotOf(b), rng = MB.buildings.rng(b.seed | 0, 'fuelpad'), of = (k) => L.areas.filter((a) => a.kind === k).map((a) => a.rect), mid = (r) => [r2((r[0] + r[2]) / 2), r2((r[1] + r[3]) / 2)], any = (l) => l[Math.floor(rng() * l.length)];
    const prop = (t, r, along, len, w, h, color, more) => { const m = mid(r); out.props.push(Object.assign({ t, u: m[0], v: m[1], along, len, w, h, color }, more)); };
    out.fuel = { look: L.look, colors: FP.colors(b), islands: L.islands, canopy: L.canopy, pumps: L.pumps, ...(L.jp ? { hang: L.hang, walls: L.walls } : {}) };
    // (someone at a third of the pumps, facing either way)
    for (const s of L.spots) if (rng() < 0.32) { const along = s[3] - s[1] > s[2] - s[0]; prop('car', s, along, 4.6, 1.85, 1.5, any(CARS), { face: rng() < 0.5 ? 1 : -1 }); }
    // (the price sign: its board near the camera is the catalog's, FP.pieces)
    out.signs = of('price sign').map((r) => ({ t: 'fuel', u: mid(r)[0], v: mid(r)[1], ...(L.jp ? { h: L.tall ? 7.4 : 3.76, w: 0.74, board: 2.2 } : { h: L.tall ? 8.2 : 4.7 }), tall: !!L.tall, across: r[2] - r[0] > r[3] - r[1], panels: 1 }));
    const way = L.jp ? null : FP.wayIn(L);
    if (way) {
      const box = (q) => ({ u0: q[0], u1: q[2], v0: q[1], v1: q[3] }), [a] = way.legs, on = (p, e) => way.legs.find((q) => p.u > q[0] - e && p.u < q[2] + e && p.v > q[1] - e && p.v < q[3] + e);
      out.walks.push(box([a[0], 0, a[2], way.strip])); for (const q of [[a[0], way.strip, a[2], a[3]], ...way.legs.slice(1)]) out.marks.push(Object.assign({ t: 'zebra', ...(r2(q[3] - q[1]) === FOOT && r2(q[2] - q[0]) !== FOOT ? { across: 1 } : {}) }, box(q)));
      out.trees = out.trees.filter((p) => !on(p, 1.6)); for (const p of out.lights) { const q = on(p, 0.5); if (q) p.u = r2(p.u < (q[0] + q[2]) / 2 ? q[0] - 0.7 : q[2] + 0.7); }
    }
    // (light comes from the canopy: no pole under it or against it)
    const c = L.canopy; if (c) out.lights = out.lights.filter((p) => p.u < c[0] - 1 || p.u > c[2] + 1 || p.v < c[1] - 1 || p.v > c[3] + 1);
    out.lights = out.lights.filter((p) => !out.signs.some((s) => Math.hypot(s.u - p.u, s.v - p.v) < 2.4)); out.trees = out.trees.filter((p) => !c || p.u < c[0] - 3 || p.u > c[2] + 3 || p.v < c[1] - 3 || p.v > c[3] + 3);
    return out;
  };

  const memo = new WeakMap();
  FP.pieces = (b) => {
    const L = lotOf(b), F = MB.furnish; if (!L || !F || !F.families.forecourt) return []; if (memo.has(L)) return memo.get(L);
    const out = []; let n = 0; const put = (kind, dims, u, v, a, z, fam) => { const s = F.roll(fam || 'forecourt', MB.buildings.hash(`${b.seed}|station|${kind === 'carwash' ? kind : n++}`), fam ? { kind: [kind], lit: ['yes'], bin: ['no'] } : { kind: [kind], look: [L.look] }), spec = Object.assign({}, s, dims); out.push({ spec, u: r2(u), v: r2(v), a, ...(z ? { z } : {}), kind: 'gas station' }); return spec; };
    const pump = {}, CURB = 0.16, WALK = 0.13;
    // (hung from the canopy: their tops in its soffit, js/view3d.js forecourt)
    if (L.hang) for (const p of L.pumps) { const s = put('hangpump', pump.s ? { w: pump.s.w, d: pump.s.d, h: 3.1 } : { h: 3.1 }, p.at[0], p.at[1], p.along ? 0 : Math.PI / 2, 1.58); pump.s = s; }
    L.islands.forEach((r) => {
      const along = L.pumps[0].along, len = along ? r[2] - r[0] : r[3] - r[1], c = [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2], t = along ? 0 : Math.PI / 2, on = L.pumps.filter((p) => p.at[0] > r[0] && p.at[0] < r[2] && p.at[1] > r[1] && p.at[1] < r[3]).map((p) => p.at[along ? 0 : 1]).sort((x, y) => x - y), at = (k) => (along ? [k, c[1]] : [c[0], k]);
      put('island', { w: r2(len), d: L.jp ? 0.9 : 1.2, h: 0.95 }, c[0], c[1], t);
      for (const k of on) { const q = at(k), s = put('pump', pump.s ? { w: pump.s.w, d: pump.s.d, h: pump.s.h } : { w: 1, d: 0.6, h: 2.2 }, q[0], q[1], t, CURB); pump.s = s; }
      // (a bucket and towels by each pump, the canopy's posts kept clear: js/view3d.js fuelCanopy)
      if (len > 3) for (const k of on) { const q = at(k + 0.82); put('wiper', null, q[0], q[1], t, CURB); }
    });
    for (const a of L.areas) {
      const r = a.rect, m = [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2];
      const hi = m[0] > (L.building[0] + L.building[2]) / 2, side = m[0] > (L.room[0] + L.room[1]) / 2 ? -Math.PI / 2 : Math.PI / 2;
      if (a.kind === 'car wash') put('carwash', { w: 3.9, d: 7.2, h: 3.1 }, m[0], m[1], 0, 0.02); if (a.kind === 'vacuum and mats') put('vacuum', { w: 2.1, d: 0.84 }, m[0], m[1], side); if (a.kind === 'kerosene pump') put('kerosene', { w: 1.24, d: 0.74 }, m[0], m[1], side);
      if (a.kind === 'vending machines') { const k = Math.max(1, Math.floor((r[2] - r[0] + 0.02) / 1.05)); for (let i = 0; i < k; i++) put('drinks', { w: 1, d: 0.74, h: 1.83 }, m[0] + (i - (k - 1) / 2) * 1.05, m[1], 0, WALK, 'vending'); }
      if (a.kind === 'tank covers') put('covers', { w: r2(r[2] - r[0] - (L.jp ? 0 : 0.2)), d: r2(r[3] - r[1] - (L.jp ? 0 : 0.2)) }, m[0], m[1], 0, 0.02);
      if (a.kind === 'air and water') { if (L.jp) put('air', { w: 0.68, d: 0.52 }, m[0], m[1], side); else put('air', null, hi ? r[2] + 0.05 : r[0] - 0.05, m[1], hi ? -Math.PI / 2 : Math.PI / 2); }
      if (a.kind === 'ice chest' || a.kind === 'propane cage') { const w = r2(r[2] - r[0] - 0.04), d = r2(r[3] - r[1] - 0.04); put(a.kind === 'ice chest' ? 'icechest' : 'propane', { w, d }, m[0], m[1], 0, WALK); }
      if (a.kind === 'vent pipes') put('vents', { w: 1.1 }, m[0], m[1], Math.PI / 2);
      if (a.kind === 'price sign' && L.jp) put('yen', { w: 1.4, d: 0.34, h: 2.2 }, m[0], m[1], r[3] - r[1] > r[2] - r[0] ? Math.PI / 2 : 0, L.tall ? 3.1 : 0.55); else if (a.kind === 'price sign') put('prices', { w: 2.4, d: 0.36, h: 2.9 }, m[0], m[1], r[3] - r[1] > r[2] - r[0] ? Math.PI / 2 : 0, L.tall ? 3.1 : 0.55);
    }
    memo.set(L, out); return out;
  };
})(typeof window !== 'undefined' ? window : globalThis);
