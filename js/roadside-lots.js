/* What the toolbar's Roadside button offers (js/civic-tool.js draws the menu and places the lots): rest areas on the highway
 * itself, truck stops on a street by an interchange, each with the lot made for it (js/rest-carve.js), its building
 * (js/rest-designs.js) in one of its looks and, on a highway, the ramps in and out.
 *   roadsideLots.LIST              the kinds, as js/civic-lots.js
 *   roadsideLots.ramps(k, at)      { ramps: [in, out], lines } for a lot { polygon } by a highway, or { why }
 *   roadsideLots.build(k, s, lot, at)   puts the building and the ramps down (inside a transaction)
 */
(function () {
  const MB = window.MB, C = (MB.roadsideLots = {}), D = MB.doc, G = MB.geom, R = MB.roads, B = MB.buildings, RP = MB.restPlan, RD = MB.restDesigns, r2 = (v) => Math.round(v * 100) / 100;
  const ICONS = {
    roadside: '<path d="M4 20V9l5-4 5 4v11M8 20v-5h2v5M17 20v-9M14.500 14h7M16 20l2-6M20 20l-2-6"/>', restarea: '<path d="M12 3v18M12 5h7l2 2-2 2h-7M12 11H6l-2 2 2 2h6M8 21h8"/>',
    welcome: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.500v.500"/>', plaza: '<path d="M3 20V8h18v12M3 12h18M8 8V4h8v4M9 20v-4h6v4"/>',
    truckstop: '<path d="M2 16V7h12v9M14 10h4l4 3v3h-3M6.500 16h8M2 16h1"/><circle cx="5" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>', travel: '<path d="M5 21V4h8v17M4 21h10M7 7h4v4H7zM13 9h3l3 3v6a1.500 1.500 0 0 1-3 0v-4h-3"/>', truckplaza: '<path d="M3 20V6l9-3 9 3v14M7 20v-8h10v8M7 15h10M12 12v8"/>',
  };
  const HOLDS = {
    roadside: ['Restrooms and vending', 'Picnic tables'], restarea: ['Restrooms, vending, road maps', 'Picnic tables, dog run'], welcome: ['Visitor desk, restrooms, vending', 'Picnic tables, dog run'], plaza: ['Food court, shop, gas and diesel', 'Picnic tables, dog run'],
    truckstop: ['2 showers, laundry, diner', 'Gas and diesel'], travel: ['6 showers, laundry, fast food', 'Gas, diesel, truck scale'], truckplaza: ['8 showers, game room, restaurant', 'Gas, diesel, scale, truck service'],
  };
  const KINDS = MB.restCarve.RULES.KINDS, on = (k) => KINDS[k.id].on;
  C.LIST = Object.keys(KINDS).map((id) => ({ id, name: { restarea: 'Rest area', plaza: 'Service plaza', truckstop: 'Truck stop' }[id] || KINDS[id].name, type: RD.TYPES[id], icon: ICONS[id], get sizes() { const q = RP.size(id); return [sizeOf(id, q)]; } }));
  const sizes = new Map(), sizeOf = (id, q) => { const k = id + q.w + q.d; if (!sizes.has(k)) sizes.set(k, { id, name: KINDS[id].on === 'highway' ? 'On a highway' : 'On a street by the highway', w: q.w, d: q.d, gets: q }); return sizes.get(k); };
  C.designOf = () => null; C.feet = (s) => MB.civicLots.feet(s);
  C.words = (s) => [`${s.gets.cars} cars, ${s.gets.trucks} trucks`, ...HOLDS[s.id], ...(KINDS[s.id].on === 'highway' ? ['Ramps built for you'] : [])];
  // ---- its overhead picture, drawn from its plan
  const pics = new Map();
  C.picOf = (k, s) => {
    const key = k.id + MB.roads.driveSide(); if (pics.has(key)) return pics.get(key); const g = RP.picture(k.id), z = 4, c = document.createElement('canvas'); c.width = Math.round(g.W * z); c.height = Math.round(g.D * z); const x = c.getContext('2d'), P = (l, f, st) => { x.beginPath(); l.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0] * z, (g.D - p[1]) * z)); x.closePath(); if (f) { x.fillStyle = f; x.fill(); } if (st) { x.strokeStyle = st; x.lineWidth = 1; x.stroke(); } }, bx = (r) => [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]], all = (re, f, st) => g.areas.filter((a) => re.test(a.kind)).forEach((a) => P(a.poly, f, st));
    x.fillStyle = '#6f8a4c'; x.fillRect(0, 0, c.width, c.height); all(/^(truck road|truck aisle|truck parking|truck bays|truck entrance|drive|parking|driveway)$/, '#55575b'); all(/^(forecourt|diesel lanes|shop apron|truck scale)$/, '#a9a59b'); all(/^walk$/, '#c9c5ba'); for (const q of [...g.stalls, ...g.trucks]) P(q.poly, null, '#e9e7de');
    all(/^dog run$/, '#8aa35f', '#3a3c3e'); all(/^(picnic table|dumpsters|tank covers)$/, '#9a7a56'); all(/^canopy$/, '#f1efe8', '#a8302a'); for (const r of [g.building, g.shop].filter(Boolean)) { P(bx(r), '#8d5a48', '#3a2a24'); const m = 1.2; P(bx([r[0] + m, r[1] + m, r[2] - m, r[3] - m]), '#a56c57'); }
    pics.set(key, c.toDataURL('image/png')); return pics.get(key);
  };

  // ---- the ramps: off the highway before it and back on after, each easing over in an S to run straight into the lot
  const divided = (s) => !!R.type(s).divided;
  C.ramps = (k, at, obstacles) => {
    const q = RP.size(k.id), [A, Bq, , E0] = at.polygon, w = Math.hypot(Bq[0] - A[0], Bq[1] - A[1]), d = Math.hypot(E0[0] - A[0], E0[1] - A[1]), u = [(Bq[0] - A[0]) / w, (Bq[1] - A[1]) / w], v = [(E0[0] - A[0]) / d, (E0[1] - A[1]) / d], right = R.driveSide() !== 'left', not = new Set(D.list(R.SEGS).filter((s) => !divided(s)).map((s) => s.id)), ramps = [], lines = [];
    for (const way of ['in', 'out']) {
      const hi = (way === 'in') === right, P = [(hi ? Bq : A)[0] + v[0] * q.vc, (hi ? Bq : A)[1] + v[1] * q.vc], E = hi ? u : [-u[0], -u[1]]; let got = null;
      for (const L of [135, 115, 95]) {
        const hit = R.hitSegment(P[0] + E[0] * L - v[0] * (q.vc + 12), P[1] + E[1] * L - v[1] * (q.vc + 12), 45, false, not); if (!hit) continue;
        const g = R.geo(hit.seg), n = G.nearestOnPoly(g.poly, hit.x, hit.y), a = g.poly[n.i], b = g.poly[n.i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let T = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; if (T[0] * E[0] + T[1] * E[1] > 0) T = [-T[0], -T[1]];
        const run = Math.hypot(hit.x - P[0], hit.y - P[1]), off = (hit.x - P[0]) * E[0] + (hit.y - P[1]) * E[1]; if (off < 78) continue; const c1 = [hit.x + T[0] * run * 0.3, hit.y + T[1] * run * 0.3], c2 = [P[0] + E[0] * run * 0.3, P[1] + E[1] * run * 0.3], M = [(c1[0] + c2[0]) / 2, (c1[1] + c2[1]) / 2];
        got = { way, H: [hit.x, hit.y], c1, M, c2, P: P.map(r2), half: R.dims(hit.seg).total / 2 }; break;
      }
      if (!got) return { why: 'The highway has to run on about 400 feet past each end, for the ramps' };
      const line = [...G.flatten([got.H, got.c1, got.M], 12), ...G.flatten([got.M, got.c2, got.P], 12)]; lines.push(line);
      // (nothing in their way, from where they are clear of the highway)
      if (obstacles) { const obs = obstacles((got.H[0] + P[0]) / 2, (got.H[1] + P[1]) / 2, 90); for (const p of line) { const near = R.hitSegment(p[0], p[1], got.half + 5, false, not); if (near) continue; const o = obs.find((o) => Math.hypot(o[0] - p[0], o[1] - p[1]) < o[2] + 3.8); if (o) return { why: `The ramp ${way === 'in' ? 'in' : 'out'} would cross ${o[3]}` }; } }
      ramps.push(got);
    }
    return { ramps, lines };
  };
  C.build = (k, s, lot, at) => {
    const DF = MB.defaults, need = (path, list, id) => { if (!D.get(path, id)) { const t = (list || []).find((q) => q.id === id); if (t) D.add(path, MB.util.clone(t)); } };
    const lib = DF.styleLibrary ? DF.styleLibrary() : {}; need('styleLibrary.buildingTypes', lib.buildingTypes, k.type); need('styleLibrary.roadTypes', lib.roadTypes, 'highway-ramp');
    const roll = B.rng(lot.id, 'roadside'), looks = RD.LOOKS[k.id], look = looks[Math.floor(roll() * looks.length)], h = roll(), right = R.driveSide() !== 'left', turned = on(k) === 'highway' ? h < 0.5 : right, id = RD.id(k.id, look, turned); if (!D.get('designs', id)) D.add('designs', RD.make(k.id, look, turned));
    if (at.ramps) {
      const LV = MB.levels, o = LV ? { splitProps: LV.splitProps(R), passes: LV.passesFor(R) } : {}, props = { roadType: 'highway-ramp', lanes: null, speedLimitMph: null }, xy = (kind, p, c) => ({ kind, x: p[0], y: p[1] });
      for (const r of at.ramps) { const legs = [[r.H, r.c1, r.M], [r.M, r.c2, r.P]]; if (r.way === 'out') legs.reverse().forEach((l) => l.reverse()); for (const [a, c, b] of legs) R.addPath(xy(a === r.H ? 'seg' : 'near', a), xy(b === r.H ? 'seg' : 'near', b), { x: c[0], y: c[1] }, props, o); }
    }
    B.create(lot, k.type, true, id);
  };
  C.TOOL = {
    api: 'roadsideTool', id: 'roadside', name: 'Rest area or truck stop', short: 'Roadside', key: '8', lots: C, reach: 90, own: true, icon: '<path d="M7 21L10 3M17 21L14 3M12 5v2M12 10.500v3M12 17v3M19 9h3v4h-3zM20.500 13v5"/>',
    hint: (k) => (on(k) === 'highway' ? 'Click beside a highway: its ramps on and off are built with it' : 'Click beside a street, near an interchange if there is one: trucks get their own way in and out'),
    not: (k) => new Set(D.list(R.SEGS).filter((s) => (on(k) === 'highway' ? !divided(s) : divided(s) || R.type(s).ramp)).map((s) => s.id)),
    also: (k, at, hit, obstacles) => (!hit ? { why: on(k) === 'highway' ? 'Put it beside a highway' : 'Put it beside a street' } : on(k) === 'highway' ? C.ramps(k, at, obstacles) : {}),
    build: C.build,
  };
})();
