/* A farm's lot laid out as areas (js/farm-rules.js, js/farm-carve.js) in the app: its buildings, its fields and all that
 * stands in the yard between them. Only a farm made since (b.farmPlan, js/buildings.js B.create) has one: it is kept in
 * b.resolved.farm, so a farm on a saved map keeps the layout it has.
 *   farmPlan.takes(type)              a kind of farm the rules cover
 *   farmPlan.of(b, lot, type)         { fp: where the stand or shed by the road stands, farm: the plan in the lot's frame }, or null
 *   farmPlan.sheds(pl, T)             the smaller buildings round the barnyard, as sections (js/buildings.js farmstead)
 *   farmPlan.blocks(pl)               its fields, as js/furniture.js farmyard fills them
 *   farmPlan.fill(pl, C)              the ground, what stands on it, the trees, the fences and their gates
 */
(function () {
  const MB = window.MB, P = (MB.farmPlan = {}), Q = MB.farmRules, r2 = (v) => Math.round(v * 100) / 100, memo = new Map();
  P.takes = (type) => !!(type && Q.TYPES[type.id]);
  P.of = (b, lot, type) => {
    const B = MB.buildings, f = lot && lot.land === 'farm' && B.frontFrame(lot); if (!f || !P.takes(type)) return null;
    const key = JSON.stringify([type.id, b.seed, lot.polygon, lot.front]); let got = memo.get(key);
    if (got === undefined) { got = work(); if (memo.size > 200) memo.clear(); memo.set(key, got); }
    return got && { fp: Object.assign({}, got.fp, { frame: f }), farm: JSON.parse(JSON.stringify(got.farm)) };
    function work() {
      const room = MB.lotPlan.roomOf(lot.polygon.map(f.local), f.len); if (!room) return null;
      const [lo, hi, deep] = room, rng = B.rng(b.seed, 'farm-kind'), l = Q.TYPES[type.id]; let t = rng() * l.reduce((a, q) => a + q[1], 0), kind = l[0][0]; for (const q of l) if ((t -= q[1]) < 0) { kind = q[0]; break; }
      const p = MB.farmCarve.carve({ W: hi - lo, D: deep, farm: kind }, { seed: b.seed }); if (!p) return null;
      const R = (r) => [r2(lo + r[0]), r2(r[1]), r2(lo + r[2]), r2(r[3])], areas = p.areas.map((a) => { const q = Object.assign({}, a, { rect: R(a.rect) }); delete q.gated; return q; }), st = areas.find((a) => a.kind === 'stand'); if (!st) return null;
      const s = st.rect, poly = [[s[0], s[1]], [s[2], s[1]], [s[2], s[3]], [s[0], s[3]]].map((q) => f.world(q[0], q[1])).map((q) => [r2(q[0]), r2(q[1])]), w = s[2] - s[0], d = s[3] - s[1];
      return { fp: { polygon: poly, area: w * d, w, d, ext: { u0: s[0], u1: s[2], v0: s[1], v1: s[3] }, irregular: false }, farm: { farm: kind, plan: p.plan, back: p.back, room: [r2(lo), r2(hi), r2(deep)], areas, gates: p.gates.map((g) => ({ u: r2(lo + g.u), v: g.v, w: g.w, along: g.along, foot: !!g.foot })) } };
    }
  };
  const of = (pl, k) => pl.areas.filter((a) => a.kind === k), one = (pl, k) => of(pl, k)[0] || null;
  P.of1 = one; P.all = of;

  // ---- the buildings round the barnyard ------------------------------------------------------------------------------
  P.sheds = (pl, T) => {
    const { add, rect, rng, jp, west, barn, f, any } = T, tin = any(['#8f9498', '#8a8f93', '#7a4a38', '#3f5a48', '#9a9f9c']), wood = barn ? barn.wallColor : any(['#8a2f26', '#7a2a22', '#8a8378', '#6f6a60']), steel = { wallMaterial: 'corrugated-metal', wallColor: any(['#a9afb3', '#9aa0a4', '#b4aa98', '#7a8a8e']), trimColor: '#e8e6de' };
    // one building, its doors in the wall that faces the yard
    const put = (a, id, name, o, front, rest) => {
      const poly = rect(a.rect[0], a.rect[2], a.rect[1], a.rect[3]), c = f.world(0, 0), e = f.world(a.face[0], a.face[1]), n = [e[0] - c[0], e[1] - c[1]];
      const facades = poly.map((p, i) => { const q = poly[(i + 1) % poly.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, dot = ((q[1] - p[1]) / len) * n[0] - ((q[0] - p[0]) / len) * n[1]; return Object.assign({ windows: 0, spacing: 4, door: null }, dot > 0.9 ? front(len) : rest ? rest(len, dot) : {}); });
      return add(id, name, poly, Object.assign({ floors: 1, look: 'block', windowStyle: 'small-punched', roofColor: tin, roofMaterial: 'standing-seam-metal', trimColor: '#e8e6de', features: [], facades }, o));
    };
    const door = (x, w, h, kind = 'garage') => ({ kind: 'door', door: kind, x, z: h / 2, w, h }), win = (x, w = 0.9, h = 0.9) => ({ kind: 'window', x, z: 1.6, w, h }), old = west ? { wallMaterial: 'board-and-batten', wallColor: wood, trimColor: '#4a3a2c' } : jp ? steel : rng() < 0.45 ? { wallMaterial: 'board-and-batten', wallColor: wood } : steel;
    of(pl, 'shed').forEach((a, i) => put(a, 'shed' + (i ? '-' + i : ''), 'Machine shed', Object.assign({ floorHeight: 4.7, roof: 'gable' }, old), (len) => { const n = Math.max(1, Math.floor(len / 5.8)); return { openings: Array.from({ length: n }, (_, k) => door((len * (k + 0.5)) / n, Math.min(4.4, len / n - 1), 3.7)) }; }));
    of(pl, 'workshop').forEach((a) => put(a, 'workshop', 'Workshop', Object.assign({ floorHeight: 3.6, roof: 'gable' }, old), (len) => ({ openings: [door(len * 0.34, 3, 2.7), door(len * 0.78, 1, 2.1, 'metal')] }), (len, dot) => (dot < -0.9 ? {} : { windows: 2, spacing: 3 })));
    of(pl, 'coldstore').forEach((a) => put(a, 'coldstore', 'Cold store', { floorHeight: 3.8, roof: 'gable', wallMaterial: 'metal-panel', wallColor: '#e4e6e4', roofColor: '#c8ccce' }, (len) => ({ openings: [door(len * 0.4, 2.8, 2.9), door(len * 0.84, 1, 2.1, 'metal')] })));
    of(pl, 'milkhouse').forEach((a) => put(a, 'milkhouse', 'Milk house', { floorHeight: 2.8, roof: 'gable', wallMaterial: 'painted-brick', wallColor: '#ece9df' }, (len) => ({ openings: [door(len * 0.3, 1.1, 2.1, 'metal'), win(len * 0.68, 1.2, 1)] }), (len, dot) => (dot < -0.9 ? {} : { openings: [win(len / 2)] })));
    of(pl, 'potting').forEach((a) => put(a, 'potting', 'Potting shed', { floorHeight: 3, roof: 'gable', wallMaterial: 'board-and-batten', wallColor: any(['#5f7a6a', '#8a8378', '#d8d2c0', '#6a7f92']) }, (len) => { const n = Math.floor((len - 3.6) / 1.7); return { openings: [door(1.9, 2.4, 2.4), ...Array.from({ length: n }, (_, k) => win(4 + ((len - 4.6) * (k + 0.5)) / Math.max(1, n), 1.3, 1.2))] }; }, (len) => ({ windows: Math.floor(len / 2.4), spacing: 2.2 })));
    // (a Japanese farm's kura: thick plaster walls, a small heavy door)
    of(pl, 'storehouse').forEach((a) => put(a, 'storehouse', jp ? 'Kura' : 'Storehouse', { floors: jp ? 2 : 1, floorHeight: jp ? 2.5 : 3, roof: 'gable', wallMaterial: 'stucco', wallColor: '#ece8de', roofMaterial: T.tile ? 'kawara' : 'standing-seam-metal', roofColor: T.tile ? '#4a4e52' : tin, trimColor: '#4a4238' }, (len) => ({ openings: [door(len / 2, 1.3, 2, 'metal')] })));
  };

  // ---- the fields -------------------------------------------------------------------------------------------------------
  const CROP = { seedlings: 'cleared' };
  P.blocks = (pl) => {
    const jp = T0(pl).jp, out = [], add = (r, crop, more) => out.push(Object.assign({ u0: r[0], u1: r[2], v0: r[1], v1: r[3], crop }, more));
    for (const a of pl.areas) {
      const r = a.rect;
      if (a.kind === 'field') add(r, CROP[a.crop] || a.crop); else if (a.kind === 'homeorchard') add(r, jp ? 'persimmons' : 'apples', { home: true });
      else if (a.kind === 'beds' || a.kind === 'display') add(r, 'shrubs'); else if (a.kind === 'hoops') { const n = Math.max(1, Math.round((r[3] - r[1]) / 32)); for (let i = 0; i < n; i++) add([r[0], r[1] + ((r[3] - r[1]) * i) / n, r[2], r[1] + ((r[3] - r[1]) * (i + 1)) / n], 'greenhouses'); }
    }
    return out;
  };
  const T0 = (pl) => Q.FARMS[pl.farm];
  P.holes = (pl) => pl.areas.filter((a) => ['pond', 'bees', 'shelter'].includes(a.kind)).map((a) => a.rect);

  // a rectangle less another: up to four of them
  const less = (l, h) => l.flatMap((r) => (h[0] >= r[2] - 0.02 || h[2] <= r[0] + 0.02 || h[1] >= r[3] - 0.02 || h[3] <= r[1] + 0.02 ? [r] : [[r[0], r[1], r[2], h[1]], [r[0], h[3], r[2], r[3]], [r[0], Math.max(r[1], h[1]), h[0], Math.min(r[3], h[3])], [h[2], Math.max(r[1], h[1]), r[2], Math.min(r[3], h[3])]].filter((q) => q[2] - q[0] > 0.05 && q[3] - q[1] > 0.05)));

  P.fill = (pl, C) => {
    const { b, out, rng, prop, crop, fields, any, seedlings } = C, T = T0(pl), B = MB.buildings, jp = !!T.jp, west = !!T.west, biome = (b.resolved && b.resolved.biome) || '', oki = /^oki-/.test(biome), w = (r) => r[2] - r[0], d = (r) => r[3] - r[1], cu = (r) => (r[0] + r[2]) / 2, cv = (r) => (r[1] + r[3]) / 2, roll = (n) => Math.floor(rng() * n);
    const put = (t, u, v, along, len, wd, h, color, look, more) => { prop(t, u, v, along, len, wd, h, color); return Object.assign(out.props[out.props.length - 1], { look }, more); };
    // something along an area's back, its open side the way the area faces (openY: which side of the piece is open)
    const facing = (t, r, face, h, color, look, openY, more) => { const al = Math.abs(face[0]) > 0.5, len = al ? d(r) : w(r), dp = al ? w(r) : d(r), out1 = al ? face[0] : -face[1]; return put(t, cu(r), cv(r), al, len, dp, h, color, look, Object.assign(out1 * openY < 0 ? { flip: true } : {}, more)); };
    const ground = (r, k) => { if (w(r) > 0.2 && d(r) > 0.2) fields.push({ u0: r[0], u1: r[2], v0: r[1], v1: r[3], k }); };
    const trees = (B.biome(biome).treeSpecies || []).filter((s) => !/palm|crape|callery/.test(s.v)), species = () => (west ? any(['narrowleaf-cottonwood', 'willow', 'quaking-aspen']) : jp && !oki ? any(['konara-oak', 'japanese-red-pine', 'konara-oak']) : trees.length ? B.pick(rng, trees) : 'maple');
    const lane = one(pl, 'lane').rect, court = one(pl, 'court'), house = one(pl, 'house').rect, stand = one(pl, 'stand').rect;
    out.gate = { u0: lane[0], u1: lane[2] }; out.court = null; out.gravel = true; out.farm = true; out.farmPlan = pl.farm; out.pens = []; out.season = C.season;
    // ---- what is driven on and walked on
    for (const a of pl.areas) if (['lane', 'apron', 'parking', 'wagonstop', 'drive', 'path', 'path in', 'picnic', 'bays', 'fuel'].includes(a.kind)) ground(a.kind === 'lane' ? [a.rect[0], 0.3, a.rect[2], a.rect[3]] : a.rect, a.kind === 'picnic' ? 'mulch' : ['lane', 'apron', 'parking', 'drive'].includes(a.kind) ? 'court' : 'gravel'); else if (a.kind === 'track') ground(a.rect, 'track');
    if (one(pl, 'apron')) { const a = one(pl, 'apron').rect; ground([a[2], a[1], stand[2], stand[1] - 0.1], 'court'); } // (a way along the front of the shed by the road)
    if (court) { let l = less([court.rect], lane); for (const t of of(pl, 'tree')) l = less(l, t.rect); l.forEach((r) => ground(r, 'court')); }
    // (worn darker where they turn in at each door, and in and out by the lane)
    if (court) for (const a of pl.areas) if (a.on && a.face && ['barn', 'shed', 'workshop', 'coldstore', 'hayshed', 'bins', 'silo', 'potting'].includes(a.kind)) { const r = a.rect, c = court.rect, k = a.kind === 'shed' ? 5 : 4, i = a.kind === 'barn' ? 0.28 : 0.06, q = a.face[0] ? [a.face[0] > 0 ? r[2] : r[0] - k, r[1] + d(r) * i, a.face[0] > 0 ? r[2] + k : r[0], r[3] - d(r) * i] : [r[0] + w(r) * i, a.face[1] > 0 ? r[3] : r[1] - k, r[2] - w(r) * i, a.face[1] > 0 ? r[3] + k : r[1]]; let l = less([[Math.max(c[0], q[0]), Math.max(c[1], q[1]), Math.min(c[2], q[2]), Math.min(c[3], q[3])]], lane); for (const o of pl.areas) if (o.on && o !== a) l = less(l, o.rect); l.forEach((z) => ground(z, 'worn')); }
    if (court) ruts(court.rect);
    out.paved = pl.areas.filter((a) => ['lane', 'court', 'apron', 'parking'].includes(a.kind)).map((a) => ({ u0: a.rect[0], u1: a.rect[2], v0: Math.max(0.3, a.rect[1]), v1: a.rect[3] }));
    function ruts(c) {
      const inn = lane[0] > c[0] + 1 && lane[2] < c[2] - 1, near = Math.abs(lane[2] - c[0]) < 1.5 ? c[0] : Math.abs(lane[0] - c[2]) < 1.5 ? c[2] : null, on = pl.areas.filter((a) => a.on && a.rect[0] >= c[0] - 0.1 && a.rect[2] <= c[2] + 0.1), v = (() => { const bn = on.find((a) => a.kind === 'barn') || on[0]; return bn && bn.face && bn.face[0] ? cv(bn.rect) : cv(c); })(), back = on.filter((a) => a.face && a.face[1] < 0 && ['shed', 'hayshed', 'workshop', 'coldstore', 'potting'].includes(a.kind))[0];
      const bar = (q) => { let l = less([q], lane); for (const o of on) l = less(l, [o.rect[0] - 0.4, o.rect[1] - 0.4, o.rect[2] + 0.4, o.rect[3] + 0.4]); l.forEach((z) => { if (Math.max(w(z), d(z)) > 2) ground(z, 'rut'); }); };
      for (const s of [-0.85, 0.85]) { if (inn || near != null) bar([c[0] + 0.3, v + s - 0.28, c[2] - 0.3, v + s + 0.28]); if (back) { const u = cu(back.rect); bar([u + s - 0.28, Math.min(v + 1.2, back.rect[1]), u + s + 0.28, back.rect[1]]); } }
    }
    // ---- the shop: its sign, the cars, what is for sale by its door
    for (const a of of(pl, 'farm sign')) put('farmsign', cu(a.rect), cv(a.rect), false, 2.2, 0.15, 2.2, any(['#7a2a22', '#2f4a3a', '#ece8dc']));
    for (const a of of(pl, 'parking')) { const r = a.rect, n = Math.floor(w(r) / 2.8), S = Q.STALL[1]; for (const v of [r[1] + S / 2, r[3] - S / 2]) for (let i = 0; i < n; i++) { if (rng() > 0.5) continue; const truck = rng() < 0.3; if (jp) put('car', r[0] + 2.8 * (i + 0.5), v, true, 3.6, 1.6, 1.65, any(['#ecebe6', '#d8d8d4', '#9aa0a4', '#2f4566'])); else put('car', r[0] + 2.8 * (i + 0.5), v + (rng() - 0.5) * 0.4, true, truck ? 5.3 : 4.6, 1.9, truck ? 1.8 : 1.55, any(['#d8d8d4', '#2a2c30', '#8e9296', '#6b1f1f', '#2f4566', '#b8b2a4', '#3f4a3e'])); } }
    for (const a of of(pl, 'picnic')) { const r = a.rect, nu = Math.max(1, Math.floor(w(r) / 3.4)), nv = Math.max(1, Math.floor(d(r) / 3)), k = any(['#8a6a46', '#9a7a52', '#7a5f48']); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) put('picnic', r[0] + (w(r) * (i + 0.5)) / nu, r[1] + (d(r) * (j + 0.5)) / nv, false, 1.8, 1.5, 0.77, k); }
    for (const a of of(pl, 'wagonstop')) { const r = a.rect; put('wagon', cu(r) + 0.5, cv(r) + 0.6, false, 5.2, 2.2, 1.2, '#7a5a3a', 0); for (let i = 0; i < 4; i++) put('strawbale', r[0] + 1.6 + i * 1.5, r[1] + 0.6, false, 1, 0.5, 0.42, '#d6bd73'); }
    if (one(pl, 'parking')) { const by = (t, n, len, wd, h, k) => { for (let i = 0; i < n; i++) { const u = cu(stand) + (i % 2 ? -1 : 1) * (1.7 + Math.floor(i / 2) * (len + 0.3) + len / 2); if (u - len / 2 > stand[0] - 0.2 && u + len / 2 < stand[2] + 0.2) put(t, u, stand[1] - 0.4 - wd / 2, false, len, wd, h, k); } };
      if (pl.farm === 'orchard' || pl.farm === 'persimmons') by('bin', 4 + roll(3), 1.2, 1, 0.72, pl.farm === 'orchard' ? '#b8302a' : '#d9772a'); else if (pl.farm === 'berries') by('bin', 3 + roll(2), 1, 0.8, 0.6, '#3a4a8a'); else if (pl.farm === 'pumpkins') { by('strawbale', 6, 1, 0.5, 0.42, '#d6bd73'); for (let i = 0; i < 20; i++) { const z = 0.28 + rng() * 0.28; put('pumpkin', stand[0] + rng() * w(stand), stand[1] - 1.1 - rng() * 1.1, false, z, z, z * 0.75, any(['#e07a1f', '#e8862a', '#d96d14', '#efe6d0'])); } } else if (pl.farm === 'nursery') by('pots', 4, 2.6, 1.2, 0.8, any(['#c8526c', '#8f9fd8'])); else if (pl.farm === 'treefarm') for (let i = 0; i < 9; i++) { const u = stand[0] + 0.7 + ((w(stand) - 1.4) * i) / 8; if (Math.abs(u - cu(stand)) > 1.6) put('plants', u, stand[1] - 0.8, true, 0.7, 0.7, 1.4 + rng() * 0.5, '#35603d', 0, { shape: 'potcone', pitch: 0.7 }); } }
    // ---- the house and its yard
    const Y = one(pl, 'house yard').rect, dr = one(pl, 'drive');
    if (dr) { const r = dr.rect; put('car', r[0] + 3.2, cv(r), false, jp ? 3.6 : 4.8, jp ? 1.48 : 1.9, jp ? 1.75 : 1.85, any(jp ? ['#ecebe6', '#d8d8d4', '#9aa0a4'] : ['#6b1f1f', '#2f4566', '#d8d8d4', '#3f4a3e', '#8e9296']), 0, { face: 1 }); }
    const busy = pl.areas.filter((a) => a.in === 'house yard' && a.kind !== 'house').map((a) => a.rect), clear = (u, v, m) => u > Y[0] + m && u < Y[2] - m && v > Y[1] + m && v < Y[3] - m && ![...busy, [house[0] - 1.4, house[1] - 1, house[2] + 1.4, house[3] + 1.4]].some((r) => u > r[0] - m && u < r[2] + m && v > r[1] - m && v < r[3] + m), stood = [];
    const spot = (m, near, far) => { let best = null; for (let i = 0; i < 70; i++) { const u = Y[0] + rng() * w(Y), v = Y[1] + rng() * d(Y); if (!clear(u, v, m) || stood.some((q) => Math.hypot(q[0] - u, q[1] - v) < q[2] + m)) continue; const s = Math.abs(Math.hypot(Math.max(house[0] - u, 0, u - house[2]), Math.max(house[1] - v, 0, v - house[3])) - near) + (far ? 0 : rng() * 2); if (!best || s < best[2]) best = [u, v, s]; } if (best) stood.push([best[0], best[1], m]); return best; };
    { const u = house[0] - 0.75; if (u > Y[0] + 0.6) { put('firewood', u, cv(house) + (rng() - 0.5), true, 2.6 + rng(), 0.6, 1.35, '#8a6a46', [0, 1, 3][roll(3)]); stood.push([u, cv(house), 1.6]); } }
    if (rng() < 0.75) { const q = spot(1.3, 4.5); if (q) put('farmwell', q[0], q[1], true, 1.8, 1.8, 2.3, '#8d867a', roll(4)); }
    for (let i = 0; i < (jp ? 3 : 4); i++) { const q = spot(3, 5.5 + i * 2.5); if (q) crop(q[0], q[1], jp && i < 2 ? (oki ? species() : 'persimmon') : west && i ? 'blue-spruce' : species(), jp ? 0.85 + rng() * 0.25 : 1.05 + rng() * 0.35); }
    for (const a of of(pl, 'firepit')) put('campfire', cu(a.rect), cv(a.rect), true, 4.4, 4.4, 0.6, '#8a6a46', 0);
    for (const a of of(pl, 'green')) { const r = a.rect, in1 = pl.areas.filter((q) => ['cabin', 'firepit'].includes(q.kind)).map((q) => q.rect); for (let i = 0, n = 0; i < 40 && n < 4; i++) { const u = r[0] + 3 + rng() * (w(r) - 6), v = r[1] + 3 + rng() * (d(r) - 6); if (in1.some((q) => u > q[0] - 4 && u < q[2] + 4 && v > q[1] - 4 && v < q[3] + 4)) continue; crop(u, v, species(), 0.9 + rng() * 0.4); in1.push([u - 3, v - 3, u + 3, v + 3]); n++; } }
    // ---- by the house: the garden in rows, cut flowers, hens, the woodpile
    const VEG = [['vegleaf', '#5f8f45', 0.24, 0.3, 0.55], ['vegleaf', '#7fa04a', 0.17, 0.2, 0.4], ['vegstake', '#4a7a35', 0.3, 1.35, 0.6], ['potgrass', '#5f8a4a', 0.16, 0.42, 0.3], ['vegleaf', '#7a4a5a', 0.2, 0.24, 0.42], ['potround', '#4a7434', 0.27, 0.5, 0.6]], BLOOM = ['#c8526c', '#e0a030', '#8f7fd0', '#e8e2d0', '#d9622a', '#e07aa0'];
    const row = (u, v0, v1, s, more) => { if (v1 - v0 > 0.8) put('plants', u, (v0 + v1) / 2, true, v1 - v0, s[2] * 2, s[3], s[1], 0, Object.assign({ shape: s[0], pitch: s[4] }, more)); };
    for (const a of of(pl, 'garden')) { const r = [a.rect[0] + 1, a.rect[1] + 1, a.rect[2] - 1, a.rect[3] - 1], n = Math.max(2, Math.floor(w(r) / 1.15)), m = (r[1] + r[3]) / 2; for (let i = 0; i < n; i++) { const u = r[0] + (w(r) * (i + 0.5)) / n; for (const [p, q] of [[r[1], m - 0.45], [m + 0.45, r[3]]]) { ground([u - 0.38, p, u + 0.38, q], 'dirt'); row(u, p + 0.1, q - 0.1, any(VEG)); } } if (rng() < 0.6) put('scarecrow', cu(r), m, false, 1.7, 0.4, 1.9, '#8a6a46', jp ? 4 + roll(2) : roll(4)); }
    for (const a of of(pl, 'herbs')) { const r = [a.rect[0] + 0.6, a.rect[1] + 0.6, a.rect[2] - 0.6, a.rect[3] - 0.6], n = Math.max(2, Math.floor(w(r) / 0.95)); for (let i = 0; i < n; i++) { const u = r[0] + (w(r) * (i + 0.5)) / n; ground([u - 0.34, r[1], u + 0.34, r[3]], 'mulch'); row(u, r[1] + 0.1, r[3] - 0.1, ['potround', '#4a7038', 0.24, 0.5, 0.42], { bloom: 'potstars', bk: BLOOM[i % BLOOM.length] }); } }
    for (const a of of(pl, 'hens')) { const r = a.rect, y = pl.areas.find((q) => q.kind === 'henhouse' && q.rect[0] >= r[0] - 0.1 && q.rect[2] <= r[2] + 0.1); ground([r[0] + 0.3, r[3] - 5, r[2] - 0.3, r[3] - 0.3], 'straw'); if (y) facing('henhouse', y.rect, [0, -1], 2.1, any(['#8a2f26', '#d8d2c0', '#5f7a6a', '#8a7a62', '#6a7f92']), roll(4), 1, { bare: true, len: 2.2, w: 2.1 }); if (w(r) > 9) crop(r[2] - 3, r[1] + 3, jp ? 'persimmon' : 'apple', 0.7); }
    for (const a of of(pl, 'woodpile')) { const r = a.rect, al = d(r) > w(r), L = Math.min(al ? d(r) : w(r), 7) - 0.8, n = Math.max(1, Math.min(2, Math.floor((al ? w(r) : d(r)) / 1.9))); for (let i = 0; i < n; i++) put('firewood', al ? r[0] + (w(r) * (i + 0.5)) / n : cu(r), al ? cv(r) : r[1] + (d(r) * (i + 0.5)) / n, al, L, 0.62, 1.4, '#8a6a46', [1, 0, 3][(i + roll(2)) % 3]); }
    for (const a of of(pl, 'bees')) { const r = a.rect, n = Math.max(3, Math.round(w(r) / 1.05)); put('beehives', cu(r), cv(r), false, n * 0.95, 0.6, 1.2, '#e8e6dc', jp ? 4 : roll(4)); }
    // ---- round the barnyard
    const steel = '#b4b9bc', GEAR = ['#9a2f24', '#3a5f3a', '#2f4f7a', '#c08a2a', '#8a5a3a'];
    for (const a of of(pl, 'bins')) { const r = a.rect, n = Math.max(1, Math.floor(w(r) / 6.8)), h = 6 + rng() * 1.6, look = roll(4); for (let i = 0; i < n; i++) put('grainbin', r[0] + (w(r) * (i + 0.5)) / n, cv(r), false, 6.2, 6.2, h, steel, look, a.face && a.face[1] > 0 ? { flip: true } : {}); }
    for (const a of of(pl, 'hayshed')) facing('poleshed', a.rect, a.face, 4.6, barnK(b), roll(4), 1, { fill: 'hay' });
    for (const a of of(pl, 'shelter')) facing('poleshed', a.rect, a.face, 2.9, barnK(b), roll(4), 1, {});
    for (const a of of(pl, 'compost')) facing('compost', a.rect, a.face || [0, -1], 1.25, '#7a6248', [0, 1, 2, 2][roll(4)], -1);
    for (const a of of(pl, 'bays')) facing('compost', a.rect, a.face || [0, 1], 1.35, '#9c9a94', 2, -1);
    for (const a of of(pl, 'fuel')) facing('fueltank', [cu(a.rect) - 1.2, cv(a.rect) - 0.8, cu(a.rect) + 1.2, cv(a.rect) + 0.8], [0, 1], 2.3, any(['#e8e6de', '#9a2f24', '#3a5f3a']), 0, 1);
    for (const a of of(pl, 'baler')) facing('treebaler', [cu(a.rect) - 2, cv(a.rect) - 1, cu(a.rect) + 2, cv(a.rect) + 1], a.face || [0, 1], 1.8, any(['#c08a2a', '#9a2f24', '#3a5f3a']), 0, 1);
    for (const a of of(pl, 'stack')) { const r = a.rect; if (!a.rows || d(r) < 9) { const l = a.face || [0, -1], al = Math.abs(l[0]) > 0.5; facing('balestack', r, l, 2.4, '#c9b273', roll(4), 1); void al; } else { const n = Math.max(1, Math.floor(d(r) / 3.6)), k = rng() < 0.3 ? '#e8e6de' : '#c9b273'; for (let j = 0; j < n; j++) for (let u = r[0] + 1.2; u < r[2] - 0.8; u += 1.72) if (rng() < 0.93) put('bale', u, r[1] + (d(r) * (j + 0.5)) / n, true, 1.2, 1.5, 1.5, k); } } // (round bales in rows, by the hay barn)
    for (const a of of(pl, 'implements')) { const r = a.rect, wag = !jp && rng() < 0.7; let u = r[0] + 0.4, i = roll(4); if (wag && w(r) > 12) { put('wagon', u + 4.4, cv(r), false, 5.2, 2.2, 1.2, '#7a5a3a', 1 + roll(3)); u += 8; } for (; u + 4.2 < r[2]; u += 4.7) put('implement', u + 2.4, cv(r), true, 2.8, 2.6, 1.3, any(GEAR), i++ % 4, { flip: rng() < 0.5 }); }
    for (const a of of(pl, 'tree')) { const r = a.rect; crop(cu(r), cv(r), species(), 1.3 + rng() * 0.3); }
    if (T.farm !== 'nursery' && !jp && court && (west || /farmland|midwest|prairie/.test(biome) ? rng() < 0.8 : rng() < 0.45)) { // (a windpump over the animals' water, by the yard's edge)
      const pen = of(pl, 'corral').concat(of(pl, 'paddock'), of(pl, 'pasture')).find((a) => w(a.rect) > 14 && d(a.rect) > 14); if (pen) { const r = pen.rect, h = 9 + rng() * 2.5; put('windpump', r[0] + (rng() < 0.5 ? 4.5 : w(r) - 4.5), r[1] + 3.4, false, 5.6, 2.6, h, any(['#8f959a', '#8f959a', '#8a7a62']), roll(4)); pen.pump = true; } }
    // ---- the animals' ground: worn earth in a corral, sand in the ring, grass and a few trees in a pasture
    const inside = (r) => pl.areas.filter((a) => a.in && a.rect[0] < r[2] && a.rect[2] > r[0] && a.rect[1] < r[3] && a.rect[3] > r[1]).map((a) => a.rect);
    for (const a of pl.areas) if (['corral', 'arena', 'paddock', 'pasture', 'goats'].includes(a.kind)) {
      const r = a.rect, g = pl.gates.filter((q) => !q.foot && q.u > r[0] - 1 && q.u < r[2] + 1 && q.v > r[1] - 1 && q.v < r[3] + 1)[0];
      if (a.kind === 'corral') ground([r[0] + 0.3, r[1] + 0.3, r[2] - 0.3, r[3] - 0.3], 'yard'); if (a.kind === 'arena') { ground([r[0] + 0.3, r[1] + 0.3, r[2] - 0.3, r[3] - 0.3], 'sand'); continue; }
      if (g && a.kind !== 'corral') { const u = g.along === 'u', L = Math.min(9, (u ? d(r) : w(r)) * 0.45), q = u ? [g.u - 1.6, g.v < cv(r) ? r[1] - 0.4 : r[3] - L, g.u + 1.6, g.v < cv(r) ? r[1] + L : r[3] + 0.4] : [g.u < cu(r) ? r[0] - 0.4 : r[2] - L, g.v - 1.6, g.u < cu(r) ? r[0] + L : r[2] + 0.4, g.v + 1.6]; if (L > 5.2) ground(q, 'track'); } // (a wheel track in from the gate)
      const held = inside(r).map((q) => [q[0] - 2, q[1] - 2, q[2] + 2, q[3] + 2]); if (g) held.push([g.u - 4.5, g.v - 6, g.u + 4.5, g.v + 6]); if (a.pump) held.push([r[0], r[1], r[2], r[1] + 6]);
      const free = (m, edge) => { for (let i = 0; i < 40; i++) { const u = edge ? (rng() < 0.5 ? r[0] + m : r[2] - m) : r[0] + m + rng() * Math.max(0, w(r) - 2 * m), v = r[1] + m + rng() * Math.max(0, d(r) - 2 * m); if (u < r[0] + m - 0.01 || u > r[2] - m + 0.01 || v > r[3] - m + 0.01 || held.some((q) => u > q[0] - m * 0.5 && u < q[2] + m * 0.5 && v > q[1] - m * 0.5 && v < q[3] + m * 0.5)) continue; held.push([u - m, v - m, u + m, v + m]); return [u, v]; } return null; };
      if (!a.pump) { const q = free(1.6, true); if (q) put('stocktank', q[0], q[1], true, 2.4, 1.2, 0.62, '#a7acae', roll(3)); }
      { const q = free(2.6); if (q && !(a.kind === 'pasture' && rng() < 0.4)) put('hayfeeder', q[0], q[1], rng() < 0.5, 2.4, 2.4, 1.15, '#7a6248', a.kind === 'goats' ? 1 : roll(2)); }
      if (a.kind === 'goats') { const q = free(2); if (q) put('strawbale', q[0], q[1], false, 1, 0.5, 0.42, '#d6bd73'); }
      const area = w(r) * d(r); if (west && a.kind === 'pasture') for (let i = 0; i < area / 55; i++) { const q = [r[0] + 1.5 + rng() * (w(r) - 3), r[1] + 1.5 + rng() * (d(r) - 3)]; if (!held.some((h) => q[0] > h[0] && q[0] < h[2] && q[1] > h[1] && q[1] < h[3])) crop(q[0], q[1], 'sagebrush', 0.7 + rng() * 0.6); }
      if (a.kind !== 'corral') for (let i = 0; i < Math.min(4, Math.round(area / 900)); i++) { const q = free(4.2); if (q) crop(q[0], q[1], species(), 0.95 + rng() * 0.4); }
    }
    const level = (r) => { const Tn = MB.terrain; if (!(Tn && Tn.exists && Tn.exists())) return true; const h = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, j]) => { const q = out.world(i ? r[2] : r[0], j ? r[3] : r[1]); return Tn.heightAt(q[0], q[1]); }); return Math.max(...h) - Math.min(...h) < 0.7; };
    for (const a of of(pl, 'pond')) if (level(a.rect)) put('farmpond', cu(a.rect), cv(a.rect), false, w(a.rect), d(a.rect), 0.2, '#4f6a66', roll(4)); else crop(cu(a.rect), cv(a.rect), species(), 1.2); // (no pond on a slope)
    // ---- a scarecrow in what the birds like; the windbreak along the back
    const low = pl.areas.filter((a) => a.kind === 'field' && ['pumpkins', 'strawberries', 'vegetables', 'rice', 'seedlings', 'beans'].includes(a.crop) && w(a.rect) > 14); if (low.length && rng() < 0.7) { const r = any(low).rect; put('scarecrow', cu(r) + 0.05, cv(r) + (rng() - 0.5) * d(r) * 0.4, false, 1.7, 0.4, 1.9, '#8a6a46', jp ? 4 + roll(2) : roll(4)); }
    for (const a of of(pl, 'windbreak')) { const r = a.rect, kinds = [species(), species()]; for (let u = r[0] + 2.5 + rng() * 2; u < r[2] - 1.5; u += (west ? 7 : 5.2) + rng() * 2.6) if (!west || rng() < 0.75) crop(u, cv(r) + (rng() - 0.5) * 1.4, any(kinds), 0.95 + rng() * 0.4); }
    fences(pl, out, put, { jp, oki, west });
  };
  // (the wheel ruts across a barnyard: in from the lane to its far side, and round to what stands along the back)
  const barnK = (b) => { const s = ((b.resolved && b.resolved.sections) || []).find((q) => q.id === 'barn' || q.id === 'shed'); return s && !/metal/.test(s.wallMaterial || '') ? s.wallColor : '#8a7a66'; };

  // ---- the fences ---------------------------------------------------------------------------------------------------------
  // Each kind of ground its own, a line two of them share put up once, a gap and a gate wherever a way runs in.
  const FENCE = { 'picket fence': { style: 'picket', height: 1, look: 1, color: '#f1efe8' }, 'pole fence': { style: 'buck-and-rail', height: 1.3, look: 2, color: '#8f7a60' }, 'board fence': { style: 'ranch', height: 1.3, look: 3, color: '#eeeeea' }, 'wire fence': { style: 'farm-wire', height: 1.25, look: 0, color: '#a9afb3' } }, RANK = ['corral', 'arena', 'goats', 'paddock', 'garden', 'hens', 'pasture'];
  const fences = (pl, out, put, { jp, oki, west }) => {
    const lines = [], pens = pl.areas.filter((a) => RANK.includes(a.kind)).sort((a, b) => RANK.indexOf(a.kind) - RANK.indexOf(b.kind)).map((a) => ({ a, r: a.rect.slice() }));
    const run = (k, c, lo, hi, S, gates) => { // (k 0: a line along v at u = c; 1: along u at v = c)
      let l = [[lo, hi]]; const cut = (p, q) => { l = l.flatMap(([a, b]) => (q <= a || p >= b ? [[a, b]] : [[a, p], [q, b]])).filter(([a, b]) => b - a > 0.3); };
      for (const o of lines) if (o.k === k && Math.abs(o.c - c) < 0.06) cut(o.lo - 0.01, o.hi + 0.01); for (const g of gates) if ((g.along === 'u') === (k === 1) && Math.abs((k ? g.v : g.u) - c) < 1) { const m = k ? g.u : g.v; if (m > lo && m < hi) cut(m - g.w / 2, m + g.w / 2); }
      for (const [a, b] of l) { lines.push({ k, c, lo: a, hi: b }); out.pens.push({ style: S.style, height: S.height, points: k ? [out.world(a, c), out.world(b, c)] : [out.world(c, a), out.world(c, b)] }); }
    };
    pens.forEach((p, i) => { // (its line moved to a neighbor's where the two run side by side)
      for (const q of pens.slice(0, i)) for (const [s, t, j] of [[0, 2, 1], [2, 0, 1], [1, 3, 0], [3, 1, 0]]) if (Math.abs(p.r[s] - q.r[t]) < 1.1 && Math.min(p.r[j + 2], q.r[j + 2]) - Math.max(p.r[j], q.r[j]) > 1) p.r[s] = q.r[t];
      const S0 = FENCE[Q.AREAS[p.a.kind].fence], S = (west || jp) && S0.style === 'ranch' ? FENCE[west ? 'pole fence' : 'wire fence'] : jp && S0.style === 'picket' ? { style: 'bamboo-fence', height: 1, look: 1, color: '#bba560' } : S0, r = p.r, a = p.a.rect, mine = pl.gates.filter((g) => [[g.u - a[0], 'v'], [g.u - a[2], 'v'], [g.v - a[1], 'u'], [g.v - a[3], 'u']].some(([e, al]) => g.along === al && Math.abs(e) < 0.05) && g.u > a[0] - 0.1 && g.u < a[2] + 0.1 && g.v > a[1] - 0.1 && g.v < a[3] + 0.1);
      run(1, r[1], r[0], r[2], S, mine); run(1, r[3], r[0], r[2], S, mine); run(0, r[0], r[1], r[3], S, mine); run(0, r[2], r[1], r[3], S, mine);
      for (const g of mine) { if (g.done) continue; g.done = 1; const k = g.along === 'u', c = k ? (Math.abs(g.v - a[1]) < 0.05 ? r[1] : r[3]) : Math.abs(g.u - a[0]) < 0.05 ? r[0] : r[2]; put('farmgate', k ? g.u : c, k ? c : g.v, !k, g.w, 0.2, S.height + (S.look === 1 ? 0 : 0.05), S.color, S.look); }
    });
    for (const g of pl.gates) delete g.done;
    // (a Japanese farmhouse's yard inside its hedge, or a wall of coral stone: open at the path in, the drive and the back)
    const Y = pl.areas.find((a) => a.kind === 'house yard'); if (!Y || !Y.hedge) return; const r = Y.rect, S = oki ? { style: 'coral-wall', height: 1.5 } : { style: 'hedge-ikegaki', height: 1.6 }, way = (k) => pl.areas.find((a) => a.kind === k), pi = way('path in'), dr = way('drive'), gaps = [];
    if (pi) gaps.push({ along: 'u', u: (pi.rect[0] + pi.rect[2]) / 2, v: r[1], w: 2.2 }); if (dr) gaps.push({ along: 'v', v: (dr.rect[1] + dr.rect[3]) / 2, u: Math.abs(dr.rect[0] - r[0]) < Math.abs(dr.rect[2] - r[2]) ? r[0] : r[2], w: 4.4 });
    run(1, r[1] + 0.3, r[0] + 0.4, r[2] - 0.4, S, gaps); run(0, r[0] + 0.4, r[1] + 0.3, r[3] - 0.4, S, gaps.map((g) => (g.along === 'v' && g.u === r[0] ? Object.assign({}, g, { u: r[0] + 0.4 }) : g))); run(0, r[2] - 0.4, r[1] + 0.3, r[3] - 0.4, S, gaps.map((g) => (g.along === 'v' && g.u === r[2] ? Object.assign({}, g, { u: r[2] - 0.4 }) : g)));
  };
})();
