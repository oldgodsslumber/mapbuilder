// The builder's steps 6 to 8 (VENUE_ENGINE_PLAN.md): a carved place (js/venue-carve.js) styled,
// furnished and decorated. Out comes the plan js/interiors.js's I.plan makes, so Walk Around, saving,
// the export and the designer take it as they take any room.
//
// V.build(def, space, opt): carve and furnish, tried again till nothing is wrong: {.., lacks: []}
// V.furnish(plan, def, opt): one carved plan furnished. opt {seed, look, H, near: [cards]}
//   near: the places on either side and the nearest of its kind (js/venue-check.js K.card), to be unlike
//
// Every spacing, clearance, style and size is js/venue-rules.js's. What is here is how each kind of
// area is laid out from them; nothing knows which type of place it is in.
//
// The order: the bars first (they are the hardest to place, and the ways are routed again round them),
// then each walled room, the games, the lounges, the tables, the extras, the lamps, the walls. A piece
// goes down only where it fits: clear of walls, pieces, doors' swings, glass and the ways through.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis, MB = G.MB, R = MB.venueRules, C = MB.venueCarve, I = MB.interiors, F = MB.furnish;
  const V = (MB.venueFurnish = {});
  const T = C.WALL_T, PI = Math.PI;
  const over = (a, b, m = 0) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 0.01 - m && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 0.01 - m;
  const inside = (a, b, e = 0.006) => a[0] >= b[0] - e && a[1] >= b[1] - e && a[2] <= b[2] + e && a[3] <= b[3] + e;
  // (a piece's outline, worked out once: nothing moves once it is down)
  const known = new WeakMap(), rectsOf = (p) => { let r = known.get(p); if (!r) known.set(p, (r = I.pieceRects(p))); return r; };
  // (does any of it stand on r, m round it? its whole outline first: most of a room is nowhere near)
  const bounds = new WeakMap(), hitBy = (p, r, m) => { let b = bounds.get(p); if (!b) bounds.set(p, (b = boxOf(rectsOf(p)))); if (!over(r, b, m)) return false; const l = rectsOf(p); for (let i = 0; i < l.length; i++) if (over(r, l[i], m)) return true; return false; };
  const boxOf = (l) => l.reduce((q, r) => [Math.min(q[0], r[0]), Math.min(q[1], r[1]), Math.max(q[2], r[2]), Math.max(q[3], r[3])], [1e9, 1e9, -1e9, -1e9]);
  const S0 = {};
  const range = (lo, hi, step) => { const out = []; for (let v = lo; v <= hi + 1e-9; v += step) out.push(+v.toFixed(3)); return out; };

  // ---- the place being furnished ---------------------------------------------------------------------
  function Place(plan0, def, opt) {
    const region = plan0.room.region, reg = R.REGIONS[region], rnd = C.rng(((opt.seed || 1) >>> 0) * 6151 + 29);
    const room = Object.assign({}, plan0.room, { recipe: String(def.replaces || 'bar').split('/')[0], place: def.id, seed: (opt.seed || 1) >>> 0, H: opt.H || 3.2, region, look: opt.look });
    if (!I.RECIPES[room.recipe]) room.recipe = 'shop';
    const plan = Object.assign({}, plan0, { room, doors: plan0.doors.map((d) => Object.assign({}, d)), areas: plan0.areas.map((a) => Object.assign({}, a)), targets: [], pieces: null, staff: [], mouths: [] });
    // (a door to a room for singing has a window in it)
    for (const d of plan.doors) if (d.kind === 'suite') d.lite = true;
    plan.doors[0].kind = 'front'; plan.doors[0].glass = true; plan.doors[0].top = plan.doors[0].top || 2.2;
    room.doors = [plan.doors[0]]; room.windows = plan.windows;
    const L = I.Layout(room), S = { L, plan, def, opt, region, reg, rnd, H: room.H, W: room.W, D: room.D, keep: [], ways: plan0.ways || [], sets: {}, hold: (plan0.areas || []).filter((a) => a.on) };
    plan.pieces = L.pieces;
    Object.defineProperty(plan, 'L', { value: L }); // (js/interiors.js puts the services in with it; not saved)
    for (const d of plan.doors) d.at = I.doorMid(plan, d);
    const pick = (l) => l[Math.floor(rnd() * l.length)];
    S.pick = pick;
    S.shuffle = (l) => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    // (doors: the floor each side of one, and its leaf's swing)
    // (the floor before a stage, a DJ, a drink machine; a tiny place has none to spare)
    for (const a of S.hold) if (a.front && S.W * S.D >= 30) S.keep.push(a.front);
    for (const d of plan.doors) {
      const w = d.wall === 'inner' ? plan.walls[d.wi] : null, sw = !!w && w.x1 - w.x0 < w.y1 - w.y0, h = d.w / 2 + 0.05, deep = Math.max(reg.aisle, d.w + 0.04);
      // (the side it opens away from: a step in; a small restroom that opens outward, less)
      const past = d.kind === 'restroom' && reg.restroom.out ? 0.6 : 0.8;
      const out = d.wall === 'front' ? [0, S.W * S.D < 30 ? 0.95 : 1.3] : d.wall === 'back' ? [1.0, 0] : d.fixed ? [0.5, 0.5] : d.swing > 0 ? [past, deep] : [deep, past];
      const y = d.wall === 'front' ? [0, 0] : d.wall === 'back' ? [S.D, S.D] : sw ? [w.x0, w.x1] : [w.y0, w.y1];
      S.keep.push(sw ? [y[0] - out[0], d.x - h, y[1] + out[1], d.x + h] : [d.x - h, y[0] - out[0], d.x + h, y[1] + out[1]]);
      if (w && !d.fixed) { const s = d.swing > 0, e = s ? y[1] : y[0] - d.w; (S.leaves = S.leaves || []).push(sw ? [e, d.x - d.w / 2, e + d.w, d.x + d.w / 2] : [d.x - d.w / 2, e, d.x + d.w / 2, e + d.w]); }
      (S.swings = S.swings || []).push(S.keep[S.keep.length - 1]); // (nothing hung low over a door's leaf: a hood)
    }

    // ---- what fits -----------------------------------------------------------------------------------
    const low = (p) => p.z0 < 1.9 && !p.flat;
    // the newest piece, may it stand there? o: in (a rect it keeps to), gap (from what is not of its
    // group), free (over the ways and doors' floor: a thing hung high)
    S.fits = (p, o = {}) => {
      const rs = rectsOf(p);
      if (p.z1 > S.H - 0.02 && !o.ceil) return false;
      const Z = plan.rooms[p.zone].rect;
      for (const r of rs) {
        if (!inside(r, o.in || Z) || !inside(r, Z, 0.004)) return false;
        for (const w of plan.walls) if (over(r, [w.x0, w.y0, w.x1, w.y1])) return false;
        if (low(p) && S.hold.some((k) => k.id !== p.area && over(r, k.rect))) return false;
        if (low(p) && p.area && S.hold.some((k) => k.id === p.area)) continue;
        if (low(p) && !o.free) { for (const k of S.keep) if (over(r, k)) return false; for (const k of S.ways) if (over(r, k)) return false; }
      }
      for (const q of L.pieces) {
        if (q === p || q.flat || p.flat || (p.group && p.group === q.group) || p.on === q || q.on === p || q.z1 <= p.z0 + 0.005 || p.z1 <= q.z0 + 0.005) continue;
        const g = o.gap && q.z0 < 1.5 && q.z1 > 0.1 && !q.hung ? o.gap : 0;
        for (const r of rs) if (hitBy(q, r, g)) return false;
      }
      if (!p.atWindow) for (const g of plan.windows) {
        if (p.z1 <= g.sill + 0.05 || p.z0 >= g.head) continue;
        const [x0, y0, x1, y1] = p.rect, near = { front: y0 < 0.3, back: y1 > S.D - 0.3, left: x0 < 0.3, right: x1 > S.W - 0.3 }[g.wall], a = g.wall === 'front' || g.wall === 'back' ? [x0, x1] : [y0, y1];
        if (near && Math.min(a[1], g.b) - Math.max(a[0], g.a) > 0.02) return false;
      }
      return true;
    };
    // is this floor clear, of walls and of what stands on it? (group: its own things don't count)
    const lined = plan.walls.map((w) => [w.x0, w.y0, w.x1, w.y1]), all = [0, 0, S.W, S.D];
    S.clear = (r, group = null, o = {}) => {
      if (!inside(r, o.in || all)) return false;
      if (o.ways) { for (const k of S.ways) if (over(r, k)) return false; for (const k of S.keep) if (over(r, k)) return false; }
      for (const k of S.hold) if (k.id !== o.own && over(r, k.rect)) return false;
      for (const w of lined) if (over(r, w)) return false;
      const gap = o.gap || 0;
      for (const q of L.pieces) if (q.z0 < 1.5 && !q.flat && !q.on && !(group && q.group === group) && hitBy(q, r, gap)) return false;
      return true;
    };
    S.put = (area, spec, x, y, a, z, o = {}) => {
      L.zone = area ? area.room : 0;
      const p = L.put(spec, x, y, a, z || 0, o);
      if (area) p.area = area.id;
      if (o.hung) p.hung = true;
      if (o.sure || S.fits(p, o)) return p;
      L.pieces.pop();
      return null;
    };
    // all of it or none
    S.attempt = (fn) => { const n = [L.pieces.length, S.keep.length, plan.targets.length, plan.staff.length, plan.mouths.length], ok = fn(); if (!ok) { L.pieces.length = n[0]; S.keep.length = n[1]; plan.targets.length = n[2]; plan.staff.length = n[3]; plan.mouths.length = n[4]; } return ok; };
    S.aim = (what, x, y, p, r = 0.3) => plan.targets.push({ what, p: [x, y], r, group: (p && p.group) || null, of: p || null });

    // ---- walls ---------------------------------------------------------------------------------------
    // the stretches of wall round an area: [{side, a, b, base, n (into the area), ang (a piece's turn, its
    // back to it), sgn (its own +x along the wall's +)}], cut at the doors; tall: at the windows too
    S.walls = (area, tall = true) => {
      const [X0, Y0, X1, Y1] = area.rect, out = [];
      for (const [side, n, base0] of [['n', [0, 1], Y0], ['s', [0, -1], Y1], ['w', [1, 0], X0], ['e', [-1, 0], X1]]) {
        const ax = side === 'n' || side === 's', lo = ax ? X0 : Y0, hi = ax ? X1 : Y1, name = { n: 'front', s: 'back', w: 'left', e: 'right' }[side], edge = { n: 0, s: S.D, w: 0, e: S.W }[side], runs = [];
        if (Math.abs(base0 - edge) < 0.01) runs.push({ a: lo, b: hi, base: edge, cut: [...plan.doors.filter((d) => d.wall === name).map((d) => [d.x - d.w / 2 - 0.1, d.x + d.w / 2 + 0.1]), ...(tall ? plan.windows.filter((w) => w.wall === name).map((w) => [w.a - 0.05, w.b + 0.05]) : [])], outer: true });
        plan.walls.forEach((w, wi) => {
          if ((w.x1 - w.x0 >= w.y1 - w.y0) !== ax) return;
          const face = { n: w.y1, s: w.y0, w: w.x1, e: w.x0 }[side], a = Math.max(lo, ax ? w.x0 : w.y0), b = Math.min(hi, ax ? w.x1 : w.y1);
          if (Math.abs(face - base0) < T + 0.01 && b - a > 0.2) runs.push({ a, b, base: face, cut: plan.doors.filter((d) => d.wall === 'inner' && d.wi === wi).map((d) => [d.x - d.w / 2 - 0.1, d.x + d.w / 2 + 0.1]) });
        });
        const ang = Math.atan2(n[0], -n[1]), sgn = (ax ? Math.cos(ang) : Math.sin(ang)) > 0 ? 1 : -1;
        for (const r of runs) {
          let l = [[r.a, r.b]];
          for (const [u, v] of r.cut) l = l.flatMap(([a, b]) => (v <= a || u >= b ? [[a, b]] : [[a, u], [v, b]].filter(([p, q]) => q - p > 0.05)));
          for (const [a, b] of l) if (b - a > 0.3) out.push({ side, ax, n, a, b, base: r.base, ang, sgn, len: b - a, outer: !!r.outer });
        }
      }
      return out;
    };
    // the point u along a wall, v out from it
    S.at = (g, u, v) => (g.ax ? [u, g.base + g.n[1] * v] : [g.base + g.n[0] * v, u]);
    S.rect = (g, u0, u1, v0, v1) => { const p = S.at(g, u0, v0), q = S.at(g, u1, v1); return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])]; };
    // a piece with its back to a wall, its middle at u
    S.onWall = (area, g, u, spec, o = {}) => { const f = L.fp(spec); return S.put(area, spec, ...S.at(g, u - (g.sgn * (f.mn[0] + f.mx[0])) / 2, f.mx[1] + (o.off != null ? o.off : 0.02) + (o.hung && S.mood && S.mood.rich ? 0.013 : 0)), g.ang, o.z || 0, o); };
    S.wide = (spec) => { const f = L.fp(spec); return f.mx[0] - f.mn[0]; };
    S.deep = (spec) => { const f = L.fp(spec); return f.mx[1] - f.mn[1]; };
    // the first place along these walls where a piece stands with its front clear: need {front, wide}
    S.stand = (area, walls, spec, o = {}) => {
      const w = S.wide(spec), front = o.front || 0;
      for (const g of walls) {
        const us = range(g.a + w / 2 + 0.03, g.b - w / 2 - 0.03, o.step || 0.1);
        if (o.from) us.sort((p, q) => o.from(S.at(g, p, 0.3)) - o.from(S.at(g, q, 0.3)));
        for (const u of us) {
          const p = S.onWall(area, g, u, spec, o);
          if (!p) continue;
          const d = S.deep(spec) + 0.02, hw = Math.max(w, o.frontWide || 0) / 2, r = S.rect(g, u - hw, u + hw, d, d + front);
          if (!front || (S.clear(r, p.group, { in: area.room ? area.rect : null, own: area.id }) && (!o.reach || o.reach(r)) && !(o.offWays && S.ways.some((k) => over(k, r))))) { p.front = r; p.wallAt = g; p.u = u; if (o.hold) S.keep.push(r); return p; }
          L.pieces.pop();
        }
      }
      return null;
    };
    // (runs to 5 cm: the lengths tried share their shapes)
    const size = (spec, dims) => { const def2 = F.families[spec.family], s = Object.assign({}, spec); for (const k in dims) { const r = typeof def2.dims[k] === 'function' ? def2.dims[k](s) : def2.dims[k]; s[k] = +Math.max(r[0], Math.min(r[1], k === 'length' || k === 'side' ? Math.floor(dims[k] * 20 + 1e-6) / 20 : dims[k])).toFixed(3); } return s; };
    S.size = size;

    // ---- step 6: the style -----------------------------------------------------------------------------
    const MOODS = R.moodsFor(def, region), moods = Object.keys(MOODS), near = (S.near = (opt.near || []).filter(Boolean)), kin = near.filter((n) => n.venue === def.id), left = moods.filter((m) => !kin.some((n) => n.region === region && n.mood === m));
    // (of these, one none of the places near it has, where there is one)
    const fresh = (S.fresh = (l, k) => { const f = l.filter((v) => !near.some((n) => n[k] === v)); return f.length ? f : l; });
    S.moodId = opt.mood || pick(left.length ? left : moods); S.mood = MOODS[S.moodId];
    // (the colors its party lights come in: two, the same all through the place)
    S.gel = S.shuffle(S.mood.gel || ['magenta', 'blue', 'cyan', 'amber', 'violet']).slice(0, 2);
    const both = (a, b) => { const c = (a || []).filter((v) => (b || []).includes(v)); return c.length ? c : a && a.length ? a : b; };
    S.wood = pick(fresh(both((def.style || {}).wood, S.mood.wood), 'wood'));
    S.floors = S.shuffle(both((def.style || {}).floor, S.mood.floor));
    L.paint = { wood: F.STAIN[S.wood], stone: pick(S.mood.stone || [0x3a3836, 0x8a8580, 0x5a4a3e, 0x2a2a2c]) };
    // an object's piece, one for each area (key: a further one in the same area): its style the mood's,
    // another than the last area's where there is one
    const made = {};
    S.make = (obj, area, fix, dims, key = '') => {
      const id = obj + '|' + (area && !area.room ? area.id : '') + '|' + key + '|' + JSON.stringify(fix || null);
      if (!made[id]) {
        const slots = F.families[R.OBJECTS[obj].from[region].family].slots;
        if (slots.gel) fix = Object.assign({ gel: [S.gel[key.length % 2]] }, slots.gel2 ? { gel2: [S.gel[(key.length + 1) % 2]] } : {}, fix);
        if ((S.mood.fix || {})[obj]) fix = Object.assign({}, S.mood.fix[obj], fix);
        const f = R.OBJECTS[obj].from[region], use = ((def.use || {})[obj] || {}).styles, own0 = use ? both(f.styles, use) : f.styles, all = use ? own0 : [...f.styles, ...(f.also || [])], mine = (S.mood.objects || {})[obj] ? both(S.mood.objects[obj], all) : own0;
        const kn = obj + '|' + (area ? area.id : ''), was = S.sets[obj] || [];
        const st = made[kn] || (made[kn] = (() => { const seen = S.near.flatMap((n) => (n.sets || {})[obj] || []), own = mine.filter((s) => !was.includes(s)), l = own.length ? own : mine, f = l.filter((s) => !seen.includes(s)); return pick(f.length ? f : l); })());
        if (!was.includes(st)) S.sets[obj] = [...was, st];
        try { made[id] = L.roll(f.family, st, Object.assign({}, f.fix, fix)); } catch (e) { made[id] = L.roll(f.family, null, Object.assign({}, f.fix, fix)); }
        const p = F.problems(made[id]);
        if (p.length) made[id] = L.roll(f.family, null, Object.assign({}, f.fix, fix));
      }
      // (the tables of one area are one set: the same top and legs in the same colors, whatever their size)
      if (def.serves && obj === 'table' && made[id].colors) { const k = area ? area.id : '', c = (S.tops = S.tops || {})[k] = S.tops[k] || made[id].colors; if (made[id].colors !== c) made[id] = Object.assign({}, made[id], { colors: c }); }
      // (the host's stand and the servers' station: one finish, in the place's own wood or dark, never a stray color)
      if (def.serves && (obj === 'host stand' || obj === 'server station') && made[id].colors && !(S.stained = S.stained || new Set()).has(id)) {
        const m = made[id], dark = S.stationDark = S.stationDark != null ? S.stationDark : S.mood.dado ? pick(S.mood.dado) : 0x2a2624, fin = m.finish === 'stainless' ? 'stainless' : (S.stationFin = S.stationFin || (m.finish === 'laminate' && !S.mood.dado ? 'black' : m.finish)), wood = F.STAIN[S.wood];
        made[id] = Object.assign({}, m, { finish: fin }, fin !== 'stainless' && m.top === 'stainless' ? { top: 'stone' } : {}, { colors: Object.assign({}, m.colors, { lam: dark, topLam: 0xe4ddd0, accent: dark }, wood != null ? { wood } : {}) }); S.stained.add(id);
      }
      // (its seats in the place's own shades: one for the soft seats, one for the stools and chairs)
      if (S.mood.cover && made[id].colors && made[id].colors.cover != null && !(S.housed = S.housed || new Set()).has(id)) {
        const c = (S.covers = S.covers || S.shuffle(S.mood.cover)), v = obj === 'bar stool' || obj === 'chair' ? c[1 % c.length] : c[0];
        made[id] = Object.assign({}, made[id], { colors: Object.assign({}, made[id].colors, { cover: v }) }); S.housed.add(id);
      }
      return dims ? size(made[id], dims) : made[id];
    };
    return S;
  }

  // ---- the bar ------------------------------------------------------------------------------------------
  // Each layout, on each wall long enough, at each end of it: the back bar on the wall, the bartenders'
  // aisle, the bar, its stools. The best by stools and by the layout rolled, whose ways still get round.
  // (the ways before it don't hold it: they are routed again; a small one's runs on along the wall past
  // its own floor, the tables taking what is left)
  const bars = (S, own) => {
    const ways = S.ways, r = own.rect.slice(), m = (r[2] - r[0]) * (r[3] - r[1]);
    S.ways = [];
    if (bar1(S, own, own)) return true;
    if (!own.room && m < 26) {
      const open = S.plan.areas.filter((q) => q !== own && !q.inset && !q.room && (q.part === own.id || !['bar', 'hall'].includes(q.kind))).map((q) => q.rect), more = 2.2;
      for (const [i, s] of [[0, -1], [1, -1], [2, 1], [3, 1]]) {
        const o = i % 2, c = 1 - o, touch = open.filter((q) => Math.abs(q[(i + 2) % 4] - own.rect[i]) < 0.02 && Math.min(q[2 + c], own.rect[2 + c]) - Math.max(q[c], own.rect[c]) > 1);
        if (touch.length) r[i] += s * Math.min(more, Math.max(...touch.map((q) => q[2 + o] - q[o])));
      }
      if (bar1(S, Object.assign({}, own, { rect: r }), own)) return true;
    }
    S.ways = ways;
    return false;
  };
  // stools along an edge: from point p to q, their backs toward b (a unit way), 'behind' kept open
  const stoolRow = (S, area, grp, stool, behind = S.reg.behindSeat) => {
    const { reg, L } = S, sf = L.fp(stool), sD = S.deep(stool);
    return (p, q, b) => {
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.floor((len + 0.02) / reg.stool), u = [(q[0] - p[0]) / (len || 1), (q[1] - p[1]) / (len || 1)], a = Math.atan2(-b[0], b[1]);
      let got = 0;
      for (let i = 0; i < n; i++) {
        const s = (len - n * reg.stool) / 2 + reg.stool * (i + 0.5), x = p[0] + u[0] * s, y = p[1] + u[1] * s, c = [x + b[0] * (0.12 + sf.mx[1]), y + b[1] * (0.12 + sf.mx[1])];
        const st = S.put(area, stool, c[0], c[1], a, 0, { role: 'bar stool', group: grp, area: 1 });
        if (!st) continue;
        const e = 0.12 + sD, hw = 0.25, far = [x + b[0] * (e + behind), y + b[1] * (e + behind)], near = [x + b[0] * (e + 0.02), y + b[1] * (e + 0.02)], r = [Math.min(near[0], far[0]) - (b[0] ? 0 : hw), Math.min(near[1], far[1]) - (b[1] ? 0 : hw), Math.max(near[0], far[0]) + (b[0] ? 0 : hw), Math.max(near[1], far[1]) + (b[1] ? 0 : hw)];
        if (!S.clear(r, grp)) { L.pieces.pop(); continue; }
        S.keep.push(r); got++;
        S.aim('a stool', x + b[0] * (e + 0.3), y + b[1] * (e + 0.3), st);
      }
      return got;
    };
  };
  const bar1 = (S, area, own) => {
    const { L, reg, plan, H } = S, layouts = V.layoutsOf(S, area), stool = S.make('bar stool', area), sD = S.deep(stool), grp = 'bar ' + area.id, m2 = (area.rect[2] - area.rect[0]) * (area.rect[3] - area.rect[1]);
    const plain = S.make('bar', area, { plan: ['straight'], well: ['none'] }), species = plain.species;
    const bar = (kind, dims) => S.make('bar', area, { plan: [kind], well: ['none'], species: [species], front: [plain.front], top: [plain.top] }, dims);
    const thin = S.region === 'jp' ? { depth: 0.5 } : {};
    // (one wood with the bar; behind a bar with no wood in it, tile or tin under zinc or stone, a black one)
    const wooden = plain.top === 'wood' || ['panelled', 'log', 'boards', 'slats'].includes(plain.front);
    const back = (len, low) => { const fix = { species: [species], finish: [wooden ? 'wood' : 'black'] }; let b = S.make('back bar', area, fix, Object.assign({ length: len }, thin)); if (low || b.height > H - 0.2) b = S.make('back bar', area, Object.assign({}, fix, { kind: ['stepped'] }), Object.assign({ length: len }, thin)); return Object.assign({}, b, { colors: Object.assign({}, b.colors, { top: L.paint.wood }) }); };
    // the staff's way in: kept clear, and a way routed to it
    const mouth = (r) => { S.keep.push(r); plan.mouths.push([(r[0] + r[2]) / 2, (r[1] + r[3]) / 2]); };
    const row = stoolRow(S, area, grp, stool);
    const dir = (g, s) => (g.ax ? [s, 0] : [0, s]);
    // a run of bars butted, each up to 4.8 m
    const long = (g, u0, u1, v0, kind = 'straight') => {
      const n = Math.max(1, Math.ceil((u1 - u0) / 4.8 - 1e-6)), sp = bar(kind, { length: (u1 - u0) / n }), w = S.wide(sp), f = L.fp(sp), out = [];
      const s0 = (u0 + u1) / 2 - (w * n) / 2;
      for (let i = 0; i < n; i++) { const p = S.put(area, sp, ...S.at(g, s0 + w * (i + 0.5), v0 + f.mx[1]), g.ang, 0, { role: 'bar', group: grp }); if (!p) return null; out.push(p); }
      return { p: out, v: v0 + f.mx[1] - f.mn[1], u0: s0, u1: s0 + w * n };
    };
    const backAt = (g, u0, u1) => {
      const n = Math.max(1, Math.ceil((u1 - u0) / 4.8 - 1e-6)), sp = back((u1 - u0) / n), w = S.wide(sp), s0 = (u0 + u1) / 2 - (w * n) / 2;
      if (w * n > u1 - u0 + 0.12) return null;
      for (let i = 0; i < n; i++) if (!S.onWall(area, g, s0 + w * (i + 0.5), i ? stocked(sp, i) : sp, { role: 'back bar', group: grp })) return null;
      return { v: 0.02 + S.deep(sp), u0: s0, u1: s0 + w * n };
    };
    const TRY = {
      straight(g, end, len) {
        const pass = S.W * S.D < 30 ? 0.7 : reg.aisle, room = g.len - 0.1, bl = Math.min(len, room);
        if (bl < 1.85) return 0;
        const u0 = g.a + 0.05 + ((room - bl) * (end + 1)) / 2, bb = backAt(g, u0, u0 + bl);
        if (!bb) return 0;
        // (the bar may run past the wall's stretch; the bartenders in round one end)
        const lo = area.rect[g.ax ? 0 : 1], hi = area.rect[g.ax ? 2 : 3], tryAt = (a, b) => S.attempt(() => {
          const f = long(g, a, b, bb.v + reg.barAisle);
          if (!f) return 0;
          const open = [[f.u0 - pass, f.u0], [f.u1, f.u1 + pass]].map(([p, q]) => S.rect(g, p, q, bb.v - 0.3, f.v)), k = open.findIndex((r) => S.clear(r, grp));
          if (k < 0) return 0;
          mouth(open[k]);
          S.aim("the bartenders' aisle", ...S.at(g, (f.u0 + f.u1) / 2, bb.v + reg.barAisle / 2), f.p[0], 0.35);
          plan.staff.push(S.rect(g, f.u0, f.u1, 0, f.v));
          S.lampRun = [S.at(g, f.u0 + 0.3, f.v - 0.6), S.at(g, f.u1 - 0.3, f.v - 0.6)];
          return row(S.at(g, f.u0 + 0.1, f.v), S.at(g, f.u1 - 0.1, f.v), g.n);
        });
        // (as long as the back bar; shorter by the way in at one end or the other where there is no more
        // room, its other end off the glass)
        let best = 0;
        for (const [a, b] of [[lo + 0.05, hi - 0.05], [lo + pass + 0.15, hi - 0.05], [lo + 0.05, hi - pass - 0.15], [lo + pass + 0.05, hi - 0.05], [lo + 0.05, hi - pass - 0.05], [lo + pass + 0.15, hi - 0.4], [lo + 0.4, hi - pass - 0.15]].map(([p, q]) => [Math.max(p, u0), Math.min(q, u0 + bl)])) if (!best && b - a >= 1.85) best = tryAt(a, b);
        return best;
      },
      L(g, end, len) {
        const s = end || 1, bbD = S.deep(back(2.4)) + 0.02, ret = bbD + reg.barAisle + 0.95, bl = Math.min(4.8, len, g.len - 0.45 - reg.aisle);
        if (bl < 2.6) return 0;
        // the return closes the bar's end at s along the wall: its own low x end, or the bar turned a quarter
        const flat = s * g.sgn < 0, sp = flat ? bar('L', { length: bl, side: ret - 0.02 }) : bar('L', { length: ret - 0.02, side: bl }), run = flat ? sp.length : sp.side, across = flat ? sp.side : sp.length;
        // (the return's own face, its top's overhang past it: out in the room, the bartenders' way in at the
        // other end by the side wall)
        const uD = s > 0 ? Math.min(g.b - 0.32, g.a + reg.aisle + 0.1 + run) : Math.max(g.a + 0.32, g.b - reg.aisle - 0.1 - run);
        // (its middle out from the wall by its own footprint, its top's overhang counted: never into the wall)
        const turn = g.ang + (flat ? 0 : PI / 2), fp = L.fp(sp), vs = [fp.mn[0], fp.mx[0]].flatMap((x) => [fp.mn[1], fp.mx[1]].map((y) => (x * Math.cos(turn) - y * Math.sin(turn)) * g.n[0] + (x * Math.sin(turn) + y * Math.cos(turn)) * g.n[1]));
        const p = S.put(area, sp, ...S.at(g, uD - (s * run) / 2, 0.02 - Math.min(...vs)), turn, 0, { role: 'bar', group: grp });
        if (!p) return 0;
        const far = uD - s * run, u0 = Math.min(far, uD - s * 1.05), u1 = Math.max(far, uD - s * 1.05), bb = backAt(g, u0, u1);
        if (!bb) return 0;
        const way = S.rect(g, Math.min(far, far - s * reg.aisle), Math.max(far, far - s * reg.aisle), bb.v, 0.02 + across);
        if (!S.clear(way, grp)) return 0;
        mouth(way);
        S.aim("the bartenders' aisle", ...S.at(g, (far + uD) / 2 - s * 0.3, bb.v + reg.barAisle / 2), p, 0.35);
        plan.staff.push(S.rect(g, u0, u1, 0, 0.02 + across));
        const vF = 0.02 + across + 0.25;
        S.lampRun = [S.at(g, far + s * 0.3, vF - 0.6), S.at(g, uD - s * 0.4, vF - 0.6)];
        return row(...(s > 0 ? [S.at(g, far + 0.1, vF), S.at(g, uD - 0.4, vF)] : [S.at(g, uD + 0.4, vF), S.at(g, far - 0.1, vF)]), g.n) + row(S.at(g, uD + s * 0.25, 0.35), S.at(g, uD + s * 0.25, vF - 0.65), dir(g, s));
      },
      U(g, end, len) {
        const A = Math.min(4.8, Math.max(3.9, len * 0.85)), bbL = back(1.8), bbD = 0.02 + S.deep(bbL), gap = bbD + 0.66, hi = area.rect[g.ax ? 2 : 3], lo = area.rect[g.ax ? 0 : 1];
        const depth = g.ax ? area.rect[3] - area.rect[1] : area.rect[2] - area.rect[0], sp = bar('U', { length: A, side: Math.min(2.8, Math.max(1.9, depth - gap - 1.2)) }), u = end < 0 ? Math.max(g.a, lo) + sp.length / 2 + 1.0 : end > 0 ? Math.min(g.b, hi) - sp.length / 2 - 1.0 : (g.a + g.b) / 2;
        const bb = backAt(g, u - Math.max(0.92, Math.min(2.4, sp.length / 2 - 0.95)), u + Math.max(0.92, Math.min(2.4, sp.length / 2 - 0.95)));
        if (!bb) return 0;
        const p = S.put(area, sp, ...S.at(g, u, gap + sp.side / 2), g.ang, 0, { role: 'bar', group: grp });
        if (!p) return 0;
        const x0 = u - sp.length / 2, x1 = u + sp.length / 2, vF = gap + sp.side + 0.25, ways = [S.rect(g, x0 - 0.3, x0 + 0.95, 0.02, gap - 0.02), S.rect(g, x1 - 0.95, x1 + 0.3, 0.02, gap - 0.02)], k = ways.findIndex((r) => S.clear(r, grp));
        if (k < 0) return 0;
        mouth(ways[k]);
        S.aim("the bartenders' aisle", ...S.at(g, u, bb.v + 0.45), p, 0.35);
        plan.staff.push(S.rect(g, x0, x1, 0, vF));
        S.lampRun = [S.at(g, x0 + 0.4, vF - 0.6), S.at(g, x1 - 0.4, vF - 0.6)];
        return row(S.at(g, x0 + 0.1, vF), S.at(g, x1 - 0.1, vF), g.n) + row(S.at(g, x0 - 0.25, gap + 0.15), S.at(g, x0 - 0.25, vF - 0.7), dir(g, -1)) + row(S.at(g, x1 + 0.25, gap + 0.15), S.at(g, x1 + 0.25, vF - 0.7), dir(g, 1));
      },
    };
    const square = (cx, cy, a) => {
      const w = area.rect[2] - area.rect[0], d = area.rect[3] - area.rect[1], sp = bar('island', { length: Math.min(6.4, w - 1.6), side: Math.min(5, d - 1.6) }), p = S.put(area, sp, cx, cy, a, 0, { role: 'bar', group: grp });
      if (!p) return 0;
      const [x0, y0, x1, y1] = p.rect, bl = Math.min(4.8, x1 - x0 - 3.6), bb = S.size(back(bl, true), { depth: 0.5, length: bl }), bm = L.fp(bb).mx[1], my = (y0 + y1) / 2, flip = a > 1;
      if (bl < 1.8 || (y1 - y0) / 2 - 0.95 - S.deep(bb) < reg.barAisle - 0.1) return 0;
      if (!S.put(area, bb, cx, my - bm, 0, 0, { role: 'back bar', group: grp }) || !S.put(area, stocked(bb, 1), cx, my + bm, PI, 0, { role: 'back bar', group: grp })) return 0;
      // (its hatch: the far end of its own +x side)
      const hx = flip ? x0 : x1, hatch = flip ? [x0 - reg.aisle, y0, x0, y0 + 1] : [x1, y1 - 1, x1 + reg.aisle, y1];
      if (!S.clear(hatch, grp)) return 0;
      mouth(hatch); plan.staff.push([x0, y0, x1, y1]);
      S.lampRun = [[x0 + 0.6, y0 + 0.6], [x1 - 0.6, y0 + 0.6]]; S.lampRun2 = [[x0 + 0.6, y1 - 0.6], [x1 - 0.6, y1 - 0.6]];
      return row([x0 + 0.1, y0], [x1 - 0.1, y0], [0, -1]) + row([x0 + 0.1, y1], [x1 - 0.1, y1], [0, 1]) + (flip ? row([x1, y0 + 0.1], [x1, y1 - 0.1], [1, 0]) + row([hx, y0 + 1.1], [hx, y1 - 0.1], [-1, 0]) : row([x0, y0 + 0.1], [x0, y1 - 0.1], [-1, 0]) + row([hx, y0 + 0.1], [hx, y1 - 1.1], [1, 0]));
    };
    // every candidate built, scored and taken away again
    const walls = S.walls(area).filter((g) => g.len >= 1.95), cands = [], want = Math.min(9.4, Math.max(2.6, m2 * 0.22 + 1.2));
    const kin = S.near.filter((q) => q.venue === S.def.id && q.main), first = !L.pieces.some((p) => p.role === 'bar');
    const score = (kind, fn) => { let n = 0, seen = false; S.attempt(() => { n = fn(); const p = n && first && kin.length ? L.pieces.find((q) => q.role === 'bar') : null; if (p) { const at = MB.venueCheck.spot(p, plan.room); seen = kin.some((q) => MB.venueCheck.sameSpot(q.spot, at) && q.main[1] === kind); } return false; }); if (n >= 2) cands.push({ kind, fn, v: (seen ? -12 : 0) + n + (layouts[0] === kind ? 5 + n * 0.5 : layouts[1] === kind ? 1.5 : 0) + S.rnd() * 1.5 }); };
    for (const g of walls) for (const end of m2 < 40 ? [-1, -0.7, -0.4, 0, 0.4, 0.7, 1] : [-1, 0, 1]) for (const len of want > 5 && g.len > 4 ? [want, want * 0.75, 3.4] : [want, 2.4, 1.9]) { score('straight', () => TRY.straight(g, end, len)); if (end % 1) continue; if (end) score('L', () => TRY.L(g, end, len)); score('U', () => TRY.U(g, end, len)); }
    { const w = area.rect[2] - area.rect[0], d = area.rect[3] - area.rect[1]; if (w > 6.6 && d > 5.8) for (const [u, v] of [[0.5, 0.5], [0.42, 0.5], [0.58, 0.5], [0.5, 0.4], [0.5, 0.6]]) for (const a of [0, PI]) score('square', () => square(area.rect[0] + w * u, area.rect[1] + d * v, a)); }
    cands.sort((a, b) => b.v - a.v);
    for (const c of cands.slice(0, 14)) {
      const ok = S.attempt(() => {
        if (!c.fn()) return false;
        // (the ways again, round every bar and its stools)
        const solid = L.pieces.filter((p) => !area.room && !(plan.rooms[p.zone] && p.zone) && !p.flat && p.z0 < 1.5).flatMap((p) => rectsOf(p)), islands = plan.staff.slice(), ways = C.ways(Object.assign({}, plan), solid.concat(islands), plan.mouths);
        if (!ways) return false;
        // (and a walker does get there, and to every stool, before anything else is set down)
        const reach = I.flood(I.grid(plan), plan.doors[0]);
        if (plan.targets.some((t) => t.of && t.of.role === 'bar' && !reach(t.p[0], t.p[1], t.r))) return false;
        S.ways = ways;
        return true;
      });
      if (ok) { own.layout = c.kind; S.lamps = [...(S.lamps || []), [area, S.lampRun], ...(c.kind === 'square' ? [[area, S.lampRun2]] : [])]; return true; }
    }
    return false;
  };
  // (another copy of a piece with stock on it: its own bottles)
  const stocked = (spec, i) => (spec.colors && spec.colors.stock != null ? Object.assign({}, spec, { colors: Object.assign({}, spec.colors, { stock: (spec.colors.stock * 31 + i * 7919) % 1000000007 }) }) : spec);

  // ---- tables ------------------------------------------------------------------------------------------
  // the sets an area can use: [{w, d, seats, put(x, y, turned)}]
  const setsFor = (S, area, high) => {
    const { L } = S, out = [], tObj = high ? 'high table' : 'table', chair = high ? S.make('bar stool', area) : S.make('chair', area), cf = L.fp(chair), tuck = high ? 0.06 : 0.12, cW = cf.mx[0] - cf.mn[0], role = high ? 'stool' : 'chair';
    const base = S.make(tObj, area, { shape: ['square'] }), same = { top: [base.top], frame: [base.frame], species: [base.species] };
    const table = (shape, dims) => S.make(tObj, area, Object.assign({ shape: [shape] }, same), dims, shape + JSON.stringify(dims || null));
    const add = (tb, sides, name) => {
      const f = L.fp(tb), tw = f.mx[0] - f.mn[0], td = f.mx[1] - f.mn[1], dx = tw / 2 + cf.mx[1] - tuck, dy = td / 2 + cf.mx[1] - tuck, back = cf.mx[1], ex = sides.some((s) => s[0]) ? dx + back : Math.max(tw / 2, ...sides.map((s) => Math.abs(s[2]) + cW / 2)), ey = sides.some((s) => s[1]) ? dy + back : Math.max(td / 2, cW / 2);
      out.push({ name, w: 2 * ex + 0.02, d: 2 * ey + 0.02, seats: sides.length, put: (x, y, turn) => S.attempt(() => {
        const grp = `set ${area.id} ${S.sets.n = (S.sets.n || 0) + 1}`, c = Math.cos(turn), s = Math.sin(turn);
        const t = S.put(area, tb, x, y, turn, 0, { role: high ? 'high table' : 'table', group: grp, atWindow: true });
        if (!t) return false;
        for (const [sx, sy, off] of sides) {
          const lx = sx ? sx * dx : off, ly = sy ? sy * dy : off, a = sx ? (sx < 0 ? PI / 2 : -PI / 2) : sy < 0 ? PI : 0;
          const p = S.put(area, chair, x + c * lx - s * ly, y + s * lx + c * ly, a + turn, 0, { role, group: grp, atWindow: true });
          if (!p) return false;
        }
        t.set = true;
        return t;
      }) });
    };
    if (high) {
      add(table('round'), [[-1, 0, 0], [1, 0, 0]], 'two');
      add(table('square', { W: 0.76 }), [[-1, 0, 0], [1, 0, 0], [0, -1, 0], [0, 1, 0]], 'four');
    } else {
      add(table('square', { W: 0.66 }), [[-1, 0, 0], [1, 0, 0]], 'two');
      add(table('square', { W: S.region === 'jp' ? 0.75 : 0.86 }), [[-1, 0, 0], [1, 0, 0], [0, -1, 0], [0, 1, 0]], 'four');
      add(table('rectangle', { W: 1.2, D: 0.75 }), [[0, -1, -0.3], [0, -1, 0.3], [0, 1, -0.3], [0, 1, 0.3]], 'long four');
      add(table('round', { W: 0.95 }), [[-1, 0, 0], [1, 0, 0], [0, -1, 0], [0, 1, 0]], 'round four');
    }
    return out;
  };
  // is this floor open for a set: in the area, off the ways and the doors' floor, a gap from the rest
  const openFor = (S, bounds, r, gap) => inside(r, bounds) && S.clear(r, null, { gap, ways: true });
  // the smaller sets that go in what is left round those: [[x, y, turn]]
  const pairs = (S, bounds, s, gap, taken) => {
    const out = [], had = taken.slice();
    for (const turn of [0, PI / 2]) {
      const w = turn ? s.d : s.w, d = turn ? s.w : s.d;
      for (const y of range(bounds[1], bounds[3] - d, 0.2)) for (const x of range(bounds[0], bounds[2] - w, 0.2)) { const r = [x, y, x + w, y + d]; if (had.some((q) => over(q, r, gap - 0.02)) || !openFor(S, bounds, r, gap - 0.02)) continue; had.push(r); out.push([x + w / 2, y + d / 2, turn]); }
    }
    return out;
  };
  // sets on a grid over a rect, the best start and turn; stag: every other row half a step along
  const gridOf = (S, bounds, set, gap, stag, few) => {
    const all = [];
    for (const turn of [0, 1]) {
      const w = turn ? set.d : set.w, d = turn ? set.w : set.d, pw = w + gap, pd = d + gap, W = bounds[2] - bounds[0], D = bounds[3] - bounds[1];
      if (W < w || D < d) continue;
      const nx = Math.floor((W + gap) / pw), ny = Math.floor((D + gap) / pd), sx = W + gap - nx * pw, sy = D + gap - ny * pd;
      for (const ox of [0, sx / 2, sx, pw / 2]) for (const oy of [0, sy / 2, sy, pd / 2]) {
        const spots = [];
        for (let j = 0; bounds[1] + oy + j * pd + d <= bounds[3] + 0.005; j++) for (let i = 0; bounds[0] + ox + i * pw + (stag && j % 2 ? pw / 2 : 0) + w <= bounds[2] + 0.005; i++) {
          const x = bounds[0] + ox + i * pw + (stag && j % 2 ? pw / 2 : 0), y = bounds[1] + oy + j * pd;
          if (openFor(S, bounds, [x, y, x + w, y + d], gap - 0.02)) spots.push([x + w / 2, y + d / 2]);
        }
        if (spots.length) all.push({ v: spots.length * set.seats + S.rnd(), spots, turn: turn ? PI / 2 : 0, w, d });
      }
    }
    all.sort((a, b) => b.v - a.v);
    for (const c of all.slice(0, 8)) c.v += pairs(S, bounds, few, gap, c.spots.map(([x, y]) => [x - c.w / 2, y - c.d / 2, x + c.w / 2, y + c.d / 2])).length * few.seats;
    return all.slice(0, 8).sort((a, b) => b.v - a.v)[0];
  };
  const tables = (S, area) => {
    const layouts = V.layoutsOf(S, area), kind = (area.layout = layouts[0]), rects = [area, ...S.plan.areas.filter((a) => a.part === area.id)];
    let n = 0;
    if (kind === 'booths on the wall') n += booths(S, area);
    const high = kind === 'high tables', main = setsFor(S, area, high), byName = (k) => main.find((s) => s.name === k), few = main[0];
    const order = high ? S.shuffle([byName('four'), few]) : S.shuffle([byName('four'), byName('long four'), byName('round four')]);
    const out = (gap) => { for (const q of rects) {
      const b = [q.rect[0] + 0.06, q.rect[1] + 0.06, q.rect[2] - 0.06, q.rect[3] - 0.06];
      // (the set that seats the most of the two rolled, then pairs in what is left)
      const g = order.slice(0, 2).map((s) => ({ s, g: gridOf(S, b, s, gap, kind === 'staggered', few) })).filter((o) => o.g).sort((u, v) => v.g.v - u.g.v)[0];
      if (g) for (const [x, y] of g.g.spots) if (g.s.put(x, y, g.g.turn)) n += g.s.seats;
      for (const [x, y, turn] of pairs(S, b, few, gap, [])) if (few.put(x, y, turn)) n += few.seats;
    } };
    if (serves(S)) return n + spaced(S, out);
    out(S.reg.sets);
    return n;
  };
  // booths down the area's best wall: benches across it in pairs, a table between, back to back
  const booths = (S, area) => {
    const { L } = S, bo = S.make('booth', area, { layout: ['single'], people: ['2'] }), bLen = S.wide(bo), bD = S.deep(bo), tb = L.roll('table', null, Object.assign({}, (S.mood.fix || {}).table, { shape: ['booth'] }), { D: Math.min(1.2, bLen - 0.08) }), tW = S.wide(tb), tL = S.deep(tb), unit = 2 * bD + tW - 0.06;
    let best = null, seats = 0;
    for (const g of S.walls(area, false)) {
      const spots = [];
      for (let u = g.a + 0.05; u + unit <= g.b - 0.05; ) { const r = S.rect(g, u, u + unit, 0.02, 0.05 + bLen); if (openFor(S, area.rect, r, 0) && S.clear(S.rect(g, u, u + unit, 0.05 + bLen, 0.05 + bLen + 0.6))) { spots.push(u + unit / 2); u += unit + 0.02; } else u += 0.1; }
      if (spots.length && (!best || spots.length > best.spots.length)) best = { g, spots };
    }
    if (!best) return 0;
    const { g } = best, to = (s) => { const f = g.ax ? [s, 0] : [0, s]; return Math.atan2(f[0], -f[1]); };
    best.spots.slice(0, 8).forEach((c, i) => {
      if (S.attempt(() => {
        const grp = `booth ${area.id} ${i}`, o = { group: grp, atWindow: true };
        const a = S.put(area, bo, ...S.at(g, c - unit / 2 + bD / 2, 0.05 + bLen / 2), to(1), 0, Object.assign({ role: 'booth' }, o)), b = a && S.put(area, bo, ...S.at(g, c + unit / 2 - bD / 2, 0.05 + bLen / 2), to(-1), 0, Object.assign({ role: 'booth' }, o)), t = b && S.put(area, tb, ...S.at(g, c, 0.05 + tL / 2), g.ang + PI, 0, Object.assign({ role: 'booth table' }, o));
        if (!t) return false;
        S.keep.push(S.rect(g, c - unit / 2, c + unit / 2, 0.05 + bLen, 0.05 + bLen + 0.6));
        S.aim('a booth', ...S.at(g, c, 0.05 + bLen + 0.3), t, 0.35);
        return true;
      })) seats += 4;
    });
    return seats;
  };

  // ---- a lounge ----------------------------------------------------------------------------------------
  const lounge = (S, area) => {
    const { L } = S, layouts = V.layoutsOf(S, area), kind = (area.layout = layouts[0]), sofa = S.make('sofa', area), so = L.fp(sofa), sL = S.wide(sofa), sW = S.deep(sofa), club = Object.assign({}, S.make('club chair', area, { cover: [sofa.cover] }));
    club.colors = Object.assign({}, club.colors, { cover: sofa.colors.cover });
    const cf = L.fp(club), cW = S.wide(club), cD = S.deep(club), tb = S.make('low table', area, { shape: ['rectangle'] }, { W: Math.min(1.1, sL - 0.5) }), tD = S.deep(tb), round = S.make('low table', area, { shape: [S.rnd() < 0.5 ? 'round' : 'square'] });
    let n = 0;
    // a group facing v: the sofa, the table, two chairs across it (or none)
    const group = (g, u, chairs, off = 0.05) => S.attempt(() => {
      const grp = `lounge ${area.id} ${S.sets.n = (S.sets.n || 0) + 1}`, o = { group: grp, atWindow: true, in: null }, deep = off + sW + 0.35 + tD + (chairs ? 0.35 + cD : 0), wide = chairs ? Math.max(sL, 2 * cW + 0.12) : sL, r = S.rect(g, u - wide / 2, u + wide / 2, off, deep);
      if (!openFor(S, area.rect, r, 0.3)) return false;
      const a = S.put(area, sofa, ...S.at(g, u, off + so.mx[1]), g.ang, 0, Object.assign({ role: 'sofa' }, o)), t = a && S.put(area, tb, ...S.at(g, u, off + sW + 0.35 + tD / 2), g.ang, 0, Object.assign({ role: 'low table' }, o));
      if (!t) return false;
      if (chairs) for (const s of [-1, 1]) if (!S.put(area, club, ...S.at(g, u + s * (cW / 2 + 0.06), off + sW + 0.7 + tD - cf.mn[1]), g.ang + PI, 0, Object.assign({ role: 'club chair' }, o))) return false;
      // (its way in: past one end of the table, or before it)
      const way = [S.rect(g, u - wide / 2, u + wide / 2, deep, deep + 0.6), S.rect(g, u + wide / 2, u + wide / 2 + 0.6, off + sW, deep), S.rect(g, u - wide / 2 - 0.6, u - wide / 2, off + sW, deep)].find((q) => S.clear(q));
      if (!way) return false;
      S.keep.push(way); S.aim('a lounge group', (way[0] + way[2]) / 2, (way[1] + way[3]) / 2, t, 0.35);
      n += (sofa.kind === 'loveseat' ? 2 : 3) + (chairs ? 2 : 0);
      return true;
    });
    const walls = S.walls(area, false).sort((a, b) => b.len - a.len);
    if (kind === 'corner') {
      // two sofas round a corner, one table for both
      for (const g of walls) for (const e of [-1, 1]) if (!n) S.attempt(() => {
        const grp = `lounge ${area.id} c`, o = { group: grp, atWindow: true }, u0 = e < 0 ? g.a : g.b, u = u0 - e * (0.06 + sW + 0.08 + sL / 2), a = S.put(area, sofa, ...S.at(g, u, 0.05 + so.mx[1]), g.ang, 0, Object.assign({ role: 'sofa' }, o));
        const b = a && S.put(area, sofa, ...S.at(g, u0 - e * (0.05 + so.mx[1]), 0.05 + sL / 2 + 0.1), Math.atan2(g.ax ? -e : 0, g.ax ? 0 : e), 0, Object.assign({ role: 'sofa' }, o)), t = b && S.put(area, round, ...S.at(g, u0 - e * (sW + 0.05 + 0.38 + S.wide(round) / 2), 0.05 + sW + 0.38 + S.deep(round) / 2), 0, 0, Object.assign({ role: 'low table' }, o));
        if (!t) return false;
        const way = S.rect(g, u - 0.5, u + 0.5, 0.05 + sW + 0.45 + S.deep(round), 0.05 + sW + 1.0 + S.deep(round));
        if (!S.clear(way)) return false;
        S.keep.push(way); S.aim('a lounge group', (way[0] + way[2]) / 2, (way[1] + way[3]) / 2, t, 0.4); n += 5;
        return true;
      });
    }
    for (const chairs of kind === 'along the wall' ? [false, true] : [true, false]) for (const g of walls) for (let u = g.a + sL / 2 + 0.05; u <= g.b - sL / 2 - 0.05; u += 0.2) if (group(g, u, chairs)) u += sL;
    // (and on the floor, their backs to nothing)
    for (const g of walls.slice(0, 2)) for (const off of range(1.2, 9, 0.4)) for (let u = g.a + sL / 2 + 0.1; u <= g.b - sL / 2 - 0.1; u += 0.3) if (group(g, u, true, off)) u += sL + 0.6;
    // (the odd corner: a table and two chairs)
    for (const g of walls) for (let u = g.a + cW + 0.4; u <= g.b - cW - 0.4; u += 0.25) S.attempt(() => {
      const grp = `lounge ${area.id} ${S.sets.n = (S.sets.n || 0) + 1}`, o = { group: grp, atWindow: true }, t0 = S.wide(round) / 2, r = S.rect(g, u - t0 - cW - 0.1, u + t0 + cW + 0.1, 0.05, 0.05 + cD);
      if (!openFor(S, area.rect, r, 0.25) || !S.clear(S.rect(g, u - 0.6, u + 0.6, 0.05 + cD, 0.65 + cD))) return false;
      for (const s of [-1, 1]) if (!S.put(area, club, ...S.at(g, u + s * (t0 + 0.08 + cW / 2), 0.05 + cf.mx[1]), g.ang, 0, Object.assign({ role: 'club chair' }, o))) return false;
      const t = S.put(area, round, ...S.at(g, u, 0.1 + S.deep(round) / 2), 0, 0, Object.assign({ role: 'low table' }, o));
      if (!t) return false;
      S.keep.push(S.rect(g, u - 0.6, u + 0.6, 0.05 + cD, 0.65 + cD)); S.aim('two club chairs', ...S.at(g, u, 0.35 + cD), t, 0.4); n += 2;
      return true;
    });
    return n;
  };

  // a rug under each group of a lounge, where the place is rich enough for one: as large as its floor takes
  const rugs = (S, area) => {
    if (!S.mood.rich) return;
    const groups = [...new Set(S.L.pieces.filter((p) => p.area === area.id && p.role === 'low table').map((p) => p.group))];
    for (const g of groups) {
      const t = S.L.pieces.find((p) => p.group === g && p.role === 'low table'), sofa = S.L.pieces.find((p) => p.group === g && p.role === 'sofa');
      if (!sofa) continue;
      const lay = [[2.4, 1.7], [2.0, 1.4], [1.7, 1.2]].some(([w, d]) => {
        const sp = S.make('rug', area, null, { w, d }), W = S.wide(sp), D = S.deep(sp), quarter = Math.abs(Math.sin(sofa.a)) > 0.7, hx = (quarter ? D : W) / 2, hy = (quarter ? W : D) / 2, r = [t.x - hx, t.y - hy, t.x + hx, t.y + hy];
        if (!area.rect.every((v, i) => (i < 2 ? r[i] >= v + 0.06 : r[i] <= v - 0.06)) || S.L.pieces.some((p) => p.role === 'rug' && over(p.rect, r))) return false;
        return S.put(area, sp, t.x, t.y, sofa.a, 0.002, { role: 'rug', group: g, sure: true });
      });
      if (!lay) continue;
    }
  };

  // ---- games -------------------------------------------------------------------------------------------
  const oneGame = {
    'pool table': (S, area) => {
      const pool = S.make('pool table', area), w = S.wide(pool), d = S.deep(pool), c = R.OBJECTS['pool table'].clear.front, mid = [(area.rect[0] + area.rect[2]) / 2, (area.rect[1] + area.rect[3]) / 2], spots = [];
      for (const t of [0, 1]) { const a = t ? d : w, b = t ? w : d; for (const x of range(area.rect[0] + a / 2, area.rect[2] - a / 2, 0.15)) for (const y of range(area.rect[1] + b / 2, area.rect[3] - b / 2, 0.15)) { const r = [x - a / 2 - c, y - b / 2 - c, x + a / 2 + c, y + b / 2 + c]; if (S.clear(r)) spots.push([x, y, t, Math.hypot(x - mid[0], y - mid[1]) + (S.ways.some((k) => over(k, r)) ? 3 : 0), r]); } }
      for (const [x, y, t, , r] of spots.sort((p, q) => p[3] - q[3]).slice(0, 12)) {
        const p = S.put(area, pool, x, y, t ? PI / 2 : 0, 0, { role: 'pool table' });
        if (!p) continue;
        S.keep.push(r); S.aim('the pool table', x, p.rect[1] - 0.6, p, 0.35);
        const lamp = S.L.roll('ceiling', 'tavern', { kind: ['billiard'] }, { h: Math.min(1, S.H - 2.2) }), f = S.L.fp(lamp);
        if (S.H - f.mx[2] >= 1.75) S.put(area, lamp, x, y, p.a, S.H - f.mx[2], { role: 'pool lamp', sure: true });
        return p;
      }
      return null;
    },
    'dartboard': (S, area) => {
      const sp = S.make('dartboard', area), wall = sp.kind === 'darts', z = wall ? 1.73 - (S.L.fp(sp).mn[2] + S.L.fp(sp).mx[2]) / 2 : 0, c = R.OBJECTS.dartboard.clear.front;
      // (the board's middle 1.73 m up, the thrower's lane before it, off the ways where it can be)
      for (const offWays of [true]) { const p = S.stand(area, S.shuffle(S.walls(area)), sp, { role: 'dartboard', front: c, frontWide: 0.9, hold: true, z, off: 0, offWays, hung: wall }); if (p) { S.aim('the dart line', (p.front[0] + p.front[2]) / 2, (p.front[1] + p.front[3]) / 2, p, 0.5); return p; } }
      return null;
    },
  };
  const wallGame = (obj) => (S, area) => {
    const sp = S.make(obj, area), wall = sp.kind === 'jukewall', p = S.stand(area, S.shuffle(S.walls(area)), sp, { role: obj, front: R.OBJECTS[obj].clear.front, z: wall ? 1.0 : 0, hung: wall, off: wall ? 0 : 0.03 });
    if (p) { S.keep.push(p.front); S.aim('the ' + obj, (p.front[0] + p.front[2]) / 2, (p.front[1] + p.front[3]) / 2, p, 0.4); }
    return p;
  };
  oneGame.jukebox = wallGame('jukebox'); oneGame.pinball = wallGame('pinball');
  oneGame.screen = (S, area) => {
    const sp = S.L.roll('screen', R.OBJECTS.screen.from[S.region].styles[0], { mount: ['wall'], sets: ['one'], content: [S.region === 'jp' ? 'karaoke' : 'sports'] }), f = S.L.fp(sp);
    return S.stand(area, S.shuffle(S.walls(area)).sort((a, b) => b.len - a.len), sp, { role: 'screen', z: Math.min(S.H - 0.15 - f.mx[2], 1.9), off: 0, hung: true, from: null });
  };
  const games = (S, area) => {
    area.layout = V.layoutsOf(S, area)[0];
    const got = [], add = (o) => { const p = oneGame[o](S, area); if (p) got.push(o); return p; };
    if (area.layout === 'table in the middle') add('pool table');
    add('dartboard'); if (!got.includes('pool table')) add('pool table');
    if (S.rnd() < 0.6) add('jukebox');
    for (let i = 0; i < 3; i++) if (!add('pinball')) break;
    if (!got.length) return 0;
    // (what floor is left: somewhere to stand a drink)
    const s = setsFor(S, area, true)[0], b = area.rect;
    for (const y of range(b[1] + 0.05, b[3] - s.d, 0.2)) for (const x of range(b[0] + 0.05, b[2] - s.w, 0.2)) if (openFor(S, b, [x, y, x + s.w, y + s.d], S.reg.sets)) s.put(x + s.w / 2, y + s.d / 2, 0);
    return got.length;
  };

  // ---- the staff's rooms and the restrooms ---------------------------------------------------------------
  // the room's walls in the order its layout fills them, the wall of its door last
  const wallOrder = (S, area, layout) => {
    const g = S.walls(area), door = S.plan.doors.find((d) => d.wall === 'inner' && (d.into === area.id || roomBeyond(S, d) === area.room)), at = door ? door.at : [0, 0], dist = (q) => { const m = S.at(q, (q.a + q.b) / 2, 0); return Math.hypot(m[0] - at[0], m[1] - at[1]); };
    const l = g.slice().sort((a, b) => b.len - a.len + (dist(b) - dist(a)) * 0.3), first = l[0], opp = { n: 's', s: 'n', w: 'e', e: 'w' };
    if (!first) return [];
    const second = /galley|both walls|facing/.test(layout) ? (q) => q.side === opp[first.side] : /^L$|corner/.test(layout) ? (q) => q.side !== opp[first.side] && q.side !== first.side : (q) => q.side === first.side;
    return [first, ...l.filter((q) => q !== first && second(q)), ...l.filter((q) => q !== first && !second(q))];
  };
  // the room a door is for (the one it was made into, whichever way it opens; else the one past it)
  const roomBeyond = (S, d) => { const a = d.into && S.plan.areas && S.plan.areas.find((q) => q.id === d.into); return a && a.room ? a.room : roomPast(S, d); };
  const roomPast = (S, d) => { const w = S.plan.walls[d.wi]; if (!w) return -1; const sw = w.x1 - w.x0 < w.y1 - w.y0, s = d.swing || 1, p = sw ? [d.at[0] + s * 0.3, d.at[1]] : [d.at[0], d.at[1] + s * 0.3]; return S.plan.rooms.findIndex((r, i) => i && p[0] > r.rect[0] && p[0] < r.rect[2] && p[1] > r.rect[1] && p[1] < r.rect[3]); };
  // a piece on a room's walls, its sizes tried largest first; its front stays reachable
  // (and everything already in the room, and its other doors, still got to: a walker 0.5 m wide)
  const reachIn = (S, area) => {
    // (on the very cells I.grid measures the finished place by)
    const st = 0.1, x0 = Math.floor(area.rect[0] / st) * st, y0 = Math.floor(area.rect[1] / st) * st, x1 = area.rect[2], y1 = area.rect[3], nx = Math.ceil((x1 - x0) / st), ny = Math.ceil((y1 - y0) / st), lo = (v) => Math.floor((v - 0.25) / st + 1e-9), hi = (v) => Math.ceil((v + 0.25) / st - 1e-9), i0 = Math.round(x0 / st), j0 = Math.round(y0 / st), doors = S.plan.doors.filter((d) => d.wall === 'inner' && (roomBeyond(S, d) === area.room || d.from === area.id));
    const step = (d) => { const w = S.plan.walls[d.wi], sw = w.x1 - w.x0 < w.y1 - w.y0, s = roomPast(S, d) === area.room ? d.swing || 1 : -(d.swing || 1); return sw ? [d.at[0] + s * 0.45, d.at[1]] : [d.at[0], d.at[1] + s * 0.45]; };
    const back = S.plan.doors.filter((d) => d.wall === 'back' && d.x > x0 && d.x < x1 && y1 > S.D - 0.01).map((d) => [d.x, S.D - 0.4]), goals = [...doors.map(step), ...back];
    if (!goals.length) return () => true;
    let was = [], base = null; // (all but the newest piece: the same while places for that one are tried)
    return (front) => {
      let free = new Uint8Array(nx * ny);
      const seen = new Uint8Array(nx * ny), q = [];
      // (the room's cells marked in one go, then each piece's taken out)
      const mark = (a0, b0, a1, b1, v) => { for (let j = Math.max(0, b0 - j0); j < Math.min(ny, b1 - j0); j++) for (let i = Math.max(0, a0 - i0); i < Math.min(nx, a1 - i0); i++) free[j * nx + i] = v; };
      const P = S.L.pieces.filter((p) => p.zone === area.room && p.z0 < 1.5 && !p.on && !p.flat), top = P.pop(), out = (p) => { for (const r of rectsOf(p)) mark(lo(r[0]), lo(r[1]), hi(r[2]), hi(r[3]), 0); };
      if (base && was.length === P.length && P.every((p, i) => p === was[i])) free = base.slice();
      else { mark(hi(area.rect[0]), hi(area.rect[1]), lo(x1), lo(y1), 1); P.forEach(out); was = P; base = free.slice(); }
      if (top) out(top);
      const near = (p, r) => { const l = [], jb = Math.min(ny - 1, Math.ceil((p[1] + r - y0) / st)), ib = Math.min(nx - 1, Math.ceil((p[0] + r - x0) / st)); for (let j = Math.max(0, Math.floor((p[1] - r - y0) / st) - 1); j <= jb; j++) for (let i = Math.max(0, Math.floor((p[0] - r - x0) / st) - 1); i <= ib; i++) if (free[j * nx + i] && Math.hypot(x0 + (i + 0.5) * st - p[0], y0 + (j + 0.5) * st - p[1]) < r) l.push(j * nx + i); return l; };
      for (const k of near(goals[0], 0.13)) { seen[k] = 1; q.push(k); }
      while (q.length) { const c = q.pop(), i = c % nx, j = (c - i) / nx; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + u, b = j + v, k = b * nx + a; if (a >= 0 && b >= 0 && a < nx && b < ny && free[k] && !seen[k]) { seen[k] = 1; q.push(k); } } }
      const c = [(front[0] + front[2]) / 2, (front[1] + front[3]) / 2];
      return goals.slice(1).every((g) => near(g, 0.13).some((k) => seen[k])) && [{ p: c, r: 0.3 }, ...S.plan.targets.filter((t) => t.of && t.of.zone === area.room)].every((t) => near(t.p, t.r - 0.05).some((k) => seen[k]));
    };
  };
  V.beyond = (plan, d) => roomBeyond({ plan }, d);
  const kit = (S, area, walls, obj, spec, o = {}) => {
    const reach = area.room ? reachIn(S, area) : null;
    for (const sp of [].concat(spec)) {
      const p = S.stand(area, walls, sp, Object.assign({ role: obj, front: (R.OBJECTS[obj] || { clear: { front: 0.6 } }).clear.front, in: area.rect, reach }, o));
      if (p) { p.must = !!o.must; const c = [(p.front[0] + p.front[2]) / 2, (p.front[1] + p.front[3]) / 2]; S.aim('the ' + obj, c[0], c[1], p, 0.35); return p; }
    }
    return null;
  };
  const sizes = (S, obj, area, fix, ws, more = {}, key = '') => ws.map((w) => S.make(obj, area, fix, Object.assign({ w }, more), key));
  const kitchen = (S, area) => {
    area.layout = V.layoutsOf(S, area)[0];
    const W = wallOrder(S, area, area.layout), must = { must: true }, door = S.plan.doors.find((d) => d.wall === 'inner' && roomBeyond(S, d) === area.room), near = door ? (p) => Math.hypot(p[0] - door.at[0], p[1] - door.at[1]) : null;
    // (a tiny one where food is served: the sink before anything, less floor before each)
    const tight = serves(S), reach0 = reachIn(S, area), hoodClear = (r) => { const q = S.L.pieces[S.L.pieces.length - 1].rect; return !S.swings.some((k) => over(k, [q[0] - 0.16, q[1] - 0.16, q[2] + 0.16, q[3] + 0.16])) && reach0(r); };
    if (tight) {
      for (const front of [0.8, 0.65]) for (const first of [['dish sink', [1.5]], ['cook line', [0.9, 0.7, 0.6]]]) for (const w0 of [W, W.slice().reverse()]) if (S.attempt(() => {
        const put = (o, ws, more) => kit(S, area, w0, o, sizes(S, o, area, o === 'worktable' ? { splash: ['splash'] } : null, ws, o === 'cook line' ? { d: 0.76 } : o === 'dish sink' ? { d: 0.6 } : o === 'worktable' ? { d: 0.61 } : o === 'reach-in' ? { d: 0.76 } : {}), Object.assign({ front, step: 0.05 }, must, o === 'cook line' ? { reach: hoodClear } : {}, more));
        for (const [o, ws] of [first, ...[['dish sink', [1.5]], ['cook line', [0.9, 0.7, 0.6]]].filter((q) => q[0] !== first[0]), ['reach-in', [0.8, 0.7]], ['worktable', [1.5, 1.2, 0.9, 0.76]]]) { const p = put(o, ws); if (!p) return false; if (o === 'cook line') { const h = S.L.roll('equipment', 'diner', { kind: ['hood'] }, { w: 1.2, d: 0.9 }); if (![0, 0.15, -0.15, 0.3, -0.3].some((e) => S.onWall(area, p.wallAt, p.u + e, h, { role: 'hood', off: 0, free: true }))) return false; } }
        return !!kit(S, area, w0, 'hand sink', S.make('hand sink', area), Object.assign({ from: near, front: 0.5, step: 0.05 }, must));
      })) { if (kit(S, area, W, 'worktable', sizes(S, 'worktable', area, { splash: ['splash'] }, [1.2, 0.76]), { front })) kit(S, area, W, 'reach-in', sizes(S, 'reach-in', area, null, [0.7]), { front }); racks(S, area, W, ['dishes', 'pantry', 'produce'], 'kitchen'); return true; }
      return false;
    }
    const range0 = kit(S, area, W, 'cook line', sizes(S, 'cook line', area, null, [1.2, 0.9, 0.7]), Object.assign({ reach: hoodClear }, must));
    if (range0) { const hood = S.L.roll('equipment', 'diner', { kind: ['hood'] }, { w: S.wide(range0.spec) + 0.3, d: 0.9 }); S.onWall(area, range0.wallAt, range0.u, hood, { role: 'hood', off: 0, sure: false, free: true, group: null }) || S.onWall(area, range0.wallAt, range0.u, S.size(hood, { w: 0.9 }), { role: 'hood', off: 0, free: true }); }
    kit(S, area, W, 'hand sink', S.make('hand sink', area), Object.assign({ from: near }, must));
    kit(S, area, W, 'dish sink', sizes(S, 'dish sink', area, null, [2.0, 1.7, 1.5]), must);
    kit(S, area, W, 'worktable', sizes(S, 'worktable', area, null, [1.8, 1.2, 0.9, 0.7]), must);
    kit(S, area, W, 'reach-in', sizes(S, 'reach-in', area, null, [1.4, 0.8]), must);
    if (kit(S, area, W, 'worktable', sizes(S, 'worktable', area, null, [1.5, 0.9]))) kit(S, area, W, 'reach-in', sizes(S, 'reach-in', area, null, [0.8]));
    racks(S, area, W, ['dishes', 'pantry', 'produce', 'cans'], 'kitchen');
    // (a deep one: a table to work at from both sides)
    const [x0, y0, x1, y1] = area.rect, t = S.make('worktable', area, null, { w: Math.min(1.8, Math.max(x1 - x0, y1 - y0) - 3.4) }), c = [(x0 + x1) / 2, (y0 + y1) / 2], tw = S.wide(t), td = S.deep(t), turn = y1 - y0 > x1 - x0, r = turn ? [c[0] - td / 2, c[1] - tw / 2, c[0] + td / 2, c[1] + tw / 2] : [c[0] - tw / 2, c[1] - td / 2, c[0] + tw / 2, c[1] + td / 2];
    if (S.clear([r[0] - 0.95, r[1] - 0.95, r[2] + 0.95, r[3] + 0.95], null, { in: area.rect })) S.put(area, t, c[0], c[1], turn ? PI / 2 : 0, 0, { role: 'prep table' });
    return true;
  };
  const racks = (S, area, W, goods, style, max = 12) => {
    const R0 = R.OBJECTS['storage rack'].from[S.region];
    let n = 0;
    for (let i = 0; i < max; i++) { const w = [1.5, 1.2, 0.9, 0.7].map((v) => S.L.rolled(R0.family, R0.styles.includes(style) ? style : R0.styles[0], { kind: ['wire'], goods: [goods[i % goods.length]] }, { w: v, d: 0.46 })); if (!kit(S, area, W, 'storage rack', w, { front: S.region === 'jp' ? 0.6 : 0.75 })) break; n++; }
    return n;
  };
  // the electrical panel, once: on a wall of a staff room, the floor before it kept (NEC 110.26); a place
  // with none has it on whatever wall is free, away from the door
  const panel = (S, area) => {
    if (S.L.pieces.some((p) => p.role === 'electrical panel')) return true;
    const jp = S.region === 'jp', big = !jp && S.W * S.D >= 100, front = 0.9, walls = S.walls(area).sort((a, b) => a.len - b.len);
    for (const [st, fix] of [[jp ? 'jp' : big ? 'us' : 'small', null], ['small', { disconnect: ['none'] }]]) {
      const sp = S.L.roll('panelbank', st, fix || undefined, { h: S.H }), p = S.stand(area, walls, sp, { role: 'electrical panel', front, frontWide: 0.76, off: 0, hold: true, ceil: true, offWays: !area.room, from: (q) => -Math.hypot(q[0] - S.plan.doors[0].x, q[1]) });
      if (p) { S.aim('the electrical panel', (p.front[0] + p.front[2]) / 2, (p.front[1] + p.front[3]) / 2, p, 0.35); return true; }
    }
    return false;
  };
  const storage = (S, area) => {
    area.layout = V.layoutsOf(S, area)[0];
    const W = wallOrder(S, area, area.layout), small = (area.rect[2] - area.rect[0]) * (area.rect[3] - area.rect[1]) < 3.2;
    // (a rack before anything; no closet: the mop sink stands here)
    const first = racks(S, area, W, ['bottles'], 'stockroom', 1);
    panel(S, area);
    if (!S.plan.areas.some((a) => a.kind === 'utility') && !small) kit(S, area, W, 'mop sink', S.make('mop sink', area));
    if (S.plan.areas.some((a) => a.kind === 'bar') && !small) kit(S, area, W, 'kegs', S.make('kegs', area));
    const n = first + racks(S, area, W, ['boxes', 'crates', 'cans', 'mixed', 'bottles'], 'stockroom');
    // (a big one: racks back to back down its middle too, room to walk all round them)
    const [x0, y0, x1, y1] = area.rect, along = x1 - x0 >= y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, walk = 0.8, run = (along ? x1 - x0 : y1 - y0) - 2 * (0.5 + walk), reach = reachIn(S, area), goods = S.shuffle(['boxes', 'crates', 'cans', 'mixed', 'bottles']);
    for (let len = run; len >= 0.9; len -= 0.3) if (S.attempt(() => {
      const k = Math.max(1, Math.ceil(len / 1.5)), w = Math.max(0.7, len / k), grp = 'racks ' + area.id;
      let r = null;
      for (let i = 0; i < k; i++) for (const s of [-1, 1]) {
        const sp = S.L.rolled('rack', 'stockroom', { kind: ['wire'], goods: [goods[(2 * i + (s + 1) / 2) % 5]] }, { w, d: 0.46 }), d = S.deep(sp) / 2 + 0.01, u = (i - (k - 1) / 2) * (w + 0.01);
        const p = S.put(area, sp, along ? cx + u : cx + s * d, along ? cy + s * d : cy + u, along ? (s < 0 ? 0 : PI) : s < 0 ? -PI / 2 : PI / 2, 0, { role: 'storage rack', group: grp });
        if (!p) return false;
        r = r ? boxOf([r, p.rect]) : p.rect;
      }
      const ring = [r[0] - walk, r[1] - walk, r[2] + walk, r[3] + walk];
      return S.clear(ring, grp, { in: area.rect }) && reach([r[0] - 0.45, r[1], r[0] - 0.35, r[3]]) && reach([r[2] + 0.35, r[1], r[2] + 0.45, r[3]]);
    })) break;
    if (!n) return kit(S, area, W, 'storage rack', [0.9, 0.7, 0.6].map((v) => S.L.roll('rack', 'stockroom', { kind: ['wire'], goods: ['bottles'] }, { w: v, d: 0.36 })), { front: 0.5, must: true });
    return n;
  };
  const office = (S, area) => {
    area.layout = V.layoutsOf(S, area)[0];
    const W = wallOrder(S, area, area.layout), dk = kit(S, area, area.layout === 'desk to the door' ? W.slice().reverse() : W, 'desk', sizes(S, 'desk', area, { gear: ['monitor', 'papers'] }, [1.5, 1.2]), { must: true });
    if (!dk) return false;
    const ch = S.L.roll('office', 'office', { kind: ['taskchair'] }), cf = S.L.fp(ch), g = dk.wallAt;
    dk.group = 'desk ' + area.id;
    S.put(area, ch, ...S.at(g, dk.u, 0.02 + S.deep(dk.spec) + cf.mx[1] - 0.12), g.ang + PI, 0, { role: 'desk chair', group: dk.group, in: area.rect });
    // (come to round the chair)
    S.plan.targets.filter((t) => t.of === dk).forEach((t) => (t.r = 0.8));
    kit(S, area, W, 'filer', S.L.roll('office', 'office', { kind: ['filer'], drawers: ['two', 'three', 'four'] })); kit(S, area, W, 'safe', S.L.roll('office', 'office', { kind: ['safe'] }));
    return true;
  };
  const utility = (S, area) => {
    area.layout = V.layoutsOf(S, area)[0];
    const W = wallOrder(S, area, area.layout), ok = kit(S, area, W, 'mop sink', S.make('mop sink', area), { must: true, front: 0.45 });
    kit(S, area, W, 'water heater', S.L.roll('utility', 'utility', { kind: ['heater'] })); kit(S, area, W, 'broom rack', S.L.roll('utility', 'utility', { kind: ['broomrack'] }), { front: 0.4 });
    return !!ok;
  };
  const restroom = (S, area) => {
    const { L } = S, W = wallOrder(S, area, (area.layout = V.layoutsOf(S, area)[0])), m2 = (area.rect[2] - area.rect[0]) * (area.rect[3] - area.rect[1]), door = S.plan.doors.find((d) => d.wall === 'inner' && roomBeyond(S, d) === area.room), jp = S.region === 'jp';
    const far = door ? (p) => -Math.hypot(p[0] - door.at[0], p[1] - door.at[1]) : null;
    // (a busy place's: stalls in a row, a basin to every two)
    if (m2 >= 7 && !jp) {
      const st = S.make('toilet', null, { kind: ['stall'] }, { w: 0.95, d: 1.5 }), tl = S.make('toilet', null, { flush: ['valve'] });
      // (fewer stalls where a basin finds no room beside them)
      for (const most of [4, 3, 2, 1]) if (S.attempt(() => {
      let k = 0;
      for (const g of W) { for (let u = g.a + 0.5; u <= g.b - 0.48 && k < most; ) { const p = S.onWall(area, g, u, st, { role: 'stall', off: 0, in: area.rect }); if (p && S.clear(S.rect(g, u - 0.45, u + 0.45, 1.5, 2.4), null, { in: area.rect })) { p.front = S.rect(g, u - 0.45, u + 0.45, 1.5, 2.4); S.keep.push(p.front); S.onWall(area, g, u, tl, { role: 'toilet', off: 0, on: p, sure: true }); S.aim('a stall', ...S.at(g, u, 1.95), p, 0.35); k++; u += S.wide(st) + 0.01; } else { if (p) L.pieces.pop(); u += 0.1; } } if (k) break; }
      if (k) { let b = 0; for (let i = 0; i < Math.max(1, Math.ceil(k / 2)); i++) if (basin(S, area, W)) b++; return b > 0; }
      return false;
      })) return true;
    }
    for (const f of [0.6, 0.45, 0.3]) {
      const ok = S.attempt(() => {
        const t = kit(S, area, [W].flat(), 'toilet', S.make('toilet', null, jp ? { flush: ['tank'], seat: ['washlet'] } : {}), { must: true, front: f, off: 0, step: 0.05, from: far });
        return t && basin(S, area, W, f) && t;
      });
      if (ok) {
        S.keep.push(ok.front);
        if (!jp) { const gb = L.roll('restroom', R.OBJECTS.toilet.from.us.styles[0], { kind: ['grabbars'] }, { w: 0.9 }); S.stand(area, S.walls(area).filter((g) => g.side !== ok.wallAt.side), gb, { role: 'grab bar', off: 0, from: (p) => Math.hypot(p[0] - (ok.rect[0] + ok.rect[2]) / 2, p[1] - (ok.rect[1] + ok.rect[3]) / 2) }); }
        return true;
      }
    }
    return false;
  };
  // Japan's smallest restrooms: a hand basin in a corner of the room (made for the corner on its right)
  const cornerBasin = (S, area, W, front) => {
    const reach = reachIn(S, area), sp = S.make('washbasin', null, { basin: ['corner'] }, { w: 0.34 }), w = S.wide(sp), [X0, Y0, X1, Y1] = area.rect;
    for (const g of W) {
      const u = g.sgn > 0 ? g.b - w / 2 : g.a + w / 2, end = g.sgn > 0 ? g.b : g.a, c = S.at(g, end, 0);
      if (Math.min(Math.abs(c[0] - X0), Math.abs(c[0] - X1)) > 0.03 || Math.min(Math.abs(c[1] - Y0), Math.abs(c[1] - Y1)) > 0.03) continue;
      const p = S.onWall(area, g, u, sp, { role: 'washbasin', off: 0, in: area.rect }); if (!p) continue;
      const r = S.rect(g, u - w / 2, u + w / 2, w + 0.02, w + 0.02 + Math.min(front, 0.45));
      if (S.clear(r, p.group, { in: area.rect, own: area.id }) && reach(r)) { p.front = r; p.wallAt = g; p.u = u; p.must = true; S.aim('the washbasin', (r[0] + r[2]) / 2, (r[1] + r[3]) / 2, p, 0.35); return p; }
      S.L.pieces.pop();
    }
    return null;
  };
  const basin = (S, area, W, front = 0.6) => {
    const jp = S.region === 'jp', specs = [S.make('washbasin', null, { basin: ['wall', 'pedestal'] }, { w: 0.5 }), S.L.roll('restroom', 'konbini', { kind: ['lavatory'], basin: ['wall'] }, { w: 0.4 })];
    if (jp) specs.reverse();
    const b = [jp ? 0.1 : 0.22, 0.05].reduce((got, gap) => got || kit(S, area, W, 'washbasin', specs, { must: true, front, off: 0, step: 0.05, gap }), null) || (jp ? cornerBasin(S, area, W, front) : null);
    if (!b) return null;
    if (b.spec.basin === 'corner') { S.keep.push(b.front); return b; } // (no wall over it for a mirror)
    const mr = S.L.roll('restroom', S.region === 'jp' ? 'konbini' : 'diner', { kind: ['mirror'] }, { w: 0.5, h: 1.85 });
    S.onWall(area, b.wallAt, b.u, mr, { role: 'mirror', off: 0, on: b, free: true });
    S.keep.push(b.front);
    // (soap and towels within reach of it)
    const ds = S.L.roll('restroom', jp ? 'konbini' : 'diner', { kind: ['dispensers'] }), hw = S.wide(b.spec) / 2 + S.wide(ds) / 2 + 0.06;
    for (const s of S.shuffle([-1, 1])) { const u = b.u + s * hw, g = b.wallAt; if (u - S.wide(ds) / 2 < g.a + 0.02 || u + S.wide(ds) / 2 > g.b - 0.02 || S.leaves.some((k) => over(k, S.rect(g, u - S.wide(ds) / 2, u + S.wide(ds) / 2, 0, 0.3)))) continue; if (S.onWall(area, g, u, ds, { role: 'dispensers', off: 0, hung: true, free: true })) break; }
    return b;
  };
  // waiting and hostess: a bench by the door, a stand facing it
  // (where the place's own seats are padded benches, those it waits on are too)
  const bench = (S, area) => ((S.mood.objects || {}).banquette ? S.make('banquette', area, { kind: ['run'] }, { w: S.region === 'jp' ? 1.2 : 1.6, d: 0.6 }, 'wait') : S.make('waiting bench', area));
  const waiting = (S, area) => { area.layout = V.layoutsOf(S, area)[0]; let n = 0; for (let i = 0; i < 4; i++) { const p = S.stand(area, S.walls(area, false), bench(S, area), { role: 'waiting bench', front: 0.6, atWindow: true }); if (!p) break; S.keep.push(p.front); S.aim('a bench', (p.front[0] + p.front[2]) / 2, (p.front[1] + p.front[3]) / 2, p, 0.35); n++; } return n; };
  const hostess = (S, area) => {
    area.layout = V.layoutsOf(S, area)[0];
    const sp = S.make('host stand', area), d = S.plan.doors[0], spots = [];
    for (const x of range(area.rect[0] + 0.4, area.rect[2] - 0.4, 0.15)) for (const y of range(area.rect[1] + 0.5, area.rect[3] - 0.5, 0.15)) spots.push([x, y, Math.hypot(x - d.x, y - 1.8)]);
    for (const [x, y] of spots.sort((a, b) => a[2] - b[2])) { const p = S.put(area, sp, x, y, 0, 0, { role: 'host stand', gap: 0.5 }); if (p) { S.aim('the host stand', x, p.rect[1] - 0.45, p, 0.35); return p; } }
    return null;
  };

  // ---- karaoke rooms, stages, clubs ------------------------------------------------------------------------
  // the wall a laid-on area stands at, u its middle: {g, u, len, deep}
  const insetWall = (S, a) => {
    const side = { left: 'w', right: 'e', back: 's' }[a.wall], g = S.walls(a, false).filter((q) => q.side === side).sort((p, q) => q.len - p.len)[0];
    if (!g) return null;
    const lo = a.rect[g.ax ? 0 : 1], hi = a.rect[g.ax ? 2 : 3];
    return { g, u: (lo + hi) / 2, lo, hi, len: hi - lo, deep: a.rect[g.ax ? 3 : 2] - a.rect[g.ax ? 1 : 0] };
  };
  // turned to look along the wall, s: toward its + or its -
  const along = (g, s) => { const f = g.ax ? [s, 0] : [0, s]; return Math.atan2(f[0], -f[1]); };
  // is it all still got to, from the front door?
  const reached = (S, ps) => { const reach = I.flood(I.grid(S.plan), S.plan.doors[0]); return ps.every((p) => reach(p[0], p[1], p[2] || 0.3)); };
  // hung from the ceiling, over the ways and what stands there, clear of what hangs there
  S0.hang = (S, area, spec, x, y, a, role) => {
    const f = S.L.fp(spec), z = S.H - f.mx[2];
    if (z + f.mn[2] < 2.02) return null;
    const p = S.put(area, spec, x, y, a, z, { role, free: true, ceil: true, in: area.room ? area.rect : null });
    if (p && S.L.pieces.some((q) => q !== p && q.z1 > p.z0 && q.z0 < p.z1 && over(q.rect, p.rect, 0.05))) { S.L.pieces.pop(); return null; }
    if (p) p.hung = true;
    return p;
  };
  // a counter with room behind it for the staff, the public before it; rail: what stands on the wall
  // behind (a coat check's), or null
  // (the ways before it don't hold it: they are routed again round it)
  const desk = (S, area, rail) => { const ways = S.ways; S.ways = []; if (desk1(S, area, rail)) return true; S.ways = ways; return false; };
  const desk1 = (S, area, rail) => {
    const { plan, L } = S, door = plan.doors[0], at = (g, u) => { const p = S.at(g, u, 1); return Math.hypot(p[0] - door.x, p[1] - 0.5); }, layout = (area.layout = V.layoutsOf(S, area)[0]);
    const size0 = rail ? 1.8 : Math.min(3.4, 1.3 + (S.W * S.D) / 90), walls = S.walls(area, false).filter((g) => g.len > 1.25), facing = /facing/.test(layout), rank = (g) => (facing ? (g.side === 's' ? 0 : 1) : g.side === 's' ? 1 : 0) + (g.side === 'n' ? 3 : 0);
    walls.sort((a, b) => rank(a) - rank(b) || b.len - a.len);
    const gw = S.region === 'jp' ? 0.57 : 0.64;
    for (const [aisle, front] of [[0.95, 1.0], [0.8, 0.9], [0.7, 0.75]]) for (const len of [size0, size0 * 0.8, 1.5, 1.25]) for (const g of walls) {
      const lo = area.rect[g.ax ? 0 : 1], hi = area.rect[g.ax ? 2 : 3], ln = Math.max(1.2, len), us = range(Math.max(g.a - 0.4, lo + ln / 2 + 0.02), Math.min(g.b + 0.4, hi - ln / 2 - 0.02), 0.15).sort((a, b) => at(g, a) - at(g, b));
      for (const u of us.filter((v, i) => i % 2 === 0)) {
        const ok = S.attempt(() => {
          let v = 0.02;
          if (rail) { const r = S.onWall(area, g, u, S.make('coat rail', area, null, { w: Math.min(2.2, ln + 0.3), d: 0.5, h: Math.min(2.3, S.H - 0.1) }), { role: 'coat rail', off: 0 }); if (!r) return false; r.must = true; v = S.deep(r.spec); }
          const sp = S.make('reception counter', area, null, { length: ln, depth: 0.62 }), f = L.fp(sp), v0 = v + aisle, w = S.wide(sp), c = S.put(area, sp, ...S.at(g, u, v0 + f.mx[1]), g.ang, 0, { role: 'reception counter', in: [Math.max(0, area.rect[0] - 0.25), Math.max(0, area.rect[1] - 0.25), Math.min(S.W, area.rect[2] + 0.25), Math.min(S.D, area.rect[3] + 0.25)] });
          if (!c) return false;
          c.must = true;
          const vF = v0 + S.deep(sp), strip = S.rect(g, u - w / 2, u + w / 2, v + 0.02, v0 - 0.02), pub = S.rect(g, u - w / 2, u + w / 2, vF + 0.02, vF + front);
          if (!S.clear(strip) || !S.clear(pub)) return false;
          const gap = [[u - w / 2 - gw, u - w / 2 - 0.02], [u + w / 2 + 0.02, u + w / 2 + gw]].map(([p, q]) => [S.rect(g, p, q, v0 - 0.6, vF), S.at(g, (p + q) / 2, vF + 0.4)]).find(([r, m]) => S.clear(r) && S.clear([m[0] - 0.25, m[1] - 0.25, m[0] + 0.25, m[1] + 0.25]));
          if (!gap) return false;
          S.keep.push(pub, gap[0], strip); plan.mouths.push(gap[1]); plan.staff.push(S.rect(g, u - w / 2, u + w / 2, 0, vF));
          const t = [[...S.at(g, u, v + aisle / 2), 0.35], [...S.at(g, u, vF + 0.45), 0.35]];
          S.aim('behind the counter', t[0][0], t[0][1], c, 0.35); S.aim('the counter', t[1][0], t[1][1], c, 0.35);
          if (!reached(S, t)) return false;
          // (a way kept to its open end, round it)
          const solid = L.pieces.filter((p) => !p.zone && !p.flat && p.z0 < 1.5).flatMap((p) => rectsOf(p)), ways = C.ways(Object.assign({}, plan), solid.concat(plan.staff), plan.mouths);
          if (!ways) return false;
          S.ways = ways;
          return true;
        });
        if (ok) return true;
      }
    }
    return false;
  };
  const frontDesk = (S, area) => {
    if (!desk(S, area, false)) return false;
    // (a line of light over the counter)
    const c = S.L.pieces.find((p) => p.role === 'reception counter' && p.area === area.id);
    if (c && S.mood.gel) S0.hang(S, area, S.make('party lights', area, { kind: ['tube'] }, { w: Math.max(1.2, Math.min(2.4, S.wide(c.spec))), h: 0.4 }), (c.rect[0] + c.rect[2]) / 2, (c.rect[1] + c.rect[3]) / 2, c.a, 'party lights');
    benches(S, area, 1 + Math.floor(((area.rect[2] - area.rect[0]) * (area.rect[3] - area.rect[1])) / 14)); return true; };
  const coatCheck = (S, area) => desk(S, area, true);
  const benches = (S, area, max) => { let n = 0; for (; n < max; n++) { const p = S.stand(area, S.shuffle(S.walls(area, false)), bench(S, area), { role: 'waiting bench', front: 0.6, atWindow: true, offWays: true }); if (!p) break; S.keep.push(p.front); S.aim('a bench', (p.front[0] + p.front[2]) / 2, (p.front[1] + p.front[3]) / 2, p, 0.35); } return n; };
  const drinks = (S, area) => {
    area.layout = V.layoutsOf(S, area)[0];
    const q = insetWall(S, area); if (!q) return false;
    const p = S.onWall(area, q.g, q.u, S.make('drink machine', area, null, { w: Math.max(1.2, Math.min(2.4, q.len - 0.06)), d: 0.6 }), { role: 'drink machine' }) || S.onWall(area, q.g, q.u, S.make('drink machine', area, null, { w: 1.2, d: 0.6 }), { role: 'drink machine', in: [q.g.ax ? area.rect[0] - 0.12 : area.rect[0] - 0.1, area.rect[1] - 0.12, area.rect[2] + 0.12, area.rect[3] + 0.12] });
    if (!p) return false;
    p.must = true; S.aim('the drink machine', ...S.at(q.g, q.u, S.deep(p.spec) + 0.45), p, 0.35);
    return true;
  };
  // the inches a flat screen may be to hang in w across and h high
  const inches = (w, h) => [75, 65, 55, 50, 43, 40, 36, 32].filter((d) => d * 0.0254 * 0.9 < w && d * 0.0254 * 0.53 < h);
  const songScreen = (S, area, g, u, w, z0) => {
    for (const size of inches(w, S.H - 0.12 - z0)) {
      const sp = S.L.rolled('screen', S.region === 'jp' ? 'snackbar' : 'pub', { mount: ['wall'], sets: ['one'], content: ['karaoke'] }, { size }), f = S.L.fp(sp), h = f.mx[2] - f.mn[2], z = Math.max(z0, Math.min(1.55 - h / 2 + 0.25, S.H - 0.12 - h)) - f.mn[2];
      const p = S.onWall(area, g, u, sp, { role: 'screen', z, off: 0, hung: true, free: true });
      if (p) return p;
    }
    return null;
  };
  // a stage: a low deck where there is room for one, the microphone at its front, the words on a screen
  // behind, a speaker at an end or both
  const stage = (S, area) => {
    const { plan, L } = S, q = insetWall(S, area); if (!q) return false;
    area.layout = Math.abs(q.u - (q.g.a + q.g.b) / 2) < 0.6 ? 'middle of the wall' : 'in the corner';
    const { g, u, len, deep } = q, look = S.shuffle(['stack', 'column', 'tripod']);
    for (const raised of len >= 1.7 && S.rnd() < 0.8 ? [true, false] : [false]) for (const two of len >= 2.3 ? [true, false] : [false]) if (S.attempt(() => {
      let dk = null, z = 0;
      if (raised) { const sp = S.make('stage', area, null, { w: Math.min(4.8, len - 0.02), d: deep - 0.03 }); dk = S.onWall(area, g, u, sp, { role: 'stage', off: 0.01 }); if (!dk) return false; z = sp.h; dk.must = true; }
      const on = dk ? { on: dk } : {}, sk = S.make('speaker stack', area, { look: [len < 2.1 ? 'column' : look[0]] }), sw = S.wide(sk), room = [];
      for (const e of two ? [-1, 1] : [S.rnd() < 0.5 ? -1 : 1]) { const p = S.onWall(area, g, u + e * (len / 2 - sw / 2 - 0.05), sk, Object.assign({ role: 'speaker stack', z, off: 0.05 }, on)); if (!p) return false; p.must = true; room.push(e); }
      const free = len - (sw + 0.1) * room.length, mid = u - (room.length === 1 ? (room[0] * (sw + 0.1)) / 2 : 0), mc = S.make('mic stand', area), mt = S.put(area, mc, ...S.at(g, mid, deep - 0.45), g.ang, z, Object.assign({ role: 'mic stand' }, on));
      if (!mt) return false;
      mt.must = true;
      const sc = songScreen(S, area, g, mid, free, z + 1.15) || songScreen(S, area, g, mid, len, 2.15);
      if (!sc) return false;
      S.aim('the stage', ...S.at(g, u, deep + 0.4), mt, 0.4);
      return true;
    })) {
      if (S.rnd() < ((S.def.extras || {})['party lights'] || 0.6)) S0.hang(S, area, S.make('party lights', area, { kind: ['cluster'] }), ...S.at(g, u, deep * 0.75), 0, 'party lights');
      return true;
    }
    return false;
  };
  // the karaoke host's desk, the host at the wall behind it; the DJ's, on a riser where it is deep
  const manned = (obj, dims, riser) => (S, area) => {
    const q = insetWall(S, area); if (!q) return false;
    area.layout = V.layoutsOf(S, area)[0];
    const { g, u, len, deep } = q;
    for (const up of riser && deep >= 1.7 && S.rnd() < 0.6 ? [true, false] : [false]) for (const w of dims(len)) if (S.attempt(() => {
      let dk = null, z = 0;
      if (up) { const sp = S.make('stage', area, null, { w: Math.min(4.8, len - 0.02), d: deep - 0.03, h: 0.2 }); dk = S.onWall(area, g, u, sp, { role: 'riser', off: 0.01 }); if (!dk) return false; dk.must = true; z = sp.h; }
      const sp = S.make(obj, area, null, { w }), f = S.L.fp(sp), p = S.put(area, sp, ...S.at(g, u, deep - 0.06 + f.mn[1]), g.ang, z, Object.assign({ role: obj }, dk ? { on: dk } : {}));
      if (!p) return false;
      p.must = true; S.aim('the ' + obj, ...S.at(g, u, deep + 0.4), p, 0.45);
      return true;
    })) return true;
    return false;
  };
  const hostDesk = manned('host desk', (len) => [Math.min(1.6, len - 0.1), 1.1, 0.7], false), djBooth = manned('dj desk', (len) => [Math.min(2.6, len - 0.3), 1.5], true);
  // the floor to dance on: speakers in its corners, the DJ's end first, colored light over it, sometimes
  // a floor of lit tiles
  const dance = (S, area) => {
    const { L, plan } = S, [x0, y0, x1, y1] = area.rect, m2 = (x1 - x0) * (y1 - y0), dj = plan.areas.find((a) => a.on === area.id && a.kind === 'dj booth'), c = dj ? [(dj.rect[0] + dj.rect[2]) / 2, (dj.rect[1] + dj.rect[3]) / 2] : [(x0 + x1) / 2, y1];
    area.layout = dj && /left|right/.test(dj.wall) === x1 - x0 > y1 - y0 ? 'round the DJ' : 'along the DJ';
    const sk = S.make('speaker stack', area, { look: [m2 < 24 ? 'column' : S.pick(['stack', 'stack', 'column'])] }), want = m2 < 32 ? 2 : m2 < 75 ? 4 : 6, near = (p) => Math.hypot(p[0] - c[0], p[1] - c[1]);
    let n = 0;
    // (either side of the DJ, then the corners)
    const spots = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].sort((a, b) => near(a) - near(b));
    if (dj) { const up = dj.wall !== 'back', g = 0.5; spots.unshift(...(up ? [[c[0], dj.rect[1] - g], [c[0], dj.rect[3] + g]] : [[dj.rect[0] - g, c[1]], [dj.rect[2] + g, c[1]]])); }
    for (const t of spots) { if (n >= want) break; if (S.attempt(() => { const p = S.stand(area, S.walls(area), sk, { role: 'speaker stack', front: 0.5, from: (q) => Math.hypot(q[0] - t[0], q[1] - t[1]) }); if (!p || Math.hypot(p.x - t[0], p.y - t[1]) > 1.6 || L.pieces.some((q) => q !== p && q.role === 'speaker stack' && Math.hypot(q.x - p.x, q.y - p.y) < 1.7)) return false; p.must = !n; return true; })) n++; }
    if (!n) {
      // (no wall for one: it stands at a corner of the floor, turned to its middle)
      const w = S.wide(sk) / 2 + 0.1, mid = [(x0 + x1) / 2, (y0 + y1) / 2];
      let p = S.stand(area, S.walls(area), sk, { role: 'speaker stack', front: 0.4, from: near });
      for (const [i, q] of spots.slice(-4).entries()) { if (p && i) break; const x = q[0] < mid[0] ? q[0] + w : q[0] - w, y = q[1] < mid[1] ? q[1] + w : q[1] - w, f = y < mid[1] ? [0, 1] : [0, -1]; p = p || S.put(area, sk, x, y, Math.atan2(f[0], -f[1]), 0, { role: 'speaker stack' }); }
      if (!p) return false;
      p.must = true;
    }
    if (S.rnd() < (S.mood.glow || 0)) {
      const all = [x0 + 0.5, y0 + 0.5, x1 - 0.5, y1 - 0.5]; if (dj) { const r = dj.rect; if (dj.wall === 'left') all[0] = Math.max(all[0], r[2] + 0.3); else if (dj.wall === 'right') all[2] = Math.min(all[2], r[0] - 0.3); else all[3] = Math.min(all[3], r[1] - 0.3); }
      const w = Math.min(6, Math.floor((all[2] - all[0] - 0.1) / 0.6) * 0.6) + 0.1, d = Math.min(6, Math.floor((all[3] - all[1] - 0.1) / 0.6) * 0.6) + 0.1;
      // (clear of the speakers: a tile smaller each way till it is)
      for (let k = 0; k < 4 && w - k * 0.6 > 1.7 && d - k * 0.6 > 1.7; k++) { const p = S.put(area, S.make('lit floor', area, null, { w: w - k * 0.6, d: d - k * 0.6 }), (all[0] + all[2]) / 2, (all[1] + all[3]) / 2, 0, 0, { role: 'lit floor', free: true }); if (!p) break; if (!L.pieces.some((q) => q !== p && q.z0 < 0.1 && rectsOf(q).some((r) => over(r, p.rect)))) break; L.pieces.pop(); }
    }
    const lampA = S.make('dance floor lights', area, { kind: ['bar'] }, null, 'a'), lampB = S.make('dance floor lights', area, { kind: [S.pick(['head', 'cluster'])] }, null, 'b'), nx = Math.max(1, Math.round((x1 - x0) / 2.4)), ny = Math.max(1, Math.round((y1 - y0) / 2.4)), turn = x1 - x0 < y1 - y0 ? 0 : PI / 2;
    const ball = S.rnd() < ((S.def.extras || {})['disco ball'] || 0) ? S0.hang(S, area, S.make('disco ball', area, null, { w: m2 > 40 ? 0.55 : 0.4, d: m2 > 40 ? 0.55 : 0.4, h: 0.75 }), (x0 + x1) / 2, (y0 + y1) / 2, 0, 'disco ball') : null;
    let k = 0;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (const e of [0, 0.5, -0.5]) if (S0.hang(S, area, (i + j) % 2 ? lampB : lampA, x0 + ((x1 - x0) * (i + 0.5)) / nx + e, y0 + ((y1 - y0) * (j + 0.5)) / ny, turn, 'dance floor lights')) { k++; break; }
    S.aim('the dance floor', (x0 + x1) / 2, (y0 + y1) / 2, null, 0.6);
    return k > 0 || (ball && 0);
  };

  // ---- benches along walls ------------------------------------------------------------------------------------
  // a run or a corner of the area's banquette, by its floor: r, the back's side s
  const TO = { s: [0, -1], n: [0, 1], w: [1, 0], e: [-1, 0] };
  const padded = (S, area, key, kind, r, back, group) => {
    const f = TO[back], a = Math.atan2(f[0], -f[1]), long = back === 'n' || back === 's' ? r[2] - r[0] : r[3] - r[1], d = back === 'n' || back === 's' ? r[3] - r[1] : r[2] - r[0], base = S.make('banquette', area, { kind: ['run'] }, null, key);
    const sp = Object.assign({}, base, { kind, w: +(kind === 'corner' ? d : long).toFixed(3), d: +d.toFixed(3) });
    const p = S.put(area, sp, (r[0] + r[2]) / 2, (r[1] + r[3]) / 2, a, 0, { role: 'banquette', group, atWindow: true });
    if (p) p.must = false;
    return p;
  };
  // the longest stretch along a side of a rect that is clear floor, d deep: [lo, hi] or null
  const stretch = (S, F0, back, lo, hi, d, least = 0.7) => {
    let best = null, a = null;
    const cell = (u) => (back === 's' ? [u, F0[3] - d, u + 0.05, F0[3]] : back === 'n' ? [u, F0[1], u + 0.05, F0[1] + d] : back === 'w' ? [F0[0], u, F0[0] + d, u + 0.05] : [F0[2] - d, u, F0[2], u + 0.05]);
    for (let u = lo; u <= hi + 1e-6; u += 0.05) { const ok = u + 0.05 <= hi + 1e-6 && S.clear(cell(u), null, { ways: true }); if (ok && a == null) a = u; if (!ok && a != null) { if (u - a >= least - 1e-6 && (!best || u - a > best[1] - best[0])) best = [+a.toFixed(3), +u.toFixed(3)]; a = null; } }
    return best;
  };
  const OPP = { n: 's', s: 'n', w: 'e', e: 'w' }, RIGHTOF = { s: 'e', e: 'n', n: 'w', w: 's' }; // (a corner's second back: the side to its right as it faces the room)
  const cornerAt = (F0, p, q, d) => { const has = (s) => p === s || q === s; return [has('w') ? F0[0] : F0[2] - d, has('n') ? F0[1] : F0[3] - d, has('w') ? F0[0] + d : F0[2], has('n') ? F0[1] + d : F0[3]]; };
  // benches along these sides of a rect, joined at the corners they share. F0: the clear floor between
  // the walls; end: how much of a side (from its wall opposite `far`) stays open. Returns the seats
  const seatRound = (S, area, F0, sides, d, key, group, far = null, end = 0) => {
    const corners = [], got = [];
    for (const p of sides) { const q = RIGHTOF[p]; if (!sides.includes(q)) continue; const r = cornerAt(F0, p, q, d); if (S.clear(r, null, { ways: true })) corners.push([p, q, r]); }
    for (const s of sides) {
      const ax = s === 'n' || s === 's'; let lo = F0[ax ? 0 : 1], hi = F0[ax ? 2 : 3];
      for (const c of sides) if (c !== s && c !== OPP[s]) { if (c === 'w' || c === 'n') lo += d; else hi -= d; }
      if (far && s !== far && s !== OPP[far]) { if (far === 's' || far === 'e') lo += end; else hi -= end; }
      const u = stretch(S, F0, s, lo, hi, d); if (!u) continue;
      // (a run up to 4.8 m; two alike past that)
      const n = Math.ceil((u[1] - u[0]) / 4.8 - 1e-6), w = Math.floor(((u[1] - u[0]) / n) * 20 + 1e-6) / 20, from = corners.some((c) => (c[0] === s || c[1] === s) && Math.abs((s === 'n' || s === 's' ? c[2][0] : c[2][1]) - u[1]) < 0.06) ? u[1] - n * w : u[0];
      for (let i = 0; i < n; i++) { const a = from + i * w, r = s === 's' ? [a, F0[3] - d, a + w, F0[3]] : s === 'n' ? [a, F0[1], a + w, F0[1] + d] : s === 'w' ? [F0[0], a, F0[0] + d, a + w] : [F0[2] - d, a, F0[2], a + w]; const p = padded(S, area, key, 'run', r, s, group); if (p) got.push(p); }
    }
    // (a corner only where a run meets it)
    const by = (c) => got.filter((p) => over(p.rect, c[2], 0.07)).length;
    for (const c of corners) if (by(c)) padded(S, area, key, 'corner', c[2], c[0], group);
    return got;
  };
  // ---- a room to sing in: the screen and the machine on one wall, benches round the others, low tables ----------
  const singing = (S, area) => {
    const { L, plan } = S, walls = S.walls(area), [x0, y0, x1, y1] = area.rect, face = (s, v) => { const l = walls.filter((g) => g.side === s); return l.length ? l.sort((a, b) => b.len - a.len)[0].base : v; };
    const F0 = [face('w', x0) + 0.01, face('n', y0) + 0.01, face('e', x1) - 0.01, face('s', y1) - 0.01], w = F0[2] - F0[0], d = F0[3] - F0[1], m2 = w * d, jp = S.region === 'jp', door = plan.doors.find((q) => q.wall === 'inner' && roomBeyond(S, q) === area.room);
    const turn = (S.roomNo = (S.roomNo || 0) + 1), key = 'room ' + (turn % 3), bd = Math.min(w, d) < 2.0 ? 0.56 : 0.62, layouts = V.layoutsOf(S, area), group = 'seats ' + area.id;
    const looks = m2 < 6 ? ['tower', 'cart'] : ['tower', 'cart', 'console'], look = looks[(turn + (S.def.id.length % 3)) % looks.length], sidesOf = { U: (s) => [OPP[s], RIGHTOF[s], OPP[RIGHTOF[s]]], L: (s, e) => [OPP[s], e ? RIGHTOF[s] : OPP[RIGHTOF[s]]], facing: (s) => [RIGHTOF[s], OPP[RIGHTOF[s]]], 'one side': (s, e) => [[OPP[s]], [RIGHTOF[s]], [OPP[RIGHTOF[s]]]][e] };
    // (a big one: benches round three of its walls before anything less)
    if (m2 > 14 && layouts.includes('U')) layouts.sort((a, b) => (b === 'U') - (a === 'U') || (b === 'facing') - (a === 'facing'));
    const least = m2 < 5 ? 2 : m2 < 9 ? 3 : 4, reach = reachIn(S, area), tw = 0.5;
    const across = (s) => (s === 'n' || s === 's' ? w : d);
    const tryOne = (kind, s, e, lk, slack) => S.attempt(() => {
      const wide = across(s), deep = s === 'n' || s === 's' ? d : w, sides = sidesOf[kind](s, e), flank = sides.filter((q) => q !== OPP[s]).length, back = sides.includes(OPP[s]);
      if (flank && wide < flank * bd + tw + 0.3) return false;
      const gs = walls.filter((g) => g.side === s && g.len >= 0.55); if (!gs.length) return false;
      const sp = S.make('karaoke machine', area, { look: [lk] }, null, lk), mw = S.wide(sp);
      let p = null;
      for (const at of S.shuffle([0.5, 0.18, 0.82])) { const u0 = F0[s === 'n' || s === 's' ? 0 : 1] + wide * at; p = S.stand(area, gs, sp, { role: 'karaoke machine', front: 0.5, step: 0.1, reach, in: area.rect, from: (q) => Math.abs((s === 'n' || s === 's' ? q[0] : q[1]) - u0) }); if (p) break; }
      if (!p) return false;
      p.must = true;
      const n0 = S.keep.length; S.keep.push(p.front);
      const c = [(p.front[0] + p.front[2]) / 2, (p.front[1] + p.front[3]) / 2]; S.aim('the karaoke machine', c[0], c[1], p, 0.35);
      const seats = seatRound(S, area, F0, sides, bd, key, group, s, Math.min(0.6, deep * 0.2)), people = seats.reduce((v, q) => v + q.seats.length, 0);
      if (people < Math.max(1, least - slack) || (flank === 2 && new Set(seats.map((q) => q.a)).size < sides.length)) return false;
      // (the words over the machine, or beside it: as large as the wall takes)
      const g = p.wallAt, mid = (g.a + g.b) / 2;
      const sc = songScreen(S, area, g, mid, g.len - 0.1, p.z1 + 0.1) || songScreen(S, area, g, p.u, g.len - 0.1, p.z1 + 0.08) || songScreen(S, area, g, mid, g.len, 1.65);
      if (!sc) return false;
      // (tables along the benches, a step from them, the way to the machine left open; one row down the
      // middle where both sides reach it)
      const fl = [F0[0] + (sides.includes('w') ? bd : 0), F0[1] + (sides.includes('n') ? bd : 0), F0[2] - (sides.includes('e') ? bd : 0), F0[3] - (sides.includes('s') ? bd : 0)], gap = 0.3, sideOf = (q) => ['s', 'n', 'w', 'e'].find((v) => Math.abs(Math.atan2(TO[v][0], -TO[v][1]) - q.a) < 0.01 || Math.abs(Math.abs(q.a) - PI) < 0.01 && v === 'n');
      let got = 0;
      const place = (shape, dims, a, b, t) => { const tb = S.make('low table', area, { shape: [shape] }, dims, shape + JSON.stringify(dims)), q = S.put(area, tb, a, b, t, 0, { role: 'low table' }); if (!q) return false; const r = q.rect; if (L.pieces.some((o) => o !== q && o.zone === area.room && o.z0 < 1.5 && rectsOf(o).some((v) => over(r, v, 0.24))) || !reach(p.front)) { L.pieces.pop(); return false; } S.keep.push([r[0] - 0.02, r[1] - 0.02, r[2] + 0.02, r[3] + 0.02]); got++; return true; };
      const flanks = s === 'n' || s === 's' ? fl[2] - fl[0] : fl[3] - fl[1], one = flank === 2 && flanks < 2 * (gap + tw) + 0.55;
      for (const q of seats.filter((v) => v.seats.length).sort((a, b) => b.seats.length - a.seats.length)) {
        const b = sideOf(q), ax = b === 'n' || b === 's', lo = q.rect[ax ? 0 : 1], hi = q.rect[ax ? 2 : 3], len = hi - lo, f = TO[b], off = one && b !== OPP[s] ? flanks / 2 : gap + tw / 2, edge = b === 's' ? q.rect[1] : b === 'n' ? q.rect[3] : b === 'w' ? q.rect[2] : q.rect[0], v = edge + (ax ? f[1] : f[0]) * off;
        for (const tl of [1.2, 0.9]) {
          const n = Math.max(1, Math.round(len / (tl + 0.6))); let k2 = 0;
          for (let i = 0; i < n; i++) for (const e of [0, 0.15, -0.15, 0.3, -0.3, 0.5, -0.5]) { const u = lo + (len * (i + 0.5)) / n + e; if (place('rectangle', { W: tl, D: tw }, ax ? u : v, ax ? v : u, ax ? 0 : PI / 2)) { k2++; break; } }
          if (k2) break;
        }
      }
      if (!got) {
        // (a small one: a round table by the bench, wherever the way in allows)
        const b0 = seats[0].rect, sm = [[(fl[0] + fl[2]) / 2, (fl[1] + fl[3]) / 2]];
        for (const y of range(fl[1] + 0.32, fl[3] - 0.32, 0.1)) for (const x of range(fl[0] + 0.32, fl[2] - 0.32, 0.1)) sm.push([x, y]);
        const from = (q) => Math.max(b0[0] - q[0], q[0] - b0[2], b0[1] - q[1], q[1] - b0[3]);
        for (const q of sm.sort((a, b) => Math.abs(from(a) - 0.55) - Math.abs(from(b) - 0.55))) if (place('round', { W: 0.6, D: 0.6 }, q[0], q[1], 0)) break;
      }
      if (!got) return false;
      S.keep.length = n0 + 1;
      return reach(p.front);
    });
    // (the screen on a short wall first, away from the door)
    const order = ['n', 's', 'w', 'e'].map((s) => ({ s, v: across(s) + (door && S.walls(area, false).filter((g) => g.side === s).length > 1 ? 1 : 0) + S.rnd() * 0.8 })).sort((a, b) => a.v - b.v).map((q) => q.s);
    for (const slack of [0, 1, 2]) for (const kind of layouts) for (const s of order) for (const e of kind === 'one side' ? [0, 1, 2] : kind === 'L' ? S.shuffle([0, 1]) : [0]) for (const lk of slack ? looks : [look]) if (tryOne(kind, s, e, lk, slack)) {
      area.layout = kind; area.screen = s;
      if (S.rnd() < ((S.def.extras || {})['party lights'] || 0.5) || m2 > 14) S0.hang(S, area, S.make('party lights', area, m2 < 7 ? { kind: ['cluster'] } : null, null, 'p' + (turn % 2)), (F0[0] + F0[2]) / 2, (F0[1] + F0[3]) / 2, w > d ? 0 : PI / 2, 'party lights');
      if (m2 > 18) S0.hang(S, area, S.make('disco ball', area, null, { w: 0.35, d: 0.35, h: 0.6 }), (F0[0] + F0[2]) / 2 + (w > d ? 1.4 : 0), (F0[1] + F0[3]) / 2 + (w > d ? 0 : 1.4), 0, 'disco ball');
      return true;
    }
    return false;
  };
  // ---- booths for a table bought: a padded bay each, round a low table --------------------------------------------
  const vip = (S, area) => {
    const layout = (area.layout = V.layoutsOf(S, area)[0]), d = 0.62; let n = 0;
    const bay = (g, u, w, dp) => S.attempt(() => {
      const r = S.rect(g, u - w / 2, u + w / 2, 0.02, dp), F0 = r, back = g.side, sides = [back, RIGHTOF[back], OPP[RIGHTOF[back]]], ax = g.ax;
      if (!openFor(S, area.rect, r, 0.02) || !S.clear(S.rect(g, u - w / 2, u + w / 2, dp, dp + 0.6))) return false;
      const group = `bay ${area.id} ${n}`, got = seatRound(S, area, F0, sides, d, 'vip', group);
      if (!got.some((p) => p.wallSide) && got.length < 1) return false;
      const t = S.put(area, S.make('low table', area, { shape: [w > 2.6 ? 'rectangle' : 'round'] }, w > 2.6 ? { W: 0.9, D: 0.5 } : { W: 0.6, D: 0.6 }), ...S.at(g, u, Math.min(dp - 0.3, d + 0.28 + (w > 2.6 ? 0.25 : 0.3))), g.ang, 0, { role: 'low table', group });
      if (!t) return false;
      const c = S.at(g, u, dp + 0.3); S.keep.push(S.rect(g, u - w / 2, u + w / 2, dp, dp + 0.6)); S.aim('a booth', c[0], c[1], t, 0.35);
      n++;
      return true;
    });
    // (its open edges too: a bay's back is the rail between it and the floor)
    const walls = S.walls(area, false).sort((a, b) => b.len - a.len), [X0, Y0, X1, Y1] = area.rect, edges = [['n', [0, 1], Y0], ['s', [0, -1], Y1], ['w', [1, 0], X0], ['e', [-1, 0], X1]].filter(([v]) => !walls.some((g) => g.side === v)).map(([side, nn, base]) => { const ax = side === 'n' || side === 's', a = ax ? X0 : Y0, b = ax ? X1 : Y1, ang = Math.atan2(nn[0], -nn[1]); return { side, ax, n: nn, a, b, base, ang, sgn: (ax ? Math.cos(ang) : Math.sin(ang)) > 0 ? 1 : -1, len: b - a }; }).sort((a, b) => b.len - a.len);
    const use = [...walls, ...edges];
    for (const [w, dp] of [[2.8, 1.5], [2.3, 1.4], [2.0, 1.3]]) for (const g of use) for (let u = g.a + w / 2 + 0.02; u <= g.b - w / 2 - 0.02; u += 0.1) if (bay(g, u, w, dp)) u += w - 0.06;
    if (!n && walls.length && walls[0].len > 2) { const got = seatRound(S, area, area.rect.map((v, i) => v + (i < 2 ? 0.03 : -0.03)), [walls[0].side], d, 'vip', 'bay ' + area.id); if (!got.length) return false; for (const p of got) { const f = TO[walls[0].side]; for (let k = -1; k <= 1; k++) { const t = S.put(area, S.make('low table', area, { shape: ['round'] }, { W: 0.6, D: 0.6 }), p.x + f[0] * 0.95 + (f[1] ? k * 1.3 : 0), p.y + f[1] * 0.95 + (f[0] ? k * 1.3 : 0), 0, 0, { role: 'low table', group: 'bay ' + area.id }); if (t) n++; } } }
    return n > 0;
  };

  // ---- restaurants: food brought to the table ---------------------------------------------------------------
  const serves = (S) => !!S.def.serves, between = (S) => (serves(S) ? S.reg.served : S.reg.sets);
  // can a walker come to a set of chairs, by any side of it?
  const setReached = (S, g, reach) => { const b = boxOf(S.L.pieces.filter((p) => p.group === g).map((p) => p.rect)), n = 0.3; return [[(b[0] + b[2]) / 2, b[1] - n], [(b[0] + b[2]) / 2, b[3] + n], [b[0] - n, (b[1] + b[3]) / 2], [b[2] + n, (b[1] + b[3]) / 2]].some((q) => reach(q[0], q[1], 0.25)); };
  // the tables set out at each of a few spacings: the one that seats the most people who can get to them is
  // kept, without the sets nobody can. place(gap) puts them down
  const spaced = (S, place, gaps) => {
    const { L, plan } = S, n0 = L.pieces.length, t0 = plan.targets.length, k0 = S.keep.length;
    let best = null;
    for (const gap of gaps || [between(S), 0.6, S.reg.sets]) {
      place(gap);
      const reach = I.flood(I.grid(plan), plan.doors[0]), dead = new Set([...new Set(L.pieces.slice(n0).filter((p) => p.set).map((p) => p.group))].filter((g) => !setReached(S, g, reach)));
      const own = L.pieces.slice(n0).filter((p) => !dead.has(p.group)), seats = own.reduce((n, p) => n + p.seats.length, 0);
      if (!best || seats > best.seats) best = { seats, own, targets: plan.targets.slice(t0), keep: S.keep.slice(k0) };
      L.pieces.length = n0; plan.targets.length = t0; S.keep.length = k0;
    }
    L.pieces.push(...best.own); plan.targets.push(...best.targets); S.keep.push(...best.keep);
    return best.seats;
  };
  // an area's sides with no wall, taken as walls are: {side, ax, n, a, b, base, ang, sgn, len}
  const line = (side, ax, n, a, b, base) => { const ang = Math.atan2(n[0], -n[1]); return { side, ax, n, a, b, base, ang, sgn: (ax ? Math.cos(ang) : Math.sin(ang)) > 0 ? 1 : -1, len: b - a }; };
  const edgesOf = (area, walls) => { const [X0, Y0, X1, Y1] = area.rect; return [line('n', true, [0, 1], X0, X1, Y0), line('s', true, [0, -1], X0, X1, Y1), line('w', false, [1, 0], Y0, Y1, X0), line('e', false, [-1, 0], Y0, Y1, X1)].filter((e) => !walls.some((g) => g.side === e.side)); };
  // tables and chairs over what is left of an area's floor: the set that seats the most, then smaller ones
  const floorSets = (S, area, bounds, o = {}) => {
    const sets = setsFor(S, area, false), by = (k) => sets.find((s) => s.name === k), few = sets[0], b = [bounds[0] + 0.06, bounds[1] + 0.06, bounds[2] - 0.06, bounds[3] - 0.06];
    const order = o.order ? o.order.map(by) : S.shuffle([by('four'), by('long four'), by('round four')]).slice(0, 2);
    return spaced(S, (gap) => {
      const g = order.map((s) => ({ s, g: gridOf(S, b, s, gap, false, few) })).filter((q) => q.g).sort((u, v) => v.g.v - u.g.v)[0];
      if (g) for (const [x, y] of g.g.spots) g.s.put(x, y, g.g.turn);
      for (const [x, y, turn] of pairs(S, b, few, gap, [])) few.put(x, y, turn);
    }, o.gaps);
  };
  // booths all round an area's walls, and in rows on its floor, end to end in twos: a table between two
  // benches, a way kept to its open end
  const boothRows = (S, area) => {
    const { L } = S, layout = (area.layout = V.layoutsOf(S, area)[0]), bo = S.make('booth', area, { layout: ['single'], people: ['2'], cap: ['plain', 'wood'] }), bL = S.wide(bo), bD = S.deep(bo), base = S.make('table', area, { shape: ['square'] }), top = ['tablecloth', 'grill'].includes(base.top) ? 'wood' : base.top;
    const tb = L.roll('table', null, { shape: ['booth'], height: ['dining'], top: [top], species: [base.species], base: ['pedestal-x', 'pedestal-disc'] }, { D: Math.min(1.2, bL - 0.08) }), tW = S.wide(tb), tL = S.deep(tb), unit = 2 * bD + tW - 0.06, way = 0.6, walls = S.walls(area, false).sort((a, b) => b.len - a.len);
    const to = (g, s) => { const f = g.ax ? [s, 0] : [0, s]; return Math.atan2(f[0], -f[1]); };
    let n = 0;
    const spots = (g, v) => { const out = []; for (let u = g.a + 0.04; u + unit <= g.b - 0.02; ) { if (openFor(S, area.rect, S.rect(g, u, u + unit, v, v + bL), 0) && S.clear(S.rect(g, u, u + unit, v + bL + 0.01, v + bL + way))) { out.push(u + unit / 2); u += unit + 0.02; } else u += 0.1; } return out; };
    const one = (g, c, v) => S.attempt(() => {
      const o = { group: `booth ${area.id} ${n}`, atWindow: true }, mid = v + bL / 2;
      const a = S.put(area, bo, ...S.at(g, c - unit / 2 + bD / 2, mid), to(g, 1), 0, Object.assign({ role: 'booth' }, o)), b = a && S.put(area, bo, ...S.at(g, c + unit / 2 - bD / 2, mid), to(g, -1), 0, Object.assign({ role: 'booth' }, o)), t = b && S.put(area, tb, ...S.at(g, c, v + tL / 2), g.ang + PI, 0, Object.assign({ role: 'booth table' }, o));
      if (!t) return false;
      S.keep.push(S.rect(g, c - unit / 2, c + unit / 2, v + bL, v + bL + way));
      S.aim('a booth', ...S.at(g, c, v + bL + 0.3), t, 0.35);
      n++;
      return true;
    });
    const round = () => { for (const g of walls) for (const c of spots(g, 0.05)) one(g, c, 0.05); };
    // rows on the floor: the line the most booths stand along, again till there is none
    const rows = () => {
      const [X0, Y0, X1, Y1] = area.rect;
      for (let k = 0; k < 6; k++) {
        let best = null;
        for (const ax of [true, false]) {
          const lo = ax ? Y0 : X0, hi = ax ? Y1 : X1, a = ax ? X0 : Y0, b = ax ? X1 : Y1;
          for (const m of range(lo + way + bL + 0.02, hi - way - bL - 0.02, 0.15)) {
            const p = line(ax ? 'n' : 'w', ax, ax ? [0, 1] : [1, 0], a, b, m), q = line(ax ? 's' : 'e', ax, ax ? [0, -1] : [-1, 0], a, b, m), sp = spots(p, 0.02), sq = spots(q, 0.02).length ? sp.concat(sp.length ? [] : spots(q, 0.02)).filter((c) => openFor(S, area.rect, S.rect(q, c - unit / 2, c + unit / 2, 0.02, 0.02 + bL), 0) && S.clear(S.rect(q, c - unit / 2, c + unit / 2, 0.03 + bL, 0.02 + bL + way))) : [], v = sp.length + sq.length + (sp.length && sq.length ? 0.5 : 0);
            if (v < 2 || (best && v <= best.v)) continue;
            // (never across the whole of it: a way left past one end)
            const us = sp.concat(sq), u0 = Math.min(...us) - unit / 2, u1 = Math.max(...us) + unit / 2, past = (s, t) => S.clear([S.rect(p, s, t, 0, bL + way), S.rect(q, s, t, 0, bL + way)].reduce((r, k) => [Math.min(r[0], k[0]), Math.min(r[1], k[1]), Math.max(r[2], k[2]), Math.max(r[3], k[3])]));
            if (past(u0 - 0.85, u0 - 0.02) || past(u1 + 0.02, u1 + 0.85)) best = { v, l: [[p, sp], [q, sq]] };
          }
        }
        if (!best) break;
        for (const [g, l] of best.l) for (const c of l) one(g, c, 0.02);
      }
    };
    if (layout === 'back to back') { rows(); round(); } else { round(); rows(); }
    // (none on a wall or in twos: one row along an open side)
    if (!n) for (const g of edgesOf(area, walls)) if (!n) for (const c of spots(g, 0.05)) one(g, c, 0.05);
    return n && n * 4 + floorSets(S, area, area.rect, { order: ['four'] });
  };
  // a bench along a wall or round a corner, small tables down it, a chair across each
  const banquettes = (S, area) => {
    const { L } = S, layouts = V.layoutsOf(S, area), walls = S.walls(area, false).filter((g) => g.len > 1.6).sort((a, b) => b.len - a.len), bd = S.region === 'jp' ? 0.58 : 0.62, group = 'bench ' + area.id, [x0, y0, x1, y1] = area.rect, face = (s, v) => { const l = walls.filter((g) => g.side === s); return l.length ? l[0].base : v; };
    const F0 = [face('w', x0) + 0.01, face('n', y0) + 0.01, face('e', x1) - 0.01, face('s', y1) - 0.01], sides = [...new Set([...walls, ...edgesOf(area, walls).sort((a, b) => b.len - a.len)].map((g) => g.side))];
    const tb = S.make('table', area, { shape: ['square'] }, { W: S.region === 'jp' ? 0.6 : 0.64 }), ch = S.make('chair', area), cf = L.fp(ch), tW = S.wide(tb), tD = S.deep(tb), f = L.fp(tb);
    const tryOne = (layout, s) => S.attempt(() => {
      const pair = [RIGHTOF[s], OPP[RIGHTOF[s]]].find((q) => walls.some((g) => g.side === q)), use = layout === 'round the corner' && pair ? [s, pair] : [s], runs = seatRound(S, area, F0, use, bd, 'bench', group).filter((p) => p.seats.length);
      let got = 0;
      for (const p of runs) {
        const b = ['s', 'n', 'w', 'e'].find((v) => Math.cos(Math.atan2(TO[v][0], -TO[v][1]) - p.a) > 0.99), ax = b === 's' || b === 'n', d = TO[b], lo = p.rect[ax ? 0 : 1] + 0.04, hi = p.rect[ax ? 2 : 3] - 0.04, edge = b === 's' ? p.rect[1] : b === 'n' ? p.rect[3] : b === 'w' ? p.rect[2] : p.rect[0], sg = ax ? d[1] : d[0], turn = Math.atan2(-d[0], d[1]);
        const gap = S.region === 'jp' ? 0.26 : 0.32, most = Math.floor((hi - lo + gap) / (tW + gap)), start = lo + (hi - lo - most * tW - (most - 1) * gap) / 2, twos = S.rnd() < 0.5;
        for (let i = 0; i < most; i++) {
          // (now and then two tables pushed together)
          const both = twos && i % 3 === 1 && i + 1 < most, us = both ? [start + i * (tW + gap) + tW / 2 + gap / 2, start + (i + 1) * (tW + gap) + tW / 2 - gap / 2 + 0.01] : [start + i * (tW + gap) + tW / 2];
          if (S.attempt(() => {
            const grp = `set ${area.id} ${S.sets.n = (S.sets.n || 0) + 1}`;
            for (const u of us) {
              const v = edge + sg * (0.02 + tD / 2), c = edge + sg * (0.02 + tD + cf.mx[1] - 0.12), t = S.put(area, tb, ax ? u : v, ax ? v : u, turn, 0, { role: 'table', group: grp, atWindow: true });
              if (!t) return false;
              const q = S.put(area, ch, ax ? u : c, ax ? c : u, turn, 0, { role: 'chair', group: grp, atWindow: true });
              if (!q) return false;
              t.set = true;
            }
            return true;
          })) got += us.length;
          if (both) i++;
        }
      }
      if (got < 2) return false;
      area.layout = use.length > 1 ? 'round the corner' : 'one wall';
      return true;
    });
    for (const layout of layouts) for (const s of sides) if (tryOne(layout, s)) { floorSets(S, area, area.rect, { order: ['four', 'round four'] }); return true; }
    return false;
  };
  // a room for a party: one table its length, or a few; something on a wall
  const privateRoom = (S, area) => {
    const { L } = S, layouts = V.layoutsOf(S, area), walls = S.walls(area), [X0, Y0, X1, Y1] = area.rect, long = X1 - X0 >= Y1 - Y0, len = long ? X1 - X0 : Y1 - Y0, reach = reachIn(S, area), ch = S.make('chair', area), cf = L.fp(ch), base = S.make('table', area, { shape: ['square'] });
    const oneTable = () => {
      for (const D of [0.9, 0.76]) for (let n = 3; n > 0; n--) for (const w of [1.8, 1.6, 1.4, 1.2, 1.1]) {
        const all = n * w; if (all > len - 1.9 || all > 5.4) continue;
        const tb = S.make('table', area, { shape: ['rectangle'], top: [base.top], frame: [base.frame], species: [base.species] }, { W: w, D }, 'party' + w + D), tw = S.wide(tb), td = S.deep(tb);
        for (const [e, h] of [[0, 0], [0.25, 0], [-0.25, 0], [0, 0.2], [0, -0.2], [0.5, 0], [-0.5, 0]]) if (S.attempt(() => {
          const c = [(X0 + X1) / 2 + (long ? e : h), (Y0 + Y1) / 2 + (long ? h : e)], grp = 'party ' + area.id, at = (u, v) => (long ? [c[0] + u, c[1] + v] : [c[0] - v, c[1] + u]), turn = long ? 0 : PI / 2, o = { group: grp, atWindow: true };
          let first = null;
          for (let i = 0; i < n; i++) { const t = S.put(area, tb, ...at((i - (n - 1) / 2) * tw, 0), turn, 0, Object.assign({ role: 'table' }, o)); if (!t) return false; first = first || t; }
          const k = Math.floor((n * tw) / 0.62), dy = td / 2 + cf.mx[1] - 0.14; let sat = 0;
          for (let i = 0; i < k; i++) for (const s of [-1, 1]) if (S.put(area, ch, ...at((i - (k - 1) / 2) * ((n * tw) / k), s * dy), turn + (s < 0 ? PI : 0), 0, Object.assign({ role: 'chair' }, o))) sat++;
          for (const s of [-1, 1]) if (S.put(area, ch, ...at(s * ((n * tw) / 2 + cf.mx[1] - 0.14), 0), turn + (s < 0 ? PI / 2 : -PI / 2), 0, Object.assign({ role: 'chair' }, o))) sat++;
          if (sat < Math.max(4, 2 * k - 1)) return false;
          first.set = true;
          // (round it to the chairs at both ends)
          return [[-1], [1]].every(([s]) => { const p = at(s * ((n * tw) / 2 - 0.3), dy + cf.mx[1] + 0.3), q = at(s * ((n * tw) / 2 - 0.3), -dy - cf.mx[1] - 0.3); return reach([p[0], p[1], p[0], p[1]]) || reach([q[0], q[1], q[0], q[1]]); });
        })) return true;
      }
      return false;
    };
    for (const k of layouts) if (k === 'one long table' ? oneTable() : floorSets(S, area, area.rect, { order: ['round four', 'long four', 'four'], gaps: [0.6, 0.75] }) >= 4) {
      area.layout = k;
      if (S.rnd() < 0.7) kit(S, area, S.shuffle(walls), 'liquor cabinet', S.make('liquor cabinet', area), { front: 0.55 });
      return true;
    }
    return false;
  };
  // the raw bar: on the wall behind it a hand sink and a steel table; the shuckers' aisle; the counter,
  // its ice and shellfish; stools along it (the ways before it are routed again round it)
  const rawBar = (S, area) => { const ways = S.ways; S.ways = []; if (rawBar1(S, area)) return true; S.ways = ways; return false; };
  const rawBar1 = (S, area) => {
    const { L, reg, plan } = S, stool = S.make('bar stool', area), layouts = V.layoutsOf(S, area), rank = (g) => (g.side === 's') === (layouts[0] === 'at the back') ? 0 : 1, walls = S.walls(area, false).filter((g) => g.len > 1.9 && g.side !== 'n').sort((a, b) => rank(a) - rank(b) || b.len - a.len), grp = 'raw bar ' + area.id, row = stoolRow(S, area, grp, stool, 0.6), pass = S.W * S.D < 60 ? 0.7 : reg.aisle, base = S.make('raw bar', area), m2 = (area.rect[2] - area.rect[0]) * (area.rect[3] - area.rect[1]), want = Math.min(7, Math.max(2.4, m2 * 0.2 + 1.2));
    const cands = [];
    const tryAt = (g, u0, len, behind) => S.attempt(() => {
      let v = 0.02;
      if (behind) {
        const hs = S.make('hand sink', area), hw = S.wide(hs) + 0.06; if (!S.onWall(area, g, u0 + hw / 2, hs, { role: 'hand sink', group: grp })) return false;
        const rest = len - hw, n = Math.ceil(rest / 2.44 - 1e-6), wt = S.make('worktable', area, { splash: ['splash'] }, { w: rest / n - 0.01, d: 0.61 });
        for (let i = 0; i < n; i++) if (!S.onWall(area, g, u0 + hw + (rest * (i + 0.5)) / n, wt, { role: 'worktable', group: grp })) return false;
        v = 0.02 + S.deep(wt);
      }
      const n = Math.ceil(len / 3.6 - 1e-6), sp = S.size(base, { w: len / n, d: 0.85 }), f = L.fp(sp), w = S.wide(sp), s0 = u0 + len / 2 - (n * w) / 2, vB = v + reg.barAisle, vF = vB + S.deep(sp);
      let first = null;
      for (let i = 0; i < n; i++) { const p = S.put(area, sp, ...S.at(g, s0 + w * (i + 0.5), vB + f.mx[1]), g.ang, 0, { role: 'raw bar', group: grp }); if (!p) return false; p.must = true; first = first || p; }
      const open = [[s0 - pass, s0], [s0 + n * w, s0 + n * w + pass]].map(([p, q]) => S.rect(g, p, q, vB - 0.4, vF)), k = open.findIndex((r) => S.clear(r, grp));
      if (k < 0) return false;
      S.keep.push(open[k]); plan.mouths.push([(open[k][0] + open[k][2]) / 2, (open[k][1] + open[k][3]) / 2]);
      S.aim("the shuckers' aisle", ...S.at(g, s0 + (n * w) / 2, v + reg.barAisle / 2), first, 0.35);
      plan.staff.push(S.rect(g, s0, s0 + n * w, 0, vF));
      const sat = row(S.at(g, s0 + 0.1, vF), S.at(g, s0 + n * w - 0.1, vF), g.n);
      if (sat < 2) return false;
      const solid = L.pieces.filter((p) => !p.zone && !p.flat && p.z0 < 1.5).flatMap((p) => rectsOf(p)), ways = C.ways(Object.assign({}, plan), solid.concat(plan.staff), plan.mouths);
      if (!ways) return false;
      const reach = I.flood(I.grid(plan), plan.doors[0]);
      if (plan.targets.some((t) => t.of && (t.of === first || t.of.role === 'bar') && !reach(t.p[0], t.p[1], t.r))) return false;
      S.ways = ways;
      S.lamps = [...(S.lamps || []), [area, [S.at(g, s0 + 0.3, vB + 0.3), S.at(g, s0 + n * w - 0.3, vB + 0.3)]]];
      return true;
    });
    for (const len of [want, want * 0.75, 2.4, 1.85]) for (const behind of [true, false]) for (const g of walls) for (const u0 of range(g.a + 0.05, g.b - len - 0.05, 0.3).sort((p, q) => Math.abs(p + len / 2 - (g.a + g.b) / 2) * (S.rnd() < 0.5 ? 1 : -1) - Math.abs(q + len / 2 - (g.a + g.b) / 2))) cands.push([g, u0, len, behind]);
    for (const [g, u0, len, behind] of cands.slice(0, 160)) if (tryAt(g, u0, len, behind)) { area.layout = g.side === 's' ? 'at the back' : 'at the side'; return true; }
    return false;
  };
  const serverStation = (S, area) => {
    const q = insetWall(S, area); if (!q) return false;
    area.layout = Math.min(q.u - q.g.a, q.g.b - q.u) < q.len ? 'corner' : 'one wall';
    for (const w of [Math.min(1.5, q.len - 0.04), 1.2, 0.95]) for (const e of [0, 0.1, -0.1]) { const p = S.onWall(area, q.g, q.u + e, S.make('server station', area, null, { w, d: Math.min(0.62, q.deep - 0.03) }), { role: 'server station', in: [area.rect[0] - 0.12, area.rect[1] - 0.12, area.rect[2] + 0.12, area.rect[3] + 0.12] }); if (p) { p.must = true; S.aim('the server station', ...S.at(q.g, q.u, S.deep(p.spec) + 0.45), p, 0.4); return true; } }
    return false;
  };
  // the host's: the stand nearest the door, facing it, a bench to wait on where there is room
  const hostStand = (S, area) => {
    const sp = S.make('host stand', area), d = S.plan.doors[0], [x0, y0, x1, y1] = area.rect, w = S.wide(sp) / 2 + 0.02, dp = S.deep(sp) / 2 + 0.02, spots = [];
    for (const y of range(y0 + dp + 0.45, y1 - dp, 0.1)) for (const x of range(x0 + w, x1 - w, 0.1)) spots.push([x, y, Math.hypot(x - d.x, y - 1.5)]);
    for (const [x, y] of spots.sort((a, b) => a[2] - b[2])) {
      // (turned to the door it stands beside; straight in from it, to the street)
      const side = x - d.x > 0.8 ? 1 : x - d.x < -0.8 ? -1 : 0, p = S.put(area, sp, x, y, (-side * PI) / 2, 0, { role: 'host stand' }); if (!p) continue;
      p.must = true; S.aim('the host stand', side ? (side > 0 ? p.rect[0] - 0.4 : p.rect[2] + 0.4) : x, side ? (p.rect[1] + p.rect[3]) / 2 : p.rect[1] - 0.4, p, 0.4); area.layout = x > d.x === x0 > d.x ? 'beside the door' : 'facing the door';
      // (the floor from the door to it stays open)
      S.keep.push(side ? [Math.min(d.x, p.rect[2] + 0.02), p.rect[1] - 0.1, Math.max(d.x, p.rect[0] - 0.02), p.rect[3] + 0.1] : [Math.min(d.x, p.rect[0]), Math.max(0.3, p.rect[1] - 0.75), Math.max(d.x, p.rect[2]), p.rect[1] - 0.02]);
      const b = S.stand(area, S.walls(area, false), S.make('waiting bench', area), { role: 'waiting bench', front: 0.35, atWindow: true });
      if (b) S.aim('a bench', (b.front[0] + b.front[2]) / 2, (b.front[1] + b.front[3]) / 2, b, 0.45);
      return p;
    }
    return null;
  };

  // ---- a full kitchen ------------------------------------------------------------------------------------------
  // The line under its hoods, the type's own (def.line); the dish run, soiled to clean; sinks, cold storage,
  // ice, prep; tables back to back down the middle; racks along what wall is left. Everything still got to.
  const fullKitchen = (S, area) => S.attempt(() => full1(S, area)) || kitchen(S, area);
  const full1 = (S, area) => {
    const { L, H } = S, [X0, Y0, X1, Y1] = area.rect, m2 = (X1 - X0) * (Y1 - Y0);
    if (m2 < 12) return false;
    area.layout = V.layoutsOf(S, area)[0];
    const jp = S.region === 'jp', walk = jp ? 0.75 : 0.9, W = wallOrder(S, area, area.layout), must = { must: true }, reach = reachIn(S, area), door = S.plan.doors.find((d) => d.wall === 'inner' && roomBeyond(S, d) === area.room), near = door ? (p) => Math.hypot(p[0] - door.at[0], p[1] - door.at[1]) : null, far = near && ((p) => -near(p));
    // pieces butted along a wall, left to right as faced: [[role, spec, on top]..]; the front of the run kept
    const run = (items, front, o = {}) => {
      const ws = items.map((q) => S.wide(q[1]) + 0.01), all = ws.reduce((s, v) => s + v, 0), dp = Math.max(...items.map((q) => S.deep(q[1]))) + 0.02;
      const at = []; for (const g of o.walls || W) for (const u of range(g.a + 0.03, g.b - all - 0.03, 0.15)) at.push([g, u]);
      if (o.from) at.sort((p, q) => o.from(S.at(p[0], p[1] + all / 2, 0.3)) - o.from(S.at(q[0], q[1] + all / 2, 0.3)));
      for (const [g, u0] of at) {
        let got = null;
        S.attempt(() => {
          const l = []; let u = g.sgn > 0 ? u0 : u0 + all;
          for (let i = 0; i < items.length; i++) {
            const c = u + (g.sgn * ws[i]) / 2, p = S.onWall(area, g, c, items[i][1], { role: items[i][0], in: area.rect }); if (!p) return false;
            p.wallAt = g; p.u = c; p.must = !!o.must; l.push(p); u += g.sgn * ws[i];
            if (items[i][2]) { const t = items[i][2], f = L.fp(t), q = S.put(area, t, ...S.at(g, c, 0.04 + f.mx[1]), g.ang, items[i][3], { role: items[i][4], on: p, sure: true }); q.must = true; }
          }
          const r = S.rect(g, u0, u0 + all, dp, dp + front);
          if (o.hood && S.swings.some((k) => over(k, S.rect(g, u0 - 0.1, u0 + all + 0.1, 0, 1.05)))) return false;
          if (!S.clear(r, null, { in: area.rect }) || !reach(r)) return false;
          for (const p of l) { p.front = r; const d = S.deep(p.spec) + 0.02; S.aim('the ' + p.role, ...S.at(g, p.u, Math.max(d, dp) + 0.4), p, 0.35); }
          got = { l, g, u0, u1: u0 + all, r };
          return true;
        });
        if (got) return got;
      }
      return null;
    };
    // the line: as many of the type's as the floor is worth, the range always one of them
    const item = (o, i) => {
      if (o === 'griddle' || o === 'trompo') { const t = S.make(o, area, null, null, 'k' + i), w = Math.max(0.78, S.wide(t) + 0.04), b = S.make('worktable', area, { splash: ['none'] }, { w, d: 0.76 }, 'under' + o); return ['worktable', b, t, b.h + 0.003, o]; }
      return [o, S.make(o, area, null, o === 'cook line' ? { w: m2 > 30 ? 1.2 : 0.9 } : o === 'charbroiler' ? { w: 0.75 } : o === 'deck oven' ? { w: 1.25, d: 0.85 } : o === 'wok range' ? { w: 1.2 } : null, 'k' + (o === 'fryer' ? '' : i))];
    };
    const line0 = S.def.line || ['cook line', 'fryer', 'griddle'], count = Math.max(2, Math.min(line0.length + (m2 > 70 ? 2 : 0), Math.round(1.4 + m2 / 9))), list = Array.from({ length: count }, (_, i) => line0[i % line0.length]);
    if (!list.includes('cook line')) list[list.length - 1] = 'cook line';
    let hot = null;
    for (let k = list.length; k > 0 && !hot; k--) { const l = list.slice(0, k); if (!l.includes('cook line')) l[k - 1] = 'cook line'; hot = run(l.map(item), 0.95, { must: true, walls: W, hood: true }); }
    if (!hot) return false;
    // (hoods end to end over all of it)
    { const len = hot.u1 - hot.u0 + 0.2, n = Math.ceil(len / 3 - 1e-6), w = Math.max(1.2, len / n), hood = L.roll('equipment', 'diner', { kind: ['hood'] }, { w, d: 1.05 }), c0 = Math.max(hot.g.a + (n * w) / 2 + 0.02, Math.min(hot.g.b - (n * w) / 2 - 0.02, (hot.u0 + hot.u1) / 2)); let up = 0;
      for (let i = 0; i < n; i++) if (S.onWall(area, hot.g, c0 + (i - (n - 1) / 2) * w, S.size(hood, { w: w - 0.005 }), { role: 'hood', off: 0, free: true })) up++;
      if (up < n) return false; }
    const need = (obj, spec, o = {}) => kit(S, area, W, obj, spec, Object.assign({}, must, o));
    if (!need('hand sink', S.make('hand sink', area), { from: near })) return false;
    // the dish run, near the way in from the floor: the soiled table, the machine, the clean table
    let dish = null;
    if (m2 >= 20) for (const [a, b] of [[2.1, 1.5], [1.6, 1.1], [1.4, 0.7]]) { if (dish || (a > 2 && m2 < 34)) continue; dish = run([['soiled dish table', S.make('soiled dish table', area, null, { w: a, d: 0.75 })], ['dish machine', S.make('dish machine', area)], ['clean dish table', S.make('clean dish table', area, null, { w: b, d: 0.75 })]], 0.8, { from: near }); }
    if (!need('dish sink', sizes(S, 'dish sink', area, null, m2 > 30 ? [2.4, 2.0, 1.7, 1.5] : [1.7, 1.5]))) return false;
    if (m2 >= 32) kit(S, area, W, 'walk-in', sizes(S, 'walk-in', area, null, m2 > 55 ? [2.6, 2.0, 1.8] : [2.0, 1.8]), { off: 0, from: far });
    if (!need('reach-in', sizes(S, 'reach-in', area, null, m2 > 25 ? [1.4, 0.8] : [0.8, 0.7]))) return false;
    const shelf = (p) => { if (!p || H < 2.2) return; const os = S.make('overshelf', area, null, { w: Math.max(0.6, Math.min(2.4, S.wide(p.spec) - 0.1)), d: 0.32 }); S.onWall(area, p.wallAt, p.u, os, { role: 'overshelf', z: 1.45, off: 0, hung: true, free: true }); };
    const wt = need('worktable', sizes(S, 'worktable', area, { splash: ['splash'] }, m2 > 30 ? [2.1, 1.8, 1.2, 0.9] : [1.5, 1.2, 0.9, 0.7])); if (!wt) return false;
    shelf(wt);
    kit(S, area, W, 'prep refrigerator', sizes(S, 'prep refrigerator', area, null, [1.5, 1.2]));
    if (m2 >= 18) kit(S, area, W, 'ice maker', S.make('ice maker', area));
    // tables back to back down the middle, room to work and pass all round, as many as fit
    let isle = 0;
    const islands = (lens) => { for (const len of lens) for (const rows of [2, 1]) for (const turn of X1 - X0 >= Y1 - Y0 ? [0, 1] : [1, 0]) {
      const k = Math.ceil(len / 1.85), w = len / k, dA = 0.76, deep = rows * dA + 0.02, hx = (turn ? deep : len) / 2, hy = (turn ? len : deep) / 2;
      let ok = true;
      while (ok && isle < 8) {
        ok = false;
        const mid = [(X0 + X1) / 2, (Y0 + Y1) / 2], at = []; for (const x of range(X0 + hx + walk, X1 - hx - walk, 0.15)) for (const y of range(Y0 + hy + walk, Y1 - hy - walk, 0.15)) at.push([x, y, Math.hypot(x - mid[0], y - mid[1])]);
        for (const [x, y] of at.sort((a, b) => a[2] - b[2])) {
          if (!S.clear([x - hx - walk, y - hy - walk, x + hx + walk, y + hy + walk], null, { in: area.rect })) continue;
          if (S.attempt(() => {
            const grp = `island ${area.id} ${isle}`;
            for (let r = 0; r < rows; r++) for (let i = 0; i < k; i++) {
              const cold = r === 0 && i % 2 === isle % 2 && w >= 1.2, o = cold ? 'prep refrigerator' : 'worktable', sp = S.make(o, area, cold ? null : { splash: ['none'] }, { w: w - 0.01, d: dA }, 'isle' + isle + r), f = L.fp(sp), u = (i - (k - 1) / 2) * w, v = rows > 1 ? (r ? 1 : -1) * (0.01 + f.mx[1]) : 0, a = (r ? PI : 0) + (turn ? PI / 2 : 0);
              // (their backs together: the front row faces its way, the other the other way)
              if (!S.put(area, sp, turn ? x - v : x + u, turn ? y + u : y + v, a, 0, { role: r || !cold ? 'worktable' : o, group: grp })) return false;
            }
            return true;
          })) { isle++; ok = true; break; }
        }
      }
    } };
    islands([3.6, 2.8, 1.8]);
    kit(S, area, W, 'bus station', S.make('bus station', area), { from: near, front: 0.6 });
    if (jp) { const s = S.make('rice cooker', area), t = kit(S, area, W, 'worktable', sizes(S, 'worktable', area, { splash: ['splash'] }, [0.9, 0.76])); if (t) S.put(area, s, ...S.at(t.wallAt, t.u, 0.1 + L.fp(s).mx[1]), t.wallAt.ang, t.spec.h + 0.003, { role: 'rice cooker', on: t, sure: true }); }
    for (let i = 0; i < Math.round(m2 / 30); i++) { const p = kit(S, area, W, 'worktable', sizes(S, 'worktable', area, { splash: ['splash'] }, [1.8, 1.2, 0.9])); if (!p) break; shelf(p); if (!kit(S, area, W, 'reach-in', sizes(S, 'reach-in', area, null, [1.4, 0.8]))) break; }
    for (let i = 0; i < Math.ceil(m2 / 40); i++) kit(S, area, W, 'pan rack', S.make('pan rack', area), { front: 0.5 });
    racks(S, area, W, ['dishes', 'pantry', 'produce', 'cans'], 'kitchen');
    islands([1.8, 1.2]);
    return true;
  };

  // which layout an area takes: rolled, the type's own list where it has one, never the last same area's
  V.layoutsOf = (S, area) => {
    const own = ((S.def.areas || []).find((a) => a.type === area.kind) || {}).layouts, all = own || R.AREAS[area.kind].layouts, was = S.plan.areas.filter((a) => a !== area && a.kind === area.kind && a.layout).map((a) => a.layout);
    const l = S.shuffle(all);
    // (nor that of the places near it: a place's main area is what it is known by)
    const near = S.near.filter((n) => n.main && n.main[0] === area.kind).map((n) => n.main[1]);
    return l.sort((a, b) => was.includes(a) - was.includes(b) || near.includes(a) - near.includes(b));
  };
  const DO = { bar: bars, dining: tables, tables, lounge, games, kitchen, storage, office, utility, restroom, waiting, hostess, hall: () => true, 'front desk': frontDesk, 'coat check': coatCheck, 'singing room': singing, 'drink station': drinks, stage, 'host corner': hostDesk, 'dance floor': dance, 'dj booth': djBooth, vip, booths: boothRows, banquettes, 'private room': privateRoom, 'raw bar': rawBar, 'server station': serverStation };
  // (where food is served, js/venue-rules.js serves)
  const SERVED = { kitchen: fullKitchen, hostess: hostStand };
  const ORDER = ['dj booth', 'stage', 'host corner', 'drink station', 'bar', 'raw bar', 'hostess', 'server station', 'front desk', 'coat check', 'dance floor', 'singing room', 'vip', 'waiting', 'private room', 'kitchen', 'storage', 'office', 'utility', 'restroom', 'hall', 'games', 'booths', 'banquettes', 'lounge', 'dining', 'tables'];

  // ---- step 6: each area's walls, floor and light ----------------------------------------------------------
  const lib = () => MB.furnishMaterials.lib;
  const dress = (S) => {
    const { plan, mood, rnd, pick } = S, light = (S.def.style || {}).light || 'warm', hallWall = pick([0xd8d2c4, 0xc8c2b4, 0xe2ddd0]);
    // (a wood floor another stain than the bar's, never the reddest or the blackest: the bar stands out on it)
    const boards = pick((mood.stains || ['natural', 'honey', 'walnut', 'espresso']).filter((s) => s !== S.wood && F.STAIN[s] != null));
    const floorOf = (pat) => { const L0 = lib(), only = (mood.mats || {})[pat], k = Object.keys(L0).filter((q) => q.startsWith('floor.' + pat + '.') && (!only || only.includes(+q.split('.')[2]))), m = pick(k); return { floorMat: m, floor: L0[m] && L0[m].tint ? (/wood|parquet/.test(pat) ? F.STAIN[boards] : pat === 'carpet' && mood.carpet ? S.carpet || (S.carpet = pick(mood.carpet)) : pick(pat !== 'carpet' && mood.tint ? mood.tint : [0x8a8680, 0x77736c, 0x9a958a])) : undefined }; };
    const main = floorOf(S.floors[0]), second = floorOf(S.floors[1] || S.floors[0]), wall = S.wallColor = pick(S.fresh(mood.wall, 'wall')), low = rnd() < mood.low ? (mood.dado ? { color: pick(mood.dado), top: mood.panel } : { color: F.STAIN[S.wood === 'natural' || S.wood === 'hinoki' ? S.wood : pick([S.wood, 'espresso'])], top: 1.05 }) : null, other = pick(mood.wall.filter((c) => c !== wall)), gain = { dim: 0.85, warm: 1, bright: 1.2 }[light] || 1, dark = light === 'dim' && rnd() < 0.5;
    let roomN = 0; const roomFrom = Math.floor(rnd() * 5);
    for (const a of plan.areas) {
      if (a.inset) continue;
      const own = a.part ? plan.areas.find((q) => q.id === a.part) : a, k = own.kind, wet = k === 'restroom' || k === 'kitchen', staff = R.AREAS[k].walled && k !== 'private room';
      if (a !== own && own.finish) { a.finish = own.finish; continue; }
      if (k === 'singing room') { const l = mood.rooms || mood.wall, i = roomN++; a.finish = Object.assign({ wall: l[(roomFrom + i) % l.length], light: { gain: gain * (mood.lights || 1) } }, dark || mood.dark ? { ceiling: 0x232226 } : {}, i % 2 ? second : main); continue; }
      // (its halls are part of the show where rooms open off them)
      if (k === 'hall' && mood.rooms) { a.finish = Object.assign({ wall, light: { gain: mood.dark ? 2.2 : 1.3 } }, mood.dark ? { ceiling: 0x232226 } : {}, main); continue; }
      if (staff) { const f = floorOf(k === 'kitchen' ? 'quarry' : k === 'restroom' ? pick(['hex', 'tile', 'penny']) : k === 'hall' ? S.floors[0] : 'sealed-concrete'); a.finish = Object.assign({ wall: wet ? 0xe4e2da : hallWall, light: { gain: 1.1 } }, k === 'hall' ? main : f, k === 'restroom' ? { low: { color: pick([0x5a6a62, 0x3a4650, 0x6a4a3e, 0xb8c4bc]), top: 1.2 } } : {}); continue; }
      // (a dance floor its own, laid into the rest)
      if (R.AREAS[k].open) { const p = pick(S.shuffle(mood.dance || S.floors).filter((q) => !(main.floorMat || '').includes('.' + q + '.')).concat(S.floors[0])); a.finish = Object.assign({ wall, light: { gain: 0.55 } }, dark || mood.dark ? { ceiling: 0x1c1b1f } : {}, S.danceFloor || (S.danceFloor = floorOf(p))); continue; }
      // (one floor through the open areas; a lounge or the games may have the other, and other walls)
      const apart = (k === 'lounge' || k === 'games' || k === 'vip' || k === 'private room') && rnd() < 0.55;
      a.finish = Object.assign({ wall: apart ? other : wall, light: { gain: k === 'front desk' || k === 'waiting' ? 1.7 : gain * (mood.lights || 1) } }, low && !apart ? { low } : {}, dark || mood.dark ? { ceiling: 0x232226 } : {}, apart ? second : main);
    }
    // (a rich one: joinery on every wall the guests see)
    if (mood.rich) {
      const st = F.STAIN[S.wood], dim = (c, k) => [16, 8, 0].reduce((v, b) => v | (Math.round(Math.min(255, ((c >> b) & 255) * k)) << b), 0), hex = (c) => '#' + c.toString(16).padStart(6, '0'), J = mood.joinery, gray = (c, k) => { const m = (((c >> 16) & 255) + ((c >> 8) & 255) + (c & 255)) / 3; return [16, 8, 0].reduce((v, b) => v | (Math.round(((c >> b) & 255) * (1 - k) + m * k) << b), 0); }, body = J === 'black' ? 0x1c1a1c : gray(dim(st, 0.5), 0.35), rail = J === 'marble' ? mood.metal : body;
      for (const a of plan.areas) {
        const f = a.finish, own = a.part ? plan.areas.find((q) => q.id === a.part) : a;
        if (!f || f.trim || (R.AREAS[own.kind].walled && !['hall', 'private room'].includes(own.kind))) continue;
        f.wall = own.kind === 'hall' ? wall : f.wall;
        f.low = { color: body, top: mood.panel, mat: J === 'marble' ? 'floor:floor.marble.' + (mood.dark ? 1 : 0) : J === 'wood' ? 'floor:floor.wood-strip.0' + hex(st) : undefined };
        if (!f.low.mat) delete f.low.mat;
        if (mood.paper) f.paper = { color: dim(f.wall, 0.84), w: mood.paper };
        f.trim = Object.assign({ base: J === 'marble' ? dim(mood.metal, 0.5) : body, cornice: J === 'marble' ? f.wall : body, rail, line: mood.metal, wood: J === 'black' ? mood.metal : gray(dim(st, 0.4), 0.35) }, J === 'marble' ? {} : { panels: 0.75 }, mood.frames ? { frames: mood.frames === 'metal' ? mood.metal : dim(f.wall, 0.86) } : {});
        if (f.ceiling != null) f.ceiling = 0x2c2826;
      }
    }
    plan.wall = wall; plan.accent = null;
    plan.rooms.forEach((r, i) => { const a = plan.areas.find((q) => q.room === i && !q.inset); if (a) r.floorMat = a.finish.floorMat; });
  };

  // ---- step 8: lamps, walls, the rest ------------------------------------------------------------------------
  const lights = (S) => {
    const { L, plan, H, mood } = S, look = S.opt.look || (S.region === 'jp' ? 'jp-urban' : 'suburban'), roll = (kind, forms, dims) => L.roll('light', look, F.lightFix(kind, look, forms), dims);
    const hang = (...q) => S0.hang(S, ...q);
    // over each bar, a row of one lamp
    const lamp = L.roll('ceiling', S.region === 'jp' ? 'izakaya' : 'tavern', { kind: [mood.lamp[0]], finish: mood.lamp[1] }, { h: Math.min(1.0, H - 2.15) });
    for (const [area, run] of S.lamps || []) { if (!run) continue; const [p, q] = run, n = Math.max(2, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.3)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; hang(area, lamp, p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, 0, 'lamp'); } }
    const spot = roll('downlight'), main = S.mood.dark ? S.pick(['downlight', 'track']) : S.pick(['downlight', 'pendant', S.moodId === 'modern' || S.moodId === 'shot' ? 'track' : 'pendant']), gen = roll(main, null, main === 'pendant' ? { h: Math.min(1.0, H - 2.15) } : main === 'track' ? { h: 0.28 } : null), batten = roll('batten', ['tubes', 'wrap']), bulk = roll('bulkhead', ['oval']);
    const fx = mood.fixture, fk = fx && S.pick(fx.kinds.filter((k) => k !== 'chandelier' || H > 2.9)), fancy = fx && L.roll('light', look, Object.assign(F.lightFix(fk, look, fk === 'chandelier' ? ['arms', 'globes', 'candle', 'drumshade', 'metal'] : ['globe', 'schoolhouse', 'opal', 'cylinder', 'bell', 'cone']), { finish: fx.finish }), { h: Math.max(0.5, Math.min(0.9, H - 2.2)) });
    const NUDGE = [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]];
    for (const a of plan.areas) {
      if (a.inset) continue;
      const w = a.rect[2] - a.rect[0], d = a.rect[3] - a.rect[1], big = w * d > 9, sing = a.kind === 'singing room', dance = R.AREAS[a.kind].open, staff = R.AREAS[a.kind].walled && a.kind !== 'private room', step = dance ? 3.6 : a.kind === 'front desk' || a.kind === 'waiting' ? 1.7 : staff ? 2.7 : 2.3, l = dance ? [] : a.kind === 'front desk' ? [spot] : staff ? (sing || a.kind === 'hall' || a.kind === 'restroom' ? [spot] : big ? [batten, bulk, spot] : [bulk, spot]) : a.kind === 'bar' ? [spot] : [gen, spot];
      if (fancy && !staff && a.kind !== 'bar') {
        const far = fk === 'chandelier' ? 3.8 : 2.6, mx = Math.max(1, Math.round(w / far)), my = Math.max(1, Math.round(d / far));
        for (let i = 0; i < mx; i++) for (let j = 0; j < my; j++) { const x = a.rect[0] + (w * (i + 0.5)) / mx, y = a.rect[1] + (d * (j + 0.5)) / my; for (const [u, v] of NUDGE) if (hang(a, fancy, x + u, y + v, 0, 'light')) break; }
        l.splice(0, l.length, spot);
      }
      const nx = Math.max(1, Math.round(w / step)), ny = Math.max(1, Math.round(d / step));
      // (over a table where one stands near)
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = a.rect[0] + (w * (i + 0.5)) / nx, y = a.rect[1] + (d * (j + 0.5)) / ny, t = !staff && L.pieces.filter((p) => /table$/.test(p.role || '') && Math.hypot(p.x - x, p.y - y) < 0.7).sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y))[0]; let ok = t ? hang(a, l[0], t.x, t.y, 0, 'light') : null; for (const sp of l) for (const [u, v] of NUDGE) if (!ok) ok = hang(a, sp, x + u, y + v, 0, 'light'); }
    }
  };
  // a piano on a wall, its bench before it; a fireplace; a cabinet of bottles
  oneGame.piano = (S, area) => {
    const sp = S.make('piano', area), p = S.stand(area, S.shuffle(S.walls(area)), sp, { role: 'piano', front: R.OBJECTS.piano.clear.front, offWays: true });
    if (!p) return null;
    const b = S.L.roll('livinggoods', 'colonial', { kind: ['pianobench'], finish: [sp.finish] }), n = p.wallAt.n, d = (S.deep(sp) + S.deep(b)) / 2 + 0.12, q = S.put(area, b, p.x + n[0] * d, p.y + n[1] * d, p.a, 0, { role: 'piano bench', group: 'piano' });
    p.group = 'piano'; S.keep.push(p.front); S.aim('the piano', ...S.at(p.wallAt, p.u, S.deep(sp) + 0.02 + 0.8), q || p, 0.45);
    return p;
  };
  oneGame.fireplace = wallGame('fireplace'); oneGame['liquor cabinet'] = wallGame('liquor cabinet');
  const hungGame = (obj) => (S, area) => { const c = [(area.rect[0] + area.rect[2]) / 2, (area.rect[1] + area.rect[3]) / 2], sp = S.make(obj, area); for (const [dx, dy] of [[0, 0], [0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]]) { const p = S0.hang(S, area, sp, c[0] + dx, c[1] + dy, 0, obj); if (p) return p; } return null; };
  oneGame['party lights'] = hungGame('party lights'); oneGame['disco ball'] = hungGame('disco ball');
  // the karaoke machine out on the floor, the words over it: by the stage where there is one
  oneGame['karaoke machine'] = (S, area) => {
    const st = S.plan.areas.find((a) => a.kind === 'stage'), sp = S.make('karaoke machine', area, { look: ['cart', 'tower'] }), near = st ? (q) => Math.hypot(q[0] - (st.rect[0] + st.rect[2]) / 2, q[1] - (st.rect[1] + st.rect[3]) / 2) : null;
    const p = S.stand(area, S.shuffle(S.walls(area)), sp, { role: 'karaoke machine', front: 0.5, from: near });
    if (!p) return null;
    p.must = true; S.keep.push(p.front); S.aim('the karaoke machine', (p.front[0] + p.front[2]) / 2, (p.front[1] + p.front[3]) / 2, p, 0.4);
    if (!st) songScreen(S, area, p.wallAt, p.u, p.wallAt.len, p.z1 + 0.1);
    return p;
  };
  // what the type always has out on its floor (an extra whose odds are 1), before the tables take it
  const always = (S) => {
    const X = S.def.extras || {}, st = S.plan.areas.find((a) => a.kind === 'stage'), l = S.shuffle(S.plan.areas.filter((a) => !a.inset && !a.room && !R.AREAS[a.kind].open)).sort((a, b) => (st ? (b.id === st.on) - (a.id === st.on) : 0) || (a.kind === 'bar') - (b.kind === 'bar'));
    for (const o in X) if (X[o] === 1 && oneGame[o]) for (const a of l) if (oneGame[o](S, a)) break;
  };
  const extras = (S) => {
    const X = S.def.extras || {}, got = new Set(S.L.pieces.map((p) => p.role)), open = () => S.shuffle(S.plan.areas.filter((a) => !a.inset && !a.room && !a.part && a.kind !== 'bar' && !R.AREAS[a.kind].open)).concat(S.plan.areas.filter((a) => a.kind === 'bar'));
    for (const o in X) { if (S.rnd() >= X[o] || got.has(o) || !oneGame[o]) continue; if (o === 'disco ball' && S.plan.areas.some((a) => R.AREAS[a.kind].open)) continue; for (const a of open()) if (oneGame[o](S, a)) break; }
  };
  // two club chairs across a low table, the lounge's own, out on its floor
  const clubs = (S, area) => {
    const club = S.make('club chair', area), first = S.L.pieces.find((p) => p.area === area.id && p.role === 'club chair'), sofa = S.L.pieces.find((p) => p.area === area.id && p.role === 'sofa'), ch = first ? first.spec : sofa ? Object.assign({}, club, { cover: sofa.spec.cover, colors: Object.assign({}, club.colors, { cover: sofa.spec.colors.cover }) }) : club;
    const tb = S.make('low table', area, { shape: ['round'] }), f = S.L.fp(ch), tw = S.wide(tb), dx = tw / 2 + 0.3 - f.mn[1];
    return { w: 2 * (dx + f.mx[1]) + 0.02, d: Math.max(tw, S.wide(ch)) + 0.02, seats: 2, put: (x, y, turn) => S.attempt(() => {
      const o = { group: `lounge ${area.id} ${S.sets.n = (S.sets.n || 0) + 1}`, atWindow: true }, c = Math.cos(turn), s = Math.sin(turn), t = S.put(area, tb, x, y, turn, 0, Object.assign({ role: 'low table' }, o));
      if (!t || ![-1, 1].every((e) => S.put(area, ch, x + c * e * dx, y + s * e * dx, turn - (e * PI) / 2, 0, Object.assign({ role: 'club chair' }, o)))) return false;
      t.set = true;
      return true;
    }) };
  };
  // floor nothing took, beside a bar, past the tables, round the games: high tables and stools, so no
  // part of a place stands empty
  const fill = (S, gap = between(S)) => {
    for (const a of S.plan.areas) {
      if (a.inset || a.room || R.AREAS[a.kind].open) continue;
      if (['front desk', 'waiting', 'coat check'].includes(a.kind)) { if (S.waits !== a.id) benches(S, a, 6); S.waits = a.id; }
      if (a.kind === 'coat check') continue;
      if (serves(S) && !['bar', 'lounge'].includes(a.kind)) { const s = setsFor(S, a, false), b = [a.rect[0] + 0.06, a.rect[1] + 0.06, a.rect[2] - 0.06, a.rect[3] - 0.06]; spaced(S, (g) => { for (const q of [s[1], s[0]]) for (const [x, y, turn] of pairs(S, b, q, g, [])) q.put(x, y, turn); }, [gap, 0.75]); continue; }
      if (['lounge', 'vip', 'front desk', 'waiting'].includes(a.kind)) { const s = clubs(S, a), b = [a.rect[0] + 0.06, a.rect[1] + 0.06, a.rect[2] - 0.06, a.rect[3] - 0.06]; for (const [x, y, turn] of pairs(S, b, s, gap + 0.1, [])) s.put(x, y, turn); continue; }
      const sets = setsFor(S, a, true), b = [a.rect[0] + 0.06, a.rect[1] + 0.06, a.rect[2] - 0.06, a.rect[3] - 0.06];
      for (const s of [sets[1], sets[0]]) for (const [x, y, turn] of pairs(S, b, s, gap, [])) s.put(x, y, turn);
    }
  };
  const decor = (S) => {
    const { L, plan, mood, H } = S, st = F.families.walldecor.styles[mood.decor[0]] ? mood.decor[0] : null, open = plan.areas.filter((a) => !a.inset && (!a.room || a.kind === 'hall' || a.kind === 'singing room' || a.kind === 'private room'));
    const look = S.opt.look || (S.region === 'jp' ? 'jp-urban' : 'suburban');
    // a mat at the door
    { const d = plan.doors[0], m = L.roll('floorkit', look, { kind: ['mat'], mat: ['entry'] }, { w: Math.min(1.5, d.w + 0.2) }), f = L.fp(m); S.put(null, m, d.x, 0.12 - f.mn[1], 0, 0, { role: 'mat', free: true }); }
    // plants in the corners left
    let plants = 0;
    const plant = [0, 1].map(() => { let q; for (let k = 0; k < 6; k++) { q = L.roll('plant', look, { mount: ['floor'] }); if (!mood.rich || !/cact|succ|agave|saguaro|barrel|prickly|column/.test(JSON.stringify(q))) break; } return q; });
    for (const a of S.shuffle(open.filter((q) => !q.room))) for (const g of S.shuffle(S.walls(a, false))) for (const u of [g.a + 0.3, g.b - 0.3]) { if (plants > 1 + (S.W * S.D) / 90) continue; const sp = plant[plants % 2], r = S.rect(g, u - 0.3, u + 0.3, 0.02, 0.62); if (openFor(S, a.rect, r, 0.08) && S.onWall(a, g, u, sp, { role: 'plant' })) plants++; }
    // the walls: something every couple of metres, each kind in turn
    const framed = (a, g) => {
      if (!a.finish || !a.finish.trim || a.finish.trim.frames == null) return null;
      const cut = [...plan.doors.map((d) => [d.wall === 'inner' ? (g.ax ? d.at[0] : d.at[1]) : d.x, d.w]).flatMap(([c, w]) => [c - w / 2, c + w / 2]), ...plan.windows.flatMap((w) => [w.a, w.b])], end = (u, s) => { for (const m of [0.1, 0.05]) if (cut.some((c) => Math.abs(c - (u - s * m)) < 0.003)) return u - s * m; return u; };
      const p = end(g.a, 1), q = end(g.b, -1), n = Math.max(1, Math.round((q - p) / 1.25)), c = (q - p) / n;
      return c > 0.7 ? { w: c - 0.34, at: Array.from({ length: n }, (_, i) => p + c * (i + 0.5)) } : null;
    };
    let i = 0, clocks = 0;
    const kinds = S.shuffle(mood.decor[1]), others = kinds.filter((k) => k !== 'clock');
    for (const a of open) for (const g of S.walls(a)) {
      if (a.kind === 'hall' && g.len < 1.2) continue;
      if (a.kind === 'singing room' && (g.side === a.screen || g.len < 1)) continue;
      const n = a.kind === 'singing room' ? 1 : Math.max(1, Math.floor(g.len / 1.9));
      for (let k = 0; k < n; k++) {
        const kind = a.kind === 'hall' ? 'frame' : a.kind === 'singing room' ? (kinds.includes('neon') && (i++ + k) % 2 ? 'neon' : 'frame') : ((q) => (q === 'clock' && others.length && clocks++ ? others[i % others.length] : q))(kinds[i++ % kinds.length]), sp = kind === 'mirror' ? L.roll('wallkit', null, { kind: ['mirror'] }) : L.roll('walldecor', st, { kind: [kind] }), f = L.fp(sp), h = f.mx[2] - f.mn[2], z = Math.min(H - 0.15 - f.mx[2], (kind === 'neon' || kind === 'tv' || kind === 'clock' || kind === 'head' ? 2.15 : 1.6) - f.mn[2] - (kind === 'frame' || kind === 'mirror' || kind === 'menuboard' ? h / 2 : 0));
        // (hung within the wall's own frames, where it has them: the frames run between openings, as the shell cuts them)
        const mid = framed(a, g);
        if (mid) { const u = mid.at[Math.floor(((k + 0.5) * mid.at.length) / n)], q = S.wide(sp) > mid.w ? S.size(sp, { w: mid.w }) : sp; if (S.wide(q) <= mid.w + 0.02 && u - S.wide(q) / 2 > g.a + 0.04 && u + S.wide(q) / 2 < g.b - 0.04) S.onWall(a, g, u, q, { role: 'decor', z, off: 0, hung: true, free: true }); continue; }
        for (const dx of [0, 0.35, -0.35, 0.7, -0.7]) { const u = g.a + (g.len * (k + 0.5)) / n + dx; if (u - S.wide(sp) / 2 < g.a + 0.08 || u + S.wide(sp) / 2 > g.b - 0.08) continue; if (S.onWall(a, g, u, sp, { role: 'decor', z, off: 0, hung: true, free: true })) break; }
      }
    }
    // the doors' signs, on their latch side
    const jp = S.region === 'jp';
    for (const d of plan.doors) {
      if (d.wall !== 'inner' || d.fixed || !['restroom', 'office', 'staff', 'kitchen', 'utility'].includes(d.kind)) continue;
      const from = plan.areas.find((a) => a.id === d.from); if (!from) continue;
      const w = plan.walls[d.wi], ax = w.x1 - w.x0 >= w.y1 - w.y0, sp = L.roll('sign', jp ? 'jp' : 'us', Object.assign({ mount: ['flat'] }, d.kind === 'restroom' ? { kind: ['restroom'], pict: [jp ? 'pair' : 'allgender'] } : d.kind === 'office' ? { kind: ['office'] } : { kind: ['staff'] }, jp ? { braille: ['none'] } : {})), f = L.fp(sp);
      for (const s of d.hinge === 'end' ? [-1, 1] : [1, -1]) { const u = d.x + s * (d.w / 2 + 0.38), g = S.walls(from).find((q) => q.ax === ax && Math.abs(q.base - (ax ? d.at[1] : d.at[0])) < 0.1 && u - 0.15 > q.a && u + 0.15 < q.b); if (g && S.onWall(from, g, u, sp, { role: 'door sign', z: 1.5 - (f.mn[2] + f.mx[2]) / 2, off: 0, hung: true, free: true })) break; }
    }
  };

  // ---- all of it -----------------------------------------------------------------------------------------
  // what a place is still without: an area's needs, the type's own must-haves, seats nobody can reach
  V.lacks = (plan, def) => {
    const out = [], has = (o, a) => plan.pieces.some((p) => p.role === o && (!a || p.area === a.id));
    for (const a of [...plan.areas, ...(plan.insets || [])]) { if ((a.inset && !a.on) || a.part) continue; const A = R.AREAS[a.kind]; if ((a.kind === 'dining' || a.kind === 'tables') && ['table', 'high table', 'booth table'].some((o) => has(o, a))) continue; for (const o of A.needs) if (!has(o, a)) out.push(`${a.id}: no ${o}`); if (a.kind === 'games' && !A.may.some((o) => has(o, a))) out.push(`${a.id}: no game`); }
    for (const o of def.must || []) if (!has(o)) out.push(`no ${o}`);
    return out;
  };
  // (what can't be got to, and may go: a set of chairs, a spare rack)
  const prune = (S) => {
    const { plan, L } = S;
    let k = 0;
    for (; k < 30; k++) {
      const reach = I.flood(I.grid(plan), plan.doors[0]), bad = plan.targets.filter((t) => !reach(t.p[0], t.p[1], t.r || 0.2)).filter((t) => t.of && !t.of.must && !['bar', 'back bar'].includes(t.of.role));
      // (a set of chairs: the floor by any side of it)
      const sets = [...new Set(L.pieces.filter((p) => p.set).map((p) => p.group))].filter((g) => { const b = boxOf(L.pieces.filter((p) => p.group === g).map((p) => p.rect)), n = 0.3; return ![[(b[0] + b[2]) / 2, b[1] - n], [(b[0] + b[2]) / 2, b[3] + n], [b[0] - n, (b[1] + b[3]) / 2], [b[2] + n, (b[1] + b[3]) / 2]].some((q) => reach(q[0], q[1], 0.25)); });
      if (!bad.length && !sets.length) break;
      const gone = new Set(bad.length ? (bad[0].of.role === 'bar stool' ? [bad[0].of] : L.pieces.filter((p) => p === bad[0].of || (bad[0].group && p.group === bad[0].group))) : L.pieces.filter((p) => p.group === sets[0]));
      for (const p of L.pieces) if (gone.has(p.on)) gone.add(p);
      for (let i = L.pieces.length - 1; i >= 0; i--) if (gone.has(L.pieces[i])) L.pieces.splice(i, 1);
      plan.targets = plan.targets.filter((t) => !gone.has(t.of));
    }
    return k;
  };
  V.furnish = (plan0, def, opt = {}) => {
    const S = Place(plan0, def, opt), { plan, L } = S, failed = [];
    dress(S);
    for (const kind of [...ORDER.slice(0, 6), '+', ...ORDER.slice(6)]) if (kind === '+') { always(S); if (!plan.areas.some((a) => a.kind === 'storage')) for (const a of [...plan.areas.filter((q) => ['utility', 'office', 'kitchen'].includes(q.kind)), ...plan.areas.filter((q) => !q.room && !q.inset)]) if (panel(S, a)) break; } else for (const a of plan.areas) if (a.kind === kind && (!a.inset || a.on) && !a.part) if (!((S.def.serves && SERVED[kind]) || DO[kind])(S, a)) failed.push(a.id);
    // (no room for the panel among the stores: another staff room's wall)
    for (const a of [...plan.areas.filter((q) => ['utility', 'office', 'kitchen'].includes(q.kind)), ...plan.areas.filter((q) => !q.room && !q.inset)]) if (panel(S, a)) break;
    // (a games corner nothing fits, a lounge too tight: tables there)
    for (const id of failed.slice()) { const a = plan.areas.find((q) => q.id === id); if (!['games', 'lounge', 'vip', 'coat check'].includes(a.kind)) continue; a.kind = 'tables'; if (tables(S, a)) failed.splice(failed.indexOf(id), 1); }
    // (a counter and nothing else: a small bar whose tables find no floor is all bar)
    for (const a of plan.areas) if (['tables', 'dining'].includes(a.kind) && S.W * S.D < 45 && !L.pieces.some((p) => p.area === a.id && p.set)) { const b = plan.areas.find((q) => q.kind === 'bar' && !q.part && q.layout); if (b && !L.pieces.some((p) => p.area === a.id && p.role === 'booth table')) { a.kind = 'bar'; a.part = b.id; } }
    for (const a of S.plan.areas) if (a.kind === 'lounge' && !a.inset) rugs(S, a);
    extras(S);
    fill(S);
    // (tables too close to be got to go again, and others stand there further apart)
    if (prune(S)) { fill(S, 0.85); prune(S); }
    I.exitSigns(L, plan.room, plan.doors, plan.rooms);
    for (const p of L.pieces) if (p.role === 'exit sign') p.zone = Math.max(0, plan.rooms.findIndex((r, i) => i && p.x > r.rect[0] && p.x < r.rect[2] && p.y > r.rect[1] && p.y < r.rect[3]));
    lights(S);
    decor(S);
    L.zone = 0;
    // (the ground at the doors is floor like the rest: kept apart from the areas drawn)
    plan.insets = plan.areas.filter((a) => a.inset); plan.areas = plan.areas.filter((a) => !a.inset);
    for (const t of plan.targets) delete t.of;
    delete plan.mouths;
    I.pieceKeys(L.pieces);
    plan.ways = S.ways; plan.mood = S.moodId; plan.sets = S.sets; delete plan.sets.n; plan.wood = S.wood; plan.floorMat = plan.rooms[0].floorMat;
    plan.lacks = V.lacks(plan, def); plan.problems = I.problems(plan);
    plan.seats = plan.pieces.reduce((n, p) => n + (p.zone && !/^(singing|private) room/.test(p.area || '') ? 0 : p.seats.length), 0);
    return plan;
  };
  // Carved, furnished and checked (js/venue-check.js), tried again by the plan's fallbacks till nothing is
  // wrong: the same carving furnished another way; other carvings; the optional areas dropped, the last
  // added first; the must-haves only. Right comes before unlike: a place that keeps every rule but
  // repeats a neighbor is kept once half the tries are gone, never one that breaks a rule to differ.
  V.TRIES = 12;
  V.build = (def, space, opt = {}) => {
    const K = MB.venueCheck, near = (opt.near || []).filter(Boolean), kin = near.filter((n) => n.venue === def.id).map((n) => n.sig), region = space.region;
    const small = space.W * space.D < (R.REGIONS[region].storeFrom || 0), less = (d, n) => Object.assign({}, d, { areas: d.areas.filter((a, i) => a.must || d.areas.slice(i).filter((q) => !q.must).length > n) });
    const bare = Object.assign({}, def, { areas: def.areas.filter((a) => a.type !== 'storage') }), spare = def.areas.filter((a) => !a.must).length, tries = V.TRIES * (small ? 3 : space.W * space.D < 100 ? 2 : 1); // (a small one is quick to build, and has fewer ways to differ)
    let best = null, k = 0, none = 0, some = false, hopeless = false;
    // (an area a place may do without, unfurnished three times: not wanted here. The same must-have wanting
    // in every one of its first tries: not built in this space at all)
    const lacking = new Map(), cap = space.W * space.D < 100 ? 30 : 16;
    let made = 0;
    const learn = (d, p) => {
      made++;
      for (const a of p.areas) { const w = d.areas.find((q) => q.type === a.kind); if (!w || a.part || !p.wrong.some((e) => JSON.stringify(e).includes(a.id))) continue; const key = w.must ? 'must' : a.kind; lacking.set(key, (lacking.get(key) || 0) + 1); }
      if ((made >= cap && lacking.get('must') >= made) || (made >= 12 && space.W * space.D >= 150)) hopeless = true; // (a big one takes seconds a try)
      const out = d.areas.filter((a) => !a.must && lacking.get(a.type) >= 3);
      return out.length ? Object.assign({}, d, { areas: d.areas.filter((a) => !out.includes(a)) }) : d;
    };
    const go = (d, n, turns, stage) => {
      for (let i = 0; i < n && !hopeless; i++, k++) {
        const seed = ((opt.seed || 1) + k * 7907) >>> 0, c = C.carve(small && k > 3 && k % 2 ? bare : d, space, { seed, avoid: k < (space.W * space.D < R.ONEWAY ? 3 : tries / 2) ? kin : [] });
        if (!c) { if (++none >= 3 && !some) hopeless = true; continue; } // (carving drops what it can by itself: no plan three times over, none at all)
        some = true;
        for (let t = 0; t < turns; t++) {
          const p = V.furnish(c, d, Object.assign({}, opt, { near, seed: (seed + t * 104729) >>> 0 }));
          p.wrong = K.rules(p, d); p.card = K.card(p, d); p.unlike = K.unlike(p.card, near); p.tried = k + 1; p.stage = stage;
          const v = p.wrong.length * 100 + p.unlike.length;
          if (p.wrong.length) d = learn(d, p);
          if (!best || v < best.v) best = { v, p };
          if (!v || (best.v < 100 && k >= tries / 2)) return true;
          // (nothing wrong but the arrangement itself: furnishing it again won't help)
          if (p.wrong.length === 0 && p.unlike.every((u) => u.rule === 'arrangement')) break;
        }
      }
      return best && best.v < 100 && k >= tries / 2;
    };
    if (!go(def, tries, 2, 'whole')) for (let n = 1; n <= spare; n++) if (go(less(def, n), n === spare ? 4 : 2, 1, n === spare ? 'must-haves' : 'fewer areas')) break;
    return best && best.p;
  };
})();
