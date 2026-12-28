/* What stands in front of a business, in the app (js/front-rules.js, js/front-carve.js): read off the building, its lot
 * and the street, laid out, and handed to garden.js as that building's garden, so it is drawn, bumped into, saved with
 * the map and exported as gardens are. Only a business made since (b.frontPlan, js/buildings.js B.create) has one.
 *   frontPlan.takes(type)     a kind of building the rules cover
 *   frontPlan.input(b)        what js/front-carve.js is told, or null where there is no front to dress
 *   frontPlan.make(b, base)   { props, fences, fenceStyles }, garden.js's own kinds and { t: 'home', k } drawn by js/front-3d.js
 *   frontPlan.sightOf(b)      ground kept free of trees so its sign and its door are seen: [polygons] (treegen.js)
 */
(function () {
  const MB = window.MB, P = (MB.frontPlan = {}), Q = MB.frontRules, D = MB.doc, G = MB.geom, r2 = (v) => Math.round(v * 100) / 100;
  const KINDS = new Set(['shop', 'restaurant', 'bankhall', 'inn', 'hotel', 'strip', 'fastfood', 'donut', 'convenience', 'bank', 'pharmacy', 'bigbox', 'shack', 'gas', 'office', 'carlot', 'police', 'hospital']);
  const WIDE = { monument: 2.4, pylon: 2.4, googie: 1.6, fuel: 2.7 }, TRADE = { bankhall: 'bank', bank: 'bank', inn: 'inn', hotel: 'inn', restaurant: 'restaurant', pharmacy: 'pharmacy', shack: 'icecream' };
  P.takes = (type) => !!type && !type.works && KINDS.has(MB.buildings.character(type));
  const here = (b) => { const B = MB.buildings, bm = B.biome((b.resolved && b.resolved.biome) || ''); return !(B.leftHandPack && B.leftHandPack(bm)); }; // (Japan's fronts are its own)
  P.applies = (b) => !!(b && b.frontPlan && b.lot && !b.designId && b.resolved && b.resolved.footprint && !b.resolved.shore && !b.resolved.home && !(b.yard && b.yard.garden === 'none') && P.takes(MB.buildings.type(b.buildingType)) && here(b));

  // its sign on a post in the front yard, if it has one: { x, y, seg } (furniture.js signsOn: no street tree before it)
  P.postOf = (b) => {
    if (!P.applies(b) || MB.furniture.isPad(b)) return null; const lot = D.get('lots', b.lot), seg = lot.frontageSegment && MB.roads.seg(lot.frontageSegment); if (!seg) return null;
    const f = MB.buildings.frontFrame(lot), e = f.ext(b.resolved.footprint); if (e.v0 < Q.YARD.least || e.v0 > Q.YARD.most) return null; // (one on the sidewalk has none, and asking would go round in a circle: P.input reads the street's trees)
    const g = MB.garden.of(b), p = g && g.props.find((q) => q.k === 'postsign'); if (!p) return null; const w = g.world(p.u, p.v); return { x: w[0], y: w[1], seg };
  };
  P.sightOf = (b) => {
    const y = P.applies(b) && MB.furniture.pad(b); if (!y) return []; const box = (u0, v0, u1, v1) => [y.world(u0, v0), y.world(u1, v0), y.world(u1, v1), y.world(u0, v1)], c = Q.SIGN.crown, m = y.wall ? (y.wall.u0 + y.wall.u1) / 2 : null;
    return y.signs.filter((s) => WIDE[s.t]).map((s) => box(s.u - WIDE[s.t] / 2 - c, -1, s.u + WIDE[s.t] / 2 + c, s.v + c)).concat(m != null ? [box(m - Q.SIGN.door, -1, m + Q.SIGN.door, y.wall.v)] : []); // (and the front door)
  };

  // what else is on a business's lot: its stalls, the things that stand there, its walls and door, what is left in grass
  function around(b, pad, poly) {
    const inside = (u, v) => G.pointInPoly(poly, u, v), W = pad.wall, L = b.resolved.lot, paved = pad.paved.map((p) => [p.u0, p.v0, p.u1, p.v1]), things = pad.props.filter((p) => p.t !== 'car' && p.t !== 'bollard').map((p) => { const a = (p.along ? p.w : p.len) / 2, c = (p.along ? p.len : p.w) / 2; return [p.u - a, p.v - c, p.u + a, p.v + c]; });
    if (L && L.fuel) for (const a of L.areas) if (['garage apron', 'front walk', 'ice chest', 'propane cage', 'air and water', 'vent pipes', 'tank covers', 'car wash', 'vacuum and mats', 'kerosene pump', 'vending machines'].includes(a.kind)) things.push(a.rect.slice()); // (a gas station's: nothing grows before its garage or on its walk)
    if (pad.window) things.push([pad.window.u - 1, pad.window.v - 1.2, pad.window.u + 1, pad.window.v + 1.2]); if (pad.lane) things.push([pad.lane.u - pad.lane.w / 2 - 0.2, pad.lane.v0, pad.lane.u + pad.lane.w / 2 + 0.2, pad.lane.v1]);
    const f = MB.buildings.frontFrame(D.get('lots', b.lot)), steps = (MB.yard.stepZones ? MB.yard.stepZones(b) : []).map((z) => { const q = f.local([z.x, z.y]), n = f.local([z.x + z.nx, z.y + z.ny]), du = n[0] - q[0], dv = n[1] - q[1], r = z.reach + 0.6, h = z.hw + 0.3; return [q[0] - Math.abs(dv) * h + Math.min(0, du * r), q[1] - Math.abs(du) * h + Math.min(0, dv * r), q[0] + Math.abs(dv) * h + Math.max(0, du * r), q[1] + Math.abs(du) * h + Math.max(0, dv * r)]; });
    const doors = (MB.view3d.doors ? MB.view3d.doors(b) : []).map((d) => ({ q: f.local([d.x, d.y]), n: d.nx * f.v[0] + d.ny * f.v[1] })).filter((d) => d.n < -0.7).map((d) => ({ u: d.q[0], w: 1.9 }));
    const deep = Math.min(...[0.1, 0.5, 0.9].map((t) => { const u = f.len * t; let v = pad.strip; while (v < 400 && inside(u, v + 0.2)) v += 0.2; return v; }));
    return { wall: { u0: W.u0, u1: W.u1, v: W.v, v1: W.v1 }, doors: doors.length ? doors : [{ u: (W.u0 + W.u1) / 2, w: 1.9 }], lane: pad.lane ? (pad.lane.side === 'hi' ? 1 : -1) : 0, stalls: pad.stalls.map((k) => [k.u0, k.v0, k.u1, k.v1]), things: things.concat(steps.filter((k) => k[1] > W.v + 0.3)), deep, inside, solid: (u, a, c) => paved.some((p) => p[0] < u + 0.1 && p[2] > u - 0.1 && p[1] < c && p[3] > a), green: (L && !L.shore ? L.areas.filter((a) => a.kind === 'planting').map((a) => a.rect) : []).concat(pad.loop && pad.loop.island ? [[pad.loop.island.u0 + 0.4, pad.loop.island.v0 + 0.3, pad.loop.island.u1 - 0.4, pad.loop.island.v1 - 0.4]] : []) };
  }

  P.input = (b) => {
    const B = MB.buildings, F = MB.furniture, Y = MB.yard, R = MB.roads, V3 = MB.view3d, r = b.resolved, lot = D.get('lots', b.lot), f = lot && B.frontFrame(lot); if (!f || f.len < 4) return null;
    const ch = B.character(B.type(b.buildingType)), look = Q.lookOf(r.biome), loc = f.local, poly = lot.polygon.map(loc), pad = F.pad(b);
    const planted = () => (MB.treegen.forBuilding(b) || []).map((t) => { const q = loc([t.x, t.y]); return { u: q[0], v: q[1], r: 0.25 }; });
    if (pad) {
      if (!pad.strip || !pad.entries || !pad.signs) return null; const lo = [], hi = [];
      for (const v of [0.3, pad.strip]) { const x = poly.flatMap((p, i) => { const q = poly[(i + 1) % poly.length]; return (p[1] <= v) !== (q[1] <= v) ? [p[0] + ((q[0] - p[0]) * (v - p[1])) / (q[1] - p[1])] : []; }); if (x.length < 2) return null; lo.push(Math.min(...x)); hi.push(Math.max(...x)); }
      return { mode: 'lot', look, strip: pad.strip, room: [Math.max(...lo, 0), Math.min(...hi, f.len)], entries: pad.entries, paths: (pad.walks || []).filter((w) => w.v0 < 1).map((w) => [w.u0, w.v0, w.u1, w.v1]), paved: pad.paved.map((p) => [p.u0, p.v0, p.u1, p.v1]), signs: pad.signs.filter((s) => WIDE[s.t]).map((s) => ({ t: s.t, u: s.u, v: s.v, w: WIDE[s.t] })), fixed: pad.lights.map((l) => ({ u: l.u, v: l.v, r: 0.2 })).concat(planted()), f, ...around(b, pad, poly) };
    }
    // the wall on the street and the doors in it
    const fp = r.footprint, be = f.ext(fp); let wall = null; for (let i = 0; i < fp.length; i++) { const p = loc(fp[i]), q = loc(fp[(i + 1) % fp.length]); if (Math.abs(p[1] - q[1]) < 0.35 && Math.min(p[1], q[1]) < be.v0 + 0.3 && (!wall || Math.abs(p[0] - q[0]) > wall.u1 - wall.u0)) wall = { u0: Math.min(p[0], q[0]), u1: Math.max(p[0], q[0]), v: Math.min(p[1], q[1]), from: p[0] < q[0] }; }
    if (!wall || wall.u1 - wall.u0 < 3) return null;
    const dirV = (x, y) => x * f.v[0] + y * f.v[1], all = (V3.doors ? V3.doors(b) : []).filter((d) => dirV(d.nx, d.ny) < -0.7).map((d) => ({ u: loc([d.x, d.y])[0], w: 1.1 })), steps = (Y.stepZones ? Y.stepZones(b) : []).filter((z) => dirV(z.nx, z.ny) < -0.7).map((z) => { const q = loc([z.x, z.y]); return { u: q[0], v: q[1], w: z.hw * 2, reach: z.reach }; });
    if (!all.length) return null;
    const doors = all.map((d) => { const z = steps.find((q) => Math.abs(q.u - d.u) < 0.8); return { u: d.u, w: Math.max(d.w, z ? z.w : 0) }; }), L = wall.u1 - wall.u0, trade = r.trade || TRADE[ch] || (/tavern/.test(b.buildingType) ? 'tavern' : ''), shops = r.shops && r.shops.length && doors.length >= r.shops.length
      ? B.shopSpans({ shops: r.shops, stair: r.stair }, L).map((s, k) => { const a = wall.from ? wall.u0 + s[0] : wall.u1 - s[0], c = wall.from ? wall.u0 + s[1] : wall.u1 - s[1]; return { trade: r.shops[k].trade, u0: Math.min(a, c), u1: Math.max(a, c), door: doors[k] }; }) : [{ trade, u0: wall.u0, u1: wall.u1, door: doors.slice().sort((p, q) => Math.abs(p.u - (wall.u0 + wall.u1) / 2) - Math.abs(q.u - (wall.u0 + wall.u1) / 2))[0] }];
    if (wall.v < Q.YARD.least) {
      const seg = lot.frontageSegment ? R.seg(lot.frontageSegment) : null, g = seg && R.geo(seg); if (!g) return null; const d = R.dims(seg); if (!(d.sidewalk > 0)) return null;
      if (/^(nyc-manhattan|chi-loop)/.test(r.biome || '') && r.floors > 4) return null; // (their walks have canopies, sheds and revolving doors of their own)
      const mid = f.world((wall.u0 + wall.u1) / 2, wall.v), by = (o) => Math.hypot(o.x - mid[0], o.y - mid[1]) < L / 2 + 8, fixed = [...F.streetPropsOn(seg), ...(F.cornerProps ? F.cornerProps().all : []), ...F.polesOn(seg).map((o) => Object.assign({}, o, { r: 0.25 })), ...(MB.treegen.forSeg ? MB.treegen.forSeg(seg) : []).map((o) => ({ x: o.x, y: o.y, r: 0.45 })), ...(V3.galleryPosts ? V3.galleryPosts(b) : []).map((o) => ({ x: o.x, y: o.y, r: 0.12 }))].filter(by).map((o) => { const q = loc([o.x, o.y]); return { u: q[0], v: q[1], r: o.r || 0.3 }; });
      return { mode: 'walk', look, wall, shops, doors, fixed, kerb: (u) => { const p = f.world(u, wall.v); return G.nearestOnPoly(g.poly, p[0], p[1]).d - d.roadway / 2; }, f };
    }
    if (wall.v > Q.YARD.most) return null;
    const dr = F.dress(b) || {}, lines = [['walk', dr.walk], ['drive', dr.drive]].filter((l) => l[1]).map(([kind, q]) => ({ kind, u0: Math.min(q.u0, q.u1), u1: Math.max(q.u0, q.u1) })), box = (l) => [Math.min(...l.map((p) => p[0])), Math.min(...l.map((p) => p[1])), Math.max(...l.map((p) => p[0])), Math.max(...l.map((p) => p[1]))], ex = Y.extras(b);
    const keep = (ex ? ex.porchAreas : []).map((pa) => { const at = (s, o) => loc([pa.a[0] + pa.tx * s + pa.nx * o, pa.a[1] + pa.ty * s + pa.ny * o]); return Object.assign(box([at(pa.c - pa.W / 2, 0), at(pa.c + pa.W / 2, 0), at(pa.c + pa.W / 2, pa.dp), at(pa.c - pa.W / 2, pa.dp)]), { porch: !!pa.front }); }).concat(steps.map((z) => [z.u - z.w / 2 - 0.2, z.v - z.reach - 0.3, z.u + z.w / 2 + 0.2, z.v]));
    return { mode: 'yard', look, len: f.len, wall, shops, lines, keep, fixed: planted(), f };
  };

  const AGAVE = ['#7f9a86', '#8ea79a', '#6f8c78'], SHRUB = ['#3d6e35', '#4a7a3b', '#2f5f33', '#567f3c'], BOX = '#2f5a33', FLOWERS = ['#e0457b', '#f2c230', '#f5f2ea', '#b34fd1', '#e8692c', '#d8303a', '#f59ac0', '#6f7fe0'];
  // a name on a post sign: over one, two or three lines, whichever has it largest. { lines, lh, bh } (bh: the board's height)
  P.lettering = (name, w, S) => {
    const width = (s) => [...s].reduce((n, c) => n + (" I1'.".includes(c) ? 0.5 : 0.82), 0) - 0.22, words = name.replace(/& /g, '&~').split(' ').map((s) => s.replace(/~/g, ' ')); let best = null; // (letters 1 high: js/close-props.js paintText)
    const cut = (from, left, lines) => { if (!left || from === words.length) { if (from === words.length) { const lh = Math.min(S.letters, (w * 0.94) / Math.max(...lines.map(width))); if (!best || lh > best.lh + 0.004) best = { lines, lh }; } return; } for (let k = from + 1; k <= words.length; k++) cut(k, left - 1, lines.concat(words.slice(from, k).join(' '))); };
    for (const n of [1, 2, 3]) cut(0, n, []); return { lines: best.lines, lh: r2(best.lh), bh: r2(Math.max(0.5, best.lines.length * best.lh * 1.5 + 0.2)) };
  };
  P.make = (b, reroll) => {
    const o = P.input(b); if (!o) return null; const B = MB.buildings, plan = MB.frontCarve.carve(o, { seed: ((b.seed | 0) ^ B.hash('front')) + (reroll | 0) * 7717 }), props = [], fences = [], fenceStyles = [], R = B.rng(b.seed, 'front-look'), brand = B.brand(b);
    const bush = (u, v, r, h, color) => props.push({ t: 'bush', u: r2(u), v: r2(v), r: r2(r), h: r2(h), shape: 'round', color }), some = (hue, n) => Array.from({ length: n }, (_, i) => FLOWERS[(hue + i * (1 + (hue % 5))) % FLOWERS.length]);
    const agave = (u, v, r) => ({ t: 'agave', u: r2(u), v: r2(v), r: r2(r), n: 12 + Math.floor(R() * 6), spin: r2(R() * 6.28), color: AGAVE[Math.floor(R() * AGAVE.length)] }); // (as garden.js's own)
    for (const i of plan.items) {
      const r = i.rect, u = (r[0] + r[2]) / 2, v = (r[1] + r[3]) / 2, desert = o.look === 'desert';
      if (i.k === 'shrub') { const k = SHRUB[i.hue % 4]; bush(u, v, 0.36 + R() * 0.1, 0.55 + R() * 0.25, k); continue; }
      if (i.k === 'wallbed' || i.k === 'sidebed') {
        const al = i.along === 'u', a = al ? r[0] : r[1], c = al ? r[2] : r[3], w = al ? r[3] - r[1] : r[2] - r[0]; props.push({ t: 'home', k: 'plantbed', front: true, u: r2(u), v: r2(v), rect: r, r: r2(w / 2), curb: !!i.curb || i.k === 'wallbed', stone: desert });
        const rr = Math.min(0.42, w / 2 - 0.04), n = Math.max(1, Math.round((c - a - 0.2) / (rr * (desert ? 3.4 : 2.15)))); for (let k = 0; k < n; k++) { const x = a + 0.1 + ((k + 0.5) * (c - a - 0.2)) / n, q = al ? [x, v] : [u, x]; if (desert) props.push(k % 2 ? { t: 'rock', u: r2(q[0]), v: r2(q[1]), r: r2(rr * 0.6), color: '#a58a6c' } : agave(q[0], q[1], rr * 0.9)); else bush(q[0], q[1], rr, i.k === 'wallbed' ? 0.42 + (k % 3 === 1 ? 0.1 : 0) : 0.6 + (k % 3) * 0.12, SHRUB[(i.hue + (k % 3 === 1 ? 1 : 0)) % 4]); } continue;
      }
      if (i.k === 'groundcover' || i.k === 'signbed') {
        if (desert) { props.push({ t: 'patio', u0: r[0], v0: r[1], u1: r[2], v1: r[3], mat: 'dg' }); for (let x = r[0] + 0.5; x < r[2] - 0.3; x += 1.1 + R()) if (!i.sign || Math.abs(x - i.sign[0]) > i.sign[2] / 2 + 0.3) props.push(R() < 0.5 ? agave(x, v, 0.35) : { t: 'rock', u: r2(x), v: r2(v), r: r2(0.2 + R() * 0.15), color: '#a58a6c' }); continue; }
        if (i.k === 'groundcover') { for (let x = r[0] + 0.3; x < r[2] - 0.2; x += 0.5) bush(x, v + (R() - 0.5) * 0.12, 0.27, i.h, SHRUB[(i.hue >> 3) % 4]); continue; }
        const s = i.sign, front = Math.max(r[1], s[1] - 0.4); if (front - r[1] > 0.3) props.push({ t: 'bed', u0: r[0], u1: r[2], v0: r[1], v1: r2(front), flowers: some(i.hue, 3) }); // (flowers before it, clipped box at its ends)
        for (const e of [-1, 1]) for (let x = s[0] + e * (s[2] / 2 + 0.38); x > r[0] + 0.2 && x < r[2] - 0.2; x += e * 0.55) bush(x, Math.min(r[3] - 0.3, Math.max(front + 0.3, s[1])), 0.3, 0.42, BOX); continue;
      }
      const home = Object.assign({ t: 'home', k: i.k, u: r2(u), v: r2(v), rect: r, face: i.face, r: r2(Math.min(r[2] - r[0], r[3] - r[1]) / 2), front: true, brand, seed: i.hue + i.k.length * 131, hue: i.hue, planter: i.planter }, i.pair ? { pair: true } : {}, i.w ? { w: i.w, h: i.h } : {});
      if (i.k === 'postsign') { const S = Q.YARD.sign, full = (MB.storefrontRules && MB.storefrontRules.nameOf(b)) || B.shopName(b, b.resolved.trade || TRADE[B.character(B.type(b.buildingType))] || 'general', 0) || ''; Object.assign(home, { name: full }, P.lettering(full, S.w - 0.24, S)); props.push({ t: 'bed', u0: r[0], u1: r[2], v0: r[1], v1: r[3], flowers: some(i.hue, 3) }); }
      props.push(home);
    }
    if (o.look === 'mountain') for (const e of plan.edges) { if (e.h > Q.HEDGE.low) { fences.push([o.f.world(...e.a), o.f.world(...e.b)].map((p) => p.map(r2))); fenceStyles.push('split-rail'); } } // (rails there, never a hedge or pickets)
    else if (o.look !== 'desert') for (const e of plan.edges) { fences.push([o.f.world(...e.a), o.f.world(...e.b)].map((p) => p.map(r2))); fenceStyles.push(e.kind === 'picket fence' ? 'picket' : e.kind === 'tall hedge' ? 'hedge-ikegaki' : 'hedge-low'); }
    else for (const e of plan.edges) if (!e.line) props.push({ t: 'patio', u0: e.a[0], v0: e.a[1] - e.w / 2, u1: e.b[0], v1: e.a[1] + e.w / 2, mat: 'dg' });
    return { props, fences, fenceStyles, plan };
  };
})();
